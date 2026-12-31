// Langdell Hall, the Harvard Law School Library. The City has no matched model.
// Roof levels follow the 2021 USGS laser survey, and the colonnades, pavilions and
// entrances follow photographs. Geometry keeps the City's single-height block.
import { offset, panel, disk } from "./neighborhood-harvard-joinery.mjs";
import { courtShell } from "./neighborhood-erie-shell.mjs";

const stone = 0xcfc6b5, pale = 0xd9d1c1, shade = 0xb5ac9b, base = 0xa7a194, granite = 0x9d9a92;
const metal = 0x93a69f, dark = 0x6f847f, glass = 0x5a6a70, door = 0x22332f, ink = 0x6b6253, slate = 0x4a4c50, gravel = 0xbdb9ae, iron = 0x6c7b78;

// Survey feet. The long axis runs south, n runs east toward the lawn.
const center = [-1741.8, -13.3], angle = (-74.2 * Math.PI) / 180;
const A = Math.cos(angle), N = Math.sin(angle);
const ring = "[[[-18868,-1011,-18965,-1039,-18982,-980,-19019,-849,-19086,-867,-19109,-787,-19261,-251,-19066,-195,-18914,-156,-18208,45,-18120,70,-18109,35,-17985,70,-18193,801,-18251,784,-18425,1397,-18365,1415,-18402,1544,-18419,1604,-18303,1637,-18398,1972,-18451,2157,-17970,2294,-17951,2299,-17945,2278,-17802,1774,-17710,1800,-17686,1807,-17677,1775,-17633,1620,-17574,1637,-17400,1026,-17465,1008,-17255,269,-17230,276,-17225,257,-17102,-175,-17078,-257,-17107,-265,-16955,-799,-16945,-832,-16897,-1003,-16835,-986,-16825,-1022,-16804,-1096,-16797,-1120,-16789,-1147,-16760,-1250,-16736,-1333,-16662,-1594,-16726,-1612,-16685,-1757,-16676,-1786,-16671,-1804,-16699,-1811,-16786,-1836,-16642,-2342,-16638,-2358,-16653,-2362,-17140,-2501,-17166,-2409,-17187,-2335,-17289,-1978,-17384,-2005,-17400,-2009,-17406,-1990,-17455,-1818,-17502,-1831,-17514,-1835,-17521,-1812,-17688,-1224,-17625,-1206,-17658,-1090,-17828,-492,-17952,-527,-17946,-545,-18034,-570,-18745,-772,-18711,-893,-18887,-944]]]";

export const langdell = {
  9168: {
    id: "266-6", name: "Langdell Hall", tone: stone, kind: "stone", use: "academic", floors: 5,
    bearing: 74.2, frontWidth: 208.6, upper: true, section: true, blank: true, screenFinish: true, minH: 3, minW: 1.5,
    ring, sourceParcels: "[[5982,100]]", sourceDate: null, sourceHeight: 77.3, sourcePeak: null,
    requiresTerrain: true, replacesPilot: true, height: 76.6, keepSummerRoof: true, fittedFallback: shell, roof: gravel,
    exteriorSource: {
      label: "Wikimedia Commons · Tony Webster, 7 December 2014",
      url: "https://commons.wikimedia.org/wiki/File:Harvard_Law_School_-_Langdell_Hall.jpg",
    },
    exteriorNote: "The City map gives one height for the whole block. The stepped roofs here follow a 2021 laser survey. Photographs guide the east front, the southwest entrance and the northwest corner. The southeast and northeast entrances and the middle west wing are estimates.",
  },
};

// Solid parts: south from a to A, east from n to N, then the roof height. The
// colonnades stand in front of these walls, under entablatures drawn below.
export const blocks = [
  { name: "library", at: [-111, 97.6, -43.6, 21], h: 60.6 },
  { name: "north pavilion", at: [-174.6, -160.6, -55.2, 33.2], h: 62 },
  { name: "north pavilion", at: [-160.6, -125, -49.7, 27.7], h: 62 },
  { name: "north pavilion", at: [-125, -111, -55.2, 33.2], h: 62 },
  { name: "south pavilion", at: [97.6, 111.6, -55.7, 33], h: 62 },
  { name: "south pavilion", at: [111.6, 147.1, -50.2, 27.5], h: 62 },
  { name: "south pavilion", at: [147.1, 161.1, -55.7, 33], h: 62 },
  { name: "north entrance", at: [-194, -174.6, -49, 27], h: 62 },
  { name: "south entrance", at: [161.1, 181, -49.4, 26.4], h: 62 },
  { name: "north end", at: [-248.5, -194, -37, 15], h: 47.6 },
  { name: "south end", at: [181, 235.3, -37.7, 14.5], h: 47.6 },
  { name: "link", at: [-35, 23.4, -71.2, -43.6], h: 58 },
  { name: "west wing", at: [-38.8, 25.3, -180.5, -71.2], h: 50, low: -4.6 },
  { name: "west stair", at: [25.3, 37.9, -173.5, -145.1], h: 48, low: -4.6 },
  { name: "west stair", at: [37.9, 45, -173.5, -163.4], h: 27.7, low: -4.6 },
];
// Hipped roofs: foot and its height, then the level top.
export const hips = [
  { name: "library", foot: [-186, 173, -38, 14.5], h: 61, top: [-172, 159, -20, -1.5], H: 69.2 },
  { name: "north end", foot: [-238, -194, -28, 6], h: 48.6, top: [-222, -194, -13, -9], H: 55.2 },
  { name: "south end", foot: [181, 226, -28.5, 5.5], h: 48.6, top: [181, 209, -13.5, -9.5], H: 55.2 },
  { name: "west wing", foot: [-33.5, 20, -174, -72], h: 50.6, top: [-8.5, -5, -148, -98], H: 57.7 },
];
const caps = [[-124, -109, -26, 4, 76.6], [94, 109, -26, 4, 76.6], [-205, -194, -21, 0, 64], [181, 190, -22, -1, 60]];
const rect = ([a, b, n, m]) => [[a, n], [b, n], [b, m], [a, m]];

function shell(b) {
  const s = langdell[9168];
  if (b[4] !== 9168 || b[0] !== s.id || b[2] !== "BLDG" || b[6] || b[1] !== s.sourceHeight ||
    JSON.stringify(b[3]) !== ring || JSON.stringify(b[5]) !== s.sourceParcels) return;
  const axis = { vertices: [...center, 0, center[0] + 100 * A, center[1] + 100 * N, 0], floor: 0 };
  const out = { vertices: [], index: [], floor: 0 };
  const add = (patches) => {
    const piece = courtShell(axis, 0, 0, 1, patches), at = out.vertices.length / 3;
    for (const v of piece.vertices) out.vertices.push(v);
    for (const i of piece.index) out.index.push(at + i);
  };
  for (const { at, h, low = 0 } of blocks) add([[rect(at), () => h, low]]);
  for (const at of caps) add([[rect(at), () => at[4]]]);
  for (const hip of hips) add([...slopes(hip).map((path) => {
    const level = (s, t) => { const k = path.findIndex(([a, n]) => a === s && n === t); return k < 0 ? (hip.h + hip.H) / 2 : k < 2 ? hip.h : hip.H; };
    return [path, level];
  }), [rect(hip.top), () => hip.H]]);
  return out;
}

// Four sloping sides, each with its two foot corners first.
function slopes({ foot, top }) {
  const f = rect(foot), t = rect(top);
  return f.map((p, i) => { const j = (i + 1) % 4; return [p, f[j], t[j], t[i]]; })
    .filter(([p, q, r, s]) => Math.abs((q[0] - p[0]) * (s[1] - p[1]) - (q[1] - p[1]) * (s[0] - p[0])) > 1);
}

function spot(f, a, n) {
  const x = center[0] + a * A - n * N - f.X, y = center[1] + a * N + n * A - f.Y;
  return [x * f.u + y * f.v, x * f.v - y * f.u];
}
// A pen along a wall in plan, left to right from outside.
function wall(f, p, from, to) {
  const [x, z] = spot(f, ...from), [X, Z] = spot(f, ...to), turn = Math.atan2(z - Z, X - x);
  const pen = offset(p, x, 0, z, turn);
  pen.w = Math.hypot(X - x, Z - z);
  pen.letters = (u, y, out, w, h, text) => {
    const k = u / pen.w, nx = -(Z - z) / pen.w, nz = (X - x) / pen.w;
    p.sign(x + (X - x) * k + nx * out, y, z + (Z - z) * k + nz * out, w, h, text, null, ink, turn, 0, 0);
  };
  return pen;
}
const far = (f) => f.dist > (f.mobile ? 260 : 460);
// The nearest mapped street is about 250 ft from the portico, across the lawn.
const near = (f) => f.fine || f.dist < (f.mobile ? 105 : 265);

// Ionic column. z is the middle of the shaft.
function column(f, pen, x, y, Y, z, d = 4.8) {
  if (far(f)) return pen.column(x, y, z, d, Y - y, stone);
  pen.box(x, y, z, d * 1.34, 0.8, d * 1.34, shade);
  pen.column(x, y + 0.8, z, d * 1.3, 0.75, stone);
  pen.column(x, y + 1.55, z, d * 1.14, 0.6, pale);
  pen.column(x, y + 2.15, z, d, Y - y - 4.6, stone);
  pen.column(x, Y - 2.45, z, d * 1.1, 0.55, pale);
  pen.box(x, Y - 1.9, z, d * 1.16, 1.15, d * 0.98, pale);
  pen.box(x, Y - 0.75, z, d * 1.24, 0.75, d * 1.1, stone);
  for (const s of [-1, 1]) {
    const X = x + s * d * 0.6, y0 = Y - 1.95, r = d * 0.235;
    pen.box(X, y0 - r * 0.7, z, r * 1.7, r * 1.55, d * 0.94, shade);
    disk(pen, X, y0, z + d * 0.5, r, pale, near(f) ? 14 : 8);
    if (near(f)) { disk(pen, X, y0, z + d * 0.5 + 0.05, r * 0.62, shade, 10); disk(pen, X, y0, z + d * 0.5 + 0.1, r * 0.3, pale, 8); }
  }
}

// Green metal window wall between columns. Heights are shares of the opening.
const lights = [[0, 0.18], [0.2, 0.275], [0.285, 0.455], [0.515, 0.665], [0.675, 0.855], [0.875, 0.99]];
function glazing(f, pen, x, w, y, Y, z, { from = 0, panes = 3 } = {}) {
  const h = Y - y;
  panel(pen, x, y, z, w, h, far(f) ? glass : metal);
  if (far(f)) {
    for (const t of [0.485, 0.865]) if (t > from) panel(pen, x, y + h * t, z + 0.06, w, 0.9, metal);
    return;
  }
  const pitch = (w - 0.7) / panes;
  for (const [lo, hi] of lights) {
    if (lo < from) continue;
    for (let i = 0; i < panes; i++) {
      const u = x + (i - (panes - 1) / 2) * pitch;
      if (near(f)) pen.glass(u, y + h * lo + 0.2, z + 0.1, pitch - 0.42, h * (hi - lo) - 0.25);
      else panel(pen, u, y + h * lo + 0.2, z + 0.06, pitch - 0.42, h * (hi - lo) - 0.25, glass);
    }
  }
  if (!near(f)) return;
  if (from < 0.4) pen.box(x, y + h * 0.462, z + 0.25, w, h * 0.045, 0.5, dark);
  for (const s of [-1, 1]) pen.box(x + s * pitch / 2, y + h * from, z + 0.16, 0.2, h * (1 - from), 0.3, dark);
}

function entablature(f, pen, from, to, { y = 47.6, top = 60.6, depth = 5.5, ends = true, parapet = true } = {}) {
  const x = (from + to) / 2, w = to - from, u = (top - y) / 13, reach = ends ? 1 : 0;
  const band = (lo, hi, out, c) => pen.box(x, y + lo * u, (out - depth) / 2, w + out * 2 * reach, (hi - lo) * u, depth + out, c);
  band(0, 3, 0.05, stone);
  band(3, 3.4, 0.45, pale);
  band(3.4, 7.6, 0, stone);
  band(7.6, 8.4, 0.7, pale);
  band(8.4, 9.6, 1.6, stone);
  band(9.6, 10.6, 2.3, pale);
  if (parapet) pen.box(x, y + 10.6 * u, -Math.max(depth, 2) / 2 - 0.2, w, 2.4 * u, Math.max(depth, 2) - 0.6, shade);
  if (near(f)) for (const v of [1, 2]) panel(pen, x, y + v * u, 0.08, w, 0.12, shade);
}

function wreath(f, pen, x, y, z, r = 1.55) {
  if (far(f)) return;
  disk(pen, x, y, z, r, shade, 18);
  disk(pen, x, y, z + 0.05, r * 0.62, stone, 16);
  if (!near(f)) return;
  for (let i = 0; i < 12; i++) { const t = (i * Math.PI) / 6; disk(pen, x + Math.cos(t) * r * 0.82, y + Math.sin(t) * r * 0.82, z + 0.1, 0.24, i % 2 ? pale : 0x978d7c, 6); }
}

function plinth(f, pen, from, to, y = 7.4, depth = 5.5) {
  const x = (from + to) / 2, w = to - from;
  pen.box(x, -1.4, -depth / 2 + 0.15, w, y + 1.4, depth + 0.3, base);
  if (!far(f)) pen.box(x, y - 0.8, -depth / 2 + 0.3, w, 0.8, depth + 0.6, shade);
}

// Punched window with a stone sill.
function sash(f, pen, x, y, w, h, z = 0.12, panes = 2) {
  if (far(f)) return panel(pen, x, y, z, w, h, glass);
  panel(pen, x, y, z, w, h, metal);
  const pitch = (w - 0.4) / panes;
  for (let i = 0; i < panes; i++) {
    const u = x + (i - (panes - 1) / 2) * pitch;
    if (near(f)) pen.glass(u, y + 0.25, z + 0.05, pitch - 0.3, h - 0.5);
    else panel(pen, u, y + 0.25, z + 0.05, pitch - 0.3, h - 0.5, glass);
  }
  if (near(f)) panel(pen, x, y + h * 0.68, z + 0.1, w, 0.22, metal);
  pen.box(x, y - 0.6, z + 0.3, w + 1.1, 0.6, 0.8, shade);
}

const BASE = 7.4, HEAD = 47.6;
// Columns at the given places, with glass between them and piers at both ends.
function colonnade(f, pen, from, to, columns, pier = 2.4) {
  plinth(f, pen, from, to);
  const edges = [from + pier, ...columns, to - pier];
  for (let i = 1; i < edges.length; i++) {
    const l = edges[i - 1] + (i > 1 ? 1.5 : 0), r = edges[i] - (i < edges.length - 1 ? 1.5 : 0);
    glazing(f, pen, (l + r) / 2, r - l, BASE, HEAD, -5.4);
  }
  for (const s of [from + pier / 2, to - pier / 2]) {
    pen.box(s, BASE, -2.75, pier, HEAD - BASE, 5.5, stone);
    if (!far(f)) for (const [y, h, e] of [[BASE, 1.6, 0.25], [HEAD - 1.7, 0.35, 0.15], [HEAD - 1.2, 1.2, 0.25]]) pen.box(s, y, -2.75, pier + e, h, 5.5 + e * 2, pale);
  }
  for (const x of columns) column(f, pen, x, BASE, HEAD, -2.55);
}

function steps(f, pen, x, w, top, z, out, { rails = 0, cheeks = 0 } = {}) {
  const n = far(f) ? 3 : Math.round(top / 0.6), run = out / n;
  for (let i = 0; i < n; i++) pen.box(x, -1.4, z + run * (i + 0.5), w, top * (1 - (i + 1) / (n + 0.3)) + 1.4, run, i % 2 ? granite : 0xaaa79f);
  if (cheeks) for (const s of [-1, 1]) {
    pen.box(x + s * (w / 2 + cheeks / 2), -1.4, z + out * 0.42, cheeks, top + 1.4, out * 0.84, base);
    pen.box(x + s * (w / 2 + cheeks / 2), top, z + out * 0.42, cheeks + 0.5, 0.6, out * 0.84 + 0.4, shade);
  }
  if (far(f)) return;
  for (let i = 0; i < rails; i++) {
    const u = rails === 1 ? x : x + (i / (rails - 1) - 0.5) * (w - 1.4), bar = 0.16;
    pen.form([[u, top + 2.9, z], [u, 2.9, z + out], [u, 2.9 + bar, z + out], [u, top + 2.9 + bar, z]], 0, iron, "side");
    pen.form([[u - bar / 2, top + 2.9 + bar, z], [u + bar / 2, top + 2.9 + bar, z], [u + bar / 2, 2.9 + bar, z + out], [u - bar / 2, 2.9 + bar, z + out]], 0, iron, "plan");
    for (const t of [0, 0.33, 0.67, 1]) pen.box(u, top * (1 - t) - 0.3, z + out * t, 0.16, 3.3, 0.16, iron);
  }
}

// Pedimented middle of the east front.
function porch(f, p) {
  const pen = wall(f, p, [21.2, 29.3], [-34.2, 29.3]), { w } = pen, x = w / 2, depth = 8.3;
  plinth(f, pen, 0, 5.7, BASE, depth);
  plinth(f, pen, w - 5.7, w, BASE, depth);
  pen.box(x, -1.4, -depth / 2 - 1.6, w - 11.4, BASE + 1.4, depth - 3.2, granite);
  const columns = [-22, -7.7, 7.7, 22];
  for (const u of columns) {
    pen.box(x + u, 3.4, -2.6, 6.8, BASE - 3.4, 6.8, 0xb9aa9b);
    column(f, pen, x + u, BASE, HEAD, -2.6, 5);
  }
  for (const s of [-1, 1]) {
    pen.box(x + s * 26.5, BASE, -depth / 2, 2.4, HEAD - BASE, depth, stone);
    if (!far(f)) pen.box(x + s * 26.5, HEAD - 1.2, -depth / 2, 2.8, 1.2, depth + 0.4, pale);
    glazing(f, pen, x + s * 15.6, 13.4, BASE, HEAD, -depth + 0.1);
  }
  glazing(f, pen, x, 13.4, BASE, HEAD, -depth + 0.1, { from: 0.28 });
  // Bronze doors, lantern and the glazed panel overhead.
  panel(pen, x, BASE, -depth + 0.18, 13.4, 11.2, metal);
  panel(pen, x, BASE, -depth + 0.24, 8.6, 10.4, dark);
  for (const s of [-1, 1]) {
    panel(pen, x + s * 1.9, BASE + 0.1, -depth + 0.3, 3.5, 9.8, door);
    if (!near(f)) continue;
    panel(pen, x + s * 5.4, BASE + 0.5, -depth + 0.3, 1.7, 9.6, glass);
    for (let i = 0; i < 6; i++) for (const u of [-0.8, 0.8]) panel(pen, x + s * 1.9 + u, BASE + 0.7 + i * 1.5, -depth + 0.35, 1.2, 1.15, 0x31463f);
    pen.box(x + s * 0.4, BASE + 4.2, -depth + 0.45, 0.18, 1, 0.25, 0xb79a5f);
  }
  if (near(f)) { pen.box(x, BASE + 12, -depth + 1.3, 1.1, 1.9, 1.1, 0x2d3432); pen.box(x, BASE + 12.2, -depth + 1.3, 0.8, 1.3, 1.2, 0xe2cf9b); }
  entablature(f, pen, 0, w, { depth, parapet: false });
  if (!far(f)) pen.letters(x, 53, 0.12, 46, 3.4, "NON SUB HOMINE SED SUB DEO ET LEGE");
  for (const s of [-1, 1]) wreath(f, pen, x + s * 25.6, 53.1, 0.12);
  // Pediment and its short roof.
  const y = 58.2, peak = 67.2, e = w / 2 + 2.2, back = -14;
  pen.form([[x - e + 2, y], [x + e - 2, y], [x, peak - 1.4]], -0.3, stone);
  for (const s of [-1, 1]) {
    pen.form([[x + s * e, y], [x, peak - 1.5], [x, peak], [x + s * e, y + 1.1]], 2.2, pale);
    pen.form([[x + s * e, y, 2.2], [x, peak - 1.5, 2.2], [x, peak - 1.5, -0.3], [x + s * e, y, -0.3]], 0, shade, "plan");
    pen.form([[x + s * e, y + 1.1, 2.2], [x, peak, 2.2], [x, peak, back - 6], [x + s * e, y + 1.1, back + 6]], 0, gravel, "plan");
  }
  steps(f, pen, x, w - 11.4, BASE, 0.6, 8.4, { rails: 4, cheeks: 5.7 });
}

// East side of the reading room: five glazed bays and a plain bay of four windows.
function eastWing(f, p, from, to, plainFirst, text) {
  const pen = wall(f, p, [from, 26.5], [to, 26.5]), { w } = pen, plain = 21.4;
  const l = plainFirst ? plain : 0, r = plainFirst ? w : w - plain, pitch = (r - l - 4.8 + 3) / 5;
  colonnade(f, pen, l, r, [1, 2, 3, 4].map((i) => l + 2.4 - 1.5 + pitch * i));
  const x = plainFirst ? plain / 2 : w - plain / 2;
  pen.box(x, -1.4, -2.75, plain, HEAD + 1.4, 5.5, stone);
  pen.box(x, -1.4, -2.7, plain, BASE + 1.4, 5.9, base);
  if (!far(f)) { pen.box(x, BASE, -2.7, plain, 1.7, 5.9, shade); pen.box(x, BASE + 1.7, -2.7, plain, 0.5, 5.7, pale); }
  for (const [y, h] of [[8.4, 6.2], [18.4, 7], [29.4, 6.8], [39.4, 6]]) sash(f, pen, x, y, 4.6, h, 0.3);
  entablature(f, pen, 0, w, { ends: false });
  const mid = (l + r) / 2;
  if (!far(f)) pen.letters(mid, 53, 0.12, text.length > 28 ? 46 : 42, 3.4, text);
  for (const u of [l + 1.8, r - 1.8]) wreath(f, pen, u, 53.1, 0.12);
}

function westWing(f, p, from, to, text) {
  const pen = wall(f, p, [from, -49.1], [to, -49.1]), { w } = pen, pitch = (w - 4.8 + 3) / 6;
  colonnade(f, pen, 0, w, [1, 2, 3, 4, 5].map((i) => 0.9 + pitch * i));
  entablature(f, pen, 0, w, { ends: false });
  if (text && !far(f)) pen.letters(w / 2, 53, 0.12, 54, 3.4, text);
  for (const u of [2, w - 2]) wreath(f, pen, u, 53.1, 0.12);
}

// Corner pavilion: two columns between broad walls, wreaths and a stepped parapet.
function pavilion(f, p, from, to) {
  const pen = wall(f, p, from, to), { w } = pen, x = w / 2, half = 17.75, depth = 5.5;
  pen.box(x, -1.4, -depth / 2 + 0.2, w + 0.6, BASE + 1.4, depth + 0.6, base);
  if (!far(f)) { for (const s of [-1, 1]) pen.box(x + s * (w / 2 + half) / 2, BASE, -2.6, w / 2 - half + 0.4, 1.7, depth + 0.6, shade); }
  const columns = [-6.3, 6.3];
  for (const u of [-12.8, 0, 12.8]) {
    const wide = u ? 9.6 : 9.4, c = x + u * 0.985;
    glazing(f, pen, c, wide, 28.6, HEAD, -5.3, { panes: 2 });
    panel(pen, c, 23.8, -5.3, wide, 4.8, pale);
    if (!far(f)) { panel(pen, c, 25, -5.2, wide - 2.4, 2, shade); pen.box(c, 23.2, -5.1, wide, 0.7, 0.9, shade); }
    sash(f, pen, c, 9.4, wide - 2, 13.6, -5.25, 2);
  }
  for (const u of columns) column(f, pen, x + u, BASE, HEAD, -2.55);
  if (!far(f)) for (const s of [-1, 1]) for (const [y, h, e] of [[HEAD - 1.9, 0.35, 0.2], [HEAD - 1.4, 1.4, 0.35]]) pen.box(x + s * (half + 1.5), y, 0, 3, h, e * 2, pale);
  entablature(f, pen, 0, w, { top: 63.4, y: HEAD, depth });
  for (const u of [-19, -6.3, 6.3, 19]) wreath(f, pen, x + u, 54.3, 0.12, 1.8);
  pen.box(x, 63.4, -2.8, 44, 1, 3, shade);
  pen.box(x, 64.4, -2.8, 22, 1.2, 3, shade);
}

// Entrance in the narrow bay between a pavilion and an end block.
function entrance(f, p, from, to, crest = true) {
  const pen = wall(f, p, from, to), { w } = pen, x = w / 2, y = 7.6;
  pen.box(x, -1.4, 0.1, w, BASE + 1.4, 0.7, base);
  if (!far(f)) for (const s of [-1, 1]) pen.box(x + s * (w / 2 + 6.4) / 2, BASE, 0.1, w / 2 - 6.4, 1.7, 0.7, shade);
  entablature(f, pen, 0, w, { top: 63.4, y: HEAD, depth: 1, ends: false });
  sash(f, pen, x, 40.4, 4.6, 6.2);
  sash(f, pen, x, 32.6, 4.6, 4);
  // Carved surround, bracketed cornice and the crest with its shield.
  panel(pen, x, y, 0.3, 12.2, 18.6, pale);
  panel(pen, x, y, 0.36, 9.8, 17.4, shade);
  panel(pen, x, y, 0.42, 7.4, 16.2, door);
  if (!far(f)) {
    panel(pen, x, y + 9.4, 0.48, 7.4, 1, metal);
    panel(pen, x, y + 10.6, 0.48, 6.6, 4.8, metal);
    for (const s of [-1, 1]) {
      panel(pen, x + s * 1.75, y + 0.2, 0.48, 3.2, 8.8, 0x2c423c);
      pen.box(x + s * 6.3, y + 15.6, 0.7, 1.1, 3.4, 1.4, shade);
      if (near(f)) {
        for (let i = 0; i < 4; i++) for (const u of [-0.75, 0.75]) panel(pen, x + s * 1.75 + u, y + 0.7 + i * 2.1, 0.53, 1.1, 1.7, door);
        for (let i = 0; i < 9; i++) disk(pen, x + s * 5.45, y + 1.4 + i * 1.75, 0.42, 0.28, pale, 6);
      }
    }
    if (near(f)) for (let i = 0; i < 9; i++) for (let j = 0; j < 5; j++) panel(pen, x - 2.8 + i * 0.7, y + 11 + j * 0.85, 0.53, 0.42, 0.55, 0x8b9b94);
  }
  pen.box(x, 26.2, 0.7, 13.4, 1.1, 1.4, stone);
  pen.box(x, 27.3, 1.1, 14.8, 0.9, 2.2, pale);
  if (crest) {
    pen.form([[x - 6.6, 28.2], [x + 6.6, 28.2], [x + 5, 29.6], [x + 2.2, 30], [x + 1.9, 32.6], [x - 1.9, 32.6], [x - 2.2, 30], [x - 5, 29.6]], 0.9, stone);
    if (near(f)) {
      pen.form([[x - 1.3, 32], [x + 1.3, 32], [x + 1.2, 30], [x, 28.8], [x - 1.2, 30]], 1, shade);
      for (const s of [-1, 1]) { disk(pen, x + s * 5.9, 29.3, 1, 0.7, pale, 12); disk(pen, x + s * 5.9, 29.3, 1.05, 0.35, shade, 8); }
    }
  }
  steps(f, pen, x, 12.6, y, 3, 12.5, { rails: 3, cheeks: 3.2 });
  pen.box(x, -1.4, 1.5, 19, y + 1.4, 3, base);
}

// Low end block: three bays of tall windows between pilasters.
function endBlock(f, p, from, to, windows = true) {
  const pen = wall(f, p, from, to), { w } = pen;
  pen.box(w / 2, -1.4, 0.1, w, BASE + 1.4, 0.7, base);
  if (!far(f)) { pen.box(w / 2, BASE, 0.1, w, 1.4, 0.5, shade); }
  entablature(f, pen, 0, w, { y: 36.6, top: 47.6, depth: 1, ends: false });
  if (!windows) return;
  const middle = w / 2;
  for (const u of [-11.4, 0, 11.4]) {
    sash(f, pen, middle + u, 11.4, 6.2, 12.4, 0.12, 2);
    sash(f, pen, middle + u, 27.6, 6.2, 7.4, 0.12, 2);
    if (!far(f)) pen.box(middle + u, 24.8, 0.25, 7.2, 0.6, 0.5, shade);
  }
  if (!far(f)) for (const u of [-17.1, -5.7, 5.7, 17.1]) {
    pen.box(middle + u, BASE + 1.4, 0.2, 2.2, 27.8, 0.4, stone);
    pen.box(middle + u, 35.4, 0.3, 2.7, 0.8, 0.6, pale);
  }
}

// The west wing has no open photograph. Plain bays repeat the stone trim.
function plain(f, p, from, to, top = 50, low = -4.6) {
  const pen = wall(f, p, from, to), { w } = pen, n = Math.max(1, Math.round((w - 5) / 12.5)), pitch = (w - 5) / n;
  pen.box(w / 2, low, 0.1, w, 5.4 - low, 0.6, base);
  for (const [y, h, d, c] of [[22.6, 0.7, 0.5, pale], [top - 6.2, 0.6, 0.5, pale], [top - 2.6, 1, 1.4, stone], [top - 1.6, 0.9, 2, pale]]) pen.box(w / 2, y, d / 2 - 0.1, w, h, d, c);
  for (let i = 0; i < n; i++) for (const [y, h] of [[8.4, 9.6], [25.4, 6.6], [35, 6.4]]) sash(f, pen, 2.5 + pitch * (i + 0.5), y, 5.4, h);
}

function roofs(f, p) {
  const put = ([a, n], y) => { const [x, z] = spot(f, a, n); return [x, y, z]; };
  for (const hip of hips) for (const path of slopes(hip)) {
    const lift = 0.12;
    p.form(path.map((q, i) => put(q, (i < 2 ? hip.h : hip.H) + lift)), 0, slate, "plan");
  }
  for (const hip of hips) if (hip.name !== "library") p.form(rect(hip.top).map((q) => put(q, hip.H + 0.12)), 0, slate, "plan");
}

export function drawLangdell(f, p) {
  if (f.row !== 9168) return false;
  if (!f.front) return true;
  // East front, south to north.
  endBlock(f, p, [235.3, 14.5], [181, 14.5]);
  entrance(f, p, [181, 26.4], [161.1, 26.4]);
  pavilion(f, p, [161.1, 33], [97.6, 33]);
  eastWing(f, p, 97.6, 21.2, true, "LANGDELL HALL HARVARD LAW SCHOOL");
  porch(f, p);
  eastWing(f, p, -34.2, -111, false, "GRAY   AMES   THAYER   SMITH");
  pavilion(f, p, [-111, 33.2], [-174.6, 33.2]);
  entrance(f, p, [-174.6, 27], [-194, 27]);
  endBlock(f, p, [-194, 15], [-248.5, 15]);
  // Ends, seen blank at the north.
  endBlock(f, p, [-248.5, 15], [-248.5, -37], false);
  endBlock(f, p, [235.3, -37.7], [235.3, 14.5], false);
  // West side, north to south.
  endBlock(f, p, [-248.5, -37], [-194, -37]);
  entrance(f, p, [-194, -49], [-174.6, -49]);
  pavilion(f, p, [-174.6, -55.2], [-111, -55.2]);
  westWing(f, p, -111, -35, "");
  westWing(f, p, 23.4, 97.6, "LANGDELL HALL HARVARD LAW SCHOOL");
  pavilion(f, p, [97.6, -55.7], [161.1, -55.7]);
  entrance(f, p, [161.1, -49.4], [181, -49.4]);
  endBlock(f, p, [181, -37.7], [235.3, -37.7]);
  plain(f, p, [-38.8, -71.2], [-38.8, -180.5]);
  plain(f, p, [-38.8, -180.5], [25.3, -180.5]);
  plain(f, p, [25.3, -145.1], [25.3, -71.2]);
  roofs(f, p);
  return true;
}
