// The Jarvis, brick apartments at 27 Everett Street. Walls, turret, dormers and
// chimneys stay on the City survey, whose roofs agree with the 2021 lidar.
import { arched, archTrim, offset, panel, stroke } from "./neighborhood-harvard-joinery.mjs";

const brick = 0x8f3f30, light = 0xa1503d, dark = 0x672b21, tan = 0x9d7c5a, tanLight = 0xac8d6b, gray = 0x84766e, brown = 0x7c5844, brownDark = 0x654636;
const sill = 0xb3a797, bronze = 0x2f2b2a, trim = 0x40302b, glass = 0x4a5760, slate = 0x565d61, oak = 0x9a6233, oakDark = 0x6d4322, granite = 0xaaa69e, green = 0x6f9685, gold = 0xd8bd72;

// Survey feet from the middle: s runs east along the front, n runs out to Everett Street.
const center = [-1518, 778], turn = (93 * Math.PI) / 180, S = [Math.sin(turn), Math.cos(turn)], E = [S[1], -S[0]];
const world = (s, n) => [center[0] + s * S[0] + n * E[0], center[1] + s * S[1] + n * E[1]];
export const front = { from: -35.5, to: 33.7, n: 40.1, eave: 36, ridge: [19.1, 55] };
export const turret = [[-21.1, 40.1], [-17.7, 44.7], [-8.8, 44.7], [-6.2, 40.1]];
export const bay = [[4.5, 40.1], [8.2, 45.2], [15.6, 45.2], [19.5, 40.1]];
export const dormers = [{ from: -30.6, to: -24.1, n: 39.2, top: 43.5 }, { from: -4.5, to: 1.9, n: 39.5, top: 44.9 }];
export const floors = [[6.1, 6], [17.3, 5.1], [27.2, 5]];

export const jarvis = {
  9634: {
    id: "243-20", name: "The Jarvis", kind: "brick", tone: brick, floors: 4, use: "residential", bearing: 183, frontWidth: 14.5,
    sourceDate: "2010-04-14", sourcePeak: 59.69, sourceHeight: 61.3,
    blank: true, entry: false, upper: true, section: true, screenFinish: true, minH: 1.2, minW: 1, roof: slate,
    exteriorSource: {
      label: "Wikimedia Commons · Daderot, 21 December 2019",
      url: "https://commons.wikimedia.org/wiki/File:The_Jarvis,_27_Everett_Street,_Cambridge,_MA_-_DSC02463.jpg",
    },
    exteriorNote: "Photographs guide the Everett Street front and the west side. The east side, the back and the courtyard are estimated.",
  },
};

const far = (f) => f.dist > (f.mobile ? 180 : 330);
const near = (f) => f.dist < (f.mobile ? 80 : 170);
function wall(f, p, from, to) {
  const spot = ([s, n]) => {
    const [X, Y] = world(s, n), x = X - f.X, y = Y - f.Y;
    return [x * f.u + y * f.v, x * f.v - y * f.u];
  };
  const [x, z] = spot(from), [X, Z] = spot(to), pen = offset(p, x, 0, z, Math.atan2(z - Z, X - x));
  pen.w = Math.hypot(X - x, Z - z);
  return pen;
}

// A sash under a flat arch of tan brick, with toothed tan jambs.
function sash(f, pen, x, y, h, w = 3.2, plain = false) {
  if (far(f)) return panel(pen, x, y, 0.08, w, h, glass);
  if (!plain) {
    pen.form([[x - w / 2 - 0.1, y + h], [x + w / 2 + 0.1, y + h], [x + w / 2 + 0.55, y + h + 1.2], [x - w / 2 - 0.55, y + h + 1.2]], 0.07, tan);
    if (near(f)) {
      for (let k = 0; k < 9; k++) { const u = (k + 0.5) / 9 - 0.5; if (k % 2) pen.form([[x + u * w - 0.12, y + h], [x + u * w + 0.12, y + h], [x + u * (w + 1) + 0.14, y + h + 1.2], [x + u * (w + 1) - 0.14, y + h + 1.2]], 0.09, tanLight); }
      const n = Math.round((h + 0.6) / 0.62);
      for (let k = 0; k < n; k++) for (const d of [-1, 1]) { const b = k % 2 ? 0.75 : 0.4; panel(pen, x + d * (w / 2 + b / 2), y + (k * h) / n, 0.06, b, h / n + 0.01, k % 2 ? tan : gray); }
    }
  }
  panel(pen, x, y, 0.1, w, h, bronze);
  pen.box(x, y - 0.4, 0.12, w + 0.7, 0.4, 0.45, sill);
  if (!near(f)) return panel(pen, x, y + 0.25, 0.13, w - 0.5, h - 0.5, glass);
  pen.glass(x, y + 0.25, 0.13, w - 0.5, h - 0.5);
  panel(pen, x, y + h / 2 - 0.12, 0.2, w, 0.24, bronze);
}

// Rough brownstone below, tan and brown bands on the first floor, a belt above.
function base(f, pen, l = 0, r = pen.w, windows = []) {
  const x = (l + r) / 2, w = r - l;
  pen.box(x, -2, 0.05, w, 5.9, 0.4, brown);
  pen.box(x, 3.9, 0.1, w, 0.45, 0.55, brownDark);
  pen.box(x, 15, 0.04, w, 0.35, 0.28, tan);
  if (far(f)) return;
  if (near(f)) for (let k = 0; k < 4; k++) panel(pen, x, 0.3 + k * 0.95, 0.27, w, 0.09, brownDark);
  for (const c of windows) { panel(pen, c, 0.4, 0.28, 2.9, 2.4, bronze); panel(pen, c, 0.65, 0.31, 2.4, 1.9, glass); panel(pen, c, 2.8, 0.29, 3.6, 0.8, tan); }
}

// Corbeled brick and a dark gutter.
function crown(f, pen, y, l = 0, r = pen.w, metal = trim) {
  const x = (l + r) / 2, w = r - l;
  pen.box(x, y - 0.35, 0.2, w + 0.3, 0.45, 1.1, metal);
  if (far(f)) return;
  pen.box(x, y - 1, 0.1, w, 0.65, 0.5, light);
  pen.box(x, y - 2.6, 0.05, w, 0.3, 0.3, light);
  if (near(f)) for (let k = 0, n = Math.round(w / 0.75); k < n; k++) pen.box(l + (w * (k + 0.5)) / n, y - 1.6, 0.08, 0.36, 0.6, 0.36, k % 2 ? dark : light);
}

function main(f, p) {
  const { from, to, n, eave, ridge } = front, pen = wall(f, p, [from, n], [to, n]), at = (s) => s - from;
  for (const [l, r, b] of [[0, at(-21.1), at(-27.4)], [at(-6.2), at(4.5), at(-1.3)], [at(19.5), pen.w, at(26.5)]]) {
    base(f, pen, l, r, [b]);
    for (const [y, h] of floors) sash(f, pen, b, y, h);
    crown(f, pen, eave, l, r);
  }
  // The big gable has a tan band, paired windows and a slit near the top.
  const peak = at(ridge[0]), l = at(4.5);
  if (!far(f)) {
    pen.box(peak, 42.2, 0.05, 18.6, 0.35, 0.3, tan);
    sash(f, pen, at(12.4), 36.6, 4.8, 4.4);
    sash(f, pen, at(22.4), 37.6, 3.8, 4.6);
    panel(pen, at(12.4), 36.6, 0.24, 0.25, 4.8, bronze); panel(pen, at(22.4), 37.6, 0.24, 0.25, 3.8, bronze);
    panel(pen, peak, 47.4, 0.08, 1.2, 2.6, tan); panel(pen, peak, 47.6, 0.12, 0.6, 2, bronze);
  }
  for (const [a, b, A, B] of [[l, eave, peak, ridge[1]], [peak, ridge[1], pen.w, eave]]) {
    stroke(pen, a, b, A, B, 0.45, 0.75, trim);
    pen.form([[a, b + 0.35, 0.6], [A, B + 0.35, 0.6], [A, B + 0.35, -0.6], [a, b + 0.35, -0.6]].reverse(), 0, trim, "plan");
  }
  pen.box(pen.w - 0.5, eave - 1.6, 0.1, 1.8, 2.7, 1, brick);
  pen.box(pen.w - 0.5, eave + 1.1, 0.1, 2.2, 0.4, 1.4, trim);
  for (const { from: a, to: b, n: out, top } of dormers) {
    const d = wall(f, p, [a, out], [b, out]), x = d.w / 2;
    sash(f, d, x, 37.4, top - 37.4 - 2, 3);
    d.box(x, top - 0.4, 0.1, d.w + 0.7, 0.5, 0.9, trim);
    if (!far(f)) d.box(x, top - 0.9, 0.05, d.w, 0.5, 0.45, light);
  }
  // Rain pipes in the corners.
  if (!far(f)) for (const s of [-21.6, 4]) pen.box(at(s), 0, 0.4, 0.35, 35.6, 0.35, trim);
}

function tower(f, p) {
  for (let i = 1; i < turret.length; i++) {
    const pen = wall(f, p, turret[i - 1], turret[i]), x = pen.w / 2, w = i === 2 ? 3.6 : 3;
    base(f, pen, 0, pen.w, pen.w > 5.3 ? [x] : []);
    for (const [y, h] of floors) sash(f, pen, x, y, h, w);
    sash(f, pen, x, 37.5, 4.2, w - 0.3);
    crown(f, pen, 44.6);
    if (far(f)) continue;
    pen.box(x, 35.2, 0.05, pen.w, 0.35, 0.35, light);
    if (near(f)) {
      for (let k = 0, n = Math.round(pen.w / 0.75); k < n; k++) pen.box((pen.w * (k + 0.5)) / n, 34.6, 0.08, 0.36, 0.55, 0.34, k % 2 ? dark : light);
      for (const y of [13.6, 24.3]) panel(pen, x, y + (y < 20 ? 0.1 : 0), 0.06, w, 1, tan);
    }
  }
  // Weathervane.
  const pen = wall(f, p, [-13.6, 36.6], [-12.6, 36.6]);
  if (near(f)) { pen.box(0, 56.2, 0, 0.5, 0.9, 0.5, green); pen.box(0, 57, 0, 0.12, 3.6, 0.12, green); pen.form([[0.1, 59.2], [1.5, 59.4], [0.1, 60]], 0, green); }
}

function entrance(f, p) {
  for (let i = 1; i < bay.length; i++) {
    const pen = wall(f, p, bay[i - 1], bay[i]), x = pen.w / 2;
    if (i !== 2) { base(f, pen); sash(f, pen, x, 6, 6.6, 2.4, true); }
    for (const [y, h] of floors.slice(1)) sash(f, pen, x, y + 0.6, h, i === 2 ? 3.4 : 2.7);
    crown(f, pen, front.eave, 0, pen.w, green);
    if (far(f)) continue;
    if (near(f)) panel(pen, x, 24.6, 0.06, i === 2 ? 3.4 : 2.7, 1, tan);
    // Iron balcony rail.
    for (const y of [36.4, 38.9]) pen.box(x, y, 0.35, pen.w + 0.3, 0.12, 0.12, bronze);
    if (near(f)) for (let k = 0, n = Math.round(pen.w / 0.45); k <= n; k++) pen.box((pen.w * k) / n, 36.2, 0.35, 0.07, 3.1, 0.07, bronze);
  }
  // Brownstone portal with a round arch, oak doors and the building's name.
  const [[a, n], [b]] = [bay[1], bay[2]], pen = wall(f, p, [a, n], [b, n]), x = pen.w / 2, z = 1.5, r = 3.2, y = 8.8;
  pen.box(x, -2, z / 2, pen.w + 2.6, 18, z, brown);
  arched(pen, x, y, z + 0.04, r + 1.25, r + 1.25, y - 0.7, tan);
  arched(pen, x, y, z + 0.07, r + 0.3, r + 0.3, 0, brownDark);
  arched(pen, x, y, z + 0.1, r, r, 0, bronze);
  arched(pen, x, y + 0.2, z + 0.13, r - 0.25, r - 0.25, y + 0.2, glass);
  for (const k of [-1, 1]) panel(pen, x + k * 1.55, 1, z + 0.13, 2.95, 7.6, oak);
  if (far(f)) return;
  archTrim(pen, x, y, z + 0.2, r + 0.3, r + 0.3, 0.75, tanLight);
  pen.box(x, 13.6, z + 0.15, pen.w + 2.9, 0.4, 0.5, brownDark);
  pen.box(x, 15.9, z / 2 + 0.2, pen.w + 3.4, 0.5, z + 0.8, green);
  for (const k of [-1, 1]) {
    const c = x + k * (pen.w / 2 + 0.55);
    for (const d of [-0.45, 0.45]) pen.box(c + d * 0.9, 4.4, z + 0.2, 0.6, 8.4, 0.55, brick);
    pen.box(c, 12.8, z + 0.25, 1.9, 0.8, 0.8, brown);
    pen.box(c, -1.5, z + 0.2, 1.9, 5.9, 0.7, brown);
  }
  pen.sign(x, 14.75, z + 0.08, 6.2, 1.2, "THE JARVIS", null, 0x4c2d1d);
  if (near(f)) {
    pen.sign(x, y + 1.5, z + 0.2, 1.5, 0.9, "27", null, gold);
    for (const k of [-1, 1]) {
      const c = x + k * 1.55;
      panel(pen, c, 5, z + 0.17, 1.7, 2.6, bronze);
      for (const [v, h] of [[1.3, 1.4], [3, 1.4]]) { panel(pen, c, v, z + 0.16, 2.2, h, oakDark); panel(pen, c, v + 0.15, z + 0.18, 1.9, h - 0.3, oak); }
      pen.box(x + k * 0.35, 4.3, z + 0.3, 0.15, 0.7, 0.2, gold);
    }
    panel(pen, x, 1, z + 0.18, 0.1, 7.6, oakDark);
  }
  pen.box(x, -0.6, z + 1, 8.4, 1.6, 2, granite);
  pen.box(x, -0.9, z + 1.7, 9.6, 1.35, 3.4, granite);
}

// The west gable carries a chimney up its middle.
function west(f, p) {
  const pen = wall(f, p, [-35.5, -8.3], [-35.5, 40.1]), at = (n) => n + 8.3;
  base(f, pen, 0, pen.w, [at(33), at(14), at(2)]);
  for (const [y, h] of floors) for (const n of [35, 28, 15, 5, -4]) sash(f, pen, at(n), y, h, n === 28 ? 2.1 : 2.9);
  crown(f, pen, front.eave, 0, at(4.5));
  if (!far(f)) for (const n of [30, 15.5]) sash(f, pen, at(n), 37.6, 4.4, 2.6);
  for (const [a, b, A, B] of [[at(4.5), 36, at(22.6), 55], [at(22.6), 55, pen.w, 36]]) stroke(pen, a, b, A, B, 0.35, 0.7, trim);
  if (!far(f)) {
    pen.box(at(23.5), 4.3, 0.2, 4.3, 49, 0.5, 0x7a3629);
    const cap = (s, n, w, d) => wall(f, p, [s - 0.5, n], [s + 0.5, n]).box(0.5, 56.9, 0, w, 0.8, d, dark);
    cap(-34.25, 23.55, 3, 4.8); cap(5.15, 32.8, 3, 6.1); cap(32.35, 24.1, 3.2, 5.3); cap(19.45, -31.5, 2.4, 5.6);
  }
}

// Plainer walls: the east side, the back and the court.
function rest(f, p) {
  if (far(f)) return;
  for (const [from, to, n, top] of [
    [[33.7, 40.1], [33.8, -35.5], 9, 36], [[33.8, -35.5], [18.4, -35.5], 2, 36], [[18.4, -35.5], [18.4, -46.6], 1, 32], [[18.4, -46.6], [5.2, -46.6], 2, 32], [[5.2, -46.6], [5.4, -35.5], 1, 32],
    [[0.6, -30.3], [0.6, -22.8], 1, 36], [[4.5, -19], [4.5, -2.1], 2, 36], [[8.7, 4.6], [-12, 4.5], 3, 36], [[-12, 4.5], [-12, -8.3], 2, 36], [[-12, -8.3], [-35.5, -8.3], 3, 36],
  ]) {
    const pen = wall(f, p, from, to), xs = Array.from({ length: n }, (_, i) => (pen.w * (i + 0.5)) / n);
    base(f, pen, 0, pen.w);
    for (const x of xs) for (const [y, h] of floors) if (y + h < top) sash(f, pen, x, y, Math.min(h, top - y - 1), 2.9, true);
    pen.box(pen.w / 2, top - 0.35, 0.15, pen.w + 0.2, 0.45, 0.7, trim);
  }
}

export function drawJarvis(f, p) {
  if (f.row !== 9634) return false;
  if (!f.front) return true;
  main(f, p);
  tower(f, p);
  entrance(f, p);
  west(f, p);
  rest(f, p);
  return true;
}
