// The six shells along Sciarappa have one inherited value for the
// highest building on the block. See walk/NEIGHBORHOOD-EAST.md for
// the separate returns, the height guards and assumptions at the rear.
import {
  site,
  facing,
  interval,
  ground,
  door,
  metalBand,
  ribbon,
  turnPen,
  white,
  nickel,
  sand,
  zinc,
  iron,
  ink,
  granite,
  coal,
  oxblood,
  brass,
} from "./neighborhood-east-joinery.mjs";
import { slab, perimeter } from "./neighborhood-east-towers.mjs";
import { disk, arc, rail, archTrim, arched, roundHead } from "./district-stonework.mjs";

export const sciarappa = {
  6529: site(
    "422-2",
    "St. Francis of Assisi · former Second Baptist Church",
    "brick",
    0x984c39,
    2,
    189.14,
    "civic",
    { sourceHeight: 95.1, height: 21.6, peak: 100.5, frontWidth: 52.26, roof: 0x746966 },
  ),
  16686: site("422-6", "307–313 Cambridge Street", "brick", 0x92533e, 4, 189.16, "shop", {
    sourceHeight: 95.1,
    height: 45.58,
  }),
  16685: site("422-14", "303–305 Cambridge Street · Post Office", "brick", 0xa45940, 3, 189.3, "shop", {
    sourceHeight: 95.1,
    height: 46.6,
    peak: 48.4,
  }),
  16684: site("422-16", "293 Cambridge Street · former Courtside", "brick", 0x795145, 1, 189.2, "shop", {
    sourceHeight: 95.1,
    height: 13.64,
  }),
  16961: site("422-9", "38 Sciarappa Street", "wood", 0x9d9b91, 2, 279.25, "residential", {
    sourceHeight: 95.1,
    height: 19.7,
    peak: 25.68,
  }),
  16962: site("422-5", "36 Sciarappa and 78 Gore streets", "brick", 0x8f4a3b, 3, 279.15, "residential", {
    sourceHeight: 95.1,
    height: 30.98,
    peak: 35.15,
  }),
};

export function drawSciarappa(f, p, s) {
  switch (f.row) {
    case 6529:
      church(f, p, s);
      break;
    case 16684:
      store(f, p);
      break;
    case 16685:
    case 16686:
      shops(f, p, s);
      break;
    case 16961:
    case 16962:
      houses(f, p, s);
      break;
    default:
      return false;
  }
  return true;
}

const pale = 0xe4ded2,
  clay = 0xa05c46,
  slate = 0x514f52;
const far = (f) => f.dist > (f.mobile ? 335 : 486);

// Split the roof at the ridge and the stable. These four solids use the
// same outer ring at every LOD. The datum is the low roof on Gore.
function churchCap(f, p, s) {
  const e = 40.49;
  const top = ([x]) => e + Math.min(x, 58.2 - x) * 0.524;
  const east = [
    [52.09, -0.05],
    [52.09, -3.18],
    [58.11, -3.18],
    [58.06, -72.25],
    [29.1, -72.25],
    [29.1, -0.05],
  ];
  const west = [
    [0.18, -0.05],
    [29.1, -0.05],
    [29.1, -72.25],
    [0.19, -72.25],
  ];
  const rear = [
    [0.21, -72.25],
    [58.06, -72.25],
    [58.12, -100.82],
    [34.57, -100.88],
    [34.54, -105.76],
    [64.05, -105.77],
    [64.05, -132.76],
    [70.64, -132.76],
    [70.64, -140.46],
    [1.73, -140.46],
    [1.37, -73.95],
    [0.21, -73.91],
  ];
  for (const pack of [east, west, rear]) {
    const roof = pack === rear ? () => 41.1 : top;
    perimeter(p, pack, (_q, _span, side, a, b) => {
      const front = a[1] === -0.05 && b[1] === -0.05;
      if (front)
        side(
          () => s.height - 0.16,
          () => e,
          clay,
        );
      else side(() => s.height - 0.16, roof, 0x97553f);
      if (front) side(() => e, roof, 0x9c4438);
    });
    slab(p, pack, roof, pack === rear ? 0x796e69 : slate);
  }
  // Square shaft and four-sided cap over the white-banded belfry.
  const x = 55.87,
    z = -9.12,
    r = 5.61,
    crest = 95.69;
  p.box(x, s.height - 0.21, z, 2 * r, 88.52 - s.height, 2 * r, 0x9e5c47);
  for (const y of [44.61, 56.9, 68.6, 72.21, 86.7, 87.46])
    p.box(x, y, z, 11.76, 0.58, 11.76, y > 68 ? 0xb29b82 : oxblood);
  const ring = [
    [x - r, z + r],
    [x + r, z + r],
    [x + r, z - r],
    [x - r, z - r],
  ];
  for (let i = 0; i < 4; i++)
    p.form(
      [
        [ring[i][0], 87.97, ring[i][1]],
        [ring[(i + 1) % 4][0], 87.97, ring[(i + 1) % 4][1]],
        [x, crest, z],
      ],
      0,
      slate,
      "plan",
    );
  p.box(x, crest - 0.28, z, 0.35, s.peak - crest + 0.28, 0.35, iron);
  p.box(x, 98.99, z, 2.86, 0.31, 0.29, iron);
  if (!far(f))
    perimeter(p, ring, (q, w) => {
      const a = w / 2;
      for (const y of [48.21, 60.11])
        for (const dir of [-1, 1]) {
          q.box(a + dir * 1.38, y, 0.11, 1.54, 5.72, 0.36, oxblood);
          q.glass(a + dir * 1.38, y + 0.16, 0.312, 1.16, 5.38, 1);
        }
      q.box(a, 73.32, 0.18, w - 4.49, 12.61, 0.39, ink);
      q.box(a, 73.32, 0.48, 0.41, 12.61, 0.41, sand);
      for (const dir of [-1, 1]) q.box(a + dir * 3.53, 73.32, 0.33, 0.49, 12.61, 0.57, oxblood);
      if (f.fine)
        for (let i = 0; i < 15; i++)
          q.box(a, 73.72 + i * 0.793, 0.39, w - 4.63, 0.271, 0.43, 0x766861, 0.012);
    });
}

function windowLight(f, p, x, y, w, h) {
  const r = w * 0.213,
    head = y + h - 1.75;
  p.box(x, y - 0.34, 0.18, w + 0.69, h + 0.93, 0.61, sand);
  p.glass(x, y, 0.52, w, h, 1);
  p.box(x, y + h + 0.32, 0.28, w + 1.06, 0.72, 0.97, granite);
  p.box(x, y, 0.57, 0.141, h, 0.2, white);
  p.box(x, y + h * 0.56, 0.55, w, 0.18, 0.23, ink);
  if (!f.fine) return;
  for (let side of [-1, 1]) {
    const u = x + side * w * 0.246;
    archTrim(p, u, head, 0.667, r, 1.17, 0.14, white);
    for (let i = -1; i <= 1; i++) p.box(u + i * r, y + 0.03, 0.611, 0.085, h - 1.77, 0.16, nickel);
    for (let j = 0; j < 4; j++) {
      const a = y + 1.48 + j * 2.74,
        color = [0x7c886b, 0xaa745a, 0x7e98a0, 0xb6a477][j];
      p.form(
        [
          [u - r * 0.72, a],
          [u, a + 1.17],
          [u + r * 0.72, a],
          [u, a - 1.17],
        ],
        0.689,
        color,
      );
      disk(p, u, a, 0.701, 0.22, 0xd4bd77, 8);
    }
  }
  disk(p, x, y + h - 0.73, 0.654, 0.498, white, 12);
  disk(p, x, y + h - 0.73, 0.667, 0.329, iron, 12);
  for (let i = 1; i < 6; i++) p.box(x, y + (i * h) / 6, 0.615, w, 0.069, 0.12, iron);
}

function portal(f, p, x) {
  const y = ground(f, x),
    top = 26.12;
  p.box(x, y - 0.7, 0.47, 16.82, top - y + 0.7, 1.32, clay);
  p.form(
    [
      [x - 8.41, top],
      [x, 32.73],
      [x + 8.41, top],
    ],
    1.13,
    clay,
  );
  for (const side of [-1, 1]) {
    const a = x + side * 7.21;
    p.box(a, y - 0.6, 0.91, 2.36, top - y + 0.6, 1.32, oxblood);
    if (f.fine) {
      const n = Math.round((top - y) / 1.21);
      for (let j = 0; j < n; j++)
        p.box(a, y + ((top - y) * j) / n, 1.14, 2.38, (top - y) / n - 0.084, 1.13, clay);
    }
    p.box(a, top - 1.12, 1.22, 2.93, 1.14, 1.45, pale);
    rail(p, x, 33.42, x + side * 8.89, 26.15, 1.13, 0.62, 1.85, pale);
    rail(p, x, 32.56, x + side * 8.89, 25.33, 1.16, 0.49, 1.17, sand);
    if (f.fine)
      for (let i = 1; i < 15; i++) p.box(x + side * i * 0.58, 33.5 - i * 0.474, 1.74, 0.17, 0.49, 0.42, pale);
    p.box(x + side * 4, 21.72, 1.24, 1.37, 2.51, 0.44, pale);
    p.glass(x + side * 4, 22.03, 1.48, 0.99, 2.02, 1);
  }
  door(f, p, x, 7.18, 7.69, pale, 1.55, y);
  const at = y + 7.84;
  ribbon(f, p, x, at, 7.33, 16.2 - at, 3, 1, pale, 1.76);
  archTrim(p, x, 16.1, 1.77, 4.51, 2.29, 1.24, pale);
  arched(p, x, 16.1, 1.758, 4.55, 2.32, 15.96, 0x807d70);
  p.sign(x, 17.18, 1.809, 6.73, 1.08, "ST. FRANCIS", null, white);
  arched(p, x, 23.75, 1.28, 1.74, 1.88, 21.62, ink);
  archTrim(p, x, 23.75, 1.36, 1.74, 1.88, 0.24, pale);
  p.box(x, 23.55, 1.41, 3.59, 0.17, 0.21, pale);
  p.box(x, 21.62, 1.41, 0.12, 2.17, 0.19, pale);
  p.box(x, 27.19, 1.27, 0.21, 3.21, 0.31, brass);
  p.box(x, 29.3, 1.27, 2.26, 0.21, 0.31, brass);
}

function church(f, p, s) {
  const { w, fine } = f;
  if (f.front) churchCap(f, p, s);
  if (far(f)) return;
  const side = facing(f, 279) && w > 69;
  const east = facing(f, 99) && w > 75;
  if (f.front || side || east) {
    // Change of coursing at the pale band rather than at the low
    // rear roof. The long edges of the shell differ from the eaves
    // by a few inches, most clearly on the old side-street walls.
    p.box(w / 2, 16.73, -0.12, w, 22.58, 0.48, 0x9a5640);
    if (fine && !f.mobile) {
      for (let j = 0; j < 78; j++) {
        const y = 16.94 + j * 0.28;
        p.form(
          [
            [0, y],
            [w, y],
            [w, y + 0.021],
            [0, y + 0.021],
          ],
          0.138,
          0xac735d,
        );
      }
    }
    const sign = f.front ? 29.09 : 0;
    const y = 15.24;
    metalBand(p, w, y, 1.43, 0.72, pale);
    metalBand(p, w, y + 1.5, 0.33, 0.95, white);
    metalBand(p, w, 39.59, 0.88, 1.49, pale);
    metalBand(p, w, 38.97, 0.59, 0.89, sand);
    if (fine) for (let i = 1; i < w; i += 4.36) p.box(i, 38.62, 0.49, 0.48, 0.72, 1.07, pale);
    const xs = f.front ? [10.55, 45.53] : Array.from({ length: 5 }, (_, i) => ((i + 0.5) * w) / 5);
    for (const a of xs) windowLight(f, p, a, 20.11, 5.46, 13.78);
    for (const a of f.front ? [5.34, 15.01, 40.24, 49.7] : xs) {
      arched(p, a, 13.03, 0.21, 0.87, 1.28, 8.45, 0x304041);
      archTrim(p, a, 13.03, 0.32, 0.87, 1.28, 0.195, pale);
      if (fine) {
        p.box(a, 8.48, 0.335, 0.12, 5.56, 0.074, iron);
        for (const v of [9.84, 11.7, 13.01]) p.box(a, v, 0.337, 1.67, 0.11, 0.11, nickel);
      }
    }
    if (f.front) {
      portal(f, p, sign);
      for (const direction of [-1, 1]) {
        const span = direction < 0 ? 29 : 23.03;
        rail(p, sign, 55.35, sign + direction * span, 55.35 - span * 0.524, 0.35, 0.98, 1.75, pale);
        rail(p, sign, 54.33, sign + direction * span, 54.33 - span * 0.524, 0.27, 0.43, 1.31, sand);
        if (fine)
          for (let i = 2; i < span; i += 5.1)
            p.box(sign + direction * i, 53.65 - i * 0.524, 0.76, 0.74, 0.54, 0.89, pale);
      }
      p.box(sign, 55.15, 0, 0.163, 3.1, 0.25, iron);
      p.box(sign, 57.13, 0, 1.83, 0.16, 0.19, iron);
      arched(p, sign, 49.51, 0.18, 1.78, 1.92, 44.5, 0xb9b0a5);
      archTrim(p, sign, 49.51, 0.24, 1.78, 1.92, 0.34, pale);
      disk(p, sign, 49, 0.27, 0.65, pale);
      p.form(
        [
          [sign - 1.03, 44.71],
          [sign - 0.52, 48.21],
          [sign + 0.52, 48.21],
          [sign + 0.93, 44.71],
        ],
        0.29,
        pale,
      );
    }
    return;
  }
  const base = Math.min(-0.31, ground(f, 0.2), ground(f, w - 0.2)) - 0.81;
  p.box(w / 2, base, 0.026, w, 1.24 - base, 0.39, 0x85786a);
  if (w < 16) return;
  // On Gore the low roof runs for about sixty feet before the turn
  // into the taller former station. Keep its upper lights out.
  const low = (facing(f, 9) && w < 30) || (facing(f, 279) && w > 42);
  const edge = facing(f, 99) && w > 64;
  const n = interval(w, 10.38, 6.48);
  metalBand(p, w, 12.51, 0.52, 0.58, 0x764637);
  metalBand(p, w, low || edge ? 20.19 : 39.86, 0.87, 0.91, 0x723e2f);
  if (!low && !edge) {
    metalBand(p, w, 21.13, 0.74, 0.78, 0x8b493a);
    metalBand(p, w, 39.72, 0.29, 0.69, clay);
  }
  for (let i = 0; i < n; i++) {
    const x = (w * (i + 0.5)) / n;
    const doorX = facing(f, 279) && w > 32 && w < 40 && Math.abs(x - 16) < 5;
    if (doorX) {
      const y = ground(f, x);
      door(f, p, x, 4.65, 8.24, coal);
      archTrim(p, x, y + 8.26, 0.73, 2.44, 1.22, 0.47, sand);
      arched(p, x, y + 8.21, 0.69, 2.44, 1.26, y + 8.14, ink);
    }
    const count = low || (edge && x > 7.6) ? 2 : 3;
    for (let j = doorX ? 1 : 0; j < count; j++) {
      const y = count === 2 ? 2.2 + 9.22 * j : 5.15 + 12.52 * j;
      ribbon(f, p, x, y, 3.52, 6.17, 2, 1, sand);
      p.box(x, y + 6.23, 0.19, 4.49, 0.49, 0.79, sand);
    }
  }
}

function sash(f, p, x, y, w, h, frame = white, kind = 1) {
  p.box(x, y - 0.23, 0.108, w + 0.41, h + 0.49, 0.39, frame);
  p.glass(x, y, 0.325, w, h, kind);
  if (f.fine) {
    p.box(x, y + h * 0.46, 0.36, w + 0.06, 0.16, 0.13, frame);
    p.box(x, y - 0.39, 0.27, w + 0.76, 0.28, 0.61, sand);
    for (const side of [-1, 1]) p.box(x + side * (w / 2 + 0.016), y, 0.37, 0.158, h, 0.212, frame);
  }
}

function raisedDoor(f, p, x, width, frame, finish, h = 7.61) {
  const y = ground(f, x),
    k = width / 2;
  p.box(x, y - 0.22, 0.9, width + 0.9, 0.74, 2.89, granite);
  p.box(x, y + 0.46, 0.8, width + 0.65, 0.47, 2.1, granite);
  p.box(x, y + 0.87, 0.54, width + 0.36, 0.51, 1.55, granite);
  p.box(x, y + 1.32, 0.31, width + 0.52, h, 0.85, frame);
  for (let i of [-1, 1]) {
    const u = x + i * width * 0.25;
    p.box(u, y + 1.34, 0.73, k - 0.1, h - 0.22, 0.29, finish);
    p.glass(u, y + h - 2.61, 0.89, k - 0.54, 3.41, 1);
    if (f.fine) {
      p.box(u, y + 1.84, 0.83, k - 0.47, 1.76, 0.32, frame);
      p.box(u, y + 1.94, 0.95, k - 0.63, 1.59, 0.17, finish);
      p.box(u - i * (k / 2 - 0.32), y + 3.58, 1.04, 0.1, 1.13, 0.127, brass);
    }
  }
}

function houses(f, p, s) {
  const { w } = f;
  if (f.row === 16961) {
    if (f.front) {
      const plan = [
        [0.24, -0.21],
        [21.47, -0.21],
        [21.47, -22.64],
        [0.59, -22.64],
      ];
      const top = ([, z]) => s.peak - Math.abs(z + 11.43) * 0.525;
      for (const half of [
        [plan[0], plan[1], [21.47, -11.43], [0.44, -11.43]],
        [[0.44, -11.43], [21.47, -11.43], plan[2], plan[3]],
      ]) {
        perimeter(p, half, (_q, _w, side) => side(() => s.height - 0.12, top, 0x9d9b91));
        slab(p, half, top, slate);
      }
    }
    if (far(f)) return;
    metalBand(p, w, s.height - 0.64, 0.64, 0.87, oxblood);
    metalBand(p, w, 0.02, 0.72, 0.36, granite);
    if (f.front) {
      raisedDoor(f, p, 3.63, 4.62, 0x673a31, 0x7c443b);
      p.box(3.63, 9.04, 0.86, 6.64, 0.59, 2.26, oxblood);
    } else if (facing(f, 10)) return;
    const n = interval(w, 7.21, 5.13);
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) * w) / n;
      for (let j = f.front && i === 0 ? 1 : 0; j < 2; j++) {
        const y = 2.22 + j * 9.41;
        p.box(x, y - 0.48, 0.04, 3.67, 6.42, 0.34, oxblood);
        sash(f, p, x, y, 2.39, 5.42);
      }
    }
    return;
  }
  if (f.front) {
    const chimney = 35.15 - s.height;
    p.box(4.58, s.height - 0.05, -24.4, 2.13, chimney - 0.42, 3.82, 0x964a38);
    p.box(4.58, 34.66, -24.4, 2.44, 0.49, 4.13, oxblood);
  }
  if (far(f)) return;
  const gore = facing(f, 9);
  const front = f.front || gore;
  const color = 0xcabc9c;
  metalBand(p, w, -0.86, 2.47, 0.53, 0xa49780);
  metalBand(p, w, 11.85, 0.45, 0.49, pale);
  metalBand(p, w, s.height - 0.67, 0.67, 1.32, pale);
  metalBand(p, w, s.height - 1.23, 0.49, 0.73, sand);
  if (front) {
    const a = f.front ? 8.82 : 0;
    p.box(a + (w - a) / 2, 12.31, 0.066, w - a, 17.55, 0.37, color);
    if (f.fine)
      for (let j = 1; j < 34; j++) p.box(a + (w - a) / 2, 12.3 + j * 0.509, 0.271, w - a, 0.094, 0.063, sand);
  }
  if (f.front) raisedDoor(f, p, 26.43, 4.62, pale, 0x744137);
  if (gore && w > 28) raisedDoor(f, p, 12.7, 4.86, coal, 0x825644);
  const n = interval(w, 7.84, 6.13);
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) * w) / n;
    const atDoor = (f.front && x > 24) || (gore && w > 28 && Math.abs(x - 12.7) < 4);
    for (let j = atDoor ? 1 : 0; j < 3; j++) {
      const y = 3.29 + j * 9.96;
      if (gore && w > 28 && j > 0 && i === 1) {
        ribbon(f, p, x, y - 1.19, 5.12, 6.51, 2, 1, iron, 0.45);
        p.box(x, y - 1.26, 0.79, 5.86, 0.18, 1.27, coal);
        p.box(x, y + 1.73, 1.43, 5.86, 0.17, 0.24, coal);
        for (let k = -5; k <= 5; k++) p.box(x + k * 0.544, y - 1.12, 1.43, 0.09, 2.91, 0.09, coal);
      } else sash(f, p, x, y, 3.13, 5.31, j ? white : granite);
    }
  }
}

function lozenge(p, x, y, r) {
  p.form(
    [
      [x - r, y],
      [x, y + r],
      [x + r, y],
      [x, y - r],
    ],
    0.29,
    sand,
  );
  p.form(
    [
      [x - r * 0.64, y],
      [x, y + r * 0.64],
      [x + r * 0.64, y],
      [x, y - r * 0.64],
    ],
    0.302,
    oxblood,
  );
  p.form(
    [
      [x - r * 0.46, y],
      [x, y + r * 0.46],
      [x + r * 0.46, y],
      [x, y - r * 0.46],
    ],
    0.317,
    0xb8c2bb,
  );
}

function shops(f, p, s) {
  const post = f.row === 16685,
    { w, h, fine } = f;
  if (f.front && post) {
    for (let j = 0; j <= 4; j++) {
      const a = 0.69 + (j * (w - 1.38)) / 4;
      const y = h + (j === 1 || j === 3 ? 0.26 : 0);
      p.box(a, h - 4.66, 0.14, 1.36, y + 1.19 - (h - 4.66), 1.46, clay);
      p.box(a, y + 1.12, 0.14, 1.46, 48.4 - y - 1.12, 1.51, oxblood);
      if (fine) lozenge(p, a, y + 0.51, 0.48);
    }
  }
  if (w < 5.8) return;
  metalBand(p, w, h - 0.72, 0.74, 0.991, post ? oxblood : 0x423532);
  if (far(f)) return;
  if (!f.front) {
    if (facing(f, 9)) {
      const n = interval(w, 9.02, 6.6);
      for (let i = 0; i < n; i++)
        for (let j = 0; j < s.floors - 1; j++)
          sash(f, p, (w * (i + 0.5)) / n, 15.42 + j * (post ? 14.7 : 10.12), 3.52, 6.8, coal);
    }
    return;
  }
  if (post) {
    for (const y of [13.53, 27.48, 28.21, 42.13]) metalBand(p, w, y, 0.43, 0.74, clay);
    if (fine)
      for (let k = 0; k < 67; k++) p.box(((k + 0.5) * w) / 67, 27.98, 0.29, 0.22, 0.22, 0.38, oxblood);
    for (let i = 0; i < 13; i++) {
      const x = (w * (i + 0.5)) / 13;
      p.box(x, 43.18, 0.39, 1.08, 2.83, 1.31, 0x93513f);
      p.box(x, 42.79, 0.29, 0.75, 0.86, 0.78, clay);
      lozenge(p, x, 42.63, 0.39);
    }
    for (let j = 0; j < 2; j++) {
      const y = 15.05 + j * 14.46;
      for (let i = 0; i < 3; i++) {
        const x = i === 0 ? 3.88 : i === 2 ? w - 3.88 : w / 2,
          t = i === 1 ? 7.41 : 3.24;
        sash(f, p, x, y, t, 9.68, coal);
        arched(p, x, y + 9.74, 0.341, t / 2, 0.61, y + 9.41, 0x4b5d69);
        archTrim(p, x, y + 9.74, 0.363, t / 2, 0.61, 0.65, oxblood);
        if (i === 1) p.box(x, y, 0.43, 0.41, 10.39, 0.32, coal);
        if (fine) {
          for (const side of [-1, 1]) p.box(x + side * t * 0.241, y + 4.15, 0.379, 0.087, 6.02, 0.11, iron);
          p.box(x, y + 7.14, 0.404, t, 0.109, 0.132, iron);
        }
      }
      for (const x of [7.88, w - 7.88]) {
        lozenge(p, x, y + 4.95, 0.66);
        for (let k = -1; k <= 1; k += 2) {
          lozenge(p, x, y + 4.95 + k * 1.39, 0.58);
          lozenge(p, x + k * 0.93, y + 4.95, 0.46);
        }
      }
    }
    p.box(w / 2, -0.4, 0.12, w, 13.99, 0.56, pale);
    p.box(3.5, -0.17, 0.4, 5.11, 11.13, 0.51, 0x483f38);
    door(f, p, 3.51, 3.96, 7.64, iron, 0.83);
    p.sign(3.5, 8.51, 0.717, 3.58, 1.22, "305", null, white);
    ribbon(f, p, 17.22, 1.12, 17.71, 6.76, 5, 1, nickel, 0.62);
    door(f, p, 11.47, 5.97, 7.61, nickel, 0.88);
    p.box(17.12, 8.29, 0.71, 12.62, 3.27, 0.57, 0xe9e6dd);
    p.sign(17.12, 8.96, 1.014, 11.81, 1.93, "POST OFFICE", null, 0x335579);
    for (const x of [0.63, 6.43, w - 0.61]) p.box(x, 11.08, 0.964, 1.43, 1.93, 1.41, iron);
  } else {
    metalBand(p, w, h - 1.48, 0.57, 0.78, 0x523f32);
    if (fine)
      for (let i = 0; i < 24; i++)
        p.box(0.7 + (i * (w - 1.4)) / 23, h - 1.96, 0.54, 0.67, 0.72, 1.32, 0x514137);
    for (let j = 0; j < 3; j++) {
      const y = 14.61 + j * 10.13;
      for (const x of [4.14, 9.82, 17.74, 22.92, 30.98, 36.61]) {
        sash(f, p, x, y, 3.21, 6.27, coal);
        const head = y + 6.54;
        p.form(
          [
            [x - 2.15, head + 0.9],
            [x + 2.15, head + 0.9],
            [x + 1.77, head],
            [x - 1.77, head],
          ],
          0.41,
          0xcc995b,
        );
        p.form(
          [
            [x - 0.42, head + 1.31],
            [x + 0.42, head + 1.31],
            [x + 0.29, head],
            [x - 0.29, head],
          ],
          0.439,
          0xd7ac72,
        );
        if (fine)
          for (let k of [-1, 1])
            rail(p, x + k * 0.98, head, x + k * 1.21, head + 0.86, 0.452, 0.074, 0.11, 0xa47d53);
      }
    }
    const paint = 0x345679;
    p.box(w / 2, -0.58, 0.146, w, 13.44, 0.57, paint);
    metalBand(p, w, 12.28, 1.42, 1.49, pale);
    for (const x of [3.73, 22.81, 27.07]) door(f, p, x, 3.79, 8.07, nickel, 0.79);
    for (const [x, b] of [
      [13.27, 13.62],
      [34.93, 10.29],
    ]) {
      ribbon(f, p, x, 2.11, b, 6.42, 3, 1, white, 0.63);
      p.box(x, 0.62, 0.516, b, 1.36, 0.49, 0x748797);
      p.box(x, 1.92, 0.691, b + 0.38, 0.32, 0.42, white);
    }
    p.sign(3.73, 9.11, 0.62, 3.14, 1.19, "313", null, pale);
    p.sign(24.91, 9.11, 0.62, 6.82, 1.27, "307–311", null, pale);
  }
}

function store(f, p) {
  const { w, h } = f;
  if (w < 5.4) return;
  const blue = 0x424673,
    gold = 0xd4b04d;
  if (f.front) {
    f.tone = blue;
    metalBand(p, w, h - 0.27, 0.27, 0.69, gold);
    for (const x of [3.29, 52.1]) {
      door(f, p, x, 4.38, 7.29, iron);
      archTrim(p, x, 7.7, 0.39, 2.74, 2.01, 0.39, gold);
    }
    for (const a of [14.5, 41.21]) {
      p.box(a, 2.47, 0.19, 11.21, 4.15, 0.49, coal);
      ribbon(f, p, a, 2.69, 10.91, 3.69, 2, 1, iron, 0.46);
      p.box(a, 2.18, 0.37, 11.88, 0.32, 0.67, gold);
    }
    p.box(10.95, 8.99, 1.68, 21.34, 0.46, 3.77, gold);
    p.box(10.95, 8.61, 3.62, 21.34, 0.61, 0.24, gold);
    p.sign(52.1, 8.34, 0.69, 3.26, 1.05, "293", blue, pale);
  }
}
