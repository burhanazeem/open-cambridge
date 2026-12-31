import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { readCity } from "./context.js";
import { createWalls } from "./roam.mjs";
import { createSurfaces } from "./commute-path.mjs";
import { rideHeading } from "./ride-camera.js";
import { subwayLanding } from "./subway-landing.mjs";
import { RANGE, SHOULDER } from "./walker.mjs";
import { stationExits } from "./subway-track.mjs";
import { rates, subwayClock } from "./subway-time.mjs";
import { departures, rideProgress } from "./subway-timetable.mjs";

const read = f => readFileSync(new URL("../" + f, import.meta.url));
const data = JSON.parse(read("data/subway-timetable.json"));
const doors = Object.entries(data.stations).map(([id, s]) => [id, s.name, Object.values(s.entrances)]);
const run = departures(data, "place-alfcl", "place-chmnl", Date.parse("2026-12-31T16:00:00Z"))[0];

// Run Walk's own handlers against a controllable wall clock and render
// clock, as in walk-chunks.test.mjs. No live network or browser required.
function handlers(env) {
  const source = read("viewer/walk.js").toString();
  const names = ["nearSubway", "openSubway", "advanceSubway", "subwaySkip", "subwaySpeed", "subwayView", "subwayExit", "leaveSubway"];
  const fns = names.map(name => {
    const start = source.search(new RegExp("^(async )?function " + name + "\\(", "m"));
    assert.ok(start >= 0);
    return source.slice(start, source.indexOf("\n}\n", start) + 2);
  });
  return new Function("env", "with (env) {" + fns.join("\n") + "\nreturn {" + names + "};}")(env);
}

const noop = () => {};
function envFor(run) {
  const nodes = new Map();
  let loaded = 0, placed = 0, released = 0, restored = 0;
  const $ = id => {
    if (!nodes.has(id)) nodes.set(id, {
      open: false, hidden: true, checked: false,
      showModal() { this.open = true; },
    });
    return nodes.get(id);
  };
  const stage = {
    track: {
      sample: now => ({ ...rideProgress(run, now), heading: 0, at: [0, 0] }), surface: pose => pose.at,
      stops: run.calls.map(c => ({ exits: stationExits(data, c.platform) })),
    },
    place() { placed++; }, moveSeat: noop, train: { visible: true }, dispose() { released++; },
  };
  const saved = { plain: true, memorial: false, roof: false };
  const clock = subwayClock(run, true);
  clock.start(1000);
  const env = {
    Date: { now: () => env.wall }, performance: { now: () => env.tick },
    directions: null, wall: run.departure - 64000, tick: 1000, state: {}, $, subwayRequest: 0, subwayData: { data },
    ride: { subway: { run, stage, end: run.calls.length - 1, clock, start: 1000, saved },
      yaw: 0, windowSeat: false, orbit: .4, elevation: -.1, zoom: 1.5 },
    subwayUI: { update(_, now) { env.displayed = now; } },
    rideHeading, dirty: false, needsBlock: () => false, anchor: null, pendingCenter: null,
    cam: { clearViewOffset: noop }, canvas: { focus: noop }, document: { body: { dataset: { subway: "", riding: "train" } } },
    held: new Set(), showMode: noop, updateBikeUI: noop, lastUI: 0, error: noop,
    reducedMotion: { matches: false }, walls: { inside: () => false, reach: () => 1 },
    subwayLanding, travelSurfaces: { road: () => false },
    stepOut(point, yaw) { env.drop = point; env.exitYaw = yaw; },
    async loadBlock() { loaded++; }, async showTrains() { restored++; },
    counters: () => ({ loaded, placed, released, restored }),
  };
  return env;
}

test("wait for the departure by Cambridge time without consuming the loading interval or drawing stale cars", () => {
  const env = envFor(run), ui = handlers(env);
  ui.advanceSubway(.01);
  assert.equal(env.ride.pose.phase, "waiting");
  assert.equal(env.ride.subway.stage.train.visible, false);
  env.wall += 12000;
  ui.advanceSubway(.01);
  assert.equal(env.counters().placed, 1);
  ui.subwayView(true);
  assert.equal(env.ride.windowSeat, false);
  env.wall = run.departure - 7000;
  ui.advanceSubway(.01);
  assert.equal(env.ride.subway.stage.train.visible, true);
  env.wall = run.departure;
  ui.advanceSubway(.01);
  assert.equal(env.ride.pose.phase, "station");
  env.wall += 41000;
  env.tick += 41000;
  ui.advanceSubway(.01);
  assert.equal(env.displayed, run.departure + 41000);
  assert.equal(env.ride.pose.phase, "moving");
  ui.subwaySkip();
  assert.equal(env.ride.subway.clock.waiting, false);
});

test("skip only the wait, switch windows without moving, alight at the next stop and restore live preferences", () => {
  const env = envFor(run), ui = handlers(env);
  env.$("trains").checked = true;
  ui.advanceSubway(.016);
  env.tick += 12000;
  ui.subwaySkip();
  ui.advanceSubway(.016);
  assert.equal(env.displayed, run.departure);
  env.tick += 30000;
  ui.advanceSubway(.016);
  const last = env.ride.pose;
  ui.subwayView(true);
  ui.advanceSubway(.016);
  assert.ok(env.ride.windowSeat);
  assert.deepEqual(env.ride.pose, last);
  assert.deepEqual([env.ride.orbit, env.ride.elevation, env.ride.zoom], [0, 0, 1]);
  ui.subwayExit();
  assert.equal(env.ride.subway.end, 1);
  assert.equal(env.drop, undefined);
  env.tick += 900000;
  ui.advanceSubway(.016);
  assert.equal(env.ride.pose.index, 1);
  assert.equal(env.displayed, run.calls[1].arrival);
  ui.subwayExit();
  assert.equal(env.ride, null);
  assert.equal(env.counters().released, 1);
  assert.equal(env.counters().restored, 1);
  assert.deepEqual(env.state, { plain: true, memorial: false, roof: false });
  assert.deepEqual(env.document.body.dataset, {});
  assert.ok(Object.values(data.stations["place-davis"].entrances).includes(env.drop));
});

test("cancel returns to the original position without boarding a later live vehicle", () => {
  const env = envFor(run), ui = handlers(env);
  ui.leaveSubway(false);
  ui.leaveSubway(false);
  assert.equal(env.ride, null);
  assert.equal(env.drop, undefined);
  assert.deepEqual(env.counters(), { loaded: 1, placed: 0, released: 1, restored: 0 });
});

test("all eleven station areas have a mapped exit outside buildings and the road", async t => {
  t.mock.method(globalThis, "fetch", async url => new Response(read(url.split("?")[0])));
  const { B, streets } = await readCity(), walls = createWalls(B), surfaces = createSurfaces(streets);
  const env = Object.assign(envFor(run), {
    onFoot: () => true, wardrobe: false, placeBusy: false, kaiju: false, fall: null, quadNear: false,
    subwayDoors: doors, at: () => env.position,
  });
  const ui = handlers(env);
  for (const [id, , points] of doors) {
    const free = points.filter(([x, y]) => !walls.inside(x, y) && !surfaces.road(x, y));
    assert.ok(free.length > 0, id);
    for (const [x, y] of free) {
      env.position = { x, y };
      assert.equal(ui.nearSubway()[0], id);
    }
  }
  env.position = { x: 100000, y: 100000 };
  assert.equal(ui.nearSubway(), undefined);
});

test("closing the subway board during loading cannot reopen it or start a ride", async () => {
  let resolve;
  const waiting = new Promise(done => { resolve = done; });
  const env = Object.assign(envFor(run), {
    embedded: false, placeBusy: false, kaiju: false, ride: null, subwayLoad: waiting,
    setWalk: noop, subwayUI: { open() { throw Error("stale request"); } },
  });
  env.directions = { active: true, cancel() { this.active = false; } };
  const pending = handlers(env).openSubway("place-cntsq");
  assert.equal(env.directions.active, false);
  env.$("subwayDialog").open = false;
  resolve([data, {}]);
  await pending;
  assert.equal(env.$("subwayDialog").open, false);
  assert.equal(env.ride, null);
  assert.equal(env.subwayLoad, waiting);
});

test("each speed advances the train and the scheduled clock together regardless of frame rate", () => {
  for (const hz of [12, 30, 60, 144]) for (const speed of rates) {
    const env = envFor(run), ui = handlers(env);
    ui.advanceSubway(.01);
    ui.subwaySkip();
    ui.advanceSubway(.01);
    ui.subwaySpeed(speed);
    for (let frame = 1; frame <= 2 * hz; frame++) {
      env.tick = 1000 + frame * 1000 / hz;
      ui.advanceSubway(1 / hz);
    }
    const target = run.departure + 2000 * speed;
    assert.equal(env.displayed, target);
    assert.equal(env.ride.pose.fraction, rideProgress(run, target).fraction);
    assert.equal(env.ride.subway.clock.rate, speed);
  }
});

test("waiting is real time, changing speed is continuous, and each ride starts at 1×", () => {
  const env = envFor(run), ui = handlers(env);
  ui.advanceSubway(.01);
  ui.subwaySpeed(30);
  assert.equal(env.ride.subway.clock.rate, 1);
  env.wall += 45000;
  env.tick += 45000;
  ui.advanceSubway(.01);
  assert.equal(env.displayed, env.wall);
  ui.subwaySkip();
  env.tick += 2500;
  ui.subwaySpeed(10);
  ui.advanceSubway(.01);
  assert.equal(env.displayed, run.departure + 2500);
  ui.subwayView(true);
  env.tick += 500;
  ui.subwaySpeed(2);
  env.tick += 2000;
  ui.subwaySpeed(Infinity);
  ui.subwaySpeed(-1);
  ui.advanceSubway(.01);
  assert.equal(env.displayed, run.departure + 11500);
  assert.equal(env.ride.windowSeat, true);
  assert.equal(env.ride.subway.clock.rate, 2);
  env.$("subwaySpeed").value = "2";
  ui.leaveSubway(false);
  assert.equal(env.$("subwaySpeed").value, "1");
  assert.equal(envFor(run).ride.subway.clock.rate, 1);
  assert.equal(run.departure, run.calls[0].departure);
});

test("30× preserves every stop through a suspended frame, and stops exactly at the chosen exit", () => {
  for (const early of [false, true]) {
    const env = envFor(run), ui = handlers(env);
    ui.advanceSubway(.01);
    ui.subwaySkip();
    ui.advanceSubway(.01);
    ui.subwaySpeed(30);
    env.tick += 60000;
    for (let i = 1; i < run.calls.length; i++) {
      if (early && i === 3) ui.subwayExit();
      ui.advanceSubway(.093);
      assert.equal(env.ride.pose.index, i);
      assert.equal(env.displayed, run.calls[i].arrival);
      if (early && i === 3) break;
    }
    const end = early ? 3 : run.calls.length - 1;
    env.tick += 90000;
    ui.advanceSubway(.093);
    assert.equal(env.displayed, run.calls[end].arrival);
    assert.equal(env.ride.pose.index, end);
    ui.subwayExit();
    assert.ok(Object.values(data.stations[run.calls[end].station].entrances).includes(env.drop));
  }
});

test("changing rate before the initial street is ready cannot skip boarding", () => {
  const clock = subwayClock(run, false);
  clock.setRate(30, 500);
  const end = run.calls.length - 1;
  assert.equal(clock.step(0, 12000, end), run.departure);
  clock.start(12000);
  assert.equal(clock.step(0, 13000, end), run.departure + 30000);
});

test("a fast train cannot keep restarting an unfinished block", () => {
  const env = Object.assign(envFor(run), { pendingCenter: [9000, 9000], needsBlock: () => true });
  const ui = handlers(env);
  ui.advanceSubway(.01);
  ui.subwaySkip();
  ui.subwaySpeed(30);
  for (let n = 0; n < 60; n++) {
    env.tick += 16;
    ui.advanceSubway(.016);
  }
  assert.equal(env.counters().loaded, 0);
  env.pendingCenter = null;
  env.tick += 16;
  ui.advanceSubway(.016);
  assert.equal(env.counters().loaded, 1);
});

test("Walk here uses the correct side of Central and Kendall and a clear door at all 21 platforms", async t => {
  t.mock.method(globalThis, "fetch", async url => new Response(read(url.split("?")[0])));
  const { B, streets } = await readCity(), walls = createWalls(B), surfaces = createSurfaces(streets);
  assert.equal(Object.keys(data.platforms).length, 21);
  for (const id of Object.keys(data.platforms)) {
    const gates = stationExits(data, id);
    const exit = gates.find(([x, y]) => !walls.inside(x, y));
    assert.ok(exit && !surfaces.road(...exit), id);
  }
  for (const [origin, station, door] of [
    ["harsq", "cntsq", "door-cntsq-ibmass"], ["knncl", "cntsq", "door-cntsq-obmass"],
    ["cntsq", "knncl", "door-knncl-sbmain"], ["chmnl", "knncl", "door-knncl-nbhotel"],
  ]) {
    const [train] = departures(data, "place-" + origin, "place-" + station, run.departure);
    const env = Object.assign(envFor(train), { walls, travelSurfaces: surfaces });
    const entries = data.stations["place-" + station].entrances;
    const gates = env.ride.subway.stage.track.stops.at(-1).exits;
    const landing = subwayLanding(entries, gates, env.ride.yaw, walls, surfaces);
    assert.equal(landing.door, entries[door]);
    handlers(env).leaveSubway(true);
    assert.deepEqual(env.drop, landing.point);
    assert.equal(env.exitYaw, landing.yaw);
    const [x, y] = env.drop, [a, b] = entries[door];
    assert.ok(Math.hypot(x - a, y - b) < 12 && !surfaces.road(x, y) && !walls.inside(x, y), door);
  }
});

test("the walker and camera clear the Kendall portals and Russell Field wall", async t => {
  t.mock.method(globalThis, "fetch", async url => new Response(read(url.split("?")[0])));
  const { B, streets } = await readCity(), walls = createWalls(B), surfaces = createSurfaces(streets);
  for (const id of ["70061", "70071", "70072"]) {
    const entries = data.stations[data.platforms[id].station].entrances;
    const gates = stationExits(data, id);
    const { door, point: [x,y], yaw } = subwayLanding(entries, gates, .4, walls, surfaces);
    assert.ok(Math.hypot(x - door[0], y - door[1]) > 4, id);
    assert.ok(!walls.inside(x, y) && !surfaces.road(x, y), id);
    const s = Math.sin(yaw), c = Math.cos(yaw);
    for (const side of [-SHOULDER, 0, SHOULDER])
      assert.equal(walls.reach(x, y, -s * RANGE + c * side, -c * RANGE - s * side), 1, id);
    assert.equal(walls.reach(x, y, 24 * s, 24 * c), 1, id);
    const [u, v] = walls.move(x, y, 12 * s, 12 * c);
    assert.ok(Math.hypot(u - x, v - y) > 11.99, id);
    // Never apply the old approach to a relocated or obstructed entrance.
    const moved = [door[0] + 40, door[1]];
    const name = Object.keys(entries).find(k => entries[k] === door);
    const free = { inside: () => false, reach: () => 1 };
    assert.equal(subwayLanding({ [name]: moved }, [moved], 0, free, { road: () => false }).point, moved);
    assert.equal(subwayLanding(entries, [door], 0, free, { road: (u,v) => u === x && v === y }).point, door);
    const blocked = { inside: () => false, reach: () => 0 };
    assert.equal(subwayLanding(entries, [door], 0, blocked, surfaces).point, door);
    assert.equal(subwayLanding(entries, [door], 0, free, { road: () => true }), undefined);
  }
});
