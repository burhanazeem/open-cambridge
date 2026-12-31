import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import * as T from "three";
import { createTerrain } from "./terrain.js";
import { stationWork } from "./districts.mjs";
import { FINIAL, nearWashingtonGate, walls, washington, washingtonGate } from "./washington-gate.mjs";

const read = (name) => readFileSync(new URL("../" + name, import.meta.url));
const terrain = createTerrain(JSON.parse(read("data/terrain.json")));
terrain.enabled = true;
const build = (x, y) => {
  const g = new T.Group();
  washingtonGate(g, x, y, terrain);
  g.updateMatrixWorld(true);
  return g;
};
const { x: X, y: Y } = washington, g = build(X, Y), base = terrain.elevationAt(X, Y) + 0.42, U = [0.799, 0.602], O = [0.602, -0.799];
const { walls: cityWalls } = JSON.parse(gunzipSync(read("walk/ancillaries.json.gz")));

test("the gate is drawn once, whole and only nearby", () => {
  assert.deepEqual(g.children.map((m) => m.name), ["Washington Gate stonework", "Washington Gate ironwork"]);
  for (const m of g.children) assert.ok(m.geometry.attributes.position.array.every(Number.isFinite), m.name);
  const count = g.children.reduce((n, m) => n + m.geometry.index.count / 3, 0);
  assert.ok(count < 30000, String(count));
  assert.equal(nearWashingtonGate(X + 1000, Y), false);
  assert.equal(build(X + 1000, Y).children.length, 0);
});

test("the stone balls meet the scan's height and the walls meet the City's corners", () => {
  const top = new T.Box3().setFromObject(g.children[0]).max.y - base;
  assert.ok(Math.abs(top - FINIAL) < 0.05, String(top));
  const at = (a, o) => [X + a * U[0] + o * O[0], Y + a * U[1] + o * O[1]], { corner, wing } = washington;
  const near = ([x, y], u, v) => Math.hypot(x - u / 10, y - v / 10) < 0.8;
  const [north, south] = [walls.get(7170), walls.get(7171)];
  assert.ok(near(at(corner, 0), north[2], north[3]) && near(at(corner, wing), north[4], north[5]));
  assert.ok(near(at(-corner, 0), south[2], south[3]) && near(at(-corner, wing), south[0], south[1]));
});

test("the way through stays open at head height", () => {
  for (const a of [-3, 0, 3]) for (const h of [1, 5.5, 7]) {
    const from = new T.Vector3(X + a * U[0] - 6 * O[0], base + h, -(Y + a * U[1] - 6 * O[1])), way = new T.Vector3(O[0], 0, -O[1]);
    assert.equal(new T.Raycaster(from, way, 0, 12).intersectObjects(g.children).length, 0, `${a}, ${h}`);
  }
});

test("only the matching City walls give way", () => {
  const sites = Object.assign(new Map(), { washingtonGate: true });
  assert.deepEqual(cityWalls.filter(([id, kind, , path]) => stationWork(sites, id, kind, path)).map((w) => w[0]).sort(), [...walls.keys()]);
  const [id, kind, , path] = cityWalls.find((w) => w[0] === 7170);
  assert.ok(!stationWork(new Map(), id, kind, path));
  assert.ok(!stationWork(sites, id, kind, path.with(0, 0)));
});
