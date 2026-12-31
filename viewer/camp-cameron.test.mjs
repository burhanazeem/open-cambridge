import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import * as T from "three";
import { bridgeBarriers } from "./bridge-barriers.mjs";
import { readCity } from "./context.js";
import { createWalls } from "./roam.mjs";
import { createTerrain } from "./terrain.js";
import { bricks, buttons, campCameron, circle, hatch, horn, nearCampCameron, place, site } from "./camp-cameron.mjs";

const root = new URL("../", import.meta.url);
globalThis.fetch = async (p) => new Response(readFileSync(new URL(String(p).split("?")[0], root)));
const { B, water } = await readCity();
const terrain = createTerrain(JSON.parse(readFileSync(new URL("data/terrain.json", root))), water);
terrain.enabled = true;
const { footpaths } = JSON.parse(gunzipSync(readFileSync(new URL("walk/streets.json.gz", root))));
const g = new T.Group();
campCameron(g, site.x, site.y, terrain, footpaths);

test("the artwork is finite, near the ground and only drawn nearby", () => {
  assert.equal(g.children.length, 11);
  for (const m of g.children) {
    const box = new T.Box3().setFromObject(m), floor = terrain.elevationAt(site.x, site.y);
    for (const v of [...box.min, ...box.max]) assert.ok(Number.isFinite(v), m.name);
    assert.ok(box.min.y > floor - 0.5 && box.max.y < floor + 5.2, m.name);
  }
  const far = new T.Group();
  campCameron(far, site.x + 2000, site.y, terrain, footpaths);
  assert.equal(far.children.length, 0);
  assert.ok(nearCampCameron(site.x, site.y));
});

test("hatches and bricks stay on the City footpath, clear of buildings", () => {
  const path = footpaths[circle.footpath][0], inside = (x, y) => {
    let hit = false;
    for (let i = 0, j = path.length - 2; i < path.length; j = i, i += 2) {
      const [a, b, c, d] = [path[i] / 10, path[i + 1] / 10, path[j] / 10, path[j + 1] / 10];
      if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) hit = !hit;
    }
    return hit;
  };
  const walls = createWalls(B.filter(({ box: [l, s, r, n] }) => r > -5100 && l < -4780 && n > 7050 && s < 7350));
  for (const u of [-hatch.far, hatch.far]) for (const v of [-hatch.north, hatch.north]) {
    assert.ok(inside(...place(u, v)), `${u} ${v}`);
    assert.ok(!walls.inside(...place(u, v)));
  }
  for (const [x, y] of bricks(path)) {
    assert.ok(inside(site.x + (x - site.x) * 0.995, site.y + (y - site.y) * 0.995));
    assert.ok(Math.hypot(x - circle.x, y - circle.y) < circle.radius + 0.01);
  }
});

test("the horn faces the chaise and the padding alternates two and three buttons", () => {
  assert.ok(horn.neck[0] < horn.rim[0] && horn.rim[0] < 0);
  assert.ok(horn.rim[1] > horn.neck[1]);
  const rows = Map.groupBy(buttons, ([t]) => t);
  assert.deepEqual([...rows.values()].map((r) => r.length), [2, 3, 2, 3, 2, 3, 2, 3]);
});

test("people walk between the pieces and around them", () => {
  const barriers = bridgeBarriers(terrain, g), feet = terrain.elevationAt(site.x, site.y);
  for (const i of [-1, 1]) {
    const from = place(i * 5.4, -6), end = barriers.move(...from, place(i * 5.4, 8), feet);
    assert.ok(end[1] < place(i * 5.4, 0.7)[1], String(end));
    assert.ok(!barriers.vault(...end, feet, [0, 1]));
  }
  const through = barriers.move(...place(0, -8), place(0, 7), feet);
  assert.ok(Math.hypot(through[0] - place(0, 7)[0], through[1] - place(0, 7)[1]) < 0.1);
});
