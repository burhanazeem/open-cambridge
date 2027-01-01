import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import * as T from "three";
import { createTerrain } from "./terrain.js";
import { stationWork } from "./districts.mjs";
import { fences, fort, fortLift, fortWashington, gate, guns, nearFort, pole, runs } from "./fort-washington.mjs";

const read = (name) => readFileSync(new URL("../" + name, import.meta.url));
const terrain = createTerrain(JSON.parse(read("data/terrain.json")));
terrain.enabled = true;
const build = (x, y) => {
  const g = new T.Group();
  fortWashington(g, x, y, terrain);
  g.updateMatrixWorld(true);
  return g;
};
const g = build(fort.x, fort.y), { fences: cityFences } = JSON.parse(gunzipSync(read("walk/ancillaries.json.gz")));

test("the fort is drawn once, within bounds and only nearby", () => {
  const meshes = [];
  g.traverse((m) => m.isMesh && meshes.push(m));
  const names = meshes.map((m) => m.name).filter((n) => n.startsWith("Fort Washington"));
  assert.equal(names.length, 6);
  assert.equal(new Set(names).size, 6);
  for (const m of meshes) assert.ok((m.instanceMatrix ?? m.geometry.attributes.position).array.every(Number.isFinite), m.name);
  const count = meshes.reduce((n, m) => n + ((m.geometry.index ?? m.geometry.attributes.position).count / 3) * (m.count ?? 1), 0);
  assert.ok(count < 130000, String(count));
  assert.equal(nearFort(fort.x + 1000, fort.y), false);
  assert.equal(build(fort.x + 1000, fort.y).children.length, 0);
});

test("four banks rise from level ground, with a cannon in each gap", () => {
  // Along the crest: bank, gap, bank, gap, bank, gap, bank.
  for (const [x, y] of [[2164, -7748], [2184, -7784], [2172, -7820], [2130, -7844]]) assert.ok(fortLift(x, y) > 3 && fortLift(x, y) < 4.5, `${x}, ${y}`);
  for (const q of guns) {
    assert.ok(fortLift(q.x, q.y) < 2.6, `${q.x}, ${q.y}`);
    // Each barrel points away from the middle of the fort.
    assert.ok(((q.x - fort.x) * q.out[0] + (q.y - fort.y) * q.out[1]) / Math.hypot(q.x - fort.x, q.y - fort.y) > 0.95);
    assert.ok(Math.abs(Math.hypot(...q.out) - 1) < 0.02);
  }
  for (let t = 0; t < 7; t += 0.2) assert.equal(fortLift(fort.x + 100 * Math.cos(t), fort.y + 100 * Math.sin(t)), 0);
  assert.ok(fortLift(pole.x, pole.y) < 1.2);
});

test("only the matching City fences give way, and the gate closes their gap", () => {
  const sites = Object.assign(new Map(), { fort: true });
  assert.deepEqual(cityFences.filter(([id, kind, , path]) => stationWork(sites, id, kind, path)).map((w) => w[0]).sort((a, b) => a - b), [...fences.keys()]);
  const [id, kind, , path] = cityFences.find((w) => w[0] === 4744);
  assert.ok(!stationWork(new Map(), id, kind, path));
  assert.ok(!stationWork(sites, id, kind, path.with(0, 0)));
  const ends = runs().flat().map(([x, y]) => Math.hypot(x - gate.x, y - gate.y)).sort((a, b) => a - b);
  assert.ok(Math.abs(ends[0] - gate.half - 1.2) < 0.4 && Math.abs(ends[1] - gate.half - 1.2) < 0.4, ends.slice(0, 3).join());
});
