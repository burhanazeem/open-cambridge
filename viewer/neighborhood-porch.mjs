// Painted sash, timber doorcases and real-depth stoops in a wall frame.
// Heights and widths are local feet. Distances to walks vary by building.
import { rail, archTrim, arched } from "./district-stonework.mjs";
import { pivot } from "./neighborhood-joinery.mjs";

export const chalk = 0xf1e9d9,
  bone = 0xdcd3bc,
  coal = 0x343539,
  stone = 0x9d9a91,
  iron = 0x393731,
  black = 0x282b2a,
  brick = 0x854939;

export function doubleHung(f, p, x, y, w, h, trim = chalk, paint = coal, shutter, cap = trim) {
  if (w < 1.4 || h < 2.16) return;
  p.box(x, y - 0.17, 0.043, w + 0.48, h + 0.46, 0.157, paint);
  p.glass(x, y, 0.166, w, h, 0);
  p.box(x, y - 0.365, 0.195, w + 0.741, 0.328, 0.757, trim);
  p.box(x, y + h + 0.088, 0.178, w + 0.627, 0.318, 0.572, cap);
  for (const s of [-1, 1]) {
    const a = x + s * (w * 0.5 + 0.113);
    p.box(a, y - 0.09, 0.19, 0.228, h + 0.176, 0.334, trim);
    if (shutter) {
      const u = x + s * (w * 0.68 + 0.408);
      p.box(u, y - 0.065, 0.139, w * 0.328, h + 0.189, 0.238, shutter);
      if (f.fine) {
        for (let j = 0; j < 2; j++)
          p.box(u, y + 0.186 + j * h * 0.467, 0.28, w * 0.267, h * 0.415, 0.073, 0x202424);
        if (f.dist < 83)
          for (let j = 0; j < 18; j++)
            p.box(u, y + 0.19 + ((h - 0.36) * j) / 17, 0.321, w * 0.265, 0.106, 0.09, shutter);
      }
    }
  }
  p.box(x, y + h * 0.49, 0.261, w, 0.141, 0.211, paint);
  if (!f.fine) return;
  if (w > 2.41) {
    p.box(x, y + h * 0.51, 0.265, 0.061, h * 0.483, 0.113, paint);
    p.box(x, y + h * 0.717, 0.26, w, 0.068, 0.122, paint);
  }
  p.box(x, y + h + 0.467, 0.23, w + 0.97, 0.16, 0.798, trim);
  p.box(x, y - 0.48, 0.164, w + 0.42, 0.178, 0.448, cap);
}

export function watertable(f, p, base = 2.7, trim = bone, tint = brick) {
  p.box(f.w * 0.5, 0.06, 0.019, f.w, base - 0.06, 0.125, tint);
  p.box(f.w * 0.5, base - 0.1, 0.146, f.w, 0.296, 0.532, trim);
  for (const a of [0.204, f.w - 0.204]) p.box(a, base, 0.123, 0.37, Math.max(0.1, f.h - base), 0.308, trim);
}

// Climb to the existing door. The last tread reaches the local site
// grade, even when the two ends of the building have different levels.
export function stoop(f, p, x, landing, width, depth, run, rails = true, tint = stone) {
  const low = (f.rise?.(x, depth + run) ?? 0) + 0.352;
  const delta = Math.max(0.11, landing - low),
    n = Math.max(1, Math.round(delta / 0.579));
  const tread = run / n;
  const foot = Math.min(0, low - 0.21);
  if (landing <= foot) return;
  p.box(x, foot, depth * 0.5, width, landing - foot, depth, tint);
  p.box(x, landing - 0.214, depth * 0.5, width + 0.29, 0.23, depth + 0.223, bone);
  for (let j = 0; j < n; j++) {
    const rise = landing - (delta * (j + 1)) / (n + 1);
    const z = depth + (j + 0.5) * tread;
    p.box(x, foot - 0.014, z, width, Math.max(0.03, rise - foot), tread + 0.021, tint);
    p.box(x, rise - 0.139, z + 0.042, width + 0.143, 0.157, tread + 0.091, bone);
  }
  if (!rails) return;
  const a = depth - 0.066,
    b = depth + run - 0.24;
  for (const s of [-1, 1]) {
    const u = x + s * (width / 2 - 0.166);
    const side = pivot(p, u, 0, -Math.PI / 2);
    rail(side, a, landing + 2.96, b, low + 3.06, 0, 0.12, 0.131, iron);
    p.box(u, landing + 2.904, (a + 0.19) * 0.5, 0.136, 0.129, a - 0.18, iron);
    const count = f.fine ? 2 * n : n;
    for (let j = 0; j <= count; j++) {
      const v = j / count;
      p.box(u, landing - delta * v - 0.29, a + (b - a) * v, j % count ? 0.071 : 0.135, 3.27, 0.094, iron);
    }
    p.box(u, landing, 0.28, 0.131, 2.97, 0.127, iron);
  }
}

export function panelDoor(f, p, x, y, w, h, color, trim = chalk, room = 0) {
  p.box(x, y, 0.085, w + 0.44, h, 0.249, coal);
  p.box(x, y + 0.07, 0.236, w, h - 0.132, 0.197, color);
  p.glass(x, y + 0.458 * h, 0.352, w * 0.733, h * 0.463, room);
  for (const s of [-1, 1]) {
    const a = x + s * (w / 2 + 0.19);
    p.box(a, y, 0.221, 0.337, h, 0.427, trim);
    if (!f.fine) continue;
    p.box(x + s * w * 0.206, y + 0.42, 0.353, w * 0.325, h * 0.295, 0.105, iron);
    p.box(x + s * w * 0.206, y + 0.541, 0.414, w * 0.275, h * 0.263, 0.046, color);
    p.box(x + s * w * 0.367, y + 0.453 * h, 0.429, 0.093, h * 0.482, 0.184, trim);
  }
  p.box(x + 0.33 * w, y + 3.09, 0.547, 0.178, 0.264, 0.174, 0xb28d57);
  p.box(x, y + h, 0.286, w + 0.88, 0.465, 0.664, trim);
  if (f.fine) {
    p.box(x, y + h + 0.428, 0.345, w + 1.26, 0.168, 0.931, trim);
    p.box(x, y + h * 0.462, 0.404, w * 0.774, 0.124, 0.217, trim);
    p.box(x, y + h * 0.684, 0.371, w * 0.732, 0.091, 0.13, color);
    p.box(x, y + h * 0.458, 0.389, 0.098, h * 0.456, 0.124, color);
  }
}

export function portico(f, p, x, options = {}) {
  const {
    height = 3.21,
    width = 8.5,
    depth = 4.18,
    run = 4.85,
    walk,
    trim = chalk,
    door = 0x6b3731,
    panel = 3.53,
    cap = 0x655c55,
    round = false,
    top = 9.6,
    peak = 0,
    columns = true,
    railing = true,
    stairs = stone,
  } = options;
  if (walk) {
    const w = width * 0.365;
    p.apron(
      [
        [x - w, 0.021],
        [x + w, 0.021],
        [x + w, walk],
        [x - w, walk],
      ],
      0xdac7b7,
    );
  }
  stoop(f, p, x, height, width, depth, run, railing, stairs);
  panelDoor(f, p, x, height, panel, 7.56, door, trim);
  const y = height + top;
  if (!columns) return;
  for (const s of [-1, 1]) {
    const a = x + s * (width * 0.5 - 0.54);
    if (round) p.column(a, height, depth - 0.473, 0.621, top, trim);
    else p.box(a, height, depth - 0.473, 0.558, top, 0.566, trim);
    p.box(a, height, depth - 0.473, 0.842, 0.81, 0.83, bone);
    p.box(a, y - 0.93, depth - 0.473, 0.779, 0.855, 0.763, bone);
    p.box(a, y - 0.339, depth - 0.473, 1.04, 0.352, 0.963, trim);
    if (f.fine) {
      p.box(a, y - 0.971, depth - 0.473, 0.912, 0.164, 0.912, trim);
      p.box(a, height + 0.78, depth - 0.473, 0.888, 0.16, 0.911, trim);
    }
  }
  p.box(x, y, depth * 0.5, width + 0.47, 0.79, depth + 0.45, trim);
  p.box(x, y + 0.721, depth * 0.5, width + 0.91, 0.28, depth + 0.92, cap);
  if (peak) {
    const e = width / 2 + 0.412;
    for (const z of [0.29, depth + 0.27])
      p.form(
        [
          [x - e, y + 0.86],
          [x, y + 0.86 + peak],
          [x + e, y + 0.86],
        ],
        z,
        trim,
      );
    for (const s of [-1, 1])
      rail(p, x, y + 0.99 + peak, x + s * e, y + 0.99, depth * 0.5, 0.226, depth + 0.925, cap);
  }
}

export function archedPair(f, p, x, y, trim = chalk) {
  for (const u of [x - 1.27, x + 1.27]) {
    arched(p, u, y + 4.79, 0.124, 1.024, 1.48, y, coal);
    archTrim(p, u, y + 4.79, 0.263, 1.024, 1.48, 0.257, trim);
    p.glass(u, y, 0.165, 2.02, 4.79, 0);
    for (const a of [u - 1.12, u + 1.12]) p.box(a, y, 0.141, 0.241, 4.92, 0.272, trim);
    p.box(u, y + 2.39, 0.23, 2.08, 0.132, 0.137, trim);
  }
  p.box(x, y - 0.44, 0.223, 5.84, 0.417, 0.891, trim);
}
