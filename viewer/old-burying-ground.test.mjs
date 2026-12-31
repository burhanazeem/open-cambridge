import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import * as T from "three";
import { createTerrain } from "./terrain.js";
import { burying, headstones, nearBurying, oldBuryingGround, stone, tombs } from "./old-burying-ground.mjs";

const read = (name) => readFileSync(new URL("../" + name, import.meta.url));
const terrain = createTerrain(JSON.parse(read("data/terrain.json")));
terrain.enabled = true;
const build = (x, y) => {
  const g = new T.Group();
  oldBuryingGround(g, x, y, terrain);
  return g;
};
const inside = (x, y, r) => {
  let odd = false;
  for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
    const [a, b, c, d] = [r[i], r[i + 1], r[j], r[j + 1]].map((v) => v / 10);
    if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) odd = !odd;
  }
  return odd;
};

test("the burying ground is drawn once, cheaply and only nearby", () => {
  const g = build(burying.x, burying.y), cut = g.children.filter((m) => m.isInstancedMesh);
  assert.equal(cut.filter((m) => m.castShadow).reduce((n, m) => n + m.count, 0), headstones.length);
  assert.ok(g.children.length < 12);
  const count = g.children.reduce((n, m) => n + ((m.geometry.index ?? m.geometry.attributes.position).count / 3) * (m.count ?? 1), 0);
  assert.ok(count < 80000, String(count));
  for (const m of cut) assert.ok(m.instanceMatrix.array.every(Number.isFinite), m.name);
  assert.equal(nearBurying(burying.x + 1000, burying.y), false);
  assert.equal(build(burying.x + 1000, burying.y).children.length, 0);
});

test("stones stay on the lawn, clear of paths, buildings and each other", () => {
  const streets = JSON.parse(gunzipSync(read("walk/streets.json.gz"))), { B } = JSON.parse(gunzipSync(read("walk/sites.dat")));
  const close = (r) => r.some((v, i) => i % 2 === 0 && Math.hypot(v / 10 - burying.x, r[i + 1] / 10 - burying.y) < 400);
  const paved = [...streets.footpaths, ...streets.walks].filter((p) => p.some(close));
  const houses = B.flatMap((b) => b[3]).filter((p) => p.some(close));
  assert.ok(paved.length && houses.length);
  const all = [...headstones, ...tombs];
  for (const [x, y] of all) {
    assert.ok(!paved.some((p) => p.filter((r) => inside(x, y, r)).length % 2), `path ${x}, ${y}`);
    assert.ok(!houses.some((p) => inside(x, y, p[0])), `building ${x}, ${y}`);
  }
  all.forEach(([x, y], i) => all.slice(i + 1).forEach(([X, Y]) => assert.ok(Math.hypot(x - X, y - Y) > 1.2, `${x}, ${y}`)));
});

test("every stone keeps a believable size and the same shape each time", () => {
  headstones.forEach((_, i) => {
    const s = stone(i);
    assert.deepEqual(s, stone(i));
    assert.ok(s.w >= 0.9 && s.w <= 2.5 && s.h >= 0.9 && s.h <= 3.3 && s.kind >= 0 && s.kind < 4);
  });
  for (const [, , l, w, turn, h] of tombs) assert.ok(l > w && l < 8 && h > 0.7 && h < 4.6 && turn >= 0 && turn <= 180);
});
