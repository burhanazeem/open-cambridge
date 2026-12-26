import { shopRow } from "./district-shop.mjs";
import { cornice, frontage, sash } from "./district-frontage.mjs";

// The engine house faces the diagonal of the square. Model the grouped
// lights separately from the larger apparatus doors below. The two open
// bays contain illustrative vehicles, confined to the station wall.
import { archTrim, arched, disk, roundHead, stroke } from "./district-stonework.mjs";

const stone = 0xdcc9a4,
  belt = 0xc3ab89,
  rust = 0x964633,
  brick = 0x813723,
  hood = 0x632d21,
  jamb = 0x392927,
  black = 0x1f262b,
  iron = 0x394148,
  red = 0xa12624,
  gold = 0xffd484,
  pale = 0xe1e2d9;

function apparatus(p, x, w, fine, main) {
  const cab = main ? w * 0.78 : w * 0.71;
  p.box(x, 0.99, 0.27, cab, 7.92, 0.15, red);
  p.box(x, 7.7, 0.34, cab, 1.54, 0.15, pale);
  p.box(x, 4.18, 0.42, cab, 0.36, 0.12, pale);
  p.box(x, 4.75, 0.42, cab, 0.12, 0.12, gold);
  p.box(x, 1.65, 0.55, cab * 0.42, 2.33, 0.29, black);
  p.box(x, 0.94, 0.46, cab + 0.22, 0.63, 0.63, 0xa4abae);
  p.box(x, 9.22, 0.39, cab * 0.64, 0.44, 0.24, iron);
  for (const s of [-1, 1]) {
    const X = x + s * cab * 0.34;
    p.box(X, 0.1, 0.24, 1.38, 0.98, 0.38, 0x17171c);
    p.glass(x + s * cab * 0.236, 5.42, 0.52, cab * 0.435, 2.93, 4, 0.55);
    p.box(X, 2.28, 0.52, cab * 0.206, 1.44, 0.33, iron);
    p.box(X, 8.92, 0.55, 1.14, 0.56, 0.26, 0xe13a2c);
    if (!fine) continue;
    for (const j of [-0.35, 0.35]) disk(p, X + j, 2.79, 0.75, 0.26, 0xe1dbbb, 10);
    p.box(X, 3.39, 0.73, 1.28, 0.24, 0.22, 0xe18532);
    p.box(x + s * cab * 0.53, 6.14, 0.59, 0.45, 1.04, 0.28, 0x9aa4a1);
    p.box(x + s * cab * 0.47, 6.54, 0.54, 0.83, 0.14, 0.12, iron);
  }
  if (fine) {
    for (let i = 0; i < 8; i++) p.box(x, 1.67 + i * 0.31, 0.71, cab * 0.425, 0.104, 0.1, 0xabafab);
    for (let i = 0; i < 5; i++) p.box(x + (i - 2) * 0.8, 9.25, 0.58, 0.37, 0.34, 0.17, i % 2 ? red : pale);
  }
}

function entrance(p, x, w, i, fine) {
  const open = i === 3 || i === 4;
  p.box(x, 0.08, 0.105, w, 14.88, 0.2, open ? 0x171717 : hood);
  p.box(x, 14.27, 0.26, w + 0.4, 0.98, 0.52, jamb);
  for (const s of [-1, 1]) {
    p.box(x + s * (w / 2 + 0.23), 0, 0.34, 0.46, 15.83, 0.73, belt);
    p.box(x + s * (w / 2 + 0.76), 0, 0.41, 0.74, 2.43, 0.85, stone);
  }
  p.box(x, 15.29, 0.37, w + 1.22, 0.71, 0.69, stone);
  if (open) {
    apparatus(p, x + (i === 4 ? 0.33 : -0.26), w, fine, i === 3);
    p.box(x, 12.96, 0.39, w, 0.98, 0.23, hood);
    p.box(x, 12.83, 0.51, w, 0.18, 0.27, belt);
  } else {
    for (let col = 0; col < 4; col++) {
      const X = x + w * ((col + 0.5) / 4 - 0.5),
        width = w / 4 - 0.48;
      p.glass(X, 7.5, 0.265, width, 4.79, 4);
      p.box(X, 9.79, 0.34, width, 0.19, 0.17, hood);
      if (!fine) continue;
      for (const bottom of [0.62, 4.04]) {
        p.box(X, bottom, 0.245, width, 2.81, 0.11, 0x472822);
        p.box(X, bottom + 0.18, 0.31, width - 0.31, 2.45, 0.13, 0x844733);
      }
      p.box(X, 7.29, 0.33, 0.15, 5.11, 0.16, hood);
      p.box(X, 12.75, 0.28, width, 0.84, 0.16, 0x88452f);
    }
  }
  const label = ["", "", "", "ENGINE 5", "SQUAD 3", "DIVISION 1"][i];
  if (label) {
    p.box(x, 14.03, 0.53, w * 0.84, 1.26, 0.3, 0x7f2822);
    p.sign(x, 14.02, 0.71, w * 0.71, 1.27, label, null, gold);
  }
}

function triplet(p, x, w, fine) {
  const y = 28.39,
    r = w * 0.413;
  arched(p, x, y, 0.13, r, r * 0.9, 20, brick);
  roundHead(p, x, y, 0.18, r, r * 0.9, 0.93, stone, rust, 17);
  archTrim(p, x, y, 0.22, r + 0.96, r * 0.9 + 0.96, 0.2, belt);
  p.box(x, 19.37, 0.35, r * 2 + 1.84, 0.82, 1.11, stone);
  for (const s of [-1, 0, 1]) {
    const X = x + s * r * 0.63,
      width = r * 0.49,
      h = s ? 8.09 : 10.18;
    arched(p, X, 20.18 + h, 0.26, width * 0.52, 1.95, 20.18, black);
    archTrim(p, X, 20.18 + h, 0.35, width * 0.52, 1.95, 0.33, belt);
    p.glass(X, 20.2, 0.32, width, h, 1);
    p.box(X, 20.2 + h * 0.53, 0.43, width, 0.22, 0.2, iron);
    p.box(X, 20.2 + h, 0.43, width + 0.52, 0.21, 0.28, stone);
    if (fine) {
      p.box(X, 20.16, 0.415, 0.13, h + 1.86, 0.2, iron);
      for (const side of [-1, 1]) {
        p.column(X + side * (width * 0.52 + 0.16), 20.15, 0.38, 0.35, h, belt);
        p.box(X, 20.16 + h * (side < 0 ? 0.26 : 0.775), 0.4, width, 0.07, 0.15, iron);
        stroke(p, X, 20.2 + h, X + side * width * 0.33, 21.66 + h, 0.44, 0.11, iron);
      }
    }
  }
}

export function station(f, p) {
  const { w, h, fine } = f;
  if (f.front) {
    const door = (w - 2.72) / 6;
    for (let i = 0; i < 6; i++) entrance(p, 1.36 + door * (i + 0.5), door - 2.85, i, fine);
    for (let i = 0; i < 5; i++) triplet(p, 1.28 + ((w - 2.56) * (i + 0.5)) / 5, (w - 2.56) / 5, fine);
    for (const [y, thick, depth, color] of [
      [16.23, 0.39, 0.84, belt],
      [17.06, 0.24, 0.58, stone],
      [18.95, 0.51, 1.02, belt],
      [36.38, 0.28, 0.7, belt],
      [37.96, 0.5, 0.82, belt],
      [38.48, 0.53, 1.09, stone],
      [39.81, 0.59, 0.92, belt],
    ])
      p.box(w * 0.5, y, depth * 0.38, w, thick, depth, color);
    if (fine) {
      for (let i = 0; i < 43; i++) {
        const x = (w * (i + 0.5)) / 43;
        archTrim(p, x, 36.9, 0.44, 0.78, 0.61, 0.19, brownstone(i));
        p.box(x - 0.87, 36.69, 0.43, 0.37, 0.94, 0.52, brownstone(i));
      }
      for (let i = 0; i <= 6; i++) {
        const x = 1.36 + i * door;
        p.box(x, 8.4, 0.34, 0.74, 0.86, 0.66, black);
        p.box(x, 8.59, 0.65, 0.51, 0.54, 0.19, pale);
      }
    }
    return true;
  }
  if (h > 54 || f.base > 35) {
    for (const y of [43.2, 45.11, 57.95, 59.55]) p.box(w * 0.5, y - f.base, 0.26, w, 0.47, 0.61, stone);
    const count = w > 7 ? 2 : 1;
    for (let j = 0; j < count; j++) {
      const x = (w * (j + 0.5)) / count;
      const r = Math.min((w / count) * 0.34, 1.35);
      arched(p, x, 54.7 - f.base, 0.23, r, 1.8, 47.3 - f.base, black);
      archTrim(p, x, 54.7 - f.base, 0.27, r, 1.8, 0.38, stone);
      if (fine)
        for (let i = 0; i < 10; i++) p.box(x, 47.52 - f.base + i * 0.73, 0.31, r * 1.89, 0.19, 0.18, iron);
    }
    return true;
  }
  if (w < 11 || h < 17) return true;
  const n = Math.floor(w / 9);
  for (let i = 0; i < n; i++) {
    const x = (w * (i + 0.5)) / n;
    p.glass(x, 5.41, 0.18, 4.13, 7.64, 1);
    p.box(x, 4.98, 0.29, 5.1, 0.5, 0.61, stone);
    if (h > 31) {
      arched(p, x, 28.3, 0.15, 2.1, 2, 20.21, iron);
      archTrim(p, x, 28.3, 0.22, 2.1, 2, 0.47, stone);
      p.glass(x, 20.21, 0.21, 4.11, 8.09, 1);
      p.box(x, 19.88, 0.26, 4.82, 0.54, 0.67, belt);
      p.box(x, 24.56, 0.31, 4.32, 0.21, 0.29, iron);
    }
  }
  p.box(w * 0.5, h - 1.4, 0.31, w, 0.58, 0.74, belt);
  return true;
}

const brownstone = (i) => (i % 2 ? 0xad7253 : 0xbd815c);

export function coffeeBlock(f, p) {
  const { w, h, fine } = f;
  if (!f.front) {
    if (f.bearing > 268 && f.bearing < 286 && w > 30 && h > 20) {
      shopRow(f, p, 12.24, [[1, "1369", 0x403530, 0x782e29]]);
      for (let i = 0; i < 3; i++) sash(f, p, (w * (i + 0.5)) / 3, 14.39, 4.17, 5.94, stone, stone, 0);
      cornice(f, p, 0x54423b);
      return true;
    }
    return false;
  }
  const shops = [
    [29, "1369 COFFEE HOUSE", 0x49372f, 0x772e28],
    [21, "", 0x3e5054],
    [32, "THE DRUID", 0x253c33, 0x254d39, 0xefcc7b],
    [26, "lilypad", 0x3b3840],
  ];
  shopRow(f, p, 12.24, shops);
  cornice(f, p, 0x493e35, 1.17);
  p.box(w * 0.5, 12.21, 0.35, w, 0.26, 0.94, stone);
  let x = 0.16;
  for (const [i, [size]] of shops.entries()) {
    const width = (size / 108) * (w - 0.32),
      n = i === 1 ? 2 : 3;
    for (let j = 0; j < n; j++) {
      const l = x + ((j + 0.5) / n) * width;
      sash(f, p, l, 14.39, 4.03, 5.94, i === 2 ? 0x254139 : stone, stone, 0);
      if (fine) {
        p.box(l, 14.39, 0.31, 0.112, 5.94, 0.11, belt);
        p.box(l, 20.82, 0.27, 5.72, 0.21, 0.63, 0x73583b);
      }
    }
    p.box(x + 0.29, 12.47, 0.24, 0.59, h - 13.44, 0.52, 0xe0d3b5);
    x += width;
  }
  if (!fine) return true;
  // Small neon-style coffee cup, placed in the display rather than
  // replacing the glass. Its contour and lettering are original.
  p.sign(5.7, 5.4, 0.42, 5.12, 1.4, "1369", null, 0xff6245);
  const X = w * 0.218;
  const orange = 0xf86a3b;
  for (const s of [-1, 1]) {
    stroke(p, X + s * 0.93, 4.2, X + s * 1.23, 5.77, 0.5, 0.12, orange);
    for (let j = 0; j < 6; j++) {
      const a = (k) => X + s * 0.38 + 0.15 * Math.sin(k);
      stroke(p, a(j), 6.01 + j * 0.23, a(j + 1), 6.24 + j * 0.23, 0.54, 0.102, orange);
    }
  }
  stroke(p, X - 1.23, 5.77, X + 1.23, 5.77, 0.5, 0.12, orange);
  stroke(p, X - 1.32, 4.14, X + 1.32, 4.14, 0.5, 0.13, orange);
  return true;
}

export function eastShops(f, p, study) {
  const x = f.X + (f.w * f.u) / 2;
  if (f.bearing < 184 || f.bearing > 198 || f.h < 27 || f.w < 10) return false;
  const choices = [
    [3610, "BOM", 0x3f423a],
    [3695, "CHRISTINA’S", 0x375662, 0xaa4337],
    [3720, "QUICK FOOD MART", 0x444445],
    [3737, "ALL STAR", 0x503f35],
  ];
  const choice = choices.find(([tx]) => Math.abs(x - tx) < 3);
  return frontage({ ...f, front: true }, p, {
    ...study,
    shops: [choice ? [1, ...choice.slice(1)] : [1, "", 0x394342]],
  });
}

export function bankCorner(f, p, study) {
  if (f.w < 22 || f.h < 26) return false;
  if (Math.abs(f.bearing - 10) > 5 && Math.abs(f.bearing - 228) > 5) return false;
  const shop =
    f.w > 70
      ? [
          [1, "", 0x383937, 0x294239],
          [1, "", 0x373b3e],
        ]
      : [[1, "", 0x334541]];
  frontage({ ...f, front: true }, p, { ...study, floors: f.h > 34 ? 3 : 2, shops: shop });
  if (f.fine)
    for (const x of [0.46, f.w - 0.46]) {
      for (let i = 0; i < Math.floor((f.h - 14.5) / 1.79); i++)
        p.box(x, 13.25 + 1.79 * i, 0.245, i % 2 ? 0.87 : 1.31, 1.38, 0.48, 0xbf946d);
    }
  return true;
}
