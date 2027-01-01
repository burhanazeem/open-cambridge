import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as T from "three";
import { readCity } from "./context.js";
import { createTerrain } from "./terrain.js";
import { createWalls } from "./roam.mjs";
import { HEIGHT, johnHarvard, statue } from "./john-harvard.mjs";

const root = new URL("../", import.meta.url);
globalThis.fetch = async (p) => new Response(readFileSync(new URL(String(p).split("?")[0], root)));
const { B, water } = await readCity();
const terrain = createTerrain(JSON.parse(readFileSync(new URL("data/terrain.json", root))), water);
terrain.enabled = true;
const build = (x, y) => {
  const g = new T.Group();
  johnHarvard(g, x, y, terrain);
  g.updateMatrixWorld(true);
  return g;
};
const paving = terrain.elevationAt(statue.x, statue.y) + 0.5;

test("John Harvard is drawn once, whole and only nearby", () => {
  const g = build(statue.x, statue.y);
  assert.deepEqual(g.children.map((m) => m.name), ["John Harvard", "John Harvard, Founder, 1638", "Bronze seal on the John Harvard pedestal", "Bronze seal on the John Harvard pedestal"]);
  for (const m of g.children) assert.ok(m.geometry.attributes.position.array.every(Number.isFinite), m.name);
  assert.ok(g.children[0].geometry.index.count / 3 < 9000);
  assert.equal(build(statue.x + 1000, statue.y).children.length, 0);
});

test("he sits where the 2021 scan found him, facing away from University Hall", () => {
  const box = new T.Box3().setFromObject(build(statue.x, statue.y).children[0]);
  assert.ok(Math.abs(box.max.y - paving - HEIGHT) < 0.1);
  assert.ok(Math.abs(HEIGHT - 9.5) < 0.6, "the scan's highest return was 9.5 ft above the paving");
  const hall = createWalls(B.filter((b) => b[4] === 7701));
  assert.ok(!hall.inside(statue.x + statue.out[0] * 6, statue.y + statue.out[1] * 6));
  assert.ok(hall.inside(statue.x - statue.out[0] * 12, statue.y - statue.out[1] * 12));
  // The step and the setts around it stay clear of the wall.
  const side = [-statue.out[1], statue.out[0]];
  for (const a of [-5.7, 0, 5.7]) assert.ok(!hall.inside(statue.x + side[0] * a - statue.out[0] * 6.2, statue.y + side[1] * a - statue.out[1] * 6.2));
});
