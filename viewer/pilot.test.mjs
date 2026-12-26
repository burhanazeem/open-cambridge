import test from "node:test";
import assert from "node:assert/strict";
import { Group } from "three";
import { addPilot } from "./pilot.js";
import { dispose } from "./dispose.js";

test("a returning block reuses the painted maps but owns its reflections and number plates", (t) => {
  const noop = () => {};
  const ctx = {
    createLinearGradient: () => ({ addColorStop: noop }),
    getImageData: () => ({ data: new Uint8ClampedArray(4) }),
    fillRect: noop, putImageData: noop, beginPath: noop, arc: noop, fill: noop, fillText: noop,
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
  const again = addPilot(second, 5855, -2447, 485, mat => {
    assert.notEqual(mat, glass);
    assert.equal(mat.map, glass.map);
  });
  assert.deepEqual(again, ids);
  assert.deepEqual(sizes.slice(paints), plates.map(() => [128, 40]));
  for (const { material } of second.children)
    if (material.userData.sharedMap && material.map) assert.ok(shared.has(material.map));
  dispose(second);
});
