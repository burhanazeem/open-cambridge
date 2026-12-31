// Currier House's entrance pavilion, 64 Linnaean Street. The City map gives one
// height, 66.8 ft, to every part of the complex and has no matched model of
// this one. The 2021 USGS laser survey shows two stories and a low link behind.
import { offset, panel } from "./neighborhood-harvard-joinery.mjs";

const brick = 0x9c5a48, concrete = 0xa79f8f, shade = 0x8a8375, frame = 0xd9dad5, glass = 0x46545c, screen = 0xb6783a, oak = 0x9a622c;
const paving = 0xa8776a, curb = 0xb3ada1, iron = 0x24282a, dark = 0x2d2a26, shrub = [0x3f5a2e, 0x4b6935, 0x35502a];

// Survey feet: s runs southeast along the front, n runs out to the drive.
const center = [-3649.3, 1411.1], turn = (147.8 * Math.PI) / 180, S = [Math.sin(turn), Math.cos(turn)], E = [-S[1], S[0]];
export const top = 27.7, low = 14.35, soffit = 12.4, landing = 1.2, length = 45.6;
const ring = "[[[-37093,13138,-37189,13086,-37483,13552,-37382,13613,-37317,13652,-37263,13683,-36865,13934,-36911,14007,-36653,14170,-36597,14082,-36614,14071,-36598,14045,-36493,14111,-36487,14102,-36250,13725,-36256,13721,-36356,13658,-36343,13636,-36326,13646,-36272,13560,-36530,13397,-36584,13484,-36664,13434,-37033,13200,-37104,13155]]]";
const world = (s, n) => [center[0] + s * S[0] + n * E[0], center[1] + s * S[1] + n * E[1]];

// Blocks: two sides along the front, two across it, then bottom and top.
export const blocks = [
  { name: "front, upper floor", s: [0, length], n: [-12.5, 0], h: [soffit, top] },
  { name: "front, ground floor", s: [0, length], n: [-12.5, -4], h: [0, soffit] },
  { name: "hall", s: [-4.8, 48.2], n: [-50.5, -12.5], h: [0, top] },
  { name: "southeast wing", s: [48.2, 58.4], n: [-41.2, -10.7], h: [0, top] },
  { name: "northwest wing", s: [-13.5, -4.8], n: [-40.9, -10.4], h: [0, top] },
  { name: "northwest wing return", s: [-4.8, -3.1], n: [-12.5, -10.4], h: [0, top] },
  { name: "link", s: [-4.8, 48.3], n: [-102.6, -50.5], h: [0, low] },
  { name: "link end", s: [-5.4, 49.6], n: [-113.5, -102.6], h: [0, low] },
];

export const currier = {
  17012: {
    id: "206-13", name: "Currier House entrance", kind: "brick", tone: brick, floors: 2, use: "residential", bearing: 57.8, frontWidth: length,
    ring, sourceParcels: "[[7377,100]]", sourceDate: null, sourcePeak: null, sourceHeight: 66.8, height: top,
    requiresTerrain: true, replacesPilot: true, keepSummerRoof: true, fittedFallback: shell, roof: 0x5b5f60,
    blank: true, entry: false, upper: true, section: true, screenFinish: true, minH: 3, minW: 1.5,
    exteriorSource: {
      label: "Wikimedia Commons · Daderot, 19 March 2023",
      url: "https://commons.wikimedia.org/wiki/File:Currier_House_-_Harvard_University.jpg",
    },
    exteriorNote: "The City map gives 66.8 ft for the whole complex. This entrance has two stories in the 2021 laser survey, with a one-story link behind. Photographs guide the front. The sides and back are estimated.",
  },
};

function shell(b) {
  const study = currier[17012];
  if (b[4] !== 17012 || b[0] !== study.id || b[2] !== "BLDG" || b[6] || b[1] !== study.sourceHeight ||
    JSON.stringify(b[3]) !== ring || JSON.stringify(b[5]) !== study.sourceParcels) return;
  const vertices = [], index = [];
  const face = (...points) => {
    const first = vertices.length / 3;
    for (const [s, n, h] of points) vertices.push(...world(s, n), h);
    index.push(first, first + 1, first + 2, first, first + 2, first + 3);
  };
  for (const { s: [a, b], n: [c, d], h: [lo, hi] } of blocks) {
    // Seen from outside, left to right: front, northwest, back, southeast.
    for (const [p, q] of [[[b, d], [a, d]], [[a, d], [a, c]], [[a, c], [b, c]], [[b, c], [b, d]]])
      face([...p, lo], [...q, lo], [...q, hi], [...p, hi]);
    face([b, d, hi], [a, d, hi], [a, c, hi], [b, c, hi]);
    if (lo) face([b, c, lo], [a, c, lo], [a, d, lo], [b, d, lo]);
  }
  return { vertices, index, floor: 0 };
}

const far = (f) => f.dist > (f.mobile ? 180 : 330);
const near = (f) => f.dist < (f.mobile ? 80 : 170);
function spot(f, s, n) {
  const [X, Y] = world(s, n), x = X - f.X, y = Y - f.Y;
  return [x * f.u + y * f.v, x * f.v - y * f.u];
}
function wall(f, p, from, to) {
  const [x, z] = spot(f, ...from), [X, Z] = spot(f, ...to), pen = offset(p, x, 0, z, Math.atan2(z - Z, X - x));
  pen.w = Math.hypot(X - x, Z - z);
  return pen;
}

// Concrete along the roof edge, and at the upper floor with its shadow line.
function bands(f, pen, { high = top, floor = true, w = pen.w } = {}) {
  const x = pen.w / 2;
  pen.box(x, high - 2.1, 0.06, w + 0.24, 2.15, 0.24, concrete);
  if (!far(f)) pen.box(x, high + 0.05, 0.02, w + 0.4, 0.22, 0.5, shade);
  if (!floor) return;
  pen.box(x, soffit, 0.06, w + 0.24, 1.1, 0.24, concrete);
  pen.box(x, soffit + 1.1, 0.1, w + 0.32, 1.35, 0.32, concrete);
  if (near(f)) panel(pen, x, soffit + 1.05, 0.2, w, 0.1, shade);
}

// A tall slot of fixed glass over a low opening light.
function slot(f, pen, x, y, w, h, sill = 1.9) {
  panel(pen, x, y, 0.08, w, h, frame);
  if (!near(f)) return panel(pen, x, y + 0.25, 0.12, w - 0.5, h - 0.5, glass);
  pen.glass(x, y + sill + 0.3, 0.13, w - 0.5, h - sill - 0.6);
  panel(pen, x, y + 0.28, 0.13, w - 0.5, sill - 0.25, 0x2f3d40);
  for (const s of [-1, 1]) pen.box(x + s * (w / 2 - 0.1), y, 0.16, 0.2, h, 0.2, frame);
  for (const k of [0, sill, h - 0.2]) pen.box(x, y + k, 0.16, w, 0.22, 0.2, frame);
}

export const windows = [3.2, 14.3, 31.3, 42.4], columns = [0.95, 12, 33.6, length - 0.95];

function front(f, p) {
  const pen = wall(f, p, [length, 0], [0, 0]);
  bands(f, pen);
  for (const x of windows) slot(f, pen, x, soffit + 2.5, 3.6, top - soffit - 4.65, 2.4);
  // The upper floor rests on concrete posts whose heads step out to its edge.
  pen.box(pen.w / 2, soffit - 0.12, -2.1, pen.w, 0.14, 4.1, concrete);
  for (const x of columns) {
    pen.box(x, landing - 0.4, -2.9, 1.5, soffit - landing + 0.3, 2, concrete);
    if (far(f)) continue;
    pen.box(x, soffit - 1.5, -1.05, 1.5, 1.4, 1.9, concrete);
    if (near(f)) pen.form([[-1.95, soffit - 1.5], [-0.2, soffit - 1.5], [-1.95, soffit - 2.4]].map(([z, y]) => [x + 0.75, y, z]), 0, concrete, "side");
  }
  const base = offset(pen, 0, 0, -4);
  // Glazed bays on both sides of the oak entrance.
  for (const [from, to, door] of [[1.7, 11.25, true], [34.35, 43.9, false]]) {
    const w = to - from, x = (from + to) / 2, h = soffit - landing;
    panel(base, x, landing, 0.08, w, h, frame);
    const lights = door ? [[from + 1.75, 3.1], [from + 6.45, 5.7]] : [[from + 2.45, 4.4], [from + 7.1, 4.4]];
    for (const [at, width] of lights) {
      panel(base, at, landing + 0.35, 0.13, width, 1.9, 0x3a474b);
      if (near(f)) base.glass(at, landing + 2.75, 0.13, width, h - 5.1);
      else panel(base, at, landing + 2.75, 0.13, width, h - 5.1, glass);
      panel(base, at, landing + h - 2, 0.13, width, 1.6, glass);
    }
  }
  const from = 12.75, to = 32.85, bays = [4.7, 3.75, 3.55, 3.75, 4.35], h = soffit - landing;
  panel(base, (from + to) / 2, landing, 0.1, to - from, h, screen);
  let left = from;
  bays.forEach((w, i) => {
    const x = left + w / 2, door = i === 1 || i === 3;
    left += w;
    panel(base, x, landing + 7.75, 0.16, w - 0.55, 1.15, glass);
    if (near(f)) base.glass(x, landing + 3.1, 0.16, w - (door ? 1.15 : 0.55), 4.1);
    else panel(base, x, landing + 3.1, 0.16, w - (door ? 1.15 : 0.55), 4.1, glass);
    panel(base, x, landing + 0.6, 0.16, w - (door ? 1.15 : 0.55), 1.75, 0x46483f);
    if (!near(f)) return;
    if (i) base.box(left - w, landing, 0.2, 0.32, h, 0.3, oak);
    if (door) {
      for (const s of [-1, 1]) panel(base, x + s * (w / 2 - 0.3), landing + 0.1, 0.2, 0.08, 7.3, dark);
      base.box(x + (i === 1 ? 1 : -1) * (w / 2 - 0.55), landing + 2.7, 0.35, 0.16, 0.9, 0.3, 0xb9bbb8);
    }
  });
  if (far(f)) return;
  for (const y of [7.35, 9.05]) base.box((from + to) / 2, landing + y, 0.18, to - from, 0.35, 0.24, oak);
  base.box(23.6, landing + 9.25, 0.32, 6, 1.45, 0.18, dark);
  if (near(f)) {
    for (const y of [9.33, 10.57]) panel(base, 23.6, landing + y, 0.43, 5.7, 0.05, 0xc9a75c);
    base.sign(23.6, landing + 9.9, 0.44, 5.2, 0.6, "CURRIER HOUSE", null, 0xe2c27a, 0, 0, 0);
    base.sign(23.6, landing + 9.45, 0.44, 3.8, 0.34, "64 LINNAEAN STREET", null, 0xe2c27a, 0, 0, 0);
    for (const x of [15.5, 31]) base.box(x, soffit - 0.55, 1.6, 1.1, 0.4, 0.6, dark);
  }
}

function approach(f, p) {
  const pen = wall(f, p, [length, 0], [0, 0]);
  // Brick landing and stone steps, between the garden walls on the City map.
  pen.box(23.05, -2, 2.3, 29.3, 2 + landing, 13, paving);
  pen.box(4.2, -2, -0.2, 8.4, 2 + landing - 0.02, 8, paving);
  pen.box(47.6, -2, 0.9, 19.8, 2 + landing - 0.02, 10.2, paving);
  for (let i = 0; i < 4; i++) pen.box(23.05, -2.4, 9.35 + i * 1.15, 29.3, 3.2 - i * 0.52, 1.15, i % 2 ? curb : 0xa39d92);
  p.apron([[37.2, 12], [7.9, 12], [7.9, 17], [37.2, 17]].map(([s, n]) => spot(f, s, n)), paving);
  if (far(f)) return;
  pen.box(3.9, -2, 10.3, 7, 2.3, 9.6, 0x5a4534);
  for (let i = 0; i < 14; i++) {
    const x = -7.4 + (i % 7) * 2.3, z = i < 7 ? 7 : 10.4, k = ((i * 7) % 5) / 5;
    pen.box(x, -0.4, z, 2.7, 2 + k * 1.1, 2.6, shrub[i % 3], 0, i * 0.7);
  }
  if (!near(f)) return;
  // Handrails follow the steps.
  for (const x of [9, 23]) {
    for (const [z, y] of [[8.4, landing], [13.4, -0.9]]) pen.box(x, y, z, 0.14, 3, 0.14, iron);
    pen.form([[x, landing + 2.85, 8.4], [x, 1.95, 13.4], [x, 2.15, 13.4], [x, landing + 3.05, 8.4]], 0, iron, "side");
    pen.form([[x + 0.12, landing + 2.85, 8.4], [x + 0.12, landing + 3.05, 8.4], [x + 0.12, 2.15, 13.4], [x + 0.12, 1.95, 13.4]], 0, iron, "side");
  }
  // Benches beneath the overhang, on the right.
  for (const x of [38.8, 47.6]) {
    pen.box(x, landing + 1.35, 0.2, 5.4, 0.16, 1.5, oak);
    pen.box(x, landing + 1.8, -0.55, 5.4, 1.1, 0.16, oak);
    for (const s of [-1, 1]) { pen.box(x + s * 2.6, landing, 0.2, 0.14, 2.1, 1.5, iron); }
  }
  // House banner on its lamp post.
  pen.box(6.8, -1, 13.6, 0.42, 15.5, 0.42, iron);
  pen.box(8.3, 8.6, 13.6, 2.5, 5, 0.1, 0x1f7a72);
  for (const z of [13.67, 13.53]) panel(pen, 8.3, 9.6, z, 1.4, 1.9, 0xb23a35);
  panel(pen, 8.3, 10.6, 13.7, 1.4, 0.5, dark);
  pen.sign(8.3, 12.85, 13.67, 2.1, 0.5, "CURRIER", null, 0x12312f, 0, 0, 0);
  pen.sign(8.3, 12.25, 13.67, 1.6, 0.5, "HOUSE", null, 0x12312f, 0, 0, 0);
}

function sides(f, p) {
  // Returns beside the front, with a full-height slit of glass in each corner.
  for (const [from, to] of [[[length, -12.5], [length, 0]], [[0, 0], [0, -12.5]]]) bands(f, wall(f, p, from, to));
  for (const [from, to] of [[[48.2, -12.5], [length, -12.5]], [[0, -12.5], [-3.1, -12.5]]]) {
    const pen = wall(f, p, from, to);
    bands(f, pen, { w: pen.w - 0.3 });
    slot(f, pen, pen.w / 2, soffit + 2.5, pen.w - 0.3, top - soffit - 4.65);
    slot(f, pen, pen.w / 2, landing, pen.w - 0.3, soffit - landing - 0.1);
  }
  const plain = [[[58.4, -10.7], [48.2, -10.7]], [[-3.1, -10.4], [-13.5, -10.4]], [[48.2, -10.7], [48.2, -12.5]], [[-3.1, -12.5], [-3.1, -10.4]]];
  for (const [from, to] of plain) bands(f, wall(f, p, from, to));
  // These walls are not in any photograph checked.
  const guessed = [
    [[58.4, -41.2], [58.4, -10.7], [4, 15.2, 26.5]],
    [[-13.5, -10.4], [-13.5, -40.9], [4, 15.2, 26.5]],
    [[48.2, -41.2], [58.4, -41.2], []],
    [[-13.5, -40.9], [-4.8, -40.9], []],
    [[-4.8, -40.9], [-4.8, -50.5], []],
    [[48.2, -50.5], [48.2, -41.2], []],
  ];
  for (const [from, to, slots] of guessed) {
    const pen = wall(f, p, from, to);
    bands(f, pen);
    for (const x of slots) {
      slot(f, pen, x, soffit + 2.5, 3.4, top - soffit - 4.65);
      slot(f, pen, x, 2.2, 3.4, soffit - 2.3);
    }
  }
  const back = wall(f, p, [-4.8, -50.5], [48.2, -50.5]);
  bands(f, back, { floor: false });
  for (const x of [8, 20.3, 32.7, 45]) slot(f, back, x, soffit + 3.3, 3.4, top - soffit - 5.45);
  // The low link: glass between brick piers under one concrete edge.
  for (const [from, to] of [[[48.3, -102.6], [48.3, -50.5]], [[-4.8, -50.5], [-4.8, -102.6]]]) {
    const pen = wall(f, p, from, to);
    bands(f, pen, { high: low, floor: false });
    for (let i = 0; i < 5; i++) slot(f, pen, 5.2 + i * 10.4, 1.6, 6.4, low - 3.8, 2.2);
  }
  for (const [from, to] of [[[49.6, -113.5], [49.6, -102.6]], [[-5.4, -102.6], [-5.4, -113.5]], [[-5.4, -113.5], [49.6, -113.5]]])
    bands(f, wall(f, p, from, to), { high: low, floor: false });
}

function roof(f, p) {
  const pen = wall(f, p, [length, 0], [0, 0]), x = length - 16.7, z = -24.3;
  pen.box(x, top - 0.1, z, 14.4, 1.3, 14.4, shade);
  if (far(f)) return pen.box(x, top + 1.2, z, 13, 1.6, 13, 0xd5dbdc);
  for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) {
    const X = x - 5.1 + i * 3.4, Z = z - 5.1 + k * 3.4;
    pen.box(X, top + 1.2, Z, 3.1, 0.9, 3.1, 0xe4e7e5);
    pen.box(X, top + 2.1, Z, 2, 0.8, 2, 0xc3ced2);
  }
}

export function drawCurrier(f, p) {
  if (f.row !== 17012) return false;
  if (!f.front) return true;
  front(f, p);
  approach(f, p);
  sides(f, p);
  roof(f, p);
  return true;
}
