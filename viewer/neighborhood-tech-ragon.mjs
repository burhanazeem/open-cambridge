// The high and low ends of the existing carved roof are well resolved.
// Keep every chord of the courtyard and use the measured end elevations
// on sloping sections. A reflective spandrel follows the sweep inside.
import { iron, faces, near, sash, portal } from "./neighborhood-tech-detail.mjs";

export const ragonStudy = {
  id: "661-3",
  name: "Ragon Institute at 600 Main Street",
  floors: 5,
  tone: 0x425d68,
  kind: "glass",
  use: "lab",
  bearing: 275.4,
  blank: true,
  upper: true,
  section: true,
  inset: 83,
  roof: 0x727f60,
};
const silver = 0xcac7be,
  edge = 0x9b9a96,
  shadow = 0x5d625e;
const copper = 0x775036,
  slate = 0x4d6570;

function canopy(f, p) {
  const { w, h } = f;
  // Thin bronze eyebrow over the court, shallow raised planting and
  // warm soffit boards. A larger projection marks the centre of the arc.
  const X = f.X + (f.u * w) / 2;
  const reach = 5.5 + 5.94 * Math.sin(Math.PI * Math.max(0, Math.min(1, (X - 5082) / 135)));
  p.box(w / 2, h - 2.18, reach / 2, w + 0.86, 2.17, reach, copper);
  p.box(w / 2, h - 1.86, reach - 0.98, w + 0.92, 1.87, 2.24, 0x554f46);
  p.box(w / 2, h - 0.16, reach - 0.54, w + 0.95, 0.34, 1.16, 0x837d6e);
  p.box(w / 2, h - 0.06, reach / 2 - 0.2, w + 0.42, 0.52, reach - 1.05, 0x697840);
  if (near(f)) {
    const n = Math.round(w / 1.48);
    for (let j = 0; j < n; j++) {
      const x = ((j + 0.5) * w) / n;
      const k = Math.sin((X + x) * 36.19);
      p.box(x, h + 0.26, reach - 0.97, w / n + 0.059, 0.62 + 0.38 * k, 1.47, k < -0.2 ? 0x788243 : 0x8f9450);
    }
    if (f.fine)
      for (let j = 0; j < w - 1; j += 0.92)
        p.box(j, h - 2.24, (reach - 2) / 2, 0.089, 0.09, reach - 1.98, 0x4f3929);
  }
  // Surveyed six-part curve. The facade is solid under the canopy in
  // the model, so the atrium is suggested by dark glazing and lobby lights.
  const n = Math.round(w / 5.76);
  sash(f, p, w / 2, 0.48, w - 0.09, h - 2.71, n, 2, iron, 1);
  const entrance = X > 5108 && X < 5130;
  if (entrance) {
    portal(f, p, w / 2, 14.3, 10.76, iron, "600", 0.86);
    p.apron?.([
      [1, 0],
      [w - 1, 0],
      [w - 1, 38],
      [1, 42],
    ]);
  }
  if (X > 5170 || X < 5110) p.column(w * 0.63, -0.21, reach - 3.53, 1.02, h - 1.82, 0x726e65);
  p.box(0.13, 0.06, 0.24, 0.28, h - 2.18, 0.5, iron);
  p.box(w / 2, 13.71, 0.232, w, 0.21, 0.44, iron);
}

function fin(f, p, x, pitch, base, cut, top, amount) {
  const taper = Math.min(1, Math.max(0, amount));
  const width = pitch * (0.046 + 0.34 * taper);
  const highest = pitch * (0.17 + 0.81 * taper);
  const reach = 0.6 + 1.13 * taper;
  const point = (side, height, b, z) => [x + side * b * 0.5, height, z];
  // Two faces, with a slightly proud central arris. Increasing the
  // top width closes the screen at the mechanical storey.
  const path = [
    [base, width],
    [cut, width],
    [top, highest],
  ];
  for (const s of [-1, 1]) {
    const outer = path.map(([y, b]) => point(s, y, b, reach));
    const spine = path.map(([y]) => [x, y, reach + 0.172]);
    p.form([...outer, ...spine.reverse()], 0, s > 0 ? silver : 0xbdbbb4);
    if (near(f)) {
      const rear = path.map(([y, b]) => point(s, y, b, 0.08));
      p.form([...outer, ...rear.reverse()], 0, s > 0 ? edge : 0x7a8281, "side");
    }
  }
  if (!f.fine) return;
  p.form(
    [
      [x - width / 2, base, 0.18],
      [x + width / 2, base, 0.18],
      [x + width / 2, base, reach],
      [x, base, reach + 0.172],
      [x - width / 2, base, reach],
    ],
    0,
    edge,
    "plan",
  );
  if (width > 0.89)
    for (let y = 35.7 - f.base; y < top - 0.24; y += 15.65) {
      if (y < base) continue;
      const size = width + (highest - width) * Math.max(0, (y - cut) / (top - cut));
      p.box(x, y, reach + 0.183, size, 0.072, 0.079, edge);
    }
}

function curtain(f, p) {
  const { w, h, base, front } = f;
  const west = front,
    court = base > 20 || faces(f, 326) || faces(f, 98);
  const wing = !base && w > 95;
  const east = faces(f, 26);
  const n = Math.max(1, Math.round(w / 5.32)),
    dx = w / n;
  const end = (x) => f.left + ((f.right - f.left) * x) / w;
  const start = base ? 0.15 : 21.04;
  const lowShadow = 0x363a39;
  if (!base) {
    // Preserve a broad dark reveal at the raised perimeter. The
    // survey runs down to grade even below the cantilevers.
    p.box(w * 0.5, start - 1.62, 0.77, w + 0.08, 1.71, 1.76, 0xb3ada0);
    p.box(w * 0.5, start - 1.76, 0.68, w + 0.08, 0.27, 1.64, lowShadow);
    const count = Math.max(1, Math.round(w / 6.34));
    for (let j = 0; j < count; j += 4) {
      const panes = Math.min(4, count - j),
        b = (w * panes) / count;
      sash(f, p, (w * (j + panes / 2)) / count, 0.67, b - 0.18, 18.51, panes, 2, iron, court ? 1 : 5);
    }
    if (west) {
      for (const x of [99.3, 118.77]) portal(f, p, x, 8.72, 10.48, iron, x < 103 ? "56" : "50");
      p.box(108.94, 10.87, 1.83, 32.4, 0.6, 3.88, shadow);
    }
  }
  // Avoid visible seams between the stepped glass runs on either side
  // of the atrium. The upper panel follows each sloping chord.
  const upper = Math.min(h - 1.43, 84.78 - base);
  const steps = [
    start,
    ...[35.71, 51.36, 67.01].map((v) => v - base).filter((v) => v > start + 1 && v < upper - 1),
    upper,
  ];
  const size = near(f) ? 3 : 7;
  for (let j = 1; j < steps.length; j++) {
    const y = steps[j - 1],
      b = steps[j] - y;
    p.box(w / 2, y, 0.068, w, b, 0.11, court && j < 4 ? 0x6f949c : slate);
    const gap = court ? Math.min(4.15, b * 0.32) : 2.61;
    for (let k = 0; k < n; k += size) {
      const count = Math.min(size, n - k),
        span = dx * count;
      p.glass((k + count / 2) * dx, y + 0.25, 0.18, span - 0.1, b - gap, 5, 0.18 + 0.07 * j);
    }
    p.box(w / 2, y + b - 0.13, 0.24, w, 0.165, 0.21, iron);
  }
  p.form(
    [
      [0, upper],
      [w, upper],
      [w, f.right],
      [0, f.left],
    ],
    0.127,
    court ? 0x4a606e : 0x959997,
  );
  p.form(
    [
      [0, f.left - 0.53],
      [w, f.right - 0.53],
      [w, f.right],
      [0, f.left],
    ],
    0.32,
    shadow,
  );
  // A tall framed cut in the Portland screen carries through three
  // levels of glazing. Other fins follow the curvature of the survey.
  const cut = west ? Math.round(59 / dx) : 0;
  const left = cut * dx,
    right = (cut + 10) * dx;
  for (let j = 0; j < n; j++) {
    const x = (j + 0.5) * dx;
    const top = end(x);
    const X = f.X + f.u * x;
    const amount = court ? Math.max(0, (Math.abs(X - 5153) - 32) / 76) : east ? 0.87 : 0.96;
    const margin = west && x > left && x < right;
    fin(
      f,
      p,
      x,
      dx,
      margin ? 68.11 : start,
      Math.max(margin ? 68.54 : start + 0.48, top - (wing ? 54 : 45)),
      top,
      amount,
    );
  }
  if (west) {
    for (const x of [left, right]) p.box(x, start, 0.97, 0.81, 47.21, 1.86, edge);
    p.box((left + right) / 2, 68.12, 0.91, right - left, 0.73, 1.91, edge);
    p.box((left + right) / 2, start, 0.84, right - left, 1.23, 1.73, edge);
    for (let i = 1; i < 10; i++) p.box(left + i * dx, start, 0.239, 0.117, 47.04, 0.171, iron);
    if (near(f))
      for (const y of [35.72, 51.37]) {
        p.box((left + right) / 2, y, 0.44, right - left, 1.52, 0.87, shadow);
        p.box((left + right) / 2, y + 1.5, 0.51, right - left, 0.23, 0.88, edge);
      }
  }
}

export function ragon(f, p) {
  if (f.h < 28) canopy(f, p);
  else curtain(f, p);
  return true;
}
