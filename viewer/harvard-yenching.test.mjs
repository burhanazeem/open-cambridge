import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { bays, door, drawYenching, lions, outline, roundels, yenching } from "./neighborhood-harvard-yenching.mjs";

const read = (name) => readFileSync(new URL("../walk/" + name, import.meta.url));
const b = JSON.parse(gunzipSync(read("sites.dat"))).B.find((r) => r[4] === 8958), study = yenching[8958];
const t = (-74.5 * Math.PI) / 180, u = [Math.cos(t), Math.sin(t)];

function mesh() {
  const raw = read(`tiles/${b[6][3]}.bin`);
  const int = new Uint32Array(raw.buffer, raw.byteOffset, raw.length / 4), v = new Float32Array(raw.buffer, raw.byteOffset, raw.length / 4);
  for (let n = 0, i = 1; n < int[0]; n++) {
    const s = i + 4 + int[i + 2] * 3, e = s + int[i + 3] * 3;
    if (int[i] === 8958) return { floor: v[i + 1], vertices: v.subarray(i + 4, s), index: int.subarray(s, e) };
    i = e;
  }
}
const shape = mesh();
let base = Infinity;
for (let i = 2; i < shape.vertices.length; i += 3) base = Math.min(base, shape.vertices[i]);

test("Only the top of the parapet moves, and the tower and roofs stay", () => {
  assert.equal(b[0], study.id);
  const before = shape.vertices.slice(), next = study.displayShape(shape, { base });
  assert.deepEqual(shape.vertices, before);
  assert.equal(next.index, shape.index);
  let moved = 0;
  for (let i = 0; i < before.length; i++) {
    if (next.vertices[i] === before[i]) continue;
    assert.equal(i % 3, 2);
    assert.ok(Math.abs(before[i] - base - 38.2) < 0.12 && Math.abs(next.vertices[i] - base - 35.2) < 0.01);
    moved++;
  }
  assert.ok(moved > 20);
  const other = { ...shape, index: shape.index.slice(3) };
  assert.equal(study.displayShape(other, { base }), other);
});

test("The drawn outline follows the City model's front corners", () => {
  const corners = [];
  for (let i = 0; i < shape.vertices.length; i += 3) {
    const x = shape.vertices[i] + 531.5, y = shape.vertices[i + 1] + 76.5;
    corners.push([x * u[0] + y * u[1], y * u[0] - x * u[1]]);
  }
  for (const [a, n] of outline.slice(0, 14)) assert.ok(corners.some(([A, N]) => Math.hypot(A - a, N - n) < 0.4), [a, n].join());
});

test("Bays and roundels fit their walls, and the lions flank the door", () => {
  for (const table of [bays, roundels]) for (const [i, list] of Object.entries(table)) {
    const p = outline[i], q = outline[(+i + 1) % outline.length], w = Math.hypot(q[0] - p[0], q[1] - p[1]);
    list.forEach((x, k) => assert.ok(x > 1.2 && x < w - 1.2 && (!k || x - list[k - 1] > 8), [i, x, w].join()));
  }
  assert.ok(lions[0][0] < door - 9 && lions[1][0] > door + 9 && lions.every(([, n]) => n < -10));
});

test("Library drawings are finite, bounded and lighter from far away", () => {
  const [x, y] = [-531.5 + 61 * u[0], -76.5 + 61 * u[1]], count = [];
  for (const [dist, mobile] of [[40, false], [250, false], [420, false], [40, true]]) {
    const ops = [], f = { row: 8958, front: true, X: x, Y: y, u: u[0], v: u[1], w: 41.8, dist, mobile, fine: dist < 195, rise: () => 0 };
    const p = Object.fromEntries(["box", "glass", "form", "sign", "column"].map((k) => [k, (...a) => ops.push([k, ...a])]));
    assert.equal(drawYenching(f, p), true);
    for (const [op, ...a] of ops) {
      assert.ok(a.flat(2).every((v) => typeof v !== "number" || Number.isFinite(v)), op);
      if (op === "box") assert.ok(a[3] > 0.001 && a[4] > 0.001 && a[5] > 0.001);
    }
    assert.ok(ops.length > 100 && ops.length < 12000, String(ops.length));
    count.push(ops.length);
  }
  assert.ok(count[2] < count[1] && count[1] < count[0]);
  assert.equal(drawYenching({ row: 1, front: true }, {}), false);
});
