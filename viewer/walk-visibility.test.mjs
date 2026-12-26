import assert from "node:assert/strict";
import test from "node:test";
import * as T from "three";
import { runSlices, finishNow } from "./slices.mjs";
import { housesSteps, shellInputs } from "./houses.js";
import { avenueRange, shadowTile, streetDensity, stride, walkDetail } from "./walk-visibility.mjs";

test("the camera settles into neighborhood haze before a corridor can unload", () => {
  for (const spring of [true, false]) {
    const fog = d => streetDensity(.0037, d, spring);
    assert.equal(fog(0), spring ? .00094 : .00056);
    assert.equal(fog(avenueRange - stride - 50), fog(Infinity));
    assert.equal(fog(525 - stride - 50), fog(Infinity));
    for (let d = 1; d <= avenueRange; d++) {
      assert.ok(fog(d) >= fog(d - 1));
      assert.ok(fog(d) - fog(d - 1) < .000016);
    }
  }
  assert.deepEqual(shadowTile(-97, 331), shadowTile(-100, 330));
});

test("the worker never replaces foreground trim during a 155 foot walk", () => {
  assert.ok(walkDetail.entry >= walkDetail.windows);
  assert.ok(walkDetail.windows >= walkDetail.shop);
  assert.ok(walkDetail.trim >= stride + 80);
  for (const key of ["apartments", "commercial", "finish"]) {
    assert.ok(walkDetail[key] >= stride + 50, key);
    assert.ok(walkDetail[key] <= walkDetail.entry, key);
  }
  const lots = [0, stride, stride + 80, walkDetail.windows - 1, walkDetail.entry].map((x, i) =>
    Object.assign(["lot-" + i, 25, "BLDG", [], i], { box: [x, 0, x + 30, 20] }));
  assert.deepEqual(shellInputs(lots, 0, 0, undefined, walkDetail).houses.map(h => h.row), [4]);
});

test("an aborted build cannot alter the visible building's window count or picking state", async () => {
  const mats = Object.fromEntries(["boards", "shingle", "brick", "solid", "glass"].map(k =>
    [k, { mat: new T.MeshLambertMaterial({ map: new T.Texture() }) }]));
  const b = Object.assign(["house", 24, "BLDG", [[[0,0,300,0,300,200,0,200]]], 90000],
    { box: [0,0,30,20], windows: 42, detailed: true });
  const staged = new Map();
  let current = true;
  const build = () => housesSteps(new T.Group(), [b], new Set(), mats, false, {}, -500, 0,
    null, null, null, null, walkDetail, staged);
  await runSlices(build(), () => current, () => current = false, 0);
  assert.equal(staged.get(b).windows, 0);
  assert.equal(b.windows, 42);
  assert.equal(b.detailed, true);
  finishNow(build());
  Object.assign(b, staged.get(b));
  assert.equal(b.windows, 0);
  assert.equal(b.detailed, false);
});
