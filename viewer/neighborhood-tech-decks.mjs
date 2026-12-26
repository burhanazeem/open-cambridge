// Three unmeshed garages had inherited the heights of adjacent towers.
// Keep the database values for inspection and fit the illustrated decks
// to the airborne returns instead. See walk/NEIGHBORHOOD-TECH.md.
import { faces, near, portal, sash, iron } from "./neighborhood-tech-detail.mjs";
const concrete = 0xafa99f,
  beam = 0xa09f99,
  maroon = 0x8a493b,
  terra = 0x935845;
const slot = 0x373b3f,
  soffit = 0x515456,
  silver = 0xadada8;
const parking = (id, name, bearing, frontWidth, sourceHeight, height, peak, floors, kind, tone) => ({
  id,
  name,
  bearing,
  frontWidth,
  sourceHeight,
  height,
  peak,
  floors,
  kind,
  tone,
  use: "civic",
  roof: 0x797976,
  blank: true,
});
export const decks = {
  4142: parking("695-3", "80 Landsdowne Street garage", 329, 14.6, 240.3, 66, 94, 6, "brick", 0x77544f),
  4221: parking("665-14", "30 Pilgrim Street garage", 38.4, 100.6, 123.2, 64, 78, 6, "concrete", 0xaba599),
  14033: parking("662-11", "55 Franklin Street garage", 218.4, 186.8, 133.2, 29, 81, 5, "concrete", 0xb9b6b0),
};
const far = (f) => f.dist > (f.mobile ? 360 : 485);

// Elevator housings. The three garages have quite different outlines.
// These are placed from the cell medians in their own frontage axes.
function headhouse(p, x, z, w, d, base, peak, wall, top = beam) {
  p.box(x, base - 0.25, z, w, peak - base, d, wall);
  p.box(x, peak - 0.31, z, w + 0.75, 0.44, d + 0.81, top);
  const rise = peak - base;
  for (const side of [-1, 1]) {
    p.box(x, peak - 1.36, z + (side * d) / 2, w, 0.45, 0.41, top);
    p.box(x, peak - 8.14, z + side * (d / 2 + 0.21), w * 0.44, 4.77, 0.52, soffit);
    for (let k = 0; k < 5; k++)
      p.box(x, peak - 7.71 + 0.88 * k, z + side * (d / 2 + 0.48), w * 0.44, 0.19, 0.21, beam);
    p.box(x + side * (w * 0.43), base + 0.36, z, 0.71, rise - 0.74, d + 0.74, wall);
  }
}
function lifts(f, p) {
  switch (f.row) {
    case 4142:
      headhouse(p, 3.43, -10.81, 19.21, 21.12, 66, 84, 0x805d56);
      headhouse(p, -198.14, -13.9, 18.83, 22.5, 66, 94, 0x88655c);
      break;
    case 4221:
      headhouse(p, 91.01, -13.66, 17.9, 26.31, 64, 78, 0xada293);
      headhouse(p, 72.73, -182.13, 17.49, 20.83, 64, 77, 0x9c9485);
      break;
    case 14033:
      headhouse(p, -6.66, -14.25, 16.68, 28.07, 29, 78, maroon);
      headhouse(p, -6.66, -183.35, 17.31, 22.99, 59, 74, maroon);
      headhouse(p, 261.84, -170.4, 16.39, 18.94, 29, 81, 0x936459);
      break;
  }
}

// The Franklin street wall steps back about thirty feet above two
// levels. One shoulder of the upper deck tapers toward the street turn.
// Keep the full stepped silhouette visible from either approach.
function franklinUpper(f, p) {
  const points = [
    [-15.31, -31],
    [235, -31],
    [262.91, -107.5],
    [262.91, -195.37],
    [-16.21, -195.37],
  ];
  p.form(
    points.map(([x, z]) => [x, 59, z]),
    0,
    0x7d7c7d,
    "plan",
  );
  for (const [i, [a, b]] of points.entries()) {
    const [c, d] = points[(i + 1) % points.length];
    const dx = c - a,
      dz = d - b;
    const len = Math.hypot(dx, dz);
    const theta = Math.atan2(-dz, dx);
    const strip = (s, y, z, w, h, thickness, shade) => {
      p.box(a + (dx * s - dz * z) / len, y, b + (dz * s + dx * z) / len, w, h, thickness, shade, 0, theta);
    };
    strip(len / 2, 28.78, -0.32, len + 0.33, 30.22, 0.76, slot);
    const n = Math.max(1, Math.round(len / 24.6));
    for (let j = 0; j < 3; j++) {
      const y = 29 + j * 10;
      strip(len / 2, y + 5.82, 0.27, len + 0.71, 4.19, 0.76, concrete);
      if (!far(f)) strip(len / 2, y + 9.16, 0.51, len + 0.37, 0.19, 0.33, 0x777973);
    }
    for (let j = 0; j <= n; j++) strip((j * len) / n, 28.8, 0.48, 1.92, 30.16, 1.28, concrete);
  }
}

function parkingSign(p, x, y, z, width, label = "P") {
  const blue = 0x295584;
  p.box(x, y - 0.1, z, width + 0.31, width + 0.28, 0.34, 0x535e66);
  p.sign(x, y, z + 0.19, width, width, label, blue, 0xefefea);
}

// Lit jambs and gate arms belong to the solid facade, never an implied
// turn into an interior. The offset to the street remains unchanged.
export function gate(f, p, x, b, h, barrier = false) {
  p.box(x, -0.17, 0.15, b, h + 0.11, 0.35, 0x23282a);
  p.box(x, 0.09, 0.37, b - 0.29, 1.02, 0.13, 0x555653);
  p.box(x, h - 2.2, 0.29, b - 0.04, 1.99, 0.41, soffit);
  p.box(x, h - 0.74, 0.48, b, 0.81, 1.06, concrete);
  if (near(f)) {
    p.box(x, h - 1.63, 0.56, 3.15, 0.16, 0.33, 0xffedc6);
    for (const side of [-1, 1]) {
      const inner = x + side * b * 0.31,
        outer = x + side * b * 0.445;
      p.form(
        [
          [inner, 1.37],
          [outer, 0.08],
          [outer, h - 2.18],
          [inner, h - 3.5],
        ],
        0.445,
        side === 1 ? 0x4b5050 : 0x555550,
      );
    }
    p.box(x, 0.03, 0.479, b * 0.87, 0.57, 0.135, 0x57585a);
    p.box(x, 1.49, 0.41, b * 0.59, 0.37, 0.085, 0x424545);
    for (const side of [-1, 1]) {
      const a = x + side * (b / 2 - 0.68);
      p.box(a, 0.05, 0.46, 0.86, h - 1.17, 0.31, 0x787976);
      p.column(a, -0.32, 1.21, 0.37, 3.84, 0xe4af38);
      if (barrier && side === -1) {
        p.box(a, 0.13, 0.78, 1.23, 3.54, 0.74, 0x496882);
        p.box(x, 3.18, 0.86, b - 2.29, 0.31, 0.23, 0xdad5c8);
        for (let j = -1; j <= 1; j++) p.box(x + b * j * 0.21, 3.23, 0.991, 1.15, 0.21, 0.08, 0xad3c31);
      }
    }
  }
}

function lattice(f, p, y, high) {
  const { w } = f;
  if (!near(f) || w < 5.91) return;
  const n = Math.ceil(w / 5.18);
  for (let i = 1; i < n; i++) p.box((i * w) / n, y, 0.33, 0.18, high, 0.37, silver);
  p.box(w / 2, y + 0.52 * high, 0.34, w - 0.23, 0.32, 0.49, silver);
  if (!f.fine) return;
  // Silver-framed screens with opened slats, visible at the sidewalk.
  const k = Math.floor(high / 0.86);
  for (let i = 0; i < k; i++)
    p.box(w / 2, y + (high * (i + 0.5)) / k, 0.207, w - 0.37, 0.088, 0.123, 0x878b88);
}

function landsdowne(f, p) {
  const { w, h, front } = f;
  if (far(f) || w < 4) return true;
  const gateWall = faces(f, 329) && w > 17.3 && w < 18.6;
  const side = faces(f, 329) || faces(f, 59, 18);
  // Separate the two mapped driveways from adjacent glazed stairs.
  if (!side) return openDeck(f, p);
  const color = 0x6d514b;
  const paired = front || w > 24;
  p.box(w / 2, h - 0.36, 0.24, w, 0.43, 0.67, beam);
  if (w < 7.51) {
    p.box(0.14, 0.18, 0.13, 0.27, h - 0.89, 0.31, color);
    return true;
  }
  for (let i = 0; i < 3; i++) {
    const y = 0.45 + i * 21.77;
    const high = 18.56;
    const start = !i && gateWall ? 10.17 : 0;
    const width = w - 1.21,
      visible = high - start;
    if (paired) {
      sash(f, p, w / 2, y, width, high, Math.ceil(w / 6), 2, iron, 5);
      p.box(w * 0.46, y, 0.46, 0.33, high, 0.61, silver);
      p.box(w / 2, y + high * 0.54, 0.44, width, 0.43, 0.7, silver);
    } else {
      p.box(w / 2, y + start, 0.067, width, visible, 0.18, 0x514e4a);
      p.box(w / 2, y + start + visible * 0.51, 0.15, width, 0.67, 0.2, concrete);
      lattice(f, p, y + start, visible);
    }
    p.box(w / 2, y + high, 0.25, w - 0.71, 0.44, 0.68, color);
    p.box(w / 2, y + high + 0.45, 0.32, w - 0.54, 0.21, 0.73, 0x8c6458);
  }
  for (const side of [-1, 1]) {
    p.box(w / 2 + side * (w / 2 - 0.36), 0.15, 0.34, 0.76, h - 0.61, 0.77, color);
  }
  if (front) {
    portal(f, p, w / 2, 10.74, 10.42, iron, "80", 0.98);
    p.sign(1.48, 5.62, 0.92, 2.34, 2.4, "80", 0xe3e0d6, 0x54443b);
  } else if (gateWall) {
    gate(f, p, w / 2, w - 0.56, 10.95);
    parkingSign(p, w / 2, 11.48, 0.9, 3.53);
  }
  return true;
}

function openDeck(f, p) {
  const { w, h, front, row } = f;
  if (far(f) || w < 5) return true;
  const pilgrim = row === 4221,
    green = row === 14033 && faces(f, 38) && w > 240;
  const access = green || front;
  const levels = row === 14033 ? 2 : 6;
  const drive = pilgrim ? 38.4 : 39.8;
  const offset = access && !green ? drive : 0;
  const n = Math.max(1, Math.round((w - (access ? drive : 0)) / 22.7)),
    dx = (w - (access ? drive : 0)) / n;
  const ground = row === 14033 ? 16.4 : 12.71;
  const step = (h - ground) / (levels - 1);
  for (let j = 0; j < levels; j++) {
    const y = j ? ground + (j - 1) * step : 0;
    const height = j ? step : ground;
    const width = j || !access ? w : w - drive;
    const center = j || !access ? w / 2 : offset + width / 2;
    const base = j === 0 ? 0.6 : 0;
    const top = height - (j === 0 ? 4.12 : 4.3);
    p.box(center, y + base, 0.13, width - 0.09, top - base, 0.3, slot);
    p.box(center, y + top - 0.89, 0.23, width, 0.97, 0.25, soffit);
    p.box(w / 2, y + top, 0.33, w, 4.29, 0.74, concrete);
    p.box(w / 2, y + height - 0.91, 0.51, w, 0.15, 0.48, 0x77746f);
    if (pilgrim && j === 1) p.box(w / 2, y + top + 0.34, 0.64, w, 2.47, 0.33, terra);
    if (f.fine && j === 0 && access) {
      const count = Math.round(width / 0.94);
      for (let k = 0; k < count; k++)
        p.box(offset + ((k + 0.5) * width) / count, 0.36, 0.43, 0.11, top - 0.26, 0.17, 0x748479);
      p.box(center, top - 0.86, 0.49, width, 0.22, 0.26, 0x718276);
    }
    if (near(f) && j > 0) {
      p.box(w / 2, y + 0.47, 0.302, w, 0.108, 0.139, 0x6e7070);
      for (let i = 0; i < n; i++) {
        const x = offset + dx * (i + 0.5);
        if ((j + i) % 3 !== 1) p.box(x, y + top - 0.74, 0.38, 2.97, 0.11, 0.13, 0xcfcbbc);
        if (f.fine) {
          p.box(x - dx * 0.33, y, 0.246, 0.78, top - 0.83, 0.191, 0x4c4f4d);
          if (dx > 10 && (j + i) % 4 !== 1) {
            const a = x + 0.41;
            const tone = [0x52534e, 0x4c555a, 0x383c40][(i + 3 * j) % 3];
            p.form(
              [
                [a - 3.75, y],
                [a - 2.25, y + 1.39],
                [a + 1.83, y + 1.42],
                [a + 3.11, y + 0.63],
                [a + 3.84, y],
              ],
              0.314,
              tone,
            );
            p.box(a, y + 0.4, 0.344, 3.89, 0.69, 0.086, 0x292e31);
          }
        }
      }
    }
  }
  for (let i = 0; i <= n; i++) {
    const x = offset + i * dx;
    p.box(x, 0.1, 0.49, 1.67, h - 0.1, 1.17, concrete);
    if (row !== 4142) p.box(x, 0.02, 0.58, 2.05, ground + (pilgrim ? 0 : 4.17), 1.34, terra);
  }
  if (access) {
    const start = green ? w - drive : 0;
    const count = pilgrim ? 3 : 2;
    const span = drive / count;
    for (let k = 0; k < count; k++) {
      const x = start + span * (k + 0.5);
      gate(f, p, x, span - 1.32, ground - 3.61, pilgrim);
      if (k) p.box(x - span / 2, 0.01, 0.58, 1.63, ground, 1.42, pilgrim ? beam : maroon);
    }
    p.box(green ? w - 0.63 : 0.63, 0.02, 0.61, 1.88, ground + 4.39, 1.28, maroon);
    parkingSign(p, start + drive * 0.27, ground - 3.29, 1.14, 2.35);
    if (!green)
      p.sign(start + drive + 1.5, 6.45, 1.34, 2.95, 1.87, pilgrim ? "30" : "55", 0x3e5666, 0xf2eeec);
  }
  p.box(w / 2, h - 0.4, 0.57, w + 0.32, 0.46, 1.25, 0x9e9992);
  return true;
}

export function onDeck(f, p) {
  if (f.front) {
    if (f.row === 14033) franklinUpper(f, p);
    lifts(f, p);
  }
  return f.row === 4142 ? landsdowne(f, p) : openDeck(f, p);
}
