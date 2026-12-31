import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { decks, drawLowell, floors, lowell, outline, porch, top } from "./neighborhood-the-lowell.mjs";

const read = (name) => readFileSync(new URL("../walk/" + name, import.meta.url));
const row = 8638, study = lowell[row], b = JSON.parse(gunzipSync(read("sites.dat"))).B.find((r) => r[4] === row);
const center = [-7518, -331], t = (166 * Math.PI) / 180, S = [Math.sin(t), Math.cos(t)], E = [S[1], -S[0]];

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

test("the Lowell keeps its City record and every wall meets the City model", () => {
  assert.deepEqual([study.id, study.sourceHeight, study.sourceDate, study.sourcePeak], [b[0], b[1], b[6][0], b[6][4]]);
  const mesh = corners();
  for (const [s, n] of outline) assert.ok(mesh.some((q) => Math.hypot(q[0] - s, q[1] - n) < 0.3 && Math.abs(q[2] - top) < 0.2), [s, n].join());
  for (let i = 1; i < 3; i++) assert.ok(floors[i][0] > decks[i] && decks[i] > floors[i - 1][0] + floors[i - 1][1]);
});

test("only the four walls round the corner porches open", () => {
  // Midpoint, width and direction of every wall, as Walk hands them to the drawing.
  const opened = [];
  for (const [i, a] of outline.entries()) {
    const c = outline[(i + 1) % outline.length], w = Math.hypot(c[0] - a[0], c[1] - a[1]), d = [(c[0] - a[0]) / w, (c[1] - a[1]) / w];
    const f = { row, X: center[0] + a[0] * S[0] + a[1] * E[0], Y: center[1] + a[0] * S[1] + a[1] * E[1], u: d[0] * S[0] + d[1] * E[0], v: d[0] * S[1] + d[1] * E[1], w, dist: 40 };
    assert.equal(drawLowell(f, pen([])), true);
    if (f.recess) opened.push(i);
  }
  assert.deepEqual(opened, [0, 8, 9, 29]);
  assert.ok(porch.head > decks[2] + 7 && porch.head < top);
});

test("the Lowell drawing is finite, bounded and lighter from far away", () => {
  const count = [];
  for (const [dist, mobile] of [[40, false], [250, false], [420, false], [40, true]]) {
    const ops = [];
    assert.equal(drawLowell({ row, front: true, X: center[0], Y: center[1], u: S[0], v: S[1], w: 14.4, dist, mobile, fine: dist < 195 }, pen(ops)), true);
    for (const [op, ...a] of ops) {
      assert.ok(a.flat(3).every((v) => typeof v !== "number" || Number.isFinite(v)), op);
      if (op === "box") assert.ok(a[3] > 0 && a[4] > 0 && a[5] > 0);
    }
    count.push(ops.length);
  }
  assert.ok(count[0] < 12000 && count[0] > count[1] && count[1] > count[2], count.join());
  assert.equal(drawLowell({ row: 1 }), false);
});
