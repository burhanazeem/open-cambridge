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
  assert.equal(p.count, 5978);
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
