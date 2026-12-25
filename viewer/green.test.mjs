import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { greenery } from "./green.js";
import { dispose } from "./dispose.js";

test("tree sheets survive block disposal while geometry and lighting are local", (t) => {
  const noop = () => {};
  const ctx = {
    createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
    putImageData: noop, save: noop, translate: noop, scale: noop, restore: noop,
    beginPath: noop, moveTo: noop, quadraticCurveTo: noop, lineTo: noop, fill: noop, stroke: noop,
  };
  const createElement = t.mock.fn(() => ({ getContext: () => ctx }));
  globalThis.document = { createElement };
  t.after(() => { delete globalThis.document; });

  function block(castShadows) {
    const group = new T.Group();
    const trees = greenery(T, group, 0, { castShadows });
    trees.tree(10, 20);
    trees.finish();
    return group;
  }
  const first = block(true);
  assert.equal(createElement.mock.callCount(), 2, "Walk needs no painted shade");
  const second = block(false);
  assert.equal(second.children.length, 3);
  const disposed = [];
  for (const { material, geometry } of second.children) {
    for (const obj of [geometry, material, material.map])
      obj.addEventListener("dispose", () => disposed.push(obj));
  }
  dispose(first);
  dispose(second);
  const third = block(false);
  assert.equal(createElement.mock.callCount(), 3);
  assert.equal(disposed.length, 6);
  for (const [i, { material, geometry }] of second.children.entries()) {
    assert.ok(disposed.includes(material) && disposed.includes(geometry));
    assert.notEqual(third.children[i].material, material);
    assert.equal(third.children[i].material.map, material.map);
    if (i < 2) assert.equal(first.children[i].material.map, material.map);
  }
  dispose(third);
});

test("block cleanup releases private maps once and leaves shared materials alone", () => {
  const scene = new T.Scene(), group = new T.Group();
  scene.add(group);
  const owned = new T.MeshBasicMaterial({ map: new T.Texture() });
  const shared = new T.MeshBasicMaterial({ map: new T.Texture() });
  shared.userData.shared = true;
  const disposed = [];
  for (const obj of [owned, owned.map, shared, shared.map])
    obj.addEventListener("dispose", () => disposed.push(obj));
  for (const material of [owned, owned, shared]) group.add(new T.Mesh(new T.BoxGeometry(), material));
  dispose(group);
  assert.equal(group.parent, null);
  assert.deepEqual(disposed, [owned.map, owned]);
});
