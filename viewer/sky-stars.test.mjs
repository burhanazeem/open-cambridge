import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import * as T from "three";
import { skyAt } from "./sky-position.mjs";
import { createStarField, starVectors } from "./sky-stars.mjs";
import { gridHeading } from "./streetlinks.mjs";

const catalog = JSON.parse(gunzipSync(readFileSync(new URL("../walk/sky-stars.json.gz", import.meta.url))));
const { stars } = catalog;

test("the magnitude-limited HYG subset carries its own attribution and valid coordinates", () => {
  assert.match(catalog.credit, /David Nash/);
  assert.match(catalog.license, /by-sa\/4\.0/);
  assert.equal(stars.length, 4454);
  assert.equal(new Set(stars.map(s => s[0])).size, stars.length);
  for (const [id, ra, dec, pmra, pmdec, mag, ci] of stars) {
    assert.ok(id > 0 && ra >= 0 && ra < 24 && dec >= -53 && dec <= 90);
    assert.ok(Number.isFinite(pmra) && Number.isFinite(pmdec));
    assert.ok(mag >= -1.5 && mag <= 6 && (ci == null || Number.isFinite(ci)));
  }
});

test("Sirius, Polaris and Vega agree with independent PyEphem angles across seasons and centuries", () => {
  for (const [id, date, alt, az] of [
    [32263, "1776-07-04T16:56:02Z", 30.81125, 188.1957],
    [11734, "1776-07-04T16:56:02Z", 42.21052, 357.44746],
    [90979, "1916-10-14T20:20Z", 73.22877, 95.37787],
    [32263, "2026-12-25T01:00Z", 6.56126, 119.8497],
    [11734, "2026-12-25T01:00Z", 42.9875, .14304],
    [90979, "2026-06-21T19:00Z", -5.84206, 18.88786],
    [90979, "2100-03-08T10:30Z", 68.95504, 90.30134],
  ]) {
    const sky = skyAt(Date.parse(date), 0, 0);
    const { position, velocity } = starVectors(stars.find(s => s[0] === id));
    const dir = position.addScaledVector(velocity, sky.years).normalize()
      .add(sky.aberration).normalize().applyMatrix3(sky.rotation);
    assert.ok(Math.abs(Math.asin(dir.y) * 180 / Math.PI - alt) < .002);
    assert.ok(Math.abs(gridHeading(0, 0, dir.x, -dir.z) - az) < .002);
  }
});

const night = { ...skyAt(Date.parse("2026-12-25T01:00Z"), 0, 0), nightFactor: 1 };
const flush = () => new Promise(resolve => setImmediate(resolve));

test("load once at night, reuse a single buffer and ignore a late response after a mode change", async () => {
  const dome = new T.Mesh();
  let resolve, requests = 0, draws = 0;
  const update = createStarField(dome, () => {
    requests++;
    return new Promise(done => { resolve = done; });
  }, () => draws++, assert.fail);
  update({ nightFactor: 0 }, 1);
  assert.equal(requests, 0);
  update(night, 1);
  update(null, 1);
  update(night, 1);
  update(null, 1);
  resolve(catalog);
  await flush();
  assert.equal(draws, 1);
  assert.equal(requests, 1);
  assert.equal(dome.children.length, 1);
  const [points] = dome.children;
  assert.equal(points.visible, false);
  assert.equal(points.geometry.attributes.position.count, stars.length);
  update(night, 1.45);
  assert.equal(points.material.uniforms.density.value, 1.45);
  assert.ok(points.visible);
  assert.ok(points.material.depthTest && !points.material.depthWrite);
  update({ nightFactor: 0 }, 1);
  assert.equal(points.visible, false);
  assert.equal(requests, 1);
});

test("a missing catalog does not retry every frame and can recover on re-entry", async () => {
  let count = 0;
  const dome = new T.Mesh();
  const update = createStarField(dome, async () => {
    if (!count) throw Error("No data");
    return catalog;
  }, () => {}, () => count++);
  update(night, 1);
  await flush();
  update(night, 1);
  await flush();
  assert.equal(count, 1);
  assert.equal(dome.children.length, 0);
  update(null, 1);
  update(night, 1);
  await flush();
  assert.ok(dome.children[0].visible);
});
