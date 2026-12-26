import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import * as T from "three";
import { grid, local, sidewalk, stops, onBlock } from "./river-route.mjs";
import { riverPatch, walkingHeight, deckHeight, ramps } from "./river-street.js";
import { drawGround } from "./ground.js";
import { dispose } from "./dispose.js";
import { createWalls } from "./roam.mjs";
import { matchPlaces } from "./places.mjs";

const data = (name) => JSON.parse(gunzipSync(readFileSync(new URL("../walk/" + name, import.meta.url))));
const streets = data("streets.json.gz");
const { B, water } = data("sites.dat");
const center = grid(389, -22);
const finite = (a) => assert.ok(a.every(Number.isFinite));
function scene(study) {
  const g = new T.Group();
  const m = { mat: new T.MeshLambertMaterial(), w: 10, h: 10 };
  const fittings = drawGround(g, streets, water, ...center, { walk: m, solid: m, pave: m, grass: m }, study);
  if (fittings) g.add(fittings);
  return g;
}
function triangles(root) {
  let count = 0;
  root.traverse((obj) => {
    if (obj.isMesh) count += (obj.geometry.index.count / 3) * (obj.isInstancedMesh ? obj.count : 1);
  });
  return count;
}

test("River alignment, endpoints, search and neighboring streets", () => {
  assert.equal(matchPlaces("riverstreet")[0].id, "river");
  for (const [u] of Object.values(stops)) {
    const xy = sidewalk(u);
    assert.ok(onBlock(...xy));
    assert.ok(Math.abs(local(...xy)[0] - u) < 1e-8);
  }
  const [x, y] = grid(-67.89, 0);
  assert.ok(Math.hypot(x - 697.53, y + 5227.019) < 0.001);
  assert.equal(riverPatch(3531.8, -2085.4), null);
  assert.equal(onBlock(3531.8, -2085.4), false);
});

test("walking line clears building footprints and descends at both crossings", () => {
  for (const b of B) {
    const xs = [],
      ys = [];
    for (const [ring] of b[3])
      for (let i = 0; i < ring.length; i += 2) {
        xs.push(ring[i] / 10);
        ys.push(ring[i + 1] / 10);
      }
    b.box = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  }
  const walls = createWalls(B);
  let previous = walkingHeight(...sidewalk(8)),
    worst = 0;
  for (let u = 8; u <= 593; u += 0.25) {
    const point = sidewalk(u);
    assert.equal(walls.inside(...point), false, "footprint at station " + u);
    const h = walkingHeight(...point);
    assert.ok(h >= 0 && h <= 0.39);
    worst = Math.max(worst, Math.abs(h - previous));
    previous = h;
  }
  assert.ok(worst < 0.09, "abrupt height change " + worst);
  for (const u of [142, 401]) assert.equal(walkingHeight(...sidewalk(u)), 0);
  for (const [u, , v, sign] of ramps) {
    assert.ok(deckHeight(u, v) < 0.05);
    assert.ok(deckHeight(u, v + sign * 6) > 0.38);
  }
});

test("a local rebuild exchanges five lamps, adds legible sign and paint batches, and leaves the GIS intact", (t) => {
  const original = scene(null);
  const patch = riverPatch(...center);
  const lights = streets.lights.filter(([x, y]) => patch.replaceLamp(x / 10, y / 10));
  assert.equal(lights.length, 5);
  const next = scene(patch);
  const study = next.children.at(-1);
  assert.equal(study.children.length, 6);
  assert.equal(next.userData.lampHeads.length, original.userData.lampHeads.length);
  for (const head of next.userData.lampHeads) finite(head.toArray());
  const codes = study.children.at(-1).userData.codes;
  for (const code of [
    "River",
    "Pleasant",
    "Cottage",
    "Kinnaird",
    "William",
    "cross",
    "oneWay",
    "BUS",
    "ONLY",
    "bike",
    "right",
  ])
    assert.ok(codes.includes(code), code);
  next.traverse((mesh) => {
    if (!mesh.isMesh) return;
    if (mesh.isInstancedMesh) finite(mesh.instanceMatrix.array);
    for (const attr of Object.values(mesh.geometry.attributes)) finite(attr.array);
    const { index, attributes } = mesh.geometry;
    assert.ok(index.array.every((i) => i >= 0 && i < attributes.position.count));
  });
  const restored = scene(null);
  for (const [i, m] of restored.children.entries()) {
    assert.deepEqual(m.geometry.index.array, original.children[i].geometry.index.array);
    assert.deepEqual(
      m.geometry.attributes.position.array,
      original.children[i].geometry.attributes.position.array,
    );
  }
  t.diagnostic(
    "Ground triangles " + triangles(original) + " GIS / " + triangles(next) + " study, 6 extra meshes.",
  );
  for (const group of [original, next, restored]) dispose(group);
});
