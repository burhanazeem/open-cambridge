import { column } from "./drone.mjs";
import { vehicleWidth } from "./car-contact.mjs";

// Guidance only issues control inputs. Walk, the bicycle, the chosen
// car and the drone keep their own movement and contact solvers.
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const wrap = angle => Math.atan2(Math.sin(angle), Math.cos(angle));
const gap = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const aim = (a, b) => Math.atan2(b[0] - a[0], b[1] - a[1]);

function trace(points) {
  const line = [points[0]], d = [0];
  for (let i = 1; i < points.length; i++) {
    const step = gap(line.at(-1), points[i]);
    if (step > .01) {
      line.push(points[i]);
      d.push(d.at(-1) + step);
    }
  }
  const length = d.at(-1);
  function segment(s) {
    let a = 0, b = line.length - 1;
    while (b - a > 1) {
      const i = (a + b) >> 1;
      if (d[i] <= s) a = i;
      else b = i;
    }
    return a;
  }
  function at(s) {
    if (s >= length) return line.at(-1);
    const i = segment(s), a = line[i], b = line[i + 1];
    const f = Math.max(0, s - d[i]) / (d[i + 1] - d[i]);
    return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
  }
  // Only project onto the next piece. A later crossing of the same
  // junction cannot skip the intervening blocks of a loop.
  function nearest(x, y, low, high) {
    let best = Infinity, progress = low;
    for (let i = segment(low); i + 1 < line.length && d[i] < high; i++) {
      const a = line[i], dx = line[i + 1][0] - a[0], dy = line[i + 1][1] - a[1];
      const len = d[i + 1] - d[i];
      const s = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / len, Math.max(0, low - d[i]), Math.min(len, high - d[i]));
      const dist = Math.hypot(x - a[0] - dx * s / len, y - a[1] - dy * s / len);
      if (dist < best) { best = dist; progress = d[i] + s; }
    }
    return { progress, error: best };
  }
  return { line, length, segment, at, nearest };
}

function clear(a, b, blocked) {
  const steps = Math.ceil(gap(a, b) / 1.5);
  for (let i = 1; i <= steps; i++) {
    const f = i / steps;
    if (blocked(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f)) return false;
  }
  return true;
}

// The graph starts on a street, not necessarily under the visitor.
// Join that path from the actual curb, footway or driveway without
// jumping to its first sample or cutting through a building.
function join(mode, start, path, blocked) {
  const source = trace(path.points), here = [start.x, start.y];
  const car = mode === "drive", ahead = car ? 58 : 18;
  let best, score = Infinity;
  const offset = gap(here, source.at(0));
  for (let s = 0; s <= Math.min(source.length, ahead); s += 2) {
    const q = source.at(s), reach = gap(here, q);
    if (reach > 180 || (reach < 1 && s > 3)) continue;
    const error = car ? Math.abs(wrap(aim(here, q) - start.heading)) : 0;
    if (car && reach > 3 && error > 1.96) continue;
    const cost = car ? Math.abs(s - Math.min(45, offset * 1.9)) + error * 17 + reach * .2 : reach + s * .25;
    if (cost >= score || !clear(here, q, blocked)) continue;
    score = cost;
    best = [here, q, ...source.line.slice(source.segment(s) + 1)];
  }
  return best && trace(best);
}

// Keep braking room behind traffic, including a queue hidden around
// a corner. Check the current heading too as the car swings into line.
function trafficSpeed(me, traffic, route, passed) {
  const s = Math.sin(me.heading), c = Math.cos(me.heading);
  let pace = Infinity;
  for (const other of traffic) {
    const o = other.pose ?? other;
    const x = o.x - me.x, y = o.y - me.y;
    if (Math.abs(x) > 80 || Math.abs(y) > 80 || Math.abs(o.z - me.z) > 5 || other.away >= 1) continue;
    const half = (other.size ?? 16) / 2;
    const width = heading => {
      const angle = (o.heading ?? heading) - heading;
      return vehicleWidth(me) + vehicleWidth(other) * Math.abs(Math.cos(angle)) + half * Math.abs(Math.sin(angle)) + .12;
    };
    let front = x * s + y * c, heading = me.heading;
    if (front <= 0 || Math.abs(x * c - y * s) > width(heading)) {
      const near = route.nearest(o.x, o.y, passed, Math.min(route.length, passed + 85));
      front = near.progress - passed;
      if (front < 1 || near.error > half + 6) continue;
      heading = aim(route.at(near.progress - 3), route.at(near.progress + 3));
      if (near.error > width(heading)) continue;
    }
    const room = front - ((me.size ?? 16) + (other.size ?? 16)) / 2 - 4;
    const speed = Math.max(0, (other.speed || 0) * Math.cos((o.heading ?? heading) - heading));
    pace = Math.min(pace, Math.sqrt(Math.max(0, speed * speed + 22 * room)));
  }
  return pace;
}

// Some mapped paths run through building footprints (notably
// underpasses). Real walking and cycling contacts still see a wall.
// Try the next legal street instead of turning off collision checks.
export function approach({ router, follow }, from, to, mode, blocked) {
  const avoid = new Set();
  for (let attempt = 0; attempt < 4; attempt++) {
    const route = router.route(from, to, mode, [], avoid);
    if (!route.ok) return route;
    const path = follow(route);
    const hit = path.points.find(([x, y], i) => i % 2 === 0 && blocked(x, y));
    if (!hit) return { ok: true, path };
    let nearest = Infinity, edge;
    for (const leg of route.legs) {
      for (let i = 1; i < leg.points.length; i++) {
        const a = leg.points[i - 1], b = leg.points[i];
        const x = b[0] - a[0], y = b[1] - a[1];
        const t = clamp(((hit[0] - a[0]) * x + (hit[1] - a[1]) * y) / (x * x + y * y || 1), 0, 1);
        const d = Math.hypot(hit[0] - a[0] - t * x, hit[1] - a[1] - t * y);
        if (d < nearest) { nearest = d; edge = leg.edge; }
      }
    }
    avoid.add(edge);
  }
  return { ok: false, reason: "none" };
}

export function groundGuide(mode, start, path, blocked = () => false) {
  if (!path?.points?.length) return;
  const route = join(mode, start, path, blocked);
  if (!route || !route.length) return;
  const car = mode === "drive", bike = mode === "bike";
  const stop = car ? 4 : bike ? 2 : 1.4;
  const { length, at } = route;
  let passed = 0, mark = 0, waiting = 0, heldUp = 0;
  function next(me, dt, traffic = []) {
    const here = [me.x, me.y], speed = Math.abs(me.speed || 0);
    const { progress, error } = route.nearest(me.x, me.y, passed, passed + 8 + speed * dt * 2);
    passed = Math.min(length, progress);
    const left = Math.max(length - passed, gap(here, at(length)));
    const done = left <= stop && (!car && !bike || speed < 1);
    if (passed > mark + 1) { mark = passed; waiting = 0; }
    else waiting += dt;
    const look = car ? clamp(10 + speed * .42, 11, 23) : bike ? 3 + speed * .28 : 2.6;
    const goal = at(passed + look), reach = gap(here, goal);
    const heading = aim(here, goal), turn = wrap(heading - me.heading);
    const dir = [Math.sin(heading), Math.cos(heading)];
    const slow = car ? 12 : 8;
    let pace = Math.min(car ? 31 : bike ? 15.5 : 5, Math.sqrt(2 * slow * Math.max(0, left - stop * .63)));
    const toward = aim(at(passed), at(passed + 6));
    const next = aim(at(passed + 6), at(passed + (car ? 34 : 15)));
    const corner = left > look && Math.abs(wrap(next - toward)) > .38;
    if (corner || Math.abs(turn) > .32) pace = Math.min(pace, car ? 13 : 6);
    if (bike && Math.abs(turn) > .57) pace = 0;
    if (left <= stop) pace = 0;
    const cap = car ? trafficSpeed(me, traffic, route, passed) : Infinity;
    const yielding = cap < pace && cap < 3;
    pace = Math.min(pace, cap);
    const steer = car ? clamp(40 * Math.sin(turn) / Math.max(5, reach), -1, 1) : clamp(turn * 3, -1, 1);
    // After the queue moves give the car a fresh chance to pull away.
    heldUp = yielding ? 0 : Math.min(heldUp + dt, waiting);
    const problem = !done && (error > (car ? 24 : 13) || waiting > 80 || heldUp > 7);
    return { dir, heading, steer, pace, left, done, yielding, problem };
  }
  return { next, length, end: at(length) };
}

export function driveInput(command, speed) {
  const { pace = 0, steer = 0 } = command ?? {};
  const brake = speed > pace + 4 && speed > 1.8;
  return { steer, pace, brake, gas: !brake && pace > 0 && speed < pace + .5, left: false, right: false, boost: false };
}

export function bikeKeys(command, speed) {
  const { pace = 0, steer = 0 } = command ?? {};
  return { turn: steer, has: key => key === "brake" ? speed > pace + (pace ? .6 : 0) : key === "pedal" && speed < pace };
}

// Sweep the course ahead of the drone as each block loads. Keep a
// braking distance in hand if a taller roof comes into view. Movement
// always goes through flyDrone, including takeoff and the final hover.
export function flightGuide(start, to, survey) {
  const length = Math.hypot(to.x - start.x, to.y - start.y);
  let scan = 0, height = start.z, previous = length, stalled = 0;
  function next(me, dt) {
    const x = to.x - me.x, y = to.y - me.y;
    const left = Math.hypot(x, y), speed = Math.hypot(me.vx, me.vy);
    const target = left > 2 ? Math.atan2(x, y) : me.yaw;
    const angle = wrap(target - me.yaw), here = survey(me.x, me.y);
    const space = column(here, me.z);
    if (me.failed || me.crashed || Number.isFinite(space.ceiling) || space.solid) return { problem: true };
    scan -= dt;
    if (scan <= 0) {
      const u = x / (left || 1), v = y / (left || 1);
      let ceiling = -Infinity;
      const ahead = Math.min(180, left);
      for (let i = 0; i <= Math.ceil(ahead / 5); i++) {
        const f = Math.min(ahead, i * 5);
        for (const shift of [-3, 0, 3]) {
          const spot = survey(me.x + f * u + shift * v, me.y + f * v - shift * u);
          ceiling = Math.max(ceiling, spot.land + 95, (spot.top ?? -Infinity) + 45);
        }
      }
      height = Math.max(ceiling, here.land + 95 + Math.min(55, left / 2));
      scan = .14;
    }
    const rise = height - me.z;
    const boost = clamp((me.z - here.land - 270) / 480, 0, 1);
    const climb = clamp((rise - .2 * me.vz) * .064 / (1 + boost * 8), -1, 1);
    const thrust = rise > 16 || left < 2 ? 0 : Math.min(43, left * .8) / 62;
    const done = left < 2 && speed < .75 && Math.abs(rise) < 2 && Math.abs(me.vz) < 1;
    if (left < previous - 1 || Math.abs(me.vz) > .7) {
      previous = left;
      stalled = 0;
    } else stalled += dt;
    return {
      left, done, problem: !done && stalled > 7,
      stick: { climb, turn: clamp(angle * 1.3, -1, 1), sport: true, ahead: thrust * Math.cos(angle), side: thrust * Math.sin(angle) },
    };
  }
  return { next, length };
}
