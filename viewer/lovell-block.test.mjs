import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { isAvenueStudy } from "./avenue.mjs";
import { districtStudy } from "./districts.mjs";
import { billboard, corners, drawLovell, eaves, lovell } from "./neighborhood-lovell-block.mjs";

const read = (name) => readFileSync(new URL("../walk/" + name, import.meta.url));
const row = 11834, study = lovell[row], b = JSON.parse(gunzipSync(read("sites.dat"))).B.find((r) => r[4] === row);
const center = [-1907.6, 3580.4], t = (167.7 * Math.PI) / 180, S = [Math.sin(t), Math.cos(t)];

test("the Lovell Block keeps its City record and its own drawing on the avenue", () => {
  assert.deepEqual([study.id, study.sourceHeight, study.sourceDate, study.sourcePeak], [b[0], b[1], b[6][0], b[6][4]]);
  const site = Object.assign([...b], { address: "1853 Massachusetts Ave", use: "Commercial" });
  assert.equal(isAvenueStudy(site), false);
  assert.equal(districtStudy(site), study);
  // Another building on this row falls back to the avenue's storefronts.
  assert.equal(isAvenueStudy(Object.assign([...site], { 0: "other", address: site.address, use: site.use })), true);
});

test("the Lovell Block's corners and eaves match the City model", () => {
  const raw = read(`tiles/${b[6][3]}.bin`), at = [raw.buffer, raw.byteOffset, raw.length / 4];
  const int = new Uint32Array(...at), num = new Float32Array(...at), points = [];
  for (let n = 0, i = 1; n < int[0]; n++) {
    const s = i + 4 + int[i + 2] * 3, e = s + int[i + 3] * 3;
    if (int[i] === row) for (let k = i + 4; k < s; k += 3) {
      const X = num[k] - center[0], Y = num[k + 1] - center[1];
      points.push([X * S[0] + Y * S[1], X * S[1] - Y * S[0], num[k + 2] - num[i + 1]]);
    }
    i = e;
  }
  for (const [name, [s, n]] of Object.entries(corners)) {
    const h = n > 0 ? eaves.front : eaves.back;
    assert.ok(points.some((q) => Math.hypot(q[0] - s, q[1] - n) < 0.35 && Math.abs(q[2] - h) < 0.2), name);
  }
  assert.ok(billboard.s > corners.nw[0] && billboard.n[0] > corners.ne[1] && billboard.n[1] < corners.nw[1]);
});

test("the Lovell Block's drawing is finite, bounded and lighter from far away", () => {
  const count = [];
  for (const [dist, mobile] of [[40, false], [250, false], [420, false], [40, true]]) {
    const ops = [], f = { row, front: true, X: center[0], Y: center[1], u: S[0], v: S[1], w: 70, dist, mobile, fine: dist < 195 };
    const p = Object.fromEntries(["box", "glass", "form", "sign", "column"].map((k) => [k, (...a) => ops.push([k, ...a])]));
    assert.equal(drawLovell(f, p), true);
    for (const [op, ...a] of ops) {
      assert.ok(a.flat(3).every((v) => typeof v !== "number" || Number.isFinite(v)), op);
      if (op === "box") assert.ok(a[3] > 0 && a[4] > 0 && a[5] > 0);
    }
    count.push(ops.length);
  }
  assert.ok(count[0] < 12000 && count[0] > count[1] && count[1] > count[2], count.join());
  assert.equal(drawLovell({ row: 1 }), false);
});
