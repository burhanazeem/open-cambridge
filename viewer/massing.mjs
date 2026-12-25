// A simple shape for a permit without a measured model. It uses only the permit's own numbers
// and the lot outline. It says how big the building is, never where it stands or how it looks.
const since = "2026";
const smallest = 0.2; // Below this share of the lot, any position would be a guess.

function measure(ring) {
  let sum = 0, x = 0, y = 0;
  const [ox, oy] = ring[0];
  ring.forEach(([a, b], i) => {
    const [c, d] = ring[(i + 1) % ring.length], k = (a - ox) * (d - oy) - (c - ox) * (b - oy);
    sum += k;
    x += k * (a + c - 2 * ox);
    y += k * (b + d - 2 * oy);
  });
  return { area: Math.abs(sum) / 2, center: [ox + x / (3 * sum), oy + y / (3 * sum)] };
}

// How far a point lies outside a ring, in feet. Zero inside.
export function outside(ring, [x, y]) {
  let inside = false, gap = Infinity;
  ring.forEach(([a, b], i) => {
    const [c, d] = ring[(i + 1) % ring.length];
    const t = Math.max(0, Math.min(1, ((x - a) * (c - a) + (y - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2 || 1)));
    gap = Math.min(gap, Math.hypot(x - a - t * (c - a), y - b - t * (d - b)));
    if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) inside = !inside;
  });
  return inside ? 0 : gap;
}

// Shrink toward the lot's center. On a bent lot, use the nearest point that keeps every corner inside.
function shrink(lot, center, scale) {
  const toward = ([cx, cy]) => lot.map(([x, y]) => [cx + (x - cx) * scale, cy + (y - cy) * scale]);
  const fits = (p) => toward(p).every((q) => outside(lot, q) < 0.05);
  if (fits(center)) return toward(center);
  const xs = lot.map((p) => p[0]), ys = lot.map((p) => p[1]), tries = [];
  for (let x = Math.min(...xs); x <= Math.max(...xs); x += 2)
    for (let y = Math.min(...ys); y <= Math.max(...ys); y += 2) tries.push([x, y]);
  const near = (p) => Math.hypot(p[0] - center[0], p[1] - center[1]);
  const found = tries.filter((p) => outside(lot, p) === 0).sort((a, b) => near(a) - near(b)).find(fits);
  return found && toward(found);
}

// Polygons hold rings of x, y pairs in tenths of a foot.
// Returns { shape }, { reason } or nothing when the permit is outside this layer.
export function massingFor(permit, polygons) {
  if (permit.model || !(permit.issued >= since) || !(permit.height > 0)) return {};
  if (!(permit.area > 0) || !(permit.stories > 0)) return { reason: "The permit doesn’t list a floor area and stories, so we can’t draw its size." };
  if (polygons.length !== 1 || polygons[0].length !== 1) return { reason: "This lot’s shape is too complex for a simple massing." };
  const flat = polygons[0][0], lot = Array.from({ length: flat.length / 2 }, (_, i) => [flat[2 * i] / 10, flat[2 * i + 1] / 10]);
  const { area, center } = measure(lot), floor = permit.area / permit.stories, share = floor / area;
  if (share < smallest) return { reason: "This building would cover only a small part of the lot, and the permit doesn’t say which part, so we haven’t drawn it." };
  const ring = shrink(lot, center, Math.sqrt(Math.min(1, share)));
  if (!ring) return { reason: "This lot’s shape is too complex for a simple massing." };
  return { shape: {
    ring, center, height: permit.height, storyHeight: permit.height / permit.stories, share, capped: share > 1,
  } };
}

export function massingNotes(shape) {
  return [
    "This is a simple shape, not the design. " + (shape.capped
      ? "The listed floor area is more than the lot could hold on each floor, so the shape fills the lot."
      : "We shrank the lot’s outline until each floor matched the listed floor area.") + " Then we raised it to the listed height.",
    ...(shape.capped ? [] : ["The permit doesn’t say where the building sits, so we put it near the middle. Any buildings there today stay in view.",
      "If the listed area includes a basement, the shape is too wide."]),
    ...(shape.storyHeight > 15 ? ["The listed height works out to " + Math.round(shape.storyHeight) + " ft a story, which may be a mistake in the record."] : []),
  ];
}
