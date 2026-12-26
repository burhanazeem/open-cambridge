import { clamp, wrap } from "./circuit-course.mjs";
export const grid = [0, 31, 62, 93];
export function newRace(course, laps = 1) {
  const racers = grid.map((d, i) => ({
    d,
    speed: 0,
    offset: (i % 2 ? 1 : -1) * 4,
    side: 0,
    steer: 0,
    braking: false,
    finish: null,
    hit: 0,
  }));
  return {
    course,
    laps,
    racers,
    player: racers[0],
    time: 0,
    lapStart: 0,
    times: [],
    charge: 0.75,
    boost: false,
    rank: 4,
    flash: 0,
    split: 0,
    drafting: false,
  };
}
const reduced = (v, k) => Math.sign(v) * Math.max(0, Math.abs(v) - k);
function fixed(state, input, dt) {
  const { course, player: p, racers } = state;
  if (p.finish != null) return;
  const duration = state.laps * course.length;
  state.time += dt;
  state.flash = Math.max(0, state.flash - dt);
  state.split = Math.max(0, state.split - dt);
  for (let i = 0; i < racers.length; i++) {
    const r = racers[i];
    r.hit = Math.max(0, r.hit - dt);
    const road = course.sample(r.d);
    let gas, brake, steer;
    if (!i) {
      gas = input.gas;
      brake = input.brake;
      steer = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      state.drafting =
        p.speed > 60 &&
        racers.some((q) => q !== p && q.d - p.d > 16 && q.d - p.d < 100 && Math.abs(q.offset - p.offset) < 5);
      state.boost = !!input.boost && !brake && state.charge > 0;
      state.charge = clamp(
        state.charge +
          dt *
            (state.boost ? -0.29 : brake && p.speed > 18 ? 0.165 : input.boost ? 0 : state.drafting ? 0.13 : 0.029),
        0,
        1,
      );
    } else {
      const pace = [0, 0.86, 0.98, 1.012][i] + clamp((p.d - r.d) / 12000, -0.018, 0.075);
      const ahead = course.sample(r.d + 31);
      let goal = Math.sin(r.d * 0.0028 + i * 2.43) * 4.3 + clamp(ahead.bend * 680, -4, 4);
      for (const q of racers) {
        if (q === r) continue;
        const gap = wrap(q.d - r.d, course.length);
        if (gap > 0 && gap < 57 && Math.abs(q.offset - goal) < 7.6)
          goal = q.offset > (road.right - road.left) / 2 ? -road.left + 0.6 : road.right - 0.6;
      }
      steer = clamp((clamp(goal, -road.left + 0.4, road.right - 0.4) - r.offset) * 0.29 - r.side * 0.036, -1, 1);
      const speed = Math.min(road.target, 171) * pace;
      brake = r.speed > speed + 3;
      gas = r.speed < speed;
    }
    r.steer += (steer - r.steer) * Math.min(1, dt * 10);
    r.braking = !!brake;
    const boosted = i === 0 && state.boost;
    const accel = brake ? -77 : boosted ? 65 : gas ? (i ? 31 + i * 2.65 : 39) : -6.5;
    r.speed = clamp(r.speed + dt * (accel - 0.00123 * r.speed * r.speed), 0, 228);
    // Heading follows the course. Lateral inertia pushes toward the outside
    // of a bend. Braking or countersteering early protects exit speed.
    const slip = clamp(road.bend * r.speed * r.speed, -430, 430);
    const control = clamp(r.speed * 0.74, 0, 37);
    r.side += (r.steer * control - clamp(slip * (i ? 0.045 : 0.102), -45, 45) - r.side) * Math.min(1, dt * 6.8);
    r.side = reduced(r.side, dt * 1.3);
    r.offset += r.side * dt;
    if (r.offset > road.right || r.offset < -road.left) {
      r.offset = clamp(r.offset, -road.left, road.right);
      if (r.hit === 0 && r.speed > 24) {
        r.speed *= 0.62;
        r.hit = 0.48;
        if (!i) state.flash = 0.57;
      }
      // Rebound toward clear pavement. Repeated contact requires
      // another steering input or continued outward drift.
      r.side = -Math.sign(r.offset) * Math.max(Math.abs(r.side) * 0.19, Math.min(r.speed * 0.12, 10));
    }
    // Assist late braking progressively. At the MIT slip lane this
    // bounds camera rotation even if the driver never lifts.
    const safe = Math.min(road.limit, road.target * 1.22 + 3);
    if (r.speed > safe * 1.1) r.speed = Math.max(safe, r.speed - dt * (r.speed - safe) * 6);
    const before = r.d;
    r.d += dt * r.speed;
    if (r.d >= duration && r.finish === null) r.finish = state.time - (r.d - duration) / Math.max(0.01, r.speed);
    if (!i && Math.floor(r.d / course.length) > state.times.length) {
      const line = (state.times.length + 1) * course.length;
      const t = state.time - (dt * (r.d - line)) / (r.d - before);
      state.times.push(t - state.lapStart);
      state.lapStart = t;
      state.split = 3.5;
    }
  }
  // Bumper contact uses signed, wrapped distance so racers remain solid on
  // the seam. Finished competitors keep driving away from the timing line.
  for (let i = 0; i < racers.length; i++)
    for (let j = i + 1; j < racers.length; j++) {
      const a = racers[i],
        b = racers[j];
      if (a.finish != null || b.finish != null) continue;
      const gap = wrap(b.d - a.d + course.length / 2, course.length) - course.length / 2;
      const side = b.offset - a.offset;
      if (Math.abs(gap) >= 15 || Math.abs(side) >= 6.6) continue;
      const first = gap >= 0 ? b : a,
        second = gap >= 0 ? a : b;
      if (Math.abs(gap) < 10 && Math.abs(side) > 3.5) {
        const direction = Math.sign(side);
        a.side = Math.min(0, a.side * direction) * direction - direction * 5;
        b.side = Math.max(0, b.side * direction) * direction + direction * 5;
      } else {
        const delta = Math.max(0, second.speed - first.speed);
        // Only forward integration can cross a lap line. Never snap the
        // leading vehicle through a corner to resolve a side impact.
        const line = (Math.floor(first.d / course.length) + 1) * course.length;
        first.d += Math.min(15 - Math.abs(gap), dt * 24, Math.max(0, line - first.d - 0.001));
        first.speed += delta * 0.35;
        second.speed = Math.max(0, second.speed - delta * 0.92 - 1);
      }
    }
  state.rank =
    1 +
    racers.slice(1).filter((q) => (p.finish != null ? q.finish != null && q.finish < p.finish : q.d > p.d)).length;
}
export function advance(state, input, seconds) {
  if (!Number.isFinite(seconds) || seconds <= 0) return;
  const steps = Math.ceil(seconds * 120);
  for (let i = 0; i < steps; i++) fixed(state, input, seconds / steps);
  return state;
}
