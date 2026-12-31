// Conant Hall, 36 Oxford Street. The City mesh stands its walls at the edge of
// the eaves. The near display keeps that roof, sets the brick back to the line
// in the 2021 laser survey and draws the eight shallow bows as smooth curves.
import { arc, archTrim, arched, offset, panel, stroke } from "./neighborhood-harvard-joinery.mjs";

const brick = 0x8f5a4c, flush = 0x9f5a47, groove = 0x6c3d33, stone = 0xcabd9c, stoneDark = 0xa89c80, cream = 0xd8d0b4;
const frame = 0x5a5348, glass = 0x46525b, green = 0x1f4434, copper = 0x6fa38c, bronze = 0x5b4238, gutter = 0x454b4c;
const slate = 0x5c6165, clay = 0xa4573a, iron = 0x26292b, granite = 0xb4afa5, shrub = [0x3f5a2e, 0x4b6935, 0x35502a];

// Survey feet: s runs south along Oxford Street, n runs west from the eave.
const center = [-1170.03, 624.06], turn = (184.5 * Math.PI) / 180, S = [Math.sin(turn), Math.cos(turn)], E = [S[1], -S[0]];
export const length = 169.2, depth = 55.1, eave = 46.6, inset = 2.05;
export const bows = { front: [35.83, 60.44, 109.2, 133.82], back: [35.49, 60.13, 109.43, 134.14] };
// Radius of each curve at the eave, and its center's distance behind it.
export const curve = { front: { r: 13.8, c: 11.2 }, back: { r: 13.2, c: 10.1 } };
export const chimneys = [4.05, 29.2, 53.75, 115.8, 140.2, 165.2].flatMap((s) => [[s, -11.7], [s, -43.3]]);
const world = (s, n) => [center[0] + s * S[0] + n * E[0], center[1] + s * S[1] + n * E[1]];

// The long sides, k feet inside the eave. Each entry is a run of points.
export function side(back, k, steps = 12) {
  const eaves = curve[back ? "back" : "front"], r = eaves.r - k, c = eaves.c - k, reach = Math.acos(c / r), runs = [];
  let from = k;
  for (const x of back ? bows.back : bows.front) {
    const bow = Array.from({ length: steps + 1 }, (_, i) => {
      const a = reach * ((2 * i) / steps - 1);
      return [x + r * Math.sin(a), r * Math.cos(a) - eaves.c];
    });
    runs.push([[from, -k], bow[0]], bow);
    from = bow.at(-1)[0];
  }
  runs.push([[from, -k], [length - k, -k]]);
  if (!back) return runs;
  return runs.map((run) => run.map(([s, n]) => [s, -depth - n]).reverse()).reverse();
}

export const conant = {
  9497: {
    id: "241-14", name: "Conant Hall", kind: "brick", tone: brick, floors: 4, use: "residential", bearing: 274.5, frontWidth: 169.2,
    replacesPilot: true, blank: true, entry: false, upper: true, section: true, screenFinish: true, minH: 3, minW: 1, roof: slate,
    sourceDate: "2010-04-14", sourcePeak: 68.367, sourceHeight: 71.7, displayShape: finish,
    shapeNote: "The City model stands the walls at the edge of the eaves. The illustration sets them about 2 ft back, as the 2021 laser survey shows, and draws the bows as smooth curves.",
    exteriorSource: {
      label: "Wikimedia Commons · John Phelan, June 2013",
      url: "https://commons.wikimedia.org/wiki/File:Conant_Hall_at_Harvard,_Cambridge_MA.jpg",
    },
    exteriorNote: "Photographs guide the Oxford Street front and the south end. Much of the back is estimated.",
  },
};

// Leave any other survey as it was.
function finish(shape, { base }) {
  if (shape.vertices.length !== 726 || shape.index.length !== 1029) return shape;
  const v = [...shape.vertices], ix = [];
  for (let i = 0; i < shape.index.length; i += 3) {
    const h = [0, 1, 2].map((k) => v[3 * shape.index[i + k] + 2] - base);
    if (Math.max(...h) < eave + 0.6 && Math.max(...h) - Math.min(...h) > 30) continue;
    ix.push(shape.index[i], shape.index[i + 1], shape.index[i + 2]);
  }
  const face = (...points) => {
    const first = v.length / 3;
    for (const [s, n, h] of points) v.push(...world(s, n), base + h);
    for (let i = 2; i < points.length; i++) ix.push(first, first + i - 1, first + i);
  };
  const loop = (k) => [...side(false, k), ...side(true, k)].flat();
  const walls = loop(inset), edge = loop(0);
  walls.forEach(([s, n], i) => {
    const j = (i + 1) % walls.length, [S1, N1] = walls[j];
    if (Math.hypot(S1 - s, N1 - n) < 0.01) return;
    face([s, n, 0], [S1, N1, 0], [S1, N1, eave - 0.3], [s, n, eave - 0.3]);
    face([s, n, eave - 0.3], [S1, N1, eave - 0.3], [...edge[j], eave - 0.1], [...edge[i], eave - 0.1]);
  });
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
// A pen centered at s along one side, facing straight out of flat wall or bow.
function at(f, p, back, s) {
  const eaves = curve[back ? "back" : "front"], x = (back ? bows.back : bows.front).find((x) => Math.abs(s - x) < 7.4), way = back ? -1 : 1;
  if (x === undefined) return wall(f, p, [s, back ? inset - depth : -inset], [s + way, back ? inset - depth : -inset]);
  const r = eaves.r - inset, a = Math.asin((s - x) / r), n = r * Math.cos(a) - eaves.c, d = [Math.cos(a), -Math.sin(a)];
  return back ? wall(f, p, [s, -depth - n], [s - d[0], -depth - n + d[1]]) : wall(f, p, [s, n], [s + d[0], n + d[1]]);
}

const floors = [
  { y: 5.8, h: 4.9 },
  { y: 15.9, h: 5.3 },
  { y: 25.5, h: 5.4 },
  { y: 35.6, h: 3.9 },
];

function sash(f, pen, x, i, w = 3.7) {
  const { y, h } = floors[i];
  // Flat arch of redder brick, with a raised key on the middle floors.
  if (!far(f)) {
    pen.form([[x - w / 2 - 0.2, y + h], [x + w / 2 + 0.2, y + h], [x + w / 2 + 0.65, y + h + 1], [x - w / 2 - 0.65, y + h + 1]], 0.06, flush);
    if (near(f) && (i === 1 || i === 2)) for (const [d, k] of [[0, 1.75], [0.55, 1.45], [-0.55, 1.45]]) panel(pen, x + d, y + h + 0.9, 0.08, 0.5, k - 0.9, flush);
    if (i < 3) pen.box(x, y - 0.75, 0.12, w + 0.9, 0.7, 0.4, stone);
  }
  if (!near(f)) return panel(pen, x, y, 0.1, w, h, glass);
  pen.box(x, y, 0.02, w, h, 0.12, frame);
  pen.glass(x, y + 0.15, 0.1, w - 0.4, h - 0.3);
  panel(pen, x, y + h / 2 - 0.1, 0.17, w - 0.3, 0.2, frame);
  if (f.mobile) return;
  for (let c = 1; c < 5; c++) panel(pen, x + (w - 0.4) * (c / 5 - 0.5), y + 0.15, 0.14, 0.07, h - 0.3, cream);
  for (const r of i === 3 ? [0.25, 0.75] : [0.17, 0.34, 0.66, 0.83]) panel(pen, x, y + h * r, 0.14, w - 0.4, 0.07, cream);
}

// Bands of stone, the grooved ground floor and the cornice, along one side.
function dress(f, p, runs) {
  const thin = far(f);
  for (const run of runs) for (let i = 1; i < run.length; i++) {
    if (thin && run.length > 3 && i % 3) continue;
    const pen = wall(f, p, run[thin && run.length > 3 ? i - 3 : i - 1], run[i]), x = pen.w / 2, w = pen.w + 0.05;
    pen.box(x, 13.7, 0.1, w, 0.9, 0.55, stone);
    pen.box(x, 34.75, 0.1, w, 0.7, 0.5, stone);
    pen.box(x, 41.4, 0.1, w, 1, 0.35, cream);
    pen.box(x, 42.4, 0.18, w, 0.8, 0.55, thin ? cream : stoneDark);
    pen.box(x, 43.2, 0.35, w, 0.6, 0.9, cream);
    pen.box(x, 44.9, 1.1, w, 0.75, 2.2, cream);
    pen.box(x, 45.65, 1.25, w, 0.95, 2.5, gutter);
    if (thin) continue;
    panel(pen, x, 3.1, 0.035, w, 0.35, flush);
    for (let y = 4.5; y < 13; y += 1.38) panel(pen, x, y, 0.035, w, 0.13, groove);
    if (!near(f)) continue;
    const n = Math.max(1, Math.round(pen.w / 0.8));
    for (let k = 0; k < n; k++) pen.box((pen.w * (k + 0.5)) / n, 42.45, 0.5, 0.42, 0.62, 0.35, cream);
  }
  if (!near(f)) return;
  // Brackets are spaced along the whole wall, so the curves keep their rhythm.
  let left = 1;
  for (const run of runs) for (let i = 1; i < run.length; i++) {
    const pen = wall(f, p, run[i - 1], run[i]);
    for (; left < pen.w; left += 1.95) {
      pen.box(left, 43.95, 1.1, 0.62, 0.95, 1.9, cream);
      if (!f.mobile) pen.box(left, 43.7, 0.75, 0.62, 0.3, 1.1, stoneDark);
    }
    left -= pen.w;
  }
}

function downspout(f, pen) {
  pen.box(0, 0.5, 0.35, 0.42, 40, 0.42, bronze);
  pen.box(0, 39.7, 0.45, 1.05, 1.6, 0.8, copper);
  if (near(f)) for (const y of [4, 12.7, 16.4, 33.6, 36.8]) pen.box(0, y, 0.38, 1.2, 0.35, 0.3, copper);
}

function entrance(f, p) {
  const pen = at(f, p, false, 84.75);
  // Arched doorway between banded piers.
  arched(pen, 0, 7.6, 0.08, 3.7, 3.7, 0.4, green);
  for (let i = 0; !far(f) && i < 17; i++) {
    const a = (Math.PI * (i + 0.5)) / 17, b = Math.PI / 34 - 0.012;
    pen.form([...arc(0, 7.6, 5.3, 5.3, 2, a - b, a + b), ...arc(0, 7.6, 3.75, 3.75, 2, a + b, a - b)], 0.09, i % 2 ? flush : brick);
  }
  if (near(f)) {
    arched(pen, 0, 8.05, 0.12, 3.15, 3.05, 8.05, 0x20282b);
    for (const r of [1.05, 2.1]) archTrim(pen, 0, 8.05, 0.16, r, r, 0.1, iron);
    for (let i = 1; i < 12; i++) { const a = (Math.PI * i) / 12; stroke(pen, Math.cos(a) * 0.4, 8.05 + Math.sin(a) * 0.4, Math.cos(a) * 3.1, 8.05 + Math.sin(a) * 3.1, 0.17, 0.08, 0x6c7472); }
    panel(pen, 0, 0.4, 0.16, 0.1, 7.1, 0x10241c);
    for (const s of [-1, 1]) {
      panel(pen, s * 1.7, 3.6, 0.16, 2.3, 2.8, 0x20282b);
      for (let i = -3; i <= 3; i++) panel(pen, s * 1.7 + i * 0.32, 3.6, 0.19, 0.06, 2.8, iron);
      for (const y of [0.8, 2]) panel(pen, s * 1.7, y, 0.16, 2.3, 1, 0x2a5443);
      panel(pen, s * 0.35, 3.1, 0.22, 0.2, 1.1, 0xb79a56);
      pen.sign(s * 1.7, 6.6, 0.2, 2.2, 0.55, s < 0 ? "CONANT" : "HALL", null, 0xf0ede2, 0, 0, 0);
    }
  }
  // Stone balcony on four brackets, with carved panels.
  pen.box(0, 13.6, 1.5, 16.8, 0.75, 3.2, stone);
  pen.box(0, 14.35, 1.4, 16.2, 2.35, 2.9, stone);
  pen.box(0, 16.7, 1.5, 16.9, 0.35, 3.2, stone);
  for (const x of [-7.6, -3.05, 3.05, 7.6]) { pen.box(x, 12.5, 1, 1.15, 1.1, 1.8, stone); pen.box(x, 11.9, 0.5, 0.95, 0.7, 0.9, stoneDark); }
  if (!far(f)) for (const [x, w] of [[-5.1, 4.3], [0, 4.9], [5.1, 4.3]]) { panel(pen, x, 14.75, 2.88, w, 1.5, stoneDark); panel(pen, x, 14.98, 2.9, w - 0.5, 1.04, stone); }
  // Arched window in a deep reveal above the balcony.
  arched(pen, 0, 22.3, 0.05, 3.55, 3.6, 17, groove);
  if (!far(f)) {
    for (let i = 0; i < 15; i++) {
      const a = (Math.PI * (i + 0.5)) / 15, b = Math.PI / 30 - 0.012, r = i % 2 ? 5.2 : 6;
      pen.form([...arc(0, 22.3, r, r, 2, a - b, a + b), ...arc(0, 22.3, 3.6, 3.6, 2, a + b, a - b)], 0.07, flush);
    }
    for (const s of [-1, 1]) for (let y = 17.6; y < 22; y += 1.55) panel(pen, s * 4.75, y, 0.05, 2.3, 0.14, groove);
  }
  pen.box(0, 21.1, 0.12, 7.1, 0.85, 0.3, stone);
  arched(pen, 0, 21.95, 0.11, 2.45, 2.5, 21.95, cream);
  arched(pen, 0, 22.05, 0.14, 2.1, 2.15, 22.05, glass);
  panel(pen, 0, 17, 0.1, 4.8, 4.1, cream);
  if (near(f)) {
    pen.glass(0, 17.1, 0.13, 4.2, 3.7);
    for (let i = 1; i < 6; i++) panel(pen, i * 0.7 - 2.1, 17.1, 0.18, 0.08, 3.7, cream);
    for (const y of [18, 18.9, 19.8]) panel(pen, 0, y, 0.18, 4.2, 0.1, cream);
    for (let i = 1; i < 7; i++) { const a = (Math.PI * i) / 7; stroke(pen, Math.cos(a) * 0.6, 22.05 + Math.sin(a) * 0.6, Math.cos(a) * 2.1, 22.05 + Math.sin(a) * 2.15, 0.17, 0.09, cream); }
    archTrim(pen, 0, 22.05, 0.17, 0.6, 0.6, 0.09, cream);
  }
  // Date tablet.
  pen.box(0, 29.5, 0.08, 16, 2.5, 0.3, stone);
  if (near(f)) {
    pen.sign(0, 30, 0.26, 10.2, 1.5, "MDCCCXCIII", null, 0x6f6550, 0, 0, 0);
    for (const s of [-1, 1]) for (const [r, c] of [[0.62, stoneDark], [0.45, stone], [0.2, stoneDark]]) pen.form(arc(s * 5.9, 30.75, r, r, 16, 0, Math.PI * 2).slice(1), 0.25 + (0.62 - r) * 0.04, c);
  }
  // Landing, low granite blocks and the planting beside them.
  pen.box(0, -1, 3.2, 16, 1.35, 6.4, granite);
  pen.box(0, -1, 6.9, 16.6, 1.1, 1.2, granite);
  if (far(f)) return;
  for (const s of [-1, 1]) {
    pen.box(s * 9.3, -1, 4, 3.4, 5.2, 4.6, granite);
    for (const [x, z, k] of [[13.5, 3.4, 1], [16.4, 3, 0.85], [12.2, 6, 0.75]]) for (let i = 0; i < 3; i++)
      pen.box(s * x + (i - 1) * 1.1, -1, z + (i % 2) * 0.7, 2.7, 1 + (5 - i * 0.5) * k, 2.7, shrub[i], 0, i * 0.6);
  }
  if (near(f)) {
    for (const x of [2.6, 7.2]) pen.box(x, 0.2, 7, 0.13, 3, 0.13, iron);
    pen.box(4.9, 3.1, 7, 4.7, 0.13, 0.13, iron);
    pen.box(4.9, 1.8, 7, 4.7, 0.1, 0.1, iron);
  }
}

function dormer(f, p, s, n, back) {
  const way = back ? -1 : 1, pen = wall(f, p, [s, n], [s + way, n]);
  panel(pen, 0, 50.4, 0.08, 6.4, 3.5, cream);
  panel(pen, 0, 50.9, 0.14, 3.6, 2.5, glass);
  pen.form([[-3.9, 53.75], [3.9, 53.75], [0, 56.1]], 0.1, cream);
  if (far(f)) return;
  for (const q of [-1, 1]) { stroke(pen, q * 4.1, 53.7, 0, 56.3, 0.4, 0.5, cream); pen.box(q * 2.65, 50.4, 0.2, 0.6, 3.3, 0.4, cream); }
  pen.box(0, 53.6, 0.35, 8, 0.4, 0.8, cream);
  if (near(f)) { panel(pen, 0, 52.1, 0.2, 3.6, 0.15, frame); for (const q of [-0.9, 0, 0.9]) panel(pen, q, 50.9, 0.18, 0.09, 2.5, cream); }
}

function roofline(f, p) {
  for (const [s, n] of chimneys) {
    const pen = wall(f, p, [s - 0.5, n], [s + 0.5, n]), missing = s > 160 && n > -20;
    if (missing) pen.box(0.5, 47.5, 0, 2.7, 20, 5.1, 0x875043);
    pen.box(0.5, 67.3, 0, 3.3, 1.15, 5.8, stoneDark);
    pen.box(0.5, 68.45, 0, 2.7, 0.9, 5, clay);
    if (far(f)) { pen.box(0.5, 69.35, 0, 2.2, 2.1, 4.4, clay); continue; }
    for (const z of [-1.65, -0.55, 0.55, 1.65]) for (const x of [-0.6, 0.6]) {
      pen.box(0.5 + x, 69.35, z, 0.95, 1.7, 0.95, clay);
      if (near(f)) pen.box(0.5 + x, 71.05, z, 1.1, 0.35, 1.1, 0xa24d2d);
    }
  }
  for (const s of [47.75, 121]) { dormer(f, p, s, -5.65, false); dormer(f, p, s, -49.55, true); }
}

function ends(f, p) {
  for (const [from, to, south] of [[[inset, inset - depth], [inset, -inset], false], [[length - inset, -inset], [length - inset, inset - depth], true]]) {
    dress(f, p, [[from, to]]);
    const pen = wall(f, p, from, to), mid = pen.w / 2;
    for (const x of [mid - 11.6, mid + 11.6]) for (let i = 0; i < 4; i++) sash(f, pen, x, i, 3.5);
    for (let i = 0; i < 4; i++) sash(f, pen, mid - 2, i, 3.1);
    if (far(f)) continue;
    downspout(f, offset(pen, mid + 18, 0, 0));
    downspout(f, offset(pen, mid - 18, 0, 0));
    if (!near(f)) continue;
    // Iron fire escape beside the middle windows.
    const x = mid - 1;
    for (const y of [14.9, 24.6, 34.6]) {
      pen.box(x, y, 1.9, 9.5, 0.16, 3.6, iron);
      for (const [h, d] of [[1.2, 0.08], [3, 0.12]]) { pen.box(x, y + h, 3.6, 9.5, d, 0.1, iron); for (const s of [-1, 1]) pen.box(x + s * 4.7, y + h, 1.9, 0.1, d, 3.5, iron); }
      for (let k = 0; k <= 12; k++) pen.box(x - 4.7 + k * 0.785, y, 3.6, 0.07, 3, 0.07, iron);
      for (const s of [-1, 1]) pen.form([[x + s * 4.2, y, 3.5], [x + s * 4.2, y - 2.6, 0.1], [x + s * 4.2, y - 2.85, 0.1], [x + s * 4.2, y - 0.2, 3.5]], 0, iron, "side");
    }
    for (const y of [14.9, 24.6]) for (const z of [2.4, 3.3]) stroke(pen, x + (south ? 3.4 : -3.4), y, x + (south ? -3.4 : 3.4), y + 9.8, z, 0.35, iron);
  }
}

export const windows = {
  front: [8.8, 21.2, 31.5, 40.3, 48.2, 56.15, 64.95, 72.05, 97.45, 104.85, 113.65, 121.6, 129.55, 138.35, 148.3, 160.6],
  back: [8.8, 21.2, 35.4, 47.8, 60.15, 109.4, 121.8, 134.2, 148.3, 160.6],
};

export function drawConant(f, p) {
  if (f.row !== 9497) return false;
  if (!f.front) return true;
  for (const back of [false, true]) {
    dress(f, p, side(back, inset, 12));
    for (const s of windows[back ? "back" : "front"]) {
      const pen = at(f, p, back, s);
      for (let i = 0; i < 4; i++) sash(f, pen, 0, i, back ? 3.4 : 3.7);
      if (near(f)) { panel(pen, 0, 0.7, 0.06, 2.7, 1.5, 0x23282a); panel(pen, 0, 0.55, 0.08, 3.1, 0.18, stoneDark); }
    }
    // A downspout stands in each corner between the outer and inner bows.
    if (!far(f)) for (const [i, x] of bows[back ? "back" : "front"].entries()) downspout(f, at(f, p, back, x + (i % 3 ? 8.1 : -8.1) * (i < 2 ? 1 : -1)));
  }
  // Two more top-floor windows over the tablet, and small ones at the back.
  for (const s of [80.7, 88.8]) sash(f, at(f, p, false, s), 0, 3);
  for (const s of [74, 80, 89.5, 95.5]) for (let i = 0; i < 4; i++) sash(f, at(f, p, true, s), 0, i, 2.2);
  entrance(f, p);
  ends(f, p);
  roofline(f, p);
  return true;
}
