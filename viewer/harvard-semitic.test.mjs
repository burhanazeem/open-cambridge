import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { drawSemitic, monitor, semitic, walls } from "./neighborhood-harvard-semitic.mjs";

const read = (name) => readFileSync(new URL("../walk/" + name, import.meta.url));
const b = JSON.parse(gunzipSync(read("sites.dat"))).B.find((r) => r[4] === 9018), study = semitic[9018];
const t = (-73.4 * Math.PI) / 180, u = [Math.cos(t), Math.sin(t)];
const world = (s, n) => [-565.9 + s * u[0] + n * u[1], 24.5 + s * u[1] - n * u[0]];

const points = [];
{
  const raw = read(`tiles/${b[6][3]}.bin`);
  const int = new Uint32Array(raw.buffer, raw.byteOffset, raw.length / 4), v = new Float32Array(raw.buffer, raw.byteOffset, raw.length / 4);
  for (let n = 0, i = 1; n < int[0]; n++) {
    const s = i + 4 + int[i + 2] * 3, e = s + int[i + 3] * 3;
    if (int[i] === 9018) for (let k = i + 4; k < s; k += 3) points.push([v[k], v[k + 1], v[k + 2]]);
    i = e;
  }
}
// The model's walls run 3.3 ft below the ground where Walk seats it.
const base = Math.min(...points.map((p) => p[2])) + 3.3;

test("Walls meet the City model's corners", () => {
  assert.deepEqual([study.id, study.sourceHeight, study.sourceDate, study.sourcePeak], [b[0], b[1], b[6][0], b[6][4]]);
  for (const [name, [from, to, xs]] of Object.entries(walls)) {
    for (const [s, n] of [from, to]) {
      const [x, y] = world(s, n);
      assert.ok(points.some(([X, Y]) => Math.hypot(X - x, Y - y) < 1.2), [name, s, n].join());
    }
    const w = Math.hypot(to[0] - from[0], to[1] - from[1]);
    xs.forEach((x, i) => assert.ok(x > 3.2 && x < w - 3.2 && (!i || x - xs[i - 1] > 7), [name, x, w].join()));
  }
});

test("The skylight uses the City model's own corners", () => {
  for (const [x, y, h] of monitor.flat()) assert.ok(points.some(([X, Y, H]) => Math.hypot(X - x, Y - y) < 0.4 && Math.abs(H - base - h) < 0.3), [x, y, h].join());
});

test("The drawing is finite, bounded and lighter from far away", () => {
  const [X, Y] = world(-13.25, 0), count = [];
  for (const [dist, mobile] of [[40, false], [250, false], [420, false], [40, true]]) {
    const ops = [], f = { row: 9018, front: true, X, Y, u: u[0], v: u[1], w: 26.5, dist, mobile, fine: dist < 195, rise: () => 0 };
    const p = Object.fromEntries(["box", "glass", "form", "sign", "column"].map((k) => [k, (...a) => ops.push([k, ...a])]));
    assert.equal(drawSemitic(f, p), true);
    for (const [op, ...a] of ops) {
      assert.ok(a.flat(3).every((v) => typeof v !== "number" || Number.isFinite(v)), op);
      if (op === "box") assert.ok(a[3] > 0.001 && a[4] > 0.001 && a[5] > 0.001);
    }
    if (dist === 40) assert.deepEqual(ops.filter(([op]) => op === "sign").map((s) => s[6]), ["SEMITIC MVSEVM"]);
    assert.ok(ops.length > 100 && ops.length < 12000, String(ops.length));
    count.push(ops.length);
  }
  assert.ok(count[2] < count[1] && count[1] < count[0], count.join());
  assert.equal(drawSemitic({ row: 1, front: true }, {}), false);
  assert.equal(drawSemitic({ row: 9018, front: false }, {}), true);
});
