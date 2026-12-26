import test from "node:test";
import assert from "node:assert/strict";
import { Scene } from "three";
import { walkStorefronts } from "./walk-storefronts.js";

test("a long walk reuses recent signs and releases older canvases, textures and materials", async t => {
  const places = Array.from({ length: 50 }, (_, id) =>
    ({ id, name: "Shop " + id, category: "shop", point: [id * 600, 0] }));
  t.mock.method(globalThis, "fetch", async () => Response.json({ layer: "storefronts", places, trucks: [] }));
  const pen = new Proxy({ measureText: () => ({ width: 100 }) }, { get: (obj, key) => obj[key] ?? (() => {}) });
  globalThis.document = { createElement: () => ({ getContext: () => pen }) };
  globalThis.Path2D = class {};
  t.after(() => { delete globalThis.document; delete globalThis.Path2D; });
  const shops = await walkStorefronts(new Scene(), { byRow: new Map(), buildings: [], inside: () => false });
  shops.visible = true;
  const seen = new Set();
  let textures = 0, materials = 0;
  function visit(id) {
    shops.update(...places[id].point);
    assert.equal(shops.count, 1);
    const [sprite] = shops.group.children;
    assert.ok(sprite.visible && sprite.material.map);
    assert.equal(sprite.userData.items[0].name, places[id].name);
    const label = sprite.material;
    if (!seen.has(label)) {
      seen.add(label);
      label.map.addEventListener("dispose", () => textures++);
      label.addEventListener("dispose", () => materials++);
    }
    return label;
  }
  const first = visit(0);
  visit(1);
  assert.equal(visit(0), first);
  for (let i = 2; i < places.length; i++) visit(i);
  assert.deepEqual([textures, materials], [22, 22]);
  assert.equal(first.map, null);
  assert.notEqual(visit(0), first);
  shops.visible = false;
  assert.equal(shops.count, 0);
  assert.deepEqual([textures, materials], [seen.size, seen.size]);
  shops.visible = true;
  visit(0);
  assert.equal(seen.size, places.length + 2);
});
