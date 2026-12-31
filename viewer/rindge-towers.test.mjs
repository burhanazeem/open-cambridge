import test from "node:test";
import assert from "node:assert/strict";
import { corners, plain, shafted, rindgeTowers, roof, rows, story, topSill, studies } from "./neighborhood-rindge-towers.mjs";

// Stand in for the front frame on the wall with the stair shaft.
function record(row, dist, mobile = false) {
  const [[X, Y], [x, y]] = corners[row], w = Math.hypot(x - X, y - Y), ops = [];
  const f = { row, front: true, X, Y, u: (x - X) / w, v: (y - Y) / w, w, dist, mobile, fine: dist < 195 };
  const p = Object.fromEntries(["box", "glass", "form", "sign", "column"].map((k) => [k, (...a) => ops.push([k, ...a])]));
  assert.equal(rindgeTowers(f, p), true);
  return ops;
}

test("The three Rindge Towers share one plan and each closes into a rectangle", () => {
  assert.deepEqual(Object.keys(corners).sort(), Object.keys(studies).sort());
  for (const [row, c] of Object.entries(corners)) {
    const side = (i) => Math.hypot(c[(i + 1) % 4][0] - c[i][0], c[(i + 1) % 4][1] - c[i][1]);
    for (const i of [0, 2]) assert.ok(Math.abs(side(i) - 199.5) < 0.7, row + " " + side(i));
    for (const i of [1, 3]) assert.ok(Math.abs(side(i) - 58.1) < 0.7, row + " " + side(i));
  }
});

test("Tower windows stay on their walls, clear of each other and the stair shaft", () => {
  for (const list of [plain, shafted]) {
    let edge = 0;
    for (const [x, wide] of list) {
      const half = wide ? 3.9 : 2.6;
      assert.ok(x - half > edge, String(x));
      edge = x + half;
    }
    assert.ok(edge < 199.3);
  }
  assert.equal(plain.length, 18);
  assert.equal(plain.filter(([, wide]) => wide).length, 6);
  for (const [x, wide] of shafted) assert.ok(x + (wide ? 3.9 : 2.6) < 90.7 || x - (wide ? 3.9 : 2.6) > 107.1, String(x));
  assert.ok(topSill + 4.6 < roof && topSill - story * (rows - 1) > 7.8);
});

test("Tower drawings are finite, bounded and lighter from far away", () => {
  for (const row of Object.keys(corners).map(Number)) {
    const close = record(row, 60), mid = record(row, 250), away = record(row, 420), phone = record(row, 60, true);
    for (const ops of [close, mid, away, phone]) {
      assert.ok(ops.length > 1000 && ops.length < 12000, row + " " + ops.length);
      for (const [op, ...a] of ops) {
        assert.ok(a.flat(2).every((v) => v === null || typeof v !== "number" || Number.isFinite(v)), op);
        if (op === "box") assert.ok(a[3] > 0 && a[4] > 0 && a[5] > 0);
      }
    }
    assert.ok(away.length < mid.length && mid.length < close.length);
  }
  assert.equal(rindgeTowers({ row: 1, front: true }, {}), false);
});
