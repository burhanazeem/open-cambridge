import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Group, PerspectiveCamera } from "three";
import { drivers, LENGTH } from "../traffic/drive.mjs";
import { fitLanes, overlaps } from "../traffic/clearance.mjs";
import { appearance, bodyShares, crashes, departureRates, read, traffic } from "../traffic/model.mjs";
import counts from "../walk/response-counts.json" with { type: "json" };
import { responseRates, samples, services } from "./response-rates.mjs";
import { closeCars, walkTraffic } from "./walk-traffic.js";

const data = () => JSON.parse(readFileSync(new URL("../traffic/data.json", import.meta.url)));

test("Each service keeps its expected hourly scale across ordinary changes in trip volume", () => {
  const city = read(data()), shares = bodyShares(city), rates = responseRates(city);
  assert.ok(Math.abs(Object.values(shares).reduce((a,b) => a+b, 0) - 1) < 1e-8);
  const totals = { ambulance: 20900, fire: 5236, police: 3575 };
  for (const [key, { body }] of Object.entries(services)) {
    assert.equal(counts[key].length, 24);
    assert.equal(counts[key].reduce((a,b) => a+b, 0), totals[key]);
    for (const day of ["weekday", "saturday", "sunday"]) {
      for (let h = 0; h < 24; h++) {
        const minute = 60 * h + 23, p = rates.probability(key, day, minute);
        assert.ok(p > 0 && p < 1);
        const volume = departureRates(city, day, minute).total * shares[body];
        assert.ok(Math.abs(p * volume * 365 - counts[key][h]) < 1e-8);
      }
    }
  }
  assert.equal(rates.choose({}, "sedan"), null);
});

for (const phone of [true, false]) test(`Example rides are ordinary trips and keep their own painted body, phone=${phone}`, async t => {
  t.mock.method(globalThis, "fetch", async path => {
    assert.equal(path, "traffic/data.json");
    return { ok: true, json: data };
  });
  const media = { matches: false }, before = globalThis.matchMedia;
  globalThis.matchMedia = () => media;
  t.after(() => { if (before) globalThis.matchMedia = before; else delete globalThis.matchMedia; });
  const camera = new PerspectiveCamera(), terrain = { enabled: false, elevationAt: () => 0 };
  const cars = await walkTraffic(new Group(), terrain, phone, []);
  for (const [role, [minute, x, y]] of Object.entries(samples)) {
    cars.setTime("weekday", minute, 1);
    cars.update(x, y, 0, false, camera);
    const { body, name } = services[role];
    const offer = cars.offers(x, y).find(({ o }) => o.car.service === role);
    assert.equal(offer?.name, name);
    assert.equal(offer.o.kind, body);
    assert.equal(offer.o.parked, false);
    const mesh = cars.group.getObjectByName("Simulated " + role), g = mesh.geometry;
    assert.ok(mesh.userData.cars.includes(offer.o));
    g.computeBoundingBox();
    assert.ok(g.boundingBox.min.y >= -.01);
    assert.ok(Math.abs(g.boundingBox.max.z - g.boundingBox.min.z - LENGTH[body]) < 1);
    assert.ok(g.index.count / 3 < 3500);
    for (const a of Object.values(g.attributes)) assert.ok(a.array.every(Number.isFinite));
    for (const part of [1,2,3,4,5,6]) assert.ok(g.attributes.part.array.includes(part));
    assert.ok(g.attributes.hub.array.some(x => x > 0));
    cars.board(offer.o, false);
    assert.match(JSON.stringify(cars.card()), /Fictional trip/);
    assert.equal(mesh.material.userData.pulse.value, 0);
    for (let i = 0; i < 5; i++) {
      cars.advance(1 / 30);
      cars.update(x, y, 1 / 30, false, camera);
      assert.ok(cars.ridden().at.every(Number.isFinite));
      assert.ok(mesh.userData.cars.some(o => o.id === offer.o.id));
    }
    assert.notEqual(mesh.material.userData.pulse.value, 0);
    media.matches = true;
    cars.update(x, y, 1 / 30, false, camera);
    assert.equal(mesh.material.userData.pulse.value, 0, "reduced motion disables flashing even during rides");
    media.matches = false;
    cars.board(null, false);
  }
});

for (const phone of [true, false]) test(`A marked police SUV queues behind a cyclist without using a close SUV slot, phone=${phone}`, async t => {
  t.mock.method(globalThis, "fetch", async () => ({ ok: true, json: data }));
  const cars = await walkTraffic(new Group(), { enabled: false, elevationAt: () => 0 }, phone, []);
  const [minute, x, y] = samples.police, camera = new PerspectiveCamera();
  camera.position.set(x, 5, -y);
  cars.setTime("weekday", minute);
  cars.update(x, y, 0, false, camera);
  const marked = cars.group.getObjectByName("Simulated police");
  const [police] = marked.userData.cars;
  const { x: a, y: b, heading } = police.pose;
  const bike = { x: a + 26 * Math.sin(heading), y: b + 26 * Math.cos(heading), size: 6 };
  cars.makeRoom([bike]);
  function advance(frames) {
    for (let i = 0; i < frames; i++) {
      cars.advance(.1);
      cars.update(x, y, .1, false, camera);
    }
  }
  advance(300);
  assert.equal(police.speed, 0);
  assert.ok(Math.hypot(police.pose.x - bike.x, police.pose.y - bike.y) > (police.size + bike.size) / 2);
  const [far, near] = cars.group.children.filter(m => m.name === "Simulated suv")
    .sort((a, b) => a.geometry.index.count - b.geometry.index.count);
  const queued = near.userData.cars.find(o => !o.parked && !o.speed && o.path.legs[o.leg].line === police.path.legs[police.leg].line);
  assert.ok(queued && !queued.car.service);
  // Fill every ordinary slot, including when the rider is in the cruiser.
  const ordinary = Array.from({ length: phone ? 5 : 14 }, (_, i) => ({ ...queued, id: "suv" + i }));
  const fleet = [police, ...ordinary];
  for (const rider of [null, police]) assert.deepEqual(closeCars(fleet, camera.position, phone, rider), new Set(ordinary));
  for (const [offset, expected] of [[220, far], [0, near]]) {
    camera.position.set(x + offset, 5, -y);
    cars.update(x, y, 0, false, camera);
    assert.ok(marked.userData.cars.includes(police));
    assert.ok(expected.userData.cars.includes(queued));
    assert.ok(![...far.userData.cars, ...near.userData.cars].includes(police));
  }
  cars.makeRoom([]);
  advance(30);
  assert.ok(police.speed > 0 && queued.speed > 0);
});

test("A narrow block keeps the oncoming lane and fits the curb without changing survey data", () => {
  const roads = [
    { from: 1, to: 2, lane: 7, parked: 10, spaces: [[50,9],[80,9]] },
    { from: 2, to: 1, lane: 7, parked: 10, spaces: [] },
  ];
  const [a, b] = fitLanes(roads);
  assert.equal(roads[0].lane, 7);
  assert.ok(a.lane + b.lane >= 9);
  assert.deepEqual(a.usable, [true,true]);
  assert.ok(a.spaces.every(([,off]) => off - a.lane >= 9));
});

test("Responder previews pass parked cars, queue at crossings and keep the engine clear after arrival", () => {
  const city = read(data()), rates = responseRates(city);
  const at = traffic(city, "weekday", 1, crashes(city, "weekday", 1));
  for (const [role, [minute, x, y]] of Object.entries(samples)) {
    const crowd = drivers(city, c => {
      const body = appearance(city, c).body;
      c.service = rates.choose(c, body);
      return body;
    });
    const trip = crowd.update(at, minute, x, y, 950, 0).find(o => o.car.service === role && !o.parked);
    const start = trip.d;
    let passing = 0, arrivals = 0;
    // Follow the engine to the end of its trip and watch other cars
    // pull out around it on Huron Ave. The other previews cover 3 min.
    const frames = role === "fire" ? 11000 : 1800;
    for (let frame = 1; frame <= frames; frame++) {
      const nearby = crowd.update(at, minute + frame / 600, trip.pose.x, trip.pose.y, 950, .1);
      assert.ok(nearby.includes(trip));
      for (const o of nearby) {
        if (o === trip || o.away >= 1) continue;
        if (Math.abs(o.pose.x - trip.pose.x) > 40 || Math.abs(o.pose.y - trip.pose.y) > 40) continue;
        if (o.parked && !trip.parked) passing++;
        if (trip.parked && !o.parked && o.speed > 2) arrivals++;
        assert.ok(!overlaps(trip, trip.pose, o, o.pose), role + " hit " + o.id + " at frame " + frame);
      }
    }
    if (role === "fire") {
      assert.ok(passing > 50);
      assert.ok(trip.parked && !trip.away, "engine parked at the curb");
      assert.ok(arrivals > 20, "traffic kept moving after arrival");
    }
    assert.ok(trip.d - start > 600, role + " made progress");
  }
});

test("yielding on DeWolfe leaves the fire engine's turn into Memorial clear", () => {
  // Two trips reach adjacent corners together. The usual 22-foot stop on
  // this short approach is still inside the sweep of the truck.
  const city = read(data());
  function car(id, nodes) {
    const legs = nodes.slice(1).map((to, i) => {
      const k = city.streets.findIndex(s => s.from === nodes[i] && s.to === to);
      const start = i ? 1 + (i - 1) / 60 : 0, arrive = 1 + i / 60;
      return { k, a: 0, b: 1, start, arrive, leave: arrive };
    });
    return { id, service: id === "fire" ? "fire" : null, shade: .0012, start: 0, end: legs.at(-1).arrive, trip: {}, legs };
  }
  const pair = [
    car("fire", [1570, 1491, 1485, 1456]),
    car("sedan", [1426, 1475, 1491, 1485, 1456]),
  ];
  const nearby = () => pair, crowd = drivers(city, c => c.service ? "truck" : "sedan");
  for (let i = 0; i <= 110; i++) {
    const [engine, sedan] = crowd.update(nearby, 1 + i / 600, -1390, -3200, 950, i ? .1 : 0);
    assert.ok(!overlaps(engine, engine.pose, sedan, sedan.pose), "overlap at frame " + i);
  }
  assert.ok(crowd.cars.get("fire").leg >= 2 && crowd.cars.get("sedan").leg >= 2);
});
