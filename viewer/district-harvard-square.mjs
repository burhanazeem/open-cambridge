// Church and Brattle streets. Heights below are illustration estimates on
// unmatched solids. The guards and the unaltered parcel layer live in Walk.
// Dated evidence and the ambiguity of individual shop bays are discussed in
// walk/DISTRICT-HARVARD.md.
import {
  white,
  limestone,
  granite,
  iron,
  bronze,
  green,
  pair,
  centres,
  rail,
  ledge,
  arch,
  sash,
  doorway,
  steps,
  pediment,
} from "./district-harvard-stone.mjs";

function block(id, name, tone, floors, bearing, sourceHeight, height, options = {}) {
  return {
    id,
    name,
    tone,
    floors,
    bearing,
    kind: "brick",
    use: "shop",
    blank: true,
    ...(height ? { height, sourceHeight } : {}),
    ...options,
  };
}
export const squareStudies = {
  16993: block("345-4", "Harvard Square Theatre", 0x91483b, 2, 1, 101.7, 45, { use: "civic" }),
  17098: block("345-1", "32 Church Street", 0x8a4636, 2, 31, 89.7, 28, { frontX: -2215, frontY: -1345 }),
  16986: block("345-6", "54–66 Church Street", 0x874434, 3, 330, 89.7, 32),
  16998: block("319-25", "53 Church Street", 0xc7b993, 2, 150.9, 88.3, 25, {
    kind: "wood",
    use: "academic",
    frontX: -2408,
    frontY: -1357,
  }),
  7694: block("319-26", "61 Church Street", 0x91513d, 3, 151, 88.3, 39),
  16755: block("319-27", "47–49 Brattle Street", 0xd7cfbc, 1, 194, 88.3, 17, { kind: "stucco" }),
  16987: block("345-9", "39–41 Brattle Street", 0xaa8a71, 1, 240, 89.7, 17, { kind: "stone" }),
  16988: block("345-14", "33–37 Brattle Street", 0xc9bca9, 1, 213, 89.7, 18, { kind: "stone" }),
  16989: block("345-15", "31 Brattle Street", 0xbeb3a6, 1, 195, 89.7, 20, { kind: "stone" }),
  16997: block("319-21", "51 Brattle Street", 0x99503c, 6, 232, undefined, undefined, { use: "academic" }),
};

const brass = 0xc39855,
  black = 0x212328;
const near = (deg, az, tol = 4) => Math.abs(deg - az) < tol;

function canopy(p, f, x, y, w, cloth, drop = 1.07, out = 2.58) {
  const angle = Math.atan2(drop, out);
  // Turn a raking rail through 90° for a sloping canvas surface.
  p.box(x, y + drop * 0.5 - 0.055, out * 0.5, Math.hypot(drop, out), 0.11, w, cloth, angle, Math.PI / 2);
  p.box(x, y - 0.48, out, w, 0.54, 0.17, cloth);
  if (f.fine) for (const k of pair) p.box(x + k * (w / 2 - 0.19), y - 0.07, out * 0.5, 0.13, 0.13, out, iron);
}

// Match mullions across panes. Shared room seed keeps the interior coherent
// even where a door drops to pavement or the wall follows a kink.
function display(p, f, x, width, seed, frame, door = false, bottom = 1.42, top = 10.78) {
  const n = Math.max(1, Math.round(width / 5.4));
  const w = width / n;
  const entry = door ? Math.floor((n - 1) / 2) : -1;
  p.box(x, 0.21, 0.086, width, top - 0.16, 0.125, frame);
  for (const [i, a] of centres(n, x, w).entries()) {
    const start = i === entry ? 0.58 : bottom;
    p.glass(a, start, 0.164, w - 0.31, top - start - 0.27, i === entry ? 3 : 2, seed);
    if (!f.fine) continue;
    if (i === entry) {
      for (const k of pair) p.box(a + k * (w * 0.5 - 0.165), 0.47, 0.241, 0.216, top - 0.53, 0.219, frame);
      p.box(a, 0.18, 0.294, w, 0.25, 0.54, granite);
      p.box(a + w * 0.5 - 0.59, 2.5, 0.338, 0.123, 2.09, 0.115, brass);
      for (const b of [2.85, 4.28]) p.box(a + w * 0.5 - 0.59, b, 0.249, 0.1, 0.103, 0.225, brass);
    } else {
      p.box(a, bottom - 0.157, 0.226, w, 0.189, 0.284, frame);
      if (bottom > 1) p.box(a, 0.444, 0.167, w - 0.64, bottom - 0.81, 0.07, 0x3d4144);
    }
    p.box(a, top - 2.31, 0.212, w, 0.144, 0.19, frame);
    p.box(a, top - 2.2, 0.218, 0.113, 1.91, 0.14, frame);
  }
  p.box(x, top - 0.2, 0.208, width, 0.25, 0.49, frame);
}

function blade(p, f, x, y, w, h, name, bg, fg) {
  if (!f.fine) return;
  for (const end of [0.12, 0.88]) p.box(x, y + h * end, 0.5, 0.17, 0.169, 1.12, iron);
  const z = w / 2 + 0.85;
  p.box(x, y, z, 0.26, h, w, bg);
  for (const k of pair)
    p.sign(x + 0.141 * k, y + 0.04, z, w - 0.08, h - 0.08, name, bg, fg, (k * Math.PI) / 2);
}

function cornice(p, f, cap = limestone) {
  const { w, h } = f;
  ledge(p, w / 2, h - 0.78, w, 0.81, cap, 0.78);
  if (f.fine && w > 7) {
    p.box(w / 2, h - 1.31, 0.189, w, 0.223, 0.51, cap);
    if (h > 25)
      for (const a of centres(Math.floor(w / 2.7), w / 2, 2.7))
        p.box(a, h - 1.22, 0.357, 0.38, 0.47, 0.336, cap);
  }
}

// 10 Church Street. The rose-toned arch is painted trompe l'oeil. Use thin
// mouldings and an opaque radial fan. The hinged marquee projects as two
// angled panels. No source murals, posters or performance titles are copied.
function theatre(f, p) {
  const { w, h, fine } = f;
  if (!f.front) return;
  const x = w * 0.223,
    stone = 0xc78d77,
    edge = 0xe3b29a,
    blue = 0x4a939c;
  cornice(p, f, 0x764434);
  p.box(w / 2, 0.47, 0.15, w, 0.81, 0.45, granite);
  for (const a of [1.06, x - 17.95, x + 17.95, 64, 81, 98, 115, w - 1])
    p.box(a, 0.76, 0.165, 1.72, h - 1.27, 0.46, 0x824538);
  p.box(x, 0.15, 0.114, 31.32, 40.75, 0.206, stone);
  p.box(x, 24.69, 0.228, 27.57, 15.92, 0.12, edge);
  arch(p, x, 24.7, 11.46, 11.39, 0.58, stone, 0x8fa6a1, false, fine ? 13 : 6, 0.453);
  arch(p, x, 24.7, 12.67, 12.64, 0.38, stone, null, false, 10, 0.464);
  if (fine) {
    for (let i = 1; i < 20; i++) {
      const a = (i * Math.PI) / 20;
      rail(p, x, 24.7, x + 11.39 * Math.cos(a), 24.7 + 11.39 * Math.sin(a), 0.48, 0.091, 0.065, 0x576b67);
    }
    for (const r of [3.5, 7.43, 9.16]) arch(p, x, 24.7, r, r, 0.124, 0x586963, null, false, 10, 0.481);
    for (const side of pair) p.box(x + side * 10.8, 35.91, 0.357, 1.75, 1.75, 0.24, stone, Math.PI / 4);
  }
  p.box(x + 4.31, 0.273, 0.21, 42.36, 12.26, 0.29, edge);
  ledge(p, x + 4.31, 12.21, 42.58, 0.51, limestone);
  p.sign(x, 10.11, 0.462, 29.11, 2.09, "HARVARD   SQUARE   THEATRE", null, 0x724239);
  for (const [i, a] of centres(4, x + 4.31, 10.34).entries()) {
    p.box(a, 0.75, 0.45, 9.46, 8.55, 0.37, 0x282a32);
    p.box(a, 9.15, 0.61, 9.94, 0.913, 0.82, blue);
    if (fine) {
      for (const b of centres(8, a, 1.16)) p.box(b, 9.36, 1.049, 0.44, 0.44, 0.084, 0x98babb, Math.PI * 0.25);
      for (let j = 0; j < 20; j++) p.box(a, 0.99 + 0.41 * j, 0.667, 9.26, 0.095, 0.113, 0x373d43);
      if (i === 1 || i === 3) {
        p.box(a, 1.52, 0.751, 8.19, 6.92, 0.173, 0x53453f);
        for (const [j, u] of centres(3, a, 2.56).entries()) {
          p.box(u, 2.15, 0.89, 2.43, 4.95, 0.19, [0xa5503d, 0x496578, 0xc5a670][(i + j) % 3]);
          p.box(u, 5.96, 1.011, 1.87, 0.24, 0.114, white);
          p.box(u, 2.36, 1.011, 1.95, 1.46 + 0.45 * j, 0.116, 0x464348, 0.11 * (j - 1));
        }
      }
    }
  }
  for (const k of pair) {
    const dx = 7.59,
      depth = 3.84,
      turn = k * Math.atan2(depth, dx * 2),
      len = Math.hypot(dx * 2, depth);
    const at = x + k * dx;
    p.box(at, 13.19, 2.56, len, 10.18, 0.96, black, 0, turn);
    p.box(at + k * 0.138, 14.24, 3.08, len - 0.92, 6.55, 0.218, 0xe3ca8e, 0, turn);
    for (let j = 0; j < 5; j++)
      p.box(at + k * 0.157, 14.22 + j * 1.61, 3.22, len - 0.96, 0.131, 0.231, white, 0, turn);
    p.box(at, 13.08, 1.17, dx * 2, 0.27, 2.41, black);
  }
  p.box(x, 13.09, 4.54, 0.47, 10.37, 1.02, black);
  if (fine) {
    // Unlabelled wall panel where the historic mural occupied a bay.
    p.box(89.55, 5.5, 0.171, 14.91, 11.07, 0.286, 0x674633);
    p.box(89.55, 5.98, 0.342, 13.96, 10.16, 0.16, 0x6b7c83);
    for (const [a, y, c] of [
      [85.1, 10.56, 0xc79b56],
      [88.27, 10.03, 0x935734],
      [91.2, 11.32, 0xb69a64],
      [93.6, 10.42, 0x384f67],
    ])
      p.box(a, y - 2.1, 0.486, 2.44, 4.52, 0.179, c, 0.4);
  }
}

function burro(f, p) {
  const { w, bearing } = f,
    x = w / 2,
    pink = 0x9e204c;
  if (bearing > 90 && bearing < 300) return;
  cornice(p, f, black);
  if (w < 3.1) return;
  const main = f.front;
  p.box(x, 0.13, 0.058, w, 12.65, 0.09, black);
  if (main) {
    display(p, f, x, w - 1.43, 0.621, 0x48232a, true, 0.62, 9.11);
    for (const k of pair) p.box(x + k * (x - 0.46), 0.32, 0.28, 0.74, 9.23, 0.665, pink);
    p.box(x, 9.34, 0.26, w, 1.47, 0.83, pink);
    p.box(x, 10.71, 0.38, w + 0.49, 2.38, 1.03, black);
    p.sign(x, 10.94, 0.921, w + 0.32, 2.08, "PAINTED BURRO", null, white);
    sash(p, f, x, 16.06, w * 0.785, 7.53, 0x4d3934, 1);
    for (let i = 0; i < 13; i++) p.box(x + (i - 6) * 0.51, 13.08, 0.85, 0.068, 2.12, 0.086, iron);
    p.box(x, 15.21, 0.85, w, 0.144, 0.15, iron);
    return;
  }
  display(p, f, x, w - 0.42, 0.621, black, false, 1.86, 10.32);
  for (const y of [0.32, 9.86]) p.box(x, y, 0.19, w - 0.18, 1.28, 0.512, pink);
  if (w < 6) return;
  for (const a of centres(Math.round(w / 8.67), x, w / Math.round(w / 8.67))) {
    sash(p, f, a, 16.15, 5.13, 6.28, 0xcbb6a0, 1);
    p.box(a, 22.67, 0.214, 5.67, 0.43, 0.46, limestone);
  }
}

function upperShop(f, p) {
  const { row, w, h, bearing } = f,
    x = w / 2;
  if (w < 7) return;
  const market = row === 16986;
  if (market ? !(near(bearing, 330) || near(bearing, 283) || near(bearing, 237)) : !near(bearing, 151))
    return;
  cornice(p, f, iron);
  const n = Math.max(1, Math.round(w / (market ? 10.62 : 9)));
  const levels = 2;
  const top = market ? 12.45 : 13.8;
  const band = (h - top - 1.11) / levels;
  ledge(p, x, top - 0.66, w, 0.68, limestone);
  for (const a of centres(n, x, w / n)) {
    for (let i = 0; i < levels; i++) {
      const y = top + band * (i + 0.16);
      sash(p, f, a, y, Math.min((w / n) * 0.65, market ? 5.9 : 4.19), band * 0.66, bronze, 1);
      if (f.fine) p.box(a, y + band * 0.66 + 0.27, 0.23, 5.21, 0.36, 0.51, limestone);
    }
    if (market) p.box(a + w / n / 2 - 0.46, top, 0.18, 0.911, h - top - 0.91, 0.59, 0x78392b);
  }
  if (market && f.front) {
    const lead = w * 0.42;
    display(p, f, lead / 2, lead - 1.21, 0.526, black, true);
    p.sign(lead / 2, 10.22, 0.369, 18.91, 1.99, "WHOLESOME fresh", 0x512937, white);
    for (const k of pair)
      display(p, f, lead + (w - lead) * (0.5 + k * 0.25), (w - lead) / 2 - 0.91, 0.891, black, true);
  } else if (market && w > 27 && near(bearing, 330)) {
    display(p, f, x, w - 0.76, 0.209, green, true);
    p.sign(x, 10.33, 0.36, 18.2, 1.79, "BONDE", 0x33473b, white);
  } else if (row === 7694 && f.front) {
    display(p, f, x - 4.6, w - 10.39, 0.025, 0x39463d, true);
    const door = w - 4.79;
    display(p, f, door, 8.87, 0.699, 0x57362b, true, 1.54, 10.71);
    p.sign(door, 11.07, 0.262, 8.66, 1.89, "DUNKIN’", 0xfff3df, 0xc44519);
  } else display(p, f, x, w - 1.18, 0.256, bronze, true);
}

function hancock(f, p) {
  const { w } = f,
    x = w / 2;
  if (w < 5.5) return;
  ledge(p, x, 0, w, 2.02, granite);
  ledge(p, x, 23.88, w, 1.16, white);
  for (const a of centres(Math.max(1, Math.round(w / 9)), x, w / Math.max(1, Math.round(w / 9)))) {
    sash(p, f, a, 14.73, 3.18, 5.78, iron);
    if (!f.front) sash(p, f, a, 4.25, 3.18, 5.78, iron);
  }
  if (f.front) {
    doorway(p, f, x, 2.25, 4.37, 7.39, green);
    steps(p, f, x, 2.25, 7.98);
    for (const k of pair) p.box(x + k * 3.28, 2.17, 0.27, 0.83, 8.62, 0.62, white);
    p.box(x, 10.29, 0.91, 8.16, 0.41, 2.29, 0x547668);
  }
}

function brattle(f, p) {
  const { w, h, row, bearing } = f,
    x = w / 2;
  const bank = row === 16755;
  if (w < 8 || bearing < (bank ? 146 : 190) || bearing > 244) return;
  cornice(p, f, bank ? 0xf1e7ce : limestone);
  const wrap = bank && near(bearing, 236) && w > 44;
  const divider = row === 16987 || wrap ? 2 : 1;
  const pitch = w / divider;
  for (const [k, a] of centres(divider, x, pitch).entries()) {
    const aisle = row === 16988;
    const ink = aisle ? 0x393834 : 0x202425;
    display(
      p,
      f,
      a,
      pitch - 0.96,
      bank ? 0.891 : aisle ? 0.55 : 0.13,
      ink,
      f.front || !bank || wrap,
      1.27,
      bank ? 12.41 : h - 4.13,
    );
    p.box(a - pitch / 2 + 0.34, 0.24, 0.181, 0.645, h - 1.01, 0.55, limestone);
    p.box(a + pitch / 2 - 0.34, 0.24, 0.181, 0.645, h - 1.01, 0.55, limestone);
    if (bank) {
      canopy(p, f, a, 9.87, pitch - 0.78, wrap && !k ? black : 0x16625a, 0.8);
    } else {
      const shade = aisle ? 0x83312b : 0x3e3b34;
      p.box(a, 10.72, 0.34, pitch - 0.78, 1.64, 0.94, shade);
      if (row === 16989 && f.front) p.sign(a, 10.59, 0.861, 13.94, 2.09, "MINISO", 0xa92e32, white);
      if (aisle && f.front) p.sign(a, 10.54, 0.862, 16.55, 2.16, "WAKU WAKU", 0x292727, white);
      if (f.fine)
        for (const b of centres(3, a, pitch / 3.63)) {
          p.box(b, h - 3.27, 0.54, 0.16, 0.184, 1.21, iron);
          p.box(b, h - 3.67, 1.19, 0.58, 0.34, 0.57, iron);
        }
    }
  }
  if (row === 16988 && f.front) blade(p, f, w - 1.64, 8.85, 3.51, 1.62, "33", black, white);
}

function brattleTower(f, p) {
  const { w, h } = f,
    x = w / 2;
  if (w < 8) return;
  const n = Math.max(1, Math.round(w / 15.26));
  ledge(p, x, 1.61, w, 1.27, limestone);
  ledge(p, x, h - 2.11, w, 1.96, limestone);
  for (const a of centres(n, x, w / n)) {
    const pitch = Math.min(4.42, (w / n) * 0.368);
    for (let j = 0; j < 6; j++) {
      const y = 4.27 + 11.38 * j;
      if (j === 0 && f.front) {
        steps(p, f, a, 1.98, 8.64);
        doorway(p, f, a, 2.02, 6.09, 8.79, green, limestone, 2);
        pediment(p, f, a, 11.73, 9.39, 1.82, 1.82, limestone, granite);
        continue;
      }
      for (const b of centres(2, a, pitch)) sash(p, f, b, y, Math.min(3.6, pitch - 0.65), 6.12, limestone);
      if (f.fine) p.box(a, y + 6.57, 0.211, pitch * 2, 0.51, 0.51, limestone);
    }
  }
  for (const k of pair) {
    const a = x + k * (x - 0.55);
    p.box(a, 0.3, 0.132, 0.73, h - 0.72, 0.366, limestone);
    if (f.fine)
      for (let j = 0; j < 24; j++) p.box(a - k * 0.355, j * 3.02, 0.188, 1.52, 1.32, 0.44, limestone);
  }
}

export function drawSquare(f, p) {
  switch (f.row) {
    case 16993:
      theatre(f, p);
      break;
    case 17098:
      burro(f, p);
      break;
    case 16986:
    case 7694:
      upperShop(f, p);
      break;
    case 16998:
      hancock(f, p);
      break;
    case 16755:
    case 16987:
    case 16988:
    case 16989:
      brattle(f, p);
      break;
    case 16997:
      brattleTower(f, p);
      break;
    default:
      return false;
  }
  return true;
}
