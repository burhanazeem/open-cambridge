// A three-sided oriel sits above the sidewalk. Each face has its own
// glass plane and reflection normal. The cap and underside connect to the
// same two ends on the wall, even where the parcel edge runs diagonally.
import { pivot } from "./neighborhood-joinery.mjs";

export function oriel(f, p, x, bottom, w, depth, height, count, paint, trim, finish, frontPanes = 2) {
  if (w < 6.1 || height / count < 6 || depth < 0.8) return;
  const flare = Math.min(depth * 1.05, w * 0.309);
  const path = [
    [x - w / 2, 0.014],
    [x - w / 2 + flare, depth],
    [x + w / 2 - flare, depth],
    [x + w / 2, 0.014],
  ];
  for (const y of [bottom, bottom + height])
    p.form(
      path.map(([a, d]) => [a, y, d]),
      0,
      paint,
      "plan",
    );
  const pitch = height / count;
  for (let j = 1; j < path.length; j++) {
    const [a, d] = path[j - 1],
      [b, e] = path[j];
    const span = Math.hypot(b - a, e - d);
    const r = pivot(p, (a + b) * 0.5, (d + e) * 0.5, -Math.atan2(e - d, b - a));
    r.box(0, bottom, -0.089, span + 0.08, height, 0.238, paint);
    for (let l = 0; l < count; l++) {
      const panes = j === 2 ? frontPanes : 1,
        step = (span - 0.6) / panes;
      const y = bottom + l * pitch,
        base = y + 0.211 * pitch,
        h = pitch * 0.623;
      for (let i = 0; i < panes; i++) {
        const cx = (i + 0.5 - panes / 2) * step;
        r.glass(cx, base, 0.097, step - 0.285, h, 0);
        if (!f.fine) continue;
        r.box(cx, base + 0.489 * h, 0.192, step - 0.21, 0.133, 0.26, trim);
        for (const s of [-1, 1]) r.box(cx + s * (step * 0.5 - 0.13), base, 0.15, 0.156, h, 0.188, trim);
        r.box(cx, y + 0.514, 0.124, step - 0.22, pitch * 0.21 - 0.887, 0.139, finish);
        r.box(cx, y + 0.646, 0.194, step - 0.44, pitch * 0.21 - 1.134, 0.068, paint);
      }
      r.box(0, base - 0.19, 0.144, span + 0.19, 0.26, 0.436, trim);
      r.box(0, y + pitch - 0.35, 0.139, span + 0.11, 0.32, 0.495, finish);
      if (f.fine) {
        r.box(0, y + pitch - 0.69, 0.164, span + 0.1, 0.15, 0.374, finish);
        r.box(0, base + h - 0.034, 0.135, span, 0.172, 0.34, trim);
      }
    }
    for (const s of [-1, 1]) r.box(s * span * 0.487, bottom, 0.1, 0.196, height, 0.251, finish);
    for (const y of [bottom, bottom + height - 0.12])
      r.box(0, y - 0.107, 0.218, span + 0.32, 0.26, 0.594, finish);
    if (f.fine) r.box(0, bottom - 0.27, 0.104, span + 0.07, 0.19, 0.283, trim);
  }
}

export function brackets(f, p, x, y, w, count, paint, depth = 0.84) {
  if (!f.fine) return;
  for (let k = 0; k < count; k++) {
    const a = count === 1 ? x : x + w * (k / (count - 1) - 0.5),
      q = pivot(p, a, 0, -Math.PI / 2);
    for (const s of [-1, 1]) {
      q.form(
        [
          [0, y - 1.31],
          [0.24 * depth, y - 1.22],
          [0.42 * depth, y - 0.64],
          [0.94 * depth, y - 0.29],
          [depth, y],
          [0, y],
        ],
        s * 0.16,
        paint,
      );
    }
    p.box(a, y - 0.31, 0.49 * depth, 0.33, 0.349, depth, paint);
    p.box(a, y - 1.27, 0.14, 0.349, 1.18, 0.32, paint);
    p.box(a, y - 1.4, 0.21, 0.416, 0.24, 0.433, paint);
  }
}
