// Around the Brookline and Putnam crossroads. Spans match the shopfronts,
// recessed house, roof monitors and canted corner in the City data.
import { iron, cement, portal, sash, faces, near, shutter } from "./neighborhood-tech-detail.mjs";

export const acorn = {
  3678: {
    id: "731-8",
    name: "533A Putnam",
    kind: "concrete",
    tone: 0xb7ad9d,
    floors: 1,
    use: "office",
    bearing: 39,
    roof: 0x685852,
    blank: true,
  },
  16567: {
    id: "719-1",
    name: "Cambridge Pizzeria",
    kind: "stucco",
    tone: 0xe1cfa9,
    floors: 1,
    use: "shop",
    bearing: 128,
    height: 12.22,
    sourceHeight: 30.6,
    roof: 0x65625f,
    blank: true,
  },
  3687: {
    id: "719-30",
    name: "271 Brookline and 267–269",
    kind: "wood",
    tone: 0x5a5c4f,
    floors: 2,
    use: "residential",
    bearing: 127.6,
    frontWidth: 29.8,
    roof: 0x595754,
    blank: true,
    upper: true,
    inset: 16,
    section: true,
  },
  3667: {
    id: "729-10",
    name: "266–272 Brookline shops",
    kind: "brick",
    tone: 0x8d4939,
    floors: 1,
    use: "shop",
    bearing: 308.4,
    frontWidth: 62,
    roof: 0x61554e,
    blank: true,
  },
  3636: {
    id: "735-12",
    name: "274–280 Brookline",
    kind: "brick",
    tone: 0x744838,
    floors: 4,
    use: "residential",
    bearing: 307.6,
    frontWidth: 7,
    roof: 0x544944,
    blank: true,
  },
};
const coal = 0x292b2c,
  bone = 0xe2dac4,
  stone = 0xc6b398;

function block(f, p) {
  const { w, h } = f;
  p.box(w / 2, h - 0.29, 0.14, w, 0.35, 0.47, coal);
  if (f.front) {
    p.box(w * 0.5, 0.15, 0.12, w - 1.33, h - 0.31, 0.29, coal);
    sash(f, p, 7.66, 3.03, 12.97, 8.85, 2, 1, coal, 1, 0.38);
    p.box(7.66, 9.18, 0.46, 13.64, 0.33, 0.29, coal);
    portal(f, p, 17.81, 5.46, 11.91, coal);
    return true;
  }
  if (faces(f, 129)) {
    for (let x = 17; x < 31; x += 10.3) sash(f, p, x, 5.05, 3.51, 4.07, 1, 2, iron);
    if (f.fine)
      for (let y = 0.6; y < h - 0.51; y += 0.72) p.box(15.61, y, 0.052, 31.07, 0.042, 0.084, 0x8a8173);
    for (let i = 0; i < 6; i++) shutter(f, p, 38.82 + i * 10.95, 9.19, 8.92, 0x777269, 0x48443e);
  }
  return true;
}

function pizzeria(f, p) {
  const { w, h } = f;
  p.box(w * 0.5, h - 0.22, 0.11, w, 0.27, 0.52, 0x753331);
  if (f.front) {
    p.box(w / 2, -0.29, 0.29, w - 3.74, 10.38, 0.66, coal);
    for (const s of [-1, 1]) {
      const x = w * 0.5 + 4.54 * s;
      sash(f, p, x, 2.8, 5.82, 5.72, 2, 1, coal, 2, 0.71);
      p.box(x, 0.53, 0.68, 5.87, 2.02, 0.21, 0x4a433c);
    }
    p.glass(w / 2, 0.63, 0.69, 3.12, 7.57, 3, 0.87);
    if (f.fine) p.box(w / 2 - 1.07, 3.13, 0.87, 0.11, 1.78, 0.16, cement);
    p.apron([
      [w * 0.5 - 5, 0.13],
      [w * 0.5 + 5, 0.13],
      [w * 0.5 + 5, 7.62],
      [w * 0.5 - 5, 7.62],
    ]);
    // Barrel-shaped hood, fabric wrapped through a quarter turn.
    const arc = Array.from({ length: 9 }, (_, i) => [
      10.16 + Math.cos((i * Math.PI) / 16) * 1.78,
      0.31 + Math.sin((i * Math.PI) / 16) * 3.07,
    ]);
    const red = 0xb32331;
    for (const x of [1.48, w - 1.48])
      p.form([[x, 10.16, 0.31], ...arc.map(([y, z]) => [x, y, z])], 0, red, "side");
    for (let i = 1; i < arc.length; i++) {
      const [y, d] = arc[i - 1],
        [b, c] = arc[i];
      p.form(
        [
          [1.48, y, d],
          [w - 1.48, y, d],
          [w - 1.48, b, c],
          [1.48, b, c],
        ],
        0,
        i % 2 ? red : 0xbe2a36,
        "plan",
      );
    }
    p.box(w / 2, 8.66, 3.35, w - 2.82, 1.56, 0.12, red);
    p.sign(w / 2, 8.8, 3.45, 14.51, 1.32, "CAMBRIDGE PIZZERIA", null, bone);
    if (near(f)) {
      p.box(9.21, 12.13, -17.33, 14.35, 0.5, 16.69, 0x5b5247);
      for (const x of [2.17, 16.25]) {
        p.box(x, 15.69, -17.33, 0.14, 0.15, 16.63, iron);
        for (let i = 0; i <= 19; i++) p.box(x, 12.62, -9.07 - i * 0.87, 0.098, 3.11, 0.098, iron);
      }
      for (const d of [-9.07, -25.6]) {
        p.box(9.21, 15.69, d, 14.19, 0.15, 0.14, iron);
        for (let i = 0; i < 15; i++) p.box(2.89 + i * 0.904, 12.62, d, 0.098, 3.11, 0.098, iron);
      }
    }
  } else if (faces(f, 38) && w < 12) p.sign(w / 2, 8.76, 0.25, w - 0.32, 2.71, "PIZZERIA", bone, 0x942224);
  return true;
}

function dormer(f, p, x, z) {
  const b = f.base;
  p.box(x, 26.14 - b, z, 5.39, 5.69, 0.31, bone);
  p.box(x, 31.65 - b, z + 0.19, 5.81, 0.37, 0.74, 0xc2b699);
  sash(f, p, x, 26.62 - b, 3.93, 4.51, 1, 2, bone, 0, z + 0.25);
}

function united(f, p) {
  const { w, h, base } = f;
  const ledge = h + base;
  if (f.front || ledge < 17) {
    f.kind = "brick";
    f.tone = 0x8e4c39;
    p.box(w * 0.5, h - 0.24, 0.12, w, 0.29, 0.62, bone);
    if (f.front) {
      p.box(w / 2, 9.37, 0.13, w, 4.22, 0.49, 0x5d5b4f);
      if (f.fine) for (let x = 0.57; x < w; x += 0.36) p.box(x, 9.45, 0.39, 0.069, 4.12, 0.11, 0x393936);
      portal(f, p, 4.83, 7.51, 10.22, 0x636459);
      sash(f, p, 18.65, 5.76, 20.41, 3.33, 5, 1, bone, 4);
      p.sign(17.81, 10.17, 0.56, 21.11, 2.68, "FIRST UNITED MARKET", 0xe2d9c5, 0x66342b);
      if (f.fine) {
        p.box(23.83, 5.26, 0.71, 3.06, 1.68, 1.62, 0xb0b0a6);
        for (let i = 0; i < 5; i++) p.box(23.83, 5.54 + i * 0.22, 1.56, 2.61, 0.095, 0.14, 0x515252);
      }
    } else if (faces(f, 218) && w > 39) {
      for (const x of [16.31, 30.62]) sash(f, p, x, 8.33, 6.12, 2.13, 2, 1, bone, 4);
      portal(f, p, 8.32, 5.11, 8.42, iron);
    }
    return true;
  }
  p.box(w / 2, h - 0.28, 0.43, w + 0.51, 0.56, 1.16, bone);
  if (faces(f, 128) && base > 15 && w > 16) {
    dormer(f, p, 8.78, -0.76);
    dormer(f, p, 14.62, -0.76);
  }
  if (faces(f, 128) && base === 0 && w > 22) {
    dormer(f, p, 11.5, -0.76);
    dormer(f, p, 19.3, -0.76);
    p.box(8.02, 0.02, 1.23, 11.32, 12.59, 2.63, 0x686658);
    p.box(8.02, 12.31, 1.46, 12.39, 0.5, 3.23, 0xa49378);
    const x = 23.82;
    p.box(x, -0.2, 0.28, 4.93, 10.58, 0.61, 0x564638);
    p.glass(x, 4.11, 0.67, 2.59, 5.49, 3, 0.88);
    for (let i = 0; i < 5; i++) p.box(x, -0.63, 4.36 - i * 0.87, 5.27, 1.19 + i * 0.517, 0.92, 0x695244);
    if (f.fine)
      for (const s of [-1, 1]) {
        p.column(x + s * 2.42, 0.4, 4.67, 0.139, 3.37, iron);
        p.column(x + s * 2.42, 2.55, 0.62, 0.14, 3.47, iron);
        for (let k = 1; k < 6; k++)
          p.column(x + s * 2.42, 0.44 + 0.365 * k, 4.67 - 0.664 * k, 0.087, 3.36, iron);
      }
    for (const x of [4.34, 8.03, 11.72]) sash(f, p, x, 4.41, 2.71, 6.28, 1, 2, bone, 0, 2.67);
  }
  const n = Math.max(1, Math.round(w / 8.1));
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) * w) / n;
    for (const y of [4.2, 16.99]) {
      if (y < base || y + 5.22 > ledge || (y < 6 && faces(f, 128))) continue;
      sash(f, p, x, y - base, 2.98, 5.13, 1, 2, bone, 0);
      if (near(f))
        for (const s of [-1, 1]) p.box(x + s * 2.19, y - base - 0.18, 0.149, 0.97, 5.52, 0.18, bone);
    }
  }
  return true;
}

function canvas(p, left, right, d) {
  p.box((right + left) / 2, 9.17, d + 0.19, right - left, 1.92, 0.23, coal);
  p.form(
    [
      [left, 13.24, 0.17],
      [right, 13.24, 0.17],
      [right, 11, d + 0.29],
      [left, 11, d + 0.29],
    ],
    0,
    coal,
    "plan",
  );
  for (const x of [left, right])
    p.form(
      [
        [x, 13.24, 0.17],
        [x, 11, d + 0.29],
        [x, 9.17, d + 0.29],
        [x, 9.17, 0.17],
      ],
      0,
      coal,
      "side",
    );
}
function jahunger(f, p) {
  const { w, h } = f;
  p.box(w / 2, h - 0.19, 0.08, w, 0.24, 0.33, 0x714233);
  if (f.front) {
    for (const x of [10.17, 30.07]) {
      p.box(x, -0.1, 0.23, 4.35, 9.46, 0.52, coal);
      p.glass(x, 0.69, 0.57, 3.38, 7.42, 3, 0.77);
      p.box(x + 1.21, 3.41, 0.65, 0.143, 1.31, 0.19, cement);
      p.box(x, 9.38, 0.19, 6.24, 1.41, 0.56, 0x464743);
    }
    for (const [x, d] of [
      [4.36, 6.58],
      [18.58, 10.73],
      [26.35, 2.42],
      [35.49, 4.51],
      [44.81, 11.82],
      [56.31, 9.65],
    ])
      sash(f, p, x, 2.21, d, 6.49, d > 10 ? 3 : d > 4 ? 2 : 1, 1, coal, 2);
    canvas(p, 37.76, w + 0.24, 3.13);
    for (const x of [1.17, 23.73, 38.03, 61.05]) p.box(x, h - 0.14, 0.06, 1.07, 0.41, 0.86, 0x854633);
  } else if (faces(f, 260) && w < 8) {
    p.box(w * 0.5, -0.3, 0.21, 4.82, 9.93, 0.58, coal);
    p.glass(w * 0.5, 0.31, 0.56, 3.61, 8.11, 3, 0.81);
    canvas(p, -1.37, w + 1.64, 3.21);
    p.sign(w * 0.5, 9.34, 3.58, 8.37, 1.42, "JAHUNGER", null, bone);
  } else if (faces(f, 218)) {
    sash(f, p, 6.39, 2.21, 9.27, 6.49, 2, 1, coal, 2);
    canvas(p, -0.24, 12.03, 3.13);
    portal(f, p, 40.11, 5.19, 8.95, 0x6b5141);
  }
  return true;
}

function keystone(f, p) {
  const { w, h } = f;
  const elaborate = h > 49 && w > 6.52;
  const street = faces(f, 308);
  const vestibule = street && w < 9;
  if (vestibule) {
    const x = w / 2;
    p.apron([
      [0.24, 0.2],
      [w - 0.2, 0.2],
      [w - 0.2, 6.3],
      [0.24, 6.3],
    ]);
    p.box(x, -0.23, 0.27, w, 11.78, 0.68, 0x422b24);
    for (const s of [-1, 1]) {
      p.box(x + s * (w / 2 - 0.37), 0.01, 0.57, 0.82, 11.74, 1.16, stone);
      p.glass(x + s * 1.16, 2.33, 0.66, 1.94, 6.12, 3, 0.86);
      p.box(x + s * 0.44, 3.29, 0.85, 0.16, 1.87, 0.23, 0x9e7856);
      p.box(x + s * w * 0.24, 12.23, 0.84, w * 0.56, 0.36, 1.28, stone, -s * 0.357);
    }
    p.form(
      [
        [0, 11.48],
        [x, 12.9],
        [w, 11.48],
      ],
      1.03,
      stone,
    );
    p.box(x, 10.83, 0.74, w + 0.53, 0.98, 1.07, stone);
    p.sign(x, 10.92, 1.31, 2.64, 0.7, w < 8 ? "274" : "280", null, 0x32251f);
  }
  const n = Math.max(1, Math.round(w / 6.81));
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) * w) / n;
    for (let k = vestibule ? 1 : 0; k < 4; k++) {
      const y = (elaborate ? 5.66 : 3.97) + k * 10.53;
      const width = Math.min(3.48, w / n - 1);
      sash(f, p, x, y, width, 6.38, 1, 2, bone, 0, 0.197);
      if (near(f)) {
        p.box(x, y - 0.29, 0.23, width + 0.62, 0.33, 0.67, stone);
        p.box(x, y + 6.39, 0.16, width + 0.74, 0.63, 0.45, stone);
        if (elaborate && f.fine)
          p.form(
            [
              [x - 0.34, y + 6.39],
              [x + 0.34, y + 6.39],
              [x + 0.48, y + 7.43],
              [x - 0.48, y + 7.43],
            ],
            0.53,
            0xbca788,
          );
      }
    }
  }
  if (elaborate) {
    p.box(w / 2, 35.35, 0.15, w, 0.34, 0.57, stone);
    p.box(w / 2, h - 3.57, 0.43, w + 0.44, 3.51, 1.23, stone);
    p.box(w / 2, h - 0.38, 0.88, w + 0.72, 0.52, 2.03, bone);
    if (near(f))
      for (let x = 1.24; x < w - 0.63; x += 2.36) p.box(x, h - 2.16, 1.21, 0.62, 1.87, 1.35, stone);
  } else p.box(w / 2, h - 0.41, 0.23, w, 0.46, 0.64, stone);
  return true;
}

export function onAcorn(f, p) {
  switch (f.row) {
    case 3678:
      return block(f, p);
    case 16567:
      return pizzeria(f, p);
    case 3687:
      return united(f, p);
    case 3667:
      return jahunger(f, p);
    case 3636:
      return keystone(f, p);
  }
}
