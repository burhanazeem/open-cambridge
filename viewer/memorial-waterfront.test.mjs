import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { addWaterfront } from "./memorial-waterfront.mjs";
import { addRoad } from "./memorial-road.mjs";
import paths from "../walk/memorial-paths.json" with { type: "json" };

function objects(flat = false) {
  const scene = new T.Scene();
  addWaterfront(scene, [], { flat });
  return scene;
}

test("Walk remains at grade and puts no unassigned tower on a city shell", () => {
  const scene = objects(true);
  assert.ok(scene.getObjectByName("Riverbend canopy"));
  assert.ok(scene.getObjectByName("Cambridge Boat Club launch"));
  assert.ok(scene.getObjectByName("Weld boat bays and slips"));
  assert.ok(!scene.children.some((m) => /bridge$|belfry$/.test(m.name)));
});

test("all bridge spans clear the water at their centers and leave the cycle route open", () => {
  const scene = objects();
  for (const m of scene.children) {
    const { attributes, index } = m.geometry;
    for (const attr of Object.values(attributes)) assert.ok(attr.array.every(Number.isFinite));
    assert.ok(index.array.every((i) => i < attributes.position.count));
  }
  const bridges = scene.children.filter((m) => m.name.endsWith(" bridge"));
  assert.equal(bridges.length, 5);
  const casters = bridges.map((m) => [m, new T.Box3().setFromObject(m).expandByScalar(6)]);
  for (const [x, y, h] of paths.bikePath) {
    const ray = new T.Raycaster(new T.Vector3(x, h + 12, -y), new T.Vector3(0, -1, 0), 0, 12);
    for (const [m, bounds] of casters)
      if (bounds.containsPoint(ray.ray.origin))
        assert.ok(!ray.intersectObject(m).length, `${m.name} over bike line at ${x},${y}`);
  }
  addRoad(scene, null, new T.MeshBasicMaterial({ side: T.DoubleSide }));
  for (const [x, y] of [
    [-1635.18, -3462.48],
    [-1292, -5007],
    [-1241, -6104],
    [-3003.55, -3303.09],
    [-5647.46, -2284.95],
  ]) {
    const cast = (h) =>
      new T.Raycaster(new T.Vector3(x, h, -y), new T.Vector3(0, -1, 0)).intersectObjects(scene.children)[0];
    assert.ok(cast(50).point.y > 13);
    assert.equal(cast(3).object.name, "Charles River");
  }
});
