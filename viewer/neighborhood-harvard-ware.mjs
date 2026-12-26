// Bracketed window hoods, canted fronts and two different depths of
// timber porch beside the Barker Center and on the next parallel street.
import {
  at,
  close,
  layout,
  offset,
  centres,
  pair,
  panel,
  light,
  cornice,
  lamp,
  stair,
  white,
  slate,
  granite,
  ledge,
  doorway,
  porticoColumn,
  pediment,
  disk,
  rail,
  archTrim,
} from "./neighborhood-harvard-joinery.mjs";
import { path, porch } from "./neighborhood-harvard-courts.mjs";
import { clapboard, cottageSide, porchRail } from "./neighborhood-harvard-cottages.mjs";

const house = {
  kind: "wood",
  use: "residential",
  upper: true,
  section: true,
  blank: true,
  roof: slate,
  floors: 2,
  minW: 3.46,
  minH: 3.52,
};
export const ware = {
  7243: {
    ...house,
    id: "349-13",
    name: "18 Prescott",
    bearing: 282.03,
    frontWidth: 12.63,
    tone: 0xd7b373,
    frame: 0x694537,
    edge: 0x33443e,
  },
  7186: {
    ...house,
    id: "349-16",
    name: "16 Prescott",
    bearing: 282.37,
    frontWidth: 12.08,
    tone: 0xe6ddbf,
    frame: 0xc0a578,
    edge: 0x5c503e,
  },
  6863: {
    ...house,
    id: "349-21",
    name: "6 Prescott",
    bearing: 289.81,
    frontWidth: 10.99,
    tone: 0xaaa895,
    frame: 0xc8b28c,
    edge: 0x5c4639,
    use: "office",
  },
  6790: {
    ...house,
    id: "349-24",
    name: "391 Harvard",
    bearing: 199.53,
    frontWidth: 12.5,
    tone: 0xe2d6c5,
    frame: 0x975544,
    edge: 0x614033,
    use: "academic",
  },
  6805: {
    ...house,
    id: "349-23",
    name: "7 Ware",
    bearing: 108.56,
    frontWidth: 10.47,
    tone: 0xd2a562,
    frame: 0xf2e4c8,
    edge: 0x72553a,
    use: "office",
  },
  7138: {
    ...house,
    id: "349-17",
    name: "15 Ware",
    bearing: 110.36,
    frontWidth: 23.32,
    tone: 0xc8bcaa,
    frame: 0xe4d7bc,
    edge: 0x645444,
  },
  7189: {
    ...house,
    id: "349-15",
    name: "17 Ware",
    bearing: 109.43,
    frontWidth: 28.45,
    tone: 0xebd478,
    frame: white,
    edge: 0xe4dcca,
  },
};

function hood(f, p, x, y, w, s) {
  const { edge, frame } = s;
  ledge(p, x, y, w + 0.179, 0.263, edge);
  const roof = y + 0.275,
    t = w * 0.5 + 0.315;
  p.form(
    [
      [x - t, roof],
      [x - t - 0.063, roof + 0.638],
      [x - t * 0.491, roof + 0.542],
      [x, roof + 1.045],
      [x + t * 0.491, roof + 0.542],
      [x + t + 0.063, roof + 0.638],
      [x + t, roof],
    ],
    0.267,
    frame,
  );
  if (!f.fine) return;
  disk(p, x, roof + 0.398, 0.303, 0.183, edge, 9);
  for (const d of pair) {
    p.box(x + d * (t - 0.322), roof - 1.268, 0.212, 0.23, 1.461, 0.319, frame);
    p.box(x + d * (t - 0.322), roof - 1.292, 0.232, 0.318, 0.312, 0.415, edge);
    rail(p, x, roof + 1.051, x + d * (t - 0.172), roof + 0.578, 0.311, 0.113, 0.234, frame);
  }
}

function capitalPorch(f, p, x, y, s) {
  const { edge, frame } = s,
    w = f.w - 1.216,
    depth = 4.576;
  const top = 14.676;
  doorway(p, f, x, y, 4.37, 8.277, 0x592f26, frame);
  stair(f, p, x, y, w - 1.18, 7.734, true);
  path(p, x, 6.31, 13.774, 7.442);
  for (const d of pair) {
    const u = x + d * (w / 2 - 1.01);
    p.box(u, y - 0.132, depth, 1.737, 2.832, 1.702, frame);
    p.box(u, y + 2.666, depth, 2.031, 0.297, 1.876, edge);
    for (const a of centres(2, u, 0.973)) {
      porticoColumn(p, f, a, y + 2.964, depth, 0.663, top - y - 2.994, frame);
      if (close(f))
        for (const r of [-0.177, 0, 0.171])
          p.box(a + r, y + 3.432, depth + 0.313, 0.047, top - y - 4.148, 0.102, white);
    }
    lamp(f, p, x + d * 3.326, 10.228);
  }
  const r = w * 0.31;
  archTrim(p, x, top - 0.992, depth + 0.225, r, 1.224, 0.42, frame);
  p.box(x, top, depth / 2, w, 1.02, depth + 0.857, frame);
  p.box(x, top + 0.891, depth / 2, w + 0.529, 0.344, depth + 1.387, edge);
  if (f.fine)
    for (const a of centres(9, x, (w - 0.49) / 9))
      p.box(a, top - 0.344, depth + 0.473, 0.233, 0.644, 0.533, edge);
}
function prescottSash(f, p, s) {
  const { w, h, row, base } = f,
    x = w / 2,
    cream = row === 7186,
    ochre = row === 7243;
  const { frame, edge } = s;
  if (base > 26.8) {
    if (w > 10 || h > 9 || !at(f, s.bearing, 61)) return;
    f.tone = slate;
    f.kind = "wood";
    const n = w > 8 ? 3 : w > 6 ? 2 : 1;
    for (const a of centres(n, x, w / n))
      light(f, p, a, 0.361, Math.min((w / n) * 0.764, 3.361), h - 1.133, frame, 1, 2);
    ledge(p, x, h - 0.225, w, 0.293, frame);
    if (cream) pediment(p, f, x, h - 0.14, w + 0.456, 1.471, 0.299, edge, frame);
    return;
  }
  if (base > 0) {
    if (w < 4.21 || h < 5.12) return;
    const n = layout(w, 11.58);
    for (const a of centres(n, x, w / n))
      light(f, p, a, 0.854, Math.min(3.923, (w / n) * 0.612), Math.min(h - 2.017, 7.117), frame, 1, 2);
    cornice(f, p, h, edge, frame, 0.753);
    return;
  }
  if (w < 3.715 || h < 10) return;
  const bay = at(f, s.bearing, 58) && w < 8.2;
  if (f.front || bay) {
    const lo = ochre ? 4.038 : cream ? 4.468 : 5.492;
    const upper = ochre ? 17.75 : 18.931;
    const near = close(f);
    panel(p, x, -2.007, 0.048, w, lo + 2.007, 0x8c705e);
    ledge(p, x, lo - 0.364, w, 0.438, edge);
    cornice(f, p, h, frame, edge, 1.1);
    if (bay) {
      for (const d of pair) p.box(x + d * (x - 0.157), lo, 0.192, 0.218, h - lo - 1.431, 0.439, frame);
      ledge(p, x, h < 20 ? h - 1.36 : 16.37, w, 0.436, frame);
      if (row === 6863) ledge(p, x, 15.961, w, 0.23, edge);
    }
    if (f.front) {
      if (cream) capitalPorch(f, p, x, lo, s);
      else {
        const d = ochre ? 3.875 : 4.76;
        porch(f, p, x, lo, w - 1.64, 9.11, d, 0x532c21, frame);
        path(p, x, 6.297, ochre ? 14.527 : 11.861, d + 2.04);
        if (!ochre) {
          for (const a of centres(9, x, (w - 1.724) / 9))
            p.box(a, lo + 8.744, d + 0.059, 0.311, 0.456, 0.571, frame);
          // The upper light on the roof plane is behind the storm sash line.
          const t = offset(p, 0, 0, -1.096);
          t.box(x, h - 0.319, -1.141, 5.339, 6.111, 2.392, slate);
          const g = offset(t, 0, 0, 0.139);
          light(f, g, x, h + 0.198, 3.693, 5.111, frame, 1, 2);
          pediment(g, f, x, h + 5.713, 5.81, 1.871, 0.289, edge, frame);
          const u = offset(p, 18.011, 0, 1.229);
          u.box(0, h - 0.117, -0.92, 5.197, 6.733, 2.079, slate);
          light(f, offset(u, 0, 0, 0.15), 0, h + 0.429, 3.788, 5.554, frame, 1, 2);
          pediment(u, f, 0, h + 6.172, 5.617, 1.984, 0.334, edge, frame);
        }
      }
    }
    for (const y of f.front ? [upper] : h < 20 ? [lo + 1.128] : [lo + 1.455, upper]) {
      const sw = f.front ? 3.622 : Math.min(3.687, w * 0.541),
        ht = h < 20 ? 6.759 : y > 15 ? 6.946 : 7.799;
      light(f, p, x, y, sw, ht, edge, 1, 2);
      if (!ochre) hood(f, p, x, y + ht + 0.229, sw, s);
      else ledge(p, x, y + ht + 0.236, sw + 0.511, 0.523, frame);
      if (near) {
        for (const d of pair)
          p.box(x + d * (sw * 0.5 + 0.259), y - 0.729, 0.186, 0.154, ht + 1.166, 0.279, frame);
        ledge(p, x, y - 0.476, sw + 0.826, 0.311, frame);
      }
    }
  } else {
    clapboard(f, p, edge);
    cottageSide(f, p, frame, 11.145);
  }
}
function lowPorch(f, p, s) {
  const { row, h, w, base } = f,
    x = w / 2,
    school = row === 6790;
  const { edge, frame } = s;
  if (f.front) {
    const y = school ? 3.221 : 2.854;
    panel(p, x, y, 0.058, w, h - y - 0.581, school ? 0x967760 : 0x78644b);
    p.box(x, -1.232, 0.253, w, y + 1.243, 0.962, granite);
    doorway(p, f, x, y, 4.293, 8.071, school ? 0x4f3427 : 0x442d22, frame);
    for (const d of pair) {
      porticoColumn(p, f, x + d * (x - 0.682), y, 0.413, 0.746, h - y - 1.045, frame);
      if (school) light(f, p, x + d * 3.193, y + 1.148, 1.154, 6.336, edge, 1, 3);
      else lamp(f, p, x + d * 3.453, 8.763);
    }
    cornice(f, p, h, frame, edge, 0.936, 1.914);
    // A low retaining line or fence crosses in front of each porch.
    // Keep the illustrated steps short, with no assumed opening in either.
    stair(f, p, x, y, school ? 7.166 : 6.421, school ? 3.341 : 5.477, true);
  } else if (base > 27) {
    if (h > 3.882 && w > 6.389) light(f, p, x, 0.4, w * 0.789, h - 1.098, frame, 3, 2);
  } else if (base > 2) {
    if (h > 8 && w > 3.16) {
      const n = layout(w, 12.345);
      for (const a of centres(n, x, w / n))
        light(f, p, a, 1.311, Math.min(3.92, (w / n) * 0.611), Math.min(h - 2.237, 6.774), frame, 1, 2);
      cornice(f, p, h, frame, edge, 0.726);
    }
  } else if (w > 3.48) {
    clapboard(f, p, frame, 2.557);
    if (at(f, s.bearing, 39) && h > 22.7) {
      const n = layout(w, school ? 17.53 : 10.517);
      for (const a of centres(n, x, w / n))
        for (const y of [4.593, h - 10.135]) {
          const ww = Math.min(school ? 4.281 : 3.452, (w / n) * 0.598);
          light(f, p, a, y, ww, 6.581, frame, school ? 2 : 1, 2);
          ledge(p, a, y + 6.747, ww + 1.265, 0.417, edge);
        }
    } else cottageSide(f, p, frame, school ? 12.184 : 10.422);
  }
}

function veranda(f, p, s) {
  const { w, h, row, base } = f,
    x = w / 2,
    lemon = row === 7189;
  const { frame, edge } = s;
  if (f.front) {
    const y = lemon ? 3.229 : 4.079;
    p.box(x, -0.726, 0.353, w, y + 0.719, 1.151, 0x565046);
    if (close(f))
      for (const a of centres(layout(w, 0.579), x, 0.579)) p.box(a, 0, 0.95, 0.077, y, 0.086, edge);
    panel(p, x, y, 0.051, w, h - y, lemon ? 0xab8d4c : 0x8c8271);
    const door = lemon ? 18.427 : 18.854;
    doorway(p, f, door, y, 3.674, 7.262, 0x563824, frame);
    stair(f, p, door, y, 5.684, 6.123, true);
    path(p, door, lemon ? 4.091 : 4.727, 22.178, 5.932);
    for (const a of centres(2, 8.349, 7.073)) light(f, p, a, y + 1.246, 3.494, 5.562, frame, 1, 2);
    const posts = [0.673, 8.341, door - 3.102, door + 3.013, w - 0.673];
    for (const [i, a] of posts.entries()) {
      if (i === 4 && w - a < 1 && posts[i] - posts[i - 1] < 1.22) continue;
      if (lemon) p.box(a, y, 0.811, 0.533, h - y - 0.68, 0.616, frame);
      else porticoColumn(p, f, a, y, 0.924, 0.548, h - y - 0.618, frame);
      if (i && i !== 3) porchRail(f, p, (posts[i - 1] + a) / 2, y, 0.864, a - posts[i - 1], frame);
    }
    p.box(x, h - 0.896, 0.595, w, 0.891, 1.939, edge);
    ledge(p, x, h - 0.178, w, 0.29, frame, 2.947);
  } else if (base > 12 && w > 21 && at(f, s.bearing)) {
    const n = lemon ? 3 : 4;
    for (const a of centres(n, x, w / n)) light(f, p, a, 0.889, 3.17, 6.121, frame, 1, 2);
    const g = lemon ? 8.41 : 11.5;
    const span = lemon ? 16.956 : 26.735;
    const rise = lemon ? 5.094 : 13.612;
    pediment(p, f, g, h - 0.222, span, rise, 0.196, frame, null);
    if (lemon) light(f, p, g, h + 0.357, 2.263, 2.628, white, 1, 1);
    else for (const a of centres(3, x, 2.778)) light(f, p, a, h + 1.444, 2.244, 4.583, frame, 2, 2);
  } else if (!base) {
    clapboard(f, p, frame);
    cottageSide(f, p, frame, 10.603);
  }
}
export function drawWare(f, p, s) {
  switch (f.row) {
    case 7186:
    case 7243:
    case 6863:
      prescottSash(f, p, s);
      break;
    case 6790:
    case 6805:
      lowPorch(f, p, s);
      break;
    case 7138:
    case 7189:
      veranda(f, p, s);
      break;
    default:
      return false;
  }
  return true;
}
