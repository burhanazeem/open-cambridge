// The Conductor's Building on Bennett Alley. The City model is a plain block
// about 3 ft too tall. The near display keeps its outline and takes the roof
// and parapets from the 2021 laser survey.
import { arc, offset, panel } from "./neighborhood-harvard-joinery.mjs";

const brick = 0x8a4637, light = 0x9b5341, dark = 0x64332a, stone = 0xcfc8b6, stoneDark = 0xaaa392, granite = 0x9c9180, trim = 0x3b464d;
const glass = 0x47545c, cap = 0x4d443d, black = 0x1d1f21, steel = 0x6f777a, metal = 0x555b5c, membrane = 0xb9b9b4, green = 0x5c7a6d;

// Survey feet from the middle: s runs toward Bennett Street, n runs into the alley.
const center = [-2766.5, -1918], turn = (206 * Math.PI) / 180, S = [Math.sin(turn), Math.cos(turn)], E = [S[1], -S[0]];
const world = (s, n) => [center[0] + s * S[0] + n * E[0], center[1] + s * S[1] + n * E[1]];
// Corners from left to right, seen from outside, starting on Mount Auburn Street.
export const path = [[-72.2, -6.5], [-72.3, 6.4], [-52.7, 13.4], [52.9, 13.4], [71.7, 8], [72, -6.5], [-72.2, -6.5]];
export const levels = { roof: 28.4, alley: 29.3, garage: 30.1, end: 30.5, peak: 31.4 };

export const conductors = {
  16935: {
    id: "380-7", name: "Conductor's Building", kind: "brick", tone: brick, floors: 2, use: "shop", bearing: 296, frontWidth: 105.7,
    sourceDate: "2010-04-14", sourcePeak: 32.833, sourceHeight: 65.9, displayShape: finish,
    blank: true, entry: false, upper: true, section: true, screenFinish: true, minH: 3, minW: 1.5, roof: membrane,
    shapeNote: "The City model is a flat block about 3 ft taller than the building. The illustration keeps its outline and takes the roof and parapets from the 2021 laser survey.",
    exteriorSource: {
      label: "Wikimedia Commons · Pi.1415926535, 7 September 2026",
      url: "https://commons.wikimedia.org/wiki/File:Conductor's_Building_from_Bennett_Street,_September_2026.jpg",
    },
    exteriorNote: "Photographs guide the Bennett Street end and part of the alley side. The Mount Auburn Street end and the garage side are estimated.",
  },
};

// Leave any other survey as it was.
function finish(shape, { base }) {
  if (shape.vertices.length !== 36 || shape.index.length !== 60) return shape;
  const v = [], ix = [], face = (...points) => {
    const first = v.length / 3;
    for (const [[s, n], h] of points) v.push(...world(s, n), base + h);
    for (let i = 2; i < points.length; i++) ix.push(first, first + i - 1, first + i);
  };
  for (let i = 1; i < path.length; i++) face([path[i - 1], 0], [path[i], 0], [path[i], levels.roof], [path[i - 1], levels.roof]);
  face(...path.slice(1).map((q) => [q, levels.roof]));
  return { ...shape, vertices: Float32Array.from(v), index: Uint32Array.from(ix), triangles: ix.length / 3 };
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

function sash(f, pen, x, y, w, h, columns = 3) {
  panel(pen, x, y, 0.05, w, h, trim);
  if (!near(f)) return panel(pen, x, y + 0.25, 0.08, w - 0.5, h - 0.5, glass);
  pen.glass(x, y + 0.25, 0.08, w - 0.5, h - 0.5);
  pen.box(x, y + h / 2 - 0.12, 0.13, w - 0.2, 0.24, 0.16, trim);
  for (const s of [-1, 1]) pen.box(x + s * (w / 2 - 0.12), y, 0.12, 0.24, h, 0.24, trim);
  if (f.mobile) return;
  for (let c = 1; c < columns; c++) panel(pen, x + (w - 0.5) * (c / columns - 0.5), y + 0.25, 0.14, 0.09, h - 0.5, trim);
  for (const k of [0.27, 0.74]) panel(pen, x, y + h * k, 0.14, w - 0.4, 0.09, trim);
}

// A stone panel under an upper window, with a brick diamond where there is room.
function spandrel(f, pen, x, w, diamond) {
  pen.box(x, 14.95, 0.08, w, 2.6, 0.2, stone);
  pen.box(x, 17.55, 0.18, w + 0.3, 0.45, 0.45, stone);
  if (!far(f) && diamond) pen.form([[x, 15.35], [x + 0.65, 16.25], [x, 17.15], [x - 0.65, 16.25]], 0.21, brick);
  if (near(f)) for (const y of [14, 24.05]) for (let k = 0, n = Math.round(w / 0.4); k <= n; k++) panel(pen, x + w * (k / n - 0.5), y, 0.06, 0.3, 0.85, k % 2 ? light : brick);
}

const base = (f, pen, from = 0, to = pen.w) => {
  pen.box((from + to) / 2, -2, 0.2, to - from, 3, 0.6, granite);
  pen.box((from + to) / 2, 1, 0.15, to - from, 4.9, 0.45, stone);
  pen.box((from + to) / 2, 5.9, 0.25, to - from, 0.6, 0.6, stone);
};

// Corbeled brick under the stone parapet.
function crown(f, pen, top, l = 0, r = pen.w) {
  const x = (l + r) / 2, w = r - l;
  pen.box(x, 28, 0.02, w + 0.3, top - 28.35, 0.7, stone);
  pen.box(x, 28, 0.2, w + 0.5, 0.45, 0.85, stoneDark);
  pen.box(x, top - 0.35, 0.05, w + 0.5, 0.35, 1, cap);
  if (far(f)) return;
  pen.box(x, 27.45, 0.12, w, 0.55, 0.35, light);
  pen.box(x, 25.05, 0.05, w, 0.3, 0.16, light);
  if (near(f)) for (let k = 0, n = Math.round(w / 0.85); k < n; k++) pen.box(l + (w * (k + 0.5)) / n, 26.85, 0.12, 0.42, 0.6, 0.32, dark);
}

export const bays = 10;
function alley(f, p) {
  const pen = wall(f, p, path[2], path[3]), bay = pen.w / bays, mid = pen.w / 2;
  for (const [l, r] of [[0, 4.5 * bay - 2.9], [4.5 * bay + 2.9, 5.5 * bay - 2.9], [5.5 * bay + 2.9, pen.w]]) base(f, pen, l, r);
  crown(f, pen, levels.alley);
  for (let i = 0; i <= bays; i++) {
    const x = Math.min(pen.w - 1, Math.max(1, i * bay));
    pen.box(x, 6.5, 0.18, 2.3, 16.5, 0.45, brick);
    pen.box(x, 23, 0.25, 2.7, 0.65, 0.7, stone);
    if (near(f)) for (const s of [-0.65, 0.65]) panel(pen, x + s, 6.5, 0.42, 0.09, 16.5, dark);
  }
  for (let i = 0; i < bays; i++) {
    const x = (i + 0.5) * bay, center = i === 4 || i === 5;
    sash(f, pen, x, 18, 5.6, 5.7, 5);
    spandrel(f, pen, x, 5.6, i === 0 || i === bays - 1);
    if (!center) { sash(f, pen, x, 6.6, 5.6, 7.2, 5); continue; }
    // Paired doors under a glass canopy.
    panel(pen, x, 0.3, 0.4, 5.8, 13.4, trim);
    for (const s of [-1, 1]) panel(pen, x + s * 1.35, 0.9, 0.44, 2.3, 7, glass);
    panel(pen, x, 8.6, 0.44, 5, 4.6, glass);
  }
  pen.box(mid, 10.9, 2, 2 * bay - 2, 0.25, 4, steel);
  pen.box(mid, 11.15, 3.9, 2 * bay - 2, 0.35, 0.2, trim);
  if (far(f)) return;
  if (near(f)) for (const x of [mid - 7, mid, mid + 7]) pen.form([[x, 11.2, 3.8], [x, 14.4, 0.4], [x, 14.55, 0.4], [x, 11.35, 3.8]], 0, trim, "side");
  // Double-faced clock on a bracket over the doors.
  const clock = offset(p, 0, 0, 0, 0), [X, Y] = world(0, 13.4 + 3.4), x = X - f.X, y = Y - f.Y, a = x * f.u + y * f.v, z = x * f.v - y * f.u;
  pen.box(mid, 20, 1.6, 0.3, 0.35, 3.2, black);
  pen.box(mid, 18.6, 0.6, 0.5, 3.4, 0.5, black);
  for (const [yaw, k] of [[Math.PI / 2, 1], [-Math.PI / 2, -1]]) {
    const dial = offset(clock, a, 20.2, z, yaw), ring = (r) => arc(0, 0, r, r, near(f) ? 28 : 14, 0, Math.PI * 2).slice(1);
    dial.form(ring(1.95), 0.42, black);
    dial.form(ring(1.6), 0.46, 0xf4f1e6);
    if (!near(f)) continue;
    for (let i = 0; i < 12; i++) { const t = (Math.PI * i) / 6; dial.form([[1.2, -0.05], [1.45, -0.05], [1.45, 0.05], [1.2, 0.05]].map(([u, v]) => [u * Math.cos(t) - v * Math.sin(t), u * Math.sin(t) + v * Math.cos(t)]), 0.48, black); }
    for (const [t, r, w] of [[2.1, 0.8, 0.08], [0.5, 1.2, 0.06]]) dial.form([[0, -w], [r, -w], [r, w], [0, w]].map(([u, v]) => [u * Math.cos(t) - v * Math.sin(t), u * Math.sin(t) + v * Math.cos(t)]), 0.5, black);
  }
  clock.box(a, 18.75, z, 0.8, 2.9, 2.9, black);
  if (near(f)) for (let i = 1; i < bays; i++) if (i !== 5) { pen.box(i * bay, 7.6, 0.75, 0.55, 1.1, 0.6, 0x51585b); }
}

// The angled wall at each end: a door, a tall blank stone panel and a window.
function angle(f, p, from, to, mirror) {
  const pen = wall(f, p, from, to), k = pen.w / 19.56, at = (x) => (mirror ? pen.w - x * k : x * k), door = at(14.4);
  const [l, r] = mirror ? [door + 2, pen.w] : [0, door - 2];
  base(f, pen, l, r);
  base(f, pen, ...(mirror ? [0, door - 2] : [door + 2, pen.w]));
  crown(f, pen, levels.alley);
  for (const [x, w] of [[1.1, 2.2], [18.5, 2.1]]) pen.box(at(x), 6.5, 0.12, w, 20.3, 0.3, brick);
  sash(f, pen, at(4.7), 6.6, 3.1, 7.2);
  sash(f, pen, at(4.7), 18, 3.1, 6);
  spandrel(f, pen, at(4.7), 3.1, true);
  pen.box(at(9.4), 6.5, 0.05, 2.8, 17.6, 0.2, stone);
  sash(f, pen, door, 18, 3.6, 6, 4);
  spandrel(f, pen, door, 3.6, true);
  panel(pen, door, -0.5, 0.06, 4, 14.3, trim);
  panel(pen, door, 0.2, 0.1, 2.9, 7.3, 0x2b373c);
  panel(pen, door, 9.6, 0.1, 3.2, 3.9, 0x20282c);
  pen.box(door, 8.6, 1.7, 5, 0.2, 3.4, steel);
  if (!near(f)) return;
  panel(pen, door + 1.1, 3, 0.16, 0.12, 1.5, 0xb7b9b5);
  for (const s of [-2.3, 2.3]) pen.form([[door + s, 8.7, 3.2], [door + s, 11, 0.2], [door + s, 11.12, 0.2], [door + s, 8.82, 3.2]], 0, trim, "side");
  for (const x of [1.4, 9.4, 17.9]) pen.box(at(x), 7.4, 0.6, 0.55, 1.1, 0.6, 0x51585b);
}

function end(f, p, from, to, bennett) {
  const pen = wall(f, p, from, to), w = pen.w, mid = w / 2;
  base(f, pen);
  // Raised blocks at the corners and a low gable between them.
  crown(f, pen, levels.end - 0.45);
  for (const x of [0.75, w - 0.75]) { pen.box(x, 28, 0.05, 1.9, levels.end - 28.35, 0.95, stone); pen.box(x, levels.end - 0.35, 0.05, 2.1, 0.35, 1.2, cap); }
  pen.form([[1.6, 28.6], [w - 1.6, 28.6], [w - 1.6, 30], [mid, levels.peak - 0.3], [1.6, 30]], 0.42, stone);
  for (const s of [-1, 1]) {
    const a = [mid, levels.peak], b = [mid + s * (mid - 1.6), 30.2], [l, r] = s < 0 ? [b, a] : [a, b];
    pen.form([[l[0], l[1] - 0.3, 0.5], [r[0], r[1] - 0.3, 0.5], [r[0], r[1], 0.5], [l[0], l[1], 0.5]], 0, cap);
    pen.form([[l[0], l[1], 0.5], [r[0], r[1], 0.5], [r[0], r[1], -0.5], [l[0], l[1], -0.5]], 0, cap, "plan");
  }
  for (const x of [1, w - 1]) pen.box(x, 6.5, 0.12, 2, 20.3, 0.3, brick);
  for (const x of [4.2, w - 3.9]) {
    sash(f, pen, x, 6.6, 2.6, 7.2);
    sash(f, pen, x, 18, 2.6, 6);
    pen.box(x, 17.55, 0.18, 3, 0.45, 0.45, stone);
    if (near(f)) for (const y of [13.85, 24.05]) for (let k = 0; k < 8; k++) panel(pen, x - 1.4 + k * 0.4, y, 0.06, 0.3, 0.85, k % 2 ? light : brick);
  }
  if (far(f)) return;
  // Turned square of brick between the upper windows.
  for (const [r, c, z] of [[1.35, dark, 0.06], [1.12, light, 0.08], [0.75, dark, 0.1], [0.52, light, 0.12]]) pen.form([[mid, 26.1 - r], [mid + r, 26.1], [mid, 26.1 + r], [mid - r, 26.1]].map(([x, y]) => [x, y - 0.6]), z, c);
  if (!bennett) return;
  // The restaurant's upright sign, as in the 2026 photograph.
  pen.box(mid + 0.1, 9.6, 1.35, 0.35, 9.8, 1.7, green);
  for (const y of [11.2, 17.6]) pen.box(mid + 0.1, y, 0.45, 0.15, 0.15, 0.9, black);
  if (near(f)) for (const [yaw, z] of [[Math.PI / 2, 1.35], [-Math.PI / 2, 1.35]]) {
    const side = offset(pen, mid + 0.1, 0, z, yaw);
    for (const [i, letter] of [..."WUSONG ROAD"].entries()) if (letter !== " ") side.sign(0, 18.35 - i * 0.83, 0.2, 1, 0.8, letter, null, 0xe9ead9, 0, 0, 0);
  }
  pen.box(mid - 1.2, 4.7, 0.5, 2.2, 1.9, 0.25, black);
  if (near(f)) panel(pen, mid - 1.2, 5, 0.64, 1.7, 1.3, 0xd8c79a);
}

function garage(f, p) {
  const pen = wall(f, p, path[5], path[6]);
  pen.box(pen.w / 2, levels.roof - 0.2, -0.3, pen.w, levels.garage - levels.roof - 0.1, 0.7, brick);
  pen.box(pen.w / 2, levels.garage - 0.35, -0.3, pen.w + 0.3, 0.35, 1.1, cap);
  if (far(f)) return;
  for (let i = 0; i < 12; i++) { const x = (pen.w * (i + 0.5)) / 12; sash(f, pen, x, 18, 3.4, 6); pen.box(x, 17.55, 0.18, 3.8, 0.45, 0.45, stone); }
}

function roof(f, p) {
  // [s, n, length, width, top] from the 2021 laser survey.
  for (const [s, n, l, d, top, color] of [[5.5, 3.5, 11, 8, 37.2, metal], [-12.5, 6, 10, 8, 35.3, 0x7b8182], [-10, -3, 20, 4, 34.4, 0xc3c5c1], [-26, 1.5, 9, 16, 31.7, 0xa9aca8], [-41, -2.6, 5, 3.4, 34.6, 0xc3c5c1], [24.5, 4, 4, 5, 32.1, 0xc3c5c1], [-53, 4, 5, 5, 31, 0xa9aca8], [18, 6, 4, 5, 31.8, 0xa9aca8]]) {
    const pen = wall(f, p, [s - 0.5, n], [s + 0.5, n]);
    pen.box(0.5, levels.roof, 0, l, top - levels.roof, d, color);
    if (near(f) && top > 35) for (let y = levels.roof + 0.8; y < top - 0.3; y += 0.7) for (const z of [-d / 2, d / 2]) pen.box(0.5, y, z, l + 0.05, 0.12, 0.08, 0x3d4243);
  }
}

export function drawConductors(f, p) {
  if (f.row !== 16935) return false;
  if (!f.front) return true;
  alley(f, p);
  angle(f, p, path[3], path[4], false);
  angle(f, p, path[1], path[2], true);
  end(f, p, path[4], path[5], true);
  end(f, p, path[0], path[1], false);
  garage(f, p);
  roof(f, p);
  return true;
}
