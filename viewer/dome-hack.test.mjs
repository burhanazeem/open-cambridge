import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { domeCamera, domeStop, domeViews, mountCruiser, showsCruiser } from "./dome-hack.mjs";
import { illustrateBank } from "./memorial-layer.mjs";
import { pointViewLink } from "./links.mjs";
import { instants, skyInstant, skyURL } from "./sky-clock.mjs";

test("the hack is limited to the morning of May 9, 1994 in Cambridge", () => {
  for (const [date, time, visible] of [
    ["1994-05-08", "07:00", false],
    ["1994-05-09", "04:59:59", false],
    ["1994-05-09", "05:00", true],
    ["1994-05-09", "09:59:59", true],
    ["1994-05-09", "10:00", false],
    ["1994-05-10", "07:00", false],
    ["2026-05-09", "07:00", false],
  ]) {
    assert.equal(showsCruiser(instants(date, time)[0]), visible, date + " " + time);
  }
  const url = skyURL("https://example.org/walk.html#dome~roof", "time", instants("1994-05-09", "07:00")[0]);
  assert.equal(url.searchParams.get("sky"), "1994-05-09T11:00:00Z");
  assert.ok(showsCruiser(skyInstant(url.searchParams)));
  assert.equal(pointViewLink(url.hash, { roof: true, plain: true }), "#dome~roof~geometry");
  assert.equal(pointViewLink("#dome~roof~geometry", { roof: false }), "#dome");
});

test("the cruiser sits on the seated Building 10 crown, clear of the edge, in all camera presets", () => {
  const { B, P } = JSON.parse(gunzipSync(readFileSync(new URL("../walk/sites.dat", import.meta.url))));
  const rows = new Map(B.map(b => [b[4], b]));
  const building = rows.get(domeStop.row);
  assert.equal(building[0], "668-10");
  assert.equal(building[5].length, 1);
  assert.equal(P[building[5][0][0]][2], "F_766725_2956445");
  const solids = new T.Group();
  const used = illustrateBank(solids, [building], rows, new Map(), new Set());
  assert.ok(used.has(17173));
  const court = solids.getObjectByName("MIT · Killian Court");
  assert.deepEqual([court.position.x, -court.position.z], domeStop.focus);
  // Simulate a base raised by terrain. The car must move with the crown.
  court.geometry.translate(0, 11, 0);
  const { group, flash } = mountCruiser(court);
  assert.equal(group.parent, court);
  assert.ok(Math.abs(group.position.y - 160.1) < .001);
  const body = group.children[0];
  solids.updateMatrixWorld(true);
  const bounds = new T.Box3().setFromObject(body);
  assert.ok(Math.abs(bounds.min.y - group.position.y) < .001);
  assert.ok(bounds.max.y - bounds.min.y > 5);
  for (const child of group.children) {
    const pos = child.geometry.attributes.position;
    assert.ok(pos.array.every(Number.isFinite));
    for (let i = 0; i < pos.count; i++)
      assert.ok(Math.hypot(pos.getX(i), pos.getZ(i)) < 13);
  }
  const lamps = group.children.filter(mesh => mesh.material.emissiveIntensity > 0 && mesh.material.emissive?.getHex());
  assert.equal(lamps.length, 2);
  flash(false);
  assert.ok(lamps[0].material.emissiveIntensity < lamps[1].material.emissiveIntensity);
  flash(true);
  assert.ok(lamps[0].material.emissiveIntensity > lamps[1].material.emissiveIntensity);

  const center = group.getWorldPosition(new T.Vector3());
  for (const { angle, range, yaw } of Object.values(domeViews)) {
    const camera = new T.PerspectiveCamera(66, 1, 1, 1450);
    const target = center.clone();
    target.y += domeCamera(range, 1).aboveCrown;
    const d = range * Math.cos(angle);
    camera.position.copy(target).add(new T.Vector3(-Math.sin(yaw)*d, range*Math.sin(angle), Math.cos(yaw)*d));
    camera.lookAt(target);
    camera.updateMatrixWorld();
    for (const aspect of [1280/720, 390/844]) {
      camera.aspect = aspect;
      camera.fov = aspect < 1 ? 73 : 66;
      camera.zoom = domeCamera(range, aspect).zoom;
      camera.updateProjectionMatrix();
      const pos = body.geometry.attributes.position;
      const point = new T.Vector3();
      for (let i = 0; i < pos.count; i++) {
        point.fromBufferAttribute(pos, i).applyMatrix4(body.matrixWorld).project(camera);
        assert.ok(Math.abs(point.x) < 1 && Math.abs(point.y) < 1 && Math.abs(point.z) < 1);
      }
    }
    const aim = center.clone().add(new T.Vector3(0, 3.4, 0));
    const ray = new T.Raycaster(camera.position, aim.sub(camera.position).normalize());
    assert.equal(ray.intersectObject(court)[0]?.object.parent, group, "the dome must not occlude the cabin");
  }
});
