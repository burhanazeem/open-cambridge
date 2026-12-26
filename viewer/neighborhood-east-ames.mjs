// The presidential house and first residence hall use closely related
// orders but quite different proportions. E14 sits across Amherst, west
// of the separate, existing study for the Wiesner Building.
import { arched, archTrim, roundHead, disk, stroke, pi } from "./district-stonework.mjs";
import {
  coal,
  iron,
  ink,
  zinc,
  nickel,
  white,
  granite,
  sand,
  site,
  door,
  facing,
  ground,
  interval,
  metalBand,
  paving,
  ribbon,
  shade,
  curtain,
  mechanical,
  factorySash,
} from "./neighborhood-east-joinery.mjs";
import { stoop } from "./neighborhood-east-works.mjs";
const extra = { upper: true, section: true, inset: 65 };
export const ames = {
  3979: site("696-7", "MIT E1 · Gray House", "stone", 0xcfc8b7, 2, 155.5, "residential", {
    ...extra,
    frontWidth: 43.74,
    roof: 0x6d706e,
  }),
  4048: site("696-5", "MIT E2 · 70 Amherst", "stone", 0xc3bca9, 4, 335.9, "residential", {
    ...extra,
    frontWidth: 99.4,
    roof: 0x71746d,
  }),
  4207: site("672-6", "MIT E14 · Media Lab", "glass", 0x65747b, 6, 156, "academic", {
    ...extra,
    frontWidth: 64.8,
    roof: 0x9ea8a8,
  }),
  14062: site("620-80", "139 Main · Luke Building", "brick", 0x9f4a34, 5, 185.2, "office", {
    ...extra,
    frontWidth: 92.49,
    roof: 0x7c7770,
  }),
};

const pale = 0xdad6c9,
  shadeStone = 0xaaa18b,
  silver = 0xc1c6c7;
function cornice(f, p, y, rich = false) {
  const { w, fine } = f;
  for (const [d, h, a, c] of [
    [0.12, 0.54, 0.53, shadeStone],
    [0.66, 0.34, 0.97, sand],
    [0.98, 1.01, 0.83, 0xb6ae9c],
    [1.99, 0.39, 1.13, pale],
    [2.37, 0.67, 1.06, shadeStone],
    [3.04, 0.37, 1.66, white],
    [3.41, 0.53, 1.91, sand],
    [3.94, 0.49, 2.08, pale],
  ])
    metalBand(p, w, y + d, h, a, c);
  if (fine && rich && !f.mobile) {
    const n = Math.max(1, Math.round(w / 1.27));
    for (let i = 0; i < n; i++) p.box((w * (i + 0.5)) / n, y + 2.34, 1.06, 0.67, 0.72, 0.71, pale);
  }
}
function pilaster(f, p, x, y, h, w, z) {
  const { box } = p;
  box(x, y, z, w, h, 0.97, pale);
  box(x, y, z, w * 1.27, 1.41, 1.56, sand);
  box(x, y + 1.44, z, w * 1.14, 0.44, 1.21, pale);
  box(x, y + h - 2.18, z, w * 1.11, 0.38, 1.32, sand);
  box(x, y + h - 1.73, z, w * 1.22, 1.21, 1.49, pale);
  box(x, y + h - 0.52, z, w * 1.53, 0.57, 1.84, sand);
  if (f.fine) {
    // Flute shadows, a leaf fan and two curled volutes.
    for (let j = -2; j <= 2; j++) {
      box(x + j * w * 0.173, y + 2.04, z + 0.489, w * 0.056, h - 4.28, 0.049, 0xb9b39f);
      const t = x + j * 0.29;
      p.form(
        [
          [x + j * 0.14, y + h - 1.94],
          [t + 0.26, y + h - 1.09],
          [t, y + h - 0.61],
          [t - 0.23, y + h - 1.09],
        ],
        z + 0.764,
        j % 2 ? sand : 0xbdb5a0,
      );
    }
    for (const sign of [-1, 1]) {
      disk(p, x + w * 0.49 * sign, y + h - 0.91, z + 0.77, 0.432, shadeStone, 13);
      disk(p, x + w * 0.49 * sign, y + h - 0.91, z + 0.79, 0.325, pale, 13);
      disk(p, x + w * 0.49 * sign, y + h - 0.91, z + 0.81, 0.149, sand, 10);
    }
  }
}
function oldSash(f, p, x, y, w, h, frame = 0xb6b6aa, archedTop = 0, depth = 0.182) {
  p.box(x, y - 0.14, 0.012, w + 0.64, h + 0.31, 0.23, 0x6f6a60);
  p.glass(x, y, depth, w, h, 4);
  const simple = !f.fine && (f.mobile || f.dist > 271);
  if (archedTop) {
    arched(p, x, y + h, depth + 0.02, w * 0.5, archedTop, y + h - 0.14, 0x454c4e);
    archTrim(p, x, y + h, depth + 0.13, w * 0.5, archedTop, 0.55, pale);
    if (f.fine)
      for (let k = 1; k < 6; k++) {
        const a = (k * pi) / 6;
        stroke(
          p,
          x,
          y + h,
          x + Math.cos(a) * w * 0.5,
          y + h + Math.sin(a) * archedTop,
          depth + 0.17,
          0.09,
          frame,
        );
      }
  }
  if (simple) return;
  p.box(x, y - 0.41, 0.16, w + 0.95, 0.39, 0.91, sand);
  p.box(x, y + h - 0.13, depth + 0.02, w + 0.22, 0.22, 0.24, frame);
  for (const s of [-1, 1]) p.box(x + s * w * 0.5, y, depth + 0.024, 0.184, h, 0.28, frame);
  p.box(x, y + 0.51 * h, depth + 0.064, w, 0.18, 0.26, frame);
  if (f.fine) {
    for (const j of [-1, 1]) p.box(x + (w * j) / 6, y, depth + 0.052, 0.089, h, 0.096, frame);
    if (!f.mobile) for (const d of [0.23, 0.75]) p.box(x, y + d * h, depth + 0.023, w, 0.103, 0.156, frame);
  }
}

function grayDrive(p) {
  // Each bent strip runs between a surveyed retaining wall and garden
  // wall. The two legs meet at a continuous landing at the front door.
  for (const leg of [
    [
      [1.61, 2.38],
      [-2.14, 2.33],
      [-8.44, 7.09],
      [-14.12, 14.51],
      [-17.75, 25.27],
      [-17.88, 32.9],
      [-11.61, 32.9],
      [-11.57, 27.71],
      [-9.61, 19.88],
      [-5.98, 14.31],
      [-2.27, 10.89],
      [2.13, 8.6],
      [8.53, 7.16],
      [17.84, 7.17],
      [19.53, 4.71],
    ],
    [
      [44.31, 2.42],
      [48.83, 2.27],
      [53.74, 5.55],
      [58.02, 9.78],
      [62.03, 16.19],
      [64.22, 24.97],
      [64.66, 32.88],
      [57.74, 32.88],
      [57.71, 27.31],
      [56.98, 23.05],
      [55.13, 18.14],
      [52.83, 14.86],
      [48.98, 11.04],
      [44.47, 8.51],
      [36.77, 6.99],
      [28.53, 7.26],
      [26.56, 4.61],
    ],
  ])
    p.apron(leg, 0xdddbd4);
  paving(p, 23.04, 6.57, 4.37);
}
function urn(f, p, x, y, d) {
  const color = 0xc2b69d;
  for (const [a, h, r] of [
    [0, 0.33, 1.17],
    [0.31, 0.56, 0.74],
    [0.84, 0.45, 1.15],
    [1.23, 0.94, 1.52],
    [2.15, 0.38, 1.92],
  ])
    p.column(x, y + a, d, r, h, color);
  if (f.fine)
    for (let j = 0; j < 8; j++) {
      const t = (j * pi) / 4;
      p.box(x + 0.73 * Math.cos(t), y + 1.25, d + 0.73 * Math.sin(t), 0.082, 0.88, 0.093, shadeStone);
    }
}

function graySash(f, p, x, y, w, h, floor, balcony) {
  p.box(x, y - 0.65, 0.15, w + 1.93, h + 1.56, 0.51, sand);
  p.box(x, y - 0.32, 0.18, w + 0.69, h + 0.7, 0.58, pale);
  p.box(x, y - 0.27, 0.21, w + 0.49, h + 0.58, 0.69, 0x54514a);
  p.glass(x, y, 0.591, w, h, 4);
  p.box(x, y, 0.63, 0.18, h, 0.149, pale);
  for (let i = 1; i < 4; i++)
    p.box(x, y + (i * h) / 4, 0.634, w, floor && i === 2 ? 0.143 : 0.067, 0.121, pale);
  if (!balcony) return;
  p.box(x, y - 0.49, 0.89, w + 1.34, 0.42, 1.91, shadeStone);
  p.box(x, y + 1.89, 1.83, w + 0.89, 0.13, 0.181, pale);
  p.box(x, y + 0.02, 1.17, w + 0.34, 0.63, 0.97, 0x566b41);
  if (f.fine)
    for (let j = 0; j < 10; j++) {
      p.box(x + (w + 0.89) * (j / 9 - 0.5), y - 0.17, 1.81, 0.082, 2.11, 0.093, nickel);
      p.box(
        x + (w - 0.14) * (j / 9 - 0.5),
        y + 0.48,
        1.17,
        0.49,
        0.41 + 0.36 * Math.cos(9.56 * j),
        0.57,
        0x4b5f37,
        0.18 * Math.cos(j),
      );
    }
}

function gray(f, p) {
  const { w, h, base, front, fine } = f;
  if (base) {
    if (h < 10) return true;
    f.tone = 0xc7c2b4;
    const n = interval(w, 12.38, 7.11);
    for (let i = 0; i < n; i++)
      oldSash(f, p, (w * (i + 0.5)) / n, 4.87, Math.min(6.93, w / n - 2.01), 6.13, 0xaca796);
    metalBand(p, w, h - 0.91, 0.55, 0.87, sand);
    metalBand(p, w, h - 0.36, 0.39, 1.17, pale);
    if (fine) for (let i = 1; i < w; i += 2.21) p.box(i, h - 0.81, 0.79, 0.32, 0.38, 0.81, shadeStone);
    return true;
  }
  if (h < 15) {
    if (w > 30) for (let i = 0; i < 3; i++) oldSash(f, p, (w * (i + 0.5)) / 3, 3.54, 4.14, 5.74);
    metalBand(p, w, h - 0.63, 0.69, 0.79, sand);
    return true;
  }
  metalBand(p, w, -0.77, 2.78, 0.44, 0xb4ad9e);
  metalBand(p, w, 2, 0.41, 0.86, sand);
  cornice(f, p, h - 7.91, front || facing(f, 155.5));
  metalBand(p, w, h - 3.43, 3.28, 0.49, 0xc9bea5);
  metalBand(p, w, h - 0.34, 0.41, 0.72, shadeStone);
  const center = w / 2;
  const main = front || (w > 42 && facing(f, 335.5));
  const count = main ? 3 : interval(w, 12.42, 7.71);
  for (let i = 0; i < count; i++) {
    const x = ((i + 0.5) * w) / count;
    if (!(front && i === 1)) graySash(f, p, x, 4.19, main ? 5.59 : 4.71, 10.16, true, front);
    graySash(f, p, x, 19.98, main ? 4.59 : 4.27, 6.49, false, false);
  }
  if (!front) {
    if (facing(f, 155.5) && w > 27) pilaster(f, p, f.X < 6780 ? 1.52 : w - 1.57, 2.29, h - 10.14, 2.08, 0.64);
    return true;
  }
  for (const u of [1.41, w - 1.41]) {
    pilaster(f, p, u, 2.29, h - 10.14, 2.13, 0.68);
    urn(f, p, u, h - 0.03, -0.81);
  }
  grayDrive(p);
  const y = ground(f, center),
    d = 1.19;
  p.box(center, y - 0.48, 1.14, 8.81, d + 0.48, 2.36, granite);
  for (let k = 0; k < 3; k++)
    p.box(center, y - 0.17, 2.72 + k * 0.78, 8.84 + 0.29 * k, d - 0.36 * k, 0.8, sand);
  p.box(center, y + d, 0.48, 8.03, 14.47, 1.13, 0x494237);
  for (const side of [-1, 1]) {
    const x = center + side * 1.89;
    p.box(x, y + d + 0.09, 1.08, 3.76, 14.21, 0.24, pale);
    for (let j = 0; j < 3; j++) {
      const h = y + d + 0.27 + j * 4.67;
      p.box(x, h, 1.18, 3.43, 4.33, 0.17, 0x383731);
      if (fine && !f.mobile)
        for (let t = 0; t < 7; t++)
          for (const sign of [-1, 1]) {
            const u = x - 1.47 + t * 0.49;
            for (let k = 0; k < 3; k++) {
              stroke(p, u, h + 0.08 + k * 1.41, u + sign * 0.43, h + 1.41 + k * 1.41, 1.28, 0.042, pale);
            }
          }
    }
    p.box(center + side * 4.57, y + d, 0.61, 1.11, 14.89, 1.36, sand);
    p.box(center + side * 4.87, 14.48, 1.29, 0.65, 2.59, 1.31, pale);
    p.box(center + side * 4.39, 4.68, 2.99, 0.1, 0.121, 4.21, white);
    for (let j = 0; j < 8; j++) p.box(center + side * 4.39, 1.24, 1.43 + j * 0.51, 0.083, 3.48, 0.096, white);
    urn(f, p, center + side * 5.91, 1.67, 2.18);
  }
  p.box(center, 16.14, 0.88, 11.46, 0.68, 2.19, sand);
  p.box(center, 16.72, 1.06, 12.26, 0.43, 2.68, pale);
  if (fine)
    for (let j = 0; j < 20; j++) p.box(center + (j - 9.5) * 0.54, 15.73, 1.28, 0.24, 0.46, 0.61, pale);
  return true;
}
function runkle(f, p) {
  const { w, h, fine } = f;
  const edge = 4.67;
  const step = (w - 2 * edge) / 5;
  for (let k = 0; k < 6; k++) {
    const x = edge + k * step;
    p.column(x, 1.29, 7.71, 2.43, 38.08, pale);
    for (const [y, size, d] of [
      [1.29, 0.67, 3.67],
      [1.89, 0.41, 3.3],
      [2.32, 0.47, 2.76],
      [36.76, 0.39, 2.76],
      [37.17, 0.61, 3.21],
      [37.79, 0.93, 3.57],
    ])
      p.column(x, y, 7.71, d, size, sand);
    p.box(x, 38.68, 7.71, 3.81, 0.83, 3.81, pale);
    if (fine && !f.mobile)
      for (let j = 0; j < 9; j++) {
        const a = (j * pi) / 8;
        p.box(x + Math.cos(a) * 1.197, 2.84, 7.71 + 1.197 * Math.sin(a), 0.113, 33.74, 0.084, 0xb4b09d);
      }
  }
  p.box(w / 2, -0.26, 4.8, w - 3.3, 1.61, 9.75, granite);
  p.box(w / 2, 0.59, 10.33, w - 3.33, 0.38, 1.35, sand);
  p.box(w / 2, -0.19, 11.67, w - 3.36, 0.82, 1.36, granite);
  p.box(w / 2, 39.26, 5.02, w - 2.73, 2.03, 10.19, pale);
  p.box(w / 2, 40.32, 5.02, w - 2.18, 1.02, 10.54, sand);
  p.box(w / 2, 41.11, 10.11, w - 3.77, 3.26, 0.37, 0x9c9a8a);
  p.box(w / 2, 44.21, 10.08, w - 3.42, 0.42, 0.77, pale);
  if (fine)
    for (let j = 0; j < 36; j++) p.box(2.35 + ((w - 4.7) * j) / 35, 41.24, 10.39, 0.46, 3.28, 0.44, pale);
  paving(p, w * 0.5, w - 4.02, 15.77);
  for (let i = 0; i < 5; i++) {
    const x = edge + (i + 0.5) * step;
    oldSash(f, p, x, 46.13, 4.29, 10.06, 0xd1cfc0, 2.71);
    for (let j = 0; j < 3; j++) oldSash(f, p, x, 4.93 + j * 11.66, 4.19, 7.83);
  }
}
function senior(f, p) {
  const { w, h, base, fine, front } = f;
  if (w < 7) return true;
  const tall = h > 65;
  cornice(f, p, h - 4.42, tall && facing(f, 335.8));
  if (base) {
    const n = interval(w, 10.8, 6.18);
    for (let i = 0; i < n; i++) oldSash(f, p, (w * (i + 0.5)) / n, 4.08, 3.88, 8.17);
    return true;
  }
  metalBand(p, w, -0.46, 2.31, 0.71, granite);
  metalBand(p, w, 1.84, 0.41, 0.95, pale);
  if (tall && facing(f, 335.8)) {
    runkle(f, p);
    return true;
  }
  const court = tall && facing(f, 155.8);
  const n = tall ? 6 : 4,
    qty = interval(w, 8.76, 5.7),
    rise = (h - 5.13) / n;
  const doorAt = front ? 24.51 : court ? w * 0.78 : -23;
  for (let j = 0; j < n; j++)
    for (let k = 0; k < qty; k++) {
      const x = ((k + 0.5) * w) / qty;
      if (j === 0 && Math.abs(x - doorAt) < 6.14) continue;
      const width = Math.min(4.01, (w / qty) * 0.59);
      oldSash(f, p, x, j * rise + 2.72, width, rise - 2.97, 0xbebeb4, court && j === 4 ? 1.66 : 0);
    }
  if (!front && !court) return true;
  p.box(doorAt, 0.14, 0.38, 9.71, 9.69, 0.92, shadeStone);
  door(f, p, doorAt, 6.21, 7.73, 0x574b3f, 1.11);
  shade(p, doorAt, 10.53, 11.69, 3.83, granite, sand);
  if (front) {
    p.box(doorAt, 9.04, 1.04, 8.72, 1.45, 0.37, 0x67675b);
    p.sign(doorAt, 9.12, 1.256, 5.65, 1.19, "70", null, white);
    paving(p, doorAt, 14.96, 14.85);
  }
  if (court || fine) {
    for (const s of [-1, 1])
      for (let k = 0; k < 5; k++)
        p.box(doorAt + s * (3.84 + k * 0.46), 0.34, 0.99, 0.139, 9.83, 0.23, 0x7a7258);
    for (let j = 0; j < 10; j++)
      for (const s of [-1, 1]) p.box(doorAt + s * 4.94, 0.94 + j * 0.93, 1.13, 2.99, 0.137, 0.22, 0x887c5f);
  }
  return true;
}

// Narrow pipe screen: two levels of secondary horizontals cross solid
// vertical ribs. Preserve the clear public glass at the base and atrium.
function pipeScreen(f, p, x, w, y, h) {
  if (w < 1.6) return;
  const small = !f.fine && (f.mobile || f.dist > 269);
  const n = Math.ceil(w / (f.fine && !f.mobile ? 0.752 : small ? 1.58 : 0.963));
  for (let i = 0; i < n; i++) {
    p.box(x + ((i + 0.5) * w) / n, y, 2.12, small ? 0.69 : f.mobile ? 0.391 : 0.302, h, 0.36, silver);
  }
  const k = Math.ceil(w / 10.31);
  for (let i = 0; i <= k; i++) {
    const u = x + (i * w) / k;
    p.box(u, y, 2.01, 0.237, h, 0.71, 0xcbd0cd);
    if (f.fine)
      for (let j = 0; j <= 4; j++) p.box(u, y + (j * (h - 0.29)) / 4, 1.12, 0.179, 0.25, 2.01, zinc);
  }
  for (let j = 0; j <= 4; j++) {
    p.box(x + w / 2, y + (j * (h - 0.29)) / 4, 2.05, w, 0.31, 0.77, 0x909b9a);
    if (f.fine && !f.mobile)
      for (let k = 1; k <= 2; k++) {
        if (j === 4) continue;
        p.box(x + w / 2, y + ((j + k / 3) * (h - 0.29)) / 4, 2.1, w, 0.084, 0.59, 0xaeb6b8);
      }
  }
}
function media(f, p) {
  const { front, w, h, base, fine } = f;
  if (w < 3.11) return true;
  if (base) {
    if (base > 82 || w < 17 || facing(f, 70, 32)) {
      mechanical(f, p, 0xbabfbe, 0x8d999b);
      return true;
    }
    f.kind = "metal";
    f.tone = 0xbdbfbd;
    const south = facing(f, 156, 12);
    if (south || facing(f, 259, 15)) {
      const clear = Math.min(h - 1.11, 13.48);
      curtain(f, p, 0.17, w - 0.34, 0.11, clear, 1, 5.18, { sill: 1.33, frame: nickel, kind: 5 });
      if (h > 15) metalBand(p, w, 13.43, 0.29, 1.13, silver);
    }
    metalBand(p, w, h - 0.67, 0.71, 1.14, white);
    return true;
  }
  if (w < 12) return true;
  const west = facing(f, 245.7);
  const south = facing(f, 156);
  const center = south && w < 31;
  const lower = 15.34;
  curtain(f, p, 0.04, w - 0.08, 0.21, lower - 0.39, 1, 4.99, { frame: zinc, kind: 1, sill: 0.44 });
  if (front) {
    const x = 9.12;
    const y = ground(f, x) + 1.64;
    stoop(f, p, x, 15.92, 1.64, 5.52);
    door(f, p, x, 9.61, 8.52, iron, 0.91, y);
    p.sign(x, y + 6.21, 1.09, 8.13, 1.14, "MEDIA LAB", null, white);
    p.sign(x, y + 7.51, 1.09, 9.31, 0.81, "SCHOOL OF ARCHITECTURE + PLANNING", null, white);
    paving(p, x, 16.76, 17.44);
    for (const u of [1.31, 16.87, 32.1, 47.62, 62.55]) p.column(u, -0.61, 0.98, 0.71, 15.87, 0x969e9d);
    shade(p, x, 14.77, 17.61, 7.32, nickel, white);
  }
  const stories = center ? 3 : 4;
  curtain(f, p, 0, w, lower, h - lower, stories, 5.34, {
    sill: 1.3,
    frame: zinc,
    kind: 5,
    spandrel: 0x727f83,
  });
  if (front || (west && w > 64) || (south && w > 60)) {
    const width = front ? w : west ? w * 0.75 : w * 0.74;
    const x = west ? w - width - 0.23 : front ? 0.12 : w - width;
    pipeScreen(f, p, x, width - 0.24, lower + 0.32, h - lower - 0.68);
    p.box(x + width * 0.5, lower - 0.13, 1.27, width, 0.53, 2.84, white);
    if (!front && fine) {
      const open = w - width;
      const u = open * 0.5;
      for (let j = 0; j < 3; j++) {
        const a = west && j % 2 ? -1 : 1;
        const step = (h - lower) / 4;
        const len = Math.min(open - 1.69, step * 1.91);
        if (len > 2)
          p.box(
            u,
            lower + (j + 0.66) * step,
            0.77,
            Math.hypot(len, step),
            0.631,
            0.57,
            [0x924438, 0xa59545, 0x586d86][j],
            a * Math.atan2(step, len),
          );
      }
    }
  }
  if (center) {
    const n = Math.round(w / 3.72);
    for (let k = 0; k < n; k++) p.box(((k + 0.5) * w) / n, lower, 0.52, 0.16, h - lower, 0.81, silver);
  }
  metalBand(p, w, h - 0.79, 0.84, 1.34, white);
  return true;
}

function luke(f, p) {
  const { w, h, front, fine, base } = f;
  if (base > 60) {
    mechanical(f, p, 0x716f66, 0x514e48);
    return true;
  }
  const upper = base > 45;
  if (upper) {
    f.kind = "stone";
    f.tone = 0xbeb8aa;
    const qty = interval(w, 9.66, 6.1);
    for (let i = 0; i < qty; i++) {
      const x = (w * (i + 0.5)) / qty;
      ribbon(f, p, x, 2.69, (w / qty) * 0.624, h - 5.64, 2, 4, coal);
      const u = (w * i) / qty;
      p.box(u, 0.03, 0.291, 0.77, h - 0.24, 0.83, sand);
      if (fine) p.box(u, h - 2.19, 0.82, 0.88, 2.17, 1.17, pale);
    }
    metalBand(p, w, h - 1.53, 0.44, 0.83, 0x918b81);
    metalBand(p, w, h - 0.63, 0.69, 1.52, zinc);
    return true;
  }
  const spans = front ? 12 : interval(w, 8.51, 5.58);
  if (!spans) return true;
  const n = h > 56 ? 4 : 3;
  const rise = (h - 16.23) / n;
  for (let j = 0; j < n; j++)
    for (let i = 0; i < spans; i++) {
      const x = ((i + 0.5) * w) / spans;
      const y = 14.64 + j * rise;
      const width = Math.min(3.37, (w / spans) * 0.51);
      const ht = rise - 3.21;
      oldSash(f, p, x, y + 1.11, width, ht, 0x404546, 0.461);
      if (fine) roundHead(p, x, y + 1.11 + ht, 0.42, width * 0.5, 0.462, 0.44, 0x864634, 0x814332, 9);
      if (fine) {
        p.box(x, y + ht + 1.21, 0.12, width + 0.77, 0.643, 0.49, 0x813d2b);
        p.box(x, y + 0.42, 0.37, width + 0.94, 0.29, 0.84, 0xbaac98);
      }
    }
  metalBand(p, w, h - 1.84, 0.57, 0.54, 0x784031);
  metalBand(p, w, h - 1.21, 0.71, 1.03, 0x854232);
  metalBand(p, w, h - 0.42, 0.47, 1.46, 0x5d534a);
  if (h < 56) {
    const posts = Math.ceil(w / 6.65);
    for (let i = 0; i <= posts; i++) p.box((w * i) / posts, h, -1.33, 0.106, 3.42, 0.118, 0x8c805f);
    for (const y of [0.71, 2.96, 3.41]) p.box(w / 2, h + y, -1.33, w, 0.079, 0.113, 0xb89961);
  }
  // Recalled nine-light storefront and the restored upper sash.
  const qty = facing(f, 275.2) ? 4 : interval(w, 10.61, 6.29);
  for (let i = 0; i < qty; i++) {
    const x = ((i + 0.5) * w) / qty;
    if (front && (Math.abs(x - 73.9) < 8.1 || Math.abs(x - 14.01) < 6.45)) continue;
    const width = Math.min(8.68, w / qty - 2.38);
    p.box(x, 1.64, 0.152, width + 0.51, 9.69, 0.41, coal);
    p.glass(x, 1.91, 0.381, width, 9.13, front ? 2 : 1);
    for (let k = 1; k <= 2; k++) {
      p.box(x, 1.86 + (9.17 * k) / 3, 0.41, width, 0.144, 0.171, iron);
      p.box(x + width * (k / 3 - 0.5), 1.71, 0.41, 0.161, 9.46, 0.17, iron);
    }
    p.box(x, 1.47, 0.28, width + 0.74, 0.47, 0.81, granite);
    p.box(x, 11.46, 0.17, width + 0.64, 0.63, 0.63, 0x803d2f);
  }
  metalBand(p, w, 12.49, 0.462, 0.87, 0x8d4231);
  if (!front) return true;
  for (const [x, address] of [
    [14.01, "143"],
    [73.91, "139 MAIN"],
  ]) {
    const y = ground(f, x);
    p.box(x, y - 0.22, 0.36, 10.58, 11.18, 0.81, iron);
    door(f, p, x, 7.38, 8.39, ink, 0.94);
    ribbon(f, p, x, y + 8.76, 9.87, 1.81, 3, 4, coal, 0.84);
    shade(p, x, 10.71, 13.83, 6.29, 0x2d3234, ink);
    p.box(x, 10.31, 6.19, 13.98, 1.58, 0.41, ink);
    p.sign(x, 10.41, 6.436, 11.31, 1.37, address, null, white);
    for (const s of [-1, 1]) p.box(x + s * 6.25, 11.62, 3.08, 6.24, 0.127, 0.132, iron, 0.23, Math.PI / 2);
    paving(p, x, 15.31, 7.63);
  }
  p.box(w * 0.5, 36.29, 0.361, 10.18, 1.41, 0.94, pale);
  p.sign(w * 0.5, 36.38, 0.871, 9.99, 1.26, "LUKE BUILDING", null, 0x554537);
  return true;
}

export function drawAmes(f, p) {
  switch (f.row) {
    case 3979:
      return gray(f, p);
    case 4048:
      return senior(f, p);
    case 4207:
      return media(f, p);
    case 14062:
      return luke(f, p);
    default:
      return false;
  }
}
