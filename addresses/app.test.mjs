import assert from "node:assert/strict";
import test from "node:test";
import {readFileSync} from "node:fs";
import {apply, matchesQuery, readState, sortRows, writeState} from "./query.mjs";

const data = JSON.parse(readFileSync(new URL("./discrepancies.json", import.meta.url)));
const rows = data.rows;
const city = rows.find((row) => row.map_lot === "118-33");
const hubbard = rows.find((row) => row.map_lot === "202-56");

test("the shipped comparison includes City Hall and Hubbard Ave", () => {
  assert.equal(data.counts.lots, 444);
  assert.equal(data.counts.streets, 205);
  assert.equal(city.master_number, 795);
  assert.equal(city.parcel_number, 815);
  assert.equal(hubbard.master_number, 20);
  assert.equal(hubbard.parcel_number, 16);
});

test("search finds either house number, a street, or a map-lot", () => {
  assert.equal(matchesQuery(city, "795"), true);
  assert.equal(matchesQuery(city, "815"), true);
  assert.equal(matchesQuery(city, "118-33"), true);
  assert.equal(matchesQuery(city, "795 Massachusetts Ave"), true);
  assert.equal(matchesQuery(city, "795 Mass Ave"), true);
  assert.equal(matchesQuery(hubbard, "20"), true);
  assert.equal(matchesQuery(hubbard, "16"), true);
  assert.equal(matchesQuery(hubbard, "20 Hubbard Ave"), true);
  assert.equal(matchesQuery(hubbard, "120"), false);
  const twenties = apply(rows, {q: "20", street: "", sort: "street"});
  assert.ok(twenties.some((row) => row.map_lot === "202-56"));
  assert.equal(twenties.every((row) => row.master_number === 20 || row.parcel_number === 20), true);
});

test("street filter and sort change the visible rows", () => {
  const mass = apply(rows, {q: "", street: "Massachusetts Ave", sort: "street"});
  assert.ok(mass.length > 1);
  assert.equal(mass.every((row) => row.street === "Massachusetts Ave"), true);
  assert.equal(mass.some((row) => row.map_lot === "118-33"), true);
  const byStreet = sortRows(mass, "street");
  assert.deepEqual(byStreet.map((row) => row.master_number), [...mass].sort((a, b) => a.master_number - b.master_number).map((row) => row.master_number));
  const largest = apply(rows, {q: "", street: "", sort: "difference"});
  assert.ok(largest[0].difference >= largest[largest.length - 1].difference);
  const smallest = apply(rows, {q: "", street: "", sort: "difference-asc"});
  assert.ok(smallest[0].difference <= smallest[smallest.length - 1].difference);
});

test("URL state round-trips search, street, and sort", () => {
  const state = {q: "795", street: "Massachusetts Ave", sort: "difference"};
  const written = writeState(state);
  assert.equal(written, "?q=795&street=Massachusetts+Ave&sort=difference");
  assert.deepEqual(readState(written), state);
  assert.deepEqual(readState(""), {q: "", street: "", sort: "street"});
  assert.equal(writeState({q: "", street: "", sort: "street"}), "");
  assert.equal(readState("?sort=nope").sort, "street");
});

test("the explorer inserts data as text and records the map and verify URL formats", () => {
  const app = readFileSync(new URL("./app.mjs", import.meta.url), "utf8");
  const page = readFileSync(new URL("./index.html", import.meta.url), "utf8");
  assert.equal(app.includes("innerHTML"), false);
  assert.match(app, /textContent/);
  assert.match(app, /\.\.\/Cambridge\.html#\$\{row\.loc_id\}/);
  assert.match(app, /\.\.\/verify\/\?q=\$\{encodeURIComponent\(row\.map_lot\)\}/);
  assert.match(app, /record\.file\.replace/);
  assert.match(page, /does not correct, replace, or overwrite/);
  assert.match(page, /discrepancies\.json/);
});
