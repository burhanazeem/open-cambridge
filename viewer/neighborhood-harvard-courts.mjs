// On the west side of Story the short sight lines reveal three very
// different kinds of bay, including the little supported oriel at No. 9.
import {
  at,
  layout,
  centres,
  close,
  grade,
  pair,
  offset,
  panel,
  light,
  doorway,
  porticoColumn,
  stair,
  clamp,
  shops,
  white,
  bronze,
  brass,
  green,
  granite,
  slate,
  iron,
  limestone,
  lamp,
  lintel,
  cornice,
  pediment,
  arched,
  archTrim,
  disk,
} from "./neighborhood-harvard-joinery.mjs";
import { clapboard, porchRail, cottageSide } from "./neighborhood-harvard-cottages.mjs";

const house = {
  kind: "wood",
  use: "residential",
  minH: 4.06,
  section: true,
  upper: true,
  blank: true,
  roof: slate,
};
const low = { kind: "brick", use: "shop", floors: 1, blank: true, roof: 0x756c62 };
const ivory = 0xe6decb,
  umber = 0x4f3931,
  dusk = 0x35404a,
  blush = 0xb87360,
  blue = 0x365a9b,
  butter = 0xf2d481;
export const courts = {
  7589: {
    ...house,
    id: "332-2",
    name: "7 Story Street",
    bearing: 146.2,
    frontWidth: 13.54,
    floors: 3,
    tone: 0xc1c0b6,
  },
  7556: {
    ...house,
    id: "332-8",
    name: "9 Story Street",
    bearing: 145.83,
    frontWidth: 8.44,
    floors: 3,
    tone: 0xb9c0c1,
  },
  7547: {
    ...house,
    id: "332-10",
    name: "11 Story Street court",
    kind: "stucco",
    bearing: 146.97,
    frontWidth: 23.5,
    floors: 3,
    tone: 0xd2c6b1,
  },
  7453: {
    ...house,
    id: "332-15",
    name: "15 Story Street",
    bearing: 146.1,
    frontWidth: 15.59,
    floors: 4,
    tone: 0xb9af90,
  },
  7441: {
    ...house,
    id: "332-16",
    name: "Munroe-Jacobs house",
    use: "office",
    bearing: 146.97,
    frontWidth: 19.89,
    floors: 2,
    tone: 0xbbb1a0,
    roof: 0x705048,
    crown: [38.07, 0x8b4232, "brick"],
  },
  7433: {
    ...house,
    id: "332-18",
    name: "127–129 Mount Auburn",
    use: "office",
    bearing: 205.65,
    frontWidth: 19.69,
    floors: 3,
    tone: 0x7a8f9d,
  },
  7440: {
    ...house,
    id: "332-17",
    name: "131 Mount Auburn",
    use: "office",
    bearing: 207.43,
    frontWidth: 15.45,
    floors: 3,
    tone: 0xb38358,
  },
  7456: {
    ...low,
    id: "356-5",
    name: "144 Mount Auburn · Planet Records",
    bearing: 26.39,
    frontWidth: 57.94,
    tone: 0x994f38,
    roof: 0x8a564b,
    upper: true,
    section: true,
    crown: [14.55, 0xb0b8a9, "wood"],
  },
  7504: {
    ...low,
    id: "356-3",
    name: "150 Mount Auburn · Luxor Café",
    bearing: 27.31,
    frontWidth: 67.7,
    tone: 0x9f5943,
  },
  7515: {
    ...low,
    id: "356-2",
    name: "152 Mount Auburn",
    bearing: 26.9,
    frontWidth: 23.5,
    tone: 0xb4a68c,
    kind: "wood",
  },
};

export function path(p, x, w, z = 12, start = 0.1) {
  p.apron?.([
    [x - w / 2, start],
    [x + w / 2, start],
    [x + w / 2, z],
    [x - w / 2, z],
  ]);
}

// A polygonal projection, including angled wood cheeks, a deep cornice
// and a glass opening turned to the normal of each of its three faces.
export function oriel(f, p, x, y, w, h, depth, field, frame = ivory, edge = bronze) {
  const b = w * 0.277,
    a = x - w / 2,
    z = 0.02,
    d = depth;
  const line = [
    [a, z],
    [x - b, d],
    [x + b, d],
    [a + w, z],
  ];
  for (const height of [y, y + h])
    p.form(
      line.map(([u, v]) => [u, height, v]),
      0,
      frame,
      "plan",
    );
  for (let i = 0; i < 3; i++) {
    const [u, v] = line[i],
      [U, V] = line[i + 1],
      width = Math.hypot(U - u, V - v);
    const paint = offset(p, u, 0, v, Math.atan2(v - V, U - u)),
      m = width / 2;
    panel(paint, m, y, 0.033, width + 0.069, h, field);
    const sw = i === 1 ? width * 0.772 : width * 0.695;
    light(f, paint, m, y + h * 0.235, sw, h * 0.679, frame, i === 1 && w > 9.2 ? 2 : 1, 2);
    paint.box(m, y + 0.063, 0.137, width + 0.26, 0.323, 0.443, frame);
    paint.box(m, y + h * 0.172, 0.161, width + 0.145, 0.219, 0.501, edge);
    paint.box(m, y + h - 0.202, 0.122, width + 0.32, 0.291, 0.52, frame);
    if (close(f))
      for (const sign of pair)
        paint.box(m + sign * (m - 0.112), y + 0.324, 0.135, 0.214, h - 0.46, 0.353, frame);
  }
}

export function porch(f, p, x, y, w, h, d, doorTone = green, frame = ivory, style = 0) {
  const fy = y + h;
  doorway(p, f, x, y, Math.min(4.743, w - 0.956), Math.min(7.69, h - 0.67), doorTone, frame, 1);
  stair(f, p, x, y, w, d + 2.31, true);
  for (const sign of pair) {
    porticoColumn(p, f, x + sign * (w / 2 - 0.564), y - 0.333, d - 0.411, 0.556, h + 0.292, frame);
    p.box(x + sign * (w / 2 - 0.528), y - 0.894, d - 0.41, 0.894, 0.932, 0.904, frame);
  }
  p.box(x, fy - 0.155, d / 2, w + 0.526, 0.522, d + 0.499, frame);
  p.box(x, fy + 0.296, d / 2, w + 0.711, 0.182, d + 0.691, dusk);
  if (style === 1) pediment(p, f, x, fy + 0.475, w + 0.635, 1.767, d + 0.036, frame, 0xafab98);
  if (f.fine) lamp(f, p, x + w * 0.349, y + h * 0.67);
}

function joined(f, p, s) {
  const { w, h, row } = f,
    x = w / 2,
    brick = row === 7440,
    layer = row === 7453;
  const trim = brick ? 0x4d312d : ivory,
    band = brick ? 0x986d4e : slate;
  if (f.base || h < 13 || w < 3.109) return;
  const bay = at(f, brick || row === 7433 ? 205.87 : 146, 49) && w < 8.16;
  const front = f.front || bay;
  if (!front && w > 8.2) {
    clapboard(f, p, trim);
    cottageSide(f, p, trim, 10.622);
    return;
  }
  const floors = s.floors,
    q = (h - 3.115) / floors;
  p.box(x, -1, 0.211, w + 0.096, 3.161, 0.493, brick ? 0x8b5136 : 0x724032);
  if (brick && f.front) {
    panel(p, x, 2.114, 0.067, w, 10.617, 0x803e32);
    p.box(x, 12.21, 0.173, w, 0.593, 0.606, trim);
  }
  if (f.front) {
    const floor = grade(f, x) + clamp(layer ? 1.91 : brick ? 2.53 : 2.19, 1.33, 2.536);
    if (brick) {
      doorway(p, f, x, floor, 4.61, 7.8, 0x452e21, trim, 1);
      stair(f, p, x, floor, 7.69, 4.56, true);
      p.box(x, 11.896, 2.78, w + 0.063, 0.757, 5.647, band);
      for (const sign of pair)
        p.column(x + sign * (x - 0.481), floor - 2.82, 5.224, 0.534, 14.716 - floor, 0xae9472);
    } else {
      const width = layer ? 7.319 : 8.68;
      porch(f, p, x, floor, width, q - 1.291, layer ? 2.478 : 3.36, row === 7589 ? green : 0x3f5064, ivory);
      path(p, x, width - 0.18, row === 7433 ? 22 : 13.87, 4.56);
    }
  }
  for (let i = 0; i < floors; i++) {
    if (!i && f.front) continue;
    const n = bay ? 1 : f.front ? 2 : layout(w, 9.254),
      pitch = w / n;
    for (const a of centres(n, x, pitch)) {
      const sw = bay ? Math.min(w - 1.132, w * 0.67, 4.038) : Math.min(4.015, pitch * 0.554);
      const y = 2.11 + i * q + 0.161 * q,
        high = q * 0.635;
      light(f, p, a, y, sw, high, trim, 1, 2);
      if (brick && f.fine) {
        lintel(f, p, a, y + high + 0.195, sw + 0.137, 0xb69874, 0.767, false);
        p.box(a, y - 0.496, 0.22, sw + 0.727, 0.267, 0.64, 0x654237);
      }
    }
    if (bay) p.box(x, 2.161 + i * q, 0.152, w + 0.133, 0.216, 0.346, band);
    if (layer && f.front && i > 0) {
      const fy = 1.912 + i * q;
      p.box(x, fy - 0.305, 1.68, w - 0.253, 0.339, 3.513, ivory);
      if (i === 1)
        for (const d of pair) p.box(x + d * (x - 0.457), -1.14, 3.267, 0.407, fy + 1.14, 0.49, ivory);
      porchRail(f, p, x, fy, 3.29, w - 0.452, ivory, 3.006);
      for (const d of pair) {
        const a = x + d * (x - 0.457);
        p.box(a, fy, 3.267, 0.407, q, 0.49, ivory);
        porchRail(f, offset(p, a, 0, 1.64, Math.PI / 2), 0, fy, 0, 3.176, ivory);
      }
      if (i === floors - 1) p.box(x, fy + q - 0.137, 1.69, w, 0.461, 3.697, dusk);
    }
  }
  for (const d of pair) p.box(x + d * (x - 0.159), 2.069, 0.15, 0.298, h - 3.295, 0.354, trim);
  if (brick) p.box(x, h - 2.726, 0.127, w, 1.222, 0.338, 0xb99e84);
  cornice(f, p, h, trim, band, brick ? 1.082 : 0.88, 1.381);
}

function storyNine(f, p) {
  const { w, h } = f,
    x = w / 2;
  if (f.front) {
    const g = grade(f, x) + 2.446;
    porch(f, p, x, g, w - 0.295, 9.15, 1.76, 0x452b25, 0xe5dbca, 1);
    path(p, x, 6.77, 11, 3.65);
    // Existing model supplies separate dormer cheeks but omits the
    // two-storey projecting bay beneath its first dormer.
    const face = offset(p, -6.11, 0, -3.521);
    for (const y of [2.291, 12.814]) oriel(f, face, 0, y, 10.507, 10.526, 3.628, blush, ivory, slate);
    p.box(-7.439, 23.168, -3.396, 14.421, 0.981, 0.95, ivory);
    return;
  }
  if (at(f, 145, 3)) {
    if (f.base > 10 && w > 5.2) light(f, p, x, 1.688, 3.844, 6.173, white, 1, 2);
    if (h + f.base > 30) {
      const b = 25.324 - f.base;
      light(f, p, x, b, 3.414, 5.757, ivory, 1, 2);
      p.box(x, b + 6.334, 0.213, w + 0.38, 0.422, 0.876, ivory);
    }
    return;
  }
  if (!f.base && h > 17.6) {
    if (w < 5.6 && h > 30) {
      light(f, p, x, 25.5, 2.753, 5.77, ivory, 1, 2);
      return;
    }
    clapboard(f, p);
    cottageSide(f, p);
  }
}

function court(f, p) {
  const { w, h } = f,
    x = w / 2;
  if (w < 4.3 || h < 21 || f.base) return;
  const n = layout(w, 13.77),
    q = 10.19,
    t = w / n;
  p.box(x, -0.814, 0.129, w, 3.37, 0.423, 0x7d4433);
  const frame = 0x483e36;
  for (let i = 0; i < 3; i++) {
    if (!i && f.front) continue;
    for (const a of centres(n, x, t)) {
      const width = t * (w > 13 ? 0.741 : 0.583);
      light(f, p, a, q * i + 4.82, width, 5.744, frame, layout(width, 2.933), 2);
    }
  }
  if (f.front) {
    const g = grade(f, 12.3) + 2.48;
    doorway(p, f, 12.3, g, 6.41, 8.015, green, limestone, 2);
    p.box(12.3, g + 8.217, 0.886, 9.134, 0.692, 2.18, limestone);
    for (const d of pair) {
      lamp(f, p, 12.3 + d * 4.18, 7.53);
      light(f, p, 12.3 + d * 8, 4.72, 3.315, 5.747, frame, 2, 2);
    }
    stair(f, p, 12.3, g, 7.37, 4.79, true);
    // Narrow to the clear opening between the curved garden walls.
    p.apron?.([
      [8, 4],
      [16.63, 4],
      [15.71, 32],
      [15.71, 46],
      [8.99, 46],
      [8.99, 32],
    ]);
  }
  p.box(x, h - 0.952, 0.322, w + 0.157, 0.791, 0.879, frame);
  p.box(x, h - 0.312, 0.557, w + 0.202, 0.332, 1.254, slate);
}

function regency(f, p) {
  const { w, h } = f,
    x = w / 2;
  if (!f.front) {
    if (at(f, 147, 3) || f.base || w < 6.3 || h < 15) return;
    const t = layout(w, 12.6);
    for (const a of centres(t, x, w / t))
      for (const y of [6.377, 19.141]) light(f, p, a, y, 4.128, 7.59, ivory, 2, 4);
    cornice(f, p, h, 0xcdbfa8, umber, 1.178);
    return;
  }
  const g = grade(f, x) + 3.026,
    door = 15.709;
  const pale = 0xcbbda1,
    shadow = 0xa29176;
  for (const [a, z] of [
    [4.04, 0],
    [27.16, -1.81],
  ]) {
    const edge = offset(p, 0, 0, z);
    light(f, edge, a, 5.72, 4.647, 8.373, ivory, 2, 3);
    for (const d of pair) {
      edge.box(a + d * 2.61, 4.923, 0.208, 0.26, 9.891, 0.601, pale);
      p.box(a + d * 2.516, 5.89, z + 0.37, 0.581, 7.77, 0.633, shadow);
    }
    edge.box(a, 4.856, 0.443, 6.114, 0.573, 0.997, pale);
    for (const d of pair) edge.box(a + d * 2.117, 4.03, 0.377, 0.571, 0.986, 0.757, shadow);
    edge.box(a, 13.868, 0.382, 6.016, 0.712, 0.771, pale);
    if (f.fine) porchRail(f, edge, a, 5.097, 1.09, 5.795, iron, 1.551);
  }
  panel(p, door, 2.46, 0.106, 8.183, 11.909, shadow);
  doorway(offset(p, 0, 0, 0.105), f, door, g, 5.618, 8.772, 0x543421, pale, 2);
  stair(f, p, door, g, 8.71, 5.371, true);
  path(p, door, 8.668, 15.083, 5.01);
  p.box(door, g + 8.91, 0.517, 7.313, 0.522, 1.469, pale);
  for (const [a, z] of [
    [-2.399, -5.423],
    [9.934, 0],
    [20.84, -1.896],
    [33.719, -5.018],
  ]) {
    const q = offset(p, a, 0, z);
    const d = -z + 0.46;
    q.box(0, -0.761, d * 0.5, 1.196, 28.587, d + 0.326, pale);
    q.box(0, 0.067, d * 0.5, 1.702, 4.34, d + 0.511, shadow);
    q.box(0, 4.287, d * 0.5, 1.86, 0.503, d + 0.604, ivory);
    q.box(0, 27.41, d * 0.5, 1.807, 1.061, d + 0.744, pale);
    if (f.fine) for (const m of [-1, 0, 1]) q.box(m * 0.312, 4.85, d + 0.222, 0.115, 22.455, 0.126, shadow);
  }
  p.box(15.588, 27.976, -2.151, 39.474, 1.518, 6.769, pale);
  p.box(15.588, 28.843, -2.104, 40.287, 0.629, 7.648, ivory);
  if (f.fine) for (const a of centres(19, 15.588, 2.06)) p.box(a, 27.584, 1.021, 0.541, 0.564, 0.971, shadow);
  const upper = offset(p, 0, 0, -5.079);
  for (const a of [4.064, 27.311]) light(f, upper, a, 19.437, 4.327, 7.169, ivory, 2, 3);
  const top = offset(p, 0, 0, -5.298);
  arched(top, door, 25.39, 0.226, 1.93, 1.796, 19.437, 0x48443a);
  archTrim(top, door, 25.39, 0.332, 1.93, 1.796, 0.478, pale);
  light(f, offset(p, 0, 0, -5.184), door, 19.549, 3.618, 5.867, pale, 2, 3);
  for (const a of [3.894, 15.663, 27.356]) {
    const width = a === 15.663 ? 9.541 : 4.74;
    const b = 29.628,
      z = -5.498;
    p.box(a, b, z - 1.32, width, 6.533, 3.381, 0xb7ac9c);
    const attic = offset(p, 0, 0, z + 0.41);
    if (width > 6) {
      for (const d of pair) light(f, attic, a + d * 2.07, b + 0.409, 3.26, 5.711, ivory, 2, 2);
      pediment(attic, f, a, b + 6.52, 10.282, 2.416, 0.23, ivory, 0xaa9b7f);
    } else {
      light(f, attic, a, b + 0.396, 3.41, 5.571, ivory, 2, 2);
      attic.box(a, b + 6.304, 0.07, width + 0.63, 0.611, 1.162, ivory);
    }
  }
}

function canopy(f, p, a, w, label) {
  p.form(
    [
      [a - w / 2, 8.316, 3.891],
      [a + w / 2, 8.316, 3.891],
      [a + w / 2, 12.272],
      [a - w / 2, 12.272],
    ],
    0.118,
    blue,
  );
  p.box(a, 7.698, 4.037, w, 0.642, 0.09, blue);
  p.sign(a, 7.834, 4.108, w * 0.919, 0.399, label, null, butter);
  for (const d of pair) {
    const pos = a + d * w * 0.5;
    p.form(
      [
        [pos, 8.294, 3.87],
        [pos, 12.272],
        [pos, 8.294],
      ],
      0.118,
      blue,
      "side",
    );
    if (f.fine) p.box(pos, 8.197, 2, 0.086, 0.113, 4.107, steel);
  }
}
const steel = 0x505766;
function recordShop(f, p) {
  const { w, h } = f,
    x = w / 2;
  if (f.base >= 14) {
    clapboard(f, p);
    cottageSide(f, p);
    return;
  }
  if (!f.front) return;
  // The low brick shop and the pale siding behind have separate planes.
  for (const [a, label] of [
    [14.45, "146A"],
    [41.73, "PLANET RECORDS"],
  ]) {
    const g = grade(f, a) + 0.116;
    p.box(a, g, 0.132, 4.919, 8.031, 0.323, 0x2b382f);
    p.glass(a, g + 0.512, 0.348, 4.18, 6.674, 7);
    p.box(a + 1.434, g + 3.36, 0.463, 0.168, 1.033, 0.281, brass);
    canopy(f, p, a, 6.13, label);
    path(p, a, 5.96, 7.89);
  }
  for (const [a, span] of [
    [5.748, 8.6],
    [28.36, 13.11],
    [51.347, 8.94],
  ]) {
    light(f, p, a, 2.917, span, 4.72, 0xbebda9, 1, 1, 6);
    if (a > 20 && a < 40) {
      const face = offset(p, 0, 0, 0.443);
      panel(face, a, 3.615, 0.13, 12.42, 2.756, 0x1d2a2b);
      face.sign(a, 4.366, 0.162, 11.63, 1.43, "PLANET RECORDS", null, butter);
      if (f.fine) for (const d of pair) disk(face, a + d * 4.31, 3.937, 0.157, 0.172, butter, 12);
    }
  }
  for (const a of [2.72, 28.368, 55.017]) {
    panel(p, a, 9.691, 0.081, 3.427, 3.27, 0xac946b);
    if (f.fine)
      for (let i = 0; i < 6; i++)
        for (let j = 0; j < 6; j++)
          if ((i + j) % 2 === 0)
            panel(p, a + (i - 2.5) * 0.524, 9.98 + 0.489 * j, 0.135, 0.403, 0.342, 0x754631);
  }
  p.box(x, h - 0.36, 0.217, w, 0.321, 0.592, slate);
  if (f.fine)
    for (const a of [10.797, 18.555]) {
      p.box(a, -0.187, 1.312, 1.741, 2.382, 1.628, 0x383d37);
      p.box(a, 2.204, 1.312, 1.909, 0.254, 1.767, 0x414940);
      p.column(a, 2.451, 1.312, 1.388, 0.82, green);
    }
}
function rowShop(f, p) {
  const { w, h, row } = f,
    x = w / 2;
  if (!f.front) return;
  if (row === 7515) {
    shops(f, p, 12.738, [[1, "", 0x525045]]);
    for (const d of pair) {
      p.box(x + d * (x - 1.084), 0.086, 0.244, 1.877, h, 0.592, ivory);
      disk(p, x + d * 7.817, 10.166, 0.667, 0.621, 0x7c4d3a, 12);
    }
    cornice(f, p, h, 0xb8ae98, umber, 1.23);
  } else {
    shops(f, p, 11.483, [
      [1, "LUXOR CAFÉ", 0x514b40, null, white],
      [1.27, "", 0x604940],
      [1, "", 0x425a45, green],
    ]);
    p.box(x, 11.642, 0.318, w, 1.744, 0.724, 0xbab49e);
    for (const a of centres(5, x, w / 5)) p.box(a, 11.71, 0.727, 0.164, 1.51, 0.114, granite);
    p.box(x, h - 0.678, 0.327, w, 0.457, 0.862, cream);
  }
}
const cream = 0xd6ceb8;
export function drawCourts(f, p, s) {
  switch (f.row) {
    case 7589:
    case 7453:
    case 7433:
    case 7440:
      joined(f, p, s);
      break;
    case 7556:
      storyNine(f, p);
      break;
    case 7547:
      court(f, p);
      break;
    case 7441:
      regency(f, p);
      break;
    case 7456:
      recordShop(f, p);
      break;
    case 7504:
    case 7515:
      rowShop(f, p);
      break;
    default:
      return false;
  }
  return true;
}
