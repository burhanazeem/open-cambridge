// First Street at Rogers and the newer buildings opposite CambridgeSide.
import { disk } from "./district-stonework.mjs";
import {
  site,
  facing,
  interval,
  ground,
  door,
  lobby,
  paving,
  metalBand,
  mechanical,
  ribbon,
  curtain,
  white,
  sand,
  granite,
  coal,
  ink,
  iron,
  nickel,
  zinc,
  brass,
} from "./neighborhood-east-joinery.mjs";

export const first = {
  14504: site("582-2", "Boca Grande, Kiin and The Helmand", "stucco", 0xd18361, 1, 99.4, "shop", {
    frontWidth: 25,
  }),
  14512: site("582-1", "Axiom at Rogers Street", "brick", 0xb86742, 6, 99.7, "residential", {
    frontWidth: 94,
  }),
  17210: site("600-3", "50 Rogers Street", "brick", 0x92908d, 6, 9.3, "residential", {
    upper: true,
    section: true,
  }),
  14605: site("566-1", "121 First Street", "metal", 0x94a7ad, 5, 99.5, "office", {
    upper: true,
    section: true,
  }),
  17776: site("547-6", "Flats on First", "metal", 0xd9dad5, 6, 99.6, "residential", { frontWidth: 123 }),
  17919: site("547-5", "Flats on First at Hurley Street", "brick", 0xad6854, 4, 10.8, "residential", {
    upper: true,
    section: true,
  }),
  14891: site("526-2", "First at Hurley", "metal", 0xccd0d0, 1, 99.6, "shop", { frontWidth: 118.9 }),
};

function restaurants(f, p) {
  const { w, h, fine } = f,
    m = w / 2;
  if (facing(f, 99) && w < 29) {
    f.tone = 0xd1734f;
    const butter = 0xe0b668,
      red = 0xa02e30;
    metalBand(p, w, h - 0.37, 0.37, 0.91, zinc);
    for (const x of [6.42, w - 7.42]) {
      p.box(x, 13.7, 0.064, 7.54, 6.61, 0.15, butter);
      ribbon(f, p, x, 13.95, 7.09, 6.14, 2, 1, butter, 0.208);
      p.box(x, 16.94, 0.292, 7.25, 0.192, 0.22, butter);
    }
    const y = ground(f, 5.7);
    p.box(15.97, y + 2.06, 0.069, 14.9, 6.64, 0.16, butter);
    ribbon(f, p, 15.97, y + 2.21, 14.63, 6.32, 4, 3, butter, 0.192);
    p.box(15.97, y + 5.25, 0.237, 14.8, 0.264, 0.23, butter);
    if (fine) {
      p.sign(21.49, y + 6.43, 0.325, 3.12, 0.78, "BURRITOS", ink, 0xff764b);
      p.sign(21.49, y + 5.77, 0.327, 3.06, 0.62, "TO GO", ink, 0xffbf54);
    }
    door(f, p, 4.3, 5.24, 7.5, butter, 0.48, y);
    p.box(4.27, y + 7.93, 1.71, 7.62, 0.19, 4.28, red, 0, 0);
    // Steep red canvas hood of the small projecting bay.
    p.form(
      [
        [0.45, y + 11.13, 0],
        [8.09, y + 11.13, 0],
        [8.09, y + 8.02, 3.86],
        [0.45, y + 8.02, 3.86],
      ],
      0,
      red,
      "plan",
    );
    for (const u of [0.45, 8.09])
      p.form(
        [
          [u, y + 11.13, 0],
          [u, y + 8.02, 3.86],
          [u, y + 8.02, 0],
        ],
        0,
        0x852524,
        "side",
      );
    p.box(4.27, y + 7.46, 3.79, 7.67, 0.99, 0.167, white);
    p.sign(4.27, y + 7.55, 3.889, 7.25, 0.79, "BOCA GRANDE", null, ink);
    paving(p, w / 2, w - 0.25, 2.1);
  } else if (facing(f, 99)) {
    f.tone = 0xceb996;
    metalBand(p, w, h - 0.42, 0.42, 0.76, iron);
    for (const [a, b, x, name, col] of [
      [0, 0.49 * w, 5.8, "KIIN", 0x224743],
      [0.49 * w, w, 68.75, "THE HELMAND", 0x692c2b],
    ]) {
      const u = (a + b) / 2,
        span = b - a;
      const y = ground(f, x),
        left = a + 1,
        right = b - 1;
      const start = x < u ? x + 3.28 : left,
        end = x < u ? right : x - 3.28;
      const n = interval(end - start, 6.92, 4.35);
      p.box(u, y + 0.68, 0.08, span - 1.17, 10.4, 0.19, col);
      for (let i = 0; i < n; i++) {
        const pitch = (end - start) / n,
          t = start + pitch * (i + 0.5);
        ribbon(f, p, t, y + 2.25, pitch - 0.52, 7.85, 2, 3, col, 0.25);
        p.box(t, y + 8.47, 0.28, pitch, 0.17, 0.29, brass);
      }
      door(f, p, x, 5.5, 8.31, col, 0.58, y);
      p.box(u, y + 10.55, 0.58, span - 1.02, 0.31, 1.39, brass);
      p.box(u, y + 10.79, 0.25, span - 1.23, 2.82, 0.73, col);
      p.sign(u, y + 11.36, 0.641, Math.min(span - 2, name.length * 1.48), 1.71, name, null, 0xf3ddaa);
      if (fine)
        for (let i = -1; i < 2; i++) {
          const t = u + span * i * 0.31;
          p.box(t, y + 13.82, 0.88, 0.083, 0.16, 1.78, iron);
          p.column(t, y + 13.43, 1.67, 0.68, 0.41, coal);
          p.column(t, y + 13.36, 1.67, 0.56, 0.08, 0xffe5a9);
        }
    }
    paving(p, m, w - 0.25, 2.28);
  } else if (facing(f, 9)) {
    f.tone = 0xc6b393;
    metalBand(p, w, h - 0.43, 0.43, 0.76, iron);
    for (let i = 0; i < 4; i++) ribbon(f, p, w - 7.2 - 8.34 * i, 3.3, 6.6, 6.87, 2, 1, 0x692c2b);
  }
}

function axiom(f, p) {
  const { w, h, fine } = f;
  if (w < 8 || h < 30) return;
  const y = 13.04,
    dy = (h - y - 1.47) / 5;
  const n = interval(w, 15.42, 8.62),
    step = w / n;
  metalBand(p, w, -0.71, y + 0.61, 0.195, sand);
  metalBand(p, w, y + 4 * dy, dy + 1.38, 0.28, 0xd8d8d0);
  metalBand(p, w, h - 0.46, 0.46, 0.69, nickel);
  const cream = 0xd5cfc4;
  for (let i = 0; i < n; i++) {
    const x = step * (i + 0.5),
      r = i % 5 === 1;
    if (r) p.box(x, y + dy - 0.1, 0.19, step * 0.86, dy * 2, 0.44, cream);
    for (let j = 0; j < 5; j++) {
      const accent = r && (j === 1 || j === 2);
      const width = step * (j === 4 ? 0.45 : accent ? 0.72 : 0.64);
      const u = y + dy * j + (j === 4 ? 1.37 : 1);
      ribbon(f, p, x, u, width, dy - 2.38, 2, 2, coal, accent ? 0.5 : j === 4 ? 0.34 : 0.23);
      if (fine) {
        p.box(x, u + 1.31, accent ? 0.56 : 0.294, width, 0.19, 0.24, coal);
        p.box(x, u - 0.23, 0.376, width + 0.36, 0.23, 0.56, j === 4 ? white : granite);
      }
    }
  }
  const rogers = facing(f, 190) && w > 25 && w < 28;
  if (f.front || rogers) {
    const u = f.front ? 16.5 : w * 0.65,
      stop = f.front ? 38 : w;
    lobby(f, p, u, 10.5, 10.5, null, iron, nickel, 0);
    for (const [a, b] of [
      [0.62, u - 5.45],
      [u + 5.45, stop - 0.64],
    ]) {
      ribbon(f, p, (a + b) / 2, 1.74, b - a, 8.72, Math.round((b - a) / 4.5), 3, coal, 0.34);
      p.box((a + b) / 2, 8.7, 0.4, b - a, 0.173, 0.23, coal);
    }
    // Addressed along both streets. A small original cone and plain
    // lettering identify the shop without importing any trade dress.
    p.box(stop / 2, 10.62, 0.37, stop - 0.67, 1.95, 0.72, 0x423532);
    p.sign(stop / 2, 10.93, 0.75, 12.8, 1.29, "TOSCANINI'S", null, 0xede1cb);
    if (fine)
      for (const c of [-1, 1]) {
        const t = stop / 2 + 7.58 * c;
        p.form(
          [
            [t - 0.47, 11.79],
            [t + 0.47, 11.79],
            [t, 10.82],
          ],
          0.763,
          0xd99e60,
        );
        disk(p, t, 11.92, 0.785, 0.5, 0xf2a2ab);
      }
    if (f.front) {
      lobby(f, p, w - 8.8, 13.65, 11.8, "153", coal, sand);
      curtain(f, p, 39, w - 56, 0.16, 11.22, 1, 4.57, { kind: 1, depth: 0.31, frame: iron });
    }
    return;
  }
  if (facing(f, 10) && w > 93 && w < 102)
    for (const [u, text] of [
      [12.7, "70"],
      [35.8, "72"],
    ])
      lobby(f, p, u, 13.4, 11.2, text, coal, zinc, 3.1);
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * step;
    if (facing(f, 10) && w > 93 && w < 102 && x < 50) continue;
    ribbon(f, p, x, 2.35, step * 0.63, 7.75, 2, 1, iron, 0.29);
  }
}

// Tie balcony depth and rail detail to the actual window group, independent
// of the wall's total width. Deep decks for First, Juliet guards on Rogers.
function gallery(f, p, x, y, w, d, top) {
  p.box(x, y - 0.24, d * 0.5, w + 0.13, 0.32, d + 0.07, iron);
  p.box(x, y + 0.17, d, w, 0.144, 0.176, top);
  p.box(x, y + 3.22, d, w + 0.11, 0.16, 0.194, top);
  for (const k of [-1, 1]) {
    p.box(x + (k * w) / 2, y + 3.22, d / 2, 0.146, 0.16, d, top);
    p.box(x + (k * w) / 2, y, d, 0.182, 3.29, 0.154, top);
  }
  if (f.fine) {
    const m = interval(w, f.mobile ? 1.45 : 1.08, 0.38);
    for (let k = 1; k < m; k++) p.box(x + w * (k / m - 0.5), y + 0.138, d, 0.08, 3.07, 0.094, top);
    if (d > 1.5 && !f.mobile)
      for (const k of [-1, 1])
        for (let j = 1; j < 5; j++) p.box(x + (k * w) / 2, y + 0.132, (d * j) / 5, 0.087, 3.12, 0.099, top);
  }
}

function housing(f, p, rogers, hurley) {
  const { w, h, fine } = f;
  if (f.base > 16) {
    mechanical(f, p);
    return;
  }
  if (w < 7.5 || h < 32) return;
  const y = hurley ? 1.82 : 12.25,
    floors = hurley ? 4 : h > 70 ? 6 : h > 64 ? 5 : 4,
    dy = (h - y - 0.88) / floors;
  const n = interval(w, rogers ? 13.8 : 17.24, 7.8);
  const step = w / n;
  metalBand(p, w, h - 0.52, 0.51, 0.66, nickel);
  if (!hurley) metalBand(p, w, -0.85, y + 0.85, 0.22, rogers ? 0xb4a590 : iron);
  if (!rogers && fine)
    for (let j = 1; j < floors * 2; j++) metalBand(p, w, y + (j * dy) / 2 - 0.046, 0.091, 0.17, granite);
  const edge = rogers ? nickel : coal;
  for (let i = 0; i < n; i++) {
    const x = step * (i + 0.5);
    const deck = rogers ? i === 0 || i === n - 1 : i % 4 === 1;
    const panel = hurley ? i % 3 === 2 : rogers ? i % 2 === 1 : i % 4 === 0;
    const width = step * (deck ? 0.74 : rogers ? 0.61 : 0.58);
    if (deck || panel)
      p.box(
        x,
        y,
        0.2,
        step * (deck ? 0.94 : 0.83),
        dy * floors,
        0.44,
        deck ? iron : hurley ? nickel : rogers ? 0xc77e6a : 0x97a4a4,
      );
    if (panel && !deck && fine)
      for (let j = 1; j < floors; j++) p.box(x, y + j * dy, 0.41, step * 0.83, 0.13, 0.14, zinc);
    for (let j = 0; j < floors; j++) {
      if (hurley && f.front && j === 0 && (x < 12 || x > 25)) continue;
      const rail = deck || (rogers && i % 5 === 3);
      const level = y + dy * j + (rail ? 0.64 : 1.8);
      const z = deck || panel ? 0.527 : 0.273;
      if (f.fine && !f.mobile) ribbon(f, p, x, level, width, dy - (rail ? 2.03 : 3.54), 2, 2, edge, z);
      else p.glass(x, level, z, width, dy - (rail ? 2.03 : 3.54), 2);
      if (fine && !f.mobile) p.box(x, level + 1.5, z + 0.021, width, 0.16, 0.26, edge);
      if (rail && (!f.mobile || deck) && (!hurley || j > 0) && (fine || (!f.mobile && f.dist < 220)))
        gallery(f, p, x, level - 0.52, width + 0.42, rogers ? 0.97 : 3.87, rogers ? white : coal);
    }
  }
  if (hurley) {
    if (f.front)
      for (const [u, label] of [
        [5.9, "20"],
        [36.5, "22"],
      ])
        lobby(f, p, u, 9.9, 10.72, label, coal, nickel, 2.7);
    return;
  }
  const entrances = [];
  if (f.front) {
    if (rogers) {
      entrances.push([93.2, "50"]);
      paving(p, 93.2, 15.1, 4.6);
    } else {
      entrances.push([69.8, "101"], [96, "99"]);
      paving(p, w / 2, w - 0.3, 3.16);
    }
  } else if (!rogers && facing(f, 100)) {
    if (w > 50 && w < 56) entrances.push([w - 7.7, "105"]);
    if (w > 21 && w < 26) entrances.push([16.1, "111"]);
  }
  for (const [u, label] of entrances) lobby(f, p, u, 13.1, y - 0.42, label, coal, nickel, 4);
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * step;
    if (entrances.some(([v]) => Math.abs(x - v) < step * 0.44 + 6.72)) continue;
    if (rogers && i % 3 === 1) {
      const count = fine ? 14 : 3;
      const wd = step * 0.68;
      p.box(x, 0.57, 0.19, wd, 10.24, 0.23, 0x78543a);
      for (let k = 0; k < count; k++)
        p.box(x + wd * ((k + 0.5) / count - 0.5), 0.71, 0.34, (wd * 0.68) / count, 10, 0.17, 0xac7c50);
    } else ribbon(f, p, x, 1.28, step * 0.83, 9.7, 3, 1, coal, 0.28);
  }
}

function blueCorner(f, p) {
  const { w, h, fine } = f;
  if (f.base > 8 || h > 68) {
    mechanical(f, p);
    return;
  }
  if (w < 8) return;
  const pale = 0xe1e5df,
    sea = 0x98b4ad;
  const start = f.front ? 37 : w < 40 ? w : 0;
  if (start) {
    p.box(start / 2, 0, 0.07, start, h, 0.19, sea);
    curtain(f, p, 0.7, start - 1.4, 14, h - 15.3, 4, 4.95, {
      frame: pale,
      depth: 0.32,
      sill: 3.8,
      spandrel: sea,
      extra: true,
    });
    for (const u of [0.48, start - 0.48]) p.box(u, 0, 0.54, 0.96, h, 1.26, pale);
    if (fine)
      for (let i = 1; i < 4; i++)
        p.box(start / 2, 14 + ((h - 15.3) * i) / 4 + 2.83, 0.46, start, 0.92, 0.21, zinc);
  }
  if (w - start > 4) {
    const width = w - start;
    const n = interval(width, 20, 6),
      step = width / n;
    p.box(start + width / 2, 0, 0.108, width, h, 0.29, 0x5c686e);
    for (let i = 0; i < n; i++) {
      const x = start + (i + 0.5) * step;
      p.box(x - step * 0.48, 13.7, 0.48, step * 0.063, h - 13.7, 0.89, nickel);
      for (let j = 0; j < 4; j++) ribbon(f, p, x, 16.15 + j * 12.26, step * 0.84, 8.31, 3, 5, nickel, 0.336);
    }
  }
  metalBand(p, w, h - 1.32, 1.32, 1.07, pale);
  const entries = f.front
    ? [
        [44.1, "121"],
        [147.8, "115"],
        [187.7, "113"],
      ]
    : facing(f, 190) && w > 65
      ? [[32.2, "55"]]
      : [];
  if (f.front) paving(p, w / 2, w - 0.22, 8.57);
  let left = 0.92;
  for (const [u, label] of [...entries, [w + 7.2, null]]) {
    const right = u - 8.12;
    if (right - left > 1)
      curtain(f, p, left, right - left, 0, 12.72, 1, 5.41, { depth: 0.38, kind: 1, frame: iron });
    if (label) lobby(f, p, u, 15.9, 13.1, label, iron, pale, label === "121" ? 5.78 : 0);
    left = u + 8.12;
  }
}

function shops(f, p) {
  const { w, h } = f;
  if (f.front) {
    let a = 0.5;
    for (const [x, label] of [
      [17, "95"],
      [52, "93"],
      [93, "91"],
      [109.6, "85"],
      [w + 5.3, null],
    ]) {
      const b = x - 5.83;
      if (b - a > 1) curtain(f, p, a, b - a, 0.3, 13.76, 1, 5.43, { kind: 1, frame: coal, extra: true });
      if (label) lobby(f, p, x, 11.56, 13.62, label, coal, iron, 0);
      a = x + 5.83;
    }
    metalBand(p, w, 11.28, 0.21, 0.53, coal);
    metalBand(p, w, h - 2.62, 2.62, 0.51, ink);
    return;
  }
  if (facing(f, 99) && h < 25) return;
  if (facing(f, 190)) curtain(f, p, w - 35.6, 35, 0.3, 13.81, 1, 5.1, { kind: 1, frame: ink, extra: true });
  if (h > 23) {
    if (!facing(f, 279)) ribbon(f, p, w - 16.5, 18.08, 31.32, 6.7, 6, 5, ink);
    metalBand(p, w, 16.23, 1.69, 0.59, white);
    metalBand(p, w, h - 1.75, 1.39, 0.87, coal);
  }
  metalBand(p, w, h - 0.53, 0.53, 1.09, ink);
}

export function drawFirst(f, p) {
  switch (f.row) {
    case 14504:
      restaurants(f, p);
      break;
    case 14512:
      axiom(f, p);
      break;
    case 14605:
      blueCorner(f, p);
      break;
    case 14891:
      shops(f, p);
      break;
    default:
      housing(f, p, f.row === 17210, f.row === 17919);
  }
  return true;
}
