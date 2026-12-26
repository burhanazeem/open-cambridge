import { clamp, mix, drive, sample, end, createDrive } from "./memorial-course.mjs";
import { bikePath } from "./memorial-paths.mjs";

// The two courses have the same number of stations, not the same distance.
// Direction, steering and time always use the chosen vehicle's real line.
const chain = [0];
for (let i = 1; i < bikePath.length; i++) {
  const [x, y, h] = bikePath[i - 1],
    b = bikePath[i];
  chain.push(chain[i - 1] + Math.hypot(b[0] - x, b[1] - y, b[2] - h));
}
export function travel(vehicle, d) {
  if (vehicle !== "bike") return d;
  const i = clamp(Math.floor(d / 5), 0, chain.length - 2);
  return mix(chain[i], chain[i + 1], d / 5 - i);
}
function station(s) {
  let l = 0,
    h = chain.length - 1;
  if (s >= chain[h]) return end;
  while (h - l > 1) {
    const i = (l + h) >> 1;
    if (chain[i] > s) h = i;
    else l = i;
  }
  return 5 * (l + (s - chain[l]) / (chain[h] - chain[l]));
}
export function startRide(vehicle = "bike", d = 0) {
  const state = { ...createDrive(), vehicle, d };
  if (vehicle === "bike") state.offset = 0;
  return state;
}
export const routePoint = (vehicle, d, offset = 0, span = 10) =>
  sample(d, offset, span, vehicle === "bike" ? bikePath : undefined);
export function turn(d) {
  const a = routePoint("bike", d - 10, 0, 7),
    b = routePoint("bike", d + 10, 0, 7);
  return Math.sin(b.yaw - a.yaw) / 20;
}
export function advance(s, inputs, dt, cruise = false) {
  if (s.vehicle !== "bike") return drive(s, inputs, dt, cruise);
  if (s.finished) return;
  const v = s.speed,
    curvature = turn(s.d);
  const target = cruise ? 32 : 59;
  const effort = cruise
    ? clamp((target - v) * 1.4, -16, 9)
    : inputs.brake
      ? -27
      : inputs.gas
        ? 11 * (1 - (v / target) ** 2)
        : -1.6 - 0.0011 * v * v;
  s.speed = clamp(v + dt * effort, 0, 59);
  s.steer = mix(s.steer, +inputs.right - +inputs.left, 1 - Math.exp(-dt * 10));
  const desired = cruise ? 0 : 1.64 * s.steer - clamp(v * v * curvature * 0.052, -2.8, 2.8);
  s.side += (38 * (desired - s.offset) - 11.6 * s.side) * dt;
  s.offset += s.side * dt;
  s.edge = Math.max(0, s.edge - dt);
  if (Math.abs(s.offset) > 1.8) {
    if (!s.edge) s.penalty += 1.5;
    s.edge = 0.9;
    s.offset = clamp(s.offset, -1.8, 1.8);
    s.side *= 0.18;
    s.speed *= Math.exp(-dt * 1.55);
  }
  const pos = travel("bike", s.d),
    delta = (s.speed + v) * 0.5 * dt;
  s.seconds += dt * (delta ? Math.min(1, (chain.at(-1) - pos) / delta) : 1);
  s.d = station(pos + delta);
  s.finished = s.d === end;
}
