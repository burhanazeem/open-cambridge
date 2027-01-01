import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Group, PerspectiveCamera } from "three";
import { readCity } from "./context.js";
import { createTerrain } from "./terrain.js";
import { createWalls } from "./roam.mjs";
import { createSurfaces } from "./commute-path.mjs";
import { nearbyCar, curbCar } from "./car-entry.mjs";
import { drive, pavement, takeWheel } from "./take-wheel.mjs";
import { commuteCar, walkTraffic } from "./walk-traffic.js";
import { MPH, PLAID_NAME, plaidSpot } from "./plaid.mjs";

const onRoad = () => true;
const start = (speed = 0) => takeWheel({ x: 0, y: 0, heading: 0 }, speed, 16.47, "plaid");
const close = (a, b, tolerance = 1e-7) => assert.ok(Math.abs(a - b) <= tolerance, a + " vs " + b);

test("a standing start crosses 60 mph at 1.99 s and levels at 200 with or without Boost", () => {
  for (const fps of [15, 24, 30, 60, 90, 120, 144]) {
    const body = start(), dt = 1 / fps, input = { gas: true };
    let crossing;
    for (let n = 0; n < 25 * fps; n++) {
      const before = body.speed;
      drive(body, input, dt, null, [], onRoad);
      if (before < 88 && body.speed >= 88) crossing = (n + (88 - before) / (body.speed - before)) * dt;
      assert.ok(body.speed <= 200 * MPH + 1e-8);
    }
    close(crossing, 1.99);
    close(body.speed / MPH, 200);
    body.vz = -.04 * body.speed;
    drive(body, { ...input, boost: true }, .25, null, [], onRoad, null, (x, y) => -.04 * y);
    assert.equal(body.clearance, 0);
    close(body.speed / MPH, 200);
    drive(body, { brake: true }, 1 / fps, null, [], onRoad);
    assert.ok(body.speed / MPH > 190 && body.speed / MPH < 200);
  }
  const body = start();
  drive(body, { gas: true }, 1.99, null, [], onRoad);
  close(body.speed, 88);
  drive(body, { brake: true }, 4, null, [], onRoad);
  close(body.speed, -11);
});

test("Plaid respects grip and automatic pace while ordinary cars keep their own limits", () => {
  const automatic = start(), unpaved = start(), ordinary = takeWheel(start(), 0, 15.5, "sedan");
  drive(automatic, { gas: true, pace: 25 * MPH }, 5, null, [], onRoad);
  close(automatic.speed / MPH, 25);
  drive(unpaved, { gas: true }, 1.99);
  assert.ok(unpaved.speed > 0 && unpaved.speed < 88);
  drive(ordinary, { gas: true }, 4, null, [], onRoad);
  close(ordinary.speed, 40 * 1.467);
  drive(ordinary, { gas: true, boost: true }, .9, null, [], onRoad);
  close(ordinary.speed, 60 * 1.467);
});

test("full-speed contacts cannot skip a thin wall or a stopped car", () => {
  for (const fps of [15, 30, 60, 120]) {
    for (const extra of [0, .12, .5, .95, 2, 3.5]) {
      const car = start(200 * MPH), wall = 16 + extra;
      for (let n = 0; n < Math.ceil(fps / 15); n++)
        drive(car, { gas: true }, 1 / fps, null, [], onRoad, (x, y) => y >= wall && y < wall + .44);
      assert.ok(car.y + car.size / 2 < wall && car.damage.front > 0);
    }
    const car = start(200 * MPH);
    const other = { x: 0, y: 20, heading: Math.PI / 2, size: 15.5, kind: "sedan", speed: 0 };
    for (let n = 0; n < Math.ceil(fps / 15); n++)
      drive(car, { gas: true }, 1 / fps, null, [other], onRoad);
    assert.ok(other.loose && other.vy > 0 && car.damage.front > 0);
  }
});

test("a fast Plaid hits a passing train at grade and clears one overhead", () => {
  for (const fps of [15, 30, 60, 120]) {
    for (const z of [1.4, 20]) {
      const car = start(200 * MPH);
      const train = frame => Object.freeze({
        x: frame * 26 / fps, y: 23, z, heading: Math.PI / 2, pitch: 0, length: 80, width: 10, height: 12,
      });
      for (let n = 0; n < fps * 2 / 15; n++) {
        const rail = { old: train(n), current: train(n + 1) };
        drive(car, { gas: true }, 1 / fps, null, [], onRoad, null, () => 0, [rail]);
      }
      if (z < 2) {
        assert.ok(car.y + car.size / 2 < 18 && car.damage.front > .9 && Math.abs(car.speed) < 5);
      } else {
        close(car.y, 200 * MPH * 2 / 15);
        close(car.speed, 200 * MPH);
        assert.equal(car.damage.front, 0);
      }
    }
  }
});

test("the mapped drive fits the black fastback, and the same car can drive out from rest", async t => {
  const file = path => readFileSync(new URL("../" + path, import.meta.url));
  t.mock.method(globalThis, "fetch", async path => new Response(file(path.split("?")[0])));
  const { B, streets, water } = await readCity();
  const spot = plaidSpot(streets);
  assert.ok(spot);
  assert.equal(plaidSpot({}), undefined);
  assert.equal(plaidSpot({ drives: [...streets.drives, ...streets.drives] }), undefined);
  const walls = createWalls(B), surfaces = createSurfaces(streets);
  const driveSurface = pavement({ roads: streets.drives });
  const terrain = createTerrain(JSON.parse(file("data/terrain.json")), water);
  const { x, y, heading } = spot, s = Math.sin(heading), c = Math.cos(heading);
  const xy = (forward, left) => [x + s * forward - c * left, y + c * forward + s * left];
  const blocked = (px, py) => !surfaces.road(px, py) && walls.inside(px, py);
  const parked = commuteCar(spot), [mesh] = parked.group.children;
  const geometry = mesh.geometry, { position, part, hub, tint } = geometry.attributes;
  assert.equal(parked.group.name, PLAID_NAME);
  assert.ok(Math.max(tint.getX(0), tint.getY(0), tint.getZ(0)) < .01);
  assert.deepEqual([...new Set(part.array)].sort(), [0, 1, 2, 3, 4]);
  const wheels = new Set();
  for (let i = 0; i < position.count; i++) {
    const point = xy(-position.getZ(i), -position.getX(i));
    assert.ok(driveSurface(...point) && !blocked(...point) && !surfaces.walk(...point));
    if (hub.getX(i)) wheels.add(Math.sign(position.getX(i)) + "/" + hub.getY(i));
  }
  assert.equal(wheels.size, 4);
  const [px, py] = xy(11, 3), walker = { x: px, y: py };
  assert.equal(nearbyCar(walker, heading + Math.PI, [], [spot], (...args) => walls.reach(...args) === 1), spot);
  const scene = new Group(), camera = new PerspectiveCamera();
  camera.position.set(px, 5, -py);
  // Keep the driveway available while other parked cars are drawn
  // on this block, including with simulated traffic switched off.
  let layer;
  const fixed = [spot];
  const traffic = await walkTraffic(scene, terrain, false, streets,
    (east, north) => layer?.parked(east, north, fixed) ?? fixed);
  layer = traffic.parking();
  layer.update(x, y, true);
  const positions = layer.parked(undefined, undefined, fixed);
  assert.equal(positions.filter(car => car === spot).length, 1);
  assert.ok(positions.some(car => car.illustration));
  for (const car of positions) if (car.illustration)
    assert.ok(Math.hypot(car.x - x, car.y - y) > 17);
  layer.update(x, y, false);
  assert.deepEqual(layer.parked(x, y, fixed), fixed);
  layer.update(x, y, true);
  traffic.setTime("weekday", 780);
  traffic.update(x, y, 0, false, camera);
  traffic.board(curbCar(spot), true);
  assert.ok(traffic.takeOver());
  traffic.board(traffic.chosen, false);
  traffic.update(x, y, 0, false, camera);
  const active = traffic.group.children.find(o => o.name === "Simulated plaid");
  assert.equal(active.count, 1);
  assert.deepEqual(active.geometry.attributes.position.array, position.array);
  assert.deepEqual(active.geometry.attributes.tint.array.slice(0, 4), tint.array);
  assert.equal(traffic.ridden().mph, 0);
  close(traffic.ridden().lift, terrain.elevationAt(x, y) + .33);
  assert.ok(traffic.card().rows.some(([, value]) => value === PLAID_NAME));
  let road = false;
  for (let n = 0; n < 120; n++) {
    const w = traffic.steer({ gas: true }, 1 / 60, blocked);
    assert.equal(w.bumped, false);
    if (surfaces.road(w.x, w.y)) {
      road = true;
      break;
    }
  }
  assert.ok(road);
  // Pull out gently in either direction. Follow the real road outlines,
  // walls, time-stepped traffic and grip rather than just the initial pose.
  for (const [turnAt, direction] of [[12, "right"], [22, "left"]]) {
    traffic.board(null);
    traffic.setTime("weekday", 780);
    traffic.update(x, y, 0, false, camera);
    assert.equal(active.count, 0);
    traffic.board(curbCar(spot), false);
    assert.ok(traffic.takeOver());
    let w = traffic.chosen.wheel;
    for (let n = 0; n < 300; n++) {
      const forward = (w.x - x) * s + (w.y - y) * c;
      const steer = forward > turnAt && Math.abs(w.heading - heading) < Math.PI / 2 - .077;
      w = traffic.steer({ gas: w.speed < 17, [direction]: steer }, 1 / 60, blocked);
      traffic.advance(1 / 60);
      traffic.update(w.x, w.y, 1 / 60, false, camera);
      assert.ok(!w.bumped);
      if (Math.abs(w.heading - heading) > 1.4) assert.ok(surfaces.road(w.x, w.y));
    }
    close(w.heading - heading, (direction === "left" ? -1 : 1) * Math.PI / 2, .04);
  }
});
