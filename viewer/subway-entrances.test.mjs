import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import * as THREE from "three";
import { entranceDetails, subwayEntrances } from "./subway-entrances.mjs";
import { station } from "./avenue-subway.mjs";
import { crossing } from "./district-kendall-crossing.mjs";
import { studies } from "./district-subway.mjs";
import { districtStudy } from "./districts.mjs";
import { stationApproaches } from "./subway-approaches.mjs";

const read = file => readFileSync(new URL("../" + file, import.meta.url));
const { stations } = JSON.parse(read("data/subway-timetable.json"));
const { B } = JSON.parse(gunzipSync(read("walk/sites.dat")));
const byRow = new Map(B.map(b => [b[4], b]));
const { walks, roads } = JSON.parse(gunzipSync(read("walk/streets.json.gz")));
const flat = { elevationAt: () => 0 };
const draw = (x, y, mobile = false, terrain = flat, rows = byRow) =>
  entranceDetails(x, y, terrain, rows, mobile);

function contains(x, y, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
    const a = ring[i + 1], b = ring[j + 1];
    if ((a > y) !== (b > y) && x < ring[i] + (y - a) * (ring[j] - ring[i]) / (b - a)) inside = !inside;
  }
  return inside;
}
const index = polygons => polygons.map(p => {
  const box = [Infinity, Infinity, -Infinity, -Infinity];
  for (let i = 0; i < p[0].length; i += 2) {
    box[0] = Math.min(box[0], p[0][i]);
    box[1] = Math.min(box[1], p[0][i + 1]);
    box[2] = Math.max(box[2], p[0][i]);
    box[3] = Math.max(box[3], p[0][i + 1]);
  }
  return [box, p];
});
const barriers = index([...roads, ...B.flatMap(b => b[3])]);
const on = (areas, x, y) => areas.some(([[l,b,r,t], rings]) => x >= l && x <= r && y >= b && y <= t &&
  contains(x, y, rings[0]) && !rings.slice(1).some(ring => contains(x, y, ring)));

// Open test points near the corresponding GTFS doors. Some feed points
// themselves fall inside the mapped building or the stair surround.
const approaches = {
  alfcl: {
    alewife: [-7841.3,6501.4], alewifes: [-7911.4,6428.3], cambridgepark: [-7992.3,6126.6],
    pathbusway: [-7928.4,6400.2], russell: [-7469.8,6554.1], steel: [-8272.7,6348.1],
  },
  cntsq: {
    essex: [2513.5,-4712.1], ibmass: [2299.5,-4652.5], obmass: [2259.1,-4524.8],
    pearl: [2453.6,-4770.6], prospect: [2143.4,-4438.9], western: [2096.9,-4491.3],
  },
  harsq: {
    brattle: [-2307.6,-1708.3], church: [-1876.9,-1345.4], square: [-1888.3,-1690.2], yard: [-1787.4,-1320.6],
  },
  knncl: {
    nbhotel: [7013,-5512.4], nbmain: [7008.4,-5588.6], nbsecond: [7375.5,-5630.9],
    sbcarleton: [6978,-5782], sbelevator: [7025.5,-5741.1], sbmain: [7009.1,-5670.2], sbsecond: [7357.1,-5694.4],
  },
  lech: { busway: [9496.9,-2233.5], first: [9601.4,-2294.7], firstracks: [9538.8,-2233.3], obrien: [9822.7,-2555.8] },
  portr: {
    cracross: [-2115.2,3872.2], crtransfer: [-1938.2,3733.4], elevator982: [-1863.3,3758.1],
    elevator985: [-1909.5,3794.7], escal: [-1969.1,3813.8],
  },
};
const outside = {
  davis: ["busway", "holland"], chmnl: ["main"], esomr: ["innerbelt", "washington"],
  spmnl: ["nashua", "nashuael", "obrien", "obrienel"], unsqu: ["allen", "elevator", "somerville"],
};

test("all 44 timetable portals accounted for, with a clear approach at each Cambridge door", () => {
  assert.equal(Object.keys(stations).length, 11);
  let checked = 0;
  for (const [id, { entrances }] of Object.entries(stations)) {
    const k = id.slice(6);
    const keys = outside[k] || Object.keys(approaches[k]);
    assert.deepEqual(Object.keys(entrances).sort(), keys.map(s => "door-" + k + "-" + s).sort());
    for (const key of keys) {
      checked++;
      const door = "door-" + k + "-" + key;
      const [e, n] = entrances[door];
      assert(Number.isFinite(e + n));
      if (outside[k]) {
        assert.equal(draw(e, n).entries.length, 0, door);
        continue;
      }
      const [x, y] = approaches[k][key];
      assert(Math.hypot(x - e, y - n) < 30, door);
      for (const [a, b] of [[0,0], [2,0], [-2,0], [0,2], [0,-2]]) {
        assert(!on(barriers, (x + a) * 10, (y + b) * 10), door);
      }
    }
  }
  assert.equal(checked, 44);
});

test("11 new Walk details correspond to unique real portals and honour both traffic directions", () => {
  const seen = new Set();
  for (const [key, visits] of Object.entries(approaches)) {
    for (const [x,y] of Object.values(visits)) {
      const { entries, faces } = draw(x, y);
      assert.equal(new Set(entries.map(e => e.door)).size, entries.length);
      for (const {door,e,n} of entries) {
        const [a,b] = stations["place-" + key].entrances["door-" + door];
        assert(Math.hypot(a - e,b - n) < 11, door);
        seen.add(door);
      }
      if (key === "lech") assert(faces.some(f => f.art.endsWith("|GREEN")));
    }
  }
  assert.equal(seen.size, 11);
  const labels = draw(7362,-5664).faces.map(f => f.art);
  assert(labels.includes("KENDALL / MIT|ALEWIFE") && labels.includes("KENDALL / MIT|ASHMONT · BRAINTREE"));
  const stale = new Map(byRow);
  stale.set(15501, ["replacement"]);
  assert(!draw(7010,-5572,false,flat,stale).entries.some(e => e.row === 15501));
  assert(!draw(9500,-2240,false,flat,new Map()).entries.some(e => e.row));
});

function corners(matrix) {
  return [[-1,-1], [-1,1], [1,1], [1,-1]].map(([a,b]) => {
    const p = new THREE.Vector3(a/2,0,b/2).applyMatrix4(matrix);
    return [p.x,-p.z];
  });
}

test("both Kendall stair bases sit inside the real sidewalk cutouts", () => {
  const {solid} = draw(7362,-5664);
  const holes = walks.flatMap(rings => rings.slice(1));
  for (const [x,y] of [[7361.8,-5624.38],[7356.6,-5701.7]]) {
    const hole = holes.find(ring => contains(x * 10,y * 10,ring));
    assert(hole);
    const [base] = solid.find(([m]) => Math.hypot(m.elements[12]-x,m.elements[14]+y) < 0.01);
    for (const [a,b] of corners(base)) assert(contains(a*10,b*10,hole));
  }
});

test("Western stair is inside object 8 and leaves the nearest bin clear", () => {
  const western = JSON.parse(read("data/central-transit.json")).headhouses.find(h => h.objectid === 8);
  const bin = JSON.parse(read("walk/avenue-life.json")).fixtures.find(f => f[0] === "bin" && f[4] === 612);
  const group = new THREE.Group();
  station(group,2102,-4483);
  const mesh = group.children.find(m => m.name === "Red Line · station structures");
  let found = 0;
  const m = new THREE.Matrix4();
  for (let i=0;i<mesh.count;i++) {
    mesh.getMatrixAt(i,m);
    if (Math.hypot(m.elements[12] - 2102.2,m.elements[14] - 4483.2) > 9) continue;
    for (const [x,y] of corners(m)) {
      assert(contains(x,y,western.ring.flat()));
      assert(Math.hypot(x-bin[1]/10,y-bin[2]/10) > 3);
    }
    found++;
  }
  assert(found > 50);
});

test("batches are bounded, level on terrain and deterministic on revisits", () => {
  for (const [x,y] of [[9530,-2235], [7362,-5664], [-7475,6560], [-2294,-1704]]) {
    const desktop=draw(x,y), mobile=entranceDetails(x,y,flat,byRow,true,95), high=draw(x,y,false,{elevationAt:()=>17});
    if (x === 9530) assert.equal(mobile.solid.length, desktop.solid.length);
    else assert(mobile.solid.length < desktop.solid.length);
    assert.deepEqual(mobile.entries, desktop.entries);
    assert.deepEqual(draw(x,y).solid, desktop.solid);
    for (const kind of ["solid","glass"]) {
      desktop[kind].forEach(([m],i) => {
        assert(m.determinant()>0 && m.elements.every(Number.isFinite));
        assert(Math.abs(high[kind][i][0].elements[13] - m.elements[13] - 17) < 1e-6);
      });
    }
    const group = new THREE.Group();
    subwayEntrances(group,x,y,flat,byRow,false,190);
    assert(group.children.length > 0 && group.children.length <= 2);
    for (const mesh of group.children) {
      assert(mesh.count < 650 && !mesh.userData.instances && !mesh.userData.rows);
    }
  }
  const empty = new THREE.Group();
  subwayEntrances(empty,0,0,flat,byRow,false,190);
  assert.equal(empty.children.length,0);
});

test("lower walls, posts and railings stay off the mapped road surfaces", () => {
  const street = index(roads);
  const checked = new Set();
  for (const k of Object.keys(approaches)) {
    const { entrances } = stations["place-" + k];
    for (const [x, y] of Object.values(entrances)) {
      const { solid, entries } = draw(x, y);
      const nearby = street.filter(([[l,b,r,t]]) =>
        r >= (x - 500) * 10 && l <= (x + 500) * 10 && t >= (y - 500) * 10 && b <= (y + 500) * 10);
      for (const { door } of entries) checked.add(door);
      for (const [m] of solid) {
        if (m.elements[13] > 6.4) continue;
        for (const [e, n] of corners(m)) assert(!on(nearby, e * 10, n * 10), k);
      }
    }
  }
  assert.equal(checked.size, 11);
});

const stationSites = new Map(Object.entries(studies).map(([id, study]) => [+id, study]));
const walk = { w: 8, h: 8, mat: new THREE.MeshBasicMaterial() };

for (const row of [17463, 17464]) stationSites.set(row, crossing[row]);

test("Lechmere keeps the existing viaduct and both stair houses, with one separate wayfinding post", () => {
  for (const row of [17463, 17464]) {
    assert.equal(districtStudy(byRow.get(row)), crossing[row]);
    assert.equal(studies[row], undefined);
    assert.equal(crossing[row].height, .5);
  }
  const { entries, solid, glass } = draw(9530, -2235);
  assert.deepEqual(entries.map(e => e.door), ["lech-first"]);
  assert.equal(solid.length, 3);
  assert.equal(glass.length, 0);
  for (const [x, y] of [[9529, -2235], [9828, -2557]]) {
    const group = new THREE.Group();
    stationApproaches(group, x, y, new Map(), walk);
    assert.equal(group.children.length, 0);
  }
});

test("Russell Field uses a metal shell only on its pinned City footprint", () => {
  for (const [row, study] of Object.entries(studies).map(([id, study]) => [+id, study])) {
    const b = byRow.get(row);
    assert.equal(districtStudy(b), study);
    assert(study.blank && study.kind === "metal");
    assert.equal(districtStudy(b.with(3, [])), undefined);
    assert.equal(districtStudy(b.with(5, [])), undefined);
    assert.equal(districtStudy(b.with(6, ["changed"])), undefined);
    assert.equal(study.height, undefined);
    assert.equal(study.sourcePeak, b[6][4]);
    const [x, y] = b[3][0][0].slice(0, 2).map(v => v / 10);
    const fitted = sites => entranceDetails(x, y, flat, byRow, false, 0, sites);
    assert(fitted(stationSites).entries.some(e => e.row === row));
    assert(!fitted(new Map()).entries.some(e => e.row === row));
  }
  const labels = draw(-7479,6555).faces.filter(f => f.art === "ALEWIFE|TO TRAINS");
  assert.equal(labels.length, 2);
  assert(Math.abs(Math.cos(labels[0].angle - labels[1].angle)) < 0.01);
});

test("both ends of fence 19517 survive and the new stair replaces exactly two mapped runs", () => {
  const { fences, walls } = JSON.parse(gunzipSync(read("walk/ancillaries.json.gz")));
  const forecourt = stationApproaches(new THREE.Group(), 9828, -2557, stationSites, walk);
  const secondStreet = stationApproaches(new THREE.Group(), 7362, -5625, stationSites, walk);
  for (const [id, kind, , path] of [...fences, ...walls]) {
    const remain = forecourt(id, kind, path);
    if (id === 19517 && kind === "FENCE") {
      assert.equal(remain.length, 2);
      assert.deepEqual(remain[0].slice(0, 6), path.slice(0, 6));
      assert.deepEqual(remain[1].slice(2), path.slice(8));
      const left = remain[0].slice(-2), right = remain[1].slice(0, 2);
      assert(Math.hypot(left[0] - right[0], left[1] - right[1]) / 10 > 34);
      assert.equal(forecourt(id, kind, path.with(0, 0)), undefined);
    } else assert.equal(remain, undefined);
    const parts = secondStreet(id, kind, path);
    if ((id === 1989 && kind === "FENCE") || (id === 7395 && kind === "WALL")) {
      assert.deepEqual(parts, []);
      assert.equal(secondStreet(id, kind, path.with(-1, 0)), undefined);
    } else assert.equal(parts, undefined);
  }
  assert.equal(stationApproaches(new THREE.Group(), 9828, -2557, new Map(), walk), undefined);
  assert.equal(stationApproaches(new THREE.Group(), 0, 0, stationSites, walk), undefined);
});

test("paved approaches reach both towers, Russell Field and northbound Kendall without crossing a road", () => {
  const street = index(roads);
  for (const [x, y, key] of [
    [9529, -2235, "lech"], [9828, -2557, "lech"], [7009, -5571, "knncl"], [-7479, 6555, "alfcl"],
  ]) {
    const group = new THREE.Group();
    stationApproaches(group, x, y, stationSites, walk, true, -140);
    assert.equal(group.children.length, 1, key);
    const { position, pavingType } = group.children[0].geometry.attributes;
    assert(position.count > 6 && position.array.every(Number.isFinite));
    assert(pavingType.array.every(type => type === (key === "alfcl" ? 2 : 0)));
    const nearby = street.filter(([[l,b,r,t]]) =>
      r >= (x - 140) * 10 && l <= (x + 140) * 10 && t >= (y - 140) * 10 && b <= (y + 140) * 10);
    for (let i = 0; i < position.count; i++) {
      const j = (i + 1) % position.count;
      const u = position.getX(i), v = -position.getZ(i);
      const a = position.getX(j) - u, b = -position.getZ(j) - v;
      const steps = Math.ceil(Math.hypot(a, b));
      for (let k = 0; k <= steps; k++) {
        assert(!on(nearby, 10 * (u + a*k/steps), 10 * (v + b*k/steps)), key);
      }
    }
  }
});
