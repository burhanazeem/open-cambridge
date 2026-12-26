// Five arches carried across three adjacent parts of the existing
// stepped façade. The stairs start on the threshold of the raised wall.
import { archTrim, arched, disk, rail, roundHead, stroke } from "./district-stonework.mjs";
import { sash, cornice } from "./district-frontage.mjs";
import { pivot } from "./neighborhood-joinery.mjs";
import { iron, doubleHung, panelDoor, stoop } from "./neighborhood-porch.mjs";

const light = 0xf4ede1,
  shade = 0xc0b7a4,
  soft = 0xe2d9be,
  granite = 0xafa798,
  shadow = 0x322f2d;
const green = 0x407754,
  pine = 0x194530,
  brass = 0xba9050,
  trim = 0x8a6953,
  blue = 0x415769;

function head(p, x, y, w, h, base, color, border, z = 0.24) {
  arched(p, x, y, z, w / 2, h, base, color);
  archTrim(p, x, y, z + 0.065, w / 2, h, 0.198, border);
  for (const s of [-1, 1]) p.box(x + s * (w / 2 + 0.09), base, z + 0.059, 0.209, y - base, 0.195, border);
}
function medal(p, x, y, r, z, ink, field) {
  disk(p, x, y, z, r, shade);
  disk(p, x, y, z + 0.043, r * 0.847, field);
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2,
      c = Math.cos(a),
      s = Math.sin(a);
    const xy = (u, v) => [x + r * (c * u - s * v), y + r * (s * u + c * v)];
    p.form([xy(0, 0.116), xy(0.611, 0.32), xy(0.611, -0.32), xy(0, -0.116)], z + 0.072, ink);
  }
}
function greenDoors(f, p, x, y, w, h) {
  p.box(x, y, 0.311, w + 0.461, h, 0.38, shadow);
  for (const s of [-1, 1]) {
    const a = x + (s * w) / 4;
    p.box(a, y + 0.06, 0.521, w / 2 - 0.042, h - 0.142, 0.146, green);
    for (const [base, height] of [
      [0.06, 0.389],
      [0.49, 0.19],
      [0.776, 0.145],
    ]) {
      p.box(a, y + h * base, 0.618, w * 0.344, h * height, 0.086, pine);
      if (base > 0.7) {
        p.glass(a, y + h * base + 0.14, 0.679, w * 0.267, h * height - 0.28, 4);
        p.box(a, y + h * base, 0.716, 0.08, h * height, 0.083, green);
      } else if (f.fine) {
        p.box(a, y + h * base + 0.167, 0.672, w * 0.267, h * height - 0.334, 0.078, green);
      }
    }
    if (f.fine) p.box(x + s * 0.258, y + 3.1, 0.792, 0.153, 1.11, 0.214, brass);
  }
  p.box(x, y + h, 0.381, w + 0.821, 0.393, 0.876, shade);
}
function portals(f, p) {
  const x = f.w / 2,
    dx = 11.37,
    bottom = f.base;
  const q = pivot(p, 0, 0, 0, -bottom);
  // The survey represents the stair by an inclined plane over a
  // four-foot block. Clear its upper edge on each modeled tread.
  const landing = 8.32,
    run = 15.91,
    n = 16;
  const low = (f.rise?.(x, landing + run) ?? 0) + 0.33;
  const rise = bottom + 0.13 - low;
  q.box(x, -0.131, landing / 2, 58.71, bottom + 0.261, landing + 0.08, granite);
  for (let j = 0; j < n; j++) {
    const z = landing + (run * (j + 0.5)) / n,
      top = bottom + 0.13 - (rise * (j + 1)) / n;
    q.box(
      x,
      Math.min(low - 0.4, -0.13),
      z,
      58.612,
      top - Math.min(low - 0.4, -0.13),
      run / n + 0.025,
      granite,
    );
    q.box(x, top - 0.076, z + 0.044, 58.711, 0.082, run / n + 0.092, soft);
  }
  if (f.dist < 265)
    for (let i = -2.5; i <= 2.5; i++) {
      const a = x + i * dx,
        v = pivot(q, a, 0, -Math.PI / 2);
      rail(v, landing, bottom + 3.091, landing + run, low + 2.96, 0, 0.127, 0.148, iron);
      for (let j = 0; j <= 4; j++)
        q.box(a, bottom + 0.13 - (rise * j) / 4 - 0.632, landing + (run * j) / 4, 0.132, 3.602, 0.137, iron);
    }
  for (let j = -2; j <= 2; j++) {
    const a = x + j * dx;
    q.box(a, bottom, 0.077, dx, 15.48, 0.343, soft);
    q.box(a, bottom + 0.17, 0.249, dx - 0.312, 14.7, 0.164, shade);
    if (j % 2 === 0) greenDoors(f, q, a, bottom, 6.393, 13.597);
    else {
      for (let i = 0; i < 8; i++) q.box(a, bottom + 0.51 + i * 1.879, 0.344, dx - 0.139, 0.636, 0.19, light);
      q.box(a, 13.779, 0.426, 5.89, 6.638, 0.187, soft);
      for (const s of [-1, 1]) head(q, a + s * 1.193, 18.85, 1.49, 0.879, 14.159, blue, light, 0.586);
    }
    const radius = 4.8;
    head(q, a, 22.48, 9.6, 4.8, 22.23, shadow, shade, 0.53);
    archTrim(q, a, 22.48, 0.692, 4.29, 4.29, 0.49, granite);
    archTrim(q, a, 22.48, 0.75, radius, radius, 0.95, light);
    if (f.fine) {
      roundHead(q, a, 22.48, 0.766, 5.778, 5.778, 0.29, soft, light, 15);
      for (let i = 1; i < 9; i++) {
        const t = (i * Math.PI) / 9;
        stroke(q, a, 22.49, a + Math.cos(t) * 4.21, 22.49 + 4.21 * Math.sin(t), 0.657, 0.069, 0x554f4a);
      }
    }
    q.box(a, 22, 0.493, dx, 0.49, 1.12, light);
    q.box(a, 31.39, 0.299, dx + 0.062, 5.21, 0.684, soft);
    medal(q, a, 34, 1.731, 0.711, j % 2 ? 0x7f4a35 : 0x825032, j % 2 ? 0xbab087 : 0xddc384);
  }
  for (let i = -2.5; i <= 2.5; i++) {
    const a = x + i * dx;
    q.column(a, bottom, 1.084, 1.587, 14.71, light);
    for (const k of [bottom, 20.921]) q.box(a, k, 0.961, 2.31, 1.119, 1.99, shade);
    q.box(a, 21.673, 1.163, 2.737, 0.346, 2.42, light);
    if (Math.abs(i) > 2) continue;
    for (const s of [-1, 1]) head(q, a + s * 0.906, 34.675, 1.027, 0.612, 32.314, shadow, light, 0.74);
    if (f.fine) medal(q, a, 28.931, 0.641, 0.232, soft, light);
  }
  for (const [y, h, c, d] of [
    [30.962, 0.396, shade, 0.94],
    [36.44, 0.39, light, 1.16],
    [37.196, 0.62, light, 1.33],
    [37.816, 0.36, shadow, 1.429],
    [38.176, 0.408, shade, 1.53],
    [39.537, 0.602, trim, 1.892],
  ])
    q.box(x, y, d * 0.36, 61.25, h, d, c);
  if (f.fine) for (let i = -19; i <= 19; i++) q.box(x + i * 1.533, 36.788, 0.654, 0.648, 0.792, 1.19, light);
  // The modeled gable reaches 61 feet. Fit a glazed roundel to it.
  disk(q, x, 48.123, 0.22, 5.144, light, 42);
  disk(q, x, 48.123, 0.271, 4.32, blue, 42);
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    stroke(
      q,
      x,
      48.123,
      x + 4.32 * Math.cos(a),
      48.123 + 4.32 * Math.sin(a),
      0.349,
      i % 3 ? 0.097 : 0.201,
      iron,
    );
  }
  disk(q, x, 48.123, 0.369, 1.388, trim);
  medal(q, x, 48.123, 1.229, 0.404, brass, shadow);
  for (const s of [-1, 1]) {
    for (const t of [-1, 1]) q.box(x + s * 5.88, 47.583 + t * 4.931, 0.226, 1.119, 1.119, 0.412, soft);
    rail(q, x, 61.271, x + s * (x + 0.31), 49.935, 0.204, 0.473, 1.151, iron);
    rail(q, x, 60.778, x + s * (x + 0.31), 49.422, 0.18, 0.617, 0.754, trim);
    q.box(x + s * (x - 0.427), 40.19, 0.192, 0.854, 9.684, 0.682, trim);
  }
  q.box(x, 61.22, 0, 0.284, 3.44, 0.323, brass);
  q.box(x, 63.14, 0, 2.664, 0.324, 0.318, brass);
}

function nave(f, p) {
  const { w, h } = f,
    front = f.bearing < 200;
  const n = front ? 7 : 6;
  const span = (w - (front ? 11.5 : 3.13) - 4.318) / n;
  const first = front ? 4.318 : 3.13;
  p.box(w / 2, 0.038, 0.096, w, 7.113, 0.226, 0x8f7559);
  p.box(w / 2, 6.961, 0.248, w, 0.394, 0.65, light);
  for (let i = 0; i < n; i++) {
    const x = first + (i + 0.5) * span;
    head(p, x, 29.96, 6.562, 3.391, 14.77, blue, light);
    archTrim(p, x, 29.96, 0.429, 3.503, 3.612, 0.663, soft);
    p.box(x, 14.374, 0.29, 8.287, 0.503, 0.948, light);
    p.glass(x, 14.894, 0.351, 6.336, 14.984, 4, 0.4);
    for (const s of [-1, 1]) p.box(x + s * 3.66, 14.786, 0.195, 0.644, 15.21, 0.513, soft);
    for (let k = -1; k <= 1; k++) p.box(x + 1.604 * k, 14.87, 0.438, 0.109, 15.26, 0.123, iron);
    const levels = f.fine ? 9 : 4;
    for (let k = 1; k <= levels; k++) {
      const y = 14.825 + (k * 15.128) / levels;
      p.box(x, y, 0.468, 6.512, 0.082, 0.121, iron);
      if (!f.fine) continue;
      const a = x + (((k + i) % 3) - 1) * 1.29,
        b = y - 0.843;
      p.form(
        [
          [a - 0.411, b],
          [a, b + 0.638],
          [a + 0.411, b],
          [a, b - 0.638],
        ],
        0.473,
        k % 2 ? 0xa58d5a : 0x637e74,
      );
    }
    if (i) {
      const a = x - span / 2;
      medal(p, a, 32.88, 1.019, 0.248, trim, soft);
      head(p, a, 4.603, 4.1, 0.864, 1.33, shadow, soft, 0.31);
      p.glass(a, 1.472, 0.373, 3.988, 3.123, 1);
      p.box(a, 1.335, 0.414, 0.14, 3.802, 0.126, shade);
    }
  }
  cornice(f, p, trim, 1.274);
  if (front) sash(f, p, w - 5.682, h - 6.19, 5.126, 3.119, iron, light, 1, 2);
}

function tower(f, p) {
  const { w, h } = f,
    x = w / 2;
  const q = pivot(p, 0, 0, 0, -f.base),
    top = h + f.base;
  for (const a of [0.584, x, w - 0.584])
    q.box(a, Math.max(f.base, 24), 0.201, 1.17, top - Math.max(f.base, 24), 0.563, trim);
  for (const s of [-1, 1]) {
    const a = x + s * w * 0.21;
    q.box(a, 68.311, 0.221, w * 0.342, 0.371, 0.977, shade);
    for (let j = 0; j < 2; j++)
      head(q, a + (j - 0.5) * w * 0.076, 70.115, 0.882, 0.534, 68.693, iron, trim, 0.431);
    head(q, x + s * w * 0.09, 55.128, 1.067, 0.641, 50.12, iron, shade, 0.57);
    head(q, a, 89.7, 5.44, 3, 80.05, shadow, soft, 0.594);
    for (const k of [-1, 1]) {
      head(q, a + k * 1.26, 88.036, 2.095, 1.162, 80.229, 0x201f21, shade, 0.922);
      if (f.fine)
        for (let i = 0; i < 8; i++)
          q.box(a + k * 2.882, 80.913 + i * 1.077, 0.791, 0.636, 0.446, 0.821, soft);
      const u = a + k * 1.414;
      q.form(
        [
          [u - 1.294, 96.31],
          [u, 93.847],
          [u + 1.294, 96.31],
          [u + 1.294, 97.391],
          [u, 95.256],
          [u - 1.294, 97.391],
        ],
        0.877,
        0xa54328,
      );
    }
    disk(q, a, 89.981, 1.02, 0.664, 0x1d1d1e);
    q.column(a, 80.058, 1.116, 0.419, 8.16, light);
    q.box(a, 93.263, 0.481, 5.968, 4.477, 0.479, soft);
  }
  for (const [y, d, c] of [
    [78.64, 1.297, shade],
    [79.328, 1.527, light],
    [97.729, 0.979, shade],
    [top - 1.49, 1.23, trim],
    [top - 0.842, 2.81, shadow],
  ])
    q.box(x, y, 0.406, w, 0.724, d, c);
  if (f.fine) {
    for (let i = 0; i < 9; i++) q.box(((i + 0.5) * w) / 9, top - 2.061, 0.526, 0.63, 0.751, 1.652, shade);
  }
  if (Math.abs(f.bearing - 50) < 2 && f.base < 10) {
    q.box(x - 2.55, top + 1.46, -10.1, 0.362, 6.107, 0.348, iron);
    q.box(x - 2.55, top + 5.781, -10.1, 4.269, 0.39, 0.393, iron);
  }
  if (f.base < 10) {
    head(q, x, 17.266, 5.06, 3, 9.131, blue, light);
    q.box(x, 9, 0.414, 0.39, 10.598, 0.386, light);
    q.box(x, 23.007, 0.232, w, 6.092, 0.454, soft);
    for (const i of [-3, -1, 1, 3]) head(q, x + i * 1.792, 26.97, 1.042, 0.575, 24.474, shadow, light, 0.59);
  }
}

function rectory(f, p) {
  const { w, h, base } = f,
    x = w / 2;
  if (base > 20) {
    if (f.bearing < 75 && f.w > 2.24) {
      sash(f, p, x, 0.276, 1.879, 3.423, iron, shade);
      p.box(x, h - 0.018, 0.159, w + 0.32, 0.238, 0.718, 0x506558);
    }
    return true;
  }
  if (!f.front || w < 56) return false;
  cornice(f, p, 0x716254, 1.299);
  p.box(x, 0.082, 0.06, w, 2.65, 0.147, trim);
  for (const y of [2.56, 9.193]) p.box(x, y, 0.17, w, 0.596, 0.44, soft);
  for (const u of [-1.5, -0.724, 0.724, 1.5]) {
    const a = x + u * 14.84;
    head(p, a, 8.829, 5.61, 2.812, 3.48, trim, trim, 0.211);
    if (f.fine) roundHead(p, a, 8.829, 0.389, 3.041, 3.061, 0.57, shade, granite, 11);
    for (const s of [-1, 1]) {
      const b = a + s * 1.426;
      doubleHung(f, pivot(p, 0, 0.248, 0), b, 3.744, 1.857, 4.647, shade, iron);
      doubleHung(f, p, b, 14.326, 1.881, 5.283, trim, iron);
    }
  }
  const y = 3.48;
  head(p, x, 10.32, 5.821, 2.91, y, shadow, light, 0.462);
  archTrim(p, x, 10.32, 0.638, 3.172, 3.178, 0.526, soft);
  panelDoor(f, pivot(p, 0, 0.473, 0), x, y, 3.232, 6.871, 0x514431, light);
  for (const s of [-1, 1]) p.column(x + s * 3.088, y, 0.914, 0.738, 6.928, light);
  stoop(f, p, x, y, 7.84, 2.46, 4.11);
  doubleHung(f, p, x, 16.543, 1.832, 3.176, shade, iron);
  // The painted board is set into the lawn behind the surveyed fence.
  const depth = 48,
    z = f.rise?.(x, depth) ?? 0;
  for (const s of [-1, 1]) p.box(x + s * 6.34, z, depth, 0.437, 7.058, 0.44, trim);
  const wine = 0x622f28,
    cream = 0xf3e1b6;
  p.box(x, z + 1.848, depth, 12.63, 4.364, 0.397, cream);
  p.box(x, z + 2.056, depth + 0.13, 12.37, 3.91, 0.392, wine);
  p.sign(x, z + 4.11, depth + 0.438, 10.461, 1.473, "ST JOHN", null, cream);
  p.sign(x, z + 2.683, depth + 0.438, 11.369, 1.184, "THE EVANGELIST", null, cream);
  return true;
}

export function parish(f, p) {
  if (f.row === 12987) return rectory(f, p);
  if (f.row !== 13060) return false;
  const { w, h, bearing, base } = f;
  if (f.front && Math.abs(w - 34.74) < 0.3 && base > 6 && base < 8) portals(f, p);
  else if (w > 70 && h > 38) nave(f, p);
  else if (h + base > 103 && w > 15) tower(f, p);
  else if (base > 10 && base < 12 && bearing > 315 && w > 11 && w < 13) {
    sash(f, p, w / 2, 2.76, 3.11, 7.3, iron, soft);
    head(p, w / 2, 11.54, 3.08, 1.636, 10.412, shadow, shade);
    sash(f, p, w / 2, 20.32, 5.11, 3.69, iron, soft, 1, 2);
  } else if (w > 7 && w < 9 && h < 11 && bearing < 100) greenDoors(f, p, w / 2, 0.27, 4.75, 7.49);
  else if (w > 26 && w < 28 && bearing > 300 && h < 11)
    for (const a of [6.6, 18.32]) sash(f, p, a, 2.691, 8.442, 4.91, iron, shade, 1, 4);
  else if (bearing > 200 && w > 23 && h > 20 && base < 2) return false;
  return true;
}
