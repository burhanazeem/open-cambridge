// The east end of Professors' Row and the side street into CGIS. The
// porches sit at very different heights, even within the same City mesh.
import {
  at,
  close,
  layout,
  offset,
  centres,
  pair,
  panel,
  light,
  shutters,
  cornice,
  stair,
  white,
  black,
  green,
  slate,
  limestone,
  granite,
  bronze,
  ledge,
  doorway,
  porticoColumn,
  pediment,
  disk,
  stroke,
  rail,
  arched,
  archTrim,
} from "./neighborhood-harvard-joinery.mjs";
import { path, porch } from "./neighborhood-harvard-courts.mjs";
import { clapboard, cottageSide, porchRail } from "./neighborhood-harvard-cottages.mjs";

const house = {
  kind: "wood",
  use: "residential",
  section: true,
  upper: true,
  blank: true,
  roof: slate,
  floors: 2,
  minW: 3.269,
  minH: 4.92,
};
const school = { ...house, use: "academic" };
export const kirkland = {
  8445: {
    ...school,
    id: "299-1",
    name: "Luther Brooks House",
    bearing: 354.6,
    frontWidth: 33.88,
    tone: 0xe3c370,
    crown: [27.299, 0x9a4d3d, "brick"],
  },
  8465: {
    ...school,
    id: "299-3",
    name: "Joseph Lovering House",
    bearing: 8.63,
    frontWidth: 40.89,
    tone: 0xb7ad9d,
    crown: [31.066, 0x9a4d3d, "brick"],
  },
  8338: {
    ...school,
    id: "299-5",
    name: "17 Sumner Road",
    bearing: 100.92,
    frontWidth: 23.82,
    groundInset: 10.4,
    tone: 0x9d9180,
  },
  8705: {
    id: "241-58",
    name: "37 Kirkland",
    kind: "brick",
    use: "residential",
    blank: true,
    roof: slate,
    floors: 5,
    bearing: 166.1,
    frontWidth: 9.8,
    frontX: -125.8,
    frontY: -268.2,
    tone: 0x984c3f,
  },
  8535: {
    ...house,
    id: "296-16",
    name: "40 Kirkland",
    bearing: 9.88,
    frontWidth: 19.83,
    groundInset: 10.4,
    tone: 0xe7dfca,
    roof: 0x4b4848,
  },
  8566: {
    ...house,
    id: "296-11",
    name: "42 Kirkland",
    bearing: 356.28,
    frontWidth: 9.49,
    tone: 0xe2dfd2,
    floors: 3,
  },
  8567: { ...house, id: "296-10", name: "44 Kirkland", bearing: 9.48, frontWidth: 11.96, tone: 0x886c5b },
  8436: {
    ...house,
    id: "296-24",
    name: "20 Sumner Road",
    bearing: 280.15,
    frontWidth: 25.71,
    tone: 0xc0a07a,
  },
  8353: {
    ...house,
    id: "296-46",
    name: "16–18 Sumner Road",
    bearing: 279.67,
    frontWidth: 9.41,
    tone: 0xb3b099,
    floors: 3,
  },
  8288: {
    ...house,
    id: "296-31",
    name: "14 Sumner Road",
    bearing: 279.85,
    frontWidth: 23.01,
    tone: 0xe2c77c,
  },
  8239: {
    ...house,
    id: "296-36",
    name: "12 Sumner Road",
    bearing: 279.35,
    frontWidth: 16.39,
    tone: 0xd1c2a4,
    roof: 0x404650,
    floors: 2,
  },
  8272: { ...house, id: "299-7", name: "11 Sumner Road", bearing: 99.55, frontWidth: 33.3, tone: 0xd6bc79 },
};

function fluted(f, p, x, y, z, h, d, volutes = false) {
  porticoColumn(p, f, x, y, z, d, h, white);
  if (volutes) {
    const t = y + h - d * 0.378;
    for (const k of pair) {
      p.column(x + k * d * 0.172, t - 0.237, z, d * 1.017, 0.47, white);
      disk(p, x + k * d * 0.573, t, z + d * 0.571, d * 0.282, limestone);
      disk(p, x + k * d * 0.573, t, z + d * 0.584, d * 0.173, white);
      if (f.fine) disk(p, x + k * d * 0.573, t, z + d * 0.595, d * 0.089, granite);
    }
  }
  if (!close(f)) return;
  for (const angle of [-1.225, -0.817, -0.408, 0, 0.408, 0.817, 1.225]) {
    const a = Math.sin(angle),
      b = Math.cos(angle);
    p.box(
      x + a * d * 0.498,
      y + d * 0.488,
      z + b * d * 0.498,
      d * 0.063,
      h - d * 0.986,
      0.037,
      0xd5cab9,
      0,
      angle,
    );
  }
}

function brooks(f, p) {
  const { w, h, base } = f,
    x = w / 2;
  if (base > 25) return;
  if (f.front) {
    panel(p, x, 1.596, 0.038, w, 13.368, 0xa78049);
    p.box(x, -0.964, 0.315, w, 2.627, 1.044, granite);
    for (const a of centres(4, x, (w - 1.484) / 3)) {
      p.box(a, 1.656, 0.566, 1.103, 13.169, 1.102, white);
      for (const y of [1.621, 14.623]) p.box(a, y, 0.562, 1.421, 0.413, 1.38, white);
    }
    for (const a of centres(2, x, 17.297)) {
      light(f, p, a, 3.009, 3.809, 8.53, white, 3, 4);
      shutters(f, p, a, 3.009, 3.809, 8.53, 0x252820);
    }
    p.box(x, h - 1.637, 0.52, w, 1.516, 1.852, white);
    cornice(f, p, h, white, slate, 0.918, 2.624);
  } else if (at(f, 354.1) && w > 36 && h > 25) {
    p.box(x, 16.422, 0.173, w, 0.431, 0.514, white);
    for (const a of centres(2, x, 17.65)) {
      light(f, p, a, 17.484, 3.777, 6.52, white, 3, 4);
      shutters(f, p, a, 17.484, 3.777, 6.52, 0x252820);
    }
    cornice(f, p, h, white, limestone);
    pediment(p, f, x, h - 0.154, w + 0.646, 10.964, 0.289, white, null);
    light(f, p, x, h + 1.489, 3.884, 4.568, white, 3, 2);
    shutters(f, p, x, h + 1.489, 3.884, 4.568, 0x202420);
  } else if (at(f, 84.1) && w > 10 && w < 11 && h > 15) {
    porch(f, p, x, 2.477, w, 11.799, 1.862, green, white);
    path(p, x, 6.05, 12.241, 3.903);
    for (const d of pair) light(f, p, x + d * 3.126, 4.099, 0.976, 5.877, white, 1, 4);
  } else if (base && h > 7 && w > 8) {
    for (const a of centres(layout(w, 12.3), x, w / layout(w, 12.3)))
      light(f, p, a, 0.598, 3.208, 5.669, white, 3, 4);
    cornice(f, p, h);
  } else if (w > 6.121 && h > 10 && !base) {
    clapboard(f, p);
    cottageSide(f, p, white, 11.429, black);
  }
}

function lovering(f, p) {
  const { w, h, base } = f,
    x = w / 2;
  if (base > 25) return;
  if (!f.front) {
    if (w > 4.763 && h > 9) {
      clapboard(f, p);
      cottageSide(f, p, white, 11.213, black);
    }
    return;
  }
  const y = 2.694,
    t = h - 2.79;
  const posts = centres(4, x, (w - 3.57) / 3);
  panel(p, x, y, 0.052, w, t - y, 0x7c7267);
  p.box(x, -1.643, 0.97, w, y + 1.641, 2.453, granite);
  const bays = centres(3, x, (w - 3.57) / 3);
  for (const [i, a] of bays.entries()) {
    if (i === 0) {
      stair(f, p, a, y, 8.219, 5.873, true);
      // Use the opening between the two runs of the Kirkland retaining wall.
      p.apron?.([
        [a - 3.28, 5.657],
        [a + 3.28, 5.657],
        [a + 3.28, 16.17],
        [27.89, 48.8],
        [27.89, 55.4],
        [22.761, 56.4],
        [22.761, 50.42],
        [a - 3.28, 17.36],
      ]);
      doorway(p, f, a, y, 4.117, 8.156, green, white);
      for (const d of pair) light(f, p, a + d * 2.957, y + 0.614, 0.977, 7.51, white, 1, 5);
      p.box(a, y + 8.109, 0.17, 8.338, 1.116, 0.986, white);
    } else {
      light(f, p, a, 3.844, 3.938, 8.929, white, 3, 6);
      shutters(f, p, a, 3.844, 3.938, 8.929, black);
    }
    light(f, p, a, 16.437, 3.928, 7.053, white, 3, 4);
    shutters(f, p, a, 16.437, 3.928, 7.053, black);
  }
  p.box(x, 14.143, 0.627, w - 0.868, 0.788, 1.528, white);
  if (f.dist < 314)
    for (let i = 0; i < 3; i++) {
      const a = posts[i] + 1.204,
        b = posts[i + 1] - 1.204;
      const n = layout(b - a, 0.712);
      if (f.fine)
        for (let j = 0; j < n; j++) {
          const u = a + (j * (b - a)) / n,
            v = a + ((j + 1) * (b - a)) / n;
          p.box(u, 14.86, 1.332, 0.077, 2.831, 0.093, black);
          rail(p, u, 15.083, v, 16.734, 1.344, 0.102, 0.127, black);
          rail(p, u, 16.734, v, 15.083, 1.344, 0.102, 0.127, black);
        }
      for (const y of [15.023, 16.921, 17.533]) p.box((a + b) / 2, y, 1.356, b - a, 0.142, 0.164, black);
    }
  for (const a of posts) fluted(f, p, a, y, 2.336, t - y, 2.112, true);
  p.box(x, t, 1.31, w, 2.417, 4.511, white);
  p.box(x, t + 0.275, 3.619, w, 0.304, 0.527, limestone);
  cornice(f, p, h, white, limestone, 1.684, 7.224);
  pediment(p, f, x, h - 0.28, w + 0.689, 13.322, 0.361, white, null);
  for (const a of centres(3, x, 5.893)) {
    const center = Math.abs(a - x) < 2;
    light(f, p, a, 29.595, 3.748, 5.394, white, 3, 4);
    if (center) {
      arched(p, a, 34.983, 0.169, 1.874, 1.884, 34.983, 0x47392e);
      archTrim(p, a, 34.983, 0.267, 1.874, 1.884, 0.256, white);
      for (const d of pair) stroke(p, a, 34.983, a + d * 1.341, 36.337, 0.293, 0.106, white);
    }
  }
}

function sumner(f, p) {
  const { w, h } = f,
    x = w / 2;
  if (!f.front) {
    if (w > 4.574 && h > 8.932) {
      clapboard(f, p);
      cottageSide(f, p);
    }
    return;
  }
  // This two-tiered porch exists in plan beyond the mesh. Stone piers
  // separate it from the ground. The approach runs along its south edge.
  for (const [i, a] of centres(2, x, w * 0.533).entries()) {
    if (i === 1) doorway(p, f, a, 4.117, 3.436, 7.452, black, white);
    else light(f, p, a, 5.216, 3.39, 5.863, white, 2, 2);
    if (i === 0) doorway(p, f, a, 12.427, 3.612, 7.242, 0x48382b);
    else light(f, p, a, 13.404, 3.234, 6.236, white, 2, 2);
  }
  for (const a of centres(3, x, w * 0.414)) {
    p.box(a, -1.423, 7.527, 1.153, 5.179, 1.264, granite);
    porticoColumn(p, f, a, 4.011, 7.527, 0.512, 8.044);
  }
  for (const y of [3.241, 11.613]) {
    p.box(x, y, 4.26, w - 1.333, 0.777, 8.864, white);
    porchRail(f, p, x, y + 0.717, 8.327, w - 1.328);
    for (const d of pair) {
      const side = offset(p, x + d * (x - 0.812), 0, 0, Math.PI / 2);
      if (y > 9 || d === -1) porchRail(f, side, -4.167, y + 0.717, 0, 8.335);
      for (const a of centres(3, 4.257, 3.977)) side.box(-a, y + 0.617, 0, 0.281, 3.263, 0.299, white);
    }
  }
  cornice(f, p, h);
  pediment(p, f, x, h - 0.177, w + 0.763, 8.398, 0.407, white, null);
  light(f, p, x, h + 0.667, 3.209, 4.19, white, 2, 2);
}

function court(f, p) {
  const { w, h } = f,
    x = w / 2;
  if (h < 40 || w < 3.927) return;
  const street = w > 38 && w < 41 && at(f, 163.5);
  const n = street ? 3 : layout(w, 10.3),
    pitch = w / n;
  const front = at(f, 166, 73);
  const pale = 0xcebca2;
  if (f.front || street) {
    const r = street ? 1 : 0;
    for (const edge of [r, w - r]) p.box(edge, 1.03, 0.174, 0.299, h - 1.262, 0.451, pale);
  }
  if (f.front) {
    stair(f, p, x, 1.623, 7.31, 4.511, true);
    doorway(p, f, x, 1.661, 5.537, 7.617, 0x673020, white, 2);
    // Split around both planted islands in the entry court.
    p.apron?.([
      [x - 3.41, 4.327],
      [x + 3.41, 4.327],
      [x + 3.41, 8.4],
      [19.66, 14.7],
      [22.78, 21.62],
      [22.78, 62.18],
      [17.693, 62.18],
      [17.693, 20.38],
      [9.17, 13.82],
      [1.12, 13.82],
      [-6.136, 20.38],
      [-6.136, 62.18],
      [-11.16, 62.18],
      [-11.16, 21.62],
      [-7.96, 14.7],
      [x - 3.41, 8.4],
    ]);
    archTrim(p, x, 9.155, 0.201, 3.368, 1.594, 0.601, pale);
  }
  for (const [i, a] of centres(n, x, pitch).entries()) {
    const pairSet = pitch > 8.355 && !f.front;
    const width = f.front ? 6.422 : Math.min(pairSet ? 7.067 : 3.507, pitch * 0.741);
    for (let j = f.front ? 1 : 0; j < 5; j++) {
      const y = 1.648 + 8.996 * j;
      if (front) {
        panel(p, a, y - 0.342, 0.078, width + 0.885, 6.808, pale);
        if (pairSet && f.fine) p.box(a, y, 0.244, 0.374, 5.932, 0.32, pale);
      }
      light(f, p, a, y, width, 5.788, bronze, f.front ? 3 : pairSet ? 2 : 1, 2);
      ledge(p, a, y - 0.595, width + 1.39, 0.421, pale);
      if (f.front) archTrim(p, a, y + 5.64, 0.239, 3.391, 1.077, 0.311, pale);
      if (street && i === 1 && f.fine) {
        const y0 = y + 6.462;
        p.form(
          [
            [a - 0.387, y0],
            [a + 0.391, y0],
            [a, y0 + 1.087],
          ],
          0.138,
          pale,
        );
      }
    }
  }
  ledge(p, x, h - 4.957, w, 0.47, pale);
  p.box(x, h - 0.399, 0.229, w, 0.464, 0.689, 0x5a3430);
  if (!street && front && w > 8.811 && w < 11.576 && !f.front) {
    for (const y of [8.628, 17.639, 26.61, 35.613]) p.box(x, y, 0.37, w, 0.727, 0.898, pale);
  }
}

function turret(f, p, s) {
  const { w, h } = f,
    x = w / 2,
    trim = 0xb9b09e;
  if (f.front) {
    clapboard(f, p);
    pediment(p, f, x, h - 0.216, w + 0.397, 12.568, 0.327, white, null);
    light(f, p, x, h + 1.663, 3.21, 5.688, trim, 1, 2);
    for (const y of [4.385, 16.364])
      for (const a of centres(2, x, 8.69)) light(f, p, a, y, 3.878, 6.79, trim, 1, 2);
    const deck = offset(p, 17.76, 0, 0);
    deck.box(0, -0.87, 2.836, 16.394, 3.597, 5.901, granite);
    deck.box(0, 12.196, 2.932, 16.812, 0.916, 6.187, white);
    deck.box(0, 13.021, 2.978, 17.292, 0.278, 6.596, slate);
    for (const a of [-7.687, 0.417, 7.618]) porticoColumn(deck, f, a, 2.56, 5.626, 0.816, 9.682, white);
    porchRail(f, deck, -3.634, 2.757, 5.679, 7.906, trim);
    stair(f, p, 21.672, 2.711, 6.228, 8.663, true);
    path(p, 22.712, 5.278, 25.053, 8.418);
    // Four turnings around a real, finely tessellated corner tower. The
    // light centers lie at the radius of the City tower, not at its chord.
    for (const a of [-0.934, 0, 0.934, 1.799]) {
      const t = offset(p, 36.697 + 7.411 * Math.sin(a), 0, -4.554 + 7.411 * Math.cos(a), a);
      for (const [j, y] of [4.876, 16.426, 26.522].entries()) {
        light(f, t, 0, y, j < 2 ? 3.11 : 2.511, j < 2 ? 7.13 : 4.454, trim, 1, 2);
        ledge(t, 0, y - 0.578, 3.812, 0.334, white);
      }
      t.box(0, 32.786, 0.073, 7.067, 0.401, 0.528, trim);
    }
  } else if (at(f, 9.87) && w > 9.3 && w < 10.1) {
    doorway(p, f, 3.879, 2.79, 4.228, 8.494, green, white);
    for (const a of centres(2, x, 4.08)) light(f, p, a, 16.631, 3.374, 6.515, trim, 1, 2);
  } else if (w > 4.687 && h > 9) {
    clapboard(f, p, trim);
    cottageSide(f, p, trim);
  }
}

function canted(f, p, s) {
  const { w, h, base, row } = f,
    x = w / 2;
  const whiteBays = row === 8566,
    buff = row === 8353;
  const frame = whiteBays ? white : buff ? 0x6b6658 : 0xdbbe8e;
  if (!at(f, s.bearing, 57)) {
    if (w > 4.56 && h > 8.5) {
      clapboard(f, p, frame);
      cottageSide(f, p, frame, 10.184);
    }
    return;
  }
  if (f.front) {
    if (whiteBays) {
      panel(p, x, 2.561, 0.051, w, 9.917, 0x776958);
      porch(f, p, x, 2.607, w - 0.691, 9.137, 1.622, 0x514334, white);
      path(p, x, 5.116, 12, 3.861);
      return;
    }
    const door = buff ? x : x + 1.578;
    porch(f, p, door, 3.623, w * 0.867, 9.716, 4.093, 0x5b3628, frame);
    path(p, door, 6.082, 18, 5.972);
    const n = w < 10 ? 1 : 2;
    for (const a of centres(n, x, 4.117)) light(f, p, a, 16.839, 3.357, 6.615, frame, 1, 2);
    cornice(f, p, h, frame, bronze);
    return;
  }
  if (base) {
    const n = base < 20 ? 2 : 1;
    for (const y of n === 2 ? [1.916, 13.717] : [0.41]) {
      light(f, p, x, y, Math.min(3.076, w * 0.689), n === 2 ? 6.832 : h - 1.322, frame, 1, 2);
    }
    if (w > 4.827 && base > 25) pediment(p, f, x, h - 0.215, w + 0.33, 1.456, 0.419, frame, frame);
    return;
  }
  if (h < 14 || w < 3.371) return;
  const count = h > 32 ? 3 : 2;
  const step = (h - 4.123) / count;
  const ht = step * 0.59;
  for (let k = 0; k < count; k++) {
    const y = 4.422 + step * k;
    const size = Math.min(3.741, w * 0.593);
    light(f, p, x, y, size, ht, whiteBays ? 0x776958 : 0x473c36, 1, 2);
    if (f.fine && w > 4.721)
      for (const d of pair)
        p.box(x + d * (size / 2 + 0.315), y - 0.446, 0.229, 0.259, ht + 0.97, 0.436, frame);
    if (k) ledge(p, x, y - 2.262, w, 0.439, frame);
  }
  if (w > 5 || whiteBays) cornice(f, p, h, frame, bronze, 0.84, 0.826);
}

function walnut(f, p, s) {
  const { w, h, base } = f,
    x = w / 2;
  if (f.front) {
    clapboard(f, p, 0xe4d3b3);
    for (const y of [3.75, 15.423]) light(f, p, x, y, 4.194, 6.919, white, 2, 2);
    for (const [a, z] of [
      [-9.1, -0.879],
      [3.4, -0.49],
    ]) {
      const face = offset(p, a, 0, z);
      light(f, face, 0, 27.176, 4.41, 2.622, white, 2, 1);
      pediment(face, f, 0, 30.103, 7.712, 2.156, 0.209, white, null);
    }
  } else if (at(f, s.bearing) && w > 10.71 && h < 13 && !base) {
    porch(f, p, x, 2.714, w - 0.594, 8.338, 1.942, 0x8d3532, white);
    path(p, x, 5.229, 15, 4.136);
  } else if (at(f, s.bearing) && w > 10 && h < 13 && !base) {
    clapboard(f, p);
    for (const a of centres(2, x, 4.338)) light(f, p, a, 3.521, 3.298, 6.216, white, 1, 2);
  } else if (base && at(f, s.bearing) && w > 17) {
    for (const a of centres(2, x, 8.608)) light(f, p, a, 3.084, 3.073, 6.583, white);
    cornice(f, p, h);
  } else if (h > 9.453 && w > 4.374) {
    clapboard(f, p);
    cottageSide(f, p);
  }
}
function sumnerRow(f, p, s) {
  const { w, h, row, base } = f,
    x = w / 2;
  const honey = row === 8436,
    cream = row === 8272;
  const trim = honey ? 0x755f50 : white;
  if (f.front) {
    if (honey) {
      panel(p, x, 1.75, 0.05, w, 10.348, 0x936949);
      for (const a of centres(4, x, (w - 0.99) / 3)) p.box(a, 1.686, 0.46, 0.547, 10.573, 0.707, trim);
      for (const a of centres(2, x + 4.781, 8.307)) light(f, p, a, 3.68, 3.338, 5.667, white);
      p.box(x, -1.65, 0.21, w, 3.732, 0.765, granite);
      doorway(p, f, 4.411, 2.016, 3.335, 7.351, bronze, white);
      stair(f, p, 4.376, 2.013, 5.83, 3.766, true);
      path(p, 4.376, 5.21, 17.14, 3.487);
      cornice(f, p, h, trim, slate);
      const high = offset(p, 12.174, 0, -13.576);
      for (const a of pair) light(f, high, a * 2.186, 23.031, 3.491, 4.588, trim, 2, 2);
      pediment(high, f, 0, 27.967, 11.616, 3.883, 0.284, trim, null);
      return;
    }
    clapboard(f, p);
    if (cream) {
      for (const y of [3.873, 12.647]) {
        for (const a of centres(3, x, 10.389)) {
          if (y < 6 && a > x + 1) continue;
          light(f, p, a, y, 3.117, 5.617, white);
          shutters(f, p, a, y, 3.117, 5.617, black);
        }
      }
      porch(f, p, x + 10.29, 2.439, 9.248, 7.732, 3.134, 0x724831, white);
    } else {
      light(f, p, x, 17.201, 3.554, 6.656, white, 1, 2);
      light(f, p, x, 4.332, 4.608, 7.549, white, 2, 2);
      pediment(p, f, x, h - 0.434, w + 0.503, 7.784, 0.351, white, null);
      light(f, p, x, h + 1.449, 2.736, 3.913, white, 1, 2);
    }
  } else if (row === 8288 && w > 5 && w < 5.33 && at(f, 280) && !base && h < 16) {
    stair(f, p, x, 2.879, w, 4.104);
    doorway(p, f, x, 2.961, 3.459, 7.917, 0x713e29);
    path(p, x, 4.822, 15.93, 3.768);
  } else if (base && h > 6.594 && w > 17.26) {
    for (const a of centres(3, x, w / 3)) light(f, p, a, 0.413, 3.078, h - 1.918, trim);
  } else if (h > 8.155 && w > 4.574) {
    clapboard(f, p, trim);
    cottageSide(f, p, trim);
  }
}

export function drawKirkland(f, p, s) {
  switch (f.row) {
    case 8445:
      brooks(f, p);
      break;
    case 8465:
      lovering(f, p);
      break;
    case 8338:
      sumner(f, p);
      break;
    case 8705:
      court(f, p);
      break;
    case 8535:
      turret(f, p, s);
      break;
    case 8566:
    case 8353:
    case 8239:
      canted(f, p, s);
      break;
    case 8567:
      walnut(f, p, s);
      break;
    case 8436:
    case 8288:
    case 8272:
      sumnerRow(f, p, s);
      break;
    default:
      return false;
  }
  return true;
}
