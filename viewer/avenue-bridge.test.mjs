import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import * as T from "three";
import { avenueBridge } from "./avenue-bridge.mjs";
import { dispose } from "./dispose.js";

const paths = JSON.parse(gunzipSync(readFileSync(new URL("../walk/streets.json.gz", import.meta.url)))).paths;
const streets = { paths };
const path = paths.find(([name]) => name === "Harvard Bridge");
const original = JSON.stringify(path);
const map = new T.Texture();
const mats = { pave: { mat: { map } } };

test("bridge uses the Harvard Bridge edge adjoining Massachusetts Avenue, including the last GIS node", () => {
  assert.deepEqual(path.slice(3), [1673, 1661]);
  assert(paths.some(([name, p]) => name === "Massachusetts Ave" && p[0] === 52985 && p[1] === -75540));
  const group = new T.Group();
  const m = avenueBridge(group, streets, 6007.3, -9528.2, mats, false);
  const p = m.localToWorld(new T.Vector3(1984.92256776, 0, 0));
  assert(Math.abs(p.x - 6007.3) < 0.001 && Math.abs(p.z - 9528.2) < 0.001);
  const deck = m.getObjectByName("Bridge deck").geometry;
  deck.computeBoundingBox();
  assert(deck.boundingBox.min.x < 0 && deck.boundingBox.max.x > 1985);
  assert.equal(JSON.stringify(path), original);
  assert(m.getObjectByName("Bridge lanes"));
  assert(m.getObjectByName("Bridge walkers and cyclists"));
  dispose(group);
});

test("no scenery away from the crossing or on unrelated street networks", () => {
  const group = new T.Group();
  avenueBridge(group, streets, 2187, -4507, mats, false);
  avenueBridge(group, { paths: [] }, 5323, -7665, mats, false);
  assert.equal(group.children.length, 0);
});

test("finite, bounded batches on the long span, without owning the street map", () => {
  let disposed = false;
  map.addEventListener("dispose", () => (disposed = true));
  const totals = [];
  for (const mobile of [false, true]) {
    const group = new T.Group();
    const bridge = avenueBridge(group, streets, 5571.2, -8340.8, mats, mobile);
    let tris = 0;
    assert(bridge.children.length <= 10);
    for (const m of bridge.children) {
      const pos = m.geometry.attributes.position;
      assert(pos.array.every(Number.isFinite), m.name);
      if (m.isInstancedMesh) assert(m.instanceMatrix.array.every(Number.isFinite), m.name);
      tris += ((m.geometry.index?.count ?? pos.count) * (m.count ?? 1)) / 3;
    }
    assert(tris < 235000);
    totals.push(tris);
    dispose(group);
    assert.equal(disposed, false);
  }
  assert(totals[1] < totals[0]);
});

test("only local overlapping fence instances are replaced, leaving the municipal source alone", () => {
  const ground = new T.Group(),
    life = new T.Group();
  const fences = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshBasicMaterial(), 2);
  fences.name = "Mapped fences, hedges and walls";
  fences.setMatrixAt(0, new T.Matrix4().makeTranslation(5352, 1, 7654));
  fences.setMatrixAt(1, new T.Matrix4().makeTranslation(5021, 1, 7552));
  ground.add(fences);
  const g = new T.BufferGeometry();
  g.setAttribute(
    "position",
    new T.Float32BufferAttribute(
      [5200, -0.13, 7600, 5200, -0.13, 7900, 5500, -0.13, 7800, 5200, 0.025, 7100],
      3,
    ),
  );
  g.setIndex([0, 1, 2, 3, 0, 2]);
  const mesh = new T.Mesh(g, new T.MeshBasicMaterial());
  mesh.name = "Curbs, paint and water";
  ground.add(mesh);
  avenueBridge(life, streets, 5322.9, -7665, mats, false, ground);
  assert.equal(life.getObjectByName("Charles River").geometry.index.count, 3);
  assert.equal(g.index.count, 6);
  assert.equal(fences.count, 1);
  assert.equal(fences.instanceMatrix.array[12], 5021);
  dispose(life);
  dispose(ground);
});
