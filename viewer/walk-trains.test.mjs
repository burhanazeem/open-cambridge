import test from "node:test";
import assert from "node:assert/strict";
import { Color, Group } from "three";
import fleet from "../data/train-fleet.json" with { type: "json" };
import { runningSurface } from "./rail-finish.mjs";
import { walkTrains, carsAt, carGeometry, seriesAt, inWater, yawFor, CONSISTS } from "./walk-trains.js";
import { local, measure } from "./rail.js";

test("cars trail the head along the line and stop at its start", () => {
  const line = [[0, 0], [0, 1000]], cum = measure(line);
  const spec = CONSISTS.Red, L = spec.length;
  const cars = carsAt(line, cum, 500, spec);
  assert.equal(cars.length, 6);
  assert.ok(Math.abs(cars[0].center[1] - (500 - L / 2)) < 1e-9);
  assert.ok(Math.abs(cars[1].center[1] - (500 - L - 3 - L / 2)) < 1e-9);
  assert.ok(cars.every(c => Math.abs(c.heading) < 1e-9));
  assert.equal(carsAt(line, cum, 100, CONSISTS.Red).length, 1);
});

test("commuter trains lead with a locomotive", () => {
  const line = [[0, 0], [1000, 0]], cum = measure(line);
  const cars = carsAt(line, cum, 900, CONSISTS["CR-Fitchburg"]);
  assert.equal(cars[0].lead, true);
  assert.equal(cars[0].length, CONSISTS["CR-Fitchburg"].lead.length);
  assert.equal(cars.length, 7);
});

test("depth series interpolate and tolerate unknown values", () => {
  const cum = [0, 100, 200];
  assert.equal(seriesAt([10, 30, 0], cum, 50), 20);
  assert.equal(seriesAt([10, null, 0], cum, 50), 10);
  assert.equal(seriesAt([10, 30, 0], cum, 500), 0);
});

test("water test reads rings in tenths of a foot", () => {
  const water = [[[0, 0, 1000, 0, 1000, 1000, 0, 1000, 0, 0]]];
  assert.equal(inWater(50, 50, water), true);
  assert.equal(inWater(150, 50, water), false);
});

test("cars point along the track on a diagonal", () => {
  // Due northeast in local east/north feet, like Massachusetts Avenue's bearing family.
  const line = [[0, 0], [600, 600]], cum = measure(line);
  for (const car of carsAt(line, cum, 800, CONSISTS.Red)) {
    const yaw = yawFor(car.heading);
    // Three.js turns local +z (0, 0, 1) about y to (sin yaw, 0, cos yaw); scene z is south.
    const east = Math.sin(yaw), north = -Math.cos(yaw);
    assert.ok(Math.abs(east - Math.SQRT1_2) < 1e-9 && Math.abs(north - Math.SQRT1_2) < 1e-9);
  }
});

test("car models follow the fleet size and Railwayback's profile", () => {
  for (const [route, variant] of [["Red", "head"], ["Green-E", "car"], ["CR-Fitchburg", "loco"]]) {
    const spec = CONSISTS[route], g = carGeometry(spec, variant);
    g.computeBoundingBox();
    const b = g.boundingBox, look = variant === "loco" ? { ...spec, ...spec.lead } : spec;
    assert.ok(Math.abs(b.max.z - b.min.z - look.length) < 0.01, route + " length");
    assert.ok(b.max.x - b.min.x <= spec.width * 1.011 && b.max.x - b.min.x >= spec.width * 0.99, route + " width");
    assert.ok(b.min.y > 0, route + " sits on the rails");
    assert.ok(g.attributes.color.count === g.attributes.position.count, route + " colors");
  }
});

function tint(mesh, slot = 0) {
  const color = new Color();
  mesh.getColorAt(slot, color);
  return color.getHexString();
}

test("a Green Line ride tracks the elevated pivot and tints both halves of each car independently", async t => {
  const a = { longitude: -71.12, latitude: 42.37, bearing: 0, updated_at: new Date().toISOString() };
  const [x, y] = local(a.longitude, a.latitude);
  const target = { route: "Green-E", vehicleId: "first", tripId: "trip-first" };
  const train = (id, label, latitude) => ({
    id, attributes: { ...a, latitude, carriages: [{ label }] },
    relationships: { route: { data: { id: target.route } }, trip: { data: { id: "trip-" + id } } },
  });
  const vehicles = [train("first", "3811", a.latitude), train("second", "3812", a.latitude - .0005)];
  const line = [[x - 35, y - 600], [x - 5, y - 36], [x, y], [x, y + 120]];
  const sources = {
    "data/service-shapes.json": { shapes: [{ id: "line", route: target.route, line }] },
    "data/rail-depth.json": { shapes: [{ id: "line", grade: [4, 4, 4, 4], height_ft: [22, 22, 22, 22] }] },
    "data/train-fleet.json": fleet,
  };
  t.mock.method(globalThis, "fetch", async url => Response.json(sources[url] || { data: vehicles }));
  let poll;
  t.mock.method(globalThis, "setTimeout", fn => { poll = fn; });
  const trains = await walkTrains(new Group(), [], { enabled: true, elevationAt: () => 43 });
  trains.visible = true;
  t.after(() => { trains.visible = false; });
  await new Promise(resolve => setImmediate(resolve));
  const active = () => trains.group.children.filter(m => m.userData.cars && m.count);
  const colorFor = v => v.id === "first" ? "#e4513d" : "#25ba94";
  trains.update(x, y, target, colorFor);
  assert.equal(trains.count, 2);
  assert.equal(active().length, 3);
  assert.equal(trains.pose.lift, 43 + runningSurface(22));
  for (const mesh of active()) {
    assert.deepEqual([tint(mesh), tint(mesh, 1)], ["e4513d", "25ba94"]);
    assert.equal(mesh.geometry.attributes.numbering.getX(0), 3811);
    assert.equal(mesh.geometry.attributes.numbering.getX(1), 3812);
    const { at, lift } = trains.pose;
    const position = mesh.instanceMatrix.array.slice(12, 15);
    assert.ok([at[0], lift, -at[1]].every((v, i) => Math.abs(position[i] - v) < .001));
  }
  vehicles.reverse();
  await poll();
  trains.update(x, y, target, colorFor);
  for (const mesh of active()) {
    assert.deepEqual([tint(mesh), tint(mesh, 1)], ["25ba94", "e4513d"]);
    assert.equal(mesh.geometry.attributes.numbering.getX(1), 3811);
  }
  trains.update(x + 700, y, target, colorFor);
  assert.equal(active().length, 1);
  assert.deepEqual([tint(active()[0]), tint(active()[0], 1)], ["25ba94", "e4513d"]);
  trains.update(x, y, target);
  for (const mesh of active()) assert.deepEqual([tint(mesh), tint(mesh, 1)], ["ffffff", "ffffff"]);
  trains.visible = false;
  assert.equal(trains.pose, null);
  assert.equal(trains.count, 0);
  assert.deepEqual(active(), []);
});

test("X-ray ride follows the lead car and ends on stale data or a different trip", async t => {
  const attributes = { longitude: -71.12, latitude: 42.37, bearing: 0, updated_at: new Date().toISOString() };
  const [x, y] = local(attributes.longitude, attributes.latitude);
  const target = { route: "Red", vehicleId: "train", tripId: "trip" };
  const vehicle = { id: "train", attributes, relationships: { route: { data: { id: "Red" } }, trip: { data: { id: "trip" } } } };
  const sources = {
    "data/service-shapes.json": { shapes: [{ id: "line", route: "Red", line: [[x, y - 600], [x, y + 100]] }] },
    "data/rail-depth.json": { shapes: [{ id: "line", grade: [7, 7], depth_ft: [30, 30] }] },
    "data/train-fleet.json": {},
  };
  t.mock.method(globalThis, "fetch", async url => Response.json(sources[url] || { data: [vehicle] }));
  let poll;
  t.mock.method(globalThis, "setTimeout", fn => { poll = fn; });
  const trains = await walkTrains(new Group(), [], { enabled: true, elevationAt: () => 65 });
  trains.visible = true;
  t.after(() => { trains.visible = false; });
  await new Promise(resolve => setImmediate(resolve));
  trains.update(x, y, target);
  assert.equal(trains.pose, null, "underground cars unavailable without X-ray");
  trains.xray = true;
  trains.update(x, y, target, () => "#ffb02e");
  assert.equal(trains.pose.lift, 35);
  assert.equal(trains.pose.depth, 30);
  const ghosts = trains.group.children.filter(m => m.userData.cars && m.count);
  assert.equal(ghosts.reduce((total, m) => total + m.count, 0), CONSISTS.Red.cars);
  for (const mesh of ghosts) assert.equal(tint(mesh), "ffb02e");
  assert.ok(Math.abs(trains.pose.at[1] - y + CONSISTS.Red.length / 2) < 1e-6);
  vehicle.relationships.trip.data.id = "next";
  await poll();
  trains.update(x, y, target);
  assert.equal(trains.pose, null);
  attributes.updated_at = new Date(Date.now() - 180000).toISOString();
  await poll();
  trains.update(x, y, { ...target, tripId: "next" });
  assert.equal(trains.pose, null);
});
