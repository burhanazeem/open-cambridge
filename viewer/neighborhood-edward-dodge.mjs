// The Edward Dodge House of 1878 at 70 Sparks Street. Walls, turret, gables and
// chimney stay on the City model, which fills the porch. The drawing opens it.
// walk/NEIGHBORHOOD-WEST.md lists the estimates.
import { arched, archTrim, offset, panel, rail, stroke } from "./neighborhood-harvard-joinery.mjs";
import { arcade } from "./shopfronts/arcade.mjs";

const brick = 0x7f3d2f, brickDark = 0x612c23, trim = 0x84463a, trimDark = 0x6b382f, shingle = 0x5f3b33, course = 0x4b2e29, sashColor = 0x27322f, glass = 0x47545b, door = 0x222b29, brass = 0xb08d3c, floorColor = 0x71423a, shadow = 0x2c1f1c, roof = 0x7b746a, step = 0x7c4437;

// Survey feet from the middle: s runs south along Sparks Street, n runs out to it.
const center = [-5050, 667], turn = (153 * Math.PI) / 180, S = [Math.sin(turn), Math.cos(turn)], E = [S[1], -S[0]];
const world = (s, n) => [center[0] + s * S[0] + n * E[0], center[1] + s * S[1] + n * E[1]];
export const front = { from: -30, to: 6.7, n: 12.1, eave: 19.9 };
export const turret = [[6.7, 22.2], [10.7, 24.7], [21.5, 24.7], [26.5, 21.6]];
export const porch = { from: -14.2, to: 6.7, n: 23.2, eave: 8.2, floor: 1.3 };
export const bay = { from: -11, to: 6.7, n: 14.4 };
export const posts = [-13.8, -7.8, -3.9, 2.4, 6.3];
const BELT = 11.7;

export const dodge = {
  9551: {
    id: "219-31", name: "Edward Dodge House", kind: "brick", tone: brick, floors: 3, use: "residential", bearing: 243, frontWidth: 20.8,
    sourceDate: "2010-04-14", sourcePeak: 39.687, sourceHeight: 43.1, displayShape: lift,
    blank: true, entry: false, upper: true, section: true, screenFinish: true, minH: 1.2, minW: 1, roof,
    shapeNote: "The City model carries the main roof down over the second-floor bay. The illustration raises that edge to the eave.",
    exteriorSource: {
      label: "Wikimedia Commons · Daderot, 31 January 2010",
      url: "https://commons.wikimedia.org/wiki/File:Edward_Dodge_House_-_70_Sparks_Street,_Cambridge,_MA_-_IMG_4034.JPG",
    },
    exteriorNote: "One photograph guides the Sparks Street front. The sides and back are estimated.",
  },
};

// Raise the front edge of the roof over the bay. Leave any other survey as it was.
function lift(shape) {
  if (shape.vertices.length !== 240 || shape.index.length !== 411) return shape;
  const vertices = shape.vertices.slice();
  for (let i = 0; i < vertices.length; i += 3) {
    const X = vertices[i] - center[0], Y = vertices[i + 1] - center[1], n = X * E[0] + Y * E[1], z = vertices[i + 2] - shape.floor;
    if (n > 14 && n < 14.8 && z > 17 && z < 17.6) vertices[i + 2] += front.eave - 17.3;
  }
  return { ...shape, vertices };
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

// Shingles over a convex part of the wall, laid in courses.
function shingles(f, pen, path, z = 0.05, color = shingle) {
  pen.form(path, z, color);
  if (!near(f)) return;
  const ys = path.map((q) => q[1]);
  for (let y = Math.min(...ys) + 0.55; y < Math.max(...ys) - 0.1; y += 0.62) {
    const xs = [];
    for (const [i, a] of path.entries()) { const b = path[(i + 1) % path.length]; if ((a[1] - y) * (b[1] - y) < 0) xs.push(a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1])); }
    if (xs.length === 2 && Math.abs(xs[1] - xs[0]) > 0.2) panel(pen, (xs[0] + xs[1]) / 2, y, z + 0.015, Math.abs(xs[1] - xs[0]), 0.07, course);
  }
}
// A row of sashes in one red frame.
function row(f, pen, x, y, w, h, n, { z = 0.1, transom = 0, split = true } = {}) {
  pen.box(x, y - 0.25, z, w + 0.7, h + 0.5, 0.18, trim);
  const pitch = w / n, g = pitch - 0.3;
  for (let i = 0; i < n; i++) {
    const c = x - w / 2 + pitch * (i + 0.5);
    panel(pen, c, y, z + 0.11, g, h, sashColor);
    if (!near(f)) { panel(pen, c, y + 0.15, z + 0.13, g - 0.3, h - 0.3, glass); continue; }
    pen.glass(c, y + 0.15, z + 0.13, g - 0.3, h - 0.3);
    if (transom) panel(pen, c, y + h - transom, z + 0.17, g, 0.3, trim);
    else if (split) panel(pen, c, y + h / 2 - 0.08, z + 0.17, g, 0.16, sashColor);
    if (f.mobile) continue;
    const base = transom ? y + h - transom + 0.3 : split ? y + h / 2 : y;
    panel(pen, c, base, z + 0.16, 0.07, y + h - base, sashColor);
    panel(pen, c, (base + y + h) / 2, z + 0.16, g, 0.07, sashColor);
  }
}
function belt(f, pen, l = 0, r = pen.w, y = BELT) {
  const x = (l + r) / 2, w = r - l;
  pen.box(x, y - 0.1, 0.15, w, 0.45, 0.5, trim);
  if (!near(f)) return;
  for (let k = 0, n = Math.round(w / 0.7); k < n; k++) pen.box(l + (w * (k + 0.5)) / n, y - 0.6, 0.1, 0.33, 0.5, 0.36, brick);
}
// A board under the eave and the dark gutter in front of it.
function eave(pen, y, l = -0.4, r = pen.w + 0.4) {
  pen.box((l + r) / 2, y - 0.6, 0.15, r - l, 0.55, 0.4, trim);
  pen.box((l + r) / 2, y - 0.15, 0.55, r - l, 0.35, 1.1, trimDark);
}
const rakes = (pen, path) => { for (let i = 1; i < path.length; i++) rail(pen, path[i - 1][0], path[i - 1][1] - 0.25, path[i][0], path[i][1] - 0.25, 0.1, 0.8, 0.6, trim); };

function left(f, p) {
  const pen = wall(f, p, [front.from, front.n], [bay.from, front.n]), at = (s) => s - front.from;
  shingles(f, pen, [[0, BELT], [pen.w, BELT], [pen.w, 19.9], [at(-21), 19.9], [at(-29.7), 12.2]]);
  belt(f, pen);
  rakes(pen, [[-0.9, 11.4], [at(-21), 19.9]]);
  eave(pen, front.eave, at(-21.2), pen.w);
  if (!far(f)) pen.box(at(-18), 15.2, 0.12, 14, 0.3, 0.25, trim);
  row(f, pen, at(-19.3), 15.6, 4.5, 3.5, 2, { split: false });
  row(f, pen, at(-12.4), 15.6, 1.7, 3.5, 1, { split: false });
  // Side porch, shown as two shaded arches under a paneled frieze.
  const x = at(-24.6), w = 9.6;
  pen.box(x, 0.5, 0.05, w, 10.8, 0.2, trim);
  for (const d of [-1, 1]) {
    arched(pen, x + d * 2.4, 6.9, 0.17, 1.95, 1.7, 1.2, shadow);
    if (!far(f)) archTrim(pen, x + d * 2.4, 6.9, 0.24, 1.95, 1.7, 0.3, trimDark);
    if (near(f)) { pen.box(x + d * 2.4, 3.1, 0.25, 3.9, 0.25, 0.2, trim); for (let k = -3; k < 4; k++) pen.box(x + d * 2.4 + k * 0.55, 1.2, 0.22, 0.2, 1.9, 0.12, trim); for (let k = -4; k < 5; k++) panel(pen, x + d * 2.4 + k * 0.42, 9.3, 0.18, 0.12, 1.2, trimDark); }
  }
}

// Second-floor bay with leaded windows above the porch roof.
function oriel(f, p) {
  const pen = wall(f, p, [bay.from, bay.n], [bay.to, bay.n]), x = -3.85 - bay.from;
  shingles(f, pen, [[14.2, 12.8], [pen.w, 12.8], [pen.w, 19.8], [14.2, 19.8]]);
  pen.box(x, 13.7, 0.08, 14.3, 6.1, 0.25, trim);
  row(f, pen, x, 15.5, 12.8, 3.6, 5, { z: 0.24, split: false });
  if (near(f)) {
    for (let k = 0; k < 5; k++) { const c = x - 5.12 + k * 2.56; panel(pen, c, 14.1, 0.23, 2.1, 0.8, trimDark); for (const d of [-0.4, 0, 0.4]) panel(pen, c + d, 15.7, 0.42, 0.05, 3.2, 0x7d8587); }
  }
  pen.box(x, 19.6, 0.35, 14.9, 0.35, 0.9, 0x9ba1a3);
  eave(pen, 20, 14.2, pen.w);
  shingles(f, wall(f, p, [bay.from, front.n], [bay.from, bay.n]), [[0, 13.8], [2.3, 12.7], [2.3, 19.8], [0, 19.8]]);
}

// Half-timbered gable in the main roof.
function gable(f, p) {
  const pen = wall(f, p, [-17.7, 9.75], [-0.4, 10.2]), x = 7.55;
  shingles(f, pen, [[0.4, 22.3], [pen.w - 0.4, 22], [x, 29.1]], 0.06);
  row(f, pen, x, 23.3, 7.3, 2, 3, { split: false });
  pen.form([[x - 3.9, 25.6], [x + 3.9, 25.6], [x, 29.1]], 0.12, trimDark);
  if (!far(f)) {
    pen.box(x, 25.45, 0.16, 8, 0.35, 0.25, trim);
    pen.box(x, 25.7, 0.2, 0.35, 3, 0.2, trim);
    for (const d of [-1, 1]) for (const [a, b, A, B] of [[0, 25.9, 1.75, 27.4], [0, 27, 1, 27.9], [1.6, 25.7, 2.7, 26.6]]) stroke(pen, x + d * a, b, x + d * A, B, 0.2, 0.28, trim);
  }
  rakes(pen, [[-0.5, 22.2], [x, 29.5], [pen.w + 0.5, 21.6]]);
}

function tower(f, p) {
  // The wall between the turret and the bay, above the porch roof.
  shingles(f, wall(f, p, [6.7, bay.n], turret[0]), [[0, 12.6], [7.8, 8.9], [7.8, 21.8], [0, 21.8]]);
  for (let i = 1; i < turret.length; i++) {
    const pen = wall(f, p, turret[i - 1], turret[i]), x = pen.w / 2;
    eave(pen, 21.9, -0.6, pen.w + 0.6);
    if (i !== 2) { shingles(f, pen, [[0, BELT], [pen.w, BELT], [pen.w, 21.8], [0, 21.8]]); belt(f, pen); continue; }
    // Upper and lower windows in one projecting red frame.
    pen.box(x, BELT - 0.3, 0.3, pen.w + 0.3, 10.3, 0.8, trim);
    pen.box(x, BELT - 0.5, 0.5, pen.w + 0.7, 0.4, 1.2, trimDark);
    row(f, pen, x, 15.2, 9.4, 6, 4, { z: 0.72, transom: 2.7 });
    pen.box(x, 2.6, 0.15, pen.w + 0.1, 8.6, 0.45, trim);
    pen.box(x, 3, 0.35, pen.w + 0.3, 0.3, 0.7, trimDark);
    row(f, pen, x, 3.6, 9.2, 4.9, 4, { z: 0.4 });
    if (!near(f)) continue;
    for (let k = 0; k < 8; k++) { const c = x - 4.2 + k * 1.2; panel(pen, c, 12.6, 0.72, 0.85, 2, trimDark); arched(pen, c, 14, 0.74, 0.3, 0.3, 12.8, shingle); }
    for (let k = 0; k < 5; k++) panel(pen, x - 4 + k * 2, 9, 0.39, 1.6, 1.7, trimDark);
    // Pierced panel at the base.
    pen.box(x, 0.4, 0.1, pen.w - 0.4, 2, 0.25, trim);
    for (let k = 0; k < 10; k++) for (const d of [-1, 1]) stroke(pen, x - 4.5 + k - 0.4 * d, 0.6, x - 4.5 + k + 0.4 * d, 2.2, 0.24, 0.16, trimDark);
  }
}

function entrance(f, p) {
  const { from, to, n, eave: top, floor } = porch, pen = wall(f, p, [from, n], [to, n]), d = n - front.n, at = (s) => s - from, x = pen.w / 2;
  // Floor, ceiling and the walls inside.
  pen.box(x, floor - 0.3, -d / 2, pen.w, 0.3, d, floorColor);
  pen.box(x, top - 0.1, -d / 2, pen.w, 0.2, d, trimDark);
  pen.box(x, floor, -d - 0.1, pen.w, 7.5, 0.3, brick);
  pen.box(pen.w - 0.1, floor, -d / 2, 0.3, 7, d, brick);
  const back = offset(pen, 0, 0, -d + 0.08);
  panel(back, at(-0.6), floor, 0.04, 6.4, 6.7, sashColor);
  panel(back, at(-0.6), floor, 0.08, 3.3, 6.5, door);
  row(f, back, at(-10.8), 3.7, 2.6, 4, 1, { z: 0.08 });
  if (near(f)) {
    for (const k of [-1, 1]) { back.glass(at(-0.6) + k * 2.4, floor + 2.6, 0.1, 1, 3.6); panel(back, at(-10.8) + k * 2.2, 3.6, 0.1, 1.3, 4.2, sashColor); for (const [y, h] of [[1.9, 2], [4.4, 2.8]]) panel(back, at(-0.6) + k * 0.8, y, 0.11, 1.1, h, sashColor); }
    panel(back, at(-0.6), floor + 0.05, 0.12, 3, 0.5, brass);
    panel(back, at(-0.6) - 1.3, 4, 0.13, 0.15, 0.8, brass);
  }
  // Turned posts carry round arches cut from boards.
  pen.box(x, top - 0.55, 0, pen.w + 0.6, 0.5, 0.5, trim);
  pen.box(x, top - 0.15, 0.55, pen.w + 1.2, 0.3, 0.35, sashColor);
  const spans = (q, list, z, gap) => {
    for (const c of list) {
      q.box(c, floor, z, 0.42, top - floor - 0.5, 0.42, trim);
      if (!far(f)) for (const y of [floor + 1.9, 5.8]) q.box(c, y, z, 0.62, 0.22, 0.62, trimDark);
    }
    for (let i = 1; i < list.length; i++) {
      const [a, b] = [list[i - 1], list[i]], c = (a + b) / 2, r = (b - a) / 2 - 0.2, rise = Math.min(1.7, r);
      for (const k of [-1, 1]) {
        const spandrel = [[c + k * r, top - 0.5], [c + k * r, top - 0.65 - rise]];
        for (let j = 1; j <= 5; j++) { const t = (j * Math.PI) / 10; spandrel.push([c + k * r * Math.cos(t), top - 0.65 - rise + rise * Math.sin(t)]); }
        q.form(k > 0 ? spandrel.reverse() : spandrel, z + 0.12, trim);
        q.form(k > 0 ? spandrel.slice().reverse() : spandrel.slice().reverse(), z - 0.12, trim);
      }
      if (i === gap) continue;
      q.box(c, 3.2, z, 2 * r, 0.25, 0.4, trim);
      q.box(c, floor + 0.2, z, 2 * r, 0.2, 0.3, trim);
      if (near(f)) for (let k = 0, m = Math.round((2 * r) / 0.8); k < m; k++) q.box(c - r + (2 * r * (k + 0.5)) / m, floor + 0.4, z, 0.5, 1.4, 0.14, trimDark);
    }
  };
  spans(pen, posts.map(at), -0.3, 3);
  spans(wall(f, p, [from, front.n], [from, n]), [0.4, 5.4, d - 0.3], -0.3, 0);
  pen.box(x, -2, 0.05, pen.w, 3, 0.25, brickDark);
  // Brick steps down to the walk.
  for (let k = 0; k < 3; k++) pen.box(at(-0.75), -1.6, 0.5 + k, 6, 2.4 - k * 0.75, 1, step);
}

// Walls that the photograph does not show.
function rest(f, p) {
  const plain = (from, to, path, items, low = BELT) => {
    const pen = wall(f, p, from, to);
    if (path) { shingles(f, pen, path); belt(f, pen, 0, pen.w, low); }
    for (const [x, y, w, h, n] of items) row(f, pen, x, y, w, h, n);
    return pen;
  };
  // North end: the side porch and the gable above it.
  let pen = plain([-30, -21.3], [-30, 12.1], null, [[5, 3.4, 3, 5, 1], [13, 3.4, 5.6, 5, 2], [24, 3.4, 3, 5, 1]]);
  shingles(f, pen, [[7.3, 12.1], [27.5, 12.1], [27.5, 23.5], [17.2, 33.7], [7.3, 23.5]]);
  belt(f, pen);
  rakes(pen, [[6.7, 22.9], [17.2, 34.1], [28.1, 22.9]]);
  row(f, pen, 17.4, 14.8, 5.6, 4.6, 2);
  row(f, pen, 17.4, 24.4, 4.2, 3.6, 2);
  // The set-back wing on the left has boards with a scalloped edge.
  pen = wall(f, p, [-30, 6.3], [-17, 6.5]);
  shingles(f, pen, [[0, 12], [pen.w, 12], [pen.w, 23.4], [0, 23.4]]);
  panel(pen, pen.w / 2, 19.4, 0.09, pen.w, 4, trim);
  if (near(f)) for (let k = 0; k < 14; k++) { panel(pen, (pen.w * (k + 0.5)) / 14, 19.1, 0.1, 0.6, 0.35, trim); panel(pen, (pen.w * k) / 14 + 0.05, 19.4, 0.11, 0.07, 3.9, trimDark); }
  eave(pen, 23.6);
  // South end, facing the side yard.
  pen = plain([26.5, 21.6], [26.5, -16.6], [[0, BELT], [38.2, BELT], [38.2, 21.8], [25.1, 37.7], [11.3, 21.8], [0, 21.8]], [[8, 3.4, 3, 5, 1], [19, 3.4, 5.8, 5, 2], [31, 3.4, 3, 5, 1], [19, 14.4, 5.8, 4.8, 2], [31, 14.4, 3, 4.8, 1], [25.1, 25, 5.8, 4, 2]]);
  rakes(pen, [[10.6, 21], [25.1, 38.1], [38.9, 21]]);
  // Back.
  plain([26.5, -16.6], [9.8, -16.6], [[0, BELT], [16.7, BELT], [16.7, 21.8], [0, 21.8]], [[4.5, 3.4, 3, 5, 1], [11.5, 3.4, 3, 5, 1], [4.5, 14.4, 3, 4.8, 1], [11.5, 14.4, 3, 4.8, 1]]);
  pen = plain([9.8, -21.2], [-30, -21.3], [[0, 12.1], [39.8, 12.1], [16.3, 32.3]], [[6, 3.4, 3, 5, 1], [16, 3.4, 5.6, 5, 2], [27, 3.4, 3, 5, 1], [35, 3.4, 3, 5, 1], [16.5, 14.6, 5.8, 4.6, 2], [16.5, 23.2, 2.8, 3.6, 1]]);
  rakes(pen, [[-0.6, 11.6], [16.3, 32.8], [40.6, 11.6]]);
}

export function drawDodge(f, p) {
  if (f.row !== 9551) return false;
  // Open the solid porch between its floor and eave.
  const x = f.X + (f.w * f.u) / 2 - center[0], y = f.Y + (f.w * f.v) / 2 - center[1], s = x * S[0] + y * S[1], n = x * E[0] + y * E[1];
  if ((Math.abs(s + 3.75) < 0.8 && Math.abs(n - 23.2) < 0.5) || (Math.abs(s + 14.2) < 0.5 && Math.abs(n - 17.6) < 0.8))
    f.recess = arcade(f, 30, [[-Infinity, Infinity, null, porch.eave, porch.floor]]);
  if (!f.front) return true;
  for (const part of [left, oriel, gable, tower, entrance]) part(f, p);
  if (!far(f)) rest(f, p);
  return true;
}
