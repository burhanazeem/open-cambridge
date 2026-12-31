import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { drawPeabodyCourt, floors, outline, peabodyCourt, top, walls } from "./neighborhood-harvard-peabody-court.mjs";

const read = (name) => readFileSync(new URL("../walk/" + name, import.meta.url));
const row = 10886, study = peabodyCourt[row], b = JSON.parse(gunzipSync(read("sites.dat"))).B.find((r) => r[4] === row);
const center = [-3306, 2062], t = (64 * Math.PI) / 180, S = [Math.sin(t), Math.cos(t)];

function corners() {
  const raw = read(`tiles/${b[6][3]}.bin`), at = [raw.buffer, raw.byteOffset, raw.length / 4];
  const int = new Uint32Array(...at), num = new Float32Array(...at);
  for (let n = 0, i = 1; n < int[0]; n++) {
    const s = i + 4 + int[i + 2] * 3, e = s + int[i + 3] * 3;
    if (int[i] === row) return Array.from({ length: int[i + 2] }, (_, k) => {
      const X = num[i + 4 + 3 * k] - center[0], Y = num[i + 5 + 3 * k] - center[1];
      return [X * S[0] + Y * S[1], X * S[1] - Y * S[0], num[i + 6 + 3 * k] - num[i + 1]];
    });
    i = e;
  }
}

test("Peabody Court keeps its City record and every wall meets the City model", () => {
  assert.deepEqual([study.id, study.sourceHeight, study.sourceDate, study.sourcePeak], [b[0], b[1], b[6][0], b[6][4]]);
  const mesh = corners();
  for (const [s, n] of outline) assert.ok(mesh.some((q) => Math.hypot(q[0] - s, q[1] - n) < 0.3 && Math.abs(q[2] - top) < 0.1), [s, n].join());
  for (let i = 1; i < floors.length; i++) assert.ok(floors[i][0] > floors[i - 1][0] + floors[i - 1][1] + 2);
});

test("two street ends, four doors, and corner stones on outer corners only", () => {
  assert.equal(walls.length, outline.length);
  assert.equal(walls.filter((q) => q.street).length, 2);
  assert.equal(walls.filter((q) => q.door).length, 4);
  // A closed outline turns outward four more times than it turns inward, allowing for slanted bays.
  const outer = walls.filter((q) => q.quoins[0]).length;
  assert.ok(outer > outline.length / 2 && outer < outline.length);
  for (const [i, q] of walls.entries()) assert.equal(q.quoins[0], walls[(i + 1) % walls.length].quoins[1]);
});

test("the drawing is finite, bounded and lighter from far away", () => {
  const count = [];
  for (const [dist, mobile] of [[40, false], [250, false], [420, false]]) {
    const ops = [], f = { row, front: true, X: center[0], Y: center[1], u: S[0], v: S[1], w: 38.6, dist, mobile, fine: dist < 195 };
    const p = Object.fromEntries(["box", "glass", "form", "sign", "column"].map((k) => [k, (...a) => ops.push([k, ...a])]));
    assert.equal(drawPeabodyCourt(f, p), true);
    for (const [op, ...a] of ops) {
      assert.ok(a.flat(3).every((v) => typeof v !== "number" || Number.isFinite(v)), op);
      if (op === "box") assert.ok(a[3] > 0 && a[4] > 0 && a[5] > 0);
    }
    count.push(ops.length);
  }
  assert.ok(count[0] < 12000 && count[0] > count[1] && count[1] > count[2], count.join());
  assert.equal(drawPeabodyCourt({ row: 1 }), false);
});
