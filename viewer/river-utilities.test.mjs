import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { displayPoints, depthText, evidence, layers, makeUnderground } from "./river-utilities.js";
import { transparentStreet } from "./river-cutaway.js";
import { grid } from "./river-route.mjs";

const byId = new Map(evidence.map((item) => [item.id, item]));
const points = (item) => item.points || [item.point];

test("every run and fitting has distinct source evidence and a below-grade representation", () => {
  assert.equal(byId.size, evidence.length);
  const original = JSON.stringify(evidence);
  for (const item of evidence) {
    assert.ok(item.layer in layers && item.description && item.depthBasis && item.source, item.id);
    const urls = [item.sourceUrl, item.relatedUrl].filter(Boolean);
    assert.ok(item.sourceUrl);
    for (const url of urls) assert.equal(new URL(url).origin, "https://www.cambridgema.gov");
    assert.equal(Boolean(item.points), !item.point);
    if (item.points) assert.ok(item.points.length >= 2);
    for (const [u, v, d] of displayPoints(item)) {
      assert.ok([u, v, d].every(Number.isFinite));
      assert.ok(u >= 0 && u <= 600 && Math.abs(v) <= 135, item.id);
      assert.ok(d > 0 && d < 21, item.id);
    }
    if (points(item).every((p) => p[2] === null)) assert.match(depthText(item), /unknown/i);
  }
  assert.equal(JSON.stringify(evidence), original);
});

test("test pits remain isolated samples. No implicit sewer connection or inferred water survey", () => {
  const sampled = evidence
    .filter((d) => d.layer === "legacy")
    .flatMap(points)
    .filter((p) => p[2] != null);
  assert.deepEqual(sampled.map((p) => p[2]).sort(), [2.45, 4.25]);
  for (const k of ["water", "electric"])
    assert.ok(
      evidence
        .filter((d) => d.layer === k)
        .flatMap(points)
        .every((p) => p[2] === null),
    );
  assert.equal(byId.get("EX-E-River-PTC-N").points[0][2], null);
  assert.equal(byId.get("EX-E-Pleasant-12").ductCount, 12);
  assert.equal(byId.get("DMH-30A").point[2], null);
  assert.equal(displayPoints(byId.get("storm-tee-3711")).at(-1)[2], 6);
  const sewer = evidence.filter((d) => d.layer === "sewer" && d.points);
  assert.ok(sewer.every((d) => d.points.every((p) => p[0] < 90) || d.points.every((p) => p[0] >= 298)));
  assert.match(byId.get("SMH-14").relatedUrl, /202406/);
});

test("geometry is georeferenced below the surface. Overview and walk both retain every source", () => {
  const model = makeUnderground();
  const [x, y] = grid(389, -22);
  model.root.updateMatrixWorld(true);
  const point = new T.Vector3(389, -4, -22).applyMatrix4(model.root.matrixWorld);
  assert.ok(point.distanceTo(new T.Vector3(x, -4, -y)) < 1e-6);
  for (const plan of [false, true]) {
    model.track({ x, y }, plan);
    const ids = new Set();
    for (const mesh of model.meshes.filter((m) => m.visible)) {
      assert.equal(mesh.userData.plan, plan);
      assert.equal(mesh.count, mesh.userData.items.length);
      for (const item of mesh.userData.items) ids.add(item.id);
      assert.ok(mesh.instanceMatrix.array.every(Number.isFinite));
      if (!plan) {
        mesh.computeBoundingBox();
        assert.ok(mesh.boundingBox.max.y <= 0.001, mesh.name + " / " + mesh.boundingBox.max.y);
      }
    }
    assert.deepEqual(ids, new Set(byId.keys()));
  }
});

test("selecting and filtering a water main works in both cameras", () => {
  const item = byId.get("water-river"),
    model = makeUnderground([item]);
  const [a, b] = item.points;
  const [x, y] = grid((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
  const ray = new T.Raycaster(new T.Vector3(x, 12, -y), new T.Vector3(0, -1, 0));
  model.root.updateMatrixWorld(true);
  for (const plan of [true, false]) {
    model.track({ x, y }, plan);
    assert.equal(model.pick(ray), item);
    model.select(item);
    model.groups.water.visible = false;
    assert.equal(model.pick(ray), null);
    model.select(null);
    model.groups.water.visible = true;
  }
});

test("opacity preserves shared materials and furniture, and restores the original", () => {
  const group = new T.Group(),
    shared = new T.MeshLambertMaterial();
  const road = new T.Mesh(new T.BoxGeometry(), shared),
    lamp = road.clone();
  road.name = "Roads, parking and driveways";
  lamp.name = "Street lights";
  group.add(road, lamp);
  transparentStreet(group, 0.23);
  const copy = road.material;
  assert.notEqual(copy, shared);
  assert.equal(lamp.material, shared);
  assert.equal(copy.opacity, 0.23);
  assert.equal(copy.depthWrite, false);
  transparentStreet(group, 0);
  assert.equal(road.material, copy);
  assert.equal(copy.opacity, 0);
  transparentStreet(group, 1);
  assert.equal(road.material, shared);
  transparentStreet(group, 0.72);
  transparentStreet(group, null);
  assert.equal(road.material, shared);
  assert.equal(shared.opacity, 1);
  assert.equal(shared.transparent, false);
});

test("earlier utility evidence stays separate from new work and typical details", () => {
  const group = (key) => evidence.filter((d) => d.layer === key);
  const gas = group("gas"),
    caps = gas.filter((r) => r.kind === "cap");
  assert.equal(caps.length, 2);
  for (const cap of caps) {
    const stub = byId.get(cap.id.slice(0, -4));
    assert.equal(stub.status, "capped");
    assert.deepEqual(displayPoints(stub).at(-1), displayPoints(cap)[0]);
  }
  assert.equal(gas.flatMap(points).filter((p) => p[2] !== null).length, 5);
  assert.ok(group("proposedGas").every((g) => g.status === "proposed" && g.sourceUrl.endsWith("#page=78")));
  assert.deepEqual(new Set(evidence.map((item) => item.layer)), new Set(Object.keys(layers)));
  for (const key of ["telecom", "signal", "irrigation", "control", "proposedGas"]) {
    assert.ok(
      group(key)
        .flatMap(points)
        .every((p) => p[2] === null),
      key,
    );
  }
  for (const wire of group("control")) {
    const sleeve = byId.get(wire.id.replace(/-wire$/, ""));
    assert.equal(wire.basis, "inferred");
    assert.equal(sleeve.layer, "irrigation");
    assert.deepEqual(wire.points, sleeve.points);
    assert.notDeepEqual(displayPoints(wire), displayPoints(sleeve));
  }
  assert.equal(group("telecom").filter((d) => d.ductCount === 2).length, 3);
  assert.ok(
    group("signal")
      .filter((d) => d.points)
      .every((d) => d.points[0].every((n, i) => n === byId.get("EX-FA-Handhole").point[i])),
  );
});
