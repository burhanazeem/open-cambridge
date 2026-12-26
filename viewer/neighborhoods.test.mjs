import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import test from "node:test";
import * as T from "three";
import { readCity } from "./context.js";
import { ensureTiles, houses } from "./houses.js";
import { setCanvasFactory } from "./facades.js";
import { createTerrain, seatBuildings, buildingSite } from "./terrain.js";
import { buildingSectors } from "./memorial-buildings.mjs";
import { addDecks } from "./neighborhoods/decks.mjs";
import decks from "./neighborhoods/decks.json" with { type: "json" };
import views from "./neighborhoods/deck-views.json" with { type: "json" };

const byRow = new Map(views.map(v => [v.row, v]));
const deckRows = new Map();
for (const deck of decks) {
  if (!deckRows.has(deck.row)) deckRows.set(deck.row, []);
  deckRows.get(deck.row).push(deck);
}

const read = path => readFileSync(new URL("../" + path.split("?")[0], import.meta.url));
const fetchOffline = async path => new Response(read(path));
const original = globalThis.fetch;
globalThis.fetch = fetchOffline;
const { B, P, streets, water } = await readCity();
globalThis.fetch = original;
const city = new Map(B.map(b => [b[4], b]));
const terrain = createTerrain(JSON.parse(read("data/terrain.json")), water);

test("every deck host has exactly one test camera", () => {
  assert.equal(views.length, 656);
  assert.equal(byRow.size, views.length);
  assert.deepEqual(new Set(byRow.keys()), new Set(deckRows.keys()));
});

test("all 708 individual rings match the archival height, residential host and overlaps", () => {
  assert.equal(decks.length, 708);
  assert.equal(new Set(decks.map(d => d.row + "/" + d.index)).size, decks.length);
  for (const d of decks) {
    const b = city.get(d.row);
    assert.equal(b[0], d.id);
    assert.equal(b.residential, true);
    assert.deepEqual(b[5], d.parcels);
    assert.deepEqual(b.entryFeatures.decks[d.index], d.ring);
    assert.equal(b.entryFeatures.deckHeights[d.index], d.height);
    assert.ok(d.height >= 5.2 && d.rails.length);
    const view = byRow.get(d.row);
    assert.equal(P[b[5][0][0]][2], view.parcel);
    assert.equal(b.address, view.address);
  }
});

test("skip distant houses, stale parcel links and changed geometry", () => {
  const b = city.get(3745);
  const group = new T.Group();
  for (const override of [
    { detailed: false }, { residential: false }, { 0: "stale" },
    { 5: [[1, 100]] }, { entryFeatures: null },
    { entryFeatures: { ...b.entryFeatures, deckHeights: [1] } },
    { entryFeatures: { ...b.entryFeatures, decks: [[1, 2, 3, 4, 5, 6]] } },
  ]) addDecks(group, [{...b, detailed: true, ...override}], terrain, streets);
  addDecks(group, [{...b, detailed: true}], terrain, streets, 0, 0);
  assert.equal(group.children.length, 0);
});

// Carved relief and the caps on a landing can meet its edge. Test the inner
// platform for entry vertices that rise through it beyond that tolerance.
function entryConflict(entry, deck, base) {
  if (!entry) return false;
  const vertices = entry.geometry.attributes.position;
  const r = deck.ring;
  for (let j=0; j<vertices.count; j++) {
    const height = vertices.getY(j)-base-deck.height;
    if (height < -.55 || height > .1) continue;
    const x=vertices.getX(j), y=-vertices.getZ(j);
    let inside=false, distance=Infinity;
    for (let i=0; i<r.length; i+=2) {
      const a=r[i]/10, b=r[i+1]/10;
      const u=r[(i+2)%r.length]/10-a, v=r[(i+3)%r.length]/10-b;
      if ((b>y) !== (b+v>y) && x<a+u*(y-b)/v) inside=!inside;
      const t=Math.max(0,Math.min(1,((x-a)*u+(y-b)*v)/(u*u+v*v)));
      distance=Math.min(distance,Math.hypot(a+u*t-x,b+v*t-y));
    }
    if (inside && distance>.45) return true;
  }
  return false;
}

test("all deck views reach level, pickable geometry on the real seated houses", async t => {
  t.mock.method(globalThis, "fetch", fetchOffline);
  const pixels = () => ({data: []}), gradient = () => ({addColorStop() {}});
  const context = new Proxy({
    createLinearGradient: gradient, createRadialGradient: gradient,
    getImageData: pixels, createImageData: pixels,
  }, { get: (obj, prop) => obj[prop] || (() => {}) });
  setCanvasFactory((width, height) => ({ width, height, getContext: () => context }));
  t.after(() => setCanvasFactory(null));
  const mats = Object.fromEntries(["boards","brick","solid","shingle","glass"]
    .map(k => [k, {mat: new T.MeshLambertMaterial()}]));
  const hidden = [];
  for (const {row, camera: [x,y,range,yaw,degrees,aim=15]} of views) {
    assert.equal(await ensureTiles(x, y), 0);
    const b = city.get(row), group = new T.Group();
    const draw = plain => houses(group, [b], new Set(), mats, plain, streets, x, y);
    draw(false);
    seatBuildings(group, terrain, { find: key => city.get(key), streets, mats, plain:false });
    const base = buildingSite(b, terrain, streets).base;
    addDecks(group, [b], terrain, streets, x, y);
    const floor = group.getObjectByName("Raised decks"), details = group.getObjectByName("Deck joinery");
    assert.ok(floor && details, "Missing elevated deck at " + row);
    const p = floor.geometry.attributes.position, n = floor.geometry.attributes.normal;
    assert.equal(floor.userData.rows.length, p.count / 3);
    assert.ok(floor.userData.rows.every(i => i === row));
    assert.equal(details.userData.instances.length, details.count);
    assert.ok(details.userData.instances.every(i => i === row));
    assert.ok(details.instanceMatrix.array.every(Number.isFinite));
    assert.ok(details.instanceColor.array.every(Number.isFinite));
    const target = deckRows.get(row);
    for (const mesh of [floor, details]) {
      const origin = mesh.geometry.attributes.wallBase;
      assert.equal(origin.count, mesh.isInstancedMesh ? mesh.count : p.count);
      assert.ok(origin.array.every(z => Math.abs(z-base) < .0001));
    }
    const entry = group.getObjectByName("Illustrated entry");
    for (const deck of target) assert.equal(entryConflict(entry,deck,base), false, "Entry conflict at " + row);
    const hits = new T.Raycaster(new T.Vector3(x, base+60, -y), new T.Vector3(0,-1,0))
      .intersectObject(floor);
    assert.ok(hits.length > 0);
    for (const height of new Set(target.map(d => d.height))) {
      const level = base+height;
      let area = 0;
      for (let i=0; i<p.count; i+=3) {
        if (Math.abs(level-p.getY(i)) > .0001) continue;
        assert.ok(n.getY(i) > .99);
        const v = j => new T.Vector3().fromBufferAttribute(p, j);
        area += new T.Triangle(v(i),v(i+1),v(i+2)).getArea();
      }
      let expected = 0;
      for (const d of target.filter(d => d.height === height)) {
        const ring = d.ring;
        let signed = 0;
        for (let i=0;i<ring.length;i+=2) {
          const j=(i+2)%ring.length;
          signed += ring[i]*ring[j+1]-ring[i+1]*ring[j];
        }
        expected += Math.abs(signed)/200;
      }
      assert.ok(Math.abs(area-expected)<.05, "Platform area " + row);
    }
    // Check the sightline against the actual roof, wall and relief meshes.
    group.updateMatrixWorld(true);
    for (const distance of [range, range*2]) {
      const pitch = degrees*Math.PI/180, horizontal = distance*Math.cos(pitch);
      const u = x-Math.sin(yaw)*horizontal, v = y-Math.cos(yaw)*horizontal;
      const h = Math.max(terrain.elevationAt(x,y)+aim+distance*Math.sin(pitch), terrain.elevationAt(u,v)+30);
      const eye = new T.Vector3(u,h,-v);
      const ray = new T.Raycaster(eye,hits[0].point.clone().sub(eye).normalize());
      const neighbors = B.filter(candidate => {
        if (candidate === b) return false;
        const [w,s,e,n] = candidate.box;
        if (w>x+distance+8 || s>y+distance+8 || e<x-distance-8 || n<y-distance-8) return false;
        return ray.ray.intersectsBox(new T.Box3(new T.Vector3(w-5,-200,-n-5), new T.Vector3(e+5,200,-s+5)));
      });
      const surroundings = new T.Group();
      houses(surroundings, neighbors, new Set(), mats, false, streets, x, y);
      seatBuildings(surroundings, terrain, {find:key => city.get(key), streets, mats, plain:false});
      addDecks(surroundings, neighbors, terrain, streets, x, y);
      surroundings.updateMatrixWorld(true);
      const first = ray.intersectObjects([...group.children, ...surroundings.children])[0];
      if (first?.object !== details && first?.object !== floor) hidden.push([row,distance]);
    }
    group.clear();
    draw(true);
    assert.equal(group.getObjectByName("Raised decks"), undefined);
  }
  assert.deepEqual(hidden, []);
});

test("Memorial Drive hosts still receive their decks when the river cache owns the shell", () => {
  const rows = [3695,15787,15788,4757,5563];
  const records = JSON.parse(read("walk/memorial-buildings.json")).filter(r => rows.includes(r[0]));
  const route = JSON.parse(read("walk/memorial-route.json"));
  const group = new T.Group();
  for (const sector of buildingSectors(route, records).values()) {
    const mesh = sector.finish(new T.MeshLambertMaterial());
    const ids = mesh.userData.rows = new Uint32Array(mesh.geometry.index.count/3);
    sector.rows.forEach(([start,id],i) => ids.fill(id,start,sector.rows[i+1]?.[0] ?? ids.length));
    group.add(mesh);
  }
  const buildings = rows.map(row => city.get(row));
  for (const b of buildings) b.detailed = false;
  const mats = {solid: {mat: new T.MeshLambertMaterial()}, brick: {mat: new T.MeshLambertMaterial()}};
  seatBuildings(group, terrain, {find: key => city.get(key), streets, mats, plain:false});
  for (const b of buildings) addDecks(group, [b], terrain, streets, ...byRow.get(b[4]).camera.slice(0,2));
  const floors = group.children.filter(m => m.name === "Raised decks");
  assert.deepEqual(new Set(floors.flatMap(m => [...m.userData.rows])), new Set(rows));
  group.updateMatrixWorld(true);
  for (const row of rows) {
    const [x,y,d,yaw,pitch] = views.find(v => v.row === row).camera;
    const level = buildingSite(city.get(row),terrain,streets).base + decks.find(d => d.row === row).height;
    const angle = pitch*Math.PI/180, h = d*Math.cos(angle);
    const eye = new T.Vector3(x-Math.sin(yaw)*h, terrain.elevationAt(x,y)+15+d*Math.sin(angle),
      -y+Math.cos(yaw)*h);
    const ray = new T.Raycaster(eye, new T.Vector3(x,level,-y).sub(eye).normalize());
    const first = ray.intersectObjects(group.children)[0];
    assert.ok(["Raised decks", "Deck joinery"].includes(first?.object.name), String(row));
  }
});
