// Turns the traffic model's trips into cars that can be drawn on a street: in a lane,
// around corners, behind the car ahead, and at the curb when parked. No drawing here.
// The model says where each car should be. This keeps cars apart on the way there.
import { fitLanes, overlaps } from "./clearance.mjs";
import { CRUISE, locate, SPEED } from "./model.mjs";

export const LENGTH = { sedan: 15.5, suv: 15.5, wagon: 15.5, pickup: 19, van: 20, truck: 25 };
const GAP = 6; // feet between a stopped car and the one ahead
const DRIVEWAY = 11; // feet past the curb where a car without a space leaves the street
const PULL = 38; // feet to swing between the lane and the curb
const EARLY = 0.5; // feet before its space that a car is in line with it. With more, fire engines clip vans parked by a corner
const REST = 2.5; // feet a car's middle is from the end of its route, which has no road past it to aim along
const FADE = 26; // feet left in that swing when a car without a space reaches the curb
const TURN = 10; // seconds a car waits at a corner before it takes its turn
const PATIENCE = 220; // feet behind schedule before a car stops giving way, so no corner locks up
const AHEAD = 10; // minutes a car is shown parked before it sets off

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// Zero curvature as well as zero slope at the two ends. The parked
// body should sit parallel to the curb instead of poking into the lane.
function smooth(t) {
  t = clamp(t, 0, 1);
  return t * t * t * (10 - 15 * t + 6 * t * t);
}

function along(points, at, d) {
  let low = 0, high = points.length - 1;
  while (high > low + 1) { const mid = (low + high) >> 1; if (at[mid] > d) high = mid; else low = mid; }
  const t = (d - at[low]) / (at[high] - at[low] || 1);
  return [points[low][0] + (points[high][0] - points[low][0]) * t, points[low][1] + (points[high][1] - points[low][1]) * t];
}

// Feet between a corner and where cars stop for it: past the widest street that meets there.
function corners(city) {
  const wide = new Map();
  const next = new Map();
  for (const s of city.streets) for (const [n, m] of [[s.from, s.to], [s.to, s.from]]) {
    wide.set(n, Math.max(wide.get(n) ?? 0, Math.abs(s.parked) + 4));
    next.set(n, (next.get(n) ?? new Set()).add(m));
  }
  // Where one street just carries on, as at the city line, there is no corner to stop for.
  for (const [n, others] of next) if (others.size < 3) wide.set(n, 0);
  return wide;
}

// One car's whole line of travel. Each leg covers the turn into its street and the street itself.
export function route(city, car, setback, slots = {}, paths) {
  const points = [], at = [], legs = [], last = car.legs.length - 1;
  const add = (point) => {
    const p = points[points.length - 1];
    const step = p ? Math.hypot(point[0] - p[0], point[1] - p[1]) : 0;
    if (p && step < 0.05) return false;
    points.push(point);
    at.push(p ? at[at.length - 1] + step : 0);
    return true;
  };
  car.legs.forEach(({ k, a, b }, i) => {
    const s = city.streets[k], L = s.length, room = (n) => Math.min(0.38 * L, (setback.get(n) ?? 12) + 8);
    const from = i ? room(s.from) : slots.start ? Math.max(0, slots.start.d - REST) : a * L;
    const stop = slots.long && setback.get(s.to) ? Math.min(.42 * L, room(s.to) + 3) : room(s.to);
    const to = i < last ? L - stop : slots.end ? Math.min(L, slots.end.d + REST) : b * L;
    // Half the cars take the inner lane where there is one. Those using the curb keep to the outer.
    const curbside = (!i && car.trip.startsParked) || (i === last && car.trip.endsParked);
    const inside = s.inner !== null && !curbside && car.shade * 1000 % 2 < 1, lane = inside ? s.inner : s.lane;
    const off = (d) => {
      let by = lane;
      if (!i && car.trip.startsParked) by += ((slots.start?.off ?? s.parked) - s.lane) * (1 - smooth((d - from - EARLY) / PULL));
      if (i === last && car.trip.endsParked) by += ((slots.end?.off ?? s.parked) - s.lane) * smooth(1 - (to - d - EARLY) / PULL);
      return by;
    };
    const put = (d) => {
      const [x, y] = along(s.points, s.along, d), [ax, ay] = along(s.points, s.along, Math.max(0, d - 6)), [bx, by] = along(s.points, s.along, Math.min(L, d + 6));
      const size = Math.hypot(bx - ax, by - ay) || 1, o = off(d);
      return [x + ((by - ay) / size) * o, y - ((bx - ax) / size) * o];
    };
    const end = Math.max(to, from + 1), start = at[at.length - 1] ?? 0;
    const steps = Math.max(1, Math.ceil((end - from) / (curbside ? 3 : 9))); // close together at the curb, so a parked car is in line with the street
    const sample = (j) => put(from + ((end - from) * j) / steps);
    // Through trips on the same lane have identical street samples.
    // Share only immutable coordinates. Turns, curb spaces, endpoints
    // and running distances all belong to the individual trip.
    let lanePath;
    if (paths && i > 0 && i < last) {
      const lanes = (paths[k] ??= new Map()), offset = off(from);
      lanePath = lanes.get(offset);
      if (!lanePath) {
        const line = [], gaps = [0];
        for (let j = 0; j <= steps; j++) {
          const p = Object.freeze(sample(j));
          line.push(p);
          if (j) gaps[j] = Math.hypot(p[0] - line[j - 1][0], p[1] - line[j - 1][1]);
        }
        lanePath = { line, gaps, tangent: put(Math.min(end, from + 3)) };
        lanes.set(offset, lanePath);
      }
    }
    const first = lanePath ? lanePath.line[0] : put(from);
    if (i) {
      // Swing through the corner on a curve that leaves one lane and joins the next.
      const p = points[points.length - 1], q = points[points.length - 2] ?? p, r = lanePath?.tangent ?? put(Math.min(end, from + 3));
      const ux = p[0] - q[0], uy = p[1] - q[1], vx = r[0] - first[0], vy = r[1] - first[1], cross = ux * vy - uy * vx;
      const gx = first[0] - p[0], gy = first[1] - p[1], reach = Math.hypot(gx, gy);
      let t = Math.abs(cross) > 0.2 * Math.hypot(ux, uy) * Math.hypot(vx, vy) ? ((gx * vy - gy * vx) / cross) * Math.hypot(ux, uy) : reach / 2;
      t = clamp(t, 0, reach);
      const size = Math.hypot(ux, uy) || 1, mid = [p[0] + (ux / size) * t, p[1] + (uy / size) * t];
      for (let j = 1; j < 8; j++) { const f = j / 8, g = 1 - f; add([g * g * p[0] + 2 * g * f * mid[0] + f * f * first[0], g * g * p[1] + 2 * g * f * mid[1] + f * f * first[1]]); }
    }
    const turned = at.length;
    if (lanePath) {
      // A point too close to the preceding one can be skipped. Its
      // successor then needs the distance from the last accepted point.
      let kept = add(first);
      for (let j = 1; j <= steps; j++) {
        if (kept && lanePath.gaps[j] >= 0.05) {
          points.push(lanePath.line[j]);
          at.push(at[at.length - 1] + lanePath.gaps[j]);
        } else kept = add(lanePath.line[j]);
      }
    } else {
      add(first);
      for (let j = 1; j <= steps; j++) add(sample(j));
    }
    legs.push({ k, line: inside ? k + 0.5 : k, remaining: Math.max(0, L - end), start, enter: at[Math.min(turned, at.length - 1)], end: at.at(-1) });
  });
  return { points, at, legs, length: at.at(-1) };
}

export function pose(path, d) {
  const a = along(path.points, path.at, clamp(d - 5, 0, path.length)), b = along(path.points, path.at, clamp(d + 5, 0, path.length));
  return { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, heading: Math.atan2(b[0] - a[0], b[1] - a[1]) };
}

// Feet along the route where the model wants this car at this minute.
export function wanted(city, car, path, minute) {
  if (minute <= car.start) return 0;
  if (minute >= car.end) return path.length;
  // Once a car has arrived it waits at the end of this street until
  // leave. No need to interpolate its map coordinates to learn that.
  const i = car.legs.findIndex((l) => minute < l.leave), { start, end } = path.legs[i], l = car.legs[i];
  return minute >= l.arrive ? end : start + ((end - start) * (minute - l.start)) / (l.arrive - l.start || 1);
}

const across = (a, b) => Math.abs(Math.sin(a - b)) > 0.6;

// Cars near one place. kindOf(car) names the body, which sets how long the car is.
// blocked(street, space) leaves out curb already filled by something else in the scene.
export function drivers(city, kindOf = () => "sedan", blocked = () => false) {
  city = { ...city, streets: fitLanes(city.streets) };
  const leaving = new Map(), paths = [];
  city.streets.forEach((s, k) => leaving.set(s.from, [...(leaving.get(s.from) ?? []), k]));
  const setback = corners(city), cars = new Map(), curb = new Map(), released = new Set();
  const inTheWay = []; // {x, y, size} of anything in the road that the model does not drive
  const bikes = []; // the same for simulated bikes, which a car can pass when they keep to the side
  let last = null, source = null, listed = -Infinity, listedAt = [0, 0], lastRange;

  // Give each parked car the nearest free curb space on its block, from the parking study.
  // With none free it turns off into a lot, garage or driveway instead.
  function park(k, wish, low, high, departing = false) {
    const s = city.streets[k], taken = curb.get(k) ?? curb.set(k, new Set()).get(k);
    let best = null;
    s.spaces.forEach(([d], n) => {
      if (s.usable[n] && !taken.has(n) && !blocked(k, n) && d >= low && d <= high && (best === null || Math.abs(d - wish) < Math.abs(s.spaces[best][0] - wish))) best = n;
    });
    if (best === null) {
      // A driveway crosses the parking strip halfway through the pull.
      // Try the nearest gap wide enough for the sweep of the whole body.
      const start = Math.min(low, s.length), end = Math.max(start, Math.min(s.length, high));
      const crossing = departing ? PULL / 2 : -PULL / 2;
      let d = clamp(wish, start, end), left = -Infinity, score = -Infinity;
      function gap(right) {
        const lo = Math.max(start, left), hi = Math.min(end, right);
        if (lo <= hi) {
          const ideal = right - left < 52 ? (left + right) / 2 : clamp(wish, left + 26, right - 26);
          const at = clamp(ideal, lo, hi);
          const value = Math.min(26, at - left, right - at) - Math.abs(at - wish) * .04;
          if (value > score) { score = value; d = at; }
        }
        left = right;
      }
      // The source stores spaces in increasing distance along the road.
      s.spaces.forEach(([at, side], i) => { if (side > s.lane && (taken.has(i) || blocked(k, i))) gap(at - crossing); });
      gap(Infinity);
      return { k, n: null, d, off: s.parked + DRIVEWAY };
    }
    taken.add(best);
    let [d, off] = s.spaces[best];
    // Leave a little shoulder room on the lane side where both
    // estimates put the parking strip to the right of traffic.
    if (off > s.lane) off += clamp(s.parked - off, 0, .75);
    // Use spare curb length past the last slot on this side. That
    // keeps the rear end clear of the preceding car when pulling in.
    if (!departing && !s.spaces.some(([at, side]) => at > d && Math.abs(side - off) < 8)) {
      const room = Math.max(23, (setback.get(s.to) ?? 12) + 8);
      d += clamp(high - d - room, 0, 5);
    }
    if (blocked(k, best, d, off)) [d, off] = s.spaces[best];
    return { k, n: best, d, off };
  }
  const open = (k, low = 0) => city.streets[k].spaces.some(([d], n) => d >= low && !blocked(k, n) && !curb.get(k)?.has(n));
  const entry = (k) => Math.min(0.6 * city.streets[k].length, (setback.get(city.streets[k].from) ?? 12) + 20);

  // When the block is full, drive on to the nearest one with a free space. The model does not
  // know which spaces are taken, so the last few hundred feet can differ from the map page.
  function onward(c) {
    const end = c.legs.at(-1);
    if (!c.trip.endsParked || open(end.k, c.legs.length > 1 ? entry(end.k) : 0)) return c;
    const best = new Map([[end.k, { feet: 0, path: [] }]]), queue = [end.k];
    while (queue.length) {
      queue.sort((a, b) => best.get(a).feet - best.get(b).feet);
      const k = queue.shift(), { feet, path } = best.get(k);
      if (path.length && open(k, entry(k))) {
        const legs = [...c.legs.slice(0, -1), { ...end, b: 1 }];
        let clock = end.arrive;
        path.forEach((j, i) => {
          const b = i === path.length - 1 ? 0.6 : 1, arrive = clock + (city.streets[j].length * b) / (SPEED[city.streets[j].major] * 88);
          legs.push({ k: j, a: 0, b, start: clock, arrive, leave: arrive });
          clock = arrive;
        });
        return { ...c, legs, end: clock };
      }
      const s = city.streets[k], out = leaving.get(s.to) ?? [];
      for (const j of out) {
        if (city.streets[j].to === s.from && out.length > 1) continue;
        const total = feet + city.streets[j].length;
        if (total > CRUISE || total >= (best.get(j)?.feet ?? Infinity)) continue;
        best.set(j, { feet: total, path: [...path, j] });
        if (!queue.includes(j)) queue.push(j);
      }
    }
    return c;
  }
  function drop(id) {
    for (const spot of cars.get(id).spots) if (spot?.n != null) curb.get(spot.k).delete(spot.n);
    cars.delete(id);
  }
  function take(asked, minute) {
    const c = onward(asked);
    const first = c.legs[0], end = c.legs.at(-1), done = minute >= c.end;
    const L = city.streets[first.k].length, M = city.streets[end.k].length, one = c.legs.length === 1;
    const near = (n) => (setback.get(n) ?? 12) + 8;
    const leaves = c.trip.startsParked && !(done && c.trip.endsParked) ? park(first.k, first.a * L, 0, one ? L * 0.6 : Math.max(0.3 * L, L - near(city.streets[first.k].to) - 12), true) : null;
    const spots = [leaves, c.trip.endsParked ? park(end.k, end.b * M, one ? Math.min(M, (leaves?.d ?? first.a * M) + 20) : Math.min(0.6 * M, near(city.streets[end.k].from) + 12), M) : null];
    // Reserve space for the engine's front overhang at junctions. Its
    // stops differ from the shared lane samples used by other cars.
    const kind = kindOf(c), long = c.service === "fire";
    const path = route(city, c, setback, { start: spots[0], end: spots[1], long }, long ? null : paths);
    const car = { car: c, id: c.id, kind, size: LENGTH[kind], path, spots, d: wanted(city, c, path, minute), speed: 0, leg: 0, fresh: true };
    cars.set(c.id, car);
    return car;
  }

  // A short approach can end inside a different turn, beyond where
  // the lane queues stop. Brake for a body crossing the next stretch
  // of the actual curve, even when it belongs to another street.
  function approach(a, b) {
    if (!a.pose || !b.pose || a === b || b.away >= 1 || b.parked ||
        Math.abs(a.pose.x - b.pose.x) > 68 || Math.abs(a.pose.y - b.pose.y) > 68) return;
    const leg = b.path.legs[b.leg];
    const ahead = a.path.legs[a.leg];
    if (ahead.line === leg.line) return;
    if (b.d < leg.enter && ahead.end - a.d <= 35 && (a.car.service || ahead.end - a.d >= 22) &&
        city.streets[ahead.k].to === city.streets[leg.k].from) {
      const inTurn = at => {
        const line = pose(a.path, at);
        for (let d = b.d; d < leg.enter + b.size; d += 4)
          if (overlaps(b, pose(b.path, d), a, line)) return true;
        return false;
      };
      if (inTurn(ahead.end)) {
        // On a short approach even the usual waiting point can lie on
        // the responder's turn. Stop earlier while there is still room.
        let stop = ahead.end - 22;
        while (stop > a.d && inTurn(stop)) stop -= 4;
        a.stop = Math.min(a.stop, stop);
        return;
      }
    }
    // If a car waiting at an acute corner occupies the turn itself, it
    // must clear before the responder can commit to this turn.
    if (b.d <= leg.enter) {
      if (b.d > leg.start + b.size / 2 || !a.car.service) return;
      for (let d = a.d + 4; d < ahead.enter; d += 4) {
        if (overlaps(a, pose(a.path, d), b, b.pose)) {
          a.stop = a.d <= ahead.start + .001 ? a.d : Math.min(a.stop, d - 6);
          break;
        }
      }
      return;
    }
    const end = Math.min(a.d + 40, a.path.length);
    for (let d = a.d + 3; d <= end; d += 3) {
      if (!overlaps(a, pose(a.path, d), b, b.pose)) continue;
      a.stop = Math.min(a.stop, d - 5);
      break;
    }
  }

  function step(minute, dt) {
    const lanes = new Map(), inside = new Map(), tails = new Map(), responders = [];
    const put = (map, key, o) => (map.get(key) ?? map.set(key, []).get(key)).push(o);
    for (const o of cars.values()) {
      const { legs, length } = o.path;
      o.want = Math.max(o.d, wanted(city, o.car, o.path, minute));
      if (o.fresh) o.leg = Math.max(0, legs.findIndex((l) => o.d <= l.end + 0.01));
      while (o.leg < legs.length - 1 && o.d >= legs[o.leg].end - 0.01 && o.want > legs[o.leg].end + 0.01) o.leg++;
      o.off = (o.car.trip.startsParked && o.want <= 0) || (o.car.trip.endsParked && o.d >= length - 1);
      if (o.off) continue;
      if (dt && o.car.service) responders.push(o);
      o.stop = Infinity;
      const leg = legs[o.leg], into = o.d - leg.start;
      put(lanes, leg.line, o);
      if (!o.leg) continue;
      if (into > 0.001 && o.d < leg.enter + 4) put(inside, city.streets[leg.k].from, o);
      // Its back is still on the street it came from, so cars there have to see it.
      if (into < o.size / 2 + GAP + 14) put(tails, legs[o.leg - 1].line, { into, size: o.size, speed: o.speed });
    }
    const waiting = new Set();
    for (const a of responders) {
      const leg = a.path.legs[a.leg];
      if (a.leg && a.d <= leg.start + .001 && a.waited > TURN && a.waited < TURN * 2) waiting.add(city.streets[leg.k].from);
    }
    for (const a of responders) for (const b of cars.values()) {
      if (b.off) continue;
      approach(a, b);
      approach(b, a);
    }
    // Compare each car to the same end of the street, even when a
    // trip turns off midway into a parking space.
    const left = (o) => o.path.legs[o.leg].end + o.path.legs[o.leg].remaining - o.d, bearing = (o) => pose(o.path, o.path.legs[o.leg].start - 6).heading;
    for (const [id, line] of lanes) {
      const k = Math.floor(id); // both lanes of one street
      // Whoever is closest to the end of the block goes first.
      line.sort((a, b) => left(a) - left(b) || (a.id < b.id ? -1 : 1));
      line.forEach((o, i) => {
        const leg = o.path.legs[o.leg], ahead = line[i - 1], late = o.want - o.d, corner = city.streets[k].from;
        let goal = Math.min(o.want, o.stop), rolling = false; // whether whatever is ahead is on the move
        const behind = (d, speed) => { if (d < goal) { goal = d; rolling = speed > 5; } };
        if (ahead) behind(leg.end + leg.remaining - left(ahead) - (ahead.size + o.size) / 2 - GAP, ahead.speed);
        for (const t of tails.get(id) ?? []) behind(leg.end + t.into - (t.size + o.size) / 2 - GAP, t.speed);
        if (inTheWay.length || bikes.length) {
          const here = pose(o.path, o.d), sin = Math.sin(here.heading), cos = Math.cos(here.heading);
          const brake = (b, reach) => {
            const dx = b.x - here.x, dy = b.y - here.y, front = dx * sin + dy * cos;
            if (front > 0 && front < 90 && Math.abs(dx * cos - dy * sin) < reach) {
              // A player cutting across this lane may leave too little room
              // to stop. Bound emergency braking at 20 ft/s² by inverting
              // the speed cap below. Fixed schedules and queues still win.
              const emergency = b.dynamic ? Math.max(0, o.speed - 20 * dt - .5) ** 2 / 22 : 0;
              behind(o.d + Math.max(emergency, front - (b.size + o.size) / 2 - GAP), 0);
            }
          };
          for (const b of inTheWay) brake(b, 6.5);
          for (const b of bikes) brake(b, 4.2);
        }
        if (o.fresh) {
          // At the edge of view a trip can arrive on schedule in the middle
          // of a delayed queue. Join the back if there isn't a gap to enter.
          for (let j = i + 1; j < line.length; j++) {
            const q = line[j];
            if (q.fresh) continue;
            const at = leg.end + leg.remaining - left(q), room = (q.size + o.size) / 2 + GAP;
            if (goal >= at + room) break;
            goal = Math.min(goal, at - room);
          }
          o.d = clamp(goal, 0, o.path.length);
          o.speed = 0;
          return;
        }
        // The arrival just moved behind us. The next admission pass will
        // sort it there. Don't brake for its old position in the meantime.
        if (ahead?.fresh && left(ahead) > left(o)) return;
        // Wait at the curb for a gap before pulling out.
        if (o.d < 1 && !o.leg && o.car.trip.startsParked && late < PATIENCE &&
            line.some((q) => q !== o && q.d > 1 && left(q) - left(o) < 45 && left(o) - left(q) < 22)) { o.speed = 0; return; }
        if (o.leg && setback.get(corner) && o.d <= leg.start + 0.001) {
          // Enter the corner only when nobody is crossing it and there is room beyond it,
          // or the cars ahead are moving on.
          const from = o.path.legs[o.leg - 1].k, own = bearing(o);
          let busy = false, response = waiting.has(corner) && !o.car.service;
          for (const q of inside.get(corner) ?? []) {
            if (q === o || (q.stop < Infinity && q.speed < 1)) continue;
            if ((o.car.service || q.car.service) && q.path.legs[q.leg].line !== leg.line &&
                (!(o.waited > TURN * 2) || q.speed > 1)) response = true;
            if (across(own, bearing(q)) || (q.path.legs[q.leg].k === k && q.path.legs[q.leg - 1].k !== from)) busy = true;
          }
          o.waited = (busy || response) ? (o.waited ?? 0) + dt : 0;
          // A responder and crossing traffic yield to the first vehicle in
          // the intersection, even when the normal courtesy timer expires.
          if (response || (late < PATIENCE && ((busy && o.waited < TURN) || (!rolling && goal < Math.min(leg.enter + 6, leg.end))))) goal = Math.min(goal, leg.start);
          else if (goal > o.d) put(inside, corner, o);
        }
        // Ease up to a sensible speed and brake for whatever is ahead.
        const room = Math.max(0, goal - o.d), turning = o.leg && o.d < leg.enter && leg.enter - leg.start > 12;
        const top = Math.min(turning ? 20 : city.streets[k].major === "0" ? 34 : 42, Math.sqrt(2 * 11 * room) + 0.5);
        o.speed = Math.min(top, o.speed + 9 * dt);
        const by = Math.min(room, o.speed * dt);
        // A long frame or a car catching up to its schedule must not
        // skip the next corner's admission check.
        o.d = Math.min(o.d + by, leg.end);
        if (room < 0.001) o.speed = 0; // not by distance moved, which is tiny on a fast screen
      });
    }
  }

  // carsAt is traffic() from the model. dt is in seconds. Returns the cars to draw.
  function update(carsAt, minute, x, y, range, dt) {
    const jumped = carsAt !== source || last === null || Math.abs(minute - last) > Math.max(0.12, (dt / 60) * 3) || minute < last;
    if (jumped) { cars.clear(); curb.clear(); listed = -Infinity; }
    if (carsAt !== source) released.clear();
    source = carsAt;
    last = minute;
    // Refresh a moving view only at the normal time or distance step.
    // Starting a ride or resizing can change its radius without moving.
    let arrivals = false;
    if (lastRange !== range || Math.abs(minute - listed) > 0.02 || Math.hypot(x - listedAt[0], y - listedAt[1]) > 60) {
      listed = minute;
      lastRange = range;
      listedAt = [x, y];
      for (const c of carsAt(minute, AHEAD, x, y, range)) {
        if (cars.has(c.id) || released.has(c.id)) continue;
        const p = locate(city, c, minute);
        if (p.state !== "gone" && Math.hypot(p.x - x, p.y - y) < range) take(c, minute);
      }
      for (const [id, o] of cars) {
        const p = pose(o.path, o.d);
        if (Math.hypot(p.x - x, p.y - y) > range + 150) drop(id);
        else if (o.fresh) arrivals = true;
      }
    }
    // New arrivals line up behind whoever is already there before anyone sees them.
    if (arrivals) {
      for (let n = 0; n < 4; n++) step(minute, 0);
      // A scheduled trip entering a congested view may have caught
      // up to a delayed responder. Wait for a gap before admitting it.
      const active = [...cars.values()].filter(o => !o.fresh && o.car.service && o.pose);
      for (const o of cars.values()) if (o.fresh) {
        if (active.length && active.some(a => overlaps(a, a.pose, o, pose(o.path, o.d)))) drop(o.id);
        else o.fresh = false;
      }
    }
    step(minute, dt);
    const out = [];
    for (const o of cars.values()) {
      // Off the edge of the map: the only way a car ever leaves the street.
      if (!o.car.trip.endsParked && o.d >= o.path.length - 1 && minute >= o.car.end) { drop(o.id); continue; }
      o.pose = pose(o.path, o.d);
      o.parked = o.off;
      // A car without a curb space fades out before it would cross the sidewalk: 0 on the street, 1 out of sight.
      const [leaves, ends] = o.spots, gone = (spot, left) => (spot && spot.n === null ? 1 - clamp((left - FADE) / 14, 0, 1) : 0);
      o.away = Math.max(gone(leaves, o.d), gone(ends, o.path.length - o.d));
      if (!o.car.trip.startsParked && (minute < o.car.start || (o.d < 1 && o.want > 30))) continue; // waiting to drive onto the map
      out.push(o);
    }
    return out;
  }
  // Take a car out of the simulation, for someone else to drive.
  const release = (id) => { released.add(id); if (cars.has(id)) drop(id); };
  return { update, cars, release, inTheWay, bikes };
}

// Cars near a point with enough of their trip left to be worth riding in, nearest first.
export function rides(cars, minute, x, y, most = 6, least = 1.5) {
  const far = (o) => Math.hypot(o.pose.x - x, o.pose.y - y);
  return cars.filter((o) => !o.parked && !o.away && o.car.end - minute >= least).sort((a, b) => far(a) - far(b)).slice(0, most)
    .map((o) => ({ o, feet: far(o), minutes: o.car.end - minute }));
}
