import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { createHash } from "node:crypto";
import * as T from "three";
import { dispose } from "./dispose.js";
import { circuitWest, westHeight, westCanopy, fitWestBuilding } from "./circuit-west.mjs";
import data from "../walk/circuit-west.json" with { type: "json" };
import course from "../walk/circuit-route.json" with { type: "json" };

const unpack = (name) => gunzipSync(readFileSync(new URL("../walk/" + name, import.meta.url)));

test("west shop fronts keep their own trim without changing the Walk building", () => {
  const rows = JSON.parse(unpack("sites.dat")).B;
  for (const row of [10877, 8758, 16996, 10795, 6312]) {
    const b = rows.find((r) => r[4] === row);
    const height = b[1];
    b.business = { kind: "retail" };
    b.housing = true;
    const drawn = fitWestBuilding(b);
    assert.notEqual(drawn, b);
    assert.equal(drawn.business, undefined);
    assert.equal(drawn.housing, false);
    assert.equal(drawn[1], row === 16996 ? 43 : height);
    assert.equal(b.business.kind, "retail");
    assert.equal(b.housing, true);
    assert.equal(b[1], height);
    const changed = Object.assign(b.slice(), b, {0: "new ID"});
    assert.equal(fitWestBuilding(changed), changed);
  }
  const ordinary = rows.find((r) => r[4] === 4213);
  assert.equal(fitWestBuilding(ordinary), ordinary);
  assert.equal(fitWestBuilding(ordinary, 0.44)[1], 0.44);
});

test("private height estimates apply to the pinned fallback shapes only", () => {
  const rows = JSON.parse(unpack("sites.dat")).B;
  const before = JSON.stringify(rows.filter((b) => westHeight(b)));
  assert.deepEqual(
    rows
      .filter((b) => westHeight(b))
      .map((b) => [b[4], westHeight(b)])
      .sort((a, b) => a[0] - b[0]),
    [
      [16652, 25],
      [16953, 43],
      [16954, 47],
      [16996, 43],
    ],
  );
  for (const b of rows.filter((b) => westHeight(b))) {
    assert.equal(westHeight({ ...b, 0: "other" }), null);
    assert.equal(westHeight({ ...b, 4: -1 }), null);
    assert.equal(westHeight({ ...b, 6: ["mesh"] }), null);
  }
  assert.equal(before, JSON.stringify(rows.filter((b) => westHeight(b))));
});

test("inventory is pinned, unique and includes the parkway and all fifteen controlled junctions", () => {
  assert.equal(createHash("sha256").update(unpack("streets.json.gz")).digest("hex"), data.streets);
  const keys = new Set(data.fixtures.map(([k, x, y]) => [k, x, y].join()));
  assert.equal(keys.size, 610);
  assert.equal(keys.size, data.fixtures.length);
  assert.equal(data.lamps.length, 78);
  assert.equal(data.paint.length, 54);
  const heads = data.fixtures.filter((r) => r[0] === "signal");
  assert.equal(heads.length, 52);
  assert.equal(new Set(heads.map((r) => r[3][0])).size, 15);
  for (const [, x, y, [, e, n, a, , street]] of heads) {
    assert(Math.hypot(x - e, y - n) <= 471);
    assert(Number.isFinite(a) && street.length);
  }
});

function run(x, y, mobile = false, along = false) {
  const g = new T.Group();
  circuitWest(g, x, y, mobile, along);
  const meshes = [];
  g.traverse((m) => {
    if (!m.isInstancedMesh) return;
    assert(m.instanceMatrix.array.every(Number.isFinite));
    assert(m.instanceColor.array.every(Number.isFinite));
    meshes.push([m.name, m.count]);
  });
  dispose(g);
  return meshes;
}

test("compact instancing survives the return leg and stays local to the driver", () => {
  const before = JSON.stringify(data);
  const path = course.points;
  const i = path.findIndex((p) => p[0] < -6000 && p[1] < -1500);
  assert(i > 0);
  for (let j = i; j < path.length; j += 5) {
    for (const mobile of [false, true]) {
      const meshes = run(...path[j].slice(0, 2), mobile);
      assert(meshes.length <= 7);
      assert(meshes.length > 0);
    }
  }
  assert.deepEqual(run(5800, -7600), []);
  assert.deepEqual(run(-1098, -2516), run(-1098, -2516));
  const n = (along) => run(-1915, -1420, false, along).reduce((a, [, n]) => a + n, 0);
  assert(n(true) < n(false));
  assert.equal(before, JSON.stringify(data));
});

test("fresh pond crown strips are deterministic, culled and off the fitted racing line", () => {
  const out = [];
  const flora = { tree: (...p) => out.push(p) };
  westCanopy(flora, 300, -4510);
  assert.equal(out.length, 0);
  westCanopy(flora, -8130, 2270);
  assert(out.length > 10);
  for (const [x, z, dbh] of out) {
    assert(dbh > 0 && Math.hypot(x + 8130, z + 2270) < 660);
  }
  let min = Infinity;
  for (const [e, n] of data.canopy) {
    for (let j = 1; j < course.points.length; j++) {
      const [a, b] = course.points[j - 1],
        dx = course.points[j][0] - a,
        dy = course.points[j][1] - b;
      const t = Math.min(1, Math.max(0, ((e - a) * dx + (n - b) * dy) / (dx * dx + dy * dy || 1)));
      min = Math.min(min, Math.hypot(e - a - dx * t, n - b - dy * t));
    }
  }
  assert(min > 10);
});
