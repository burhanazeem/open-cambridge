// MIT's west front. All dimensions are illustrated feet in the local wall
// frame. For the photos, matched planes and uncertainty see AVENUE-SOUTH.md.
const stone = 0xf3ead7,
  ledge = 0xddceba,
  shade = 0xa89881;
const metal = 0x303634,
  bronze = 0x43504b;

// W11's main door bank faces the court. The features along the street
// are roof monitors and bicycle parking. Never copy W1's dormitory bays here.
export function religiousCenter(f, { box, glass, column }) {
  const { w, h, front } = f;
  box(w / 2, 0, 0.04, w, h, 0.14, 0xd9cdad);
  box(w / 2, h - 3.82, 0.27, w + 0.24, 3.82, 0.64, 0xefe4c7);
  box(w / 2, h - 4, 0.21, w, 0.2, 0.47, 0x827966);
  box(w / 2, h - 0.18, 0.28, w + 0.29, 0.23, 0.7, 0xb7b5a6);
  box(w / 2, 0, 0.12, w, 0.86, 0.28, 0x938f82);
  if (!front && f.u > 0.8 && w > 48) {
    for (const fraction of [0.22, 0.68]) {
      const x = w * fraction;
      box(x, 0.3, 0.19, 7.9, 9.3, 0.27, 0x4e4841);
      glass(x, 0.55, 0.36, 6.46, 8.92, 4);
      for (const off of [-3.16, 0, 3.16]) box(x + off, 0.45, 0.44, 0.24, 8, 0.22, 0xe9e6df);
      for (const y of [0.5, 3.6, 8.27]) box(x, y, 0.45, 6.66, 0.26, 0.23, 0xe9e6df);
    }
  }
  if (!front || w < 76) return;
  // In the 2026 ortho two pairs of parallel rooflights run across the roof.
  // Stepped end cheeks stop light leaking under the slope on oblique views.
  for (const [x, z, span, depth] of [
    [19, -18, 16, 33],
    [67, -14, 13, 22],
    [21, -78, 14, 30],
    [42, -78, 14, 30],
  ]) {
    const rise = 7.3,
      pitch = Math.atan2(rise, span);
    box(x, h + rise / 2 - 0.18, z, Math.hypot(span, rise), 0.39, depth, 0x657c88, pitch);
    box(x + span / 2 - 0.1, h - 0.12, z, 0.41, rise + 0.24, depth, 0xcfc5a5);
    for (const edge of [-1, 1]) {
      const side = z + edge * (depth / 2 - 0.15);
      for (let i = 0; i < 12; i++)
        box(
          x + span * ((i + 0.5) / 12 - 0.5),
          h - 0.08,
          side,
          span / 12 + 0.04,
          (rise * (i + 0.5)) / 12,
          0.34,
          0xd9cead,
        );
      box(x, h + rise / 2 - 0.18, side, Math.hypot(span, rise) + 0.33, 0.48, 0.48, 0xe9dec3, pitch);
    }
    for (let j = 1; j < 5; j++)
      box(x, h + rise / 2 + 0.025, z + (j / 5 - 0.5) * depth, Math.hypot(span, rise), 0.08, 0.115, 0xadafa6, pitch);
  }
  // Long bank of short hoops off the sidewalk, below the blank front.
  for (let i = 0; i < 16; i++) {
    const x = 5 + i * 4.45;
    for (const z of [1.36, 3.59]) column(x, 0.31, z, 0.146, 2.54, 0x717879);
    box(x, 2.77, 2.48, 0.15, 0.16, 2.26, 0x85827b);
  }
}

export function leeBuilding({ w, h, front, fine }, { box, glass }) {
  const n = Math.max(1, Math.round(w / 23));
  box(w / 2, 0, 0.08, w, h, 0.24, 0xe3dac8);
  const span = w / n,
    bw = span - Math.min(4.6, span * 0.18),
    level = (h - 4) / 5;
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * span;
    for (let k = 0; k < 5; k++) {
      const y = k * level + 4,
        wh = k ? level * 0.66 : level * 0.82;
      box(x, y - 0.23, 0.24, bw + 0.5, wh + 0.42, 0.38, 0x403f3c);
      glass(x, y, 0.46, bw, wh, 4);
      const lights = Math.max(2, Math.round(bw / 2.8));
      for (let m = 1; m < lights; m++) box(x + bw * (m / lights - 0.5), y, 0.61, 0.16, wh, 0.37, metal);
      if (fine) box(x, y - 0.34, 0.53, bw + 0.36, 0.18, 0.66, 0xbdb6a7);
    }
  }
  box(w / 2, h - 0.42, 0.35, w, 0.45, 0.88, 0xece2d0);
  if (front && w > 30) {
    for (let j = 0; j < 7; j++) box(w / 2, 0, 1.2 + j * 1.3, w, 4 - j * 0.55, 1.36, 0x968e7d);
    for (const dx of [-3.2, 0, 3.2]) box(w / 2 + dx, 4, 0.87, 0.25, 8.7, 0.46, bronze);
    box(w / 2, 12.7, 0.81, 6.76, 0.27, 0.48, bronze);
  }
}

// Tall divided lights under a separate clerestory. A narrow service joint
// between planes is dressed as a return, not as an unrelated brick tenement.
export function bosworth(f, p) {
  const { w, h, row, front, fine } = f,
    { box, glass, sign } = p;
  if (w < 10) {
    box(w / 2, 0, 0.34, w, h, 0.96, ledge);
    for (const y of [9.1, h - 17, h - 9, h - 1]) box(w / 2, y, 0.43, w, 0.68, 1.15, stone);
    return;
  }
  const count = Math.max(1, Math.round(w / 14.7)),
    bay = w / count;
  const cap = h - 17.5,
    base = 9.84,
    lintel = cap - 11.5;
  const name =
    row === 17064 && front && w > 100
      ? "SCHOOL OF ARCHITECTVRE"
      : row === 17065 && front && w > 90
        ? "SCHOOL OF ENGINEERING"
        : "";
  box(w / 2, 0.12, 0.24, w, base - 0.12, 0.78, ledge);
  box(w / 2, base - 0.74, 0.49, w, 0.61, 1.28, stone);
  for (let i = 0; i < count; i++) {
    const x = (i + 0.5) * bay;
    const width = bay * 0.62,
      high = lintel - base;
    box(x, base - 0.1, 0.11, width + 1.14, cap - base, 0.42, shade);
    glass(x, base, 0.35, width, high, 1);
    for (let j = 0; j <= 4; j++)
      box(x + width * (j / 4 - 0.5), base, 0.44, j % 2 ? 0.105 : 0.192, high, 0.24, bronze);
    for (let j = 0; j <= 10; j++) {
      if (!fine && j % 2) continue;
      box(x, base + (j * high) / 10, 0.48, width, j % 5 ? 0.103 : 0.28, 0.21, bronze);
    }
    box(x, lintel, 0.48, width + 0.97, 4.14, 0.61, ledge);
    box(x, lintel, 0.74, width + 0.86, 0.38, 0.66, stone);
    box(x, lintel + 3.78, 0.71, width + 0.94, 0.29, 0.7, stone);
    const upper = width * 0.82;
    glass(x, lintel + 4.24, 0.39, upper, cap - lintel - 4.25, 1);
    for (let j = 0; j <= 3; j++)
      box(x + upper * (j / 3 - 0.5), lintel + 4.14, 0.56, 0.17, cap - lintel - 4.16, 0.22, bronze);
    box(x, lintel + 8.31, 0.53, upper, 0.17, 0.36, bronze);
    if (fine) {
      for (let j = 0; j < 5; j++) box(x, 1.48 + j * 1.61, 0.65, bay - 0.05, 0.045, 0.085, shade);
      for (let j = 0; j < 4; j++) box(x + width * (j / 4 - 0.375), 1.53, 0.69, width * 0.213, 3.76, 0.18, metal);
    }
  }
  for (let j = 0; j <= count; j++) {
    const end = j === 0 || j === count,
      width = bay * (end ? 0.144 : 0.263);
    const x = j * bay + ((j === 0 ? 1 : j === count ? -1 : 0) * width) / 2;
    box(x, base - 0.12, 0.66, width, cap - base + 1, 1.67, stone);
    for (const y of [base, cap - 1.14, cap - 0.34]) box(x, y, 0.74, width + 0.48, 0.58, 2.12, ledge);
  }
  box(w / 2, cap, 0.73, w, h - cap, 1.49, 0xe8ddc6);
  for (const [y, depth, t] of [
    [cap, 2.04, 1.1],
    [cap + 1.48, 2.28, 0.5],
    [cap + 6.46, 2.7, 0.44],
    [cap + 7.8, 3.8, 0.94],
    [cap + 9, 3.99, 0.49],
    [h - 0.74, 1.99, 0.69],
  ]) {
    box(w / 2, y, depth / 2, w + 0.25, t, depth, stone);
  }
  if (fine) for (let i = 1; i < w / 1.55; i++) box(i * 1.55, cap + 6.9, 2.37, 0.64, 0.9, 1.44, ledge);
  if (name)
    sign(row === 17064 ? w * 0.59 : w * 0.45, cap + 2.09, 1.57, Math.min(58, w * 0.77), 4.12, name, null, 0x82715b);
}

// A second row of canopy behind the municipal street trees appears in the
// 2026 orthophotography. These are illustrative crown centers on campus.
// Draw only the inexpensive canopy variant, with no edits to the tree file.
const campusGrove = [
  [4915, -6626, 21],
  [4941, -6664, 24],
  [4963, -6697, 20],
  [4987, -6735, 23],
  [5005, -6771, 21],
  [5082, -6909, 19],
  [5099, -6944, 23],
  [5120, -6981, 21],
  [5135, -7019, 20],
  [5152, -7055, 25],
  [5169, -7094, 19],
  [5191, -7145, 21],
  [5204, -7176, 22],
  [4968, -6951, 22],
  [4988, -7006, 20],
  [5016, -7067, 18],
];

export function campusCanopy(flora, x, y, compact) {
  for (const [east, north, scale] of campusGrove)
    if (Math.hypot(east - x, north - y) < (compact ? 456 : 705)) flora.tree(east, -north, scale, true);
}
