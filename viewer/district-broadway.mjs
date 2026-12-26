// Broadway and the public green. Both periods of the Main Library occur
// on the same city row. Keep its model, including the tower and dormers.
import { arched, archTrim, roundHead, rail } from "./district-stonework.mjs";
import { shopRow } from "./district-shop.mjs";
import { cornice } from "./district-frontage.mjs";

const ash = 0xb6afa1,
  mortar = 0xa49683,
  stone = 0xc8baa4,
  brown = 0x76432f,
  red = 0x905941,
  dark = 0x332a28,
  shadow = 0x262425,
  sandstone = 0x8d533d,
  bronze = 0x46342c,
  pewter = 0x8f9d9e,
  zinc = 0xa1adb0,
  steel = 0x3e535d,
  black = 0x233238;

function doubleWall(f, p) {
  const { w, h, fine } = f;
  f.kind = "metal";
  f.tone = 0x64777d;
  const bays = 30,
    pitch = w / bays;
  for (let i = 0; i < bays; i++) {
    const x = (i + 0.5) * pitch;
    for (const [bottom, rise] of [
      [0.49, 12.92],
      [14.15, 13.18],
      [28.32, 13.91],
    ]) {
      p.glass(x, bottom, 0.23, pitch - 0.133, rise, bottom < 1 ? 8 : 5, bottom < 1 ? 0.157 : null);
      if (fine) p.box(x, bottom + rise * 0.78, 0.33, pitch, 0.12, 0.22, steel);
    }
    p.box(x - pitch / 2, 0.14, 0.25, 0.19, h - 0.4, 0.52, steel);
    if (i % 2 === 0) {
      p.box(x - pitch / 2, 0.09, 2.81, 0.21, h - 0.23, 0.37, pewter);
      for (const y of [13.54, 27.61, 42.66]) p.box(x - pitch / 2, y, 1.54, 0.28, 0.29, 3.29, pewter);
      if (fine)
        for (const y of [11.47, 25.54, 40.59]) {
          p.box(x - pitch / 2, y, 2.78, 0.18, 3.47, 0.22, zinc);
          for (const s of [-1, 1]) p.box(x - pitch / 2 + s * 0.21, y + 1.36, 2.76, 0.12, 0.71, 0.59, steel);
        }
    }
  }
  for (const y of [13.45, 27.5, 42.43]) {
    p.box(w / 2, y, 0.37, w, 0.71, 0.84, steel);
    p.box(w / 2, y + 0.23, 2.64, w, 0.19, 4.84, 0x91a7a7);
    p.box(w / 2, y + 0.13, 5.03, w, 0.24, 0.23, pewter);
  }
  // Partial shade across the middle storey. Keep gaps for sky reflections.
  if (f.dist < 305)
    for (let k = 0; k < 5; k++) {
      const count = [9, 6, 9, 4, 8][k];
      for (let i = 0; i < count; i++) {
        const y = 26.43 - i * 1.16;
        p.box(((k + 0.5) * w) / 5, y, 1.23, w / 5 - 0.34, 0.25, 0.95, k % 2 ? zinc : pewter);
      }
    }
  p.box(w / 2, 0.09, 1.51, w, 0.48, 3.12, ash);
  p.box(w, 0, 2.83, 0.21, h - 0.09, 0.41, zinc);
}

function portico(f, p) {
  const { w } = f;
  const mid = w / 2;
  for (let k = 0; k < 6; k++) {
    const bw = w - 1 - k * 0.63,
      z = 7.82 - k * 0.99;
    p.box(mid, -0.67, z / 2, bw, 1.17 + k * 0.48, z, 0xb4aba0);
    p.box(mid, 0.36 + k * 0.48, z, bw, 0.17, 0.23, 0xddd1b7);
  }
  p.apron([
    [0, 0],
    [w, 0],
    [w, 14.52],
    [0, 14.52],
  ]);
  for (const x of [9.27, w - 9.27]) {
    arched(p, x, 12.73, 0.13, 6.57, 6.1, 2.7, shadow);
    archTrim(p, x, 12.73, 0.28, 6.49, 6.03, 1.63, brown);
    roundHead(p, x, 12.73, 0.31, 6.96, 6.45, 1.1, red, 0x864a36, 17);
    archTrim(p, x, 12.73, 0.39, 8.05, 7.56, 0.27, brown);
    for (const s of [-1, 1]) {
      const X = x + s * 6.68;
      p.column(X, 2.96, 0.22, 1.04, 9.42, brown);
      p.box(X, 11.82, 0.5, 2.47, 0.94, 0.91, red);
      p.box(X, 2.88, 0.6, 1.52, 1.67, 1.23, sandstone);
      p.box(x + s * 2, 3.09, 0.24, 3.89, 9.36, 0.19, bronze);
      p.glass(x + s * 2, 5.45, 0.37, 3.11, 6.31, 9, 0.37);
      p.box(x + s * 0.44, 5.31, 0.53, 0.11, 2.49, 0.19, 0xc29a57);
    }
    if (f.fine)
      for (let i = 1; i < 9; i++) {
        const a = (Math.PI * i) / 9;
        rail(p, x, 12.56, x + Math.cos(a) * 6.34, 12.65 + Math.sin(a) * 6.1, 0.17, 0.135, 0.12, bronze);
      }
  }
  for (const [y, h, d] of [
    [20.74, 0.61, 1.1],
    [21.32, 2.12, 0.84],
    [23.41, 0.53, 1.17],
    [26.97, 0.46, 1.12],
  ])
    p.box(mid, y, d / 2, w, h, d, y === 21.32 ? brown : red);
  p.sign(mid, 21.62, 0.86, w - 1.38, 1.72, "CAMBRIDGE  PUBLIC  LIBRARY", null, 0xd5b799);
  // Recessed openings on the existing pair of roof dormers.
  for (const x of [8.16, 20.99]) {
    p.form(
      [
        [x - 4, 27.62],
        [x + 4, 27.62],
        [x + 4, 35.18],
        [x, 39.11],
        [x - 4, 35.18],
      ],
      -0.22,
      brown,
    );
    p.glass(x, 28.78, -0.18, 5.81, 5.94, 1);
    p.box(x, 28.71, -0.12, 0.21, 6.15, 0.23, sandstone);
    for (const s of [-1, 1]) rail(p, x + s * 4.23, 35.15, x, 39.64, -0.14, 0.53, 0.48, stone);
  }
}

function readingRoom(f, p) {
  const { w } = f;
  p.box(w / 2, 0, 0.41, w + 0.18, 3.04, 0.87, mortar);
  p.box(w / 2, 3.02, 0.54, w + 0.24, 0.57, 1.23, sandstone);
  const n = Math.max(1, Math.round(w / 14.13));
  for (let j = 0; j < n; j++) {
    const x = ((j + 0.5) * w) / n,
      r = Math.min(5.27, (w / n) * 0.359);
    arched(p, x, 15.13, 0.13, r, r, 4.47, dark);
    archTrim(p, x, 15.13, 0.21, r, r, 0.73, red);
    roundHead(p, x, 15.13, 0.26, r + 0.34, r + 0.34, 0.83, brown, sandstone);
    for (const s of [-1, 1]) {
      p.glass(x + s * r * 0.51, 4.67, 0.27, r - 0.52, 10.18, 8, 0.12);
      p.box(x + s * (r + 0.33), 4.63, 0.32, 0.74, 10.52, 0.58, brown);
      p.box(x + s * (r + 0.28), 14.47, 0.36, 1.4, 0.61, 0.79, sandstone);
    }
    p.box(x, 4.51, 0.37, 0.32, 10.62, 0.47, bronze);
    p.box(x, 4.09, 0.4, 2 * r + 2.12, 0.58, 0.97, red);
    if (!f.fine) continue;
    for (let i = -3; i <= 3; i++) {
      const offset = (i * r) / 4;
      p.box(x + offset, 4.59, 0.32, 0.085, 10.54 + Math.sqrt(r * r - offset * offset), 0.137, bronze);
    }
    for (const y of [8.3, 11.78, 14.96]) p.box(x, y, 0.33, 2 * r, 0.17, 0.18, bronze);
  }
  p.box(w / 2, 22.35, 0.27, w + 0.31, 0.67, 1.04, brown);
  if (f.X > 292 && f.X < 294 && w > 67) {
    // The tall gable to the right of the conical roof is part of this
    // same plane. Its actual ridge falls 11.2 ft from the left jamb.
    for (const [x, bottom] of [
      [1.22, 32.42],
      [30.1, 22.98],
    ])
      rail(p, x, bottom, 11.2, 43.61, 0.21, 0.72, 0.76, red);
    for (const offset of [-5.5, 0, 5.5]) {
      const x = 11.22 + offset,
        top = 34.46 - Math.abs(offset) * 0.58;
      arched(p, x, top, 0.21, 1.92, 1.94, 25.66, dark);
      archTrim(p, x, top, 0.25, 1.92, 1.94, 0.68, red);
      p.glass(x, 25.82, 0.27, 3.42, top - 25.93, 1);
      p.box(x, 25.76, 0.35, 0.17, top - 25.61, 0.26, bronze);
      p.box(x, 25.04, 0.28, 5.31, 0.62, 0.71, red);
    }
  }
}

function link(f, p) {
  const w = f.w;
  p.box(w / 2, 0, 0.08, w, 30.38, 0.29, black);
  for (let i = 0; i < 6; i++) {
    const x = ((i + 0.5) * w) / 6;
    p.glass(x, 0.59, 0.27, w / 6 - 0.22, 10.01, 9, 0.19);
    p.glass(x, 11, 0.27, w / 6 - 0.22, 7.1, 5);
    p.glass(x, 18.56, 0.27, w / 6 - 0.22, 11.17, 5);
    p.box(x - w / 12, 0, 0.42, 0.18, 30, 0.71, steel);
    if (i && i < 5) p.box(x + (i % 2 ? 2 : -2), 2.42, 0.68, 0.163, 3.03, 0.15, zinc);
  }
  p.box(w / 2, 10.28, 3.64, w + 0.26, 0.71, 8, zinc);
  p.box(w / 2, 11, 7.5, w + 0.21, 1.81, 0.34, black);
  p.sign(w / 2, 11.03, 7.71, w - 1, 1.76, "CAMBRIDGE PUBLIC LIBRARY", null, 0xf0e9d8);
  p.apron([
    [0, 0],
    [w, 0],
    [w, 29],
    [0, 29],
  ]);
}

export function mainLibrary(f, p) {
  const { X, w, h, bearing } = f;
  if (f.front) doubleWall(f, p);
  else if (X < 310 && w > 31 && w < 38 && Math.abs(bearing - 208) < 1) portico(f, p);
  else if (X > 371 && X < 378 && Math.abs(bearing - 208) < 1 && h > 34 && w > 30) link(f, p);
  else if (X > 400) {
    f.kind = "stone";
    f.tone = 0xc1beb5;
    if (w < 7) return true;
    cornice(f, p, steel, 0.67);
    const floors = h > 50 ? 4 : 3,
      n = Math.round(w / 7.66);
    for (let i = 0; i < n; i++) {
      const x = (w * (i + 0.5)) / n;
      if (i % 7 === 3) continue;
      for (let k = 0; k < floors; k++) {
        const y = ((h - 0.85) * k) / floors;
        p.glass(x, y + 2.7, 0.22, w / n - 0.83, h / floors - 4.2, k ? 5 : 8, 0.36);
        p.box(x, y + 2.36, 0.27, w / n - 0.36, 0.32, 0.64, steel);
      }
    }
  } else if (w > 20 && h >= 22.9 && !f.base) readingRoom(f, p);
  else if (h + f.base > 58 && X < 300 && w < 5) {
    // The round stair is a series of narrow facets. Continue the bands
    // onto each face without flattening its surveyed circumference.
    for (const [y, d] of [
      [2.5, 0.69],
      [25.93, 0.57],
      [45.07, 0.63],
      [54.67, 0.51],
      [57.24, 1.38],
      [59.05, 0.68],
    ]) {
      if (y + d > h + f.base + 0.2 || y < f.base) continue;
      p.box(w / 2, y - f.base, 0.19, w + 0.22, d, 0.61, brown);
    }
    const y = 46.49 - f.base;
    if (h + f.base > 54.63 && y > 0) {
      p.glass(w / 2, y, 0.1, w * 0.67, 6.47, 1);
      for (const s of [-1, 1]) p.box(w / 2 + s * w * 0.38, y, 0.17, 0.21, 6.63, 0.41, red);
      p.box(w / 2, y + 6.38, 0.15, w - 0.21, 0.29, 0.41, brown);
    }
  } else if (w < 7 && h > 20 && X > 340 && X < 377) {
    p.glass(w / 2, 4.61, 0.22, w - 0.78, 12.93, 8, 0.23);
    p.box(w / 2, 17.74, 0.19, w, 0.61, 0.5, sandstone);
    p.box(w / 2, 3.84, 0.27, w, 0.76, 0.76, brown);
  }
  return true;
}

// School grounds. Keep the curved Arts end in the measured facets.
// The east block includes a gymnasium volume and the limestone school.
function artsWing(f, p) {
  const { w, h, X, Y, base, fine } = f;
  const rounded = X > -34 && X < 47 && Y < -1476 && w < 8;
  if (h < 10 || w < 3.2) return true;
  const floors = Math.max(1, Math.round(h / 14.5)),
    rise = (h - 0.66) / floors;
  const n = Math.max(1, Math.round(w / 6.6)),
    pitch = w / n;
  const frame = 0x4c5559;
  for (let k = 0; k < floors; k++) {
    const y = k * rise,
      wash = k === 0 && rounded;
    p.box(w * 0.5, y, 0.23, w + 0.04, 1.05, 0.59, 0xc1bdb4);
    p.box(w * 0.5, y + rise - 1.03, 0.39, w + 0.07, 1.06, 0.89, 0xb9b3a9);
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) * pitch;
      if (!rounded && n > 6 && k && i % 7 === 3) continue;
      p.glass(
        x,
        y + (wash ? 0.3 : 2.79),
        0.16,
        pitch - 0.31,
        rise - (wash ? 1.47 : 4.12),
        wash ? 8 : 5,
        wash ? 0.58 : null,
      );
      p.box(x - pitch / 2, y + 0.64, 0.26, 0.29, rise - 1.58, 0.52, frame);
      if (fine) p.box(x, y + 0.71 * rise, 0.28, pitch, 0.185, 0.28, frame);
    }
  }
  p.box(w / 2, h - 0.49, 0.31, w + 0.13, 0.55, 0.83, steel);
  if (rounded || base > 0) {
    if (base < 4) p.box(w / 2, -base - 0.83, 0.09, w + 0.014, base + 1.18, 0.49, mortar);
    return true;
  }
  if (f.front) {
    const x = w * 0.5;
    p.box(x, 0.02, 0.77, 26.39, 11.05, 1.61, black);
    p.box(x, 10.65, 3.69, 27.77, 0.79, 8.03, zinc);
    for (const offset of [-8.8, -2.93, 2.93, 8.8]) {
      p.glass(x + offset, 0.77, 1.61, 5.36, 9.19, 9, 0.59);
      p.box(x + offset, 1.06, 1.76, 0.15, 8.93, 0.23, zinc);
      for (const s of [-1, 1]) p.box(x + offset + s * 0.41, 3.14, 1.89, 0.17, 1.84, 0.19, zinc);
    }
    p.apron([
      [x - 17, 0],
      [x + 17, 0],
      [x + 17, 11],
      [x - 17, 11],
    ]);
    // Engraved monument below the long run of glazing, away from the doors.
    p.box(12, -0.77, 3.2, 22.1, 4.82, 1.28, stone);
    p.sign(12, 2.49, 3.86, 20.59, 1.31, "CAMBRIDGE RINDGE AND LATIN SCHOOL", null, dark);
    p.box(12, 4.01, 3.2, 22.64, 0.33, 1.52, ash);
  }
  return true;
}

function rindge(f, p) {
  const { w, h, bearing, fine, X, Y } = f;
  if (h < 9 || w < 6.5) return true;
  const gym = Y < -1300 && (X > 510 || bearing > 90);
  const n = Math.max(1, Math.round(w / (gym ? 16.5 : 12.68))),
    bay = w / n;
  p.box(w / 2, 0, 0.13, w, 2.17, 0.49, 0x99988e);
  p.box(w / 2, h - 1.28, 0.37, w, 0.49, 1.01, steel);
  if (gym) {
    p.box(w / 2, h * 0.58, 0.32, w, 0.66, 0.86, 0xafa999);
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) * bay;
      p.box(i * bay, 0, 0.42, 0.97, h - 1.24, 1.21, ash);
      p.glass(x, h * 0.62, 0.15, bay - 1.68, h * 0.27, 5);
      for (const s of [-1, 0, 1]) p.box(x + s * bay * 0.229, h * 0.61, 0.31, 0.17, h * 0.29, 0.27, steel);
    }
    return true;
  }
  const floors = Math.max(1, Math.round(h / 14.5)),
    rise = (h - 1.27) / floors;
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * bay;
    p.box(i * bay, 0.28, 0.21, 1.23, h - 1.37, 0.78, stone);
    for (let k = 0; k < floors; k++) {
      const y = rise * k;
      if (f.front && !k && i === Math.floor(n / 2)) {
        p.box(x, -f.base, 0.52, bay - 1.52, rise + f.base - 0.14, 0.91, steel);
        p.box(x, 9.01, 2.66, bay + 2.81, 0.72, 5.91, dark);
        for (const side of [-1, 1]) {
          p.glass(x + side * 2, -0.49, 1.03, 3.55, 8.97, 3, 0.89);
          p.box(x + side * 0.47, 2.37, 1.18, 0.12, 2.23, 0.21, zinc);
        }
        p.apron([
          [x - 7, 0],
          [x + 7, 0],
          [x + 7, 10],
          [x - 7, 10],
        ]);
        for (let i = 0; i < 3; i++) {
          const depth = 5.82 - i * 1.15;
          p.box(x, -f.base - 0.89, depth / 2, 12.5, 1.45 + i * 0.5, depth, ash);
        }
        continue;
      }
      p.glass(x, y + rise * 0.23, 0.15, bay * 0.77, 0.65 * rise, 1);
      for (const side of [-1, 1])
        p.box(x + side * bay * 0.129, y + rise * 0.23, 0.26, 0.21, 0.65 * rise, 0.27, steel);
      p.box(x, y + rise * 0.22, 0.33, 0.84 * bay, 0.39, 0.93, stone);
      if (fine) p.box(x, y + 0.64 * rise, 0.23, bay * 0.78, 0.161, 0.28, steel);
    }
  }
  return true;
}

export function school(f, p) {
  return f.row === 7796 ? artsWing(f, p) : rindge(f, p);
}

// The recessed grocery storefront is split by a standing brick pier on
// its own plane. Keep lettering and doors clear of the projection.
export function marketplace(f, p) {
  if (f.bearing < 24 || f.bearing > 32) return false;
  if (f.w < 10) return true;
  const green = 0x24463e;
  if (f.front) {
    shopRow(f, p, 15.78, [[1, "BROADWAY", green, green]], 0.17, 17.19);
    shopRow(f, p, 15.78, [[1, "MARKETPLACE", green, green]], 24.96, 17.43);
  } else shopRow(f, p, 15.78, [[1, "", green, green]]);
  cornice(f, p, stone);
  return true;
}
