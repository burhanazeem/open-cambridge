import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { Box3, Group, Vector3 } from "three";
import { landmarks, landmarkFor, addLandmarks, prepareStata, publishLandmarks } from "./campus/landmarks.mjs";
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

test("Stata worker transfers the same exterior and three shared textures as a direct visit", async t => {
  const previous = globalThis.self;
  t.after(() => {
    if (previous === undefined) delete globalThis.self;
    else globalThis.self = previous;
  });
  // The same reflection canvas is shared by both mounts in Walk.
  const doc = globalThis.document;
  t.after(() => {
    if (doc === undefined) delete globalThis.document;
    else globalThis.document = doc;
  });
  const ctx = {
    createLinearGradient: () => ({ addColorStop() {} }),
    fillRect() {}, beginPath() {}, arc() {}, fill() {},
  };
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) };
  let reply;
  globalThis.self = {
    postMessage(data, transfer) {
      reply = structuredClone(data, { transfer });
      assert(transfer.every(buffer => buffer.byteLength === 0));
    },
  };
  await import(new URL("../walk/stata-worker.js", import.meta.url));
  let worker;
  const row = B.find(b => b[4] === landmarks[1].site.row);
  const job = prepareStata([row], null, () => (worker = { terminate() {} }));
  worker.onmessage({ data: reply });
  assert.equal(await job, reply);
  const direct = new Group(), streamed = new Group();
  addLandmarks(direct, [row], false);
  assert.deepEqual(addLandmarks(streamed, [row], false, undefined, reply), []);
  const live = streamed.children[0], original = direct.children[0];
  assert.equal(live.userData.landmarkRow, row[4]);
  assert.deepEqual(live.position, original.position);
  assert.deepEqual(live.scale, original.scale);
  assert.equal(live.rotation.y, original.rotation.y);
  assert.equal(live.children.length, original.children.length);
  const maps = new Set();
  const bytes = arr => Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength);
  for (const [i, mesh] of live.children.entries()) {
    const ref = original.children[i];
    assert.equal(mesh.name, ref.name);
    assert.equal(mesh.userData.landmarkRow, row[4]);
    assert(mesh.castShadow && mesh.receiveShadow);
    ref.geometry.computeBoundingSphere();
    assert.deepEqual(mesh.geometry.boundingSphere, ref.geometry.boundingSphere);
    for (const [key, attr] of Object.entries(ref.geometry.attributes)) {
      const got = mesh.geometry.attributes[key];
      assert.equal(got.itemSize, attr.itemSize);
      assert.equal(got.array, reply.meshes[i].attributes[key].array);
      assert(bytes(got.array).equals(bytes(attr.array)), mesh.name + " " + key);
    }
    const a = mesh.material, b = ref.material;
    for (const key of ["name", "metalness", "roughness", "alphaTest", "bumpScale", "side",
      "vertexColors", "envMap", "envMapIntensity"]) assert.equal(a[key], b[key], key);
    assert(a.color.equals(b.color));
    assert.equal(a.bumpMap, b.bumpMap ? a.map : null);
    if (!b.map) {
      assert.equal(a.map, null);
      continue;
    }
    maps.add(a.map);
    for (const key of ["wrapS", "wrapT", "minFilter", "magFilter", "generateMipmaps", "anisotropy",
      "colorSpace", "flipY"]) assert.equal(a.map[key], b.map[key], key);
    assert.equal(a.map.image.width, b.map.image.width);
    assert.equal(a.map.image.height, b.map.image.height);
    assert(bytes(a.map.image.data).equals(bytes(b.map.image.data)));
  }
  assert.equal(maps.size, 3);
});

test("only the first block entering Stata starts a worker and failure permits a retry", async () => {
  const row = B.find(b => b[4] === landmarks[1].site.row);
  const previous = new Group(), live = new Group();
  let launches = 0, terminated = 0, worker;
  const launch = () => {
    launches++;
    return worker = { terminate() { terminated++; } };
  };
  assert.equal(prepareStata([], previous, launch), null);
  assert.equal(prepareStata([[row[0] + "?", ...row.slice(1)]], previous, launch), null);
  assert.equal(launches, 0);
  assert.equal(prepareStata([row], previous, () => { throw Error("blocked"); }), null);
  const first = prepareStata([row], previous, launch);
  assert.equal(prepareStata([row], previous, launch), first);
  assert.equal(launches, 1);
  worker.onerror();
  assert.equal(await first, null);
  const retry = prepareStata([row], previous, launch);
  worker.onmessage({ data: { meshes: [] } });
  assert.equal(await retry, null);
  assert.equal(terminated, 2);
  live.userData.landmarkRow = row[4];
  previous.add(live);
  assert.equal(prepareStata([row], previous, launch), null);
  assert.equal(launches, 2);
});
