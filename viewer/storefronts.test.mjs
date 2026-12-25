import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { cambridgeTime, cardFor, evaluateHours, filterItems, fromCambridge, holiday, mapItems, parseHours }
  from "./storefronts.js";
import { clearView, frontOf, nearestEdge, onSchedule, placeSigns, signText } from "./walk-storefronts.js";

// January 2027: the 4th is a Monday.
const at = (text) => fromCambridge(text);
const check = (spec, when, state, label) =>
  assert.deepEqual(evaluateHours(spec, at(when)), { state, label }, spec + " at " + when);

test("Cambridge wall time, in standard and daylight time, from any machine zone", () => {
  assert.deepEqual(cambridgeTime(new Date("2027-01-04T17:30:00Z")),
    { year: 2027, month: 1, day: 4, minutes: 750, weekday: 0 });
  assert.deepEqual(cambridgeTime(new Date("2027-07-05T03:00:00Z")),
    { year: 2027, month: 7, day: 4, minutes: 1380, weekday: 6 });
  assert.equal(at("2027-07-05T12:00").toISOString(), "2027-07-05T16:00:00.000Z");
  assert.equal(at("2027-01-05T12:00").toISOString(), "2027-01-05T17:00:00.000Z");
  assert.equal(at("not a time"), null);
});

test("weekday and weekend rules, open and closed", () => {
  const spec = "Mo-Fr 07:00-19:00; Sa-Su 08:00-18:00";
  check(spec, "2027-01-04T07:00", "open", "Open until 7:00 PM");
  check(spec, "2027-01-04T06:59", "closed", "Closed, opens 7:00 AM");
  check(spec, "2027-01-04T19:00", "closed", "Closed, opens tomorrow 7:00 AM");
  check(spec, "2027-01-09T07:30", "closed", "Closed, opens 8:00 AM");
  check(spec, "2027-01-10T12:00", "open", "Open until 6:00 PM");
  check("Mo-Fr 09:00-17:00", "2027-01-09T12:00", "closed", "Closed, opens Mon 9:00 AM");
});

test("closing after midnight carries into the next morning only", () => {
  const spec = "Fr-Sa 11:00-01:00";
  check(spec, "2027-01-08T23:30", "open", "Open until 1:00 AM");
  check(spec, "2027-01-09T00:59", "open", "Open until 1:00 AM");
  check(spec, "2027-01-09T01:00", "closed", "Closed, opens 11:00 AM");
  check(spec, "2027-01-08T00:30", "closed", "Closed, opens 11:00 AM");
  check(spec, "2027-01-10T00:30", "open", "Open until 1:00 AM");
  check("Mo-Su 11:00-24:00", "2027-01-04T23:00", "open", "Open until midnight");
});

test("split shifts, later rules, added rules, off days and all day", () => {
  check("Mo-Su 11:00-14:00,17:00-22:00", "2027-01-04T15:00", "closed", "Closed, opens 5:00 PM");
  check("Mo-Su 08:00-20:00; Su off", "2027-01-10T12:00", "closed", "Closed, opens tomorrow 8:00 AM");
  check("Mo, We, Th 09:00-18:00; Tu 09:00-19:00", "2027-01-05T18:30", "open", "Open until 7:00 PM");
  check("Mo-We 17:00-01:00,Th-Sa 12:00-02:00,Su 12:00-01:00", "2027-01-07T13:00", "open", "Open until 2:00 AM");
  check("Fr-Mo 10:00-12:00; Tu-Th off", "2027-01-05T11:00", "closed", "Closed, opens Fri 10:00 AM");
  check("24/7", "2027-01-04T03:00", "open", "Open 24 hours");
  check("Mo-Su 00:00-24:00", "2027-01-04T03:00", "open", "Open 24 hours");
});

test("missing or unreadable hours stay unknown", () => {
  for (const spec of [null, "", "  "]) check(spec, "2027-01-04T12:00", "unknown", "Hours not listed");
  for (const spec of ["\"temporarily closed\"", "May-Sep: Mo-Th 15:00-23:00", "Mo-Fr 17:00+", "sunrise-sunset",
    "Mo-Fr 9-5", "Mo-Su 10:00-20:00; Easter off", "Xx 10:00-12:00", "Mo-Fr 25:00-26:00"]) {
    assert.equal(parseHours(spec), null, spec);
    check(spec, "2027-01-04T12:00", "unknown", "Listed hours cannot be read here");
  }
});

test("holidays: the three big ones are not assumed, explicit rules are followed", () => {
  assert.equal(holiday({ month: 11, day: 25, weekday: 3 }).name, "Thanksgiving");
  assert.equal(holiday({ month: 1, day: 6, weekday: 2 }), null);
  const daily = "Mo-Su 09:00-17:00";
  check(daily, "2026-12-25T12:00", "unknown", "Christmas Day hours not listed");
  check(daily + "; PH off", "2026-12-25T12:00", "closed", "Closed, opens tomorrow 9:00 AM (holiday hours)");
  check("Mo-Su,PH 09:00-17:00", "2026-12-25T12:00", "open", "Open until 5:00 PM (holiday hours)");
  check(daily + "; Dec 25 off", "2026-12-25T12:00", "closed", "Closed, opens tomorrow 9:00 AM (holiday hours)");
  // Closed the evening before: no promise about Christmas morning.
  check(daily, "2026-12-24T18:00", "closed", "Closed");
  check(daily, "2027-01-18T12:00", "open", "Open until 5:00 PM (holiday, check first)");
  check("Mo-Su 07:00-15:00; Nov Th[4] off", "2026-11-26T08:00", "closed", "Closed, opens tomorrow 7:00 AM (holiday hours)");
  check("24/7", "2026-12-25T12:00", "open", "Open 24 hours");
});

const data = {
  checked: "2026-12-25",
  sources: { food: { dataset: "iect-ma2e", url: "https://data.cambridgema.gov/d/iect-ma2e" },
    trucks: { dataset: "qweb-m8r8", url: "https://data.cambridgema.gov/d/qweb-m8r8" } },
  places: [
    { id: "1", name: "Open Door", type: "Bakery", address: "5 Main St", issued: "2026-06-01", point: [0, 0], lot: "F_A",
      row: 7, opening_hours: "Mo-Su 09:00-17:00", website: "javascript:alert(1)", osm: { ref: "node/1" }, filed: "Mon-Sun 9-5" },
    { id: "2", name: "Quiet", type: "Bakery", address: "5 Main St", issued: "2026-06-01", point: [4, 0], lot: "F_A",
      row: 7, opening_hours: null, website: null, osm: null, filed: "Mon-Sun 24" },
  ],
  trucks: [{ id: "3", name: "Truck", sells: "Soup", issued: "2026-04-01", stops: [
    { days: ["Mon"], where: "9 Main St", hours: "11-3", address: "9 Main St", point: [100, 0] },
    { days: ["Fri"], where: "9 Main St", hours: "11-2", address: "9 Main St", point: [100, 0] },
    { days: ["Sat"], where: "Events", hours: null, address: null, point: null }] }],
};

test("open now keeps only places whose listed hours say open", () => {
  const items = mapItems(data);
  assert.deepEqual(items.map((i) => i.name), ["Open Door", "Quiet", "Truck"]);
  assert.deepEqual(items[2].days, ["Mon", "Fri"]);
  const date = at("2027-01-04T12:00");
  assert.deepEqual(filterItems(items, { openOnly: true, date }).map((i) => i.name), ["Open Door"]);
  assert.equal(filterItems(items, { date }).length, 3);
  // Filed permit text never makes a place open.
  assert.equal(evaluateHours(items[1].spec, date).state, "unknown");
});

test("the card shows sources, filed text and only safe links", () => {
  const [place, , truck] = mapItems(data);
  const card = cardFor(place, data, at("2027-01-04T12:00"));
  assert.equal(card.state, "open");
  assert.deepEqual(card.sections.map((s) => s.title),
    ["Listed hours, OpenStreetMap", "Filed with the City permit, unverified"]);
  assert.deepEqual(card.links.map((l) => l[0]), ["City permit record", "City dataset", "OpenStreetMap listing"]);
  assert.ok(card.links[0][1].startsWith("https://data.cambridgema.gov/resource/iect-ma2e.json?id=1&"));
  assert.match(card.footer, /OpenStreetMap contributors/);
  const van = cardFor(truck, data, at("2027-01-04T12:00"));
  assert.equal(van.label, "Hours not listed");
  assert.equal(van.sections[0].lines.length, 3);
});

// A 40 ft square footprint from (0, 0), in tenth-foot rings.
const square = [[[0, 0, 400, 0, 400, 400, 0, 400]]];

test("a sign goes on the wall facing the street, and hides behind other buildings", () => {
  assert.deepEqual(nearestEdge(square, [20, -30]), [20, 0]);
  assert.deepEqual(frontOf(square, [20, -30]), [20, -2]);
  const block = { box: [0, 0, 40, 40], 3: square };
  assert.equal(clearView([20, -30], [20, -2], [block]), true);
  assert.equal(clearView([20, 70], [20, -2], [block]), false);
  assert.equal(clearView([-30, -5], [20, -2], [block]), true);
});

test("signs group neighbors, skip unmatched points inside a building and keep truck days", () => {
  const items = mapItems(data);
  const byRow = new Map([[7, { 3: square }]]);
  const signs = placeSigns(items, byRow, () => [20, -30], () => false);
  assert.deepEqual(signs.map((s) => s.items.map((i) => i.name)), [["Open Door", "Quiet"], ["Truck"]]);
  const lost = { ...items[0], key: "x", row: null };
  assert.equal(placeSigns([lost], byRow, () => [0, 0], () => true).length, 0);
  assert.equal(onSchedule(items[2], at("2027-01-08T12:00")), true);
  assert.equal(onSchedule(items[2], at("2027-01-09T12:00")), false);
  const text = signText(signs[0].items, at("2027-01-04T12:00"));
  assert.deepEqual([text.name, text.more, text.state, text.status], ["Open Door", 1, "open", "Open until 5:00 PM"]);
});

test("the published record draws against the actual walk rows", async () => {
  const published = JSON.parse(await readFile(new URL("../data/storefronts.json", import.meta.url), "utf8"));
  const items = mapItems(published);
  assert.ok(items.length > 500);
  const date = at("2027-01-06T12:30");
  const open = filterItems(items, { openOnly: true, date });
  assert.ok(open.length > 100 && open.length < items.length);
  assert.ok(open.every((i) => !i.truck && i.record.osm));
  // Nearly every listed value can be read.
  const listed = published.places.filter((p) => p.opening_hours);
  const read = listed.filter((p) => parseHours(p.opening_hours));
  assert.ok(read.length / listed.length > 0.95, read.length + " of " + listed.length);
  for (const item of items) assert.ok(["open", "closed", "unknown"].includes(cardFor(item, published, date).state));
});
