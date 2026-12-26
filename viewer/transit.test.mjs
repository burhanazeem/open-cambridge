import test from "node:test";
import assert from "node:assert/strict";
import { Group, Raycaster, Vector3 } from "three";
import { local, railLayer, mapFeed, liveCount, LIVE_EVERY_MS, LIVE_STALE_MS } from "./rail.js";
import { busLayer } from "./bus.js";
import { walkTrains, CONSISTS } from "./walk-trains.js";

const [x, y] = local(-71.1, 42.37);
const line = [[x - 600, y], [x + 600, y]];
const data = {
  "data/service-shapes.json": { routes: [], shapes: [{ route: "Green-D", line }], stations: [] },
  "data/rail-history.json": { records: [] },
  "data/bus-routes.json": {
    routes: [{ id: "1", name: "1", long_name: "Main", patterns: [{ line, typicality: "typical" }] }],
    stops: [{ id: "123", name: "Main", routes: ["1"], point: [x + 100, y] }],
  },
};

for (const [name, create, route] of [["bus", busLayer, "1"], ["train", railLayer, "Green-D"]]) {
  test(name + " selections follow the same report across refreshes and clear on removal", async t => {
    t.mock.method(globalThis, "fetch", async url => Response.json(data[url] || {}));
    const layer = await create();
    const vehicle = { id: "v", route, at: [x, y], label: "234", measured: Date.now(), status: "IN_TRANSIT_TO" };
    Object.assign(layer.state, { live: [vehicle], liveAt: Date.now() });
    const ctx = new Proxy({}, { get: () => () => ({ width: 5 }) });
    layer.draw(ctx, 400, 400, x, y, 1);
    const hit = layer.hit(200, 200);
    assert.equal(hit.vehicleId, "v");
    assert.match(hit.text, /in transit to/);
    assert.ok(layer.details().includes("1 " + name + " live"));
    layer.state.live = [{ ...vehicle, status: "STOPPED_AT", measured: Date.now() - 240000 }];
    assert.match(layer.vehicleHit(hit.vehicleId).text, /stopped at .*over 2 minutes old/);
    assert.match(layer.details(), /0 (buses|trains) live · 1 stale/);
    layer.state.live[0].measured = null;
    assert.match(layer.vehicleHit(hit.vehicleId).text, /Report time unknown/);
    layer.state.live = [{ ...vehicle, id: "other" }];
    assert.equal(layer.vehicleHit(hit.vehicleId), null);
    if (name === "bus") assert.match(layer.hit(300, 200).text, /Stop 123/);
  });
}

test("Walk can select a train after the occupied track moves outside the original bounds", async t => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const vehicle = { id: "first", attributes: { longitude: -71.1, latitude: 42.37, updated_at: new Date().toISOString() },
    relationships: { route: { data: { id: "Green-D" } } } };
  t.mock.method(globalThis, "fetch", async url => Response.json(data[url] || { data: [vehicle] }));
  const trains = await walkTrains(new Group(), []);
  t.after(() => { trains.visible = false; });
  trains.visible = true;
  for (const id of ["first", "second"]) {
    if (id === "second") {
      vehicle.id = id;
      vehicle.attributes.longitude += 0.001;
      t.mock.timers.tick(LIVE_EVERY_MS);
    }
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(trains.update(x, y), 1);
    const [east] = local(vehicle.attributes.longitude, 42.37);
    const top = new Vector3(east - CONSISTS["Green-D"].length / 2, 50, -y);
    const ray = new Raycaster(top, new Vector3(0, -1, 0));
    assert.equal(trains.pick(ray)?.vehicle.id, id);
  }
});

for (const [route, left, right] of [["Red", 7, 7], ["Green-D", 4, 4], ["Red", 7, 4]]) {
  test(route + " display only interpolates matching grades (" + left + " to " + right + ")", async t => {
    const path = [-600, -500, 100, 600].map(dx => [x + dx, y]);
    const source = { id: "s", grade: [left, null, null, right],
      depth_ft: [left === 7 ? 20 : 0, null, null, right === 7 ? 60 : 0],
      height_ft: [left === 4 ? 20 : 0, null, null, right === 4 ? 60 : 0] };
    const files = {
      "data/service-shapes.json": { shapes: [{ id: "s", route, line: path }] },
      "data/rail-depth.json": { shapes: [source] },
      "data/train-fleet.json": {},
    };
    const vehicle = { id: "v", attributes: { longitude: -71.1, latitude: 42.37, updated_at: new Date().toISOString() },
      relationships: { route: { data: { id: route } } } };
    t.mock.method(globalThis, "fetch", async url => Response.json(files[url] || { data: [vehicle] }));
    const trains = await walkTrains(new Group(), []);
    t.after(() => { trains.visible = false; });
    trains.visible = true;
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(trains.update(x, y), 1);
    assert.equal(trains.count, left === 4 && right === 4 ? CONSISTS[route].cars : 0);
    trains.xray = true;
    trains.update(x, y);
    assert.deepEqual(trains.depth.shapes[0], source);
    if (left !== right) return assert.equal(trains.count, 0);
    assert.equal(trains.count, CONSISTS[route].cars);
    const head = x - CONSISTS[route].length / 2;
    const car = trains.pick(new Raycaster(new Vector3(head, 100, -y), new Vector3(0, -1, 0)));
    assert.ok(Math.abs((left === 7 ? car.depth : car.height) - (40 + (head - x) / 30)) < 0.01);
  });
}

test("the 2D map ages reports between polls and cancels the timer on stop", async t => {
  const now = 1000000;
  t.mock.timers.enable({ apis: ["Date", "setTimeout"], now });
  const labels = [], state = { live: [], onchange: () => labels.push(liveCount(state.live, "bus", "buses")) };
  let requests = 0;
  const feed = mapFeed(state, vehicles => { state.live = vehicles; }, async () => {
    requests++;
    return [2000, 4000].map(ms => ({ measured: now - LIVE_STALE_MS + ms }));
  });
  await feed.start();
  t.mock.timers.tick(2000);
  assert.deepEqual(labels, ["2 buses live"]);
  t.mock.timers.tick(1);
  assert.equal(labels.at(-1), "1 bus live · 1 stale");
  feed.stop();
  t.mock.timers.tick(LIVE_EVERY_MS * 2);
  assert.equal(labels.length, 2);
  assert.equal(requests, 1);
});
