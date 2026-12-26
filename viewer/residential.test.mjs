import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as T from "three";
import { housingShare, pitchedHouse, residentialHeight } from "./residential.mjs";
import { atticOpenings, gableBatch } from "./residential-gables.mjs";
import { studyRoofs, useHouseShell } from "./residential-studies.mjs";
import { dimensions, fallback, wallPlanes } from "./building-geometry.mjs";
import { districtStudy } from "./districts.mjs";
import { readCity } from "./context.js";
import { setCanvasFactory } from "./facades.js";
import { houses, shellInputs } from "./houses.js";

const close = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) <= eps, a + " vs " + b);
const rectangle = (w = 40, d = 24) => [0, 0, w * 10, 0, w * 10, d * 10, 0, d * 10];
const forms = ["gable", "hip", "gambrel", "mansard", "shed"];
function home(form = "gable", ring = rectangle()) {
  const b = ["test", 30, "BLDG", [[ring]], 90001, [[0, 100]], null,
    ["wood", "OLD STYLE", 2.5, 1900], [form, "asphalt", null, "single"]];
  b.box = [0, 0, 40, 24];
  b.housing = true;
  return b;
}

test("housing share sums eligible parcels without treating a use label as a dwelling", () => {
  const parcels = ["Residential", "Residential with Ground Floor Commercial", "Residential with Commercial",
    "Commercial with Residential", "Education Residential", "Boarding House/Assisted Living",
    "Commercial", "Public Open Space", "Education", null].map(use => ({ 7: use }));
  const b = home();
  b[5] = [[0, 15], [6, 16], [4, 9], [7, 14], [5, 2], [1, 8], [2, 10], [3, 6], [8, 10], [9, 5], [12, 5]];
  assert.equal(housingShare(b, parcels), 50);
  b[5][0][1] += 0.1;
  b[5][1][1] -= 0.1;
  close(housingShare(b, parcels), 50.1);
  b[2] = "OUTBLDG";
  assert.equal(housingShare(b, parcels), 0);
  b[5] = [];
  b[2] = "BLDG";
  assert.equal(housingShare(b, parcels), 0);
});

test("a measured peak wins, estimates require supported parcel and level counts", () => {
  const b = home();
  b[5] = [[0, 84.99]];
  assert.equal(residentialHeight(b), 30);
  b[1] = 0;
  assert.equal(residentialHeight(b), undefined);
  b[5][0][1] = 85;
  b[8][2] = 3;
  assert.equal(residentialHeight(b), 28.25);
  b[7] = null;
  assert.equal(residentialHeight(b), 33.5);
  for (const count of [null, 0, 0.5, 30.01, 85]) {
    b[8][2] = count;
    assert.equal(residentialHeight(b), undefined);
  }
  for (const count of [1, 30]) {
    b[8][2] = count;
    assert.equal(residentialHeight(b), 2 + count * 10.5);
  }
  b[5] = [];
  assert.equal(residentialHeight(b), undefined);
});

test("pitched fallback rejects uncertain, missing and unsuitable shells", () => {
  const b = home();
  b[5][0][1] = 85;
  assert.ok(pitchedHouse(b, 13));
  assert.equal(pitchedHouse(b, 12.99), null);
  for (const other of [
    home("flat"), home(null), home("dome"), home("hip", rectangle(40, 9)),
    home("hip", rectangle(110, 95)), home("hip", rectangle(261, 30)),
    home("gable", [0, 0, 400, 0, 400, 20, 20, 20, 20, 240, 0, 240]),
    { ...b, 8: null }, { ...b, 6: ["2010-04-14"] }, { ...b, 5: [[0, 84.99]] },
    { ...b, 3: [[rectangle(), rectangle(5, 5)]] }, { ...b, 3: [[rectangle()], [rectangle()]] },
  ]) assert.equal(pitchedHouse(other, 30), null);
});

// Independent horizontal projection in feet. Keep all roof intersections
// at a sample so a fold or a wall head can be checked from both sides.
const cross = (p, q, r) => (q[0]-p[0])*(r[1]-p[1]) - (q[1]-p[1])*(r[0]-p[0]);
function inspect(shape, ring, peak) {
  const { vertices: v, index } = shape, roof = [], heads = [];
  assert.ok(v.length > 0 && v.length % 3 === 0 && v.every(Number.isFinite));
  assert.ok(index.length % 3 === 0 && index.every(i => Number.isInteger(i) && i >= 0 && i < v.length / 3));
  close(dimensions(shape).h, peak);
  close(dimensions(shape).base, 0);
  let area = 0, footprint = 0, high = 0;
  for (let i = 0; i < ring.length; i += 2) {
    const j = (i + 2) % ring.length;
    footprint += (ring[i]*ring[j+1] - ring[i+1]*ring[j]) / 200;
  }
  for (let i = 0; i < index.length; i += 3) {
    const tri = index.slice(i, i+3).map(k => v.slice(3*k, 3*k+3));
    const d = cross(...tri);
    if (Math.abs(d) < 1e-8) {
      const top = tri.filter(p => p[2] > 0);
      if (top.length === 2) heads.push(top);
      continue;
    }
    assert.ok(tri.every(p => p[2] > 0 && p[2] <= peak + 1e-6));
    area += Math.abs(d) / 2;
    high = Math.max(high, ...tri.map(p => p[2]));
    roof.push(tri);
  }
  close(area, Math.abs(footprint), 1e-4);
  close(high, peak);
  function at(x, y) {
    const h = [], p = [x, y];
    for (const [a,b,c] of roof) {
      const d = cross(a,b,c), u = cross(a,p,c)/d, v = cross(a,b,p)/d;
      if (u >= -1e-7 && v >= -1e-7 && u+v <= 1+1e-7)
        h.push(a[2]*(1-u-v) + b[2]*u + c[2]*v);
    }
    if (h.length) close(Math.max(...h), Math.min(...h), 1e-5);
    return h[0];
  }
  return { at, heads };
}

test("five fallback forms preserve plan area and peak, including rotated wall returns", () => {
  const plan = [[0,0],[40,0],[40,24],[0,24]];
  const rotate = ([x,y]) => [1275 + 0.8*x - 0.6*y, -7231 + 0.6*x + 0.8*y];
  for (const form of forms) for (const project of [p => p, rotate]) {
    const ring = plan.map(project).flat().map(n => Math.round(n*10));
    const b = home(form, ring), original = structuredClone(b);
    const { at, heads } = inspect(pitchedHouse(b, 30), ring, 30);
    const z = (x,y) => at(...project([x,y]));
    assert.deepEqual(b, original);
    assert.ok(heads.length >= 4);
    for (const [a,c] of heads) for (const t of [0, 0.25, 0.5, 0.75, 1]) {
      const [x,y,h] = a.map((n,i) => n + t*(c[i]-n));
      close(at(x,y), h, 1e-5);
    }
    if (form === "shed") {
      close(Math.max(z(20,0), z(20,24)), 30);
      close(z(20,12), (z(20,0)+z(20,24))/2);
      assert.ok(Math.abs(z(20,0)-z(20,24)) > 1);
    } else {
      close(z(20,12), 30);
      close(z(20,0), z(20,24));
      assert.ok(z(20,0) < 30);
      if (form === "hip" || form === "mansard") assert.ok(z(0,12) < 30);
      else close(z(0,12), 30);
      if (form === "mansard") close(z(20,7), 30);
      if (form === "gambrel") assert.ok(z(20,6) > (30+z(20,0))/2);
      if (form === "gable") close(z(20,6), (30+z(20,0))/2);
    }
  }
});

test("a notch cutting the ridge stays open through both winding orders", () => {
  const plan = [[0,0],[40,0],[40,24],[24,24],[24,9],[16,9],[16,24],[0,24]];
  for (const order of [plan, plan.slice().reverse()]) for (const form of forms) {
    const ring = order.flat().map(v => v*10);
    const { at } = inspect(pitchedHouse(home(form, ring), 30), ring, 30);
    for (const y of [10,12,16,23]) {
      assert.equal(at(20,y), undefined);
      assert.ok(at(14,y) > 0 && at(26,y) > 0);
    }
    assert.ok(at(20,8) > 0);
  }
});

test("gable sash or louver fits the existing upper triangles and retains picking", () => {
  const b = home(), shape = pitchedHouse(b, 30);
  const { faces } = wallPlanes(shape, dimensions(shape), 2.5, null, null, () => {});
  const openings = atticOpenings(b, faces, 30);
  assert.equal(openings.length, 2);
  for (const o of openings) {
    close(o.y, 12);
    assert.ok(o.sash && o.low > 22 && o.high < 30 && o.w > 0);
    assert.ok((o.x === 0 && o.u === -1) || (o.x === 40 && o.u === 1));
  }
  b[7][2] = 2;
  const vents = atticOpenings(b, faces, 30);
  assert.equal(vents.length, 2);
  assert.ok(vents.every(v => !v.sash));
  b[8][2] = 3;
  assert.deepEqual(atticOpenings(b, faces, 30), openings);
  const group = new T.Group(), batch = gableBatch(group);
  const style = { trim: "#eeeedd", accent: "#393939" };
  batch.add(b, openings, style, true);
  batch.add({ 4: 90002 }, vents, style, false);
  batch.flush();
  const [mesh] = group.children;
  assert.ok(mesh.isInstancedMesh && mesh.instanceMatrix.array.every(Number.isFinite));
  assert.equal(mesh.count, mesh.userData.instances.length);
  assert.deepEqual(new Set(mesh.userData.instances), new Set([90001,90002]));
  for (const height of [13,81]) assert.deepEqual(atticOpenings(b, faces, height), []);
  b[8][0] = "flat";
  assert.deepEqual(atticOpenings(b, faces, 30), []);
});

test("a raised wall needs a pitched apron at its sill, facing the right direction", () => {
  const b = home();
  const reg = { min:16, max:24, lo:20, hi:28, nx:0, ny:1 };
  const faces = [[[16,0,20],[24,0,20],[24,0,28]], [[16,0,20],[24,0,28],[16,0,28]]]
    .map(pts => [pts, pts.map(p=>p[0]), reg]);
  const slope = (gy, gx=0, z=20, x=20) => [[x-6,1],[x+6,1],[x,-6]]
    .map(([a,y]) => [a,y,z+gy*y+gx*(a-x)]);
  const match = slope(0.5);
  const [o] = atticOpenings(b, faces, 32, [match]);
  assert.ok(o.sash && o.v === -1 && o.x === 20 && o.low > 20 && o.high < 28);
  assert.deepEqual(atticOpenings(b, faces, 32, [match.slice().reverse()]), [o]);
  for (const slopes of [[], [slope(0)], [slope(0.1)], [slope(-0.5)], [slope(0.5,0.6)],
    [slope(0.5,0,15)], [slope(0.5,0,20,40)], [[match[0], match[0], match[1]]]])
    assert.deepEqual(atticOpenings(b, faces, 32, slopes), []);
  assert.deepEqual(atticOpenings(b, faces.slice(1), 32, [match]), []);
  b[8][0] = "flat";
  assert.deepEqual(atticOpenings(b, faces, 32, [match]), []);
});

test("waterfront ownership respects authored structures, IDs and flat shell heights", () => {
  const b = home();
  const record = (finish, ...heights) => [0,0,finish,0,0,heights.flatMap(z => [0,0,z*10]),[],b[0]];
  for (const key of ["boards","brick","stone","plain"]) {
    assert.ok(useHouseShell(b,record(key,0,30.2),false));
    assert.ok(useHouseShell(b,record(key,0,18,36),true));
    for (const z of [[30],[0,29],[0,25,30]]) assert.equal(useHouseShell(b,record(key,...z),false), false);
  }
  for (const key of ["tower","garage","college","terrace"])
    assert.equal(useHouseShell(b,record(key,0,30),true), false);
  const r = record("brick",0,30);
  assert.equal(useHouseShell(b,null,true),false);
  assert.equal(useHouseShell({...b,0:"different"},r,true),false);
  assert.equal(useHouseShell({...b,housing:false},r,true),false);
  assert.equal(useHouseShell({...b,1:7},record("brick",0,7),false),false);
});

test("waterfront and pilot detailing leaves the two source shells in place", () => {
  const b = home("flat"), pilot = home("gable");
  pilot[0] = "pilot";
  pilot[4] = 90002;
  const shell = fallback(b);
  const record = [0,0,"brick",0,0,shell.vertices.map(n => n*10),shell.index,b[0]];
  const original = structuredClone(record);
  const byRow = new Map([[b[4], b]]), byId = new Map([[pilot[0],pilot]]);
  const draw = (group, r, x) => studyRoofs(group, byId, byRow, [b[4]], new Map([[b[4],r]]), x, 0);
  for (const [r,x] of [[record,300], [{...record,7:"stale"},0], [{...record,2:"garage"},0]]) {
    const group = new T.Group();
    assert.equal(draw(group, r, x).size, 0);
    assert.equal(group.children.length, 0);
  }
  const geometry = new T.PlaneGeometry(40,24).rotateX(-Math.PI/2).translate(20,30,-12);
  const { position } = geometry.attributes;
  const color = new T.BufferAttribute(new Float32Array(position.count*3).fill(0.5),3);
  geometry.setAttribute("color",color);
  const roof = new T.Mesh(geometry);
  roof.name = "Pilot roof";
  roof.userData = { bldgID: pilot[0], pilotRoof: true };
  const distant = new T.Group(), farRoof = roof.clone();
  farRoof.geometry = geometry.clone();
  distant.add(farRoof);
  draw(distant, record, 300);
  assert.equal(distant.children.length, 1);
  const before = position.array.slice(), index = geometry.index.array.slice();
  const group = new T.Group();
  group.add(roof);
  assert.deepEqual(draw(group, record, 0), new Set([b[4],pilot[4]]));
  assert.deepEqual(record, original);
  assert.deepEqual(position.array,before);
  assert.deepEqual(geometry.index.array,index);
  assert.ok(color.array.every(Number.isFinite) && color.array.some(c => c !== 0.5));
  assert.deepEqual(farRoof.geometry.attributes.color.array, color.array);
  const trim = group.getObjectByName("Residential roof trim");
  assert.ok(trim.count > 0 && trim.userData.instances.every(row => row === b[4]));
  assert.equal(group.children.length, 2);
});

test("apartment trim only spans walls with continuous support", () => {
  const b = home("flat"), shell = fallback(b, 72);
  const { faces } = wallPlanes(shell, dimensions(shell), 7, null, null, () => {});
  const wall = faces.filter(f => f[2] === faces[0][2]);
  function draw(tris, modern) {
    const group = new T.Group(), batch = gableBatch(group);
    const count = batch.frame(b, tris, modern, { kind: "brick" });
    batch.flush();
    assert.equal(group.children[0]?.count ?? 0, count);
    if (count) {
      const mesh = group.children[0];
      assert.ok(mesh.userData.instances.every(row => row === b[4]));
      assert.ok(mesh.instanceMatrix.array.every(Number.isFinite));
      mesh.computeBoundingBox();
      assert.ok(mesh.boundingBox.min.y > 0 && mesh.boundingBox.max.y <= 72);
    }
    return count;
  }
  const regular = draw(wall, false);
  assert.ok(regular > 0 && draw(wall, true) > regular);
  assert.equal(draw(wall.slice(0,1), true), 0);
  const broken = structuredClone(wall);
  broken[1][0][1][1] += 0.5;
  assert.equal(draw(broken, true), 0);
});

function materials(t) {
  const pixels = () => ({ data: [] });
  const gradient = () => ({ addColorStop() {} });
  const context = new Proxy({
    createLinearGradient: gradient, createRadialGradient: gradient,
    createImageData: pixels, getImageData: pixels,
  }, { get: (obj, name) => obj[name] ?? (() => {}) });
  setCanvasFactory((width, height) => ({ width, height, getContext: () => context }));
  t.after(() => setCanvasFactory(null));
  return Object.fromEntries(["boards","brick","solid","shingle","glass"]
    .map(k => [k, { mat: new T.MeshLambertMaterial() }]));
}

test("geometry view retains the original flat extrusion after an illustrated pass", t => {
  const mats = materials(t);
  const b = home(), original = structuredClone([...b]);
  const draw = plain => {
    const group = new T.Group();
    houses(group, [b], new Set(), mats, plain, {}, 0, 0);
    return group;
  };
  const plain = draw(true);
  const art = draw(false);
  assert.ok(art.getObjectByName("Residential roof trim"));
  const detail = art.userData.housingDetails.get(b[4]);
  assert.equal(detail.pitch, "gable");
  assert.equal(detail.attic, 2);
  const roof = art.children.find(m => m.material === mats.shingle.mat);
  roof.geometry.computeBoundingBox();
  assert.ok(roof.geometry.boundingBox.min.y < 30);
  close(roof.geometry.boundingBox.max.y, 30);
  const after = draw(true);
  for (const g of [plain, after]) {
    assert.equal(g.children.length, 1);
    assert.equal(g.userData.housingDetails.size, 0);
    assert.equal(g.children[0].userData.rows.length, fallback(b).index.length / 3);
    const pos = g.children[0].geometry.attributes.position;
    assert.deepEqual(new Set(Array.from({ length: pos.count }, (_,i) => pos.getY(i))), new Set([0,30]));
  }
  for (const [name, attr] of Object.entries(plain.children[0].geometry.attributes))
    assert.deepEqual(attr.array, after.children[0].geometry.attributes[name].array, name);
  assert.deepEqual([...b], original);
  assert.equal(shellInputs([b], 1000, 1000).houses.length, 0);
  b[1] = 0;
  b[8][0] = null;
  assert.equal(shellInputs([b], 1000, 1000).houses.length, 0);
  assert.equal(draw(false).userData.heightAdjustments.get(b[4]).peak, 28.25);
  const unknown = draw(true);
  unknown.children[0].geometry.computeBoundingBox();
  close(unknown.children[0].geometry.boundingBox.max.y, dimensions(fallback(b)).h);
  assert.equal(unknown.userData.heightAdjustments.get(b[4]).housing, undefined);
});

test("the district model at 30 Hampshire takes priority over the commercial height fallback", async t => {
  t.mock.method(globalThis, "fetch", async file => new Response(readFileSync(
    new URL("../" + file.split("?")[0], import.meta.url))));
  const { B, streets } = await readCity();
  const b = B.find(b => b[4] === 17891);
  const design = districtStudy(b);
  assert.equal(design.height, 60);
  assert.equal(b.business.peak, 60);
  const mats = materials(t);
  const draw = district => {
    const group = new T.Group();
    houses(group, [b], new Set(), mats, false, streets, b.box[0], b.box[1], null, null, null, district);
    return group.userData;
  };
  const drawDistrict = t.mock.fn(() => true);
  const layer = { sites: new Map([[b[4], design]]), draw: drawDistrict };
  const fallback = draw(null);
  assert.equal(fallback.heightAdjustments.get(b[4]).commercial, true);
  const authored = draw(layer);
  assert.equal(drawDistrict.mock.callCount(), 1);
  assert.equal(authored.heightAdjustments.size, 0);
  assert.equal(authored.commercialDetails.size, 0);
  assert.equal(authored.housingDetails.size, 0);
});

test("snapshot housing selection preserves the stricter entrance rule and all fallback areas", async t => {
  t.mock.method(globalThis, "fetch", async file => new Response(readFileSync(
    new URL("../" + file.split("?")[0], import.meta.url))));
  const { B, P } = await readCity();
  const seen = new Set();
  let pitched = 0, extra = 0;
  for (const b of B) {
    const p = P[b[5][0]?.[0]];
    assert.equal(b.residential, p?.[7] === "Residential" && p.main === b && b[5][0][1] >= 85);
    assert.equal(b.housing, housingShare(b, P) > 50 && !b.sharedSite && !b[9]);
    if (!b.housing) continue;
    if (!b.residential) extra++;
    const peak = residentialHeight(b);
    const shape = pitchedHouse(b, peak);
    if (!shape) continue;
    assert.ok(!b[6] && b[5][0][1] >= 85 && b[3].length === 1 && b[3][0].length === 1);
    inspect(shape, b[3][0][0], peak);
    seen.add(b[8][0]);
    pitched++;
  }
  assert.deepEqual(seen, new Set(forms));
  assert.ok(pitched > 100 && extra > 1000);
});
