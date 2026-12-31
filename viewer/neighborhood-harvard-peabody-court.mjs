// Peabody Court, brick apartments of 1922 at 41-43 Linnaean Street. Walls, bays
// and chimneys stay on the City model. walk/NEIGHBORHOOD-HARVARD.md has the notes.
import { offset, panel } from "./neighborhood-harvard-joinery.mjs";

const brick = 0x74443a, light = 0x86523f, dark = 0x55302a, cream = 0xb8a88c, creamDark = 0x9f9079, white = 0xd6d4cc, glass = 0x47535b, oak = 0x5b3a27, roof = 0x5a5f63;

// Survey feet from the middle: s runs along Linnaean Street toward Avon Hill Street, n runs out to Linnaean Street.
const center = [-3306, 2062], turn = (64 * Math.PI) / 180, S = [Math.sin(turn), Math.cos(turn)], E = [S[1], -S[0]];
const world = (s, n) => [center[0] + s * S[0] + n * E[0], center[1] + s * S[1] + n * E[1]];
// Corners of the City model, clockwise from the back of the east wing.
// prettier-ignore
export const outline = [
  [69.4, -95], [69.2, -81.9], [77.2, -81.1], [77.1, -64.1], [67.8, -64.7], [67.3, -40.1], [65.9, -40.1], [65.6, -28.8], [68.5, -28.8], [68.8, -32.5],
  [83.3, -32.3], [83.4, -29.7], [86, -27], [85.8, -17.4], [82.4, -14.5], [82.3, -4.5], [69.5, -4.5], [69.5, 9.9], [82.2, 10.3], [82.1, 21.4],
  [84.7, 23.6], [84.1, 33.5], [80.6, 36.4], [80.7, 39.3], [66.1, 38.2], [66.1, 33.2], [63, 33.4], [62.9, 45.4], [65.1, 45.6], [64, 70],
  [72.6, 70.1], [72.1, 87], [63.2, 86.7], [63.2, 100.3], [24.2, 99.5], [25.1, 85.3], [16.5, 85.1], [16.7, 68.2], [25.5, 68.4], [25.8, 44.8],
  [28.3, 44.9], [28.9, 24.8], [21.6, 24.7], [21.6, 32.7], [14, 32.9], [13.9, 37.9], [9.8, 41.1], [2.8, 41.1], [-0.5, 37.2], [-2.1, 37.2],
  [-5.1, 40.4], [-12.5, 40.8], [-15.9, 36.7], [-16.4, 32.5], [-23.3, 32.5], [-23.7, 23.6], [-30.3, 23.7], [-30.4, 43.7], [-28.4, 43.9], [-28.2, 67.6],
  [-20, 67.5], [-20, 84], [-28.4, 84.3], [-28, 97.7], [-66.5, 98.3], [-66.6, 84.3], [-75.3, 84.6], [-75.3, 67.8], [-66.6, 67.6], [-66.7, 43.5],
  [-64.9, 43.3], [-65.2, 31.8], [-67.9, 31.8], [-67.9, 36.6], [-84.3, 36.3], [-84.6, 8.2], [-70.8, 7.9], [-71.1, -6.6], [-84.6, -6.3], [-84.7, -34.7],
  [-68.4, -34.6], [-68.4, -30.4], [-65.7, -30.3], [-65.6, -41.8], [-67.6, -41.8], [-67.3, -66.3], [-76.3, -66.1], [-76.5, -83.2], [-67.3, -83.5], [-67.4, -96.8],
  [-28.8, -97], [-28.6, -83.5], [-20.5, -83.4], [-20.1, -67.1], [-28.9, -66.9], [-28.6, -42.6], [-30.5, -42.5], [-30.2, -30.8], [-22.6, -30.6], [-22.4, -7.6],
  [-36, -7.5], [-35.6, 0], [-14.3, -0.1], [-14, 4.3], [12.2, 4.3], [12.2, 0.1], [35.3, 0.5], [35.2, -6.4], [22.6, -6.7], [22.4, -30.2],
  [30.1, -30.1], [30.4, -41.7], [28.8, -41.7], [29.6, -66.1], [21.1, -66.6], [22, -83.1], [30.2, -82.7], [30.9, -96],
];
export const top = 47.8;
export const floors = [[6.7, 6.1], [17.9, 5.8], [27.7, 6], [36.8, 5.8]];
const BELT = 15.1, CORNICE = 44.1;
const doors = new Set(["65.9,-40.1", "63,33.4", "-64.9,43.3", "-65.7,-30.3"]);

// Each wall reads from left to right as seen from outside. `quoins` marks its outer corners.
export const walls = outline.map((right, i) => {
  const N = outline.length, left = outline[(i + 1) % N], before = outline[(i + N - 1) % N], after = outline[(i + 2) % N];
  const cross = (a, b, c) => (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
  const w = Math.hypot(left[0] - right[0], left[1] - right[1]), slant = Math.min(Math.abs(left[0] - right[0]), Math.abs(left[1] - right[1])) > 1.6;
  const street = left[1] > 97 && right[1] > 97, count = slant ? +(w > 3.9) : w < 7 ? 0 : w < 13 ? 1 : w < 21 ? 2 : w < 30 ? 3 : 4;
  return { left, right, w, slant, street, count, door: doors.has(right.join()), quoins: [cross(right, left, after) > 0, cross(before, right, left) > 0] };
});

export const peabodyCourt = {
  10886: {
    id: "175-9", name: "Peabody Court", kind: "brick", tone: brick, floors: 5, use: "residential", bearing: 154, frontWidth: 38.6,
    sourceDate: "2010-04-14", sourcePeak: 55.727, sourceHeight: 53.7, replacesPilot: true,
    blank: true, entry: false, upper: true, section: true, screenFinish: true, minH: 1.2, minW: 1, roof,
    exteriorSource: {
      label: "Wikimedia Commons · Daderot, 14 February 2010",
      url: "https://commons.wikimedia.org/wiki/File:Peabody_Court_Apartments,_41-43_Linnaean_Street,_Cambridge,_MA_-_IMG_4541.JPG",
    },
    exteriorNote: "One photograph guides the Linnaean Street ends and the driveway side. The Avon Hill Street side, courts, back and doors are estimated.",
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

// A white sash, or three in one frame, under a flat arch with cream stones.
function sash(f, pen, x, y, h, w, stones) {
  const triple = w > 5;
  panel(pen, x, y, 0.12, w, h, far(f) ? glass : white);
  if (far(f)) return;
  pen.box(x, y - 0.35, 0.08, w + 0.5, 0.35, 0.4, cream);
  for (const [c, g] of triple ? [[0, 3], [-w / 2 + 0.75, 0.95], [w / 2 - 0.75, 0.95]] : [[0, w - 0.45]]) {
    if (!near(f)) { panel(pen, x + c, y + 0.25, 0.15, g, h - 0.5, glass); continue; }
    pen.glass(x + c, y + 0.25, 0.15, g, h - 0.5);
    panel(pen, x + c, y + h / 2 - 0.1, 0.21, g, 0.2, white);
    if (g > 1.5) { panel(pen, x + c, y + h / 2, 0.19, 0.07, h / 2 - 0.25, white); panel(pen, x + c, y + h * 0.73, 0.19, g, 0.07, white); }
  }
  if (!stones) return;
  pen.form([[x - w / 2, y + h], [x + w / 2, y + h], [x + w / 2 + 0.4, y + h + 0.95], [x - w / 2 - 0.4, y + h + 0.95]], 0.05, light);
  if (stones < 2) return;
  pen.form([[x - 0.28, y + h], [x + 0.28, y + h], [x + 0.4, y + h + 1.15], [x - 0.4, y + h + 1.15]], 0.1, cream);
  if (triple) for (const d of [-1, 1]) pen.form([[x + d * (w / 2 - 0.25), y + h], [x + d * (w / 2 + 0.2), y + h], [x + d * (w / 2 + 0.65), y + h + 1.05], [x + d * (w / 2 + 0.1), y + h + 1.05]].sort((a, b) => a[1] - b[1] || (a[1] === y + h ? a[0] - b[0] : b[0] - a[0])), 0.08, cream);
}

function quoins(f, pen, x, side) {
  if (!near(f)) return pen.box(x + side * 0.6, BELT + 0.5, 0.03, 1.2, CORNICE - BELT - 1, 0.2, cream);
  const n = 25, h = (CORNICE - BELT - 1) / n;
  for (let k = 0; k < n; k++) { const w = side ? (k % 2 ? 1.05 : 1.65) : k % 2 ? 1 : 1.6; pen.box(x + (side * w) / 2, BELT + 0.5 + k * h, 0.04, w, h - 0.07, 0.24, k % 3 ? cream : creamDark); }
}

function door(f, pen, x) {
  pen.box(x, -2, 0.7, 6.4, 1.9, 1.6, creamDark);
  pen.box(x, -0.1, 0.12, 5.6, 9, 0.5, cream);
  pen.box(x, 8.9, 0.4, 6.4, 0.6, 1.3, cream);
  panel(pen, x, -0.1, 0.4, 3.9, 8.2, white);
  panel(pen, x, -0.1, 0.44, 3.3, 6.9, oak);
  if (near(f)) { pen.glass(x, 2.6, 0.48, 2.3, 3.8); pen.glass(x, 7.1, 0.48, 3.3, 0.8); }
}

function face(f, p, q) {
  const pen = wall(f, p, q.left, q.right), w = pen.w, x = w / 2, pad = (y, h, z, d, c) => pen.box(x, y, z, w + (q.quoins[0] ? d / 2 : 0) + (q.quoins[1] ? d / 2 : 0), h, d, c);
  pad(BELT, 0.6, 0.15, 0.5, creamDark);
  pad(CORNICE, 0.55, 0.25, 0.75, cream);
  pad(CORNICE + 0.55, 0.45, 0.4, 1.15, white);
  pad(top - 0.15, 0.4, 0, 0.8, white);
  if (!far(f)) {
    pad(CORNICE - 0.7, 0.7, 0.05, 0.3, cream);
    pad(2.4, 1.7, 0.05, 0.3, cream);
    if (w > 3) { if (q.quoins[0]) quoins(f, pen, 0, 1); if (q.quoins[1]) quoins(f, pen, w, -1); }
    // Recessed courses band the first floor.
    if (near(f) && w > 2) for (let k = 0; k < 9; k++) panel(pen, x, 4.9 + k * 1.1, 0.04, w, 0.13, dark);
  }
  const at = q.street ? [[0.18, 7], [0.44, 2.6], [0.56, 2.6], [0.815, 7]] : Array.from({ length: q.count }, (_, i) => [(i + 0.5) / q.count, q.slant ? 1.9 : q.count === 1 && w > 9.4 ? 3.3 : 2.9]);
  if (q.street) for (const t of [0.376, 0.623]) quoins(f, pen, t * w - 0.6, 1);
  for (const [t, W] of at) {
    for (const [i, [y, h]] of floors.entries()) if (i || !q.door) sash(f, pen, t * w, y, h, W, near(f) ? (i === 0 || i === 3 ? 1 : 2) : 0);
    if (!far(f) && !q.door) sash(f, pen, t * w, -0.9, 3.2, Math.min(W, 2.9), 0);
  }
  if (q.door) door(f, pen, x);
}

export function drawPeabodyCourt(f, p) {
  if (f.row !== 10886) return false;
  if (!f.front) return true;
  for (const q of walls) face(f, p, q);
  return true;
}
