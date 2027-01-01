import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as T from "three";
import { createTerrain } from "./terrain.js";
import { edges, heading, level, place, seatLechmere, width, TRACK } from "./lechmere-line.mjs";
import { canopy, houses, lechmereStation, nearLechmere, piers, platform, tail } from "./lechmere-station.mjs";
import { local, measure } from "./rail.js";
import { walkTrains } from "./walk-trains.js";

const read = (file) => JSON.parse(readFileSync(new URL("../" + file, import.meta.url)));
const terrain = createTerrain(read("data/terrain.json")), lines = read("data/service-shapes.json").shapes.filter((s) => s.route.startsWith("Green-"));
const draw = (x, y, land = terrain) => { const g = new T.Group(); lechmereStation(g, x, y, land); return g; };

test("the viaduct edges run smoothly and the deck clears the street", () => {
  for (let s = 0; s < edges.length - 1; s += 0.25) {
    assert.ok(width(s) > 32 && width(s) < 80, s + " " + width(s));
    const a = heading(s, 0), b = heading(s + 0.25, 0);
    assert.ok(a[0] * b[0] + a[1] * b[1] > 0.95, "kink at " + s);
    assert.ok(level(s) - 7.6 - terrain.elevationAt(...place(s, width(s) / 2)) > 14, "clearance at " + s);
  }
  for (const [a, b] of [platform, tail, canopy]) for (let s = a; s <= b; s += 0.1) assert.ok(width(s) > 2 * 18.4 + 8);
});

test("piers leave the crossing streets open", () => {
  // Water Street, North First Street and East Street in the 2025 aerial.
  for (const s of piers) for (const [a, b] of [[11.2, 12.2], [22.6, 24.6], [27.4, 28.3]]) assert.ok(s < a || s > b, String(s));
});

test("each direction keeps right on its own track at the measured level", () => {
  for (const { line, direction } of lines) {
    const seat = seatLechmere(line);
    assert.ok(seat && seat.line.length === seat.level.length);
    const cum = measure(seat.line);
    assert.ok(cum.every((d, i) => !i || d > cum[i - 1]));
    // Direction 0 heads for Boston on the side beside the highway.
    const k = seat.level.findIndex((z) => z !== null) + 40, [x, y] = seat.line[k];
    let best = 99;
    for (let s = 0; s < edges.length - 1; s += 0.05) { const [X, Y] = place(s, direction ? -TRACK : TRACK); best = Math.min(best, Math.hypot(X - x, Y - y)); }
    assert.ok(best < 1.5, String(best));
    for (const z of seat.level) assert.ok(z === null || (z > 40 && z < 46.5));
  }
  assert.equal(seatLechmere([[0, 0], [100, 0]]), null);
});

test("the station draws nearby, grows lighter with distance and disappears out of range", () => {
  const [x, y] = place(25, 20), size = (g) => g.children[0].geometry.index.count / 3;
  const near = draw(x, y), away = draw(x - 1000, y - 3000);
  const far = draw(...place(0, -1600));
  assert.equal(away.children.length, 0);
  assert.ok(nearLechmere(x, y) && !nearLechmere(0, 0));
  assert.ok(size(far) < size(near) && size(near) < 60000, size(near) + " " + size(far));
  for (const g of [near, far, draw(x, y, { enabled: false, elevationAt: () => 0 })]) {
    const box = new T.Box3().setFromObject(g);
    assert.ok(Number.isFinite(box.min.y) && box.max.y - box.min.y < 90);
    assert.ok(g.children[0].geometry.attributes.position.array.every(Number.isFinite));
  }
  assert.ok(Math.abs(new T.Box3().setFromObject(draw(x, y, { enabled: false, elevationAt: () => 0 })).min.y) < 3);
  assert.equal(Object.keys(houses).length, 2);
});

test("a live train at the platform rides on the drawn deck, with or without terrain", async (t) => {
  // The platform centre in longitude and latitude.
  let [lon, lat] = [-71.077, 42.3715];
  const goal = place(25, TRACK);
  for (let i = 0; i < 8; i++) {
    const [x, y] = local(lon, lat), [ex] = local(lon + 0.001, lat), [, ny] = local(lon, lat + 0.001);
    lon += ((goal[0] - x) / (ex - x)) * 0.001;
    lat += ((goal[1] - y) / (ny - y)) * 0.001;
  }
  const u = heading(25, TRACK), bearing = (Math.atan2(u[0], u[1]) * 180) / Math.PI;
  const vehicle = { id: "a", attributes: { longitude: lon, latitude: lat, bearing, direction_id: 0, updated_at: new Date().toISOString(), carriages: [{ label: "3905" }] },
    relationships: { route: { data: { id: "Green-E" } }, trip: { data: { id: "b" } } } };
  t.mock.method(globalThis, "fetch", async (url) => Response.json(String(url).startsWith("data/") ? read(url) : { data: [vehicle] }));
  t.mock.method(globalThis, "setTimeout", () => {});
  for (const land of [terrain, { enabled: false, elevationAt: () => 0 }]) {
    const trains = await walkTrains(new T.Group(), [], land);
    trains.visible = true;
    await new Promise((resolve) => setImmediate(resolve));
    trains.update(...goal, { route: "Green-E", vehicleId: "a", tripId: "b" });
    const { at, lift } = trains.pose;
    assert.ok(Math.hypot(at[0] - goal[0], at[1] - goal[1]) < 45, String(at));
    const rail = lift + (land.enabled ? 0 : 15);
    assert.ok(rail > 40.4 && rail < 41.6, String(rail));
    trains.visible = false;
  }
});
