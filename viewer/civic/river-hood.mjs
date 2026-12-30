// 999-3438 is the little shed roof by the driveway on River Street.
// Its full-height map extrusion crosses the door. Keep the roof outline
// and the collision footprint. The house and its window trim are separate.
import { pivot } from "../neighborhood-joinery.mjs";
import { disk, rail } from "../district-stonework.mjs";

export const riverHood = {
  name: "48 River Street · Door hood",
  kind: "brick",
  tone: 0x975e4e,
  roof: 0x464545,
  floors: 1,
  bearing: 334.9164,
  frontWidth: 5.1894,
  sourcePeak: null,
  sourceDate: null,
  canopy: true,
  screenFinish: true,
  keepSilhouette: true,
  keepSummerRoof: true,
  seams: true,
  // Sidewalk 2749. A parcel-wide view from the middle of River Street
  // reduces both braces to a few pixels on a narrow phone.
  courtView: [1536.302, -4863.7, 1548.912, -4863.701],
  shapeNote:
    "The City maps this door hood separately from the house. The slope follows 2021 laser returns. Brackets, brick, landing and doorway are estimates from the 2023 City photograph. The short returns meet the illustrated house. The walking boundary is unchanged.",
  backing: { row: 4700, fits: fitsWall },
  displayShape,
  draw,
};

// Two lower corners of the blue house and the triangle along its foot.
// The window generated there reaches 0.55 ft out from the wall. The City
// solid has a different wall 0.83 ft forward and cannot take this detail.
function fitsWall(b, model) {
  if (
    b[0] !== "627-9" ||
    b[2] !== "BLDG" ||
    b[4] !== 4700 ||
    b[1] !== 28.3 ||
    b[6]?.[0] !== "2010-04-14" ||
    b[6][4] !== 25.398 ||
    JSON.stringify(b[5]) !== "[[849,100]]" ||
    model?.vertices?.length !== 126 ||
    model.index?.length !== 210 ||
    model.floor !== 0
  )
    return false;
  const { vertices: v, index } = model;
  return (
    index[18] === 6 &&
    index[19] === 18 &&
    index[20] === 17 &&
    [1512.35, -4882.88, 0, 1512.35, -4882.88, 20].every((n, i) => v[18 + i] === Math.fround(n)) &&
    [1552.45, -4863.74, 0, 1552.45, -4863.74, 20].every((n, i) => v[51 + i] === Math.fround(n))
  );
}

const top = (z) => 9.52 - 0.315 * z;
const edge = [
  [-0.0636, -2.4589],
  [5.2164, -2.4165],
  [5.2569, -0.8517],
  [5.1894, 0],
  [0, 0],
  [-0.0655, -0.8036],
];

// Pitch just the cover, including all repeated copies of its vertices.
// The high end still rounds to the recorded 10.3 ft.
function displayShape(shape, size) {
  const { vertices: v, index } = shape;
  if (size.base !== 0 || Math.abs(size.h - 10.3) > 0.0001 || v.length !== 90 || index.length !== 48)
    return shape;
  const vertices = v.slice();
  for (let i = 0; i < v.length; i += 3) {
    const x = v[i] - 1550.8,
      y = v[i + 1] + 4860.8;
    const z = (-2.2 * x + 4.7 * y) / 5.1894123;
    if (v[i + 2] > 0) vertices[i + 2] = top(z);
  }
  return { ...shape, vertices };
}

const warm = 0xe5dac8,
  sun = 0xf5efe2,
  shadow = 0xa7957e,
  worn = 0xc1b5a7;
const brick = 0x965649,
  iron = 0x4a4140,
  joint = 0x392f2c;
const dark = 0x3b3433,
  sill = 0x999082,
  oak = 0x583931;

// An inset door with a high transom. Hide the generated window behind
// the recess, leaving its sill and cap undisturbed inside the returns.
function entry(f, p) {
  const skin = p.screen ?? p.form;
  const panel = (a, b, l, h, z, c) =>
    skin(
      [
        [a, l],
        [b, l],
        [b, h],
        [a, h],
      ],
      z,
      c,
    );
  const side = (x, a, b, l, h, c) =>
    skin(
      [
        [x, l, a],
        [x, l, b],
        [x, h, b],
        [x, h, a],
      ],
      0,
      c,
      "side",
    );
  const back = -2.397,
    cap = 10.91;
  panel(-0.018, 1.473, -0.45, cap, back, brick);
  panel(4.866, 5.342, -0.45, cap, back, brick);
  panel(1.46, 4.87, 9.17, cap, back - 0.01, brick);
  side(-0.018, back, -3.304, -0.45, cap, 0x8b5447);
  side(1.473, back, -2.769, 0.488, 9.18, 0x713c34);
  side(4.866, back, -2.769, 0.488, 9.18, 0x794034);
  // The white stop at the change to clapboards wraps the end of the bay.
  p.box(5.507, -0.361, -2.426, 0.372, cap + 0.348, 0.138, warm);
  p.box(5.749, -0.398, -2.983, 0.126, cap + 0.39, 0.781, 0x536a81);
  p.box(5.739, -0.38, -2.468, 0.176, cap + 0.36, 0.269, worn);
  p.box(5.84, -0.337, -2.459, 0.048, cap + 0.32, 0.156, warm);
  if (f.fine) {
    // The last few inches of the return meet the blue boards. Their
    // 10.475 ft band starts 0.52 ft up from a seat 0.199 ft lower.
    for (let i = 0; i < 33; i++) {
      const y = 0.321 + (i * 10.475) / 32;
      p.form(
        [
          [5.822, y, -3.365],
          [5.822, y, -2.594],
          [5.822, y + 0.019, -2.594],
          [5.822, y + 0.019, -3.365],
        ],
        0,
        0x304157,
        "side",
      );
    }
  }
  p.box(5.419, -0.154, -2.316, 0.069, 10.98, 0.09, sun);
  p.box(2.885, cap - 0.019, -2.868, 5.835, 0.081, 0.959, iron);
  // Soldier course directly above the flashing.
  if (f.dist < 123) {
    const span = 3.537 / 15;
    for (let j = 0; j < 15; j++)
      p.box(
        1.405 + (j + 0.5) * span,
        10.318,
        -2.385,
        span - 0.012,
        0.563,
        0.069,
        [0x874737, 0x8e493a, 0x884332, 0x98503d][j % 4],
      );
  }

  const mid = 3.156;
  p.box(mid, 0.64, -2.745, 3.409, 8.62, 0.068, joint);
  p.box(mid, 0.775, -2.674, 2.865, 6.858, 0.138, oak);
  p.glass(mid, 7.838, -2.598, 2.864, 1.306, 1, 0.291);
  p.box(mid, 7.647, -2.471, 3.003, 0.183, 0.323, shadow);
  p.box(mid, 7.692, -2.368, 3.065, 0.128, 0.261, warm);
  p.box(mid, 9.081, -2.452, 3.341, 0.16, 0.271, warm);
  for (const x of [1.567, 4.745]) {
    p.box(x, 0.703, -2.515, 0.312, 8.501, 0.403, warm);
    if (!f.fine) continue;
    p.box(x, 0.738, -2.287, 0.215, 8.41, 0.054, 0xd6cbbd);
    p.box(x + 0.102, 0.748, -2.247, 0.04, 8.33, 0.054, sun);
    p.box(x - 0.116, 0.738, -2.245, 0.038, 8.387, 0.042, 0xc3b5a2);
  }
  p.box(mid, 0.884, -2.594, 2.769, 0.64, 0.039, 0xb7ae9d);
  p.box(mid, 0.743, -2.531, 2.947, 0.082, 0.359, sill);
  p.box(mid, 0.823, -2.387, 2.93, 0.043, 0.098, worn);
  if (!f.fine) return;
  // Round pull on the left, a bell on the masonry, and a narrow
  // glint at the upper edge of the kick plate.
  p.box(mid, 1.511, -2.562, 2.76, 0.021, 0.038, warm);
  p.box(1.252, 4.154, -2.362, 0.217, 0.341, 0.107, 0xbaa993);
  disk(p, 1.252, 4.318, -2.297, 0.081, iron, 12);
  disk(p, 1.252, 4.318, -2.286, 0.044, 0x272828, 12);
  disk(p, 1.992, 3.643, -2.579, 0.122, 0x382a1b, 16);
  disk(p, 1.992, 3.643, -2.57, 0.1, 0x927852, 16);
  p.box(1.992, 3.609, -2.494, 0.081, 0.074, 0.181, 0x5b493b);
  // The pull should read in profile as well as from across River Street.
  const rim = (i, r, z) => [
    1.992 + r * Math.cos((i * Math.PI) / 6),
    3.643 + r * Math.sin((i * Math.PI) / 6),
    z,
  ];
  for (const [a, b, r, s, tint] of [
    [-2.46, -2.401, 0.046, 0.1, 0x987043],
    [-2.401, -2.348, 0.1, 0.071, 0xbda174],
  ]) {
    for (let i = 0; i < 12; i++) {
      p.form([rim(i, r, a), rim(i + 1, r, a), rim(i + 1, s, b), rim(i, s, b)], 0, tint);
    }
  }
  disk(p, 1.992, 3.643, -2.348, 0.071, 0xb7965f, 12);
  disk(p, 2.018, 3.685, -2.339, 0.02, 0xffedbb, 10);
}

// Each bracket has a wide diagonal, an arm and a stopped timber against
// the brick. The heel has a short concave cut, visible from the driveway.
function brace(p, x, fine) {
  const q = pivot(p, x, 0, -Math.PI / 2);
  const profile = [
    [-2.427, 5.511],
    [-2.221, 5.511],
    [-2.211, 5.68],
    [-2.167, 5.807],
    [-2.093, 5.942],
    [-2.045, 6.058],
    [-2.018, 6.198],
    [-2.018, 6.47],
    [-2.427, 6.476],
  ];
  for (const z of [-0.149, 0.149]) q.form(profile, z, warm);
  for (let j = 0; j < profile.length - 1; j++) {
    const [a, h] = profile[j],
      [b, k] = profile[j + 1];
    q.form(
      [
        [a, h, -0.149],
        [b, k, -0.149],
        [b, k, 0.149],
        [a, h, 0.149],
      ],
      0,
      j === 0 ? shadow : warm,
      Math.abs(k - h) < 0.0001 ? "plan" : "side",
    );
  }
  q.box(-2.217, 6.448, 0, 0.421, 2.731, 0.307, warm);
  q.box(-1.348, 8.937, 0, 2.263, 0.242, 0.33, 0xd8cdbd);
  rail(q, -2.154, 6.482, -0.364, 9.041, 0, 0.328, 0.327, warm);
  if (!fine) return;
  q.box(-2.198, 6.414, 0, 0.456, 0.056, 0.347, sun);
  q.box(-1.34, 9.079, 0, 2.296, 0.069, 0.407, sun);
  rail(q, -2.082, 6.544, -0.413, 8.929, -0.165, 0.041, 0.018, 0xeadfce);
  rail(q, -2.082, 6.544, -0.413, 8.929, 0.165, 0.041, 0.018, 0xece2d1);
}

function cover(f, p) {
  // The roof itself belongs to the original ring. Fold the flashing
  // over the shallow returns; the soffit is level under both brackets.
  p.form(
    edge.map(([x, z]) => [x, 9.146, z]),
    0,
    0xc5b8a6,
    "plan",
  );
  for (let j = 0; j < edge.length; j++) {
    const [x, z] = edge[j],
      [u, d] = edge[(j + 1) % edge.length];
    const face = (low, high, tint) =>
      p.form(
        [
          [x, low(z), z],
          [u, low(d), d],
          [u, high(d), d],
          [x, high(z), z],
        ],
        0,
        tint,
        Math.abs(x - u) > Math.abs(z - d) ? "wall" : "side",
      );
    face(
      () => 9.146,
      (t) => top(t) - 0.135,
      warm,
    );
    face((t) => top(t) - 0.135, top, dark);
  }
  for (const x of [-0.059, 5.24]) {
    const q = pivot(p, x, 0, -Math.PI / 2);
    q.box(-1.213, 9.113, 0, 2.463, 0.211, 0.129, warm);
    q.box(-1.219, 9.259, 0, 2.472, 0.062, 0.151, sun);
    rail(q, -2.414, top(-2.414) - 0.165, 0.033, top(0.033) - 0.165, 0, 0.095, 0.168, worn);
    rail(q, -2.425, top(-2.425) - 0.048, 0.037, top(0.037) - 0.048, 0, 0.107, 0.193, 0x4d4a45);
  }
  // White folded gutter on the street edge.
  p.box(2.592, 9.096, 0.076, 5.409, 0.228, 0.302, warm);
  p.box(2.592, 9.108, 0.237, 5.439, 0.071, 0.084, worn);
  p.box(2.592, 9.316, 0.181, 5.378, 0.02, 0.202, 0x5b5348);
  p.box(2.592, 9.195, 0.262, 5.51, 0.157, 0.087, sun);
  p.box(2.592, 9.337, 0.307, 5.546, 0.038, 0.079, sun);
  for (const x of [-0.113, 5.297]) p.box(x, 9.121, 0.181, 0.058, 0.245, 0.322, 0xddd2c1);
  if (!f.fine) return;
  for (let j = 0; j < 5; j++) {
    const z = -0.323 - 0.447 * j;
    p.form(
      [
        [0, top(z) + 0.014, z],
        [5.179, top(z) + 0.014, z],
        [5.179, top(z - 0.04) + 0.012, z - 0.04],
        [0, top(z - 0.04) + 0.012, z - 0.04],
      ],
      0,
      0x312f30,
      "plan",
    );
    for (let x = 0.368 + (j % 2) * 0.529; x < 5; x += 1.068) {
      const end = Math.min(-0.012, z + 0.396);
      p.form(
        [
          [x, top(z) + 0.01, z],
          [x + 0.014, top(z) + 0.01, z],
          [x + 0.014, top(end) + 0.01, end],
          [x, top(end) + 0.01, end],
        ],
        0,
        0x333335,
        "plan",
      );
    }
  }
  for (let x = 0.09; x < 5; x += 0.465) p.box(x, 9.134, -1.146, 0.014, 0.019, 2.276, 0xa69685);
}

function landing(f, p) {
  const x = 2.969;
  // A small brick-topped step is visible inside the gate. Keep the
  // forward edge behind the mapped sidewalk and above its surface.
  const low = Math.min(-0.103, (f.rise?.(x, -1.36) ?? 0) - 0.17);
  // Sidewalk 2749 has a notch here, exactly along the hood drip line.
  p.apron(
    [
      [0.72, -2.443],
      [5.167, -2.405],
      [5.167, 0],
      [0.72, 0],
    ],
    0xb49884,
  );
  p.box(x, low, -1.992, 4.278, 0.465 - low, 1.581, 0x6d625b);
  p.box(x, 0.414, -1.947, 4.354, 0.115, 1.611, sill);
  p.box(x, 0.526, -1.962, 4.254, 0.081, 1.523, 0x6e4436);
  p.box(x, 0.59, -2.389, 3.634, 0.162, 0.622, iron);
  if (!f.fine) return;
  for (let j = 0; j < 13; j++)
    p.box(
      0.989 + 0.33 * j,
      0.531,
      -1.479,
      0.317,
      0.093,
      0.656,
      [0x8e5443, 0x884d3b, 0x985f49, 0x875544][j % 4],
    );
  p.box(x, 0.604, -2.36, 3.648, 0.066, 0.595, 0x8e8172);
}

function draw(f, p) {
  if (!f.front) return true;
  if (Math.abs(f.w - 5.1894) > 0.006 || Math.abs(f.h - 9.52) > 0.006 || f.roof?.length !== 4) return;
  entry(f, p);
  landing(f, p);
  cover(f, p);
  for (const x of [0.636, 4.67]) brace(p, x, f.fine);
  return true;
}
