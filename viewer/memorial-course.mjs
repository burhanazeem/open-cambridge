// Station is measured along the municipal centerline, in US survey feet.
import data from "../walk/memorial-ground.json" with { type: "json" };
export const path = data.drive;
export const end = 5 * (path.length - 1);
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const mix = (a, b, x) => a + (b - a) * x;
export const segments = [
  [0, "Longfellow Bridge"],
  [1250, "Kendall Square"],
  [2670, "MIT · Killian Court"],
  [3900, "Massachusetts Avenue"],
  [4850, "MIT · Baker House"],
  [6680, "Charles River"],
  [8880, "Reid Overpass"],
  [10560, "Cambridgeport"],
  [12790, "River Street"],
  [13820, "Western Avenue"],
  [15100, "Harvard · River Houses"],
  [17135, "Anderson Bridge"],
  [18850, "Riverbend Park"],
  [20850, "Gerry’s Landing"],
];
function at(d, path) {
  const x = d / 5,
    i = clamp(Math.floor(x), 0, path.length - 2);
  const a = path[i],
    b = path[i + 1];
  return [mix(a[0], b[0], x - i), mix(a[1], b[1], x - i), mix(a[2], b[2], x - i)];
}
export function sample(d, shift = 0, smooth = 10, pathPoints = path) {
  const a = at(d - smooth, pathPoints),
    b = at(d + smooth, pathPoints),
    p = at(d, pathPoints);
  const yaw = Math.atan2(b[0] - a[0], b[1] - a[1]);
  const u = Math.sin(yaw),
    v = Math.cos(yaw);
  return {
    x: p[0] + v * shift,
    y: p[1] - u * shift,
    h: p[2],
    u,
    v,
    yaw,
    grade: Math.atan2(b[2] - a[2], 2 * smooth),
  };
}
export function bend(d, span = 48) {
  const a = sample(d - span),
    b = sample(d + span);
  return Math.sin(b.yaw - a.yaw) / (span * 2);
}
export function sector(d) {
  return segments.findLast((s) => d >= s[0])[1];
}
// The GIS drive samples trace the middle of the two westbound lanes.
// Follow the Cambridge lane, easing inward before tighter fork tapers.
export function lane(d) {
  return 4.55 - 1.3 * Math.exp(-(((d - 1250) / 165) ** 2)) - 1.8 * Math.exp(-(((d - 21120) / 110) ** 2));
}
export function createDrive() {
  return {
    d: 0,
    speed: 0,
    offset: lane(0),
    side: 0,
    seconds: 0,
    penalty: 0,
    edge: 0,
    steer: 0,
    finished: false,
  };
}
export const mph = 15 / 22;
export function drive(state, inputs, dt, cruise = false) {
  if (state.finished) return;
  const sweeper = state.vehicle === "sweeper";
  const curve = bend(state.d),
    v = state.speed;
  const steering = +inputs.right - +inputs.left;
  const force = v * v * curve;
  // A lane-following assist holds the road, but pushing too hard in a bend
  // carries the car wide. Steering into it protects both speed and time.
  state.steer = mix(state.steer, steering, 1 - Math.exp(-dt * 9));
  const acceleration = cruise
    ? clamp(((sweeper ? 43 : 66) - v) * 1.4, -38, 20)
    : inputs.brake
      ? -49
      : inputs.gas
        ? sweeper
          ? 17 * (1 - (v / 107) ** 2) - 1.6
          : 27 * (1 - (v / 172) ** 2) - 1.6
        : -3.2 - 0.00053 * v * v;
  state.speed = clamp(v + dt * acceleration, 0, 170);
  const neutral = lane(state.d);
  const lean = clamp(force * 0.148, -9, 9);
  const weight = Math.max(0, 1 - Math.abs(lean) / 5.5);
  const desired = cruise
    ? neutral
    : state.steer * 5.1 - lean + neutral * weight * (1 - Math.abs(state.steer));
  state.side += (24 * (desired - state.offset) - 8.3 * state.side) * dt;
  state.offset += state.side * dt;
  state.edge = Math.max(0, state.edge - dt);
  if (Math.abs(state.offset) > 5.5) {
    if (!state.edge) state.penalty += 1.5;
    state.edge = 0.95;
    state.offset = clamp(state.offset, -5.5, 5.5);
    state.side *= 0.22;
    state.speed *= Math.exp(-dt * 1.6);
  }
  const left = end - state.d,
    travel = (v + state.speed) * 0.5 * dt;
  state.seconds += dt * (travel > left ? left / travel : 1);
  state.d = Math.min(end, state.d + travel);
  state.finished = state.d === end;
}
export function clock(s) {
  const cs = Math.floor(100 * s);
  return (
    Math.floor(cs / 6000) +
    ":" +
    String(Math.floor(cs / 100) % 60).padStart(2, "0") +
    "." +
    String(cs % 100).padStart(2, "0")
  );
}
