import { courtPlantings, courts } from "./neighborhood-gardens.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { readCity } from "./context.js";
import { createWalls } from "./roam.mjs";
import { racks, schoolRacks, displayBikes, cycleParking } from "./district-racks.mjs";
import { districtStudy } from "./districts.mjs";

async function snapshot() {
  const old = globalThis.fetch;
  globalThis.fetch = async (path) =>
    new Response(readFileSync(new URL("../" + path.split("?")[0], import.meta.url)));
  try {
    return await readCity();
  } finally {
    globalThis.fetch = old;
  }
}

function inside(poly, x, y) {
  let found = false;
  for (const r of poly)
    for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
      if (
        r[i + 1] > y !== r[j + 1] > y &&
        x < r[i] + ((y - r[i + 1]) * (r[j] - r[i])) / (r[j + 1] - r[i + 1])
      )
        found = !found;
    }
  return found;
}

test("rack anchors sit on the surveyed walks and the bikes clear solid buildings and roadways", async () => {
  const { B, streets } = await snapshot();
  const walls = createWalls(B);
  assert.equal(new Set(racks.map((r) => r[1])).size, racks.length);
  assert.equal(new Set(racks.map((r) => r.slice(2, 4).join())).size, racks.length);
  for (const record of [...racks, ...schoolRacks, ...displayBikes]) {
    const [row,id,x,y,angle] = record;
    assert.ok(districtStudy(B.find((b) => b[4] === row)));
    if (racks.includes(record)) assert.ok(
      streets.walks.some((p) => inside(p, x * 10, y * 10)),
      String(id),
    );
    const a = (angle * Math.PI) / 180;
    for (const d of (displayBikes.includes(record) ? [0,1,3.43] : [-3,0,3])) {
      const X = x + d * Math.sin(a),
        Y = y + d * Math.cos(a);
      assert.ok(!walls.inside(X, Y));
      assert.ok(!streets.roads.some((p) => inside(p, X * 10, Y * 10)), String(id));
    }
  }
});

test("parking uses one draw per block, with less detail on small screens and two-wheel pitch", () => {
  const sites = new Set([17920]);
  const at = [7042, -5667],
    flat = cycleParking(sites, ...at, false);
  assert.ok(!cycleParking(new Set(), ...at, false));
  assert.ok(!cycleParking(sites, 0, 0, false));
  const terrain = { enabled: true, elevationAt: (x, y) => 25 + 0.03 * (y + 5667) + 0.04 * (x - 7042) };
  const small = cycleParking(sites, ...at, true, terrain);
  assert.ok(small.geometry.index.count < flat.geometry.index.count);
  const p = small.geometry.attributes.position;
  assert.ok(p.array.every(Number.isFinite) && small.geometry.attributes.normal.array.every(Number.isFinite));
  for (let i = 0; i < p.count; i++) {
    const h = p.getY(i) - terrain.elevationAt(p.getX(i), -p.getZ(i));
    assert.ok(h > -0.05 && h < 4.1);
  }
  for (const mesh of [flat, small]) {
    mesh.geometry.dispose();
    mesh.material.dispose();
  }
});

test("illustrated planting beds stay off mapped routes and clear the tree inventory", async () => {
  const { B, streets } = await snapshot();
  const walls = createWalls(B);
  const hits = [];
  for (const [row, {trees, shrubs}] of courts) {
    assert.ok(districtStudy(B.find((b) => b[4]===row)));
    for (const [x,y,d] of [...trees,...shrubs]) {
      assert.ok(d>0 && !walls.inside(x,y), String([row,x,y]));
      for (const key of ["roads","walks","footpaths","drives","parking"])
        if (streets[key].some((p) => inside(p,x*10,y*10))) hits.push([row,x,y,key]);
    }
    for (const [x,y] of trees)
      if (streets.trees.some(([a,b]) => Math.hypot(x-a/10,y-b/10)<8)) hits.push([row,x,y,"tree"]);
  }
  assert.deepEqual(hits, []);
});

test("a garden follows the site through visibility and mobile detail changes", () => {
  function draw(sites, x, mobile=false) {
    const points=[];
    courtPlantings(sites, {
      tree: (x,z,d,far) => points.push([x,z,d,far]),
      shrub: (x,z,w,h) => points.push(["shrub",x,z,w,h]),
    },x,-1080,mobile);
    return points;
  }
  const site=new Set([8257]);
  assert.deepEqual(draw(null,1300),[]);
  assert.deepEqual(draw(new Set([7916]),1300),[]);
  assert.deepEqual(draw(site,2200),[]);
  const near=draw(site,1300), far=draw(site,1700,true);
  assert.ok(near.some(p=>p[0]==="shrub"));
  assert.ok(near.some(p=>p[1]===1064 && p[3]===false));
  assert.ok(far.length && far.length<near.length && far.every(p=>p[3]===true));
});
