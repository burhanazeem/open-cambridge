import assert from "node:assert/strict";
import test from "node:test";
import { Group } from "three";
import { binSites, drawBins } from "./homes/bins.mjs";
import { dispose } from "./dispose.js";

const box = (w, s, e, n) => [w, s, e, s, e, n, w, n].map(v => Math.round(v * 10));
const yard = box(-30, -20, 30, 26);
function block() {
  const b = ["house", 28, "BLDG", [[box(-16, 0, 16, 23)]], 2, [[0, 100]]];
  b.residential = true;
  b.box = [-16, 0, 16, 23];
  const lot = [];
  lot[8] = [[yard]];
  const streets = { roads: [], walks: [], islands: [], trees: [], lawns: [[yard]] };
  const site = { X: 0, Y: 0, u: 0, v: -1, top: 9, l: -3, r: 3, offset: 0, half: 2 };
  const buildings = [b], fences = [];
  const places = () => binSites(b, [], site, lot, streets, buildings, () => fences);
  return { b, buildings, fences, lot, streets, site, places };
}

test("household cart selection and colors repeat and leave the door and approach open", () => {
  const { places, b, site } = block(), carts = places();
  assert.equal(carts.length, 2);
  assert.deepEqual(carts, block().places());
  assert.notEqual(carts[0].color, carts[1].color);
  assert.ok(carts.every(c => Math.abs(c.x) > site.half + 4));
  assert.ok(Math.abs(carts[0].x - carts[1].x) > 2.4);
  site.half = 11;
  assert.deepEqual(places(), []);
  site.half = 2;
  b.residential = false;
  assert.deepEqual(places(), []);
  b.residential = true;
  b[4] = 1;
  assert.deepEqual(places(), []);
});

test("a cart must stay entirely on its own lawn, away from mapped walks, stairs and drives", () => {
  const strip = box(-25, -5, 25, -3.9);
  for (const key of ["drives", "walks", "footpaths", "parking", "roads"]) {
    const { streets, places } = block();
    streets[key] = [[strip]];
    assert.deepEqual(places(), [], key);
  }
  const { lot, streets, b, buildings, fences, places } = block();
  lot[8] = [[yard, strip]];
  assert.deepEqual(places(), []);
  lot[8] = [[yard]];
  streets.lawns = [[yard, strip]];
  assert.deepEqual(places(), []);
  streets.lawns = [[yard]];
  b.entryFeatures = { steps: [strip] };
  assert.deepEqual(places(), []);
  b.entryFeatures = null;
  buildings.push({ box: [-25, -5, 25, -3.9], 3: [[strip]] });
  assert.deepEqual(places(), []);
  buildings.pop();
  fences.push([-20, 20, -3, -3, 17, "FENCE", 0, [-200, -30, 200, -30]]);
  assert.deepEqual(places(), []);
  fences.pop();
  const [first] = places();
  streets.trees.push([first.x * 10, first.y * 10, 2]);
  assert.ok(places().every(c => c.x * first.x < 0));
});

test("household bins share one shaded batch on the terrain and omit empty blocks", () => {
  const ground = new Group(), sites = block().places();
  const terrain = { enabled: true, elevationAt: () => 18, slopeAt: () => [.08, .025] };
  assert.equal(drawBins(ground, [], terrain), undefined);
  const mesh = drawBins(ground, sites, terrain);
  assert.equal(ground.children.length, 1);
  assert.ok(mesh.isInstancedMesh && mesh.castShadow && mesh.receiveShadow);
  assert.match(mesh.name, /Illustrated/);
  assert.equal(mesh.count, sites.length);
  const m = mesh.instanceMatrix.array;
  for (let i = 0; i < sites.length; i++) {
    assert.ok(Math.abs(m[16*i + 13] - 18.31) < .001);
    assert.ok(Math.abs(m[16*i + 1]) + Math.abs(m[16*i + 9]) > .05);
  }
  assert.ok(mesh.geometry.getAttribute("normal").array.every(Number.isFinite));
  mesh.geometry.computeBoundingBox();
  const { min, max } = mesh.geometry.boundingBox;
  assert.ok(Math.abs(min.y) < .001 && max.y < 3.5);
  assert.ok(Math.hypot(max.x, Math.max(-min.z, max.z)) < 1.72);
  dispose(ground);
});
