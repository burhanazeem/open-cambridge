import assert from "node:assert/strict";
import test from "node:test";
import { Group, MeshLambertMaterial } from "three";
import { animalClock } from "./wildlife.mjs";
import { windowUnitCandidate, windowUnit } from "./window-units.mjs";
import { relief } from "./frontage.js";

const ordinary = { ordinary: true };
function sample(row) {
  const b = [0, 22, "BLDG", [[[0,0,320,0,320,-150,0,-150]]], row, [[0,100]]];
  b.box = [0,-15,32,0];
  b.residential = b.homeDetail = true;
  return b;
}

test("the fixed sample includes only ordinary houses without matched or measured openings", () => {
  const selected = () => Array.from({ length: 1000 }, (_, i) => i).filter(i => windowUnitCandidate(sample(i), ordinary));
  const rows = selected();
  assert.deepEqual(rows, selected());
  assert.ok(rows.length > 130 && rows.length < 190);
  const b = sample(rows[0]);
  for (const home of [undefined, { spec: {} }, { ordinary: true, spec: {} }])
    assert.equal(windowUnitCandidate(b, home), false);
  assert.equal(windowUnitCandidate(b, ordinary, true), false);
  b[9] = { name: "Study" };
  assert.equal(windowUnitCandidate(b, ordinary), false);
  b[9] = null;
  b.residential = false;
  assert.equal(windowUnitCandidate(b, ordinary), false);
});

test("a unit must fit a two-part upper sash and have room to project outside", () => {
  const pane = (h, w = 2.8) => [1, 5, 0, h, 0, 1, w, 2.2];
  const glass = [pane(15.2), pane(13)];
  for (const panes of [[pane(6.2), pane(4)], [pane(15.2)], [pane(15.2, 2), pane(13, 2)],
    [pane(15.2, 5), pane(13, 5)], [pane(17), pane(13)]])
    assert.equal(windowUnit([], panes, 0), false);
  assert.equal(windowUnit([], glass, 0, { blocked: () => true }), false);
  const boxes = [];
  assert.equal(windowUnit(boxes, glass, 0), true);
  for (const [row, x, y, z, u, v, w, h, d] of boxes) {
    assert.equal(row, 1);
    assert.ok(Math.abs(x - 5) + w / 2 < 1.4);
    assert.ok(z - h / 2 > 11.9 && z + h / 2 < 14.1);
    assert.ok(y - d / 2 > 0 && y + d / 2 < 1.68);
  }
});

function draw(cool, mobile) {
  const group = new Group(), b = sample(37);
  const mats = Object.fromEntries(["solid", "glass", "brick"].map(k => [k, { mat: new MeshLambertMaterial() }]));
  const reg = { nx:0, ny:1, min:0, max:32, lo:0, hi:22, cut:22, band:10 };
  const site = { reg, u:0, v:1, center:16, radius:3, base:.5, top:8 };
  const style = { kind:"wood", year:1873, style:"OLD STYLE TWO FAM", wall:"#678879",
    trim:"#f6ebdd", accent:"#543025", seed:3371 };
  const faces = [[[0,0,22],[0,0,0],[32,0,0]], [[0,0,22],[32,0,0],[32,0,22]]]
    .map(points => [points, points.map(p => p[0]), reg]);
  const layer = relief(group, mats, { mobile, windows:220, windowBlend:true, eye:[8,75] });
  layer.building(b, faces, 2, site, style, 75, undefined, null, null, cool);
  layer.flush();
  return group;
}

test("one seasonal batch leaves the actual glass unchanged and follows Cambridge summer", () => {
  for (const mobile of [false, true]) {
    const before = draw(false, mobile), after = draw(true, mobile);
    assert.equal(after.children.length, before.children.length + 1);
    const glazing = group => group.getObjectByName("Glazing").instanceMatrix.array;
    assert.deepEqual(glazing(before), glazing(after));
    const mesh = after.getObjectByName("Illustrated window air conditioners");
    assert.ok(mesh.isInstancedMesh && mesh.receiveShadow && mesh.castShadow);
    assert.ok(mesh.instanceMatrix.array.every(Number.isFinite));
    const layer = after.userData.windowUnits;
    assert.deepEqual([...layer.rows], [37]);
    for (const [light, instant, active] of [
      ["day", null, true], ["autumn", null, false], ["springAfterRain", null, false],
      ["time", "2026-06-01T03:59Z", false], ["time", "2026-06-01T04:00Z", true],
      ["live", "2026-09-01T03:59Z", true], ["live", "2026-09-01T04:00Z", false],
    ]) {
      const month = animalClock(light, instant && new Date(instant)).month;
      layer.show(month);
      assert.equal(mesh.visible, active);
      assert.equal(layer.show(month), false);
    }
  }
});
