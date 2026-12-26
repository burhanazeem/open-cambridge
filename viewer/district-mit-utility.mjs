// The two blocks of utility buildings. Keep the different dates, shapes
// and facade rhythms legible from both Albany and Vassar Streets.
const buff = 0xc4af91,
  red = 0x994f39,
  pipe = 0x91978f,
  green = 0x455b59,
  pale = 0xd0c8b7;
const panel = 0xb4b6b3,
  trim = 0x818886,
  louver = 0x4d554f;
const utility = { use: "lab", entry: false, blank: true, roof: 0x8e8b80 };
export const utilityStudies = {
  16586: {
    ...utility,
    id: "667-7",
    name: "Building 41",
    kind: "brick",
    tone: buff,
    floors: 3,
    bearing: 146,
    frontWidth: 74.5,
    sourceHeight: 175.5,
    height: 40.6,
    peak: 54.6,
  },
  4273: {
    ...utility,
    id: "667-6",
    name: "Central Utilities Plant",
    kind: "brick",
    tone: buff,
    floors: 3,
    bearing: 146,
    frontWidth: 67.2,
  },
  16950: {
    ...utility,
    id: "667-5",
    name: "Power Plant Annex",
    kind: "brick",
    tone: red,
    floors: 2,
    bearing: 146,
    sourceHeight: 175.5,
    height: 30.4,
  },
  16949: {
    ...utility,
    id: "666-3",
    name: "Cooling tower N16",
    kind: "metal",
    tone: 0xb7af93,
    floors: 3,
    bearing: 326,
    frontWidth: 81.7,
    sourceHeight: 175.5,
    height: 52.6,
    peak: 95,
  },
  17486: {
    ...utility,
    id: "666-2",
    name: "Cooling tower N16A",
    kind: "metal",
    tone: 0x8a8c83,
    floors: 2,
    bearing: 326,
    frontWidth: 53.1,
    sourceHeight: 116.4,
    height: 33,
    peak: 58.4,
  },
  17907: {
    ...utility,
    id: "666-4",
    name: "Central Utilities Plant expansion",
    kind: "metal",
    tone: panel,
    floors: 4,
    bearing: 327,
    frontWidth: 75.6,
    roof: 0x808482,
  },
};
const near = (f) => f.dist < (f.mobile ? 173 : 305);

function industrial(f, p, x, y, w, h, nx, ny, kind = 4) {
  p.box(x, y, 0.14, w + 0.64, h + 0.46, 0.22, 0x323f3f);
  p.glass(x, y + 0.13, 0.33, w, h - 0.23, kind, 0.52);
  p.box(x, y - 0.25, 0.44, w + 0.91, 0.28, 0.97, 0x736f60);
  if (!near(f)) return;
  for (let i = 1; i < nx; i++) p.box(x + (i / nx - 0.5) * w, y, 0.42, 0.14, h, 0.21, green);
  for (let j = 1; j < ny; j++)
    p.box(x - w * 0.001, y + (j * h) / ny, 0.49, w, 0.14, 0.19, j === Math.ceil(ny / 2) ? 0x313832 : pipe);
}

function belt(f, p) {
  const { w, h } = f;
  p.box(w * 0.5, h - 0.31, 0.42, w, 0.32, 0.93, 0x9d9889);
  p.box(w * 0.5, h - 1.49, 0.33, w, 1.15, 0.79, pale);
  p.box(w * 0.5, h - 1.68, 0.26, w, 0.18, 0.52, 0x766c5b);
  p.box(w * 0.5, 0, 0.28, w, 1.58, 0.63, 0xaaa18f);
}

export function works(f, p, study) {
  // 41 has a short penthouse at the back. The 43 annex is red brick
  // between raised pale piers. Both retain their communal parcel data.
  const { w, h, front } = f;
  if (w < 4 || h < 28) return false;
  const old = f.row === 16586;
  if (old && front) {
    p.box(59.1, h - 0.16, -66.6, 29.8, study.peak - h + 0.16, 37.8, 0x909288);
    p.box(59.1, study.peak - 0.47, -66.6, 30.18, 0.47, 38.13, 0x6b736e);
    p.box(59.1, h + 2, -47.54, 19.41, 7.26, 0.41, louver);
    if (f.fine) for (let i = 0; i < 6; i++) p.box(59.1, h + 2.23 + i * 1.21, -47.26, 19.52, 0.18, 0.26, pipe);
  }
  belt(f, p);
  if (w < 10) return true;
  const n = Math.max(1, Math.round(w / (old ? 13.03 : 15.8)));
  const pitch = w / n;
  if (!old) {
    p.box(w / 2, h * 0.49, 0.31, w, 1.51, 0.69, pale);
    for (let i = 0; i <= n; i++)
      p.box(Math.max(0.54, Math.min(w - 0.54, i * pitch)), 1.34, 0.41, 1.1, h - 2.16, 0.97, pale);
  }
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * pitch;
    if (old) {
      const span = pitch * 0.57;
      industrial(f, p, x, 2.02, span * 0.93, 7.86, 4, 3);
      industrial(f, p, x, 13.17, span, 12.35, 4, 5);
      industrial(f, p, x, 30.89, span, 6.61, 4, 3, 1);
      if (near(f)) {
        p.box(x + pitch * 0.425, 1.26, 0.35, 0.74, h - 2.74, 0.83, 0xbca585);
        p.box(x + pitch * 0.39, 1.18, 0.27, 0.21, h - 2.78, 0.57, 0x786851);
      }
    } else {
      industrial(f, p, x, 1.89, pitch * 0.54, 9.84, 4, 4);
      industrial(f, p, x, 17.65, pitch * 0.54, 9.03, 4, 4, 1);
    }
  }
  return true;
}

// In the 2021 returns the upper ventilation equipment is narrow and set
// back. These bands fit its measured extent in the front face's frame.
function mechanical(f, p, study, older) {
  const x = older ? 36.9 : 25.95,
    z = older ? -96 : -57;
  const w = older ? 51.4 : 47,
    d = older ? 168 : 106;
  const roof = study.peak,
    base = study.height,
    split = older ? 68.4 : 45.91;
  p.box(x, base - 0.21, z, w, split - base + 0.21, d, louver);
  p.box(x, split, z, w + 0.38, roof - split, d + 0.44, panel);
  p.box(x, roof - 0.62, z, w + 0.87, 0.62, d + 0.91, trim);
  p.box(x, split - 0.69, z, w + 0.5, 0.76, d + 0.58, 0x858777);
  if (!near(f)) return;
  for (let j = 1; j <= 5; j++)
    p.box(x, base + ((split - base) * j) / 6, z, w + 0.15, 0.31, d + 0.19, 0x737666);
  for (let i = 0; i <= 7; i++) {
    for (const side of [-1, 1])
      p.box(x + (i / 7 - 0.5) * w, base, z + (side * d) / 2, 0.54, split - base, 0.71, pipe);
  }
  for (let i = 0; i <= 15; i++) {
    for (const side of [-1, 1])
      p.box(x + (side * w) / 2, base, z + (i / 15 - 0.5) * d, 0.62, split - base, 0.52, pipe);
  }
  for (let i = 1; i <= 3; i++) p.box(x, split + (i * (roof - split)) / 4, z, w + 0.49, 0.16, d + 0.51, trim);
}

export function coolant(f, p, study) {
  const older = f.row === 16949;
  const { w, h } = f;
  if (f.front) mechanical(f, p, study, older);
  p.box(w / 2, h - 0.53, 0.24, w, 0.52, 0.69, trim);
  p.box(w / 2, 0.02, 0.19, w, 2.11, 0.39, 0x817969);
  if (w < 19) return true;
  const y = older ? 27.04 : 19.4;
  const span = w * 0.85;
  p.box(w / 2, y, 0.17, span, 6.17, 0.36, louver);
  if (near(f)) {
    for (let i = 1; i < 8; i++) p.box(w / 2, y + 0.72 * i, 0.38, span, 0.27, 0.27, pipe);
    for (let x = w * 0.08; x < w * 0.94; x += 5.19) p.box(x, y, 0.36, 0.21, 6.15, 0.46, trim);
    if (f.fine) for (let x = 7; x < w - 1; x += 7.13) p.box(x, 1.83, 0.062, 0.078, h - 2.36, 0.128, 0x716f61);
  }
  return true;
}

function faceGrille(f, p, x, y, r) {
  const disc = (radius, offset, color) => {
    p.form(
      Array.from({ length: 24 }, (_, i) => {
        const a = (i * Math.PI) / 12;
        return [x + radius * Math.cos(a), y + radius * Math.sin(a)];
      }),
      offset,
      color,
    );
  };
  disc(r + 0.43, 0.43, 0x9a9d92);
  disc(r + 0.26, 0.47, pale);
  disc(r, 0.51, 0x323d39);
  if (near(f))
    for (let i = -7; i <= 7; i++) {
      const dy = (r * i) / 8;
      p.box(x, y + dy, 0.59, 2 * Math.sqrt(r * r - dy * dy), 0.18, 0.17, trim);
    }
  p.box(x, y - r, 0.67, 0.19, r * 2, 0.19, pale);
  p.box(x, y - 0.11, 0.69, r * 2, 0.21, 0.19, pale);
}

function cogeneration(f, p) {
  const { w, h } = f;
  const dx = w / 3;
  p.box(w / 2, h - 0.35, 0.67, w + 0.23, 0.36, 1.41, green);
  // Three circular louvres sit over the three tall glazed bays.
  p.box(w / 2, h - 0.08, -1.56, w, 9.38, 3.44, panel);
  for (let i = 0; i < 3; i++) {
    const x = (i + 0.5) * dx;
    const span = dx - 4.34;
    faceGrille(f, p, x, h + 8.41, 4.47);
    p.box(x, 0.06, 0.17, span + 0.76, h - 3.82, 0.48, 0x334a46);
    for (const side of [-1, 1]) {
      const c = x + side * span * 0.25;
      p.glass(c, 12.42, 0.57, span * 0.5 - 0.43, 28.24, 4, 0.35);
      p.glass(c, 0.73, 0.57, span * 0.5 - 0.43, 10.47, 1, 0.4);
      p.glass(c, 41.12, 0.57, span * 0.5 - 0.43, 2.46, 1, 0.4);
      if (near(f))
        for (const edge of [-1, 1]) {
          p.box(c + edge * span * 0.242, 0.52, 0.66, 0.22, 43.15, 0.42, pipe);
        }
      if (f.fine) p.box(c, 12.36, 0.67, 0.12, 28.37, 0.21, pipe);
    }
    p.box(x, 11.06, 0.77, span + 0.44, 1.21, 0.74, green);
    if (near(f))
      for (let j = 1; j < 21; j++) {
        p.box(x, 0.45 + j * 1.99, 0.78, span, 0.15, 0.26, pipe);
      }
    p.box(x + dx / 2 - 0.66, 40.45, 1.19, 0.49, 7.31, 1.52, green);
  }
}

function shutter(f, p) {
  const { w } = f;
  p.box(w / 2, 0.44, 0.14, w * 0.74, 33.16, 0.29, green);
  p.box(w / 2, 0.54, 0.31, w * 0.68, 32.42, 0.39, pale);
  if (near(f)) {
    for (let j = 1; j < 24; j++)
      p.box(w / 2, 0.55 + 1.34 * j, 0.52, w * 0.68, j % 4 ? 0.067 : 0.2, 0.13, trim);
    for (let i = 1; i < 4; i++) p.box(w / 2 + 0.17 * w * (i - 2), 0.49, 0.54, 0.13, 32.42, 0.11, trim);
  }
}

export function power(f, p) {
  const { w, h, bearing } = f;
  if (h < 28) return true;
  belt(f, p);
  if (f.front) {
    cogeneration(f, p);
  } else if (bearing > 141 && bearing < 150 && w > 25.45 && w < 26 && h < 50) {
    shutter(f, p);
  } else if (bearing > 140 && bearing < 150 && w > 72 && w < 80) {
    // Alternating masonry and upper lights on the older plant.
    for (let i = 0; i < 5; i++) {
      const x = (w * (i + 0.5)) / 5;
      industrial(f, p, x, 6.71, 8.86, 16.24, 4, 7, 1);
      industrial(f, p, x, 28.34, 8.86, 13.71, 4, 6, 1);
    }
    p.box(w / 2, 24.46, 0.42, w, 0.63, 0.96, pale);
  } else if (bearing > 140 && bearing < 150 && w > 55) {
    const n = Math.round(w / 12.1);
    for (let j = 0; j < n; j++) industrial(f, p, ((j + 0.5) * w) / n, 2.7, w / n - 2.21, 37, 3, 9, 5);
  } else if (w > 24) {
    const n = Math.ceil(w / 17);
    for (let j = 0; j < n; j++)
      industrial(f, p, ((j + 0.5) * w) / n, 7.25, (w / n) * 0.61, h * 0.53, 3, 6, 1);
  }
  return true;
}

function curtain(f, p, a, width, height) {
  const n = Math.max(1, Math.round(width / 5.14));
  const pitch = width / n;
  p.box(a + width * 0.5, 0, 0.25, width, height, 0.33, 0x2d393b);
  for (let i = 0; i < n; i++) {
    p.glass(a + pitch * (i + 0.5), 0.42, 0.43, pitch - 0.27, height - 0.81, 1, 0.37);
    if (f.fine) p.box(a + pitch * i, 0.26, 0.61, 0.19, height - 0.5, 0.45, pipe);
  }
  if (height > 15) p.box(a + width * 0.5, 10.68, 0.62, width, 0.84, 0.83, 0x263234);
}

function courses(f, p, start, end, y, bottomDepth, topDepth, bay, rails) {
  const span = end - start,
    center = (start + end) * 0.5;
  const height = bay - 0.71;
  p.box(center, y - 0.61, 0.36, span, 0.74, 0.81, 0x413f3a);
  // Each tier is translated sideways a little. The dark folded return
  // appears under the leading edge at the corner.
  const dz = topDepth - bottomDepth;
  const depth = (bottomDepth + topDepth) * 0.5;
  const turn = Math.atan2(-dz, span);
  p.box(center, y, depth * 0.5, span, height, depth, panel, 0, turn);
  p.box(center, y + 0.13, depth + 0.05, span, height - 0.22, 0.27, panel, 0, turn);
  if (!near(f)) return;
  for (let i = 1; i < 4; i++)
    p.box(center, y + (i * height) / 4, depth + 0.21, span, 0.12, 0.13, trim, 0, turn);
  for (let x = start + 5.9; x < end; x += 7.68) {
    const z = depth + dz * ((x - start) / span - 0.5);
    p.box(x, y, z + 0.18, 0.1, height, 0.12, trim);
  }
  if (rails) {
    const x = end - 1.09,
      z = depth + dz * (0.5 - 1.09 / span);
    p.box(x, y, z + 0.39, 0.94, height, 0.61, 0x913923);
    p.box(x - 0.14, y, z + 0.72, 0.37, height, 0.09, 0xbd502e);
  }
}

export function expansion(f, p) {
  const { w, h, bearing } = f;
  if (h < 30 || w < 9) return true;
  const albany = bearing > 320 && bearing < 333 && h > 55;
  const end = bearing > 219 && bearing < 240;
  const corner = f.X < 4950 && albany;
  const step = albany ? 3 : 0;
  const rows = h > 58 ? 3 : 2,
    band = (h - 11.6) / rows;
  p.box(w / 2, 0, 0.13, w, 12.83, 0.29, 0x4a4440);
  if (corner) curtain(f, p, w - 28, 28, 11.62 + band);
  else if (end && w > 66) curtain(f, p, 0, 8.6, 11.62 + band);
  else if (w > 35) curtain(f, p, 1, w - 2, 11.46);
  for (let i = 0; i < rows; i++) {
    const a = end && w > 66 && i === 0 ? 8.6 : 0;
    const b = corner && i === 0 ? w - 28 : w;
    const n = albany && w > 67 ? 2 : 1;
    for (let k = 0; k < n; k++) {
      const u = a + ((b - a) * k) / n,
        v = a + ((b - a) * (k + 1)) / n;
      courses(
        f,
        p,
        u,
        v,
        11.6 + band * i,
        0.67 + step * 0.18 * i,
        1.63 + step * 0.16 * i,
        band,
        albany && v - u > 18,
      );
    }
  }
  if (f.front) {
    p.box(w * 0.81, 9.44, 1.51, 14.76, 0.43, 3.23, 0x665d51);
    for (let i = 0; i < 2; i++) {
      const x = w * 0.81 + (i - 0.5) * 3.76;
      p.box(x, 0.25, 0.73, 3.75, 8.92, 0.26, 0x2b2b29);
      p.glass(x, 0.61, 0.91, 3.41, 7.97, 4);
      if (f.fine) p.box(x + (i ? -0.99 : 0.99), 3.1, 1.04, 0.15, 2.61, 0.17, pale);
    }
  }
}
