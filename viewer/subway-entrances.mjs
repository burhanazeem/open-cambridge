// Walk only. Add fittings to the existing survey solids, never a second
// platform or a substitute building. See walk/SUBWAY-ENTRANCES.md.
import { frame, mount, signs } from "./avenue-transit.mjs";
import { studies } from "./district-subway.mjs";
import { brattleStair } from "./circuit-plaza.mjs";

const ink = 0x1f2b32,
  slate = 0x3d535e,
  steel = 0x829193,
  silver = 0xc5cecc,
  stone = 0xb7b0a1,
  red = 0xb92734,
  light = 0xfff4db;
const sides = [-1, 1];
const lechmere = "LECHMERE|GREEN LINE · D + E|GREEN";
const kendall = "KENDALL / MIT|ALEWIFE";

// All coordinates in local feet. A frame's t follows the wall, +s faces
// out. Doors describe the GTFS approach, not a hole in the ground mesh.
function doors({ place, face, beam }, mobile, title, w, n, hood) {
  const casing = steel;
  const span = (w - 1.6) / n;
  place(0, 5.42, 0.15, w, 11.7, 0.42, ink);
  for (let j = 0; j < n; j++) {
    const t = span * (j + 0.5 - n / 2);
    place(t, 4.2, 0.42, span - 0.06, 8.42, 0.19, casing);
    place(t, 4.43, 0.54, span - 0.39, 7.48, 0.09, j % 2 ? slate : 0x34474f);
    place(t, 5.9, 0.62, span - 0.4, 4.5, 0.07, 0x7cafc5, 0, true);
    place(t, 3.58, 0.65, span - 0.17, 0.16, 0.12, casing);
    const pull = t + (j % 2 ? -1 : 1) * (span / 2 - 0.42);
    place(pull, 3.54, 0.86, 0.12, 2.4, 0.14, silver);
    if (!mobile) {
      for (const h of [2.49, 4.6]) place(pull, h, 0.72, 0.12, 0.12, 0.33, steel);
      place(t, 0.38, 0.58, span - 0.16, 0.42, 0.08, steel);
    }
  }
  for (const side of sides) {
    const t = side * (w / 2 - 0.33);
    place(t, 5.48, 0.68, 0.55, 11.68, 1.11, casing);
    place(t, 0.44, 0.68, 0.83, 1.26, 1.38, stone);
    beam([t, 9.28, 1], [t, 11.48, hood - 0.66], 0.21, steel);
  }
  place(0, 9.92, 0.68, w - 1.1, 2.81, 0.53, ink);
  const board = Math.min(11, w - 4.25);
  face(-1.16, 9.9, 0.99, board, 2.34, title);
  face(board / 2 + 0.29, 9.92, 0.99, 2.19, 2.19, "T");
  place(0, 11.66, hood / 2, w + 0.61, 0.44, hood, slate);
  place(0, 11.49, hood, w + 0.68, 0.65, 0.27, ink);
  place(0, 11.46, hood + 0.15, w + 0.7, 0.28, 0.09, red);
  place(0, 11.27, hood - 0.67, w - 2.3, 0.34, 0.29, light);
  if (!mobile)
    for (let j = 1; j < n; j++)
      place(span * (j - n / 2), 11.27, hood / 2, 0.12, 0.36, hood - 0.6, casing);
}

function northbound({ place }, mobile) {
  // Nine bays along the return between Main Street and the hotel.
  place(0, 5.44, 0.13, 53.49, 11.85, 0.33, slate);
  for (let i = -4; i <= 4; i++) {
    const t = i * 5.89;
    place(t, 5.05, 0.49, 5.68, 8.47, 0.16, 0x78a7c0, 0, true);
    place(t, 9.96, 0.46, 5.62, 1.24, 0.31, 0x607f8b);
    place(t + 2.94, 5.39, 0.62, 0.24, 10.99, 0.45, steel);
    if (!mobile) place(t, 5.2, 0.35, 0.11, 8.65, 0.17, silver);
  }
  for (const h of [0.75, 3.55, 9.29]) place(0, h, 0.58, 53.22, 0.22, 0.37, steel);
  place(0, 10.88, 0.62, 53.44, 0.38, 0.42, red);
  place(0, 11.59, 0.96, 53.72, 0.46, 2.53, ink);
}

// Russell Field. A low red-and-white band turns a right angle above
// two sets of black-framed doors. The City model supplies the sloping
// roof. The bright metal cap and panel joints follow the 2024 corner view.
function russell({ place, face, beam }, mobile, side) {
  const dark = 0x11181a;
  place(0, 5.1, 0.02, 10.47, 10.94, 0.55, dark);
  for (let j = -1; j <= 1; j++) {
    const x = j * 3.24;
    place(x, 4.33, 0.35, 3.12, 8.67, 0.16, 0x101518);
    place(x, 4.72, 0.48, 2.91, 7.52, 0.12, 0x394246);
    place(x, 5.87, 0.59, 2.87, 5.12, 0.06, 0x77a4b6, 0, true);
    place(x, 3.13, 0.61, 3.08, 0.18, 0.15, dark);
    place(x, 3.21, 0.75, 2.54, 0.129, 0.14, 0xb9aea0);
    for (const sign of sides)
      place(x + sign * 1.51, 4.51, 0.54, 0.11, 8.65, 0.15, dark);
  }
  place(4.88 * side, 4.93, 0.58, 0.39, 8.26, 0.32, red);
  place(0, 9.29, 0.74, 10.76, 0.63, 1.96, 0x242729);
  place(0, 9.74, 1.61, 10.84, 1.44, 0.59, ink);
  face(-0.64 * side, 9.74, 1.94, 9.12, 1.35, "ALEWIFE|TO TRAINS");
  face(4.63 * side, 9.74, 1.94, 1.34, 1.34, "T");
  place(0, 10.55, 0.81, 10.98, 0.21, 2.21, silver);
  place(0, 12.26, 0.15, 10.71, 3.31, 0.43, 0xb6c0c8);
  place(0, 13.88, 0.35, 10.71, 0.12, 0.17, steel);
  // Corner camera bracket and a light under the projecting fascia.
  if (!mobile) {
    place(0, 8.91, 1.27, 7.29, 0.16, 0.37, light);
    place(-3.86 * side, 11.9, 0.49, 0.36, 0.71, 0.33, steel);
    beam([-3.86 * side, 11.85, 0.49], [-3.86 * side, 12.09, 1.13], 0.13, silver);
    place(-3.86 * side, 12, 1.31, 0.48, 0.34, 0.79, silver, 0.26);
    place(-3.86 * side, 11.86, 1.66, 0.33, 0.28, 0.18, ink, 0.26);
  }
}

// A two-sided wayfinding sign on the approach, not another building.
function post({ place, face }, title) {
  place(0, 4.59, 0, 0.37, 10.12, 0.37, ink);
  place(0, 0.42, 0, 0.74, 1.66, 0.74, steel);
  place(0, 7.48, 0, 6.91, 2.11, 0.45, ink);
  for (const s of sides) {
    const turn = s > 0 ? 0 : Math.PI;
    face(0, 7.48, s * 0.25, 6.73, 1.92, title, turn);
    face(0, 10.59, s * 0.22, 3.24, 3.24, "T", turn);
  }
}

// Both stair surrounds fit the unpaved rectangular openings in the Main
// Street sidewalk survey. Leave the east approaches open. As on Mass Ave,
// progressively darker treads suggest descent without cutting pavement.
function second({ place, beam, face }, mobile, north) {
  const half = north ? 8.93 : 7.15;
  const side = north ? 4.31 : 3.96;
  const sign = north ? kendall : "KENDALL / MIT|ASHMONT · BRAINTREE";
  place(0, 0.07, 0, 2 * side, 0.15, 2 * half, ink);
  for (let j = 0; j < 7; j++) {
    const s = half - 0.48 - 0.86 * j;
    const shade = [0xb1a695, 0x978e81, 0x80786c, 0x625f57, 0x4e4b45, 0x403f3b, 0x2a3031][j];
    place(0, 0.28 - 0.014 * j, s, side * 2 - 0.26, 0.062, 0.84, shade);
    if (j < 3) place(0, 0.32 - 0.014 * j, s + 0.32, side * 2 - 0.26, 0.034, 0.16, 0xdca441);
  }
  place(0, 0.56, -half + 0.36, 2 * side + 0.51, 1.28, 0.72, stone);
  place(0, 2.34, -half + 0.36, 2 * side, 2.3, 0.27, steel);
  place(0, 3.56, -half + 0.36, 2 * side, 0.17, 0.27, ink);
  const arch = half - 2.03;
  for (const dir of sides) {
    const x = dir * side;
    place(x, 0.53, 0, 0.64, 1.35, 2 * half, stone);
    place(x, 2.36, 0, 0.37, 2.29, 2 * half, 0x95a0a1);
    place(x, 3.43, 0, 0.56, 0.11, 2 * half, silver);
    place(x, 3.56, 0, 0.29, 0.22, 2 * half, ink);
    for (let j = 0; j <= 4; j++) place(x, 2.38, (j - 2) * (half / 2 - 0.18), 0.17, 2.53, 0.17, steel);
    place(x, 4.84, arch, 0.31, 8.13, 0.38, ink);
    const rail = x - dir * 0.48;
    beam([rail, 3.01, half - 0.34], [rail, 0.31, half - 5.32], 0.148, silver);
    if (!mobile) {
      place(rail, 1.58, half - 0.34, 0.13, 2.91, 0.13, steel);
      place(x, 1.27, 0, 0.69, 0.17, 2 * half, silver);
    }
    face(0, 7.7, arch + dir * 0.26, side * 2 - 0.35, 1.87, sign, dir < 0 ? Math.PI : 0);
    face(-side, 10.34, arch + dir * 0.26, 2.68, 2.68, "T", dir < 0 ? Math.PI : 0);
  }
  place(0, 7.7, arch, side * 2, 2.11, 0.44, ink);
  place(-side, 9.1, arch, 0.31, 1.14, 0.39, ink);
  place(0, 8.85, arch, side * 2 + 0.67, 0.22, 1.06, silver);
  if (!mobile) {
    for (const dir of sides) {
      const x = dir * (side + 0.37);
      place(x, 6.14, -half + 0.36, 0.23, 5.51, 0.28, ink);
      place(x, 7.52, -0.65, 0.2, 2.06, 2 * half - 3.1, ink);
      face(x + dir * 0.14, 7.52, -0.65, 2 * half - 3.32, 1.87, sign, dir * Math.PI / 2);
    }
  }
}

function lift({ place, face }, mobile) {
  // A door and glazed facing over the existing 16-foot elevator shell.
  place(0, 7.96, 0.15, 9.54, 16.46, 0.39, slate);
  for (const dir of sides) {
    place(dir * 1.59, 4.12, 0.39, 3.06, 8.37, 0.16, silver);
    place(dir * 1.59, 5, 0.53, 2.44, 5.74, 0.15, 0x41565c);
    place(dir * 4.64, 8.09, 0.48, 0.3, 16.31, 0.49, steel);
  }
  place(0, 13.27, 0.48, 9, 4.91, 0.19, 0x9fb8c0);
  for (const h of [10.71, 15.93]) place(0, h, 0.49, 10.23, 0.36, 0.54, silver);
  place(0, 10.72, 1.58, 9.89, 0.23, 3.49, steel);
  face(0, 9.34, 0.42, 7.94, 1.98, "HARVARD|ELEVATOR");
  if (!mobile) place(3.7, 3.63, 0.58, 0.58, 1.81, 0.34, silver);
}

// Each approach is drawn once. A row identity check keeps a replacement
// building from inheriting the old wall fittings on a City refresh.
const approaches = [
  ["lech-first", 9578.5, -2289.1, -1.024, 0, "", (f) => post(f, lechmere)],
  ["knncl-nbmain", 7009.5, -5571.85, -0.1244, 15501, "643-5", (f, m) => doors(f, m, kendall, 11.79, 2, 4.92)],
  ["knncl-nbhotel", 7014.35, -5518.55, 3.0673, 15501, "643-5", (f, m) => doors(f, m, kendall, 11.83, 2, 3.42)],
  ["knncl-nbsecond", 7361.8, -5624.38, 1.4755, 0, "", (f, m) => second(f, m, true)],
  ["knncl-sbsecond", 7356.6, -5701.7, 1.4616, 0, "", (f, m) => second(f, m, false)],
  ["alfcl-russell", -7479.39, 6560.22, 1.5772, 13373, "38-2", (f, m) => russell(f, m, 1)],
  ["alfcl-steel", -8270.57, 6351.9, -1.2198, 13467, "35-1", (f) => post(f, "ALEWIFE|RED LINE")],
  ["alfcl-cambridgepark", -7994.2, 6125.3, 0.3514, 13467, "35-1", (f) => post(f, "ALEWIFE|RED LINE")],
  ["alfcl-pathbusway", -7925.4, 6409.2, 1.9221, 13467, "35-1", (f) => post(f, "ALEWIFE|BUSWAY")],
  ["harsq-brattle", -2294.06, -1704.42, 0.218 + Math.PI / 2, 0, "", brattleStair],
  ["portr-cracross", -2109.2, 3866.2, 1.2, 0, "", (f) => post(f, "COMMUTER RAIL|PORTER")],
];

export function entranceDetails(x, y, terrain, byRow, mobile = false, overlap = 0, sites) {
  const solid = [], glass = [], faces = [], entries = [];
  const range = (mobile ? 340 : 435) + overlap;
  const build = (e, n, angle) => frame(e, n, angle, solid, glass, faces, terrain.elevationAt(e, n));
  for (const [door, e, n, angle, row, id, draw] of approaches) {
    if (Math.hypot(x - e, y - n) > range) continue;
    if (row && byRow.get(row)?.[0] !== id) continue;
    if (sites && studies[row] && sites.get(row) !== studies[row]) continue;
    draw(build(e, n, angle), mobile);
    entries.push({ door, e, n, row });
    if (door === "alfcl-russell") russell(build(-7484.68, 6555.04, 0.0064), mobile, -1);
    if (door === "knncl-nbmain") northbound(build(7018.4, -5545.85, 1.4628), mobile);
    if (door === "harsq-brattle" && byRow.get(915)?.[0] === "999-863")
      lift(build(-2316.75, -1710.85, 0.23 + Math.PI / 2), mobile);
  }
  return { solid, glass, faces, entries };
}

export function subwayEntrances(group, x, y, terrain, byRow, mobile, overlap, sites) {
  const { solid, glass, faces } = entranceDetails(x, y, terrain, byRow, mobile, overlap, sites);
  mount(group, solid, false, "Station entrance fittings");
  mount(group, glass, true, "Station entrance glazing");
  signs(group, faces, "Station entrance signs");
}
