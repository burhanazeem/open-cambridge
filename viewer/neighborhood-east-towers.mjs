// Two skyline studies from the October 2026 footprint layer. Neither has
// a matched height record. The design elevations, colors and source dates
// used to interpret these particular plans are in NEIGHBORHOOD-EAST.md.
import {
  coal,
  iron,
  ink,
  zinc,
  nickel,
  white,
  granite,
  sand,
  site,
  door,
  facing,
  ground,
  metalBand,
  paving,
  ribbon,
  shade,
  curtain,
  lobby,
  turnPen,
} from "./neighborhood-east-joinery.mjs";
export const towers = {
  17975: site("591-5", "121 Broadway · residential tower", "glass", 0x4d5d67, 37, 227.3, "residential", {
    frontWidth: 52.8,
    sourceHeight: null,
    height: 391.6,
    peak: 430,
    roof: 0x6a6964,
  }),
  17977: site("620-4", "585 Kendall · The Platform", "glass", 0x394a55, 16, 99.7, "lab", {
    frontWidth: 108.4,
    platform: true,
    sourceHeight: null,
    height: 26.36,
    peak: 292.5,
    roof: 0x615951,
    minW: 1,
  }),
};

// Counterclockwise around local walls looking outward. Each transformed
// edge gets a pen with the original owner, including its glass normals.
export function perimeter(p, plan, callback) {
  for (let i = 0; i < plan.length; i++) {
    const a = plan[i],
      b = plan[(i + 1) % plan.length];
    const dx = b[0] - a[0],
      dz = b[1] - a[1];
    const span = Math.hypot(dx, dz);
    const turn = Math.atan2(-dz, dx);
    const q = turnPen(p, a[0], 0, a[1], turn);
    const side = (base, top, paint, d = 0) => {
      const x = d * Math.sin(turn),
        z = d * Math.cos(turn);
      p.form(
        [
          [a[0] + x, base(a), a[1] + z],
          [b[0] + x, base(b), b[1] + z],
          [b[0] + x, top(b), b[1] + z],
          [a[0] + x, top(a), a[1] + z],
        ],
        0,
        paint,
        Math.abs(dx) > Math.abs(dz) ? "wall" : "side",
      );
    };
    callback(q, span, side, a, b, i);
  }
}
export function slab(p, plan, y, color) {
  p.form(
    plan.map((a) => [a[0], y(a), a[1]]),
    0,
    color,
    "plan",
  );
}

const bronze = 0x967453,
  trim = 0x5c4736;
const skyTop = [
  [1, -4],
  [50, -4],
  [62, -21],
  [27, -131],
  [-82, -100],
  [-75, -63],
  [-42, -30],
  [-14, -6],
];

function lantern(f, p, h, peak) {
  // The ribbed screen follows the slope of the long east wall. A second,
  // smaller dark penthouse recedes from the pale bronze upper rim.
  const level = peak - 11.93;
  const edge = skyTop.map(([a, b]) => [a * 0.73 - 2, b * 0.73 - 17.38]);
  const distant = f.dist > (f.mobile ? 345 : 513);
  for (const [plan, y, Y, c] of [
    [skyTop, h - 0.18, level, 0x735841],
    [edge, level - 0.07, peak, 0x5b5950],
  ]) {
    slab(p, plan, () => Y, 0x706f67);
    perimeter(p, plan, (q, w, side) => {
      side(
        () => y,
        () => Y,
        c,
      );
      if (distant) return;
      metalBand(q, w, Y - 1.08, 1.08, 0.98, bronze);
      const n = Math.ceil(w / (y < h ? 3.95 : 6.21));
      for (let i = 0; i < n; i++)
        q.box(((i + 0.5) * w) / n, y, 0.32, 0.55, Y - y, 0.91, y < h ? 0xb09771 : 0x787567);
    });
  }
}

function residence(f, p, study) {
  const { w, h, front, mobile, fine } = f;
  if (front) lantern(f, p, h, study.peak);
  if (f.dist > (mobile ? 458 : 661)) return true;
  const distant = !fine && (mobile || f.dist > 342);
  const entrance = facing(f, 255.7, 1.01) && w > 10;
  const street = front || facing(f, 258, 48);
  const top = 22.67;
  const pier = 0x69513e;
  if (entrance) {
    lobby(f, p, w * 0.5, w - 0.28, top, "121", coal, trim, 7.11, 4);
    paving(p, w * 0.5, w - 0.16, 24.17);
  } else {
    curtain(f, p, 0.08, w - 0.16, 0, top, 2, 4.31, { frame: iron, sill: 0.66, kind: street ? 1 : 4 });
    if (front) {
      door(f, p, 31.86, 8.13, 9.73, coal, 0.83);
      paving(p, 29.79, 33.82, 13.61);
      // Thin bronze suspension rods above a sheltered glazed porch.
      shade(p, w * 0.5, 12.73, w, 10.42, 0x6e5742, trim);
      for (let i = 0; i < 5; i++) {
        p.box(3.14 + i * 11.64, 12.84, 9.67, 0.13, 9.61, 0.13, bronze);
        if (fine) p.box(3.14 + i * 11.64, 12.41, 5.24, 0.45, 0.38, 10.33, pier);
      }
      p.sign(31.86, 10.26, 0.994, 7.88, 2.31, "121", null, white);
      if (fine) {
        const y = ground(f, 6.41, 5.63);
        p.box(6.41, y - 0.68, 5.63, 10.36, 2.23, 3.07, 0x8c8073);
        p.box(6.41, y + 1.52, 5.63, 9.73, 0.14, 2.56, 0x6d8584);
        for (let i = 0; i < 7; i++) p.box(6.41, y + 1.69, 4.79 + i * 0.275, 10.15, 0.101, 0.148, 0x896041);
        p.apron([
          [0.31, 0],
          [12.87, 0],
          [12.87, 8.24],
          [0.31, 8.24],
        ]);
      }
    }
  }
  if (w < 3.1) return true;
  metalBand(p, w, top - 0.51, 1.17, 2.61, trim);
  metalBand(p, w, top + 0.64, 0.41, 2.77, bronze);
  const n = Math.max(1, Math.round(w / 5.4));
  const cell = w / n,
    rise = (h - top) / 36;
  for (let j = 0; j < 36; j++) {
    const y = top + j * rise;
    const louver = j === 0 || j === 14 || j === 27;
    // On a phone and at a distance, keep the same floor rhythm with
    // fewer, wider reflective planes on the upper part of the shaft.
    const panes = distant || (mobile && j > 7) ? Math.ceil(n / 2) : n;
    for (let i = 0; i < panes; i++)
      p.glass(
        ((i + 0.5) * w) / panes,
        y + 1.67,
        0.218,
        w / panes - 0.17,
        rise - 1.84,
        (i + j * 3) % 7 < 2 ? 4 : 5,
      );
    if (louver || (!distant && w > 9))
      p.box(w * 0.5, y, 0.167, w, louver ? 1.61 : 0.88, 0.38, louver ? trim : 0x4f5960);
    if (fine && !mobile && j < 7) metalBand(p, w, y + 8.07, 0.11, 0.47, 0x596369);
  }
  for (let i = 0; i <= n; i++) {
    const x = i * cell;
    const strong = i % 2 === 0 || i === n;
    if (!strong && distant) continue;
    p.box(
      x,
      top + 0.29,
      strong ? 0.73 : 0.29,
      strong ? 0.71 : 0.17,
      h - top - 0.29,
      strong ? 1.69 : 0.39,
      strong ? trim : iron,
    );
    if (strong) {
      p.box(x + 0.24, top + 0.25, 1.43, 0.26, h - top - 0.25, 0.48, bronze);
      if (!distant) p.box(x - 0.16, top + 0.25, 1.58, 0.31, h - top - 0.25, 0.21, 0xb69973);
      if (i < n && !distant && jamb(f, x)) p.box(x, -0.71, 0.26, 0.53, top + 0.81, 0.71, pier);
    }
  }
  if (street && w >= 11 && !front && !distant) {
    for (let j = 2; j < 36; j += 3) {
      const x = w * 0.5,
        y = top + j * rise;
      p.box(x, y, 2.27, w - 0.49, 0.63, 4.81, trim);
      p.box(x, y + 0.54, 4.49, w - 0.72, 2.54, 0.17, 0x6a7878);
      p.box(x, y + 3.08, 4.46, w - 0.29, 0.11, 0.213, bronze);
      for (const s of [-1, 1]) p.box(x + s * (w * 0.5 - 0.44), y + 0.61, 2.54, 0.16, 2.51, 3.97, iron);
    }
  }
  metalBand(p, w, h - 1.42, 1.42, 1.93, bronze);
  return true;
}
function jamb(f, x) {
  if (f.front) return Math.abs(x - 31.86) > 5.1;
  return !facing(f, 255.7, 1.01);
}

// East is the short face overlooking Kendall. The north/south curves
// follow a simplification of the actual ground polygon in that frame.
// Offset the individual tiers, keeping the terrace exposed at each step.
const arc = [
  [1, -0.35],
  [106, -0.35],
  [112.7, -1.52],
  [117.74, -5.67],
  [120.71, -12.93],
  [126.35, -49.46],
  [131.17, -80.61],
  [135.6, -152.52],
  [136.24, -187.29],
  [135.16, -214.57],
  [130.25, -283.36],
  [128.93, -291.37],
  [126.09, -296.54],
  [121.47, -299.56],
  [25.42, -323.54],
  [18.35, -324.12],
  [14.64, -322.25],
  [11.17, -317.26],
  [-3.17, -261.13],
  [-10.85, -236.74],
  [-17.03, -211.92],
  [-21.59, -185.55],
  [-23.52, -166.48],
  [-22.31, -143.66],
  [-18.17, -111.21],
  [-9.08, -12.41],
  [-7.44, -6.31],
  [-4.47, -1.89],
];
function offset(level) {
  return arc.map(([x, z]) => {
    if (!level) return [57.2 + (x - 57.2) * 0.993, -162 + (z + 162) * 0.994];
    const t = Math.min(1, Math.max(0, -z / 322));
    if (level === 1) return [59.2 + (x - 57.2) * 0.921 - 5.12 * t, -11.91 + z * 0.946];
    return [51.5 + (x - 57.2) * 0.811 + 11.2 * t, -19.45 + z * 0.873];
  });
}
// The proposed terraces rise about one laboratory bay from west to
// east. Their margins slope. Floor plates behind the fins stay level.
function sill(level) {
  return ([, z]) => [26.21, 113 + (z * 15.5) / 324, 205 + (z * 15.5) / 324, 292.5][level];
}
const tileColors = [
  [0xbd542f, 0xc25f3b, 0xd17d49, 0xb96145, 0xa65f50, 0xbb6f51],
  [0xa27967, 0xab8269, 0x998579, 0x828985, 0x7c9394, 0x72929f],
  [0x477e91, 0x5f8892, 0x468198, 0x45829f, 0x5889a3, 0x467389],
];
// A deep projecting pleat with its opposite, more oblique side darker.
// Split the relief into short tile courses on the nearest tier and
// coalesce groups upstairs or in mobile views.
function fin(q, x, y, Y, d, upper, level, index, segments) {
  const n = segments ? Math.max(2, Math.round((Y - y) / (upper ? 7.83 : 4.48))) : 3;
  const wide = upper ? 0.77 : 0.973;
  for (let k = 0; k < n; k++) {
    const bottom = y + (k * (Y - y)) / n;
    const height = (Y - y) / n;
    const c = Math.min(5, Math.floor((k * 6) / n));
    const offset = index % 3 === 1 ? 1 : 0;
    const tone = tileColors[level][Math.min(5, c + offset)];
    q.box(x, bottom, d * 0.47, wide, height - (segments ? 0.109 : 0.024), d, tone, 0, 0.178);
  }
}
function fans(f, p, level) {
  const plan = offset(level),
    low = sill(level),
    high = sill(level + 1);
  const floor = level === 0 ? 26.4 : level === 1 ? 97.46 : 189.44;
  const cap = level === 0 ? 113 : level === 1 ? 205 : 252.1;
  const rise = (cap - floor) / (level === 0 ? 5 : level === 1 ? 6 : 4);
  const far = f.dist > (f.mobile ? 437 : 608);
  const detail = f.dist < (f.mobile ? 172 : 328);
  const close = detail && !f.mobile && level === 0;
  const top = level === 2;
  // Recess the mechanical roof within the parapet and suggest a small
  // set of air-handling units below its silhouette.
  slab(p, plan, top ? () => 286.3 : high, top ? 0x777b77 : 0x7f8582);
  if (top && !far) {
    for (let i = 0; i < 4; i++) {
      const x = 52.81 + i * 1.86,
        z = -77.32 - 48.31 * i;
      p.box(x, 286.21, z, 63.41, 2.6, 30.61, 0x8d928d);
      p.box(x, 288.8, z, 60.84, 1.81, 27.6, 0x9ca09c);
      for (const s of [-1, 1]) {
        p.column(x + s * 17.12, 290.59, z, 19.38, 0.68, 0x858b88);
        p.column(x + s * 17.12, 291.26, z, 17.57, 0.38, 0x585f60);
        p.column(x + s * 17.12, 291.63, z, 4.16, 0.42, 0x969994);
      }
    }
  }
  perimeter(p, plan, (q, w, side, a, b, i) => {
    const bottom = Math.max(low(a), low(b)),
      limit = Math.min(high(a), high(b));
    side((v) => low(v) - 0.19, high, level === 0 ? 0x553f35 : 0x485b64);
    if (far) return;
    if (level < 2) side((v) => high(v) - 1.03, high, 0xb0b6ae, 0.33);
    if (level === 2) {
      q.box(w * 0.5, cap, 0.176, w, limit - cap - 0.35, 0.48, 0x5d777e);
      if (detail && w > 18)
        for (let k = 0; k < 16; k++) q.box(w * 0.5, cap + 1.67 + k * 2.35, 0.44, w, 0.41, 0.36, 0x78949b);
    }
    const n = Math.max(1, Math.round(w / 6.98)),
      cell = w / n;
    const stayClear = level === 0 && (i === 24 || i === 25 || i === 0);
    const start = stayClear ? 58.07 : bottom;
    if (stayClear) {
      curtain(f, q, 0, w, 26.18, 31.83, 2, 6.22, {
        sill: 0.51,
        frame: 0x788483,
        fin: detail ? 1.82 : 0,
        finEvery: 1,
        finColor: 0x788888,
        kind: 5,
      });
    }
    for (let j = 0; j < (level === 0 ? 5 : level === 1 ? 6 : 4); j++) {
      const y = floor + j * rise;
      const s = Math.max(y + 2.09, start + 0.18),
        e = Math.min(y + rise - 0.18, limit - 1.15);
      if (e - s < 1.12) continue;
      for (let k = 0; k < n; k++) q.glass((k + 0.5) * cell, s, 0.193, cell - 0.31, e - s, 5);
      if (detail && w > 14) q.box(w * 0.5, s - 0.31, 0.258, w, 0.26, 0.4, 0x819494);
    }
    for (let k = 0; k < n; k++) {
      const x = k * cell + 0.41;
      const point = [0, a[1] + (b[1] - a[1]) * (k / n)];
      const y = stayClear ? 58.04 : low(point);
      const Y = high(point) - 0.4;
      const depth = level === 0 ? 1.98 : level === 1 ? 1.68 : 1.33;
      fin(q, x, y, Y, depth, level > 0, level, k + i, close);
      if (detail) q.box(x + 0.38, y, 0.27, 0.29, Y - y, 0.48, 0x3b4f57);
    }
    if (level < 2 && detail)
      side(
        (v) => low(v) + 0.14,
        (v) => low(v) + 0.99,
        0x857060,
        0.92,
      );
  });
  // A lip sits just inside the terrace edge rather than spanning across
  // setbacks. The half-level jog is visible in oblique street views.
  if (level < 2 && !far) {
    perimeter(p, plan, (q, w, side) => {
      side(high, (v) => high(v) + 2.41, 0x667d85, -0.68);
      side(
        (v) => high(v) + 2.41,
        (v) => high(v) + 2.56,
        0xb2bbbb,
        -0.68,
      );
    });
  }
}
function platform(f, p) {
  const { w, h, front, fine } = f;
  const doorFace = facing(f, 184.4) && w > 100;
  const third = facing(f, 293.55) && w > 90;
  const service = facing(f, 8, 10) && w > 38;
  if (front) for (let i = 0; i < 3; i++) fans(f, p, i);
  if (f.dist > (f.mobile ? 411 : 546)) return true;
  const copper = 0xaf5f39;
  if (service) {
    f.kind = "metal";
    f.tone = 0x595d59;
    const n = Math.max(1, Math.round(w / 19.41));
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) * w) / n;
      p.box(x, 0.14, 0.14, w / n - 2.06, 15.47, 0.53, 0x494c49);
      if (fine && !f.mobile)
        for (let k = 0; k < 17; k++) p.box(x, 0.19 + k * 0.84, 0.429, w / n - 2.27, 0.11, 0.17, 0x686964);
    }
    metalBand(p, w, 16.14, 0.73, 1.46, iron);
    metalBand(p, w, h - 0.82, 0.88, 1.27, copper);
    return true;
  }
  const center = doorFace ? 74.06 : front ? 61.11 : third ? 70.41 : null;
  const frame = 0x657375;
  const L = doorFace ? 37.19 : front ? 29.69 : 24.52;
  const options = { frame, kind: 5, sill: 0.79, fin: fine ? 1.73 : 0, finEvery: 1, finColor: 0x6a8185 };
  if (center) {
    curtain(f, p, 0, center - L * 0.5, 0, h, 2, 6.21, options);
    curtain(f, p, center + L * 0.5, w - center - L * 0.5, 0, h, 2, 6.21, options);
    const shadeDepth = doorFace ? 12.13 : 8.76;
    lobby(f, p, center, L, h, front ? "585" : third ? "330" : null, iron, copper, shadeDepth, 5);
    const label = doorFace ? "THE PLATFORM" : front ? "585 KENDALL" : "330 THIRD";
    const y = ground(f, center) + 9.16 + 0.28 + 1.52;
    p.box(center, y - 0.14, shadeDepth, L + 0.61, 2.03, 0.49, coal);
    p.sign(center, y, shadeDepth + 0.27, L - 1.46, 1.76, label, null, white);
    if (doorFace) paving(p, w * 0.5, w - 0.11, 23.41);
    if (third) paving(p, w * 0.5, w - 0.11, 26.39);
    if ((third || doorFace) && fine) {
      // Low paired slatted benches outside the public commons.
      for (const x of [11.77, 34.54]) {
        const t = ground(f, x, 9.18);
        p.box(x, t - 0.33, 9.18, 10.61, 1.58, 2.23, 0x7d776b);
        for (let i = 0; i < 7; i++)
          p.box(x, t + 1.22, 8.09 + i * 0.37, 11.26, 0.21, 0.312, i % 3 ? 0x8e5f39 : 0xa86d3c);
      }
    }
    if (fine) {
      for (let k = 0; k < 7; k++)
        p.box(center + (L * (k - 3)) / 7, y - 0.13, shadeDepth * 0.49, 0.172, 0.317, shadeDepth - 0.12, iron);
      for (const s of [-1, 1]) {
        p.box(center + s * 0.451 * L, y + 0.22, shadeDepth - 0.74, 0.17, h - y - 0.43, 0.16, 0xa59d86);
        p.box(center + s * 0.451 * L, h - 0.79, shadeDepth * 0.496, 0.41, 0.47, shadeDepth - 0.14, 0x6c7777);
        p.box(center + s * 0.454 * L, 0.01, 0.74, 0.87, h - 0.11, 1.36, copper);
      }
    }
  } else curtain(f, p, 0, w, 0, h, 2, 6.32, options);
  metalBand(p, w, h - 0.75, 0.74, 1.24, 0x8e674d);
  return true;
}

export function drawTowers(f, p, study) {
  return f.row === 17975 ? residence(f, p, study) : platform(f, p);
}
