import assert from "node:assert/strict";
import test from "node:test";
import * as T from "three";
import { addPark } from "./memorial-park.mjs";
import site from "../walk/memorial-park.json" with { type: "json" };
import route from "../walk/memorial-route.json" with { type: "json" };
import { path } from "./memorial-course.mjs";

test("Memorial Drive park furniture and trunks sit outside the entire racing line", () => {
  for (const [layer, points] of Object.entries(site)) {
    const seen = new Set();
    for (const [x, y, detail] of points) {
      const key = x + "/" + y;
      assert.ok(!seen.has(key), key);
      seen.add(key);
      assert.ok(Number.isFinite(detail));
      for (const [east, north] of path) {
        if (Math.abs(east - x / 10) < 13)
          assert.ok((east - x / 10) ** 2 + (north - y / 10) ** 2 > 144, layer + " " + key);
      }
    }
  }
});

test("Park generates finite near and far geometry and a clear driver view", () => {
  const scene = new T.Scene();
  assert.equal(addPark(scene, []), undefined);
  const park = addPark(scene, route);
  const geometry = new Set(),
    matrix = new T.Matrix4(),
    point = new T.Vector3();
  let count = 0;
  const hits = new Set();
  park.updateMatrixWorld(true);
  park.traverse((mesh) => {
    if (!mesh.isInstancedMesh || mesh.material.transparent) return;
    const g = mesh.geometry;
    if (!geometry.has(g)) {
      for (const a of Object.values(g.attributes)) assert.ok(a.array.every(Number.isFinite));
      assert.ok(g.index.array.every((i) => i < g.attributes.position.count));
      geometry.add(g);
    }
    if (mesh.parent.visible) count += mesh.count;
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, matrix);
      matrix.premultiply(mesh.matrixWorld);
      const x = matrix.elements[12],
        y = -matrix.elements[14];
      const local = path.filter(([e, n]) => Math.abs(x - e) < 50 && Math.abs(y - n) < 50);
      if (!local.length) continue;
      for (let j = 0; j < g.attributes.position.count; j++) {
        point.fromBufferAttribute(g.attributes.position, j).applyMatrix4(matrix);
        for (const [e, n, h] of local) {
          if (point.y < h - 0.25 || point.y > h + 8) continue;
          if ((point.x - e) ** 2 + (point.z + n) ** 2 < 81) {
            hits.add([x.toFixed(1), y.toFixed(1)].join("/"));
            break;
          }
        }
      }
    }
  });
  assert.equal(
    count,
    2 * (site.trees.length + site.illustrative.length) + site.lamps.length + site.benches.length,
  );
  assert.deepEqual([...hits], []);
});

test("The distant park uses the same tree transforms and tones with fewer triangles", () => {
  const park = addPark(new T.Scene(), route);
  let closeCount = 0,
    farCount = 0,
    instances = 0;
  for (const lod of park.children) {
    if (!lod.isLOD) continue;
    const [{ object: near }, { object: far }] = lod.levels;
    const solid = near.children.filter((m) => !m.material.transparent);
    assert.deepEqual(near.position.toArray(), far.position.toArray());
    assert.equal(solid.length, far.children.length);
    for (const [i, mesh] of solid.entries()) {
      const low = far.children[i];
      assert.equal(low.count, mesh.count);
      assert.deepEqual(low.instanceMatrix.array, mesh.instanceMatrix.array);
      assert.deepEqual(low.instanceColor.array, mesh.instanceColor.array);
      instances += mesh.count;
      closeCount += mesh.geometry.index.count * mesh.count;
      farCount += low.geometry.index.count * mesh.count;
    }
  }
  assert.equal(instances, 2 * (site.trees.length + site.illustrative.length));
  assert.ok(farCount < closeCount * 0.55);
});
