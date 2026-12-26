// The lane, its continuation on Eliot, and the sweep of the garage corner.
// Source notes distinguish the three low houses from the later in-fill.
// All lettering is ordinary type. No photographs are mapped onto the walls.
import {
  shops,
  clamp,
  close,
  at,
  offset,
  panel,
  grade,
  light,
  shutters,
  stair,
  lamp,
  cornice,
  lintel,
  centres,
  iron,
  granite,
  limestone,
  white,
  pair,
  slate,
  rail,
  ledge,
  archTrim,
  arched,
  roundHead,
  black,
} from "./neighborhood-harvard-joinery.mjs";

export const winthrop = {
  6772: {
    id: "396-7",
    name: "Red House · 98 Winthrop Street",
    kind: "wood",
    tone: 0x9b3b2b,
    use: "shop",
    floors: 2,
    roof: 0x69564b,
    bearing: 31.84,
    frontWidth: 16.2,
    blank: true,
  },
  6746: {
    id: "396-9",
    name: "96 Winthrop Street",
    kind: "wood",
    tone: 0xe0dbc9,
    use: "shop",
    floors: 3,
    roof: slate,
    bearing: 30.85,
    frontWidth: 25.6,
    blank: true,
  },
  6830: {
    id: "396-4",
    name: "8 Eliot Street and Winthrop corner",
    kind: "wood",
    tone: 0xd8d1bc,
    use: "shop",
    floors: 2,
    roof: 0x605850,
    bearing: 300.3,
    frontWidth: 21.4,
    blank: true,
  },
  16967: {
    id: "396-5",
    name: "10 Eliot Square",
    kind: "brick",
    tone: 0x8e3d30,
    use: "shop",
    floors: 3,
    bearing: 288.8,
    blank: true,
  },
  16710: {
    id: "396-8",
    name: "12–14 Eliot Street",
    kind: "wood",
    tone: 0xe1ded4,
    use: "shop",
    floors: 3,
    bearing: 280.9,
    blank: true,
  },
  16704: {
    id: "396-1",
    name: "14A Eliot Street",
    kind: "wood",
    tone: 0xd3b175,
    use: "shop",
    floors: 3,
    bearing: 263,
    blank: true,
  },
  6684: {
    id: "396-2",
    name: "16–18 Eliot Street",
    kind: "stone",
    tone: 0xd6cbb7,
    use: "shop",
    floors: 2,
    bearing: 239.26,
    blank: true,
  },
  6929: {
    id: "396-3",
    name: "Winthrop Square · Mount Auburn frontage",
    kind: "brick",
    tone: 0x914d3d,
    use: "office",
    floors: 5,
    bearing: 121.32,
    frontWidth: 48.7,
    frontX: -2322,
    frontY: -1967,
    upper: true,
    section: true,
    blank: true,
    crown: [61.4, 0x685447, "metal"],
  },
  6721: {
    id: "396-11",
    name: "Harvard Square Parking Garage",
    kind: "brick",
    tone: 0x94513e,
    use: "garage",
    floors: 4,
    bearing: 121.6,
    frontWidth: 57.9,
    blank: true,
  },
};

const blue = 0x2f4b69,
  mahog = 0x723c2c;
function fence(f, p, x, w, z, y = 0.22) {
  for (const t of [0.41, 2.04]) p.box(x, y + t, z, w, 0.182, 0.19, white);
  for (const a of [x - w / 2, x + w / 2]) {
    p.box(a, y - 0.99, z, 0.355, 4.34, 0.354, white);
    p.box(a, y + 3.1, z, 0.48, 0.242, 0.48, white);
  }
  if (f.dist > 204) return;
  const n = Math.floor(w / (close(f) ? 0.49 : 0.76));
  for (const a of centres(n, x, w / n)) {
    p.box(a, y, z + 0.159, 0.202, 2.81, 0.106, white);
    if (close(f))
      p.form(
        [
          [a - 0.1, y + 2.8],
          [a + 0.1, y + 2.8],
          [a, y + 3.035],
        ],
        z + 0.208,
        white,
      );
  }
}

function red(f, p) {
  const { w, h } = f,
    m = w * 0.5;
  p.box(m, -0.85, 0.083, w, 1.94, 0.256, 0x553b34);
  cornice(f, p, h, white, 0x7c5546, 0.72);
  for (const x of [0.225, w - 0.225]) p.box(x, 1.07, 0.153, 0.425, h - 2, 0.237, white);
  if (f.front) {
    for (const a of [4.09, 12.13]) {
      for (const y of [3.5, 14.91]) {
        light(f, p, a, y, 3.19, 5.82, white, 3, 4);
        shutters(f, p, a, y, 3.19, 5.82, 0x35382e);
      }
    }
    lamp(f, p, m, 6.1);
    p.apron?.(
      [
        [-6.66, -7.22],
        [-0.19, -7.22],
        [-0.19, 5.12],
        [-6.66, 5.12],
      ],
      0xe1c8b6,
    );
    const y = grade(f, 5, 3);
    fence(f, p, 5.34, 10.3, 2.9, y);
    if (f.fine)
      for (const x of [3.3, 7.4]) {
        p.box(x, y + 0.41, 1.47, 2.62, 1.62, 1.52, 0x675448);
        p.box(x, y + 1.92, 1.47, 2.8, 0.15, 1.64, white);
        for (const a of centres(4, x, 0.62))
          p.box(a, y + 2.13, 1.47, 0.61, 0.522 + 0.21 * Math.abs(Math.sin(a)), 0.912, 0x586739);
      }
  } else if (at(f, 31, 12) && w < 7) {
    // The door and the narrow glazed return follow the projecting frame.
    const y = 1.26;
    p.glass(m, y + 0.1, 0.127, w - 1.14, 6.48, 3);
    for (const d of [-1, 0, 1]) p.box(m + d * (m - 0.47), y, 0.191, 0.161, 6.86, 0.184, white);
    p.box(m, 7.85, 0.165, w - 0.62, 0.24, 0.274, white);
    stair(f, p, m, y, w, 2.1);
    archTrim(p, m, 8.18, 0.393, m - 0.588, 1.99, 0.291, white);
    arched(p, m, 8.18, 0.223, m - 0.588, 1.99, 8.04, 0x3f3833);
    // Crossed laths under the small roof of the entry.
    if (f.fine)
      for (const d of pair)
        for (let i = 0; i < 5; i++) {
          const u = m + d * (m - 0.58),
            v = u - d * (0.11 + i * 0.111);
          rail(p, u, 1.36 + i * 1.24, v, 2.63 + i * 1.24, 0.372, 0.075, 0.076, white);
          rail(p, v, 1.36 + i * 1.24, u, 2.63 + i * 1.24, 0.38, 0.075, 0.076, white);
        }
  } else if (w > 8) {
    const n = Math.max(1, Math.round(w / 10.6));
    for (const x of centres(n, m, w / n))
      for (const y of [2.41, 11.27]) light(f, p, x, y, 3.04, 5.3, white, 3, 4);
  }
}

function winthropHouse(f, p) {
  const { w, h } = f,
    m = w * 0.5;
  const returnWall = w <= 16 && at(f, 31, 93) && h < 19;
  cornice(f, p, h, white, 0x70685d, 0.728);
  if (f.front) {
    for (const x of centres(3, m, 8.31)) {
      light(f, p, x, 18.48, 3.61, 5.84, white, 3, 4);
      shutters(f, p, x, 18.48, 3.61, 5.84, blue);
    }
    light(f, p, 12.53, 28.01, 3.48, 4.4, white, 2, 4);
    for (const d of pair) rail(p, d === -1 ? 0 : w, 27.38, 12.53, 34.9, 0.245, 0.44, 0.61, white);
    panel(p, m, 0, 0.06, w, 16.32, blue);
    return;
  }
  if (returnWall) {
    f.tone = 0x4b6682;
    if (w > 12) {
      p.apron?.([
        [0, 0],
        [w, 0],
        [w, 5.0],
        [0, 5.0],
      ]);
      shops(f, p, 12.35, [[1, "BOILING CRAB", blue]]);
      for (const x of centres(4, m, w / 4)) light(f, p, x, 12.76, w / 4 - 0.75, 1.69, white, 3, 1, 4);
    } else if (w > 5) {
      light(f, p, m, 3.66, w - 2.4, 6.41, white, 3, 4, 1);
    }
    for (const x of [0.235, w - 0.235]) p.box(x, 0, 0.173, 0.419, h - 1.03, 0.362, white);
  } else if (w > 6) {
    const n = Math.max(1, Math.round(w / 11));
    for (const x of centres(n, m, w / n))
      for (const y of [3.81, 12.64, 20.18]) if (y + 4.47 < h - 0.98) light(f, p, x, y, 3.11, 4.45, white);
  }
}

function corner(f, p) {
  const { w, h } = f,
    m = w * 0.5;
  cornice(f, p, h, white, 0x635646, 0.682);
  if (f.front) {
    for (const d of pair) rail(p, m + d * m, 21.57, m, 28.9, 0.2, 0.442, 0.82, white);
    light(f, p, m, 22.01, 2.81, 3.46, white, 2, 3);
    shops(f, p, 10.74, [[1, "", 0x455243]]);
    for (const x of [4.32, 10.62, 16.99]) light(f, p, x, 13.06, 3.24, 5.69, white, 3, 4);
  } else if (at(f, 300, 8) && w >= 10) {
    shops(f, p, 10.5, [[1, "", 0x455243]]);
  } else if (at(f, 31, 9) && w >= 9) {
    if (h < 18) shops(f, p, 11, [[1, "", 0x455243]]);
    else for (const y of [3.04, 12.24]) light(f, p, m, y, 3.35, 5.47, white, 3, 4);
  } else if (w > 8) {
    const n = Math.max(1, Math.round(w / 8.75));
    for (const x of centres(n, m, w / n)) light(f, p, x, 3.3, 3.16, 5.04);
  }
}

function banker(f, p) {
  const { w, h } = f,
    m = w / 2,
    later = f.row === 16704,
    c = f.row === 16967 ? 0xf1e7d7 : white;
  const front = f.front || (f.row === 16710 && at(f, 276.4));
  cornice(f, p, h, c, 0x766963, 1.05, 1.48);
  if (w < 6.2) return;
  if (front) {
    for (const x of [0.322, w - 0.322]) p.box(x, 0, 0.118, 0.613, h - 1.38, 0.291, c);
    if (f.row === 16967) {
      // Keep the deep dark ground floor and painted fascia unlettered.
      p.box(m, 0, 0.131, w - 0.566, 10.894, 0.34, 0x402e28);
      for (const a of centres(5, m, w / 5)) p.glass(a, 1.432, 0.316, w / 5 - 0.397, 7.79, 4);
      p.box(m, 9.528, 0.22, w - 0.565, 2.466, 0.575, 0x723527);
      p.box(m, 11.793, 0.29, w - 0.13, 0.373, 0.779, c);
    } else shops(f, p, 12.35, [[1, "", later ? 0x4d4336 : 0x32465b, later ? 0x514543 : blue]]);
  }
  const n = Math.max(1, Math.round(w / 8.35));
  if (front && later) {
    // A three-sided window carried between the ground fascia and cornice.
    for (const [x, z, a, b] of [
      [1.24, 0.078, -0.644, 3.313],
      [3.89, 2.06, 0, 4.47],
      [8.36, 2.06, 0.644, 3.31],
    ]) {
      const q = offset(p, x, 0, z, a);
      q.box(b / 2, 12.15, -0.04, b, 21.43, 0.18, 0xe1c691);
      for (const y of [14.36, 24.73]) light(f, q, b / 2, y, b - 1, 6.61, c, 2, 2);
      for (const y of [12.21, 22.38, 33.03]) q.box(b / 2, y, 0.154, b, 0.37, 0.403, c);
    }
    for (const y of [12.3, 33.062]) p.box(6.16, y, 0.97, 10.42, 0.36, 2.19, c);
  }
  for (const x of centres(n, m, w / n)) {
    if (front && later && x < 11) continue;
    for (const y of [3.1, 14.19, 24.52]) {
      if ((front && y < 5) || y + 5.7 > h - 1.24) continue;
      const t = Math.min((w / n) * 0.556, 3.436);
      light(f, p, x, y, t, 5.75, c, 2, 2);
      if (f.fine) ledge(p, x, y + 6.14, t + 0.89, 0.342, c);
      if (front && f.row === 16710 && f.fine) {
        const ww = t + 1.457,
          b = y + 6.081;
        p.form(
          [
            [x - ww / 2, b - 0.491, 1.73],
            [x + ww / 2, b - 0.491, 1.73],
            [x + ww / 2, b + 0.309],
            [x - ww / 2, b + 0.309],
          ],
          0.21,
          0x385ca2,
        );
        p.box(x, b - 0.923, 1.871, ww, 0.451, 0.137, 0x365c98);
      }
    }
  }
}

function eliotArch(f, p) {
  if (!f.front) return;
  const { w, h } = f,
    m = w * 0.5;
  cornice(f, p, h, 0xdfd3ba, 0x76695c);
  const r = 7.56,
    y = 14.39;
  arched(p, m, y, 0.105, r, r, 0.26, 0x2d2621);
  archTrim(p, m, y, 0.217, r, r, 1.03, 0xb7ad9a);
  if (f.fine) roundHead(p, m, y, 0.268, r + 0.08, r + 0.08, 0.814, white, limestone, 19);
  p.sign(m, 23.23, 0.362, 9.88, 1.21, "18 ELIOT", null, black);
  for (const d of pair) {
    const a = m + d * (r + 0.565);
    p.box(a, 0.12, 0.48, 1.06, y, 1.32, limestone);
    p.box(a, y - 0.29, 0.591, 1.42, 0.392, 1.79, white);
    const l = d < 0 ? 0.53 : m + r + 1.69,
      span = m - r - 2.2;
    shops(f, p, 13.17, [[1, d < 0 ? "GYU-KAKU" : "", blue, blue]], l, span);
    const delta = f.fine ? 3 : 2;
    for (const t of centres(delta, l + span * 0.5, span / delta))
      light(f, p, t, 15.34, span / delta - 0.694, 7.26, iron, 1, 2, 1);
    p.glass(m + d * 2.675, 1.5, 0.17, 5.12, 8.05, 7, 0.884);
    for (const u of [0, 5.26]) p.box(m + d * u, 1, 0.197, 0.166, 9.22, 0.12, black);
  }
  p.box(m, 0.1, 0.354, r * 2, 0.349, 1, granite);
  p.box(m, 10.26, 0.58, 12.6, 0.43, 1.2, blue);
  if (f.fine) for (const x of [m - 6.3, m + 6.3]) lamp(f, p, x, 8.036, 0.393);
}

function peets(f, p) {
  const { h, w } = f,
    m = w * 0.5;
  const street = at(f, 121.32, 7) || at(f, 211, 4) || at(f, 31, 4) || at(f, 348, 51);
  if (w < 4) return;
  if (f.base > 1) {
    if (h < 14 && w > 7) {
      const n = Math.max(1, Math.round(w / 6.21));
      for (const x of centres(n, m, w / n))
        light(f, p, x, 1.43, Math.min(4.13, w / n - 0.89), h * 0.611, iron, 1, 1, 1);
    }
    return;
  }
  const low = h < 39;
  const n = Math.max(1, Math.round(w / (low ? 10.05 : 9.78)));
  cornice(f, p, h, low ? limestone : 0x795340, 0x513d34, 0.84);
  if (low) {
    if (street && w > 12) shops(f, p, 14.3, [[1, f.front ? "PEET’S COFFEE" : "", 0x342921, 0x523a2e]]);
    for (const x of centres(n, m, w / n)) {
      const ww = Math.min((w / n) * 0.616, 4.26),
        r = ww * 0.5;
      light(f, p, x, 16.81, ww, 6.44, 0xdac69f, 2, 3);
      arched(p, x, 23.88, 0.123, r, r, 23.53, 0x3c352c);
      archTrim(p, x, 23.88, 0.229, r, r, 0.391, limestone);
    }
    return;
  }
  const side = f.bearing < 54 || f.bearing > 303;
  const pitch = (h - 15) / (h > 56 ? 4 : 3);
  if (street && w > 9) shops(f, p, 13.64, [[1, "", 0x3b382e, side ? 0x364338 : null]]);
  ledge(p, m, 13.69, w, 0.71, limestone);
  for (let k = 0; k < (h > 56 ? 4 : 3); k++) {
    const y = 15.9 + k * pitch;
    for (const x of centres(n, m, w / n)) {
      const wid = Math.min((w / n) * 0.676, 6.28);
      light(f, p, x, y, wid, pitch * 0.658, 0x5c4b3c, 2, 2, 1);
      if (f.fine) lintel(f, p, x, y + pitch * 0.658 + 0.19, wid + 0.47, 0xbd9171, 0.408, false);
    }
    if (k === 0 || k === 2) p.box(m, y + pitch * 0.77, 0.147, w, 0.49, 0.408, 0xc18e6b);
  }
  for (const x of [0.46, w - 0.46]) p.box(x, 0, 0.237, 0.928, h - 1.106, 0.553, 0x824735);
}

// The open ribbons are deep, shaded illustrations on a solid shell.
// Cars are cropped to the visible hood and windscreen behind the parapet.
function garage(f, p) {
  const { w, h } = f,
    m = w * 0.5;
  if (!at(f, 181, 62)) return;
  const tower = h > 56,
    turn = w < 15 && !tower;
  if (tower) {
    for (const x of centres(2, m, w * 0.339)) light(f, p, x, 17.74, w * 0.214, h - 21.61, black, 1, 5, 1);
    return;
  }
  p.box(m, 12.69, 0.162, w, 0.729, 0.519, 0x4b3833);
  p.box(m, h - 0.61, 0.219, w, 0.606, 0.502, 0x643e34);
  const n = Math.max(1, Math.round(w / 25.71)),
    span = w / n;
  for (let k = 0; k < 3; k++) {
    const y = 15.6 + 9.31 * k;
    for (const x of centres(n, m, span)) {
      const ww = span - (turn ? 0.71 : 2.24);
      panel(p, x, y, 0.074, ww, 5.74, 0x1e2021);
      p.box(x, y - 0.23, 0.25, ww, 0.263, 0.621, 0x6b615b);
      if (!f.fine) continue;
      panel(p, x, y + 3.705, 0.086, ww, 2.03, 0x141618);
      p.box(x + ww * 0.17, y + 4.962, 0.107, Math.min(3.52, ww * 0.352), 0.091, 0.084, 0xe8d2a1);
      if ((f.row + k + Math.round(x)) % 3 !== 1) {
        const col = [0x707477, 0x4c5556, 0x43343a, 0x3e4548][(Math.round(x) + k) % 4];
        const a = x + ww * 0.12,
          b = Math.min(ww * 0.365, 3.41);
        p.form(
          [
            [a - b, y],
            [a - b * 0.693, y + 1.52],
            [a + b * 0.693, y + 1.52],
            [a + b, y],
          ],
          0.117,
          col,
        );
        p.form(
          [
            [a - b * 0.907, y + 0.192],
            [a - b * 0.654, y + 1.43],
            [a + b * 0.654, y + 1.43],
            [a + b * 0.907, y + 0.192],
          ],
          0.134,
          0x262c32,
        );
      }
      p.box(x, y + 0.583, 0.18, ww, 0.103, 0.135, iron);
    }
  }
  if (turn) {
    const shade = f.bearing < 143 ? 0x293433 : 0x28272a;
    const base = clamp(f.rise?.(m, 0.72) ?? 0, -6, 4.5);
    p.glass(m, base + 1.56, 0.137, w - 0.51, 8.59 - base, 6, 0.72);
    p.box(m, base - 1.53, 0.066, w, 3.04, 0.255, 0x534438);
    for (const x of [0.195, m, w - 0.195]) p.box(x, base, 0.198, 0.336, 10.1 - base, 0.31, black);
    p.box(m, 10.16, 0.193, w, 2.53, 0.42, shade);
    if (at(f, 180, 0.9)) p.sign(m, 10.41, 0.452, w - 0.41, 1.8, "DUNKIN’", null, 0xe29854);
    if (!f.fine) return;
    const strips = Math.round(w / 0.677);
    for (const [i, x] of centres(strips, m, w / strips).entries())
      p.box(x, 9.18, 1.21, w / strips, 0.886, 2.47, i % 2 ? shade : 0xd5cebb);
  } else if (f.front) {
    shops(f, p, 12.74, [[1, "GRAFTON STREET", 0x283936, 0x343832]]);
  } else if (w > 68) {
    shops(
      f,
      p,
      12.69,
      [
        [1, "MADRAS DOSA", 0x2a4337, 0x3b4237],
        [1, "", black, 0x38363a],
      ],
      0.32,
      w - 28.54,
    );
    const a = w - 13.61;
    const bottom = clamp(f.rise?.(a, 0.47) ?? 0, -6, 4);
    p.box(a, bottom - 1.2, 0.117, 24.26, 14.12 - bottom, 0.287, 0x1d2122);
    p.sign(a, 10.62, 0.341, 12.1, 1.76, "PARKING", 0x1f435c, white);
    for (const d of pair) {
      p.box(a + d * 9.81, bottom - 0.24, 0.544, 0.49, 3.83, 0.561, 0xce9e47);
      p.box(a + d * 5.67, 9, 0.335, 7.19, 0.18, 0.12, limestone);
    }
  }
}

export function drawWinthrop(f, p) {
  switch (f.row) {
    case 6772:
      red(f, p);
      break;
    case 6746:
      winthropHouse(f, p);
      break;
    case 6830:
      corner(f, p);
      break;
    case 16967:
    case 16710:
    case 16704:
      banker(f, p);
      break;
    case 6684:
      eliotArch(f, p);
      break;
    case 6929:
      peets(f, p);
      break;
    case 6721:
      garage(f, p);
      break;
    default:
      return false;
  }
  return true;
}
