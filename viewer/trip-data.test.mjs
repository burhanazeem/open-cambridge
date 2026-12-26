import test from "node:test";
import assert from "node:assert/strict";
import { local } from "./rail.js";
import { catalog, delayColors, delayStyle, localTime, predictionUrl, predictions, rideTarget } from "./trip-data.js";

// Invented MBTA V3 records. Keep the clock fixed, including on machines outside Massachusetts.
const now = Date.parse("2026-12-25T19:20:00-05:00");
const at = seconds => new Date(now + seconds * 1000).toISOString();
const link = (type, id) => ({ data: { type, id } });
const [x, y] = local(-71.103, 42.365);
const line = [[x - 200, y], [x + 200, y]];
const places = catalog({
  stations: [{ id: "place-cntsq", name: "Central", point: [x, y] }],
  routes: [{ id: "Red" }], shapes: [{ route: "Red", line }],
}, {
  stops: [{ id: "1059", name: "Plaza", point: [x, y + 600] }, { id: "102", name: "Prospect", point: [x + 1, y + 600] }],
  routes: [{ id: "70", patterns: [{ line }] }],
});

function call({ trip = "t", route = "Red", stop = "70070", seq = 1, dep = 180, due = 60 } = {}) {
  const id = [trip, stop, seq].join("-");
  const relationships = { route: link("route", route), stop: link("stop", stop), trip: link("trip", trip) };
  const schedule = { type: "schedule", id, relationships: { ...relationships },
    attributes: { stop_sequence: seq, departure_time: at(due), arrival_time: at(due - 15), pickup_type: 0 } };
  const p = { type: "prediction", id, attributes: { stop_sequence: seq, departure_time: at(dep), arrival_time: at(dep - 20) },
    relationships: { ...relationships, vehicle: link("vehicle", "v"), schedule: link("schedule", id) } };
  return { p, schedule };
}

function board() {
  const { p, schedule } = call();
  const vehicle = { type: "vehicle", id: "v", attributes: { latitude: 42.365, longitude: -71.103, updated_at: at(-10) },
    relationships: { route: link("route", "Red"), trip: link("trip", "t"), stop: link("stop", "70070") } };
  const trip = { type: "trip", id: "t", attributes: { headsign: "Alewife" }, relationships: { route: link("route", "Red") } };
  const stop = { type: "stop", id: "70070", attributes: { name: "Central", platform_code: "2" },
    relationships: { parent_station: link("stop", "place-cntsq") } };
  return { raw: { data: [p], included: [vehicle, trip, stop, schedule] }, p, schedule, vehicle, trip };
}

test("a rail board adds bus stops up to 600 ft away, while a bus stop stands alone", () => {
  const central = places.index.get("place-cntsq");
  assert.equal(central.name, "Central Square");
  assert.deepEqual(places.boardIds(central), ["place-cntsq", "1059"]);
  assert.deepEqual(places.boardIds(places.index.get("1059")), ["1059"]);
  assert.equal(places.inRange({ route: "Red", at: [x, y + 500] }), true);
  assert.equal(places.inRange({ route: "70", at: [x, y + 500] }), false);
  assert.equal(places.inRange({ route: "99", at: [x, y] }), false);
});

test("boards query stops, itineraries query one trip and bad IDs cannot add filters", () => {
  const params = new URL(predictionUrl("stop", ["place-cntsq", "1059"])).searchParams;
  assert.equal(params.get("filter[stop]"), "place-cntsq,1059");
  assert.equal(params.get("sort"), "departure_time");
  assert.equal(new URL(predictionUrl("trip", ["t"])).searchParams.get("sort"), "stop_sequence");
  const colors = new URL(predictionUrl("stop", ["1059"], true)).searchParams;
  assert.ok(colors.get("fields[prediction]").includes("stop_sequence"));
  assert.ok(colors.get("fields[schedule]").includes("stop_sequence"));
  assert.ok(colors.get("fields[schedule]").includes("pickup_type"));
  assert.throws(() => predictionUrl("route", ["Red"]));
  assert.throws(() => predictionUrl("stop", []));
  assert.throws(() => predictionUrl("trip", ["t&filter[route]=70"]));
  assert.throws(() => predictions({ data: {} }, { now }));
});

test("board joins by type and ID, keeps the first departure per trip and displays Eastern time", () => {
  const { raw, p, schedule } = board();
  raw.included.push({ type: "stop", id: "t", attributes: { headsign: "Wrong type" } });
  raw.data.unshift(call({ stop: "70072", seq: 2, dep: 240 }).p, call({ trip: "bus", route: "70", stop: "1059", dep: 90 }).p);
  const rows = predictions(raw, { now });
  assert.deepEqual(rows.map(r => r.tripId), ["bus", "t"]);
  const r = rows[1];
  assert.deepEqual([r.name, r.platform, r.parent, r.headsign, r.delay], ["Central", "2", "place-cntsq", "Alewife", 2]);
  assert.equal(r.vehicle.id, "v");
  assert.equal(localTime(r.time), "7:23p");
  schedule.attributes.stop_headsign = "Scheduled destination";
  assert.equal(predictions(raw, { now })[1].headsign, "Scheduled destination");
  p.attributes.trip_headsign = "Short turn";
  assert.equal(predictions(raw, { now })[1].headsign, "Short turn");
});

test("skip canceled, unavailable, non-revenue, expired, drop-off-only and conflicting trips", () => {
  for (const attributes of [{ schedule_relationship: "CANCELED" }, { schedule_relationship: "SKIPPED" },
    { schedule_relationship: "NO_DATA" }, { revenue: "NON_REVENUE" }, { departure_time: at(-31) }, { departure_time: null }]) {
    const { raw, p } = board();
    Object.assign(p.attributes, attributes);
    assert.deepEqual(predictions(raw, { now }), []);
  }
  const { raw, schedule, trip } = board();
  schedule.attributes.pickup_type = 1;
  assert.deepEqual(predictions(raw, { now }), []);
  trip.relationships.route = link("route", "Green-D");
  assert.deepEqual(predictions(raw, { now, tripId: "t" }), []);
});

test("itinerary keeps stop order and compares the final arrival to its scheduled arrival", () => {
  const { raw } = board();
  const { p, schedule } = call({ stop: "70061", seq: 3, dep: 780, due: 600 });
  p.attributes.departure_time = null;
  p.attributes.arrival_time = at(705);
  schedule.attributes.pickup_type = 1;
  raw.data.unshift(p, call({ trip: "other" }).p);
  raw.included.push(schedule);
  const rows = predictions(raw, { now, tripId: "t" });
  assert.deepEqual(rows.map(r => r.sequence), [1, 3]);
  assert.equal(rows[1].time, now + 705000);
  assert.equal(rows[1].delay, 2);
  delete schedule.attributes.arrival_time;
  assert.equal(predictions(raw, { now, tripId: "t" })[1].delay, null);
});

test("a prediction stays visible when its vehicle is stale, in the future, missing or on another trip", () => {
  for (const change of [
    v => { v.attributes.updated_at = at(-121); }, v => { v.attributes.updated_at = at(31); },
    v => { v.id = "different"; }, v => { v.relationships.trip = link("trip", "another"); },
    v => { v.relationships.route = link("route", "70"); },
  ]) {
    const { raw, vehicle } = board();
    change(vehicle);
    const [row] = predictions(raw, { now });
    assert.equal(row.vehicle, null);
    assert.equal(rideTarget(row, places, null, now), null);
  }
});

test("ride selection rechecks assignment, age and the Cambridge map boundary at click time", () => {
  const [row] = predictions(board().raw, { now });
  assert.equal(rideTarget(row, places, "v", now).vehicleId, "v");
  assert.equal(rideTarget(row, places, "other", now), null);
  assert.equal(rideTarget(row, places, "v", now + 111000), null);
  assert.equal(rideTarget(row, places, "v", now - 41000), null);
  assert.equal(rideTarget({ ...row, tripId: "changed" }, places, "v", now), null);
  row.vehicle.at = [x, y + 601];
  assert.equal(rideTarget(row, places, "v", now), null);
});

test("a missing or foreign schedule never substitutes the arrival or a different trip's event", () => {
  for (const key of ["trip", "route", "stop"]) {
    const { raw, schedule } = board();
    schedule.relationships[key] = link(key, "foreign");
    assert.equal(predictions(raw, { now })[0].delay, null);
  }
  const { raw, schedule } = board();
  schedule.attributes.departure_time = null;
  assert.equal(predictions(raw, { now })[0].delay, null);
  raw.included = [];
  assert.equal(predictions(raw, { now })[0].delay, null);
});

test("a different call at the same stop cannot change the destination, suppress pickup or color the vehicle", t => {
  t.mock.method(Date, "now", () => now);
  for (const change of [
    s => { s.attributes.stop_sequence = 3; },
    s => { s.relationships.stop = link("stop", "other"); },
    s => { s.relationships.trip = link("trip", "other"); },
  ]) {
    const { raw, schedule } = board();
    change(schedule);
    schedule.attributes.stop_headsign = "Short turn";
    schedule.attributes.pickup_type = 1;
    const rows = predictions(raw, { now });
    assert.equal(rows.length, 1);
    assert.equal(rows[0].headsign, "Alewife");
    assert.equal(rows[0].delay, null);
    assert.equal(delayColors(raw, now)(rows[0].vehicle), "#919898");
  }
});

test("delay colors use the next departure and expire when the vehicle, trip, route or time changes", t => {
  let clock = now;
  t.mock.method(Date, "now", () => clock);
  const { raw, schedule } = board();
  const later = call({ seq: 2, dep: 480, due: 120 });
  raw.data.unshift(later.p, call({ dep: -5, seq: 0 }).p);
  raw.included.push(later.schedule);
  const color = delayColors(raw, now);
  const v = { id: "v", route: "Red", tripId: "t" };
  assert.equal(color(v), "#ffb02e");
  schedule.attributes.pickup_type = 1;
  assert.equal(delayColors(raw, now)(v), "#e4513d");
  for (const change of [{ id: "other" }, { tripId: "other" }, { route: "70" }])
    assert.equal(color({ ...v, ...change }), "#919898");
  clock += 211000;
  assert.equal(color(v), "#919898");
  assert.deepEqual(delayStyle(-1), { color: "#25ba94", text: "1 min early" });
  assert.deepEqual(delayStyle(0), { color: "#25ba94", text: "On time" });
  assert.equal(delayStyle(1).color, "#25ba94");
  assert.equal(delayStyle(4).color, "#ffb02e");
  assert.deepEqual(delayStyle(5), { color: "#e4513d", text: "5 min late" });
  assert.deepEqual(delayStyle(null), { color: "#919898", text: "No schedule" });
});
