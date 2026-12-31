import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { carhouse, corners, doors, drawCarhouse, skylights } from "./neighborhood-carhouse.mjs";

const read = (name) => readFileSync(new URL("../walk/" + name, import.meta.url));
const row = 13555, study = carhouse[row], b = JSON.parse(gunzipSync(read("sites.dat"))).B.find((r) => r[4] === row);
const center = [-4559, 6928], t = (140.2 * Math.PI) / 180, S = [Math.sin(t), Math.cos(t)];

test("the North Cambridge carhouse keeps its City record, corners and skylights", () => {
  assert.deepEqual([study.id, study.sourceHeight, study.sourceDate, study.sourcePeak], [b[0], b[1], b[6][0], b[6][4]]);
  assert.equal(study.displayShape, undefined);
  const raw = read(`tiles/${b[6][3]}.bin`), at = [raw.buffer, raw.byteOffset, raw.length / 4];
  const int = new Uint32Array(...at), num = new Float32Array(...at), points = [];
  for (let n = 0, i = 1; n < int[0]; n++) {
    const s = i + 4 + int[i + 2] * 3, e = s + int[i + 3] * 3;
    if (int[i] === row) for (let k = i + 4; k < s; k += 3) {
      const X = num[k] - center[0], Y = num[k + 1] - center[1];
      points.push([X * S[0] + Y * S[1], X * S[1] - Y * S[0]]);
    }
    i = e;
  }
  for (const [s, n] of corners) assert.ok(points.some((q) => Math.hypot(q[0] - s, q[1] - n) < 0.4), [s, n].join());
  for (const s of skylights.at) for (const run of skylights.runs) for (const n of run) {
    assert.ok(points.some((q) => Math.hypot(q[0] - s, q[1] - n) < 1.1), [s, n].join());
  }
  // Five doors fit on the front without touching.
  doors.at.forEach((x, i) => assert.ok(x - doors.w / 2 > (i ? doors.at[i - 1] + doors.w / 2 + 3 : 18) && x + doors.w / 2 < 127));
});

test("the North Cambridge carhouse drawing is finite, bounded and lighter from far away", () => {
  const count = [];
  for (const [dist, mobile] of [[40, false], [250, false], [420, false], [40, true]]) {
    const ops = [], f = { row, front: true, X: center[0], Y: center[1], u: S[0], v: S[1], w: 127.7, dist, mobile, fine: dist < 195 };
    const p = Object.fromEntries(["box", "glass", "form", "sign", "column"].map((k) => [k, (...a) => ops.push([k, ...a])]));
    assert.equal(drawCarhouse(f, p), true);
    for (const [op, ...a] of ops) {
      assert.ok(a.flat(3).every((v) => typeof v !== "number" || Number.isFinite(v)), op);
      if (op === "box") assert.ok(a[3] > 0 && a[4] > 0 && a[5] > 0);
    }
    count.push(ops.length);
  }
  assert.ok(count[0] < 12000 && count[0] > count[1] && count[1] > count[2], count.join());
  assert.equal(drawCarhouse({ row: 1 }), false);
});
