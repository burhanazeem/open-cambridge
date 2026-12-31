import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { chimneys, columns, curves, hastingsHouse, middle, oliverHastings, side } from "./neighborhood-oliver-hastings.mjs";

const read = (name) => readFileSync(new URL("../walk/" + name, import.meta.url));
const b = JSON.parse(gunzipSync(read("sites.dat"))).B.find((r) => r[4] === 8507), study = oliverHastings[8507];
const t = (107.5 * Math.PI) / 180, S = [Math.sin(t), Math.cos(t)], E = [S[1], -S[0]];
const local = (x, y) => [(x + 3759.8) * S[0] + (y + 471.3) * S[1], (x + 3759.8) * E[0] + (y + 471.3) * E[1]];

const raw = read(`tiles/${b[6][3]}.bin`), at = [raw.buffer, raw.byteOffset, raw.length / 4];
const int = new Uint32Array(...at), num = new Float32Array(...at);
let shape;
for (let n = 0, i = 1; n < int[0]; n++) {
  const s = i + 4 + int[i + 2] * 3, e = s + int[i + 3] * 3;
  if (int[i] === 8507) shape = { vertices: num.slice(i + 4, s), index: int.slice(s, e) };
  i = e;
}
const base = shape.vertices.reduce((m, v, i) => (i % 3 === 2 ? Math.min(m, v) : m), Infinity);
const before = structuredClone(shape), next = study.displayShape(shape, { base });
const triangles = ({ vertices, index }) => Array.from({ length: index.length / 3 }, (_, i) => [0, 1, 2].map((k) => {
  const [x, y, h] = vertices.slice(3 * index[3 * i + k], 3 * index[3 * i + k] + 3);
  return [...local(x, y), h - base];
}));

test("The house keeps its records and leaves other surveys alone", () => {
  assert.deepEqual([study.id, study.sourceHeight, study.sourceDate, study.sourcePeak, study.recorded], [b[0], b[1], b[6][0], b[6][4], b[9].name]);
  assert.deepEqual(shape, before);
  const other = { ...shape, index: shape.index.slice(3) };
  assert.equal(study.displayShape(other, { base }), other);
});

test("Both porches open below their roofs", () => {
  const upright = triangles(next).filter((q) => q.some((p) => Math.abs(p[2] - q[0][2]) > 8));
  // Nothing in front of the bow, which stands behind all four columns.
  const { r, c } = curves.bow, out = (s, n) => Math.hypot(s - middle, n + c) - r;
  for (const tri of upright) for (const [s, n] of tri) if (n > 0.3 && s > 17 && s < 36) assert.ok(out(s, n) < 0.05, [s, n].join());
  const ring = curves.porch.r - 0.95;
  for (const x of columns) assert.ok(out(middle + x, Math.sqrt(ring ** 2 - x ** 2) - curves.porch.c) > 0.9, String(x));
  const { s: [, edge], n: [back, front], soffit } = side;
  for (const tri of upright) assert.ok(!tri.every(([s, n, h]) => h < 17 && s > 49.6 && ((Math.abs(s - edge) < 0.4 && n > back - 0.4) || Math.abs(n - front) < 0.4)), "east porch");
  assert.ok(soffit > 13);
  assert.ok(next.vertices.every(Number.isFinite));
});

test("The bow's roof follows the City outline and the chimneys its model", () => {
  const points = triangles(before).flat(), { r, c } = curves.roof;
  const outline = b[3].flat(Infinity), ring = outline.flatMap((x, i) => (i % 2 ? [] : [local(x / 10, outline[i + 1] / 10)]));
  const rim = ring.filter(([s, n]) => n > 1 && s > 17 && s < 36);
  assert.ok(rim.length > 6);
  for (const [s, n] of rim) assert.ok(Math.abs(Math.hypot(s - middle, n + c) - r) < 0.1, [s, n].join());
  const top = points.filter((q) => q[2] > 41);
  for (const [s, n, w, d] of chimneys) assert.ok(top.filter((q) => Math.abs(q[0] - s) < w / 2 + 0.25 && Math.abs(q[1] - n) < d / 2 + 0.25).length >= 4, [s, n].join());
});

test("The drawing is finite, bounded and lighter from far away", () => {
  const count = [];
  for (const [dist, mobile] of [[40, false], [250, false], [420, false], [40, true]]) {
    const ops = [], f = { row: 8507, front: true, X: -3759.8, Y: -471.3, u: S[0], v: S[1], w: 49.9, dist, mobile, fine: dist < 195, rise: () => 0 };
    const p = Object.fromEntries(["box", "glass", "form", "sign", "column"].map((k) => [k, (...a) => ops.push([k, ...a])]));
    assert.equal(hastingsHouse(f, p), true);
    for (const [op, ...a] of ops) {
      assert.ok(a.flat(3).every((v) => typeof v !== "number" || Number.isFinite(v)), op);
      if (op === "box") assert.ok(a[3] > 0.001 && a[4] > 0.001 && a[5] > 0.001);
    }
    assert.ok(ops.length > 100 && ops.length < 12000, String(ops.length));
    count.push(ops.length);
  }
  assert.ok(count[2] < count[1] && count[1] < count[0], count.join());
  assert.equal(hastingsHouse({ row: 1, front: true }, {}), false);
  assert.equal(hastingsHouse({ row: 8507, front: false }, {}), true);
});
