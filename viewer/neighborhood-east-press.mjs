// Athenæum Press, East Cambridge. The narrow gabled entrance is exactly
// the 64.82 foot east-facing center span. See NEIGHBORHOOD-EAST.md.
import {
  ink,
  coal,
  iron,
  nickel,
  granite,
  sand,
  brass,
  site,
  interval,
  ground,
  metalBand,
  lobby,
  facing,
  mechanical,
} from "./neighborhood-east-joinery.mjs";
import { rail, archTrim, arched, roundHead } from "./district-stonework.mjs";
export const press = {
  14249: site("620-13", "215 First · Athenæum Press", "brick", 0x99523d, 5, 99.63, "office", {
    upper: true,
    section: true,
    inset: 73,
    frontWidth: 64.82,
    roof: 0x687369,
  }),
};
const trim = 0xbba889,
  red = 0x894332,
  clay = 0xa05a42,
  patina = 0x526b60;
const shadow = 0x44322c;

// A small original bronze silhouette. Concentric courses of a robe,
// helmet and staff stand on the survey's narrow pediment ridge.
function bronze(p, x, high, z) {
  const bronze = 0x43564d;
  p.box(x, high - 0.89, z, 3.85, 1.21, 3.16, 0x44534a);
  p.box(x, high + 0.29, z, 3.23, 0.41, 2.86, patina);
  for (let k = 0; k < 9; k++) {
    p.column(
      x + (k - 4) * 0.029,
      high + 0.69 + k * 0.559,
      z,
      2.73 - 0.148 * k,
      0.589,
      k % 2 === 0 ? bronze : 0x43594e,
    );
  }
  for (let i = -1; i <= 1; i++)
    p.box(x + i * 0.69, high + 0.73, z + 0.846, 0.26, 4.99, 0.41, 0x41564b, i * 0.113);
  p.column(x + 0.11, high + 5.26, z, 1.87, 1.3, bronze);
  p.column(x + 0.1, high + 6.46, z, 0.61, 0.32, patina);
  p.column(x + 0.08, high + 6.65, z + 0.114, 0.966, 1.11, 0x738475);
  p.column(x + 0.03, high + 7.36, z + 0.083, 1.27, 0.41, bronze);
  p.column(x + 0.03, high + 7.67, z + 0.043, 1.01, 0.35, bronze);
  p.box(x + 0.03, high + 7.82, z - 0.22, 0.292, 0.743, 1.64, patina, 0.082, Math.PI / 2);
  for (const [a, b, c, d] of [
    [0.93, 6.23, 1.39, 5.19],
    [1.39, 5.19, 1.16, 4.14],
    [-0.86, 6.1, -1.49, 5.41],
    [-1.49, 5.41, -2.22, 6.51],
  ]) {
    rail(p, x + a, high + b, x + c, high + d, z + 0.13, 0.43, 0.51, bronze);
  }
  p.column(x - 2.22, high - 0.66, z + 0.18, 0.119, 10.36, patina);
  p.column(x - 2.22, high + 9.55, z + 0.18, 0.233, 0.71, patina);
}

function gable(f, p) {
  const { w, fine } = f;
  const x = 32.06;
  for (const [a, b, c, d] of [
    [0, 82.3, x, 93.99],
    [x, 93.99, w, 83.19],
  ]) {
    rail(p, a, b, c, d, 0.42, 0.93, 1.62, trim);
    rail(p, a, b + 0.53, c, d + 0.53, 0.41, 0.29, 2.16, patina);
    rail(p, a, b - 1.26, c, d - 1.26, 0.33, 0.45, 1.36, red);
    if (fine)
      for (let i = 1; i < 20; i++) {
        const u = a + ((c - a) * i) / 20,
          y = b + ((d - b) * i) / 20;
        p.box(u, y - 1.08, 0.614, 0.68, 0.67, 0.81, clay);
      }
  }
  bronze(p, x, 94.27, -1.61);
  metalBand(p, w, 80.11, 0.49, 1.38, trim);
  metalBand(p, w, 80.54, 0.66, 1.91, patina);
  for (let i = 0; i < 13; i++) {
    const a = x + (i - 6) * 3.56;
    const rise = 1.58 + 0.32 * (6 - Math.abs(i - 6));
    p.box(a, 81.31, 0.14, 1.85, rise, 0.36, 0x844735);
    if (fine) p.box(a, 81.31, 0.32, 0.51, rise, 0.23, red);
  }
  // Two higher piers carry the ornament across the deep front panel.
  for (const s of [-1, 1]) {
    p.box(x + s * 12.22, 1.14, 0.19, 2.14, 78.93, 0.61, 0xa3553e);
    for (const y of [2.2, 15.52, 66.01, 78.53]) p.box(x + s * 12.22, y, 0.47, 2.52, 0.67, 0.99, trim);
  }
  const y = ground(f, x);
  const spring = 13.66;
  arched(p, x, spring, 0.31, 9.13, 5.06, y, shadow);
  archTrim(p, x, spring, 0.38, 9.37, 5.21, 0.91, clay);
  if (fine) roundHead(p, x, spring, 0.42, 9.41, 5.29, 0.93, 0xaf654b, red, 19);
  for (const side of [-1, 1]) {
    const a = x + side * 9.89;
    p.box(a, y - 0.16, 0.39, 0.93, spring - y + 0.46, 0.81, 0xa36446);
    p.box(a, spring - 0.41, 0.47, 1.67, 0.76, 0.95, trim);
    p.box(a, 1.16, 0.62, 0.57, 1.08, 0.38, patina);
  }
  lobby(f, p, x, 17.86, spring - 0.21, "215", coal, 0x697b74, 4.86);
  if (fine)
    for (let k = 0; k < 7; k++) {
      const a = (k - 3) / 3;
      p.box(x + a * 7.21, spring - 0.11, 0.411, 0.128, 4.79 * Math.sqrt(1 - a * a * 0.65), 0.196, iron);
    }
}

function dock(f, p) {
  const { fine } = f;
  p.box(27.18, -0.31, 0.23, 51.52, 16.03, 0.56, 0x48332d);
  for (let i = 0; i < 3; i++) {
    const x = 10.45 + 16.6 * i;
    const y = ground(f, x);
    p.box(x, y - 0.67, 0.49, 14.33, 14.37, 0.24, i === 1 ? 0x554e42 : 0x272624);
    p.box(x, 13.77, 0.49, 14.63, 0.92, 0.74, 0x775047);
    if (i === 2 || !fine) continue;
    for (let j = 0; j < 9; j++) p.box(x, 12.19 + 0.167 * j, 0.67, 13.51, 0.055, 0.13, 0x716e69);
    for (const s of [-1, 1]) p.column(x + s * 6.11, y - 0.2, 1.11, 0.39, 3.17, 0xae7f42);
  }
  for (let i = 0; i < 4; i++) {
    const x = 2.1 + 16.6 * i;
    p.box(x, -0.24, 0.67, 1.83, 16.58, 1.16, red);
    for (let j = 0; j < 8; j++) p.box(x, 1.79 * j + 0.81, 0.82, 2.07, 1.26, 1.22, clay);
  }
  p.box(27.18, 15.97, 0.47, 53.17, 0.66, 1.83, trim);
  p.box(27.18, 19.16, 0.47, 53.18, 0.43, 1.84, trim);
}

export function drawPress(f, p) {
  const { base, w, h, front, fine, mobile } = f;
  if (w < 5.41) return true;
  if (base) {
    if (w > 22 && h > 8) mechanical(f, p, 0x727974, 0x525d5b);
    return true;
  }
  const end = facing(f, 280),
    frontage = facing(f, 99);
  const n = front ? 5 : interval(w - 1.14, end ? 16.43 : 13.86, 6.31);
  const pitch = (w - 1.14) / n;
  if (!n) return true;
  metalBand(p, w, -0.96, 2.3, 0.47, granite);
  metalBand(p, w, 65.54, 0.51, 1.11, trim);
  if (!front) {
    metalBand(p, w, h - 1.83, 0.98, 1.57, trim);
    metalBand(p, w, h - 0.89, 0.68, 2.08, patina);
    metalBand(p, w, h - 0.24, 0.31, 2.21, 0x3e4e46);
  } else gable(f, p);
  if (end) dock(f, p);
  if (fine)
    for (let i = 0; i < n; i++) {
      const a = 0.57 + (i + 0.5) * pitch;
      for (let k = -2; k <= 2; k++) p.box(a + k * (pitch * 0.188), 64.67, 0.29, 0.66, 0.91, 0.51, 0x864534);
    }
  const far = !fine && (f.mobile || f.dist > 292);
  for (let i = 0; i < n; i++) {
    const x = 0.57 + (i + 0.5) * pitch;
    const width = front ? 6.95 : Math.min(8.21, pitch * 0.65);
    for (let j = 0; j < (front ? 6 : 5); j++) {
      if ((end && x < 53 && j === 0) || (front && i === 2 && !j)) continue;
      const y = [3.14, 19.62, 31.47, 43.78, 55.52, 69.23][j] + (front && j === 1 ? 1.51 : 0);
      const dy = j === 0 ? 10.19 : j === 4 ? 8.73 : j === 5 ? 8.61 : j === 1 ? 6.04 : 7.79;
      const vent = !front && (i * 7 + j * 3) % 61 === 0 && j > 0 && j < 4;
      if (vent) {
        p.box(x, y, 0.17, width, dy, 0.43, 0x403a32);
        if (fine)
          for (let k = 0; k < 12; k++) p.box(x, y + (k * dy) / 12, 0.43, width, 0.168, 0.24, 0x62615b);
      } else {
        if (!far) p.box(x, y - 0.11, 0.051, width + 0.33, dy + 0.38, 0.19, ink);
        p.glass(x, y, 0.19, width, dy, 4);
        if (far) continue;
        p.box(x, y, 0.21, 0.138, dy, 0.173, iron);
        if (fine) p.box(x, y + 0.68 * dy, 0.217, width, 0.141, 0.16, iron);
        if (fine && !mobile && (j >= 4 || !j))
          for (const s of [-1, 1]) p.box(x + s * width * 0.251, y, 0.212, 0.079, dy, 0.136, coal);
      }
      if (!far) p.box(x, y - 0.347, 0.248, width + 0.59, 0.347, 0.746, trim);
      if (fine) p.box(x, y + dy + 0.13, 0.22, width + 0.53, 0.63, 0.53, 0x804233);
    }
    if (i) {
      const a = x - pitch * 0.5;
      if (front && (i === 2 || i === 3)) continue;
      const start = end && a < 54 ? 20.03 : 0.94;
      p.box(a, start, 0.18, frontage ? 1.38 : 1.11, (front ? 79.37 : 65.49) - start, 0.54, 0x934932);
      if (fine && frontage) {
        p.box(a, 13.27, 0.52, 1.13, 0.38, 0.63, 0x3c3b36);
        p.box(a, 13.69, 0.59, 0.63, 0.15, 0.42, 0xecc89b);
      }
    }
  }
  return true;
}
