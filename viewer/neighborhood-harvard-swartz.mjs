// Swartz Hall, Harvard Divinity School, 45 Francis Avenue. Opened as Andover
// Hall in 1911. The City has no matched model. Its gabled ranges and tower
// follow the 2021 USGS laser survey. Geometry keeps the City's block.
import { offset, panel, stroke } from "./neighborhood-harvard-joinery.mjs";
import { courtShell } from "./neighborhood-erie-shell.mjs";

const granite = 0x9f9b91, trim = 0xc6c1b5, shade = 0x89857b, glass = 0x3b454d, sash = 0x59605f, lead = 0x6b7371;
const slate = 0xa9b7a8, copper = 0x7fa595, flat = 0xb9b8b2, wood = 0x7a4f2c, dark = 0x4a3122, step = 0xb4aea2, iron = 0x24282a;

// Survey feet. The long axis runs north along the lawn, n runs west to it.
const center = [-265, 735], angle = (106 * Math.PI) / 180;
// Roof heights are above the survey's ground, a foot over the seated base.
const lift = 1;
const A = Math.cos(angle), N = Math.sin(angle);
const ring = "[[[-3081,5877,-3236,6406,-3258,6484,-2789,6619,-2676,6652,-2740,6876,-2749,6873,-2756,6895,-2768,6938,-2797,7039,-2700,7067,-2816,7467,-2834,7462,-2854,7530,-2847,7533,-2890,7683,-2898,7681,-2916,7744,-2892,7752,-3007,8151,-3109,8122,-3160,8298,-3070,8324,-3171,8675,-3206,8691,-3225,8756,-3205,8795,-3214,8825,-2904,8914,-2893,8876,-2879,8880,-2852,8867,-2832,8799,-2855,8757,-2810,8602,-2782,8503,-2757,8417,-2687,8437,-2521,7859,-2499,7866,-2481,7803,-2497,7798,-2453,7647,-2437,7652,-2418,7588,-2442,7581,-2285,7038,-2275,7041,-2267,7012,-2316,6998,-2178,6520,-2146,6529,-2040,6160,-2252,6099,-2348,6072,-2393,6059,-2391,6051,-3073,5855]]]";

export const swartz = {
  9690: {
    id: "241-5", name: "Swartz Hall, Harvard Divinity School", tone: granite, kind: "stone", use: "academic", floors: 4,
    bearing: 254, frontWidth: 41.6, upper: true, section: true, blank: true, entry: false, screenFinish: true, minH: 3, minW: 1.5,
    ring, sourceParcels: "[[9496,100]]", sourceDate: null, sourceHeight: 79.2, sourcePeak: null,
    requiresTerrain: true, replacesPilot: true, height: 74.4, keepSummerRoof: true, fittedFallback: shell, roof: slate,
    exteriorSource: {
      label: "Wikimedia Commons · Daderot, 27 May 2017",
      url: "https://commons.wikimedia.org/wiki/File:Andover_Hall_-_Harvard_Divinity_School_-_Harvard_University_-_DSC05769.jpg",
    },
    exteriorNote: "The City map gives one height for the whole building. The tower and gabled roofs here follow a 2021 laser survey. Photographs guide the west front facing the lawn. The other sides are estimated.",
  },
};

// Four corners in plan order. A pitched roof adds a ridge: corners one and
// two share an end with its first point, three and four with its second.
const gable = (name, a0, a1, n0, n1, eave, top, ridge) => ({ name, eave, top, corners: [[a0, n1], [a0, n0], [a1, n0], [a1, n1]], ridge: [[a0, ridge], [a1, ridge]] });
const cross = (name, a0, a1, n0, n1, eave, top, ridge) => ({ name, eave, top, corners: [[a0, n0], [a1, n0], [a1, n1], [a0, n1]], ridge: [[ridge, n0], [ridge, n1]] });
const deck = (name, a0, a1, n0, n1, top) => ({ name, eave: top, top, corners: [[a0, n0], [a1, n0], [a1, n1], [a0, n1]] });
export const roofs = [
  deck("south gutter", -131, -98, -25.5, 81.8, 38),
  cross("south wing", -127, -98, -25.5, 81.8, 41, 55.4, -112.4),
  gable("south cross gable", -131, -93, -25.4, 11, 40.4, 55, -7),
  gable("library link", -93, -43, -22.4, 13.4, 21.2, 37, -5.4),
  deck("link aisle", -93, -43, 13.4, 22, 17),
  deck("south court", -98, -66.5, 22, 81.8, 29.4),
  // These two slopes end at a flat gutter behind the wall.
  deck("chapel gutter", -43, 16, -26.4, 12.6, 41.5),
  gable("chapel", -43, 16, -23.8, 9.6, 41.5, 58.2, -7),
  deck("chapel stair", -43, -25.8, 5, 22.6, 41.4),
  deck("tower", 16.2, 45.4, -28.7, 14.6, 73.4),
  deck("north gutter", 45.4, 105.3, -26.3, 12.2, 41.5),
  gable("north range", 45.4, 105.3, -23.8, 9.6, 41.5, 58, -7),
  deck("west dormer", 51, 86, 0, 9.4, 49.8),
  deck("east dormer", 51, 86, -23.4, -14, 49.8),
  deck("north stair", 87, 105.2, 5, 22.8, 38.4),
  gable("north wing", 105.3, 157, -19, 13.5, 22.4, 37.6, -3.4),
  cross("west bay gable", 141, 155, 2, 13.5, 21.8, 31, 148),
  cross("east bay gable", 143, 155, -19, -7, 21.8, 30.6, 149),
];

function facets({ corners, ridge }) {
  if (!ridge) return [corners];
  const [a, b, c, d] = corners, [p, q] = ridge;
  const same = (s, t, e) => Math.abs((t[0] - s[0]) * (e[1] - s[1]) - (t[1] - s[1]) * (e[0] - s[0])) < 1;
  const out = [[b, c, q, p], [d, a, p, q]];
  if (!same(a, b, p)) out.push([a, b, p]);
  if (!same(c, d, q)) out.push([c, d, q]);
  return out;
}

function shell(b) {
  const s = swartz[9690];
  if (b[4] !== 9690 || b[0] !== s.id || b[2] !== "BLDG" || b[6] || b[1] !== s.sourceHeight ||
    JSON.stringify(b[3]) !== ring || JSON.stringify(b[5]) !== s.sourceParcels) return;
  const axis = { vertices: [...center, 0, center[0] + 100 * A, center[1] + 100 * N, 0], floor: 0 };
  const out = { vertices: [], index: [], floor: 0 };
  for (const roof of roofs) {
    const level = (q) => (roof.ridge?.includes(q) ? roof.top : roof.eave) + lift;
    const area = (path) => path.reduce((sum, [s, t], i) => { const [S, T] = path[(i + 1) % path.length]; return sum + s * T - S * t; }, 0);
    const patches = facets(roof).map((path) => {
      const mean = path.reduce((sum, q) => sum + level(q), 0) / path.length;
      const top = (s, t) => { const q = path.find(([a, n]) => a === s && n === t); return q ? level(q) : mean; };
      return [area(path) < 0 ? path.toReversed() : path, top];
    });
    const piece = courtShell(axis, 0, 0, 1, patches), at = out.vertices.length / 3;
    for (const v of piece.vertices) out.vertices.push(v);
    for (const i of piece.index) out.index.push(at + i);
  }
  return out;
}

function spot(f, a, n) {
  const x = center[0] + a * A - n * N - f.X, y = center[1] + a * N + n * A - f.Y;
  return [x * f.u + y * f.v, x * f.v - y * f.u];
}

// A pen along a wall in plan, left to right from outside.
function wall(f, p, from, to) {
  const [x, z] = spot(f, ...from), [X, Z] = spot(f, ...to), turn = Math.atan2(z - Z, X - x);
  const pen = offset(p, x, 0, z, turn);
  pen.stone = offset({ form: p.screen ?? p.form }, x, 0, z, turn).form;
  pen.w = Math.hypot(X - x, Z - z);
  return pen;
}
const far = (f) => f.dist > (f.mobile ? 240 : 430);
const near = (f) => f.fine;

// A window head: r is half the width, rise the height of a blunt Tudor point.
function head(x, y, w, h, rise) {
  const r = w / 2, spring = y + h - rise, out = [[x - r, y], [x + r, y], [x + r, spring]];
  for (let i = 1; i < 10; i++) {
    const u = i < 5 ? i / 5 : (10 - i) / 5, t = (u * Math.PI) / 2, side = i < 5 ? 1 : -1;
    if (i === 5) out.push([x, y + h]);
    else out.push([x + side * r * Math.cos(t), spring + rise * (0.72 * Math.sin(t) + 0.28 * u)]);
  }
  out.push([x - r, spring]);
  return out;
}

// Stone-framed lights in a row, square or with small pointed heads.
function lights(f, pen, x, y, w, h, n, { pointed = false, transom = 0, pair = false } = {}) {
  if (far(f)) return panel(pen, x, y, 0.1, w, h, glass);
  panel(pen, x, y - 0.5, 0.08, w + 1.3, h + 1.1, trim);
  if (near(f)) {
    pen.box(x, y - 0.6, 0.12, w + 1.5, 0.35, 0.4, trim);
    pen.box(x, y + h + 0.55, 0.12, w + 1.7, 0.28, 0.42, trim);
  }
  const gap = 0.42, middle = pair ? 0.6 : 0, light = (w - gap * (n - 1) - middle) / n;
  for (let i = 0; i < n; i++) {
    const at = x - w / 2 + light / 2 + i * (light + gap) + (pair && i >= n / 2 ? middle : 0);
    if (pointed) {
      if (near(f)) pen.form(head(at, y, light, h, light * 0.62), 0.14, glass);
      else panel(pen, at, y, 0.14, light, h - 0.5, glass);
      if (near(f) && !f.mobile) panel(pen, at, y + h * 0.5, 0.17, light, 0.07, lead);
    } else if (near(f)) {
      pen.glass(at, y, 0.14, light, h);
      panel(pen, at, y + h * 0.5, 0.2, light, 0.16, sash);
    } else panel(pen, at, y, 0.14, light, h, glass);
  }
  if (transom) panel(pen, x, y + transom, 0.24, w, 0.42, trim);
}

// A large window with mullions and tracery under one arch.
function tracery(f, pen, x, y, w, h, n, transom = 0) {
  if (far(f)) return pen.form(head(x, y, w, h, w * 0.42), 0.1, glass);
  pen.form(head(x, y - 0.7, w + 2, h + 1.7, (w + 2) * 0.42), 0.06, trim);
  pen.form(head(x, y, w, h, w * 0.42), 0.12, glass);
  const pitch = w / n, spring = y + h - w * 0.42;
  for (let i = 1; i < n; i++) {
    const at = x - w / 2 + pitch * i, rise = 1 - Math.abs(at - x) / (w / 2);
    panel(pen, at, y, 0.18, 0.32, spring - y + w * 0.4 * Math.sqrt(rise) * 0.9, trim);
  }
  if (transom) panel(pen, x, y + transom, 0.19, w, 0.5, trim);
  if (!near(f)) return;
  for (let i = 0; i < n; i++) {
    const at = x - w / 2 + pitch * (i + 0.5), top = spring + pitch * 0.35;
    for (const base of transom ? [spring - pitch * 0.35, y + transom - pitch * 0.62] : [spring - pitch * 0.35])
      for (const s of [-1, 1]) stroke(pen, at + (s * pitch) / 2, base, at, base + pitch * 0.62, 0.2, 0.22, trim);
    if (i && i < n - 1) for (const s of [-1, 1]) stroke(pen, at + (s * pitch) / 2, top, at, top + pitch * 0.7, 0.2, 0.2, trim);
  }
  if (!f.mobile) for (let k = 1; k < 5; k++) panel(pen, x, y + ((spring - y) * k) / 5, 0.15, w, 0.07, lead);
}

// A buttress in stages, each with a sloped stone cap.
function buttress(f, pen, x, w, stages, foot = -3) {
  let low = foot;
  for (const [top, d] of stages) {
    pen.box(x, low, d / 2, w, top - low, d, granite);
    pen.stone([[x - w / 2, low], [x + w / 2, low], [x + w / 2, top], [x - w / 2, top]], d + 0.02, granite);
    const next = stages[stages.findIndex((s) => s[0] === top) + 1]?.[1] ?? 0;
    pen.form([[x - w / 2 - 0.1, top - 0.1, d + 0.15], [x + w / 2 + 0.1, top - 0.1, d + 0.15], [x + w / 2 + 0.1, top + 1.9, next], [x - w / 2 - 0.1, top + 1.9, next]], 0, trim);
    if (near(f)) panel(pen, x, top - 0.7, d + 0.16, w + 0.2, 0.65, trim);
    low = top;
  }
}

function courses(f, pen, from, to, levels, { foot = true, z = 0 } = {}) {
  const x = (from + to) / 2, w = to - from;
  if (w < 0.2) return;
  if (foot) pen.box(x, -4, z + 0.15, w, 5.8, 0.6, shade);
  for (const [y, h = 0.6, d = 0.35] of levels) pen.box(x, y, z + d / 2 - 0.02, w, h, d, trim);
}

// Battlements along a run, rising from the deck.
function battlement(f, pen, from, to, y, z = -0.4) {
  const w = to - from;
  pen.box((from + to) / 2, y, z, w, 1, 0.9, granite);
  pen.box((from + to) / 2, y + 1, z, w, 0.3, 1.15, trim);
  if (far(f)) return;
  const n = Math.max(1, Math.round(w / 7));
  for (let i = 0; i < n; i++) {
    const x = from + (w * (i + 0.5)) / n;
    pen.box(x, y + 1.3, z, (w / n) * 0.5, 1.3, 0.9, granite);
    pen.box(x, y + 2.6, z, (w / n) * 0.5 + 0.3, 0.28, 1.15, trim);
  }
}

// The oriel over the door: two floors of paired lights on three faces.
function oriel(f, pen, x) {
  const half = 4.7, out = 3.4, wide = 8.2;
  const plan = (y, k = 1) => [[x - wide * k, y, 0], [x - half * k, y, out * k], [x + half * k, y, out * k], [x + wide * k, y, 0]];
  for (const [y, Y, k, K] of [[18, 20.2, 0.72, 1], [20.2, 43.6, 1, 1]]) {
    const low = plan(y, k), high = plan(Y, K);
    for (let i = 0; i < 3; i++) pen.form([low[i], low[i + 1], high[i + 1], high[i]], 0, i === 1 ? trim : 0xbfb7a7);
  }
  const top = plan(43.6);
  pen.form([[top[0][0], 45.2, 0], ...top.slice(1, 3).map(([X, , z]) => [X, 44, z + 0.2]), [top[3][0], 45.2, 0]], 0, shade, "plan");
  const slant = Math.atan2(out, wide - half), side = Math.hypot(out, wide - half);
  const faces = [[offset(pen, x - half, 0, out), 0, 2 * half], [offset(pen, x - wide, 0, 0, slant), 0, side], [offset(pen, x + half, 0, out, -slant), 0, side]];
  for (const [face, , w] of faces) {
    for (const [y, h] of [[20, 0.7], [31.4, 0.6], [42.2, 0.6], [43.6, 0.7]]) face.box(w / 2, y, 0.12, w + 0.2, h, 0.45, y > 43 ? shade : trim);
    const xs = w > 6 ? [2.2, 7.2] : [w / 2];
    for (const at of xs) for (const [y, h] of [[23.3, 6.7], [34, 5.8]]) {
      const wd = w > 6 ? 2.7 : 2.3;
      panel(face, at, y - 0.3, 0.06, wd + 0.5, h + 0.7, shade);
      if (near(f)) { face.glass(at, y, 0.12, wd, h); panel(face, at, y + h / 2, 0.18, wd, 0.18, sash); }
      else panel(face, at, y, 0.12, wd, h, glass);
    }
    if (w > 6 && near(f)) for (const y of [28.4, 39]) { face.box(4.7, y, 0.3, 1.1, 1.7, 0.5, trim); face.box(4.7, y - 7, 0.15, 0.35, 7, 0.3, trim); }
  }
}

function door(f, pen, x) {
  pen = offset(pen, 0, 5.2, 0);
  pen.form(head(x, 0, 11, 13, 4.6), 0.08, trim);
  pen.form(head(x, 0, 8.8, 11.6, 3.8), 0.14, shade);
  pen.form(head(x, 0, 7.4, 10.6, 3.2), 0.2, glass);
  panel(pen, x, 0, 0.26, 7.4, 7.6, wood);
  if (far(f)) return;
  panel(pen, x, 0, 0.3, 0.12, 7.6, dark);
  panel(pen, x, 7.6, 0.3, 7.4, 0.4, dark);
  for (const s of [-1, 1]) {
    panel(pen, x + s * 1.85, 4.9, 0.3, 1.9, 1.9, 0x2d2b28);
    for (const k of [-0.8, 0, 0.8]) panel(pen, x + s * 1.85 + k, 0.3, 0.3, 0.08, 4.2, dark);
    if (near(f)) panel(pen, x + s * 0.35, 3, 0.34, 0.12, 0.9, iron);
  }
  for (let i = -2; i <= 2; i++) panel(pen, x + i * 1.25, 8, 0.26, 0.18, 2.2 - Math.abs(i) * 0.35, dark);
}

function tower(f, p) {
  const pen = wall(f, p, [45.4, 14.6], [16.2, 14.6]), x = pen.w / 2;
  courses(f, pen, 0, pen.w, [[66.4, 0.9, 0.6], [71.7, 0.5, 0.5]]);
  oriel(f, pen, x);
  door(f, pen, x);
  for (const s of [-1, 1]) {
    tracery(f, pen, x + s * 4.1, 45.7, 4, 16.2, 2, 6);
    if (near(f)) for (const k of [-1, 1]) stroke(pen, x + s * 4.1 + k * 3.1, 59.6, x + s * 4.1, 64.4, 0.25, 0.32, trim);
    buttress(f, pen, x + s * 11.8, 5.6, [[21.6, 3], [53, 2.3], [63.6, 1.4]]);
    if (near(f)) { pen.box(x + s * 4.6, 66.2, 0.6, 1.5, 1.6, 0.7, shade); pen.box(x + s * 8.4, 66.2, 0.6, 1.2, 1.4, 0.7, shade); }
  }
  // Stepped center of the west parapet with its carved shield.
  for (const [w, h] of [[17, 1.1], [9, 2], [5.6, 2.9], [3, 3.6]]) { pen.box(x, 73.2, -0.5, w, h, 1, granite); pen.box(x, 73.2 + h, -0.5, w + 0.3, 0.28, 1.25, trim); }
  if (near(f)) panel(pen, x, 73.4, 0.06, 1.8, 2.6, trim);
  // Four corner turrets.
  for (const a of [19, 42.6]) for (const n of [-25.8, 11.8]) {
    const [X, z] = spot(f, a, n), [U, V] = spot(f, a + 1, n), turn = Math.atan2(z - V, U - X), t = offset(p, X, 0, z, turn);
    t.box(0, 72.8, 0, 5.9, 3.4, 5.9, granite);
    t.box(0, 76.1, 0, 6.4, 0.4, 6.4, trim);
    if (far(f)) { t.box(0, 76.5, 0, 5.9, 1.4, 5.9, granite); continue; }
    for (const u of [-1, 1]) for (const v of [-1, 1]) { t.box(u * 2.2, 76.5, v * 2.2, 1.9, 1.5, 1.9, granite); t.box(u * 2.2, 78, v * 2.2, 2.2, 0.25, 2.2, trim); }
  }
  // The sides and back stand above the ranges.
  for (const [from, to, windows] of [[[45.4, -28.7], [45.4, 14.6], [8, 35.3]], [[16.2, 14.6], [16.2, -28.7], [8, 35.3]], [[16.2, -28.7], [45.4, -28.7], []]]) {
    const side = wall(f, p, from, to), back = !windows.length;
    courses(f, side, 0, side.w, [[66.4, 0.9, 0.6], [71.7, 0.5, 0.5]], { foot: back });
    battlement(f, side, 6, side.w - 6, 73);
    for (const s of windows) tracery(f, side, s, 57.6, 4.4, 7.4, 2);
    for (const s of back ? [2.9, side.w - 2.9] : []) buttress(f, side, s, 5.6, [[21.6, 3], [53, 2.3], [63.6, 1.4]]);
    if (!back) continue;
    for (const s of [-4.1, 4.1]) tracery(f, side, side.w / 2 + s, 45.7, 4, 16.2, 2, 6);
    for (const [y, h] of [[8, 6], [21.8, 6.2], [33.9, 5]]) lights(f, side, side.w / 2, y, 9, h, 3, { pointed: y < 9 });
  }
}

// Granite steps fall from the door to the path, between lamp posts.
function steps(f, p) {
  const pen = wall(f, p, [45.4, 14.6], [16.2, 14.6]), x = pen.w / 2, count = 9, rise = 0.62;
  for (let i = 0; i < count; i++) pen.box(x, -4, (4.6 + i * 1.2) / 2, 17.6 + i * 0.5, 9.2 - i * rise, 4.6 + i * 1.2, i % 2 ? step : 0xaaa498);
  if (far(f)) return;
  const end = 4.6 + (count - 1) * 1.2, foot = 5.2 - count * rise;
  for (const s of [-1, 1]) {
    pen.box(x + s * 15.5, -4, 8, 0.5, 13.4, 0.5, iron);
    pen.box(x + s * 15.5, 9.4, 8, 1.3, 2.3, 1.3, 0xd8d3bf);
    for (const y of [9.2, 11.7]) pen.box(x + s * 15.5, y, 8, 1.6, 0.25, 1.6, iron);
    pen.box(x + s * 4, 5.2, 4.4, 0.12, 3, 0.12, iron);
    pen.box(x + s * 4, foot - 1, end, 0.12, 4, 0.12, iron);
    pen.form([[x + s * 4 - 0.08, 8.2, 4.4], [x + s * 4 + 0.08, 8.2, 4.4], [x + s * 4 + 0.08, foot + 3, end], [x + s * 4 - 0.08, foot + 3, end]], 0, iron, "plan");
  }
}

// The four-story north range, or its estimated rear.
function range(f, pen, w) {
  courses(f, pen, 0, w, [[15.4, 0.6], [32.2, 0.55], [40.8, 0.8, 0.6]]);
  const at = (a) => 86.8 - a;
  for (const a of [51.4, 66.2, 81]) lights(f, pen, at(a), 8, 10.6, 6, 4, { pointed: true, pair: true });
  for (const [a, wide, n] of [[51.6, 8.8, 3], [66.4, 9, 3], [79, 3, 1], [84.6, 2.6, 1]]) lights(f, pen, at(a), 21.8, wide, 6.2, n);
  for (const [a, wide, n] of [[49.4, 2.8, 1], [60.7, 5.8, 2], [75.4, 8.8, 3]]) lights(f, pen, at(a), 33.9, wide, 5, n);
  if (!far(f)) for (const a of [58.9, 73.6]) buttress(f, pen, at(a), 2.6, [[13, 1.6]]);
}

function dormer(f, pen, w) {
  panel(pen, w / 2, 42.6, 0.08, w, 6.4, copper);
  pen.box(w / 2, 49.2, 0.2, w + 0.8, 0.7, 1.4, copper);
  const n = 12, pitch = w / n;
  if (far(f)) return panel(pen, w / 2, 44, 0.12, w - 1, 4, glass);
  for (let i = 0; i < n; i++) {
    if (near(f)) pen.glass(pitch * (i + 0.5), 43.6, 0.14, pitch - 0.45, 4.8);
    else panel(pen, pitch * (i + 0.5), 43.6, 0.14, pitch - 0.45, 4.8, glass);
    if (near(f)) panel(pen, pitch * (i + 0.5), 43.6, 0.2, 0.1, 4.8, 0xd5d8d4);
  }
}

// Chapel windows over a low aisle row, between tall buttresses.
function chapel(f, pen, w, entry = false) {
  courses(f, pen, 0, w, [[15.4, 0.6], [23, 0.5], [39.2, 0.6], [40.8, 0.8, 0.6]]);
  const pitch = 12.6;
  for (let i = 0; i < 3; i++) {
    const x = 5.2 + pitch * i;
    tracery(f, pen, x, 24.4, 9, 13.4, 4);
    lights(f, pen, x, 8, i === 2 && entry ? 7 : 9, 6, i === 2 && entry ? 2 : 4, { pointed: true, pair: i < 2 || !entry });
    if (!far(f)) buttress(f, pen, x + pitch / 2, 2.6, [[17, 2.6], [35, 1.7]]);
  }
  if (!entry) return;
  const x = w - 3.2;
  pen.form(head(x, 4, 5.2, 9.6, 2.4), 0.09, trim);
  pen.form(head(x, 4, 3.6, 8.4, 1.7), 0.16, dark);
}

function rows(f, pen, w, levels, { pitch = 13, top, wide = 7.4, n = 3, foot = true } = {}) {
  courses(f, pen, 0, w, [...(top ? [[top - 0.8, 0.8, 0.6]] : []), ...(levels.length > 1 ? [[levels[1][0] - 2, 0.55]] : [])], { foot });
  const count = Math.max(1, Math.round(w / pitch));
  for (let i = 0; i < count; i++) for (const [y, h, option] of levels) lights(f, pen, (w * (i + 0.5)) / count, y, Math.min(wide, w / count - 3), h, n, option);
}

// Raking stone coping on a gable, with a wall above the roof.
function coping(f, p, a, n0, n1, eave, ridge, top, { finial = false } = {}) {
  for (const [n, m] of [[n0, ridge], [n1, ridge]]) {
    const at = (t, h, d) => { const [x, z] = spot(f, a + d, t); return [x, h, z]; };
    for (const [d, D] of [[-0.7, 0.7]]) p.form([at(n, eave + 1.3, d), at(n, eave + 1.3, D), at(m, top + 1.3, D), at(m, top + 1.3, d)], 0, trim, "plan");
    for (const d of [-0.7, 0.7]) p.form([at(n, eave - 0.4, d), at(m, top - 0.4, d), at(m, top + 1.3, d), at(n, eave + 1.3, d)], 0, granite, Math.abs(at(n, 0, d)[0] - at(m, 0, d)[0]) > 1 ? "wall" : "side");
  }
  if (!finial) return;
  const [x, z] = spot(f, a, ridge);
  p.box(x, top + 1, z, 1.5, 1.4, 1.5, trim);
  p.box(x, top + 2.4, z, 0.5, 2.8, 0.5, trim);
  const [u] = spot(f, a, ridge + 1), wide = Math.abs(u - x) > 0.5;
  p.box(x, top + 3.6, z, wide ? 1.9 : 0.5, 0.5, wide ? 0.5 : 1.9, trim);
}

function roofwork(f, p) {
  const put = ([a, n], h) => { const [x, z] = spot(f, a, n); return [x, h, z]; };
  for (const roof of roofs) if (!roof.ridge)
    p.form(roof.corners.map((q) => put(q, roof.top + 0.12)), 0, /dormer/.test(roof.name) ? copper : flat, "plan");
  else if (!far(f)) {
    const [r, q] = roof.ridge, along = r[0] === q[0] ? [0.35, 0] : [0, 0.35];
    p.form([put([r[0] - along[0], r[1] - along[1]], roof.top + 0.2), put([r[0] + along[0], r[1] + along[1]], roof.top + 0.2), put([q[0] + along[0], q[1] + along[1]], roof.top + 0.2), put([q[0] - along[0], q[1] - along[1]], roof.top + 0.2)], 0, copper, "plan");
  }
  coping(f, p, -42.3, -23.8, 9.6, 41.5, -7, 58.2, { finial: true });
  coping(f, p, 104.6, -23.8, 9.6, 41.5, -7, 58);
  coping(f, p, 156.5, -19, 13.5, 22.4, -3.4, 37.6);
  coping(f, p, -93.6, -25.4, 11, 40.4, -7, 55);
  // Chimneys from the laser survey, with stone caps.
  for (const [a, n, foot, top, w, d] of [[104.4, -5.5, 53, 63.4, 4.4, 11], [-94.2, -7, 50, 61.4, 4, 9.5], [156, -3.3, 33, 42.3, 3.4, 6.4], [-112, 9.5, 48, 59.2, 7, 5]]) {
    const [x, z] = spot(f, a, n), [X, Z] = spot(f, a, n + 1), t = offset(p, x, 0, z, Math.atan2(z - Z, X - x));
    t.box(0, foot, 0, d, top - foot, w, granite);
    t.box(0, top - 0.6, 0, d + 0.6, 0.6, w + 0.6, trim);
  }
}

function parapet(f, pen, w, y) {
  pen.box(w / 2, y - 0.2, -0.45, w, 1.1, 0.9, granite);
  pen.box(w / 2, y + 0.9, -0.45, w + 0.1, 0.3, 1.2, trim);
}

function northWing(f, p) {
  // From the bay window at the north end to the stair block.
  const pen = wall(f, p, [157, 13.5], [105.3, 13.5]), at = (a) => 157 - a;
  courses(f, pen, 0, pen.w, [[4.6, 0.6], [21, 0.7, 0.55]]);
  for (const a of [131.5, 120.5, 110]) {
    lights(f, pen, at(a), 7.2, 7.6, 10.6, 3, { transom: 5.4 });
    lights(f, pen, at(a), -0.9, 7.6, 4, 3);
  }
  // A canted bay of two storeys under the west gable.
  const x = at(147.6), half = 3.6, wide = 6.2, out = 3;
  const plan = (y) => [[x - wide, y, 0], [x - half, y, out], [x + half, y, out], [x + wide, y, 0]];
  const low = plan(-4), high = plan(19.4);
  for (let i = 0; i < 3; i++) pen.form([low[i], low[i + 1], high[i + 1], high[i]], 0, granite);
  pen.stone([[x - half, -4], [x + half, -4], [x + half, 19.4], [x - half, 19.4]], out + 0.03, granite);
  pen.form(plan(19.5), 0, flat, "plan");
  const slant = Math.atan2(out, wide - half), side = Math.hypot(out, wide - half);
  for (const [face, w, n] of [[offset(pen, x - half, 0, out), 2 * half, 3], [offset(pen, x - wide, 0, 0, slant), side, 1], [offset(pen, x + half, 0, out, -slant), side, 1]]) {
    for (const [y, h] of [[4.6, 0.6], [18.2, 0.5], [19.4, 0.7]]) face.box(w / 2, y, 0.1, w + 0.2, h, 0.45, trim);
    lights(f, face, w / 2, 7.2, w - 1.6, 10, n, { transom: 5.2 });
    lights(f, face, w / 2, -0.9, w - 2, 4, n > 1 ? 2 : 1);
  }
  const end = wall(f, p, [157.2, -19], [157.2, 13.5]);
  rows(f, end, end.w, [[-0.9, 4], [7.2, 10.6, { transom: 5.4 }]], { pitch: 14, top: 21.6 });
  if (!far(f)) lights(f, end, end.w / 2, 25, 4.4, 5, 2, { pointed: true });
  const rear = wall(f, p, [105.3, -19], [157, -19]);
  rows(f, rear, rear.w, [[-0.9, 4], [7.2, 10.6, { transom: 5.4 }]], { top: 21.6 });
}

export function drawSwartz(f, p) {
  if (f.row !== 9690) return false;
  if (!f.front) return true;
  const raised = offset(p, 0, lift, 0);
  if (p.screen) raised.screen = offset({ form: p.screen }, 0, lift, 0).form;
  p = raised;
  const w = (from, to) => wall(f, p, from, to);
  tower(f, p);
  steps(f, p);
  roofwork(f, p);
  northWing(f, p);
  // Lawn front, north to south.
  const n = w([86.8, 12.2], [45.4, 12.2]);
  range(f, n, n.w);
  dormer(f, w([86, 9.4], [51, 9.4]), 35);
  const c = w([16, 12.6], [-25.8, 12.6]);
  chapel(f, c, c.w, true);
  const stair = w([105.2, 22.8], [87, 22.8]);
  courses(f, stair, 0, stair.w, [[15.4, 0.6], [37.4, 0.7, 0.55]]);
  parapet(f, stair, stair.w, 38.4);
  for (const y of [20, 30]) lights(f, stair, 12, y, 3, 6, 1);
  panel(stair, 5.4, -2.2, 0.08, 5.6, 9.6, trim);
  panel(stair, 5.4, -2.2, 0.14, 4, 8.4, wood);
  const block = w([-25.8, 22.6], [-43, 22.6]);
  courses(f, block, 0, block.w, [[15.4, 0.6], [40.2, 0.7, 0.55]]);
  parapet(f, block, block.w, 41.4);
  lights(f, block, 8.6, 8, 6.4, 6, 2, { pointed: true });
  lights(f, block, 8.6, 25, 1.6, 6.5, 1);
  for (const [from, to, y] of [[[-25.8, 12.6], [-25.8, 22.6], 41.4], [[-43, 22.6], [-43, 12.6], 41.4], [[87, 22.8], [87, 12.2], 38.4], [[105.2, 13.5], [105.2, 22.8], 38.4]]) {
    const side = w(from, to);
    courses(f, side, 0, side.w, [[15.4, 0.6], [y - 1, 0.7, 0.55]]);
    parapet(f, side, side.w, y);
  }
  // The south wing and the avenue side are estimated from the same work.
  const link = w([-43, 22], [-66.4, 22]);
  rows(f, link, link.w, [[8, 6, { pointed: true }]], { pitch: 12, top: 17 });
  const court = w([-66.5, 81.8], [-66.5, 22]);
  rows(f, court, court.w, [[8, 6, { pointed: true }], [18, 7]], { pitch: 15, top: 29.4 });
  const south = w([-131, 81.8], [-131, -25.5]);
  rows(f, south, south.w, [[8, 6, { pointed: true }], [18, 7], [30, 6]], { pitch: 15.3, top: 38 });
  const gableEnd = w([-131, -25.6], [-93, -25.6]);
  rows(f, gableEnd, gableEnd.w, [[8, 6, { pointed: true }], [18, 7], [30, 6]], { pitch: 13, top: 39.8 });
  if (!far(f)) lights(f, gableEnd, 16.5, 43, 5, 5, 2, { pointed: true });
  const linkBack = w([-93, -22.5], [-43, -22.5]);
  rows(f, linkBack, linkBack.w, [[6, 10, { pointed: true }]], { pitch: 12.5, top: 21.2 });
  const chapelBack = w([-43, -26.5], [16, -26.5]);
  chapel(f, chapelBack, 38);
  const rest = offset(chapelBack, 38, 0, 0);
  rest.stone = () => {};
  rows(f, rest, chapelBack.w - 38, [[8, 6, { pointed: true }], [21.8, 6.2], [33.9, 5]], { pitch: 10.5, top: 41.5, wide: 6.4 });
  const back = w([45.4, -26.4], [105.3, -26.4]);
  rows(f, back, back.w, [[8, 6, { pointed: true }], [21.8, 6.2], [33.9, 5]], { pitch: 12, top: 41.5 });
  dormer(f, w([51, -23.4], [86, -23.4]), 35);
  return true;
}
