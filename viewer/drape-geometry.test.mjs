import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { drapeGeometry } from "./terrain.js";

test("Shared cut edges survive nested strips, cells and diagonals", () => {
  // A strip wider than the loaded block, with a different diagonal from
  // the lattice. Its normalized red and green channels encode x and z.
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute([
    -1024, 0, -128, -1024, 0, 128, 1024, 0, 128, 1024, 0, -128,
  ], 3));
  g.setAttribute("color", new T.Uint8BufferAttribute([
    0, 0, 85, 0, 255, 85, 255, 255, 85, 255, 0, 85,
  ], 3, true));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  const terrain = {
    enabled: true, data: { grid: { west: -1000, north: 1000 } },
    elevationAt: (x, y) => x / 4 - y / 2,
    slopeAt(x, y, out) { out[0] = 0.25; out[1] = -0.5; },
  };
  const surface = drapeGeometry(g, terrain, [0, 0]);
  const { position: p, color, normal } = surface.attributes;
  assert.equal(surface.index.count, 6498);
  // Same 2166 triangles, with each shared cut emitted once.
  assert.equal(p.count, 2170);
  assert.ok(surface.index.array instanceof Uint16Array);
  assert.equal(new Set(surface.index.array).size, p.count);
  assert.ok(surface.index.array.every(i => i < p.count));
  const up = new T.Vector3(-0.25, 1, -0.5).normalize(), actual = new T.Vector3();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    assert.ok(Math.abs(x) <= 925 && Math.abs(z) <= 128);
    assert.ok(Math.abs(p.getY(i) - terrain.elevationAt(x, -z)) < 2e-5);
    assert.ok(actual.fromBufferAttribute(normal, i).distanceTo(up) < 1e-7);
    assert.ok(Math.abs(color.getX(i) - (x + 1024) / 2048) < 1e-7);
    assert.ok(Math.abs(color.getY(i) - (z + 128) / 256) < 1e-7);
    assert.equal(color.getZ(i), Math.fround(1 / 3));
  }
});

const level = {
  enabled: true, data: { grid: { west: 0, north: 0 } },
  elevationAt: () => 2,
  slopeAt(x, y, out) { out[0] = out[1] = 0; },
};

test("sharing follows source indices, retaining face order and distinct seams", () => {
  // Two faces share an edge. A third coincides with the first but has
  // different normals, texture coordinates and paint.
  const points = [9, 0, 1, 9, 0, 4, 14, 0, 4, 14, 0, 1];
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute([...points, ...points.slice(0, 9)], 3));
  g.setAttribute("normal", new T.Float32BufferAttribute([
    0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0,
  ], 3));
  g.setAttribute("uv", new T.Float32BufferAttribute([0,0, 0,1, 1,1, 1,0, 1,1, 1,0, 0,0], 2));
  g.setAttribute("color", new T.Uint8BufferAttribute([
    255,0,0, 255,0,0, 255,0,0, 255,0,0, 0,0,255, 0,0,255, 0,0,255,
  ], 3, true));
  g.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6]);
  const unindexed = g.toNonIndexed();
  const surface = drapeGeometry(g, level);
  assert.equal(surface.attributes.position.count, 7);
  assert.deepEqual(surface.index.array, g.index.array);
  const expected = drapeGeometry(unindexed, level).toNonIndexed();
  const expanded = surface.toNonIndexed();
  for (const name of ["position", "normal", "uv", "color"])
    assert.deepEqual(expanded.attributes[name].array, expected.attributes[name].array);
});

test("terrain indices reserve the primitive restart value on either side of 65535 vertices", () => {
  for (const count of [65535, 65538]) {
    const g = new T.BufferGeometry(), points = new Float32Array(count * 3);
    for (let i = 0; i < points.length; i += 9)
      points.set([9, 0, 1, 9, 0, 4, 14, 0, 4], i);
    g.setAttribute("position", new T.BufferAttribute(points, 3));
    const surface = drapeGeometry(g, level);
    const Index = count === 65535 ? Uint16Array : Uint32Array;
    assert.ok(surface.index.array instanceof Index);
    assert.equal(surface.index.array.at(-1), count - 1);
  }
});
