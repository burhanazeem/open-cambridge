import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as m from "./model.mjs";
import { drivers, LENGTH, rides, route } from "./drive.mjs";

const city = m.read(JSON.parse(readFileSync(new URL("data.json", import.meta.url))));
const list = m.crashes(city, "weekday", 1), carsAt = m.traffic(city, "weekday", 1, list);
const central = [1500, -5200], frame = 1 / 15;
const places = { "Central Square": central, "Harvard Square": [-2500, -1800], "Porter Square": [-2400, 4450], Alewife: [-7900, 6900], "Kendall Square": [7000, -5000] };

function watch(minute, seconds, [x, y], see, range = 900) {
  const crowd = drivers(city, (c) => (c.shade < 0.1 ? "truck" : c.shade < 0.3 ? "pickup" : "suv"));
  for (let i = 0; i < seconds / frame; i++) see(crowd.update(carsAt, minute + (i * frame) / 60, x, y, range, i ? frame : 0), i);
}

test("every street has a lane on its own side and parking beyond it", () => {
  for (const s of city.streets) {
    assert.ok(Math.abs(s.lane) <= 47 && s.parked >= s.lane - 0.01, s.street);
    if (s.oneWay) assert.ok(Math.abs(s.lane) <= 47);
  }
  const both = city.streets.filter((s) => !s.oneWay), right = both.filter((s) => s.lane >= 4);
  assert.ok(right.length / both.length > 0.97);
});

for (const [name, place] of Object.entries(places)) test(`cars move smoothly, never jump, and never back up near ${name}`, () => {
  let before = new Map(), steps = 0;
  watch(1050, 60, place, (cars) => {
    // Compare with the last frame only. A car can leave this range and come back farther along.
    const now = new Map();
    for (const o of cars) {
      const was = before.get(o.id);
      if (was) {
        assert.ok(o.d >= was.d - 1e-6, "no backing up");
        const moved = Math.hypot(o.pose.x - was.x, o.pose.y - was.y);
        assert.ok(moved < 60 * frame, `moved ${moved} ft in one frame`);
        steps++;
      }
      now.set(o.id, { d: o.d, x: o.pose.x, y: o.pose.y });
    }
    before = now;
  });
  assert.ok(steps > 5000);
});

test("cars in one lane keep apart, and queue instead of overlapping", () => {
  let pairs = 0, close = 0;
  watch(1050, 60, central, (cars, i) => {
    if (i < 60 || i % 15) return;
    const lanes = new Map();
    for (const o of cars) if (!o.parked) { const k = o.path.legs[o.leg].k; lanes.set(k, [...(lanes.get(k) ?? []), o]); }
    for (const line of lanes.values()) {
      const left = (o) => o.path.legs[o.leg].end - o.d;
      line.sort((a, b) => left(a) - left(b));
      for (let j = 1; j < line.length; j++) {
        pairs++;
        // Cars pulling in or out are partly at the curb, so compare where they really are.
        const a = line[j], b = line[j - 1], dx = a.pose.x - b.pose.x, dy = a.pose.y - b.pose.y, h = b.pose.heading;
        const ahead = Math.abs(dx * Math.sin(h) + dy * Math.cos(h)), aside = Math.abs(dx * Math.cos(h) - dy * Math.sin(h));
        if (ahead < (LENGTH[a.kind] + LENGTH[b.kind]) / 2 && aside < 5) close++;
      }
    }
  });
  assert.ok(pairs > 200);
  assert.ok(close / pairs < 0.03, `${close} of ${pairs} pairs overlap`);
});

for (const [name, place] of Object.entries(places)) test(`traffic keeps flowing for five minutes at rush hour near ${name}`, () => {
  const stuck = new Map();
  let worst = 0, all = 0, late = 0;
  watch(1050, 300, place, (cars, i) => {
    for (const o of cars) {
      if (o.parked || o.speed || o.want - o.d < 50) { stuck.delete(o.id); continue; }
      stuck.set(o.id, (stuck.get(o.id) ?? 0) + frame);
      worst = Math.max(worst, stuck.get(o.id));
    }
    // The model does not know about queues. A minute behind it, about 2,200 feet, is one long light.
    if (i > 1500 && !(i % 150)) for (const o of cars) if (!o.parked) { all++; if (o.want - o.d > 2200) late++; }
  });
  // Two or three light changes at a busy corner. A lockup would last the whole five minutes.
  assert.ok(worst < 180, `a car sat still for ${Math.round(worst)} seconds`);
  assert.ok(late / all < 0.05, `${late} of ${all} far behind`);
});

test("parked cars share a curb without overlapping", () => {
  watch(780, 0.1, central, (cars) => {
    const still = cars.filter((o) => o.parked && !o.away);
    assert.ok(still.length > 10);
    for (let i = 0; i < still.length; i++) for (let j = 0; j < i; j++)
      assert.ok(Math.hypot(still[i].pose.x - still[j].pose.x, still[i].pose.y - still[j].pose.y) > 10, "two cars in one space");
  });
});

test("a car is only dropped at the edge of the map or out of range", () => {
  const seen = new Map();
  watch(1050, 60, central, (cars, i) => {
    const now = new Set(cars.map((o) => o.id));
    for (const [id, o] of seen) if (!now.has(id)) {
      const away = Math.hypot(o.pose.x - central[0], o.pose.y - central[1]), last = city.streets[o.car.legs.at(-1).k];
      const edge = !o.car.trip.endsParked && Math.hypot(o.pose.x - last.points.at(-1)[0], o.pose.y - last.points.at(-1)[1]) < 60;
      assert.ok(away > 850 || edge, `${id} vanished ${Math.round(away)} ft away`);
      seen.delete(id);
    }
    for (const o of cars) seen.set(o.id, o);
  });
});

test("every car that means to park gets there and stays", () => {
  const arrived = new Map(), late = [];
  let curb = 0, off = 0;
  watch(1050, 240, central, (cars) => {
    const minute = 1050 + (watch.at = (watch.at ?? -1) + 1) * frame / 60;
    for (const o of cars) {
      if (!o.car.trip.endsParked) continue;
      if (o.d >= o.path.length - 1) { if (!arrived.has(o.id)) { arrived.set(o.id, o); o.spots[1].n === null ? off++ : curb++; } }
      else { assert.ok(!arrived.has(o.id), "a parked car drove off again"); if (minute > o.car.end + 1.5) late.push(o.id); }
    }
  }, 700);
  assert.ok(arrived.size > 40, `${arrived.size} parked`);
  assert.equal(new Set(late).size, 0, "cars more than 90 seconds late to park");
  assert.ok(curb > off, `${curb} at the curb, ${off} off the street`);
});

test("parkways have two lanes each way, and cars use both", () => {
  const wide = city.streets.filter((s) => s.inner !== null);
  assert.ok(wide.length > 100 && wide.some((s) => s.street === "Alewife Brook Pkwy") && wide.some((s) => s.street === "Memorial Dr"));
  for (const s of wide) assert.ok(s.lane - s.inner >= 9 && s.parked >= s.lane, s.street);
  const lines = new Set();
  watch(1050, 1, places.Alewife, (cars) => { for (const o of cars) for (const l of o.path.legs) if (city.streets[l.k].inner !== null) lines.add(l.line % 1); });
  assert.deepEqual([...lines].sort(), [0, 0.5]);
});

test("parked cars use the spaces in the parking study", () => {
  const all = city.streets.reduce((n, s) => n + s.spaces.length, 0);
  assert.ok(all > 15000 && all < 25000, `${all} spaces`);
  for (const s of city.streets) for (const [d, off] of s.spaces) assert.ok(d > 0 && d < s.length && Math.abs(off) < 50 && (off > 0 || s.oneWay));
});

test("the west curb of Lexington Avenue has spaces on both segments", () => {
  const west = (from, to) => city.streets.find((s) => s.street === "Lexington Ave" && s.from === from && s.to === to);
  // The study puts 52 spaces on one face. One is too close to a corner.
  const blocks = [west(672, 786), west(786, 896)];
  assert.deepEqual(blocks.map((s) => s.spaces.length), [32, 19]);
  for (const s of blocks) for (const [d, off] of s.spaces) {
    assert.ok(d > 12 && d < s.length - 12 && off > 0);
  }
});

test("parked cars line up with the street", () => {
  const tilts = [];
  watch(1050, frame, places["Porter Square"], (cars) => {
    for (const o of cars.filter((o) => o.parked && !o.away)) {
      const spot = o.spots[o.d < 1 ? 0 : 1], s = city.streets[spot.k], i = Math.max(1, s.along.findIndex((d) => d >= spot.d));
      const [ax, ay] = s.points[i - 1], [bx, by] = s.points[i];
      tilts.push(Math.abs(Math.sin(o.pose.heading - Math.atan2(bx - ax, by - ay))) * 57.3);
    }
  });
  assert.ok(tilts.length > 40, `${tilts.length} parked`);
  assert.ok(tilts.filter((t) => t > 4).length < tilts.length / 20, `${Math.max(...tilts)} degrees`);
});

test("the cars offered for a ride are moving, near and have some way to go", () => {
  watch(1050, 5, central, (cars, i) => {
    if (i !== 60) return;
    const minute = 1050 + (60 * frame) / 60, list = rides(cars, minute, ...central);
    assert.ok(list.length > 3 && list.length <= 6);
    list.forEach((r, n) => {
      assert.ok(!r.o.parked && r.minutes >= 1.5);
      if (n) assert.ok(r.feet >= list[n - 1].feet);
    });
  });
});

test("cars set off again however fast the screen refreshes", () => {
  const moving = [30, 144, 240].map((rate) => {
    const crowd = drivers(city), carsAt = m.traffic(city, "weekday", 1, m.crashes(city, "weekday", 1));
    let driving = [];
    for (let i = 0; i < rate * 8; i++) driving = crowd.update(carsAt, 780 + i / rate / 60, 4000, -5946, 500, i ? 1 / rate : 0).filter((o) => !o.parked);
    return driving.filter((o) => o.speed > 1).length / driving.length;
  });
  // This block is a rush hour queue, so compare the screens instead of expecting free flow.
  for (const share of moving) assert.ok(share > 0.25 && Math.abs(share - moving[0]) < 0.15, `only ${Math.round(share * 100)}% moving`);
});

test("cars stop behind something in the road, and a released car does not come back", () => {
  const crowd = drivers(city), carsAt = m.traffic(city, "weekday", 1, m.crashes(city, "weekday", 1));
  const run = (from, to) => { let list; for (let i = from; i < to; i++) list = crowd.update(carsAt, 780 + i / 1800, ...central, 700, i ? 1 / 30 : 0); return list; };
  const taken = run(0, 90).find((o) => !o.parked && o.speed > 10 && o.path.length - o.d > 600);
  crowd.release(taken.id);
  const block = { ...taken.pose, size: 15 };
  crowd.inTheWay.push(block);
  for (let i = 90; i < 1800; i++) {
    for (const o of run(i, i + 1)) {
      assert.notEqual(o.id, taken.id);
      const dx = block.x - o.pose.x, dy = block.y - o.pose.y, h = o.pose.heading, front = dx * Math.sin(h) + dy * Math.cos(h);
      if (o.speed > 12 && i > 240 && Math.abs(dx * Math.cos(h) - dy * Math.sin(h)) < 5) assert.ok(front < 0 || front > 14, "drove into it");
    }
  }
});

test("repeated through trips keep exact turns, distances and parking slots", () => {
  const routeCity = m.read({
    streets: [
      ["A", "0", 520, "", 0, 1, true, [0, 0, 1600, 0], [], 6, 14, []],
      ["B", "0", 520, "", 1, 2, true, [1600, 0, 1650, 600, 1740, 1150, 2000, 1800], [], 6, 14, []],
      ["C", "0", 520, "", 2, 3, true, [2000, 1800, 3600, 1800], [], 6, 14, []],
    ],
    trips: { periods: [], routes: [] },
  });
  const paths = [], setback = new Map([[1, 12], [2, 21]]);
  const trip = { startsParked: true, endsParked: true };
  const legs = [0, 1, 2].map((k) => ({ k, a: 0, b: 1 }));
  for (const shade of [0.0001, 0.0015, 0.0001]) {
    const car = { legs, trip, shade };
    for (const d of [14, 79]) {
      const slots = { start: { d, off: 14 }, end: { d: d + 40, off: 12 } };
      assert.deepEqual(route(routeCity, car, setback, slots, paths), route(routeCity, car, setback, slots));
    }
  }
  assert.equal(paths[1].size, 1);
  assert.ok(Object.isFrozen(paths[1].get(6).line[0]));
  assert.equal(paths[0], undefined);
  assert.equal(paths[2], undefined);
});


test("a change of viewing range takes effect even when the clock and observer are stationary", () => {
  const observer = drivers(city);
  const calls = [];
  const departures = (...args) => { calls.push(args); return []; };
  for (const range of [620, 620, 1500, 1500, 620]) {
    observer.update(departures, 650, 100, 200, range, 0);
  }
  assert.deepEqual(calls, [
    [650, 10, 100, 200, 620],
    [650, 10, 100, 200, 1500],
    [650, 10, 100, 200, 620],
  ]);
});

test("a trip entering a delayed queue leaves room for cars already in it", () => {
  const straight = m.read({
    streets: [["A", "0", 520, "", 0, 1, true, [0, 0, 3000, 0], [], 6, 14, []]],
    trips: { periods: [], routes: [] },
  });
  const car = (id, start) => ({
    id, start, end: start + 1, shade: 0, trip: {},
    legs: [{ k: 0, a: 0, b: 1, start, arrive: start + 1, leave: start + 1 }],
  });
  const queue = [car("front", 0), car("back", .075)], nearby = () => queue;
  const crowd = drivers(straight);
  crowd.update(nearby, .5, 150, 0, 200, 0);
  for (let i = 1; i <= 17; i++) crowd.update(nearby, .5 + i * frame / 60, 150, 0, 200, frame);
  const speed = crowd.cars.get("back").speed;
  assert.ok(speed > 1);
  // At the next refresh one trip is due between the two cars.
  // A second one has plenty of space ahead of the queue.
  queue.push(car("joining", .065), car("clear", -.2));
  crowd.update(nearby, .521, 150, 0, 200, frame);
  assert.ok(crowd.cars.get("back").speed >= speed);
  const at = (id) => crowd.cars.get(id).d;
  assert.ok(at("joining") + LENGTH.sedan <= at("back"));
  assert.ok(at("back") + LENGTH.sedan <= at("front"));
  assert.ok(at("clear") > at("front") + LENGTH.sedan);
});
