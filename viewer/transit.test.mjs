import test from "node:test";
import assert from "node:assert/strict";
import { Group, Raycaster, Vector3 } from "three";
import { local, railLayer, LIVE_EVERY_MS } from "./rail.js";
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
