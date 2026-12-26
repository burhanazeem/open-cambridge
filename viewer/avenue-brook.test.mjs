import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import * as T from "three";
import { avenueBrook } from "./avenue-brook.mjs";
import { dispose } from "./dispose.js";

const { paths, markings } = JSON.parse(
  gunzipSync(readFileSync(new URL("../walk/streets.json.gz", import.meta.url))),
);
const streets = { paths, markings };

test("Alewife approach requires the mapped Mass Ave junction and a nearby observer", () => {
  const group = new T.Group();
  avenueBrook(group, streets, 2187, -4507, {}, false);
  avenueBrook(group, { paths: [] }, -6518, 8342, {}, false);
  assert.equal(group.children.length, 0);
});

test("lane paint stays within the Arlington approach and leaves the intersection clear", () => {
  const before = JSON.stringify(streets);
  for (const mobile of [false, true]) {
    const group = new T.Group();
    avenueBrook(group, streets, -6755, 8513.8, {}, mobile);
    assert.equal(group.children.length, 1);
    const g = group.children[0].geometry;
    const pos = g.getAttribute("position"),
      col = g.getAttribute("color");
    assert([...pos.array, ...col.array, ...g.getAttribute("normal").array].every(Number.isFinite));
    assert(g.index.count < 6200);
    let nearHatch = false,
      strip = false,
      soil = false;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i),
        z = pos.getZ(i),
        h = pos.getY(i);
      const t = 0.849 * (x + 6518) + 0.528 * (z + 8341.8),
        d = 0.528 * (x + 6518) - 0.849 * (z + 8341.8);
      assert(x < -6350);
      assert(Math.abs(t) > 40 || Math.abs(d) > 50);
      if (t < -275 && d > 15 && d < 28 && h > 0.04) nearHatch = true;
      if (t < -80 && d > 19 && h < 0.02 && col.getX(i) > 2 * col.getY(i)) strip = true;
      if (t > -190 && t < -50 && h > 0.4) soil = true;
    }
    assert(nearHatch && strip && soil);
    dispose(group);
  }
  assert.equal(JSON.stringify(streets), before);
});
