import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { generateTrees, generateTreeSteps, greenery, treeTransfers } from "./green.js";
import { barkRelief } from "./bark-relief.mjs";
import { dispose, disposeMaterials } from "./dispose.js";

function mockCanvas(t) {
  const noop = () => {};
  const ctx = {
    createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
    putImageData: t.mock.fn(), save: noop, translate: noop, scale: noop, restore: noop,
    beginPath: noop, moveTo: noop, quadraticCurveTo: noop, lineTo: noop, fill: noop, stroke: noop,
  };
  const createElement = t.mock.fn(() => ({ getContext: () => ctx }));
  globalThis.document = { createElement };
  t.after(() => { delete globalThis.document; });
  return createElement;
}

test("MapSynth furrows tile on the existing bark sheet without a visible seam", (t) => {
  assert.match(barkRelief, /^[0-9a-f]{16384}$/);
  const canvases = mockCanvas(t);
  const scene = new T.Group();
  // A fresh namespace avoids the shared texture cache from another test.
  const trees = greenery({ ...T }, scene, 0, { castShadows: true });
  trees.tree(10, 20);
  trees.finish();
  assert.equal(canvases.mock.callCount(), 2);
  const { map } = scene.children[0].material;
  const { width, height } = map.image;
  assert.deepEqual([width, height], [512, 1024]);
  assert.equal(map.wrapS, T.RepeatWrapping);
  assert.equal(map.wrapT, T.RepeatWrapping);
  const { data } = map.image.getContext("2d").putImageData.mock.calls[0].arguments[0];
  const value = (x, y) => data[4 * (x + y * width)];
  // Compare the join with adjacent pixels inside the texture, allowing for grain.
  for (const [across, along, pixel] of [
    [width, height, value],
    [height, width, (y, x) => value(x, y)],
  ]) {
    let seam = 0, interior = 0;
    for (let i = 0; i < along; i++) {
      seam += Math.abs(pixel(0, i) - pixel(across - 1, i));
      for (let j = 1; j < across; j++) interior += Math.abs(pixel(j, i) - pixel(j - 1, i));
    }
    const average = interior / (across - 1);
    assert.ok(average / along > 2, "bark contains texture");
    assert.ok(seam < 1.5 * average, "no abrupt jump at the repeating edge");
  }
  dispose(scene);
});

test("tree sheets survive block disposal while geometry and lighting are local", (t) => {
  const createElement = mockCanvas(t);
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

test("tree geometry transfers without a canvas and mounts with the same data as inline trees", (t) => {
  const points = [[10, 20], [1.3, -2.6, 6], [-8, -10, 36, true], ["shrub", 6, -2, 4.5, 3.2]];
  const dense = Array.from({ length: 85 }, (_, i) => [i * 4.3, -20, 28]);
  const cases = [[points, false], [dense, true], [[], true]].map(([trees, castShadows]) => {
    const buffers = generateTrees({ Vector3: T.Vector3 }, trees, 3, castShadows);
    const transfer = treeTransfers(buffers);
    const received = structuredClone(buffers, { transfer });
    assert.ok(transfer.every((buffer) => buffer.byteLength === 0));
    return { trees, castShadows, received };
  });
  assert.ok(cases[0].received.wood.ix instanceof Uint16Array);
  assert.ok(cases[1].received.wood.ix instanceof Uint32Array);
  assert.equal(cases[1].received.shadows, null);
  assert.deepEqual(treeTransfers(cases[2].received), []);

  mockCanvas(t);
  for (const { trees, castShadows, received } of cases) {
    const inline = new T.Group(), worker = new T.Group();
    const flora = greenery(T, inline, 3, { castShadows });
    for (const point of trees) {
      if (point[0] === "shrub") flora.shrub(...point.slice(1));
      else flora.tree(...point);
    }
    flora.finish();
    greenery(T, worker, 3, { castShadows }).finish(received);
    const transferred = new Set(treeTransfers(received));
    assert.equal(worker.children.length, inline.children.length);
    for (const [i, mesh] of worker.children.entries()) {
      const expected = inline.children[i];
      assert.equal(mesh.name, expected.name);
      assert.equal(mesh.castShadow, castShadows);
      assert.equal(mesh.material.map, expected.material.map);
      assert.deepEqual(Object.keys(mesh.geometry.attributes), Object.keys(expected.geometry.attributes));
      const attributes = (g) => [...Object.values(g.attributes), g.index];
      const reference = attributes(expected.geometry);
      for (const [j, attr] of attributes(mesh.geometry).entries()) {
        assert.equal(attr.constructor, reference[j].constructor);
        assert.equal(attr.itemSize, reference[j].itemSize);
        assert.deepEqual(attr.array, reference[j].array);
        assert.ok(transferred.delete(attr.array.buffer), "each attribute wraps a transferred buffer");
      }
    }
    assert.equal(transferred.size, 0);
    dispose(inline);
    dispose(worker);
  }
});

test("inline tree and shrub batches can finish more than once without stale crown data", (t) => {
  mockCanvas(t);
  const group = new T.Group();
  const flora = greenery(T, group, 2);
  flora.tree(20, 10);
  flora.shrub(0, 1);
  flora.finish();
  flora.shrub(1, 2);
  flora.finish();
  flora.finish();
  assert.equal(group.children.length, 5);
  const { position, crownOffset, leafTone } = group.children[3].geometry.attributes;
  assert.equal(crownOffset.count, position.count);
  assert.equal(leafTone.count, position.count);
  assert.ok(crownOffset.array.every((value) => value === 0));
  assert.ok(leafTone.array.every((value) => value === 1));
  dispose(group);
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

test("a block swap frees old geometry immediately and releases its materials once after drawing", () => {
  const pending = new Set(), scene = new T.Scene(), group = new T.Group();
  const material = new T.MeshBasicMaterial({ map: new T.Texture() });
  const geometry = new T.BoxGeometry(), released = [];
  for (const item of [material, material.map, geometry])
    item.addEventListener("dispose", () => released.push(item));
  group.add(new T.Mesh(geometry, material), new T.Mesh(new T.BoxGeometry(), material));
  scene.add(group);
  dispose(group, pending);
  assert.equal(group.parent, null);
  assert.deepEqual(released, [geometry]);
  assert.equal(pending.size, 1);
  disposeMaterials(pending);
  disposeMaterials(pending);
  assert.equal(pending.size, 0);
  assert.deepEqual(released, [geometry, material.map, material]);
});

test("inline fallback pauses between tree batches and matches worker geometry", () => {
  const points = Array.from({ length: 20 }, (_, i) => [i * 12, -20, 12, true]);
  points.push(["shrub", 9, 5, 3, 4]);
  const steps = generateTreeSteps(T, points, 0, true);
  const result = [];
  let step;
  while (!(step = steps.next()).done) result.push(step.value);
  assert.ok(result.length >= 2);
  assert.ok(result.every(value => value === undefined));
  assert.deepEqual(step.value, generateTrees(T, points, 0, true));
});
