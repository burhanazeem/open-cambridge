// Smaller neighborhood shops. Dimensions in feet. Use the actual jambs
// of the source wall for the returns. All tenant marks are typeset text.
import { display } from "./district-shop.mjs";
import { pivot, planter } from "./neighborhood-joinery.mjs";
import { rail } from "./district-stonework.mjs";

const iron = 0x272a2b,
  granite = 0xb8aea0,
  pearl = 0xebe1c8,
  gold = 0xd3ab68;

export function cloth(f, p, x, y, w, paint, edge, striped = false, depth = 2.91) {
  if (w < 3 || y < 7.52) return;
  const n = Math.max(3, Math.ceil(w / 0.76) | 1);
  const a = x - w / 2,
    step = w / n;
  // A stitched scalloped valance. Only near eaves need the folds.
  const near = f.fine && f.dist < 128;
  const d = Math.min(w * 0.32, depth),
    high = Math.min(2.21, d * 0.65),
    front = 0.75 + d;
  for (let k = 0; k < (near || striped ? n : 1); k++) {
    const u = a + step * k,
      v = near || striped ? u + step : a + w;
    const tone = striped && k % 2 ? edge : paint;
    p.form(
      [
        [u, y, d],
        [v, y, d],
        [v, y + high, 0],
        [u, y + high, 0],
      ],
      0.75,
      tone,
    );
    if (near) {
      const scallop = [
        [u, y],
        [v, y],
        [v, y - 0.38],
      ];
      for (let i = 1; i <= 6; i++)
        scallop.push([v - ((v - u) * i) / 6, y - 0.38 - 0.16 * Math.sin((Math.PI * i) / 6)]);
      p.form(scallop, front, tone);
      p.form(
        [
          [u, y, d],
          [u + 0.032, y + 0.031, d],
          [u + 0.032, y + high + 0.031, 0],
          [u, y + high, 0],
        ],
        0.752,
        tone,
      );
    } else p.box((u + v) / 2, y - 0.43, front, v - u, 0.45, 0.064, tone);
  }
  p.box(x, y - 0.016, front - 0.03, w, 0.099, 0.125, striped ? iron : edge);
  for (const u of [a + 0.04, a + w - 0.04]) {
    p.form(
      [
        [u, y, d],
        [u, y, 0],
        [u, y + high, 0],
      ],
      0.75,
      paint,
      "side",
    );
    if (f.fine) {
      p.box(u, y - 0.1, 0.67 + d / 2, 0.092, 0.09, d + 0.31, iron);
      const s = pivot(p, u, 0.62, -Math.PI / 2);
      rail(s, 0.04, y - 1.91, d, y, 0, 0.077, 0.089, iron);
    }
  }
}

export function blade(f, p, x, y, label, color, ink = pearl, w = 3.5, h = 1.79) {
  if (f.dist > 240) return;
  const z = w / 2 + 1.22;
  p.box(x, y - 0.2, 0.37, 0.31, h + 1.28, 0.71, iron);
  p.box(x, y + h + 0.52, z - 0.32, 0.149, 0.15, w + 1.64, iron);
  p.box(x, y, z, 0.236, h + 0.1, w + 0.11, color);
  for (const side of [-1, 1]) {
    p.box(x, y + h, z + side * 0.34 * w, 0.083, 0.572, 0.083, iron);
    p.sign(x + side * 0.131, y + 0.06, z, w - 0.08, h - 0.09, label, color, ink, (side * Math.PI) / 2);
    if (f.fine) p.box(x, y + h + 0.395, z + side * 0.45 * w, 0.24, 0.39, 0.1, gold);
  }
}

function lamps(f, p, x, y, w) {
  if (!f.fine || w < 6) return;
  const n = Math.min(5, Math.max(1, Math.floor(w / 9.5)));
  for (let k = 0; k < n; k++) {
    const a = x + ((k + 0.5 - n * 0.5) * w) / n;
    const stem = pivot(p, a, 0.64, -Math.PI / 2);
    rail(stem, 0, y, 1.16, y + 0.42, 0, 0.074, 0.082, iron);
    rail(stem, 1.16, y + 0.42, 1.42, y + 0.13, 0, 0.069, 0.082, iron);
    p.column(a, y + 0.02, 2.06, 0.33, 0.15, iron);
    p.column(a, y - 0.044, 2.06, 0.65, 0.097, iron);
    p.column(a, y - 0.092, 2.06, 0.47, 0.052, 0xffe1a6);
  }
}

export function doorway(f, p, x, w, h, trim, ink = pearl, room = 3, seed = 0.62) {
  const leaves = w > 5.6 ? 2 : 1,
    pitch = w / leaves;
  p.box(x, 0.16, 0.097, w + 0.14, h - 0.1, 0.23, iron);
  for (let j = 0; j < leaves; j++) {
    const a = x + (j + 0.5 - leaves * 0.5) * pitch;
    p.box(a, 0.28, 0.218, pitch - 0.14, h - 0.32, 0.168, trim);
    p.glass(a, 1.63, 0.32, pitch - 0.64, h - 1.99, room, seed);
    if (f.fine) {
      const handle = a + (j ? -0.5 : 0.5) * (pitch - 0.66);
      p.box(a, 0.51, 0.316, pitch - 0.48, 0.83, 0.104, iron);
      p.box(a, 0.59, 0.377, pitch - 0.66, 0.66, 0.09, trim);
      p.box(a, 0.243, 0.32, pitch - 0.24, 0.22, 0.092, ink);
      p.box(handle, 2.71, 0.524, 0.094, 1.32, 0.11, ink);
      for (const y of [2.84, 3.89]) p.box(handle, y, 0.409, 0.11, 0.126, 0.28, ink);
    }
  }
  p.box(x, 0.042, 0.549, w + 0.28, 0.199, 1.39, granite);
  for (const s of [-1, 1]) p.box(x + s * (w / 2 + 0.135), 0.14, 0.43, 0.27, h - 0.1, 0.76, trim);
}

function showcase(f, p, x, y, w, h, paint, light, room, seed, tile) {
  if (w < 1.03 || h < 2) return;
  const count = Math.max(1, Math.round(w / 6)),
    pitch = w / count;
  p.box(x, 0.124, 0.253, w, y - 0.25, 0.54, paint);
  for (let i = 0; i < count; i++) {
    const cx = x + (i + 0.5 - count / 2) * pitch;
    p.glass(cx, y, 0.354, pitch - 0.148, h, room, seed);
    if (i) p.box(cx - pitch / 2, y - 0.25, 0.423, 0.158, h + 0.35, 0.21, paint);
    if (!f.fine) continue;
    p.box(cx, 0.37, 0.536, pitch - 0.46, Math.max(0.17, y - 0.84), 0.104, iron);
    if (y > 1.25) p.box(cx, 0.471, 0.585, pitch - 0.66, y - 1.04, 0.082, paint);
    if (tile && y > 1.44) {
      const n = Math.floor((pitch - 0.81) / 0.53);
      for (let j = 0; j < n; j++) {
        const a = cx + (j + 0.5 - n * 0.5) * 0.531;
        p.box(a, 0.491 + (y - 1.36) / 2, 0.649, 0.294, 0.294, 0.054, j % 2 === 0 ? tile : light, Math.PI / 4);
      }
    }
  }
  p.box(x, y - 0.21, 0.497, w, 0.238, 0.576, light);
  p.box(x, y + h - 0.02, 0.396, w, 0.18, 0.381, paint);
  if (f.fine) {
    for (const side of [-1, 1]) p.box(x + side * w * 0.5, y, 0.51, 0.149, h, 0.21, paint);
    p.box(x, 0.14, 0.276, w, 0.219, 0.76, iron);
  }
}

// A display bay consists of one or two lights, an optional set-back door
// and a toplight. Clamp all dimensions before emitting anything.
export function shop(f, p, name, paint, options = {}) {
  const {
    x = f.w * 0.5,
    w = f.w - 0.28,
    h = Math.min(12.21, f.h - 0.28),
    ink = pearl,
    sill = 1.83,
    awning,
    stripes,
    tile,
    box,
    bar,
    entry = 0.5,
    mark,
    trim = paint,
    transom = true,
    seed,
    style,
    accent = ink,
    band = paint,
    full = false,
    light = true,
  } = options;
  if (w < 4.1 || h < 7.97 || f.base) return false;
  const { kind, seed: code } = display(name, f.row, 0);
  const room = style ?? kind,
    r = seed ?? code;
  const left = x - w * 0.5,
    right = x + w * 0.5;
  const labelH = Math.min(2.53, h * 0.181);
  const fascia = h - labelH - 0.26;
  const head = transom ? Math.min(fascia - 0.19, 8.19) : fascia - 0.19;
  const doorW = entry === false || w < 7.3 ? 0 : Math.min(full ? 6.72 : 3.92, w * 0.405);
  const a = doorW
    ? Math.max(left + 1 + doorW / 2, Math.min(right - 1 - doorW / 2, left + entry * w))
    : right - 0.475;
  const jamb = 0.485;
  p.box(x, 0.13, 0.053, w, h - 0.195, 0.135, paint);
  for (const side of [-1, 1]) {
    const X = x + side * (w * 0.5 - jamb * 0.5);
    p.box(X, 0.05, 0.319, jamb, h - 0.1, 0.75, trim);
    if (f.fine) {
      p.box(X, 0.06, 0.29, jamb + 0.22, 0.83, 0.99, iron);
      p.box(X, fascia - 0.176, 0.388, jamb + 0.2, 0.409, 0.955, accent);
      p.box(X, 1.19, 0.699, 0.14, fascia - 1.54, 0.051, accent);
    }
  }
  const slots = doorW
    ? [
        [left + jamb, a - doorW / 2 - 0.275],
        [a + doorW / 2 + 0.275, right - jamb],
      ]
    : [[left + jamb, right - jamb]];
  for (const [s, t] of slots)
    showcase(f, p, (s + t) / 2, sill, t - s, head - sill, paint, accent, room, r, tile);
  if (doorW) doorway(f, p, a, doorW, head, paint, accent, room, r);
  if (fascia - head > 0.78) {
    const span = w - 2 * jamb,
      lights = Math.max(1, Math.round(span / (f.fine ? 2 : 4))),
      dx = span / lights;
    for (let i = 0; i < lights; i++)
      p.glass(left + jamb + dx * (i + 0.5), head + 0.16, 0.265, dx - 0.114, fascia - head - 0.31, 4, r);
    p.box(x, head - 0.05, 0.353, span, 0.23, 0.441, trim);
  }
  p.box(x, fascia, 0.379, w - 0.18, labelH, 0.58, band);
  if (name) {
    const ht = Math.min(2.51, labelH * 0.881);
    p.sign(
      x,
      fascia + (labelH - ht) / 2,
      0.706,
      Math.min(w - 1.14, ht * Math.max(4, name.length * 0.823)),
      ht,
      name,
      null,
      ink,
    );
  }
  p.box(x, h - 0.29, 0.466, w, 0.296, 1.06, bar ?? trim);
  if (f.fine) {
    p.box(x, h - 0.42, 0.543, w - 0.21, 0.121, 0.583, accent);
    p.box(x, fascia, 0.491, w - 0.14, 0.093, 0.52, accent);
    p.box(x, h - 0.12, 0.55, w, 0.114, 1.192, iron);
    if (box && f.dist < 102)
      for (const [s, t] of slots) {
        if (t - s < 6) continue;
        for (const c of [s + 1.04, t - 1.04])
          planter(p, c, (f.rise?.(c, 1.35) ?? 0) + 0.174, 1.351, 1.14, box);
      }
  }
  if (awning && fascia > 9.35) cloth(f, p, x, fascia - 1.62, w - 0.62, awning, ink, stripes, 2.5);
  if (light && name) lamps(f, p, x, h - 0.11, w);
  if (mark && w > 7.9) blade(f, p, left + 0.26, h - 2.48, mark, paint, ink);
  return true;
}
