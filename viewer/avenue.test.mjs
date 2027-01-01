import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import * as T from "three";
import { sharedPeak } from "./shared-peak.mjs";
import { ensureTiles, fallback, houses, modelFor, skylinePaint } from "./houses.js";
import { readCity } from "./context.js";
import { northCatalog } from "./avenue-north.mjs";
import { southCatalog } from "./avenue-south.mjs";
import { catalog, centralCatalog, studyFor, axisSegments, closest, illustrationHeight } from "./avenue-catalog.mjs";
import { dispose } from "./dispose.js";
import { finishNow } from "./slices.mjs";
import { avenueLayer, frontFrame, onAvenue, openWallRuns, skylineSteps } from "./avenue.mjs";
import { dimensions, wallPlanes } from "./building-geometry.mjs";
import { photoLinks } from "./avenue-sources.mjs";
import { design, hasReturns } from "./avenue-design.mjs";
import { createLighting, lightName } from "./lighting.js";

const read = (name) => JSON.parse(gunzipSync(readFileSync(new URL("../walk/" + name, import.meta.url))));
const rows = new Map(read("sites.dat").B.map((b) => [b[4], b]));
const studies = Object.keys(catalog).map((n) => rows.get(Number(n)));

test("every illustrated shop has its original snapshot row, structure class and building ID", () => {
  assert.equal(Object.keys(centralCatalog).length, 43);
  assert.equal(studies.length, 43 + Object.keys(northCatalog).length + Object.keys(southCatalog).length);
  for (const b of studies) {
    assert.equal(studyFor(b), catalog[b[4]], "recheck " + b[4]);
    const mismatch = b.slice();
    mismatch[0] += "-other";
    assert.equal(studyFor(mismatch), null);
    assert.deepEqual(photoLinks(mismatch), []);
    mismatch[0] = b[0];
    mismatch[2] = "OUTBLDG";
    assert.equal(studyFor(mismatch), null);
  }
  assert.equal(photoLinks(rows.get(14508)).length, 2);
  assert.match(photoLinks(rows.get(14433))[0].url, /#page=28$/);
  assert.deepEqual(photoLinks(rows.get(15272)), []);
});

test("only unmatched buildings use a drawn height, and the roof stays on the walls", () => {
  let count = 0, modeled = 0;
  for (const b of studies) {
    const suggested = studyFor(b)[3];
    if (!suggested) continue;
    if (centralCatalog[b[4]]) count++;
    // The drawing stays beside a City model kept despite a shared peak.
    if (b[6]) {
      assert.ok(sharedPeak(b), "City mesh now available for " + b[4]);
      modeled++;
    }
    const snapshot = structuredClone(b);
    const projected = illustrationHeight(b);
    assert.equal(projected, suggested);
    const matched = b.slice();
    // A model that agrees with the mapped peak retires the estimate.
    matched[6] = ["", 0, "", "", b[1] + 1];
    assert.equal(illustrationHeight(matched), b[1] + 1);
    for (const [arg, expected] of [
      [undefined, b[1]],
      [projected, projected],
    ]) {
      const { vertices, index } = fallback(b, arg);
      const z = vertices.filter((v, i) => i % 3 === 2);
      assert.deepEqual(new Set(z), new Set([0, expected]));
      assert.ok(index.every((i) => i >= 0 && i < z.length));
      assert.ok(index.slice(-3).every((i) => z[i] === expected));
    }
    assert.deepEqual(b, snapshot);
  }
  assert.equal(count, 22);
  assert.equal(rows.get(17034)[1], 193.6);
  assert.equal(modeled, 43);
  assert.equal(illustrationHeight(rows.get(17034)), 57.7);
});

test("the corridor bends with the municipal centerlines and ends at real endpoints", () => {
  const { paths } = read("streets.json.gz");
  const streets = { paths };
  const lines = axisSegments(paths);
  assert.ok(lines.length >= 115);
  for (const { x, y, u, v, length } of lines)
    assert.ok(onAvenue(streets, x + (u * length) / 2, y + (v * length) / 2));
  assert.ok(onAvenue(streets, 2230, -4541));
  assert.ok(onAvenue(streets, -1901, -1552));
  assert.equal(onAvenue(streets, 3969, -2566), false);
  const only = axisSegments([
    ["Massachusetts Ave", [0, 0, 0, 0, 100, 0]],
    ["Prospect St", [100, 0, 200, 0]],
  ]);
  assert.equal(only.length, 1);
  assert.equal(closest(only, 18, -6).dist, 10);
  assert.equal(onAvenue({ paths: [] }, 0, 0), false);
});

test("relief faces the road only on supported, outward-facing wall planes", () => {
  const lines = axisSegments([["Massachusetts Ave", [-300, 0, 300, 0]]]);
  const b = ["", 30, "BLDG", [[[0, 100, 200, 100, 200, 200, 0, 200]]], 1];
  const r = { nx: 0, ny: 1, min: 0, max: 20, lo: 0, hi: 30, cut: 30 };
  const tris = [
    [
      [
        [0, 10, 0],
        [20, 10, 0],
        [20, 10, 30],
      ],
      [0, 20, 20],
    ],
    [
      [
        [0, 10, 0],
        [20, 10, 30],
        [0, 10, 30],
      ],
      [0, 20, 0],
    ],
  ];
  const front = frontFrame(b, r, tris, lines);
  assert.equal(front.front, true);
  assert.equal(front.w, 20);
  assert.equal(front.u, 1);
  assert.equal(frontFrame(b, r, tris.slice(0, 1), lines), undefined);
  assert.equal(frontFrame(b, { ...r, lo: 3 }, tris, lines), undefined);
  assert.equal(frontFrame(b, r, tris, []), undefined);
  const rear = tris.map(([pts, s]) => [pts.map(([x, , z]) => [x, 20, z]), s]);
  assert.equal(frontFrame(b, r, rear, lines).front, false);
});

test("the exposed wing at MIT keeps its side trim on a secondary frontage", t => {
  const b = rows.get(17066);
  const shape = fallback(b, illustrationHeight(b));
  const { faces } = wallPlanes(shape, dimensions(shape), 4, null, null, () => {});
  const side = faces.find(([, , r]) => r.max - r.min > 171 && r.max - r.min < 172)?.[2];
  assert.ok(side);
  // Empty field off the route isolates draw() from street furniture.
  const ctx = { setTransform() {} };
  const previous = globalThis.document;
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) };
  t.after(() => {
    if (previous) globalThis.document = previous;
    else delete globalThis.document;
  });
  const layer = avenueLayer({ all: [], near: [], streets: read("streets.json.gz"),
    x: 1e5, y: -1e5, group: new T.Group() });
  assert.ok(layer.draw(b, faces, 30));
  assert.ok(side.avenue);
  const paint = faces.map(([, , r]) => r.avenue?.color.getHex());
  const distant = wallPlanes(shape, dimensions(shape), 4, null, null, () => {}).faces;
  assert.ok(layer.draw(b, distant, 541));
  assert.deepEqual(distant.map(([, , r]) => r.avenue?.color.getHex()), paint);
  layer.field.texture.dispose();
});

test("the neighborhood skyline only fills unloaded tall footprints within its budget", () => {
  const tower = (row, x, height) => Object.assign(
    ["tower", height, "BLDG", [[[10*x,0,10*x+100,0,10*x+100,100,10*x,100]]], row],
    { box: [x,0,x+10,10] });
  const loaded = tower(90001, 800, 120);
  const all = [loaded, tower(90002, 850, 24), tower(90003, 1000, 65),
    tower(90004, 1250, 90), tower(90005, 1600, 200)];
  for (const mobile of [true, false]) {
    const group = new T.Group();
    const mesh = finishNow(skylineSteps({ group, all, near: [loaded], x: 0, y: 0, mobile }));
    assert.deepEqual([...new Set(mesh.userData.rows)], mobile ? [90003] : [90003, 90004]);
    assert.equal(mesh.geometry.attributes.position.count, mesh.userData.rows.length * 3);
    mesh.geometry.dispose();
    mesh.material.dispose();
  }
});

test("Avenue fronts and exposed sides keep their study paint past both illustration limits", t => {
  const previous = globalThis.document;
  globalThis.document = { createElement: () => ({ getContext: () => ({ setTransform() {} }) }) };
  t.after(() => {
    if (previous) globalThis.document = previous;
    else delete globalThis.document;
  });
  // One office on an isolated straight street. The rear must keep its own finish.
  const streets = read("streets.json.gz");
  streets.paths = [["Massachusetts Ave", [999000, -1e6, 1001000, -1e6]]];
  const ring = [0, 100, 300, 100, 300, 300, 0, 300].map((n, i) => n + (i % 2 ? -1e6 : 1e6));
  const b = Object.assign(["shop", 24, "BLDG", [[ring]], 90001, [], null, ["brick"]],
    { box: [100000, -99990, 100030, -99970], address: "42 Massachusetts Ave", use: "Office" });
  const shape = fallback(b);
  for (const mobile of [false, true]) {
    const layer = avenueLayer({ all: [b], near: [], streets, mobile,
      x: 99200, y: -1e5, group: new T.Group() });
    function paint(distance) {
      const { faces } = wallPlanes(shape, dimensions(shape), 2, null, null, () => {});
      assert.ok(layer.draw(b, faces, distance));
      return faces.map(([, , r]) => r.avenue?.color.getHex());
    }
    const limit = mobile ? 395 : 540;
    const distant = paint(limit + 1);
    assert.equal(layer.affected.size, 0);
    assert.equal(distant.filter(c => c === 0xa25640).length, 6);
    assert.equal(distant.filter(c => c === undefined).length, 2);
    const group = new T.Group();
    const mats = Object.fromEntries(["boards", "brick", "glass", "solid", "shingle"]
      .map(name => [name, { mat: new T.MeshLambertMaterial({ name, map: new T.Texture() }) }]));
    houses(group, [b], new Set(), mats, false, streets, b.box[0] - limit - 1, b.box[1], null, layer);
    const mesh = group.children.find(m => m.material.map?.image?.width === 1);
    assert.ok(mesh);
    const { color, framePaint } = mesh.geometry.attributes;
    assert.equal(color.count, 18);
    assert.equal(framePaint.count, color.count);
    assert.ok(framePaint.array.every(Number.isFinite));
    assert.equal(new T.Color().fromBufferAttribute(color, 2).getHex(), 0xa25640);
    assert.deepEqual(distant, paint(limit));
    const top = new T.Color().fromBufferAttribute(layer.skyline.geometry.attributes.color, 2);
    assert.equal(top.getHex(), 0xa25640);
    layer.field.texture.dispose();
  }
});

test("street elevations have finite dimensions, stable inscriptions and four bank columns", () => {
  for (const b of studies) {
    const entry = studyFor(b);
    const text = [];
    let columns = 0;
    const record = (...v) => assert.ok(v.every(Number.isFinite), String(b[4]));
    const pen = {
      box: record,
      glass: record,
      column(...v) {
        record(...v);
        columns++;
      },
      sign(x, y, z, w, h, label) {
        record(x, y, z, w, h);
        text.push(label);
      },
    };
    design({ front: true, fine: true, w: 90, h: illustrationHeight(b), row: b[4] }, pen, entry, true);
    if (centralCatalog[b[4]]) {
      assert.deepEqual(text, entry[4].split("|"));
      assert.equal(columns, b[4] === 17034 ? 4 : 0);
    }
  }
});

test("autumn foliage switches back for geometry and other light presets", () => {
  const light = createLighting(new T.DirectionalLight(), new T.HemisphereLight(), new T.Mesh(), new T.FogExp2());
  const mesh = new T.Mesh();
  const flag = (mesh.material.userData.autumn = { value: false });
  assert.equal(lightName("autumn"), "autumn");
  for (const [name, plain, colored] of [
    ["autumn", false, true],
    ["autumn", true, false],
    ["day", false, false],
  ]) {
    light.set(name, plain);
    light.tintTrees({ children: [mesh] });
    assert.equal(flag.value, colored);
  }
});

test("a side street keeps the Avenue height and owner without loading street furniture", t => {
  const doc = globalThis.document;
  const ctx = { setTransform() {}, beginPath() {}, moveTo() {}, lineTo() {}, closePath() {}, fill() {} };
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) };
  t.after(() => {
    if (doc === undefined) delete globalThis.document;
    else globalThis.document = doc;
  });
  const streets = read("streets.json.gz");
  const bank = rows.get(17034);
  const group = new T.Group();
  const layer = avenueLayer({
    group, all: [bank], near: [bank], streets, mobile: true, x: 2311, y: -3893, facadesOnly: true,
  });
  assert.equal(layer.life, undefined);
  assert.equal(layer.height(bank), 57.7);
  assert.equal(layer.affected.get(17034).estimate, 57.7);
  assert.equal(bank[1], 193.6);
  assert.equal(layer.height(Object.assign(bank.slice(), { 0: "other" })), 193.6);
  assert.equal(group.children.length, 0);
  layer.finish();
  layer.field.texture.dispose();
});

test("the street skyline keeps tall silhouettes through the last block visible to the camera", () => {
  const tower = (row, x, h) => Object.assign(
    ["far", h, "BLDG", [[[10*x,0,10*x+100,0,10*x+100,100,10*x,100]]], row], { box: [x,0,x+10,10] });
  const loaded = tower(90001, 725, 90);
  const all = [loaded, tower(90002, 1500, 92), tower(90003, 2130, 104),
    tower(90004, 2420, 175), tower(90005, 2080, 17)];
  for (const corridor of [true, false]) for (const x of [0, -155]) {
    const mesh = finishNow(skylineSteps({
      group: new T.Group(), all, near: [loaded], x, y: 0, mobile: true, skylineRange: 2200 + 155,
    }, corridor));
    assert.deepEqual([...new Set(mesh.userData.rows)], [90002, 90003]);
    mesh.geometry.dispose();
    mesh.material.dispose();
  }
});

test("a distant tower keeps the setbacks in its loaded city tile with the right row and floor", () => {
  const site = (x, id, height) => Object.assign(
    ["far", height, "BLDG", [[[10*x,0,10*x+100,0,10*x+100,100,10*x,100]]], id],
    { box: [x,0,x+10,10] });
  const tower = site(1200, 90002, 171), midrise = site(1300, 90003, 69), outside = site(3100, 90004, 213);
  const threshold = site(1390, 90005, 55), low = site(1410, 90006, 54);
  const model = {
    floor: 26, vertices: new Float32Array([1200,0,26, 1210,0,26, 1200,0,117,
      1202,2,117, 1206,2,117, 1202,2,197, 1206,2,197, 1206,6,197]),
    index: new Uint32Array([0,1,2, 3,4,5, 5,6,7]),
  };
  const original = structuredClone(model);
  for (const loaded of [false, true]) {
    const queries = [];
    const mesh = finishNow(skylineSteps({
      group: new T.Group(), all: [tower,midrise,outside,threshold,low], near: [], x: 0, y: 0, mobile: true, skylineRange: 2355,
      modelFor(id) {
        queries.push(id);
        // Only the tower tile is resident. A missing mid-rise must still
        // have its own footprint, row and height.
        return loaded && id === tower[4] ? model : undefined;
      },
    }));
    assert.deepEqual(queries, [tower[4], midrise[4], threshold[4]]);
    const { position, uv } = mesh.geometry.attributes;
    assert.ok(uv.array.every(Number.isFinite));
    assert.equal(mesh.userData.rows.length * 3, position.count);
    assert.equal(mesh.userData.rows.filter(row => row === 90002).length, loaded ? 3 : 8);
    assert.ok(!mesh.userData.rows.includes(outside[4]));
    for (const b of [midrise, threshold, low]) {
      const rows = mesh.userData.rows;
      assert.equal(rows.filter(row => row === b[4]).length, 8);
      const first = rows.indexOf(b[4]) * 3;
      assert.equal(position.getX(first), b.box[0]);
      assert.equal(position.getY(first + 2), b[1]);
    }
    if (loaded) for (const [i, j] of model.index.entries()) {
      assert.equal(position.getX(i), model.vertices[3*j]);
      assert.equal(position.getY(i), model.vertices[3*j+2] - model.floor);
      assert.equal(position.getZ(i), -model.vertices[3*j+1]);
    }
    assert.deepEqual(model, original);
    mesh.geometry.dispose();
    mesh.material.dispose();
  }
});

test("the distant wall keeps the building's paint, material and tile variant across a block change", () => {
  const b = ["test", 108, "BLDG", [[[0,0,1200,0,1200,650,0,650]]], 90002, [], null, ["brick"]];
  b.box = [0,0,120,65];
  const paint = () => new T.Color(skylinePaint(b,108,true)).getHex();
  const brick = paint();
  assert.equal(brick,0xb27e69);
  b[9] = { tone: 1 };
  assert.equal(paint(),0x764d44);
  b[9].material = "glass";
  assert.equal(paint(),0x2b2d2f);
  b[9].wall = "#875931";
  assert.equal(paint(),0x875931);
  b[9] = undefined;
  const mesh = finishNow(skylineSteps({ group: new T.Group(), all: [b], near: [], x: 980, y: 0,
    mobile: true, displayColor: (row, height) => skylinePaint(row,height,true) }));
  assert.ok(mesh.material.isMeshLambertMaterial);
  const { normal, color } = mesh.geometry.attributes;
  assert.ok(normal.array.every(Number.isFinite));
  for (const i of [2,8,14,20]) assert.equal(new T.Color().fromBufferAttribute(color,i).getHex(),brick);
  mesh.geometry.dispose();
  mesh.material.dispose();
});

test("low wide buildings keep an outline across the river without another tile", () => {
  const building = (row, w, h, x = 1220) => Object.assign(
    ["wide", h, "BLDG", [[[x*10,0,(x+w)*10,0,(x+w)*10,500,x*10,500]]], row],
    { box: [x,0,x+w,50] });
  const all = [building(97001,155,32), building(97002,60,32),
    building(97003,155,10), building(97004,155,32,2400)];
  const mesh = finishNow(skylineSteps({
    group: new T.Group(), all, near: [], x: 0, y: 0, mobile: true, skylineRange: 2355,
    modelFor() { assert.fail("a simple outline needs no survey mesh"); },
  }));
  assert.deepEqual([...new Set(mesh.userData.rows)], [97001]);
  mesh.geometry.dispose();
  mesh.material.dispose();
});

test("street, courtyard and stepped wings keep the same painted survey planes across block changes", async t => {
  const { fetch, document } = globalThis;
  globalThis.fetch = async url => new Response(readFileSync(new URL("../" + url.split("?")[0], import.meta.url)));
  const lettering = [];
  const { windowSky } = createLighting(new T.DirectionalLight(), new T.HemisphereLight(), new T.Mesh(), new T.FogExp2());
  const ctx = {
    setTransform() {}, beginPath() {}, moveTo() {}, lineTo() {}, closePath() {}, fill() {},
    save() {}, translate() {}, scale() {}, restore() {}, fillRect() {}, strokeRect() {},
    rect() {}, clip() {}, rotate() {}, ellipse() {}, stroke() {},
    createLinearGradient: () => ({ addColorStop() {} }),
    createRadialGradient: () => ({ addColorStop() {} }),
    measureText: () => ({ width: 120 }),
    fillText(text) { lettering.push(text); },
  };
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) };
  t.after(() => {
    globalThis.fetch = fetch;
    if (document) globalThis.document = document;
    else delete globalThis.document;
  });
  const { B, streets } = await readCity();
  for (const [row, x, y, widths] of [
    [5030, 1710, -3980, [27.7, 27.7, 28, 28, 32.3, 32.3, 35.1, 61.5, 61.6, 65.1, 65.4, 94.7, 94.7]],
    [17064, 5080, -6800, [62.9, 63.1, 68.8, 80.7, 96.8, 113.5]],
    [3922, 4690, -6876, [149.3, 149.3, 265.9, 265.9]], // Stratton Student Center
    [4069, 4346, -6596, [13.3, 17.2, 18.5, 26.7, 69.5, 89.1, 90, 211.6, 217.7]],
    [4955, 1633, -4225, [17.4, 17.4, 24.9, 44.8, 45.9, 73.5, 97.2, 97.6, 157.1, 160.1]],
    [11891, -1845, 3678, [13.9, 50, 50, 94.1, 105.2, 105.3]], // Porter platform and elevator
    [9640, -2163, 794, [19.9, 28.5, 40.5, 69.1, 83.4, 89.9]], // 1607 Mass Ave
    [13270, -4350, 6374, [27.3, 27.4, 94.7, 100]], // Frank’s
    [16573, 4736, -6587, [17.1, 17.7, 28.3, 29.4, 39.8, 52.9, 95, 194]], // 106 Vassar St
    [5293, 349, -3211, [29.4, 39.8, 57.9, 79.8, 153.9, 179.7, 198]], // 1000 Mass Ave
    [14508, 2232, -4336, [12.9, 13.1, 13.4, 69.2, 89.7, 90, 90, 119.2, 131.5]], // both tower sides
  ]) {
    assert.equal(await ensureTiles(x, y, true), 0);
    const b = B.find(item => item[4] === row), shape = modelFor(row);
    const near = B.filter(({ box: [l, s, r, n] }) => x + 500 > l && x - 500 < r && y + 500 > s && y - 500 < n);
    for (const mobile of [false, true]) {
      const group = new T.Group();
      const layer = avenueLayer({ all: [], near, streets, x: 1e5, y: -1e5, group, sky: windowSky, mobile, drawRange: 810 });
      for (const distance of [30, 750]) {
        const { faces } = wallPlanes(shape, dimensions(shape), 4, null, null, () => {});
        assert.ok(layer.draw(b, faces, distance));
        const planes = [...new Set(faces.map(([, , r]) => r))].filter(r => r.avenue);
        const drawn = planes.map(r => r.max - r.min).sort((a, b) => a - b);
        assert.equal(drawn.length, widths.length, row + " widths " + drawn);
        assert.ok(drawn.every((w, i) => Math.abs(w - widths[i]) < .11), row + " widths " + drawn);
        for (const r of planes) assert.equal(r.avenue.color.getHex(), studyFor(b)[2]);
      }
      if (row === 13270) {
        // A canopy and the wall behind it both count as painted planes.
        // Only the long frontage can carry the fitted entrance.
        lettering.length = 0;
        layer.finish();
        assert.ok(lettering.includes("STEAKHOUSE") && lettering.includes("2310"));
        dispose(group);
      }
      layer.field.texture.dispose();
    }
    if (row !== 3922) continue;
    // Keep the site identity. Change just the neighbor, then the survey
    // vertices. Neither may inherit the previous exposed wall layout.
    const [l, s, r, n] = b.box;
    const neighbor = Object.assign([null, 0, "BLDG", [[
      [l-8, s-8, r+8, s-8, r+8, n+8, l-8, n+8].map(v => v * 10),
    ]]], { box: [l-8, s-8, r+8, n+8] });
    let originalFaceCount;
    function painted(sites, model) {
      const layer = avenueLayer({ all: [], near: sites, streets, x: 1e5, y: -1e5, group: new T.Group(), mobile: true, drawRange: 810 });
      const { faces } = wallPlanes(model, dimensions(model), 4, null, null, () => {});
      originalFaceCount ??= faces.length;
      assert.equal(faces.length, originalFaceCount);
      layer.draw(b, faces, 30);
      layer.field.texture.dispose();
      return new Set(faces.map(t => t[2]).filter(r => r.avenue)).size;
    }
    assert.equal(painted([...near, neighbor], shape), 1);
    assert.equal(painted(near, shape), 4);
    const { base } = dimensions(shape);
    const low = { ...shape, vertices: shape.vertices.map((v, i) => i % 3 === 2 ? base + (v - base) * .1 : v) };
    assert.equal(painted(near, low), 0);
    assert.equal(painted(near, shape), 4);
  }
});

test("a courtyard return stops at each party wall and rejects a reversed plane", () => {
  const block = (l, s, r, n) => Object.assign(
    ["", 40, "BLDG", [[[l, s, r, s, r, n, l, n].map(x => x * 10)]]], { box: [l, s, r, n] });
  const b = block(0, 0, 80, 10), across = block(26, -15, 50, 0);
  const f = { X: 0, Y: 0, u: 1, v: 0, w: 80, h: 40, row: 17064 };
  const runs = openWallRuns(b, f, [b, across]);
  assert.equal(runs.length, 2);
  assert.ok(runs[0].X + runs[0].w < 26 && runs[1].X > 50 && runs[1].X + runs[1].w < 80);
  assert.deepEqual(openWallRuns(b, { ...f, X: 80, u: -1 }, [b]), []);
  assert.deepEqual(openWallRuns(b, f, [b, block(0, -5, 80, 0)]), []);
});

test("shop, campus and office returns fit their own walls without repeating a street entrance", () => {
  for (const [row, w, h] of [
    [9640, 82, 52.6], [4069, 217, 61], [11126, 111, 18], [6459, 86, 71], [9529, 150, 55],
    [4286, 64, 91], [14052, 302, 56], [17062, 21, 74], [17060, 243, 65],
    [3922, 265, 59], [3741, 17, 21], [11802, 29, 59], [7110, 40, 109],
    [16838, 37, 28], [13202, 47, 14], [12992, 36, 23], [5325, 59, 25],
    [14508, 118, 33], [17034, 47, 43], [12501, 114, 67], [16995, 37, 53],
    [16736, 55, 39], [16981, 86, 59], [16878, 187, 31], [16868, 83, 60],
  ]) {
    const entry = studyFor(rows.get(row)).slice();
    assert.ok(hasReturns(row, entry[1]), String(row));
    entry[4] = "";
    for (const fine of [true, false]) {
      for (const [u, v] of [[0, 1], [-1, 0]]) {
        const frame = { row, X: 0, Y: 0, u, v, w, h, front: false, fine, returnWall: u < 0 ? "rear" : "side" };
        let windows = 0, ornament = 0, highestSill = 0;
        const pen = {
          box(x, y, z, width, high, depth) {
            assert.ok([x, y, z, width, high, depth].every(Number.isFinite), String(row));
            assert.ok(width > 0 && high > 0 && depth > 0, String(row));
            ornament++;
          },
          glass(x, y, z, width, high, kind) {
            assert.ok([x, y, z, width, high].every(Number.isFinite), String(row));
            assert.ok(width > 0 && high > 0, String(row));
            assert.ok(x - width / 2 >= -.01 && x + width / 2 <= w + .01, String(row));
            assert.ok(y >= 0 && y + high <= h + .01, String(row));
            highestSill = Math.max(highestSill, y);
            windows++;
          },
          sign() { assert.fail("repeated lettering on " + row); },
          column() { assert.fail("repeated entrance on " + row); },
        };
        design(frame, pen, entry, false);
        assert.ok(ornament && windows, "missing detail on " + row);
        if (row === 9640) assert.ok(highestSill > 38, "tall setback lost its upper floors");
        if (row === 11126) assert.ok(highestSill < 10, "low shop gained an upper floor");
      }
    }
  }
  assert.ok(!hasReturns(16721, catalog[16721][1]));
});
