// Hooper-Lee-Nichols House, 159 Brattle Street. The City mesh supplies the
// house, side porch and rear wing. The front vestibule comes from the City
// outline, and the great chimney from the 2021 laser survey.
import { offset, panel, stroke } from "./neighborhood-harvard-joinery.mjs";

const clapboard = 0xb3aaa6, cream = 0xeee6cf, shade = 0xd3cab2, shutter = 0x6f6462, slat = 0x5b5150, glass = 0x343c43;
const stucco = 0xd8aaa0, flue = 0x7c8188, roof = 0x6a5a50, iron = 0x2b2b2c, screen = 0x3d3f3e, stone = 0x85807a;
const green = [0x4c6a35, 0x5a7a3e, 0x3f5b30], bloom = [0x8c7aa8, 0xc9a6b4, 0xd8d3c4];

// Survey feet: s runs east along the front, n runs out toward Brattle Street.
const center = [-6015.5, -189.8], turn = (79.7 * Math.PI) / 180, S = [Math.sin(turn), Math.cos(turn)], E = [S[1], -S[0]];
export const width = 53.2, eave = 27.05;
export const vestibule = { s: [22, 33.2], n: 4.9, eave: 9.7, peak: 12.2 };
export const chimney = { s: [25.5, 33.2], n: [-14, -9.5], top: 37.6 };
const world = (s, n) => [center[0] + s * S[0] + n * E[0], center[1] + s * S[1] + n * E[1]];

export const hooperLeeNichols = {
  8798: {
    id: "264-46", name: "Hooper-Lee-Nichols House", recorded: "Hooper-Lee-Nichols House", kind: "wood", tone: clapboard, floors: 3, use: "residential", bearing: 169.7, frontWidth: 53.2,
    blank: true, entry: false, upper: true, section: true, screenFinish: true, minH: 3, minW: 1, roof: 0x59626b,
    sourceDate: "2010-04-14", sourcePeak: 29.866, sourceHeight: 35.6,
    exteriorSource: {
      label: "Wikimedia Commons · Midnightdreary, December 2008",
      url: "https://commons.wikimedia.org/wiki/File:HooperLeeNichols-Dec08.jpg",
    },
    exteriorNote: "Photographs guide the south front and the west end. The east side and the back are estimated.",
  },
};

const far = (f) => f.dist > (f.mobile ? 180 : 330);
const near = (f) => f.dist < (f.mobile ? 80 : 170);
function spot(f, s, n) {
  const [X, Y] = world(s, n), x = X - f.X, y = Y - f.Y;
  return [x * f.u + y * f.v, x * f.v - y * f.u];
}
function wall(f, p, from, to) {
  const [x, z] = spot(f, ...from), [X, Z] = spot(f, ...to);
  const pen = offset(p, x, 0, z, Math.atan2(z - Z, X - x));
  pen.w = Math.hypot(X - x, Z - z);
  return pen;
}

// Louvered shutters stand a little open from the wall.
function leaf(f, pen, x, y, w, h) {
  pen.box(x, y, 0.22, w, h, 0.14, shutter);
  if (!near(f) || f.mobile) return;
  for (let i = 1; i < h / 0.42; i++) pen.box(x, y + i * 0.42 - 0.1, 0.29, w - 0.28, 0.1, 0.05, slat);
}

function sash(f, pen, x, y, w, h, { cap = true, leaves = true, rows = 5 } = {}) {
  if (leaves) for (const s of [-1, 1]) leaf(f, pen, x + s * (w / 2 + 1.2), y - 0.05, 1.55, h + 0.1);
  if (far(f)) return panel(pen, x, y, 0.12, w, h, glass);
  panel(pen, x, y - 0.2, 0.08, w + 0.8, h + 0.55, cream);
  pen.box(x, y - 0.4, 0.18, w + 1, 0.25, 0.45, cream);
  if (cap) { pen.box(x, y + h + 0.35, 0.16, w + 0.9, 0.4, 0.4, cream); pen.box(x, y + h + 0.75, 0.28, w + 1.5, 0.25, 0.8, cream); }
  if (!near(f)) return panel(pen, x, y, 0.13, w, h, glass);
  pen.glass(x, y, 0.13, w, h);
  panel(pen, x, y + h / 2 - 0.08, 0.2, w, 0.16, iron);
  if (f.mobile) return;
  for (let i = 1; i < 4; i++) panel(pen, x - w / 2 + (w * i) / 4, y, 0.17, 0.08, h, iron);
  for (let i = 1; i < rows; i++) if (Math.abs(i / rows - 0.5) > 0.06) panel(pen, x, y + (h * i) / rows, 0.17, w, 0.08, iron);
}

function quoins(f, pen, x, side, top = 25.6) {
  if (far(f)) return panel(pen, x + side * 0.6, 0.6, 0.12, 1.2, top - 0.6, cream);
  for (let y = 0.6, i = 0; y < top - 0.3; y += 1.25, i++) {
    const w = i % 2 ? 1.05 : 1.6;
    pen.box(x + (side * w) / 2, y, 0.08, w, Math.min(1.17, top - y), 0.24, cream);
  }
}

function cornice(pen, from, to, top, k = 1) {
  const x = (from + to) / 2, w = to - from;
  for (const [y, h, d, c] of [[-1.5, 0.8, 0.3, cream], [-0.7, 0.35, 0.75, cream], [-0.35, 0.35, 1.15, cream], [0, 0.14, 1.25, 0x6d4c3b]])
    pen.box(x, top + y * k, (d * k) / 2 - 0.02, w, h * k, d * k, c);
}

// The parapet is solid, with a short run of balusters over each bay.
const bays = [7.1, 15.4, 27.5, 37.8, 45.4];
function parapet(f, pen) {
  const y = eave + 0.14, h = 2.8, z = -0.35;
  let at = 0;
  for (const x of [...bays, null]) {
    const to = x === null ? width : x - 1.7;
    pen.box((at + to) / 2, y, z, to - at, h, 0.35, cream);
    if (x === null) break;
    pen.box(x, y, z, 3.4, 0.75, 0.35, cream);
    pen.box(x, y + h - 0.45, z, 3.4, 0.45, 0.35, cream);
    if (!far(f)) for (let i = 0; i < 6; i++) {
      const u = x - 1.35 + i * 0.54;
      pen.box(u, y + 0.75, z, 0.17, 1.6, 0.17, cream);
      if (near(f)) pen.box(u, y + 0.95, z, 0.32, 0.65, 0.32, cream);
    }
    if (near(f)) for (const s of [-1, 1]) pen.box(x + s * 1.95, y + 0.05, z + 0.2, 0.3, h - 0.3, 0.12, shade);
    at = x + 1.7;
  }
  pen.box(width / 2, y + h, z, width + 0.3, 0.18, 0.75, cream);
  if (near(f)) pen.box(width / 2, y + 0.45, z + 0.2, width, 0.14, 0.14, shade);
}

function entry(f, p) {
  const { s: [a, b], n, eave: top, peak } = vestibule, w = b - a, x = w / 2;
  const pen = wall(f, p, [a, n], [b, n]);
  pen.box(x, -2, -n / 2, w, top + 2, n, cream);
  // Pediment and the shingled roof behind it.
  pen.form([[-0.6, top], [w + 0.6, top], [x, peak]], 0.25, cream);
  for (const s of [-1, 1]) {
    stroke(pen, x + s * (x + 0.8), top + 0.1, x, peak + 0.2, 0.7, 0.4, cream);
    pen.form([[x + s * (x + 1), top + 0.12, 0.85], [x, peak + 0.42, 0.85], [x, peak + 0.42, -n], [x + s * (x + 1), top + 0.12, -n]], 0, roof, "plan");
  }
  pen.box(x, top - 0.15, 0.35, w + 1.5, 0.3, 0.9, cream);
  pen.box(x, top - 1.6, 0.12, w + 0.3, 1.45, 0.3, cream);
  panel(pen, x, 0.45, 0.06, 4.1, 7.1, 0xf4eedc);
  pen.box(x, -2, 1.5, 6.4, 2.35, 3, 0x7c5146);
  if (far(f)) return;
  for (const s of [-1, 1]) for (const d of [3, 4.75]) {
    pen.box(x + s * d, 0.3, 0.14, 1.05, 7.4, 0.34, cream);
    pen.box(x + s * d, 7.7, 0.2, 1.35, 0.4, 0.5, cream);
    pen.box(x + s * d, 0.3, 0.2, 1.3, 0.5, 0.45, cream);
  }
  // Narrow side windows light the vestibule.
  for (const side of [wall(f, p, [a, 0], [a, n]), wall(f, p, [b, n], [b, 0])]) {
    side.box(side.w / 2, top - 0.35, 0.35, side.w + 0.9, 0.4, 0.8, cream);
    sash(f, side, side.w / 2, 2.8, 1.7, 4.7, { cap: false, leaves: false });
  }
  if (!near(f)) return;
  stroke(pen, x - 2.15, 0.45, x - 2.15, 7.6, 0.12, 0.2, shade);
  stroke(pen, x + 2.15, 0.45, x + 2.15, 7.6, 0.12, 0.2, shade);
  for (const u of [-1.35, 0, 1.35]) for (const [y, h] of [[0.9, 2.3], [3.5, 0.7], [4.5, 2.6]]) {
    panel(pen, x + u, y, 0.1, 1.05, h, shade);
    panel(pen, x + u, y + 0.1, 0.12, 0.85, h - 0.2, 0xf4eedc);
  }
  panel(pen, x, 5.7, 0.2, 0.22, 0.9, iron);
  panel(pen, x - 1.85, 3.1, 0.2, 0.18, 0.8, iron);
  pen.box(x - 3.9, 5.6, 0.75, 0.5, 0.85, 0.5, iron);
  pen.box(x - 2.9, 0.3, 2.7, 0.1, 2.9, 0.1, iron);
  stroke(offset(pen, x - 2.9, 0, 2.7, -Math.PI / 2), -2.5, 3.6, 0, 3.15, 0, 0.1, iron);
}

function garden(f, pen) {
  if (far(f)) return;
  const [a, b] = vestibule.s, step = f.mobile || !near(f) ? 2.2 : 1.1;
  for (let x = 0.8, i = 0; x < width - 0.5; x += step, i++) {
    if (x > a - 1.4 && x < b + 1.4) continue;
    for (const [z, k] of [[1.5, 1.15], [3.1, 0.8]]) {
      const h = (1.75 + ((i * 7 + (z > 2 ? 3 : 0)) % 5) * 0.12) * k, g = green[(i + (z > 2 ? 1 : 0)) % 3];
      pen.box(x + (i % 2) * 0.2, -1.6, z, step * 1.25, h + 1.8, 1.7, g, 0, ((i % 5) - 2) * 0.22);
      if (near(f) && (i + (z > 2 ? 1 : 0)) % 3 === 0) pen.box(x, h + 0.15, z, 0.5, 0.35, 0.5, bloom[i % 3]);
    }
  }
}

function sides(f, p) {
  // West end: pink stucco between quoins, under the old gable.
  const west = wall(f, p, [0, -20.6], [0, 0]), w = west.w;
  west.form([[0, -1.5], [w, -1.5], [w, 27], [w / 2, 29.7], [0, 27]], 0.06, stucco);
  quoins(f, west, 0, 1);
  quoins(f, west, w, -1);
  for (const [y, h] of [[2.7, 5.3], [12.2, 5.1], [21, 4.2]]) sash(f, west, 10.6, y, 2.7, h, { cap: y < 20 });
  const east = wall(f, p, [width, 0], [width, -39.4]);
  quoins(f, east, 0, 1);
  for (const x of [6.3, 15, 26, 34]) for (const [y, h] of [[2.7, 5.3], [12.2, 5.1], [21, 4.2]]) sash(f, east, x, y, 2.8, h, { cap: y < 20 });
  // Rakes, and the parapet's return over both gables.
  for (const [pen, from] of [[west, 0], [east, 0]]) {
    const m = from + w / 2;
    stroke(pen, from, 26.8, m, 29.5, 0.3, 0.6, cream);
    stroke(pen, m, 29.5, from + w, 26.8, 0.3, 0.6, cream);
    pen.form([[from, 27.1], [from, 30], [from + w, 30], [from + w, 27.1], [m, 29.8]], -0.2, cream);
  }
  // Rear half of the house, with its nearly flat roof.
  const back = wall(f, p, [width, -39.5], [0, -39.5]), rear = wall(f, p, [0, -39.5], [0, -20.6]);
  for (const x of [5, 13.6]) for (const [y, h] of [[13.8, 4.6], [21, 4.2]]) sash(f, rear, x, y, 2.7, h, { cap: y < 20 });
  for (const x of [17.6, 27, 36.5, 46]) for (const [y, h] of [[14, 4.4], [21, 4]]) sash(f, back, x, y, 2.7, h, { cap: false });
  for (const x of [19, 34.4]) sash(f, back, x, 3.6, 2.7, 4.8, { cap: false });
  panel(back, 27, 1.7, 0.08, 4, 7.6, cream);
  panel(back, 27, 1.7, 0.12, 3, 6.9, shutter);
  back.box(27, -2, 1.2, 5, 3.6, 2.4, stone);
  for (const [pen, from, to] of [[back, 0, width], [rear, 0, rear.w], [east, w, 39.4]]) cornice(pen, from, to, eave, 0.6);
}

function wings(f, p) {
  // Screened porch at the west side, wrapping around the back corner.
  for (const [from, to, n] of [[[-9.6, -49.3], [-9.6, -25.6], 6], [[-9.6, -25.6], [0, -25.6], 3], [[11.6, -49.3], [-9.6, -49.3], 5], [[11.6, -39.5], [11.6, -49.3], 2]]) {
    const pen = wall(f, p, from, to), w = pen.w;
    panel(pen, w / 2, 2.6, 0.07, w, 7.7, screen);
    pen.box(w / 2, -2, 0.1, w, 4.6, 0.25, cream);
    pen.box(w / 2, 10.3, 0.2, w + 0.3, 1.1, 0.5, cream);
    pen.box(w / 2, 11.4, 0.45, w + 0.9, 0.3, 1.1, cream);
    for (let i = 0; i <= n; i++) pen.box((w * i) / n, 2.6, 0.12, 0.4, 7.7, 0.3, cream);
    if (near(f)) pen.box(w / 2, 5.4, 0.12, w, 0.22, 0.22, cream);
  }
  // Two-story gabled wing behind the east side.
  const east = wall(f, p, [55, -39.5], [55, -52.7]), west = wall(f, p, [39.3, -52.7], [39.3, -39.5]), north = wall(f, p, [55, -52.7], [39.3, -52.7]);
  for (const pen of [east, west]) {
    for (const [y, h] of [[2.7, 4.8], [11.2, 4]]) sash(f, pen, pen.w / 2, y, 2.6, h, { cap: false });
    cornice(pen, 0, pen.w, 17, 0.5);
  }
  for (const x of [4.2, 11.6]) for (const [y, h] of [[2.7, 4.8], [11.2, 4]]) sash(f, north, x, y, 2.5, h, { cap: false });
  for (const s of [-1, 1]) stroke(north, 7.9 + s * 8.1, 16.9, 7.9, 20.8, 0.25, 0.55, cream);
}

function stack(f, p) {
  const { s: [a, b], n: [back, front], top } = chimney, w = b - a, d = front - back;
  const pen = wall(f, p, [a, (back + front) / 2], [b, (back + front) / 2]);
  pen.box(w / 2, 26.5, 0, w, 6.3, d, cream);
  pen.box(w / 2, 32.8, 0, w + 0.7, 0.35, d + 0.7, flue);
  pen.box(w / 2, 33.15, 0, w + 0.35, 0.45, d + 0.35, flue);
  pen.box(w / 2, 33.6, 0, w - 0.25, top - 33.9, d - 0.25, 0x6c7178);
  // Projecting piers give the head its notched outline.
  if (!far(f)) for (let i = 0; i < 6; i++) pen.box(0.6 + (i * (w - 1.2)) / 5, 33.6, 0, 1, top - 33.6, d + 0.1, flue);
}

export function hooperHouse(f, p) {
  if (f.row !== 8798) return false;
  if (!f.front) return true;
  const front = wall(f, p, [0, 0], [width, 0]);
  for (const [i, x] of bays.entries()) {
    if (i !== 2) sash(f, front, x, 2.7, 2.9, 5.3);
    sash(f, front, x, i === 2 ? 12.4 : 12.2, 2.9, i === 2 ? 4.9 : 5.1);
    sash(f, front, x, 20.9, 2.8, 4.2, { cap: false, rows: 4 });
  }
  quoins(f, front, 0, 1);
  quoins(f, front, width, -1);
  cornice(front, -0.6, width + 0.6, eave);
  parapet(f, front);
  entry(f, p);
  garden(f, front);
  sides(f, p);
  wings(f, p);
  stack(f, p);
  return true;
}
