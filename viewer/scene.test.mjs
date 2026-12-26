import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { Group, Raycaster, Triangle, Vector3 } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { cityPoint, gridPoint, nearby, tileStream } from "../layers/tiles.mjs";
import { buildingAt, loadCity } from "./load-city.mjs";

test("Berkshire block loads offline and a roof hit resolves to footprint 6156", async () => {
  const bytes = await readFile(new URL("../examples/berkshire/7_3.glb", import.meta.url));
  const data = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  const { scene } = await new GLTFLoader().parseAsync(data, "");
  scene.updateMatrixWorld(true);
  for (const name of ["roads", "walks"]) {
    const mesh = scene.getObjectByName(name);
    assert.ok(mesh?.isMesh && mesh.geometry.attributes.position.count >= 3, name);
  }

  const building = scene.getObjectByName("b6156");
  assert.equal(building?.userData.source_row, 6156);
  // A roof triangle's centroid stays inside even a concave footprint.
  const height = 40.9 * 1200 / 3937;
  const onRoof = (v) => Math.abs(v.y - height) < 0.001;
  let origin;
  building.traverse((mesh) => {
    if (!mesh.isMesh || origin) return;
    const { index, attributes } = mesh.geometry;
    const vertex = (i) => mesh.localToWorld(
      new Vector3().fromBufferAttribute(attributes.position, index ? index.getX(i) : i),
    );
    for (let i = 0; i < (index ?? attributes.position).count; i += 3) {
      const points = [vertex(i), vertex(i + 1), vertex(i + 2)];
      const triangle = new Triangle(...points);
      if (points.every(onRoof) && triangle.getArea() > 0.01) {
        origin = triangle.getMidpoint(new Vector3());
        break;
      }
    }
  });
  assert.ok(origin, "expected a horizontal roof at the mapped peak");
  origin.y += 2;
  const [hit] = new Raycaster(origin, new Vector3(0, -1, 0)).intersectObject(building, true);
  assert.ok(hit && onRoof(hit.point), "downward ray should hit the 40.9 ft roof");
});


test("a long building outside its cell stays queryable from an adjoining block", async () => {
  const index = JSON.parse(await readFile(new URL("../examples/berkshire/index.json", import.meta.url)));
  const [t] = index.tiles;
  const p = cityPoint(index, 766939.7, 2960509.1, 20);
  assert.deepEqual(gridPoint(index, p), [766939.7, 2960509.1]);
  assert.deepEqual(nearby(index, p, 1), [t]);
  const x = t.bounds_m[0][0] + 0.01;
  assert.ok(x < t.offset_m[0] - index.cell_size_m / 2);
  assert.deepEqual(nearby(index, [x, 30, p[2]], 0), [t]);
  assert.deepEqual(nearby(index, [0, 20, p[2]], 0, [4000, 25, p[2]]), [t]);
  assert.deepEqual(nearby(index, [0, 0, 0], 128), []);
  assert.throws(() => nearby(index, p, -1));
});

test("a zero-radius query finds the owner of footprints without a solid", async () => {
  const url = new URL("../examples/berkshire/index.json", import.meta.url);
  const index = JSON.parse(await readFile(url));
  for (const tile of index.tiles) {
    const data = JSON.parse(await readFile(new URL(tile.json.file, url)));
    const [east, , south] = tile.offset_m;
    const outlines = data.buildings.filter(building => !building.mesh);
    assert.equal(outlines.length, 2);
    for (const building of outlines) {
      for (const [x, z] of building.parts.flat(2)) {
        assert.ok(nearby(index, [east + x, 0, south + z], 0).includes(tile),
          "Unqueryable footprint vertex on row " + building.source_row);
      }
    }
  }
});

const pair = {
  schema_version: 1,
  tiles: [0, 1].map(id => ({
    id, bounds_m: [[id*256, 0, 0], [(id+1)*256, 20, 256]],
  })),
};

test("crossing a seam keeps shared assets, discards late loads and releases each once", async () => {
  const events = [];
  let resolveFirst;
  const stream = tileStream(pair, {
    load: ({ id }) => {
      events.push("load"+id);
      return id ? id : new Promise(resolve => { resolveFirst = resolve; });
    },
    mount: id => events.push("add"+id),
    dispose: id => events.push("free"+id),
  });
  const early = stream.update([256, 30, 20], 2);
  await stream.update([400, 30, 20], 2);
  resolveFirst(0);
  assert.equal(await early, false);
  await stream.update([401, 30, 20], 2);
  stream.clear();
  assert.deepEqual(events, ["load0", "load1", "add1", "free0", "free1"]);
});

test("a failed load leaves the old tile mounted and retries on the next update", async () => {
  let fail = true;
  const visible = new Set();
  const stream = tileStream(pair, {
    load: ({ id }) => {
      if (id === 1 && fail) throw new Error("offline");
      return id;
    },
    mount: id => visible.add(id), dispose: id => visible.delete(id),
  });
  await stream.update([1, 5, 1], 1);
  await assert.rejects(stream.update([400, 5, 1], 1), /offline/);
  assert.deepEqual([...visible], [0]);
  fail = false;
  await stream.update([400, 5, 1], 1);
  assert.deepEqual([...visible], [1]);
  stream.clear();
  assert.equal(visible.size, 0);
});


test("the Three.js adapter positions a tile, reuses it, then unloads it", async () => {
  const world = new Group();
  const city = await loadCity(world, new URL("../examples/berkshire/index.json", import.meta.url),
    async url => {
      const bytes = await readFile(url);
      return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
    });
  await city.update([1792, 20, 768], 35);
  assert.equal(world.children.length, 1);
  const object = world.children[0];
  assert.deepEqual(object.position.toArray(), [1792, 0, 768]);
  await city.update([1800, 20, 768], 35);
  assert.equal(world.children[0], object);
  await city.update([0, 20, 0], 35);
  assert.equal(world.children.length, 0);
});

test("static batches preserve every building hit, parcel link and review flag", async () => {
  const url = new URL("../examples/berkshire/index.json", import.meta.url);
  async function read(path) {
    const b = await readFile(path);
    return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
  }
  const individual = new Group(), batched = new Group();
  const a = await loadCity(individual, url, { read });
  const b = await loadCity(batched, url, { read, batchBuildings: true });
  for (const city of [a, b]) await city.update([1792, 30, 768], 25);
  for (const group of [individual, batched]) group.updateMatrixWorld(true);
  const source = individual.children[0].children.filter(o => o.userData.source_row);
  const merged = batched.children[0].children.filter(o => o.userData.buildingRanges);
  assert.equal(source.length, 126);
  assert.equal(merged.length, 2);
  assert.equal(buildingAt({ object: batched.getObjectByName("roads"), faceIndex: 0 }), null);
  assert.equal(buildingAt(undefined), null);
  const ray = new Raycaster();
  for (const obj of source) {
    // Pick the centroid of the first roof triangle on every exported solid.
    const pos = obj.geometry.attributes.position;
    const triangle = new Triangle(...[0, 1, 2].map(i => new Vector3().fromBufferAttribute(pos, i)));
    const origin = obj.localToWorld(triangle.getMidpoint(new Vector3()));
    origin.y += 1;
    ray.set(origin, new Vector3(0, -1, 0));
    const expected = ray.intersectObject(obj)[0];
    assert.equal(buildingAt(expected).source_row, obj.userData.source_row);
    const actual = ray.intersectObjects(merged).find(hit =>
      buildingAt(hit)?.source_row === obj.userData.source_row);
    assert.deepEqual(buildingAt(actual), buildingAt(expected));
    assert.ok(actual.point.distanceTo(expected.point) < 1e-6);
  }
  a.clear();
  b.clear();
});
