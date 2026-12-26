import test from "node:test";
import assert from "node:assert/strict";
import { Group, Color } from "three";
import { local } from "./rail.js";
import { BUS, badgeText, glide, headingFor, onStreet, walkBuses } from "./walk-buses.js";
import { carGeometry } from "./walk-trains.js";

test("bearings become headings clockwise from north", () => {
  assert.equal(headingFor(0), 0);
  assert.ok(Math.abs(headingFor(90) - Math.PI / 2) < 1e-12);
  assert.equal(headingFor(undefined), null);
});

test("a drawn bus glides toward its report and jumps when far or new", () => {
  assert.deepEqual(glide(null, [10, 20], 1, 0.1), { at: [10, 20], heading: 1 });
  const moved = glide({ at: [0, 0], heading: 0 }, [100, 0], Math.PI / 2, 1, 45);
  assert.deepEqual(moved.at, [45, 0]);
  assert.ok(moved.heading > 0 && moved.heading <= Math.PI / 2);
  assert.deepEqual(glide({ at: [0, 0], heading: 0 }, [5000, 0], null, 0.1).at, [5000, 0]);
  assert.equal(glide({ at: [0, 0], heading: 2 }, [1, 0], null, 0.1).heading, 2);
});

test("turns take the short way round", () => {
  const h = glide({ at: [0, 0], heading: 0.1 }, [0, 0], 2 * Math.PI - 0.1, 0.1).heading;
  assert.ok(h < 0.1, "turned left across north, not right round");
});

test("the bus is 40 by 8.5 feet and about 11 feet tall", () => {
  const g = carGeometry(BUS, "car");
  g.computeBoundingBox();
  const b = g.boundingBox;
  assert.ok(Math.abs(b.max.z - b.min.z - 40) < 0.01);
  assert.ok(Math.abs(b.max.x - b.min.x - 8.5 * 1.01) < 0.01);
  assert.ok(b.max.y > 10 && b.max.y < 12, "height " + b.max.y);
});

test("badges show the route's public name", () => {
  assert.equal(badgeText({ name: "SL5" }, { route: "751" }), "SL5");
  assert.equal(badgeText(undefined, { route: "77" }), "77");
});

import { createNavigator } from "./navigation.mjs";

// An L of two streets: north along x = 0, then east along y = 1000.
// Paths store tenths of a foot, as the City data does (navigation.mjs).
const nav = createNavigator([["Main St", [0, 0, 0, 10000], 1, 1, 2], ["Cross St", [0, 10000, 10000, 10000], 1, 2, 3]]);

test("a bus moves onto the street, into the right-hand lane for its direction", () => {
  const north = onStreet(nav, [20, 500], 0);
  assert.deepEqual(north.at.map(Math.round), [6, 500]);
  assert.ok(Math.abs(north.heading) < 1e-9);
  const south = onStreet(nav, [20, 500], Math.PI);
  assert.deepEqual(south.at.map(Math.round), [-6, 500]);
  assert.ok(Math.abs(Math.abs(south.heading) - Math.PI) < 1e-9);
});

test("a bus far from any street is not drawn", () => {
  assert.equal(onStreet(nav, [300, 500], 0), null);
});

test("a point on the corner's chord is pulled back onto a street", () => {
  // Halfway between a report on Main St and one on Cross St, inside the block.
  const kept = onStreet(nav, [25, 975], Math.PI / 4);
  const offStreet = Math.min(Math.abs(kept.at[0]), Math.abs(kept.at[1] - 1000));
  assert.ok(offStreet <= 6 + 1e-9, "within a lane of a centerline, got " + kept.at);
});

test("at a corner the bus keeps to the street that runs its way", () => {
  // Reported just past the corner, heading north: nearest is Cross St, but Main St runs north.
  const kept = onStreet(nav, [14, 992], 0);   // 8 ft from Cross St, 14 ft from Main St
  assert.ok(Math.abs(kept.heading) < 1e-9, "heading north, got " + kept.heading);
  assert.ok(Math.abs(kept.at[0] - 6) < 1e-9);
});

test("live buses reuse snaps, refresh picking data and redraw only visible changes", async (t) => {
  const attributes = { longitude: -71.12, latitude: 42.37, bearing: 0, updated_at: new Date().toISOString() };
  const [x, y] = local(attributes.longitude, attributes.latitude);
  const routes = [{ id: "1", patterns: [{ line: [[x, y - 100], [x, y + 100]] }] }];
  const vehicle = { id: "bus", attributes, relationships: { route: { data: { id: "1" } }, trip: { data: { id: "trip" } } } };
  const target = { route: "1", vehicleId: "bus", tripId: "trip" };
  t.mock.method(globalThis, "fetch", async url =>
    Response.json(url === "data/bus-routes.json" ? { routes } : { data: [vehicle] }));
  let poll;
  t.mock.method(globalThis, "setTimeout", fn => { poll = fn; });
  const noop = () => {};
  const ctx = { beginPath: noop, roundRect: noop, fill: noop, stroke: noop, fillText: noop };
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) };
  t.after(() => { delete globalThis.document; });

  const street = createNavigator([["Main", [x * 10, (y - 500) * 10, x * 10, (y + 500) * 10], 1, 1, 2]]);
  const nearest = t.mock.fn(street.nearest);
  const buses = await walkBuses(new Group(), { ...street, nearest });
  buses.visible = true;
  await new Promise(resolve => setImmediate(resolve));
  t.after(() => { buses.visible = false; });
  assert.equal(buses.update(x, y), 1);
  assert.equal(buses.changed, true);
  const initial = nearest.mock.callCount();
  assert.ok(initial > 0);
  const mesh = buses.group.children[0], version = mesh.instanceMatrix.version;
  for (let i = 0; i < 60; i++) buses.update(x, y);
  attributes.label = "new label";
  await poll();
  buses.update(x, y);
  assert.equal(buses.pick({ intersectObject: () => [{ instanceId: 0 }] }).vehicle.label, "new label");
  assert.equal(buses.changed, false);
  assert.equal(mesh.instanceMatrix.version, version);
  assert.equal(nearest.mock.callCount(), initial);

  assert.equal(buses.update(x, y, target, () => "#e4513d"), 1);
  assert.ok(Math.abs(buses.pose.at[0] - x - 6) < 1e-6, "camera follows the drawn lane, not raw GPS");
  const color = new Color();
  mesh.getColorAt(0, color);
  assert.equal(color.getHexString(), "e4513d");
  buses.update(x, y, { ...target, tripId: "other" });
  assert.equal(buses.pose, null);
  mesh.getColorAt(0, color);
  assert.equal(color.getHexString(), "ffffff", "disabling delay colors restores the original materials");
  assert.equal(buses.update(x + 3000, y, target), 0);
  assert.equal(buses.pose, null);
  assert.equal(buses.changed, true);
  assert.equal(buses.update(x, y), 1);
  assert.equal(buses.changed, true);
  assert.equal(nearest.mock.callCount(), initial);
  attributes.bearing = 180;
  await poll();
  buses.update(x, y);
  const turned = nearest.mock.callCount();
  assert.ok(turned > initial);
  attributes.longitude += 0.0005; // outside street range but still near the route
  await poll();
  assert.equal(buses.update(x, y, target), 0);
  assert.equal(buses.pose, null, "no ride position off the mapped street");
  assert.equal(buses.changed, true);
  const missed = nearest.mock.callCount();
  assert.ok(missed > turned);
  await poll();
  assert.equal(buses.update(x, y), 0);
  assert.equal(buses.changed, false);
  assert.equal(nearest.mock.callCount(), missed);
});
