import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { createHash } from "node:crypto";
import * as T from "three";
import { addLandmarks } from "./memorial-landmarks.mjs";
import { addRiver, moorings } from "./memorial-river.mjs";
import { sample } from "./memorial-course.mjs";
import data from "../walk/memorial-ground.json" with { type: "json" };
import buildings from "../walk/memorial-buildings.json" with { type: "json" };

function checkMesh(mesh) {
  const g = mesh.geometry;
  for (const attr of Object.values(g.attributes)) {
    assert.ok(attr.array.every(Number.isFinite));
    assert.equal(attr.count, g.attributes.position.count);
  }
  assert.equal(g.index.count % 3, 0);
  assert.ok(g.index.array.every((i) => i < g.attributes.position.count));
  assert.ok(g.index.count > 0);
}

test("memorial architecture is tied to the intended rows and the Great Dome is centered on the court", () => {
  const raw = readFileSync(new URL("../walk/sites.dat", import.meta.url));
  assert.equal(
    createHash("sha256").update(raw).digest("hex"),
    "0d7957915d2499c7aba229daca7a923dbea5120fc9381e989e73fa59d1d04fc9",
  );
  const sites = JSON.parse(gunzipSync(raw));
  const city = new Map(sites.B.map((b) => [b[4], b[0]]));
  const blocks = new Map(buildings.map((b) => [b[0], b]));
  for (const [i, key] of [
    [17066, "668-1"],
    [17068, "668-2"],
    [17067, "668-3"],
    [17172, "668-4"],
    [17173, "668-10"],
  ]) {
    assert.equal(city.get(i), key);
    assert.ok(!blocks.has(i), "campus shell would be drawn twice");
  }
  assert.equal(city.get(3970), "668-50");
  assert.equal(city.get(5275), "513-1");
  assert.ok(blocks.has(3970));
  assert.ok(Math.max(...blocks.get(5275)[5].filter((_, i) => i % 3 === 2)) > 1300);
  const scene = new T.Scene();
  const [court, walker] = addLandmarks(scene);
  scene.children.forEach(checkMesh);
  assert.equal(scene.children.length, 2);
  assert.ok(Math.abs(new T.Box3().setFromObject(court).max.y - 149.1) < 0.01);
  assert.deepEqual(new Set(court.userData.rows), new Set([17066, 17067, 17068, 17172, 17173]));
  assert.ok(new T.Box3().setFromObject(walker).max.y > 60);
  const p = sample(3845);
  const local = court.worldToLocal(new T.Vector3(p.x, p.h, -p.y));
  assert.ok(Math.abs(local.x) < 4 && local.z > 700);
});

function inside(x, y, ring) {
  let hit = false;
  for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
    if (
      ring[i + 1] > y !== ring[j + 1] > y &&
      x < ring[i] + ((ring[j] - ring[i]) * (y - ring[i + 1])) / (ring[j + 1] - ring[i + 1])
    )
      hit = !hit;
  }
  return hit;
}
test("river craft clear bridges and sit within the clipped Charles River polygons", () => {
  const scene = new T.Scene();
  const tiles = data.water.map((rings) => {
    const x = rings[0].filter((_, i) => i % 2 === 0),
      y = rings[0].filter((_, i) => i % 2 === 1);
    return { rings, x0: Math.min(...x), x1: Math.max(...x), y0: Math.min(...y), y1: Math.max(...y) };
  });
  const afloat = (x, y) =>
    tiles.some(
      (t) =>
        x >= t.x0 &&
        x <= t.x1 &&
        y >= t.y0 &&
        y <= t.y1 &&
        inside(x, y, t.rings[0]) &&
        !t.rings.slice(1).some((r) => inside(x, y, r)),
    );
  const fleet = addRiver(scene);
  assert.ok(fleet.length > 0 && fleet.length <= 6);
  for (const mesh of fleet) {
    checkMesh(mesh);
    const attribute = mesh.geometry.attributes.position;
    for (let i = 0; i < attribute.count; i++)
      assert.ok(afloat(attribute.getX(i) * 10, -attribute.getZ(i) * 10));
  }
  for (const [d, offset, length] of moorings) {
    const p = sample(d, -offset);
    assert.ok(Math.abs(d - 4344) > 500 && d > 1200);
    for (let j = 0; j < 12; j++) {
      const a = (j * Math.PI) / 6;
      assert.ok(afloat((p.x + length * Math.cos(a)) * 10, (p.y + length * Math.sin(a)) * 10));
    }
  }
});
