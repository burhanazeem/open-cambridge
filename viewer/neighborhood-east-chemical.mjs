// The B&B Chemical Company building at 784 Memorial Drive. The City model fills
// the space below the entrance canopy and stands about 3 to 7 ft too tall. The near
// display keeps its outline, opens the canopy and takes heights from the 2021 lidar.
import { arc, offset, panel, stroke } from "./neighborhood-harvard-joinery.mjs";

const white = 0xd0d1cd, frame = 0x55534d, cap = 0x4a4844, stone = 0xc9c3b2, concrete = 0xb3aea2, glass = 0x5a6c78, block = 0x8fa09f, blockLine = 0x73827f, black = 0x26282a, steel = 0x8e9494, step = 0xdcdcd7, unit = 0xc3c5c2;

// Survey feet from the middle: s runs south along Memorial Drive, n runs out to it.
const center = [-850, -6665], turn = (173.4 * Math.PI) / 180, S = [Math.sin(turn), Math.cos(turn)], E = [S[1], -S[0]];
const world = (s, n) => [center[0] + s * S[0] + n * E[0], center[1] + s * S[1] + n * E[1]];
export const outline = { north: -140.4, south: 139, front: 35.5, recess: [-37.2, 29.4], back: 28.4, tower: [-19.2, 17.7] };
// City height, then the height in the 2021 lidar.
export const levels = [[18.3, 13.9], [39, 32], [47, 42.8], [55.1, 52.3], [55.9, 54.6], [57.7, 54.3], [76.6, 74]];
const mid = -0.75, lobby = { n: 29, r: 17 }, slab = [13.9, 15.3];

export const chemical = {
  4021: {
    id: "681-13", name: "B&B Chemical Company building · 784 Memorial Drive", kind: "brick", tone: white, floors: 4, use: "office", bearing: 263.5, frontWidth: 109.7,
    sourceDate: "2010-04-14", sourcePeak: 76.63, sourceHeight: 74.6, displayShape: finish,
    blank: true, entry: false, upper: true, section: true, screenFinish: true, minH: 1, minW: 1, roof: 0xdedfda,
    shapeNote: "The City model fills the space below the entrance canopy and stands about 3 to 7 ft too tall. The illustration keeps its outline, opens the canopy and takes heights from the 2021 laser survey.",
    exteriorSource: {
      label: "Wikimedia Commons · Daderot, 28 December 2009",
      url: "https://commons.wikimedia.org/wiki/Category:B_%26_B_Chemical_Company_building",
    },
    exteriorNote: "Photographs guide the Memorial Drive front and the north corner. The south end and the back are estimated.",
  },
};

// Move the City's own corners. Leave any other survey as it was.
function finish(shape, { base }) {
  if (shape.vertices.length !== 357 || shape.index.length !== 585) return shape;
  const vertices = shape.vertices.slice();
  for (let i = 0; i < vertices.length; i += 3) {
    const X = vertices[i] - center[0], Y = vertices[i + 1] - center[1], h = vertices[i + 2] - base;
    const s = X * S[0] + Y * S[1], n = X * E[0] + Y * E[1], level = levels.find(([old]) => Math.abs(old - h) < 0.6);
    if (level) vertices[i + 2] = base + level[1];
    if (h > 18.6 || n < 37 || s < -38 || s > 30) continue;
    // The canopy's edge becomes the curved lobby wall behind it.
    const side = Math.abs(s - mid), a = Math.atan2(n - 33, s - mid);
    [vertices[i], vertices[i + 1]] = side > 28 ? world(s, outline.back) : side > 21 ? world(mid + 16.4 * Math.sign(s), outline.back) : world(mid + 16.4 * Math.cos(a), lobby.n + 16.4 * Math.sin(a));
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

// A level surface that shows from above and from below.
function flat(pen, points, y, color) {
  for (const way of [points, [...points].reverse()]) pen.form(way.map(([x, z]) => [x, y, z]), 0, color, "plan");
}

// A strip of steel windows with four panes each, edge to edge.
export const ribbons = [[20.2, 5.9], [31.6, 5.9]];
function ribbon(f, pen, l, r, y, h, z = 0) {
  const w = r - l, n = Math.max(1, Math.round(w / 4.35)), u = w / n;
  panel(pen, (l + r) / 2, y, z + 0.06, w, h, frame);
  if (far(f)) return panel(pen, (l + r) / 2, y + 0.3, z + 0.1, w - 0.6, h - 0.6, glass);
  pen.box((l + r) / 2, y - 0.25, z + 0.12, w, 0.3, 0.3, frame);
  for (let i = 0; i < n; i++) {
    const x = l + (i + 0.5) * u;
    if (near(f)) pen.glass(x, y + 0.25, z + 0.1, u - 0.35, h - 0.5);
    else panel(pen, x, y + 0.25, z + 0.1, u - 0.35, h - 0.5, glass);
    if (i) pen.box(l + i * u, y, z + 0.14, 0.32, h, 0.2, frame);
    if (near(f)) for (let k = 1; k < 4; k++) panel(pen, x, y + (h * k) / 4 - 0.07, z + 0.16, u - 0.3, 0.14, frame);
  }
}

// Glass block below the wings, with small steel windows set into it.
function blocks(f, pen, l, r, windows) {
  const w = r - l, x = (l + r) / 2;
  panel(pen, x, 2.6, 0.06, w, 11.3, block);
  pen.box(x, -1.5, 0.1, w, 4.1, 0.4, white);
  if (near(f)) {
    for (let y = 3.6; y < 13.8; y += 1) panel(pen, x, y, 0.08, w, 0.06, blockLine);
    if (!f.mobile) for (let k = 1; k < w; k++) panel(pen, l + k, 2.6, 0.08, 0.06, 11.3, blockLine);
  }
  if (far(f)) return;
  for (const c of windows) {
    panel(pen, c, 7, 0.12, 4, 5.4, frame);
    if (near(f)) { pen.glass(c, 7.35, 0.16, 3.3, 4.7); panel(pen, c, 9.6, 0.2, 3.4, 0.2, frame); } else panel(pen, c, 7.35, 0.16, 3.3, 4.7, glass);
  }
}
const coping = (pen, y, l = 0, r = pen.w) => pen.box((l + r) / 2, y - 0.2, 0.05, r - l + 0.5, 0.4, 0.75, cap);
// The canopy runs on as a thin shelf over the ground floor.
function shelf(pen, l, r, d = 2.4) {
  pen.box((l + r) / 2, slab[0], d / 2, r - l, 0.9, d, stone);
  pen.box((l + r) / 2, slab[0] + 0.9, d / 2 + 0.1, r - l, 0.5, d + 0.2, cap);
}

function wings(f, p) {
  const { north, south, front, recess } = outline;
  for (const [l, r] of [[north, recess[0]], [recess[1], south]]) {
    const pen = wall(f, p, [l, front + (l === north ? 0.35 : 0)], [r, front + (l === north ? 0.1 : 0.2)]), n = 5;
    for (const [y, h] of ribbons) ribbon(f, pen, 0.2, pen.w - 0.2, y, h);
    blocks(f, pen, 0, pen.w, Array.from({ length: n }, (_, i) => (pen.w * (i + 0.5)) / n));
    shelf(pen, l === north ? -2.4 : -1, l === north ? pen.w + 1 : pen.w + 2.4);
    coping(pen, 42.8);
  }
  // The short returns beside the entrance, and the two ends.
  for (const [from, to] of [[[recess[0], 35.5], [recess[0], 28.4]], [[recess[1], 28.4], [recess[1], 35.5]]]) {
    const pen = wall(f, p, from, to);
    for (const [y, h] of ribbons) ribbon(f, pen, 0.2, pen.w - 0.1, y, h);
    coping(pen, 42.8);
  }
  for (const [from, to] of [[[south, 35.6], [south, -16.8]], [[-140.5, -17], [-140.4, 35.8]]]) {
    const pen = wall(f, p, from, to);
    for (const [y, h] of ribbons) ribbon(f, pen, 0.2, pen.w - 0.2, y, h);
    blocks(f, pen, 0, pen.w, [0.2, 0.5, 0.8].map((k) => k * pen.w));
    shelf(pen, 0, pen.w);
    coping(pen, 42.8);
  }
}

function back(f, p) {
  if (far(f)) return;
  const spans = [
    [[139, -16.8], [52, -15.7], 42.8, 0], [[52, -49.4], [-52.6, -50.3], 54.3, 1], [[-52.6, -50.3], [-78.6, -50.5], 42.8, 0],
    [[-78.6, -50.5], [-78.5, -17.2], 42.8, 0], [[-78.5, -17.2], [-140.5, -17], 42.8, 0],
  ];
  for (const [from, to, top, tall] of spans) {
    const pen = wall(f, p, from, to);
    for (const [y, h] of [[5.5, 5.4], ...ribbons, ...(tall ? [[44, 5.4]] : [])]) ribbon(f, pen, 2, pen.w - 2, y, h);
    coping(pen, top);
  }
}

// Roman numerals: strokes as [foot, head] across a figure one unit wide.
const I = (x) => [[x, x]], V = (x) => [[x, x - 0.28], [x, x + 0.28]], X = (x) => [[x - 0.26, x + 0.26], [x + 0.26, x - 0.26]];
export const numerals = [
  [...X(-0.32), ...I(0.12), ...I(0.42)], I(0), [...I(-0.18), ...I(0.18)], [...I(-0.32), ...I(0), ...I(0.32)], [...I(-0.35), ...V(0.15)], V(0), [...V(-0.15), ...I(0.35)],
  [...V(-0.3), ...I(0.15), ...I(0.42)], [...V(-0.42), ...I(0), ...I(0.24), ...I(0.48)], [...I(-0.35), ...X(0.12)], X(0), [...X(-0.12), ...I(0.35)],
];
export const clock = { y: 61.2, r: 5.2 };
function clockFace(f, pen) {
  const at = (a, r, x) => [mid + r * Math.sin(a) + x * Math.cos(a), clock.y + r * Math.cos(a) - x * Math.sin(a)];
  for (const [i, strokes] of numerals.entries()) {
    const a = (i * Math.PI) / 6;
    if (!near(f)) { stroke(pen, ...at(a, 3.9, 0), ...at(a, 5.2, 0), 0.35, 0.6, black); continue; }
    for (const [foot, head] of strokes) stroke(pen, ...at(a, 3.9, foot * 1.1), ...at(a, 5.2, head * 1.1), 0.4, 0.17, black);
  }
  for (const [a, r, w] of [[(4.75 / 12) * Math.PI * 2, 2.6, 0.22], [Math.PI * 1.5, 4, 0.16]]) stroke(pen, ...at(a, -0.8, 0), ...at(a, r, 0), 0.5, w, steel);
}

function tower(f, p, pen) {
  const [l, r] = outline.tower, z = outline.back, w = r - l;
  pen.box((l + r) / 2, 73.8, z + 0.05, w + 0.5, 0.4, 0.75, cap);
  for (const [a, b] of [[outline.recess[0], l], [r, outline.recess[1]]]) {
    pen.box((a + b) / 2, 52.1, z + 0.05, b - a, 0.4, 0.75, cap);
    const x = a < 0 ? l - 2.15 : r + 2.15;
    tall(f, pen, x, slab[1], 36.6, 3.9, 17, z);
  }
  // The upper floor is set back over both wings.
  for (const [a, b, x] of [[-78.3, outline.recess[0], -41.5], [outline.recess[1], 76.4, 33.7]]) {
    pen.box((a + b) / 2, 52.1, z + 0.05, b - a, 0.4, 0.75, cap);
    if (!far(f)) ribbon(f, pen, x - 2.2, x + 2.2, 45, 5.2, z);
  }
  // Curved glass over the stair.
  const n = far(f) ? 4 : 8, curve = arc(0, 0, 5.9, 5.9, n, 0, Math.PI).map(([x, y]) => [mid + x, z + 0.5 + y]).reverse();
  for (let i = 1; i < curve.length; i++) {
    const [a, b] = [curve[i - 1], curve[i]];
    if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 0.1) continue;
    const q = wall(f, p, a, b);
    tall(f, q, q.w / 2, slab[1], 38.6, q.w, 18, 0);
  }
  flat(pen, curve, 54.9, cap);
  for (let i = 1; i < curve.length; i++) {
    const [a, b] = [curve[i - 1], curve[i]];
    if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 0.1) continue;
    const q = wall(f, p, a, b);
    q.box(q.w / 2, 53.9, 0.1, q.w + 0.15, 1, 0.5, cap);
  }
  clockFace(f, offset(pen, 0, 0, z));
}
function tall(f, pen, x, y, h, w, rows, z) {
  panel(pen, x, y, z + 0.06, w, h, frame);
  if (near(f)) pen.glass(x, y + 0.2, z + 0.1, w - 0.5, h - 0.4);
  else panel(pen, x, y + 0.2, z + 0.1, w - 0.5, h - 0.4, glass);
  if (!far(f)) for (let k = 1; k < rows; k++) panel(pen, x, y + (h * k) / rows - 0.08, z + 0.15, w, 0.16, frame);
}

function entrance(f, p, pen) {
  const { recess, back: z } = outline, edge = outline.front + 2.4;
  // Canopy: one flat slab, half an oval in front.
  const oval = arc(mid, edge, 25, 53.6 - edge, far(f) ? 12 : 28, 0, Math.PI);
  const plan = [[recess[1], z], [recess[1], edge], ...oval, [recess[0], edge], [recess[0], z]].filter((q, i, all) => !i || Math.hypot(q[0] - all[i - 1][0], q[1] - all[i - 1][1]) > 0.05);
  flat(pen, plan, slab[1], unit);
  flat(pen, plan, slab[0], 0x9b9a94);
  const rim = [...plan].reverse().slice(1, -1);
  for (let i = 1; i < rim.length; i++) {
    const q = wall(f, p, rim[i - 1], rim[i]);
    q.box(q.w / 2, slab[0], -0.15, q.w + 0.12, 0.9, 0.3, stone);
    q.box(q.w / 2, slab[0] + 0.9, -0.05, q.w + 0.16, 0.5, 0.5, cap);
  }
  if (far(f)) return;
  // The curved lobby: brick in the middle, windows around both sides.
  const spot = (d) => { const a = (d * Math.PI) / 180; return [mid + lobby.r * Math.sin(a), lobby.n + lobby.r * Math.cos(a)]; };
  const stops = [-90, -82, -67, -52, -37, -22, -11, 11, 22, 37, 52, 67, 82, 90];
  for (let i = 1; i < stops.length; i++) {
    const q = wall(f, p, spot(stops[i - 1]), spot(stops[i])), m = Math.abs(stops[i - 1] + stops[i]) / 2, open = m > 22 && m < 82;
    q.box(q.w / 2, -1.5, -0.2, q.w + 0.1, 15.4, 0.4, white);
    q.box(q.w / 2, -1.5, 0.05, q.w + 0.12, 2.7, 0.3, concrete);
    if (!open) continue;
    q.box(q.w / 2, 4.6, 0.1, q.w + 0.1, 0.4, 0.5, stone);
    panel(q, q.w / 2, 5, 0.06, q.w, 8.7, frame);
    q.glass(q.w / 2, 5.25, 0.1, q.w - 0.4, 8.2);
    if (near(f)) for (let k = 1; k < 5; k++) panel(q, q.w / 2, 5 + k * 1.74 - 0.08, 0.15, q.w, 0.16, frame);
  }
  const door = offset(pen, mid, 0, lobby.n + lobby.r * Math.cos((11 * Math.PI) / 180));
  door.box(0, 0.9, 0.2, 8.3, 10.9, 0.7, stone);
  panel(door, 0, 1.2, 0.6, 6.6, 9.4, black);
  if (near(f)) {
    for (const x of [-1.6, 1.6]) {
      door.glass(x, 1.6, 0.65, 2.6, 2.3); door.glass(x, 4.4, 0.65, 2.6, 3.8);
      door.box(x * 0.18, 4, 0.8, 0.1, 1.3, 0.15, steel);
    }
    door.glass(0, 8.7, 0.65, 6, 1.6);
    door.sign(0, 10.75, 0.6, 1.5, 0.7, "784", null, 0x6d675b);
    door.box(0, 12, 0.9, 1.1, 1.6, 1.1, black); door.box(0, 13.6, 0.9, 1.5, 0.2, 1.5, black);
  }
  for (const [k, w] of [[0, 15.5], [1, 12.5], [2, 10]]) door.box(0, -1 + k * 0.7, 1.2 + (6.6 - k * 1.7) / 2 - 0.6, w, 0.7, 6.6 - k * 1.7, step);
  for (const x of near(f) ? [-4.6, 4.6] : []) {
    door.box(x, 1, 1.4, 0.16, 3, 0.16, steel); door.box(x, -0.6, 5, 0.16, 2.6, 0.16, steel);
    door.form([[x, 3.9, 1.4], [x, 4.1, 1.4], [x, 2.1, 5.05], [x, 1.9, 5.05]], 0, steel, "side");
  }
  // Round windows beside the lobby.
  for (const x of [-28.4, 22.8]) {
    const ring = (r) => arc(x, 8, r, r, near(f) ? 28 : 14, 0, Math.PI * 2).slice(1);
    pen.form(ring(2.3), z + 0.15, frame);
    pen.form(ring(1.85), z + 0.2, glass);
    if (near(f)) { pen.box(x, 6.1, z + 0.24, 0.16, 3.8, 0.1, frame); pen.box(x, 7.92, z + 0.24, 3.8, 0.16, 0.1, frame); }
  }
}

// Rooftop equipment, simplified from the laser survey: [s, n, length, width, foot, top].
const equipment = [[-34, 1, 13, 9, 52.3, 61], [88, 12, 10, 14, 42.8, 45.5], [101, 10, 11, 5, 42.8, 45], [104, 1, 12, 4, 42.8, 45], [118, -2, 9, 5, 42.8, 45.5], [65, -40, 18, 10, 32, 38]];

export function drawChemical(f, p) {
  if (f.row !== 4021) return false;
  if (!f.front) return true;
  const pen = wall(f, p, [0, 0], [1, 0]);
  wings(f, p);
  back(f, p);
  tower(f, p, pen);
  entrance(f, p, pen);
  if (!far(f)) for (const [s, n, l, d, foot, top] of equipment) pen.box(s, foot, n, l, top - foot, d, unit);
  return true;
}
