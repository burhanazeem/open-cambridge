import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { change, streetCard, streetStyle, viewName } from "./car-free.js";
import { furnish, inside } from "./walk-car-free.js";

const data = JSON.parse(await readFile(new URL("../data/car-free-harvard-square.json", import.meta.url)));
const flows = (await readFile(new URL("../examples/car-free-harvard-square/flows.csv", import.meta.url), "utf8")).split("\n");

test("closed streets carry no cars in the scenario", () => {
  const closed = data.streets.filter(s => s.closed);
  assert.ok(closed.length);
  for (const s of closed) assert.equal((s.scenario[0] || 0) + (s.scenario[1] || 0), 0, s.name);
});

test("the layer repeats the figures published with the study", () => {
  const row = flows.find(l => l.startsWith("Hawthorn St,southbound,morning")).split(",");
  const found = data.streets.some(s => s.name === "Hawthorn Street" && s.toward.some((to, i) =>
    to === "south" && s.today[i] === +row[4] && s.scenario[i] === +row[7]));
  assert.ok(found, "Hawthorn Street southbound");
});

test("the card labels estimates and says when a street is closed", () => {
  const s = { name: "Test Street", toward: ["north", null], today: [300, null], scenario: [450, null], closed: false };
  assert.equal(change(s), 150);
  assert.match(streetCard(s, "car-free").lines[0], /^Northbound: about 300 → 450 /);
  assert.match(streetCard(s, "today").lines.at(-1), /Model estimate/);
  assert.match(streetCard({ ...s, scenario: [0, null], closed: true }, "car-free").lines[0], /^Closed to cars/);
  assert.equal(streetStyle({ ...s, scenario: [310, null] }, "car-free"), null, "small changes are left out");
  assert.equal(viewName("anything"), "today");
});

test("illustrated furniture stays on the paving and out of the openings", () => {
  const { items, posts, people } = furnish(data);
  const edges = data.paving.flatMap(p => p.flatMap(r => r.flatMap((_, i) => i % 2 ? [] :
    [[r[i], r[i + 1], r[(i + 2) % r.length], r[(i + 3) % r.length]].map(v => v / 10)])));
  assert.ok(items.length > 10 && posts.length > 10 && people.length > 5);
  for (const { x, y } of items) assert.ok(inside(edges, x, y));
  assert.equal(data.service_lanes.length, 3);
  for (const lane of data.service_lanes) for (const [a, b] of lane.line)
    for (const [x, y] of [...items.map(i => [i.x, i.y]), ...posts, ...people]) assert.ok(Math.hypot(x - a, y - b) > lane.feet / 2 + 1, "lane is clear");
  for (const { x, y } of items) for (const p of posts) assert.ok(Math.hypot(p[0] - x, p[1] - y) > 25);
});
