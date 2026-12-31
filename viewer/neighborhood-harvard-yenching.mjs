// Harvard-Yenching Library and Institute at 2 Divinity Avenue. The City mesh
// supplies every wall, roof and stair tower. The near display opens the solid
// parapet into its balustrade. See walk/NEIGHBORHOOD-HARVARD.md.
import { offset, panel, stroke, disk, arched, archTrim, light } from "./neighborhood-harvard-joinery.mjs";

const stone = 0xe6e0d0, marble = 0xefeee8, aged = 0xc9c4ab, brick = 0x7d4a42, rubbed = 0x7b3d35, joint = 0x5f322d, frame = 0xd9d6c4, sash = 0xaaa88f;
const oak = 0x6b4329, dim = 0x4a2c1a, glass = 0x323c40, iron = 0x25282a, carved = 0xcfccc0, shadow = 0xa8a596;

// Local feet: a runs right along Divinity Avenue, n runs back from it.
const at = [-531.5, -76.5], turn = (-74.5 * Math.PI) / 180, axis = [Math.cos(turn), Math.sin(turn)];
const world = (a, n) => [at[0] + a * axis[0] - n * axis[1], at[1] + a * axis[1] + n * axis[0]];
// Corners of the main block, clockwise from its northeast corner.
export const outline = [
  [-0.4, 59.3], [-0.1, -4.1], [32.8, -3.5], [32.8, -0.6], [60.9, -0.1], [60.9, -1.6], [102.7, -1.3], [102.4, 0], [131.1, 0.6],
  [131.5, -3.4], [163.8, -2.8], [163.2, 61], [129.5, 60.4], [129.5, 58.1], [62.7, 56.8], [32, 56], [32, 59.9],
];
export const door = 81.8;
// Window centers along each wall, by the corner where the wall starts.
export const bays = { 0: [8, 20, 32, 44, 56], 1: [10.6, 22.4], 3: [4.35, 14.1, 23.85], 5: [9.45, 32.35], 7: [4.4, 14.35, 24.3], 9: [10.4, 22], 10: [8, 20, 32, 44, 56], 11: [6, 16.8, 27.6] };
export const roundels = { 1: [4.2, 16.5, 28.8], 5: [4.3, 15.1, 26.7, 37.9], 9: [3.8, 16.2, 28.4] };
export const lions = [[70.2, -14.4], [93, -14.6]];
const rail = 38.2, deck = 35.2;

export const yenching = {
  8958: {
    id: "241-49", name: "Harvard-Yenching Library · 2 Divinity Avenue", tone: brick, kind: "brick", floors: 3, use: "academic", bearing: 254.2, frontWidth: 41.8,
    blank: true, entry: false, upper: true, section: true, screenFinish: true, minH: 3, minW: 1, roof: 0xd6d6d2,
    sourceDate: "2010-04-14", sourcePeak: 56.508, sourceHeight: 48.8, displayShape: open, replacesPilot: true,
    shapeNote: "The City model closes the roof balustrade into a solid wall. The illustration lowers that wall and draws the open balusters.",
  },
};

function open(shape, { base }) {
  if (shape.vertices.length !== 666 || shape.index.length !== 1092) return shape;
  const v = shape.vertices.slice();
  for (let i = 2; i < v.length; i += 3) if (Math.abs(v[i] - base - rail) < 0.12) v[i] = base + deck;
  return { ...shape, vertices: v };
}

const far = (f) => f.dist > (f.mobile ? 170 : 330);
const near = (f) => f.dist < (f.mobile ? 75 : 170);
function spot(f, a, n) {
  const [X, Y] = world(a, n), x = X - f.X, y = Y - f.Y;
  return [x * f.u + y * f.v, x * f.v - y * f.u];
}
// A pen for the wall between two plan points, measured from its left end.
function wall(f, p, from, to) {
  const [x, z] = spot(f, ...from), [X, Z] = spot(f, ...to), angle = Math.atan2(z - Z, X - x), pen = offset(p, x, 0, z, angle);
  pen.w = Math.hypot(X - x, Z - z);
  pen.ground = (u, d = 0) => f.rise?.(x + u * Math.cos(angle) + d * Math.sin(angle), z - u * Math.sin(angle) + d * Math.cos(angle)) ?? 0;
  return pen;
}

// Marble courses run around the whole block. Corners need a small overlap.
function courses(f, pen, main) {
  const x = pen.w / 2, run = (y, h, d, c, extra = d) => pen.box(x, y, d / 2 - 0.05, pen.w + 2 * Math.max(0, extra), h, d + 0.1, c);
  if (main) {
    run(3.3, 0.7, 0.35, stone);
    run(21.3, 1.2, 0.35, stone);
  }
  run(31.4, 1.1, 0.25, stone);
  run(32.5, 0.45, 0.45, aged);
  run(33.45, 0.55, 1.3, stone);
  run(34, 0.4, 1.6, aged);
  if (far(f)) return;
  run(32.95, 0.5, 0.55, shadow);
  const step = near(f) ? 0.62 : 1.24, n = Math.floor(pen.w / step);
  for (let i = 0; i <= n; i++) pen.box((i * pen.w) / n, 33, 0.7, step * 0.55, 0.42, 0.45, stone);
}

// Brick piers, stone balusters and a coping stand on the lowered wall.
function balustrade(f, pen, bay) {
  const w = pen.w, z = -0.75;
  pen.box(w / 2, 34.3, z, w, 1.1, 1.3, brick);
  pen.box(w / 2, rail - 0.5, z, w + 0.3, 0.5, 1.65, aged);
  if (w < 6) return pen.box(w / 2, deck, z, w, rail - deck - 0.4, 1.3, brick);
  const gaps = bay?.length ? bay : [w / 2], half = Math.min(4.05, gaps[0] - 0.6);
  let from = 0;
  for (const x of [...gaps, w + half]) {
    const to = Math.min(w, x - half);
    if (to - from > 0.1) pen.box((from + to) / 2, deck, z, to - from, rail - deck - 0.4, 1.3, brick);
    from = x + half;
    if (x > w) break;
    pen.box(x, deck, z, 2 * half, 0.28, 1, stone);
    if (far(f)) { panel(pen, x, deck + 0.28, z, 2 * half, 2.2, 0xd5d2c8); continue; }
    const n = near(f) ? 11 : 8;
    for (let i = 0; i < n; i++) {
      const u = x - half + ((i + 0.5) * 2 * half) / n;
      pen.column(u, deck + 0.28, z, 0.24, 2.25, stone);
      pen.column(u, deck + 0.5, z, 0.52, 0.8, stone);
    }
  }
}

function sashes(f, pen, x, y, w, h, rows, c) {
  light(f, pen, x, y, w, h, c, 4, rows);
  if (!far(f)) for (const t of [0.36, 0.68]) pen.box(x, y + h * t, 0.24, w, 0.16, 0.14, sash);
}

// One bay: grilled cellar light, arched panel, tall window and upper window.
function bay(f, pen, x, radius = 4.25) {
  sashes(f, pen, x, 6.35, 4.3, 9.3, 6, marble);
  sashes(f, pen, x, 23.2, 3.9, 6.6, 4, frame);
  if (far(f)) return;
  pen.box(x, 5.85, 0.2, 7.2, 0.4, 0.5, stone);
  pen.box(x, 22.75, 0.2, 4.6, 0.3, 0.45, stone);
  archTrim(pen, x, 15.7, 0.12, radius, radius, 0.6, rubbed);
  for (const s of [-1, 1]) panel(pen, x + s * radius, 4, 0.06, 0.14, 11.7, joint);
  // A soldier course fans out over the upper window.
  const flat = [[-2.2, 30], [2.2, 30], [2.75, 31.1], [-2.75, 31.1]].map(([q, y]) => [x + q, y]);
  pen.form(flat, 0.08, rubbed);
  arched(pen, x, 1.7, 0.08, 1.85, 0.65, 0.35, glass);
  archTrim(pen, x, 1.7, 0.1, 1.85, 0.65, 0.4, rubbed);
  if (!near(f)) return;
  for (let i = -3; i <= 3; i++) for (const s of [-1, 1]) stroke(pen, x + i * 0.5 - s * 0.35, 0.4, x + i * 0.5 + s * 0.35, 1.95, 0.14, 0.07, iron);
  for (let i = -4; i <= 4; i++) stroke(pen, x + i * 0.49, 30, x + i * 0.61, 31.1, 0.1, 0.05, joint);
}

function medal(f, pen, x, k) {
  disk(pen, x, 19.5, 0.12, 1, carved, 24);
  disk(pen, x, 19.5, 0.15, 0.82, stone, 24);
  if (!near(f)) return;
  // Low relief in outline: a ram, a bird, a seated figure and an ox.
  const lines = [
    [[-0.55, -0.35], [-0.3, -0.05], [0.35, 0], [0.6, -0.4], [0.35, 0], [0.45, 0.2], [-0.3, 0.25], [-0.6, 0.3], [-0.45, 0.05]],
    [[0, -0.5], [0, 0.3], [-0.55, 0.35], [-0.4, -0.2], [0, 0.05], [0.4, -0.2], [0.55, 0.35], [0, 0.3]],
    [[-0.4, -0.5], [0.3, -0.5], [0.1, -0.1], [0.15, 0.3], [-0.1, 0.5], [-0.2, 0.2], [-0.45, 0], [-0.4, -0.5]],
    [[-0.6, -0.45], [-0.5, 0.1], [0.3, 0.2], [0.6, 0.35], [0.55, -0.05], [0.35, -0.45], [0.2, -0.1], [-0.3, -0.1], [-0.35, -0.45]],
  ][k % 4];
  lines.slice(1).forEach((q, i) => stroke(pen, x + lines[i][0], 19.5 + lines[i][1], x + q[0], 19.5 + q[1], 0.17, 0.12, shadow));
}

// Marble porch, paired oak doors and the fanlight above.
function porch(f, pen, x) {
  arched(pen, x, 15.7, 0.16, 3, 3, 15.6, glass);
  archTrim(pen, x, 15.7, 0.2, 3, 3, 0.3, marble);
  archTrim(pen, x, 15.7, 0.12, 3.3, 3.3, 0.5, rubbed);
  archTrim(pen, x, 15.7, 0.12, 4.55, 4.55, 0.6, rubbed);
  panel(pen, x, 2.6, 0.12, 5.9, 8.5, oak);
  panel(pen, x, 11.1, 0.12, 5.9, 2.2, glass);
  for (const s of [-1, 1]) {
    pen.box(x + s * 3.4, 2.6, 0.5, 0.9, 11.4, 1.1, marble);
    pen.column(x + s * 3.95, 3.2, 1.75, 1.15, 9.7, marble);
    pen.box(x + s * 3.95, 2.6, 1.75, 1.55, 0.6, 1.55, marble);
    pen.box(x + s * 3.95, 12.75, 1.75, 1.45, 1.2, 1.45, stone);
  }
  pen.box(x, 13.9, 1.2, 9.3, 1.5, 2.4, marble);
  pen.box(x, 15.4, 1.35, 10.1, 0.35, 3, marble);
  pen.box(x, 15.75, 1.45, 10.6, 0.3, 3.3, aged);
  pen.box(x, 11, 0.3, 6, 0.25, 0.4, marble);
  // Landing and marble steps, with iron rails on both sides.
  const low = Math.min(0.4, pen.ground(x, 8)), rise = (2.6 - low) / 5;
  pen.box(x, low - 0.5, 1.7, 10.4, 2.6 - low + 0.5, 3.4, marble);
  for (let i = 1; i < 5; i++) pen.box(x, low - 0.5, 3.4 + i * 1.05 - 0.525, 10.6 + i * 0.35, 2.6 - i * rise - low + 0.5, 1.05, i % 2 ? stone : marble);
  if (far(f)) return;
  for (let i = 1; i < 6; i++) { const q = (Math.PI * i) / 6; stroke(pen, x, 15.8, x + 2.9 * Math.cos(q), 15.7 + 2.9 * Math.sin(q), 0.19, 0.09, frame); }
  archTrim(pen, x, 15.7, 0.19, 1.3, 1.3, 0.09, frame);
  panel(pen, x, 2.6, 0.14, 0.1, 8.5, dim);
  for (const s of [-1, 1]) {
    for (const [y, h] of [[3.1, 2.1], [5.6, 3.1], [9.1, 1.6]]) {
      panel(pen, x + s * 1.48, y, 0.14, 2.2, h, dim);
      panel(pen, x + s * 1.48, y + 0.14, 0.16, 1.92, h - 0.28, oak);
    }
    disk(pen, x + s * 3.95, 14.65, 2.45, 0.42, stone, 14);
    pen.box(x + s * 6.5, 6.6, 0.12, 2.8, 1.9, 0.18, 0xf4f4f1);
    pen.box(x + s * 6.5, 7.35, 0.23, 0.5, 0.55, 0.05, 0xa3243b);
    if (near(f)) {
      if (s < 0) pen.sign(x - 6.5, 8.02, 0.23, 2.5, 0.34, "Harvard-Yenching Library", null, 0x2b2b2b);
      else pen.sign(x + 6.5, 6.75, 0.23, 2.2, 0.38, "2 Divinity Avenue", null, 0x2b2b2b);
    }
    const side = offset(pen, x + s * 5.35, 0, 0, Math.PI / 2), z = 0;
    for (const h of [2.9, 0.4]) {
      stroke(side, -7.6, low + h, -3.4, 2.6 + h, z, 0.14, iron);
      stroke(side, -3.4, 2.6 + h, -0.2, 2.6 + h, z, 0.14, iron);
    }
    const n = near(f) ? 15 : 7;
    for (let i = 0; i <= n; i++) { const u = -7.6 + (i * 7.4) / n, y = u < -3.4 ? low + ((u + 7.6) / 4.2) * (2.6 - low) : 2.6; side.box(u, y, z, 0.09, 2.95, 0.09, iron); }
  }
  pen.box(x, 11.7, 0.8, 0.5, 0.9, 0.5, 0x5a4a2c);
}

// The draped tablet over the door carries no lettering.
function tablet(pen, x) {
  const cloth = [[-3.35, 29.6], [-3.1, 25.5], [-1.6, 25.15], [0, 25.05], [1.6, 25.15], [3.1, 25.5], [3.35, 29.6], [2, 29.3], [0.9, 29.7], [0, 30.05], [-0.9, 29.7], [-2, 29.3]];
  pen.form(cloth.map(([q, y]) => [x + q, y]), 0.16, carved);
  const ring = (a, b) => Array.from({ length: 28 }, (_, i) => [x + a * Math.cos((i * Math.PI) / 14), 27.2 + b * Math.sin((i * Math.PI) / 14)]);
  pen.form(ring(2.9, 1.6), 0.2, shadow);
  pen.form(ring(2.75, 1.45), 0.23, stone);
  for (let i = -5; i <= 5; i++) stroke(pen, x + i * 0.52, 25.2 + Math.abs(i) * 0.05, x + i * 0.5, 25.75, 0.19, 0.08, shadow);
}

// A seated marble lion on its carved pedestal. The pair turn their heads
// toward the path, and each rests a paw on a cub or a ball.
function lion(f, p, [a, n], side) {
  const [x, z] = spot(f, a, n), low = f.rise?.(x, z) ?? 0, q = offset(p, x, low - 0.2, z, 0);
  // Stack of eight-sided slices: height, center forward, half width, half depth.
  const loft = (slices, color, shift = 0) => {
    const ring = ([y, forward, w, d]) => Array.from({ length: 8 }, (_, i) => { const t = ((i + 0.5) * Math.PI) / 4; return [shift + w * 1.08 * Math.cos(t), y, forward + d * 1.08 * Math.sin(t)]; });
    slices.slice(1).forEach((s, i) => {
      const lower = ring(slices[i]), top = ring(s);
      for (let k = 0; k < 8; k++) { const m = (k + 1) % 8, t = ((k + 1) * Math.PI) / 4; q.form([lower[m], lower[k], top[k], top[m]], 0, color, Math.abs(Math.sin(t)) > 0.7 ? "wall" : "side"); }
    });
    q.form(ring(slices.at(-1)).reverse(), 0, color, "plan");
  };
  q.box(0, 0, 0, 2.5, 0.55, 2.7, shadow);
  q.box(0, 0.55, 0, 2, 0.9, 2.2, carved);
  q.box(0, 1.45, 0, 1.7, 1.2, 1.9, stone);
  q.box(0, 2.65, 0, 2.05, 0.75, 2.25, carved);
  if (far(f)) return q.box(0, 3.4, 0, 1.6, 4.2, 1.5, carved);
  // Haunches, chest and shoulders.
  loft([[3.4, -0.35, 0.95, 0.8], [3.9, -0.4, 1.02, 0.85], [4.6, -0.3, 0.92, 0.78], [5.3, -0.12, 0.76, 0.68], [6, 0, 0.7, 0.62], [6.5, 0.05, 0.62, 0.55]], carved);
  for (const s of [-1, 1]) loft([[3.4, 0.05, 0.3, 0.62], [3.8, 0, 0.36, 0.62], [4.3, -0.15, 0.3, 0.5], [4.7, -0.25, 0.12, 0.2]], stone, s * 0.78);
  // Head and mane, muzzle turned inward.
  loft([[5.9, -0.08, 0.7, 0.62], [6.3, -0.1, 0.98, 0.82], [6.9, -0.12, 1.06, 0.88], [7.45, -0.1, 0.95, 0.8], [7.85, -0.08, 0.62, 0.55], [8.05, -0.05, 0.25, 0.22]], carved);
  const face = offset(q, 0, 0, 0, side * 0.5);
  face.box(0, 6.4, 0.72, 0.9, 0.28, 0.72, stone);
  face.box(0, 6.66, 0.7, 0.72, 0.3, 0.6, 0x55524a);
  face.box(0, 6.94, 0.76, 0.98, 0.3, 0.76, stone);
  face.box(0, 7.22, 0.95, 0.42, 0.24, 0.36, stone);
  face.box(0, 7.55, 0.62, 1.05, 0.2, 0.4, stone);
  for (const s of [-1, 1]) {
    face.column(s * 0.3, 7.26, 0.84, 0.3, 0.24, 0x7a766b);
    loft([[3.4, 0.62, 0.24, 0.3], [4.6, 0.6, 0.2, 0.24], [5.6, 0.42, 0.24, 0.24]], stone, s * 0.5);
    q.box(s * 0.5, 3.4, 0.92, 0.44, 0.34, 0.44, stone);
    // Tight curls cover the mane in staggered rows.
    if (near(f)) for (let row = 0; row < 5; row++) for (let k = 0; k < 4; k++) {
      const t = 0.62 + (k + (row % 2) / 2) * 0.55, R = [0.9, 1.1, 1.13, 1.02, 0.78][row];
      q.column(s * R * Math.sin(t), 6.05 + row * 0.38, -0.1 + R * 0.82 * Math.cos(t), 0.34, 0.3, row % 2 ? stone : carved);
    }
  }
  if (side > 0) { q.box(0.5, 3.4, 1.05, 0.55, 0.75, 0.5, stone); q.box(0.5, 4.1, 1.15, 0.4, 0.4, 0.4, carved); }
  else loft([[3.45, 1.02, 0.2, 0.2], [3.75, 1.02, 0.42, 0.4], [4.1, 1.02, 0.2, 0.2]], stone, -0.5);
}

// Plain brick rear wings, with simple stacked windows.
function wings(f, p) {
  const runs = [[[-71.2, 110.5], [-70.8, 65.5], 3], [[-70.8, 65.5], [4.5, 66.4], 6], [[48.9, 112.1], [-71.2, 110.5], 10], [[101.5, 108.5], [60, 108.3], 3], [[116, 68.1], [115.6, 96.6], 2]];
  for (const [from, to, count] of runs) {
    const pen = wall(f, p, from, to), top = from[0] < 55 ? 32.4 : 25.6;
    pen.box(pen.w / 2, top - 0.6, 0.12, pen.w, 0.6, 0.35, stone);
    for (let i = 0; i < count; i++) for (const y of top > 30 ? [3.6, 13, 22.4] : [4, 14.6]) light(f, pen, ((i + 0.5) * pen.w) / count, y, 4, 5.6, frame, 3, 3);
  }
}

export function drawYenching(f, p) {
  if (f.row !== 8958) return false;
  if (!f.front) return true;
  outline.forEach((from, i) => {
    const pen = wall(f, p, from, outline[(i + 1) % outline.length]), main = i < 12;
    courses(f, pen, main);
    balustrade(f, pen, i === 5 ? [9.45, 20.9, 32.35] : bays[i]);
    for (const x of bays[i] ?? []) bay(f, pen, x, i === 5 ? 4.45 : 4.1);
    if (!far(f)) roundels[i]?.forEach((x, k) => medal(f, pen, x, k + i));
    if (i === 5) {
      porch(f, pen, door - outline[5][0]);
      if (!far(f)) tablet(pen, door - outline[5][0]);
    }
  });
  lions.forEach((q, i) => lion(f, p, q, i ? -1 : 1));
  wings(f, p);
  return true;
}
