import test from "node:test";
import assert from "node:assert/strict";
import { Matrix4, PerspectiveCamera, Raycaster, Scene, Vector3 } from "three";
import { placeRow, roadway, buildingObstacles, walkBikes, docked, badgeText, bikeGeometry, dockGeometry, pillarGeometry, DOCK_FT } from "./walk-bikes.js";
import { STATIONS_URL, SILENT_MS } from "./bikes.js";
import { local } from "./rail.js";
import { createNavigator } from "./navigation.mjs";

// One street running east along y = 0. Path points are in tenths of a foot.
const nav = createNavigator([["Main St", [-5000, 0, 5000, 0], 2, 1, 2]]);
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, a + " is not " + b);

test("a row runs along its street with the street on its left", () => {
  const north = placeRow(nav, [0, 30], 19), south = placeRow(nav, [0, -30], 19);
  assert.deepEqual(north.at, [0, 30]);
  // Local +z, where the bikes are, is to the right of the heading: away from the street on both sides.
  const right = r => [Math.cos(r.heading), -Math.sin(r.heading)];
  near(right(north)[1], 1);
  near(right(south)[1], -1);
});

// Main St is 40 feet wide, with a 30-foot side street running north from x = 0 to 30.
const road = roadway([[[-5000, -200, 5000, -200, 5000, 200, -5000, 200]], [[0, 0, 300, 0, 300, 3000, 0, 3000]]]);

test("road outlines are read in tenths of a foot, holes included", () => {
  assert.ok(road(-100, 0) && road(15, 250));
  assert.ok(!road(-100, 25) && !road(600, 0));
  const ring = roadway([[[0, 0, 1000, 0, 1000, 1000, 0, 1000], [400, 400, 600, 400, 600, 600, 400, 600]]]);
  assert.ok(ring(10, 10) && !ring(50, 50));
});

test("a row reported in the road moves to the nearest curb and leaves others alone", () => {
  const open = () => false;
  // The curb is at 20 feet and a row is 6 feet deep. The search steps by a foot.
  const { at: [, north] } = placeRow(nav, [-200, 3], 19, open, road), { at: [, south] } = placeRow(nav, [-200, -3], 19, open, road);
  assert.ok(north > 23 && north <= 24 && south < -23 && south >= -24, north + " " + south);
  assert.deepEqual(placeRow(nav, [-200, 30], 19, open, road).at, [-200, 30]);
});

test("a row slides clear of a side street", () => {
  const row = placeRow(nav, [-15, 10], 19, () => false, road);
  assert.equal(row.hits, 0);
  assert.ok(row.at[0] + (19 * DOCK_FT) / 2 + 3 < 0, "the pillar ends before the corner");
});

test("both building and roadway checks include the pillar and narrow obstacles between docks", () => {
  // Facing west, the east end of four docks is at x=5 and the pillar extends to x=8.
  for (const ring of [[61, 295, 62, 295, 62, 305, 61, 305], [-13, 200, -12, 200, -12, 400, -13, 400]]) {
    const wall = buildingObstacles([["test", 0, "BLDG", [[ring]]]]);
    const street = roadway([[ring]]);
    for (const row of [placeRow(nav, [0, 30], 4, wall), placeRow(nav, [0, 30], 4, undefined, street)]) {
      assert.ok(row);
      assert.notDeepEqual(row.at, [0, 30]);
    }
  }
  assert.equal(placeRow(nav, [0, 30], 4, () => true), null);
  assert.equal(placeRow(nav, [0, 30], 0), null, "unknown capacity has no invented dock");
});

test("a row slides or turns to stay out of buildings, and never turns into the street", () => {
  const wall = (x, y) => x > 20 && y > 20;   // a building to the east
  const slid = placeRow(nav, [0, 30], 19, wall);
  assert.equal(slid.hits, 0);
  assert.ok(slid.at[0] < 0);
  const alley = (x, y) => Math.abs(x) > 6 && y > 20;   // only a narrow gap between two buildings
  const main = roadway([[[-5000, -200, 5000, -200, 5000, 200, -5000, 200]]]);
  const turned = placeRow(nav, [0, 60], 19, alley, main);
  assert.equal(turned.hits, 0);
  near(Math.abs(Math.cos(turned.heading)), 1);
  const edge = (19 * DOCK_FT) / 2;
  assert.ok(turned.at[1] - edge >= 20 - DOCK_FT);
});

test("a station far from any street still has a place", () => {
  assert.deepEqual(placeRow(nav, [0, 3000], 19).at, [0, 3000]);
});

test("bikes fill the docks, out of service last, and none are drawn without a report", () => {
  const now = Date.now(), s = { capacity: 10, bikes: 6, broken: 2, measured: now };
  assert.deepEqual(docked(s, now), { docks: 10, ready: 6, broken: 2 });
  assert.deepEqual(docked({ ...s, bikes: 9, broken: 4 }, now), { docks: 10, ready: 9, broken: 1 });
  assert.deepEqual(docked({ ...s, measured: null }, now), { docks: 10, ready: 0, broken: 0 });
  assert.equal(badgeText(s, now), "6");
  assert.equal(badgeText({ ...s, bikes: 0 }, now), "0");
  assert.equal(badgeText({ ...s, measured: null }, now), "?");
});

test("bikes, docks and pillars have real-world sizes", () => {
  const size = g => {
    g.computeBoundingBox();
    const { min, max } = g.boundingBox;
    assert.ok(min.y >= -1e-6);
    return [max.x - min.x, max.y, max.z - min.z];
  };
  const [width, height, length] = size(bikeGeometry("#1769aa"));
  assert.ok(width < DOCK_FT && height > 3.5 && height < 4.5 && length > 5 && length < 6.5, [width, height, length].join());
  assert.equal(size(dockGeometry())[0], DOCK_FT);
  assert.ok(size(pillarGeometry())[1] < 8.5);
});

async function renderedStation(t, noFit = false) {
  const place = { station_id: "fixture", region_id: "8", lat: 42.37, lon: -71.1, capacity: 9 };
  const [x, y] = local(place.lon, place.lat);
  const report = { station_id: place.station_id, num_bikes_available: 4, num_docks_available: 5,
    is_installed: 1, last_reported: Math.floor(Date.now() / 1000) };
  t.mock.method(globalThis, "fetch", async url => ({
    ok: true, json: () => ({ data: { stations: [url === STATIONS_URL ? place : report] } }),
  }));
  const noop = () => {};
  globalThis.document = { createElement: () => ({ getContext: () => new Proxy({}, { get: () => noop }) }) };
  t.after(() => { delete globalThis.document; });
  const terrain = { enabled: true, elevationAt: (e, n) => 35 + (n - y) * .06 + (e - x) * .02 };
  const blocked = noFit ? (e, n) => Math.hypot(e - x, n - y) < 3 : undefined;
  const street = noFit ? (e, n) => Math.hypot(e - x, n - y) > 7 : undefined;
  const layer = walkBikes(new Scene(), { nearest: () => null }, blocked, street, terrain);
  t.after(() => { layer.visible = false; });
  layer.visible = true;
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(layer.update(x, y), true);
  assert.equal(layer.update(x, y), false);
  const badge = layer.group.children.find(c => c.isSprite);
  return { x, y, layer, badge, terrain, meshes: layer.group.children.filter(c => c.isInstancedMesh) };
}

test("docks, bikes, badges and hits share the local slope and follow the terrain toggle", async t => {
  const { x, y, layer, badge, terrain, meshes } = await renderedStation(t);
  const matrix = new Matrix4(), ground = v => terrain.elevationAt(v.x, -v.z);
  for (const mesh of meshes) {
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, matrix);
      const point = new Vector3(.5, 0, .5).applyMatrix4(matrix);
      assert.ok(Math.abs(point.y - ground(point)) < .001);
    }
  }
  near(badge.position.y, ground(badge.position) + 10.5);
  const hit = height => layer.pick(new Raycaster(new Vector3(x + 15, height, -y), new Vector3(-1, 0, 0)));
  assert.equal(hit(36).station, layer.station("fixture"));
  assert.equal(hit(1), null);
  terrain.enabled = false;
  assert.ok(layer.update(x, y));
  near(badge.position.y, 10.5);
  assert.equal(hit(36), null);
  assert.equal(hit(1).station.id, "fixture");
  t.mock.method(Date, "now", () => new Date().getTime() + SILENT_MS + 1);
  assert.ok(layer.update(x, y), "the counts expire even while stationary");
  assert.equal(meshes.reduce((sum, mesh) => sum + mesh.count, 0), 10, "nine docks and one pillar remain");
  layer.update(x + 1500, y);
  assert.equal(layer.station("fixture"), null);
  assert.equal(hit(1), null);
});

test("a blocked station keeps a visible, pickable marker without any dock or pillar", async t => {
  const { x, y, layer, badge, terrain, meshes } = await renderedStation(t, true);
  assert.ok(meshes.every(m => !m.count));
  assert.equal(layer.count, 1);
  assert.match(layer.station("fixture").placement, /Station marker/);
  const d = Math.hypot(badge.position.x - x, -badge.position.z - y);
  assert.ok(d >= 3 && d <= 7, "marker clears the building and stays off the street");
  near(badge.position.y, terrain.elevationAt(badge.position.x, -badge.position.z) + 10.5);
  const camera = new PerspectiveCamera(60, 1, .1, 500);
  camera.position.copy(badge.position);
  camera.position.z += 25;
  camera.updateMatrixWorld();
  const ray = new Raycaster();
  ray.setFromCamera({ x: 0, y: 0 }, camera);
  assert.equal(layer.pick(ray).station.id, "fixture");
  layer.visible = false;
  assert.equal(layer.pick(ray), null);
});
