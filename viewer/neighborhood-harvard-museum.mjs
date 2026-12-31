// Harvard's University Museum: Natural History, Comparative Zoology and the
// Peabody share one footprint between Oxford Street and Divinity Avenue.
// The City has no matched model. Its hipped roofs and central gable follow the
// 2021 USGS laser survey. Geometry keeps the City's single-height block.
import { offset, panel, stroke, arched, archTrim } from "./neighborhood-harvard-joinery.mjs";
import { courtShell } from "./neighborhood-erie-shell.mjs";

const brick = 0x9d5444, umber = 0x7c4536, stone = 0x8a5a4b, shade = 0x6d463c, cream = 0xd8d0bf, glass = 0x46525b;
const slate = 0x3c3a3e, ridgeLine = 0x59565b, copper = 0x7ea397, seam = 0x678b80, gutter = 0x4d4745, iron = 0x24282a, granite = 0x9b9890, door = 0x1f4a40;

// Survey feet. The long axis runs south along Oxford Street, n runs east.
const center = [-868, 197], angle = (-74 * Math.PI) / 180;
const A = Math.cos(angle), N = Math.sin(angle);
const ring = "[[[-8725,3890,-8660,3905,-8591,3926,-8585,3906,-8348,3971,-8305,3983,-8260,3996,-8239,4002,-8215,4008,-8186,4017,-8141,4030,-8000,4070,-7807,4124,-7790,4128,-7784,4108,-7774,4061,-7687,3749,-7672,3706,-7647,3615,-7603,3466,-7620,3463,-7629,3460,-7643,3456,-8000,3349,-8385,3234,-8402,3229,-8380,3155,-8340,3022,-8513,2970,-8535,2963,-8613,2940,-8789,2887,-8865,3142,-8878,3138,-8905,3130,-8926,3124,-9252,3026,-9298,3012,-9511,2949,-9538,2940,-9567,2932,-9605,2921,-9580,2827,-9574,2808,-9571,2801,-9548,2714,-9539,2677,-9493,2506,-9439,2301,-9383,2103,-9339,2116,-9262,2139,-9255,2114,-9250,2096,-9236,2047,-9234,2040,-9222,1995,-9219,1983,-9214,1966,-9209,1950,-9204,1933,-9202,1922,-9178,1835,-9175,1829,-9168,1808,-9163,1793,-9158,1775,-9159,1768,-9145,1730,-9116,1625,-9241,1588,-9218,1508,-9208,1473,-9084,1023,-9078,1000,-9075,990,-9046,888,-9041,883,-9036,878,-9028,848,-9025,835,-9040,830,-9023,775,-9013,778,-8889,814,-8841,828,-8493,934,-8345,978,-8335,981,-8371,1071,-8414,1181,-8252,1227,-8244,1228,-8166,1250,-8156,1253,-7998,1299,-7930,1082,-7735,1141,-7505,1210,-7463,1222,-7503,1322,-7340,1367,-7251,1392,-7223,1400,-7046,1448,-7041,1434,-6980,1224,-6958,1151,-6945,1155,-6925,1091,-6900,1007,-6883,946,-6865,888,-6888,881,-6805,583,-6951,539,-7153,482,-7247,455,-7265,450,-7275,485,-7303,575,-7329,567,-7357,558,-7423,539,-7492,518,-7673,464,-7866,406,-8000,366,-8324,269,-8691,163,-8826,125,-8833,123,-8814,69,-8800,30,-8798,22,-8843,10,-9063,-49,-9090,-56,-9134,-68,-9384,-134,-9564,-182,-9574,-144,-9662,168,-9667,188,-9699,302,-9800,663,-9802,672,-9776,679,-9704,699,-9735,808,-9745,846,-9904,1415,-9943,1403,-9987,1551,-10029,1690,-10046,1748,-10063,1806,-10066,1814,-10088,1893,-10080,1893,-10084,1905,-10068,1910,-10042,1918,-10203,2497,-10276,2475,-10284,2498,-10304,2567,-10311,2592,-10316,2607,-10332,2602,-10338,2623,-10414,2893,-10572,3452,-10057,3607,-9832,3675,-9814,3679,-9811,3668,-9804,3646,-9782,3573,-9436,3676,-9415,3682,-9384,3691,-9278,3722,-9080,3781,-8986,3809,-8916,3830,-8899,3835,-8884,3839,-8827,3856]]]";

export const museum = {
  16929: {
    id: "241-17", name: "Harvard Museum of Natural History and Peabody Museum", tone: brick, kind: "brick", use: "civic", floors: 5,
    bearing: 254, frontWidth: 52.8, upper: true, section: true, blank: true, screenFinish: true, minH: 3, minW: 1.5,
    ring, sourceParcels: "[[9496,100]]", sourceDate: null, sourceHeight: 86.5, sourcePeak: null,
    requiresTerrain: true, replacesPilot: true, height: 82.9, keepSummerRoof: true, fittedFallback: shell, roof: slate,
    exteriorSource: {
      label: "Wikimedia Commons · ajay_suresh, 7 November 2025",
      url: "https://commons.wikimedia.org/wiki/File:Harvard_Museum_of_Natural_History_(54940853196).jpg",
    },
    exteriorNote: "The City map gives one height for the whole block. The hipped roofs and central gable here follow a 2021 laser survey. Photographs guide the Oxford Street front and the Peabody’s courtyard entrance. Other walls repeat the same brick bays as an estimate.",
  },
};

// Each roof is four corners in plan order and a ridge. Corners one and two
// share an end with the first ridge point, three and four with the second.
export const roofs = [
  { name: "north block", eave: 62.6, top: 81.5, corners: [[-195.3, -141.2], [-195.3, -61.9], [-105, -61.9], [-105, -141.2]], ridge: [[-156, -102], [-144, -102]] },
  { name: "south block", eave: 62.6, top: 80.8, corners: [[94, -144], [94, -64.6], [183.4, -65], [183.4, -144.4]], ridge: [[133.5, -104.3], [144.5, -104.3]], copper: true },
  { name: "north range", eave: 61.9, top: 72.4, corners: [[-131, -132.2], [-131, -63.3], [-18, -63.8], [-18, -132.4]], ridge: [[-131, -98], [-18, -98]] },
  { name: "south range", eave: 61.9, top: 72.4, corners: [[6, -133], [6, -64.4], [120, -65], [120, -133.6]], ridge: [[6, -98.5], [120, -98.5]], copper: true },
  { name: "center", eave: 62, top: 82.9, corners: [[20.7, -137.3], [-32.3, -137.3], [-32.3, -51.4], [20.7, -51.4]], ridge: [[-5.8, -137.3], [-5.8, -51.4]] },
  { name: "north wing", eave: 61.7, top: 72.4, corners: [[-116.9, -88], [-184.8, -88], [-183, 144.7], [-114.2, 144.7]], ridge: [[-150, -88], [-149, 113]] },
  { name: "north cross wing", eave: 61.9, top: 72, corners: [[-149.6, 14.7], [-149.6, 61.6], [-91.6, 61.6], [-91.6, 14.7]], ridge: [[-149.6, 38.2], [-91.6, 38.2]] },
  { name: "south wing", eave: 62.4, top: 72.6, corners: [[173.3, -89], [105.2, -89], [105.5, 119], [172.1, 119]], ridge: [[140, -89], [140, 119]], copper: true },
  { name: "courtyard wing", eave: 62.4, top: 71.9, corners: [[83.3, 4.6], [83.3, 47.3], [140, 47.6], [140, 5.4]], ridge: [[103.5, 26], [140, 26]], copper: true },
  { name: "Peabody block", eave: 62.8, top: 72.5, corners: [[95, 95.6], [95, 143], [185.1, 143], [185.1, 95.6]], ridge: [[119, 119.4], [161, 119.4]], copper: true },
];

function facets({ corners: [a, b, c, d], ridge: [p, q] }) {
  const same = (s, t, e) => Math.abs((t[0] - s[0]) * (e[1] - s[1]) - (t[1] - s[1]) * (e[0] - s[0])) < 1;
  const out = [[b, c, q, p], [d, a, p, q]];
  if (!same(a, b, p)) out.push([a, b, p]);
  if (!same(c, d, q)) out.push([c, d, q]);
  return out;
}

function shell(b) {
  const s = museum[16929];
  if (b[4] !== 16929 || b[0] !== s.id || b[2] !== "BLDG" || b[6] || b[1] !== s.sourceHeight ||
    JSON.stringify(b[3]) !== ring || JSON.stringify(b[5]) !== s.sourceParcels) return;
  const axis = { vertices: [...center, 0, center[0] + 100 * A, center[1] + 100 * N, 0], floor: 0 };
  const out = { vertices: [], index: [], floor: 0 };
  for (const roof of roofs) {
    const level = (q) => (roof.ridge.includes(q) ? roof.top : roof.eave);
    const area = (path) => path.reduce((sum, [s, t], i) => { const [S, T] = path[(i + 1) % path.length]; return sum + s * T - S * t; }, 0);
    const patches = facets(roof).map((path) => {
      // The shell fans each facet from its middle, at the corners' mean height.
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
  pen.brick = offset({ form: p.screen ?? p.form }, x, 0, z, turn).form;
  pen.w = Math.hypot(X - x, Z - z);
  return pen;
}
const far = (f) => f.dist > (f.mobile ? 260 : 460);
const near = (f) => f.fine;

// Sash window under a flat or shallow arched head.
function sash(f, pen, x, y, w, h, arch = 0, trim = cream) {
  if (far(f)) return panel(pen, x, y, 0.12, w, h, glass);
  const head = (r, lift, z, c) => {
    const e = w / 2 + r, top = y + h + lift;
    pen.form(arch ? [[x - e, y - r], [x + e, y - r], [x + e, top - arch], [x + e * 0.5, top - arch * 0.25], [x, top], [x - e * 0.5, top - arch * 0.25], [x - e, top - arch]]
      : [[x - e, y - r], [x + e, y - r], [x + e, top], [x - e, top]], z, c);
  };
  head(0.22, 0.22, 0.1, trim);
  if (!near(f)) return head(0, 0, 0.15, glass);
  pen.glass(x, y, 0.15, w, h - arch * 0.45);
  panel(pen, x, y + h * 0.5 - 0.09, 0.19, w, 0.2, trim);
  if (!f.mobile) panel(pen, x, y, 0.18, 0.1, h, trim);
}

function round(f, pen, x, y, w, h) {
  const r = w / 2;
  if (far(f)) return panel(pen, x, y, 0.12, w, h - r * 0.4, glass);
  const path = (e) => {
    const out = [[x + r + e, y - e]], top = y + h - r;
    for (let i = 0; i <= 6; i++) out.push([x + (r + e) * Math.cos((Math.PI * i) / 6), top + (r + e) * Math.sin((Math.PI * i) / 6)]);
    out.push([x - r - e, y - e]);
    return out;
  };
  if (near(f)) pen.form(path(0.55), 0.07, umber);
  pen.form(path(0.18), 0.1, 0x3f3a3a);
  pen.form(path(0), 0.15, glass);
  if (near(f)) panel(pen, x, y + h * 0.45, 0.19, w, 0.17, 0x3f3a3a);
}

// Main floors, from the head and sill lines in the 2025 front view.
const rows = [[3, 4.2, 0], [12, 6.7, 0.4], [22.4, 6.2, 0.45], [32, 7.2, 0.45], [42.8, 5.8, 0.4]];
const attic = [53, 5.4];

function belts(f, pen, from, to, top) {
  const x = (from + to) / 2, w = to - from;
  for (const [y, h, d, c] of [[0, 1.4, 0.45, stone], [9.3, 0.8, 0.5, stone], [20.4, 0.7, 0.4, stone], [51, 0.55, 0.45, stone], [51.55, 0.45, 0.85, gutter], [top - 1.15, 0.6, 0.5, umber], [top - 0.6, 0.6, 1.2, gutter]])
    pen.box(x, y, d / 2 - 0.05, w, h, d, c);
  if (!near(f)) return;
  for (const [y, c] of [[31.3, umber], [42.1, umber], [52.6, umber], [49.8, umber]]) panel(pen, x, y, 0.09, w, 0.32, c);
}

// The repeating three-window bay with four small arches above.
function bays(f, pen, from = 0, to = pen.w, { top = 62, skip = [], low = true } = {}) {
  const w = to - from, n = Math.max(1, Math.round(w / 18.4)), pitch = w / n;
  const three = pitch > 14 ? [-1, 0, 1] : [-0.5, 0.5], four = pitch > 14 ? [-1.5, -0.5, 0.5, 1.5] : [-1, 0, 1];
  belts(f, pen, from, to, top);
  for (let i = 0; i < n; i++) {
    const x = from + pitch * (i + 0.5);
    if (skip.includes(i)) continue;
    rows.forEach(([y, h, arch], r) => {
      if ((r === 0 && !low) || (far(f) && r === 0)) return;
      for (const u of three) sash(f, pen, x + u * 5.1, y, 3.2, h, arch, r ? cream : 0x54504c);
    });
    if (!far(f)) for (const u of four) round(f, pen, x + u * 3.5, attic[0], 2.35, attic[1]);
  }
  if (far(f)) return;
  for (let i = 0; i <= n; i++) {
    const x = Math.min(to - 0.95, Math.max(from + 0.95, from + pitch * i));
    pier(pen, x, 1.9, 10.1, 51, 0.4);
    if (near(f)) pen.box(x, 49.9, 0.3, 2.2, 0.55, 0.62, umber);
  }
}

// Brick pier with the wall's own texture.
function pier(pen, x, w, y, Y, d) {
  const l = x - w / 2, r = x + w / 2;
  pen.brick([[l, y], [r, y], [r, Y], [l, Y]], d, brick);
  pen.brick([[l, y, 0], [l, y, d], [l, Y, d], [l, Y, 0]], 0, brick, "side");
  pen.brick([[r, y, d], [r, y, 0], [r, Y, 0], [r, Y, d]], 0, brick, "side");
}

function steps(f, pen, x, w, top, out, color = granite, landing = 3) {
  const n = far(f) ? 2 : Math.max(2, Math.round(top / 0.6)), run = (out - landing) / n;
  pen.box(x, -1.2, landing / 2, w, top + 1.2, landing, color);
  for (let i = 0; i < n; i++) {
    const y = top * (1 - (i + 1) / (n + 0.2));
    pen.box(x, -1.2, landing + run * (i + 0.5), w, y + 1.2, run, i % 2 ? shadeOf(color) : color);
  }
}
const shadeOf = (c) => ((c >> 16) * 0.9 << 16) | (((c >> 8) & 255) * 0.9 << 8) | ((c & 255) * 0.9);

function lettering(f, p, a, n, y, w, h, text, turnPen, fg, bg = null) {
  const [x, z] = spot(f, a, n);
  p.sign(x, y, z, w, h, text, bg, fg, turnPen, 0, 0);
}

// Central pavilion on Oxford Street.
function pavilion(f, p) {
  const left = [-32.3, -137.3], right = [20.7, -137.3], pen = wall(f, p, left, right), x = 26.5, { w } = pen;
  const [px, pz] = spot(f, ...left), [qx, qz] = spot(f, ...right), turn = Math.atan2(pz - qz, qx - px);
  for (const [y, h, d, c] of [[0, 1.6, 0.5, stone], [9.3, 0.8, 0.5, stone], [20.4, 0.7, 0.45, stone], [51.4, 1, 0.7, stone], [52.4, 1.5, 1.1, stone], [53.9, 0.6, 1.9, gutter]]) pen.box(w / 2, y, d / 2 - 0.05, w + d, h, d, c);
  for (const s of [-1, 1]) {
    for (const u of [s * 13.2, s * 24.6]) {
      pier(pen, x + u, 3.1, 10.1, 51.4, 0.5);
      if (near(f)) pen.box(x + u, 50.1, 0.35, 3.5, 0.75, 0.75, umber);
    }
    for (const u of [15.9, 21.6]) {
      for (const [y, h, a] of [[3, 4.2, 0], [12, 6.7, 0.4], [22.4, 6.2, 0.45], [32.6, 7.6, 0.45], [43.8, 5.8, 0]]) sash(f, pen, x + s * (u + 0.1), y, 3.2, h, a);
    }
    for (const u of [12.9, 17.2, 21.5]) round(f, pen, x + s * u, 55.7, 2.4, 5.5);
    if (near(f)) panel(pen, x + s * 17.2, 55, 0.12, 13, 0.45, stone);
  }
  for (const u of [-5.3, 0, 5.3]) for (const [y, h] of [[27.6, 6.3], [38, 7.4]]) sash(f, pen, x + u, y, 3.2, h, 0.45);
  // Great half-round window in the gable, inside a rock-faced arch.
  const r = 6.6, spring = 62.6;
  archTrim(pen, x, spring - 0.6, 0.2, r + 1.1, r + 1.1, 1.8, shade);
  arched(pen, x, spring, 0.22, r, r, 55.1, cream);
  if (far(f)) arched(pen, x, spring, 0.27, r - 0.6, r - 0.6, 55.8, glass);
  else {
    for (const u of [-4.65, -1.55, 1.55, 4.65]) panel(pen, x + u, 55.7, 0.27, 2.55, 5.9, glass);
    arched(pen, x, spring + 0.5, 0.27, r - 0.55, r - 0.95, spring + 0.5, glass);
    for (const u of [-3.1, -1, 1, 3.1]) panel(pen, x + u, spring + 0.4, 0.31, 0.32, Math.sqrt(36 - u * u) - 0.8, cream);
    for (const y of [2.2, 4.1]) panel(pen, x, spring + y, 0.31, 2 * Math.sqrt(36 - y * y) - 0.6, 0.26, cream);
    if (near(f)) for (let i = 0; i < 13; i++) {
      const t = (Math.PI * (i + 0.5)) / 13, a = r + 1.05, b = r + 3;
      stroke(pen, x + a * Math.cos(t), spring - 0.6 + a * Math.sin(t), x + b * Math.cos(t), spring - 0.6 + b * Math.sin(t), 0.26, i % 2 ? 1.25 : 1.5, i % 2 ? stone : shade);
    }
  }
  // Raking cornice.
  for (const s of [-1, 1]) {
    const a = [x + s * 27.6, 61.2], b = [x, 82.9];
    pen.form([[a[0], a[1] - 1.1], [b[0], b[1] - 1.5], [b[0], b[1] + 0.3], [a[0], a[1] + 0.3]], 1, gutter);
    pen.form([[a[0], a[1] - 1.1, 0], [b[0], b[1] - 1.5, 0], [b[0], b[1] - 1.5, 1], [a[0], a[1] - 1.1, 1]], 0, stone, "plan");
    pen.box(x + s * 25.6, 60.7, 0.55, 3.4, 1.1, 1.2, stone);
  }
  if (!far(f)) lettering(f, p, -5.8, -138.45, 52.45, 13, 1.4, "· AGASSIZ HALL ·", turn, 0x3d241e);
  porch(f, p, pen, x, turn);
}

function porch(f, p, pen, x, turn) {
  const out = 8.4, w = 20.6;
  pen.box(x, -1, out / 2, w, 1.9, out, stone);
  for (const s of [-1, 1]) {
    for (const u of [8.9, 6]) {
      pen.box(x + s * u, 0.9, out - 1.3, 2.3, 1.3, 2.3, stone);
      pen.column(x + s * u, 2.2, out - 1.3, 1.85, 13.2, stone);
      pen.box(x + s * u, 15.4, out - 1.3, 2.35, 0.8, 2.35, shade);
    }
    pen.box(x + s * 8.9, 0.9, 1, 2.2, 15.3, 2, stone);
  }
  pen.box(x, 16.2, out / 2, w, 2.9, out, stone);
  pen.box(x, 19.1, out / 2, w + 1.6, 0.7, out + 0.9, shade);
  lettering(f, p, -5.8, -137.3 - out - 0.08, 16.8, 15.5, 1.75, "UNIVERSITY MUSEUM", turn, 0x2e2422);
  // Turned balustrade on the porch roof.
  const rail = (q, length) => {
    q.box(0, 19.8, 0, length, 0.5, 0.9, stone);
    q.box(0, 22.5, 0, length, 0.45, 0.9, stone);
    if (far(f)) return;
    const n = Math.round(length / (near(f) ? 0.85 : 1.7));
    for (let i = 0; i < n; i++) q.box(-length / 2 + (length * (i + 0.5)) / n, 20.3, 0, 0.42, 2.2, 0.42, stone);
  };
  rail(offset(pen, x, 0, out - 0.6), w);
  for (const s of [-1, 1]) {
    rail(offset(pen, x + s * (w / 2 - 0.45), 0, out / 2, Math.PI / 2), out - 1);
    pen.box(x + s * (w / 2 - 0.7), 19.8, out - 0.6, 1.8, 3.5, 1.4, stone);
  }
  // Recessed doors under the museum's dark name board.
  panel(pen, x, 0.9, 0.12, 9.4, 15.2, 0x211f20);
  panel(pen, x, 12, 0.2, 7.6, 3.6, 0x6e5a34);
  pen.box(x, 8.2, 0.5, 8.6, 3.5, 0.5, 0x1d2023);
  if (!far(f)) {
    lettering(f, p, -5.8, -138.13, 9.75, 7.4, 1.35, "HARVARD MUSEUM OF", turn, 0xe9e6dc);
    lettering(f, p, -5.8, -138.13, 8.5, 7.4, 1.35, "NATURAL HISTORY", turn, 0xe9e6dc);
    for (const s of [-1, 1]) {
      panel(pen, x + s * 1.75, 0.95, 0.2, 3.2, 7.1, 0x7a2a24);
      panel(pen, x + s * 1.75, 3.2, 0.24, 1.9, 4.2, 0x4a4f52);
    }
    pen.box(x, 12.6, 4, 1.2, 1.6, 1.2, 0xc99a45);
  }
}

// The Peabody's entrance composition, seen in the courtyard.
function peabody(f, p, from, to, mid, title) {
  const pen = wall(f, p, from, to), { w } = pen, x = mid;
  const [px, pz] = spot(f, ...from), [qx, qz] = spot(f, ...to), turn = Math.atan2(pz - qz, qx - px);
  const half = 21.4, l = x - half, r = x + half;
  if (l > 6) { bays(f, pen, 0, l, { top: 62.6 }); bays(f, pen, r, w, { top: 62.6 }); }
  const lo = Math.max(0, l), hi = Math.min(w, r), c = (lo + hi) / 2, span = hi - lo;
  for (const [y, h, d, color] of [[0, 1.2, 0.4, stone], [6.6, 0.7, 0.5, stone], [26.6, 0.6, 0.6, stone], [29.4, 0.7, 0.7, stone], [49.5, 0.6, 0.7, stone], [50.1, 0.9, 1.3, stone], [51, 0.5, 1.9, copper], [61.4, 0.6, 0.5, umber], [62, 0.6, 1.1, gutter]]) pen.box(c, y, d / 2 - 0.05, span, h, d, color);
  for (const s of [-1, 1]) {
    for (const [u, k] of [[8.4, 3.2], [19.6, 2.6]]) {
      pier(pen, x + s * u, k, 7.3, 49.5, 0.6);
      if (near(f)) for (const y of [25.6, 47.8]) pen.box(x + s * u, y, 0.4, k + 0.5, 0.8, 0.9, umber);
    }
    sash(f, pen, x + s * 14, 8.2, 3.5, 6.6);
    sash(f, pen, x + s * 14, 17.6, 3.5, 6.7, 0.45);
    sash(f, pen, x + s * 14, 31, 3.5, 6.6);
    sash(f, pen, x + s * 14, 40.6, 3.5, 6.2);
    sash(f, pen, x + s * 4.55, 33, 2.4, 11.6);
    round(f, pen, x + s * 14, 53, 2.5, 5.4);
    sash(f, pen, x + s * 4.3, 53, 2.3, 4.9);
    if (!far(f)) {
      for (const [y, h] of [[14.8, 1], [37.6, 1], [46.8, 0.7]]) panel(pen, x + s * 14, y, 0.13, 4.7, h, stone);
      // Iron lanterns beside the doors.
      pen.box(x + s * 6.3, 10.4, 0.7, 0.9, 1.5, 0.9, 0xb9ad8d);
      pen.box(x + s * 6.3, 11.9, 0.7, 1.15, 0.45, 1.15, iron);
      pen.box(x + s * 6.3, 9.6, 0.4, 0.4, 0.8, 0.8, iron);
    }
  }
  sash(f, pen, x, 33, 3.3, 11.6);
  round(f, pen, x, 53, 3, 7.4);
  panel(pen, x, 45, 0.13, 12.6, 1, stone);
  // Name panel over the round arch.
  panel(pen, x, 21.9, 0.12, 13.4, 4.2, stone);
  if (!far(f) && title) {
    const t = x / w, a = from[0] + (to[0] - from[0]) * t, n = from[1] + (to[1] - from[1]) * t, along = Math.hypot(to[0] - from[0], to[1] - from[1]);
    const out = [(to[1] - from[1]) / along * 0.2, -(to[0] - from[0]) / along * 0.2];
    lettering(f, p, a + out[0], n + out[1], 23, 11, 1.9, "PEABODY MUSEUM", turn, 0x2f1b17);
  }
  archTrim(pen, x, 14.6, 0.12, 4.4, 4.4, 2.1, umber);
  arched(pen, x, 14.6, 0.14, 3.75, 3.75, 13.2, cream);
  arched(pen, x, 14.7, 0.19, 3.45, 3.45, 13.5, glass);
  pen.form([[x - 0.6, 18.9], [x + 0.6, 18.9], [x + 0.95, 21.9], [x - 0.95, 21.9]], 0.3, stone);
  for (const s of [-1, 1]) if (!far(f)) { panel(pen, x + s * 1.35, 13.5, 0.24, 0.24, 4.3, cream); pen.box(x + s * 5.3, 14, 0.25, 2, 0.75, 0.55, stone); }
  panel(pen, x, 2.6, 0.12, 8.2, 9.6, stone);
  panel(pen, x, 2.6, 0.18, 7.2, 8.4, door);
  if (near(f)) {
    panel(pen, x, 2.6, 0.22, 0.14, 8.4, 0x123029);
    for (const s of [-1, 1]) { panel(pen, x + s * 1.8, 3.4, 0.22, 2.6, 6.8, 0x29594d); pen.box(x + s * 0.4, 6.4, 0.3, 0.16, 0.9, 0.18, 0xc9b26b); }
  }
  steps(f, pen, x, 8.8, 2.6, 6.4);
  for (const s of [-1, 1]) pen.box(x + s * 5.1, -1, 2.6, 1.5, 3.5, 5.2, granite);
  // Small pediment against the hipped roof.
  const g = 10, y = 62, peak = 66.6;
  pen.brick([[x - g, y], [x + g, y], [x, peak]], 0.5, brick);
  for (const s of [-1, 1]) {
    pen.form([[x + s * (g + 0.9), y], [x, peak], [x, peak + 0.7], [x + s * (g + 0.9), y + 0.65]], 1.1, gutter);
    pen.form([[x + s * (g + 0.9), y + 0.65, 1.1], [x, peak + 0.7, 1.1], [x, peak + 0.7, -11], [x + s * (g + 0.9), y + 0.65, -1]], 0, copper, "plan");
  }
}

// Flight up to the raised door beside the north block, seen in a 2005 view.
function northStair(f, p) {
  const pen = wall(f, p, [-105, -132.2], [-32.3, -132.3]), x = 6, top = 11.4;
  pen.box(x, -1, 3.6, 11, top + 1, 7.2, stone);
  panel(pen, x, top, 0.2, 4.6, 7.6, 0x2c2523);
  if (!far(f)) archTrim(pen, x, top + 6.6, 0.24, 2.4, 1.6, 0.7, shade);
  const n = far(f) ? 4 : 18, run = 17 / n;
  for (let i = 0; i < n; i++) pen.box(x + 5.5 + run * (i + 0.5), -1, 4.7, run, top * (1 - (i + 1) / (n + 0.3)) + 1, 5, i % 2 ? granite : 0x8d8a83);
  if (far(f)) return;
  for (const z of [2.2, 7.2]) {
    const rail = (a, b, c, d) => pen.form([[a, b, z], [c, d, z], [c, d + 0.16, z], [a, b + 0.16, z]], 0, iron);
    rail(x - 5.5, top + 3.2, x + 5.5, top + 3.2);
    rail(x + 5.5, top + 3.2, x + 22.5, 3.2);
    for (let i = 0; i <= 28; i++) {
      const u = i, y = u < 11 ? top : top * (1 - (u - 11) / 17);
      pen.box(x - 5.5 + u, y, z, 0.08, 3.25, 0.08, iron);
    }
  }
}

function seams(f, p) {
  const put = ([a, n], h) => { const [x, z] = spot(f, a, n); return [x, h, z]; };
  for (const roof of roofs) {
    const isTop = (q) => roof.ridge.includes(q), h = (q) => (isTop(q) ? roof.top : roof.eave) + 0.14;
    for (const path of facets(roof)) {
      if (roof.copper) p.form(path.map((q) => put(q, h(q))), 0, copper, "plan");
      if (!near(f) && !(f.dist < 330 && !f.mobile)) continue;
      // Seams run straight down from the ridge, or from the hip to the eave.
      const eave = path.filter((q) => !isTop(q)), high = path.filter(isTop);
      const [s, e] = eave, length = Math.hypot(e[0] - s[0], e[1] - s[1]), u = [(e[0] - s[0]) / length, (e[1] - s[1]) / length];
      const at = (q) => [(q[0] - s[0]) * u[0] + (q[1] - s[1]) * u[1], (q[1] - s[1]) * u[0] - (q[0] - s[0]) * u[1]];
      const ends = high.map(at).sort((i, j) => i[0] - j[0]), first = ends[0], last = ends.at(-1), depth = first[1];
      const n = Math.round(length / 5.2);
      for (let i = 1; i < n; i++) {
        const t = (length * i) / n, k = t < first[0] ? t / first[0] : t > last[0] ? (length - t) / (length - last[0]) : 1;
        if (k < 0.12) continue;
        const foot = [s[0] + u[0] * t, s[1] + u[1] * t], head = [foot[0] - u[1] * depth * k, foot[1] + u[0] * depth * k];
        const lift = 0.2, d = [u[0] * 0.09, u[1] * 0.09], top = roof.eave + (roof.top - roof.eave) * k + lift;
        p.form([put([foot[0] - d[0], foot[1] - d[1]], roof.eave + lift), put([foot[0] + d[0], foot[1] + d[1]], roof.eave + lift), put([head[0] + d[0], head[1] + d[1]], top), put([head[0] - d[0], head[1] - d[1]], top)], 0, roof.copper ? seam : ridgeLine, "plan");
      }
    }
  }
  const box = (a, n, y, w, h, t, c) => { const [x, z] = spot(f, a, n); p.box(x, y, z, w, h, t, c); };
  // Copper ventilators along the north ridge, then two brick chimneys.
  for (const [a, n] of [[-149, 101], [-149.4, 58], [-149.6, 19], [-150, -22], [-150, -62]]) box(a, n, 71.4, 2.6, 3.4, 2.6, copper);
  for (const [a, n] of [[-46, -112], [66, -113]]) { box(a, n, 63, 4, 8.4, 2.6, brick); box(a, n, 71.2, 4.5, 0.6, 3.1, stone); }
  box(120, 27, 69, 8, 8.4, 7, slate);
  box(150, -84, 72, 5, 9, 13, slate);
  box(90, -82, 66.4, 15, 5.4, 15, slate);
}

export function drawMuseum(f, p) {
  if (f.row !== 16929) return false;
  if (!f.front) return true;
  pavilion(f, p);
  const run = (from, to, options) => bays(f, wall(f, p, from, to), undefined, undefined, options);
  // Oxford Street and the two outer sides.
  run([-195.3, -141.2], [-105, -141.2], { top: 62.6 });
  run([-105, -132.2], [-32.3, -132.3]);
  run([20.7, -133], [94, -133.4]);
  run([94, -144], [183.4, -144.4], { top: 62.6 });
  run([183.4, -144.4], [183.4, -65], { top: 62.6 });
  run([173.3, -65], [172.2, 95.6], { top: 62.4 });
  run([185.1, 95.6], [185.1, 143], { top: 62.6 });
  run([-195.3, -61.9], [-195.3, -141.2], { top: 62.6 });
  run([-183, 144.7], [-184.8, -61.9]);
  // Courtyard.
  run([95, 143], [95, 95.6], { top: 62.6 });
  run([105.4, 95.6], [105.4, 47.4], { top: 62.4 });
  run([105.3, 47.3], [83.3, 47.3], { top: 62.4 });
  run([83.3, 4.6], [105.3, 4.9], { top: 62.4 });
  run([105.3, 4.6], [105.2, -64.8], { top: 62.4 });
  run([105, -64.9], [20.7, -64.5]);
  run([20.7, -51.4], [-32.3, -51.4]);
  run([-32.3, -63.7], [-116.9, -63.3]);
  run([-116.9, -63.3], [-115.9, 14.7]);
  run([-115.9, 14.7], [-91.6, 14.7]);
  run([-91.6, 14.7], [-91.6, 61.6]);
  run([-91.6, 61.6], [-115.3, 61.6]);
  run([-115.3, 61.6], [-114.2, 144.7]);
  peabody(f, p, [83.3, 47.3], [83.3, 4.6], 21.35, true);
  peabody(f, p, [185.1, 143], [95, 143], 45.1, false);
  northStair(f, p);
  seams(f, p);
  return true;
}
