// The three Rindge Towers at 400 and 402 Rindge Avenue. One plan serves all
// three. The middle tower is turned end for end from the other two, so its
// stair shaft faces west. See walk/NEIGHBORHOOD-WEST.md.
import { offset, panel } from "./neighborhood-harvard-joinery.mjs";

const brick = 0x8c5a4a, dark = 0x5b3a32, frame = 0xc3c8c8, coping = 0x3b3d3f, iron = 0x4b5054, screen = 0x59636a;

export const roof = 196.2, story = 8.6, rows = 22, topSill = 189.2;
// Window centers in feet along the wall, left to right from outside.
// A true second value marks the wide windows with three sashes.
export const plain = [5.7, 15.1, 26, 39.7, 52, 62, 72.7, 82.2, 92.8, 107.6, 119.7, 130.5, 140, 149.3, 160, 174, 186.7, 195.4]
  .map((x, i) => [199.5 - x, i % 6 === 2 || i % 6 === 3]).reverse();
export const shafted = [
  [5.3], [14.2], [23.3], [35.9, true], [50, true], [62.2], [71.5], [83.7, true],
  [112], [123.7], [134.8, true], [146.1], [157.9, true], [171.6, true], [183.5], [192.6],
].map(([x, wide = false]) => [x, wide]);

// Corners of each tower: the wall with the stair shaft from left to right
// as seen from outside, then the opposite wall the same way.
export const corners = {
  12656: [[-7061.8, 5177.9], [-7039.4, 5376.1], [-7097, 5382.6], [-7119.3, 5184.4]],
  12784: [[-7303.5, 5579.9], [-7325.7, 5381.8], [-7267.9, 5375.3], [-7245.7, 5573.4]],
  12788: [[-7545.7, 5377.7], [-7523.1, 5576.2], [-7580.9, 5582.8], [-7603.6, 5384.3]],
};
const tower = (id, name, bearing, sourcePeak, sourceHeight) => ({
  id, name, kind: "brick", tone: brick, floors: 22, use: "residential", bearing, frontWidth: 92.3,
  entry: false, blank: true, upper: true, section: true, screenFinish: true, minH: 3, minW: 3, roof: 0x7d8385,
  sourceDate: "2010-04-14", sourcePeak, sourceHeight,
});
export const studies = {
  12784: tower("59-21", "Rindge Towers · middle tower, 400 Rindge", 276.4, 217.831, 214.3),
  12656: tower("59-30", "Rindge Towers · east tower, 400 Rindge", 96.4, 214.526, 213.9),
  12788: tower("59-20", "Rindge Towers · west tower, 402 Rindge", 96.5, 210.486, 212.3),
};

const far = (f) => f.dist > (f.mobile ? 170 : 330);
const near = (f) => f.dist < (f.mobile ? 75 : 150);

function spot(f, [X, Y]) {
  const x = X - f.X, y = Y - f.Y;
  return [x * f.u + y * f.v, x * f.v - y * f.u];
}
function wall(f, p, from, to) {
  const [x, z] = spot(f, from), [X, Z] = spot(f, to);
  const pen = offset(p, x, 0, z, Math.atan2(z - Z, X - x));
  pen.w = Math.hypot(X - x, Z - z);
  return pen;
}

function window(f, pen, x, y, wide, detail) {
  const n = wide ? 3 : 2, w = wide ? 7.8 : 5.2, h = 4.6, each = (w - 0.3) / n;
  panel(pen, x, y, 0.08, w, h, frame);
  if (far(f)) return pen.glass(x, y + 0.2, 0.12, w - 0.4, h - 0.4, 0);
  for (let i = 0; i < n; i++) {
    const u = x - w / 2 + 0.15 + each * (i + 0.5);
    pen.glass(u, y + 0.2, 0.12, each - 0.26, h - 0.4, 0);
    // Insect screens darken the lower sashes.
    if (detail) panel(pen, u, y + h / 2 - 0.08, 0.18, each - 0.26, 0.16, frame);
  }
  if (!detail) return;
  pen.box(x, y - 0.26, 0.14, w + 0.3, 0.26, 0.42, dark);
  panel(pen, x, y - 1.05, 0.06, w * 0.55, 0.55, screen);
}

function side(f, pen, windows) {
  const detail = near(f);
  for (let k = 0; k < rows; k++) {
    const y = topSill - story * k;
    // Fine sash lines stop above the tenth floor from the street.
    for (const [x, wide] of windows) window(f, pen, x, y, wide, detail && k > rows - 11);
  }
  parapet(f, pen);
}

function parapet(f, pen, from = 0, to = pen.w) {
  const w = to - from, x = (from + to) / 2;
  pen.box(x, roof - 0.55, 0.12, w, 0.75, 0.3, coping);
  if (far(f)) return;
  // Chain-link fence just inside the roof edge.
  for (const y of [1.9, 3.6]) pen.box(x, roof + y, -0.7, w, 0.12, 0.12, iron);
  const n = Math.max(1, Math.round(w / 10));
  for (let i = 0; i <= n; i++) pen.box(from + (w * i) / n, roof, -0.7, 0.16, 3.7, 0.16, iron);
}

// Brick shafts stand 3.2 feet off each end wall, between two columns of
// small stair windows.
function end(f, pen) {
  parapet(f, pen, 0, 23.4);
  parapet(f, pen, 34.7, pen.w);
  pen.box(29.05, 204.6, 3.3, 11.4, 0.55, 0.3, coping);
  for (let k = 0; k < rows; k++) for (const x of [21.6, 36.5]) {
    const y = roof - 3.6 - story * k;
    panel(pen, x, y - 0.2, 0.08, 2.2, 2.6, coping);
    pen.glass(x, y + 0.55, 0.13, 1.7, 1.5, 0);
    if (!far(f)) pen.box(x, y - 0.3, 0.2, 2.4, 0.25, 0.4, dark);
  }
}

// The narrow light in the stair shaft, one to a floor.
function shaft(f, pen) {
  for (let k = -1; k < rows; k++) {
    const y = topSill - 0.6 - story * k;
    panel(pen, 101.4, y, 0.08, 1.7, 5.2, dark);
    pen.glass(101.4, y + 0.2, 0.13, 1.3, 4.8, 0);
  }
  pen.box(98.9, 212.2, 0.14, 16.4, 0.5, 0.34, coping);
}

// The bowed canopy over the middle tower's east entrance, seen from above in
// the 2025 state aerial. The doors under it are an estimate.
function canopy(f, pen) {
  const x = 95, w = 46, n = 6;
  const u = (t) => x - w / 2 + (w * t) / n, z = (t) => 2 + 6.5 * Math.sin((Math.PI * t) / n);
  for (let i = 0; i < n; i++) {
    pen.form([[u(i), 7.7, 0], [u(i), 7.7, z(i)], [u(i + 1), 7.7, z(i + 1)], [u(i + 1), 7.7, 0]], 0, i % 2 ? 0x8fb4b4 : 0x82a9aa, "plan");
    pen.form([[u(i), 7, z(i)], [u(i + 1), 7, z(i + 1)], [u(i + 1), 7.8, z(i + 1)], [u(i), 7.8, z(i)]], 0, 0x5f8586);
  }
  for (const t of [1, 3, 5]) pen.box(u(t), -1.5, z(t) - 0.4, 0.4, 8.6, 0.4, 0xb9bfc0);
  panel(pen, x, -0.8, 0.08, 16, 7.8, coping);
  for (const d of [-6, -2, 2, 6]) pen.glass(x + d, -0.4, 0.13, 3.6, 7.1, 1);
}

export function rindgeTowers(f, p) {
  const c = corners[f.row];
  if (!c) return false;
  if (!f.front) return true;
  const core = wall(f, p, c[0], c[1]), long = wall(f, p, c[2], c[3]);
  side(f, core, shafted);
  side(f, long, plain);
  shaft(f, core);
  end(f, wall(f, p, c[1], c[2]));
  end(f, wall(f, p, c[3], c[0]));
  if (f.row === 12784) canopy(f, long);
  return true;
}
