import { station } from "./avenue-subway.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { gunzipSync } from "node:zlib";
import * as T from "three";
import { avenueTransit } from "./avenue-transit.mjs";
import transit from "../walk/avenue-transit.json" with { type: "json" };
import { dispose } from "./dispose.js";

const file = (name) => readFileSync(new URL("../" + name, import.meta.url));
const digest = (b) => createHash("sha256").update(b).digest("hex");
const streets = gunzipSync(file("walk/streets.json.gz"));
const wall = JSON.parse(streets);

function contains(poly, x, y) {
  let inside = false;
  for (const r of poly) {
    for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
      if (
        r[i + 1] > y !== r[j + 1] > y &&
        x < r[i] + ((r[j] - r[i]) * (y - r[i + 1])) / (r[j + 1] - r[i + 1])
      )
        inside = !inside;
    }
  }
  return inside;
}

test("surface stops follow the feed, avoid the plaza and leave a walking strip", () => {
  assert.equal(digest(streets), transit.streets);
  for (const [key, path] of [
    ["routes", "data/bus-routes.json"],
    ["sites", "walk/sites.dat"],
    ["life", "walk/avenue-life.json"],
  ])
    assert.equal(digest(file(path)), transit[key]);
  const stops = new Map(JSON.parse(file("data/bus-routes.json")).stops.map((s) => [s.id, s]));
  const seen = new Set();
  assert.equal(transit.poles.length, 38);
  for (const [id, x, y, yaw, routes] of transit.poles) {
    assert(!seen.has(id));
    seen.add(id);
    const s = stops.get(id);
    assert.match(s.name, /^(77 |84 )?Massachusetts Ave/);
    assert.deepEqual(routes, s.routes);
    assert(Math.hypot(x - s.point[0], y - s.point[1]) <= 23);
    assert(Math.hypot(x - 2250, y + 4600) >= 335);
    for (const dist of [0, 2.9]) {
      const a = 10 * (x - dist * Math.sin(yaw)),
        b = 10 * (y + dist * Math.cos(yaw));
      assert(wall.walks.some((p) => contains(p, a, b)) || wall.islands.some((p) => contains(p, a, b)), id);
      assert(!wall.roads.some((p) => contains(p, a, b)), id);
    }
  }
  for (const id of ["102", "72", "108", "76121", "76122", "76123", "76129"]) assert(!seen.has(id));
  assert(seen.has("75") && seen.has("97") && seen.has("23151"));
});

test("roof geometry stays independent of stop IDs, heights and changes at Central", () => {
  const rows = new Set();
  assert.equal(transit.roofs.length, 22);
  for (const [id, x, y, yaw, w, d, h] of transit.roofs) {
    assert(!rows.has(id));
    rows.add(id);
    assert(Math.hypot(x - 2250, y + 4600) >= 335);
    assert([x, y, yaw, w, d, h].every(Number.isFinite));
    assert(w > d && d >= 4 && w <= 28);
    assert(h >= 7 || (h === 0 && [66, 67].includes(id)));
  }
  assert.deepEqual(
    [...rows].filter((k) => [2, 4, 13, 20, 21, 23, 44].includes(k)),
    [2, 4, 44],
  );
});

test("station furniture batches reload, scale down for phones and dispose", () => {
  const counts = [];
  for (const mobile of [false, true, false]) {
    const group = new T.Group();
    avenueTransit(group, {}, -1991, 3661, {}, mobile);
    assert.equal(group.children.length, 2);
    let releases = 0;
    for (const m of group.children) {
      assert(m.instanceMatrix.array.every(Number.isFinite));
      m.geometry.addEventListener("dispose", () => releases++);
      m.material.addEventListener("dispose", () => releases++);
    }
    counts.push(group.children[0].count);
    dispose(group);
    assert.equal(releases, 4);
  }
  assert.equal(counts[0], counts[2]);
  assert(counts[0] > counts[1]);
  const g = new T.Group();
  avenueTransit(g, {}, 2250, -4600, {}, false);
  assert.equal(g.children.length, 0);
});

test("mapped station details load locally and leave the building pick table unchanged", () => {
  for (const [x, y, title, glazing] of [
    [-1991, 3730, "Porter", true],
    [-1850, -1420, "Harvard", true],
    [2220, -4580, "Central", false],
  ]) {
    const snapshots = [];
    for (const mobile of [false, true, false]) {
      const group = new T.Group();
      station(group, x, y, mobile);
      const mesh = group.children.find((m) => m.name === "Red Line · station structures");
      assert(mesh, title);
      assert.equal(
        group.children.some((m) => m.name.endsWith("glazing")),
        glazing,
      );
      assert(group.children.length <= 3);
      for (const m of group.children) {
        assert(!m.userData.rows && !m.userData.instances);
        assert(m.geometry.attributes.position.array.every(Number.isFinite));
        assert(!m.instanceMatrix || m.instanceMatrix.array.every(Number.isFinite));
        if (m.instanceMatrix) {
          const matrix = new T.Matrix4();
          for (let i = 0; i < m.count; i++) {
            m.getMatrixAt(i, matrix);
            assert(matrix.determinant() > 0, title);
            assert(Math.hypot(matrix.elements[12] - x, matrix.elements[14] + y) < 550);
          }
        }
      }
      snapshots.push(digest(mesh.instanceMatrix.array));
      let released = 0;
      for (const m of group.children) m.material.addEventListener("dispose", () => released++);
      dispose(group);
      assert.equal(released, group.children.length);
    }
    assert.equal(snapshots[0], snapshots[2]);
  }
  const group = new T.Group();
  station(group, 4979, -6887);
  assert.equal(group.children.length, 0);
});
