import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { buildingSite, seatBuildings } from "./terrain.js";

test("street elevation samples the front edge and excludes points exactly six feet behind it", () => {
  // Edges are at most eight feet long, so the four corners are the samples.
  const b = { 3: [[[0, 0, 60, 0, 60, 80, 0, 80]]], box: [0, 0, 6, 8] };
  const terrain = { enabled: true, elevationAt: (x, y) => x + 2 * y };
  const east = { paths: [["Side St", [200, 0, 200, 80]]] };
  const west = { paths: [["Front St", [-200, 0, -200, 80]]] };
  assert.equal(buildingSite(b, terrain, east).street, 14);
  assert.equal(buildingSite(b, terrain, west).street, 8);
  assert.equal(buildingSite(b, terrain).street, 11);
});

function fixture() {
  const group = new T.Group();
  const mat = new T.MeshBasicMaterial();
  mat.userData.architecture = true;
  const finish = { mat, w: 2, h: 4 };
  const buildings = { 3: { 4: 3 }, 7: { 4: 7 } };
  const sites = new Map([
    [buildings[3], { base: 8, bottom: 4, high: 12 }],
    [buildings[7], { base: 16, bottom: 12, high: 16 }],
  ]);
  const terrain = { enabled: true, elevationAt: x => 10 + x };
  const seat = () => seatBuildings(group, terrain, {
    find: row => buildings[row], sites, mats: { brick: finish, solid: finish },
  });
  return { group, mat, seat };
}

test("reversed foundation edges merge only for the exact same endpoints and building", () => {
  const { group, mat, seat } = fixture();
  const g = new T.BufferGeometry();
  const wall = (z, end) => [1, 0, z, 1, 0, end, 1, 6, end];
  g.setAttribute("position", new T.Float32BufferAttribute([
    ...wall(0, 4), ...wall(4, 0), ...wall(4, 0), ...wall(0, 4.0001),
  ], 3));
  const mesh = new T.Mesh(g, mat);
  mesh.userData.rows = new Uint32Array([3, 3, 7, 3]);
  group.add(mesh);
  seat();
  const skirt = group.getObjectByName("Foundations");
  assert.deepEqual([...skirt.userData.rows], [3, 3, 7, 7, 3, 3]);
  const { position, uv, wallBase } = skirt.geometry.attributes;
  assert.equal(position.getZ(13), Math.fround(4.0001));
  assert.deepEqual([...position.array.slice(0, 18)], [1, 4, 0, 1, 4, 4, 1, 8, 4, 1, 4, 0, 1, 8, 4, 1, 8, 0]);
  assert.deepEqual([...uv.array.slice(0, 12)], [0, 1, 2, 1, 2, 2, 0, 1, 2, 2, 0, 2]);
  assert.deepEqual([...wallBase.array], [8, 16, 8].flatMap(h => Array(6).fill(h)));
});

test("pane visibility and placement reset when a batch changes owners or crosses unowned objects", () => {
  const { group, mat, seat } = fixture();
  const rows = [3, 3, 7, 0, 0, 3];
  for (const name of ["Glazing", "Architectural trim"]) {
    const mesh = new T.InstancedMesh(new T.BoxGeometry(), mat, rows.length);
    mesh.name = name;
    mesh.userData.instances = new Uint32Array(rows);
    [3, -5, 3, 1, 2, 3].forEach((x, i) => mesh.setMatrixAt(i, new T.Matrix4().makeTranslation(x, 3, 0)));
    group.add(mesh);
  }
  seat();
  for (const mesh of group.children) {
    const a = mesh.instanceMatrix.array;
    assert.deepEqual(rows.map((_, i) => a[i * 16]), [0, 1, 1, 1, 1, 0]);
    assert.deepEqual(rows.map((_, i) => a[i * 16 + 13]), [11, 11, 19, 14, 15, 11]);
    assert.deepEqual([...mesh.geometry.attributes.wallBase.array], [8, 8, 16, 11, 12, 8]);
  }
});
