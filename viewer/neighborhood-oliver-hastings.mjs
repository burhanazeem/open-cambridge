// Oliver Hastings House, 101 Brattle Street. The City mesh supplies the walls,
// roofs and chimneys, but fills the curved front porch and the east porch
// with solid wall. The near display opens both and draws the bow behind.
import { offset, panel, stroke } from "./neighborhood-harvard-joinery.mjs";

const white = 0xf3f1ea, shade = 0xd9d6cc, black = 0x25282a, slat = 0x3a3e40, glass = 0x46525b, copper = 0x9db8a2;
const granite = 0x8d8a84, tread = 0x9a968e, brick = 0x77493e, cap = 0xa9a294, dark = 0x5a4f4c;
const shrub = [0x3e5230, 0x4a5f36, 0x57643a];

// Survey feet: s runs east along the front, n runs out toward Brattle Street.
const center = [-3759.8, -471.3], turn = (107.5 * Math.PI) / 180, S = [Math.sin(turn), Math.cos(turn)], E = [S[1], -S[0]];
export const width = 49.9, eave = 29.5, plinth = 4.05;
// Each curve is a circle of radius r whose center lies c feet behind the wall.
export const middle = 26.54;
export const curves = { porch: { r: 11.1, c: 3.6 }, bow: { r: 8.7, c: 4.4 }, roof: { r: 9.88, c: 3.85 } };
export const columns = [-8.2, -3.7, 3.7, 8.2];
export const side = { s: [50, 58.75], n: [-25.35, -16.65], soffit: 14, roof: 16.6 };
export const chimneys = [[3.3, -18.45, 2.9, 3.9, 41.6], [38.85, -17.45, 2.9, 2.6, 41.9], [8.95, -44.45, 5.5, 2.6, 41.6], [60.9, -37.45, 2.4, 6.1, 42.8]];
const world = (s, n) => [center[0] + s * S[0] + n * E[0], center[1] + s * S[1] + n * E[1]];
const local = (x, y) => { const X = x - center[0], Y = y - center[1]; return [X * S[0] + Y * S[1], X * E[0] + Y * E[1]]; };
const on = ({ r, c }, a) => [middle + r * Math.sin(a), r * Math.cos(a) - c];
const reach = ({ r, c }) => Math.acos(c / r);
const arc = (curve, count) => Array.from({ length: count + 1 }, (_, i) => on(curve, reach(curve) * ((2 * i) / count - 1)));

export const oliverHastings = {
  8507: {
    id: "288-12", name: "Oliver Hastings House", recorded: "Oliver Hastings House", kind: "stucco", tone: white, floors: 2, use: "residential",
    bearing: 197.5, frontWidth: 49.9, blank: true, entry: false, upper: true, section: true, screenFinish: true, minH: 3, minW: 1, roof: 0x6f6765,
    sourceDate: "2010-04-14", sourcePeak: 41.783, sourceHeight: 41.3, displayShape: finish,
    shapeNote: "The City model fills the curved front porch and the east porch with solid walls. The illustration opens both and estimates the curved wall behind the front columns.",
    exteriorSource: {
      label: "Wikimedia Commons · Daderot, March 2007",
      url: "https://commons.wikimedia.org/wiki/File:Oliver_Hastings_House_(Cambridge,_MA).JPG",
    },
    exteriorNote: "Photographs guide the south front and the east porch. The west side and the back are estimated.",
  },
};

// Leave any other survey as it was.
function finish(shape, { base }) {
  if (shape.vertices.length !== 420 || shape.index.length !== 699) return shape;
  const v = [...shape.vertices], ix = [], { s: [a, b], n: [back, front], soffit, roof } = side;
  const at = (i) => [...local(v[3 * i], v[3 * i + 1]), v[3 * i + 2] - base];
  for (let i = 0; i < shape.index.length; i += 3) {
    const t = [0, 1, 2].map((k) => at(shape.index[i + k])), all = (test) => t.every(test);
    const upright = t.some((q) => Math.abs(q[2] - t[0][2]) > 8);
    if (upright && all(([s, n]) => n > 0.12 && s > 17 && s < 36)) continue;
    if (upright && all(([s, n, h]) => h < 17 && s > 49.6 && s < 59.2 && n > -25.8 && (Math.abs(s - b) < 0.4 || Math.abs(n - front) < 0.4))) continue;
    ix.push(shape.index[i], shape.index[i + 1], shape.index[i + 2]);
  }
  const face = (...points) => {
    const first = v.length / 3;
    for (const [s, n, h] of points) v.push(...world(s, n), base + h);
    for (let i = 2; i < points.length; i++) ix.push(first, first + i - 1, first + i);
  };
  const upright = ([s, n], [S, N], low, high) => face([s, n, low], [S, N, low], [S, N, high], [s, n, high]);
  const bow = arc(curves.bow, 14);
  upright([17.4, 0], bow[0], 0, eave);
  for (let i = 1; i < bow.length; i++) upright(bow[i - 1], bow[i], 0, eave);
  upright(bow.at(-1), [35.5, 0], 0, eave);
  // Walls behind the east porch, and the porch's own entablature.
  upright([a, front], [a, back], 0, roof);
  upright([a, back], [b, back], 0, roof);
  upright([a, front], [b, front], soffit, roof);
  upright([b, front], [b, back], soffit, roof);
  face([a, back, soffit], [b, back, soffit], [b, front, soffit], [a, front, soffit]);
  return { ...shape, vertices: Float32Array.from(v), index: Uint32Array.from(ix), triangles: ix.length / 3 };
}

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
// A pen that stands on a curve and faces straight out from it.
function tangent(f, p, curve, x) {
  const a = Math.asin(x / curve.r), [s, n] = on(curve, a), d = [Math.cos(a), -Math.sin(a)];
  return wall(f, p, [s, n], [s + d[0], n + d[1]]);
}
function band(f, p, curve, y, h, depth, color, grow = 0) {
  const c = { r: curve.r + grow, c: curve.c }, points = arc(c, far(f) ? 8 : 16);
  for (let i = 1; i < points.length; i++) {
    const pen = wall(f, p, points[i - 1], points[i]);
    pen.box(pen.w / 2, y, -depth / 2, pen.w + 0.03, h, depth, color);
  }
}

function leaf(f, pen, x, y, w, h) {
  pen.box(x, y, 0.2, w, h, 0.14, black);
  if (!near(f) || f.mobile) return;
  for (let i = 1; i < h / 0.5; i++) if (Math.abs(i * 0.5 - h / 2) > 0.3) pen.box(x, y + i * 0.5, 0.27, w - 0.35, 0.09, 0.05, slat);
}

// French windows, with two tall leaves of small panes.
function french(f, pen, x, y, w, h, { rows = 5, leaves = 2.05, cols = 4 } = {}) {
  if (leaves) for (const s of [-1, 1]) leaf(f, pen, x + s * (w / 2 + leaves / 2 + 0.25), y, leaves, h);
  if (far(f)) return panel(pen, x, y, 0.14, w, h, glass);
  pen.box(x, y - 0.25, 0.08, w + 0.55, h + 0.5, 0.14, white);
  if (!near(f)) panel(pen, x, y, 0.17, w, h, glass);
  else pen.glass(x, y, 0.17, w, h);
  panel(pen, x, y, 0.24, 0.3, h, white);
  if (!near(f) || f.mobile) return;
  for (let i = 1; i < cols; i++) if (i * 2 !== cols) panel(pen, x - w / 2 + (w * i) / cols, y, 0.21, 0.09, h, white);
  for (let i = 1; i < rows; i++) panel(pen, x, y + (h * i) / rows, 0.21, w, 0.09, white);
}

// Cast-iron rail of linked arches between two level bars.
function rail(f, pen, from, to, y, z = 0) {
  const w = to - from, x = (from + to) / 2, h = 2.4;
  pen.box(x, y + h, z, w + 0.05, 0.1, 0.12, black);
  pen.box(x, y + 0.1, z, w + 0.05, 0.08, 0.1, black);
  if (far(f)) return;
  if (near(f) && !f.mobile) pen.box(x, y + 0.45, z, w, 0.05, 0.06, black);
  const n = Math.max(2, Math.round(w / (near(f) ? 0.42 : 0.9)));
  for (let i = 0; i < n; i++) {
    const at = from + (w * (i + 0.5)) / n;
    pen.box(at, y, z, 0.06, h - 0.25, 0.06, black);
    if (near(f) && !f.mobile) stroke(pen, at, y + h - 0.45, at + w / n / 2, y + h, z, 0.05, black), stroke(pen, at + w / n, y + h - 0.45, at + w / n / 2, y + h, z, 0.05, black);
  }
}

// Openwork iron post: two stiles with a running chevron between them.
function lattice(f, pen, x, y, h, z = 0, w = 0.95) {
  for (const s of [-1, 1]) pen.box(x + (s * w) / 2, y, z, 0.09, h, 0.09, black);
  if (far(f)) return;
  const step = near(f) ? 0.8 : 1.6;
  for (let i = 0; i < h / step - 0.5; i++) {
    const low = y + i * step, high = Math.min(y + h, low + step * 0.8);
    for (const s of [-1, 1]) stroke(pen, x + (s * w) / 2, low, x, high, z, 0.08, black);
    if (near(f) && !f.mobile) for (const s of [-1, 1]) pen.box(x + s * 0.2, low + 0.12, z, 0.17, 0.17, 0.06, black);
  }
}

function valance(f, pen, from, to, y, z) {
  pen.box((from + to) / 2, y - 0.12, z, to - from, 0.12, 0.08, black);
  if (!near(f)) return;
  const n = Math.max(1, Math.round((to - from) / 0.8));
  for (let i = 0; i < n; i++) {
    const at = from + ((to - from) * (i + 0.5)) / n;
    pen.box(at, y - 0.34, z, 0.44, 0.22, 0.06, black);
    pen.box(at, y - 0.48, z, 0.2, 0.14, 0.06, black);
  }
}

function sideBalcony(f, front, x) {
  const half = 5, out = 2.7, y = 17.4;
  front.box(x, y - 0.4, out / 2, half * 2 + 0.3, 0.4, out + 0.2, white);
  front.box(x, y - 0.75, out / 2 - 0.2, half * 2 - 0.4, 0.35, out - 0.4, shade);
  french(f, front, x, y + 0.05, 4.2, 7.9);
  rail(f, front, x - half, x + half, y, out);
  for (const s of [-1, 1]) {
    const end = offset(front, x + s * half, 0, out / 2, Math.PI / 2);
    rail(f, end, -out / 2, out / 2, y);
    lattice(f, front, x + s * (half - 0.5), y, 8.5, out);
    if (near(f)) lattice(f, end, 0, y, 8.5);
  }
  // Shallow copper hood with a scalloped iron edge.
  const w = half + 0.55, low = 26.15, high = 27.2;
  front.box(x, low - 0.25, (out + 0.6) / 2, w * 2, 0.3, out + 0.6, white);
  front.form([[x - w, low + 0.06, out + 0.62], [x + w, low + 0.06, out + 0.62], [x + w - 1, high, 0.1], [x - w + 1, high, 0.1]], 0, copper, "plan");
  for (const s of [-1, 1]) front.form([[x + s * w, low + 0.06, out + 0.62], [x + s * w, low + 0.06, 0], [x + s * (w - 1), high, 0.1]], 0, copper, "plan");
  valance(f, front, x - w + 0.2, x + w - 0.2, low - 0.25, out + 0.45);
}

function curvedPorch(f, p, front) {
  const { porch, bow, roof } = curves;
  // Granite platform, and the steps to the front walk.
  band(f, p, porch, -2, plinth + 2, 3.4, granite, 0.45);
  front.box(middle, plinth - 0.25, 2.1, 17, 0.25, 4.4, granite);
  for (let i = 0; i < 7; i++) front.box(middle, -2, 8.1 + 1.15 * (i + 0.5), 8.4, 2 + plinth - 0.52 * (i + 1), 1.2, i % 2 ? granite : tread);
  for (const s of [-1, 1]) front.form([[middle + s * 4.55, -1.5, 7.6], [middle + s * 4.55, 3.7, 7.6], [middle + s * 4.55, 0.9, 16.5], [middle + s * 4.55, -1.5, 16.5]], 0, granite, "side");
  // Four fluted Corinthian columns carry the entablature.
  const ring = { r: porch.r - 0.95, c: porch.c };
  for (const x of columns) {
    const pen = tangent(f, p, ring, x);
    pen.box(0, plinth, 0, 1.55, 0.3, 1.55, white);
    pen.column(0, plinth + 0.3, 0, 1.35, 0.3, white);
    pen.column(0, plinth + 0.6, 0, 1.08, 7.55, white);
    pen.column(0, 12.2, 0, 1.2, 0.9, white);
    pen.box(0, 13.1, 0, 1.55, 0.25, 1.55, white);
    if (!near(f)) continue;
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      pen.box(Math.sin(a) * 0.53, plinth + 0.9, Math.cos(a) * 0.53, 0.1, 7.1, 0.06, shade, 0, a);
      if (i % 2 === 0) for (const y of [12.25, 12.65]) pen.box(Math.sin(a) * 0.68, y, Math.cos(a) * 0.68, 0.3, 0.36, 0.14, y > 12.5 ? white : shade, 0, a);
    }
  }
  band(f, p, porch, 13.35, 2, 2.2, white, -0.3);
  if (near(f)) band(f, p, porch, 14.2, 0.1, 0.2, shade, -0.18);
  band(f, p, porch, 15.35, 0.5, 2.6, white, 0.05);
  band(f, p, porch, 15.85, 0.4, 7, white, 0.4);
  band(f, p, porch, 16.25, 0.2, 7, white, 0.55);
  band(f, p, porch, 16.45, 0.95, 6, black, -0.4);
  front.box(middle, 13.4, 2.6, 15, 0.12, 5, white);
  front.box(middle, 17.2, 2.4, 15.2, 0.2, 5, dark);
  // Curved iron rail and four posts, under a wide copper canopy.
  const iron = { r: porch.r - 0.5, c: porch.c }, path = arc(iron, far(f) ? 8 : 14);
  for (let i = 1; i < path.length; i++) {
    const pen = wall(f, p, path[i - 1], path[i]);
    rail(f, pen, 0, pen.w, 17.4);
    if (!far(f)) valance(f, pen, 0, pen.w, 25.95, 0.2);
  }
  for (const x of columns) lattice(f, tangent(f, p, iron, x), 0, 17.4, 8.6);
  band(f, p, porch, 25.85, 0.3, 1, white, 0.25);
  const count = far(f) ? 8 : 16, low = arc({ r: porch.r + 0.25, c: porch.c }, count), high = arc(bow, count);
  for (let i = 1; i <= count; i++) {
    const [a, b, c, d] = [low[i - 1], low[i], high[i], high[i - 1]];
    front.form([[a[0], 26.16, a[1]], [b[0], 26.16, b[1]], [c[0], 27.45, c[1] + 0.05], [d[0], 27.45, d[1] + 0.05]], 0, i % 2 ? copper : 0x94b09a, "plan");
  }
  // Doorway with sidelights below, and the French window above.
  const pen = tangent(f, p, bow, 0);
  pen.box(0, plinth, 0, 5, 9.2, 0.16, white);
  french(f, pen, 0, 4.5, 3.8, 6.9, { leaves: 0 });
  panel(pen, 0, 11.85, 0.2, 3.8, 1.2, glass);
  french(f, pen, 0, 17.45, 4, 7.9, { leaves: 0 });
  for (const x of [-4.2, 4.2]) {
    const jamb = tangent(f, p, bow, x);
    french(f, jamb, 0, 6.6, 1.7, 6.4, { leaves: 0, cols: 2 });
    leaf(f, tangent(f, p, bow, x * 0.8), 0, 17.45, 2, 7.9);
  }
  // Dentils and cornice carried around the bow.
  band(f, p, bow, 27.95, 0.12, 0.2, shade, 0.12);
  band(f, p, roof, 28.55, 0.55, 1.6, white, -0.25);
  band(f, p, roof, 29.1, 0.45, 2.2, white, 0.25);
  band(f, p, roof, 29.55, 0.75, 1.4, white, 0.05);
  if (near(f)) for (let x = -7.2; x <= 7.2; x += 0.72) tangent(f, p, bow, x).box(0, 28.25, 0.2, 0.34, 0.3, 0.4, white);
}

function cornice(f, pen, from, to, top, k = 1) {
  const x = (from + to) / 2, w = to - from;
  for (const [y, h, d, c] of [[-2.95, 0.12, 0.2, shade], [-0.95, 0.5, 0.95, white], [-0.45, 0.5, 1.5, white], [0.02, 0.22, 1.65, white]])
    pen.box(x, top + y * k, (d * k) / 2 - 0.02, w, h * k, d * k, c);
  if (near(f)) for (let i = 0; i < w / 0.72 - 1; i++) pen.box(from + 0.4 + i * 0.72, top - 1.26 * k, 0.26, 0.34, 0.3 * k, 0.5, white);
}

function base(pen) {
  pen.box(pen.w / 2, -2, 0.1, pen.w + 0.2, plinth + 2, 0.3, granite);
}

function eastPorch(f, p) {
  const { s: [a, b], n: [back, front], soffit, roof } = side;
  const pen = wall(f, p, [a, front], [b, front]), end = wall(f, p, [b, front], [b, back]);
  pen.box(pen.w / 2, -2, -4.3, pen.w, plinth + 1.8, 8.6, granite);
  for (const x of [0.8, pen.w - 0.75]) {
    pen.box(x, plinth - 0.2, -0.75, 1.45, 0.35, 1.45, white);
    pen.column(x, plinth + 0.15, -0.75, 1.02, 8.6, white);
    pen.column(x, soffit - 1.3, -0.75, 1.15, 1, white);
    pen.box(x, soffit - 0.3, -0.75, 1.45, 0.3, 1.45, white);
  }
  for (const [q, from] of [[pen, 0], [end, -0.8]]) {
    cornice(f, q, from, q.w + 0.8, roof, 0.75);
    rail(f, q, 0.3, q.w - 0.3, roof + 0.2, -0.3);
  }
  for (let i = 0; i < 6; i++) end.box(4.3, -2, 1.1 * (i + 0.5), 5, 2 + plinth - 0.2 - 0.58 * (i + 1), 1.15, i % 2 ? granite : tread);
  const door = wall(f, p, [a, back], [b, back]), inner = wall(f, p, [a, front], [a, back]);
  panel(door, 3.2, plinth, 0.1, 4.6, 9.2, white);
  panel(door, 3.2, plinth, 0.16, 3.4, 7.4, black);
  panel(door, 3.2, 11.9, 0.16, 3.4, 1, glass);
  french(f, inner, 4.4, 5.2, 3, 7.6);
  french(f, door, 4.6, 18, 3.1, 6.2, { leaves: 1.5, rows: 4 });
}

function flanks(f, p) {
  const windows = (pen, xs, { low = true, leaves = 1.6, w = 3 } = {}) => {
    for (const x of xs) {
      if (low) { french(f, pen, x, 5.2, w, 8, { leaves }); if (near(f)) pen.box(x, 14, 0.35, w + 2, 0.35, 0.8, white); }
      french(f, pen, x, 18, w, 6.8, { leaves, rows: 4 });
    }
  };
  const west = wall(f, p, [0, -29.4], [0, 0]), east = wall(f, p, [50, 0], [50, side.n[1]]);
  windows(west, [6.6, 22.8]);
  windows(east, [5.2]);
  if (!far(f)) { east.box(12.2, 19.6, 0.12, 1.7, 4.4, 0.2, white); panel(east, 12.2, 20, 0.26, 1.1, 3.6, shade); }
  const westWing = [wall(f, p, [-10.1, -29.6], [-0.1, -29.6]), wall(f, p, [-10, -57.4], [-10.1, -29.6])];
  windows(westWing[0], [5]);
  windows(westWing[1], [6.5, 20.5]);
  // The east wing ends in a broad bow.
  const edge = [[60.6, -25.5], [62.7, -29.7], [64.5, -34.7], [64.4, -40.8], [62.8, -45.8], [60.9, -49.3], [60.9, -57.6]];
  const front = wall(f, p, [58.75, -25.4], [60.6, -25.5]), bow = [];
  for (let i = 1; i < edge.length; i++) {
    const pen = wall(f, p, edge[i - 1], edge[i]);
    base(pen);
    cornice(f, pen, -0.15, pen.w + 0.15, eave);
    bow.push(pen);
  }
  for (const i of [0, 4, 5]) windows(bow[i], [bow[i].w / 2], { leaves: 0, w: 2.6 });
  const back = wall(f, p, [60.9, -57.6], [-9.9, -57.4]);
  windows(back, [5.5, 16.5, 27.5], { leaves: 1.4 });
  windows(back, [43, 53, 64.5], { low: false, leaves: 1.4 });
  french(f, back, 64.5, 5.2, 3, 8, { leaves: 1.4 });
  for (const pen of [west, east, front, back, ...westWing]) {
    base(pen);
    cornice(f, pen, pen === east || pen === front ? 0 : -1.4, pen.w + (pen === east ? 8.6 : 0), eave);
  }
  cornice(f, wall(f, p, [50, -25.35], [58.75, -25.4]), 0, 8.8, eave);
  // Back entry under its small flat roof.
  const entry = wall(f, p, [24.8, -61.5], [10.6, -61.5]);
  base(entry);
  cornice(f, entry, -0.6, entry.w + 0.6, 16.6, 0.6);
  panel(entry, 7.1, plinth, 0.1, 5, 9, white);
  panel(entry, 7.1, plinth, 0.15, 3.6, 7.4, black);
  for (let i = 0; i < 6; i++) entry.box(7.1, -2, 1.1 * (i + 0.5), 5.4, 2 + plinth - 0.6 * (i + 1), 1.15, i % 2 ? granite : tread);
}

function attic(f, p) {
  const front = wall(f, p, [10.3, -8.45], [40.1, -8.5]), sides = [wall(f, p, [40.05, -8.5], [39.9, -50.6]), wall(f, p, [10.2, -50.5], [10.35, -8.4]), wall(f, p, [39.9, -50.6], [10.2, -50.5])];
  for (const pen of [front, ...sides]) {
    pen.box(pen.w / 2, 35.75, 0.3, pen.w + 0.8, 0.35, 0.7, white);
    pen.box(pen.w / 2, 36.1, 0.45, pen.w + 1.3, 0.3, 1, white);
    if (pen !== front) continue;
    for (const x of [6, 14.9, 23.8]) {
      panel(pen, x, 33.45, 0.08, 4.5, 2, white);
      panel(pen, x, 33.75, 0.14, 3.7, 1.35, 0x2f363b);
    }
  }
  for (const [s, n, w, d, top] of chimneys) {
    const pen = wall(f, p, [s - 0.5, n], [s + 0.5, n]);
    pen.box(0.5, 37, 0, w + 0.12, top - 37, d + 0.12, brick);
    pen.box(0.5, top - 0.9, 0, w + 0.45, 0.45, d + 0.45, brick);
    pen.box(0.5, top, 0, w + 0.2, 0.3, d + 0.2, cap);
  }
}

function garden(f, front) {
  if (far(f)) return;
  for (let i = 0, x = 0.4; x < width; x += 2.1, i++) {
    if (x > middle - 11.5 && x < middle + 11.5) continue;
    const h = 2.6 + ((i * 5) % 4) * 0.45;
    front.box(x, -1.5, 3, 2.5, h + 1.5, 2.6, shrub[i % 3], 0, ((i % 3) - 1) * 0.2);
    front.box(x + 0.4, -1.5, 4.9, 2, h * 0.6 + 1.5, 1.8, shrub[(i + 1) % 3], 0, ((i % 4) - 1.5) * 0.2);
  }
}

export function hastingsHouse(f, p) {
  if (f.row !== 8507) return false;
  if (!f.front) return true;
  const front = wall(f, p, [0, 0.12], [width, 0.24]);
  for (const x of [9.4, 41.2]) {
    french(f, front, x, 5, 4.2, 8.9);
    front.box(x, 14.4, 0.4, 7, 0.45, 0.9, white);
    front.box(x, 14.85, 0.25, 5.6, 0.45, 0.5, white);
    sideBalcony(f, front, x);
  }
  for (const [from, to] of [[0, 17.4], [35.5, width]]) {
    front.box((from + to) / 2, -2, 0.1, to - from, plinth + 2, 0.3, granite);
    cornice(f, front, from ? from : -1.4, from ? to + 1.4 : to, eave);
  }
  curvedPorch(f, p, front);
  eastPorch(f, p);
  flanks(f, p);
  attic(f, p);
  garden(f, front);
  return true;
}
