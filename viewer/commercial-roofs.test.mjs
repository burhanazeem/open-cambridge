import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import * as T from "three";
import { dimensions } from "./building-geometry.mjs";
import { seatBuildings } from "./terrain.js";
import { districtStudy } from "./districts.mjs";
import { commercialRoofs, useCityRoof } from "./commercial-roofs.mjs";
import survey from "./commercial-roofs.json" with { type: "json" };
import businesses from "./commercial.json" with { type: "json" };

const read = f => readFileSync(new URL("../walk/" + f, import.meta.url));
const buildings = new Map(JSON.parse(gunzipSync(read("sites.dat"))).B.map(b => [b[4], b]));
for (const [row, id, kind] of businesses) {
  const b = buildings.get(row);
  assert.equal(b[0], id);
  b.business = { kind };
}

const solids = new Map();
for (const name of new Set(Object.values(survey).map(s => s[1]))) {
  const buffer = Uint8Array.from(read("tiles/" + name + ".bin")).buffer;
  const u = new Uint32Array(buffer), f = new Float32Array(buffer);
  for (let i=0, pos=1; i<u[0]; i++) {
    const row = u[pos], floor = f[pos+1], n = 3*u[pos+2], m = 3*u[pos+3];
    pos += 4;
    if (survey[row]) solids.set(row, {
      vertices: f.subarray(pos, pos+n), index: u.subarray(pos+n, pos+n+m), floor,
    });
    pos += n+m;
  }
}

test("district façades retain surveyed roof fittings only on the original City support", () => {
  const b = buildings.get(4213), design = districtStudy(b);
  assert.equal(design.name, "River Street market");
  assert.ok(useCityRoof(b, design));
  const shape = solids.get(4213);
  const counts = commercialRoofs(new T.Group()).building(b, shape, dimensions(shape), 0);
  assert.equal(counts.arrays, 24);
  for (const key of ["height", "peak", "supported", "soffit"])
    assert.equal(useCityRoof(b, { ...design, [key]: 1 }), false);
  assert.equal(useCityRoof({ ...b, business: null }, design), false);
});

test("commercial roof instances retain unique survey IDs, host, height and fitted plan", () => {
  const group = new T.Group(), kit = commercialRoofs(group), rows = new Map();
  assert.equal(solids.size, Object.keys(survey).length);
  assert.ok(solids.size > 300);
  for (const [row, shape] of solids) {
    const b = buildings.get(row), size = dimensions(shape);
    const counts = kit.building(b, shape, size, 0);
    const records = survey[row][2];
    assert.equal(counts.fans + counts.generators + counts.housings + counts.arrays, records.length);
    for (const [kind, id, ...rect] of records) {
      const key = kind ? id : -id;
      assert.ok(!rows.has(key));
      rows.set(key, [row, ...rect]);
    }
  }
  kit.flush();
  kit.flush();
  assert.equal(group.children.length, 2);
  const seen = new Set();
  for (const mesh of group.children) {
    assert.equal(mesh.userData.commercialRoof, true);
    assert.ok(mesh.instanceColor.array.every(Number.isFinite));
    assert.ok(mesh.instanceMatrix.array.every(Number.isFinite));
    const m = mesh.instanceMatrix.array;
    for (let i=0; i<mesh.count; i++) {
      const k = 16*i, key = mesh.userData.rooftopFeatures[i];
      const [row,x,y,a,w,d,z,h] = rows.get(key);
      assert.equal(mesh.userData.instances[i], row);
      const c = Math.cos(a/1000), s = Math.sin(a/1000);
      assert.ok(m[k+13] - m[k+5]/2 >= z/100 - .041);
      assert.ok(m[k+13] + m[k+5]/2 <= z/100 + h/10 + .04);
      for (const l of [-.5,.5]) for (const r of [-.5,.5]) {
        const dx = m[k+12] + l*m[k] + r*m[k+8] - x/10;
        const dy = -m[k+14] - l*m[k+2] - r*m[k+10] - y/10;
        assert.ok(Math.abs(dx*c + dy*s) <= w/20 + .002);
        assert.ok(Math.abs(dx*s - dy*c) <= d/20 + .002);
      }
      seen.add(key);
    }
  }
  assert.equal(seen.size, rows.size);
});

test("commercial fixtures stay off fallback shells, shared sites and distant roofs", () => {
  const group = new T.Group(), kit = commercialRoofs(group);
  const [row, shape] = solids.entries().next().value;
  const b = buildings.get(row), size = dimensions(shape);
  assert.equal(kit.building(b, shape, size, 240), null);
  assert.equal(kit.building(b, { ...shape, vertices:[...shape.vertices] }, size, 0), null);
  for (const change of [{ 0:"changed" }, { 6:null }, { sharedSite:true }, { business:false }])
    assert.equal(kit.building({ ...b, ...change }, shape, size, 0), null);
  kit.flush();
  assert.equal(group.children.length, 0);
});

test("solar and mechanical batches follow each host's terrain height and remain pickable", () => {
  const group = new T.Group(), kit = commercialRoofs(group), sites = new Map();
  // 340 River Street and 4 Canal Park. Give the two roofs distinct ground offsets.
  for (const [row, base] of [[4213, 12], [5508, 23]]) {
    const b = buildings.get(row), shape = solids.get(row);
    sites.set(b, { base, bottom: base - 2 });
    kit.building(b, shape, dimensions(shape), 12);
  }
  kit.flush();
  const before = group.children.map(m => m.instanceMatrix.array.slice());
  const stone = { mat: new T.MeshLambertMaterial(), w: 1, h: 1 };
  seatBuildings(group, { enabled: true }, {
    find: row => buildings.get(row), sites, mats: { solid: stone, brick: stone },
  });
  group.children.forEach((mesh, j) => {
    for (let i=0; i<mesh.count; ++i) {
      const host = buildings.get(mesh.userData.instances[i]), k = 16*i+13;
      const base = sites.get(host).base;
      assert.equal(mesh.geometry.attributes.wallBase.getX(i), base);
      assert.ok(Math.abs(mesh.instanceMatrix.array[k]-before[j][k]-base) < .0001);
    }
  });
  for (const [row, feature] of [[4213, -100], [5508, 3360]]) {
    const [, , x, y] = survey[row][2].find(([kind, id]) => (kind ? id : -id) === feature);
    const ray = new T.Raycaster(new T.Vector3(x/10, 250, -y/10), new T.Vector3(0, -1, 0));
    const hit = ray.intersectObjects(group.children)[0];
    assert.equal(hit.object.userData.instances[hit.instanceId], row);
    assert.equal(hit.object.userData.rooftopFeatures[hit.instanceId], feature);
  }
});

test("River Street's waterfront study receives only jointly supported solar and mechanical features", () => {
  const group = new T.Group(), kit = commercialRoofs(group);
  const b = buildings.get(4213);
  const records = JSON.parse(read("memorial-buildings.json"));
  const record = records.find(r => r[0] === b[4] && r[7] === b[0]);
  const shape = { vertices:record[5].map(x=>x/10), index:record[6], floor:0 };
  const counts = kit.building(b,shape,dimensions(shape),0,true);
  assert.equal(counts.arrays,24);
  assert.equal(counts.fans,5);
  kit.flush();
  const expected = new Set(survey[4213][3].map(i=>survey[4213][2][i]).map(([k,id])=>k?id:-id));
  assert.deepEqual(new Set(group.children.flatMap(m=>[...m.userData.rooftopFeatures])),expected);
});
