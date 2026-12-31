import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { gunzipSync } from "node:zlib";
import { createNavigator } from "./navigation.mjs";
import { nearbyJunction } from "./walk-map-location.mjs";

const streets = [
  ["Main St", [-1200, 0, 0, 0]],
  ["Main St", [0, 0, 1200, 0]],
  ["Main St", [1200, 0, 3000, 0]],
  ["Third St", [0, 0, 0, 1000]],
  ["Fourth St", [1200, 0, 1200, 1000]],
  ["An unconnected crossing", [-400, -500, -400, 500]],
];
const nav = createNavigator(streets);

test("the closest connected cross street is the same in either travel direction", () => {
  const at = nav.nearest(-80, 0, { dx: 1, dy: 0 });
  const reversed = { ...at, dir: -at.dir };
  const third = { name: "Third St", x: 0, y: 0 };
  assert.deepEqual(nearbyJunction(nav, at, "Main St", 300), third);
  assert.deepEqual(nearbyJunction(nav, reversed, "Main St", 300), third);
});

test("it shows no cross street past the map's reach or at an unconnected crossing", () => {
  const at = nav.nearest(-80, 0, { dx: 1, dy: 0 });
  assert.equal(nearbyJunction(nav, at, "Main St", 70), null);
  const crossing = nav.nearest(-44, 0, { dx: 1, dy: 0 });
  assert.equal(nearbyJunction(nav, crossing, "Main St", 30), null);
});

test("the next junction becomes relevant as the viewer walks toward it", () => {
  const at = nav.nearest(100, 0, { dx: 1, dy: 0 });
  assert.deepEqual(nearbyJunction(nav, at, "Main St", 300), {
    name: "Fourth St", x: 120, y: 0,
  });
});

test("a sharp connected branch can be labeled without becoming a turn option", () => {
  const nav = createNavigator([
    ["Main St", [-800, 0, 0, 0], false, "west", "junction"],
    ["Main St", [0, 0, 800, 0], false, "junction", "east"],
    ["Side St", [0, 0, -600, 120], false, "junction", "side"],
    ["Overpass", [0, 0, 0, 1000], true, "different-level", "north"],
  ]);
  const west = nav.nearest(-10, 0), east = nav.nearest(10, 0);
  assert.deepEqual(nav.turns({ ...west, dir: 1 }), []);
  assert.deepEqual(nav.turns({ ...east, dir: -1 }).map((option) => option.name), ["Main St", "Side St"]);
  for (const at of [west, east]) {
    for (const dir of [-1, 1]) {
      assert.deepEqual(nearbyJunction(nav, { ...at, dir }, "Main St", 10), {
        name: "Side St", x: 0, y: 0,
      });
    }
  }
  assert.equal(nearbyJunction(nav, west, "Main St", 9), null);
});

test("Hampshire St shows its connected Webster Ave junction before the farther avenue", () => {
  const { paths } = JSON.parse(gunzipSync(readFileSync(new URL("../walk/streets.json.gz", import.meta.url))));
  const nav = createNavigator(paths);
  const at = nav.nearest(5320, -4046);
  assert.equal(nav.sample(at).name, "Hampshire St");
  assert.deepEqual(nearbyJunction(nav, at, "Hampshire St", 260), {
    name: "Webster Ave", x: 5326.4, y: -4053.4,
  });
  assert.equal(nearbyJunction(nav, at, "Hampshire St", 9), null);
  assert(nav.turns({ ...at, dir: -1 }, { maxAhead: 10 }).every((option) => option.name !== "Webster Ave"));
});

test("accepting a preview hides the neighborhood card before drawing without a HUD refresh", () => {
  const source = readFileSync(new URL("./walk.js", import.meta.url), "utf8");
  const declaration = (name) => source.match(new RegExp(`^function ${name}\\([^\n]*\\) \\{[\\s\\S]*?\n\\}`, "m"))?.[0];
  const previewTrip = declaration("previewTrip");
  assert.ok(previewTrip);

  const streetCard = { hidden: false };
  const map = { toggleAttribute: (name, enabled) => { map[name] = enabled; } };
  const draws = [];
  const state = {
    $: (id) => ({ map, mapLocation: streetCard })[id],
    tripMap: { draw: () => draws.push({ hidden: streetCard.hidden, route: state.planned }) },
    planned: null,
    lastUI: 123,
    dirty: false,
  };
  const preview = runInNewContext(
    [previewTrip, declaration("drawTripPreview"), "previewTrip"].join("\n"), state,
  );

  const first = { legs: [] }, replacement = { legs: [{ points: [] }] };
  preview(first);
  preview(replacement);
  assert.equal(map["data-route"], true);
  assert.deepEqual(draws, [
    { hidden: true, route: first },
    { hidden: true, route: replacement },
  ]);
  assert.equal(state.dirty, false);

  preview(null);
  assert.equal(map["data-route"], false);
  assert.equal(draws.length, 2);
  assert.equal(state.lastUI, 0);
  assert.equal(state.dirty, true);
});
