import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import * as T from "three";
import { fallback } from "./houses.js";
import { northCatalog } from "./avenue-north.mjs";
import { southCatalog } from "./avenue-south.mjs";
import { catalog, centralCatalog, studyFor, axisSegments, closest, illustrationHeight } from "./avenue-catalog.mjs";
import { avenueLayer, frontFrame, onAvenue } from "./avenue.mjs";
import { dimensions, wallPlanes } from "./building-geometry.mjs";
import { photoLinks } from "./avenue-sources.mjs";
import { design } from "./avenue-design.mjs";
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
  let count = 0;
  for (const b of studies) {
    const suggested = studyFor(b)[3];
    if (!suggested) continue;
    if (centralCatalog[b[4]]) count++;
    assert.equal(b[6], null, "City mesh now available for " + b[4]);
    const snapshot = structuredClone(b);
    const projected = illustrationHeight(b);
    assert.equal(projected, suggested);
    const matched = b.slice();
    matched[6] = ["", 0, "", "", 87.15];
    assert.equal(illustrationHeight(matched), 87.15);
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
  assert.equal(count, 20);
  assert.equal(rows.get(17034)[1], 193.6);
  assert.equal(illustrationHeight(rows.get(17034)), 42.65);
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
  layer.field.texture.dispose();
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
