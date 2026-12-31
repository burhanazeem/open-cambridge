// Illustrated right-of-way. Input is the same public service alignment as
// the existing strip. Never infer a missing grade or a second track.
import * as T from "three";
export const railCenter = 2.41,
  railHead = -0.03;
export const runningSurface = (lift) => (lift > 1 ? lift : 0.95) + 0.46;

export function trackBuilder() {
  const vertices = [],
    colors = [],
    indices = [],
    seen = new Set(),
    color = new T.Color();
  let pieces = 0;
  function segment(a, b, c, d, low, high, lift, tram, guarded = true) {
    const length = Math.hypot(c - a, d - b);
    if (length < 0.01) return;
    // Several routes share a shape, sometimes with the opposite traversal.
    const id =
      [
        [a, b],
        [c, d],
      ]
        .map((p) => p.map((v) => v.toFixed(2)).join(","))
        .sort()
        .join("/") +
      ":" +
      lift.toFixed(1);
    if (seen.has(id)) return;
    seen.add(id);
    pieces++;
    const u = (c - a) / length,
      v = (d - b) / length;
    const deck = lift > 1,
      level = runningSurface(lift);
    function quad(start, end, x0, y0, x1, y1, tint) {
      color.setHex(tint);
      const index = vertices.length / 3;
      function vertex(t, x, y) {
        vertices.push(a + t * u - x * v, low + ((high - low) * t) / length + level + y, -b - t * v - x * u);
        colors.push(color.r, color.g, color.b);
      }
      vertex(start, x0, y0);
      vertex(start, x1, y1);
      vertex(end, x1, y1);
      vertex(end, x0, y0);
      indices.push(index, index + 1, index + 2, index, index + 2, index + 3);
    }
    const run = (...args) => quad(-0.04, length + 0.04, ...args);
    const count = Math.max(1, Math.round(length / 2.18));
    for (let i = 0; i < count; i++) {
      const t = ((i + 0.5) * length) / count,
        width = Math.min(0.405, (length / count) * 0.32);
      quad(t - width, t + width, -4.27, -0.29, 4.27, -0.29, deck ? 0x686457 : i % 4 ? 0x4b3b31 : 0x594537);
    }
    for (const s of [-1, 1]) {
      const x = railCenter * s;
      run(x - 0.22, -0.26, x + 0.22, -0.26, 0x493830);
      run(x, -0.26, x, railHead, 0x584137);
      run(x - 0.114, railHead, x + 0.114, railHead, 0xb3bab8);
      if (deck && guarded) {
        run(6.92 * s, -0.43, 6.92 * s, 0.48, 0x554f46);
        run(6.92 * s, 0.48, 7.42 * s, 0.48, 0xbcb8a9);
        run(7.42 * s, 0.48, 7.42 * s, -2.84, 0x676b66);
        run(7.44 * s, -2.36, 7.44 * s, -1.97, 0x393f40);
        for (const height of [1.34, 2.71, 3.62]) run(s * 6.95, height, s * 6.95, height + 0.111, 0x41484b);
        const posts = Math.ceil(length / 10);
        for (let i = 0; i < posts; i++) {
          const t = (i * length) / posts;
          quad(t, t + 0.14, s * 6.95, 0.47, s * 6.95, 3.62, 0x41484b);
        }
      }
    }
    if (tram) {
      run(0, 16.45, 0, 16.55, 0x46372d);
      run(-0.04, 16.48, 0.04, 16.48, 0x46372d);
      run(0, 18.64, 0, 18.71, 0x554e42);
      if (length >= 10 && pieces % 4 === 0) {
        quad(0, 0.23, 6.43, -0.31, 6.43, 19.35, 0x464e50);
        quad(0, 0.23, -0.72, 18.51, 6.53, 18.51, 0x464e50);
        quad(0, 0.06, 0, 16.46, 0, 18.69, 0x342f2b);
      }
    }
  }
  function finish() {
    const geometry = new T.BufferGeometry();
    for (const [name, values] of [
      ["position", vertices],
      ["color", colors],
    ])
      geometry.setAttribute(name, new T.Float32BufferAttribute(values, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    return geometry;
  }
  return { segment, finish };
}
