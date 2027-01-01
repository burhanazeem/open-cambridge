import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { bay, dodge, drawDodge, front, porch, posts, turret } from "./neighborhood-edward-dodge.mjs";

const read = (name) => readFileSync(new URL("../walk/" + name, import.meta.url));
const row = 9551, study = dodge[row], b = JSON.parse(gunzipSync(read("sites.dat"))).B.find((r) => r[4] === row);
const center = [-5050, 667], t = (153 * Math.PI) / 180, S = [Math.sin(t), Math.cos(t)], E = [S[1], -S[0]];

function survey() {
  const raw = read(`tiles/${b[6][3]}.bin`), at = [raw.buffer, raw.byteOffset, raw.length / 4];
  const int = new Uint32Array(...at), num = new Float32Array(...at);
  for (let n = 0, i = 1; n < int[0]; n++) {
    const s = i + 4 + int[i + 2] * 3, e = s + int[i + 3] * 3;
    if (int[i] === row) return { floor: num[i + 1], vertices: num.slice(i + 4, s), index: int.slice(s, e) };
    i = e;
  }
}
const local = ({ vertices: v, floor }) => Array.from({ length: v.length / 3 }, (_, k) => {
  const X = v[3 * k] - center[0], Y = v[3 * k + 1] - center[1];
  return [X * S[0] + Y * S[1], X * E[0] + Y * E[1], v[3 * k + 2] - floor];
});
const pen = (ops) => Object.fromEntries(["box", "glass", "form", "sign", "column"].map((k) => [k, (...a) => ops.push([k, ...a])]));

test("the Dodge House keeps its City record and drawn walls meet the City model", () => {
  assert.deepEqual([study.id, study.sourceHeight, study.sourceDate, study.sourcePeak], [b[0], b[1], b[6][0], b[6][4]]);
  const mesh = local(survey()), has = (s, n) => mesh.some((q) => Math.hypot(q[0] - s, q[1] - n) < 0.35);
  for (const [s, n] of [...turret, [porch.from, porch.n], [porch.to, porch.n], [front.from, front.n], [bay.from, bay.n], [bay.to, bay.n]]) assert.ok(has(s, n), [s, n].join());
  assert.ok(posts[0] > porch.from && posts.at(-1) < porch.to);
});

test("only the two roof corners over the bay move, and only upward", () => {
  const shape = survey(), before = local(shape), after = local(study.displayShape(shape));
  const moved = before.flatMap((q, i) => (Math.abs(after[i][2] - q[2]) > 0.01 ? [after[i]] : []));
  assert.equal(moved.length, 2);
  for (const q of moved) assert.ok(Math.abs(q[2] - front.eave) < 0.15 && Math.abs(q[1] - bay.n) < 0.2);
  assert.ok(before.every((q, i) => Math.hypot(q[0] - after[i][0], q[1] - after[i][1]) < 1e-6));
  const other = { ...shape, index: shape.index.slice(3) };
  assert.equal(study.displayShape(other), other);
});

test("the porch front and end open, and nothing else does", () => {
  const opened = (from, to) => {
    const w = Math.hypot(to[0] - from[0], to[1] - from[1]), d = [(to[0] - from[0]) / w, (to[1] - from[1]) / w];
    const f = { row, X: center[0] + from[0] * S[0] + from[1] * E[0], Y: center[1] + from[0] * S[1] + from[1] * E[1], u: d[0] * S[0] + d[1] * E[0], v: d[0] * S[1] + d[1] * E[1], w, dist: 40 };
    assert.equal(drawDodge(f, pen([])), true);
    return !!f.recess;
  };
  assert.ok(opened([porch.from, porch.n], [porch.to, porch.n]) && opened([porch.from, front.n], [porch.from, porch.n]));
  for (let i = 1; i < turret.length; i++) assert.ok(!opened(turret[i - 1], turret[i]));
  assert.ok(!opened([front.from, front.n], [porch.from, front.n]));
});

test("the Dodge drawing is finite, bounded and lighter from far away", () => {
  const count = [];
  for (const [dist, mobile] of [[40, false], [250, false], [420, false], [40, true]]) {
    const ops = [];
    assert.equal(drawDodge({ row, front: true, X: center[0], Y: center[1], u: S[0], v: S[1], w: 20.8, dist, mobile, fine: dist < 195 }, pen(ops)), true);
    for (const [op, ...a] of ops) {
      assert.ok(a.flat(3).every((v) => typeof v !== "number" || Number.isFinite(v)), op);
      if (op === "box") assert.ok(a[3] > 0 && a[4] > 0 && a[5] > 0);
    }
    count.push(ops.length);
  }
  assert.ok(count[0] < 12000 && count[0] > count[1] && count[1] > count[2], count.join());
  assert.equal(drawDodge({ row: 1 }), false);
});
