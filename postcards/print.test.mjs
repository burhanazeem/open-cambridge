import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { test } from "node:test";
import assert from "node:assert/strict";
import { prepare, preset, readTile, pointLink } from "./city.mjs";
import { stories, distance, when } from "./stories.mjs";
import { camera, move } from "./ink.mjs";
import { width, height, artWidth, artHeight } from "./card.mjs";
import { districtStops } from "../viewer/district-stops.mjs";

const read = name => readFileSync(new URL("../walk/" + name, import.meta.url));
const pack = name => JSON.parse(gunzipSync(read(name)));
const index = JSON.parse(read("tiles/index.json"));
function tile(meta) {
  const bin = read("tiles/" + meta.file);
  return readTile(bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength), meta);
}
const sites = pack("sites.dat");
const streets = pack("streets.json.gz");
const addresses = pack("addresses.json.gz");
const city = prepare(sites, streets, addresses, index, async meta => tile(meta));

test("citywide door, point, landmark and ambiguous address search", () => {
  const first = s => city.find(s)[0];
  assert.equal(first("City Hall").walk, "F_762736_2959059~row-5030");
  assert.equal(first("795 Mass Ave").walk, first("City Hall").walk);
  assert.equal(first("795 Massachusetts Ave").title, "Massachusetts Ave");
  assert.equal(first("112 Berkshire St").row, 6156);
  assert.equal(first("27 Cogswell Ave").walk, "point=-3601,4670");
  assert.equal(first("1 Memorial Drive").walk, first("1 Memorial Dr").walk);
  assert.equal(first("86-8").label, "226 Norfolk St");
  assert.equal(first("186-8").label, "11 Foch St");
  assert.equal(first("Hotel 1868").title, "Hotel 1868");
  assert.equal(first("MIT").walk, "place=mit");
  assert.equal(first("Stata Center").walk, "place=mit");
  assert.equal(first("Harvard University").title, "Harvard Yard");
  assert.equal(first("Cambridge Public Library").walk, "district=library");
  assert.notEqual(city.district.get("library").angle, city.district.get("reading").angle);
  assert.equal(first("MIT Chapel").walk, "district=chapel");
  assert.equal(first("Museum of Science").walk, "district=science");
  const duplicates = city.find("795 Concord Avenue").filter(s => s.label === "795 Concord Ave");
  assert.equal(new Set(duplicates.map(s => s.loc)).size, 2);
  assert.equal(city.find("ZZZQQQQQQ").length, 0);
  assert.equal(pointLink(-10.4, 40.7), "point=-10,41");
});

test("district links use the same snapshot rows and encompass their subjects", () => {
  const byRow = new Map(sites.B.map(b => [b[4], b]));
  for (const stop of districtStops) {
    const view = city.district.get(stop.id);
    const building = byRow.get(view.row);
    assert.equal(view.row, stop.row);
    assert.equal(view.loc, sites.P[building[5][0][0]][2]);
    assert.equal(view.walk, "district=" + stop.id);
    assert.ok(view.span >= 555 && view.span <= 1300);
    const cam = camera(view, artWidth, artHeight);
    const roof = building[6]?.[4] ?? building[1] ?? 0;
    // The center of the camera is intentionally offset from the building.
    // Check the actual footprint at ground and roof levels.
    for (const [ring] of building[3]) for (let i = 0; i < ring.length; i += 2) {
      for (const z of [0, roof]) {
        const [x, y] = cam.at(ring[i]/10, ring[i+1]/10, z);
        assert.ok(x >= 0 && x <= artWidth && y >= 0 && y <= artHeight, stop.id);
      }
    }
  }
});

test("a pan moves the art by the requested pixel distance at any angle", () => {
  assert.equal(width, 2400);
  assert.equal(height, 1600);
  for (let angle = 0; angle < 360; angle += 15) {
    const a = { ...preset(0), angle };
    const b = move(a, 46, -39, artWidth);
    const before = camera(a, artWidth, artHeight).at(a.x, a.y, 65);
    const after = camera(b, artWidth, artHeight).at(a.x, a.y, 65);
    assert.ok(Math.abs(after[0] - before[0] - 46) < 1e-8);
    assert.ok(Math.abs(after[1] - before[1] + 39) < 1e-8);
  }
});

test("all eight prints have geometry, street layers and tree records in range", async () => {
  for (let i = 0; i < 8; i++) {
    const { x, y, span } = preset(i);
    const local = await city.nearby(x, y, span);
    assert.equal(local.missing, 0);
    assert.ok(local.solids.length && local.roads.length && local.trees.length && local.markings.length);
    assert.ok(local.solids.every(({mesh}) => mesh.vertices.length > 0));
  }
});

test("reject truncated bytes, render a footprint and retry a failed tile", async () => {
  assert.throws(() => readTile(new ArrayBuffer(16), index.tiles[0]), /Incomplete/);
  let fail = true;
  const offline = prepare(sites, streets, addresses, index, async meta => {
    if (fail) throw Error("Unreachable");
    return tile(meta);
  });
  const { x, y, span } = preset(1);
  const local = await offline.nearby(x, y, span);
  assert.ok(local.missing > 0);
  assert.ok(local.solids.every(({ mesh }) => mesh.vertices.length > 0));
  fail = false;
  assert.equal((await offline.nearby(x, y, span)).missing, 0);
});

const notes = JSON.parse(read("../data/site-history.json"));

test("postcard backs link each history entry to its exact footprint and primary parcel", () => {
  assert.ok(notes.length >= 5, "A full set of nearby stories must be available");
  assert.equal(new Set(notes.map(note => note.row)).size, notes.length);
  for (const note of notes) {
    const place = city.locate(note);
    assert.equal(place.walk, note.parcel + "~row-" + note.row);
    assert.equal(place.label, note.address);
    for (const key of ["address", "row", "building", "parcel"]) {
      assert.equal(city.locate({ ...note, [key]: null }), null);
    }
  }
  assert.deepEqual(stories([{ ...notes[0], source:"javascript:void(0)" }], preset(1), city.locate), []);
  assert.deepEqual(stories(null, preset(1), city.locate), []);
});

test("five stories include the selected building or unique parcel address and retain the original date", () => {
  const nearby = view => stories(notes, view, city.locate);
  const atHarvard = nearby(preset(1));
  assert.equal(atHarvard.length, 5);
  assert.equal(atHarvard[0].record.address, "42 Brattle St");
  assert.equal(distance(atHarvard[0].feet), "About 750 ft from the print center");
  assert.equal(when(atHarvard[0].record.event_date), "October 21, 1988");
  assert.equal(when("Summer 2026"), "Summer 2026");
  assert.equal(when("2014"), "2014");
  for (const address of ["42 Brattle St", "41 Harvey St", "54 Brattle St"]) {
    const result = nearby(city.find(address)[0]);
    assert.equal(result[0].record.address, address);
    assert.equal(new Set(result.map(s => s.place.row)).size, 5);
    assert.ok(result.some(s => !s.record.kind.startsWith("Permit")));
  }
});
