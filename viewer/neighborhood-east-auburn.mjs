// Auburn Court, 3 Brookline Place. The addresses in this group do not
// identify the six-story complex used for the parcel photograph. See
// walk/NEIGHBORHOOD-EAST.md for the elevations and their limitations.
import { signature } from "./homes/roof-levels.mjs";
import { site, facing, ground, ink, granite } from "./neighborhood-east-joinery.mjs";
import { pivot } from "./neighborhood-joinery.mjs";
import { rail } from "./district-stonework.mjs";
import { arcade, wallSections } from "./shopfronts/arcade.mjs";
import { letters, light } from "./shopfronts/joinery.mjs";

const cream = 0xf0e9d7, chalk = 0xf3f1e8, clay = 0xc7b49c, flax = 0xcbb98e,
  milk = 0xe1dcca, bronze = 0x3d3b37, slate = 0x55646a, rubber = 0x252932;

export const auburn = {
  4256: site("665-18", "3 Brookline Place", "wood", flax, 4, 128.33, "residential", {
    sourceParcels: "[[8959,100]]", sourceDate: "2018-04-12", sourcePeak: 48.572, sourceHeight: 47.6,
    frontWidth: 19.45, upper: true, section: true, minW: 2.2, minH: 5, requiresTerrain: true,
    roof: 0xf0f0eb, seams: true, displayShape: collectors,
    streetView: [2434, -6126, 2402, -6099, 16.7],
    exteriorNote: "The project photographs show the glazed stair, covered entry, two-story passage and solar hot-water collectors. The 2018 City survey supplies the two roof slopes. Passage depth, courtyard openings, planting, nearby branches and small fittings are estimates.",
  }),
};

// The survey has two dark sloping collectors filled down to the roof.
// Keep all eight upper corners. Raise only the underside of each rack,
// on the exact City mesh and in the nearby illustration alone.
function collectors(shape, size) {
  if (size.base !== 9.765851974487305 || signature(shape) !== 1929655188) return shape;
  const vertices = shape.vertices.slice();
  for (const i of [0, 8])
    for (const [lower, upper] of [[0, 2], [3, 1], [5, 4], [7, 6]])
      vertices[3 * (i + lower) + 2] = vertices[3 * (i + upper) + 2] - 0.29;
  return { ...shape, vertices };
}

function frame(f, p, x, y, w, h, pair = false) {
  light(f, p, x, y, w, h, { rows: 2, cols: pair ? 2 : 1, frame: bronze, kind: 0, z: 0.246, bar: 0.145 });
  if (f.dist > 320) return;
  for (const k of [-1, 1]) {
    p.box(x + k * (w / 2 + 0.15), y - 0.22, 0.155, 0.32, h + 0.44, 0.38, cream);
    if (f.fine) p.box(x + k * (w / 2 + 0.04), y - 0.06, 0.274, 0.125, h + 0.12, 0.13, bronze);
  }
  p.box(x, y - 0.31, 0.165, w + 0.66, 0.255, 0.43, cream);
  p.box(x, y + h + 0.045, 0.174, w + 0.66, 0.31, 0.4, cream);
}

function coping(f, p, top, depth = 0.48) {
  p.box(f.w / 2, top - 0.64, depth / 2 - 0.025, f.w, 0.64, depth + 0.06, cream);
  if (f.dist < 300) {
    p.box(f.w / 2, top - 0.17, depth / 2 + 0.03, f.w + 0.02, 0.18, depth + 0.18, chalk);
    p.box(f.w / 2, top - 0.78, depth / 2 - 0.09, f.w, 0.145, depth, clay);
  }
}

// In the photograph the end bays have four and two pairs respectively.
// The painted spandrels and jambs run up to the cornice in one strip.
function endBay(f, p, overPassage) {
  const x = overPassage ? 9.53 : 7.83, bottom = overPassage ? 19.42 : 0.53;
  f.tone = 0xbca898;
  coping(f, p, f.h, 0.84);
  p.box(x, bottom, 0.049, 7.09, 43.22 - bottom, 0.125, milk);
  for (const k of [-1, 1]) {
    p.box(f.w / 2 + k * (f.w / 2 - 0.175), bottom, 0.142, 0.35, 43.44 - bottom, 0.33, cream);
    p.box(x + k * 3.49, bottom, 0.145, 0.18, 43.41 - bottom, 0.21, cream);
  }
  for (const y of overPassage ? [22.71, 33.12] : [1.77, 12.07, 22.42, 32.76]) {
    light(f, p, x, y, 6.12, 5.94, { cols: 2, rows: 2, z: 0.279, bar: 0.168, frame: bronze, kind: 0 });
    p.box(x, y - 0.24, 0.19, 6.72, 0.195, 0.245, cream);
    p.box(x, y + 6.04, 0.183, 6.72, 0.185, 0.235, cream);
  }
  if (!overPassage) p.box(x, -0.56, 0.19, 7.28, 1.21, 0.45, granite);
}

// The project sheet includes an interior view back out of this stair.
// The landings sit between the flights. Show that turn through the
// glazing, with a solid backing where the photographic view ends.
function landing(f, p, x, sill) {
  const floor = sill - 1.64, dark = 0x393835, wall = 0xb7a67f;
  p.box(x, floor, -9.44, 8.25, 9.35, 0.19, 0x655f51);
  for (const side of [-1, 1]) {
    p.box(x + side * 4.07, floor, -4.68, 0.18, 9.4, 9.46, wall);
    p.box(x + side * 2.91, sill - 0.08, -0.34, 0.22, 6.41, 0.92, cream);
  }
  p.box(x, floor - 0.3, -4.85, 8.13, 0.32, 9.34, slate);
  p.box(x, floor + 9.33, -4.69, 8.13, 0.23, 9.58, wall);
  p.box(x, sill - 0.23, -0.33, 5.98, 0.24, 0.96, cream);
  p.box(x, sill + 6.19, -0.33, 5.98, 0.22, 0.96, cream);
  if (f.fine) {
    p.column(x, floor + 9.19, -2.21, 0.83, 0.155, chalk);
    const steps = pivot(p, x, -3.02, Math.PI / 2, floor);
    // The tread count and rail depths are estimates. A low landing
    // remains visible between the sill and the start of the guard.
    for (let j = 0; j < 8; j++) {
      const a = 0.39 + j * 0.78, h = (j + 1) * 0.65;
      steps.box(a, h - 0.67, 1.99, 0.82, 0.67, 3.85, dark);
      steps.box(a, h - 0.1, 1.99, 0.86, 0.12, 3.89, 0x757571);
      steps.box(a, h, 0.071, 0.079, 3.29, 0.078, bronze);
    }
    rail(steps, 0, 3.48, 6.3, 8.73, 0.071, 0.14, 0.15, bronze);
    p.box(x - 1.95, floor + 3.27, -3.04, 3.92, 0.15, 0.164, bronze);
    for (let j = 0; j <= 8; j++) p.box(x - 0.48 * j, floor, -3.04, 0.072, 3.33, 0.072, bronze);
  }
  p.clearGlass(x, sill, 0.192, 5.68, 6.24);
  for (const dy of [0, 2.08, 4.16, 6.24]) p.box(x, sill + dy - 0.074, 0.246, 5.84, 0.148, 0.15, chalk);
}

function stair(f, p) {
  const x = f.w / 2, sills = [1.82, 12.26, 22.69, 33.12];
  f.tone = milk;
  f.kind = "stucco";
  coping(f, p, f.h);
  if (p.clearGlass && f.dist < 252) {
    const zones = [[-Infinity, x - 2.84, -Infinity, Infinity, 0], [x + 2.84, Infinity, -Infinity, Infinity, 0]];
    let previous = -Infinity;
    for (const y of sills) {
      zones.push([x - 2.84, x + 2.84, previous, y, 0], [x - 2.84, x + 2.84, y, y + 6.24, 9.65]);
      previous = y + 6.24;
      landing(f, p, x, y);
    }
    zones.push([x - 2.84, x + 2.84, previous, Infinity, 0]);
    f.recess = wallSections(f, zones);
  } else {
    for (const y of sills)
      light(f, p, x, y, 5.68, 6.24, { cols: 2, rows: 3, z: 0.192, bar: 0.147, frame: chalk, kind: 5 });
  }
  for (const offset of [-5.11, -2.98, 0, 2.98, 5.11]) p.box(x + offset, 0, 0.207, 0.151, f.h - 0.52, 0.15, chalk);
  for (const y of [1.63, 8.1, 12.12, 18.58, 22.55, 29.02, 32.98, 39.46])
    p.box(x, y, 0.176, 6.01, 0.15, 0.26, chalk);
}

function lobby(f, p) {
  const sill = ground(f, 11.75), leaf = 10.35, width = 5.61;
  const x = 11.75;
  // The center stair projects 2.19 ft past the two entrances. One
  // canopy crosses both planes, with its column on the stair side.
  p.box(12.66, 9.08, 2.61, 25.65, 1.13, 5.31, milk);
  p.box(12.66, 10.17, 2.63, 25.88, 0.28, 5.66, chalk);
  p.box(12.66, 9.01, 5.25, 25.8, 0.21, 0.24, cream);
  p.box(1.04, ground(f, 1.04, 4.56), 4.56, 0.46, 9.16, 0.48, cream);
  letters(f, p, 12.62, 9.34, 5.306, 6.39, 0.52, "3 BROOKLINE PLACE", ink);
  light(f, p, 1.65, 2.43, 2.18, 4.31, { frame: bronze, rows: 2, kind: 0 });
  light(f, p, 5.72, sill, 3.09, 6.98, { frame: bronze, rows: 2, split: 0.26, kind: 5 });
  p.box(5.72, sill + 0.03, 0.215, 3.09, 1.79, 0.096, bronze);
  if (f.fine) {
    for (const side of [-1, 1]) p.box(5.72 + 1.31 * side, sill + 1.75, 0.22, 0.48, 5.23, 0.145, bronze);
    for (let i = 0; i < 7; i++) p.box(5.72, sill + 0.12 + i * 0.223, 0.28, 2.74, 0.107, 0.12, rubber);
    p.box(4.5, sill + 2.97, 0.375, 0.105, 0.67, 0.18, granite);
  }
  p.box(x, sill - 0.34, 0.147, width + 0.58, 0.43, 0.77, granite);
  light(f, p, x, sill + 0.28, width, 6.05, { cols: 2, frame: chalk, kind: 3, seed: 0.84, bar: 0.185 });
  light(f, p, x, sill + 6.63, width, 0.85, { frame: chalk, kind: 5 });
  for (const [cx, w] of [[5.72, 3.22], [x, width + 0.09]]) {
    const h = cx === x ? 7.61 : 7.04;
    for (const s of [-1, 1]) p.box(cx + s * (w / 2 + 0.1), sill, 0.259, 0.25, h, 0.27, cream);
    p.box(cx, sill + h, 0.24, w + 0.46, 0.34, 0.28, cream);
  }
  p.box(leaf, sill, 0.272, 2.87, 0.76, 0.17, chalk);
  p.box(leaf, sill + 3.02, 0.295, 2.83, 0.18, 0.12, chalk);
  p.box(x, sill + 6.31, 0.242, width, 0.32, 0.17, chalk);
  if (f.fine) {
    p.box(x - 0.42, sill + 2.71, 0.43, 0.092, 1.23, 0.147, slate);
    for (const y of [2.75, 3.87]) p.box(x - 0.42, sill + y, 0.366, 0.112, 0.12, 0.2, slate);
    p.box(8.14, sill + 3.28, 0.12, 0.47, 0.98, 0.26, rubber);
    for (const y of [3.43, 3.76, 3.96]) p.box(8.14, sill + y, 0.257, 0.29, 0.096, 0.06, granite);
    for (const cx of [3.46, 11.21, 19.01]) p.column(cx, 8.91, 3.48, 0.497, 0.145, chalk);
  }
  p.apron([[0, 0], [14.97, 0], [14.97, 4.28], [25.55, 4.28], [25.55, 6.35], [14.15, 6.35], [14.15, 10.35], [5.44, 10.35], [5.44, 6.35], [0, 6.35]]);
}

// The screen below the three sash openings has a continuous ventilation
// slot and alternating tall and short panels. The opening to the right
// is much taller, with the two dwellings bridged across it.
function screen(f, p) {
  // Stop short of the two tree wells in walk 2980. The first one
  // narrows the walk immediately in front of the glazed stair.
  for (const [a, b, d, depth] of [[-4.98, -0.38, 3.38, 2.13], [0.15, 19.23, 1.73, 2.42]]) {
    const mid = (a + b) / 2, y = ground(f, mid, d);
    p.box(mid, y - 0.26, d, b - a, 0.377, depth, 0x5c4333);
    p.box(mid, y - 0.25, d + depth / 2, b - a, 0.448, 0.143, granite);
    for (const edge of [a, b]) p.box(edge, y - 0.25, d, 0.143, 0.448, depth, granite);
  }
  // The 2023 aerial shows a walk continuing from the covered bay
  // to the path across the garden. Stop at the near edge of that turn.
  p.apron([[24.43, -15.14], [30.83, -15.14], [30.83, -56.48], [24.43, -56.48]]);
  const w = f.w, colors = [0xd4bd9a, 0xc7a987, milk, clay];
  f.recess = arcade(f, 9.35, [[-Infinity, Infinity, 1.26]]);
  p.box(w / 2, 9.14, 0.082, w, 0.68, 0.41, cream);
  p.box(w / 2, 0.23, -1.17, w, 8.95, 0.24, 0x423d34);
  for (const a of [0.36, 6.47, 13.72, w - 0.34])
    p.box(a, -0.35, -0.36, 0.62, 9.5, 1.59, milk);
  const step = (w - 0.3) / 10;
  p.box(w / 2, -0.51, 0.158, w, 0.96, 0.41, granite);
  p.box(w / 2, 0.42, 0.17, w, 6.88, 0.32, cream);
  for (let i = 0; i < 10; i++) {
    const x = 0.15 + step * (i + 0.5), split = [3.45, 4.44, 2.36][i % 3];
    p.box(x, 0.49, 0.361, step - 0.094, split - 0.11, 0.11, colors[(i + 1) % 4]);
    p.box(x, 0.49 + split, 0.361, step - 0.094, 6.7 - split, 0.11, colors[(i + 3) % 4]);
  }
}

const soffit = 19.22;
function opening(f, p) {
  // The outer rectangle is 16.4 ft wide. The inner jambs line up with
  // the return at the back of the bay and the short wall to its right.
  const l = 3.55, r = 12.66, jamb = 13.08, start = 2.73, end = 17.88;
  f.recess = arcade(f, soffit, [[-Infinity, Infinity, null]]);
  // The older 665-12 occupies the last 3.19 ft behind the projecting end.
  p.box(jamb / 2, soffit, -end / 2, jamb, 0.205, end, 0xd4cbb5);
  p.box((jamb + f.w) / 2, soffit, -start / 2, f.w - jamb, 0.205, start, 0xd4cbb5);
  p.box(f.w / 2, soffit, 0.084, f.w, 0.62, 0.28, cream);
  // Return the screen into the walk and turn the opposite pier towards
  // the existing building. No new walls extend into that building.
  for (const [a, b] of [[0, l], [r, jamb]]) {
    const x = (a + b) / 2, w = b - a;
    p.box(x, -0.74, -(end + start) / 2, w - 0.025, soffit + 0.76, end - start - 0.05, clay);
    for (let j = 0; j < 4; j++) {
      const y = j * 4.73 + 0.23;
      p.box(x, y, -start + 0.026, w - 0.074, 4.66, 0.122, [flax, cream, milk, clay][j]);
      p.box(b === l ? b : a, y, -(start + end) / 2, 0.145, 4.66, end - start - 0.09, [milk, clay, cream, flax][j]);
    }
    if (f.fine)
      for (let j = 1; j < 6; j++)
        p.box(b === l ? b : a, 0.12, -start - j * (end - start) / 6, 0.186, 19.1, 0.095, milk);
  }
  p.apron([[l, -end], [r, -end], [r, 6.8], [l, 6.8]], 0xe3d9c4);
  for (const d of [5.48, 14.73]) {
    p.box((l + r) / 2, soffit - 0.13, -d, 1.49, 0.143, 0.78, chalk);
    p.box((l + r) / 2, soffit - 0.17, -d, 1.28, 0.047, 0.58, 0xffecb6);
  }
}

// Two solar hot-water banks. The corners come from the surveyed
// slopes, in feet along the front wall and into the building. The
// 2019 detail shows dark uninterrupted absorbers and yellow rails.
function bank(f, p, [x, y, h], [X, Y], [u, v, low], count) {
  const length = Math.hypot(X - x, Y - y), depth = -Math.hypot(x - u, y - v);
  const support = pivot(p, x, -y, Math.atan2(Y - y, X - x));
  const pitch = length / count;
  function face(a, b, lift, color) {
    const high = h + lift, toe = low + lift;
    support.form([[a, high, 0], [a, toe, depth], [b, toe, depth], [b, high, 0]], 0, color, "plan");
  }
  face(-0.025, length + 0.025, 0.051, rubber);
  face(0, length, -0.287, slate);
  for (let j = 0; j < count; j++)
    face(j * pitch + 0.1, (j + 1) * pitch - 0.1, 0.105, j % 2 ? 0x292938 : 0x292c3d);
  for (let i = 0; i <= count; i++) {
    const a = i * pitch;
    if (i && i < count) face(a - 0.035, a + 0.035, 0.12, 0x888886);
    if (f.dist > 300 && i && i < count) continue;
    for (const [d, top] of [[-0.225, h - 0.16], [depth + 0.225, low + 0.16]]) {
      support.box(a, 42.255, d, 0.18, top - 42.38, 0.18, slate);
      support.box(a, 42.245, d, 0.76, 0.24, 0.71, chalk);
    }
  }
  for (const [d, top] of [[0.092, h], [depth - 0.092, low]])
    support.box(length / 2, top - 0.22, d, length + 0.27, 0.286, 0.185, rubber);
}

// Long housing, cross ducts and the narrow screen next to the collectors.
// In three flights the broad white lid has one dark round end fitting. The
// City supplies the housing corners. Heights of the smaller runs follow
// local high returns, including points classified as high vegetation.
function rooftop(f, p) {
  const zinc = 0xc1c9c9, silver = 0xdadfdb, joint = 0x808789, floor = 42.26;
  const unit = pivot(p, 8.37, -13.63, -0.014);
  unit.box(2.846, 47.62, -7.58, 5.85, 0.195, 15.305, zinc);
  for (const a of [-0.022, 5.71]) {
    unit.box(a, 42.47, -7.58, 0.131, 5.17, 15.18, 0xa4adaf);
    for (const y of [42.58, 45.91, 47.52])
      unit.box(a, y, -7.58, 0.162, 0.095, 15.22, silver);
  }
  for (let i = 0; i < 5; i++) {
    const d = -1.519 - i * 3.03;
    unit.box(2.846, 47.799, d, 5.62, 0.09, 2.971, silver);
    for (const a of [-0.095, 5.79]) unit.box(a, 42.58, d - 1.426, 0.097, 4.99, 0.096, joint);
  }
  unit.box(4.02, 47.872, -1.87, 2.13, 0.21, 2.12, slate);
  unit.column(4.02, 48.06, -1.87, 1.99, 0.162, joint);
  unit.column(4.02, 48.195, -1.87, 1.67, 0.064, ink);
  unit.column(4.02, 48.24, -1.87, 0.485, 0.133, silver);
  for (let j = 0; j < 8; j++)
    unit.box(4.02, 48.264, -1.87, 1.77, 0.039, 0.038, zinc, 0, j * Math.PI / 8);

  // Retain the thin City screen. Clad it in four sections and return the
  // trim behind it. The rail itself is only illustrative.
  for (let i = 0; i < 4; i++) {
    const x = 3.18 + i * 3.355;
    p.box(x, 43.31, -7.69, 3.29, 4.86, 1.833, 0xb5bcbc);
    p.box(x, 48.15, -7.7, 3.32, 0.213, 1.92, chalk);
    for (let j = 0; j < 6; j++)
      p.box(x, 45.48 + j * 0.303, -6.73, 2.74, 0.113, 0.14, joint);
  }
  // Metal trunks turn at the high points in the scan. The unseen
  // underside and support legs are schematic.
  function duct(x, d, X, D, w, top) {
    const length = Math.hypot(X - x, D - d);
    const run = pivot(p, x, -d, Math.atan2(D - d, X - x));
    run.box(length / 2, top - 1.62, 0, length + 0.051, 1.62, w, zinc);
    const count = Math.ceil(length / 4.3);
    for (let i = 0; i < count; i++) {
      const a = (i + 0.5) * length / count;
      run.box(a, top - 0.053, 0, length / count - 0.08, 0.129, w - 0.07, silver);
      if (i % 2 === 0) run.box(a, floor, 0, 0.279, top - floor - 1.57, w - 0.42, joint);
    }
  }
  duct(8.58, 14.08, 6.16, 11.74, 2.05, 47.34);
  duct(-7.39, 11.67, 6.78, 11.67, 2.46, 47.46);
  duct(-7.44, 11.03, -7.44, 16.27, 2.32, 47.21);
  duct(-7.18, 15.43, -11.37, 18.11, 1.97, 47.52);
  duct(3.59, 12.84, 3.59, 18.58, 2.22, 47.18);
  duct(3.29, 18.55, 3.29, 28.98, 2.06, 45.73);
  duct(2.91, 28.25, 9.18, 29.11, 2.11, 46.16);
  p.box(-2.73, floor, -22.97, 3.03, 1.296, 8.46, zinc);
  p.box(-2.73, 43.52, -22.97, 3.07, 0.312, 8.59, 0xbd9882);
  p.box(-12.38, floor, -26.08, 3.46, 5.89, 3.36, joint);
  p.box(-12.38, 48.13, -26.08, 3.59, 0.251, 3.5, zinc);
  for (const [x, d, height] of [[-5.23, 6.05, 2.37], [-5.26, 31.26, 1.66]]) {
    p.box(x, floor, -d, 3.72, height - 0.138, 2.95, joint);
    p.box(x, floor + height - 0.15, -d, 3.89, 0.18, 3.07, zinc);
  }
}

function solar(f, p) {
  bank(f, p, [-9.324, 9.55, 48.122], [-24.433, 24.082], [-13.417, 5.294, 44.072], 5);
  bank(f, p, [-4.781, 38.335, 48.572], [-13.338, 47.253], [-9.161, 34.132, 44.222], 3);
  if (f.dist > 320) return;
  rooftop(f, p);
  const yellow = 0xe9b537;
  for (const d of [5.89, 8.88]) {
    for (const a of [1.51, 6.07, 10.46, 14.9]) {
      p.box(a, 42.25, -d, 0.62, 0.143, 0.65, granite);
      p.column(a, 42.28, -d, 0.131, 3.48, yellow);
    }
    for (const h of [43.93, 45.64]) p.box(8.2, h, -d, 13.44, 0.14, 0.144, yellow);
  }
  for (const y of [43.93, 45.64]) p.box(14.9, y, -7.38, 0.144, 0.14, 3.02, yellow);
}

// The courtyard steps down one story on either side. These openings
// follow the front story heights. Leave the walls at the older wings
// intact, including the narrow projecting returns behind those joints.
function courts(f, p) {
  const w = f.w, span = length => Math.abs(w - length) < 0.055;
  if (f.base > 40) {
    f.tone = 0x939d9b;
    f.kind = "metal";
    return;
  }
  if (f.base > 0) return;
  if (facing(f, 38.33) && span(17.88)) {
    f.recess = arcade(f, soffit, [[-Infinity, 2.73, null], [2.73, Infinity, 0]]);
    return;
  }
  if (facing(f, 218.33) && span(2.73)) {
    f.recess = arcade(f, soffit, [[-Infinity, Infinity, null]]);
    return;
  }
  if (facing(f, 218.33) && (span(17.05) || span(17.52))) return;

  let centers = [], floors = [2.24, 12.61, 23.04, 33.48];
  if (facing(f, 308.33)) {
    if (span(12.86)) {
      f.recess = arcade(f, soffit, [[-Infinity, 3.36, 0], [3.36, Infinity, null]]);
      centers = [6.37];
      floors = floors.slice(2);
      f.tone = clay;
    } else if (span(8.04)) {
      centers = [3.97];
      floors = floors.slice(3);
      f.tone = clay;
    } else if (span(16.29)) centers = [4.79, 11.68];
    else if (span(14.36)) centers = [3.88, 10.36];
    else if (span(17.12)) centers = [5.13, 12.31];
    else if (span(12.74)) centers = [3.26, 9.46];
  } else if (facing(f, 38.33)) {
    if (span(16.69)) centers = [5.78, 12.85];
    if (span(10.05)) centers = [4.91];
    if (span(6.68)) centers = [3.36];
  } else if (facing(f, 218.33) && span(17.93)) centers = [4.44, 11.96];
  if (!centers.length) return;
  if (span(12.86)) p.box(8.12, f.h - 0.64, 0.135, 9.44, 0.64, 0.36, cream);
  else coping(f, p, f.h, 0.32);
  if (f.h < 40) f.tone = 0xd8c9ae;
  for (const y of floors) {
    if (y + 6 > f.h) continue;
    for (const x of centers) frame(f, p, x, y, 2.75, 4.92);
  }
}

export function drawAuburn(f, p) {
  if (f.row !== 4256) return;
  if (f.base > 0 || !facing(f, 128.33)) courts(f, p);
  else if (Math.abs(f.w - 16.41) < 0.04) {
    opening(f, p);
    endBay(f, p, true);
  } else if (Math.abs(f.w - 16.27) < 0.04) endBay(f, p, false);
  else if (Math.abs(f.w - 10.44) < 0.04) stair(f, p);
  else {
    // The upper three levels have two single windows on the left
    // of the glazed stair, three on the right.
    const right = f.front && Math.abs(f.w - 19.45) < 0.04;
    if (!right && Math.abs(f.w - 14.95) > 0.04) return true;
    for (const x of right ? [4.47, 10.06, 15.67] : [3.87, 10.29])
      for (const y of [12.64, 23.08, 33.51]) frame(f, p, x, y, 2.74, 4.91);
    coping(f, p, f.h);
    if (right) {
      screen(f, p);
      solar(f, p);
    } else lobby(f, p);
  }
  return true;
}
