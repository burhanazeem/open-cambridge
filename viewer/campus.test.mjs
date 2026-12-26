import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { Box3, Group, Vector3 } from "three";
import { landmarks, landmarkFor, addLandmarks, publishLandmarks } from "./campus/landmarks.mjs";
import { rings, foot, offset } from "./campus/grounds.mjs";
import { passageSite, createPassages } from "./campus/passages.mjs";
import { makeSection } from "./campus/section.mjs";

const file = (name) => readFileSync(new URL("../" + name, import.meta.url));
const read = (name) => JSON.parse(gunzipSync(file(name)));
const { P, B } = read("walk/sites.dat");
const mit = read("campus/mit.dat"),
  harvard = read("campus/harvard.dat");
const inside = ([x, z], r) =>
  r.reduce((flag, [a, b], i) => {
    const [c, d] = r[(i + 1) % r.length];
    return b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a ? !flag : flag;
  }, false);
function check(group) {
  let draws = 0;
  group.traverse((o) => {
    if (!o.isMesh) return;
    ++draws;
    for (const attr of Object.values(o.geometry.attributes)) assert.ok(attr.array.every(Number.isFinite));
    if (o.geometry.index)
      assert.ok(o.geometry.index.array.every((n) => n < o.geometry.attributes.position.count));
    if (o.isInstancedMesh) assert.ok(o.instanceMatrix.array.every(Number.isFinite));
  });
  return draws;
}
for (const l of landmarks) {
  const yard = l.site.row === 7428,
    data = yard ? harvard : mit;
  const row = B.find((b) => b[4] === l.site.row);
  test(l.title + " is attached to the intended row on its shared parcel", () => {
    assert.equal(data.row, l.site.row);
    assert.equal(landmarkFor(row), l);
    assert.equal(P[row[5][0][0]][2], yard ? "F_759748_2961630" : "F_766725_2956445");
    assert.equal(landmarkFor(["other", 1, "BLDG", [], row[4]]), undefined);
    assert.equal(landmarkFor([row[0], 1, "BLDG", [], 3]), undefined);
    const building = data.buildings.find((b) => b.row === l.site.row);
    assert.deepEqual(building.rings, row[3]);
    const middle = new Vector3(yard ? 0 : -10, 0, yard ? -38 : -3).applyAxisAngle(
      new Vector3(0, 1, 0),
      l.site.yaw,
    );
    assert(inside([middle.x, middle.z], rings(building, l.site)[0][0]));
    const group = new Group(),
      rows = [row];
    assert.equal(addLandmarks(group, rows, true), rows);
    assert.equal(group.children.length, 0);
  });
  test(l.title + " exterior is finite, batched and scaled to the city peak", () => {
    const scene = l.build(),
      calls = check(scene);
    const box = new Box3().setFromObject(scene);
    assert(calls > 0 && calls < 30);
    assert(Math.abs(box.max.y - row[6][4] * foot) < 0.3);
    assert(box.min.y >= -0.4);
    if (yard) assert.equal(scene.getObjectByName("Portico shafts").count, 12);
  });
}
test("Both loops are continuous and connect to the mapped neighboring buildings", () => {
  const { paths, points } = passageSite;
  const edges = paths.flatMap((p) => p.slice(1).map((b, i) => [p[i], b]));
  const reached = new Set(["center"]);
  for (let i = 0; i < edges.length; i++)
    for (const [a, b] of edges) {
      assert.ok(points[a] && points[b] && a !== b);
      if (reached.has(a) || reached.has(b)) {
        reached.add(a);
        reached.add(b);
      }
    }
  assert.equal(reached.size, Object.keys(points).length);
  assert.equal(edges.length - reached.size + 1, 2);
  for (const pin of passageSite.labels) {
    const id = "668-" + pin.text.split(" ")[0];
    const block = mit.buildings.find((b) => b.id === id);
    assert.ok(
      rings(block, passageSite).some((poly) => inside([pin.x, pin.z], poly[0])),
      id,
    );
  }
});
test("Cutaway stays underground and aligns with the Stata drawing", () => {
  const passages = createPassages();
  assert.equal(check(passages), 2);
  const bounds = new Box3().setFromObject(passages);
  assert(bounds.max.y < 0 && bounds.min.y < passageSite.floor);
  const site = landmarks[1].site;
  const section = makeSection(site, mit),
    shift = offset(passageSite.origin, site.origin);
  assert.equal(section.labels.length, 4);
  for (const [i, { point }] of section.labels.entries()) {
    assert.equal(point.x, passageSite.labels[i].x + shift.x);
    assert.equal(point.z, passageSite.labels[i].z + shift.z);
  }
  const ghost = section.group.children.at(-1);
  section.setGhost(0);
  assert.equal(ghost.visible, false);
  section.setGhost(100);
  assert.equal(ghost.visible, true);
});

test("adjacent walking blocks reuse a seated landmark only at publication", () => {
  const old = new Group(), next = new Group(), live = new Group();
  const row = B.find(b => b[4] === landmarks[1].site.row);
  live.userData.landmarkRow = row[4];
  live.position.y = 42;
  live.add(new Group());
  old.add(live);
  assert.deepEqual(addLandmarks(next, [row], false, old), []);
  assert.equal(old.children[0], live);
  assert.equal(next.children[0].children.length, 0);
  assert.equal(next.children[0].position.y, .35);
  next.children[0].position.y += 10;
  assert.equal(live.position.y, 42);
  publishLandmarks(next);
  assert.equal(live.position.y, 10.35);
  assert.equal(old.children.length, 0);
  assert.equal(next.children[0], live);
  assert.equal(live.children.length, 1);
});
