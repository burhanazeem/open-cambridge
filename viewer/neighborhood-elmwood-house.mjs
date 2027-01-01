// Elmwood, 33 Elmwood Avenue, built in 1767. The City mesh supplies the main
// house, its hipped roof and the gambrel wing. The near display opens the
// north porch and lowers two flat roofs to the level under their railings.
import { offset, panel, stroke } from "./neighborhood-harvard-joinery.mjs";

const yellow = 0xe6cb96, white = 0xf0eee6, shade = 0xc9c5b8, glass = 0x46525b, green = 0x1f3b33, black = 0x2a2a2b, pot = 0xa4573d;
const brick = 0x6b463c, brickLight = 0x775045, foot = 0x7f7870, hedge = [0x3a4d2e, 0x42562f, 0x33462b], gutter = 0x5e6f62, deck = 0x8f9492;

// Survey feet: s runs north along the front, n runs east to the lawn.
const center = [-7103.1, -979], turn = (16.4 * Math.PI) / 180, S = [Math.sin(turn), Math.cos(turn)], E = [S[1], -S[0]];
export const width = 51.1, depth = 45, eave = 35.6;
export const porch = { s: [51.1, 58.6], n: [-29.4, -1.9], floor: 4.8, soffit: 14.4, roof: 16.4 };
export const chimneys = [[-23.3, 38.15], [-23.65, 12.8]]; // n, s
const world = (s, n) => [center[0] + s * S[0] + n * E[0], center[1] + s * S[1] + n * E[1]];
const local = (x, y) => { const X = x - center[0], Y = y - center[1]; return [X * S[0] + Y * S[1], X * E[0] + Y * E[1]]; };

export const elmwood = {
  7965: {
    id: "306-16", name: "Elmwood", kind: "wood", tone: yellow, floors: 3, use: "residential", bearing: 106.4, frontWidth: 51.1,
    // Keep the lot eligible, so the garage and stable keep their own drawings.
    keepAutomatic: true,
    blank: true, entry: false, upper: true, section: true, screenFinish: true, minH: 3, minW: 1, roof: 0x8d949a,
    sourceDate: "2010-04-14", sourcePeak: 52.298, sourceHeight: 48.4, displayShape: finish,
    shapeNote: "The City model closes the north porch and caps two flat roofs at the top of their railings. The illustration opens the porch and lowers those roofs to the level in the 2021 laser survey.",
    exteriorSource: {
      label: "Wikimedia Commons · Midnightdreary, November 2008",
      url: "https://commons.wikimedia.org/wiki/File:Elmwood-Fall08.jpg",
    },
    exteriorNote: "Photographs guide the east front. The other sides are estimated.",
  },
};

// Leave any other survey as it was.
function finish(shape, { base }) {
  if (shape.vertices.length !== 300 || shape.index.length !== 507) return shape;
  const v = [...shape.vertices], ix = [], { s: [a, A], n: [m, M], soffit, roof } = porch;
  const at = (i) => [...local(v[3 * i], v[3 * i + 1]), v[3 * i + 2] - base];
  for (let i = 0; i < shape.index.length; i += 3) {
    const t = [0, 1, 2].map((k) => at(shape.index[i + k])), all = (test) => t.every(test);
    const flat = t.every((q) => Math.abs(q[2] - t[0][2]) < 0.1);
    // The three closed sides of the porch.
    if (!flat && all(([s, n, h]) => s > 50.7 && h < 19.7 && (Math.abs(s - A) < 0.4 || ((Math.abs(n - M) < 0.4 || Math.abs(n - m) < 0.4))))) continue;
    ix.push(shape.index[i], shape.index[i + 1], shape.index[i + 2]);
  }
  for (let i = 0; i < v.length / 3; i++) {
    const [s, n, h] = at(i);
    if ((Math.abs(h - 19.3) < 0.35 && s > 50.5 && n > -42) || (Math.abs(h - 20.1) < 0.35 && s < 14)) v[3 * i + 2] = base + roof;
    if (h > 51 && h < 53) v[3 * i + 2] = base + 49.4;
  }
  const face = (...points) => {
    const first = v.length / 3;
    for (const [s, n, h] of points) v.push(...world(s, n), base + h);
    for (let i = 2; i < points.length; i++) ix.push(first, first + i - 1, first + i);
  };
  // House wall behind the porch, the vestibule's side and the entablature.
  const b = 53.2;
  face([a, M, 0], [a, m, 0], [a, m, roof], [a, M, roof]);
  face([a, m, 0], [b, m, 0], [b, m, roof], [a, m, roof]);
  face([a, M, soffit], [A, M, soffit], [A, M, roof], [a, M, roof]);
  face([A, M, soffit], [A, m, soffit], [A, m, roof], [A, M, roof]);
  face([A, m, soffit], [b, m, soffit], [b, m, roof], [A, m, roof]);
  face([a, m, soffit], [A, m, soffit], [A, M, soffit], [a, M, soffit]);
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

// Six-over-six sash in a flat casing with a molded cap.
function sash(f, pen, x, y, w, h, { cap = true, rows = 4, cols = 4 } = {}) {
  if (far(f)) return panel(pen, x, y, 0.1, w, h, glass);
  panel(pen, x, y - 0.25, 0.08, w + 1.1, h + 0.75, white);
  if (near(f)) pen.box(x, y - 0.55, 0.15, w + 1.35, 0.35, 0.45, white);
  if (cap) { pen.box(x, y + h + 0.45, 0.12, w + 1.2, 0.45, 0.35, white); pen.box(x, y + h + 0.9, 0.2, w + 1.75, 0.28, 0.65, white); }
  if (!near(f)) return panel(pen, x, y, 0.13, w, h, glass);
  pen.glass(x, y, 0.13, w, h);
  const half = rows > 3 ? 0.5 : 1 / 3;
  panel(pen, x, y + h * half - 0.09, 0.2, w, 0.18, white);
  if (f.mobile) return;
  for (let i = 1; i < cols; i++) panel(pen, x - w / 2 + (w * i) / cols, y, 0.17, 0.08, h, white);
  for (let i = 1; i < rows; i++) if (Math.abs(i / rows - half) > 0.01) panel(pen, x, y + (h * i) / rows - 0.04, 0.17, w, 0.08, white);
}

// Turned balusters between square posts.
function balustrade(f, pen, from, to, y, z, height = 2.6) {
  const w = to - from, x = (from + to) / 2;
  pen.box(x, y, z, w, 0.22, 0.3, white);
  pen.box(x, y + height - 0.25, z, w, 0.25, 0.42, white);
  const posts = Math.max(1, Math.round(w / 12));
  for (let i = 0; i <= posts; i++) {
    const at = from + (w * i) / posts;
    pen.box(at, y, z, 0.55, height + 0.05, 0.55, white);
    if (near(f)) pen.box(at, y + height + 0.05, z, 0.75, 0.16, 0.75, white);
  }
  if (far(f)) return;
  const n = Math.round(w / (near(f) ? 0.72 : 1.8));
  for (let i = 1; i < n; i++) {
    const at = from + (w * i) / n;
    if (near(f) && !f.mobile) { pen.box(at, y + 0.2, z, 0.18, height - 0.4, 0.18, white); pen.box(at, y + height * 0.32, z, 0.32, height * 0.24, 0.32, white); }
    else pen.box(at, y + 0.2, z, near(f) ? 0.24 : 0.5, height - 0.4, 0.2, white);
  }
}

function cornice(f, pen, from, to, top, k = 1) {
  const x = (from + to) / 2, w = to - from;
  for (const [y, h, d, c] of [[-2.2, 0.95, 0.35, white], [-1.25, 0.4, 0.8, white], [-0.85, 0.5, 1.7, white], [-0.35, 0.35, 2, white], [0, 0.2, 2.1, gutter]])
    pen.box(x, top + y * k, (d * k) / 2 - 0.02, w, h * k, d * k, c);
  if (near(f)) for (let i = 0; i < w / 0.85 - 1; i++) pen.box(from + 0.45 + i * 0.85, top - 1.3 * k, 0.9 * k, 0.4, 0.42 * k, 0.36, white);
}

function pilaster(pen, x, y, h, w = 0.95) {
  pen.box(x, y, 0.2, w, h, 0.45, white);
  pen.box(x, y, 0.25, w + 0.25, 0.5, 0.55, white);
  pen.box(x, y + h - 0.45, 0.25, w + 0.28, 0.45, 0.6, white);
}

function centerpiece(f, pen, x) {
  // Doorway with pilasters and a full entablature.
  panel(pen, x, 5.2, 0.08, 8.6, 10, white);
  panel(pen, x, 5.3, 0.16, 3.6, 8.1, green);
  pen.box(x, 15.2, 0.25, 9, 0.9, 0.6, white);
  pen.box(x, 16.1, 0.55, 10.4, 0.45, 1.2, white);
  // Window above, in a pedimented frame that stands on a panel.
  panel(pen, x, 16.5, 0.08, 8.3, 10.6, white);
  pen.box(x, 18.5, 0.2, 8.5, 0.35, 0.5, white);
  sash(f, pen, x, 19.2, 2.9, 5.7, { cap: false });
  pen.box(x, 26.6, 0.22, 8.7, 0.75, 0.5, white);
  pen.box(x, 27.3, 0.35, 9.1, 0.3, 0.9, white);
  pen.form([[x - 4.4, 27.6], [x + 4.4, 27.6], [x, 29.3]], 0.12, white);
  for (const s of [-1, 1]) stroke(pen, x + s * 4.55, 27.65, x, 29.45, 0.55, 0.42, white);
  if (far(f)) return;
  for (const s of [-1, 1]) {
    pilaster(pen, x + s * 3.55, 5.2, 10);
    pilaster(pen, x + s * 3.35, 18.9, 7.7, 0.85);
    panel(pen, x + s * 2.15, 5.2, 0.18, 0.3, 8.9, shade);
  }
  panel(pen, x, 13.5, 0.18, 4.6, 0.25, shade);
  if (!near(f)) return;
  for (const s of [-0.85, 0.85]) for (const [y, h] of [[5.8, 1.4], [7.7, 2.3], [10.5, 2]]) panel(pen, x + s, y, 0.2, 1.15, h, 0x2b4a41);
  panel(pen, x + 1.45, 9.2, 0.26, 0.2, 0.3, 0xc4a462);
  pen.box(x, 17.6, 0.2, 0.4, 0.5, 0.3, shade);
  for (let i = -5; i <= 5; i++) pen.box(x + i * 0.75, 27, 0.5, 0.3, 0.3, 0.25, white);
}

function frontSteps(f, pen, x) {
  // Brick landing and two flights down to the garden walk.
  const tread = 1.15, rise = 0.56;
  pen.box(x, -3, 2.4, 8.2, 8.1, 4.8, brick);
  for (let i = 0; i < 4; i++) pen.box(x, -3, 4.8 + tread * (i + 0.5), 7.6, 8.1 - rise * (i + 1), tread, i % 2 ? brick : brickLight);
  const mid = 4.8 + tread * 4;
  pen.box(x, -3, mid + 1.6, 7.6, 8.1 - rise * 5, 3.2, brickLight);
  for (let i = 0; i < 4; i++) pen.box(x, -3, mid + 3.2 + tread * (i + 0.5), 7.6, 8.1 - rise * (i + 6), tread, i % 2 ? brick : brickLight);
  if (far(f)) return;
  for (const s of [-1, 1]) {
    const at = x + s * 3.5;
    pen.box(at, 5, 4.6, 0.1, 2.9, 0.1, black);
    pen.box(at, 2.6, mid, 0.1, 3.1, 0.1, black);
    pen.form([[at, 7.8, 4.6], [at, 5.6, mid], [at, 5.75, mid], [at, 7.95, 4.6]], 0, black, "side");
    // White lamp posts beside the walk.
    const post = x + s * 5.2, z = mid + 5;
    pen.box(post, -2, z, 0.42, 9.4, 0.42, white);
    pen.box(post, 7.4, z, 0.5, 0.2, 0.5, black);
    pen.box(post, 7.6, z, 0.75, 1.1, 0.75, 0xd9d6c4);
    pen.box(post, 8.7, z, 0.95, 0.2, 0.95, black);
    pen.box(post, 8.9, z, 0.45, 0.35, 0.45, black);
    // Clipped yews on the raised bed.
    for (let i = 0; i < 9; i++) {
      const u = x + s * (6.2 + i * 2.35);
      if (u > 0.4 && u < width - 0.4) pen.box(u, -2, 4.1 + (i % 3) * 0.18, 2.5, 6.6 + ((i * 7) % 5) * 0.13, 3.1 + (i % 2) * 0.25, hedge[(i * 5) % 3]);
    }
  }
}

const bays = [6.6, 14.5, 25.6, 36.6, 44.5], side = [6.2, 16.8, 28.2, 38.8];

function house(f, p) {
  const front = wall(f, p, [0, 0], [width, 0]), x = bays[2];
  for (const [i, at] of bays.entries()) {
    if (i !== 2) { sash(f, front, at, 8.3, 3.3, 6); sash(f, front, at, 19.2, 3.3, 5.8); }
    sash(f, front, at, 29.8, 3.1, 3.1, { cap: false, rows: 3 });
  }
  centerpiece(f, front, x);
  const south = wall(f, p, [0, -depth], [0, 0]), north = wall(f, p, [width, 0], [width, -depth]), back = wall(f, p, [width, -depth], [0, -depth]);
  for (const at of side) for (const pen of [south, north]) {
    if (pen === south && at !== side[2]) sash(f, pen, at, 8.3, 3.2, 6);
    sash(f, pen, at, 19.2, 3.2, 5.8);
    sash(f, pen, at, 29.8, 3, 3.1, { cap: false, rows: 3 });
  }
  // Garden door on the south side.
  panel(south, side[2], 5.2, 0.08, 4.8, 9.4, white);
  panel(south, side[2], 5.3, 0.14, 3.2, 7.9, glass);
  if (near(f)) for (let i = 1; i < 5; i++) panel(south, side[2], 5.3 + i * 1.58, 0.18, 3.2, 0.12, white);
  south.box(side[2], -3, 1.6, 6, 8, 3.2, brick);
  south.box(side[2], -3, 3.9, 6, 6.6, 1.4, brickLight);
  for (const at of bays) {
    sash(f, back, at, 19.8, 3.2, 5.4);
    sash(f, back, at, 29.8, 3, 3.1, { cap: false, rows: 3 });
  }
  for (const at of [18.5, 26.5, 34]) sash(f, back, at, 8.3, 3.2, 6);
  // Brick foot, cornice and roof balustrade on all four sides.
  for (const pen of [front, south, north, back]) {
    if (pen !== north) pen.box(pen.w / 2, -3, 0.12, pen.w + 0.3, 7.2, 0.4, foot);
    cornice(f, pen, -2, pen.w + 2, eave - 0.05);
    balustrade(f, pen, 1.3, pen.w - 1.3, eave + 0.45, -1.3, 2.7);
  }
  frontSteps(f, front, x);
}

function porchWork(f, p) {
  const { s: [a, A], n: [m, M], floor, soffit, roof } = porch;
  const pen = wall(f, p, [A, M], [A, m]), w = pen.w, end = wall(f, p, [a, M], [A, M]), behind = wall(f, p, [a, M], [a, m]);
  pen.box(w / 2, -3, -3.75, w, floor + 3, 7.5, brick);
  pen.box(w / 2, floor - 0.35, -3.6, w + 0.8, 0.4, 8, shade);
  cornice(f, pen, -1, w + 0.6, roof + 0.05, 0.62);
  cornice(f, end, 0, end.w + 1, roof + 0.05, 0.62);
  for (const t of [0.7, 9.4, 18.1, w - 0.7]) {
    pen.box(t, floor, -0.75, 1.3, 0.35, 1.3, white);
    pen.column(t, floor + 0.35, -0.75, 0.95, soffit - floor - 0.8, white);
    pen.box(t, soffit - 0.45, -0.75, 1.3, 0.45, 1.3, white);
  }
  balustrade(f, pen, 0.4, w - 0.4, roof + 0.1, -0.5);
  balustrade(f, end, 0.3, end.w - 0.6, roof + 0.1, -0.5);
  for (const at of [4.5, 22.5]) sash(f, behind, at, 7.6, 3.3, 5.7);
  // Porch door, facing the drive.
  panel(behind, 13.6, floor, 0.08, 5, 9.3, white);
  panel(behind, 13.6, floor, 0.14, 3.5, 7.6, green);
  if (near(f)) panel(behind, 13.6, floor + 3.6, 0.18, 2.4, 3.2, glass);
  // Steps at the east end of the porch.
  for (let i = 0; i < 6; i++) end.box(end.w / 2, -3, 1.1 * (i + 0.5), 6, floor + 3 - 0.72 * (i + 1), 1.1, i % 2 ? brick : brickLight);
  const lobby = wall(f, p, [53.2, m], [53.2, -40.5]);
  lobby.box(lobby.w / 2, -3, 0.12, lobby.w, 7.4, 0.4, foot);
  sash(f, lobby, lobby.w / 2, 8, 3, 5.4);
  cornice(f, lobby, 0, lobby.w + 0.4, roof + 0.05, 0.62);
  balustrade(f, lobby, 0.4, lobby.w - 0.4, roof + 0.1, -0.5);
}

function wings(f, p) {
  // Library wing: one tall story behind the southwest corner.
  for (const [from, to, xs, rail = true] of [
    [[-20.9, -65.7], [-20.9, -41.5], [6, 18.2]], [[-20.9, -41.5], [-0.1, -41.5], [6, 15]],
    [[2.1, -65.7], [-20.9, -65.7], [6.5]], [[12.4, -61.8], [2.1, -61.8], [5]], [[12.4, -45], [12.4, -61.8], [8.4]],
  ]) {
    const pen = wall(f, p, from, to);
    pen.box(pen.w / 2, -3, 0.12, pen.w + 0.2, 6.6, 0.4, foot);
    for (const x of xs) sash(f, pen, x, 7.4, 3.3, 6.2);
    cornice(f, pen, -1, pen.w + 1, porch.roof + 0.05, 0.62);
    if (rail) balustrade(f, pen, 0.4, pen.w - 0.4, porch.roof + 0.1, -0.5);
  }
  const chimney = (n, s, w, d, low, top) => {
    const [x, z] = spot(f, s, n), [X, Z] = spot(f, s + 1, n), pen = offset(p, x, 0, z, Math.atan2(z - Z, X - x));
    pen.box(0, low, 0, w, top - low, d, yellow);
    pen.box(0, top - 0.2, 0, w + 0.3, 1.1, d + 0.3, black);
    if (!far(f)) for (const u of [-1, 0, 1]) for (const v of near(f) ? [-1, 1] : [0]) pen.column(u * w * 0.29, top + 0.9, v * d * 0.22, 0.95, 1.9, pot);
  };
  chimney(-62.4, -9.6, 4.2, 3, 0, 31.2);
  for (const [n, s] of chimneys) chimney(n, s, 5, 5.2, 41, 49.4);
  // Gambrel service wing, with a dormer to the drive and two to the garden.
  const drive = wall(f, p, [51.2, -57.7], [51.2, -91]), garden = wall(f, p, [26.8, -91], [26.8, -57.7]), end = wall(f, p, [51.2, -91], [26.8, -91]);
  for (const [pen, xs] of [[drive, [5, 13, 21, 28.5]], [garden, [5, 13, 21, 28.5]], [end, [7, 17.4]]]) {
    pen.box(pen.w / 2, -3, 0.12, pen.w + 0.2, 5, 0.4, foot);
    for (const x of xs) sash(f, pen, x, 6.4, 2.9, 5.2);
  }
  cornice(f, drive, -0.4, drive.w + 0.4, 18.2, 0.5);
  cornice(f, garden, -0.4, garden.w + 0.4, 19.3, 0.5);
  for (const x of [8.4, 16]) sash(f, end, x, 19.6, 2.6, 4.2, { cap: false });
  for (const [from, to] of [[[50.9, -70.8], [50.9, -75.3]], [[27.55, -84.1], [27.55, -79.9]], [[27.6, -68.2], [27.6, -63.9]]]) {
    const pen = wall(f, p, from, to);
    sash(f, pen, pen.w / 2, 21, 2.4, 3.4, { cap: false });
  }
  const link = wall(f, p, [48.8, -45], [48.8, -57.7]);
  sash(f, link, 8.8, 7, 2.6, 5);
  panel(link, 3.8, 4.4, 0.08, 4.4, 8.8, white);
  panel(link, 3.8, 4.4, 0.14, 3.1, 7.2, green);
  for (let i = 0; i < 5; i++) link.box(3.8, -3, 1.1 * (i + 0.5), 5.4, 7.4 - 0.72 * (i + 1), 1.1, i % 2 ? brick : brickLight);
}

export function elmwoodHouse(f, p) {
  if (f.row !== 7965) return false;
  if (!f.front) return true;
  house(f, p);
  porchWork(f, p);
  wings(f, p);
  return true;
}
