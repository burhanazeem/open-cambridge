// The Margaret Fuller House of 1807 on Cherry Street. The house and its lean-to
// stay on the City survey, which agrees with the 2021 lidar. The City model
// fills the front porch; the near display opens it.
import { offset, panel, stroke } from "./neighborhood-harvard-joinery.mjs";

const yellow = 0xcbab72, white = 0xe9e7de, shade = 0xc9c7bd, sashColor = 0x24272a, glass = 0x46545d, brick = 0x7c2e2a, gutter = 0x8d9695, roof = 0x7f807d, door = 0x3d4246, deck = 0x9a958a, wood = 0xb59b72;

// Survey feet from the middle: s runs north along the front, n runs out to Cherry Street.
const center = [3962, -4856], turn = (15.8 * Math.PI) / 180, S = [Math.sin(turn), Math.cos(turn)], E = [S[1], -S[0]];
const world = (s, n) => [center[0] + s * S[0] + n * E[0], center[1] + s * S[1] + n * E[1]];
export const house = { from: -21.5, to: 21.2, front: 10.8, back: -11.9, eave: 30.3 };
export const lean = { from: -20.4, to: 20.3, back: -22.7, high: 26.9, low: 22.3 };
export const porch = { from: -3.2, to: 4, n: 14.9, top: 16.5, floor: 5 };

export const fuller = {
  17482: {
    id: "618-7", name: "Margaret Fuller House", kind: "wood", tone: yellow, floors: 3, use: "office", bearing: 105.8, frontWidth: 18.3,
    sourceDate: "2010-04-14", sourcePeak: 35.922, sourceHeight: 40.6, displayShape: open,
    blank: true, entry: false, upper: true, section: true, screenFinish: true, minH: 1.2, minW: 1, roof,
    shapeNote: "The City model fills the front porch. The illustration opens it and draws its columns and steps.",
    exteriorSource: {
      label: "Wikimedia Commons · Midnightdreary, July 2008",
      url: "https://commons.wikimedia.org/wiki/File:MargaretFullerHouseJuly2008.jpg",
    },
    exteriorNote: "Photographs guide the Cherry Street front and the Eaton Street side. The back, the north side and the low later wing are estimated or left plain.",
  },
};

// Fold the solid porch back into the wall. Leave any other survey as it was.
function open(shape) {
  if (shape.vertices.length !== 273 || shape.index.length !== 489) return shape;
  const vertices = shape.vertices.slice();
  for (let i = 0; i < vertices.length; i += 3) {
    const X = vertices[i] - center[0], Y = vertices[i + 1] - center[1], s = X * S[0] + Y * S[1], n = X * E[0] + Y * E[1];
    if (n > 14 && n < 15.5 && s > -4 && s < 5) [vertices[i], vertices[i + 1]] = world(s, house.front);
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

// Sill and height of the windows on each floor.
export const floors = [[8.1, 5.5], [17.5, 5.2], [25.8, 3]];
function sash(f, pen, x, [y, h], w = 2.7) {
  if (far(f)) return panel(pen, x, y, 0.08, w + 0.4, h + 0.3, sashColor);
  pen.box(x, y - 0.2, 0.04, w + 0.8, h + 0.6, 0.2, white);
  pen.box(x, y - 0.35, 0.12, w + 1, 0.25, 0.4, white);
  panel(pen, x, y, 0.16, w, h, sashColor);
  if (!near(f)) return panel(pen, x, y + 0.2, 0.18, w - 0.4, h - 0.4, glass);
  pen.glass(x, y + 0.2, 0.18, w - 0.4, h - 0.4);
  panel(pen, x, y + h / 2 - 0.12, 0.24, w, 0.24, sashColor);
  if (f.mobile) return;
  for (const k of [-1, 1]) panel(pen, x + (k * w) / 6, y, 0.22, 0.08, h, sashColor);
  for (const k of [0.25, 0.75]) panel(pen, x, y + h * k, 0.22, w, 0.08, sashColor);
}

// Brick basement, water table and corner boards.
function dress(f, pen, top, l = 0, r = pen.w) {
  const x = (l + r) / 2, w = r - l;
  pen.box(x, -2, 0.02, w, 6.9, 0.22, brick);
  pen.box(x, 4.9, 0.1, w + 0.2, 0.6, 0.4, white);
  for (const k of [l + 0.4, r - 0.4]) pen.box(k, 5.5, 0.06, 0.8, top - 5.5, 0.22, white);
}
function eaves(pen, y, l = -1.4, r = pen.w + 1.4) {
  const x = (l + r) / 2, w = r - l;
  pen.box(pen.w / 2, y - 1.3, 0.08, pen.w, 1.1, 0.26, white);
  pen.box(x, y - 0.2, 0.7, w, 0.3, 1.4, white);
  pen.box(x, y - 0.05, 1.42, w, 0.42, 0.35, gutter);
}
function vent(f, pen, x) {
  if (far(f)) return;
  panel(pen, x, 0.7, 0.16, 2.5, 3.4, 0x5b2422);
  panel(pen, x, 0.95, 0.19, 2, 2.9, 0x35201f);
}

function front(f, p) {
  const { from, to, front: n } = house, pen = wall(f, p, [from, n], [to, n]), x = 0.4 - from;
  dress(f, pen, house.eave);
  eaves(pen, house.eave);
  for (const [i, c] of [5.1, 12.4, 21.35, 30.3, 37.6].entries()) for (const [k, at] of floors.entries()) if (k || i !== 2) sash(f, pen, c, at);
  for (const c of [5.1, 12.4, 30.3, 37.6]) vent(f, pen, c);
  if (!far(f)) for (const c of [0.95, pen.w - 0.95]) pen.box(c, 0, 0.3, 0.32, house.eave - 0.3, 0.32, gutter);
  porchFront(f, offset(pen, x, 0, 0));
}

function porchFront(f, pen) {
  const w = 8, d = 4.6, { floor, top } = porch, under = top - 2.4;
  pen.box(0, -2, d / 2, w - 0.8, floor + 1.7, d - 0.5, brick);
  pen.box(0, floor - 0.3, d / 2, w, 0.3, d, deck);
  // Flat roof with a plain frieze and a molded edge.
  pen.box(0, under, d / 2, w - 0.6, 1.5, d - 0.3, white);
  pen.box(0, under + 1.5, d / 2 + 0.15, w + 0.3, 0.35, d + 0.3, white);
  pen.box(0, under + 1.85, d / 2 + 0.35, w + 1.1, 0.4, d + 0.7, white);
  pen.box(0, under + 2.25, d / 2 + 0.3, w + 0.9, 0.15, d + 0.6, gutter);
  // Dark door in a white frame.
  panel(pen, 0, floor, 0.08, 4.4, 8.4, white);
  panel(pen, 0, floor + 0.1, 0.12, 3.3, 7.3, door);
  const c = w / 2 - 0.9, post = (x, z) => {
    if (far(f)) return pen.box(x, floor, z, 0.8, under - floor, 0.8, white);
    pen.column(x, floor + 0.35, z, 0.82, under - floor - 0.75, white);
    pen.box(x, floor, z, 1.15, 0.35, 1.15, white);
    pen.box(x, under - 0.4, z, 1.1, 0.4, 1.1, white);
  };
  for (const k of [-1, 1]) { post(k * c, d - 0.8); if (!far(f)) pen.box(k * c, floor, 0.15, 0.8, under - floor, 0.3, white); }
  if (far(f)) return;
  if (near(f)) {
    for (const k of [-0.75, 0.75]) for (const [y, h] of [[0.7, 2.4], [3.6, 3.2]]) panel(pen, k, floor + y, 0.14, 1.1, h, 0x2f3438);
    pen.box(1.3, floor + 3.2, 0.25, 0.18, 0.35, 0.2, shade);
    for (let k = 0, m = 12; k < m; k++) pen.box(w * ((k + 0.5) / m - 0.5), under + 1.3, d - 0.05, 0.3, 0.28, 0.25, white);
  }
  // Wooden steps toward the street, with plain rails.
  const n = 8, rise = floor / n, tread = 0.95;
  for (let k = 1; k < n; k++) pen.box(0, -0.9, d + tread * (k - 0.5), 5, floor - k * rise + 0.9, tread, wood);
  const run = tread * (n - 1);
  for (const x of [-2.6, 2.6]) {
    pen.box(x, floor, d - 0.2, 0.3, 3, 0.3, wood);
    pen.box(x, -0.6, d + run, 0.3, 4, 0.3, wood);
    const rail = offset(pen, x, 0, d, -Math.PI / 2);
    stroke(rail, 0, floor + 2.9, run, 3.4, 0.05, 0.32, wood);
    stroke(rail, run, 3.4, 0, floor + 2.9, -0.05, 0.32, wood);
    if (near(f)) for (let k = 1; k < 14; k++) pen.box(x, floor - (k / 14) * (floor - 0.5) + 0.2, d + (run * k) / 14, 0.12, 2.6, 0.12, wood);
  }
  for (const k of near(f) ? [-1, 1] : []) pen.box(k * c, floor + 2.7, d / 2, 0.2, 0.25, d - 1.2, wood);
}

// The Eaton Street end takes in the lean-to behind the house.
function ends(f, p) {
  for (const south of [true, false]) {
    const s = south ? house.from : house.to, t = south ? lean.from : lean.to;
    const pen = south ? wall(f, p, [s, house.back], [s, house.front]) : wall(f, p, [s, house.front], [s, house.back]);
    const back = south ? wall(f, p, [t, lean.back], [t, house.back]) : wall(f, p, [t, house.back], [t, lean.back]);
    const at = (x) => (south ? pen.w - x : x);
    if (south) { dress(f, pen, house.eave); dress(f, back, lean.low); for (const x of [6.9, 13.5]) vent(f, pen, at(x)); }
    eaves(pen, house.eave);
    for (const x of [6.9, 13.5]) for (const w of floors) sash(f, pen, at(x), w);
    const x = south ? back.w - 5 : 5;
    sash(f, back, x, floors[0]);
    sash(f, back, x, [17.2, 4.9]);
    // White board and gutter along the sloping roof edge.
    const [l, r] = south ? [lean.low, lean.high] : [lean.high, lean.low];
    stroke(back, 0, l - 0.3, back.w, r - 0.3, 0.2, 0.7, white);
    stroke(back, 0, l + 0.05, back.w, r + 0.05, 0.24, 0.25, gutter);
  }
}

function rear(f, p) {
  const pen = wall(f, p, [lean.to, lean.back], [lean.from, lean.back]);
  eaves(pen, lean.low, -0.4, pen.w + 0.4);
  if (far(f)) return;
  for (const x of [5, 13, 21, 29, 36.5]) { sash(f, pen, x, [17, 4]); if (x > 24 || x < 8) sash(f, pen, x, floors[0]); }
  const upper = wall(f, p, [house.to, house.back], [house.from, house.back]);
  eaves(upper, house.eave);
}

export function drawFuller(f, p) {
  if (f.row !== 17482) return false;
  if (!f.front) return true;
  front(f, p);
  ends(f, p);
  rear(f, p);
  // Brick over the City's own chimney.
  const pen = wall(f, p, [0, 0], [1, 0]);
  pen.box(15, 30.6, -7.2, 4.4, 5.45, 4.2, 0x7d4a3c);
  pen.box(15, 35.7, -7.2, 4.8, 0.45, 4.6, 0x6b3f34);
  return true;
}
