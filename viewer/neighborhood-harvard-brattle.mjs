// Brattle Hall, the gambrel-roofed theatre at 40 Brattle Street.
// The 2010 City mesh supplies the walls, roof planes, dormers and vents.
// It carries the front marquee down to the ground as a solid block.
// The near display opens that block so the marquee hangs over the steps.
import { offset, panel, stroke, arched, archTrim, light, arc } from "./neighborhood-harvard-joinery.mjs";

const brick = 0x74403a, umber = 0x4f2c29, cream = 0xe3dabd, shade = 0xbfb390, boards = 0xb6a47c, lap = 0x94835f;
const iron = 0x23262a, glass = 0x39434a, dark = 0x1e2224, granite = 0x9b9a97, copper = 0x7fae98, seam = 0x5f8c7a;
const shingle = 0x6b4a42, navy = 0x27324f;

// Local feet: a runs right along the front, n runs back from Brattle Street.
const center = [-2566, -1628], axis = [-0.54464, 0.83867];
const front = -55.4, landing = 4.5;
// The gable's outline in the City mesh, from the left eave to the right.
export const gambrel = [[-24, 17.4], [-12.2, 29.8], [-0.5, 37.45], [10.5, 29.8], [21.3, 17.4]];
const far = (f) => f.dist > (f.mobile ? 170 : 290);

export const brattle = {
  7349: {
    id: "355-8", name: "Brattle Hall", recorded: "Brattle Hall", tone: brick, kind: "brick", use: "civic",
    bearing: 57, frontWidth: 9.8, upper: true, section: true, blank: true, screenFinish: true,
    floors: 2, minH: 3, minW: 1.2, roof: shingle,
    sourceDate: "2010-04-14", sourcePeak: 48.941, sourceHeight: 41.7,
    displayShape: openMarquee,
    shapeNote: "The illustration opens the space under the front marquee. The City model shows a solid block there.",
  },
};

const local = (x, y) => [
  (x - center[0]) * axis[0] + (y - center[1]) * axis[1],
  (y - center[1]) * axis[0] - (x - center[0]) * axis[1],
];

// Take away the ten triangles of the marquee block that stand clear of the
// wall, then close the wall behind them. Any other mesh is left alone.
function openMarquee(shape, { base }) {
  const { vertices: v, index } = shape, keep = [];
  const at = (i) => [...local(v[3 * i], v[3 * i + 1]), v[3 * i + 2] - base];
  let cut = 0;
  for (let i = 0; i < index.length; i += 3) {
    const tri = [index[i], index[i + 1], index[i + 2]], points = tri.map(at);
    const block = points.some(([, n]) => n < front - 3) && points.every(([a, n]) => a > -5.5 && a < 5.1 && n < front + 0.4);
    if (block) cut++;
    else keep.push(...tri);
  }
  if (cut < 8 || cut > 10) return shape;
  const corner = (side, high) => {
    let best = -1;
    for (let i = 0; i < v.length / 3; i++) {
      const [a, n, h] = at(i);
      if (Math.abs(n - front) < 0.25 && Math.abs(a - side) < 0.35 && h > 10 === high && (high ? h < 20 : h < 5)) best = i;
    }
    return best;
  };
  const [a, b, c, d] = [corner(-5.1, false), corner(4.7, false), corner(4.7, true), corner(-5.1, true)];
  if ([a, b, c, d].includes(-1)) return shape;
  keep.push(a, b, c, a, c, d);
  return { ...shape, index: Uint32Array.from(keep) };
}

function spot(f, a, n) {
  const x = center[0] + a * axis[0] - n * axis[1] - f.X, y = center[1] + a * axis[1] + n * axis[0] - f.Y;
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

function sash(f, pen, x, y, w, h, rows = 4) {
  light(f, pen, x, y, w, h, cream, 2, rows);
  if (!far(f)) pen.box(x, y - 0.42, 0.16, w + 0.75, 0.3, 0.45, umber);
}

// Flat brick arch over the front windows.
function soldier(f, pen, x, y, w) {
  if (far(f)) return;
  pen.form([[x - w / 2, y], [x + w / 2, y], [x + w / 2 + 0.35, y + 0.75], [x - w / 2 - 0.35, y + 0.75]], 0.1, umber);
}

function palladian(f, pen, x) {
  const sill = 18.8, spring = 24.7, r = 3.05;
  arched(pen, x, spring, 0.1, r + 0.85, r + 0.85, spring, umber);
  arched(pen, x, spring, 0.14, r, r, sill, cream);
  arched(pen, x, spring + 0.15, 0.18, r - 0.35, r - 0.35, spring + 0.15, glass);
  for (const [u, w] of [[-2.05, 1.05], [0, 2.4], [2.05, 1.05]]) panel(pen, x + u, sill + 0.35, 0.18, w, 5.1, glass);
  pen.box(x, sill - 0.35, 0.2, 2 * r + 0.7, 0.35, 0.6, umber);
  if (far(f)) return;
  pen.box(x, spring - 0.2, 0.2, 2 * r, 0.36, 0.3, cream);
  for (const s of [-1, 1]) pen.box(x + s * 1.36, sill, 0.2, 0.3, spring - sill, 0.28, cream);
  // An inner arch over the center light, with bars running to the outer one.
  archTrim(pen, x, spring + 0.15, 0.24, 1.2, 1.2, 0.24, cream);
  for (let i = 1; i < 8; i++) {
    const t = (Math.PI * i) / 8, c = Math.cos(t), s = Math.sin(t);
    stroke(pen, x + 1.3 * c, spring + 0.15 + 1.3 * s, x + 2.75 * c, spring + 0.15 + 2.75 * s, 0.23, 0.13, cream);
  }
  pen.form([[x - 0.32, spring + r - 0.1], [x + 0.32, spring + r - 0.1], [x + 0.5, spring + r + 1.3], [x - 0.5, spring + r + 1.3]], 0.3, cream);
  if (!f.fine) return;
  for (let i = 1; i < 6; i++) panel(pen, x, sill + 0.35 + i * 0.85, 0.22, 5.1, 0.08, cream);
  for (const u of [-2.05, -0.6, 0, 0.6, 2.05]) panel(pen, x + u, sill + 0.35, 0.22, 0.08, 5.1, cream);
}

// Raking trim follows the five points of the gable and stands off the brick.
function rakes(f, pen, shift) {
  for (let i = 1; i < gambrel.length; i++) {
    const [a, h] = gambrel[i - 1], [A, H] = gambrel[i], x = a + shift, X = A + shift, d = 1.05, out = 0.85;
    pen.form([[x, h - d], [X, H - d], [X, H + 0.15], [x, h + 0.15]], out, cream);
    pen.form([[x, h - d, 0], [X, H - d, 0], [X, H - d, out], [x, h - d, out]], 0, shade, "plan");
    if (!far(f)) pen.form([[x, h - 0.25], [X, H - 0.25], [X, H + 0.2], [x, h + 0.2]], out + 0.08, 0xf0e9d2);
  }
  // Short level returns at the feet.
  for (const [x, s] of [[gambrel[0][0] + shift, 1], [gambrel[4][0] + shift, -1]]) {
    pen.box(x + s * 1.35, 16.1, 0.45, 3.9, 1.05, 1.1, cream);
    pen.box(x + s * 1.35, 17.05, 0.5, 4.2, 0.25, 1.35, 0xf0e9d2);
  }
}

function marquee(f, p, pen, x) {
  const w = 10.6, out = 3.9, low = 12.9;
  pen.box(x, low, out / 2, w, 2.15, out, cream);
  pen.box(x, low + 2.1, out / 2, w + 0.7, 0.35, out + 0.4, 0xf0e9d2);
  pen.box(x, low - 0.12, out / 2, w - 0.5, 0.14, out - 0.3, shade);
  // The last argument picks the serif face of the painted letters.
  const [u, z] = spot(f, -0.2, front - out - 0.06);
  p.sign(u, low + 0.32, z, 8.7, 1.45, "BRATTLE HALL", null, 0x25231f, pen.turn, 0, 0);
  if (far(f)) return;
  // Rows of small rounded crests along the three open edges.
  const crest = (q, length, n) => {
    for (let i = 0; i < n; i++) {
      const u = -length / 2 + (length * (i + 0.5)) / n, r = (length / n) * 0.42;
      q.form(arc(u, low + 2.75, r, 0.72, f.fine ? 8 : 4, 0, Math.PI), 0, cream);
    }
    q.box(0, low + 2.4, -0.08, length, 0.4, 0.14, cream);
  };
  crest(offset(pen, x, 0, out + 0.1), w, 11);
  for (const s of [-1, 1]) {
    crest(offset(pen, x + s * w / 2, 0, out / 2, (s * Math.PI) / 2), out, 4);
    pen.box(x + s * w / 2, low + 2.4, out, 0.4, 1.35, 0.4, cream);
  }
  if (!f.fine) return;
  for (const u of [-3.6, 0, 3.6]) {
    pen.box(x + u, low + 4.5, 0.75, 0.09, 0.09, 1.5, iron);
    pen.box(x + u, low + 4.15, 1.55, 0.5, 0.42, 0.5, iron);
  }
}

function doors(f, pen, x) {
  const w = 7.6, top = 12.75;
  panel(pen, x, landing, 0.1, w, top - landing, dark);
  for (const [u, k] of [[-2.95, 1.25], [-1.1, 1.9], [1.1, 1.9], [2.95, 1.25]]) {
    panel(pen, x + u, landing + 0.9, 0.16, k, 5.5, 0x4b545a);
    panel(pen, x + u, landing + 6.75, 0.16, k, 1.15, 0x4b545a);
  }
  if (!f.fine) return;
  for (const s of [-1, 1]) {
    pen.box(x + s * 0.3, landing + 2.6, 0.28, 0.1, 1.5, 0.14, 0xb9b4a2);
    for (let i = 1; i < 4; i++) panel(pen, x + s * 2.95, landing + 0.9 + i * 1.37, 0.19, 1.25, 0.1, dark);
  }
}

// Seven granite steps between sloping brick cheeks and iron rails.
function steps(f, pen, x) {
  const w = 7.4, deep = 2.2, run = 7.4, n = far(f) ? 3 : 7, base = Math.min(0, f.rise?.(...spot(f, -0.2, front - 9)) ?? 0) - 0.6;
  pen.box(x, base, deep / 2, w, landing - base, deep, granite);
  for (let i = 0; i < n; i++) {
    const top = landing * (1 - (i + 1) / (n + 0.15)), z = deep + (run * i) / n;
    pen.box(x, base, z + run / n / 2, w, top - base, run / n, i % 2 ? 0x94938f : granite);
  }
  for (const s of [-1, 1]) {
    const u = x + s * (w / 2 + 0.5);
    for (const e of [-0.5, 0.5]) pen.form([[u + e, base, 0], [u + e, base, deep + run], [u + e, 1.1, deep + run], [u + e, landing + 0.5, deep], [u + e, landing + 0.5, 0]], 0, brick, "side");
    pen.form([[u - 0.55, 1.1, deep + run], [u + 0.55, 1.1, deep + run], [u + 0.55, landing + 0.5, deep], [u - 0.55, landing + 0.5, deep]], 0, umber, "plan");
    pen.form([[u - 0.55, landing + 0.5, deep], [u + 0.55, landing + 0.5, deep], [u + 0.55, landing + 0.5, 0], [u - 0.55, landing + 0.5, 0]], 0, umber, "plan");
    pen.box(u, base, deep + run + 0.02, 1.1, 1.15 - base, 0.1, brick);
    if (far(f)) continue;
    const y = (z) => z < deep ? landing + 3.3 : landing + 3.3 - ((landing - 0.55) * (z - deep)) / run;
    const bar = (z, Z, lift) => pen.form([[u, y(z) + lift, z], [u, y(Z) + lift, Z], [u, y(Z) + lift + 0.14, Z], [u, y(z) + lift + 0.14, z]], 0, iron, "side");
    for (const lift of [0, -2.5]) { bar(0, deep, lift); bar(deep, deep + run, lift); }
    const count = f.fine ? 20 : 7;
    for (let i = 0; i <= count; i++) {
      const z = ((deep + run) * i) / count;
      pen.box(u, y(z) - 2.75, z, 0.08, 2.8, 0.08, iron);
    }
  }
}

// The basement areas either side of the steps, fenced at the sidewalk.
function areas(f, pen, x) {
  const out = 8.7;
  for (const [from, to] of [[0.3, x - 5.1], [x + 5.1, 45]]) {
    const mid = (from + to) / 2, w = to - from, base = -1.4;
    pen.box(mid, base, out, w, 0.65 - base, 0.8, brick);
    pen.box(mid, 0.6, out, w, 0.14, 0.95, umber);
    for (const u of [from, to]) pen.box(u, base, out / 2, 0.5, 0.65 - base, out, brick);
    pen.form([[from + 0.3, 0.35, out - 0.4], [to - 0.3, 0.35, out - 0.4], [to - 0.3, 0.35, 0.05], [from + 0.3, 0.35, 0.05]], 0, 0x2b2d2f, "plan");
    if (far(f)) continue;
    const fence = (q, length) => {
      for (const y of [1.05, 3.6]) q.box(0, y, 0, length, 0.11, 0.11, iron);
      const n = Math.round(length / (f.fine ? 0.5 : 1.3));
      for (let i = 0; i <= n; i++) q.box(-length / 2 + (length * i) / n, 0.7, 0, 0.07, 3.3, 0.07, iron);
    };
    fence(offset(pen, mid, 0, out), w);
    fence(offset(pen, from === 0.3 ? from : to, 0, out / 2, Math.PI / 2), out);
  }
}

function flag(f, pen, x) {
  // Pole from the arched window's sill, angled up and to the right.
  const a = [x + 0.5, 17.9, 0.3], b = [x + 4.1, 23.4, 5.6], w = 0.09;
  for (const s of [-1, 1]) pen.form([[a[0], a[1] - w, a[2]], [a[0], a[1] + w, a[2]], [b[0], b[1] + w, b[2]], [b[0], b[1] - w, b[2]]], 0.02 * s, 0xe8e6de);
  pen.box(b[0], b[1], b[2], 0.32, 0.32, 0.32, 0xd8c078);
  if (far(f)) return;
  // The cloth hangs in folds from the outer half of the pole.
  const at = (t) => a.map((v, i) => v + (b[i] - v) * t), n = 7;
  for (let i = 0; i < n; i++) {
    const [p, q] = [at(0.48 + (0.47 * i) / n), at(0.48 + (0.47 * (i + 1)) / n)], drop = 3.4;
    const tone = i > 3 ? 0x2d3658 : i % 2 ? 0xe9e4da : 0xa8323a;
    pen.form([[p[0], p[1] - drop, p[2]], [q[0], q[1] - drop - 0.6, q[2]], [q[0], q[1], q[2]], [p[0], p[1], p[2]]], 0, tone);
    if (i > 3) pen.form([[p[0], p[1] - drop, p[2]], [q[0], q[1] - drop - 0.6, q[2]], [q[0], q[1] - drop / 2, q[2]], [p[0], p[1] - drop / 2, p[2]]], 0.03, i % 2 ? 0xa8323a : 0xe9e4da);
  }
}

function gable(f, p) {
  const pen = wall(f, p, [-24, front], [21.3, front]), shift = 24, mid = shift - 0.2;
  rakes(f, pen, shift);
  palladian(f, pen, shift - 0.4);
  for (const [a, y, w, h, rows] of [[-7.1, 20.2, 2, 4.4, 4], [6.2, 20.2, 2, 4.4, 4], [-19.9, 12.4, 2.1, 3.2, 3], [17.4, 12.4, 2.1, 3.2, 3], [-7, 7.8, 2.1, 4.3, 4], [6.4, 7.8, 2.1, 4.3, 4]]) {
    sash(f, pen, shift + a, y, w, h, rows);
    soldier(f, pen, shift + a, y + h + 0.32, w + 0.5);
  }
  doors(f, pen, mid);
  marquee(f, p, pen, mid);
  steps(f, pen, mid);
  areas(f, pen, mid);
  flag(f, pen, shift - 0.4);
  if (f.fine) pen.box(shift - 5.9, 10.6, 0.2, 0.5, 1.1, 0.4, iron);
}

// Clapboards over the City wall, with a foundation and corner boards.
function clapboards(f, pen, from, to, top, bottom = 2.2) {
  const w = to - from, x = (from + to) / 2;
  panel(pen, x, bottom, 0.07, w, top - bottom, boards);
  pen.box(x, bottom - 0.25, 0.1, w, 0.45, 0.3, cream);
  if (far(f)) return;
  const pitch = f.fine ? 0.42 : 1.26;
  for (let y = bottom + pitch; y < top - 0.2; y += pitch) panel(pen, x, y, 0.09, w, f.fine ? 0.07 : 0.12, lap);
  for (const u of [from + 0.3, to - 0.3]) pen.box(u, bottom, 0.1, 0.6, top - bottom, 0.2, cream);
}

function eave(pen, from, to, y) {
  const x = (from + to) / 2, w = to - from;
  pen.box(x, y - 0.95, 0.3, w, 0.85, 0.7, cream);
  pen.box(x, y - 0.2, 0.55, w, 0.35, 1.25, 0xf0e9d2);
}

// A dormer already stands in the mesh. Face it and give it one window.
function dormer(f, p, from, to, low, spring, peak) {
  const pen = wall(f, p, from, to), { w } = pen, x = w / 2;
  pen.form([[0, low], [w, low], [w, spring], [x, peak], [0, spring]], 0.07, boards);
  if (!far(f)) for (const [a, b, c, d] of [[-0.35, spring - 0.25, x, peak], [w + 0.35, spring - 0.25, x, peak]]) stroke(pen, a, b, c, d, 0.32, 0.5, cream);
  light(f, pen, x, low + 0.5, 2.2, spring - low - 0.55, cream, 2, 4);
}

function sides(f, p) {
  // Passage side. Tall windows stand below the four dormers.
  const left = wall(f, p, [-24, 6.1], [-24, front]), at = (n) => 6.1 - n;
  clapboards(f, left, 0, left.w, 16.6);
  eave(left, 0, left.w, 17.4);
  sash(f, left, at(-47.5), 9.3, 3.4, 4.6, 2);
  for (const n of [-33.6, -23.4, -12.7, -2]) {
    sash(f, left, at(n), 7.2, 2.6, 8.2, 6);
    if (!far(f)) left.box(at(n) + 4.6, 2.2, 0.25, 0.28, 14.4, 0.28, umber);
  }
  if (!far(f)) {
    // Fabric cover over the lower entrance seen in 2017.
    const x = at(-37), y = 6.6;
    left.form([[x - 5, y - 2.4, 4.2], [x + 5, y - 2.4, 4.2], [x + 5, y, 0.1], [x - 5, y, 0.1]], 0, navy, "plan");
    left.box(x, y - 3.1, 4.2, 10, 0.75, 0.08, navy);
    for (const s of [-5, 5]) left.form([[x + s, y - 2.4, 4.2], [x + s, y - 2.4, 0.1], [x + s, y, 0.1]], 0, navy, "side");
  }
  for (const [n, N] of [[-30.2, -36.9], [-20, -26.7], [-9.4, -16.1], [1.3, -5.3]]) dormer(f, p, [-22.35, n], [-22.35, N], 19.2, 22.7, 25.3);

  // The narrow court toward 42 Brattle Street.
  const right = wall(f, p, [21.3, -36.5], [21.3, 5.4]);
  clapboards(f, right, 0, right.w, 16.6);
  eave(right, 0, right.w, 17.4);
  for (const n of [-23.3, -12.2, -1.8]) sash(f, right, n + 36.5, 7.2, 2.6, 8.2, 6);
  for (const [n, N] of [[-26.6, -19.9], [-15.5, -8.8], [-5.2, 1.5]]) dormer(f, p, [20.8, n], [20.8, N], 18, 23.2, 26.1);

  // Later work around the stage.
  const west = wall(f, p, [-26.9, 57.1], [-26.9, 6.1]);
  clapboards(f, west, 0, west.w, 13.7);
  eave(west, 0, 22.6, 14.4);
  for (const x of [8, 16, 38]) sash(f, west, x, 7, 2.4, 4.6, 4);
  const east = wall(f, p, [24.6, 11.8], [24.6, 57.1]);
  clapboards(f, east, 0, east.w, 13);
}

// The one-storey bay beside the front, with its roof deck.
function bay(f, p) {
  const face = wall(f, p, [21.3, front], [28.8, -54.9]), side = wall(f, p, [28.8, -54.9], [29.1, -36.5]);
  for (const pen of [face, side]) {
    const { w } = pen;
    clapboards(f, pen, 0, w, 14.6);
    pen.box(w / 2, 14.3, 0.3, w + 0.3, 1, 0.7, cream);
    pen.box(w / 2, 15.25, 0.42, w + 0.7, 0.3, 1, 0xf0e9d2);
    panel(pen, w / 2, 15.5, 0.12, w, 1.9, 0x5a5348);
    pen.box(w / 2, 17.2, 0.15, w + 0.3, 0.3, 0.5, cream);
    const n = Math.round(w / (far(f) ? 1.6 : 0.55));
    for (let i = 0; i <= n; i++) pen.box((w * i) / n, 15.5, 0.17, 0.2, 1.75, 0.2, cream);
    for (const x of [0, w]) pen.box(x, 15.4, 0.12, 0.65, 2.7, 0.65, cream);
  }
  sash(f, face, 3.9, 7.4, 3.9, 5, 3);
  sash(f, side, side.w / 2, 7.4, 3.4, 5, 3);
}

function roofs(f, p) {
  // Green standing seams cover only the first bay behind the brick gable.
  const from = front - 0.95, to = -42, pen = offset(p, ...((q) => [q[0], 0, q[1]])(spot(f, 0, 0)));
  const put = (a, h, n) => { const [x, z] = spot(f, a, n), [X, Z] = spot(f, 0, 0); return [x - X, h, z - Z]; };
  for (let i = 1; i < gambrel.length; i++) {
    let [a, h] = gambrel[i - 1], [A, H] = gambrel[i];
    if (i === 1) { h -= 0.85 * (H - h) / (A - a); a -= 0.85; }
    if (i === 4) { H += 0.85 * (H - h) / (A - a); A += 0.85; }
    const l = 0.16;
    // The flat bay roof covers the foot of the right slope.
    pen.form([put(a, h + l, from), put(A, H + l, from), put(A, H + l, to), put(a, h + l, to)], 0, copper, "plan");
    if (far(f)) continue;
    const n = 9;
    for (let k = 0; k <= n; k++) {
      const m = from + ((to - from) * k) / n, t = k === 0 ? 0.12 : 0.07;
      pen.form([put(a, h + l + 0.07, m - t), put(A, H + l + 0.07, m - t), put(A, H + l + 0.07, m + t), put(a, h + l + 0.07, m + t)], 0, k === 0 ? cream : seam, "plan");
    }
  }
  // Square louvered vents over the hall.
  for (const [a, n, top] of [[-0.6, -32.75, 44.5], [-0.85, 39.4, 45.6]]) {
    const [x, z] = spot(f, a, n), q = offset(p, x, 0, z, Math.atan2(...((e) => [z - e[1], e[0] - x])(spot(f, a + 1, n))));
    for (let s = 0; s < 4; s++) {
      const r = offset(q, 0, 0, 0, (s * Math.PI) / 2);
      panel(r, 0, 33.6, 3.02, 6.05, top - 33.6, cream);
      if (far(f)) continue;
      for (let y = 37.4; y < top - 1; y += f.fine ? 0.5 : 1) panel(r, 0, y, 3.06, 4.7, 0.2, shade);
    }
    q.box(0, top - 0.3, 0, 6.7, 0.4, 6.7, 0xf0e9d2);
    q.box(0, top + 0.08, 0, 5.7, 0.12, 5.7, 0x3a3c3e);
  }
}

export function drawBrattle(f, p) {
  if (f.row !== 7349) return false;
  if (!f.front) return true;
  gable(f, p);
  sides(f, p);
  bay(f, p);
  roofs(f, p);
  return true;
}
