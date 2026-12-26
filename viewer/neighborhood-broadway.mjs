// Shops across from the old Longfellow School. The wheel display reuses
// Walk's bicycle geometry. See the separate placement list in district-racks.
import { cornice, sash } from "./district-frontage.mjs";
import { rail, arched, archTrim } from "./district-stonework.mjs";
import { cloth, doorway, shop } from "./neighborhood-market.mjs";
import { pivot, planter } from "./neighborhood-joinery.mjs";
import { millWindow } from "./neighborhood-workshop.mjs";

const cream = 0xf0e6cc,
  pale = 0xd5c6a8,
  iron = 0x26282a,
  rose = 0x9b5748,
  creamWhite = 0xf7f3ea,
  blue = 0x41566c,
  ink = 0x202830;

function bicycleSchool(f, p) {
  const { w, h, bearing: b } = f;
  if (f.base) return false;
  const front = b > 204 && b < 210,
    side = b > 294 && b < 300;
  if (!front && !side) return false;
  if (w < 4) return true;
  for (const a of [0.214, w - 0.214]) p.box(a, 0.03, 0.19, 0.422, h, 0.427, cream);
  if (f.front) {
    // The roof has an offset gable. Follow its ridge and eaves exactly.
    for (const [a, y] of [
      [0, 23.36],
      [w, 22.42],
    ])
      rail(p, a, y - 0.23, 12.6, 31.57, 0.513, 0.617, 1.36, cream);
    sash(f, p, 12.57, 23.42, 3.41, 5.27, cream, pale, 0);
  } else cornice(f, p, cream, 1.22);
  const n = side ? 4 : 2;
  for (let i = 0; i < n; i++) {
    const x = (w * (i + 0.5)) / n;
    sash(f, p, x, 14.09, 3.16, 5.73, cream, pale, 0);
  }
  if (side) {
    for (const x of [6.67, 14.54, 22.5]) sash(f, p, x, 3.37, 3.34, 6.54, cream, pale, 0);
    return true;
  }
  p.box(w / 2, 0.16, 0.031, w, 11.78, 0.142, blue);
  p.box(w / 2, 11.72, 0.263, w, 0.437, 1.14, ink);
  if (f.front) {
    p.apron([
      [0, 0],
      [w, 0],
      [w, 6.93],
      [0, 6.93],
    ]);
    doorway(f, p, 12.73, 3.83, 9.73, blue, cream, 3);
    millWindow(f, p, 5.44, 1.9, 9.27, 8.01, 3, blue, pale, 3);
    millWindow(f, p, 18.41, 1.34, 6.64, 8.66, 2, blue, blue, 3);
    for (const x of [0.49, 10.52, 14.91, w - 0.39]) p.box(x, 0.1, 0.368, 0.51, 11.37, 0.816, blue);
    for (const [a, b] of [
      [1.33, 10.08],
      [16.33, 22.56],
    ]) {
      p.box((a + b) / 2, 6.23, 2.11, b - a, 0.246, 0.361, 0xd3ac72);
      for (const x of [a, b]) p.box(x, 6.23, 1.21, 0.216, 0.244, 2.08, 0x987754);
      if (f.fine) {
        for (const x of [2.41, 4.63, 6.85, 9.07, 17.31, 19.53, 21.75])
          if (x >= a && x < b) p.box(x, 6.01, 2.21, 0.113, 0.345, 0.193, iron);
      }
    }
    // A continuous dark valance over the second display window and
    // the shorter face next door. Leave the residential door uncovered.
    cloth(f, p, 28.42, 9.27, 26.38, 0x262322, cream, true, 2.97);
    p.box(28.42, 7.96, 3.73, 26.36, 1.39, 0.127, 0x262221);
    p.sign(28.42, 8.01, 3.821, 25.53, 1.27, "BROADWAY BICYCLE SCHOOL", null, cream);
  } else {
    p.apron([
      [0, 0],
      [w, 0],
      [w, 3.57],
      [0, 3.57],
    ]);
    doorway(f, p, 3.02, 4.13, 8.31, 0x77432a, cream, 3);
    millWindow(f, p, 10.28, 1.84, 9.45, 8.01, 3, blue, blue, 3);
    p.sign(3.02, 7.32, 0.47, 3.04, 0.91, "351", 0xd8af70, ink);
    p.box(w - 1.01, 0.21, 0.25, 0.645, 10.94, 0.65, blue);
  }
  return true;
}

// F. B. Hubley auction house. A tall dark fascia, slim barismo blade
// and two display windows frame the recessed central door.
function coffee(f, p) {
  const { w, h } = f;
  if (!f.front) {
    if (h > 12) cornice(f, p, rose, 0.784);
    if (f.bearing > 200 && f.bearing < 215 && w > 21) {
      doorway(f, p, w * 0.69, 5.84, 9.49, iron, pale, 1);
      millWindow(f, p, w * 0.28, 4.58, 7.33, 4.91, 2, iron, rose);
    }
    return true;
  }
  const x = w / 2;
  p.box(x, 0.13, 0.016, w, h - 0.22, 0.173, 0x282729);
  p.box(x, h - 4.92, 0.197, w, 4.71, 0.66, 0x232325);
  p.box(x, h - 0.45, 0.423, w, 0.448, 0.93, 0x37383b);
  for (const s of [-1, 1]) {
    const u = x + s * 11.31;
    millWindow(f, pivot(p, 0, 0.48, 0), u, 1.62, 14.27, 7.21, 4, iron, iron, 3);
    millWindow(f, pivot(p, 0, 0.48, 0), u, 9.27, 14.32, 2.37, 5, iron, iron, 4);
    p.box(u, 0, 0.57, 15.01, 1.41, 0.45, iron);
    p.box(u, 8.73, 0.55, 15.09, 0.44, 0.817, ink);
    if (f.fine) {
      p.box(u, h - 4.29, 0.567, 17.56, 3.15, 0.112, 0x343336);
      p.box(u, h - 4.15, 0.633, 17.23, 2.82, 0.065, 0x242325);
      for (const d of [-4.86, -1.62, 1.62, 4.86]) p.box(u + d, 0.32, 0.793, 2.92, 0.814, 0.128, 0x343332);
    }
    for (const a of [x + s * 3.58, x + s * 19.86]) p.box(a, 0.09, 0.445, 0.91, 11.72, 0.996, iron);
    p.box(x + s * 3.22, 0.22, 0.517, 0.29, 9.18, 1.117, 0x554838);
  }
  doorway(f, p, x, 5.92, 8.54, iron, pale, 3);
  p.sign(x, 8.59, 0.572, 5.42, 0.82, "364 BROADWAY", null, pale);
  p.box(x, 9.46, 0.451, 6.43, 2.28, 0.91, ink);
  p.box(x, h - 4.57, 0.519, 6.74, 3.91, 0.41, iron);
  p.sign(x, h - 3.92, 0.745, 6.23, 2.51, "barismo", null, cream);
  if (f.fine)
    for (const a of [x - 4.51, x + 4.53]) planter(p, a, (f.rise?.(a, 1.52) ?? 0) + 0.282, 1.51, 1.27, iron);
  return true;
}

export function broadway(f, p) {
  switch (f.row) {
    case 5832:
      return bicycleSchool(f, p);
    case 5855:
      return coffee(f, p);
    case 5811:
      return lane(f, p);
    case 5778:
      return bayShop(f, p);
    case 5717:
      return paleCorner(f, p);
    case 5459:
      return richdale(f, p);
    default:
      return false;
  }
}

// The Dennis Lane House returned after a fire. Keep the rebuilt gable,
// recessed door and clear-finished wooden shop below the blue-gray rooms.
function lane(f, p) {
  const { w, h, bearing: b, base } = f;
  if (base > 0.5) return false;
  const trim = 0x272932,
    wood = 0xb98a59,
    grain = 0x8a5b35;
  p.box(w / 2, 0.02, 0.036, w, 10.69, 0.158, wood);
  p.box(w / 2, 10.31, 0.26, w, 0.49, 0.78, grain);
  p.box(w / 2, 10.87, 0.37, w + 0.21, 0.39, 1.33, trim);
  p.box(w / 2, 0.11, 0.125, w, 0.39, 0.36, grain);
  if (f.front) {
    const x = w / 2;
    doorway(f, p, x, 4.32, 9.23, grain, cream);
    p.box(x, 9.33, 0.34, 4.87, 1.01, 0.527, wood);
    for (const s of [-1, 1]) {
      const u = x + s * 5.88;
      millWindow(f, pivot(p, 0, 0.311, 0), u, 2.55, 5.72, 6.99, 1, trim, wood, 3);
      p.box(u, 0.4, 0.318, 6.36, 1.72, 0.64, grain);
      p.box(u, 0.61, 0.683, 5.91, 1.25, 0.118, wood);
      p.box(x + s * 2.94, 0.14, 0.592, 0.64, 10.23, 1.18, wood);
      p.box(x + s * 2.94, 9.86, 0.651, 0.98, 0.62, 1.36, grain);
      p.box(u, 9.42, 1.14, 0.67, 0.31, 0.67, trim);
      p.box(u, 9.35, 0.94, 0.128, 0.123, 0.84, trim);
      rail(p, x, 31.65, x + s * (x + 0.31), 25.59, 0.399, 0.47, 1.02, trim);
      rail(p, x, 31.23, x + s * (x + 0.1), 25.25, 0.274, 0.174, 0.78, 0x52606a);
    }
    for (const y of [12.64, 21.29]) sash(f, p, x, y, 3.33, 5.4, trim, trim, 0);
    p.apron(
      [
        [0, 0],
        [w, 0],
        [w, 2.79],
        [0, 2.68],
      ],
      0xb27668,
    );
    return true;
  }
  if (b > 290 && b < 305) {
    p.apron(
      [
        [0, 0],
        [w, 0],
        [w, 3.42],
        [0, 3.42],
      ],
      0xbd8a74,
    );
    if (f.Y > -2720) millWindow(f, p, w * 0.48, 2.73, 5.42, 6.81, 1, trim, wood, 3);
    else if (w > 5.4 && f.Y > -2737) sash(f, p, w / 2, 3.13, 2.73, 5.28, trim, grain, 3);
    if (w > 5.66 && w < 7) {
      for (const y of [12.62, 21.38]) sash(f, p, w * 0.5, y, 2.73, 4.86, trim, trim, 0);
      p.box(w / 2, h - 0.21, 0.241, w, 0.311, 0.782, trim);
    }
  } else if (w > 15) {
    for (const x of [w * 0.26, w * 0.69]) sash(f, p, x, 13.67, 3.34, 5.79, trim, trim, 0);
  }
  if (f.fine) for (let j = 0; j < 10; j++) p.box(w * 0.5, 0.68 + 0.964 * j, 0.127, w, 0.044, 0.061, grain);
  return true;
}

// Five short wall panels here already contain the oriel, including
// the diagonal returns. Trim them in place, even at lower detail.
function bayShop(f, p) {
  const { w, h, bearing: b } = f;
  if (f.base) return true;
  if (f.Y < -2755 || w > 8) return false;
  const dark = 0x694c40,
    moss = 0x918565;
  const door = b > 23 && b < 33 && w < 4.7;
  const flanking = b > 22 && b < 34 && w > 5.3;
  if (door) {
    doorway(f, p, w / 2, w - 0.78, 8.83, dark, pale, 0);
    p.apron(
      [
        [0, 0],
        [w, 0],
        [w, 3.28],
        [0, 3.28],
      ],
      0xbeac8d,
    );
    p.sign(w / 2, 7.54, 0.372, 2.55, 0.77, "358", dark, pale);
  } else if (!flanking) {
    const dx = w - 0.61;
    p.box(w / 2, 0.17, 0.106, w, 10.65, 0.245, dark);
    millWindow(f, pivot(p, 0, 0.25, 0), w / 2, 2.48, dx, 7.78, w > 4.4 ? 2 : 1, dark, dark, 3);
    if (f.fine) p.box(w / 2, 7.32, 0.667, dx, 0.16, 0.202, dark);
    p.box(w / 2, 0.49, 0.297, dx, 1.13, 0.203, 0x95684e);
  }
  p.box(w / 2, 10.49, 0.372, w + 0.249, 0.482, 1.086, dark);
  if (!flanking && !door) {
    p.box(w / 2, 11.02, 0.063, w, 18.77, 0.165, moss);
    for (const y of [13.69, 22.45]) {
      sash(f, pivot(p, 0, 0.148, 0), w * 0.5, y, Math.min(2.83, w - 0.696), 5.93, dark, pale, 0);
      p.box(w * 0.5, y - 2.01, 0.221, w - 0.411, 1.19, 0.336, dark);
      p.box(w * 0.5, y - 1.81, 0.389, w - 0.74, 0.78, 0.126, moss);
    }
    for (const x of [0.09, w - 0.09]) p.box(x, 11.27, 0.128, 0.164, h - 11.77, 0.295, dark);
  }
  cornice(f, p, dark);
  return true;
}

function paleCorner(f, p) {
  const { w, h } = f;
  const nearSide = f.bearing > 115 && f.bearing < 120 && w > 32;
  if (!nearSide && !f.front) return false;
  const cloth = 0xc4b993;
  p.box(w / 2, h - 0.37, 0.261, w, 0.379, 0.81, cream);
  p.box(w / 2, h - 1.64, 0.127, w, 0.35, 0.816, pale);
  if (f.front) p.box(w / 2, h - 0.24, -0.09, 17.22, 1.63, 0.622, cloth);
  const n = f.front ? 4 : 5;
  for (let i = 0; i < n; i++) sash(f, p, (w * (i + 0.5)) / n, 13.59, 3.26, 6.11, iron, cream, 0);
  if (nearSide) {
    p.box(w / 2, 0.01, 0.14, w, 0.624, 0.397, 0x6f6556);
    for (const x of [6.44, 14.61, 22.81]) sash(f, p, x, 4.36, 3.17, 5.13, iron, cream, 0);
    millWindow(f, p, w - 3.99, 1.59, 6.81, 7.52, 2, iron, iron, 3);
    p.box(w - 3.99, 9.71, 0.319, 8.22, 1.36, 0.86, iron);
  } else {
    shop(f, p, null, iron, {
      x: 10.03,
      w: 19.68,
      entry: 0.83,
      h: 11.39,
      sill: 1.42,
      trim: iron,
      accent: pale,
      transom: false,
    });
    p.box(7.32, 7.89, 0.479, 12.65, 0.127, 0.193, iron);
    doorway(f, p, 24.96, 4.47, 9.01, 0x913a31, pale, 0);
    p.box(24.96, 9.12, 1.23, 8.32, 1.19, 3.01, iron);
  }
  return true;
}

// 321 Broadway. Stepped crest, green masonry diamonds and independent
// red awnings. The curving sign wall is shallow and leaves the roof intact.
function richdale(f, p) {
  const { w, h } = f,
    x = w / 2,
    red = 0xb93236;
  if (!f.front) {
    if (h > 10.9) p.box(x, h - 0.27, 0.29, w, 0.31, 0.74, 0xc66e5d);
    if (f.bearing > 115 && f.bearing < 120 && w > 20) {
      millWindow(f, p, w * 0.34, 2.01, w * 0.61, 5.69, 3, iron, iron, 3);
      cloth(f, p, w * 0.34, 7.83, w * 0.66, red, pale, false, 2.7);
    }
    return true;
  }
  const u = x - 1.64;
  p.apron([
    [0, 0],
    [w, 0],
    [w, 4.92],
    [0, 5.11],
  ]);
  p.box(x, 0.03, 0.021, w, 1.31, 0.183, 0x829f8d);
  p.box(x, h - 0.87, 0.135, w, 1.38, 0.462, 0xe38f7b);
  p.box(x, h + 0.29, 0.399, w, 0.344, 0.922, 0x96524a);
  p.box(u, h - 0.16, 0.04, 20.34, 2.27, 0.734, 0xdc8879);
  arched(p, u, h + 2.01, 0.474, 8.5, 2.52, h - 0.14, 0xe4957f);
  archTrim(p, u, h + 2.01, 0.508, 8.48, 2.51, 0.47, 0xb3594b);
  p.box(u, h + 1.51, 0.541, 4.07, 2.02, 0.218, cream);
  p.sign(u, h + 1.63, 0.673, 3.47, 1.61, "R", null, red);
  for (const [a, d] of [
    [5.54, 9.42],
    [u, 12.11],
    [34, 12.31],
  ]) {
    if (a === u) doorway(f, p, u, 8.64, 8.13, iron, pale, 3);
    else millWindow(f, p, a, 1.67, d - 0.42, 6.68, 4, iron, iron, 3);
    cloth(f, p, a, 7.74, d, red, cream, false, 2.56);
  }
  p.sign(u, 10.01, 0.554, 15.56, 1.92, "RICHDALE", cream, red);
  for (const u of [11.2, 26.77]) {
    p.box(u, 1.21, 0.144, 2.02, 9.84, 0.61, 0xbe7a62);
    for (const s of [-1, 1]) p.box(u + s * 0.95, 0.14, 0.123, 0.212, 10.74, 0.63, 0x76a092);
    for (let i = 0; i < 6; i++)
      p.box(u, 1.38 + i * 1.61, 0.489, 1.08, 1.08, 0.136, i % 2 ? 0x85a290 : 0xdbb789, Math.PI / 4);
  }
  return true;
}
