import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { chimneys, elmwood, elmwoodHouse, porch } from "./neighborhood-elmwood-house.mjs";

const read = (name) => readFileSync(new URL("../walk/" + name, import.meta.url));
const b = JSON.parse(gunzipSync(read("sites.dat"))).B.find((r) => r[4] === 7965), study = elmwood[7965];
const t = (16.4 * Math.PI) / 180, S = [Math.sin(t), Math.cos(t)], E = [S[1], -S[0]];
const local = (x, y) => [(x + 7103.1) * S[0] + (y + 979) * S[1], (x + 7103.1) * E[0] + (y + 979) * E[1]];

const raw = read(`tiles/${b[6][3]}.bin`);
const int = new Uint32Array(raw.buffer, raw.byteOffset, raw.length / 4), num = new Float32Array(raw.buffer, raw.byteOffset, raw.length / 4);
let shape;
for (let n = 0, i = 1; n < int[0]; n++) {
  const s = i + 4 + int[i + 2] * 3, e = s + int[i + 3] * 3;
  if (int[i] === 7965) shape = { floor: num[i + 1], vertices: num.slice(i + 4, s), index: int.slice(s, e) };
  i = e;
}
const base = shape.vertices.reduce((m, v, i) => (i % 3 === 2 ? Math.min(m, v) : m), Infinity);
const before = structuredClone(shape), next = study.displayShape(shape, { base });
const triangles = ({ vertices, index }) => Array.from({ length: index.length / 3 }, (_, i) => [0, 1, 2].map((k) => {
  const [x, y, h] = vertices.slice(3 * index[3 * i + k], 3 * index[3 * i + k] + 3);
  return [...local(x, y), h - base];
}));

test("Elmwood keeps its City record and leaves other surveys alone", () => {
  assert.deepEqual([study.id, study.sourceHeight, study.sourceDate, study.sourcePeak], [b[0], b[1], b[6][0], b[6][4]]);
  assert.deepEqual(shape, before);
  assert.equal(study.keepAutomatic, true, "the garage and stable depend on this lot");
  const other = { ...shape, index: shape.index.slice(3) };
  assert.equal(study.displayShape(other, { base }), other);
});

test("The porch opens and the low roofs drop to the surveyed level", () => {
  // No wall crosses the porch between its floor and ceiling.
  const [a, A] = porch.s, [m, M] = porch.n;
  for (const tri of triangles(next)) {
    if (tri.every((q) => q[2] < 0.1)) continue; // the underside, at the ground
    const s = tri.reduce((v, q) => v + q[0], 0) / 3, n = tri.reduce((v, q) => v + q[1], 0) / 3;
    if (s > a + 0.3 && n > m + 0.3 && n < M + 0.4 && s < A + 0.4) assert.ok(tri.every((q) => q[2] > porch.soffit - 0.1), [s, n].join());
  }
  // Median lidar returns: 16.2 ft on both railed roofs.
  const tops = triangles(next).filter((tri) => tri.every((q) => Math.abs(q[2] - tri[0][2]) < 0.05 && q[2] > 10 && q[2] < 25)).flat();
  assert.ok(tops.some(([s, n]) => s > 58 && n > -3) && tops.some(([s]) => s < -20));
  for (const [s, n, h] of tops) if ((s > 51.5 && n > -41) || s < 13) assert.ok(Math.abs(h - 16.3) < 0.3 || Math.abs(h - porch.soffit) < 0.1, [s, n, h].join());
  // The main walls and hipped roof stay as surveyed.
  const main = (list) => list.filter((tri) => tri.every((q) => q[2] > 35 && q[2] < 48)).length;
  assert.equal(main(triangles(next)), main(triangles(before)));
  assert.ok(next.vertices.every(Number.isFinite));
});

test("Drawn chimneys cover the City's two stacks", () => {
  const top = triangles(before).flat().filter((q) => q[2] > 51);
  for (const [n, s] of chimneys) assert.ok(top.filter((q) => Math.abs(q[0] - s) < 2.61 && Math.abs(q[1] - n) < 2.61).length >= 4, [n, s].join());
});

test("The drawing is finite, bounded and lighter from far away", () => {
  const count = [];
  for (const [dist, mobile] of [[40, false], [250, false], [420, false], [40, true]]) {
    const ops = [], f = { row: 7965, front: true, X: -7103.1, Y: -979, u: S[0], v: S[1], w: 51.1, dist, mobile, fine: dist < 195, rise: () => 0 };
    const p = Object.fromEntries(["box", "glass", "form", "sign", "column"].map((k) => [k, (...a) => ops.push([k, ...a])]));
    assert.equal(elmwoodHouse(f, p), true);
    for (const [op, ...a] of ops) {
      assert.ok(a.flat(3).every((v) => typeof v !== "number" || Number.isFinite(v)), op);
      if (op === "box") assert.ok(a[3] > 0.001 && a[4] > 0.001 && a[5] > 0.001);
    }
    assert.ok(ops.length > 100 && ops.length < 12000, String(ops.length));
    count.push(ops.length);
  }
  assert.ok(count[2] < count[1] && count[1] < count[0], count.join());
  assert.equal(elmwoodHouse({ row: 1, front: true }, {}), false);
  assert.equal(elmwoodHouse({ row: 7965, front: false }, {}), true);
});
