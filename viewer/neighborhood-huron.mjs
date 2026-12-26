// Huron Village. The shop row is already illustrated. The neighbouring
// houses show several variations on the same gable-front two-decker.
import { sash, cornice } from "./district-frontage.mjs";
import { archTrim, arched, rail, roundHead } from "./district-stonework.mjs";
import { doubleHung, panelDoor, stoop, portico, chalk, bone, coal, brick } from "./neighborhood-porch.mjs";
import { pivot, planter } from "./neighborhood-joinery.mjs";
import { brackets, oriel } from "./neighborhood-bays.mjs";

const sage = 0xb8c293,
  blue = 0x304f71,
  red = 0xa53f34,
  green = 0x344c41,
  steel = 0x495465,
  ivory = 0xe3dcc9,
  wine = 0x65312e,
  charcoal = 0x2d302c,
  stone = 0xa39682;

export function slope(p, vertices, tint) {
  for (let j = 1; j < vertices.length; j++) {
    const [a, b] = vertices[j - 1],
      [x, y] = vertices[j];
    rail(p, a, b, x, y, 0.186, 0.46, 0.792, tint);
    rail(p, a, b + 0.27, x, y + 0.27, 0.36, 0.194, 1.383, steel);
  }
}

function balusters(f, p, a, b, y, z, paint) {
  const w = b - a;
  for (const h of [0.276, 2.765]) p.box((a + b) * 0.5, y + h, z, w, 0.241, 0.25, paint);
  const n = Math.max(1, Math.round(w / (f.fine ? 0.403 : 0.795)));
  for (let i = 0; i < n; i++) p.box(a + (w * (i + 0.5)) / n, y + 0.477, z, 0.113, 2.409, 0.138, paint);
  for (const x of [a, b]) p.box(x, y, z, 0.314, 3.12, 0.347, paint);
}

export function deck(f, p, left, right, y, depth, trim, open) {
  const x = (left + right) / 2;
  p.box(x, y - 0.628, depth / 2, right - left + 0.23, 0.626, depth + 0.149, trim);
  p.box(x, y - 0.12, depth / 2, right - left + 0.469, 0.135, depth + 0.42, steel);
  for (const u of [left + 0.14, right - 0.14]) {
    const a = pivot(p, u, 0, -Math.PI / 2);
    balusters(f, a, 0.1, depth - 0.157, y, 0, trim);
  }
  if (open) {
    if (open[0] > left + 0.5) balusters(f, p, left + 0.177, open[0], y, depth - 0.129, trim);
    if (open[1] < right - 0.5) balusters(f, p, open[1], right - 0.173, y, depth - 0.129, trim);
  } else balusters(f, p, left + 0.168, right - 0.168, y, depth - 0.142, trim);
}

export function posts(p, coords, bottom, top, z, trim) {
  for (const x of coords) {
    p.box(x, bottom, z, 0.529, top - bottom, 0.537, trim);
    p.box(x, bottom, z, 0.866, 1.382, 0.83, bone);
    p.box(x, bottom + 1.297, z, 0.935, 0.25, 0.941, trim);
    p.box(x, top - 0.724, z, 0.772, 0.45, 0.823, trim);
    p.box(x, top - 0.359, z, 1.092, 0.359, 1.054, bone);
  }
}

function gablePair(f, p) {
  if (!f.front) return false;
  const { w, h, row } = f,
    gambrel = row === 10009,
    x = gambrel ? 14.04 : 13.53;
  const tone = gambrel ? sage : blue;
  const peak = gambrel ? 38.61 : 38.4;
  slope(
    p,
    gambrel
      ? [
          [0, h],
          [4.087, 32.28],
          [x, peak],
          [24.076, 32.566],
          [w, h],
        ]
      : [
          [0, h],
          [x, peak],
          [w, h],
        ],
    chalk,
  );
  for (const d of [-1, 1]) doubleHung(f, p, x + d * 2.739, 26.737, 2.664, 4.542, chalk, steel);
  p.box(w / 2, h - 0.19, 0.246, w + 0.144, 0.427, 0.721, chalk);
  p.box(w / 2, 3.621, 0.128, w, 0.288, 0.423, ivory);
  p.box(w / 2, 0.07, 0.012, w, 3.573, 0.2, gambrel ? steel : brick);
  const a = gambrel ? 8.138 : 7.731;
  oriel(f, p, a, 3.528, 13.86, gambrel ? 2.98 : 3.475, h - 3.763, 2, tone, chalk, tone, 2);
  for (const y of [4.738, 14.537]) {
    const lamps = gambrel ? 2 : 3;
    for (let j = 0; j < lamps; j++)
      doubleHung(f, p, 21.504 + (j - (lamps - 1) * 0.5) * 3.651, y, 2.986, 6.624, chalk, coal);
    if (f.fine)
      for (const u of [5.32, 10.899])
        planter(p, u, y - 0.111, gambrel ? 3.47 : 4.027, 1.399, 0x685344, gambrel ? 0xb25173 : 0xcd4843);
  }
  for (const d of [w - 0.23, 0.23]) p.box(d, 3.633, 0.142, 0.362, h - 3.732, 0.331, chalk);
  return true;
}

function twinPorch(f, p) {
  const { w, h, row, base, bearing } = f,
    scarlet = row === 9921;
  const trim = scarlet ? chalk : green,
    tone = scarlet ? red : 0xd1ccc0;
  if (bearing > 18) return false;
  if (base > 10) return true;
  if (!f.front) {
    if (w < 6) return true;
    for (const y of [6.159, 16.949]) {
      for (const u of [w * 0.319, w * 0.681])
        doubleHung(f, p, u, y, 2.648, 6.039, scarlet ? chalk : ivory, coal);
      if (!scarlet) for (const s of [-1, 1]) p.box(w / 2 + s * 3.969, y, 0.207, 1.013, 6.14, 0.354, green);
    }
    cornice(f, p, trim, 0.929);
    p.box(w * 0.5, 0.073, 0.086, w, 4.139, 0.212, scarlet ? brick : stone);
    return true;
  }
  const eaves = scarlet ? 26.109 : 25.29,
    a = scarlet ? 11.948 : 12.304;
  const q = pivot(p, 0, scarlet ? -2.24 : -3.119, 0);
  slope(
    q,
    [
      [-1.43, eaves],
      [a, 39.56],
      [25.928, eaves],
    ],
    trim,
  );
  for (const s of [-1, 1])
    doubleHung(f, q, a + s * 2.64, 27.861, 2.963, 5.616, ivory, coal, scarlet ? null : green);
  q.box(a, eaves - 0.457, 0.207, 27.686, 0.526, 1.052, trim);
  q.box(a, 34.529, 0.214, 10.08, 0.187, 0.621, trim);
  f.tone = scarlet ? 0x81453d : 0x706861;
  const y = scarlet ? 4.197 : 3.843,
    z = scarlet ? 2.414 : 2.871,
    upper = scarlet ? 15.611 : 14.479;
  const entry = scarlet ? 7.423 : 9.247;
  const width = 5.09;
  deck(f, p, 0.23, w - 0.21, y, z, trim, [entry - width * 0.5, entry + width * 0.5]);
  p.box(w * 0.5, 0.09, z / 2, w - 0.61, y - 0.39, z - 0.04, scarlet ? brick : 0x716856);
  stoop(f, p, entry, y, width, z, scarlet ? 5.761 : 5.406, true, stone);
  panelDoor(f, p, entry, y, 3.591, 7.991, scarlet ? wine : deepBrown, ivory);
  for (const x of scarlet ? [2.948, 12.654] : [2.772, 5.63])
    doubleHung(f, p, x, y + 1.341, 2.37, 6.156, ivory, coal);
  deck(f, p, 0.087, w - 0.17, upper, z + 0.302, trim);
  posts(p, [0.563, w - 0.561], y, upper - 0.31, z - 0.315, trim);
  if (scarlet) posts(p, [4.266, 10.767], y, upper - 0.31, z - 0.364, trim);
  for (const u of scarlet ? [2.659, 8.384, 13.151] : [2.89, 7.065, 11.573]) {
    const leaf = scarlet ? u > 12 : u > 10;
    // The upper floor changes planes a couple of feet above
    // the balcony. Bridge the step with a dark surround.
    p.box(u, upper + 0.062, -0.766, 3.314, 7.668, 1.809, tone);
    if (leaf) panelDoor(f, pivot(p, 0, 0.19, 0), u, upper + 0.158, 2.978, 7.463, deepBrown, ivory);
    else doubleHung(f, pivot(p, 0, 0.197, 0), u, upper + 1.798, 2.764, 5.626, ivory, coal);
  }
  if (scarlet) {
    posts(p, [0.58, w - 0.58], upper, eaves - 0.616, z - 0.358, chalk);
    p.box(w * 0.5, eaves - 1.119, 0.079, w + 0.578, 0.657, z * 2.497, chalk);
    p.box(w * 0.5, eaves - 0.494, 0.156, w + 0.939, 0.266, z * 2.613, steel);
  }
  return true;
}
const deepBrown = 0x54372c;

function smallGables(f, p) {
  if (!f.front) return false;
  const { w, h } = f,
    blueHouse = f.row === 9919,
    trim = blueHouse ? chalk : ivory;
  const tone = blueHouse ? 0x7a9d9c : 0xcebfb3;
  slope(
    p,
    [
      [0, h],
      [14.219, 33.291],
      [28.494, h],
    ],
    trim,
  );
  p.box(14.218, h - 0.517, 0.373, 29.133, 0.672, 1.16, trim);
  brackets(f, p, 14.226, h - 0.58, 28.418, 14, trim);
  for (const s of [-1, 1]) doubleHung(f, p, 14.114 + s * 1.518, h + 1.481, 2.421, 4.529, trim, coal);
  p.box(w * 0.5, 0.096, 0.043, w, 2.485, 0.198, blueHouse ? 0x745a45 : 0x864736);
  for (const y of [4.277, 13.559]) {
    for (const u of [11.294, 14.485, 17.676, 26.047, 29.238, 32.429])
      doubleHung(f, p, u, y, 2.569, 5.478, trim, coal);
    p.box(14.485, y - 0.684, 0.195, 10.391, 0.413, 0.668, trim);
    if (y > 8) doubleHung(f, p, 4.132, y, 2.544, 5.478, trim, coal);
  }
  p.box(29.174, 10.72, 0.277, 12.949, 0.37, 0.688, tone);
  portico(f, p, 4.342, {
    height: 3.192,
    width: 7.836,
    depth: 4.053,
    run: 4.71,
    trim: trim,
    door: blueHouse ? wine : deepBrown,
    top: 8.514,
    peak: 1.778,
    walk: 29.746,
  });
  return true;
}

function balcony(f, p) {
  const { w, h } = f,
    x = w / 2;
  if (!f.front) return false;
  f.tone = 0x978768;
  const door = 23.871,
    y = 4.186;
  slope(
    p,
    [
      [0, h],
      [x, 38.29],
      [w, h],
    ],
    chalk,
  );
  p.form(
    [
      [0, h],
      [x, 38.15],
      [w, h],
    ],
    0.133,
    0xccbd90,
  );
  for (const u of [12.876, 16.219])
    doubleHung(f, pivot(p, 0, 0.158, 0), u, 26.255, 2.67, 5.429, chalk, steel);
  p.box(x, h - 0.511, 0.249, w + 0.476, 0.591, 1.327, bone);
  posts(p, [1.11, 10.476, 19.673, 27.691], y, 13.852, 4.484, bone);
  deck(f, p, 0.646, w - 0.714, y, 4.854, bone, [20.086, w]);
  p.box(x, 0.082, 2.309, w - 0.821, y - 0.357, 4.793, stone);
  deck(f, p, 0.419, w - 0.518, 14.24, 5.15, chalk);
  stoop(f, p, door, y, 7.442, 4.978, 6.568);
  panelDoor(f, p, door, y, 3.382, 7.897, wine, bone);
  panelDoor(f, p, 18.622, 14.348, 3.118, 7.797, wine, bone);
  for (const u of [7.201, 11.02, 14.842]) {
    doubleHung(f, p, u, 5.607, 2.814, 5.991, ivory, coal);
    doubleHung(f, p, u, 15.777, 2.814, 5.775, ivory, coal);
  }
  p.apron(
    [
      [19.78, 4.83],
      [27.845, 4.83],
      [25.04, 38.87],
      [21.662, 39.37],
    ],
    0xc2b99f,
  );
  return true;
}

function flats(f, p) {
  const { w, h, front } = f;
  if (!front) return false;
  const x = w / 2;
  cornice(f, p, stone, 1.483);
  brackets(f, p, x, h - 1.156, w - 0.64, 48, 0x78503d, 0.961);
  for (const y of [4.34, 15.097, 36.828]) p.box(x, y, 0.132, w, 0.402, 0.494, stone);
  for (const a of [6.73, 16.54, 26.22, 36.08, 41.327, 50.591, 55.844, 65.477, 75.461, 85.404]) {
    const door = a === 6.73 || a === 65.477;
    for (let i = door ? 1 : 0; i < 4; i++) {
      const y = 5.242 + i * 10.354;
      doubleHung(f, p, a, y, 3.843, 6.035, 0x966956, bone);
      p.box(a, y + 6.491, 0.164, 4.821, 0.761, 0.611, stone);
      if (f.fine) p.box(a, y + 6.368, 0.251, 0.873, 1.056, 0.653, bone);
    }
    if (door) {
      const b = (f.rise?.(a, 0.4) ?? 0) + 0.21;
      const q = pivot(p, 0, 0, 0, b);
      arched(q, a, 9.465, 0.322, 3.942, 3.942, 0, coal);
      archTrim(q, a, 9.465, 0.563, 3.942, 3.942, 0.349, stone);
      roundHead(q, a, 9.465, 0.612, 4.287, 4.287, 0.792, 0x76422c, 0x88482f);
      for (const d of [-1, 1]) {
        q.glass(a + d * 1.787, 0.977, 0.438, 3.338, 7.618, 1);
        q.box(a + d * 3.978, 0.021, 0.211, 0.313, 9.452, 0.723, stone);
        if (f.fine) q.box(a + d * 0.249, 2.734, 0.651, 0.099, 1.482, 0.158, copper);
      }
      q.box(a, 8.935, 0.446, 7.703, 0.241, 0.328, steel);
    } else if (a < 35 || a > 59) sash(f, p, a, 1.401, 3.588, 2.086, steel, 0x864c36, 1, 2);
  }
  return true;
}
const copper = 0xc0984c;

export function huron(f, p) {
  switch (f.row) {
    case 10004:
    case 10009:
      return gablePair(f, p);
    case 9921:
    case 9925:
      return twinPorch(f, p);
    case 9919:
    case 9922:
      return smallGables(f, p);
    case 9918:
      return balcony(f, p);
    case 10081:
      return flats(f, p);
    default:
      return false;
  }
}
