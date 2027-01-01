// Adolphus Busch Hall, German Bestelmeyer's Germanic Museum on Kirkland Street.
// The 2010 City mesh supplies the walls, roofs, dormers, domes and tower.
// Photographs guide the stucco, limestone, windows and clocks.
import { offset, panel, stroke, arched, archTrim, disk, arc } from "./neighborhood-harvard-joinery.mjs";

const stone = 0xd9cfbc, pale = 0xe5dccb, shade = 0xaea389, stucco = 0xb7a888, tile = 0xb0603f, ridge = 0x8c4a33;
const copper = 0x82bfa6, seam = 0x5f9c86, iron = 0x24292a, glass = 0x414c54, wood = 0xa8642c, granite = 0xaaa69c, gold = 0xc6a75b, lead = 0x57585a;

// Survey feet: a runs right along Kirkland Street, n runs back from it.
const center = [-620, -370], turn = (16.1 * Math.PI) / 180, A = Math.cos(turn), N = Math.sin(turn);
export const spire = [31.1, 38.6];
export const stage = [[21.7, 27.1], [39.2, 27.3], [41.2, 29.3], [41.7, 46.6], [39.4, 49.1], [23.2, 49.5], [19.5, 46.8], [19.7, 29.6]];
export const drum = [[27.5, 29.2], [34.7, 29.5], [39.9, 34.9], [40, 42.4], [34.7, 47.6], [27, 47.6], [21.7, 42.2], [21.8, 34.4]];

export const busch = {
  8656: {
    id: "241-54", name: "Adolphus Busch Hall", tone: stone, kind: "stone", use: "civic", floors: 2,
    bearing: 73.9, frontWidth: 51.1, upper: true, section: true, blank: true, minH: 3, minW: 1.5, roof: tile,
    sourceDate: "2010-04-14", sourcePeak: 100.621, sourceHeight: 105.8, replacesPilot: true,
    displayShape: lowerCone,
    shapeNote: "The illustration lowers the point of the tower dome to make room for its slender spire.",
  },
};

const local = (x, y) => [(x - center[0]) * A + (y - center[1]) * N, (y - center[1]) * A - (x - center[0]) * N];
function lowerCone(shape, { base }) {
  const v = shape.vertices, out = v.slice();
  let moved = 0;
  for (let i = 0; i < v.length; i += 3) {
    const [a, n] = local(v[i], v[i + 1]);
    if (Math.abs(v[i + 2] - base - 100.6) > 0.3 || Math.hypot(a - spire[0], n - spire[1]) > 0.5) continue;
    out[i + 2] = base + 96;
    moved++;
  }
  return moved ? { ...shape, vertices: out } : shape;
}

const far = (f) => f.dist > (f.mobile ? 210 : 380);
function spot(f, a, n) {
  const x = center[0] + a * A - n * N - f.X, y = center[1] + a * N + n * A - f.Y;
  return [x * f.u + y * f.v, x * f.v - y * f.u];
}
// A pen along a wall in plan, left to right from outside.
function wall(f, p, from, to) {
  const [x, z] = spot(f, ...from), [X, Z] = spot(f, ...to);
  const pen = offset(p, x, 0, z, Math.atan2(z - Z, X - x));
  pen.w = Math.hypot(X - x, Z - z);
  return pen;
}
const put = (f) => (a, n, h) => { const [x, z] = spot(f, a, n); return [x, h, z]; };

function pane(f, pen, x, y, w, h, cols = 3, rows = 4, trim = pale) {
  if (f.fine) panel(pen, x, y - 0.12, 0.13, w + 0.24, h + 0.24, trim);
  if (!f.fine) return panel(pen, x, y, 0.16, w, h, glass);
  pen.glass(x, y, 0.17, w, h);
  for (let i = 1; i < cols; i++) panel(pen, x - w / 2 + (w * i) / cols, y, 0.21, 0.08, h, trim);
  for (let i = 1; i < rows; i++) panel(pen, x, y + (h * i) / rows, 0.21, w, 0.08, trim);
}

// Stucco field sunk in the limestone, under a row of small dentils.
function field(f, pen, from, to, y, Y) {
  const x = (from + to) / 2, w = to - from;
  panel(pen, x, y, 0.06, w, Y - y, stucco);
  if (far(f)) return;
  pen.box(x, Y - 0.2, 0.15, w + 0.2, 0.25, 0.3, pale);
  if (!f.fine) return;
  for (const s of [from, to]) panel(pen, s, y, 0.08, 0.12, Y - y, shade);
  const n = Math.round(w / 0.62);
  for (let i = 0; i < n; i++) panel(pen, from + (w * (i + 0.5)) / n, Y - 1, 0.1, 0.36, 0.75, pale);
}

function cornice(f, pen, y, from = 0, to = pen.w, reach = 1.6) {
  const x = (from + to) / 2, w = to - from;
  pen.box(x, y - 1.1, reach * 0.22, w, 0.6, reach * 0.44, pale);
  pen.box(x, y - 0.5, reach * 0.45, w, 0.55, reach * 0.9, stone);
  if (!far(f)) pen.box(x, y - 0.02, reach * 0.55, w, 0.24, reach * 1.1, lead);
}

function courses(f, pen, from, to, top) {
  pen.box((from + to) / 2, -2.5, 0.2, to - from, 4.4, 0.55, granite);
  if (f.fine) for (let y = 3.9; y < top; y += 2) panel(pen, (from + to) / 2, y, 0.05, to - from, 0.07, shade);
}

// Broad arch with three tall lights between stone mullions.
function triple(f, pen, x, sill = 20.6, spring = 26.6, r = 5.2) {
  arched(pen, x, spring, 0.09, r + 0.25, r + 0.25, sill - 0.2, shade);
  arched(pen, x, spring, 0.12, r, r, sill, pale);
  for (const [u, w] of [[-3.3, 2.1], [0, 2.4], [3.3, 2.1]]) {
    const lift = (d) => spring + Math.sqrt(Math.max(0, (r - 0.55) ** 2 - d * d)), l = u - w / 2, e = u + w / 2, n = far(f) ? 2 : 5;
    const head = Array.from({ length: n + 1 }, (_, i) => { const d = e - (w * i) / n; return [x + d, lift(d)]; });
    pen.form([[x + l, sill + 0.4], [x + e, sill + 0.4], ...head], 0.16, glass);
    if (!f.fine) continue;
    for (const k of [-0.5, 0.5]) panel(pen, x + u + (k * w) / 3, sill + 0.4, 0.2, 0.08, lift(Math.abs(u) + w / 6) - sill - 0.4, pale);
    for (let y = sill + 1.7; y < spring + 2; y += 1.3) panel(pen, x + u, y, 0.2, w, 0.08, pale);
  }
  pen.box(x, sill - 0.55, 0.4, 2 * r + 1.1, 0.5, 0.95, pale);
}

// Hall wall in bays: pilasters, stucco fields and arched windows.
function hall(f, pen, at, windows, top = 37.2, low = 15.4) {
  if (low > 10) courses(f, pen, 0, pen.w, low);
  for (const [n, open] of windows) {
    const x = at(n);
    field(f, pen, x - 6.3, x + 6.3, low, 35.4);
    if (open) triple(f, pen, x);
  }
  cornice(f, pen, top);
}

function turretBay(f, p) {
  const ring = [[54, -46], [55.9, -46.3], [58.8, -45.4], [61.1, -43.8], [62.5, -41.9], [63.4, -39.4], [63.6, -36.9], [62.8, -34.1], [61.3, -31.8], [59, -30], [56.5, -29.2]];
  for (let i = 1; i < ring.length; i++) {
    const pen = wall(f, p, ring[i - 1], ring[i]), { w } = pen, x = w / 2;
    courses(f, pen, 0, w, 7.5);
    if (![2, 5, 8].includes(i)) { if (!far(f) && i % 3 === 0) panel(pen, x, 8, 0.05, w, 11, stucco); continue; }
    panel(pen, x, 8, 0.05, w, 11, stucco);
    pane(f, pen, x, 3.1, Math.min(2.2, w - 0.5), 3, 4, 3);
    pane(f, pen, x, 14.3, Math.min(2.4, w - 0.4), 3.3, 4, 3);
    if (!far(f)) pen.box(x, 13.7, 0.3, w, 0.35, 0.65, pale);
  }
  dome(f, p, [54.1, -37.8], [[10.6, 20.4], [10.7, 21.3], [10, 22.6], [8.6, 24.6], [6.4, 26.6], [3.6, 28.2], [1.6, 29.6], [0.7, 31], [0.05, 32.3]], -Math.PI / 2, Math.PI / 2, 9);
}

// Fill a face in whichever plane shows it widest.
function face(p, path, color) {
  const area = (i, j) => Math.abs(path.reduce((sum, q, k) => { const o = path[(k + 1) % path.length]; return sum + q[i] * o[j] - o[i] * q[j]; }, 0));
  const plan = area(0, 2), front = area(0, 1), side = area(2, 1);
  p.form(path, 0, color, plan >= front && plan >= side ? "plan" : front >= side ? "wall" : "side");
}

// Turned copper surface over the simpler dome in the City mesh.
function dome(f, p, [a, n], rings, from, to, sides, skin = copper) {
  const q = put(f), at = (r, h, i) => { const t = from + ((to - from) * i) / sides; return q(a + r * Math.cos(t), n + r * Math.sin(t), h); };
  const use = far(f) ? rings.filter((_, i) => i % 2 === 0 || i === rings.length - 1) : rings;
  for (let k = 1; k < use.length; k++) for (let i = 0; i < sides; i++) {
    const [r, h] = use[k - 1], [R, H] = use[k];
    face(p, [at(r, h, i), at(r, h, i + 1), at(R, H, i + 1), at(R, H, i)], k === 1 ? pale : skin === copper && (i + k) % 2 && f.fine ? 0x7bb79f : skin);
  }
}

function portal(f, p) {
  const pen = wall(f, p, [56.3, 21.9], [55.9, 54.5]), { w } = pen, x = 16.2;
  courses(f, pen, 0, w, 36);
  cornice(f, pen, 37.4, -0.5, w + 0.5);
  pen.form([[0, 37.4], [w, 37.4], [x, 44.6]], 0.05, stone);
  if (!far(f)) { archTrim(pen, x, 39.9, 0.1, 1.5, 1.7, 0.45, shade); pen.box(x, 38.6, 0.2, 2.6, 1.6, 0.3, pale); }
  for (const s of [-1, 1]) {
    const e = x + s * (w / 2 + 1);
    pen.form([[e, 37], [x, 44.4], [x, 45.4], [e, 38]], 1.35, pale);
    pen.form([[e, 38, 1.35], [x, 45.4, 1.35], [x, 45, -9.5], [e, 37.6, -9.5]], 0, copper, "plan");
    pen.form([[e, 37, 0], [x, 44.4, 0], [x, 44.4, 1.35], [e, 37, 1.35]], 0, shade, "plan");
  }
  // Five narrow lights in one deep arch.
  const r = 6.3, spring = 26.8, sill = 20.3;
  arched(pen, x, spring, 0.08, r + 0.35, r + 0.35, sill - 0.3, shade);
  arched(pen, x, spring, 0.12, r, r, sill, stone);
  for (const u of [-4.9, -2.5, 0, 2.5, 4.9]) {
    const y = spring + Math.sqrt(r * r - (Math.abs(u) + 0.6) ** 2) - 0.35;
    panel(pen, x + u, sill + 0.3, 0.17, 1.15, y - sill - 0.3, glass);
    if (f.fine) for (let h = sill + 1.6; h < y; h += 1.3) panel(pen, x + u, h, 0.2, 1.15, 0.08, pale);
  }
  if (!far(f)) pen.form([[x - 0.8, 33.1], [x + 0.8, 33.1], [x + 1.2, 35.8], [x - 1.2, 35.8]], 0.7, pale);
  // Oak doors below a flat hood.
  pen.box(x, 14.4, 0.8, 9.2, 0.7, 1.8, pale);
  pen.box(x, 13.6, 0.5, 7.4, 0.8, 1.1, shade);
  panel(pen, x, 4, 0.1, 6.6, 9.7, shade);
  panel(pen, x, 4, 0.15, 5.2, 9.4, wood);
  if (f.fine) { panel(pen, x, 4, 0.19, 0.12, 9.4, 0x5e3619); for (const s of [-1, 1]) for (const y of [4.8, 7.8, 10.8]) panel(pen, x + s * 1.3, y, 0.18, 1.8, 2.2, 0x935423); }
  // Granite landing, with steps down at its north end.
  pen.box(x, -1.5, 3.9, 23, 5.5, 7.6, granite);
  const n = far(f) ? 2 : 6;
  for (let i = 0; i < n; i++) pen.box(x + 11.5 + (7 / n) * (i + 0.5), -1.5, 3.9, 7 / n, 5.5 - (4 * (i + 1)) / (n + 0.3), 7.6, i % 2 ? granite : 0x9d998f);
}

// The low gallery at the corner, with a wall fountain on its east side.
function gallery(f, p) {
  const parapet = (pen, breaks) => {
    const { w } = pen;
    pen.box(w / 2, -2.5, 0.25, w, 4.8, 0.6, granite);
    pen.box(w / 2, 17.5, 0.35, w + 0.5, 0.55, 0.9, pale);
    pen.box(w / 2, 18.05, 0.5, w + 0.8, 0.5, 1.2, stone);
    pen.box(w / 2, 21, -0.35, w + 0.3, 0.5, 1.4, pale);
    if (f.fine) for (const [l, r] of breaks) {
      panel(pen, (l + r) / 2, 18.9, 0.04, r - l, 2, 0x5d594f);
      const n = Math.round((r - l) / 0.85);
      for (let i = 0; i < n; i++) pen.column(l + ((r - l) * (i + 0.5)) / n, 18.8, 0.12, 0.46, 2.2, pale);
    }
  };
  const window = (pen, x) => {
    field(f, pen, x - 4.7, x + 4.7, 2.4, 16.7);
    panel(pen, x, 5.2, 0.12, 5.3, 8.3, shade);
    pane(f, pen, x, 5.4, 4, 7.8, 4, 6);
    pen.box(x, 4.8, 0.45, 7, 0.45, 0.9, pale);
    pen.box(x, 13.6, 0.4, 7, 0.6, 0.85, pale);
    pen.form([[x - 3.4, 14.2], [x + 3.4, 14.2], [x + 2.8, 15.3], [x - 2.8, 15.3]], 0.5, pale);
    if (far(f)) return;
    for (const s of [-1, 1]) {
      pen.box(x + s * 2.6, 5.2, 0.2, 0.75, 8.4, 0.35, pale);
      pen.box(x + s * 2.7, 11.3, 0.4, 0.8, 2.3, 0.6, stone);
      pen.box(x + s * 2.6, 2.6, 0.25, 0.7, 2.2, 0.5, pale);
    }
    if (f.fine) for (let i = 0; i < 9; i++) { const u = (i - 4) / 4; pen.box(x + u * 1.75, 3.05 + u * u * 1.05, 0.3, 0.5, 0.55, 0.4, pale); }
  };
  const east = wall(f, p, [53.3, -87], [53, -47.2]), n = (v) => v + 87;
  parapet(east, [[n(-84), n(-74.5)], [n(-58.4), n(-49)]]);
  window(east, n(-79.6));
  window(east, n(-53.2));
  const x = n(-66.4);
  arched(east, x, 12, 0.1, 5.5, 5.5, 2.3, pale);
  arched(east, x, 12, 0.14, 4.1, 4.1, 2.3, 0xc9b995);
  archTrim(east, x, 12, 0.2, 4.1, 4.1, 0.35, stone);
  if (!far(f)) {
    // Shadow gives the niche its curve. The lion spout stands over a basin.
    east.form([[x - 4.1, 2.3], [x - 1.4, 2.3], [x - 1.4, 11], ...arc(x, 12, 3.4, 3.7, 5, Math.PI / 2, Math.PI), [x - 4.1, 12]], 0.17, 0x9c8d70);
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) stroke(east, x + s * 4.5, 14.8, x + s * (4.5 + 1.3 * Math.cos(i * 0.5 - 0.3)), 14.8 + 1.4 * Math.sin(i * 0.5 - 0.3) + 0.4, 0.4, 0.35, pale);
    east.box(x, 15.4, 0.5, 2.2, 1.8, 0.7, pale);
    east.box(x, 2.6, 1.1, 3.4, 2.9, 2.1, granite);
    disk(east, x, 4.1, 2.2, 0.9, shade, 16);
    disk(east, x, 3.8, 2.26, 0.32, iron, 10);
  }
  for (let i = 0; i < 8; i++) {
    const [t, T] = [(Math.PI * i) / 8, (Math.PI * (i + 1)) / 8], g = (k, r) => [x + 6.6 * r * Math.cos(k), 5 * r * Math.sin(k) + 0.2];
    const [a, b] = [g(t, 1), g(T, 1)], [c, d] = [g(t, 0.84), g(T, 0.84)];
    face(east, [[a[0], -0.5, a[1]], [b[0], -0.5, b[1]], [b[0], 2.2, b[1]], [a[0], 2.2, a[1]]], granite);
    east.form([[a[0], 2.2, a[1]], [b[0], 2.2, b[1]], [d[0], 2.2, d[1]], [c[0], 2.2, c[1]]], 0, pale, "plan");
  }
  east.form(arc(x, 0, 5.6, 4.2, 8, 0, Math.PI).map(([u, v]) => [u, 1.8, v + 0.2]), 0, 0x55666a, "plan");

  const south = wall(f, p, [8.5, -87], [53.3, -87]), m = 22.2;
  parapet(south, [[2.8, 14], [30.8, 42]]);
  window(south, 8.4);
  window(south, 36.2);
  // Kirkland Street door below the raised parapet in the City mesh.
  south.box(m, 0, 0.35, 9.4, 17.4, 0.7, pale);
  arched(south, m, 9.8, 0.74, 3, 3, 1.4, shade);
  arched(south, m, 9.8, 0.78, 2.6, 2.6, 1.4, wood);
  if (f.fine) { panel(south, m, 1.4, 0.82, 0.12, 11, 0x5e3619); panel(south, m, 9.6, 0.82, 5.2, 0.25, 0x5e3619); }
  south.box(m, 14.2, 0.8, 8.4, 0.6, 1.4, stone);
  south.form([[m - 4.3, 21.4], [m + 4.3, 21.4], [m + 3.4, 24], [m - 3.4, 24]], 0.4, pale);
  const steps = far(f) ? 1 : 3;
  for (let i = 0; i < steps; i++) south.box(m, -1.5, 2 + i * 1.2, 10 + i * 1.6, 2.9 - i * 0.45, 4 + 2.4 * i, granite);
  const west = wall(f, p, [8.6, -47.1], [8.5, -87]);
  parapet(west, [[3, 12], [28, 37]]);
  window(west, 8);
  window(west, 32);
}

// South end of the great hall, above the gallery roof.
function gable(f, p) {
  const pen = wall(f, p, [7.2, -47.1], [54, -47.2]), x = 23.5;
  field(f, pen, 2.2, 10.4, 20, 35.4);
  field(f, pen, 36.6, 44.6, 20, 35.4);
  cornice(f, pen, 37.2, 0, 11.3);
  cornice(f, pen, 37.2, 35.7, pen.w);
  const front = offset(pen, 0, 0, 0.85);
  panel(front, x, 20, 0.05, 15, 15, stucco);
  triple(f, front, x, 22.6, 28.2, 5.2);
  for (const s of [-1, 1]) {
    front.form([[x + s * 12.6, 36.5], [x, 43], [x, 44.1], [x + s * 12.6, 37.6]], 0.9, pale);
    front.form([[x + s * 12.6, 37.6, 0.9], [x, 44.1, 0.9], [x, 44.1, -2], [x + s * 12.6, 37.6, -2]], 0, lead, "plan");
    if (!far(f)) { front.box(x + s * 12, 37.5, 0, 1.6, 1.8, 1.6, stone); front.column(x + s * 12, 39.3, 0, 1, 2.2, pale); }
  }
  if (!far(f)) { front.box(x, 43.8, 0, 1.6, 1.5, 1.6, stone); front.column(x, 45.3, 0, 0.9, 2.1, pale); }
}

function dormer(f, p, from, to, low, spring, peak, clad) {
  const pen = wall(f, p, from, to), { w } = pen, x = w / 2;
  const hip = clad === copper;
  pen.form([[0, low], [w, low], [w, spring], ...(hip ? [] : [[x, peak - 0.2]]), [0, spring]], 0.05, clad);
  pane(f, pen, x, low + 0.6, w - 1.7, spring - low - 0.9, 3, 3);
  if (far(f)) return;
  if (!hip) for (const s of [-1, 1]) stroke(pen, x + s * (w / 2 + 0.45), spring - 0.2, x, peak + 0.1, 0.4, 0.42, lead);
  pen.box(x, spring - 0.25, 0.3, w + 0.8, 0.35, 0.7, hip ? seam : lead);
}

function tower(f, p) {
  const foot = [[16.2, 23], [46.2, 23.5], [45.6, 53.6], [15.7, 53.6]];
  foot.forEach((from, k) => {
    const pen = wall(f, p, from, foot[(k + 1) % 4]), { w } = pen, low = 45, top = 67.2;
    panel(pen, w / 2, low, 0.06, w, top - low - 2, stucco);
    for (const x of [2, w - 2]) pen.box(x, low, 0.15, 4, top - low, 0.4, stone);
    for (const x of [w / 3 + 0.4, (2 * w) / 3 - 0.4]) pen.box(x, low, 0.12, 1.9, top - low, 0.3, stone);
    pen.box(w / 2, top - 1.6, 0.25, w + 0.5, 0.7, 0.6, stone);
    pen.box(w / 2, top - 0.5, 0.35, w + 1.2, 0.6, 1.1, pale);
    for (const x of [w * 0.24, w / 2, w * 0.76]) panel(pen, x, 56.4, 0.12, 0.9, 4, glass);
    if (f.fine) {
      for (let x = 4.6; x < w - 4.4; x += 1.05) archTrim(pen, x, top - 2.3, 0.12, 0.33, 0.33, 0.18, pale);
      for (const x of [2, w - 2]) for (let y = low + 2; y < top - 2; y += 2) panel(pen, x, y, 0.37, 4, 0.07, shade);
    }
    // Stone balls and iron lantern arms on the corners.
    pen.column(1.2, top, -1.2, 1.9, 0.9, stone);
    if (!far(f)) {
      pen.box(1.2, top + 0.8, -1.2, 0.16, 4.6, 0.16, iron);
      pen.box(1.2, top + 5, -1.2, 0.8, 0.9, 0.8, iron);
      stroke(pen, 0.2, top + 3.6, 2.2, top + 3.6, -1.1, 0.16, iron);
    }
  });
  stage.forEach((from, k) => {
    const pen = wall(f, p, from, stage[(k + 1) % 8]), { w } = pen, x = w / 2, wide = w > 10;
    panel(pen, x, 67.2, 0.05, w, 14.9, stucco);
    pen.box(x, 81, 0.6, w + 0.7, 0.5, 1.3, shade);
    pen.box(x, 81.5, 0.9, w + 1.5, 0.75, 2, pale);
    if (!wide) {
      pane(f, pen, x, 75.4, Math.min(1.1, w - 1.1), 4.2, 2, 5, stone);
      if (!far(f)) panel(pen, x, 73.6, 0.09, w, 1.5, stone);
      return;
    }
    for (const u of [1.5, w - 1.5]) { panel(pen, u, 75.3, 0.09, 1.1, 4.4, glass); if (!far(f)) panel(pen, u, 73.6, 0.09, 2.8, 1.5, stone); }
    clock(f, pen, x, 74.8, 4.7);
  });
  drum.forEach((from, k) => {
    const pen = wall(f, p, from, drum[(k + 1) % 8]), { w } = pen;
    panel(pen, w / 2, 82.6, 0.05, w, 8.6, stucco);
    pane(f, pen, w / 2, 86, 2, 2.3, 3, 3, stone);
    pen.box(w / 2, 90.3, 0.4, w + 0.4, 0.5, 0.9, stone);
    pen.box(w / 2, 90.8, 0.6, w + 0.8, 0.45, 1.4, pale);
  });
  const c = [30.9, 38.5];
  dome(f, p, c, [[11, 91.2], [10.6, 91.5], [9.9, 93.2], [8.3, 95], [6, 96.2], [2, 96.6], [0.9, 97.6], [0.45, 99.6], [0.3, 101.4]], Math.PI / 8, 2 * Math.PI + Math.PI / 8, 8);
  // Iron armillary sphere and weathervane.
  const [x, z] = spot(f, ...c), globe = offset(p, x, 0, z, 0), y = 102.8;
  globe.box(0, 101, 0, 0.18, 5, 0.18, iron);
  globe.box(0.7, 105.3, 0, 1.8, 0.6, 0.08, copper);
  if (far(f)) return globe.box(0, y - 0.8, 0, 1.6, 1.6, 1.6, iron);
  for (const turn of [0, Math.PI / 3, (2 * Math.PI) / 3]) archRing(offset(globe, 0, 0, 0, turn), y, 1.75);
  globe.form(arc(0, 0, 1.8, 1.8, 14, 0, 2 * Math.PI).map(([u, v]) => [u, y, v]), 0, iron, "plan");
  globe.box(0, y - 0.4, 0, 0.8, 0.8, 0.8, iron);
}
function archRing(pen, y, r) {
  for (let i = 0; i < 14; i++) {
    const t = (2 * Math.PI * i) / 14, T = (2 * Math.PI * (i + 1)) / 14;
    stroke(pen, r * Math.cos(t), y + r * Math.sin(t), r * Math.cos(T), y + r * Math.sin(T), 0, 0.16, iron);
  }
}

function clock(f, pen, x, y, r) {
  disk(pen, x, y, 0.1, r, gold);
  disk(pen, x, y, 0.13, r - 0.22, 0xc9c0a6);
  if (!far(f)) archTrim(pen, x, y, 0.16, r - 1.5, r - 1.5, 0.12, gold);
  if (f.fine) for (let i = 0; i < 12; i++) {
    const t = (Math.PI * i) / 6, c = Math.cos(t), s = Math.sin(t);
    stroke(pen, x + (r - 1.3) * c, y + (r - 1.3) * s, x + (r - 0.45) * c, y + (r - 0.45) * s, 0.17, i % 3 ? 0.22 : 0.42, 0x4e4a3c);
  }
  // Ten past ten, clear of the numerals.
  for (const [t, l, w] of [[Math.PI * 0.83, r * 0.55, 0.36], [Math.PI / 6, r * 0.82, 0.26]]) stroke(pen, x, y, x + l * Math.cos(t), y + l * Math.sin(t), 0.2, w, iron);
}

function west(f, p) {
  // Garden side of the great hall and the chapel-like north hall.
  const garden = wall(f, p, [7.3, 0.8], [7.2, -47.1]);
  hall(f, garden, (n) => 0.8 - n, [[-6.6, true], [-22.1, true], [-37.6, true]]);
  const court = wall(f, p, [-53.8, 14.9], [7.4, 14.8]);
  hall(f, court, (a) => a + 53.8, [[-44, true], [-29.2, true], [-14.5, true], [0.4, true]], 37.2, 19.4);
  const walk = wall(f, p, [-70, 0.3], [7.3, 0.8]);
  courses(f, walk, 0, walk.w, 16);
  cornice(f, walk, 18.8);
  for (let i = 0; i < 7; i++) {
    const x = 6 + i * 10.9;
    arched(walk, x, 10.6, 0.08, 3.6, 3.6, 2.4, shade);
    arched(walk, x, 10.6, 0.12, 3.1, 3.1, 2.8, glass);
    if (f.fine) for (const u of [-1, 1]) panel(walk, x + u, 2.8, 0.17, 0.2, 10.6, pale);
  }
  const end = wall(f, p, [-53.7, 61.8], [-53.8, 14.9]);
  field(f, end, 4, 12, 21.4, 35.4);
  field(f, end, 34.8, 43, 21.4, 35.4);
  cornice(f, end, 37.2);
  triple(f, end, 23.4, 23, 28.4, 5);
  const side = wall(f, p, [-70.1, 48.1], [-70, 0.3]);
  courses(f, side, 0, side.w, 16);
  cornice(f, side, 18.8);
  for (const x of [8, 20, 32, 42]) pane(f, side, x, 6, 3, 7);
}

function north(f, p) {
  const back = wall(f, p, [7.5, 61.7], [-34.5, 61.8]);
  hall(f, back, (a) => 7.5 - a, [[-1, true], [-15.5, true], [-28, false]]);
  for (const [from, to, top] of [[[-34.5, 71.3], [-39.8, 76.1], 20.4], [[-39.8, 76.1], [-69.7, 76.1], 20.4], [[-69.7, 76.1], [-69.6, 48.1], 20.4]]) {
    const pen = wall(f, p, from, to);
    courses(f, pen, 0, pen.w, 17);
    cornice(f, pen, top);
    for (let x = 5; x < pen.w - 3; x += 9) pane(f, pen, x, 7, 3, 7);
  }
  // Offices behind the tower.
  for (const [from, to] of [[[54.3, 54.4], [54.3, 61.6]], [[54.3, 61.6], [47.5, 61.6]], [[47.5, 61.6], [47.6, 82.1]], [[47.6, 82.1], [37.8, 91.3]], [[37.8, 91.3], [24.2, 91.3]], [[24.2, 91.3], [14.7, 82.1]], [[14.7, 82.1], [14.7, 72.3]], [[14.7, 72.3], [7.5, 72.4]], [[7.5, 72.4], [7.5, 61.7]]]) {
    const pen = wall(f, p, from, to), { w } = pen, n = Math.max(1, Math.round(w / 6.8));
    courses(f, pen, 0, w, 6);
    panel(pen, w / 2, 7, 0.04, w, 28.8, stucco);
    cornice(f, pen, 37.2);
    if (w > 6) for (let i = 0; i < n; i++) for (const y of [8.6, 18.2, 27.8]) pane(f, pen, (w * (i + 0.5)) / n, y, 2.8, 5.2);
  }
}

function roofs(f, p) {
  const q = put(f), sheet = (points, c = copper) => p.form(points.map(([a, n, h]) => q(a, n, h + 0.16)), 0, c, "plan");
  // Flat roofs: dark membrane, the paved terrace and copper round the drum.
  const flat = (h, c, ...points) => sheet(points.map((q) => [...q, h]), c);
  flat(18.6, 0x4c4f53, [9.8, -84.2], [51.8, -84.2], [51.8, -47.2], [9.8, -47.2]);
  flat(20.1, 0x43464a, [16.7, -73.3], [44.2, -73], [44.3, -54.7], [16.7, -54.6]);
  flat(18.7, 0xaaa595, [-68.2, 2.2], [7.2, 2.4], [7.3, 14.8], [-68.2, 14.8]);
  flat(18.7, 0xaaa595, [-68.2, 14.8], [-53.8, 14.8], [-53.7, 48.1], [-68.2, 48.1]);
  flat(20.4, 0xd5d7d4, [-69.4, 48.2], [-53.7, 48.2], [-53.7, 61.8], [-50.2, 61.8], [-50.2, 70.3], [-46.7, 75], [-41.2, 74.9], [-40, 75.9], [-69.5, 75.9]);
  flat(63.1, 0x43464a, [17.9, 25.1], [44.4, 25.6], [44, 52], [17.6, 51.6]);
  flat(44.9, 0x4c4f53, [46.4, 23.4], [53, 23.5], [52.7, 53], [45.9, 53]);
  // Stone copings on the parapets, and the lead slope against the hall.
  const coping = (h, wide, ...points) => {
    for (let i = 1; i < points.length; i++) {
      const [a, n] = points[i - 1], [b, m] = points[i], l = Math.hypot(b - a, m - n), u = (-(m - n) / l) * wide, v = ((b - a) / l) * wide;
      flat(h, pale, [a, n], [b, m], [b + u, m + v], [a + u, n + v]);
    }
  };
  coping(21.4, 1.5, [8.6, -54.6], [8.5, -87], [53.3, -87], [53, -47.2]);
  coping(20, 1.9, [-70.1, 48.1], [-70, 0.3], [7.3, 0.8]);
  coping(67.2, 1.9, [16.2, 23], [46.2, 23.5], [45.6, 53.6], [15.7, 53.6], [16.2, 23]);
  sheet([[8.6, -54.6, 20.1], [44.3, -54.7, 20.1], [42.9, -48, 22.6], [18.6, -47.9, 22.6]], lead);
  for (const n of [23.1, 49.2]) flat(4.7, granite, [56.1, n], [63.9, n], [63.9, n + 3.6], [56.1, n + 3.6]);
  stage.forEach((from, i) => {
    const j = (i + 1) % 8;
    sheet([[...from, 82.2], [...stage[j], 82.2], [...drum[j], 84.9], [...drum[i], 84.9]], i % 2 ? 0x7bb79f : copper);
  });
  dome(f, p, [30.5, -59.9], [[5.4, 20.2], [5.5, 21.1], [3.5, 22.8], [0.1, 24]], 0, 2 * Math.PI, 12, 0x8d999c);
  // Copper over the round-ended bay in the northwest corner.
  const low = [[-36.8, 61.8], [-36.8, 70.5], [-41.2, 74.9], [-46.7, 75], [-50.2, 70.3], [-50.2, 61.8]], mid = [[-38.3, 61.8], [-38.3, 70.2], [-41.6, 73.6], [-45.8, 73.6], [-48.7, 69.7], [-48.7, 61.8]];
  const tip = [-43.5, 67.3, 31.2], back = [-43.5, 61.8, 31.2];
  for (let i = 1; i < 6; i++) {
    sheet([[...low[i - 1], 24.5], [...low[i], 24.5], [...mid[i], 26], [...mid[i - 1], 26]]);
    sheet(i === 1 || i === 5 ? [[...mid[i - 1], 26], [...mid[i], 26], i === 1 ? tip : back, i === 1 ? back : tip] : [[...mid[i - 1], 26], [...mid[i], 26], tip], i % 2 ? copper : 0x7bb79f);
  }
  // The barrel dormer on the west hip.
  const barrel = [[43.5, 38.7, -52.2], [43.5, 46.9, -43.4], [42.8, 48.6, -41.7], [41.5, 49.9, -40.3], [39.9, 50.7, -39.4], [38.2, 51, -39.1], [36.4, 50.7, -39.4], [34.8, 49.9, -40.3], [33.5, 48.6, -41.7], [32.8, 46.9, -43.4], [32.8, 38.5, -52.2]];
  for (let i = 1; i < barrel.length; i++) {
    const [n, h, a] = barrel[i - 1], [m, k, b] = barrel[i];
    if (i > 1 && i < barrel.length - 1) sheet([[-52.4, n, h], [-52.4, m, k], [b, m, k], [a, n, h]], i % 2 ? copper : 0x7bb79f);
  }
  const end = wall(f, p, [-52.3, 43.5], [-52.3, 32.8]);
  arched(end, 5.35, 45.7, 0.08, 5.3, 5.3, 38.6, stone);
  arched(end, 5.35, 44.6, 0.12, 3.7, 3.7, 40, glass);
  if (f.fine) for (const u of [-1.3, 1.3]) panel(end, 5.35 + u, 40, 0.17, 0.25, 7.6, pale);
  // Ridge and hip tiles.
  if (far(f)) return;
  const cap = (a, n, h, b, m, k) => { const l = Math.hypot(b - a, m - n), u = (-(m - n) / l) * 0.45, v = ((b - a) / l) * 0.45; sheet([[a - u, n - v, h], [b - u, m - v, k], [b + u, m + v, k], [a + u, n + v, h]], ridge); };
  cap(32.1, 23, 58.8, 32, -23.8, 58.8);
  cap(32, -23.8, 58.8, 54, -47.2, 37.2);
  cap(32, -23.8, 58.8, 7.2, -47.1, 37.2);
  cap(-30.8, 38.5, 58.8, 16, 38.3, 58.8);
  cap(-30.8, 38.5, 58.8, -53.7, 61.8, 37.2);
  cap(-30.8, 38.5, 58.8, -53.8, 14.9, 37.2);
}

export function drawBusch(f, p) {
  if (f.row !== 8656) return false;
  if (!f.front) return true;
  const east = wall(f, p, [54, -47.2], [54.2, 21.9]);
  hall(f, east, (n) => n + 47.2, [[8.8, true], [-6.4, true], [-22, true], [-37.6, false]]);
  turretBay(f, p);
  portal(f, p);
  gallery(f, p);
  gable(f, p);
  west(f, p);
  north(f, p);
  tower(f, p);
  roofs(f, p);
  for (const n of [-24.6, -8.7, 6.5]) dormer(f, p, [49.2, n], [49.2, n + 4.7], 41.9, 44.6, 46.8, copper);
  for (const n of [-19.5, -4, 11.4]) dormer(f, p, [12.3, n], [12.3, n - 5], 41.6, 44.1, 45.8, copper);
  for (const a of [-32.5, -17.8, -2.7]) dormer(f, p, [a, 18.3], [a + 6.5, 18.3], 40.6, 43.9, 45.5, stone);
  for (const a of [5.9, -9.5, -24.9]) dormer(f, p, [a, 58.2], [a - 6.5, 58.2], 40.6, 44.5, 46.4, stone);
  return true;
}
