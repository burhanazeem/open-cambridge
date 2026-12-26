// Sidney Research Campus and its neighbors at Putnam. The sawtooth
// shed ridges and the clipped glass corner come from the City triangles.
import { faces, iron, near, portal, sash, shutter } from "./neighborhood-tech-detail.mjs";

export const research = {
  15801: {
    name: "200 Sidney Street",
    id: "725-3",
    tone: 0x9e573c,
    kind: "brick",
    roof: 0x777b76,
    floors: 4,
    use: "lab",
    bearing: 353,
    frontWidth: 22.4,
    upper: true,
    section: true,
    blank: true,
  },
  3721: {
    name: "40 Erie and 130 Waverly",
    id: "725-4",
    tone: 0x914b37,
    kind: "brick",
    roof: 0x926953,
    floors: 2,
    use: "lab",
    bearing: 38,
    frontWidth: 84.2,
    blank: true,
  },
  3633: {
    name: "240 Sidney Street",
    id: "734-1",
    tone: 0xe8e2d8,
    kind: "stucco",
    roof: 0x908d83,
    floors: 4,
    use: "residential",
    bearing: 307.8,
    frontWidth: 29.7,
    groundInset: 24,
    upper: true,
    section: true,
    blank: true,
  },
  15796: {
    name: "202 Sidney workshop",
    id: "725-1",
    tone: 0x934b39,
    kind: "brick",
    roof: 0x51535a,
    floors: 2,
    use: "office",
    bearing: 308,
    frontWidth: 31.2,
    blank: true,
  },
};
const green = 0x456955,
  sea = 0x76aa9d,
  ice = 0xdeddd1,
  zinc = 0x59666f,
  shadow = 0x353f48,
  light = 0xadbac0;

// Interleave the scales laid around the mouth of the corner tower.
// Each facet is a separate matte patch, without a decal or image.
function scales(f, p, y, h) {
  const { w } = f,
    n = Math.floor(w / 2.54),
    cols = w / n;
  p.box(w / 2, y, 0.15, w, h, 0.4, zinc);
  if (!f.fine || f.mobile) return;
  for (let j = 0; j < 4; j++) {
    const half = h / 8,
      dy = y + (j * 2 + 1) * half;
    for (let i = 0; i < n - (j % 2); i++) {
      const x = cols * (i + (j % 2 ? 1 : 0.5));
      p.form(
        [
          [x - cols * 0.495, dy],
          [x, dy - half],
          [x + cols * 0.495, dy],
          [x, dy + half],
        ],
        0.39,
        (i + j) % 2 ? 0x66737e : 0x54616d,
      );
    }
  }
}

function lab(f, p) {
  const { w, h, base } = f,
    a = w / 2;
  if (w < 5.6) return true;
  const corner = f.front || faces(f, 264) || faces(f, 80);
  if (base > 0) {
    f.kind = "metal";
    f.tone = zinc;
    if (w > 15) {
      sash(f, p, a, 1.84, w - 1.34, Math.min(7.84, h - 4), Math.round(w / 5.8), 1, green, 5);
      p.box(a, h - 0.7, 0.33, w, 0.6, 0.71, shadow);
    }
    return true;
  }
  if (corner) {
    f.tone = zinc;
    f.kind = "metal";
    for (let j = 0; j < 4; j++) {
      const y = j * 15.19 + 2.84;
      if (j || !f.front)
        sash(f, p, a, j ? y : 1.16, w - 0.26, j ? 8.77 : 10.45, Math.round(w / 4.92), 1, green, 5, 0.32);
      if (j !== 0 || !f.front) p.box(a, y - 0.41, 0.45, w, 0.29, 0.28, green);
      scales(f, p, y + 8.79, j === 3 ? h - y - 8.79 : 5.88);
    }
    if (!f.front) return true;
    // Wide stair at the true chamfer, level landing under cantilever.
    const rise = Math.max(1.36, Math.min(3.31, (f.rise?.(a, 10) ?? 0) + 2.43));
    for (let i = 0; i < 5; i++) {
      const d = 10.1 - i * 1.12;
      p.box(
        a,
        -0.35,
        d / 2,
        w + 1.24 - i * 0.26,
        0.35 + (rise * (i + 1)) / 5,
        d,
        i === 4 ? 0xbdb6a7 : 0xafa89c,
      );
    }
    p.box(a, rise, 0.19, w, 11.75 - rise, 0.39, green);
    for (const side of [-1, 1]) {
      const x = a + side * (a - 2.48);
      p.glass(x, rise + 0.2, 0.49, 4.32, 11.25 - rise, 5);
      p.column(x, rise, 2.94, 0.84, 11.19 - rise, light);
      for (const d of [5.52, 9.17]) p.column(x, 1.03, d, 0.16, rise + 1.63, 0x989994);
      p.box(x, rise + 2.49, 7.26, 0.18, 0.19, 4.05, 0xb4b4ab);
    }
    for (const side of [-1, 1]) {
      const x = a + side * 2.98;
      p.glass(x, rise + 0.27, 0.63, 5.68, 10.97 - rise, 3, 0.9);
      p.box(x, rise + 3.06, 0.76, 5.82, 0.13, 0.13, green);
      p.box(a + side * 0.39, rise + 2.38, 0.96, 0.09, 2.43, 0.15, light);
    }
    p.box(a, 11.34, 3.94, w + 3, 0.61, 8.36, shadow);
    p.box(a, 11.82, 4.03, w + 2.73, 0.14, 8.49, light);
    p.sign(a, 12.64, 0.54, 9.18, 2.13, "200 SIDNEY", null, ice);
    p.apron?.([
      [-0.7, 9],
      [w + 0.7, 9],
      [w + 4.2, 31],
      [0, 36],
    ]);
    return true;
  }
  const n = Math.max(1, Math.round(w / 24.81)),
    pitch = w / n;
  const lab = (faces(f, 308) && w > 90) || (faces(f, 38) && w > 85);
  p.box(a, 0, 0.15, w, 2.15, 0.4, 0x714135);
  for (let j = 0; j < 4; j++) {
    const y = j * 15.19 + 2.84;
    if (y + 8.93 > h) break;
    const eave = (faces(f, 38) && j >= 2) || (w < 50 && j === 3);
    if (eave) p.box(a, y + 8.87, 0.26, w, Math.min(6.03, h - y - 8.87), 0.53, zinc);
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) * pitch,
        span = Math.min(pitch - 1.2, lab ? pitch - 4.48 : pitch * 0.68);
      sash(f, p, x, y, span, 8.68, Math.round(span / 5.36), 1, green, 5, 0.23);
      if (near(f)) {
        p.box(x, y - 0.27, 0.36, span + 0.53, 0.29, 0.82, j > 1 ? shadow : 0x874632);
        if (f.fine) p.box(x, y + 1.48, 0.38, span, 0.094, 0.14, green);
      }
    }
  }
  if (lab && faces(f, 308))
    for (let i = 0; i <= n; i++) {
      const x = i * pitch;
      p.box(x, 0.45, 0.28, 1.87, h - 0.69, 0.87, 0x9a563b);
      p.box(x, h - 0.39, 0.43, 2.06, 0.48, 1.1, 0x72402d);
    }
  p.box(a, h - 0.48, 0.29, w, 0.51, 0.86, shadow);
  return true;
}

function portico(f, p) {
  const { w } = f;
  // The mesh retains the two south-to-north sawtooth ridges at
  // x = 16.3 and 56.5. Glass returns under the first and cuts an
  // independent peaked opening in the second.
  p.box(w / 2, -1.16, 0.12, w, 1.81, 0.33, 0x794132);
  sash(f, p, 20.13, 0.71, 39.63, 22.38, 9, 2, green, 5, 0.3);
  for (let i = 0; i < 9; i++) {
    const x = 2.53 + 4.4 * i;
    if (i % 3 === 0) p.box(x, 0.68, 0.43, 4.21, 22.54, 0.11, i % 2 ? 0x85b4ab : 0x99b7af);
  }
  for (const x of [2.31, 13.6, 31.2]) {
    p.box(x, 0, 0.76, 1.32, 23.3, 1.5, light);
    p.box(x, 1.41, 1.48, 0.71, 20.82, 0.19, ice);
  }
  portal(f, p, 26.05, 12, 12.2, green, "40 ERIE", 0.96);
  for (const x of [16.8, 35.36]) {
    p.column(x, 0, 9.51, 0.64, 12.65, light);
    p.column(x, 0, 1.83, 0.8, 12.65, light);
  }
  p.box(26.05, 12.36, 5.35, 21.41, 0.74, 11.62, light);
  for (let i = 0; i < 8; i++) p.box(17.41 + i * 2.47, 12.89, 5.35, 0.23, 0.32, 11.71, ice);
  sash(f, p, 56.5, 5.41, 11.41, 16.68, 2, 2, green, 5, 0.3);
  p.form(
    [
      [50.67, 22.06],
      [56.5, 27.69],
      [62.33, 22.06],
    ],
    0.35,
    0x5c7277,
  );
  p.box(56.5, 22.02, 0.42, 0.15, 5.56, 0.13, green);
  for (const side of [-1, 1]) p.box(56.5 + side * 2.91, 24.92, 0.46, 8.22, 0.24, 0.24, green, -side * 0.772);
  p.box(56.5, 4.93, 0.19, 12.67, 0.58, 0.92, 0x946050);
  for (let j = 0; j < 2; j++) sash(f, p, (73 + w) / 2, 3.58 + j * 11.84, w - 73, 7.03, 3, 1, green, 5);
  p.apron?.(
    [
      [1, 0.1],
      [47, 0.1],
      [49, 37],
      [0.2, 32],
    ],
    0xd6ccbd,
  );
  if (f.fine) {
    for (const x of [6.92, 9.52, 42.7, 45.3]) p.column(x, 0, 14.73, 0.44, 3.11, light);
  }
}

function shed(f, p) {
  const { w, h } = f;
  if (f.front) {
    portico(f, p);
    return true;
  }
  if (w < 16) return true;
  const street = faces(f, 128),
    end = faces(f, 218);
  if (street && w < 33) {
    // The four projected bays along Waverly have a clerestory.
    sash(f, p, w / 2, 1.34, w - 3.47, 20.53, 5, 2, light, 5, 0.23);
    for (const i of [-1, 1]) p.box(w / 2 + i * 8.11, 1.07, 0.39, 4.23, 21.07, 0.1, sea);
    p.box(w / 2, 11.23, 0.51, w - 3.25, 0.16, 0.21, light);
    if (f.X > 2100 || f.X < 1900) portal(f, p, w / 2, 10, 10.79, green);
    return true;
  }
  if (street && w > 85) {
    const n = Math.round(w / 30.9),
      step = w / n;
    for (let j = 0; j < n; j++) {
      const x = (j + 0.5) * step,
        span = step - 1.62;
      sash(f, p, x, 1.77, span, 8.23, 6, 1, green, 5);
      sash(f, p, x, 14.37, span, 6.15, 6, 1, green, 5);
      p.box(x, 10.14, 0.23, span, 4.01, 0.43, light);
      if (near(f)) {
        for (let k = 0; k < 2; k++) {
          const where = x + (k === 0 ? -1 : 1) * (span / 2 - 2.66);
          p.box(where, 1.63, 0.31, 4.72, 18.99, 0.18, (k + j) % 2 ? 0x9ebeba : sea);
          p.box(where, 10.22, 0.45, 4.81, 0.2, 0.17, light);
          p.box(where, 14.16, 0.45, 4.81, 0.2, 0.17, light);
        }
      }
    }
    p.box(w / 2, 0.1, 0.23, w, 1.36, 0.55, 0x8d573d);
    return true;
  }
  if (end && w > 37 && w < 38) {
    portal(f, p, w - 6.84, 10.88, 11.56, green, "130");
    shutter(f, p, 11.82, 15.47, 13.73, 0xb0b3ae);
    return true;
  }
  const n = Math.max(1, Math.round(w / 22));
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) * w) / n;
    if (faces(f, 308) && w > 300 && i % 4 === 2) {
      shutter(f, p, x, 11.4, 11.73, 0x758080);
    } else {
      const span = Math.min(w / n - 4.42, 15.6);
      sash(f, p, x, 2.21, span, 7.55, 4, 2, green, 5);
      if (h > 19) sash(f, p, x, 13.14, span, 5.34, 4, 1, green, 5);
    }
  }
  p.box(w / 2, h - 0.54, 0.26, w, 0.48, 0.72, zinc);
  return true;
}

function court(f, p) {
  const { w, h, base } = f;
  if (w < 7.64 || h < 10.4) return true;
  const n = f.front ? 2 : Math.max(1, Math.round(w / 13.43));
  const pitch = w / n,
    levels = base ? 1 : h >= 47 ? 4 : 3;
  const dy = (h - 0.63) / levels;
  const front = faces(f, 308) && w > 29 && h > 30;
  f.tone = front ? 0xaa9881 : 0xdfdacd;
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * pitch;
    const white = front ? i % 2 === 0 : w > 30 && i % 3 === 1;
    const apron = !base && (i % 3 === 1 || front);
    const central = f.front && i === 0;
    if (white) p.box(x, 0, 0.13, pitch - 0.16, h - dy * 0.8, 0.42, 0xe7e4da);
    if (apron) p.box(x, -0.3, 0.24, pitch - 0.11, dy + 0.36, 0.56, white ? 0xdbc9a7 : 0xb8926a);
    for (let j = 0; j < levels; j++) {
      if (!j && central) continue;
      const broad = white || (!front && i % 3 === 2);
      const y = j * dy + (broad ? 2.15 : 3.38),
        width = Math.min(pitch - 2.45, broad ? 8.14 : 5.75);
      const rise = broad ? 7.5 : 6.69;
      sash(f, p, x, y, width, rise, 2, broad ? 1 : 2, ice, broad ? 5 : 0, 0.69);
      if (broad) {
        p.box(x, y - 0.27, 0.71, width + 0.85, 0.31, 1.41, ice);
        if (j === levels - 1) {
          p.box(x, y + rise + 0.3, 1.46, width + 1.93, 0.26, 3.03, ice);
          for (const s of [-1, 1]) p.box(x + s * width * 0.45, y + rise - 0.19, 1.21, 0.19, 0.56, 2.46, zinc);
        }
      }
    }
    if (central) {
      portal(f, p, x, 10.9, 10.15, zinc, "240", 0.92);
      p.box(x, 10.45, 3.4, 13.9, 0.24, 6.91, 0x897b68);
      p.box(x, 10.66, 3.4, 14.1, 0.45, 7.15, ice);
      // Route the walk between the two existing ends of walls 7362
      // and 7364 before meeting the walk along Sidney at 95 feet.
      p.apron?.([
        [-0.14, 0.16],
        [15, 0.16],
        [15, 8.24],
        [-0.14, 8.24],
      ]);
      p.apron?.([
        [2.61, 8.24],
        [12.71, 8.24],
        [26.57, 57.7],
        [16.47, 57.7],
      ]);
      p.apron?.([
        [16.47, 57.7],
        [26.57, 57.7],
        [26.57, 95.1],
        [16.47, 95.1],
      ]);
    }
  }
  p.box(w / 2, h - 0.42, 0.44, w + 1.52, 0.42, 1.33, ice);
  return true;
}

function lantern(f, p) {
  const { w, h } = f;
  p.box(w / 2, h - 1.76, 0.36, w + 0.51, 1.71, 1.05, 0x303739);
  if (f.front) {
    shutter(f, p, 7.92, 12.62, 11.77, 0x393e43, iron);
    p.box(7.92, 11.72, 0.74, 14.61, 1.34, 1.07, 0xb1a38e);
    sash(f, p, 20.9, 5.11, 4.15, 5.23, 1, 2, iron, 4);
    p.box(26.38, 0.2, 0.35, 4.46, 9.21, 0.55, 0x713328);
    p.box(26.38, 9.47, 0.34, 5.17, 0.65, 0.77, 0xb1a38e);
    p.box(24.87, 3.55, 0.72, 0.18, 0.67, 0.17, light);
    p.glass(26.38, 6.12, 0.66, 3.55, 2.5, 4);
  }
  if (!f.front && w > 40) {
    const n = 5;
    for (let i = 0; i < n; i++)
      sash(f, p, ((i + 0.5) * w) / n, 4.5, w / n - 3.51, 7.24, 2, 2, green, 4, 0.27);
    return true;
  }
  const ht = h - 17.89;
  p.box(w / 2, 15.48, 0.21, w, ht + 0.91, 0.51, iron);
  const n = Math.round(w / 3.91),
    step = (w - 0.65) / n;
  for (let i = 0; i < n; i++) {
    const x = 0.325 + (i + 0.5) * step;
    p.box(x, 15.83, 0.48, step - 0.11, ht, 0.05, i % 2 ? 0xc6c3ae : 0xcac8bb);
    if (f.fine) for (const d of [-0.25, 0, 0.25]) p.box(x + step * d, 15.84, 0.53, 0.046, ht, 0.07, 0xb5b3a3);
  }
  for (const y of [15.7, 15.86 + ht * 0.71]) p.box(w / 2, y, 0.49, w, 0.23, 0.28, zinc);
  return true;
}

export function onResearch(f, p) {
  switch (f.row) {
    case 3721:
      return shed(f, p);
    case 3633:
      return court(f, p);
    case 15801:
      return lab(f, p);
    default:
      return lantern(f, p);
  }
}
