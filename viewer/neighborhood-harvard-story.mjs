// The changing scale across Mifflin Place, from the little three-decker
// to Waverley Hall, the turn at No. 1 and the office wings on Story.
import {
  at,
  layout,
  centres,
  pair,
  clamp,
  offset,
  panel,
  grade,
  light,
  lintel,
  doorway,
  stair,
  cornice,
  white,
  green,
  granite,
  limestone,
  warm,
  brass,
  arched,
  archTrim,
  disk,
  fan,
} from "./neighborhood-harvard-joinery.mjs";

const shell = { kind: "brick", use: "office", roof: 0x706c65, blank: true, upper: true, section: true };
const tacWall = { ...shell, kind: "concrete", floors: 5, bearing: 327.5, frontWidth: 74, tone: 0xb6ab99 };
export const story = {
  16985: { ...tacWall, id: "355-2", name: "TAC · Brattle end" },
  16983: { ...tacWall, id: "355-3", name: "TAC · Story Street wing" },
  16982: {
    ...shell,
    id: "355-5",
    name: "14 Story Street",
    kind: "concrete",
    floors: 5,
    tone: 0xa0998a,
    bearing: 327,
    frontWidth: 54.6,
  },
  16748: {
    ...shell,
    id: "355-7",
    name: "125 Mount Auburn Street",
    tone: 0x9d503a,
    bearing: 206.21,
    frontWidth: 29.95,
    floors: 5,
  },
  7299: {
    ...shell,
    id: "355-10",
    name: "One Mifflin Place",
    tone: 0x92513c,
    bearing: 206.38,
    frontWidth: 92.78,
    floors: 4,
  },
  7319: {
    ...shell,
    id: "355-9",
    name: "5 Mifflin Place",
    tone: 0xb0ab86,
    kind: "wood",
    use: "residential",
    bearing: 145.96,
    frontWidth: 28.42,
    floors: 3,
  },
  16738: {
    ...shell,
    id: "355-12",
    name: "40 Brattle · Mifflin wing",
    tone: 0x904634,
    bearing: 326.63,
    frontWidth: 44.45,
    floors: 6,
  },
  15642: {
    ...shell,
    id: "355-13",
    name: "Waverley Hall",
    use: "residential",
    tone: 0xb39770,
    bearing: 206.14,
    frontWidth: 25.95,
    floors: 6,
  },
};

const charcoal = 0x333336,
  silver = 0x787973,
  ledge = 0xb2aa99,
  nickel = 0xb4ac9b,
  gold = 0xd9b877,
  gray = 0x7b766c;
export function sashBand(f, p, x, y, w, h, columns, finish = charcoal, mid = 0.63, display = false) {
  const n = Math.max(1, columns),
    pitch = w / n;
  panel(p, x, y, 0.054, w, h, finish);
  if (f.fine || f.dist < 278) {
    for (const a of centres(n, x, pitch))
      p.glass(a, y + 0.14, 0.116, pitch - 0.165, h - 0.28, display ? 8 : 1);
  } else p.glass(x, y + 0.14, 0.116, w - 0.21, h - 0.28, display ? 8 : 1);
  if (!f.fine) return;
  for (const a of centres(n + 1, x, pitch)) p.box(a, y, 0.182, 0.158, h, 0.264, finish);
  if (mid > 0) p.box(x, y + h * mid, 0.186, w, 0.172, 0.213, finish);
  p.box(x, y - 0.153, 0.185, w + 0.27, 0.167, 0.53, finish);
}

export function doors(f, p, x, y, w, h, num, canopy = 4.3) {
  const d = Math.min(6.68, w - 0.65);
  panel(p, x, y, 0.131, w, h, charcoal);
  const width = w * 0.5 - d * 0.5 - 0.29;
  if (width > 0.62)
    for (const sign of pair)
      p.glass(x + sign * (d * 0.5 + width * 0.5 + 0.117), y + 0.34, 0.157, width, 7.8, 8);
  for (const sign of pair) {
    p.glass(x + sign * d * 0.25, y + 0.17, 0.197, d * 0.5 - 0.209, 7.98, 9);
    p.box(x + sign * 0.476, y + 2.77, 0.346, 0.126, 1.78, 0.336, brass);
    p.box(x + sign * w * 0.5, y, 0.274, 0.237, h, 0.352, silver);
  }
  p.box(x, y + 8.15, 0.238, w, 0.39, 0.43, silver);
  if (h > 9.17) p.glass(x, y + 8.63, 0.171, w - 0.293, h - 8.76, 1);
  p.box(x, y + h - 0.377, canopy * 0.5, w + 0.66, 0.371, canopy, charcoal);
  if (f.fine)
    for (const sign of pair)
      p.box(x + sign * w * 0.259, y + h - 0.43, canopy * 0.613, 0.45, 0.135, 0.45, warm);
  if (num) p.sign(x, y + 8.765, 0.253, Math.min(6.2, w - 0.25), 1.1, num, null, white);
}

function tac(f, p) {
  const { w, h, row, base } = f,
    x = w / 2,
    annex = row === 16982;
  if (w < 4.6) return;
  if (row === 16983 && w < 6.4 && at(f, 328) && !base) {
    // The junction is set ten feet behind the two 74 ft wings. Keep
    // the approach within the gap measured between the return walls.
    const y = grade(f, x, 12) + 1.58;
    doors(f, p, x, y, w - 0.368, 10.6, "8", 14.2);
    stair(f, p, x, y, w - 0.236, 12.53, true);
    p.apron?.([
      [0.04, 11],
      [w, 11],
      [w, 23],
      [0, 23],
    ]);
    sashBand(f, p, x, y + 10.8, w - 0.34, h - y - 11.29, 1);
    for (let i = 2; i <= 5; i++) p.box(x, 11.54 * i, 0.158, w, 1.28, 0.33, charcoal);
    return;
  }
  const main = f.front && !annex;
  const n = layout(h, 11.97),
    height = (h - 0.67) / n;
  const count = main ? 4 : layout(w, annex ? 17.97 : 18.47),
    step = w / count;
  const pier = annex ? 0.99 : 1.36;
  const face = annex ? 0x8b8374 : ledge;
  if (annex && f.front) {
    panel(p, x, 0.25, 0.032, w, h - 0.279, charcoal);
    for (let i = 1; i < n; i++) {
      const y = i * height;
      for (const a of centres(10, x, w / 10)) p.glass(a, y + 0.398, 0.101, w / 10 - 0.102, height - 1, 5);
      p.box(x, y - 0.371, 0.272, w, 0.775, 0.483, limestone);
    }
    const b = grade(f) + 0.275;
    doors(f, p, x, b, 16.4, height - b - 0.57, "14", 4.226);
    for (const d of pair) sashBand(f, p, x + d * 17.716, 0.411, 17.21, height - 1.745, 3, charcoal, 0.704);
    p.box(x, height - 0.456, 2.11, w + 0.142, 0.863, 4.277, limestone);
    stair(f, p, x, b, 16, 1.56);
    return;
  }
  for (let i = 0; i < n; i++) {
    const y = i * height;
    for (const [k, a] of centres(count, x, step).entries()) {
      const span = step - pier - 0.69,
        hh = height * (annex ? 0.799 : 0.661);
      const bottom = y + height * (annex ? 0.125 : 0.212);
      sashBand(f, p, a, bottom, span, hh, layout(span, annex ? 5.1 : 4.04), charcoal, annex ? 0.74 : 0.589);
      if (f.fine) {
        p.box(a, bottom - 0.31, 0.225, span + 0.483, 0.29, 0.688, gray);
        if (!annex)
          for (const s of pair) p.box(a + s * (span / 2 + 0.139), bottom, 0.151, 0.29, hh, 0.441, gray);
      }
    }
    p.box(x, y + height - (annex ? 0.795 : 0.359), 0.131, w, annex ? 0.79 : 0.3, 0.41, face);
    if (!annex && f.fine) {
      p.box(x, y + height - 0.53, 0.186, w, 0.106, 0.433, gray);
      p.box(x, y + 1.3, 0.103, w, 0.147, 0.28, gray);
    }
  }
  for (const a of centres(count + 1, x, step))
    p.box(clamp(a, pier * 0.5, w - pier * 0.5), -0.079, 0.303, pier, h - 0.59, annex ? 0.874 : 0.726, face);
  if (!base) p.box(x, -1, 0.081, w, 1.31, 0.433, granite);
  p.box(x, h - 0.634, 0.273, w, 0.635, 0.748, silver);
}

function mifflin(f, p) {
  const { w, h } = f,
    x = w / 2;
  if (f.base) {
    if (w > 6) panel(p, x, h * 0.24, 0.092, w * 0.72, h * 0.57, gray);
    return;
  }
  const bend = at(f, 178, 24) && w < 6.2;
  if (w < 4.8 || h < 49) return;
  const n = layout(w, 19.3),
    t = w / n;
  const display = at(f, 182, 4) && bend;
  const glass = 0x372f2f;
  if (display) {
    const threshold = grade(f) + 1.27;
    doors(f, p, x, threshold, w - 0.22, 11, "", 2.81);
    stair(f, p, x, threshold, w - 0.108, 3.51);
    p.apron?.([
      [-1.8, 3],
      [w + 1.8, 3],
      [w + 1, 13],
      [-1, 13],
    ]);
  } else {
    for (const a of centres(n, x, t))
      sashBand(f, p, a, 1.16, t - (bend ? 0.17 : 2), 12.7, layout(t, 5.8), glass, 0.712, true);
  }
  p.box(x, 13.61, 0.52, w + 0.27, 3.19, 1.334, limestone);
  p.box(x, 16.6, 0.66, w + 0.28, 0.258, 1.76, ledge);
  for (let i = 0; i < 3; i++) {
    const y = 17.61 + i * 13.69;
    for (const a of centres(n, x, t)) {
      const width = t - (bend ? 0.122 : 1.59);
      sashBand(f, p, a, y, width, 9.42, bend ? 1 : layout(width, 5.71), glass, 0);
    }
    p.box(x, y - 0.433, 0.352, w + 0.181, 0.413, 0.809, limestone);
    if (i === 0 || f.fine) p.box(x, y + 9.68, 0.207, w + 0.136, 0.302, 0.584, 0x663926);
  }
  if (!bend) {
    for (const a of centres(n + 1, x, t)) {
      const pos = clamp(a, 0.84, w - 0.84);
      p.box(pos, -1, 0.704, 1.674, 17.28, 1.801, limestone);
      p.box(pos, 1.56, 0.757, 1.72, 0.363, 1.837, gray);
      if (f.fine) {
        p.box(pos, 8.72, 1.661, 0.495, 0.777, 0.24, 0x544a3c);
        p.box(pos, 8.61, 1.824, 0.43, 0.653, 0.259, warm);
        p.box(pos, 17.03, 0.482, 0.807, 39.82, 1.119, 0x743d2c);
      }
    }
  } else {
    p.box(x, 27.08, 0.676, w + 0.6, 0.672, 1.814, limestone);
    p.box(x, 27.76, 0.535, w + 0.466, 2.918, 1.44, 0x92503b);
    p.box(x, 30.66, 0.697, w + 0.595, 0.412, 1.639, limestone);
    if (display) {
      // Slightly chord the lettering over the stepped arc. At each edge
      // it meets the band and stays clear of the neighboring piers.
      p.box(x, 13.61, 0.884, 12.5, 3.03, 1.001, limestone);
      p.sign(x, 14.48, 1.406, 11.92, 1.37, "ONE MIFFLIN PLACE", null, glass);
    }
  }
  p.box(x, h - 0.77, 0.357, w + 0.222, 0.773, 0.83, limestone);
}

function corner(f, p) {
  const { w, h, base, row } = f,
    x = w / 2;
  const brattle = row === 16738;
  if (!brattle && w < 5.7 && h > 60 && [230.3, 255.9, 293.6].some((a) => at(f, a, 1))) {
    panel(p, x, -0.86, 0.11, w + 0.074, 25.75, gray);
    for (let i = 0; i < 5; i++) {
      const b = i * 12.32 + 2.48;
      p.glass(x, b, 0.182, w - 0.103, 8.737, i === 0 ? 8 : 5);
      p.box(w - 0.047, b, 0.269, 0.157, 8.78, 0.247, 0xbec1bd);
      p.box(x, b + 6.941, 0.251, w, 0.177, 0.164, 0xbec1bd);
      p.box(x, b - 0.275, 0.255, w + 0.263, 0.297, 0.554, 0xc3b7a8);
    }
    p.box(x, h - 0.751, 0.31, w + 0.517, 0.76, 1.041, limestone);
    return;
  }
  if (base > 60 || w < 5.18) return;
  const upper = base > 11;
  const first = brattle ? 14.47 : 13.86,
    level = brattle ? 5 : 4;
  if (!brattle && !upper && at(f, 206)) panel(p, x, 0.02, 0.044, w, Math.min(h - 0.02, 14.11), 0xaa9e8a);
  if (!upper) {
    const n = layout(w, 14.8),
      pitch = w / n;
    for (const [i, a] of centres(n, x, pitch).entries()) {
      if (f.front && i === Math.floor(n / 2)) {
        const y = grade(f, a) + 0.265;
        doors(f, p, a, y, pitch - 1.96, first - y - 1.02, brattle ? "40" : "125", brattle ? 3.4 : 5);
        if (!brattle) {
          for (const d of pair) {
            p.box(a + d * (pitch * 0.5 - 0.871), y, 0.34, 0.21, first - y - 1.36, 0.377, 0xaaa99e);
            disk(p, a + d * (pitch * 0.5 - 0.461), y + 7, 0.367, 0.383, 0x746452, 13);
            disk(p, a + d * (pitch * 0.5 - 0.461), y + 7, 0.381, 0.274, warm, 13);
          }
        }
        stair(f, p, a, y, pitch - 1.38, 1.19);
        p.apron?.([
          [a - pitch / 2, 0],
          [a + pitch / 2, 0],
          [a + pitch / 2, 14],
          [a - pitch / 2, 14],
        ]);
      } else
        sashBand(
          f,
          p,
          a,
          1.46,
          pitch - 1.37,
          first - 2.58,
          layout(pitch, 5.79),
          brattle ? charcoal : 0x94958a,
          0.722,
          true,
        );
    }
    p.box(x, first - 0.723, 0.19, w, 0.679, 0.622, brattle ? granite : limestone);
  }
  if (h < 20) return;
  const y0 = upper ? 0 : first;
  const n = layout(w, brattle ? 11.74 : 10.61),
    t = w / n,
    q = (h - y0 - 0.95) / level;
  for (let i = 0; i < level; i++) {
    const y = y0 + i * q;
    for (const a of centres(n, x, t)) {
      const span = t * (brattle ? 0.685 : 0.738),
        bottom = y + q * 0.217,
        high = q * 0.677;
      sashBand(
        f,
        p,
        a,
        bottom,
        span,
        high,
        span > 5 ? 2 : 1,
        brattle ? 0x354441 : 0xaab0a8,
        brattle ? 0.715 : 0.408,
      );
      if (f.fine) {
        if (brattle) p.box(a, bottom + high, 0.191, span + 0.67, 0.48, 0.5, 0x733828);
        p.box(a, bottom - 0.26, 0.197, span + 0.698, 0.24, 0.499, brattle ? 0xb19e83 : 0xb27557);
      }
    }
    p.box(x, y + q - 0.593, 0.079, w, 0.244, 0.282, brattle ? 0x783626 : 0x7e3b2b);
  }
  p.box(x, h - 1.36, 0.114, w, 1.29, 0.413, brattle ? 0x793d31 : 0xac6449);
  p.box(x, h - 0.34, 0.271, w, 0.364, 0.724, brattle ? granite : limestone);
}

function waverley(f, p) {
  const { w, h } = f,
    x = w / 2;
  if (w < 5.8 || f.base || h < 50) return;
  const street = at(f, 206, 4),
    n = layout(w, 8.89),
    t = w / n;
  const q = (h - 3.91) / 6,
    trim = 0x3e3c38;
  // Two rusticated stories below four buff masonry stories. The
  // projecting wings stop at a seven-foot-wide recessed lightwell.
  const stone = 0xb5aea0,
    shadow = 0x81796b;
  const dado = 1.1 + 2 * q;
  panel(p, x, -0.66, 0.037, w, dado + 0.74, stone);
  if (f.fine) {
    for (let i = 0; i < 17; i++) {
      const y = (dado * i) / 17;
      panel(p, x, y, 0.066, w, 0.043, shadow);
    }
  }
  if (f.front) {
    const a = 29.54;
    // The two brick cheeks carry the narrow entrance arch and leave
    // the upper well free. A pair of small colored panes on each flank.
    const d = grade(f, a) + 0.711,
      b = d + 8.24;
    arched(p, a, b, -0.58, 3.39, 3.203, d - 0.68, stone);
    doorway(offset(p, 0, 0, -0.61), f, a, d, 5.78, 8.21, 0x405449, stone, 2);
    fan(offset(p, 0, 0, -0.53), f, a, b, 2.903, 2.55, trim);
    archTrim(p, a, b, 0.17, 3.044, 2.78, 0.706, shadow);
    for (const side of pair) p.box(a + side * 3.59, -1, -0.149, 0.797, b + 1, 1.45, stone);
    p.box(a, b + 3.16, -0.312, 7.621, 0.976, 1.211, stone);
    p.box(a, b + 3.979, 0.235, 7.87, 0.277, 0.711, shadow);
    stair(f, p, a, d, 6.36, 1.828);
    p.apron?.([
      [a - 3.9, 1],
      [a + 3.9, 1],
      [a + 3.9, 13],
      [a - 3.9, 13],
    ]);
  }
  for (let i = 0; i < 6; i++) {
    const y = 1.11 + i * q;
    for (const a of centres(n, x, t)) {
      const span = Math.min(street ? 5.184 : 4.58, t * 0.585);
      const high = q * (i < 2 ? 0.626 : 0.655),
        bottom = y + q * (i < 2 ? 0.089 : 0.146);
      light(f, p, a, bottom, span, high, trim, 1, 2, 0);
      if (w < 9 && i > 1 && f.fine) {
        for (let j = 0; j < 5; j++) {
          const A = a + ((j - 2) * span) / 5;
          panel(
            p,
            A,
            bottom + high - 0.872,
            0.223,
            span * 0.181,
            0.712,
            [0x94a89a, 0x966347, 0xc59967, 0x698c94, 0xb37c43][(j + i) % 5],
          );
        }
        p.box(a, bottom + high - 1.031, 0.204, span, 0.116, 0.126, trim);
      }
      if (i < 2) {
        const rise = i === 0 ? 1.92 : 2.37;
        arched(p, a, bottom + high, 0.256, span * 0.5, rise, bottom + high, 0x383735);
        archTrim(p, a, bottom + high, 0.294, span * 0.5, rise, 0.584, shadow);
        if (f.fine) {
          archTrim(p, a, bottom + high, 0.307, span * 0.5 + 0.203, rise + 0.203, 0.239, limestone);
          p.box(a, bottom + high, 0.26, span, 0.211, 0.319, trim);
        }
      } else {
        if (f.fine)
          lintel(f, p, a, bottom + high + 0.182, span + 0.018, i === 5 ? 0xb69d76 : 0xa28b68, 0.793, false);
      }
      if (street) p.box(a, bottom - 0.37, 0.264, span + 0.917, 0.29, 0.521, i < 2 ? shadow : limestone);
    }
    if ([1, 2, 5].includes(i)) {
      p.box(x, y - 0.322, 0.163, w, 0.519, 0.523, i < 3 ? shadow : 0x9c8666);
      if (f.fine) p.box(x, y + 0.098, 0.21, w, 0.171, 0.696, stone);
    }
  }
  if (street) {
    for (const a of centres(n + 1, x, t))
      p.box(clamp(a, 0.46, w - 0.46), h - 4.16, 0.293, 0.796, 2.01, 0.745, 0x7d664b);
    p.box(x, h - 3.36, 0.135, w, 0.849, 0.471, 0x9f876b);
  }
  cornice(f, p, h, 0x826f59, 0x473c34, 1.54, 1.71);
}

function deck(f, p) {
  const { w, h } = f,
    x = w / 2,
    q = (h - 2) / 3;
  if (w < 6 || f.base) return;
  p.box(x, -0.661, 0.13, w, 1.964, 0.359, 0x784237);
  const n = f.front ? 2 : layout(w, 9.66),
    step = w / n;
  for (let i = 0; i < 3; i++) {
    const y = 1.187 + i * q;
    for (const [j, a] of centres(n, x, step).entries()) {
      if (at(f, 56) && w < 14 && !i && !j) {
        const sill = grade(f, a) + 2.31;
        doorway(p, f, a, sill, 4.17, 8.37, green, white, 1);
        stair(f, p, a, sill, 5.39, 3.8, true);
        p.box(a, sill + 8.511, 0.735, 6.07, 0.644, 1.882, white);
      } else light(f, p, a, y + 1.86, Math.min(4.33, step * 0.483), q * 0.624, white, 1, 2);
    }
    p.box(x, y + 0.16, 0.111, w, 0.256, 0.433, white);
  }
  for (const d of pair) p.box(x + d * (x - 0.279), 1.17, 0.183, 0.525, h - 2.24, 0.464, white);
  cornice(f, p, h, white, 0x788577, 1.03, 1.46);
}

export function drawStory(f, p) {
  switch (f.row) {
    case 16985:
    case 16983:
    case 16982:
      tac(f, p);
      break;
    case 16748:
    case 16738:
      corner(f, p);
      break;
    case 7299:
      mifflin(f, p);
      break;
    case 7319:
      deck(f, p);
      break;
    case 15642:
      waverley(f, p);
      break;
    default:
      return false;
  }
  return true;
}
