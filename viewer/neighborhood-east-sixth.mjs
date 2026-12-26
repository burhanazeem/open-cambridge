// Sacred Heart is a pair of retained 2018 shells in Walk. The eastern
// wall has four separate threshold levels. No historic spire extension.
import {
  site,
  facing,
  interval,
  ground,
  door,
  shade,
  metalBand,
  ribbon,
  standingSeams,
  white,
  sand,
  granite,
  ink,
  coal,
  iron,
  oxblood,
} from "./neighborhood-east-joinery.mjs";
import { disk, rail, arched, archTrim, roundHead } from "./district-stonework.mjs";

export const sixth = {
  16643: site("452-2", "Sacred Heart Church · Sixth Street", "stone", 0x53585b, 1, 99.41, "civic", {
    frontWidth: 37.14,
    upper: true,
    section: true,
    seams: true,
    roof: 0x474447,
  }),
  18234: site(
    "452-1",
    "Sacred Heart rectory, school and convent",
    "brick",
    0xa05641,
    4,
    99.41,
    "residential",
    {
      frontWidth: 53.89,
      frontX: 7268,
      frontY: -2692,
      upper: true,
      section: true,
      seams: true,
      roof: 0x666861,
    },
  ),
  5861: site("465-8", "Putnam School Apartments", "brick", 0x9d5037, 4, 9.54, "residential", {
    frontWidth: 30.45,
    frontX: 8135,
    frontY: -2688,
    upper: true,
    section: true,
    seams: true,
    roof: 0x74706a,
  }),
  6049: site("449-10", "Truman Apartments · 25 Eighth Street", "metal", 0x962e2b, 8, 100, "residential", {
    frontWidth: 12.3,
    frontX: 6889,
    frontY: -2608,
    upper: true,
    section: true,
  }),
};
export function drawSixth(f, p) {
  switch (f.row) {
    case 16643:
      sacred(f, p);
      break;
    case 18234:
      rose(f, p);
      break;
    case 5861:
      putnam(f, p);
      break;
    case 6049:
      truman(f, p);
      break;
    default:
      return false;
  }
  return true;
}

const blue = 0x475156,
  mocha = 0x6f3f33,
  rock = 0x969388,
  stone = 0xc6bcab,
  ash = 0x77756f,
  patina = 0x57746d,
  doorGray = 0xc6c8c3;

function buttress(f, p, x, h, w = 1.64) {
  p.box(x, -0.7, 0.52, w, h + 0.58, 1.28, ash);
  p.box(x, -0.41, 1.14, w * 0.64, h + 0.26, 0.33, 0x5b5c56);
  p.box(x, -0.69, 0.92, w + 0.72, 4.16, 2.26, blue);
  for (const v of [3.38, h * 0.51, h - 0.55]) {
    p.box(x, v, 0.79, w + 0.49, 0.77, 1.95, stone);
    p.box(x, v + 0.62, 0.72, w + 0.19, 0.31, 1.59, rock);
  }
  if (f.fine) {
    const c = [0x4a4e4c, 0x666560, 0x595e60, 0x505457, 0x727271];
    const n = Math.round((h - 3.73) / 1.34);
    for (let i = 1; i < n; i++) {
      const y = 3.47 + ((h - 3.73) * i) / n;
      p.box(x, y, 1.24, w * 0.58, (h - 3.73) / n - 0.07, 0.27, c[(i * 3 + Math.floor(x)) % c.length]);
    }
  }
}

function lancet(f, p, x, y, w, height, paired = false, screen = false) {
  const r = w / 2,
    rise = w * 0.714,
    head = y + height - rise;
  if (head < y + 0.51) return;
  p.box(x, y - 0.54, 0.119, w + 1.57, 0.54, 0.73, rock);
  for (const side of [-1, 1]) {
    p.box(x + side * (r + 0.37), y - 0.04, 0.18, 0.69, head - y + 0.22, 0.54, rock);
    p.box(x + side * r, y, 0.194, 0.29, head - y, 0.49, ink);
  }
  arched(p, x, head, 0.238, r, rise, y, screen ? 0x34424b : 0x536371, true);
  archTrim(p, x, head, 0.31, r, rise, 0.79, stone, true);
  archTrim(p, x, head, 0.33, r - 0.16, rise - 0.27, 0.21, ink, true);
  p.glass(x, y, 0.293, w - 0.38, head - y, screen ? 4 : 1);
  if (!f.fine) return;
  const count = Math.round((head - y) / 3.34);
  for (let i = 1; i <= count; i++)
    p.box(x, y + ((head - y) * i) / count, 0.371, w - 0.22, 0.131, 0.146, screen ? iron : ash);
  if (paired) {
    for (const side of [-1, 1]) {
      archTrim(p, x + side * (r / 2 - 0.026), head, 0.385, r * 0.451, r * 0.817, 0.16, ash, true);
      p.box(x + side * r * 0.494, y, 0.39, 0.092, head - y, 0.157, iron);
    }
    disk(p, x, head + rise * 0.771, 0.428, r * 0.269, ink);
    disk(p, x, head + rise * 0.771, 0.44, r * 0.18, ash);
  }
  p.box(x, y, 0.38, 0.29, head - y + 0.44, 0.26, screen ? iron : rock);
}

function cross(p, x, y, z, size, color = iron) {
  p.box(x, y, z, 0.063 * size, size, 0.071 * size, color);
  p.box(x, y + size * 0.641, z, size * 0.592, 0.065 * size, 0.068 * size, color);
}

function landing(f, p, x, width, depth, top, rails) {
  const back = 1.16,
    run = depth - back;
  const g = ground(f, x, depth),
    rise = top - g;
  const k = Math.max(3, Math.round(rise / 0.59));
  const y = Math.min(g - 1.29, top - 0.61);
  for (let j = 0; j < k; j++) {
    const v = top - (rise * j) / k;
    p.box(x, y, back + ((j + 0.5) * run) / k, width, v - y, run / k + 0.012, granite);
    if (f.fine) p.box(x, v - 0.14, back + ((j + 1) * run) / k, width + 0.06, 0.14, 0.16, stone);
  }
  for (const u of rails) {
    p.box(
      u,
      (top + g) / 2 + 2.88,
      (depth + back) / 2,
      Math.hypot(run, rise),
      0.126,
      0.13,
      iron,
      Math.atan2(rise, run),
      Math.PI / 2,
    );
    for (let j = 0; j <= 3; j++)
      p.box(u, top - (rise * j) / 3, back + (j * run) / 3, 0.131, 2.92, 0.123, iron);
  }
  p.box(x, y, 0.53, width, top - y, 1.31, granite);
}

function vault(f, p, x, y, r, h, depth = 0.77) {
  const cols = stone,
    head = y + h;
  arched(p, x, head, 0.368, r, 1.59 * r, y, ink, true);
  archTrim(p, x, head, 0.41, r, 1.59 * r, 1.39, cols, true);
  archTrim(p, x, head, 0.44, r - 0.14, 1.59 * r - 0.1, 0.48, ash, true);
  archTrim(p, x, head, 0.45, r + 0.87, 1.59 * r + 0.77, 0.27, granite, true);
  for (const side of [-1, 1]) {
    for (let j = 0; j < 2; j++) {
      p.column(x + side * (r + 0.26 + j * 0.67), y, 0.48, 0.66, h, cols);
      p.box(x + side * (r + 0.26 + j * 0.67), head - 0.33, 0.52, 0.84, 0.66, 0.74, granite);
    }
    const u = x + side * r * 0.46;
    p.box(u, y, depth, 0.866 * r, h, 0.42, doorGray);
    const t = 0.277 * r;
    disk(p, u, head - h * 0.36, depth + 0.23, t, iron, 10);
    disk(p, u, head - h * 0.36, depth + 0.25, t * 0.83, 0x454e56, 10);
    disk(p, u, head - h * 0.36, depth + 0.27, t * 0.48, 0x646b6d, 10);
    archTrim(p, u, head - h * 0.36, depth + 0.28, t, 0.275 * r, 0.087, ash);
    archTrim(p, u, head, 0.48, 0.433 * r, 0.73 * r, 0.32, doorGray, true);
    if (f.fine) {
      p.box(u - side * r * 0.268, y + 2.63, depth + 0.37, 0.11, 1.82, 0.14, ink);
      for (const w of [-1, 1])
        p.box(u + w * r * 0.341, y + 0.39, depth + 0.25, 0.089, h - 0.61, 0.085, white);
      for (let i = 0; i < 3; i++) p.box(u, head - 2 * i - 0.41, depth + 0.246, 0.82 * r, 0.093, 0.09, white);
    }
  }
  const center = head + r * 0.87;
  disk(p, x, center, 0.49, r * 0.481, doorGray);
  disk(p, x, center, 0.503, r * 0.402, ink);
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    disk(p, x + r * 0.26 * Math.cos(a), center + r * 0.26 * Math.sin(a), 0.533, r * 0.114, white, 9);
  }
  p.box(x, head - 0.11, depth, r * 1.82, 0.337, 0.54, stone);
}

function sacred(f, p) {
  const { w, h, base, fine } = f;
  if (w < 4) return;
  const x = w / 2;
  if (base) {
    if (h < 6) return;
    f.kind = "wood";
    f.tone = 0x756963;
    if (fine) for (let i = 0.37; i < w; i += 1.25) p.box(i, 0, 0.13, 0.081, h, 0.18, 0x4e4542);
    metalBand(p, w, h - 0.61, 0.63, 0.91, blue);
    return;
  }
  if (f.front) {
    // The existing gable rises from ~63 ft to 86.5 ft above the
    // central aisle. The inscription is absent from this elevation.
    standingSeams(f, p, 3.81, 0x575754, (path) => path.every(([, y]) => y > 51));
    const y = ground(f, x, 10) + 4.89;
    landing(f, p, x, w - 0.92, 10.96, y, [1.44, x, w - 1.44]);
    const crown = y + 8.64;
    metalBand(p, w, crown - 0.37, 0.81, 0.91, rock);
    for (const u of [x - 7.48, x + 7.48]) {
      vault(f, p, u, y, 5.32, 8.66);
      for (const direction of [-1, 1]) {
        rail(p, u, crown + 13.51, u + direction * 7.21, crown + 5.21, 0.46, 0.44, 0.49, rock);
      }
      cross(p, u, crown + 13.51, 0.51, 2.61, stone);
    }
    for (const u of [1.31, w - 1.41]) buttress(f, p, u, 61.45, 2.26);
    // Broad arch around the triplet and inset roundel.
    archTrim(p, x, 47.81, 0.39, 15.71, 28.64, 1.49, rock, true);
    archTrim(p, x, 47.81, 0.47, 15.29, 27.93, 0.4, ash, true);
    for (const side of [-1, 1]) p.box(x + side * 16.21, 27.04, 0.11, 0.97, 20.77, 0.77, granite);
    for (let i = -1; i <= 1; i++) lancet(f, p, x + i * 9.96, 31.13, i ? 6.84 : 9.85, i ? 19.65 : 21.57, true);
    const cy = 60.91;
    disk(p, x, cy, 0.26, 5.63, rock);
    disk(p, x, cy, 0.285, 5.09, sand);
    disk(p, x, cy, 0.31, 3.91, ink);
    disk(p, x, cy, 0.348, 3.43, 0x64768a);
    if (fine) {
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        disk(p, x + 2.31 * Math.cos(a), cy + 2.31 * Math.sin(a), 0.36, 0.91, 0x515b66, 13);
        disk(p, x + 2.31 * Math.cos(a), cy + 2.31 * Math.sin(a), 0.375, 0.69, 0xb2b4be, 11);
      }
      disk(p, x, cy, 0.391, 1.22, granite, 15);
      disk(p, x, cy, 0.406, 0.91, 0x748b9c, 15);
    }
    p.box(x, 77.4, 0.113, 2.35, 5.89, 0.67, rock);
    p.glass(x, 77.66, 0.47, 1.76, 5.29, 1);
    rail(p, 0.21, 62.12, 19.2, 86.21, 0.24, 0.65, 0.91, granite);
    rail(p, 19.2, 86.21, w - 0.2, 63.63, 0.24, 0.65, 0.91, granite);
    cross(p, 19.2, 86.26, 0, 4.33);
    return;
  }
  if (h > 82) {
    const front = facing(f, 99);
    for (const u of [1.02, w - 1.02]) buttress(f, p, u, h - 2.57, 1.81);
    for (const v of [25.26, 42.82, 65.72]) metalBand(p, w, v, 0.71, 1.17, ash);
    metalBand(p, w, h - 1.46, 1.53, 1.41, patina);
    for (const side of [-1, 1]) {
      const u = x + side * w * 0.194;
      lancet(f, p, u, 45.16, 5.83, 18.76, false, true);
      lancet(f, p, u, 68.06, 5.95, 18.82, false, true);
      p.box(u, 30.26, 0.146, 2.41, 8.31, 0.39, rock);
      p.glass(u, 30.67, 0.367, 1.61, 7.56, 1);
    }
    if (front) {
      const y = ground(f, x, 6) + 4.81;
      vault(f, p, x, y, 4.78, 9.1);
      landing(f, p, x, 16.68, 7.1, y, [2.21, w - 2.21]);
    } else lancet(f, p, x, 8.49, 7.65, 14.67, true);
    return;
  }
  if (facing(f, 99) && w > 13.9 && w < 16.6 && h > 35) {
    const y = ground(f, x, 10) + 4.83;
    vault(f, p, x, y, 4.58, 8.4);
    landing(f, p, x, w - 0.21, 10.41, y, [0.93, w - 0.93]);
    lancet(f, p, x, 24.19, 4.91, 10.67);
    return;
  }
  if (w < 10) return;
  const n = interval(w, 14.2, 8.41);
  const top = Math.min(36.1, h - 1.11);
  metalBand(p, w, top, 0.61, 1.31, rock);
  metalBand(p, w, 2.21, 0.53, 1.12, ash);
  for (let j = 0; j < n; j++) {
    const a = (w * (j + 0.5)) / n;
    if (j > 0) buttress(f, p, (w * j) / n, top - 2.53, 1.56);
    lancet(f, p, a, 8.26, Math.min((w / n) * 0.59, 7.62), top - 10.35, true);
  }
}

function bostonSash(f, p, x, y, w, h, c = iron, z = 0.22) {
  p.box(x, y - 0.24, z - 0.12, w + 0.46, h + 0.51, 0.21, ink);
  p.glass(x, y, z, w, h, 1);
  p.box(x, y - 0.34, z + 0.11, w + 0.78, 0.4, 0.66, 0x775849);
  if (f.fine) {
    for (const i of [-1, 1]) p.box(x + i * w * 0.5, y, z + 0.08, 0.17, h, 0.27, c);
    p.box(x, y + h * 0.47, z + 0.067, w, 0.19, 0.21, c);
    p.box(x, y + h * 0.91, z + 0.061, w, 0.11, 0.19, c);
  }
}

function roseArch(f, p, x, width, y) {
  const r = width / 2;
  arched(p, x, y + 8.16, 0.219, r, 3.57, y - 0.29, ink);
  archTrim(p, x, y + 8.16, 0.237, r, 3.61, 1.16, mocha);
  if (f.fine) roundHead(p, x, y + 8.16, 0.279, r + 0.28, 3.61, 0.86, 0x825443, mocha, 13);
  for (const side of [-1, 1]) {
    const u = x + side * (r - 0.51);
    p.box(u, y, 0.28, 1.16, 8.31, 0.73, mocha);
    p.box(u, y + 7.61, 0.381, 1.47, 0.54, 0.97, sand);
    p.glass(u - side * 1.09, y + 1.02, 0.58, 0.91, 6.37, 1);
  }
  door(f, p, x, Math.min(width - 2.01, 6.15), 7.92, 0xd8bc8f, 0.72, y);
  p.box(x, y + 8.24, 0.39, width - 0.43, 0.36, 0.39, sand);
  if (f.fine)
    for (let i = 1; i < 6; i++)
      rail(
        p,
        x,
        y + 8.34,
        x + Math.cos((i * Math.PI) / 6) * (r - 0.53),
        y + 8.34 + 2.91 * Math.sin((i * Math.PI) / 6),
        0.457,
        0.125,
        0.13,
        white,
      );
}

function rose(f, p) {
  const { w, h, base, fine } = f;
  if (w < 5.5) return;
  if (base) {
    if (h > 4) metalBand(p, w, h - 0.74, 0.69, 0.86, 0x824332);
    if (base < 16 && h > 41) {
      // Upper bays above the low connecting wing on Thorndike.
      const n = interval(w, 7.87, 5.93);
      for (let i = 0; i < n; i++)
        for (let j = 0; j < 3; j++) {
          const x = (w * (i + 0.5)) / n,
            y = 20.48 + 14.34 * j - base;
          bostonSash(f, p, x, y, 3.48, 7.84, 0x5d4233);
          p.box(x, y + 8.19, 0.27, 4.32, 0.61, 0.53, mocha);
        }
      metalBand(p, w, 46.16 - base, 0.66, 0.93, mocha);
      metalBand(p, w, 59.09 - base, 0.91, 1.03, oxblood);
    }
    return;
  }
  if (h < 20) return;
  const chapel = h < 39 && facing(f, 99);
  const school = facing(f, 279) && w > 95;
  if (chapel) {
    f.kind = "stone";
    f.tone = 0x545857;
    metalBand(p, w, 15.31, h - 16.71, 0.26, 0x9a7951);
    const n = interval(w, 7.52, 5.29);
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) * w) / n;
      lancet(f, p, x, 4.19, 3.6, 10.7);
      lancet(f, p, x, 20.04, 4.37, 11.74);
    }
    return;
  }
  const water = Math.max(1.54, ground(f, w * 0.5) + 3.11);
  metalBand(p, w, -1.32, water + 1.32, 0.39, ash);
  metalBand(p, w, water, 0.64, 0.79, 0x765348);
  if (f.front) standingSeams(f, p, 2.91, 0x6e716b, (path) => path.every(([, y]) => y > 60));
  const pitch = (h - water - 1.41) / 4;
  const cornice = (v, row) => {
    metalBand(p, w, v, 0.79, 0.81, mocha);
    metalBand(p, w, v + 0.77, 0.41, 1.17, row ? patina : 0x834935);
    if (fine && !f.mobile) {
      const n = Math.floor(w / 0.931);
      for (let k = 0; k < n; k++) p.box((w * (k + 0.5)) / n, v - 0.39, 0.38, 0.45, 0.61, 0.72, 0x994a34);
    }
  };
  cornice(water + 3 * pitch - 0.36, false);
  cornice(h - 1.41, true);
  const n = f.front ? 4 : school ? 9 : interval(w, 10.57, 6.64);
  const atEntrance = school ? 38.48 : f.front ? 16.24 : -2;
  if (f.front || school) {
    const bottom = ground(f, atEntrance);
    roseArch(f, p, atEntrance, 10.24, bottom + 0.2);
    p.sign(atEntrance, bottom + 9.09, 0.52, 3.26, 0.88, f.front ? "49" : "80", null, white);
    if (f.front) roseArch(f, p, atEntrance + 11.22, 8.68, bottom + 0.2);
  }
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) * w) / n;
    const inset = (i === 0 || i === n - 1) && f.front;
    const entry = (f.front && (i === 1 || i === 2)) || (school && i === Math.floor((atEntrance * n) / w));
    const paired = (school || inset) && w / n >= 9.2;
    if (inset) p.box(x, water, 0.113, w / n - 0.52, h - water - 0.72, 0.49, 0xa25742);
    const z = inset ? 0.51 : 0.228;
    for (let j = entry ? 1 : 0; j < 4; j++) {
      const y = water + pitch * j + 2.29;
      const width = Math.min(3.69, (w / n) * 0.58),
        height = Math.min(8.12, pitch - 4.24);
      if (height < 2) continue;
      const count = paired ? 2 : 1;
      for (let k = 0; k < count; k++)
        bostonSash(f, p, x + (k + 0.5 - count * 0.5) * 4.43, y, width, height, 0x523932, z);
      if (inset || j === 0) {
        const r = paired ? 4.58 : 2.36;
        arched(p, x, y + height + 0.24, z - 0.08, r, 1.08, y + height + 0.14, mocha);
        archTrim(p, x, y + height + 0.23, z + 0.08, r, 1.12, 0.46, 0x714937);
      } else {
        p.box(x, y + height + 0.26, z, width + (paired ? 5.21 : 0.73), 0.73, 0.49, 0x724738);
        if (school) p.box(x, y + height + 0.28, z + 0.11, 0.74, 1.11, 0.44, 0x844334);
      }
      if (fine && !school && w / n > 9.77) {
        p.box(x + (w / n) * 0.419, y - 0.22, 0.189, 0.27, height + 0.61, 0.33, oxblood);
        p.box(x + (w / n) * 0.419, y + height + 0.29, 0.26, 0.84, 0.33, 0.41, mocha);
      }
    }
  }
}

function putnam(f, p) {
  const { w, h, base, fine } = f;
  if (w < 5) return;
  if (base) {
    if (base > 49 && base < 54 && h < 10.68) {
      f.kind = "wood";
      f.tone = white;
      ribbon(f, p, w / 2, 0.94, w - 1.16, h - 1.76, Math.round(w / 3.7), 1, iron);
      metalBand(p, w, h - 0.47, 0.52, 0.91, white);
    }
    return;
  }
  if (h < 20) return;
  const east = facing(f, 99) && w > 37.4 && w < 38;
  const gable = f.front || east;
  if (f.front) {
    standingSeams(f, p, 3.64, 0x72726c, (path) => path.every(([, y]) => y > 50));
    // One dormer over the east return has no continuous frame. The
    // four measured vertices range from x=-19 to -7 at z=-3.
    p.box(-13, 51.96, -2.91, 11.99, 7.82, 0.38, white);
    ribbon(f, p, -13, 52.87, 10.72, 5.79, 3, 1, iron, -2.61);
    p.box(-13, 59.41, -2.79, 12.41, 0.38, 0.74, white);
  }
  const x = w / 2;
  metalBand(p, w, 0.27, 1.04, 0.62, mocha);
  metalBand(p, w, 6.18, 0.56, 0.77, mocha);
  metalBand(p, w, h - 2.02, 1.27, 0.81, oxblood);
  metalBand(p, w, h - 0.81, 0.78, 1.47, 0x583e37);
  if (fine) for (let i = 1; i < w; i += 1.07) p.box(i, h - 2.77, 0.38, 0.48, 1.23, 0.67, 0x8e4a38);
  const n = interval(w, 9.62, 6.7);
  const levels = h < 40 ? 2 : 3;
  const pitch = (h - 9.02) / levels;
  for (let j = 0; j < levels; j++) {
    const y = 8.05 + pitch * j;
    metalBand(p, w, y + pitch - 0.75, 0.36, 0.69, mocha);
    for (let k = 0; k < n; k++) {
      const a = (w * (k + 0.5)) / n;
      if (f.front && j === 0 && k === 1) {
        const v = ground(f, a);
        door(f, p, a, 5.65, 8.61, iron);
        arched(p, a, v + 8.83, 0.483, 3.24, 2.82, v + 8.78, ink);
        archTrim(p, a, v + 8.83, 0.531, 3.24, 2.82, 0.79, mocha);
        p.sign(a, v + 9.38, 0.591, 3.43, 0.89, "86", null, white);
        continue;
      }
      const step = Math.min(4.45, w / n - 1.61);
      bostonSash(f, p, a, y, step, pitch - 5.05);
      if (j < 2) {
        const spring = y + pitch - 4.81;
        arched(p, a, spring, 0.193, step * 0.53, 2.34, spring - 0.17, 0x914730);
        archTrim(p, a, spring, 0.254, step * 0.53, 2.34, 0.54, 0x754031);
        if (fine) roundHead(p, a, spring, 0.276, step * 0.523, 2.29, 0.54, mocha, oxblood, 9);
      }
      if (fine) p.box(a, y + 0.21, 0.337, 0.14, pitch - 5.3, 0.192, ink);
      if (j === 0) ribbon(f, p, a, 1.61, 3.62, 2.29, 2, 1, iron);
    }
  }
  if (gable) {
    const crest = east ? 18.5 : 14.8,
      Y = east ? 70.2 : 66.5;
    for (const side of [-1, 1]) {
      rail(p, crest, Y - 0.22, side < 0 ? 0 : w, 51.03, 0.37, 0.64, 1, oxblood);
      bostonSash(f, p, x + side * 2.12, 52.78, 3.71, 5.44);
    }
    archTrim(p, x, 58.47, 0.238, 4.29, 3.41, 0.63, mocha);
    p.box(crest, Y - 0.81, 0.32, 1.09, 1.41, 0.87, mocha);
  }
}

const reds = [0x9c3835, 0xab3e37, 0xab342d, 0x922c24, 0x972322, 0x732724];
function truman(f, p) {
  const { w, h, base, fine } = f;
  if (w < 4) return;
  if (base || h > 80) {
    const z = base ? 0 : 73.61;
    p.box(w * 0.5, z, 0.116, w, h - z, 0.33, 0x80463d);
    if (base) return;
  }
  const east = facing(f, 100),
    west = facing(f, 280);
  const projecting = (east || west) && w > 9.44 && w < 10.62;
  const red = projecting ? 0xc1563e : 0x9d3833;
  metalBand(p, w, -2.81, 5.86, 0.41, granite);
  const blank = !east && !west;
  if (blank || projecting) {
    f.tone = red;
    if (fine && w > 6) {
      const n = Math.ceil(w / 5.96);
      for (let j = 0; j < 22; j++) {
        const y = 3.24 + j * 3.13;
        for (let i = 0; i < n; i++)
          p.box(
            (w * (i + 0.5)) / n,
            y,
            0.044,
            w / n - 0.044,
            3.076,
            0.137,
            projecting
              ? j % 3 === 0
                ? 0xbd5040
                : 0xc3583f
              : reds[(3 * i + j * j + Math.floor(y)) % reds.length],
          );
      }
    }
  }
  if (f.front) {
    const center = 2.68;
    door(f, p, center, 4.38, 8.21, iron);
    shade(p, center, 9.11, 5.25, 5.81, 0x84332a, coal);
    p.sign(center, 8.83, 5.83, 3.82, 0.81, "25", coal, white);
    p.apron([
      [0.46, 0],
      [5.22, 0],
      [5.22, 23.44],
      [10.31, 28.97],
      [10.31, 30.12],
      [0.46, 30.12],
    ]);
  }
  if (blank && w < 9.07) return;
  const count = (w > 15 && east) || (w > 16 && west) ? 2 : 1;
  for (let j = f.front ? 1 : 0; j < 8; j++) {
    const y = j === 0 ? 3.12 : 12.39 + (j - 1) * 8.56;
    if (blank) {
      if (w > 13.8 && !facing(f, 190)) ribbon(f, p, w - 2.8, y, 1.91, 5.14, 1, 1, iron, 0.229);
      continue;
    }
    for (let i = 0; i < count; i++) {
      const x = ((i + 0.5) * w) / count;
      if (f.front && x < 6 && j > 0) continue;
      const b = projecting ? w - 1.18 : Math.min(4.36, w / count - 1.04);
      ribbon(f, p, x, y, b, 5.31, projecting ? 3 : 1, 1, coal, 0.29);
      if (fine) {
        p.box(x, y - 0.25, 0.26, b + 0.48, 0.32, 0.61, coal);
        p.box(x, y + 3.81, 0.361, b, 0.153, 0.117, coal);
      }
    }
  }
}
