// The Thomas Wentworth Higginson House of 1880 at 29 Buckingham Street. Walls,
// dormers, roofs and chimney stay on the City model, which fills the corner
// porch. The drawing opens it. walk/NEIGHBORHOOD-WEST.md lists the estimates.
import { arched, archTrim, disk, offset, panel, rail, stroke } from "./neighborhood-harvard-joinery.mjs";
import { arcade } from "./shopfronts/arcade.mjs";

const gray = 0x9d9688, shadeGray = 0x867f73, cream = 0xcdc4a4, creamDark = 0xb0a788, red = 0x74302d, sashColor = 0x33343a, glass = 0x47545d, brick = 0x743a30, dark = 0x2a2523, roof = 0x62594f, stepColor = 0xb9b194, gold = 0xc2a25a;

// Survey feet from the middle: s runs north along the front, n runs out to Buckingham Street.
const center = [-4890, 985], turn = (20.6 * Math.PI) / 180, S = [Math.sin(turn), Math.cos(turn)], E = [S[1], -S[0]];
const world = (s, n) => [center[0] + s * S[0] + n * E[0], center[1] + s * S[1] + n * E[1]];
export const front = { from: -3.8, to: 16.4, n: 8.9, low: 23.8, ridge: [2.9, 34.5] };
export const left = { from: -11.2, to: -3.8, n: 7.8 };
export const porch = { from: 8.6, floor: 1, head: 9.9, depth: 9.5 };
export const stair = { s: 19, from: -15.2, to: -25.6 };
export const dormers = [[-35.2, -41.7], [-45.8, -51.4]];
const BELT = 11.5, SILL = 0.6;

export const higginson = {
  9814: {
    id: "219-21", name: "Thomas Wentworth Higginson House", kind: "wood", tone: gray, floors: 3, use: "residential", bearing: 110.6, frontWidth: 20.3,
    sourceDate: "2010-04-14", sourcePeak: 41.052, sourceHeight: 38.3,
    blank: true, entry: false, upper: true, section: true, screenFinish: true, minH: 1.2, minW: 1, roof,
    exteriorSource: {
      label: "Wikimedia Commons · Daderot, 31 January 2010",
      url: "https://commons.wikimedia.org/wiki/File:Col._Thomas_Wentworth_Higginson_House_-_29_Buckingham_Street,_Cambridge,_MA_-_IMG_4040.JPG",
    },
    exteriorNote: "Photographs guide the Buckingham Street front, the corner porch and the start of the north side. The rest is estimated.",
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

// A cream casing with a leaded upper sash.
function sash(f, pen, x, y, h, w = 2.3, { z = 0, shelf = false, split = true, bars = sashColor } = {}) {
  if (far(f)) return panel(pen, x, y, z + 0.1, w, h, glass);
  panel(pen, x, y - 0.1, z + 0.08, w + 0.9, h + 0.55, cream);
  pen.box(x, y - 0.35, z + 0.1, w + 1.2, 0.25, 0.35, cream);
  panel(pen, x, y, z + 0.12, w, h, bars);
  if (shelf) {
    pen.box(x, y - 0.75, z + 0.45, w + 2.4, 0.4, 0.95, cream);
    if (near(f)) for (let k = -2; k < 3; k++) pen.box(x + (k * (w + 1.6)) / 4, y - 1.6, z + 0.3, 0.2, 0.9, 0.5, creamDark);
  }
  if (!near(f)) return panel(pen, x, y + 0.18, z + 0.14, w - 0.36, h - 0.36, glass);
  pen.glass(x, y + 0.18, z + 0.14, w - 0.36, h - 0.36);
  if (split) panel(pen, x, y + h / 2 - 0.08, z + 0.2, w, 0.16, bars);
  if (f.mobile) return;
  const low = split ? y + h / 2 : y;
  for (const d of w > 4 ? [-0.36, -0.18, 0, 0.18, 0.36] : [-0.22, 0.22]) panel(pen, x + d * w, low, z + 0.19, 0.06, y + h - low, bars);
  for (const d of [0.3, 0.75]) panel(pen, x, low + (y + h - low) * d, z + 0.19, w, 0.06, bars);
}
// Brick basement, sill board, the belt over the first floor and the eave.
function dress(f, pen, l = 0, r = pen.w, top = front.low) {
  const x = (l + r) / 2, w = r - l;
  pen.box(x, -3, 0.02, w, 3 + SILL, 0.2, brick);
  pen.box(x, SILL, 0.12, w, 0.4, 0.45, cream);
  if (top > 14) pen.box(x, BELT, 0.06, w, 1.1, 0.25, cream);
  if (!far(f) && top > 14) pen.box(x, BELT + 1.05, 0.12, w, 0.25, 0.4, gray);
}
function eave(pen, y, l = -0.8, r = pen.w + 0.8) {
  pen.box((l + r) / 2, y - 0.7, 0.12, r - l, 0.55, 0.3, cream);
  pen.box((l + r) / 2, y - 0.2, 0.6, r - l, 0.35, 1.2, creamDark);
}
function rakes(pen, path, z = 0.2, depth = 1.2) {
  for (let i = 1; i < path.length; i++) rail(pen, path[i - 1][0], path[i - 1][1] - 0.2, path[i][0], path[i][1] - 0.2, z, 0.75, depth, cream);
}

function face(f, p) {
  const pen = wall(f, p, [front.from, front.n], [front.to, front.n]), at = (s) => s - front.from;
  const side = wall(f, p, [left.from, left.n], [left.to, left.n]), by = (s) => s - left.from;
  dress(f, pen, 0, at(porch.from));
  pen.box((at(porch.from) + pen.w) / 2, BELT, 0.06, pen.w - at(porch.from), 1.1, 0.25, cream);
  dress(f, side);
  sash(f, side, by(-9.2), 3.9, 6.4);
  sash(f, side, by(-8.9), 16.2, 5.4, 2.2, { shelf: true });
  sash(f, pen, at(1.15), 3.9, 6.4, 2.7);
  sash(f, pen, at(1.05), 16.2, 5.4, 2.6, { shelf: true });
  // Paneled corner with a low leaded window.
  pen.box(at(11.3), 19.7, 0.05, 10.2, 3.6, 0.25, cream);
  pen.box(at(11.3), 19.35, 0.3, 10.8, 0.35, 0.8, creamDark);
  sash(f, pen, at(11.4), 20.4, 2.4, 5, { z: 0.15, split: false, bars: red });
  if (near(f)) for (const s of [7.4, 15.4]) panel(pen, at(s), 20.4, 0.2, 1.1, 2.4, creamDark);
  // Shingled gable, carried forward on brackets.
  const [r, top] = front.ridge, z = 0.75, x = at(r), l = at(left.from) - 0.4, e = pen.w + 0.4;
  pen.form([[l, 23.6], [e, 23.6], [x, top - 0.1]], z, gray);
  pen.box((l + e) / 2, 23.2, z / 2 + 0.1, e - l, 0.55, z + 0.5, cream);
  rakes(pen, [[l - 0.6, 23], [x, top + 0.35], [e + 0.6, 23]], z / 2, z + 0.7);
  if (near(f)) for (let y = 24.3; y < 33; y += 0.62) { const t = (y - 23.6) / (top - 23.6), a = l + (x - l) * t, b = e + (x - e) * t; panel(pen, (a + b) / 2, y, z + 0.015, b - a, 0.07, shadeGray); }
  for (const s of [0.4, 5.8]) sash(f, pen, at(s), 25.7, 3.7, 2.3, { z });
  if (!far(f)) {
    pen.box(x + 0.2, 25.2, z + 0.25, 9.2, 0.35, 0.6, cream);
    for (const s of [-10.7, -4.4, 6, 15.9]) { pen.box(at(s), 20.6, 0.25, 0.3, 2.7, 0.4, cream); rail(pen, at(s), 21, at(s) + 0.01, 23.2, 0.65, 0.3, 0.5, cream); }
  }
  // Hood and slatted peak.
  pen.box(x, 30, z + 0.5, 10.6, 0.8, 1.5, cream);
  pen.form([[x - 4.2, 30.8], [x + 4.2, 30.8], [x, 34.1]], z + 0.3, creamDark);
  if (!far(f)) {
    pen.form([[x - 2.8, 31.1], [x + 2.8, 31.1], [x, 33.4]], z + 0.34, dark);
    for (let k = 0; k < 5; k++) panel(pen, x, 31.25 + k * 0.42, z + 0.38, 5.2 - k * 1.03, 0.16, cream);
    if (near(f)) for (let k = -4; k < 5; k++) panel(pen, x + k * 0.55, 31.1, z + 0.36, 0.1, 2.2 - Math.abs(k) * 0.48, cream);
  }
}

// The corner porch, open to the street and to the garden.
function entrance(f, p) {
  const { floor, head, depth: d } = porch, s0 = porch.from, s1 = front.to, w = s1 - s0;
  const pen = wall(f, p, [s0, front.n], [s1, front.n]), north = wall(f, p, [s1, front.n], [s1, front.n - d]), x = w / 2;
  pen.box(x, -3, -d / 2 - 0.2, w - 0.4, 3 + floor, d - 0.4, brick);
  pen.box(x, floor - 0.2, -d / 2, w, 0.25, d, stepColor);
  pen.box(x, head, -d / 2, w, 0.2, d, creamDark);
  pen.box(x, floor, -d, w, head - floor, 0.3, gray);
  pen.box(0, floor, -d / 2, 0.3, head - floor, d, gray);
  const back = offset(pen, 0, 0, -d + 0.15);
  panel(back, x + 0.6, floor, 0.05, 4.6, 7.8, cream);
  panel(back, x + 1.2, floor, 0.09, 3, 7.2, dark);
  if (near(f)) { back.glass(x - 1.1, floor + 2.8, 0.1, 0.9, 4); for (const [a, h] of [[0.6, 2.4], [3.6, 3]]) for (const k of [-0.7, 0.7]) panel(back, x + 1.2 + k, floor + a, 0.13, 1, h, sashColor); }
  // Round arches with lattice in the corners.
  const arch = (q, width, r, spring) => {
    const c = width / 2, rise = Math.min(r, head - spring - 0.4);
    for (const k of [-1, 1]) {
      const post = (width - 2 * r) / 2;
      q.box(c + k * (r + post / 2), floor - 0.2, -0.25, post, head - floor + 0.2, 0.5, cream);
      const corner = [[c + k * r, head], [c + k * r, spring]];
      for (let j = 1; j <= 6; j++) corner.push([c + k * r * Math.cos((j * Math.PI) / 12), spring + rise * Math.sin((j * Math.PI) / 12)]);
      corner.push([c, head]);
      q.form(k > 0 ? corner.slice().reverse() : corner, 0.02, dark);
      if (near(f)) for (let j = 0; j < 7; j++) {
        const u = c + k * (r - 0.25 - j * 0.45), t = Math.min(0.999, Math.abs(u - c) / r), low = spring + rise * Math.sqrt(1 - t * t);
        if (head - low > 0.2) panel(q, u, low, 0.04, 0.12, head - low, cream);
        const v = head - 0.25 - j * 0.45, in2 = v < spring + rise ? r * Math.sqrt(Math.max(0, 1 - ((v - spring) / rise) ** 2)) : 0;
        if (v > spring && r - in2 > 0.2) panel(q, c + (k * (r + in2)) / 2, v, 0.05, r - in2, 0.12, cream);
      }
    }
    if (far(f)) return;
    archTrim(q, c, spring, 0.12, r, rise, 0.45, cream);
    q.box(c, spring + rise - 0.1, 0.1, 0.5, 0.9, 0.5, red);
  };
  arch(pen, w, 3.05, 5.8);
  arch(north, d, 4.1, 5.8);
  for (const y of [floor + 0.5, 3.7]) north.box(d / 2, y, -0.2, 8.2, 0.2, 0.3, cream);
  if (!far(f)) for (let k = 0, m = near(f) ? 18 : 9; k < m; k++) north.box(d / 2 - 4 + (8 * (k + 0.5)) / m, floor + 0.6, -0.2, 0.2, 2.6, 0.14, cream);
  // Its own gable, with carved sunbursts.
  const half = w / 2 + 0.7, z = 1;
  pen.box(x, head, z / 2, 2 * half - 0.4, 0.5, z + 0.3, cream);
  pen.form([[x - half, head + 0.4], [x + half, head + 0.4], [x, 14.7]], z, creamDark);
  rakes(pen, [[x - half - 0.3, head + 0.5], [x, 15.1], [x + half + 0.3, head + 0.5]], z / 2 + 0.1, z + 0.5);
  for (const k of [-1, 1]) {
    const slope = [[x, 15.45, 0], [x + k * (half + 0.5), head + 0.7, 0], [x + k * (half + 0.5), head + 0.7, z + 0.4], [x, 15.45, z + 0.4]];
    pen.form(k > 0 ? slope.reverse() : slope, 0, roof, "plan");
  }
  if (near(f)) {
    for (const [a, b, from, to, r] of [[x - 2.6, head + 0.8, 0, 90, 1.2], [x + 2.6, head + 0.8, 90, 180, 1.2], [x, 12.8, 20, 160, 0.9]]) for (let k = 0; k <= 5; k++) { const t = ((from + ((to - from) * k) / 5) * Math.PI) / 180; stroke(pen, a, b, a + r * Math.cos(t), b + r * Math.sin(t), z + 0.05, 0.1, cream); }
    disk(pen, x, 11.7, z + 0.05, 0.75, cream, 16);
    disk(pen, x, 11.7, z + 0.07, 0.5, creamDark, 12);
    const plaque = offset(pen, -1.4, 0, 0);
    disk(plaque, 0, 3, 0.1, 0.75, dark, 14);
    plaque.sign(0, 2.65, 0.14, 0.9, 0.7, "29", null, gold);
  }
  for (let k = 0; k < 4; k++) pen.box(x, -3, 0.5 + k * 0.95, 6.2, 3 + floor - 0.75 * (k + 1), 1, stepColor);
  for (const k of [-1, 1]) pen.box(x + k * 3.5, -3, 0.5, 0.9, 3.8, 1.3, brick);
}

function northSide(f, p) {
  const pen = wall(f, p, [front.to, front.n], [front.to, stair.from]), w = pen.w, d = porch.depth;
  dress(f, pen, d);
  pen.box(d / 2, BELT, 0.06, d, 1.1, 0.25, cream);
  eave(pen, front.low, 0.4, w);
  pen.box(3.6, 19.7, 0.05, 7.2, 3.3, 0.25, cream);
  pen.box(3.6, 19.35, 0.3, 7.6, 0.35, 0.8, creamDark);
  sash(f, pen, 3.8, 20.4, 2.4, 3.4, { z: 0.15, split: false, bars: red });
  sash(f, pen, 12.6, 4, 5, 1.7, { split: false });
  sash(f, pen, 19.4, 16.2, 5.4);
  // Tall stair window in the gabled bay.
  const { s, from, to } = stair, bay = wall(f, p, [s, from], [s, to]), x = bay.w / 2;
  dress(f, bay, 0, bay.w, 12);
  for (const [y, h] of [[6.2, 3.8], [10.6, 4.6], [15.8, 4.4]]) for (const k of [-1, 1]) sash(f, bay, x + k * 1.75, y, h, 2.6, { split: false });
  sash(f, bay, x + 1.7, 1.6, 2.3, 1.3, { split: false });
  rakes(bay, [[-0.6, 23.2], [x, 28.5], [bay.w + 0.6, 23.2]]);
  const rear = wall(f, p, [front.to, to], [front.to, -59.6]);
  eave(rear, front.low, 0, rear.w);
  for (const a of [5, 13, 24, 31]) sash(f, rear, a, 16.2, 5);
  sash(f, rear, 5, 4, 5.6);
  dress(f, rear, 0, 10.5);
  for (const [a, b] of dormers) { const q = wall(f, p, [15.1, a], [15.1, b]); sash(f, q, q.w / 2, 26, 4, 2.6); rakes(q, [[-0.5, 30.6], [q.w / 2, 33.6], [q.w + 0.5, 30.6]]); }
}

// The south side, back and garage, which the photographs barely show.
function rest(f, p) {
  const plain = (a, b, top, items, gable) => {
    const q = wall(f, p, a, b);
    dress(f, q, 0, q.w, top);
    if (gable) rakes(q, gable); else eave(q, top, 0, q.w);
    for (const [x, y, h, w] of items) sash(f, q, x, y, h, w);
    return q;
  };
  // First-floor window bay beside the front, under a skirt of shingles.
  const bay = plain([-21.7, 3.2], [-11.3, 3.2], 23.8, []);
  for (const x of [5.2, 8]) sash(f, bay, x, 3.9, 6.2, 2.2, { bars: red });
  bay.form([[0, 12.4, 0.1], [bay.w, 12.4, 0.1], [bay.w, 11, 1.3], [0, 11, 1.3]].reverse(), 0, roof, "plan");
  sash(f, bay, 5, 16.2, 5.2);
  plain([-21.7, -12.6], [-21.7, 3.2], 23.8, [[4, 3.9, 6.2], [11.5, 3.9, 6.2], [7.8, 16.2, 5.2, 3.4]], [[-0.6, 23.2], [7.4, 29.8], [16.4, 23.2]]);
  plain([-14.4, -25.6], [-14.4, -12.6], 23.8, [[3.5, 3.9, 6.2], [9.5, 3.9, 6.2], [3.5, 16.2, 5.2], [9.5, 16.2, 5.2]]);
  plain([-24.6, -52.8], [-24.6, -31.9], 23.8, [[4, 3.9, 6.2], [10.5, 3.9, 6.2, 4.6], [17, 3.9, 6.2], [5.5, 16.2, 5.2], [15.5, 16.2, 5.2], [10.5, 24.6, 3.4]], [[-0.6, 23.6], [10.5, 31.5], [21.5, 23.2]]);
  plain([-24.6, -31.9], [-11.3, -31.9], 23.8, [[4, 3.9, 6.2], [4, 16.2, 5.2]]);
  plain([-6.6, -52.8], [-24.6, -52.8], 24.2, [[5, 3.9, 6.2], [13, 3.9, 6.2], [5, 16.2, 5.2], [13, 16.2, 5.2]]);
  plain([12, -59.6], [-6.6, -59.6], 23.8, [[5, 3.9, 6.2], [13, 3.9, 6.2], [5, 16.2, 5.2], [13, 16.2, 5.2]], [[-5, 23.2], [9.2, 34.9], [19.2, 27]]);
  const deck = wall(f, p, [-9.8, -25], [-9.8, -10.5]);
  for (let k = 0; k < 4; k++) sash(f, deck, 2.2 + k * 3.35, 26.6, 4.4, 2.6);
  // Garage wing.
  const door = plain([16.4, -36.1], [32.8, -36.1], 12.9, []);
  arched(door, 9.4, 6.6, 0.15, 5, 2, -2, cream);
  arched(door, 9.4, 6.4, 0.2, 4.5, 1.7, -2, dark);
  if (near(f)) for (let k = -2; k < 3; k++) { panel(door, 9.4 + k * 1.7, -1.8, 0.24, 1.4, 6, 0x3b3532); door.glass(9.4 + k * 1.7, 5, 0.25, 1.4, 1.6); }
  plain([32.8, -36.1], [32.8, -74.2], 12.9, [[8, 4.6, 5], [19, 4.6, 5], [30, 4.6, 5]]);
}

export function drawHigginson(f, p) {
  if (f.row !== 9814) return false;
  // Open the solid porch on both sides of the corner.
  const x = f.X + (f.w * f.u) / 2 - center[0], y = f.Y + (f.w * f.v) / 2 - center[1], s = x * S[0] + y * S[1], n = x * E[0] + y * E[1];
  const open = (l, r) => { f.recess = arcade(f, 40, [[-Infinity, l, 0], [l, r, null, porch.head, porch.floor], [r, Infinity, 0]].filter(([a, b]) => b > a)); };
  if (Math.abs(s - 6.3) < 0.6 && Math.abs(n - front.n) < 0.4) open(porch.from - front.from, Infinity);
  else if (Math.abs(s - front.to) < 0.4 && Math.abs(n + 3.2) < 0.8) open(-Infinity, porch.depth);
  if (!f.front) return true;
  face(f, p);
  entrance(f, p);
  northSide(f, p);
  if (!far(f)) rest(f, p);
  return true;
}
