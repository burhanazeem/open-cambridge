import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import * as T from "three";
import { dispose } from "./dispose.js";
import { drawFurniture } from "./furniture.js";
import { createTerrain, drapeGround } from "./terrain.js";
import { drawTactile } from "./tactile.mjs";
import panels from "../walk/tactile.json" with { type: "json" };
import data from "../data/terrain.json" with { type: "json" };
import avenue from "../walk/avenue-life.json" with { type: "json" };
import furniture from "../walk/furniture.json" with { type: "json" };

test("Each fitted panel keeps a unique nearby Cambridge ramp row", () => {
  const { rows } = JSON.parse(gunzipSync(readFileSync(new URL("../grid/core.json.gz", import.meta.url))));
  const ramps = new Map(rows.filter(r => r[0] === "ramp" && r[1] === "DPW_PedestrianRamps").map(r => [r[2], r[8][0]]));
  assert.ok(panels.length > 3000 && panels.length < ramps.size);
  for (const [id, x, y, angle] of panels) {
    assert.ok([id, x, y, angle].every(Number.isInteger));
    assert.ok(ramps.has(id), id);
    const [a, b] = ramps.get(id);
    assert.ok(Math.hypot(a - x, b - y) <= 60, id);
    ramps.delete(id);
  }
  assert.ok(ramps.has(2180), "Omit a plate that would cross a street lamp at Prospect");
  assert.ok(ramps.has(2344), "Keep the Harvard Square brick paving intact");
});

test("Fitted plates clear illustrated fixture supports and the flares avoid standing figures", () => {
  const reserved = [];
  for (const [kind, x, y, detail] of [...furniture, ...avenue.fixtures]) {
    if (kind === "signal") reserved.push([detail[1], detail[2], 10]);
    if (["grate", "rack", "bin"].includes(kind)) reserved.push([x, y, 15]);
    if (kind === "bench") reserved.push([x, y, 40]);
  }
  for (const [x, y] of avenue.people) reserved.push([x * 10, y * 10, 5, true]);
  for (const [id, x, y, angle] of panels) {
    const u = Math.cos(angle / 1000), v = Math.sin(angle / 1000);
    for (const [a, b, clearance, flare] of reserved) {
      if (Math.abs(a - x) > 75 || Math.abs(b - y) > 75) continue;
      const dx = Math.abs((a - x) * u + (b - y) * v);
      const dy = (b - y) * u - (a - x) * v;
      const side = Math.max(0, dx - (flare ? 54 : 20));
      const end = flare ? Math.max(0, -33 - dy, dy - 36) : Math.max(0, Math.abs(dy) - 10);
      assert.ok(Math.hypot(side, end) >= clearance, id);
    }
  }
});

test("One batch per block follows terrain, shares its filtered textures and reloads consistently", () => {
  const terrain = createTerrain(data);
  let saved, material;
  for (const [x, y] of [[3542.1, -2131.4], [2228.7, -4486], [3542.1, -2131.4]]) {
    const group = new T.Group();
    drawTactile(group, x, y);
    assert.equal(group.children.length, 1);
    const [mesh] = group.children;
    const count = panels.filter(([, a, b]) => (a / 10 - x) ** 2 + (b / 10 - y) ** 2 <= 430 ** 2).length;
    assert.equal(mesh.geometry.index.count, 6 * count);
    assert.equal(mesh.material, material ??= mesh.material);
    for (const tex of [material.map, material.normalMap]) {
      assert.equal(tex.wrapS, T.RepeatWrapping);
      assert.ok(tex.generateMipmaps);
    }
    const p = mesh.geometry.attributes.position;
    const at = i => new T.Vector3().fromBufferAttribute(p, i);
    for (let i = 0; i < p.count; i += 4) {
      assert.ok(Math.abs(at(i).distanceTo(at(i + 1)) - 4) < .001);
      assert.ok(Math.abs(at(i).distanceTo(at(i + 3)) - 2) < .001);
      assert.ok(mesh.geometry.attributes.normal.getY(i) > .99);
    }
    drapeGround(group, terrain, x, y);
    const { position, uv } = mesh.geometry.attributes;
    assert.ok(uv.array.every(Number.isFinite));
    for (let j = 0; j < position.count; j++) {
      const h = position.getY(j) - terrain.elevationAt(position.getX(j), -position.getZ(j));
      assert.ok(h > .405 && h < .409, "Just above the .39 ft sidewalk");
    }
    if (x === 3542.1) assert.deepEqual(position.array, saved ??= position.array.slice());
    dispose(group);
  }
  const outside = new T.Group();
  drawTactile(outside, 50000, 0);
  assert.equal(outside.children.length, 0);
});

test("The detailed Walk batch replaces legacy markers only in its own view", () => {
  const ramp = furniture.find(r => r[0] === "ramp" && r[4] === 680);
  for (const tactile of [true, false]) {
    const group = new T.Group();
    const mats = { solid: { mat: new T.MeshLambertMaterial() }, fittedStreet: tactile };
    drawFurniture(group, [ramp], 3542, -2131, mats);
    assert.equal(group.children.length, tactile ? 0 : 1);
    dispose(group);
  }
});
