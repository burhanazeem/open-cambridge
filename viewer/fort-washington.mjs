// Fort Washington, the earthwork of 1775 on Waverly Street. The 2021 USGS lidar
// shapes the banks and places the cannon, flagpole and gate piers. Sizes come
// from the 1934 measured drawings. walk/fort-washington.md lists the estimates.
import * as T from "three";
import { addFlag } from "./flag-cloth.mjs";
import { batch } from "./place-kit.mjs";
import { fences, mounds } from "./fort-washington-survey.mjs";

export { fences };
export const fort = { x: 2130, y: -7789 };
export const pole = { x: 2130.4, y: -7788.9, h: 81 };
// Place of the trunnions, and the way each barrel points.
export const guns = [
  { x: 2180.2, y: -7769, out: [0.93, 0.37] },
  { x: 2184, y: -7802.9, out: [0.99, -0.14] },
  { x: 2155, y: -7840, out: [0.44, -0.9] },
];
// a runs north-east along Waverly Street, o runs out to the sidewalk.
const U = [0.596, 0.803], O = [-0.803, 0.596];
export const gate = { x: 2065.9, y: -7739.1, half: 7.56 };
const GRANITE = 0xa8a396, LIGHT = 0xb5b0a3, SHADE = 0x8f8a7e, IRON = 0x1d2022, SOFT = 0x2a2e30, BRONZE = 0x3b352d, WHITE = 0xe9e8e2;
const LAWN = 0.5;

// Extra height underfoot, so visitors can climb the banks.
export function fortLift(x, y) {
  const { west, south, step, rows } = mounds, u = (x - west) / step, v = (y - south) / step;
  if (u < 0 || v < 0 || u > rows[0].length - 1 || v > rows.length - 1) return 0;
  const i = Math.min(Math.floor(u), rows[0].length - 2), j = Math.min(Math.floor(v), rows.length - 2), s = u - i, t = v - j;
  return ((rows[j][i] * (1 - s) + rows[j][i + 1] * s) * (1 - t) + (rows[j + 1][i] * (1 - s) + rows[j + 1][i + 1] * s) * t) / 10;
}

// Turf over the banks. It sinks below Walk's lawn where the banks run out.
function turf(terrain, grass) {
  const { west, south, step, rows } = mounds, p = [], uv = [], tint = [], ix = [], n = (rows[0].length - 1) * 2 + 1, m = (rows.length - 1) * 2 + 1;
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
    const x = west + (i * step) / 2, y = south + (j * step) / 2, h = fortLift(x, y);
    p.push(x, terrain.elevationAt(x, y) + LAWN + h - 0.3 * (1 - Math.min(1, h / 0.3)), -y);
    uv.push(x / (grass?.w ?? 8), y / (grass?.h ?? 8));
    // Darker on the steep sides, so the banks read against the lawn.
    const slope = Math.hypot(fortLift(x + 2, y) - fortLift(x - 2, y), fortLift(x, y + 2) - fortLift(x, y - 2)) / 4, k = 1 - 0.4 * Math.min(1, slope);
    tint.push(0.66 * k, 0.72 * k, 0.72 * k);
    if (i && j) { const q = j * n + i; ix.push(q - n - 1, q - n, q, q - n - 1, q, q - 1); }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setAttribute("color", new T.Float32BufferAttribute(tint, 3));
  g.setIndex(ix);
  g.computeVertexNormals();
  const mesh = new T.Mesh(g, grass?.mat ?? new T.MeshLambertMaterial({ color: 0x6f7f46 }));
  mesh.name = "Fort Washington earthworks";
  mesh.receiveShadow = true;
  return mesh;
}

const frame = ([x, y], u, v, z) => (a, o, h) => [x + a * u[0] + o * v[0], y + a * u[1] + o * v[1], z + h];
const box = (at, a, A, o, D, h) => [at(a, o, h), at(A, o, h), at(A, D, h), at(a, D, h)];
const slab = (b, at, a, A, o, D, h, H, color, cap = color) => b.loft(box(at, a, A, o, D, h), box(at, a, A, o, D, H), color, cap);
// Rows of [distance along, radius], turned about a line from `from` along `way`.
function turned(b, from, way, rows, color, sides = 14) {
  const at = (d) => from.map((q, i) => q + way[i] * d);
  for (let i = 1; i < rows.length; i++) b.tube(at(rows[i - 1][0]), at(rows[i][0]), rows[i - 1][1], color, rows[i][1], sides);
}

function gun(b, { x, y, out }, z) {
  const left = [-out[1], out[0]], at = frame([x, y], out, left, z), TRUNNION = 2.81, tilt = (22 * Math.PI) / 180;
  const way = [out[0] * Math.cos(tilt), out[1] * Math.cos(tilt), Math.sin(tilt)];
  turned(b, at(0, 0, TRUNNION), way, [[-4.3, 0.05], [-4.25, 0.17], [-4.05, 0.22], [-3.85, 0.13], [-3.7, 0.2], [-3.5, 0.62], [-3.4, 0.76], [-3.2, 0.76], [-3.15, 0.7], [-2.6, 0.69], [-2.55, 0.73], [-2.45, 0.68], [0.3, 0.6], [0.35, 0.56], [3.1, 0.44], [3.15, 0.49], [3.25, 0.44], [3.85, 0.56], [4.1, 0.57], [4.17, 0.5]], SOFT, 16);
  const mouth = [0, 1, 2].map((i) => at(0, 0, TRUNNION)[i] + way[i] * 4.17);
  turned(b, mouth, way, [[0, 0.27], [0.012, 0.27]], 0x0b0c0d, 14);
  b.tube(at(0, -0.98, TRUNNION), at(0, 0.98, TRUNNION), 0.21, IRON, 0.21, 10);
  // Each cheek of the iron carriage is a frame of flat bars.
  for (const s of [-1, 1]) {
    const bar = (f, h, F, H, w) => {
      const l = Math.hypot(F - f, H - h), u = (-(H - h) * w) / l / 2, v = ((F - f) * w) / l / 2;
      const ring = (d) => [at(f - u, d, h - v), at(F - u, d, H - v), at(F + u, d, H + v), at(f + u, d, h + v)];
      b.loft(ring(s * 0.8), ring(s * 1.02), IRON);
    };
    for (const q of [[0.45, 0.7, 0.18, 2.65, 0.4], [0.2, 2.62, -4.55, 0.85, 0.36], [0.4, 0.9, -1.9, 0.95, 0.3], [-1.1, 0.95, -0.35, 2.2, 0.3], [-1.9, 0.95, -2.6, 1.55, 0.3], [-1.9, 0.95, -3.6, 0.62, 0.3], [-3.6, 0.62, -4.7, 0.55, 0.36], [-4.55, 0.9, -4.75, 0.3, 0.3]]) bar(...q);
    for (const [f, r] of [[0.2, 0.74], [-3.6, 0.4]]) {
      b.tube(at(f, s * 1.08, r), at(f, s * 1.42, r), r, SOFT, r, 18);
      b.tube(at(f, s * 1.4, r), at(f, s * 1.52, r), r * 0.3, IRON, r * 0.3, 10);
    }
  }
  for (const [f, h, r] of [[0.2, 0.74, 0.16], [-3.6, 0.4, 0.13], [-1.9, 0.95, 0.08]]) b.tube(at(f, -1.05, h), at(f, 1.05, h), r, IRON, r, 8);
}

// Granite gate pier with an upright cannon carved on its street side.
function pier(b, at, side) {
  slab(b, at, -1.55, 1.55, -1.55, 1.55, -0.8, 1.35, GRANITE);
  const cut = (w, h) => { const c = w * 0.22; return [[c - w, -w], [w - c, -w], [w, c - w], [w, w - c], [w - c, w], [c - w, w], [-w, w - c], [-w, c - w]].map(([a, o]) => at(a, o, h)); };
  const rows = [[1.5, 1.35], [1.25, 1.65], [1.2, 7.95], [1.32, 8.05], [1.4, 8.2]];
  for (let i = 1; i < rows.length; i++) b.loft(cut(...rows[i - 1]), cut(...rows[i]), i === 2 ? LIGHT : GRANITE);
  b.loft(box(at, -1.4, 1.4, -1.4, 1.4, 8.2), box(at, -1.95, 1.95, -1.95, 1.95, 8.6), GRANITE);
  slab(b, at, -2.02, 2.02, -2.02, 2.02, 8.6, 9.2, LIGHT);
  b.loft(box(at, -2.02, 2.02, -2.02, 2.02, 9.2), box(at, -0.02, 0.02, -0.02, 0.02, 9.55), SHADE);
  slab(b, at, -0.95, 0.95, 1.15, 1.27, 7.3, 7.82, BRONZE);
  turned(b, at(0, 1.2, 0), [0, 0, 1], [[1.95, 0.08], [2.05, 0.17], [2.2, 0.13], [2.35, 0.36], [2.45, 0.44], [4.4, 0.38], [4.45, 0.35], [6.5, 0.28], [6.55, 0.34], [6.65, 0.28], [6.95, 0.36], [7.15, 0.33]], LIGHT, 14);
  b.tube(at(-0.55, 1.25, 4.25), at(0.55, 1.25, 4.25), 0.12, LIGHT, 0.12, 8);
  // Round stone that kept wheels off the pier.
  b.tube(at(-side * 1.2, 1.15, -0.8), at(-side * 1.75, 1.15, 0.75), 0.72, GRANITE, 0.7, 12);
  b.tube(at(-side * 1.75, 1.15, 0.75), at(-side * 1.6, 1.15, 1.3), 0.7, GRANITE, 0.25, 12);
}

// One picket with its share of the cast band below. Every other one is a halberd.
function picket(halberd) {
  const b = batch(), at = (a, h) => [a, 0, h], top = halberd ? 5.72 : 5.45;
  b.tube(at(0, 0.7), at(0, 4.95), 0.068, IRON, 0.068, 5);
  b.tube(at(0, 4.95), at(0, 5.12), 0.06, IRON, 0.12, 4);
  b.tube(at(0, 5.12), at(0, top), 0.12, IRON, 0.01, 4);
  if (halberd) for (const s of [-1, 1]) b.quad(s < 0 ? [at(0, 4.92), at(0, 5.1), at(-0.3, 5.2), at(-0.36, 5), at(-0.28, 4.78)] : [at(0, 4.94), at(0, 5.06), at(0.36, 4.86)], IRON);
  for (let i = 0; i < 8; i++) {
    const p = (k, r) => at(r * Math.cos((k * Math.PI) / 4), 0.41 + r * 0.93 * Math.sin((k * Math.PI) / 4));
    b.quad([p(i, 0.31), p(i + 1, 0.31), p(i + 1, 0.22), p(i, 0.22)], SOFT);
  }
  return b.mesh(halberd ? "Fort Washington fence halberds" : "Fort Washington fence spears", false);
}
// Fence post cast as an upright cannon, on a granite block.
function post() {
  const b = batch(), at = frame([0, 0], [1, 0], [0, 1], 0);
  slab(b, at, -0.65, 0.65, -0.65, 0.65, -0.8, 1.05, GRANITE, LIGHT);
  turned(b, [0, 0, 0], [0, 0, 1], [[1.05, 0.42], [1.15, 0.42], [1.25, 0.2], [1.45, 0.24], [1.6, 0.18], [1.7, 0.45], [1.85, 0.48], [3.95, 0.42], [4, 0.38], [6.1, 0.29], [6.15, 0.35], [6.25, 0.3], [6.6, 0.37], [6.75, 0.34], [6.8, 0.12], [6.95, 0.12], [7.05, 0.21], [7.2, 0.19], [7.27, 0.05]], IRON, 12);
  b.tube([0, -0.62, 3.6], [0, 0.62, 3.6], 0.13, IRON, 0.13, 8);
  return b.mesh("Fort Washington fence posts");
}

// Runs of fence between turns, without the open leaf at the gate.
export function runs() {
  const list = [];
  for (const [id, line] of fences) {
    const p = Array.from({ length: line.length / 2 }, (_, i) => [line[2 * i] / 10, line[2 * i + 1] / 10]);
    const first = id === 12938 ? 2 : 0;
    for (let i = first + 1; i < p.length; i++) if (Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]) > 0.5) list.push([p[i - 1], p[i]]);
  }
  return list;
}

function fence(group, bars, ground, z) {
  const spots = [[], []], posts = [], half = [];
  const place = (list, x, y, turn, h = ground(x, y)) => list.push(new T.Matrix4().makeRotationY(turn).setPosition(x, h, -y));
  for (const [[x, y], [X, Y]] of runs()) {
    const l = Math.hypot(X - x, Y - y), turn = Math.atan2(Y - y, X - x), at = (d) => [x + ((X - x) * d) / l, y + ((Y - y) * d) / l], bays = Math.max(1, Math.round(l / 9.7));
    for (let k = 0; k <= bays; k++) { const q = at((l * k) / bays); if (Math.hypot(q[0] - gate.x, q[1] - gate.y) > gate.half + 2.5 && !posts.some((m) => Math.hypot(m.elements[12] - q[0], -m.elements[14] - q[1]) < 1)) place(posts, ...q, turn); }
    for (let k = 0; k < bays; k++) {
      const a = (l * k) / bays, w = l / bays, n = Math.max(1, Math.round((w - 1) / 0.625)), p = at(a), q = at(a + w);
      for (let i = 0; i < n; i++) place(spots[i % 2], ...at(a + 0.5 + ((w - 1) * (i + 0.5)) / n), turn);
      for (const [h, r] of [[0.1, 0.07], [0.72, 0.08], [4.6, 0.075]]) bars.tube([...p, ground(...p) + h], [...q, ground(...q) + h], r, IRON, r, 5);
    }
  }
  // The closed gate has two leaves between the piers.
  const at = frame([gate.x, gate.y], U, O, z), W = gate.half - 1.3, turn = Math.atan2(U[1], U[0]);
  for (let i = 0; i < 20; i++) { const [x, y] = at(-W + (2 * W * (i + 0.5)) / 20, 0, 0); place(half, x, y, turn, z); }
  half.forEach((m, i) => spots[i % 2].push(m));
  for (const [h, r] of [[0.1, 0.07], [0.72, 0.08], [4.6, 0.075]]) bars.tube(at(-W, 0, h), at(W, 0, h), r, IRON, r, 5);
  for (const a of [-W, -0.08, 0.08, W]) bars.tube(at(a, 0, 0.1), at(a, 0, 4.9), 0.09, IRON, 0.09, 6);
  for (const [unit, list] of [[picket(false), spots[0]], [picket(true), spots[1]], [post(), posts]]) {
    const m = new T.InstancedMesh(unit.geometry, unit.material, list.length);
    list.forEach((q, i) => m.setMatrixAt(i, q));
    m.name = unit.name;
    m.castShadow = unit.castShadow;
    m.receiveShadow = true;
    m.computeBoundingSphere();
    group.add(m);
  }
}

export const nearFort = (x, y) => Math.hypot(x - fort.x, y - fort.y) <= 900;

export function fortWashington(group, x, y, terrain, grass) {
  if (!nearFort(x, y)) return;
  const ground = (a, c) => terrain.elevationAt(a, c) + LAWN + fortLift(a, c) - 0.05, b = batch(), bars = batch();
  for (const g of guns) gun(b, g, ground(g.x, g.y));
  const z = ground(gate.x, gate.y);
  for (const s of [-1, 1]) pier(b, frame([gate.x + s * gate.half * U[0], gate.y + s * gate.half * U[1]], U, O, z), s);
  const base = ground(pole.x, pole.y);
  b.tube([pole.x, pole.y, base - 0.5], [pole.x, pole.y, base + 0.5], 0.75, WHITE, 0.6, 14);
  b.tube([pole.x, pole.y, base + 0.4], [pole.x, pole.y, base + pole.h], 0.42, WHITE, 0.17, 12);
  b.tube([pole.x, pole.y, base + pole.h], [pole.x, pole.y, base + pole.h + 0.6], 0.32, 0xb08a35, 0.3, 10);
  fence(group, bars, ground, z);
  group.add(turf(terrain, grass), b.mesh("Fort Washington cannon, piers and flagpole"), bars.mesh("Fort Washington fence rails", false));
  addFlag(group, { X: pole.x, Y: pole.y, u: 1, v: 0 }, [0, base + pole.h - 1, 0], 6, 10);
}
