import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { createHash } from "node:crypto";
import buildings from "../walk/memorial-buildings.json" with { type: "json" };

const siteBytes = readFileSync(new URL("../walk/sites.dat", import.meta.url));
const base = new Map(JSON.parse(gunzipSync(siteBytes)).B.map((b) => [b[4], b]));
const models = new Map(buildings.map((record) => [record[0], record]));
const heights = (row) => {
  const z = models.get(row)[5].filter((_, i) => i % 3 === 2 && models.get(row)[5][i] > 0);
  return [...new Set(z)].sort((a, b) => a - b).map((v) => v / 10);
};

test("The roof review preserves the Walk snapshot, IDs and footprint vertices", () => {
  assert.equal(
    createHash("sha256").update(siteBytes).digest("hex"),
    "0d7957915d2499c7aba229daca7a923dbea5120fc9381e989e73fa59d1d04fc9",
  );
  for (const row of [15501, 17167, 17024, 17177, 17174, 16559]) {
    const [id, , , parts] = base.get(row);
    const [, , , , registered, xyz, , modelId] = models.get(row);
    assert.equal(registered, 0);
    assert.equal(modelId, id);
    const plan = new Set();
    for (let i = 0; i < xyz.length; i += 3) plan.add(xyz[i] + "/" + xyz[i + 1]);
    for (const rings of parts)
      for (const ring of rings)
        for (let i = 0; i < ring.length; i += 2)
          assert.ok(plan.has(ring[i] + "/" + ring[i + 1]), "lost footprint vertex for row " + row);
  }
});

test("325 Main has a low podium and stepped glass tower over two distinct footprints", () => {
  assert.deepEqual(heights(15501), [19, 50.2, 244, 268.1]);
  assert.deepEqual(heights(17167), [244, 268.1]);
  assert.equal(models.get(17167)[2], "glass");
  assert.equal(models.get(15501)[2], "glass");
  assert.equal(base.get(15501)[1], 83.3);
});

test("MIT links remain separate from adjoining taller masses", () => {
  assert.deepEqual(heights(17024), [18.6]);
  assert.deepEqual(heights(17174), [71.6]);
  assert.deepEqual(heights(17177), [27.2, 77.7]);
  const xyz = models.get(17177)[5];
  const easting = xyz.filter((_, i) => i % 3 === 0 && xyz[i + 2] > 700);
  assert.ok(easting.length > 0);
  assert.ok((Math.max(...easting) - Math.min(...easting)) / 10 < 7);
});

test("The pavilion uses the arched section of the older combined mesh independent of the neighboring hotel peak", () => {
  const roof = heights(16559);
  assert.equal(roof[0], 11.1);
  assert.equal(roof.at(-1), 20.9);
  assert.ok(roof.includes(18.4));
  assert.equal(base.get(16559)[1], 161.6);
});

test("Supplemental studies resolve repeated peaks independently of the original flags", () => {
  const files = readFileSync(new URL("../walk/memorial-buildings-supplement.csv", import.meta.url), "utf8");
  const rows = new Set(
    files
      .trim()
      .split("\n")
      .slice(1)
      .map((line) => Number(line.split(",")[0])),
  );
  assert.equal(rows.size, 30);
  for (const [row, top] of [
    [14179, 26.08],
    [14035, 255.9],
    [17473, 84.4],
    [16956, 66.31],
    [16954, 37.1],
    [16730, 43],
    [16975, 22.9],
  ]) {
    assert.ok(rows.has(row));
    assert.equal(models.get(row)[7], base.get(row)[0]);
    assert.ok(Math.abs(heights(row).at(-1) - top) < 0.001);
  }
  for (const row of [16955, 16977, 17053]) assert.ok(!rows.has(row));
});
