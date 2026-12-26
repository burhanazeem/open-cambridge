import assert from "node:assert/strict";
import test from "node:test";
import * as T from "three";
import { path, clock, sample, bend, drive, end, createDrive, sector, segments } from "./memorial-course.mjs";
import { addRoad } from "./memorial-road.mjs";
import route from "../walk/memorial-route.json" with { type: "json" };
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";

test("Westbound line connects every selected Memorial Dr centerline from First St to Gerrys Landing Rd", () => {
  const { paths } = JSON.parse(gunzipSync(readFileSync(new URL("../walk/streets.json.gz", import.meta.url))));
  const links = paths.filter(([name]) => name === "Memorial Dr");
  let count = 0,
    index = 0;
  while (index < route.length - 1) {
    const seg = links.find(([, p]) => p.every((n, i) => n / 10 === route[index + (i >> 1)]?.[i % 2]));
    assert.ok(seg);
    index += seg[1].length / 2 - 1;
    count++;
  }
  assert.equal(count, 30);
  assert.equal(index, route.length - 1);
  assert.deepEqual(route[0], [8980.6, -5697.7]);
  assert.deepEqual(route.at(-1), [-6052.7, -1879.2]);
  assert.equal((end / 5280).toFixed(2), "4.03");
});

test("Stations keep a continuous pavement, grade and heading", () => {
  let previous;
  for (let d = 0; d <= end; d++) {
    const p = sample(d);
    assert.ok(Object.values(p).every(Number.isFinite));
    assert.ok(Math.abs(p.grade) < 0.083);
    if (previous) {
      const length = Math.hypot(p.x - previous.x, p.y - previous.y);
      assert.ok(length > 0.65 && length < 1.32, JSON.stringify({ d, length }));
      assert.ok(Math.abs(Math.sin(previous.yaw - p.yaw)) < 0.023);
    }
    previous = p;
  }
  assert.ok(sample(4344).h < -13);
  assert.ok(sample(9560).h > 22);
  assert.equal(path.length, 4257);
});

test("Meshes for pavement, decks and water have finite coordinates and valid triangles", () => {
  const scene = new T.Scene();
  addRoad(scene, null, new T.MeshBasicMaterial());
  assert.ok(scene.children.length > 90);
  for (const { geometry } of scene.children) {
    for (const a of Object.values(geometry.attributes)) assert.ok(a.array.every(Number.isFinite));
    assert.equal(geometry.index.count % 3, 0);
    assert.ok(geometry.index.array.every((i) => i < geometry.attributes.position.count));
    geometry.dispose();
  }
});

function run(style, dt = 1 / 120) {
  const s = createDrive(),
    places = new Set();
  while (!s.finished && s.seconds < 500) {
    const turn = bend(s.d + 31) * s.speed * s.speed;
    const inputs = {
      gas: true,
      brake: false,
      left: style === "steer" && turn < -22,
      right: style === "steer" && turn > 22,
    };
    drive(s, inputs, dt, style === "cruise");
    places.add(sector(s.d));
    assert.ok(Math.abs(s.offset) <= 5.5);
  }
  assert.deepEqual(
    [...places],
    segments.map((p) => p[1]),
  );
  assert.equal(s.finished, true);
  assert.equal(s.d, end);
  const done = { ...s };
  drive(s, {}, 1 / 60);
  assert.deepEqual(s, done);
  return s;
}

test("Both modes reach the finish and steering can beat a gas-only time", () => {
  const cruise = run("cruise"),
    flat = run("flat"),
    clean = run("steer");
  assert.equal(cruise.penalty, 0);
  assert.ok(cruise.seconds > 300);
  assert.ok(flat.penalty > 0);
  assert.equal(clean.penalty, 0);
  assert.ok(clean.seconds < flat.seconds);
  assert.ok(Math.abs(run("steer", 1 / 90).seconds - clean.seconds) < 0.3);
  assert.equal(clock(67.128), "1:07.12");
});

test("Braking stops the car without reversing", () => {
  const s = createDrive();
  s.speed = 55;
  for (let i = 0; i < 360; i++) drive(s, { brake: true, gas: false, right: false, left: false }, 1 / 120);
  assert.equal(s.speed, 0);
  assert.ok(s.d > 30 && s.d < 32);
});
