import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { atlasColor, buildings, names, nearHarvard, specHeight, squareBuilding } from "./harvard-square-data.mjs";

const read = path => readFileSync(new URL("../walk/" + path, import.meta.url));
const { B } = JSON.parse(gunzipSync(read("sites.dat")));

test("every redrawn building matches its dated City row", () => {
  for (const [row, spec] of Object.entries(buildings)) {
    const b = B.find(b => b[4] === +row);
    assert.equal(squareBuilding(b), spec, row);
    assert.match(atlasColor(b), /^[0-9a-f]{6}$/);
    assert.equal(squareBuilding({ ...b, 0: "other" }), null);
    assert.match(spec.source, /^https:\/\/www\.cambridgema\.gov\/.+\.pdf#page=\d+$/);
    assert.ok(spec.note);
    assert.ok(specHeight(spec) > 10 && specHeight(spec) < 145, row);
  }
});

test("the drawing stays at Harvard Square", () => {
  assert.ok(!nearHarvard(2700, -4300));
  for (const [name, x, y] of names) assert.ok(nearHarvard(x, y, 1300), name);
  const { brick, crossing } = JSON.parse(read("harvard-square.json"));
  for (const [ring] of [...brick, ...crossing])
    for (let i = 0; i < ring.length; i += 2) assert.ok(nearHarvard(ring[i] / 10, ring[i + 1] / 10, 1300));
});
