// The east side of JFK, from the Mt Auburn corner to South Street.
// The measured model splits each three-decker around its projecting bays.
import {
  shops,
  at,
  offset,
  panel,
  light,
  shutters,
  stair,
  lamp,
  cornice,
  lintel,
  fan,
  centres,
  iron,
  granite,
  limestone,
  white,
  pair,
  green,
  slate,
  rail,
  ledge,
  doorway,
  porticoColumn,
  pediment,
  black,
  brass,
} from "./neighborhood-harvard-joinery.mjs";

export const kennedy = {
  6771: {
    id: "405-6",
    name: "Fox Club · Mt Auburn corner",
    tone: 0xe3cda5,
    kind: "wood",
    use: "academic",
    floors: 2,
    bearing: 301.92,
    frontWidth: 72.9,
    crown: [30.1, 0x955244, "brick"],
    blank: true,
    roof: slate,
  },
  6692: {
    id: "405-25",
    name: "Drayton Hall · JFK frontage",
    tone: 0x914d3a,
    kind: "brick",
    use: "residential",
    floors: 4,
    bearing: 301.7,
    frontWidth: 18.4,
    blank: true,
  },
  16966: {
    id: "405-1",
    name: "Winthrop Street · Drayton return",
    tone: 0x874635,
    kind: "brick",
    use: "residential",
    floors: 4,
    bearing: 211.5,
    blank: true,
  },
  16694: {
    id: "405-12",
    name: "50 JFK and Winthrop Street",
    tone: 0x944e3d,
    kind: "brick",
    use: "shop",
    floors: 3,
    bearing: 301.8,
    frontWidth: 31.27,
    blank: true,
  },
  6575: {
    id: "405-16",
    name: "52–54 JFK Street",
    tone: 0xd8997d,
    kind: "wood",
    use: "shop",
    floors: 3,
    bearing: 301.3,
    minW: 2.97,
    blank: true,
  },
  6464: {
    id: "405-19",
    name: "56 JFK Street",
    tone: 0xcd8567,
    kind: "wood",
    use: "shop",
    floors: 3,
    bearing: 298.03,
    frontWidth: 17.15,
    blank: true,
  },
  6388: {
    id: "405-2",
    name: "60 JFK Street",
    tone: 0x814738,
    kind: "brick",
    use: "academic",
    floors: 2,
    bearing: 300.3,
    frontWidth: 7.05,
    blank: true,
    roof: slate,
  },
};
const shutter = 0x273735,
  navy = 0x283749;
function fox(f, p) {
  const { w, h } = f,
    m = w / 2;
  p.box(m, -1.2, 0.078, w, 3.58, 0.25, 0x844431);
  cornice(f, p, h, white, 0xa3947a);
  for (const s of pair) p.box(m + s * (m - 0.395), 2.26, 0.172, 0.8, h - 3.83, 0.505, white);
  const front = f.front;
  const windows = front ? [7.6, 18.56, 54.26, 65.22] : w > 16 ? centres(3, m, w / 3) : [];
  for (const x of windows)
    for (const [y, t] of [
      [4.71, 8.41],
      [18.1, 7.18],
    ]) {
      light(f, p, x, y, 3.96, t, white, 3, 6);
      shutters(f, p, x, y, 3.96, t, shutter);
      ledge(p, x, y + t + 0.31, 4.91, 0.372, white);
    }
  if (!front) return;
  // The existing dormer fronts are recessed 2.9 ft from the eave. Paint
  // those three small faces here instead of making three new roof boxes.
  for (const [x, b] of [
    [22.2, 4.58],
    [36.45, 5.08],
    [50.5, 4.59],
  ]) {
    const sash = offset(p, x, 0, -2.84);
    panel(sash, 0, 31.46, 0.05, b, 4.67, white);
    light(f, sash, 0, 31.94, b - 0.94, 3.67, white, 3, 4);
    sash.box(0, 35.98, 0.25, b + 0.61, 0.28, 0.82, white);
  }
  for (const [x, z, b] of [
    [15, -18.8, 5.87],
    [69.65, -16, 3.25],
  ]) {
    p.box(x, 46.31, z, b + 0.73, 0.75, 4.72, 0x703f34);
    p.box(x, 47.09, z, b + 1, 0.43, 4.98, granite);
  }
  // Centre sash bank with a pair of fluted jambs. The club entrance stands
  // between the two double-window bays rather than under a centered light.
  for (const x of centres(5, m, 3.46)) light(f, p, x, 17.51, 2.92, 7.8, white, 2, 6);
  for (const s of pair) {
    p.box(m + s * 10, 2.03, 0.246, 0.831, h - 3.4, 0.474, white);
    p.box(m + s * 10, 26.51, 0.248, 1.38, 0.677, 0.667, white);
    lamp(f, p, m + s * 7.09, 9.08, 0.575, 0.907);
  }
  const y = 3.51;
  doorway(p, f, m, y, 6.16, 8.16, black, white, 2);
  fan(p, f, m, y + 8.3, 3.16, 2.16);
  p.box(m, y - 0.47, 1.67, 12.56, 0.49, 3.45, limestone);
  for (const s of pair) porticoColumn(p, f, m + s * 4.96, y, 2.55, 0.982, 10.43);
  p.box(m, 13.84, 1.78, 11.96, 0.629, 3.57, white);
  pediment(p, f, m, 14.57, 12.54, 2.7, 3.58, white, 0xd7c8b0);
  stair(f, offset(p, 0, 0, 3.34), m, y, 9.25, 3.71, true);
  if (f.fine) {
    p.sign(m, 9.91, 0.427, 1.56, 0.76, "44", null, brass);
    for (const a of centres(23, m, 0.508)) p.box(a, 14.08, 3.57, 0.193, 0.25, 0.175, white);
  }
}

function drayton(f, p) {
  const { w, h } = f,
    m = w / 2;
  const rear = f.row === 16966;
  const bow = !rear && at(f, 302);
  const base = 3.43;
  const pitch = (h - base - 1.5) / 4;
  const n = bow ? 3 : Math.max(1, Math.round(w / 10.67));
  cornice(f, p, h, limestone, 0x785647, 1.12);
  p.box(m, -1.9, 0.094, w, base + 1.82, 0.25, 0x8b7461);
  ledge(p, m, base - 0.33, w, 0.51, limestone);
  for (let k = 0; k < 4; k++) {
    const y = base + pitch * k + 1.57;
    for (const x of centres(n, m, w / n)) {
      if (!k && !rear && f.front && x === m) continue;
      const ww = Math.min((w / n) * 0.59, 3.5);
      light(f, p, x, y, ww, 6.19, 0xe4d7bd, 2, k === 0 ? 2 : 4, 1);
      if (!k || k === 3) lintel(f, p, x, y + 6.47, ww + 0.57, 0xcaa77f, 0.58);
      if (f.fine) p.box(x, y - 0.61, 0.204, ww + 0.84, 0.344, 0.682, limestone);
    }
    if (k === 2 || !k) p.box(m, y + 7.74, 0.191, w, 0.44, 0.51, limestone);
  }
  if (bow && w > 13) {
    // Broad pale rectangles pick out the projecting triplets and the
    // raised brick battlements sit over the two outer groups.
    for (let i = 0; i < 4; i++) panel(p, m, base + i * pitch + 0.641, 0.028, w - 0.734, 7.85, 0xc6b496);
    if (!f.front) {
      p.box(m, h - 0.052, 0.024, w, 0.773, 0.876, 0x743a2b);
      for (const a of centres(5, m, w / 5)) p.box(a, h + 0.572, 0.103, 1.802, 1.07, 0.898, 0x8c4934);
    }
  }
  if (f.front && !rear) {
    const y = base - 0.17;
    stair(f, p, m, y, 7.67, 4.2, true);
    doorway(p, f, m, y, 4.75, 6.93, 0x422d23, limestone, 2);
    fan(p, f, m, y + 7.01, 2.47, 1.2, limestone);
    for (const k of pair) porticoColumn(p, f, m + 3.22 * k, y, 1.31, 0.63, 8.69, limestone);
    p.box(m, y + 8.5, 1, 8.06, 0.67, 2.09, limestone);
    ledge(p, m, y + 9.09, 8.68, 0.52, limestone, 4.56);
    if (f.fine) {
      const a = 20.621;
      for (let i = 1; i <= 3; i++) {
        const fy = base + pitch * i;
        p.box(a, fy - 0.26, 2.191, 7.772, 0.248, 3.889, iron);
        for (const d of pair) p.box(a, fy + (d < 0 ? 0.276 : 3.156), 4.136, 7.707, 0.154, 0.149, iron);
        for (const q of centres(f.mobile ? 8 : 15, a, f.mobile ? 0.94 : 0.5))
          p.box(q, fy - 0.07, 4.121, 0.089, 3.24, 0.088, iron);
        if (i < 3) {
          for (const d of pair)
            rail(p, a - 3, fy + 0.195, a + 3, fy + pitch + 0.16, 2.817 + d * 0.772, 0.151, 0.154, iron);
          if (!f.mobile)
            for (let k = 0; k < 11; k++)
              p.box(a - 3 + (6 * k) / 11, fy + (pitch * k) / 11, 2.81, 0.733, 0.134, 1.598, iron);
          rail(p, a - 3, fy + 3.072, a + 3, fy + pitch + 3.072, 3.588, 0.113, 0.143, iron);
        }
      }
    }
  }
}

function winthropCorner(f, p) {
  const { w, h } = f,
    m = w * 0.5;
  // The City shell contains an outer lining around two of the inner walls.
  // Keep the lining alone for glazing and signage at the chamfered corner.
  if ((at(f, 302) && !f.front) || (at(f, 32) && Math.abs(w - 51.7) < 0.2)) return;
  const side = at(f, 31.8, 1) && w > 48;
  const retail = f.front || side,
    cut = w < 8;
  cornice(f, p, h, limestone, 0x6f5442);
  ledge(p, m, 13.21, w, 0.69, limestone);
  ledge(p, m, 23.77, w, 0.396, limestone);
  const n = cut ? 1 : f.front ? 4 : Math.max(1, Math.round(w / 9.19));
  const pane = Math.min(3.65, (w / n) * 0.628);
  for (const x of centres(n, m, w / n)) {
    for (const y of [15.64, 26.53]) {
      light(f, p, x, y, pane, 6.78, 0xd7c8aa, 2, 2);
      lintel(f, p, x, y + 7.1, pane + 0.56, limestone, 0.638);
    }
    if (!retail && w > 4.3) light(f, p, x, 3.51, pane, 7.05, bronzeColor, 2, 4, 1);
  }
  if (f.front)
    shops(f, p, 13.14, [
      [1, "AMORINO", 0x332c26, 0x462e22],
      [1, "NINE TASTES", 0x662c29, 0x8f3628],
    ]);
  if (side) {
    shops(f, p, 13.14, [
      [0.484, "PINOCCHIO’S", 0x255240, 0xa3382d],
      [0.516, "", 0x64422b],
    ]);
    p.box(12.6, 2.2, 0.373, 7.08, 0.523, 0.248, 0x963329);
    p.sign(12.6, 2.27, 0.514, 5.94, 0.407, "PIZZA", null, white);
  }
}
const bronzeColor = 0x423633;

function deckers(f, p) {
  const { w, h } = f,
    m = w / 2,
    first = f.row === 6575;
  // Two cheeks of the southern bay are split across slightly canted
  // triangles. Fit one plane to each measured upper edge. Both are
  // shallower at sidewalk level, so the trim clears the sloping surface.
  if (f.front && first) {
    for (const [l, r, z, a] of [
      [28.51, 31.6, 0.21, 2.87],
      [36.73, 38.89, 2.87, 0.35],
    ]) {
      const angle = -Math.atan2(a - z, r - l);
      deckers(
        {
          ...f,
          front: false,
          w: Math.hypot(r - l, a - z),
          h: 36.39,
          bearing: f.bearing - (angle * 180) / Math.PI,
        },
        offset(p, l, 0, z + 0.035, angle),
      );
    }
  }
  const trim = first ? 0x9c483c : 0x813c34;
  const siding = first ? 0xa95649 : 0x934c3c;
  const cap = first ? 35.8 : 39,
    apron = first ? 12.24 : 13.97;
  const front = at(f, first ? 301.31 : 298, 55);
  const bay = front && !f.front && w < 9;
  const n = bay ? (w >= 7.2 ? 2 : 1) : f.front ? (first ? 4 : 3) : Math.max(1, Math.round(w / 10.74));
  const pitch = ((front ? cap : h) - apron - 0.84) / 2;
  const step = 1.17;
  if (f.dist < 227)
    for (let y = apron + 0.32; y < h - 1.64; y += step) panel(p, m, y, 0.031, w, step * 0.455, siding);
  cornice(f, p, h, trim, 0x673732, 1.07);
  for (const y of [apron, apron + pitch]) {
    p.box(m, y, 0.124, w, 0.54, 0.38, trim);
    if (f.fine) p.box(m, y + 0.511, 0.189, w, 0.103, 0.47, warmWhite);
    for (const x of centres(n, m, w / n)) {
      const size = Math.min(3.364, (w / n) * (bay ? 0.691 : 0.571)),
        height = pitch * 0.642;
      light(f, p, x, y + pitch * 0.183, size, height, warmWhite, 2, 2, 1);
      if (f.fine) {
        p.box(x, y + pitch * 0.183 - 0.451, 0.218, size + 0.88, 0.277, 0.657, trim);
        p.box(x, y + pitch * 0.825 + 0.269, 0.238, size + 0.798, 0.224, 0.572, trim);
      }
    }
  }
  for (const x of [0.151, w - 0.151]) p.box(x, apron, 0.139, 0.31, h - apron - 0.79, 0.297, trim);
  if (f.front) {
    const shop = first ? [1, "TEN ONE", 0x374849, 0x355154] : [1, "BLACK SHEEP", 0x262f35, 0x222d32];
    shops(f, p, apron - 0.075, [shop]);
    if (!first) {
      for (const x of [m - 2.2, m + 2.2]) p.box(x, apron + 0.174, 1.45, 0.146, 0.18, 2.96, black);
      p.sign(m, apron - 0.673, 2.91, 6.1, 1.16, "SHAYS", 0x6a2d29, warmWhite);
    }
  } else {
    const tint = bay ? (first ? 0x344547 : 0x38342f) : 0x6a4335;
    if (bay) {
      p.box(m, -1.28, 0.11, w, apron + 1.28, 0.29, tint);
      for (const x of centres(n, m, w / n)) {
        light(
          f,
          offset(p, 0, 0, 0.225),
          x,
          2.76,
          w / n - 0.665,
          apron - 4.88,
          first ? 0x6a7266 : 0x8e664a,
          1,
          2,
          6,
          first ? 0.562 : 0.736,
        );
        p.box(x, 2.414, 0.29, w / n - 0.257, 0.244, 0.579, 0x745443);
        p.box(x, 1.04, 0.26, w / n - 0.41, 1.23, 0.159, trim);
      }
    } else if (w >= 8) {
      p.box(m, -1.48, 0.049, w, 2.51, 0.139, 0x6d4236);
      for (const x of centres(n, m, w / n)) light(f, p, x, 3.27, Math.min(3.24, (w / n) * 0.54), 6.7, white);
    }
  }
}
const warmWhite = 0xf1dabc;

function south(f, p) {
  if (!f.front) {
    if (f.w < 9) return;
    const n = Math.max(1, Math.round(f.w / 10.11));
    for (const x of centres(n, f.w / 2, f.w / n))
      for (const y of [2.1, 12]) light(f, p, x, y, Math.min(3.05, (f.w / n) * 0.51), 5.29, white, 3, 4);
    return;
  }
  // The pitched roof and the tall stepped chimney split the street elevation
  // into short runs. Work from the 7.05 ft left pier across those seams.
  const x = 13.72;
  p.box(20.62, -1.1, 0.08, 41.13, 2.48, 0.183, granite);
  for (const a of [4.5, 19.01, 31.9, 36.7]) {
    light(f, p, a, 3.42, 3.14, 5.72, white, 3, 4);
    light(f, p, a, 12.08, 3.14, 6.04, white, 3, 4);
    lintel(f, p, a, 18.38, 3.73);
  }
  for (const a of [13.2, 18.19, 29.1, 34.06]) light(f, p, a, 23.16, 2.93, 5.4, white, 2, 4);
  p.box(24.17, 1.03, 0.061, 5.43, 33.93, 0.164, 0x824639);
  for (const y of [3.95, 21.34, 35.6, 42.52]) p.box(24.17, y, 0.313, 5.94, 0.43, 0.954, limestone);
  stair(f, p, x, 1.49, 5.87, 3.18);
  doorway(p, f, x, 1.49, 4.46, 6.94, green, limestone);
  fan(p, f, x, 8.52, 2.22, 1.63, limestone);
  for (const k of pair) p.box(x + 2.66 * k, 1.36, 0.32, 0.56, 7.26, 0.59, limestone);
  lamp(f, p, x - 3.32, 6.46);
  light(f, p, x, 12.26, 3.31, 5.91, white, 3, 4);
  p.sign(x, 6.19, 0.404, 1.3, 0.594, "60", null, brass);
}

export function drawKennedy(f, p) {
  switch (f.row) {
    case 6771:
      fox(f, p);
      break;
    case 6692:
    case 16966:
      drayton(f, p);
      break;
    case 16694:
      winthropCorner(f, p);
      break;
    case 6575:
    case 6464:
      deckers(f, p);
      break;
    case 6388:
      south(f, p);
      break;
    default:
      return false;
  }
  return true;
}
