import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import test from "node:test";
import { isDeepStrictEqual } from "node:util";
import { gunzipSync } from "node:zlib";
import { Box3, Group, MeshBasicMaterial, Ray, Triangle, Vector3 } from "three";
import index from "../walk/house-details/index.json" with { type: "json" };
import houses from "../walk/house-models/index.json" with { type: "json" };
import { courtPaving, courtTree, detailFor, detailsNear, drawDetail, drawDetailSteps, houseCourt, houseSeats, isMeasured, measuredApproach, readDetail } from "./house-details.mjs";
import { createNavigator } from "./navigation.mjs";
import { createWalls, rejoin } from "./roam.mjs";
import { insidePolygon } from "./footprint.mjs";
import { localCity } from "./homes/select.mjs";
import { paths } from "./homes/paths.mjs";
import { pathHeight } from "./homes/grade.mjs";
import { addExtraTrees, yardTrees } from "./tree-records.mjs";
import { toItem, treeBuffers, treeShapes } from "./tree-mesh.mjs";
import { generateTrees } from "./green.js";
import { clip } from "./homes/neighbors.mjs";
import extra from "../tree-models/extra-trees.json" with { type: "json" };
import { createTerrain } from "./terrain.js";
import { wallTone } from "./building-geometry.mjs";
import { modelNote } from "./house-models.mjs";

const root = new URL("../", import.meta.url);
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

test("Every measured house is complete and sits on its packed shape", () => {
  assert.deepEqual(readdirSync(new URL("walk/house-details/", root)).sort(), [...rows.map(([r]) => r + ".bin"), "index.json"].sort());
  for (const [row, entry] of rows) {
    assert.equal(entry.id, houses.rows[row]?.[0], row);
    const { groups, panes } = readDetail(bytes(row), entry), [a, b, c, d] = entry.bbox;
    for (const { kind, paint, faces } of groups) {
      assert.ok(["wall", "roof", "brick", "paint"].includes(kind));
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

test("The stair mouths meet Walk's grade at both ends of the bottom tread", () => {
  const terrain = createTerrain(JSON.parse(readFileSync(new URL("data/terrain.json", root))));
  terrain.enabled = true;
  const targets = [18042, 18078, 18101, 18107, 18112, 18185, 18199, 18226];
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
        const rise = base + top - terrain.elevationAt(X, Y) - (row === 18199 || row === 18101 ? .31 : row === 18078 ? pathHeight : 0);
        const expected = (flight.z - top) / (flight.count - 1);
        assert.ok(rise > .25 && rise < .8 && Math.abs(rise - expected) < .22, row + " bottom rise " + rise);
      }
    }
  }
  assert.equal(flights, 13);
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
  const byRow = new Map([18078, 18079].map(row => [row, B.find(b => b[4] === row)]));
  const seats = houseSeats(byRow, () => true, terrain, () => ({ bottom: 0 }));
  const parking = streets.parking.slice();
  parking[920] = structuredClone(parking[920]);
  parking[920][0][30]++;
  const offsets = [];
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
    assert.deepEqual(counts, row === 18078 ? [5, 3, 1, 7] : [0, 5, 4, 0]);
    const [{ position, pavingType }, shrubs] = approach(b);
    assert.equal(position.count, row === 18078 ? 8 : 7);
    assert.deepEqual(Array.from(pavingType.array), Array(position.count).fill(2));
    assert.equal(shrubs, row === 18079 ? 3 : 0);
    assert.deepEqual(approach(b, { ...streets, parking }), [undefined, 0]);
    assert.deepEqual(approach(["changed", ...b.slice(1)]), [undefined, 0]);
  }
  assert.ok(Math.abs(offsets[1] - offsets[0]) < .0001);
});

test("The two court views face their own footprints and can return to Pemberton Street", async () => {
  const { streets, B } = await localCity();
  const nav = createNavigator(streets.paths), walls = createWalls(B);
  const links = B.filter(b => houseCourt(b, streets));
  assert.deepEqual(links.map(b => b[4]).sort(), [18078, 18079]);
  for (const b of links) {
    assert.equal(houseCourt(b, { ...streets, parking: [] }), undefined);
    assert.equal(houseCourt(["changed", ...b.slice(1)], streets), undefined);
    const [x, y, e, n, sx, sy] = houseCourt(b, streets);
    for (const dx of [-2, 0, 2]) for (const dy of [-2, 0, 2])
      assert.ok(insidePolygon(streets.parking[920], 10 * (x + dx), 10 * (y + dy)));
    assert.ok(!walls.inside(x, y) && b[3].some(r => insidePolygon(r, 10 * e, 10 * n)));
    const road = nav.sample(nav.nearest(sx, sy, { dx: e - x, dy: n - y }));
    assert.equal(road.name, "Pemberton St");
    assert.equal(walls.reach(x, y, road.x - x, road.y - y), 1);
    for (const stride of [.25, 12]) {
      let foot = [x, y];
      for (let i = 0; foot && i * stride < 105; i++) {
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

test("Porter trees clear the packed walls, eaves and hoods at all three distances", () => {
  const read = name => JSON.parse(gunzipSync(readFileSync(new URL("walk/" + name + ".json.gz", root))));
  const inv = read("tree-inventory"), shapes = read("tree-shapes"), yards = read("yard-trees");
  const points = inv.records.map(r => r.slice(0, 3));
  addExtraTrees(points, inv, shapes, [...extra.trees, ...yardTrees(yards)]);
  const source = treeShapes(inv, shapes), ids = [48119, 48125, 48126, 48524];
  const before = structuredClone(ids.map(source)), fitted = courtTree(inv, yards, source);
  assert.deepEqual(ids.map(source), before);
  for (const i of ids) {
    assert.equal(fitted(i).row[1], source(i).row[1]);
    assert.equal(fitted(i).near.length, 16);
    const changed = { ...source(i), near: [1] };
    assert.equal(courtTree(inv, yards, j => j === i ? changed : source(j))(i), changed);
  }

  const terrain = createTerrain(JSON.parse(readFileSync(new URL("data/terrain.json", root))));
  const byRow = new Map([18099, 18100, 18101, 18102].map(row => [row, [index.rows[row].id, , "BLDG", , row]]));
  const seats = houseSeats(byRow, () => true, terrain, () => ({ bottom: 0 }));
  // The branches can block a walker well before reaching the wall.
  // Align a 6.5 ft high box with each of the two approach slabs.
  const paths = [];
  for (const row of [18101, 18102]) {
    const paving = { add(b, faces, site, { landing }) {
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
  assert.equal(paths.length, 2);
  // Search only the house faces in the same 5 ft grid cells as a leaf
  // or branch. Test both directions, including tips that pierce an eave.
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
          if (i === 48524 && paths.some(blocked => blocked(tree)))
            assert.fail("A Porter approach is blocked at level " + level);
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

test("Only the fitted supplemental crowns change, clearing 15 and its approach even at a distance", async () => {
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
    if (shape(j)?.row !== fitted(j)?.row || shape(j)?.near !== fitted(j)?.near) changed.push(j);
  assert.deepEqual(changed, [i, 48119, 48125, 48126, 48524]);

  // Build both ways with independent caches. A switch to Geometry and
  // back must match a fresh visit, even though both trees share a seed.
  const { treeBuffers: reverse } = await import("./tree-mesh.mjs?reverse");
  for (const j of changed) {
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
