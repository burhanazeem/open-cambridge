import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { Group } from "three";
import { addPilot, buildPilot, cityShapes, mountPilot, photographed, pilotTransfers, selectPilot, walkPilot } from "./pilot.js";
import { dispose } from "./dispose.js";

function transferPilot(selected) {
  const batches = buildPilot(structuredClone(selected));
  const transfer = pilotTransfers(batches);
  const received = structuredClone(batches, { transfer });
  assert.ok(transfer.every(b => b.byteLength === 0));
  return received;
}

test("a returning block reuses the painted maps but owns its reflections and number plates", (t) => {
  const noop = () => {};
  const numbers = [];
  const ctx = {
    createLinearGradient: () => ({ addColorStop: noop }),
    getImageData: () => ({ data: new Uint8ClampedArray(4) }),
    fillRect: noop, putImageData: noop, beginPath: noop, arc: noop, fill: noop,
    fillText: n => numbers.push(n),
  };
  const sizes = [];
  globalThis.document = { createElement: () => ({
    getContext() {
      sizes.push([this.width, this.height]);
      return ctx;
    },
  }) };
  t.after(() => { delete globalThis.document; });
  const first = new Group(), second = new Group();
  let glass;
  const ids = addPilot(first, 5855, -2447, 485, mat => { glass = mat; });
  const materials = new Set(first.children.map(mesh => mesh.material));
  const shared = new Set([...materials].filter(m => m.userData.sharedMap && m.map).map(m => m.map));
  const plates = [...materials].filter(m => m.map && !m.userData.sharedMap).map(m => m.map);
  assert.ok(shared.has(glass.map));
  assert.ok(plates.length);
  const released = new Set();
  for (const obj of [...shared, ...plates, glass]) obj.addEventListener("dispose", () => released.add(obj));
  dispose(first);
  assert.deepEqual(released, new Set([...plates, glass]));
  const paints = sizes.length;
  const labels = numbers.splice(0);
  const batches = transferPilot(selectPilot(5855, -2447, 485));
  assert.equal(sizes.length, paints, "building geometry never paints textures");
  const again = mountPilot(second, batches, mat => {
    assert.notEqual(mat, glass);
    assert.equal(mat.map, glass.map);
  });
  assert.deepEqual(again, ids);
  assert.deepEqual(numbers, labels);
  assert.equal(labels.length, plates.length);
  assert.deepEqual(sizes.slice(paints), plates.map(() => [128, 40]));
  for (const { material } of second.children)
    if (material.userData.sharedMap && material.map) assert.ok(shared.has(material.map));
  dispose(second);
});

test("transferred pilot batches preserve site exclusions, draw order, attributes and bounds", () => {
  const at = [5855, -2447, 85];
  const omit = new Set(["435-17", "404-3"]);
  const inline = new Group(), worker = new Group();
  const original = addPilot(inline, ...at, undefined, omit);
  const sites = selectPilot(...at, omit);
  assert.deepEqual(sites.map(b => b.id), ["435-23", "435-10", "435-1"]);
  const batches = transferPilot(sites);
  const transferred = new Set(pilotTransfers(batches));
  let glass;
  const ids = mountPilot(worker, batches, mat => { glass = mat; });
  assert.deepEqual([...ids], [...original]);
  assert.equal(worker.children.length, inline.children.length);
  const walls = worker.children.filter(mesh => mesh.geometry.attributes.wallInfo);
  assert.ok(walls.length);
  for (const {geometry: {attributes: a}} of walls) {
    assert.equal(a.wallInfo.count, a.position.count);
    assert.ok(a.wallInfo.getX(0) > 0);
  }
  const glassPanes = worker.children.filter(mesh => mesh.userData.pilotGlass);
  assert.ok(glassPanes.length);
  for (const {geometry: {attributes: a}} of glassPanes) {
    assert.equal(a.room.count, a.position.count);
    assert.equal(a.pane.count, a.position.count);
    assert.ok(a.room.array.every(Number.isFinite) && a.pane.array.every(Number.isFinite));
  }
  for (const [i, mesh] of worker.children.entries()) {
    const before = inline.children[i];
    assert.equal(mesh.name, before.name);
    assert.deepEqual(mesh.userData, before.userData);
    assert.equal(mesh.receiveShadow, true);
    assert.equal(mesh.castShadow, before.castShadow);
    assert.equal(mesh.userData.pilotGlass, mesh.material === glass);
    assert.deepEqual(mesh.geometry.boundingSphere, before.geometry.boundingSphere);
    const attrs = g => [...Object.values(g.attributes), g.index];
    const expected = attrs(before.geometry);
    for (const [j, attr] of attrs(mesh.geometry).entries()) {
      assert.equal(attr.constructor, expected[j].constructor);
      assert.equal(attr.itemSize, expected[j].itemSize);
      assert.deepEqual(attr.array, expected[j].array);
      assert.ok(transferred.delete(attr.array.buffer), "attribute reuses the transferred buffer");
    }
  }
  assert.equal(transferred.size, 0);
  dispose(inline);
  dispose(worker);
});

test("an empty pilot selection leaves the scene and glass alone", () => {
  const scene = new Group();
  const batches = transferPilot(selectPilot(0, 0, 0));
  assert.deepEqual(mountPilot(scene, batches, assert.fail), new Set());
  assert.equal(scene.children.length, 0);
});

test("a retained stepped pilot keeps its wings on the approach, respecting explicit omissions", () => {
  const id = "266-18", keep = new Set([id]);
  const matching = omit => selectPilot(-371.65, -434.26, 640, omit, keep).filter(s => s.id === id);
  assert.equal(selectPilot(-371.65, -434.26, 640).some(s => s.id === id), false);
  assert.equal(matching(null).length, 1);
  assert.deepEqual(matching(keep), []);
});

test("background sites yield to a registered City mesh, featured studies and ambiguous IDs do not", () => {
  const { B } = JSON.parse(gunzipSync(readFileSync(new URL("../walk/sites.dat", import.meta.url))));
  const byId = new Map();
  for (const b of B) byId.set(b[0], byId.has(b[0]) ? null : b);
  const all = selectPilot(0, 0, Infinity), meshed = cityShapes(byId);
  // 77 background sites, and the Baldwin School, which has its own model.
  assert.deepEqual([...photographed], ["214-12"]);
  assert.equal(meshed.size, 78);
  for (const site of all) {
    const expected = (!site.main || photographed.has(site.id)) && !!byId.get(site.id)?.[6];
    assert.equal(meshed.has(site.id), expected, site.id);
    if (expected && !site.main) assert.equal(site.faces.length, 0, "an authored roof is never replaced");
  }
  // 31 Mellen St has a pitched roof in the City model and none in the study.
  assert.ok(meshed.has("226-29"));
  const { at: [x, z] } = all.find(site => site.id === "226-29");
  assert.ok(!selectPilot(x, -z, 485, meshed, meshed).some(site => meshed.has(site.id)));
  assert.equal(cityShapes(new Map([["226-29", null]])).size, 0, "a repeated ID keeps its drawing");
  const unmatched = byId.get("226-29").slice();
  unmatched[6] = null;
  assert.equal(cityShapes(new Map([["226-29", unmatched]])).size, 0, "no mesh keeps the outline");
});

function outline(id, left, bottom, right, top, height) {
  const ring = [left, bottom, right, bottom, right, top, left, top].map(v => v * 10);
  return Object.assign([id, height, "BLDG", [[ring]]], { box: [left, bottom, right, top] });
}

test("Walk dresses only unambiguous building outlines left to the street study", () => {
  const site = selectPilot(0, 0, Infinity).find(s => s.id === "206-13");
  const b = outline(site.id, 0, 0, 30, 40, 50);
  for (const record of [null, undefined, ["other", 50, "BLDG"], [site.id, 50, "OUTBLDG"],
    [site.id, 50, "OVHD-WALKWAY"], [site.id, 50, "BLDG", [], 0, [], [1]]]) {
    assert.equal(walkPilot(site, record, []), site);
  }
  for (const original of [{ ...site, main: true }, { ...site, faces: [[0, 1, 2]] }, { ...site, h: 9 }]) {
    assert.equal(walkPilot(original, b, []), original);
  }
  const copy = structuredClone(site);
  const active = walkPilot(site, b, [b]);
  const street = buildPilot([site]), made = transferPilot([active]);
  assert.deepEqual(site, copy);
  assert.deepEqual(made, buildPilot([active]));
  for (const batch of street) assert.deepEqual(made.find(q => q.key === batch.key), batch);
  assert.ok(made.some(q => q.key === "glass" && q.ind.length));
});

test("windows wrap all four walls, respect party walls and clear the roof of a low wing", () => {
  const site = {
    id: "test", main: false, i: 77, at: [0, 0, 0], x: 210, d: 36, h: 60, stories: 5,
    limit: [-24, -18, 24, 18], porch: [], brick: true, faces: [],
    bld: [[[-24, -18], [24, -18], [24, 18], [-24, 18]]],
  };
  const b = outline(site.id, -24, -18, 24, 18, 60);
  function panes(...other) {
    const active = walkPilot(site, b, [b, ...other]);
    const glass = transferPilot([active]).find(q => q.key === "glass");
    assert.ok(glass.pos.every(Number.isFinite));
    const result = [];
    for (let i = 0; i < glass.pos.length; i += 12) {
      const [x, sill, z] = glass.pos.subarray(i, i + 3);
      assert.ok(sill > 0 && glass.pos[i + 7] < site.h);
      result.push({ side: x > 24 ? "east" : x < -24 ? "west" : z < -18 ? "north" : "south", sill });
    }
    return result;
  }
  const open = panes();
  assert.deepEqual(new Set(open.map(p => p.side)), new Set(["east", "west", "north", "south"]));
  const wing = outline("wing", 24, -20, 45, 20, 25);
  const clear = open.filter(p => p.side !== "east" || p.sill >= 25);
  assert.ok(clear.length < open.length && clear.some(p => p.side === "east"));
  assert.deepEqual(panes(wing), clear);
  wing[6] = [0, 0, 0, 0, 70];
  assert.deepEqual(panes(wing), open.filter(p => p.side !== "east"));
  wing[3][0].push(outline("court", 24.1, -19, 44, 19, 0)[3][0][0]);
  assert.deepEqual(panes(wing), open);
});
