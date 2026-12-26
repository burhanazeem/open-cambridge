// Intersect horizontal slices across the full storey, including both
// sides of any changes in the wall silhouette. This keeps a shared wall
// plane from bridging two wings or floating over an open undercroft.
export function supportedRuns(tris, low, high) {
  const samples = new Set([low, high]);
  for (const [points] of tris) for (const [, , z] of points)
    if (z > low && z < high) {
      samples.add(Math.max(low, z - .001));
      samples.add(Math.min(high, z + .001));
    }
  let spans = [[-Infinity, Infinity]];
  for (const h of samples) {
    const cuts = [];
    for (const [points, axis] of tris) {
      let from = Infinity, to = -Infinity;
      for (let i = 0; i < 3; i++) {
        const j = (i + 1) % 3, a = points[i][2], b = points[j][2];
        if (a === b || h < Math.min(a, b) || h > Math.max(a, b)) continue;
        const s = axis[i] + (axis[j] - axis[i]) * (h - a) / (b - a);
        from = Math.min(from, s);
        to = Math.max(to, s);
      }
      if (to > from) cuts.push([from, to]);
    }
    const union = [];
    for (const [a, b] of cuts.sort((u, v) => u[0] - v[0])) {
      const last = union.at(-1);
      if (last && last[1] + .02 >= a) last[1] = Math.max(last[1], b);
      else union.push([a, b]);
    }
    const next = [];
    for (const [a, b] of spans) for (const [p, q] of union) {
      const start = Math.max(p, a), end = Math.min(q, b);
      if (end - start > 3) next.push([start, end]);
    }
    spans = next;
    if (!spans.length) break;
  }
  return spans;
}
