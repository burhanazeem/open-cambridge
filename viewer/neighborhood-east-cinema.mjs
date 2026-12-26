// The One Kendall cinema, its linked public approach and parking between
// Binney and the square. Also use the garage kit for the two separate
// structures occupying the northwest corner of Technology Square.
import {
  coal,
  iron,
  ink,
  zinc,
  nickel,
  sand,
  granite,
  white,
  site,
  door,
  facing,
  ground,
  metalBand,
  paving,
  ribbon,
  shade,
  curtain,
  mechanical,
} from "./neighborhood-east-joinery.mjs";

const deck = { upper: true, section: true, inset: 60, roof: 0x8c8780 };
export const cinema = {
  17039: site("417-28", "Landmark Kendall Square Cinema", "concrete", 0xa69b8a, 1, 191, "shop", {
    frontWidth: 38.25,
    roof: 0x676765,
  }),
  14967: site("417-29", "One Kendall Square garage", "concrete", 0xb2ae9f, 6, 190.8, "office", {
    ...deck,
    frontWidth: 29.8,
  }),
  14328: site("606-2", "800 Technology Square · garage", "concrete", 0xa59b8c, 7, 95.55, "office", {
    ...deck,
    frontWidth: 85.23,
    frontX: 5577,
    frontY: -4827,
  }),
  16870: site("606-1", "595 Technology Square · garage", "concrete", 0x8e897e, 7, 95.2, "office", {
    ...deck,
    frontWidth: 96,
    frontX: 5590,
    frontY: -4699,
  }),
};

function poster(p, x, y, color, seed) {
  p.box(x, y - 0.11, 0.53, 3.86, 6.24, 0.54, 0x303738);
  p.box(x, y + 0.09, 0.804, 3.43, 5.82, 0.075, color);
  const tilt = Math.sin(seed * 6.11) * 1.2;
  for (let j = -1; j <= 1; j++)
    p.box(
      x + j * 0.44,
      y + 2.81 - j * 0.17,
      0.86,
      1.17 + 0.38 * j,
      1.44 + j * 0.41,
      0.047,
      [0x9bb7a1, 0xd7976c, 0xf9d689][j + 1],
      tilt + j * 0.51,
    );
  p.box(x, y + 4.99, 0.866, 2.67, 0.37, 0.081, 0xf9ebd6);
  for (let i = 0; i < 3; i++)
    p.box(x, y + 0.54 + 0.19 * i, 0.866, i === 2 ? 1.25 : 2.83, 0.084, 0.082, 0xe2d6b6);
}

function theater(f, p) {
  const { w, h, fine, front } = f,
    { box } = p;
  const blue = 0x2d4141,
    edge = 0x63817c;
  if (w < 4) return true;
  const street = facing(f, 292.6) || facing(f, 202.5) || facing(f, 288.6);
  f.tone = street ? 0xbfb197 : 0x9e978a;
  metalBand(p, w, -0.21, 1.57, 0.36, granite);
  metalBand(p, w, 14.11, 1.3, 0.56, 0x7d776c);
  metalBand(p, w, 15.42, 0.24, 0.94, 0xbdb6aa);
  metalBand(p, w, h - 2.04, 1.84, 0.47, 0x797a72);
  metalBand(p, w, h - 0.16, 0.19, 1.19, blue);
  // Auditoria have mostly opaque street elevations. Interrupt long panels
  // with a few narrow vertical recesses and horizontal joints.
  const spans = Math.max(1, Math.round(w / 15.69));
  for (let i = 0; i <= spans; i++) {
    const x = (i * w) / spans;
    box(x, 1.41, 0.07, 0.214, h - 3.51, 0.19, 0x756e63);
    if (fine && i && i < spans) box(x + 0.179, 1.41, 0.096, 0.11, h - 3.53, 0.196, sand);
  }
  if (!front) {
    if (w > 15 && street) {
      for (let j = 1; j <= 3; j++) metalBand(p, w, 15.71 + j * 11.11, 0.115, 0.26, 0x94866d);
      if (w > 60) {
        door(f, p, w * 0.4, 6.19, 7.31, 0x555d5b);
        shade(p, w * 0.4, 8.89, 7.73, 2.9, iron);
      }
      if (fine && facing(f, 202.5) && w > 90)
        for (let j = 0; j < 5; j++)
          poster(p, w - 39 + 6.61 * j, 3.47, [0x335368, 0x874348, 0x704753, 0x37484c, 0x345758][j], j + 0.44);
    }
    if (w > 64 && facing(f, 101.2)) {
      ribbon(f, p, w * 0.24, 1.71, w * 0.43, 10.8, 9, 2, iron);
      if (fine)
        for (let j = 0; j < 4; j++)
          poster(p, w * 0.56 + j * 8.11, 3.53, [0x36546b, 0x753441, 0x61703f, 0x4d4c62][j], j + 0.16);
    }
    return true;
  }
  const x = w / 2,
    y = ground(f, x);
  // Follow the open slot between 399 Binney and the garage, ending at
  // the curb of Binney. The earlier survey has no walk through this gap.
  p.apron([
    [0.35, 0],
    [w - 0.32, 0],
    [w + 2.05, 19.4],
    [w + 0.52, 183.78],
    [18.89, 181.32],
    [18.37, 51.94],
    [0.35, 22.96],
  ]);
  if (fine) {
    // Short paired queue posts and two free-standing abstract show cards.
    for (const s of [-1, 1]) {
      const u = x + s * 14.3;
      const d = 7.91,
        t = ground(f, u, d);
      const card = {
        box(a, b, z, ...args) {
          box(u + a, t + b, d + z, ...args);
        },
      };
      box(u, t - 0.21, d, 0.51, 5.39, 0.43, blue);
      box(u, t - 0.21, d, 4.34, 0.42, 1.45, iron);
      poster(card, 0, 1.93, s < 0 ? 0x874348 : 0x335368, s);
    }
    for (let i = 0; i < 4; i++) {
      const d = 14.71 + i * 6.24;
      const u = 36.41;
      const t = ground(f, u, d);
      p.column(u, t - 0.29, d, 0.32, 3.49, blue);
      p.column(u, t + 0.07, d, 0.56, 0.12, iron);
      p.column(u, t + 2.83, d, 0.343, 0.19, nickel);
      if (i) p.box(u, t + 1.91, d - 3.12, 0.176, 0.179, 6.16, blue);
    }
  }
  const green = 0x60c877;
  // Pilasters, ticket window and paired entrance banks read before the
  // long auditorium wall comes into view from the end of the lane.
  for (const s of [-1, 1]) {
    box(x + s * (x - 1.07), -0.28, 1.19, 2.13, 31.47, 2.58, 0xe0d5be);
    box(x + s * (x - 1.07), 30.98, 1.25, 2.73, 0.67, 2.85, blue);
    const u = x + s * 10.63;
    ribbon(f, p, u, y + 0.08, 12.97, 12.96, 4, 3, iron, 0.56);
    door(f, p, u, 8.44, 8.71, blue, 0.94);
    box(u, 9.66, 0.89, 13.17, 0.18, 0.59, zinc);
    box(u, 10.11, 0.89, 13.17, 0.22, 0.59, edge);
  }
  box(x, y - 0.32, 1.61, 9.07, 13.46, 3.31, blue);
  ribbon(f, p, x, y + 3.35, 8.6, 5.65, 2, 4, 0x789293, 3.31);
  box(x, y + 3.19, 3.14, 9.33, 0.28, 2.06, nickel);
  p.sign(x, y + 9.53, 3.29, 8.4, 1.47, "TICKETS", null, white);
  box(x, 12.61, 5.28, w - 0.1, 1.15, 10.56, blue);
  box(x, 13.66, 5.38, w + 0.32, 2.23, 10.78, 0xd3d4c3);
  box(x, 15.89, 5.38, w + 0.51, 0.43, 11, blue);
  box(x, 12.59, 10.49, w + 0.47, 0.41, 0.35, edge);
  p.sign(x, 13.91, 10.79, w - 4.81, 1.66, "LANDMARK   •   KENDALL SQUARE", null, 0x263b38);
  if (fine)
    for (let i = -6; i <= 6; i++) {
      box(x + i * 2.68, 12.42, 6.59, 0.17, 0.27, 7.48, iron);
      box(x + i * 2.68, 12.32, 9.01, 0.39, 0.158, 0.45, 0xffdeb0);
    }
  // Separate channel letters on a pair of dark support rails.
  for (const a of [17.42, 20.88]) box(x, a, 6.94, 32.96, 0.29, 0.31, blue);
  const text = "CINEMA";
  for (const [j, c] of [...text].entries()) {
    const u = x + (j - 2.5) * 5.16;
    box(u, 16.19, 6.93, 0.27, 5.29, 0.24, blue);
    p.sign(u, 16.32, 7.11, 5.44, 5.92, c, null, 0x1d4840);
    p.sign(u + 0.1, 16.44, 7.27, 5.23, 5.68, c, null, green);
  }
  return true;
}

function deckFront(f, p, one, dr) {
  const { w, h, fine } = f;
  if (one) {
    // Alternating brick and warm flush masonry, and the stepped motif
    // above the stair lights on Binney.
    const x = w / 2;
    f.kind = "brick";
    f.tone = 0xaa674c;
    for (let i = 0; i < 6; i++) {
      const y = 14.16 + i * 10.57;
      metalBand(p, w, y, 5.19, 0.25, 0xb4a18e);
      ribbon(f, p, x, y, 4.67, 5.17, 1, 4, zinc, 0.36);
      for (const sill of [y - 0.33, y + 5.14]) p.box(x, sill, 0.38, 5.87, 0.48, 0.66, 0xd5c7ac);
    }
    for (let i = 0; i < 9; i++) {
      const y = h - 15.1 + i * 1.54;
      p.box(x, y, 0.31, [5, 6.2, 6.2, 6.2, 8.2, 12.6, 19.8, 19.8, 10.4][i], 0.88, 0.39, 0xd4c7ab);
    }
    lobbyCore(f, p, x);
    p.box(x + 9.94, 4.96, 0.41, 3.16, 6.82, 0.54, 0x1e2426);
    p.box(x + 9.94, 7.83, 0.74, 2.72, 2.78, 0.16, 0x2c6998);
    p.sign(x + 9.94, 8.07, 0.84, 2, 2.28, "P", null, white);
    p.sign(x + 9.94, 6.29, 0.74, 2.95, 0.94, "PARKING", null, white);
    return;
  }
  // A garage mouth is a dark return on the source wall. Walk keeps
  // that wall solid and does not create a route inside the structure.
  const x = w * (dr ? 0.49 : 0.37),
    dark = 0x222724;
  p.box(x, 0.04, 0.68, 29.89, 10.41, 0.29, dark);
  p.box(x, 10.33, 0.89, 30.56, 1.17, 1.34, dr ? 0x6e6960 : 0x35596c);
  p.sign(x, 10.42, 1.583, 18.29, 0.92, "PARKING", null, white);
  for (const s of [-1, 1]) {
    p.box(x + s * 14.53, -0.1, 0.92, 0.88, 10.58, 1.47, granite);
    p.box(x + s * 6.78, 8.51, 0.92, 10.37, 0.27, 0.29, sand);
    if (fine) p.column(x + s * 13.16, -0.19, 1.96, 0.39, 3.98, 0xddac4d);
  }
  if (dr) paving(p, x, 31.31, 8.43);
}
function lobbyCore(f, p, x) {
  door(f, p, x, 7.31, 8.26, iron);
  shade(p, x, 10.21, 10.39, 3.34, zinc);
  p.sign(x, 11.39, 0.13, 6.57, 1.78, "389", null, coal);
}
// Silhouettes above the concrete upstand interrupt the flat parking slots.
// These are shaded insets, never navigable openings or animated traffic.
function parked(p, x, y, c) {
  const hull = [
    [x - 3.18, y],
    [x - 3.11, y + 0.51],
    [x - 2.54, y + 0.71],
    [x - 1.81, y + 1.62],
    [x + 1.72, y + 1.62],
    [x + 2.48, y + 0.71],
    [x + 3.01, y + 0.58],
    [x + 3.07, y],
  ];
  p.form(hull, 0.34, c);
  p.form(
    [
      [x - 2.1, y + 0.74],
      [x - 1.68, y + 1.42],
      [x + 1.62, y + 1.42],
      [x + 2.09, y + 0.74],
    ],
    0.352,
    0x262b2c,
  );
  for (const s of [-1, 1]) p.box(x + s * 2.14, y + 0.26, 0.356, 1.09, 0.24, 0.078, 0x964f39);
}
export function garage(f, p) {
  const { w, h, front, base, fine } = f,
    { box } = p;
  const one = f.row === 14967,
    dr = f.row === 16870;
  if (w < 5 || h < 7) return true;
  const edge = one ? 0xc9c7ba : dr ? 0x918d82 : 0xb0a995;
  const slot = one ? 0x364043 : dr ? 0x434340 : 0x484643;
  if (front && one) {
    deckFront(f, p, true, false);
    return true;
  }
  if (one && h > 90) {
    f.kind = "brick";
    f.tone = 0xa6614b;
    const start = 14.14,
      depth = 58.11;
    for (let i = 0; i < 6; i++) metalBand(p, w, start + i * 10.57, 5.19, 0.25, 0xb4a18e);
    curtain(f, p, w * 0.112, w * 0.776, start, depth, 11, 4.76, {
      frame: nickel,
      sill: 0.26,
      kind: 5,
      depth: 0.38,
    });
    p.box(w * 0.5, start + depth, 0.26, w * 0.776, h - depth - start - 0.53, 0.51, 0x586265);
    if (fine)
      for (let i = 0; i < 31; i++)
        p.box(w * 0.5, start + depth + 0.61 * i, 0.51, w * 0.776, 0.31, 0.27, 0x8e9293);
    return true;
  }
  const levels = Math.max(1, Math.round(h / (one ? 10.77 : 10.41)));
  const step = h / levels;
  const supports = Math.max(1, Math.round(w / 22.83));
  const color = one ? 0xbdbbb0 : dr ? 0x81796d : 0xa19a85;
  for (let j = 0; j < levels; j++) {
    const y = step * j;
    const sill = j || base ? 3.44 : 1.09;
    if (step - sill < 1.03) continue;
    box(w / 2, y + sill, 0.17, w - 0.56, step - sill - 0.81, 0.23, slot);
    metalBand(p, w, y + sill - 0.42, 0.46, 0.81, edge);
    metalBand(p, w, y + step - 0.78, 0.57, 0.59, color);
    if (fine && step - sill > 3.16) {
      box(w / 2, y + step - 1.53, 0.33, w - 0.76, 0.17, 0.31, 0x656460);
      for (let i = 0; i < supports; i++) {
        const x = ((i + 0.5) * w) / supports;
        if ((i * 3 + j) % 7 < 2) box(x, y + step - 2, 0.316, Math.min(w - 1.41, 4.57), 0.141, 0.15, 0xe4d3aa);
        if ((j || base) && !f.mobile && w / supports > 11.83) {
          const n = (i * 47 + j * 37 + ((i * j) % 17)) % 21;
          if (n % 3 !== 0)
            parked(
              p,
              x + (n - 10) * 0.43,
              y + sill + 0.04,
              [0x858986, 0x724f47, 0x687383, 0x515954, 0x777774][n % 5],
            );
        }
      }
    }
  }
  for (let i = 0; i <= supports; i++) {
    const x = 0.57 + ((w - 1.14) * i) / supports;
    box(x, 0, 0.23, 1.14, h, 0.68, edge);
    if (fine) box(x + 0.36, 0, 0.53, 0.23, h, 0.34, color);
  }
  if (front) deckFront(f, p, false, dr);
  if (w > 72 && facing(f, 292.5) && !one && fine) {
    // Thin shadow line of the landscaping screens on Portland.
    const n = Math.ceil(w / 4);
    for (let i = 0; i < n; i++) box(((i + 0.5) * w) / n, 0.12, 1.06, 0.17, h - 0.58, 0.39, 0x505d50);
  }
  if (!base) metalBand(p, w, h - 0.28, 0.38, 0.73, edge);
  return true;
}
export function drawCinema(f, p) {
  return f.row === 17039 ? theater(f, p) : garage(f, p);
}
