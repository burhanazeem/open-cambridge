import test from "node:test";
import assert from "node:assert/strict";
import { dayBounds, firstInstant, lastInstant, instants, localFields, skyInstant, skyURL, skyView } from "./sky-clock.mjs";

test("sky viewing angles are optional, bounded and cleared on return to live", () => {
  const url = new URL("https://example.com/walk.html?light=time&skyView=90,-45");
  assert.deepEqual(skyView(url.searchParams), { yaw: Math.PI / 2, tilt: -Math.PI / 4 });
  assert.equal(skyURL(url, "live").searchParams.has("skyView"), false);
  for (const bad of ["", "30", "1,90", "Infinity,2", "0,NaN", "1,2,3", "-361,3"]) {
    assert.equal(skyView(new URLSearchParams({ skyView: bad })), null);
  }
});

test("Cambridge wall times do not depend on the viewer's time zone", () => {
  assert.deepEqual(instants("2026-06-21", "15:00"), [Date.parse("2026-06-21T19:00Z")]);
  assert.deepEqual(instants("2026-12-21", "15:00:23"), [Date.parse("2026-12-21T20:00:23Z")]);
  assert.equal(localFields(firstInstant).day, "1600-01-01");
  assert.equal(localFields(lastInstant).day, "2200-12-31");
  for (const day of ["1600-01-01", "1776-07-04", "1916-10-14", "2000-02-29", "2200-12-31"]) {
    const [ms] = instants(day, "04:03:02");
    assert.equal(localFields(ms).day, day);
    assert.equal(localFields(ms).time, "04:03:02");
  }
  assert.deepEqual(instants("1900-02-29", "10:45"), []);
  assert.deepEqual(instants("2026-02-01", "24:00"), []);
});

test("the time rail spans the actual Cambridge day, skipping gaps and including both folds", () => {
  for (const [day, hours] of [["2026-03-08", 23], ["2026-11-01", 25], ["2026-12-31", 24]]) {
    const [start, end] = dayBounds(day);
    assert.equal(end - start, hours * 3600000);
    assert.equal(localFields(start).time, "00:00:00");
    assert.equal(localFields(end - 1000).time, "23:59:59");
  }
  assert.deepEqual(instants("2026-03-08", "02:15"), []);
  const folds = instants("2026-11-01", "01:15");
  assert.deepEqual(folds, [Date.parse("2026-11-01T05:15Z"), Date.parse("2026-11-01T06:15Z")]);
  assert.notEqual(localFields(folds[0]).zone, localFields(folds[1]).zone);
});

test("sky URLs preserve location and shop settings and freeze each instant to the second", () => {
  const base = "https://example.com/walk.html?at=2026-03-01T14:00&bike=1#street=central";
  for (const ms of [firstInstant, lastInstant, ...instants("2026-11-01", "01:30:15")]) {
    const link = skyURL(base, "time", ms);
    assert.equal(skyInstant(link.searchParams), ms);
    assert.equal(link.hash, "#street=central");
    assert.equal(link.searchParams.get("at"), "2026-03-01T14:00");
    assert.equal(link.searchParams.get("bike"), "1");
    assert.equal(skyURL(link, "live").searchParams.get("sky"), null);
    assert.equal(skyURL(link, "springAfterRain").searchParams.has("light"), false);
  }
  for (const bad of ["", "2026-02-31T15:00Z", "tomorrow", "2026-11-01T01:30", "2250-01-01T00:00Z"]) {
    assert.equal(skyInstant(new URLSearchParams({ sky: bad }), 12345), 12000);
  }
});
