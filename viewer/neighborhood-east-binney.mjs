// Binney Street. Profiles on the existing walls only. Sizes in feet.
// The 1890s shops, chapel and glazed labs deliberately use different grids.
import { archTrim, arched, disk, rail, roundHead, stroke } from "./district-stonework.mjs";
import {
  coal,
  iron,
  ink,
  zinc,
  nickel,
  sand,
  granite,
  white,
  oxblood,
  fired,
  brass,
  site,
  door,
  factorySash,
  facing,
  ground,
  interval,
  metalBand,
  paving,
  ribbon,
  shade,
  seam,
  standingSeams,
  lobby,
  curtain,
  mechanical,
} from "./neighborhood-east-joinery.mjs";

const limestone = 0xdecfb7,
  warm = 0xe3d9c5;
const upper = { upper: true, section: true, inset: 75 };
export const binney = {
  14394: site("600-2", "65 Binney · Cambridge Stake Center", "brick", 0x98472f, 2, 189.4, "civic", {
    ...upper,
    frontWidth: 11.2,
    seams: true,
    crown: [67.92, 0xe9e3d5, "wood", true],
    roof: 0x6d6a62,
  }),
  14406: site("585-1", "275 Third · Smith Shop and Brass Foundry", "brick", 0x9d563c, 1, 112.78, "office", {
    ...upper,
    seams: true,
    frontWidth: 41.1,
    roof: 0x535b5a,
  }),
  14511: site(
    "585-2",
    "195 Binney · Blake and Knowles shops and headhouse",
    "brick",
    0x894637,
    5,
    112.6,
    "residential",
    {
      ...upper,
      frontWidth: 103.9,
      roof: 0x676864,
    },
  ),
  14459: site("590-1", "270 Third", "stone", 0xd5d0bd, 8, 292.6, "residential", {
    ...upper,
    crown: [88.9, 0x9b9f9e, "metal"],
  }),
  14442: site("590-2", "75 and 125 Binney · Winter Garden", "glass", 0x515b5c, 5, 189.4, "lab", {
    ...upper,
    frontWidth: 42.6,
    crown: [78.4, 0x788383, "metal"],
  }),
  14296: site("611-1", "50 and 60 Binney", "glass", 0x4c6777, 10, 9.5, "lab", {
    ...upper,
    frontWidth: 43.8,
    crown: [154.8, 0x949ea6, "metal"],
  }),
  14324: site("607-3", "100 Binney", "glass", 0x475f70, 10, 8.3, "lab", {
    ...upper,
    frontWidth: 195.4,
    crown: [142.4, 0x9ca4aa, "metal"],
  }),
};

// Pick up the actual eight points of the short belfry. The higher spire
// is already part of the municipal mesh. Leave its silhouette alone.
function belfry(f, p) {
  const nodes = new Map();
  for (const tri of f.roof ?? [])
    for (const [x, y, h] of tri) {
      if (Math.abs(h - 77.93) > 0.06) continue;
      const u = (x - f.X) * f.u + (y - f.Y) * f.v,
        z = (x - f.X) * f.v - (y - f.Y) * f.u;
      nodes.set(x + "-" + y, [u, z, Math.atan2(z + 5.82, u - 5.19)]);
    }
  if (nodes.size !== 8) return;
  const rim = [...nodes.values()].sort((a, b) => b[2] - a[2]);
  for (let i = 0; i < rim.length; i++) {
    const [a, b] = rim[i],
      [c, d] = rim[(i + 1) % rim.length];
    const turn = Math.atan2(b - d, c - a),
      w = Math.hypot(c - a, d - b);
    const band = (y, width, h, depth, color, delta = 0) =>
      p.box(
        (a + c) * 0.5 + delta * Math.sin(turn),
        y,
        (b + d) * 0.5 + delta * Math.cos(turn),
        width,
        h,
        depth,
        color,
        0,
        turn,
      );
    band(68.05, w + 0.58, 0.89, 1.09, warm);
    band(69, w + 0.44, 0.3, 0.72, sand);
    band(69.6, w - 0.58, 7.08, 0.275, 0x726c62);
    for (let j = 0; j < 12; j++) band(69.61 + j * 0.594, w - 0.51, 0.24, 0.32, limestone, 0.17);
    band(76.92, w + 0.29, 0.47, 0.52, limestone);
    band(77.39, w + 0.57, 0.43, 0.89, white);
    band(77.83, w + 0.53, 0.13, 0.86, granite);
    p.box(a, 69.1, b, 0.45, 7.92, 0.45, white, 0, turn);
  }
}

function tallLights(f, p, x, y, w, h, arch = false) {
  const spring = y + h;
  const { box } = p;
  box(x, y - 0.49, 0.16, w + 1.21, 0.54, 0.89, limestone);
  box(x, y, 0.04, w + 0.54, h + 0.14, 0.14, 0x402b29);
  p.glass(x, y, 0.122, w, h, 4, 0.71);
  if (arch) {
    arched(p, x, spring, 0.137, w / 2, w / 2, spring - 0.025, 0x443a35);
    archTrim(p, x, spring, 0.173, w / 2, w / 2, 0.68, warm);
    if (f.fine && !f.mobile) {
      roundHead(p, x, spring, 0.19, w / 2, w / 2, 0.62, warm, limestone, 11);
      for (let j = 1; j < 6; j++) {
        const a = (Math.PI * j) / 6;
        stroke(p, x, spring, x + (w / 2) * Math.cos(a), spring + (w / 2) * Math.sin(a), 0.2, 0.123, sand);
      }
    }
  } else box(x, spring, 0.13, w + 0.89, 0.54, 0.75, sand);
  if (!f.fine && f.dist > 288) return;
  for (const u of [-1, 1]) {
    box(x + u * (w / 2 + 0.15), y, 0.193, 0.29, h, 0.37, 0xcebca3);
    if (f.fine) box(x + (u * w) / 6, y, 0.207, 0.11, h, 0.16, limestone);
  }
  const n = Math.max(2, Math.round(h / 3.94));
  for (let i = 1; i <= n; i++)
    box(x, y + (h * i) / n - 0.08, 0.207, w, i === n ? 0.22 : 0.11, 0.16, limestone);
}

function church(f, p) {
  const { w, h, fine, front, base } = f,
    x = w / 2,
    { box } = p;
  if (base > 67 || w < 3.76) return true;
  if (base > 0) {
    if (w > 9 && h > 15) {
      metalBand(p, w, h - 0.49, 0.56, 0.82, limestone);
      const n = interval(w, 12.2, 6.5);
      for (let i = 0; i < n; i++) tallLights(f, p, ((i + 0.5) * w) / n, 2.15, 3.12, h - 7.43, true);
    }
    return true;
  }
  if (h < 14) {
    f.tone = 0xc4b8a5;
    f.kind = "stone";
    metalBand(p, w, h - 0.95, 0.67, 0.78, limestone);
    metalBand(p, w, h - 0.28, 0.29, 1.02, warm);
    metalBand(p, w, 0.24, 1.09, 0.55, granite);
    if (w > 16) {
      const n = 3;
      for (let i = 0; i < n; i++) tallLights(f, p, ((i + 0.5) * w) / n, 2.38, 3.17, 6.29);
    }
    return true;
  }
  const tall = h > 63;
  metalBand(p, w, -0.32, 3.08, 0.49, sand);
  metalBand(p, w, 2.76, 0.36, 0.83, warm);
  metalBand(p, w, h - 1.92, 0.36, 0.66, sand);
  metalBand(p, w, h - 1.56, 0.48, 0.78, limestone);
  metalBand(p, w, h - 1.08, 0.73, 1.22, warm);
  metalBand(p, w, h - 0.35, 0.41, 1.42, 0xbdb39e);
  if (front) {
    belfry(f, p);
    paving(p, x, 11.93, 25.63);
    const y = ground(f, x);
    box(x, y - 0.35, 0.22, w, 11.81, 0.87, sand);
    arched(p, x, 11.39, 0.685, 5.59, 5.59, 10.62, sand);
    archTrim(p, x, 11.39, 0.719, 4.66, 4.66, 0.83, warm);
    roundHead(p, x, 11.39, 0.739, 4.66, 4.66, 0.76, warm, limestone);
    arched(p, x, 11.39, 0.754, 4.49, 4.49, y, 0x41342d);
    door(f, p, x, 7.48, 8.93, 0x63422e, 0.973);
    for (const sign of [-1, 1]) {
      box(x + sign * 5.07, y - 0.21, 0.63, 0.82, 11.72, 0.64, limestone);
      box(x + sign * 5.07, 10.89, 0.68, 1.14, 0.59, 0.96, warm);
    }
    for (let j = 1; j <= 7; j++) {
      const a = (j * Math.PI) / 8;
      stroke(p, x, 11.39, x + 4.49 * Math.cos(a), 11.39 + 4.49 * Math.sin(a), 0.791, 0.14, sand);
    }
    box(x, 11.11, 0.85, 9.06, 0.29, 0.22, sand);
    box(x, 18.23, 0.19, 10.11, 4.82, 0.62, limestone);
    for (const [i, t] of [
      "THE CHURCH OF",
      "JESUS CHRIST",
      "OF LATTER-DAY SAINTS",
      "VISITORS WELCOME",
    ].entries()) {
      p.sign(
        x,
        22 - i * 1.04,
        0.524,
        i === 1 ? 7.54 : i === 2 ? 8.77 : 6.34,
        i === 1 ? 1.08 : 0.72,
        t,
        null,
        0x493d33,
      );
    }
    tallLights(f, p, x, 26.58, 4.97, 18.19, true);
    metalBand(p, w, 52.41, 0.63, 0.87, sand);
  }
  if (tall) {
    for (const side of [-1, 1]) box(x + side * (x - 0.71), 53.03, 0.078, 0.91, h - 54.49, 0.35, fired);
    tallLights(f, p, x, 56.73, 3.15, 5.96, true);
    return true;
  }
  const count = interval(w, 10.2, 6.45);
  if (!count) return true;
  const rear = facing(f, 9.4);
  const step = w / count;
  for (let i = 0; i < count; i++) {
    const u = step * (i + 0.5);
    const main = (rear || facing(f, 189.4)) && h > 47 && w < 24;
    if (main) {
      tallLights(f, p, u, 5.58, Math.min(4.85, step * 0.5), 10.98);
      tallLights(f, p, u, 21.64, Math.min(5.68, step * 0.52), 20.58, true);
    } else {
      for (let j = 0; j < 3; j++)
        tallLights(f, p, u, 4.87 + j * 12.96, Math.min(4.21, step * 0.55), 8.96, j === 2);
    }
    if (fine && i > 0) box(u - step * 0.5, 3.16, 0.056, 0.93, h - 5.29, 0.22, 0x853c2a);
  }
  return true;
}

export function drawBinney(f, p, s) {
  switch (f.row) {
    case 14406:
      return foundry(f, p);
    case 14511:
      return pump(f, p);
    case 14394:
      return church(f, p);
    case 14459:
      return terraCotta(f, p);
    case 14442:
      return garden(f, p);
    case 14296:
    case 14324:
      return arcLabs(f, p);
    default:
      return false;
  }
}

// 1890s foundry. The survey resolves all three roof monitors but several
// clerestories are too short to yield standard wall frames.
function foundry(f, p) {
  const { w, h, fine, front } = f;
  const { box, glass } = p;
  if (front && f.roof) {
    standingSeams(f, p, 2.42, 0x7c8582);
    // These three edges, traced from the survey's monitor eaves, host
    // short runs of glazing under the hipped covers.
    for (const [a, b, c, d, y, depth] of [
      [1.42, -13.21, 32.71, -13.21, 27.88, 2.68],
      [0.17, -40.51, 51.26, -46.41, 33.79, 4.44],
      [-5.65, -66.42, 46.26, -78.69, 28.67, 2.28],
    ]) {
      const span = Math.hypot(c - a, d - b),
        turn = Math.atan2(b - d, c - a);
      const x = (a + c) / 2,
        z = (b + d) / 2;
      box(x, y - 0.41, z, span + 0.63, 0.49, 0.82, 0x58594e, 0, turn);
      const n = Math.round(span / 3.6);
      for (let j = 0; j < n; j++) {
        const t = (j + 0.5) / n;
        const u = a + (c - a) * t + 0.22 * Math.sin(turn),
          v = b + (d - b) * t + 0.22 * Math.cos(turn);
        glass(u, y - depth, v, span / n - 0.29, depth - 0.41, 4, 0.4, turn);
        box(
          u - ((c - a) / n) * 0.5,
          y - depth,
          v - ((d - b) / n) * 0.5,
          0.186,
          depth - 0.25,
          0.25,
          0x5b5142,
          0,
          turn,
        );
      }
      box(x, y - depth - 0.13, z, span, 0.27, 0.61, granite, 0, turn);
    }
    for (const [a, b] of [
      [
        [1.42, 29.47, -18.63],
        [32.72, 29.47, -18.63],
      ],
      [
        [5.27, 37.74, -47.21],
        [45.56, 37.74, -52.29],
      ],
      [
        [-1.34, 31.84, -74.75],
        [38.65, 31.84, -84.2],
      ],
    ])
      seam(p, a, b, 0.59, 0x454e50);
  }
  if (f.base || w < 6) return true;
  // Third is a shopfront with six steel bays, a green gate and the
  // adjoining low brick end carrying the ghost of an industrial sign.
  const steel = 0x43514b,
    post = 0x26342e;
  const gable = facing(f, 114) && w < 27;
  if (gable) {
    const top = h - 1.54,
      bar = top - 3.85;
    for (const x of [w * 0.53, w * 0.777]) factorySash(f, p, x, 5.7, 2.75, 10.68, 3, post, oxblood, 0.51, 4);
    factorySash(f, p, w * 0.216, 8.78, 2.36, 4.04, 2, post, oxblood, 0.36, 4);
    box(w / 2, bar, 0.152, w - 0.75, 3.85, 0.12, 0x834433);
    p.sign(w / 2, bar + 0.38, 0.253, w - 1.15, 3.02, "KENDALL BOILER AND TANK CO.", null, 0xe0c7a8);
    for (const y of [bar, top]) box(w / 2, y, 0.237, w - 0.69, 0.106, 0.075, sand);
    for (const x of [0.35, w - 0.35]) box(x, bar, 0.238, 0.101, 3.87, 0.09, sand);
    metalBand(p, w, h - 0.43, 0.51, 0.72, limestone);
    return true;
  }
  if (front || facing(f, 189, 4)) {
    const stop = front ? 29 : w;
    const count = front ? 6 : Math.round(stop / 5.41);
    const s = stop / count;
    const y = 6.03,
      c = h - 1.26;
    for (let i = 0; i < count; i++) {
      const x = (i + 0.5) * s;
      box(x, y, 0.038, s, c - y, 0.092, post);
      factorySash(f, p, x, y + 0.76, s - 0.67, c - y - 1.64, 4, 0x262d2b, steel, 0, 4);
      box(x, y + 0.22, 0.36, s, 0.56, 0.44, steel);
      box(i * s + 0.15, y, 0.38, 0.46, c - y, 0.39, steel);
    }
    if (front) {
      const x = (w + stop) / 2,
        d = w - stop,
        u = ground(f, x);
      box(x, y, 0.126, d, c - y, 0.36, steel);
      if (fine) for (let i = 1; i < 36; i++) box(stop + (i * d) / 36, y, 0.32, 0.072, c - y, 0.097, 0x37443f);
      box(x, u - 0.19, 0.348, 8.11, 10.23, 0.31, 0x231f1e);
      for (const side of [-1, 1]) {
        const k = x + side * 2;
        box(k, u + 0.23, 0.53, 3.88, 9.64, 0.16, 0x332f2a);
        if (fine)
          for (let i = 0; i < 4; i++)
            box(k + (i - 1.5) * 0.96, u + 0.23, 0.641, 0.089, 9.64, 0.091, 0x231f1e);
        box(x + side * 4.19, u - 0.23, 0.55, 0.37, 10.68, 0.83, steel);
        box(x + side * 4.96, 9.23, 0.54, 0.59, 0.91, 0.73, limestone);
        box(x + side * 4.96, 10.09, 0.56, 1.03, 0.23, 0.95, zinc);
      }
      box(x, u + 10.04, 0.48, 8.73, 0.54, 0.93, steel);
      ribbon(f, p, x, c - 3.69, d - 0.84, 3.36, 6, 4, post, 0.48);
      box(x, c - 3.85, 1.95, 0.58, 0.68, 4.01, ink);
      if (fine) box(x, c - 2.43, 1.95, 0.16, 0.17, 4.78, ink, -0.57, Math.PI / 2);
    }
    metalBand(p, w, c, 1.27, 1.23, steel);
    metalBand(p, w, h - 0.19, 0.25, 1.58, zinc);
    return true;
  }
  const n = interval(w, 9.67, 5.95),
    step = w / n,
    back = facing(f, 279);
  if (!n) return true;
  metalBand(p, w, -0.07, 2.22, 0.39, granite);
  for (const [y, depth] of [
    [h - 2.12, 0.63],
    [h - 1.72, 0.86],
    [h - 1.15, 1.46],
    [h - 0.53, 1.69],
  ])
    metalBand(p, w, y, 0.58, depth, depth > 1.42 ? iron : fired);
  if (fine) for (let x = 0.84; x < w; x += 1.36) box(x, h - 2.62, 0.24, 0.67, 0.63, 0.54, 0x87412e);
  for (let i = 0; i < n; i++) {
    const x = step * (i + 0.5),
      width = step * 0.71;
    const northDoor = facing(f, 23, 1) && w > 39 && i === 2;
    if (northDoor) {
      door(f, p, x, 6.16, 8.42, 0x363e37);
      factorySash(f, p, x, 9.53, width, 5.41, 4, iron, fired, 1.19);
      box(x, 9.17, 0.22, 7.31, 0.42, 0.91, limestone);
      box(x, 9.91, 0.317, 4.46, 1.3, 0.36, iron);
      if (northDoor) p.sign(x, 10.02, 0.52, 2.7, 1.09, "275", null, warm);
    } else if (back) {
      for (let j = 0; j < 2; j++)
        factorySash(f, p, x, 2.64 + 7.28 * j, width * 0.73, 5.36, 3, iron, fired, 0.38);
    } else {
      factorySash(f, p, x, 3.42, width, h - 8.83, 4, 0x41514a, fired, 1.23);
      if (fine) box(x, 3.4, 0.263, 0.21, h - 8.75, 0.25, iron);
    }
    if (i) box(x - step * 0.5, 0.88, 0.1, 0.91, h - 2.89, 0.42, 0x91462e);
  }
  return true;
}

function pumpOffice(f, p) {
  const { w, h, fine, front } = f,
    { box } = p;
  const n = front ? 9 : interval(w, 11.39, 6.4);
  if (!n) return;
  const step = w / n;
  f.tone = 0x883e31;
  for (const [y, t, d, c] of [
    [-0.11, 2.12, 0.48, granite],
    [2, 0.39, 0.82, sand],
    [15.39, 0.33, 0.47, fired],
    [16.3, 0.54, 0.49, oxblood],
    [h - 4.1, 0.48, 0.81, 0x783928],
    [h - 2.59, 0.68, 1.07, fired],
    [h - 1.91, 0.49, 1.33, oxblood],
    [h - 0.77, 0.64, 1.78, 0x6c3d2d],
    [h - 0.13, 0.23, 1.9, granite],
  ])
    metalBand(p, w, y, t, d, c);
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * step;
    const main = front && i === Math.floor(n / 2);
    if (main) {
      const y = ground(f, x);
      const r = step * 0.398;
      arched(p, x, 9.39, 0.92, r, r, y, 0x43342c);
      archTrim(p, x, 9.39, 0.975, r, r, 0.89, 0xad563c);
      roundHead(p, x, 9.39, 1.006, r, r, 0.78, 0xab543e, 0x85372b, 15);
      door(f, p, x, 7.48, 8.39, 0x35443c, 1.11);
      for (let j = 1; j < 8; j++) {
        const a = (j * Math.PI) / 8;
        stroke(p, x, 9.39, x + r * Math.cos(a), 9.39 + r * Math.sin(a), 0.974, 0.12, nickel);
      }
      for (const side of [-1, 1]) {
        box(x + side * (r + 0.42), 0.02, 0.68, 0.878, 9.46, 0.75, 0x874331);
        box(x + side * (r + 0.42), 8.86, 0.85, 1.12, 0.68, 0.71, sand);
      }
      box(x, 15.02, 0.47, 6.49, 1.86, 1.12, sand);
      p.sign(x, 15.18, 1.045, 3.35, 1.41, "265", null, coal);
      tallLights(f, p, x, 18.15, 6.86, 7.94, true);
    } else {
      const width = Math.min(6.25, step * 0.63);
      factorySash(f, p, x, 3.73, width * 1.14, 9.03, 4, 0x314b3e, fired, 0.55);
      factorySash(f, p, x, 18.41, width * 0.89, 9.62, 3, 0x314b3e, 0x9a4835);
    }
    const u = i * step + 0.21;
    box(u, 1.58, 0.15, 0.88, h - 5.46, 0.41, oxblood);
    box(u, h - 4.89, 0.38, 1.42, 3.02, 0.91, 0x7d3a2c);
    if (fine)
      for (let k = 0; k < 8; k++) box((i + (k + 0.5) / 8) * step, h - 3.64, 0.45, 0.78, 1.12, 0.66, 0x984932);
  }
  if (fine) for (let x = 0.36; x < w; x += 1.09) box(x, h - 1.43, 0.75, 0.619, 0.76, 0.67, 0x994532);
}

// Broad gridded steel openings, brick spandrels and exposed concrete
// frames distinguish the two later machine shops from the headhouse.
function factoryFrame(f, p, levels) {
  const { w, h, fine } = f,
    { box } = p;
  const end = facing(f, 99.5) || facing(f, 279.6);
  const gables = facing(f, 189.5) && levels === 5 && w > 165;
  const compact = f.mobile || !fine;
  const n = end && w > 59 ? 3 : interval(w, 17.68, 7.15);
  if (!n) return;
  f.tone = 0x96593e;
  const cap = gables ? 4.65 : 2.17;
  const rise = (h - cap) / levels,
    step = w / n;
  const frame = 0xc6baa6,
    sash = 0x30473f;
  for (let i = 0; i <= n; i++) {
    const a = i ? (i === n ? w - 0.49 : step * i) : 0.49;
    box(a, 0, 0.268, i && i < n ? 1.19 : 1.02, h - cap + 0.94, 0.78, frame);
    if (fine) box(a - 0.44, 0.11, 0.634, 0.19, h - cap, 0.21, sand);
  }
  for (let j = 0; j < levels; j++) {
    const y = j * rise,
      hh = rise - 4.19;
    metalBand(p, w, y - 0.19, 0.86, 0.58, frame);
    metalBand(p, w, y + 2.78, 0.51, 0.67, frame);
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) * step;
      if (!j && levels === 4 && facing(f, 189.5) && w > 225 && i === 2) {
        lobby(f, p, x, step - 1.29, rise - 0.79, "195", sash, 0x7c877b, 4.81);
        continue;
      }
      const panes = compact ? 2 : 3;
      const module = (step - 1.35) / panes;
      for (let k = 0; k < panes; k++) {
        const u = x + (k + 0.5 - panes * 0.5) * module;
        p.glass(u, y + 3.29, 0.189, module - 0.19, hh, 0);
        if (k) box(u - 0.5 * module, y + 3.19, 0.243, 0.26, hh + 0.19, 0.29, sash);
        if (!compact) box(u, y + 3.21, 0.226, 0.11, hh + 0.03, 0.09, sash);
      }
      if (!fine && f.dist > 265) continue;
      for (const dy of compact ? [0.56] : [0.265, 0.51, 0.793])
        box(x, y + 3.32 + dy * hh, 0.256, step - 1.15, 0.175, 0.19, sash);
      if (!compact) box(x, y + 1.84, 0.058, step - 1.95, 0.31, 0.18, oxblood);
    }
  }
  metalBand(p, w, h - cap, 0.98, 0.86, frame);
  metalBand(p, w, h - cap + 0.98, cap - 0.98, 0.48, 0xbda993);
  metalBand(p, w, h - 0.42, 0.47, 1, frame);
  if (gables)
    for (const x of [step * 1.5, w - step * 1.5]) {
      const r = step * 1.35;
      p.form(
        [
          [x - r, h - 3.51],
          [x, h - 0.46],
          [x + r, h - 3.51],
        ],
        0.63,
        warm,
      );
      rail(p, x - r, h - 3.51, x, h - 0.45, 0.7, 0.42, 0.52, limestone);
      rail(p, x, h - 0.45, x + r, h - 3.51, 0.7, 0.42, 0.52, limestone);
      disk(p, x, h - 2.17, 0.69, 0.48, granite, 16);
    }
}

function pump(f, p) {
  const { w, h, base } = f;
  if (base > 0) {
    if (h > 17 && w > 56 && base < 55) factoryFrame(f, p, 2);
    return true;
  }
  if (f.front || Math.abs(h - 35.52) < 0.5) {
    pumpOffice(f, p);
    return true;
  }
  if (h > 55 && w > 18) {
    factoryFrame(f, p, h > 69 ? 5 : 4);
    return true;
  }
  const n = interval(w, 15.32, 6.76),
    levels = Math.round(h / 14.7);
  if (!n || h < 17) return true;
  const cell = w / n,
    dy = (h - 1.03) / levels;
  const compact = f.mobile || w > 215;
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * cell;
    p.box(i * cell + 0.41, 0.54, 0.096, 0.89, h - 1.21, 0.42, 0x794130);
    for (let j = 0; j < levels; j++) {
      const y = j * dy + 3.23;
      if (compact) {
        p.glass(x, y, 0.19, cell * 0.67, dy - 5.54, 0);
        if (f.fine) {
          p.box(x, y, 0.227, 0.21, dy - 5.54, 0.17, 0x37493f);
          p.box(x, y - 0.35, 0.163, cell * 0.72, 0.36, 0.72, sand);
        }
      } else factorySash(f, p, x, y, cell * 0.63, dy - 5.54, 4, 0x35493d, fired, 1.19, 0);
    }
  }
  metalBand(p, w, h - 1.13, 0.72, 0.82, oxblood);
  metalBand(p, w, h - 0.41, 0.41, 1.13, sand);
  return true;
}

// 270 Third. Porcelain-colored rainscreen tiles wrap the upper grid.
// The two shopfront corners have more glazing than the middle.
function terraCotta(f, p) {
  const { w, h, front, base, fine } = f,
    { box } = p;
  if (base) {
    if (w > 18) mechanical(f, p, 0x928d86, 0x6d7676);
    return true;
  }
  if (w < 8) return true;
  const n = interval(w, 14.49, 6.38),
    step = w / n;
  const light = 0xe2e0d4,
    trim = 0xb2b6b4,
    stone = 0x726e67;
  const podium = 14.56,
    cap = 87.83;
  const dy = (Math.min(cap, h - 0.71) - podium) / 7;
  f.kind = "brick";
  f.tone = 0x82452e;
  const edge = front ? 2 : 1;
  let alternate = false;
  for (let i = 0; i < n; i++) {
    const left = i * step,
      x = left + step / 2;
    const full = i < edge || i >= n - edge;
    const panel = front ? i === 2 || i === 9 || i === 10 : i % 5 === 0;
    const whiteGrid = !panel && !full && (i % 7 !== 5 || !front);
    const port = front && i === n - 4;
    if (port) {
      lobby(f, p, x, step - 0.35, podium, "270", coal, iron, 5.2);
    } else {
      curtain(f, p, left + 0.23, step - 0.46, 0.48, podium - 0.94, 1, 4.18, {
        frame: coal,
        kind: 2,
        depth: 0.36,
        sill: 0.89,
      });
      if (i % 3 === 1 || full) {
        door(f, p, x, Math.min(6.25, step - 0.88), 8.71, coal, 0.64);
        box(x, 9.44, 0.533, step - 0.22, 0.17, 0.42, coal);
      }
    }
    box(left + 0.22, 0.11, 0.33, 0.51, podium - 0.09, 1.02, iron);
    if (full || panel) {
      curtain(f, p, left + 0.12, step - 0.24, podium, dy * 7, 7, full ? 4.44 : 6.3, {
        frame: iron,
        sill: full ? 1.41 : 2.69,
        spandrel: full ? 0x526368 : 0x485356,
        thickness: 0.135,
        kind: 0,
        depth: full ? 0.62 : 0.178,
        extra: true,
      });
      box(left + 0.13, podium, 0.43, 0.29, dy * 7, 0.72, light);
    } else {
      if (whiteGrid) box(x, podium, 0.116, step, dy * 7, 0.38, light);
      const panes = front && i % 2 ? 2 : 3;
      for (let j = 0; j < 7; j++) {
        const width = step * (whiteGrid ? 0.76 : 0.69);
        const y = podium + 0.88 + dy * j;
        ribbon(f, p, x, y, width, dy - 2.05, panes, 0, coal, 0.445);
        if (whiteGrid && fine) {
          box(x, y - 0.34, 0.33, width + 0.53, 0.29, 0.49, trim);
          for (const iy of [0, 1, 2]) box(x, y - 1.04 + iy * 3.49, 0.32, step, 0.059, 0.059, trim);
          box(x + (alternate ? 1 : -1) * step * 0.45, y - 0.8, 0.327, 0.059, dy, 0.059, trim);
        }
      }
    }
    if (fine && (i === edge || i === n - edge)) box(left, podium, 0.53, 0.47, dy * 7, 0.96, light);
    alternate = !alternate;
  }
  metalBand(p, w, podium - 0.76, 0.86, 1.01, stone);
  metalBand(p, w, podium + 0.1, 0.31, 1.39, light);
  metalBand(p, w, podium + dy * 7 - 0.29, 0.75, 1.24, light);
  if (h > 92) {
    f.tone = 0x6f4437;
    metalBand(p, w, 89.11, h - 89.11, 0.26, 0x989a94);
    for (let x = 3.9; x < w; x += 7.28) p.box(x, 89.11, 0.26, 0.15, h - 89.11, 0.28, trim);
  }
  return true;
}

// A short glimpse of the red stair in the atrium. A sinusoid in the
// elevation wraps behind the glazing bars. Recessed turns are darker.
function stair(f, p, x, floor) {
  const r = 7.48,
    h = 4.13,
    rim = 0xc14b35;
  for (let k = 0; k < 4; k++) {
    const y = 8.63 + k * floor;
    for (let i = 0; i < 22; i++) {
      const a = (i / 22 - 0.25) * 2 * Math.PI,
        b = ((i + 1) / 22 - 0.25) * 2 * Math.PI;
      const U = x + r * Math.cos(a),
        V = x + r * Math.cos(b);
      const u = y + (floor * i) / 22,
        v = y + (floor * (i + 1)) / 22;
      const z = 0.296 + 0.044 * Math.sin(a),
        Z = 0.296 + 0.044 * Math.sin(b);
      const front = Math.sin(0.5 * (a + b)) > 0;
      // At each reversal the strip has width only in depth.
      const axis = Math.abs(V - U) < Math.abs(Z - z) ? "side" : "wall";
      p.form(
        [
          [U, u, z],
          [V, v, Z],
          [V, v + h, Z],
          [U, u + h, z],
        ],
        0,
        front ? 0x963b2d : 0x692f29,
        axis,
      );
      if (f.fine) {
        p.form(
          [
            [U, u + h, z],
            [V, v + h, Z],
            [V, v + h + 0.14, Z],
            [U, u + h + 0.14, z],
          ],
          0,
          front ? rim : 0x924740,
          axis,
        );
      }
    }
    p.box(x - 1.23, y + floor - 0.1, 0.27, 18.6, 0.832, 0.051, 0x775e4a);
  }
}
function atrium(f, p) {
  const { w, h, front, fine } = f,
    { box } = p;
  const floor = (h - 8.62) / 5,
    x = w / 2;
  const n = 9,
    step = w / n;
  for (let j = 0; j < n; j++) {
    const u = (j + 0.5) * step;
    p.glass(u, 0.28, 0.216, step - 0.13, h - 1.36, 1, 0.627);
    const bottom = j > 2 && j < 7 ? 11.41 : 0.18;
    box(j * step, bottom, 0.653, 0.19, h - 0.18 - bottom, 0.56, 0x515e62);
    if (fine && j > 0) box(j * step, bottom, 0.97, 0.081, h - 0.98 - bottom, 0.11, 0xa3b5b2);
  }
  if (front) {
    stair(f, p, x + 1.34, floor);
    paving(p, x, 21.08, 21.51);
  }
  for (let i = 1; i < 12; i++) metalBand(p, w, (i * (h - 0.6)) / 12, 0.15, 0.69, 0x505958);
  for (const side of [-1, 1]) {
    const u = x + side * (x - 0.56);
    box(u, 0.25, 1.24, 0.79, h - 0.88, 2.74, zinc);
    if (fine)
      for (let l = 0; l < 5; l++) box(u + (l - 2) * 0.141, 0.28, 2.62, 0.066, h - 0.91, 0.14, 0xb08659);
  }
  for (const side of [-1, 1]) {
    door(f, p, x + side * 4.1, 7.98, 9.37, iron, 1.071);
    box(x + side * 12.06, 0.28, 0.62, 0.48, 11.09, 1.51, nickel);
  }
  box(x, 10.41, 0.87, 24.26, 0.66, 0.71, nickel);
  shade(p, x, 11.08, 27.81, 8.38, 0x899593, iron);
  for (let i = 0; i < 11; i++) box(x + (i - 5) * 2.64, 10.83, 4.11, 0.186, 0.32, 8.32, coal);
  metalBand(p, w, h - 0.97, 1.05, 1.72, iron);
  if (fine)
    for (let i = 0; i < 16; i++) box(((i + 0.5) * w) / 16, h - 2.53, 1.94, 0.26, 0.59, 4.53, 0x957049);
}
function terrace(p, x, y, w, h, fine) {
  // Foreshortened soffit and rail carried by a folded slab on the south.
  p.box(x, y, 1.32, w, 0.62, 3.16, 0xd5d0c3);
  p.box(x, y + 0.58, 2.72, w, 0.14, 0.23, iron);
  p.box(x, y + 3.59, 2.72, w, 0.16, 0.244, 0xb3bdc0);
  p.box(x, y + h - 0.44, 1.13, w, 0.47, 2.21, 0x725f4a);
  const n = Math.ceil(w / 5.19);
  for (let i = 0; i <= n; i++) {
    p.box(x + (i / n - 0.5) * w, y + 0.59, 2.72, 0.118, 3, 0.14, iron);
    if (!fine || i === n) continue;
    p.box(x + ((i + 0.5) / n - 0.5) * w, y + 0.81, 2.71, w / n - 0.18, 0.16, 0.046, 0x9badb0);
    p.box(x + ((i + 0.5) / n - 0.5) * w, y + 1.039, 2.71, w / n - 0.18, 0.16, 0.046, 0x9badb0);
  }
}

function garden(f, p) {
  const { w, h, base, fine } = f,
    { box } = p;
  if (base > 0) {
    if (h > 6) mechanical(f, p, 0x727f7e, 0x515b5c);
    return true;
  }
  // Narrow side returns of the atrium are mullions, not entry bays.
  if (h > 86 && w < 8) {
    metalBand(p, w, 0.03, h - 0.08, 0.42, iron);
    return true;
  }
  if (h > 86) {
    atrium(f, p);
    return true;
  }
  if (w < 4) return true;
  const south = facing(f, 189.4) && w > 130;
  const west = south && w > 250;
  const levels = h > 72 ? 5 : 4;
  const dy = (h - 0.78) / levels;
  const pitch = 17.6;
  const n = Math.max(1, Math.round(w / pitch));
  const step = w / n;
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * step;
    const deck = south && (west ? [2, 7, 12, 13] : [1, 2, 6]).includes(i);
    const dark = south && (west ? i > 11 && i < 15 : i < 4);
    const screen = south && (west ? [4, 5, 8, 9, 10, 11] : [0, 3, 4, 8]).includes(i);
    const value = dark ? coal : 0x939f9b;
    const framed = deck || (!south && i % 4 === 0);
    const entry = i % 4 === 2 && step > 11 && w > 60;
    if (entry) {
      lobby(f, p, x, step - 0.83, dy, null, 0x414849, 0x787671, 3.38, 1);
    } else {
      curtain(f, p, x - step / 2 + 0.12, step - 0.24, 0.45, dy - 0.59, 1, 4.1, {
        frame: iron,
        kind: 1,
        sill: 0.42,
      });
    }
    curtain(f, p, x - step / 2 + 0.12, step - 0.24, dy, dy * (levels - 1), levels - 1, 5.4, {
      frame: value,
      spandrel: framed ? 0x5d6e70 : dark ? 0x384748 : 0x6b7976,
      sill: framed ? 1.39 : 3.16,
      depth: deck ? 0.191 : screen ? 0.432 : 0.329,
      kind: dark || screen ? 1 : 5,
      extra: true,
    });
    box(i * step + 0.29, 0.22, 0.638, 0.74, h - 1.08, 1.56, dark ? iron : 0xbeb9ad);
    if (deck) {
      const levels = west ? (i === 2 ? [1, 2] : i === 7 ? [3, 4] : [1, 4]) : i === 6 ? [2, 3] : [1, 3];
      for (const j of levels) terrace(p, x, dy * j, step, dy, fine);
    }
    if (screen) {
      const k = fine ? 12 : 6;
      // Vary the depth and orientation of the gold shading blades.
      for (let j = 0; j < k; j++) {
        const u = x + ((j + 0.5) / k - 0.5) * step * 0.92;
        const start = i % 3 === 0 ? 1 : 2;
        const end = (i % 4 === 0 ? 4 : 5) * dy;
        const turn = 0.36 + 0.42 * Math.sin(0.46 * j);
        box(
          u,
          start * dy,
          1.22,
          fine ? 0.235 : 0.37,
          end - start * dy,
          1.11,
          j % 4 ? 0xac7d46 : 0xc79b5c,
          0,
          turn,
        );
      }
    }
    if (fine) {
      if (!entry) box(x, 1.33, 0.49, step - 0.13, 0.86, 0.78, dark ? iron : 0xbdb3a4);
      if (i % 4 === 2) box(i * step + 0.39, 0, 0.776, 1.26, dy, 1.97, sand);
    }
  }
  for (let i = 1; i <= levels; i++) {
    const y = dy * i;
    metalBand(p, w, y - 0.54, 0.73, 1.36, 0x687170);
    metalBand(p, w, y + 0.19, 0.32, 1.62, 0xb7bbb6);
    if (fine) metalBand(p, w, y + 0.51, 0.069, 1.51, coal);
  }
  return true;
}

// The long north wall of 100 Binney turns through a dozen short facets
// before meeting the brick inset. Use the same sill height on every chord.
function labBack(f, p, top, levels, twins) {
  const { w, h, fine } = f;
  if (h < 10 || w < 4) return;
  f.kind = "brick";
  f.tone = twins ? 0x834f3b : 0x8c4932;
  const podium = f.base ? 0 : Math.min(16.44, h * 0.48);
  const n = interval(w, 9.13, 4);
  if (!n) return;
  if (!f.base) {
    curtain(f, p, 0.23, w - 0.46, 0.34, podium - 0.49, 1, 4.72, { sill: 1.24, kind: 1 });
    for (let i = 1; i < n; i += 2)
      p.box((w * i) / n, -0.11, 0.33, 0.89, podium, 1.04, twins ? 0x713924 : 0x844731);
    if (w > 47) lobby(f, p, w * 0.54, 14.7, podium, null, iron, 0x757d7c, 2.37);
  }
  const step = w / n,
    dy = (top - podium) / levels;
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * step,
      span = Math.min(6.32, step * 0.68);
    const metal = i % 6 === 0 && n > 5;
    if (metal) p.box(x, podium, 0.04, step - 0.53, top - podium, 0.15, 0x727f83);
    for (let j = 0; j < levels; j++) {
      const y = podium + j * dy;
      p.glass(x, y + 1.41, 0.18, span, dy - 2.38, 1);
      if (!fine) continue;
      if (j % 2 === 0) p.box(x, y + 1.06, 0.21, span + 0.46, 0.32, 0.58, sand);
      p.box(x - span * 0.18, y + 1.42, 0.23, 0.153, dy - 2.43, 0.22, iron);
    }
  }
  metalBand(p, w, top - 0.69, 0.72, 1.1, iron);
}
function labLink(f, p) {
  const { w, h } = f;
  const z = 0x56656c;
  curtain(f, p, 0.12, w - 0.24, 0.04, h - 0.41, 7, 5.75, { sill: 0.58, frame: z, depth: 0.33, kind: 5 });
  for (let j = 0; j <= 6; j++) {
    const x = (w * j) / 6;
    const bottom = j && j < 6 ? 13.25 : 0.18;
    p.box(x, bottom, 0.57, 0.32, h - 0.21 - bottom, 0.87, j % 2 ? z : nickel);
    if (f.fine && j % 2) p.box(x, 17.89, 1.04, 0.17, h - 18.29, 1.16, 0x9fb0b7);
  }
  for (const t of [-1, 1]) {
    const x = w / 2 + t * 9.68;
    lobby(f, p, x, 16.21, 15.32, null, 0x43494d, 0x879da6, 0);
    p.column(w / 2 + t * 17.69, -0.23, 5.67, 0.34, 13.44, iron);
  }
  shade(p, w / 2, 12.92, w - 1.44, 7.03, 0x96a1a5, z);
  for (let i = 0; i < 10; i++) p.box(((i + 0.5) * w) / 10, 12.66, 3.34, 0.16, 0.36, 6.73, z);
}

// Blue surround with an address panel on the lower west bays of No. 100.
function bluePortal(f, p, dy) {
  const { w, fine } = f,
    { box } = p;
  const west = w - 2.94,
    east = west - 58.7;
  const blue = 0x2c566d,
    edge = 0x427590;
  const top = 16.44 + dy * 3;
  box(east, 0.03, 1.06, 2.46, top, 2.33, blue);
  box(west, 0.03, 1.06, 2.46, top, 2.33, blue);
  box((east + west) / 2, top - 2.69, 1.06, 58.7, 3.32, 2.33, blue);
  for (const x of [east, west]) box(x + 0.92, 1.18, 2.26, 0.26, top - 0.61, 0.24, edge);
  box((east + west) / 2, top + 0.55, 1.14, 61.44, 0.27, 2.48, edge);
  for (let i = 0; i < 8; i++) {
    const x = east + 5.32 + i * 6.32;
    for (let j = 0; j < 3; j++) {
      const y = 16.44 + j * dy;
      const first = j === 2;
      if ((j * 3 + i) % 6 === 4) continue;
      box(x, y, 0.95, 0.38, dy - (first ? 2.69 : 0.15), 1.44, 0xbe6131);
      if (fine) box(x + 0.14, y, 1.69, 0.19, dy - (first ? 2.69 : 0.15), 0.16, 0xe79646);
    }
  }
  box(west - 6.29, top - 7.69, 0.84, 11.56, 6.84, 1.95, blue);
  p.sign(west - 6.29, top - 7.01, 1.859, 9.83, 4.31, "100", null, white);
  lobby(f, p, east + 23.86, 26.74, 16.44, "100", ink, 0x7d8989, 7.45);
}
function arcLabs(f, p) {
  const { w, h, front, base, fine } = f;
  const twins = f.row === 14296;
  const lower = base > 38 && base < 58;
  if (w < 2.93) return true;
  if (base && !lower) {
    if (h > 5 && w > 18) mechanical(f, p, twins ? 0xa0aaad : 0xb6bec4, twins ? 0x7e898d : 0x919fa8);
    return true;
  }
  if (twins && front) {
    labLink(f, p);
    return true;
  }
  const brickEdge = facing(f, 189, 35) || facing(f, 273, 24) || lower;
  const tall = h > 124,
    top = twins ? Math.min(h, 153.64) : h;
  const back = (twins && brickEdge && !facing(f, 9, 88)) || (!twins && (brickEdge || h < 75));
  const podium = 16.44,
    levels = tall ? 9 : Math.max(1, Math.round((top - podium) / 14.35));
  if (back && h > 17) {
    labBack(f, p, top, levels, twins);
    if (h > top + 1) p.box(w / 2, top, 0.04, w, h - top, 0.23, 0x869299);
    return true;
  }
  if (!tall && h < podium + 7) {
    curtain(f, p, 0.1, w - 0.2, 0, h, 1, 3.7, { kind: 1 });
    return true;
  }
  const compact = !fine && (f.mobile || f.dist > 318);
  const pitch = twins ? 5.39 : 5.74;
  const frame = twins ? 0x67777e : 0x586772;
  const panel = twins ? 0x496777 : 0x506778;
  const dy = (top - podium) / levels;
  curtain(f, p, 0, w, 0.22, podium - 0.43, 1, pitch * 0.87, {
    frame: iron,
    sill: 0.53,
    depth: 0.26,
    kind: twins ? 1 : 2,
    seed: (Math.abs(Math.sin(f.X)) + 1) * 0.4,
  });
  const lip = twins ? 2.26 : 2.03;
  curtain(f, p, 0, w, podium, top - podium, levels, pitch, {
    frame,
    sill: lip,
    depth: 0.221,
    spandrel: panel,
    extra: true,
    thickness: twins ? 0.194 : 0.154,
    fin: twins ? 0.53 : 0.79,
    finColor: twins ? 0x92a3a8 : 0xb3bec3,
    finEvery: twins ? 3 : 2,
  });
  if (!compact) {
    for (let j = 0; j <= levels; j++) {
      const y = podium + j * dy - 0.31;
      metalBand(p, w, y, 0.28, 0.81, twins ? 0x8196a1 : 0x899eac);
      if (fine && !f.mobile && j < levels) metalBand(p, w, y + lip + 0.09, 0.13, 0.84, nickel);
    }
    metalBand(p, w, 11.29, 0.22, 0.48, iron);
  }
  if (twins && h > top + 0.42) {
    p.box(w / 2, top, 0.059, w, h - top, 0.32, 0x92a0a5);
    const n = Math.max(1, Math.round(w / 8.9));
    for (let i = 0; i < n; i++) p.box((i * w) / n + 0.07, top, 0.218, 0.16, h - top, 0.38, nickel);
  }
  if (h > 34) {
    metalBand(p, w, h - 0.59, 0.61, 0.78, nickel);
    if (fine && !f.mobile && !twins) {
      // A thin service railing around the curved glazed roof edge.
      metalBand(p, w, h + 2.87, 0.16, 0.22, iron);
      const n = Math.max(1, Math.round(w / 5.86));
      for (let i = 0; i < n; i++) p.box((i * w) / n + 0.11, h, 0.082, 0.116, 2.96, 0.19, zinc);
    }
  }
  if (front && !twins) bluePortal(f, p, dy);
  if (!twins && facing(f, 15.18, 1) && w > 12 && w < 14 && !base)
    lobby(f, p, w / 2, w - 0.46, podium, null, iron, 0x929897, 3.24);
  if (w > 67) {
    const n = Math.round(w / 22);
    const number = twins && facing(f, 9.5) ? (w > 130 ? "50" : "60") : null;
    const doorAt = number ? (w > 130 ? 45.9 : 40.4) : w * (front ? 0.41 : 0.63);
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) * w) / n;
      if (Math.abs(x - doorAt) < 11.5 || (front && x > w - 61)) continue;
      p.box(x, -0.16, 0.48, 0.71, podium + 0.26, 0.89, zinc);
    }
    lobby(f, p, doorAt, Math.min(21, w * 0.26), podium, number, iron, 0x818989, 4.09);
  }
  return true;
}
