import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import waterfront from "../walk/memorial-buildings.json" with { type: "json" };
import { distantHeight, skylineHeight, skylineStyle } from "./walk-heights.mjs";

const sites = JSON.parse(gunzipSync(readFileSync(new URL("../walk/sites.dat", import.meta.url))));
const city = new Map(sites.B.map(b => [b[4], b]));
// Match the roof table that street_build.py embeds in Walk. Geometry
// tiles and records from a different snapshot cannot supply a peak.
const peaks = new Map();
for (const [row, , , , , vertices, , id] of waterfront) {
  const b = city.get(row);
  if (b?.[0] === id && !b[6]) peaks.set(row, Math.max(...vertices.filter((_, i) => i % 3 === 2)) / 10);
}
const illustrated = { districts: true, avenue: true, memorial: true, textures: true };

test("loading the next block keeps the roof of each wing at its own height", () => {
  for (const [row, id, expected] of [
    [16954, "439-5", 37.1],    // Mt Auburn Street, shared parcel peak 162.7
    [17473, "643-2", 84.4],   // Broadway
    [14035, "677-1", 255.9],  // Main Street, tower above the lower wings
    [17172, "668-4", 62],     // MIT court wing
    [7213, "376-1", 47.5],    // Brattle Street
    [16730, "357-6", 38],     // named Avenue drawing before the river study
    [3543, "744-3", 42.8],    // independent district drawing
  ]) {
    const b = city.get(row);
    assert.equal(b[0], id);
    assert.equal(skylineHeight(b, illustrated, peaks, true), expected, id);
    assert.equal(distantHeight(b, illustrated, peaks, true), expected, id);
  }
});

test("the distant view respects the layer switches and keeps roofs missing from the catalog", () => {
  const wing = city.get(16954);
  for (const changes of [{ memorial: false }, { plain: true }]) {
    const state = { ...illustrated, ...changes };
    assert.equal(distantHeight(wing, state, peaks, true), 162.7);
    assert.equal(distantHeight(city.get(18213), state, peaks, true), 315);
  }
  const station = city.get(18213);
  assert.equal(distantHeight(station, illustrated, peaks, false), 315);
  assert.equal(distantHeight(city.get(16730), { ...illustrated, avenue: false }, peaks, true), 43);
});

test("Geometry keeps the original distant roofs at both public facilities", () => {
  // A drone can show distant buildings while Geometry is active and the
  // districts setting is still on. Central Square has no City peak.
  for (const [row, original, fitted] of [[1037, 8.6, 8.825], [18011, 0, 8.76]]) {
    const b = city.get(row);
    for (const terrain of [false, true]) {
      assert.equal(distantHeight(b, illustrated, peaks, terrain), fitted);
      for (const districts of [false, true]) {
        assert.equal(distantHeight(b, { ...illustrated, plain: true, districts }, peaks, terrain), original);
      }
      assert.equal(distantHeight(b, { ...illustrated, districts: false }, peaks, terrain), original);
    }
  }
});

test("the skyline and window reflections follow terrain-dependent roofs in both directions", () => {
  const disabled = { ...illustrated, districts: false };
  const geometry = { ...illustrated, plain: true };
  // Zero allows the distant renderer to use the ordinary summer roof.
  // The gravel tower retains its existing Geometry-mode cap.
  for (const [row, id, fitted, ordinary, plain = ordinary] of [
    [5903, "368-7", 29.5081232, 30.7], [6415, "999-3486", 99.29, 98.9, 99.29],
    [18014, "59-53", 46, 0], [18018, "311-12", 33.1875, 0], [18019, "311-16", 32.6425, 0],
    [18123, "107-34", 32.45, 0],
    [18001, "55-14", 33.21, 0], [18000, "55-15", 33.29, 0],
    [18125, "279-41", 36.58, 0], [18126, "279-35", 33.68, 0],
  ]) {
    const b = city.get(row);
    assert.equal(b[0], id);
    // A neighboring window can still reflect the inactive roof when
    // the street has gone back to the ordinary extrusion or gable.
    for (const terrain of [true, false, true]) {
      const active = terrain ? new Set([row]) : new Set();
      const height = terrain ? fitted : ordinary;
      assert.equal(skylineHeight(b, illustrated, peaks, terrain, active), height, id);
      assert.equal(distantHeight(b, illustrated, peaks, terrain), height, id);
      assert.equal(distantHeight(b, disabled, peaks, terrain), ordinary, id);
      assert.equal(distantHeight(b, geometry, peaks, terrain), plain, id);
    }
  }
});

test("changing the illustration also replaces cached distant roofs on level ground", () => {
  for (const grade of [false, true]) {
    const style = skylineStyle(illustrated, grade);
    for (const key of ["districts", "textures", "avenue", "memorial", "plain"]) {
      assert.notEqual(skylineStyle({ ...illustrated, [key]: !illustrated[key] }, grade), style, key);
    }
    assert.equal(skylineStyle({ ...illustrated, light: "autumn" }, grade), style);
    assert.notEqual(skylineStyle(illustrated, !grade), style);
  }
});
