import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import test from "node:test";
import {
  filterRecords, matchesQuery, parsePlace, placeLabel, readState, renderListItem,
  renderRecord, safeSource, verifyHref, walkHref, writeState,
} from "./browse.mjs";

const manifest = JSON.parse(readFileSync(new URL("./manifest.json", import.meta.url)));
const records = manifest.records;

class FakeNode {
  constructor(tag) {
    this.tagName = String(tag).toUpperCase();
    this.children = [];
    this.attrs = {};
    this.className = "";
    this._text = "";
  }
  set textContent(value) {
    this._text = String(value);
    this.children = [];
  }
  get textContent() {
    return this._text + this.children.map(child => child.textContent).join("");
  }
  set innerHTML(_) {
    throw new Error("Record text must not be assigned with innerHTML");
  }
  setAttribute(key, value) {
    this.attrs[key] = String(value);
    if (key === "class") this.className = String(value);
  }
  append(...nodes) {
    this.children.push(...nodes);
  }
  replaceChildren(...nodes) {
    this.children = [...nodes];
    this._text = "";
  }
}

const document = {
  createElement: tag => new FakeNode(tag),
};

test("published manifest lists every checked record", () => {
  assert.equal(manifest.count, 91);
  assert.equal(records.length, 91);
  assert.equal(new Set(records.map(record => record.id)).size, 91);
});

test("full-text search and filters narrow the library", () => {
  const theater = filterRecords(records, "Olympia theater", {period: "all", place: "all", source: "all", footprint: "all"});
  assert.ok(theater.some(record => record.id === "central-square-theater-names"));
  const undated = filterRecords(records, "", {period: "undated", place: "all", source: "all", footprint: "all"});
  assert.ok(undated.length > 0);
  assert.ok(undated.every(record => /undated/i.test(record.period) || !/\b(1[6-9]\d{2}|20\d{2})\b/.test(record.period)));
  const photos = filterRecords(records, "", {period: "all", place: "all", source: "photo", footprint: "all"});
  assert.equal(photos.length, 0);
  const https = filterRecords(records, "", {period: "all", place: "all", source: "https", footprint: "all"});
  assert.equal(https.length, 91);
  const unknown = filterRecords(records, "", {period: "all", place: "all", source: "undated", footprint: "all"});
  assert.equal(unknown.length, 20);
  const noRow = filterRecords(records, "", {period: "all", place: "all", source: "all", footprint: "no"});
  assert.equal(noRow.length, 9);
  const hall = filterRecords(records, "row 5030", {period: "all", place: "all", source: "all", footprint: "yes"});
  assert.ok(hall.every(record => record.row === 5030));
  const cityHall = filterRecords(records, "City Hall", {period: "all", place: "all", source: "all", footprint: "all"});
  assert.equal(cityHall.length, 6);
  assert.ok(cityHall.every(record => /city hall/i.test([record.place, record.claim, record.locator, record.limits, record.credit, record.period].join(" "))));
  assert.equal(filterRecords(records, "Olympia theater", {period: "all", place: "all", source: "all", footprint: "all"}).length, 3);
  assert.equal(filterRecords(records, "Fairfax Hall", {period: "all", place: "all", source: "all", footprint: "all"}).some(record => record.id === "avenue-1290-fairfax"), true);
  assert.equal(matchesQuery(records[0], "zzzz-not-a-record"), false);
});

test("place parsing builds walk and verify links only when IDs are present", () => {
  const hall = records.find(record => record.id === "avenue-795-hall");
  assert.deepEqual(parsePlace(hall.place), {snapshot: "cambridge-2026-12-23", row: 5030, parcel: "F_762736_2959059"});
  assert.equal(walkHref(hall), "../walk.html#F_762736_2959059~row-5030");
  assert.equal(verifyHref(hall), "../verify/?q=%235030");
  const church = records.find(record => record.id === "st-augustine-history");
  assert.equal(church.row, 3819);
  assert.equal(church.parcel, null);
  assert.equal(walkHref(church), null);
  assert.equal(verifyHref(church), "../verify/?q=%233819");
  const bridge = records.find(record => record.id === "harvard-bridge-smoot");
  assert.equal(walkHref(bridge), null);
  assert.equal(verifyHref(bridge), null);
  assert.equal(placeLabel(hall.place), "Cambridge City Hall, 795 Massachusetts Avenue");
});

test("safe source validation rejects unsafe URLs", () => {
  assert.equal(safeSource("https://commons.wikimedia.org/wiki/File:Example.jpg"), "https://commons.wikimedia.org/wiki/File:Example.jpg");
  assert.equal(safeSource("photos/storefront-east.jpg"), "photos/storefront-east.jpg");
  assert.equal(safeSource("javascript:alert(1)"), null);
  assert.equal(safeSource("http://example.com/source"), null);
  assert.equal(safeSource("https://user:pass@example.com/source"), null);
  assert.equal(safeSource("https://example.com/a b"), null);
});

test("record rendering uses text nodes and omits broken footprint links", () => {
  const hall = records.find(record => record.id === "avenue-795-hall");
  const article = renderRecord(document, hall);
  const text = article.textContent;
  for (const value of [hall.place, hall.period, hall.claim, hall.credit, hall.source_date, hall.locator, hall.checked, hall.limits]) {
    assert.ok(text.includes(value));
  }
  const hrefs = [];
  const walk = node => {
    if (node.attrs.href) hrefs.push(node.attrs.href);
    node.children.forEach(walk);
  };
  walk(article);
  assert.ok(hrefs.includes(hall.source));
  assert.ok(hrefs.includes("../walk.html#F_762736_2959059~row-5030"));
  assert.ok(hrefs.includes("../verify/?q=%235030"));

  const xss = {
    ...hall,
    claim: "<img src=x onerror=alert(1)>",
    source: "javascript:alert(1)",
    parcel: null,
    row: null,
  };
  const unsafe = renderRecord(document, xss);
  assert.ok(unsafe.textContent.includes("<img src=x onerror=alert(1)>"));
  const unsafeHrefs = [];
  const collect = node => {
    if (node.attrs.href) unsafeHrefs.push(node.attrs.href);
    node.children.forEach(collect);
  };
  collect(unsafe);
  assert.equal(unsafeHrefs.includes("javascript:alert(1)"), false);
  assert.equal(unsafeHrefs.some(href => href.includes("walk.html") || href.includes("verify/")), false);

  const item = renderListItem(document, hall, true);
  assert.equal(item.children[0].attrs["aria-current"], "true");
  assert.ok(item.textContent.includes(hall.claim));
});

test("query and selected record persist in shareable URL params", () => {
  const state = readState("?q=City+Hall&period=2025&source=https&id=avenue-795-hall", "");
  assert.equal(state.q, "City Hall");
  assert.equal(state.period, "2025");
  assert.equal(state.id, "avenue-795-hall");
  assert.equal(writeState(state), "?q=City+Hall&period=2025&source=https&id=avenue-795-hall");
  assert.equal(readState("", "#harvard-bridge-smoot").id, "harvard-bridge-smoot");
});
