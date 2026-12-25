import test from "node:test";
import assert from "node:assert/strict";
import { carsAt, carGeometry, seriesAt, inWater, yawFor, CONSISTS } from "./walk-trains.js";
import { measure } from "./rail.js";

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
