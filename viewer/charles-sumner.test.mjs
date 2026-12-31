import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import * as T from "three";
import { createTerrain } from "./terrain.js";
import { stationWork } from "./districts.mjs";
import { HEIGHT, charlesSumner, fences, inside, islandLift, nearSumner, statue } from "./charles-sumner.mjs";

const read = (name) => readFileSync(new URL("../" + name, import.meta.url));
const terrain = createTerrain(JSON.parse(read("data/terrain.json")));
terrain.enabled = true;
const build = (x, y) => {
  const g = new T.Group();
  charlesSumner(g, x, y, terrain);
  g.updateMatrixWorld(true);
  return g;
};
const g = build(statue.x, statue.y);

test("Sumner, his lawn and the fence are drawn once, and only nearby", () => {
  assert.deepEqual(g.children.map((m) => m.name), ["Charles Sumner island lawn", "Statue of Charles Sumner", "Charles Sumner island fence", "Sumner's name on the plinth"]);
  for (const m of g.children) assert.ok(m.geometry.attributes.position.array.every(Number.isFinite), m.name);
  const count = g.children.reduce((n, m) => n + m.geometry.index.count / 3, 0);
  assert.ok(count < 20000, String(count));
  assert.equal(nearSumner(statue.x + 1000, statue.y), false);
  assert.equal(build(statue.x + 1000, statue.y).children.length, 0);
});

test("the statue stands clear of the fence, at the height in the 2021 scan", () => {
  const box = new T.Box3().setFromObject(g.children[1]), ground = terrain.elevationAt(statue.x, statue.y) + 0.62;
  assert.ok(Math.abs(box.max.y - ground - HEIGHT) < 0.25, String(box.max.y - ground));
  for (const x of [box.min.x, box.max.x]) for (const z of [box.min.z, box.max.z]) assert.ok(inside(x, -z) > 3);
});

test("the mound meets the scan and is level with the sidewalk at the fence", () => {
  const top = terrain.elevationAt(-1840, -1150) + 0.52 + islandLift(-1840, -1150);
  assert.ok(Math.abs(top - 31.9) < 0.4, String(top));
  assert.ok(islandLift(statue.x, statue.y) < 0.05);
  for (const path of fences.values()) for (let i = 0; i < path.length; i += 2) assert.ok(islandLift(path[i] / 10, path[i + 1] / 10) < 0.02);
  for (let x = -1880; x < -1790; x += 3) for (let y = -1240; y < -1100; y += 3) {
    if (inside(x, y) < 0) assert.equal(islandLift(x, y), 0);
    assert.ok(Math.abs(islandLift(x, y) - islandLift(x + 1, y)) < 0.75, `${x} ${y}`);
  }
  // The lawn faces up everywhere.
  const n = g.children[0].geometry.attributes.normal;
  for (let i = 0; i < n.count; i++) assert.ok(n.getY(i) > 0.7);
});

test("only the matching City fence gives way", () => {
  const { fences: all } = JSON.parse(gunzipSync(read("walk/ancillaries.json.gz")));
  const sites = Object.assign(new Map(), { sumner: true });
  assert.deepEqual(all.filter(([id, kind, , path]) => stationWork(sites, id, kind, path)).map((f) => f[0]), [...fences.keys()]);
  const [id, kind, , path] = all.find((f) => f[0] === 13478);
  assert.equal(stationWork(new Map(), id, kind, path), false);
  assert.equal(stationWork(sites, id, kind, path.with(0, 0)), false);
});
