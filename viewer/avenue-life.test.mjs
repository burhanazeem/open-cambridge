import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { createHash } from "node:crypto";
import * as T from "three";
import { avenueLife, selectFigures } from "./avenue-life.mjs";
import { dispose } from "./dispose.js";
import { drawFurniture } from "./furniture.js";
import data from "../walk/avenue-life.json" with { type: "json" };

const file = (name) => readFileSync(new URL("../" + name, import.meta.url));
const hash = (bytes) => createHash("sha256").update(bytes).digest("hex");
const solid = new T.MeshLambertMaterial({ vertexColors: true });
solid.userData.shared = true;
const mats = { solid: { mat: solid } };
const central = [2230.41, -4541.26];
const triangles = (group) =>
  group.children.reduce((n, mesh) => n + (mesh.geometry.index.count * (mesh.count ?? 1)) / 3, 0);

test("avenue positions stay tied to the mapped street and building snapshots", () => {
  assert.equal(hash(gunzipSync(file("walk/streets.json.gz"))), data.streets);
  assert.equal(hash(file("walk/sites.dat")), data.sites);
  assert.equal(hash(file("data/central-transit.json")), data.station);
  const seen = new Set(JSON.parse(file("walk/furniture.json")).map((row) => row.slice(0, 3).join("/")));
  const signals = [];
  for (const row of data.fixtures) {
    const [kind, x, y, info, index] = row;
    const key = row.slice(0, 3).join("/");
    assert(!seen.has(key), key);
    seen.add(key);
    assert([x, y, index].every(Number.isInteger) && index > 0);
    if (kind === "signal") {
      const [id, a, b, angle, primary, name] = info;
      assert(Math.hypot(a - x, b - y) <= 421);
      assert(Number.isFinite(angle) && [0, 1].includes(primary));
      assert.equal(typeof name, "string");
      signals.push(id);
    }
  }
  assert.equal(new Set(signals).size, 34);
  assert.equal(signals.filter((id) => id === 239).length, 6);
  assert.equal(new Set(data.cars.map((car) => car[3])).size, data.cars.length);
});

test("the street snapshot can reload, unload and scale down for phones", () => {
  const frames = [];
  for (const mobile of [false, true, false]) {
    const group = new T.Group();
    avenueLife(group, {}, ...central, mats, mobile);
    const count = triangles(group);
    assert(count > 10000 && count < (mobile ? 50000 : 125000));
    assert(group.children.length <= 8);
    const actor = group.children.find((o) => o.name.includes("pedestrians"));
    assert(actor);
    assert(actor.geometry.attributes.position.array.every(Number.isFinite));
    for (const mesh of group.children) {
      if (mesh.instanceMatrix) assert(mesh.instanceMatrix.array.every(Number.isFinite));
      assert(!mesh.userData.rows);
    }
    frames.push(hash(actor.geometry.attributes.position.array));
    let disposed = false;
    actor.geometry.addEventListener("dispose", () => (disposed = true));
    dispose(group);
    assert(disposed);
  }
  assert.notEqual(frames[0], frames[1]);
  assert.equal(frames[0], frames[2]);
  const phone = selectFigures(...central, true);
  assert(phone.people.length <= 18 && phone.cars.length <= 5);
});

test("the layer leaves other streets alone and preserves the Hampshire signal path", () => {
  const group = new T.Group();
  avenueLife(group, {}, 3531.8, -2085.4, mats);
  assert.equal(group.children.length, 0);
  const phase = drawFurniture(group, JSON.parse(file("walk/furniture.json")), 3531.8, -2085.4, mats);
  const lights = group.children.find((o) => o.name === "Hampshire lenses");
  const neutral = lights.instanceColor.array.slice();
  phase("red", "green");
  assert.notDeepEqual(neutral, lights.instanceColor.array);
  dispose(group);
});
