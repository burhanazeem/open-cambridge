// EF and Hult, Education Circle. See NEIGHBORHOOD-EAST.md for the
// height discrepancy at 10 and the class-6 surface samples used here.
import {
  site,
  facing,
  interval,
  ground,
  paving,
  lobby,
  metalBand,
  mechanical,
  ribbon,
  curtain,
  white,
  sand,
  granite,
  coal,
  ink,
  iron,
  nickel,
  zinc,
} from "./neighborhood-east-joinery.mjs";
import { slab, perimeter } from "./neighborhood-east-towers.mjs";
import { disk } from "./district-stonework.mjs";

export const education = {
  5756: site("460-2", "Hult Center · EF I", "stone", 0xbdb4a5, 10, 215.06, "academic", {
    frontWidth: 11.8,
    upper: true,
    section: true,
  }),
  5666: site("409-7", "Education First · EF II", "metal", 0xe3e6e4, 10, 218.2, "office", {
    frontWidth: 64.27,
    seams: true,
    upper: true,
    section: true,
  }),
  3464: site("409-2", "Hult House · EF III", "metal", 0x767f80, 12, 327.83, "academic", {
    sourceHeight: 42.6,
    height: 37.2,
    peak: 159.2,
    frontWidth: 181.45,
    roof: 0x757575,
  }),
  17125: site("409-6", "North Point Maintenance Facility", "metal", 0xc9ccc8, 2, 133.5, "office", {
    frontWidth: 97.83,
  }),
};
const frost = 0xd8dfe1,
  blue = 0x5c7180;

function hultCenter(f, p) {
  const { w, h, base, fine } = f;
  if (base >= 114) {
    if (w > 45) mechanical(f, p, sand, zinc);
    return;
  }
  if (w < 5.4) return;
  // The segmented arc stands forward of both end planes and the
  // glazed bays on the two recessed levels above.
  const curve = facing(f, 215, 18) && w < 17 && base < 8 && h > 80;
  const crown = base > 90;
  if (!crown) {
    const n = interval(w, 7.42, 5.3);
    const pitch = w / n;
    for (let i = 0; i < n; i++) {
      const x = pitch * (i + 0.5);
      const size = Math.min(3.51, pitch * 0.41);
      for (let j = 0; j < 5; j++) {
        const y = 36.19 + j * 12;
        const width = pitch * 0.71;
        p.glass(x, y, 0.177, width, 7.14, 5);
        if (fine) {
          p.box(x, y - 0.09, 0.218, width + 0.32, 0.18, 0.43, zinc);
          p.box(x, y, 0.232, 0.102, 7.12, 0.135, zinc);
        }
      }
      if (facing(f, 215, 18)) {
        p.box(x, 24.55, 0.16, pitch - 0.2, 8.01, 0.34, white);
        disk(p, x, 28.51, 0.36, size, iron, 20);
        if (fine && !f.mobile)
          for (let j = -4; j <= 4; j++) {
            const dy = j * 0.19;
            p.box(x, 28.42 + size * dy, 0.411, 2 * size * Math.sqrt(1 - dy * dy), 0.141, 0.121, zinc);
          }
      }
    }
    for (const y of [24.16, 32.55, 46, 58, 70, 82, 94]) metalBand(p, w, y, 0.28, 0.42, granite);
    if (f.front) {
      lobby(f, p, w / 2, w - 0.39, 16.2, "1", coal, frost, 0);
      p.box(w / 2, 11.37, 1.19, 28.2, 11.07, 2.68, 0xb2c6ce);
      p.box(w / 2, 11.32, 2.58, 28.45, 0.44, 0.46, iron);
      p.sign(w / 2, 15.29, 2.558, 8.05, 2.42, "HULT", null, 0x1b3140);
      p.sign(w / 2, 14.12, 2.566, 13.12, 0.78, "INTERNATIONAL BUSINESS SCHOOL", null, coal);
      if (fine)
        for (let j = 0; j < 33; j++) {
          const d = (j - 16) * 0.83;
          if (Math.abs(d) < 7.8) continue;
          p.box(w / 2 + d, 11.82, 2.54, 0.077, 10.44, 0.14, nickel);
        }
      // Pass between the mapped short wall and fence, then splay out
      // to meet the existing walk around the two planted courts.
      p.apron([
        [-4, 0],
        [16, 0],
        [16, 13],
        [8.05, 17],
        [7.5, 31],
        [14.3, 57],
        [14.3, 66],
        [-1.3, 66],
        [-1.3, 57],
        [3.25, 31],
        [3.25, 17],
        [-4, 13],
      ]);
    } else curtain(f, p, 0.16, w - 0.32, 0, 22.51, 1, 5.82, { frame: iron, kind: 1, extra: true });
    if (curve) metalBand(p, w, h - 0.66, 0.65, 0.87, sand);
  }
  if (h > 100 || crown) {
    const y = crown ? 0.81 : 96.3;
    const rise = h - y - 2.64;
    const n = interval(w, 19.87, 7.24);
    for (let i = 0; i < n; i++) {
      const x = (w * (i + 0.5)) / n,
        span = w / n - 2.13;
      ribbon(f, p, x, y, span, rise, 4, 5, zinc);
      if (fine) for (let j = 1; j < 4; j++) p.box(x, y + (rise * j) / 4, 0.215, span, 0.17, 0.22, iron);
    }
    metalBand(p, w, h - 0.52, 0.52, 0.96, nickel);
  }
}

// Follow the actual facets of the atrium. Some surfaces cant outward
// enough to live in the roof collection, others are classed as walls.
function waterfall(f, p) {
  if (!f.roof || !f.walls) return;
  const local = ([a, b, y]) => [(a - f.X) * f.u + (b - f.Y) * f.v, y, (a - f.X) * f.v - (b - f.Y) * f.u];
  function panel(raw) {
    const path = raw.map(local);
    if (!path.every(([x, y, z]) => x >= 64 && x <= 185 && z >= -13.1 && y >= 3.6 && y <= 97)) return;
    const notch = path.some(([, y]) => y > 90) && path.every(([x]) => x >= 79.5 && x <= 109);
    if (!notch && !path.some(([, y, z]) => z > 1 && y > 14)) return;
    const [a, b, c] = path;
    const v = b.map((x, i) => x - a[i]),
      w = c.map((x, i) => x - a[i]);
    const nx = v[1] * w[2] - v[2] * w[1],
      ny = v[2] * w[0] - v[0] * w[2],
      nz = v[0] * w[1] - v[1] * w[0];
    const flat = Math.abs(ny) > Math.max(Math.abs(nx), Math.abs(nz));
    const projection = flat ? "plan" : Math.abs(nx) > Math.abs(nz) ? "side" : "wall";
    const len = Math.hypot(nx, ny, nz);
    if (len < 1) return;
    const sign = (Math.abs(nz) > 0.03 * len ? nz : ny) > 0 ? 1 : -1;
    const tint = flat ? 0x758994 : Math.abs(nx) > len * 0.54 ? 0x3a5360 : notch ? 0x42525b : 0x4b667a;
    const surface = [(nx * sign) / len, (ny * sign) / len, (nz * sign) / len];
    function point(x, y, d) {
      return a.map((t, i) => t + x * v[i] + y * w[i] + d * surface[i]);
    }
    p.form([point(0, 0, 0.113), point(1, 0, 0.113), point(0, 1, 0.113)], 0, tint, projection);
    if (!f.fine) return;
    // Inset the grid in barycentric coordinates. Keep all smaller
    // triangles on the same plane even at doubly pitched returns.
    for (const axis of [0, 1, 2]) {
      const d =
        axis === 0
          ? Math.hypot(...v)
          : axis === 1
            ? Math.hypot(...w)
            : Math.hypot(...v.map((x, i) => x - w[i]));
      const n = f.mobile ? 2 : Math.max(2, Math.round(d / 8));
      const at = (s, t) =>
        axis === 0 ? point(s, t, 0.18) : axis === 1 ? point(t, s, 0.18) : point(t, 1 - t - s, 0.18);
      for (let j = 0; j < n; j++) {
        if (axis === 2 && j) break;
        const q = j / n,
          r = Math.min(1, q + (j ? 0.19 : 0.48) / d);
        p.form([at(q, 0), at(q, 1 - q), at(r, 1 - r), at(r, 0)], 0, j ? 0x8f9da0 : nickel, projection);
      }
    }
  }
  for (const t of f.roof) panel(t);
  for (const [t] of f.walls) panel(t);
}

function educationFirst(f, p) {
  const { w, h, fine, base } = f;
  if (f.front) {
    waterfall(f, p);
    // Continue the horizontal bands to the edges of the fold where it
    // clips the first panes. Do not continue the bands across the notch.
    for (const [x, x2, y] of [
      [134, 143.16, 43.43],
      [120, 143.16, 57.29],
    ]) {
      ribbon(f, p, (x + x2) / 2, y, x2 - x, 7.87, Math.ceil((x2 - x) / 5.2), 5, iron);
    }
  }
  if (base > 120) {
    if (w > 48) mechanical(f, p, nickel, blue);
    return;
  }
  if (w < 6 || h < 9) return;
  if (h < 22) {
    f.tone = blue;
    if (facing(f, 256, 2)) {
      lobby(f, p, 16.82, 20.42, 14.89, "2", iron, white, 0);
      ribbon(f, p, w - 6.88, 1.14, 12.93, 13.52, 3, 1, iron);
      p.apron([
        [0, 0],
        [w, 0],
        [w, 13],
        [24, 21],
        [24, 67],
        [10, 67],
        [10, 21],
        [0, 13],
      ]);
    } else curtain(f, p, 0.22, w - 0.44, 0.13, h - 0.49, 1, 4.42, { frame: iron, sill: 0.92, kind: 1 });
    return;
  }
  const cleft = base > 90;
  if (cleft) {
    f.tone = blue;
    curtain(f, p, 0, w, 0.1, h - 0.43, 4, 5.15, { kind: 4, frame: iron, spandrel: coal, sill: 0.84 });
    return;
  }
  if (!base) {
    if (w > 30) curtain(f, p, 0.18, w - 0.36, 0.16, 23.29, 1, 6.09, { kind: 1, frame: iron, sill: 0.23 });
    for (const x of [0.66, w - 0.66]) p.box(x, 0.42, 0.58, 1.41, 23.29, 1.18, white);
  }
  for (let j = 0; j < 9; j++) {
    const y = 29.57 + j * 13.86 - base;
    if (y < 0.02 || y + 8.1 > h) continue;
    const n = interval(w, fine ? 5.17 : 9.68, 2.72);
    ribbon(f, p, w / 2, y, w - 0.17, 7.87, n, 5, iron);
    if (!fine || f.mobile) continue;
    const dy = Math.min(y - 0.12, 5.94);
    if (dy > 0.5) for (let k = 1; k < n; k++) p.box((k * w) / n, y - dy, 0.131, 0.09, dy, 0.167, zinc);
  }
  metalBand(p, w, h - 0.61, 0.61, 0.85, nickel);
  if (facing(f, 218, 1) && w > 40 && w < 42 && base > 25)
    p.sign(w * 0.47, h - 5.77, 0.36, 26, 2.94, "EF Education First", null, ink);
}

const structure = [
  [0.67, -0.62],
  [180.72, -0.62],
  [175.74, -172.82],
  [130.14, -165.74],
  [128.84, -63.79],
  [23.85, -63.66],
  [-13.77, -190.43],
  [-63.82, -183.52],
];
const plant = [
  [4, -9.53],
  [169, -9.51],
  [168.44, -54.77],
  [31, -54.93],
  [28, -49.63],
  [-8, -48.83],
];

function hultHouse(f, p, study) {
  const { w, h, front, fine, mobile } = f;
  const far = f.dist > (mobile ? 372 : 511);
  if (front) {
    // Oriented clockwise, with the open end of the U toward Education
    // Circle. The 37.2-foot parking podium still carries the full shape.
    for (const [plan, bottom, peak, paint] of [
      [structure, h - 0.19, 145.1, 0xe2e2dc],
      [plant, 144.95, study.peak, 0xb7b09e],
    ]) {
      const cap = bottom > 100;
      slab(p, plan, () => peak, cap ? 0x8a877e : 0xb8bec0);
      perimeter(p, plan, (q, side, plane, a, b, i) => {
        plane(
          () => bottom,
          () => peak,
          paint,
        );
        if (far) return;
        if (cap) {
          if (side > 24) q.box(side / 2, 149, 0.13, side - 7, 4.62, 0.37, 0x878278);
          metalBand(q, side, peak - 0.67, 0.67, 0.8, sand);
          return;
        }
        // Alternate two- and three-level fields of narrow vertical
        // glass and pale metal strips. At each belt a strip changes bay.
        const n = interval(side, 7.61, 4.78),
          step = side / n;
        const groups = [3, 2, 2, 2];
        let level = 0;
        for (let g = 0; g < 4; g++) {
          const y = bottom + level * 11.94,
            rise = groups[g] * 11.94;
          for (let k = 0; k < n; k++) {
            const x = step * (k + 0.5),
              mode = (i * 5 + k * 7 + g * 2) % 13;
            if (mode === 1 || mode === 8) continue;
            const half = mode % 2 ? 0.035 : -0.035;
            const width = mode === 4 ? step * 0.86 : step * 0.52;
            const u = x + half * step;
            q.box(u, y + 0.38, 0.121, width + 0.38, rise - 0.51, 0.31, mode < 4 ? blue : coal);
            if (fine && !mobile) {
              for (let j = 0; j < groups[g]; j++)
                q.glass(u, y + 1.18 + j * 11.94, 0.32, width, 8.74, mode < 4 ? 1 : 5);
            } else q.glass(u, y + 0.73, 0.32, width, rise - 1.42, mode < 4 ? 1 : 5);
            if (fine && !mobile && i !== 4)
              q.box(u - width / 2 - 0.13, y + 0.41, 0.381, 0.169, rise - 0.52, 0.55, white);
          }
          if (fine) metalBand(q, side, y, 0.31, 0.63, nickel);
          level += groups[g];
        }
        metalBand(q, side, peak - 0.62, 0.62, 0.77, white);
      });
    }
  }
  if (far) return;
  if (facing(f, 146.24, 0.3) && w > 47 && w < 49) {
    lobby(f, p, 38, 18.3, 14.32, "10", coal, white, 6.52);
    ribbon(f, p, 14.5, 0.71, 28, 12.03, 7, 1, iron);
    p.sign(14.4, 14.31, 0.42, 17.3, 2.49, "HULT HOUSE", null, white);
    p.apron([
      [0, 0],
      [w, 0],
      [w, 32],
      [42, 35],
      [42, 67],
      [27, 67],
      [27, 35],
      [0, 32],
    ]);
  } else {
    curtain(f, p, 0.21, w - 0.42, 0.44, 13.16, 1, 5.31, { frame: iron, kind: 1 });
  }
  const n = interval(w, 5.86, 3.15);
  for (let i = 0; i < n; i++) {
    const u = (w * (i + 0.5)) / n,
      d = w / n;
    p.box(u, 14.91, 0.32, d * 0.63, 21.94, 0.72, i % 7 === 1 ? zinc : white);
    if (fine && !mobile) p.box(u - d * 0.24, 14.91, 0.7, 0.17, 21.94, 0.38, nickel);
  }
  metalBand(p, w, 13.89, 1.05, 1.32, coal);
}

function utility(f, p) {
  const { w, h, fine } = f;
  if (w < 6) return;
  metalBand(p, w, h - 0.62, 0.62, 0.85, zinc);
  metalBand(p, w, -0.35, Math.min(h - 1.51, 15.38), 0.22, 0x514945);
  if (h > 21) {
    const n = interval(w, 12.66, 5.65);
    if (fine)
      for (let j = 1; j < n * 5; j++) p.box((w * j) / (n * 5), 15.61, 0.16, 0.098, h - 15.62, 0.31, nickel);
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) * w) / n;
      p.box(x, 16, 0.24, 3.63, 9.41, 0.48, 0x594239);
      p.glass(x, 16.5, 0.49, 2.77, 8.54, 1);
    }
  }
  if (f.front) {
    lobby(f, p, w * 0.49, 13.64, 12.3, "11", coal, iron, 1.71);
    p.sign(w * 0.49, 13.14, 0.28, 12.24, 1.05, "EDUCATION ST", null, white);
    paving(p, w * 0.49, 28, 21);
  } else if (facing(f, 223) && w > 30) {
    const n = interval(w, 23, 17.48);
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) * w) / n,
        span = (w / n) * 0.83;
      p.box(x, 0.54, 0.27, span, 12.91, 0.47, iron);
      if (fine) for (let j = 1; j <= 8; j++) p.box(x, 0.48 + j * 1.42, 0.51, span, 0.079, 0.096, zinc);
    }
  }
}
export function drawEducation(f, p, study) {
  switch (f.row) {
    case 5756:
      hultCenter(f, p);
      break;
    case 5666:
      educationFirst(f, p);
      break;
    case 3464:
      hultHouse(f, p, study);
      break;
    case 17125:
      utility(f, p);
      break;
  }
  return true;
}
