// The Barker courtyards. Match the gables and the upper porch wall to
// their raised survey sections, not the parcel's shared Broadway address.
import {
  at,
  close,
  offset,
  layout,
  centres,
  pair,
  grade,
  panel,
  light,
  shutters,
  lintel,
  fan,
  cornice,
  lamp,
  stair,
  white,
  black,
  iron,
  green,
  slate,
  limestone,
  granite,
  recess,
  bronze,
  ledge,
  doorway,
  porticoColumn,
  pediment,
  archTrim,
  arched,
  disk,
  stroke,
} from "./neighborhood-harvard-joinery.mjs";
import { clapboard, cottageSide, porchRail } from "./neighborhood-harvard-cottages.mjs";
import { path } from "./neighborhood-harvard-courts.mjs";

const school = {
  use: "academic",
  roof: slate,
  upper: true,
  section: true,
  blank: true,
  kind: "wood",
  minH: 5,
};
export const yard = {
  6979: {
    ...school,
    id: "333-7",
    name: "Barker Center",
    tone: 0x914b40,
    kind: "brick",
    floors: 2,
    bearing: 281.64,
    frontWidth: 61.46,
  },
  7095: {
    ...school,
    id: "333-5",
    name: "Dana-Palmer House",
    tone: 0xb9b5ac,
    floors: 2,
    bearing: 191.63,
    frontWidth: 45.27,
    crown: [24.4, 0x84453b, "brick"],
  },
  7086: {
    ...school,
    id: "333-6",
    name: "Beck-Warren House",
    tone: 0xebe1c5,
    floors: 2,
    bearing: 192.27,
    frontWidth: 28.94,
    crown: [28.1, 0x914134, "brick"],
  },
};
const ashlar = 0xd9c7ae;
function blocks(f, p, lo, hi, stone = ashlar, step = 1.44) {
  const count = layout(hi - lo, step);
  for (const d of pair) {
    if (!f.fine) {
      panel(p, f.w * 0.5 + d * (f.w * 0.5 - 0.75), lo, 0.152, 1.5, hi - lo, stone);
      continue;
    }
    for (let j = 0; j < count; j++) {
      const w = j % 2 ? 1.504 : 2.49;
      p.box(
        f.w * 0.5 + d * (f.w - w) * 0.5,
        lo + ((hi - lo) * j) / count,
        0.126,
        w,
        (hi - lo) / count - 0.094,
        0.376,
        stone,
      );
    }
  }
}

// Harvard Street elevation. Both this circle and its short link are in
// City BLDG 333-7's ring, but missing from the supplied roof mesh. Keep
// the 16 facets coaxial with the batch cylinder. No walkability changes.
function rotunda(f, p) {
  const x = 46.1,
    z = 27.0,
    turn = Math.PI / 8,
    red = 0x88483c;
  p.box(47, -4.18, 5.5, 10.16, 33.59, 11.3, red);
  p.box(47, 29.41, 5.5, 10.47, 1.02, 11.3, ashlar);
  p.column(x, -5.21, z, 44.18, 12.87, red);
  p.column(x, 7.62, z, 44.58, 0.72, ashlar);
  p.column(x, 8.32, z, 38.53, 21.33, 0x625a53);
  p.column(x, 29.47, z, 44.86, 1.48, ashlar);
  p.column(x, 30.94, z, 45.44, 0.49, white);
  p.column(x, 31.42, z, 44.37, 0.28, slate);
  for (let j = 0; j < 16; j++) {
    const ang = j * turn,
      s = Math.sin(ang),
      c = Math.cos(ang);
    if (j === 8) continue;
    porticoColumn(p, f, x + 21.04 * s, 8.34, z + 21.04 * c, 1.887, 21.18, ashlar);
    if (j === 7) continue;
    const a = ang + turn / 2;
    const wall = offset(p, x + 18.955 * Math.sin(a), 0, z + 18.955 * Math.cos(a), a);
    light(f, wall, 0, 8.914, 6.78, 20.095, bronze, 4, 11, 4);
    if (f.fine) wall.box(0, 19.31, 0.223, 6.844, 0.253, 0.29, bronze);
    const sill = offset(p, x + 21.675 * Math.sin(a), 0, z + 21.675 * Math.cos(a), a);
    if (close(f)) {
      for (let k = -10; k < 24; k++) panel(sill, 0, k * 0.317, 0.033, 8.571, 0.026, 0xb17362);
    }
    if (j % 2 === 0) {
      light(f, sill, 0, 1.76, 4.703, 4.698, bronze, 3, 3, 4);
      lintel(f, sill, 0, 6.642, 4.946, 0x73352a, 0.817, false);
      ledge(sill, 0, 1.32, 5.334, 0.315, granite);
    }
  }
}

function portale(f, p, x, court) {
  const y = Math.max(grade(f) + 1.38, court ? 4.92 : 3.78);
  const w = court ? 8.27 : 8.91,
    t = y + 10.23;
  stair(f, p, x, y, 13.313, y * 1.47, false);
  if (!court) path(p, x, 7.123, 20.7, y * 1.46);
  panel(p, x, y, 0.048, w + 3.29, t - y + 1.46, recess);
  doorway(p, f, x, y, 6.213, 9.75, 0x623b2b, ashlar, 2);
  for (const d of pair) {
    p.box(x + d * 4.47, y, 0.263, 1.087, t - y, 0.67, ashlar);
    porticoColumn(p, f, x + d * 5.16, y, 1.63, 1.734, t - y, ashlar);
    lamp(f, p, x + d * 7.622, y + 5.63, 0.723, 0.861);
  }
  p.box(x, t, 0.976, 12.824, 1.726, 3.814, ashlar);
  p.box(x, t + 1.65, 1.127, 13.515, 0.44, 4.102, white);
  if (f.fine) {
    p.box(x, t + 0.128, 2.974, 12.819, 0.192, 0.32, white);
    lamp(f, offset(p, 0, 0, 2.85), x, t + 0.418, 0.267, 0.52);
  }
  const sill = t + 3.171,
    r = 3.458,
    head = 28.6;
  panel(p, x, sill - 0.83, 0.067, 10.35, head - sill + 2, ashlar);
  arched(p, x, head, 0.084, 5.162, 5.362, head, ashlar);
  light(f, p, x, sill, 2 * r, head - sill, black, 5, 6, 1);
  arched(p, x, head, 0.202, r, r, head, 0x2f3539);
  archTrim(p, x, head, 0.296, r, r, 0.42, black);
  if (f.fine)
    for (let j = 1; j < 8; j++)
      stroke(
        p,
        x,
        head,
        x + r * Math.cos((j * Math.PI) / 8),
        head + r * Math.sin((j * Math.PI) / 8),
        0.304,
        0.098,
        black,
      );
  for (const d of pair) {
    p.box(x + d * 4.39, sill - 0.28, 0.405, 1.11, head - sill + 0.362, 0.786, white);
    p.box(x + d * 4.39, head - 0.24, 0.395, 1.71, 0.469, 0.994, white);
  }
  ledge(p, x, sill - 0.772, 11.479, 0.622, white, 1.373);
  porchRail(f, p, x, t + 2.09, 2.824, 11.452, iron, 2.696);
}

function union(f, p) {
  const { w, h, base } = f,
    x = w / 2;
  if (base > 47) {
    if (w < 12) ledge(p, x, h - 0.913, w, 0.65, 0x643c36);
    return;
  }
  if (base > 20) {
    if (h < 8 && w > 5.3 && w < 7.5) {
      f.tone = white;
      f.kind = "wood";
      light(f, p, x, 0.037, w * 0.605, h - 0.43, iron, 3, 4);
      pediment(p, f, x, h - 0.017, w + 0.43, 2.092, 0.41, white, white);
    }
    return;
  }
  if (w < 5 || h < 35) return;
  const court = at(f, 11.63) && w > 50 && w < 55;
  const hall = at(f, 191.64) && w > 90;
  const gable = f.front || court || Math.abs(w - 42) < 0.85 || (w > 39 && w < 41);
  const basement = 7.795;
  panel(p, x, -1.612, 0.042, w, basement + 1.612, granite);
  ledge(p, x, basement - 0.719, w, 0.849, ashlar, 1.01);
  cornice(f, p, h, ashlar, white, 1.52, 1.782);
  if (gable) {
    blocks(f, p, basement, h - 2.22);
    pediment(p, f, x, h - 0.393, w + 0.89, w * 0.309 + 0.551, 0.457, white, null);
    if (f.front || court) {
      const a = h + 1.511;
      panel(p, x, a - 0.633, 0.097, 11.476, 6.753, ashlar);
      if (f.fine) for (const d of pair) ledge(p, x, a + (d > 0 ? 6.17 : -1.01), 12.188, 0.51, white);
      ledge(p, x, 35.06, w, 0.678, ashlar);
      portale(f, p, x, court);
    } else if (f.fine) {
      disk(p, x, h + 3.415, 0.176, 1.573, ashlar);
      disk(p, x, h + 3.415, 0.224, 1.086, limestone);
    }
  }
  if (hall) rotunda(f, p);
  const n = f.front || court ? 5 : gable ? 3 : hall ? 5 : layout(w, 11.5);
  const pitch = f.front ? 11.29 : court ? 9.603 : w / n;
  for (const [i, a] of centres(n, x, pitch).entries()) {
    if ((court || f.front || hall) && i === 2) continue;
    if (w / n < 6.8) continue;
    const t = hall ? 6.22 : 4.397;
    light(f, p, a, 1.658, t + 0.55, 4.101, iron, 3, 3, 4);
    const heads = hall
      ? [[10.634, 15.86]]
      : [
          [10.227, 9.031],
          [23.684, 8.641],
        ];
    if (h > 45 && !court) heads.push([36.716, 6.718]);
    for (const [y, ht] of heads) {
      light(f, p, a, y, t, ht, 0x353634, hall ? 4 : 3, hall ? 9 : 6, 1);
      ledge(p, a, y - 0.685, t + 1.319, 0.451, ashlar);
      lintel(f, p, a, y + ht + 0.218, t + 0.419, ashlar, 1.068);
    }
    if (gable && f.fine) panel(p, a, 20.9, 0.089, t + 0.471, 0.874, ashlar);
    if (hall) {
      disk(p, a, 33.18, 0.193, 1.232, ashlar);
      if (f.fine) disk(p, a, 33.18, 0.228, 0.851, white);
    }
    if (court) light(f, p, a, 36.77, t, 3.987, iron, 3, 2, 1);
  }
}

function dana(f, p) {
  const { w, h, base } = f,
    x = w / 2;
  if (base > 21) return;
  const porch = h < 13 && w > 39;
  const top = h + base > 20;
  clapboard(f, p);
  if (!base && w < 8 && h < 13) {
    panel(p, x, 1.54, 0.09, w, 9.71, 0x7a7163);
    light(f, p, x, 3.4, 3.723, 6.619, white, 3, 4);
    porchRail(f, p, x, 1.646, 0.34, w);
    return;
  }
  if (f.front || porch || (at(f, 281) && w > 40) || (at(f, 11) && w > 40)) {
    const n = porch || base ? 4 : 5;
    if (porch) panel(p, x, 1.505, 0.062, w, 9.77, 0x6b665b);
    for (const [j, a] of centres(n, x, w / n).entries()) {
      for (const y of base ? [1.34] : top ? [3.462, 13.633] : [3.129]) {
        if (j === 2 && f.front && y < 7) continue;
        const t = y > 7 || base ? 5.651 : 6.44;
        light(f, p, a, y, 3.166, t, white, 3, 4);
        shutters(f, p, a, y, 3.166, t, 0x202922);
      }
    }
    if (porch)
      for (const a of centres(5, x, (w - 1.129) / 4)) {
        porticoColumn(p, f, a, 1.56, 0.75, 0.911, 9.92);
      }
    if (f.front) {
      const y = 1.84;
      stair(f, p, x, y, 6.829, 3.54, true);
      path(p, x + 0.515, 5.119, 17.13, 3.29);
      doorway(p, f, x, y, 3.662, 7.16, 0x293228);
      fan(p, f, x, 9.044, 2.654, 1.827);
      for (const d of pair) porticoColumn(p, f, x + d * 3.08, y, 0.657, 0.768, 7.46);
    }
    if (h + base > 20 || porch) {
      porchRail(f, p, x, h, 0.254, w);
      for (const a of centres(6, x, (w - 0.51) / 5)) p.box(a, h, 0.263, 0.511, 3.23, 0.563, white);
    }
  } else cottageSide(f, p, white, 8, black);
}

function warren(f, p) {
  const { w, h, base } = f,
    x = w / 2;
  if (base > 23) return;
  const gold = 0xd6b882,
    glaze = 0x386962;
  if (w >= 20 && w <= 21 && h > 26 && h < 26.35) {
    f.tone = gold;
    f.kind = "brick";
    for (const y of [1.571, 13.697]) {
      panel(p, x, y, 0.052, w, 10.449, 0x5f5a4c);
      for (const a of centres(3, x, 6.177)) {
        light(f, p, a, y + 2.5, 4.365, 7.096, bronze, 3, 5);
        porchRail(f, p, a, y, 0.293, 4.643, glaze, 3.213);
      }
      for (const a of centres(4, x, 6.171)) {
        p.box(a, y, 0.376, 1.692, 10.11, 0.881, gold);
        p.box(a, y + 9.514, 0.452, 2.034, 0.638, 1.219, glaze);
      }
      ledge(p, x, y + 10.154, w, 0.914, gold, 1.674);
    }
    cornice(f, p, h, white, glaze);
    return;
  }
  if (f.front) {
    panel(p, x, 2.301, 0.036, w, 13.039, 0x937b57);
    p.box(x, -1.64, 0.513, w, 4.095, 1.562, granite);
    for (const a of centres(4, x, 9.066)) porticoColumn(p, f, a, 2.462, 0.997, 1.418, 13.169);
    for (const d of pair) {
      light(f, p, x + d * 9.155, 4.146, 3.701, 8.516, white, 3, 4);
      light(f, p, x + d * 3.158, 4.562, 0.985, 5.734, white, 2, 5);
    }
    stair(f, p, x, 2.441, 9.142, 5.312, true);
    doorway(p, f, x, 2.435, 4.662, 8.334, green, white, 2);
    fan(p, f, x, 11.051, 3.362, 1.91);
    p.box(x, 15.525, 0.666, w, 1.743, 2.884, white);
    cornice(f, p, h, white, limestone, 1.258, 3.682);
  } else if (at(f, 192) && base > 17 && w > 28) {
    for (const a of centres(3, x, 9.312)) light(f, p, a, 1.2, 3.56, 6.117, white, 3, 4);
    cornice(f, p, 7.186, white, limestone);
    pediment(p, f, x, 7.02, 48.87, 11.241, 0.42, white, null);
    fan(p, f, x, 12.612, 4.085, 2.201);
  } else if (w > 8.4 && w < 11 && at(f, 192)) {
    clapboard(f, p, white, 2.481);
    const d = f.right > f.left ? -1 : 1;
    p.box(x + d * 3.86, 2.535, 0.252, 1.738, 22.94, 0.624, white);
    for (const [y, ht] of [
      [4.358, 8.134],
      [18.231, 5.4],
    ])
      light(f, p, x, y, 3.39, ht, white, 3, 4);
  } else if (w > 12 && h < 19) {
    clapboard(f, p, white, 2.437);
    blocks(f, p, 2.423, h - 1.391, white, 1.027);
    for (const a of centres(layout(w, 13), x, w / layout(w, 13)))
      light(f, p, a, 4.03, 3.443, 8.043, white, 3, 4);
  } else if (w > 8) {
    clapboard(f, p);
    cottageSide(f, p);
  }
}
export function drawYard(f, p) {
  switch (f.row) {
    case 6979:
      union(f, p);
      break;
    case 7095:
      dana(f, p);
      break;
    case 7086:
      warren(f, p);
      break;
    default:
      return false;
  }
  return true;
}
