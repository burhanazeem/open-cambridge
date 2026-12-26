import assert from "node:assert/strict";
import test from "node:test";
import * as T from "three";
import { relief, shopEvidence } from "./frontage.js";
import { supportedRuns } from "./wall-runs.mjs";
import {
  canvasProfile,
  workFinish,
  workBay,
  workDoor,
  fittedShop,
  workCourse,
} from "./commercial-front.mjs";

function sample(kind, change = {}) {
  const b = [
    "fixture",
    24,
    "BLDG",
    [],
    9,
    [[0, 99]],
    null,
    ["brick", "OFFICE", 2, 1925],
    ["flat", "gravel", null, "single"],
  ];
  Object.assign(
    b,
    {
      address: "10 Test St",
      box: [-16, 0, 16, 32],
      residential: false,
      workDetail: { kind, permit: false },
      use: "Commercial",
    },
    change,
  );
  const reg = { nx: 0, ny: 1, min: -16, max: 16, hi: 24, cut: 24, band: 11.6, lo: 0 };
  const a = [-16, 0, 0],
    d = [16, 0, 0],
    c = [16, 0, 24],
    e = [-16, 0, 24];
  const faces = [
    [[a, d, c], [-16, 16, 16], reg],
    [[a, c, e], [-16, 16, -16], reg],
  ];
  const streets = { paths: [["Test St", [-800, -235, 800, -235]]] };
  const render = (site = null) => {
    const style = {
      kind: "brick",
      trim: "#eee6db",
      accent: "#553030",
      seed: 41,
      year: 1925,
      style: b[7][1],
    };
    const group = new T.Group(),
      item = { mat: new T.MeshLambertMaterial() };
    const r = relief(group, { solid: item, glass: item, brick: item });
    const n = r.building(b, faces, 2, site, style, 20, streets);
    r.flush();
    const panes = group.children.find((m) => m.name === "Glazing");
    assert.equal(panes.count, n * 2 + (b.shop?.panes || 0));
    assert.equal(panes.geometry.attributes.room.count, panes.count);
    for (const m of group.children) {
      assert(m.userData.instances.every((row) => row === 9));
      assert(m.instanceMatrix.array.every(Number.isFinite));
    }
    return { group, panes, n };
  };
  return { b, reg, faces, streets, render };
}

test("coplanar wings leave the courtyard and a recessed upper wall clear", () => {
  function wall(a, b, z, top) {
    return [
      [[[a, 0, z], [b, 0, z], [b, 0, top]], [a, b, b]],
      [[[a, 0, z], [b, 0, top], [a, 0, top]], [a, b, a]],
    ];
  }
  const tris = [...wall(0, 42, 0, 12), ...wall(3, 35, 12, 20), ...wall(61, 88, 0, 20)];
  assert.deepEqual(supportedRuns(tris, 1, 11), [[0, 42], [61, 88]]);
  assert.deepEqual(supportedRuns(tris, 2, 18), [[3, 35], [61, 88]]);
  assert.deepEqual(supportedRuns(tris, 19, 22), []);
});

test("retail and permit-supported shops keep one door, lit piers, real sloping canopies and two upper sashes", () => {
  for (const permit of [false, true]) {
    const { b, render } = sample("food");
    b[7][1] = permit ? "MIX NBHD CTR W/COM" : "RESTAURANT";
    b.workDetail.permit = permit;
    assert(shopEvidence(b));
    const { group, n } = render();
    assert.equal(n, 4);
    assert.deepEqual(b.workFront, { bays: 7, doors: 1, awnings: 3, lights: 6, courses: 0 });
    assert.equal(b.shop.doors, 1);
    assert.equal(b.shop.bays, 3);
    assert(b.shop.panes >= 6 && b.shop.panes <= 18);
    const light = group.children.find((m) => m.userData.workProfile === "opal");
    const cloth = group.children.find((m) => m.userData.workProfile === "canvas");
    assert.equal(light.count, 6);
    assert.equal(light.castShadow, false);
    assert.equal(cloth.count, 3);
    assert(light.material.isMeshBasicMaterial);
    b[8] = null;
    assert.equal(shopEvidence(b), false);
  }
});

test("a neutral lobby is mutually exclusive with shops and respects entry, backing, frontage and clearance", () => {
  const { b, render } = sample("office");
  assert.equal(render().n, 8);
  assert.equal(b.shop, undefined);
  assert.deepEqual(b.workFront, { bays: 8, doors: 1, awnings: 1, lights: 3, courses: 1 });
  for (const cause of ["address", "barrier", "overlap", "entry", "partial"]) {
    const t = sample("office");
    if (cause === "address") t.b.address = "10 Side St";
    if (cause === "barrier") t.streets.roads = [[[42, -10, 44, -10, 44, -280, 42, -280]]];
    if (cause === "overlap") t.b[5][0][1] = 82;
    if (cause === "partial") t.faces.pop();
    t.render(cause === "entry" ? { reg: t.reg, u: 0, v: -1, center: 0, radius: 3, top: 9 } : null);
    assert(!t.b.workFront?.doors, cause);
    assert(!t.b.shop, cause);
  }
});

test("a food permit alone cannot turn a bank, club or office into a shop", () => {
  const { b } = sample("food");
  b.workDetail.permit = true;
  for (const use of ["BANK", "CLUB-HOUSE", "OFFICE", "INDUST-MFCTR"]) {
    b[7][1] = use;
    assert.equal(shopEvidence(b), false);
  }
  b[7][1] = "APARTMENTS";
  b.use = "Residential with Ground Floor Commercial";
  b.workDetail.kind = "mixed";
  assert.equal(shopEvidence(b), true);
  b.workDetail.permit = false;
  assert.equal(shopEvidence(b), false);
});

test("mixed-use housing retains its upper openings, and noncommercial and unclassified facades are unchanged", () => {
  const use = "Residential with Ground Floor Commercial";
  const active = sample("mixed", { homeDetail: true, use });
  const base = sample("mixed", { homeDetail: true, use, workDetail: null });
  const changed = active.render().panes,
    original = base.render().panes;
  assert.equal(active.b.workFront.bays, 4);
  assert.equal(active.b.workFront.doors, 1);
  assert.deepEqual(
    changed.instanceMatrix.array.slice(-128),
    original.instanceMatrix.array.slice(-128),
  );
  assert.equal(base.b.workFront, undefined);
  const ambiguous = sample("mixed", { homeDetail: true, use: "Residential with Commercial" });
  assert.deepEqual(ambiguous.render().panes.instanceMatrix.array, original.instanceMatrix.array);
  assert.equal(ambiguous.b.workFront.doors, 0);
  assert.equal(ambiguous.b.workFront.frames, 1);
  const home = sample("office", { residential: true, use: "Residential" });
  home.render();
  assert.equal(home.b.workFront, undefined);
});

test("local geometry stays inside each bay and the pedestrian clearance envelope", () => {
  const canvas = canvasProfile();
  assert.notEqual(canvas.attributes.position.array, canvasProfile().attributes.position.array);
  canvas.computeBoundingBox();
  assert(canvas.boundingBox.max.equals(new T.Vector3(0.5, 0.5, 0.5)));
  assert(canvas.boundingBox.min.equals(new T.Vector3(-0.5, -0.5, -0.5)));
  assert(canvas.attributes.normal.array.every(Number.isFinite));
  for (const kind of ["office", "bank", "service", "hotel", "industrial", "lab", "garage", "food"])
    for (const year of [1911, 1961, 2022])
      for (const width of [3.2, 4.5, 6.1, 7.2, 10, 14.5])
        for (const height of [5.8, 7, 9.25, 10.2, 10.9, 12, 13.6]) {
          const p = {
            width,
            height,
            year,
            kind: "brick",
            accent: "#234125",
            trim: "#eee8da",
            seed: 99,
            story: 0,
          };
          const f = workFinish(p, { kind });
          let panes = 0;
          const box = (x, y, z, w, h, d, c) => {
            assert(w > 0 && h > 0 && d >= 0);
            assert(Math.abs(x) + w / 2 <= width / 2 + 0.0001);
            assert(y - h / 2 >= -0.0001 && y + h / 2 <= height + 0.0001);
            assert(z - d / 2 > 0);
            assert(z + d / 2 <= (y - h / 2 < 7.5 ? 0.4201 : 1.7001));
            assert.match(c, /^#[a-f0-9]{6}$/);
          };
          const pane = (x, y, z, w, h, c) => {
            panes++;
            box(x, y, z, w, h, 0, c);
          };
          workBay(p, f, box, pane, true);
          assert.equal(panes, 2);
          workCourse(p, f, box, true);
          const stats = { doors: 0, lights: 0, awnings: 0 };
          if (width >= 4.5 && height >= 9.25) {
            workDoor(p, f, box, pane, stats);
            assert.equal(panes, 4);
            assert.equal(stats.doors, 1);
          }
          if (width >= 7 && height >= 9.25) fittedShop(p, f, box, stats);
        }
});
