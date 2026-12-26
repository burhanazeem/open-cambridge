// Postwar housing at 12 Inman and the deep court on Essex Street.
import { cornice, sash } from "./district-frontage.mjs";
import { doorway } from "./neighborhood-market.mjs";
import { onGround } from "./neighborhood-joinery.mjs";
import { millWindow } from "./neighborhood-workshop.mjs";

const metal = 0x444442,
  stone = 0xc9c2b4,
  white = 0xe3ded1,
  dark = 0x302e2a;

function terrace(f, p, x, y, w, h) {
  const d = 3.84;
  p.box(x, y, 0.076, w, h, 0.169, 0x564f47);
  for (const side of [-1, 1]) {
    const a = x + side * w * 0.234;
    p.glass(a, y + 0.56, 0.236, w * 0.434, h - 1.29, 0);
    p.box(a, y + 0.52, 0.271, 0.157, h - 1.17, 0.28, metal);
    if (f.fine) p.box(a, y + 5.45, 0.219, w * 0.461, 0.154, 0.286, metal);
  }
  p.box(x, y, d / 2, w + 0.21, 0.62, d + 0.28, stone);
  p.box(x, y + 3.371, d - 0.16, w, 0.19, 0.24, dark);
  p.box(x, y + 0.77, d - 0.16, w, 0.093, 0.24, dark);
  const n = Math.round(w / (f.fine ? 0.57 : 2.66));
  for (let j = 0; j <= n; j++)
    p.box(x + w * (j / n - 0.5), y + 0.54, d - 0.16, j % 5 ? 0.063 : 0.144, 2.85, 0.12, dark);
  for (const sign of [-1, 1]) p.box(x + (sign * w) / 2, y, d / 2, 0.314, h, d, stone);
}

function inman(f, p) {
  const { w, h } = f,
    x = w / 2;
  if (!f.front) {
    if (h < 50) return false;
    cornice(f, p, white);
    if (w > 43) {
      for (let floor = 0; floor < 7; floor++)
        for (const a of [0.144, 0.856]) {
          sash(f, p, w * a, 13.93 + floor * 8.45, 6.2, 4.02, white, white, 0, 2);
        }
      p.box(x, 9.83, 0.274, w, 0.86, 0.81, stone);
      p.box(x, 0.056, 0.044, w, 9.91, 0.167, 0x675f5a);
    }
    return true;
  }
  const y0 = 10.97,
    pitch = (h - y0 - 1.44) / 7;
  p.box(x, 0.128, 0.043, w, y0 - 0.27, 0.126, 0x3d3734);
  p.box(x, y0 - 0.982, 1.906, w + 0.35, 0.975, 4.29, stone);
  cornice(f, p, white, 1.12);
  for (const a of [2.11, 18.19, 52.74, 68.57, 84.49]) {
    p.box(a, 0.02, 2.73, 1.23, 10.19, 1.59, 0x92877a);
    p.box(a, 9.38, 2.63, 1.65, 0.733, 2.07, stone);
  }
  for (const a of [10.12, 26.68, 45.24, 60.57, 76.61]) {
    if (a === 45.24) {
      onGround(f, p, a, 0, (q) => doorway(f, q, 0, 7.12, 8.47, metal, white));
      continue;
    }
    p.glass(a, 1.75, 0.167, 11.3, 7.61, 1);
    for (const s of [-1, 1]) p.box(a + s * 1.95, 1.69, 0.208, 0.204, 7.73, 0.178, dark);
  }
  for (let j = 0; j < 7; j++) {
    const y = y0 + j * pitch;
    for (const a of [10.12, 60.57, 76.61]) terrace(f, p, a, y, 15.98, pitch);
    for (const a of [22.74, 48.23]) {
      const width = 7.42;
      p.glass(a, y + 2.29, 0.15, width, 4.01, 0);
      p.box(a, y + 2.18, 0.147, width + 0.3, 0.197, 0.369, white);
      p.box(a, y + 6.19, 0.164, width + 0.29, 0.193, 0.319, white);
      for (const k of [-1, 0, 1]) p.box(a + (k * width) / 2, y + 2.21, 0.198, 0.161, 4.15, 0.164, white);
    }
  }
  for (const a of [10.12, 68.57]) p.box(a, h - 1.86, 1.91, a < 30 ? 16.19 : 32.36, 1.48, 4.14, white);
  p.apron(
    [
      [0, 0],
      [w, 0],
      [w, 3.74],
      [49.19, 3.74],
      [49.19, 8.31],
      [41.2, 8.31],
      [41.2, 3.74],
      [0, 3.74],
    ],
    0xcac3b7,
  );
  return true;
}

function essex(f, p) {
  const { w, h, bearing } = f,
    x = w / 2;
  const street = bearing > 114 && bearing < 124;
  if (!street || w < 9.8 || h < 71) return false;
  const light = h > 76;
  const shade = f.front || f.X < 2911 ? 0xa59d8e : 0x81878a;
  f.tone = light ? 0xe6ddc4 : shade;
  if (!light) f.kind = "metal";
  cornice(f, p, light ? 0xd0c3a4 : 0x5e6264);
  const pitch = 8.72;
  for (let j = 0; j < 7; j++) {
    const a = 12.82 + pitch * j;
    const width = f.front ? 12.61 : light ? w - 0.45 : Math.min(w * 0.72, 7);
    const n = f.front ? 4 : light ? 2 : 2;
    millWindow(f, p, x, a, width, 5.1, n, 0x505353, light ? 0xb6ad92 : 0x656866, 0);
    if (!light && j < 6) p.box(x, a + 5.23, 0.454, width + 0.41, 0.42, 1.061, 0xc5aa72);
    if (light && f.fine) p.box(x, a - 0.284, 0.19, w, 0.212, 0.58, 0xb5a589);
  }
  if (f.front) {
    p.box(x, 0.08, 0.027, w, 10.73, 0.167, 0x605d56);
    onGround(f, p, x, 0.03, (q) => doorway(f, q, 0, 7.66, 8.59, dark, stone));
    for (const side of [-1, 1]) p.glass(x + side * 7.44, 1.36, 0.146, 5.94, 7.36, 1);
    p.box(x, 10.04, 9.53, 35.99, 1.15, 19.26, 0xdfdbc9);
    p.box(x, 9.31, 9.33, 35, 0.81, 18.88, 0x786c5c);
    p.box(x, 9.13, 18.92, 35.58, 0.286, 0.44, dark);
    for (const a of [x - 15.92, x + 15.92])
      onGround(f, p, a, 17.42, (q) => q.column(0, -0.43, 0, 0.639, 10.69, 0x9c988a));
    // City wall 6108 retains the planted bed at the curb. Keep it
    // continuous. The paved approach turns behind it to the north.
    p.apron(
      [
        [0, 0],
        [w + 8.11, 0],
        [w + 8.11, 3.41],
        [41.24, 3.41],
        [41.24, 27.96],
        [30.14, 27.96],
        [26.98, 21.35],
        [-10.13, 21.35],
        [-10.13, 7.19],
        [0, 7.19],
      ],
      0xd2ccbc,
    );
  } else if (f.X > 2953) sash(f, p, x, 3, 7.91, 5.86, metal, metal, 0, 2);
  return true;
}

function clinic(f, p) {
  const { w, h, bearing } = f,
    x = w / 2;
  if (f.base || h < 15) return false;
  f.tone = 0xe8e7e4;
  cornice(f, p, white, 0.64);
  if (w < 5 || (bearing > 179 && bearing < 247)) return true;
  const court = bearing < 33 && w > 31;
  const front = f.front;
  const blue = 0x266881,
    frame = 0xb7b9b5;
  const n = Math.max(1, Math.round(w / 5.66)),
    pitch = (w - 1.01) / n;
  for (let j = 0; j < n; j++) {
    const a = 0.5 + (j + 0.5) * pitch;
    if (front && j === n - 1) {
      onGround(f, p, a, 0, (q) => doorway(f, q, 0, 4.26, 8.92, frame, metal, 1, 0.41));
      continue;
    }
    p.glass(a, 1.86, 0.17, pitch - 0.239, 8.37, 1, 0.41);
    p.box(a, 5.14, 0.193, pitch, 0.692, 0.138, white);
    p.box(a, 8.12, 0.189, pitch, 0.281, 0.112, 0x90b946);
    p.box(a - pitch * 0.5, 1.731, 0.187, 0.211, 8.59, 0.391, frame);
    if (f.fine && (court || front)) p.box(a, 1.66, 0.194, pitch, 0.164, 0.349, blue);
  }
  if (front) {
    p.box(x, 12.54, 0.256, 20.45, 2.26, 0.53, white);
    p.sign(x, 12.76, 0.574, 19.61, 1.88, "URGENT CARE", null, blue);
    p.apron(
      [
        [0, 0],
        [w, 0.01],
        [w, 4.44],
        [0, 4.44],
      ],
      0xd4d2c3,
    );
  }
  if (court) {
    p.box(w - 7.96, 10.24, 3.69, 15.42, 0.61, 7.47, 0x746455);
    p.column(w - 13.92, 0, 6.72, 0.528, 10.26, 0x84766a);
  }
  return true;
}

export function halls(f, p) {
  switch (f.row) {
    case 15846:
      return inman(f, p);
    case 14728:
      return essex(f, p);
    case 16901:
      return clinic(f, p);
    default:
      return false;
  }
}
