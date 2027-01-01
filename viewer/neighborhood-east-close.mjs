// The George Close Building, a candy factory of 1879 at Broadway and Windsor
// Street. Its walls and roofs stay on the City survey, which agrees with the
// 2021 lidar. Only the surface and the cornice are drawn here.
import { arched, offset, panel } from "./neighborhood-harvard-joinery.mjs";

const brick = 0x9a4a38, light = 0xab5a45, dark = 0x743528, stone = 0xc2b594, stoneDark = 0x9c9073, soot = 0x6f695c, frame = 0xa79f8b;
const glass = 0x4a565e, bronze = 0x33383a, shadow = 0x24292b, membrane = 0xe3e2dc, unit = 0xb9bcba;

// Survey feet from the middle: s runs southeast along Broadway, n runs out to it.
const center = [4440, -3830], turn = (117.8 * Math.PI) / 180, S = [Math.sin(turn), Math.cos(turn)], E = [S[1], -S[0]];
const world = (s, n) => [center[0] + s * S[0] + n * E[0], center[1] + s * S[1] + n * E[1]];
// Corners from left to right, seen from outside: Broadway, the cut corner,
// Windsor Street, the back with its stair tower, and the west side.
export const path = [
  [-57.5, 33.5], [62.2, 33.6], [69.9, 26.1], [56.6, -35.9], [24.9, -35.9], [24.8, -47.1], [7.3, -47.1], [7.3, -36], [-57.5, -36], [-57.5, 33.5],
];
export const roofs = { main: 75.2, stair: 83, lift: 97.2 };

export const closeFactory = {
  14644: {
    id: "527-24", name: "George Close Building", kind: "brick", tone: brick, floors: 6, use: "residential", bearing: 207.8, frontWidth: 119.8,
    sourceDate: "2010-04-14", sourcePeak: 97.246, sourceHeight: 98.4,
    blank: true, entry: false, upper: true, section: true, screenFinish: true, minH: 3, minW: 1.5, roof: membrane,
    exteriorSource: {
      label: "Wikimedia Commons · Daderot, 26 March 2011",
      url: "https://commons.wikimedia.org/wiki/File:George_Close_Building_-_Cambridge_MA_-_DSC00134.JPG",
    },
    exteriorNote: "A photograph guides the Broadway and Windsor Street fronts. The west side and the back are estimated.",
  },
};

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
function miter(points, k) {
  if (k < 1 || k > points.length - 2) return 0;
  const way = (i) => Math.atan2(points[i + 1][1] - points[i][1], points[i + 1][0] - points[i][0]), d = way(k - 1) - way(k);
  return Math.tan(Math.atan2(Math.sin(d), Math.cos(d)) / 2);
}
function course(pen, [l, r], y, h, d, color) {
  const a = -l * d, b = pen.w + r * d;
  pen.form([[a, y, d], [b, y, d], [b, y + h, d], [a, y + h, d]], 0, color);
  pen.form([[a, y + h, d], [b, y + h, d], [pen.w, y + h, 0], [0, y + h, 0]], 0, color, "plan");
  pen.form([[0, y, 0], [pen.w, y, 0], [b, y, d], [a, y, d]], 0, color, "plan");
}

// Six floors: sill, then window height.
export const floors = [[6.8, 6.7], [18.6, 6.6], [30.3, 6.7], [42, 6.4], [53.5, 6.1], [65.6, 6]];

function sash(f, pen, x, i, w, { split = false, key = false, sill = true } = {}) {
  const [y, h] = floors[i], top = i === 5 ? h - 0.55 : h;
  panel(pen, x, y, 0.05, w, top, frame);
  if (i === 5) arched(pen, x, y + top, 0.05, w / 2, 0.55, y + top - 0.02, frame);
  if (!near(f)) panel(pen, x, y + 0.25, 0.08, w - 0.5, top - 0.4, glass);
  else {
    pen.glass(x, y + 0.25, 0.08, w - 0.5, top - 0.4);
    if (split) {
      pen.box(x + w * 0.16, y, 0.12, 0.24, top, 0.18, frame);
      pen.box(x, y + top * 0.72, 0.12, w - 0.2, 0.2, 0.16, frame);
    } else pen.box(x, y + top * 0.48, 0.12, w - 0.3, 0.26, 0.16, frame);
  }
  if (far(f)) return;
  if (sill) pen.box(x, y - 0.4, 0.14, w + 0.5, 0.4, 0.4, stone);
  if (key && i > 0 && i < 4) {
    for (let k = 0; near(f) && k < 7; k++) panel(pen, x + (k - 3) * (w / 7 + 0.05), y + h, 0.05, w / 8, 1, k % 2 ? light : dark);
    pen.form([[x - 0.38, y + h - 0.05], [x + 0.38, y + h - 0.05], [x + 0.65, y + h + 1.65], [x - 0.65, y + h + 1.65]], 0.12, stone);
  }
  if (i === 5 && near(f)) pen.box(x, y + h, 0.08, w + 0.3, 0.35, 0.2, light);
}

// Stone belts, the great cornice below the top floor and the brick parapet.
function dress(f, pen, m) {
  course(pen, m, -2, 2.3, 0.45, stoneDark);
  for (const [y, h, d] of [[2.4, 1.45, 0.4], [6.2, 0.6, 0.3], [52.7, 0.7, 0.25]]) course(pen, m, y, h, d, stone);
  course(pen, m, 60, 0.55, 0.35, stone);
  course(pen, m, 60.55, 0.35, 0.6, stone);
  course(pen, m, 60.9, 1.2, 0.15, soot);
  course(pen, m, 62.1, 0.7, 0.75, stone);
  course(pen, m, 62.8, 0.9, 1.35, soot);
  course(pen, m, 63.7, 0.8, 2, stoneDark);
  course(pen, m, 64.5, 0.5, 2.3, soot);
  course(pen, m, 72.6, 0.35, 0.2, light);
  course(pen, m, 74, 0.9, 0.3, light);
  course(pen, m, 74.9, 0.4, 0.45, bronze);
  if (near(f)) for (let k = 0, n = Math.round(pen.w / 1.1); k < n; k++) pen.box((pen.w * (k + 0.5)) / n, 73.35, 0.12, 0.55, 0.65, 0.3, dark);
}

// A carved scroll holding up the cornice.
function scroll(f, pen, x) {
  if (far(f)) return;
  pen.box(x, 60.9, 0.6, 0.85, 1.9, 1, stone);
  pen.box(x, 59.9, 0.4, 0.6, 1, 0.5, stone);
  if (near(f)) pen.box(x, 62.1, 1.05, 1, 0.65, 0.5, stone);
}
const cellar = (f, pen, x, w = 2.9) => { if (!far(f)) panel(pen, x, 0.35, 0.47, w, 1.7, shadow); };

export const spacing = 9.04;
function broadway(f, pen) {
  // Thirteen windows. The first and last are narrow; the rest sit between piers.
  const at = (i) => pen.w - 5.45 - i * spacing;
  for (let i = 0; i < 13; i++) {
    const x = at(i), wide = i > 0 && i < 12;
    for (let k = 0; k < 6; k++) sash(f, pen, x, k, wide ? 4.5 : 2.8, { split: wide, key: !wide });
    cellar(f, pen, x);
    if (i > 11) continue;
    const pier = x - spacing / 2;
    if (!far(f) && i < 12) {
      for (const [y, h] of [[7, 45.6], [53.5, 6.5]]) pen.box(pier, y, 0.1, 2.7, h, 0.35, brick);
      if (near(f)) for (const s of [-1, 1]) panel(pen, pier + s * 1.42, 7, 0.03, 0.16, 53, dark);
      pen.box(pier, 59.2, 0.2, 3.1, 0.8, 0.55, stone);
    }
    if (i % 3 === 2) scroll(f, pen, pier);
  }
  // Paired brick strips beside the end windows on the top floor.
  if (near(f)) for (const x of [at(0) - 3, at(0) + 3, at(12) - 3, at(12) + 3]) for (const s of [-0.4, 0.4]) pen.box(x + s, 66.5, 0.08, 0.35, 5.6, 0.25, light);
}

function corner(f, pen) {
  const x = pen.w / 2;
  for (let k = 0; k < 6; k++) sash(f, pen, x, k, 3.8, { key: true });
  scroll(f, pen, x);
  if (far(f)) return;
  pen.form([[x - 1.2, 15.9], [x - 1.2, 14.9], [x, 14.2], [x + 1.2, 14.9], [x + 1.2, 15.9]], 0.12, 0x4a4c49);
}

export const groups = [16.6, 34.6, 52.5];
function windsor(f, pen) {
  for (let k = 0; k < 6; k++) sash(f, pen, 2.9, k, 2.7, { key: true });
  scroll(f, pen, 2.9);
  cellar(f, pen, 2.9, 2.2);
  for (const [g, c] of groups.entries()) {
    for (const d of [-5.4, 0, 5.4]) {
      for (let k = g ? 1 : 0; k < 6; k++) sash(f, pen, c + d, k, 3.1);
      scroll(f, pen, c + d);
      if (!g) cellar(f, pen, c + d);
    }
    const pier = c - 9;
    if (!far(f)) { pen.box(pier, 7, 0.1, 2.6, 53, 0.35, brick); pen.box(pier, 59.2, 0.2, 3, 0.8, 0.55, stone); }
    if (!g) continue;
    // Recessed entrance under a stone lintel.
    panel(pen, c, -1, 0.5, 14.4, 13.8, shadow);
    pen.box(c, 12.8, 0.35, 15.4, 1.4, 0.8, stone);
    panel(pen, c, 0.3, 0.55, 12.6, 11.4, bronze);
    for (const d of near(f) ? [-4.7, -1.57, 1.57, 4.7] : [0]) {
      const w = near(f) ? 2.7 : 12;
      if (near(f)) { pen.glass(c + d, 0.7, 0.6, w, 7.4); pen.glass(c + d, 8.6, 0.6, w, 2.7); } else panel(pen, c, 0.7, 0.6, w, 10.6, glass);
    }
    if (near(f)) for (const d of [-0.35, 0.35]) panel(pen, c + d, 3.4, 0.75, 0.13, 1.6, 0xb5b8b4);
  }
}

function plain(f, pen, n, w = 3.2) {
  for (let i = 0; i < n; i++) for (let k = 0; k < 6; k++) sash(f, pen, (pen.w * (i + 0.5)) / n, k, w);
}

function rooftop(f, p) {
  if (far(f)) return;
  // Mechanical racks and units, from the laser survey: [s, n, length, width, top].
  for (const [s, n, l, d, top] of [[4, -9, 14, 8, 86.2], [-41, 3, 12, 9, 79], [-38, -15, 14, 10, 79.2], [-13, 11, 14, 7, 79.2], [-17, -15, 9, 9, 79], [27, 9, 14, 12, 79.2], [48, 10, 12, 9, 79.2], [50, -17, 7, 5, 79], [38, 0, 10, 6, 78.4]]) {
    const pen = wall(f, p, [s - 0.5, n], [s + 0.5, n]);
    pen.box(0.5, roofs.main + (top > 80 ? 0 : 1), 0, l, top - roofs.main - (top > 80 ? 0 : 1), d, unit);
    if (near(f) && top < 80) for (const x of [-l / 2 + 0.4, l / 2 - 0.4]) for (const z of [-d / 2 + 0.4, d / 2 - 0.4]) pen.box(0.5 + x, roofs.main, z, 0.3, 1, 0.3, bronze);
  }
}

export function drawClose(f, p) {
  if (f.row !== 14644) return false;
  if (!f.front) return true;
  const pens = path.slice(1).map((to, i) => wall(f, p, path[i], to));
  for (const i of [0, 1, 2]) dress(f, pens[i], [miter(path, i), miter(path, i + 1)]);
  broadway(f, pens[0]);
  corner(f, pens[1]);
  windsor(f, pens[2]);
  plain(f, pens[3], 3);
  plain(f, pens[5], 1, 2.8);
  plain(f, pens[7], 7);
  plain(f, pens[8], 7);
  for (const i of [3, 7, 8]) course(pens[i], [0, 0], 74.9, 0.4, 0.3, bronze);
  rooftop(f, p);
  return true;
}
