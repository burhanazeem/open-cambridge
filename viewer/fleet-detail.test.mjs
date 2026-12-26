import test from "node:test";
import assert from "node:assert/strict";
import fleet from "../data/train-fleet.json" with { type: "json" };
import { busGeometry, busSign, railGeometry } from "./fleet-detail.mjs";
import { measure, parseVehicles, trainCard } from "./rail.js";
import { railCenter, railHead, runningSurface, trackBuilder } from "./rail-finish.mjs";
import { carsAt, CONSISTS, fleetCars, tramPose } from "./walk-trains.js";

test("partial Red Line reports keep carriage slots and identify only reported cars", () => {
  const [vehicle] = parseVehicles(
    {
      data: [
        {
          attributes: {
            longitude: -71.12,
            latitude: 42.37,
            label: "1910-1911",
            carriages: [{}, null, { label: "1912" }, {}],
          },
          relationships: { route: { data: { id: "Red" } } },
        },
      ],
    },
    0,
  );
  const units = fleetCars(vehicle, fleet);
  assert.deepEqual(
    units.map((c) => c.label),
    ["1910", null, "1912", null],
  );
  assert.deepEqual(
    units.map((c) => c.model),
    ["red-4-crrc", "", "red-4-crrc", ""],
  );
  const card = (i) =>
    trainCard({ fleet, vehicle, car: { car: i, of: units.length, ...units[i] } }).lines.join(" ");
  assert.match(card(0), /Car 1910 .*CRRC/);
  assert.match(card(1), /Car 2 of 4/);
  assert.doesNotMatch(card(1), /1910|CRRC/);
  assert.match(card(2), /Car 1912 .*CRRC/);
  assert.equal(fleetCars({ ...vehicle, carriages: [] }, fleet).length, CONSISTS.Red.cars);
});

test("a commuter coach never inherits the locomotive's number or class", () => {
  const vehicle = { route: "CR-Fitchburg", label: "2017" };
  assert.equal(fleetCars(vehicle, fleet), null);
  const card = (i) => trainCard({ fleet, vehicle, car: { car: i, of: 7, lead: i === 0 } }).lines.join(" ");
  assert.match(card(0), /Car 2017 .*HSP46.*locomotive/);
  assert.match(card(1), /Car 2 of 7/);
  assert.doesNotMatch(card(1), /2017|HSP46|locomotive/);
});

test("mixed Green Line cars keep their model, length and gap in reported order", () => {
  const vehicle = { route: "Green-E", label: "3701", carriages: ["3701", "3812", "3910"] };
  const units = fleetCars(vehicle, fleet);
  assert.deepEqual(
    units.map((c) => c.model),
    ["green-type7-3700", "green-type8", "green-type9"],
  );
  const line = [
    [0, 0],
    [0, 500],
  ];
  const cars = carsAt(line, measure(line), 500, { ...CONSISTS[vehicle.route], cars: units.length, units });
  assert.deepEqual(
    cars.map((c) => c.length),
    [74, 74, 72],
  );
  assert.deepEqual(
    cars.map((c) => c.center[1]),
    [463, 386, 310],
  );
  const card = trainCard({ fleet, vehicle, car: { car: 1, of: 3, ...units[1] } });
  assert.match(card.lines.join(" "), /Car 3812 .*Type 8/);
});

function bounds(geometry) {
  const { position, normal, color, finish } = geometry.attributes;
  assert.ok(geometry.index && geometry.index.array.every((i) => i < position.count));
  for (const attr of [normal, color, finish]) assert.equal(attr.count, position.count);
  assert.ok(finish.array.includes(1), "glass");
  assert.ok(finish.array.includes(2), "lamps");
  geometry.computeBoundingBox();
  return geometry.boundingBox;
}

test("the close bus clears the street, with mirrors and bike rack outside the coachwork", () => {
  const { min, max } = bounds(busGeometry());
  assert.ok(min.y >= 0 && min.y < 0.05);
  assert.ok(max.y > 10 && max.y < 12);
  assert.ok(min.x < -5 && max.x > 5 && max.x - min.x < 11);
  assert.ok(Math.abs(min.z + 20) < 0.1 && max.z > 20 && max.z < 21);
});

test("the track and every wheel tread meet at the rail head", () => {
  const track = trackBuilder();
  track.segment(0, 0, 0, 100, 0, 0, 0, false);
  const rails = track.finish().attributes.position;
  const top = runningSurface(0) + railHead;
  for (const x of [-railCenter, railCenter]) {
    // A horizontal strip of steel should span the middle of the tread.
    const edge = [];
    for (let i = 0; i < rails.count; i++)
      if (Math.abs(rails.getY(i) - top) < 0.001 && Math.abs(rails.getX(i) - x) < 0.2) edge.push(rails.getX(i));
    assert.ok(Math.min(...edge) < x && Math.max(...edge) > x);
  }
  for (const [route, variant] of [
    ["Red", "head"],
    ["Green-D", "single"],
    ["CR-Fitchburg", "loco"],
    ["CR-Lowell", "car"],
  ]) {
    const spec = CONSISTS[route],
      g = railGeometry(spec, variant, route);
    const { min, max } = bounds(g),
      p = g.attributes.position;
    const length = variant === "loco" ? spec.lead.length : spec.length;
    assert.ok(Math.abs(max.z - min.z - length) < 0.1, route + " length");
    assert.ok(Math.abs(max.x - min.x - spec.width) < 0.2, route + " width");
    assert.ok(Math.abs(min.y - railHead) < 0.001, route + " rail height");
    for (const x of [-railCenter, railCenter]) {
      const axles = new Map();
      for (let i = 0; i < p.count; i++) {
        if (Math.abs(p.getY(i) - railHead) > 0.001 || Math.sign(p.getX(i)) !== Math.sign(x)) continue;
        const z = p.getZ(i).toFixed(3);
        if (!axles.has(z)) axles.set(z, []);
        axles.get(z).push(p.getX(i));
      }
      assert.equal(axles.size, variant === "loco" || spec.pantograph ? 6 : 4, route + " axles");
      for (const tread of axles.values())
        assert.ok(Math.abs((Math.min(...tread) + Math.max(...tread)) / 2 - x) < 0.01, route + " tread center");
    }
  }
});

test("the cab route matrix reads the same from either end", () => {
  const { position, finish } = railGeometry(CONSISTS["Green-E"], "single", "Green-E").attributes;
  const ends = [new Set(), new Set()];
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i),
      y = position.getY(i),
      z = position.getZ(i);
    if (finish.getX(i) === 2 && Math.abs(x) < 1 && y > 9 && Math.abs(z) > 30)
      ends[z > 0 ? 0 : 1].add([x * Math.sign(z), y].join(","));
  }
  assert.ok(ends[0].size > 0);
  assert.deepEqual(ends[0], ends[1]);
});

test("bus signs show a destination only when the patterns in that direction agree", () => {
  const route = {
    name: "1",
    patterns: [
      { direction: 0, toward: "Harvard Square" },
      { direction: 0, toward: "Harvard Square" },
      { direction: 1, toward: "Nubian Station" },
      { direction: 1, toward: "Short turn" },
    ],
  };
  assert.equal(busSign(route, { direction: 0 }), "1  HARVARD SQUARE");
  assert.equal(busSign(route, { direction: 1 }), "1");
  assert.equal(busSign(route, {}), "1");
  assert.equal(busSign(undefined, { route: "77" }), "77");
});

test("a Green Line car pivots at the bellows while all three trucks stay on the same car", () => {
  const spec = CONSISTS["Green-E"];
  const [middle, front, rear] = railGeometry(spec, "single", "Green-E", true);
  for (const part of [middle, front, rear]) {
    part.computeBoundingBox();
    assert.ok(part.attributes.normal.array.every(Number.isFinite));
    assert.ok(part.index.array.every((i) => i < part.attributes.position.count));
    assert.ok(Math.abs(part.boundingBox.min.y - railHead) < 0.001);
  }
  assert.ok(middle.boundingBox.max.z < 7 && middle.boundingBox.min.z > -8);
  assert.ok(front.boundingBox.min.z > -0.17 && rear.boundingBox.max.z < 0.17);
  const line = [
      [0, 0],
      [0, 60],
      [24, 120],
    ],
    cum = measure(line);
  const pose = tramPose(line, cum, { mid: 60, length: 72, heading: 0.19 });
  assert.deepEqual(pose.pivot, [0, 60]);
  assert.ok(Math.abs(pose.headings[0] - Math.atan2(24, 60)) < 0.001);
  assert.ok(Math.abs(pose.headings[1]) < 0.001);
});
