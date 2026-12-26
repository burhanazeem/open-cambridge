import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { cambridgeTime, cardFor, CATEGORIES, dayList, evaluateHours, filterItems, fromCambridge, GROUPS, holiday,
  mapItems, parseHours, placeLinks, refreshPlaces, showPlaces, spread, todayHours, weekHours }
  from "./storefronts.js";
import { clearView, frontOf, nearestEdge, onSchedule, placeSigns, signText } from "./walk-storefronts.js";

// January 2027: the 4th is a Monday.
const at = (text) => fromCambridge(text);
const check = (spec, when, state, label, note) =>
  assert.deepEqual(evaluateHours(spec, at(when)), note ? { state, label, note } : { state, label }, spec + " at " + when);

test("Cambridge wall time, in standard and daylight time, from any machine zone", () => {
  assert.deepEqual(cambridgeTime(new Date("2027-01-04T17:30:00Z")),
    { year: 2027, month: 1, day: 4, minutes: 750, weekday: 0 });
  assert.deepEqual(cambridgeTime(new Date("2027-07-05T03:00:00Z")),
    { year: 2027, month: 7, day: 4, minutes: 1380, weekday: 6 });
  assert.equal(at("2027-07-05T12:00").toISOString(), "2027-07-05T16:00:00.000Z");
  assert.equal(at("2027-01-05T12:00").toISOString(), "2027-01-05T17:00:00.000Z");
  assert.equal(at("not a time"), null);
});

test("preview dates reject normalized calendar errors and the Cambridge spring clock gap", () => {
  for (const bad of ["2026-02-29T12:00", "2026-12-31T24:00", "2026-01-01T16:60", "2026-03-08T02:30"]) {
    assert.equal(at(bad), null, bad);
    assert.equal(placeLinks({ lot: "F_A" }, false, bad)[0][1], "baseline.html#shops=1&lot=F_A");
  }
  assert.equal(at("2026-03-08T03:00").toISOString(), "2026-03-08T07:00:00.000Z");
  assert.equal(at("2026-11-01T01:30").toISOString(), "2026-11-01T05:30:00.000Z");
  assert.equal(at("2028-02-29T12:00").toISOString(), "2028-02-29T17:00:00.000Z");
});

test("weekday and weekend rules, open and closed", () => {
  const spec = "Mo-Fr 07:00-19:00; Sa-Su 08:00-18:00";
  check(spec, "2027-01-04T07:00", "open", "Open until 7:00 PM");
  check(spec, "2027-01-04T06:59", "closed", "Opens 7:00 AM");
  check(spec, "2027-01-04T19:00", "closed", "Opens tomorrow 7:00 AM");
  check(spec, "2027-01-09T07:30", "closed", "Opens 8:00 AM");
  check(spec, "2027-01-10T12:00", "open", "Open until 6:00 PM");
  check("Mo-Fr 09:00-17:00", "2027-01-09T12:00", "closed", "Opens Mon 9:00 AM");
});

test("closing after midnight carries into the next morning only", () => {
  const spec = "Fr-Sa 11:00-01:00";
  check(spec, "2027-01-08T23:30", "open", "Open until 1:00 AM");
  check(spec, "2027-01-09T00:59", "open", "Open until 1:00 AM");
  check(spec, "2027-01-09T01:00", "closed", "Opens 11:00 AM");
  check(spec, "2027-01-08T00:30", "closed", "Opens 11:00 AM");
  check(spec, "2027-01-10T00:30", "open", "Open until 1:00 AM");
  check("Mo-Su 11:00-24:00", "2027-01-04T23:00", "open", "Open until midnight");
});

test("overnight signs and open-only filters respect holiday hours", () => {
  const spec = "Mo-Su 07:00-02:00", after = "2026-12-26T00:15";
  check(spec, "2026-12-24T23:00", "open", "Open now, holiday closing time unknown");
  check(spec + "; Dec 25 off", "2026-12-24T23:00", "open", "Open until midnight");
  check(spec, after, "unknown", "Christmas Day overnight hours not listed");
  check(spec, "2026-12-26T02:00", "closed", "Opens 7:00 AM");
  check(spec + "; PH off", after, "closed", "Opens 7:00 AM");
  check(spec + "; PH 18:00-01:00", after, "open", "Open until 1:00 AM");
  check(spec + "; Dec 25 off", "2026-12-25T00:15", "closed", "Opens tomorrow 7:00 AM", "Holiday hours");
  assert.equal(evaluateHours("Mo-Su 00:00-24:00", at(after)).state, "open");
  const date = at(after), items = [{ spec, name: "Late hours" }];
  assert.deepEqual(filterItems(items, { openOnly: true, date }), []);
  assert.equal(signText(items, date).state, "unknown");
});

test("split shifts, later rules, added rules, off days and all day", () => {
  check("Mo-Su 11:00-14:00,17:00-22:00", "2027-01-04T15:00", "closed", "Opens 5:00 PM");
  check("Mo-Su 08:00-20:00; Su off", "2027-01-10T12:00", "closed", "Opens tomorrow 8:00 AM");
  check("Mo, We, Th 09:00-18:00; Tu 09:00-19:00", "2027-01-05T18:30", "open", "Open until 7:00 PM");
  check("Mo-We 17:00-01:00,Th-Sa 12:00-02:00,Su 12:00-01:00", "2027-01-07T13:00", "open", "Open until 2:00 AM");
  check("Fr-Mo 10:00-12:00; Tu-Th off", "2027-01-05T11:00", "closed", "Opens Fri 10:00 AM");
  check("24/7", "2027-01-04T03:00", "open", "Open 24 hours");
  check("Mo-Su 00:00-24:00", "2027-01-04T03:00", "open", "Open 24 hours");
});

test("missing or unreadable hours stay unknown", () => {
  for (const spec of [null, "", "  "]) check(spec, "2027-01-04T12:00", "unknown", "Hours not listed");
  for (const spec of ["\"temporarily closed\"", "May-Sep: Mo-Th 15:00-23:00", "Mo-Fr 17:00+", "sunrise-sunset",
    "Mo-Fr 9-5", "Mo-Su 10:00-20:00; Easter off", "Xx 10:00-12:00", "Mo-Fr 25:00-26:00"]) {
    assert.equal(parseHours(spec), null, spec);
    check(spec, "2027-01-04T12:00", "unknown", "See listed hours");
  }
});

test("holidays: the three big ones are not assumed, explicit rules are followed", () => {
  assert.equal(holiday({ month: 11, day: 25, weekday: 3 }).name, "Thanksgiving");
  assert.equal(holiday({ month: 1, day: 6, weekday: 2 }), null);
  const daily = "Mo-Su 09:00-17:00";
  check(daily, "2026-12-25T12:00", "unknown", "Christmas Day hours not listed");
  check(daily + "; PH off", "2026-12-25T12:00", "closed", "Opens tomorrow 9:00 AM", "Holiday hours");
  check("Mo-Su,PH 09:00-17:00", "2026-12-25T12:00", "open", "Open until 5:00 PM", "Holiday hours");
  check(daily + "; Dec 25 off", "2026-12-25T12:00", "closed", "Opens tomorrow 9:00 AM", "Holiday hours");
  // Closed the evening before: no promise about Christmas morning.
  check(daily, "2026-12-24T18:00", "closed", "Closed");
  check(daily, "2027-01-18T12:00", "open", "Open until 5:00 PM", "Martin Luther King Day, check first");
  check("Mo-Su 07:00-15:00; Nov Th[4] off", "2026-11-26T08:00", "closed", "Opens tomorrow 7:00 AM", "Holiday hours");
  check("24/7", "2026-12-25T12:00", "open", "Open 24 hours");
});

test("today's hours and the full week in plain words", () => {
  const spec = "Mo-Fr 07:00-15:00; Sa 11:00-14:00,17:00-24:00; Su off; Nov Th[4] off; Dec 25 off";
  assert.deepEqual(todayHours(spec, at("2027-01-04T12:00")), { title: "Today", text: "7:00 AM to 3:00 PM" });
  assert.deepEqual(todayHours(spec, at("2027-01-10T12:00")), { title: "Today", text: "Closed" });
  assert.deepEqual(todayHours(spec, at("2026-12-25T12:00")), { title: "Today", text: "Closed" });
  // A big holiday with no rule of its own: the usual hours are named as usual, never as today's.
  assert.deepEqual(todayHours("Mo-Su 09:00-17:00", at("2026-12-25T12:00")),
    { title: "Usual Friday", text: "9:00 AM to 5:00 PM" });
  assert.deepEqual(todayHours("24/7", at("2026-12-25T12:00")), { title: "Today", text: "Open 24 hours" });
  const week = weekHours(spec);
  assert.equal(week.length, 7);
  assert.deepEqual(week.slice(3), [["Thursday", "7:00 AM to 3:00 PM"], ["Friday", "7:00 AM to 3:00 PM"],
    ["Saturday", "11:00 AM to 2:00 PM, 5:00 PM to midnight"], ["Sunday", "Closed"]]);
  for (const bad of [null, "", "Mo-Fr 9-5"]) assert.deepEqual([todayHours(bad), weekHours(bad)], [null, null]);
  assert.equal(dayList(["Fri", "Mon", "Tue", "Wed", "Mon"]), "Mon to Wed, Fri");
  assert.equal(dayList(["Sat", "Sun"]), "Sat, Sun");
});

const data = {
  checked: "2026-12-25",
  sources: { food: { dataset: "iect-ma2e", url: "https://data.cambridgema.gov/d/iect-ma2e" },
    trucks: { dataset: "qweb-m8r8", url: "https://data.cambridgema.gov/d/qweb-m8r8" } },
  places: [
    { id: "1", name: "Open Door", category: "cafe", label: "Bakery", type: "Bakery", address: "5 Main St", issued: "2026-06-01", point: [0, 0], lot: "F_A",
      row: 7, opening_hours: "Mo-Su 09:00-17:00", website: "javascript:alert(1)", osm: { ref: "node/1" }, filed: "Mon-Sun 9-5" },
    { id: "2", name: "Quiet", category: "cafe", label: "Bakery", type: "Bakery", address: "5 Main St", issued: "2026-06-01", point: [4, 0], lot: "F_A",
      row: 7, opening_hours: null, website: null, osm: null, filed: "Mon-Sun 24" },
  ],
  listings: [{ id: "node/9", name: "Page One", category: "books", label: "Bookstore", address: null, point: [300, 0],
    lot: null, row: null, opening_hours: "Mo-Su 10:00-18:00; PH off", website: "https://example.org/", kind: "books",
    checked: "2026-05-01" }],
  trucks: [{ id: "3", name: "Truck", sells: "Soup", issued: "2026-04-01", stops: [
    { days: ["Mon"], where: "9 Main St", hours: "11-3", address: "9 Main St", point: [100, 0] },
    { days: ["Fri"], where: "9 Main St", hours: "11-2", address: "9 Main St", point: [100, 0] },
    { days: ["Sat"], where: "Events", hours: null, address: null, point: null }] }],
};

test("place links preserve preview time between the map and Walk, before the lot hash", () => {
  const [place] = mapItems(data), preview = "2027-01-04T16:59";
  const link = (walk, time) => new URL(placeLinks(place, walk, time)[0][1], "https://example.org/");
  const walk = link(true, preview), map = link(false, walk.searchParams.get("at"));
  assert.equal(walk.searchParams.get("shops"), "1");
  assert.equal(walk.hash, "#F_A~row-7");
  assert.equal(map.searchParams.get("at"), preview);
  assert.equal(map.hash, "#shops=1&lot=F_A");
  assert.equal(link(true, null).search, "?shops=1");
  assert.equal(link(false, "bad").search, "");
  assert.deepEqual(placeLinks({}, true, preview), []);
});

test("an open card updates on closing without replacing the drawer, a preview stays fixed", (t) => {
  const make = () => ({
    children: [], setAttribute() {}, append(...nodes) { this.children.push(...nodes); },
    replaceChildren() { this.children = []; },
    querySelector(selector) { return this.children.find(node => "." + node.className === selector); },
    querySelectorAll() { return []; },
  });
  t.after(() => { delete globalThis.document; });
  globalThis.document = { createElement: make, createElementNS: make };
  const items = mapItems(data).slice(0, 1);
  for (const preview of [false, true]) {
    const box = make();
    showPlaces(box, items, data, { date: at("2027-01-04T16:59"), preview });
    const drawer = box.querySelector(".storeMore"), clock = box.querySelector(".storeClock");
    assert.equal(clock.children[0].className, "storeStatus open");
    refreshPlaces(box, at("2027-01-04T17:00"));
    assert.equal(clock.children[0].className, preview ? "storeStatus open" : "storeStatus closed");
    assert.equal(box.querySelector(".storeMore"), drawer);
  }
});

test("open now keeps only places whose listed hours say open", () => {
  const items = mapItems(data);
  assert.deepEqual(items.map((i) => i.name), ["Open Door", "Quiet", "Page One", "Truck"]);
  assert.deepEqual(items[3].days, ["Mon", "Fri"]);
  const date = at("2027-01-04T12:00");
  assert.deepEqual(filterItems(items, { openOnly: true, date }).map((i) => i.name), ["Open Door", "Page One"]);
  assert.equal(filterItems(items, { date }).length, 4);
  const names = (group, openOnly) => filterItems(items, { group, openOnly, date }).map((i) => i.name);
  assert.deepEqual(names("food"), ["Open Door", "Quiet", "Truck"]);
  assert.deepEqual(names("shops"), ["Page One"]);
  assert.deepEqual(names("food", true), ["Open Door"]);
  // Filed permit text never makes a place open.
  assert.equal(evaluateHours(items[1].spec, date).state, "unknown");
});

test("the card leads with the essentials and keeps every source in its drawer", () => {
  const [place, quiet, shop, truck] = mapItems(data);
  const card = cardFor(place, data, at("2027-01-04T12:00"));
  assert.deepEqual([card.kicker, card.title, card.label, card.today.text, card.address],
    ["Bakery", "Open Door", "Open until 5:00 PM", "9:00 AM to 5:00 PM", "5 Main St"]);
  assert.deepEqual(card.pills, [], "an unsafe website is never linked");
  assert.deepEqual(card.more.sections.map((s) => s.title), ["Filed with the permit, unverified"]);
  assert.deepEqual(card.more.rows, [["Hours from", "OpenStreetMap"], ["City permit", "Bakery, ID 1"], ["Issued", "2026-06-01"]]);
  assert.deepEqual(card.more.links.map((l) => l[0]), ["City permit record", "City dataset", "OpenStreetMap listing"]);
  assert.ok(card.more.links[0][1].startsWith("https://data.cambridgema.gov/resource/iect-ma2e.json?id=1&"));
  assert.match(card.more.footer, /Sources read 2026-12-25.*OpenStreetMap contributors, ODbL/);
  assert.match(card.more.note, /does not show the business is open today/);
  const unlisted = cardFor(quiet, data, at("2027-01-04T12:00"));
  assert.deepEqual([unlisted.label, unlisted.today, unlisted.more.week], ["Hours not listed", null, null]);

  const book = cardFor(shop, data, at("2027-01-04T12:00"));
  assert.deepEqual(book.pills, [["Website", "https://example.org/"]]);
  assert.deepEqual(book.more.links, [["OpenStreetMap listing", "https://www.openstreetmap.org/node/9"]]);
  assert.deepEqual(book.more.sections, [{ title: "Holidays and exceptions, as listed", lines: ["PH off"] }]);
  assert.deepEqual(book.more.rows[0], ["Hours from", "OpenStreetMap, checked 2026-05-01"]);
  assert.match(book.more.note, /No City record/);
  assert.ok(!JSON.stringify(book).includes("City permit"));

  const van = cardFor(truck, data, at("2027-01-04T12:00"));
  assert.equal(van.label, "Permit lists Mon, Fri");
  assert.equal(van.more.sections[0].lines.length, 3);
});

test("no card or key has a colored side stripe", async () => {
  for (const file of ["../baseline.html", "./walk.html"]) {
    const page = await readFile(new URL(file, import.meta.url), "utf8");
    const rules = page.split("\n").filter((line) => /^\s*[^{]*(\.store|#shop)/.test(line));
    assert.ok(rules.length > 20, file);
    assert.ok(rules.every((line) => !/border-(left|right)(?!-)/.test(line)), file);
  }
});

test("icons that would overlap give way to dots, the first in line keeps its icon", () => {
  const spots = [[0, 0], [5, 0], [30, 0], [31, 31], [-4, -4]].map((at) => ({ at }));
  assert.deepEqual([...spread(spots, 10)].map((g) => g.at), [[0, 0], [30, 0], [31, 31]]);
  assert.equal(spread(spots, 1).size, 5);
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
  assert.deepEqual(signs.map((s) => s.items.map((i) => i.name)), [["Open Door", "Quiet"], ["Page One"], ["Truck"]]);
  const lost = { ...items[0], key: "x", row: null };
  assert.equal(placeSigns([lost], byRow, () => [0, 0], () => true).length, 0);
  assert.equal(onSchedule(items[3], at("2027-01-08T12:00")), true);
  assert.equal(onSchedule(items[3], at("2027-01-09T12:00")), false);
  const text = signText(signs[0].items, at("2027-01-04T12:00"));
  assert.deepEqual([text.name, text.category, text.more, text.state, text.status],
    ["Open Door", "cafe", 1, "open", "Open until 5:00 PM"]);
});

test("the published record draws against the actual walk rows", async () => {
  const published = JSON.parse(await readFile(new URL("../data/storefronts.json", import.meta.url), "utf8"));
  const items = mapItems(published);
  assert.ok(items.length > 800);
  const date = at("2027-01-06T12:30");
  const open = filterItems(items, { openOnly: true, date });
  assert.ok(open.length > 100 && open.length < items.length);
  assert.ok(open.every((i) => i.source === "osm" || (!i.truck && i.record.osm)));
  for (const i of items) assert.ok(CATEGORIES[i.category] && i.label, i.name);
  for (const key of Object.keys(CATEGORIES)) assert.ok(items.some((i) => i.category === key), key);
  for (const group of Object.keys(GROUPS)) assert.ok(filterItems(items, { group }).length > 100, group);
  // Nearly every listed value can be read.
  const listed = [...published.places, ...published.listings].filter((p) => p.opening_hours);
  const read = listed.filter((p) => parseHours(p.opening_hours));
  assert.ok(read.length / listed.length > 0.95, read.length + " of " + listed.length);
  for (const item of items) assert.ok(["open", "closed", "unknown"].includes(cardFor(item, published, date).state));
});
