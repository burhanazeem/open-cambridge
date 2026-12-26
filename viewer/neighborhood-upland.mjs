// The short approach from the Porter Square Hotel to the deep verandas
// on Upland. Use the bay facets already modeled by the City.
import { cornice } from "./district-frontage.mjs";
import { arched, archTrim, roundHead, rail } from "./district-stonework.mjs";
import {
  doubleHung,
  portico,
  panelDoor,
  stoop,
  watertable,
  chalk,
  bone,
  coal,
  brick,
} from "./neighborhood-porch.mjs";
import { brackets, oriel } from "./neighborhood-bays.mjs";

const brown = 0x51372c,
  stone = 0xb2a997,
  navy = 0x333a42,
  olive = 0x8d866c;
function brow(f, p, x, y, w, depth, paint) {
  for (const s of [-1, 1]) rail(p, x, y, x + (s * w) / 2, y - depth, 0.289, 0.447, 0.98, paint);
}

function apartments(f, p) {
  const { w, h, row, front } = f,
    red = row === 16824;
  if (!front) {
    if (w < 9) return true;
    return false;
  }
  watertable(f, p, red ? 1.49 : 3.31, red ? brick : stone, red ? brick : 0x948a7a);
  cornice(f, p, red ? 0x894734 : navy, 1.58);
  brackets(f, p, w / 2, h - 1.21, w - 0.59, 18, red ? 0x874533 : navy);
  for (const edge of [0.939, w - 0.939]) {
    p.box(edge, 1.62, 0.118, 1.16, h - 3.05, 0.449, red ? 0x914832 : 0x9f6745);
    if (f.fine)
      for (let k = 1; k < h / 1.46 - 1; k++)
        p.box(edge, k * 1.46, 0.28, 1.81, 0.87, 0.37, red ? 0xa6593f : 0xb4835b);
  }
  const stories = red ? 3 : 4;
  for (let k = 0; k < stories; k++) {
    const y = (red ? 3.46 : 5.04) + k * (red ? 10.34 : 10.13);
    for (const t of [0.103, 0.23, 0.431, 0.568, 0.77, 0.897]) {
      if (!k && t > 0.27 && t < 0.71) continue;
      const x = t * w;
      doubleHung(f, p, x, y, red ? 3.34 : 3.85, 6.22, red ? 0x903d2d : 0x483c38, red ? bone : navy);
      p.box(x, y - 0.296, 0.19, 4.07, 0.29, 0.551, red ? stone : 0x805233);
    }
    if (k) p.box(w / 2, y - 1.84, 0.117, w, 0.338, 0.418, red ? 0x813723 : 0x885e47);
  }
  const x = w / 2;
  if (red) {
    arched(p, x, 7.07, 0.214, 4.44, 4.44, 0.28, coal);
    archTrim(p, x, 7.07, 0.365, 4.44, 4.44, 0.61, 0xb3684e);
    roundHead(p, x, 7.07, 0.274, 5.08, 5.08, 1.38, 0x92432b, 0x9f4934, 21);
    for (const s of [-1, 1]) {
      p.box(x + s * 5.29, 0.21, 0.321, 1.73, 6.91, 0.796, 0x9c4934);
      p.box(x + s * 2.02, 0.67, 0.28, 3.93, 7.98, 0.24, 0x43332f);
      p.glass(x + s * 2.02, 3.21, 0.414, 3.33, 4.84, 0);
    }
    p.box(x, 0.05, 0.98, 9.39, 0.83, 2.17, stone);
    p.apron(
      [
        [x - 5, 0],
        [x + 5, 0],
        [x + 5, 6.95],
        [x - 5, 6.95],
      ],
      0xb3aca0,
    );
  } else {
    portico(f, p, x, {
      height: 1.62,
      width: 10.77,
      depth: 2.28,
      run: 2.94,
      top: 9.44,
      walk: 6.14,
      trim: bone,
      door: brown,
      columns: false,
      railing: true,
    });
    for (const s of [-1, 1]) p.box(x + s * 4.13, 1.51, 0.44, 2.87, 9.45, 1.09, 0xb5a087);
    p.box(x, 10.68, 0.65, 11.44, 1.18, 1.44, 0xc5ac8b);
  }
  return true;
}

function redHouse(f, p) {
  if (!f.front) return false;
  const { w, h } = f;
  const trim = 0xe9dbcb;
  watertable(f, p, 2.21, trim, brick);
  cornice(f, p, trim);
  brow(f, p, 16.48, 37.92, w + 0.85, 12.69, trim);
  doubleHung(f, p, 16.55, 27, 5.04, 4.78, trim, navy);
  p.box(16.55, 32.04, 0.37, 9.6, 0.48, 1.14, trim);
  for (const a of [12.59, 20.51]) p.box(a, 26.24, 0.159, 1.02, 5.83, 0.526, trim);
  const x = 9.56;
  for (let j = 0; j < 4; j++) doubleHung(f, p, x + (j - 1.5) * 3.24, 15.36, 2.73, 6.52, chalk, brown);
  for (const a of [5.74, 12.88]) doubleHung(f, p, a, 4.98, 3.17, 6.53, chalk, brown);
  portico(f, p, x, {
    height: 1.29,
    depth: 1.34,
    top: 9.47,
    width: 5.61,
    door: 0x7c3931,
    run: 2.39,
    trim: chalk,
    walk: 9.66,
    columns: false,
  });
  p.box(x, 11.54, 0.531, 6.41, 0.746, 1.19, trim);
  oriel(f, p, 24.69, 2.11, 14.47, 4.19, h - 2.17, 2, 0x9a4438, trim, 0x8b3932, 1);
  return true;
}

function bay(f, p) {
  const { w, h, base, front, bearing } = f,
    x = w / 2;
  const north = f.row === 11908;
  const street = north ? bearing > 114 && bearing < 221 : bearing < 54 || bearing > 298;
  if (!street || w > 31) return false;
  if (base) {
    if (h < 10) return true;
    for (const y of [1.38, 10.33]) doubleHung(f, p, x, y, 3.14, 5.31, chalk, coal);
    return true;
  }
  const trim = north ? 0xe2e4db : chalk;
  const entry = north ? front : front && w > 11;
  watertable(f, p, north ? 1.88 : 3.44, bone);
  cornice(f, p, north ? navy : bone, 1.28);
  brackets(f, p, x, h - 1.14, w, Math.ceil(w / 2.14), trim);
  if (entry && north) {
    portico(f, p, x, {
      height: 1.93,
      width: 7.66,
      depth: 1.36,
      run: 1.74,
      top: 9.85,
      trim,
      door: navy,
      cap: navy,
      round: true,
      walk: 3.21,
    });
    return true;
  }
  if (entry) {
    portico(f, p, 2.98, {
      height: 3.21,
      width: 5.13,
      depth: 1.44,
      run: 5.39,
      columns: false,
      door: 0x603d2d,
      trim,
      walk: 9.52,
      stairs: brick,
    });
  }
  if (w < 3.56) return true;
  for (const y of north ? [3.78, 13.26, 23.11] : [5.28, 16.22, 27.46]) {
    if (entry && y < 6) {
      doubleHung(f, p, 8.31, y, 3.22, 6.54, trim, coal);
      continue;
    }
    const n = w > 11 ? 2 : 1;
    for (let j = 0; j < n; j++)
      doubleHung(f, p, ((j + 0.5) * w) / n, y, Math.min(3.52, w / n - 1.01), north ? 6.38 : 6.76, trim, coal);
  }
  return true;
}

// The porch is a solid in this mesh. Shade the back of each opening
// separately so the white columns remain visible from the intersection.
function stacked(f, p) {
  const { w, h, front } = f,
    x = w / 2;
  if (f.base) {
    if (h > 9 && w > 14)
      for (const a of [0.19, 0.5, 0.81]) doubleHung(f, p, w * a, 2.01, 3.24, 6.39, chalk, coal);
    return true;
  }
  if (!front) return false;
  const n = 3,
    step = w / n;
  for (const y of [2.29, 12.37]) {
    p.box(x, y, 0.047, w, 9.46, 0.171, 0x625956);
    for (let i = 0; i < n; i++) {
      const a = (i + 0.5) * step;
      if (y < 4 && i === 1) panelDoor(f, p, a, y, 4.17, 7.44, 0x866438, chalk);
      else doubleHung(f, p, a, y + 1.81, 4.14, 5.88, bone, navy);
    }
    for (let i = 0; i <= n; i++) {
      const a = 0.46 + (i * (w - 0.92)) / n;
      p.box(a, y, 0.827, 0.681, 9.85, 0.823, chalk);
      p.box(a, y - 0.11, 0.823, 0.98, 1.22, 1.12, chalk);
      p.box(a, y + 8.87, 0.767, 0.91, 1.09, 0.974, bone);
    }
    for (const a of [x - step, x, x + step]) {
      if (y < 4 && a === x) continue;
      p.box(a, y + 3.14, 1.09, step, 0.18, 0.37, bone);
      p.box(a, y + 0.34, 1.09, step, 0.241, 0.39, bone);
      if (f.fine)
        for (let j = -7; j <= 7; j++) p.box(a + 0.519 * j, y + 0.51, 1.076, 0.108, 2.73, 0.146, chalk);
    }
    p.box(x, y + 9.53, 0.43, w, 0.74, 1.67, 0xe1dacb);
  }
  p.box(x, h - 0.29, 0.53, w, 0.46, 1.79, chalk);
  p.box(x, h + 2.51, 0.39, w, 0.241, 0.328, bone);
  for (let j = 0; j <= 26; j++) p.box((w * j) / 26, h, 0.31, 0.136, 2.54, 0.209, chalk);
  stoop(f, p, x, 2.28, 7.22, 1.53, 2.71, true);
  return true;
}

function paired(f, p) {
  const { w, h, bearing } = f,
    x = w / 2;
  if (Math.abs(bearing - 171) > 2 || f.Y > 3430) return false;
  cornice(f, p, navy, 1.41);
  watertable(f, p, 3.23, stone);
  if (w > 20) {
    brow(f, p, x, 39.58, w + 0.62, 9.92, navy);
    doubleHung(f, p, x, 31.25, 2.46, 4.15, navy, bone);
    for (const y of [6.17, 18.33])
      for (const t of [-1, 0, 1]) doubleHung(f, p, x + t * 4.56, y, 3.74, 7.34, navy, navy);
    for (const s of [-1, 1]) p.box(x + s * w * 0.469, 3.34, 0.228, 0.69, 25.23, 0.61, navy);
  } else if (w > 11) {
    portico(f, p, x, {
      height: 2.98,
      width: 9.74,
      depth: 2.63,
      run: 4.91,
      trim: navy,
      door: brown,
      cap: navy,
      walk: 13.89,
    });
    for (const a of [x - 2.05, x + 2.05]) doubleHung(f, p, a, 16.21, 3.71, 6.59, navy, bone);
  }
  return true;
}
function porter(f, p) {
  if (!f.front) return false;
  const w = f.w;
  cornice(f, p, olive, 1.26);
  watertable(f, p, 2.16, stone);
  for (let i = 0; i < 4; i++) {
    const a = (w * (i + 0.5)) / 4;
    doubleHung(f, p, a, 13.73, 3.4, 5.94, olive, coal);
    if (i < 2) panelDoor(f, p, a, 1.36, 4.27, 7.84, 0x852622, olive);
    else doubleHung(f, p, a, 3.41, 3.53, 5.72, olive, coal);
    p.box(a - 3.26, 1.06, 0.556, 0.42, 8.74, 0.583, olive);
  }
  p.box(w / 2, 9.57, 0.653, w, 1.36, 1.94, olive);
  p.box(w / 2, 10.69, 0.879, w, 0.228, 2.14, brown);
  p.box(w / 4, 0.076, 0.527, 14.91, 1.29, 1.21, stone);
  p.box(w / 4, 0.08, 1.321, 14.92, 0.639, 0.42, stone);
  return true;
}

export function upland(f, p) {
  switch (f.row) {
    case 11904:
    case 16824:
      return apartments(f, p);
    case 11847:
      return redHouse(f, p);
    case 11843:
    case 11908:
      return bay(f, p);
    case 11906:
      return stacked(f, p);
    case 11790:
      return paired(f, p);
    case 11997:
      return porter(f, p);
    default:
      return false;
  }
}
