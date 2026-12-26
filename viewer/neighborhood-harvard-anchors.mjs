// Four very different buildings south of Mt Auburn Street. The two
// Holyoke addresses refer to *different streets*. The Malkin facade
// faces Holyoke Street. The Fly Club portico faces Holyoke Place.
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
  lintel,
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
  recess,
  brass,
  bronze,
  ledge,
  doorway,
  porticoColumn,
  pediment,
  arched,
  roundHead,
  rail,
  stroke,
} from "./neighborhood-harvard-joinery.mjs";
import { archedLight } from "./district-harvard-stone.mjs";

const site = { kind: "brick", blank: true, use: "academic", upper: true, section: true, roof: slate };
export const anchors = {
  6330: {
    ...site,
    id: "424-5",
    name: "Fly Club",
    tone: 0x90402f,
    floors: 2,
    bearing: 295.17,
    frontWidth: 17.6,
  },
  6352: {
    ...site,
    id: "405-20",
    name: "Malkin Athletic Center",
    tone: 0x9b5140,
    floors: 5,
    bearing: 113.6,
    minH: 3.8,
  },
  6503: {
    ...site,
    id: "405-17",
    name: "University Lutheran Church",
    tone: 0x934636,
    floors: 2,
    bearing: 28.75,
    frontWidth: 15.25,
    use: "civic",
  },
  6242: {
    ...site,
    id: "424-7",
    name: "Rosovsky Hall",
    tone: 0xb16b55,
    floors: 2,
    bearing: 337,
    frontWidth: 12.49,
    roof: 0x76807f,
  },
};

function fly(f, p) {
  const { w, h, base } = f,
    x = w / 2;
  if (base > 2 || w < 4.71 || h < 17) return;
  cornice(f, p, h, white, limestone, 0.93, 1.27);
  if (f.front) {
    // The portico is already in the base mesh as a 7.5 ft deep solid.
    // A darker recess, paired side lights and projecting shafts supply
    // the depth cue while keeping all four edges in contact with it.
    panel(p, x, -1, 0.06, w, 20.91, 0x643023);
    p.box(x, -2.06, 0.24, w, 4.18, 0.94, granite);
    p.box(x, 2, 1.52, w, 0.53, 3.04, limestone);
    stair(f, offset(p, 0, 0, 3.01), x, 2.49, 9.21, 4.14, true);
    for (const d of pair) {
      const a = x + d * 7.98;
      p.box(a, 2.53, 0.42, 0.92, 16.48, 0.7, white);
      lamp(f, p, x + d * 5.84, 8.39, 0.76, 0.672);
      light(f, p, x + d * 3.86, 3.59, 1.23, 6.41, white, 1, 5);
      for (const b of [x + d * 4.77, x + d * 7.69]) {
        porticoColumn(p, f, b, 2.5, 2.19, 1.23, 16.09, white);
        if (f.fine)
          for (let i = 0; i < 7; i++) {
            const a = (i * Math.PI) / 6;
            p.column(b + 0.616 * Math.cos(a), 17.43, 2.19 + 0.616 * Math.sin(a), 0.27, 0.77, white);
          }
      }
    }
    doorway(p, f, x, 2.53, 5.5, 7.91, black, white, 2);
    fan(p, f, x, 10.63, 3.15, 1.46);
    light(f, p, x, 13.28, 4.61, 4.87, white, 3, 4);
    p.box(x, 18.55, 1.61, w + 0.59, 2.35, 3.46, white);
    p.box(x, 18.58, 1.72, w + 0.6, 0.26, 3.71, limestone);
    if (f.fine) for (const a of centres(25, x, 0.716)) p.box(a, 20.26, 3.44, 0.317, 0.384, 0.359, limestone);
    p.box(x, 20.68, 1.7, w + 0.86, 0.349, 3.9, white);
    pediment(p, f, x, 21.28, w + 0.78, 4.06, 3.72, white, 0xe5dcc6);
    for (const d of pair)
      p.form(
        [
          [x, 25.29],
          [x + 9.19 * d, 21.25],
          [x + 9.19 * d, 21.25, 3.77],
          [x, 25.29, 3.77],
        ],
        0,
        slate,
        "plan",
      );
    p.column(x, 24.88, 0.91, 0.208, 12.91, white);
    p.column(x, 37.73, 0.91, 0.4, 0.44, brass);
    return;
  }
  ledge(p, x, 1.41, w, 0.71, granite);
  const n = layout(w, 10.38);
  for (const [y, l] of [
    [3.7, 6.46],
    [13.11, 5.71],
  ])
    for (const a of centres(n, x, w / n)) {
      const span = Math.min((w / n) * 0.497, 3.01);
      light(f, p, a, y, span, l, white, 3, 4);
      if (w / n > 7.65) shutters(f, p, a, y, span, l, green);
      lintel(f, p, a, y + l + 0.207, span + 0.57, limestone, 0.571);
    }
}

function malkin(f, p) {
  const { w, h, base } = f,
    x = w / 2;
  if (base > 70) {
    if (base > 98) {
      f.kind = "brick";
      ledge(p, x, h - 0.69, w + 0.13, 0.674, granite);
    } else if (h > 3.8 && h < 5.37 && w >= 4.5 && w < 7 && (at(f, 113, 4) || at(f, 294, 4))) {
      f.kind = "wood";
      f.tone = 0xdfd9c9;
      light(f, p, x, 0.586, w - 1.02, h - 1.03, white, 3, 2);
      ledge(p, x, h - 0.26, w + 0.32, 0.297, white);
    }
    return;
  }
  if (base || w < 100) return;
  const front = f.front;
  const gran = 0xb9ac99;
  panel(p, x, -2.18, 0.018, w, 9.08, gran);
  ledge(p, x, 6.43, w, 0.733, limestone, 0.99);
  for (const y of [27.38, 30.75, 58.1, 70.5]) ledge(p, x, y, w, 0.604, limestone, 0.962);
  cornice(f, p, h, white, limestone, 1.55, 1.943);
  // Set the upper sash on the pitch of the seven roof dormers. The lower
  // arched windows span the pool level. A centered flight connects three
  // pedimented portals. Nothing is stamped into the street network.
  const pitch = w / 12.64;
  for (const [i, a] of centres(11, x, pitch).entries()) {
    const center = front && i > 3 && i < 7;
    if (center) {
      for (const d of pair) {
        p.box(a + d * 4.25, 5.55, 0.45, 1.12, 12.08, 1.276, limestone);
        p.box(a + d * 4.25, 16.46, 0.59, 1.63, 1.18, 1.36, white);
      }
      doorway(p, f, a, 5.52, 6.03, 8.43, green, white, 2);
      fan(p, f, a, 14.17, 3.03, 2.1);
      p.box(a, 17.03, 0.873, 10.51, 1.43, 1.92, limestone);
      pediment(p, f, a, 18.54, 10.94, 2.92, 1.81, limestone, white);
      light(f, p, a, 22.09, 5.14, 3.53, white, 3, 2);
    } else {
      panel(p, a, 2.16, 0.083, 5.82, 2.88, 0x49433b);
      if (f.fine) for (const b of centres(8, a, 0.73)) panel(p, b, 2.2, 0.107, 0.092, 2.86, gran);
      archedLight(p, f, a, 8.36, 6.58, 16.55, white, 1);
      if (f.dist < 340) {
        roundHead(p, a, 21.62, 0.18, 3.34, 3.34, 0.844, 0x8b3e30, 0xb66044, 13);
        p.box(a, 24.47, 0.213, 1.137, 1.934, 0.453, limestone);
        for (const d of pair) p.box(a + d * 3.64, 8.02, 0.067, 0.351, 13.61, 0.17, 0x773228);
      }
    }
    for (const [k, [y, t]] of [
      [33.87, 8.02],
      [46, 8.64],
      [61.82, 6.38],
    ].entries()) {
      light(f, p, a, y, 5.13, t, white, 4, k === 2 ? 4 : 6, 1);
      if (f.fine || k !== 2) {
        lintel(f, p, a, y + t + 0.24, 5.76, limestone, 0.809);
        ledge(p, a, y - 0.651, 6.02, 0.422, limestone);
      }
    }
  }
  if (!front) return;
  const b = 5.53,
    run = 8.7;
  p.box(x, -1.88, 1.19, 37.08, b + 1.88, 2.49, gran);
  stair(f, offset(p, 0, 0, 2.44), x, b, 36.17, run, true);
  p.apron?.([
    [x - 18.12, 10.97],
    [x + 18.12, 10.97],
    [x + 18.12, 30.716],
    [x - 18.12, 30.716],
  ]);
  for (const d of pair) {
    const a = x + d * 18.87;
    lamp(f, p, a, 13.6, 1.185, 1.255);
    p.box(a, -1.89, 3.497, 1.31, 7.46, 7.07, gran);
    p.box(a, 5.5, 3.518, 1.537, 0.437, 7.23, limestone);
    p.box(a, -1.96, 8.78, 1.32, 4.66, 4.59, gran);
    p.box(a, 2.65, 8.83, 1.556, 0.511, 4.82, limestone);
    if (f.fine) {
      const u = offset(p, x + d * pitch * 0.497, 0, 0, Math.PI / 2);
      const low = grade(f, x + d * 6, run + 2.4);
      rail(u, -run - 2.4, low + 3.1, -2.203, b + 3.1, 0, 0.154, 0.159, black);
      for (let i = 0; i < 6; i++) {
        const t = i / 5;
        u.box(-2.27 - run * t, b + (low - b) * t - 0.33, 0, 0.12, 3.47, 0.12, black);
      }
    }
  }
  if (f.dist < 267) p.sign(x, 28.41, 0.154, 30.65, 1.895, "MALKIN ATHLETIC CENTER", null, limestone);
}

// The ecclesiastical door symbols and pierced crosses are modeled as
// metalwork over indigo leaves and shadows on the Winthrop tower.
function letters(p, a, y) {
  const t = 0.107,
    z = 0.628;
  stroke(p, a - 1.31, y - 1.17, a, y + 1.17, z, t, brass);
  stroke(p, a + 1.31, y - 1.17, a, y + 1.17, z, t, brass);
  stroke(p, a - 0.81, y - 0.206, a + 0.81, y - 0.206, z, t, brass);
  const m = a + 3.74;
  for (let i = 0; i < 18; i++) {
    const point = (j) => [m + 1.06 * Math.cos(j), y + 1.071 * Math.sin(j)];
    const u = -0.82 + (i * (Math.PI + 1.64)) / 18;
    stroke(p, ...point(u), ...point(u + (Math.PI + 1.64) / 18), z, t, brass);
  }
  for (const d of pair) panel(p, m + d * 0.872, y - 0.793, z, 0.688, 0.112, brass);
}
function church(f, p) {
  const { w, h, base } = f,
    x = w / 2;
  const top = base + h,
    tower = top > 55;
  const rim = 0x91836d;
  p.box(x, h - 0.311, 0.116, w + 0.16, 0.31, 0.474, rim);
  if (tower) {
    if (w > 10) {
      for (let k = 0; k < 6; k++) {
        const y = 19.31 + k * 6.36 - base;
        if (y < 2) continue;
        panel(p, x, y - 1.57, 0.088, 0.735, 3.19, 0x342729);
        panel(p, x, y - 0.277, 0.1, 2.19, 0.653, 0x342729);
        if (!f.fine) continue;
        for (const d of pair) {
          p.box(x + d * 0.497, y + 0.346, 0.138, 0.132, 1.26, 0.305, 0x71382c);
          p.box(x + d * 0.497, y - 1.61, 0.138, 0.132, 1.317, 0.305, 0x71382c);
        }
      }
      for (const a of centres(5, x, w / 7.5)) {
        panel(p, a, h - 7.51, 0.095, 0.72, 5.77, 0x4a302a);
        if (f.fine) for (let i = 0; i < 9; i++) panel(p, a, h - 7.17 + i * 0.612, 0.173, 0.8, 0.142, rim);
      }
    }
    if (!f.front) return;
    const y = 1.93;
    stair(f, p, x, y, 12.32, 4.57, true);
    p.apron?.([
      [x - 6, 4.42],
      [x + 6, 4.42],
      [x + 6, 31],
      [x - 6, 30.7],
    ]);
    p.box(x, y - 0.204, 0.146, 10.21, 12.41, 0.322, 0xbeb49e);
    panel(p, x, y, 0.348, 8.24, 9.27, 0x0f283f);
    for (const d of pair) {
      panel(p, x + d * 1.87, y + 0.12, 0.429, 3.68, 8.98, 0x23587a);
      p.box(x + d * 0.48, y + 2.87, 0.56, 0.139, 1.56, 0.277, brass);
      p.box(x + d * 4.92, y, 0.433, 0.395, 11.54, 0.8, limestone);
    }
    p.box(x, y + 11.44, 1.31, 10.438, 0.46, 2.689, limestone);
    if (f.fine) {
      letters(p, x - 1.87, y + 5.671);
      for (const a of centres(13, x, 0.596)) panel(p, a, y + 9.435, 0.337, 0.37, 1.31, bronze);
    }
    return;
  }
  if (w < 6 || h < 9.6) return;
  const wing = at(f, 29) && h > 20;
  const band = at(f, 29) && h < 17 && w > 20;
  if (band) {
    const n = layout(w - 3, 4.27);
    panel(p, x, 6.72, 0.043, w - 2.6, 3.08, black);
    for (const a of centres(n, x, (w - 3) / n))
      light(f, p, a, 6.95, (w - 3) / n - 0.34, 2.64, 0x6a5e4c, 1, 1, 1);
    ledge(p, x, 6.39, w - 2, 0.46, rim, 0.93);
    return;
  }
  if (wing && w < 16) {
    for (const a of centres(3, x, w * 0.19)) light(f, p, a, 7.42, 1.28, 13.6, bronze, 1, 4, 1);
    return;
  }
  const n = layout(w, 9.07);
  const tall = base > 12;
  const ys = tall ? [2.13] : h > 18 ? [3.41, 13.02] : [4.1];
  for (const y of ys)
    for (const a of centres(n, x, w / n)) {
      if (y + 4.56 > h) continue;
      const r = tall ? 1.472 : Math.min(4.26, (w / n) * 0.427);
      light(
        f,
        p,
        a,
        y,
        r,
        tall ? Math.min(h - y - 1.56, 12) : 4.333,
        0x97876d,
        tall ? 1 : 2,
        tall ? 4 : 2,
        1,
      );
    }
}

// Three long vaulted halls terminate at a diagonal glass-and-concrete
// lantern. The 2010 model represents the latter with a 12.5 × 12.5 ft
// flat cap. Add only the shallow glazing and its four curved ribs.
function skylight(f, p) {
  const n = 12,
    m = 4,
    c = f.w / 2;
  const point = (i, k) => {
    const a = (i * Math.PI * 2) / n,
      b = (k * Math.PI * 0.5) / m;
    return [
      c + 5.74 * Math.cos(a) * Math.cos(b),
      35.48 + 3.14 * Math.sin(b),
      -6.07 + 5.74 * Math.sin(a) * Math.cos(b),
    ];
  };
  for (let k = 0; k < m; k++)
    for (let i = 0; i < n; i++) {
      const poly = [point(i, k), point(i + 1, k), point(i + 1, k + 1)];
      if (k < m - 1) poly.push(point(i, k + 1));
      p.form(poly, 0, i % 3 === 1 ? 0x79959d : 0x5b737e, "plan");
    }
  for (const t of [0, Math.PI * 0.5]) {
    const q = offset(p, c, 35.56, -6.07, t);
    for (let i = 0; i < 2 * m; i++) {
      const u = (i * Math.PI * 0.5) / m,
        v = ((i + 1) * Math.PI * 0.5) / m;
      rail(
        q,
        5.75 * Math.cos(u),
        3.16 * Math.sin(u),
        5.75 * Math.cos(v),
        3.16 * Math.sin(v),
        0,
        0.162,
        0.206,
        0xc1b5a1,
      );
    }
  }
}
function rosovsky(f, p) {
  const { w, h, base } = f,
    x = w * 0.5;
  const stone = 0xc8b897,
    alloy = 0x544e46;
  if (h + base > 35.4) {
    f.kind = "concrete";
    f.tone = stone;
    const z = f.front ? 3.25 : 1;
    const l = base > 1 ? 0.99 : f.front ? 11.29 : 3.98;
    const pitch = (h - 1.673 - l) / 2;
    for (let i = 0; i < 2; i++) {
      const y = l + pitch * i;
      light(f, p, x, y, w - 2.56, pitch - 0.67, alloy, 3, 3, 1);
      p.box(x, y - 0.83, 0.342, w, 0.973, 0.944, stone);
    }
    for (const d of pair) p.box(x + d * (x - 0.559), 0.073, 0.383, 1.104, h - 0.246, 1.011, stone);
    p.box(x, h - 1.25, 0.377, w + 0.26, 1.23, 1.02, stone);
    if (!f.front) return;
    skylight(f, p);
    stair(f, p, x, z, 11.38, 6.13, true);
    panel(p, x, z, 0.077, w - 2.53, 7.76, alloy);
    for (const d of pair) {
      p.glass(x + d * 1.76, z + 0.51, 0.149, 3.27, 6.75, 3);
      p.box(x + d * 0.473, z + 2.29, 0.342, 0.192, 1.94, 0.346, bronze);
    }
    p.box(x, 10.49, 1.779, w + 0.49, 0.49, 3.768, stone);
    p.apron?.([
      [0.32, 5.93],
      [w - 0.32, 5.93],
      [w + 3.94, 18.56],
      [-4.56, 18.56],
    ]);
    return;
  }
  if (base > 1) {
    f.kind = "metal";
    f.tone = 0x787c77;
    if (w > 5.1)
      for (const u of centres(layout(w, 1.12), x, w / layout(w, 1.12)))
        panel(p, u, 0.31, 0.038, 0.107, h - 0.51, 0x605c55);
    return;
  }
  if (w < 4.81) return;
  const n = layout(w, 10.98);
  const tall = at(f, 114, 2) && w > 18;
  for (const y of tall ? [2.7, h - 0.772] : [2.7, 13.04, h - 0.772])
    p.box(x, y, 0.205, w, 0.514, 0.54, stone);
  for (const [i, a] of centres(n, x, w / n).entries()) {
    const middle = w > 27 && i === Math.floor((n - 1) / 2);
    const s = middle ? 7.51 : tall ? 4.05 : Math.min(3.91, (w / n) * 0.507);
    if (tall) {
      panel(p, a, 3.78, 0.027, s + 0.87, 18.39, stone);
      light(f, p, a, 4.28, s, 17.5, alloy, 2, 5, 1);
    } else
      for (const y of [4.26, 15.741]) {
        if (middle) panel(p, a, y - 0.548, 0.037, s + 1.32, 8.31, stone);
        light(f, p, a, y, s, 7.13, alloy, middle ? 3 : 2, 2, 1);
        p.box(a, y + 7.43, 0.31, s + 1.24, 0.453, 0.95, stone);
      }
  }
}
export function drawAnchors(f, p, s) {
  switch (f.row) {
    case 6330:
      fly(f, p);
      break;
    case 6352:
      malkin(f, p);
      break;
    case 6503:
      church(f, p);
      break;
    case 6242:
      rosovsky(f, p);
      break;
    default:
      return false;
  }
  return true;
}
