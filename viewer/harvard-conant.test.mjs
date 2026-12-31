import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { bows, chimneys, conant, curve, depth, drawConant, eave, inset, length, side } from "./neighborhood-harvard-conant.mjs";

const read = (name) => readFileSync(new URL("../walk/" + name, import.meta.url));
const b = JSON.parse(gunzipSync(read("sites.dat"))).B.find((r) => r[4] === 9497), study = conant[9497];
const t = (184.5 * Math.PI) / 180, S = [Math.sin(t), Math.cos(t)], E = [S[1], -S[0]];
const local = (x, y) => [(x + 1170.03) * S[0] + (y - 624.06) * S[1], (x + 1170.03) * E[0] + (y - 624.06) * E[1]];

const raw = read(`tiles/${b[6][3]}.bin`), at = [raw.buffer, raw.byteOffset, raw.length / 4];
const int = new Uint32Array(...at), num = new Float32Array(...at), base = 20.09;
let shape;
for (let n = 0, i = 1; n < int[0]; n++) {
  const s = i + 4 + int[i + 2] * 3, e = s + int[i + 3] * 3;
  if (int[i] === 9497) shape = { vertices: num.slice(i + 4, s), index: int.slice(s, e) };
  i = e;
}
const before = structuredClone(shape), next = study.displayShape(shape, { base });
const triangles = ({ vertices, index }) => Array.from({ length: index.length / 3 }, (_, i) => [0, 1, 2].map((k) => {
  const [x, y, h] = vertices.slice(3 * index[3 * i + k], 3 * index[3 * i + k] + 3);
  return [...local(x, y), h - base];
}));

test("Conant keeps its City record and leaves other surveys alone", () => {
  assert.deepEqual([study.id, study.sourceHeight, study.sourceDate, study.sourcePeak], [b[0], b[1], b[6][0], b[6][4]]);
  assert.deepEqual(shape, before);
  const other = { ...shape, index: shape.index.slice(3) };
  assert.equal(study.displayShape(other, { base }), other);
});

test("The curved sides follow the City outline", () => {
  const ring = b[3].flat(Infinity), points = ring.flatMap((x, i) => (i % 2 ? [] : [local(x / 10, ring[i + 1] / 10)]));
  for (const [back, list] of [[false, bows.front], [true, bows.back]]) {
    const { r, c } = curve[back ? "back" : "front"], half = Math.sqrt(r ** 2 - c ** 2);
    for (const x of list) {
      // Measure each bow from the flat wall at its two ends.
      const arc = points.filter(([s, n]) => Math.abs(s - x) < 9 && (back ? n < -depth + 1 : n > -1)).map(([s, n]) => [s, back ? -depth - n : n]).sort((a, b) => a[0] - b[0]);
      const [first, last] = [arc[0], arc.at(-1)], peak = Math.max(...arc.map((q) => q[1]));
      assert.ok(arc.length > 10);
      assert.ok(Math.abs((first[0] + last[0]) / 2 - x) < 0.4, `middle ${x}`);
      assert.ok(Math.abs((last[0] - first[0]) / 2 - half) < 0.5, `half width ${x}`);
      assert.ok(Math.abs(peak - (first[1] + last[1]) / 2 - (r - c)) < 0.45, `depth ${x}`);
    }
  }
});

test("Walls stand inside the eaves and the roof stays as surveyed", () => {
  const upright = triangles(next).filter((q) => q.some((p) => Math.abs(p[2] - q[0][2]) > 30) && q.every((p) => p[2] < eave + 1));
  assert.ok(upright.length > 80);
  for (const tri of upright) for (const [s, n] of tri) {
    assert.ok(s > inset - 0.1 && s < length - inset + 0.1);
    const bow = (list, m, { r, c }) => list.some((x) => Math.hypot(s - x, m + c) < r - inset + 0.05);
    assert.ok(n < 0.05 - inset || bow(bows.front, n, curve.front), [s, n].join());
    assert.ok(n > inset - depth - 0.05 || bow(bows.back, -depth - n, curve.back), [s, n].join());
  }
  const roof = (list) => list.filter((q) => q.every((p) => p[2] > eave - 0.05)).length;
  assert.equal(roof(triangles(next)), roof(triangles(before)));
  assert.ok(next.vertices.every(Number.isFinite));
  for (const back of [false, true]) assert.equal(side(back, inset).length, 9);
});

test("Eleven chimneys match the model and the twelfth is drawn", () => {
  const top = triangles(before).flat().filter((q) => q[2] > 68);
  const found = chimneys.filter(([s, n]) => top.some((q) => Math.hypot(q[0] - s, q[1] - n) < 3.4));
  assert.equal(chimneys.length, 12);
  assert.deepEqual(chimneys.filter((q) => !found.includes(q)), [[165.2, -11.7]]);
});

test("The drawing is finite, bounded and lighter from far away", () => {
  const count = [];
  for (const [dist, mobile] of [[40, false], [250, false], [420, false], [40, true]]) {
    const ops = [], f = { row: 9497, front: true, X: -1170.03, Y: 624.06, u: S[0], v: S[1], w: length, dist, mobile, fine: dist < 195, rise: () => 0 };
    const p = Object.fromEntries(["box", "glass", "form", "sign", "column"].map((k) => [k, (...a) => ops.push([k, ...a])]));
    assert.equal(drawConant(f, p), true);
    for (const [op, ...a] of ops) {
      assert.ok(a.flat(3).every((v) => typeof v !== "number" || Number.isFinite(v)), op);
      if (op === "box") assert.ok(a[3] > 0.001 && a[4] > 0.001 && a[5] > 0.001);
    }
    assert.ok(ops.length > 100 && ops.length < 12000, String(ops.length));
    count.push(ops.length);
  }
  assert.ok(count[2] < count[1] && count[1] < count[0], count.join());
  assert.equal(drawConant({ row: 1, front: true }, {}), false);
  assert.equal(drawConant({ row: 9497, front: false }, {}), true);
});
