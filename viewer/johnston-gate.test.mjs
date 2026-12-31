import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import * as T from "three";
import { createTerrain } from "./terrain.js";
import { stationWork } from "./districts.mjs";
import { FINIAL, gate, johnstonGate, lodge, nearJohnston, piers, walls } from "./johnston-gate.mjs";

const read = (name) => readFileSync(new URL("../" + name, import.meta.url));
const terrain = createTerrain(JSON.parse(read("data/terrain.json")));
terrain.enabled = true;
const build = (x, y) => {
  const g = new T.Group();
  johnstonGate(g, x, y, terrain);
  g.updateMatrixWorld(true);
  return g;
};
const g = build(gate.x, gate.y), base = terrain.elevationAt(gate.x, gate.y) + 0.42;
const { walls: cityWalls } = JSON.parse(gunzipSync(read("walk/ancillaries.json.gz")));

test("the gate is drawn once, whole and only nearby", () => {
  assert.deepEqual(g.children.map((m) => m.name), ["Johnston Gate brickwork", "Johnston Gate stonework", "Johnston Gate ironwork"]);
  for (const m of g.children) assert.ok(m.geometry.attributes.position.array.every(Number.isFinite), m.name);
  const count = g.children.reduce((n, m) => n + m.geometry.index.count / 3, 0);
  assert.ok(count < 45000, String(count));
  assert.equal(nearJohnston(gate.x + 1000, gate.y), false);
  assert.equal(build(gate.x + 1000, gate.y).children.length, 0);
});

test("the piers meet the 2021 scan's height and the City's wall ends", () => {
  const top = new T.Box3().setFromObject(g.children[1]).max.y - base;
  assert.ok(Math.abs(top - FINIAL) < 0.05, String(top));
  const south = walls.get(4652), north = walls.get(4653), near = ([x, y], X, Y) => Math.hypot(x - X / 10, y - Y / 10) < 1.6;
  assert.ok(near(piers.corner[1], south[2], south[3]) && near(piers.end[1], south[4], south[5]));
  assert.ok(near(piers.corner[0], north[2], north[3]) && near(piers.end[0], north[0], north[1]));
});

test("the roadway and both side passages stay open at head height", () => {
  const open = (from, to) => {
    const a = new T.Vector3(from[0], base + 5, -from[1]), d = new T.Vector3(to[0], base + 5, -to[1]).sub(a), l = d.length();
    return new T.Raycaster(a, d.normalize(), 0, l).intersectObjects(g.children).length === 0;
  };
  for (const s of [-4, 0, 4]) assert.ok(open([gate.x - 15 - 0.19 * s, gate.y + 3 - 0.98 * s], [gate.x + 15 - 0.19 * s, gate.y - 3 - 0.98 * s]), String(s));
  for (const k of [0, 1]) {
    const [x, y] = [0, 1].map((i) => (piers.end[k][i] + piers.fence[k][i]) / 2);
    assert.ok(open([x - 8, y + 1.5], [x + 8, y - 1.5]), String(k));
  }
  // The guard house stands inside the Yard, clear of the roadway.
  assert.ok(lodge.x > gate.x + 12 && lodge.y - gate.y > 8);
});

test("only the matching City walls give way", () => {
  const sites = Object.assign(new Map(), { johnston: true });
  assert.deepEqual(cityWalls.filter(([id, kind, , path]) => stationWork(sites, id, kind, path)).map((w) => w[0]).sort(), [...walls.keys()]);
  const [id, kind, , path] = cityWalls.find((w) => w[0] === 4652);
  assert.ok(!stationWork(new Map(), id, kind, path));
  assert.ok(!stationWork(sites, id, kind, path.with(0, 0)));
});
