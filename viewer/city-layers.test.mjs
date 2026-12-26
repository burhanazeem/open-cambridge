import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { gunzipSync } from "node:zlib";
import * as T from "three";
import { cellAt, pipeGeometry, syncStreetSymbols, vicinity } from "./city-layers.js";
import { cityFixtures } from "./city-fixtures.js";
import { createNavigator } from "./navigation.mjs";
import { dispose } from "./dispose.js";

function data(file) {
  const bytes = readFileSync(new URL("../" + file, import.meta.url));
  return JSON.parse(file.endsWith(".gz") ? gunzipSync(bytes) : bytes);
}
const index = data("grid/index.json"), core = data("grid/core.json.gz");
const cells = Object.entries(index.cells);
const streets = data("walk/streets.json.gz");
const lights = new Set(streets.lights.map(([x, y]) => [x, y].join()));
const fixtureKinds = new Set([
  "hydrant", "inlet", "ramp", "pole", "signal", "bench", "bin", "shelter", "extraLight", "overheadSign", "sign",
]);

test("all grid cells reconcile with the three packs, without rendering drawing or project locators", t => {
  const totals = {}, counts = new Map(cells.map(([key]) => [key, {}]));
  const ids = new Map(), references = new Set(["drawing", "project"]);
  for (const name of ["core", "surface", "records"]) {
    const pack = name === "core" ? core : data("grid/" + name + ".json.gz");
    const seen = new Uint8Array(pack.rows.length);
    for (const [key, rows] of Object.entries(pack.cells)) {
      const local = counts.get(key);
      assert.ok(local, "Unknown cell " + key);
      assert.equal(new Set(rows).size, rows.length, "Repeated row inside " + key);
      for (const i of rows) {
        if (!Number.isInteger(i) || !pack.rows[i]) assert.fail("Invalid row index " + name + "/" + key);
        const kind = pack.rows[i][0];
        seen[i] = 1;
        local[kind] = (local[kind] || 0) + 1;
      }
    }
    assert.equal(seen.indexOf(0), -1, "Unreferenced " + name + " row");
    for (const [kind, source, id, , , diameter, from, to, paths] of pack.rows) {
      if (!index.sources[source]?.url?.startsWith("https://")) assert.fail("Missing source " + source);
      if (!ids.has(source)) ids.set(source, new Set());
      if (ids.get(source).has(id)) assert.fail("Duplicate source ID " + source + "/" + id);
      ids.get(source).add(id);
      totals[kind] = (totals[kind] || 0) + 1;
      if (!paths.length || paths.some(p => p.length < 2 || p.length % 2 || !p.every(Number.isFinite)))
        assert.fail("Invalid source geometry " + source + "/" + id);
      if (references.has(kind) !== (name === "records")) assert.fail("Misclassified " + kind);
      if (name === "records") assert.deepEqual([diameter, from, to], [null, null, null]);
    }
    if (name === "records") {
      assert.ok(pack.rows.length);
      assert.equal(pipeGeometry(pack.rows).children.length, 0, "Plan locator appeared as utility geometry");
    }
    t.diagnostic(name + " counted " + pack.rows.length + " distinct records");
  }
  assert.deepEqual(totals, index.totals);
  for (const [key, cell] of cells) assert.deepEqual(counts.get(key), cell.counts, key);
});

test("every street anchor round-trips through Walk navigation in the same grid cell", t => {
  const nav = createNavigator(streets.paths);
  let maxGap = 0, anchors = 0;
  assert.ok(cells.length && index.width > 0);
  for (const [key, { i, j, anchor, counts }] of cells) {
    assert.equal([i, j].join(), key);
    const near = vicinity(core, i, j), unique = new Set(near);
    assert.equal(unique.size, near.length, "Duplicate geometry near " + key);
    for (const id of core.cells[key] || []) assert.ok(unique.has(core.rows[id]), key);
    assert.equal(Boolean(anchor), Boolean(counts.street), "Missing or invented anchor at " + key);
    if (!anchor) continue;
    anchors++;
    const [x, y] = anchor, nearest = nav.nearest(x, y);
    const sample = nav.sample(nearest);
    const gap = Math.hypot(x - sample.x, y - sample.y);
    const entry = nav.sample(nav.nearest(...anchor.map(Math.round)));
    assert.equal(entry.name,index.cells[key].streets[0],"Walk street differs from atlas heading at "+key);
    assert.equal(cellAt(entry.x,entry.y,index.width).join(),key);
    assert.equal(cellAt(x, y, index.width).join(), key);
    assert.equal(cellAt(sample.x, sample.y, index.width).join(), key, "Walk changed cell at " + key);
    // Both the anchor and the route vertices are quantized to tenths of a foot.
    assert.ok(gap < 0.15 && Math.abs(gap - nearest.dist) < 1e-6, key + " gap " + gap);
    maxGap = Math.max(maxGap, gap);
  }
  assert.ok(anchors);
  t.diagnostic(anchors + " of " + cells.length + " cells have street anchors. Maximum gap " + maxGap.toFixed(4) + " ft");
});

test("real pipe dimensions and estimated depths stay in bounds and below grade", () => {
  const kinds = new Set(["water", "sewer", "combined", "storm", "trench", "culvert", "retired", "vault"]);
  const rows = core.rows.filter(r => kinds.has(r[0]));
  for (const [kind, src, id, , , d, start, end] of core.rows) {
    // The largest documented bores are 144 in MWRA combined mains.
    if (d !== null && !(Number.isFinite(d) && d > 0 && d <= 144)) assert.fail("Diameter " + src + "/" + id);
    for (const depth of [start, end]) {
      if (depth === null) continue;
      if (!kinds.has(kind) || !Number.isFinite(depth) || depth > 50 || depth <= (d || 0) / 24)
        assert.fail("Invalid center depth " + src + "/" + id);
    }
  }
  assert.ok(rows.length);
  // Avoid retaining a city-sized scene. Generate each line once, including collars.
  for (let i = 0; i < rows.length; i += 1500) {
    const batch = rows.slice(i, i + 1500), root = pipeGeometry(batch), drawn = new Set();
    for (const m of root.children) {
      const a = m.instanceMatrix.array;
      assert.equal(m.count, m.userData.items.length);
      assert.ok(a.every(Number.isFinite));
      for (let j = 0; j < m.count; j++) {
        const k = 16 * j;
        // Unit cylinder Y extent after rotation, scaling and translation.
        const top = a[k + 13] + Math.abs(a[k + 5]) / 2 + Math.hypot(a[k + 1], a[k + 9]);
        const row = m.userData.items[j].row;
        if (top >= 0) assert.fail("Above-grade pipe " + row[1] + "/" + row[2]);
        drawn.add(row);
      }
    }
    assert.equal(drawn.size, batch.length);
    dispose(root);
  }
});

test("pipe grades interpolate by horizontal distance, with level fallback for a missing end", () => {
  const row = ["water", "wet_water", 1, "", "", 12, 4, 11, [[0, 0, 30, 0, 30, 40]]];
  for (const [from, to, heights] of [[4, 11, [-5.5, -9]], [4, null, [-4, -4]], [null, 8, [-8, -8]]]) {
    const input = row.with(6, from).with(7, to);
    const root = pipeGeometry([input]), mesh = root.children.find(m => m.count === 2);
    const matrix = new T.Matrix4(), point = new T.Vector3(), scale = new T.Vector3();
    for (let i = 0; i < 2; i++) {
      assert.equal(mesh.userData.items[i].row, input);
      mesh.getMatrixAt(i, matrix);
      matrix.decompose(point, new T.Quaternion(), scale);
      assert.ok(point.distanceTo(new T.Vector3(i ? 3 : 1.5, heights[i], i ? -2 : 0)) < 1e-5);
      assert.ok(Math.abs(scale.x - 0.5) < 1e-5);
    }
    dispose(root);
  }
});

test("surface instancing keeps exact pick records and transforms east/north feet correctly", () => {
  const kinds = [...fixtureKinds, "meter"];
  const features = kinds.flatMap(kind => [
    { kind, x: 12, y: 9, angle: Math.PI / 2, length: 7 },
    { kind, x: -5, y: -7 },
  ]);
  const meshes = cityFixtures(features);
  assert.equal(meshes.length, kinds.length);
  assert.deepEqual(cityFixtures([]), []);
  const picked = new Set();
  for (const mesh of meshes) {
    assert.ok(mesh.isInstancedMesh && mesh.count === 2);
    assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite));
    const matrix = new T.Matrix4();
    for (let i = 0; i < mesh.count; i++) {
      const item = mesh.userData.items[i];
      picked.add(item);
      mesh.getMatrixAt(i, matrix);
      assert.deepEqual(new T.Vector3().setFromMatrixPosition(matrix).toArray(), [item.x, 0, -item.y]);
      const axis = new T.Vector3(1, 0, 0).transformDirection(matrix);
      assert.ok(Math.abs(axis.z - (item.angle ? -1 : 0)) < 1e-6);
    }
    dispose(mesh);
  }
  assert.ok(features.every(f => picked.has(f)));
});

test("city fixtures avoid duplicate point symbols, original lamps and Hampshire pilot fittings", () => {
  const existing = data("walk/furniture.json");
  const rows = core.rows.filter(r => fixtureKinds.has(r[0]));
  const block = pipeGeometry(rows, lights), symbols = new Set(), kinds = new Set();
  for (const mesh of block.children) {
    if (mesh.userData.category !== "street") continue;
    for (const { kind, x, y, length, row } of mesh.userData.items) {
      assert.equal(row[0], kind);
      kinds.add(kind);
      const pos = [Math.round(x * 10), Math.round(y * 10)].join();
      if (kind === "extraLight") assert.ok(!lights.has(pos), "Original lamp at " + pos);
      if (kind === "bench") assert.ok(length <= 9, "Oversized bench at " + pos);
      if (row[8][0].length === 2) {
        assert.ok(!symbols.has(kind + pos), "Repeated " + kind + " at " + pos);
        symbols.add(kind + pos);
      }
      const overlap = existing.some(([k, a, b]) =>
        (k === "grate" ? "inlet" : k) === kind && Math.hypot(a / 10 - x, b / 10 - y) < 3);
      assert.ok(!overlap, "Duplicate pilot " + kind + " at " + pos);
    }
  }
  assert.deepEqual(kinds, fixtureKinds);
  dispose(block);
});

test("off-street viewpoints stay in cells with actual geometry and no named street", () => {
  const nav = createNavigator(streets.paths);
  const kinds = new Set(["water","storm","sewer","combined","trench","culvert","manhole","outfall","inlet","valve","fitting","pump","vault"]);
  let count = 0;
  for (const [key, cell] of cells) {
    const rows = (core.cells[key] || []).map(i => core.rows[i]).filter(r => kinds.has(r[0]));
    assert.equal(Boolean(cell.field), !cell.anchor && rows.length > 0, key);
    if (!cell.field) continue;
    count++;
    const [x,y] = cell.field;
    assert.equal(cellAt(x, y, index.width).join(), key);
    assert.ok(nav.nearest(x,y).dist < 2500);
    const near = rows.some(r => r[8].some(path => {
      for (let i=0; i<path.length; i+=2) {
        const a = path[i]/10-x, b = path[i+1]/10-y;
        const u = i ? path[i-2]/10-x-a : 0, v = i ? path[i-1]/10-y-b : 0;
        const t = Math.min(1,Math.max(0,-(u*a+v*b)/(u*u+v*v||1)));
        if (Math.hypot(a+t*u,b+t*v) <= Math.SQRT1_2 + .01) return true;
      }
      return false;
    }));
    assert.ok(near, "Viewpoint missed utility in "+key);
  }
  assert.ok(count);
});

test("plan links resolve to the referenced titles, sheets and street records", () => {
  const linked=new Set();
  for(const [key,c] of cells){
    const indices=(core.cells[key]||[]).flatMap(i=>core.rows[i][0]==="street" ? core.rows[i][9]||[] : []);
    assert.deepEqual(c.traffic,Array.from(new Set(indices)).sort((a,b)=>a-b));
    for(const i of c.traffic)linked.add(i);
  }
  assert.equal(linked.size,index.traffic.length);
  for(const i of linked){
    const plan=index.traffic[i];
    assert.ok(index.plans[plan.projectId].documents.some(d=>d.sourceUrl===plan.sourceUrl));
    for(const field of ["signPlanPages","signSchedulePages","markingPlanPages"]){
      const pages=plan[field];
      if(pages)assert.ok(pages[0]>0 && pages[1]>=pages[0]);
    }
  }
});

test("loaded Mass Ave fixtures replace only the same grid symbols, keeping inlet shafts", () => {
  const avenueFixtures = data("walk/avenue-life.json").fixtures;
  const avenueRoofs = data("walk/avenue-transit.json").roofs;
  const rows = core.rows.filter(r => fixtureKinds.has(r[0]));
  const block = pipeGeometry(rows,lights);
  const size = () => block.userData.symbols.reduce((n, m) => n + m.count, 0);
  const before = size();
  const shafts = block.children.filter(m => m.userData.category === "access");
  assert.ok(shafts.length);
  const street = {avenueFixtures,avenueRoofs};
  syncStreetSymbols(block,street);
  const matches = avenueFixtures.filter(([kind])=>kind!=="rack").length+avenueRoofs.length;
  assert.equal(before-size(),matches);
  assert.ok(shafts.every(m=>m.parent===block));
  syncStreetSymbols(block,undefined);
  assert.equal(size(),before);
  dispose(block);
});

test("Memorial Drive park symbols replace overlapping city benches and lamps only while active", () => {
  const rows = core.rows.filter(r => ["extraLight","bench"].includes(r[0]));
  const block = pipeGeometry(rows,lights);
  const size = kind => block.userData.symbols.flatMap(m=>m.userData.items).filter(p=>p.kind===kind).length;
  const before = [size("bench"),size("extraLight")];
  syncStreetSymbols(block,undefined,true);
  assert.deepEqual([before[0]-size("bench"),before[1]-size("extraLight")],[40,261]);
  syncStreetSymbols(block,undefined,false);
  assert.deepEqual([size("bench"),size("extraLight")],before);
  dispose(block);
});
