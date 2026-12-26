import { test } from "node:test";
import { readFileSync } from "node:fs";
import index from "../walk/traffic/index.json" with { type: "json" };
import { geometry } from "./traffic-paths.mjs";
import assert from "node:assert/strict";
import data from "../walk/central-counts.json" with { type: "json" };
import { DAY, INTERVAL, actorsAt, clock, parseTime, peak, routeKey, scheduleDay, summarize } from "./central-playback.mjs";

const { bins } = data;
const day = scheduleDay(bins);

test("one crossing per recorded vehicle, preserving class, entry, exit and quarter hour", () => {
  const ids = new Set();
  const classes = { car: "Light", bus: "Bus", truck: "SingleUnitTruck", articulated: "ArticulatedTruck", bike: "Bicycle" };
  for (const [i, events] of day.entries()) {
    const remaining = new Map(bins[i].movements.map(([a,b,k,n]) => [a+b+k, n]));
    for (const a of events) {
      assert.ok(!ids.has(a.id));
      ids.add(a.id);
      const key = a.from + a.to + classes[a.kind];
      remaining.set(key, remaining.get(key) - 1);
      assert.equal(Math.floor(a.cross / INTERVAL), i);
      // The signed-distance origin is reached at the assigned time.
      const actor = actorsAt(day, a.cross).find(o => o.id === a.id);
      const mid = a.path.at(0);
      assert.ok(Math.hypot(actor.x - mid.x, actor.y - mid.y) < 1e-6);
    }
    assert.ok([...remaining.values()].every(n => n === 0));
  }
  assert.equal(ids.size, 21053);
});

test("a seek in either direction reproduces identical poses and filtering does not reschedule", () => {
  const t = 93 * INTERVAL + 17;
  const frame = actorsAt(day, t);
  const subset = actorsAt(day, t, "SN");
  assert.ok(subset.length && subset.length < frame.length);
  const ids = new Set(day[93].filter(a => a.from === "S" && a.to === "N").map(a => a.id));
  assert.deepEqual(subset, frame.filter(a => ids.has(a.id)));
  actorsAt(day, DAY - 1);
  assert.deepEqual(actorsAt(scheduleDay(bins), t), frame);
  assert.deepEqual(actorsAt(day, t), frame);
});

test("positions are continuous through quarter-hour changes, without wrapping the source date", () => {
  const boundary = 93 * INTERVAL;
  const frame = actorsAt(day, boundary - 0.001);
  const after = actorsAt(day, boundary + 0.001);
  assert.ok(frame.length > 0);
  for (const a of frame) {
    const b = after.find(o => o.id === a.id);
    assert.ok(Math.hypot(a.x - b.x, a.y - b.y) < 0.05);
  }
  assert.ok(actorsAt(day, 0).every(a => day[0].some(o => a.id === o.id)));
  assert.ok(actorsAt(day, DAY - 1).every(a => day.at(-1).some(o => a.id === o.id)));
});

test("daily peaks use the source clock, with trucks combined only for display", () => {
  const rows = bins.map(row => summarize(row.movements));
  assert.equal(peak(rows, "all"), 93);
  assert.deepEqual(rows[93], { car:405, truck:1, bus:12, bike:7, all:425 });
  assert.equal(peak(rows, "bike"), 56);
  assert.equal(rows[56].bike, 50);
  assert.equal(rows.reduce((n,r) => n + r.truck, 0), 806);
  assert.equal(clock(93 * INTERVAL), "23:15");
  assert.equal(clock(DAY), "24:00");
  assert.equal(parseTime("23:59:59"), DAY - 1);
  assert.equal(parseTime("00:00"), 0);
  for (const value of [null, "24:00", "23:60", "12:01:65", "8pm"]) assert.equal(parseTime(value, 17), 17);
});

test("missing, reordered or unrecognized records cannot become quiet streets", () => {
  assert.throws(() => scheduleDay(bins.slice(1)), /Incomplete/);
  assert.throws(() => scheduleDay(bins.toReversed()), /unordered/);
  assert.throws(() => scheduleDay(bins.with(0, {time: "00:00", movements: []})), /Missing/);
  assert.throws(() => summarize([["E", "W", "Unknown", 2]]), /Invalid/);
  assert.throws(() => summarize([["E", "W", "Light", -1]]), /Invalid/);
});

// Separating axes of the two oriented vehicle rectangles. Include the long
// right turns and the bike next to a stopped bus that exposed earlier overlaps.
function separated(a, b) {
  const x = b.x - a.x, y = b.y - a.y;
  if (Math.abs(x) + Math.abs(y) > 90) return true;
  for (const p of [a, b]) {
    const q = p === a ? b : a;
    const cos = Math.abs(p.dx * q.dx + p.dy * q.dy);
    const sin = Math.abs(p.dx * q.dy - p.dy * q.dx);
    if (2 * Math.abs(p.dx * x + p.dy * y) >= p.length + q.length * cos + q.width * sin ||
        2 * Math.abs(p.dy * x - p.dx * y) >= p.width + q.length * sin + q.width * cos)
      return true;
  }
  return false;
}

test("modeled vehicles clear the turn pockets and stopped queues", () => {
  const windows = process.env.CHECK_CENTRAL_DAY === "1"
    ? [[0, DAY]] : [[47075, 47085], [63375, 63385], [81195, 81230]];
  for (const [start, end] of windows) {
    for (let tick = start * 20; tick < end * 20; tick++) {
      const actors = actorsAt(day, tick / 20);
      for (let i = 0; i < actors.length; i++) {
        for (let j = 0; j < i; j++) {
          if (!separated(actors[i], actors[j]))
            assert.fail("Model overlap at " + tick / 20 + " s between " + actors[i].id + " and " + actors[j].id);
        }
      }
    }
  }
});

test("diagonal leg pairs are unambiguous and generic motor counts stay separate", () => {
  assert.equal(routeKey("E", "W"), "EW");
  assert.equal(routeKey("NW", "SE"), "NW-SE");
  assert.equal(routeKey("W", "NW"), "W-NW");
  assert.deepEqual(summarize([["W", "N", "MotorizedVehicle", 2], ["N", "W", "Light", 3]]),
    { car: 3, bus: 0, truck: 0, bike: 0, other: 2, all: 5 });
  assert.equal(peak([summarize([]), summarize([["W", "N", "MotorizedVehicle", 1]])], "other"), 1);
  assert.equal(index.length, 19);
  assert.equal(index.filter(s => s.slug === "central").length, 1);
  assert.deepEqual(actorsAt(scheduleDay(bins, { slug: "central" }), 1234), actorsAt(day, 1234));
  assert.deepEqual(actorsAt(scheduleDay(bins, geometry("central")), 1234), actorsAt(day, 1234));
});

const models = {
  Light: "car", MotorizedVehicle: "car", Bus: "bus", Bicycle: "bike",
  SingleUnitTruck: "truck", ArticulatedTruck: "articulated",
};

for (const site of index.filter(s => s.slug !== "central")) {
  test(site.slug + " preserves every crossing and separates conflicting turns", () => {
    const file = new URL("../walk/traffic/" + site.slug + ".json", import.meta.url);
    const { bins } = JSON.parse(readFileSync(file));
    const scene = { ...geometry(site.slug), slug: site.slug };
    const trips = scheduleDay(bins, scene), ids = new Set();
    assert.equal(trips.filter(row => row.length).length, site.bins);
    for (const [i, events] of trips.entries()) {
      const rows = bins[i].movements;
      if (!rows.length) {
        for (const t of [0, 0.01, 450, 899.99]) assert.deepEqual(actorsAt(trips, i * INTERVAL + t), []);
      }
      const remaining = new Map(rows.map(([from,to,k,n]) => [from + "/" + to + "/" + k, n]));
      let last = i * INTERVAL;
      for (const a of events) {
        assert.ok(a.cross >= last && a.cross < (i + 1) * INTERVAL);
        last = a.cross;
        ids.add(a.id);
        const key = a.from + "/" + a.to + "/" + a.sourceClass;
        remaining.set(key, remaining.get(key) - 1);
        assert.equal(a.kind, models[a.sourceClass]);
        const visible = actorsAt(trips, a.cross, routeKey(a.from, a.to));
        const actor = visible.find(o => o.id === a.id);
        const mid = scene.path(a.from, a.to, a.kind).at(0);
        assert.ok(actor && Math.hypot(actor.x - mid.x, actor.y - mid.y) < 1e-6);
      }
      assert.ok([...remaining.values()].every(n => n === 0), bins[i].time);
    }
    assert.equal(ids.size, site.motor + site.bicycle);

    // Sample every release wave in the busiest quarter hour plus both sides of
    // all bin boundaries. CHECK_TRAFFIC_DAY=1 also checks all 24 hours at 10 Hz.
    const busy = peak(bins.map(row => summarize(row.movements)), "all");
    function check(time) {
      const actors = actorsAt(trips, time);
      for (let i = 0; i < actors.length; i++)
        for (let j = 0; j < i; j++)
          if (!separated(actors[i], actors[j]))
            assert.fail("Vehicle overlap at " + time + " s between " + actors[i].id + " and " + actors[j].id);
    }
    for (let i = 1; i < trips.length; i++) {
      check(i * INTERVAL - 0.1);
      check(i * INTERVAL + 0.1);
    }
    const full = process.env.CHECK_TRAFFIC_DAY === "1";
    const start = full ? 0 : busy * INTERVAL, end = full ? DAY : start + INTERVAL;
    for (let tick = start * 10; tick < end * 10; tick += full ? 1 : 2) check(tick / 10);
  });
}
