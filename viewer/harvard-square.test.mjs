import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { districtStop } from "./district-stops.mjs";
import { insidePolygon } from "./footprint.mjs";
import { insideSite, sites, traffic } from "./harvard-square-now.js";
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

test("the Harvard Square start faces the kiosk with room to walk on the brick sidewalk", () => {
  const stop = districtStop("kiosk-plaza");
  const { walks, roads } = JSON.parse(gunzipSync(read("streets.json.gz")));
  const { brick } = JSON.parse(read("harvard-square.json"));
  const [east, north] = stop.focus;
  assert.ok(B.some(b => b[4] === stop.row));
  assert.equal(stop.yaw, Math.atan2(east - stop.x, north - stop.y));
  // Walk uses feet. Each ring in the ground data uses tenths of a foot.
  for (const feet of [0, 3, 6, 9, 12]) {
    const x = 10 * (stop.x + feet * Math.sin(stop.yaw));
    const y = 10 * (stop.y + feet * Math.cos(stop.yaw));
    const contains = rings => insidePolygon(rings, x, y);
    assert.ok(walks.some(contains) && brick.some(contains), "brick sidewalk");
    assert.ok(!roads.some(contains) && !B.some(b => b[3].some(contains)), "open ground");
  }
});

test("the fenced work leaves the kiosk clear and traffic stays short", () => {
  assert.equal(sites.length, 2);
  for (const [u, v] of [[0, 0], [-15, 0], [0, 24], [0, -24]]) assert.ok(!insideSite(u, v), "kiosk");
  assert.ok(insideSite(-13, 45) && insideSite(20, -40));
  const cars = traffic();
  assert.equal(cars.length, 15);
  for (const a of cars) for (const b of cars) assert.ok(a === b || Math.hypot(a.x - b.x, a.y - b.y) > 18);
});
