// The Lovell Block, 1853 Massachusetts Avenue. Its walls stay on the City
// survey. The stepped front parapet and the rooftop billboard follow the 2021
// laser survey, which has both and the City model does not.
import { arc, arched, offset, panel, stroke } from "./neighborhood-harvard-joinery.mjs";

const brick = 0xa04f39, dark = 0x7d3b2b, light = 0xb0604a, stone = 0xb7a672, stoneDark = 0x948457, black = 0x2b2b2d, cap = 0x4a4a4b;
const frame = 0x4d443a, glass = 0x4a565d, white = 0xe9e6dc, steel = 0x5b5148, red = 0xb3262e, blue = 0x2b4d9b;

// Survey feet from the middle: s runs south along the avenue, n runs out to it.
const center = [-1907.6, 3580.4], turn = (167.7 * Math.PI) / 180, S = [Math.sin(turn), Math.cos(turn)], E = [S[1], -S[0]];
export const corners = { nw: [-35.3, 33.7], sw: [35, 33.7], se: [36.7, -32.3], ne: [-35.4, -32.3] };
export const eaves = { front: 42.3, back: 38.9 }, crown = 44.5, piers = [19.9, 50.2];
export const billboard = { s: -30.3, n: [-24.5, 25], y: [48, 60.3] };

export const lovell = {
  11834: {
    id: "112-1", name: "Lovell Block", kind: "brick", tone: brick, floors: 3, use: "shop", bearing: 257.7, frontWidth: 70.3,
    sourceDate: "2010-04-14", sourcePeak: 51.01, sourceHeight: 59.9,
    blank: true, entry: false, upper: true, section: true, screenFinish: true, minH: 3, minW: 1.5, roof: 0x55595b,
    exteriorSource: {
      label: "Wikimedia Commons · Beyond My Ken, 14 August 2017",
      url: "https://commons.wikimedia.org/wiki/File:Lovell_Block_1853_Mass_Ave_Cambridge_from_southwest.jpg",
    },
    exteriorNote: "Photographs guide the avenue front and the south side. Shops are shown as in 2017. The north and back walls are estimated.",
  },
};

const far = (f) => f.dist > (f.mobile ? 180 : 330);
const near = (f) => f.dist < (f.mobile ? 80 : 170);
function wall(f, p, from, to) {
  const spot = ([s, n]) => {
    const x = center[0] + s * S[0] + n * E[0] - f.X, y = center[1] + s * S[1] + n * E[1] - f.Y;
    return [x * f.u + y * f.v, x * f.v - y * f.u];
  };
  const [x, z] = spot(from), [X, Z] = spot(to), pen = offset(p, x, 0, z, Math.atan2(z - Z, X - x));
  pen.w = Math.hypot(X - x, Z - z);
  return pen;
}

const second = 16.9, third = 28.4, tall = [6.6, 6.3];

// A dark-framed sash. Arched heads rise above the frame's square top.
function window(f, pen, x, y, w, h, rise = 0) {
  if (rise) arched(pen, x, y + h, 0.09, w / 2, rise, y + h - 0.05, frame);
  panel(pen, x, y, 0.09, w, h, frame);
  if (!near(f)) return panel(pen, x, y + 0.2, 0.12, w - 0.5, h - 0.4, glass);
  pen.glass(x, y + 0.2, 0.13, w - 0.55, h - 0.35);
  if (rise) arched(pen, x, y + h, 0.12, w / 2 - 0.25, rise - 0.2, y + h - 0.2, glass);
  pen.box(x, y + h / 2 - 0.12, 0.16, w - 0.3, 0.26, 0.16, frame);
  pen.box(x, y - 0.32, 0.18, w + 0.5, 0.34, 0.5, 0x6b5b49);
}

function avenue(f, p) {
  const pen = wall(f, p, corners.nw, corners.sw), mid = pen.w / 2, [a, b] = piers, ends = [[0, a], [b, pen.w]];
  // Raised middle parapet between two piers with pale pyramid caps.
  pen.box(mid, eaves.front - 0.3, -0.55, b - a, crown - eaves.front + 0.3, 1.1, brick);
  pen.box(mid, crown, -0.5, b - a, 0.35, 1.4, cap);
  for (const [l, r] of ends) pen.box((l + r) / 2, eaves.front - 0.15, -0.35, r - l + 0.4, 0.75, 1.5, cap);
  for (const x of piers) {
    pen.box(x, 15.9, 0.1, 1.7, 29.6, 0.7, 0x93452f);
    pen.box(x, 45.5, -0.2, 2.1, 0.45, 1.9, white);
    if (!far(f)) for (const [y, k] of [[45.95, 1.6], [46.25, 1], [46.5, 0.45]]) pen.box(x, y, -0.2, k, 0.3, k, white);
  }
  // Stone courses.
  for (const [l, r] of ends) for (const [y, h] of [[16.2, 0.55], [27.75, 0.65], [37.4, 0.95]]) pen.box((l + r) / 2, y, 0.05, r - l - 0.6, h, 0.35, stone);
  for (const [y, h] of [[23.55, 0.95], [27.75, 0.55], [37.4, 0.9]]) pen.box(mid, y, 0.06, b - a - 1.7, h, 0.35, stone);
  const wing = [4.6, 10.5, 16.4], side = [...wing, ...wing.map((x) => pen.w - x)];
  for (const x of side) {
    window(f, pen, x, second, 3.1, tall[0]);
    window(f, pen, x, third, 3.1, tall[1]);
    if (!far(f)) pen.box(x, third + tall[1], 0.08, 4.4, 1.05, 0.35, stone);
  }
  for (const s of [-1, 1]) {
    for (const [d, w] of [[11.7, 2.3], [7.3, 2.9], [2.9, 2.3]]) {
      window(f, pen, mid + s * d, second, w, tall[0]);
      window(f, pen, mid + s * d, third, w, tall[1], d === 7.3 ? 0.7 : 0);
      if (!far(f) && d !== 7.3) pen.box(mid + s * d, third + tall[1], 0.08, w + 1.5, 1.05, 0.35, stone);
    }
    if (near(f)) pen.form([...arc(mid + s * 7.3, third + tall[1], 2.15, 1.45, 8), ...arc(mid + s * 7.3, third + tall[1], 1.5, 0.75, 8).reverse()], 0.07, dark);
  }
  if (!far(f)) details(f, pen, mid, ends, side);
  pediment(f, pen, mid);
  shops(f, pen);
}

// Patterned brickwork: stone and brick keystones, corbels and slanted courses.
function details(f, pen, mid, ends, side) {
  const [a, b] = piers;
  for (const s of [0, 3]) for (const k of [0, 1]) {
    const x = (side[s + k] + side[s + k + 1]) / 2;
    pen.form([[x - 1.45, 21.6], [x + 1.45, 21.6], [x + 1.45, 23.4], [x + 0.75, 25.5], [x - 0.75, 25.5], [x - 1.45, 23.4]], 0.07, stone);
    panel(pen, x, 22.4, 0.09, 1.15, 2.2, light);
  }
  for (const x of [side[0] - 2.1, side[2] + 2, side[5] - 2, side[3] + 2.1]) pen.form([[x - 0.55, 21.6], [x + 0.55, 21.6], [x + 0.45, 24.6], [x - 0.45, 24.6]], 0.07, stone);
  if (!near(f)) return;
  // Slanted brick between the floors, fanning over the windows.
  for (const [l, r] of ends) for (let i = 0; i < 15; i++) {
    const x = l + 1.6 + ((r - l - 3.2) * i) / 14, lean = (x - (l + r) / 2) * 0.05;
    stroke(pen, x, 25.7, x + lean, 27.6, 0.045, 0.09, dark);
  }
  // Corbel tables: blocks hung below the wings' cornice, zigzags in the middle.
  for (const [l, r] of ends) {
    for (let i = 0, n = 8; i < n; i++) {
      const x = l + 1.5 + ((r - l - 3) * (i + 0.5)) / n;
      pen.box(x, 39, 0.1, 1.25, 1.7, 0.3, brick);
      for (const [y, w] of [[38.6, 0.8], [40.7, 1.6]]) pen.box(x, y, 0.1, w, 0.4, 0.3, dark);
    }
    pen.box((l + r) / 2, 41.1, 0.1, r - l - 1.5, 0.3, 0.35, dark);
  }
  for (let i = 0; i < 12; i++) {
    const x = a + 1.6 + ((b - a - 3.2) * (i + 0.5)) / 12;
    for (const [y, w] of [[25, 0.7], [25.5, 1.1], [26, 1.5]]) pen.box(x, y, 0.12, w, 0.5, 0.35, i % 2 ? brick : dark);
  }
  pen.box(mid, 26.5, 0.12, b - a - 1.8, 0.5, 0.45, light);
}

// The date stone under a wide brick arch, with quarter lights at both ends.
function pediment(f, pen, mid) {
  const y = 38.3, n = near(f) ? 27 : 1;
  arched(pen, mid, y, 0.05, 8.6, 4.35, y - 0.02, light);
  for (let i = 0; i < n; i++) {
    const g = n > 1 ? 0.008 : 0, s = (Math.PI * i) / n + g, e = (Math.PI * (i + 1)) / n - g, key = n > 1 && [0, 6, 7, 13, 19, 20, 26].includes(i);
    pen.form([...arc(mid, y, 10, 5.5, n > 1 ? 2 : 18, s, e), ...arc(mid, y, 8.6, 4.35, n > 1 ? 2 : 18, e, s)], 0.1, key ? stone : dark);
  }
  if (far(f)) return;
  for (const s of [-1, 1]) {
    const light = [[mid + s * 4.9, y + 0.15], [mid + s * 8.1, y + 0.15], [mid + s * 7.3, y + 1.9], [mid + s * 4.9, y + 3.2]];
    pen.form(s > 0 ? light : light.toReversed(), 0.12, 0x3f4d58);
    if (near(f)) {
      for (const d of [5.7, 6.5, 7.3]) panel(pen, mid + s * d, y + 0.15, 0.14, 0.1, 2.9 - (d - 4.9) * 0.55, white);
      for (const k of [0.9, 1.7]) panel(pen, mid + s * 6.1, y + k, 0.14, 2.4, 0.1, white);
    }
  }
  pen.box(mid, y + 0.55, 0.12, 8.8, 1.55, 0.35, stone);
  pen.box(mid, y + 2.1, 0.15, 9.2, 0.3, 0.45, stoneDark);
  pen.form([[mid - 1.6, y + 2.4], [mid + 1.6, y + 2.4], [mid + 2.1, y + 3.75], [mid - 2.1, y + 3.75]], 0.14, stone);
  if (!near(f)) return;
  pen.sign(mid, y + 2.55, 0.16, 2.8, 1.05, "1882", null, 0x5d5231, 0, 0, 0);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) pen.box(mid + s * (1.4 + i * 0.85), y + 0.85, 0.33, 0.5, 0.85, 0.12, stoneDark);
  // Honeycomb brick in both shoulders.
  for (const s of [-1, 1]) for (let r = 0; r < 7; r++) for (let c = 0; c < 9; c++) {
    const x = 5.9 + c * 0.9 + (r % 2) * 0.45, h = y + 1.9 + r * 0.52, d = Math.hypot(x / 10.4, (h - y) / 5.9);
    if (x < 13.6 && d > 1) panel(pen, mid + s * x, h, 0.06, 0.4, 0.27, 0x52261c);
  }
}

function shops(f, pen) {
  // Dark cornice around the whole ground floor.
  const w = pen.w;
  pen.box(w / 2, 14.3, 0.35, w + 0.8, 0.9, 0.8, black);
  pen.box(w / 2, 15.2, 0.5, w + 1.2, 0.75, 1.15, black);
  const openings = [[2.2, 13, 2.9], [16.4, 26, 2.9], [36.6, 49, 3.1], [59.8, 68, 3.1]];
  pen.box(13.8, 9.9, 0.15, 25.8, 4.4, 0.5, black);
  pen.box(52.6, 9.9, 0.15, 33.6, 4.4, 0.5, black);
  for (const [l, r, y] of openings) {
    const x = (l + r) / 2, h = 9.9 - y;
    panel(pen, x, y, 0.09, r - l, h, black);
    if (near(f)) for (const s of [-1, 1]) pen.glass(x + (s * (r - l)) / 4, y + 0.25, 0.13, (r - l) / 2 - 0.4, h - 0.35, 1);
    else panel(pen, x, y + 0.25, 0.12, r - l - 0.6, h - 0.4, glass);
    if (!far(f)) pen.box(x, y - 0.35, 0.2, r - l + 0.5, 0.4, 0.5, black);
  }
  // Recessed shop doors.
  for (const [x, wide] of [[14.7, 3.2], [53.6, 5.4]]) {
    panel(pen, x, 0, 0.09, wide, 9.9, 0x242426);
    panel(pen, x + 0.2, 0.5, 0.13, Math.min(3, wide - 0.4), 7.4, 0x3b464c);
    if (near(f)) { panel(pen, x + 1.3, 3.2, 0.2, 0.15, 1.3, 0xb9bbb8); pen.box(x, 7.9, 0.15, wide - 0.2, 0.25, 0.2, 0x55585a); }
  }
  // Striped brick and stone piers.
  for (const [x, wide] of [[0.9, 1.8], [27.6, 2.1], [34.7, 2.1], [49.9, 1.5], [58.1, 2.4], [w - 0.9, 1.8]]) {
    pen.box(x, -1.5, 0.12, wide, 11.4, 0.5, brick);
    if (!far(f)) for (const y of [0, 2, 5.7, 7.9]) pen.box(x, y - (y ? 0 : 1.5), 0.14, wide + 0.06, y ? 0.8 : 2, 0.56, stone);
  }
  // The arched stair door under a carved stone hood.
  const x = 31.15;
  pen.box(x, 11.7, 0.35, 8.4, 2.9, 1, stone);
  pen.box(x, 14.4, 0.7, 9, 1.3, 1.7, stone);
  arched(pen, x, 8.8, 0.08, 2.5, 1.7, 0, 0x33291f);
  arched(pen, x, 8.8, 0.12, 2.1, 1.35, 8.75, 0x55626a);
  panel(pen, x, 0.2, 0.12, 3.9, 8.1, 0xa89a80);
  panel(pen, x, 3, 0.15, 2.9, 4.6, 0x515c60);
  if (near(f)) {
    pen.form([...arc(x, 8.8, 3.4, 2.7, 14), ...arc(x, 8.8, 2.5, 1.7, 14).reverse()], 0.1, dark);
    for (const s of [-1, 1]) for (const [y, k] of [[11.2, 0.6], [12, 1], [12.9, 1.5]]) pen.box(x + s * 3.7, y, 0.7, 0.9, 1, k, stoneDark);
    panel(pen, x, 5.2, 0.17, 2.9, 0.16, 0xa89a80);
    // Ribbed panels behind the lettering.
    for (const [l, r] of [[1.2, 26.4], [36, 69.2]]) for (let k = l; k < r; k += 0.75) panel(pen, k, 10, 0.415, 0.07, 3.1, 0x414144);
  }
  if (far(f)) return;
  pen.box(12.4, 11.35, 0.5, 19.4, 2.9, 0.35, 0xf2f0e8);
  for (const k of [1.9, 24]) pen.box(k, 11.35, 0.48, 3.2, 2.9, 0.3, 0x1c1c1e);
  pen.sign(12.4, 12.45, 0.69, 18.8, 1.7, "COMMONWEALTH LOCK CO.", null, 0x111111, 0, 0, 0);
  pen.sign(12.4, 11.45, 0.69, 17, 1, "WHOLESALE LOCKSMITH SUPPLIES", null, 0x111111, 0, 0, 0);
  pen.sign(53, 10.7, 0.44, 11, 1.8, "Bank of America", null, 0xf4f3ee, 0, 0, 0);
  flag(pen, 60.6, 10.6, 0.46, 1);
}

function flag(pen, x, y, z, k) {
  for (let i = 0; i < 3; i++) {
    const d = i * 0.68 * k;
    pen.form([[x - 1.6 * k, y + d], [x + 0.3 * k, y + d - 0.15 * k], [x + 0.9 * k, y + 0.42 * k + d], [x - 1 * k, y + 0.5 * k + d]], z, i ? red : blue);
    pen.form([[x + 0.45 * k, y + d - 0.15 * k], [x + 2 * k, y + d - 0.5 * k], [x + 2.6 * k, y + d + 0.1 * k], [x + 1.05 * k, y + 0.42 * k + d]], z, i === 2 ? red : blue);
  }
}

// Plain brick sides, with stone lintels and the cornice carried around.
function plain(f, pen, windows, y0, y1) {
  pen.box(pen.w / 2, 14.6, 0.2, pen.w + 0.3, 1.2, 0.55, black);
  const cope = [[-0.2, y0 - 0.3], [pen.w + 0.2, y1 - 0.3], [pen.w + 0.2, y1 + 0.55], [-0.2, y0 + 0.55]];
  pen.form(cope, 0.35, cap);
  pen.form([[-0.2, y0 + 0.55, 0.35], [pen.w + 0.2, y1 + 0.55, 0.35], [pen.w + 0.2, y1 + 0.55, -0.9], [-0.2, y0 + 0.55, -0.9]], 0, cap, "plan");
  for (const x of windows) for (const [y, h] of [[second, tall[0]], [third, tall[1]]]) {
    window(f, pen, x, y, 2.6, h);
    if (!far(f)) { pen.box(x, y + h, 0.06, 3.7, 1, 0.28, stone); pen.box(x, y - 0.6, 0.08, 3.4, 0.5, 0.35, stone); }
  }
}

function sides(f, p) {
  const south = wall(f, p, corners.sw, corners.se);
  plain(f, south, [4.2, 16.4, 23.1, 32.8, 42.6, 54, 60.5], eaves.front, eaves.back);
  // A shallow brick addition at the bank's side.
  south.box(38.3, -2, 1.7, 22.6, 10.4, 3.4, brick);
  south.box(38.3, 8.4, 1.8, 23.4, 1.1, 4, black);
  if (!far(f)) {
    south.box(12.4, 10.2, 0.45, 13.6, 2, 0.5, brick);
    south.sign(11.6, 10.4, 0.72, 11.6, 1.6, "Bank of America", null, 0xf4f3ee, 0, 0, 0);
    flag(south, 19, 10.5, 0.74, 0.75);
    south.box(5, 2.6, 0.2, 3.4, 5.8, 0.25, 0x24443a);
    south.sign(5, 6.4, 0.34, 2.6, 0.8, "PARKING", null, 0xf4f3ee, 0, 0, 0);
    for (const x of [25.4, 52]) south.box(x, -1.8, 4.6, 0.7, 5, 0.7, 0xb06a2f);
  }
  const north = wall(f, p, corners.ne, corners.nw);
  plain(f, north, [5.5, 12, 23.4, 33.2, 42.9, 49.6, 61.8], eaves.back, eaves.front);
  const back = wall(f, p, corners.se, corners.ne);
  plain(f, back, [6, 15, 24, 35, 47, 56, 65], eaves.back, eaves.back);
}

function sign(f, p) {
  const { s, n: [c, d], y: [low, high] } = billboard, pen = wall(f, p, [s, c], [s, d]), x = pen.w / 2, h = high - low;
  pen.box(x, low, 0, pen.w, h, 0.5, steel);
  panel(pen, x, low + 0.7, 0.27, pen.w - 1.4, h - 1.4, 0xd8dad6);
  for (const [y, k] of [[low, 0.7], [high - 0.7, 0.7]]) panel(pen, x, y, 0.3, pen.w, k, 0xa33a35);
  for (const k of [0.35, pen.w - 0.35]) panel(pen, k, low, 0.3, 0.7, h, 0xa33a35);
  for (let i = 0; i < 5; i++) {
    const k = 3 + (i * (pen.w - 6)) / 4;
    pen.box(k, 40, -0.6, 0.5, high - 40, 0.5, steel);
    pen.box(k, 40, -5.4, 0.45, high - 41.2, 0.45, steel);
    if (far(f)) continue;
    for (const [q, r] of [[42, 50], [50, 58]]) pen.form([[k, q, -5.4], [k, r, -0.6], [k, r + 0.45, -0.6], [k, q + 0.45, -5.4]], 0, steel, "side");
    if (near(f)) for (const [q, r] of [[42, 50], [50, 58]]) pen.form([[k + 0.05, q, -5.4], [k + 0.05, q + 0.45, -5.4], [k + 0.05, r + 0.45, -0.6], [k + 0.05, r, -0.6]], 0, steel, "side");
  }
  if (!far(f)) for (const y of [47, 52, 58.8]) pen.box(x, y, -5.4, pen.w - 4, 0.35, 0.35, steel);
}

export function drawLovell(f, p) {
  if (f.row !== 11834) return false;
  if (!f.front) return true;
  avenue(f, p);
  sides(f, p);
  sign(f, p);
  return true;
}
