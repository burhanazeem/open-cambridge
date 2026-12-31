import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { insidePolygon } from "./footprint.mjs";
import { drawSwartz, roofs, swartz } from "./neighborhood-harvard-swartz.mjs";

const b = JSON.parse(gunzipSync(readFileSync(new URL("../walk/sites.dat", import.meta.url)))).B.find((r) => r[4] === 9690);
const study = swartz[9690], t = (106 * Math.PI) / 180, A = Math.cos(t), N = Math.sin(t);
const world = (a, n) => [-265 + a * A - n * N, 735 + a * N + n * A];
const { vertices, index } = study.fittedFallback(b);

function roofAt(a, n) {
  const [x, y] = world(a, n);
  let top = 0;
  for (let i = 0; i < index.length; i += 3) {
    const [p, q, r] = [0, 1, 2].map((k) => vertices.slice(3 * index[i + k], 3 * index[i + k] + 3));
    const area = (q[0] - p[0]) * (r[1] - p[1]) - (r[0] - p[0]) * (q[1] - p[1]);
    if (Math.abs(area) < 1e-6) continue;
    const u = ((x - p[0]) * (r[1] - p[1]) - (r[0] - p[0]) * (y - p[1])) / area, v = ((q[0] - p[0]) * (y - p[1]) - (x - p[0]) * (q[1] - p[1])) / area;
    if (u >= 0 && v >= 0 && u + v <= 1) top = Math.max(top, p[2] + u * (q[2] - p[2]) + v * (r[2] - p[2]));
  }
  return top - 1; // the survey's ground is one foot over the seated base
}

test("Swartz Hall's roofs follow the 2021 survey", () => {
  // Median first returns: ridges, slopes, the tower deck and the flat blocks.
  for (const [a, n, h] of [[-10, -7, 58], [-10, -16, 50], [2, 2, 49], [70, -7, 58], [98, 2, 50], [70, 5, 50], [70, -19, 50], [30, -7, 74], [130, -2.7, 37], [130, 8, 27],
    [134, -13, 29], [-62, -5.4, 37], [-62, -16, 28], [-62, 17, 17], [-82, 35, 29], [-114, 50, 54], [-122, 50, 46], [-106, 50, 49], [-106, -7, 55], [-34, 17, 41], [98, 17, 38]])
    assert.ok(Math.abs(roofAt(a, n) - h) < 1.3, [a, n, roofAt(a, n), h].join());
});

test("Every roof stays on the City outline", () => {
  const ring = b[3][0][0], edge = ([x, y]) => {
    let best = Infinity;
    for (let i = 0; i < ring.length; i += 2) {
      const j = (i + 2) % ring.length, [ax, ay, bx, by] = [ring[i], ring[i + 1], ring[j], ring[j + 1]].map((v) => v / 10);
      const k = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2 || 1)));
      best = Math.min(best, Math.hypot(ax + k * (bx - ax) - x, ay + k * (by - ay) - y));
    }
    return best;
  };
  for (const { name, corners } of roofs) for (const [a, n] of corners) {
    const p = world(a, n);
    assert.ok(insidePolygon(b[3][0], 10 * p[0], 10 * p[1]) || edge(p) < 3, [name, a, n].join());
  }
  for (const [k, v] of [[1, 80], [3, []], [5, []], [6, ["2030-01-01", 90, "id", "E-2", 80]]]) assert.equal(study.fittedFallback(b.with(k, v)), undefined);
});

test("The drawing is finite, bounded and lighter from far away", () => {
  // The west wall of the north range, seen from the lawn.
  const [X, Y] = world(86.8, 12.2), count = [];
  for (const [dist, mobile] of [[40, false], [300, false], [500, false], [40, true]]) {
    const ops = [], f = { row: 9690, front: true, X, Y, u: -A, v: -N, w: 41.4, dist, mobile, fine: dist < 195, rise: () => 0 };
    const p = Object.fromEntries(["box", "glass", "form", "sign", "column"].map((k) => [k, (...a) => ops.push([k, ...a])]));
    assert.equal(drawSwartz(f, p), true);
    for (const [op, ...a] of ops) {
      assert.ok(a.flat(3).every((v) => typeof v !== "number" || Number.isFinite(v)), op);
      if (op === "box") assert.ok(a[3] > 0.001 && a[4] > 0.001 && a[5] > 0.001);
    }
    assert.ok(ops.length > 100 && ops.length < 12000, String(ops.length));
    count.push(ops.length);
  }
  assert.ok(count[2] < count[1] && count[1] < count[0], count.join());
  assert.equal(drawSwartz({ row: 1, front: true }, {}), false);
  assert.equal(drawSwartz({ row: 9690, front: false }, {}), true);
});
