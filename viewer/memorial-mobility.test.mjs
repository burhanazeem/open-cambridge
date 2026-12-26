import test from "node:test";
import assert from "node:assert/strict";
import { startRide, advance, travel, routePoint } from "./memorial-mobility.mjs";
import { end, segments, sector } from "./memorial-course.mjs";
import { nearMemorial, localStreets, illustrateBank, illustrateBankSteps } from "./memorial-layer.mjs";
import { atlasBytes } from "./memorial-buildings-finish.mjs";
import { Box3, Group } from "three";
import { studyFor } from "./avenue-catalog.mjs";
import data from "../walk/memorial-buildings.json" with { type: "json" };
import inventory from "../walk/memorial-park.json" with { type: "json" };
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";

test("Bike starts on the waterfront, uses its own mileage and brakes to a stop", () => {
  const s = startRide();
  assert.equal(s.vehicle, "bike");
  assert.equal(s.offset, 0);
  assert.equal((travel(s.vehicle, end) / 5280).toFixed(2), "4.05");
  assert.equal((travel("sweeper", end) / 5280).toFixed(2), "4.03");
  const gas = { gas: true, left: false, right: false, brake: false };
  for (let i = 0; i < 300; i++) advance(s, gas, 1 / 120);
  assert.ok(s.speed > 18);
  for (let i = 0; i < 300; i++) advance(s, { ...gas, brake: true }, 1 / 120);
  assert.equal(s.speed, 0);
});

test("All three vehicles can complete both modes, with timed steering and frozen results", () => {
  for (const type of ["bike", "sweeper", "car"])
    for (const cruise of [false, true]) {
      const s = startRide(type);
      const inputs = { gas: true, left: false, right: false, brake: false };
      const seen = new Set();
      while (!s.finished && s.seconds < 850) {
        const prev = s.d;
        advance(s, inputs, 1 / 120, cruise);
        assert.ok(s.d >= prev && s.d <= end);
        assert.ok(Math.abs(s.offset) <= (type === "bike" ? 1.8 : 5.5));
        seen.add(sector(s.d));
      }
      assert.ok(s.finished);
      assert.deepEqual(
        [...seen],
        segments.map((p) => p[1]),
      );
      if (cruise) assert.equal(s.penalty, 0);
      const frozen = { ...s };
      advance(s, inputs, 0.01, cruise);
      assert.deepEqual(s, frozen);
    }
});

test("Walk's optional layer respects existing owners, the row/ID pair, and the city tree inventory", () => {
  const sites = JSON.parse(gunzipSync(readFileSync(new URL("../walk/sites.dat", import.meta.url))));
  const byRow = new Map(sites.B.map((b) => [b[4], b]));
  for (const record of data) assert.equal(byRow.get(record[0])[0], record[7]);
  const b = data
    .filter((d) => d[1] < 300)
    .slice(0, 3)
    .map((d) => byRow.get(d[0]));
  const records = new Map(data.map((d) => [d[0], d]));
  records.set(b[0][4], [...records.get(b[0][4]).slice(0, 7), "mismatch"]);
  const obj = new Group();
  assert.equal(
    illustrateBank(obj, b, byRow, records, new Set([b[1][0]]), new Set([b[2][4]])).size,
    0,
  );
  assert.equal(obj.children.length, 0);
  const streets = { trees: [inventory.trees[0], [0, 0]], lights: [inventory.lamps[0], [0, 0]] };
  const filtered = localStreets(streets);
  assert.deepEqual(filtered.trees, [[0, 0]]);
  assert.deepEqual(filtered.lights, [[0, 0]]);
  assert.equal(streets.trees.length, 2);
  for (let d = 0; d <= end; d += 25) {
    const p = routePoint("bike", d);
    assert.ok(nearMemorial(p.x, p.y));
  }
  assert.ok(!nearMemorial(0, 0));
});

test("Mass Ave keeps its named studies and Building 1 while the rest of Killian Court retains the dome", () => {
  const sites = JSON.parse(gunzipSync(readFileSync(new URL("../walk/sites.dat", import.meta.url))));
  const byRow = new Map(sites.B.map((b) => [b[4], b]));
  const records = new Map(data.map((d) => [d[0], d]));
  const nearby = [3741, 3800, 17064, 17066, 17067, 17068, 17172].map((r) => byRow.get(r));
  const reserved = new Set(nearby.filter(studyFor).map((b) => b[4]));
  assert.deepEqual(reserved, new Set([3741, 3800, 17064, 17066]));
  const obj = new Group(), otherWings = new Set([17067, 17068, 17172, 17173]);
  assert.deepEqual(illustrateBank(obj, nearby, byRow, records, new Set(), reserved), otherWings);
  assert.equal(obj.children.length, 1);
  const court = obj.children[0];
  assert.deepEqual(new Set(court.userData.rows), otherWings);
  assert.ok(Math.abs(new Box3().setFromObject(court).max.y - 149.1) < 0.01);
  // No hidden second shell behind the real Building 1 wall or its pavilion.
  const { index, attributes: { position } } = court.geometry;
  for (let i = 0; i < court.userData.rows.length * 3; i++) {
    const v = index.getX(i);
    assert.ok(position.getX(v) > -250);
    if (position.getX(v) < -165) assert.ok(position.getZ(v) < 470);
  }
});

test("Walk uploads the waterfront wall array once, after a real match and before publishing", async t => {
  const prior = globalThis.OffscreenCanvas;
  globalThis.OffscreenCanvas = class {};
  t.after(() => {
    if (prior === undefined) delete globalThis.OffscreenCanvas;
    else globalThis.OffscreenCanvas = prior;
  });
  const records = new Map(data.filter(d => [18211, 18213].includes(d[0])).map(d => [d[0], d]));
  const nearby = [...records.values()].map(d => [d[7], 0, "BLDG", [], d[0]]);
  const byRow = new Map(nearby.map(b => [b[4], b]));
  let worker, uploads = 0, launches = 0, terminated = 0;
  const pixels = new Uint8Array(atlasBytes);
  const renderer = {
    initTexture(map) {
      assert.equal(map.image.data, pixels);
      assert.equal(map.image.depth * map.image.width * map.image.height * 4, atlasBytes);
      uploads++;
    },
  };
  function draw(group, rows = nearby) {
    return illustrateBankSteps(group, rows, byRow, records, new Set(), new Set(), renderer, () => {
      launches++;
      worker = { terminate() { terminated++; } };
      return worker;
    });
  }
  assert(draw(new Group(), []).next().done);
  assert.equal(launches, 0);
  const first = new Group(), second = new Group();
  const stale = draw(first), active = draw(second);
  const job = stale.next().value;
  assert.equal(active.next().value, job);
  stale.return();
  worker.onmessage({ data: pixels });
  assert.equal(active.next(await job).done, false);
  assert.equal(uploads, 1);
  assert.equal(terminated, 1);
  assert.equal(first.children.length + second.children.length, 0);
  assert.deepEqual(active.next().value, new Set([18211, 18213]));
  assert(second.children.length > 0);
  const next = new Group();
  assert(draw(next).next().done);
  assert.equal(next.children[0].material, second.children[0].material);
  assert.equal(launches, 1);
  assert.equal(uploads, 1);
});
