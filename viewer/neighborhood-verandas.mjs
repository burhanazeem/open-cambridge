// Inside the square. Depth on Russell ranges from deep stacked balconies
// to a glassed-in wooden porch and a stair straight off the sidewalk.
import { cornice } from "./district-frontage.mjs";
import { doubleHung, portico, watertable, chalk, bone, coal } from "./neighborhood-porch.mjs";
import { doorway } from "./neighborhood-market.mjs";

const bronze = 0x493e34,
  concrete = 0xaaa08a,
  moss = 0x758570;
function copper(f, p) {
  const { w, h, front, bearing } = f,
    x = w / 2;
  if (w < 5.8) return true;
  const end = Math.abs(bearing - 228) < 2 && w > 40;
  const roof = h > 41;
  const terrace = front || (w > 19 && w < 26 && Math.abs(bearing - 138) < 1);
  if (end) {
    for (const y of [6.06, 16.93, 27.81]) {
      for (const a of [7.51, w - 7.51]) {
        p.glass(a, y, 0.144, 2.74, 6.69, 0);
        p.box(a, y - 0.267, 0.22, 3.34, 0.313, 0.531, concrete);
      }
    }
    for (const edge of [0.42, w - 3.26]) {
      for (let j = 0; j < 19; j++)
        p.box(
          edge + 1.47,
          1 + j * 1.86,
          0.102,
          2.58 + (j % 2) * 0.49,
          0.986,
          0.34,
          j % 2 ? 0x894c38 : 0x904330,
        );
    }
    p.box(x, 12.3, 0.121, w, 0.499, 0.4, concrete);
  } else if (terrace) {
    p.box(x, 0.067, 0.076, w, 35.3, 0.168, 0x513b32);
    for (let k = 0; k < 3; k++) {
      const y = 1.02 + k * 11.06;
      p.box(x, y, 1.23, w, 0.74, 2.97, concrete);
      p.box(x, 4.61 + k * 11.06, 2.46, w, 0.18, 0.215, bronze);
      const n = Math.floor(w / (f.fine ? 0.481 : 2.24));
      if (!front || k > 0)
        for (let i = 0; i < n; i++) p.box(((i + 0.5) * w) / n, y + 0.61, 2.41, 0.097, 3.07, 0.112, bronze);
      for (const a of [x * 0.43, x * 1.56]) p.glass(a, y + 1.12, 0.223, 5.88, 7.82, 0);
      if (!k && front) doorway(f, p, x, 6.31, 9.47, bronze, bone, 1);
      for (const s of [-1, 1]) {
        const a = x + s * (w / 2 - 1.27);
        p.box(a, y - 0.84, 0.996, 2.42, 11.1, 3.66, 0x994d35);
        p.box(a, y, 1.14, 2.63, 0.73, 3.8, concrete);
      }
    }
    p.box(x, 34.63, 1.14, w, 1.21, 3.66, moss);
    if (front)
      p.apron(
        [
          [x - 4, 0],
          [x + 4, 0],
          [x + 4, 11.39],
          [x - 4, 11.39],
        ],
        0xbeb6a6,
      );
  } else {
    const n = Math.max(1, Math.round(w / 11));
    for (let j = 0; j < n; j++)
      for (const y of [5.46, 16.92, 27.86]) {
        doubleHung(f, p, (w * (j + 0.5)) / n, y, Math.min(3.21, w / n - 1.46), 6.34, 0x704331, bronze);
      }
  }
  if (roof) {
    p.box(x, 35.82, 0.037, w, h - 36, 0.135, 0x79a597);
    p.glass(x, 37.5, 0.169, w - 0.99, 6.78, 0);
    p.box(x, 37.28, 0.186, 0.198, 7.01, 0.31, moss);
  }
  cornice(f, p, 0x728c7c, 1.176);
  return true;
}

function green(f, p) {
  if (f.base > 14 && f.w > 6 && f.h > 3.27) {
    for (const a of [0.31, 0.69]) doubleHung(f, p, a * f.w, 0.298, 2.23, f.h - 0.924, chalk, chalk);
    return true;
  }
  if (!f.front) return false;
  const { w } = f,
    n = 8;
  watertable(f, p, 1.57, 0xccc7b9);
  for (let k = 0; k < n; k++) {
    const a = ((k + 0.5) * w) / n;
    doubleHung(f, p, a, 13.41, 2.24, 6.06, chalk, chalk);
    if (k < 2) continue;
    doubleHung(f, p, a, 4.11, 2.24, 5.12, chalk, chalk);
  }
  for (const a of [0.23, 5.61, 11.32, w - 0.27]) p.box(a, 0.37, 0.227, 0.414, 19.74, 0.668, chalk);
  p.box(w / 2, 10.47, 0.336, w, 0.475, 0.791, chalk);
  portico(f, p, 2.92, {
    height: 2.07,
    depth: 1.27,
    top: 8.38,
    width: 5.24,
    run: 3.08,
    door: 0x645245,
    walk: 10.09,
  });
  cornice(f, p, chalk);
  return true;
}

export function verandas(f, p) {
  switch (f.row) {
    case 12558:
      return copper(f, p);
    case 12523:
      return green(f, p);
    case 12543: {
      if (!f.front) return false;
      const x = f.w / 2;
      watertable(f, p, 2.12, bone);
      portico(f, p, x, {
        height: 2.71,
        depth: 4.05,
        width: 8.12,
        run: 3.39,
        top: 8.36,
        trim: chalk,
        cap: 0x776753,
        door: 0xd7cbbb,
        walk: 12.22,
      });
      for (const a of [6.3, f.w - 6.3]) doubleHung(f, p, a, 4.42, 3.54, 5.64, chalk, coal);
      for (const a of [6.3, x, f.w - 6.3]) doubleHung(f, p, a, 13.56, 3.21, 5.61, chalk, bone);
      cornice(f, p, chalk);
      return true;
    }
    default:
      return false;
  }
}
