import { surface, roofSeams } from "./district-mit-roofs.mjs";

export const athleticsStudies = {
  4006: {
    id: "708-20",
    name: "Zesiger Sports and Fitness Center",
    kind: "stone",
    tone: 0xd3ccbb,
    use: "civic",
    floors: 3,
    bearing: 155,
    frontWidth: 54,
    blank: true,
    upper: true,
    section: true,
    roof: 0xaca89f,
  },
  16574: {
    id: "708-21",
    name: "Johnson Athletics Center",
    kind: "brick",
    tone: 0xac5841,
    use: "civic",
    floors: 2,
    bearing: 246,
    blank: true,
    roof: 0xa7a29d,
  },
  17819: {
    id: "708-16",
    name: "J.B. Carr Indoor Tennis Facility",
    kind: "stucco",
    tone: 0xd8dbdd,
    use: "civic",
    floors: 1,
    bearing: 336,
    minH: 1,
    seams: true,
    roof: 0xe2e7eb,
    blank: true,
  },
};

const frame = 0x616664,
  stone = 0xdbd6c7,
  dark = 0x363e40;

function niche({ w, X, Y, u, v, fine }, p, base) {
  // The arcade grows progressively deeper towards the entry nearest W34.
  // Parameter along the four measured chords of the curved south face.
  const bays = Math.max(1, Math.round(w / 17.6)),
    pitch = w / bays;
  for (let i = 0; i < bays; i++) {
    const x = pitch * (i + 0.5);
    const s = (X + x * u - 4368.7) * 0.86 + (Y + x * v + 7145.6) * 0.51;
    const door = s < 53,
      depth = Math.max(0, 1 - s / 268);
    const recess = pitch * (0.47 + depth * 0.36);
    const lip = 0.46 + depth * 1.18;
    const top = base - 1.36;
    p.box(x, 0.24, 0.14, recess, top - 0.23, 0.26, door ? dark : 0x807a6e);
    if (door) {
      const bay = recess / 4;
      for (let j = 0; j < 4; j++) {
        const px = x + (j - 1.5) * bay;
        p.glass(px, 0.48, 0.35, bay - 0.14, 8.21, 5, 0.2);
        p.box(px - bay / 2, 0.41, 0.38, 0.16, 8.5, 0.29, frame);
        if (j === 1 || j === 2) {
          p.box(px, 2.87, 0.72, 0.11, 2.87, 0.11, stone);
          p.box(px, 3.52, 0.66, bay * 0.78, 0.12, 0.18, frame);
        }
      }
      p.glass(x, 8.89, 0.32, recess - 0.12, top - 9.06, 5, 0.21);
      p.box(x, 8.66, 0.45, recess, 0.21, 0.32, frame);
    } else {
      p.box(x, 0.73, 0.39, recess - 0.57, top - 1.58, 0.15, 0xacaa9c);
      if (s < 132) p.glass(x, 1.02, 0.53, recess - 0.94, top - 2.18, 4, 0.44);
      else {
        const dx = recess * 0.5 - 0.32;
        p.form(
          [
            [x - dx, 0.75],
            [x - dx, top - 0.87],
            [x + dx, top - 0.87],
            [x - dx * 0.74, 0.75],
          ],
          0.53,
          0x928c7f,
        );
      }
      p.box(x, 0.54, 0.62, recess, 0.27, 0.65, 0xc2baa8);
    }
    for (let sign of [-1, 1]) {
      const pad = (pitch - recess) * 0.5;
      const px = x + sign * (recess + pad) * 0.5;
      p.box(px, 0.28, lip * 0.52, pad, base - 0.31, lip, stone);
      if (fine) p.box(px, 0.3, lip, pad, 0.42, 0.34, 0x908a80);
    }
  }
  p.box(w / 2, base - 1.4, 0.67, w + 0.19, 1.4, 1.52, stone);
  p.box(w / 2, base - 0.1, 0.92, w + 0.18, 0.23, 1.21, 0x827f78);
}

export function zesiger(f, p) {
  const { w, h, bearing, fine, base } = f;
  if (w < 3 || h < 8) return false;
  const quad = bearing > 138 && bearing < 161 && !base;
  const returnWall = bearing > 38 && bearing < 98 && h > 40 && !base;
  if (!quad && !returnWall) {
    if (!base && w > 15) p.box(w / 2, h - 0.45, 0.12, w, 0.49, 0.37, frame);
    return true;
  }
  const bottom = quad ? 13.72 : 13;
  if (quad) niche(f, p, bottom);
  else {
    const n = Math.max(1, Math.round(w / 6));
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) * w) / n;
      p.glass(x, 1.2, 0.18, w / n - 0.14, bottom - 1.36, 5, 0.26);
      p.box(x - w / n / 2, 0.3, 0.24, 0.17, bottom - 0.3, 0.43, frame);
    }
  }
  const ledge = bottom + 5.85;
  const panes = Math.max(1, Math.round(w / 5.68)),
    pitch = w / panes;
  for (let i = 0; i < panes; i++) {
    const x = (i + 0.5) * pitch;
    p.glass(x, bottom + 0.1, 0.25, pitch - 0.09, ledge - bottom - 0.21, 4, 0.42);
    p.glass(x, ledge, 0.27, pitch - 0.05, h - ledge - 0.36, 5, 0.88);
    p.box(i * pitch, bottom, 0.27, 0.123, h - bottom, 0.26, 0x7c898c);
  }
  // Even courses of grey frit soften the upper glazing. Preserve a narrow
  // dark ribbon at the sill, where the atrium reflects the landscape.
  p.box(w / 2, ledge - 0.12, 0.31, w, 0.26, 0.49, frame);
  const count = fine && !f.mobile ? 48 : 19;
  const step = (h - ledge) / count;
  for (let i = 1; i < count; i++) {
    const y = ledge + step * i;
    p.box(w / 2, y, 0.39, w, step * 0.27, 0.068, i % 4 ? 0x94a3ac : 0x8d9ba2);
  }
  p.box(w / 2, h - 0.42, 0.23, w, 0.47, 0.59, 0xb0b3b2);
  return true;
}

export function johnson(f, p) {
  const { w, h, bearing, fine, front } = f;
  if (w < 3 || h < 8) return false;
  p.box(w / 2, h - 0.37, 0.09, w, 0.44, 0.32, 0x838179);
  p.box(w / 2, 0.03, 0.11, w, 0.73, 0.37, 0x87867e);
  if (w < 28) return true;
  // The field face is almost entirely brick. Keep the shadowed opening
  // along the track low and broad, with a few full-height brick piers.
  if (front || (bearing > 150 && bearing < 165)) {
    const run = front ? w * 0.69 : w * 0.83,
      start = front ? w * 0.119 : w * 0.06;
    const bays = Math.round(run / 29);
    const width = run / bays;
    const high = front ? 14.1 : 15.1;
    p.box(start + run / 2, 0.39, 0.11, run, high, 0.19, 0x332823);
    p.box(start + run / 2, high, 0.83, run, 0.6, 1.82, 0x663c33);
    for (let i = 0; i < bays; i++) {
      const left = start + i * width;
      for (let j = 0; j < 4; j++)
        p.glass(left + ((j + 0.5) * width) / 4, 0.78, 0.28, width / 4 - 0.16, high - 1.46, 4, 0.4);
      p.box(left, 0.19, 0.66, 2.3, high, 1.33, 0x9b4f36);
      if (fine) {
        p.box(left, 0.32, 0.88, 2.43, 0.65, 1.39, 0x81766b);
        p.box(left + width / 2, 9, 0.38, width, 0.21, 0.27, dark);
      }
    }
  }
  // Restrained masonry joints leave long wall sections without windows.
  if (fine) for (let x = 17; x < w; x += 29) p.box(x, 1.01, 0.087, 0.079, h - 2.04, 0.16, 0x723c2c);
  return true;
}

export function carr(f, p) {
  if (f.h < 1) return false;
  if (f.front && f.roof && f.dist < 410) {
    // Transverse seams over the pneumatic envelope, following the measured
    // profile of the roof rather than assuming a cylindrical cross section.
    const { beam } = surface(f, p);
    roofSeams(
      f.roof,
      beam,
      f.mobile ? 16 : 10.6,
      [3874, -7651],
      [
        [0.91, 0.412],
        [-0.91, -0.412],
      ],
      0xa8b0b8,
      0.23,
    );
  }
  p.box(f.w / 2, 0.06, 0.11, f.w, 0.71, 0.36, 0x666968);
  p.box(f.w / 2, 0.85, 0.13, f.w, 0.34, 0.29, 0x9c9e9c);
  return true;
}
