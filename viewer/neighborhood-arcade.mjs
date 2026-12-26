import { cornice } from "./district-frontage.mjs";
import { doubleHung, watertable, chalk, bone, coal, iron } from "./neighborhood-porch.mjs";
import { doorway } from "./neighborhood-market.mjs";
import { millWindow } from "./neighborhood-workshop.mjs";
import { brackets } from "./neighborhood-bays.mjs";

function twins(f, p) {
  const { w, h, bearing: b } = f;
  if (f.Y < -2676 || (b > 62 && b < 350)) return false;
  const bay = w < 8,
    n = bay ? 1 : Math.max(1, Math.round(w / 8.04));
  cornice(f, p, chalk, 1.24);
  brackets(f, p, w * 0.5, h - 1.46, w - 1.13, n * 3, bone);
  for (let j = 0; j < n; j++)
    for (const y of [15.14, 26.66])
      doubleHung(f, p, (w * (j + 0.5)) / n, y, Math.min(w - 0.93, 3.42), 6.86, chalk, chalk);
  const a = f.X + f.u * w * 0.5;
  const tone = a > 1989 ? 0xcdb79d : 0x8b776d;
  p.box(w / 2, 0.11, 0.052, w, 11.88, 0.123, tone);
  p.box(w / 2, 11.83, 0.416, w, 0.892, 0.998, 0x865b3b);
  p.box(w / 2, 12.64, 0.389, w + 0.1, 0.185, 1.25, coal);
  p.box(w / 2, 12.82, 0.158, w, 0.159, 0.636, chalk);
  if (!bay || w > 5.88) {
    const entry = f.front || (w > 5.88 && w < 8 && a > 1997);
    if (entry) doorway(f, p, f.front ? 12.4 : w / 2, 5.32, 9.22, a > 1997 ? chalk : iron, bone, 3);
    if (f.front) {
      millWindow(f, p, 4.64, 2.01, 7.81, 7.38, 2, iron, bone, 3);
      millWindow(f, p, 24.22, 2.01, 14.91, 7.38, 4, iron, bone, 3);
    } else if (!entry) millWindow(f, p, w / 2, 2.03, w - 1.92, 7.41, 3, a > 1997 ? bone : iron, bone, 3);
    for (const x of [0.28, w - 0.28]) p.box(x, 0.17, 0.376, 0.497, 11.58, 0.818, tone);
  }
  p.apron(
    [
      [0, 0.05],
      [w, 0.05],
      [w, 2.98],
      [0, 2.98],
    ],
    0xbfa18d,
  );
  return true;
}

function carriage(f, p) {
  const { w, h, bearing: b } = f;
  if (b < 23 || b > 31) return false;
  const tall = h > 17,
    x = tall ? w * 0.301 : w * 0.349,
    red = 0x932e2a;
  const sx = tall ? w * 0.8 : w * 0.819;
  cornice(f, p, chalk, 0.962);
  watertable(f, p, 0.766, chalk, 0x625954);
  for (const s of [-1, 1]) {
    const a = x + s * 2.36;
    p.box(a, 0.21, 0.218, 4.67, 8.16, 0.497, red);
    p.box(a, 0.44, 0.493, 4.12, 3.57, 0.221, 0x842823);
    p.box(a, 0.62, 0.601, 3.83, 3.17, 0.105, red);
    for (const u of [-1, 1]) {
      p.glass(a + u, 4.53, 0.49, 1.77, 3.04, 4);
      for (const y of [5.48, 6.54]) p.box(a + u, y, 0.555, 1.87, 0.098, 0.16, red);
    }
    if (tall) {
      p.box(x + s * 1.067, 10.62, 0.167, 2.16, 5.18, 0.34, red);
      for (const y of [11.23, 14.64]) p.box(x + s * 1.71, y, 0.374, 0.73, 0.221, 0.179, iron);
    }
    p.box(x + s * 4.98, 0.01, 0.366, 0.52, 8.87, 0.72, chalk);
  }
  p.box(x, 8.42, 0.336, 10.81, 0.54, 0.761, chalk);
  if (tall) {
    p.box(x, 10.31, 0.024, 4.94, 5.92, 0.196, chalk);
    doubleHung(f, p, sx, 10.75, 2.87, 5.43, chalk, bone);
    p.sign(1.02, 4.49, 0.244, 1.57, 0.762, "328", null, chalk);
  }
  doubleHung(f, p, sx, 2.57, 2.87, 5.02, chalk, bone);
  return true;
}

export function arcade(f, p) {
  if (f.row === 5928) return twins(f, p);
  if (f.row === 437) return carriage(f, p);
  return false;
}
