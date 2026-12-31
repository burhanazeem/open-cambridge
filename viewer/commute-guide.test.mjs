import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { Group, MeshLambertMaterial, PerspectiveCamera } from "three";
import { read } from "../bikes/model.mjs";
import { lanes } from "../bikes/ride.mjs";
import { createSearch, splitAddress } from "./addresses.mjs";
import { avenueLife } from "./avenue-life.mjs";
import { createBikeState, stepBike } from "./bike.mjs";
import { curbCar } from "./car-entry.mjs";
import { approach, groundGuide, flightGuide, driveInput, bikeKeys } from "./commute-guide.mjs";
import { currentTrip } from "./commute-now.mjs";
import { buildPath, bikePath, createSurfaces } from "./commute-path.mjs";
import { createRouter, bikeGraph } from "./commute-route.mjs";
import { readCity } from "./context.js";
import { flyDrone, launch } from "./drone.mjs";
import { createWalls } from "./roam.mjs";
import { drive, takeWheel } from "./take-wheel.mjs";
import { walkTraffic } from "./walk-traffic.js";
import { createMotion, steer } from "./walker.mjs";
import { waterRecovery } from "./water-recovery.mjs";

const block = createRouter({
  names: ["South", "East", "North", "West"],
  edges: [
    [0, 0, 1, 0, 0, 0, [0, 0, 4000, 0]],
    [1, 1, 2, 0, 0, 0, [4000, 0, 4000, 4000]],
    [2, 2, 3, 1, 0, 0, [4000, 4000, 0, 4000]],
    [3, 3, 0, 0, 0, 0, [0, 4000, 0, 0]],
  ],
});
const clear = () => false;
const start = { x: 250, y: 0, heading: Math.PI / 2, speed: 0 };
const to = { x: 80, y: 0, label: "South" };
const line = { points: [[0, 0], [0, 200]] };
const north = { x: 0, y: 0, heading: 0, z: 1, speed: 0, size: 16 };

test("a driver facing away goes around the block while a scheduled trip may start in either direction", () => {
  const direct = block.route({ x: start.x, y: start.y }, to, "drive");
  assert.equal(direct.feet, 170);
  const active = block.route(start, to, "drive");
  assert.deepEqual(active.legs.map(l => l.edge), [0, 1, 2, 3, 0]);
  assert.equal(active.feet, 1430);
  assert.equal(block.route(start, to, "walk").feet, 170);
  assert.equal(block.route(start, to, "drive", [], new Set([1])).ok, false);
  assert.equal(block.route({ ...start, y: 400 }, { ...to, y: 400 }, "drive").ok, false);
});

test("a blocked crossing retries along another street and a blocked join stays put", () => {
  const destination = { x: 350, y: 400 };
  const tools = { router: block, follow: route => buildPath(route) };
  const wall = (x, y) => x > 360 && y > 120 && y < 260;
  const route = approach(tools, start, destination, "walk", wall);
  assert.ok(route.ok && !route.path.points.some(([x, y]) => wall(x, y)));
  assert.ok(route.path.points.some(([x]) => x < 30));
  const here = { ...north, x: -12 };
  assert.equal(groundGuide("walk", here, line, x => x > -9 && x < -4), undefined);
  assert.equal(groundGuide("drive", { ...north, heading: Math.PI, y: -10 }, line), undefined);
  assert.equal(groundGuide("bike", { ...north, x: 300 }, line), undefined);
  assert.equal(here.x, -12);
});

test("a crossing of the path cannot skip a loop, and off-route travel returns control", () => {
  const guide = groundGuide("walk", north, { points: [[0, 0], [0, 45], [45, 45], [45, 0], [0, 0], [0, -5]] });
  const first = guide.next(north, .05);
  assert.ok(first.left > 180 && first.dir[1] > .99 && !first.done);
  assert.ok(guide.next({ ...north, x: 45 }, .05).problem);
});

test("traffic on the road and around bends limits speed, other levels and the curb stay clear", () => {
  const guide = groundGuide("drive", north, line);
  const at = (x, y, z = 1) => ({ pose: { x, y, z, heading: 0 }, size: 16, speed: 0 });
  assert.equal(guide.next(north, .1, [at(8, 15), at(0, 17, 20)]).pace, 31);
  const stopped = at(0, 18);
  for (let i = 0; i < 300; i++) {
    const next = guide.next(north, .1, [stopped]);
    assert.ok(next.yielding && !next.problem && next.pace === 0);
  }
  const moving = guide.next(north, .1, []);
  assert.ok(!moving.yielding && !moving.problem && moving.pace > 0);
  const curved = groundGuide("drive", north, { points: [[0, 0], [0, 12], [20, 30], [100, 30]] });
  const target = at(10, 21);
  target.pose.heading = .8;
  assert.ok(curved.next(north, .1, [target]).pace < curved.next(north, .1).pace);
});

test("the wheel brakes for a real queue without reversing, then pulls away on its own", () => {
  const me = takeWheel(north, 26, 16, "sedan");
  const guide = groundGuide("drive", me, line);
  const queue = [{ ...north, y: 51, fixed: true }];
  for (let i = 0; i < 24 * 12; i++) {
    const command = guide.next(me, 1 / 24, queue);
    drive(me, driveInput(command, me.speed), 1 / 24, () => ({ over: 0 }), queue);
    assert.ok(me.speed >= 0 && !me.bumped && !command.problem);
  }
  assert.ok(me.y > 15 && me.y < 35 && me.speed < .1);
  assert.ok(driveInput(guide.next(me, .05), me.speed).gas);
});

test("flight clears roofs and comes to a hover at different frame rates", () => {
  const survey = x => ({ land: 0, top: x > 180 && x < 305 ? 192 : -Infinity });
  const target = { x: 750, y: 20 };
  for (const hz of [12, 24, 60, 144]) {
    let me = launch(0, 0, 0, -Math.PI / 2);
    const course = flightGuide(me, target, survey);
    let done = false;
    for (let i = 0; i < 45 * hz; i++) {
      const cmd = course.next(me, 1 / hz);
      if (cmd.done) { done = true; break; }
      assert.ok(!cmd.problem);
      const after = flyDrone(me, cmd.stick, 1 / hz, survey, true);
      assert.ok(Math.hypot(after.x - me.x, after.y - me.y) < 45 / hz);
      assert.ok(after.z > survey(after.x).top && !after.damage);
      me = after;
    }
    assert.ok(done && Math.hypot(me.x - target.x, me.y - target.y) < 2);
    assert.ok(Math.hypot(me.vx, me.vy) < .75 && Math.abs(me.vz) < 1);
    assert.ok(me.z > 93 && me.z < 97);
  }
});

test("a ceiling, a solid wall or a failed drone interrupts guidance", () => {
  const d = launch(0, 0, 0, 0);
  for (const spot of [{ land: 21, water: 0 }, { land: 0, top: 40 }])
    assert.equal(flightGuide(d, to, () => spot).next(d, .05).problem, true);
  assert.equal(flightGuide(d, to, () => ({ land: 0 })).next({ ...d, failed: true }, .05).problem, true);
});

function mockTrip(overrides = {}) {
  const actor = { mode: "drive", vehicle: {}, me: { ...start } };
  const messages = [], updates = [];
  const controller = currentTrip({
    actor: () => actor, blocked: clear, traffic: () => [],
    load: async () => ({ router: block, follow: buildPath }),
    update: (trip, error) => updates.push(error ?? trip.phase),
    release: (...args) => messages.push(args), ...overrides,
  });
  controller.open();
  return { actor, controller, messages, updates };
}

test("typing and loading brake first, then plan from the actual stopped position", async () => {
  const { actor, controller } = mockTrip();
  actor.me.speed = 24;
  assert.equal(driveInput(controller.tick(.05), 24).brake, true);
  await controller.choose(to);
  assert.deepEqual(controller.tick(.05), {});
  actor.me.x += 10;
  actor.me.speed = 0;
  const first = controller.tick(.05);
  assert.equal(controller.trip.phase, "moving");
  assert.ok(first.left > 1000 && first.pace > 0);
  assert.equal(actor.me.x, 260);
});

test("loads that finish after cancellation, re-entry or a vehicle change cannot start a trip", async () => {
  let finish;
  const { controller, actor } = mockTrip({ load: () => new Promise(resolve => { finish = resolve; }) });
  const waiting = controller.choose(to);
  controller.end();
  controller.open();
  finish({ router: block, follow: buildPath });
  await waiting;
  assert.equal(controller.trip.phase, "editing");
  const retry = controller.choose(to);
  actor.vehicle = {};
  finish({ router: block, follow: buildPath });
  await retry;
  assert.equal(controller.trip, null);
  assert.equal(controller.tick(.1), undefined);
});

test("a failed request can retry and invalid endpoints remain editable", async () => {
  const { controller, updates } = mockTrip({ load: async () => { throw Error("offline"); } });
  await controller.choose(to);
  assert.match(updates.at(-1), /network/);
  assert.equal(controller.trip.phase, "editing");
  const second = mockTrip();
  await second.controller.choose(start);
  second.controller.tick(.1);
  assert.match(second.updates.at(-1), /already/);
  assert.equal(second.controller.trip.phase, "editing");
});

test("manual commands, a mode change or a bump cancel guidance before another step", async () => {
  for (const reason of ["manual", "changed", "impact"]) {
    const { controller, actor, messages } = mockTrip();
    await controller.choose(to);
    assert.ok(controller.tick(.05).pace > 0);
    if (reason === "changed") actor.mode = "bike";
    if (reason === "impact") actor.me.bumped = true;
    assert.equal(controller.tick(.05, reason === "manual"), undefined);
    assert.equal(controller.trip, null);
    assert.equal(messages.at(-1)[1], reason === "manual");
  }
});

const file = path => readFileSync(new URL("../" + path.split("?")[0], import.meta.url));
const load = path => JSON.parse(gunzipSync(file(path)));

test("a typed Cambridge address takes the current walker, bike and borrowed car there with their own physics", async t => {
  t.mock.method(globalThis, "fetch", async path => new Response(file(path)));
  const { B, P, streets, water } = await readCity();
  const find = createSearch(P, load("walk/addresses.json.gz"));
  const label = "1137 Massachusetts Ave";
  const hit = find(label, 8)[0];
  assert.equal(hit.label, label);
  const b = (hit.building && B.find(entry => entry[0] === hit.building)) || P[hit.lot].main;
  const [x, y] = hit.point ?? [(b.box[0] + b.box[2]) / 2, (b.box[1] + b.box[3]) / 2];
  const place = { x, y, label, street: splitAddress(label).street };
  const walls = createWalls(B), surfaces = createSurfaces(streets);
  const waterCheck = waterRecovery({ water, surfaces, blocked: walls.inside });
  const blocked = (mode, x, y) => (mode !== "drive" || !surfaces.road(x, y)) && walls.inside(x, y) || waterCheck.open(x, y, false);
  const street = { router: createRouter(load("walk/commute-graph.json.gz")),
    follow: route => buildPath(route, { surfaces, inside: walls.inside }) };
  const bikes = read(load("bikes/data.json.gz")), paths = lanes(bikes, load("bikes/lanes.json.gz"), surfaces.road);
  const cycle = { router: createRouter(bikeGraph(bikes)), follow: route => bikePath(route, bikes, paths, walls) };
  const group = new Group(), cam = new PerspectiveCamera();
  avenueLife(group, {}, -453, -2568, { solid: { mat: new MeshLambertMaterial() } }, false, false, 155);
  const parked = group.userData.parkedCars, curb = parked.find(o => o.id === 1536);
  const cars = await walkTraffic(new Group(), { enabled: false, elevationAt: () => 0 }, false, streets, () => parked);
  const dt = .08;
  for (const mode of ["walk", "bike", "drive"]) {
    let me = { x: -453, y: -2568, speed: 0, heading: curb.heading };
    let motion = createMotion(), bike = createBikeState(), message, end;
    if (mode === "drive") {
      cars.setTime("weekday", 495);
      cam.position.set(curb.x, 5, -curb.y);
      cars.update(curb.x, curb.y, 0, false, cam);
      cars.board(curbCar(curb), true);
      assert.ok(cars.takeOver());
      me = cars.chosen.wheel;
    }
    const trip = currentTrip({
      actor: () => ({ mode, me, vehicle: cars.chosen }), load: async () => mode === "bike" ? cycle : street,
      blocked, traffic: () => cars.streetCars.concat(parked.filter(o => o.id !== curb.id)),
      update: (t, error) => { assert.equal(error, undefined); if (t.guide) end = t.guide.end; },
      release: msg => { message = msg; },
    });
    trip.open();
    await trip.choose(place);
    const before = [me.x, me.y];
    for (let i = 0; i < 700 && trip.trip; i++) {
      const cmd = trip.tick(dt);
      if (!cmd) break;
      const { x, y } = me;
      if (mode === "drive") {
        cars.steer(driveInput(cmd, me.speed), dt, (x, y) => blocked("drive", x, y));
        assert.equal(cars.chosen.wheel, me);
        assert.ok(!me.bumped);
        cars.advance(dt);
        cam.position.set(me.x, 5, -me.y);
        cars.update(me.x, me.y, dt, false, cam);
      } else if (mode === "bike") {
        const out = stepBike(bike, { held: bikeKeys(cmd, me.speed), grade: 0, dt, yaw: me.heading, x, y, walls });
        bike = out.state;
        me = { x: out.x, y: out.y, speed: bike.speed, heading: out.yaw };
      } else {
        motion = steer(motion, { dir: cmd.dir, speed: 5, dt });
        [me.x, me.y] = walls.move(x, y, ...motion.step);
        me.speed = motion.drive;
        me.heading = motion.heading;
      }
      const step = Math.hypot(me.x - x, me.y - y);
      assert.ok(step <= dt * (mode === "drive" ? 32 : mode === "bike" ? 20 : 6));
    }
    assert.equal(message, "Arrived near " + label + ".", mode);
    assert.ok(Math.hypot(me.x - before[0], me.y - before[1]) > 100);
    assert.ok(Math.hypot(me.x - end[0], me.y - end[1]) < 4);
    // The address is inside a large building. Stop on the lane or
    // sidewalk next to its frontage, at the same point along the block.
    const { router } = mode === "bike" ? cycle : street;
    const frontage = router.locate(place, mode, "end");
    const actual = router.locate({ ...me, street: place.street }, mode, "end");
    assert.equal(actual.edge, frontage.edge);
    assert.ok(Math.abs(actual.d - frontage.d) < 5);
  }
});
