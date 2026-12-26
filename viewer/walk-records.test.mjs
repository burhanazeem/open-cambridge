import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { gunzipSync } from "node:zlib";

const b = ["402-7", 28, "BLDG", [], 6787, [[0, 100]]];
const p = ["6 Seventh St", "35-71", "F_768274_2960955"];
const event = {
  row: b[4], building: b[0], address: p[0], parcel: p[2], kind: "Survey",
  checked: "2026-12-24", event_date: "Fall 2020", description: "Fixture",
  qualification: "Test only", publisher: "Example", source: "https://example.org/file?x=1&y=2",
};
const { event_date, ...base } = event;
const profile = { ...base, kind: "Assessment", roll: "FY2027" };
const empty = { events: [], profiles: [], unavailable: [] };

async function setup(t, serve) {
  const calls = [0, 0];
  t.mock.method(globalThis, "fetch", async (path) => {
    const i = ["data/site-history.json", "data/assessment-notes.json"].indexOf(path);
    assert.ok(i >= 0);
    const body = serve(i, ++calls[i]);
    return { ok: body !== null, json: async () => body };
  });
  const { recordsFor } = await import("./walk-records.js?" + encodeURIComponent(t.name));
  return { calls, recordsFor };
}

test("an exact match includes both sources and shares lazy requests", async (t) => {
  const { calls, recordsFor } = await setup(t, (i) => i ? [profile] : [event]);
  assert.deepEqual(await recordsFor(b), empty);
  assert.deepEqual(await recordsFor(b, []), empty);
  assert.deepEqual(calls, [0, 0]);
  const expected = { events: [event], profiles: [profile], unavailable: [] };
  assert.deepEqual(await Promise.all([recordsFor(b, p), recordsFor(b, p)]), [expected, expected]);
  assert.deepEqual(await recordsFor(b, p), expected);
  assert.deepEqual(calls, [1, 1]);
});

test("aliases, neighboring lots, reused IDs and unrelated rows never cross over", async (t) => {
  const { recordsFor } = await setup(t, (i) => i ? [profile] : [event]);
  assert.deepEqual(await recordsFor(b, ["6-8 Seventh St", p[1], p[2]]), empty);
  assert.deepEqual(await recordsFor(b, [p[0], p[1], "F_OTHER"]), empty);
  assert.deepEqual(await recordsFor([...b.slice(0, 4), b[4] + 1], p), empty);
  assert.deepEqual(await recordsFor(["402-8", ...b.slice(1)], p), empty);
});

test("HTTP and network failures leave the other file usable and retry independently", async (t) => {
  const { calls, recordsFor } = await setup(t, (i, count) => {
    if (i) return [profile];
    if (count === 1) return null;
    if (count === 2) throw Error("offline");
    return [event];
  });
  for (let i = 0; i < 2; i++)
    assert.deepEqual(await recordsFor(b, p), { events: [], profiles: [profile], unavailable: ["Site history"] });
  assert.deepEqual(await recordsFor(b, p), { events: [event], profiles: [profile], unavailable: [] });
  assert.deepEqual(calls, [3, 1]);
});

test("reject invalid schema, markup and unsafe links without hiding valid history", async (t) => {
  const bad = [{}, [null], [event], [{ ...profile, description: "<b>unsafe</b>" }],
    ...["javascript:alert(1)", "http://example.org", "https://user@example.org", "https://?",
      'https://example.org/" onclick="bad'].map((source) => [{ ...profile, source }])];
  const { recordsFor } = await setup(t, (i, count) => i ? bad[count - 1] : [event]);
  for (const _ of bad)
    assert.deepEqual(await recordsFor(b, p), { events: [event], profiles: [], unavailable: ["Assessment notes"] });
});

test("events cannot masquerade as assessments or carry styling or duplicate rows", async (t) => {
  const invalid = [[{ ...event, roll: "FY2027" }], [{ ...event, wall: "#abcdef" }], [event, event]];
  const { recordsFor } = await setup(t, (i, count) => i ? [profile] : invalid[count - 1]);
  for (const _ of invalid)
    assert.deepEqual(await recordsFor(b, p), { events: [], profiles: [profile], unavailable: ["Site history"] });
});

test("both repository collections resolve against the actual walk rows", async (t) => {
  const read = (path) => readFile(new URL("../" + path, import.meta.url));
  const { B, P } = JSON.parse(gunzipSync(await read("walk/sites.dat")));
  const rows = new Map(B.map((r) => [r[4], r]));
  const history = JSON.parse(await read("data/site-history.json"));
  const assessments = JSON.parse(await read("data/assessment-notes.json"));
  const { recordsFor } = await setup(t, (i) => i ? assessments : history);
  for (const [key, records] of [["events", history], ["profiles", assessments]]) {
    for (const record of records) {
      const building = rows.get(record.row);
      const result = await recordsFor(building, P[building[5][0][0]]);
      assert.deepEqual(result.unavailable, []);
      assert.ok(result[key].includes(record), "Check " + key + " row " + record.row);
    }
  }
});
