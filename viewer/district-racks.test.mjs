import crowns from "./civic/yard-crowns.json" with { type: "json" };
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
    // Walk 2980 includes both photographed beds at 3 Brookline Pl.
    // Check the entire shrub width and a clear strip beyond each rim.
    if (row === 4256) {
      assert.equal(trees.length, 0);
      assert.equal(shrubs.length, 12);
      const beds = [[-4.98,-0.38,2.315,4.445], [0.15,19.23,0.52,2.94]];
      for (const [x,y,d] of shrubs) {
        const a = x - 2413.52663, b = y + 6090.29103;
        const u = 0.62019*a + 0.78445*b, v = 0.78445*a - 0.62019*b;
        const [l,r,back,front] = beds[u < 0 ? 0 : 1];
        assert.ok(u-d/2 > l && u+d/2 < r && v-d/2 > back && v+d/2 < front);
      }
      for (const [l,r,,front] of beds)
        for (let along = l-0.08; along <= r+0.08; along += 0.2)
          for (const out of [front+0.1, front+1.75, front+3.5]) {
            const X = 2413.52663 + along*0.62019 + out*0.78445;
            const Y = -6090.29103 + along*0.78445 - out*0.62019;
            assert.ok(inside(streets.walks[2980], X*10, Y*10));
          }
    }
    for (const [x,y,d] of [...trees,...shrubs]) {
      assert.ok(d>0 && !walls.inside(x,y), String([row,x,y]));
      for (const key of ["roads","walks","footpaths","drives","parking"]) {
        const id = streets[key].findIndex((p) => inside(p, x*10, y*10));
        if (id < 0) continue;
        if (row === 4256 && key === "walks" && id === 2980) continue;
        // The west parking area includes the photographed hedge along
        // the south wall of Lowell School. Require its narrow bed.
        if (row === 7932 && key === "parking" && id === 670) {
          const a=x+5753.0171, b=y+977.1692;
          const u=-.1983*a+.9801*b, z=.9801*a+.1983*b;
          if (u>-.91 && u<-.61 && z>-67 && z< -4) continue;
        }
        hits.push([row,x,y,key]);
      }
    }
    for (const [x,y] of trees)
      if (streets.trees.some(([a,b]) => Math.hypot(x-a/10,y-b/10)<8)) hits.push([row,x,y,"tree"]);
  }
  // For displaced canopy centres also check the estimated trunk width.
  for (const [id, [,,, [tenths], { at }]] of Object.entries(crowns)) {
    if (!at) continue;
    const [x,y] = at, r = tenths / 24; // tenths of an inch in, tenths of a foot out
    for (let i = 0; i <= 8; i++) {
      const e = i ? x+r*Math.cos(i*Math.PI/4) : x, n = i ? y+r*Math.sin(i*Math.PI/4) : y;
      assert.ok(!walls.inside(e/10,n/10), "yard " + id);
      for (const key of ["roads","walks","footpaths","drives","parking"])
        if (streets[key].some((p) => inside(p,e,n))) hits.push(["yard",id,e,n,key]);
    }
    assert.ok(streets.trees.every(([a,b]) => Math.hypot(a-x,b-y)>80));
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

test("a mobile street handoff keeps curbside bikes and garden tree silhouettes", () => {
  const [row, , x, y] = racks[0];
  const visible = new Set([row]);
  const draw = (offset) => cycleParking(visible, x + offset, y, true, null, 155);
  assert.deepEqual(draw(155).geometry.attributes.position.array, draw(0).geometry.attributes.position.array);
  assert.equal(draw(550), undefined);
  const garden = new Set([8257]);
  const trees = (east, north) => {
    const points = [];
    courtPlantings(garden, {
      tree: (...point) => points.push(point),
      shrub: () => {},
    }, east, north, true, 310);
    return points;
  };
  const close = trees(1479, -1269);
  assert.ok(close.length > 0);
  assert.deepEqual(trees(1632, -1295), close);
});

test("the yellowwood stays in its planting circle and never borrows an inventory record", async () => {
  const { Vector3 } = await import("three");
  const { generateTrees } = await import("./green.js");
  function draw(sites, x) {
    const points = [];
    courtPlantings(sites, { tree: (...t) => points.push(t), shrub: assert.fail }, x, -2343.3, true);
    return points;
  }
  assert.deepEqual(draw(new Set([6453]), -7194), []);
  const site = new Set([6300]);
  assert.deepEqual(draw(site, -6194), []);
  for (const [x,far] of [[-7194,false], [-6950,true]]) {
    const points = draw(site, x);
    assert.equal(points.length, 1);
    const [t] = points;
    assert.deepEqual(t.slice(0,6), [-7194.1,2343.3,7.4,far,"",-1]);
    assert.equal(t[6].scientific,"Cladrastis kentukea");
    assert.deepEqual(t[6].row.slice(0,3), [74,23,9]);
    const tree = generateTrees({ Vector3 }, points, 0, true);
    for (const mesh of [tree.wood, tree.leaves]) {
      assert.ok(mesh.ix.length && !mesh.ranges?.length);
      assert.ok(mesh.pos.every(Number.isFinite));
    }
    const ys = tree.leaves.pos.filter((_,i) => i % 3 === 1);
    assert.ok(Math.min(...ys)>5 && Math.max(...ys)>20 && Math.max(...ys)<27);
  }
});
