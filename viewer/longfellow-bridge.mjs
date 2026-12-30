// Longfellow Bridge between Main Street and Charles Circle.
// Station s runs from Cambridge toward Boston, and positive offsets face
// downstream. Deck heights, piers, towers, turrets and rails follow 2021 USGS
// lidar. The stonework, ironwork and lamps follow photographs taken from the
// river path in December 2026. See walk/LONGFELLOW-BRIDGE.md.
import * as T from "three";
import { kit as solids } from "./bu-bridge.mjs";
import { crossing, floor, run, wall } from "./river-spans.mjs";

export const HALF = 53;
const from = -200;
export const longfellow = crossing({
  name: "Longfellow Bridge",
  course: "Longfellow",
  start: [8950, -5855],
  axis: [0.99522943, -0.0975622],
  right: -HALF,
  left: HALF,
  open: [-52, 1862],
  // Median deck return every 25 ft.
  level: {
    from,
    step: 25,
    heights: [
      12.4, 13.1, 13.7, 14.4, 15.1, 16, 16.9, 17.9, 18.8, 19.5, 20.2, 20.9, 21.6, 22.3, 23, 23.8, 24.6, 25.4, 26, 26.8, 27.6,
      28.3, 29.1, 29.8, 30.5, 31.3, 32, 32.8, 33.6, 34.3, 35, 35.8, 36.5, 37.2, 37.8, 38.4, 39, 39.5, 39.9, 40.3, 40.6, 40.9,
      41.1, 41.4, 41.5, 41.6, 41.6, 41.7, 41.7, 41.6, 41.5, 41.3, 41.1, 40.9, 40.6, 40.3, 39.8, 39.4, 38.9, 38.4, 37.7, 37.1,
      36.4, 35.7, 34.9, 34.2, 33.4, 32.7, 31.9, 31.2, 30.4, 29.7, 28.9, 28.2, 27.4, 26.6, 25.9, 25.2, 24.4, 23.7, 22.9, 22.2,
      21.5, 20.7, 19.9,
    ],
  },
  // Memorial Drive dips below the approach. The coarse ground grid misses it.
  cuts: [{ from: -10, to: 175, level: 2.4 }],
});

// Rails beside Memorial Drive, upstream then downstream, from the City's fence
// lines. The green rail stands at the water, and the old pipe rail at the bank.
const rails = {
  water: [
    [[160, -84], [159, -100], [158, -111], [154, -132], [151, -144], [148, -157], [139, -184], [124, -219], [108, -249], [91, -276], [73, -299], [46, -328], [22, -350]],
    [[161, 78], [161, 126], [162, 168]],
  ],
  bank: [[[119, -88], [119, -92], [115, -118], [110, -136], [105, -157], [97, -178], [86, -205], [76, -223]]],
};
export const pathWidth = 11;
// The low rail at the curb runs along the landward side of the path.
const inland = (line) =>
  line.map(([s, o], i) => {
    const [a, b] = line[Math.max(0, i - 1)],
      [c, d] = line[Math.min(line.length - 1, i + 1)],
      k = Math.hypot(c - a, d - b) * Math.sign(d - b);
    return [s - ((d - b) / k) * pathWidth, o + ((c - a) / k) * pathWidth];
  });
const railLines = [...rails.water, ...rails.bank, ...rails.water.map(inland)];
const onRail = (s, o) =>
  railLines.some((line) => {
    for (let i = 1; i < line.length; i++) {
      const [a, b] = line[i - 1],
        u = line[i][0] - a,
        v = line[i][1] - b,
        t = Math.max(0, Math.min(1, ((s - a) * u + (o - b) * v) / (u * u + v * v)));
      if (Math.hypot(s - a - u * t, o - b - v * t) < 4) return true;
    }
    return false;
  });
const { over } = longfellow;
longfellow.over = (terrain) => {
  const top = over(terrain),
    { covers } = top;
  // These rails replace the City's plain fences on the same lines.
  top.covers = (x, y) => covers(x, y) || (!!terrain.enabled && !!terrain.raised && onRail(...longfellow.station(x, y)));
  return top;
};
// Keeps the drawn woods on the Boston bank off the deck.
export const clearing = (x, y, r = 0) => {
  const [s, o] = longfellow.station(x, y);
  return s > 1500 && s < 1960 + r && Math.abs(o) < HALF + 14 + r;
};

// Middle and width of each river pier. The fifth and sixth carry the towers.
export const piers = [
  [204, 12], [337, 14], [487, 16], [656, 21], [854, 54], [1095, 54], [1294, 21], [1463, 16], [1612, 14], [1746, 12],
];
const towered = ([, width]) => width > 50;
export const abutments = [[45, 90], [1860, 1899]];
// The spans meet these faces. Crowns sit just below the deck beams, and the
// rises are by eye.
export const arches = (() => {
  const faces = [abutments[0][1], ...piers.flatMap(([s, w]) => [s - w / 2, s + w / 2]), abutments[1][0]];
  return Array.from({ length: 11 }, (_, i) => {
    const a = faces[2 * i],
      b = faces[2 * i + 1],
      crown = longfellow.deckLevel((a + b) / 2) - 5;
    return { a, b, crown, foot: Math.max(4, crown - (b - a) * 0.145) };
  });
})();
export const turrets = [65, 1884.5].flatMap((s) => [[s, 67], [s, -67]]);

// The published train line wanders across a roadway here. Center each direction
// on its own track, keeping right. `onDeck` marks points that need no
// estimated height, because the raised deck already carries them.
export const TRACK = 6.3;
export function seatTrack(line) {
  const at = line.map(([x, y]) => longfellow.station(x, y));
  const onDeck = at.map(([s, o]) => s > from - 30 && s < longfellow.to + 40 && Math.abs(o) < HALF);
  const seated = line.map((p, i) => {
    if (!onDeck[i]) return p;
    const other = onDeck[i + 1] ? i + 1 : onDeck[i - 1] ? i - 1 : -1;
    if (other < 0) return p;
    const toBoston = (at[other][0] - at[i][0]) * (other - i) > 0;
    return longfellow.place(at[i][0], toBoston ? -TRACK : TRACK);
  });
  return { line: seated, onDeck };
}

// The City's street line follows the tracks. Guided walks take the roadway beside
// them instead. Moving the shared corner also stops a turn from the deck onto
// Memorial Drive, which passes below without a junction.
export const ROADWAY = 27;
export function besideTracks(paths) {
  return paths.map((path) => {
    const [name, line] = path;
    if (name !== "Longfellow Bridge" && name !== "Main St") return path;
    const at = [];
    for (let i = 0; i < line.length; i += 2) at.push(longfellow.station(line[i] / 10, line[i + 1] / 10));
    if (!at.some(([s, o]) => s > 0 && s < longfellow.to && Math.abs(o) < HALF)) return path;
    const out = [];
    at.forEach(([s, o], i) => {
      // The line leaves the middle of Main Street just before the tracks begin.
      const near = s < 0 && at[i - 1]?.[0] > 0;
      if (near) out.push(...longfellow.place(s + 12, ROADWAY));
      out.push(...(s > 0 ? longfellow.place(s, ROADWAY) : [line[2 * i] / 10, line[2 * i + 1] / 10]));
      if (s < 0 && at[i + 1]?.[0] > 0) out.push(...longfellow.place(s + 12, ROADWAY));
    });
    return path.with(1, out.map((v) => Math.round(v * 10)));
  });
}

const WEST = -57.5,
  EAST = 1900;
// Splits a mapped surface into the part on the deck and the part on Memorial
// Drive below it. `kind` is "area", "line" or "paint". Coordinates are tenths
// of a foot. Null means that nothing here passes below the bridge.
const splits = new WeakMap();
export function belowLongfellow(shape, kind = "area") {
  if (!splits.has(shape)) splits.set(shape, split(shape, kind));
  return splits.get(shape);
}
function split(shape, kind) {
  const rings = kind === "line" ? [shape] : shape;
  const [x, y] = rings[0];
  if (Math.abs(x / 10 - 9400) > 2600 || Math.abs(y / 10 + 5900) > 1600) return null;
  let s0 = Infinity, s1 = -Infinity, o0 = Infinity, o1 = -Infinity;
  for (const ring of rings)
    for (let i = 0; i < ring.length; i += 2) {
      const [s, o] = longfellow.station(ring[i] / 10, ring[i + 1] / 10);
      s0 = Math.min(s0, s);
      s1 = Math.max(s1, s);
      o0 = Math.min(o0, o);
      o1 = Math.max(o1, o);
    }
  // Short walks beside the parapet lead down the bank.
  if (s0 > -72 && s1 < 50 && (o0 > 50 || o1 < -50)) return { up: [], down: [shape] };
  if (s1 <= WEST || s0 >= EAST || o0 > HALF + 6 || o1 < -HALF - 6) return null;
  // The City draws the deck's own pavement in long strips.
  if (kind === "area" ? s1 - s0 > 300 && s0 > WEST - 3 : kind === "paint" && s1 - s0 >= o1 - o0) return null;
  if (s0 >= WEST) return { up: [], down: [shape] };
  const part = (sign) => {
    const cut = rings.map((ring) => clip(ring, sign, kind !== "line"));
    return kind === "line" ? cut.filter((r) => r.length >= 4) : cut[0].length < 6 ? [] : [cut.filter((r) => r.length >= 6)];
  };
  return { up: part(-1), down: part(1) };
}
// The part of a ring or line on one side of the first span.
function clip(ring, sign, closed) {
  const out = [],
    n = ring.length;
  const at = (i) => sign * (longfellow.station(ring[i] / 10, ring[i + 1] / 10)[0] - WEST);
  for (let i = 0; i < n; i += 2) {
    const d = at(i);
    if (d >= 0) out.push(ring[i], ring[i + 1]);
    const j = i + 2 < n ? i + 2 : closed ? 0 : -1;
    if (j < 0) continue;
    const e = at(j);
    if (d >= 0 !== e >= 0) {
      const t = d / (d - e);
      out.push(ring[i] + (ring[j] - ring[i]) * t, ring[i + 1] + (ring[j + 1] - ring[i + 1]) * t);
    }
  }
  return out;
}

const granite = 0xa39d93,
  graniteLight = 0xb1aba0,
  graniteDark = 0x8b867d,
  wet = 0x6f695f,
  olive = 0x6c6044,
  oliveDark = 0x4e4531,
  steel = 0x575d59,
  steelDark = 0x343a39,
  soffit = 0x2b302f,
  iron = 0x23211d,
  slot = 0x2d2c2a,
  glow = 0xe9dfc2;

// An eight-sided course of stone from h to k.
function course({ quad }, s, o, h, k, r, q, color, shade = color) {
  const n = 8,
    at = (i, w) => {
      const t = ((i + 0.5) * 2 * Math.PI) / n;
      return [s + w * Math.cos(t), o + w * Math.sin(t)];
    };
  for (let i = 0; i < n; i++) {
    const [a, b] = at(i, r),
      [c, d] = at(i + 1, r),
      [e, f] = at(i + 1, q),
      [g, j] = at(i, q);
    quad([a, h, b], [c, h, d], [e, k, f], [g, k, j], i % 2 ? shade : color);
  }
}

// One of the four domed towers beside the center span.
function tower({ skin, solid, g }, s, o) {
  const h = g(s),
    out = Math.sign(o);
  const ring = (a, b, r, q = r, c = granite) => course(skin, s, o, h + a, h + b, r, q, c, graniteDark);
  ring(-1, 3.4, 12.6, 12.4, graniteLight);
  ring(3.4, 4.2, 12.4, 11.2, graniteLight);
  ring(4.2, 31.5, 11.2, 10.4);
  ring(31.5, 32.4, 10.4, 11.4, graniteLight);
  ring(32.4, 34.4, 11.4, 11.9, graniteLight);
  ring(34.4, 35, 12.4, 12.4, graniteLight);
  ring(35, 36.4, 12.4, 10, graniteLight);
  ring(36.4, 44.4, 10, 9.6);
  ring(44.4, 45.4, 9.6, 10.9, graniteLight);
  ring(45.4, 46.6, 10.9, 10.9, graniteLight);
  ring(46.6, 47.3, 10.9, 9.2, graniteLight);
  // The ribbed dome and its finial.
  const dome = [[47.3, 9.2], [49.6, 8.6], [51.8, 7.2], [53.6, 5.2], [54.9, 2.7], [55.4, 1.3], [56.6, 1.1]];
  for (let i = 1; i < dome.length; i++) ring(dome[i - 1][0], dome[i][0], dome[i - 1][1], dome[i][1], graniteLight);
  for (let k = 0; k < 8; k++) {
    const t = ((k + 0.5) * Math.PI) / 4,
      at = ([a, r]) => [s + r * Math.cos(t), h + a, o + r * Math.sin(t)];
    for (let i = 1; i < 5; i++) solid.beam(at(dome[i - 1]), at(dome[i]), 0.6, 0.5, graniteDark);
  }
  solid.ball(s, h + 57.4, o, 2.3, graniteLight);
  // Narrow windows, one above the other, on the four main faces.
  for (let k = 0; k < 4; k++) {
    const t = (k * Math.PI) / 2,
      c = Math.cos(t),
      n = Math.sin(t);
    const face = (a, b, r, w) => solid.block(s + c * r, o + n * r, h + a, h + b, c ? 0.5 : w, c ? w : 0.5, slot);
    const inner = Math.cos(Math.PI / 8);
    face(5.6, 9, 11.1 * inner, 1.7);
    face(25.4, 29.6, 10.65 * inner, 1.4);
    face(38, 42, 9.95 * inner, 1.4);
  }
  // Carved bosses stand on the corners above the base.
  for (let k = 0; k < 4; k++) {
    const t = ((2 * k + 1) * Math.PI) / 4,
      at = (r) => [s + r * Math.cos(t), o + r * Math.sin(t)];
    const [a, b] = at(12.6),
      [c, d] = at(14.3);
    solid.block(a, b, h + 11, h + 12.2, 2.4, 2.4, graniteDark);
    solid.ball(a, h + 13.4, b, 3, granite);
    solid.ball(c, h + 14, d, 1.7, graniteLight);
  }
  return out;
}

// A pier shaft with its capital, and the parapet above it.
function shaft({ solid, g }, s, o, width, foot) {
  const out = Math.sign(o),
    h = g(s);
  solid.block(s, o - out * 1.5, foot, h - 2.2, width, 8.4, granite);
  for (let y = foot + 2.1; y < h - 4; y += 2.1) solid.block(s, o - out * 1.5, y, y + 0.1, width + 0.08, 8.48, graniteDark);
  solid.block(s, o - out * 1.3, h - 2.2, h - 1.1, width + 1.2, 9.4, graniteLight);
  solid.block(s, o - out * 1.3, h - 1.1, h - 0.1, width + 2, 10, graniteDark);
  solid.block(s, o + out * 1.4, h - 0.1, h + 3.5, width + 0.6, 2.2, granite);
  solid.block(s, o + out * 1.4, h + 3.5, h + 4.2, width + 1.4, 3, graniteLight);
  for (const e of [-1, 1]) solid.block(s + (e * (width - 1)) / 2, o - out * 1.9, h - 0.1, h + 4.2, 1.8, 4.6, graniteLight);
  // A scroll hangs below the capital on the outer face.
  solid.block(s, o + out * 2.9, h - 6.8, h - 2.2, Math.min(5, width * 0.4), 0.7, graniteLight);
}

// The rounded stone nose that parts the current at an ordinary pier.
function cutwater({ skin }, s, out, width) {
  const R = width / 2 + 4.5,
    n = 10,
    m = 5,
    top = 11.4 + width * 0.18,
    start = HALF + 2;
  const at = (i, j) => {
    const t = (Math.PI * i) / n,
      p = (Math.PI / 2) * (j / m);
    return [s - R * Math.cos(t) * Math.cos(p), 2.5 + (top - 2.5) * Math.sin(p), out * (start + 19 * Math.sin(t) * Math.cos(p))];
  };
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < m; j++) skin.quad(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1), j % 2 ? granite : graniteLight);
    const a = at(i, 0),
      b = at(i + 1, 0);
    skin.quad([a[0], -5, a[2]], [b[0], -5, b[2]], [b[0], -1.4, b[2]], [a[0], -1.4, a[2]], wet);
    skin.quad([a[0], -1.4, a[2]], [b[0], -1.4, b[2]], b, a, graniteDark);
  }
}

// The two great piers come to a point, with a carved ship's prow on each end.
export const prow = [[-26, 50], [-24, 72], [-13, 84], [-4, 88.5], [4, 88.5], [13, 84], [24, 72], [26, 50]];
function shipPier({ skin, solid, g }, s, out) {
  const h = g(s),
    levels = [
      [-5, 1.05, wet],
      [-1.2, 1.045, graniteDark],
      [2.5, 1.04, granite],
      [3, 1, granite],
      [h - 5, 0.985, graniteLight],
      [h - 4.2, 1.02, graniteDark],
      [h - 3, 1.02, granite],
      [h + 3.4, 0.985, graniteLight],
      [h + 4.1, 1.005, graniteLight],
    ];
  const at = ([a, o], [y, k]) => [s + a * k, y, out * (50 + (o - 50) * k)];
  for (let i = 1; i < prow.length; i++) {
    for (let j = 1; j < levels.length; j++)
      skin.quad(at(prow[i - 1], levels[j - 1]), at(prow[i], levels[j - 1]), at(prow[i], levels[j]), at(prow[i - 1], levels[j]), levels[j - 1][2]);
    // Deck of the outlook, its low wall, and the coping.
    const [a, b] = prow[i - 1],
      [c, d] = prow[i];
    const p = (x, o, y) => [s + x, y, out * o];
    skin.quad(p(0, 50, h + 0.15), p(a, b, h + 0.15), p(c, d, h + 0.15), p(c, d, h + 0.15), 0xb4aea4);
    solid.beam(p(a * 0.97, b - 0.6, h + 1.8), p(c * 0.97, d - 0.6, h + 1.8), 1.5, 3.6, granite);
    solid.beam(p(a * 0.97, b - 0.6, h + 3.9), p(c * 0.97, d - 0.6, h + 3.9), 2.2, 0.6, graniteLight);
  }
  // The prow: a rising keel, shields along each side, and a figurehead.
  const o = (d) => out * d;
  for (const [low, high, reach, wide] of [
    [h - 25, h - 19, 90, 5], [h - 19, h - 16.4, 95, 4.6], [h - 16.4, h - 13.6, 92.5, 5.6], [h - 13.6, h - 8, 90.6, 7],
    [h - 8, h - 1, 89.6, 8.4], [h - 1, h + 3.8, 88.9, 7],
  ]) solid.block(s, o(reach - 5), low, high, wide, 10, low === h - 19 ? graniteLight : granite);
  solid.rod([s, h - 18.4, o(91)], [s, h - 14.4, o(97)], 2, graniteLight);
  solid.ball(s, h - 13.8, o(97.2), 2.8, graniteLight);
  for (const e of [-1, 1])
    for (let i = 0; i < 4; i++) solid.ball(s + e * (4.4 + i * 2.6), h - 12.4 + (i % 2), o(88.6 - i * 2), 2.8, i % 2 ? graniteDark : graniteLight);
  solid.ball(s, h - 6, o(91), 4.4, graniteLight);
  for (const e of [-1, 1]) solid.rod([s + e * 1.2, h - 4, o(90.4)], [s + e * 4.6, h + 2, o(88)], 1.4, graniteDark);
}

// A stair turret on each corner, with steps from the walk to the riverside.
function turret({ skin, solid, g, ground }, s, o) {
  const out = Math.sign(o),
    h = g(s),
    foot = ground(s, o) - 2;
  const ring = (a, b, r, q = r, c = granite) => course(skin, s, o, a, b, r, q, c, graniteDark);
  ring(foot, h - 6, 9.2, 9, graniteDark);
  ring(h - 6, h - 5.2, 9.7, 9.7, graniteLight);
  ring(h - 5.2, h + 19.4, 9, 8.6);
  ring(h + 19.4, h + 20.4, 8.6, 9.4, graniteLight);
  ring(h + 20.4, h + 22.4, 9.4, 9.4, graniteLight);
  ring(h + 22.4, h + 23.4, 10.6, 10.6, graniteLight);
  ring(h + 23.4, h + 24, 10.6, 9.6, graniteLight);
  ring(h + 24, h + 27.8, 9.6, 1.1, graniteLight);
  solid.rod([s, h + 27.6, o], [s, h + 28.6, o], 1.2, granite);
  solid.ball(s, h + 29.3, o, 2, graniteLight);
  const face = out * 9 * Math.cos(Math.PI / 8);
  solid.block(s, o + face, h - 5.2, h + 2.6, 3.6, 0.5, iron);
  solid.block(s, o + face * 0.98, h + 13.4, h + 18, 1.3, 0.6, slot);
  for (const e of [-1, 1]) solid.block(s + e * 8.2, o, h + 13.4, h + 18, 0.6, 1.3, slot);
  // The landing by the door, the flight up to the sidewalk, and the steps down.
  const landing = h - 5.4,
    base = ground(s, out * 94);
  solid.block(s + 4, out * 79, base - 2, landing, 26, 7.6, granite);
  const rise = 10;
  for (let i = 0; i < rise; i++) {
    const w = 78 - (i + 0.5) * 2.4;
    solid.block(s + 15, out * w, landing - 2, landing + ((i + 1) * (g(s + 15) + 0.2 - landing)) / rise, 6, 2.45, i % 2 ? granite : graniteLight);
  }
  const steps = Math.max(2, Math.round((landing - base) / 0.6));
  for (let i = 0; i < steps; i++) solid.block(s, out * (83.4 + i * 1.15), base - 2, landing - ((i + 1) * (landing - base)) / (steps + 1), 8, 1.2, i % 2 ? granite : graniteLight);
  const end = 83 + steps * 1.15;
  for (const e of [-1, 1]) {
    solid.beam([s + e * 4.8, landing + 1.2, out * 82.6], [s + e * 4.8, base + 2.6, out * end], 1.4, 3.4, granite);
    solid.beam([s + e * 4.8, landing + 3.1, out * 82.6], [s + e * 4.8, base + 4.5, out * end], 1.9, 0.5, graniteLight);
    lantern(solid, s + e * 6.8, out * (end - 1), ground(s + e * 6.8, out * (end - 1)), 11.5);
  }
  solid.beam([s + 18.8, landing + 1.6, out * 79], [s + 18.8, g(s) + 2.6, out * 55], 1.4, 4, granite);
  solid.beam([s + 18.8, landing + 3.8, out * 79], [s + 18.8, g(s) + 4.8, out * 55], 1.9, 0.5, graniteLight);
}

function lantern({ rod, block, ball }, s, o, h, tall) {
  rod([s, h, o], [s, h + 1.6, o], 1.2, iron);
  rod([s, h + 1.6, o], [s, h + tall, o], 0.42, iron);
  block(s, o, h + tall, h + tall + 2.4, 1.15, 1.15, glow);
  for (const a of [-0.6, 0.6]) for (const b of [-0.6, 0.6]) rod([s + a * 0.8, h + tall - 0.2, o + b * 0.8], [s + a, h + tall + 2.5, o + b], 0.14, iron);
  rod([s, h + tall + 2.4, o], [s, h + tall + 2.8, o], 1.9, iron);
  rod([s, h + tall + 2.8, o], [s, h + tall + 3.6, o], 0.9, iron);
  ball(s, h + tall + 3.9, o, 0.5, iron);
}

// Slender poles beside the tracks reach out over each roadway.
function pole({ rod, ball }, s, o, h) {
  const out = Math.sign(o);
  rod([s, h, o], [s, h + 3, o], 0.8, iron);
  rod([s, h + 3, o], [s, h + 27, o], 0.4, iron);
  rod([s, h + 24.6, o], [s, h + 25.4, o + out * 6.6], 0.24, iron);
  rod([s, h + 22.4, o], [s, h + 24.9, o + out * 3], 0.16, iron);
  rod([s, h + 25.4, o + out * 6.6], [s, h + 23.6, o + out * 6.6], 0.2, iron);
  rod([s, h + 23.8, o + out * 6.6], [s, h + 22.8, o + out * 6.6], 1.3, iron);
  ball(s, h + 22.7, o + out * 6.6, 0.95, glow);
}

// The iron balustrade: pierced circles between turned balusters.
function balustrade(group, g, runs) {
  let map = null;
  if (typeof document !== "undefined") {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 256;
    const c = canvas.getContext("2d");
    c.clearRect(0, 0, 256, 256);
    c.fillStyle = c.strokeStyle = "#ffffff";
    for (const [y, height] of [[0, 26], [74, 13], [222, 34]]) c.fillRect(0, y, 256, height);
    c.lineWidth = 9;
    for (let i = 0; i < 4; i++) {
      const x = 32 + i * 64;
      c.beginPath();
      c.arc(x, 50, 19, 0, 7);
      c.stroke();
      c.fillRect(x - 36, 20, 8, 60);
      for (const d of [-16, 16]) {
        c.fillRect(x + d - 5, 84, 10, 140);
        c.beginPath();
        c.ellipse(x + d, 178, 10, 26, 0, 0, 7);
        c.fill();
        c.fillRect(x + d - 9, 112, 18, 8);
      }
    }
    map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    map.wrapS = T.RepeatWrapping;
    map.anisotropy = 8;
  }
  const pos = [], uv = [], ix = [];
  for (const [a, b, o] of runs) {
    const n = Math.max(1, Math.round((b - a) / 9));
    for (let i = 0; i <= n; i++) {
      const s = a + ((b - a) * i) / n;
      pos.push(s, g(s) + 0.4, -o, s, g(s) + 3.9, -o);
      uv.push(s / 4, 0, s / 4, 1);
      if (i) {
        const j = pos.length / 3 - 4;
        ix.push(j, j + 2, j + 3, j, j + 3, j + 1);
      }
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geometry.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geometry.setIndex(ix);
  geometry.computeVertexNormals();
  const mesh = new T.Mesh(geometry, new T.MeshLambertMaterial({ color: olive, map, alphaTest: map ? 0.42 : 0, side: T.DoubleSide }));
  mesh.name = "Longfellow Bridge balustrade";
  mesh.receiveShadow = true;
  group.add(mesh);
}

// Resamples a line of corner points every few feet.
function* paces(line, step) {
  for (let i = 1; i < line.length; i++) {
    const [a, b] = line[i - 1],
      [c, d] = line[i],
      n = Math.max(1, Math.round(Math.hypot(c - a, d - b) / step));
    for (let k = i > 1 ? 1 : 0; k <= n; k++) yield [a + ((c - a) * k) / n, b + ((d - b) * k) / n];
  }
}

// The concrete path under the first arch, with its rails.
function riverside({ skin, solid, ground }, metal) {
  const green = 0x1f5a41,
    concrete = 0xa79c86;
  const along = (line, step, paint) => {
    let last;
    for (const p of paces(line, step)) {
      if (last) paint(last, p);
      last = p;
    }
  };
  const tube = ([a, b], [c, d], h, r, color) => metal.rod([a, ground(a, b) + h, b], [c, ground(c, d) + h, d], r, color);
  for (const line of rails.water) {
    const curbside = inland(line);
    const [outer, inner] = [line, curbside];
    for (let i = 1; i < outer.length; i++) {
      const n = Math.max(1, Math.round(Math.hypot(outer[i][0] - outer[i - 1][0], outer[i][1] - outer[i - 1][1]) / 8));
      const at = (l, k) => {
        const s = l[i - 1][0] + ((l[i][0] - l[i - 1][0]) * k) / n,
          o = l[i - 1][1] + ((l[i][1] - l[i - 1][1]) * k) / n;
        return [s, ground(s, o) + 0.72, o];
      };
      for (let k = 0; k < n; k++) skin.quad(at(outer, k), at(outer, k + 1), at(inner, k + 1), at(inner, k), 0xb0a792);
    }
    // Square posts on base plates, a broad top rail, and thin balusters.
    along(line, 8, ([a, b], [c, d]) => {
      solid.beam([a, ground(a, b) + 0.6, b], [c, ground(c, d) + 0.6, d], 1.1, 0.7, concrete);
      const h = ground(a, b) + 0.8;
      metal.block(a, b, h, h + 0.1, 0.95, 0.95, green);
      metal.block(a, b, h, h + 3.75, 0.42, 0.42, green);
      tube([a, b], [c, d], 4.25, 0.34, green);
      tube([a, b], [c, d], 1.15, 0.24, green);
      for (let k = 1; k < 16; k++) {
        const s = a + ((c - a) * k) / 16,
          o = b + ((d - b) * k) / 16,
          y = ground(a, b) + ((ground(c, d) - ground(a, b)) * k) / 16;
        metal.block(s, o, y + 1.15, y + 4.2, 0.07, 0.07, green);
      }
    });
    along(curbside, 6, ([a, b], [c, d]) => {
      solid.beam([a, ground(a, b) + 0.6, b], [c, ground(c, d) + 0.6, d], 1, 0.9, concrete);
      tube([a, b], [c, d], 2, 0.4, green);
      const h = ground(a, b) + 0.9;
      metal.block(a, b, h, h + 0.5, 0.7, 0.55, green);
      metal.block(a, b, h + 0.5, h + 1, 0.45, 0.4, green);
    });
  }
  // The same concrete runs on below the arch.
  for (let o = -84; o < 78; o += 9) {
    const at = (s, w) => [s, ground(s, w) + 0.72, w];
    skin.quad(at(149, o), at(160.5, o), at(160.5, o + 9), at(149, o + 9), 0xa89f8b);
  }
  for (const line of rails.bank)
    along(line, 8, ([a, b], [c, d]) => {
      metal.block(a, b, ground(a, b) - 0.5, ground(a, b) + 2.9, 0.4, 0.4, 0x5d3a2a);
      for (const h of [1.5, 2.7]) tube([a, b], [c, d], h, 0.3, h > 2 ? 0x74503d : 0x6a4231);
    });
  // Slim green path lights lean over the walk.
  for (const [s, o] of [[156, -118], [128, -208], [80, -288]]) {
    const h = ground(s, o);
    metal.rod([s, h, o], [s, h + 14.5, o], 0.34, 0x1c4232);
    metal.beam([s, h + 14.5, o], [s - 2.3, h + 14.7, o + 0.4], 0.6, 0.2, 0x20241f);
  }
  // The clearance sign hangs at the first arch, facing traffic from upstream.
  const [s, o] = [146, -59],
    h = ground(s, o);
  metal.rod([s, h, o], [s, h + 9.4, o], 0.2, 0x7b807c);
  return [s, h + 8, o - 0.2];
}
function clearance(group, [s, h, o]) {
  let map = null;
  if (typeof document !== "undefined") {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 256;
    const c = canvas.getContext("2d");
    c.translate(128, 128);
    c.rotate(Math.PI / 4);
    c.fillStyle = "#1d1d1b";
    c.fillRect(-90, -90, 180, 180);
    c.fillStyle = "#e79a2b";
    c.fillRect(-82, -82, 164, 164);
    c.rotate(-Math.PI / 4);
    c.fillStyle = "#1d1d1b";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = "700 56px Helvetica, Arial, sans-serif";
    c.fillText("11\u2032-0\u2033", 0, 2, 170);
    for (const d of [-1, 1]) {
      c.beginPath();
      c.moveTo(0, d * 84);
      c.lineTo(20, d * 58);
      c.lineTo(-20, d * 58);
      c.fill();
      c.fillRect(-6, d > 0 ? 40 : -60, 12, 20);
    }
    map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 8;
  }
  const mesh = new T.Mesh(new T.PlaneGeometry(4.2, 4.2), new T.MeshLambertMaterial({ color: map ? 0xffffff : 0xe79a2b, map, alphaTest: 0.5, side: T.DoubleSide }));
  mesh.name = "Longfellow Bridge clearance sign";
  mesh.position.set(s, h, -o);
  group.add(mesh);
}

function draw(kit) {
  const { group, solid, skin, g, ground } = kit,
    metal = solids(group);
  const start = -57,
    end = longfellow.to;
  floor(skin, longfellow, g, start, end, 38, 0x55565a, 0xb4b0a6, 12);
  skin.strip(from, end, -12.4, 12.4, (s) => g(s) + 0.12, (s) => g(s) + 0.12, 0x7b766e, 12);

  // Steel arches. The outer ribs carry closely spaced posts to the deck.
  for (const { a, b, foot, crown } of arches) {
    const mid = (a + b) / 2,
      half = (b - a) / 2,
      n = Math.max(12, 2 * Math.round(half / 7)),
      top = (s) => foot + (crown - foot) * (1 - ((s - mid) / half) ** 2);
    for (const o of [-51, -36, -22, -8, 8, 22, 36, 51]) {
      const outer = Math.abs(o) > 50,
        count = outer ? n : n / 2;
      for (let i = 0; i < count; i++) {
        const s = a + ((b - a) * i) / count,
          e = a + ((b - a) * (i + 1)) / count;
        metal.beam([s, top(s) - 1.5, o], [e, top(e) - 1.5, o], outer ? 1.5 : 1.1, 3, outer ? steel : steelDark);
        if (outer) for (const lift of [0.1, -3.1]) metal.beam([s, top(s) + lift, o], [e, top(e) + lift, o], 2.2, 0.35, steel);
      }
      const pitch = outer ? 5 : 15,
        posts = Math.round((b - a) / pitch);
      for (let i = 1; i < posts; i++) {
        const s = a + ((b - a) * i) / posts;
        if (g(s) - 3 - top(s) > 0.5) metal.block(s, o, top(s), g(s) - 2.8, 0.55, 0.9, steelDark);
        if (outer) metal.block(s, o, top(s) - 3, top(s), 0.4, 2, steelDark);
      }
    }
    skin.strip(a, b, -51, 51, (s) => g(s) - 1.6, (s) => g(s) - 1.6, soffit, 20);
  }
  // Level girders over the roadway between the abutment and Main Street.
  skin.strip(start, abutments[0][0], -51, 51, (s) => g(s) - 3.2, (s) => g(s) - 3.2, soffit, 20);
  for (const o of [-51, 51]) run(metal, g, start, abutments[0][0], o, -4.2, -1.4, 1.4, steelDark, 20);
  skin.quad([start, 4, -HALF], [start, 4, HALF], [start, g(start) - 0.4, HALF], [start, g(start) - 0.4, -HALF], graniteDark);

  const panels = [];
  for (const out of [-1, 1]) {
    const o = out * HALF,
      stops = [[-61, -53], abutments[0], ...piers.map(([s, w]) => [s - w / 2, s + w / 2]), abutments[1]];
    for (let i = 1; i < stops.length; i++) {
      const a = stops[i - 1][1],
        b = stops[i][0];
      panels.push([a, b, o]);
      run(metal, g, a, b, o, 3.9, 4.3, 0.75, olive, 14);
      run(metal, g, a, b, o, 0, 0.4, 0.8, olive, 14);
      for (let k = 1, n = Math.round((b - a) / 9); k < n; k++) {
        const s = a + ((b - a) * k) / n;
        metal.block(s, o, g(s), g(s) + 4.1, 0.55, 0.6, oliveDark);
      }
      // The bracketed cornice below the walk.
      run(metal, g, a, b, o - out * 0.1, -0.7, 0.05, 1.7, olive, 14);
      run(metal, g, a, b, o - out * 0.7, -2.7, -0.7, 0.9, olive, 14);
      run(metal, g, a, b, o - out * 0.5, -3.2, -2.7, 1.2, oliveDark, 14);
      for (let s = a + 1.2; s < b; s += 2.4) metal.block(s, o - out * 0.05, g(s) - 1.7, g(s) - 0.7, 0.7, 1.1, oliveDark);
    }
  }
  balustrade(group, g, panels);

  for (const spec of piers) {
    const [s, width] = spec;
    // The solid wall below the deck, across the full width.
    const top = g(s) - 1.7;
    solid.block(s, 0, -5, -1.2, width + 4, 2 * HALF, wet);
    solid.block(s, 0, -1.2, 4, width + 4, 2 * HALF, graniteDark);
    solid.block(s, 0, 4, top, width, 2 * HALF - 2, granite);
    for (const out of [-1, 1]) {
      if (towered(spec)) {
        shipPier(kit, s, out);
        tower(kit, s, out * 65.5);
      } else {
        cutwater(kit, s, out, width);
        shaft(kit, s, out * HALF, width, 2);
      }
    }
  }
  // Abutments, with a block at each end of the parapet.
  for (const [a, b] of abutments) {
    for (const o of [-HALF - 3, HALF + 3]) wall(skin, g, a, b, o, () => -4, granite, 0);
    for (const s of [a, b]) skin.quad([s, -4, -HALF - 3], [s, g(s) - 0.4, -HALF - 3], [s, g(s) - 0.4, HALF + 3], [s, -4, HALF + 3], granite);
    for (const out of [-1, 1]) {
      skin.quad([a, g(a) + 0.15, out * HALF], [a, g(a) + 0.15, out * (HALF + 3)], [b, g(b) + 0.15, out * (HALF + 3)], [b, g(b) + 0.15, out * HALF], 0xb4aea4);
      for (const s of [a + 2.2, b - 2.2]) {
        solid.block(s, out * (HALF + 1), g(s) - 0.2, g(s) + 3.8, 4.6, 4.6, granite);
        solid.block(s, out * (HALF + 1), g(s) + 3.8, g(s) + 4.6, 5.4, 5.4, graniteLight);
      }
    }
  }
  for (const [s, o] of turrets) turret(kit, s, o);
  // Where Main Street begins, stone walls line the rising approach.
  for (const out of [-1, 1]) {
    run(solid, g, from + 20, -57, out * (HALF + 0.6), -1, 2.9, 1.5, granite, 12);
    run(solid, g, from + 20, -57, out * (HALF + 0.6), 2.9, 3.4, 2.1, graniteLight, 12);
    solid.block(-57, out * HALF, g(-57) - 1, g(-57) + 4.2, 7, 3.4, granite);
    solid.block(-57, out * HALF, g(-57) + 4.2, g(-57) + 4.8, 7.8, 4.2, graniteLight);
  }

  // Two tracks on timber ties. Live trains lay their own rails over these.
  for (const t of [-TRACK, TRACK]) {
    for (const e of [-2.42, 2.42]) run(metal, g, from + 40, end, t + e, 0.3, 0.72, 0.24, 0x8a8178, 25);
    for (let s = from + 42; s < end; s += 3.6) solid.block(s, t, g(s) + 0.02, g(s) + 0.36, 0.75, 8.2, 0x4d443b);
  }

  // Low walls and rails keep traffic from the trains and the sidewalks.
  for (const o of [-12.9, 12.9]) {
    run(solid, g, from, end, o, 0, 1.7, 0.9, 0x9d988f, 18);
    run(metal, g, from, end, o, 2.75, 2.95, 0.22, iron, 18);
    run(metal, g, from, end, o, 2.2, 2.34, 0.14, iron, 18);
    for (let s = from; s <= end; s += 9) metal.block(s, o, g(s) + 1.6, g(s) + 2.95, 0.22, 0.22, iron);
  }
  for (const o of [-43, 38]) {
    for (const h of [1.05, 2]) run(metal, g, start, end, o, h - 0.18, h + 0.18, 0.4, 0x4a4b48, 18);
    for (let s = start; s <= end; s += 9) metal.block(s, o, g(s), g(s) + 2.1, 0.35, 0.35, 0x4a4b48);
  }

  // Pairs of lanterns mark the piers. Taller poles run beside the tracks.
  for (const spec of [...piers, [67, 44], [1880, 38]]) {
    const [s, width] = spec,
      gap = towered(spec) || width > 30 ? width / 2 - 3 : Math.max(3.6, width * 0.32);
    for (const out of [-1, 1]) for (const e of [-1, 1]) lantern(metal, s + e * gap, out * (HALF - 1.6), g(s) + 0.2, 11.6);
  }
  for (let i = 0, s = -30; s < end; s += 92, i++) for (const o of [-12.9, 12.9]) pole(metal, s + (o > 0 ? 24 : 0), o, g(s) + 1.7);
  clearance(group, riverside(kit, metal));
  metal.finish("Longfellow Bridge steel", {box: "iron", rod: "iron"});
}
export const longfellowBridge = (scene, terrain) => longfellow.build(scene, terrain, draw);
