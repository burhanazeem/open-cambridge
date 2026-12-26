import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { dimensions, fallback, roofUV } from "./building-geometry.mjs";
import { residentialRoofs, residentialRoofTint, residentialRoofUV } from "./residential-roofs.mjs";
import { pitchedHouse } from "./residential.mjs";
import { seatBuildings } from "./terrain.js";

const style = { kind: "wood", trim: "#e8e3de", accent: "#455966" };
const close = (a, b, eps = 0.001) => assert.ok(Math.abs(a - b) < eps, a + " vs " + b);

function home(form = "gable", cover = "asphalt", row = 90101) {
  const ring = [0, 0, 300, 0, 300, 200, 0, 200];
  const b = ["test", 26, "BLDG", [[ring]], row, [[0, 100]], null, null, [form, cover]];
  b.residential = true;
  b.box = [0, 0, 30, 20];
  return b;
}

// North and south slopes with a shared 30-foot ridge and two coplanar
// triangulation lines. Opposite winding on adjacent triangles is deliberate.
function gable(rise = 6) {
  const vertices = new Float32Array([
    0, 0, 32, 30, 0, 32, 30, 10, 32 + rise, 0, 10, 32 + rise, 30, 20, 32, 0, 20, 32,
    0, 0, 12, 30, 0, 12, 30, 20, 12, 0, 20, 12,
  ]);
  const index = new Uint32Array([
    0, 1, 2, 0, 3, 2, 3, 2, 4, 3, 4, 5,
    0, 1, 6, 6, 1, 7, 1, 2, 7, 2, 4, 8, 2, 7, 8,
    4, 5, 8, 5, 8, 9, 5, 3, 9, 3, 0, 6, 3, 9, 6, 6, 7, 9, 7, 8, 9,
  ]);
  return { vertices, index, floor: 12 };
}

function draw(b, shape, distance = 20) {
  const group = new T.Group(), batch = residentialRoofs(group);
  const counts = batch.building(b, shape, dimensions(shape), distance, style);
  batch.flush();
  return { counts, mesh: group.children[0] };
}

test("mixed winding yields one folded ridge, four rakes and two projecting eaves", () => {
  const b = home(), shape = gable(), original = structuredClone([b, shape]);
  const { counts, mesh } = draw(b, shape);
  assert.deepEqual(counts, { ridge: 1, rake: 4, eave: 2, valley: 0, break: 0, hip: 0, coping: 0 });
  assert.deepEqual([b, shape], original);
  assert.equal(mesh.count, 26);
  assert.ok(mesh.castShadow && mesh.receiveShadow);
  assert.ok(mesh.instanceColor.array.every(Number.isFinite));
  for (let i = 0; i < mesh.count; i++) {
    const m = new T.Matrix4();
    mesh.getMatrixAt(i, m);
    assert.ok(m.determinant() > 0);
    assert.equal(mesh.userData.instances[i], b[4]);
  }
  mesh.computeBoundingBox();
  const { min, max } = mesh.boundingBox;
  // Projection past both gable walls and both bearing walls.
  assert.ok(min.x < -0.5 && max.x > 30.5 && min.z < -20.9 && max.z > 0.9);
  assert.ok(min.y > 19 && max.y > 26 && max.y < 26.4);
  assert.ok(draw(b, shape, 200).mesh.count < mesh.count);
});

test("concave folds get valley flashing, but no ridge or diagonal battens", () => {
  const { counts } = draw(home(), gable(-4));
  assert.equal(counts.ridge, 0);
  assert.equal(counts.valley, 1);
  assert.equal(counts.hip, 0);
  const shape = gable();
  // The edge at the south wall has an extra face. The one at the north
  // has a rising wall. Neither should carry a projecting eave.
  shape.index = [...shape.index, 0, 1, 6, 0, 0, 0];
  shape.vertices[8 * 3 + 2] = 44;
  assert.equal(draw(home(), shape).counts.eave, 0);
});

test("a long roof edge over a recessed bay follows only supported wall segments", () => {
  const shape = gable();
  shape.vertices = [...shape.vertices, 10, 0.01, 32, 20, 0, 32, 20, 0, 35];
  // Remove the full-width south wall head, add two heads and one offset in Z.
  shape.index = [...shape.index];
  shape.index.splice(12, 3, 0, 10, 6, 11, 1, 7, 10, 12, 6);
  const { counts, mesh } = draw(home(), shape);
  assert.equal(counts.eave, 3);
  const ray = new T.Raycaster(new T.Vector3(15, 40, 0.5), new T.Vector3(0, -1, 0));
  assert.equal(ray.intersectObject(mesh).length, 0);
  ray.ray.origin.x = 5;
  assert.ok(ray.intersectObject(mesh).length);
});

test("clipped fallback edges weld across triangle-local vertices", () => {
  for (const form of ["gable", "gambrel", "hip", "mansard", "shed"]) {
    const b = home(form);
    b[3] = [[[127, 15, 395, 183, 299, 339, 31, 171]]];
    const shape = pitchedHouse(b, b[1]);
    assert.ok(shape, form);
    const { counts, mesh } = draw(b, shape);
    assert.ok(counts.eave >= 2 && mesh.count > 0, form);
    if (form === "hip" || form === "mansard") assert.ok(counts.hip >= 4, form);
    if (form === "gambrel" || form === "mansard") assert.ok(counts.break >= 2, form);
    if (form === "gable") assert.ok(counts.ridge && counts.rake >= 4);
    if (form === "shed") assert.equal(counts.ridge + counts.hip, 0);
  }
});

test("flat extrusions follow courtyard boundaries and retain shared terrain and picking", () => {
  const a = home("flat", "membrane"), b = home(null, null, 90102);
  a[3][0].push([70, 50, 70, 150, 230, 150, 230, 50]);
  a[1] = 112;
  b.homeDetail = true;
  b.residential = false;
  const group = new T.Group(), batch = residentialRoofs(group);
  for (const h of [a, b]) {
    const shape = fallback(h);
    const detail = batch.building(h, shape, dimensions(shape), 10, style);
    assert.equal(detail.coping, h === a ? 8 : 4);
    assert.equal(detail.eave + detail.ridge, 0);
  }
  batch.flush();
  batch.flush();
  assert.equal(group.children.length, 1);
  const mesh = group.children[0], before = mesh.instanceMatrix.array.slice();
  const find = row => row === a[4] ? a : row === b[4] ? b : null;
  const sites = new Map([[a, { base: 45, bottom: 43 }], [b, { base: 22, bottom: 11 }]]);
  const stone = { mat: new T.MeshLambertMaterial(), w: 1, h: 1 };
  seatBuildings(group, { enabled: true }, { find, sites, mats: { solid: stone, brick: stone } });
  assert.equal(mesh.userData.instances.length, mesh.count);
  for (let i = 0; i < mesh.count; i++) {
    const site = sites.get(find(mesh.userData.instances[i]));
    const k = 16 * i + 13;
    close(mesh.instanceMatrix.array[k], before[k] + site.base);
    close(mesh.geometry.attributes.wallBase.getX(i), site.base);
  }
  const ray = new T.Raycaster(new T.Vector3(15, 200, 0), new T.Vector3(0, -1, 0));
  const hit = ray.intersectObject(mesh)[0];
  assert.equal(mesh.userData.instances[hit.instanceId], a[4]);
  assert.ok(hit.point.y > 157 && hit.point.y < 158);
});

test("detail opt-out, shared sites, minor structures and distant rows stay clear", () => {
  const b = home(), shape = fallback(b);
  assert.equal(draw(b, shape, 230).mesh, undefined);
  const study = Object.assign(home(), { housing: true, residential: false });
  assert.ok(draw(study, shape).mesh);
  study.homeDetail = false;
  assert.equal(draw(study, shape).mesh, undefined);
  for (const fields of [{ homeDetail: false }, { residential: false }, { sharedSite: true }, { 2: "OUTBLDG" }])
    assert.equal(draw(Object.assign(home(), fields), shape).mesh, undefined);
  assert.equal(draw(b, fallback(b, 5)).mesh, undefined);
});

test("courses stay level across a rotated pitch and use the deck length", () => {
  const p = [1234, 5678, 20], q = [1240, 5686, 20], r = [1230, 5681, 25];
  const [a, b, c] = residentialRoofUV([p, q, r]);
  close(a[1], b[1], 0.005);
  close(Math.abs(a[0] - b[0]), 1);
  close(Math.abs(c[1] - a[1]), Math.sqrt(50) / 8);
  assert.deepEqual(residentialRoofUV([r, q, p]), [c, b, a]);
  for (const tri of [[p, p, p], [p, q, [1230, 5681, 20]]])
    assert.deepEqual(residentialRoofUV(tri), roofUV(tri));
});

test("roof tints vary by cover and stay deterministic for each row", () => {
  const color = cover => residentialRoofTint(home(null, cover));
  assert.deepEqual(color("asphalt"), color("asphalt"));
  assert.deepEqual(color(null), color("unclassified"));
  assert.ok(color("slate-clay")[2] > color("slate-clay")[0]);
  assert.ok(color("tile")[0] > color("tile")[2]);
  assert.ok(color("membrane")[0] > color("asphalt")[0]);
  assert.ok(residentialRoofTint(home().slice(0, 6)).every(Number.isFinite));
});
