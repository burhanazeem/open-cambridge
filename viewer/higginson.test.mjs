import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { dormers, drawHigginson, front, higginson, left, porch, stair } from "./neighborhood-higginson.mjs";

const read = (name) => readFileSync(new URL("../walk/" + name, import.meta.url));
const row = 9814, study = higginson[row], b = JSON.parse(gunzipSync(read("sites.dat"))).B.find((r) => r[4] === row);
const center = [-4890, 985], t = (20.6 * Math.PI) / 180, S = [Math.sin(t), Math.cos(t)], E = [S[1], -S[0]];

function corners() {
  const raw = read(`tiles/${b[6][3]}.bin`), at = [raw.buffer, raw.byteOffset, raw.length / 4];
  const int = new Uint32Array(...at), num = new Float32Array(...at);
  for (let n = 0, i = 1; n < int[0]; n++) {
    const s = i + 4 + int[i + 2] * 3, e = s + int[i + 3] * 3;
    if (int[i] === row) return Array.from({ length: int[i + 2] }, (_, k) => {
      const X = num[i + 4 + 3 * k] - center[0], Y = num[i + 5 + 3 * k] - center[1];
      return [X * S[0] + Y * S[1], X * E[0] + Y * E[1], num[i + 6 + 3 * k] - num[i + 1]];
    });
    i = e;
  }
}
const pen = (ops) => Object.fromEntries(["box", "glass", "form", "sign", "column"].map((k) => [k, (...a) => ops.push([k, ...a])]));

test("the Higginson House keeps its City record and drawn walls meet the City model", () => {
  assert.deepEqual([study.id, study.sourceHeight, study.sourceDate, study.sourcePeak], [b[0], b[1], b[6][0], b[6][4]]);
  const mesh = corners(), has = (s, n) => mesh.some((q) => Math.hypot(q[0] - s, q[1] - n) < 0.35);
  const spots = [[front.from, front.n], [front.to, front.n], [left.from, left.n], [left.to, left.n], [stair.s, stair.from], [stair.s, stair.to], ...dormers.flat().map((n) => [15.1, n])];
  for (const [s, n] of spots) assert.ok(has(s, n), [s, n].join());
  assert.ok(mesh.some((q) => Math.hypot(q[0] - front.ridge[0], q[1] - front.n, q[2] - front.ridge[1]) < 0.35));
});

test("the corner porch opens to the street and garden, and nothing else does", () => {
  const recess = (from, to) => {
    const w = Math.hypot(to[0] - from[0], to[1] - from[1]), d = [(to[0] - from[0]) / w, (to[1] - from[1]) / w];
    const f = { row, X: center[0] + from[0] * S[0] + from[1] * E[0], Y: center[1] + from[0] * S[1] + from[1] * E[1], u: d[0] * S[0] + d[1] * E[0], v: d[0] * S[1] + d[1] * E[1], w, dist: 40 };
    assert.equal(drawHigginson(f, pen([])), true);
    return f.recess;
  };
  assert.ok(recess([front.from, front.n], [front.to, front.n]));
  assert.ok(recess([front.to, front.n], [front.to, stair.from]));
  assert.ok(!recess([left.from, left.n], [left.to, left.n]));
  assert.ok(!recess([stair.s, stair.from], [stair.s, stair.to]));
  assert.ok(!recess([front.to, stair.to], [front.to, -59.6]));
  assert.ok(porch.from > front.from && porch.head > porch.floor);
});

test("the Higginson drawing is finite, bounded and lighter from far away", () => {
  const count = [];
  for (const [dist, mobile] of [[40, false], [250, false], [420, false], [40, true]]) {
    const ops = [];
    assert.equal(drawHigginson({ row, front: true, X: center[0], Y: center[1], u: S[0], v: S[1], w: 10.4, dist, mobile, fine: dist < 195 }, pen(ops)), true);
    for (const [op, ...a] of ops) {
      assert.ok(a.flat(3).every((v) => typeof v !== "number" || Number.isFinite(v)), op);
      if (op === "box") assert.ok(a[3] > 0 && a[4] > 0 && a[5] > 0);
    }
    count.push(ops.length);
  }
  assert.ok(count[0] < 12000 && count[0] > count[1] && count[1] > count[2], count.join());
  assert.equal(drawHigginson({ row: 1 }), false);
});
