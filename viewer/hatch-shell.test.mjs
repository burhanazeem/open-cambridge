import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import * as T from "three";
import { bostonSteps } from "./boston.mjs";
import { finishNow } from "./slices.mjs";
import { CENTER, clearing, footprint, FRONT, place, RADIUS, rings, station } from "./hatch-shell.mjs";

const data = JSON.parse(gunzipSync(readFileSync(new URL("../walk/boston.json.gz", import.meta.url))));
const models = [false, true].map((detailed) => finishNow(bostonSteps({ data, detailed })));

test("the shell is one light mesh without window data", () => {
  for (const model of models) {
    const { position, frontage } = model.group.getObjectByName("Hatch Memorial Shell").geometry.attributes;
    assert.equal(frontage, undefined);
    assert.ok(position.count / 3 > 1000 && position.count / 3 < 9000, String(position.count / 3));
    assert.ok(position.array.every(Number.isFinite));
  }
});

test("the dome and ring building follow the laser scan", () => {
  for (const model of models) {
    const solid = new T.Mesh(model.group.getObjectByName("Hatch Memorial Shell").geometry, new T.MeshBasicMaterial({ side: T.DoubleSide }));
    const cast = new T.Raycaster();
    // Median 2021 scan heights in feet above NAVD88, in 6 by 4 foot bins.
    for (const [x, y, height] of [[10392, -7494, 51.6], [10392, -7478, 47.7], [10392, -7470, 43.1], [10392, -7462, 35.3], [10364, -7480, 37.3], [10416, -7480, 39.7], [10392, -7446, 16.4], [10340, -7480, 16.6]]) {
      cast.set(new T.Vector3(x, 90, -y), new T.Vector3(0, -1, 0));
      const top = 90 - cast.intersectObject(solid)[0].distance;
      assert.ok(Math.abs(top - height) < 2, `${x}, ${y}: ${top} not ${height}`);
    }
  }
});

test("the wood rings shrink toward the back and stay inside the dome", () => {
  for (let i = 0; i < rings.length; i++) {
    const [radius, depth] = rings[i];
    if (i) assert.ok(radius < rings[i - 1][0] && depth > rings[i - 1][1]);
    assert.ok(Math.hypot(radius + 0.9, FRONT + depth) < RADIUS, String(i));
  }
});

test("the mapped shells and planting make way, and neighbors stay", () => {
  const [u, v] = station(...place(12, -30));
  assert.ok(Math.abs(u - 12) < 1e-6 && Math.abs(v + 30) < 1e-6);
  assert.ok(footprint(CENTER[0], CENTER[1]) && footprint(10469, -7447) && clearing(10350, -7690));
  // The Union Boat Club, Community Boating and the lagoon's far bank.
  for (const [x, y] of [[10500, -7310], [10576, -6547], [10000, -7700]]) assert.ok(!clearing(x, y, 12), `${x}, ${y}`);
  assert.ok(models[1].roofAt(10392, -7490) > 50);
  models[1].group.traverse((mesh) => {
    if (mesh.isInstancedMesh) for (let i = 0; i < mesh.count; i++)
      assert.ok(!footprint(mesh.instanceMatrix.array[16 * i + 12], -mesh.instanceMatrix.array[16 * i + 14]));
  });
});
