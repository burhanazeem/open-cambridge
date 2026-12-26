// 2310 Massachusetts Avenue. All dimensions are in the long street wall's
// frame. The two roof profiles and the projecting panel below the larger one
// are already in the City mesh. See walk/AVENUE-NORTH.md.
const navy = 0x303441,
  deep = 0x1f242c,
  brass = 0xcaa56d,
  gold = 0xffe8af,
  wood = 0x46251b;
const black = 0x171a1c,
  chalk = 0xe6e2d4;
const main = [
  [58.05, 16.68],
  [62.28, 18.64],
  [66.72, 20.07],
  [71.3, 20.93],
  [75.95, 21.22],
  [80.61, 20.93],
  [85.19, 20.07],
  [89.63, 18.64],
  [93.06, 16.68],
];
const corner = [
  [-11.19, 16.15],
  [-10.44, 17.9],
  [-9.16, 19.32],
  [-7.48, 20.23],
  [-5.59, 20.55],
  [-3.7, 20.23],
  [-2.03, 19.32],
  [-0.75, 17.9],
  [0, 16.15],
];

// Raised script. The strokes are drawn here so the small legend also
// follows the 46° turn at the Rice St door.
const strokes = [
  [
    [0, 2.3],
    [0.36, 2.8],
    [1.04, 3.03],
    [2.81, 3.09],
  ],
  [
    [1.64, 2.95],
    [1.04, 1.54],
    [0.74, 0.45],
    [0.71, -0.13],
  ],
  [
    [0.03, 1.48],
    [1.34, 1.72],
    [2.03, 1.8],
  ],
  [
    [1.55, 0.42],
    [2.41, 1.63],
    [1.94, 0.09],
    [2.57, 1.29],
    [3.07, 1.55],
    [3.42, 1.26],
  ],
  [
    [4.71, 1.23],
    [4.33, 1.47],
    [3.87, 1.29],
    [3.31, 0.67],
    [3.24, 0.18],
    [3.49, 0.06],
    [4.05, 0.38],
    [4.84, 1.53],
    [4.44, 0.27],
    [4.61, 0.12],
    [5.22, 0.42],
    [5.91, 1.55],
    [5.46, 0.06],
    [6.26, 1.21],
    [6.8, 1.46],
    [6.88, 1.25],
    [6.46, 0.39],
    [6.58, 0.12],
    [7.03, 0.24],
    [7.54, 0.86],
    [8.42, 2.9],
    [7.43, 0.06],
  ],
  [
    [7.57, 0.6],
    [8.76, 1.62],
    [8.12, 0.8],
    [8.64, 0.18],
    [9, 0.12],
    [9.43, 0.37],
    [10.39, 1.62],
    [10.57, 1.57],
    [10.3, 0.94],
    [10.56, 0.48],
    [10.4, 0.19],
    [9.96, 0.03],
    [9.63, 0.16],
    [10.42, 0.29],
    [11.09, 0.73],
  ],
  [
    [9.55, 2.73],
    [9.71, 2.62],
    [9.41, 2.23],
  ],
];
function line(box, a, b, z, thick, color, depth = 0.11) {
  const dx = b[0] - a[0],
    dy = b[1] - a[1];
  box(
    (a[0] + b[0]) / 2,
    (a[1] + b[1] - thick) / 2,
    z,
    Math.hypot(dx, dy) + thick * 0.38,
    thick,
    depth,
    color,
    Math.atan2(dy, dx),
  );
}
function script(box, x, y, z, scale) {
  for (const points of strokes) {
    let last;
    for (const [u, v] of points) {
      const p = [x + scale * (u - 5.55), y + scale * v];
      if (last) line(box, last, p, z, 0.197 * scale, gold, 0.13);
      last = p;
    }
  }
}
function profile(box, points, base) {
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1],
      b = points[i],
      dx = b[0] - a[0];
    // Fill up to the lower endpoint, then run a wide dark moulding along
    // the slope. The narrow cap follows each existing segment individually.
    box(a[0] + dx / 2, base, 0.105, dx + 0.02, Math.min(a[1], b[1]) - base, 0.27, navy);
    const drop = Math.abs(a[1] - b[1]);
    if (drop > 0.1)
      for (let j = 0; j < 6; j++) {
        const y = a[1] + ((b[1] - a[1]) * (j + 0.5)) / 6;
        const start = Math.min(a[1], b[1]) - 0.18;
        box(a[0] + (dx * (j + 0.5)) / 6, start, 0.13, dx / 6 + 0.01, y - start, 0.29, navy);
      }
    line(box, [a[0], a[1] - 0.23], [b[0], b[1] - 0.23], 0.24, 0.5, navy, 0.41);
    line(box, a, b, 0.31, 0.24, brass, 0.51);
  }
}
function awning(box, x, w) {
  // Shallow sloping canvas with a brass-colored hem.
  for (let k = 0; k < 12; k++) box(x, 11.12 - 0.18 * k, 0.4 + k * 0.13, w, 0.22, 0.21, deep);
  box(x, 8.84, 1.92, w, 0.32, 0.23, brass);
}
function lantern(box, x, z) {
  box(x, 5.26, z, 0.16, 1.24, 0.95, black);
  box(x, 5.31, z + 0.52, 0.52, 0.82, 0.49, 0xffda8b);
  for (const s of [-1, 1]) box(x + s * 0.206, 5.23, z + 0.52, 0.055, 1, 0.45, black);
  box(x, 6.08, z + 0.52, 0.65, 0.18, 0.58, black);
  box(x, 5.18, z + 0.52, 0.52, 0.13, 0.44, black);
}
function pier(box, x, width) {
  box(x, 0.38, 0.27, width, 11.88, 0.6, navy);
  box(x, 2.44, 0.59, width + 0.18, 0.17, 0.7, brass);
  box(x, 2.61, 0.59, width - 0.53, 8.76, 0.1, brass);
  box(x, 2.76, 0.65, width - 0.77, 8.45, 0.1, navy);
  lantern(box, x, 0.81);
}
function mainDoor({ box, glass, sign }, fine) {
  // The canopy appears as a filled extrusion in the 2018 triangles.
  // Keep that extrusion. Place the visible brick face on its outer plane.
  const z = 3.8,
    c = 84.7;
  box(c, 0.43, z + 0.21, 7.62, 8.41, 0.65, wood);
  box(c, 0.45, z + 0.56, 6.51, 7.37, 0.26, wood);
  for (const s of [-1, 1]) {
    glass(c + s * 1.43, 1.33, z + 0.73, 2.31, 6.09, 4, 0.62);
    box(c + s * 1.43, 0.45, z + 0.7, 2.78, 0.56, 0.12, wood);
    box(c + s * 0.42, 2.15, z + 0.99, 0.087, 3.68, 0.14, brass);
    box(c + s * 3.57, 0.41, z + 0.46, 0.42, 8.14, 0.38, 0x6c3e2c);
  }
  box(c, 7.85, z + 0.58, 8.13, 0.38, 0.64, 0x71432f);
  box(c, 8.86, z + 0.45, 8.74, 0.33, 1.25, wood);
  sign(c, 8.21, z + 0.64, 2.33, 0.66, "2310", wood, gold);
  box(67.1, 3.59, z + 0.08, 4.63, 3.94, 0.32, wood);
  glass(67.1, 3.79, z + 0.27, 4.22, 3.55, 4, 0.46);
  for (const [x, w, h] of [
    [72.96, 3, 2.94],
    [77.44, 2.45, 1.78],
  ]) {
    box(x, 5.11 - h / 2, z + 0.19, w + 0.31, h + 0.36, 0.38, wood);
    box(x, 5.28 - h / 2, z + 0.42, w, h, 0.09, 0xbfb595);
    if (fine)
      for (let j = 0; j < 5; j++)
        box(x, 5.31 - h * 0.36 + j * h * 0.182, z + 0.49, w * 0.73, 0.05, 0.06, 0x6d6053);
  }
  // Narrow suspended canopy and black bench.
  box(76.32, 11.32, z + 1.43, 27.64, 0.33, 3.45, navy);
  box(76.37, 11.68, z * 0.52, 27.63, 2.12, z + 0.31, navy);
  for (let i = 0; i < 8; i++) {
    const x = 64.59 + i * 3.36;
    box(x, 11.88, z + 0.37, 3.12, 1.54, 0.12, deep);
    box(x, 12.02, z + 0.45, 2.92, 1.25, 0.07, navy);
  }
  for (const [x, w] of [
    [60.58, 4.28],
    [92.18, 4.17],
  ]) {
    box(x, 0.35, 1.94, w, 13.68, 3.9, navy);
    box(x, 2.15, 3.92, w - 0.51, 8.98, 0.1, brass);
    box(x, 2.27, 3.99, w - 0.77, 8.74, 0.09, navy);
    box(x, 2.02, 4.03, w, 0.17, 0.27, brass);
    lantern(box, x, 4.21);
  }

  box(76.32, 11.51, z + 3.19, 27.67, 0.15, 0.18, brass);
  for (let i = -1; i <= 1; i++) {
    const x = 76.32 + i * 10.87;
    for (let k = 0; k < 8; k++) box(x, 11.52 + k * 0.21, z + 2.97 - k * 0.39, 0.084, 0.235, 0.43, black);
  }
  box(76.05, 1.64, z + 1.07, 5.81, 0.18, 1.44, black);
  for (let j = -2; j <= 2; j += 2) box(76.05 + j, 0.34, z + 1.22, 0.16, 1.34, 0.73, black);
  for (let j = -6; j <= 6; j++) box(76.05 + j * 0.43, 1.76, z + 0.44, 0.29, 1.21, 0.14, black);
}
function riceDoor(pen) {
  // Resolve the chamfer in the same horizontal frame as the big sign.
  const u = 7.76 / 11.19,
    v = 8.06 / 11.19;
  const box = (x, y, z, w, h, d, tint, tilt = 0) =>
    pen.box(u * x - v * z, y, v * x + u * z, w, h, d, tint, tilt, -Math.atan2(v, u));
  const x = -5.59;
  box(x, 11.83, 0.23, 11.33, 3.51, 0.74, navy);
  profile(box, corner, 15.32);
  script(box, x, 16.4, 0.48, 0.688);
  box(x, 15.31, 0.59, 11.42, 0.23, 0.28, brass);
  box(x, 8.11, 0.39, 4.78, 3.89, 0.51, wood);
  box(x, 0.36, 0.69, 4.4, 7.9, 0.63, wood);
  box(x, 0.61, 1.04, 3.91, 7.27, 0.22, black);
  box(x, 1.31, 1.18, 3.44, 6.17, 0.15, 0x283033);
  box(x + 1.39, 3.21, 1.36, 0.11, 1.32, 0.19, brass);
  awning((a, b, c, ...args) => box(a, b, c + 0.64, ...args), x, 4.89);
  // Lettering on this angled face cannot use the flat wall atlas.
  const letters = {
    G: "40301001051636454323",
    r: "0206 04133242",
    i: "2226 2021",
    l: "2026",
    "&": "46220110202103153644",
    B: "06003041423344453606 0333",
    a: "0212324346 4404153645",
  };
  let dx = -3.57;
  for (const ch of "Grill & Bar") {
    if (ch !== " ")
      for (const path of letters[ch].split(" ")) {
        for (let j = 2; j < path.length; j += 2) {
          const p = (k) => [x + dx + Number(path[k]) * 0.125, 14.08 - Number(path[k + 1]) * 0.211];
          line(box, p(j - 2), p(j), 0.68, 0.089, gold);
        }
      }
    dx += ch === " " ? 0.48 : 0.746;
  }
  // Return to the dark side wall toward the parking area along Rice Street.
  pen.box(-7.5, 11.75, -11.82, 0.91, 3.53, 7.7, navy);
  pen.box(-7.5, 15.24, -11.82, 1.02, 0.22, 7.7, brass);
  pen.box(-7.78, 0.4, -13.19, 0.64, 11.4, 4.66, navy);
}
function franks({ fine }, { box, glass, sign }) {
  box(29.18, 11.71, 0.31, 58.42, 2.81, 0.78, navy);
  box(29.19, 14.43, 0.53, 58.47, 0.22, 1.04, brass);
  for (let i = 0; i < 6; i++) {
    const x = 5.39 + i * 9.39;
    pier(box, x - 4.69, 1.63);
    box(x, 3.31, 0.13, 4.59, 4.67, 0.34, wood);
    glass(x, 3.53, 0.38, 4.12, 4.25, 2, 0.564 + i * 0.017);
    box(x, 3.11, 0.45, 4.91, 0.33, 0.93, 0x653b2d);
    box(x, 7.94, 0.26, 4.88, 0.68, 0.46, 0x68372a);
    if (fine) for (let j = -2; j <= 2; j++) box(x + j * 0.85, 7.93, 0.51, 0.038, 0.7, 0.05, 0xa37459);
    awning(box, x, 5.03);
    if (fine) {
      const table = x + 3.65;
      box(table, 2.34, 2.14, 1.92, 0.15, 1.8, wood);
      box(table, 0.37, 2.14, 0.15, 1.98, 0.16, black);
      box(table, 0.37, 2.14, 1.23, 0.09, 0.85, black);
      for (const side of [-1, 1]) {
        box(table + 1.18 * side, 1.5, 2.14, 1.37, 0.14, 1.49, 0x856b50);
        box(table + 1.79 * side, 1.63, 2.14, 0.11, 1.84, 1.5, 0x856b50);
        for (const t of [-1, 1]) box(table + 1.33 * side, 0.41, 2.14 + t * 0.68, 0.093, 1.17, 0.085, black);
      }
      box(x, 0.39, 3.55, 5.18, 1.91, 1.64, navy);
      box(x, 2.26, 3.55, 5.27, 0.13, 1.69, brass);
      box(x, 2.32, 3.55, 4.92, 0.16, 1.46, 0x375029);
      for (let j = -3; j <= 3; j++)
        box(
          x + j * 0.67,
          2.45,
          3.53,
          0.72,
          0.16 + 0.29 * Math.abs(Math.cos(j + i)),
          0.93,
          j % 3 ? 0x72934a : 0xd06b33,
        );
    }
  }
  script(box, 29, 12.26, 0.83, 0.586);

  profile(box, main, 13.37);
  box(75.97, 11.63, 0.29, 36.6, 2.83, 0.85, navy);
  script(box, 75.8, 16.34, 0.53, 1.09);
  if (fine)
    for (let n = -2; n <= 2; n++) {
      const x = 75.8 + 2 * n;
      box(x, 19.97, 0.91, 0.09, 0.092, 1.65, black);
      box(x, 19.81, 1.73, 0.31, 0.24, 0.34, black);
    }
  sign(75.75, 14.11, 1.12, 14.1, 2.25, "STEAKHOUSE", null, gold);
  sign(86.52, 14.46, 1.12, 6.02, 1.28, "EST. 1938", null, gold);
  mainDoor({ box, glass, sign }, fine);
  riceDoor({ box });
}

export function restaurant(f, pen, shops) {
  if (f.front && shops && f.w > 89) franks(f, pen);
  else if (!f.front && f.w < 30) {
    pen.box(f.w / 2, 0.33, 0.15, f.w, 14.2, 0.4, navy);
    pen.box(f.w / 2, 14.45, 0.25, f.w, 0.18, 0.65, brass);
  }
  // Suppress default residential windows on the extra two parallel planes.
}

// Two different neighbors. 2322 abuts the restaurant. Across Rice Street,
// 2298–2304 is a low commercial addition in front of a mansard house.
export function wineBar({ w, h, fine }, { box, glass, sign }) {
  const cream = 0xebe9db,
    stone = 0xb99b72;
  // Street-facing pairs under the photographed heavy white cornice.
  for (let i = 0; i < 7; i++) {
    const x = (w * (i + 0.5)) / 7;
    box(x, 16.4, 0.18, 5.33, 7.59, 0.48, cream);
    for (const k of [-1, 1]) {
      glass(x + 1.23 * k, 16.64, 0.45, 2.31, 7.11, 1, 0.665);
      box(x + 1.23 * k, 20.1, 0.55, 2.51, 0.17, 0.16, cream);
    }
    box(x, 16.06, 0.31, 5.61, 0.39, 0.82, stone);
  }
  box(w / 2, h - 0.95, 0.35, w, 0.87, 0.9, cream);
  box(w / 2, h - 0.51, 0.62, w + 0.15, 0.55, 1.24, cream);
  box(w / 2, 13.63, 0.29, w, 0.67, 0.68, stone);
  box(w / 2, 10.61, 0.13, w, 2.96, 0.47, 0x875044);
  for (const [x, width] of [
    [9.46, 17.38],
    [24.73, 7.99],
    [36.47, 12.44],
    [50.39, 12.48],
  ]) {
    const stair = x === 24.73,
      entrance = stair ? x : x + width * 0.34;
    box(x, 0.38, 0.17, width, 10.28, 0.54, black);
    if (!stair) {
      for (let j = 0; j < 3; j++) {
        const u = x - width * 0.36 + j * width * 0.22;
        glass(u, 1.83, 0.54, width * 0.22 - 0.13, 8.32, 2, x < 20 ? 0.58 : 0.81);
        box(u, 8.24, 0.65, width * 0.22, 0.13, 0.22, black);
      }
      box(x - width * 0.14, 0.41, 0.57, width * 0.67, 1.4, 0.21, 0x404436);
    }
    if (stair) {
      for (const s of [-1, 1]) glass(entrance + s * 2.67, 1.85, 0.52, 1.42, 7.97, 4, 0.32);
    }
    glass(entrance, 0.59, 0.53, stair ? 3.64 : width * 0.26, 9.51, 3, 0.72);
    box(entrance, 8.21, 0.68, width * 0.27, 0.19, 0.2, black);
    if (fine) box(entrance + 0.44, 2.94, 0.72, 0.081, 2, 0.09, brass);
  }
  sign(24.72, 8.38, 0.76, 3.2, 1.56, "2322", null, chalk);
  // The license record puts the wine bar in the southernmost unit.
  sign(7.15, 5.91, 0.71, 8.04, 1.65, "Zusammen", null, chalk);
}

export function riceShops({ w, h, fine }, { box, glass, sign }) {
  const scale = w / 81.66,
    cream = 0xe7e6df,
    red = 0xbc3528;
  box(w / 2, 9.76, 0.66, w, h - 9.76, 1.46, cream);
  for (let i = 0; i < 7; i++) box(w / 2, 10.13 + i * 0.52, 1.41, w, 0.057, 0.063, 0xbcb6ab);
  box(w / 2, h - 0.31, 0.83, w, 0.37, 1.78, 0x433c38);
  box(w / 2, 9.66, 0.72, w, 0.15, 1.79, 0x862921);
  for (const [i, center] of [9.4, 28.4, 49.6, 71.04].entries()) {
    const cx = center * scale,
      a = cx - (i < 2 ? 9 : 10) * scale,
      b = cx + (i < 2 ? 9 : 10) * scale;
    const d = i === 3 ? b - 2.08 * scale : cx;
    const tint = i === 3 ? cream : 0x753f31;
    box(cx, 0.43, 0.11, b - a, 9.26, 0.31, tint);
    box(cx, 1.67, 0.34, b - a, 7.97, 0.22, 0xbbbbb6);
    for (const [lo, hi] of [
      [a + 0.33, d - 2.06],
      [d + 2.06, b - 0.31],
    ]) {
      if (hi - lo < 1) continue;
      const n = i === 3 ? 4 : 2;
      const step = (hi - lo) / n;
      for (let j = 0; j < n; j++) {
        const x = lo + (j + 0.5) * step;
        glass(x, 1.86, 0.51, step - 0.12, 7.68, 2, i === 3 ? 0.144 : 0.183);
      }
      if (i === 3) {
        for (const x of [lo + 0.19, hi - 0.19]) box(x, 2.16, 0.57, 0.09, 7.04, 0.08, red);
        for (const y of [2.15, 9.16]) box((lo + hi) / 2, y, 0.58, hi - lo - 0.35, 0.091, 0.08, red);
      } else box((lo + hi) / 2, 5.56, 0.64, hi - lo, 0.17, 0.22, cream);
    }
    glass(d, 0.54, 0.47, 3.64, 8.95, 3, 0.256);
    box(d, 7.82, 0.62, 3.82, 0.19, 0.29, cream);
    box(d + 1.44, 3.25, 0.63, 0.11, 1.44, 0.17, brass);
    box(a, 0.41, 0.41, 0.72, 9.29, 0.8, tint);
    if (i < 2) sign(d, 8.24, 0.67, 3.21, 1.13, String(2298 + i * 2), null, chalk);
  }
  box(49.3 * scale, 10.85, 1.56, 13.32, 2.07, 0.34, 0xb32266);
  sign(49.3 * scale, 10.88, 1.78, 10.74, 2.01, "RASPBERRY BERET", 0x302632, chalk);
  box(71.84 * scale, 9.95, 1.51, 11.62, 3.34, 0.2, 0xecaa68);
  sign(71.84 * scale, 10.96, 1.69, 11.41, 2.5, "momma’s", null, 0xb0262c);
  sign(71.84 * scale, 10.07, 1.69, 9.54, 1.34, "GROCERY + WINE", null, 0x352534);
  if (fine)
    for (let i = 0; i < 4; i++) {
      const x = 64.64 * scale + i * 2.03;
      box(x, 1.79, 1.61, 1.59, 0.23, 1.51, 0x368fa4);
      box(x, 1.89, 0.96, 1.54, 1.64, 0.24, 0x479fb8);
      for (const a of [-1, 1])
        for (const b of [-1, 1]) box(x + a * 0.61, 0.37, 1.61 + b * 0.49, 0.084, 1.51, 0.076, black);
    }
  // Local coordinates are measured from the 13.88-foot shop wall. These
  // sash positions sit on the distant bays, never across the low roof.
  box(63.31, 13.88, -12.79, 33.84, 18.81, 0.54, 0xd6d6d0);
  box(39.45, 13.88, -13.47, 13.6, 9.91, 0.37, 0xd6d6d0);
  box(63.31, 32.17, -12.43, 33.91, 0.56, 1.07, chalk);
  if (fine) for (let i = 0; i < 31; i++) box(63.31, 14.37 + i * 0.57, -12.48, 33.84, 0.058, 0.086, 0xc0c0b7);
  for (const [x, z, w] of [
    [56, -10.75, 6.08],
    [71.04, -11.07, 5.31],
  ]) {
    box(x, 13.89, z, w, 9.7, 0.31, 0xd6d6d0);
    box(x, 23.46, z, w + 0.31, 0.31, 0.88, chalk);
    for (let i = 0; i < 16; i++) box(x, 14.37 + 0.57 * i, z + 0.15, w, 0.054, 0.077, 0xc0c0b7);
  }
  for (const [x, z] of [
    [36.2, -13.42],
    [39.4, -13.43],
    [42.58, -13.47],
    [56, -10.78],
    [71, -11.08],
    [77.87, -12.98],
  ]) {
    box(x, 15.58, z + 0.24, 3.14, 6.69, 0.48, chalk);
    glass(x, 15.81, z + 0.57, 2.77, 6.19, 1, 0.2);
    box(x, 18.71, z + 0.63, 2.86, 0.14, 0.13, chalk);
  }
  for (const x of [54.1, 56.64, 69.66, 72.13]) {
    box(x, 34.41, -13.57, 2.42, 4.88, 0.43, chalk);
    glass(x, 34.69, -13.32, 2.05, 4.36, 1, 0.67);
    box(x, 36.75, -13.23, 2.19, 0.16, 0.19, chalk);
  }
  for (const x of [48.43, 55.92, 70.79, 77.94]) {
    box(x, 25.21, -12.5, 3.28, 6.56, 0.99, chalk);
    glass(x, 25.45, -11.94, 2.78, 6.04, 1, 0.18);
    box(x, 28.43, -11.8, 2.96, 0.17, 0.24, chalk);
  }
}
