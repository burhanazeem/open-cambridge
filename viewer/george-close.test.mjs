import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { closeFactory, drawClose, floors, path, roofs, spacing } from "./neighborhood-east-close.mjs";

const read = (name) => readFileSync(new URL("../walk/" + name, import.meta.url));
const row = 14644, study = closeFactory[row], b = JSON.parse(gunzipSync(read("sites.dat"))).B.find((r) => r[4] === row);
const center = [4440, -3830], t = (117.8 * Math.PI) / 180, S = [Math.sin(t), Math.cos(t)];

test("the George Close Building keeps its City record, corners and roof heights", () => {
  assert.deepEqual([study.id, study.sourceHeight, study.sourceDate, study.sourcePeak], [b[0], b[1], b[6][0], b[6][4]]);
  assert.equal(study.displayShape, undefined);
  const raw = read(`tiles/${b[6][3]}.bin`), at = [raw.buffer, raw.byteOffset, raw.length / 4];
  const int = new Uint32Array(...at), num = new Float32Array(...at), points = [];
  for (let n = 0, i = 1; n < int[0]; n++) {
    const s = i + 4 + int[i + 2] * 3, e = s + int[i + 3] * 3;
    if (int[i] === row) for (let k = i + 4; k < s; k += 3) {
      const X = num[k] - center[0], Y = num[k + 1] - center[1];
      points.push([X * S[0] + Y * S[1], X * S[1] - Y * S[0], num[k + 2]]);
    }
    i = e;
  }
  for (const [s, n] of path) assert.ok(points.some((q) => Math.hypot(q[0] - s, q[1] - n) < 0.2), [s, n].join());
  const ground = Math.min(...points.map((q) => q[2])), heights = points.map((q) => q[2] - ground);
  for (const h of Object.values(roofs)) assert.ok(heights.some((q) => Math.abs(q - h) < 0.6), String(h));
  // Every floor clears the one below, and thirteen windows fit on Broadway.
  for (let i = 1; i < floors.length; i++) assert.ok(floors[i][0] > floors[i - 1][0] + floors[i - 1][1] + 3);
  assert.ok(floors[5][0] + floors[5][1] < roofs.main && 12 * spacing + 8 < path[1][0] - path[0][0]);
});

test("the George Close Building's drawing is finite, bounded and lighter from far away", () => {
  const count = [];
  for (const [dist, mobile] of [[40, false], [250, false], [420, false], [40, true]]) {
    const ops = [], f = { row, front: true, X: center[0], Y: center[1], u: S[0], v: S[1], w: 119.8, dist, mobile, fine: dist < 195 };
    const p = Object.fromEntries(["box", "glass", "form", "sign", "column"].map((k) => [k, (...a) => ops.push([k, ...a])]));
    assert.equal(drawClose(f, p), true);
    for (const [op, ...a] of ops) {
      assert.ok(a.flat(3).every((v) => typeof v !== "number" || Number.isFinite(v)), op);
      if (op === "box") assert.ok(a[3] > 0 && a[4] > 0 && a[5] > 0);
    }
    count.push(ops.length);
  }
  assert.ok(count[0] < 12000 && count[0] > count[1] && count[1] > count[2], count.join());
  assert.equal(drawClose({ row: 1 }), false);
});
