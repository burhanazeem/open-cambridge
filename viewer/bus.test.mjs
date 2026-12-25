import test from "node:test";
import assert from "node:assert/strict";
import { variantFor, busCard, routeSummary, placeOnRoute } from "./bus.js";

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

test("the bus card is short: bus, status, time and where it is heading", () => {
  const card = busCard(route, { route: "1", at: [500, 0], direction: 0, label: "1234", status: "IN_TRANSIT_TO",
    measured: Date.now(), retrieved: Date.now() });
  assert.equal(card.title, "Route 1: Harvard - Nubian");
  assert.match(card.lines[0], /^Bus 1234 · in transit to · /);
  assert.equal(card.lines[1], "Toward Harvard");
  assert.ok(card.sources.includes("https://www.mbta.com/schedules/1"));
  assert.equal(busCard(null, { route: "77", retrieved: Date.now() }).title, "Route 77");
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
