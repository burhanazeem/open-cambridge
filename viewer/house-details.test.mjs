import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import test from "node:test";
import { isDeepStrictEqual } from "node:util";
import { gunzipSync } from "node:zlib";
import { Box3, Group, MeshBasicMaterial, Ray, Triangle, Vector3 } from "three";
import index from "../walk/house-details/index.json" with { type: "json" };
import houses from "../walk/house-models/index.json" with { type: "json" };
import { courtPaving, courtTree, detailFor, detailsNear, drawDetail, drawDetailSteps, fitCogswellBed, houseCourt, houseSeats, houseStreetView, isMeasured, measuredApproach, modeledFence, readDetail } from "./house-details.mjs";
import { createNavigator } from "./navigation.mjs";
import { courtFoot, createWalls, rejoin } from "./roam.mjs";
import { followCamera, RANGE } from "./walker.mjs";
import { insidePolygon } from "./footprint.mjs";
import { localCity } from "./homes/select.mjs";
import { crosses, paths } from "./homes/paths.mjs";
import { photoGates } from "./photo-gates.mjs";
import { houseBatch } from "./homes/batch.mjs";
import { HOME, NO_ROOM } from "./rooms.js";
import { pathHeight } from "./homes/grade.mjs";
import { addExtraTrees, treeIndex, yardTrees } from "./tree-records.mjs";
import { toItem, treeBuffers, treeShapes } from "./tree-mesh.mjs";
import { generateTrees } from "./green.js";
import { clip } from "./homes/neighbors.mjs";
import extra from "../tree-models/extra-trees.json" with { type: "json" };
import { buildingSite, createTerrain, drapeGeometry } from "./terrain.js";
import { wallTone } from "./building-geometry.mjs";
import { houseAddress, modelNote } from "./house-models.mjs";

const root = new URL("../", import.meta.url);
const bellis = [18098, 18097, 18096, 18095];
const cogswell = [18066, 18067, 18068];
const bytes = (row) => {
  const f = readFileSync(new URL("walk/house-details/" + row + ".bin", root));
  return f.buffer.slice(f.byteOffset, f.byteOffset + f.length);
};
const rows = Object.entries(index.rows);

// A small house for the loader: one wall, one step and one pane, packed as walk_details.py does.
const [row, [id]] = Object.entries(houses.rows).find(([r]) => !index.rows[r]);
const sample = (() => {
  const s = index.scale ?? 200;
  const shape = new Int16Array([[0, 0, 0], [0, 20, 0], [0, 20, 9], [0, 0, 9], [-3, 4, .5], [-3, 8, .5], [0, 8, .5]].flat().map((v) => v * s));
  const corners = new Uint32Array([0, 1, 2, 0, 2, 3, 4, 5, 6]), glass = new Float32Array([-.1, 10, 3, -1, 0, 3, 5]);
  const start = Math.ceil(shape.byteLength / 4) * 4, data = new Uint8Array(start + corners.byteLength + glass.byteLength);
  data.set(new Uint8Array(shape.buffer));
  data.set(new Uint8Array(corners.buffer), start);
  data.set(new Uint8Array(glass.buffer), start + corners.byteLength);
  const entry = { id, file: row + ".bin?v=sample", bytes: data.length, origin: [90000, 90000], bbox: [89997, 90000, 90000, 90020],
    vertices: 7, panes: 1, footing: "#8b877d", groups: [["paint", "#777777", 1], ["wall", "#aabbcc", 2]] };
  return { data: data.buffer, entry };
})();

test("compact details preserve the same signed positions, winding, groups and glass on repeated reads", () => {
  // Fixed output of test_compact_walk_layout. Both arrays need two bytes of padding.
  const data = new ArrayBuffer(64 + 28), bytes = new Uint8Array(data);
  bytes.set(Buffer.from("00000000a8005800a00060202000000008005c000000000000fd0002000f00f003030000000700f900000000" +
    "000101fe0201010101000000ff00000000000000", "hex"));
  bytes.set(new Uint8Array(sample.data, sample.data.byteLength - 28), 64);
  const entry = { ...sample.entry, layout: "delta16", bytes: data.byteLength };
  const expected = readDetail(sample.data, sample.entry);
  const original = bytes.slice();
  for (let i = 0; i < 2; i++) {
    const detail = readDetail(data, entry);
    assert.deepEqual(detail.shape, expected.shape);
    assert.deepEqual(detail.panes, expected.panes);
    assert.deepEqual(detail.groups.map(g => g.faces), expected.groups.map(g => g.faces));
    assert.ok(detail.groups.every(g => g.indices instanceof Uint16Array));
    assert.deepEqual(bytes, original);
  }
  assert.throws(() => readDetail(data, { ...entry, layout: "other" }), /layout/);
  assert.throws(() => readDetail(data, { ...entry, vertices: 65537 }), /vertices/);
  assert.throws(() => readDetail(data, { ...entry, panes: 0 }), /Bad house detail/);
  assert.throws(() => readDetail(data.slice(0, -1), entry), /Incomplete/);
  for (const offset of [42, 63]) {
    const bad = bytes.slice();
    bad[offset] = 1;
    assert.throws(() => readDetail(bad.buffer, entry), /padding/);
  }
  bytes[44] = entry.vertices;
  assert.throws(() => readDetail(data, entry), /index/);
});

test("Every measured house is complete and sits on its packed shape", () => {
  assert.deepEqual(readdirSync(new URL("walk/house-details/", root)).sort(), [...rows.map(([r]) => r + ".bin"), "index.json"].sort());
  for (const [row, entry] of rows) {
    assert.equal(entry.id, houses.rows[row]?.[0], row);
    const { groups, panes } = readDetail(bytes(row), entry), [a, b, c, d] = entry.bbox;
    for (const { kind, paint, faces } of groups) {
      assert.ok(["wall", "roof", "brick", "paint"].includes(kind) || (kind === "ground" && row === "10380"), row + " " + kind);
      assert.match(paint, /^#[0-9a-f]{6}$/i);
      for (const p of faces.flat()) assert.ok(p.every(Number.isFinite) && p[0] > a - .1 && p[0] < c + .1 && p[1] > b - .1 && p[1] < d + .1, row);
    }
    assert.equal(panes.length, entry.panes, row);
    for (const g of panes) {
      assert.ok(Math.abs(Math.hypot(g.u, g.v) - 1) < 1e-5 && g.width > .2 && g.height > .2, row);
      assert.ok(g.X > a - .1 && g.X < c + .1 && g.Y > b - .1 && g.Y < d + .1, row);
    }
  }
  assert.throws(() => readDetail(sample.data.slice(4), sample.entry), /Incomplete/);
});

test("The Baldwin School's paving receives shadows but casts none", () => {
  const surface = () => ({ batch: { mat: { uuid: "test", color: { r: 1, g: 1, b: 1 } }, extend() {} }, tint: [1, 1, 1] });
  const surfaces = Object.fromEntries(["wall", "roof", "brick", "paint"].map(k => [k, surface()]));
  const detail = readDetail(bytes("10380"), index.rows["10380"]), drawn = [];
  drawDetail(detail, 10380, { surfaces, linear: () => [1, 1, 1], pane() {}, paintMesh: (list, row, casts = true) => drawn.push([list, casts]) });
  const paving = drawn.filter(([, casts]) => !casts);
  assert.equal(paving.length, 1);
  assert.ok(paving[0][0].xyz instanceof Float32Array);
  const faces = detail.groups.filter(g => g.kind === "ground").reduce((n, g) => n + g.faces.length, 0);
  assert.ok(faces > 1000);
  assert.equal(paving[0][0].xyz.length, 9 * faces);
  assert.equal(drawn.length, 2);
});

test("The stair mouths meet Walk's grade at both ends of the bottom tread", () => {
  const terrain = createTerrain(JSON.parse(readFileSync(new URL("data/terrain.json", root))));
  terrain.enabled = true;
  const lane = [4105, 4125, 4144];
  const targets = [368, 820, 2542, 3811, 3924, ...lane, 4150, 4162, 4355, 4413, 4439, 5062, 5153, 6860,
    18042, 18078, ...bellis, 18101, 18107, 18112, 18185, 18199, 18226];
  const heights = new Map([[368, .31], [2542, pathHeight], [3924, .31], [4162, .31], [4355, .31], [4413, .39], [4439, .31], [5062, .31], [5153, .31], [18199, .31], [18101, .31]]);
  const byRow = new Map(targets.map(r => [r, [index.rows[r].id, , "BLDG", , r]]));
  const ordinary = Object.freeze({ base: 30, bottom: 28 });
  const seats = houseSeats(byRow, () => true, terrain, () => ordinary);
  assert.equal(seats.size, targets.length);
  let flights = 0;
  for (const [row, b] of byRow) {
    const { base, bottom } = seats.get(b);
    assert.equal(bottom, Math.min(base, ordinary.bottom));
    const detail = readDetail(bytes(row), index.rows[row]);
    const vertices = detail.groups.flatMap(g => g.faces.flat());
    const { spec, frame } = JSON.parse(readFileSync(new URL("building-models/specs/" + row + ".json", root)));
    const a = frame.x_axis_deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
    for (const flight of spec.parts.filter(p => p.type === "steps")) {
      flights++;
      const reach = flight.run * (flight.count - 1);
      for (const end of flight.span) {
        const step = flight.at + (["front", "right"].includes(flight.wall) ? -reach : reach);
        const [x, y] = ["front", "back"].includes(flight.wall) ? [step, end] : [end, step];
        const X = detail.X + x * c - y * s, Y = detail.Y + x * s + y * c;
        const edge = vertices.filter(([u, v]) => Math.hypot(X - u, Y - v) < .01);
        const top = Math.max(...edge.map(p => p[2]));
        const pavement = row === 368 && flight.name === "stair to drive" ? .33 :
          row === 3811 ? (flight.name === "driveway flight" ? .33 : .31) :
          row === 820 ? .31 :
          lane.includes(row) ? (flight.name.includes("entry") ? pathHeight : .31) :
          row === 4150 ? pathHeight :
          row === 4162 && flight.name === "Prince steps" ? .39 :
          row === 4439 && flight.name !== "rear flight" ? pathHeight :
          row === 6860 ? (flight.wall === "front" ? pathHeight : .31) :
          row === 18078 || bellis.includes(row) ? pathHeight : heights.get(row) ?? 0;
        const rise = base + top - terrain.elevationAt(X, Y) - pavement;
        const expected = (flight.z - top) / (flight.count - 1);
        const tolerance = lane.includes(row) || row === 4150 ? .065 : row === 820 ? .13 : .22;
        assert.ok(rise > .25 && rise < .8 && Math.abs(rise - expected) < tolerance, row + " bottom rise " + rise);
      }
    }
  }
  assert.equal(flights, 52);
});

test("The rear houses at Pearl and Sixth keep their own addresses and stair levels", async () => {
  const { streets, B } = await localCity();
  const byRow = new Map(B.filter(b => [3808, 3811, 3817, 5560, 5571].includes(b[4])).map(b => [b[4], b]));
  assert.equal(byRow.size, 5);
  const terrain = createTerrain(JSON.parse(readFileSync(new URL("data/terrain.json", root))));
  terrain.enabled = true;
  const site = () => ({ base: 20, bottom: 9 });
  assert.equal(houseSeats(byRow, (_, close) => !close, terrain, site), undefined);
  const seats = houseSeats(byRow, () => true, terrain, site);
  assert.equal(seats.size, 2);
  const pearl = byRow.get(3811), sixth = byRow.get(5571);
  assert.ok(seats.has(pearl));
  assert.match(modelNote(pearl, true), /rear house at 252 Pearl Street.*2016 and 2025.*estimates/);
  assert.match(modelNote(sixth, true), /61-A and 61-B Sixth Street.*common lower landing.*estimates/);
  for (const b of [pearl, sixth]) assert.match(modelNote(b), /Walk estimates the openings/);
  for (const row of [3808, 3817, 5560]) {
    const b = byRow.get(row);
    assert.doesNotMatch(modelNote(b, true), /rear house at 252|61-A and 61-B/);
    assert.equal(houseCourt(b, streets), undefined);
  }
  const detail = readDetail(bytes(5571), index.rows[5571]);
  const steps = detail.groups.filter(g => g.paint === "#c18f61").flatMap(g => g.faces.flat());
  // The two independent five-tread flights end on the same lawn,
  // at different levels. Check both outside corners on the packed mesh.
  for (const [x, y, foot] of [[7160.702, -2916.699, .064], [7160.068, -2920.098, .064],
    [7145.008, -2913.639, -.181], [7144.35, -2917.165, -.181]]) {
    assert.ok(insidePolygon(streets.lawns[4728], x * 10, y * 10));
    const rise = (2.768 - foot) / 6;
    const top = Math.max(...steps.filter(([u, v]) => Math.hypot(u - x, v - y) < .065).map(p => p[2]));
    assert.ok(Math.abs(top - foot - rise) < .01);
    const actual = top + seats.get(sixth).base - terrain.elevationAt(x, y) - .31;
    assert.ok(Math.abs(actual - rise) < .11);
  }
});

test("the steep slate at 10-2 Ellery ends at the original flat roof", () => {
  const entry = index.rows[5644], data = bytes(5644);
  const roofs = readDetail(data, entry).groups.filter(g => g.kind === "roof");
  const slope = roofs.find(g => g.slate);
  assert.equal(slope.paint, "#434b5a");
  assert.equal(roofs.find(g => g.paint === "#484c52").slate, undefined);
  const levels = slope.faces.map(face => {
    const [a, b, c] = face.map(p => new Vector3(...p));
    return Math.abs(new Triangle(a, b, c).getNormal(new Vector3()).z);
  });
  assert.equal(levels.filter(z => z > slope.slate[2] && z < slope.slate[3]).length, 12);
  for (const changed of [{ id: "other" }, { file: "5644.bin?v=replaced" }])
    assert.ok(readDetail(data, { ...entry, ...changed }).groups.every(g => !g.slate));
});

test("The Meadow Way gambrel faces its own drive without assigning a pedestrian door", async () => {
  const { B, P, streets } = await localCity();
  const b = B.find(h => h[4] === 1295), parcel = P[b[5][0][0]], main = B.find(h => h[4] === 8576);
  assert.equal(houseAddress(b, parcel), "4 Meadow Way");
  assert.equal(houseAddress(main, parcel), undefined);
  assert.equal(houseAddress(b.with(0, main[0]), parcel), undefined);
  assert.equal(houseAddress(b.with(2, "OUTBLDG"), parcel), undefined);
  assert.equal(houseAddress(b, parcel.with(1, "other")), undefined);
  assert.equal(houseAddress(b, parcel.with(2, "other")), undefined);
  assert.match(modelNote(b, true), /152447.*larger house.*sizes are estimates.*entrance is unclear/);
  assert.match(modelNote(b), /Walk estimates the openings/);
  assert.doesNotMatch(modelNote(main, true), /152447/);
  const { spec, gate, frame } = JSON.parse(readFileSync(new URL("building-models/specs/1295.json", root)));
  assert.deepEqual(gate.why, ["no camera"]);
  assert.equal(spec.parts.some(p => p.type === "door"), false);
  const detail = readDetail(bytes(1295), index.rows[1295]);
  assert.equal(detail.panes.length, 6);
  const body = spec.parts.find(p => p.name === "Carriage house");
  const slopes = body.top.planes.map(p => p[1]);
  assert.ok(slopes[0] > 1 && slopes[1] > 0 && slopes[1] < 1 && slopes[2] < 0 && slopes[2] > -1 && slopes[3] < -1);
  const gable = spec.parts.filter(p => p.type === "window" && p.wall === "back");
  assert.equal(gable.length, 3);
  assert.ok(gable[1].box[2] + 1.5 < Math.min(gable[0].box[2], gable[2].box[2]));
  assert.deepEqual(spec.parts.filter(p => p.name.endsWith(" dormer")).map(p => p.roof), ["oxide", "lead"]);

  const terrain = createTerrain(JSON.parse(readFileSync(new URL("data/terrain.json", root))));
  terrain.enabled = true;
  const rows = new Map([[1295, b], [8576, main]]);
  assert.equal(houseSeats(rows, (_, close) => !close, terrain, () => ({ base: 0 })), undefined);
  const seats = houseSeats(rows, () => true, terrain, () => ({ bottom: 30 }));
  assert.equal(seats.size, 1);
  let study;
  measuredApproach(b, { paving: { add(_b, _faces, _site, pad) { study = pad; } } });
  assert.ok(study.asphalt && study.onCourt(streets));
  assert.equal(study.pavers.length, 2);
  const drive = streets.drives[2975];
  const moved = { ...streets, drives: streets.drives.with(2975, [drive[0].with(2, drive[0][2] + 1)]) };
  assert.ok(!study.onCourt(moved));
  assert.equal(houseStreetView(b, moved), undefined);
  assert.equal(houseStreetView(main, streets), undefined);
  assert.equal(houseCourt(b, streets), undefined);
  const a = frame.x_axis_deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
  for (const [i, name] of ["east door foot", "west door foot"].entries()) {
    const foot = spec.parts.find(p => p.name === name);
    const pad = [study.pavers[i].flat()];
    const [x0, y0] = drive[0].slice(2 * i, 2 * i + 2).map(v => v / 10);
    const [x1, y1] = study.pavers[i][0], [x2, y2] = study.pavers[i].at(i ? 1 : -1);
    assert.ok(Math.abs(Math.hypot(x1 - x0, y1 - y0) - .12) < .001);
    assert.ok(insidePolygon(drive, 5 * (x1 + x2), 5 * (y1 + y2)));
    for (const t of [foot.area[2] + .1, foot.area[3] - .1]) {
      const x = detail.X + foot.area[1]*c - t*s, y = detail.Y + foot.area[1]*s + t*c;
      const mapped = insidePolygon(drive, 10*x, 10*y);
      assert.equal(insidePolygon(pad, x, y), !mapped);
      const rise = seats.get(b).base + foot.z[1] - terrain.elevationAt(x, y) - (mapped ? .33 : pathHeight);
      assert.ok(rise > .025 && rise < .2, String(rise));
    }
  }
});

test("Four Valentine Court pairs and the Maple carriage house have distinct address cards and models", async () => {
  const { B, P, streets } = await localCity();
  const checks = [
    [4105, "15-1 and 15-2 Valentine St", 62, 4, /16 openings/, 2896, "Valentine St"],
    [4125, "15-3 and 15-4 Valentine St", 62, 4, /second pair/],
    [4144, "15-5 and 15-6 Valentine St", 62, 4, /third along the drive/],
    [4150, "16 and 18 Decatur St", 47, 6, /shared deck/, 2897, "Decatur St"],
    [820, "15-R Maple Ave", 6, 0, /drive entrance is unclear/],
  ];
  const nav = createNavigator(streets.paths);
  const terrain = createTerrain(JSON.parse(readFileSync(new URL("data/terrain.json", root))));
  terrain.enabled = true;
  const byRow = new Map(checks.map(([n]) => [n, B.find(b => b[4] === n)]));
  assert.equal(houseSeats(byRow, (_, close) => !close, terrain, () => ({ base: 0 })), undefined);
  for (const [row, address, panes, doors, note, walk, street] of checks) {
    const b = byRow.get(row), parcel = P[b[5][0][0]];
    assert.equal(houseAddress(b, parcel), address);
    assert.equal(houseAddress(b.with(0, "other"), parcel), undefined);
    assert.equal(houseAddress(b, parcel.with(1, "other")), undefined);
    assert.equal(houseAddress(b, parcel.with(2, "other")), undefined);
    assert.match(modelNote(b, true), note);
    assert.match(modelNote(b), /Walk estimates the openings/);
    assert.equal(houses.rows[row][6], Number(row === 4105));
    assert.equal(readDetail(bytes(row), index.rows[row]).panes.length, panes);
    const { spec, gate } = JSON.parse(readFileSync(new URL("building-models/specs/" + row + ".json", root)));
    assert.equal(spec.parts.filter(p => p.type === "door").length, doors);
    if (row === 4105) {
      assert.ok(gate.pass);
      assert.equal(spec.parts.filter(p => p.px?.[0] === "photo-0").length, 16);
    } else assert.deepEqual(gate.why, ["no camera"]);
    if (!walk) continue;
    const [x, y, e, n] = houseStreetView(b, streets);
    const road = nav.nearest(x, y);
    assert.equal(nav.sample(road).name, street);
    assert.ok(road.dist < .1);
    assert.ok(b[3].some(ring => insidePolygon(ring, e*10, n*10)));
    assert.equal(createWalls(B.filter(other => other !== b)).reach(x, y, e - x, n - y), 1);
    assert.equal(houseStreetView(b, { ...streets, walks: streets.walks.with(walk, []) }), undefined);
  }
  for (const n of [808, 15684, 15812, 17764, 17765, 17766]) {
    const other = B.find(b => b[4] === n);
    assert.equal(houseAddress(other, P[other[5][0][0]]), undefined);
    assert.equal(houseCourt(other, streets), undefined);
  }
});

test("The Valentine lane reaches all six stairs and the Decatur paths meet both fence openings", async () => {
  const { B, P, streets } = await localCity();
  const material = { w: 5, h: 5, mat: new MeshBasicMaterial() };
  function approach(b, data) {
    const homes = { paving: paths(data, P, new Group(), material, 1725, 6300, 250), shrubs: [] };
    measuredApproach(b, homes);
    return [homes.paving.finish()?.geometry.attributes, homes.shrubs];
  }
  const [id, kind, , line] = streets.perimeters.fences[5173];
  const gate = photoGates(row => row === 4150);
  const [south, other] = gate(id, kind, line);
  assert.deepEqual(south.slice(0, 2), line.slice(0, 2));
  assert.deepEqual(other.slice(-2), line.slice(-2));
  const gap = Math.hypot(south[2] - other[0], south[3] - other[1]) / 10;
  assert.ok(gap > 3.8 && gap < 4);
  assert.equal(gate(id, kind, line.with(1, 0)), undefined);
  assert.equal(gate(id, "WALL", line), undefined);
  assert.equal(gate(5175, kind, streets.perimeters.fences[5174][3]), undefined);
  assert.equal(photoGates(() => false), undefined);
  const shifted = structuredClone(streets.drives[349]);
  shifted[0][2]++;
  const drives = streets.drives.with(349, shifted);
  for (const row of [4105, 4125, 4144, 4150]) {
    const b = B.find(h => h[4] === row);
    const [{ position, pavingType }, shrubs] = approach(b, streets);
    assert.equal(position.count, pavingType.count);
    assert.deepEqual(new Set(pavingType.array), new Set(row === 4150 ? [2] : row === 4105 ? [-1, 1, 2, 4] : [1, 2]));
    assert.equal(shrubs.length, ({ 4105: 11, 4125: 3, 4144: 2, 4150: 0 })[row]);
    assert.deepEqual(approach(b.with(0, "other"), streets), [undefined, []]);
    if (row === 4150) {
      const fences = streets.perimeters.fences.with(5173, [id, kind, 0, line.with(1, 0)]);
      assert.deepEqual(approach(b, { ...streets, perimeters: { ...streets.perimeters, fences } }), [undefined, []]);
    } else assert.deepEqual(approach(b, { ...streets, drives }), [undefined, []]);
    let pads;
    measuredApproach(b, { shrubs: [], paving: { add(_b, _faces, _site, study) { pads = study.pavers; } } });
    const { spec, frame } = JSON.parse(readFileSync(new URL("building-models/specs/" + row + ".json", root)));
    const a = frame.x_axis_deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
    const X = frame.origin[0] - 761000, Y = frame.origin[1] - 2963000;
    const runs = spec.parts.filter(p => p.type === "steps" && (row === 4150 || p.name.includes("entry")));
    assert.equal(runs.length, 2);
    for (const [i, flight] of runs.entries()) {
      const x = flight.at + (flight.wall === "front" ? -1 : 1) * (flight.count - 1) * flight.run;
      const polygon = [pads[i].flat()];
      for (const y of flight.span)
        assert.ok(insidePolygon(polygon, X + x*c - y*s, Y + x*s + y*c), row + " " + flight.name);
      if (row === 4150) {
        const from = i ? line.slice(0, 2) : south.slice(2);
        const to = i ? streets.perimeters.fences[5174][3].slice(-2) : other.slice(0, 2);
        assert.ok(insidePolygon(polygon, (from[0] + to[0]) / 20, (from[1] + to[1]) / 20));
      }
    }
  }
});

test("45-A Fayerweather keeps its six skylights and leaves the obscured entrance unassigned", async () => {
  const { B, P, streets } = await localCity();
  const b = B.find(b => b[4] === 1653), main = B.find(b => b[4] === 9423), parcel = P[b[5][0][0]];
  assert.equal(main[5][0][0], b[5][0][0]);
  assert.equal(houseAddress(b, parcel), "45-A Fayerweather St");
  assert.equal(houseAddress(main, parcel), undefined);
  assert.equal(houseAddress(b.with(0, main[0]), parcel), undefined);
  assert.equal(houseAddress(b.with(2, "OUTBLDG"), parcel), undefined);
  assert.equal(houseAddress(b, parcel.with(2, "other")), undefined);
  assert.match(modelNote(b, true), /five skylights.*one toward the street.*passage.*glazing is estimated/);
  assert.match(modelNote(b, true), /former garage.*home office/);
  assert.doesNotMatch(modelNote(main, true), /home office/);
  const { spec, gate } = JSON.parse(readFileSync(new URL("building-models/specs/1653.json", root)));
  assert.deepEqual(gate.why, ["no camera"]);
  assert.equal(spec.parts.some(p => p.type === "door"), false);
  const detail = readDetail(bytes(1653), index.rows[1653]);
  assert.equal(detail.panes.length, 3);
  const glass = detail.groups.find(g => g.paint === spec.colors.sky);
  assert.equal(glass.faces.length, 6 * 12);
  // The garden pitch falls west. Its windows form a pair and a bank
  // of three, with a wider space between the two groups.
  const lights = spec.parts.filter(p => p.material === "sky");
  const garden = lights.filter(p => p.area[0] > 0);
  assert.equal(garden.length, 5);
  assert.ok(garden.every(p => p.top.planes[0][0] < 0));
  assert.equal(lights.filter(p => p.area[1] < 0 && p.top.planes[0][0] > 0).length, 1);
  assert.ok(garden[2].area[2] - garden[1].area[3] > 2);
  const [x, y, tx, ty] = houseStreetView(b, streets);
  const nav = createNavigator(streets.paths), road = nav.nearest(x, y);
  assert.equal(nav.sample(road).name, "Lincoln Ln");
  assert.ok(road.dist < .1 && b[3].some(poly => insidePolygon(poly, tx * 10, ty * 10)));
  assert.equal(createWalls(B.filter(other => other !== b)).reach(x, y, tx - x, ty - y), 1);
  const walks = streets.walks.with(798, [streets.walks[798][0].with(1, 0)]);
  assert.equal(houseStreetView(b, { ...streets, walks }), undefined);
  assert.equal(houseStreetView(main, streets), undefined);
});

test("The former garage has vertical fir on three faces and horizontal courses above the street brick", () => {
  const entry = index.rows[1653], data = bytes(1653), detail = readDetail(data, entry);
  for (const changed of [{ id: "other" }, { file: "1653.bin?v=other" }])
    assert.ok(readDetail(data, { ...entry, ...changed }).groups.every(g => !g.fir));
  let wall;
  const surfaces = Object.fromEntries(["wall", "roof", "brick", "paint"].map(kind => [kind, {
    batch: { mat: { uuid: kind }, extend(list) { if (kind === "wall") wall = list } },
    tint: [1, 1, 1],
  }]));
  drawDetail(detail, 1653, { surfaces, linear: () => [1, 1, 1], pane() {} });
  // Check the course direction on tall vertical edges of the actual
  // drawn triangles. Each height change crosses boards on the east only.
  const sides = new Set();
  for (let i = 0; i < wall.xyz.length; i += 9) {
    const [a, b, c] = [0, 3, 6].map(j => new Vector3().fromArray(wall.xyz, i + j));
    const n = new Triangle(a, b, c).getNormal(new Vector3());
    for (const [j, k] of [[0, 1], [1, 2], [2, 0]]) {
      const p = [a, b, c][j], q = [a, b, c][k];
      if (Math.hypot(p.x - q.x, p.z - q.z) > .01 || Math.abs(p.y - q.y) < 5) continue;
      const side = n.x > .9 ? "east" : n.x < -.9 ? "west" : n.z > 0 ? "south" : "north";
      const offset = i / 3 * 2 + 1;
      const span = Math.abs(wall.uv[offset + j * 2] - wall.uv[offset + k * 2]);
      assert.ok(side === "east" ? span > .5 : span < .001, side);
      sides.add(side);
    }
  }
  assert.deepEqual(sides, new Set(["north", "south", "east", "west"]));
});

test("The court houses keep their own doors, current lot, and two ends of every stair", async () => {
  const { B, P, streets } = await localCity();
  const checks = [
    [655, "2 and 3 Farrell Way", /do not assign a number/, 11, ["screen door", "fan door"]],
    [3887, "462 Putnam Ave", /two three-story bays/, 54, ["entrance 1", "entrance 2"]],
    [5644, "10-2 Ellery St", /four dormers.*three above the garden/, 24, ["return entrance", "north return"]],
  ];
  const byRow = new Map(checks.map(([n]) => [n, B.find(b => b[4] === n)]));
  const terrain = createTerrain(JSON.parse(readFileSync(new URL("data/terrain.json", root))));
  terrain.enabled = true;
  const site = () => ({ base: 0, bottom: 0 });
  assert.equal(houseSeats(byRow, (_, close) => !close, terrain, site), undefined);
  const seats = houseSeats(byRow, () => true, terrain, site);
  for (const [n, label, note, panes, doors] of checks) {
    const b = byRow.get(n), parcel = P[b[5][0][0]], detail = readDetail(bytes(n), index.rows[n]);
    assert.equal(houseAddress(b, parcel), label);
    assert.equal(houseAddress(b, parcel.with(1, "new lot")), undefined);
    assert.equal(houseAddress(b, parcel.with(2, "new parcel")), undefined);
    assert.equal(houseAddress(b.with(0, "changed"), parcel), undefined);
    assert.equal(houseAddress(b.with(2, "OUTBLDG"), parcel), undefined);
    assert.match(modelNote(b, true), note);
    assert.match(modelNote(b), /Walk estimates the openings/);
    assert.equal(houses.rows[n][6], 0);
    assert.equal(detail.panes.length, panes);
    const { spec } = JSON.parse(readFileSync(new URL("building-models/specs/" + n + ".json", root)));
    assert.deepEqual(spec.parts.filter(p => p.type === "door").map(p => p.name), doors);
    if (n === 3887) assert.equal(spec.parts.filter(p => /floor [123] return [01]$/.test(p.name)).length, 12);
    if (n === 5644) assert.equal(spec.parts.filter(p => /dormer \d sash$/.test(p.name)).length, 9);
    const vertices = detail.groups.flatMap(g => g.faces.flat());
    // Probe the outside corners in the actual packed mesh. The garden
    // stair at Ellery must also reach the higher lawn across the house.
    const flights = n === 655 ? [
      [2507.926, -2575.712, (3.647 + .02) / 7], [2504.751, -2581.974, (3.647 + .02) / 7],
    ] : n === 3887 ? [
      [509.995, -6909.714, .405], [501.896, -6903.326, .405],
    ] : [
      [241.218, -2862.752, .575], [243.740, -2857.389, .575],
      [273.441, -2840.118, .5785], [274.523, -2837.818, .5785],
    ];
    for (const [x, y, rise] of flights) {
      const top = Math.max(...vertices.filter(([u, v]) => Math.hypot(x - u, y - v) < .01).map(p => p[2]));
      const ground = insidePolygon(streets.parking[431], x*10, y*10) ? .34 :
        insidePolygon(streets.drives[n === 655 ? 1744 : 226], x*10, y*10) ? .33 : .31;
      const actual = top + seats.get(b).base - terrain.elevationAt(x, y) - ground;
      assert.ok(Math.abs(actual - rise) < (n === 5644 ? .02 : .13), n + " bottom rise " + actual);
    }
  }
  for (const n of [143, 3869, 3899, 5668, 5975, 6027, 6081]) {
    const b = B.find(b => b[4] === n);
    assert.equal(houseAddress(b, P[b[5][0][0]]), undefined);
    assert.equal(houseCourt(b, streets), undefined);
  }
});

test("Maple has a new entrance on the drive and a wide garden opening", async () => {
  const { B, streets } = await localCity();
  const house = B.find(b => b[4] === 775);
  const { spec, frame } = JSON.parse(readFileSync(new URL("building-models/specs/775.json", root)));
  const doors = spec.parts.filter(p => p.type === "door");
  assert.deepEqual(doors.map(p => p.wall), ["left"]);
  const sash = spec.parts.filter(p => p.type === "window");
  assert.deepEqual(sash.map(p => p.wall).sort(), ["back", "front", "front", "right"]);
  const slide = sash.find(p => p.wall === "right");
  assert.ok(slide.box[1] - slide.box[0] > 12 && slide.panes === 2);
  assert.match(modelNote(house, true), /accessory apartment.*202041.*predates.*uncertain.*BZA-204121/);
  assert.match(modelNote(house), /Walk estimates the openings/);
  for (const row of [6577, 772, 787]) {
    const neighbor = B.find(b => b[4] === row);
    assert.doesNotMatch(modelNote(neighbor), /202041/);
    assert.equal(houseCourt(neighbor, streets), undefined);
  }
  const terrain = createTerrain(JSON.parse(readFileSync(new URL("data/terrain.json", root))));
  terrain.enabled = true;
  const homes = new Map([[775, house]]), site = () => ({ base: 26.71, bottom: 23.48 });
  assert.equal(houseSeats(homes, (_, closeOnly) => !closeOnly, terrain, site), undefined);
  const seat = houseSeats(homes, () => true, terrain, site).get(house);
  const detail = readDetail(bytes(775), index.rows[775]);
  assert.equal(detail.panes.length, 5);
  let apron;
  measuredApproach(house, { paving: { add(_b, _faces, _site, study) {
    assert.ok(study.asphalt && study.onCourt(streets));
    assert.ok(!study.onCourt({ ...streets, drives: [] }));
    apron = [study.pavers[0].flat()];
  } } });
  for (const [x, y] of [[2029.396,-2207.812], [2037.968,-2212.961], [2021.47,-2209.075]]) {
    assert.ok(insidePolygon(apron, x, y));
  }
  assert.ok(!insidePolygon(apron, 2017.782, -2225.493));
  const a = frame.x_axis_deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
  const [lo, hi, , edge] = spec.parts.find(p => p.name === "threshold edge").area;
  for (const t of [lo, hi]) {
    const x = detail.X + t*c - edge*s, y = detail.Y + t*s + edge*c;
    assert.ok(insidePolygon(streets.drives[1951], 10 * x, 10 * y));
    const wall = detail.groups.flatMap(g => g.faces.flat()).filter(p => Math.hypot(p[0]-x, p[1]-y) < .01);
    const rise = seat.base + Math.max(...wall.map(p => p[2])) - terrain.elevationAt(x, y) - .33;
    assert.ok(rise > .05 && rise < .32, String(rise));
  }
});

test("The Amory courts retain the two street houses and meet three flights in the rear", async () => {
  const { streets, B, P } = await localCity();
  const byRow = new Map(B.filter(b => [782, 825, 6574, 6691].includes(b[4])).map(b => [b[4], b]));
  const terrain = createTerrain(JSON.parse(readFileSync(new URL("data/terrain.json", root))));
  terrain.enabled = true;
  const site = () => ({ base: 20, bottom: 9 });
  assert.equal(houseSeats(byRow, (_, close) => !close, terrain, site), undefined);
  const seats = houseSeats(byRow, () => true, terrain, site);
  assert.equal(seats.size, 2);
  assert.equal(seats.get(byRow.get(782)).skirtLimit, -.78);
  for (const [row, front, label, name] of [
    [782, 6574, "116 Amory St", "118 Amory St"], [825, 6691, "119 Amory St", "123–125 Amory St"],
  ]) {
    const b = byRow.get(row), other = byRow.get(front), parcel = P[b[5][0][0]];
    assert.equal(P[other[5][0][0]], parcel);
    assert.equal(parcel[0], label);
    assert.equal(houseAddress(b, parcel), name);
    assert.equal(houseAddress(other, parcel), undefined);
    assert.equal(houseAddress(b, parcel.with(2, "changed")), undefined);
    assert.equal(houseAddress(b.with(0, "changed"), parcel), undefined);
    assert.equal(houseCourt(other, streets), undefined);
    assert.match(modelNote(b, true), row === 782 ? /118 Amory Street.*two entrances.*estimates/ :
      /123 and 125 Amory Street.*behind 119.*balconies.*estimates/);
    assert.match(modelNote(b), /Walk estimates the openings/);
    let study;
    const shrubs = [];
    measuredApproach(b, { paving: { add: (b, faces, site, drawing) => { study = drawing; } }, shrubs });
    if (row === 825) assert.equal(shrubs.length, 12);
    const detail = readDetail(bytes(row), index.rows[row]);
    const paint = row === 782 ? "#885440" : "#bfc0b6";
    const steps = detail.groups.filter(g => g.paint === paint).flatMap(g => g.faces.flat());
    // The far corner of one tread falls just off the asphalt onto the lawn.
    const feet = row === 782 ? [
      [3219.198, -2206.84, -.427, 7.325], [3222.504, -2208.64, -.427, 7.325],
    ] : [
      [3106.582, -2046.098, .046, 3.116], [3104.611, -2049.834, .046, 3.116],
      [3089.402, -2073.966, .121, 3.202], [3087.294, -2077.963, .121, 3.202],
    ];
    for (const [x, y, foot, landing] of feet) {
      if (row === 782) assert.ok(insidePolygon([study.patio.flat()], x, y));
      const height = row === 782 ? pathHeight : insidePolygon(streets.drives[7442], x * 10, y * 10) ? .33 : .31;
      const rise = (landing - foot) / (row === 782 ? 13 : 6);
      const top = Math.max(...steps.filter(([u, v]) => Math.hypot(u - x, v - y) < .035).map(p => p[2]));
      assert.ok(Math.abs(top - foot - rise) < .01, row + " first tread at " + top);
      const actual = top + seats.get(b).base - terrain.elevationAt(x, y) - height;
      assert.ok(Math.abs(actual - rise) < .06, row + " first rise " + actual);
    }
  }
});

test("The straight and round paver courses at 118 Amory meet without a second slab", async () => {
  const { streets, B, P } = await localCity();
  const house = B.find(b => b[4] === 782);
  const material = { w: 5, h: 5, mat: new MeshBasicMaterial() };
  function draw(b, data) {
    const paving = paths(data, P, new Group(), material, 3219, 2207, 100);
    measuredApproach(b, { paving, shrubs: [] });
    return paving.finish()?.geometry;
  }
  const { index, attributes: { position, pavingType, uv } } = draw(house, streets);
  assert.ok(uv.array.every(Number.isFinite));
  const area = new Map([[1, 0], [-1, 0]]);
  for (let i = 0; i < index.count; i += 3) {
    const a = index.getX(i), b = index.getX(i + 1), c = index.getX(i + 2);
    const kind = pavingType.getX(a);
    assert.ok(area.has(kind));
    const dx = j => position.getX(j) - position.getX(a);
    const dy = j => position.getZ(a) - position.getZ(j);
    const size = (dx(b) * dy(c) - dy(b) * dx(c)) / 2;
    assert.ok(size > 0);
    assert.ok(Math.abs(position.getY(a) - pathHeight) < .0001);
    area.set(kind, area.get(kind) + size);
  }
  const apron = 7.14 * 23.01 + (16.265 + 16.21) / 2 * 3.389;
  assert.ok(Math.abs(area.get(1) - apron) < .02);
  assert.ok(Math.abs(area.get(-1) - 16 * 4.71 ** 2 * Math.sin(Math.PI / 16)) < .02);
  const drives = streets.drives.with(1936, structuredClone(streets.drives[1936]));
  drives[1936][0][0]++;
  assert.equal(draw(house, { ...streets, drives }), undefined);
  assert.equal(draw(house.with(0, "changed"), streets), undefined);
});

test("Perry brick reaches both arms of the turning steps and the front bluestone", async () => {
  const { streets, P, B } = await localCity();
  const house = B.find(b => b[4] === 4355), other = B.find(b => b[4] === 4371);
  assert.match(modelNote(house, true), /12 Perry Street.*neighboring mansard.*court doors.*estimates/);
  assert.match(modelNote(house), /Walk estimates the openings/);
  assert.doesNotMatch(modelNote(other), /long gabled building/);
  const terrain = createTerrain(JSON.parse(readFileSync(new URL("data/terrain.json", root))));
  terrain.enabled = true;
  const rows = new Map([[4355, house]]), site = () => ({ base: 19, bottom: 12 });
  assert.equal(houseSeats(rows, (_, closeOnly) => !closeOnly, terrain, site), undefined);
  const { base } = houseSeats(rows, () => true, terrain, site).get(house);
  const vertices = readDetail(bytes(4355), index.rows[4355]).groups.flatMap(g => g.faces.flat());
  let pad;
  const shrubs = [];
  measuredApproach(house, { shrubs, paving: { add(b, f, s, study) { [pad] = study.pavers; } } });
  const polygon = [pad.flat()];
  for (const [x, y, h] of [[1432.944,-5818.351,1.57], [1428.617,-5814.897,1.57], [1425.57,-5818.714,1.57],
    [1406.307,-5842.639,1.085], [1402.235,-5847.739,1.085], [1401.551,-5850.356,1.085]]) {
    assert.ok(insidePolygon(polygon, x, y));
    assert.ok(vertices.some(([u,v,z]) => Math.hypot(u-x, v-y, z-h) < .012), "step corner " + [x,y,h]);
    const bottom = base + h - terrain.elevationAt(x, y) - pathHeight;
    assert.ok(bottom > .38 && bottom < .66, "rise " + bottom);
  }
  assert.ok(insidePolygon(polygon, 1421.292, -5829.527)); // The recessed garage.
  for (const [x, y] of pad) {
    assert.ok(P[house[5][0][0]][8].some(r => insidePolygon(r, x * 10, y * 10)));
    assert.ok(!other[3].some(r => insidePolygon(r, x * 10, y * 10)));
  }
  assert.equal(shrubs.length, 7);
  for (const [x, z] of shrubs) assert.ok(!insidePolygon(polygon, x, -z));
  const material = { w: 5, h: 5, mat: new MeshBasicMaterial() };
  function draw(b, data) {
    const homes = { paving: paths(data, P, new Group(), material, 1417, 5830, 100), shrubs: [] };
    measuredApproach(b, homes);
    return [homes.paving.finish()?.geometry.attributes.pavingType.array, homes.shrubs.length];
  }
  assert.ok(draw(house, streets)[0].every(t => t === 2));
  const drives = streets.drives.with(7312, structuredClone(streets.drives[7312]));
  drives[7312][0][0]++;
  assert.deepEqual(draw(house, { ...streets, drives }), [undefined, 0]);
  assert.deepEqual(draw(house.with(0, "changed"), streets), [undefined, 0]);
});

test("only the two lobby lights at Franklin and Cambridge lose the private room", () => {
  for (const [row, screen, count] of [[4897, 128, 129], [8012, 72, 221]]) {
    const entry = index.rows[row], detail = readDetail(bytes(row), entry);
    const batch = houseBatch();
    assert.equal(detail.panes.length, count);
    for (const p of detail.panes)
      batch.entry(row, { ...p, base: 0, top: 8.4 }).pane(0, p.width, p.low, p.low + p.height, .01, p.exterior);
    assert.deepEqual(batch.panes[screen][12], [0, 0, 0, NO_ROOM]);
    assert.equal(batch.panes.filter(p => p[12][3] === HOME).length, count - 1);
    for (const change of [{ id: "other" }, { file: row + ".bin?v=old" }]) {
      const old = readDetail(bytes(row), { ...entry, ...change });
      assert.ok(!old.panes.some(p => p.exterior));
      assert.deepEqual(detail.panes, old.panes.with(screen, { ...old.panes[screen], exterior: true }));
    }
  }
});

test("Only the outer porch pane on Winter reflects the sky without a room", () => {
  const entry = index.rows[6860], detail = readDetail(bytes(6860), entry);
  const batch = houseBatch();
  for (const p of detail.panes) {
    batch.entry(6860, { ...p, base: 0, top: 8.4 }).pane(0, p.width, p.low, p.low + p.height, .01, p.exterior);
  }
  assert.equal(batch.panes.length, 16);
  const screens = batch.panes.filter(p => p[12][3] === NO_ROOM);
  assert.equal(screens.length, 1);
  assert.deepEqual(screens[0][12], [0, 0, 0, NO_ROOM]);
  assert.ok(Math.abs(screens[0][6] - 4.477) < .001);
  assert.equal(batch.panes.filter(p => p[12][0] > 0 && p[12][3] === HOME).length, 15);
  for (const changed of [{ file: "6860.bin?v=other" }, { id: "400-23" }])
    assert.ok(!readDetail(bytes(6860), { ...entry, ...changed }).panes.some(p => p.exterior));
});

test("Winter's brick passage runs from the sidewalk to the side porch, clear of the light well", async () => {
  const { streets, P, B } = await localCity();
  const b = B.find(h => h[4] === 6860);
  const { spec, frame } = JSON.parse(readFileSync(new URL("building-models/specs/6860.json", root)));
  const detail = readDetail(bytes(6860), index.rows[6860]);
  const panes = spec.parts.filter(p => p.type === "window");
  assert.equal(panes.filter(p => p.wall === "front").length, 6);
  assert.equal(panes.find(p => p.name === "garden slider").panes, 3);
  assert.deepEqual(spec.parts.filter(p => p.type === "door").map(p => p.wall), ["left"]);
  assert.match(modelNote(b, true), /28 and 30 Winter Street.*side porch.*2026 aerial.*illustrative/);
  assert.match(modelNote(b), /estimates the openings/);
  const material = { w: 5, h: 5, mat: new MeshBasicMaterial() };
  function approach(study, data) {
    const paving = paths(data, P, new Group(), material, detail.X, detail.Y, 90);
    let brick;
    measuredApproach(study, { paving: { add(...args) {
      if (paving.add(...args) !== false) brick = [args[3].pavers[0].flat()];
    } } });
    return [paving.finish()?.geometry.attributes.pavingType.array, brick];
  }
  const [surface, pad] = approach(b, streets);
  assert.deepEqual(new Set(surface), new Set([1, 2]));
  const a = frame.x_axis_deg * Math.PI / 180;
  const paved = (x,y) => insidePolygon(pad, detail.X + x*Math.cos(a) - y*Math.sin(a),
    detail.Y + x*Math.sin(a) + y*Math.cos(a));
  for (const y of [15.3, 16.9, 18.4])
    for (let x = -16.62; x < -4.49; x += .1) assert.ok(paved(x, y));
  assert.ok(paved(10, 19.6) && !paved(10, 17));
  assert.ok(!paved(25.49, 14.56)); // Retaining wall 1139
  const walks = streets.walks.with(5567, structuredClone(streets.walks[5567]));
  walks[5567][10][40]++;
  assert.deepEqual(approach(b, { ...streets, walks }), [undefined, undefined]);
  assert.deepEqual(approach(b.with(0, "400-23"), streets), [undefined, undefined]);
});

test("The Hamilton stones, Howard planting and Cottage brick stay on their own approaches", async () => {
  const { streets, P, B } = await localCity();
  const material = { w: 5, h: 5, mat: new MeshBasicMaterial() };
  for (const [row, drive, x, y, count] of [[3924, 242, 1250, 6775, 11], [368, 855, 383, 4370, 4],
    [4439, 497, 1576, 5636, 5]]) {
    const house = B.find(h => h[4] === row);
    function draw(b, data) {
      const homes = { paving: paths(data, P, new Group(), material, x, y, 100), shrubs: [] };
      measuredApproach(b, homes);
      return [homes.paving.finish()?.geometry.attributes, homes.shrubs.length];
    }
    const [attrs, shrubs] = draw(house, streets);
    assert.equal(shrubs, count);
    if (row === 3924) {
      assert.equal(attrs.position.count, 5 + 4 * 4);
      assert.ok(attrs.pavingType.array.every(t => t === 1));
      const p = attrs.position;
      const axis = i => .624801 * p.getX(i) - .780784 * p.getZ(i);
      let end = Math.max(...Array.from({ length: 5 }, (_, i) => axis(i)));
      for (let i = 5; i < p.count; i += 4) {
        const corners = [i, i+1, i+2, i+3].map(axis);
        const gap = Math.min(...corners) - end;
        assert.ok(gap > .05 && gap < .5, "separate stones with short grass joints " + gap);
        end = Math.max(...corners);
      }
    } else if (row === 4439) {
      assert.ok(attrs.pavingType.array.every(t => t === 2));
      assert.equal(attrs.position.count, 11 + 5);
      let pads;
      measuredApproach(house, { shrubs: [], paving: { add(b, f, s, study) { pads = study.pavers; } } });
      for (const [i, [x, y]] of [[1576.986, -5636.226], [1553.394, -5646.644]].entries()) {
        const polygon = [pads[i].flat()];
        assert.ok(insidePolygon(polygon, x, y));
        assert.ok(!insidePolygon(polygon, 1563.624, -5677.984)); // Leave the rear stair on the lawn.
        for (const [e, n] of pads[i]) {
          assert.ok(P[house[5][0][0]][8].some(r => insidePolygon(r, e * 10, n * 10)));
          assert.ok(!B.find(b => b[4] === 4467)[3].some(r => insidePolygon(r, e * 10, n * 10)));
        }
      }
    } else assert.equal(attrs, undefined);
    const drives = streets.drives.with(drive, structuredClone(streets.drives[drive]));
    drives[drive][0][0]++;
    assert.deepEqual(draw(house, { ...streets, drives }), [undefined, 0]);
    assert.deepEqual(draw(house.with(0, "changed"), streets), [undefined, 0]);
  }
});

test("Both supports for the back canopy at Prince land beside the stairs", () => {
  const { spec: { parts } } = JSON.parse(readFileSync(new URL("building-models/specs/4162.json", root)));
  const { at, span, count, run } = parts.find(p => p.name === "side steps");
  const deck = parts.find(p => p.name === "back landing");
  const cover = parts.find(p => p.name === "porch roof");
  const posts = parts.filter(p => p.name.startsWith("rear post "));
  assert.equal(posts.length, 2);
  for (const { area: [x, X, y, Y], z } of posts) {
    assert.ok(X < span[0] || x > span[1] || y > at || Y < at - run * (count - 1));
    for (const { area: [w, e, s, n] } of [deck, cover])
      assert.ok(w <= x && X <= e && s <= y && Y <= n);
    assert.ok(z[0] <= deck.z[1] && z[1] >= cover.z[0]);
  }
});

test("The hedge at 64 Prince fits between the bay and the low wall, clear of the steps", async () => {
  const { streets, P, B } = await localCity();
  const b = B.find(h => h[4] === 4162);
  const material = { w: 5, h: 5, mat: new MeshBasicMaterial() };
  function hedge(house, data) {
    const homes = { paving: paths(data, P, new Group(), material, 265, 6184, 90), shrubs: [] };
    measuredApproach(house, homes);
    assert.ok(!homes.paving.finish());
    return homes.shrubs;
  }
  const { spec, frame } = JSON.parse(readFileSync(new URL("building-models/specs/4162.json", root)));
  const { X, Y } = readDetail(bytes(4162), index.rows[4162]);
  const a = frame.x_axis_deg * Math.PI / 180;
  const step = spec.parts.find(p => p.name === "Prince steps").span[1];
  const plants = hedge(b, streets);
  assert.equal(plants.length, 7);
  for (const [e, z, width, height] of plants) {
    const x = (e-X)*Math.cos(a) - (z+Y)*Math.sin(a);
    const y = -(e-X)*Math.sin(a) - (z+Y)*Math.cos(a);
    assert.ok(x - width/2 > -22.31 && x + width/2 < -19.8);
    assert.ok(y - width/2 > step && y + width/2 < 9.61 && height < 5.1);
  }
  assert.deepEqual(hedge(["changed", ...b.slice(1)], streets), []);
  for (const key of ["walks", "drives"]) {
    const changed = { ...streets, [key]: [] };
    assert.deepEqual(hedge(b, changed), []);
    assert.equal(houseStreetView(b, changed), undefined);
  }
});

test("The brick below the Franklin canopy joins the drive and keeps the red door clear", async () => {
  const { streets, P, B } = await localCity();
  const b = B.find(h => h[4] === 5062), drive = streets.drives[1059];
  const material = { w: 5, h: 5, mat: new MeshBasicMaterial() };
  function approach(house, data) {
    const homes = { paving: paths(data, P, new Group(), material, 301, 3773, 90), shrubs: [] };
    measuredApproach(house, homes);
    return [homes.paving.finish()?.geometry.attributes, homes.shrubs.length];
  }
  const [{ position, pavingType }, shrubs] = approach(b, streets);
  assert.equal(shrubs, 3);
  assert.ok(position.count >= 7 && pavingType.array.every(t => t === 2));
  const changed = streets.drives.with(1059, structuredClone(drive));
  changed[1059][0][0]++;
  assert.deepEqual(approach(b, { ...streets, drives: changed }), [undefined, 0]);
  assert.deepEqual(approach(b.with(0, "changed"), streets), [undefined, 0]);
  let apron;
  measuredApproach(b, { shrubs: [], paving: { add(_b, _faces, _site, study) { [apron] = study.pavers; } } });
  const pad = [apron.flat()];
  assert.ok(insidePolygon(pad, 301.263, -3773.399));
  assert.ok(!insidePolygon(pad, 305.559, -3764.539));
  for (const [x, y] of [[300.2, -3773.8], [298.9, -3773.2], [294, -3784.3]]) {
    assert.ok(apron.some(([u, v]) => x === u && y === v));
    assert.ok(drive[0].some((u, i) => i % 2 === 0 && u === x * 10 && drive[0][i + 1] === y * 10));
  }
  const { spec } = JSON.parse(readFileSync(new URL("building-models/specs/5062.json", root)));
  const [left, right] = spec.parts.find(p => p.name === "red drive door").box;
  const brackets = spec.parts.filter(p => p.name.startsWith("canopy wall plate"));
  assert.equal(brackets.length, 3);
  for (const p of brackets) assert.ok(p.area[1] < left - .4 || p.area[0] > right + .4);
});

test("33 Jay meets three different surfaces without changing the saved flights", async () => {
  const { streets, P, B } = await localCity();
  const b = B.find(b => b[4] === 4844);
  const { frame, spec } = JSON.parse(readFileSync(new URL("building-models/specs/4844.json", root)));
  const terrain = createTerrain(JSON.parse(readFileSync(new URL("data/terrain.json", root))));
  terrain.enabled = true;
  const site = houseSeats(new Map([[4844, b]]), () => true, terrain, () => ({ bottom: 0 })).get(b);
  assert.ok(site.skirtLimit > -1.147 && site.skirtLimit < -1.0);
  const detail = readDetail(bytes(4844), index.rows[4844]);
  const vertices = detail.groups.flatMap(g => g.faces.flat());
  const a = frame.x_axis_deg * Math.PI / 180;
  function section(x, y) {
    const X = detail.X + x * Math.cos(a) - y * Math.sin(a);
    const Y = detail.Y + x * Math.sin(a) + y * Math.cos(a);
    const z = vertices.filter(([u, v]) => Math.hypot(X - u, Y - v) < .009).map(p => p[2]);
    assert.ok(z.length, [x, y].join());
    return { X, Y, z: [...new Set(z)].sort((x,y) => x-y), top: Math.max(...z), ground: terrain.elevationAt(X, Y) - site.base };
  }
  assert.equal(spec.parts.find(p => p.name === "Jay tread 9").z[1], 1.275);
  assert.equal(spec.parts.find(p => p.name === "lower stair").to, -1.147);
  for (const y of [-10.45, -2.97]) {
    let above = 6.50;
    for (let i = 1; i <= 9; i++) {
      const { X, Y, top, ground } = section(-16.48 - i * .684, y);
      assert.ok(Math.abs(above - top - .76) < .025);
      above = top;
      if (i === 9) {
        assert.ok(insidePolygon(streets.walks[2604], X * 10, Y * 10));
        assert.ok(Math.abs(top - ground - .39 - .76) < .05);
      }
    }
  }
  for (const y of [-10.27, -6.30]) {
    const { top, ground } = section(24.978, y);
    assert.ok(Math.abs(top - ground - pathHeight - .633) < .02);
  }
  // Two opaque garage doors, four separated panels apiece.
  for (const x of [-13.808, -5.398]) {
    const { z, ground } = section(x, 12.167);
    assert.equal(z.length, 8);
    assert.ok(z[1] - ground - pathHeight > 1.2);
  }
  const approach = (b, data) => {
    const material = { w: 5, h: 5, mat: new MeshBasicMaterial() };
    const paving = paths(data, P, new Group(), material, 521, -4525, 130);
    measuredApproach(b, { paving, shrubs: [] });
    return paving.finish()?.geometry.attributes.pavingType.array;
  };
  assert.deepEqual([...approach(b, streets)], [...Array(10).fill(2), ...Array(4).fill(1)]);
  assert.equal(approach(["changed", ...b.slice(1)], streets), undefined);
  assert.equal(approach(b, { ...streets, drives: [] }), undefined);
  assert.equal(houseCourt(b, streets), undefined);
});

test("The Pemberton gables share a survey datum and face different sides of the court", async () => {
  const { streets, P, B } = await localCity();
  const terrain = createTerrain(JSON.parse(readFileSync(new URL("data/terrain.json", root))));
  terrain.enabled = true;
  const material = { w: 5, h: 5, mat: new MeshBasicMaterial() };
  function approach(b, data = streets) {
    const homes = { paving: paths(data, P, new Group(), material, -5490, 4655, 130), shrubs: [] };
    measuredApproach(b, homes);
    return [homes.paving.finish()?.geometry.attributes, homes.shrubs.length];
  }
  const expected = new Map([
    // Glazed groups on each side, brick vertices, shrubs.
    [18078, [[5, 3, 1, 7], 8, 0]],
    [18079, [[0, 5, 4, 0], 7, 3]],
    [18081, [[0, 6, 5, 3], 12, 2]],
    [18080, [[3, 0, 0, 3], 13, 2]],
  ]);
  const byRow = new Map([...expected.keys()].map(row => [row, B.find(b => b[4] === row)]));
  const seats = houseSeats(byRow, () => true, terrain, () => ({ bottom: 0 }));
  const parking = streets.parking.slice();
  parking[920] = structuredClone(parking[920]);
  parking[920][0][30]++;
  const offsets = [];
  const east = new Map();
  for (const [row, b] of byRow) {
    const { frame } = JSON.parse(readFileSync(new URL("building-models/specs/" + row + ".json", root)));
    const detail = readDetail(bytes(row), index.rows[row]);
    offsets.push(seats.get(b).base - frame.z0_navd88_ft);
    assert.equal(houses.rows[row][1], "shingle");
    const angle = frame.x_axis_deg * Math.PI / 180;
    // Outward normal in the drawing frame, starting at the south wall.
    const counts = [0, 0, 0, 0];
    for (const { u, v } of detail.panes) {
      const a = (Math.atan2(v, u) - angle) * 2 / Math.PI;
      assert.ok(Math.abs(a - Math.round(a)) < .0001);
      counts[(Math.round(a) + 4) % 4]++;
    }
    const [glass, points, plants] = expected.get(row);
    assert.deepEqual(counts, glass);
    const [{ position, pavingType }, shrubs] = approach(b);
    assert.equal(position.count, points);
    assert.deepEqual(Array.from(pavingType.array), Array(position.count).fill(2));
    assert.equal(shrubs, plants);
    assert.deepEqual(approach(b, { ...streets, parking }), [undefined, 0]);
    assert.deepEqual(approach(["changed", ...b.slice(1)]), [undefined, 0]);
    if (row < 18080) continue;
    measuredApproach(b, { paving: { add(home, faces, site, { pavers }) { east.set(row, pavers); } }, shrubs: [] });
    const changed = streets.parking.slice();
    changed[920] = structuredClone(changed[920]);
    changed[920][0][12]++;
    assert.deepEqual(approach(b, { ...streets, parking: changed }), [undefined, 0]);
    assert.equal(houseCourt(b, { ...streets, parking: changed }), undefined);
    // Check the actual bottom course at both ends of each stone.
    // Unit 6 has steps on the court and garden. At 7 only the side
    // landing is visible. The garden sits lower on Walk's ground.
    const corners = row === 18081 ? [[4.685,-10.274], [8.496,-10.274], [6.882,11.066], [12.632,11.066]] :
      [[12.978,5.088], [12.978,11.718]];
    const vertices = detail.groups.flatMap(g => g.faces.flat());
    for (const [x, y] of corners) {
      const X = detail.X + x * Math.cos(angle) - y * Math.sin(angle);
      const Y = detail.Y + x * Math.sin(angle) + y * Math.cos(angle);
      const edge = vertices.filter(([u, v]) => Math.hypot(X - u, Y - v) < .01);
      const top = Math.max(...edge.map(p => p[2]));
      const rise = seats.get(b).base + top - terrain.elevationAt(X, Y) - pathHeight;
      assert.ok(rise > .3 && rise < .71, row + " bottom rise " + rise);
    }
  }
  assert.ok(Math.abs(offsets[1] - offsets[0]) < .0001);
  assert.ok(Math.abs(offsets[3] - offsets[2]) < .0001);
  // The court bends at parking vertex 8. Join the two aprons there
  // and at the party wall so no strip of lawn shows under the eaves.
  const six = east.get(18081)[1], seven = east.get(18080)[0];
  assert.deepEqual(six[1], streets.parking[920][0].slice(16, 18).map(v => v / 10));
  assert.deepEqual(six.slice(1, 3), [seven[0], seven.at(-1)]);
});

test("The four Bellis Court entrances step back together and have no glass in a party wall", async () => {
  const { streets, P, B } = await localCity();
  const terrain = createTerrain(JSON.parse(readFileSync(new URL("data/terrain.json", root))));
  terrain.enabled = true;
  const drives = streets.drives.slice();
  drives[5358] = structuredClone(drives[5358]);
  drives[5358][0][13]++;
  const changed = { ...streets, drives };
  const homes = new Map(bellis.map(row => [row, B.find(b => b[4] === row)]));
  const seats = houseSeats(homes, () => true, terrain, () => ({ bottom: 0 }));
  const offsets = [];
  let front = -Infinity;
  for (const [row, b] of homes) {
    const { frame, spec } = JSON.parse(readFileSync(new URL("building-models/specs/" + row + ".json", root)));
    const indexRow = index.rows[row], detail = readDetail(bytes(row), indexRow);
    offsets.push(seats.get(b).base - frame.z0_navd88_ft);
    const north = detail.panes.filter(p => p.v > .99);
    assert.equal(north.length, row === 18095 ? 3 : row === 18098 ? 4 : 5);
    assert.equal(detail.panes.filter(p => p.u > .99).length, row === 18098 ? 5 : 0);
    assert.equal(detail.panes.filter(p => p.v < -.99).length, row === 18096 ? 4 : row === 18097 ? 2 : 0);
    assert.ok(detail.panes.every(p => Math.abs(p.v) > .99 || (row === 18098 && p.u > .99)));
    const entry = north.find(p => p.height > 5.5);
    assert.ok(entry.Y > front + 1, row);
    front = entry.Y;
    // The full width of the bottom step, and the eye of the direct
    // view, must be on this dwelling's part of the brick court.
    let pads;
    const material = { w: 5, h: 5, mat: new MeshBasicMaterial() };
    const paving = paths(streets, P, new Group(), material, -5690, 4180, 130);
    measuredApproach(b, { paving: { add(...args) {
      pads = args[3].pavers.map(pad => pad.flat());
      return paving.add(...args);
    } }, shrubs: [] });
    assert.ok(Array.from(paving.finish().geometry.attributes.pavingType.array).every(k => k === 2));
    const within = (x, y) => pads.some(ring => insidePolygon([ring], x, y));
    for (const [x, y] of [[-5686.4,4187.4], [-5724.6,4192.9], [-5706.5,4190.1]])
      assert.ok(!within(x, y), row + " planting");
    const [eyeX, eyeY] = houseCourt(b, streets);
    assert.ok(within(eyeX, eyeY), row + " court view");
    const { at, span, run } = spec.parts.find(p => p.type === "steps");
    const a = frame.x_axis_deg * Math.PI / 180;
    for (const x of span) assert.ok(within(detail.X + x*Math.cos(a) - (at-run)*Math.sin(a),
      detail.Y + x*Math.sin(a) + (at-run)*Math.cos(a)), row + " bottom step");
    assert.equal(houseCourt(b, changed), undefined);
    const stale = paths(changed, P, new Group(), material, -5690, 4180, 130);
    measuredApproach(b, { paving: stale, shrubs: [] });
    assert.equal(stale.finish(), undefined);
  }
  assert.ok(Math.max(...offsets) - Math.min(...offsets) < .0001);
});

test("The rear house at 13 Jay meets the paved court and keeps the drive-facing windows", async () => {
  const { streets, P, B } = await localCity();
  const b = B.find(b => b[4] === 4675);
  const terrain = createTerrain(JSON.parse(readFileSync(new URL("data/terrain.json", root))));
  terrain.enabled = true;
  const seat = houseSeats(new Map([[4675, b]]), () => true, terrain, () => ({ bottom: 0 })).get(b);
  const detail = readDetail(bytes(4675), index.rows[4675]);
  const { frame, spec, gate } = JSON.parse(readFileSync(new URL("building-models/specs/4675.json", root)));
  const a = frame.x_axis_deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
  const along = p => c * (p.Y - detail.Y) - s * (p.X - detail.X);
  // Just the end dormer and the narrow sash are completely in the photograph.
  assert.deepEqual(gate.why, ["almost no openings read"]);
  assert.equal(spec.parts.filter(p => p.px).length, 2);
  assert.equal(detail.panes.length, 8);
  assert.ok(detail.panes.every(p => -c * p.u - s * p.v > .999));
  const dormers = detail.panes.filter(p => p.low > 16);
  assert.equal(dormers.length, 3);
  assert.ok(dormers.some(p => Math.abs(along(p) - 16.44) < .04));
  assert.ok(detail.panes.some(p => Math.abs(along(p) - 15.8) < .04 && p.width < 1.6));
  function court(data, building = b) {
    const material = { w: 5, h: 5, mat: new MeshBasicMaterial() };
    const paving = paths(data, P, new Group(), material, 519, -4950, 130);
    const shrubs = [];
    let pad;
    measuredApproach(building, { shrubs, paving: { add(...args) {
      pad = args[3].pavers[0];
      return paving.add(...args);
    } } });
    return { pad, shrubs, types: paving.finish()?.geometry.attributes.pavingType.array };
  }
  const { pad, shrubs, types } = court(streets);
  assert.deepEqual([...types], Array(pad.length).fill(3));
  assert.deepEqual(pad.slice(0, 2).flat().map(x => Math.round(x*10)), streets.drives[676][0].slice(6, 10));
  assert.equal(shrubs.length, 3);
  for (const [x, z] of shrubs) assert.ok(!insidePolygon([pad.flat()], x, -z));
  const vertices = detail.groups.flatMap(g => g.faces.flat());
  const [x, , y0, y1] = spec.parts.find(p => p.name === "porch edge").area;
  for (const y of [y0, y1]) {
    const X = detail.X + x*c - y*s, Y = detail.Y + x*s + y*c;
    assert.ok(insidePolygon([pad.flat()], X, Y));
    const corner = vertices.filter(([u, v]) => Math.hypot(u - X, v - Y) < .012);
    const rise = seat.base + Math.max(...corner.map(p => p[2])) - terrain.elevationAt(X, Y) - pathHeight;
    assert.ok(rise > .55 && rise < .75, String(rise));
  }
  const drives = streets.drives.slice();
  drives[676] = structuredClone(drives[676]);
  drives[676][0][6]++;
  const changed = { ...streets, drives };
  assert.equal(houseCourt(b, changed), undefined);
  assert.deepEqual(court(changed).shrubs, []);
  assert.equal(court(changed).types, undefined);
  assert.equal(court(streets, B.find(b => b[4] === 4677)).types, undefined);
});

test("59 Montgomery keeps an octagonal light, open basement sashes and two level landings", async () => {
  const { streets, B } = await localCity();
  const b = B.find(b => b[4] === 18049);
  const terrain = createTerrain(JSON.parse(readFileSync(new URL("data/terrain.json", root))));
  terrain.enabled = true;
  const { base } = houseSeats(new Map([[18049, b]]), () => true, terrain, () => ({ bottom: 0 })).get(b);
  const { frame, spec, gate } = JSON.parse(readFileSync(new URL("building-models/specs/18049.json", root)));
  assert.equal(b[0], "49-17");
  assert.equal(gate.pass, true);
  const d = readDetail(bytes(18049), index.rows[18049]);
  const a = frame.x_axis_deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
  const world = (x, y) => [d.X + c*x - s*y, d.Y + s*x + c*y];
  assert.equal(d.panes.length, 8);
  assert.equal(d.panes.filter(p => p.low < 3).length, 2);
  // Walk clips rectangular panes with the actual wall. Check the
  // opening centres as well as the four filled attic corners.
  const walls = d.groups.filter(g => g.kind === "wall" || g.kind === "brick")
    .flatMap(g => g.faces.map(face => face.map(v => new Vector3(...v))));
  function covered(p, side, height) {
    const delta = side * p.width;
    const origin = new Vector3(p.X - c - s*delta, p.Y - s + c*delta, p.low + height*p.height);
    const ray = new Ray(origin, new Vector3(c, s, 0));
    return walls.some(face => ray.intersectTriangle(...face, false, new Vector3())?.distanceTo(origin) < 1);
  }
  for (const pane of d.panes) assert.ok(pane.u < -.99 && !covered(pane, 0, .3));
  const attic = d.panes.find(p => p.low > 23);
  for (const u of [-.49, .49]) for (const z of [.01, .99]) assert.ok(covered(attic, u, z));
  const shrubs = [];
  let walk;
  measuredApproach(b, { paving: { add(_, _plot, _lot, study) {
    assert.ok(study.onCourt(streets));
    walk = [study.pavers[0].flat()];
  } }, shrubs });
  assert.equal(shrubs.length, 2);
  for (const [x, z] of shrubs) assert.ok(!insidePolygon(walk, x, -z));
  const vertices = d.groups.flatMap(g => g.faces.flat());
  const rear = spec.parts.find(p => p.name === "garden flight");
  assert.equal(rear.to, -.179);
  // Neither the archived grade nor the deck height follows Walk's raised lawn.
  for (const [front, xs, y] of [[true, [-16.098, -12.69], 3.071], [false, rear.span, -.265]]) {
    for (const x of xs) {
      const [X, Y] = world(x, y);
      const corner = vertices.filter(([u, v]) => Math.hypot(u-X, v-Y) < .012);
      if (front) assert.ok(insidePolygon(walk, X, Y) || insidePolygon(streets.drives[8311], X*10, Y*10));
      else assert.ok(insidePolygon(streets.lawns[1526], X*10, Y*10));
      const rise = base + Math.max(...corner.map(p => p[2])) - terrain.elevationAt(X, Y) - (front ? pathHeight : .31);
      assert.ok(rise > .53 && rise < .69, String(rise));
    }
  }
});

test("Cogswell openings follow the four setbacks and the paths meet the sheltered thresholds", async () => {
  const { streets, P, B } = await localCity();
  const terrain = createTerrain(JSON.parse(readFileSync(new URL("data/terrain.json", root))));
  terrain.enabled = true;
  const byRow = new Map(cogswell.map(row => [row, B.find(b => b[4] === row)]));
  const seats = houseSeats(byRow, () => true, terrain, () => ({ bottom: 0 }));
  for (const [row, b] of byRow) {
    const { spec, frame, gate } = JSON.parse(readFileSync(new URL("building-models/specs/" + row + ".json", root)));
    assert.ok(gate.pass);
    assert.equal(spec.parts.filter(p => p.px).length, 5);
    const detail = readDetail(bytes(row), index.rows[row]);
    const a = frame.x_axis_deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
    const parts = spec.parts.filter(p => p.type === "window" || p.type === "door");
    assert.equal(detail.panes.length, 7);
    // The recess, loft and projecting rooms all face the same way.
    // Keep the shared walls free across the three adjacent fits.
    assert.equal(new Set(parts.map(p => p.at)).size, 4);
    for (const pane of detail.panes) {
      assert.ok(-pane.u*c - pane.v*s > .999);
      const along = (pane.X - detail.X)*c + (pane.Y - detail.Y)*s;
      assert.ok(parts.some(p => Math.abs(p.at - along) < .5));
    }
    const entrance = spec.parts.find(p => p.type === "door");
    const site = seats.get(b);
    const threshold = spec.parts.find(p => p.name === "sill");
    assert.ok(site.skirtLimit > threshold.z[1]);
    for (const part of spec.parts.filter(p => p.name.startsWith("door panel") || p.name.startsWith("panel recess")))
      assert.ok(site.skirtLimit < part.z[0]);
    const approach = data => {
      const material = { w: 5, h: 5, mat: new MeshBasicMaterial() };
      const paving = paths(data, P, new Group(), material, -3600, 4750, 135);
      const shrubs = [];
      let ring;
      measuredApproach(b, { shrubs, paving: { add(...args) {
        ring = args[3].pavers[0].flat();
        return paving.add(...args);
      } } });
      return { ring, shrubs, kind: paving.finish()?.geometry.attributes.pavingType.array };
    };
    const { ring, shrubs, kind } = approach(streets);
    assert.ok(kind.length >= 6 && kind.every(k => k === 2));
    assert.equal(shrubs.length, row === 18068 ? 2 : 3);
    for (const [x, z] of shrubs) assert.ok(!insidePolygon([ring], x, -z));
    for (const y of entrance.box.slice(0, 2)) {
      const x = entrance.at - .34;
      const X = detail.X + c*x - s*y, Y = detail.Y + s*x + c*y;
      assert.ok(insidePolygon([ring], X, Y), row + " door");
      const rise = site.base + entrance.box[2] + .045 - terrain.elevationAt(X, Y) - pathHeight;
      assert.ok(rise >= -.02 && rise < .14, row + " threshold rise " + rise);
    }
    const [key, id] = row === 18066 ? ["walks", 1544] : ["parking", 926];
    const changed = { ...streets, [key]: streets[key].slice() };
    changed[key][id] = structuredClone(changed[key][id]);
    changed[key][id][0][0]++;
    assert.equal(houseCourt(b, changed), undefined);
    const off = approach(changed);
    assert.equal(off.kind, undefined);
    assert.deepEqual(off.shrubs, []);
  }
});

test("18 Cogswell keeps its own half of the entrance and the bay on the opposite side", async () => {
  const { streets, P, B } = await localCity();
  const b = B.find(b => b[4] === 18071), d = readDetail(bytes(18071), index.rows[18071]);
  const { frame, spec, gate } = JSON.parse(readFileSync(new URL("building-models/specs/18071.json", root)));
  assert.equal(b[0], "84-1");
  assert.equal(gate.pass, true);
  assert.equal(d.panes.length, 13);
  const bay = spec.parts.find(p => p.name === "canted bay");
  const stair = spec.parts.find(p => p.name === "stone flight");
  assert.ok(stair.span[1] < Math.min(...bay.area.map(p => p[1])));
  const [x, y, tx, ty] = houseStreetView(b, streets);
  const nav = createNavigator(streets.paths), road = nav.nearest(x, y);
  assert.equal(nav.sample(road).name, "Cogswell Ave");
  assert.ok(road.dist < .1);
  assert.ok(b[3].some(poly => insidePolygon(poly, tx*10, ty*10)));
  assert.equal(createWalls(B.filter(other => other !== b)).reach(x, y, tx-x, ty-y), 1);
  assert.equal(houseStreetView(b, { ...streets, trees: [] }), undefined);
  const terrain = createTerrain(JSON.parse(readFileSync(new URL("data/terrain.json", root))));
  terrain.enabled = true;
  const seat = houseSeats(new Map([[18071, b]]), () => true, terrain, () => ({ bottom: 0 })).get(b);
  const vertices = d.groups.flatMap(g => g.faces.flat());
  function approach(data, building = b) {
    const material = { w: 5, h: 5, mat: new MeshBasicMaterial() };
    const paving = paths(data, P, new Group(), material, x, y, 130);
    const shrubs = [];
    let pad;
    measuredApproach(building, { shrubs, paving: { add(...args) {
      pad = args[3].patio;
      return paving.add(...args);
    } } });
    return { pad, shrubs, types: paving.finish()?.geometry.attributes.pavingType.array };
  }
  const { pad, shrubs, types } = approach(streets);
  assert.deepEqual([...types], Array(pad.length).fill(1));
  assert.equal(shrubs.length, 3);
  for (const [u, z] of shrubs) assert.ok(!insidePolygon([pad.flat()], u, -z));
  assert.ok(pad.some(([u, v]) => insidePolygon(streets.walks[1146], u*10, v*10)));
  const a = frame.x_axis_deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
  const toe = stair.at - stair.run * (stair.count - 1);
  for (const side of stair.span) {
    const X = d.X + toe*c - side*s, Y = d.Y + toe*s + side*c;
    assert.ok(insidePolygon([pad.flat()], X, Y));
    const edge = vertices.filter(([u, v]) => Math.hypot(u-X, v-Y) < .012);
    const rise = seat.base + Math.max(...edge.map(p => p[2])) - terrain.elevationAt(X, Y) - pathHeight;
    assert.ok(rise > .48 && rise < .68, String(rise));
  }
  for (const changed of [{ ...streets, perimeters: {} }, { ...streets, walks: [] }]) {
    assert.equal(houseStreetView(b, changed), undefined);
    const stale = approach(changed);
    assert.deepEqual(stale.shrubs, []);
    assert.equal(stale.types, undefined);
  }
  assert.equal(approach(streets, ["other", ...b.slice(1)]).types, undefined);
});

test("37-A Hubbard keeps twelve stones on grass above the older drive and a paved patio behind", async () => {
  const { B, P, streets } = await localCity();
  const b = B.find(b => b[4] === 2542), d = readDetail(bytes(2542), index.rows[2542]);
  const grass = { w: 8, h: 8, mat: new MeshBasicMaterial() };
  const walk = { w: 5, h: 5, mat: new MeshBasicMaterial() };
  function approach(data, house) {
    const ground = new Group(), shrubs = [];
    const paving = paths(data, P, ground, walk, d.X, d.Y, 130, grass);
    let plan;
    measuredApproach(house, { shrubs, paving: { add(...args) {
      plan = args[3];
      return paving.add(...args);
    } } });
    const path = paving.finish();
    return { shrubs, ground, path, plan, lawn: paving.lawn };
  }
  const { shrubs, ground, path, plan, lawn } = approach(streets, b);
  assert.equal(ground.children.length, 2);
  assert.equal(shrubs.length, 8);
  assert.equal(lawn.material, grass.mat);
  assert.equal(path.material, walk.mat);
  assert.equal(plan.stones.length, 12);
  const terrain = createTerrain(JSON.parse(readFileSync(new URL("data/terrain.json", root))));
  terrain.enabled = true;
  function height(mesh) {
    const { index, attributes } = drapeGeometry(mesh.geometry, terrain, [d.X, d.Y]);
    const vertex = i => new Vector3().fromBufferAttribute(attributes.position, index.getX(i));
    return (x, y) => {
      const ray = new Ray(new Vector3(x, 100, -y), new Vector3(0, -1, 0)), hit = new Vector3();
      for (let i = 0; i < index.count; i += 3)
        if (ray.intersectTriangle(vertex(i), vertex(i+1), vertex(i+2), false, hit))
          return hit.y - terrain.elevationAt(x, y);
    };
  }
  const turf = height(lawn), paving = height(path);
  const [[e, n], , [east, north]] = plan.patio;
  assert.ok(Math.abs(paving((e + east) / 2, (n + north) / 2) - pathHeight) < .001);
  for (const stone of plan.stones) {
    const x = (stone[0][0] + stone[2][0])/2, y = (stone[0][1] + stone[2][1])/2;
    const grassHeight = turf(x, y);
    assert.ok(grassHeight > .33 && grassHeight < .35);
    assert.ok(Math.abs(paving(x, y) - pathHeight) < .001);
  }
  for (const [data, building] of [[{ ...streets, drives: [] }, b], [streets, B.find(v => v[4] === 11963)]]) {
    const other = approach(data, building);
    assert.deepEqual(other.shrubs, []);
    assert.equal(other.ground.children.length, 0);
  }
});

test("20 Decatur lands on concrete in front and the gravel path behind the deck", async () => {
  const { B, P, streets } = await localCity();
  const b = B.find(b => b[4] === 216), d = readDetail(bytes(216), index.rows[216]);
  const { frame, spec, gate } = JSON.parse(readFileSync(new URL("building-models/specs/216.json", root)));
  assert.equal(b[0], "691-12");
  assert.deepEqual(gate.why, ["no camera"]);
  assert.equal(d.panes.length, 23);
  const angled = spec.parts.filter(p => p.type === "window" && p.turn).map(p => p.turn[2]);
  assert.deepEqual(angled, [-3.382, -3.382, -3.382, -3.382, -34.189, -34.189, 8.657, 8.657, 8.657]);
  const terrain = createTerrain(JSON.parse(readFileSync(new URL("data/terrain.json", root))));
  terrain.enabled = true;
  const seat = houseSeats(new Map([[216, b]]), () => true, terrain, () => ({ bottom: 0 })).get(b);
  const material = { w: 5, h: 5, mat: new MeshBasicMaterial() };
  const paving = paths(streets, P, new Group(), material, d.X, d.Y, 130);
  const shrubs = [];
  let pad;
  measuredApproach(b, { shrubs, paving: { add(...args) {
    pad = args[3].patio;
    return paving.add(...args);
  } } });
  assert.deepEqual([...paving.finish().geometry.attributes.pavingType.array], Array(pad.length).fill(1));
  assert.equal(paving.gravel.name, "Illustrated gravel");
  const { index: ix, attributes } = paving.gravel.geometry;
  const at = i => new Vector3().fromBufferAttribute(attributes.position, ix.getX(i));
  function gravelHeight(x, y) {
    const ray = new Ray(new Vector3(x, 2, -y), new Vector3(0, -1, 0)), hit = new Vector3();
    for (let i = 0; i < ix.count; i += 3)
      if (ray.intersectTriangle(at(i), at(i+1), at(i+2), false, hit)) return hit.y;
  }
  assert.equal(shrubs.length, 8);
  for (const [x, z] of shrubs) assert.equal(gravelHeight(x, -z), undefined);
  const changed = paths({ ...streets, parking: [] }, P, new Group(), material, d.X, d.Y, 130);
  const empty = [];
  measuredApproach(b, { shrubs: empty, paving: changed });
  assert.deepEqual(empty, []);
  assert.equal(changed.finish(), undefined);
  assert.equal(changed.gravel, undefined);
  const a = frame.x_axis_deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
  const vertices = d.groups.flatMap(g => g.faces.flat());
  for (const front of [true, false]) {
    const stair = spec.parts.find(p => p.name === (front ? "street flight" : "garden steps"));
    const toe = stair.at + stair.run * (stair.count - 1);
    for (const side of stair.span) {
      const [u, v] = front ? [side, toe] : [toe, side];
      const x = d.X + u*c - v*s, y = d.Y + u*s + v*c;
      assert.equal(insidePolygon([pad.flat()], x, y), front);
      const surface = front ? pathHeight : gravelHeight(x, y);
      assert.ok(Math.abs(surface - pathHeight) < .01);
      const edge = vertices.filter(p => Math.hypot(p[0] - x, p[1] - y) < .012);
      const rise = seat.base + Math.max(...edge.map(p => p[2])) - terrain.elevationAt(x, y) - surface;
      assert.ok(rise > .5 && rise < .74, String(rise));
    }
  }
});

test("4 Glenn keeps the porch open under the lower roof and lands on the court paving", async () => {
  const { B, P, streets } = await localCity();
  const b = B.find(b => b[4] === 3918), d = readDetail(bytes(3918), index.rows[3918]);
  const { frame, spec, gate, sources } = JSON.parse(readFileSync(new URL("building-models/specs/3918.json", root)));
  assert.equal(b[0], "707-2");
  assert.deepEqual(gate.why, ["no camera"]);
  assert.deepEqual(sources.photos, []);
  assert.equal(d.panes.length, 16);
  // The membrane should show the broad laps, without courses of shingles.
  assert.ok(d.groups.some(g => g.kind === "paint" && g.paint === spec.colors.felt));
  assert.ok(!d.groups.some(g => g.kind === "roof"));
  const terrain = createTerrain(JSON.parse(readFileSync(new URL("data/terrain.json", root))));
  terrain.enabled = true;
  const seat = houseSeats(new Map([[3918, b]]), () => true, terrain, () => ({ bottom: 0 })).get(b);
  const material = { w: 5, h: 5, mat: new MeshBasicMaterial() };
  function approach(data) {
    const paving = paths(data, P, new Group(), material, d.X, d.Y, 130);
    measuredApproach(b, { paving });
    return paving.finish()?.geometry;
  }
  assert.equal(approach({ ...streets, parking: [] }), undefined);
  const { index: ix, attributes } = approach(streets);
  assert.deepEqual([...new Set(attributes.pavingType.array)], [3]);
  const pos = i => new Vector3().fromBufferAttribute(attributes.position, ix.getX(i));
  const stair = spec.parts.find(p => p.type === "steps");
  const a = frame.x_axis_deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
  const toe = stair.at - stair.run * (stair.count - 1);
  const faces = d.groups.flatMap(g => g.faces);
  for (const v of stair.span) {
    const x = d.X + toe*c - v*s, y = d.Y + toe*s + v*c;
    const ray = new Ray(new Vector3(x, 2, -y), new Vector3(0, -1, 0)), hit = new Vector3();
    let surface;
    for (let i = 0; i < ix.count; i += 3) {
      if (ray.intersectTriangle(pos(i), pos(i+1), pos(i+2), false, hit)) surface = hit.y;
    }
    assert.ok(Math.abs(surface - pathHeight) < .01);
    const edge = faces.flat().filter(p => Math.hypot(p[0] - x, p[1] - y) < .012);
    const rise = seat.base + Math.max(...edge.map(p => p[2])) - terrain.elevationAt(x, y) - surface;
    assert.ok(Math.abs(rise - (stair.z - stair.to) / stair.count) < .08, String(rise));
  }
  // Room to walk off the flight and turn to the door. Test triangle
  // interiors too, since a closed wall could have all its corners outside.
  const passage = new Box3(new Vector3(-13, 7, stair.z + .08), new Vector3(-8, 9.8, stair.z + 6.5));
  const local = ([x, y, z]) => new Vector3((x-d.X)*c+(y-d.Y)*s, (y-d.Y)*c-(x-d.X)*s, z);
  for (const face of faces) assert.ok(!passage.intersectsTriangle(new Triangle(...face.map(local))));
});

test("37-R Jefferson has seven risers on the mapped driveway behind 37", async () => {
  const { B, P, streets } = await localCity();
  const b = B.find(b => b[4] === 936), d = readDetail(bytes(936), index.rows[936]);
  const { frame, spec, gate } = JSON.parse(readFileSync(new URL("building-models/specs/936.json", root)));
  assert.equal(b[0], "367-21");
  assert.deepEqual(gate.why, ["no camera"]);
  assert.equal(d.panes.length, 17);
  const terrain = createTerrain(JSON.parse(readFileSync(new URL("data/terrain.json", root))));
  terrain.enabled = true;
  const seat = houseSeats(new Map([[936, b]]), () => true, terrain, () => ({ bottom: 0 })).get(b);
  const stair = spec.parts.find(p => p.type === "steps");
  assert.equal(stair.count, 7);
  const a = frame.x_axis_deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
  const vertices = d.groups.flatMap(g => g.faces.flat());
  const rise = (stair.z - stair.to) / stair.count;
  for (const v of stair.span) {
    let prev;
    for (let i = stair.count - 1; i >= 1; i--) {
      const u = stair.at - i * stair.run;
      const x = d.X + u*c - v*s, y = d.Y + u*s + v*c;
      const edge = vertices.filter(p => Math.hypot(p[0] - x, p[1] - y) < .012);
      const z = seat.base + Math.max(...edge.map(p => p[2]));
      if (prev === undefined) {
        assert.ok(insidePolygon(streets.drives[7253], 10 * x, 10 * y));
        prev = terrain.elevationAt(x, y) + .33;
      }
      assert.ok(Math.abs(z - prev - rise) < .045, String(z - prev));
      prev = z;
    }
    assert.ok(Math.abs(seat.base + stair.z - prev - rise) < .012);
  }
  // Paving already reaches the landing. Leave it visible.
  const paving = paths(streets, P, new Group(), { w: 5, h: 5, mat: new MeshBasicMaterial() }, d.X, d.Y, 120);
  measuredApproach(b, { shrubs: [], paving });
  assert.equal(paving.finish(), undefined);
});

test("25 Jay keeps its five risers on the narrow side of the court", async () => {
  const { B, P, streets } = await localCity();
  const b = B.find(b => b[4] === 4815), d = readDetail(bytes(4815), index.rows[4815]);
  const { frame, spec, gate } = JSON.parse(readFileSync(new URL("building-models/specs/4815.json", root)));
  assert.equal(b[0], "578-41");
  assert.deepEqual(gate.why, ["no camera"]);
  assert.equal(d.panes.length, 7);
  const terrain = createTerrain(JSON.parse(readFileSync(new URL("data/terrain.json", root))));
  terrain.enabled = true;
  const seat = houseSeats(new Map([[4815, b]]), () => true, terrain, () => ({ bottom: 0 })).get(b);
  const material = { w: 5, h: 5, mat: new MeshBasicMaterial() };
  const paving = paths(streets, P, new Group(), material, d.X, d.Y, 130);
  const shrubs = [];
  let pad;
  measuredApproach(b, { shrubs, paving: { add(...args) {
    pad = args[3].pavers[0];
    return paving.add(...args);
  } } });
  assert.deepEqual([...paving.finish().geometry.attributes.pavingType.array], Array(pad.length).fill(2));
  assert.equal(shrubs.length, 3);
  for (const [x, z] of shrubs) assert.ok(!insidePolygon([pad.flat()], x, -z));
  const changed = { ...streets, perimeters: { ...streets.perimeters, fences: [] } };
  const empty = paths(changed, P, new Group(), material, d.X, d.Y, 130), none = [];
  measuredApproach(b, { shrubs: none, paving: empty });
  assert.deepEqual(none, []);
  assert.equal(empty.finish(), undefined);
  assert.equal(houseCourt(b, changed), undefined);
  const flight = spec.parts.find(p => p.type === "steps");
  assert.equal(flight.count, 5);
  assert.equal(flight.wall, "left");
  const v = flight.at + flight.run * (flight.count - 1);
  const a = frame.x_axis_deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
  const vertices = d.groups.flatMap(g => g.faces.flat());
  for (const u of flight.span) {
    const x = d.X + u*c - v*s, y = d.Y + u*s + v*c;
    assert.ok(insidePolygon([pad.flat()], x, y));
    const edge = vertices.filter(p => Math.hypot(p[0] - x, p[1] - y) < .012);
    const rise = seat.base + Math.max(...edge.map(p => p[2])) - terrain.elevationAt(x, y) - pathHeight;
    assert.ok(Math.abs(rise - (flight.z - flight.to) / 5) < .012, String(rise));
  }
});

test("The court views face their own footprints and can return to the street", async () => {
  const { streets, B } = await localCity();
  const nav = createNavigator(streets.paths), walls = createWalls(B);
  const links = B.filter(b => houseCourt(b, streets));
  assert.deepEqual(links.map(b => b[4]).sort(), [
    216, 368, 655, 775, 782, 820, 825, 936, 1949,
    2542, 3811, 3887, 3918, 3924, 4125, 4144, 4439, 4675,
    4815, 4839, 5000, 5153, 5571, 5644, 5658, 6073, 6601, 6966, 18049,
    ...cogswell, 18078, 18079, 18080, 18081, ...bellis,
  ].sort());
  const drivesByRow = new Map([[368, 855], [655, 1744], [775, 1951], [782, 1936], [825, 7442], [936, 7253], [2542, 6901], [3811, 206], [3887, 226],
    [3924, 242], [4125, 349], [4144, 349], [4439, 497], [4675, 676], [4839, 796], [5000, 7371], [5658, 1556], [6073, 1771], [6966, 7465], [18049, 8311]]);
  for (const b of links) {
    const rear = bellis.includes(b[4]), drive = drivesByRow.get(b[4]);
    const cog = cogswell.includes(b[4]);
    assert.equal(houseCourt(b, { ...streets, parking: [], drives: [], walks: [] }), undefined);
    assert.equal(houseCourt(["changed", ...b.slice(1)], streets), undefined);
    const view = houseCourt(b, streets);
    const [x, y, e, n, sx, sy, via] = view;
    if (cog) {
      const others = createWalls(B.filter(other => other !== b));
      assert.equal(others.reach(x, y, e - x, n - y), 1);
      if (b[4] === 18066) assert.equal(via, undefined);
      else {
        assert.ok(insidePolygon(streets.parking[926], 10 * x, 10 * y));
        assert.ok(insidePolygon(streets.parking[926], 10 * via.x, 10 * via.y));
      }
    } else if (b[4] === 1949 || b[4] === 6601) {
      const [lawn, walk, offset] = b[4] === 1949 ? [1762, 923, 102] : [3802, 2242, 0];
      assert.ok(insidePolygon(streets.lawns[lawn], 10 * x, 10 * y));
      assert.ok(insidePolygon(streets.walks[walk], 10 * sx, 10 * sy));
      const others = createWalls(B.filter(other => other !== b));
      assert.equal(others.reach(x, y, e - x, n - y), 1);
      const walks = streets.walks.with(walk, structuredClone(streets.walks[walk]));
      walks[walk][0][offset]++;
      assert.equal(houseCourt(b, { ...streets, walks }), undefined);
      assert.equal(houseCourt(b, { ...streets, lawns: [] }), undefined);
    } else if (b[4] === 5571) {
      assert.ok(insidePolygon(streets.lawns[4728], 10 * x, 10 * y));
      const others = createWalls(B.filter(other => other !== b));
      assert.equal(others.reach(x, y, e - x, n - y), 1);
      const walks = streets.walks.with(3306, structuredClone(streets.walks[3306]));
      walks[3306][0][walks[3306][0].length - 4]++;
      assert.equal(houseCourt(b, { ...streets, walks }), undefined);
    } else if (b[4] === 5153) {
      const others = createWalls(B.filter(other => other !== b));
      assert.equal(others.reach(x, y, e - x, n - y), 1);
      // A clear walk can still put the camera against 5136 behind us.
      const eye = followCamera({ range: RANGE }, {
        x, y, yaw: Math.atan2(e - x, n - y), tilt: .35, reach: walls.reach,
      });
      assert.equal(eye.range, RANGE);
      assert.equal(others.reach(eye.x, eye.y, e - eye.x, n - eye.y), 1);
      const walks = streets.walks.with(3631, structuredClone(streets.walks[3631]));
      walks[3631][0][18]++;
      assert.equal(houseCourt(b, { ...streets, walks }), undefined);
    } else if (b[4] === 4815) {
      const others = createWalls(B.filter(other => other !== b));
      assert.equal(others.reach(x, y, e - x, n - y), 1);
      const drives = streets.drives.slice();
      drives[7367] = structuredClone(drives[7367]);
      drives[7367][0][0]++;
      assert.equal(houseCourt(b, { ...streets, drives }), undefined);
    } else if ([216, 820, 3918, 5644].includes(b[4])) {
      const lot = { 216: 143, 820: 548, 3918: 99, 5644: 431 }[b[4]];
      assert.ok(insidePolygon(streets.parking[lot], 10 * x, 10 * y));
      const others = createWalls(B.filter(other => other !== b));
      assert.equal(others.reach(x, y, e - x, n - y), 1);
      const parking = streets.parking.slice();
      parking[lot] = structuredClone(parking[lot]);
      parking[lot][0][0]++;
      assert.equal(houseCourt(b, { ...streets, parking }), undefined);
    } else if (drive !== undefined) {
      // A street house can completely hide the rear house.
      // Keep the camera on the drive and the view clear up to the rear house.
      assert.ok(insidePolygon(streets.drives[drive], 10 * x, 10 * y));
      const others = createWalls(B.filter(other => other !== b));
      assert.equal(others.reach(x, y, e - x, n - y), 1);
      if (b[4] === 4144) {
        // The walker can stand on the drive while the shoulder camera
        // backs into the projecting porch of the block opposite.
        const eye = followCamera({ range: RANGE }, {
          x, y, yaw: Math.atan2(e - x, n - y), tilt: .42, reach: walls.reach,
        });
        assert.equal(eye.range, RANGE);
        assert.equal(others.reach(eye.x, eye.y, e - eye.x, n - eye.y), 1);
      }
      const drives = streets.drives.slice();
      drives[drive] = structuredClone(drives[drive]);
      drives[drive][0][0]++;
      assert.equal(houseCourt(b, { ...streets, drives }), undefined);
    } else if (!rear) {
      for (const dx of [-2, 0, 2]) for (const dy of [-2, 0, 2])
        assert.ok(insidePolygon(streets.parking[920], 10 * (x + dx), 10 * (y + dy)));
      const others = createWalls(B.filter(other => other !== b));
      assert.equal(others.reach(x, y, e - x, n - y), 1);
      if (b[4] === 18080) assert.ok(insidePolygon(streets.parking[920], 10 * via.x, 10 * via.y));
    }
    assert.ok(!walls.inside(x, y) && b[3].some(r => insidePolygon(r, 10 * e, 10 * n)));
    if (b[4] === 18098) {
      // Aiming at the door puts the yard tree under the center tap.
      // Check where the sight line crosses the wall between the upper windows.
      const { panes } = readDetail(bytes(18098), index.rows[18098]);
      const front = panes.filter(p => p.v > .99 && p.low > 9);
      assert.equal(front.length, 2);
      const midX = (front[0].X + front[1].X) / 2;
      const midY = (front[0].Y + front[1].Y) / 2;
      const aimX = x + (e - x) * (midY - y) / (n - y);
      assert.ok(Math.abs(aimX - midX) < 1, "Frame the gable at 1 Bellis Court");
    }
    const road = nav.sample(nav.nearest(sx, sy, { dx: e - x, dy: n - y }));
    assert.equal(road.name, cog ? "Cogswell Ave" : b[4] === 216 ? "Decatur St" :
      b[4] === 1949 ? "Madison St" : b[4] === 6601 ? "Inman St" :
      b[4] === 820 ? "Highland Ave" : b[4] === 4125 ? "Valentine St" : b[4] === 4144 ? "Decatur St" :
      b[4] === 5000 ? "Franklin St" : b[4] === 5658 ? "Eighth St" :
      b[4] === 6073 ? "Cardinal Medeiros Ave" : b[4] === 6966 ? "Norfolk St" :
      b[4] === 782 || b[4] === 825 ? "Amory St" :
      b[4] === 655 ? "Farrell Way" : b[4] === 3887 ? "Putnam Ave" : b[4] === 5644 ? "Ellery St" :
      b[4] === 3811 ? "Pearl St" : b[4] === 5571 ? "Sixth St" :
      b[4] === 775 ? "Maple Ave" : b[4] === 368 ? "Howard St" : b[4] === 3924 ? "Hamilton St" : b[4] === 5153 ? "Franklin St" : b[4] === 4439 ? "Cottage St" :
      b[4] === 2542 ? "Hubbard Ave" : b[4] === 3918 ? "Glenn Ter" : b[4] === 18049 ? "Montgomery St" :
      b[4] === 936 ? "Jefferson St" : drive !== undefined || b[4] === 4815 ? "Jay St" : rear ? "Bellis Ct" : "Pemberton St");
    if (via) {
      if (b[4] === 5571) {
        // The straight route crosses the retaining wall of the round
        // planting bed. The two legs keep a walker's width clear.
        const bed = streets.perimeters.walls[1871][3];
        function blocked(X, Y, to, path) {
          const dx = to.x - X, dy = to.y - Y, length = Math.hypot(dx, dy);
          return crosses({ X, Y, u: dx / length, v: dy / length }, path, 1, 0, length);
        }
        assert.ok(blocked(x, y, road, bed));
        assert.ok(!blocked(x, y, via, bed) && !blocked(via.x, via.y, road, bed));
        const [id, kind, , path] = streets.perimeters.fences[167];
        const gate = photoGates(row => row === 5571);
        assert.ok(blocked(via.x, via.y, road, path));
        const runs = gate(id, kind, path);
        assert.equal(runs.length, 2);
        for (const run of runs) assert.ok(!blocked(via.x, via.y, road, run));
        assert.deepEqual(runs[1].slice(2), path.slice(2));
        assert.equal(gate(id, kind, path.with(0, 0)), undefined);
        assert.equal(photoGates(() => false), undefined);
        let pad;
        measuredApproach(b, { paving: { add(_b, _faces, _site, study) { [pad] = study.pavers; } } });
        assert.ok(insidePolygon([pad.flat()], via.x, via.y));
        const walls = streets.perimeters.walls.slice();
        walls[1871] = structuredClone(walls[1871]);
        walls[1871][3][0]++;
        assert.equal(houseCourt(b, { ...streets, perimeters: { ...streets.perimeters, walls } }), undefined);
      } else assert.ok(walls.reach(x, y, road.x - x, road.y - y) < 1);
      assert.equal(walls.reach(x, y, via.x - x, via.y - y), 1);
      assert.equal(walls.reach(via.x, via.y, road.x - via.x, road.y - via.y), 1);
    } else assert.equal(walls.reach(x, y, road.x - x, road.y - y), 1);
    // Walk each full route, including a bend through the drive if present.
    const distance = via
      ? Math.hypot(x - via.x, y - via.y) + Math.hypot(via.x - road.x, via.y - road.y)
      : Math.hypot(x - road.x, y - road.y);
    // Wall clearance can add up to 2.4 feet of sliding on Pemberton.
    const budget = distance + 3;
    for (const stride of [.25, 12]) {
      let foot = courtFoot(view);
      for (let i = 0; foot && i * stride < budget; i++) {
        const step = rejoin(walls, foot, road, stride);
        assert.ok(!step.blocked);
        foot = step.foot;
      }
      assert.equal(foot, null);
    }
  }
});

test("Porter Road keeps the four gables level with each other and the glass on the lane side", () => {
  const terrain = createTerrain(JSON.parse(readFileSync(new URL("data/terrain.json", root))));
  terrain.enabled = true;
  const targets = [18100, 18102, 18101, 18099];
  const byRow = new Map(targets.map(row => [row, [index.rows[row].id, , "BLDG", , row]]));
  const seats = houseSeats(byRow, () => true, terrain, () => ({ bottom: 0 }));
  const offsets = [];
  const record = row => JSON.parse(readFileSync(new URL("building-models/specs/" + row + ".json", root)));
  for (const [row, b] of byRow) {
    const { frame } = record(row), detail = readDetail(bytes(row), index.rows[row]);
    offsets.push(seats.get(b).base - frame.z0_navd88_ft);
    // The longer side of 50 runs almost perpendicular to its gable.
    const angle = (row === 18099 ? record(18102).frame : frame).x_axis_deg * Math.PI / 180;
    assert.equal(detail.panes.length, { 18100: 7, 18102: 6, 18101: 7, 18099: 5 }[row]);
    for (const { u, v } of detail.panes) assert.ok(-u * Math.cos(angle) - v * Math.sin(angle) > .99999, row);
    const wall = detail.groups.find(g => g.kind === "wall");
    assert.equal(wall.paint, houses.rows[18102][2]);
    if (row === 18099) {
      assert.equal(detail.siding, wall.paint);
      assert.ok(detail.groups.some(g => g.kind === "paint" && g.paint === houses.rows[row][2]));
      assert.ok(detail.panes.some(g => Math.abs(g.width - 3.54) < .01 && Math.abs(g.height - g.width) < .01));
    }
  }
  assert.ok(Math.max(...offsets) - Math.min(...offsets) < .0001);
});

test("Porter approaches reach the actual steps and stop at the matching lane edge", async () => {
  const { streets, P, B } = await localCity();
  const terrain = createTerrain(JSON.parse(readFileSync(new URL("data/terrain.json", root))));
  terrain.enabled = true;
  const material = { w: 5, h: 5, mat: new MeshBasicMaterial() };
  function approach(b, data = streets) {
    const homes = { paving: paths(data, P, new Group(), material, -2680, 4090, 180), shrubs: [] };
    measuredApproach(b, homes);
    return [homes.paving.finish()?.geometry.attributes.position, homes.shrubs];
  }
  const top = new Map([[18100, .56], [18102, .29], [18101, .835]]);
  for (const [row, z] of top) {
    const b = B.find(b => b[4] === row);
    const [points, shrubs] = approach(b);
    assert.equal(points.count, 4);
    assert.equal(shrubs.length, row === 18100 ? 5 : 0);
    const { base } = houseSeats(new Map([[row, b]]), () => true, terrain, () => ({ bottom: 0 })).get(b);
    const detail = readDetail(bytes(row), index.rows[row]);
    // At 54 the paving is wider than the step. At 52 it is narrower.
    // Project the tread onto the end of the path and test their overlap.
    const x0 = points.getX(2), y0 = -points.getZ(2);
    const dx = points.getX(3) - x0, dy = -points.getZ(3) - y0, width = Math.hypot(dx, dy);
    const edge = detail.groups.flatMap(g => g.faces.flat())
      .filter(([x, y, h]) => Math.abs(h - z) < .001 && Math.abs((x - x0)*dy - (y - y0)*dx) < .12*width)
      .map(([x, y]) => ((x - x0)*dx + (y - y0)*dy) / width);
    const start = Math.max(0, Math.min(...edge)), end = Math.min(width, Math.max(...edge));
    assert.ok(end - start > 3, row + " clear width " + (end - start));
    for (const d of [start, end]) {
      const X = x0 + dx*d/width, Y = y0 + dy*d/width;
      const rise = base + z - terrain.elevationAt(X, Y) - pathHeight;
      assert.ok(rise > .01 && rise < .7, row + " rise from paving " + rise);
    }
    assert.equal(approach(b, { ...streets, roads: [] })[0], undefined);
    assert.deepEqual(approach(["other", , "BLDG", , row]), [undefined, []]);
  }
  for (const row of [18099, 18103]) assert.deepEqual(approach(B.find(b => b[4] === row)), [undefined, []]);
});

test("Stair placement skips a fallback, a changed building or mesh, and a district seat", () => {
  const row = 18226, entry = index.rows[row], b = [entry.id, , "BLDG", , row];
  const byRow = new Map([[row, b]]);
  const unexpected = () => assert.fail("should not sample the site");
  const place = (active, seats) => houseSeats(byRow, () => active, {}, unexpected, seats);
  assert.equal(place(false), undefined);
  const prior = new Map([[b, { base: 15 }]]);
  assert.equal(place(true, prior), prior);
  assert.equal(prior.get(b).base, 15);
  byRow.set(row, ["other", , "BLDG", , row]);
  assert.equal(place(true), undefined);
  byRow.set(row, b);
  try {
    index.rows[row] = { ...entry, file: "18226.bin?v=another" };
    assert.equal(place(true), undefined);
  } finally {
    index.rows[row] = entry;
  }
});

test("Drawing keeps every triangle and pane, and reuses the prepared house", () => {
  const { data, entry } = sample, detail = readDetail(data, entry), lists = [];
  const batch = { mat: { uuid: "m" }, extend: (list) => lists.push(list) };
  const surfaces = Object.fromEntries(["wall", "roof", "brick", "paint"].map((k) => [k, { batch, tint: [1, 1, 1] }]));
  let panes = 0;
  const draw = () => drawDetail(detail, +row, { surfaces, pane: () => panes++, linear: () => [1, 1, 1] });
  assert.equal(draw(), entry.panes);
  assert.equal(panes, entry.panes);
  const triangles = entry.groups.reduce((n, g) => n + g[2], 0);
  assert.equal(lists.reduce((n, l) => n + l.xyz.length / 9, 0), triangles);
  for (const l of lists) assert.ok(l.xyz.length === l.cols.length && l.uv.length * 3 === l.xyz.length * 2 && [...l.uv, ...l.cols].every(Number.isFinite));
  const first = lists.splice(0);
  draw();
  assert.deepEqual(lists.map((l, i) => l === first[i]), first.map(() => true));
});

test("A house without glass is drawn as modeled, with no openings added", () => {
  // The same house as walk_details.py packs it when the photo shows only blank walls.
  const data = sample.data.slice(0, -7 * 4), entry = { ...sample.entry, bytes: data.byteLength, panes: 0 };
  const detail = readDetail(data, entry), whole = readDetail(sample.data, sample.entry);
  assert.deepEqual(detail.panes, []);
  assert.deepEqual(detail.groups.map((g) => g.faces), whole.groups.map((g) => g.faces));
  let triangles = 0;
  const batch = { mat: { uuid: "m" }, extend: (list) => { triangles += list.xyz.length / 9; } };
  const surfaces = Object.fromEntries(["wall", "roof", "brick", "paint"].map((k) => [k, { batch, tint: [1, 1, 1] }]));
  assert.equal(drawDetail(detail, +row, { surfaces, pane: () => assert.fail("drew a pane"), linear: () => [1, 1, 1] }), 0);
  assert.equal(triangles, detail.triangles);
  assert.throws(() => readDetail(data, { ...entry, panes: 1 }));
});

test("Another building ID or a failed request keeps Walk's own openings, then retries", async (t) => {
  const { data, entry } = sample, b = [id, , , , +row], [x, y] = entry.origin;
  index.rows[row] = entry;
  t.after(() => { delete index.rows[row]; });
  assert.ok(isMeasured(b) && !isMeasured(["another", , , , +row]));
  const real = globalThis.fetch;
  t.after(() => { globalThis.fetch = real; });
  globalThis.fetch = async () => new Response("", { status: 503 });
  assert.ok((await Promise.allSettled(detailsNear(x, y))).every((r) => r.status === "rejected"));
  assert.equal(detailFor(b), undefined);
  globalThis.fetch = async (path) => {
    assert.equal(path, "walk/house-details/" + entry.file);
    return new Response(data);
  };
  await Promise.all(detailsNear(x, y));
  assert.equal(detailFor(b).panes.length, entry.panes);
  assert.equal(detailFor(["another", , , , +row]), undefined);
  assert.equal(detailsNear(x + 5000, y).length, 0);
});

test("Corporal Burns glass faces the court and the brick walk belongs only to its drawn block", async (t) => {
  const row = 18199, entry = index.rows[row], b = [entry.id, , "BLDG", , row];
  const real = globalThis.fetch;
  t.after(() => { globalThis.fetch = real; });
  globalThis.fetch = async path => new Response(bytes(Number(path.match(/\/(\d+)\.bin/)[1])));
  await Promise.all(detailsNear(...entry.origin, 0));
  const detail = detailFor(b);
  const { frame } = JSON.parse(readFileSync(new URL("building-models/specs/18199.json", root)));
  const a = frame.x_axis_deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
  let right = 0, front = 0;
  for (const { u, v } of detail.panes) {
    if (s * u - c * v > .999) right++;
    if (-c * u - s * v > .999) front++;
  }
  assert.deepEqual([right, front, detail.panes.length], [6, 8, 14]);
  const group = {}, batch = { mat: { uuid: "court" }, extend() {} };
  const surfaces = Object.fromEntries(["wall", "roof", "brick", "paint"].map(k => [k, { batch, tint: [1, 1, 1] }]));
  assert.equal(courtPaving(group), undefined);
  drawDetail(detail, row, { group, surfaces, linear: () => [1, 1, 1], pane() {} });
  const path = courtPaving(group);
  assert.ok(path.length && !courtPaving({}));
  const terrain = createTerrain(JSON.parse(readFileSync(new URL("data/terrain.json", root))));
  const { base } = houseSeats(new Map([[row, b]]), () => true, terrain, () => ({ bottom: 0 })).get(b);
  const top = Math.max(...path.filter((_, i) => i % 3 === 1));
  for (let i = 0; i < path.length; i += 3) {
    if (path[i + 1] !== top) continue;
    const above = base + top - terrain.elevationAt(path[i], -path[i + 2]) - .31;
    assert.ok(above > .02 && above < .14, "step onto brick " + above);
  }
});

test("The fitted street and yard trees clear the packed houses at all three distances", async () => {
  const read = name => JSON.parse(gunzipSync(readFileSync(new URL("walk/" + name + ".json.gz", root))));
  const inv = read("tree-inventory"), shapes = read("tree-shapes"), yards = read("yard-trees");
  const points = inv.records.map(r => r.slice(0, 3));
  addExtraTrees(points, inv, shapes, [...extra.trees, ...yardTrees(yards)]);
  const { B, streets } = await localCity();
  // The yard layer has a 16 ft plant in the walk at 17 Cogswell.
  // The source must survive the adjustment and the shifted plant must
  // still resolve to its own card. Reject missing or changed inputs.
  const plant = 46725, original = inv.records[plant], oldShape = shapes.rows[plant];
  const saved = structuredClone(original), point = points[plant], data = { ...streets, trees: points };
  fitCogswellBed(inv, shapes, yards, { ...data, parking: [] }, B);
  fitCogswellBed(inv, shapes, yards, data, []);
  fitCogswellBed(inv, shapes, { ...yards, sha256: "" }, data, B);
  assert.equal(points[plant], point);
  assert.equal(inv.records[plant], original);
  assert.equal(shapes.rows[plant], oldShape);
  fitCogswellBed(inv, shapes, yards, data, B);
  assert.deepEqual(original, saved);
  assert.deepEqual(point, [-36082, 47708, 3.6]);
  assert.equal(oldShape[1], 16);
  assert.equal(inv.records[plant][6], original[6]);
  assert.deepEqual(points[plant], [-36099, 47674, 3.6]);
  assert.equal(treeIndex(points, inv).get(points[plant])[1], plant);
  const source = treeShapes(inv, shapes), ids = [4618, 37058, 37061, 37062, 39814, 39816, 42496, 42499, 43146, 43182, 43183, 46114, 46720, 46725, 48119, 48125, 48126, 48524,
    50947, 51073, 51084, 51086, 51117, 51508, 51511, 51513, 51628, 51631, 51643, 51689, 52081, 52082, 52083, 53178, 53229,
    53631, 53634, 53636, 53639, 53640, 53641, 53642, 53646, 53649, 53651, 53881, 53882, 53884, 53885,
    54182, 54847, 55399, 55400, 55404, 55407, 58012, 58013, 58015];
  const before = structuredClone(ids.map(source)), fitted = courtTree(inv, yards, source);
  assert.deepEqual(ids.map(source), before);
  const linden = inv.records[4618];
  for (const changed of [linden.with(0, linden[0] + 1), linden.with(5, 6453)]) {
    const other = { ...inv, records: inv.records.with(4618, changed) };
    assert.deepEqual(courtTree(other, yards, source)(4618), source(4618));
  }
  for (const i of ids) {
    if (i === 46725) {
      assert.equal(source(i).row[1], 7);
      continue;
    }
    assert.equal(fitted(i).row[1], source(i).row[1]);
    if ([53631, 53634, 53636, 53639, 53640, 53641, 53646, 53881, 53882, 53884, 53885].includes(i)) {
      const tree = fitted(i);
      assert.equal(tree.variant, i === 53641 ? "decatur-valentine" : i < 53881 ? "valentine" : "maple-rear");
      const limits = { 53634: 2, 53636: 3, 53639: 3, 53640: 2, 53641: 2 };
      assert.equal(tree.facade.length, limits[i] ?? 1);
      for (const [east, north, d, z] of tree.facade) {
        assert.ok(Math.abs(Math.hypot(east, north) - 1) < .00001);
        assert.ok(d >= 1.4 && d <= 28.35 && z >= (i === 53640 ? 6 : 9) && z <= 31);
      }
      if (i === 53641) assert.deepEqual(tree.near.slice(0, 8), [30,30,16,14,32,26,35,29]);
      else assert.equal(tree.near, undefined);
      const stale = { ...source(i), row: source(i).row.with(0, 1) };
      assert.equal(courtTree(inv, yards, j => j === i ? stale : source(j))(i), stale);
    } else if ([37058, 37061, 37062, 39814, 39816, 46114, 50947, 51084, 51086, 51117, 51508, 51511, 51513, 51643, 52081, 52082, 52083, 53178, 53229,
        54182, 54847, 55399, 55400, 55404, 55407, 58012, 58013, 58015].includes(i)) {
      const [[east, north, gap, height]] = fitted(i).facade;
      assert.ok(Math.abs(Math.hypot(east, north) - 1) < .00001);
      if (i === 37061) assert.deepEqual([gap, height], [8.12, 14.7]);
      else if (i === 46114) assert.deepEqual([gap, height], [9.76, 14]);
      else if (i === 39814) assert.deepEqual([gap, height], [13.62, 12.1]);
      else if (i === 39816) assert.deepEqual([gap, height], [16.8, 12]);
      else if (i === 51513) assert.deepEqual([gap, height], [7.14, 36.8]);
      else if (i === 54847) assert.deepEqual([gap, height], [8.06, 7]);
      else if (i === 53229) assert.deepEqual([gap, height], [3.3, 22]);
      else if (i === 54182) assert.deepEqual([gap, height], [7.73, 11]);
      else if ([55399, 55400, 55404, 55407].includes(i)) {
        assert.equal(fitted(i).variant, i === 55407 ? "amory-drive" : "amory-yard");
        assert.ok(gap > 3 && gap < 7.35 && height >= 21);
      }
      else assert.ok(gap > 8 && height >= 16);
      assert.equal(fitted(i).near, undefined);
      const stale = { ...source(i), row: source(i).row.with(0, 1) };
      assert.equal(courtTree(inv, yards, j => j === i ? stale : source(j))(i), stale);
      const other = { ...source(i), facade: [[1, 0, 4, 8]] };
      assert.equal(courtTree(inv, yards, j => j === i ? other : source(j))(i), other);
    } else assert.equal(fitted(i).near.length, 16);
    const changed = { ...source(i), near: [1] };
    assert.equal(courtTree(inv, yards, j => j === i ? changed : source(j))(i), changed);
  }

  const terrain = createTerrain(JSON.parse(readFileSync(new URL("data/terrain.json", root))));
  const byRow = new Map([216, 368, 655, 775, 782, 825, 1295, 2542, 3811, 3887, 3924, 4162, 4355, 4413, 4439, 4815, 5062, 5153, 5571, 5644,
    ...bellis, ...cogswell, 18080, 18081, 18099, 18100, 18101, 18102]
    .map(row => [row, [index.rows[row].id, , "BLDG", , row]]));
  const seats = houseSeats(byRow, () => true, terrain, () => ({ bottom: 0 }));
  // The branches can block a walker well before reaching the wall.
  // Align a 6.5 ft high box with each approach slab.
  const paths = [];
  for (const row of [18101, 18102, 18068, 216, 4815]) {
    const paving = { add(b, faces, site, { landing, pavers, patio, gravel }) {
      if (row === 216) {
        const { X, Y, u, v } = gravel.frame, base = seats.get(b).base;
        const local = p => new Vector3((p.x-X)*v - (p.y-Y)*u, (p.x-X)*u + (p.y-Y)*v, p.z-base);
        const foot = new Box3(new Vector3(19.9, -15.47, 0), new Vector3(27.9, -12.19, 7));
        paths.push(tri => foot.intersectsTriangle(new Triangle(local(tri.a), local(tri.b), local(tri.c))));
      }
      landing ??= pavers[0] ?? patio;
      const [[x, y], [x1, y1]] = landing, angle = Math.atan2(y1 - y, x1 - x);
      const c = Math.cos(angle), s = Math.sin(angle);
      const local = p => new Vector3((p.x - x)*c + (p.y - y)*s, (p.y - y)*c - (p.x - x)*s, p.z);
      const corridor = new Box3().setFromPoints(landing.map(([u, v]) =>
        local(new Vector3(u, v, terrain.elevationAt(u, v) + pathHeight))));
      corridor.max.z += 6.5;
      paths.push(tri => corridor.intersectsTriangle(new Triangle(local(tri.a), local(tri.b), local(tri.c))));
    } };
    measuredApproach(byRow.get(row), { paving, shrubs: [] });
  }
  assert.equal(paths.length, 6);
  // Search only the house faces in the same 5 ft grid cells as a leaf
  // or branch. Test both directions, including tips that pierce an eave.
  // The former garage uses the ordinary site elevation without a stair adjustment.
  const fayerweather = B.find(b => b[4] === 1653);
  byRow.set(1653, fayerweather);
  seats.set(fayerweather, buildingSite(fayerweather, terrain, streets));
  const grid = new Map(), box = new Box3(), ray = new Ray(), hit = new Vector3();
  function cells(tri, visit) {
    box.setFromPoints([tri.a, tri.b, tri.c]);
    for (let x = Math.floor(box.min.x / 5); x <= Math.floor(box.max.x / 5); x++) {
      for (let y = Math.floor(box.min.y / 5); y <= Math.floor(box.max.y / 5); y++) visit(x + "," + y);
    }
  }
  for (const [row, b] of byRow) {
    const detail = readDetail(bytes(row), index.rows[row]), z = seats.get(b).base;
    for (const group of detail.groups) for (const face of group.faces) {
      const tri = new Triangle(...face.map(([x, y, h]) => new Vector3(x, y, h + z)));
      const bounds = new Box3().setFromPoints([tri.a, tri.b, tri.c]);
      cells(tri, key => {
        if (!grid.has(key)) grid.set(key, []);
        grid.get(key).push({ row, tri, bounds });
      });
    }
  }
  function cuts(p, q, face) {
    ray.origin.copy(p);
    ray.direction.subVectors(q, p).normalize();
    return ray.intersectTriangle(face.a, face.b, face.c, false, hit) && p.distanceToSquared(hit) <= p.distanceToSquared(q);
  }
  const crosses = (a, b) => cuts(a.a, a.b, b) || cuts(a.b, a.c, b) || cuts(a.c, a.a, b);
  for (const i of ids) {
    const [x, y] = points[i].map(v => v / 10), z = terrain.elevationAt(x, y);
    for (const level of [0, 1, 2]) {
      const { wood, leaves } = generateTrees({ Vector3 }, [[x, -y, 11, level === 2, "", i, fitted(i), level]], 0, true, true);
      for (const { pos, ix } of [wood, leaves]) {
        const at = j => new Vector3(pos[3*j], -pos[3*j + 2], pos[3*j + 1] + z);
        for (let j = 0; j < ix.length; j += 3) {
          const tree = new Triangle(at(ix[j]), at(ix[j + 1]), at(ix[j + 2]));
          if (paths.some(blocked => blocked(tree)))
            assert.fail("An approach is blocked by tree " + i + " at level " + level);
          cells(tree, key => {
            for (const { row, tri, bounds } of grid.get(key) ?? []) {
              if (bounds.intersectsBox(box) && (crosses(tree, tri) || crosses(tri, tree)))
                assert.fail("Tree " + i + " at level " + level + " intersects " + row);
            }
          });
        }
      }
    }
  }
});

test("Only the fitted crowns change, clearing 15 and its approach even at a distance", async () => {
  const read = name => JSON.parse(gunzipSync(readFileSync(new URL("walk/" + name + ".json.gz", root))));
  const inv = read("tree-inventory"), shapes = read("tree-shapes"), yards = read("yard-trees");
  const points = inv.records.map(r => r.slice(0, 3));
  addExtraTrees(points, inv, shapes, [...extra.trees, ...yardTrees(yards)]);
  const i = 39981, shape = treeShapes(inv, shapes), old = structuredClone(shape(i));
  const fitted = courtTree(inv, yards, shape);
  assert.deepEqual(shape(i), old);
  assert.equal(courtTree(inv, { ...yards, sha256: "changed" }, shape), shape);
  const changed = [];
  for (let j = 0; j < points.length; j++)
    if (shape(j)?.row !== fitted(j)?.row || shape(j)?.near !== fitted(j)?.near || shape(j)?.facade !== fitted(j)?.facade)
      changed.push(j);
  assert.deepEqual(changed, [4618, 37058, 37061, 37062, 39814, 39816, i, 42496, 42499, 43146, 43182, 43183, 46114, 46720, 48119, 48125, 48126, 48524,
    50947, 51073, 51084, 51086, 51117, 51508, 51511, 51513, 51628, 51631, 51643, 51689, 52081, 52082, 52083, 53178, 53229,
    53631, 53634, 53636, 53639, 53640, 53641, 53642, 53646, 53649, 53651, 53881, 53882, 53884, 53885,
    54182, 54847, 55399, 55400, 55404, 55407, 58012, 58013, 58015]);

  // Build both ways with independent caches. A switch to Geometry and
  // back must match a fresh visit, even though both trees share a seed.
  const { treeBuffers: reverse } = await import("./tree-mesh.mjs?reverse");
  for (const j of changed) {
    if (fitted(j).facade) {
      // The wall limit is applied after the cached skeleton is drawn.
      const [x, y] = points[j].map(v => v / 10);
      const draw = get => generateTrees({ Vector3 }, [[x, -y, 11, false, "", j, get(j), 0]], 0, true, true);
      const plain = draw(shape), illustrated = draw(fitted);
      assert(!isDeepStrictEqual(plain.leaves.pos, illustrated.leaves.pos), "expected a distinct crown at " + j);
      assert.deepEqual(draw(shape), plain);
      assert.deepEqual(draw(fitted), illustrated);
      continue;
    }
    const raw = toItem(0, 0, shape(j)), drawn = toItem(0, 0, fitted(j));
    const plain = treeBuffers([raw]), illustrated = reverse([drawn]);
    assert(!isDeepStrictEqual(plain, illustrated), "expected a distinct crown at " + j);
    assert(isDeepStrictEqual(treeBuffers([drawn]), illustrated), "switch to Illustrated at " + j);
    assert(isDeepStrictEqual(reverse([raw]), plain), "switch to Geometry at " + j);
  }

  const [east, north] = points[i].map(x => x / 10);
  const row = 18199, entry = index.rows[row], b = [entry.id, , "BLDG", , row];
  const terrain = createTerrain(JSON.parse(readFileSync(new URL("data/terrain.json", root))));
  const { base } = houseSeats(new Map([[row, b]]), () => true, terrain, () => ({ bottom: 0 })).get(b);
  const grade = terrain.elevationAt(east, north) - base;
  const { frame } = JSON.parse(readFileSync(new URL("building-models/specs/18199.json", root)));
  const a = frame.x_axis_deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
  // Clip the full triangles. A wide leaf can cut through both roof pitches
  // even when none of its corners land inside the building.
  function inside(poly, x0, x1, y0, y1) {
    for (const [axis, edge, sign] of [[0,x0,1], [0,x1,-1], [1,y0,1], [1,y1,-1]]) {
      if (!poly.length) break;
      poly = clip(poly, axis, edge, sign);
    }
    return poly;
  }
  for (const level of [0, 1, 2]) {
    const { wood, leaves } = generateTrees({ Vector3 }, [[east, -north, 11, level === 2, "", i, fitted(i), level]], 0, true, true);
    for (const { pos, ix } of [wood, leaves]) {
      const local = [];
      for (let j = 0; j < pos.length; j += 3) {
        const x = pos[j] - entry.origin[0], y = -pos[j + 2] - entry.origin[1];
        local.push([x*c+y*s, y*c-x*s, pos[j+1]+grade]);
      }
      for (let j = 0; j < ix.length; j += 3) {
        const face = [local[ix[j]], local[ix[j+1]], local[ix[j+2]]];
        assert.ok(inside(face, -12.8, -3.5, -27.59, -20.74).every(p => p[2] > 12.85));
        const gable = inside(face, -4.31, 29.65, -39.7, -19.48);
        if (!gable.length) continue;
        for (const side of [-1, 1]) {
          const half = clip(gable, 1, -28.79, side);
          assert.ok(half.every(([x,y,z]) => z > (side < 0 ? 51.25 - .001*x + .82*y : 4.95 + .001*x - .788*y)));
        }
      }
    }
  }
});

test("The building panel separates measured openings from Walk's estimates", () => {
  const b = [id, , , , +row];
  assert.match(modelNote(b, true), /Street details use photo measurements/);
  assert.match(modelNote(b, true), /Hidden openings.*estimates/);
  assert.doesNotMatch(modelNote(b, true), /Walk estimates/);
  assert.match(modelNote(b), /Walk estimates the openings/);
});

test("a broken corner index rejects the entire drawing before it can replace a house", () => {
  const data = sample.data.slice(0), { entry } = sample;
  new Uint32Array(data, Math.ceil(entry.vertices * 6 / 4) * 4, 1)[0] = entry.vertices;
  assert.throws(() => readDetail(data, entry), /index/);
});

test("measured paint keeps winding, UVs, tint and selection through overlapping blocks", () => {
  const { data, entry } = sample;
  const detail = readDetail(data, entry);
  const batch = { mat: { uuid: "m" }, extend() {} };
  const surfaces = Object.fromEntries(["wall", "roof", "brick", "paint"].map((k) => [k, { batch, tint: [1, 1, 1] }]));
  const linear = () => [.24, .32, .86];
  function draw(group, previous) {
    let painted;
    drawDetail(detail, +row, {
      surfaces, group, previous, linear, pane() {},
      paintMesh(list, owner) {
        assert.equal(owner, +row);
        painted = list;
      },
    });
    return painted;
  }
  const a = {}, b = {}, c = {};
  const first = draw(a);
  const points = detail.groups.flatMap(({ faces }) => faces).filter((_, i) => i !== 1).flat();
  // The first triangle is joinery. The horizontal cap in the wall group
  // also belongs to the painted batch, in source order.
  assert.deepEqual(first.xyz, new Float32Array(points.flatMap(([x, y, z]) => [x, z, -y])));
  assert.deepEqual(first.uv, new Float32Array(points.flatMap(([x, y]) => [x / 8, y / 8])));
  assert.deepEqual(first.cols, new Float32Array(points.flatMap(([, , z]) => linear().map(v => v * wallTone(z)))));
  assert.equal(draw(b, a), first);
  assert.equal(draw(c, b), first);
  assert.notEqual(draw({}, {}), first, "do not pin an expanded mesh to its downloaded source");
  surfaces.wall.tint = [.5, 1, 1];
  assert.notEqual(draw({}, c), first, "a finish change replaces the prepared data");
});

test("an interrupted paint pass never publishes partial arrays", () => {
  const { data, entry } = sample;
  const detail = readDetail(data, entry);
  const group = {}, work = detail.groups[0];
  const count = 5000;
  const indices = new Uint32Array(count * 3);
  for (let i = 0; i < count; i++) indices.set(work.indices, i * 3);
  detail.groups = [{ kind: "paint", paint: work.paint, indices }];
  detail.triangles = count;
  let painted;
  const options = {
    group, surfaces: { paint: { batch: { mat: { uuid: "paint" } } } },
    linear: () => [1, 1, 1], pane() {}, paintMesh(list) { painted = list; },
  };
  const steps = drawDetailSteps(detail, +row, options);
  assert.equal(steps.next().done, false);
  steps.return();
  assert.equal(painted, undefined);
  drawDetail(detail, +row, options);
  assert.equal(painted.xyz.length, count * 9);
});

test("only the Sacramento Street mansards are shingled on their steep sides, and their upright edges stay painted", () => {
  const s = index.scale ?? 200;
  // A side rising 7 in 1, as at 20 Sacramento St, and an upright fascia below it.
  const shape = new Int16Array([[0, 0, 10], [0, 20, 10], [1, 20, 17], [0, 0, 9], [0, 20, 9]].flat().map((v) => v * s));
  const corners = new Uint32Array([0, 1, 2, 3, 4, 1]);
  const start = Math.ceil(shape.byteLength / 4) * 4, data = new Uint8Array(start + corners.byteLength);
  data.set(new Uint8Array(shape.buffer));
  data.set(new Uint8Array(corners.buffer), start);
  const steep = (entry) => {
    const detail = readDetail(data.buffer, { bytes: data.length, origin: [0, 0], vertices: 5, panes: 0, groups: [["roof", "#66686b", 2]], ...entry });
    const drawn = {}, batch = (name) => ({ extend: (list) => { drawn[name] = list.xyz.length / 9; }, mat: { uuid: name } });
    const surfaces = Object.fromEntries(["roof", "wall", "brick", "paint"].map((k) => [k, { batch: batch(k), tint: [1, 1, 1] }]));
    drawDetail(detail, 0, { surfaces, linear: () => [1, 1, 1], pane() {} });
    return drawn;
  };
  const { file, id } = index.rows[10350];
  assert.deepEqual(steep({ file, id }), { roof: 1, paint: 1 });
  // Another building, or a repacked file, keeps the usual limit.
  assert.deepEqual(steep({ file, id: "other" }), { paint: 2 });
  assert.deepEqual(steep({ file: "10350.bin?v=other", id }), { paint: 2 });
  for (const row of [10350, 10490, 10493]) {
    const f = readFileSync(new URL(`walk/house-details/${row}.bin`, root));
    const { groups } = readDetail(f.buffer.slice(f.byteOffset, f.byteOffset + f.length), index.rows[row]);
    assert.equal(groups.filter((g) => g.steepest === .05).length, 1);
  }
});

test("the balustrade at 20 Sacramento St replaces the two City fences on the same line", () => {
  const { fences, walls } = JSON.parse(gunzipSync(readFileSync(new URL("walk/ancillaries.json.gz", root))));
  const hidden = [...fences, ...walls].filter(([id, kind, , path]) => modeledFence(id, kind, path));
  assert.deepEqual(hidden.map(([id]) => id).sort((a, b) => a - b), [12121, 13605]);
  const [a, b, c, d] = index.rows[10350].bbox;
  for (const [, , , path] of hidden) for (let i = 0; i < path.length; i += 2) {
    const x = path[i] / 10, y = path[i + 1] / 10;
    assert.ok(x > a - 1 && x < c + 1 && y > b - 1 && y < d + 1);
  }
  assert.ok(!modeledFence(12121, "FENCE", [0, 0, 10, 10]));
});
