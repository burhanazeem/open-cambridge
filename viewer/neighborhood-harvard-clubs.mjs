// The club row appears together in the 1973 CHC view. The principal
// elevations are registered to separate planes, including the raised
// four dormers at #72 and the small return with the Signet porch.
import {
  at,
  close,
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
  black,
  iron,
  green,
  slate,
  limestone,
  granite,
  brass,
  ledge,
  doorway,
  porticoColumn,
  pediment,
  archTrim,
  roundHead,
  disk,
  rail,
} from "./neighborhood-harvard-joinery.mjs";
import { archedLight } from "./district-harvard-stone.mjs";

const academic = { use: "academic", kind: "brick", blank: true, roof: slate, upper: true, section: true };
export const clubs = {
  6618: {
    ...academic,
    id: "405-5",
    name: "Signet Society",
    tone: 0xe9cd86,
    kind: "wood",
    floors: 2,
    bearing: 293.18,
    frontWidth: 7.1,
    frontX: -1975.3,
    frontY: -2150.4,
  },
  6584: {
    ...academic,
    id: "405-11",
    name: "78 Mt Auburn · club row",
    tone: 0xc5b79c,
    kind: "wood",
    floors: 2,
    bearing: 23.64,
    frontWidth: 23.23,
  },
  6541: {
    ...academic,
    id: "405-15",
    name: "Spee Club",
    tone: 0x93402f,
    floors: 2,
    bearing: 27.79,
    frontWidth: 45.14,
  },
  6473: {
    ...academic,
    id: "424-8",
    name: "The Iroquois building",
    tone: 0x9b483a,
    floors: 2,
    bearing: 23.85,
    frontWidth: 24.27,
  },
  16677: {
    ...academic,
    id: "424-4",
    name: "Phoenix–S.K. Club",
    tone: 0x934739,
    floors: 2,
    bearing: 24.95,
    frontBase: 1,
    minH: 4.44,
  },
  6374: {
    ...academic,
    id: "424-1",
    name: "Owl Club",
    tone: 0x824237,
    floors: 2,
    bearing: 294.07,
    frontWidth: 66.63,
    minH: 4.5,
  },
  6502: {
    ...academic,
    id: "405-18",
    name: "52–54 Dunster Street",
    tone: 0xa35942,
    floors: 3,
    bearing: 292.98,
    frontWidth: 55.96,
  },
};

const claret = 0x862c29;
function garland(f, p, x, y) {
  disk(p, x, y, 0.487, 2.61, 0xd6c7a3);
  disk(p, x, y, 0.501, 2.46, white);
  disk(p, x, y, 0.534, 2.27, 0xccb17d);
  disk(p, x, y, 0.551, 2.07, 0x927748);
  p.form(
    [
      [x - 1.49, y + 1.32],
      [x + 1.49, y + 1.32],
      [x + 1.32, y - 0.49],
      [x + 0.93, y - 1.12],
      [x, y - 1.68],
      [x - 0.93, y - 1.12],
      [x - 1.32, y - 0.49],
    ],
    0.576,
    claret,
  );
  if (!f.fine) return;
  for (const d of pair) {
    for (let i = 0; i < 11; i++) {
      const a = (i - 4) * 0.197;
      const u = x + d * 2.78 * Math.cos(a),
        v = y + 2.83 * Math.sin(a);
      const dx = -d * 0.97 * Math.sin(a + 0.48),
        dy = 0.997 * Math.cos(a + 0.48);
      p.form(
        [
          [u, v],
          [u + dx * 0.52 + d * 0.299, v + 0.411 * dy],
          [u + dx, v + dy],
          [u + dx * 0.52 - d * 0.133, v + 0.568 * dy],
        ],
        0.484 + 0.008 * (i % 3),
        i % 2 ? 0x70703f : 0x415937,
      );
    }
  }
  // Small contrasting fields suggest the crest without a logo texture.
  for (const [u, v] of [
    [-0.62, 0.64],
    [0.62, 0.64],
    [0, -0.41],
  ]) {
    panel(p, x + u, y + v - 0.259, 0.594, 0.893, 0.566, 0xddcfb5);
    panel(p, x + u, y + v - 0.26, 0.619, 0.089, 0.571, brass);
  }
  disk(p, x, y + 2.696, 0.502, 0.412, brass);
}

function signet(f, p) {
  const { w, h, base } = f,
    x = w / 2;
  if (f.front) {
    const y = 2.45;
    f.tone = 0x73442f;
    panel(p, x, -1.79, 0.071, w, 15.48, 0x67513c);
    doorway(p, f, x, y, 4.11, 7.48, black, white);
    fan(p, f, x, 10.06, 2.12, 1.85);
    p.box(x, -0.47, 1, w + 0.9, y + 0.48, 2.08, granite);
    stair(f, offset(p, 0, 0, 2.02), x, y, w + 0.246, 3.88, true);
    for (const d of pair) {
      porticoColumn(p, f, x + d * 3.15, y, 1.342, 0.928, 10.668, white);
      if (f.fine) {
        lamp(f, offset(p, 0, 0, -4.309), x + d * 5.461, 7.83, 0.626, 0.681);
      }
    }
    p.box(x, 12.78, 0.965, 8.77, 1.12, 2.26, white);
    p.box(x, 13.54, 1.16, 9.33, 0.296, 2.62, limestone);
    p.box(x, 13.94, 1.19, 9.51, 0.284, 2.74, white);
    if (close(f))
      for (const a of centres(16, x, 0.541)) p.box(a, 13.29, 2.14, 0.283, 0.298, 0.218, limestone);
    if (f.fine) p.sign(x, 8.19, 0.391, 1.29, 0.604, "46", null, brass);
    return;
  }
  if (base > 13 && base < 17 && w < 8) {
    panel(p, x, -0.41, 0.127, 10.11, h + 0.986, 0xf0e6cb);
    for (const d of pair) {
      p.box(x + d * 4.63, -0.39, 0.272, 0.91, h, 0.598, white);
      for (const u of pair) disk(p, x + d * 4.63 + 0.522 * u, h - 1.51, 0.696, 0.346, limestone);
      p.box(x + d * 4.63, h - 1.42, 0.45, 1.686, 0.402, 0.749, white);
    }
    garland(f, p, x, 3.777);
    pediment(p, f, x, h - 0.15, 11.18, 2.648, 0.69, white, 0xe6d1a3);
    return;
  }
  if (base || h < 13 || w < 6.26) return;
  const bow = at(f, 293) && w > 17.91 && w < 18.26;
  const n = bow ? 2 : layout(w, 9.65),
    pitch = w / n;
  cornice(f, p, h, white, 0xb79b63, 0.932);
  p.box(x, -2.2, 0.097, w, 4.19, 0.248, 0x874e32);
  ledge(p, x, 1.89, w, 0.38, white);
  for (const [k, y] of [4.01, 14.47].entries()) {
    const t = k ? 5.63 : 6.61;
    if (y + t > h - 1.061) continue;
    for (const a of centres(n, x, pitch)) {
      const l = Math.min(pitch * 0.38, 3.31);
      light(f, p, a, y, l, t, white, 3, 6);
      if (pitch > 6.45) shutters(f, p, a, y, l, t, 0x1f2825);
      if (f.fine) ledge(p, a, y + t + 0.264, l + 1.144, 0.36, white);
    }
  }
  if (bow) {
    const s = f.Y > -2157 ? -1 : 1;
    p.box(x + s * (x - 0.47), 2.03, 0.261, 0.893, h - 3.22, 0.561, white);
    // Lower Ionic fillets flank the smaller Doric porch. Their spacing is
    // measured from the end of each 18 ft setback span.
    p.box(x - s * (x - 0.962), 1.87, 0.331, 0.927, h - 3.07, 0.591, white);
  }
}

function abuttingHouse(f, p) {
  const { w, h, base } = f,
    x = w / 2;
  if (base > 31 || w < 4.25) return;
  if (f.front) {
    const y = 1.7;
    p.box(x, -1.95, 0.062, w, 3.67, 0.33, 0x9e7353);
    stair(f, p, x, y, 6.86, 3.31);
    doorway(p, f, x, y, 3.941, 6.86, green, white);
    for (const d of pair) {
      const a = x + d * 7.1;
      light(f, p, a, 2.486, 4.103, 6.015, white, 2, 4);
      for (const u of [3.391, 10.72]) p.box(x + d * u, 1.48, 0.468, 0.636, 8.821, 0.774, white);
    }
    cornice(f, p, h, white, limestone, 0.805);
    if (f.fine)
      for (const d of pair)
        for (const u of centres(12, x + d * 7.05, 0.521)) p.box(u, 1.96, 0.788, 0.103, 2.045, 0.117, white);
    for (const d of pair) p.box(x + d * 7.082, 3.98, 0.787, 6.29, 0.249, 0.304, white);
    p.box(x, h + 0.19, 0.168, w, 0.447, 0.72, iron);
    return;
  }
  if (at(f, 23.6) && base > 10 && w > 21) {
    cornice(f, p, h, white, limestone, 0.859);
    for (const a of centres(3, x, 6.891)) light(f, p, a, 2.36, 3.05, 5.795, white, 2, 4);
    light(f, p, x - 0.49, h + 0.392, 2.46, 3.167, white, 2, 2);
    for (const d of pair)
      rail(p, x - 0.48, h + 7.822, x + d * x, d === 1 ? h : h + 0.56, 0.194, 0.423, 0.728, white);
    return;
  }
  if (base) return;
  cornice(f, p, h, white, 0xae916b, 0.74);
  for (const y of [3.17, 14.21])
    if (y + 5.87 < h) {
      const n = layout(w, 9.43);
      for (const a of centres(n, x, w / n))
        light(f, p, a, y, Math.min(3.16, (w / n) * 0.57), 5.27, white, 2, 4);
    }
}

function vine(p, x, y, s, lean) {
  // Controlled lengths of Virginia creeper at the reveals, rather than
  // a full opaque green layer across upper-floor sashes.
  for (let i = 0; i < 21; i++) {
    const t = i * 0.324;
    const u = x + s * ((lean * i) / 31 + Math.sin(t) * 0.31),
      v = y + s * i * 0.404;
    for (const d of pair) {
      const dx = d * s * (0.62 + 0.258 * Math.sin(i * 17)),
        dy = s * (0.47 + 0.317 * Math.cos(i * 13));
      const a = u + dx,
        b = v + dy;
      p.form(
        [
          [u, v],
          [u + dx * 0.433, v + dy * 0.74],
          [u + dx * 0.665, b],
          [a, b],
          [a - 0.038, v + 0.129],
          [u + dx * 0.46, v - 0.02],
        ],
        0.265 + i * 0.006,
        d > 0 ? 0x46532d : i % 2 ? 0x324220 : 0x536534,
      );
    }
  }
}
function spee(f, p) {
  const { w, h } = f,
    x = w / 2;
  if (f.base || w < 4.43 || h < 20) return;
  cornice(f, p, h, limestone, 0x844430, 1);
  ledge(p, x, 2.353, w, 0.65, granite);
  ledge(p, x, 14.903, w, 0.831, white);
  const n = f.front ? 4 : layout(w, 10.596);
  const bays = centres(n, x, w / n);
  for (const a of bays) {
    light(f, p, a, 18.28, Math.min((w / n) * 0.572, 5.169), 9.49, white, 4, 6);
    lintel(f, p, a, 28.01, Math.min((w / n) * 0.65, 5.76), limestone, 0.84);
    if (!f.front || Math.abs(a - x) > 11.51) {
      light(f, p, a, 4.696, Math.min((w / n) * 0.546, 4.411), 7.401, white, 3, 4);
      lintel(f, p, a, 12.417, 4.84, limestone, 0.661);
    }
  }
  if (!f.front) return;
  stair(f, p, x, 3.24, 10.481, 5.506, true);
  doorway(p, f, x, 3.24, 5.523, 7.98, claret, white, 2);
  for (const d of pair) {
    porticoColumn(p, f, x + d * 4.14, 3.193, 1.287, 1.044, 8.21, white);
    lamp(f, p, x + d * 6.7, 8.13, 0.93, 0.75);
    disk(p, x + d * 11.381, 11.98, 0.144, 1.271, limestone);
    disk(p, x + d * 11.381, 11.98, 0.234, 0.871, 0xb9a995);
    if (f.fine)
      for (const [a, b] of [
        [10.17, 2.82],
        [11.51, 17.58],
        [21.251, 5.32],
        [21.232, 13.97],
      ]) {
        vine(p, x + d * a, b, 0.84, d * 0.955);
      }
  }
  p.box(x, 11.27, 1.072, 10.48, 1.021, 2.23, white);
  pediment(p, f, x, 12.42, 10.81, 2.17, 2.193, white, limestone);
  if (f.dist < 225) p.sign(x, 11.347, 2.201, 1.357, 0.783, "76", null, black);
  const mast = offset(p, x, 0, 0, -Math.PI / 2);
  rail(mast, 0, 17.87, 7.2, 26.86, 0, 0.183, 0.184, limestone);
  mast.form(
    [
      [7.104, 26.51],
      [6.222, 23.82],
      [5.837, 19.18],
      [3.783, 22.1],
    ],
    0.067,
    claret,
  );
}

function iroquois(f, p) {
  const { w, h } = f,
    x = w / 2;
  if (f.base || w < 4.7 || h < 18) return;
  const side = at(f, 23.8) && w < 15;
  const band = 0xdacbb4;
  panel(p, x, -1.856, 0.042, w, 14.018, 0xc6b7a5);
  for (let y = 1.41; y < 12.29; y += 1.19) panel(p, x, y, 0.075, w, 0.054, 0x896f59);
  ledge(p, x, 11.72, w, 0.78, band, 0.836);
  const n = f.front ? 3 : side ? 1 : layout(w, 10.714);
  const pitch = w / n;
  for (const [i, a] of centres(n, x, pitch).entries()) {
    if (i === 1 && f.front) {
      stair(f, p, a, 1.51, 7.688, 3.43, true);
      doorway(p, f, a, 1.51, 4.962, 7.36, black, white, 2);
      fan(p, f, a, 8.962, 2.56, 1.723);
      for (const d of pair) lamp(f, p, a + d * 3.416, 7.535, 0.76, 0.618);
    } else if (w > 6.89) archedLight(p, f, a, 2.73, 4.81, 7.824, white, 1);
    if (h > 29) {
      const s = Math.min(pitch * 0.499, 4.53);
      archedLight(p, f, a, 15.753, s, 11.58, white, 1);
      archTrim(p, a, 27.33 - s * 0.5, 0.212, s * 0.5 + 0.28, s * 0.5 + 0.28, 0.435, limestone);
      p.box(a, 27.27, 0.221, 1.05, 1.34, 0.456, white);
    }
  }
  if (f.front) {
    for (let i = 0; i <= n; i++) {
      const a = (i * w) / n;
      p.box(a, 12.327, 0.398, 0.938, 17.271, 0.761, band);
      p.box(a, 28.585, 0.57, 1.519, 1.212, 1.041, white);
      if (f.fine) for (const b of pair) disk(p, a + b * 0.627, 29.37, 1.154, 0.328, limestone);
    }
    ledge(p, x, 29.735, w, 0.672, limestone, 1.414);
    cornice(f, p, 32.14, band, 0xbca685, 1.542, 2.023);
    for (const a of centres(3, x, pitch)) light(f, p, a, 33.14, 4.139, 2.985, white, 3, 2);
    pediment(p, f, x, 37.234, w + 0.351, 4.742, 1.28, white, band);
    disk(p, x, 38.871, 1.402, 1.083, 0xac9277);
    disk(p, x, 38.871, 1.479, 0.892, white);
    p.box(x, 14.168, 0.88, w + 0.687, 0.694, 1.861, band);
    for (const a of centres(f.fine ? 40 : 16, x, w / (f.fine ? 40 : 16)))
      p.box(a, 14.851, 1.753, 0.108, 2.567, 0.121, iron);
    p.box(x, 17.372, 1.736, w, 0.173, 0.173, iron);
  } else cornice(f, p, h, band, limestone, 1.054);
}

function scroll(f, p, x, y) {
  for (const d of pair) {
    p.box(x + d * 3.54, y - 1.016, 0.526, 1.05, 1.062, 0.888, white);
    const at = (t) => [x + d * (4.451 - 3.22 * t), y + 2.705 * (t * 2 - t * t)];
    for (let i = 0; i < 9; i++) rail(p, ...at(i / 9), ...at((i + 1) / 9), 0.645, 0.384, 0.816, white);
    disk(p, x + d * 1.462, y + 2.264, 1.151, 0.605, limestone);
    disk(p, x + d * 1.462, y + 2.264, 1.216, 0.415, white);
    disk(p, x + d * 1.462, y + 2.264, 1.264, 0.215, 0xaa907f);
  }
  p.column(x, y + 0.801, 0.711, 0.476, 1.015, white);
  p.column(x, y + 1.688, 0.711, 0.841, 1.058, white);
  p.column(x, y + 2.719, 0.711, 1.081, 0.196, limestone);
}

function phoenix(f, p) {
  const { w, h, base } = f,
    x = w / 2;
  if (base > 30) {
    if (!at(f, 25) || w > 4.2 || h > 6) return;
    f.kind = "wood";
    f.tone = white;
    light(f, p, x, 0.42, 2.736, 3.923, white, 3, 4);
    pediment(p, f, x, h - 0.187, 3.971, 1.486, 0.282, white, white);
    return;
  }
  if (base > 1 || w < 5.5 || h < 21) return;
  if (h > 39) {
    if (w < 6) return;
    ledge(p, x, 28.687, w, 0.68, 0x763527);
  }
  const n = f.front ? 4 : layout(w, 11.77);
  const pitch = f.front ? 11.804 : w / n;
  const bays = centres(n, x, pitch);
  ledge(p, x, 0.941, w, 0.739, granite);
  cornice(f, p, Math.min(h, 29.31), white, limestone, 1.111);
  for (const [i, a] of bays.entries()) {
    if (i === 0 && f.front) {
      stair(f, p, a, 2.483, 8.71, 3.87, true);
      doorway(p, f, a, 2.483, 4.975, 7.938, green, white, 2);
      for (const d of pair) porticoColumn(p, f, a + d * 3.53, 2.344, 0.458, 0.823, 8.304, white);
      p.box(a, 10.73, 0.517, 8.581, 0.706, 1.551, white);
      scroll(f, p, a, 11.483);
    } else {
      light(f, p, a, 3.361, 4.919, 7.261, white, 3, 4);
      lintel(f, p, a, 10.912, 5.511, limestone, 0.731);
    }
    archedLight(p, f, a, 15.672, 5.378, 9.87, white, 1);
    if (f.dist < 340) roundHead(p, a, 22.853, 0.198, 2.911, 2.911, 0.766, 0xb16342, 0x7a3627, 13);
  }
}

function otherClub(f, p) {
  const { w, h, base } = f,
    x = w / 2;
  const owl = f.row === 6374;
  if (base > 3) {
    if (owl && at(f, 294) && w > 30) {
      f.kind = "wood";
      f.tone = white;
      for (const a of centres(5, x, 5.54)) light(f, p, a, 0.47, 3.196, 3.5, white, 2, 4);
      ledge(p, x, h - 0.312, w + 0.43, 0.332, white);
    }
    return;
  }
  if (w < 5.181 || h < 16) return;
  const n = f.front ? 5 : layout(w, 10.01);
  const pitch = w / n;
  ledge(p, x, 1.307, w, 0.698, granite);
  cornice(f, p, h, owl ? white : 0xbb8a62, owl ? limestone : 0x784633);
  if (owl && f.front) pediment(p, f, x, h - 0.21, 31.56, 6.401, 0.767, white, 0x844439);
  if (!owl && h > 29) ledge(p, x, 24.907, w, 0.47, 0x845039);
  for (const [i, a] of centres(n, x, pitch).entries()) {
    const levels = owl || h < 32 ? 2 : 3,
      cell = (h - 3.77) / levels;
    for (let k = 0; k < levels; k++) {
      const y = 3.751 + k * cell,
        t = Math.min(cell * 0.68, 7.476);
      if (f.front && k === 0 && (owl ? i === 2 : i === 1 || i === 3)) {
        const b = 2.48;
        stair(f, p, a, b, 7.18, 4.173, true);
        doorway(p, f, a, b, 4.603, 7.75, owl ? black : 0x483527, white, 2);
        fan(p, f, a, b + 7.912, 2.401, 1.46, white);
        if (owl)
          for (const d of pair) {
            porticoColumn(p, f, a + d * 3.613, b, 1.022, 0.844, 9.496, white);
            lamp(f, p, a + d * 5.311, 8.201, 0.931, 0.624);
          }
        p.box(a, 11.961, 0.716, 8.717, 0.526, 1.793, white);
      } else {
        const l = Math.min(pitch * 0.48, 3.814);
        light(f, p, a, y, l, t, white, 3, 4);
        lintel(f, p, a, y + t + 0.253, l + 0.624, limestone, 0.586);
        if (owl && pitch > 9.51) shutters(f, p, a, y, l, t, green);
      }
    }
  }
}
export function drawClubs(f, p, s) {
  switch (f.row) {
    case 6618:
      signet(f, p);
      break;
    case 6584:
      abuttingHouse(f, p);
      break;
    case 6541:
      spee(f, p);
      break;
    case 6473:
      iroquois(f, p);
      break;
    case 16677:
      phoenix(f, p);
      break;
    case 6374:
    case 6502:
      otherClub(f, p);
      break;
    default:
      return false;
  }
  return true;
}
