import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import * as T from "three";
import { pavementSections, driveSections } from "./avenue-asphalt.mjs";
import { pavingGrain, pavingPixels } from "./paving-grain.mjs";
import { coverFan, roadCovers, slabAxis } from "./paving-stone.mjs";
import { reidCurbs, reidDeck, reidMarkings } from "./paving-reid.mjs";
import { drawGround } from "./ground.js";
import { buildCourse } from "./circuit-course.mjs";
import loop from "../walk/circuit-route.json" with { type: "json" };
import covers from "../walk/paving-covers.json" with { type: "json" };

const read = (name) => JSON.parse(gunzipSync(readFileSync(new URL("../" + name, import.meta.url))));
const streets = read("walk/streets.json.gz");

test("One reproducible tile has fine stone, sparse seams and filtered mipmaps", () => {
  const map = pavingGrain();
  assert.equal(pavingGrain(), map);
  assert.equal(map.wrapS, T.RepeatWrapping);
  assert.equal(map.wrapT, T.RepeatWrapping);
  assert.equal(map.minFilter, T.LinearMipmapLinearFilter);
  assert.equal(map.generateMipmaps, true);
  assert.equal(map.colorSpace, T.NoColorSpace);
  const { width, height, data } = map.image;
  assert.deepEqual(data, pavingPixels());
  assert.equal(data.byteLength, 4 * width * height);
  assert.ok(data.byteLength <= 1048576);
  let dark = 0,
    bright = 0,
    line = 0;
  for (let i = 0; i < data.length; i += 4) {
    dark += data[i] < 65;
    bright += data[i] > 176;
    line += data[i + 3] > 64;
  }
  const n = width * height;
  assert.ok(dark > 0.04 * n && bright > 0.04 * n);
  assert.ok(line > 0.005 * n && line < 0.05 * n);
});

test("Wheel wear follows finite road links, including reversed and degenerate input", () => {
  const lines = [
    { x: 0, y: 0, u: 1, v: 0, length: 10 }, // closest infinite line but far from the camera
    { x: 83, y: 12, u: 0, v: -1, length: 0 },
    { x: 82, y: 2, u: -1, v: 0, length: 10 },
    { x: 80, y: -2, u: 1, v: 0, length: 11 },
    { x: 81, y: 5, u: 0, v: -1, length: 8 },
  ];
  const packed = pavementSections(lines, 80, 0, 5);
  assert.deepEqual([...packed.slice(0, 12)], [81, -5, 0, 8, 82, -2, -10, -0, 80, 2, 11, -0]);
  assert.ok(packed.every(Number.isFinite));
  // Every shader denominator must remain nonzero, including padding.
  for (let i = 0; i < packed.length; i += 4) assert.ok(Math.hypot(packed[i + 2], packed[i + 3]) > 0.001);
  const sections = driveSections([
    [0, 2],
    [0, 2],
    [60, 2],
    [95, 4],
    [110, 52],
  ]);
  const binding = sections.values;
  sections.update(0, -2);
  const origin = binding.slice();
  sections.update(100, -4);
  assert.equal(binding, sections.values);
  assert.notDeepEqual(binding, origin);
  sections.update(0, -2);
  assert.deepEqual(binding, origin);
});

test("Sidewalk scoring aligns with a rotated walk regardless of winding or duplicate points", () => {
  const corners = [
    [0, 0],
    [40, 30],
    [40, 30],
    [34, 38],
    [-6, 8],
  ];
  const ring = corners.flat(),
    reverse = corners.toReversed().flat();
  Object.freeze(ring);
  const axis = slabAxis(ring);
  assert.equal(slabAxis(ring), axis);
  for (const [x, y] of [axis, slabAxis(reverse)]) {
    assert.ok(Math.abs(x - 0.8) < 1e-10 && Math.abs(y - 0.6) < 1e-10);
  }
  assert.ok(slabAxis([5, 5, 5, 5]).every(Number.isFinite));
});

test("Every illustrated lid matches an active grid manhole by ID and by center", () => {
  const source = new Map();
  for (const row of read("grid/core.json.gz").rows)
    if (row[1] === "wet_manholes" && row[0] === "manhole" && row[4].startsWith("In service."))
      source.set(row[2], row[8][0]);
  const selected = new Set();
  for (const [x, y, id, drive] of covers) {
    assert.deepEqual(source.get(id), [x, y]);
    assert.ok(!selected.has(id) && (drive === 1 || drive === 0));
    selected.add(id);
    for (const [a, b, other] of covers) if (id !== other) assert.ok((a - x) ** 2 + (b - y) ** 2 >= 28 ** 2);
  }
  const drive = [];
  roadCovers((x, y) => drive.push([Math.round(10 * x), Math.round(10 * y)]));
  assert.deepEqual(
    drive,
    covers.filter((r) => r[3]).map((r) => r.slice(0, 2)),
  );
  assert.ok(drive.length > 0 && drive.length < covers.length);
  const [x, y] = covers[0];
  const vertices = [],
    indices = [];
  roadCovers((a, b) => coverFan(a, b, (...p) => vertices.push(p) - 1, indices), x / 10, y / 10, 1);
  assert.equal(indices.length, 96);
  assert.deepEqual(vertices[0], [x / 10, y / 10, 0, 0]);
  for (let i = 0; i < indices.length; i += 3) {
    const [u, v] = vertices[indices[i + 1]].slice(2),
      [s, t] = vertices[indices[i + 2]].slice(2);
    assert.ok(u * t - v * s > 0);
    assert.ok(Math.abs(Math.hypot(u, v) - 1) < 1e-8);
  }
});

function block(x, y, standard, avenue = false, bank = false, circuit = false) {
  const group = new T.Group(),
    mats = {};
  for (const key of ["solid", "pave", "walk", "grass"]) {
    const mat = standard ? new T.MeshStandardMaterial() : new T.MeshLambertMaterial();
    mat.side = T.DoubleSide;
    mats[key] = { mat, w: 5, h: 5 };
  }
  drawGround(group, streets, [], x, y, mats, null, avenue, bank, circuit);
  return group;
}

function sameValues(a, b) {
  assert.equal(a.length, b.length);
  assert.ok(a.every((n, i) => n === b[i]));
}

test("Plain and unrelated ground keep their original geometry and UVs", () => {
  const plain = block(4980, -6887, false),
    unrelated = block(4980, -6887, true);
  const detail = block(4980, -6887, true, true);
  assert.ok(!plain.userData.paved && !unrelated.userData.paved && detail.userData.paved);
  assert.equal(detail.children.length, plain.children.length);
  for (const { name, geometry } of plain.children) {
    const same = unrelated.getObjectByName(name).geometry;
    sameValues(geometry.index.array, same.index.array);
    for (const a in geometry.attributes) sameValues(geometry.attributes[a].array, same.attributes[a].array);
    // Avenue lamp heads have their own model behind the avenue flag.
    if (name === "Street lights") continue;
    const full = detail.getObjectByName(name).geometry;
    if (name === "Curbs, paint and water") {
      assert.ok(full.index.count > geometry.index.count);
      continue;
    }
    sameValues(full.attributes.position.array, geometry.attributes.position.array);
    sameValues(full.index.array, geometry.index.array);
  }
});

test("Every circuit leg and both Walk corridors batch the detail into the existing ground meshes", () => {
  const course = buildCourse(loop);
  const locations = [
    [2187, -4507, true, false, false],
    [-2689, -3130, false, true, false],
    ...course.legs.map(({ s }) => {
      const { x, y } = course.sample(s + 100);
      return [x, y, false, false, true];
    }),
  ];
  for (const [x, y, ...flags] of locations) {
    const group = block(x, y, true, ...flags);
    assert.ok(group.userData.paved);
    // Central Square's measured street has its own paint shader, so it adds one mesh.
    const measured = group.children.filter((m) => m.name.startsWith("Central Square · measured"));
    assert.ok(measured.length <= (flags[0] ? 1 : 0));
    assert.ok(group.children.length - measured.length <= 5);
    const solid = group.getObjectByName("Curbs, paint and water");
    assert.ok(solid);
    for (const { geometry: g } of group.children) {
      assert.equal(g.index.count % 3, 0);
      assert.ok(g.index.array.every((i) => i < g.attributes.position.count));
      assert.equal(g.attributes.uv.count, g.attributes.position.count);
      assert.ok(g.attributes.uv.array.every(Number.isFinite));
      assert.ok(g.attributes.position.array.every(Number.isFinite));
    }
  }
});

test("Circuit deck clears the lower rotary lines while retaining both outside arcs", () => {
  assert.ok(!reidDeck(streets, 2187, -4507) && !reidDeck({ roads: [] }, 329, -8614));
  const deck = reidDeck(streets, 329, -8614);
  assert.deepEqual(deck.slice(0, 2), [-375, -83430]);
  assert.deepEqual(deck.slice(-2), [7083, -88428]);
  const arcs = [];
  for (const i of [3770, 5725]) {
    const line = streets.curbs[i],
      copy = line.slice(),
      runs = reidCurbs(line);
    assert.deepEqual(copy, line);
    assert.equal(runs.length, 2);
    arcs.push(...runs);
  }
  const marking = streets.markings[32062],
    copy = structuredClone(marking);
  const paint = reidMarkings(marking);
  assert.deepEqual(marking, copy);
  assert.equal(paint.length, 2);
  arcs.push(...paint.map((r) => r[0]));
  for (const line of arcs) {
    assert.ok(line.length >= 4);
    for (let i = 0; i < line.length; i += 2) {
      const x = line[i] - 3290,
        y = line[i + 1] + 86144;
      const along = x * 0.803 - y * 0.595,
        across = x * 0.595 + y * 0.803;
      assert.ok(along <= -1459 || along >= 2199 || across >= 275 || across <= -243);
    }
  }
  assert.equal(reidMarkings(streets.markings[0])[0], streets.markings[0]);
  const world = block(329, -8614, true, false, true, true);
  world.updateMatrixWorld();
  const course = buildCourse(loop),
    ray = new T.Raycaster();
  for (let d = 12030; d <= 12410; d += 2) {
    const { x, y } = course.sample(d);
    ray.set(new T.Vector3(x, 2, -y), new T.Vector3(0, -1, 0));
    const hits = ray.intersectObjects(world.children);
    assert.ok(
      hits.length && hits[0].point.y >= -0.001 && hits[0].point.y < 0.1,
      "Check deck at station " + d,
    );
  }
});
