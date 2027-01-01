import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Matrix4, PerspectiveCamera, Raycaster, Scene, Vector3 } from "three";
import { longfellow, TRACK } from "./longfellow-bridge.mjs";
import { level, place, RAIL, TRACK as greenRail, platform } from "./lechmere-line.mjs";
import { matchTrack, measure } from "./rail.js";
import { createTerrain } from "./terrain.js";
import { stations } from "./subway-stations.mjs";
import { departures } from "./subway-timetable.mjs";
import { frameSubway, subwayTrack } from "./subway-track.mjs";
import { subwayScene } from "./subway-scene.mjs";

const read = file => JSON.parse(readFileSync(new URL("../data/" + file + ".json", import.meta.url)));
const data = read("subway-timetable"), depth = read("rail-depth");
const terrain = longfellow.over(createTerrain(read("terrain"), []));
const query = (a, b) => departures(data, "place-" + a, "place-" + b, Date.parse("2026-12-31T16:00:00Z"))[0];
const close = (a, b, tolerance = .001) => assert.ok(Math.abs(a - b) < tolerance, a + " vs " + b);
const rider = (pose, windowSeat = true) => ({ pose, windowSeat, orbit: 0, elevation: 0, zoom: 1, yaw: pose.heading });

test("every scheduled alignment fits its full consist and stops at the projected platform", () => {
  assert.deepEqual(Object.keys(stations).sort(), Object.keys(data.stations).sort());
  for (const [key, pattern] of data.patterns.entries()) {
    const [,,start, index] = Object.values(data.services).flat().find(([, k]) => k === key);
    const times = data.offsets[index], calls = pattern.stops.map((platform, i) => ({
      platform, arrival: (start + times[i * 2]) * 1000, departure: (start + times[i * 2 + 1]) * 1000,
    }));
    const run = { ...pattern, calls, departure: calls[0].departure }, track = subwayTrack(data, depth, run, terrain);
    for (const [i, c] of calls.entries()) {
      const pose = track.sample(c.arrival), platform = track.stops[i];
      assert.equal(pose.index, i);
      assert.equal(pose.cars.length, track.spec.cars);
      assert.equal(platform.id, c.platform);
      close(pose.d, platform.d);
      close(track.elevation(pose.d), platform.lift);
      assert.equal(pose.underground, platform.below);
      const [x, y] = track.point(pose.d), [a, b] = data.platforms[c.platform].point;
      assert.ok(Math.hypot(x - a, y - b) < 65);
      const front = pose.cars[0], rear = pose.cars.at(-1);
      close(front.mid + front.length / 2 - pose.d, track.span / 2);
      close(pose.d - rear.mid + rear.length / 2, track.span / 2);
      if (!i) continue;
      const previous = calls[i - 1];
      const seconds = (c.arrival - previous.departure) / 1000;
      let last = track.sample(previous.departure);
      for (let t = 1; t <= seconds; t++) {
        const p = track.sample(previous.departure + t * 1000);
        assert.ok(p.d > last.d && p.d - last.d < 80);
        for (const car of p.cars) assert.ok(Math.abs(car.pitch) < .05);
        last = p;
      }
    }
  }
});

test("opposite Longfellow rides stay on their own track, above the measured deck, facing Back Bay", () => {
  const directions = [];
  for (const [a, b] of [["knncl", "chmnl"], ["chmnl", "knncl"]]) {
    const run = query(a, b), track = subwayTrack(data, depth, run, terrain);
    const cam = new PerspectiveCamera(73, 390 / 844, .35, 10500);
    cam.zoom = 1.14;
    cam.updateProjectionMatrix();
    let samples = 0, middle = Infinity, middleView;
    for (let ms = run.departure; ms <= run.arrival; ms += 250) {
      const pose = track.sample(ms), [s, offset] = longfellow.station(...pose.at);
      if (s < 100 || s > 1800) continue;
      const sign = a === "knncl" ? -1 : 1;
      close(offset, sign * TRACK, .06);
      close(pose.lift, longfellow.deckLevel(s) + 1.41, .02);
      assert.ok(!pose.underground);
      frameSubway(cam, rider(pose), 390, 844);
      const direction = cam.getWorldDirection(new Vector3());
      assert.ok(direction.z > .92 && Math.abs(direction.y) < .1);
      // The entire span keeps both mapped towers inside the narrow
      // phone window, with equal margins around the pair.
      const hancock = new Vector3(10020, 770, 10430).project(cam);
      const prudential = new Vector3(8023, 755, 11187).project(cam);
      for (const p of [hancock, prudential])
        assert.ok(Math.abs(p.x) < .83 && Math.abs(p.y) < .85 && p.z < 1 && p.z > 0);
      close(hancock.x + prudential.x, 0, .04);
      if (Math.abs(s - 955) < middle) {
        middle = Math.abs(s - 955);
        middleView = direction;
      }
      close(Math.hypot(cam.position.x - pose.at[0], -cam.position.z - pose.at[1]), pose.cabin.offset);

      samples++;
      frameSubway(cam, rider(pose, false), 390, 844);
      assert.ok(cam.position.y > pose.lift + 25);
    }
    assert.ok(samples > 80);
    directions.push(middleView);
  }
  assert.ok(directions[0].dot(directions[1]) > .999);
});

test("both Green Line directions use the Lechmere viaduct and stop fully alongside the island", () => {
  for (const land of [terrain, { enabled: false }]) {
    for (const route of [["unsqu", "spmnl"], ["spmnl", "unsqu"], ["esomr", "spmnl"], ["spmnl", "esomr"]]) {
      const run = query(...route), track = subwayTrack(data, depth, run, land);
      const shape = { route: run.route, line: track.line, cum: measure(track.line) };
      const distance = s => matchTrack({
        at: place(s, run.direction ? -greenRail : greenRail), route: run.route,
      }, [shape], 4).d;
      for (let s = 1; s < 48; s += .5) {
        const d = distance(s);
        close(track.elevation(d), level(s) + RAIL - (land.enabled ? 0 : 15));
        assert.ok(d >= track.viaduct[0] && d <= track.viaduct[1]);
      }
      const [lo, hi] = platform.map(distance).sort((a, b) => a - b);
      const center = track.stops.find(p => p.station === "place-lech").d;
      assert.ok(center - track.span / 2 > lo && center + track.span / 2 < hi);
    }
  }
});

function mockSigns(t) {
  const old = globalThis.document;
  globalThis.document = { createElement: () => ({ getContext: () => ({ fillText() {}, fillRect() {} }) }) };
  t.after(() => { if (old) globalThis.document = old; else delete globalThis.document; });
}

test("scheduled cars use their drawn poses across tunnel and daylight and clean up on exit", t => {
  mockSigns(t);
  for (const [a, b] of [["alfcl", "chmnl"], ["knncl", "chmnl"], ["spmnl", "esomr"], ["unsqu", "spmnl"]]) {
    const city = new Scene(), run = query(a, b), stage = subwayScene(city, data, depth, run, terrain);
    const matrix = new Matrix4(), location = new Vector3();
    const resources = new Set();
    stage.root.traverse(mesh => {
      if (!mesh.isMesh) return;
      for (const item of [mesh.geometry, mesh.material, mesh.material.map].filter(Boolean)) {
        resources.add(item);
        item.addEventListener("dispose", () => resources.delete(item));
      }
    });
    for (const at of [run.departure, (run.departure + run.arrival) / 2, run.arrival]) {
      const pose = stage.track.sample(at);
      stage.place(pose, true);
      assert.equal(stage.root.parent === city, !pose.underground);
      const first = stage.train.children[0], car = pose.cars[0];
      first.getMatrixAt(0, matrix);
      location.setFromMatrixPosition(matrix);
      close(location.x, car.at[0]);
      close(-location.z, car.at[1]);
      close(location.y, car.lift);
      if (!pose.red) {
        assert.equal(stage.train.children.length, 6);
        assert.equal(car.ends.length, 2);
      }
      let meshes = 0, triangles = 0;
      stage.root.traverseVisible(o => {
        if (!o.isMesh) return;
        meshes++;
        const g = o.geometry;
        triangles += (g.index?.count ?? g.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1);
      });
      assert.ok(meshes > 10 && meshes < 80 && triangles < 155000);
    }
    stage.dispose();
    assert.equal(resources.size, 0);
    assert.equal(city.children.length, 0);
  }
});

test("fast replay preloads the portal only for trips that reach it and stays within the surface overlap", () => {
  const red = query("alfcl", "chmnl"), track = subwayTrack(data, depth, red, terrain);
  const last = red.calls.length - 1;
  const alewife = track.sample(red.departure), kendall = track.sample(red.calls[last - 1].arrival);
  assert.equal(track.surface(alewife, last, 30), null);
  assert.equal(track.surface(kendall, last - 1, 30), null);
  assert.deepEqual(track.surface(kendall, last, 30), track.point(track.portal));
  for (const [a, b] of [["knncl", "chmnl"], ["chmnl", "knncl"], ["unsqu", "spmnl"], ["spmnl", "esomr"]]) {
    const run = query(a, b), path = subwayTrack(data, depth, run, terrain);
    for (let now = run.departure; now <= run.arrival; now += 500) {
      const pose = path.sample(now);
      if (pose.underground) continue;
      const end = run.calls.length - 1, [x, y] = path.surface(pose, end, 30);
      assert.ok(Math.hypot(x - pose.at[0], y - pose.at[1]) < 310);
      assert.deepEqual(path.surface(pose, end, 1), pose.at);
      if (now === run.arrival) assert.deepEqual([x, y], pose.at);
    }
  }
});

test("inside the tunnel, Follow shows the section and train, Window sees past its own car", t => {
  mockSigns(t);
  for (const [a, b] of [["harsq", "cntsq"], ["cntsq", "harsq"]]) {
    const run = query(a, b), stage = subwayScene(new Scene(), data, depth, run, terrain);
    const pose = stage.track.sample(run.departure + (run.arrival - run.departure) * .42);
    for (const [w, h] of [[390, 844], [1280, 760]]) for (const window of [false, true]) {
      const cam = new PerspectiveCamera(w < h ? 73 : 66, w / h, .35, 1450);
      frameSubway(cam, rider(pose, window), w, h);
      stage.place(pose, window);
      cam.updateMatrixWorld();
      stage.root.updateMatrixWorld();
      const meshes = [], ray = new Raycaster();
      stage.root.traverseVisible(o => { if (o.isMesh) meshes.push(o); });
      let train = 0, solid = 0;
      for (const x of [-.7, -.35, 0, .35, .7]) for (const y of [-.7, -.35, 0, .35, .7]) {
        ray.setFromCamera({ x, y }, cam);
        const [hit] = ray.intersectObjects(meshes, false);
        if (hit) solid++;
        if (hit?.object.parent === stage.train) train++;
      }
      assert.ok(solid >= 22, solid + " of 25 rays met a surface");
      if (window) assert.equal(train, 0);
      else assert.ok(train > 0 && train <= 12);
    }
    stage.dispose();
  }
});

test("the phone passenger can read the physical name board at each of the 21 platforms", t => {
  mockSigns(t);
  const seen = new Set(), ray = new Raycaster();
  for (const [a, b] of [["alfcl", "chmnl"], ["chmnl", "alfcl"], ["unsqu", "spmnl"],
    ["spmnl", "unsqu"], ["esomr", "spmnl"], ["spmnl", "esomr"]]) {
    const run = query(a, b), stage = subwayScene(new Scene(), data, depth, run, terrain);
    const cam = new PerspectiveCamera(73, 390 / 844, .35, 1450);
    for (const stop of run.calls) {
      const pose = stage.track.sample(stop.arrival);
      frameSubway(cam, rider(pose), 390, 844);
      stage.place(pose, true);
      cam.updateMatrixWorld();
      stage.root.updateMatrixWorld();
      const meshes = [];
      stage.root.traverseVisible(m => { if (m.isMesh) meshes.push(m); });
      const range = m => cam.position.distanceTo(m.position);
      const [panel] = meshes.filter(m => m.name === stop.name).sort((p, q) => range(p) - range(q));
      assert.ok(panel, stop.platform);
      for (const x of [-.4, 0, .4]) for (const y of [-.3, 0, .3]) {
        const { width, height } = panel.geometry.parameters;
        const pt = panel.localToWorld(new Vector3(x * width, y * height, 0)).project(cam);
        assert.ok(Math.abs(pt.x) < .8 && Math.abs(pt.y) < .6 && pt.z > 0 && pt.z < 1, stop.name);
        ray.setFromCamera(pt, cam);
        const [hit] = ray.intersectObjects(meshes, false);
        assert.equal(hit?.object?.id, panel.id, stop.name);
      }
      seen.add(stop.platform);
    }
    stage.dispose();
  }
  assert.equal(seen.size, 21);
});
