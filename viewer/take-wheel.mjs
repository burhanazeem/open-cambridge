// Drive a car yourself on Cambridge streets with the Charles Circuit's own driving.
// circuit-race.mjs decides speed, braking, boost and how fast the wheel turns. The race follows
// a fixed course, so this file adds what open streets need: heading, reverse, terrain and collisions.
// Positions are local feet, headings clockwise from north in radians.
import { MPH, PLAID_LIMIT } from "./plaid.mjs";
import { advance, newRace } from "./circuit-race.mjs";
import { startHeight, rollHeight } from "./street-physics.mjs";
import { railContact } from "./rail-contact.mjs";
import { collide, move, undamaged } from "./car-contact.mjs";

const CRUISE = 40 * 1.467, FAST = 60 * 1.467; // ft/s, 40 mph, or 60 with boost, so the city can load ahead of the car
const REVERSE = 11, CELL = 120;
const { sin, cos, abs, min, max, hypot, sign } = Math;

// Estimate the road surface from lane widths where outlines are missing, e.g. bridges.
export function roadway(streets) {
  const cells = new Map(), key = (i, j) => i + "," + j;
  for (const s of streets) {
    const half = max(s.parked + 1, s.lane + 4);
    for (let i = 1; i < s.points.length; i++) {
      const [ax, ay] = s.points[i - 1], [bx, by] = s.points[i], part = { ax, ay, dx: bx - ax, dy: by - ay, half }, pad = half + 45;
      for (let u = Math.floor((min(ax, bx) - pad) / CELL); u <= (max(ax, bx) + pad) / CELL; u++)
        for (let v = Math.floor((min(ay, by) - pad) / CELL); v <= (max(ay, by) + pad) / CELL; v++)
          (cells.get(key(u, v)) ?? cells.set(key(u, v), []).get(key(u, v))).push(part);
    }
  }
  // Feet past the nearest curb, below zero on the road, and the way back to the street.
  return (x, y) => {
    let best = null;
    for (const p of cells.get(key(Math.floor(x / CELL), Math.floor(y / CELL))) ?? []) {
      const t = max(0, min(1, ((x - p.ax) * p.dx + (y - p.ay) * p.dy) / (p.dx ** 2 + p.dy ** 2 || 1)));
      const ox = x - p.ax - t * p.dx, oy = y - p.ay - t * p.dy, far = hypot(ox, oy), over = far - p.half;
      if (!best || over < best.over) best = { over, nx: ox / (far || 1), ny: oy / (far || 1) };
    }
    return best;
  };
}

// Whether a point is on the City's mapped road surface. roads and islands are Walk's outlines:
// lists of rings, each a flat list of tenths of a foot.
export function pavement({ roads = [], islands = [] } = {}) {
  const cells = new Map(), key = (i, j) => i + "," + j;
  for (const [solid, list] of [[true, roads], [false, islands]]) for (const rings of list) {
    let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
    for (let i = 0; i < rings[0].length; i += 2) {
      x0 = min(x0, rings[0][i] / 10); x1 = max(x1, rings[0][i] / 10);
      y0 = min(y0, rings[0][i + 1] / 10); y1 = max(y1, rings[0][i + 1] / 10);
    }
    const part = { solid, rings, box: [x0, y0, x1, y1] };
    for (let u = Math.floor(x0 / CELL); u <= x1 / CELL; u++) for (let v = Math.floor(y0 / CELL); v <= y1 / CELL; v++)
      (cells.get(key(u, v)) ?? cells.set(key(u, v), []).get(key(u, v))).push(part);
  }
  const covers = ({ rings, box }, x, y) => {
    if (x < box[0] || x > box[2] || y < box[1] || y > box[3]) return false;
    let odd = false;
    for (const r of rings) for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
      const ay = r[j + 1] / 10, by = r[i + 1] / 10;
      if (ay > y !== by > y && x < r[j] / 10 + ((r[i] - r[j]) / 10) * (y - ay) / (by - ay)) odd = !odd;
    }
    return odd;
  };
  return (x, y) => {
    let on = false;
    for (const part of cells.get(key(Math.floor(x / CELL), Math.floor(y / CELL))) ?? []) {
      if ((part.solid && on) || !covers(part, x, y)) continue;
      if (!part.solid) return false;
      on = true;
    }
    return on;
  };
}

export function takeWheel({ x, y, heading }, speed, size, kind, service) {
  const car = {
    x, y, heading, size, kind, service, speed, vx: speed * sin(heading), vy: speed * cos(heading),
    back: 0, spin: 0, hit: 0, bumped: false, rolled: 0, braking: false, steer: 0, charge: .75, damage: undamaged(),
  };
  car.race = newRace({ length: 1e9, sample: () => ({ bend: 0, left: 1e9, right: 1e9, limit: car.race.boost ? FAST : CRUISE, target: FAST }) });
  car.race.racers.length = 1;
  car.race.player.speed = max(0, speed);
  return car;
}

const slow = (v, by) => sign(v) * max(0, abs(v) - by);

// A standing start with no rollout on level pavement. Hold traction-limited
// acceleration through 60, then taper power against drag. Integrating the
// high-speed portion in v² keeps even the transition step frame-independent.
const LAUNCH = 60 * MPH / 1.99, KNEE = 65 * MPH, FREE = (223 * MPH) ** 2;
const DRAG = 2 * LAUNCH * KNEE / (FREE - KNEE ** 2);
function plaidSpeed(v, input, dt, grip) {
  if (input.brake || !(input.gas || input.boost))
    return max(0, v - dt * ((input.brake ? 65 : 6.5) + .00072 * v * v));
  let t = dt * grip;
  if (v < KNEE) {
    const launch = min(t, (KNEE - v) / LAUNCH);
    v += LAUNCH * launch;
    t -= launch;
  }
  return t ? Math.sqrt(FREE - (FREE - v * v) * Math.exp(-DRAG * t)) : v;
}

function accelerate(car, input, dt, road, paved, blocked) {
  const me = car.race.player;
  // Road data only affects grip. A missed outline, turn across a median,
  // or even an empty cell can never steer the car or change its position.
  car.offroad = !paved?.(car.x, car.y) && (road?.(car.x, car.y)?.over ?? Infinity) > 0;
  const reversing = input.brake && !input.gas && me.speed < .5;
  if (car.back > REVERSE) car.back = max(REVERSE, car.back - 24 * dt);
  else car.back = reversing ? min(REVERSE, car.back + 9 * dt) : max(0, car.back - 24 * dt);
  const previous = me.speed;
  advance(car.race, { ...input, gas: input.gas && !car.back }, dt);
  // Bleed off overspeed smoothly when leaving pavement or releasing boost.
  const grip = (car.offroad ? .67 : 1) * (1 - .28 * (car.suspension ?? 0));
  const plaid = car.kind === "plaid", { pace } = input;
  if (plaid) me.speed = car.back ? 0 : plaidSpeed(previous, input, dt, grip);
  const limit = plaid ? PLAID_LIMIT : car.race.boost ? FAST : CRUISE;
  const top = min(limit * grip, pace ?? Infinity);
  me.speed = min(me.speed, max(top, previous - (pace ? 14 : 35) * dt), pace ? previous + 17 * dt : Infinity);
  me.offset = me.side = 0;
  const v = me.speed - car.back, slip = slow(car.vx * cos(car.heading) - car.vy * sin(car.heading), 24 * grip * dt);
  const steer = me.steer * sign(v) * min(abs(v) / 20, 27 * grip / max(abs(v), 1)) * dt;
  // Steering turns the tyres. Impact spin turns the chassis underneath
  // its momentum, so a sideswipe can push even a stationary car sideways.
  const s = sin(car.heading + steer), c = cos(car.heading + steer);
  car.vx = v * s + slip * c;
  car.vy = v * c - slip * s;
  move(car, dt, steer + car.spin * dt, blocked);
  car.spin = slow(car.spin, 2.8 * dt);
  car.rolled += v * dt;
  car.hit = max(0, car.hit - dt);
}

function coast(o, dt, blocked) {
  if (!o.vx && !o.vy && !o.spin) return;
  move(o, dt, o.spin * dt, blocked);
  const speed = hypot(o.vx, o.vy), scale = speed ? max(0, 1 - 18 * dt / speed) : 0;
  o.vx *= scale; o.vy *= scale;
  o.spin = slow(o.spin, 1.9 * dt);
  o.rolled = (o.rolled ?? 0) + (sin(o.heading) * o.vx + cos(o.heading) * o.vy) * dt;
}

// input is {gas, brake, left, right, boost}. steer, from -1 to 1, turns by degrees. pace, in ft/s, is a
// lower top speed reached gently, for a car that drives on by itself.
// Others are {x,y,heading,size,speed,kind}. Only a collision transfers
// control of scripted traffic to the solver, marked by loose = true.
export function drive(car, input, seconds, road, others = [], paved = null, blocked = null, height = null, rails = null) {
  car.bumped = false;
  if (!Number.isFinite(seconds) || seconds <= 0) return car;
  // A 60 Hz move at 200 mph can skip a thin facade. Bound travel between
  // contact samples for this car and keep the original step for the fleet.
  const plaid = car.kind === "plaid";
  const rate = plaid ? max(60, min(PLAID_LIMIT, hypot(car.vx, car.vy) + LAUNCH * seconds) / .4) : 60;
  const steps = Math.ceil(seconds * rate), dt = seconds / steps;
  const bodies = [car, ...others];
  if (height) for (const o of bodies) startHeight(o, height(o.x, o.y, o));
  for (const o of others) if (!o.loose) {
    o.vx = sin(o.heading) * (o.speed ?? 0);
    o.vy = cos(o.heading) * (o.speed ?? 0);
    o.spin = 0;
  }
  for (let n = 0; n < steps; n++) {
    const before = rails?.length && { x: car.x, y: car.y, z: car.z, heading: car.heading };
    if (car.clearance) {
      // No grip or braking while airborne. The chassis can still spin.
      move(car, dt, car.spin * dt, blocked);
      car.hit = max(0, car.hit - dt);
    } else accelerate(car, input, dt, road, paved, blocked);
    if (height) rollHeight(car, height(car.x, car.y, car), dt);
    for (const o of others) if (o.loose) {
      if (o.clearance) move(o, dt, o.spin * dt, blocked);
      else coast(o, dt, blocked);
      if (height) rollHeight(o, height(o.x, o.y, o), dt);
    }
    // A second pass settles contacts in a chain, including a car pushed
    // against a wall. Pairs still under traffic control don't interact here.
    for (let pass = 0; pass < 2; pass++) for (let i = 0; i < bodies.length; i++) {
      const a = bodies[i];
      if (i && !a.loose) continue;
      for (let j = 1; j < bodies.length; j++) {
        const b = bodies[j];
        if (j !== i && (j > i || !b.loose)) collide(a, b, blocked);
      }
    }
    if (plaid) {
      // Gravity on a descent can add speed after the throttle limiter.
      const scale = min(1, PLAID_LIMIT / (hypot(car.vx, car.vy) || 1));
      car.vx *= scale;
      car.vy *= scale;
    }
    if (car.railPressure) car.railPressure = max(0, car.railPressure - dt);
    if (before) railContact(before, car, rails, n / steps, (n + 1) / steps, dt, blocked, height);
    car.speed = sin(car.heading) * car.vx + cos(car.heading) * car.vy;
    car.race.player.speed = max(0, car.speed);
    car.back = max(0, -car.speed);
  }
  car.steer = car.race.player.steer;
  car.braking = !!input.brake && !car.back;
  car.charge = car.race.charge;
  return car;
}
