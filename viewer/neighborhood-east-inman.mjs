// The east approach to Inman. For shop labels and the low roof
// estimates at 1164, 1157 and 1046 see NEIGHBORHOOD-EAST.md.
import {
  site,
  facing,
  ground,
  door,
  paving,
  interval,
  metalBand,
  ribbon,
  curtain,
  lobby,
  shade,
  iron,
  sand,
  white,
  ink,
  coal,
  oxblood,
  granite,
  brass,
} from "./neighborhood-east-joinery.mjs";
import { slab, perimeter } from "./neighborhood-east-towers.mjs";
import { archTrim, arched, disk, rail } from "./district-stonework.mjs";

export const inman = {
  7222: site("377-2", "1218–1228 Cambridge Street", "brick", 0xc38740, 4, 9.6, "shop"),
  7197: site("377-3", "1204–1210 Cambridge Street", "wood", 0xc6bfa9, 3, 9.5, "residential"),
  7458: site(
    "338-15",
    "Inman Square Apartments · Prospect Street",
    "brick",
    0x684335,
    13,
    189.7,
    "residential",
    { frontWidth: 14.4, frontX: 3879, frontY: -1640, upper: true, section: true },
  ),
  7185: site("377-4", "Casa Portugal · 1200 Cambridge", "wood", 0xc1c7c3, 3, 24.7, "shop"),
  7305: site("338-19", "An Sibin · 1193 Cambridge", "wood", 0xd0cca8, 3, 189.6, "shop", {
    frontWidth: 47.6,
    roof: 0x474544,
  }),
  7163: site("381-2", "Puritan & Company · 1164–1166 Cambridge", "stone", 0xc0ad90, 1, 8.41, "shop", {
    height: 15.72,
    sourceHeight: 44.2,
    peak: 19.1,
  }),
  16740: site("342-31", "1151–1157 Cambridge Street", "brick", 0x964c36, 2, 190.11, "shop", {
    height: 10.68,
    sourceHeight: 43.5,
    peak: 31.14,
  }),
  7029: site(
    "391-7",
    "Massachusetts Alliance of Portuguese Speakers",
    "stucco",
    0xd8d8d1,
    2,
    9.88,
    "office",
    { height: 28.68, sourceHeight: 62, peak: 32.6 },
  ),
};
export function drawInman(f, p, s) {
  switch (f.row) {
    case 7222:
      yellow(f, p);
      break;
    case 7197:
    case 7185:
    case 7305:
      clapboards(f, p);
      break;
    case 7458:
      prospect(f, p);
      break;
    case 7163:
      puritan(f, p, s);
      break;
    case 16740:
      flooring(f, p, s);
      break;
    case 7029:
      maps(f, p, s);
      break;
    default:
      return false;
  }
  return true;
}

export function sash(f, p, x, y, w, h, color, depth = 0.264) {
  p.box(x, y - 0.32, depth - 0.14, w + 0.42, h + 0.64, 0.23, color);
  p.glass(x, y, depth, w, h, 1);
  if (!f.fine) return;
  p.box(x, y + h * 0.51, depth + 0.092, w, 0.161, 0.138, color);
  p.box(x, y - 0.33, depth + 0.021, w + 0.68, 0.29, 0.548, color);
  for (const side of [-1, 1]) p.box(x + side * w * 0.49, y, depth + 0.042, 0.183, h, 0.21, color);
}

export function awning(p, x, w, y, d, c, edge = c) {
  const t = Math.min(2.37, d * 0.41);
  p.form(
    [
      [x - w / 2, y + t, 0.38],
      [x + w / 2, y + t, 0.38],
      [x + w / 2, y, d + 0.46],
      [x - w / 2, y, d + 0.46],
    ],
    0,
    c,
    "plan",
  );
  for (let k of [-1, 1]) {
    const u = x + (k * w) / 2;
    p.form(
      [
        [u, y + t, 0.38],
        [u, y, d + 0.46],
        [u, y, 0.38],
      ],
      0,
      c,
      "side",
    );
  }
  p.box(x, y - 0.22, d + 0.4, w, 0.33, 0.18, edge);
}

export function vitrine(
  f,
  p,
  left,
  right,
  x,
  h,
  frame,
  label = "",
  color = frame,
  letter = white,
  awningDepth = 0,
  glass = 1,
) {
  const w = right - left,
    mid = (left + right) / 2;
  if (w < 3.31) return;
  const t = Math.min(w - 0.39, w > 18 ? 6.74 : 3.58);
  const doorX = Math.min(right - t / 2 - 0.23, Math.max(left + t / 2 + 0.23, x));
  p.box(mid, -0.84, 0.09, w, h + 0.84, 0.38, frame);
  const top = h - 2.63;
  door(f, p, doorX, t, Math.min(8.18, top - 0.24), frame, 0.59);
  for (const [a, b] of [
    [left + 0.29, doorX - t / 2 - 0.27],
    [doorX + t / 2 + 0.27, right - 0.31],
  ]) {
    if (b - a < 0.78) continue;
    const u = (a + b) / 2,
      v = b - a,
      n = Math.max(1, Math.round(v / 4.76));
    ribbon(f, p, u, 1.62, v, top - 1.63, n, glass, frame, 0.437);
    p.box(u, 1.32, 0.44, v + 0.14, 0.29, 0.424, sand);
    if (f.fine) {
      p.box(u, top - 1.27, 0.511, v, 0.148, 0.32, frame);
      for (let i = 0; i < n; i++)
        p.box(a + (v * (i + 0.5)) / n, 0.36, 0.311, v / n - 0.31, 0.77, 0.136, frame);
    }
  }
  const cap = w - 0.17;
  p.box(mid, top, 0.36, cap, 2.35, 0.54, color);
  if (awningDepth > 0) awning(p, mid, cap, top - 0.32, awningDepth, color);
  if (label)
    p.sign(
      mid,
      top + 0.34,
      0.66,
      Math.min(cap - 0.42, label.length * 0.92 + 0.26),
      1.41,
      label,
      null,
      letter,
    );
  p.box(mid, h - 0.28, 0.53, w, 0.357, 1.29, frame);
}

export function outside(f, p, kind, levels, pitch, frame) {
  const { w, h } = f;
  if (w < 6.38 || h < 9) return;
  const n = interval(w, pitch, 6.37);
  const k = Math.min(levels, Math.floor(h / 8.63)),
    dy = (h - 1.07) / k;
  metalBand(p, w, h - 0.54, 0.58, 0.81, frame);
  for (let j = 0; j < k; j++) {
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) * w) / n,
        y = 1.93 + j * dy;
      sash(f, p, x, y, 3.31, Math.min(dy * 0.59, 6.25), frame);
      if (kind === "brick") p.box(x, y + Math.min(dy * 0.59, 6.25) + 0.28, 0.192, 4.21, 0.48, 0.42, oxblood);
    }
  }
}

function yellow(f, p) {
  const { w, h, fine } = f;
  if (!f.front) return outside(f, p, "brick", 4, 11.29, 0x4d3427);
  const ink = 0x372e24,
    bronze = 0x80512f;
  metalBand(p, w, h - 0.92, 0.94, 1.53, ink);
  metalBand(p, w, h - 1.62, 0.72, 1.13, bronze);
  metalBand(p, w, 34.88, 0.98, 0.74, bronze);
  if (fine)
    for (let i = 0; i < 24; i++) {
      p.box((w * (i + 0.5)) / 24, h - 2.33, 0.49, 0.81, 1.57, 0.93, bronze);
      p.box((w * (i + 0.5)) / 24, h - 2.61, 0.39, 0.43, 0.56, 0.69, 0x6e4a2a);
    }
  const xs = [4.48, 11.12, 17.81, 28.15, 33.85, 39.63, 45.48, 51.31, 57.36];
  for (const x of xs) {
    for (let j = 0; j < 3; j++) {
      const y = 16.11 + j * 10.47;
      sash(f, p, x, y, 3.18, 6.34, ink);
      if (j === 0) {
        p.form(
          [
            [x - 1.81, y + 6.38],
            [x - 2.27, y + 7.75],
            [x + 2.27, y + 7.75],
            [x + 1.81, y + 6.38],
          ],
          0.31,
          0x974526,
        );
        p.box(x, y + 6.34, 0.311, 0.71, 1.81, 0.18, bronze);
      } else p.box(x, y + 6.31, 0.26, 4.15, 0.42, 0.61, bronze);
    }
  }
  vitrine(f, p, 0.47, 25.06, 20.19, 12.01, 0x3c342b, "HOT CHIX BOSTON", 0xe8dfcb, 0x933934, 0, 3);
  vitrine(f, p, 31.72, w - 0.42, 45.39, 12.01, 0x2b4034, "INMAN SQUARE WINE & SPIRITS", 0x314635, 0xd5bc82);
  p.box(28.39, -0.18, 0.131, 5.58, 12.03, 0.51, ink);
  door(f, p, 28.39, 4.13, 8.12, 0x25332a, 0.72);
  p.sign(28.39, 8.84, 0.53, 4.68, 1.07, "1222", null, white);
  for (const x of [0.41, 25.14, 31.33, w - 0.53]) p.column(x, 0.16, 0.59, 1.02, 11.91, bronze);
  metalBand(p, w, 12.06, 0.68, 1.47, coal);
  metalBand(p, w, 12.79, 0.33, 1.64, iron);
}

function clapboards(f, p) {
  const { row, w, h, fine } = f;
  const casa = row === 7185,
    pub = row === 7305;
  if (!f.front) {
    if (pub && facing(f, 118) && w > 28) {
      metalBand(p, w, h - 0.47, 0.47, 0.91, coal);
      metalBand(p, w, 0.17, 1.34, 0.47, 0x6e3c36);
      p.box(8.61, 9.13, 0.4, 2.37, 2.41, 1.17, 0x89857f);
      if (fine) for (let j = 0; j < 8; j++) p.box(8.61, 9.34 + j * 0.216, 1.03, 2.08, 0.061, 0.113, iron);
      return;
    }
    return outside(f, p, "wood", 3, 13.8, white);
  }
  metalBand(p, w, h - 0.66, 0.66, 1.12, white);
  metalBand(p, w, h - 1.03, 0.31, 0.82, granite);
  for (let i of [0.19, w - 0.19]) p.box(i, 0.01, 0.17, 0.398, h - 0.21, 0.43, white);
  if (casa) {
    vitrine(f, p, 0.34, w - 0.37, 7.16, 10.43, 0x292e34, "Casa Portugal", 0x394d60, white, 3.74, 3);
    p.sign(6.54, 7.26, 4.28, 3.37, 0.74, "1200", 0x394d60, white);
    for (let j = 0; j < 2; j++)
      for (const x of [5.89, 19.35]) sash(f, p, x, 12.15 + j * 9.62, 3.89, 6.21, white);
    return;
  }
  if (pub) {
    vitrine(f, p, 0.17, 17.89, 12.41, 12.86, iron, "1199", 0x45464a, white, 2.69);
    door(f, p, 20.66, 4.27, 8.29, white, 0.36);
    vitrine(f, p, 23.44, w - 0.11, 40.48, 12.86, 0x272d2b, "AN SIBIN", 0x2c3836, 0xdec891, 3.31, 3);
    for (const i of [25.03, 45.1]) {
      p.box(i, 10.52, 0.66, 0.57, 1.68, 0.51, ink);
      p.box(i, 10.88, 0.941, 0.42, 0.87, 0.17, 0xdfbb73);
    }
    for (const x of [6.39, 12.19, 20.26, 24.23]) sash(f, p, x, 15.12, 3.28, 7.43, white);
    // Three retained mansard dormers and a narrow projecting bay.
    for (const x of [9.3, 24.08, 38.11]) {
      p.box(x, 25.77, 0.16, 4.51, 5.73, 0.33, white);
      ribbon(f, p, x, 26.32, 3.18, 4.45, 1, 1, iron, 0.39);
      p.box(x, 30.96, 0.341, 5.42, 0.58, 0.92, white);
    }
    p.box(36.81, 13.94, 0.77, 9.91, 9.96, 1.79, white);
    for (const x of [33.44, 36.81, 40.18]) sash(f, p, x, 15.28, 2.71, 6.91, white, 1.84);
    p.box(36.81, 23.68, 1.01, 10.61, 0.54, 2.41, granite);
    return;
  }
  for (const x of [8.7, 34.88, 59.78]) {
    door(f, p, x, 4.19, 8.03, 0x8a392b);
    p.box(x, 8.31, 0.65, 5.57, 0.69, 1.89, white);
  }
  const xs = [3.33, 16.15, 22.91, 28.38, 41.92, 48.96, 54.31, 64.11];
  for (let j = 0; j < 3; j++)
    for (const x of xs) {
      const y = 2.23 + j * 10.54;
      if (j === 0 && Math.abs(x - 59.78) < 5) continue;
      sash(f, p, x, y, 3.08, 6.12, white);
      for (const side of [-1, 1]) p.box(x + side * 2.24, y, 0.22, 1.06, 6.23, 0.17, 0x383530);
      p.box(x, y + 6.48, 0.26, 4.15, 0.33, 0.67, white);
    }
  if (fine)
    for (let i = 0; i < 12; i++) p.box((w * (i + 0.5)) / 12, h - 1.97, 0.41, 0.413, 1.47, 1.37, white);
}

function prospect(f, p) {
  const { w, h, base, fine } = f;
  const east = facing(f, 100),
    west = facing(f, 280);
  const south = facing(f, 189);
  if (w < 4 || h < 7) return;
  if (f.front) {
    lobby(f, p, w * 0.5, w - 0.69, 12.13, "1221", coal, 0x574237, 4.28);
    paving(p, w * 0.5, 10.41, 5.84);
  }
  const tower = south && w > 22 && h > 130;
  if (tower) {
    metalBand(p, w, h - 0.83, 0.73, 0.75, 0x755647);
    p.box(w * 0.32, h - 12.43, 0.11, 2.11, 6.7, 0.31, iron);
    return;
  }
  if (h < 37) {
    if (west && !base) {
      door(f, p, w * 0.51, 4.01, 8.69, 0x3f493c);
      shade(p, w * 0.51, 9.26, 6.72, 2.78, 0xa29784);
    }
    if (h > 19) ribbon(f, p, w / 2, 12, w * 0.72, 5.68, 2, 1, sand);
    metalBand(p, w, h - 0.57, 0.61, 0.86, sand);
    return;
  }
  const long = w > 100;
  const n = long ? 11 : interval(w, 13.64, 7.1);
  const pitch = w / n;
  for (let j = 0; j < 12; j++) {
    const y = 3.54 + j * 9.97 - base;
    if (y < 0.2 || y + 5.37 > h || (f.front && j === 0)) continue;
    for (let i = 0; i < n; i++) {
      const x = pitch * (i + 0.5);
      const stacked = long && [1, 2, 7, 8].includes(i);
      const slot = tower || (south && w < 21 && h > 119);
      const width = slot ? 3.91 : stacked ? 9.36 : Math.min(pitch - 1.21, 6.27);
      const wh = slot ? 1.78 : stacked ? 5.48 : 4.26;
      if (stacked) p.box(x, y - 2.16, 0.098, width + 0.33, 9.37, 0.69, 0xbcafa0);
      ribbon(f, p, x, y, width, wh, stacked ? 3 : 2, 1, 0x908880, stacked ? 0.51 : 0.19);
      if (fine) p.box(x, y - 0.26, 0.44, width + 0.32, 0.294, 0.48, sand);
    }
  }
  metalBand(p, w, h - 0.66, 0.66, 1.41, 0x857566);
}

function puritan(f, p, s) {
  if (!f.front) return;
  const { w, fine } = f;
  const panel = 0xa99573;
  // Three openings below the pale framed parapet. The stepped ends
  // and plant behind it account for the high returns on the low roof.
  p.box(w / 2, s.height - 0.29, -0.42, w, 1.64, 1.29, sand);
  for (let i = 0; i <= 3; i++) {
    const x = 1.08 + ((w - 2.16) * i) / 3;
    p.box(x, -0.51, 0.36, 1.88, i % 3 ? 17.65 : s.peak + 0.51, 1.11, 0xb99f79);
    p.box(x, 16.53, 0.49, 2.41, 0.58, 1.29, sand);
    if (fine) for (let j = 1; j < 13; j++) p.box(x, j * 1.23, 0.931, 1.88, 0.053, 0.09, panel);
  }
  for (let i = 0; i < 3; i++) {
    const x = 1.08 + ((w - 2.16) * (i + 0.5)) / 3,
      b = (w - 2.16) / 3 - 2.07;
    p.box(x, 13.59, 0.19, b, 2.26, 0.43, panel);
    if (fine)
      for (let k = -2; k <= 2; k++) {
        const u = x + k * 2.19;
        p.form(
          [
            [u - 0.81, 14.71],
            [u, 15.53],
            [u + 0.81, 14.71],
            [u, 13.92],
          ],
          0.43,
          sand,
        );
        disk(p, u, 14.71, 0.461, 0.27, panel, 9);
      }
    if (i === 1) ribbon(f, p, x, 1.65, b, 7.88, 3, 3, coal);
    else vitrine(f, p, x - b * 0.5, x + b * 0.5, i === 0 ? 5.53 : w - 4.61, 11.04, coal);
    awning(p, x, b, 8.79, 3.47, 0x433f3b);
  }
  p.box(w * 0.5, 11.19, 0.46, w - 4.18, 2.24, 0.44, 0x98453e);
  p.sign(w * 0.5, 11.58, 0.714, 25.67, 1.51, "PURITAN & COMPANY", null, 0xe8cfad);
  p.sign(8.25, 11.71, 0.716, 8.61, 1.17, "OYSTER BAR", null, 0xe8cfad);
  p.box(21.83, 15.69, -45.41, 9.36, 2.92, 4.57, zincGray);
}
const zincGray = 0x818785;

function flooring(f, p, s) {
  if (!f.front) return;
  const { w, fine } = f;
  // One story at the back. Two successively higher planes follow the
  // class-6 roof medians to the tall Cambridge Street parapet.
  const outline = [
    [0.16, -0.13],
    [46.44, -0.13],
    [46.44, -51.13],
    [45.81, -63.44],
    [24.44, -63.44],
    [24.33, -51.37],
    [0.59, -51.37],
  ];
  const rise = ([, z]) => 28.97 + z * 0.054;
  perimeter(p, outline, (_q, _w, side) => side(() => s.height - 0.23, rise, 0x9a543b));
  slab(p, outline, rise, 0x795c4d);
  p.box(w / 2, 11.06, 0.28, w, 0.54, 0.85, mocha);
  p.box(w / 2, 27.57, 0.26, w, 0.71, 0.91, oxblood);
  for (let i = 0; i < 5; i++) {
    const x = 4.24 + (i * (w - 8.48)) / 4;
    sash(f, p, x, 16.18, 3.19, 7.72, 0x603a2b);
    p.box(x, 24.01, 0.241, 4.49, 0.42, 0.47, 0xb99467);
  }
  for (const x of [8.61, w - 8.61]) {
    p.box(x, 24.18, 0.267, 1.54, s.peak - 24.18, 0.94, oxblood);
    p.box(x, 28.32, 0.34, 1.99, 0.69, 1.13, 0x965338);
    disk(p, x, 27.14, 0.84, 0.46, sand);
  }
  if (fine) for (let i = 0; i < 41; i++) p.box(((i + 0.5) * w) / 41, 26.38, 0.27, 0.54, 1.4, 0.71, oxblood);
  vitrine(f, p, 0.22, 23.79, 13.41, 10.81, coal, "1157", 0x343334);
  vitrine(f, p, 24.06, w - 0.16, 29.71, 10.81, 0x533c2b, "1151–1153", 0x382f29);
}
const mocha = 0x714535;

function maps(f, p, s) {
  const { w, h, fine } = f;
  if (f.front) {
    p.box(w / 2, h - 0.26, -0.44, 12.51, 1.04, 1.42, white);
    for (const x of [20.44, 44.04]) p.box(x, h - 0.15, -38.81, 5.21, s.peak - h + 0.15, 6.14, zincGray);
    if (f.dist > 490) return;
    for (let i = 0; i < 5; i++) {
      const x = (w * (i + 0.5)) / 5;
      ribbon(f, p, x, 17.14, 8.63, 6.49, 3, 1, coal);
      if (fine) p.box(x, 19.22, 0.27, 8.51, 0.12, 0.24, coal);
    }
    for (let i = 0; i < 7; i++) {
      const x = (w * (i + 0.5)) / 7;
      if (i === 3 || i === 6) door(f, p, x, 5.31, 8.31, coal);
      else ribbon(f, p, x, 1.2, w / 7 - 0.43, 9.52, 2, 1, iron);
      p.box(x, 11.41, 0.26, w / 7, 0.44, 0.52, 0x78726c);
    }
    p.sign(w / 2, 12.27, 0.24, 37.11, 2.03, "Massachusetts Alliance of Portuguese Speakers", null, 0x344c6d);
    metalBand(p, w, 26.64, 0.55, 0.82, iron);
    if (fine) for (let i = 1; i < w - 1; i += 0.74) p.box(i, 26.24, 0.33, 0.31, 0.58, 0.61, coal);
  } else if (facing(f, 112)) outside(f, p, "stone", 2, 12.52, iron);
}
