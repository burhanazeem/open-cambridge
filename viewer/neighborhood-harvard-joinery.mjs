import {
  centres,
  iron,
  granite,
  limestone,
  white,
  pair,
  green,
  bronze,
  rail,
  ledge,
  doorway,
  porticoColumn,
  pediment,
} from "./district-harvard-stone.mjs";
import { arc, archTrim, arched, roundHead, disk, stroke } from "./district-stonework.mjs";
export {
  centres,
  iron,
  granite,
  limestone,
  white,
  pair,
  green,
  bronze,
  rail,
  ledge,
  doorway,
  porticoColumn,
  pediment,
  arc,
  archTrim,
  arched,
  roundHead,
  disk,
  stroke,
};
export const black = 0x242d32,
  warm = 0xe4d2ac,
  recess = 0x40332e,
  slate = 0x53575d,
  brass = 0xd0a360;
export const at = (f, angle, tolerance = 3) => Math.abs(((f.bearing - angle + 540) % 360) - 180) < tolerance;
export const close = (f) => f.fine && f.dist < (f.mobile ? 66 : 122);
export const clamp = (x, lo, hi) => Math.max(lo, Math.min(x, hi));
export const layout = (width, pitch) => Math.max(1, Math.round(width / pitch));
export const grade = (f, x = f.w / 2, z = 1) => clamp(f.rise?.(x, z) ?? 0, -2, 4.5);

// Coordinates are in the supporting frame, even at the ends of a bay
// projecting at an angle. Positive turn carries its right edge into the wall.
export function offset(p, x, y, z, turn = 0) {
  const a = Math.cos(turn),
    b = Math.sin(turn);
  const pos = (u, v, d) => [x + u * a + b * d, y + v, z - u * b + a * d];
  return {
    box(u, v, d, w, h, t, c, r = 0, s = 0) {
      p.box(...pos(u, v, d), w, h, t, c, r, turn + s);
    },
    glass(u, v, d, w, h, k = 1, seed = null, s = 0) {
      p.glass(...pos(u, v, d), w, h, k, seed, turn + s);
    },
    sign(u, v, d, w, h, title, bg, fg, s = 0) {
      p.sign(...pos(u, v, d), w, h, title, bg, fg, turn + s);
    },
    column(u, v, d, w, h, c) {
      p.column(...pos(u, v, d), w, h, c);
    },
    form(path, d, c, plane = "wall") {
      const proj =
        plane === "plan" || Math.abs(a) >= Math.abs(b) ? plane : plane === "side" ? "wall" : "side";
      p.form(
        path.map(([u, v, q = 0]) => pos(u, v, d + q)),
        0,
        c,
        proj,
      );
    },
  };
}

// A painted panel needs two triangles. Reserve solid geometry for the
// projecting stone, wooden shutters, sill and deepest parts of the reveal.
export function panel(p, x, y, z, w, h, c) {
  p.form(
    [
      [x - w / 2, y],
      [x + w / 2, y],
      [x + w / 2, y + h],
      [x - w / 2, y + h],
    ],
    z,
    c,
  );
}

export function shutters(f, p, x, y, w, h, c = green) {
  for (const d of pair) {
    const l = w * 0.438,
      a = x + d * (w * 0.5 + l * 0.5 + 0.29);
    if (!f.fine) {
      if (f.dist < 285) panel(p, a, y, 0.114, l, h, c);
      continue;
    }
    p.box(a, y, 0.163, l, h, 0.247, c);
    if (!close(f)) continue;
    const fill = c === green ? 0x102723 : 0x222328;
    for (const r of [0.045, 0.54]) panel(p, a, y + h * r, 0.3, l * 0.767, h * 0.41, fill);
    if (!f.mobile && f.dist < 73)
      for (let k = 1; k < 18; k++) if (k !== 9) panel(p, a, y + (h * k) / 18, 0.326, l * 0.744, h * 0.024, c);
    for (const k of [0.15, 0.83]) p.box(a + d * l * 0.39, y + h * k, 0.337, 0.31, 0.079, 0.09, iron);
  }
}

// w and h measure the glazed opening. The backing, sash and frame are
// at different depths, so neighboring colored fields never share a plane.
export function light(f, p, x, y, w, h, trim = white, nx = 2, ny = 2, kind = 0, seed = null) {
  if (w < 0.45 || h < 0.6) return;
  const foot = Math.min(0.205, w * 0.073);
  if (f.fine) panel(p, x, y - foot - 0.107, 0.059, w + 2 * foot + 0.27, h + 2 * foot + 0.235, recess);
  if (f.dist < (f.mobile ? 255 : 392)) panel(p, x, y - foot, 0.125, w + 2 * foot, h + 2 * foot, trim);
  p.glass(x, y, 0.155, w, h, kind, seed);
  if (!f.fine) return;
  const near = close(f);
  if (near) {
    for (const d of pair) p.box(x + d * (w + foot) * 0.5, y - foot, 0.166, foot, h + foot * 2, 0.186, trim);
    p.box(x, y + h, 0.177, w + 0.157, foot, 0.202, trim);
  }
  p.box(x, y - foot - 0.152, 0.18, w + foot * 3.53, 0.196, 0.59, trim);
  if (!nx || !ny) return;
  const hv = near ? ny : Math.min(ny, 2),
    cols = near ? nx : w > 4.7 ? Math.min(nx, 2) : 1;
  for (let i = 1; i < hv; i++)
    panel(p, x, y + (i * h) / hv - 0.046, 0.187, w, i * 2 === hv ? 0.142 : 0.073, trim);
  for (let i = 1; i < cols; i++)
    panel(p, x - w * 0.5 + (i * w) / cols, y, 0.197, w / cols < 1.4 ? 0.074 : 0.101, h, trim);
}

export function lintel(f, p, x, y, w, c = limestone, depth = 0.58, keystone = true) {
  p.form(
    [
      [x - w / 2, y],
      [x + w / 2, y],
      [x + w / 2 + 0.31, y + depth],
      [x - w / 2 - 0.31, y + depth],
    ],
    0.148,
    c,
  );
  if (!f.fine) return;
  if (keystone) {
    p.form(
      [
        [x - 0.34, y - 0.124],
        [x + 0.34, y - 0.124],
        [x + 0.47, y + depth + 0.151],
        [x - 0.47, y + depth + 0.151],
      ],
      0.223,
      c,
    );
  }
  p.box(x, y + depth - 0.084, 0.156, w + 0.76, 0.096, 0.353, c);
}

export function cornice(f, p, y, trim = white, band = bronze, t = 1, depth = 1.16) {
  const { w } = f,
    x = w * 0.5;
  p.box(x, y - 1.39 * t, 0.15, w, 1.26 * t, 0.441, trim);
  p.box(x, y - 1.57 * t, 0.21, w, 0.231 * t, 0.741, band);
  p.box(x, y - 0.399 * t, 0.24, w, 0.198 * t, depth * 0.76, band);
  p.box(x, y - 0.235 * t, 0.318, w + 0.142, 0.252 * t, depth, trim);
  if (!close(f) || w < 4.8) return;
  const n = layout(w, 1.725 * t);
  for (const a of centres(n, x, w / n))
    p.box(a, y - 0.858 * t, 0.499, 0.305 * t, 0.446 * t, depth * 0.34, trim);
}

export function lamp(f, p, x, y, z = 0.46, w = 0.65) {
  if (!f.fine) return;
  p.box(x, y + 0.23, 0.215, w * 0.53, 0.89, 0.39, black);
  p.box(x, y + 0.08, z, w, 1.07, w, 0xf1d6a0);
  for (const d of pair) p.box(x, y + (d > 0 ? 1.055 : 0), z, w + 0.203, 0.151, w + 0.203, black);
  if (close(f)) {
    for (const d of pair) p.box(x + d * (w * 0.5), y, z + w * 0.48, 0.069, 1.17, 0.069, black);
    p.column(x, y + 1.18, z, w * 0.32, 0.19, black);
  }
}

// Grade can differ from the model base. Short doorstep profiles meet the
// measured threshold, while the bottom course extends into the street slope.
export function stair(f, p, x, y, w, depth = Math.min(5.2, y * 1.48 + 0.72), rails = false, c = granite) {
  const floor = grade(f, x, depth);
  const lift = y - floor;
  if (lift <= 0.07) return;
  const n = clamp(Math.ceil(lift / 0.64), 1, f.fine ? 13 : 4);
  for (let i = 0; i < n; i++) {
    const dz = (depth * (i + 1)) / n,
      lo = y - (lift * (i + 1)) / n;
    const foot = i === n - 1 ? 1.38 : 0;
    p.box(x, lo - foot, dz / 2, w, lift / n + foot, dz, c);
    if (f.fine) p.box(x, lo + lift / n - 0.14, dz, w + 0.076, 0.14, 0.217, limestone);
  }
  if (!rails || n < 2) return;
  for (const side of pair) {
    const pen = offset(p, x + side * w * 0.466, 0, 0, Math.PI / 2);
    rail(pen, -depth, floor + 3.29, 0, y + 3.29, 0, 0.107, 0.114, black);
    const count = layout(depth, f.fine ? 0.57 : 2.9);
    for (let j = 0; j <= count; j++) {
      const u = j / count;
      pen.box(-u * depth, y - lift * u - 0.25, 0, 0.092, 3.56, 0.092, black);
    }
  }
}

// A full pane above a turned front door with curved fanlight bars.
export function fan(p, f, x, y, r, rise, c = white) {
  arched(p, x, y, 0.316, r, rise, y, 0x443d32);
  archTrim(p, x, y, 0.359, r, rise, 0.213, c);
  p.box(x, y - 0.135, 0.29, 2 * r + 0.28, 0.167, 0.336, c);
  if (!f.fine) return;
  for (let i = 1; i < 7; i++) {
    const q = (i * Math.PI) / 7;
    stroke(p, x, y, x + r * Math.cos(q), y + rise * Math.sin(q), 0.376, 0.082, c);
  }
}

import { shopRow } from "./district-shop.mjs";

// The north and south ends of the garage differ by five feet. The city
// building remains level. Seat each door on the terrain at its own sill,
// shortening or lengthening only that shop's fascia. The shallow stone
// kickplate buries the small residual step at the downhill edge.
export function shops(f, p, top, items, start = 0.16, width = f.w - 0.32) {
  const sum = items.reduce((a, [n]) => a + n, 0);
  if (f.base || top < 9.4 || items.some(([n]) => (width * n) / sum < 8.5)) return false;
  for (const [i, item] of items.entries()) {
    const w = (item[0] * width) / sum,
      m = start + w / 2;
    const d = Math.min(w * 0.37, w > 30 ? 6.47 : 3.82);
    const hand = (f.row + i) % 3;
    const x = w > 17 && hand === 1 ? m : start + (hand === 0 ? 0.76 + d / 2 : w - 0.76 - d / 2);
    const y = clamp(f.rise?.(x, 0.7) ?? 0, -6, Math.min(5.1, top - 9.36));
    const low = Math.min(y, f.rise?.(start, 1) ?? 0, f.rise?.(start + w, 1) ?? 0) - 0.46;
    p.box(m, low, 0.178, w, y - low + 0.21, 0.398, granite);
    shopRow({ ...f, row: f.row + i }, offset(p, 0, y, 0), top - y, [item], start, w);
    start += w;
  }
  return true;
}
