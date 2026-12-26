import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { change, streetCard, streetStyle, version, viewName } from "./car-free.js";
import { furnish, inside, visiblePlaza } from "./walk-car-free.js";

const data = JSON.parse(await readFile(new URL("../data/car-free-harvard-square.json", import.meta.url)));

test("closed streets carry no cars in the scenario", () => {
  const closed = data.streets.filter(s => s.closed);
  assert.ok(closed.length);
  for (const s of closed) assert.equal((s.scenario[0] || 0) + (s.scenario[1] || 0), 0, s.name);
});

test("the layer holds the corrected figures of December 25, 2026", () => {
  const has = (name, to, today, scenario) => assert.ok(data.streets.some(s => s.name === name &&
    s.toward.some((t, i) => t === to && s.today[i] === today && s.scenario[i] === scenario)), name);
  has("Hawthorn Street", "south", 285, 415);
  has("Turnaround at Garden Street", "east", 925, 1190);
  has("Plympton Street", "north", 140, 265);
  has("Broadway", "west", 370, 480);
});

test("every count has a date, a City source and a label that sets it apart from the model", () => {
  const counts = data.streets.flatMap(s => s.counts || []);
  assert.equal(counts.length, 41);
  for (const c of counts) {
    assert.ok(c.when && c.vehicles > 0 && c.toward && c.source);
    assert.match(c.url, /^https:\/\/(data|www)\.cambridgema\.gov\//);
    assert.equal(Boolean(c.older), +c.when.match(/\d{4}/)[0] < 2022);
  }
  const s = { name: "Test", toward: ["north", null], today: [140, null], scenario: [265, null],
    counts: [{ when: "1998", vehicles: 174, toward: "northbound", older: true }] };
  assert.match(streetCard(s, "today").lines.at(-1), /^Older City count, 1998: 174 northbound, reduced/);
});

test("the Brattle version closes one block and makes JFK Street two-way", () => {
  assert.equal(viewName("brattle"), "brattle");
  const shut = data.streets.filter(s => s.brattle_closed);
  assert.ok(shut.length && shut.every(s => s.name === "Brattle Street"));
  for (const s of shut) {
    assert.ok(s.brattle.every(n => !n));
    assert.match(streetCard(s, "brattle").lines[0], /^Closed to cars/);
  }
  const jfk = data.streets.find(s => s.name === "John F. Kennedy Street" && s.brattle[1] === 755);
  assert.ok(jfk.line.length > 3 && jfk.today[1] === 0);
  assert.ok(streetCard(jfk, "brattle").lines.includes("Southbound: about 0 → 755 vehicles an hour"));
  assert.equal(streetCard(jfk, "today").lines.filter(l => /bound: about/.test(l)).length, 1, "today lists only the direction cars use");
  const block = version(data, "brattle"), edges = block.paving.flatMap(p => p.flatMap(r => r.flatMap((_, i) => i % 2 ? [] :
    [[r[i], r[i + 1], r[(i + 2) % r.length], r[(i + 3) % r.length]].map(v => v / 10)])));
  assert.ok(inside(edges, -2124, -1686), "the block is paved");
  for (const [x, y] of jfk.line) assert.ok(!inside(edges, x, y), "JFK Street stays open");
  const { items, posts } = furnish(block);
  assert.ok(items.length > 3 && posts.length > 5);
  assert.equal(version(data, "today"), null);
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

test("Geometry never displays a proposed plaza, including a saved Brattle link", () => {
  for (const name of ["brattle", "car-free"]) {
    const selection = version(data, name);
    assert.equal(visiblePlaza(selection, false, -1960, -1600), selection);
    assert.equal(visiblePlaza(selection, true, -1960, -1600), null);
    assert.equal(visiblePlaza(selection, false, 5844, -2475), null);
  }
  assert.equal(visiblePlaza(null, false, -1960, -1600), null);
});
