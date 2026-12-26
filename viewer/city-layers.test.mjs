import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { gunzipSync } from "node:zlib";
import * as T from "three";
import { nearWire, overheadGeometry, wirePath } from "./overhead.js";
import { createTerrain } from "./terrain.js";
import { cellAt, planVisible, pipeGeometry, planNetworks, syncStreetSymbols, vicinity } from "./city-layers.js";
import { cityFixtures } from "./city-fixtures.js";
import { createNavigator } from "./navigation.mjs";
import { dispose } from "./dispose.js";

function data(file) {
  const bytes = readFileSync(new URL("../" + file, import.meta.url));
  return JSON.parse(file.endsWith(".gz") ? gunzipSync(bytes) : bytes);
}
const index = data("grid/index.json"), core = data("grid/core.json.gz");
const routes = data("grid/routes.json.gz");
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

test("plan routes have distinct IDs and geometry, drawing provenance and explicit status", () => {
  const ids = new Set(), signatures = new Set(), sources = new Set(), statuses = new Set();
  for (const [src, source] of Object.entries(routes.sources)) {
    assert.ok(!Object.hasOwn(index.sources, src), "Would overwrite GIS source " + src);
    assert.ok(source.label && source.note, src);
    const url = new URL(source.url);
    assert.equal(url.protocol, "https:", src);
    if (/\.zip$/i.test(url.pathname)) {
      assert.match(source.dwg, /\.dwg$/i, src);
      for (const hash of [source.sha256, source.zipSha256]) assert.match(hash, /^[a-f\d]{64}$/i, src);
    } else if(src.startsWith("historic-")){
      assert.match(url.pathname,/\/HUA-\d+\.jpg$/i);
    } else {
      assert.match(url.pathname, /\.pdf$/i, src);
      assert.match(url.hash, /^#page=[1-9]\d*$/, src);
    }
  }
  for (const row of routes.rows) {
    const [kind, src, id, label, info, diameter, start, end, paths, extra] = row;
    assert.ok(Object.hasOwn(planNetworks, kind) && Object.hasOwn(routes.sources, src), id);
    assert.ok(typeof id === "string" && id && !ids.has(id), "Bad or duplicate route ID " + id);
    assert.ok(label && info && extra.layer && extra.basis, id);
    assert.equal(info.startsWith("Proposed."), extra.status === "proposed", id);
    assert.deepEqual([diameter, start, end], [null, null, null], "Unverified dimensions " + id);
    ids.add(id);
    sources.add(src);
    statuses.add(extra.status);
    assert.ok(paths.length, id);
    for (const p of paths) {
      assert.ok(p.length >= 4 && p.length % 2 === 0 && p.every(Number.isSafeInteger), id);
      const points = Array.from({ length: p.length / 2 }, (_, i) => p.slice(i * 2, i * 2 + 2));
      const signature = [kind, extra.status, [points.join(), points.reverse().join()].sort()[0]].join(":");
      assert.ok(!signatures.has(signature), "Duplicate route in either direction " + id);
      signatures.add(signature);
    }
  }
  assert.deepEqual(sources, new Set(Object.keys(routes.sources)));
  assert.deepEqual(statuses, new Set(["historical", "proposed"]));
});

// Walk uses feet, the source polylines use tenths of a foot.
function nearPath(paths, x, y, limit) {
  return paths.some(p => {
    for (let i = 2; i < p.length; i += 2) {
      const a = p[i - 2] / 10 - x, b = p[i - 1] / 10 - y;
      const u = p[i] / 10 - x - a, v = p[i + 1] / 10 - y - b;
      const t = Math.min(1, Math.max(0, -(u * a + v * b) / (u * u + v * v || 1)));
      if (Math.hypot(a + t * u, b + t * v) <= limit) return true;
    }
    return false;
  });
}

test("route coverage reconciles with the traces and locator rows, and Walk enters near a trace", t => {
  const nav = createNavigator(streets.paths), records = data("grid/records.json.gz");
  const seen = new Set(), codes = ["Electric", "HistoricGas", "Comcast", "Verizon"];
  let anchors = 0;
  assert.deepEqual(new Set(Object.keys(routes.coverage)), new Set(Object.keys(index.cells)));
  for (const k of Object.keys(routes.cells)) assert.ok(index.cells[k], k);
  for (const [key, { i, j }] of cells) {
    const coverage = routes.coverage[key], ids = routes.cells[key] || [], counts = {};
    const nearby = vicinity(routes, i, j);
    assert.equal(new Set(nearby).size, nearby.length, "Repeated route across cell boundary " + key);
    assert.equal(new Set(ids).size, ids.length, key);
    const rows = ids.map(id => {
      assert.ok(Number.isInteger(id) && routes.rows[id], key);
      seen.add(id);
      const row = routes.rows[id];
      assert.ok(nearby.includes(row), key);
      if(!row[9].archive)counts[row[0]] = (counts[row[0]] || 0) + 1;
      return row;
    }).filter(r=>!r[9].archive);
    assert.deepEqual(coverage.counts, counts, key);
    assert.equal(coverage.proposed, rows.filter(r => r[9].status === "proposed").length, key);
    const refs = (records.cells[key] || []).map(id => records.rows[id])
      .filter(r => r[0] === "drawing" && codes.some(code => r[9][code]));
    assert.equal(coverage.refs, refs.length, key);
    assert.ok([coverage.checked, coverage.attempted].every(n => Number.isInteger(n) && n >= 0), key);
    assert.ok(coverage.checked <= coverage.attempted, key);
    if (coverage.anchor === null) {
      assert.equal(coverage.street, null, key);
      continue;
    }
    anchors++;
    const [x, y] = coverage.anchor;
    assert.ok(Number.isInteger(x) && Number.isInteger(y), key);
    assert.equal(cellAt(x, y, index.width).join(), key);
    const nearest = nav.nearest(x, y), entry = nav.sample(nearest);
    assert.ok(nearest.dist <= Math.SQRT1_2 + .01, "Anchor off road " + key);
    assert.equal(entry.name, coverage.street, key);
    assert.equal(cellAt(entry.x, entry.y, index.width).join(), key);
    // The build accepts up to 45 feet, plus rounding of the anchor and trace vertices.
    assert.ok(rows.some(r => nearPath(r[8], x, y, 46)), "Anchor missed traces in " + key);
  }
  assert.ok(anchors);
  assert.equal(seen.size, routes.rows.length);
  t.diagnostic(anchors + " Walk entries for " + Object.keys(routes.cells).length + " traced cells");
});

test("real route instances stay below grade and retain historical lines and six-foot proposed dashes", t => {
  const root = pipeGeometry(routes.rows), lengths = new Map();
  for (const mesh of root.children) {
    assert.ok(mesh.isInstancedMesh && mesh.visible);
    const { items, category } = mesh.userData;
    const [, , depth, radius] = planNetworks[category];
    assert.equal(items.length, mesh.count);
    const a = mesh.instanceMatrix.array;
    assert.ok(a.every(Number.isFinite));
    for (let i = 0; i < mesh.count; i++) {
      const { row } = items[i], k = 16 * i;
      assert.equal(row[0], category);
      assert.ok(nearPath(row[8], a[k + 12], -a[k + 14], .001), row[2]);
      assert.ok(Math.abs(a[k + 13] + depth) < 1e-5, row[2]);
      const extent = Math.abs(a[k + 5]) / 2 + Math.hypot(a[k + 1], a[k + 9]);
      assert.ok(Math.abs(extent - radius) < 1e-5 && a[k + 13] + extent < 0, row[2]);
      const span = Math.hypot(a[k + 4], a[k + 5], a[k + 6]);
      assert.ok(span > 0, row[2]);
      if (row[9].status === "proposed") {
        assert.ok(span <= 6.00001, row[2]);
        if (!lengths.has(row)) {
          const above = new T.Vector3(a[k + 12], 0, a[k + 14]);
          const ray = new T.Raycaster(above, new T.Vector3(0, -1, 0));
          assert.ok(ray.intersectObject(mesh).some(hit => hit.instanceId === i), "Cannot pick " + row[2]);
        }
      }
      lengths.set(row, (lengths.get(row) || 0) + span);
    }
  }
  let proposed = 0;
  for (const row of routes.rows) {
    const dashed = row[9].status === "proposed";
    if (dashed) proposed++;
    let expected = 0;
    for (const p of row[8]) {
      let feet = 0;
      for (let i = 2; i < p.length; i += 2) feet += Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]) / 10;
      // Dash phase continues around bends, with a three-foot gap after each six-foot dash.
      expected += dashed ? Math.floor(feet / 9) * 6 + Math.min(6, feet % 9) : feet;
    }
    assert.ok(lengths.has(row), "Missing route instance " + row[2]);
    assert.ok(Math.abs(lengths.get(row) - expected) < .001,
      row[2] + " rendered " + lengths.get(row) + " ft, expected " + expected + " ft");
  }
  assert.ok(proposed);
  t.diagnostic(lengths.size + " pickable traces including " + proposed + " proposed");
  dispose(root);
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

test("the inferred-burial filter preserves valid entries and explicit provider evidence", () => {
  const nav=createNavigator(streets.paths);
  for(const [key,c] of Object.entries(routes.coverage)){
    for(const subset of ["","direct","ducts","archive"]){
      const active=c[subset]||c;
      const rows=(routes.cells[key]||[]).map(i=>routes.rows[i]).filter(r=>{
        const x=r[9];
        if(x.archive)return subset==="archive";
        return !subset || (subset==="direct" && !x.inferred) || (subset==="ducts" && x.conduit);
      });
      const counts={};
      for(const row of rows)counts[row[0]]=(counts[row[0]]||0)+1;
      assert.deepEqual(active.counts,counts,key);
      assert.equal(Boolean(active.anchor||active.field),rows.length>0,key);
      if(!rows.length)continue;
      const [x,y]=active.anchor||active.field;
      assert.equal(cellAt(x,y,index.width).join(),key);
      const nearest=nav.nearest(x,y);
      if(active.field){
        assert.ok(nearest.dist<2500);
        assert.ok(rows.some(r=>nearPath(r[8],x,y,.72)));
      }else{
        assert.equal(nav.sample(nearest).name,active.street,key);
        assert.ok(rows.some(r=>nearPath(r[8],x,y,46)));
      }
    }
  }
  for(const [kind,src,id,,,,,,,extra] of routes.rows){
    if(kind!=="verizon" && kind!=="comcast")continue;
    assert.ok(routes.sources[src].dwg,id);
    assert.ok(extra.layer.toLowerCase().includes(kind) || extra.annotations?.length,id);
  }
});

test("only the chosen plan subset appears and every batch honors the record flags", () => {
  const model=pipeGeometry(routes.rows);
  for(const mesh of model.children){
    for(const {row} of mesh.userData.items){
      const x=row[9];
      if(x.basis==="separate overhead layer" || x.basis==="gas line without burial label")assert.ok(x.inferred);
      assert.equal(planVisible(mesh.userData,"",true),!x.archive,row[2]);
      assert.equal(planVisible(mesh.userData,"",false),!x.archive && !x.inferred,row[2]);
      assert.equal(planVisible(mesh.userData,"ducts",true),!x.archive && !!x.conduit,row[2]);
      assert.equal(planVisible(mesh.userData,"archive",false),!!x.archive,row[2]);
    }
  }
  dispose(model);
});

const aerial=data("grid/overhead.json.gz");
test("wire records have two distinct pole matches, intact source positions and a local entry", t=>{
  assert.equal(aerial.width,index.width);
  assert.deepEqual(aerial.rows.filter(r=>r[0]==="pole"),core.rows.filter(r=>r[0]==="pole"));
  const poles=new Map(),pairs=new Set(), seen=new Set();
  for(const row of aerial.rows){
    assert.ok(["pole","surveyPole","wire"].includes(row[0]));
    const meta=aerial.sources[row[1]];
    assert.equal(new URL(meta.url).protocol,"https:");
    if(row[0]!=="pole")assert.match(meta.sha256,/^[a-f0-9]{64}$/);
    if(row[0]==="wire")continue;
    assert.ok(!poles.has(row[2]));
    poles.set(row[2],row[8][0].map(n=>n/10));
  }
  for(const row of aerial.rows.filter(r=>r[0]==="wire")){
    const x=row[9], key=x.mountIds.map(String).sort().join("/");
    assert.ok(!pairs.has(key),key);
    pairs.add(key);
    assert.ok(x.handle && x.layer && x.mountIds.length===2 && x.mountIds[0]!==x.mountIds[1]);
    assert.deepEqual(x.mounts,x.mountIds.map(id=>poles.get(id)));
    for(const i of [0,1]){
      assert.ok(x.gaps[i]<=4);
      const [u,v]=x.points[i];
      assert.ok(Math.abs(row[8][0][2*i]/10-u)<.051 && Math.abs(row[8][0][2*i+1]/10-v)<.051);
      assert.ok(Math.hypot(x.mounts[i][0]-u,x.mounts[i][1]-v)<4.1);
    }
  }
  for(const [key] of cells){
    const coverage=aerial.coverage[key], ids=aerial.cells[key]||[], totals={};
    assert.equal(new Set(ids).size,ids.length);
    const rows=ids.map(i=>aerial.rows[i]);
    for(const r of rows){
      seen.add(r);
      totals[r[0]]=(totals[r[0]]||0)+1;
    }
    assert.deepEqual(coverage.counts,totals);
    const pt=coverage.anchor||coverage.field;
    assert.equal(!!pt,rows.length>0);
    if(!pt)continue;
    assert.ok(pt.every(Number.isInteger));
    assert.equal(cellAt(...pt,index.width).join(),key);
    if(totals.wire)assert.ok(rows.some(r=>r[0]==="wire" && nearPath(r[8],...pt,46)),key);
  }
  assert.equal(seen.size,aerial.rows.length);
  t.diagnostic(poles.size+" poles and "+pairs.size+" documented overhead spans");
});

test("wire evidence retains unambiguous GIS matches separately from display poles",()=>{
  const poles=core.rows.filter(r=>r[0]==="pole").map(r=>[r[2],r[8][0].map(n=>n/10)]);
  let matchedPairs=0;
  for(const row of aerial.rows.filter(r=>r[0]==="wire")){
    const {points,poleIds,poleSupports,gaps,mountIds}=row[9];
    assert.equal(poleIds.length,2);
    if(poleIds.every(Number.isInteger))matchedPairs++;
    else assert.ok(poleSupports.every(Boolean),row[2]);
    for(const [i,[x,y]] of points.entries()){
      const distance=([a,b])=>Math.hypot(x-a,y-b);
      const nearby=poles.filter(([,p])=>distance(p)<=4).sort((a,b)=>distance(a[1])-distance(b[1]));
      const [id,point]=nearby[0]||[];
      const unique=point && nearby.every(([,p])=>Math.hypot(p[0]-point[0],p[1]-point[1])<=.3);
      assert.equal(poleIds[i],unique?id:null,row[2]);
      if(unique)assert.equal(mountIds[i],id,row[2]);
      // Source coordinates and gaps are independently rounded to hundredths of a foot.
      const gap=distance(unique?point:poleSupports[i].point);
      assert.ok(Math.abs(gap-gaps[i])<.02,row[2]);
    }
  }
  assert.equal(matchedPairs,66);
});

test("suspended cables attach at both ends, sag above grade and remain selectable",()=>{
  const wires=aerial.rows.filter(r=>r[0]==="wire");
  for(const row of wires){
    const mounts=row[9].mounts, path=wirePath(mounts);
    assert.ok(path.every(p=>p.y>24 && p.y<=29.0001));
    assert.ok(path[(path.length-1)/2].y<28.6);
    for(const [i,p] of [path[0],path.at(-1)].entries()){
      const [x,y]=mounts[i];
      assert.ok(p.distanceTo(new T.Vector3(x,29,-y))<1e-6);
    }
  }
  const group=overheadGeometry(aerial.rows);
  for(const m of group.children){
    assert.ok(m.instanceMatrix.array.every(Number.isFinite));
    assert.equal(m.userData.items.length,m.count);
  }
  const mesh=group.children.find(o=>o.userData.items[0].row[0]==="wire");
  const a=mesh.instanceMatrix.array;
  const ray=new T.Raycaster(new T.Vector3(a[12],40,a[14]),new T.Vector3(0,-1,0));
  assert.ok(ray.intersectObject(mesh).some(hit=>hit.instanceId===0));
  ray.camera=new T.PerspectiveCamera(60,1,.1,500);
  const dx=a[4],dz=a[6],norm=Math.hypot(dx,dz);
  ray.ray.origin.add(new T.Vector3(-dz/norm,0,dx/norm).multiplyScalar(.13));
  assert.equal(nearWire(group,ray,10,720).instanceId,0);
  assert.equal(nearWire(group,ray,1,720),undefined);
  dispose(group);
  const pole=aerial.rows.find(r=>r[0]==="pole"),[x,y]=pole[8][0];
  const pilot=overheadGeometry([pole],{avenueFixtures:[["pole",x,y,0,pole[2]]]});
  assert.equal(pilot.children.length,0);
  dispose(pilot);
});

test("overhead supports follow the terrain but cables span the grade between mounts",()=>{
  const terrain=createTerrain(data("data/terrain.json"));
  const row=aerial.rows.find(r=>r[0]==="wire" && Math.abs(
    terrain.elevationAt(...r[9].mounts[0])-terrain.elevationAt(...r[9].mounts[1]))>2);
  const {mounts,mountIds}=row[9];
  const rows=aerial.rows.filter(r=>mountIds.includes(r[2])).concat([row]);
  const flat=wirePath(mounts);
  for(const enabled of [true,false]){
    terrain.enabled=enabled;
    const heights=mounts.map(([x,y])=>terrain.elevationAt(x,y));
    const group=overheadGeometry(rows,null,terrain);
    const poles=group.children.find(m=>!m.userData.cables);
    const cables=group.children.find(m=>m.userData.cables);
    assert.equal(poles.count,2);
    for(const [i,{row:pole}] of poles.userData.items.entries()){
      const h=heights[mountIds.indexOf(pole[2])];
      assert.ok(Math.abs(poles.instanceMatrix.array[16*i+13]-h)<.001);
    }
    // Inspect both ends of every rendered cylinder, excluding the two collars.
    for(let i=0;i<flat.length-1;i++){
      const m=new T.Matrix4();
      cables.getMatrixAt(i,m);
      for(const k of [0,1]){
        const t=(i+k)/(flat.length-1);
        const point=new T.Vector3(0,k-.5,0).applyMatrix4(m);
        const expected=flat[i+k].clone();
        expected.y+=heights[0]+(heights[1]-heights[0])*t;
        assert.ok(point.distanceTo(expected)<.001);
      }
    }
    dispose(group);
  }
});
