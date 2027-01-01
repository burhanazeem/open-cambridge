import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import street from "../walk/central-street.json" with { type: "json" };
import { centralStreet, measuredLine, measuredMarking, measuredStreet, streetCovers, streetShapes } from "./central-street.mjs";

test("the measured street covers Mass Ave and nothing beyond it", () => {
  assert.ok(measuredStreet(...street.origin));
  assert.ok(!measuredStreet(street.origin[0] + 3000, street.origin[1]));
  const [x, y] = street.origin.map((v) => v * 10);
  assert.ok(measuredMarking([[x, y, x + 20, y, x + 20, y + 5]]));
  assert.ok(!measuredMarking([[0, 0, 20, 0, 20, 5]]));
  const [u, v] = street.along;
  assert.ok(measuredLine(...street.origin));
  assert.ok(!measuredLine(street.origin[0] - 1080 * u, street.origin[1] - 1080 * v));
});

test("paint, cracks and covers are finite triangles on the ground", () => {
  for (const { pos, rgb, index } of [streetShapes(), streetCovers()]) {
    assert.ok(index.length > 1000);
    assert.ok(pos.every(Number.isFinite) && rgb.every(Number.isFinite));
    assert.equal(pos.length / 3, rgb.length / 4);
    assert.ok(index.every((i) => i < pos.length / 3));
    for (let i = 1; i < pos.length; i += 3) assert.ok(pos[i] > 0 && pos[i] < 0.42);
  }
});

test("the street is drawn only where it can be seen", () => {
  const near = new T.Group(), far = new T.Group();
  centralStreet(near, ...street.origin, 690);
  centralStreet(far, -4430, 6431, 690);
  assert.equal(near.children.length, 1);
  assert.equal(far.children.length, 0);
});
