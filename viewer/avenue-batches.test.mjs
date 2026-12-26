import { test } from "node:test";
import assert from "node:assert/strict";
import { Group } from "three";
import { facadeBatches } from "./avenue-batches.mjs";

test("lettering keeps its pixel insets and picking rows on a compact sheet", t => {
  const doc = globalThis.document;
  t.after(() => {
    if (doc === undefined) delete globalThis.document;
    else globalThis.document = doc;
  });
  let canvases = 0, painted = 0;
  const ctx = {
    save() {}, translate() {}, scale() {}, restore() {}, fillRect() {}, strokeRect() {},
    measureText: () => ({ width: 120 }),
    fillText() { painted++; },
  };
  globalThis.document = {
    createElement() {
      canvases++;
      return { getContext: () => ctx };
    },
  };
  for (const count of [0, 1, 3, 4, 5, 31, 64, 65]) {
    const group = new Group();
    const pens = facadeBatches(group, null, null, false);
    const draw = (id, row) => {
      const { sign } = pens.writer({ X: 10, Y: 10, row, u: 1, v: 0 });
      sign(1, 10, 2, 5, 1, "Shop " + id, 0, 0xffffff);
    };
    painted = canvases = 0;
    for (let i = 0; i < count; i++) draw(i, 100 + i);
    // A second face can point at the same label even when the sheet is full.
    if (count) draw(0, 200);
    const map = pens.finish();
    if (!count) {
      assert.equal(canvases, 0);
      assert.equal(group.children.length, 0);
      continue;
    }
    const labels = Math.min(64, count);
    assert.equal(canvases, 1);
    assert.equal(painted, labels);
    const [mesh] = group.children;
    assert.equal(mesh.material.map, map);
    const { width, height } = map.image;
    assert.equal(width, Math.min(4, labels) * 512);
    assert.equal(height, Math.ceil(labels / 4) * 96);
    const uv = mesh.geometry.attributes.uv;
    assert.equal(uv.count, 4 * (labels + 1));
    for (let n = 0; n <= labels; n++) {
      const i = n % labels, x = (i % 4) * 512, y = Math.floor(i / 4) * 96;
      assert.equal(mesh.userData.rows[n * 2], n === labels ? 200 : n + 100);
      for (const [a, b, k] of [[3, 93, 0], [509, 93, 1], [509, 3, 2], [3, 3, 3]]) {
        assert(Math.abs(width * uv.getX(4 * n + k) - x - a) < .001);
        assert(Math.abs(height * (1 - uv.getY(4 * n + k)) - y - b) < .001);
      }
    }
  }
});
