import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import * as T from "three";
import { bostonSteps } from "./boston.mjs";
import { finishNow } from "./slices.mjs";
import { bays, chimney, clearing, DECK, EAVE, place, REAR, RIDGE, roof, station } from "./union-boathouse.mjs";

const data = JSON.parse(gunzipSync(readFileSync(new URL("../walk/boston.json.gz", import.meta.url))));
const models = [false, true].map((detailed) => finishNow(bostonSteps({ data, detailed })));
const outline = data.buildings.map(([, steps]) => steps[0][1][0]).find((ring) => ring.length > 20 && Math.abs(ring[0] / 2 - 10546) < 2 && Math.abs(ring[1] / 2 + 7290.5) < 2);

test("the boathouse is one light mesh inside the mapped outline", () => {
  for (const model of models) {
    const { position, frontage } = model.group.getObjectByName("Union Boat Club").geometry.attributes;
    assert.equal(frontage, undefined);
    assert.ok(position.count / 3 > 300 && position.count / 3 < 7000, String(position.count / 3));
    for (let i = 0; i < position.count; i++) {
      const [a, d] = station(position.getX(i), -position.getZ(i));
      assert.ok(a > -5 && a < 69 && d > -2.5 && d < 82 && position.getY(i) < 55, [a, d].join());
    }
  }
  assert.ok(outline);
  for (let i = 0; i < outline.length; i += 2) {
    const [a, d] = station(outline[i] / 2, outline[i + 1] / 2);
    assert.ok(a > roof.a0 - 1 && a < roof.a1 + 1 && d > -1 && d < 81, [a, d].join());
  }
});

test("roof heights follow the laser scan", () => {
  const mesh = models[1].group.getObjectByName("Union Boat Club"), cast = new T.Raycaster();
  const solid = new T.Mesh(mesh.geometry, new T.MeshBasicMaterial({ side: T.DoubleSide }));
  const top = (a, d) => {
    const [x, y] = place(a, d);
    cast.set(new T.Vector3(x, 90, -y), new T.Vector3(0, -1, 0));
    return 90 - cast.intersectObject(solid)[0].distance;
  };
  // Median heights from the 2021 scan, in feet above NAVD88.
  for (const [a, d, height] of [[45, 9, 20.2], [30, 40.3, 37.5], [20, 31, 33], [40, 50, 33], [30, 72, 19.6], [chimney.a, chimney.d, 42.4], [31.5, 25, 32.5]])
    assert.ok(Math.abs(top(a, d) - height) < 1.1, `${a}, ${d}: ${top(a, d)} not ${height}`);
  assert.ok(DECK > REAR && EAVE > DECK && RIDGE > EAVE);
});

test("the mapped shell and planting stay clear of the boathouse", () => {
  const [x, y] = place(32, 72);
  assert.ok(Math.abs(models[1].roofAt(x, y) - REAR) < 0.5);
  for (const a of bays) for (const d of [-40, -5, 40]) assert.ok(clearing(...place(a, d)));
  assert.ok(!clearing(10392, -7480, 12) && !clearing(10576, -6547, 12));
  models[1].group.traverse((mesh) => {
    if (mesh.isInstancedMesh) for (let i = 0; i < mesh.count; i++)
      assert.ok(!clearing(mesh.instanceMatrix.array[16 * i + 12], -mesh.instanceMatrix.array[16 * i + 14]));
  });
});
