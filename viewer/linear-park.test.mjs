import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import * as T from "three";
import { bridgeBarriers } from "./bridge-barriers.mjs";
import { createTerrain } from "./terrain.js";
import { armchairs, chairs, gliders, linearPark, onTerrace, site, size, tables } from "./linear-park.mjs";

const terrain = createTerrain(JSON.parse(readFileSync(new URL("../data/terrain.json", import.meta.url))));
terrain.enabled = true;
const streets = JSON.parse(gunzipSync(readFileSync(new URL("../walk/streets.json.gz", import.meta.url))));
const build = (x, y) => {
  const g = new T.Group();
  linearPark(g, x, y, terrain);
  g.updateMatrixWorld(true);
  return g;
};
const g = build(site.x, site.y);

test("the terrace and its furniture are drawn once, whole and only nearby", () => {
  assert.deepEqual(g.children.map((m) => m.name), ["Linear Park terrace, brick", "Linear Park terrace, edge course", "Linear Park tables and chairs"]);
  for (const m of g.children) assert.ok(m.geometry.attributes.position.array.every(Number.isFinite), m.name);
  assert.ok(g.children[2].geometry.index.count / 3 < 32000, String(g.children[2].geometry.index.count / 3));
  assert.equal(build(site.x + 1000, site.y).children.length, 0);
});

test("the plan's four tables, eight chairs, four armchairs and two gliders stand on the brick", () => {
  assert.deepEqual([tables, chairs, armchairs, gliders].map((l) => l.length), [4, 8, 4, 2]);
  for (const [x, y] of [...tables, ...chairs, ...armchairs, ...gliders]) assert.ok(onTerrace(x, y), `${x} ${y}`);
});

test("each chair faces its table without touching it", () => {
  chairs.forEach(([x, y, face], i) => {
    const [a, b] = tables[i >> 1], d = Math.hypot(a - x, b - y), t = (face * Math.PI) / 180;
    assert.ok(d > 2.3 && d < 3.3, `${i} ${d}`);
    assert.ok(((a - x) * Math.cos(t) + (b - y) * Math.sin(t)) / d > 0.85, String(i));
  });
});

test("the brick curves around the City's trees", () => {
  const close = streets.trees.filter(([x, y]) => Math.hypot(x / 10 - site.x, y / 10 - site.y) < 32);
  assert.ok(close.length > 2);
  for (const [x, y] of close) assert.ok(!onTerrace(x / 10, y / 10), `${x} ${y}`);
});

test("everything rests on the ground at its real height", () => {
  const box = new T.Box3().setFromObject(g.children[2]), around = tables.map(([x, y]) => terrain.elevationAt(x, y));
  assert.ok(box.min.y > Math.min(...around) - 0.5 && box.min.y < Math.max(...around) + 0.5);
  assert.ok(box.max.y < Math.max(...around) + size.glider.height + 1.5);
});

test("people walk between the tables and around each one", () => {
  const barriers = bridgeBarriers(terrain, g);
  for (const [x, y] of tables) {
    const feet = terrain.elevationAt(x, y), end = barriers.move(x, y - 5, [x, y + 0.2], feet);
    assert.ok(Math.hypot(end[0] - x, end[1] - y) > 1, String(end));
    assert.ok(!barriers.vault(...end, feet, [0, 1]));
  }
  const through = barriers.move(-4764, 7170, [-4764, 7183], terrain.elevationAt(-4764, 7176));
  assert.ok(Math.hypot(through[0] + 4764, through[1] - 7183) < 0.1, String(through));
});
