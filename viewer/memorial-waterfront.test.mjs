import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { addWaterfront } from "./memorial-waterfront.mjs";
import { addRoad } from "./memorial-road.mjs";
import paths from "../walk/memorial-paths.json" with { type: "json" };

function objects(flat = false) {
  const scene = new T.Scene();
  addWaterfront(scene, [], { flat });
  return scene;
}

test("Walk remains at grade and puts no unassigned tower on a city shell", () => {
  const scene = objects(true);
  assert.ok(scene.getObjectByName("Riverbend canopy"));
  assert.ok(!scene.getObjectByName("Harvard span"));
  assert.ok(scene.getObjectByName("Cambridge Boat Club launch"));
  assert.ok(scene.getObjectByName("Weld boat bays and slips"));
  assert.ok(!scene.children.some((m) => /bridge$|belfry$/.test(m.name)));
});

test("all bridge spans clear the water at their centers and leave the cycle route open", () => {
  const scene = objects();
  for (const m of scene.children) {
    const { attributes, index } = m.geometry;
    for (const attr of Object.values(attributes)) assert.ok(attr.array.every(Number.isFinite));
    assert.ok(index.array.every((i) => i < attributes.position.count));
  }
  const bridges = scene.children.filter((m) => m.name.endsWith(" bridge"));
  assert.equal(bridges.length, 5);
  const span = scene.getObjectByName("Harvard span");
  assert.ok(span);
  const casters = [...bridges, span].map((m) => [m, new T.Box3().setFromObject(m).expandByScalar(6)]);
  for (const [x, y, h] of paths.bikePath) {
    const ray = new T.Raycaster(new T.Vector3(x, h + 12, -y), new T.Vector3(0, -1, 0), 0, 12);
    for (const [m, bounds] of casters)
      if (bounds.containsPoint(ray.ray.origin))
        assert.ok(!ray.intersectObject(m).length, `${m.name} over bike line at ${x},${y}`);
  }
  // Sample both halves of the Mass Ave continuation, including its
  // first and last span. The at-grade Walk study has a separate owner.
  const u = 6007.3 - 5322.9,
    v = -9528.2 + 7665,
    length = Math.hypot(u, v);
  for (let s = -37; s <= length; s += 11)
    for (const side of [-8, 8]) {
      const origin = new T.Vector3(
        5322.9 + (s * u - side * v) / length,
        30,
        7665 - (s * v + side * u) / length,
      );
      const hits = new T.Raycaster(origin, new T.Vector3(0, -1, 0)).intersectObject(span);
      assert.ok(hits.length && hits[0].point.y > 0, "Missing Mass Ave deck at " + s);
      if (s > 600 && s < 1400) assert.ok(hits[0].point.y > 11);
    }
  addRoad(scene, null, new T.MeshBasicMaterial({ side: T.DoubleSide }));
  const streets = scene.children.filter((m) => m.name === "Cambridge surfaces");
  // The source roads continue on the flat water surface under the two
  // eastern crossings. Their rendered copies must end at the new decks.
  for (const along of [203, 373, 568, 795]) {
    for (const cross of [-14, 12]) {
      for (const [x, y, dx, dy] of [
        [8966.12, -5856.77, 0.99519, -0.09797],
        [5322.9, -7665, u / length, v / length],
      ]) {
        const origin = new T.Vector3(x + along * dx - cross * dy, 1, -y - along * dy - cross * dx);
        const ray = new T.Raycaster(origin, new T.Vector3(0, -1, 0), 0, 1.1);
        assert.equal(ray.intersectObjects(streets).length, 0);
      }
    }
  }
  for (const cross of [-19, 0, 19]) {
    const origin = new T.Vector3(
      5322.9 + (-37 * u - cross * v) / length,
      1,
      7665 - (-37 * v - cross * u) / length,
    );
    const ray = new T.Raycaster(origin, new T.Vector3(0, -1, 0), 0, 0.94);
    assert.equal(ray.intersectObjects(streets).length, 0);
  }
  const skyDepth = scene.getObjectByName("Charles River horizon");
  assert.ok(skyDepth);
  const backdrop = new T.Box3().setFromObject(skyDepth);
  assert.ok(backdrop.max.y < -4.5 && backdrop.min.y > -5);
  assert.ok(backdrop.max.x > 9000 && backdrop.min.x < -5400);
  for (const [x, y] of [
    [-1635.18, -3462.48],
    [-1292, -5007],
    [-1241, -6104],
    [-3003.55, -3303.09],
    [-5647.46, -2284.95],
  ]) {
    const cast = (h) =>
      new T.Raycaster(new T.Vector3(x, h, -y), new T.Vector3(0, -1, 0)).intersectObjects(scene.children)[0];
    assert.ok(cast(50).point.y > 13);
    assert.equal(cast(3).object.name, "Charles River");
  }
});

test("Grasses and shrubs clear the entire painted width of the bike path", () => {
  const scene = objects(true);
  const cells = scene.children.filter((m) => m.name === "Charles bank · grasses and shrubs");
  assert.ok(cells.length > 10);
  let count = 0;
  for (const m of cells) {
    const p = m.geometry.attributes.position;
    const bounds = new T.Box3().setFromObject(m).expandByScalar(24);
    const nearby = [];
    for (let i = 1; i < paths.bikePath.length; i++) {
      const [x, y] = paths.bikePath[i - 1],
        [a, b] = paths.bikePath[i];
      if (x < bounds.min.x || x > bounds.max.x || -y < bounds.min.z || -y > bounds.max.z) continue;
      const edge = Math.max(paths.widths[i - 1], paths.widths[i]) / 2;
      nearby.push({ x, y, dx: a - x, dy: b - y, edge });
    }
    for (let j = 0; j < p.count; j += 4) {
      const x = (p.getX(j) + p.getX(j + 1)) * 0.5;
      const y = -(p.getZ(j) + p.getZ(j + 1)) * 0.5;
      const spread = Math.hypot(p.getX(j + 2) - x, p.getZ(j + 2) + y);
      for (const seg of nearby) {
        const u = x - seg.x,
          v = y - seg.y;
        if (Math.abs(u) > 24 || Math.abs(v) > 24) continue;
        const k = T.MathUtils.clamp((u * seg.dx + v * seg.dy) / (seg.dx ** 2 + seg.dy ** 2), 0, 1);
        const d = Math.hypot(u - k * seg.dx, v - k * seg.dy);
        assert.ok(d > spread + seg.edge + 0.2, "Planting reaches path at " + x + "/" + y);
      }
      count++;
    }
  }
  assert.ok(count > 1000);
});
