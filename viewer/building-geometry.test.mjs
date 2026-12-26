import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as T from "three";
import { buildShells, ROOF, WALL, BLANK } from "./building-geometry.mjs";
import { ensureTiles, hasModel, houses, shellInputs } from "./houses.js";
import { setCanvasFactory } from "./facades.js";
import { isAvenueStudy } from "./avenue.mjs";

function lot(row, x, height = 24) {
  const ring = [x, 0, x + 30, 0, x + 30, 20, x, 20].map(n => n * 10);
  const b = ["lot-" + row, height, "BLDG", [[ring]], row];
  b.box = [x, 0, x + 30, 20];
  return b;
}

function roundTrip({ houses, transfer }) {
  const output = buildShells(structuredClone(houses, { transfer }));
  assert.ok(transfer.every(buf => !buf.byteLength));
  const reply = [output.vertices.buffer, output.surfaces.buffer, output.eaves.buffer];
  const shells = structuredClone(output, { transfer: reply });
  assert.ok(reply.every(buf => !buf.byteLength));
  assert.equal(shells.vertices.length, shells.surfaces.length * 18);
  assert.equal(shells.eaves.length, shells.surfaces.length);
  return shells;
}

function compareMeshes(t, rows, shells, x = 0, y = 0) {
  const noop = () => {};
  const gradient = () => ({ addColorStop: noop });
  const pixels = () => ({ data: new Uint8ClampedArray(384 * 512 * 4) });
  const ctx = {
    createImageData: pixels, getImageData: pixels, putImageData: noop,
    createLinearGradient: gradient, createRadialGradient: gradient,
    save: noop, restore: noop, drawImage: noop, fillRect: noop, rect: noop, clip: noop,
    arc: noop, beginPath: noop, closePath: noop, moveTo: noop, lineTo: noop, fill: noop,
  };
  setCanvasFactory((width, height) => ({ width, height, getContext: () => ctx }));
  t.after(() => setCanvasFactory(null));
  const mats = {};
  for (const key of ["shingle", "boards", "brick", "solid", "glass"])
    mats[key] = { mat: new T.MeshLambertMaterial() };
  function draw(input, ready) {
    const group = new T.Group();
    houses(group, input, new Set(), mats, false, {}, x, y, null, null, ready);
    return group;
  }
  const reference = structuredClone(rows);
  const inline = draw(reference);
  const worker = draw(rows, shells);
  assert.deepEqual(rows, reference, "same window, shop and entry hints");
  assert.deepEqual(worker.userData.heightAdjustments, inline.userData.heightAdjustments);
  assert.equal(worker.children.length, inline.children.length);
  const owners = new Set();
  for (const [i, mesh] of worker.children.entries()) {
    const other = inline.children[i];
    assert.equal(mesh.name, other.name);
    assert.equal(mesh.material, other.material);
    assert.equal(mesh.castShadow, other.castShadow);
    assert.equal(mesh.receiveShadow, other.receiveShadow);
    assert.deepEqual(mesh.userData, other.userData);
    if (mesh.userData.rows) {
      const {wallInfo, position} = mesh.geometry.attributes;
      assert.equal(mesh.userData.rows.length * 3, position.count);
      assert.equal(wallInfo.count, position.count);
      assert.ok(wallInfo.array.every(Number.isFinite));
      for (const id of mesh.userData.rows) owners.add(id);
    }
    assert.deepEqual(mesh.instanceMatrix?.array, other.instanceMatrix?.array);
    assert.deepEqual(mesh.instanceColor?.array, other.instanceColor?.array);
    assert.deepEqual(mesh.geometry.index?.array, other.geometry.index?.array);
    assert.deepEqual(Object.keys(mesh.geometry.attributes), Object.keys(other.geometry.attributes));
    for (const [key, attr] of Object.entries(mesh.geometry.attributes)) {
      assert.equal(attr.itemSize, other.geometry.attributes[key].itemSize);
      assert.deepEqual(attr.array, other.geometry.attributes[key].array, key);
    }
  }
  assert.deepEqual(owners, new Set(rows.map(b => b[4])));
  return worker.userData.heightAdjustments;
}

test("entry-range buildings and special Avenue walls keep their original planes", () => {
  const entry = lot(90001, 249.9);
  entry.residential = true;
  const named = lot(17034, 600);
  named[0] = "584-1"; // This study can supply a height even beyond the façade range.
  const generic = Object.assign(lot(90002, 300), { address: "100 Massachusetts Ave", use: "Office" });
  const kiosk = lot(15272, 300);
  kiosk[0] = "999-3888";
  kiosk[2] = "OUTBLDG";
  const rows = [entry, named, generic, kiosk];
  assert.deepEqual(shellInputs(rows, 0, 0, isAvenueStudy).houses, []);
  named[0] = "different building";
  kiosk[2] = "BLDG";
  generic.use = "Residential";
  assert.deepEqual(shellInputs(rows, 0, 0, isAvenueStudy).houses.map(b => b.row), [17034, 90002, 15272]);
});

test("transferred footprint roofs preserve a courtyard and interleave with nearby windows", t => {
  const court = lot(90003, 250);
  court[3][0].push([2600, 50, 2600, 150, 2700, 150, 2700, 50]);
  court[7] = ["metal", "", 2];
  court[9] = { material: "wood" };
  court.shop = { doors: 1 };
  court.windows = 7;
  const local = lot(90004, 160);
  const unknown = lot(90007, 400, 0);
  const rows = [court, local, unknown];
  const shells = roundTrip(shellInputs(rows, 0, 0));
  assert.deepEqual([...shells.rows.keys()], [90003, 90007]);
  let area = 0;
  const { start, end } = shells.rows.get(90003);
  for (let i = start; i < end; i++) {
    if (shells.surfaces[i] !== ROOF) continue;
    const v = shells.vertices.subarray(i * 18);
    area += Math.abs((v[6] - v[0]) * (v[14] - v[2]) - (v[12] - v[0]) * (v[8] - v[2])) / 2;
  }
  assert.equal(area, 30 * 20 - 10 * 10);
  const heights = compareMeshes(t, rows, shells);
  assert.deepEqual(heights.get(90007), { drop: 0, peak: 0.35 });
  assert.ok(local.windows > 0);
  assert.equal(court.shop, null);
  assert.equal(court.windows, 0);
});

test("transferring two models from one City tile leaves the cached geometry intact", async t => {
  const x = -11550, y = 5450;
  let unavailable = true;
  const fetch = t.mock.method(globalThis, "fetch", async path => {
    if (unavailable && path.endsWith("/C-1.bin")) return Response.error();
    return new Response(readFileSync(new URL("../" + path, import.meta.url)));
  });
  assert.equal(await ensureTiles(x, y), 1);
  assert.equal(hasModel(12455), false);
  unavailable = false;
  assert.equal(await ensureTiles(x, y), 0);
  const count = fetch.mock.callCount();
  // Two raised bases in C-1, with both windowed and blank wall triangles.
  const rows = [
    Object.assign(["70-31", 35.9, "BLDG", [], 12455], { box: [-12166, 4962, -12116, 5004] }),
    Object.assign(["65-33", 84.2, "BLDG", [], 12483], { box: [-11842, 4813, -11594, 5067] }),
  ];
  assert.ok(rows.every(b => hasModel(b[4])));
  const input = shellInputs(rows, x, y);
  assert.equal(input.transfer.length, 1);
  const snapshot = structuredClone(input);
  const shells = roundTrip(input);
  assert.equal(await ensureTiles(x, y), 0);
  assert.equal(fetch.mock.callCount(), count);
  assert.deepEqual(shellInputs(rows, x, y), snapshot);
  assert.deepEqual(new Set(shells.surfaces), new Set([ROOF, WALL, BLANK]));
  const heights = compareMeshes(t, rows, shells, x, y);
  for (const b of rows) assert.ok(heights.get(b[4]).drop > 0);
});

test("a gable clipped at the window line takes shade below its eave only", () => {
  const model = {
    floor: 100, vertices: [0,0,100, 20,0,100, 20,0,118, 10,0,128, 0,0,118],
    index: [0,1,3, 1,2,3, 0,3,4],
  };
  const shells = roundTrip({ houses: [{ row: 1, building: true, model }], transfer: [] });
  assert.deepEqual(new Set(shells.surfaces), new Set([WALL, BLANK]));
  for (const [i, kind] of shells.surfaces.entries()) {
    const y = [1,7,13].map(j => shells.vertices[i * 18 + j]);
    if (kind === BLANK) {
      assert.ok(Math.min(...y) >= 18);
      assert.equal(shells.eaves[i], 0, "upper triangles are above the eave");
    } else {
      assert.ok(Math.max(...y) <= 18);
      assert.equal(shells.eaves[i], 18);
    }
  }
});

test("the published worker builds both types of mesh without a document", async t => {
  const { selectPilot, buildPilot, pilotTransfers } = await import("./pilot.js");
  const sites = selectPilot(5855, -2447, 85).slice(0, 1);
  assert.equal(sites.length, 1);
  const { houses } = shellInputs([lot(90005, 320)], 0, 0);
  let reply;
  const scope = {
    postMessage(data, transfer) {
      reply = structuredClone(data, { transfer });
      assert.ok(transfer.every(buffer => !buffer.byteLength));
    },
  };
  const previous = globalThis.self;
  t.after(() => {
    if (previous === undefined) delete globalThis.self;
    else globalThis.self = previous;
  });
  globalThis.self = scope;
  const worker = new URL("../walk/building-worker.js", import.meta.url);
  assert.doesNotMatch(readFileSync(worker, "utf8"), /ocRoom\(|streetSkyLite\(/, "no rendering programs in the worker");
  await import(worker);
  scope.onmessage({ data: { id: 17, input: { houses, sites } } });
  assert.equal(reply.id, 17);
  assert.deepEqual(reply.output.shells, buildShells(houses));
  assert.deepEqual(reply.output.pilot, buildPilot(sites));
  assert.ok(pilotTransfers(reply.output.pilot).every(buffer => buffer.byteLength > 0));
});
