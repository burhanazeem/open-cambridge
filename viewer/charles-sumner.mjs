// Anne Whitney's seated statue of Charles Sumner, on the planted island between
// Harvard Square and Cambridge Common. The 2021 USGS lidar gives the place, the
// heights and the low mound behind him. Shapes follow openly licensed
// photographs. walk/charles-sumner.md lists what is measured and estimated.
import * as T from "three";
import { batch, panel, postAndRail } from "./place-kit.mjs";

export const statue = { x: -1831.2, y: -1199.6 }; // he faces south
export const PLINTH = 4.6, SEAT = 5, HEIGHT = 10.2; // above the lawn
// City fence line around the island, tenths of a foot.
export const fences = new Map([
  [13478, [-18666,-11428,-18591,-11229,-18382,-11235,-18273,-11227,-18161,-11203,-18039,-11167,-18196,-12202,-18204,-12228,-18213,-12244,-18231,-12264,-18254,-12279,-18289,-12289,-18307,-12289,-18334,-12283,-18365,-12265,-18378,-12252,-18393,-12229,-18638,-11518,-18666,-11428]],
]);
// Lidar ground above Walk's smoother terrain, on a ten-foot grid.
export const mound = {
  west: -1870, south: -1190, step: 10,
  rows: [
    [0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0.2, 1.7, 1.6, 0.7, 0, 0], [0, 0, 1.3, 3, 2.9, 1.8, 0, 0], [0, 0, 2.6, 3.3, 3.2, 2.1, 0, 0],
    [0, 0.3, 2.7, 3.5, 3.3, 2.5, 0.1, 0], [0, 0.5, 2.8, 3.2, 3.2, 2.4, 0.1, 0], [0, 0, 1.4, 1.6, 1.5, 1.9, 0.3, 0], [0, 0, 0, 0, 0, 0, 0, 0],
  ],
};
const line = [...fences.values()][0], edge = [];
for (let i = 0; i < line.length - 2; i += 2) edge.push([line[i] / 10, line[i + 1] / 10]);

const BRONZE = 0x4f3b33, SHEEN = 0x634b40, DEEP = 0x34271f, GRANITE = 0xaaa792, WEATHERED = 0x928f7c, BAND = 0x77745f, POST = 0xa29f95, RAIL = 0xbdb8ac;

// Extra height underfoot, so visitors stand on the mound that is drawn.
export function islandLift(x, y) {
  const { west, south, step, rows } = mound, u = (x - west) / step, v = (y - south) / step;
  if (u < 0 || v < 0 || u > rows[0].length - 1 || v > rows.length - 1) return 0;
  const i = Math.min(Math.floor(u), rows[0].length - 2), j = Math.min(Math.floor(v), rows.length - 2);
  const soft = (t) => t * t * (3 - 2 * t), s = soft(u - i), t = soft(v - j);
  const h = (rows[j][i] * (1 - s) + rows[j][i + 1] * s) * (1 - t) + (rows[j + 1][i] * (1 - s) + rows[j + 1][i + 1] * s) * t;
  return h * Math.min(1, Math.max(0, inside(x, y)) / 5);
}
// Distance in from the fence, or a negative number outside it.
export function inside(x, y) {
  let near = Infinity, odd = false;
  edge.forEach(([a, b], i) => {
    const [c, d] = edge[(i + 1) % edge.length], l = (c - a) ** 2 + (d - b) ** 2, t = Math.min(1, Math.max(0, ((x - a) * (c - a) + (y - b) * (d - b)) / l));
    near = Math.min(near, Math.hypot(x - a - t * (c - a), y - b - t * (d - b)));
    if (b > y !== d > y && x < a + ((y - b) * (c - a)) / (d - b)) odd = !odd;
  });
  return odd ? near : -near;
}

function lawn(floor, grass) {
  const p = [], uv = [], ix = [], points = [], middle = [-1834, -1168], rings = 14;
  edge.forEach(([a, b], i) => {
    const [c, d] = edge[(i + 1) % edge.length], n = Math.max(1, Math.round(Math.hypot(c - a, d - b) / 4));
    for (let k = 0; k < n; k++) points.push([a + ((c - a) * k) / n, b + ((d - b) * k) / n]);
  });
  const n = points.length;
  for (let r = 0; r <= rings; r++) for (const [a, b] of points) {
    const t = r / rings, x = a + (middle[0] - a) * t, y = b + (middle[1] - b) * t;
    p.push(x, floor(x, y) + 0.1, -y);
    uv.push(x / (grass?.w ?? 8), y / (grass?.h ?? 8));
  }
  for (let r = 0; r < rings; r++) for (let i = 0; i < n; i++) {
    const a = r * n + i, b = r * n + ((i + 1) % n);
    // The City runs this line clockwise, so the inner ring comes first.
    ix.push(a, a + n, b, b, a + n, b + n);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  // The shared grass is tinted by vertex colors.
  g.setAttribute("color", new T.Float32BufferAttribute(p.map((_, i) => [0.8, 0.84, 0.8][i % 3]), 3));
  g.setIndex(ix);
  g.computeVertexNormals();
  const m = new T.Mesh(g, grass?.mat ?? new T.MeshLambertMaterial({ color: 0x6f7f46 }));
  m.name = "Charles Sumner island lawn";
  m.receiveShadow = true;
  return m;
}

function plinth(b, at) {
  const ring = (h, w) => [[w, w], [-w, w], [-w, -w], [w, -w]].map(([a, o]) => at(a, o, h));
  const rows = [[-0.6, 2.45], [0.75, 2.4], [0.85, 2.3], [1.05, 2.3], [1.2, 2.12], [1.3, 2.08], [3.55, 1.88], [3.62, 1.98], [3.98, 1.98], [4.08, 2.06], [4.5, 2.1], [PLINTH, 2.04]];
  for (let i = 1; i < rows.length; i++) b.loft(ring(...rows[i - 1]), ring(...rows[i]), i === 8 ? BAND : i % 3 ? GRANITE : WEATHERED);
  // Carved leaves run around the frieze.
  for (let k = 0; k < 4; k++) for (let i = 0; i < 15; i++) {
    const s = -1.75 + i * 0.25, side = (a, o) => [[a, o], [o, -a], [-a, -o], [-o, a]][k];
    const q = (a, h) => at(...side(a, 2.02), h);
    b.quad([q(s, 3.66), q(s + 0.11, 3.8), q(s + 0.2, 3.94), q(s + 0.06, 3.84)], GRANITE);
  }
  b.loft(ring(PLINTH, 1.95), ring(SEAT, 1.92), BRONZE, DEEP);
}

function chair(b, p, block) {
  block(0, -0.1, 1.55, 2.5, 2.1, 0.32, DEEP);
  block(0, -0.1, 1.87, 2.3, 2, 0.24, BRONZE);
  block(0, -0.1, 2.05, 2.1, 1.8, 0.1, SHEEN);
  for (const s of [-1, 1]) for (const o of [0.9, -1.1]) {
    // Square legs taper below three turned rings.
    const ring = (h, w) => [[-w, -w], [w, -w], [w, w], [-w, w]].map(([a, c]) => p(s * 1.22 + a, o + c, h));
    b.loft(ring(0, 0.13), ring(1.05, 0.2), BRONZE);
    for (const [h, w, t] of [[1.05, 0.23, 0.17], [1.28, 0.23, 0.17], [1.52, 0.24, 0.17], [1.75, 0.2, 0.32]]) b.loft(ring(h, w), ring(h + t, w), SHEEN);
    b.loft(ring(1.2, 0.18), ring(1.8, 0.18), DEEP);
  }
}

function figure(b, at) {
  const p = (a, o, h) => at(a, o, SEAT + h), N = 20;
  const oval = (a, o, h, w, d, fold = 0, n = N) => Array.from({ length: n }, (_, i) => {
    const t = (i * 2 * Math.PI) / n, m = 1 - (i % 2) * fold;
    return p(a + w * m * Math.cos(t), o + d * m * Math.sin(t), h);
  });
  const stack = (rows, color, top = color) => rows.slice(1).forEach((r, i) => b.loft(oval(...rows[i]), oval(...r), color, top));
  const limb = (list, color, sides = 14) => list.slice(1).forEach(([a, o, h, r], i) => {
    const [A, O, H, R] = list[i];
    b.tube(p(A, O, H), p(a, o, h), R, color, r, sides);
  });
  const ball = (a, o, h, r, color) => stack([-1, -0.8, -0.4, 0, 0.4, 0.8, 1].map((t) => [a, o, h + t * r, Math.max(0.01, r * Math.sqrt(1 - t * t)), Math.max(0.01, r * Math.sqrt(1 - t * t)), 0, 12]), color);
  const block = (a, o, h, w, d, t, c) => b.block(p(a, o, h), [1, 0], w, d, t, c);
  chair(b, p, block);

  // Coat skirts fall behind the seat, longer on his right.
  stack([[-0.75, -1.2, 0.35, 0.55, 0.2, 0.22], [-0.7, -1.2, 1.3, 0.62, 0.24, 0.16], [-0.6, -0.95, 2.2, 0.7, 0.4, 0.08]], BRONZE);
  stack([[0.6, -1.2, 0.75, 0.5, 0.17, 0.22], [0.6, -1.15, 1.6, 0.6, 0.24, 0.16], [0.5, -0.9, 2.25, 0.65, 0.4, 0.08]], BRONZE);
  stack([[-1.4, -0.4, 0.75, 0.1, 0.55, 0.18], [-1.38, -0.35, 1.5, 0.13, 0.6, 0.14], [-1.1, -0.3, 2.4, 0.3, 0.6, 0.06]], BRONZE);

  // Legs. His right shin drops straight and his left foot is drawn back.
  limb([[-0.42, -0.3, 2.42, 0.44], [-0.42, 0.45, 2.45, 0.41], [-0.42, 1.2, 2.42, 0.34]], SHEEN);
  ball(-0.42, 1.2, 2.42, 0.35, SHEEN);
  limb([[-0.42, 1.24, 2.4, 0.34], [-0.38, 1.42, 1.4, 0.3], [-0.32, 1.4, 0.36, 0.27], [-0.32, 1.42, 0.24, 0.3]], SHEEN);
  limb([[0.45, -0.3, 2.42, 0.44], [0.7, 0.4, 2.45, 0.41], [0.92, 1, 2.42, 0.34]], SHEEN);
  ball(0.92, 1, 2.42, 0.35, SHEEN);
  limb([[0.92, 1.02, 2.4, 0.34], [0.72, 1.12, 1.4, 0.31], [0.48, 1, 0.36, 0.28], [0.47, 1.02, 0.24, 0.31]], SHEEN);
  for (const [a, o, A, O] of [[-0.32, 1.28, -0.33, 1.98], [0.48, 0.92, 0.72, 1.55]]) {
    limb([[a, o, 0.16, 0.17], [(a + A) / 2, (o + O) / 2, 0.17, 0.2], [A, O, 0.12, 0.11]], BRONZE, 10);
    b.block(p((a + A) / 2, (o + O) / 2, 0), [1, 0], 0.32, 0.7, 0.07, DEEP);
  }

  // Waistcoat, shirt and an open frock coat with wide lapels.
  stack([[0, -0.32, 2.1, 0.72, 0.62], [0, -0.36, 2.55, 0.62, 0.56], [0, -0.4, 3.1, 0.66, 0.54], [0, -0.42, 3.65, 0.7, 0.48], [0, -0.42, 3.95, 0.5, 0.36]], BRONZE);
  const coat = (h, w, d, gap) => Array.from({ length: 17 }, (_, i) => {
    const t = Math.PI / 2 + gap + (i / 16) * (2 * Math.PI - 2 * gap), fold = 1 - (i % 2) * 0.025;
    return p(w * fold * Math.cos(t), -0.42 + d * fold * Math.sin(t), h);
  });
  const shell = [coat(2.05, 0.98, 0.82, 0.85), coat(2.6, 0.86, 0.7, 0.72), coat(3.15, 0.9, 0.66, 0.62), coat(3.6, 0.95, 0.58, 0.5), coat(3.88, 0.78, 0.44, 0.42), coat(4.05, 0.42, 0.33, 0.4)];
  for (let j = 1; j < shell.length; j++) for (let i = 0; i < 16; i++) b.quad([shell[j - 1][i], shell[j - 1][i + 1], shell[j][i + 1], shell[j][i]], SHEEN);
  for (const s of [-1, 1]) {
    b.quad([p(s * 0.17, -0.02, 4.02), p(s * 0.44, -0.08, 3.9), p(s * 0.66, 0.06, 3.42), p(s * 0.42, 0.2, 2.75)], BRONZE);
    b.quad([p(s * 0.17, -0.02, 4.02), p(s * 0.42, 0.2, 2.75), p(s * 0.34, 0.17, 2.7), p(s * 0.08, 0.02, 3.95)], DEEP);
    b.quad([p(s * 0.12, 0.09, 3.85), p(s * 0.4, 0.17, 3.5), p(0, 0.2, 3.22), p(0, 0.15, 3.32)], SHEEN);
    // Bow tie and the points of the collar.
    b.loft([[0.02, 4.02], [0.24, 3.94], [0.26, 4.14], [0.02, 4.08]].map(([a, h]) => p(s * a, 0.02, h)), [[0.02, 4.02], [0.22, 3.96], [0.24, 4.12], [0.02, 4.08]].map(([a, h]) => p(s * a, 0.12, h)), DEEP);
    b.quad([p(s * 0.04, 0.02, 4.1), p(s * 0.28, -0.12, 4.14), p(s * 0.27, -0.16, 4.32), p(s * 0.12, -0.02, 4.22)], SHEEN);
  }
  for (let i = 0; i < 4; i++) ball(0.02, 0.17 + (i === 3 ? 0.03 : 0), 3.12 - i * 0.2, 0.035, SHEEN);

  // His right hand holds an open book on his knee. The left hangs by the seat.
  ball(-0.92, -0.42, 3.62, 0.31, SHEEN);
  limb([[-0.92, -0.42, 3.62, 0.31], [-1.16, -0.32, 2.72, 0.27], [-0.98, 0.25, 2.74, 0.24], [-0.68, 0.72, 2.86, 0.2]], SHEEN);
  ball(-1.16, -0.32, 2.72, 0.27, SHEEN);
  limb([[-0.7, 0.68, 2.86, 0.14], [-0.5, 0.92, 2.93, 0.12]], BRONZE, 9);
  for (let i = 0; i < 4; i++) limb([[-0.58 + i * 0.05, 0.92 - i * 0.05, 2.98 - i * 0.05, 0.045], [-0.36 + i * 0.05, 1.05 - i * 0.05, 3 - i * 0.05, 0.035]], BRONZE, 6);
  for (const [lean, c] of [[0.42, SHEEN], [0.05, BRONZE]]) {
    const leaf = (d) => [[-0.6, 1.12, 2.86 + lean], [0.02, 0.72, 2.72], [-0.18, 0.4, 2.74], [-0.78, 0.8, 2.88 + lean]].map(([a, o, h]) => p(a, o, h + d));
    b.loft(leaf(0), leaf(0.09), c, SHEEN);
  }
  ball(0.92, -0.42, 3.62, 0.31, SHEEN);
  limb([[0.92, -0.42, 3.62, 0.31], [1.2, -0.55, 2.75, 0.27], [1.36, -0.12, 2.12, 0.21]], SHEEN);
  ball(1.2, -0.55, 2.75, 0.27, SHEEN);
  limb([[1.36, -0.12, 2.12, 0.15], [1.4, 0.05, 1.8, 0.14], [1.38, 0.1, 1.52, 0.07]], BRONZE, 9);
  limb([[1.34, 0.18, 1.95, 0.06], [1.32, 0.14, 1.2, 0.09]], DEEP, 7);

  // Head: long face, side whiskers and heavy waves of hair.
  const o = -0.3;
  limb([[0, o - 0.05, 3.95, 0.23], [0, o, 4.4, 0.21]], SHEEN);
  stack([[0, o + 0.12, 4.27, 0.12, 0.13], [0, o + 0.08, 4.36, 0.22, 0.24], [0, o + 0.04, 4.55, 0.27, 0.31], [0, o + 0.02, 4.75, 0.285, 0.33], [0, o + 0.01, 4.95, 0.275, 0.32], [0, o - 0.02, 5.08, 0.2, 0.25]], SHEEN);
  limb([[0, o + 0.33, 4.8, 0.035], [0, o + 0.41, 4.64, 0.055], [0, o + 0.34, 4.6, 0.04]], SHEEN, 7);
  for (const s of [-1, 1]) {
    limb([[s * 0.05, o + 0.34, 4.83, 0.032], [s * 0.21, o + 0.27, 4.82, 0.025]], BRONZE, 6);
    ball(s * 0.12, o + 0.3, 4.75, 0.04, DEEP);
    limb([[s * 0.01, o + 0.35, 4.49, 0.026], [s * 0.1, o + 0.32, 4.48, 0.015]], DEEP, 6);
    // Overlapping locks from the parting down to the jaw.
    for (const [a, z, h, r] of [[0.1, 0.1, 5.1, 0.13], [0.22, 0.14, 5.03, 0.13], [0.3, 0.06, 4.92, 0.13], [0.33, 0.1, 4.76, 0.1], [0.34, -0.03, 4.72, 0.13], [0.33, 0.07, 4.6, 0.1], [0.32, -0.08, 4.54, 0.14], [0.26, -0.17, 4.42, 0.13], [0.22, -0.2, 4.95, 0.17], [0.12, -0.27, 4.72, 0.2], [0.1, -0.24, 4.48, 0.17]]) ball(s * a, o + z, h, r, r > 0.12 ? BRONZE : DEEP);
  }
  ball(0.03, o - 0.03, 5.04, 0.2, BRONZE);
  ball(-0.06, o + 0.16, 5.06, 0.12, SHEEN);
}

function lettering(c, w, h) {
  c.fillStyle = "#8b8874";
  c.fillRect(0, 0, w, h);
  c.fillStyle = "#4d4a3c";
  c.font = `700 ${h * 0.62}px Georgia, serif`;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillText("SUMNER", w / 2, h * 0.53, w * 0.88);
}

export const nearSumner = (x, y) => Math.hypot(x - statue.x, y - statue.y) <= 900;

export function charlesSumner(group, x, y, terrain, grass) {
  if (!nearSumner(x, y)) return;
  // Walk's paved surfaces stand half a foot above the bare terrain.
  const floor = (a, c) => terrain.elevationAt(a, c) + 0.52 + islandLift(a, c), ground = floor(statue.x, statue.y) + 0.1;
  const at = (a, o, h) => [statue.x + a, statue.y - o, ground + h], b = batch(), rails = batch();
  plinth(b, at);
  figure(b, at);
  b.block(at(0, 1.93, 2.75), [1, 0], 1.5, 0.12, 0.55, BAND);
  for (const run of fences.values()) postAndRail(rails, run, floor, { gap: 9.5, post: POST, rail: RAIL, heights: [1.15, 2.35], size: 0.85, tall: 3.1, bar: 0.19 });
  group.add(
    lawn(floor, grass), b.mesh("Statue of Charles Sumner"), rails.mesh("Charles Sumner island fence"),
    panel("Sumner's name on the plinth", at(0, 2.005, 3.025), [0, -1], 1.4, 0.45, [448, 144], lettering),
  );
}
