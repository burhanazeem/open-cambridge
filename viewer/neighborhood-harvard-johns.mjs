// The Chapel is a complete City mesh. The gable and drum, not the parcel
// center or the street line, determine the panes, roof bands and louvers.
import {
  at,
  close,
  pair,
  centres,
  offset,
  panel,
  stair,
  archTrim,
  arched,
  disk,
  rail,
  granite,
  black,
  ledge,
  doorway,
} from "./neighborhood-harvard-joinery.mjs";
import { lancet } from "./neighborhood-harvard-chapel.mjs";

const wall = 0x92816e,
  lightStone = 0xcdb498,
  returnStone = 0xa08b76,
  ash = 0x453935,
  cap = 0xb39980;
export const johns = {
  8355: {
    id: "288-15",
    name: "St. John’s Memorial Chapel",
    tone: wall,
    kind: "stone",
    use: "academic",
    bearing: 186.51,
    frontWidth: 20.58,
    upper: true,
    section: true,
    floors: 1,
    blank: true,
    roof: 0x505052,
    seams: true,
    minH: 4,
  },
};

// Shallow random rubble. Short, offset courses and small split ends make
// the stone joints legible without creating a box for every stone.
const stone = [0x8d7964, 0xad987e, 0x807460, 0xa68a78, 0xa9977c, 0x847560, 0x97866d];
export function ledgestone(f, p, left, right, y, h, z = 0.039, rake = 0, colors = stone) {
  if (!f.fine || right - left < 1.24 || h < 0.43) return;
  let state = (Math.round((left + y * 1.04 + right * 0.56) * 4713) ^ f.row) >>> 0;
  const roll = () => (state = (Math.imul(16807, state) + 47) >>> 0) / 4294967296;
  const t = f.mobile || f.dist > 124 ? 1.68 : 1;
  for (let r = y; r < y + h - 0.419;) {
    const rise = Math.min(h + y - r, (0.567 + 0.644 * roll()) * t);
    const slope = (r + rise - y) * rake;
    const end = right - slope;
    for (let a = left + slope; a < end - 0.5;) {
      const span = Math.min(end - a, (1.292 + 2.181 * roll()) * t),
        s = Math.min(0.213, span * 0.228);
      const c = colors[Math.floor(roll() * colors.length)];
      if (roll() < 0.789)
        p.form(
          [
            [a, r + 0.063],
            [a + span - s, r + 0.061],
            [a + span - 0.051, r + rise * 0.42],
            [a + span - 0.068, r + rise - 0.062],
            [a + s, r + rise - 0.064],
            [a, r + rise * 0.613],
          ],
          z,
          c,
        );
      a += span;
    }
    r += rise;
  }
}

function rose(p, x, y, z, r, tone = lightStone) {
  disk(p, x, y, z, r, tone, 48);
  disk(p, x, y, z + 0.013, r * 0.844, 0x313035, 48);
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const u = x + Math.sin(a) * r * 0.518,
      v = y + Math.cos(a) * r * 0.518;
    disk(p, u, v, z + 0.023, r * 0.269, tone, 16);
    disk(p, u, v, z + 0.036, r * 0.184, 0x444950, 16);
  }
  disk(p, x, y, z + 0.057, r * 0.321, tone, 16);
  disk(p, x, y, z + 0.071, r * 0.217, 0x2c3640, 16);
}

function triplet(f, p, x) {
  const r = 5.236,
    bottom = 10.244,
    head = 23.472,
    rise = 7.694;
  arched(p, x, head, 0.134, r, rise, bottom, lightStone, true);
  archTrim(p, x, head, 0.163, r, rise, 0.628, returnStone, true);
  for (const [k, a] of centres(3, x, 3.258).entries()) {
    const t = k === 1 ? 24.372 : 22.841;
    arched(p, a, t, 0.218, 1.25, 2.318, bottom + 0.17, 0x282c31, true);
    archTrim(p, a, t, 0.243, 1.25, 2.318, 0.24, cap, true);
    for (const d of pair) p.box(a + 1.358 * d, bottom, 0.188, 0.218, t - bottom, 0.192, cap);
    if (f.fine)
      for (let i = 0; i < 9; i++) {
        const y = bottom + 0.177 + ((t - bottom - 0.233) * i) / 9;
        const col = [0x403941, 0x25323b, 0x3d4145, 0x4b3836, 0x38334a][(k + i) % 5];
        panel(p, a, y, 0.254, 2.175, (t - bottom - 0.233) / 9 - 0.139, col);
        if (close(f)) p.box(a, y, 0.264, 0.055, (t - bottom - 0.233) / 9, 0.041, black);
      }
  }
  for (const d of pair) {
    rose(p, x + 2.19 * d, 26.041, 0.273, 1.193);
    p.box(x + d * (r + 0.316), bottom, 0.248, 0.668, head - bottom, 0.423, lightStone);
  }
  rose(p, x, 28.309, 0.269, 1.442);
  for (const d of pair) p.box(x + d * 1.609, bottom, 0.257, 0.32, 13.71, 0.231, lightStone);
  ledge(p, x, 9.173, 11.995, 1.231, lightStone, 0.965);
}

function west(f, p) {
  const { w, h } = f,
    x = 18.076;
  ledgestone(f, p, 0, w, 1.446, 14.273);
  ledgestone(f, p, 0, w, 15.756, 25.947, 0.037, 0.681);
  for (const d of pair) {
    const a = d < 0 ? 0.218 : w - 0.191;
    rail(p, a, 15.809, x, 41.741, 0.159, 0.746, 0.531, returnStone);
    rail(p, a, 16.12, x, 42.12, 0.344, 0.32, 0.615, ash);
    for (const k of [1.529, 8.381, 14.334]) ledge(p, x + d * 9.721, k, 6.943, 0.41, returnStone);
  }
  triplet(f, p, x);
  for (const d of pair) {
    const b = x + d * 4.691;
    p.box(b, 1.824, 0.268, 2.077, 7.51, 0.729, lightStone);
    p.box(b, 1.078, 0.36, 2.281, 0.89, 0.925, cap);
  }
  stair(f, p, x, 1.761, 11.866, 3.852, true);
  doorway(p, f, x, 1.761, 7.185, 7.13, 0x2d2624, ash, 2);
  // Wide granite step looks onto the existing stone court.
  p.apron?.(
    [
      [x - 6, 3.385],
      [x + 6, 3.385],
      [x + 6, 11.89],
      [x - 6, 11.89],
    ],
    0xcac1ae,
  );
}

// Existing spire faces are extremely steep and end up in wallPlanes
// alongside the vertical walls. Interpolate on each triangle separately,
// keeping the off-center summit and every unequal face of the drum.
function towerBands(f, p) {
  if (!f.walls) return;
  const pt = ([e, n, y]) => [(e - f.X) * f.u + (n - f.Y) * f.v, y, (e - f.X) * f.v - (n - f.Y) * f.u];
  for (const [tri] of f.walls) {
    if (!tri.some((t) => t[2] > 120)) continue;
    const [t, a, b] = tri.map(pt).sort((a, b) => b[1] - a[1]);
    if (Math.min(a[1], b[1]) < 65.9) continue;
    function along(point, h) {
      const k = (h - point[1]) / (t[1] - point[1]);
      const x = point[0] * (1 - k) + t[0] * k,
        z = point[2] * (1 - k) + t[2] * k;
      return [x + (point[0] - 10.24) * 0.008, h, z + (point[2] + 10.249) * 0.008];
    }
    const q = Math.abs(a[0] - b[0]) > Math.abs(a[2] - b[2]) ? "wall" : "side";
    for (const y of [67.226, 81.512, 97.251, 108.176, 117.774]) {
      const h = y > 107 ? 1.02 : 1.499;
      p.form([along(a, y), along(b, y), along(b, y + h), along(a, y + h)], 0, 0x744939, q);
    }
  }
}
function trimSlope(input, y, above) {
  const result = [];
  let a = input[input.length - 1];
  for (const b of input) {
    const A = above ? a[1] >= y : a[1] < y,
      B = above ? b[1] >= y : b[1] < y;
    if (A !== B) {
      const u = (y - a[1]) / (b[1] - a[1]);
      result.push([a[0] + u * (b[0] - a[0]), y, a[2] + u * (b[2] - a[2])]);
    }
    if (B) result.push(b);
    a = b;
  }
  return result;
}

// A pair of paler slate bands courses around the saddle. Clip them to
// the true pitches: the roof is not symmetric on either side of the ridge.
function slateStripes(f, p) {
  if (!f.roof) return;
  const bands = [
    [22.614, 26.831],
    [32.983, 34.573],
  ];
  if (f.fine) for (let j = 1; j <= 22; j++) bands.push([15.88 + j * 1.11, 15.952 + j * 1.11]);
  for (const tri of f.roof) {
    if (tri.some(([, , h]) => h > 42) || !tri.some(([, , h]) => h > 28)) continue;
    const path = tri.map(([X, Y, h]) => [
      (X - f.X) * f.u + (Y - f.Y) * f.v,
      h,
      (X - f.X) * f.v - (Y - f.Y) * f.u,
    ]);
    if (path.some(([x]) => x > 46.651)) continue;
    for (const [a, b] of bands) {
      if (tri.every(([, , h]) => h > b) || tri.every(([, , h]) => h < a)) continue;
      const line = b - a < 0.2;
      const ring = trimSlope(trimSlope(path, a, true), b, false);
      if (ring.length < 3) continue;
      const area = ring.reduce((v, [x, , z], i) => {
        const [u, , w] = ring[(i + 1) % ring.length];
        return v + x * w - z * u;
      }, 0);
      if (Math.abs(area) < 0.004) continue;
      p.form(
        ring.map(([x, y, z]) => [x, y + (line ? 0.113 : 0.067), z]),
        0,
        line ? 0x3e4249 : 0x797977,
        "plan",
      );
    }
  }
}

function louvers(f, p, x, y) {
  const r = 1.963,
    q = y + 7.922;
  arched(p, x, q, 0.157, r, 3.753, y, 0x241f1c, true);
  archTrim(p, x, q, 0.268, r, 3.753, 0.579, lightStone, true);
  if (f.fine) archTrim(p, x, q, 0.284, r + 0.617, 4.382, 0.237, ash, true);
  for (const d of pair) p.box(x + d * (r + 0.247), y, 0.24, 0.57, 7.964, 0.437, lightStone);
  const count = f.fine ? 11 : 6;
  for (let j = 0; j < count; j++) {
    const k = j / count;
    p.box(
      x,
      y + 0.167 + 9.6 * k,
      0.297,
      r * (k > 0.778 ? 1.521 : 1.904),
      3.581 / count,
      0.253,
      j % 3 ? 0x544e45 : 0x756958,
    );
  }
  ledge(p, x, y - 0.427, 5.367, 0.463, cap, 0.965);
}
function tower(f, p, start = 0) {
  const { w, h, base } = f,
    x = w / 2;
  ledgestone(f, p, 0, w, 0, h);
  const full = w > 16.35 || at(f, 276);
  for (const d of pair) {
    const a = x + d * (x - 1.05);
    p.box(a, start, 0.546, 1.977, 54.995 - base - start, 1.239, cap);
    p.box(a, start, 0.355, 2.489, 26.338 - base - start, 0.918, returnStone);
    if (f.fine)
      for (let k = Math.ceil((base + start) / 2.34); k < 23; k++)
        p.box(a, k * 2.34 - base, 1.171, 1.954, 0.09, 0.051, wall);
  }
  for (const a of full ? centres(2, x, w > 15 ? 6.325 : 5.219) : [x]) louvers(f, p, a, 40.144 - base);
  for (const [y, c] of [
    [37.785, returnStone],
    [54.478, ash],
    [55.202, lightStone],
  ])
    if (y > base) ledge(p, x, y - base, w + 0.425, 0.68, c, 1.334);
  if (!base) {
    for (const y of [2.592, 18.428]) ledge(p, x, y, w, 0.589, cap);
    if (f.front) {
      towerBands(f, p);
      slateStripes(f, p);
      for (const d of pair) {
        const a = x + d * 6.152;
        rail(p, a, 30.509, x, 39.206, 0.248, 0.685, 0.557, cap);
        p.box(a, 1.107, 0.477, 1.183, 29.756, 1.269, returnStone);
        p.box(a, 0.998, 0.682, 1.512, 3.277, 1.693, lightStone);
      }
      for (const y of [5.692, 22.454]) lancet(f, p, x, y, y + 4.192, 0.607, 0.979, 1);
      rose(p, x, 32.667, 0.151, 1.826, cap);
    } else if (w > 10.7) lancet(f, p, x, 22.7, 28.915, 0.622, 0.798, 1);
  }
}

function aisles(f, p) {
  const { w, h } = f,
    x = w / 2;
  ledgestone(f, p, 0, w, 1.314, h - 1.396);
  p.box(x, 0.946, 0.175, w, 0.688, 0.634, returnStone);
  ledge(p, x, h - 0.323, w, 0.356, cap);
  const count = w > 24 ? 3 : w > 16 ? 2 : 1;
  const bay = w / count;
  const screen = w > 12 && w < 13 && h > 18;
  if (w > 6 && h > 11) {
    for (const a of centres(count, x, bay)) {
      const y = screen ? 4.227 : 4.5;
      lancet(f, p, a, y, h - 4.699, screen ? 2.171 : 1.498, screen ? 3.641 : 2.866, screen ? 2 : 1);
    }
    for (const a of centres(count + 1, x, (w - 1.366) / count)) {
      p.box(a, -0.23, 0.491, 1.435, h - 2.26, 1.064, returnStone);
      p.box(a, h - 2.71, 0.588, 1.699, 0.384, 1.349, cap);
      p.box(a, 1.36, 0.782, 1.612, 1.958, 1.615, cap);
    }
  }
}

export function drawJohns(f, p) {
  if (f.row !== 8355) return false;
  if (f.front) tower(f, p);
  else if (f.base >= 58) {
    f.tone = wall;
    if (f.w > 3.75) ledge(p, f.w / 2, f.h - 0.59, f.w + 0.193, 0.352, returnStone);
  } else if (f.base > 39 && f.w > 19) {
    for (const a of centres(2, f.w / 2, 6.145)) louvers(f, p, a, 0.146);
  } else if (f.base > 20 && f.h > 31) tower(f, p);
  else if (f.base) return true;
  else if (at(f, 276.51) && f.w > 34) west(f, p);
  else if (f.h > 51) tower(f, p);
  else aisles(f, p);
  return true;
}
