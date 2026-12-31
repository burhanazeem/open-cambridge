import test from "node:test";
import assert from "node:assert/strict";
import { addedFronts, around, fronts, measuredFronts } from "./measured-fronts.mjs";

const frame = (front) => {
  const [X, Y] = front.left, [x, y] = front.right, w = Math.hypot(x - X, y - Y);
  return { X, Y, u: (x - X) / w, v: (y - Y) / w, w, h: 40, row: front.row };
};

test("each front is found on its own wall and not on the wall behind it", () => {
  for (const front of fronts) {
    const f = frame(front);
    assert.ok(measuredFronts(f).some((found) => found.front === front), front.wall);
    assert.ok(!measuredFronts({ ...f, X: f.X + f.v * 9, Y: f.Y - f.u * 9 }).some((found) => found.front === front));
    assert.ok(!measuredFronts({ ...f, u: -f.u, v: -f.v }).length);
  }
});

test("only fronts marked as additions sit on detailed models", () => {
  assert.ok(addedFronts(17481).length);
  assert.equal(addedFronts(17033).length, 0);
});

test("a recess leaves the rest of the wall whole", () => {
  const area = (r) => r.reduce((sum, [a, b, c, d]) => sum + (b - a) * (d - c), 0);
  assert.equal(area(around([0, 10, 0, 10], [[2, 4, 0, 8]])), 84);
  assert.deepEqual(around([0, 10, 0, 10], []), [[0, 10, 0, 10]]);
});
