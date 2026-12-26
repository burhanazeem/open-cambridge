// Garden and Farwell are separate streets despite several shared lots.
// The Garden fronts sit at a lower datum than the Appian houses.
import {
  at,
  centres,
  pair,
  offset,
  panel,
  light,
  shutters,
  stair,
  lamp,
  white,
  black,
  green,
  slate,
  granite,
  ledge,
  doorway,
  porticoColumn,
  pediment,
  rail,
} from "./neighborhood-harvard-joinery.mjs";
import { clapboard, cottageSide } from "./neighborhood-harvard-cottages.mjs";
import { path, oriel, porch } from "./neighborhood-harvard-courts.mjs";

const frame = {
  kind: "wood",
  use: "residential",
  roof: slate,
  blank: true,
  upper: true,
  section: true,
  floors: 2,
};
const ash = 0x222b28,
  salt = 0xe5ddcd,
  ink = 0x171f23;
export const garden = {
  16764: {
    ...frame,
    id: "319-6",
    name: "1 Garden Street",
    kind: "brick",
    tone: 0x535859,
    bearing: 35.1,
    floors: 3,
    crown: [27.925, 0x914f3d, "brick"],
  },
  17964: {
    ...frame,
    id: "319-4",
    name: "2 Garden Street",
    tone: 0xd3d1c5,
    bearing: 31.1,
    frontBase: 2,
    frontWidth: 40.29,
    crown: [24.71, 0x8a4936, "brick"],
  },
  8126: { ...frame, id: "319-2", name: "3 Garden Street", tone: 0xa29684, bearing: 30.31, frontWidth: 10.57 },
  7900: {
    ...frame,
    id: "319-3",
    name: "10 Appian Way",
    tone: 0xe3ded3,
    bearing: 310.66,
    floors: 3,
    crown: [32.93, 0x874031, "brick"],
  },
  7769: { ...frame, id: "319-15", name: "57 Brattle Street", tone: 0xbdb49f, bearing: 142.74 },
  7737: {
    ...frame,
    id: "319-18",
    name: "10–12 Farwell Place",
    tone: 0xdedacc,
    bearing: 323.1,
    frontWidth: 49.2,
  },
  7752: { ...frame, id: "319-17", name: "16 Farwell Place", tone: 0x788083, bearing: 322.7 },
  7806: { ...frame, id: "319-11", name: "17 Farwell Place", tone: 0x948579, bearing: 53.1, frontWidth: 61.8 },
  7768: {
    ...frame,
    id: "319-16",
    name: "18–20 Farwell Place",
    tone: 0xdbba74,
    bearing: 322.24,
    crown: [23.12, 0x8d4534, "brick"],
  },
  7784: {
    ...frame,
    id: "319-14",
    name: "24 Farwell Place",
    tone: 0x7b6e65,
    bearing: 322.51,
    frontWidth: 38.1,
  },
};

function shuttered(f, p, x, y, w, h, shade = ash, trim = white) {
  light(f, p, x, y, w, h, trim, 3, 4);
  if (shade) shutters(f, p, x, y, w, h, shade);
}

function gardenFront(f, p) {
  const { row, w, h } = f,
    x = w / 2;
  if (row === 8126) {
    if (f.front) {
      // This 10.6 ft projecting strip holds the dark red door below one sash.
      stair(f, p, x, 2.282, 7.362, 3.523, true, black);
      path(p, x, 6.448, 8.712, 3.143);
      doorway(p, f, x, 2.282, 3.755, 7.965, 0x591f1e, white);
      for (const d of pair) {
        light(f, p, x + d * 2.569, 3.624, 0.801, 6.768, white, 1, 4);
        p.box(x + d * 3.625, 2.106, 0.234, 0.571, 9.632, 0.592, white);
        lamp(f, p, x + d * 4.339, 8.89, 0.548, 0.474);
      }
      light(f, p, x, 10.583, 6.04, 1.439, white, 5, 1);
      ledge(p, x, 12.208, 8.228, 0.551, white);
      light(f, p, x, 14.171, 3.46, 6.034, white, 3, 4);
      return;
    }
    const west = f.X + f.u * x < -2421;
    if (west)
      for (const y of [4.451, 15.28]) {
        light(f, p, x, y, 3.988, 6.795, white, 3, 4);
        ledge(p, x, y + 7.049, 5.054, 0.521, white);
      }
    else {
      light(f, p, x, 15.28, 3.988, 6.795, white, 3, 4);
      for (const a of centres(2, x, 4.106)) light(f, p, a, 4.451, 3.645, 6.795, white, 3, 4);
    }
    return;
  }
  if (row === 17964) {
    // The 2020 mesh has a gable apex 14.5 ft above the top of this plane.
    pediment(p, f, x, h + 0.071, 40.84, 14.29, 0.454, white, null);
    shuttered(f, p, x + 0.28, 24.286, 3.269, 5.168, ink);
    for (const d of pair) {
      const a = x + 11.548 * d;
      for (const y of [3.026, 13.02]) shuttered(f, p, a, y, 3.879, 6.165, ink);
    }
    stair(f, p, x, 1.273, 7.134, 3.167);
    path(p, x, 6.934, 10.338, 2.9);
    doorway(p, f, x, 1.273, 3.741, 7.484, 0xa73327, white);
    ledge(p, x, 9.122, 7.954, 0.934, white);
    p.box(x, 9.996, 0.411, 8.415, 0.287, 1.13, white);
    for (const d of pair) {
      light(f, p, x + 2.612 * d, 2.681, 0.948, 5.983, white, 1, 4);
      p.box(x + 3.514 * d, 1.237, 0.31, 0.674, 7.986, 0.671, white);
      lamp(f, p, x + 4.822 * d, 7.253);
    }
    return;
  }
  for (const a of centres(3, x, 7.04))
    for (const y of [2.882, 11.438, 20.007]) shuttered(f, p, a, y, 2.68, 4.767, ink, salt);
}

function appian(f, p) {
  const { w, h } = f,
    x = w / 2;
  if (f.front) {
    pediment(p, f, x, h, w + 0.701, 7.418, 0.326, salt, null);
    for (const a of centres(2, x, 2.807)) light(f, p, a, 29.882, 2.323, 2.837, ash, 2, 2);
    for (const a of centres(3, x, 8.034))
      for (const y of [3.697, 12.565, 21.611]) shuttered(f, p, a, y, 3.338, 5.316, ash, salt);
  } else if (at(f, 40.7) && w > 30) {
    for (const [i, a] of centres(4, x, 8.044).entries())
      for (const y of [3.697, 12.565, 21.611]) {
        if (i === 3 && y < 4) continue;
        shuttered(f, p, a, y, 2.974, 5.316, ash, salt);
      }
    const d = x + 12.066;
    stair(f, p, d, 2.173, 5.454, 3.59, true);
    doorway(p, f, d, 2.173, 3.404, 6.868, 0x3f423a, salt);
    ledge(p, d, 9.475, 5.88, 0.38, salt);
  } else cottageSide(f, p, salt, 10.117, green);
}

function brattle(f, p) {
  const { w } = f,
    x = w / 2;
  for (const [i, a] of centres(5, x, 8.205).entries())
    for (const y of [2.94, 11.882]) {
      if (i === 2 && y < 3) continue;
      shuttered(f, p, a, y, 3.032, 5.623, 0x28373a, salt);
    }
  doorway(p, f, x, 1.057, 3.346, 7.361, ink, white);
  stair(f, p, x, 1.057, 6.772, 4.985);
  for (const d of pair) light(f, p, x + d * 2.49, 2.143, 0.939, 6.134);
  p.box(x, 0.071, 1.589, w, 0.904, 3.236, granite);
  p.box(x, 9.224, 1.481, w + 0.467, 0.89, 3.754, salt);
  p.box(x, 10.049, 1.758, w + 0.794, 0.207, 3.739, white);
  for (const a of centres(6, x, 8.146)) porticoColumn(p, f, a, 0.914, 2.949, 0.645, 8.483, salt);
}

function farwell(f, p) {
  const { w, h, row } = f,
    x = w / 2;
  if (row === 7806) {
    // A very narrow two-story oriel on the street end. Its returns are
    // already represented in the City data, so keep the glass on that plane.
    if (!f.front) {
      if (w < 7) for (const y of [2.22, 10.703]) light(f, p, x, y, w * 0.612, 4.876, ink, 1, 2);
      else cottageSide(f, p, ink, 8.46);
      return;
    }
    for (const [i, a] of centres(7, x, 8.549).entries())
      for (const y of [2.245, 10.473]) {
        if (y < 3 && i === 3) {
          stair(f, p, a, 1.446, 6.229, 2.36, true);
          doorway(p, f, a, 1.446, 3.632, 6.507, ink, salt);
          ledge(p, a, 8.136, 5.171, 0.491, salt);
          continue;
        }
        light(f, p, a, y, 3.381, 4.847, 0x3f372e, 2, 3);
        ledge(p, a, y + 5.028, 3.973, 0.221, salt);
      }
    return;
  }
  const mason = row === 7737,
    gray = row === 7752,
    brown = row === 7784;
  const n = mason ? 5 : brown ? 4 : 2,
    mid = brown ? 21.826 : x;
  if (f.front) {
    const pitch = mason ? 9.355 : brown ? 9.23 : 15.368;
    for (const [i, a] of centres(n, x, pitch).entries())
      for (const y of [2.694, mason ? 13.43 : 11.681]) {
        if ((brown || mason) && y < 3 && i === 2) continue;
        shuttered(
          f,
          p,
          a,
          y,
          mason ? 3.134 : 3.443,
          mason ? 6.011 : 5.177,
          mason ? null : ink,
          mason ? ink : salt,
        );
      }
    if (mason) {
      porch(f, p, x, 1.435, 10.743, 8.929, 3.55, 0x4b331f, salt);
      for (const d of pair) light(f, p, x + 3.51 * d, 3.626, 1.181, 5.631, ink, 1, 3);
      p.form(
        [
          [-5.631, 0],
          [5.631, 0],
          [4.774, 1.738, -1.15],
          [-4.774, 1.738, -1.15],
        ].map(([a, y, z = 0]) => [a + x, y + 10.795, z]),
        3.809,
        slate,
      );
      if (f.fine)
        for (const a of centres(11, x, 4.57)) {
          p.box(a, 20.347, 0.567, 0.372, 1.187, 0.484, salt);
          rail(p, a, 20.15, a, 21.26, 0.717, 0.204, 0.248, salt);
        }
    }
    if (brown) {
      stair(f, p, mid, 1.831, 5.491, 3.154, true);
      doorway(p, f, mid, 1.831, 3.254, 6.969, ink, white);
      path(p, mid, 5.382, 6.389, 3.11);
      p.box(mid, 9.034, 0.319, 5.499, 0.483, 0.832, salt);
      // A broad dormer at y=26.9 is set back 1.2 feet on the pitched cap.
      const face = offset(p, x, 20.943, -1.009);
      panel(face, 0, 0, 0.051, 20.71, 5.843, 0x37383a);
      for (const a of [-8.23, 8.23]) {
        panel(face, a, 0.068, 0.099, 4.412, 5.683, 0x938677);
        light(f, face, a, 0.478, 2.887, 4.575, salt, 2, 3);
        ledge(face, a, 5.486, 4.623, 0.424, salt);
      }
    }
    if (!gray && !brown && !mason && f.fine)
      for (const d of pair) p.box(x + d * (x - 0.579), 1.272, 0.251, 0.18, h - 2.421, 0.173, salt);
  } else cottageSide(f, p, mason ? ink : salt, 9.721, mason ? null : ash);
}
export function drawGarden(f, p, s) {
  if (!Object.hasOwn(garden, f.row)) return false;
  const { row, w, h, base } = f,
    x = w / 2;
  if (base > 22 && w < 6) {
    f.kind = "brick";
    f.tone = 0x874334;
    return true;
  }
  if (base > 2.1) return true;
  const trim = row === 16764 ? 0xe7ded0 : row === 7806 ? 0x695846 : white;
  clapboard(f, p, trim, row === 8126 ? 2.047 : 1.053);
  if (row === 7900) appian(f, p);
  else if (row === 7769 && f.front) brattle(f, p);
  else if (row === 16764 || row === 17964 || row === 8126) {
    if (f.front || (row === 8126 && at(f, 30.3) && w > 15)) gardenFront(f, p);
    else if (row === 16764 && at(f, 125) && w > 43) {
      for (const [i, a] of centres(5, x, 8.473).entries())
        for (const y of [2.882, 11.438, 20.007]) {
          if (!i && y < 3) continue;
          shuttered(f, p, a, y, 3.001, 4.798, ink, salt);
        }
      porch(f, p, x - 16.946, 1.493, 6.318, 7.104, 2.479, ink, salt);
    } else cottageSide(f, p, white, 9.591, row === 16764 ? ink : null);
  } else if (row === 7769) cottageSide(f, p, white, 10.544, green);
  else farwell(f, p);
  return true;
}
