import test from "node:test";
import assert from "node:assert/strict";
import { Group } from "three";
import { addPilot, buildPilot, mountPilot, pilotTransfers, selectPilot } from "./pilot.js";
import { dispose } from "./dispose.js";

function transferPilot(selected) {
  const batches = buildPilot(structuredClone(selected));
  const transfer = pilotTransfers(batches);
  const received = structuredClone(batches, { transfer });
  assert.ok(transfer.every(b => b.byteLength === 0));
  return received;
}

test("a returning block reuses the painted maps but owns its reflections and number plates", (t) => {
  const noop = () => {};
  const numbers = [];
  const ctx = {
    createLinearGradient: () => ({ addColorStop: noop }),
    getImageData: () => ({ data: new Uint8ClampedArray(4) }),
    fillRect: noop, putImageData: noop, beginPath: noop, arc: noop, fill: noop,
    fillText: n => numbers.push(n),
  };
  const sizes = [];
  globalThis.document = { createElement: () => ({
    getContext() {
      sizes.push([this.width, this.height]);
      return ctx;
    },
  }) };
  t.after(() => { delete globalThis.document; });
  const first = new Group(), second = new Group();
  let glass;
  const ids = addPilot(first, 5855, -2447, 485, mat => { glass = mat; });
  const materials = new Set(first.children.map(mesh => mesh.material));
  const shared = new Set([...materials].filter(m => m.userData.sharedMap && m.map).map(m => m.map));
  const plates = [...materials].filter(m => m.map && !m.userData.sharedMap).map(m => m.map);
  assert.ok(shared.has(glass.map));
  assert.ok(plates.length);
  const released = new Set();
  for (const obj of [...shared, ...plates, glass]) obj.addEventListener("dispose", () => released.add(obj));
  dispose(first);
  assert.deepEqual(released, new Set([...plates, glass]));
  const paints = sizes.length;
  const labels = numbers.splice(0);
  const batches = transferPilot(selectPilot(5855, -2447, 485));
  assert.equal(sizes.length, paints, "building geometry never paints textures");
  const again = mountPilot(second, batches, mat => {
    assert.notEqual(mat, glass);
    assert.equal(mat.map, glass.map);
  });
  assert.deepEqual(again, ids);
  assert.deepEqual(numbers, labels);
  assert.equal(labels.length, plates.length);
  assert.deepEqual(sizes.slice(paints), plates.map(() => [128, 40]));
  for (const { material } of second.children)
    if (material.userData.sharedMap && material.map) assert.ok(shared.has(material.map));
  dispose(second);
});

test("transferred pilot batches preserve site exclusions, draw order, attributes and bounds", () => {
  const at = [5855, -2447, 85];
  const omit = new Set(["435-17", "404-3"]);
  const inline = new Group(), worker = new Group();
  const original = addPilot(inline, ...at, undefined, omit);
  const sites = selectPilot(...at, omit);
  assert.deepEqual(sites.map(b => b.id), ["435-23", "435-10", "435-1"]);
  const batches = transferPilot(sites);
  const transferred = new Set(pilotTransfers(batches));
  let glass;
  const ids = mountPilot(worker, batches, mat => { glass = mat; });
  assert.deepEqual([...ids], [...original]);
  assert.equal(worker.children.length, inline.children.length);
  const walls = worker.children.filter(mesh => mesh.geometry.attributes.wallInfo);
  assert.ok(walls.length);
  for (const {geometry: {attributes: a}} of walls) {
    assert.equal(a.wallInfo.count, a.position.count);
    assert.ok(a.wallInfo.getX(0) > 0);
  }
  const glassPanes = worker.children.filter(mesh => mesh.userData.pilotGlass);
  assert.ok(glassPanes.length);
  for (const {geometry: {attributes: a}} of glassPanes) {
    assert.equal(a.room.count, a.position.count);
    assert.equal(a.pane.count, a.position.count);
    assert.ok(a.room.array.every(Number.isFinite) && a.pane.array.every(Number.isFinite));
  }
  for (const [i, mesh] of worker.children.entries()) {
    const before = inline.children[i];
    assert.equal(mesh.name, before.name);
    assert.deepEqual(mesh.userData, before.userData);
    assert.equal(mesh.receiveShadow, true);
    assert.equal(mesh.castShadow, before.castShadow);
    assert.equal(mesh.userData.pilotGlass, mesh.material === glass);
    assert.deepEqual(mesh.geometry.boundingSphere, before.geometry.boundingSphere);
    const attrs = g => [...Object.values(g.attributes), g.index];
    const expected = attrs(before.geometry);
    for (const [j, attr] of attrs(mesh.geometry).entries()) {
      assert.equal(attr.constructor, expected[j].constructor);
      assert.equal(attr.itemSize, expected[j].itemSize);
      assert.deepEqual(attr.array, expected[j].array);
      assert.ok(transferred.delete(attr.array.buffer), "attribute reuses the transferred buffer");
    }
  }
  assert.equal(transferred.size, 0);
  dispose(inline);
  dispose(worker);
});

test("an empty pilot selection leaves the scene and glass alone", () => {
  const scene = new Group();
  const batches = transferPilot(selectPilot(0, 0, 0));
  assert.deepEqual(mountPilot(scene, batches, assert.fail), new Set());
  assert.equal(scene.children.length, 0);
});
