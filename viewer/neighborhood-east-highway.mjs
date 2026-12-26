// Four street sections where the shallow survey walls closely follow
// hotel bays, the center factory fin and the stepped apartment corner.
import {
  site,
  facing,
  interval,
  ground,
  paving,
  door,
  shade,
  ribbon,
  curtain,
  lobby,
  metalBand,
  white,
  nickel,
  sand,
  granite,
  ink,
  coal,
  zinc,
  iron,
} from "./neighborhood-east-joinery.mjs";
import { rail, archTrim, arched } from "./district-stonework.mjs";

export const highway = {
  6853: site("358-14", "Hampton Inn · 191 Monsignor O'Brien Highway", "brick", 0xaa614a, 7, 214.09, "hotel", {
    upper: true,
    section: true,
    frontWidth: 15.96,
    frontX: 9067,
    frontY: -2087,
  }),
  16741: site(
    "358-1",
    "Fairfield Inn · 215 Monsignor O'Brien Highway",
    "brick",
    0xb46e56,
    5,
    98.72,
    "hotel",
    { upper: true, section: true, frontWidth: 10.83 },
  ),
  7321: site(
    "358-7",
    "Superior Nut · 225 Monsignor O'Brien Highway",
    "metal",
    0x8e9b9f,
    4,
    214.29,
    "office",
    { upper: true, section: true },
  ),
  15751: site("369-1", "262 Monsignor O'Brien Highway", "metal", 0x7c8189, 8, 34, "residential", {
    upper: true,
    section: true,
  }),
};

export function drawHighway(f, p) {
  if (f.w < 4.7 || f.h < 4.6) return true;
  switch (f.row) {
    case 6853:
      return hampton(f, p);
    case 16741:
      return fairfield(f, p);
    case 7321:
      return superior(f, p);
    case 15751:
      return apartments(f, p);
  }
  return false;
}

function hampton(f, p) {
  const { w, h, base, fine } = f,
    x = w / 2;
  const gable = Math.abs(w - 16.2) < 0.3 && h > 77 && h < 80 && (facing(f, 214) || facing(f, 34));
  const end = facing(f, 214) && w > 31;
  metalBand(p, w, h - 0.69, 0.65, 0.81, white);
  if (gable) {
    // Spring of the hotel fanlight is on the measured eave. The ridge
    // of each triangular end is about nine feet above this frame.
    for (const side of [-1, 1]) {
      p.box(x + side * (x - 0.39), 55.86, 0.23, 0.66, 26.55, 0.74, white);
      rail(p, x, 86.22, x + side * x, 82.06, 0.39, 0.81, 1.02, white);
    }
    arched(p, x, 77.68, 0.22, 5.63, 4.68, 77.5, 0x364953);
    archTrim(p, x, 77.68, 0.25, 5.63, 4.68, 0.39, white);
    if (fine) {
      archTrim(p, x, 77.68, 0.255, 2.94, 2.61, 0.09, nickel);
      p.box(x, 77.53, 0.32, 0.115, 4.83, 0.13, nickel);
      p.box(x, 77.41, 0.29, 12.88, 0.22, 0.55, white);
    }
    p.box(x, 56.08, 1.16, 15.68, 0.89, 2.81, white);
    for (const side of [-1, 1]) {
      p.box(x + side * 7, 55.23, 0.63, 0.81, 1.15, 1.32, sand);
      p.box(x + side * 7, 56.99, 1.39, 0.65, 2.76, 2.45, white);
    }
    p.box(x, 59.54, 2.29, 14.67, 0.34, 0.51, white);
    for (let i = -7; i <= 7; i++) p.column(x + i * 0.873, 56.95, 2.3, 0.319, 2.61, white);
  }
  if (!base && h > 11) {
    metalBand(p, w, 11.55, 1.18, 1.23, white);
    if (f.front) {
      lobby(f, p, x, w - 1.32, 11.52, "191", iron, zinc, 5.13);

      paving(p, x, w - 0.2, 8.65);
    } else if (end) {
      const y = ground(f, x);
      p.box(x, y - 0.51, 0.08, w - 6, 11.84 - y, 0.29, ink);
      if (fine) for (let i = 0; i < 11; i++) p.box(x, y + 0.5 + i * 0.883, 0.201, w - 6.11, 0.18, 0.15, coal);
      paving(p, x, w - 6, 9.21);
    } else if (w > 11) ribbon(f, p, x, 1.09, w * 0.68, 7.42, Math.round(w / 4.9), 1, iron);
  }
  if (w < 10.4) {
    for (let j = 0; j < 6; j++) {
      const y = 14.67 + j * 10.13 - base;
      if (y < 0.1 || y + 6 > h) continue;
      metalBand(p, w, y - 1.25, 0.31, 0.51, white);
      if (fine) metalBand(p, w, y + 6.82, 0.23, 0.41, sand);
    }
    return true;
  }
  // The repeated blank piers between the three paired dormer bays are
  // separate sections of wall. Use the same absolute story lines.
  const n = interval(w, 23, 11);
  for (let j = 0; j < 6; j++) {
    const y = 14.67 + j * 10.13 - base;
    if (y < 0.1 || y + 6 > h) continue;
    if (!gable || j !== 4) metalBand(p, w, y - 1.25, 0.31, 0.51, white);
    if (fine) metalBand(p, w, y + 6.82, 0.23, 0.41, sand);
    for (let i = 0; i < n; i++) {
      const u = ((i + 0.5) * w) / n;
      for (const side of [-1, 1]) {
        const a = u + side * 2.71;
        p.box(a, y - 0.39, 0.09, 4.75, 6.48, 0.34, 0x745e4d);
        p.glass(a, y, 0.275, 4.15, 5.72, 1);
        if (fine) {
          p.box(a, y, 0.29, 0.215, 5.79, 0.243, 0x524b3b);
          p.box(a, y - 0.5, 0.29, 4.29, 0.29, 0.39, sand);
        }
      }
    }
  }
  return true;
}

function fairfield(f, p) {
  const { w, h, base, fine } = f;
  const sign = facing(f, 214) && w > 20 && w < 23,
    strip = w < 23;
  if (strip) {
    f.kind = "stone";
    f.tone = 0x998b73;
  }
  metalBand(p, w, h - 0.73, 0.69, 0.91, strip ? iron : sand);
  if (!base) {
    metalBand(p, w, -1.19, 15.62, 0.39, white);
    metalBand(p, w, -1.26, 4.89, 0.65, 0x968f88);
    metalBand(p, w, 13.9, 0.61, 0.91, sand);
    if (f.front) {
      lobby(f, p, w / 2, w - 0.4, 13.5, "215", iron, 0xb7a78e, 5.42);
    } else if (w > 10.1) {
      const n = interval(w, 15.4, 8.5);
      for (let i = 0; i < n; i++) ribbon(f, p, ((i + 0.5) * w) / n, 5.07, 4.87, 7.97, 1, 1, iron, 0.444);
    }
  }
  if (sign) {
    p.box(w / 2, h - 8.61, 0.14, w - 1.7, 7.74, 0.43, 0x95473e);
    p.sign(w / 2, h - 6.69, 0.384, w - 2.68, 3.91, "Fairfield", null, white);
  }
  if (w < 8 || h + base < 26) return true;
  const n = interval(w, 22.72, 14),
    count = strip ? 1 : 2;
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) * w) / n,
      b = Math.min(w / n - 1.23, 13.38),
      t = 13.32 - base;
    if (t >= 0 && h > t + 47.6) {
      p.box(x, t, 0.076, b + 1.01, 47.82, 0.31, strip ? 0x968567 : white);
      p.box(x, t + 47.79, 0.27, b + 1.85, 0.79, 0.88, granite);
    }
    for (let j = 0; j < 4; j++) {
      const y = t + 1.68 + j * 11.76;
      if (y < 0 || y + 8 > h) continue;
      for (let k = 0; k < count; k++) {
        const u = x + ((k + 0.5 - count / 2) * b) / count;
        const width = b / count - 0.88;
        p.box(u, y - 0.44, 0.276, width + 0.47, 8.76, 0.282, 0x514c46);
        ribbon(f, p, u, y, width, 7.96, fine ? 3 : 1, 1, iron, 0.436);
        if (fine) p.box(u, y + 6.46, 0.47, width, 0.218, 0.199, iron);
      }
    }
  }
  return true;
}

function superior(f, p) {
  const { w, h, fine } = f;
  if (f.base > 0) {
    f.tone = 0x747e82;
    return true;
  }
  const stone = 0x94918a;
  // Five belts line up with the pilaster head. Only a short section
  // of the warm band is glass. The rest stays opaque copper panel.
  for (const y of [9.63, 23.4, 35.53, h - 5]) {
    if (y + 4.9 > h) continue;
    metalBand(p, w, y, 4.91, 0.49, y === 23.4 ? 0xb16d52 : stone);
    if (fine)
      for (let i = 1; i < Math.ceil(w / 7.1); i++)
        p.box((i * w) / Math.ceil(w / 7.1), y, 0.239, 0.082, 4.91, 0.066, iron);
  }
  if (!f.front) {
    metalBand(p, w, -1.5, 12.7, 0.5, 0x7f7367);
    if (w > 20 && h > 32) ribbon(f, p, w / 2, 28.41, w - 6, 2.41, Math.floor(w / 4.7), 1, iron);
    return true;
  }
  const x = 62.1;
  metalBand(p, w, -3, 12.63, 0.52, 0x827767);
  if (fine && !f.mobile)
    for (let j = 0; j < 3; j++) {
      const y = [14.54, 28.31, 40.44][j],
        top = [23.39, 35.53, h - 5][j];
      for (let i = 0; i < w; i += 1.32)
        if (Math.abs(i - x) > 9) p.box(i, y, 0.079, 0.18, top - y, 0.16, 0xafb7b5);
    }
  ribbon(f, p, 25.71, 28.43, 50.7, 2.6, 19, 1, iron, 0.263);
  for (let i = 0; i < 3; i++) {
    const u = 9.16 + 17.11 * i,
      y = ground(f, u);
    p.box(u, y - 2, 0.39, 16.53, 11.29 - y, 0.36, 0x29282a);
    if (fine) {
      p.box(u, 9.27, 0.37, 16.62, 0.32, 0.83, iron);
      for (let k = -1; k <= 1; k += 2) p.box(u + 8 * k, y - 0.21, 0.422, 0.32, 9.66 - y, 0.57, 0x41647a);
    }
  }
  for (const u of [76.41, w - 11.56]) {
    const y = ground(f, u);
    p.box(u, y - 0.22, 0.34, 5.53, 8.17, 0.42, 0x6b625b);
    p.box(u, y + 8.29, 0.38, 5.53, 1.43, 0.5, iron);
    if (fine) {
      p.box(u, y + 3.83, 0.61, 0.08, 3.2, 0.21, nickel);
      for (let i = 1; i < 4; i++) p.box(u, y + 8.29 + i * 0.29, 0.69, 5.42, 0.103, 0.12, zinc);
    }
  }
  // Folded glass blade over the original center door.
  p.box(x, -2.91, 0.296, 18.71, h + 3.54, 0.49, stone);
  for (const sign of [-1, 1]) {
    const X = x + sign * 6.37;
    p.box(X, -2.9, 0.613, 5.89, h + 2.58, 0.38, 0xa3a09a);
    for (const y of [11.64, h - 5.32]) {
      for (let i = 0; i < 3; i++) p.box(x, y + 0.91 * i, 0.74, 19.17 - i * 3.6, 0.48, 0.66, coal);
    }
  }
  p.box(x, 12.51, 0.95, 6.24, h - 10.67, 1.82, ink);
  for (const sign of [-1, 1]) {
    p.box(x + sign * 1.43, 14.54, 2.03, 3.01, h - 14.83, 0.45, coal, 0, 0.43 * sign);
    p.glass(x + sign * 1.58, 15.41, 2.3, 2.59, h - 17.91, 5, 0.34, sign * 0.43);
    for (const y of [18.2, 29.62, 41.1, 51.21])
      p.box(x + sign * 1.53, y, 2.36, 3.21, 1.17, 0.45, coal, 0, 0.43 * sign);
  }
  for (const side of [-1, 1])
    p.form(
      [
        [x + 3.18 * side, h - 1.04, 1.41],
        [x, h + 2.82, 2.89],
        [x, h - 1.04, 2.89],
      ],
      0,
      ink,
    );
  p.form(
    [
      [x - 3.18, h - 1.04, 1.41],
      [x, h + 2.82, 2.89],
      [x + 3.18, h - 1.04, 1.41],
    ],
    0,
    coal,
    "plan",
  );
  p.box(x, 14.2, 2.72, 0.29, h - 11.78, 0.53, coal);
  p.box(x, -2.88, 0.68, 8.67, 14.35, 0.36, 0x314455);
  door(f, p, x, 5.9, 7.28, white, 1.04);
  shade(p, x, 9.72, 8.91, 3.72, coal, iron);
  p.sign(x, 10.54, 1.17, 8.13, 0.93, "225", iron, white);
  return true;
}

function apartments(f, p) {
  const { w, h, base, fine } = f;
  if (base >= 79 || w < 5.5) return true;
  const stair = !base && facing(f, 21) && h > 74;
  const n = interval(w, 15.92, 8);
  const dark = 0x545966;
  metalBand(p, w, h - 0.83, 0.81, h + base > 79 ? 3.83 : 0.96, white);
  if (stair) {
    // Ochre stair edges visible behind the glazed corner shaft.
    curtain(f, p, 0.02, w - 0.04, 0.53, h - 1.52, 8, 5.11, { sill: 0.24, frame: white, kind: 5 });
    for (let j = 0; j < 7; j++) {
      const y = 1.04 + j * 9.84;
      rail(p, 1, y + 2.37, w - 1, y + 7.21, 0.29, 0.44, 0.13, 0xbd9e58);
    }
    return true;
  }
  if (!base) {
    metalBand(p, w, -0.58, 1.46, 0.54, granite);
    metalBand(p, w, 9.58, 2.52, 0.86, sand);
    if (f.front) {
      // Glazing behind the mapped rail on the north frontage.
      ribbon(f, p, w / 2, 1.02, w - 1.11, 8.31, 7, 5, white);
      p.sign(5.36, 9.91, 0.451, 4.7, 1.48, "262", iron, white);
    } else ribbon(f, p, w / 2, 0.93, w - 1.11, 8.28, Math.round(w / 5), 5, white);
  }
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) * w) / n,
      bay = i % 3 === 1 || facing(f, 21) || facing(f, 306),
      b = Math.min(9.13, w / n - 2.18);
    const y0 = Math.max(11.98 - base, 0.18);
    if (bay && h > y0 + 5) p.box(x, y0, 0.28, w / n - 0.19, h - y0 - 0.79, 0.83, 0x999692);
    else if (i % 2 === 0 && h > y0 + 5) p.box(x, y0, 0.078, w / n - 0.19, h - y0 - 0.83, 0.31, dark);
    for (let j = 1; j < 8; j++) {
      const y = 12.45 + (j - 1) * 9.62 - base;
      if (y <= 0 || y + 7.22 > h) continue;
      const z = bay ? 0.818 : 0.37;
      ribbon(f, p, x, y, b, 7.04, 2, 1, white, z);
      if (fine) p.box(x, y + 2.14, z + 0.08, b, 0.167, 0.203, white);
      if (bay || i % 2 || b < 6.35 || h < 26) continue;
      p.box(x, y - 0.51, 1.78, b + 0.61, 0.51, 4.14, granite);
      p.box(x, y + 2.91, 3.78, b + 0.61, 0.173, 0.27, coal);
      for (const side of [-1, 1]) {
        p.box(x + (side * (b + 0.43)) / 2, y, 3.74, 0.19, 2.97, 0.19, coal);
        p.box(x + (side * (b + 0.43)) / 2, y + 2.91, 1.94, 0.19, 0.173, 3.68, coal);
      }
      if (fine) for (let k = 1; k <= 5; k++) p.box(x, y + 0.51 * k, 3.74, b + 0.43, 0.09, 0.129, iron);
    }
  }
  return true;
}
