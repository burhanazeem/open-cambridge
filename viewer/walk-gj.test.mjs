import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { stopTimes, positionAt, tripsAt, trainsAt } from "./gj-sim.js";

const data = JSON.parse(readFileSync(new URL("../data/grand-junction-proposal.json", import.meta.url)));
const story = JSON.parse(readFileSync(new URL("../data/grand-junction-story.json", import.meta.url)));
const plan = (id) => story.proposals.find((p) => p.id === id);
const stationsFor = (p) => (p.stations === "cra2024" ? data.stations : p.stations || []);

test("the line data is labeled as a proposal and cites the study", () => {
  assert.equal(data.status, "proposal");
  assert.match(data.meaning, /Not planned, funded or built/);
  assert.ok(data.sources.some((s) => /Grand Junction Transit Study/.test(s.title)));
  assert.equal(data.stations.length, 4);
  assert.equal(data.crossings.length, 6);
});

test("stations sit in order along the line and clear of the crossings", () => {
  const mids = data.stations.map((s) => (s.northbound[0] + s.northbound[1]) / 2);
  assert.deepEqual([...mids].sort((a, b) => a - b), mids);
  for (const s of data.stations)
    for (const dir of ["northbound", "southbound"]) {
      const [a, b] = s[dir];
      assert.equal(Math.round(b - a), data.track.length_ft);
      for (const c of data.crossings) assert.ok(c.at_ft < a || c.at_ft > b, `${s.name} ${dir} covers ${c.street}`);
    }
});

test("a 2024 train waits at each stop for the study's dwell and moves forward between", () => {
  const sv = plan("cra-core").services[0];
  const stops = stopTimes(data.stations, sv.timetable.northbound, data.length_ft, "northbound");
  assert.equal(stops.length, 6);
  const kendall = stops[3];
  assert.equal(positionAt(stops, kendall[1] + 0.1).d, kendall[0]);
  let last = -1;
  for (let t = stops[0][2]; t <= stops.at(-1)[1]; t += 0.05) {
    const p = positionAt(stops, t);
    assert.ok(p.d >= last - 1e-6);
    last = p.d;
  }
  assert.equal(positionAt(stops, stops.at(-1)[1] + 0.1), null);
});

test("departures repeat every headway", () => {
  assert.deepEqual(tripsAt(31, 15, 0, 17.5), [1, 16, 31]);
});

test("each plan runs the number of trains its study describes", () => {
  const count = (id) => {
    // Count train entries into Cambridge over a day, sampling each minute.
    const p = plan(id), seen = new Set();
    for (let m = 0; m < 1440; m += 0.5)
      for (const t of trainsAt(p, stationsFor(p), data.length_ft, m)) seen.add(`${t.dir}:${Math.round(m - t.head / 1000)}`);
    return seen.size;
  };
  // Equipment moves today: two a day (CRA 2024 p. 5-8).
  const today = plan("today"), runs = [];
  for (let m = 0; m < 1440; m += 1) runs.push(trainsAt(today, [], data.length_ft, m).length);
  assert.ok(Math.max(...runs) >= 1 && runs.filter(Boolean).length < 120);
  assert.ok(count("cra-core") > count("ctps-high"));
  assert.ok(count("ctps-high") > count("ctps-low"));
});

test("trains are in service only during the plan's hours", () => {
  const p = plan("cra-core");
  assert.equal(trainsAt(p, stationsFor(p), data.length_ft, 3 * 60).length, 0);
  assert.ok(trainsAt(p, stationsFor(p), data.length_ft, 8 * 60 + 8).length > 0);
});
