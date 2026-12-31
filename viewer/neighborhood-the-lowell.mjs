// The Lowell, wooden apartments of 1900 at 33 Lexington Avenue. Walls, bays and
// roof stay on the City model, which fills the corner porches. The drawing opens
// them. walk/NEIGHBORHOOD-WEST.md lists the estimates.
import { arched, archTrim, disk, offset, panel, rail } from "./neighborhood-harvard-joinery.mjs";
import { arcade } from "./shopfronts/arcade.mjs";

const olive = 0x67664f, shade = 0x55543f, white = 0xdad8cf, soft = 0xbfbdb3, glass = 0x47545b, sashColor = 0xcfcdc4, granite = 0x99968e, oak = 0x9c5a2a, oakDark = 0x6d3b1c, gold = 0xd9b04a, ceiling = 0xa9a89c, deck = 0x8f8d83, dark = 0x2c302e;

// Survey feet from the front wall: s runs south along Lexington Avenue, n runs out to it.
const center = [-7518, -331], turn = (166 * Math.PI) / 180, S = [Math.sin(turn), Math.cos(turn)], E = [S[1], -S[0]];
const world = (s, n) => [center[0] + s * S[0] + n * E[0], center[1] + s * S[1] + n * E[1]];
// Corners of the City model, left to right as seen from outside.
// prettier-ignore
export const outline = [
  [-27.2, 1.8], [-15.4, 1.6], [-11.9, 5], [-4.7, 4.9], [-0.9, 1.3], [15, 1], [19, 4.8], [26.3, 4.6], [29.1, 0.7], [41.2, 0.5],
  [41.1, -20.3], [38.6, -20.3], [38.5, -25.1], [34.8, -29.1], [33.3, -29.1], [33.2, -56.7], [36.5, -60], [36.5, -69.2], [32.8, -72.5], [32.4, -96.8],
  [-20.9, -96.5], [-20.8, -72.2], [-24.7, -68], [-24.7, -60], [-20.8, -55.7], [-20.3, -28.9], [-21.1, -28.9], [-25.8, -24.2], [-25.7, -20.2], [-27.6, -20.2],
];
export const top = 42;
export const floors = [[6.1, 6], [17.3, 5.8], [28.5, 5.7]];
// Porch decks, and the depth to which the drawing opens each corner.
export const decks = [3.9, 15.8, 26.9], porch = { depth: 10, head: 34.6 };

export const lowell = {
  8638: {
    id: "242-62", name: "The Lowell", kind: "wood", tone: olive, floors: 3, use: "residential", bearing: 256, frontWidth: 14.4,
    sourceDate: "2010-04-14", sourcePeak: 47.992, sourceHeight: 44.8,
    blank: true, entry: false, upper: true, section: true, screenFinish: true, minH: 1.2, minW: 1, roof: 0x5d6164,
    exteriorSource: {
      label: "Wikimedia Commons · Daderot, 13 February 2010",
      url: "https://commons.wikimedia.org/wiki/File:The_Lowell,_33_Lexington_Avenue,_Cambridge,_MA_-_pano-1.jpg",
    },
    exteriorNote: "One photograph guides the Lexington Avenue front. The sides, the back and the depth of the corner porches are estimated.",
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

function sash(f, pen, x, y, h, w = 2.5) {
  panel(pen, x, y, 0.13, w, h, far(f) ? glass : sashColor);
  if (far(f)) return;
  if (!near(f)) return panel(pen, x, y + 0.2, 0.16, w - 0.4, h - 0.4, glass);
  pen.glass(x, y + 0.2, 0.16, w - 0.4, h - 0.4);
  panel(pen, x, y + h / 2 - 0.1, 0.22, w, 0.2, sashColor);
}
// White casing and sill. The second floor carries a molded hood.
function cased(f, pen, x, i, w = 2.5, hood = i === 1) {
  const [y, h] = floors[i];
  if (!far(f)) {
    panel(pen, x, y - 0.1, 0.09, w + 0.9, h + 0.55, white);
    pen.box(x, y - 0.35, 0.12, w + 1.2, 0.28, 0.4, white);
    if (hood) for (const [d, a, q, g] of [[0.45, 0.5, 1, 0.35], [0.95, 0.3, 1.4, 0.6], [1.25, 0.25, 1.8, 0.9]]) pen.box(x, y + h + d, 0.1, w + q, a, g, white);
  }
  sash(f, pen, x, y, h, w);
}

// Horizontal moldings, with ends that meet round an outer corner.
function bands(f, pen, l = 0, r = pen.w, turns = [true, true], door = false) {
  const row = (y, h, z, d, c) => { const e = d * 0.45, a = l - (turns[0] ? e : 0), b = r + (turns[1] ? e : 0); pen.box((a + b) / 2, y, z, b - a, h, d, c); };
  row(15, 0.8, 0.25, 0.8, white);
  row(34.8, 2, 0.08, 0.4, white);
  row(40.4, 0.7, 0.6, 1.6, white);
  row(41.1, 0.75, 1, 2.6, white);
  row(41.85, 0.25, 1, 2.7, shade);
  if (far(f)) return;
  row(12.9, 0.55, 0.05, 0.35, white);
  if (!door) row(3.3, 0.45, 0.05, 0.4, shade);
  row(39.2, 0.25, 0.2, 0.6, white);
  if (!near(f)) return;
  const n = Math.round((r - l) / 0.62);
  for (let k = 0; k < n; k++) pen.box(l + ((r - l) * (k + 0.5)) / n, 39.5, 0.3, 0.34, 0.5, 0.5, white);
  const m = Math.max(1, Math.round((r - l) / 2.6));
  for (let k = 0; k < m; k++) pen.box(l + ((r - l) * (k + 0.5)) / m, 40.35, 1, 0.5, 0.6, 2.1, soft);
}

// A fluted Ionic shaft, flat against the wall or standing free.
function shaft(f, pen, x, z, y, h, w, round = false) {
  pen.box(x, y, z, w + 0.45, 0.6, w * (round ? 1 : 0.35) + 0.4, white);
  if (round) pen.column(x, y + 0.6, z, w, h - 1.6, white);
  else pen.box(x, y + 0.6, z, w, h - 1.6, 0.4, white);
  pen.box(x, y + h - 0.35, z, w + 0.6, 0.35, w * (round ? 1 : 0.35) + 0.5, white);
  const face = z + (round ? w / 2 : 0.2);
  if (far(f)) return;
  for (const d of [-1, 1]) {
    disk(pen, x + d * (w / 2 + 0.05), y + h - 0.75, face + 0.12, 0.42, white, near(f) ? 14 : 8);
    if (near(f)) disk(pen, x + d * (w / 2 + 0.05), y + h - 0.75, face + 0.15, 0.2, soft, 10);
  }
  pen.box(x, y + h - 1, z, w, 0.65, w * (round ? 0.9 : 0.35) + 0.2, white);
  if (near(f) && !round) for (const d of [-0.3, -0.1, 0.1, 0.3]) panel(pen, x + d * w, y + 1, face + 0.02, w * 0.07, h - 2.4, soft);
}

function balusters(f, pen, l, r, y, z) {
  const x = (l + r) / 2, w = r - l;
  pen.box(x, y + 0.3, z, w, 0.22, 0.4, white);
  pen.box(x, y + 2.45, z, w, 0.28, 0.5, white);
  if (far(f)) return;
  const n = Math.round(w / (near(f) ? 0.55 : 1.1));
  for (let k = 0; k < n; k++) pen.box(l + (w * (k + 0.5)) / n, y + 0.5, z, 0.24, 1.95, 0.24, white);
}

// A pediment whose two halves roll inward to scrolls beside a middle post.
function scrolls(f, pen, x, y, half, rise, z, thick, depth) {
  const curve = [[1, 0], [0.8, 0.13], [0.62, 0.5], [0.46, 0.82], [0.32, 0.98], [0.2, 0.9]];
  for (const d of [-1, 1]) {
    const at = ([a, b]) => [x + d * a * half, y + b * rise], back = [...curve.map(at), [x + d * 0.1 * half, y + rise * 0.5], [x + d * 0.1 * half, y]];
    pen.form(d > 0 ? back.reverse() : back, z - 0.05, olive);
    for (let i = 1; i < curve.length; i++) rail(pen, ...at(curve[i - 1]), ...at(curve[i]), z, thick, depth, white);
    if (far(f)) continue;
    const [a, b] = at([0.24, 0.78]);
    disk(pen, a, b, z + depth / 2 + 0.05, thick * 0.95, white, 14);
    disk(pen, a, b, z + depth / 2 + 0.08, thick * 0.4, soft, 10);
    disk(pen, x + d * half * 0.24, y + rise * 0.42, z + depth / 2, thick * 0.8, white, 14);
  }
  pen.box(x, y, z, thick * 1.1, rise * 0.92, depth, white);
}

// The entrance bay between the two bays.
function middle(f, pen) {
  const x = pen.w / 2, k = 0.0306;
  bands(f, pen, 0, pen.w, [false, false], true);
  for (const d of [-1, 1]) {
    shaft(f, pen, x + d * 4.45, 0.2, 16.1, 18.7, 1.35);
    for (const i of [1, 2]) cased(f, pen, x + d * 1.62, i, 1.85, false);
  }
  // Pediment over the paired windows, then the large one on the roof.
  pen.box(x, 23.6, 0.35, 6.9, 0.4, 0.8, white);
  scrolls(f, pen, x, 24, 3.3, 3, 0.35, 0.4, 0.6);
  scrolls(f, pen, x, top, 6.4, 6.4, 1.3, 0.95, 1.3);
  // Portico.
  pen.box(x, 14.9, 0.8, 12.6, 0.9, 1.7, white);
  pen.box(x, 13.6, 0.6, 11.7, 1.3, 1.2, olive);
  pen.box(x, 13, 0.65, 11.9, 0.6, 1.3, white);
  for (const d of [-1, 1]) {
    pen.box(x + d * 4.45, 10.6, 0.6, 2.7, 2.4, 1.2, white);
    for (const s of [3.75, 5.1]) pen.column(x + d * s, 3.6, 0.75, 0.75, 7, white);
    pen.box(x + d * 4.45, 3, 0.7, 2.5, 0.7, 1.3, white);
    if (far(f)) continue;
    disk(pen, x + d * 4.45, 11.8, 1.23, 0.75, soft, 14);
    disk(pen, x + d * 4.45, 11.8, 1.25, 0.5, white, 12);
    // Oval window at either side.
    const oval = (a, b, z, c) => pen.form(Array.from({ length: 18 }, (_, i) => [x + d * 6.45 + a * Math.cos((i * Math.PI) / 9), 9.4 + b * Math.sin((i * Math.PI) / 9)]), z, c);
    oval(1, 2.75, 0.22, white);
    oval(0.65, 2.1, 0.26, glass);
    for (const e of [-1, 1]) pen.box(x + d * 6.45, 9.4 + e * 2.65 - 0.25, 0.24, 0.45, 0.6, 0.25, white);
  }
  // Door, side lights and fan light.
  panel(pen, x, 1.5, 0.12, 5.7, 7.8, white);
  arched(pen, x, 9.3, 0.12, 2.85, 2.7, 9.3, white);
  arched(pen, x, 9.4, 0.2, 2.35, 2.1, 9.4, dark);
  panel(pen, x, 1.5, 0.2, 2.75, 7.3, oak);
  for (const d of [-1, 1]) panel(pen, x + d * 1.95, 4.1, 0.2, 0.65, 4.7, glass);
  if (!far(f)) {
    archTrim(pen, x, 9.4, 0.26, 2.35, 2.1, 0.4, white);
    pen.box(x, 8.9, 0.25, 6.2, 0.4, 0.5, white);
    panel(pen, x, 5.2, 0.24, 1.9, 1.8, dark);
    pen.sign(x, 10.3, 0.26, 3, 0.75, "LOWELL", null, gold);
    pen.sign(x, 9.55, 0.26, 0.9, 0.7, "33", null, gold);
  }
  if (near(f)) for (const [a, b, h] of [[0.6, 7.3, 1.1], [0.6, 2.9, 1.9], [0, 2, 0.5]]) for (const d of a ? [-1, 1] : [0]) panel(pen, x + d * a, b, 0.23, a ? 0.95 : 2, h, oakDark);
  pen.box(x, -0.6, 1.4, 6.4, 2.1, 2.8, granite);
  pen.box(x, -0.8, 2.2, 6.4, 1.55, 4.2, granite);
}

// Three decks at each front corner, behind square piers below and tall columns above.
function corner(f, p, side) {
  const [a, b] = side < 0 ? [-27.2, -15.4] : [29.1, 41.2], n = side < 0 ? 1.7 : 0.6, d = porch.depth;
  const pen = wall(f, p, [a, n], [b, n]), flank = side < 0 ? wall(f, p, [a, n - d], [a, n]) : wall(f, p, [b, n], [b, n - d]);
  const x = pen.w / 2, out = side < 0 ? 0 : pen.w, inn = pen.w - out, wide = pen.w - 0.1;
  // Walls, floors and ceilings of the opened corner.
  pen.box(x, decks[0], -d, wide, porch.head - decks[0], 0.3, olive);
  pen.box(inn, decks[0], -d / 2, 0.3, porch.head - decks[0], d, olive);
  for (const [i, y] of decks.entries()) {
    pen.box(x, y - (i === 2 ? 0.9 : 0.4), -d / 2, wide, i === 2 ? 0.9 : 0.4, d, deck);
    if (i === 1) pen.box(x, 12.9, -d / 2, wide, 2.5, d, ceiling);
  }
  pen.box(x, porch.head, -d / 2, wide, 0.3, d, ceiling);
  const back = offset(pen, 0, 0, -d + 0.15), inside = offset(pen, inn, 0, -d / 2, side < 0 ? -Math.PI / 2 : Math.PI / 2);
  for (const y of decks) {
    if (!far(f)) panel(back, x, y, 0.06, 3.7, 7.6, white);
    panel(back, x, y, 0.1, 3, 7.2, far(f) ? glass : dark);
    if (near(f)) { back.glass(x, y + 0.9, 0.14, 2.3, 5.8); panel(inside, 0, y + 2.2, 0.2, 3.3, 5.9, white); inside.glass(0, y + 2.6, 0.24, 2.4, 5); }
  }
  for (const [q, l, r] of [[pen, 0, pen.w], [flank, 0, d]]) {
    q.box((l + r) / 2, 13, 0.02, r - l, 2, 0.3, olive);
    q.box((l + r) / 2, 25.9, 0.05, r - l, 1.05, 0.35, white);
    for (const y of decks) balusters(f, q, l + 0.7, r - 0.7, y, -0.35);
    if (!far(f)) { panel(q, (l + r) / 2, -0.6, 0.14, r - l - 1.6, 3.4, shade); if (near(f)) for (let k = 0; k < 5; k++) panel(q, (l + r) / 2, 0 + k * 0.6, 0.16, r - l - 1.6, 0.12, dark); }
  }
  bands(f, pen, 0, pen.w, [side < 0, side > 0]);
  for (const [c, z, lone] of [[out + (side < 0 ? 0.85 : -0.85), -0.75, true], [inn + (side < 0 ? -0.75 : 0.75), -0.4, false], [out + (side < 0 ? 0.85 : -0.85), -d + 0.9, true]]) {
    pen.box(c, -1.5, z, 1.7, 5.2, 1.5, granite);
    pen.box(c, decks[0], z, 1.3, 7.8, 1.1, white);
    if (!far(f)) { panel(pen, c, decks[0] + 0.8, z + 0.57, 0.7, 5.8, olive); pen.box(c, 11.6, z, 1.8, 1.3, 1.5, white); }
    shaft(f, pen, c, z, decks[1], porch.head - decks[1], 1.25, lone);
  }
}

function plain(f, pen, turns) {
  bands(f, pen, 0, pen.w, turns);
  const w = pen.w, n = w < 4 ? 0 : w < 9.4 ? 1 : w < 18 ? 2 : w < 30 ? 3 : 6;
  for (let k = 0; k < n; k++) for (const i of floors.keys()) cased(f, pen, (w * (k + 0.5)) / n, i, w < 6 ? 2.1 : 2.6);
  if (!far(f)) pen.box(w / 2, -2, 0.02, w, 5.3, 0.25, granite);
  if (near(f)) for (let k = 0; k < n; k++) panel(pen, (w * (k + 0.5)) / n, 0.7, 0.18, 2.3, 1.9, dark);
}

export function drawLowell(f, p) {
  if (f.row !== 8638) return false;
  // Open the solid corner porches between the lowest deck and the ceiling.
  const x = f.X + (f.w * f.u) / 2 - center[0], y = f.Y + (f.w * f.v) / 2 - center[1], s = x * S[0] + y * S[1], n = x * E[0] + y * E[1];
  const open = (l, r) => { f.recess = arcade(f, top, [[-Infinity, l, 0], [l, r, null, porch.head, decks[0]], [r, Infinity, 0]].filter(([a, b]) => b > a)); };
  if (Math.abs(s + 21.3) < 1 && Math.abs(n - 1.7) < 1) open(-Infinity, Infinity);
  else if (Math.abs(s - 35.1) < 1 && Math.abs(n - 0.6) < 1) open(-Infinity, Infinity);
  else if (Math.abs(s + 27.4) < 1 && Math.abs(n + 9.2) < 1.5) open(f.w - porch.depth, Infinity);
  else if (Math.abs(s - 41.1) < 1 && Math.abs(n + 9.9) < 1.5) open(-Infinity, porch.depth);
  if (!f.front) return true;
  const N = outline.length, cross = (a, b, c) => (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
  for (let i = 0; i < N; i++) {
    const a = outline[i], b = outline[(i + 1) % N], turns = [cross(outline[(i + N - 1) % N], a, b) < 0, cross(a, b, outline[(i + 2) % N]) < 0];
    if (i === 0) corner(f, p, -1);
    else if (i === 8) corner(f, p, 1);
    else if (i === 4) middle(f, wall(f, p, a, b));
    else if (i === 9) { bands(f, wall(f, p, a, b), 0, 20.8, turns); plain(f, wall(f, p, [a[0], a[1] - porch.depth], b), [false, true]); }
    else if (i === N - 1) { bands(f, wall(f, p, a, b), 0, 22, turns); plain(f, wall(f, p, a, [b[0], b[1] - porch.depth]), [true, false]); }
    else plain(f, wall(f, p, a, b), turns);
  }
  return true;
}
