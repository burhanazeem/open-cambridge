// The City's PM-BIKE strokes include individual dashes, bicycle wheels and
// rider heads. Keep the short pieces and tile by position when drawing them.
import * as T from "three";
import { wearPaint } from "./paving-grain.mjs";
import earcut from "earcut";
import { closest } from "./avenue-catalog.mjs";
import { measuredLine, measuredStreet } from "./central-street.mjs";
import paint from "../walk/avenue-paint.json" with { type: "json" };

// Approximate boundaries traced in the City's 2026 aerials. For auditability
// each group gives the center of a 290 ft square export (2 pixels per foot)
// followed by segments [left, top, right, bottom, widthFt, treatment].
// Near MIT, the muted bus strip stops on each side of the crosswalk.
const patches = [
  [
    2187,
    -4507,
    [
      [191, 256, 291, 327, 4.1],
      [260, 223, 356, 297, 4.1],
      [497, 413, 579, 472, 4.3],
      [4, 113, 118, 188, 4.5],
    ],
  ],
  [
    484,
    -3270,
    [
      [3, 117, 51, 137, 4.2],
      [75, 146, 160, 183, 4.5],
      [208, 206, 324, 258, 4.8],
      [244, 310, 297, 333, 4.3],
      [143, 253, 222, 293, 4.8, "blue"],
      [315, 326, 543, 428, 2.1, "buffer"],
      [409, 299, 568, 369, 2.1, "buffer"],
    ],
  ],
  [
    -2046,
    3790,
    [
      [166, 3, 200, 131, 5.25],
      [202, 129, 337, 135, 5.5],
      [301, 3, 321, 132, 5.15],
      [338, 207, 379, 392, 5.35],
      [281, 424, 311, 568, 5],
      [354, 229, 385, 374, 1.9, "posts"],
      [266, 431, 295, 561, 1.9, "posts"],
    ],
  ],
  [
    -4430,
    6431,
    [
      [3, 25, 46, 76, 4.2],
      [312, 228, 354, 274, 4.2],
      [438, 378, 538, 506, 4.2],
    ],
  ],
  [-2143, 727, [[351, 267, 350, 327, 4.2]]],
  [-1838, -1429, [[251, 0, 256, 47, 4.1]]],
  [
    5000,
    -6854,
    [
      [57, 0, 180, 169, 9, "bus"],
      [180, 169, 254, 292, 9, "bus"],
      [329, 412, 407, 579, 9, "bus"],
      [199, 92, 295, 226, 4.5],
    ],
  ],
];

export function avenuePaint(group, x, y, mobile, streets, axis, overlap = 0) {
  const extent = (mobile ? 285 : 475) + overlap;
  const pos = [],
    rgb = [],
    indices = [],
    posts = [];
  const cream = new T.Color(0xfff9e6),
    yellow = new T.Color(0xffc43d);
  // The citywide filler calls every gap in the roadway grass. The narrow
  // raised medians in the northern photos are paved. Only cap islands fully
  // enclosed within ten feet of the centerline, leaving source polygons alone.
  if (y > 3500)
    for (const [ring, ...holes] of streets.lawns) {
      if (
        holes.length ||
        ring[1] < 40500 ||
        ring[0] < -62500 ||
        Math.hypot(ring[0] / 10 - x, ring[1] / 10 - y) > extent + 450
      )
        continue;
      let median = true;
      for (let i = 0; i < ring.length; i += 2) {
        if ((closest(axis, ring[i] / 10, ring[i + 1] / 10)?.dist ?? Infinity) > 10) {
          median = false;
          break;
        }
      }
      if (!median) continue;
      const base = pos.length / 3;
      for (let i = 0; i < ring.length; i += 2) {
        pos.push(ring[i] / 10, 0.326, -ring[i + 1] / 10);
        rgb.push(0.48, 0.388, 0.31);
      }
      for (const index of earcut(ring)) indices.push(base + index);
    }
  const colors = { bike: new T.Color(0x429d77), blue: new T.Color(0x547899), bus: new T.Color(0xa45243) };
  function stroke(a, b, c, d, w, h, tint) {
    const len = Math.hypot(c - a, d - b);
    if (len < 0.02) return;
    const u = ((c - a) * w) / (len * 2),
      v = ((d - b) * w) / (len * 2);
    const i = pos.length / 3;
    pos.push(a + v, h, -b + u, c + v, h, -d + u, c - v, h, -d - u, a - v, h, -b - u);
    for (let k = 0; k < 4; k++) rgb.push(tint.r, tint.g, tint.b);
    indices.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  for (const [cx, cy, segments] of patches) {
    if (Math.hypot(cx - x, cy - y) > extent + 206) continue;
    for (const [u, v, s, t, width, kind = "bike"] of segments) {
      const a = cx + (u - 290) / 2,
        b = cy + (290 - v) / 2,
        c = cx + (s - 290) / 2,
        d = cy + (290 - t) / 2;
      if (colors[kind]) {
        if (measuredStreet((a + c) / 2, (b + d) / 2)) continue;
        stroke(a, b, c, d, width, 0.016, colors[kind]);
        continue;
      }
      const length = Math.hypot(c - a, d - b),
        dx = (c - a) / length,
        dy = (d - b) / length;
      if (kind === "buffer") {
        for (const side of [-1, 1]) {
          const l = (side * dy * width) / 2,
            r = (-side * dx * width) / 2;
          stroke(a + l, b + r, c + l, d + r, 0.31, 0.022, cream);
        }
        for (let k = 4; k < length - 2; k += 10) {
          stroke(
            a + dx * k - dy,
            b + dy * k + dx,
            a + dx * (k + 2) + dy,
            b + dy * (k + 2) - dx,
            0.28,
            0.022,
            cream,
          );
        }
      }
      for (let k = 6; k < length - 1; k += 20) posts.push([a + dx * k, b + dy * k]);
    }
  }
  // Some double-yellow lines run over 270 feet. Their first vertex
  // can be outside the block while the far end is under the walker.
  // Keep crossing segments even when both endpoints lie outside.
  const margin = extent + 40,
    left = (x - margin) * 10, right = (x + margin) * 10,
    bottom = (y - margin) * 10, top = (y + margin) * 10;
  function strokes(list, width, h, color) {
    for (const [, p] of list) {
      for (let i = 2; i < p.length; i += 2) {
        const a = p[i - 2], b = p[i - 1], c = p[i], d = p[i + 1];
        if ((a < left && c < left) || (a > right && c > right) ||
            (b < bottom && d < bottom) || (b > top && d > top)) continue;
        if (color === yellow && measuredLine((a + c) / 20, (b + d) / 20)) continue;
        stroke(a / 10, b / 10, c / 10, d / 10, width, h, color);
      }
    }
  }
  strokes(paint.bikes, 0.22, 0.032, cream);
  strokes(paint.letters, 0.32, 0.032, cream);
  strokes(paint.pairs, 0.405, 0.034, yellow);
  if (!pos.length) return;
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const mat = new T.MeshLambertMaterial({
    vertexColors: true,
    polygonOffset: true,
    polygonOffsetUnits: -1,
    polygonOffsetFactor: 0,
  });
  mat.onBeforeCompile = wearPaint;
  const mesh = new T.Mesh(geo, mat);
  mesh.name = "Mass Ave · bicycle symbols, road lettering and paint";
  mesh.receiveShadow = true;
  group.add(mesh);
  if (!posts.length) return;
  const poles = new T.InstancedMesh(
    new T.CylinderGeometry(0.5, 0.5, 1, 9),
    new T.MeshLambertMaterial(),
    posts.length * 4,
  );
  const m = new T.Matrix4();
  let i = 0;
  for (const [a, b] of posts)
    for (const [diameter, h, z, color] of [
      [0.72, 0.11, 0.09, 0x525355],
      [0.26, 3, 1.58, 0xf0eee3],
      [0.27, 0.23, 2.45, 0xaab5b4],
      [0.27, 0.16, 2.82, 0xaab5b4],
    ]) {
      poles.setMatrixAt(i, m.makeScale(diameter, h, diameter).setPosition(a, z, -b));
      poles.setColorAt(i++, new T.Color(color));
    }
  poles.name = "Mass Ave · illustrative flexible posts";
  poles.castShadow = poles.receiveShadow = true;
  group.add(poles);
}
