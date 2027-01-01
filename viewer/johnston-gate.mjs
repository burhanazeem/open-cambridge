// Johnston Gate, the main entrance to Harvard Yard, with its curved-in walls,
// iron overthrow and the small guard house. The City's wall lines and the 2021
// USGS lidar give the places and heights. Details follow openly licensed
// photographs. walk/johnston-gate.md lists what is measured and estimated.
import * as T from "three";
import { batch, canvasOf } from "./place-kit.mjs";

const U = [-0.19, -0.9818], O = [-0.9818, 0.19]; // south along the gate, and out to the street
export const gate = { x: -1745.6, y: -1209.3, half: 9.7 };
export const TOP = 19.2, FINIAL = 20.95, WALL = 11.8;
// Brick piers with stone balls: the wall corners, the ends and the fence piers.
export const piers = {
  corner: [[-1741.4, -1185.4], [-1750.7, -1231]],
  end: [[-1754.2, -1183.5], [-1762.5, -1229.1]],
  fence: [[-1752.6, -1174.4], [-1764.4, -1238.5]],
};
// City wall lines that this drawing replaces, tenths of a foot.
export const walls = new Map([
  [4652, [-17481,-12183,-17505,-12300,-17629,-12278]],
  [4653, [-17535,-11836,-17418,-11862,-17441,-12008]],
  [4733, [-17391,-11900,-17402,-11980]],
]);
export const lodge = { x: -1726.55, y: -1196.55, along: [-0.972, 0.232], half: 3 };

const STONE = 0xc9bf9f, PALE = 0xd6ceb4, AGED = 0xa79f84, SHADE = 0x8e8770, GRANITE = 0xb1aea6, IRON = 0x1c1f21, RUBBED = 0x854a3d;

function bricks(c, w) {
  c.fillStyle = "#a09488";
  c.fillRect(0, 0, w, w);
  const rows = 12, h = w / rows, long = w / 4;
  for (let j = 0; j < rows; j++) for (let i = -1; i < 6; i++) {
    // Flemish bond: a stretcher, then a dark header.
    const x = i * long + (j % 2) * long * 0.5, tones = ["#7f473b", "#8a5144", "#92594a", "#774238"], n = (i * 7 + j * 5 + 40) % 4;
    c.fillStyle = tones[n];
    c.fillRect(x + 1.5, j * h + 2, long * 0.66 - 3, h - 4);
    c.fillStyle = ["#57403b", "#6e4339", "#5e4a45"][(i + j * 2 + 9) % 3];
    c.fillRect(x + long * 0.66 + 1.5, j * h + 2, long * 0.34 - 3, h - 4);
  }
}

// Brick faces share one painted tile, four feet long and 32 inches high.
function brickwork() {
  const p = [], uv = [], ix = [];
  const face = (a, b, lo, hi) => {
    const n = p.length / 3, w = Math.hypot(b[0] - a[0], b[1] - a[1]);
    for (const [[x, y], h, u] of [[a, lo, 0], [b, lo, w], [b, hi, w], [a, hi, 0]]) { p.push(x, h, -y); uv.push(u / 4, h / 2.667); }
    ix.push(n, n + 1, n + 2, n, n + 2, n + 3);
  };
  return {
    prism: (ring, lo, hi) => ring.forEach((a, i) => face(a, ring[(i + 1) % ring.length], lo, hi)),
    mesh(name) {
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
      g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
      g.setIndex(ix);
      g.computeVertexNormals();
      const map = canvasOf(512, 512, bricks);
      if (map) map.wrapS = map.wrapT = T.RepeatWrapping;
      const m = new T.Mesh(g, new T.MeshLambertMaterial({ ...(map ? { map } : { color: 0x8f4a3b }), side: T.DoubleSide }));
      m.name = name;
      m.castShadow = m.receiveShadow = true;
      return m;
    },
  };
}

// A local frame: a runs along `u`, o runs along `v`, h is height above `z`.
export const frame = ([x, y], u, v, z) => (a, o, h) => [x + a * u[0] + o * v[0], y + a * u[1] + o * v[1], z + h];
export const box = (at, a, A, o, O2, h) => [at(a, o, h), at(A, o, h), at(A, O2, h), at(a, O2, h)];
export const square = (at, w, h) => box(at, -w, w, -w, w, h);
const ground2 = (ring) => ring.map(([x, y]) => [x, y]);

export function ball(b, at, h, r, color, sides = 16) {
  const rows = [-1, -0.92, -0.7, -0.38, 0, 0.38, 0.7, 0.92, 1];
  const ring = (t) => Array.from({ length: sides }, (_, i) => { const q = (i * 2 * Math.PI) / sides, w = Math.max(0.01, Math.sqrt(1 - t * t)) * r; return at(w * Math.cos(q), w * Math.sin(q), h + r * t); });
  rows.slice(1).forEach((t, i) => b.loft(ring(rows[i]), ring(t), color));
}
const steps = (b, at, rows, colors) => rows.slice(1).forEach((r, i) => b.loft(square(at, ...rows[i]), square(at, ...r), colors[i % colors.length]));

// Iron spiral: starts at [a, h], turns by `turns` and closes to a small eye.
export function scroll(b, at, a, h, r, from, turns, thick = 0.055, n = 14) {
  let last;
  for (let i = 0; i <= n; i++) {
    const t = i / n, q = from + turns * 2 * Math.PI * t, R = r * (1 - 0.82 * t), p = at(a + R * Math.cos(q), 0, h + R * Math.sin(q));
    if (last) b.tube(last, p, thick, IRON, thick, 4);
    last = p;
  }
  b.tube(last, [last[0], last[1], last[2] + 0.01], thick * 2, IRON, thick * 2, 6);
}
export const wire = (b, at, list, r = 0.055, o = 0) => list.slice(1).forEach(([a, h], i) => b.tube(at(list[i][0], o, list[i][1]), at(a, o, h), r, IRON, r, 4));

function mainPier(b, brick, at, side) {
  steps(b, at, [[-1, 3.1], [1.35, 3.1], [1.6, 2.95], [1.9, 2.75]].map(([h, w]) => [w, h]), [GRANITE, 0xc4c1b8]);
  brick.prism(ground2(square(at, 2.6, 0)), at(0, 0, 1.9)[2], at(0, 0, 17.9)[2]);
  steps(b, at, [[2.7, 17.75], [2.75, 18], [2.9, 18.1], [2.9, 18.45], [3.15, 18.7], [3.2, 19], [3.1, TOP]], [STONE, PALE, AGED]);
  b.quad(square(at, 3.1, TOP), AGED);
  steps(b, at, [[0.62, TOP], [0.55, 19.55], [0.3, 19.65], [0.3, 19.8]], [STONE]);
  ball(b, at, 20.3, 0.65, STONE, 14);
  // The street and Yard faces carry a carved tablet over a sunk brick panel.
  for (const s of [-1, 1]) {
    const f = (a, h, d = 0) => at(a * s, s * (2.6 + d), h);
    const slab = (a, A, h, H, d, c) => b.loft([f(a, h, 0), f(A, h, 0), f(A, H, 0), f(a, H, 0)], [f(a, h, d), f(A, h, d), f(A, H, d), f(a, H, d)], c);
    slab(-1.65, 1.65, 12.7, 17.4, 0.14, PALE);
    for (const [a, A, h, H] of [[-1.5, 1.5, 12.85, 12.98], [-1.5, 1.5, 17.12, 17.25], [-1.5, -1.37, 12.85, 17.25], [1.37, 1.5, 12.85, 17.25]]) slab(a, A, h, H, 0.22, STONE);
    for (const a of [-1.45, 1.45]) for (const h of [12.95, 17.15]) b.tube(f(a, h, 0.1), f(a, h, 0.27), 0.22, STONE, 0.2, 10);
    slab(-1.65, 1.65, 11.25, 12.1, 0.1, STONE);
    // Carved shield, foliage and four lines of lettering.
    const oval = (w, h, d) => Array.from({ length: 16 }, (_, i) => f(w * Math.cos((i * Math.PI) / 8), 15.75 + h * Math.sin((i * Math.PI) / 8), d));
    b.loft(oval(0.72, 0.92, 0.14), oval(0.5, 0.68, 0.42), STONE, PALE);
    for (let i = 0; i < 12; i++) {
      const q = (i * Math.PI) / 6 + 0.26, r = [0.9, 1.05][i % 2];
      b.tube(f(0.62 * Math.cos(q), 15.75 + 0.8 * Math.sin(q), 0.2), f(r * Math.cos(q + 0.3), 15.75 + r * 1.05 * Math.sin(q + 0.3), 0.18), 0.16, i % 3 ? AGED : STONE, 0.07, 6);
    }
    slab(-0.2, 0.2, 15.4, 16.1, 0.5, AGED);
    for (let i = 0; i < 5; i++) slab(-1.05 + (i % 2) * 0.12, 1.05 - (i % 2) * 0.12, 14.3 - i * 0.24, 14.38 - i * 0.24, 0.17, SHADE);
    // Rounded brick strips frame the panel, with small stone corner blocks.
    for (const a of [-1.65, 1.65]) {
      slab(a - 0.12, a + 0.12, 3.3, 10.3, 0.12, RUBBED);
      for (const h of [3.1, 10]) { slab(a - 0.35, a + 0.35, h, h + 0.55, 0.18, STONE); }
    }
    slab(-1.3, 1.3, 3.15, 3.35, 0.12, RUBBED);
    slab(-1.3, 1.3, 10.3, 10.5, 0.12, RUBBED);
  }
  // A stone scroll steps down to the side wall, away from the opening.
  const curve = [[2.6, 14.4], [2.95, 14.75], [3.3, 14.6], [3.45, 14.2], [3.6, 13.7], [4.1, 13.1], [4.9, 12.8], [5.6, 12.75], [6, 12.45], [6.1, WALL], [2.6, WALL]];
  const cut = (d) => curve.map(([a, h]) => at(side * a, d, h));
  b.loft(cut(-0.6), cut(0.6), STONE);
  b.quad(cut(-0.6), STONE);
  for (const [a, h, r] of [[3.02, 14.33, 0.42], [5.55, 12.35, 0.42]]) {
    b.tube(at(side * a, -0.72, h), at(side * a, 0.72, h), r, PALE, r, 14);
    b.tube(at(side * a, -0.78, h), at(side * a, 0.78, h), r * 0.45, SHADE, r * 0.45, 10);
  }
}

function smallPier(b, brick, [x, y], z, half, top, r) {
  const at = frame([x, y], U, O, z);
  steps(b, at, [[half + 0.3, -1.2], [half + 0.3, 1.6], [half + 0.1, 1.9]], [GRANITE]);
  brick.prism(ground2(square(at, half, 0)), z + 1.9, z + top - 0.9);
  steps(b, at, [[half + 0.06, top - 0.95], [half + 0.1, top - 0.6], [half + 0.4, top - 0.35], [half + 0.4, top]], [STONE, AGED]);
  b.quad(square(at, half + 0.4, top), AGED);
  steps(b, at, [[0.5, top], [0.4, top + 0.25]], [STONE]);
  ball(b, at, top + 0.2 + r, r, STONE);
}

// Side wall between two plan points. Face +1 looks to the left of the run.
function sideWall(b, brick, from, to, z) {
  const l = Math.hypot(to[0] - from[0], to[1] - from[1]), u = [(to[0] - from[0]) / l, (to[1] - from[1]) / l], v = [-u[1], u[0]], at = frame(from, u, v, z);
  b.loft(box(at, 0, l, -0.85, 0.85, -1.2), box(at, 0, l, -0.85, 0.85, 1.7), GRANITE);
  brick.prism(ground2(box(at, 0, l, -0.65, 0.65, 0)), z + 1.7, z + WALL - 0.7);
  for (const [d, h, H, c] of [[0.72, WALL - 0.75, WALL - 0.5, STONE], [0.98, WALL - 0.5, WALL - 0.15, AGED], [0.85, WALL - 0.15, WALL, STONE]]) b.loft(box(at, 0, l, -d, d, h), box(at, 0, l, -d, d, H), c);
  return { at, l };
}

// Shell-headed niche with a stone ledge. `s` is the side of the wall it is on.
function niche(b, { at }, a, s) {
  const f = (x, h, d) => at(a + x, s * (0.65 + d), h), n = 16, R = 1.35, Y = 7.9;
  const arc = (i, r) => { const t = (i * Math.PI) / n; return [r * Math.cos(t), Y + r * Math.sin(t)]; };
  b.quad([f(-R, 3.9, 0.03), f(R, 3.9, 0.03), f(R, Y, 0.03), f(-R, Y, 0.03)], 0x70453b);
  // Lighter headers dot the back of the niche.
  for (let j = 0; j < 15; j++) for (let i = 0; i < 6; i++) {
    const x = -1.12 + i * 0.4 + (j % 2) * 0.2, h = 4.05 + j * 0.26;
    b.quad([f(x, h, 0.05), f(x + 0.22, h, 0.05), f(x + 0.22, h + 0.15, 0.05), f(x, h + 0.15, 0.05)], j % 3 ? 0x9c7466 : 0x8d5a4b);
  }
  for (let i = 0; i < n; i++) {
    const [p, q, r, t] = [arc(i, R), arc(i + 1, R), arc(i + 1, R + 0.32), arc(i, R + 0.32)];
    b.quad([f(0, Y + 0.1, 0.02), f(...p, 0.12), f(...q, 0.12)], i % 2 ? 0xb5ad95 : 0x8a836d);
    b.quad([p, q, r, t].map((e) => f(...e, 0.14)), i % 2 ? 0xa9a08c : 0x94745f);
  }
  b.loft([f(-1.5, 3.55, 0), f(1.5, 3.55, 0), f(1.1, 3.55, 0.75), f(-1.1, 3.55, 0.75)], [f(-1.7, 3.9, 0), f(1.7, 3.9, 0), f(1.35, 3.9, 0.95), f(-1.35, 3.9, 0.95)], SHADE, AGED);
}

function overthrow(b, at) {
  const W = gate.half - 2.6, n = 24;
  const arch = (a) => { const t = Math.abs(a) / W; return t > 0.86 ? 14.55 : 14.75 + 1.15 * Math.sqrt(1 - (t / 0.9) ** 2); };
  for (let i = 0; i < n; i++) {
    const a = -W + (2 * W * i) / n, A = a + (2 * W) / n;
    b.loft(box(at, a, A, -0.32, 0.32, 0).map((p, k) => [p[0], p[1], p[2] + arch(k === 1 || k === 2 ? A : a)]), box(at, a, A, -0.32, 0.32, 0).map((p, k) => [p[0], p[1], p[2] + arch(k === 1 || k === 2 ? A : a) + 0.38]), IRON);
  }
  // Cresting, mirrored about the center.
  for (const s of [-1, 1]) {
    const m = (a, o, h) => at(s * a, o, h);
    wire(b, m, [[6.9, 15.1], [6.5, 16.3], [5.7, 16.75], [4.9, 16.55], [4.4, 16.8], [3.9, 17.6], [3.3, 18.3], [2.5, 18.6], [1.9, 19], [1.2, 19.5], [0.4, 19.7]], 0.09);
    for (const [a, h, r, q, t] of [
      [6.35, 15.7, 0.55, 0, 1.3], [5.5, 16, 0.62, 3, -1.4], [4.65, 16.05, 0.55, 0, 1.4], [6.55, 16.65, 0.38, 1, 1.2], [5.35, 17, 0.3, 4, 1.2],
      [3.85, 16.55, 0.6, 3, -1.4], [3, 16.55, 0.55, 0, 1.4], [3.35, 17.55, 0.55, 3, -1.4], [2.35, 17.3, 0.6, 0, 1.4], [2.5, 18.2, 0.42, 3, -1.3],
      [1.65, 16.55, 0.42, 3, -1.4], [1.6, 18.85, 0.42, 0, 1.3], [0.85, 19.35, 0.36, 3, -1.3], [3.95, 18.1, 0.34, 2, 1.2], [3, 18.95, 0.32, 2, 1.2], [1.9, 19.55, 0.3, 2, 1.2], [0.45, 20, 0.25, 2, 1.2],
    ]) scroll(b, m, a, h, r, q, t);
    for (const [a, h, A, H] of [[4.1, 17.7, 4.45, 18.4], [2.9, 18.7, 3.15, 19.35], [1.6, 19.3, 1.85, 19.95], [5.6, 16.8, 5.9, 17.4]]) b.tube(m(a, 0, h), m(A, 0, H), 0.13, IRON, 0.02, 5);
    wire(b, m, [[2.1, 17.95], [3.6, 17.95]], 0.13);
  }
  // Cross inside a wreath, and the lily above it.
  for (let i = 0; i < 20; i++) {
    const t = (i * Math.PI) / 10, p = (r, q, o) => at(r * Math.cos(q), o, 17.75 + r * Math.sin(q));
    b.tube(p(1.12, t, 0), p(1.12, t + Math.PI / 10, 0), 0.14, IRON, 0.14, 6);
    for (const r of [0.9, 1.38]) b.tube(p(1.12, t, 0), p(r, t + 0.24, i % 2 ? 0.12 : -0.12), 0.1, IRON, 0.02, 4);
  }
  b.block(at(0, 0, 16.6), U, 0.26, 0.2, 2.3, IRON);
  b.block(at(0, 0, 17.85), U, 1.5, 0.2, 0.26, IRON);
  b.block(at(0, 0, 16.15), U, 1.1, 0.4, 0.45, IRON);
  b.tube(at(0, 0, 18.8), at(0, 0, 20.9), 0.08, IRON, 0.06, 6);
  for (const s of [-1, 0, 1]) b.tube(at(0, 0, 20.3), at(s * 0.32, 0, 21.05 - Math.abs(s) * 0.12), 0.06, IRON, 0.12, 5);
}

// One open leaf. a runs from the hinge to the free edge.
function leaf(b, at, w) {
  const top = (a) => 14.25 + 1.2 * Math.sin((Math.min(1, a / w) * Math.PI) / 2);
  const rail = (h, r = 0.07) => b.tube(at(0, 0, h), at(w, 0, h), r, IRON, r, 4);
  for (const h of [0.4, 0.75, 1.9, 11.6, 11.15]) rail(h);
  for (const a of [0.06, w - 0.06]) b.tube(at(a, 0, 0.2), at(a, 0, top(a)), 0.11, IRON, 0.11, 6);
  const n = 17;
  for (let i = 1; i < n; i++) { const a = (w * i) / n; b.tube(at(a, 0, 0.4), at(a, 0, i % 2 && i > 3 && i < 14 ? 11.15 : top(a)), 0.045, IRON, 0.045, 4); }
  const edge = Array.from({ length: 13 }, (_, i) => [(w * i) / 12, top((w * i) / 12)]);
  wire(b, at, edge, 0.09);
  wire(b, at, edge.map(([a, h]) => [a, h - 0.45]));
  // Scrolled fan at the head, and a pilaster of scrolls through the bars.
  for (const [a, h, r, q, t] of [[w - 1, 12.6, 0.62, 3, -1.4], [w - 2.2, 12.5, 0.6, 0, 1.4], [w - 3.4, 12.35, 0.5, 3, -1.4], [w - 1.1, 13.7, 0.42, 0, 1.3], [w - 2.2, 13.55, 0.38, 3, -1.3]]) scroll(b, at, a, h, r, q, t);
  for (const a of [2.3, 3.5]) wire(b, at, [[a, 2], [a, 11.1]], 0.07);
  for (let i = 0; i < 8; i++) for (const s of [-1, 1]) scroll(b, at, 2.9 + s * 0.24, 2.7 + i * 1.08, 0.3, s > 0 ? 0 : Math.PI, s * (i % 2 ? 1.2 : -1.2), 0.045, 9);
  for (const h of [4.7, 9]) for (const a of [0.7, 1.5, w - 2.6, w - 1.8, w - 1]) scroll(b, at, a, h, 0.26, 0, 1.2, 0.045, 8);
  b.block(at(w - 0.7, 0, 4.1), [at(1, 0, 0)[0] - at(0, 0, 0)[0], at(1, 0, 0)[1] - at(0, 0, 0)[1]], 1.3, 0.24, 1.3, IRON);
}

// Iron screen with a lantern over each side passage.
function sidePassage(b, from, to, z) {
  const l = Math.hypot(to[0] - from[0], to[1] - from[1]), u = [(to[0] - from[0]) / l, (to[1] - from[1]) / l], at = frame(from, u, [-u[1], u[0]], z), a = 1.6, A = l - 1.6, c = l / 2;
  for (const h of [8.6, 9.5]) wire(b, at, [[a, h], [A, h]], 0.08);
  wire(b, at, [[a, 10.2], [c - 1.4, 10.7], [c - 0.6, 11.4], [c + 0.6, 11.4], [c + 1.4, 10.7], [A, 10.2]], 0.07);
  for (let i = 0; i < 8; i++) scroll(b, at, a + ((i + 0.5) * (A - a)) / 8, 9.05, 0.3, i % 2 ? 0 : 3, i % 2 ? 1.3 : -1.3, 0.045, 9);
  for (const s of [-1, 1]) for (const [q, h, r] of [[0.95, 10.1, 0.42], [1.75, 9.95, 0.35]]) scroll(b, at, c + s * q, h, r, s > 0 ? 0 : 3, s * 1.3, 0.05, 10);
  const hex = (r, h) => Array.from({ length: 6 }, (_, i) => at(c + r * Math.cos((i * Math.PI) / 3), r * Math.sin((i * Math.PI) / 3), h));
  b.loft(hex(0.2, 10.2), hex(0.34, 10.5), IRON);
  b.loft(hex(0.32, 10.5), hex(0.5, 11.8), 0xdfe2d6);
  hex(0.33, 10.5).forEach((p, i) => b.tube(p, hex(0.52, 11.8)[i], 0.035, IRON, 0.035, 4));
  b.loft(hex(0.6, 11.8), hex(0.3, 12.2), IRON);
  b.loft(hex(0.24, 12.2), hex(0.04, 12.8), IRON);
}

function guardHouse(b, z) {
  const u = lodge.along, v = [-u[1], u[0]], at = frame([lodge.x, lodge.y], u, v, z), W = lodge.half, wall = 0xc4bdae, trim = 0xd8d2c4, roof = 0x8c9192, E = 7.4, R = 11.6;
  b.loft(square(at, W + 0.1, -0.6), square(at, W + 0.1, 0.45), 0x8f8a80);
  b.loft(square(at, W, 0.45), square(at, W, E), wall);
  for (let k = 0; k < 4; k++) {
    const f = (a, h, d = 0) => at(...[[a, W + d], [W + d, -a], [-a, -W - d], [-W - d, a]][k], h);
    b.quad([f(-W, E), f(W, E), f(0, R - 0.15)], wall);
    for (const s of [-1, 1]) {
      // Roof planes meet in a cross, with deep bargeboards on every gable.
      b.quad([f(s * (W + 0.45), E - 0.55, 0.45), f(0, R, 0.45), f(0, R, -W), f(s * (W + 0.45), E - 0.55, -W + (W + 0.45))], roof);
      b.loft([f(s * (W + 0.5), E - 0.75, 0.42), f(0, R - 0.25, 0.42), f(0, R + 0.1, 0.42), f(s * (W + 0.5), E - 0.4, 0.42)], [f(s * (W + 0.5), E - 0.75, 0.55), f(0, R - 0.25, 0.55), f(0, R + 0.1, 0.55), f(s * (W + 0.5), E - 0.4, 0.55)], trim);
      b.quad([f(s * W, 0.45, 0.06), f(s * (W - 0.45), 0.45, 0.06), f(s * (W - 0.45), E, 0.06), f(s * W, E, 0.06)], trim);
    }
    for (let i = 0; i < 15; i++) b.quad([f(-W + 0.45, 0.6 + i * 0.45, 0.02), f(W - 0.45, 0.6 + i * 0.45, 0.02), f(W - 0.45, 0.66 + i * 0.45, 0.05), f(-W + 0.45, 0.66 + i * 0.45, 0.05)], 0xa29b8d);
    // Arched window with green sashes.
    const pane = (r, d) => [f(-r, 3.1 + (1.05 - r), d), f(r, 3.1 + (1.05 - r), d), ...Array.from({ length: 11 }, (_, i) => f(r * Math.cos((i * Math.PI) / 10), 5.6 + r * Math.sin((i * Math.PI) / 10), d))];
    b.quad(pane(1.3, 0.07), trim);
    b.quad(pane(1.05, 0.09), 0x3f6157);
    b.quad(pane(0.9, 0.11), 0x4a5a5c);
    for (const [a, A, h, H] of [[-0.05, 0.05, 3.3, 6.5], [-0.9, 0.9, 4.2, 4.3], [-0.9, 0.9, 5.4, 5.5]]) b.quad([f(a, h, 0.13), f(A, h, 0.13), f(A, H, 0.13), f(a, H, 0.13)], 0x3f6157);
  }
}

export const nearJohnston = (x, y) => Math.hypot(x - gate.x, y - gate.y) <= 900;

export function johnstonGate(group, x, y, terrain) {
  if (!nearJohnston(x, y)) return;
  // Walk's paved surfaces stand half a foot above the bare terrain. The gate
  // keeps one level so that the wall copings line up.
  const floor = (a, c) => terrain.elevationAt(a, c) + 0.42, z = floor(gate.x, gate.y);
  const b = batch(), brick = brickwork(), iron = batch(), at = frame([gate.x, gate.y], U, O, z);
  for (const s of [-1, 1]) {
    const k = s > 0 ? 1 : 0, center = at(s * gate.half, 0, 0);
    mainPier(b, brick, frame(center, U, O, z), s);
    const start = at(s * (gate.half + 2.3), 0, 0), run = sideWall(b, brick, start, piers.corner[k], z);
    sideWall(b, brick, piers.corner[k], piers.end[k], z);
    smallPier(b, brick, piers.corner[k], z, 1.55, 13, 0.82);
    smallPier(b, brick, piers.end[k], z, 1.55, 13, 0.82);
    smallPier(b, brick, piers.fence[k], z, 1.35, 12.2, 0.7);
    // Each niche faces the Yard. The south one spills into a round trough,
    // and a bench stands under the north one.
    const yard = s > 0 ? 1 : -1, mid = 4.3;
    niche(b, run, mid, yard);
    const near = floor(...run.at(mid, yard * 2, 0)) - z;
    if (s > 0) {
      const bowl = (r, h) => Array.from({ length: 15 }, (_, i) => { const t = (i * Math.PI) / 14; return run.at(mid + r * Math.cos(t), yard * (0.8 + r * 0.85 * Math.sin(t)), h); });
      b.loft(bowl(2.35, near - 0.6), bowl(2.45, near + 1.75), GRANITE, 0x5a4a38);
      b.loft(bowl(2.55, near + 1.75), bowl(2.5, near + 2.05), 0xc4c1b8, 0x5a4a38);
    } else {
      b.loft(box(run.at, mid - 4, mid + 4, yard * 0.8, yard * 2.1, near - 0.6), box(run.at, mid - 4, mid + 4, yard * 0.8, yard * 2.1, near + 1.2), GRANITE);
      b.loft(box(run.at, mid - 4.3, mid + 4.3, yard * 0.8, yard * 2.4, near + 1.2), box(run.at, mid - 4.3, mid + 4.3, yard * 0.8, yard * 2.4, near + 1.6), 0xc4c1b8);
    }
    // The leaves stand open toward the Yard, against round guard stones.
    const hinge = at(s * (gate.half - 2.75), -0.4, 0), swing = [-O[0] * 0.97 - s * U[0] * 0.24, -O[1] * 0.97 - s * U[1] * 0.24];
    leaf(iron, frame(hinge, swing, [-swing[1], swing[0]], z), gate.half - 2.85);
    const stone = at(s * (gate.half - 2.4), -3.7, 0);
    ball(b, frame(stone, U, O, floor(stone[0], stone[1])), 0.25, 0.75, 0xbdb7a6, 12);
    sidePassage(iron, piers.end[k], piers.fence[k], z);
  }
  overthrow(iron, at);
  guardHouse(b, floor(lodge.x, lodge.y));
  group.add(brick.mesh("Johnston Gate brickwork"), b.mesh("Johnston Gate stonework"), iron.mesh("Johnston Gate ironwork"));
}
