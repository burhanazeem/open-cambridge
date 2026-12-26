import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { Box3, Raycaster, Vector3 } from "three";
import { envelopeMesh } from "./envelope.mjs";
import { seatEnvelopeGround } from "./envelope-ground.mjs";
import { createTerrain } from "./terrain.js";

test("181 Grove St stays seated through Compare, conditional height and terrain changes", () => {
  const read = path => readFileSync(new URL("../" + path, import.meta.url));
  const data = JSON.parse(gunzipSync(read("walk/envelopes.json.gz")));
  const terrain = createTerrain(JSON.parse(read("data/terrain.json")));
  const parts = data.lots.F_748510_2964988[0], box = [-12563.4, 1923, -12416.7, 2051];
  const base = terrain.elevationAt((box[0] + box[2]) / 2, (box[1] + box[3]) / 2);
  for (const compare of [false, true]) for (const baseOnly of [false, true]) {
    const group = envelopeMesh(parts, compare, baseOnly);
    const original = group.children.map(o => o.geometry.attributes.position.array.slice());
    const top = baseOnly ? 45 : 74;
    terrain.enabled = true;
    seatEnvelopeGround(group, terrain, box);
    assert.equal(group.position.y, base);
    assert.equal(new Box3().setFromObject(group).max.y, base + top);
    const tier = group.children[0], footing = tier.children[0];
    assert.equal(footing.material, tier.material);
    assert.equal(footing.material.transparent, compare);
    assert.ok(new Box3().setFromObject(footing).min.y < base - 13);
    assert.ok(group.children.slice(1).every(m => !m.children.length));
    let disposed = false;
    footing.geometry.addEventListener("dispose", () => { disposed = true; });
    terrain.enabled = false;
    seatEnvelopeGround(group, terrain, box);
    assert.ok(disposed);
    assert.equal(group.position.y, 0);
    assert.equal(tier.children.length, 0);
    assert.equal(new Box3().setFromObject(group).min.y, 0);
    terrain.enabled = true;
    seatEnvelopeGround(group, terrain, box);
    assert.equal(tier.children.length, 1);
    group.children.forEach((o, i) => assert.deepEqual(o.geometry.attributes.position.array, original[i]));
  }
});

test("a dip between level corners leaves no opening under the outside or courtyard wall", () => {
  const ring = [0, 0, 800, 0, 800, 600, 0, 600], hole = [300, 200, 300, 400, 500, 400, 500, 200];
  const group = envelopeMesh([["C-1", null, null, [[45, 0, [[ring, hole]]]]]], false);
  const terrain = {
    enabled: true,
    elevationAt: (x, y) => 32 - Math.max(0, 8 - Math.abs(x - 40)) * Math.abs(y - 30) / 10,
  };
  seatEnvelopeGround(group, terrain, [0, 0, 80, 60]);
  group.updateMatrixWorld();
  for (const north of [0, 20]) {
    const eye = new Vector3(40, terrain.elevationAt(40, north) + 0.05, 1 - north);
    const ray = new Raycaster(eye, new Vector3(0, 0, -1));
    assert.equal(ray.intersectObject(group.children[0], true)[0]?.distance, 1);
  }
});
