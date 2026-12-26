// Broadway changes from small industrial storefronts at Davis to the
// high laboratory wings of Cambridge Center. Drawing in survey feet.
import {
  coal,
  iron,
  ink,
  zinc,
  nickel,
  sand,
  granite,
  white,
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
  lobby,
  factorySash,
} from "./neighborhood-east-joinery.mjs";
import { pi, disk, arched, archTrim, roundHead, stroke } from "./district-stonework.mjs";

const broad = { upper: true, section: true, inset: 64, roof: 0x717575 };
export const broadway = {
  14380: site("601-1", "198 Broadway · Portland Street", "brick", 0xac6653, 9, 27.7, "office", {
    ...broad,
    frontWidth: 116.9,
    roof: 0x75706d,
  }),
  14401: site("593-2", "200 Broadway · The Garment District", "wood", 0xbdb9a9, 3, 27.7, "shop", {
    ...broad,
    frontWidth: 80.4,
    roof: 0x595856,
    minW: 3,
  }),
  14444: site("593-1", "210 Broadway", "metal", 0xbdbebc, 4, 28.1, "office", {
    ...broad,
    frontWidth: 30,
    crown: [60.89, 0x838889, "metal"],
  }),
  14551: site("568-2", "50 Hampshire and 205 Broadway", "brick", 0xa25741, 9, 224.1, "office", {
    ...broad,
    frontWidth: 148.2,
    crown: [111.98, 0x888f90, "metal"],
  }),
  14624: site("568-1", "60 Hampshire · low laboratory", "brick", 0x9e4c36, 1, 43, "lab", {
    ...broad,
    frontWidth: 74.4,
    crown: [17.61, 0x929a9c, "metal"],
  }),
  16888: site("591-9", "125 Broadway · Fifteen Cambridge Center", "metal", 0xb0ae9e, 6, 103.7, "lab", {
    ...broad,
    frontWidth: 103.2,
    crown: [97.71, 0x838d8e, "metal"],
  }),
};

function roundel(p, x, y) {
  for (const [r, z, c] of [
    [6.17, 0.23, 0x683528],
    [5.77, 0.25, sand],
    [5.05, 0.27, 0xb4a893],
    [4.64, 0.29, 0x404849],
    [4.18, 0.31, 0x6e7978],
  ]) {
    disk(p, x, y, z, r, c);
  }
  for (let i = 0; i < 12; i++) {
    const a = 2 * pi * (i / 12);
    const ray = (r) => [x + Math.cos(a) * r, y + Math.sin(a) * r];
    stroke(p, ...ray(0.61), ...ray(4.66), 0.33, 0.17, 0x494e4b);
    stroke(p, ...ray(5.17), ...ray(5.73), 0.35, 0.076, 0x796852);
  }
  disk(p, x, y, 0.36, 0.96, 0xb5af9c);
}

function portland(f, p) {
  const { w, h, base, front, fine, mobile } = f;
  if (w < 4) return true;
  const high = base + h > 100,
    mech = base >= 129;
  if (mech) {
    mechanical(f, p, 0x807873, 0x514f50);
    return true;
  }
  const brick = 0x9a5847;
  const trim = 0xb3a58b;
  const compact = !fine && (mobile || f.dist > 268);
  // The top of the middle tower is split across three coplanar
  // vertical faces above two roof heights. Center the round relief
  // over all three using the coordinates of the central section.
  if (facing(f, 28) && w > 15.6 && w < 16.2 && base > 50 && h > 90) {
    roundel(p, w * 0.5 + 2.99, h - 13.51);
    // Short mast, rooftop panel antennas and brackets.
    for (const u of [-4.01, 16.08]) {
      p.column(u, h - 0.41, -2.88, 0.29, 5.79, iron);
      p.box(u, h + 1.12, -2.73, 0.39, 0.18, 3.46, iron);
      p.box(u, h + 2.29, -1.07, 1.14, 4.93, 0.51, nickel);
      p.box(u, h - 0.83, -1.09, 0.27, 3.32, 0.42, iron);
    }
  }
  const edge = h + base;
  const stop = high ? Math.min(edge - 3.69, 126.62) : edge - 2.51;
  const pitch = high ? 12.68 : 11.28;
  const n = interval(w, pitch, 6.5);
  if (!base) metalBand(p, w, -1.91, 4.11, 0.52, granite);
  if (n) {
    const step = w / n;
    const bottom = base ? Math.ceil((base - 1.06) / 13.85) : 0;
    for (let j = bottom; j <= 8; j++) {
      const sill = j * 13.85 + (j ? 2.47 : 3.5);
      let height = Math.min(j ? 8.92 : 7.06, stop - sill);
      if (height < 3.11 || sill < base + 0.44) continue;
      for (let i = 0; i < n; i++) {
        const x = (i + 0.5) * step;
        if (front && j < 2 && Math.abs(x - 92.9) < 12.2) continue;
        const width = Math.min(8.75, step * 0.697);
        if (!j && !front && (i + 1) % 3 === 0) {
          p.box(x, sill, 0.15, width, height, 0.18, 0x514e46);
          if (fine)
            for (let k = 0; k < 10; k++)
              p.box(x, sill + 0.27 + (k * (height - 0.3)) / 10, 0.29, width, 0.21, 0.16, 0x7e7a72);
        } else factorySash(f, p, x, sill - base, width, height, 4, 0x858985, brick, 0, 4);
      }
    }
    if (!compact)
      for (let i = 0; i <= n; i++) {
        const x = (i * w) / n;
        if (front && Math.abs(x - 92.9) < 9) continue;
        p.box(x, base ? 0.29 : 1.72, 0.173, 0.84, h - (base ? 2.49 : 3.96), 0.42, 0x985644);
      }
  }
  const band = high && edge > 149;
  metalBand(p, w, h - 2.23, 1.02, 0.87, brick);
  metalBand(p, w, h - 1.19, 0.78, 1.08, trim);
  metalBand(p, w, h - 0.41, 0.48, 1.18, band ? 0xb1afa0 : 0x645b55);
  if (fine) for (let i = 1; i < w; i += 1.94) p.box(i, h - 2.88, 0.42, 0.68, 0.67, 0.49, 0x8a4634);
  if (front) {
    const x = 92.91;
    const y = ground(f, x),
      spring = 13.66;
    arched(p, x, spring, 0.39, 8.1, 7.72, y, 0x433c32);
    archTrim(p, x, spring, 0.405, 8.1, 7.72, 1.72, 0x693e2c);
    roundHead(p, x, spring, 0.422, 8.12, 7.73, 1.52, trim, sand, 21);
    for (const s of [-1, 1]) {
      p.box(x + s * 8.91, y - 0.41, 0.41, 1.63, spring - y + 0.69, 0.92, trim);
      p.box(x + s * 8.91, spring - 0.76, 0.49, 2.26, 1.13, 1.41, sand);
      p.box(x + s * 8.91, y - 0.41, 0.51, 1.96, 2.29, 1.36, granite);
    }
    arched(p, x, spring, 0.43, 7.57, 7.19, spring - 0.31, 0x485453);
    for (let i = 1; i < 9; i++)
      stroke(
        p,
        x,
        spring,
        x + 7.63 * Math.cos((i * pi) / 9),
        spring + 7.29 * Math.sin((i * pi) / 9),
        0.45,
        0.13,
        trim,
      );
    ribbon(f, p, x, y + 0.08, 14.78, spring - y, 6, 4, iron, 0.55);
    door(f, p, x, 7.61, 9.11, coal, 0.79, y);
    p.box(x, 10.32, 0.69, 12.91, 2.27, 0.66, 0x464741);
    p.sign(x, 10.57, 1.04, 5.51, 1.62, "198", null, white);
  }
  return true;
}

// The gray clapboard front stops short of the brick end bay. Its
// basement band continues as painted masonry around the corner.
function garment(f, p) {
  const { w, h, front, fine, base } = f;
  const slate = 0x4c4241,
    dark = 0x362a2f,
    gray = 0x908c81,
    pink = 0xe482a5;
  const brick = 0x874934;
  if (base) {
    if (w < 7) {
      f.kind = "brick";
      f.tone = brick;
      metalBand(p, w, h - 0.88, 0.47, 0.62, 0x674938);
      metalBand(p, w, h - 0.41, 0.45, 0.93, granite);
    } else {
      f.tone = gray;
      metalBand(p, w, h - 0.68, 0.72, 0.85, slate);
    }
    return true;
  }
  const end = facing(f, 298) && w > 90;
  if (end) {
    f.kind = "brick";
    f.tone = brick;
  }
  const split = front ? w - 19.74 : w;
  if (front) {
    // Narrow casing between the siding and the masonry wall. Horizontal
    // and vertical courses suggest short bond lengths at the visible edge.
    p.box((split + w) * 0.5, 0.01, 0.016, w - split, h - 0.61, 0.141, brick);
    p.box(split, 0.13, 0.391, 0.42, h - 0.24, 0.58, dark);
    if (fine) {
      for (let i = 0; i < 71; i++)
        p.box((split + w) * 0.5, 5.95 + i * 0.516, 0.093, w - split, 0.029, 0.021, 0x9b6957);
    }
  }
  metalBand(p, w, -1.1, 2.59, 0.43, 0x392f33);
  metalBand(p, w, 1.41, 4.21, 0.47, pink);
  metalBand(p, w, 1.31, 0.16, 0.58, 0xa45069);
  metalBand(p, w, 5.56, 0.16, 0.57, 0xf3a7b8);
  metalBand(p, w, h - 1.14, 0.74, 0.68, gray);
  metalBand(p, w, h - 0.42, 0.49, 0.97, slate);
  if (end) return true;
  const n = interval(split, 10.28, 5.54);
  if (!n) return true;
  for (let i = 0; i < n; i++) {
    const x = (split * (i + 0.5)) / n;
    for (let j = 0; j < 3; j++) {
      if (j === 0 && front && (i === 2 || i === 4)) continue;
      const y = [6.92, 18.69, 30.59][j],
        ht = [7.79, 7.91, 7.67][j];
      const width = Math.min(3.89, (split / n) * 0.526);
      p.box(x, y - 0.27, 0.08, width + 0.61, ht + 0.61, 0.33, dark);
      p.glass(x, y, 0.273, width, ht, 4);
      p.box(x, y - 0.51, 0.28, width + 0.93, 0.46, 0.73, slate);
      if (fine) {
        p.box(x, y + ht, 0.25, width + 0.82, 0.37, 0.59, dark);
        for (const j of [-1, 1]) p.box(x + (j * width) / 6, y, 0.31, 0.089, ht, 0.13, slate);
        for (let k = 1; k <= 3; k++)
          p.box(x, y + (k * ht) / 4, 0.31, width, k === 2 ? 0.173 : 0.082, 0.13, dark);
      }
    }
  }
  if (!front) return true;
  p.box(split * 0.5, h - 2.51, 0.27, split, 0.38, 0.76, slate);
  p.box(split * 0.5, h - 1.94, 0.44, split, 1.11, 1.13, dark);
  for (let i = 0; i < 2; i++)
    for (let j = 1; j < 3; j++) {
      factorySash(f, p, split + 4.78 + 8.54 * i, 7.25 + j * 11.59, 4.12, 7.55, 3, dark, 0x7a392e, 0.66, 4);
    }
  p.box(split + 12.44, 1.33, 0.49, 7.63, 10.51, 0.91, dark);
  p.box(split + 12.44, 1.47, 0.93, 6.26, 9.36, 0.24, 0x79766b);
  if (fine)
    for (let i = 0; i < 13; i++) p.box(split + 9.58 + i * 0.47, 1.56, 1.097, 0.09, 9.07, 0.13, 0x67665f);
  p.box(split + 9.46, 13.81, 0.38, 16.52, 0.57, 0.69, slate);
  factorySash(f, p, split + 4.65, 6.92, 3.97, 6.71, 3, dark, brick);
  const x = (split * 2.5) / n;
  p.box(x, 0.48, 0.25, 5.15, 10.17, 0.68, slate);
  door(f, p, x, 4.06, 7.44, dark, 0.91);
  p.sign(x, 8.81, 0.73, 3.77, 1.25, "200", null, white);
  for (const u of [x - 3.27, x + 3.27]) p.box(u, 5.11, 0.63, 0.38, 1.17, 0.87, iron);
  // Three abstract dress forms behind a single large display light.
  const display = (split * 4.5) / n;
  p.box(display, 3.07, 0.49, 11.81, 11.91, 0.99, slate);
  p.glass(display, 3.61, 1.028, 11.04, 10.71, 3);
  p.box(display, 3.55, 1.13, 10.93, 1.72, 0.46, 0xc9c4b8);
  if (fine)
    for (let i = 0; i < 3; i++) {
      const u = display + (i - 1) * 3.26;
      p.column(u, 5.21, 1.17, 0.21, 3.64, 0xbcb0a0);
      const tint = [0x4e6756, 0xb34f51, 0xbc8542][i];
      p.form(
        [
          [u - 1.21, 6.56],
          [u - 0.76, 8.06],
          [u - 0.96, 9.38],
          [u - 0.29, 9.83],
          [u + 0.27, 9.83],
          [u + 1.05, 9.4],
          [u + 0.62, 8.01],
          [u + 1.12, 6.56],
        ],
        1.37,
        tint,
      );
      p.column(u, 9.59, 1.19, 0.34, 0.48, 0x988071);
      p.box(u, 13.92, 1.16, 1.13, 0.14, 0.36, 0xf4e4bc);
    }
  const accent = 0xeb9ec9;
  p.box(0.49, 13.41, 2.18, 0.48, 3.89, 4.59, slate);
  for (const s of [-1, 1]) {
    p.sign(0.49 + s * 0.27, 15.33, 2.18, 4.25, 1.69, "GARMENT", null, accent, s * pi * 0.5);
    p.sign(0.49 + s * 0.27, 14.61, 2.18, 4.25, 1.31, "DISTRICT", null, accent, s * pi * 0.5);
    p.sign(0.49 + s * 0.27, 13.56, 2.18, 4.25, 0.93, "BOSTON COSTUME", null, white, s * pi * 0.5);
  }
  return true;
}
function twoTen(f, p) {
  const { w, h, front, fine, base } = f;
  if (base > 58) {
    mechanical(f, p);
    return true;
  }
  const end = base + h;
  const brick = !base && ((facing(f, 28) && w > 68) || (facing(f, 298) && w > 69) || facing(f, 208));
  if (brick) {
    f.kind = "brick";
    f.tone = 0x9a4d39;
  }
  const dark = 0x455153,
    light = 0xc7c8c4;
  if (!base) {
    if (front) {
      lobby(f, p, 18.16, 21.92, 15.48, "210", dark, zinc, 7.63, 5);
      ribbon(f, p, 3.06, 0.57, 5.98, 14.49, 2, 5, dark);
      paving(p, 17.22, 23.22, 5.41);
    } else curtain(f, p, 0.21, w - 0.42, 0.22, 15.16, 1, 5.01, { frame: dark, sill: 0.82, kind: 4 });
    if (brick) for (let i = 7.77; i < w; i += 15.54) p.box(i, -0.31, 0.35, 1.79, 15.88, 1.02, 0x904934);
    metalBand(p, w, 15.19, 0.67, 0.97, brick ? 0x763c2e : light);
  }
  const bottom = base || 15.73;
  if (end - bottom < 2) return true;
  let n = Math.max(1, Math.round((end - bottom) / 15.21));
  const dy = (end - bottom) / n;
  for (let i = 0; i < n; i++) {
    const y = i * dy + bottom - base;
    if (brick) {
      const count = interval(w, 12.14, 7.74);
      for (let k = 0; k < count; k++)
        factorySash(
          f,
          p,
          ((k + 0.5) * w) / count,
          y + 2.88,
          (w / count) * 0.69,
          dy - 5.21,
          2,
          dark,
          0x874333,
          0,
          5,
        );
    } else {
      const count = Math.max(1, Math.round(w / 5.27));
      ribbon(f, p, w / 2, y + 2.62, w - 0.06, dy - 5.13, count, 5, dark);
      metalBand(p, w, y, 0.19, 0.31, zinc);
      if (fine)
        for (let k = 2; k < count; k += 2) p.box((k * w) / count, y, 0.07, 0.08, 2.51, 0.18, 0x7c8484);
      metalBand(p, w, y + 2.49, 0.21, 0.74, light);
      metalBand(p, w, y + dy - 2.57, 0.18, 0.62, dark);
    }
  }
  metalBand(p, w, h - 0.86, 0.93, 0.93, light);
  return true;
}

function hampshire(f, p) {
  const { w, h, base, front, fine } = f;
  const small = f.row === 14624;
  const glass = 0x3f4747,
    cap = 0x858f90;
  if ((small && base) || base > 110) {
    mechanical(f, p);
    return true;
  }
  if (w < 4.3) return true;
  if (small) {
    const west = facing(f, 133) && w > 50 && w < 62;
    if (front || west) {
      const x = front ? 31.51 : 22.84,
        W = front ? 29.64 : 19.89;
      lobby(f, p, x, W, h - 0.42, front ? "60" : "207", glass, zinc, front ? 6.09 : 4.29, 4);
      for (const s of [-1, 1]) {
        const a = s < 0 ? 0 : x + W * 0.5,
          b = s < 0 ? x - W * 0.5 : w;
        if (b - a >= 7.22)
          factorySash(
            f,
            p,
            (a + b) / 2,
            2.13,
            b - a - 3.19,
            h - 4.36,
            Math.max(2, Math.floor((b - a - 3.19) / 3.73)),
            glass,
            0x813526,
            0,
            4,
          );
      }
    } else {
      const count = interval(w, 15.73, 7.13);
      for (let i = 0; i < count; i++)
        factorySash(
          f,
          p,
          (w * (i + 0.5)) / count,
          2.34,
          (w / count) * 0.77,
          h - 4.39,
          4,
          glass,
          0x86402b,
          0,
          4,
        );
    }
    metalBand(p, w, h - 0.67, 0.72, 0.93, cap);
    return true;
  }
  // The two-story plinth projects beyond the upper brick window bays.
  // The ninth level runs as one lighter metal and glass course.
  const end = h + base;
  if (!base) {
    const entry = facing(f, 44) && w >= 23.7 && w <= 24.66;
    const x = entry ? 13.26 : 119.53;
    if (front || entry) {
      const wid = entry ? 20.16 : 24.71;
      for (const s of [-1, 1]) {
        const a = s < 0 ? 0.15 : x + wid * 0.5,
          b = s < 0 ? x - wid * 0.5 : w - 0.15;
        curtain(f, p, a, b - a, 0.32, 16.12, 1, 5.01, { frame: glass, sill: 1.25, kind: 4 });
      }
      lobby(f, p, x, wid, 16.48, entry ? "50" : "205", glass, zinc, 6.48, 5);
      if (front && fine)
        for (let i = 0; i < 5; i++) shade(p, 11.03 + i * 20.59, 11.74, 18.74, 3.91, 0x53554e, coal);
    } else curtain(f, p, 0.19, w - 0.38, 0.32, 16.12, 1, 5.09, { frame: glass, sill: 1.25, kind: 4 });
    const spans = interval(w, 20, 4.2);
    for (let i = 0; i <= spans; i++) {
      const X = (w * i) / spans;
      if ((front || entry) && Math.abs(x - X) < 13) continue;
      p.box(X, -0.52, 0.431, 1.25, 17.06, 1.43, 0x944735);
    }
    metalBand(p, w, 16.37, 0.83, 1.41, sand);
  }
  if (w >= 5) {
    const starts =
      base > 80
        ? [base]
        : base > 30
          ? [base, 47.11, 60.32, 73.52, 86.72]
          : [17.27, 34.05, 47.11, 60.32, 73.52, 86.72];
    const span = interval(w, 10.69, 4.9);
    for (const y of starts) {
      const size = Math.min(end, y < 20 ? 34.05 : y + 13.21, 99.47) - y;
      if (size < 7.41) continue;
      for (let k = 0; k < span; k++) {
        const x = ((k + 0.5) * w) / span,
          ww = (w / span) * 0.772;
        if (fine) p.box(x, y - base + 2.74, 0.043, ww + 0.39, size - 4.47, 0.163, glass);
        p.glass(x, y - base + 2.91, 0.174, ww, size - 4.86, 4);
        if (fine || !f.mobile) p.box(x, y - base + 2.86, 0.21, 0.163, size - 4.72, 0.147, glass);
        if (fine) p.box(x, y - base + 2.48, 0.181, ww + 0.58, 0.36, 0.56, 0xb4aa96);
      }
      metalBand(p, w, y - base + 1.61, 0.387, 0.59, 0x84432e);
    }
  }
  if (end > 103) {
    const height = end - 99.41;
    curtain(f, p, 0, w, h - height, height, 1, 5.42, { sill: 2.91, frame: 0x7e8585, spandrel: cap, kind: 5 });
    metalBand(p, w, h - height, 0.67, 1.09, sand);
  }
  metalBand(p, w, h - 0.68, 0.73, 0.91, cap);
  return true;
}

function fifteen(f, p) {
  const { w, h, base, front, fine } = f;
  if (base) {
    mechanical(f, p);
    return true;
  }
  if (w < 4) return true;
  const dark = 0x364449,
    light = 0xc5c6bc;
  const rise = 97.64 / 6;
  if (front) {
    const x = w - 17.26;
    curtain(f, p, 0.14, w - 34.62, 0.21, rise - 0.37, 1, 5.14, { frame: dark, sill: 1.26, kind: 4 });
    lobby(f, p, x, 33.72, rise, "125", dark, light, 8.17, 4);
    if (fine) for (const s of [-1, 1]) p.column(x + s * 15.51, -0.73, 7.17, 0.51, 12.07, zinc);
  } else curtain(f, p, 0.11, w - 0.22, 0.18, rise - 0.42, 1, 5.33, { frame: dark, sill: 0.99, kind: 4 });
  for (let i = 1; i < 6; i++) {
    const v = i * rise;
    const n = Math.max(1, Math.round(w / 5.21));
    ribbon(f, p, w * 0.5, v + 2.57, w - 0.09, rise - 4.38, n, 5, dark, 0.21);
    metalBand(p, w, v - 1.73, 4.16, 0.63, light);
    metalBand(p, w, v - 1.72, 0.43, 0.89, zinc);
    if (fine) {
      metalBand(p, w, v + 2.17, 0.23, 1.03, 0x808986);
      if (!f.mobile)
        for (let k = 2; k < n; k += 2) p.box((k * w) / n, v - 1.51, 0.314, 0.083, 3.77, 0.151, 0x858e88);
    }
  }
  if (h > 100) {
    f.tone = 0x909c9c;
    p.box(w * 0.5, 97.25, 0.29, w, h - 97.58, 0.69, 0x778083);
    if (fine) for (let i = 0; i < 7; i++) metalBand(p, w, 97.46 + i * 1.01, 0.16, 0.97, 0x8a9294);
  }
  metalBand(p, w, 96.31, 1.31, 1.29, light);
  return true;
}

export function drawBroadway(f, p) {
  switch (f.row) {
    case 14380:
      return portland(f, p);
    case 14401:
      return garment(f, p);
    case 14444:
      return twoTen(f, p);
    case 14551:
    case 14624:
      return hampshire(f, p);
    case 16888:
      return fifteen(f, p);
    default:
      return false;
  }
}
