// Use the same pen for fittings away from the vertical wall, preserving
// the building ID for picking. Beam joins a pair of world-space points.
export function surface(f, p) {
  const local = (a, b) => [(a - f.X) * f.u + (b - f.Y) * f.v, (a - f.X) * f.v - (b - f.Y) * f.u];
  const bearing = Math.atan2(f.v, f.u);
  function beam([a, b, h], [c, d, k], size, color, depth = size) {
    const [x, z] = local((a + c) / 2, (b + d) / 2);
    const dx = c - a,
      dy = d - b;
    const width = Math.hypot(dx, dy, k - h);
    if (width < 0.025) return;
    p.box(
      x,
      (h + k - size) / 2,
      z,
      width,
      size,
      depth,
      color,
      Math.atan2(k - h, Math.hypot(dx, dy)),
      Math.atan2(dy, dx) - bearing,
    );
  }
  return { local, beam };
}

// Intersect each roof triangle with evenly spaced parallel planes. Clip
// adjacent fields at the mitres between them, leaving all original surface
// vertices and the geometry used for selection and shadows intact.
export function roofSeams(roof, beam, pitch, [cx, cy], sides, tint, gauge) {
  const dot = ([a, b], [x, y]) => a * (x - cx) + b * (y - cy);
  const lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  for (const tri of roof) {
    for (const side of sides) {
      const s = tri.map((p) => dot(side, p));
      const end = Math.max(...s);
      for (let h = Math.max(pitch, pitch * Math.ceil(Math.min(...s) / pitch)); h < end; h += pitch) {
        const cut = [];
        for (let i = 0; i < 3; i++) {
          const j = (i + 1) % 3;
          if (s[i] > h !== s[j] > h) cut.push(lerp(tri[i], tri[j], (h - s[i]) / (s[j] - s[i])));
        }
        if (cut.length !== 2) continue;
        const [a, b] = cut;
        let start = 0,
          stop = 1;
        for (const other of sides)
          if (other !== side) {
            const c = dot(other, a) - h,
              d = dot(other, b) - h;
            if (c > 0 && d > 0) {
              stop = 0;
              break;
            }
            if (c > 0) start = Math.max(start, c / (c - d));
            if (d > 0) stop = Math.min(stop, c / (c - d));
          }
        if (start >= stop) continue;
        const left = lerp(a, b, start),
          right = lerp(a, b, stop);
        left[2] += 0.041;
        right[2] += 0.041;
        beam(left, right, gauge, tint);
      }
    }
  }
}
