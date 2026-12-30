import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as T from "three";
import index from "../walk/house-models/index.json" with { type: "json" };
import { averageColor, chimneyRow, houseLook, modelNote, paintOver, tiles } from "./house-models.mjs";
import { ensureTiles, hasHouse, houses, shellInputs } from "./houses.js";
import { readCity } from "./context.js";
import { BLANK, buildShells, dimensions, ROOF, TRIANGLE_FLOATS, wallPlanes } from "./building-geometry.mjs";
import { eastSchedule } from "./campus/east-plan.mjs";
import { schedule as westSchedule } from "./campus/west-plan.mjs";
import { customRows } from "./custom-rows.mjs";
import { FACADE_KINDS, setCanvasFactory } from "./facades.js";

const root = new URL("../", import.meta.url);
globalThis.fetch = async (path) => new Response(readFileSync(new URL(path.split("?")[0], root)));
const packed = new Map();
for (const tile of tiles) {
  const data = readFileSync(new URL("walk/house-models/" + tile.file.split("?")[0], root));
  const u = new Uint32Array(data.buffer.slice(data.byteOffset, data.byteOffset + data.length)), f = new Float32Array(u.buffer);
  let o = 1;
  for (let i = 0; i < u[0]; i++) {
    const [row, , n, m] = u.subarray(o, o += 4);
    packed.set(row, { at: f.slice(o, o + n * 3), index: u.slice(o + n * 3, o + n * 3 + m * 3), tile });
    o += n * 3 + m * 3;
  }
  assert.equal(o, u.length, tile.id);
}

// Rows from the City snapshot, as shapes with only the fields houses() needs.
function lot(row, id, [x, y]) {
  const ring = [x - 15, y - 15, x + 15, y - 15, x + 15, y + 15, x - 15, y + 15].map((n) => n * 10);
  const b = [id, 24, "BLDG", [[ring]], row];
  b.box = [x - 15, y - 15, x + 15, y + 15];
  return b;
}
function centerOf(row) {
  const { at } = packed.get(row);
  let x = 0, y = 0;
  for (let i = 0; i < at.length; i += 3) { x += at[i]; y += at[i + 1]; }
  return [x / at.length * 3, y / at.length * 3];
}
function fakeCanvas(t) {
  const noop = () => {}, gradient = () => ({ addColorStop: noop });
  const pixels = () => ({ data: new Uint8ClampedArray(384 * 512 * 4) });
  const ctx = new Proxy({ createImageData: pixels, getImageData: pixels, createLinearGradient: gradient, createRadialGradient: gradient },
    { get: (o, k) => o[k] ?? noop, set: () => true });
  setCanvasFactory((width, height) => ({ width, height, getContext: () => ctx }));
  t.after(() => setCanvasFactory(null));
}
function draw(b, plain, group = new T.Group(), detail) {
  const mats = {}, [x, y] = centerOf(b[4]);
  for (const key of ["shingle", "boards", "brick", "solid", "glass"]) mats[key] = { mat: new T.MeshLambertMaterial() };
  houses(group, [b], new Set(), mats, plain, {}, x + 300, y, null, null, null, null, detail);
  let top = -Infinity;
  const colors = new Set(), maps = [], positions = [];
  for (const mesh of group.children) {
    if (!mesh.userData.rows) continue;
    const { position: p, color } = mesh.geometry.attributes;
    maps.push(mesh.material.map);
    positions.push(p.array);
    for (let i = 0; i < p.count; i++) {
      top = Math.max(top, p.getY(i));
      const [r, g, blue] = [color.getX(i), color.getY(i), color.getZ(i)];
      colors.add(r < g && g < blue ? "modeled" : "other");
    }
  }
  return { top, positions, colors: [...colors], maps: maps.filter(Boolean) };
}

test("Every packed building has a shape, a finish and a chimney numbered after it", () => {
  assert.ok(Object.keys(index.rows).length > 600);
  for (const [row, [id, kind, ...colors]] of Object.entries(index.rows)) {
    assert.ok(packed.has(+row), row);
    const look = houseLook([id, , , , +row]);
    const saved = JSON.parse(readFileSync(new URL("building-models/specs/" + row + ".json", root)));
    assert.equal(saved.snapshot, index.snapshot, row);
    assert.equal(saved.building_id, id, row);
    assert.equal(look.passed, saved.gate.pass, row);
    assert.equal(look.roofError, saved.check.model.median_ft, row);
    assert.ok([...FACADE_KINDS, "shingle"].includes(look.kind), row + " " + kind);
    for (const c of colors.slice(0, 4)) assert.match(c, /^#[0-9a-f]{6}$/i, row);
  }
  for (const [row, { at, index: faces }] of packed) {
    assert.ok(row in index.rows || row - index.chimney in index.rows, String(row));
    assert.ok(faces.every((i) => i * 3 < at.length) && at.every(Number.isFinite), String(row));
  }
});

const mixed = Object.keys(index.rows).filter((row) => index.rows[row].length > 8);
test("Extra wall finishes split the triangles of a building in order", () => {
  assert.ok(mixed.length);
  for (const [row, entry] of Object.entries(index.rows)) {
    const more = entry[8], { more: listed } = houseLook([entry[0], , , , +row]);
    if (!more) { assert.equal(entry.length, 8, row); assert.deepEqual(listed, [], row); continue; }
    let last = 0;
    for (const [i, [kind, wall, start]] of more.entries()) {
      assert.ok([...FACADE_KINDS, "shingle"].includes(listed[i].kind) || kind === "roof" && i === more.length - 1, row + " " + kind);
      assert.match(wall, /^#[0-9a-f]{6}$/i, row);
      assert.ok(start >= last && start * 3 < packed.get(+row).index.length, row);
      last = start;
    }
  }
});

test("An uncertain roof stays flagged even when a shape is available", () => {
  for (const [row, [id]] of Object.entries(index.rows)) {
    const b = [id, , , , +row], note = modelNote(b);
    const error = houseLook(b).roofError;
    assert.equal(note.includes("Check the roof"), error > 0.5, row);
    assert.match(note, /estimates the openings/);
    assert.equal(modelNote(["wrong", , , , +row]), "");
  }
});

test("A model never replaces a protected drawing", async () => {
  const custom = await customRows();
  assert.ok(custom.size > 2000);
  for (const schedule of [eastSchedule, westSchedule])
    for (const row of Object.keys(schedule)) assert.ok(custom.has(+row), "Campus illustration " + row);
  const studies = JSON.parse(readFileSync(new URL("viewer/homes/links.json", root)));
  for (const row of Object.keys(studies)) assert.equal(custom.get(+row), "residential elevation", row);
  const equipment = JSON.parse(readFileSync(new URL("viewer/commercial-roofs.json", root)));
  for (const row of Object.keys(equipment)) assert.ok(custom.has(+row), "City roof " + row);
  const ordinary = JSON.parse(readFileSync(new URL("viewer/homes/rows.json", root)));
  const cityWalls = JSON.parse(readFileSync(new URL("viewer/homes/city-walls.json", root)));
  for (const row of Object.keys(cityWalls)) {
    assert.ok(custom.has(+row), "City walls " + row);
    assert.ok(ordinary.includes(+row), "Keep the residential frontage available on row " + row);
  }
  // These studies depend on City roof planes. Packing a mass at Seven Pines
  // would hide two 2018 surveys and the newer 36-panel array. At 256 and
  // 251 Pearl it would hide two solar banks and a projected roof feature.
  const homeRoofs = JSON.parse(readFileSync(new URL("viewer/homes/roofs.json", root)));
  for (const [row, banks] of [[13696, 2], [13716, 1], [13753, 11], [3808, 2], [3843, 1], [8101, 1], [8113, 2], [8117, 7]]) {
    const [id, , racks] = homeRoofs[row];
    assert.equal(cityWalls[row], id);
    assert.equal(racks.length, banks);
  }
  // These holds protect another building. A held model itself may be ineligible.
  const held = JSON.parse(readFileSync(new URL("viewer/homes/neighbor-walls.json", root)));
  for (const [row, id] of Object.entries(held)) {
    assert.ok(custom.has(+row), "Protect the neighboring home beside " + row);
    const saved = JSON.parse(readFileSync(new URL("building-models/specs/" + row + ".json", root)));
    assert.equal(saved.building_id, id);
    assert.equal(index.rows[row], undefined);
  }
  assert.ok(index.rows[5442] && !ordinary.includes(5442), "Former secondary wing 5442");
  assert.ok(index.rows[252] && !ordinary.includes(252), "15 Chalk rear model");
  assert.ok(ordinary.includes(4338), "15 Chalk front house");
  // 5093 and 5086 have their own models. 5117 beside them stays eligible.
  for (const row of [5093, 5086]) assert.ok(index.rows[row] && !ordinary.includes(row), "Green Street model " + row);
  assert.ok(ordinary.includes(5117), "Green Street home 5117");
  assert.ok(ordinary.some(row => !custom.has(row)), "defaults remain open to a model");
  assert.deepEqual(Object.keys(index.rows).filter((row) => custom.has(+row)).map((row) => [row, custom.get(+row)]), []);
});

test("a failed illustrated tile and its retry keep the same palette in Illustrated", async t => {
  fakeCanvas(t);
  const row = 13103, [id] = index.rows[row], [x, y] = centerOf(row);
  const b = lot(row, id, [x, y]), original = globalThis.fetch;
  const { wall, trim } = houseLook(b);
  let unavailable = true;
  t.mock.method(globalThis, "fetch", path => unavailable && path.startsWith("walk/house-models/")
    ? Promise.resolve(new Response(null, { status: 404 })) : original(path));
  assert.ok(await ensureTiles(x, y));
  assert.ok(!hasHouse(b));
  const reference = draw(b, true);
  const current = new T.Group();
  const before = draw(b, false, current);
  assert.deepEqual(current.userData.fallbackHouses, new Set([row]));
  assert.equal(b.entryHint.trim, trim);
  assert.ok(before.colors.includes("modeled"), wall);
  unavailable = false;
  assert.equal(await ensureTiles(x, y), 0);
  assert.ok(hasHouse(b));
  assert.equal(hasHouse(b, current), false);
  const next = new T.Group(), keepFallback = current.userData.fallbackHouses;
  const walking = draw(b, false, next, { entry: 449, windows: 210, keepFallback });
  assert.deepEqual(walking.positions, before.positions);
  assert.equal(hasHouse(b, next), false);
  assert.notEqual(next.userData.fallbackHouses, keepFallback);
  const after = draw(b, false);
  assert.notDeepEqual(after.positions, before.positions);
  const distant = new T.Group();
  assert.deepEqual(draw(b, false, distant, { entry: 250, windows: 210, keepFallback }).positions,
    after.positions);
  assert.ok(hasHouse(b, distant));
  assert.ok(after.colors.includes("modeled"), wall);
  assert.equal(b.entryHint.trim, trim);
  assert.deepEqual(draw(b, true), reference);
});

test("A row with another building ID keeps the City's shape", async () => {
  const row = 13103, [id] = index.rows[row], [x, y] = centerOf(row);
  assert.equal(await ensureTiles(x, y), 0);
  assert.ok(hasHouse(lot(row, id, [x, y])));
  assert.ok(!hasHouse(lot(row, "another", [x, y])));
  const own = shellInputs([lot(row, id, [x, y])], x + 300, y).houses[0].model;
  const other = shellInputs([lot(row, "another", [x, y])], x + 300, y).houses[0].model;
  assert.equal(own.vertices.length, packed.get(row).at.length);
  assert.notEqual(own.vertices.length, other?.vertices.length);
});

test("Illustrated draws the packed model, Geometry keeps the source after switching", async (t) => {
  fakeCanvas(t);
  const row = +Object.keys(index.rows).find((r) => {
    const { at } = packed.get(+r);
    let top = 0;
    for (let i = 2; i < at.length; i += 3) top = Math.max(top, at[i]);
    return packed.has(chimneyRow(+r)) && top > 30;
  });
  const [x, y] = centerOf(row), b = lot(row, index.rows[row][0], [x, y]);
  await ensureTiles(x, y);
  const { at } = packed.get(row);
  let top = 0;
  for (const v of [at, packed.get(chimneyRow(row)).at]) for (let i = 2; i < v.length; i += 3) top = Math.max(top, v[i]);
  assert.ok(Math.abs(draw(b, false).top - top) < 1.5, "Illustrated follows the model");
  const plain = draw(b, true);
  const sourceOnly = lot(row, "unmodeled", [x, y]);
  assert.deepEqual(plain, draw(sourceOnly, true), "Geometry uses the same City vertices as a row with no overlay");
  assert.deepEqual(plain.maps, [], "Geometry has no texture");
  assert.ok(plain.positions.length && Number.isFinite(plain.top));
  assert.ok(Math.abs(draw(b, false).top - top) < 1.5, "switching back still shows the model");
});

test("Distant geometry keeps both official tiles and fallback footprints after the model loads", async () => {
  const cases = new Set();
  for (const key of Object.keys(index.rows)) {
    const row = Number(key), [x, y] = centerOf(row);
    const b = lot(row, index.rows[row][0], [x, y]);
    await ensureTiles(x, y);
    const far = (b, plain) => shellInputs([b], x + 400, y, undefined, undefined, plain).houses[0];
    const source = far(lot(row, "unmodeled", [x, y]), true);
    const kind = source.model ? "City mesh" : "footprint";
    if (cases.has(kind)) continue;
    assert.deepEqual(far(b, true), source, kind);
    assert.deepEqual(far(b, false).model.vertices, packed.get(row).at);
    cases.add(kind);
    if (cases.size === 2) break;
  }
  assert.equal(cases.size, 2);
});

test("Paint averages out to the chosen color", () => {
  const map = new T.DataTexture(new Uint8Array([200, 180, 160, 255]), 1, 1);
  map.colorSpace = T.SRGBColorSpace;
  const mat = new T.MeshLambertMaterial({ map }), tint = paintOver("#6b6b6d", mat);
  const got = averageColor(mat).clone().multiply(tint), want = new T.Color("#6b6b6d");
  for (const k of ["r", "g", "b"]) assert.ok(Math.abs(got[k] - want[k]) < 1e-6);
});

test("A building with two wall finishes shows both, near and far, with the same openings", async (t) => {
  fakeCanvas(t);
  const row = 9544, [id, , main, , , , , , [[, wall, start]]] = index.rows[row], [x, y] = centerOf(row);
  await ensureTiles(x, y);
  // Painted wall area by finish, from the vertex colors. This model's walls and trim have no such color otherwise.
  const hue = (hex) => { const { r, g, b } = new T.Color(hex); return [g / r, b / r]; };
  function paintedArea(b, far) {
    const mats = {}, group = new T.Group(), shells = far && buildShells(shellInputs([b], x + 400, y).houses);
    for (const key of ["shingle", "boards", "brick", "solid", "glass"]) mats[key] = { mat: new T.MeshLambertMaterial() };
    houses(group, [b], new Set(), mats, false, {}, x + (far ? 400 : 60), y, null, null, shells);
    const sum = { main: 0, wall: 0 }, a = new T.Vector3(), c = new T.Vector3(), d = new T.Vector3();
    for (const mesh of group.children) {
      const { position: p, color } = mesh.geometry.attributes;
      if (!mesh.userData.rows || !color) continue;
      for (let i = 0; i < p.count; i += 3) {
        a.fromBufferAttribute(p, i); c.fromBufferAttribute(p, i + 1).sub(a); d.fromBufferAttribute(p, i + 2).sub(a);
        const area = c.cross(d).length() / 2, seen = [color.getY(i) / color.getX(i), color.getZ(i) / color.getX(i)];
        for (const [name, hex] of [["main", main], ["wall", wall]])
          if (hue(hex).every((v, k) => Math.abs(v - seen[k]) < 1e-3)) sum[name] += area;
      }
    }
    return { ...sum, windows: b.windows, shells };
  }
  // The finish belongs to the walls. Compare with the packed triangles.
  const { at, index: f } = packed.get(row), want = [0, 0];
  for (let i = 0; i < f.length; i += 3) {
    const [p, q, r] = [0, 1, 2].map((k) => new T.Vector3().fromArray(at, f[i + k] * 3));
    const n = q.sub(p).cross(r.sub(p)), size = n.length();
    if (Math.abs(n.z) <= .23 * size) want[+(i / 3 >= start)] += size / 2;
  }
  const near = paintedArea(lot(row, id, [x, y])), far = paintedArea(lot(row, id, [x, y]), true);
  for (const got of [near, far]) {
    assert.ok(Math.abs(got.wall / want[1] - 1) < .02, `${got.wall} of ${want[1]} sq ft in the second finish`);
    assert.ok(got.main > want[0] * .98);
  }
  const { surfaces, finishes, vertices } = far.shells;
  assert.equal(finishes.length * TRIANGLE_FLOATS, vertices.length);
  assert.deepEqual(new Set(finishes.filter((_, i) => surfaces[i] !== ROOF)), new Set([0, 1]));

  // The same model in one finish has the same wall runs, UVs and openings.
  const look = houseLook(lot(row, id, [x, y])), more = look.more;
  look.more = [];
  t.after(() => { look.more = more; });
  const one = paintedArea(lot(row, id, [x, y]));
  assert.equal(one.windows, near.windows);
  assert.ok(near.windows > 0);
  assert.equal(one.wall, 0);
  const [{ model, ...rest }] = shellInputs([lot(row, id, [x, y])], x + 400, y).houses, { starts, ...single } = model;
  assert.deepEqual(starts, [start]);
  const plain = buildShells([{ ...rest, model: single }]);
  assert.deepEqual(plain.vertices, vertices);
  assert.deepEqual(plain.surfaces, surfaces);
  assert.ok(plain.finishes.every((n) => n === 0) && surfaces.includes(BLANK));
});

test("A building with one finish carries no finish data to the worker", async () => {
  const row = 13103, [x, y] = centerOf(row);
  await ensureTiles(x, y);
  const { houses } = shellInputs([lot(row, index.rows[row][0], [x, y])], x + 400, y);
  assert.deepEqual(Object.keys(houses[0].model).sort(), ["floor", "index", "vertices"]);
  assert.ok(buildShells(houses).finishes.every((n) => n === 0));
});

test("the mapped stair at 2 Washington Court keeps its entrance below the mansard", async (t) => {
  fakeCanvas(t);
  const { B, streets } = await readCity();
  const b = B.find(b => b[4] === 14347);
  const [x, y] = centerOf(b[4]);
  assert.equal(b.entryFeatures.steps.length, 1);
  await ensureTiles(x, y);
  const mats = {};
  for (const key of ["shingle", "boards", "brick", "solid", "glass"])
    mats[key] = { mat: new T.MeshLambertMaterial() };
  const group = new T.Group();
  houses(group, [b], new Set(), mats, false, streets, x, y);
  const entries = group.children.filter(m => m.name === "Illustrated entry");
  assert.equal(entries.length, 1);
  const box = new T.Box3().setFromObject(entries[0]);
  assert.ok(box.max.y < 13 && box.max.y > 7);
});

test("The steep sides of a mansard are roof, near and far, with no openings", async (t) => {
  fakeCanvas(t);
  const row = 10509, [id, , , , , , , , more] = index.rows[row], [x, y] = centerOf(row), [kind, hex, start] = more.at(-1);
  assert.equal(kind, "roof");
  await ensureTiles(x, y);
  const [{ model }] = shellInputs([lot(row, id, [x, y])], x + 400, y).houses;
  assert.deepEqual([model.starts.at(-1), model.steep], [start, more.length]);
  const size = dimensions(model), steep = [];
  const { faces } = wallPlanes(model, size, null, null, null, (pts, shade, n) => n && steep.push(pts));
  const { steep: _, ...unmarked } = model;
  const before = wallPlanes(unmarked, size, null, null, null, () => {}).faces;
  assert.equal(steep.length, model.index.length / 3 - start);
  const lean = ([p, q, r]) => {
    const n = new T.Vector3(...q).sub(new T.Vector3(...p)).cross(new T.Vector3(...r).sub(new T.Vector3(...p)));
    return n.length() < 1 ? .1 : Math.abs(n.z) / n.length(); // rounding can tip a sliver either way
  };
  assert.ok(steep.every((pts) => lean(pts) > .02));
  // Some sit just past the limit and were roof already.
  const listed = new Set(steep.map(String));
  const left = new Set(faces.map(([pts]) => String(pts)));
  const moved = before.filter(([pts]) => !left.has(String(pts)));
  assert.ok(moved.length > 0 && moved.every(([pts]) => listed.has(String(pts))), "Only the listed faces leave the walls");

  // Both drawing paths put them in the shingle batch, in the packed color.
  // The upper slopes share it, so count by angle and pass over the slivers.
  const sheer = (pts) => {
    const n = new T.Vector3(...pts[1]).sub(new T.Vector3(...pts[0])).cross(new T.Vector3(...pts[2]).sub(new T.Vector3(...pts[0])));
    return n.length() > 1 && Math.abs(n.z) < .25 * n.length();
  };
  const sides = steep.filter(sheer).length;
  assert.ok(sides > 50);
  const area = (far) => {
    const b = lot(row, id, [x, y]), mats = {}, group = new T.Group();
    for (const key of ["shingle", "boards", "brick", "solid", "glass"]) mats[key] = { mat: new T.MeshLambertMaterial() };
    houses(group, [b], new Set(), mats, false, {}, x + (far ? 400 : 60), y, null, null,
      far ? buildShells(shellInputs([b], x + 400, y).houses) : null);
    const want = paintOver(hex, mats.shingle.mat, .45).toArray().map((v) => v * Math.fround(.33));
    let n = 0;
    for (const mesh of group.children) if (mesh.material === mats.shingle.mat && mesh.userData.rows) {
      const { color, position } = mesh.geometry.attributes;
      for (let i = 0; i < color.count; i += 3)
        if (sheer([0, 1, 2].map((k) => [position.getX(i + k), -position.getZ(i + k), position.getY(i + k)])) && want.every((v, k) => Math.abs(v - color.array[i * 3 + k]) < 1e-4)) n++;
    }
    return n;
  };
  assert.deepEqual([area(false), area(true)], [sides, sides]);
});

test("River Street keeps the separate hood only while its packed wall is present", async (t) => {
  fakeCanvas(t);
  const doc = globalThis.document;
  t.after(() => {
    if (doc === undefined) delete globalThis.document;
    else globalThis.document = doc;
  });
  const ctx = new Proxy({}, { get: () => () => ({ width: 128, addColorStop() {} }), set: () => true });
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) };
  const { districtStudy, districtLayer } = await import("./districts.mjs");
  const { walkDetail } = await import("./walk-visibility.mjs");
  const { B, streets } = await readCity();
  const wall = B.find(b => b[4] === 4700), hood = B.find(b => b[4] === 4703);
  const design = districtStudy(hood), [x, y] = design.courtView;
  const { row, fits } = design.backing;
  assert.equal(row, wall[4]);
  await ensureTiles(x, y);
  const model = shellInputs([wall], 1e5, 1e5).houses[0].model;
  const before = model.vertices.slice();
  assert.ok(fits(wall, model));
  assert.ok(!fits(wall, undefined));
  assert.ok(!fits(wall.with(5, []), model));
  assert.ok(!fits(wall.with(6, null), model));
  assert.ok(!fits(wall, { ...model, vertices: before.with(51, before[51] + .2) }));
  assert.ok(!fits(wall, { ...model, index: model.index.with(18, 17) }));

  function sample(near, { hold, skip, plain, off } = {}) {
    const group = new T.Group(), mats = {};
    for (const name of ["boards", "brick", "glass", "solid", "shingle"])
      mats[name] = { mat: new T.MeshLambertMaterial() };
    const sites = new Map([[4703, design]]);
    const layer = off ? undefined : districtLayer({ sites, group, near, x, y, streets, field: {}, sky: {} });
    const detail = hold ? { ...walkDetail, keepFallback: new Set([row]) } : walkDetail;
    houses(group, near, new Set(skip ? [wall[0]] : []), mats, plain, streets, x, y,
      null, null, null, layer, detail, new Map());
    layer?.finish();
    const active = !!layer?.affected.has(4703);
    const screen = group.getObjectByName("District screens");
    assert.equal(!!screen, active);
    if (active) {
      assert.ok(screen.geometry.index);
      for (const m of group.children.filter(o => o.name.startsWith("District "))) {
        const ids = m.userData.rows ?? m.userData.instances;
        assert.ok(ids.length && ids.every(id => id === 4703), m.name);
      }
    }
    assert.ok(!layer?.affected.has(row));
    return active;
  }
  assert.ok(sample([wall, hood]));
  assert.ok(!sample([hood]));
  assert.ok(!sample([hood, wall], { skip: true }));
  assert.ok(!sample([hood, wall], { hold: true }));
  assert.ok(!sample([wall, hood], { plain: true }));
  assert.ok(!sample([wall, hood], { off: true }));
  assert.ok(sample([hood, wall]));
  assert.deepEqual(model.vertices, before);
  assert.deepEqual(before, packed.get(row).at);
});
