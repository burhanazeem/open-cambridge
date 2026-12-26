import { gunzipSync } from "node:zlib";
import { readFileSync } from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
import { createNavigator } from "./navigation.mjs";
import { places, placeFor, placeKey, nearbyPlace, matchPlaces, streetEntry, toGrid, promenade, feet } from "./places.mjs";

test("each place opens on a connected street and can be rediscovered from there", () => {
  const { paths } = JSON.parse(gunzipSync(readFileSync(new URL("../walk/streets.json.gz", import.meta.url))));
  const nav = createNavigator(paths);
  const names = {river:"River St",central:"Massachusetts Ave", harvard:"Massachusetts Ave", mit:"Vassar St",
    hampshire:"Hampshire St", alewife:"Fawcett St"};
  for (const site of places) {
    const pos = streetEntry(nav, site);
    const road = nav.sample(pos);
    assert.equal(road.name, names[site.id]);
    assert.equal(nearbyPlace(road), site);
    assert.ok(nav.junctions(pos).length > 0);
  }
});

test("historical and future variants require an explicit choice", () => {
  assert.deepEqual(matchPlaces("stata"), [placeFor("mit")]);
  assert.equal(placeFor("stata"), placeFor("mit"));
  assert.equal(placeFor("now"), placeFor("central"));
  assert.equal(placeFor("central").model, "now");
  assert.equal(placeFor("alewife").model, undefined);
  assert.deepEqual(matchPlaces("alewifestation"), [placeFor("alewife")]);
  assert.equal(placeFor("tunnel"), undefined);
  assert.equal(placeFor("constructor"), undefined);
  for (const id of ["then","deck","station"]) {
    const option = placeFor(id);
    assert.equal(placeKey(option), id);
    assert.deepEqual(option.street, placeFor(option.id).street);
    assert.ok(!places.includes(option));
  }
});

test("walking a local path maintains finite poses and a consistent map scale", () => {
  for (const id of ["central","then","harvard","mit","hampshire","deck","station"]) {
    const site = placeFor(id);
    const {length, sample} = promenade(site);
    assert.ok(length > 0);
    assert.deepEqual(sample(-1), sample(0));
    assert.deepEqual(sample(length+1), sample(length));
    assert.deepEqual(sample(0).eye, site.path[0]);
    assert.deepEqual(sample(length).eye, site.path.at(-1));
    for (let i=0; i<=50; i++) {
      const {eye,x,y,yaw,tilt} = sample(i*length/50);
      assert.ok([...eye,x,y,yaw,tilt].every(Number.isFinite));
      assert.deepEqual({x,y}, toGrid(site,eye));
      const radius = Math.hypot(x-site.origin[0], y-site.origin[1]);
      assert.ok(Math.abs(radius-feet*Math.hypot(eye[0],eye[2])) < 1e-8);
    }
  }
});
