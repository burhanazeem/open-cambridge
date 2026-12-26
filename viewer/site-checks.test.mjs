import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { siteMessages } from "./site-checks.mjs";

const data = JSON.parse(gunzipSync(readFileSync(new URL("../walk/site-checks.json.gz", import.meta.url))));
test("overlapping preservation layers survive the join", () => {
  const notes = siteMessages(data, "F_759007_2961748").join(" ");
  assert.match(notes, /Old Cambridge historic/);
  assert.match(notes, /landmark, preservation easement/);
});
test("wetland proximity differs from overlap and map failure differs from no flags", () => {
  assert.match(siteMessages(data, "F_760518_2954747").join(" "), /Within 100 ft/);
  assert.match(siteMessages(data, "F_748764_2965399").join(" "), /Mapped wetland overlap/);
  assert.deepEqual(siteMessages(data, "F_766939_2960510"), []);
  assert.match(siteMessages(null, "F_766939_2960510")[0], /unavailable/);
  assert.ok(Object.values(data.sites).some(s => s.flood100 && !s.flood500));
  assert.ok(Object.values(data.sites).every(s => !s.floodway || s.flood100));
});

import { floodNote } from "./site-checks.mjs";
test("future flood levels preserve unmatched, N/A and measured values", () => {
  assert.match(floodNote(undefined), /No verified/);
  assert.match(floodNote([null, 23.5, 81]), /10% annual chance N\/A · 1% 23.5 ft/);
  assert.match(floodNote([0, null, 22]), /0.0 ft/);
  assert.equal(Object.keys(data.levels).length, 12492);
  assert.deepEqual(data.levels.F_766939_2960510, [21,23.3,203]);
  assert.deepEqual(data.levels.F_756426_2969462, [null,36.9,14]);
});

test("Planning Board reviews keep case types and distinct statuses", () => {
  const message = loc => siteMessages(data, loc).join(" ");
  assert.match(message("F_748721_2968928"), /AHO-007 · Affordable Housing Overlay Design Review/);
  assert.match(message("F_758876_2965398"), /PBAC-002 · Planning Board Advisory Consultation/);
  assert.match(message("F_749653_2969310"), /PB-410 · Planning Board Special Permit/);
  assert.equal(data.sites.F_766397_2959232.cases.filter(([id]) => id === "PB-009").length, 2);
  for (const { cases = [] } of Object.values(data.sites)) {
    assert.equal(new Set(cases.map(c => JSON.stringify(c))).size, cases.length);
  }
});
