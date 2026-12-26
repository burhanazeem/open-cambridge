// The same joinery occurs on many sides of the Yard. Draw in survey feet
// on the local, backed wall plane. x is centred and y starts at the sill.
import { archTrim, arched, disk, rail, stroke } from "./district-stonework.mjs";
export { rail };
export const white = 0xe8e1d0;
export const limestone = 0xcdbda7;
export const granite = 0xa69c8d;
export const iron = 0x303538;
export const bronze = 0x544639;
export const shade = 0x363b3c;
export const slate = 0x53565a;
export const green = 0x203f3a;
export const pair = [-1, 1];

export function centres(n, x, pitch) {
  return Array.from({ length: n }, (_, i) => x + (i - (n - 1) / 2) * pitch);
}

// Cornices and string courses are continuous across sections of the same
// elevation. A projecting light arris over a smaller dark one reads at range.
export function ledge({ box }, x, y, w, t, tone, depth = 0.61) {
  box(x, y, 0.13, w, t * 0.45, depth * 0.64, 0x736455);
  box(x, y + t * 0.37, 0.15, w, t * 0.63, depth, tone);
}

// Arc traced from right to left. 'lancet' is the intersection of two arcs.
// Short horizontal chords close the opening up to the curved trim without
// putting a square of reflective glazing behind the spandrels.
export function arch(p, x, y, r, rise, t, tone, fill = shade, lancet = false, n = 6, z = 0.26) {
  if (p.form) {
    if (fill != null) arched(p, x, y, z - 0.092, r, rise, y, fill, lancet);
    archTrim(p, x, y, z + 0.026, r - t * 0.5, rise - t * 0.5, t, tone, lancet);
    return;
  }
  // Tower returns turn through a right angle and have no XY projected area.
  const widthAt = (v) => r * (lancet ? Math.sqrt(4 - 3 * v * v) - 1 : Math.sqrt(1 - v * v));
  for (let i = 0; i < n; i++) {
    const a = Math.sin((i * Math.PI) / (2 * n)),
      b = Math.sin(((i + 1) * Math.PI) / (2 * n));
    const u = widthAt(a),
      v = widthAt(b);
    if (fill != null)
      p.box(x, y + a * rise, z - 0.118, 2 * widthAt((a + b) / 2), rise * (b - a), 0.075, fill);
    for (const side of pair)
      rail(p, x + u * side, y + a * rise, x + v * side, y + b * rise, z, t, 0.17, tone);
  }
}

export function medallion(p, x, y, r, rim, body, n = 7, z = 0.25) {
  disk(p, x, y, z - 0.01, r * 1.046, rim, 4 * n);
  disk(p, x, y, z + 0.02, r * 0.947, body, 4 * n);
}

// White lights and a darker deep recess are separate. Give secondary
// windows just the outer painted casing as they fall out of close range.
export function sash(p, f, x, y, w, h, trim = white, style = 0) {
  const t = Math.min(0.22, w * 0.055);
  const exterior = f.fine && (!f.mobile || f.dist < 70);
  if (exterior) p.box(x, y - t - 0.12, 0.048, w + 2 * t + 0.26, h + 2 * t + 0.26, 0.064, 0x423b35);
  if (f.fine) {
    p.box(x, y - t, 0.103, w + 2 * t, h + 2 * t, 0.102, trim);
    if (f.dist < 72 && !f.mobile)
      for (const k of pair) p.box(x + k * (w + t) * 0.5, y - t, 0.177, t, h + t * 2, 0.111, trim);
  } else if (f.dist < 365) {
    const a = x - w / 2 - t,
      b = x + w / 2 + t;
    p.form(
      [
        [a, y - t],
        [b, y - t],
        [b, y + h + t],
        [a, y + h + t],
      ],
      0.104,
      trim,
    );
  }
  p.glass(x, y, 0.169, w, h, style);
  if (!f.fine) return;
  p.box(x, y + h * 0.49, 0.193, w, 0.135, 0.052, trim);
  if (exterior) {
    p.box(x, y - t - 0.16, 0.168, w + 2 * t + 0.42, 0.203, 0.454, limestone);
    const extra = f.dist < (f.mobile ? 46 : 115);
    for (const a of centres(extra ? 2 : 1, x, w / 3))
      stroke(p, a, y, a, y + h, 0.208, extra ? 0.069 : 0.092, trim);
    if (extra && !f.mobile && h >= 4.3) {
      const rows = h >= 6.25 ? 6 : 4;
      for (let j = 1; j < rows; j++)
        if (j !== rows / 2)
          stroke(p, x - w / 2, y + (h * j) / rows, x + w / 2, y + (h * j) / rows, 0.207, 0.063, trim);
    }
  }
}

export function archedLight(p, f, x, y, w, h, trim = white, kind = 1) {
  const r = w / 2,
    yTop = y + h - r,
    t = 0.25;
  const fine = f.fine;
  p.glass(x, y, 0.154, w, yTop - y, kind);
  ledge(p, x, y - 0.42, w + 0.83, 0.39, limestone);
  arch(p, x, yTop, r, r, t, trim, shade, false, fine ? 5 : 3);
  for (const k of pair) p.box(x + k * r, y, 0.24, t, yTop - y, 0.24, trim);
  p.box(x, yTop - 0.06, 0.24, w, 0.144, 0.15, trim);
  if (!fine) return;
  for (const a of centres(2, x, w / 3)) p.box(a, y, 0.206, 0.102, yTop - y, 0.105, trim);
  const steps = Math.round((yTop - y) / 1.9);
  for (let i = 1; i < steps; i++) p.box(x, y + (i * (yTop - y)) / steps, 0.206, w, 0.09, 0.085, trim);
  for (let j = 1; j < 6; j++) {
    const a = (j * Math.PI) / 6;
    rail(p, x, yTop, x + r * Math.cos(a), yTop + r * Math.sin(a), 0.235, 0.111, 0.09, trim);
  }
}

// A shadowed stile-and-rail doorway. Door and painted panels are decorative,
// with no corresponding edits to entry metadata or pedestrian routing.
export function doorway(p, f, x, y, w, h, color = green, trim = white, leaves = 1) {
  const { box } = p;
  box(x, y, 0.145, w + 0.69, h + 0.34, 0.24, trim);
  box(x, y, 0.274, w, h, 0.085, color);
  if (f.fine) {
    for (const d of centres(leaves, x, w / leaves)) {
      for (const t of pair) {
        const a = d + ((t * w) / leaves) * 0.226;
        for (const [low, rise] of [
          [0.096, 0.29],
          [0.477, 0.445],
        ]) {
          box(a, y + h * low, 0.329, (w / leaves) * 0.35, h * rise, 0.047, 0x252827);
          box(a, y + h * low + 0.07, 0.365, (w / leaves) * 0.31, h * rise - 0.17, 0.05, color);
        }
      }
      box(
        d + (leaves > 1 ? Math.sign(x - d) : 1) * ((w / leaves) * 0.5 - 0.29),
        y + h * 0.425,
        0.397,
        0.112,
        0.74,
        0.155,
        0xd1aa64,
      );
    }
    if (leaves === 2) box(x, y, 0.387, 0.07, h, 0.043, iron);
  }
}

export function steps(p, f, x, y, w, run = 1) {
  if (y < 0.2) return;
  const n = f.fine ? Math.max(1, Math.round(y / 0.59)) : 3;
  const rise = y / n;
  // Stairs stay level with their building. Sink the first riser below
  // the lowest measured landing so soil meets it on sloping streets.
  const drop = f.row === 7027 || f.row === 7170 || f.row === 16997 ? 2.27 : 1.13;
  for (let i = 0; i < n; i++) {
    const d = (n - i) * run,
      foot = i === 0 ? drop : 0;
    p.box(x, i * rise - foot, d / 2, w, rise + foot, d, i % 2 ? 0xa89e91 : 0xb4aa9e);
    if (f.fine) p.box(x, (i + 1) * rise - 0.105, d, w, 0.096, 0.18, limestone);
  }
}

export function porticoColumn(p, f, x, y, z, d, h, c = white) {
  const e = d * 0.165;
  p.box(x, y, z, d * 1.26, e, d * 1.26, c);
  p.column(x, y + e, z, d, h - e * 2, c);
  p.box(x, y + h - e, z, d * 1.32, e, d * 1.32, c);
  if (f.fine) {
    p.column(x, y + h - e * 2.1, z, d * 1.19, e * 1.1, c);
    p.column(x, y + h - e * 3, z, d * 1.07, e * 0.4, limestone);
    p.column(x, y + e, z, d * 1.17, e * 0.68, c);
  }
}

// Two raking mouldings, a soffit and an inset triangular field. The field
// hides the straight edge of the original wall under the sloping returns.
export function pediment(p, f, x, y, w, rise, z, trim, field) {
  const size = w < 16 ? 0.29 : 0.67;
  if (field != null)
    p.form(
      [
        [x - w / 2, y],
        [x + w / 2, y],
        [x, y + rise],
      ],
      z + 0.069,
      field,
    );
  for (const k of pair) {
    rail(p, x + (k * w) / 2, y, x, y + rise, z + 0.06, size * 1.7, 0.56, trim);
    if (f.fine)
      rail(
        p,
        x + (k * w) / 2,
        y - size * 0.84,
        x,
        y + rise - size * 0.84,
        z + 0.04,
        size * 0.5,
        0.42,
        granite,
      );
  }
  p.box(x, y - size * 0.6, z * 0.5, w + size, size * 1.2, z + 0.55, trim);
}
