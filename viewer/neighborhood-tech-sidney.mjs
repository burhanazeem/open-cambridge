// Sidney Street from Green to the two linked laboratory buildings.
import { near, sash, portal, faces, iron, cement, shutter } from "./neighborhood-tech-detail.mjs";

const zinc = 0x969fa2,
  silver = 0xbac0c1,
  slate = 0x434e55;
const stone = 0xd4b89a,
  bronze = 0x54433c,
  cherry = 0x743b36,
  coal = 0x32333a;
const park = (id, name, tone, kind, use, floors, bearing, frontWidth, fields = {}) => ({
  id,
  name,
  tone,
  kind,
  use,
  floors,
  bearing,
  frontWidth,
  upper: true,
  section: true,
  blank: true,
  roof: 0x858283,
  ...fields,
});
export const sidney = {
  17168: park("662-7", "Le Méridien Boston Cambridge", 0x844338, "brick", "hotel", 8, 354.6, 19.5, {
    crown: [107.5, 0x776962, "metal"],
  }),
  14058: park("652-2", "Loft 23", 0x86a99c, "metal", "residential", 4, 128.5, 165.6),
  14041: park("665-5", "45 Sidney Street", 0x9b6354, "brick", "lab", 5, 128.4, 103.4, {
    crown: [73.7, zinc, "metal"],
  }),
  4327: park("665-19", "75 Sidney Street", 0x986052, "brick", "lab", 5, 128.7, 103.3, {
    crown: [72, zinc, "metal"],
  }),
};

function roofScreen(f, p) {
  const { w, h } = f;
  if (w < 10 || !near(f)) return true;
  const n = Math.round(w / 10.6);
  p.box(w / 2, h - 0.61, 0.17, w, 0.51, 0.56, slate);
  for (let i = 0; i < n; i++) p.box(((i + 0.5) * w) / n, 0, 0.11, 0.13, h - 0.37, 0.33, 0x727576);
  if (f.fine) for (let y = 1.57; y < h - 1; y += 0.92) p.box(w / 2, y, 0.19, w, 0.17, 0.39, 0x777c7e);
  return true;
}

// Rods in the hotel crown. The endpoints in the drawing are the actual
// centre lines. Box() takes the bottom of the unrotated section.
function rod(p, a, b, z, d, shade = coal) {
  const dx = b[0] - a[0],
    dy = b[1] - a[1];
  p.box(
    (a[0] + b[0]) / 2,
    (a[1] + b[1] - d) / 2,
    z,
    Math.hypot(dx, dy) + d * 0.27,
    d,
    d,
    shade,
    Math.atan2(dy, dx),
  );
}
function lattice(f, p) {
  const x = f.w / 2;
  // The survey includes a small roof behind the glazed corner. Frames
  // wrap its sides and run back to the edge of that low cap.
  const leg = 12.37,
    y = 112.88;
  for (const side of [-1, 1]) {
    for (const z of [-8.13, 1.32]) {
      const outer = [x + side * leg, y + 1.09],
        inner = [x + side * 2.61, y + 8.66];
      rod(p, outer, inner, z, 0.38);
      rod(p, [outer[0], y - 0.68], [inner[0], y + 6.68], z, 0.34);
      if (near(f)) {
        const a = (t) => x + side * (leg + t * (2.61 - leg));
        for (let i = 0; i < 5; i++) {
          const t = i / 5;
          rod(p, [a(t), y - 0.68 + 7.36 * t], [a(t + 0.1), y + 1.09 + 7.57 * (t + 0.1)], z, 0.157);
          rod(
            p,
            [a(t + 0.1), y + 1.09 + 7.57 * (t + 0.1)],
            [a(t + 0.2), y - 0.68 + 7.36 * (t + 0.2)],
            z,
            0.157,
          );
        }
      }
      rod(p, [x + side * 2.61, y + 6.68], [x + side * 2.61, y + 12.38], z, 0.24);
      rod(p, [x + side * leg, y - 4.84], outer, z, 0.3);
    }
    p.box(x + side * leg, y - 1.31, -3.5, 0.31, 0.37, 10.04, coal);
    p.box(x + side * 2.61, y + 8.37, -3.5, 0.38, 0.47, 10.41, coal);
  }
  p.box(x, y + 6.62, -3.55, 5.43, 0.38, 10.11, coal);
  p.box(x, y + 8.42, -3.55, 5.52, 0.53, 10.43, coal);
}

function hotelCorner(f, p) {
  const { w } = f;
  const center = w * 0.5;
  const steel = 0x373c45;
  const ground = 0xb7a494;
  lattice(f, p);
  // Recessed vertical lights are glazed between the two brick wings
  // over the corner entrance. Keep a long uninterrupted middle strip.
  p.box(center, 31.87, 0.17, w, 79.73, 0.39, steel);
  for (let i = 0; i < 6; i++) {
    const y = 34.92 + i * 12.74;
    p.glass(center, y, 0.45, w - 0.61, 10.31, 5, 0.4);
    p.glass(center, y + 0.88, 0.57, 7.72, 7.21, 1, 0.34 + i * 0.08);
    p.box(center, y - 0.84, 0.69, w + 0.21, 0.37, 0.71, slate);
    p.box(center, y + 0.32, 0.72, w, 0.19, 0.21, steel);
    p.box(center, y + 8.24, 0.72, w, 0.19, 0.21, steel);
    if (near(f)) {
      for (const dx of [-4, 0, 4]) p.box(center + dx, y + 0.26, 0.73, 0.18, 8.13, 0.23, steel);
      p.box(center, y + 9.43, 0.68, w, 0.28, 0.48, slate);
    }
  }
  for (const dx of [-9.44, -5.57, 5.57, 9.44]) {
    p.box(center + dx, 22.3, 1.03, 0.37, 91.52, 0.49, slate);
    if (Math.abs(dx) > 9) {
      p.box(center + dx, 13.11, 0.94, 0.81, 14.09, 1.17, steel);
      for (const y of [16.77, 18.41, 23.24]) p.box(center + dx, y, 0.91, 1.21, 0.36, 1.38, zinc);
    }
    if (near(f))
      for (let j = 0; j < 7; j++) p.box(center + dx, 32.67 + j * 12.72, 1.05, 0.68, 0.47, 0.71, steel);
  }
  for (const y of [25.42, 30.48, 109.37, 112.12]) p.box(center, y, 0.89, w + 0.12, 0.39, 1.04, steel);
  p.box(center, 12.54, 0.15, w, 12.87, 0.29, cherry);
  p.sign(center, 19.76, 0.58, w - 0.79, 2.42, "LE MÉRIDIEN", null, 0xf0ece2);
  p.box(center, -0.33, 0.13, w, 12.97, 0.29, ground);
  sash(f, p, center, 0.38, w - 0.74, 12.03, 5, 1, bronze, 1, 0.52);
  portal(f, p, center, 10.48, 11.34, steel, null, 0.98);
  p.box(center, 12.08, 2.57, w + 0.42, 1.07, 5.28, slate);
  p.box(center, 12.17, 5.21, w + 0.52, 0.23, 0.34, silver);
  for (const dx of [-7.87, -4.12, 0, 4.12, 7.87]) {
    p.box(center + dx, 11.94, 3.23, 0.84, 0.17, 0.61, 0xf5d7a5);
    if (Math.abs(dx) > 7.21) p.column(center + dx, 0, 2.22, 0.51, 12.26, steel);
  }
  return true;
}

function hotel(f, p) {
  const { front, w, h, base } = f;
  if (front) return hotelCorner(f, p);
  if (base > 96) return roofScreen(f, p);
  if (w < 7) return true;
  const publicSide = faces(f, 38) || faces(f, 309);
  const steel = 0x584a46;
  const top = base + h;
  const narrow = top < 72;
  const streetTop = narrow ? top : 33.7;
  const strip = faces(f, 38);
  if (!base) {
    p.box(w / 2, 0.02, 0.21, w, 1.16, 0.48, cement);
    for (const y of [12.88, 31.05]) p.box(w / 2, y, 0.34, w, 0.41, 0.76, stone);
    const n = Math.max(1, Math.round((w - 1.8) / (publicSide ? 21.38 : 24.1)));
    const pitch = (w - 1.85) / n;
    for (let i = 0; i < n; i++) {
      const x = 0.93 + pitch * (i + 0.5);
      const open = strip && w > 166 && (i === 1 || i === 4);
      const accent = faces(f, 309) && w > 167 && i === 0;
      const b = pitch - 2.44;
      p.box(x - pitch / 2, 0.28, 0.48, 1.36, 30.81, 1.04, cherry);
      if (open || accent)
        portal(f, p, x, Math.min(11.69, b), 11.78, bronze, open && i === 1 ? "10" : null, 0.91);
      else if (!publicSide && narrow && i === 2) shutter(f, p, x, Math.min(13.21, b), 11.42);
      else if (i % 5 !== 4 || publicSide) sash(f, p, x, 1.36, b, 9.96, 3, 1, steel, publicSide ? 1 : 4);
      sash(f, p, x, 17.49, b, 10.83, 3, 2, steel, 1);
      p.box(x, 16.95, 0.36, b + 0.42, 0.45, 0.86, stone);
      if (publicSide) {
        const canopy = accent || open;
        p.box(
          x,
          12.37,
          canopy ? 2.34 : 0.89,
          pitch - 0.37,
          0.69,
          canopy ? 4.84 : 1.93,
          canopy ? coal : slate,
        );
        if (canopy) for (const s of [-1, 1]) p.column(x + s * (b / 2 - 0.24), 0, 3.48, 0.38, 12.57, slate);
        if (f.fine) p.box(x, 9.1, 0.39, b, 0.17, 0.29, bronze);
      }
    }
    if (narrow) {
      p.box(w / 2, streetTop - 1.06, 0.37, w, 0.91, 0.91, slate);
      if (top > 49)
        for (let i = 0; i < n; i++)
          sash(f, p, 0.93 + pitch * (i + 0.5), 36.8, pitch * 0.68, 9.63, 3, 1, bronze, 1);
      return true;
    }
  }
  const first = Math.max(base + 1.62, 34.47);
  const levels = Math.max(1, Math.round((top - first) / 12.34));
  const dy = (top - first - 1.93) / levels;
  const n = Math.max(1, Math.round((w - 5.72) / 13.25)),
    dx = (w - 5.72) / n;
  for (let i = 0; i < n; i++) {
    const x = 2.86 + dx * (i + 0.5);
    const wide = i === 0 || i === n - 1;
    const stoneColor = wide ? 0xbda993 : 0xa78370;
    if (wide) p.box(x, first - base - 0.82, 0.13, dx, top - first, 0.32, cherry);
    for (let j = 0; j < levels; j++) {
      const y = first - base + 1.84 + j * dy;
      const b = dx * (wide ? 0.79 : 0.47);
      const rise = Math.min(7.13, dy * 0.65);
      sash(f, p, x, y, b, rise, wide ? 3 : 2, 1, steel, 0, wide ? 0.47 : 0.19);
      if (near(f)) p.box(x, y - 0.34, 0.43, b + 0.57, 0.32, 0.84, stoneColor);
    }
    if (wide && near(f)) p.box(x, first - base - 1.02, 0.26, dx, 0.42, 0.58, stone);
  }
  for (const y of [top - 1.19, top - 0.67])
    p.box(w / 2, y - base, 0.37, w, 0.62, 0.81, y > top - 1 ? 0xc5b097 : 0x71382f);
  return true;
}

// Copper panels at the long sides. The two ends use wall-height glass,
// vertical fins and a warmer material at ground level.
function loft(f, p) {
  const { w, h, front } = f;
  if (f.base || w < 9) return true;
  const copper = 0x7da195,
    patina = 0x678d83,
    mint = 0xa0b7a7;
  const frame = 0x667374;
  const side = w > 140;
  const dy = (h - 2.32) / 4;
  if (side) {
    for (let i = 0; i < 4; i++) {
      const y = i * dy;
      if (i > 0) p.box(w / 2, y + 0.67, 0.26, w, 0.29, 0.55, 0x47675d);
      if (f.fine)
        for (let j = 0; j < 3; j++) p.box(w / 2, y + 2.45 + j * 3.91, 0.091, w, 0.054, 0.12, patina);
    }
    const kinds = [9, 5, 10, 6, 11, 6, 8, 18, 18, 18, 8, 6, 11, 6, 10, 5, 9];
    const total = kinds.reduce((a, b) => a + b);
    let start = 0;
    kinds.forEach((pitch, i) => {
      const width = (w * pitch) / total;
      const x = start + width / 2;
      start += width;
      const group = width > 14;
      if (!group && i % 2 === 0) {
        if (f.fine) {
          for (let j = 1; j < 4; j++)
            p.box(
              x - width / 2 + (width * j) / 4,
              0.76,
              0.087,
              0.063,
              h - 0.91,
              0.15,
              i % 3 === 0 ? mint : copper,
            );
        }
        return;
      }
      for (let j = 0; j < 4; j++) {
        const y = 0.46 + dy * j;
        if (!j && i === 8 && front) {
          p.box(x, 0.04, 0.26, width, dy, 0.68, 0xa66e42);
          portal(f, p, x, 11.34, 11.98, frame, "23", 0.98);
          p.box(x, 12.07, 1.91, width + 0.43, 0.57, 3.98, slate);
        } else {
          const b = width - 0.56;
          const rise = dy - (j === 0 ? 0.97 : 2.06);
          sash(f, p, x, y + 0.47, b, rise, group ? 4 : 1, 1, frame, 5);
          if (near(f)) p.box(x, y + 3.13, 0.37, b, 0.181, 0.23, silver);
        }
      }
      if (group) p.box(x - width / 2, 0.43, 0.45, 0.33, h - 0.53, 0.96, frame);
    });
    p.box(w / 2, h - 0.47, 0.22, w, 0.58, 0.49, copper);
  } else {
    const n = Math.max(1, Math.round((w - 3.62) / 15.19)),
      dx = (w - 3.62) / n;
    p.box(w / 2, 0.04, 0.09, w, h - 0.21, 0.24, slate);
    for (let i = 0; i < n; i++) {
      const x = 1.81 + (i + 0.5) * dx;
      for (let j = 0; j < 4; j++) {
        const y = 0.88 + j * dy,
          b = dx - 0.65;
        sash(f, p, x, y, b, dy - 1.09, 2, 1, frame, 5, 0.37);
        p.box(x, y + 3.16, 0.49, b, 0.17, 0.21, 0xc4c7c6);
        if (!j && i % 3 !== 1) {
          p.box(x, y - 0.45, 0.69, b, 7.94, 0.27, 0xb66f44);
          if (f.fine)
            for (let k = 1; k < 10; k++)
              p.box(x + b * (k / 10 - 0.5), y - 0.43, 0.86, 0.054, 7.89, 0.076, 0x9b5c35);
        }
      }
      p.box(x + dx / 2, 0.14, 0.71, 0.44, h - 0.69, 1.49, silver);
    }
    for (const x of [0.96, w - 0.96]) p.box(x, 0.04, 0.44, 1.9, h + 0.07, 0.98, copper);
  }
  return true;
}

// Two complementary recesses over the entrance drums. Follow the chords
// of the individual 3D models, whose two radii are slightly different.
function upperDrum(f, p) {
  const A = f.row === 14041;
  const path = A
    ? [
        [103.4, 0],
        [104.2, -6.2],
        [109.2, -13],
        [117, -16.4],
        [125.4, -15.4],
        [132.2, -10.4],
        [135.6, -2.6],
        [135.3, 0],
      ]
    : [
        [-32.4, 0],
        [-31.6, -6.8],
        [-26.5, -13.8],
        [-18.6, -17.2],
        [-10, -16.3],
        [-3.1, -11.2],
        [0.4, -3.3],
        [0, 0],
      ];
  const high = f.h,
    low = A ? 45.98 : 46.05;
  for (let j = 1; j < path.length; j++) {
    const [a, b] = path[j - 1],
      [c, d] = path[j],
      theta = Math.atan2(b - d, c - a);
    const width = Math.hypot(d - b, c - a) + 0.05;
    p.box((a + c) / 2, low, (b + d) / 2, width, high - low, 0.46, silver, 0, theta);
    p.box((a + c) / 2, high - 0.7, (b + d) / 2, width, 0.81, 0.77, zinc, 0, theta);
    if (near(f)) {
      p.box((a + c) / 2, low + 4.31, (b + d) / 2, width, high - low - 10.23, 0.61, 0x687e85, 0, theta);
      p.box(a, low + 4.31, b, 0.27, high - low - 10.23, 0.82, zinc, 0, theta);
    }
  }
}

function lowerDrum(f, p) {
  const { w, h, base } = f;
  f.kind = "metal";
  f.tone = silver;
  const c = w / 2;
  p.box(c, -base - 0.19, 0.29, w + 0.23, base + 0.23, 0.67, cement);
  p.box(c, h - 0.47, 0.44, w + 0.22, 0.72, 0.89, silver);
  const lobby = faces(f, 135, 8);
  if (lobby) {
    portal({ ...f, rise: () => 0 }, p, c, w - 0.61, 10.89, slate, f.row === 14041 ? "45" : "75", 0.78);
    const steps = 4;
    p.box(c, -base - 0.39, 0.51, w - 0.03, base + 0.48, 1.49, cement);
    for (let i = 0; i < steps; i++) {
      p.box(c, -base - 0.38, 0.61 + 1.01 * i, w + 0.25, 0.43 + (base * (steps - i)) / steps, 1.14, cement);
    }
    p.apron?.([
      [0, 2],
      [w, 2],
      [w, 11.16],
      [0, 11.16],
    ]);
  } else sash(f, p, c, 0.21, w - 0.22, 11.18, 2, 1, slate, 5);
  sash(f, p, c, 13.22, w - 0.2, 8.95, 2, 1, slate, 5);
  sash(f, p, c, 26.42, w - 0.17, 12.66, 2, 2, slate, 5);
  for (const y of [11.16, 22.35, 25.79, 39.36]) {
    p.box(c, y, 0.27, w + 0.13, 0.48, 0.59, silver);
  }
  for (const x of [0.15, w - 0.15]) p.box(x, 26.43, 0.32, 0.124, 12.57, 0.32, zinc);
  // A projecting, ribbed hood follows the same six-chord sweep.
  const projection = faces(f, 135, 46) ? 5.41 : 2.17;
  const lip = projection * 0.269;
  p.form(
    [
      [0, 11.73, 0],
      [w, 11.73, 0],
      [w + lip, 11.96, projection],
      [-lip, 11.96, projection],
    ],
    0,
    0x91b5b2,
    "plan",
  );
  p.box(c, 11.78, projection, w + 2 * lip, 0.32, 0.26, 0xacc4bc);
  for (const x of [w * 0.18, w * 0.76])
    p.box(x, 11.54, projection / 2, 0.26, 0.29, projection + 0.27, slate, 0.049);
  return true;
}

function lab(f, p) {
  const { w, h, base, front } = f;
  if (base >= 70) return roofScreen(f, p);
  if (base > 1 && base < 3 && h > 40) return lowerDrum(f, p);
  if (w < 6) return true;
  if (front) upperDrum(f, p);
  const pane = 0x465255;
  const street = faces(f, 129);
  if (h < 33) {
    shutter(f, p, w / 2, Math.min(16, w * 0.7), 13.26);
    return true;
  }
  const n = w > 74 ? Math.round((w - 6.5) / 21.21) : Math.max(1, Math.round((w - 6.5) / 19.14));
  const dx = (w - 5.12) / n;
  p.box(w / 2, 0.04, 0.25, w, 1.58, 0.52, cement);
  p.box(w / 2, 13.69, 0.38, w, 1.37, 0.81, 0xcbbaa5);
  for (let j = 0; j < n; j++) {
    const x = 2.56 + (j + 0.5) * dx;
    if (street || j % 4 !== 1) sash(f, p, x, 1.76, dx - 2.63, 11.67, 3, 2, pane, 5);
    for (let k = 0; k < 3; k++) {
      const y = 18.16 + 14.43 * k;
      for (const side of [-1, 1]) {
        const c = x + side * dx * 0.221;
        const b = dx * 0.298;
        sash(f, p, c, y, b, 8.23, 1, 1, pane, 1);
        if (near(f)) p.box(c, y + 6.21, 0.3, b, 0.23, 0.27, pane);
      }
    }
    const y = h - 11.47;
    sash(f, p, x, y, dx - 1.61, 9.16, 3, 1, pane, 5);
    p.box(x - dx / 2, y - 1.01, 0.77, 0.89, 11.68, 1.53, silver);
  }
  p.box(w / 2, h - 1.56, street ? 1.53 : 0.54, w, 1.32, street ? 3.31 : 1.24, silver);
  if (street && near(f)) {
    const count = Math.round(w / 1.21);
    for (let i = 0; i < count; i++) p.box((w * (i + 0.5)) / count, h - 1.73, 4.11, 0.16, 0.21, 1.94, slate);
    p.box(w / 2, h - 1.86, 5.09, w + 0.28, 0.47, 0.38, zinc);
  }
  return true;
}
export function onSidney(f, p) {
  if (f.row === 17168) return hotel(f, p);
  if (f.row === 14058) return loft(f, p);
  if (f.row === 14041 || f.row === 4327) return lab(f, p);
  return false;
}
