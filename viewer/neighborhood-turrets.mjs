// 40 Inman. The Harvard elevation has one cylindrical bay at each end.
// The short flat pieces of the old mesh need a continuous course and
// a shared window rhythm. Coordinates are feet on the entrance axis.
import { archTrim, roundHead, arched } from "./district-stonework.mjs";
import { doorway } from "./neighborhood-market.mjs";
import { pivot } from "./neighborhood-joinery.mjs";
import { brackets } from "./neighborhood-bays.mjs";
import { doubleHung } from "./neighborhood-porch.mjs";

const limestone = 0xdbcaaa,
  slate = 0x5a594b,
  stone = 0xb8ab93,
  ink = 0x2b2a26;
const towers = [
  [
    [-14.9, -13.9],
    [-16.5, -12.1],
    [-17.6, -9.4],
    [-17.9, -5.6],
    [-17.4, -3.1],
    [-15.8, 0],
    [-13.7, 2],
    [-10.5, 3.6],
    [-6.9, 3.7],
    [-4.1, 3.1],
    [-2, 1.9],
    [0, 0],
  ],
  [
    [30.2, 0],
    [32.3, 1.7],
    [35.2, 2.9],
    [38.6, 3.3],
    [41.1, 2.3],
    [43.1, 1.4],
    [45.6, -0.4],
    [46.8, -2.6],
    [48.1, -6.1],
    [48.1, -9.7],
    [47.2, -12.1],
    [46, -14.3],
    [44.2, -15.7],
  ],
];
function bands(f, p, w, h) {
  const x = w / 2;
  p.box(x, 2.61, 0.162, w + 0.08, 0.369, 0.46, limestone);
  p.box(x, 13.82, 0.192, w + 0.112, 0.569, 0.56, stone);
  p.box(x, 35.91, 0.147, w + 0.087, 0.376, 0.51, limestone);
  p.box(x, h - 2.78, 0.112, w + 0.091, 2.92, 0.52, slate);
  p.box(x, h - 0.47, 0.431, w + 0.19, 0.576, 1.42, 0x706d5a);
  if (f.fine) brackets(f, p, x, h - 1.09, w, Math.ceil(w / 1.277), 0x736f5c);
}
function light(f, p, x, y, width) {
  doubleHung(f, p, x, y, width, 6.28, stone, ink);
  p.box(x, y + 6.59, 0.227, width + 1.02, 0.646, 0.511, limestone);
  if (f.fine)
    p.form(
      [
        [x - 0.364, y + 6.46],
        [x + 0.364, y + 6.46],
        [x + 0.581, y + 7.76],
        [x - 0.581, y + 7.76],
      ],
      0.519,
      limestone,
    );
}

function portal(f, p) {
  const x = f.w / 2;
  p.box(x, 0.22, 0.112, 12.61, 13.66, 0.39, stone);
  arched(p, x, 8.44, 0.653, 3.85, 3.81, 0.24, ink);
  doorway(f, pivot(p, x, 0.663, 0), 0, 6.81, 8.42, 0x473329, 0xba9866);
  archTrim(p, x, 8.44, 0.871, 3.87, 3.87, 0.387, limestone);
  roundHead(p, x, 8.44, 1.02, 4.31, 4.31, 1.43, limestone, stone, 15);
  for (const side of [-1, 1]) {
    const a = x + 5.12 * side;
    p.box(a, 0.02, 0.851, 1.681, 8.63, 1.27, limestone);
    p.box(a, 0.04, 0.939, 1.961, 1.42, 1.71, stone);
    p.box(a, 8.02, 1.06, 2.1, 0.72, 1.74, stone);
  }
  p.box(x, 13.66, 0.821, 13.63, 0.67, 1.74, limestone);
  p.apron(
    [
      [x - 5.74, 0],
      [x + 5.74, 0],
      [x + 5.74, 4.43],
      [x - 5.74, 4.43],
    ],
    0xc6bcb0,
  );
  for (const [index, points] of towers.entries()) {
    for (let j = 1; j < points.length; j++) {
      const [a, b] = points[j - 1],
        [c, d] = points[j],
        w = Math.hypot(c - a, d - b);
      const q = pivot(p, (a + c) / 2, (b + d) / 2, -Math.atan2(d - b, c - a));
      bands(f, pivot(q, -w / 2, 0, 0), w, f.h);
      if (j % 3 === (index ? 0 : 2) && j < points.length - 1) {
        for (const y of [4.56, 16.12, 27.43, 38.17]) light(f, pivot(q, 0, 0.217, 0), 0, y, 3.12);
      }
    }
  }
}

export function turrets(f, p) {
  if (f.row !== 15050) return false;
  const { w, h } = f;
  if (w < 5.28) return true;
  if (f.front) portal(f, p);
  bands(f, p, w, h);
  const n = f.front ? 5 : w < 15.9 ? 2 : Math.max(1, Math.round(w / 7.91));
  const span = f.front ? 5.66 : w / n;
  for (let i = 0; i < n; i++) {
    const a = w * 0.5 + span * (i + 0.5 - n / 2);
    for (const y of [4.56, 16.12, 27.43, 38.17]) {
      if (f.front && y < 6 && Math.abs(a - w / 2) < 7) continue;
      light(f, p, a, y, Math.min(span - 1.4, 3.32));
    }
  }
  return true;
}
