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

test("Moon includes local parallax, angular size, phase and limb orientation", () => {
  for (const [date, altitude, azimuth, fraction] of [
    ["1776-07-04T16:56:02Z", -46.36391, 295.6104, .8784],
    ["1916-10-14T20:20Z", -22.20038, 14.68229, .86284],
    ["2024-04-08T19:29Z", 40.10453, 237.79369, .00005],
    ["2026-06-21T19:00Z", 23.4064, 117.12541, .48858],
    ["2026-12-25T01:00Z", 28.94451, 81.88837, .98461],
    ["2026-12-28T02:00Z", -.54834, 77.13311, .78104],
    ["2100-03-08T10:30Z", 1.13599, 115.5478, .05877],
  ]) {
    const { moon, sun } = skyAt(Date.parse(date), 0, 0);
    near(moon.altitude, altitude, .02);
    near(moon.azimuth, azimuth, .02);
    // PyEphem reports a geocentric percentage. The viewer uses the
    // topocentric direction, so allow a percentage point here.
    near(moon.fraction, fraction, .01);
    near(moon.radius * 180 / Math.PI, .26, .03);
    near(moon.light.length(), 1, 1e-10);
    const delta = (sun.azimuth - moon.azimuth) * Math.PI / 180;
    assert.equal(Math.sign(Math.cos(moon.limb * Math.PI / 180)), Math.sign(Math.sin(delta)));
  }
});

test("a daytime conjunction aligns the two discs, even with the Sun well above the horizon", () => {
  const { sun, moon } = skyAt(Date.parse("2024-04-08T19:29Z"), 0, 0);
  assert.ok(moon.fraction < .001);
  assert.ok(sun.direction.angleTo(moon.direction) < sun.radius + moon.radius);
  assert.ok(moon.altitude > 40);
});
