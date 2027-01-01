import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { conductors, drawConductors, levels, path } from "./neighborhood-harvard-conductors.mjs";

const read = (name) => readFileSync(new URL("../walk/" + name, import.meta.url));
const row = 16935, study = conductors[row], b = JSON.parse(gunzipSync(read("sites.dat"))).B.find((r) => r[4] === row);
const center = [-2766.5, -1918], t = (206 * Math.PI) / 180, S = [Math.sin(t), Math.cos(t)];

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

test("the Conductor's Building keeps its City record and outline and lowers only the near roof", () => {
  assert.deepEqual([study.id, study.sourceHeight, study.sourceDate, study.sourcePeak], [b[0], b[1], b[6][0], b[6][4]]);
  const shape = survey(), before = structuredClone(shape), base = shape.floor, next = study.displayShape(shape, { base });
  assert.deepEqual(shape, before);
  const old = points(shape.vertices, base), now = points(next.vertices, base);
  for (const [s, n] of path) assert.ok(old.some((q) => Math.hypot(q[0] - s, q[1] - n) < 0.15), [s, n].join());
  assert.ok(Math.abs(Math.max(...now.map((q) => q[2])) - levels.roof) < 0.01);
  // Walls face out and the roof faces up.
  for (let i = 0; i < next.index.length; i += 3) {
    const [a, c, d] = [0, 1, 2].map((k) => { const j = 3 * next.index[i + k]; return [...next.vertices.slice(j, j + 3)]; });
    const u = c.map((q, k) => q - a[k]), v = d.map((q, k) => q - a[k]);
    const normal = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const flat = Math.abs(normal[2]) > 1, out = normal[0] * (a[0] - center[0]) + normal[1] * (a[1] - center[1]);
    assert.ok(flat ? normal[2] > 0 : out > 0, String(i));
  }
  const other = { ...shape, index: shape.index.slice(3) };
  assert.equal(study.displayShape(other, { base }), other);
});

test("the Conductor's Building drawing is finite, bounded and lighter from far away", () => {
  const count = [];
  for (const [dist, mobile] of [[40, false], [250, false], [420, false], [40, true]]) {
    const ops = [], f = { row, front: true, X: center[0], Y: center[1], u: S[0], v: S[1], w: 105.7, dist, mobile, fine: dist < 195 };
    const p = Object.fromEntries(["box", "glass", "form", "sign", "column"].map((k) => [k, (...a) => ops.push([k, ...a])]));
    assert.equal(drawConductors(f, p), true);
    for (const [op, ...a] of ops) {
      assert.ok(a.flat(3).every((v) => typeof v !== "number" || Number.isFinite(v)), op);
      if (op === "box") assert.ok(a[3] > 0 && a[4] > 0 && a[5] > 0);
    }
    count.push(ops.length);
  }
  assert.ok(count[0] < 12000 && count[0] > count[1] && count[1] > count[2], count.join());
  assert.equal(drawConductors({ row: 1 }), false);
});
