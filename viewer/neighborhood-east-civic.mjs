// Third Street to Sciarappa Street. Profiles are fitted to the retained
// hipped roof, pediments and octagonal lantern on the 2010 meshes.
import {
  site,
  facing,
  interval,
  ground,
  paving,
  door,
  shade,
  metalBand,
  curtain,
  ribbon,
  turnPen,
  standingSeams,
  white,
  zinc,
  sand,
  granite,
  iron,
  ink,
  coal,
  oxblood,
} from "./neighborhood-east-joinery.mjs";
import { disk, rail, arched, archTrim, roundHead, stroke, arc } from "./district-stonework.mjs";

export const civic = {
  6440: site("422-4", "Engine 3 · East Cambridge firehouse", "brick", 0xa25c42, 2, 99.62, "civic", {
    frontWidth: 52.1,
    seams: true,
    roof: 0x656266,
  }),
  5423: site("497-12", "Third District Court · 121 Third Street", "brick", 0x954e36, 3, 99.54, "civic", {
    frontWidth: 32.71,
    crown: [52.86, 0xe6e0d5, "stone"],
    upper: true,
    section: true,
    seams: true,
    roof: 0x867b72,
  }),
  6117: site("447-5", "East Cambridge Savings Bank", "stone", 0xb6ab9c, 2, 9.56, "office", {
    frontWidth: 36.33,
    upper: true,
    section: true,
  }),
  6154: site("442-9", "344 Cambridge Street · 85 Otis Street", "brick", 0x9b5c49, 3, 9.66, "office", {
    frontWidth: 35.71,
    upper: true,
    section: true,
  }),
};
export function drawCivic(f, p) {
  switch (f.row) {
    case 6440:
      fire(f, p);
      break;
    case 5423:
      court(f, p);
      break;
    case 6117:
      bank(f, p);
      break;
    case 6154:
      otis(f, p);
      break;
    default:
      return false;
  }
  return true;
}

const trim = 0xe4e0d5,
  light = 0xcebea5,
  shadow = 0x867360,
  gray = 0x9f988c,
  clay = 0x974e36;
function quoins(f, p, x, h, span = 1.3) {
  if (!f.fine) {
    p.box(x, 0, 0.233, span, h, 0.65, sand);
    return;
  }
  const n = Math.round(h / 1.21);
  for (let i = 0; i < n; i++) {
    const b = i % 2 === 0 ? span : span + 0.58;
    p.box(x, (h * i) / n, 0.18, b, h / n - 0.044, 0.52, light);
  }
}

function sash(f, p, x, y, w, h, nx, ny, paint = trim, z = 0.24) {
  p.box(x, y - 0.34, z - 0.19, w + 0.66, h + 0.68, 0.27, shadow);
  p.glass(x, y, z, w, h, 1);
  if (!f.fine) return;
  for (let i = 0; i <= nx; i++) {
    const end = i === 0 || i === nx;
    p.box(x + w * (i / nx - 0.5), y, z + 0.024, end ? 0.211 : 0.087, h, end ? 0.24 : 0.134, paint);
  }
  for (let i = 0; i <= ny; i++)
    p.box(
      x,
      y + (h * i) / ny,
      z + 0.056,
      w + 0.27,
      i === 0 || i === ny || i * 2 === ny ? 0.211 : 0.09,
      0.158,
      paint,
    );
  p.box(x, y - 0.43, z - 0.11, w + 0.89, 0.39, z + 0.47, sand);
}

function rolling(f, p, x, truck) {
  const y = ground(f, x),
    r = 5.64;
  arched(p, x, 7.58, 0.241, r, 5.36, y - 0.54, 0x29282b);
  archTrim(p, x, 7.58, 0.29, r, 5.36, 0.89, oxblood);
  if (f.fine) roundHead(p, x, 7.58, 0.33, r, 5.36, 0.86, clay, 0x8f4b34, 17);
  p.box(x, 12.98, 0.411, 1.56, 1.51, 0.62, light);
  for (const s of [-1, 1]) {
    p.box(x + s * 6.17, 6.84, 0.28, 1.77, 1.55, 0.59, sand);
    p.box(x + s * 6.73, -0.45, 0.21, 2.25, 1.94, 0.89, sand);
  }
  if (!truck) {
    sash(f, p, x, 3.2, 6.69, 4.92, 2, 2, white, 0.72);
    arched(p, x, 8.1, 0.67, 3.45, 2.91, 7.97, 0x52636b);
    archTrim(p, x, 8.1, 0.743, 3.42, 2.9, 0.42, white);
    return;
  }
  arched(p, x, 7.35, 0.41, 5.26, 5.11, y + 0.25, 0x5b656b);
  archTrim(p, x, 7.35, 0.44, 5.19, 5.11, 0.23, trim);
  p.box(x, y - 0.37, 0.41, 10.64, 2.47, 0.39, trim);
  for (let i = -2; i <= 2; i++) {
    const dx = i * 2.54;
    const up = 7.35 + 5.11 * Math.sqrt(1 - (dx / 5.26) ** 2);
    p.box(x + dx, y + 1.77, 0.51, i === 0 ? 0.38 : 0.19, up - y - 1.78, 0.28, white);
  }
  for (let i = 0; i < 5; i++) {
    const level = 2.41 + i * 2.16;
    const dx = level <= 7.35 ? 5.26 : 5.26 * Math.sqrt(1 - ((level - 7.35) / 5.11) ** 2);
    p.box(x, level, 0.565, dx * 2, 0.26, 0.23, trim);
  }
}

function fire(f, p) {
  const { w, h, fine } = f;
  if (w < 5) return;
  const tower = h > 46;
  metalBand(p, w, h - 0.88, 0.88, tower ? 1.93 : 1.48, trim);
  metalBand(p, w, h - 1.44, 0.41, 1.03, shadow);
  if (tower) {
    metalBand(p, w, h - 0.01, 0.43, 2.24, sand);
    metalBand(p, w, 28.14, 0.42, 0.76, oxblood);
    const x = w / 2;
    for (const y of [12.87, 32.79]) {
      p.box(x, y - 0.46, 0.17, 2.86, 15.1, 0.34, white);
      ribbon(f, p, x, y, 2.38, 14.61, 1, 1, trim, 0.42);
      p.box(x, y + 7.24, 0.44, 2.75, 0.17, 0.17, trim);
      if (y > 32) {
        arched(p, x, y + 14.32, 0.413, 1.23, 1.38, y + 14.24, 0x556468);
        archTrim(p, x, y + 14.32, 0.518, 1.23, 1.38, 0.273, trim);
      }
    }
    return;
  }
  if (h < 23) return;
  metalBand(p, w, 15.54, 0.61, 0.91, sand);
  metalBand(p, w, 0.19, 1.14, 0.48, granite);
  if (!f.front) {
    const n = interval(w, 10.94, 6.3);
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) * w) / n;
      sash(f, p, x, 19.03, 3.75, 7.33, 1, 2);
      if (w > 22 && facing(f, 190) && i === 0) {
        door(f, p, x, 4.33, 7.72, coal);
        shade(p, x, 9.27, 6.42, 4.17, granite);
        p.sign(x, 8.32, 0.432, 3.84, 0.83, "29", iron, trim);
      } else sash(f, p, x, 4.29, 3.91, 6.19, 1, 2);
      p.box(x, 26.51, 0.152, 4.76, 0.63, 0.58, light);
    }
    if (w > 14) quoins(f, p, 0.54, h - 1.32);
    return;
  }
  standingSeams(f, p, 2.08, 0x656363);
  quoins(f, p, 0.71, h - 1.31);
  quoins(f, p, w - 0.71, h - 1.31);
  for (let i = 0; i < 3; i++) {
    const x = [10.22, 26.12, 42.1][i],
      r = i === 1 ? 3.53 : 2.16;
    rolling(f, p, x, i < 2);
    sash(f, p, x, 18.64, r * 2, 7.25, i === 1 ? 2 : 1, 2);
    if (i === 1) {
      arched(p, x, 25.87, 0.28, r, 2.39, 25.62, 0x60707b);
      archTrim(p, x, 25.87, 0.31, r, 2.39, 0.39, trim);
      p.box(x, 28.43, 0.36, 1.42, 0.73, 0.44, sand);
    } else {
      p.box(x, 26.12, 0.23, 5.09, 0.83, 0.57, light);
      p.box(x, 26.78, 0.224, 1.27, 0.48, 0.49, light);
    }
  }
  for (const x of [16.11, 18.34, 33.43, 35.66]) {
    p.box(x, 16.18, 0.31, 1.45, 13.51, 0.91, light);
    p.box(x, 28.87, 0.45, 2.08, 0.81, 1.08, trim);
  }
  rail(p, 15, 30.54, 26.2, 37.12, 0.334, 0.67, 1.39, trim);
  rail(p, 26.2, 37.12, 36.05, 30.51, 0.334, 0.67, 1.39, trim);
  disk(p, 26.08, 33.11, 0.27, 1.91, trim);
  disk(p, 26.08, 33.11, 0.31, 1.67, iron);
  disk(p, 26.08, 33.11, 0.32, 1.17, 0x6d7981);
  for (const t of [0, Math.PI / 2]) p.box(26.08, 33.037, 0.38, 3.33, 0.149, 0.21, trim, t);
  if (fine)
    for (let j = 0; j < 2; j++) {
      const r = j ? 18.42 : 34.13;
      p.box(r, 9.39, 0.33, 0.66, 1.3, 0.46, iron);
      p.box(r, 9.61, 0.61, 0.58, 0.81, 0.26, 0xe6cc97);
    }
}

function cupola(f, p) {
  // The survey already resolves the dome. Trim the eight facets below
  // and carry the edges up to the measured 79.4 ft apex.
  const octagon = [
    [19.1, -7.5],
    [23.1, -11],
    [23.1, -17],
    [19.4, -20.6],
    [13.6, -20.6],
    [9.5, -17.5],
    [9.5, -11.4],
    [13.3, -7.5],
  ];
  for (let i = 0; i < 8; i++) {
    const [x, z] = octagon[i],
      [X, Z] = octagon[(i + 1) % 8],
      w = Math.hypot(X - x, Z - z);
    const q = turnPen(p, x, 0, z, Math.atan2(z - Z, X - x));
    q.box(w / 2, 52.77, 0.01, w, 17.43, 0.47, trim);
    q.box(w / 2, 58.35, 0.21, w - 1.89, 10.03, 0.52, 0xd1d5d0);
    q.glass(w / 2, 59.19, 0.49, w - 2.58, 8.68, 5);
    for (const y of [54.29, 57.71, 68.23, 69.48]) q.box(w / 2, y, 0.38, w + 0.38, 0.52, 1.09, sand);
    p.column(x, 58.17, z, 0.86, 10.41, trim);
  }
  // Copper follows the measured triangular drum roof, even on mobile.
  if (f.roof)
    for (const tri of f.roof) {
      if (!tri.every(([, , y]) => y > 74.35)) continue;
      const local = tri.map(([a, b, y]) => [
        (a - f.X) * f.u + (b - f.Y) * f.v,
        y + 0.061,
        (a - f.X) * f.v - (b - f.Y) * f.u,
      ]);
      p.form(local, 0, 0x729187, "plan");
    }
}

function court(f, p) {
  const { w, h, base, fine } = f;
  if (base > 0) {
    if (base < 52 && h < 16) {
      f.tone = 0x995642;
      metalBand(p, w, h - 0.71, 0.67, 0.93, sand);
    }
    return;
  }
  if (w < 8) return;
  const y = Math.min(-1.2, ground(f, w * 0.5) - 1.12);
  metalBand(p, w, y, 10.93 - y, 0.43, sand);
  metalBand(p, w, 10.42, 0.69, 0.97, gray);
  metalBand(p, w, 26.18, 0.37, 0.68, sand);
  metalBand(p, w, h - 3.51, 1.38, 1.11, trim);
  metalBand(p, w, h - 0.68, 0.68, 0.96, sand);
  if (!f.front) {
    const n = interval(w, 13.77, 8.52);
    for (let i = 0; i < n; i++) {
      const x = (w * (i + 0.5)) / n;
      sash(f, p, x, 0.61, 4.16, 7.61, 3, 4, trim, 0.57);
      sash(f, p, x, 13.05, 5.85, 10.14, 4, 5);
      sash(f, p, x, 29.24, 5.26, 8.55, 4, 4);
      for (const top of [23.76, 38.07]) {
        p.box(x, top, 0.214, 1.29, 1.61, 0.29, sand);
        p.box(x, top, 0.191, 5.94, 0.63, 0.42, light);
      }
    }
    if (fine && w > 20) for (let j = 0; j < 8; j++) metalBand(p, w, 1.2 * j, 0.071, 0.52, granite);
    return;
  }
  cupola(f, p);
  // In this survey the portico reads as a closed solid. Columns,
  // shaded recess and paired doors sit on the outermost plane.
  p.box(w / 2, 6.44, 0.21, w - 0.52, 33.61, 0.69, 0x6c4b3c);
  for (let i = 0; i < 4; i++) {
    const x = 2.52 + (i * (w - 5.04)) / 3;
    p.column(x, 7.32, 1.64, 2.21, 32.08, trim);
    for (const y of [7.24, 8.13, 38.27, 39.52]) p.box(x, y, 1.46, 2.97, 0.83, 2.64, sand);
    if (i < 3) sash(f, p, x + (w - 5.04) / 6, 29.05, 5.01, 7.64, 3, 4, white, 0.76);
  }
  const x = w / 2;
  p.box(x, 40.02, 1.16, w + 1.14, 2.55, 3.16, paleStone);
  rail(p, 0, 42.39, 16.61, 48.91, 0.39, 0.91, 1.63, trim);
  rail(p, 16.61, 48.91, w, 42.39, 0.39, 0.91, 1.63, trim);
  p.box(x, 39.12, 1.32, w + 1.48, 0.91, 3.42, white);
  const top = 7.4;
  door(f, p, x, 7.2, 10.21, coal, 1.02, top);
  p.box(x, 17.71, 0.78, 8.36, 0.86, 1.51, sand);
  ribbon(f, p, x, 18.57, 6.29, 3.89, 4, 1, sand, 0.78);
  // Equal risers between existing low stair walls. A final apron
  // meets the surveyed sidewalk outside the railings.
  const bottom = ground(f, x, 11.91),
    n = Math.max(7, Math.round((top - bottom) / 0.62));
  for (let i = 0; i < n; i++)
    p.box(
      x,
      bottom - 0.83,
      1.1 + ((i + 0.5) * 11.41) / n,
      18.41,
      (top - bottom) * (1 - i / n) + 0.83,
      11.41 / n + 0.01,
      granite,
    );
  for (const side of [-1, 1]) {
    const u = x + side * 8.9;
    p.box(
      u,
      (top + bottom) / 2 + 3.01,
      6.8,
      Math.hypot(11.41, top - bottom),
      0.168,
      0.19,
      iron,
      Math.atan2(top - bottom, 11.41),
      Math.PI / 2,
    );
    for (let i = 0; i <= 5; i++)
      p.box(u, top - ((top - bottom) * i) / 5, 1.1 + (i * 11.41) / 5, 0.164, 3.14, 0.16, iron);
  }
  paving(p, x, 18.78, 16.56);
}
const paleStone = 0xc6b699;

function rosette(p, x, y, z, r) {
  disk(p, x, y, z, r, gray, 13);
  disk(p, x, y, z + 0.03, 0.84 * r, sand, 13);
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    disk(p, x + Math.cos(a) * r * 0.49, y + Math.sin(a) * r * 0.49, z + 0.06, r * 0.22, shadow, 6);
  }
  disk(p, x, y, z + 0.09, 0.24 * r, light, 8);
}

function bank(f, p) {
  const { w, h, fine, base } = f;
  if (base > 0 || w < 3.5) return;
  if (f.front || (facing(f, 10) && w < 8)) {
    const mid = w / 2;
    const count = interval(w, 4.18, 3.14);
    for (let j = 0; j < count; j++) {
      const x = ((j + 0.5) * w) / count;
      p.box(x, h - 2.8, 0.214, w / count - 0.057, 2.74, 0.64, sand);
      if (fine) rosette(p, x, h - 1.45, 0.549, 0.909);
    }
    metalBand(p, w, h - 3.01, 0.27, 0.92, gray);
    if (fine) for (let i = 0; i < 19; i++) metalBand(p, w, 1.5 * i, 0.051, 0.21, 0x9d8e7c);
    if (!f.front) {
      ribbon(f, p, mid, 4.26, 1.67, 4.71, 1, 1, iron, 0.39);
      p.box(mid, 21.56, 0.243, 1.74, 3.49, 0.58, sand);
      if (fine) rosette(p, mid, 23.3, 0.547, 0.68);
      return;
    }
    for (let i = 0; i < 3; i++) {
      const x = mid + (i - 1) * 9.81,
        r = 4.39,
        y = i === 1 ? 11.51 : 4.69;
      arched(p, x, 19.74, 0.301, r, 4.88, y, 0x455563);
      archTrim(p, x, 19.74, 0.41, r, 4.88, 0.51, 0x716454);
      if (fine) roundHead(p, x, 19.74, 0.43, r + 0.55, 4.88, 0.81, light, 0xb1a598, 15);
      ribbon(f, p, x, y, r * 2 - 0.19, 19.8 - y, 5, 4, ink, 0.539);
      if (fine) {
        for (let j = 1; j <= 6; j++) p.box(x, y + ((19.8 - y) * j) / 6, 0.583, 8.74, 0.103, 0.132, coal);
        for (let j = -2; j <= 2; j++) {
          const a = 1.75 * j;
          p.box(x + a, 19.71, 0.482, 0.13, 4.84 * Math.sqrt(1 - (a / r) ** 2), 0.14, coal);
        }
      }
      if (i !== 1) {
        const u = x + Math.sign(mid - x) * 4.92;
        p.column(u, 6.64, 0.69, 1.31, 12.55, light);
        for (const v of [6.51, 7.34, 18.21, 19]) p.box(u, v, 0.7, 1.78, 0.75, 1.72, sand);
        if (fine) {
          rosette(p, u, 18.67, 1.58, 0.52);
          for (let k = -6; k <= 6; k++) p.box(x + k * 0.623, 4.54, 0.778, 0.094, 5.72, 0.108, coal);
          p.box(x, 9.53, 0.77, 8.67, 0.19, 0.24, coal);
        }
      }
    }
    door(f, p, mid, 6.47, 7.69, 0x6e5535, 0.91);
    p.box(mid, 8.46, 0.47, 8.61, 2.77, 0.91, sand);
    p.sign(mid, 9.93, 0.948, 8.28, 0.84, "EAST CAMBRIDGE", null, 0x665341);
    p.sign(mid, 8.93, 0.948, 7.68, 0.72, "SAVINGS BANK", null, 0x665341);
    return;
  }
  if (facing(f, 10) && w > 14 && w < 20) {
    ribbon(f, p, w / 2, 2.21, w - 1.37, 10.53, 4, 1, coal);
    shade(p, w / 2, 12.79, w, 4.88, 0x365176, 0x293747);
    return;
  }
  if (w < 8 || h < 24) return;
  metalBand(p, w, h - 1.92, 1.41, 0.74, gray);
  if (facing(f, 99) || facing(f, 190)) {
    const n = interval(w, 12.83, 7.53);
    for (let i = 0; i < n; i++) sash(f, p, (w * (i + 0.5)) / n, 8.46, 4.42, 9.67, 3, 4, iron);
  }
}

function otis(f, p) {
  const { w, h, fine } = f;
  if (w < 6.3 || h < 8) return;
  metalBand(p, w, h - 1.33, 1.01, 1.91, sand);
  if (f.base > 0) return;
  const y = ground(f, w / 2);
  if (f.front) {
    const x = w / 2;
    const floor = y + 11.71;
    const dy = (h - floor - 4.39) / 2;
    p.box(x, y - 1.26, 0.18, 10.72, h - y + 0.97, 0.68, sand);
    metalBand(p, w, y - 1.56, 2.38, 0.77, granite);
    p.box(x, y + 0.73, 0.05, w, 1.08 - y, 0.29, 0x814a39);
    for (const u of [6.13, w - 6.13]) {
      sash(f, p, u, y + 2.04, 4.07, 6.52, 1, 2, sand, 0.39);
      if (fine) for (let j = -3; j <= 3; j++) p.box(u + j * 0.64, y + 1.71, 0.52, 0.084, 6.97, 0.09, iron);
    }
    for (let j = 0; j < 2; j++) {
      const level = floor + dy * j;
      metalBand(p, w, level, 0.5, 0.81, light);
      for (const u of [6.3, x - 2.69, x + 2.69, w - 6.3]) {
        p.box(u, level + 0.34, 0.24, 5.02, dy - 0.59, 0.69, light);
        ribbon(f, p, u, level + dy * 0.23, 4.39, dy * 0.67, 1, 1, sand, 0.67);
        if (fine) p.box(u, level + dy * 0.85, 0.69, 4.32, 0.15, 0.16, zinc);
      }
    }
    metalBand(p, w, h - 5.38, 1.52, 2.31, sand);
    for (const u of [6.3, w - 6.3]) p.box(u, h - 4.3, 0.24, 4.93, 3.64, 0.79, light);
    door(f, p, x, 6.97, 7.71, iron, 0.81, y);
    archTrim(p, x, y + 7.93, 1.21, 5.56, 1.77, 0.83, trim);
    arched(p, x, y + 7.93, 1.14, 5.56, 1.77, y + 7.85, 0x777263);
    paving(p, x, 8.68, 15.1);
    p.sign(x, y + 8.1, 1.273, 3.11, 0.82, "344", null, white);
  } else {
    const n = interval(w, 10.47, 6);
    const start = Math.min(-1.43, y - 1.62);
    metalBand(p, w, start, 1.58 - start, 0.52, granite);
    const count = Math.max(2, Math.round(h / 12.4)),
      dy = (h - 3.18) / count;
    for (let j = 0; j < count; j++) {
      const level = 2.03 + j * dy;
      for (let i = 0; i < n; i++) sash(f, p, (w * (i + 0.5)) / n, level, 3.64, dy * 0.635, 1, 2, sand);
    }
  }
}
