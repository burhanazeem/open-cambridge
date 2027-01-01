import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { drawSynagogue, front, synagogue, towers } from "./neighborhood-east-synagogue.mjs";

const read = (name) => readFileSync(new URL("../walk/" + name, import.meta.url));
const row = 15860, study = synagogue[row], b = JSON.parse(gunzipSync(read("sites.dat"))).B.find((r) => r[4] === row);
const center = [4252, -3180], t = (202.7 * Math.PI) / 180, S = [Math.sin(t), Math.cos(t)];

test("the Beth Israel study keeps its City record, gable and towers", () => {
  assert.deepEqual([study.id, study.sourceHeight, study.sourceDate, study.sourcePeak], [b[0], b[1], b[6][0], b[6][4]]);
  assert.equal(study.displayShape, undefined);
  const raw = read(`tiles/${b[6][3]}.bin`), at = [raw.buffer, raw.byteOffset, raw.length / 4];
  const int = new Uint32Array(...at), num = new Float32Array(...at), points = [];
  let floor;
  for (let n = 0, i = 1; n < int[0]; n++) {
    const s = i + 4 + int[i + 2] * 3, e = s + int[i + 3] * 3;
    if (int[i] === row) {
      floor = num[i + 1];
      for (let k = i + 4; k < s; k += 3) {
        const X = num[k] - center[0], Y = num[k + 1] - center[1];
        points.push([X * S[0] + Y * S[1], X * S[1] - Y * S[0], num[k + 2] - floor]);
      }
    }
    i = e;
  }
  const has = (s, n, h) => points.some((q) => Math.hypot(q[0] - s, q[1] - n) < 0.3 && Math.abs(q[2] - h) < 0.4);
  for (const { from, to, n, back, eave, peak } of towers) {
    for (const [s, d] of [[from, n], [to, n], [to, back], [from, back]]) assert.ok(has(s, d, eave), [s, d].join());
    assert.ok(has(...peak), peak.join());
  }
  assert.ok(has(front.from, front.n, front.eave) && has(front.to, front.n, front.eave) && has(2, front.n, front.ridge));
});

test("the Beth Israel drawing is finite, bounded and lighter from far away", () => {
  const count = [];
  for (const [dist, mobile] of [[40, false], [250, false], [420, false], [40, true]]) {
    const ops = [], f = { row, front: true, X: center[0], Y: center[1], u: S[0], v: S[1], w: 31.4, dist, mobile, fine: dist < 195 };
    const p = Object.fromEntries(["box", "glass", "form", "sign", "column"].map((k) => [k, (...a) => ops.push([k, ...a])]));
    assert.equal(drawSynagogue(f, p), true);
    for (const [op, ...a] of ops) {
      assert.ok(a.flat(3).every((v) => typeof v !== "number" || Number.isFinite(v)), op);
      if (op === "box") assert.ok(a[3] > 0 && a[4] > 0 && a[5] > 0);
    }
    count.push(ops.length);
  }
  assert.ok(count[0] < 12000 && count[0] > count[1] && count[1] > count[2], count.join());
  assert.equal(drawSynagogue({ row: 1 }), false);
});
