import test from "node:test";
import assert from "node:assert/strict";
import { local, measure, along, openIn, nameIn, parseVehicles, distanceToLines, matchTrack, classForLabel,
  trainCard, railLayer, vehiclesUrl, LIVE_URL } from "./rail.js";

test("projection matches the City's Massachusetts Avenue vertex", () => {
  const [e, n] = local(-71.1025674134706, 42.3647190761437);
  assert.ok(Math.abs(e - 2573.8) < 0.1 && Math.abs(n - -4816.9) < 0.1);
});

test("positions along a measured line", () => {
  const line = [[0, 0], [100, 0], [100, 50]], cum = measure(line);
  assert.deepEqual(cum, [0, 100, 150]);
  assert.deepEqual(along(line, cum, 125), [100, 25]);
  assert.deepEqual(along(line, cum, -5), [0, 0]);
});

test("periods count the closing year as closed", () => {
  assert.equal(openIn([[1912, 1967]], 1966), true);
  assert.equal(openIn([[1912, 1967]], 1967), false);
  assert.equal(openIn([[1912, 2020], [2022, null]], 2021), false);
  assert.equal(openIn([[1912, 2020], [2022, null]], 2026), true);
  assert.equal(nameIn([[1912, "Kendall"], [1982, "Cambridge Center/MIT"], [1985, "Kendall/MIT"]], 1983), "Cambridge Center/MIT");
});

test("live records keep measurement and retrieval times apart", () => {
  const json = { data: [
    { id: "R-1", attributes: { label: "1910", latitude: 42.37, longitude: -71.1, bearing: 90, direction_id: 1,
      updated_at: "2027-01-06T12:00:00-05:00", current_status: "IN_TRANSIT_TO" }, relationships: { route: { data: { id: "Red" } } } },
    { id: "R-2", attributes: { latitude: null, longitude: null } },
  ] };
  const [v, ...rest] = parseVehicles(json, 1000);
  assert.equal(rest.length, 0);
  assert.equal(v.route, "Red");
  assert.equal(v.direction, 1);
  assert.equal(v.measured, Date.parse("2027-01-06T17:00:00Z"));
  assert.equal(v.retrieved, 1000);
});

test("bus and rail feeds request and join trips by ID, preserving the stop and reported position", () => {
  for (const url of [LIVE_URL, vehiclesUrl(["1", "70"])]) {
    const params = new URL(url).searchParams;
    assert.equal(params.get("include"), "trip");
    assert.ok(params.get("fields[trip]").includes("headsign"));
    assert.ok(params.get("fields[trip]").includes("route_pattern"));
    assert.equal(params.get("fields[vehicle]").includes("carriages"), url === LIVE_URL);
  }
  const link = id => ({ data: { id } });
  const vehicle = { id: "r", attributes: { latitude: 42, longitude: -71, direction_id: 1,
    carriages: [{ label: "1910" }, null, {}, { label: "1913" }] },
    relationships: { route: link("Red"), trip: link("t"), stop: link("70070") } };
  const trip = { type: "trip", id: "t", attributes: { headsign: " Alewife ", direction_id: 1 },
    relationships: { route: link("Red"), route_pattern: link("Red-1-1") } };
  const parse = included => parseVehicles({ data: [vehicle], included }, 1)[0];
  const v = parse([{ ...trip, id: "other" }, trip, { type: "stop", id: "t" }]);
  assert.deepEqual([v.id, v.tripId, v.stopId, v.patternId, v.headsign], ["r", "t", "70070", "Red-1-1", "Alewife"]);
  assert.equal(v.stop, v.stopId);
  assert.deepEqual(v.carriages, ["1910", null, null, "1913"]);
  assert.ok(trainCard({ vehicle: v, routeName: "Red" }).lines.includes("Toward Alewife"));
  assert.equal(parse([]).tripId, "t");
  for (const included of [undefined, [{ ...trip, id: "other" }],
    [{ ...trip, attributes: { headsign: "Reverse", direction_id: 0 } }],
    [{ ...trip, relationships: { ...trip.relationships, route: link("Green-E") } }]]) {
    const missing = parse(included);
    assert.deepEqual([missing.patternId, missing.headsign, missing.stopId, missing.lon], [null, "", "70070", -71]);
  }
});

test("live station clicks expose the stop, trains take priority and history stays separate", async t => {
  const station = { id: "place-cntsq", name: "Central", point: [0, 0], routes: ["Red"] };
  const service = { stations: [station], routes: [{ id: "Red", name: "Red Line", color: "#f00" }], shapes: [] };
  t.mock.method(globalThis, "fetch", async url => Response.json(url.includes("service-shapes") ? service : { records: [] }));
  const layer = await railLayer(), colors = [];
  const ctx = new Proxy({ fill() { colors.push(this.fillStyle); }, measureText: () => ({ width: 40 }) },
    { get: (o, k) => o[k] ?? (() => {}) });
  const draw = () => layer.draw(ctx, 200, 200, 0, 0, 0.1);
  draw();
  assert.equal(layer.hit(100, 100).stopId, "place-cntsq");
  const v = { id: "r", route: "Red", at: [0, 0], measured: Date.now() };
  layer.state.live = [v];
  layer.state.vehicleColor = () => "#ab0";
  draw();
  assert.equal(layer.hit(100, 100).vehicle, v);
  assert.equal(layer.hit(130, 100).stopId, "place-cntsq");
  assert.equal(colors.at(-1), "#ab0");
  layer.setMode("history");
  draw();
  assert.equal(layer.hit(100, 100), null);
});

test("a reported train is matched to the shape running its way", () => {
  const east = { route: "Red", direction: 0, line: [[0, 0], [1000, 0]] }, west = { route: "Red", direction: 1, line: [[1000, 20], [0, 20]] };
  for (const s of [east, west]) s.cum = measure(s.line);
  const shapes = [east, west];
  assert.equal(matchTrack({ route: "Red", at: [400, 15], bearing: 90 }, shapes).index, 0);
  assert.equal(matchTrack({ route: "Red", at: [400, 5], bearing: 270 }, shapes).index, 1);
  assert.equal(Math.round(matchTrack({ route: "Red", at: [400, 5], bearing: 90 }, shapes).d), 400);
  assert.equal(matchTrack({ route: "Green-E", at: [400, 5], bearing: 90 }, shapes), null);
  assert.equal(matchTrack({ route: "Red", at: [400, 900], bearing: 90 }, shapes), null);
});

test("a car number picks its fleet class for the card", () => {
  const fleet = { classes: [{ name: "Red Line #4 (CRRC)", routes: ["Red"], numbers: [[1900, 1967]], sources: ["https://example.org/a"] },
    { name: "Coach", routes: ["CR"], numbers: [[800, 886]] }] };
  assert.equal(classForLabel(fleet, "Red", "1910")?.name, "Red Line #4 (CRRC)");
  assert.equal(classForLabel(fleet, "CR-Fitchburg", "812")?.name, "Coach");
  assert.equal(classForLabel(fleet, "Red", "1700"), null);
  const card = trainCard({ fleet, routeName: "Red Line", vehicle: { route: "Red", label: "1910", measured: 0, retrieved: 0 } });
  assert.ok(card.lines.some(l => l.startsWith("Red Line #4 (CRRC)")));
  assert.ok(card.sources.includes("https://example.org/a"));
});

test("distance to the nearest line", () => {
  assert.equal(distanceToLines([50, 30], [[[0, 0], [100, 0]], [[0, 100], [100, 100]]]), 30);
});

import { liveSession, staleReport, LIVE_STALE_MS } from "./rail.js";

test("polling supports fixed and adaptive delays, restoring the usual cadence on recovery", async t => {
  const timers = [];
  t.mock.method(globalThis, "setTimeout", (fn, ms) => { timers.push({ fn, ms }); });
  const fixed = liveSession(() => {}, async () => [], 45000);
  await fixed.start();
  assert.equal(timers.at(-1).ms, 45000);
  fixed.stop();

  let offline = true;
  const adaptive = liveSession(() => {}, async () => {
    if (offline) throw Error("offline");
    return [];
  }, error => error === "offline" ? 60000 : 12000);
  await adaptive.start();
  assert.equal(timers.at(-1).ms, 60000);
  offline = false;
  await timers.at(-1).fn();
  assert.equal(timers.at(-1).ms, 12000);
  adaptive.stop();
});

test("stopping a live request aborts it and ignores a late reply after restarting", async () => {
  const received = [], requests = [];
  const session = liveSession(v => received.push(v), signal => new Promise(resolve => requests.push({ signal, resolve })));
  try {
    const first = session.start();
    session.stop();
    assert.equal(requests[0].signal.aborted, true);
    const second = session.start();
    requests[1].resolve(["current"]);
    await second;
    requests[0].resolve(["late"]);
    await first;
    assert.deepEqual(received, [["current"]]);
  } finally { session.stop(); }
});

test("failed polls clear previous positions and stale reports age without another fetch", async () => {
  const updates = [];
  const session = liveSession((...v) => updates.push(v), async () => {
    if (updates.length) throw Error("offline");
    return [{ measured: 1000 }];
  });
  try {
    await session.start();
    const [v] = updates[0][0];
    assert.equal(staleReport(v, 1000), false);
    assert.equal(staleReport(v, 1001 + LIVE_STALE_MS), true);
    assert.equal(staleReport({ measured: null }), true);
    await session.start();
    assert.deepEqual(updates[1], [[], "offline"]);
  } finally { session.stop(); }
});
