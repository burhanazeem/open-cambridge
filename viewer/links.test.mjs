import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { createSearch } from "./addresses.mjs";
import { layerValue, setLayer, bikeLink, linkedBuilding, lotLink, pointViewLink, searchedBuilding, searchTarget, viewLink, walkSettings, watchWalkLinks } from "./links.mjs";

const read = (name) => JSON.parse(gunzipSync(readFileSync(new URL("../walk/" + name, import.meta.url))));
const { P, B } = read("sites.dat");
const search = createSearch(P, read("addresses.json.gz"));
const byRow = new Map(B.map((b) => [b[4], b]));
const street = { roof: false, plain: false };

test("a searched address keeps its building in the link before its card opens", () => {
  // 16 Everett St shares a large lot whose main building is far away.
  const [hit] = search("16 Everett St");
  const matched = searchedBuilding(B, hit);
  const link = lotLink(hit.lot, P[hit.lot][2], street, null, matched);
  assert.equal(link, "#F_759365_2962999~row-17010");
  const [loc, ...modes] = link.slice(1).split("~");
  assert.equal(linkedBuilding(modes, byRow, P.findIndex((p) => p[2] === loc)).building, matched);
});

test("search distinguishes the two houses on each shared permit lot", () => {
  for (const [name, loc, first, second] of [
    ["Thingvalla Ave", "F_750059_2962228", [8, 18018], [10, 18019]],
    ["Hubbard Ave", "F_757225_2966862", [13, 18122], [11, 18123]],
  ]) {
    for (const [number, row] of [first, second]) {
      const [hit] = search(number + " " + name);
      const b = searchedBuilding(B, hit);
      assert.equal(b, byRow.get(row));
      assert.equal(P[hit.lot][2], loc);
      assert.equal(lotLink(hit.lot, loc, street, b, b), "#" + loc + "~row-" + row);
      assert.equal(searchedBuilding([b], { ...hit, lot: hit.lot + 1 }), undefined);
    }
  }
});

test("6 Holworthy Terrace follows its one building across the lot line without moving the address", () => {
  for (const [number, lot, row] of [[4,8793,18126], [6,8793,18126], [8,10897,18125]]) {
    const [hit] = search(number + " Holworthy Ter");
    const original = { ...hit };
    const target = searchTarget(B, P, hit);
    assert.equal(target.lot, lot);
    assert.equal(target.building, byRow.get(row));
    const link = lotLink(lot, P[lot][2], street, null, target.building);
    assert.equal(link, "#" + P[lot][2] + "~row-" + row);
    assert.equal(linkedBuilding(link.split("~").slice(1), byRow, lot).building, target.building);
    assert.deepEqual(hit, original);
  }
  const [hit] = search("6 Holworthy Ter");
  assert.equal(P[hit.lot][1], "254-68");
  assert.equal(searchedBuilding(B,hit), undefined);
  assert.equal(linkedBuilding(["row-18126"], byRow, hit.lot).building, undefined);

  const b = byRow.get(18126);
  const original = (rows, lots, result) =>
    assert.deepEqual(searchTarget(rows, lots, result),
      { lot: result.lot, building: searchedBuilding(rows, result) });
  for (const changes of [{ label: "6-A Holworthy Ter" }, { label: "8 Holworthy Ter" },
    { building: null }, { building: "279-41" }, { lot: 8793 }, { lot: -1 }, { point: [1,2] }])
    original(B, P, { ...hit, ...changes });
  for (const changes of [{ 0: "279-34" }, { 2: "OUTBLDG" }, { 4: 18127 },
    { 5: [[8793,100]] }, { 5: [[8793,96.6252],[10896,3.3748]] }, { 5: [[8793,90],[10897,10]] }])
    original([Object.assign([...b], changes)], P, hit);
  original([], P, hit);
  original([b, Object.assign([...b], { 4: 18127 })], P, hit);
  for (const i of [8793,10897]) original(B, P.with(i, P[i].with(2, "other")), hit);
  const [parcel] = createSearch(P)("6 Holworthy Ter");
  original(B, P, parcel);
});

test("an open card comes before the searched building, and only on the same lot", () => {
  const [hit] = search("16 Everett St");
  const matched = searchedBuilding(B, hit);
  const other = B.find((b) => b[2] === "BLDG" && b[5][0]?.[0] === hit.lot && b !== matched);
  const away = B.find((b) => b[2] === "BLDG" && b[5][0]?.[0] !== undefined && b[5][0][0] !== hit.lot);
  const link = (...buildings) => lotLink(hit.lot, "F", street, ...buildings);
  assert.equal(link(other, matched), "#F~row-" + other[4]);
  assert.equal(link(away, matched), "#F~row-17010");
  assert.equal(link(null, null), "#F");
  assert.equal(lotLink(hit.lot, "F", { roof: true, plain: true }, matched), "#F~roof~geometry~row-17010");
  assert.equal(linkedBuilding(["row-" + away[4]], byRow, hit.lot).building, undefined);
});

test("a selected outbuilding keeps its own row without becoming the address search result", () => {
  const yard=byRow.get(121), lot=yard[5][0][0], site=P[lot][2];
  const main=byRow.get(3788);
  assert.equal(yard[2],"OUTBLDG");
  assert.equal(site,"F_762297_2955844");
  assert.equal(searchedBuilding([yard],{building:yard[0],lot}),undefined);
  assert.equal(searchedBuilding([yard,main],{building:main[0],lot}),main);
  const link=lotLink(lot,site,{roof:true,plain:true},yard,main);
  assert.equal(link,"#F_762297_2955844~roof~geometry~row-121");
  const modes=link.split("~").slice(1);
  assert.equal(linkedBuilding(modes,byRow,lot).building,yard);
  assert.equal(linkedBuilding(modes,byRow,lot+1).building,undefined);
  for (const links of [[[lot,93]],[[lot,98],[lot+1,2]],[]]) {
    const apart=Object.assign([],yard,{5:links});
    assert.equal(lotLink(lot,site,street,apart,main),"#"+site+"~row-3788");
    assert.equal(linkedBuilding(modes,new Map([[121,apart]]),lot).building,undefined);
  }
});

test("a point without a parcel keeps roof and geometry modes without a building row", () => {
  assert.equal(viewLink("point=-389,456", { roof: true, plain: true }), "#point=-389,456~roof~geometry");
  assert.equal(viewLink("point=-389,456", street), "#point=-389,456");
  assert.equal(pointViewLink("#point=-389,456~roof", street), "#point=-389,456");
  assert.equal(pointViewLink("#place=river", street), null);
  assert.equal(pointViewLink("#district=one-kendall~geometry", street), "#district=one-kendall");
  assert.equal(pointViewLink("#district=chapel", { roof: true, plain: true }), "#district=chapel~roof~geometry");
});

test("Riverbend preserves a cycling opt-out and both display modes across reload and history", () => {
  const start = new URL("https://example.org/walk.html?memorial=0#riverbend");
  const rides = url => walkSettings(url.searchParams, url.hash).bike;
  assert.equal(rides(start), true);
  const off = bikeLink(start.href, false);
  off.hash = pointViewLink(off.hash, { roof: true, plain: true });
  assert.equal(off.hash, "#riverbend~roof~geometry");
  assert.equal(off.search, "?memorial=0&bike=0");
  assert.equal(rides(new URL(off.href)), false);
  assert.equal(pointViewLink(off.hash, street), "#riverbend");
  assert.equal(rides(bikeLink(off.href, true)), true);
  const win = new EventTarget(), visits = [];
  watchWalkLinks(win, params => visits.push(walkSettings(params, win.location.hash).bike));
  for (const url of [start, off, start]) {
    win.location = url;
    win.dispatchEvent(new Event("popstate"));
  }
  assert.deepEqual(visits, [true, false, true]);
  off.hash = "#place=river";
  assert.equal(bikeLink(off.href, false).search, "?memorial=0");
});

test("Walk restores cycling mode and loads the destination once per history entry", () => {
  const win = new EventTarget(), visits = [];
  watchWalkLinks(win, (params) => visits.push([win.location.hash, walkSettings(params).bike]));
  win.location = new URL("https://example.org/walk.html?light=day#F_766939_2960510");
  win.dispatchEvent(new Event("popstate"));
  win.location = new URL("https://example.org/walk.html?bike=1#street=central");
  win.dispatchEvent(new Event("popstate"));
  const hash = () => win.dispatchEvent(Object.assign(new Event("hashchange"), { newURL: win.location.href }));
  hash();
  win.location.hash = "#place=central";
  hash();
  assert.deepEqual(visits, [["#F_766939_2960510", false], ["#street=central", true], ["#place=central", true]]);
});

test("returning to a plain Walk link resets the lighting, finishes, speed and cycling", () => {
  const settings = (search) => walkSettings(new URLSearchParams(search));
  assert.deepEqual(settings("bike=1&light=golden&pace=stroll&memorial=0&avenue=0&districts=0&surfaces=basic&stops=1&grade=off&textures=0"), {
    bike: true, light: "golden", pace: "stroll", memorial: false, avenue: false, districts: false, textured: false, stopSigns: true, grade: false, textures: false,
  });
  assert.deepEqual(settings(""), {
    bike: false, light: "springAfterRain", pace: 1, memorial: true, avenue: true, districts: true, textured: true, stopSigns: true, grade: true, textures: true,
  });
});

test("Walk starts with street layers on and preserves explicit switches and simulation times", () => {
  const query = new URLSearchParams();
  for (const name of ["stops", "cars", "parked", "riders", "art"]) {
    assert.equal(layerValue(query, name), "1");
    setLayer(query, name, "1");
    assert.equal(query.has(name), false);
    setLayer(query, name, "0");
    assert.equal(layerValue(new URLSearchParams(query.toString()), name), "0");
    setLayer(query, name, "1");
    assert.equal(layerValue(query, name), "1");
  }
  assert.equal(query.toString(), "");
  // Live feeds wait to be asked for, and switching one off again leaves a plain link.
  for (const name of ["trains", "buses", "bikes", "xray", "construction", "gj", "shops"]) {
    assert.equal(layerValue(query, name), "0");
    setLayer(query, name, "1");
    assert.equal(query.get(name), "1");
    setLayer(query, name, "0");
    assert.equal(query.has(name), false);
  }
  for (const [name, time] of [["cars", "weekday-780"], ["riders", "9-tuesday-495"]]) {
    setLayer(query, name, time);
    assert.equal(layerValue(query, name), time);
  }
});

test("STOP signs default on, independent of street surfaces and the camera", () => {
  for (const camera of ["", "#crossing=ash", "#crossing=berkshire~roof", "#riverbend"]) {
    for (const surface of ["", "surfaces=basic"]) {
      for (const flag of ["", "0", "true", "1"]) {
        const query = new URLSearchParams(surface);
        if (flag) query.set("stops", flag);
        const settings = walkSettings(query, camera);
        assert.equal(settings.stopSigns, !flag || flag === "1");
        assert.equal(settings.textured, !surface);
      }
    }
  }
});

test("Walk preloads exactly the city files the bundle fetches, with the same cache keys", async (t) => {
  const { readCity } = await import("./context.js");
  const { createHash } = await import("node:crypto");
  const bytes = name => readFileSync(new URL("../" + name, import.meta.url));
  const version = createHash("sha256").update(bytes("walk/compact/sites.json.gz")).digest("hex").slice(0, 12);
  const requested = [];
  t.mock.method(globalThis, "fetch", async url => {
    requested.push(url.replace("@@SITES_MAP@@", version));
    return Response.json({ paths: [], P: [], B: [] });
  });
  await readCity();
  const html = bytes("walk.html").toString();
  const hints = html.match(/<link\b[^>]*rel="preload"[^>]*as="fetch"[^>]*>/g) || [];
  for (const hint of hints) assert.match(hint, /\bcrossorigin\b/);
  const preloads = hints.map(hint => hint.match(/href="([^"]+)"/)[1]);
  assert.deepEqual(preloads.sort(), requested.sort());
  // The opening scripts only. A pack may name these files too.
  const bundle = Buffer.concat([bytes("walk/app.js"), bytes("walk/packs/core.js")]);
  for (const url of preloads) assert.ok(bundle.includes(url), url);
  for (const worker of ["walk/tree-worker.js", "walk/building-worker.js", "walk/stata-worker.js", "walk/finish-worker.js", "walk/ground-worker.js"]) {
    const key = createHash("sha256").update(bytes(worker)).digest("hex").slice(0, 12);
    assert.ok(bundle.includes(worker + "?v=" + key), "Walk loads the matching " + worker);
  }
});
