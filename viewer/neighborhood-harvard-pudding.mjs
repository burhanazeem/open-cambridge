// Farkas Hall, the Hasty Pudding clubhouse and theater at 12 Holyoke Street.
// The 2010 City mesh carries its front walls out to the roof edge and makes
// the south porch a solid block. The near display sets the walls back under
// the eaves and opens that porch. Every roof stays at its surveyed height.
import { offset, panel, stroke, arched, archTrim, light, disk } from "./neighborhood-harvard-joinery.mjs";

const brick = 0x7d3b35, dark = 0x6c332d, sandstone = 0x7a443b, cream = 0xeee8d6, shade = 0xd2cab4, granite = 0x9d9a94;
const iron = 0x2b2e33, pane = 0x39434a, zinc = 0x6d757a, seam = 0x596167, gravel = 0xa3a19b, navy = 0x20223c;

// Local feet: a runs back from Holyoke Street, n runs left along the front.
const center = [-1595, -2005], axis = [0.91566, -0.40195];
export const front = -57.5, left = 24.8, right = -19.6, setback = -49.8;
const north = 37.8, south = -31.3, back = -26.8, eave = 38.2, landing = 2.9, deck = 16.2;
export const arches = [8.5, 22.2, 35.9];
const far = (f) => f.dist > (f.mobile ? 170 : 290);

export const pudding = {
  7055: {
    id: "389-9", name: "Farkas Hall (Hasty Pudding)", tone: brick, kind: "brick", use: "civic",
    bearing: 293.8, frontWidth: 47, upper: true, section: true, blank: true, screenFinish: true,
    floors: 2, minH: 3, minW: 1.2, roof: gravel,
    sourceDate: "2010-04-14", sourcePeak: 61.357, sourceHeight: 79.3,
    displayShape: openPorch,
    shapeNote: "The illustration sets the front walls back under the eaves and opens the south porch. The City model runs the walls out to the roof edge and shows a solid block there.",
  },
};

const local = (x, y) => [
  (x - center[0]) * axis[0] + (y - center[1]) * axis[1],
  (y - center[1]) * axis[0] - (x - center[0]) * axis[1],
];
const world = (a, n) => [center[0] + a * axis[0] - n * axis[1], center[1] + a * axis[1] + n * axis[0]];

// Corners of the front in the City mesh, and where the photographs put them.
const moves = [
  [-60, 27.3, front, left], [-52.3, 27.3, setback, left], [-52.3, 32.5, setback, 32.5], [-52.3, 36.7, setback, 36.7],
  [-52.3, 40.3, setback, north], [-25.1, 40.2, -25.1, north], [-60, -22.1, front, right],
  [-58.3, -22.1, front + 0.1, right], [-26.8, -22.5, back, right],
];
function openPorch(shape, { base }) {
  const { vertices: v, index } = shape, keep = [];
  const at = (i) => [...local(v[3 * i], v[3 * i + 1]), v[3 * i + 2] - base];
  let cut = 0;
  for (let i = 0; i < index.length; i += 3) {
    const tri = [index[i], index[i + 1], index[i + 2]], points = tri.map(at);
    // Everything that touches the block's outer edge at or below its roof.
    const block = points.some(([a, n]) => Math.abs(a + 58.3) < 0.4 && Math.abs(n + 31.2) < 0.4) && points.every(([, , h]) => h < 15.9);
    const lid = points.every(([a, n, h]) => a < -26.4 && n < -21.8 && Math.abs(h - 15.6) < 0.2);
    if (block || lid) cut++;
    else keep.push(...tri);
  }
  const find = (a, n, high) => {
    for (let i = 0; i < v.length / 3; i++) {
      const [A, N, h] = at(i);
      if (Math.hypot(A - a, N - n) < 0.35 && (high ? Math.abs(h - 15.6) < 0.2 : h < 1)) return i;
    }
    return -1;
  };
  const spare = find(-58.3, -31.2, false), wall = [find(-58.3, -22.1, false), find(-26.8, -22.5, true), find(-58.3, -22.1, true)];
  const rear = [find(-26.8, -31.6, false), find(-26.8, -31.6, true)];
  if (cut < 5 || cut > 8 || [spare, ...wall, ...rear].includes(-1)) return shape;
  const vertices = v.slice(), hit = new Set();
  for (let i = 0; i < v.length / 3; i++) {
    const [a, n] = at(i);
    moves.forEach(([A, N, x, y], k) => {
      if (Math.hypot(a - A, n - N) > 0.35) return;
      hit.add(k);
      [vertices[3 * i], vertices[3 * i + 1]] = world(x, y);
    });
  }
  if (hit.size !== moves.length) return shape;
  // The block's lost corner becomes the foot of the wall behind it.
  [vertices[3 * spare], vertices[3 * spare + 1]] = world(back, right);
  const [a, c, d] = wall, [e, g] = rear;
  keep.push(a, c, spare, a, d, c, spare, g, e, spare, c, g);
  return { ...shape, vertices, index: Uint32Array.from(keep) };
}

function spot(f, a, n) {
  const [X, Y] = world(a, n), x = X - f.X, y = Y - f.Y;
  return [x * f.u + y * f.v, x * f.v - y * f.u];
}
// A pen for the wall between two plan points, left to right from outside.
function wall(f, p, from, to) {
  const [x, z] = spot(f, ...from), [X, Z] = spot(f, ...to), turn = Math.atan2(z - Z, X - x);
  const pen = offset(p, x, 0, z, turn);
  pen.w = Math.hypot(X - x, Z - z);
  pen.turn = turn;
  return pen;
}
const level = (pen, x, X, z, Z, y, c) => pen.form([[x, y, z], [X, y, z], [X, y, Z], [x, y, Z]], 0, c, "plan");

// Deep bracketed eave with a dentil course and a second molding below it.
// from and to extend the roof edge past the ends of the wall.
function cornice(f, pen, from = 0, to = 0, drop = 0) {
  const { w } = pen, mid = (w + to - from) / 2, long = w + from + to, out = 2.65;
  pen.box(w / 2, 36.35, 0.17, w, 0.75, 0.34, cream);
  pen.box(mid, 37.1 - drop, out / 2, long, 0.62, out, cream);
  pen.box(mid, 37.68 - drop, out / 2 + 0.07, long + 0.14, eave - 37.68, out + 0.14, 0xf6f1e2);
  level(pen, -from, w + to, out - 0.1, -0.4, eave + 0.03 - drop, gravel);
  pen.box(w / 2, 33.1, 0.14, w, 0.75, 0.28, cream);
  pen.box(w / 2, 33.65, 0.2, w, 0.22, 0.42, cream);
  if (far(f)) return;
  const n = Math.max(2, Math.round(w / 2.5));
  for (let i = 0; i < n; i++) {
    const x = (w * (i + 0.5)) / n;
    pen.box(x, 36.6, 1.05, 0.42, 0.5, 2.1, cream);
    pen.box(x, 36.15, 0.45, 0.42, 0.45, 0.9, cream);
  }
  if (!f.fine) return;
  const m = Math.round(w / 0.55);
  for (let i = 0; i < m; i++) for (const y of [36.42, 33.32]) pen.box((w * (i + 0.5)) / m, y, 0.38, 0.24, 0.22, 0.12, shade);
}

function sash(f, pen, x, y, w, h, nx, ny, arch = true) {
  light(f, pen, x, y, w, h, cream, nx, ny);
  if (far(f)) return;
  for (const s of [-1, 1]) pen.box(x + s * (w / 2 + 0.22), y - 0.15, 0.16, 0.36, h + 0.5, 0.26, cream);
  pen.box(x, y + h, 0.16, w + 0.8, 0.4, 0.3, cream);
  pen.box(x, y + h / 2 - 0.09, 0.2, w, 0.18, 0.2, cream);
  // Flat arch of upright bricks.
  if (arch) pen.form([[x - w / 2 - 0.4, y + h + 0.42], [x + w / 2 + 0.4, y + h + 0.42], [x + w / 2 + 0.95, y + h + 1.9], [x - w / 2 - 0.95, y + h + 1.9]], 0.06, dark);
}

function archWindow(f, pen, x) {
  const sill = 5.8, bar = 10, spring = 10.9, r = 4.75, rise = 4.1, n = 24;
  // Sandstone hood, two rings of brick, then the cream frame.
  archTrim(pen, x, spring, 0.32, 6.5, 5.75, 0.34, sandstone);
  archTrim(pen, x, spring, 0.09, r + 0.08, rise + 0.08, 1.6, dark);
  arched(pen, x, spring, 0.13, r, rise, sill, cream);
  arched(pen, x, spring + 0.12, 0.17, r - 0.42, rise - 0.42, spring + 0.12, pane);
  for (const [u, w] of [[-3.1, 2.2], [0, 2.75], [3.1, 2.2]]) pen.glass(x + u, sill + 0.55, 0.18, w, bar - sill - 0.75, 1);
  pen.box(x, bar, 0.3, 2 * r + 0.2, 0.62, 0.55, cream);
  pen.box(x, bar + 0.6, 0.36, 2 * r + 0.5, 0.22, 0.75, cream);
  if (far(f)) return;
  for (const s of [-1, 1]) {
    pen.box(x + s * 6.67, 9.9, 0.2, 0.34, 1, 0.34, sandstone);
    pen.box(x + s * 1.68, sill + 0.3, 0.26, 0.5, bar - sill - 0.3, 0.34, cream);
    pen.box(x + s * 4.55, sill + 0.3, 0.22, 0.4, bar - sill - 0.3, 0.3, cream);
  }
  pen.box(x, sill, 0.24, 2 * r + 0.1, 0.42, 0.42, cream);
  // Small square panes fill the arch.
  const R = r - 0.42, H = rise - 0.42, y0 = spring + 0.12, cols = f.fine ? 12 : 6, rows = f.fine ? 5 : 3;
  for (let i = 1; i < cols; i++) {
    const u = -R + (2 * R * i) / cols;
    panel(pen, x + u, y0, 0.2, f.fine ? 0.1 : 0.14, H * Math.sqrt(1 - (u / R) ** 2), cream);
  }
  for (let i = 1; i < rows; i++) {
    const y = (H * i) / rows;
    panel(pen, x, y0 + y - 0.05, 0.21, 2 * R * Math.sqrt(1 - (y / H) ** 2), 0.1, cream);
  }
  if (!f.fine) return;
  // Joints between the bricks of the arch, and carved ends on the bar.
  for (let i = 1; i < n; i++) {
    const t = (Math.PI * i) / n, c = Math.cos(t), s = Math.sin(t);
    stroke(pen, x + (r + 0.1) * c, spring + (rise + 0.1) * s, x + (r + 1.62) * c, spring + (rise + 1.62) * s, 0.11, 0.06, brick);
  }
  archTrim(pen, x, spring, 0.12, r + 0.82, rise + 0.82, 0.08, brick);
  for (const s of [-1, 1]) disk(pen, x + s * (r - 0.15), bar + 0.36, 0.62, 0.32, shade, 10);
}

function facade(f, p) {
  const pen = wall(f, p, [front, left], [front, right]), { w } = pen;
  for (const x of arches) archWindow(f, pen, x);
  // Marble disks alternate gray green and pink.
  for (const [i, x] of [1.65, 15.35, 29.05, 42.75].entries()) {
    disk(pen, x, 16.3, 0.1, 1.28, dark, 24);
    disk(pen, x, 16.3, 0.15, 1.04, i % 2 ? 0xe3d3c2 : 0x9ba39c, 24);
  }
  for (const x of arches) for (const s of [-1, 1]) sash(f, pen, x + s * 2.75, 20.35, 3.15, 5.5, 4, 6);
  pen.box(w / 2, 19.4, 0.16, w, 0.52, 0.32, sandstone);
  pen.box(w / 2, 5.05, 0.2, w, 0.62, 0.42, sandstone);
  cornice(f, pen, 2.65, 2.65);
  const ground = Math.min(-1, f.rise?.(...spot(f, front - 1, 2)) ?? -1);
  for (const x of [10, 19.5, 25, 32.5]) sash(f, pen, x, ground + 0.2, 2.9, 1.9, 4, 2, false);
  if (far(f)) return;
  // Low granite curb and iron fence in front of the basement windows.
  pen.box(w / 2 - 1.5, ground - 0.6, 2.4, w - 5, 1, 0.5, granite);
  for (const y of [1.35, 2.9]) pen.box(w / 2 - 1.5, ground + y, 2.4, w - 5, 0.11, 0.11, iron);
  const n = f.fine ? 14 : 7;
  for (let i = 0; i <= n; i++) pen.box(1 + ((w - 5) * i) / n, ground + 0.3, 2.4, 0.1, 2.7, 0.1, iron);
  // Street number board beside the south steps.
  const board = w - 2.6;
  pen.box(board, ground, 2.6, 3, 8.6, 0.35, 0x24272c);
  panel(pen, board, ground + 4.7, 2.8, 2.3, 3.2, 0xd8d2c4);
  pen.sign(board - 0.55, ground + 2.9, 2.82, 1.3, 1.05, "10", null, 0xe9e7e0);
  pen.sign(board - 0.55, ground + 1.5, 2.82, 1.3, 1.05, "12", null, 0xe9e7e0);
}

function banner(f, p) {
  const n = right + 2.2, low = 20.6, tall = 13.6, wide = 3.1, a = front - 0.75 - wide / 2;
  const q = wall(f, p, [a - wide / 2, n], [a + wide / 2, n]);
  q.box(wide / 2, low, 0, wide, tall, 0.12, navy);
  for (const y of [low - 0.15, low + tall]) q.box(wide / 2 + 0.4, y, 0, wide + 0.8, 0.16, 0.16, iron);
  for (const y of [low - 0.7, low + tall - 0.5]) q.box(wide + 0.62, y, 0, 0.3, 1.3, 0.8, zinc);
  if (far(f)) return;
  for (const s of [-1, 1]) {
    const [x, z] = spot(f, a, n + s * -0.09);
    p.sign(x, low + tall / 2 - 1.05, z, 10.4, 2.1, "FARKAS HALL", null, 0xf1efe9, q.turn + (s > 0 ? 0 : Math.PI), 0, -Math.PI / 2);
  }
}

// One square post on its brick pier.
function post(f, pen, x, z, ground, pier = true) {
  if (pier) {
    pen.box(x, ground, z, 1.95, 4.85 - ground, 1.95, brick);
    pen.box(x, 4.85, z, 2.25, 0.5, 2.25, cream);
  }
  pen.box(x, 5.3, z, 1.85, 0.45, 1.85, cream);
  pen.box(x, 5.7, z, 1.35, 7.1, 1.35, cream);
  pen.box(x, 12.75, z, 1.75, 0.55, 1.75, cream);
  if (!f.fine) return;
  pen.box(x, 5.72, z, 1.58, 0.24, 1.58, cream);
  pen.box(x, 12.1, z, 1.55, 0.18, 1.55, cream);
}

function balusters(f, pen, x, X, z) {
  const w = X - x, mid = (x + X) / 2;
  pen.box(mid, deck + 0.05, z, w, 0.34, 0.55, cream);
  pen.box(mid, 18.55, z, w, 0.4, 0.75, cream);
  const n = Math.round(w / (far(f) ? 1.8 : 0.62));
  for (let i = 0; i < n; i++) {
    const u = x + (w * (i + 0.5)) / n;
    pen.box(u, deck + 0.35, z, 0.17, 2.05, 0.17, cream);
    if (f.fine) pen.box(u, deck + 0.7, z, 0.33, 0.62, 0.33, cream);
  }
}

// Both porches: posts, entablature, balustrade, landing and steps. The pen
// stands on the front line, and outer tells which end is away from the wall.
function porch(f, pen, depth, outer, ground, rear) {
  const { w } = pen, inner = outer > 0 ? 1 : w - 1, edge = outer > 0 ? w - 1 : 1, z = -0.95;
  post(f, pen, inner, z, ground);
  post(f, pen, edge, z, ground);
  post(f, pen, edge, rear, ground);
  // Landing, its brick base, and the low wall between the outer posts.
  pen.box(w / 2, ground, -depth / 2, w - 0.9, landing - ground, depth, granite);
  pen.box(edge, ground, (z + rear) / 2, 1.6, 4.85 - ground, z - rear, brick);
  pen.box(edge, 4.85, (z + rear) / 2, 1.8, 0.45, z - rear, cream);
  level(pen, 0.2, w - 0.2, -0.3, -depth, 13.45, 0xddd6c3);
  // Entablature on the front and the outer side.
  const side = outer > 0 ? w : 0, long = depth;
  pen.box(w / 2, 13.3, z, w, 1.8, 1.5, cream);
  pen.box(side - outer, 13.3, -long / 2, 1.5, 1.8, long, cream);
  pen.box(w / 2 + outer * 0.3, 15.45, z + 0.35, w + 0.6, 0.55, 2.5, cream);
  pen.box(w / 2 + outer * 0.42, 15.95, z + 0.45, w + 0.85, 0.27, 2.85, 0xf6f1e2);
  pen.box(side - outer * 0.65, 15.45, -long / 2, 2.4, 0.55, long, cream);
  pen.box(side - outer * 0.55, 15.95, -long / 2, 2.8, 0.26, long, 0xf6f1e2);
  level(pen, 0.1, w - 0.1, -0.5, -depth, deck - 0.02, 0x8d8b86);
  // Balustrade between solid corner posts.
  for (const [x, d] of [[inner, z], [edge, z], [edge, rear]]) {
    pen.box(x, deck, d, 1.35, 2.75, 1.35, cream);
    pen.box(x, 18.85, d, 1.6, 0.22, 1.6, cream);
  }
  balusters(f, pen, Math.min(inner, edge) + 0.67, Math.max(inner, edge) - 0.67, z);
  balusters(f, offset(pen, edge, 0, z, Math.PI / 2), 0.67, z - rear - 0.67, 0);
  if (!far(f)) {
    const n = Math.round(w / 0.9);
    for (let i = 0; i < n; i++) pen.box((w * (i + 0.5)) / n, 15.12, z + 0.95, 0.42, 0.33, 0.5, cream);
    const m = Math.round(long / 0.9);
    for (let i = 0; i < m; i++) pen.box(side + outer * 0.1, 15.12, -(long * (i + 0.5)) / m, 0.5, 0.33, 0.42, cream);
    pen.box(w / 2, 11.6, -depth / 2, 0.75, 1.4, 0.75, 0xe8e2cf);
    pen.box(w / 2, 13, -depth / 2, 0.1, 0.45, 0.1, iron);
  }
  steps(f, pen, ground);
}

// Granite steps between brick cheeks with scrolled sandstone copings.
function steps(f, pen, ground) {
  const { w } = pen, run = 6.3, n = far(f) ? 3 : 6, wide = w - 3.6;
  for (let i = 0; i < n; i++) {
    const top = landing - ((landing - ground - 0.6) * (i + 1)) / (n + 0.2);
    pen.box(w / 2, ground - 0.4, (run * (i + 0.5)) / n, wide, top - ground + 0.4, run / n, i % 2 ? 0x93908a : granite);
  }
  const line = [[-0.05, 4.95], [0.9, 4.9], [1.7, 4.6], [2.4, 4], [3, 3.2], [3.7, 2.6], [4.6, 2.35], [run + 0.2, 2.3]];
  for (const x of [1, w - 1]) {
    const foot = ground - 0.4, end = line.at(-1)[0];
    for (const e of [-0.75, 0.75]) pen.form([[x + e, foot, 0], [x + e, foot, end], ...line.map(([z, y]) => [x + e, y, z]).reverse()], 0, brick, "side");
    pen.box(x, foot, end - 0.05, 1.5, 2.3 - foot, 0.12, brick);
    for (let i = 1; i < line.length; i++) {
      const [z, y] = line[i - 1], [Z, Y] = line[i], c = i % 2 ? sandstone : 0x85503f;
      pen.form([[x - 0.95, Y + 0.32, Z], [x + 0.95, Y + 0.32, Z], [x + 0.95, y + 0.32, z], [x - 0.95, y + 0.32, z]], 0, c, "plan");
      for (const e of [-0.95, 0.95]) pen.form([[x + e, y - 0.05, z], [x + e, Y - 0.05, Z], [x + e, Y + 0.32, Z], [x + e, y + 0.32, z]], 0, sandstone, "side");
    }
    pen.box(x, 2.2, end + 0.08, 1.9, 0.44, 0.3, sandstone);
  }
  if (far(f)) return;
  const x = w / 2 - 1.1, y = (z) => landing - ((landing - ground - 0.4) * Math.max(0, z)) / run;
  for (const lift of [1.5, 3]) pen.form([[x, y(-1) + lift, -1], [x, y(0) + lift, 0], [x, y(run) + lift, run], [x, y(run) + lift + 0.14, run], [x, y(0) + lift + 0.14, 0], [x, y(-1) + lift + 0.14, -1]], 0, iron, "side");
  for (const z of [-1, 0.2, run / 2, run - 0.1]) pen.box(x, y(z) - 0.3, z, 0.13, 3.45, 0.13, iron);
}

function northWing(f, p) {
  const face = wall(f, p, [setback, north], [setback, left]), side = wall(f, p, [-25.1, north], [setback, north]);
  cornice(f, face, 2.65, 0, 0.02);
  cornice(f, side, 0, 0, 0.02);
  for (const x of [4, 9.3]) sash(f, face, x, 22.9, 2.9, 2.9, 4, 4);
  // Double door under a fanlight, at the back of the porch.
  // The shop next door has a stray block of City mesh in this porch. The door
  // stands three feet right of its photographed place to clear it.
  const x = 9.2, w = 5.4, top = 9.2, r = 2.9;
  arched(face, x, top + 0.45, 0.1, r + 0.35, r + 0.1, top, dark);
  arched(face, x, top + 0.45, 0.14, r, r - 0.25, landing, cream);
  arched(face, x, top + 0.5, 0.18, r - 0.35, r - 0.6, top + 0.5, pane);
  if (!far(f)) {
    for (const s of [-1, 1]) for (const [y, h] of [[0.4, 1.3], [2, 1.3], [3.6, 1], [4.9, 1]]) panel(face, x + (s * w) / 4, landing + y, 0.17, 2, h, shade);
    panel(face, x, landing, 0.18, 0.08, top - landing, 0x8d8674);
    for (let i = 1; i < 6; i++) {
      const t = (Math.PI * i) / 6;
      stroke(face, x, top + 0.5, x + 2.5 * Math.cos(t), top + 0.5 + 2.25 * Math.sin(t), 0.2, 0.1, cream);
    }
    archTrim(face, x, top + 0.5, 0.2, 1.25, 1.1, 0.1, cream);
  }
  porch(f, wall(f, p, [front, north], [front, left]), setback - front, -1, groundAt(f, 31), -6.6);
}
const groundAt = (f, n) => Math.min(-0.7, f.rise?.(...spot(f, front - 6, n)) ?? -1) - 0.1;

// The south porch leads to a glazed lobby set between the old clubhouse
// and the neighboring apartments.
function lobby(f, p) {
  const at = -45.2, deep = at - front;
  porch(f, wall(f, p, [front, right], [front, south]), deep, 1, groundAt(f, -25), -deep + 1.2);
  const glaze = (pen, low, high, pitch, bars) => {
    const { w } = pen, n = Math.max(1, Math.round(w / pitch));
    panel(pen, w / 2, low, 0.02, w, high - low, 0x2a3034);
    for (let i = 0; i < n; i++) for (let k = 0; k < bars; k++)
      pen.glass((w * (i + 0.5)) / n, low + ((high - low) * k) / bars + 0.12, 0.06, w / n - 0.24, (high - low) / bars - 0.24, 1);
  };
  const inner = wall(f, p, [at, right], [at, south + 0.4]);
  glaze(inner, landing, 13.45, 3.8, 1);
  inner.box(5.7, landing + 7.1, 0.12, 7.6, 0.22, 0.24, 0xcfd0cc);
  for (const x of [3.8, 5.7, 7.6]) inner.box(x, landing, 0.12, 0.2, 7.2, 0.24, 0xcfd0cc);
  const side = wall(f, p, [at, south + 0.4], [back, south + 0.4]);
  panel(side, side.w / 2, groundAt(f, -25), 0.03, side.w, 4.85 - groundAt(f, -25), brick);
  glaze(side, 4.85, 13.45, 4.6, 1);
  const s = wall(f, p, [at, south], [back, south]);
  s.box(s.w / 2, 13.3, -0.3, s.w, 1.8, 0.7, cream);
  s.box(s.w / 2, 15.45, 0, s.w, 0.75, 1.3, cream);
  level(s, 0, s.w, 0.6, -11.6, deck - 0.03, 0x8d8b86);
  if (!far(f)) balusters(f, s, 0.3, s.w, -0.95);
  // Glass stair hall above the lobby roof.
  const link = wall(f, p, [back, right], [back, south]);
  glaze(link, deck, 36.2, 3.9, 3);
  link.box(link.w / 2, 36.2, 0.2, link.w, 1.5, 0.5, zinc);
}

function clubhouse(f, p) {
  const flank = wall(f, p, [front, right], [back, right]), corner = wall(f, p, [setback, left], [front, left]);
  cornice(f, flank, 0, 0);
  cornice(f, corner, 0, 0);
  flank.box(1.6, 19.4, 0.16, 3.2, 0.52, 0.32, sandstone);
}

// Metal walls of the 2007 stage house, with glass at its southwest corner.
function stageHouse(f, p) {
  const low = 42.5, top = 52.4;
  const sides = [
    [wall(f, p, [-21.4, 27.9], [-21.4, -23]), 37.7, 14],
    [wall(f, p, [-21.5, -23], [55.6, -23]), low, 0],
    [wall(f, p, [55.6, -23], [55.6, 27.9]), low, 0],
    [wall(f, p, [55.6, 27.9], [-21.3, 27.9]), low, 0],
  ];
  for (const [i, [pen, foot]] of sides.entries()) {
    const { w } = pen;
    panel(pen, w / 2, foot, 0.05, w, top - foot, zinc);
    pen.box(w / 2, top - 0.35, 0.12, w, 0.45, 0.35, seam);
    // Glass takes 14 feet of the front and 8 of the side at that corner.
    const glass = i === 0 ? [w - 14, w] : i === 1 ? [0, 8] : null;
    if (!far(f)) {
      const n = Math.round(w / (f.fine ? 1.6 : 4.8));
      for (let k = 1; k < n; k++) {
        const x = (w * k) / n;
        if (!glass || x < glass[0] || x > glass[1]) panel(pen, x, foot, 0.08, 0.12, top - foot - 0.4, seam);
      }
    }
    if (!glass) continue;
    const [x, X] = glass, m = Math.round((X - x) / 3.5);
    panel(pen, (x + X) / 2, low + 1.6, 0.1, X - x, top - low - 2.1, 0xc4cbce);
    for (let k = 0; k < m; k++) pen.glass(x + ((X - x) * (k + 0.5)) / m, low + 1.8, 0.14, (X - x) / m - 0.3, top - low - 2.5, 1);
  }
}

export function drawPudding(f, p) {
  if (f.row !== 7055) return false;
  if (!f.front) return true;
  facade(f, p);
  banner(f, p);
  clubhouse(f, p);
  northWing(f, p);
  lobby(f, p);
  stageHouse(f, p);
  return true;
}
