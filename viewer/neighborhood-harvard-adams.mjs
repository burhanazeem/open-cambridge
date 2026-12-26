// The Adams blocks have *different* building campaigns. In particular, do
// not turn 6–8 Linden into another wing of Randolph or use its datum.
import {
  at,
  layout,
  centres,
  pair,
  offset,
  panel,
  light,
  shutters,
  lintel,
  stair,
  lamp,
  fan,
  cornice,
  white,
  iron,
  green,
  slate,
  limestone,
  granite,
  brass,
  bronze,
  ledge,
  doorway,
  porticoColumn,
  pediment,
  archTrim,
  arched,
  roundHead,
  disk,
  rail,
} from "./neighborhood-harvard-joinery.mjs";
import { archedLight } from "./district-harvard-stone.mjs";

const house = { blank: true, kind: "brick", roof: slate, use: "residential", upper: true, section: true };
export const adams = {
  16687: {
    ...house,
    id: "401-11",
    name: "Russell Hall",
    tone: 0xa14e3b,
    floors: 5,
    bearing: 288.45,
    frontWidth: 78.43,
    crown: [82.98, white, "wood", true],
  },
  6634: {
    ...house,
    id: "395-3",
    name: "Randolph Hall",
    tone: 0x9b4730,
    floors: 5,
    bearing: 198.1,
    frontWidth: 12.3,
    minW: 1.96,
  },
  6784: {
    ...house,
    id: "395-4",
    name: "6–8 Linden",
    tone: 0x9c5142,
    floors: 3,
    bearing: 288.5,
    use: "academic",
  },
  16712: {
    ...house,
    id: "395-5",
    name: "Apthorp House",
    kind: "wood",
    tone: 0xe5c784,
    floors: 3,
    bearing: 108.55,
    frontWidth: 11.6,
    frontBase: 1,
    crown: [40, 0x9b5244, "brick"],
  },
  6724: {
    ...house,
    id: "389-15",
    name: "Claverly Hall",
    tone: 0x96412e,
    floors: 5,
    bearing: 199.03,
    frontWidth: 55.49,
    minW: 2.65,
  },
};

// Register to the 2010 City's octagon, keeping the gilded skin tight to
// the conical cap at its equator. The vane is an illustration in relief.
function gilding(f, p) {
  const n = 20,
    cx = 39.36,
    cz = -33.23;
  const point = (i, k) => {
    const a = (i * Math.PI * 2) / n,
      b = k * Math.PI * 0.1,
      r = 5.78 * Math.cos(b);
    return [cx + r * Math.cos(a), 100.53 + 5.87 * Math.sin(b), cz + r * Math.sin(a)];
  };
  for (let i = 0; i < n; i++)
    for (let k = 0; k < 5; k++) {
      const poly = [point(i, k), point(i + 1, k), point(i + 1, k + 1)];
      if (k < 4) poly.push(point(i, k + 1));
      p.form(poly, 0, [0xd19a2e, 0xdcaa37, 0xe2b347, 0xeac359][(i + 2) % 4], "plan");
    }
  p.column(cx, 105.86, cz, 0.26, 5.1, bronze);
  p.column(cx, 106.2, cz, 0.9, 1.09, brass);
  p.column(cx, 110.65, cz, 0.5, 0.49, brass);
  for (const a of [0, Math.PI / 2]) {
    const q = offset(p, cx, 108.22, cz, a);
    q.box(0, 0, 0, 3.51, 0.105, 0.126, iron);
    if (a) continue;
    q.box(0.17, 1.24, 0, 5.13, 0.174, 0.185, brass);
    q.form(
      [
        [1.4, 0.91],
        [3, 0.47],
        [3, 2.39],
        [1.4, 1.73],
      ],
      0.073,
      brass,
    );
    q.form(
      [
        [-3.01, 1.32],
        [-1.88, 0.72],
        [-1.88, 1.92],
      ],
      0.073,
      brass,
    );
  }
}

// Pilasters, eight arched shadows and a solid stepped base between the
// chimneys are anchored to the vertical facets already in this mesh.
function lantern(f, p) {
  const { w, h } = f,
    x = w / 2;
  if (w < 4.7 || h < 11) return;
  ledge(p, x, 0.39, w + 0.2, 0.56, white, 0.92);
  ledge(p, x, 3.65, w + 0.16, 0.62, white, 0.96);
  arched(p, x, 10, 0.17, 1.97, 2.1, 4.24, 0x282824);
  archTrim(p, x, 10, 0.24, 1.96, 2.1, 0.44, white);
  for (const d of pair) {
    const a = x + d * (w * 0.5 - 0.51);
    p.box(a, 4, 0.31, 0.6, 8.75, 0.729, white);
    if (f.dist < 355) {
      p.box(a, 9.57, 0.43, 0.91, 0.524, 0.88, limestone);
      p.box(a, 4.17, 0.434, 0.92, 0.379, 0.76, limestone);
    }
  }
  p.box(x, 11.92, 0.36, 0.626, 0.944, 0.71, limestone);
  cornice(f, p, h, white, limestone, 1, 0.84);
  p.box(x, h + 1.05, 0.1, w + 0.22, 0.2, 0.48, white);
  if (f.dist < 352) {
    for (const a of centres(6, x, w / 6)) p.box(a, h, 0.181, 0.192, 1.062, 0.208, white);
  }
  p.column(w, h + 0.87, 0.083, 0.638, 0.48, white);
  p.column(w, h + 1.32, 0.083, 0.39, 0.69, white);
}

// Midpoints taken on individual dormer planes. The little gables are
// already present. Their glazing is set back from the eave railing.
function dormers(f, p) {
  const [centers, depth] = f.front
    ? [[27.8, 35.8, 44, 52], 5.73]
    : at(f, 108)
      ? [[27.83, 35.23, 42.43, 49.93], 5.28]
      : at(f, 18)
        ? [[19.56, 28.56, 37.36, 46.16], 6.7]
        : [[17.6, 27.9, 38.4, 49.1], 6.18];
  for (const a of centers) {
    const q = offset(p, a, 0, 0.128 - depth);
    panel(q, 0, 57.52, 0, 5.51, 6.06, white);
    arched(q, 0, 61.37, 0.144, 1.94, 1.71, 58.24, iron);
    if (f.fine) {
      light(f, q, 0, 58.17, 3.17, 3.04, white, 3, 2);
      for (const d of pair) archTrim(q, d * 0.767, 61.24, 0.235, 0.709, 0.951, 0.117, white);
      pediment(q, f, 0, 63.5, 5.78, 1.84, 0.216, white, limestone);
    }
  }
}

function russell(f, p) {
  const { w, h, base } = f,
    x = w * 0.5;
  if (base > 81) return lantern(f, p);
  if (base > 58) {
    // Project brick caps on the nine separate chimney stacks only.
    ledge(p, x, h - 0.89, w + 0.32, 0.57, 0x854739, 0.77);
    return;
  }
  if (w < 55 || base) return;
  if (f.front) gilding(f, p);
  dormers(f, p);
  cornice(f, p, h, white, limestone, 1.17, 1.64);
  p.box(x, h + 2.67, -0.23, w + 0.55, 0.28, 0.58, white);
  if (f.dist < 345) {
    const count = layout(w, 9.65);
    for (let i = 0; i <= count; i++) p.box((i * w) / count, h, -0.25, 0.76, 3.14, 0.86, white);
    for (const a of centres(count * 7, x, w / count / 7)) p.box(a, h, -0.252, 0.198, 2.7, 0.275, white);
  }
  panel(p, x, -2.61, 0.048, w, 11.15, granite);
  ledge(p, x, 8.15, w, 0.79, granite);
  p.box(x, 8.89, 0.104, w, 1.55, 0.29, limestone);
  ledge(p, x, 10.21, w, 0.41, white);
  ledge(p, x, 42.53, w, 0.38, limestone);
  ledge(p, x, 44.74, w, 0.66, limestone);
  const n = w > 70 ? 9 : 7;
  for (const [i, a] of centres(n, x, (w - 12.6) / (n - 1)).entries()) {
    const corner = i === 0 || i === n - 1 || at(f, 198);
    for (const [k, [y, l]] of [
      [2.12, 4.81],
      [12.36, 7.65],
      [24.19, 6.5],
      [35.29, 5.62],
      [46.22, 5.05],
    ].entries()) {
      if (k === 1 && corner) {
        archedLight(p, f, a, y, 4.54, 8.71, white, 0);
        roundHead(p, a, y + 6.44, 0.21, 2.46, 2.46, 0.54, limestone, 0xc4b196, 9);
        continue;
      }
      if (k > 0 && f.dist < 285) panel(p, a, y - 0.43, 0.028, 4.82, l + 0.79, limestone);
      light(f, p, a, y, k ? 3.57 : 3.36, l, white, 4, k === 1 ? 6 : k === 2 ? 5 : 4);
      if (k > 0 && f.dist < 334)
        lintel(f, p, a, y + l + 0.26, 4.49, limestone, k === 4 ? 0.68 : 0.89, k !== 4);
    }
  }
}

// Stepped gable pairings are derived from Bow Street's 12' and 6'
// planar runs, not repeated indiscriminately on the side wings.
function randolph(f, p) {
  const { w, h, base } = f,
    x = w / 2;
  if (base > 32) {
    ledge(p, x, h - 0.71, w + 0.4, 0.6, 0x853d31);
    return;
  }
  if (base > 1 || h < 26) return;
  const bow = at(f, 198.1, 0.41) && w < 13;
  const wide = bow && w > 11;
  const slim = bow && w > 5 && w < 8;
  const stone = 0xc0ad93;
  panel(p, x, -4.25, 0.049, w, 8.17, 0x9c9082);
  for (const y of [3.73, 14.22, 36.29, 44.98])
    if (y + 0.52 < h) ledge(p, x, y, w, 0.52, y > 18 ? 0x7f3124 : stone);
  if (wide) {
    const c = x - 0.191;
    for (const d of pair) {
      rail(p, d * x + c, 49.04, c, 56.11, 0.219, 0.459, 0.582, stone);
      if (f.fine) rail(p, d * x + c, 48.42, c, 55.48, 0.228, 0.191, 0.541, 0x6b3729);
    }
    light(f, p, c, 47.89, 3.27, 3.55, white, 2, 2);
    lintel(f, p, c, 51.58, 3.62, stone, 0.51, false);
  } else if (slim) {
    for (const d of pair) rail(p, d * x + x, 48.83, x, 51.09, 0.172, 0.398, 0.624, stone);
  } else if (w > 5) {
    cornice(f, p, h, 0x9c5640, 0x632f29, 0.81);
  }
  if (w < 5.1) return;
  const n = wide || slim ? 1 : layout(w, 10.84);
  const pch = w / n;
  const door = !bow && at(f, 288) && w > 35;
  for (const [i, a] of centres(n, x, pch).entries()) {
    const entry = door && i === Math.floor(n / 2);
    if (entry) {
      stair(f, p, a, 2.52, 8.37, 4.73, true);
      doorway(p, f, a, 2.52, 5.75, 7.7, green, stone, 2);
      fan(p, f, a, 10.43, 2.89, 1.57, white);
      roundHead(p, a, 10.43, 0.386, 3.18, 1.91, 0.75, stone, limestone);
    }
    const count = wide ? 3 : pch < 9 ? 1 : 2,
      span = count === 1 ? Math.min(w - 1.51, 3.29) : 2.24;
    for (const [r, y] of [5.11, 16.52, 27.25, 37.85].entries()) {
      if (y + 5.97 > h || (!r && entry)) continue;
      const tall = 6.66 - r * 0.38,
        t = pch > 7 ? span + 0.572 : span + 0.66;
      const g = t * (count - 1) + span + 1.03;
      // A cantilevered stone casing gives the grouped lights real depth.
      const oriel = wide && r > 0 && r < 3;
      if (oriel) {
        p.box(a, y - 0.43, 0.421, g, tall + 0.94, 0.932, stone);
        p.box(a, y - 0.79, 0.576, g + 0.57, 0.44, 1.311, limestone);
      }
      const bay = oriel ? offset(p, 0, 0, 0.83) : p;
      if (f.dist < 370) {
        if (!oriel) panel(p, a, y - 0.38, 0.062, g, tall + 0.86, stone);
        ledge(bay, a, y - 0.65, g + 0.18, 0.49, limestone, 0.79);
        lintel(f, bay, a, y + tall + 0.26, g, stone, 0.625, false);
      }
      for (const b of centres(count, a, t)) light(f, bay, b, y, span, tall, white, 2, 4);
      if (r < 2 && wide && f.fine) {
        p.box(a, y - 1.19, oriel ? 0.42 : 0.15, g + 0.28, 0.23, oriel ? 1.1 : 0.65, 0x692b20);
        for (const b of centres(3, a, 3.02)) p.box(b, y - 1.64, 0.33, 0.61, 0.96, 0.78, stone);
      }
    }
  }
}

function linden(f, p) {
  const { w, h } = f,
    x = w / 2;
  if (f.base || h < 31) return;
  ledge(p, x, 0.82, w, 0.64, granite);
  cornice(f, p, h, 0x9f6b52, 0x703f30, 1.14, 0.86);
  const n = layout(w, 10.98);
  for (const [i, a] of centres(n, x, w / n).entries()) {
    for (let k = 0; k < 3; k++) {
      if (k === 0 && f.front && i === Math.floor(n / 2)) {
        stair(f, p, a, 1.63, 7, 3.26);
        p.apron?.([
          [a - 3.396, 3.146],
          [a + 3.396, 3.146],
          [a + 3.396, 16.34],
          [a - 3.396, 16.34],
        ]);
        doorway(p, f, a, 1.63, 4.76, 7.52, green, limestone, 2);
        lintel(f, p, a, 9.47, 6, limestone, 0.82);
      } else if (w > 4.92) {
        const y = 4.24 + 10.46 * k;
        light(f, p, a, y, 3.45, 6.02, white, 2, 4);
        if (f.fine) lintel(f, p, a, y + 6.25, 4.08, 0x7c3928, 0.596, false);
      }
    }
  }
}

function apthorp(f, p) {
  const { w, h, base } = f,
    x = w / 2;
  if (base > 39) {
    f.kind = "brick";
    f.tone = 0x904636;
    ledge(p, x, h - 0.648, w + 0.45, 0.58, 0x7a423b);
    return;
  }
  if (f.front) {
    stair(f, p, x, 1.69, 8.72, 4.86, true);
    doorway(p, f, x, 1.69, 4.92, 8.11, green, white, 2);
    fan(p, f, x, 9.93, 2.68, 1.71);
    for (const d of pair) {
      porticoColumn(p, f, x + d * 4.48, 1.57, 1.45, 0.89, 10.93, white);
      lamp(f, p, x + d * 3.61, 7, 0.51, 0.51);
    }
    p.box(x, 12.26, 0.969, 11.5, 0.84, 2.74, white);
    p.apron?.([
      [1.55, 4.73],
      [10.008, 4.73],
      [10.008, 9.38],
      [1.55, 9.38],
    ]);
    pediment(p, f, x, 13.21, 11.51, 2.37, 2.24, white, limestone);
    light(f, p, x, 16.61, 3.56, 4.79, white, 4, 4);
    shutters(f, p, x, 16.61, 3.56, 4.79);
    return;
  }
  if (h > 30 || base > 15) cornice(f, p, h, white, limestone, 1.018);
  if (base < 1) ledge(p, x, 1.29, w, 0.58, granite);
  if (w < 7) return;
  const n = layout(w, 10.88);
  const tall = h > 27;
  const levels = tall
    ? [
        [4.41, 6.59],
        [16.56, 5.99],
        [27.46, 4.36],
      ]
    : base > 24
      ? [[1.33, 4.22]]
      : base > 16
        ? [
            [1.43, 5.08],
            [9.33, 4.1],
          ]
        : [[4.32, 6]];
  for (const a of centres(n, x, w / n))
    for (const [y, l] of levels)
      if (y + l + 0.51 <= h) {
        const span = Math.min((w / n) * 0.392, 3.25);
        light(f, p, a, y, span, l, white, 3, 4);
        shutters(f, p, a, y, span, l);
      }
}

// Claverly's two polygonal bows have narrow 3' to 4' chords in the
// survey. Continue the horizontal banding around the actual curves.
function claverly(f, p) {
  const { w, h } = f,
    x = w * 0.5;
  if (f.base > 58) {
    ledge(p, x, h - 1.08, w + 0.27, 0.59, 0x7b3026);
    return;
  }
  if (h < 56 || f.base) return;
  const turret = w < 5;
  panel(p, x, -2.72, 0.019, w, 5.64, granite);
  ledge(p, x, 2.68, w, 0.49, granite);
  for (const y of [14.86, 38.14, 58.9, 59.81]) ledge(p, x, y, w, 0.376, 0x74311e, turret ? 0.48 : 0.71);
  cornice(f, p, h, 0xaf7651, 0x5c3027, 0.92, turret ? 0.75 : 1.32);
  const n = f.front ? 5 : layout(w, 9.82),
    pitch = w / n;
  for (const [i, a] of centres(n, x, pitch).entries()) {
    const portal = f.front && i === 2;
    if (portal) {
      const r = 4.27,
        b = 9.71;
      stair(f, p, a, 2.68, 10.64, 5.1, true);
      doorway(p, f, a, 2.68, 6.73, 6.94, 0x513124, limestone, 2);
      fan(p, f, a, b, r - 0.52, r - 0.67, bronze);
      for (let k = 0; k < 3; k++) {
        const rad = r - 0.51 + k * 0.51;
        roundHead(
          p,
          a,
          b,
          0.508 - k * 0.087,
          rad,
          rad,
          0.521,
          k ? limestone : granite,
          k ? 0xc4b196 : 0x9d8b74,
          17,
        );
      }
      for (const d of pair) {
        porticoColumn(p, f, a + d * 4.71, 2.52, 0.44, 0.93, 7.15, limestone);
        lamp(f, p, a + d * 5.47, 8, 0.45, 0.65);
      }
      disk(p, a, 14.41, 0.625, 0.58, 0x925438);
    }
    for (let k = portal ? 1 : 0; k < 5; k++) {
      const y = [4.25, 16.6, 28.22, 39.67, 50.89][k],
        l = 7.87 - 0.482 * k;
      const count = turret ? 1 : pitch > 9.2 ? 2 : 1;
      const span = turret ? Math.min(2.63, w - 0.884) : count === 1 ? 3.67 : 2.78;
      const g = count * (span + 0.63);
      for (const b of centres(count, a, span + 0.63)) {
        if ((k === 4 || k === 0) && !turret) {
          light(f, p, b, y, span, l - 1.18, white, 2, 3);
          arched(p, b, y + l - 1.16, 0.173, span / 2, 1.17, y + l - 1.16, 0x334249);
          archTrim(p, b, y + l - 1.16, 0.216, span / 2, 1.17, 0.304, white);
          if (f.fine)
            roundHead(p, b, y + l - 1.16, 0.164, span / 2 + 0.267, 1.468, 0.54, 0xa25133, 0x823d29, 9);
        } else light(f, p, b, y, span, l, white, 2, 4);
      }
      if (turret && !f.fine) continue;
      if (k !== 4 && k !== 0) lintel(f, p, a, y + l + 0.28, g, 0x9a4c2c, 0.59, false);
      ledge(p, a, y - 0.61, g + 0.03, 0.337, limestone, 0.62);
    }
  }
}
export function drawAdams(f, p, s) {
  switch (f.row) {
    case 16687:
      russell(f, p);
      break;
    case 6634:
      randolph(f, p);
      break;
    case 6784:
      linden(f, p);
      break;
    case 16712:
      apthorp(f, p);
      break;
    case 6724:
      claverly(f, p);
      break;
    default:
      return false;
  }
  return true;
}
