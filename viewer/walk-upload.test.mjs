import assert from "node:assert/strict";
import test from "node:test";
import * as T from "three";
import { uploadSteps } from "./walk-upload.mjs";
import { dispose } from "./dispose.js";

function batch(vertices) {
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.BufferAttribute(new Float32Array(vertices * 3), 3));
  return new T.Mesh(geometry);
}

function renderer(render) {
  return {
    getRenderTarget: () => null, xr: { isPresenting: false },
    autoClear: true, sortObjects: false, info: { autoReset: true }, render,
  };
}

test("uploads visit large visible geometries once without touching the outgoing scene", () => {
  const group = new T.Group();
  const a = batch(8192), b = batch(16384), hidden = batch(8192);
  hidden.visible = false;
  group.add(a, a.clone(), batch(256), hidden, b);
  const seen = [];
  const device = renderer(scene => {
    assert.equal(scene.background, null);
    assert.equal(device.autoClear, false);
    assert.equal(device.info.autoReset, false);
    const [object] = scene.children;
    assert.equal(object.material.visible, false);
    assert.equal(object.frustumCulled, false);
    seen.push(object.geometry);
  });
  let pauses = 0;
  for (const _ of uploadSteps(device, [group])) {
    assert.equal(device.autoClear, true);
    assert.equal(device.info.autoReset, true);
    assert.equal(device.sortObjects, false);
    pauses++;
  }
  assert.equal(pauses, 2);
  assert.equal(seen[0], a.geometry);
  assert.equal(seen[1], b.geometry);
  assert.equal(a.parent, group);
  assert.equal(a.material.visible, true);
  device.getRenderTarget = () => ({});
  assert.deepEqual([...uploadSteps(device, [group])], []);
  dispose(group);
});

test("an interrupted upload restores renderer settings and leaves cleanup to the block", () => {
  for (const fail of [false, true]) {
    const group = new T.Group(), a = batch(8192);
    group.add(a, batch(8192));
    let materialDisposals = 0, geometryDisposals = 0;
    a.geometry.addEventListener("dispose", () => geometryDisposals++);
    const device = renderer(scene => {
      scene.children[0].material.addEventListener("dispose", () => materialDisposals++);
      if (fail) throw new Error("render interrupted");
    });
    device.sortObjects = true;
    device.info.autoReset = false;
    const steps = uploadSteps(device, [group]);
    if (fail) assert.throws(() => steps.next(), /render interrupted/);
    else {
      assert.equal(steps.next().done, false);
      steps.return();
    }
    assert.equal(device.autoClear, true);
    assert.equal(device.info.autoReset, false);
    assert.equal(device.sortObjects, true);
    assert.equal(materialDisposals, 1);
    assert.equal(geometryDisposals, 0);
    dispose(group);
    assert.equal(geometryDisposals, 1);
  }
});
