import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { createLighting } from "./lighting.js";
import { gridHeading } from "./streetlinks.mjs";
import { skyAt } from "./sky-position.mjs";
import { createTimedSky } from "./timed-sky.mjs";

const near = (actual, expected, tolerance) =>
  assert.ok(Math.abs(actual - expected) < tolerance, actual + " should be near " + expected);

// Independent PyEphem 4.2.1 fixtures. See walk/SKY.md for the observer and method.
test("geometric Sun matches PyEphem and faces true north on the map grid", () => {
  for (const [date, altitude, azimuth] of [
    ["1776-07-04T16:56:02Z", 70.37673, 185.21842],
    ["1916-10-14T20:20Z", 17.28877, 240.81564],
    ["2026-06-21T19:00Z", 56.49021, 246.24867],
    ["2026-12-21T20:00Z", 9.99529, 224.96157],
    ["2026-12-25T01:00Z", -40.25178, 273.90356],
    ["2100-03-08T10:30Z", -7.85326, 89.30693],
  ]) {
    const { sun } = skyAt(Date.parse(date), 0, 0);
    near(sun.altitude, altitude, .01);
    near(sun.azimuth, azimuth, .01);
    near(gridHeading(0, 0, sun.direction.x, -sun.direction.z), azimuth, .01);
    near(sun.direction.length(), 1, 1e-10);
    near(sun.radius * 180 / Math.PI, .266, .006);
  }
});

test("Time Machine aims shadows at the actual Sun, including on corridors and phones", () => {
  const light = new T.DirectionalLight(), dome = new T.Mesh();
  const controller = createLighting(light, new T.HemisphereLight(), dome, new T.FogExp2());
  const timed = createTimedSky(controller);
  controller.corridor(true);
  for (const [date, day] of [["2026-12-21T20:00Z", true], ["2026-12-25T01:00Z", false]]) {
    const look = timed(Date.parse(date), 5855, -2447);
    assert.equal(controller.set("time", false, true, look), day);
    controller.aim(5855, -2447);
    const actual = light.position.clone().sub(light.target.position).normalize();
    near(actual.distanceTo(look.sun.direction), 0, 1e-9);
    near(actual.distanceTo(dome.material.uniforms.towardSun.value), 0, 1e-9);
    assert.equal(dome.material, look.dome);
    assert.equal(light.intensity > 0, day);
    assert.equal(Math.sign(actual.y), day ? 1 : -1);
    controller.set("time", true, false, look);
    assert.equal(dome.visible, false);
    controller.set("springAfterRain", false);
    assert.notEqual(dome.material, look.dome);
  }
});
