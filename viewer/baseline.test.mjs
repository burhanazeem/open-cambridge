import { gunzipSync } from "node:zlib";
import { readFileSync } from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
import { createMapSearch } from "./baseline-search.mjs";

const read = (name) => JSON.parse(gunzipSync(readFileSync(new URL("../walk/" + name, import.meta.url))));
const { P, B } = read("sites.dat");
const addresses = read("addresses.json.gz");
const search = createMapSearch(P, B, addresses);
const parcelsOnly = createMapSearch(P, B);
const first = (text) => {
  const hit = search(text)[0];
  return hit && [hit.label, hit.lot == null ? null : P[hit.lot][1]];
};

test("a house number never matches inside a longer one", () => {
  assert.ok(parcelsOnly("245 Cambridge St").every((hit) => hit.nearby));
  assert.deepEqual(first("245 Cambridge St"), ["245 Cambridge St", "21-110"]);
  assert.deepEqual(first("1245 Cambridge St"), ["1245 Cambridge St", "83-67"]);
  assert.notEqual(P[search("245 Cambridge St")[0].lot][1], "83-67");
  assert.ok(search("103 Cambridge St").every((hit) => hit.nearby));
  assert.notEqual(search("103 Cambridge St")[0]?.label, "1103 Cambridge St");
});

test("alternate City addresses open the lot that carries them", () => {
  assert.deepEqual(first("795 Mass Ave"), ["795 Massachusetts Ave", "118-33"]);
  assert.deepEqual(first("20 Hubbard Ave"), ["20 Hubbard Ave", "202-56"]);
  assert.equal(P[search("795 Massachusetts Ave")[0].lot][0], "815 Massachusetts Ave");
  assert.equal(P[search("20 Hubbard Ave")[0].lot][0], "16 Hubbard Ave");
});

test("map-lot, parcel ID and landmark search still work", () => {
  assert.equal(P[search("118-33")[0].lot][1], "118-33");
  assert.equal(P[search("21-110")[0].lot][1], "21-110");
  assert.equal(P[search("F_762736_2959059")[0].lot][1], "118-33");
  assert.equal(search("Longfellow House")[0].label, "Longfellow House");
  assert.equal(P[search("Longfellow")[0].lot][1], "217-11");
  assert.equal(search("Harvard Square Kiosk")[0].label, "Harvard Square Kiosk");
  assert.equal(P[search("101 Brattle St")[0].lot][1], "217-18");
  assert.deepEqual(search(""), []);
  assert.deepEqual(search("no such street"), []);
});
