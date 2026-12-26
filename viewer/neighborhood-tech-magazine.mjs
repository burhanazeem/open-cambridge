// Distinctive shops and two apartment courts along Magazine Street.
// The three bays at the market stop above the public walk.
import { sash, faces, iron, near, portal } from "./neighborhood-tech-detail.mjs";
export const magazine = {
  4000: {
    id: "704-16",
    name: "114 Magazine",
    kind: "wood",
    tone: 0xbdb4a6,
    floors: 2,
    use: "shop",
    bearing: 308.6,
    frontWidth: 22.5,
    roof: 0x60564d,
    upper: true,
    inset: 12,
    section: true,
    blank: true,
  },
  3969: {
    id: "711-20",
    name: "118 Magazine",
    kind: "brick",
    tone: 0x884d41,
    floors: 1,
    use: "office",
    bearing: 308.9,
    roof: 0x615452,
    blank: true,
  },
  4070: {
    id: "693-26",
    name: "101–105 Magazine",
    kind: "wood",
    tone: 0x497373,
    floors: 3,
    use: "shop",
    bearing: 129.2,
    roof: 0x695951,
    blank: true,
  },
  16570: {
    id: "704-18",
    name: "116 Magazine",
    kind: "brick",
    tone: 0x925649,
    floors: 1,
    use: "shop",
    bearing: 308.7,
    roof: 0x665d57,
    sourceHeight: 33.9,
    height: 14.8,
    blank: true,
  },
  4523: {
    id: "630-55",
    name: "231 and 233 River",
    kind: "brick",
    tone: 0x884731,
    floors: 2,
    use: "shop",
    bearing: 157.7,
    frontWidth: 15.2,
    roof: 0x675951,
    upper: true,
    minH: 4,
    section: true,
    inset: 12,
    blank: true,
  },
  4314: {
    id: "670-29",
    name: "73–75 Magazine",
    kind: "brick",
    tone: 0x83483d,
    floors: 4,
    use: "residential",
    bearing: 38.7,
    frontWidth: 25.9,
    roof: 0x685652,
    blank: true,
  },
  4494: {
    id: "642-10",
    name: "55 Magazine",
    kind: "brick",
    tone: 0x9d533e,
    floors: 6,
    use: "residential",
    bearing: 128.8,
    frontWidth: 23.9,
    roof: 0x655556,
    blank: true,
  },
};
const liquorice = 0x222329,
  butter = 0xd9b881,
  white = 0xe6dfd2,
  sand = 0xc5b291,
  bronze = 0x604033;

function awning(f, p, x, w, striped = false) {
  const x0 = x - w / 2,
    x1 = x + w / 2;
  p.form(
    [
      [x0, 11.47, 0.05],
      [x1, 11.47, 0.05],
      [x1, 9.44, 2.84],
      [x0, 9.44, 2.84],
    ],
    0,
    liquorice,
    "plan",
  );
  for (const a of [x0, x1])
    p.form(
      [
        [a, 11.47, 0.05],
        [a, 9.41, 2.84],
        [a, 9.41, 0.05],
      ],
      0,
      liquorice,
      "side",
    );
  p.box(x, 8.29, 2.78, w, 1.16, 0.21, liquorice);
  if (striped && near(f))
    for (let a = x0 + 0.11; a < x1 - 0.38; a += 0.83) {
      p.form(
        [
          [a, 11.48, 0.09],
          [a + 0.31, 11.48, 0.09],
          [a + 0.31, 9.48, 2.92],
          [a, 9.48, 2.92],
        ],
        0,
        white,
        "plan",
      );
      p.box(a + 0.16, 8.28, 2.94, 0.31, 1.17, 0.091, white);
    }
}

function bakery(f, p) {
  const { w, h, base } = f;
  if (base > 0) {
    if (w > 20) {
      p.box(4.82, -0.08, 1.06, 7.87, h + 0.27, 2.29, white);
      for (const x of [3.11, 6.47]) sash(f, p, x, 1.22, 2.71, 5.83, 1, 2, white, 0, 2.31);
      sash(f, p, 17.46, 1.16, 3.17, 5.87, 1, 2, white, 0);
      p.box(4.82, h - 0.17, 1.42, 8.16, 0.42, 3.12, white);
    }
    return true;
  }
  if (f.front) {
    p.box(w / 2, -0.25, 0.09, w, 3.37, 0.28, 0x83473b);
    for (const s of [-1, 1]) {
      const x = w / 2 + s * 6.67;
      p.box(w / 2 + s * 10.63, -0.41, 0.33, 1.21, 11.64, 0.79, white);
      sash(f, p, x, 3.31, 6.92, 5.31, 1, 1, liquorice, 2, 0.28);
      if (f.fine) p.box(x, 2.86, 0.19, 7.75, 0.48, 0.76, iron);
    }
    portal(f, p, w / 2, 5.56, 8.87, liquorice);
    awning(f, p, w / 2, w + 0.19);
    p.sign(w / 2, 8.31, 2.93, w - 1.21, 1.12, "GREEDY COW DONUT FACTORY", null, white);
    if (f.fine) p.sign(4.91, 6.92, 0.47, 2.42, 0.71, "OPEN", 0x353349, 0xf68c75);
    return true;
  }
  if (h > 19 && w > 13) {
    p.box(w / 2, h - 0.26, 0.51, w, 0.31, 1.31, white);
    for (let i = 0; i < Math.round(w / 17.39); i++) {
      const x = (w / Math.round(w / 17.39)) * (i + 0.5);
      for (const y of [4.94, 15.33]) sash(f, p, x, y, 3.22, 5.16, 1, 2, white, 0);
    }
  } else if (faces(f, 309) && w > 6) {
    p.box(w * 0.5, 0.13, 0.26, 3.72, 9.71, 0.55, 0x455462);
    p.glass(w * 0.5, 7.67, 0.58, 3.21, 1.64, 3, 0.79);
  }
  return true;
}

function corner(f, p) {
  const { w, h } = f;
  p.box(w / 2, h - 0.29, 0.12, w, 0.36, 0.51, bronze);
  if (f.front) {
    for (const x of [5.24, 20.39])
      sash(f, p, x, 2.32, x < 10 ? 7.01 : 12.12, 7.27, x < 10 ? 2 : 3, 2, liquorice, 4);
    portal(f, p, 11.55, 5.14, 9.68, liquorice);
    awning(f, p, 12.1, 15.23);
  } else if (faces(f, 218) && w > 26) {
    for (const x of [8.24, 16.14, 23.91]) sash(f, p, x, 3.51, 2.49, 5.42, 1, 2, liquorice, 4);
    sash(f, p, w - 3.61, 2.29, 5.66, 7.32, 2, 2, liquorice, 4);
  } else if (faces(f, 218)) sash(f, p, w / 2, 2.33, w - 2.92, 7.31, 2, 2, liquorice, 4);
  return true;
}

function limestone(f, p) {
  const { w, h } = f;
  p.box(w / 2, h - 0.25, 0.25, w, 0.33, 0.66, bronze);
  if (f.front || w < 10) {
    p.box(w / 2, h - 3.67, 0.28, w, 2.27, 0.69, sand);
    p.box(w / 2, h - 1.48, 0.39, w, 0.32, 0.86, 0xaf9980);
  }
  if (f.front) {
    const x = 23.16;
    portal(f, p, x, 9.28, 10.17, iron, "118");
    for (const [l, r, n] of [
      [0.62, 17.83, 3],
      [28.58, w - 0.67, 7],
    ]) {
      sash(f, p, (l + r) / 2, 1.29, r - l, 8.39, n, 1, liquorice, 4, 0.24);
      p.box((l + r) / 2, -0.61, 0.21, r - l, 1.97, 0.66, liquorice);
    }
    for (const s of [-1, 1]) p.box(x + s * 5.27, 0, 0.51, 1.12, 10.14, 1.16, sand);
    for (const xx of [2.1, 12.47, 34.7, 49.21, 59.73]) p.box(xx, h - 0.29, 0.13, 2.49, 1.31, 1.46, 0x814534);
    const medallion = (radius) =>
      Array.from({ length: 22 }, (_, i) => [
        x + radius * Math.cos((Math.PI * i) / 11),
        h + 0.43 + radius * Math.sin((Math.PI * i) / 11),
      ]);
    p.form(medallion(2.81), 0.51, 0x744536);
    p.form(medallion(1.81), 0.62, sand);
  } else if (w < 10) sash(f, p, w * 0.5, 1.31, w - 0.37, 8.43, 1, 1, liquorice, 4);
  else if (faces(f, 37)) portal(f, p, 15.73, 6.41, 9.67, iron);
  return true;
}

function upperBay(f, p, x) {
  const tone = 0x3f6364;
  // Three faces on a shallow canted plan. The thin box faces meet over
  // a closed lower sill that tapers back to the original upper wall.
  const points = [
    [x - 5.61, 0.04],
    [x - 3.27, 3.12],
    [x + 3.27, 3.12],
    [x + 5.61, 0.04],
  ];
  for (let i = 1; i < 4; i++) {
    const [a, d] = points[i - 1],
      [b, e] = points[i];
    const w = Math.hypot(a - b, e - d),
      cx = (a + b) * 0.5,
      z = (d + e) * 0.5;
    const angle = Math.atan2(d - e, b - a);
    p.box(cx, 12.8, z, w, 20.46, 0.28, tone, 0, angle);
    for (const y of [13.63, 24.39]) {
      p.box(
        cx + 0.24 * Math.sin(angle),
        y - 0.28,
        z + 0.24 * Math.cos(angle),
        w - 0.23,
        7.41,
        0.18,
        white,
        0,
        angle,
      );
      p.glass(cx + 0.38 * Math.sin(angle), y, z + 0.38 * Math.cos(angle), w - 0.65, 6.86, 0, 0.73, angle);
      p.box(
        cx + 0.45 * Math.sin(angle),
        y + 3.62,
        z + 0.45 * Math.cos(angle),
        w - 0.62,
        0.13,
        0.18,
        white,
        0,
        angle,
      );
    }
    p.box(a, 12.73, d, 0.47, 20.71, 0.48, white);
    p.box(cx, 12.57, z, w, 0.42, 0.54, white, 0, angle);
    p.box(cx, 32.94, z, w, 0.47, 0.73, white, 0, angle);
    p.form(
      [
        [a, 12.64, d],
        [b, 12.64, e],
        [b, 10.86, 0.04],
        [a, 10.86, 0.04],
      ],
      0,
      white,
      "wall",
    );
  }
  p.box(x + 5.61, 12.73, 0.04, 0.47, 20.71, 0.48, white);
  p.form(
    points.map(([a, d]) => [a, 33.34, d]),
    0,
    0x68665e,
    "plan",
  );
}

function market(f, p) {
  const { w, h } = f;
  if (faces(f, 38)) {
    f.kind = "brick";
    f.tone = 0x813f31;
  }
  p.box(w * 0.5, h - 0.47, 0.58, w + 0.31, 0.61, 1.64, white);
  if (near(f)) for (let x = 0.78; x < w - 0.31; x += 1.61) p.box(x, h - 1.09, 0.49, 0.37, 0.92, 1.16, white);
  if (f.front) {
    p.box(w / 2, -0.47, 0.09, w, 3.31, 0.25, 0x8e4d3c);
    for (const x of [20.81, 33.97, 94.34]) upperBay(f, p, x);
    for (const x of [4.75, 11.24, 45.67, 51.28, 65.87, 71.47, 81.17, 86.15]) {
      for (const y of [13.63, 24.42]) sash(f, p, x, y, 3.47, 6.67, 1, 2, white, 0);
    }
    for (const x of [19.94, 34.11, 45.69, 60.41, 76.13, 90.34]) {
      const shop = x > 65;
      const width = shop ? 10.84 : 8.6;
      sash(f, p, x, 3.1, width, shop ? 5.47 : 6.54, 3, 1, white, shop ? 2 : 0, 0.23);
      if (shop) awning(f, p, x, width + 0.94, true);
    }
    for (const x of [7.65, 53.58, 98.04]) {
      p.box(x, -0.15, 0.25, 4.73, 8.71, 0.55, 0x383730);
      p.glass(x, 0.77, 0.56, 3.67, 7.15, 3, 0.81);
      if (f.fine) p.box(x + 1.24, 3.12, 0.71, 0.16, 1.74, 0.17, white);
    }
    p.box(53.58, 8.32, 1.49, 5.79, 0.55, 3.14, liquorice);
    p.sign(76.15, 8.33, 3.12, 11.12, 1.09, "BLACK SHEEP MARKET", liquorice, white);
  } else if (w > 8) {
    const side = faces(f, 38);
    const n = Math.max(1, Math.round(w / 10.55));
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) * w) / n;
      for (let y = 3.14; y < h - 6.6; y += 10.41)
        sash(
          f,
          p,
          x,
          y,
          side && y < 4 ? 7.38 : 3.59,
          y < 4 ? 5.74 : 6.34,
          side && y < 4 ? 2 : 1,
          2,
          white,
          side && y < 4 ? 2 : 0,
        );
      if (side) awning(f, p, x, 7.81, true);
    }
  }
  return true;
}

function coastCafe(f, p) {
  const { w, h } = f;
  if (f.front) {
    const x = w / 2;
    p.box(x, 0, 0.05, w - 1.89, 11.07, 0.26, white);
    for (const s of [-1, 1]) {
      const a = x + s * 4.31;
      sash(f, p, a, 2.45, 4.12, 6.28, 1, 1, white, 2, 0.28);
      p.box(a, 0.26, 0.19, 4.26, 1.78, 0.29, 0x654836);
      p.sign(a, 7.24, 0.39, 3.96, 0.62, "COAST CAFE", null, white);
    }
    p.box(x, 0.1, 0.21, 4.27, 8.51, 0.32, 0x372b23);
    p.glass(x, 1.16, 0.42, 3.56, 6.64, 3, 0.79);
    p.box(x, 9.19, 0.31, 12.86, 1.72, 0.42, 0x4e372e);
    p.box(x, h - 0.41, 0.51, w + 0.41, 0.43, 1.31, 0x584a3a);
    for (let i = 0; i < 22; i++) p.box(0.48 + i * 0.68, h - 0.8, 0.52, 0.22, 0.45, 0.82, 0x734f36);
    return true;
  }
  if (faces(f, 249) && w > 30) {
    // Original color stripes on the side wall. The mural itself is omitted.
    if (near(f))
      for (let i = 0; i < 10; i++) {
        p.box(
          w - 3.47 - i * 2.78,
          2.61,
          0.097,
          0.54,
          8.72,
          0.11,
          i % 2 ? 0x388183 : 0xc68434,
          i % 2 ? 0.47 : -0.47,
        );
      }
    return true;
  }
  if (faces(f, 159) && w > 20) {
    f.kind = "wood";
    f.tone = 0xd4b67d;
    for (const x of [3.54, 7.28, 11.02, 17.71]) sash(f, p, x, 10.08, 2.52, 4.38, 1, 2, 0x8e493a, 0, 0.31);
    p.box(w / 2, 14.85, 0.23, w, 0.38, 0.71, 0x7a4538);
    p.box(w / 2, 8.82, 0.24, w, 0.64, 0.76, 0x813932);
    p.box(w / 2, 8.79, 0.66, w, 0.41, 1.84, 0x744235);
    p.form(
      [
        [0, 9.72, 0.11],
        [w, 9.72, 0.11],
        [w, 9.18, 1.63],
        [0, 9.18, 1.63],
      ],
      0,
      0x66504b,
      "plan",
    );
    p.box(17.83, 0.12, 0.24, 3.92, 8.16, 0.48, white);
    p.glass(17.83, 3.96, 0.53, 2.71, 3.86, 3, 0.82);
    for (const x of [4.51, 9.93]) sash(f, p, x, 3.17, 3.46, 4.62, 1, 2, white, 0);
    for (const x of [1.19, 20.41]) p.column(x, -0.31, 0.97, 0.46, 9.36, white);
    return true;
  }
  if (faces(f, 69) && w > 30) {
    f.kind = "wood";
    f.tone = 0xd9c389;
    for (const x of [7.76, 22.41, 29.21]) sash(f, p, x, 10.74, 3.12, 5.83, 1, 2, bronze, 0);
  }
  return true;
}

export function onMagazine(f, p) {
  switch (f.row) {
    case 4000:
      return bakery(f, p);
    case 16570:
      return corner(f, p);
    case 3969:
      return limestone(f, p);
    case 4070:
      return market(f, p);
    case 4523:
      return coastCafe(f, p);
    case 4314:
    case 4494:
      return apartments(f, p);
  }
}

function casing(f, p, x, y, w, h, cast) {
  sash(f, p, x, y, w, h, 1, 2, white, 0, 0.31);
  if (!near(f)) return;
  p.box(x, y - 0.34, 0.32, w + 0.71, 0.32, 0.83, sand);
  if (!cast) return;
  const a = x - w * 0.5,
    b = x + w * 0.5,
    c = y + h;
  p.form(
    [
      [a - 0.12, c],
      [b + 0.12, c],
      [b + 0.53, c + 0.85],
      [a - 0.57, c + 0.85],
    ],
    0.39,
    white,
  );
  p.form(
    [
      [x - 0.39, c],
      [x + 0.39, c],
      [x + 0.53, c + 1.22],
      [x - 0.53, c + 1.22],
    ],
    0.44,
    sand,
  );
  if (f.fine) {
    for (let i = 0; i < 4; i++) p.box(x, y + h * (0.145 + i * 0.073), 0.394, w, 0.054, 0.079, white);
    p.box(x, y + h * 0.51, 0.39, 0.077, h * 0.49, 0.089, white);
  }
}

function archedEntry(f, p) {
  const x = f.w / 2;
  const radius = 5.23;
  p.box(x, -0.58, 0.28, 12.67, 9.68, 0.66, sand);
  p.box(x, -0.59, 0.62, 10.42, 9.81, 0.44, 0x3c342f);
  p.form(
    Array.from({ length: 24 }, (_, i) => [
      x + radius * Math.cos((i * Math.PI) / 23),
      9.08 + radius * Math.sin((i * Math.PI) / 23),
    ]),
    0.97,
    0x2b2725,
  );
  for (let i = 0; i < 17; i++) {
    const a = ((i + 0.5) * Math.PI) / 17;
    p.box(
      x + 5.75 * Math.cos(a),
      8.57 + 5.75 * Math.sin(a),
      0.91,
      1.08,
      1.1,
      0.45,
      i === 8 ? white : 0xb28c62,
      a,
    );
  }
  for (const s of [-1, 1]) {
    p.glass(x + s * 2.31, 0.51, 0.96, 4.29, 8.32, 3, 0.82);
    p.box(x + s * 0.51, 3.21, 1.31, 0.11, 1.68, 0.22, 0xb5914f);
    p.box(x + s * 6.13, -0.87, 0.77, 1.21, 15.92, 0.94, 0xbf986b);
    p.box(x + s * 6.13, 13.44, 1.13, 1.51, 1.32, 1.22, sand);
  }
  p.box(x, 15.04, 1.08, 14.56, 0.67, 2.48, sand);
  p.box(x, 15.71, 1.14, 14.92, 0.37, 2.69, 0x605547);
  p.sign(x, 15.06, 2.39, 1.18, 0.62, "55", null, 0x4c362c);
  p.apron([
    [x - 6.52, 0.19],
    [x + 6.52, 0.19],
    [x + 6.52, 11.42],
    [x - 6.52, 11.42],
  ]);
}
function balcony(f, p, x, y) {
  p.box(x, y, 1.17, 13.06, 0.29, 2.63, liquorice);
  p.box(x, y + 3.08, 2.41, 13.11, 0.15, 0.17, liquorice);
  for (const s of [-1, 1]) {
    p.box(x + s * 6.44, y + 0.13, 2.39, 0.15, 3.04, 0.15, liquorice);
    p.box(x + s * 6.44, y + 3.08, 1.23, 0.12, 0.17, 2.42, liquorice);
    p.box(x + s * 4.29, y - 1.36, 1.01, 0.29, 1.42, 0.37, liquorice);
  }
  if (f.fine) for (let i = -13; i <= 13; i++) p.box(x + i * 0.464, y + 0.15, 2.39, 0.088, 3, 0.094, iron);
}
function maison(f, p) {
  const { w, h } = f;
  const street = f.front || (f.X > 1225 && f.Y > -5650 && f.Y < -5600);
  if (street) {
    p.box(w / 2, -0.71, 0.08, w + 0.42, 26.21, 0.19, 0xe0c194);
    p.box(w / 2, 25.14, 0.41, w + 0.41, 0.52, 1.09, sand);
  }
  if (f.front) archedEntry(f, p);
  const n = f.front ? 4 : Math.max(1, Math.round(w / 7.69));
  for (let k = 0; k < 6; k++) {
    if (!k && f.front) continue;
    const y = k < 2 ? (k === 0 ? 5.11 : 17.43) : 27.12 + (k - 2) * 10.44;
    const width = Math.min(3.17, w / n - 1.58);
    for (let i = 0; i < n; i++) {
      const x = (w / n) * (i + 0.5);
      if (k === 1 && f.front && (i === 0 || i === 3)) {
        const oval = (d) =>
          Array.from({ length: 16 }, (_, j) => [
            x + d * Math.cos((Math.PI * j) / 8),
            21.17 + 1.59 * d * Math.sin((Math.PI * j) / 8),
          ]);
        p.form(oval(1.03), 0.46, sand);
        p.form(oval(0.77), 0.51, bronze);
        continue;
      }
      if (width < 0.62) continue;
      casing(f, p, x, y, width, 6.27, k >= 2 && street);
    }
    if (f.front && k >= 2) balcony(f, p, w / 2, y - 0.44);
  }
  return true;
}
function courtyard(f, p) {
  const { w, h } = f;
  const door = f.front || (faces(f, 219) && w > 26 && w < 28);
  const x = door ? (f.front ? 19.41 : 6.14) : null;
  if (f.front) {
    // One short branch to each opposing portico from a common central
    // approach. The clear gap across this court is 22.7 feet.
    p.apron([
      [-2.92, 8.58],
      [15.26, 8.58],
      [15.26, 14.32],
      [-2.92, 14.32],
    ]);
    p.apron([
      [15.26, 0.19],
      [23.73, 0.19],
      [23.73, 22.61],
      [15.26, 22.61],
    ]);
  }
  if (door) {
    portal(f, p, x, 6.21, 9.18, bronze, f.front ? "75" : "73");
    for (const s of [-1, 1]) {
      p.box(x + s * 4.11, -0.3, 1.33, 1.32, 3.77, 2.63, 0x754133);
      p.column(x + s * 4.11, 3.47, 1.87, 0.74, 5.8, sand);
      p.box(x + s * 4.11, 9.27, 1.87, 1.19, 0.44, 1.34, white);
    }
    p.box(x, 9.69, 1.41, 10.74, 1.84, 3.49, sand);
    p.box(x, 11.53, 1.52, 11.41, 0.37, 3.74, bronze);
  }
  const n = Math.max(1, Math.round(w / 7.31));
  const width = Math.min(3.47, w / n - 0.98);
  for (let i = 0; i < n; i++) {
    const a = (w / n) * (i + 0.5);
    if (!door || Math.abs(x - a) > 6.27) sash(f, p, a, 0.74, width * 0.88, 2.28, 1, 1, sand, 4);
    for (let j = 0; j < 4; j++) {
      if (!j && door && Math.abs(x - a) < 6.27) continue;
      const y = 4.49 + j * 10.12;
      if (y + 6.03 > h - 2.4) continue;
      casing(f, p, a, y, width, 6.03, w < 36);
    }
  }
  return true;
}

function apartments(f, p) {
  const { w, h } = f;
  p.box(w / 2, h - 0.62, 0.69, w + 0.73, 0.82, 1.81, sand);
  p.box(w / 2, h - 1.75, 0.14, w + 0.44, 0.53, 1.06, white);
  if (near(f)) for (let x = 0.91; x < w - 0.81; x += 2.13) p.box(x, h - 1.74, 0.79, 0.55, 1.26, 1.09, sand);
  if (f.row === 4494) return maison(f, p);
  return courtyard(f, p);
}
