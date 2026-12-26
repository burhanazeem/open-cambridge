// Changes in scale along Prescott and Ware. The alternating stone quoins,
// tan casings and warm brick are particular to the opposing court fronts.
import {
  at,
  layout,
  offset,
  centres,
  pair,
  panel,
  light,
  lintel,
  cornice,
  lamp,
  stair,
  white,
  black,
  iron,
  slate,
  limestone,
  granite,
  warm,
  bronze,
  ledge,
  doorway,
  porticoColumn,
  pediment,
  disk,
  archTrim,
  arched,
  roundHead,
  stroke,
} from "./neighborhood-harvard-joinery.mjs";
import { path } from "./neighborhood-harvard-courts.mjs";
const tall = { kind: "brick", use: "residential", blank: true, roof: slate, floors: 4 };
const chalk = 0xe2d6be,
  umber = 0x613526;
export const prescott = {
  7797: {
    ...tall,
    id: "323-4",
    name: "85–95 Prescott",
    bearing: 99.26,
    frontWidth: 51.17,
    tone: 0x9e5d45,
    floors: 5,
  },
  7723: { ...tall, id: "325-5", name: "84 Prescott", bearing: 279, frontWidth: 26.91, tone: 0x884539 },
  7530: { ...tall, id: "349-3", name: "472–474 Broadway", bearing: 28.4, frontWidth: 82.8, tone: 0x87513e },
  15507: { ...tall, id: "349-5", name: "22–24 Prescott", bearing: 282.06, frontWidth: 87.3, tone: 0x885242 },
  7366: {
    ...tall,
    id: "349-9",
    name: "20 Prescott",
    bearing: 281.74,
    frontWidth: 98.06,
    tone: 0x804b3c,
    floors: 5,
  },
  7136: { ...tall, id: "349-18", name: "10 Prescott", bearing: 281.98, frontWidth: 39.95, tone: 0x9c5847 },
  7412: {
    ...tall,
    id: "349-7",
    name: "23 Ware",
    bearing: 109.86,
    frontWidth: 55.57,
    tone: 0xa04d34,
    floors: 3,
    roof: 0x60636b,
  },
  7274: {
    ...tall,
    id: "349-12",
    name: "19 Ware",
    bearing: 109.86,
    frontWidth: 8.2,
    tone: 0xa65637,
    floors: 3,
  },
  7101: { ...tall, id: "349-20", name: "11 Ware", bearing: 109.65, frontWidth: 33.37, tone: 0x965344 },
};

function quoins(f, p, d, x, y, h, step, c) {
  const n = layout(h, step);
  for (let k = 0; k < n; k++) {
    if (!f.fine && k % 2) continue;
    const w = k % 2 ? 1.148 : 1.82;
    p.box(x + d * w * 0.5, y + (k * h) / n, 0.117, w, h / n - 0.077, 0.341, c);
  }
}

// The radiating stone heads frame a darker interior arch and glazing.
// The lower flight and its apron follow the individual street level.
function arcade(f, p, x, y, w, stone = limestone, trim = black) {
  const r = w / 2,
    h = 7.211;
  stair(f, p, x, y, w + 0.84, Math.max(3.018, y * 1.68), true);
  const head = y + h;
  arched(p, x, head, 0.051, r, r, y, 0x2f2820);
  for (const d of pair) {
    p.box(x + d * (r + 0.425), y, 0.399, 0.893, h, 0.868, stone);
    p.box(x + d * (r + 0.415), head - 0.453, 0.414, 1.386, 0.473, 1.267, stone);
    if (f.fine) lamp(f, p, x + d * (r + 1.937), head - 1.84);
  }
  doorway(p, f, x, y, Math.min(5.256, w - 0.729), 7.051, 0x774732, trim, 2);
  if (f.fine) {
    for (const a of centres(2, x, 2.2)) {
      panel(p, a, y + 2.347, 0.489, 1.72, 3.912, 0x322e29);
      for (let j = 1; j < 4; j++) panel(p, a, y + 2.347 + j * 0.978, 0.51, 1.72, 0.073, trim);
    }
    for (let j = 1; j < 7; j++) {
      const theta = (j * Math.PI) / 7;
      stroke(p, x, head, x + r * Math.cos(theta), head + r * Math.sin(theta), 0.445, 0.107, trim);
    }
  }
  roundHead(p, x, head, 0.444, r, r, 0.864, stone, 0xb19e85, 11);
  p.box(x, head + r - 0.259, 0.329, 0.891, 1.437, 0.879, stone);
}

function highCourt(f, p, s) {
  const { row, w, h } = f,
    x = w / 2,
    forty = row === 7723;
  if (w < 3.579 || h < 22) return;
  const facet = at(f, s.bearing, 64);
  if (!facet && w < 6) return;
  const end = facet && w < 14.2;
  const wing = forty && end && h < 48.36 && w > 9;
  const skirting = 2.852,
    first = forty ? 13.103 : 11.094,
    top = forty ? h - 4.374 : h - 10.784;
  if (forty) {
    panel(p, x, -1.527, 0.037, w, skirting + 1.527, granite);
    ledge(p, x, skirting - 0.485, w, 0.623, limestone);
  }
  ledge(p, x, first, w, 0.547, chalk);
  ledge(p, x, top, w, 0.565, chalk);
  if (end && w > 8.592 && (!forty || !wing))
    for (const d of pair) quoins(f, p, -d, x + d * x, skirting, h - skirting, 1.02, chalk);
  if (!forty && at(f, 99) && w > 9 && w < 11.8) {
    p.box(x, h - 0.682, 0.241, w, 0.663, 0.699, chalk);
    p.box(x, h - 1.146, 0.23, 2.084, 1.191, 0.652, limestone);
  } else p.box(x, h - 0.364, 0.258, w, 0.371, 0.691, bronze);
  if (wing) {
    pediment(p, f, x, h - 0.122, w + 0.191, 2.265, 0.377, chalk, s.tone);
    disk(p, x, top + 1.753, 0.253, 1.143, chalk);
    disk(p, x, top + 1.753, 0.28, 0.766, bronze);
  }
  const count = end ? 1 : layout(w, 10.479);
  const bw = w / count;
  const pitch = (h - (forty ? 6.487 : 2.5)) / s.floors;
  for (const [i, mid] of centres(count, x, bw).entries()) {
    const triple = forty && (wing || (w > 10 && w < 13.65) || (w > 15 && i % 3 === 1));
    const width = triple ? Math.min(7.9, bw * 0.742) : Math.min(3.671, bw * 0.468);
    const entry = f.front && i === Math.floor(count / 2);
    if (entry) {
      const threshold = forty ? 2.43 : 2.06;
      arcade(f, p, mid, threshold, 6.305, chalk, bronze);
      path(p, mid, 6.931, forty ? 40 : 10, 3.13);
    }
    for (let j = entry ? 1 : 0; j < s.floors; j++) {
      const y = (forty ? 4.19 : 3.281) + j * pitch,
        ht = forty ? 6.227 : 5.893;
      if (forty) {
        panel(p, mid, y - 0.63, 0.089, width + 0.942, ht + 1.159, chalk);
        if (triple) for (const d of pair) p.box(mid + (d * width) / 6, y, 0.284, 0.31, ht, 0.22, chalk);
      }
      light(f, p, mid, y, width, ht, forty ? bronze : 0x45382f, triple ? 3 : 1, 2, 0);
      if (!forty) ledge(p, mid, y - 0.539, width + 0.776, 0.338, chalk);
    }
  }
}

function broadway(f, p) {
  const { w, h } = f,
    x = w / 2;
  if (w < 5.996 || h < 36) return;
  cornice(f, p, h, 0x7c5440, bronze, 1.145, 1.564);
  ledge(p, x, 2.674, w, 0.659, granite);
  const n = f.front ? 10 : layout(w, 9.674);
  const pitch = w / n;
  for (const [i, a] of centres(n, x, pitch).entries()) {
    const entrance = f.front && (i === 2 || i === 7);
    if (entrance) {
      stair(f, p, a, 3.181, 7.814, 5.606, true);
      doorway(p, f, a, 3.187, 4.634, 7.739, 0x552e22, white, 2);
      for (const d of pair) porticoColumn(p, f, a + d * 3.442, 3.101, 2.577, 0.824, 8.315, white);
      p.box(a, 11.406, 1.604, 8.655, 1.137, 3.913, white);
      p.box(a, 12.521, 1.6, 8.973, 0.372, 4.312, bronze);
      if (f.fine) for (const u of centres(9, a, 0.882)) p.box(u, 12.87, 3.487, 0.109, 1.284, 0.117, black);
      p.box(a, 14.055, 3.487, 8.286, 0.11, 0.149, black);
      path(p, a, 6.38, 13, 5.481);
    }
    for (let j = entrance ? 1 : 0; j < 4; j++) {
      const y = 5.161 + 10.596 * j;
      light(f, p, a, y, 3.779, 6.452, black, 1, 2, 0);
      ledge(p, a, y - 0.549, 4.268, 0.366, j === 2 ? chalk : granite);
      if (j === 1) {
        archTrim(p, a, y + 5.977, 0.283, 2.493, 2.473, 0.609, 0x714032);
        for (const d of pair) p.box(a + d * 2.494, y - 0.217, 0.177, 0.514, 6.288, 0.34, 0x703d2c);
      }
      if (j === 2 || j === 1)
        p.form(
          [
            [a - 0.343, y + 6.581],
            [a + 0.343, y + 6.581],
            [a + 0.521, y + 7.766],
            [a - 0.521, y + 7.766],
          ],
          0.319,
          chalk,
        );
    }
  }
}

function terrace(f, p, s) {
  const { w, h } = f,
    x = w / 2,
    red = f.row === 15507,
    court = f.row === 7101;
  if (w < 5.087 || h < 30) return;
  const bay = court && w > 17 && w < 19 && at(f, 109.6);
  const lo = court ? 4.81 : 5.801;
  const pitch = (h - lo - 1.326) / s.floors;
  const cap = red ? 0xb29b83 : limestone;
  if (!red && !court) {
    panel(p, x, -1.81, 0.051, w, lo + 1.81, granite);
    if (f.front) for (const d of pair) quoins(f, p, -d, x + d * x, lo, h - lo - 1.642, 2.204, limestone);
  }
  for (const y of [lo, h - 2.139]) ledge(p, x, y - 0.441, w, 0.509, cap);
  if (court && bay) for (const d of pair) p.box(x + d * (x - 0.37), lo, 0.176, 0.783, h - lo, 0.538, cap);
  p.box(x, h - 0.423, 0.19, w, 0.443, 0.709, bronze);
  const n = bay ? 1 : f.front && !court ? (red ? 10 : 11) : layout(w, 10.032);
  const step = w / n;
  for (const [i, a] of centres(n, x, step).entries()) {
    const entry = court ? bay : f.front && (red ? i === 2 || i === 7 : i === 5);
    if (entry) {
      const y = red ? 4.236 : court ? 0.816 : 3.476;
      arcade(f, p, a, y, red ? 6.583 : 7.176, cap);
      if (!court) path(p, a, 6.314, 14.7, y * 1.617);
      continueWindows(f, p, a, n, step, lo, pitch, s, 1);
    } else {
      const ww = step < 8 ? 3.16 : 3.7;
      if (w > 16) {
        light(f, p, a, 1.195, ww, lo - 2.052, iron, 2, 1, 4);
        if (!red && !court && f.fine)
          archTrim(p, a, lo - 1.933, 0.283, ww / 2 + 0.143, 0.972, 0.238, limestone);
      }
      continueWindows(f, p, a, n, step, lo, pitch, s, 0);
    }
  }
}
function continueWindows(f, p, x, n, w, lo, pitch, s, j) {
  const width = w < 7.31 ? 2.896 : 3.557;
  for (; j < s.floors; j++) {
    const y = lo + 1.57 + j * pitch,
      hh = Math.min(6.408, pitch * 0.632);
    light(f, p, x, y, width, hh, iron, 1, 2, 0);
    if (f.row === 15507) lintel(f, p, x, y + hh + 0.265, width + 0.253, 0xbda684, 0.816, false);
    else if (f.row === 7366 || (n === 1 && at(f, 109.6)))
      lintel(f, p, x, y + hh + 0.245, width + 0.21, limestone, 0.316, j !== 3);
    else ledge(p, x, y - 0.56, width + 0.61, 0.364, granite);
  }
}

function bows(f, p) {
  const { w, h, row } = f,
    x = w / 2,
    ware = row === 7274;
  if (w < 3.466 || h < 28) return;
  const face = at(f, ware ? 109.86 : 281.98, 66);
  const t = ware ? 3 : 4,
    lo = ware ? 6.182 : 5.382;
  if (face && w > 5) {
    p.box(x, h - 2.09, 0.193, w, 0.372, 0.612, ware ? umber : 0xb77a5b);
    p.box(x, h - 0.397, 0.25, w, 0.387, 0.88, 0x875240);
  }
  ledge(p, x, lo - 0.5, w, 0.578, ware ? 0x98583a : 0xb78668);
  const n = w < 12 ? 1 : layout(w, 10.313),
    pitch = w / n;
  const span = (h - lo - 1.749) / t;
  for (const [i, a] of centres(n, x, pitch).entries()) {
    const entry = f.front && (ware || i === 1);
    if (entry) {
      arcade(f, p, a, ware ? 4.22 : 4.412, ware ? 5.988 : 6.46, ware ? 0x85563a : 0xad8368, bronze);
      path(p, a, ware ? 5.369 : 5.967, ware ? 27.11 : 9.83, 6.177);
    }
    const slim = pitch < 5.264;
    const pairSet = face && pitch > 8.979 && !ware;
    const width = Math.min(ware ? 3.337 : 3.075, pitch * 0.599);
    for (let j = entry ? 1 : 0; j < t; j++) {
      const y = lo + 1.694 + span * j;
      for (const u of centres(pairSet ? 2 : 1, a, 3.464)) {
        light(f, p, u, y, width, 5.821, ware ? black : 0xbdac7f, ware || slim ? 1 : 2, 2);
        if (ware) ledge(p, u, y - 0.534, width + 0.901, 0.347, 0xb78559);
      }
    }
  }
}

function turrets(f, p) {
  const { w, h } = f,
    x = w / 2;
  if (w < 4.8 || h < 30) return;
  if (f.front) {
    // Each rounded tower is split into sub-two-foot facets. A three-light
    // bay tangent to the existing half-round avoids a window on every slice.
    for (const origin of [-5.725, w + 5.602]) {
      for (const a of [-0.92, 0, 0.92]) {
        const t = offset(p, origin + 5.63 * Math.sin(a), 0, -0.757 + 5.63 * Math.cos(a), a);
        for (const y of [5.375, 17.077, 28.96]) {
          light(f, t, 0, y, 2.525, 6.188, 0x48302a, 1, 2);
          ledge(t, 0, y - 0.591, 3.188, 0.392, umber);
        }
        t.box(0, 38.939, 0.159, 5.762, 0.468, 0.667, umber);
      }
    }
    stair(f, p, 13.96, 3.132, 5.828, 5.74, true);
    doorway(p, f, 13.96, 3.13, 3.849, 8.061, 0x653d2d, bronze);
    path(p, 13.96, 5.721, 19, 5.433);
  }
  panel(p, x, 26.551, 0.033, w, h - 26.551, 0x686568);
  ledge(p, x, 25.948, w, 0.647, umber);
  cornice(f, p, h, bronze, slate, 0.755);
  const n = layout(w, 11.722);
  for (const [i, a] of centres(n, x, w / n).entries())
    for (let j = 0; j < 3; j++) {
      if (!j && i === 1 && f.front) continue;
      const y = 5.269 + j * 11.737;
      light(f, p, a, y, j === 1 ? 5.646 : 3.512, 6.161, 0x432e2a, j === 1 ? 2 : 1, 2);
      lintel(f, p, a, y + 6.439, j === 1 ? 5.746 : 3.689, j === 2 ? bronze : 0x6a3523, 0.453, false);
    }
}

export function drawPrescott(f, p, s) {
  switch (f.row) {
    case 7797:
    case 7723:
      highCourt(f, p, s);
      break;
    case 7530:
      broadway(f, p);
      break;
    case 15507:
    case 7366:
    case 7101:
      terrace(f, p, s);
      break;
    case 7136:
    case 7274:
      bows(f, p);
      break;
    case 7412:
      turrets(f, p);
      break;
    default:
      return false;
  }
  return true;
}
