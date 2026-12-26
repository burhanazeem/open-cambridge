// Putnam and Chestnut at Sidney. Fit the fourth floor over the
// residential front bar, leaving the rear only three storeys high.
import { faces, iron, sash, shutter, near } from "./neighborhood-tech-detail.mjs";
export const putnam = {
  3543: {
    id: "744-3",
    name: "Putnam Green",
    kind: "wood",
    tone: 0x46534c,
    roof: 0x77736a,
    floors: 4,
    use: "residential",
    height: 33.1,
    peak: 42.8,
    sourceHeight: 50.3,
    bearing: 37.416,
    frontWidth: 31.1,
    blank: true,
  },
  3554: {
    id: "725-7",
    name: "620 Putnam Avenue",
    kind: "concrete",
    tone: 0xb4a78e,
    roof: 0x777670,
    floors: 1,
    use: "office",
    bearing: 217.5,
    frontWidth: 44.8,
    blank: true,
  },
  3516: {
    id: "744-9",
    name: "270 and 272 Sidney",
    kind: "wood",
    tone: 0x6c7072,
    roof: 0x625f56,
    floors: 3,
    use: "residential",
    bearing: 308.3,
    frontWidth: 35.7,
    blank: true,
  },
  3525: {
    id: "744-10",
    name: "Chestnut Street warehouse",
    kind: "concrete",
    tone: 0xd4cab6,
    roof: 0x817a70,
    floors: 2,
    use: "office",
    bearing: 217.5,
    frontWidth: 254,
    blank: true,
  },
};

const casing = 0xe8e3d6,
  arch = 0xb7a675,
  concrete = 0x9b9586,
  dark = 0x312f2d;

// The City plan in the 31-foot front frame. Follow the steps and
// close over the neck of the three-storey return at z = -61 feet.
const head = [
  [64, -1.3],
  [49, -1.3],
  [49, 1.9],
  [31.1, 1.9],
  [31.1, 0],
  [0, 0],
  [0, 1.6],
  [-10.1, 1.7],
  [-10.3, -0.2],
  [-29.8, -0.1],
  [-29.7, -63.2],
  [-25.6, -63.3],
  [-25.6, -65.1],
  [-14.4, -65.2],
  [-14.3, -62.7],
  [-3.3, -62.7],
  [-3.2, -65.4],
  [7.8, -65.4],
  [7.8, -62.9],
  [20.7, -63.1],
  [21.6, -62.8],
  [22, -61.4],
  [31, -61.4],
  [81.3, -60],
  [81.3, -0.2],
  [64.1, 0],
];
function skyline(f, p, s) {
  const { height, peak } = s;
  p.form(
    head.map(([x, z]) => [x, peak, z]),
    0,
    0x77736a,
    "plan",
  );
  for (let i = 0; i < head.length; i++) {
    const [u, v] = head[i],
      [a, b] = head[(i + 1) % head.length];
    const w = Math.hypot(u - a, v - b),
      x = (u + a) / 2,
      z = (v + b) / 2,
      turn = Math.atan2(v - b, a - u);
    p.box(x, height - 0.16, z, w + 0.16, peak - height + 0.16, 0.28, arch, 0, turn);
    if (near(f)) {
      p.box(x, peak - 0.47, z, w + 1.3, 0.49, 1.23, casing, 0, turn);
      p.box(x, height - 0.39, z, w + 0.95, 0.45, 0.98, casing, 0, turn);
      p.box(u, height, v, 0.48, peak - height - 0.35, 0.48, casing);
    }
  }
  // Exposed strip over the lower wing, not part of a ground-facing wall.
  if (near(f))
    for (let i = 0; i < 5; i++) {
      const x = 36 + i * 10;
      p.glass(x, 34.96, -61.61 + (x - 31) * 0.0278, 3.52, 5.97, 0, 0.37, Math.PI + 0.028);
    }
}

function porch(f, p, x, walk) {
  const rise = Math.max(2.68, Math.min(4.1, (f.rise?.(x, 9) ?? 0) + 3.46));
  p.box(x, -0.61, 2.9, 11.7, rise + 0.61, 5.95, 0x8e5142);
  p.box(x, rise - 0.19, 3.07, 12.46, 0.38, 6.46, concrete);
  p.box(x, rise, 0.37, 6.36, 8.55, 0.54, casing);
  p.glass(x, rise + 0.42, 0.74, 5.76, 7.92, 3, 0.82);
  p.box(x, rise + 0.16, 0.87, 0.21, 8.34, 0.22, casing);
  for (let i = 0; i < 6; i++) {
    const y = (rise * (5 - i)) / 6;
    p.box(x, -0.61, 6.71 + i * 0.78, 7.11, y + 0.75, 0.82, concrete);
  }
  for (const side of [-1, 1]) {
    const a = x + 5.43 * side;
    p.box(a, rise, 5.54, 0.57, 9.23, 0.58, casing);
    p.box(a, rise + 2.82, 3.24, 0.27, 0.22, 5.16, casing);
    p.box(a, rise + 8.97, 3.16, 0.54, 0.58, 6.54, casing);
    if (f.fine) for (let i = 0; i < 9; i++) p.box(a, rise, 0.75 + i * 0.53, 0.098, 2.91, 0.099, concrete);
    const b = x + 3.38 * side;
    for (let i = 0; i < 6; i++) {
      p.column(b, (rise * (5 - i)) / 6, 6.71 + i * 0.78, 0.1, 3.14, iron);
      p.box(b, (rise * (5 - i)) / 6 + 3.08, 6.71 + i * 0.78, 0.16, 0.14, 0.79, iron);
    }
  }
  p.box(x, rise + 8.78, 3.06, 13.18, 0.65, 6.62, casing);
  for (const side of [-1, 1]) {
    p.form(
      [
        [x - 6.21, rise + 9.4],
        [x, rise + 11.44],
        [x + 6.21, rise + 9.4],
      ],
      side === 1 ? 6.41 : 0.12,
      0xd6d6c9,
    );
    p.form(
      [
        [x, rise + 11.67, 0],
        [x + side * 6.81, rise + 9.43, 0],
        [x + side * 6.81, rise + 9.43, 6.84],
        [x, rise + 11.67, 6.84],
      ],
      0,
      casing,
      "plan",
    );
  }
  p.apron?.([
    [x - 3.7, 10.62],
    [x + 3.7, 10.62],
    [x + 3.7, walk],
    [x - 3.7, walk],
  ]);
}

function green(f, p, s) {
  if (f.front) skyline(f, p, s);
  const { w, h } = f;
  if (f.dist > (f.mobile ? 335 : 470) || w < 4) return true;
  // The face center relative to the fourth floor. Exclude the west
  // court facing back toward Putnam and the lower section to its rear.
  const dx = f.X + (f.u * w) / 2 - 1599,
    dy = f.Y + (f.v * w) / 2 + 7917.3;
  const u = -0.7943 * dx + 0.6077 * dy,
    depth = 0.6077 * dx + 0.7943 * dy;
  const tall = u < 81.9 && (depth > -61.75 || u < 22.05);
  const main = faces(f, 37) && depth > -4;
  const right = main && w > 15.47 && w < 16.61;
  const bay = (main && (w < 11 || right)) || (!main && Math.abs(w - 11.25) < 0.39);
  const entry = main && w > 10.15 && w < 10.55;
  const paired = f.front || main || w < 12;
  const n = f.front ? 3 : Math.max(1, Math.round(w / (paired ? 13.35 : 11.92))),
    pitch = w / n;
  if (!tall) f.tone = 0x989678;
  p.box(w / 2, -0.61, 0.13, w, 3.97, 0.4, 0x844930);
  p.box(w / 2, 3.29, 0.24, w, 0.58, 0.67, casing);
  p.box(w / 2, h - 0.6, 0.34, w, 0.5, 0.92, casing);
  const second = main && w > 15.47 && w < 16.61;
  // Keep the foot of the stairs to the left of the mapped street lamp.
  if (entry || second) porch(f, p, entry ? 3.18 : w * 0.5, entry ? 12.1 : 13.76);
  for (let j = 0; j < (tall ? 4 : 3); j++) {
    const y = 5.04 + j * 9.94;
    if (j === 0 && (entry || second)) continue;
    const raised = bay && (j === 1 || j === 2) && !(entry || second);
    if (raised) {
      p.box(w / 2, y - 1.1, 0.34, w, 9.18, 0.76, arch);
      for (const d of [0, w]) p.box(d, y - 1.34, 0.87, 0.41, 9.72, 0.35, casing);
      for (const d of [-1.41, 8.19]) p.box(w / 2, y + d, 0.62, w + 0.54, 0.33, 1.55, casing);
    }
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) * pitch;
      const pair = paired && pitch > 6.21 && (!f.front || i !== 1 || j === 3);
      const span = Math.min(pitch - 1.95, pair ? 6.27 : 3.54);
      const z = raised ? 1.01 : 0.42;
      const height = j === 3 ? 5.96 : 6.24;
      p.box(x, y - 0.21, z - 0.19, span + 0.53, height + 0.46, 0.31, casing);
      sash(f, p, x, y, span, height, pair ? 2 : 1, 2, casing, 0, z);
      if (f.fine && j < 3) p.box(x, y - 0.37, z + 0.05, span + 0.71, 0.22, 0.56, casing);
    }
  }
  return true;
}

function yard(f, p) {
  const { w, h } = f;
  p.box(w / 2, h - 0.35, 0.16, w, 0.31, 0.57, 0x776e61);
  const bay = faces(f, 38) && w > 30;
  if (!f.front && !bay) {
    if (w > 59 && faces(f, 128)) {
      p.box(21, 0.17, 0.18, 4.68, 8.42, 0.47, iron);
      p.box(21, 9.13, 1.44, 10.11, 0.44, 3.14, 0x9e8d70);
      sash(f, p, 21, 11.18, 4.1, 3.76, 3, 3, iron, 4);
    }
    return true;
  }
  if (bay) {
    if (f.fine) for (let x = 0.7; x < w; x += 0.52) p.box(x, 2.5, 0.15, 0.072, h - 2.88, 0.28, 0xb6ad98);
    shutter(f, p, w / 2, 14.63, 12.92, dark);
    return true;
  }
  // Putnam frontage is flush with the sidewalk. No freestanding rails.
  for (const x of [0.51, 10.76, 25.29, w - 0.57]) p.box(x, -0.42, 0.23, 1.08, h + 0.73, 0.57, 0xc7bda8);
  p.box(17.91, 0.15, 0.11, 12.55, 12.15, 0.29, dark);
  p.box(17.91, 12.29, 0.19, 12.75, 2.08, 0.45, 0xb5ab94);
  if (f.fine) for (let y = 0.37; y < 12; y += 0.86) p.box(17.91, y, 0.29, 12.29, 0.092, 0.14, 0x4b4944);
  p.box(29.22, 0.27, 0.18, 3.48, 7.81, 0.42, dark);
  p.box(30.47, 3.34, 0.39, 0.21, 0.47, 0.28, 0xa19787);
  sash(f, p, 38.16, 2.54, 5.17, 5.58, 1, 1, dark, 4, 0.26);
  p.box(33.1, 2.14, 0.23, 0.85, 0.93, 0.47, 0x973428);
  p.box(33, 10.68, 0.17, 5.72, 4.62, 0.36, 0xaa9f87);
  p.box(33, 10.87, 0.39, 5.26, 4.21, 0.16, 0xbeb49d);
  return true;
}

function stripes(f, p) {
  const { w, h } = f;
  if (h < 23) {
    f.kind = "concrete";
    f.tone = 0xdedfd7;
    p.box(w / 2, h - 2.31, 0.42, w + 0.41, 2.36, 1.18, 0x78695b);
    if (f.front) {
      for (const x of [0.19, 18.2]) {
        p.form(
          [
            [x, 0.72],
            [x + 3.98, 0.72],
            [x + 16.91, h - 2.37],
            [x + 12.82, h - 2.37],
          ],
          0.18,
          0x8d7468,
        );
        p.box(x + 11.82, 8.76, 0.36, 4.99, 2.78, 0.84, 0x968978);
        if (f.fine)
          for (let i = 0; i < 9; i++) p.box(x + 10.78, 9 + i * 0.23, 0.79, 2.13, 0.08, 0.11, 0x514d46);
      }
      p.form(
        [
          [0.04, 0.15],
          [0.04, 13.74],
          [2.41, 0.15],
        ],
        0.19,
        0xa13e35,
      );
      p.form(
        [
          [30, 9],
          [30.64, 9],
          [35, h - 2.37],
          [34.44, h - 2.37],
        ],
        0.23,
        0xa13e35,
      );
      p.sign(5.17, h - 1.98, 1.13, 5.41, 1.32, "270", null, casing);
    }
    return true;
  }
  if (w < 3.6) return true;
  const street = faces(f, 308);
  p.box(w / 2, -0.44, 0.23, w, 3.22, 0.52, 0x643929);
  p.box(w / 2, h - 0.71, 0.42, w + 1.32, 0.72, 1.24, casing);
  const entrance = street && w > 4.98 && w < 5.18;
  const n = Math.max(1, Math.round(w / 8.16));
  for (let i = 0; i < n; i++)
    for (let j = 0; j < 3; j++) {
      const x = ((i + 0.5) * w) / n;
      if (entrance && !j) {
        p.box(x, 1.77, 0.26, w - 0.4, 8.56, 0.52, casing);
        p.box(x, 2.1, 0.67, w - 0.89, 7.52, 0.28, 0x69737b);
        sash(f, p, x, 6.82, 2.54, 2.07, 3, 2, casing, 0, 0.92);
        for (let j = 0; j < 4; j++) p.box(x, -0.28, j + 1, 4.21, 2.36 - j * 0.52, 1.11, concrete);
        continue;
      }
      const y = 4.43 + j * 9.73,
        hh = Math.min(h - y - 1.08, 6.41);
      if (hh > 2.44) sash(f, p, x, y, Math.min(w / n - 1.55, 3.37), hh, 1, 2, casing, 0, 0.29);
    }
  if (street) p.box(w / 2, 11.21, 0.78, w + 0.22, 0.51, 1.77, casing);
  return true;
}

function warehouse(f, p) {
  const { w, h } = f;
  const n = Math.round(w / 31),
    pitch = w / Math.max(n, 1);
  if (w < 14) return true;
  p.box(w / 2, h - 0.58, 0.35, w, 0.51, 0.84, 0x918574);
  if (near(f))
    for (let i = 0; i < n; i++) p.box((i + 0.21) * pitch, 0.21, 0.12, 0.46, h - 0.62, 0.38, 0xb3a891);
  const openings = f.front ? [1, 2, 4, 5, 7] : w > 96 ? [2] : w > 55 ? [0] : [];
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * pitch;
    if (openings.includes(i)) {
      const y = h - 9.78;
      sash(f, p, x, y, pitch - 1.27, 6.94, 7, 3, 0xb4ab9c, 4, 0.33);
    } else {
      p.box(x, h - 10.16, 0.3, pitch - 0.26, 8.43, 0.29, 0xc0ac8c);
      if (f.fine)
        for (let a = 1.33; a < pitch; a += 2.12)
          p.box(x + pitch * 0.5 - a, h - 10.03, 0.48, 0.13, 8.27, 0.18, 0xb3a382);
    }
  }
  if (f.front) {
    p.box(52.17, 5.7, 0.17, 14.41, 15.16, 0.35, 0xb9a98f);
    sash(f, p, 52.17, 6.11, 12.84, 11.44, 4, 4, iron, 4, 0.47);
    for (const x of [29.65, 78.68]) {
      p.box(x, 0, 0.14, 4.68, 8.12, 0.29, 0x807765);
      p.box(x, 0.17, 0.32, 3.85, 7.62, 0.18, iron);
    }
    if (near(f)) {
      p.box(61.45, 19.56, 0.83, 4.31, 2.94, 1.77, 0x655f56);
      for (let i = 0; i < 8; i++) p.box(61.45, 19.75 + i * 0.33, 1.89, 4.33, 0.12, 0.52, 0x95816a);
    }
  } else if (faces(f, 128) && w > 72 && w < 75) {
    shutter(f, p, 22.32, 13.8, 13.62, 0x726d65);
  } else if (faces(f, 38) && w > 70 && w < 71) {
    p.box(33.89, 0.19, 0.21, 8.6, 10.58, 0.48, dark);
    sash(f, p, 33.89, 3.81, 6.17, 5.67, 2, 1, 0x595143, 3, 0.58);
  }
  return true;
}

export function onPutnam(f, p, s) {
  switch (f.row) {
    case 3543:
      return green(f, p, s);
    case 3554:
      return yard(f, p);
    case 3516:
      return stripes(f, p);
    case 3525:
      return warehouse(f, p);
  }
}
