// Alewife's headhouse projects out of the garage toward the parkway.
// In the survey the incline breaks up into several nonrectangular planes.
// Use the elevator tower as a common reference for the glazing and stairs.
import { disk, rail } from "./district-stonework.mjs";

const red = 0xb82c31,
  white = 0xf2f0e9,
  slate = 0x3e4e56,
  metal = 0x8f9391,
  silver = 0xbdbdb3,
  stone = 0xa69f8d,
  dark = 0x24292c,
  voidTone = 0x1e2224;

function roundel(p, x, y, z, r) {
  disk(p, x, y, z, r, dark, 48);
  disk(p, x, y, z + 0.08, r * 0.937, white, 48);
  p.box(x, y + 0.22 * r, z + 0.16, r * 1.18, 0.26 * r, 0.08, dark);
  p.box(x, y - 0.59 * r, z + 0.16, 0.29 * r, 0.89 * r, 0.08, dark);
}

function entrance(p, x, y, z, width) {
  p.box(x, y, z, width, 13.6, 0.31, slate);
  const doors = 6,
    span = (width - 1.12) / doors;
  for (let i = 0; i < doors; i++) {
    const a = x + span * (i - 2.5);
    p.glass(a, y + 0.67, z + 0.19, span - 0.28, 9.21, 4, 0.28);
    p.box(a, y + 9.93, z + 0.21, span - 0.26, 1.29, 0.23, dark);
    p.box(a, y + 0.3, z + 0.24, span - 0.27, 0.53, 0.11, metal);
    p.box(a + (i % 2 ? -1 : 1) * (span / 2 - 0.36), y + 2.52, z + 0.59, 0.16, 2.71, 0.15, silver);
    p.box(a, y + 3.41, z + 0.27, span - 0.24, 0.17, 0.15, metal);
  }
  p.box(x, y + 11.22, z + 0.36, width + 0.45, 2.89, 0.55, dark);
  p.box(x, y + 11.21, z + 0.68, width + 0.51, 0.51, 0.16, red);
  p.sign(x, y + 11.84, z + 0.71, 12.64, 2.31, "Alewife", null, white);
  roundel(p, x - width / 2 + 1.71, y + 12.93, z + 0.69, 0.94);
  p.box(x, y + 14.12, z + 1.82, width + 0.82, 0.43, 4.47, slate);
}

function inclined(p, fine) {
  const x0 = 37.84,
    x1 = 121.02,
    step = (x1 - x0) / 13;
  const high = (x) => 96.53 - 0.568 * (x - x0);
  const low = (x) => (x <= 96.9 ? 22.65 : 22.65 + (x - 96.9) * 1.123);
  const depth = (x) => -1.67 - (x - 37.71) * 0.0046;
  // Each bay ends on the same sloping line as the existing roof.
  for (let i = 0; i < 13; i++) {
    const l = x0 + step * i,
      r = l + step,
      x = (l + r) / 2,
      z = depth(x);
    const top = high(r),
      bottom = low(r);
    if (top - bottom > 0.55) p.glass(x, bottom, z, step - 0.17, top - bottom, 5);
    p.form(
      [
        [l, top, depth(l)],
        [r, top, depth(r)],
        [l, high(l), depth(l)],
      ],
      0,
      0x596e7d,
    );
    if (low(l) < bottom)
      p.form(
        [
          [l, low(l), depth(l)],
          [l, bottom, depth(l)],
          [r, bottom, depth(r)],
        ],
        0,
        0x546371,
      );
    if (high(l) > low(l)) p.box(l, low(l), z + 0.12, 0.3, high(l) - low(l), 0.37, slate);
    for (let y = 28.32; y < top - 0.06; y += 6.18)
      if (y > bottom) p.box(x, y, z + 0.19, step, 0.21, 0.31, slate);
    if (fine && i < 9) p.box(x, low(l), z + 0.07, 0.133, top - low(l), 0.13, metal);
  }
  rail(p, x0, 96.98, x1, 49.6, -1.83, 0.83, 1.24, silver);
  rail(p, x0, 88.8, 113.8, 45.63, -1.5, 0.59, 0.51, slate);
  rail(p, 96.9, 22.52, 121.04, 49.48, -1.75, 0.43, 0.46, slate);
}

function tower(f, p) {
  const x = f.w / 2;
  p.box(x, 0, 0.41, f.w, 1.42, 0.98, stone);
  for (let i = 1; i < 9; i++) {
    p.box(x, i * 11.73, 0.09, f.w, 0.12, 0.26, 0x716d65);
    if (f.fine)
      for (let j = 1; j < 6; j++) p.box((f.w * j) / 6, i * 11.73 + 0.46, 0.17, 0.117, 0.117, 0.09, 0x736f66);
  }
  for (let i = 1; i < 6; i++) p.box((f.w * i) / 6, 0.17, 0.09, 0.072, 107.23, 0.23, 0x9c9585);
  roundel(p, x, 88.47, 0.41, 12.13);
  // Second roundel facing the parkway on the return of the lift shaft.
  const ring = (z, r, paint) =>
    p.form(
      Array.from({ length: 48 }, (_, i) => {
        const a = (Math.PI * i) / 24;
        return [f.w + z, 90.08 + Math.sin(a) * r, -19.92 + Math.cos(a) * r];
      }),
      0,
      paint,
      "side",
    );
  ring(0.09, 11.91, dark);
  ring(0.19, 11.16, white);
  p.box(f.w + 0.31, 92.7, -19.92, 0.21, 3.09, 14, dark);
  p.box(f.w + 0.32, 83.12, -19.92, 0.21, 10.2, 3.24, dark);
  for (const d of [0, 1]) {
    const x = 2.03 + d * 28.36;
    p.box(x, 1.23, 0.19, 4.34, 32.6, 0.43, metal);
    if (f.fine) for (let i = 0; i < 20; i++) p.box(x, 2 + i * 1.54, 0.45, 4.05, 0.39, 0.31, slate);
  }
  inclined(p, f.fine);
  // Stair flights stand proud of the lift shaft. Trace both railings.
  for (let i = 0; i < 4; i++) {
    const y = 28.04 + i * 10.45,
      X = 27.41 - i * 5.64;
    p.box(X, y, 4.18, 9.56, 0.75, 8.58, metal);
    if (i < 3) {
      rail(p, X, y + 0.3, X - 5.64, y + 10.75, 4.24, 0.71, 5.93, slate);
      rail(p, X, y + 3.93, X - 5.64, y + 14.38, 7.11, 0.18, 0.22, metal);
      for (let j = 0; j < 7; j++) p.box(X - j * 0.81, y + 0.26 + j * 1.49, 7.09, 0.13, 3.62, 0.16, metal);
    }
    p.box(X, y + 3.61, 8.72, 9.49, 0.17, 0.14, slate);
    for (let a = -4; a <= 4; a += 2) p.box(X + a, y + 0.26, 8.66, 0.14, 3.39, 0.14, slate);
  }
}

function openLevels(f, p) {
  const { w, h, fine, bearing } = f;
  const n = Math.max(1, Math.round(w / 29.9)),
    pitch = w / n;
  const first = 19.66,
    rise = (h - first) / 4;
  const end = bearing > 130 && bearing < 210;
  const tall = bearing < 100;
  const middle = Math.floor(n / 2);
  for (let i = 0; i < n; i++) {
    const x = pitch * (i + 0.5);
    const darkened = i % 4 === 1 ? 0x2d3033 : voidTone;
    if (end && i === middle) {
      entrance(p, x, 0.14, 0.39, pitch - 2.1);
      p.apron([
        [x - 16, 0],
        [x + 16, 0],
        [x + 16, 23],
        [x - 16, 23],
      ]);
      p.glass(x, 14.58, 0.21, pitch - 2.21, 4.42, 5);
    } else {
      p.box(x, 0.08, 0.155, pitch - 1.29, first, 0.33, darkened);
      if (i % 3 === 0) {
        for (let j = -2; j <= 2; j++)
          p.glass(x + ((pitch - 1.45) * j) / 5, 2.3, 0.39, (pitch - 1.7) / 5 - 0.13, 13.69, 4);
      } else if (fine) {
        for (let j = 0; j < 4; j++) p.box(x, 12.06 + j * 0.38, 0.39, pitch - 1.73, 0.12, 0.16, slate);
        p.box(x, 15.11, 0.44, pitch * 0.57, 0.21, 0.23, 0xc6bd98);
        if (tall && i % 3 === 1) p.box(x, 1.38, 0.43, 2, 13.81, 0.37, red);
      }
    }
    for (let level = 0; level < 4; level++) {
      const y = first + rise * level;
      p.box(x, y, 0.15, pitch - 0.9, rise, 0.31, darkened);
      p.box(x, y + rise - 2.03, 0.34, pitch - 1.1, 1.69, 0.51, 0x50504b);
      if (fine) p.box(x, y + rise - 2.51, 0.43, pitch * (i % 3 === 2 ? 0.25 : 0.44), 0.14, 0.14, 0xbcb492);
      if (fine && i % 3 !== 2) {
        const X = x + (i % 2 ? 3.43 : -4.04);
        const tint = [0x6d7376, 0x665855, 0x393e4b, 0x8e867c][(i + level) % 4];
        p.box(X, y + 2.3, 0.43, 6.84, 1.85, 0.18, tint);
        p.box(X, y + 4.07, 0.41, 5.68, 1.69, 0.16, slate);
        p.box(X, y + 5.73, 0.44, 5.51, 0.21, 0.26, tint);
      }
      if (fine)
        for (const side of [-1, 0, 1])
          p.box(x + side * pitch * 0.32, y + 2.14, 0.67, 0.13, 2.95, 0.11, slate);
    }
    p.box(i * pitch + 0.38, -0.32, 0.47, 1.58, h + 0.38, 1.11, 0xb4ac97);
    if (fine) p.box(i * pitch + 1.12, -0.22, 0.53, 0.14, h + 0.12, 1.1, metal);
  }
  for (let k = 0; k <= 4; k++) {
    const y = first + rise * k;
    p.box(w / 2, y - 1.16, 0.4, w, 1.41, 1.22, stone);
    p.box(w / 2, y + 0.22, 0.47, w, 0.27, 0.84, silver);
    if (k < 4) {
      p.box(w / 2, y + 0.41, 0.61, w, 1.78, 0.87, 0x9b9489);
      for (let j = 0; j < 3; j++) p.box(w / 2, y + 2.45 + j * 1.24, 0.76, w, 0.156, 0.163, metal);
    }
  }
  p.box(w / 2, 16.76, 0.32, w, 0.64, 0.72, slate);
}

export function alewife(f, p) {
  const { w, h, bearing } = f;
  f.kind = "concrete";
  if (f.front) tower(f, p);
  else if (w > 222) openLevels(f, p);
  else if (Math.abs(bearing - 160) < 1 && w > 50 && h < 22) {
    p.box(w / 2, 0.3, 0.17, w, 19.3, 0.42, slate);
    for (let i = 0; i < 10; i++) p.glass((w * (i + 0.5)) / 10, 1.08, 0.41, w / 10 - 0.28, 17.43, 4);
    entrance(p, w / 2, 0.17, 0.83, 27.61);
  } else if (w > 26 && h > 22 && f.X > -8000) {
    const n = Math.max(2, Math.round(w / 5.84)),
      m = Math.max(1, Math.round((h - 2.4) / 8.3));
    const pitch = w / n,
      rise = (h - 2.4) / m;
    for (let i = 0; i < n; i++) {
      for (let k = 0; k < m; k++)
        p.glass((i + 0.5) * pitch, 1.57 + rise * k, 0.15, pitch - 0.24, rise - 0.27, k ? 5 : 4);
      p.box(i * pitch, 1.22, 0.21, 0.29, h - 1.48, 0.44, slate);
    }
    for (let j = 0; j <= m; j++) p.box(w / 2, 1.37 + rise * j, 0.16, w, 0.24, 0.49, slate);
    if (bearing > 88 && bearing < 95) entrance(p, w / 2, 0.22, 0.61, w - 2.7);
  } else if (w > 12 && h > 9) {
    for (let y = 2.1; y < h - 1; y += 6.7) p.box(w / 2, y, 0.14, w, 0.28, 0.43, metal);
  }
  return true;
}

export function drum(f, p) {
  p.box(f.w * 0.5, f.h - 0.63, 0.06, f.w + 0.13, 0.59, 0.42, 0x756e5f);
  return true;
}

// The west circular ramp and the main building share two elevated
// landings. The lower ring of the separate link sits above the drive.
export function connector(f, p) {
  const { w, h } = f;
  p.box(w * 0.5, -0.63, 0.08, w + 0.067, 1.29, 0.42, stone);
  p.box(w * 0.5, h - 0.55, 0.06, w + 0.055, 0.61, 0.41, silver);
  for (const y of [1.87, 13.26]) {
    p.box(w * 0.5, y, 0.13, w + 0.12, 8.1, 0.27, voidTone);
    for (let j = 0; j < 3; j++) p.box(w * 0.5, y + 0.76 + j * 1.04, 0.27, w + 0.15, 0.18, 0.21, metal);
    p.box(0.22, y, 0.43, 0.43, 8.26, 0.52, stone);
  }
  return true;
}
