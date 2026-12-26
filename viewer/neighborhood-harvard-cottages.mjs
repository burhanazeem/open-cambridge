// Timber buildings interleaved with the institutional blocks. Preserve
// the porch setbacks, different roof forms and short gable returns.
import {
  at,
  layout,
  grade,
  centres,
  pair,
  offset,
  panel,
  light,
  shutters,
  stair,
  lamp,
  fan,
  cornice,
  white,
  black,
  green,
  slate,
  limestone,
  granite,
  warm,
  brass,
  ledge,
  doorway,
  porticoColumn,
  pediment,
  disk,
  rail,
} from "./neighborhood-harvard-joinery.mjs";

const house = { kind: "wood", roof: slate, blank: true, use: "residential", upper: true, section: true };
export const cottages = {
  6424: {
    ...house,
    id: "405-13",
    name: "41 Winthrop Street",
    tone: 0xe0bd73,
    floors: 2,
    bearing: 203.5,
    frontWidth: 18.79,
    crown: [21.63, 0x9d4d3c, "brick"],
  },
  6554: {
    ...house,
    id: "405-14",
    name: "53 Dunster Street",
    tone: 0xe1d7bf,
    floors: 3,
    bearing: 121.31,
    frontWidth: 28.01,
    minH: 5,
    roof: 0x505457,
    crown: [33.97, 0x904535, "brick"],
  },
  6342: {
    ...house,
    id: "405-21",
    name: "69 Dunster Street",
    tone: 0xe7e0ca,
    floors: 2,
    bearing: 27.05,
    frontWidth: 40.82,
    crown: [21.86, 0x884135, "brick"],
  },
  6262: {
    ...house,
    id: "405-24",
    name: "71–77 Dunster Street",
    tone: 0xb68c6a,
    floors: 3,
    bearing: 113.01,
    minW: 2.88,
    frontWidth: 19.08,
  },
  6317: {
    ...house,
    id: "405-23",
    name: "17 South Street",
    tone: 0xb0a797,
    floors: 1,
    bearing: 205.39,
    minH: 4,
    frontWidth: 18.48,
  },
  6339: {
    ...house,
    id: "405-22",
    name: "21 South Street",
    tone: 0xc9c3b4,
    floors: 2,
    bearing: 210.4,
    frontWidth: 24.13,
  },
  6497: {
    ...house,
    id: "401-8",
    name: "9 Bow Street",
    tone: 0xb9af99,
    floors: 3,
    bearing: 80.94,
    minH: 5.6,
    frontWidth: 12.12,
    use: "academic",
    crown: [32.5, 0x8b5642, "brick"],
  },
  6219: {
    ...house,
    id: "438-5",
    name: "43–45 Mt Auburn Street",
    tone: 0xe4e1d6,
    floors: 2,
    bearing: 19.42,
    frontWidth: 30.64,
    use: "office",
    crown: [34.45, 0x964739, "brick"],
  },
};

export function clapboard(f, p, trim = white, base = 1.52) {
  const { w, h } = f,
    x = w / 2;
  const y = f.base > 1 ? 0 : base;
  if (!f.base) {
    const low = Math.min(-1.59, grade(f, 0) - 0.47, grade(f, w) - 0.47);
    panel(p, x, low, 0.037, w, y - low, granite);
    ledge(p, x, y - 0.26, w, 0.423, trim);
  }
  if (h > 9) cornice(f, p, h, trim, 0xad9981, 0.893);
  if (w > 5.524 && h > y + 2.184)
    for (const d of pair) p.box(x + d * (x - 0.316), y, 0.173, 0.579, h - y - 1.129, 0.347, trim);
}

export function porchRail(f, p, x, y, z, w, trim = white, h = 2.883) {
  const count = Math.max(2, layout(w, f.fine ? 0.451 : 0.892));
  for (const a of centres(count, x, w / count)) p.box(a, y + 0.354, z, 0.18, h - 0.452, 0.196, trim);
  p.box(x, y + 0.258, z, w, 0.196, 0.299, trim);
  p.box(x, y + h - 0.162, z, w, 0.226, 0.398, trim);
}

export function cottageSide(f, p, trim = white, pitch = 9.5, shade = null) {
  const { w, h } = f,
    x = w * 0.5;
  if (w < 4.51 || h < 9.43) return;
  const n = layout(w, pitch),
    l = Math.max(1, Math.floor((h + 1.415) / 9.483));
  const grid = (h - 3) / l;
  for (const a of centres(n, x, w / n))
    for (let j = 0; j < l; j++) {
      const y = 2.207 + j * grid + grid * 0.15,
        span = Math.min(3.276, (w / n) * 0.46),
        t = Math.min(6.386, grid * 0.666);
      light(f, p, a, y, span, t, trim, 3, t > 4.14 ? 4 : 2);
      if (shade && w / n > 7.356) shutters(f, p, a, y, span, t, shade);
    }
}

function chimney(f, p) {
  f.kind = "brick";
  f.tone = 0x8a4d3c;
  ledge(p, f.w / 2, f.h - 0.69, f.w + 0.347, 0.586, 0x69372b, 0.687);
}

function dunster(f, p) {
  const { w, h, base } = f,
    x = w / 2;
  if (base > 31) {
    if (w > 5 && at(f, 211)) {
      f.tone = 0xe2dacc;
      f.kind = "wood";
      light(f, p, x, 0.368, 3.831, 4.276, white, 3, 4);
      pediment(p, f, x, h - 0.259, w + 0.442, 1.522, 0.367, white, warm);
    } else chimney(f, p);
    return;
  }
  if (f.front) {
    clapboard(f, p);
    pediment(p, f, x, 32.055, 28.452, 8.284, 0.681, white, null);
    for (const a of centres(2, x, 2.916)) light(f, p, a, 33.222, 2.442, 3.495, white, 3, 2);
    for (const [j, a] of centres(3, x, 8.613).entries())
      for (const y of [3.615, 13.364, 23.144]) {
        if (j === 2 && y < 5) continue;
        light(f, p, a, y, 2.988, 5.945, white, 3, 4);
        shutters(f, p, a, y, 2.988, 5.945, 0x20322a);
        if (f.fine) ledge(p, a, y + 6.231, 3.711, 0.347, white);
      }
    const d = x + 8.607;
    stair(f, p, d, 2.565, 6.986, 3.84, true);
    p.apron?.([
      [d - 3.186, 3.72],
      [d + 3.186, 3.72],
      [d + 3.186, 13.4],
      [d - 3.186, 14.381],
    ]);
    doorway(p, f, d, 2.565, 3.122, 7.368, green, white);
    for (const k of pair) {
      light(f, p, d + k * 2.13, 4.63, 0.715, 5.13, white, 1, 4);
      porticoColumn(p, f, d + k * 3.29, 2.46, 1.43, 0.778, 8.084, white);
    }
    p.box(d, 10.47, 0.994, 8.039, 0.917, 2.478, white);
    p.box(d, 11.311, 1.113, 8.247, 0.278, 2.788, limestone);
    if (f.fine) lamp(f, p, d - 4.22, 7.85, 0.644, 0.547);
    return;
  }
  if (w > 34 && at(f, 211)) {
    if (!base) {
      panel(p, x, -0.76, 0.079, w, 2.53, granite);
      panel(p, x, 1.731, 0.064, w, 9.758, 0x8a7b69);
      for (const a of centres(5, x, 7.625)) light(f, p, a, 3.756, 3.165, 5.999, white, 3, 4);
      cornice(f, p, h, white, 0xbda483, 0.806);
      for (const a of centres(6, x, 7.579)) porticoColumn(p, f, a, 1.537, 1.06, 0.747, 9.651, white);
      for (const a of centres(5, x, 7.579)) porchRail(f, p, a, 1.451, 1.071, 7.231);
    } else {
      cornice(f, p, h, white, limestone, 1);
      for (const y of [1.14, 9.71])
        for (const a of centres(4, x, 8.072)) {
          light(f, p, a, y, 2.926, 5.431, white, 3, 4);
          shutters(f, p, a, y, 2.926, 5.431, 0x273528);
        }
    }
    return;
  }
  if (base > 3) return;
  clapboard(f, p);
  cottageSide(f, p, white, 10.634, 0x26342b);
}

function hip(f, p) {
  const { w, h } = f,
    x = w / 2;
  if (f.base > 20) return chimney(f, p);
  if (f.base > 2) return;
  clapboard(f, p, white, 1.317);
  if (!f.front) {
    cottageSide(f, p, white, 9.187, 0x324536);
    return;
  }
  for (const [i, a] of centres(5, x, 7.827).entries())
    for (const y of [3.357, 12.771]) {
      if (y < 4 && i === 2) continue;
      light(f, p, a, y, 2.791, 5.219, white, 3, 4);
      shutters(f, p, a, y, 2.791, 5.219, green);
    }
  stair(f, p, x, 1.912, 6.042, 2.841, true);
  doorway(p, f, x, 1.912, 3.193, 7.191, 0x59372a, white);
  fan(p, f, x, 9.239, 1.777, 0.776);
  for (const d of pair) light(f, p, x + d * 2.208, 3.291, 0.629, 5.688, white, 1, 4);
  p.box(x, 10.353, 0.378, 6.283, 0.444, 1.064, white);
}

function bays(f, p) {
  const { w, h } = f,
    x = w / 2;
  if (f.base || w < 2.861) return;
  const trim = 0xe3d1a7,
    band = 0x6a392c;
  const bay = w < 7.048;
  const side = bay && !at(f, 113, 6);
  panel(p, x, -1.994, 0.079, w, 3.74, 0x91685a);
  for (const y of [1.42, 10.27, 18.571]) {
    p.box(x, y, 0.219, w, 0.334, 0.558, band);
    p.box(x, y + 0.309, 0.163, w, 0.178, 0.444, trim);
  }
  cornice(f, p, h, trim, band, 0.961);
  if (h < 21) return;
  for (let j = 0; j < 3; j++) {
    const y = 3.117 + j * 8.243;
    const n = bay ? 1 : f.front ? 2 : layout(w, 9.385);
    for (const a of centres(n, x, w / n)) {
      if (!j && f.front) {
        stair(f, p, a, 1.993, 5.312, 3.51, true);
        doorway(p, f, a, 1.993, 3.537, 6.694, 0x51422f, trim);
        p.box(a, 8.816, 0.481, 5.131, 0.479, 1.261, trim);
        continue;
      }
      const l = side ? 1.86 : Math.min(w / n - 0.956, 3.376);
      light(f, p, a, y, l, 5.476, trim, 2, 4);
      if (!side) ledge(p, a, y + 5.664, l + 0.814, 0.431, band);
      if (!j && bay && w > 5 && f.fine) {
        panel(p, a, 2.095, 0.172, l + 0.53, 0.516, band);
        panel(p, a, 2.184, 0.222, l + 0.213, 0.326, trim);
      }
    }
  }
}

function gable(f, p) {
  const { w, h, base } = f,
    x = w / 2;
  if (base > 20) return chimney(f, p);
  if (base > 2) return;
  const little = f.row === 6317;
  const home = f.row === 6424;
  const trim = little ? 0xe1d8bc : white;
  const y = little ? 3.52 : home ? 1.624 : 1.929;
  clapboard(f, p, trim, y - 0.243);
  if (!f.front) {
    if (little && at(f, 115) && w < 5.15 && h > 20) {
      light(f, p, x, 15.76, 2.586, 2.946, trim, 2, 2);
      pediment(p, f, x, h, w, 1.213, 0.334, trim, limestone);
    }
    cottageSide(f, p, trim, 10.87, home ? black : null);
    return;
  }
  const rise = little ? 6.09 : home ? 7.04 : 6.785;
  pediment(p, f, x, h - 0.071, w + 0.6, rise, 0.47, trim, null);
  if (little) light(f, p, x, h + 0.428, 2.44, 2.941, trim, 2, 2);
  else for (const a of centres(2, x, 2.57)) light(f, p, a, h + 0.582, 2.035, 3.02, trim, 2, 2);
  // Two retaining walls stop 4.2 ft apart. Fit the stair in that gap.
  const door = little ? 10.054 : home ? x : x + w * 0.29;
  stair(f, p, door, y, little ? 3.423 : 4.939, little ? 5.88 : 3.016, true);
  doorway(p, f, door, y, 3.311, 6.768, little ? 0x4c3b32 : green, trim);
  for (const d of pair) p.box(door + d * 2.186, y, 0.318, 0.411, 7.589, 0.64, trim);
  p.box(door, y + 7.203, 0.521, 5.465, 0.552, 1.238, trim);
  if (little) {
    p.apron?.([
      [door - 1.71, 5.76],
      [door + 1.71, 5.76],
      [door + 1.84, 8.125],
      [door - 1.84, 8.125],
    ]);
    for (const d of pair) light(f, p, door + d * 5.157, 5.686, 2.846, 5.043, trim, 3, 4);
    p.box(x, 3.312, 0.231, w, 0.303, 0.587, granite);
    lamp(f, p, door - 2.89, 8.712, 0.614, 0.517);
    return;
  }
  for (const [i, a] of centres(3, x, w * 0.303).entries()) {
    for (const [j, b] of [3.727, 12.737].entries()) {
      if (!j && i === (home ? 1 : 2)) continue;
      light(f, p, a, b, 2.452, 4.871, trim, 3, 4);
      if (home) shutters(f, p, a, b, 2.452, 4.871, 0x222c25);
    }
  }
}

function mullen(f, p) {
  const { w, h, base } = f,
    x = w / 2;
  const rim = 0x75473b,
    green = 0x3b5344;
  if (base > 30) return chimney(f, p);
  if (base > 22) {
    if (h < 6.45 && w > 4 && w < 5.351 && at(f, 81, 3)) {
      f.tone = 0x86775e;
      light(f, p, x, 0.258, 2.974, 4.886, white, 3, 4);
      p.box(x, h - 0.494, 0.295, w + 0.321, 0.44, 0.78, green);
    }
    return;
  }
  if (base > 2 || w < 3.069) return;
  const front = at(f, 81, 48);
  const cut = w < 5;
  const trim = 0xe3d7bd;
  for (const t of [2.192, 12.257]) {
    p.box(x, t, 0.146, w, 0.427, 0.436, rim);
    p.box(x, t + 0.389, 0.189, w, 0.173, 0.485, trim);
  }
  panel(p, x, -1.96, 0.037, w, 4.131, 0x8f7365);
  cornice(f, p, h, green, rim, 0.892);
  if (f.front) {
    doorway(p, f, x, 2.625, 4.821, 7.792, 0x552e26, trim, 2);
    stair(f, p, x, 2.628, 9.592, 4.813, true);
    for (const d of pair) {
      porticoColumn(p, f, x + d * 4.395, 2.498, 1.49, 0.615, 8.461, trim);
      lamp(f, p, x + d * 3.267, 7.31, 0.56, 0.415);
      rail(p, x + d * 4.397, 9.251, x + d * 2.864, 10.98, 1.498, 0.228, 0.314, rim);
    }
    p.box(x, 10.86, 1.12, 10.43, 0.49, 2.469, trim);
    pediment(p, f, x, 11.336, 10.57, 2.597, 2.388, trim, green);
    disk(p, x, 12.224, 2.481, 0.558, brass);
  }
  const n = f.front ? 2 : layout(w, 9.277);
  for (const [k, y] of [4.233, 14.935].entries())
    for (const a of centres(n, x, w / n)) {
      if (!k && f.front) continue;
      const s = Math.min(w / n - 1.13, 3.242);
      if (s < 1.571) continue;
      light(f, p, a, y, s, 5.779, trim, 2, 4);
      if (front) {
        p.box(a, y + 6.074, 0.223, s + 0.621, 0.291, 0.539, rim);
        if (k && f.fine) for (const b of centres(3, a, s / 3)) disk(p, b, y + 6.688, 0.121, 0.151, trim, 8);
      }
    }
  if (front && !cut && w < 7 && f.fine)
    for (const d of pair) {
      const a = x + d * (x - 0.581);
      p.box(a, 12.351, 0.275, 0.427, 1.131, 0.499, trim);
      p.box(a, h - 2.03, 0.24, 0.356, 1.216, 0.468, rim);
    }
}

function balcony(f, p) {
  const { w, h, base } = f,
    x = w / 2;
  if (base > 28) return chimney(f, p);
  if (f.front) {
    panel(p, x, -0.61, 0.082, w, 13.436, 0xb3a58e);
    for (const a of centres(4, x, 7.15)) porticoColumn(p, f, a, 1.267, 1.15, 0.881, 10.778, white);
    stair(f, p, x, 1.48, 6.083, 3.378);
    doorway(p, f, x, 1.48, 4.497, 7.866, green, white, 2);
    for (const d of pair) {
      light(f, p, x + d * 7.02, 3.17, 4.327, 6.628, white, 3, 4);
      porchRail(f, p, x + d * 8.887, 1.312, 1.179, 10.567);
    }
    p.box(x, 11.699, 0.687, w, 1.289, 2.521, white);
    p.box(x, 12.872, 0.953, w + 0.59, 0.364, 2.273, limestone);
    porchRail(f, p, x, 13.186, 0.408, w);
    for (const a of centres(5, x, (w - 0.71) / 4)) p.box(a, 13.21, 0.403, 0.531, 3.115, 0.671, white);
    return;
  }
  if (base > 10 && w > 29) {
    // A 36.9 ft raised strip in front of the pitch is distinct from the
    // 30.5 ft second-story opening underneath. Preserve both setbacks.
    const high = offset(p, x - 1.3, h + 0.287, -0.586);
    panel(high, 0, 0.122, 0.037, 36.61, 4.07, 0xc5c2b9);
    for (const a of centres(6, 0, 5.77)) light(f, high, a, 0.593, 3.767, 2.816, white, 2, 2);
    high.box(0, 4.01, 0.216, 37.39, 0.344, 0.716, white);
    cornice(f, p, h, white, limestone, 0.927);
    for (const a of centres(4, x, 7.672)) light(f, p, a, 1.774, 3.417, 6.773, white, 3, 4);
    return;
  }
  if (!base && at(f, 25) && w > 24 && w < 29) {
    cornice(f, p, h, white, limestone, 1.135);
    for (const a of centres(3, x, 7.339)) light(f, p, a, 4.21, 5.63, 6.986, white, 3, 3, 1);
    ledge(p, x, 3.435, w, 0.413, granite);
    return;
  }
  if (base > 2) return;
  clapboard(f, p);
  cottageSide(f, p, white, 10.67, 0x395046);
}
export function drawCottages(f, p, s) {
  switch (f.row) {
    case 6424:
    case 6317:
    case 6339:
      gable(f, p);
      break;
    case 6342:
      hip(f, p);
      break;
    case 6262:
      bays(f, p);
      break;
    case 6554:
      dunster(f, p);
      break;
    case 6497:
      mullen(f, p);
      break;
    case 6219:
      balcony(f, p);
      break;
    default:
      return false;
  }
  return true;
}
