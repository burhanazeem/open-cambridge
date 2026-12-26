// Audit a full --all export against the source snapshot and simulate a camera crossing.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { gunzipSync } from "node:zlib";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { Group } from "three";
import { nearby } from "../layers/tiles.mjs";
import { loadCity } from "./load-city.mjs";

if (!process.argv[2]) throw new Error("Usage: node viewer/check-city.mjs PATH_TO_CITY_DIRECTORY");
const base = pathToFileURL(resolve(process.argv[2], "index.json"));
const read = async url => {
  const b = await readFile(url);
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
};
const world = new Group();
const city = await loadCity(world, base, read);
const { index } = city;
const hash = b => createHash("sha256").update(b).digest("hex");
const root = new URL("../", import.meta.url);
for (const [name, digest] of Object.entries(index.inputs_sha256)) {
  assert.equal(hash(await readFile(new URL(name, root))), digest, name);
}
const sites = JSON.parse(gunzipSync(await readFile(new URL("walk/sites.dat", root))));
const source = new Map(sites.B.map(b => [b[4], b]));
const lots = new Map(), seen = new Set(), exported = new Map();
let solids = 0, holes = 0, links = 0;
for (const tile of index.tiles) {
  const data = await readFile(new URL(tile.json.file, base));
  const glb = await readFile(new URL(tile.glb.file, base));
  assert.equal(hash(data), tile.json.sha256);
  assert.equal(hash(glb), tile.glb.sha256);
  const info = JSON.parse(data);
  assert.equal(glb.readUInt32LE(8), glb.length);
  const doc = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)));
  const nodes = new Map(doc.nodes.filter(n => n.extras.source_row).map(n => [n.name, n.extras]));
  assert.equal(nodes.size, tile.solids);
  assert.equal(info.buildings.length, tile.footprints);
  assert.deepEqual(info.offset_m, tile.offset_m);
  assert.deepEqual(doc.scenes[0].extras.offset_m, tile.offset_m);
  const [low, high] = tile.bounds_m;
  const inside = (axis, value) => {
    const world = value + tile.offset_m[axis];
    return low[axis] <= world && world <= high[axis];
  };
  for (const mesh of doc.meshes) {
    for (const primitive of mesh.primitives) {
      const position = doc.accessors[primitive.attributes.POSITION];
      for (const axis of [0, 1, 2])
        assert.ok(inside(axis, position.min[axis]) && inside(axis, position.max[axis]),
          "Mesh outside tile bounds: " + mesh.name);
    }
  }
  for (const [key, p] of Object.entries(info.lots)) {
    if (lots.has(key)) assert.equal(lots.get(key), p.loc_id);
    lots.set(key, p.loc_id);
  }
  for (const b of info.buildings) {
    const [id, ft, kind, shape, row, overlaps] = source.get(b.source_row);
    assert.ok(!seen.has(row), "Duplicate building owner " + row);
    seen.add(row);
    assert.deepEqual([b.building_id, b.peak_ft, b.kind], [id, ft, kind]);
    assert.deepEqual(b.parts.map(p => p.length), shape.map(p => p.length));
    // Some outlines overhang the cell but have no corresponding GLB, e.g. row 17913.
    if (!b.mesh) {
      for (const [x, z] of b.parts.flat(2))
        assert.ok(inside(0, x) && inside(2, z), "Footprint outside tile bounds: " + row);
    }
    assert.equal(b.height_m, ft ? ft * (1200 / 3937) : null, "Source height on row " + row);
    assert.equal(b.overlaps.length, overlaps.length);
    exported.set(row, b.overlaps);
    links += b.overlaps.length;
    holes += b.parts.reduce((s, p) => s + p.length - 1, 0);
    assert.equal(Boolean(b.mesh), Boolean(ft && ["BLDG", "OUTBLDG", "MOBILE"].includes(kind)));
    if (b.mesh) {
      const { mesh, parts, ...metadata } = b;
      assert.deepEqual(nodes.get(mesh), metadata);
      solids++;
    }
  }
}
assert.equal(seen.size, sites.B.length);
assert.deepEqual(new Set(lots.values()), new Set(sites.P.map(p => p[2])));
// A building may reference a parcel clipped into a different tile. Compare
// only once all fragments are known. The atlas rounds shares to four decimals.
for (const [row, links] of exported) {
  const expected = source.get(row)[5];
  for (const [i, [guid, pct]] of links.entries()) {
    const [lot, share] = expected[i];
    assert.equal(lots.get(guid), sites.P[lot][2], "Parcel on row " + row);
    assert.ok(Math.abs(pct - share) <= .000051, "Parcel share on row " + row);
  }
}
console.log({ tiles: index.tiles.length, lots: lots.size, footprints: seen.size, solids, holes, links });

// 125 sample positions with a 125 m window and 100 m of prefetch to the east.
const loaded = new Set(), buildings = new Set();
let peak = 0;
for (let x = -3200; x <= 3000; x += 50) {
  const point = [x, 30, 768], ahead = [x + 100, 30, 768];
  await city.update(point, 125, ahead);
  assert.equal(world.children.length, nearby(index, point, 125, ahead).length);
  peak = Math.max(peak, world.children.length);
  const current = new Set();
  for (const tile of world.children) {
    loaded.add(tile.position.toArray().join());
    tile.traverse(node => {
      const row = node.userData.source_row;
      if (!row) return;
      assert.ok(!current.has(row), "Duplicate loaded building " + row);
      current.add(row);
      buildings.add(row);
    });
  }
}
city.clear();
assert.equal(world.children.length, 0);
console.log({ distance_m: 6200, loaded: loaded.size, buildings: buildings.size, peak });
