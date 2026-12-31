// The Montrose, 1648 Massachusetts Avenue. The City model carries its walls out
// to the edge of the cornice and squares off the front bays. The near display
// keeps that roof, sets the buff brick back under it and cants the bays.
import { arc, arched, archTrim, offset, panel } from "./neighborhood-harvard-joinery.mjs";

const buff = 0xc0a984, buffLight = 0xcdb893, red = 0x8a4a3b, stone = 0x9b8a66, stoneDark = 0x7b6d52, white = 0xf1efe8, glass = 0x4b565d;
const copper = 0x6d9f8e, copperDark = 0x4b7567, granite = 0xaaa498, plaster = 0xf3f1ea, shade = 0xd9d5c9, bronze = 0x5d5f4e, iron = 0x26292b;

// Survey feet from the middle: s runs north along the avenue, n runs out to it.
const center = [-2203, 1229], turn = (3.7 * Math.PI) / 180, S = [Math.sin(turn), Math.cos(turn)], E = [S[1], -S[0]];
const world = (s, n) => [center[0] + s * S[0] + n * E[0], center[1] + s * S[1] + n * E[1]];
const local = (x, y) => { const X = x - center[0], Y = y - center[1]; return [X * S[0] + Y * S[1], X * E[0] + Y * E[1]]; };
export const eave = 67.6, seam = 7.4;

// Buff walls from the back of the south side, around the front, to the back of
// the north side. Each corner starts the wall to its right, seen from outside.
export const path = [
  [-28.7, 7.6], [-31.9, 7.6], [-31.9, 24], [-29.2, 24], [-29.2, 37], [-30, 37], [-30, 43.2], [-27.6, 43.2], [-24.6, 46], [-17, 46],
  [-14, 43.2], [14, 43.2], [17, 46], [24.6, 46], [27.6, 43.2], [30, 43.2], [30, 37], [29.2, 37], [29.2, 24.2], [32.5, 24.2], [32.5, 8.5], [29.6, 8.5],
];
// Red brick behind it, on the City's own walls.
export const rear = [
  [29.6, 8.3], [29.6, -6.6], [33.1, -6.6], [33.1, -32.1], [14.3, -32.1], [14.3, -40.3], [10.6, -47.8], [-13.1, -47.8], [-13.1, -36.1],
  [-24, -36.1], [-24, -32.1], [-28.4, -32.1], [-28.7, -28.1], [-30.9, -25.8], [-30.9, -18.6], [-28.4, -16.9], [-28.7, 7.4],
];

export const montrose = {
  10007: {
    id: "220-1", name: "The Montrose", kind: "brick", tone: buff, floors: 6, use: "residential", bearing: 93.7,
    sourceDate: "2010-04-14", sourcePeak: 80.363, sourceHeight: 81.5, displayShape: finish,
    blank: true, entry: false, upper: true, section: true, screenFinish: true, minH: 3, minW: 1.5, roof: 0xb9b2a4,
    shapeNote: "The City model stands the walls at the edge of the cornice. The illustration sets them about 2 ft back and cants the front bays, as a photograph shows.",
    exteriorSource: {
      label: "Wikimedia Commons · Daderot, 14 February 2010",
      url: "https://commons.wikimedia.org/wiki/File:The_Montrose,_1648_Massachusetts_Avenue,_Cambridge,_MA_-_IMG_4433.JPG",
    },
    exteriorNote: "A photograph guides the avenue front and the south side. The north side mirrors the south. The back is estimated.",
  },
};

// Leave any other survey as it was.
function finish(shape, { base }) {
  if (shape.vertices.length !== 465 || shape.index.length !== 774) return shape;
  const v = [...shape.vertices], ix = [];
  for (let i = 0; i < shape.index.length; i += 3) {
    const q = [0, 1, 2].map((k) => 3 * shape.index[i + k]), h = q.map((k) => v[k + 2] - base);
    const outer = q.every((k) => local(v[k], v[k + 1])[1] > seam - 0.15);
    if (outer && Math.max(...h) < eave + 1 && Math.max(...h) - Math.min(...h) > 30) continue;
    ix.push(shape.index[i], shape.index[i + 1], shape.index[i + 2]);
  }
  for (let i = 1; i < path.length; i++) {
    const first = v.length / 3, [a, b] = [path[i - 1], path[i]];
    for (const [p, h] of [[a, 0], [b, 0], [b, eave], [a, eave]]) v.push(...world(...p), base + h);
    ix.push(first, first + 1, first + 2, first, first + 2, first + 3);
  }
  return { ...shape, vertices: Float32Array.from(v), index: Uint32Array.from(ix), triangles: ix.length / 3 };
}

const far = (f) => f.dist > (f.mobile ? 180 : 330);
const near = (f) => f.dist < (f.mobile ? 80 : 170);
function wall(f, p, from, to) {
  const spot = ([s, n]) => {
    const [X, Y] = world(s, n), x = X - f.X, y = Y - f.Y;
    return [x * f.u + y * f.v, x * f.v - y * f.u];
  };
  const [x, z] = spot(from), [X, Z] = spot(to), pen = offset(p, x, 0, z, Math.atan2(z - Z, X - x));
  pen.w = Math.hypot(X - x, Z - z);
  return pen;
}

// How far a course set one foot out runs past each end of a wall, for a miter.
function miters(points, i) {
  const way = (k) => Math.atan2(points[k + 1][1] - points[k][1], points[k + 1][0] - points[k][0]);
  const bend = (k) => {
    if (k < 1 || k > points.length - 2) return 0;
    const d = way(k - 1) - way(k), turn = Math.atan2(Math.sin(d), Math.cos(d));
    return Math.tan(turn / 2);
  };
  return [bend(i), bend(i + 1)];
}
function course(pen, [l, r], y, h, z, d, color, lid = true) {
  const a = (k) => -l * k, b = (k) => pen.w + r * k, t = z + d;
  if (b(t) - a(t) < 0.05) return;
  pen.form([[a(t), y, t], [b(t), y, t], [b(t), y + h, t], [a(t), y + h, t]], 0, color);
  if (!lid) return;
  pen.form([[a(t), y + h, t], [b(t), y + h, t], [b(z), y + h, z], [a(z), y + h, z]], 0, color, "plan");
  pen.form([[a(z), y, z], [b(z), y, z], [b(t), y, t], [a(t), y, t]], 0, color, "plan");
}

export const sills = [6, 16.1, 26.2, 36.3, 46.4, 56.5];
const tall = [6, 5.9, 5.8, 5.6, 5.4, 5.1];

function sash(f, pen, x, i, w = 2.9, plain = false) {
  const y = sills[i], h = tall[i];
  panel(pen, x, y, 0.06, w, h, white);
  if (!near(f)) panel(pen, x, y + 0.25, 0.09, w - 0.5, h - 0.5, glass);
  else {
    pen.glass(x, y + 0.25, 0.09, w - 0.5, h - 0.5);
    pen.box(x, y + h / 2 - 0.12, 0.14, w - 0.35, 0.24, 0.12, white);
    for (const s of [-1, 1]) pen.box(x + s * (w / 2 - 0.09), y, 0.1, 0.18, h, 0.2, white);
  }
  if (far(f) || plain) return;
  if (i === 0) pen.box(x, y - 0.45, 0.18, w + 0.7, 0.45, 0.5, white);
  else if (i > 1 && i < 5 && i !== 2) pen.box(x, y - 0.45, 0.14, w + 0.6, 0.45, 0.4, stoneDark);
  if (i === 5 || w < 1.5) return;
  const top = y + h, [k, tone] = i < 2 ? [1.7, stone] : [1.25, buffLight];
  pen.form([[x - w / 2, top], [x + w / 2, top], [x + w / 2 + 0.6, top + k], [x - w / 2 - 0.6, top + k]], 0.05, tone);
  if (near(f)) pen.form([[x - 0.27, top - 0.05], [x + 0.27, top - 0.05], [x + 0.42, top + k + 0.25], [x - 0.42, top + k + 0.25]], 0.12, i < 2 ? stoneDark : stone);
}

// Granite base, stone belts and the copper cornice on one buff wall.
function dress(f, pen, m) {
  course(pen, m, -1.5, 4.7, 0, 0.35, granite);
  for (const [y, h, d] of [[15.05, 1, 0.45], [25.2, 0.95, 0.4], [55.5, 1, 0.45], [62.3, 1.05, 0.2], [63.35, 0.4, 0.4]]) course(pen, m, y, h, 0, d, stone);
  course(pen, m, 65.1, 0.6, 0, 0.35, copperDark);
  course(pen, m, 65.7, 0.75, 0, 0.6, copper);
  course(pen, m, 66.45, 0.95, 0, 1.75, copper);
  course(pen, m, 67.4, 0.5, 0, 1.95, copper);
  course(pen, m, 67.9, 0.45, 0, 2.15, copper);
  if (far(f)) return;
  const l = -m[0] * 1.5 + 0.55, r = pen.w + m[1] * 1.5 - 0.55, n = Math.max(1, Math.round((r - l) / 1.95));
  if (r - l < 0.6) return;
  for (let i = 0; i <= n; i++) {
    const x = l + ((r - l) * i) / n;
    pen.box(x, 65.75, 1.05, 0.65, 0.75, 1.1, copper);
    if (near(f)) pen.box(x, 67.45, 2, 0.3, 0.75, 0.2, copperDark);
  }
}

function front(f, p) {
  const pens = path.slice(1).map((to, i) => wall(f, p, path[i], to)), turns = pens.map((_, i) => miters(path, i));
  pens.forEach((pen, i) => dress(f, pen, turns[i]));
  // Windows on each wall, as [distance along it, width].
  const views = {
    1: [[6.4, 2.6], [11.9, 2.6]], 3: [[3.9, 2.9], [9.1, 1]], 5: [[2.8, 2.6]], 7: [[2.05, 2.3]], 8: [[3.8, 2.9]], 9: [[2.05, 2.3]],
    10: [[4.2, 3], [10.7, 3], [17.3, 3], [23.8, 3]],
    11: [[2.05, 2.3]], 12: [[3.8, 2.9]], 13: [[2.05, 2.3]], 15: [[3.4, 2.6]], 17: [[3.9, 1], [8.9, 2.9]], 19: [[3.8, 2.6], [9.3, 2.6]],
  };
  for (const [i, list] of Object.entries(views)) for (const [k, [x, w]] of list.entries()) for (let floor = 0; floor < 6; floor++) {
    if (+i === 10 && floor < 2 && (k === 1 || k === 2)) continue;
    sash(f, pens[i], x, floor, w);
  }
  const middle = pens[10], mid = middle.w / 2;
  entrance(f, offset(middle, mid, 0, 0));
  if (far(f)) return;
  for (const s of [-1, 1]) {
    const ring = (r) => arc(mid + s * 3.7, 23, r, r, near(f) ? 24 : 12, 0, Math.PI * 2).slice(1);
    middle.form(ring(1.4), 0.12, stoneDark);
    middle.form(ring(1.1), 0.18, bronze);
  }
  if (near(f)) for (const x of [4.2, 23.8]) panel(middle, x, 0.6, 0.4, 2.6, 1.6, 0x2b3032);
}

// White classical doorway: two Ionic columns, a frieze and a round pediment.
function entrance(f, pen) {
  for (const s of [-1, 1]) {
    pen.box(s * 3.95, -1.5, 1.5, 2.6, 4.9, 3, granite);
    pen.box(s * 3.95, 3.4, 1.35, 1.9, 0.5, 1.9, plaster);
    if (far(f)) { pen.box(s * 3.95, 3.9, 1.35, 1.2, 7.3, 1.2, plaster); continue; }
    pen.column(s * 3.95, 3.9, 1.35, 1.6, 0.35, plaster);
    pen.column(s * 3.95, 4.25, 1.35, 1.3, 6.3, plaster);
    if (near(f)) for (let i = 0; i < 9; i++) { const a = (Math.PI * (i + 0.5)) / 9; pen.box(s * 3.95 + Math.cos(a) * 0.65, 4.4, 1.35 + Math.sin(a) * 0.65, 0.07, 6, 0.07, shade); }
    pen.box(s * 3.95, 10.55, 1.35, 1.5, 0.65, 1.4, plaster);
    if (near(f)) for (const k of [-0.75, 0.75]) { pen.form(arc(s * 3.95 + k, 10.75, 0.38, 0.38, 12, 0, Math.PI * 2).slice(1), 2.1, plaster); pen.form(arc(s * 3.95 + k, 10.75, 0.17, 0.17, 8, 0, Math.PI * 2).slice(1), 2.13, shade); }
  }
  // Deep doorway.
  panel(pen, 0, 2.9, 0.4, 6.4, 8.3, 0x2a2523);
  for (const s of [-1, 1]) pen.box(s * 2.95, 2.9, 0.7, 0.9, 8.3, 0.9, plaster);
  panel(pen, 0.4, 3, 0.45, 3.3, 7, 0x20272a);
  if (near(f)) { pen.glass(0.4, 5, 0.48, 2.5, 4.7); for (const x of [-1.2, 2]) panel(pen, x, 3, 0.5, 0.25, 7.2, shade); panel(pen, 0.4, 10, 0.5, 3.6, 0.3, shade); }
  // Entablature, broken forward over the columns.
  pen.box(0, 11.2, 0.9, 9.6, 2.7, 1.8, plaster);
  for (const s of [-1, 1]) pen.box(s * 3.95, 11.2, 1.1, 1.7, 2.7, 2.1, plaster);
  pen.box(0, 11.95, 0.95, 9.9, 0.2, 1.9, shade);
  pen.box(0, 13.9, 1.15, 10.8, 0.45, 2.4, plaster);
  pen.box(0, 14.35, 1.35, 11.4, 0.45, 2.8, plaster);
  if (near(f)) {
    pen.sign(0, 12.35, 1.83, 5.6, 1.25, "MONTROSE", null, 0xb9b4a6, 0, 0, 0);
    for (let i = 0; i < 26; i++) pen.box(-5.2 + i * 0.416, 13.65, 2.05, 0.2, 0.25, 0.3, plaster);
  }
  // Round pediment, with a bronze medallion in a wreath.
  const y = 14.8, n = near(f) ? 24 : 12;
  arched(pen, 0, y, 0.95, 3.7, 3.7, y - 0.02, shade);
  for (const [r, w, z] of [[4.65, 0.55, 2.3], [4.1, 0.45, 1.8]]) archTrim(pen, 0, y, z, r, r, w, plaster);
  for (let i = 0; i < n; i++) {
    const a = (Math.PI * i) / n, b = (Math.PI * (i + 1)) / n, q = (r, t, z) => [r * Math.cos(t), y + r * Math.sin(t), z];
    pen.form([q(4.65, a, 2.3), q(4.65, a, 0), q(4.65, b, 0), q(4.65, b, 2.3)], 0, plaster, Math.abs(Math.cos((a + b) / 2)) > 0.7 ? "side" : "plan");
    pen.form([q(3.7, a, 0.95), q(3.7, a, 1.8), q(3.7, b, 1.8), q(3.7, b, 0.95)], 0, shade, Math.abs(Math.cos((a + b) / 2)) > 0.7 ? "side" : "plan");
  }
  if (!far(f)) {
    const disk = (r) => arc(0, y + 1.75, r, r * 1.12, n, 0, Math.PI * 2).slice(1);
    pen.form(disk(1.35), 1.05, plaster);
    pen.form(disk(1.12), 1.1, bronze);
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) {
      const a = -0.75 + i * 0.32, x = s * 1.85 * Math.cos(a), h = y + 1.6 + 1.7 * Math.sin(a);
      if (h > y + 0.2) pen.box(x, h - 0.2, 1.1, 0.5, 0.42, 0.22, i % 2 ? plaster : 0xe6e2d6, 0, 0);
    }
  }
  pen.form([[-1, y + 4.5], [1, y + 4.5], [0.65, y + 5.3], [0.35, y + 6.4], [-0.35, y + 6.4], [-0.65, y + 5.3]], 2.35, plaster);
  for (const s of [-1, 1]) pen.form([[s * 4.4, y], [s * 5.6, y], [s * 5.2, y + 1.1], [s * 4.5, y + 1.6]].toSorted((a, b) => Math.atan2(a[1] - y - 0.6, a[0] - s * 4.9) - Math.atan2(b[1] - y - 0.6, b[0] - s * 4.9)), 2, plaster);
  // Five granite steps with iron rails.
  for (let i = 0; i < 5; i++) pen.box(0, -1.5, 0.6 + (5 - i) * 0.5, 5.3, 2.1 + i * 0.6, 1.2 + (5 - i) * 1, granite);
  if (!near(f)) return;
  for (const s of [-1, 1]) {
    for (const [z, b] of [[6, 0.5], [4, 1.6], [2.2, 2.8]]) pen.box(s * 2.5, b, z, 0.1, 3, 0.1, iron);
    for (const d of [2.9, 1.5]) pen.form([[s * 2.5, 0.5 + d, 6], [s * 2.5, 2.8 + d, 2.2], [s * 2.5, 2.92 + d, 2.2], [s * 2.5, 0.62 + d, 6]], 0, iron, "side");
  }
}

function back(f, p) {
  for (let i = 1; i < rear.length; i++) {
    const pen = wall(f, p, rear[i - 1], rear[i]), m = miters(rear, i - 1);
    course(pen, m, 67, 0.7, 0, 0.75, copper);
    course(pen, m, 67.7, 0.55, 0, 0.95, copper);
    if (far(f)) continue;
    course(pen, m, -1.5, 3.6, 0, 0.2, granite);
    const n = Math.floor(pen.w / 5.6);
    for (let k = 0; k < n; k++) for (let floor = 0; floor < 6; floor++) {
      const x = (pen.w * (k + 0.5)) / n;
      sash(f, pen, x, floor, 2.6, true);
      if (near(f)) { pen.box(x, sills[floor] - 0.4, 0.12, 3.1, 0.4, 0.35, stoneDark); pen.box(x, sills[floor] + tall[floor], 0.08, 3.2, 0.6, 0.25, stoneDark); }
    }
  }
}

export function drawMontrose(f, p) {
  if (f.row !== 10007) return false;
  // The wing behind the avenue rooms is red brick.
  if (!f.front) {
    if (local(f.X, f.Y)[1] < seam) f.tone = red;
    return true;
  }
  front(f, p);
  back(f, p);
  return true;
}
