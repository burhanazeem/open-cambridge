// Seat permitted buildings on the walk's measured ground. The drawings give heights above average
// grade, so a building's grade sits at the average ground around its outline. On a slope, a plain
// footing continues each wall down to the lowest ground. The building's own shape never changes.
export const MARGIN = 1.5; // How far a footing reaches below the lowest ground

// Rings hold [east, north] points in feet.
export function groundSite(rings, terrain) {
  if (!terrain?.enabled) return { base: 0, bottom: 0 };
  let sum = 0, length = 0, low = Infinity;
  for (const ring of rings) ring.forEach(([x, y], i) => {
    const [u, v] = ring[(i + 1) % ring.length], size = Math.hypot(u - x, v - y), steps = Math.max(1, Math.ceil(size / 4));
    for (let k = 0; k < steps; k++) {
      const t = (k + 0.5) / steps, ground = terrain.elevationAt(x + t * (u - x), y + t * (v - y));
      sum += (ground * size) / steps;
      low = Math.min(low, ground, terrain.elevationAt(x, y));
    }
    length += size;
  });
  const base = sum / length;
  return { base, bottom: Math.min(0, low - base - MARGIN) };
}

// The outer walls that meet the ground, on the plan sheet. An edge without a finish is a seam inside.
export function groundWalls(model) {
  return model.volumes.filter((v) => v.bottom - model.grade < 1.5).flatMap((v) => v.outline.flatMap(([x, y, finish], i) => {
    const [u, w] = v.outline[(i + 1) % v.outline.length];
    return finish ? [{ a: [x, y], b: [u, w], top: v.bottom - model.grade }] : [];
  }));
}

export function onLot({ east, north, turn }, [x, y]) {
  const t = (turn * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t);
  return [east + x * c - y * s, north + x * s + y * c];
}

export function modelSite(model, terrain) {
  const rings = model.volumes.filter((v) => v.bottom - model.grade < 1.5)
    .map((v) => v.outline.map((p) => onLot(model.placement, p)));
  return groundSite(rings, terrain);
}
