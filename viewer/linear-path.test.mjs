import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import * as T from "three";
import { bridgeBarriers } from "./bridge-barriers.mjs";
import { createTerrain } from "./terrain.js";
import { armchairs, chairs, gliders, onTerrace, tables } from "./linear-park.mjs";
import { bollards, boulders, columns, control, green, lamps, linearPath, marker, onAsphalt, outline, pathLift, racks, replacedPathFence, ropes, sign, steps, wheels, wrapped } from "./linear-path.mjs";

const terrain = createTerrain(JSON.parse(readFileSync(new URL("../data/terrain.json", import.meta.url))));
terrain.enabled = true;
const unzip = (name) => JSON.parse(gunzipSync(readFileSync(new URL("../walk/" + name, import.meta.url))));
const g = new T.Group();
g.userData.lampHeads = [];
linearPath(g, -4600, 7179, terrain);
g.updateMatrixWorld(true);
const furniture = g.children.find((m) => m.name === "Linear Park path furniture"), named = (name) => g.children.find((m) => m.name === "Linear Park " + name);
const middle = [[-4740, 7167], [-4650, 7182], [-4560, 7183], [-4500, 7178], [-4420, 7171], [-4340, 7165], [-4290, 7161]];

test("the path is drawn once, whole and only nearby", () => {
  assert.equal(g.children.filter((m) => m.name.endsWith("asphalt")).length, 1);
  let faces = 0;
  for (const m of g.children) {
    assert.ok(m.geometry.attributes.position.array.every(Number.isFinite), m.name);
    faces += m.geometry.index.count / 3;
  }
  assert.ok(faces < 38000, String(faces));
  const far = new T.Group();
  assert.equal(linearPath(far, -4600, 9000, terrain), null);
  assert.equal(far.children.length, 0);
});

test("the asphalt runs unbroken from the gateway to the loop and lies on the ground", () => {
  for (const [x, y] of middle) assert.ok(onAsphalt(x, y), `${x} ${y}`);
  const p = named("path, asphalt").geometry.attributes.position;
  for (let i = 0; i < p.count; i++) assert.ok(Math.abs(p.getY(i) - terrain.elevationAt(p.getX(i), -p.getZ(i)) - 0.435) < 0.01);
  const n = named("path, asphalt").geometry.attributes.normal;
  for (let i = 0; i < n.count; i++) assert.ok(n.getY(i) > 0.9);
  assert.ok(!onAsphalt(-4300, 7140));
  assert.ok(outline.length > 60 && green.length > 30);
});

test("the path leaves the brick terrace and its furniture clear", () => {
  for (const [x, y] of [...tables, ...chairs, ...armchairs, ...gliders]) assert.ok(onTerrace(x, y) && !onAsphalt(x, y), `${x} ${y}`);
});

test("nothing solid stands on the asphalt", () => {
  for (const [x, y] of [...columns, ...lamps, ...racks, ...bollards, ...boulders, marker, sign, wrapped, control, [wheels.x, wheels.y]]) assert.ok(!onAsphalt(x, y), `${x} ${y}`);
  assert.deepEqual([columns, lamps, racks, bollards].map((l) => l.length), [6, 6, 5, 7]);
  for (const line of ropes) assert.ok(line.length > 2);
});

test("every lamp lights the path", () => {
  assert.equal(g.userData.lampHeads.length, lamps.length);
  for (const v of g.userData.lampHeads) assert.ok(v.y - terrain.elevationAt(v.x, -v.z) > 14);
});

test("people walk the whole path and go around the fixed things", () => {
  const barriers = bridgeBarriers(terrain, furniture);
  middle.slice(1).forEach((to, i) => {
    const end = barriers.move(...middle[i], to, terrain.elevationAt(...middle[i]));
    assert.ok(Math.hypot(end[0] - to[0], end[1] - to[1]) < 0.5, String(to));
  });
  for (const [x, y] of [...columns, ...lamps, ...racks]) {
    const end = barriers.move(x, y - 4, [x, y], terrain.elevationAt(x, y));
    assert.ok(Math.hypot(end[0] - x, end[1] - y) > 0.9, `${x} ${y}`);
  }
});

test("the steps climb evenly to the bank, and the bank runs out on the ground", () => {
  const x = (steps.west + steps.east) / 2;
  let last = 0;
  for (let y = steps.foot + 0.5; y > steps.foot - 10; y -= 0.1) {
    const h = pathLift(x, y);
    assert.ok(Math.abs(h - last) < steps.rise + 0.05, `${y} ${h}`);
    last = h;
  }
  assert.ok(pathLift(x, steps.foot - 4) > 1.8);
  for (const [a, b] of [...middle, [-4800, 7140], [-4730, 7140], [-4760, 7110]]) assert.equal(pathLift(a, b), 0);
});

test("only the two City fences that were measured again are replaced", () => {
  const { fences } = unzip("ancillaries.json.gz");
  const gone = fences.filter(([id, kind, , path]) => replacedPathFence(id, kind, path)).map(([id]) => id);
  assert.deepEqual(gone, [6613, 13067]);
});
