// Union Boat Club's boathouse on the Charles River Esplanade.
// The state outline gives the plan and 2021 USGS lidar gives the roofs, dormers and chimney.
// Photographs guide the siding, doors, railing and colors. See boston/union-boathouse.md.
//
// Local feet: a runs north along the river front, d runs back from it, and h is a NAVD88 height.
import * as T from "three";

const ORIGIN = [10451.5, -7329.5], L = Math.hypot(17.5, 60.5), U = [17.5 / L, 60.5 / L];
export const place = (a, d) => [ORIGIN[0] + U[0] * a + U[1] * d, ORIGIN[1] + U[1] * a - U[0] * d];
export const station = (x, y) => {
  const e = x - ORIGIN[0], n = y - ORIGIN[1];
  return [e * U[0] + n * U[1], e * U[1] - n * U[0]];
};
// Open ground around the boathouse and down to its dock.
export const clearing = (x, y, r = 0) => {
  const [a, d] = station(x, y);
  return a > -42 - r && a < 78 + r && d > -70 - r && d < 88 + r;
};

export const GROUND = 5.1, DECK = 20.2, EAVE = 25.6, RIDGE = 37.5, REAR = 19.5;
export const roof = { a0: -3, a1: 66.5, d0: 17, d1: 63, r0: 19, r1: 44.5, mid: 40.3 };
export const chimney = { a: 48.5, d: 36.5, top: 42.5 };
export const bays = [10.5, 31.5, 52.5];

const SIDING = 0xa39d95, LAP = 0x827c74, TRIM = 0x7b7066, FASCIA = 0x6f6357, RAIL = 0xa38f77;
const DOOR = 0x7a3134, DOOR_DARK = 0x592526, GLASS = 0x35434a, SLATE = 0x5d6163, SLATE_LIGHT = 0x6c7072;
const BLUE = 0x2d55a5, BRICK = 0x8a4b3d, DECKING = 0xb8a793, WHITE = 0xe9e9e4;

export function unionBoathouse({ batch, kit, hazy, tops, detailed }) {
  const b = batch(false), k = kit(b), plain = { windows: false };
  const at = (a, d, h) => { const [x, y] = place(a, d); return [x, h, -y]; };
  const face = (points, hex) => k.face(points.map((p) => at(...p)), hex);
  const ring = (a0, a1, d0, d1) => [[a0, d0], [a1, d0], [a1, d1], [a0, d1]].flatMap((p) => place(...p));
  const box = (a0, a1, d0, d1, lo, hi, hex, top = hex) => k.prism(ring(a0, a1, d0, d1), lo, hi, hex, { ...plain, roof: top });
  // A wall frame: s runs along the wall, out is the distance in front of it.
  const wall = {
    west: (d) => (s, out, h) => [s, d - out, h],
    east: (d) => (s, out, h) => [s, d + out, h],
    south: (a) => (s, out, h) => [a - out, s, h],
    north: (a) => (s, out, h) => [a + out, s, h],
  };
  const panel = (w, s0, s1, lo, hi, out, hex) => face([w(s0, out, lo), w(s1, out, lo), w(s1, out, hi), w(s0, out, hi)], hex);
  // Lapped boards read as thin shadow lines.
  const siding = (w, s0, s1, lo, hi) => {
    if (detailed) for (let h = lo + 0.85; h < hi - 0.2; h += 0.85) panel(w, s0, s1, h - 0.1, h, 0.04, LAP);
    for (const s of [s0, s1 - 0.7]) panel(w, s, s + 0.7, lo, hi, 0.08, TRIM);
  };
  const window = (w, s, lo, width, height, frame = TRIM, lights = 2) => {
    panel(w, s - width / 2 - 0.45, s + width / 2 + 0.45, lo - 0.45, lo + height + 0.45, 0.12, frame);
    panel(w, s - width / 2, s + width / 2, lo, lo + height, 0.18, GLASS);
    if (!detailed) return;
    for (let i = 1; i < lights; i++) panel(w, s - width / 2 + width * i / lights - 0.12, s - width / 2 + width * i / lights + 0.12, lo, lo + height, 0.24, frame);
    panel(w, s - width / 2, s + width / 2, lo + height / 2 - 0.08, lo + height / 2 + 0.08, 0.24, frame);
  };
  // A flat shape under a shallow arch, drawn as upright slices.
  const arched = (w, s, width, lo, spring, rise, out, hex) => {
    const n = detailed ? 8 : 4, top = (t) => spring + rise * Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2));
    for (let i = 0; i < n; i++) {
      const p = i / n, q = (i + 1) / n, x = s + (p - 0.5) * width, y = s + (q - 0.5) * width;
      face([w(x, out, lo), w(y, out, lo), w(y, out, top(q)), w(x, out, top(p))], hex);
    }
  };

  // Boat bays below the deck, the taller clubhouse, and the low rear wing.
  box(0, 63.2, 0, 20, GROUND - 2, DECK, SIDING, DECKING);
  box(-0.4, 64, 19.6, 60.4, GROUND - 2, EAVE, SIDING);
  box(0.2, 63.7, 60.3, 80.1, GROUND - 2, REAR, SIDING, 0x565a5d);
  const west = wall.west(0), south = wall.south(0), north = wall.north(63.2), east = wall.east(80.1);
  siding(west, 0, 63.2, GROUND, DECK - 1.6);
  siding(south, 0, 19.6, GROUND, DECK - 1.6); siding(north, 0, 19.6, GROUND, DECK - 1.6);
  siding(wall.south(-0.4), 19.6, 60.4, GROUND, EAVE); siding(wall.north(64), 19.6, 60.4, GROUND, EAVE);
  siding(wall.west(19.6), 0, 64, DECK, EAVE); siding(wall.east(60.4), 0, 64, REAR, EAVE);
  siding(east, 0.2, 63.7, GROUND, REAR); siding(wall.south(0.2), 60.4, 80.1, GROUND, REAR); siding(wall.north(63.7), 60.4, 80.1, GROUND, REAR);
  box(-0.3, 63.9, 60.5, 80.6, REAR - 0.7, REAR + 0.2, FASCIA, 0x565a5d);
  for (const [w, s0, s1] of [[west, 0, 63.2], [south, 0, 19.6], [north, 0, 19.6], [wall.south(-0.4), 19.6, 60.4], [wall.north(64), 19.6, 60.4]]) panel(w, s0, s1, GROUND - 1, GROUND + 1.5, 0.1, TRIM);

  // Three red doors under shallow arches, each with a row of lights and a keystone.
  for (const s of bays) {
    arched(west, s, 10.6, GROUND, 14.9, 1.7, 0.16, TRIM);
    arched(west, s, 9.2, GROUND, 14.4, 1.4, 0.22, DOOR);
    box(s - 0.35, s + 0.35, -0.45, 0, 16.3, 18.3, TRIM);
    for (let i = 0; i < 5; i++) {
      const x = s - 3.6 + i * 1.8;
      panel(west, x - 0.65, x + 0.65, 12.4, 14.5, 0.28, GLASS);
      if (detailed) for (const [lo, hi] of [[5.6, 8.6], [9, 12]]) panel(west, x - 0.65, x + 0.65, lo, hi, 0.28, DOOR_DARK);
    }
  }

  // Deck edge, brackets, railing and the club shield.
  box(-0.9, 64.1, -0.9, 19.6, DECK - 1.5, DECK - 0.2, FASCIA, DECKING);
  box(-1.3, 64.5, -1.3, 19.6, DECK - 0.3, DECK + 0.25, TRIM, DECKING);
  if (detailed) {
    for (let s = 1.5; s < 63; s += 3) box(s, s + 0.55, -1.2, 0, DECK - 2.2, DECK - 1.5, FASCIA);
    for (let d = 2; d < 19; d += 3) for (const [p, q] of [[-1.2, 0], [63.2, 64.4]]) box(p, q, d, d + 0.55, DECK - 2.2, DECK - 1.5, FASCIA);
  }
  const railing = (p, q, posts) => {
    const mix = (t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], length = Math.hypot(q[0] - p[0], q[1] - p[1]);
    for (const h of [DECK + 0.75, DECK + 3.45]) k.bar(at(...p, h), at(...q, h), 0.34, RAIL);
    for (let i = 0; i <= posts; i++) {
      const [a, d] = mix(i / posts);
      box(a - 0.6, a + 0.6, d - 0.6, d + 0.6, DECK, DECK + 3.8, TRIM);
      box(a - 0.8, a + 0.8, d - 0.8, d + 0.8, DECK + 3.8, DECK + 4.05, TRIM);
    }
    const n = Math.round(length / (detailed ? 0.8 : 2.4));
    for (let i = 1; i < n; i++) k.bar(at(...mix(i / n), DECK + 0.75), at(...mix(i / n), DECK + 3.45), 0.24, RAIL);
  };
  railing([-0.3, -0.3], [26, -0.3], 3); railing([37, -0.3], [63.5, -0.3], 3);
  railing([-0.3, -0.3], [-0.3, 18.8], 2); railing([63.5, -0.3], [63.5, 18.8], 2);
  box(26, 37, -0.75, 0.15, DECK, DECK + 4.05, TRIM);
  for (const [grow, out, hex] of [[0.3, 0.82, DOOR_DARK], [0, 0.9, WHITE], [-0.45, 0.98, BLUE]]) {
    const shield = [[-1.4, 24.6], [1.4, 24.6], [1.5, 21.6], [0, 19.9], [-1.5, 21.6]].map(([s, h]) => [31.5 + s * (1 + grow / 1.5), 22.3 + (h - 22.3) * (1 + grow / 2.3)]);
    for (let i = 1; i < 4; i++) face([shield[0], shield[i], shield[i + 1]].map(([s, h]) => west(s, out, h)), hex);
  }
  k.bar(at(33.6, 1.2, DECK), at(33.6, 1.2, 54), 0.42, WHITE);

  // Hipped slate roof. The lidar gives the eaves, the ridge and both ends of the ridge.
  const { a0, a1, d0, d1, r0, r1, mid } = roof;
  const corners = [[a0, d0, EAVE], [a1, d0, EAVE], [a1, d1, EAVE], [a0, d1, EAVE]], p = [r0, mid, RIDGE], q = [r1, mid, RIDGE];
  face([corners[0], corners[1], q, p], SLATE); face([corners[2], corners[3], p, q], SLATE);
  face([corners[1], corners[2], q], SLATE_LIGHT); face([corners[3], corners[0], p], SLATE_LIGHT);
  face(corners, FASCIA);
  for (let i = 0; i < 4; i++) k.bar(at(...corners[i]), at(...corners[(i + 1) % 4]), 0.6, FASCIA);
  tops.push([ring(a0, a1, d0, d1), RIDGE], [ring(0, 63.2, 0, 17), DECK + 4], [ring(0.2, 63.7, 63, 80.1), REAR]);

  // Gabled dormers run back to meet the slope behind them.
  const dormer = (side, s, width, foot, eave, ridge) => {
    const w = wall[side]({ west: d0, east: d1, south: a0, north: a1 }[side]);
    const run = { west: mid - d0, east: d1 - mid, south: r0 - a0, north: a1 - r1 }[side];
    const back = (h) => -run * (h - EAVE) / (RIDGE - EAVE), half = width / 2, over = half + 0.7, drop = (ridge - eave) * 0.7 / half;
    face([w(s - half, 0, foot), w(s + half, 0, foot), w(s + half, 0, eave), w(s - half, 0, eave)], SIDING);
    face([w(s - half, 0, eave), w(s + half, 0, eave), w(s, 0, ridge)], SIDING);
    for (const t of [-1, 1]) {
      face([w(s + t * half, 0, foot), w(s + t * half, 0, eave), w(s + t * half, back(eave), eave), w(s + t * half, back(Math.max(EAVE, foot)), Math.max(EAVE, foot))], SIDING);
      face([w(s + t * over, 0.9, eave - drop), w(s, 0.9, ridge), w(s, back(ridge), ridge), w(s + t * over, back(eave - drop), eave - drop)], SLATE);
      k.bar(at(...w(s + t * over, 0.8, eave - drop)), at(...w(s, 0.8, ridge)), 0.55, TRIM);
    }
    return w;
  };
  for (const s of [bays[0], bays[2]]) {
    const w = dormer("west", s, 6, DECK, 27.4, 29.6);
    window(w, s, DECK + 0.4, 3, 6.3, BLUE);
    window(dormer("east", s, 6, EAVE - 0.2, 27.9, 30), s, EAVE + 0.2, 2.8, 2, TRIM);
  }
  const main = dormer("west", bays[1], 11, DECK, 29.6, 33.4);
  arched(main, bays[1], 6.8, DECK + 1.9, 27, 3.3, 0.12, TRIM);
  arched(main, bays[1], 5.6, DECK + 2.4, 27, 2.7, 0.2, GLASS);
  if (detailed) {
    for (const s of [-1.4, 0, 1.4]) panel(main, bays[1] + s - 0.09, bays[1] + s + 0.09, DECK + 2.4, s ? 29 : 29.6, 0.26, DOOR);
    for (const h of [24.4, 26.7]) panel(main, bays[1] - 2.8, bays[1] + 2.8, h, h + 0.18, 0.26, DOOR);
  }
  window(dormer("east", bays[1], 9, EAVE - 0.2, 30, 33.4), bays[1], EAVE + 0.5, 5, 3.6, TRIM, 3);
  for (const side of ["south", "north"]) window(dormer(side, mid, 9, EAVE - 0.2, 28, 30.8), mid, EAVE + 0.2, 5, 2.3, TRIM, 3);

  // Paired windows seen on the south side. The others repeat them.
  for (const [w, spots] of [[south, [11]], [wall.south(-0.4), [27, 40, 53]], [north, [11]], [wall.north(64), [27, 40, 53]]])
    for (const s of spots) window(w, s, 14.2, 5.2, 3.2, TRIM);
  for (const s of [10, 24, 40, 54]) window(east, s, 11.5, 4, 3.6, TRIM);
  for (const s of [20.6, 42.4]) window(wall.west(19.6), s, DECK + 1.2, 3.4, 3.4, TRIM);

  box(chimney.a - 1.8, chimney.a + 1.8, chimney.d - 1.8, chimney.d + 1.8, 34, chimney.top - 0.7, BRICK);
  box(chimney.a - 2.1, chimney.a + 2.1, chimney.d - 2.1, chimney.d + 2.1, chimney.top - 0.7, chimney.top, 0x74402f);

  const mesh = b.mesh(hazy(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), "union-boathouse"));
  mesh.name = "Union Boat Club";
  return mesh;
}
