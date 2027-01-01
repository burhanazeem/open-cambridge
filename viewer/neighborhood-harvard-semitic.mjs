// The Harvard Museum of the Ancient Near East, built in 1903 as the Semitic
// Museum. The City's surveyed mesh supplies its walls, front gable and hipped
// roofs. This adds the granite, brickwork, windows, portico and cornice.
import { offset, panel, stroke, arched, archTrim, disk } from "./neighborhood-harvard-joinery.mjs";

const brick = 0x7e463c, band = 0x6a362d, granite = 0xb3aea5, joint = 0x908b83, lime = 0xd9d2c3, white = 0xe9e5da, shade = 0xb9b1a2;
const glass = 0x46525b, slate = 0x7d8784, copper = 0x86aa9c, rib = 0xa9c4b8, green = 0x1d4f49, iron = 0x24282a, step = 0xbdb8ae;

// Survey feet from the middle of the pavilion's foot: s runs south, n west.
const center = [-565.9, 24.5], angle = (-73.4 * Math.PI) / 180;
const A = Math.cos(angle), N = Math.sin(angle);
const eave = 47, apex = 54.4;

export const semitic = {
  9018: {
    id: "241-43", name: "Harvard Museum of the Ancient Near East", tone: brick, kind: "brick", floors: 3, use: "civic", bearing: 253.4, frontWidth: 26.5,
    blank: true, entry: false, upper: true, section: true, screenFinish: true, minH: 3, minW: 1, roof: slate,
    sourceDate: "2010-04-14", sourcePeak: 70.001, sourceHeight: 71.7, replacesPilot: true,
    exteriorSource: {
      label: "Wikimedia Commons · ajay_suresh, 7 November 2025",
      url: "https://commons.wikimedia.org/wiki/File:Harvard_Museum_of_the_Ancient_Near_East_(54939978547).jpg",
    },
    exteriorNote: "The City model supplies the walls and roofs. Photographs guide the Divinity Avenue front. The sides and back are estimated.",
  },
};

// Walls left to right from outside, with the middle of each window.
export const walls = {
  pavilion: [[-13.25, 0], [13.25, 0], []],
  north: [[-41.1, -7.1], [-13.25, -7.1], [11.3, 22.4]],
  south: [[13.25, -7.1], [42, -7.1], [6.3, 17.4]],
  returnNorth: [[-13.25, -7.1], [-13.25, 0], []],
  returnSouth: [[13.25, 0], [13.25, -7.1], []],
  sideSouth: [[42, -7.1], [42, -64.2], [6.6, 17.6, 28.55, 39.5, 50.5]],
  sideNorth: [[-41.1, -64.2], [-41.1, -7.1], [6.6, 17.6, 28.55, 39.5, 50.5]],
  backSouth: [[42, -64.2], [29, -64.2], [6.5]],
  backNorth: [[-28.2, -64.2], [-41.1, -64.2], [6.5]],
  wingSouth: [[29, -64.2], [29, -87.1], [6, 16.9]],
  wingNorth: [[-28.2, -87.1], [-28.2, -64.2], [6, 16.9]],
  back: [[29, -87.1], [-28.2, -87.1], [6.6, 17.6, 28.6, 39.6, 50.6]],
};

function spot(f, s, n) {
  // West is to the right of a line running south.
  const x = center[0] + s * A + n * N - f.X, y = center[1] + s * N - n * A - f.Y;
  return [x * f.u + y * f.v, x * f.v - y * f.u];
}
function wall(f, p, from, to) {
  const [x, z] = spot(f, ...from), [X, Z] = spot(f, ...to), turn = Math.atan2(z - Z, X - x);
  const pen = offset(p, x, 0, z, turn);
  pen.brick = offset({ form: p.screen ?? p.form }, x, 0, z, turn).form;
  pen.w = Math.hypot(X - x, Z - z);
  return pen;
}
const far = (f) => f.dist > (f.mobile ? 190 : 340);
const near = (f) => f.dist < (f.mobile ? 85 : 180);

// Splayed limestone lintel with a raised keystone.
function lintel(f, pen, x, y, w, h = 1.7) {
  const r = w / 2;
  pen.form([[x - r, y], [x + r, y], [x + r + 0.75, y + h], [x - r - 0.75, y + h]], 0.12, lime);
  if (near(f)) pen.form([[x - 0.5, y - 0.15], [x + 0.5, y - 0.15], [x + 0.85, y + h + 0.3], [x - 0.85, y + h + 0.3]], 0.2, white);
}

function sash(f, pen, x, y, w, h, { sill = true, head = 1.7, cols = 4 } = {}) {
  if (far(f)) return panel(pen, x, y, 0.1, w, h, glass);
  panel(pen, x, y - 0.1, 0.08, w + 0.5, h + 0.2, white);
  if (sill) pen.box(x, y - 0.65, 0.15, w + 1, 0.6, 0.5, lime);
  if (head) lintel(f, pen, x, y + h, w + 0.3, head);
  if (!near(f)) return panel(pen, x, y, 0.14, w, h, glass);
  pen.glass(x, y, 0.14, w, h);
  panel(pen, x, y + h / 2 - 0.12, 0.2, w, 0.24, white);
  if (f.mobile) return;
  for (let i = 1; i < cols; i++) panel(pen, x - w / 2 + (w * i) / cols, y, 0.18, 0.09, h, white);
  for (const k of [0.25, 0.75]) panel(pen, x, y + h * k, 0.18, w, 0.09, white);
}

// The recessed brick arches on the blind second story.
function blind(f, pen, x) {
  if (far(f)) return;
  const r = 2.9, foot = 22.4, spring = 31;
  arched(pen, x, spring, 0.05, r, r, foot, band);
  pen.brick([...Array.from({ length: 13 }, (_, i) => [x + (r - 0.35) * Math.cos((Math.PI * i) / 12), spring - 0.1 + (r - 0.35) * Math.sin((Math.PI * i) / 12)]), [x - r + 0.35, foot + 0.35], [x + r - 0.35, foot + 0.35]], 0.09, brick);
  if (!near(f)) return;
  archTrim(pen, x, spring, 0.1, r + 0.9, r + 0.9, 0.28, band);
  for (const k of [-1, 1]) pen.box(x + k * (r + 0.5), spring - 0.7, 0.12, 1.9, 0.75, 0.3, lime);
  pen.form([[x - 0.5, spring + r - 0.3], [x + 0.5, spring + r - 0.3], [x + 0.85, spring + r + 1.5], [x - 0.85, spring + r + 1.5]], 0.2, lime);
}

// Granite foot, belt courses and rusticated brick at one wall.
function masonry(f, pen, { left = 0, right = 0 } = {}) {
  const w = pen.w, x = w / 2;
  pen.box(x, -4, 0.2, w + 0.5, 9.8, 0.7, granite);
  pen.box(x, 5.8, 0.15, w + 0.3, 0.45, 0.8, lime);
  pen.box(x, 18.9, 0.1, w + 0.2, 1.3, 0.5, lime);
  if (far(f)) return;
  panel(pen, x, 35.2, 0.07, w, 0.4, band);
  if (!near(f)) return;
  panel(pen, x, 2.2, 0.57, w + 0.5, 0.09, joint);
  for (let i = 1; i < w / 5; i++) for (const k of [0, 1]) panel(pen, (i - k * 0.5) * 5 > w ? w - 0.2 : (i - k * 0.5) * 5, k ? -3 : 2.2, 0.57, 0.09, k ? 5.2 : 3.6, joint);
  // Five sunken joints run through the ground-floor brick.
  for (let y = 7.7; y < 18.6; y += 1.75) panel(pen, x, y, 0.06, w, 0.17, band);
  // Brick quoins on the upper floors.
  for (let i = 0; i < 9; i++) for (const [on, k] of [[left, 1.1], [right, w - 1.1]]) if (on) pen.box(k, 20.8 + i * 2.62, 0.07, 2.2, 2.2, 0.28, 0x5c332b);
}

// Bed molding, dentils and gutter under the slate.
function cornice(f, pen, from = 0, to = pen.w) {
  const x = (from + to) / 2, w = to - from;
  for (const [y, h, d, c] of [[44.4, 0.7, 0.5, shade], [45.1, 0.6, 0.9, white], [45.7, 0.5, 1.7, white], [46.2, 0.9, 2.2, lime]]) pen.box(x, y, d / 2 - 0.02, w, h, d, c);
  if (!near(f)) return;
  for (let i = 0; i < Math.floor(w / 1.1); i++) pen.box(from + 0.55 + i * 1.1, 45.05, 1, 0.5, 0.6, 0.45, white);
}

function gable(f, pen) {
  const x = pen.w / 2, reach = 2.3, end = x + reach, rise = (apex - eave) / x;
  const top = (u) => apex + 0.7 - Math.abs(u - x) * rise;
  // Returns carry the main cornice around each corner of the pavilion.
  for (const k of [0, pen.w]) {
    const s = k ? 1 : -1;
    for (const [y, h, d] of [[44.4, 0.7, 0.5], [45.1, 0.6, 0.9], [45.7, 0.5, 1.7], [46.2, 0.9, 2.2]]) pen.box(k + s * (d / 2 - 1.6), y, d / 2, 3.4 + d - 0.2, h, d, h > 0.65 ? lime : white);
  }
  for (const s of [-1, 1]) {
    const e = x + s * end, line = (lo, hi, z, c) => pen.form([[e, top(e) - lo], [x, top(x) - lo], [x, top(x) - hi], [e, top(e) - hi]], z, c);
    line(2.6, 1.9, 0.3, shade);
    line(1.9, 1.1, 0.9, white);
    line(1.1, 0, 2.2, lime);
    // Under and upper faces of the raking cornice.
    for (const [low, c] of [[1.1, shade], [0, slate]]) pen.form([[e, top(e) - low, 0], [x, top(x) - low, 0], [x, top(x) - low, 2.2], [e, top(e) - low, 2.2]], 0, c, "plan");
    if (near(f)) for (let i = 1; i < 13; i++) {
      const u = x + (s * end * i) / 13;
      pen.box(u, top(u) - 2, 0.75, 0.5, 0.65, 0.8, white);
    }
  }
  // Spoked round window with four keystones.
  const y = 49.5;
  if (far(f)) return disk(pen, x, y, 0.1, 2.1, glass);
  disk(pen, x, y, 0.08, 2.7, white);
  disk(pen, x, y, 0.14, 2.15, glass);
  if (!near(f)) return;
  for (let i = 0; i < 8; i++) {
    const t = (Math.PI * i) / 4;
    stroke(pen, x, y, x + 2.1 * Math.cos(t), y + 2.1 * Math.sin(t), 0.2, 0.13, white);
    stroke(pen, x + 1.3 * Math.cos(t), y + 1.3 * Math.sin(t), x + 1.3 * Math.cos(t + Math.PI / 4), y + 1.3 * Math.sin(t + Math.PI / 4), 0.2, 0.11, white);
  }
  for (const [u, v, w, h] of [[-3.1, 0, 1.3, 0.8], [3.1, 0, 1.3, 0.8], [0, 2.75, 0.8, 0.9], [0, -2.9, 0.8, 0.9]]) pen.box(x + u, y + v - h / 2, 0.15, w, h, 0.4, lime);
}

function pavilion(f, p) {
  const pen = wall(f, p, ...walls.pavilion), x = pen.w / 2;
  masonry(f, pen, { left: 1, right: 1 });
  gable(f, pen);
  // Three grouped windows under one broad lintel.
  if (far(f)) panel(pen, x, 37.2, 0.1, 11.4, 6.2, glass);
  else {
    panel(pen, x, 37, 0.06, 12.2, 6.5, white);
    pen.box(x, 36.4, 0.15, 12.8, 0.6, 0.5, lime);
    pen.box(x, 43.4, 0.1, 12.8, 1.1, 0.4, lime);
    pen.box(x, 43.2, 0.2, 1.1, 1.5, 0.5, white);
    for (const s of [-1, 1]) { sash(f, pen, x + s * 1.5, 37.2, 2.5, 6, { sill: false, head: 0, cols: 2 }); sash(f, pen, x + s * 5, 37.2, 1.6, 6, { sill: false, head: 0, cols: 2 }); panel(pen, x + s * 3.5, 37, 0.16, 0.9, 6.4, brick); }
  }
  // The tall arched window behind the balcony.
  const r = 3.4, spring = 30.8;
  arched(pen, x, spring, 0.1, r + 0.35, r + 0.35, 21.8, white);
  arched(pen, x, spring, 0.15, r, r, 21.8, glass);
  if (!far(f)) {
    archTrim(pen, x, spring, 0.13, r + 1.5, r + 1.5, 0.45, band);
    for (const s of [-1, 1]) pen.box(x + s * (r + 0.9), spring - 0.8, 0.12, 2, 0.75, 0.35, lime);
    pen.form([[x - 0.55, spring + r - 0.2], [x + 0.55, spring + r - 0.2], [x + 1, spring + r + 1.9], [x - 1, spring + r + 1.9]], 0.22, lime);
    panel(pen, x, spring - 0.3, 0.2, 2 * r, 0.6, white);
  }
  if (near(f)) {
    for (const u of [-2.27, -1.13, 0, 1.13, 2.27]) panel(pen, x + u, 21.8, 0.19, u ? 0.1 : 0.3, 8.8, white);
    for (const y of [23.6, 25.4, 27.2, 29]) panel(pen, x, y, 0.19, 2 * r, 0.1, white);
    for (let i = 1; i < 6; i++) stroke(pen, x + 1.1 * Math.cos((Math.PI * i) / 6), spring + 0.3 + 1.1 * Math.sin((Math.PI * i) / 6), x + r * Math.cos((Math.PI * i) / 6), spring + r * Math.sin((Math.PI * i) / 6), 0.2, 0.12, white);
    archTrim(pen, x, spring + 0.3, 0.2, 1.1, 1.1, 0.12, white);
  }
  portico(f, pen, x);
  for (const s of [-1, 1]) {
    sash(f, pen, x + s * 9.5, 12.4, 1.5, 4.2, { head: 1.3, cols: 2 });
    if (near(f)) { panel(pen, x + s * 9.5, 8.6, 0.12, 3, 1.6, 0xdedcd4); panel(pen, x + s * 9.5, 9.1, 0.14, 2.3, 0.1, 0x7d7a74); panel(pen, x + s * 9.5, 9.5, 0.14, 2.3, 0.1, 0x7d7a74); }
  }
}

function portico(f, pen, x) {
  const deep = 3.4, floor = 6.2;
  pen.box(x, -4, deep / 2, 14.6, floor + 4, deep, granite);
  for (const s of [-1, 1]) {
    pen.box(x + s * 5.6, floor, deep / 2, 1.9, 11.4, deep, lime);
    pen.box(x + s * 5.6, floor, deep / 2 + 0.1, 2.2, 0.9, deep, white);
    pen.box(x + s * 5.6, 16.9, deep / 2 + 0.1, 2.3, 0.7, deep, white);
    if (near(f)) panel(pen, x + s * 5.6, 7.7, deep + 0.02, 1.1, 8.6, shade);
  }
  pen.box(x, 17.6, deep / 2 + 0.05, 13.4, 2.5, deep, lime);
  pen.box(x, 20.1, deep / 2 + 0.35, 14.4, 0.6, deep + 0.7, white);
  pen.box(x, 20.7, deep / 2 + 0.5, 15, 0.5, deep + 1, lime);
  // Recessed doors, transom and paneled sides.
  panel(pen, x, floor, 0.1, 9.3, 11.4, shade);
  panel(pen, x, floor, 0.18, 6.8, 10.6, white);
  panel(pen, x, floor, 0.24, 6, 7.6, green);
  panel(pen, x, floor + 8.1, 0.24, 6, 2.1, glass);
  if (far(f)) return stairs(f, pen, x, deep, floor);
  panel(pen, x, floor, 0.3, 0.14, 7.6, 0x0f2f2c);
  for (const s of [-1, 1]) {
    panel(pen, x + s * 1.5, floor + 3.1, 0.3, 1.8, 3.6, glass);
    if (near(f)) { panel(pen, x + s * 1.5, floor + 0.6, 0.3, 1.8, 1.9, 0x173f3a); panel(pen, x + s * 0.4, floor + 3, 0.36, 0.12, 1, 0xc2a35c); }
    // Hanging lanterns on the piers.
    const at = x + s * 5.6;
    pen.box(at, 14.4, deep + 0.5, 0.15, 0.15, 1, iron);
    pen.box(at, 11.3, deep + 0.75, 0.85, 2.3, 0.85, 0x55574f);
    pen.box(at, 13.6, deep + 0.75, 1.15, 0.3, 1.15, iron);
    pen.box(at, 11.05, deep + 0.75, 0.95, 0.25, 0.95, iron);
  }
  if (near(f)) pen.sign(x, 18, deep + 0.12, 10.6, 1.4, "SEMITIC MVSEVM", null, 0x6d675d, 0, 0);
  // Iron balcony with an oval medallion.
  const rail = (y) => { pen.box(x, y, deep + 0.6, 13.8, 0.14, 0.14, iron); for (const s of [-1, 1]) pen.box(x + s * 6.9, y, deep / 2 + 0.3, 0.14, 0.14, deep + 0.6, iron); };
  rail(21.5); rail(24.3);
  if (near(f)) {
    for (let i = 0; i <= 30; i++) { const u = -6.9 + (i * 13.8) / 30; if (Math.abs(u) > 1.4) pen.box(x + u, 21.5, deep + 0.6, 0.08, 2.8, 0.08, iron); }
    for (const s of [-1, 1]) for (let i = 1; i < 8; i++) pen.box(x + s * 6.9, 21.5, (i * deep) / 7, 0.08, 2.8, 0.08, iron);
    for (let i = 0; i < 16; i++) { const t = (i * Math.PI) / 8, T = t + Math.PI / 8; stroke(pen, x + 1.3 * Math.cos(t), 22.9 + 1.2 * Math.sin(t), x + 1.3 * Math.cos(T), 22.9 + 1.2 * Math.sin(T), deep + 0.62, 0.1, iron); }
    for (const s of [-1, 1]) stroke(pen, x - 1.2, 22.9 - s * 0.6, x + 1.2, 22.9 + s * 0.6, deep + 0.62, 0.09, iron);
  } else for (let i = 0; i <= 8; i++) pen.box(x - 6.9 + i * 1.725, 21.5, deep + 0.6, 0.12, 2.8, 0.12, iron);
  stairs(f, pen, x, deep, floor);
}

function stairs(f, pen, x, deep, floor) {
  const count = 10, tread = 1.05, rise = 0.6;
  for (let i = 0; i < count; i++) pen.box(x, -4, deep + tread * (i + 0.5), 14, floor + 4 - rise * (i + 1), tread, i % 2 ? step : 0xb1aca2);
  if (far(f)) return;
  for (const s of [-1, 1]) {
    const at = x + s * 6.8, z0 = deep + 0.4, z1 = deep + tread * count - 0.4, y0 = floor + 2.6, y1 = floor - rise * count + 3.2;
    for (const [d, h] of [[0, 0.16], [-2.2, 0.1]]) pen.form([[at, y0 + d, z0], [at, y1 + d, z1], [at, y1 + d + h, z1], [at, y0 + d + h, z0]], 0, iron, "side");
    const bars = near(f) ? 14 : 4;
    for (let i = 0; i <= bars; i++) { const k = i / bars, y = y0 + (y1 - y0) * k; pen.box(at, y - 2.7, z0 + (z1 - z0) * k, 0.1, 2.8, 0.1, iron); }
  }
}

function facade(f, p, name) {
  const [from, to, xs] = walls[name], pen = wall(f, p, from, to);
  masonry(f, pen, { left: !/return/.test(name), right: !/^(return.*|north|wingNorth|backNorth)$/.test(name) });
  cornice(f, pen, name === "south" ? 0 : -2, name === "north" ? pen.w : pen.w + 2);
  for (const x of xs) {
    sash(f, pen, x, 9.6, 4.6, 7);
    blind(f, pen, x);
    sash(f, pen, x, 36.6, 4.5, 6, { head: 1.6 });
    if (!far(f)) { panel(pen, x, 1.9, 0.58, 4.6, 2.2, 0x34393b); if (near(f)) for (let i = -2; i <= 2; i++) panel(pen, x + i * 0.9, 1.9, 0.62, 0.08, 2.2, iron); }
  }
}

// Glazed copper monitor on the ridge, from the City model's own corners.
export const monitor = [
  [[-546.2, 53.2, 60.7], [-533.5, 10, 60.7], [-527.2, 21.2, 65.8], [-535, 47.4, 65.8]],
  [[-533.5, 10, 60.7], [-517.2, 15.8, 60.7], [-527.2, 21.2, 65.8]],
  [[-529.5, 57.6, 60.7], [-546.2, 53.2, 60.7], [-535, 47.4, 65.8]],
  [[-517.2, 15.8, 60.7], [-521.1, 28.8, 60.7], [-531.2, 34.4, 65.8], [-527.2, 21.2, 65.8]],
  [[-525.7, 44.7, 60.7], [-529.5, 57.6, 60.7], [-535, 47.4, 65.8], [-531.2, 34.4, 65.8]],
];
function skylight(f, p) {
  const put = ([x, y, h], lift = 0.2) => { const X = x - f.X, Y = y - f.Y; return [X * f.u + Y * f.v, h + lift, X * f.v - Y * f.u]; };
  for (const face of monitor) {
    p.form(face.map((q) => put(q)), 0, copper, "plan");
    if (far(f) || face.length < 4) continue;
    const [a, b, c, d] = face, n = Math.max(3, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3));
    const mix = (q, r, k) => q.map((v, i) => v + (r[i] - v) * k);
    for (let i = 0; i <= n; i++) {
      const [q, r] = [i / n - 0.008, i / n + 0.008].map((k) => [mix(a, b, k), mix(d, c, k)]);
      p.form([put(q[0], 0.3), put(r[0], 0.3), put(r[1], 0.3), put(q[1], 0.3)], 0, rib, "plan");
    }
  }
}

export function drawSemitic(f, p) {
  if (f.row !== 9018) return false;
  if (!f.front) return true;
  pavilion(f, p);
  for (const name of Object.keys(walls)) if (name !== "pavilion") facade(f, p, name);
  skylight(f, p);
  return true;
}
