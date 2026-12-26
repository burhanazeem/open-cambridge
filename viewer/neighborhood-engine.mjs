// Cambridge Fire Department Station 4. Follow the two arches all the
// way to the ground. The two truck doors in the June photos have
// different greens. Their grids are part of the leaf, not the arch.
import { arc, arched, archTrim, roundHead, rail, disk } from "./district-stonework.mjs";
import { cornice, sash } from "./district-frontage.mjs";
import { doorway } from "./neighborhood-market.mjs";
import { onGround, planter } from "./neighborhood-joinery.mjs";
import { brackets } from "./neighborhood-bays.mjs";

const forest = 0x295049,
  sooty = 0x1e3834,
  ink = 0x242325,
  white = 0xf0e7d4;
const brick = 0x964531,
  dark = 0x6b3529,
  pale = 0xcab89f;
function overhead(f, p, x, paint) {
  const y = 6.71,
    r = 6.49;
  arched(p, x, y, 0.233, r, r, 0.27, ink);
  arched(p, x, y, 0.261, r - 0.22, r - 0.22, 0.43, paint);
  archTrim(p, x, y, 0.363, r, r, 0.34, dark);
  roundHead(p, x, y, 0.43, r + 0.34, r + 0.34, 1.77, brick, 0x8c402e, 21);
  for (const s of [-1, 1]) {
    p.box(x + s * 6.54, 0.17, 0.226, 0.29, y - 0.15, 0.398, dark);
    p.box(x + s * 7.48, 0.03, 0.326, 1.59, 0.77, 0.68, pale);
  }
  const pitch = 3.09;
  for (let j = -1.5; j < 2; j++) {
    const a = x + j * pitch;
    for (const h of [1.66, 4.09, 6.52]) {
      p.glass(a, h, 0.319, 2.67, 1.79, 1, 0.134);
      if (f.fine) p.box(a, h + 1.84, 0.397, 2.9, 0.123, 0.16, sooty);
    }
    if (Math.abs(j) < 1) p.glass(a, 8.98, 0.318, 2.69, 2.18, 1, 0.134);
    else {
      const s = Math.sign(j);
      p.form(
        [
          [x + s * 3.38, 9],
          [x + s * 5.41, 9],
          [x + s * 3.38, 11.36],
        ],
        0.313,
        0x3a4649,
      );
    }
    if (f.fine)
      for (const a0 of [1.23, 3.83, 6.13]) {
        p.box(a - 1.53, a0, 0.341, 0.138, 0.49, 0.144, 0x899592);
      }
  }
  if (f.fine) for (let i = -8; i <= 8; i++) p.box(x + 0.707 * i, 0.46, 0.328, 0.659, 0.816, 0.107, sooty);
  p.box(x, 0.42, 0.304, 12.42, 0.22, 0.21, ink);
}

function archedWindow(f, p, x, y, w, high) {
  const r = w / 2,
    spring = y + high - r;
  arched(p, x, spring, 0.138, r, r, y, 0x3b444a);
  archTrim(p, x, spring, 0.28, r, r, 0.38, dark);
  if (f.fine) roundHead(p, x, spring, 0.31, r + 0.38, r + 0.38, 0.49, brick, dark, 11);
  const span = spring - y;
  p.glass(x, y + 0.09, 0.18, w - 0.14, span - 0.15, 0, 0.439);
  p.box(x, y - 0.353, 0.218, w + 0.84, 0.41, 0.714, pale);
  for (const s of [-1, 1]) p.box(x + s * r, y, 0.18, 0.199, span, 0.23, forest);
  if (f.fine) {
    for (const h of [spring, y + span * 0.628]) p.box(x, h - 0.07, 0.23, w, 0.185, 0.258, sooty);
    p.box(x, y + 0.15, 0.215, 0.141, high - 0.19, 0.232, forest);
    for (const s of [-1, 1])
      rail(p, x, spring, x + s * r * 0.7, spring + r * 0.71, 0.256, 0.121, 0.141, forest);
  }
}
function hose(f, p) {
  const { w, h, base } = f,
    x = w / 2;
  if (w > 8) {
    archedWindow(f, p, x, 43.41 - base, 5.27, 10.18);
    p.box(x, 42.65 - base, 0.29, w, 0.54, 0.631, pale);
    p.box(x, 50.72 - base, 0.147, w, 0.339, 0.486, dark);
  }
  cornice(f, p, 0x5c4c44, 1.02);
  if (w > 6) brackets(f, p, x, h - 0.6, w, 4, dark, 1.18);
}
function courses(f, p, w, offset = 0) {
  if (!f.fine) return;
  for (let i = 0; i < 8; i++) p.box(offset + w / 2, 2.05 + i * 1.64, 0.179, w, 0.096, 0.29, dark);
}
function rotunda(f, p) {
  const { w, h } = f,
    x = w / 2;
  courses(f, p, w);
  const span = Math.min(3.49, w - 0.81);
  p.box(x, 3.51, 0.274, span + 0.26, 7.37, 0.219, ink);
  p.glass(x, 3.62, 0.408, span, 7.14, 1);
  p.box(x, 3.34, 0.316, span + 0.49, 0.47, 0.921, pale);
  for (const u of [x - span / 2, x, x + span / 2]) p.box(u, 3.44, 0.475, 0.13, 7.33, 0.198, forest);
  for (const y of [7.33, 10.59]) p.box(x, y, 0.495, span, 0.16, 0.253, forest);
  p.box(x, 11.29, 0.39, w, 0.93, 0.271, 0x873b2a);
  p.box(x, h - 0.49, 0.29, w + 0.36, 0.49, 0.87, white);
  p.box(x, h + 1.69, 0.241, w + 0.38, 0.28, 0.681, white);
  const n = Math.ceil(w / 0.756);
  for (let k = 0; k < n; k++) {
    const a = (w * k) / n;
    p.column(a, h - 0.12, 0.19, 0.18, 1.91, white);
    if (f.fine) p.column(a, h + 0.33, 0.19, 0.326, 0.559, white);
  }
}

function apparatus(f, p) {
  const { w } = f;
  overhead(f, p, 21.74, forest);
  overhead(f, p, 40.35, sooty);
  for (const [lo, hi] of [
    [0.01, 14.91],
    [28.58, 33.51],
    [47.19, w - 0.04],
  ])
    courses(f, p, hi - lo, lo);
  onGround(f, p, 3.64, 0.33, (q) => doorway(f, q, 0, 4.21, 10.12, sooty, pale, 1));
  p.box(3.64, 10.32, 0.519, 5.29, 0.85, 0.381, brick);
  p.box(10.19, 3.85, 0.278, 3.89, 6.26, 0.253, ink);
  p.glass(10.19, 4.01, 0.421, 3.62, 5.94, 0, 0.144);
  p.box(10.19, 3.68, 0.332, 4.63, 0.42, 0.761, pale);
  p.box(10.19, 7.78, 0.469, 3.68, 0.217, 0.257, forest);
  p.box(10.19, 4.02, 0.492, 0.162, 5.92, 0.19, forest);
  p.box(7.18, 4.05, 0.376, 1.29, 0.942, 0.229, 0xcf9a45);
  if (f.fine) {
    p.sign(7.18, 4.13, 0.524, 1.13, 0.691, "4", null, 0x332e28);
    p.box(7.18, 8.14, 0.763, 0.156, 1.8, 1.37, ink);
    p.column(7.18, 7.19, 1.51, 0.704, 1.04, 0x493e2e);
    p.column(7.18, 8.18, 1.51, 0.989, 0.417, ink);
    for (const a of [11.78, 30.99, 48.48])
      onGround(f, p, a, 1.631, (q) => planter(q, 0, 0, 0, 2.17, 0xa06047, 0xd1574c));
  }
  const a = 31.08,
    y = 20.63;
  for (const [w, h, z, color] of [
    [2.1, 2.69, 0.246, pale],
    [1.95, 2.56, 0.281, 0x3c414b],
  ]) {
    p.form(arc(a, y, w, h, 27, 0, Math.PI * 2).slice(1), z, color);
  }
  for (let i = 0; i < 4; i++) {
    const t = (i * Math.PI) / 4,
      dx = 1.97 * Math.cos(t),
      dy = 2.56 * Math.sin(t);
    rail(p, a - dx, y - dy, a + dx, y + dy, 0.347, 0.092, 0.147, white);
  }
  disk(p, a, y, 0.44, 0.32, white);
  for (const x of [3.08, 9.44, 18.82, 25.17, 37.16, 43.58]) archedWindow(f, p, x, 19.41, 3.79, 6.91);
  p.apron(
    [
      [0.23, 0],
      [w, 0],
      [w, 7.81],
      [0.23, 21.29],
    ],
    0xe3ded3,
  );
}

export function engine(f, p) {
  if (f.row !== 12333) return false;
  const { w, h, bearing, base } = f;
  if (h + base > 56) {
    hose(f, p);
    return true;
  }
  if (h > 17 && h < 19 && !base) {
    rotunda(f, p);
    return true;
  }
  if (base && bearing > 218 && bearing < 229 && w > 12) {
    for (const u of [0.236, 0.763]) archedWindow(f, p, u * w, 19.41 - base, 3.79, 6.91);
  } else if (base) return true;
  if (h > 27 || base) {
    cornice(f, p, white, 1.33);
    brackets(f, p, w / 2, h - 0.76, w, Math.ceil(w / 1.379), pale);
    if (!base) {
      p.box(w / 2, 15.46, 0.244, w, 0.49, 0.739, pale);
      if (f.front) apparatus(f, p);
      else if (w > 10) {
        const n = Math.max(1, Math.round(w / 10.88));
        for (let j = 0; j < n; j++) {
          const x = (w * (j + 0.5)) / n;
          sash(f, p, x, 4.16, 3.63, 6.57, forest, brick, 1);
          archedWindow(f, p, x, 19.41, 3.79, 6.91);
        }
      }
    }
  } else if (w > 12) {
    const n = Math.max(1, Math.round(w / 10.62));
    for (let j = 0; j < n; j++) sash(f, p, (w * (j + 0.5)) / n, 5.24, 3.71, 5.71, forest, pale, 1);
  }
  return true;
}
