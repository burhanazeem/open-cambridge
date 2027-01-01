// The rail builders give us their own station/offset lines, in local feet.
// Keep these separately from the meshes so picket spacing, instancing and
// distance-based simplification never change what a character can cross.
import { pointIndex } from "./point-index.mjs";

const runs = new WeakMap();
const BODY = 0.85, REACH = 5, STEP = 0.4;

// `solid` marks something to walk around rather than a rail to jump.
export function addBarrier(group, line, width, height, level, solid = false) {
  if (!runs.has(group)) runs.set(group, []);
  runs.get(group).push({ line, width, height, level, solid });
}

// Rebuild alongside the block, using only bridges present in this view.
// Harvard Bridge is draped with the pavement. The others supply deck levels.
export function bridgeBarriers(terrain, ...roots) {
  const grid = pointIndex(32);
  function collect(group) {
    const rails = runs.get(group);
    if (!rails) return;
    const u = Math.cos(group.rotation.y), v = Math.sin(group.rotation.y);
    for (const { line, width, height, level, solid } of rails) {
      const radius = BODY + width / 2, pad = radius + REACH;
      const point = (s, o) => {
        const x = group.position.x + u * s - v * o;
        const y = -group.position.z + v * s + u * o;
        return { x, y, z: level ? level(s, o) : terrain.elevationAt(x, y) };
      };
      for (let i = 1; i < line.length; i++) {
        const [a, b] = line[i - 1], [c, d] = line[i];
        // Follow the deck grade and keep the diagonal runs in narrow bins.
        const n = Math.ceil(Math.hypot(c - a, d - b) / 12);
        let p = point(a, b);
        for (let k = 1; k <= n; k++) {
          const q = point(a + (c - a) * k / n, b + (d - b) * k / n);
          const dx = q.x - p.x, dy = q.y - p.y;
          grid.add(Math.min(p.x, q.x) - pad, Math.min(p.y, q.y) - pad,
            Math.max(p.x, q.x) + pad, Math.max(p.y, q.y) + pad,
            { p, dx, dy, dz: q.z - p.z, length2: dx * dx + dy * dy, radius, height, solid });
          p = q;
        }
      }
    }
  }
  for (const root of roots) root?.traverse(collect);

  function nearest(x, y, feet, reach) {
    let hit = null;
    for (const { p, dx, dy, dz, length2, radius, height, solid } of grid.at(x, y)) {
      const t = Math.max(0, Math.min(1, ((x - p.x) * dx + (y - p.y) * dy) / length2));
      const base = p.z + dz * t;
      if (feet >= base + height || feet + 6 < base) continue;
      const a = x - p.x - dx * t, b = y - p.y - dy * t;
      const d = Math.hypot(a, b);
      if (d - radius >= reach || d < 1e-8) continue;
      reach = d - radius;
      hit = { x: a / d, y: b / d, gap: reach, radius, solid };
    }
    return hit;
  }

  // Sweep in strides smaller than a body radius, projecting out the normal
  // component while retaining the slide. Rounded caps leave rail ends open.
  function move(x, y, next, feet) {
    const dx = next[0] - x, dy = next[1] - y, n = Math.ceil(Math.hypot(dx, dy) / STEP);
    for (let k = 0; k < n; k++) {
      let a = x + dx / n, b = y + dy / n;
      for (let j = 0; j < 3; j++) {
        const hit = nearest(a, b, feet, 0);
        if (!hit) break;
        a -= hit.x * hit.gap;
        b -= hit.y * hit.gap;
      }
      if (nearest(a, b, feet, -0.001)) break;
      x = a;
      y = b;
    }
    return [x, y];
  }

  // A directed vault uses the same clearance as walking. Require the
  // visitor to face the rail, so running parallel still gives a normal jump.
  function vault(x, y, feet, [dx, dy]) {
    const hit = nearest(x, y, feet, REACH);
    if (!hit || hit.solid || hit.x * dx + hit.y * dy > -0.65) return null;
    return { dir: [-hit.x, -hit.y], distance: hit.gap + 2 * hit.radius + 0.25 };
  }
  return { move, vault };
}
