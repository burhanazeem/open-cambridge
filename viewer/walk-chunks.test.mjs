// Walk opens from walk/app.js and the core script. Everything else waits in a pack.
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { bundleWalk, LATER, tables } from "./walk-build.mjs";
import * as packs from "./walk-packs.mjs";
import { tripSeat } from "./ride-camera.js";
import { slot, supply } from "./walk-data.mjs";

const url = (path) => new URL("../" + path, import.meta.url), read = (path) => readFileSync(url(path));
const digest = (bytes) => createHash("sha256").update(bytes).digest("hex");
const names = readdirSync(new URL("./packs/", import.meta.url)).map((f) => f.replace(".mjs", ""));
const fresh = bundleWalk();

test("the first view stays small, and heavy code waits in a pack", async () => {
  const { files, first, always, inputs } = await fresh;
  const start = first.map((f) => files.get(f));
  const raw = start.reduce((n, s) => n + Buffer.byteLength(s), 0), packed = start.reduce((n, s) => n + gzipSync(s).length, 0);
  // The single bundle was 11.8 MB, or 4.5 MB compressed.
  assert.ok(raw < 2.6e6, `The opening scripts are ${raw} bytes`);
  assert.ok(packed < 0.95e6, `The opening scripts are ${packed} bytes compressed`);
  for (const file of ["houses.js", "districts.mjs", "homes/index.mjs", "avenue.mjs", "pilot.js", "harvard-square.js",
    "campus/stata.mjs", "far-city.mjs", "boston.mjs", "memorial-layer.mjs", "memorial-water.mjs", "place-view.js", "vehicles.js",
    "walk-trains.js", "walk-buses.js", "walk-gj.js", "walk-traffic.js", "kaiju.mjs", "river-utilities.js", "avenue-sources.mjs"]) {
    assert.ok(inputs["viewer/" + file], file + " is part of Walk");
    assert.ok(!always.has("viewer/" + file), file + " would load on every visit. Import it through viewer/walk-packs.mjs");
  }
  const large = [...always].filter((f) => f.endsWith(".json") && read(f).length > 150000);
  assert.deepEqual(large, [], "Large JSON belongs in a pack");
});

test("houses, shopfronts and districts reach Walk only through the drawings pack", async () => {
  const { always, inputs } = await fresh;
  // The boat landings are walked on, and the stops are named in links.
  const known = /^viewer\/district-(riverside|stops)/;
  const drawn = Object.keys(inputs).filter((f) => /^viewer\/(neighborhood-|district-|homes\/|civic\/|shopfronts\/|higher-ed\/)/.test(f));
  assert.ok(drawn.length > 100);
  assert.deepEqual(drawn.filter((f) => always.has(f)).filter((f) => !known.test(f)), []);
});

test("every published script and data file is present, with a current version and no leftovers", () => {
  const scripts = ["walk/app.js", ...readdirSync(url("walk/packs/")).map((f) => "walk/packs/" + f)], used = new Set(["walk/app.js"]);
  const page = read("walk.html").toString();
  for (const file of [...scripts, "walk.html"]) {
    const s = read(file).toString();
    assert.doesNotMatch(s, /@@[A-Z0-9_]+@@|\r/, file);
    for (const [, name, v] of s.matchAll(/((?:[\w.-]+\/)+[\w.-]+)\?v=([0-9a-f]{10,12})\b/g)) {
      const path = name.startsWith("./") ? (file === "walk/app.js" ? "walk/" : "walk/packs/") + name.slice(2) : name;
      assert.ok(existsSync(url(path)), file + " asks for " + path);
      assert.equal(digest(read(path)).slice(0, v.length), v, `${path} changed after Walk was built. Run node viewer/walk-build.mjs`);
      used.add(path);
    }
  }
  assert.deepEqual(scripts.filter((f) => !used.has(f)), [], "Unused scripts");
  assert.match(page, /<script type="module" src="walk\/app\.js\?v=[0-9a-f]{10}"/);
  // addresses.py and envelopes.py rewrite these in place and expect one of each.
  assert.equal(page.match(/walk\/app\.js\?v=/g).length, 1);
  for (const name of ["addresses", "permits", "envelopes"]) assert.equal(read("walk/app.js").toString().split(name + ".json.gz?v=").length, 2, name);
});

test("a build gives the same bytes each time", async () => {
  const again = await bundleWalk();
  for (const [file, s] of (await fresh).files) assert.ok(again.files.get(file) === s, file);
});

test("Geometry opens without the illustration", async () => {
  const { manifest, files } = await fresh;
  const { geometry, illustrated } = JSON.parse(/const files = (\{.*?\}), plain/.exec(files.get("walk.html"))[1]);
  for (const f of [...manifest.models.scripts, ...manifest.models.data.map(([f, v]) => f + "?v=" + v)]) assert.ok(geometry.includes(f), f);
  assert.ok(illustrated.some((f) => f.startsWith("walk/packs/drawings.js?v=")));
  assert.ok(!geometry.some((f) => f.startsWith("walk/packs/drawings.js")));
  assert.equal(new Set([...geometry, ...illustrated]).size, geometry.length + illustrated.length);
  for (const name of ["riverside", "place", "extras", "underground", "sources"])
    assert.ok(![...geometry, ...illustrated].some((f) => f.startsWith("walk/packs/" + name + ".js")), name + " waits until it is needed");
  for (const [file, pack] of Object.entries(LATER)) {
    assert.ok(manifest[pack].data.some(([f]) => f === file));
    for (const name of names) if (name !== pack) assert.ok(!manifest[name].data.some(([f]) => f === file), name);
  }
});

// Read these before any pack loads.
const before = { ...packs };
test("Geometry's stand-ins answer as the real functions do with nothing to draw", async () => {
  await packs.models.load();
  await packs.drawings.load();
  const rows = [{}], calls = (p) => [
    p.gateOpenings(null, p.gates), p.gateOpenings(new Map(), p.gates), p.courtPlantings(null, {}, 0, 0),
    p.districtSeats(null, null, new Map(), () => {}), p.districtLayer({ sites: null }), p.addLandmarks({}, rows, true) === rows,
    p.buildPilot([]).length, p.mountPilot({}, []).size, p.landmarkFor([1, 2, 3, 4, 5]),
  ];
  assert.deepEqual(calls(before), calls(packs));
});

test("each pack fills every name that Walk takes from it", async () => {
  const exported = new Set(["lazy", "request", ...names]);
  for (const name of names) {
    // Every pack is a list of re-exports. One of them reads JSON in a way only the bundler accepts.
    const listed = [...read("viewer/packs/" + name + ".mjs").toString().matchAll(/^export \{([^}]+)\}/gm)].flatMap((m) => m[1].split(",").map((s) => s.trim()));
    for (const key of listed) exported.add(key), assert.ok(key in packs, name + " · " + key);
    if (name === "place") continue;
    await packs[name].load();
    assert.equal(packs[name].ready, true);
    const module = await import("./packs/" + name + ".mjs");
    assert.deepEqual(Object.keys(module).sort(), listed.sort());
    for (const [key, value] of Object.entries(module)) assert.equal(packs[key], value, name + " · " + key);
  }
  assert.deepEqual(Object.keys(packs).filter((k) => !exported.has(k)), [], "Names that no pack fills");
});

test("a building on a shared lot keeps its door number in Geometry", async () => {
  const { districtStudy } = await import("./districts.mjs");
  const { gunzipSync } = await import("node:zlib");
  const { B } = JSON.parse(gunzipSync(read("walk/sites.dat"))), doors = new Map(tables().OC_DOORS.map(([row, id, address]) => [row, [id, address]]));
  assert.ok(doors.size > 50);
  for (const b of B) {
    const address = districtStudy(b)?.address, door = doors.get(b[4]);
    assert.equal(door?.[0] === b[0] ? door[1] : undefined, address, "row " + b[4]);
  }
});

test("pack data loads once, fills an early reader, and can be tried again", async (t) => {
  let calls = 0, broken = true;
  t.mock.method(globalThis, "fetch", async (path) => {
    calls++;
    if (path.startsWith("bad") && broken) return new Response("", { status: 503 });
    return Response.json({ path });
  });
  assert.throws(() => slot("a.json"), /before it loaded/);
  await Promise.all([supply("a.json", "a.json?v=1"), supply("a.json", "a.json?v=1")]);
  await supply("a.json", "a.json?v=1");
  assert.equal(calls, 1);
  assert.equal(slot("a.json"), slot("a.json"));
  const early = slot("late.json", true);
  assert.deepEqual(early, {});
  await supply("late.json", "late.json?v=1");
  assert.deepEqual(early, { path: "late.json?v=1" });
  assert.equal(slot("late.json", true), early);
  await assert.rejects(supply("bad.json", "bad.json"), /Missing bad.json/);
  broken = false;
  await supply("bad.json", "bad.json");
  assert.deepEqual(slot("bad.json"), { path: "bad.json" });
});

test("a pack from a newer release does not run on this page", async () => {
  let bound = 0;
  const load = (supplier) => packs.lazy(async () => ({ supply: supplier }), () => bound++).load();
  await assert.rejects(load(() => {}), /Reload the page/);
  assert.equal(bound, 0);
  await load(supply);
  assert.equal(bound, 1);
  for (const name of ["models", "drawings", "riverside", "place", "extras", "underground", "sources"])
    assert.match(read("walk/packs/" + name + ".js").toString(), /\bas supply\b/, name);
});

test("a pack binds before it is ready, loads once, and recovers from a failed request", async (t) => {
  let now = 0, tries = 0, bound = null;
  t.mock.method(performance, "now", () => now);
  t.mock.method(console, "warn", () => {});
  const pack = packs.lazy(async () => {
    if (++tries === 1) throw Error("offline");
    return { answer: 42 };
  }, (m) => { assert.equal(pack.ready, false); bound = m.answer; });
  assert.equal(pack.want(), false);
  await new Promise(setImmediate);
  assert.equal(tries, 1);
  // The frame loop asks sixty times a second. Wait before trying the network again.
  now = 9000;
  assert.equal(pack.want(), false);
  assert.equal(tries, 1);
  now = 10001;
  pack.want();
  pack.want();
  await Promise.all([pack.load(), pack.load()]);
  assert.deepEqual([tries, bound, pack.ready, pack.want()], [2, 42, true, true]);
});

test("Underground opens before its survey arrives, then shows the pipes", async (t) => {
  const element = () => new Proxy({ dataset: {}, style: { setProperty() {} }, hidden: false }, {
    get: (o, k) => k in o ? o[k] : k === "appendChild" || k === "setAttribute" ? () => {} : undefined });
  const byId = new Map(), before = [globalThis.document, globalThis.innerWidth, globalThis.innerHeight];
  t.after(() => { [globalThis.document, globalThis.innerWidth, globalThis.innerHeight] = before; });
  Object.assign(globalThis, { innerWidth: 1280, innerHeight: 720, document: { body: element(), createElement: element, querySelectorAll: () => [],
    getElementById: (id) => byId.get(id) ?? byId.set(id, element()).get(id) } });
  // Use the loader that Walk passes, so a mistake in either file shows up here.
  const loader = /load:(\(\)=>packs\.underground\.load\(\)[^\n]+),\n/.exec(read("viewer/walk.js").toString())[1];
  const { utilityViewer } = await import("./river-cutaway.js"), { makeUnderground } = await import("./river-utilities.js");
  let arrive, failures = 0;
  const wait = new Promise((ok) => { arrive = ok; });
  const load = new Function("packs", "return " + loader)({ underground: { load: () => wait }, makeUnderground });
  const added = [], viewer = utilityViewer({ scene: { add: (o) => added.push(o) }, redraw() {}, switchMode() {}, stopWalk() {}, load, failed: () => failures++ });
  viewer.setView("underground");
  assert.equal(byId.get("utilityPanel").hidden, false);
  assert.equal(added.length, 0);
  byId.get("showNetworks").onclick(); // pressing a filter early does nothing
  arrive();
  await new Promise(setImmediate);
  assert.equal(failures, 0);
  assert.equal(added.length, 1);
  assert.equal(added[0].visible, true);
  viewer.setView("");
  assert.equal(added[0].visible, false);
});

// The races below run Walk's own functions. walk.js needs a page and a GPU, so lift
// each function out of its source and give it only the names it uses.
function lift(names, env) {
  const source = read("viewer/walk.js").toString();
  const found = names.map((name) => {
    const from = new RegExp("^( *)(?:async )?function " + name + "\\(", "m").exec(source);
    return source.slice(from.index, source.indexOf("\n" + from[1] + "}\n", from.index) + from[1].length + 2);
  });
  return new Function("env", "with (env) {" + found.join("\n") + "\nreturn {" + names.join() + "}; }")(env);
}
const settle = () => new Promise(setImmediate);
function slow() {
  const pack = { ready: false, load: () => pack.promise };
  pack.promise = new Promise((ok, no) => {
    pack.arrive = () => { pack.ready = true; ok(); return settle(); };
    pack.fail = () => { no(Error("offline")); return settle(); };
  });
  return pack;
}
function page() {
  const all = new Map();
  return (id) => all.get(id) ?? all.set(id, { hidden: true, checked: false, dataset: {}, click() { this.onclick(); } }).get(id);
}
const calls = (env, ...names) => {
  env.log = [];
  for (const name of names) env[name] = (...args) => { env.log.push([name, ...args]); };
  return env;
};

test("a request answers only for the latest wish, and passes on a failure it still cares about", async () => {
  const wish = packs.request(), first = slow(), second = slow(), third = slow();
  const answers = [wish.after(first.promise), wish.after(second.promise)];
  await second.arrive();
  await first.arrive();
  assert.deepEqual(await Promise.all(answers), [false, true]);
  assert.equal(wish.waiting, false);
  const dropped = wish.after(third.promise);
  assert.equal(wish.waiting, true);
  wish.cancel();
  await third.fail();
  assert.equal(await dropped, false);
  await assert.rejects(wish.after(Promise.reject(Error("offline"))), /offline/);
  assert.equal(wish.waiting, false);
});

test("Escape while the kaiju loads keeps the visitor human", async () => {
  const start = () => {
    const extras = slow(), env = calls({ packs: { extras }, summons: packs.request(), kaiju: null, roofs: {}, placeBusy: false, stepsAhead: 0, motion: null, dirty: false,
      city: {}, state: { yaw: 0 }, document: { body: { dataset: {} } }, onFoot: () => true, standingHeight: () => 0, at: () => ({ x: 0, y: 0 }), createMotion: () => ({}), stepMotion: () => ({}),
      createKaiju: () => ({ leaving: false, leave() { this.leaving = true; } }) }, "openWardrobe", "closeDetails", "inkBlast", "notice");
    return { extras, env, ...lift(["setKaiju"], env) };
  };
  const stay = start();
  stay.setKaiju(true);
  await stay.extras.arrive();
  assert.ok(stay.env.kaiju, "it still appears when nobody cancels");

  const escape = start();
  escape.setKaiju(true);
  assert.equal(escape.env.summons.waiting, true);
  escape.setKaiju(false);
  await escape.extras.arrive();
  assert.equal(escape.env.kaiju, null);
  escape.setKaiju(true); // and typing it again works
  assert.ok(escape.env.kaiju);

  // Escape can return early to close a panel, so it cancels before anything else.
  const keys = read("viewer/walk.js").toString();
  assert.match(keys, /if \(e\.key === "Escape"\) \{\n(?: *\/\/[^\n]*\n)* *summons\.cancel\(\);\n *departure\.cancel\(\);\n *seat\.cancel\(\);\n/);
  assert.match(keys, /setKaiju\(!summons\.waiting && /, "typing the word again also cancels");
});

test("Drive from Geometry offers cars however the packs arrive", async () => {
  const start = () => {
    const $ = page(), drawings = slow(), extras = slow();
    const env = calls({ $, packs: { extras }, seat: packs.request(), switching: null, styling: 0, fitted: false, state: { plain: true }, cars: null, carsLoading: null, ride: null, localView: null,
      trips: null, chosen: null, trees: {}, network: {}, utilities: {}, timeMachine: { pause() {} }, carsMoved: false, carScenario: () => false, at: () => ({ x: 0, y: 0 }),
      readyDrawings: async () => { await drawings.load(); env.fitted = true; }, loadBlock: async () => {}, carsShown: () => !!env.cars && !env.state.plain,
      showCars: async () => { await extras.load(); env.cars = { covers: () => true, choose() {} }; } },
      "closeDetails", "clearTurn", "setWalk", "tickCars", "offerCars", "notice", "getOut", "updateLink", "showMode", "showPermits");
    Object.assign(env, lift(["style", "toStreet", "drive"], env));
    $("art").onclick = () => env.style(false);
    $("raw").onclick = () => env.style(true);
    $("detail").hidden = true;
    return { env, drawings, extras, offers: () => env.log.filter(([name, on]) => name === "offerCars" && on === true).length };
  };
  for (const order of [["extras", "drawings"], ["drawings", "extras"]]) {
    const { env, offers, ...waiting } = start(), driving = env.drive();
    await waiting[order[0]].arrive();
    assert.equal(offers(), 0);
    await waiting[order[1]].arrive();
    await driving;
    assert.equal(env.state.plain, false);
    assert.equal(offers(), 1, order.join(" then "));
  }
  // Geometry again, Escape, or a lost pack: no offers, and Traffic stays off.
  for (const change of [(w) => w.env.$("raw").click(), (w) => w.env.seat.cancel(), (w) => w.drawings.fail()]) {
    const warn = console.warn;
    console.warn = () => {};
    const world = start(), driving = world.env.drive();
    change(world);
    await world.extras.arrive();
    await world.drawings.arrive();
    await driving;
    console.warn = warn;
    assert.equal(world.offers(), 0);
    assert.equal(world.env.$("cars").checked, false);
  }
});

test("closing the commute form while it loads cancels the trip", async () => {
  const start = () => {
    const route = {}, extras = slow(), env = calls({ packs: { extras }, departure: packs.request(), tripPaths: new Map([[route, {}]]), state: { plain: false }, fitted: true, ride: null, localView: null,
      cars: null, coach: null, ownCar: null, motion: null, tripSky: 0, tripSeat, walker: { view: "first" }, held: new Set(), city: { add() {} }, $: page(), timeMachine: { pause() {} }, document: { body: { dataset: {} } },
      createCommute: () => ({}), createBikeState: () => ({}), createMotion: () => ({}), tripInstant: () => 0 },
      "getOut", "offerCars", "toStreet", "setBike", "hideTreeCard", "showTrainCard", "openWardrobe", "syncLighting", "updateBikeUI", "setTripCars", "advanceTrip");
    return { env, extras, begin: (mode = "walk") => env.startTrip({ route, mode, day: "weekday", minute: 480 }), ...Object.assign(env, lift(["startTrip"], env)) };
  };
  const goes = start(), going = goes.begin();
  await goes.extras.arrive();
  assert.notEqual(await going, false);
  assert.ok(goes.env.ride.trip);
  assert.equal(goes.env.ride.seat, true);

  const cyclist = start(), cycling = cyclist.begin("bike");
  await cyclist.extras.arrive();
  assert.notEqual(await cycling, false);
  assert.equal(cyclist.env.ride.seat, false);

  const closed = start(), waiting = closed.begin();
  // The form's own way out, which its Close button and Escape use while it says Starting.
  const end = /createCommutePanel\([^]*?\n      end: (\(\) => \{[^]*?\n      \}),/.exec(read("viewer/walk.js").toString())[1];
  new Function("env", "with (env) return " + end)(closed.env)();
  await closed.extras.arrive();
  assert.equal(await waiting, false);
  assert.equal(closed.env.ride, null);
  assert.deepEqual(closed.env.log, [], "nothing on the page changed");
});

test("traffic finishing its startup, changing time or failing leaves the airborne pilot in control", async () => {
  const extras = slow(), day = "weekday", minute = 495;
  const traffic = calls({}, "setTime", "choose");
  const env = calls({
    $: page(), ride: null, packs: { extras }, city: {}, terrain: {}, streets: {}, pocket: { matches: false },
    parkedCars: () => [], walkTraffic: () => traffic, riders: { sameTime: (d, m) => d === day && m === minute },
    cars: null, carsLoading: null, carsRequest: 0, carsURL: null, carsAsked: false, carsMoved: false, carsUI: 0,
    cambridgeClock: () => ({ day, minute }), dirty: false,
  }, "saveCars", "offerCars", "getOut");
  const { loadTraffic, showCars, setCarTime } = lift(["loadTraffic", "showCars", "setCarTime"], env);
  const parking = loadTraffic();
  const pending = showCars(true, {}, { quiet: true });
  assert.equal(env.carsLoading, parking, "the traffic switch reuses the pending curbside load");
  const pilot = env.ride = { drone: true, craft: { z: 200 } };
  await extras.arrive();
  await pending;
  assert.equal(env.ride, pilot);
  assert.deepEqual(traffic.log[0], ["setTime", day, minute, 1]);
  setCarTime(day, minute + 5);
  await showCars(false, null, { failed: true });
  const exits = () => env.log.filter(([action]) => action === "getOut").length;
  assert.equal(exits(), 0, "a drone has no car or traffic clock to leave");

  env.ride = { rider: true };
  setCarTime(day, minute);
  assert.equal(exits(), 0, "a matching rider keeps riding");
  setCarTime(day, minute + 5);
  assert.equal(exits(), 1, "a rider at a different time still leaves");
  env.ride = { car: true };
  setCarTime(day, minute);
  assert.equal(exits(), 2, "a selected car still exits when its clock resets");
});
