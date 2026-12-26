// W79. Resolve the perforated aluminium grid in relief, with larger
// apertures laid out relative to the athletic-field elevation. The two
// roof notches are already present in the 2010 City solid.
const silver = 0xc6c8c8,
  seam = 0x727b80,
  dusk = 0x3e4448,
  bronze = 0x845f54;

// The long Vassar elevation runs about 385 feet from SW to NE.
// Coordinates are estimates in feet from the western edge. Large
// through-openings read as deep shade on the unchanged City wall.
const features = [
  [0, 33, 32, 58, "court"],
  [24, 31, 76, 83, "light"],
  [39, 52, 58, 74, "well"],
  [70, 82, 31, 50, "well"],
  [70, 135, 0, 25, "dining"],
  [171, 192, 60, 87, "copper"],
  [168, 211, 0, 18, "entry"],
  [212, 224, 40, 62, "well"],
  [228, 263, 0, 30, "court"],
  [306, 318, 35, 55, "well"],
  [335, 385, 64, 85, "court"],
];

function opening({ glass, box, column, sign, form }, f, type, x, y, w, h, at) {
  if (w < 1 || h < 1) return;
  const mid = x + w / 2;
  const skin = (z, color) => box(mid, y, z, w, h, 0.09, color);
  if (type === "court" || type === "copper") {
    const tint = type === "copper" ? 0xa67d73 : y > 35 ? 0x795f56 : 0x675e56;
    skin(0.18, tint);
    const n = Math.max(1, Math.round(w / 6));
    for (let i = 0; i < n; i++) {
      const width = w / n;
      const px = x + (i + 0.5) * width;
      box(px, y, 0.25, width - 0.09, h, 0.06, i % 3 ? tint : type === "court" ? 0x6a615b : 0x9a726a);
      if (Math.abs((i + Math.floor(at / 3)) % 5) === 2)
        glass(px, y + 0.45 * h, 0.32, Math.min(3, width * 0.71), Math.min(h * 0.22, 4.2), 4);
    }
    // Deep shadow line under the hanging portions, and a metal guard.
    box(mid, y + h * 0.76, 0.31, w, h * 0.24, 0.07, type === "court" ? 0x3c3938 : 0x664e4a);
    box(mid, y, 0.35, w, Math.min(1.9, h * 0.23), 0.14, seam);
    if (y < 1.5) {
      // Short risers stop within the reveal. Their tops are visible
      // from Vassar Street under the overhanging rooms.
      for (let i = 0; i < 6; i++)
        box(mid, y + 0.06 + i * 0.27, 2.65 - i * 0.43, w * 0.87, 0.29, 0.49, 0xa59f8d);
    }
    if (f.fine && h > 5) {
      box(mid, y + 3.29, 0.59, w, 0.13, 0.12, silver);
      for (let a = 1; a < w - 0.42; a += 3.4) box(x + a, y + 1.3, 0.58, 0.08, 2, 0.09, silver);
    }
    return;
  }
  if (type === "well" || type === "light") {
    skin(0.13, dusk);
    glass(mid, y + 0.1, 0.23, w - 0.17, h - 0.18, 5, 0.24);
    if (type === "well") {
      // Angled perimeter pieces give each light well its own profile.
      const flip = (at > 66 && at < 100) || at > 285;
      const edge = (a, b) => [x + (flip ? 1 - a : a) * w, y + b * h];
      form([edge(0, 0), edge(0.31, 0), edge(0.41, 0.6), edge(0.03, 1), edge(0, 1)], 0.33, silver);
      form([edge(1, 0), edge(0.61, 0), edge(1, 0.66)], 0.33, silver);
      box(mid, y + h * 0.53, 0.42, w * 0.61, 0.18, 0.22, seam);
    }
    return;
  }

  const entry = type === "entry";
  const panels = Math.max(1, Math.round(w / 6));
  const pitch = w / panels,
    eave = Math.min(11.8, h * 0.67);
  skin(0.14, dusk);
  for (let i = 0; i < panels; i++) {
    const px = x + (i + 0.5) * pitch;
    const door = entry && Math.abs(px - mid) < 4.91;
    glass(px, y + 0.35, 0.26, pitch - 0.21, eave - 0.61, door ? 3 : 1);
    if (h - eave > 1) glass(px, y + eave + 0.17, 0.28, pitch - 0.16, h - eave - 0.36, 4);
    box(px - pitch / 2 + 0.05, y, 0.45, 0.14, h, 0.32, seam);
    if (door) {
      box(px, y + 0.36, 0.52, 0.19, eave - 0.39, 0.36, silver);
      box(px, y + 3, 0.84, 1.37, 0.13, 0.15, silver);
    }
  }
  box(mid, y + eave - 0.14, 0.47, w, 0.27, 0.44, 0x475353);
  const depth = entry ? 4.35 : 2.65;
  box(mid, y + eave, depth * 0.5, w, 0.37, depth, entry ? 0x7b9990 : 0x8f9f9a);
  box(mid, y + eave - 0.12, depth, w, 0.65, 0.24, entry ? 0x557c73 : seam);
  if (f.fine) {
    for (let i = 0; i < panels; i++) {
      const px = x + (i + 0.5) * pitch;
      column(px, y + eave - 0.035, depth * 0.55, entry ? 1.82 : 1.34, 0.05, 0x303f40);
      box(px, y + eave + 0.45, depth * 0.78, 0.13, 1.67, 0.12, seam, 0.52);
      // Steel diagonal canopy stays run back to the face.
      box(
        px,
        y + eave + 1.72 - 0.06,
        depth * 0.5,
        Math.hypot(depth, 2.76),
        0.12,
        0.13,
        seam,
        Math.atan2(2.76, depth),
        Math.PI / 2,
      );
    }
    if (entry) sign(mid, y + eave + 1, 0.62, 5.45, 1.72, "229", 0x304149, 0xedece5);
  }
}

// Jamb hues follow broad bands near the openings. This is an artistic
// reading of the PerfCon frame, not a structural stress computation.
function jamb(x, y) {
  const d = Math.min(
    Math.hypot((x - 34) * 0.66, y - 55),
    Math.hypot(x - 229, y - 30),
    Math.hypot(x - 263, y - 30),
    Math.hypot(x - 334, y - 64),
  );
  if (d < 11) return 0xc83d22;
  if (d < 21) return 0xe6942c;
  if (d < 34) return 0xd7b83e;
  return Math.sin(x * 0.042 + y * 0.068) < -0.48 ? 0x477499 : 0x929a9f;
}

// Coalesce neighbouring solid modules into a strip. On a long ten-storey
// wall the reveals need a few hundred bars instead of four per aperture.
function bands(n, key, emit) {
  let start = 0,
    last = key(0);
  for (let i = 1; i <= n; i++) {
    const next = i === n ? null : key(i);
    if (next !== last) {
      if (last != null) emit(start, i - start, last);
      last = next;
      start = i;
    }
  }
}

export function simmons(f, p) {
  const { w, h, X, Y, u, v, bearing, fine } = f;
  if (w < 3 || h < 8) return false;
  const south = bearing > 130 && bearing < 160;
  const x0 = 0.82904 * (X - 2725.8) + 0.55919 * (Y + 7721.7);
  const xStep = 0.82904 * u + 0.55919 * v;
  const cols = Math.max(1, Math.round(w / 3.23));
  const rows = 3 * Math.max(1, Math.round(h / 10.12));
  const dx = w / cols,
    dy = h / rows;
  const wx = Math.min(1.08, dx * 0.39),
    wy = Math.min(1.05, dy * 0.39);
  const depth = fine ? 1.28 : 0.71;
  // The solid footprint does not identify the orientation of the four
  // returns across the two roof terraces. Draw their muted panel skin
  // from each adjoining south face and follow the measured notch width.
  if (south && h < 80) {
    const high = h > 67 ? 29.41 : 39.26;
    for (const x of [0, w]) {
      const inside = x === 0 ? 1 : -1;
      p.box(x + inside * 0.17, h, -27.26, 0.81, high, 54.25, 0x836b64);
      for (let i = 0; i < 8; i++) {
        const z = -3.47 - i * 6.74;
        p.box(x + inside * 0.64, h, z, 0.23, high, 6.63, i % 3 === 1 ? 0x7a6461 : 0x86716c);
        if (i % 4 === 2) p.box(x + inside * 0.81, h + high * 0.48, z, 0.19, 4.1, 3.34, 0x364246);
      }
      p.box(x + inside * 0.44, h + high, -27.26, 0.84, 0.27, 54.25, silver);
    }
  }
  const cells = new Uint8Array(cols * rows);
  if (south)
    for (const [a, b, low, high, type] of features) {
      const cut = (s) => Math.max(0, Math.min(cols, Math.round((s - x0) / (xStep * dx))));
      const ix = cut(a),
        end = cut(b);
      const iy = Math.min(rows, Math.round(low / dy)),
        top = Math.min(rows, Math.round(high / dy));
      if (ix >= end || iy >= top) continue;
      for (let j = iy; j < top; j++) cells.fill(1, j * cols + ix, j * cols + end);
      opening(p, f, type, ix * dx, iy * dy, (end - ix) * dx, (top - iy) * dy, x0 + ix * dx);
    }
  const solid = (i, j) => i >= 0 && i < cols && j >= 0 && j < rows && !cells[j * cols + i];
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      if (!solid(i, j)) continue;
      p.glass((i + 0.5) * dx, j * dy + wy * 0.43, 0.12, dx - wx * 0.84, dy - wy * 0.84, 0);
    }
  }
  if (f.dist > (f.mobile ? 290 : 415)) return true;
  for (let i = 0; i <= cols; i++) {
    const width = i === 0 || i === cols ? wx * 0.5 : wx;
    const x = Math.min(w - width / 2, Math.max(width / 2, i * dx));
    const live = (j) => solid(i - 1, j) || solid(i, j);
    bands(
      rows,
      (j) => (live(j) ? jamb(x0 + xStep * x, dy * (3 * Math.floor(j / 3) + 1.5)) : null),
      (a, n, tint) => {
        p.box(x, a * dy, depth * 0.5, width, n * dy, depth, tint);
      },
    );
    bands(
      rows,
      (j) => (live(j) ? silver : null),
      (a, n, tint) => {
        p.box(x, a * dy, depth + 0.035, width, n * dy, 0.11, i % 3 === 0 ? 0xb8bdc1 : tint);
      },
    );
  }
  for (let j = 0; j <= rows; j++) {
    const height = j === 0 || j === rows ? wy * 0.5 : wy;
    const y = Math.min(h - height, Math.max(0, j * dy - height * 0.5));
    bands(
      cols,
      (i) => (solid(i, j - 1) || solid(i, j) ? silver : null),
      (a, n, tint) => {
        const x = (a + n / 2) * dx;
        p.box(x, y, depth * 0.5, dx * n, height, depth, j % 3 ? 0x939da6 : seam);
        p.box(x, y, depth + 0.063, dx * n, height, 0.125, j % 3 ? tint : 0xbcc2c7);
      },
    );
  }
  if (fine) p.box(w / 2, h - 0.28, depth + 0.11, w, 0.28, 0.21, 0xd6d8d7);
  return true;
}
