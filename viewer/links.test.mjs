import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { createSearch } from "./addresses.mjs";
import { linkedBuilding, lotLink, searchedBuilding, viewLink, walkSettings, watchWalkLinks } from "./links.mjs";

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

test("a point without a parcel keeps roof and geometry modes without a building row", () => {
  assert.equal(viewLink("point=-389,456", { roof: true, plain: true }), "#point=-389,456~roof~geometry");
  assert.equal(viewLink("point=-389,456", street), "#point=-389,456");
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
  assert.deepEqual(settings("bike=1&light=golden&pace=stroll&avenue=0&surfaces=basic&grade=off&textures=0"), {
    bike: true, light: "golden", pace: "stroll", avenue: false, textured: false, grade: false, textures: false,
  });
  assert.deepEqual(settings(""), {
    bike: false, light: "springAfterRain", pace: 1, avenue: true, textured: true, grade: true, textures: true,
  });
});

test("Walk preloads exactly the city files the bundle fetches, with the same cache keys", async (t) => {
  const { readCity } = await import("./context.js");
  const { createHash } = await import("node:crypto");
  const bytes = name => readFileSync(new URL("../" + name, import.meta.url));
  const version = createHash("sha256").update(bytes("walk/sites.dat")).digest("hex").slice(0, 12);
  const requested = [];
  t.mock.method(globalThis, "fetch", async url => {
    requested.push(url.replace("@@SITES@@", version));
    return Response.json({ paths: [], P: [], B: [] });
  });
  await readCity();
  const html = bytes("walk.html").toString();
  const hints = html.match(/<link\b[^>]*rel="preload"[^>]*as="fetch"[^>]*>/g) || [];
  for (const hint of hints) assert.match(hint, /\bcrossorigin\b/);
  const preloads = hints.map(hint => hint.match(/href="([^"]+)"/)[1]);
  assert.deepEqual(preloads.sort(), requested.sort());
  const bundle = bytes("walk/app.js");
  for (const url of preloads) assert.ok(bundle.includes(url), url);
  const worker = "walk/tree-worker.js";
  const key = createHash("sha256").update(bytes(worker)).digest("hex").slice(0, 12);
  assert.ok(bundle.includes(worker + "?v=" + key), "Walk loads the matching geometry worker");
});
