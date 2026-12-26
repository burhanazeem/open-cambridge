// Garden Street, the Radcliffe Yard and Appian Way. The similar red-brick
// halls use distinct rhythms, window shapes and entrances. The stone church
// and the concrete library follow the irregular returns of the City mesh.
import { arc, arched, archTrim, roundHead, disk, rail } from "./district-stonework.mjs";
import {
  white,
  limestone,
  granite,
  iron,
  slate,
  shade,
  green,
  pair,
  centres,
  ledge,
  arch,
  sash,
  archedLight,
  doorway,
  steps,
  porticoColumn,
  pediment,
} from "./district-harvard-stone.mjs";

const hall = (id, name, tone, floors, bearing, frontWidth, extra = {}) => ({
  id,
  name,
  tone,
  kind: "brick",
  roof: slate,
  floors,
  bearing,
  frontWidth,
  use: "academic",
  blank: true,
  ...extra,
});
export const radcliffeStudies = {
  8513: hall("290-8", "First Church in Cambridge", 0x817362, 2, 67, 41, {
    kind: "stone",
    use: "civic",
    roof: 0x545657,
  }),
  8050: hall("307-14", "Longfellow Hall", 0x974c3e, 3, 131.9, 140),
  7793: hall("319-13", "Gutman Library", 0xb6aa94, 4, 312, 85, {
    kind: "concrete",
    upper: true,
    section: true,
    roof: 0x978f80,
  }),
  16769: hall("307-3", "Knafel Center", 0x985242, 2, 163.3, 16.7, {
    upper: true,
    crown: [58.58, 0xe2daca, "wood", true],
  }),
  16999: hall("307-12", "Schlesinger Library", 0x8e4737, 3, 71.1, 102.8),
};

const sand = 0xb19b7c,
  brown = 0x886446,
  deep = 0x443733,
  buff = 0xd7c6a7,
  cream = 0xede4c9;
const black = 0x272d2e,
  brass = 0xd7b272,
  gray = 0x8c8173;

// Round openings in contrasting sandstone voussoirs. Deep blue and amber
// quarries appear only on the large five-light group above the main portal.
function churchLight(f, p, x, y, w, h, bell = false, quarries = false) {
  const r = w / 2,
    s = y + h - r;
  arched(p, x, s, 0.122, r, r, y, bell ? 0x292726 : 0x424454);
  if (!bell) p.glass(x, y, 0.154, w, s - y, 4);
  const thickness = bell ? 0.564 : 0.42;
  if (f.fine) roundHead(p, x, s, 0.289, r, r, thickness, brown, sand);
  else archTrim(p, x, s, 0.276, r, r, thickness, sand);
  for (const k of pair) p.box(x + k * (r + thickness / 2), y, 0.232, thickness, s - y, 0.372, sand);
  ledge(p, x, y - 0.381, w + 1.31, 0.376, sand);
  if (!f.fine) return;
  if (bell) {
    for (let b = y + 0.49; b < s; b += 0.74) p.box(x, b, 0.206, w, 0.131, 0.162, 0x554b3e);
    return;
  }
  for (const k of pair) p.box(x + (k * w) / 6, y, 0.217, 0.081, s - y, 0.12, iron);
  const n = Math.max(1, Math.round((s - y) / 1.86));
  for (let i = 1; i < n; i++) p.box(x, y + ((s - y) * i) / n, 0.22, w, 0.104, 0.125, iron);
  if (!quarries || f.mobile) return;
  for (const [i, t] of centres(5, x, w / 5.26).entries()) {
    for (let j = 0; j < 7; j++) {
      const a = y + 0.76 + ((s - y - 1.43) * (j + (i % 2) * 0.5)) / 6.5;
      const c = [0x84674b, 0x543f3c, 0x425561, 0x294059, 0x755b58][(i + 2 * j) % 5];
      p.form(
        [
          [t - 0.311, a],
          [t, a + 0.531],
          [t + 0.311, a],
          [t, a - 0.531],
        ],
        0.246,
        c,
      );
    }
  }
}

// Alternate runs of rough blocks on the face of each projecting buttress.
function buttress(f, p, x, h, w) {
  const z = 0.986;
  p.box(x, -0.93, z, w, h + 0.83, z * 2, 0x796c5b);
  ledge(p, x, h - 0.48, w + 0.66, 0.708, sand, 4.03);
  p.box(x, 0, z, w + 0.49, 3.71, z * 2.49, brown);
  p.box(x, 3.56, z, w + 0.58, 0.47, z * 2.65, sand);
  if (!f.fine) return;
  const n = Math.ceil((h - 4) / 1.56),
    pitch = (h - 4) / n;
  for (let i = 0; i < n; i++) {
    const color = [0x8a7967, 0x82725b, 0x726860, 0x978777, 0x846955][(3 * i + Math.floor(x)) % 5];
    p.box(x, 4 + pitch * i, 1.96, w + 0.034, pitch - 0.054, 0.124, color);
  }
}

function belfry(f, p) {
  const { w, h } = f,
    x = w / 2;
  for (const k of pair) {
    buttress(f, p, x + k * (x - 1.477), 33.5, 2.74);
    p.box(x + k * (x - 1.211), 33, 0.369, 2.32, h - 33, 0.723, 0x8c7c68);
  }
  for (const y of [4, 32.55, 58.81, 77.691, h - 0.936]) ledge(p, x, y, w, 0.837, sand, 1.78);
  for (const a of centres(2, x, 6.31)) {
    churchLight(f, p, a, 62.39, 4.418, 13.61, true);
    if (f.fine) for (const y of [65, 68.31, 71.62]) p.box(a, y, 0.249, 4.373, 0.53, 0.271, black);
  }
  churchLight(f, p, x, 39.67, 2.166, 15.41, true);
  const y = 24.62;
  p.box(x, y, 0.146, 4.761, 0.983, 0.21, deep);
  p.box(x, y - 2.14, 0.182, 0.974, 5.19, 0.246, deep);
  churchLight(f, p, x, 6.26, 3.37, 5.45);
  if (!f.fine) return;
  for (const a of centres(11, x, w / 11)) p.box(a, h - 1.659, 0.476, 0.626, 0.741, 0.976, sand);
}

function stonePortal(f, p) {
  const x = f.w / 2 + 1.286;
  for (const k of pair) {
    buttress(f, p, x + k * 17.364, 37.06, 3.12);
    rail(p, x + k * 19.277, 37.77, x, 64.13, 0.541, 0.879, 1.336, sand);
    if (f.fine) rail(p, x + k * 18.857, 37.397, x, 63.09, 0.429, 0.337, 1.041, brown);
  }
  churchLight(f, p, x, 48.28, 3.36, 7.802, true);
  for (const a of centres(5, x, 6.24)) churchLight(f, p, a, 26.836, 4.364, 11.11, false, true);
  ledge(p, x, 26.114, 30.496, 0.699, sand);
  // Shallow triangular field and successive concentric archivolts.
  p.form(
    [
      [x - 9.23, 15.64],
      [x + 9.23, 15.64],
      [x, 25.62],
    ],
    0.235,
    0x826f5c,
  );
  for (const k of pair) {
    rail(p, x + k * 9.42, 15.74, x, 25.74, 0.369, 0.559, 0.541, sand);
    p.box(x + k * 7.77, -0.81, 0.395, 1.923, 16.78, 0.751, 0x87735c);
    churchLight(f, p, x + k * 12.26, 6.24, 2.581, 3.663);
  }
  arched(p, x, 14.67, 0.452, 4.736, 4.731, 2.328, deep);
  p.box(x, 2.39, 0.397, 9.395, 11.813, 0.362, 0x503528);
  for (const k of pair) {
    const a = x + 2.365 * k;
    if (f.fine)
      for (const b of pair)
        for (const y of [3.046, 8.585]) {
          p.box(a + b * 0.994, y, 0.603, 1.641, 4.841, 0.122, 0x301e1a);
          p.box(a + b * 0.994, y + 0.156, 0.683, 1.384, 4.561, 0.083, 0x4a3027);
        }
    p.box(x + 0.442 * k, 6.334, 0.794, 0.13, 1.272, 0.256, brass);
  }
  for (let i = 0; i < 4; i++) {
    const r = 4.79 + i * 0.595,
      color = [sand, deep, 0xc6aa7f, brown][i],
      z = 0.565 + i * 0.26;
    if (i === 3 && f.fine) roundHead(p, x, 14.67, z + 0.113, r, r, 0.819, sand, brown, 19);
    else archTrim(p, x, 14.67, z + 0.114, r, r, 0.626, color);
    for (const k of pair) {
      const a = x + k * (r + 0.34);
      porticoColumn(p, f, a, 2.03, z, 0.591, 12.64, color);
      p.box(a, 14.38, z, 0.836, 0.609, 0.827, sand);
    }
  }
  steps(p, f, x, 2.387, 14.025, 1.279);
  p.box(x, 63.468, 0.413, 0.741, 3.618, 0.842, sand);
  p.box(x, 65.815, 0.42, 2.36, 0.64, 0.875, sand);
}

function firstChurch(f, p) {
  const { w, h, bearing } = f,
    x = w / 2;
  if (h > 76 && w > 17) return belfry(f, p);
  if (f.front) return stonePortal(f, p);
  ledge(p, x, 3.53, w, 0.632, sand, 1.27);
  ledge(p, x, h - 0.861, w, 0.83, sand, 1.31);
  if (w < 8) return;
  const large = h > 32;
  if (large && w > 35) {
    const a = x - 1.222;
    for (const k of pair) {
      buttress(f, p, x + k * (x - 1.46), 31.354, 2.78);
      rail(p, a + k * 20.91, 37.744, a, 62.168, 0.338, 0.651, 0.864, sand);
    }
    for (const u of centres(5, x, 5.946)) churchLight(f, p, u, 15.722, 4.451, 16.852);
    churchLight(f, p, a, 43.271, 3.482, 7.374, true);
  } else {
    const n = Math.max(1, Math.round(w / (large ? 13.7 : 9.64)));
    for (const a of centres(n, x, w / n)) {
      churchLight(f, p, a, 5.967, Math.min(4.03, (w / n) * 0.52), large ? 5.591 : 8.41);
      if (large) churchLight(f, p, a, 21.249, Math.min(6.29, (w / n) * 0.553), 10.8);
      else if (h > 27) churchLight(f, p, a, 17.286, 4.064, 7.43);
    }
    if (large && Math.abs(bearing - 67) < 1) buttress(f, p, w - 1.481, 31.56, 2.73);
  }
}

function dentils(f, p, x, y, w, color) {
  if (!f.fine || f.mobile) return;
  const n = Math.ceil(w / 1.62);
  for (const a of centres(n, x, w / n)) p.box(a, y, 0.435, 0.651, 0.498, 0.517, color);
}

function educationEntry(f, p, x) {
  steps(p, f, x, 1.767, 13.69, 1.376);
  doorway(p, f, x, 1.769, 5.36, 8.989, 0x4d3329, white, 2);
  arch(p, x, 11.172, 4.034, 4.035, 0.462, white, shade, false, 9, 0.386);
  for (let i = 1; i < 8; i++) {
    const a = (i * Math.PI) / 8;
    rail(p, x, 11.172, x + 3.91 * Math.cos(a), 11.172 + 3.91 * Math.sin(a), 0.411, 0.124, 0.108, white);
  }
  ledge(p, x, 10.723, 8.757, 0.485, white, 1.139);
  for (const k of pair) {
    p.glass(x + k * 3.511, 2.003, 0.201, 0.786, 8.176, 1);
    p.box(x + k * 4.101, 1.788, 0.26, 0.385, 9.33, 0.392, white);
    const a = x + k * 8.055;
    p.box(a, 1.04, 0.332, 1.876, 27.764, 0.609, white);
    for (const y of [1.56, 27.941, 28.473]) ledge(p, a, y, 2.611, 0.471, white, 1.42);
    if (f.fine) {
      for (const b of centres(4, a, 0.439)) p.box(b, 2.414, 0.644, 0.087, 25.104, 0.09, buff);
      for (const side of pair) disk(p, a + side * 0.909, 27.374, 0.699, 0.391, cream, 16);
    }
  }
  sash(p, f, x, 18.21, 3.563, 8.847, white, 1);
  ledge(p, x, 27.334, 4.921, 0.812, white);
  sash(p, f, x, 34.78, 3.463, 5.694, white, 1);
  pediment(p, f, x, 43.929, 18.983, 5.259, 0.715, white, 0x9a4c39);
}

function longfellow(f, p) {
  const { w, h } = f,
    x = w / 2;
  ledge(p, x, 0.18, w, 1.244, granite);
  ledge(p, x, 28.978, w, 1.92, 0xaba192, 1.69);
  ledge(p, x, h - 1.216, w, 1.234, white, 1.953);
  ledge(p, x, 31.206, w, 0.677, cream);
  dentils(f, p, x, h - 1.709, w, white);
  if (w < 7) return;
  if (f.front)
    for (const k of pair) {
      educationEntry(f, p, x + k * 40.424);
      for (let j = 0; j < 13; j++) {
        const a = x + k * (27.541 + 0.259 * (j % 2));
        p.box(a, 1.51 + j * 2.086, 0.217, 2.75 + (j % 2) * 0.51, 1.976, 0.415, limestone);
      }
    }
  const windows = f.front
    ? [...centres(2, x - 59.951, 9.609), ...centres(5, x, 10.017), ...centres(2, x + 59.951, 9.609)]
    : centres(Math.round(w / 10.39), x, w / Math.round(w / 10.39));
  for (const a of windows) {
    for (const y of [4.176, 18.46]) {
      sash(p, f, a, y, 3.934, 8.443, white, 1);
      ledge(p, a, y + 8.73, 4.917, 0.661, limestone);
    }
    if (f.front && Math.abs(a - x) < 25) {
      arch(p, a, 34.787, 2.809, 2.81, 0.332, cream, shade);
      ledge(p, a, 34.16, 5.966, 0.512, white);
      if (f.fine)
        for (let i = 1; i < 5; i++) {
          const t = (i * Math.PI) / 5;
          rail(
            p,
            a,
            34.793,
            a + 2.679 * Math.cos(t),
            34.79 + 2.679 * Math.sin(t),
            0.316,
            0.117,
            0.124,
            white,
          );
        }
    } else sash(p, f, a, 34.473, 3.82, 5.816, white, 1);
  }
}

// The top storey of Gutman is set back about eight feet in the City mesh.
// It must not be drawn on the same wall as the two lower ribbons.
function gutman(f, p) {
  const { w, h, base } = f,
    x = w / 2;
  const cement = 0xb6ab98,
    edge = 0x9d978b,
    metal = 0x373e3e;
  if (base > 45 || w < 8) return;
  if (h > 44) {
    ledge(p, x, h - 0.592, w, 0.582, edge);
    if (w < 17) return;
    for (const a of centres(3, x, w / 3)) p.box(a, 0.69, 0.043, 0.118, h - 1.737, 0.067, gray);
    p.glass(x, 14.346, 0.155, w - 1.834, 7.363, 1);
    for (const a of centres(3, x, w / 4)) p.box(a, 14.31, 0.214, 0.181, 7.416, 0.218, metal);
    return;
  }
  const n = Math.max(1, Math.round(w / 5.56)),
    pitch = (w - 0.47) / n;
  const band = (y, t, d) => {
    p.box(x, y, 0.288, w, t, d, cement);
    p.box(x, y - 0.216, 0.249, w, 0.216, d * 0.91, edge);
    if (!f.fine) return;
    for (const a of centres(n - 1, x, pitch)) p.box(a, y, 0.31 + d / 2, 0.044, t, 0.082, edge);
  };
  const windowStrip = (y, t, level) => {
    p.box(x, y, 0.068, w - 0.26, t, 0.122, metal);
    for (const [j, a] of centres(n, x, pitch).entries()) {
      const entry = level === 0 && f.front && Math.abs(a - x) < 5.499;
      p.glass(a, y + 0.221, 0.176, pitch - 0.194, t - 0.425, entry ? 3 : 1);
      if (!f.fine) continue;
      if (j) p.box(a - pitch / 2, y, 0.236, 0.167, t, 0.224, black);
      if (!level) p.box(a, y + 7.649, 0.256, pitch, 0.192, 0.256, metal);
      if (entry) p.box(a - pitch * 0.421, y + 2.476, 0.368, 0.128, 2.497, 0.24, brass);
      if (level === 1 && j % 4 !== 2) p.box(a, y + 0.247, 0.236, pitch - 0.288, 0.889, 0.136, 0xb8ac8e);
    }
  };
  if (base) {
    windowStrip(0.37, Math.min(6.918, h - 2.91), 3);
    return;
  }
  windowStrip(0.62, 10.967, 0);
  for (const y of [11.653, 23.211]) band(y, 4.49, 2.224);
  band(34.807, h - 34.788, 2.161);
  for (const y of [16.261, 27.808]) windowStrip(y, 6.773, 1);
  const bays = Math.max(2, Math.round(w / 19.8)),
    interval = (w - 2) / bays;
  for (const a of centres(bays + 1, x, interval)) {
    p.box(a, -1.446, 0.619, 1.241, 13.066, 1.192, cement);
    p.box(a, 10.342, 0.796, 1.282, 1.221, 1.696, cement);
    p.box(a, 15.876, 0.397, 0.32, 18.988, 0.456, metal);
  }
  if (f.front) steps(p, f, x, 0.838, 13.088, 1.723);
}

// The lantern is a twelve-sided drum on a square curb. The long axis
// of the hall misses its centre by 1.66 ft. Rotate the profiles about the
// measured drum centre so each opening lies flush against its own facet.
function lantern(f, p) {
  const x = f.w / 2 - 1.661,
    z = -35.31;
  p.box(x, 58.023, z, 12.131, 0.659, 12.28, cream);
  p.column(x, 58.608, z, 11.248, 0.867, white);
  p.column(x, 70.377, z, 11.778, 0.696, cream);
  p.column(x, 71.04, z, 10.36, 0.487, white);
  for (let i = 0; i < 12; i++) {
    const t = (i * Math.PI) / 6 - 0.029;
    const path = arc(0, 67.483, 0.998, 1.451, 8);
    const panel = [[1.003, 60.44], ...path, [-1.003, 60.44]].map(([u, y]) => [
      x + 5.117 * Math.sin(t) + u * Math.cos(t),
      y,
      5.117 * Math.cos(t) - u * Math.sin(t),
    ]);
    p.form(panel, z, 0x42494a);
    const a = t + Math.PI / 12;
    p.column(x + 5.292 * Math.sin(a), 59.467, z + 5.292 * Math.cos(a), 0.529, 10.962, white);
    if (!f.fine || f.mobile) continue;
    for (const y of [61.477, 62.872, 64.267, 65.662, 67.057])
      p.box(x + 5.159 * Math.sin(t), y, z + 5.159 * Math.cos(t), 1.949, 0.113, 0.206, slate, 0, t);
  }
  p.column(x, 75.473, z, 0.209, 3.629, brass);
  p.column(x, 77.791, z, 0.915, 0.825, brass);
}

function knafel(f, p) {
  const { w, h, base, bearing } = f,
    x = w / 2;
  if (base > 45) return;
  if (f.front) {
    lantern(f, p);
    steps(p, f, x, 2.369, 17.25, 1.278);
    doorway(p, f, x, 2.369, 5.591, 9.818, green, cream, 2);
    p.glass(x, 12.514, 0.242, 5.644, 1.498, 1);
    for (const a of centres(4, x, 4.657)) porticoColumn(p, f, a, 2.354, 1.037, 1.373, 12.16, white);
    p.box(x, 14.464, 0.636, w + 0.473, 2.129, 2.904, cream);
    p.box(x, 16.553, 0.73, w + 0.815, 0.471, 3.279, white);
    for (const k of pair) p.box(x + k * 7.353, 17.012, 0.957, 1.211, 2.133, 1.263, white);
    for (const a of centres(f.fine ? 19 : 10, x, f.fine ? 0.724 : 1.446))
      p.column(a, 17.066, 0.971, 0.273, 1.668, white);
    p.box(x, 18.757, 0.953, w, 0.333, 0.641, white);
    return;
  }
  if (base) {
    sash(p, f, x, 2.036, 5.943, 6.225, white, 1);
    pediment(p, f, x, 8.666, 9.467, 2.094, 0.524, cream, 0xcbb690);
    arch(p, x, 12.841, 7.267, 6.108, 0.666, buff, shade);
    ledge(p, x, 12.19, 15.381, 0.769, limestone);
    for (let i = 1; i < 10; i++) {
      const a = (i * Math.PI) / 10;
      rail(p, x, 12.806, x + 6.892 * Math.cos(a), 12.806 + 5.881 * Math.sin(a), 0.327, 0.166, 0.113, cream);
    }
    archTrim(p, x, 12.844, 0.409, 3.399, 2.992, 0.186, cream);
    pediment(p, f, x, 22.906, 23.274, 6.145, 0.691, white, 0x894a3d);
    p.box(x, 18.442, 0.115, 2.851, 3.799, 0.197, buff);
    return;
  }
  if (h < 36) return;
  ledge(p, x, 0.176, w, 1.39, granite);
  ledge(p, x, 14.73, w, 1.181, limestone);
  ledge(p, x, 28.841, w, 0.549, 0x874338);
  ledge(p, x, h - 1.384, w, 1.397, white, 1.633);
  if (w < 6) {
    for (let j = 0; j < 20; j++)
      p.box(x, 1.738 + j * 1.867, 0.136, w - 0.18, 1.71, 0.21, j % 2 ? 0x924838 : 0x8b4535);
    return;
  }
  dentils(f, p, x, h - 1.821, w, white);
  const front = Math.abs(bearing - 162) < 2;
  const count = front ? 3 : Math.round(w / 13.861);
  for (const a of centres(count, x, w / (count + 0.333))) {
    sash(p, f, a, 4.162, 3.72, 7.313, white, 1);
    ledge(p, a, 11.911, 4.765, 0.654, buff);
    if (!front) archedLight(p, f, a, 18.154, 4.72, 10.312, cream);
    for (const k of pair) sash(p, f, a + k * 1.785, 31.227, 3.017, 6.142, cream, 1);
  }
}

// Tall white tripartite frames have an independent lower row of lights.
// The half-round dormers are backed by the roof model, not floating glass.
function schlesinger(f, p) {
  const { w, h } = f,
    x = w / 2;
  ledge(p, x, 0.166, w, 2.796, granite, 1.041);
  ledge(p, x, 13.484, w, 1.716, white, 1.271);
  ledge(p, x, h - 1.263, w, 1.287, cream, 1.711);
  dentils(f, p, x, h - 1.764, w, cream);
  const n = w > 95 ? 7 : 4;
  for (const [i, a] of centres(n, x, w > 95 ? 11.16 : 11.681).entries()) {
    if (f.front && i === 3) {
      steps(p, f, a, 2.591, 13.44, 1.454);
      p.box(a, 2.583, 0.227, 9.233, 11.009, 0.443, white);
      p.glass(a, 3.009, 0.483, 6.723, 9.899, 1);
      p.box(a, 9.934, 0.539, 7, 0.461, 0.314, cream);
      p.box(a, 2.766, 0.548, 0.285, 7.277, 0.261, white);
      for (const k of pair) {
        const b = a + k * 7.589;
        p.column(b, -1.58, 3.762, 0.454, 9.194, green);
        p.column(b, 7.486, 3.761, 0.876, 0.464, green);
        p.column(b, 7.929, 3.764, 1.139, 1.236, 0xefe1b6);
        p.column(b, 9.041, 3.763, 0.749, 0.247, green);
      }
    } else sash(p, f, a, 3.651, 3.393, 8.412, 0xb1987d, 1);
    for (const u of centres(3, a, 2.464)) {
      p.glass(u, 16.965, 0.151, 2.194, 4.783, 1);
      if (f.fine) {
        for (const k of pair) p.box(u + k * 1.151, 16.818, 0.205, 0.214, 5.169, 0.104, white);
        p.box(u, 19.219, 0.204, 2.236, 0.099, 0.142, white);
      }
    }
    p.box(a, 22.366, 0.087, 7.48, 15.727, 0.136, white);
    for (const u of centres(3, a, 2.333)) {
      p.glass(u, 22.684, 0.196, 2.124, 15.127, 1);
      if (f.fine) p.box(u - 0.994, 22.659, 0.23, 0.129, 15.151, 0.124, white);
    }
    for (const y of [27.113, 32.614]) p.box(a, y, 0.223, 7.17, 0.144, 0.112, white);
    ledge(p, a, 37.946, 8.654, 0.892, limestone);
  }
  if (!f.front) return;
  archTrim(p, x - 0.33, h - 0.65, 0.417, 9.596, 5.186, 0.71, cream);
  if (!f.fine) return;
  for (const [a, z] of [
    [-32.81, -3.91],
    [-22.57, -3.54],
    [-12.56, -3.58],
    [13.22, -3.54],
    [23.43, -3.41],
    [33.27, -3.37],
  ]) {
    arched(p, x + a, 47.122, z + 0.132, 1.776, 1.977, 42.982, slate);
    archTrim(p, x + a, 47.121, z + 0.209, 1.776, 1.977, 0.239, white);
    for (const k of pair) p.box(x + a + k * 1.82, 42.913, z + 0.132, 0.293, 4.288, 0.351, white);
  }
}

export function drawRadcliffe(f, p) {
  switch (f.row) {
    case 8513:
      firstChurch(f, p);
      return true;
    case 8050:
      longfellow(f, p);
      return true;
    case 7793:
      gutman(f, p);
      return true;
    case 16769:
      knafel(f, p);
      return true;
    case 16999:
      schlesinger(f, p);
      return true;
    default:
      return false;
  }
}
