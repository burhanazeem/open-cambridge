// Display-only pavement strokes. The City lines use local tenths of feet.
// The underlying street batches and the original Mass Ave study own all
// paint except these recovered strokes. See walk/neighborhood-paint.md.
import { Color } from "three";
import avenuePaint from "../walk/avenue-paint.json" with { type: "json" };

const cream = new Color(0xfff9e6);
const green = new Color(0x419d70);
const alongAvenue = new Set(avenuePaint.pairs.map(([id]) => id));
const palette = new WeakMap();

// Reuse existing triangles for the paired lines. Don't recolor either half
// when the base snapshot no longer matches, or the Avenue owns the line.
export function pairedMarkings(data, markings, avenue) {
  if (!data || !markings) return;
  let cached = palette.get(markings);
  if (cached?.data !== data) {
    const all = new Set(), outside = new Set();
    for (const pair of data.pairs) {
      if (!pair.every(([, i, x, y]) => markings[i]?.[0][0] === x && markings[i][0][1] === y)) continue;
      const shared = pair.some(([id]) => alongAvenue.has(id));
      for (const [, i] of pair) {
        all.add(markings[i]);
        if (!shared) outside.add(markings[i]);
      }
    }
    palette.set(markings, (cached = { data, all, outside }));
  }
  return avenue ? cached.outside : cached.all;
}

// Offset adjacent segments to a common joint. This keeps wheels closed and
// letter counters open. End on the original normal at sharp reversals so a
// narrow V cannot project a long spike outside its stencil.
function ribbon(batch, p, width) {
  const last = p.length - 2;
  const loop = p[0] === p[last] && p[1] === p[last + 1];
  const normal = (i) => {
    const dx = p[i + 2] - p[i], dy = p[i + 3] - p[i + 1];
    const length = Math.hypot(dx, dy);
    return [-dy / length, dx / length, length / 10];
  };
  function edge(i, [nx, ny, len], [a, b, other]) {
    const den = 1 + nx * a + ny * b;
    // Each joint may use less than half of either run. This stops two
    // inside corners crossing on a short curve after rounding to tenths.
    const join = den > .5 && Math.abs(nx*b - ny*a) * width < den * Math.min(len, other);
    const u = (join ? (nx + a) / den : nx) * width * .5;
    const v = (join ? (ny + b) / den : ny) * width * .5;
    const x = p[i] / 10, y = p[i + 1] / 10;
    return [[x - u, y - v, .032], [x + u, y + v, .032]];
  }
  const first = normal(0);
  let axis = first, prev = loop ? normal(last - 2) : first;
  for (let i = 0; i < last; i += 2) {
    const next = i + 2 < last ? normal(i + 2) : loop ? first : axis;
    const [a, d] = edge(i, axis, prev);
    const [b, c] = edge(i + 2, axis, next);
    batch.quad(a, b, c, d, cream);
    prev = axis;
    axis = next;
  }
}

export function neighborhoodPaint(solid, data, x, y, avenue) {
  if (!data) return;
  const radius = 345;
  const near = (p) => (p[0] / 10 - x) ** 2 + (p[1] / 10 - y) ** 2 <= radius ** 2;
  for (const band of data.green) if (near(band[0])) solid.plane(band, .016, green);
  function strokes(bikes, letters) {
    for (const [, p] of bikes) {
      if (!near(p)) continue;
      // Isolated lane dashes are wider than the thin bicycle linework.
      ribbon(solid, p, p.length === 4 && Math.hypot(p[2] - p[0], p[3] - p[1]) > 14 ? .34 : .21);
    }
    for (const [, p] of letters) if (near(p)) ribbon(solid, p, .34);
  }
  const side = data.tile;
  for (const [i, j, bikes, letters] of data.tiles) {
    if (Math.abs((i + .5) * side - x) <= radius + side / 2 &&
        Math.abs((j + .5) * side - y) <= radius + side / 2) strokes(bikes, letters);
  }
  // The Avenue JSON is already bundled. Avoid a second copy in the city file.
  if (!avenue) strokes(avenuePaint.bikes, avenuePaint.letters);
}
