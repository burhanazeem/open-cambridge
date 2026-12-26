import test from "node:test";
import assert from "node:assert/strict";
import { fallback, dimensions, wallPlanes } from "./building-geometry.mjs";
import { districtFrames, faceDistance } from "./district-frames.mjs";

const outer = [0, 0, 800, 0, 800, 800, 0, 800],
  court = [200, 200, 200, 600, 600, 600, 600, 200];
const building = ["a", 32, "BLDG", [[outer, court]], 1];

function frames(input, opts = {}) {
  const shape = input || fallback(building);
  const { faces } = wallPlanes(shape, dimensions(shape), 3, null, null, () => {});
  return districtFrames(building, faces, opts).map((t) => t.f);
}

test("an exterior and a courtyard face opposite ways regardless of triangle winding", () => {
  for (const flip of [false, true]) {
    const mesh = fallback(building);
    if (flip) mesh.index.reverse();
    const runs = frames(mesh, { bearing: 90 });
    assert.equal(runs.length, 8);
    assert.equal(runs.filter((f) => f.front).length, 1);
    assert.equal(runs[0].X, 80);
    assert.equal(runs[0].bearing, 90);
    for (const { X, Y, u, v, w, base, h } of runs) {
      assert.equal(base, 0);
      assert.equal(h, 32);
      const fromCentre = v * (X - 40) - u * (Y - 40);
      assert.equal(fromCentre, w === 80 ? 40 : -20);
    }
    assert.equal(faceDistance(runs[0], 83, -4), 5);
    assert.equal(faceDistance(runs[0], 77, 30), 3);
    assert.equal(faceDistance(runs[0], 80, 90), 10);
  }
});

function strips(...rects) {
  const vertices = [],
    index = [];
  for (const [x, X, low, high, y = 0] of rects) {
    const i = vertices.length / 3;
    vertices.push(x, y, low, X, y, low, X, y, high, x, y, high);
    index.push(i, i + 1, i + 2, i + 2, i + 3, i);
  }
  return { vertices, index, floor: 0 };
}

test("joined panels, stepped eaves and raised walls stay attached to their own spans", () => {
  const mesh = strips([0, 10, 0, 15], [10, 40, 0, 15], [40, 70, 0, 30], [70, 80, 21, 34]);
  const runs = frames(mesh, { upper: true, frontWidth: 40 });
  assert.deepEqual(
    runs.map((f) => [f.X, f.w, f.base, f.h]),
    [
      [0, 40, 0, 15],
      [40, 30, 0, 30],
      [70, 10, 21, 13],
    ],
  );
  assert.equal(frames(mesh).length, 2);
  assert.equal(frames(strips([0, 30, 0, 1])).length, 0);
  assert.equal(frames(strips([0, 20, 0, 32, 10])).length, 0, "ambiguous interior wall");
});

test("a bridge over an opening does not place windows across its void", () => {
  const mesh = strips([0, 40, 0, 10], [0, 40, 20, 30], [48, 62, 0, 30]);
  const runs = frames(mesh, { upper: true, frontX: 55, frontY: 0 });
  assert.equal(runs.length, 3);
  assert.deepEqual(
    runs.map((f) => [f.X, f.w, f.base, f.h]),
    [
      [48, 14, 0, 30],
      [0, 40, 0, 10],
      [0, 40, 20, 10],
    ],
  );
});

test("a setback takes its outside from the upper solid even over a courtyard", () => {
  const tower = ["tower", 50, "BLDG", [[[310, 310, 490, 310, 490, 490, 310, 490]]], 7];
  for (const reverse of [false, true]) {
    const mesh = fallback(tower);
    if (reverse) mesh.index.reverse();
    for (let i = 2; i < mesh.vertices.length; i += 3) mesh.vertices[i] += 25;
    mesh.vertices.push(0, 0, 0);
    assert.equal(frames(mesh, { upper: true }).length, 0);
    const sides = frames(mesh, { upper: true, section: true });
    assert.equal(sides.length, 4);
    for (const { X, Y, u, v, base } of sides) {
      assert.equal(base, 25);
      assert.equal(v * (X - 40) - u * (Y - 40), 9);
    }
  }
  // An open strip falls back to the ground ring.
  assert.equal(frames(strips([0, 20, 16, 24]), { upper: true, section: true })[0].bearing, 180);
});
