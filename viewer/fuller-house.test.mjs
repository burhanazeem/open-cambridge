import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { drawFuller, floors, fuller, house, lean, porch } from "./neighborhood-east-fuller.mjs";

const read = (name) => readFileSync(new URL("../walk/" + name, import.meta.url));
const row = 17482, study = fuller[row], b = JSON.parse(gunzipSync(read("sites.dat"))).B.find((r) => r[4] === row);
const center = [3962, -4856], t = (15.8 * Math.PI) / 180, S = [Math.sin(t), Math.cos(t)];

function survey() {
  const raw = read(`tiles/${b[6][3]}.bin`), at = [raw.buffer, raw.byteOffset, raw.length / 4];
  const int = new Uint32Array(...at), num = new Float32Array(...at);
  for (let n = 0, i = 1; n < int[0]; n++) {
    const s = i + 4 + int[i + 2] * 3, e = s + int[i + 3] * 3;
    if (int[i] === row) return { floor: num[i + 1], vertices: num.slice(i + 4, s), index: int.slice(s, e) };
    i = e;
  }
}
const points = (shape) => Array.from({ length: shape.vertices.length / 3 }, (_, i) => {
  const X = shape.vertices[3 * i] - center[0], Y = shape.vertices[3 * i + 1] - center[1];
  return [X * S[0] + Y * S[1], X * S[1] - Y * S[0], shape.vertices[3 * i + 2] - shape.floor];
});

test("the Margaret Fuller House keeps its City record and opens only the porch", () => {
  assert.deepEqual([study.id, study.sourceHeight, study.sourceDate, study.sourcePeak], [b[0], b[1], b[6][0], b[6][4]]);
  const shape = survey(), before = structuredClone(shape), next = study.displayShape(shape);
  assert.deepEqual(shape, before);
  const old = points(shape), now = points({ ...next, floor: shape.floor });
  const moved = old.filter((q, i) => Math.hypot(q[0] - now[i][0], q[1] - now[i][1]) > 0.01);
  assert.ok(moved.length >= 4);
  for (const [s, n, h] of moved) assert.ok(Math.abs(n - porch.n) < 0.3 && s > porch.from - 0.3 && s < porch.to + 0.3 && h < porch.top + 0.1);
  assert.ok(!now.some((q) => q[1] > 14 && q[1] < 15.5 && q[0] > -4 && q[0] < 5));
  const has = (s, n, h) => now.some((q) => Math.hypot(q[0] - s, q[1] - n) < 0.3 && Math.abs(q[2] - h) < 0.3);
  for (const s of [house.from, house.to]) for (const n of [house.front, house.back]) assert.ok(has(s, n, house.eave), [s, n].join());
  for (const s of [lean.from, lean.to]) assert.ok(has(s, lean.back, lean.low));
  const other = { ...shape, index: shape.index.slice(3) };
  assert.equal(study.displayShape(other), other);
  for (let i = 1; i < floors.length; i++) assert.ok(floors[i][0] > floors[i - 1][0] + floors[i - 1][1] + 2);
});

test("the Margaret Fuller House drawing is finite, bounded and lighter from far away", () => {
  const count = [];
  for (const [dist, mobile] of [[40, false], [250, false], [420, false], [40, true]]) {
    const ops = [], f = { row, front: true, X: center[0], Y: center[1], u: S[0], v: S[1], w: 18.3, dist, mobile, fine: dist < 195 };
    const p = Object.fromEntries(["box", "glass", "form", "sign", "column"].map((k) => [k, (...a) => ops.push([k, ...a])]));
    assert.equal(drawFuller(f, p), true);
    for (const [op, ...a] of ops) {
      assert.ok(a.flat(3).every((v) => typeof v !== "number" || Number.isFinite(v)), op);
      if (op === "box") assert.ok(a[3] > 0 && a[4] > 0 && a[5] > 0);
    }
    count.push(ops.length);
  }
  assert.ok(count[0] < 12000 && count[0] > count[1] && count[1] > count[2], count.join());
  assert.equal(drawFuller({ row: 1 }), false);
});
