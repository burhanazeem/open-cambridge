// The granite and iron gate at the south tip of Cambridge Common. The City's
// wall lines and the 2021 USGS lidar give the places and heights. Details follow
// openly licensed photographs. walk/washington-gate.md lists what is estimated.
import { ball, box, frame, scroll, square, wire } from "./johnston-gate.mjs";
import { batch } from "./place-kit.mjs";

// a runs north-east along the gate, o runs out toward Garden Street.
const U = [0.799, 0.602], O = [0.602, -0.799];
export const washington = { x: -2067.75, y: -850.55, pier: 5.07, corner: 14.05, wing: 9.4 };
export const CAP = 10, FINIAL = 12, WALL = 6.1;
// City wall lines that this drawing replaces, tenths of a foot.
export const walls = new Map([
  [7170, [-20634, -8468, -20566, -8417, -20508, -8497]],
  [7171, [-20734, -8666, -20788, -8591, -20720, -8535]],
]);

const GRANITE = 0xa5a196, LIGHT = 0xb3afa3, SHADE = 0x8c887e, DEEP = 0x6f6c64, IRON = 0x1c1f21, BRONZE = 0x2a2623, RELIEF = 0x3a342f;
const slab = (b, at, a, A, o, D, h, H, color, cap = color) => b.loft(box(at, a, A, o, D, h), box(at, a, A, o, D, H), color, cap);

function pier(b, at) {
  slab(b, at, -1.3, 1.3, -1.3, 1.3, -1, 0.3, SHADE, GRANITE);
  slab(b, at, -1.05, 1.05, -1.05, 1.05, 0.3, 9.4, GRANITE);
  for (const [o, u, v] of [[1, U, O], [-1, [-U[0], -U[1]], [-O[0], -O[1]]], [2, O, [-U[0], -U[1]]], [3, [-O[0], -O[1]], U]]) {
    const c = at(0, 0, 0), f = frame(c, u, v, c[2]);
    // A raised strip up each face, two moldings and a row of dentils.
    slab(b, f, -0.58, 0.58, 1, 1.17, 0.3, 7.05, LIGHT);
    slab(b, f, -0.58, 0.58, 1, 1.13, 7.75, 9.05, LIGHT);
    slab(b, f, -0.72, 0.72, 1, 1.32, 7.35, 7.6, LIGHT);
    if (o < 2) for (let i = 0; i < 6; i++) slab(b, f, -0.27 + i * 0.1, -0.21 + i * 0.1, 1.1, 1.17, 7.95, 8.03, DEEP);
    for (let i = 0; i < 9; i++) slab(b, f, -1 + i * 0.235, -0.87 + i * 0.235, 1, 1.28, 9.2, 9.34, SHADE);
  }
  for (const [w, W, h, H, c] of [[1.12, 1.2, 7.05, 7.35, GRANITE], [1.2, 1.12, 7.35, 7.7, GRANITE], [1.1, 1.1, 8.1, 8.2, LIGHT], [1.12, 1.12, 9.05, 9.2, LIGHT], [1.25, 1.4, 9.34, 9.5, GRANITE], [1.5, 1.62, 9.5, 9.75, LIGHT], [1.68, 1.68, 9.75, CAP, LIGHT]])
    b.loft(square(at, w, h), square(at, W, H), c, LIGHT);
  b.loft(square(at, 0.98, CAP), square(at, 0.96, CAP + 0.28), LIGHT);
  b.loft(square(at, 0.9, CAP + 0.28), square(at, 0.42, CAP + 0.62), GRANITE, LIGHT);
  b.tube(at(0, 0, CAP + 0.6), at(0, 0, CAP + 0.85), 0.34, GRANITE, 0.31, 14);
  ball(b, at, FINIAL - 0.64, 0.64, LIGHT, 18);
}

// Wall from s = 0 to l, with its face toward positive d.
function wall(b, f, l, panels) {
  slab(b, f, 0, l, -0.42, 0.42, -1, 5.65, GRANITE);
  slab(b, f, 0, l, -0.5, 0.5, -1, 0.35, SHADE, GRANITE);
  slab(b, f, 0, l, -0.47, 0.47, 5.5, 5.72, SHADE);
  slab(b, f, 0, l, -0.56, 0.56, 5.72, WALL, LIGHT);
  slab(b, f, 0, l, 0.4, 0.5, 3.5, 5.5, LIGHT);
  for (const [s, kind] of panels) {
    if (kind === "plaque") {
      slab(b, f, s - 1.6, s + 1.6, 0.48, 0.58, 3.78, 5.28, BRONZE);
      for (const [a, A, h, H] of [[-1.6, 1.6, 3.78, 3.88], [-1.6, 1.6, 5.18, 5.28], [-1.6, -1.5, 3.78, 5.28], [1.5, 1.6, 3.78, 5.28]]) slab(b, f, s + a, s + A, 0.56, 0.63, h, H, RELIEF);
      // The relief is only suggested: low ground and a few standing shapes.
      slab(b, f, s - 1.35, s + 1.35, 0.56, 0.6, 4, 4.14, RELIEF);
      for (const [a, h] of [[-0.9, 0.55], [-0.45, 0.72], [0.05, 0.62], [0.5, 0.7], [0.95, 0.5]]) b.tube(f(s + a, 0.57, 4.12), f(s + a, 0.57, 4.12 + h), 0.09, RELIEF, 0.05, 6);
      continue;
    }
    // A sunk square with eight bars meeting at a small boss.
    b.quad([f(s - 0.68, 0.505, 3.82), f(s + 0.68, 0.505, 3.82), f(s + 0.68, 0.505, 5.18), f(s - 0.68, 0.505, 5.18)], DEEP);
    for (let i = 0; i < 4; i++) {
      const t = (i * Math.PI) / 4, r = i % 2 ? 0.88 : 0.68, c = Math.cos(t), z = Math.sin(t), w = 0.075;
      const p = (k, m, d) => f(s + k * r * c - m * w * z, d, 4.5 + k * r * z + m * w * c);
      b.loft([p(-1, -1, 0.5), p(1, -1, 0.5), p(1, 1, 0.5), p(-1, 1, 0.5)], [p(-1, -1, 0.6), p(1, -1, 0.6), p(1, 1, 0.6), p(-1, 1, 0.6)], LIGHT);
    }
    b.tube(f(s, 0.5, 4.5), f(s, 0.66, 4.5), 0.17, LIGHT, 0.13, 10);
    for (const [a, A, h, H] of [[-0.78, 0.78, 3.72, 3.84], [-0.78, 0.78, 5.16, 5.28], [-0.78, -0.66, 3.72, 5.28], [0.66, 0.78, 3.72, 5.28]]) slab(b, f, s + a, s + A, 0.48, 0.58, h, H, LIGHT);
  }
}

function post(b, at, finial) {
  slab(b, at, -0.78, 0.78, -0.78, 0.78, -1, 0.35, SHADE, GRANITE);
  slab(b, at, -0.66, 0.66, -0.66, 0.66, 0.35, 5.7, GRANITE);
  slab(b, at, -0.76, 0.76, -0.76, 0.76, 5.7, WALL + 0.08, LIGHT);
  if (!finial) return;
  b.loft(square(at, 0.45, WALL + 0.08), square(at, 0.25, WALL + 0.25), GRANITE, LIGHT);
  ball(b, at, WALL + 0.62, 0.42, LIGHT, 14);
}

// Arch of iron rings with scrollwork and the state shield above it.
export const arch = (a) => 7.55 + 0.8 * (1 - (a / 3.72) ** 2);
function overthrow(b, at) {
  const W = 3.72, n = 18, m = Array.from({ length: n + 1 }, (_, i) => -W + (2 * W * i) / n);
  wire(b, at, m.map((a) => [a, arch(a)]), 0.075);
  wire(b, at, m.map((a) => [a, arch(a) + 0.5]), 0.075);
  for (let i = 0; i < n; i++) {
    const c = (m[i] + m[i + 1]) / 2, h = arch(c) + 0.25, ring = Array.from({ length: 11 }, (_, k) => [c + 0.18 * Math.cos((k * Math.PI) / 5), h + 0.18 * Math.sin((k * Math.PI) / 5)]);
    wire(b, at, ring, 0.035);
  }
  for (const s of [-1, 1]) {
    const f = (a, o, h) => at(s * a, o, h);
    b.tube(f(W, 0, -0.6), f(W, 0, 7.6), 0.1, IRON, 0.1, 8);
    b.tube(f(W, 0, -0.6), f(W, 0, 0.25), 0.16, IRON, 0.16, 8);
    b.tube(f(W, 0, 7.45), f(W, 0, 7.7), 0.17, IRON, 0.17, 8);
    b.tube(f(W, 0, 7.6), f(W, 0, 8.7), 0.07, IRON, 0.07, 6);
    for (const h of [0.6, 7.55, 8.05]) b.tube(f(W, 0, h), f(4.15, 0, h), 0.06, IRON, 0.06, 5);
    wire(b, f, [[3.72, 8.6], [3.35, 8.75], [2.9, 8.72], [2.4, 8.62], [2, 8.9], [1.75, 9.3], [1.55, 9.75], [1.35, 10.15]], 0.075);
    wire(b, f, [[2.2, 8.75], [1.85, 9.15], [1.75, 9.3]], 0.14);
    wire(b, f, [[1.15, 9.95], [0.6, 9.9], [0.25, 9.65], [0.06, 9.25], [0.1, 8.95], [0.45, 8.88]], 0.065);
    wire(b, f, [[1.35, 10.15], [1.15, 9.5], [1, 9.1], [0.7, 8.95]], 0.05);
    wire(b, f, [[2.2, 10.33], [1.6, 10.38], [1.15, 10.6], [0.8, 11.05], [0.6, 11.5]], 0.075);
    wire(b, f, [[1.3, 10.5], [0.95, 10.85]], 0.13);
    wire(b, f, [[0.75, 10.33], [0.5, 10.95], [0.2, 11.0], [0, 10.85]], 0.05);
    for (const [a, h, r, from, turns] of [
      [3.42, 8.42, 0.3, 1.6, 1.3], [2.75, 9.05, 0.32, -1.4, 1.4], [1.95, 9.85, 0.25, -0.6, 1.3], [0.55, 9.42, 0.44, 1.6, -1.4], [1.25, 9.98, 0.2, 1.5, 1.2],
      [1.35, 8.98, 0.19, -1, 1.2], [1.7, 10.62, 0.26, -1.4, 1.4], [0.88, 11.35, 0.27, -1, 1.4], [0.36, 10.66, 0.31, 1.6, -1.4], [2.08, 10.52, 0.15, -1.2, 1.2], [1.2, 11.13, 0.13, 0.8, 1.2],
    ]) scroll(b, f, a, h, r, from, turns, 0.042, 12);
  }
  slab(b, at, -2.24, 2.24, -0.07, 0.07, 10.16, 10.28, IRON);
  // Shield, crest and bracket scrolls. The figure on it is left plain.
  const shield = [[-0.4, 12.05], [-0.4, 11.4], [-0.28, 11.12], [0, 10.92], [0.28, 11.12], [0.4, 11.4], [0.4, 12.05]];
  for (const s of [-1, 1]) b.loft(shield.map(([a, h]) => at(a, 0, h)), shield.map(([a, h]) => at(a * 0.86, s * 0.12, 11.5 + (h - 11.5) * 0.86)), IRON, 0x282b2d);
  b.loft(box(at, -0.2, 0.2, -0.1, 0.1, 12.05), box(at, -0.05, 0.05, -0.04, 0.04, 12.42), IRON);
}

function bench(b, f, l) {
  for (const s of [1.3, l - 1.3]) slab(b, f, s - 0.3, s + 0.3, 0.6, 1.75, -0.8, 1.15, SHADE);
  slab(b, f, 0.5, l - 0.5, 0.5, 2, 1.15, 1.5, GRANITE, LIGHT);
}

export const nearWashingtonGate = (x, y) => Math.hypot(x - washington.x, y - washington.y) <= 900;

export function washingtonGate(group, x, y, terrain) {
  if (!nearWashingtonGate(x, y)) return;
  // Walk's paving stands a little above the bare terrain.
  const z = terrain.elevationAt(washington.x, washington.y) + 0.42, b = batch(), iron = batch(), at = frame([washington.x, washington.y], U, O, z);
  const { pier: P, corner: C, wing } = washington;
  for (const s of [-1, 1]) {
    pier(b, frame(at(s * P, 0, 0), U, O, z));
    const from = s > 0 ? P + 1 : -C + 0.6, l = C - P - 1.6;
    wall(b, frame(at(from, 0, 0), U, O, z), l, [[0.95, "star"], [l / 2, "plaque"], [l - 0.95, "star"]]);
    post(b, frame(at(s * C, 0, 0), U, O, z), s > 0);
    post(b, frame(at(s * C, wing - 0.6, 0), U, O, z), false);
    // The wing faces inward, over a granite bench.
    const w = wing - 1.8, side = s > 0 ? frame(at(C, wing - 1.2, 0), [-O[0], -O[1]], [-U[0], -U[1]], z) : frame(at(-C, 0.6, 0), O, U, z);
    wall(b, side, w, [[1.1, "star"], [w - 1.1, "star"]]);
    bench(b, side, w);
  }
  slab(b, at, -P + 1.1, P - 1.1, -0.6, 0.6, -0.6, 0.08, SHADE, LIGHT);
  overthrow(iron, at);
  group.add(b.mesh("Washington Gate stonework"), iron.mesh("Washington Gate ironwork"));
}
