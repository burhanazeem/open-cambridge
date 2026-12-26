import assert from "node:assert/strict";
import test from "node:test";
import {readFileSync} from "node:fs";
import {faceHash, mapFace, matchingStreets, nearestFace, selection, streetHash} from "./map.mjs";

test("a street can replace a block link, including encoded or malformed input", () => {
  const url = new URL("https://example.org/parking/#Lopez_Ave_2-R");
  assert.deepEqual(selection(url.hash), {kind: "face", key: "Lopez_Ave_2-R"});
  for (const street of ["Broadway", "Massachusetts Ave", "A & B #2", "100%"]) {
    url.hash = streetHash(street);
    assert.deepEqual(selection(new URL(url.href).hash), {kind: "street", key: street});
  }
  assert.equal(selection("#bad%2").kind, "invalid");
  assert.equal(selection("#method").kind, "section");
  assert.equal(selection("").kind, "home");
});

test("street lookup accepts long names and prioritizes an exact match", () => {
  const names = ["East Massachusetts Ave", "Broadway", "Massachusetts Ave", "Rockwell St", "Main St"];
  assert.deepEqual(matchingStreets(names, "  MASS.  Ave. "), ["Massachusetts Ave", "East Massachusetts Ave"]);
  assert.deepEqual(matchingStreets(names, "rockwell street"), ["Rockwell St"]);
  assert.deepEqual(matchingStreets(names, "  "), []);
});

test("a curb gap cannot become a label segment or a click target", () => {
  const f = mapFace({geometry: {type: "MultiLineString", coordinates: [
    [[0, 0], [0, 1]], [[0, 9], [0, 11]],
  ]}});
  assert.deepEqual(f.longest, [[0, 9], [0, 11]]);
  assert.equal(nearestFace([f], 0, 5, 0.1), null);
  assert.equal(nearestFace([f], 0, 10, 0.1), f);
  assert.equal(nearestFace([f], 0, 0.5, 0.1), f);
});

test("all shipped block faces can be located and linked", () => {
  const data = JSON.parse(readFileSync(new URL("block-faces.geojson", import.meta.url)));
  for (const feature of data.features) {
    const f = mapFace(feature);
    assert.deepEqual(selection(faceHash(f.face_id)), {kind: "face", key: f.face_id});
    assert.deepEqual(selection(streetHash(f.street)), {kind: "street", key: f.street});
    assert.ok(f.box.every(Number.isFinite), f.face_id);
    assert.ok(f.longest, f.face_id);
  }
});
