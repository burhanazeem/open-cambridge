// The Egyptian Revival gateway of Mount Auburn Cemetery. The City mesh gives
// the outline and the heights of the cornices but closes the passage and both
// porches with solid blocks. The near display opens them, following the
// Historic American Buildings Survey photographs. See walk/NEIGHBORHOOD-WEST.md.
import { offset, panel } from "./neighborhood-harvard-joinery.mjs";
import { fences } from "./neighborhood-auburn-fences.mjs";

const stone = 0xa7a9aa, pale = 0xb9bbbb, joint = 0x74777a, deep = 0x5c5f63, dark = 0x24282b, iron = 0x1d2022, door = 0x2f3436, floor = 0x9b9d9c;

// Local feet: a runs east along the street front and n runs north to the
// street. The two halves mirror each other about `mid`.
const center = [-8892, -1050], turn = (2.72 * Math.PI) / 180, axis = [Math.cos(turn), Math.sin(turn)];
export const mid = -0.23;
export const pylon = { half: 8.55, open: 4.5, n: 4.57, depth: 2.05, over: [3.36, 3.1], head: 14.6, band: 15.2, cove: 19.1, eave: 23.9, top: 24.7 };
export const lodge = { from: 23.4, to: 34.6, back: -9, front: 6.45, over: 1.15, cove: 10.9, eave: 12.5, top: 13.2 };
export const link = { inner: 5.5, pier: 10.1, back: -7.5, wall: -1, front: 5.3, beam: 9.1, top: 11.1 };
export const columns = [12.9, 18.4];

export const studies = {
  1052: {
    id: "999-993", type: "OUTBLDG", name: "Mount Auburn Cemetery · Egyptian gateway", tone: stone, kind: "stone", use: "civic", floors: 1,
    bearing: 357, frontWidth: 2 * pylon.half, blank: true, entry: false, upper: true, section: true, screenFinish: true, minH: 3, minW: 1,
    roof: 0x8f9293, sourceDate: "2018-04-12", sourcePeak: 26.867, sourceHeight: 26.7,
    displayShape: openGate,
    shapeNote: "The illustration opens the central passage and the two porches. The City model shows solid blocks there.",
  },
};

const world = (a, n) => [center[0] + a * axis[0] - n * axis[1], center[1] + a * axis[1] + n * axis[0]];

// Outward curve of the hollow cornices, from the wall to the eave.
const curve = [[0, 0], [0.42, 0.03], [0.62, 0.17], [0.78, 0.42], [0.9, 0.72], [1, 1]];
export function flare(t) {
  const i = Math.max(1, curve.findIndex(([y]) => y >= Math.min(1, Math.max(0, t)))), [y, d] = curve[i - 1], [Y, D] = curve[i];
  return d + ((D - d) * (Math.min(1, Math.max(0, t)) - y)) / (Y - y);
}

// Build the gateway from closed blocks. Leave any other mesh as it was.
function openGate(shape, { base }) {
  if (shape.vertices.length !== 270 || shape.index.length !== 450) return shape;
  const v = [], ix = [];
  const solid = (rings) => {
    const start = v.length / 3;
    for (const [a, A, n, N, h] of rings) for (const [x, y] of [[a, n], [A, n], [A, N], [a, N]]) v.push(...world(x, y), base + h);
    rings.slice(1).forEach((_, r) => {
      for (let i = 0; i < 4; i++) {
        const p = start + r * 4 + i, q = start + r * 4 + ((i + 1) % 4);
        ix.push(p, q, q + 4, p, q + 4, p + 4);
      }
    });
    const t = v.length / 3 - 4;
    ix.push(t, t + 1, t + 2, t, t + 2, t + 3);
    if (rings[0][4] > 0) ix.push(start, start + 2, start + 1, start, start + 3, start + 2);
  };
  const grow = (a, A, n, N, da, dn, h) => [a - da, A + da, n - dn, N + dn, h];
  const box = (a, A, n, N, h, H) => solid([[a, A, n, N, h], [a, A, n, N, H]]);
  const hollow = (a, A, n, N, [da, dn], from, to) => curve.map(([t, d]) => grow(a, A, n, N, da * d, dn * d, from + (to - from) * t));
  const P = pylon, L = lodge, K = link, lo = P.n - P.depth, hi = P.n + P.depth;
  box(mid - P.half, mid - P.open, lo, hi, 0, P.head);
  box(mid + P.open, mid + P.half, lo, hi, 0, P.head);
  const [da, dn] = P.over;
  solid([[mid - P.half, mid + P.half, lo, hi, P.head], ...hollow(mid - P.half, mid + P.half, lo, hi, P.over, P.cove, P.eave), grow(mid - P.half, mid + P.half, lo, hi, da, dn, P.top)]);
  box(mid - 9, mid + 9, P.n - 2, P.n + 2, P.top, 26.5);
  for (const s of [-1, 1]) {
    const span = (d, D) => (s < 0 ? [mid - D, mid - d] : [mid + d, mid + D]);
    const [a, A] = span(L.from, L.to), o = L.over;
    solid([[a, A, L.back, L.front, 0], ...hollow(a, A, L.back, L.front, [o, o], L.cove, L.eave), grow(a, A, L.back, L.front, o, o, L.top)]);
    box(a + 0.3, A - 0.3, L.back + 0.3, L.front - 0.3, L.top, 13.7);
    box(...span(K.inner, L.from), K.wall, K.front, 0, K.beam);
    box(...span(K.inner, K.pier), K.back, K.wall, 0, K.beam);
    box(...span(K.inner - 0.45, L.from), K.back - 0.5, K.front + 0.3, K.beam, K.top);
  }
  return { ...shape, vertices: Float32Array.from(v), index: Uint32Array.from(ix), triangles: ix.length / 3 };
}

// A pen for the wall between two plan points, left to right from outside.
const wall = (f, p, from, to) => stretch(f, p, world(...from), world(...to));
function stretch(f, p, from, to) {
  const spot = ([X, Y]) => {
    const x = X - f.X, y = Y - f.Y;
    return [x * f.u + y * f.v, x * f.v - y * f.u];
  };
  const [x, z] = spot(from), [X, Z] = spot(to), w = Math.hypot(X - x, Z - z);
  const pen = offset(p, (x + X) / 2, 0, (z + Z) / 2, Math.atan2(z - Z, X - x));
  pen.w = w;
  return pen;
}
// The four sides of a block: street, cemetery, east and west.
const sides = (f, p, a, A, n, N) => [wall(f, p, [A, N], [a, N]), wall(f, p, [a, n], [A, n]), wall(f, p, [A, n], [A, N]), wall(f, p, [a, N], [a, n])];
const far = (f) => f.dist > (f.mobile ? 170 : 330);
const near = (f) => f.dist < (f.mobile ? 75 : 170);

// Draw on a hollow cornice: x from the middle of the wall and t up the curve.
function surface(pen, half, [side, out], from, to, lift = 0.05) {
  const at = (x, t, up = lift) => [x * (1 + (side * flare(t)) / half), from + (to - from) * t, out * flare(t) + up];
  const patch = (points, color, up) => pen.form(points.map(([x, t]) => at(x, t, up)), 0, color);
  const line = (path, w, color, up) => {
    for (let i = 1; i < path.length; i++) {
      const [x, t] = path[i - 1], [X, T] = path[i], H = to - from, l = Math.hypot(X - x, (T - t) * H) || 1, dx = ((T - t) * H * w) / l / 2, dt = ((X - x) * w) / l / 2 / H;
      patch([[x - dx, t + dt], [x + dx, t - dt], [X + dx, T - dt], [X - dx, T + dt]], color, up);
    }
  };
  return { patch, line };
}

// Smooth stone over the curve, which the wall texture does not follow.
function skin(pen, half, over, from, to) {
  const { patch } = surface(pen, half, over, from, to, 0.03);
  for (let i = 1; i < curve.length; i++) {
    const t = curve[i - 1][0], T = curve[i][0];
    patch([[-half, t], [half, t], [half, T], [-half, T]], stone);
  }
}

// Upright leaves with rounded tips, as carved on every cornice.
function leaves(f, pen, half, over, from, to, pitch, skip = 0) {
  const n = Math.round((2 * half) / pitch), step = (2 * half) / n, { patch, line } = surface(pen, half, over, from, to);
  for (let i = 0; i <= n; i++) {
    const x = -half + i * step, short = Math.abs(x) < skip;
    line((short ? [0.02, 0.2] : [0.02, 0.42, 0.62, 0.78, 0.9]).map((t) => [x, t]), 0.1, joint);
    if (short || i === n || Math.abs(x + step) < skip) continue;
    if (!near(f)) continue;
    // The hollow above each pair of round tips lies in shade.
    patch([[x, 0.86], [x + step * 0.18, 0.95], [x + step * 0.5, 0.985], [x + step * 0.5, 1], [x, 1]], deep);
    patch([[x + step, 0.86], [x + step, 1], [x + step * 0.5, 1], [x + step * 0.5, 0.985], [x + step * 0.82, 0.95]], deep);
  }
}

// Winged sun with two serpents, over the street side of the passage.
function sun(f, pen) {
  const { half, over, cove, eave } = pylon, H = eave - cove, c = 0.52;
  const { patch, line } = surface(pen, half, over, cove, eave, 0.1);
  const ray = (angle, r) => [r * Math.cos(angle), c + (r * Math.sin(angle)) / H];
  const reach = (k) => 2.15 + 5.3 * Math.pow(k, 0.85), n = near(f) ? 24 : 12;
  for (const s of [-1, 1]) {
    const tip = [], inner = [];
    for (let i = 0; i <= n; i++) {
      const k = i / n, angle = (-84 + 97 * k) * (Math.PI / 180), R = reach(k);
      const at = (r) => { const [x, t] = ray(angle, r); return [s * x, Math.max(0.03, Math.min(0.96, t))]; };
      line([at(R * 0.44), at(R * 0.72), at(R)], 0.1, joint);
      tip.push(at(R));
      inner.push(at(R * 0.62));
    }
    line(tip, 0.13, deep);
    line(inner, 0.1, deep);
    if (!near(f)) continue;
    line([[s * 1.15, c - 0.12], [s * 1.5, c + 0.02], [s * 1.25, c + 0.17], [s * 1.6, c + 0.3], [s * 1.95, c + 0.22]], 0.3, pale, 0.2);
    line([[s * 1.15, c - 0.12], [s * 1.5, c + 0.02], [s * 1.25, c + 0.17], [s * 1.6, c + 0.3], [s * 1.95, c + 0.22]], 0.07, deep, 0.24);
  }
  const ring = (r) => Array.from({ length: 24 }, (_, i) => ray((i * Math.PI) / 12, r));
  patch(ring(1.12), deep, 0.14);
  patch(ring(0.98), pale, 0.3);
}

const courses = (pen, x, w, from, to, step) => { for (let y = from; y < to; y += step) panel(pen, x, y, 0.03, w, 0.07, joint); };

function rope(f, pen, half, y) {
  pen.box(0, y, 0.1, 2 * half + 0.5, 0.42, 0.5, pale);
  if (!near(f)) return;
  const n = Math.round(half * 2.2);
  for (let i = 0; i < n; i++) {
    const x = -half + ((i + 0.5) * 2 * half) / n;
    pen.form([[x - 0.18, y + 0.04], [x - 0.08, y + 0.04], [x + 0.2, y + 0.38], [x + 0.1, y + 0.38]], 0.37, deep);
  }
}

function opening(f, pen, x, y, w, h, kind) {
  for (const s of [-1, 1]) pen.box(x + (s * (w + 0.5)) / 2, y, 0.06, 0.5, h + 0.5, 0.26, pale);
  pen.box(x, y + h, 0.06, w + 1, 0.5, 0.26, pale);
  if (kind === "door") {
    panel(pen, x, y, 0.05, w, h, door);
    if (!near(f)) return;
    for (const s of [-1, 1]) for (const [q, t] of [[0.5, 1.6], [2.5, 1.7], [4.6, 1.8]]) panel(pen, x + (s * w) / 4, y + q, 0.08, w / 2 - 0.45, t, dark);
    return;
  }
  pen.box(x, y - 0.35, 0.12, w + 1.2, 0.35, 0.4, pale);
  panel(pen, x, y, 0.05, w, h, dark);
  pen.glass(x, y + 0.12, 0.08, w - 0.3, h - 0.24, 0);
  if (!near(f)) return;
  panel(pen, x, y + h / 2 - 0.08, 0.13, w - 0.2, 0.16, door);
  for (const s of [-1, 1]) panel(pen, x + s * w * 0.28, y, 0.13, 0.07, h, door);
}

function column(f, pen, x) {
  pen.box(x, 0, 0, 1.5, 1.05, 1.5, stone);
  pen.column(x, 1.05, 0, 1.12, 0.3, pale);
  pen.column(x, 1.35, 0, 1.24, 0.85, stone);
  pen.column(x, 2.2, 0, 1.3, 0.14, pale);
  pen.column(x, 2.34, 0, 1.12, 2.7, stone);
  pen.column(x, 5.04, 0, 1.02, 2.4, stone);
  pen.column(x, 7.44, 0, 1.14, 0.16, pale);
  pen.column(x, 7.6, 0, 1.08, 0.55, stone);
  pen.column(x, 8.15, 0, 1.24, 0.4, stone);
  pen.column(x, 8.55, 0, 1.46, 0.25, pale);
  pen.box(x, 8.8, 0, 1.15, link.beam - 8.8, 1.15, stone);
  if (!near(f)) return;
  for (let i = 0; i < 8; i++) {
    const t = (i * Math.PI) / 4, u = Math.cos(t), v = Math.sin(t);
    pen.box(x + 0.57 * u, 7.62, 0.57 * v, 0.09, 0.9, 0.09, joint);
    pen.box(x + 0.62 * u, 1.4, 0.62 * v, 0.07, 0.72, 0.07, joint);
  }
}

// Iron gates, folded back behind the piers of the passage.
function leaf(f, pen) {
  const n = near(f) ? 9 : 5, w = pen.w;
  for (const y of [0.4, 5.6, 6.3]) pen.box(0, y, 0, w, 0.14, 0.14, iron);
  for (let i = 0; i <= n; i++) {
    const x = -w / 2 + (i * w) / n;
    pen.box(x, 0.3, 0, 0.1, 6.7, 0.1, iron);
    if (near(f)) pen.form([[x - 0.14, 7], [x + 0.14, 7], [x, 7.45]], 0, iron);
  }
  if (!near(f)) return;
  for (const s of [-1, 1]) for (let i = 1; i < 6; i++) {
    const x = (s * w * i) / 12, X = (s * w * (i + 1)) / 12;
    pen.form([[x, 0.5 + (i - 1) ** 2 * 0.12], [X, 0.5 + i * i * 0.12], [X, 0.62 + i * i * 0.12], [x, 0.62 + (i - 1) ** 2 * 0.12]], 0.06 * s, iron);
  }
}

// Tall pickets with spear points, on a line of the City's survey.
function railing(f, p, path) {
  for (let i = 2; i < path.length; i += 2) {
    const [x, y, X, Y] = path.slice(i - 2, i + 2).map((v) => v / 10), pen = stretch(f, p, [x, y], [X, Y]);
    const n = Math.max(1, Math.round(pen.w / (near(f) ? 0.5 : 1)));
    for (const h of [0.7, 6.9]) pen.box(0, h, 0, pen.w + 0.1, 0.18, 0.18, iron);
    for (let k = 0; k < n; k++) {
      const u = -pen.w / 2 + (k * pen.w) / n;
      pen.box(u, -0.5, 0, 0.13, 8.1, 0.13, iron);
      if (!near(f)) continue;
      pen.box(u, 7.35, 0, 0.27, 0.12, 0.27, iron);
      pen.form([[u - 0.13, 7.6], [u + 0.13, 7.6], [u, 8.2]], 0, iron);
    }
  }
}

export function auburnGate(f, p) {
  if (f.row !== 1052) return false;
  if (!f.front) return true;
  const P = pylon, L = lodge, K = link, lo = P.n - P.depth, hi = P.n + P.depth;
  const main = sides(f, p, mid - P.half, mid + P.half, lo, hi);
  main.forEach((pen, i) => {
    const half = i < 2 ? P.half : P.depth, over = i < 2 ? P.over : [P.over[1], P.over[0]];
    rope(f, pen, half, P.band - 0.42);
    rope(f, pen, half, P.cove - 0.3);
    skin(pen, half, over, P.cove, P.eave);
    if (far(f)) return;
    leaves(f, pen, half, over, P.cove, P.eave, 0.85, i ? 0 : 6.9);
    if (i < 2) for (const s of [-1, 1]) courses(pen, (s * (P.half + P.open)) / 2, P.half - P.open, 2.05, P.head - 1, 2.08);
    else courses(pen, 0, 2 * P.depth, 2.05, P.head - 1, 2.08);
  });
  sun(f, main[0]);
  for (const [, path] of fences) railing(f, p, path);
  if (!far(f)) {
    ["THEN SHALL THE DUST RETURN", "TO THE EARTH, AS IT WAS:", "AND THE SPIRIT SHALL RETURN", "UNTO GOD WHO GAVE IT."]
      .forEach((text, i) => main[0].sign([0, -0.35, 0, -0.5][i], 17.75 - i * 0.66 - (i > 1 ? 0.18 : 0), 0.08, text.length * 0.34, 0.52, text, null, 0x34373a));
    main[1].sign(0, 17.25, 0.08, 9.2, 0.62, "MOUNT AUBURN CONSECRATED,", null, 0x34373a);
    main[1].sign(0, 16.2, 0.08, 4.9, 0.62, "SEPT. 24, 1831.", null, 0x34373a);
    // Inner faces of the passage.
    for (const [from, to] of [[[mid - P.open, lo], [mid - P.open, hi]], [[mid + P.open, hi], [mid + P.open, lo]]]) courses(wall(f, p, from, to), 0, 2 * P.depth, 2.05, P.head - 1, 2.08);
  }
  for (const s of [-1, 1]) {
    const x = (d) => mid + s * d, flip = ([d, n], [D, N]) => (s < 0 ? [[x(d), n], [x(D), N]] : [[x(D), N], [x(d), n]]);
    const [a, A] = [x(L.from), x(L.to)].sort((i, j) => i - j), half = (L.to - L.from) / 2, deepHalf = (L.front - L.back) / 2;
    sides(f, p, a, A, L.back, L.front).forEach((pen, i) => {
      const w = i < 2 ? half : deepHalf, inside = i > 1 && (i === 2) === s < 0;
      pen.box(0, 0, 0.02, 2 * w + 0.24, 1.6, 0.3, stone);
      if (i < 2) opening(f, pen, 0, 3.3, 3, 4.1, "window");
      skin(pen, w, [L.over, L.over], L.cove, L.eave);
      if (far(f)) return;
      if (!inside) for (const u of i < 2 ? [-1, 1] : [0]) courses(pen, u * (w / 2 + 1), u ? w - 2 : 2 * w, 3.85, L.cove - 0.5, 2.25);
      if (i < 2) courses(pen, 0, 2 * w, L.cove - 0.5, L.cove, 2);
      leaves(f, pen, w, [L.over, L.over], L.cove, L.eave, 0.72);
    });
    // Street wall between the lodge and the main pier.
    const street = wall(f, p, ...(s < 0 ? [[x(P.half), K.front], [x(L.from), K.front]] : [[x(L.from), K.front], [x(P.half), K.front]]));
    const at = -s * ((L.from + P.half) / 2 - 15.2) * -1;
    street.box(0, 0, 0.02, street.w, 0.6, 0.3, stone);
    opening(f, street, -at, 0.4, 2.7, 6.8, "door");
    if (!far(f)) {
      for (const u of [-1, 1]) {
        const edge = (u * street.w) / 2, near = -at + u * 1.9;
        courses(street, (edge + near) / 2, Math.abs(edge - near), 2.6, 8.8, 2.05);
      }
      courses(street, 0, street.w, 8.75, 8.9, 2);
    }
    street.box(0, K.top - 0.6, 0.45, street.w, 0.6, 0.5, pale);
    // Open porch on the cemetery side.
    const porch = (n, from, to) => wall(f, p, ...(s < 0 ? [[x(to), n], [x(from), n]] : [[x(from), n], [x(to), n]]));
    const back = porch(K.wall, K.pier, L.from), beam = porch(K.back - 0.5, K.inner - 0.45, L.from), row = porch(K.back + 0.35, 0, 0.01);
    back.box(0, 0, (K.wall - K.back) / 2, back.w, 0.22, K.wall - K.back, floor);
    opening(f, back, s * -1.6, 0.22, 2.7, 6.8, "door");
    for (const d of columns) column(f, row, s * d);
    beam.box(0, K.top - 0.65, 0.12, beam.w, 0.65, 0.55, pale);
    if (!far(f)) {
      for (const [l, r] of [[-back.w / 2, -s * 1.6 - 1.9], [-s * 1.6 + 1.9, back.w / 2]]) courses(back, (l + r) / 2, r - l, 2.2, 8.9, 2.05);
      // Door from the porch into the lodge.
      const [from, to] = flip([L.from, K.wall], [L.from, K.back]);
      opening(f, wall(f, p, ...(s < 0 ? [to, from] : [to, from])), 0, 0.22, 2.6, 6.8, "door");
      const pier = porch(K.back, K.inner, K.pier);
      pier.box(0, K.beam - 0.5, 0.02, pier.w + 0.2, 0.3, 0.3, pale);
      courses(pier, 0, pier.w, 2.2, 8, 2.05);
    }
    // The gate leaf stands along the passage behind its pier.
    leaf(f, wall(f, p, [x(P.open + 0.4), lo - 0.3], [x(P.open - 0.5), lo - 4.3]));
  }
  return true;
}
