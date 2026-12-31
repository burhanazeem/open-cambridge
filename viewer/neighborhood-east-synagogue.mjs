// The former Beth Israel Synagogue on Columbia Street. Walls, gable and both
// pyramid roofs stay on the City survey, which agrees with the 2021 lidar.
import { arched, archTrim, offset, panel, stroke } from "./neighborhood-harvard-joinery.mjs";

const brick = 0xa2452f, light = 0xb25a40, dark = 0x74301f, stone = 0xcfc9b7, stoneDark = 0xada690, green = 0x1e4a3e, greenDark = 0x163a31;
const wood = 0x57302a, glass = 0x47555c, cornice = 0xd0d1c7, gutter = 0x35383a, slate = 0x666d71, slateDark = 0x5a6165, hollow = 0x1d1c1b, granite = 0xb2aea4;

// Survey feet from the middle: s runs southwest along the front, n runs out to Columbia Street.
const center = [4252, -3180], turn = (202.7 * Math.PI) / 180, S = [Math.sin(turn), Math.cos(turn)], E = [S[1], -S[0]];
const world = (s, n) => [center[0] + s * S[0] + n * E[0], center[1] + s * S[1] + n * E[1]];
export const front = { from: -13.9, to: 17.6, n: 35.6, eave: 37.9, ridge: 45.9 };
export const towers = [
  { from: -24.4, to: -11.9, n: 33.2, back: 18.7, eave: 46.7, peak: [-17.7, 26.2, 55.9] },
  { from: 14.9, to: 27.9, n: 33.4, back: 19, eave: 46.5, peak: [21.9, 26.1, 57] },
];

export const synagogue = {
  15860: {
    id: "495-8", name: "Former Beth Israel Synagogue", kind: "brick", tone: brick, floors: 3, use: "residential", bearing: 292.7, frontWidth: 31.4,
    sourceDate: "2010-04-14", sourcePeak: 57.001, sourceHeight: 57.4,
    blank: true, entry: false, upper: true, section: true, screenFinish: true, minH: 1.2, minW: 1, roof: slate,
    exteriorSource: {
      label: "Wikimedia Commons · Tim Pierce, 7 April 2010",
      url: "https://commons.wikimedia.org/wiki/File:Beth_Israel_Synagogue_Cambridge_MA.jpg",
    },
    exteriorNote: "A photograph guides the Columbia Street front and the south side of the taller tower. The other sides are estimated.",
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

// Round-headed sash. y is the sill, h the height to the top of the arch.
function round(f, pen, x, y, w, h, { color = wood, trim = light, bars = 1 } = {}) {
  const r = w / 2, spring = y + h - r;
  arched(pen, x, spring, 0.06, r + 0.14, r + 0.14, y, trim);
  arched(pen, x, spring, 0.09, r, r, y, color);
  arched(pen, x, spring, 0.12, r - 0.22, r - 0.22, y + 0.2, glass);
  if (!near(f)) return;
  for (let k = 1; k <= bars; k++) panel(pen, x, y + ((h - r) * k) / bars - 0.1, 0.15, w - 0.1, 0.2, color);
}
const sill = (pen, x, y, w, c = stone) => pen.box(x, y - 0.55, 0.15, w, 0.55, 0.5, c);

function square(f, pen, x, y, w, h) {
  panel(pen, x, y, 0.06, w + 0.3, h + 0.15, wood);
  if (near(f)) pen.glass(x, y + 0.2, 0.1, w - 0.2, h - 0.4);
  else panel(pen, x, y + 0.2, 0.1, w - 0.2, h - 0.4, glass);
  if (near(f)) panel(pen, x, y + h / 2 - 0.1, 0.16, w, 0.2, wood);
}

// A pair of small arched windows on a shared stone column.
function pair(f, pen, x) {
  for (const k of [-1, 1]) {
    round(f, pen, x + k * 1.75, 6, 2.3, 4.7, { color: green, trim: stone, bars: 2 });
    if (!far(f)) archTrim(pen, x + k * 1.75, 9.55, 0.2, 1.3, 1.3, 0.5, stone);
  }
  if (far(f)) return;
  pen.box(x, 6, 0.3, 0.75, 2.7, 0.6, stone);
  pen.box(x, 8.7, 0.3, 1.15, 0.9, 0.75, stone);
  sill(pen, x, 6, 7.4);
}

const belts = (f, pen, l, r, gap) => {
  const run = (a, b, y, h, d, c) => b - a > 0.1 && pen.box((a + b) / 2, y, d / 2 - 0.05, b - a, h, d, c);
  const parts = gap ? [[l, gap[0]], [gap[1], r]] : [[l, r]];
  for (const [a, b] of parts) { run(a, b, 3.9, 0.45, 0.35, stone); run(a, b, 9.4, 0.4, 0.3, stone); }
};

// The eaves of a tower: white frieze, brackets, gutter and a roof that oversails.
function eaves(f, pen, y) {
  pen.box(pen.w / 2, y - 1.3, 0.1, pen.w + 0.4, 1.3, 0.35, cornice);
  pen.box(pen.w / 2, y - 0.25, 0.85, pen.w + 3.4, 0.25, 1.7, cornice);
  pen.box(pen.w / 2, y - 0.1, 1.65, pen.w + 3.5, 0.4, 0.25, gutter);
  if (near(f)) for (let k = 0, n = 8; k < n; k++) pen.box((pen.w * (k + 0.5)) / n, y - 1, 0.65, 0.5, 0.75, 1, cornice);
}

function tower(f, p, t, tall) {
  const { from, to, n, back, eave, peak } = t, ring = [[from, n], [to, n], [to, back], [from, back]];
  const pens = ring.map((q, i) => wall(f, p, q, ring[(i + 1) % 4]));
  for (const pen of pens) eaves(f, pen, eave);
  // Slate pyramid over the City's own, out to the gutters.
  const pen = wall(f, p, [0, 0], [1, 0]), o = 1.75, edge = [[from - o, eave, n + o], [to + o, eave, n + o], [to + o, eave, back - o], [from - o, eave, back - o]];
  edge.forEach((q, i) => pen.form([q, edge[(i + 1) % 4], [peak[0], peak[2] + 0.35, peak[1]]], 0, i % 2 ? slateDark : slate, "plan"));
  // Slate courses.
  if (near(f)) for (let k = 1; k < 14; k++) {
    const u = k / 14, v = u + 0.012, at = ([X, Y, Z], g) => [X + (peak[0] - X) * g, Y + (peak[2] + 0.35 - Y) * g + 0.05, Z + (peak[1] - Z) * g];
    edge.forEach((q, i) => { const r = edge[(i + 1) % 4]; pen.form([at(q, u), at(r, u), at(r, v), at(q, v)], 0, 0x4d5458, "plan"); });
  }
  pen.box(peak[0], peak[2] - 0.2, peak[1], 0.9, 0.9, 0.9, slateDark);
  // Front: paired windows, a tall slit and three windows under the eaves.
  const face = pens[0], x = face.w / 2;
  belts(f, face, tall ? 2.7 : 0, tall ? face.w : face.w - 2);
  const mid = tall ? x + 0.9 : x - 0.8;
  pair(f, face, mid);
  round(f, face, mid, 16.3, 2.1, 16.2, { bars: 5 });
  if (!far(f)) {
    sill(face, mid, 16.3, 4);
    for (const k of [-1.4, 1.4]) face.box(mid + k, 15, 0.12, 0.6, 0.8, 0.45, stone);
  }
  trio(f, face, mid, true);
  const side = tall ? pens[1] : pens[3], c = side.w / 2;
  trio(f, side, c, false);
  round(f, side, c + 0.6, 17.6, 2.3, 15.2, { bars: 4 });
  if (!far(f)) {
    sill(side, c + 0.6, 17.6, 3.6);
    square(f, side, c + 3.2, 2.9, 2.6, 3.7);
    side.box(c + 3.2, 6.6, 0.1, 3.8, 1, 0.35, stone);
    sill(side, c + 3.2, 2.9, 3.4);
  }
  // The faces above the main roof.
  for (const i of tall ? [2, 3] : [1, 2]) trio(f, pens[i], pens[i].w / 2, false);
}

function trio(f, pen, x, columns) {
  for (const k of [-2.3, 0, 2.3]) {
    if (columns) round(f, pen, x + k, 41.3, 1.6, 3.8, { trim: stone }); else square(f, pen, x + k, 41.3, 1.35, 3.6);
  }
  if (far(f)) return;
  sill(pen, x, 41.3, 7.4);
  if (!columns) return pen.box(x, 45, 0.1, 6.8, 0.35, 0.3, stone);
  for (const k of [-1.15, 1.15]) { pen.box(x + k, 41.3, 0.25, 0.5, 2.3, 0.5, stone); pen.box(x + k, 43.6, 0.25, 0.8, 0.7, 0.65, stone); }
}

function entrance(f, pen, x) {
  const r = 7.4, y = 8.2;
  // Deep round arch: stone ring, brick reveal, then the green doors inside.
  arched(pen, x, y, 0.06, r + 1.2, r + 1.2, 6.6, stone);
  arched(pen, x, y, 0.1, r + 0.35, r + 0.35, -1, dark);
  arched(pen, x, y, 0.14, r - 0.5, r - 0.5, -1, hollow);
  if (!far(f)) archTrim(pen, x, y, 0.35, r + 0.35, r + 0.35, 0.85, stone);
  panel(pen, x, -0.6, 0.18, 2 * r - 1.1, 10.2, green);
  if (!far(f)) {
    // Fanlight in the shadow of the arch.
    arched(pen, x, 10.4, 0.2, 2.7, 2.7, 10, stoneDark);
    arched(pen, x, 10.4, 0.24, 2.2, 2.2, 10.2, hollow);
    pen.box(x, 9.4, 0.4, 2 * r - 1, 0.4, 0.5, greenDark);
    pen.box(x, 7.5, 0.7, 6.2, 0.7, 1.1, green);
    pen.box(x, 7.85, 1.27, 6.2, 0.1, 0.06, stone);
    for (const k of [-5.1, -1.7, 1.7, 5.1]) {
      panel(pen, x + k, 0, 0.24, 2.9, 7.2, greenDark);
      if (near(f)) pen.glass(x + k, 0.9, 0.28, 1.9, 5.8); else panel(pen, x + k, 0.9, 0.28, 1.9, 5.8, glass);
    }
    if (near(f)) {
      for (const k of [-3.4, 0, 3.4]) pen.box(x + k, -0.6, 0.3, 0.35, 8.1, 0.25, green);
      pen.sign(x, 7.05, 0.42, 1.3, 0.55, "238", null, 0xe8e4d6);
      // Beaded edge of the stone ring.
      for (let k = 0; k < 27; k++) { const a = (Math.PI * (k + 0.5)) / 27; pen.box(x + (r + 0.6) * Math.cos(a), y + (r + 0.6) * Math.sin(a) - 0.2, 0.42, 0.4, 0.4, 0.2, stoneDark); }
    }
    for (const k of [-1, 1]) pen.box(x + k * (r + 0.75), 5.9, 0.2, 1.1, 1, 0.55, stone);
  }
  pen.box(x, -0.8, 1.2, 15.5, 0.85, 2.6, granite);
  pen.box(x, -1.2, 2, 17, 0.75, 4, granite);
}

function gable(f, p) {
  const { from, to, n, eave, ridge } = front, pen = wall(f, p, [from, n], [to, n]), x = pen.w / 2;
  belts(f, pen, 0, pen.w, [x - 8.6, x + 8.6]);
  entrance(f, pen, x);
  for (const k of [-2, -1, 0, 1, 2]) round(f, pen, x + k * 3.9, 23, 2.3, 7.2);
  if (!far(f)) {
    sill(pen, x, 23, 18.6);
    // Carved panels over the arch.
    for (const k of [-8.6, 8.6]) { pen.box(x + k, 18.3, 0.08, 3, 2.7, 0.25, stone); if (near(f)) panel(pen, x + k, 18.7, 0.24, 2.2, 1.9, stoneDark); }
    // Rows of corbeled brick step up toward the middle.
    for (const [y, w] of [[31.4, 25], [32.8, 19], [34.2, 13]]) {
      pen.box(x, y, 0.1, w, 0.3, 0.3, light);
      if (near(f)) for (let i = 0, m = Math.round(w / 0.9); i < m; i++) pen.box(x + w * ((i + 0.5) / m - 0.5), y - 0.6, 0.1, 0.4, 0.6, 0.28, i % 2 ? light : dark);
    }
    square(f, pen, x, 36.4, 2.6, 3.6);
    sill(pen, x, 36.4, 4.2);
    pen.box(x, 40.05, 0.1, 4, 0.6, 0.3, stone);
  }
  // White raking cornice, with the roof carried out over it.
  const l = -0.6, r = pen.w + 0.6, top = ridge + 0.3, low = eave - 0.1;
  for (const [a, b, A, B] of [[l, low, x, top], [x, top, r, low]]) {
    stroke(pen, a, b - 0.9, A, B - 0.9, 0.3, 1.5, cornice);
    pen.form([[a, b, 1.7], [A, B, 1.7], [A, B, -1], [a, b, -1]].reverse(), 0, slate, "plan");
    pen.form([[a, b, 1.7], [A, B, 1.7], [A, B, -1], [a, b, -1]].map(([q, w, z]) => [q, w - 0.3, z]), 0, cornice, "plan");
    stroke(pen, a, b - 0.15, A, B - 0.15, 1.72, 0.4, cornice);
    if (near(f)) for (let i = 1; i < 9; i++) pen.box(a + ((A - a) * i) / 9, b + ((B - b) * i) / 9 - 1.35, 0.8, 0.5, 0.75, 1.1, cornice);
  }
}

// Plain sides and back, now flats: two rows of sash windows.
function sides(f, p) {
  if (far(f)) return;
  for (const [from, to, n, skip] of [[[28, 19], [28.1, -41], 6, [1, 2]], [[-24, -41], [-24.1, 18.7], 6, [5]], [[28.1, -41], [-24, -41], 5, []]]) {
    const pen = wall(f, p, from, to);
    for (let i = 0; i < n; i++) for (const y of [4, 13.5, 23.8]) {
      if (skip.includes(i) && y < 23) continue;
      const x = (pen.w * (i + 0.5)) / n;
      square(f, pen, x, y, 3, 5.6);
      sill(pen, x, y, 3.8);
    }
    if (n === 6) pen.box(pen.w / 2, 31.8, 0.4, pen.w, 0.7, 0.9, cornice);
  }
}

export function drawSynagogue(f, p) {
  if (f.row !== 15860) return false;
  if (!f.front) return true;
  towers.forEach((t, i) => tower(f, p, t, i === 1));
  gable(f, p);
  sides(f, p);
  return true;
}
