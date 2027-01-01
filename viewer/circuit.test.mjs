import test from "node:test";
import assert from "node:assert/strict";
import data from "../walk/circuit-route.json" with { type: "json" };
import { clock, buildCourse, wrap } from "./circuit-course.mjs";
import { advance, newRace } from "./circuit-race.mjs";

const c = buildCourse(data);
test("The circuit follows connected roads and closes smoothly at Putnam", () => {
  assert.equal(new Set(data.legs.flatMap((l) => l.paths.map(Math.abs))).size, 107);
  assert.deepEqual(data.points[0], data.points.at(-1));
  assert.deepEqual(
    data.legs.map((l) => l.name),
    [
      "Massachusetts Ave",
      "Memorial Dr",
      "Gerrys Landing Rd",
      "Fresh Pond Pkwy",
      "Concord Ave",
      "Garden St",
      "Massachusetts Ave",
      "Brattle St",
      "Mt Auburn St",
      "Massachusetts Ave",
    ],
  );
  assert.equal((c.length / 5280).toFixed(2), "7.87");
  assert.equal(data.clearance.length, Math.ceil(c.length / data.clearanceStep));
  assert.equal(c.leg(c.length - 1), 9);
  assert.equal(c.leg(c.length + 1), 0);
  assert.equal(c.leg(-50), 9);
  assert.equal(wrap(-1, 10), 9);
  const before = c.sample(-0.1),
    after = c.sample(0.1);
  assert.ok(Math.hypot(before.x - after.x, before.y - after.y) < 0.21);
  assert.ok(before.u * after.u + before.v * after.v > 0.999);
  for (let d = 0; d < c.length; d += 2) {
    const s = c.sample(d);
    assert.ok(s.left > 0 && s.right > 0 && s.left <= 12 && s.right <= 12);
    assert.ok(Math.abs(s.u * s.u + s.v * s.v - 1) < 1e-6);
    assert.ok(s.target > 0 && s.target <= s.limit);
  }
});
test("Approach cues anticipate MIT and Harvard instead of suggesting the bridge", () => {
  const m = c.nextTurn(6845);
  assert.ok(m.bend > 0 && m.distance < 260 && m.distance > 200);
  assert.equal(c.leg(7200), 1);
  assert.ok(c.sample(7000).target < 125);
  assert.ok(c.nextTurn(38730).bend < 0);
});
test("The parked car stays put. Steering, boost, drafting and braking have independent effects", () => {
  const r = newRace(c),
    p = r.player;
  advance(r, {}, 1);
  assert.equal(p.d, 0);
  assert.equal(p.speed, 0);
  advance(r, { gas: true, right: true }, 1);
  assert.ok(p.offset > -4 && p.speed > 10);
  const speed = p.speed,
    charge = r.charge;
  advance(r, { boost: true }, 0.5);
  assert.ok(p.speed > speed && r.charge < charge && r.boost);
  const boosted = r.charge;
  advance(r, { brake: true, boost: true }, 1);
  assert.ok(!r.boost && r.charge > boosted && p.braking);
  p.speed = 82;
  p.d = 400;
  p.offset = 0;
  r.racers[1].d = 459;
  r.racers[1].offset = 0;
  advance(r, { gas: true }, 0.01);
  assert.ok(r.drafting);
});
test("Bumper contact at the lap seam cannot skip a timing line", () => {
  const r = newRace(c, 3),
    p = r.player;
  p.d = c.length - 0.05;
  p.speed = 25;
  Object.assign(r.racers[1], { d: p.d - 12, offset: p.offset, speed: 60 });
  advance(r, {}, 0.01);
  assert.equal(r.times.length, 1);
  assert.ok(r.times[0] > 0);
  assert.ok(p.d < c.length + 1);
  advance(r, {}, 0.2);
  assert.equal(r.times.length, 1);
});
test("A full drive can be won. Official times freeze at the interpolated crossing", () => {
  const r = newRace(c),
    p = r.player;
  for (let i = 0; i < 60 * 420 && p.finish == null; i++) {
    const q = c.sample(p.d);
    advance(
      r,
      {
        gas: true,
        brake: p.speed > q.target + 6,
        boost: r.charge > 0.1 && q.target > 180,
        right: p.offset < 1 && q.bend > 0.001,
        left: p.offset > -1 && q.bend < -0.001,
      },
      1 / 60,
    );
  }
  assert.equal(r.rank, 1);
  assert.ok(p.finish > 220 && p.finish < 300);
  assert.equal(r.times.length, 1);
  assert.ok(Math.abs(p.finish - r.times[0]) < 1e-6);
  const finish = { ...p };
  advance(r, { gas: true }, 1);
  assert.deepEqual(p, finish);
  assert.equal(clock(61.239), "1:01.23");
});
test("A three-lap race requires three complete loops even with irregular frame times", () => {
  const r = newRace(c, 3),
    p = r.player;
  let hits = 0;
  for (let i = 0; r.time < 1100 && p.finish == null; i++) {
    const hit = p.hit;
    advance(r, { gas: true }, i % 2 ? 0.043 : 0.011);
    if (p.hit > hit) hits++;
    assert.equal(r.times.length, Math.floor(p.d / c.length));
    assert.ok(p.speed >= 0 && p.speed <= 228);
    assert.ok(r.rank >= 1 && r.rank <= 4);
  }
  assert.ok(hits > 0);
  assert.equal(r.times.length, 3);
  assert.ok(r.times.every((k) => k > 220 && k < 365));
  assert.ok(Math.abs(r.times.reduce((a, b) => a + b) - p.finish) < 1e-6);
});
test("Only the pinned Brattle Square elevator loses its opaque fallback", async () => {
  const { plazaHeight, plaza } = await import("./circuit-plaza.mjs");
  const T = await import("three");
  const lift = ["999-863", 16.1, "OUTBLDG", [], 915];
  assert.ok(plazaHeight(lift) > 0 && plazaHeight(lift) < 1);
  for (const edit of [{ 0: "other" }, { 4: 916 }, { 2: "BLDG" }, { 6: ["mesh"] }]) {
    assert.equal(plazaHeight(Object.assign(lift.slice(), edit)), null);
  }
  const g = new T.Group();
  plaza(g, 0, 0);
  assert.equal(g.children.length, 0);
  plaza(g, -2321, -1712, false);
  assert.ok(g.children.length >= 2);
  for (const m of g.children) if (m.isInstancedMesh) assert.ok(m.instanceMatrix.array.every(Number.isFinite));
});

test("Walk keeps the separate Memorial ride and circuit links, with one shared building cache", async () => {
  const { readFileSync } = await import("node:fs");
  const { createHash } = await import("node:crypto");
  const read = (name) => readFileSync(new URL("../" + name, import.meta.url));
  const version = (name) => createHash("sha256").update(read(name)).digest("hex").slice(0, 12);
  const walk = read("walk.html").toString();
  for (const [id, path] of [
    ["riverRace", "memorial.html"],
    ["quickRace", "circuit.html"],
    ["circuit", "circuit.html"],
  ]) {
    assert.ok(walk.includes('href="' + path + '" id="' + id + '"'));
  }
  const walkScripts = ["app.js", "packs/core.js"].map((f) => read("walk/" + f).toString()).join("\n");
  const bundle = read("walk/circuit.js").toString();
  for (const path of ["walk/compact/sites.json.gz", "walk/memorial-buildings.json"]) {
    const resource = path + "?v=" + version(path);
    assert.ok(bundle.includes(resource));
    assert.ok(walkScripts.includes(resource));
  }
  const page = read("circuit.html").toString();
  assert.ok(page.includes("walk/circuit.js?v=" + version("walk/circuit.js")));
  assert.ok(page.includes("walk.html?light=autumn#street=central"));
});
