// Kendall / MIT southbound entrance. The 2023 model gives the exact roof
// and a handful of projections on the headhouses. It also fills the air
// underneath with a solid. This study draws only the supporting structure,
// kiosks and court. See walk/DISTRICT-KENDALL.md for what remains inferred.
const silver = 0xb4c1c6,
  satin = 0x8497a1,
  frame = 0x33424a,
  charcoal = 0x1a2026,
  white = 0xf8faf4,
  ruby = 0xbd2d36,
  halfTurn = Math.PI,
  quarter = Math.PI / 2;

// Radius-sort the perimeter of the convex canopy around its single peak.
// The points occur multiple times in the City's roof triangles. The few
// triangles below 21 feet cover the lift and the glass over the stairs.
function perimeter(f) {
  const rim = new Map();
  let peak;
  for (const tri of f.roof)
    for (const [x, y, h] of tri) {
      const local = [(x - f.X) * f.u + (y - f.Y) * f.v, (x - f.X) * f.v - (y - f.Y) * f.u, h];
      if (h > 30) peak = local;
      if (h > 26.6 && h < 26.8) rim.set(x + "," + y, local);
    }
  if (!peak || rim.size !== 23) return;
  const angle = ([x, z]) => Math.atan2(z - peak[1], x - peak[0]);
  return [...rim.values()].sort((a, b) => angle(a) - angle(b));
}

// The FRP rim is level, with a slight lip over the flat soffit. Keep the
// narrow linear lights parallel to geographic east, clipped to its outline.
function shell(f, p, rim) {
  const level = 25.76;
  p.form(
    rim.map(([x, z]) => [x, level, z]),
    0,
    0x86959f,
    "plan",
  );
  const bands = [];
  for (let i = 0; i < rim.length; i++) {
    const [x, z, top] = rim[i],
      [u, v] = rim[(i + 1) % rim.length];
    const projection = Math.abs(x - u) > Math.abs(z - v) ? "wall" : "side";
    const facing = (v - z) / Math.hypot(u - x, v - z);
    for (const [a, b, color] of [
      [level, level + 0.13, frame],
      [level + 0.13, top - 0.14, facing > 0 ? 0xc1c9cd : 0xaebdc6],
      [top - 0.14, top, silver],
    ]) {
      p.form(
        [
          [x, a, z],
          [u, a, v],
          [u, b, v],
          [x, b, z],
        ],
        0,
        color,
        projection,
      );
    }
    for (let j = 0; j < 70; j++) {
      const d = -2.24 * j,
        y0 = f.v * x - f.u * z,
        y1 = f.v * u - f.u * v;
      if (d > y0 === d > y1) continue;
      const a = (d - y0) / (y1 - y0);
      (bands[j] ??= []).push([x + a * (u - x), z + a * (v - z)]);
    }
  }
  for (const [i, band] of bands.entries()) {
    if (!band || band.length !== 2) continue;
    const [[x, z], [u, v]] = band,
      w = Math.hypot(u - x, v - z) - 0.96;
    if (w < 0.4) continue;
    const run = (h, tone, d, length) =>
      p.box((x + u) / 2, h, (z + v) / 2, length, 0.046, d, tone, 0, Math.atan2(z - v, u - x));
    run(level - 0.042, i % 3 === 0 ? 0x637680 : 0x9aa8b1, 0.49, w);
    if (f.fine) run(level - 0.08, i % 11 < 6 ? 0xffedd9 : 0xdbeffc, 0.12, w * 0.95);
  }
}

// Estimated irregular column centers in the Main Street frame. The 24
// shafts have foot sleeves and fine, flush collars just below the shell.
const supports = [
  [-13.19, -13.5],
  [-13.2, -31],
  [2.1, -36],
  [-12.68, -46.5],
  [3.7, -40],
  [-7.7, -39.6],
  [-4.8, -49.3],
  [9.39, -50.1],
  [1.81, -57.35],
  [14.69, -59.7],
  [-0.26, -68.7],
  [8.65, -64.8],
  [18.18, -71.65],
  [-10.15, -80.15],
  [1.63, -77.5],
  [19.83, -84],
  [-6.42, -90.2],
  [21.04, -96.34],
  [-0.05, -103.17],
  [20.6, -109.34],
  [8.38, -121.1],
  [20.9, -125.71],
  [13.91, -133.5],
  [20.6, -144.11],
];
function steel({ column }, fine) {
  for (const [x, z] of supports) {
    column(x, -0.2, z, 0.47, 25.99, silver);
    if (fine) {
      column(x, -0.2, z, 0.57, 0.98, satin);
      column(x, 25.45, z, 0.67, 0.29, silver);
    }
  }
}

function sign(p, x, y, z, w, face) {
  const front = face === 0 ? 1 : -1;
  p.box(x, y, z, w, 2.16, 0.21, charcoal);
  p.sign(x, y + 0.74, z + 0.113 * front, w - 0.12, 1.36, "KENDALL / MIT", null, white, face);
  p.box(x, y + 0.045, z + 0.109 * front, w - 0.08, 0.66, 0.03, ruby);
  p.sign(
    x,
    y + 0.046,
    z + 0.145 * front,
    w - 0.28,
    0.65,
    "RED LINE   •   ASHMONT / BRAINTREE",
    null,
    white,
    face,
  );
}

// The Main entrance has a sloping glass hood. The campus opening faces
// back along its own parallel axis. Suggest descending rails behind the
// threshold without cutting stairs or tunnels into the terrain.
function entrance(p, x, z, d, width, depth, high, low, fine) {
  const slope = (low - high) / depth,
    left = x - width / 2,
    right = x + width / 2;
  const face = d < 0 ? 0 : halfTurn;
  const at = (s) => z + d * s;
  const beam = (u, a, b, t, h, thick, w, hex) => {
    const len = Math.hypot(b - a, h - t);
    p.box(
      u,
      (t + h - thick) / 2,
      at((a + b) / 2),
      len,
      thick,
      w,
      hex,
      Math.atan2(h - t, b - a),
      -d * quarter,
    );
  };
  p.box(x, -0.2, at(depth - 0.16), width, low - 0.08, 0.32, frame);
  p.box(x, -0.2, at(depth / 2), width, 0.63, depth, 0x464e53);
  p.box(x, 0.433, at(0.52), width - 0.22, 0.05, 0.92, 0xe2be67);
  const n = 6;
  for (let i = 0; i < n; i++) {
    const a = (depth * i) / n,
      b = a + depth / n;
    const y = high + a * slope,
      h = high + b * slope;
    beam(x, a, b, y - 0.18, h - 0.18, 0.24, width, i % 2 ? 0x738f99 : 0x64818e);
    p.box(x, h - 0.39, at(b), width, 0.39, 0.16, silver);
    for (const side of [left, right]) {
      p.box(side, 0.05, at(a), 0.22, y - 0.24, 0.22, satin);
      // Separate planes retain the gradually descending upper edges.
      p.form(
        [
          [side, 0.55, at(a)],
          [side, 0.55, at(b)],
          [side, h - 0.31, at(b)],
          [side, y - 0.31, at(a)],
        ],
        0,
        i % 2 ? 0x465e6a : 0x4d6977,
        "side",
      );
      const q = side > x ? 1 : -1;
      p.glass(side + q * 0.054, 1.54, at((a + b) / 2), b - a - 0.11, h - 1.98, 5, 0.65, q * quarter);
      if (fine) p.box(side + q * 0.083, h - 0.48, at((a + b) / 2), 0.083, 0.1, b - a, silver);
    }
  }
  for (const side of [left, right]) {
    beam(side, 0, depth, high - 0.25, low - 0.25, 0.51, 0.41, silver);
    p.box(side, -0.2, at(depth / 2), 0.4, 1.74, depth, satin);
    p.box(side, 1.5, at(depth / 2), 0.48, 0.11, depth, silver);
    if (fine) p.box(side, 3.61, at(depth / 2), 0.28, 0.099, depth, silver);
  }
  p.box(x, high - 0.52, z, width + 0.41, 0.54, 0.47, silver);
  for (let i = -1; i <= 1; i++) {
    p.glass(x + (i * width) / 3, 1.54, at(depth + 0.06), width / 3 - 0.11, low - 2, 5, 0.49, face + halfTurn);
    p.box(x + (i * width) / 3 - width / 6, 0, at(depth), 0.18, low, 0.18, silver);
  }
  p.box(x, -0.2, at(depth), width, 1.13, 0.19, satin);
  if (fine) {
    for (let i = 0; i < 17; i++) {
      const tile = i < 3 ? 0x777d7c : i < 6 ? 0x565c5e : i < 9 ? 0x414449 : i < 13 ? 0x23272d : 0x161d21;
      p.box(x, 0.432, at(1.46 + i * 0.94), width - 0.45, 0.014, 0.94, tile);
      if (i < 9) p.box(x, 0.448, at(1.91 + i * 0.94), width - 0.45, 0.022, 0.087, 0xa8abad);
    }
    p.box(x, 0.39, at((depth + 17) / 2), width - 0.6, 0.055, depth - 17, 0x161d21);
    p.box(x, 0.32, at(depth - 0.48), width - 0.56, low - 0.81, 0.45, 0x1a2026);
  }
  for (const f of [0.12, 0.5, 0.88]) {
    const u = left + width * f;
    beam(u, 0, depth, high - 0.42, low - 0.42, 0.21, 0.17, frame);
    if (fine) beam(u, 1, depth - 0.4, high - 0.62, low - 0.62, 0.11, 0.15, 0xfff6e2);
    beam(u, 0.7, 3.9, 3.52, 3.52, 0.14, 0.14, silver);
    beam(u, 3.9, 10, 3.52, 0.425, 0.14, 0.14, silver);
    for (const a of [1, 3.9, 7.4]) {
      p.column(u, 0.33, at(a), 0.124, a < 4 ? 3.15 : 1.42, silver);
    }
  }

  sign(p, x, high - 2.53, at(-0.08), width, face);
}

function elevator(p, fine) {
  const x = -10.15,
    z = -62.9,
    w = 11.66,
    d = 19.86;
  p.box(x, -0.2, z, w, 20.41, d, 0x47616c);
  for (const q of [-1, 1]) {
    const end = z + (q * d) / 2;
    for (let i = -1; i <= 1; i++) {
      p.glass(x + (i * w) / 3, 0.88, end + q * 0.05, w / 3 - 0.18, 18.75, 5, 0.6, q < 0 ? halfTurn : 0);
      p.box(x + (i * w) / 3 - w / 6, 0.41, end, 0.19, 19.5, 0.43, silver);
    }
    const u = x + (q * w) / 2;
    for (let i = 0; i <= 4; i++) p.box(u, 0, z + (i / 4 - 0.5) * d, 0.36, 20, 0.2, silver);
    for (let i = 0; i < 4; i++)
      p.glass(u + q * 0.073, 0.61, z + ((i + 0.5) / 4 - 0.5) * d, d / 4 - 0.13, 19.19, 5, 0.6, q * quarter);
    for (const y of [0.55, 8.2, 12.5, 16.5, 19.8]) p.box(u, y, z, 0.35, 0.19, d, silver);
    p.box(x, 0.43, end + q * 0.17, 6.4, 8, 0.25, satin);
    p.box(x, 0.48, end + q * 0.31, 5.63, 7.6, 0.07, frame);
    for (const side of [-1, 1]) p.box(x + side * 1.38, 0.52, end + q * 0.37, 2.69, 7.47, 0.09, silver);
    if (fine) {
      p.box(x, 8.09, end + q * 0.37, 5.63, 0.29, 0.2, frame);
      p.box(x, 0.52, end + q * 0.4, 0.09, 7.5, 0.095, frame);
      p.box(x + 3.48, 3.22, end + q * 0.24, 0.46, 1.14, 0.19, charcoal);
      p.box(x + 3.48, 3.72, end + q * 0.35, 0.23, 0.24, 0.12, silver);
    }
    p.sign(x, 8.46, end + q * 0.15, 8.48, 1.31, "KENDALL / MIT", charcoal, white, q < 0 ? halfTurn : 0);
  }
  p.box(x, 19.85, z, w + 0.26, 0.43, d + 0.26, silver);
}

// Low rectangular grey planters punctuate the plaza. Keep the planting
// inside the same solid footprint as the gateway.
function trough(p, x, z, w, d, fine) {
  p.box(x, -0.2, z, w - 0.26, 0.8, d - 0.26, frame);
  p.box(x, 0.54, z, w, 1.84, d, 0x636e77);
  p.box(x, 2.38, z, w + 0.07, 0.071, d + 0.07, satin);
  p.box(x, 2.46, z, w - 0.43, 0.032, d - 0.43, 0x4d4438);
  const colors = [0x587046, 0x7a954e, 0x889856, 0x4d6546, 0x798c48];
  const n = fine ? 84 : 18;
  for (let i = 0; i < n; i++) {
    const a = 2.4 * i,
      u = x + (((i * 0.7548) % 1) - 0.5) * (w - 0.66),
      v = z + (((i * 0.56984) % 1) - 0.5) * (d - 0.66),
      h = 3.04 + 0.7 * Math.sin(a) ** 2;
    for (const b of [a, a + quarter]) {
      const A = 0.52 * Math.cos(b),
        B = 0.52 * Math.sin(b);
      p.form(
        [
          [u - B * 0.47, 2.45, v + A * 0.47],
          [u + A * 0.27 - B * 0.52, h - 0.3, v + B * 0.27 + A * 0.52],
          [u + A, h, v + B],
          [u + A * 0.31 + B * 0.35, h - 0.51, v + B * 0.3 - A * 0.35],
          [u + B * 0.47, 2.45, v - A * 0.47],
        ],
        0,
        colors[i % 5],
        Math.abs(B) > 0.35 ? "side" : "wall",
      );
    }
  }
}

export function gateway(f, p) {
  if (!f.front) return true;
  if (!f.roof || Math.abs(f.bearing - 5.59) > 0.1 || Math.abs(f.w - 3.62) > 0.05 || f.base) return false;
  const rim = perimeter(f);
  if (!rim) return false;
  shell(f, p, rim);
  steel(p, f.fine);
  entrance(p, -6.31, 0.06, -1, 12.54, 26.51, 10.92, 5.52, f.fine);
  entrance(p, 9.63, -109.01, 1, 12.46, 29.2, 11.39, 5.89, f.fine);
  elevator(p, f.fine);
  trough(p, 5.7, -45.4, 3.1, 5.6, f.fine);
  trough(p, 6.2, -61.45, 7.9, 3.24, f.fine);
  trough(p, 14.2, -123.1, 3.2, 7.8, f.fine);
  // The narrow service blade beside the Main Street stair is discernible
  // in the model at 8.96 feet. Its panel rhythm and trim are interpretive.
  p.box(1.67, -0.2, -16.62, 3.34, 9.11, 33.24, satin);
  for (let i = 0; i < 7; i++) p.glass(3.396, 1.25, -2.45 - i * 4.72, 4.61, 7.23, 5, 0.46, quarter);
  p.box(1.67, 8.64, -16.62, 3.46, 0.34, 33.42, silver);
  p.box(1.67, 0.64, 0.03, 2.74, 7.55, 0.08, frame);
  p.glass(1.67, 1.22, 0.16, 2.47, 6.8, 4);
  for (let i = 0; i <= 7; i++) p.box(3.37, 0, -0.09 - i * 4.72, 0.13, 8.85, 0.09, silver);
  p.sign(3.548, 5.21, -7.53, 11.5, 1.88, "KENDALL / MIT", charcoal, white, quarter);
  p.box(3.461, 4.79, -7.53, 0.16, 0.42, 11.5, ruby);
  // Main walk meets the court at the north end. The footprint remains
  // solid for collision even where the canopy is visually open.
  p.apron(
    [
      [-30.2, 3.67],
      [-12.84, 2.08],
      [28.6, 2.18],
      [38, 6],
      [41.5, -153],
      [41.5, -159.2],
      [-22.7, -159.2],
      [-30.2, -94.5],
    ],
    0xd9dce0,
  );
  return true;
}
