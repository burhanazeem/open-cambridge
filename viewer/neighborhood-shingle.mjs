// Projecting and enclosed porches. The stair width follows the gaps in
// the mapped fences. All dimensions are in the frame of the primary wall.
import { cornice, sash } from "./district-frontage.mjs";
import { archTrim, arched } from "./district-stonework.mjs";
import { doubleHung, watertable, stoop, panelDoor, chalk, bone, coal } from "./neighborhood-porch.mjs";
import { brackets, oriel } from "./neighborhood-bays.mjs";
import { pivot } from "./neighborhood-joinery.mjs";
import { deck, posts, slope } from "./neighborhood-huron.mjs";

const red = 0x894a33,
  green = 0x4e5748,
  slate = 0x4e555d,
  cream = 0xd9c7a0,
  brown = 0x654738,
  granite = 0x988f7d;
function halfRoof(f, p) {
  const { w, h, base } = f;
  if (!f.front) {
    if (base) return true;
    if (f.bearing > 161 && f.bearing < 170 && w > 9) {
      watertable(f, p, 3.37, bone, granite);
      for (const y of [5.466, 15.44])
        for (const x of [w * 0.255, w * 0.745]) doubleHung(f, p, x, y, 3.118, 6.172, chalk, slate);
      cornice(f, p, chalk);
      return true;
    }
    return false;
  }
  const q = pivot(p, 0, -3.933, 0);
  slope(
    q,
    [
      [-10.991, 24.231],
      [-6.72, 33.292],
      [3.233, 39.481],
      [13.03, 31.974],
      [17.891, 24.56],
    ],
    chalk,
  );
  for (const u of [0.158, 3.167, 6.181]) doubleHung(f, q, u, 26.712, 2.47, 4.673, chalk, slate);
  f.tone = 0x505761;
  const y = 4.031,
    upper = 14.131,
    z = 2.846;
  const a = 11.392;
  p.apron(
    [
      [8.852, 4],
      [13.911, 4],
      [13.911, 11.438],
      [8.852, 11.438],
    ],
    0xbaa692,
  );
  p.box(w / 2, 0.035, z / 2, w, y - 0.136, z, granite);
  deck(f, p, 0.21, w - 0.23, y, z, chalk, [8.452, 14.133]);
  stoop(f, p, a, y, 5.429, z, 5.986);
  posts(p, [0.692, 1.593, 7.688, 14.917, w - 0.761], y, upper, z - 0.389, chalk);
  panelDoor(f, p, a, y, 3.582, 7.881, red, chalk);
  doubleHung(f, p, 4.378, y + 1.14, 3.824, 5.909, chalk, coal);
  // Glazed ribbon over the lower, open veranda.
  p.box(w / 2, upper - 0.21, z / 2, w, h - upper, z, 0x697782);
  p.box(w / 2, upper - 0.66, z / 2, w + 0.371, 0.797, z + 0.49, chalk);
  for (let k = 0; k < 6; k++)
    sash(f, pivot(p, 0, z + 0.031, 0), ((k + 0.5) * w) / 6, 15.876, 2.472, 6.659, chalk, chalk, 0);
  p.box(w / 2, 22.772, z / 2, w + 0.682, 0.528, z + 0.794, bone);
  p.box(w / 2, 23.417, z / 2, w + 0.92, 0.787, z + 0.933, chalk);
  return true;
}

function shopHouse(f, p) {
  const { w, h, base, bearing } = f;
  if (!f.front) {
    if (base) return true;
    if (bearing > 341 && bearing < 351 && w > 12) {
      for (const y of [5.32, 16.17])
        for (const a of [w * 0.278, w * 0.521, w * 0.767]) doubleHung(f, p, a, y, 2.613, 5.812, chalk, green);
      return true;
    }
    return false;
  }
  const q = pivot(p, 0, -4.579, 0);
  slope(
    q,
    [
      [-0.389, 25.821],
      [13.374, 38.884],
      [28.031, 25.596],
    ],
    chalk,
  );
  for (const u of [10.46, 16.585]) sash(f, q, u, 27.81, 2.71, 5.082, chalk, bone, 0);
  for (const u of [4.418, 10.19]) doubleHung(f, q, u, 16.916, 2.754, 5.914, chalk, green);
  const y = 2.964,
    z = 1.282,
    a = 10.769;
  f.tone = 0xa59880;
  p.box(w * 0.5, 0.126, z / 2, w, y - 0.301, z, 0xe1dec9);
  deck(f, p, 0.131, w - 0.094, y, z, chalk, [8.061, w]);
  posts(p, [0.485, 7.551, w - 0.624], y, h - 0.589, z - 0.337, chalk);
  stoop(f, p, a, y, 5.048, z, 4.032, true, granite);
  p.box(w / 2, h - 0.761, z / 2, w + 0.97, 0.716, z + 0.882, chalk);
  p.box(w / 2, h - 0.169, z / 2, w + 1.121, 0.24, z + 1.18, green);
  panelDoor(f, p, a, y, 3.41, 7.776, green, chalk);
  doubleHung(f, p, 3.584, 4.697, 3.196, 6.253, chalk, green);
  return true;
}

function cedar(f, p) {
  if (!f.front) return false;
  const { w, h } = f,
    x = w / 2;
  slope(
    p,
    [
      [0, 24.34],
      [13.682, 37.766],
      [w, h],
    ],
    ivory,
  );
  for (const a of [10.338, x, 16.932]) doubleHung(f, p, a, 25.778, 2.784, 5.541, bone, brown);
  const base = 2.906,
    depth = 2.335;
  p.box(x, 0.171, depth / 2, w - 0.76, base - 0.25, depth, granite);
  deck(f, p, 0.617, w - 0.766, base, depth, chalk, [9.766, 16.911]);
  posts(p, [1.381, 9.34, 17.296, w - 1.156], base, 12.86, depth - 0.332, chalk);
  deck(f, p, 0.549, w - 0.664, 13.324, depth + 0.31, chalk);
  posts(p, [1.247, w - 1.129], 13.23, 23.57, depth - 0.356, chalk);
  p.box(x, 23.316, 0.891, w + 0.48, 0.793, 3.38, bone);
  for (const u of [5.539, 21.687]) {
    for (const y of [4.506, 14.831]) doubleHung(f, p, u, y, 3.684, 6.628, chalk, coal, slate);
  }
  panelDoor(f, p, x, base, 3.629, 7.882, green, chalk);
  panelDoor(f, p, x, 13.292, 3.546, 7.579, brown, chalk);
  stoop(f, p, x, base, 6.873, depth, 3.815);
  return true;
}
const ivory = 0xe3dfc9;

function clipped(f, p) {
  const { w, h, base, bearing } = f;
  if (!f.front) {
    if (base) return true;
    if (bearing > 338 && bearing < 356 && w < 9) {
      for (const y of [4.996, 15.446]) doubleHung(f, p, w / 2, y, 3.721, 5.865, chalk, slate);
      return true;
    }
    return false;
  }
  const q = pivot(p, 0, -7.093, 0);
  slope(
    q,
    [
      [0, 26.84],
      [4.76, 34.593],
      [14.309, 42.215],
      [23.675, 35.042],
      [28.886, 26.721],
    ],
    chalk,
  );
  for (const a of [11.47, 16.77]) doubleHung(f, q, a, 29.32, 3.391, 5.631, bone, slate);
  const y = 2.42,
    z = 1.261,
    a = 8.85;
  p.box(w / 2, 0.135, 0.484, w, y - 0.172, 1.04, granite);
  p.box(w / 2, 2.094, 0.648, w, 0.412, 1.389, chalk);
  stoop(f, p, a, y, 5.24, z, 2.79);
  posts(p, [0.551, 5.526, 12.122], y, 13.667, 0.986, chalk);
  p.box(w / 2, 13.464, 0.74, w, 0.72, 1.674, chalk);
  panelDoor(f, p, a, y, 3.379, 7.96, brown, chalk);
  for (const b of [3.647, 7.317, 10.93]) doubleHung(f, p, b, 16.121, 2.851, 6.44, chalk, coal);
  cornice(f, p, bone, 1.272);
  return true;
}

function triple(f, p) {
  const { w, h, bearing } = f,
    x = w / 2;
  if (bearing < 111 || bearing > 217) return false;
  cornice(f, p, bone, 1.29);
  brackets(f, p, x, h - 1.161, w - 0.32, Math.max(2, Math.ceil(w / 2.06)), chalk);
  for (const y of [11.414, 22.275, 33.06]) {
    p.box(x, y, 0.174, w, 0.579, 0.546, ivory);
    p.box(x, y + 0.111, 0.367, w, 0.196, 0.285, red);
  }
  for (const y of [4.208, 14.766, 25.282]) {
    if (w < 4.06) continue;
    if (f.front) {
      if (y < 7) {
        const a = 10.854;
        panelDoor(f, p, a, 2.137, 3.222, 7.66, brown, chalk);
        doubleHung(f, p, 4.422, y, 3.619, 5.478, bone, slate);
        deck(f, p, 0.762, w - 0.12, 2.11, 4.836, chalk, [8.155, w]);
        posts(p, [1.239, 7.817, 12.79], 2.06, 10.718, 4.36, chalk);
        p.box(x, 10.634, 2.354, w + 0.588, 0.813, 5.68, chalk);
        p.box(x, 11.416, 2.388, w + 0.828, 0.237, 5.914, slate);
        stoop(f, p, a, 2.122, 4.521, 4.838, 3.544);
        p.apron(
          [
            [8.84, 5.3],
            [12.274, 5.3],
            [12.274, 12.892],
            [9.68, 12.892],
          ],
          0xb6a999,
        );
      } else doubleHung(f, p, 8.658, y, 3.29, 6.101, bone, slate);
    } else if (w > 7)
      for (const a of [x - 1.662, x + 1.662]) doubleHung(f, p, a, y, 2.661, 6.102, bone, slate);
    else doubleHung(f, p, x, y, 2.726, 6.03, chalk, slate);
  }
  return true;
}

// The carved arch under the upper bay at 2203 Mass Ave belongs to the
// octagonal projection, a separate front and two diagonal returns.
function carved(f, p) {
  const { w, h, bearing } = f,
    x = w / 2;
  if (f.front) {
    const q = pivot(p, 2.47, -3.056, 0);
    doubleHung(f, q, 0, 30.346, 2.438, 2.74, cream, brown);
    doubleHung(f, p, 9.274, 17.933, 3.493, 6.053, cream, coal);
    oriel(f, p, 9.415, 3.618, 12.667, 3.166, 10.557, 1, 0x8b805c, cream, brown, 2);
    cornice(f, p, cream, 1.418);
    brackets(f, p, x, h - 1.324, w - 0.225, 10, cream);
    return true;
  }
  if (w > 7.29 || h < 22 || bearing < 179 || bearing > 288) return false;
  p.box(x, 2.571, 0.08, w, 11.431, 0.151, 0x69382c);
  p.box(x, 14.016, 0.206, w + 0.18, 1.143, 0.684, red);
  p.box(x, 15.091, 0.391, w + 0.221, 0.342, 1.016, bone);
  if (w > 6) {
    p.box(x, 15.312, 0.181, w, 0.641, 0.553, cream);
    for (const a of [x - 1.387, x + 1.387]) doubleHung(f, p, a, 16.375, 2.269, 6.036, cream, brown);
    const y = 4.339;
    arched(p, x, 10.2, 0.313, 2.779, 3.284, y, coal);
    archTrim(p, x, 10.2, 0.608, 2.636, 3.014, 0.422, cream);
    panelDoor(f, pivot(p, 0, 0.334, 0), x, y, 3.418, 7.671, red, cream);
    for (const s of [-1, 1]) p.column(x + s * 2.844, y, 0.676, 0.491, 5.914, cream);
    stoop(f, p, x, y, 6.151, 1.227, 6.911);
    p.apron(
      [
        [0.561, 4.766],
        [w - 0.561, 4.766],
        [w - 0.561, 15.835],
        [0.561, 15.835],
      ],
      0xb58e71,
    );
  } else {
    doubleHung(f, p, x, 16.547, 2.707, 5.759, cream, brown);
    for (const a of [x - 1.24, x + 1.24]) p.box(a, 4.028, 0.317, 0.366, 10.166, 0.412, cream);
  }
  cornice(f, p, cream, 1.438);
  brackets(f, p, x, 14.841, w - 0.473, 4, bone);
  return true;
}

export function shingle(f, p) {
  switch (f.row) {
    case 9974:
      return halfRoof(f, p);
    case 9837:
      return shopHouse(f, p);
    case 9821:
      return cedar(f, p);
    case 9812:
      return clipped(f, p);
    case 9942:
      return triple(f, p);
    case 12830:
      return carved(f, p);
    default:
      return false;
  }
}
