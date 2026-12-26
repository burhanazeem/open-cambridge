// Lesley University. See walk/DISTRICT-SQUARES.md for the 2021 roof
// sections, the pre-move landmark study and the completed complex.
import { archTrim, arched, rail } from "./district-stonework.mjs";
import { sash } from "./district-frontage.mjs";

const ivory = 0xe5dfd0,
  white = 0xf9f6ef,
  recess = 0x999784,
  gray = 0x4f575e,
  slate = 0x3c4347,
  clay = 0xa65c3d,
  oxide = 0x713d30,
  steel = 0x42484c;

function dome(p, x, z) {
  // Horizontal slices through the tower narrow continuously above 83 ft.
  // Sweep the profile in sixteen facets, with a seam between sheets.
  const sections = [
    [83, 7.8],
    [84.2, 7.45],
    [89, 6.1],
    [92.1, 5.2],
    [94, 3.94],
    [95.2, 2.18],
    [96, 0.86],
  ];
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8,
      b = a + Math.PI / 8;
    const point = ([y, r], angle, lip = 0) => [
      x + (r + lip) * Math.cos(angle),
      y,
      (r + lip) * Math.sin(angle),
    ];
    for (let j = 1; j < sections.length; j++) {
      const lo = sections[j - 1],
        hi = sections[j];
      p.form([point(lo, a), point(lo, b), point(hi, b), point(hi, a)], z, i % 2 ? 0x566764 : 0x5a6a68);
      p.form(
        [point(lo, a, 0.1), point(lo, a + 0.026, 0.1), point(hi, a + 0.026, 0.1), point(hi, a, 0.1)],
        z,
        steel,
      );
    }
  }
  p.column(x, 95.86, z, 1.79, 1.14, gray);
  p.column(x, 96.9, z, 0.42, 5.15, 0x997644);
  p.column(x, 98.53, z, 1.01, 1.15, 0xc3a055);
}

function belfry(p) {
  const x = 19.83,
    z = -12.33;
  p.box(x, 38, z, 20.4, 23.2, 20.4, ivory);
  p.box(x, 61.2, z, 15.28, 20.26, 15.28, ivory);
  for (const [y, w, h] of [
    [57.6, 21.23, 0.7],
    [60, 22.18, 1.29],
    [61.33, 18.06, 0.95],
    [64.9, 16.12, 0.65],
    [79.6, 16.16, 0.68],
    [81.26, 17.28, 1.13],
    [82.4, 16.62, 0.69],
  ]) {
    p.box(x, y, z, w, h, w, white);
    p.box(x, y - 0.19, z, w - 0.14, 0.23, w - 0.14, recess);
  }
  for (const s of [-1, 1]) {
    for (const t of [-1, 1]) {
      p.box(x + s * 9.49, 44, z + t * 9.49, 2.16, 13.66, 2.16, white);
      p.column(x + s * 6.86, 65.46, z + t * 6.86, 2.55, 14.08, white);
      p.box(x + s * 6.86, 78.64, z + t * 6.86, 2.79, 1.14, 2.79, white);
    }
    const face = z + s * 7.7;
    arched(p, x, 73.85, face, 4.16, 4.02, 65.47, slate);
    archTrim(p, x, 73.85, face + s * 0.18, 4.16, 4.02, 0.6, white);
    for (let y = 66; y < 77.66; y += 0.78) {
      const span = 8.21 * Math.sqrt(1 - Math.max(0, (y - 73.71) / 4.18) ** 2);
      p.box(x, y, face + s * 0.08, span, 0.31, 0.35, 0x8f918a);
    }
    // Side louvres turn the corner as well.
    p.box(x + s * 7.7, 65.55, z, 0.21, 11.06, 8.12, slate);
    for (let y = 66; y < 76.51; y += 0.78) p.box(x + s * 7.81, y, z, 0.34, 0.32, 8.09, recess);
    for (const t of [-1, 1]) p.box(x + t * 4.4, 65.48, face, 0.56, 8.39, 1.12, white);
  }
  dome(p, x, z);
}

function library(f, p) {
  const x = 19.83;
  // The box follows the recessed body behind the portico. The earlier
  // extrusion supplies the first 29 ft and the surveyed side stairs.
  p.box(x, 28.8, -62.08, 59.8, 6.63, 114.26, ivory);
  for (const z of [-119.32, -4.89])
    p.form(
      [
        [x - 30, 35.12],
        [x + 30, 35.12],
        [x, 49.73],
      ],
      z,
      ivory,
    );
  for (const s of [-1, 1]) {
    const edge = x + s * 30.62;
    rail(p, edge, 35.4, x, 50.04, -61.87, 0.88, 116.85, slate);
    p.box(edge, 34.38, -61.87, 1.09, 1.18, 116.85, white);
    for (const t of [-1, 1]) {
      const post = x + 29.42 * s;
      p.box(post, 0, t < 0 ? -114.3 : -6.7, 2.34, 34.44, 2.61, white);
    }
  }
  // Deep shadow behind the temple front and a stepped triangular cornice.
  p.box(x, 28.94, -2.7, 39.5, 6.38, 5.52, ivory);
  p.box(x, 0.1, 0.09, 37.43, 28.51, 0.35, 0xb3af9f);
  for (let i = 0; i < 4; i++) {
    const w = 41 - i * 0.5,
      y = i * 0.47;
    p.box(x, -0.79, 2.23 - i * 0.32, w, y + 1.25, 5.91 - 0.63 * i, 0xb4b2a9);
  }
  for (const offset of [-12.07, 0, 12.07]) {
    const at = x + offset;
    p.box(at, 1.88, 0.33, 7.36, 12.02, 0.42, white);
    p.box(at, 1.88, 0.57, 6.32, 9.12, 0.37, 0x4b4d46);
    for (const s of [-1, 1]) {
      p.glass(at + s * 1.46, 4.51, 0.79, 2.49, 5.67, 3, 0.93);
      p.box(at + s * 0.26, 4.42, 0.94, 0.14, 2.26, 0.18, 0xcbab67);
      p.box(at + s * 1.46, 2.54, 0.79, 2.47, 1.45, 0.18, slate);
    }
    p.glass(at, 11.23, 0.58, 6.36, 1.86, 1);
    p.box(at, 13.61, 0.66, 8.45, 0.58, 1.37, white);
    p.box(at, 17.29, 0.34, 5.09, 9.36, 0.48, ivory);
    p.glass(at, 17.79, 0.61, 4.4, 8.42, 1);
    for (const i of [-1, 0, 1]) p.box(at + i * 1.11, 17.79, 0.62, 0.1, 8.51, 0.14, white);
    for (let i = 1; i < 6; i++) p.box(at, 17.79 + i * 1.39, 0.63, 4.53, 0.11, 0.15, white);
  }
  for (const offset of [-18, -6, 6, 18]) {
    const at = x + offset;
    p.column(at, 1.71, 2.06, 2.68, 27.69, ivory);
    for (const [y, w, h] of [
      [1.81, 3.31, 0.65],
      [2.57, 2.94, 0.43],
      [28.61, 3.07, 0.66],
      [29.21, 3.75, 0.67],
    ])
      p.box(at, y, 2.06, w, h, w, white);
  }
  for (const [y, w, h, d] of [
    [29.74, 40.95, 1.06, 4.27],
    [30.81, 40.42, 3.3, 3.94],
    [34.17, 43.34, 1.22, 4.65],
  ])
    p.box(x, y, d / 2, w, h, d + 0.17, white);
  p.sign(x, 31.43, 4.09, 28.19, 1.89, "LESLEY  UNIVERSITY", null, 0x4c564d);
  p.form(
    [
      [x - 20.78, 35.3],
      [x + 20.78, 35.3],
      [x, 45.1],
    ],
    4.2,
    ivory,
  );
  for (const s of [-1, 1]) {
    rail(p, x + s * 21.45, 35.38, x, 45.82, 2, 1.15, 5.74, white);
    rail(p, x + s * 18.31, 35.61, x, 44.49, 4.37, 0.32, 0.61, recess);
  }
  p.apron([
    [-3.4, 0],
    [42.81, 0],
    [42.81, 12],
    [-3.4, 13.5],
  ]);
  // The studio is angled to Roseland. Carry its actual trapezoidal
  // footprint up to the fourth floor rather than stacking rotated boxes.
  const top = [
    [-93.9, 6.6],
    [-52.9, 1.29],
    [-46.15, 1.24],
    [-41.42, -48.18],
    [-41.45, -110.76],
    [-93.9, -110.76],
  ];
  p.form(
    top.map(([at, depth]) => [at, 54, depth]),
    0,
    gray,
    "plan",
  );
  for (let i = 0; i < top.length; i++) {
    const [a, za] = top[i],
      [b, zb] = top[(i + 1) % top.length];
    const length = Math.hypot(b - a, zb - za);
    const turn = Math.atan2(za - zb, b - a);
    p.box((a + b) / 2, 28.76, (za + zb) / 2, length + 0.05, 25.31, 0.34, clay, 0, turn);
    p.box((a + b) / 2, 53.74, (za + zb) / 2, length + 0.31, 0.69, 0.94, steel, 0, turn);
  }
  p.box(-66.73, 53.88, -59.4, 17.16, 5.8, 64.34, zinc);
  for (const at of [-81.29, -54.72]) p.box(at, 53.88, -49.64, 8.24, 9.18, 12.35, gray);
  p.apron([
    [-45.9, 1.62],
    [-41.2, -48.03],
    [-18.3, -50.56],
    [-10.6, -50.41],
    [-10.39, -4.81],
    [-0.07, -4.81],
    [-0.07, 0.12],
    [-3.4, 0.12],
    [-3.4, 13.5],
    [-46.3, 13.5],
  ]);
  belfry(p);
  return true;
}

function studio(f, p) {
  const { w, bearing, fine } = f;
  const west = bearing > 262 && bearing < 270;
  f.kind = "brick";
  f.tone = clay;
  const n = west ? 7 : Math.round(w / 6.97),
    bay = (w - 1.6) / n;
  if (west)
    p.apron([
      [0, 0],
      [w, 0],
      [w, 11.72],
      [0, 8.2],
    ]);
  p.box(w / 2, 0, 0.13, w, 1.66, 0.47, gray);
  const high = west ? 12.38 : 10.66;
  for (let i = 0; i < n; i++) {
    const x = 0.8 + (i + 0.5) * bay;
    p.glass(x, 1.49, 0.29, bay - 0.35, high, 8, 0.69);
    for (let j = 0; j < 3; j++) {
      const y = 17.83 + j * 11.82;
      if (west || i % 6 !== 4) {
        p.glass(x, y, 0.36, bay * 0.86, 9.76, 5);
        if (fine) p.box(x, y + 7.09, 0.45, bay * 0.91, 0.13, 0.18, steel);
      }
    }
    p.box(x - bay / 2, 1.48, 0.23, 0.26, high, 0.55, steel);
    if (fine || i % 2 === 0) p.box(x - bay / 2, 17.27, 0.58, 0.47, 36.43, 1.43, i % 4 ? oxide : clay);
  }
  for (const y of [15.11, 27.77, 39.59, 51.59]) {
    p.box(w / 2, y, 0.32, w, 1.48, 0.83, clay);
    p.box(w / 2, y + 1.26, 0.47, w, 0.17, 0.94, oxide);
  }
  p.box(w / 2, 53.76, 0.24, w + 0.33, 0.86, 0.79, steel);
  if (west) p.sign(w / 2, 14.38, 0.98, w - 2.49, 2.21, "COLLEGE OF ART AND DESIGN", steel, white);
  return true;
}

const zinc = 0x656867;
export function lunder(f, p) {
  const { bearing, w } = f;
  if (f.front) return library(f, p);
  if (w > 100 || (bearing > 264 && bearing < 268 && w > 40) || (bearing > 188 && w > 48)) return studio(f, p);
  if (bearing > 267 && bearing < 269 && w > 21) {
    f.kind = "metal";
    f.tone = steel;
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 5; i++) {
        const width = w / 5,
          door = !j && i >= 1 && i <= 3;
        p.glass((i + 0.5) * width, j * 9.5 + 0.35, 0.21, width - 0.19, 9.21, door ? 3 : 5, 0.91);
        p.box(i * width, j * 9.5, 0.2, 0.18, 9.5, 0.52, steel);
      }
    p.box(w / 2, 9.41, 2.17, w, 0.52, 4.62, steel);
  } else if (w > 21) {
    const n = Math.round(w / 13.6);
    for (let i = 0; i < n; i++) {
      const x = (w * (i + 0.5)) / n;
      sash(f, p, x, 6.91, 5, 18.51, white, ivory, 1);
      if (f.fine) for (let j = 1; j < 8; j++) p.box(x, 6.91 + 2.31 * j, 0.28, 4.91, 0.11, 0.18, ivory);
    }
  }
  return true;
}
