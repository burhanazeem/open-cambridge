import test from "node:test";
import assert from "node:assert/strict";
import { variantFor, busCard, routeSummary, placeOnRoute, busLayer } from "./bus.js";

const route = { id: "1", name: "1", long_name: "Harvard - Nubian", patterns: [
  { name: "Main", direction: 0, typicality: "typical", toward: "Harvard", days: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
    stops: ["a", "b"], line: [[0, 0], [1000, 0]] },
  { name: "Side street", direction: 0, typicality: "atypical", when: "Early mornings only", toward: "Harvard",
    days: ["Mon", "Tue"], stops: ["a"], line: [[0, 300], [1000, 300]] },
  { name: "Back", direction: 1, typicality: "typical", toward: "Nubian", days: ["Sat"], stops: ["b"], line: [[0, 10], [1000, 10]] },
] };

test("a live bus is matched by direction, then nearest path", () => {
  assert.equal(variantFor(route, { at: [500, 20], direction: 0 }).name, "Main");
  assert.equal(variantFor(route, { at: [500, 280], direction: 0 }).name, "Side street");
  assert.equal(variantFor(route, { at: [500, 0], direction: 1 }).name, "Back");
  assert.equal(variantFor(route, { at: [500, 0], direction: 2 }), null);
});

test("the trip identifies the branch even on shared streets, while a detour still follows nearby geometry", () => {
  const branch = { ...route.patterns[1], id: "1-side", toward: "Harvard or Watertown", line: [[0, 50], [1000, 50]] };
  const r = { ...route, patterns: [{ ...route.patterns[0], id: "1-main" }, branch] };
  const v = { route: "1", patternId: "1-side", direction: 0, at: [500, 2], headsign: "Watertown" };
  assert.equal(variantFor(r, v), branch);
  assert.deepEqual(placeOnRoute(r, v).at, [500, 50]);
  assert.equal(busCard(r, v).lines[1], "Toward Watertown");
  assert.equal(busCard(r, { ...v, headsign: "" }).lines[1], "Toward Harvard or Watertown (route pattern)");
  assert.equal(variantFor(r, { ...v, patternId: "unknown" }).name, "Main");
  assert.equal(variantFor(r, { ...v, direction: 1 }), null);
  assert.deepEqual(placeOnRoute(r, { ...v, at: [500, -120] }).at, [500, 0]);
});

test("the bus card is short: bus, status, time and where it is heading", () => {
  const card = busCard(route, { route: "1", at: [500, 0], direction: 0, label: "1234", status: "IN_TRANSIT_TO", stopId: "102",
    measured: Date.now(), retrieved: Date.now() });
  assert.equal(card.title, "Route 1: Harvard - Nubian");
  assert.match(card.lines[0], /^Bus 1234 · in transit to stop 102 · /);
  assert.equal(card.lines[1], "Toward Harvard (estimated)");
  assert.ok(card.sources.includes("https://www.mbta.com/schedules/1"));
  assert.equal(busCard(null, { route: "77", retrieved: Date.now() }).title, "Route 77");
});

test("bus markers expose a vehicle or a stop, and optional colors apply only to fresh vehicles", async t => {
  const stop = { id: "a", name: "Main Street", point: [0, 0], routes: ["1"] };
  t.mock.method(globalThis, "fetch", async () => Response.json({ routes: [route], stops: [stop] }));
  const layer = await busLayer(), colors = [];
  const ctx = new Proxy({ fill() { colors.push(this.fillStyle); } }, { get: (o, k) => o[k] ?? (() => {}) });
  const v = { id: "bus", route: "1", at: [500, 0], direction: 0, measured: Date.now() };
  layer.state.live = [v];
  layer.state.vehicleColor = () => "#12a";
  layer.draw(ctx, 200, 200, 0, 0, 0.15);
  assert.equal(layer.hit(100, 100).stopId, "a");
  assert.equal(layer.hit(175, 100).vehicle, v);
  assert.equal(colors.at(-1), "#12a");
  v.measured = 1;
  layer.draw(ctx, 200, 200, 0, 0, 0.15);
  assert.equal(colors.at(-1), "#fffefa");
  layer.stop();
  assert.equal(layer.hit(175, 100), null);
});

test("route summaries list days and stops", () => {
  assert.deepEqual(routeSummary(route), ["Main · daily · 2 stops",
    "Side street · Early mornings only · Mon, Tue · 1 stop", "Back · Sat · 1 stop"]);
});

test("a live bus is drawn on its path, along it, whatever its reported bearing", () => {
  const place = placeOnRoute(route, { at: [500, 25], direction: 0, bearing: 0 });   // reported facing north
  assert.deepEqual(place.at, [500, 0]);
  assert.ok(Math.abs(place.heading - Math.PI / 2) < 1e-9, "faces east along Main");
  const back = placeOnRoute(route, { at: [500, 25], direction: 1, bearing: 90 });
  assert.equal(back.onPath, true);
  const far = placeOnRoute(route, { at: [500, 900], direction: 0, bearing: 0 });
  assert.equal(far.onPath, false);
  assert.deepEqual(far.at, [500, 900]);
  assert.ok(Math.abs(far.heading - Math.PI / 2) < 1e-9, "off its path, still along the nearest path");
  // Past the end of its own direction's path, it uses the other direction's path, turned around.
  const one = { patterns: [{ direction: 0, line: [[0, 0], [100, 0]] }, { direction: 1, line: [[1000, 0], [0, 0]] }] };
  const layover = placeOnRoute(one, { at: [600, 10], direction: 0 });
  assert.deepEqual(layover.at, [600, 0]);
  assert.ok(Math.abs(layover.heading - Math.PI / 2) < 1e-9, "faces east, the way direction 0 runs");
});

test("a bus off its own route is laid along the route line it is on, never across it", () => {
  const own = { patterns: [{ direction: 0, line: [[0, 0], [1000, 0]] }] };
  const other = [{ direction: 0, line: [[2000, -500], [2000, 500]] }];   // a north-south street elsewhere
  const north = placeOnRoute(own, { at: [2010, 0], direction: 0, bearing: 10 }, other);
  assert.deepEqual(north.at, [2000, 0]);
  assert.ok(Math.abs(north.heading) < 1e-9, "faces north along the other line");
  const south = placeOnRoute(own, { at: [2010, 0], direction: 0, bearing: 170 }, other);
  assert.ok(Math.abs(Math.abs(south.heading) - Math.PI) < 1e-9, "faces south, as its bearing says");
});
