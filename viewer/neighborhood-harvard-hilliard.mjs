// The shingled row on Hilliard and the turn back to Mount Auburn.
// Door and porch axes use the gaps in existing site walls and fences.
import {
  at,
  centres,
  grade,
  pair,
  offset,
  panel,
  light,
  doorway,
  stair,
  white,
  bronze,
  green,
  slate,
  cornice,
  shutters,
  pediment,
  rail,
  arched,
  archTrim,
} from "./neighborhood-harvard-joinery.mjs";
import { clapboard, porchRail, cottageSide } from "./neighborhood-harvard-cottages.mjs";
import { porch, oriel, path } from "./neighborhood-harvard-courts.mjs";

const timber = {
  kind: "wood",
  use: "residential",
  blank: true,
  upper: true,
  section: true,
  minH: 3.88,
  roof: 0x555c5e,
  floors: 2,
};
const ivory = 0xebe4cf,
  cream = 0xf0dfb7,
  forest = 0x314631,
  flax = 0xdbc699,
  cedar = 0x645143,
  deep = 0x302a26;
export const hilliard = {
  7566: {
    ...timber,
    id: "332-7",
    name: "20 Hilliard row",
    bearing: 317.83,
    frontWidth: 61.32,
    tone: 0x624c3c,
  },
  7580: {
    ...timber,
    id: "329-5",
    name: "17 Hilliard Street",
    bearing: 138.16,
    frontWidth: 11.43,
    tone: 0xbdbca8,
  },
  7527: {
    ...timber,
    id: "329-31",
    name: "19 Hilliard Street",
    bearing: 116.48,
    frontWidth: 7.86,
    frontX: -3253.3,
    frontY: -1473.9,
    tone: 0x51697c,
  },
  7542: {
    ...timber,
    id: "329-28",
    name: "141 Mount Auburn",
    bearing: 206.33,
    frontWidth: 38.59,
    tone: 0xb8b8ae,
  },
  17462: {
    ...timber,
    id: "329-30",
    name: "137 Mount Auburn",
    bearing: 205.88,
    frontWidth: 24.33,
    tone: 0xcecbc5,
    floors: 3,
    roof: 0x454d50,
  },
  7425: {
    ...timber,
    id: "356-10",
    name: "142 Mount Auburn",
    bearing: 25.76,
    frontWidth: 14.34,
    tone: 0xb8bd9f,
    minW: 2.97,
  },
  7372: {
    ...timber,
    id: "356-4",
    name: "138 Mount Auburn",
    bearing: 26.73,
    frontWidth: 35.75,
    tone: 0xd7b578,
    minW: 2,
  },
  7334: {
    ...timber,
    id: "356-19",
    name: "134 Mount Auburn",
    bearing: 28.15,
    frontWidth: 24.25,
    tone: 0xc5c4b8,
  },
  7285: {
    ...timber,
    id: "356-23",
    name: "University Green · wood gable",
    bearing: 26.82,
    frontWidth: 25.2,
    tone: 0xb2bebc,
  },
};

function gable(f, p, x, y, w, rise, frame = ivory) {
  for (const d of pair) {
    rail(p, x + d * (w / 2 + 0.351), y - 0.076, x, y + rise + 0.117, 0.253, 0.377, 0.686, frame);
    if (f.fine) rail(p, x + d * (w / 2 - 0.128), y - 0.358, x, y + rise - 0.536, 0.173, 0.171, 0.615, frame);
  }
}

function row(f, p) {
  const { w, h } = f,
    x = w / 2;
  if (f.base > 23) {
    if (!at(f, 317, 4) || w < 4.34 || h < 4.37) return;
    const n = w > 13 ? 3 : w > 9 ? 2 : 1,
      span = Math.min(3.81, w / n - 0.889);
    const tall = Math.abs(f.right - f.left) > 3;
    for (const a of centres(n, x, w / n)) light(f, p, a, 0.41, span, Math.min(h - 0.979, 5.571), white, 2, 3);
    if (tall) {
      const left = f.left > f.right;
      rail(p, left ? 0 : w, Math.max(f.left, f.right), left ? w : 0, h, 0.257, 0.41, 0.891, white);
      const d = left ? 1 : -1;
      const a = left ? 0 : w;
      p.form(
        [
          [a, h],
          [a, Math.max(f.left, f.right)],
          [a + d * w, h],
        ],
        0.075,
        ivory,
      );
      for (let i = 0; i < 4; i++) {
        const u = a + d * (0.46 + i * 1.192);
        panel(p, u, h, 0.154, 0.426, Math.max(0.26, 4.292 - i * 0.98), slate);
      }
    } else {
      p.box(x, h - 0.36, 0.246, w + 0.219, 0.413, 0.781, white);
      if (w > 10 && w < 12.2) {
        gable(f, p, x, h, w, 6.985);
        p.form(
          [
            [0, h],
            [w, h],
            [x, h + 6.956],
          ],
          0.075,
          ivory,
        );
        for (let i = -2; i <= 2; i++)
          panel(p, x + i * 1.514, h, 0.134, 0.425, 6.368 - Math.abs(i) * 1.968, cedar);
      }
    }
    return;
  }
  if (at(f, 317.8, 3) && !f.base && w > 20) {
    p.box(x, -1.287, 0.083, w, 3.557, 0.314, 0x8f8174);
    const xs = f.front ? [2.134, 11.792, 21.141, 29.35, 36.741, 46.812, 56.993] : [w * 0.238, w * 0.728];
    const entries = f.front ? [0, 4, 6] : [];
    for (const [i, a] of xs.entries()) {
      const door = entries.includes(i);
      const span = w > 30 ? Math.min(7.11, a * 1.51, (w - a) * 1.54) : 7.5;
      if (door) {
        const y = grade(f, a) + 2.046;
        if (!i) {
          doorway(p, f, a, y, 3.565, 7.387, green, ivory);
          stair(f, p, a, y, 4.71, 4.42, true);
        } else porch(f, p, a, y, 6.03, 8.554, 2.877, deep, white);
        path(p, a, 5.41, 12.44, 4.21);
      } else {
        const t = span / 2 - 0.438;
        for (const d of pair) light(f, p, a + d * (t + 0.407) * 0.5, 3.068, t, 7.513, ivory, 2, 3);
        p.box(a, 2.277, 0.173, span + 0.403, 0.655, 0.487, ivory);
        if (f.fine)
          for (const u of centres(4, a, span / 4)) panel(p, u, 2.36, 0.438, span * 0.171, 0.495, 0xb3a790);
      }
      const n = span > 6 ? 2 : 1,
        s = span / n;
      for (const b of centres(n, a, s)) light(f, p, b, 14.384, s - 0.622, 6.351, white, 2, 3);
    }
    p.box(x, 12.25, 0.125, w, 0.244, 0.354, 0x432d23);
    cornice(f, p, h, ivory, 0x887661, 0.942);
    if (!f.front && w > 22 && w < 26) {
      const mid = w > 24 ? 12.65 : 10.418;
      rail(p, -0.28, h - 0.138, mid, 37.891, 0.302, 0.751, 1.177, ivory);
      rail(p, w + 0.28, h - 0.138, mid, 37.891, 0.302, 0.751, 1.177, ivory);
      for (const a of centres(3, mid, 3.718)) light(f, p, a, 25.548, 3.189, 4.722, white, 2, 2);
      if (f.fine) {
        for (const u of [-3.18, 0, 3.18])
          p.box(mid + u, 30.537, 0.163, 0.429, u === 0 ? 6.79 : 3.679, 0.437, ivory);
        rail(p, mid - 5.178, 30.301, mid - 0.287, 34.66, 0.276, 0.36, 0.415, ivory);
        rail(p, mid + 5.178, 30.301, mid + 0.287, 34.66, 0.276, 0.36, 0.415, ivory);
      }
    }
    return;
  }
  if (w > 6 && h > 16) cottageSide(f, p, ivory);
}

function hilliardHouses(f, p) {
  const { w, h, row, base } = f,
    x = w / 2;
  if (row === 7580 && at(f, 138, 2)) {
    if (f.front) {
      gable(f, p, 11.83, 25.953, 24.32, 6.51);
      light(f, p, 11.82, 26.25, 4.214, 3.399, ivory, 2, 2);
      light(f, p, x, 4.326, 3.765, 6.14, ivory, 2, 3);
      shutters(f, p, x, 4.326, 3.765, 6.14);
      for (const a of [5.67, 17.808]) {
        light(f, p, a, 15.259, 4.138, 6.418, white, 2, 3);
        shutters(f, p, a, 15.259, 4.138, 6.418);
      }
      cornice({ ...f, w: 24.037 }, p, 25.665, ivory, forest, 0.872);
    } else if (!base) {
      const y = grade(f, x) + 2.168;
      porch(f, p, x, y, 8.28, 8.67, 1.95, forest, ivory);
      p.box(x, h - 0.41, 0.239, w, 0.407, 0.651, ivory);
    }
    return;
  }
  if (row === 7527 && at(f, 116.5, 3)) {
    if (base > 24) {
      // Two higher dormer cheeks separated by a lower ribbon of lights.
      const end = w * 0.211;
      for (const d of pair) {
        const a = x + d * (x - end * 0.62);
        p.box(a, 0.081, 0.041, end, 5.67, 0.294, 0x415768);
        light(f, offset(p, 0, 0, 0.189), a, 0.439, 3.343, 4.566, white, 2, 2);
        pediment(p, f, a, 5.603, end + 0.495, 1.293, 0.152, white, 0x456075);
      }
      for (const a of centres(4, x, 3.72)) light(f, p, a, 1.106, 3.117, 2.79, ivory, 2, 2);
      return;
    }
    if (f.front) {
      const y = grade(f, x) + 2.47;
      porch(f, p, x, y, 6.46, 8.02, 1.966, 0x99392e, ivory, 1);
      path(p, x, 4.231, 14.026, 3.947);
    } else if (base > 20) {
      if (w > 4.2) light(f, p, x, 1.33, 3.415, 5.028, ivory, 2, 3);
    } else if (base > 12) {
      light(f, p, x, 1.582, 3.765, 5.963, white, 2, 3);
    } else if (w > 14) {
      const bay = w > 15 && w < 17;
      if (bay) oriel(f, p, x, 2.663, 10.915, 8.764, 2.741, 0x63788a, ivory, white);
      const xs = bay ? [x] : centres(2, x, w / 2);
      for (const a of xs) {
        if (!bay) light(f, p, a, 4.169, 3.942, 6.17, ivory, 2, 3);
        light(f, p, a, 15.077, 3.874, 6.419, white, 2, 3);
        p.box(a, 21.931, 0.291, 5.226, 0.344, 0.648, ivory);
      }
      cornice(f, p, h, white, slate, 0.957);
    }
    return;
  }
  if (w > 5 && h > 8) {
    clapboard(f, p);
    cottageSide(f, p, white, 10.5, row === 7580 ? forest : null);
  }
}

function oldGables(f, p) {
  const { w, h, row } = f,
    x = w / 2;
  if (!f.front) {
    if (w < 6.75 || h < 8 || f.base) return;
    clapboard(f, p);
    cottageSide(f, p);
    if (row === 7542 && at(f, 296, 4) && w > 19) {
      light(f, p, x, 21.417, 2.914, 3.464, ivory, 3, 3);
      gable(f, p, x, h, w, 7.201);
    }
    return;
  }
  clapboard(f, p, ivory, 2.159);
  if (row === 7542) {
    for (const [k, a] of centres(4, x, w / 4).entries()) {
      if (k === 3) {
        const y = grade(f, a) + 0.867;
        doorway(p, f, a, y, 4.127, 7.436, 0x613a2f, ivory);
        stair(f, p, a, y, 5.34, 2.241);
        path(p, a, 5.34, 10.3, 2.04);
      } else light(f, p, a, 3.747, 3.249, 5.378, ivory, 3, 4);
      light(f, p, a, 12.166, 3.234, 5.341, ivory, 3, 4);
    }
    return;
  }
  const replica = row === 7285;
  const a = replica ? 5.562 : w - 5.076,
    t = 3.463;
  const y = grade(f, a) + 3.257;
  const start = replica ? 17.86 : 5.538;
  for (const q of centres(3, x, (w - 9.9) / 2)) {
    if (Math.abs(q - a) > 3.01) light(f, p, q, 5.722, t, 5.676, white, 2, 3);
    light(f, p, q, 15.494, t, 5.516, white, 2, 3);
  }
  gable(f, p, x, h, w, replica ? 10.23 : 8.764);
  light(f, p, x, h + 0.844, 3.576, 4.017, white, 2, 2);
  doorway(p, f, a, y, 4.613, 7.614, replica ? green : 0x733a32, white);
  const porchW = 16.191,
    c = (start + a) / 2;
  p.box(c, y - 0.469, 2.152, porchW, 0.58, 4.315, 0xc1b8a1);
  p.box(c, y - 3.423, 1.996, porchW, 3.099, 4.058, 0x8b776c);
  p.box(a, y + 7.877, 0.821, 6.252, 0.511, 1.874, ivory);
  if (replica) {
    // The street fence lasts beyond the house. Return the stairs sideways.
    const end = c + porchW / 2;
    const steps = offset(p, end, 0, 2.183, Math.PI / 2);
    stair({ ...f, rise: (u, d) => f.rise?.(end + d, 2.183 - u) ?? 0 }, steps, 0, y, 4.25, 4.487, true);
    porchRail(f, p, c, y, 4.149, porchW - 0.278, ivory);
  } else {
    stair(f, p, start, y, 5.778, 9.387, true);
    porchRail(f, p, c + 3.667, y, 4.493, porchW - 7.413, white);
    path(p, start, 5.467, 19, 8.978);
  }
}

function pale(f, p) {
  const { w, h } = f,
    x = w / 2;
  if (!at(f, 206, 3)) {
    if (w > 6 && h > 15) cottageSide(f, p, deep, 11);
    return;
  }
  if (f.front) {
    gable(f, p, x, h, w, 12.807, 0x363938);
    for (const [a, b] of [
      [3.971, 3.297],
      [11.743, 6.611],
    ]) {
      light(f, p, a, 14.159, b, 6.222, deep, 2, 2);
      if (a > 6) light(f, p, a, 24.56, b, 6.028, deep, 2, 2);
      else light(f, p, a + 0.59, 24.216, b - 0.36, 2.053, deep, 2, 1);
    }
    if (f.fine) for (const d of pair) panel(p, x + d * 6.756, 29.415, 0.281, 0.596, 0.868, deep);
  } else if (w > 19) {
    const b = grade(f, 5.011) + 0.319;
    panel(p, x, -0.5, 0.111, w, 1.24, slate);
    doorway(p, f, 4.27, b, 4.124, 8.422, deep, deep, 1);
    stair(f, p, 4.27, b, 5.289, 0.683);
    light(f, p, 12.692, 2.817, 6.964, 6.477, deep, 2, 2);
    p.box(x, 10.446, 0.487, w + 0.211, 0.489, 1.008, deep);
    path(p, 4.27, 5.23, 8.114, 0.61);
  } else {
    f.tone = 0x49494b;
    f.kind = "metal";
    for (const a of centres(7, x, w / 7)) panel(p, a, 0, 0.144, 0.068, h, 0x363c40);
    light(f, p, x, 13.747, w * 0.615, 5.226, deep, 1, 1);
  }
}

function sage(f, p) {
  const { w, h } = f,
    x = w / 2;
  if (f.base > 25) {
    if (w > 4.231) light(f, p, x, 0.387, w * 0.62, h - 1.387, forest, 2, 2);
    return;
  }
  if (h < 19 || w < 3.7) return;
  if (!at(f, 26, 54)) {
    cottageSide(f, p, forest);
    return;
  }
  if (f.front || w > 7.87) {
    const a = f.front ? 4.08 : x;
    const y = grade(f, a) + 3.638;
    arched(p, a, y + 6.56, 0.125, 3.015, 2.819, y, 0x3c372e);
    archTrim(p, a, y + 6.56, 0.173, 3.026, 2.819, 0.56, forest);
    doorway(offset(p, 0, 0, 0.133), f, a, y, 3.783, 6.547, forest, forest);
    stair(f, p, a, y, 6.195, 5.945, true);
    path(p, a, 6.006, 11.043, 5.695);
    if (f.front) light(f, p, 10.686, 5.513, 3.29, 5.827, forest, 1, 2);
    for (const b of centres(f.front ? 2 : 1, x, 6.864)) light(f, p, b, 15.291, 3.818, 6.547, forest, 1, 2);
  } else {
    for (const a of [0.248, w - 0.248]) p.box(a, 0.106, 0.141, 0.482, h - 0.922, 0.341, forest);
    for (const y of [4.937, 15.302]) light(f, p, x, y, w * 0.689, 6.419, forest, 1, 2);
    if (f.fine) for (const y of [3.308, 13.957, 22.783]) p.box(x, y, 0.151, w, 0.252, 0.42, forest);
  }
  cornice(f, p, h, forest, 0x7b795c, 0.757);
}
function butter(f, p) {
  const { w, h } = f,
    x = w / 2;
  if (f.front) {
    for (const a of centres(2, x, 16.81)) {
      oriel(f, p, a, 2.11, 11.648, 9.995, 2.91, 0xd6bd86, cream, bronze);
      light(f, p, a, 15.58, 4.262, 6.716, cream, 1, 2);
    }
    cornice(f, p, h, cream, bronze, 0.944);
  } else if (f.base > 28 && w < 3) {
    light(f, p, x, 0.291, w - 0.52, h - 0.651, cream, 1, 2);
  } else if (!f.base && w > 6 && h > 10) cottageSide(f, p, cream);
}
export function drawHilliard(f, p) {
  switch (f.row) {
    case 7566:
      row(f, p);
      break;
    case 7527:
    case 7580:
      hilliardHouses(f, p);
      break;
    case 7285:
    case 7334:
    case 7542:
      oldGables(f, p);
      break;
    case 17462:
      pale(f, p);
      break;
    case 7425:
      sage(f, p);
      break;
    case 7372:
      butter(f, p);
      break;
    default:
      return false;
  }
  return true;
}
