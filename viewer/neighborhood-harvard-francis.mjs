// Francis Avenue, from Kirkland up to the Divinity School. A common
// family of details with individual shutter colors, cutouts and porch plans.
import {
  at,
  layout,
  offset,
  centres,
  pair,
  panel,
  light,
  shutters,
  cornice,
  lamp,
  stair,
  white,
  green,
  slate,
  limestone,
  granite,
  bronze,
  doorway,
  porticoColumn,
  pediment,
  fan,
  lintel,
  rail,
} from "./neighborhood-harvard-joinery.mjs";
import { path, porch, oriel } from "./neighborhood-harvard-courts.mjs";
import { clapboard, cottageSide, porchRail } from "./neighborhood-harvard-cottages.mjs";

const wood = {
  kind: "wood",
  use: "residential",
  upper: true,
  section: true,
  groundInset: 10.4,
  blank: true,
  roof: slate,
  floors: 2,
  minH: 4.6,
};
const brick = { ...wood, kind: "brick" };
export const francis = {
  8788: {
    ...wood,
    id: "241-55",
    name: "1 Francis",
    bearing: 76.49,
    frontWidth: 7.65,
    tone: 0xe4e0d9,
    shade: green,
  },
  8910: { ...brick, id: "241-52", name: "5–7 Francis", bearing: 76.91, frontWidth: 9.15, tone: 0x974b35 },
  8983: {
    ...wood,
    id: "241-46",
    name: "9 Francis",
    bearing: 77.3,
    frontWidth: 33.2,
    tone: 0x9aaf78,
    frame: 0xd9cda2,
  },
  9057: {
    ...wood,
    id: "241-36",
    name: "11 Francis",
    bearing: 77,
    frontWidth: 29.2,
    tone: 0xdabd83,
    shade: green,
  },
  9122: {
    ...wood,
    id: "241-31",
    name: "17 Francis",
    bearing: 76.9,
    frontWidth: 40.6,
    tone: 0xe3dbcb,
    frame: 0x594e43,
  },
  9207: {
    ...wood,
    id: "241-29",
    name: "19 Francis",
    bearing: 76.91,
    frontWidth: 14.32,
    tone: 0x8b8d95,
    roof: 0x46454b,
  },
  9278: { ...brick, id: "241-26", name: "21 Francis", bearing: 77.6, frontWidth: 9.9, tone: 0x934839 },
  9334: {
    ...wood,
    id: "241-24",
    name: "23 Francis",
    bearing: 77,
    frontWidth: 25.5,
    tone: 0x878676,
    frame: 0xd9caae,
  },
  9392: { ...brick, id: "258-4", name: "30 Francis", bearing: 257.58, frontWidth: 33.04, tone: 0x8d4c3b },
  9307: { ...wood, id: "258-6", name: "24 Francis", bearing: 257.7, frontWidth: 33.87, tone: 0x75807b },
  9229: {
    ...wood,
    id: "258-8",
    name: "22 Francis",
    kind: "stucco",
    bearing: 257.2,
    frontWidth: 20.36,
    tone: 0xc4a873,
    frame: 0xe4ddd0,
  },
  9167: { ...wood, id: "258-10", name: "18 Francis", bearing: 257.1, frontWidth: 32.6, tone: 0x46524f },
  9113: {
    ...wood,
    id: "258-13",
    name: "16 Francis",
    bearing: 256.7,
    frontWidth: 41.9,
    tone: 0xe0dccc,
    shade: 0x1e2523,
  },
  9028: { ...wood, id: "258-16", name: "14 Francis", bearing: 256.8, frontWidth: 36.6, tone: 0x8a949e },
  8935: { ...wood, id: "258-21", name: "10 Francis", bearing: 257.2, frontWidth: 37.5, tone: 0xd8d4c4 },
  8778: {
    ...wood,
    id: "258-24",
    name: "49 Kirkland",
    bearing: 252.8,
    frontWidth: 40.5,
    tone: 0xd2c8b6,
    frame: 0x746051,
  },
};

function centerPorch(f, p, s) {
  const { w, row, h } = f,
    x = w / 2,
    c = row === 8910,
    frame = row === 9278 ? 0x849590 : white;
  const y = row === 8788 ? 3.422 : 1.89;
  const top = Math.min(h - 1.06, 11.889);
  panel(p, x, y, 0.048, w, top - y, 0x6b5f52);
  if (!c) {
    doorway(p, f, x, y, Math.min(w * 0.512, 3.792), Math.min(top - y - 0.239, 7.801), green, white);
    for (const d of pair) porticoColumn(p, f, x + d * (x - 0.551), y, 1.082, 0.614, top - y, frame);
    stair(f, p, x, y, w - 0.666, 5.469, true);
    path(p, x, w - 0.941, row === 8788 ? 14.986 : 20.859, 5.244);
    p.box(x, top, 0.581, w + 0.657, h - top, 2.082, frame);
    if (row === 9278) pediment(p, f, x, h - 0.286, w + 0.939, 5.546, 0.921, frame, 0x616e66);
    else {
      lamp(f, p, x, 12.421, 0.645);
      cornice(f, p, h, white, limestone, 0.863, 2.431);
    }
  } else {
    const cap = offset(p, x, 0, 1.278);
    cap.box(0, 13.296, -2.543, 13.723, 0.637, 5.458, white);
    for (const a of pair) {
      porticoColumn(cap, f, a * 4.799, 1.482, -2.344, 0.667, 11.864, white);
      doorway(p, f, x + a * 2.965, 1.969, 3.405, 7.788, 0x492b24, white);
      stair(f, p, x + a * 3.091, 1.973, 5.946, 4.868, true);
    }
    porchRail(f, cap, 0, 13.891, 0, 13.462, white);
  }
}
function raised(f, p, s) {
  const { w, h, base } = f,
    x = w / 2;
  if (w < 3.441 || h < 5.252) return;
  if (base > 20 && w > 11.2) return;
  if (base > 24 && w < 7.91) {
    const stone = h > 10.9;
    if (stone) {
      f.kind = "brick";
      f.tone = 0x854e3c;
      return;
    }
    const size = Math.min(3.542, w - 0.983);
    f.kind = "wood";
    f.tone = s.frame ?? white;
    light(f, p, x, 0.372, size, h - 1.037, s.frame ?? white, 2, 2);
    pediment(p, f, x, h - 0.194, w + 0.331, 1.677, 0.264, s.frame ?? white, s.frame ?? white);
  } else if (h > 6.474) {
    const n = layout(w, 9.087);
    for (const a of centres(n, x, w / n)) {
      const sw = Math.min(3.392, (w / n) * 0.543),
        ht = Math.min(6.578, h - 2.341);
      light(f, p, a, 0.841, sw, ht, s.frame ?? white, 2, 4);
      if (s.shade && w / n > 8.51) shutters(f, p, a, 0.841, sw, ht, s.shade);
    }
    cornice(f, p, h, s.frame ?? white, bronze, 0.726);
  }
}
function gable(f, p, x, y, knots, trim = white) {
  for (let j = 1; j < knots.length; j++) {
    const [a, b] = knots[j - 1],
      [d, e] = knots[j];
    rail(p, a + x, b + y, d + x, e + y, 0.331, 0.447, 0.731, trim);
  }
}
function portico(f, p, x, y, w, deck, door, s, style = 0) {
  const trim = s.frame ?? white;
  porch(f, p, x, y, w, 8.632, deck, door, trim, style);
  path(p, x, Math.min(w, 5.462), 14.96, deck + 2.071);
}
function weatherboard(f, p, s) {
  const { w, h, row } = f,
    x = w / 2,
    trim = s.frame ?? white;
  if (row === 8910 && at(f, 76.91) && w > 8.9 && w < 9.337) {
    if (f.front) {
      const q = offset(p, -6.807, 0, 5.228);
      centerPorch({ ...f, w: 13.65 }, offset(q, -6.825, 0, 0), s);
    }
    for (const y of [4.717, 16.34]) light(f, p, x, y, 4.271, 6.526, white, 3, 4);
    cornice(f, p, h, white);
    return;
  }
  if (w < 4.1 || h < 8.3) return;
  clapboard(f, p, trim, row === 8788 ? 2.771 : 1.649);
  if (row === 9207 && at(f, 76.9) && h > 14.76 && h < 15.2) {
    centerPorch(f, p, s);
    porchRail(f, p, x, h, 0.341, w, white);
    return;
  }
  if (row === 9229 && at(f, 257) && w > 14.1 && w < 15.1) {
    portico(f, p, x, 2.541, 9.326, 5.011, 0x674135, s);
    light(f, p, x, 14.757, 4.713, 5.652, trim);
    return;
  }
  if (row === 9392 && at(f, 257) && w > 16.5 && w < 18.6 && h < 14) {
    portico(f, p, x, 2.298, 13.657, 3.569, 0x72492d, s);
    porchRail(f, p, x, 11.212, 0.516, w, white);
    return;
  }
  if (w < 7.665 || !at(f, s.bearing, 19) || h < 18.693) {
    cottageSide(f, p, trim, 10.976, s.shade);
    return;
  }
  const n = row === 9113 ? 5 : layout(w, 10.589);
  for (const a of centres(n, x, w / n)) {
    const ww = Math.min(3.228, (w / n) * 0.507);
    for (const y of [3.984, h - 9.031]) {
      light(f, p, a, y, ww, 5.784, trim, 3, 4);
      if (s.kind === "brick") lintel(f, p, a, y + 6.049, ww + 0.349, limestone, 0.517, false);
      if (s.shade && w / n > 7.425) shutters(f, p, a, y, ww, 5.784, s.shade);
    }
  }
}
function facade(f, p, s) {
  const { row, h, w } = f,
    x = w / 2,
    trim = s.frame ?? white;
  const view = (a, y, width = 3.617, t = 6.412, nx = 2, ny = 2) => {
    light(f, p, a, y, width, t, trim, nx, ny);
    if (s.shade) shutters(f, p, a, y, width, t, s.shade);
  };
  const bank = (n, a, pitch, y = 3.742, t = 6.011) => {
    for (const b of centres(n, a, pitch)) view(b, y, Math.min(3.466, pitch * 0.738), t);
  };
  const dark = 0x502e22;
  const entrance = (a, depth, door = dark, width = 8.723, style = 0) =>
    portico(f, p, a, 2.286, width, depth, door, s, style);
  if (row === 8788 || row === 9278) {
    centerPorch(f, p, s);
    return;
  }
  if (row === 8910) {
    weatherboard(f, p, s);
    return;
  }
  if (row === 9207) {
    clapboard(f, p, white, 2.362);
    bank(2, x, 3.73, 4.045, 6.232);
    bank(2, x, 3.73, 16.533, 6.612);
    light(f, p, 15.161, 30.649, 5.172, 4.803, white, 3, 2);
    fan(p, f, 15.161, 35.573, 2.812, 1.613);
    gable(f, p, 0, 0, [
      [0, 25.7],
      [6.8, 33.9],
      [15.2, 41.4],
      [22.4, 37.3],
      [29.2, 25.2],
    ]);
    return;
  }
  if (row === 9307) {
    // The angular upper wall is part of the porch's bounding face.
    panel(p, x, 1.928, 0.05, w, 10.088, 0x4f544f);
    p.box(x, -1.871, 0.214, w, 3.815, 0.591, granite);
    p.box(x, 12.169, 0.481, w, 1.389, 1.697, white);
    for (const a of centres(5, x, (w - 1.226) / 4)) p.box(a, 1.822, 0.911, 0.661, 10.45, 0.767, white);
    porch(f, p, 24.318, 2.277, 6.404, 8.551, 1.357, dark, trim);
    p.apron?.([
      [21.66, 3.326],
      [26.944, 3.326],
      [31.38, 3.326],
      [34.44, 3.326],
      [34.44, 16.236],
      [30.654, 16.236],
      [30.654, 5.667],
      [21.66, 5.667],
    ]);
    bank(2, 8.762, 7.581, 4.113);
    view(30.081, 4.095);
    bank(2, 24.515, 4.347, 24.953, 4.698);
    return;
  }
  clapboard(f, p, trim, 2.158);
  switch (row) {
    case 8778:
      entrance(12.638, 2.87, 0x603626, 9.311);
      for (const y of [1.898, 11.157]) oriel(f, p, 27.637, y, 13.772, 9.271, 3.273, s.tone, trim);
      view(12.63, 12.539, 3.197, 5.339);
      view(27.069, 23.252, 3.183, 5.479);
      break;
    case 8983:
      bank(2, x - 4.816, 10.562, 3.837);
      bank(3, x, 10.562, 16.112);
      entrance(w - 6.117, 4.206, 0x573024, 8.521);
      break;
    case 9057:
      view(7.468, 4.304, 3.747, 6.287, 3, 4);
      view(21.892, 4.304, 3.747, 6.287, 3, 4);
      for (const a of centres(2, 16.873, 12.799)) view(a, 15.49, 3.329, 5.776, 3, 4);
      view(17.789, 31.67, 3.501, 4.176, 2, 2);
      gable(f, p, 0, 0, [
        [0, 24.8],
        [6.7, 33.1],
        [17.8, 40.6],
        [29.2, 33.1],
        [34.3, 24.8],
      ]);
      break;
    case 9113:
      for (const [j, a] of centres(5, x, w / 5).entries()) {
        if (j !== 2) view(a, 4.093, 3.235, 6.573, 3, 4);
        view(a, 15.632, 3.235, 6.383, 3, 4);
      }
      entrance(x, 3.782, green, 9.133);
      break;
    case 9167:
      for (const a of [7.714, 24.746]) {
        oriel(f, p, a, 1.725, 10.675, 8.451, 2.389, s.tone, white);
        view(a, 13.339, 3.553, 5.849);
      }
      break;
    case 9392:
      for (const a of centres(2, x, 19.762))
        for (const y of [3.792, 16.273]) {
          view(a, y, 3.445, 6.528, 3, 4);
          lintel(f, p, a, y + 6.921, 3.747, limestone, 0.527, false);
        }
      break;
    case 9229:
      bank(3, x, 4.302, 4.807);
      bank(3, x, 4.302, 14.603);
      break;
    case 9334:
      entrance(18.713, 5.629, 0x63523d, 9.227, 1);
      bank(2, 7.615, 4.252);
      bank(3, x, 7.12, 14.637);
      view(12.543, 25.232, 3.376, 4.539);
      pediment(p, f, x, h - 0.188, w + 0.483, 11.897, 0.336, trim, null);
      break;
    case 9122:
      bank(3, 24.46, 4.451);
      bank(2, 24.46, 10.197, 14.326);
      bank(2, 24.46, 8.394, 28.077, 4.524);
      entrance(7.786, 1.494, dark, 7.052);
      gable(
        f,
        p,
        0,
        0,
        [
          [10.079, 22.17],
          [13.8, 33.7],
          [24.5, 39.5],
          [34.7, 32.9],
          [39.6, 24.4],
        ],
        trim,
      );
      break;
    case 9028:
      bank(2, x + 4.906, 9.15);
      bank(3, x, 8.117, 13.843);
      bank(2, x, 5.89, 27.361, 4.184);
      entrance(6.801, 3.519, 0x672c26, 7.125, 1);
      gable(f, p, 0, 0, [
        [2.1, 22.1],
        [8.1, 33],
        [15.4, 37],
        [21.3, 37],
        [29.8, 33],
        [35.4, 22.1],
      ]);
      break;
    case 8935:
      bank(2, x - 8.844, 8.649);
      bank(4, x, 8.197, 13.726);
      entrance(25.312, 3.774, green, 11.546);
      porchRail(f, p, 25.312, 11.442, 3.774, 11.309);
      break;
  }
}
export function drawFrancis(f, p, s) {
  if (!Object.hasOwn(francis, f.row)) return false;
  if (f.base) raised(f, p, s);
  else if (f.front) facade(f, p, s);
  else weatherboard(f, p, s);
  return true;
}
