import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { chemical, drawChemical, levels, numerals, outline } from "./neighborhood-east-chemical.mjs";

const read = (name) => readFileSync(new URL("../walk/" + name, import.meta.url));
const row = 4021, study = chemical[row], b = JSON.parse(gunzipSync(read("sites.dat"))).B.find((r) => r[4] === row);
const center = [-850, -6665], t = (173.4 * Math.PI) / 180, S = [Math.sin(t), Math.cos(t)];

function survey() {
  const raw = read(`tiles/${b[6][3]}.bin`), at = [raw.buffer, raw.byteOffset, raw.length / 4];
  const int = new Uint32Array(...at), num = new Float32Array(...at);
  for (let n = 0, i = 1; n < int[0]; n++) {
    const s = i + 4 + int[i + 2] * 3, e = s + int[i + 3] * 3;
    if (int[i] === row) return { floor: num[i + 1], vertices: num.slice(i + 4, s), index: int.slice(s, e) };
    i = e;
  }
}
const points = (v, base) => Array.from({ length: v.length / 3 }, (_, i) => {
  const X = v[3 * i] - center[0], Y = v[3 * i + 1] - center[1];
  return [X * S[0] + Y * S[1], X * S[1] - Y * S[0], v[3 * i + 2] - base];
});

test("the B&B Chemical building keeps its City record and outline and only opens the canopy and lowers its roofs", () => {
  assert.deepEqual([study.id, study.sourceHeight, study.sourceDate, study.sourcePeak], [b[0], b[1], b[6][0], b[6][4]]);
  const shape = survey(), before = structuredClone(shape), base = shape.floor, next = study.displayShape(shape, { base });
  assert.deepEqual(shape, before);
  const old = points(shape.vertices, base), now = points(next.vertices, base);
  let moved = 0;
  old.forEach(([s, n, h], i) => {
    const [a, c, y] = now[i], away = Math.hypot(a - s, c - n);
    if (away > 0.01) { moved++; assert.ok(h < 18.6 && n > 37 && s > -38 && s < 30 && c < n, [s, n, h].join()); }
    assert.ok(y <= h + 0.01 && h - y < 7.5, String(h));
  });
  assert.equal(moved, 18);
  assert.ok(Math.abs(Math.max(...now.map((q) => q[2])) - 74) < 0.01);
  for (const [h] of levels) assert.ok(old.some((q) => Math.abs(q[2] - h) < 0.6), String(h));
  for (const s of [outline.north, outline.south]) assert.ok(now.some((q) => Math.hypot(q[0] - s, q[1] - outline.front) < 0.4), String(s));
  const other = { ...shape, index: shape.index.slice(3) };
  assert.equal(study.displayShape(other, { base }), other);
});

test("the B&B Chemical drawing is finite, bounded and lighter from far away", () => {
  assert.equal(numerals.length, 12);
  const count = [];
  for (const [dist, mobile] of [[40, false], [250, false], [420, false], [40, true]]) {
    const ops = [], f = { row, front: true, X: center[0], Y: center[1], u: S[0], v: S[1], w: 109.7, dist, mobile, fine: dist < 195 };
    const p = Object.fromEntries(["box", "glass", "form", "sign", "column"].map((k) => [k, (...a) => ops.push([k, ...a])]));
    assert.equal(drawChemical(f, p), true);
    for (const [op, ...a] of ops) {
      assert.ok(a.flat(3).every((v) => typeof v !== "number" || Number.isFinite(v)), op);
      if (op === "box") assert.ok(a[3] > 0 && a[4] > 0 && a[5] > 0);
    }
    count.push(ops.length);
  }
  assert.ok(count[0] < 12000 && count[0] > count[1] && count[1] > count[2], count.join());
  assert.equal(drawChemical({ row: 1 }), false);
});
