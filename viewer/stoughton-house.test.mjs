import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { bay, chimneys, drawStoughton, gable, porch, stoughton, turret, wing } from "./neighborhood-stoughton.mjs";

const read = (name) => readFileSync(new URL("../walk/" + name, import.meta.url));
const row = 8104, study = stoughton[row], b = JSON.parse(gunzipSync(read("sites.dat"))).B.find((r) => r[4] === row);
const center = [-3450, -820], t = (286.1 * Math.PI) / 180, S = [Math.sin(t), Math.cos(t)], E = [S[1], -S[0]];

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

test("the Stoughton House keeps its City record and drawn walls meet the City model", () => {
  assert.deepEqual([study.id, study.sourceHeight, study.sourceDate, study.sourcePeak], [b[0], b[1], b[6][0], b[6][4]]);
  const mesh = corners(), has = (s, n) => mesh.some((q) => Math.hypot(q[0] - s, q[1] - n) < 0.35);
  const spots = [...turret, ...bay, [gable.from, gable.n], [gable.to, gable.n], [wing.from, wing.n], [wing.to, wing.n], ...porch.wall.map((s) => [s, porch.n])];
  for (const [s, n] of spots) assert.ok(has(s, n), [s, n].join());
  assert.ok(mesh.some((q) => Math.hypot(q[0] - gable.ridge[0], q[1] - gable.n, q[2] - gable.ridge[1]) < 0.35));
  for (const [, , , , foot, top] of chimneys) assert.ok(top > foot && top + 2 <= b[1] + 0.01);
});

test("only the wall between the turret and garage wing opens", () => {
  const recess = (from, to) => {
    const w = Math.hypot(to[0] - from[0], to[1] - from[1]), d = [(to[0] - from[0]) / w, (to[1] - from[1]) / w];
    const f = { row, X: center[0] + from[0] * S[0] + from[1] * E[0], Y: center[1] + from[0] * S[1] + from[1] * E[1], u: d[0] * S[0] + d[1] * E[0], v: d[0] * S[1] + d[1] * E[1], w, dist: 40 };
    assert.equal(drawStoughton(f, pen([])), true);
    return f.recess;
  };
  assert.ok(recess([porch.wall[0], porch.n], [porch.wall[1], porch.n]));
  for (let i = 1; i < turret.length; i++) assert.ok(!recess(turret[i - 1], turret[i]));
  assert.ok(!recess([gable.from, gable.n], [gable.to, gable.n]));
  assert.ok(!recess([wing.from, wing.n], [wing.to, wing.n]));
  assert.ok(porch.from > porch.wall[0] && porch.to < porch.wall[1]);
});

test("the Stoughton drawing is finite, bounded and lighter from far away", () => {
  const count = [];
  for (const [dist, mobile] of [[40, false], [250, false], [420, false], [40, true]]) {
    const ops = [];
    assert.equal(drawStoughton({ row, front: true, X: center[0], Y: center[1], u: S[0], v: S[1], w: 8.3, dist, mobile, fine: dist < 195 }, pen(ops)), true);
    for (const [op, ...a] of ops) {
      assert.ok(a.flat(3).every((v) => typeof v !== "number" || Number.isFinite(v)), op);
      if (op === "box") assert.ok(a[3] > 0 && a[4] > 0 && a[5] > 0);
    }
    count.push(ops.length);
  }
  assert.ok(count[0] < 12000 && count[0] > count[1] && count[1] > count[2], count.join());
  assert.equal(drawStoughton({ row: 1 }), false);
});
