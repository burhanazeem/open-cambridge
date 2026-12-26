// Reusable fitted shop bays. No panel uses a shop's logo or source photo.
// The painter uses feet from a wall's left jamb, even on a corner return.
import { displaySeed } from "./avenue-glass.mjs";

const brass = 0xd0af79,
  cream = 0xf3e1bc,
  charcoal = 0x282d2d,
  sill = 0xb5aba1;

function canopy(p, x, y, w, fabric, trim, fine, stripes) {
  const depth = Math.min(2.75, w * 0.21),
    n = stripes ? Math.ceil(w / 0.84) | 1 : 1;
  const begin = x - w / 2,
    step = w / n;
  for (let i = 0; i < n; i++) {
    const l = begin + i * step,
      r = l + step,
      cloth = i % 2 ? trim : fabric;
    p.form(
      [
        [l, y, depth],
        [r, y, depth],
        [r, y + 1.58, 0],
        [l, y + 1.58, 0],
      ],
      0.57,
      cloth,
    );
    p.box((l + r) / 2, y - 0.58, 0.56 + depth, step + 0.005, 0.6, 0.095, cloth);
  }
  p.box(x, y - 0.61, 0.59 + depth, w, 0.067, 0.107, trim);
  if (fine)
    for (const s of [-1, 1]) {
      const X = x + (w / 2 - 0.087) * s;
      p.box(X, y - 0.12, 0.51 + depth / 2, 0.078, 0.095, depth + 0.12, charcoal);
      p.box(X, y - 0.8, 0.48, 0.16, 2.48, 0.21, charcoal);
    }
}

export function display(label, row, index) {
  const variation = ((row + index) * 0.7249) % 1;
  if (/PRESS|GALLERY/i.test(label)) return { kind: 8, seed: 0.57 };
  if (/TRADER JOE|KAPPY|CVS|MARKET|NATURALS|SPICE|FARM|APOTHECARY/i.test(label))
    return { kind: 2, seed: 0.08 + 0.14 * variation };
  let id;
  if (/HARDWARE|TAGS|HOME/i.test(label)) id = 0;
  else if (/GATHER|THIEVES/i.test(label)) id = 1;
  else if (/COFFEE|CAFF|CAFÉ|CAFE|ICE CREAM|CHRISTINA|BOM|DUNKIN|BON ME|BREAD/i.test(label)) id = 2;
  else if (/DRUID|LILYPAD|PAVILION|DHABA|HEARTH|CHIPOTLE|GENKI|PEPPER|LANNER|BAR|TAQUERIA/i.test(label))
    id = 3;
  else if (!label && (row + index) % 2) id = (row + index) % 4;
  return id == null
    ? { seed: displaySeed(label, variation), kind: 2 }
    : { seed: (id + variation) / 4, kind: 6 };
}

function door(p, x, y, z, w, h, wood, fine, seed, kind) {
  p.box(x, y, z, w, h, 0.32, wood);
  const paired = w > 5.2;
  const width = w / (paired ? 2 : 1);
  for (const d of paired ? [-1, 1] : [0]) {
    const X = x + (d * width) / 2;
    p.glass(X, y + 1.4, z + 0.175, width - 0.57, h - 1.86, kind + 1, seed);
    if (!fine) continue;
    p.box(X, y + 0.26, z + 0.18, width - 0.61, 0.8, 0.11, charcoal);
    p.box(X, y + 0.35, z + 0.24, width - 0.78, 0.61, 0.11, wood);
    const handle = X + (d || 1) * (0.42 - width * 0.5);
    p.box(handle, y + 2.62, z + 0.38, 0.112, 1.86, 0.115, brass);
    for (const h of [2.68, 4.32]) p.box(handle, y + h, z + 0.31, 0.09, 0.11, 0.26, brass);
    p.box(X, y + h * 0.71, z + 0.235, width - 0.32, 0.15, 0.13, wood);
  }
}

// [fractional width, label, paint, optional fabric, lettering, striped]
export function shopRow(f, p, height, shops, start = 0.16, width = f.w - 0.32) {
  if (height < 9.3 || width < 8.5 || f.base) return false;
  const weights = shops.reduce((t, item) => t + item[0], 0);
  if (shops.some((item) => (width * item[0]) / weights < 8.5)) return false;
  const detailed = f.fine;
  let left = start;
  for (const [i, [weight, label, paint, cloth, ink = cream, striped = false]] of shops.entries()) {
    const w = (width * weight) / weights,
      x = left + w / 2;
    const band = Math.max(1.46, Math.min(2.39, height * 0.174));
    const soffit = height - band - 0.49,
      transom = Math.min(8.5, soffit - 0.63);
    const dw = Math.min(w * 0.37, w > 30 ? 6.47 : 3.82);
    const offset = (f.row + i) % 3;
    const center = w > 17 && offset === 1;
    const doorX = center ? x : left + (offset === 0 ? 0.76 + dw / 2 : w - 0.76 - dw / 2);
    const { seed, kind } = display(label, f.row, i);
    p.box(x, 0.18, 0.114, w, height - 0.19, 0.23, paint);
    p.box(x, height - 0.31, 0.41, w, 0.31, 0.95, charcoal);
    p.box(x, soffit, 0.33, w - 0.43, band + 0.17, 0.4, paint);
    if (label) {
      const h = Math.min(2, band * 0.92);
      p.sign(
        x,
        soffit + (band - h) / 2 + 0.05,
        0.576,
        Math.min(w - 1.24, label.length * h * 0.75),
        h,
        label,
        null,
        ink,
      );
    }
    for (const d of [-1, 1]) {
      const post = x + d * (w / 2 - 0.268);
      p.box(post, 0, 0.39, 0.52, height - 0.19, 0.71, paint);
      if (!detailed) continue;
      p.box(post, 0, 0.39, 0.62, 0.94, 0.86, charcoal);
      p.box(post, soffit - 0.22, 0.39, 0.68, 0.45, 0.92, ink);
      p.box(post, 1.07, 0.744, 0.13, soffit - 1.42, 0.05, charcoal);
    }
    door(p, doorX, 0.24, 0.18, dw, transom - 0.25, paint, detailed, seed, kind);
    p.box(doorX, 0.1, 0.45, dw + 0.28, 0.24, 0.98, sill);
    for (const [a, b] of [
      [left + 0.62, doorX - dw * 0.5 - 0.15],
      [doorX + dw * 0.5 + 0.15, left + w - 0.62],
    ]) {
      if (b - a < 1.4) continue;
      const count = Math.max(1, Math.round((b - a) / 5.6));
      const span = (b - a) / count;
      for (let k = 0; k < count; k++) {
        const X = a + span * (k + 0.5);
        p.glass(X, 1.63, 0.29, span - 0.16, transom - 1.63, kind, seed);
        if (!detailed) continue;
        p.box(X, 0.41, 0.29, span - 0.39, 0.88, 0.14, charcoal);
        p.box(X, 0.53, 0.38, span - 0.69, 0.62, 0.09, paint);
        if (k) p.box(X - span * 0.5, 1.55, 0.36, 0.16, transom - 1.46, 0.21, paint);
      }
      p.box((a + b) / 2, 1.33, 0.29, b - a, 0.31, 0.77, sill);
    }
    if (soffit - transom > 0.65) {
      const n = Math.max(1, Math.floor(w / (detailed ? 2.53 : 5)));
      const sw = (w - 1.27) / n;
      for (let j = 0; j < n; j++)
        p.glass(left + 0.635 + (j + 0.5) * sw, transom + 0.18, 0.28, sw - 0.14, soffit - transom - 0.33, 4);
      p.box(x, transom - 0.075, 0.33, w - 1.02, 0.25, 0.39, paint);
    }
    if (detailed) {
      p.box(x, height - 0.44, 0.48, w - 0.38, 0.113, 0.43, ink);
      p.box(x, soffit + 0.046, 0.48, w - 0.93, 0.065, 0.24, ink);
    }
    if (cloth && soffit >= 9.5)
      canopy(p, x, soffit - 1.63, w - 1.18, cloth, ink, detailed, striped && f.dist < 240);
    left += w;
  }
  return true;
}
