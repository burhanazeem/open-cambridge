// Drone flight for Walk. Positions are local east/north feet, z is feet on the scene's height scale,
// and yaw runs clockwise from grid north. The sticks follow the usual Mode 2 layout: the left stick
// climbs and turns, the right stick flies forward, back and sideways. Let go and it holds its place.
import { impact } from "./drone-impacts.mjs";

export const CEILING = 400; // ft above the ground, the usual U.S. limit for small drones
// Optional Walk simulation range. Keep the original low-altitude controls.
export const AIR_CEILING = 5200;
export const GEAR = 0.4; // ft from the middle of the drone to its feet
const RADIUS = 2, DECK = 4, G = 32.2;
const PACE = {
  normal: { fly: 34, climb: 16, sink: 14, turn: 1.7 },
  sport: { fly: 62, climb: 26, sink: 20, turn: 2.3 },
};
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const ease = (rate, dt) => 1 - Math.exp(-rate * dt);

// Keep the usual 1,500-foot margin from the Cambridge navigator. A
// loaded, illustrated Boston mesh has its own inset shoreline and survey
// boundary. If that view goes away mid-flight, still allow a return.
export function atFlightEdge(from, to, distance, last = 0, boston = null) {
  if (distance <= 1500 || boston?.on(to.x,to.y)) return false;
  return distance > last || !!boston?.on(from.x,from.y);
}

export function launch(x, y, ground, yaw) {
  return { x, y, z: ground + GEAR, vx: 0, vy: 0, vz: 0, yaw, turn: 0, pitch: 0, roll: 0, spin: 0, landed: false, rise: ground + 13, home: [x, y], homeYaw: yaw };
}

// Two on-screen sticks, a gamepad and the keyboard add up. Each axis stays within -1 to 1.
export function sticks(held, pads = {}, gamepad = null) {
  const on = (...keys) => (keys.some((k) => held.has(k)) ? 1 : 0);
  const axis = (i) => {
    const v = gamepad?.axes?.[i] ?? 0;
    return Math.abs(v) < 0.12 ? 0 : v;
  };
  const sum = (...v) => clamp(v.reduce((a, b) => a + b, 0), -1, 1);
  return {
    climb: sum(on("w"), -on("s"), -(pads.left?.[1] ?? 0), -axis(1)),
    turn: sum(on("d"), -on("a"), pads.left?.[0] ?? 0, axis(0)),
    ahead: sum(on("ArrowUp"), -on("ArrowDown"), -(pads.right?.[1] ?? 0), -axis(3)),
    side: sum(on("ArrowRight"), -on("ArrowLeft"), pads.right?.[0] ?? 0, axis(2)),
    sport: held.has("Shift") || !!gamepad?.buttons?.[5]?.pressed,
  };
}

// The terrain's water field extends under dry land. Only an actual water
// polygon supplies a waterline, at the height of the rendered waves.
export function column({ land, water = land, waterline, top = -Infinity }, z) {
  const bridge = land - water > 7;
  let floor = bridge ? land : waterline ?? land, ceiling = Infinity;
  if (bridge && z < land - DECK / 2) [floor, ceiling] = [waterline ?? water, land - DECK];
  if (top > floor + 1) {
    if (z >= top - 0.5) floor = top;
    else return { floor, ceiling, solid: true };
  }
  return { floor, ceiling, solid: false };
}

function poweredFlight(d, stick, dt, survey, highFlight) {
  const pace = stick.sport ? PACE.sport : PACE.normal;
  if (d.rise !== null && (stick.climb || d.z >= d.rise - 0.1)) d.rise = null;
  if (d.landed && stick.climb > 0) d.landed = false;

  d.spin += (d.landed ? 14 : 62 + 10 * Math.abs(stick.climb)) * dt;
  d.turn += ((d.landed ? 0 : stick.turn * pace.turn) - d.turn) * ease(7, dt);
  if (Math.abs(d.turn) < 1e-4) d.turn = 0;
  d.yaw += d.turn * dt;

  const s = Math.sin(d.yaw), c = Math.cos(d.yaw), n = Math.max(1, Math.hypot(stick.ahead, stick.side));
  const reach = d.landed ? 0 : pace.fly / n;
  const wx = (stick.ahead * s + stick.side * c) * reach, wy = (stick.ahead * c - stick.side * s) * reach;
  let ax = (wx - d.vx) * 2, ay = (wy - d.vy) * 2;
  const hard = Math.hypot(ax, ay) / 30;
  if (hard > 1) { ax /= hard; ay /= hard; }
  d.vx += ax * dt;
  d.vy += ay * dt;
  if (!wx && !wy && Math.hypot(d.vx, d.vy) < 0.05) d.vx = d.vy = 0;
  const boost = highFlight ? clamp((d.z - survey(d.x, d.y).land - 270) / 480, 0, 1) : 0;
  const lift = d.landed ? 0 : d.rise !== null ? Math.min(12, (d.rise - d.z) * 2.2 + 0.5)
    : stick.climb * (stick.climb > 0 ? pace.climb : pace.sink) * (1 + boost * (stick.sport ? 8 : 5));
  d.vz += (lift - d.vz) * ease(4.5, dt);
  if (!lift && Math.abs(d.vz) < 0.02) d.vz = 0;

  // It leans into the push needed to speed up, and to hold its speed against the air.
  const px = ax + d.vx * 0.3, py = ay + d.vy * 0.3, tilt = ease(9, dt);
  d.pitch += ((d.landed ? 0 : Math.atan((px * s + py * c) / G)) - d.pitch) * tilt;
  d.roll += ((d.landed ? 0 : Math.atan((px * c - py * s) / G)) - d.roll) * tilt;
}

export function flyDrone(from, stick, dt, survey, highFlight = false, contacts = null) {
  const d = { damage: 0, ...from };
  if (d.crashed) return d;
  const here = (x, y) => column(survey(x, y), d.z);
  const active = !!(stick.climb || stick.turn || stick.ahead || stick.side);
  if (d.failed) {
    // Motors out. Drag limits the dive and slows horizontal drift. Let
    // the model tumble independently of the stabilized chase camera.
    const drag = Math.exp(-.33*dt);
    d.vx *= drag;
    d.vy *= drag;
    d.vz = Math.max(-130, d.vz - G*dt);
    d.pitch += 2.4*dt;
    d.roll += 3.8*dt;
  } else poweredFlight(d, stick, dt, survey, highFlight);

  // Small steps, so a fast pass cannot jump through a wall. East and north are separate, so it
  // slides along a wall instead of sticking to it.
  d.bumped = false;
  const steps = Math.max(1, Math.ceil(Math.hypot(d.vx, d.vy, d.vz) * dt));
  for (let i = 0, h = dt / steps; i < steps; i++) {
    const inside = here(d.x, d.y).solid, z = d.z;
    const start = contacts && { x: d.x, y: d.y, z };
    for (const [axis, speed] of [["x", "vx"], ["y", "vy"]]) {
      if (!d[speed]) continue;
      const next = { x: d.x, y: d.y };
      next[axis] += d[speed] * h;
      const probe = { ...next };
      probe[axis] += Math.sign(d[speed]) * RADIUS;
      const wall = here(probe.x, probe.y);
      if (!inside && (wall.solid || wall.floor > d.z + 1.5 || wall.ceiling < d.z + GEAR)) {
        impact(d, Math.abs(d[speed]));
        d[speed] = Math.abs(d[speed]) > 9 ? -.22 * d[speed] : 0;
        d.bumped = true;
      } else d[axis] = next[axis];
    }
    d.z += d.vz * h;
    contacts?.(start, d, i / steps, (i + 1) / steps);
    if (d.crashed) return d;
    const spot = survey(d.x, d.y), { land } = spot, { floor, ceiling } = column(spot, z);
    const high = Math.min(land + (highFlight ? AIR_CEILING : CEILING), ceiling - GEAR);
    if (d.z > high) {
      d.z = Math.max(floor + GEAR, high);
      // The simulated flight limit is soft. A bridge underside is solid.
      if (high === ceiling - GEAR && d.vz > 0) {
        impact(d, d.vz);
        d.vz *= -.22;
        d.bumped = true;
      } else d.vz = Math.min(0, d.vz);
      d.capped = ceiling === Infinity;
    } else if (d.z < high - 1) d.capped = false;
    if (d.z <= floor + GEAR) {
      d.z = floor + GEAR;
      // Check each swept step, even if the pilot released the stick
      // while the craft was still descending.
      if (floor === spot.waterline) {
        d.splash = true;
        return d;
      }
      if (stick.climb < 0) {
        d.landed = true;
        d.vx = d.vy = 0;
      }
      impact(d, -d.vz, true);
      if (d.failed) {
        d.crashed = true;
        d.landed = false;
        d.vx = d.vy = d.vz = 0;
        return d;
      }
      d.vz = Math.max(0, d.vz);
    }
  }
  d.moving = active || !d.landed;
  return d;
}

// A normal exit retains the coordinates and camera direction. Water contact
// returns to the launch position and heading, even after orbiting.
export function droneExit({ craft, pose, yaw, orbit }) {
  return craft.splash ? [craft.home, craft.homeYaw] : [pose.at, yaw + orbit];
}

export const mph = (d) => Math.hypot(d.vx, d.vy, d.vz) * 0.681818;

// Orbit behind the drone, or look out through its camera. The camera is steadied, so the horizon
// stays level while the drone leans. blocked(x, y, z) keeps the view out of buildings.
export function droneCamera(d, { yaw, orbit, elevation, zoom, seat }, blocked = () => false) {
  const look = yaw + orbit, s = Math.sin(look), c = Math.cos(look);
  if (seat) {
    const tilt = clamp(-0.1 - elevation, -1.55, 0.5), h = Math.cos(tilt);
    const eye = [d.x + Math.sin(d.yaw) * 0.9, d.y + Math.cos(d.yaw) * 0.9, d.z - 0.05];
    return { eye, target: [eye[0] + s * h, eye[1] + c * h, eye[2] + Math.sin(tilt)] };
  }
  const pitch = clamp(0.27 + elevation, -0.35, 1.5), range = 8.5 * zoom, h = Math.cos(pitch), v = Math.sin(pitch);
  const target = [d.x, d.y, d.z + 1.1 * h];
  let r = range;
  for (let t = 1.5; t <= range; t += 0.75)
    if (blocked(target[0] - s * h * t, target[1] - c * h * t, target[2] + v * t)) {
      r = Math.max(1.5, t - 0.75);
      break;
    }
  return { eye: [target[0] - s * h * r, target[1] - c * h * r, target[2] + v * r], target };
}
