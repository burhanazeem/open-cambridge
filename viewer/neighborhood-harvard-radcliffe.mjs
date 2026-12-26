// Distinct houses on the Radcliffe perimeter. On the three buildings
// sharing 67 Brattle, use the campus plan and the many City wall breaks.
import {
  at,
  close,
  layout,
  grade,
  centres,
  pair,
  offset,
  panel,
  light,
  shutters,
  lintel,
  stair,
  lamp,
  fan,
  cornice,
  white,
  black,
  green,
  slate,
  limestone,
  granite,
  recess,
  ledge,
  doorway,
  porticoColumn,
  pediment,
  archTrim,
  arched,
  roundHead,
  disk,
} from "./neighborhood-harvard-joinery.mjs";
import { clapboard, cottageSide, porchRail } from "./neighborhood-harvard-cottages.mjs";
import { path, oriel, porch } from "./neighborhood-harvard-courts.mjs";
import { archedLight } from "./district-harvard-stone.mjs";

const yard = {
  kind: "brick",
  use: "academic",
  blank: true,
  section: true,
  upper: true,
  roof: slate,
  floors: 3,
};
const trim = 0xe5ddcc,
  pale = 0xd1c7b3,
  soft = 0xc1b19c,
  red = 0x913f34,
  ebony = 0x30281f;
export const radcliffe = {
  8260: {
    ...yard,
    id: "307-6",
    name: "Fay House",
    tone: 0x9b523e,
    bearing: 28.3,
    frontWidth: 54.45,
    roof: 0x6b6664,
  },
  7904: {
    ...yard,
    id: "307-13",
    name: "Putnam House",
    tone: 0x988f7f,
    bearing: 226.5,
    floors: 2,
    kind: "wood",
  },
  8031: {
    ...yard,
    id: "307-15",
    name: "Wallach House",
    tone: 0xe0d6c4,
    bearing: 222.9,
    floors: 2,
    kind: "wood",
  },
  7910: {
    ...yard,
    id: "321-1",
    name: "70 Brattle Street",
    tone: 0x874432,
    bearing: 30.69,
    frontWidth: 14.81,
    use: "office",
    roof: 0x655e5b,
  },
  8090: {
    ...yard,
    id: "321-2",
    name: "76–84 Brattle Street",
    tone: 0x995341,
    bearing: 24.02,
    frontWidth: 64.72,
  },
  8141: {
    ...yard,
    id: "307-11",
    name: "81 Brattle Street",
    tone: 0xd6bc8a,
    bearing: 203.73,
    floors: 2,
    kind: "wood",
  },
  8155: {
    ...yard,
    id: "307-10",
    name: "83 Brattle Street",
    tone: 0xb46951,
    bearing: 203.94,
    frontBase: 1,
    frontWidth: 22.23,
    floors: 6,
    use: "residential",
    minW: 2.69,
  },
  8210: {
    ...yard,
    id: "307-8",
    name: "85 Brattle Street",
    tone: 0xb3ab9c,
    bearing: 181,
    floors: 2,
    kind: "wood",
    use: "residential",
    crown: [32.9, 0x954b35, "brick"],
  },
  8245: {
    ...yard,
    id: "307-7",
    name: "12 Mason Street",
    tone: 0x864a38,
    bearing: 341.05,
    frontWidth: 13.38,
    use: "residential",
  },
  8415: {
    ...yard,
    id: "290-6",
    name: "11 Mason Street",
    tone: 0xaea592,
    bearing: 159.2,
    kind: "wood",
    use: "office",
    crown: [38.98, 0x925039, "brick"],
  },
};

function masonry(f, p, t = trim, base = 2.44, scale = 1) {
  const { w, h } = f,
    x = w / 2;
  if (f.base < 1) {
    panel(p, x, -1.861, 0.04, w, base + 1.863, granite);
    ledge(p, x, base - 0.285, w, 0.386, pale);
  }
  if (h > 9) cornice(f, p, h, t, soft, scale);
}
function balanced(f, p, count = 2, pitch = 10.05, t = white) {
  const { w, h } = f,
    x = w / 2;
  if (w < 4.15 || h < 9) return;
  const n = layout(w, pitch),
    m = Math.max(1, Math.min(count, Math.floor((h - 0.273) / 8.749))),
    rise = (h - 3.34) / m;
  const width = Math.min(3.748, (w / n) * 0.526),
    height = Math.min(7.221, rise * 0.66);
  for (const a of centres(n, x, w / n))
    for (let k = 0; k < m; k++) {
      const y = 2.464 + rise * (k + 0.126);
      light(f, p, a, y, width, height, t, 3, 4);
      if (f.fine) lintel(f, p, a, y + height + 0.24, width + 0.483, pale, 0.572, false);
    }
}

// White balustrade with short piers over the Garden Street entrance. The
// existing retaining course fits behind the bottom tread, under the deck.
function fay(f, p) {
  const { w, h, base } = f,
    x = w / 2;
  if (base > 42) {
    if (w < 7.1) ledge(p, x, h - 0.647, w + 0.342, 0.658, 0x653624);
    return;
  }
  if (base > 22) return;
  masonry(f, p, white, f.front ? 3.436 : 2.285, f.front ? 1.14 : 0.96);
  if (f.front) {
    for (const [i, a] of centres(5, x, 10.319).entries()) {
      for (const [j, y] of [5.046, 15.764, 25.069].entries()) {
        if (i === 2 && !j) continue;
        const ww = 3.931,
          hh = [6.774, 6.409, 5.227][j];
        light(f, p, a, y, ww, hh, white, 3, 4);
        lintel(f, p, a, y + hh + 0.273, ww + 0.396, pale, 0.852);
      }
    }
    const y = 3.849,
      top = 13.68,
      d = 4.896;
    p.box(x, -1.004, d / 2, 17.863, y + 1.004, d, granite);
    p.box(x, y - 0.26, d / 2, 18.26, 0.311, d + 0.371, pale);
    const stairPen = offset(p, x, 0, d);
    stair({ ...f, rise: (a, z) => grade(f, a + x, d + z) }, stairPen, 0, y, 10.664, 5.703, true);
    doorway(p, f, x, y, 4.689, 7.578, 0x403223, white, 2);
    fan(p, f, x, y + 7.729, 3.521, 1.437);
    for (const s of pair) {
      light(f, p, x + s * 3.216, y + 1.477, 0.994, 5.923, white, 1, 4);
      for (const a of [5.819, 8.033]) {
        porticoColumn(p, f, x + s * a, y, 4.264, 0.95, top - y, white);
        if (f.fine) porticoColumn(p, f, x + s * a, y, 0.843, 0.883, top - y, white);
      }
      lamp(f, p, x + s * 4.729, y + 5.365, 0.682, 0.636);
    }
    p.box(x, top - 0.15, 2.39, 18.413, 1.224, 5.57, white);
    p.box(x, top + 0.963, 2.52, 18.784, 0.32, 5.781, pale);
    p.sign(x, top + 0.049, 5.216, 6.011, 0.765, "FAY HOUSE", null, ebony);
    porchRail(f, p, x, top + 1.27, 4.966, 17.741, white, 2.789);
    for (const a of centres(5, x, 4.384)) {
      p.box(a, top + 1.269, 4.975, 0.55, 2.901, 0.564, white);
      p.box(a, top + 4.016, 4.977, 0.696, 0.212, 0.731, pale);
    }
    for (const d of pair)
      porchRail(f, offset(p, x + d * 8.764, 0, 2.436, Math.PI / 2), 0, top + 1.27, 0, 4.775);
    return;
  }
  if (at(f, 28, 6) && w > 23 && h < 26) {
    for (const a of centres(3, x, w * 0.313))
      for (const y of [4.481, 14.168]) {
        light(f, p, a, y, 3.513, 6.227, white, 3, 4);
        lintel(f, p, a, y + 6.511, 3.885, pale, 0.682, false);
      }
    return;
  }
  if (w > 103 && at(f, 222)) {
    for (const [i, a] of centres(11, x, 9.323).entries())
      for (const y of [4.577, 17.62, 30.384]) {
        if (i === 5 && y < 5) continue;
        light(f, p, a, y, 4.167, 7.322, white, 3, 4);
        lintel(f, p, a, y + 7.583, 4.449, pale, 0.835, i % 2 === 1);
      }
    for (const y of [14.454, 27.183]) ledge(p, x, y, w, 0.536, pale);
    porch(f, p, x, 2.996, 11.178, 10.128, 4.202, ebony, white);
    return;
  }
  balanced(f, p, 3, 10.437);
}

function gateHouses(f, p) {
  const { row, w, h, base } = f,
    x = w / 2,
    putnam = row === 7904;
  if (base) return;
  clapboard(f, p, white, putnam ? 2.128 : 1.669);
  if (f.front) {
    if (putnam) {
      for (const a of centres(3, x, 10.53)) {
        light(f, p, a, 14.631, 3.768, 5.636, white, 3, 4);
        shutters(f, p, a, 14.631, 3.768, 5.636, green);
      }
      panel(p, x, 2.04, 0.071, w - 0.8, 9.821, 0x847562);
      const door = x + 10.53;
      doorway(p, f, door, 2.35, 3.913, 7.799, 0x4b3021, white);
      fan(p, f, door, 10.236, 2.127, 0.933);
      for (const a of [x - 10.53, x]) light(f, p, a, 4.091, 4.119, 6.381, white, 3, 4);
      p.box(x, -0.94, 2.073, w + 0.07, 3.274, 4.276, granite);
      p.box(x, 2.119, 2.153, w + 0.327, 0.294, 4.376, white);
      p.box(x, 11.167, 2.069, w + 0.348, 1.235, 4.773, white);
      p.box(x, 12.333, 2.298, w + 0.598, 0.294, 4.784, pale);
      for (const a of centres(4, x, 10.529).map((a) => a + 0.116 * Math.sign(a - x)))
        porticoColumn(p, f, a, 2.323, 3.791, 0.881, 8.953, white);
      for (const a of [x - 10.53, x]) porchRail(f, p, a, 2.338, 3.799, 10.368, white);
      stair(
        { ...f, rise: (a, z) => grade(f, a + door, z + 4.18) },
        offset(p, door, 0, 4.18),
        0,
        2.287,
        7.086,
        3.466,
        true,
      );
      path(p, door, 6.616, 13, 7.2);
      return;
    }
    for (const a of centres(3, x, 7.154))
      for (const y of [3.818, 12.904]) {
        if (a > x + 5 && y < 5) continue;
        light(f, p, a, y, 2.826, 5.783, white, 3, 4);
        shutters(f, p, a, y, 2.826, 5.783, green);
      }
    const a = x + 7.154;
    doorway(p, f, a, 1.796, 3.789, 6.927, ebony, white);
    fan(p, f, a, 8.881, 2.311, 1.25);
    stair(f, p, a, 1.796, 5.478, 3.3, true);
    return;
  }
  cottageSide(f, p, white, putnam ? 10.141 : 9.849, putnam ? null : green);
}

function greenleaf(f, p) {
  const { w, h, base } = f,
    x = w / 2;
  if (f.front) {
    // The City model treats the 7.5 ft recess under this portico as solid.
    // A dark soffit and a second shallow rank of columns restore the relief.
    panel(p, x, -0.451, 0.081, w, 15.47, 0x372420);
    p.box(x, -0.54, 0.632, w, 3.361, 1.35, granite);
    stair(f, p, x, 2.865, 8.621, 5.263, true);
    doorway(p, f, x, 2.865, 4.661, 8.478, 0x743b2d, trim, 2);
    for (const side of pair) {
      light(f, p, x + side * 3.495, 4.677, 1.146, 6.591, trim, 1, 4);
      for (const a of [4.913, 6.619]) porticoColumn(p, f, x + side * a, 2.674, 1.013, 0.859, 10.657, trim);
    }
    fan(p, f, x, 11.485, 3.817, 1.416, trim);
    ledge(p, x, 13.176, w + 0.443, 1.226, trim, 2.77);
    p.box(x, 14.291, 0.645, w + 0.613, 0.314, 1.911, white);
    panel(p, x, 14.591, 0.093, w, 5.1, 0x8e4837);
    // Three low segmental dormers occur in the mesh 10.1 ft behind the porch.
    for (const a of [-6.32, 6.991, 20.334]) {
      const q = offset(p, a, 34.236, -9.91);
      panel(q, 0, 0.028, 0.079, 6.71, 5.766, pale);
      arched(q, 0, 5.479, 0.183, 3.337, 1.368, 5.224, white);
      archTrim(q, 0, 5.498, 0.208, 3.36, 1.369, 0.275, pale);
      light(f, q, 0, 0.594, 4.131, 4.512, white, 3, 4);
    }
    return;
  }
  if (base > 39) return;
  if (base > 18 && w > 13 && at(f, 30)) {
    cornice(f, p, h, trim, limestone, 1.032);
    archedLight(p, f, x, 0.673, 4.321, 9.505, trim);
    return;
  }
  if (base) return;
  masonry(f, p, trim, 2.61);
  if (at(f, 30) && w > 17) {
    for (const a of centres(2, x, 8.583)) {
      light(f, p, a, 5.361, 4.367, 8.449, trim, 3, 5);
      lintel(f, p, a, 14.018, 4.831, pale, 0.811);
      archedLight(p, f, a, 19.782, 4.372, 9.88, trim);
    }
  } else if (w > 4 && h > 13) balanced(f, p, 2, 9.842, trim);
}

function arcade(f, p) {
  if (f.base) return;
  const { w, h } = f,
    x = w / 2,
    street = at(f, 24, 4) && w > 31;
  const rhythm = street ? (w > 58 ? 7 : w < 50 ? 5 : 6) : layout(w, 10.858);
  const finish = street ? f : { ...f, fine: f.fine && f.dist < 72 };
  masonry(finish, p, trim, 2.64, 0.93);
  if (!street) {
    balanced(finish, p, 3, 10.659, trim);
    return;
  }
  const pitch = w / rhythm;
  for (const a of centres(rhythm, x, pitch)) {
    for (const y of [15.142, 25.663]) light(f, p, a, y, 3.807, 5.994, trim, 3, 4);
    if (f.front) {
      arched(p, a, 8.544, 0.081, 3.703, 3.89, 2.642, 0x543328);
      roundHead(p, a, 8.536, 0.339, 3.677, 3.889, 0.612, 0xab5d49, 0xd1b8a2, f.fine ? 13 : 7);
      for (const d of pair) {
        p.box(a + d * 3.962, 2.493, 0.165, 0.622, 6.124, 0.394, 0xaba08d);
        if (f.fine) ledge(p, a + d * 3.971, 8.417, 0.859, 0.318, pale);
      }
      light(f, offset(p, 0, 0, 0.046), a, 3.464, 4.085, 6.242, trim, 3, 4);
    } else light(f, p, a, 4.468, 3.863, 6.226, trim, 3, 4);
  }
}

// A six-story sweep of brick and cream piers. The two rounded projections
// are sampled by short City facets. Each facet carries its own slice of
// the shallow stone architrave and the continuous band of windows.
function brattleBays(f, p) {
  const { w, h, base } = f,
    x = w / 2;
  if (base > 2) {
    if (w > 4) ledge(p, x, h - 0.389, w, 0.321, pale);
    return;
  }
  const chimney = h > 72;
  if (chimney) {
    ledge(p, x, h - 0.486, w + 0.282, 0.521, soft, 0.917);
    ledge(p, x, h - 1.213, w + 0.061, 0.184, 0x88432a);
    for (const y of [10.969, 62.033]) ledge(p, x, y, w, 0.283, soft);
    return;
  }
  ledge(p, x, 65.49, w + 0.17, 0.381, pale, 0.922);
  ledge(p, x, 60.203, w + 0.07, 0.315, soft);
  ledge(p, x, 1.827, w + 0.05, 0.477, soft);
  panel(p, x, -2, 0.067, w, 3.912, 0x95604a);
  const entrance = at(f, 204.55, 0.29) && Math.abs(w - 6.536) < 0.15;
  const curved = w < 5.04 && f.bearing > 50 && f.bearing < 266;
  const n = f.front ? 2 : layout(w, 8.447);
  const t = 0xdfc79d,
    clay = 0x9b5842;
  const course = (a, y, l) => {
    panel(p, a, y, 0.092, l, 2.246, clay);
    panel(p, a, y + 0.154, 0.117, l - 0.354, 1.938, pale);
    if (!f.fine) return;
    const count = layout(l - 0.167, 1.007);
    for (const b of centres(count, a, (l - 0.25) / count))
      for (const j of [0, 1]) {
        disk(p, b, y + 0.642 + j * 0.904, 0.138, 0.373, clay, 6);
        if (close(f)) disk(p, b, y + 0.642 + j * 0.904, 0.153, 0.125, t, 8);
      }
  };
  if (curved) {
    course(x, 61.829, w - 0.362);
    for (const y of [1.971, 11.463, 60.674]) p.box(x, y, 0.156, w + 0.084, 0.273, 0.444, t);
  }
  if (f.front) for (const a of centres(2, x, 10.233)) course(a, 61.778, 4.743);
  for (let k = 0; k < 6; k++) {
    const y = 3.597 + k * 9.426;
    if (curved) {
      const width = w - 0.649;
      panel(p, x, y - 0.616, 0.079, w + 0.066, 6.816, t);
      ledge(p, x, y - 0.562, w + 0.078, 0.292, t);
      light(f, p, x, y, width, 5.337, t, 1, 2, 0);
      continue;
    }
    if (entrance && !k) {
      stair(f, p, x, 1.131, 6.786, 2.919, true);
      doorway(p, f, x, 1.131, 4.551, 7.338, 0x704522, t, 2);
      for (const s of pair) p.box(x + 2.935 * s, 0.82, 0.246, 0.842, 8.677, 0.712, t);
      archTrim(p, x, 9.454, 0.229, 2.843, 1.98, 0.541, t);
      fan(p, f, x, 8.732, 2.684, 1.798, t);
      lamp(f, p, x, 11.23, 0.883, 0.72);
      path(p, x, 5.626, 32.899, 2.642);
      continue;
    }
    if (w < 3.27) continue;
    const width = f.front ? 5.897 : Math.min(w / n - 0.812, w / n > 7.564 ? 4.97 : 2.721);
    if (width < 1.381) continue;
    for (const a of centres(n, x, w / n)) {
      const ww = f.front && a < x ? width + 1.964 : width;
      const bars = f.front && a < x ? 3 : width > 4 ? 2 : 1;
      light(f, p, a, y, ww, 5.213, t, bars, 2);
      if (f.fine) ledge(p, a, y + 5.411, ww + 0.529, 0.167, soft);
    }
  }
}

function brickMansard(f, p) {
  const { w, h } = f,
    x = w / 2;
  if (f.base) return;
  if (!at(f, 341.05) || w >= 17) {
    masonry(f, p, trim);
    balanced(f, p, 3);
    return;
  }
  // Nine adjacent coplanar segments end at four dormer peaks. Unify
  // the lower elevation once from the front, leaving the original dormers.
  if (w > 5.11 && w < 5.31 && h > 34) {
    panel(p, x, 28.34, 0.07, w, 6.349, 0x5e5450);
    light(f, p, x, 29.436, 3.861, 4.812, trim, 2, 3);
    ledge(p, x, 34.699, w + 0.379, 0.39, trim);
    return;
  }
  if (!f.front) return;
  const mid = -9.603,
    total = 73.53;
  const whole = offset(p, mid - total / 2, 0, 0);
  cornice({ ...f, w: total }, whole, 28.99, trim, pale, 0.85);
  panel(p, mid, -1.1, 0.055, total, 4.287, 0x684537);
  ledge(p, mid, 2.832, total, 0.361, granite);
  for (const [i, a] of [-37.72, -23.1, -7.213, 12.03].entries()) {
    const door = i % 2;
    if (door) {
      porch(f, p, a, 3.37, 10.138, 9.877, 2.359, 0x4a322b, trim);
      for (const d of pair) light(f, p, a + 3.381 * d, 5.266, 1.144, 6.644, trim, 1, 3);
      path(p, a, 7.984, 8.03, 4.671);
    } else oriel(f, p, a, 3.004, 13.542, 10.645, 2.436, trim, trim, 0x826044);
  }
  for (const a of centres(8, mid, 8.822)) {
    light(f, p, a, 18.244, 3.732, 6.99, trim, 1, 2);
    shutters(f, p, a, 18.244, 3.732, 6.99, 0x352d28);
    lintel(f, p, a, 25.536, 4.024, pale, 0.753, false);
  }
}

function masonTimber(f, p) {
  const { w, h } = f,
    x = w / 2;
  if (f.base > 4) return;
  clapboard(f, p, white, 1.671);
  if (h < 28) {
    cottageSide(f, p, white, 9.676);
    return;
  }
  // The gray upper band is wooden cladding, visually separated by the
  // broad eave. The connected wing carries mixed paired and single lights.
  ledge(p, x, 22.826, w + 0.355, 0.893, white, 1.505);
  ledge(p, x, 23.665, w + 0.286, 0.229, pale, 1.844);
  if (w < 6) return;
  const n = f.front ? 4 : layout(w, 10.947);
  for (const [i, a] of centres(n, x, w / n).entries()) {
    for (const y of [3.41, 14.241]) {
      if (at(f, 249.2) && w > 37 && i === 0 && y < 4) {
        doorway(p, f, a, 1.94, 3.637, 7.826, ebony, trim);
        stair(f, p, a, 1.939, 6.192, 3.38, true);
        ledge(p, a, 10.12, 5.888, 0.694, white);
      } else light(f, p, a, y, 3.558, 6.32, white, 3, 4);
    }
    if (f.fine) for (const d of pair) p.box(a + 2.466 * d, 23.921, 0.162, 0.282, 9.407, 0.409, white);
    light(f, p, a, 25.565, 3.688, 5.671, white, 3, 4);
  }
}

function brattlePorches(f, p, s) {
  const { row, w, h } = f,
    x = w / 2;
  if (f.base) return;
  if (row === 8210) {
    clapboard(f, p, pale, 2.198);
    if (f.front) {
      pediment(p, f, x, 24.813, w + 0.595, 7.909, 0.366, pale, null);
      for (const a of centres(2, x, 2.598)) {
        light(f, p, a, 25.729, 1.987, 3.472, pale, 1, 3);
        light(f, p, a, 15.463, 2.367, 6.774, ebony, 1, 3);
      }
      ledge(p, x, 22.676, 7.86, 0.697, pale);
      light(f, p, x, 4.148, 6.291, 6.734, ebony, 3, 3);
    } else if (at(f, 181) && w > 6 && w < 7 && h < 16) {
      doorway(p, f, x, 3.052, 3.717, 7.131, red, pale);
      stair(f, p, x, 3.052, 5.136, 5.442, true);
      p.box(x, 10.201, 1.018, 6.023, 0.365, 2.453, slate);
    } else cottageSide(f, p, pale, 8.979);
    return;
  }
  clapboard(f, p, trim, 1.92);
  if (!f.front) {
    cottageSide(f, p, trim, 9.522, red);
    return;
  }
  // Small cross gable over the left portion. Both triangular roof cheeks
  // die into the surveyed east-west ridge at 29.4 ft.
  const peak = 11.38,
    ry = 29.378;
  p.form(
    [
      [0, h],
      [peak, ry],
      [23.091, h],
    ],
    0.12,
    s.tone,
  );
  for (const a of [0, 23.091])
    p.form(
      [
        [a, h],
        [peak, ry],
        [peak, ry, -12.59],
      ],
      0.124,
      slate,
      "plan",
    );
  pediment(p, f, peak, h, 23.519, ry - h, 0.417, trim, null);
  const wine = 0x812c22;
  for (const a of [4.568, 26.769])
    for (const y of [4.013, 13.118]) {
      light(f, p, a, y, 3.344, 5.267, black, 2, 3);
      shutters(f, p, a, y, 3.344, 5.267, wine);
      ledge(p, a, y + 5.511, 4.289, 0.373, trim);
    }
  light(f, p, peak, 22.57, 2.979, 3.718, black, 2, 2);
  shutters(f, p, peak, 22.57, 2.979, 3.718, wine);
  const door = 18.3;
  porch(f, p, door, 2.138, 8.615, 8.491, 3.526, wine, white);
  path(p, door, 6.249, 17.268, 5.36);
  const q = offset(p, door, 10.882, 3.069);
  panel(q, 0, 0, 0.057, 7.736, 9.649, 0xd6bc8a);
  for (const d of pair) {
    p.form(
      [
        [door + 3.85 * d, 10.984, 0],
        [door + 3.85 * d, 10.984, 3.141],
        [door + 3.85 * d, 20.706, 3.141],
        [door + 3.85 * d, 20.706, 0],
      ],
      0,
      s.tone,
      "side",
    );
    q.box(d * 3.663, 0, 0.114, 0.412, 9.836, 0.392, white);
    light(f, q, d * 1.628, 1.881, 2.873, 5.849, black, 2, 3);
  }
  p.box(door, 20.355, 1.71, 8.689, 0.693, 3.672, trim);
  p.box(door, 20.99, 1.758, 8.887, 0.164, 3.751, slate);
}

export function drawRadcliffe(f, p, s) {
  switch (f.row) {
    case 8260:
      fay(f, p);
      break;
    case 7904:
    case 8031:
      gateHouses(f, p);
      break;
    case 7910:
      greenleaf(f, p);
      break;
    case 8090:
      arcade(f, p);
      break;
    case 8155:
      brattleBays(f, p);
      break;
    case 8245:
      brickMansard(f, p);
      break;
    case 8415:
      masonTimber(f, p);
      break;
    case 8210:
    case 8141:
      brattlePorches(f, p, s);
      break;
    default:
      return false;
  }
  return true;
}
