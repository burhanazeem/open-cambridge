// Westmorly Court and the two Adams House halls behind Russell Hall. The City
// records them as one building: the brick court on Bow Street, the white
// temple front of the dining hall, and the common rooms on Plympton Street.
import { offset, panel, stroke, arched, archTrim, light, disk } from "./neighborhood-harvard-joinery.mjs";

const brick = 0x86473a, band = 0x7a3b30, orange = 0xa4523a, stone = 0xddd3b8, cut = 0xcfc4a8, white = 0xf1efe8;
const iron = 0x25282c, granite = 0xb9b6ad, gray = 0x8d8a80, red = 0x8c1f24, gold = 0xc99a3a, pane = 0x39434a;

// Local feet: a runs east along the Bow Street walls and n runs north.
const center = [-1140, -2290], axis = [0.950516, -0.310676];
const far = (f) => f.dist > (f.mobile ? 170 : 300);

export const westmorly = {
  6530: {
    id: "401-10", name: "Westmorly Court, Adams House", tone: brick, kind: "brick", use: "residential",
    bearing: 198.1, frontWidth: 26, upper: true, section: true, blank: true, screenFinish: true, entry: false,
    floors: 4, minH: 3, minW: 1.2, roof: 0xb9b8b3,
    sourceDate: "2010-04-14", sourcePeak: 73.242, sourceHeight: 110.5,
  },
};

const world = (a, n) => [center[0] + a * axis[0] - n * axis[1], center[1] + a * axis[1] + n * axis[0]];
function spot(f, a, n) {
  const [X, Y] = world(a, n), x = X - f.X, y = Y - f.Y;
  return [x * f.u + y * f.v, x * f.v - y * f.u];
}
// A pen for the wall between two plan points, left to right from outside.
function wall(f, p, from, to) {
  const [x, z] = spot(f, ...from), [X, Z] = spot(f, ...to), turn = Math.atan2(z - Z, X - x);
  const pen = offset(p, x, 0, z, turn);
  pen.w = Math.hypot(X - x, Z - z);
  const ends = [from, to].map((q) => f.rise?.(...spot(f, ...q)) ?? -1);
  pen.low = Math.min(...ends);
  pen.ground = (x) => ends[0] + ((ends[1] - ends[0]) * x) / pen.w;
  return pen;
}

// Sash window in a flat stone frame with quoined sides.
export const floors = { first: [8.6, 6.3], second: [22.9, 6.7], third: [33.1, 6.6], fourth: [45.2, 5.1] };
function quoined(f, pen, x, y, w, h, transom = false, teeth = true) {
  const top = transom ? y + h + 2.9 : y + h;
  panel(pen, x, y - 0.85, 0.035, w + 1.5, top - y + 1.75, stone);
  light(f, pen, x, y, w, h, white, w > 2.5 ? 4 : 2, 4);
  if (transom) light(f, pen, x, y + h + 0.85, w, 1.75, white, w > 2.5 ? 4 : 2, 1);
  if (far(f)) return;
  pen.box(x, y - 0.95, 0.16, w + 1.9, 0.42, 0.34, stone);
  if (!teeth) return;
  const n = Math.max(2, Math.round((top - y + 1) / 2.1));
  for (let i = 0; i < n; i++) for (const s of [-1, 1])
    panel(pen, x + s * (w / 2 + 1.05), y + 0.1 + (i * (top - y + 0.8)) / n, 0.035, 0.6, 1.05, stone);
}
function balcony(f, pen, x, y, w) {
  if (far(f)) return;
  for (const h of [0.1, 2.3]) pen.box(x, y + h, 0.75, w, 0.12, 0.1, iron);
  const n = f.fine ? Math.round(w / 0.42) : 5;
  for (let i = 0; i <= n; i++) pen.box(x - w / 2 + (w * i) / n, y, 0.75, 0.07, 2.4, 0.07, iron);
  for (const s of [-1, 1]) for (const h of [0.1, 2.3]) pen.box(x + (s * w) / 2, y + h, 0.4, 0.09, 0.1, 0.75, iron);
}
// Stone base, two brick belts, frieze, cornice and brick parapet.
function dress(f, pen, bottom = -9) {
  const { w } = pen, m = w / 2, low = pen.low - 1;
  if (bottom < 0) {
    // Proud of the footings that terrain.js drops from every low edge.
    pen.box(m, low, 0.3, w, 1.55, 0.6, stone);
    pen.box(m, 6.1, 0.17, w + 0.2, 1.25, 0.34, stone);
    pen.box(m, 7.3, 0.24, w + 0.3, 0.28, 0.5, cut);
  }
  if (bottom < 19) {
    pen.box(m, 19.7, 0.12, w, 1.35, 0.24, band);
    pen.box(m, 20.95, 0.17, w, 0.25, 0.34, band);
  }
  pen.box(m, 42.7, 0.1, w, 1.1, 0.2, band);
  panel(pen, m, 51, 0.045, w, 1.1, stone);
  pen.box(m, 52.1, 0.3, w + 0.4, 0.55, 0.6, stone);
  pen.box(m, 52.65, 0.55, w + 0.9, 0.5, 1.1, cut);
  pen.box(m, 53.15, 0.75, w + 1.3, 0.55, 1.5, stone);
  pen.box(m, 56.55, 0, w + 0.2, 0.32, 0.9, cut);
}
// Columns of windows. kind: s single, n narrow, a arched first floor.
function rows(f, pen, bays, bottom = -9, rails = false) {
  for (const [x, w, kind] of bays) {
    if (bottom < 0) {
      const g = pen.ground(x) + 0.7;
      if (5.2 - g > 1.6) quoined(f, pen, x, g, w, Math.min(3.1, 5.3 - g), false, false);
    }
    if (bottom < 8) {
      if (kind === "a") tudor(f, pen, x);
      else quoined(f, pen, x, floors.first[0], w, floors.first[1], true);
      if (rails && kind !== "a") balcony(f, pen, x, 8.3, w + 0.9);
    }
    if (bottom < 22) quoined(f, pen, x, floors.second[0], w, floors.second[1]);
    if (bottom < 33) quoined(f, pen, x, floors.third[0], w, floors.third[1]);
    quoined(f, pen, x, floors.fourth[0], w, floors.fourth[1]);
  }
}
// First-floor windows under a shallow stone arch, three lights wide.
function tudor(f, pen, x, w = 5.4) {
  const y = 9.4, spring = 15.2;
  panel(pen, x, y - 1.6, 0.03, w + 2, spring - y + 4.6, stone);
  arched(pen, x, spring, 0.1, w / 2, 1.9, y, cut);
  const each = w / 3 - 0.35;
  for (const s of [-1, 0, 1]) light(f, pen, x + (s * w) / 3, y + 0.2, each, spring - y - 0.2 + (s ? 0 : 0.5), white, 1, 3);
  if (far(f)) return;
  archTrim(pen, x, spring + 0.1, 0.2, w / 2 + 0.25, 2.1, 0.3, stone);
  pen.box(x, y - 0.6, 0.3, w + 1.6, 0.5, 0.6, stone);
  for (const s of [-1, 1]) pen.box(x + s * (w / 2 + 0.4), y - 1.4, 0.25, 0.6, 0.8, 0.45, cut);
}
const pairOf = (x, w = 3) => [[x - w / 2 - 0.85, w, "s"], [x + w / 2 + 0.85, w, "s"]];

function bowStreet(f, p) {
  // Two pavilions with a recess between them, then the corner.
  let pen = wall(f, p, [-15.5, -57.3], [-6.4, -57.3]);
  dress(f, pen);
  rows(f, pen, [[4.6, 2.6, "s"]]);
  for (const [a, A] of [[-6.4, 26], [52.5, 84.8]]) {
    pen = wall(f, p, [a, -62.9], [A, -62.9]);
    dress(f, pen);
    rows(f, pen, [...pairOf(pen.w * 0.27), ...pairOf(pen.w * 0.73)], -9, true);
  }
  pen = wall(f, p, [26, -57.2], [52.5, -57.2]);
  dress(f, pen);
  rows(f, pen, [[3.8, 2.7, "s"], ...pairOf(pen.w / 2, 1.5), [pen.w - 3.8, 2.7, "s"]]);
  // Street doors in the basement of the recess.
  const g = pen.ground(8.4);
  pen.box(8.4, g, 0.2, 4.4, 5.6 - g, 0.4, stone);
  pen.box(8.4, g, 0.32, 3.1, 4.9 - g, 0.3, red);
  pen = wall(f, p, [84.8, -57.2], [95.6, -57.2]);
  dress(f, pen);
  rows(f, pen, [[6.1, 2.5, "s"]]);
  for (const [a, n, b, m] of [[-6.4, -57.3, -6.4, -62.9], [26, -62.9, 26, -57.2], [52.5, -57.2, 52.5, -62.9], [84.8, -62.9, 84.8, -57.2]]) dress(f, wall(f, p, [a, n], [b, m]));
  // Iron fire escape on the east side of the corner pavilion.
  pen = wall(f, p, [84.8, -62.9], [84.8, -57.2]);
  rows(f, pen, [[2.9, 2.3, "s"]]);
  if (far(f)) return;
  for (const y of [22.3, 32.5, 44.6]) {
    pen.box(3, y - 0.3, 1.9, 5.4, 0.16, 3.4, iron);
    for (const h of [1.5, 3]) {
      pen.box(3, y + h, 3.6, 5.4, 0.09, 0.09, iron);
      for (const s of [0.3, 5.7]) pen.box(s, y + h, 1.9, 0.09, 0.09, 3.4, iron);
    }
    for (let i = 0; i <= (f.fine ? 11 : 4); i++) pen.box(0.3 + (5.4 * i) / (f.fine ? 11 : 4), y - 0.2, 3.6, 0.06, 3.2, 0.06, iron);
  }
  for (const x of [0.6, 1.9]) pen.box(x, 9, 3.75, 0.1, 38.7, 0.1, iron);
  if (f.fine) for (let y = 9.5; y < 47; y += 1.15) pen.box(1.25, y, 3.75, 1.3, 0.07, 0.07, iron);
}

// Three-sided stone bay with brick panels between the floors.
function bay(f, p, points) {
  for (let i = 0; i < points.length - 1; i++) {
    const pen = wall(f, p, points[i], points[i + 1]), { w } = pen, m = w / 2;
    panel(pen, m, pen.low - 1, 0.03, w, 45.3 - pen.low, stone);
    pen.box(m, 41.2, 0.4, w + 0.6, 0.6, 0.8, cut);
    pen.box(m, 44.4, 0.1, w + 0.3, 0.4, 0.8, cut);
    pen.box(m, 6.9, 0.2, w + 0.2, 0.5, 0.4, cut);
    // The short returns against the main wall are plain stone.
    if (w < 4) continue;
    for (const [y, h] of [[20.2, 1.6], [31, 1.4]]) panel(pen, m, y, 0.06, w - 2.4, h, brick);
    panel(pen, m, 42.3, 0.06, w - 1.8, 1.4, brick);
    const wide = Math.min(3, w - 2.6);
    for (const [y, h, over] of [[8.8, 5.8, true], [22.4, 5.2, true], [33.4, 6.2, false]]) {
      light(f, pen, m, y, wide, h, white, 3, 4);
      if (over) light(f, pen, m, y + h + 0.7, wide, 1.5, white, 3, 1);
    }
    balcony(f, pen, m, 22, w - 1.6);
    if (f.fine) pen.box(m, 41.1, 0.85, 0.8, 0.8, 0.5, stone);
  }
}

function eastCourt(f, p) {
  // End wall on the bend of Bow Street.
  let pen = wall(f, p, [95.6, -57.2], [95.6, -27.3]);
  dress(f, pen);
  rows(f, pen, [[5.6, 3.4, "a"], [pen.w / 2, 1.8, "n"], [pen.w - 5.6, 3.4, "a"]]);
  pen = wall(f, p, [95.6, -27.3], [85.9, -27.3]);
  dress(f, pen);
  rows(f, pen, [[4.7, 2.7, "s"]]);
  // Back of the open court, with its two bays.
  pen = wall(f, p, [85.95, -27.3], [85.95, 32.6]);
  dress(f, pen);
  rows(f, pen, [[pen.w / 2 - 5.4, 2.3, "s"], [pen.w / 2 - 0.9, 2.3, "s"], [pen.w / 2 + 3.6, 2.3, "s"]]);
  for (const x of [13.2, 46.1]) for (const s of [-3.6, 0, 3.6]) quoined(f, pen, x + s, 45.7, s ? 1.7 : 2.7, 4.6, false, false);
  bay(f, p, [[85.9, -21.7], [87.8, -21.7], [91.9, -17.5], [91.9, -10.7], [87.5, -6.5], [85.8, -6.5]]);
  bay(f, p, [[85.8, 11], [87.6, 11], [91.8, 15.5], [91.8, 22.2], [87.4, 26.6], [85.8, 26.6]]);
  // The entry in the corner, under a carved stone shield.
  pen = wall(f, p, [82.3, 32.6], [82.3, 40.3]);
  dress(f, pen);
  const g = Math.max(pen.low, 2), x = 3.7;
  panel(pen, x, g - 1, 0.1, 6.4, 17.5 - g, stone);
  arched(pen, x, g + 6.8, 0.3, 2.1, 1.7, g, red);
  archTrim(pen, x, g + 6.8, 0.4, 2.15, 1.75, 0.45, cut);
  disk(pen, x, 15.6, 0.45, 1.6, cut, 20);
  disk(pen, x, 15.6, 0.55, 1.1, stone, 20);
  for (const [y, h] of [floors.second, floors.third, floors.fourth]) quoined(f, pen, x, y, 2.5, h, false, false);
  // North wing: its long side on the court, then the rounded end.
  pen = wall(f, p, [90.8, 37.7], [124.6, 37.7]);
  dress(f, pen);
  rows(f, pen, [[3.4, 1.7, "n"]]);
  const t = 27.4;
  tudor(f, pen, t, 6.2);
  for (const [y, h] of [floors.second, floors.third, floors.fourth]) {
    panel(pen, t, y - 0.85, 0.035, 9.4, h + 1.75, stone);
    for (const s of [-2.6, 0, 2.6]) light(f, pen, t + s, y, 2.15, h, white, 1, 2);
    if (!far(f)) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) panel(pen, t + s * 5, y + 0.2 + i * 2.2, 0.035, 0.6, 1.05, stone);
  }
  for (const s of [-3.9, 0, 3.9]) quoined(f, pen, 13.5 + s, 45.7, s ? 1.7 : 3, 4.6, false, false);
  bay(f, p, [[96.9, 37.7], [96.9, 35.7], [101.6, 31.3], [107.5, 31.3], [111.7, 35.6], [111.7, 37.7]]);
  pen = wall(f, p, [124.6, 37.7], [124.6, 60.3]);
  dress(f, pen);
  for (const s of [-4, 0, 4]) quoined(f, pen, 11.2 + s, 45.7, s ? 1.7 : 3, 4.6, false, false);
  bay(f, p, [[124.6, 40.9], [127.7, 40.9], [131.5, 45.7], [131.5, 52.4], [126.8, 56.8], [124.6, 56.8]]);
}

function backs(f, p) {
  // Plain rear walls on the lane, and the side above the dining hall roof.
  for (const [a, A, n, list] of [[124.6, 111.8, 60.3, [3.5, 9.5]], [111.8, 85.8, 66.2, [5, 13, 21]], [85.8, 56.2, 61, [5, 12, 19, 25.5]], [51, 8.5, 61, [5, 13, 21, 29, 37]], [8.5, -20.4, 62.6, [5, 12, 19, 25.5]]]) {
    const pen = wall(f, p, [a, n], [A, n]);
    dress(f, pen);
    rows(f, pen, list.map((x) => [x, 2.7, "s"]));
  }
  const pen = wall(f, p, [-15.5, 18.1], [-15.5, -57.3]);
  dress(f, pen, 21);
  rows(f, pen, [6, 14, 22, 31, 40, 48, 56, 63, 70.5].map((x, i) => [x, i % 3 === 1 ? 1.8 : 2.8, "s"]), 21);
}

// Round-headed sash with a fan of glazing bars.
function fanlight(f, pen, x, sill, spring, r, trim, rows = 4) {
  arched(pen, x, spring, 0.12, r + 0.32, r + 0.32, sill - 0.2, trim);
  arched(pen, x, spring, 0.17, r, r, spring, pane);
  pen.glass(x, sill, 0.18, 2 * r, spring - sill, 1);
  if (far(f)) return;
  pen.box(x, spring - 0.12, 0.26, 2 * r, 0.24, 0.16, trim);
  const bar = f.fine ? 0.11 : 0.17;
  for (let i = 1; i < 4; i++) panel(pen, x - r + (r * i) / 2, sill, 0.24, bar, spring - sill, trim);
  for (let i = 1; i < rows; i++) panel(pen, x, sill + ((spring - sill) * i) / rows, 0.25, 2 * r, bar, trim);
  if (!f.fine) return;
  for (let i = 1; i < 7; i++) {
    const t = (Math.PI * i) / 7, c = Math.cos(t), s = Math.sin(t);
    stroke(pen, x + r * 0.3 * c, spring + r * 0.3 * s, x + r * c, spring + r * s, 0.25, 0.1, trim);
  }
  for (const k of [0.3, 0.68]) archTrim(pen, x, spring, 0.26, r * k, r * k, 0.1, trim);
}

function diningHall(f, p) {
  // Four Doric columns stand in front of a granite wall with three arches.
  const pen = wall(f, p, [-65.6, -66.9], [-28.3, -66.9]), { w } = pen, m = w / 2, low = pen.low;
  panel(pen, m, low - 1, 0.03, w, 17.4 - low, granite);
  pen.box(m, low - 1, 0.32, w, -0.4 - low, 0.64, granite);
  const columns = [1.9, 13.3, 24.7, w - 1.8];
  for (let i = 0; i < 3; i++) {
    const x = (columns[i] + columns[i + 1]) / 2;
    archTrim(pen, x, 8.4, 0.08, 3.5, 3.5, 0.9, 0xc6c3ba);
    fanlight(f, pen, x, -1.3, 8.4, 3.1, white, 6);
    if (!far(f)) {
      // Iron screens fill the lower sash.
      panel(pen, x, -1.3, 0.3, 6, 4.8, 0x2e3236);
      for (let k = 0; k <= 10; k++) pen.box(x - 3 + k * 0.6, -1.3, 0.42, 0.09, 4.8, 0.09, iron);
      for (const y of [-1, 0.9, 3.3]) pen.box(x, y, 0.42, 6.2, 0.13, 0.1, iron);
      for (const s of [-1, 1]) pen.box(x + s * 4, 8.1, 0.2, 1, 0.5, 0.4, 0xc6c3ba);
    }
  }
  if (f.fine) for (let y = low + 1; y < 16; y += 1.55) for (const x of columns) panel(pen, x, y, 0.045, 3.6, 0.07, gray);
  for (const x of columns) {
    pen.box(x, low - 1, 0.75, 3.5, -1.9 - low + 1, 3, granite);
    pen.box(x, -1.9, 0.75, 3.1, 0.35, 2.9, white);
    pen.column(x, -1.6, 0.75, 2.75, 0.35, white);
    pen.column(x, -1.3, 0.75, 2.35, 16, white);
    pen.column(x, 14.7, 0.75, 2.75, 0.5, white);
    pen.box(x, 15.2, 0.75, 3.1, 0.55, 2.9, white);
  }
  pen.box(m, 15.75, 0.7, w + 0.4, 1.5, 2.4, white);
  pen.box(m, 17.25, 1, w + 1.6, 0.35, 3.2, white);
  pen.box(m, 17.75, 1.2, w + 2.2, 0.45, 3.7, white);
  // Pediment, raking moldings and the round window.
  pen.form([[-0.4, 18.2], [w + 0.4, 18.2], [m, 26.6]], 1.4, white);
  const slope = Math.atan2(8.4, m + 1), long = Math.hypot(8.4, m + 1);
  for (const s of [-1, 1]) {
    const [u, y] = [m + (s * (m + 1)) / 2, 22.35];
    pen.box(u, y, 1.2, long, 0.55, 3.7, white, -s * slope);
    pen.box(u, y - 0.45, 1.3, long - 1.5, 0.35, 2.6, white, -s * slope);
  }
  disk(pen, m, 21.4, 1.48, 1.95, 0xdcd9d0, 28);
  disk(pen, m, 21.4, 1.56, 1.35, pane, 28);
  if (!far(f)) {
    for (let i = 0; i < 4; i++) {
      const t = (Math.PI * i) / 4;
      stroke(pen, m - 1.35 * Math.cos(t), 21.4 - 1.35 * Math.sin(t), m + 1.35 * Math.cos(t), 21.4 + 1.35 * Math.sin(t), 1.64, 0.11, white);
    }
    disk(pen, m, 21.4, 1.68, 0.42, pane, 14);
    const n = 24;
    for (let i = 0; i < n; i++) {
      const x = (w * (i + 0.5)) / n;
      pen.box(x, 17.45, 1.9, 0.7, 0.3, 1.9, white);
      const rise = 18.2 + (1 - Math.abs(x - m) / m) * 7.7;
      if (Math.abs(x - m) > 1.5 && rise > 19.3) pen.box(x, rise - 0.75, 1.9, 0.7, 0.36, 1.9, white);
    }
  }
  // Granite link with the red side door.
  const link = wall(f, p, [-27.3, -63], [-14.7, -63]), g = link.low;
  panel(link, link.w / 2, g - 1, 0.03, link.w, 11.1 - g, granite);
  link.box(link.w / 2, 9.7, 0.2, link.w, 0.6, 0.8, 0xc9c6bd);
  link.box(7.5, g, 0.2, 5, 8.9, 0.4, 0xc6c3ba);
  link.box(7.5, g + 8.2, 0.4, 6, 0.6, 0.8, granite);
  link.box(7.5, g, 0.35, 3.3, 7.6, 0.3, red);
  if (f.fine) for (const y of [0.7, 2.9, 5.1]) for (const s of [-0.75, 0.75]) panel(link, 7.5 + s, g + y, 0.52, 1.1, 1.8, 0x74191e);
}

// Brick arch with a keystone and stone imposts around a tall sash.
function brickArch(f, pen, x, sill, spring, r) {
  archTrim(pen, x, spring, 0.07, r + 0.35, r + 0.35, 1.15, orange);
  fanlight(f, pen, x, sill, spring, r, white, 5);
  if (far(f)) return;
  pen.box(x, sill - 0.6, 0.2, 2 * r + 1.4, 0.4, 0.4, stone);
  pen.form([[x - 0.4, spring + r + 0.2], [x + 0.4, spring + r + 0.2], [x + 0.6, spring + r + 1.9], [x - 0.6, spring + r + 1.9]], 0.3, stone);
  for (const s of [-1, 1]) pen.box(x + s * (r + 0.95), spring - 0.35, 0.15, 1.2, 0.4, 0.3, stone);
  for (const y of [sill + 0.1, sill + 2.5]) pen.box(x, y, 0.6, 2 * r + 0.6, 0.1, 0.1, iron);
  const n = f.fine ? 13 : 5;
  for (let i = 0; i <= n; i++) pen.box(x - r - 0.2 + ((2 * r + 0.4) * i) / n, sill, 0.6, 0.07, 2.6, 0.07, iron);
}

function plympton(f, p) {
  const pen = wall(f, p, [-139.4, 60.6], [-139.4, 26.8]), { w } = pen, m = w / 2, low = pen.low;
  pen.box(m, low - 1, 0.13, w, 1.5 - low, 0.26, stone);
  pen.box(m, 0.4, 0.15, w, 0.35, 0.3, stone);
  const bays = [m - 8.7, m, m + 8.7];
  for (const x of bays) brickArch(f, pen, x, 1.2, 8.7, 2.05);
  for (const [i, x] of bays.entries()) {
    panel(pen, x, 14.3, 0.03, 5.4, 9.2, orange);
    light(f, pen, x, 15.7, 3.4, 6.5, white, 4, 4);
    pen.box(x, 15.1, 0.25, 4.6, 0.4, 0.5, stone);
    if (i !== 1 || far(f)) continue;
    // Pediment and scroll brackets mark the middle window.
    for (const s of [-1, 1]) {
      pen.box(x + s * 2.1, 14, 0.3, 0.6, 1.1, 0.55, stone);
      pen.box(x + s * 2.15, 15.6, 0.15, 0.6, 6.6, 0.3, orange);
      pen.box(x + s * 2.15, 22.1, 0.3, 0.75, 0.6, 0.55, gray);
    }
    pen.box(x, 22.7, 0.35, 5.4, 0.3, 0.7, gray);
    pen.form([[x - 2.7, 23], [x + 2.7, 23], [x, 24.5]], 0.6, gray);
  }
  // Corner piers in orange brick, dark cornice and the scrolled parapet.
  for (const x of [1.7, w - 1.7]) {
    pen.box(x, low - 1, 0.35, 3.7, 1.7 - low, 0.7, stone);
    pen.box(x, 0.7, 0.25, 3.2, 21.7, 0.5, orange);
    pen.box(x, 22.4, 0.35, 3.6, 0.9, 0.75, gray);
    pen.box(x, 26.4, 0.25, 3.2, 3.5, 0.5, orange);
  }
  panel(pen, m, 23.4, 0.04, w, 1.4, orange);
  pen.box(m, 24.8, 0.45, w + 0.9, 0.6, 0.9, gray);
  pen.box(m, 25.4, 0.8, w + 1.6, 0.6, 1.6, gray);
  pen.box(m, 26, 0.95, w + 1.9, 0.4, 1.9, 0x77746b);
  const top = [[m - 6, 29.8], [m - 4.4, 30.2], [m - 3.2, 31.6], [m - 2.4, 32.6], [m + 2.4, 32.6], [m + 3.2, 31.6], [m + 4.4, 30.2], [m + 6, 29.8]];
  pen.form(top, 0.05, orange);
  pen.form([...top].reverse(), -0.8, orange);
  for (let i = 1; i < top.length; i++) {
    const [[x, y], [X, Y]] = [top[i - 1], top[i]];
    pen.box((x + X) / 2, (y + Y) / 2, -0.35, Math.hypot(X - x, Y - y) + 0.15, 0.3, 1.2, gray, Math.atan2(Y - y, X - x));
  }
  for (const [x, l] of [[m / 2 - 0.5, 13], [w - m / 2 + 0.5, 13]]) pen.box(x, 29.8, -0.3, l - 2, 0.3, 1.2, gray);
  pen.form([[m, 26.9], [m + 1.5, 28], [m + 1.6, 31.4], [m - 1.6, 31.4], [m - 1.5, 28]], 0.35, stone);
  if (!far(f)) for (const s of [-1, 1]) panel(pen, m + s * 9, 27.3, 0.06, 6, 1.1, band);

  // Lower room beside the gate, with one large arch.
  const low2 = wall(f, p, [-139, 26.8], [-139, 17.1]), v = low2.w;
  low2.box(v / 2, low2.low - 1, 0.13, v, 1.6 - low2.low, 0.26, stone);
  brickArch(f, low2, v / 2 - 0.9, 1.3, 9.4, 2.5);
  low2.box(v - 1, 0.7, 0.25, 2.1, 18.8, 0.5, orange);
  low2.box(v / 2, 16.9, 0.35, v + 0.3, 0.55, 0.7, stone);
  low2.box(v / 2, 19.55, 0, v + 0.3, 0.4, 1, stone);

  // Garden side of the long room.
  const side = wall(f, p, [-20.4, 55.6], [-139.4, 60.6]);
  side.box(side.w / 2, 24.8, 0.5, side.w, 1.5, 1, gray);
  for (let i = 0; i < 11; i++) {
    const x = 7 + (i * (side.w - 14)) / 10;
    light(f, side, x, 15.5, 3.4, 6.5, white, 2, 4);
    light(f, side, x, 3.8, 3.4, 7, white, 2, 4);
  }
}

// Wrought-iron arch over the Plympton Street passage and the white doorway
// at the far end of it.
function passage(f, p) {
  const door = wall(f, p, [-107.3, 17.2], [-107.3, 9]), m = door.w / 2, g = door.low;
  panel(door, m, g, 0.04, 8, 12.2, white);
  for (const s of [-1, 1]) {
    door.box(m + s * 3.2, g, 0.35, 1.3, 9.4, 0.6, white);
    door.box(m + s * 3.2, g + 9.2, 0.45, 1.6, 0.9, 0.8, white);
  }
  arched(door, m, g + 7.3, 0.2, 2.1, 2.1, g + 7.3, pane);
  archTrim(door, m, g + 7.3, 0.3, 2.1, 2.1, 0.35, white);
  door.box(m, g + 0.3, 0.2, 4, 6.8, 0.3, red);
  door.box(m, g + 0.3, 0.37, 0.09, 6.8, 0.05, iron);
  door.box(m, g + 10.1, 0.55, 8.3, 1.1, 1.1, white);
  door.form([[m - 4.4, g + 11.2], [m + 4.4, g + 11.2], [m, g + 14]], 1, white);
  if (f.fine) door.sign(m, g + 11.6, 1.05, 3.6, 0.9, "Adams House", null, 0x222222);

  const gate = wall(f, p, [-138.6, 17.1], [-138.6, 9.1]), { w } = gate, c = w / 2, y0 = gate.low;
  for (const x of [0.2, 1.2, w - 1.2, w - 0.2]) gate.box(x, y0, 0, 0.2, 11, 0.2, iron);
  for (const y of [10.6, 11.6]) gate.box(c, y0 + y, 0, w, 0.24, 0.24, iron);
  if (far(f)) return;
  // The crest rises in steps of scrolls to a gilded finial.
  const rise = (x) => 1.6 + 5.2 * Math.max(0, 1 - Math.abs(x - c) / 3.4) ** 0.8;
  const n = f.fine ? 24 : 10;
  let last = null;
  for (let i = 0; i <= n; i++) {
    const x = (w * i) / n, y = y0 + 11.6 + rise(x);
    if (last) stroke(gate, ...last, x, y, 0.06, 0.16, iron);
    last = [x, y];
    if (i % 2 === 0) stroke(gate, x, y0 + 11.7, x, y, 0.05, 0.08, iron);
  }
  for (const [x, y, r] of [[c, 15.6, 1.05], [c - 2.2, 13, 0.45], [c + 2.2, 13, 0.45], [c, 12.9, 0.5]]) {
    disk(gate, x, y0 + y, 0.1, r + 0.18, iron, 20);
    disk(gate, x, y0 + y, 0.15, r, red, 20);
    if (r > 0.6) disk(gate, x, y0 + y, 0.2, r * 0.45, gold, 14);
  }
  for (const s of [-1, 1]) for (const k of [-0.5, 0, 0.5]) stroke(gate, c + s * 1.9, y0 + 13.6, c + s * (2.4 + k * 0.7), y0 + 15.2 - Math.abs(k) * 0.6, 0.16, 0.24, gold);
  gate.box(c, y0 + 18.3, 0, 0.35, 1, 0.35, gold);
  if (!f.fine) return;
  // Paired scrolls fill the crest and climb its edge.
  for (const s of [-1, 1]) for (const [x, y, r] of [[0.75, 12.5, 0.5], [1.45, 12.35, 0.55], [3.2, 12.5, 0.55], [1.5, 14.4, 0.5], [2.9, 13.9, 0.4], [0.75, 17.2, 0.4], [1.35, 16.5, 0.35], [0.45, 14, 0.4]]) {
    disk(gate, c + s * x, y0 + y, 0.02, r * 0.24, iron, 8);
    for (let k = 0; k < 12; k++) {
      const [t, u] = [k, k + 1].map((q) => (q / 12) * Math.PI * 1.7), [a, b] = [k, k + 1].map((q) => r * (1 - q / 22));
      stroke(gate, c + s * (x + a * Math.cos(t)), y0 + y + a * Math.sin(t), c + s * (x + b * Math.cos(u)), y0 + y + b * Math.sin(u), 0.04, 0.09, iron);
    }
  }
  for (const x of [0.7, w - 0.7]) {
    for (let y = 0.6; y < 10.4; y += 0.95) {
      archTrim(gate, x, y0 + y, 0.05, 0.26, 0.26, 0.08, iron);
      archTrim(gate, x, y0 + y + 0.5, 0.05, 0.4, 0.3, 0.07, iron);
    }
    for (const y of [2, 5.2, 8.4]) disk(gate, x, y0 + y, 0.12, 0.2, gold, 10);
  }
}

export function drawWestmorly(f, p) {
  if (f.row !== 6530) return false;
  if (!f.front) return true;
  bowStreet(f, p);
  eastCourt(f, p);
  backs(f, p);
  // The halls lie well west of the wall that distance is measured from.
  const near = (feet) => {
    const dist = Math.max(20, f.dist - feet);
    return Object.create(f, { dist: { value: dist }, fine: { value: f.fine || dist < (f.mobile ? 60 : 110) } });
  };
  diningHall(near(60), p);
  plympton(near(170), p);
  passage(near(170), p);
  return true;
}
