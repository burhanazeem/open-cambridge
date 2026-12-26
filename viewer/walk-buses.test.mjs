import test from "node:test";
import assert from "node:assert/strict";
import { Color, Group, Raycaster, Vector3 } from "three";
import { local } from "./rail.js";
import { BUS, badgeText, glide, headingFor, onStreet, stopStatus, walkBuses } from "./walk-buses.js";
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

async function liveBus(t, terrain) {
  const attributes = { longitude: -71.12, latitude: 42.37, bearing: 0, direction_id: 0, updated_at: new Date().toISOString() };
  const [x, y] = local(attributes.longitude, attributes.latitude);
  const line = [[x, y - 100], [x, y + 100]];
  const routes = [{ id: "1", patterns: [
    { direction: 0, toward: "Harvard Square", line }, { direction: 1, toward: "Nubian Station", line },
  ] }];
  const trip = { type: "trip", id: "trip", attributes: {} };
  const vehicle = { id: "bus", attributes, relationships: { route: { data: { id: "1" } }, trip: { data: { id: trip.id } } } };
  const target = { route: "1", vehicleId: "bus", tripId: trip.id };
  const feed = { data: [vehicle], included: [trip] };
  t.mock.method(globalThis, "fetch", async url =>
    Response.json(url === "data/bus-routes.json" ? { routes } : feed));
  let poll;
  t.mock.method(globalThis, "setTimeout", fn => { poll = fn; });
  const noop = () => {};
  globalThis.document = { createElement: () => ({
    getContext() {
      return { beginPath: noop, roundRect: noop, fill: noop, stroke: noop, fillText: text => { this.text = text; } };
    },
  }) };
  t.after(() => { delete globalThis.document; });

  const street = createNavigator([["Main", [x * 10, (y - 500) * 10, x * 10, (y + 500) * 10], 1, 1, 2]]);
  const nearest = t.mock.fn(street.nearest);
  const buses = await walkBuses(new Group(), { ...street, nearest }, terrain);
  buses.visible = true;
  await new Promise(resolve => setImmediate(resolve));
  t.after(() => { buses.visible = false; });
  return { x, y, buses, nearest, attributes, trip, target, vehicle, feed, poll: () => poll() };
}

test("bus labels protect parked vehicles, release old boards and repaint after a layer switch", async t => {
  const { x, y, buses, feed, vehicle, poll } = await liveBus(t);
  const boards = () => buses.group.children.filter(m => m.isMesh && !m.isInstancedMesh && m.visible);
  buses.update(x, y);
  const parked = boards()[0].material;
  for (let i = 0; i < 20; i++) {
    const id = "extra-" + i, bus = structuredClone(vehicle);
    bus.id = bus.relationships.trip.data.id = id;
    feed.data.push(bus);
    feed.included.push({ type: "trip", id, attributes: { headsign: id } });
  }
  await poll();
  assert.equal(buses.update(x, y), 21);
  const labels = new Set(boards().map(m => m.material));
  assert.equal(labels.size, 22, "one route number and 21 shared front and side signs");
  let textures = 0, materials = 0;
  for (const label of labels) {
    assert.ok(label.map, "visible destinations take priority over the cache limit");
    label.map.addEventListener("dispose", () => textures++);
    label.addEventListener("dispose", () => materials++);
  }
  feed.data.length = 1;
  await poll();
  assert.equal(buses.update(x, y), 1);
  assert.deepEqual([textures, materials], [6, 6]);
  assert.equal(boards()[0].material, parked);
  assert.equal(parked.map.image.text, "1  HARVARD SQUARE");
  buses.update(x + 500, y);
  const badge = buses.group.children.find(m => m.isSprite && m.visible);
  const oldBadge = badge.material;
  oldBadge.map.addEventListener("dispose", () => textures++);
  oldBadge.addEventListener("dispose", () => materials++);
  buses.update(x, y);
  assert.equal(boards()[0].material, parked);
  buses.visible = false;
  assert.deepEqual([textures, materials], [23, 23]);
  buses.visible = true;
  await new Promise(resolve => setImmediate(resolve));
  buses.update(x + 500, y);
  assert.notEqual(badge.material, oldBadge);
  assert.equal(badge.material.map.image.text, "1");
  buses.update(x, y);
  assert.notEqual(boards()[0].material, parked);
  assert.equal(boards()[0].material.map.image.text, "1  HARVARD SQUARE");
});

test("a ride follows the snapped lane at the rendered height and stops if the report becomes invalid", async t => {
  const terrain = { enabled: true, elevationAt: () => 36 };
  const { x, y, buses, target, attributes, vehicle, poll } = await liveBus(t, terrain);
  buses.update(x, y, target);
  assert.ok(Math.abs(buses.pose.at[0] - x - 6) < 1e-6);
  assert.equal(buses.pose.lift, 36);
  terrain.enabled = false;
  buses.update(x, y, target);
  assert.equal(buses.pose.lift, 0);
  buses.update(x + 3000, y, target);
  assert.equal(buses.pose, null);
  for (const age of [121000, -60000]) {
    attributes.updated_at = new Date(Date.now() - age).toISOString();
    await poll();
    buses.update(x, y, target);
    assert.equal(buses.pose, null);
  }
  attributes.updated_at = new Date().toISOString();
  vehicle.relationships.trip.data.id = "next";
  await poll();
  buses.update(x, y, target);
  assert.equal(buses.pose, null, "a reassigned bus cannot be followed on the previous trip");
  const next = { ...target, tripId: "next" };
  buses.update(x, y, next);
  assert.ok(buses.pose);
  attributes.longitude += .0005;
  await poll();
  buses.update(x, y, next);
  assert.equal(buses.pose, null, "no ride position off the mapped street");
});

test("delay changes redraw a parked bus and reset both near and distant models", async t => {
  const { x, y, buses } = await liveBus(t);
  const [near, far] = buses.group.children.filter(m => m.userData.buses);
  const color = new Color();
  buses.update(x, y);
  for (const [offset, mesh, shade] of [[0, near, "#e4513d"], [500, far, "#ffb02e"], [0, near], [500, far]]) {
    const draw = () => buses.update(x + offset, y, null, () => shade);
    draw();
    assert.equal(buses.changed, true);
    mesh.getColorAt(0, color);
    assert.equal(color.getHexString(), shade?.slice(1) || "ffffff");
    const version = mesh.instanceColor.version;
    draw();
    assert.equal(buses.changed, false);
    assert.equal(mesh.instanceColor.version, version);
  }
});

test("a changed trip headsign takes priority over the usual terminus without resnapping the bus", async t => {
  const { x, y, buses, nearest, trip, poll } = await liveBus(t);
  buses.update(x, y);
  const snaps = nearest.mock.callCount();
  for (const [headsign, expected] of [[" Central Sq ", "CENTRAL SQ"], ["", "HARVARD SQUARE"]]) {
    trip.attributes.headsign = headsign;
    await poll();
    buses.update(x, y);
    assert.equal(buses.changed, true);
    const signs = buses.group.children.filter(m => m.isMesh && !m.isInstancedMesh && m.visible);
    assert.deepEqual(signs.map(m => m.material.map.image.text).sort(), ["1", "1  " + expected, "1  " + expected]);
    assert.equal(nearest.mock.callCount(), snaps);
  }
});

test("live buses reuse snaps, refresh picking data and redraw only visible changes", async (t) => {
  const { x, y, buses, nearest, attributes, poll } = await liveBus(t);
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

  assert.equal(buses.update(x + 3000, y), 0);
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
  assert.equal(buses.update(x, y), 0);
  assert.equal(buses.changed, true);
  const missed = nearest.mock.callCount();
  assert.ok(missed > turned);
  await poll();
  assert.equal(buses.update(x, y), 0);
  assert.equal(buses.changed, false);
  assert.equal(nearest.mock.callCount(), missed);
});

test("live buses swap models, signs and picking targets as the viewer moves", async (t) => {
  const { x, y, buses } = await liveBus(t);
  const children = buses.group.children;
  const [near, far] = children.filter(m => m.userData.buses);
  const contact = children.find(m => m.isInstancedMesh && m !== near && m.instanceMatrix === near.instanceMatrix);
  const boards = () => children.filter(m => m.isMesh && !m.isInstancedMesh && m.visible);
  const badges = () => children.filter(m => m.isSprite && m.visible);
  const ray = new Raycaster(new Vector3(x + 35, 6, -y), new Vector3(-1, 0, 0));
  for (const [offset, close, distant] of [[0, 1, 0], [500, 0, 1], [0, 1, 0], [3000, 0, 0]]) {
    assert.equal(buses.update(x + offset, y), close + distant);
    assert.equal(buses.changed, true);
    assert.equal(buses.count, close + distant);
    assert.deepEqual([near.count, far.count, contact.count], [close, distant, close]);
    assert.equal(boards().length, close * 3);
    assert.equal(badges().length, distant);
    if (distant) assert.equal(badges()[0].material.map.image.text, "1");
    assert.equal(buses.pick(ray)?.vehicle.id, close + distant ? "bus" : undefined);
    buses.update(x + offset, y);
    assert.equal(buses.changed, false);
  }
});

test("a direction-only report changes the front and curbside displays of a parked bus", async (t) => {
  const { x, y, buses, nearest, attributes, poll } = await liveBus(t);
  const signs = () => buses.group.children.filter(m => m.isMesh && !m.isInstancedMesh && m.visible)
    .map(m => m.material.map.image.text).sort();
  buses.update(x, y);
  const snaps = nearest.mock.callCount();
  assert.deepEqual(signs(), ["1", "1  HARVARD SQUARE", "1  HARVARD SQUARE"]);
  attributes.direction_id = 1;
  await poll();
  buses.update(x, y);
  assert.equal(buses.changed, true);
  assert.deepEqual(signs(), ["1", "1  NUBIAN STATION", "1  NUBIAN STATION"]);
  assert.equal(nearest.mock.callCount(), snaps);
  buses.update(x, y);
  assert.equal(buses.changed, false);
  buses.visible = false;
  assert.equal(buses.count, 0);
  assert.deepEqual(signs(), []);
});

test("finding a bus uses fresh, on-street reports outside the current draw range", async (t) => {
  const { x, y, buses, attributes, poll } = await liveBus(t);
  assert.equal(buses.update(x + 3000, y), 0);
  const hit = buses.nearestReport(x + 3000, y,"1");
  assert.equal(hit.vehicle.route, "1");
  assert.ok(Math.abs(hit.at[0]-x-6) < .01);
  assert.equal(buses.nearestReport(x,y,"77"),null);
  attributes.updated_at = new Date(Date.now()-121000).toISOString();
  await poll();
  assert.equal(buses.nearestReport(x,y),null);
  attributes.updated_at = new Date().toISOString();
  attributes.longitude += .0005;
  await poll();
  assert.equal(buses.nearestReport(x,y),null);
  buses.visible = false;
  assert.equal(buses.nearestReport(x,y),null);
});

test("a bus status uses only the next stop actually identified in the report", () => {
  assert.equal(stopStatus("IN_TRANSIT_TO", "Massachusetts Ave @ Sidney St"), "En route to Massachusetts Ave @ Sidney St");
  assert.equal(stopStatus("STOPPED_AT","Central Square"), "Stopped at Central Square");
  assert.equal(stopStatus("IN_TRANSIT_TO"), "In transit");
  assert.equal(stopStatus(undefined, "Central Square"), "");
});
