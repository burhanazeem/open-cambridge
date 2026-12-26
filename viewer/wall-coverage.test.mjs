import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import * as T from "three";
import { dimensions, fallback, wallPlanes } from "./building-geometry.mjs";
import { axisSegments } from "./avenue-catalog.mjs";
import { frontFrame, exposedReturn } from "./avenue.mjs";
import { readCity } from "./context.js";
import { frontageStyle, relief } from "./frontage.js";
import { ensureTiles, shellInputs } from "./houses.js";

const facesOf = shape => wallPlanes(shape, dimensions(shape), null, null, null, () => {}).faces;

function strips(...spans) {
  const vertices = [], index = [];
  for (const [x, X, y, Y, low = 0, high = 24] of spans) {
    const n = vertices.length / 3;
    vertices.push(x, y, low, X, Y, low, X, Y, high, x, y, high);
    index.push(n, n + 1, n + 2, n, n + 2, n + 3);
  }
  return { vertices, index, floor: 0 };
}

test("connected coplanar triangles share a run even when the bridge arrives last", () => {
  const shape = strips([0, 10, 0, 0], [20, 35, 0, 0], [10, 20, 0, 0],
    [40, 60, 0, 0], [60, 70, 0, 0, 24, 30], [0, 35, 0.2, 0.2]);
  for (const reversed of [false, true]) {
    if (reversed) shape.index.reverse();
    const copy = structuredClone(shape);
    const runs = [...new Set(facesOf(shape).map(t => t[2]))];
    assert.equal(runs.length, 4);
    assert.deepEqual(runs.map(r => r.max - r.min).sort((a, b) => a - b), [10, 20, 35, 35]);
    assert.deepEqual(shape, copy);
  }
});

test("a detached upper panel does not interrupt a continuous ground-floor run", () => {
  const shape = strips([0, 10, 0, 0], [4, 8, 0, 0, 32, 38], [10, 20, 0, 0]);
  const faces = facesOf(shape);
  assert.equal(new Set(faces.map(t => t[2])).size, 2);
  assert.equal(faces[0][2], faces[4][2]);
  assert.notEqual(faces[0][2], faces[2][2]);
  assert.deepEqual([faces[0][2].min, faces[0][2].max], [0, 20]);
});

test("a later vertical connector joins both runs and reassigns earlier faces", () => {
  const shape = strips([0, 12, 0, 0, 0, 8], [0, 12, 0, 0, 14, 24], [8, 12, 0, 0, 8, 14]);
  const faces = facesOf(shape);
  assert.equal(new Set(faces.map(t => t[2])).size, 1);
  assert.deepEqual([faces[0][2].lo, faces[0][2].hi], [0, 24]);
});

test("large meshes join the halves of a wall across an angular bin boundary", () => {
  const spans = Array.from({ length: 260 }, (_, i) => [0, 28, i * 4, i * 4]);
  const shape = strips(...spans);
  shape.vertices[10] -= 0.002;
  const faces = facesOf(shape);
  assert.equal(faces[0][2], faces[1][2]);
  assert.equal(new Set(faces.map(t => t[2])).size, spans.length);
});

function glazing(b, shape) {
  const group = new T.Group();
  const mat = new T.MeshLambertMaterial();
  const kit = relief(group, { solid: { mat }, glass: { mat }, brick: { mat } });
  const { faces, levels } = wallPlanes(shape, dimensions(shape), b[7]?.[2], b[8]?.[2], null, () => {});
  kit.building(b, faces, levels, null, frontageStyle(b, b[7]?.[0] || "wood"), 30, null);
  kit.flush();
  const mesh = group.getObjectByName("Glazing");
  const planes = [];
  for (let i = 0; i < (mesh?.count || 0); i++) {
    const matrix = new T.Matrix4();
    mesh.getMatrixAt(i, matrix);
    const m = matrix.elements;
    assert.equal(mesh.userData.instances[i], b[4]);
    planes.push({ x: m[12], y: -m[14], nx: m[8], ny: -m[10], top: m[13] + m[5] / 2 });
  }
  for (const child of group.children) {
    child.geometry.dispose();
    child.dispose();
  }
  mat.dispose();
  return planes;
}

test("a detached run stays glazed when the shared normal drifts within wall tolerance", () => {
  const b = ["wings", 24, "BLDG", [[[0, 0, 500, 0, 500, 200, 0, 200]]], 90901];
  b.box = [0, 0, 50, 20];
  const panels = glazing(b, strips([0, 10, 0, 0], [25, 50, -.035, .035]));
  assert.ok(panels.some(p => p.x > 25 && p.ny < -.99));
  assert.ok(panels.every(p => p.x <= 10 || p.x >= 25));
});

test("narrow parapets do not raise windows above their continuous backing", () => {
  const b = ["shop", 12, "BLDG", [[[0, 0, 400, 0, 400, 200, 0, 200]]], 90902];
  b.box = [0, 0, 40, 20];
  const panels = glazing(b, strips([0, 40, 0, 0, 0, 10], [0, 1, 0, 0, 10, 12], [39, 40, 0, 0, 10, 12]));
  assert.ok(panels.some(p => p.x > 10 && p.x < 30));
  assert.ok(panels.every(p => p.top < 10 && p.ny < -.99));
});

test("glazing below a lintel faces each wing's exterior and leaves the passage open", () => {
  const b = ["arch", 22, "BLDG", [
    [[0, 0, 170, 0, 170, 200, 0, 200]],
    [[280, 0, 380, 0, 380, -200, 280, -200]],
  ], 90903];
  b.box = [0, -20, 38, 20];
  const panels = glazing(b, strips([0, 17, 0, 0, 0, 16], [28, 38, 0, 0, 0, 16], [0, 28, 0, 0, 16, 22]));
  assert.ok(panels.some(p => p.x < 17) && panels.some(p => p.x > 28));
  assert.ok(panels.every(p => (p.x < 17 && p.ny < -.99) || (p.x > 28 && p.ny > .99)));
});

test("courtyard glazing faces into the open court, including reversed mesh winding", () => {
  const b = ["court", 25, "BLDG", [[
    [0, 0, 800, 0, 800, 800, 0, 800],
    [200, 200, 200, 600, 600, 600, 600, 200],
  ]], 90900];
  b.box = [0, 0, 80, 80];
  const shape = fallback(b);
  for (const reversed of [false, true]) {
    if (reversed) shape.index.reverse();
    const panels = glazing(b, shape);
    const courtyard = panels.filter(p => p.x > 20 && p.x < 60 && p.y > 20 && p.y < 60);
    assert.ok(courtyard.length > 0);
    assert.equal(new Set(courtyard.map(p => p.nx + "/" + p.ny)).size, 4);
    assert.ok(courtyard.every(p => (40 - p.x) * p.nx + (40 - p.y) * p.ny > 0));
  }
});

test("a supported corner can turn the storefront, but not through a neighbouring building", () => {
  const b = ["shop", 30, "BLDG", [[[0, 0, 400, 0, 400, 600, 0, 600]]], 90801];
  const front = { X: 0, Y: 0, u: 1, v: 0, w: 40 };
  const side = { X: 40, Y: 0, u: 0, v: 1, w: 60, h: 30 };
  const other = ["next", 30, "BLDG", [[[400, 0, 800, 0, 800, 600, 400, 600]]], 90802];
  other.box = [40, 0, 80, 60];
  assert.ok(exposedReturn(b, side, front, [b]));
  assert.ok(!exposedReturn(b, side, front, [b, other]));
  const wing = ["wing", 15, "BLDG", [[[400, 80, 600, 80, 600, 160, 400, 160]]], 90803];
  wing.box = [40, 8, 60, 16];
  assert.ok(!exposedReturn(b, side, front, [b, wing]));
  assert.ok(!exposedReturn(b, { ...side, w: 8 }, front, [b]));
  assert.ok(!exposedReturn(b, { ...side, v: -1 }, front, [b]));
  assert.ok(!exposedReturn(b, { ...side, Y: 20 }, front, [b]));
});

test("the snapshot has outward glazing at three known blank sides and a supported Porter entry", async t => {
  t.mock.method(globalThis, "fetch", async path => new Response(
    readFileSync(new URL("../" + path, import.meta.url))));
  const { B, streets } = await readCity();
  const cases = [
    [13425, -5991.69, 6698.97, 0.9993, 0.0366],
    [16585, 2198.3, -6007.05, -0.5938, -0.8046],
    [14878, 3960.04, -3500.21, 0.4429, 0.8965],
    [11891],
  ];
  for (const [row, x, y, nx, ny] of cases) {
    const b = B.find(b => b[4] === row);
    assert.equal(await ensureTiles(b.box[0], b.box[1]), 0);
    const { model } = shellInputs([b], 1e5, 1e5).houses[0];
    assert.ok(model);
    if (row === 11891) {
      const lines = axisSegments(streets.paths);
      const faces = facesOf(model);
      assert.ok([...new Set(faces.map(t => t[2]))].some(r =>
        frontFrame(b, r, faces.filter(t => t[2] === r), lines)?.front));
      continue;
    }
    const side = glazing(b, model).filter(p =>
      Math.abs((p.x - x) * nx + (p.y - y) * ny) < 1 &&
      Math.abs((p.x - x) * ny - (p.y - y) * nx) < 18 &&
      p.nx * nx + p.ny * ny > 0.99);
    assert.ok(side.length >= 4, "missing panes on row " + row);
  }
});
