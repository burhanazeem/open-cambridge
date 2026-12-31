import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as T from "three";
import { createTerrain } from "./terrain.js";
import { circle } from "./cambridge-common.mjs";
import { HEIGHT, benches, civilWarMonument, lamps, monument, plaza } from "./civil-war-monument.mjs";

const terrain = createTerrain(JSON.parse(readFileSync(new URL("../data/terrain.json", import.meta.url))));
terrain.enabled = true;
const flat = { enabled: false, elevationAt: () => 0 };
const build = (x, y, land = terrain) => {
  const g = new T.Group();
  civilWarMonument(g, x, y, land);
  g.updateMatrixWorld(true);
  return g;
};

test("the monument is drawn once, whole and only near the Common", () => {
  const g = build(monument.x, monument.y);
  assert.deepEqual(g.children.map((m) => m.name), ["Civil War Monument circle, brick", "Civil War Monument circle, granite band", "Civil War Monument"]);
  for (const m of g.children) assert.ok(m.geometry.attributes.position.array.every(Number.isFinite), m.name);
  assert.ok(g.children[2].geometry.index.count / 3 < 40000, String(g.children[2].geometry.index.count / 3));
  assert.equal(build(monument.x + 1000, monument.y).children.length, 0);
});

test("the soldier's head meets the 2021 scan, with or without terrain", () => {
  const top = (land) => new T.Box3().setFromObject(build(monument.x, monument.y, land).children[2]).max.y;
  // The scan's highest return was 87.04 ft NAVD88 over paving at 28.3 ft.
  assert.ok(Math.abs(top(terrain) - 87.04) < 0.6, String(top(terrain)));
  assert.ok(Math.abs(top(flat) - 0.42 - HEIGHT) < 0.3, String(top(flat)));
});

test("lamps and benches stand on the paving, clear of the memorial circle to the west", () => {
  const from = ([x, y]) => Math.hypot(x - plaza.x, y - plaza.y);
  for (const p of lamps) assert.ok(from(p) > plaza.ring[0] - 1 && from(p) < plaza.ring[1] + 1, p.join());
  for (const p of benches) assert.ok(from(p) > 78 && from(p) < plaza.r + 2, p.join());
  assert.ok(Math.hypot(plaza.x - circle.x, plaza.y - circle.y) > plaza.r + circle.brick);
  // Lincoln and the soldier look southeast.
  assert.ok(monument.out[0] > 0.5 && monument.out[1] < -0.5);
});
