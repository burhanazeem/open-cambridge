// The two gable-front buildings and the surveyed canopy share a court.
// Heights in the canopy frame are relative to its 33.67-foot underside.
import {
  site,
  ground,
  facing,
  door,
  ribbon,
  metalBand,
  standingSeams,
  ink,
  coal,
  iron,
  white,
} from "./neighborhood-east-joinery.mjs";
import { rail } from "./district-stonework.mjs";

const dark = 0x222324,
  cedar = 0xb0613d;
export const shed = {
  17102: site("378-8", "The Shed · Lamplighter", "metal", dark, 2, 307.7, "shop", {
    seams: true,
    frontWidth: 41.84,
  }),
  17103: site("378-7", "The Shed · Café Beatrice", "metal", dark, 2, 307.7, "shop", {
    seams: true,
    frontWidth: 42.62,
  }),
  17104: site("999-5005", "The Shed · glazed canopy", "metal", dark, 1, 37.7, "shop", {
    type: "OVHD-WALKWAY",
    supported: true,
    upper: true,
    seams: true,
    minH: 1.9,
    frontBase: 40,
    sourceHeight: null,
    sourcePeak: 40.621,
    sourceDate: "2020-09-30",
  }),
};

function pavilionRoof(f, p) {
  const { w, fine } = f;
  const z = -18.55,
    span = -38.017;
  // Slightly unequal roof slopes match the edges of the City triangles.
  if (!f.front) {
    metalBand(p, w, 0, 0.47, 0.75, ink);
    metalBand(p, w, f.h - 0.34, 0.34, 0.67, coal);
    return;
  }
  metalBand(p, w, 0, 0.47, 0.76, ink);
  metalBand(p, w, f.h - 0.34, 0.34, 0.67, coal);
  if (f.dist > 540) return;
  for (const [a, y, b, v] of [
    [0, 0, z, 4.7],
    [z, 4.7, span, 0],
  ]) {
    p.form(
      [
        [0, y + 0.06, a],
        [w, y + 0.06, a],
        [w, v + 0.06, b],
        [0, v + 0.06, b],
      ],
      0,
      0xc8d6d3,
      "plan",
    );
    const t = Math.atan2(v - y, a - b);
    const n = fine ? 12 : 5;
    for (let i = 0; i <= n; i++) {
      const x = 0.34 + ((w - 0.68) * i) / n,
        heavy = i % 3 === 0 || !i || i === n;
      const size = heavy ? 0.62 : 0.21;
      p.box(
        x,
        (y + v) * 0.5 - size + 0.015,
        (a + b) / 2,
        Math.hypot(a - b, v - y),
        size,
        heavy ? 0.57 : 0.21,
        heavy ? dark : iron,
        t,
        Math.PI / 2,
      );
    }
    if (fine)
      for (let i = 1; i < 4; i++)
        p.box(w / 2, y + ((v - y) * i) / 4 - 0.21, a + ((b - a) * i) / 4, w, 0.21, 0.18, iron);
  }
  p.box(w / 2, 4.08, z, w, 0.76, 0.72, coal);
  if (fine)
    for (let i = 0; i < 6; i++) {
      const x = ((i + 0.5) * w) / 6;
      p.column(x, 1.82, z, 0.094, 2.32, dark);
      p.column(x, 1.55, z, 0.98, 0.38, coal);
      p.column(x, 1.47, z, 0.84, 0.119, 0xfdf3ce);
    }
}

// Loose terrace furniture hugs the café, keeping the central walk clear.
function seating(f, p) {
  for (const x of [5.62, 12.13, 28.8, 35.28]) {
    const v = 5.4 + (x > 23 ? 0.22 : 0),
      y = ground(f, x, v);
    p.column(x, y + 2.51, v, 2.57, 0.16, white);
    p.column(x, y - 0.21, v, 0.24, 2.74, iron);
    p.column(x, y - 0.06, v, 1.42, 0.21, coal);
    for (const side of [-1, 1]) {
      const u = x + side * 2.12;
      p.box(u, y + 1.49, v, 1.36, 0.18, 1.52, white);
      p.box(u + side * 0.64, y + 2.51, v, 0.096, 0.47, 1.48, white);
      for (const k of [-1, 1]) {
        const d = v + k * 0.65;
        p.box(u + side * 0.64, y - 0.12, d, 0.08, 3.01, 0.088, white);
        p.box(u - side * 0.58, y - 0.12, d, 0.08, 1.68, 0.088, white);
      }
    }
  }
}

function portal(f, p, cafe) {
  const { w, h, fine } = f,
    m = w / 2;
  const peak = cafe ? 37.23 : 34.41;
  const corner = cafe ? 0.8 : w - 0.8;
  const x = cafe ? 20.3 : 22.5;
  // The visible planes follow the gable and leave the black rafters
  // proud of both the glass and the vertical cladding.
  const division = 14.82;
  for (const [a, b] of [
    [0.94, x - 4.57],
    [x + 4.57, w - 0.94],
  ]) {
    ribbon(f, p, (a + b) / 2, 0.63, b - a, division - 0.78, Math.round((b - a) / 5.37), 3, dark, 0.39);
  }
  ribbon(f, p, m, division + 0.36, w - 2.04, h - division - 1.37, 8, 1, dark, 0.43);
  door(f, p, x, 8.51, 9.11, coal, 0.53);
  for (const i of [-1, 1]) {
    const r = m + i * (m - 0.54);
    p.box(r, -0.41, 0.82, 1.16, h + 1.26, 1.67, dark);
    p.box(r, -0.36, 1.67, 1.45, h + 1.15, 0.27, coal);
    rail(p, r, h - 0.24, m, peak - 0.21, 1.37, 1.53, 3.47, dark);
    rail(p, r, h + 0.47, m, peak + 0.45, 3.17, 0.22, 0.19, iron);
  }
  p.box(corner, 0.26, 0.39, 1.49, 34.14, 1.17, coal);
  p.box(m, division - 0.44, 0.89, w, 0.82, 1.82, dark);
  p.box(m, h - 1.16, 0.82, w, 0.87, 1.68, coal);
  const panel = cafe ? 0x1594a5 : 0x362d2a;
  p.box(x, 10.64, 0.75, 21.06, 3.57, 0.56, panel);
  const name = cafe ? "café Beatrice" : "LAMPLIGHTER";
  p.sign(x, 11.48, 1.05, cafe ? 13.48 : 17.28, 1.91, name, null, white);
  p.box(x, 9.35, 0.82, 9.42, 1.46, 0.63, ink);
  p.sign(x, 9.69, 1.157, 2.04, 0.78, cafe ? "100" : "110", null, white);
  if (fine) {
    for (const offset of [-10.56, -7.24, 7.24, 10.56])
      if (cafe || Math.abs(offset) > 10) p.box(x + offset, 10.62, 1.06, 0.18, 3.64, 0.15, dark);
    for (let i = -1; i <= 1; i++) {
      p.box(x + i * 8.5, 15.24, 0.67, 0.28, h - 16, 0.47, dark);
      p.box(x + i * 8.5, 16.25, 1.04, 0.84, 0.81, 0.48, iron);
    }
  }
  if (cafe && fine) seating(f, p);
  standingSeams(f, p, 3.34, 0x4a5659);
}

function wall(f, p, cafe) {
  const { w, h, fine } = f;
  if (w < 6 || h < 8) return;
  const court = facing(f, cafe ? 38 : 218) && h > 25;
  const open = !court && h > 26;
  const tall = h > 25;
  metalBand(p, w, h - 0.95, 0.95, 0.91, ink);
  if (!tall || open) {
    f.kind = "wood";
    f.tone = cedar;
    if (fine)
      for (let i = 1; i < w / 1.39; i++) p.box(i * 1.39, 0.52, 0.132, 0.086, h - 1.21, 0.126, 0x75402b);
  }
  if (!tall) {
    if (w > 18) ribbon(f, p, w / 2, 4.4, w * 0.76, 6.32, Math.round(w / 6), 1, coal, 0.39);
    return;
  }
  const n = Math.max(1, Math.round(w / 13.42));
  const step = w / n;
  if (court && !cafe) {
    // Extend the mapped sidewalk through the open-air covered plaza.
    p.apron(
      [
        [1, 0],
        [w - 0.1, 0],
        [w - 0.1, 37.84],
        [1, 37.84],
      ],
      0xece6df,
    );
  }
  for (let j = 0; j <= n; j++) {
    const x = step * j;
    if (court) {
      p.box(x, -0.38, 0.66, 0.69, 34.33, 1.24, dark);
      p.box(x, -0.38, 1.26, 1.04, 34.33, 0.172, coal);
      if (fine) {
        p.box(x, 0.18, 0.6, 1.14, 0.39, 1.42, iron);
        p.box(x, 32.57, 1.03, 1.17, 1.27, 1.84, coal);
      }
    } else p.box(x, 0.18, 0.34, 0.58, h, 0.65, dark);
    if (j === n) break;
    const u = x + step / 2,
      width = step - 1.04;
    if (court || j % 3 === 0) {
      if (court && j === 1 && width > 8.9) {
        door(f, p, u, 7.44, 9.54, dark, 0.53);
        ribbon(f, p, u, 10.39, 7.65, 3.69, 2, 1, coal, 0.34);
      } else ribbon(f, p, u, 0.84, width, 13.32, 3, 3, coal, 0.36);
    }
    if (court || j % 2 === 1) ribbon(f, p, u, 15.63, width, h - 17.26, 3, 2, coal, 0.34);
  }
  metalBand(p, w, 14.4, 0.85, 1.62, ink);
  if (!fine || !court) return;
  for (let j = 0; j < n; j++) {
    const x = (j + 0.5) * step;
    p.box(x, 15.03, 1.88, 0.08, 2.65, 0.08, dark);
    p.column(x, 14.17, 1.88, 0.99, 0.86, iron);
    p.column(x, 14.06, 1.88, 0.83, 0.17, 0xffde95);
    p.box(x, 17.51, 0.95, 0.14, 0.16, 1.96, iron);
  }
}

export function drawShed(f, p) {
  if (f.row === 17104) pavilionRoof(f, p);
  else if (f.front) portal(f, p, f.row === 17103);
  else wall(f, p, f.row === 17103);
  return true;
}
