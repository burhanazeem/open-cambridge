import assert from "node:assert/strict";
import test from "node:test";
import * as T from "three";
import { addPaths, bikePath } from "./memorial-paths.mjs";
import { addPark } from "./memorial-park.mjs";
import { addFences } from "./memorial-fences.mjs";
import { addRoad } from "./memorial-road.mjs";
import { addWaterfront } from "./memorial-waterfront.mjs";
import route from "../walk/memorial-route.json" with { type: "json" };
import data from "../walk/memorial-paths.json" with { type: "json" };
import { path } from "./memorial-course.mjs";

test("The ride runs continuously between the bridges on the river side of the roadway", () => {
  assert.equal(bikePath.length, path.length);
  assert.equal(data.widths.length, bikePath.length);
  assert.equal(data.crossings.length, 6);
  for (let i = 0; i < bikePath.length; i++) {
    const [x, y, h] = bikePath[i];
    assert.ok(bikePath[i].every(Number.isFinite) && h > 0.39 && data.widths[i] >= 6.5);
    if (i) {
      const [a, b] = bikePath[i - 1];
      const step = Math.hypot(x - a, y - b);
      assert.ok(step > 4 && step < 6, "spacing at " + i + " is " + step);
    }
    for (let j = Math.max(0, i - 110); j < Math.min(path.length, i + 110); j++) {
      const [e, n] = path[j];
      assert.ok((e - x) ** 2 + (n - y) ** 2 > 35 ** 2);
    }
  }
  const layer = addPaths(new T.Scene(), route);
  assert.ok(layer.children.length > 0);
  for (const mesh of layer.children) {
    for (const attr of Object.values(mesh.geometry.attributes)) assert.ok(attr.array.every(Number.isFinite));
    assert.ok(mesh.geometry.index.array.every((i) => i < mesh.geometry.attributes.position.count));
  }
});

test("All bike segments clear bridge decks, guardrails, fences and low park geometry", () => {
  const scene = new T.Scene();
  addPark(scene, route);
  addFences(scene, route);
  addRoad(scene);
  addPaths(scene, route);
  addWaterfront(scene, route);
  scene.updateMatrixWorld(true);
  // Broad phase grid over the whole route. Each conservative box spans a
  // full station interval plus rider width, from above paint to camera.
  const cells = new Map(),
    key = (x, z) => x * 10000 + z;
  function candidates(box, fn) {
    for (let x = Math.floor(box.min.x / 32); x <= Math.floor(box.max.x / 32); x++)
      for (let z = Math.floor(box.min.z / 32); z <= Math.floor(box.max.z / 32); z++) fn(key(x, z));
  }
  for (let i = 1; i < bikePath.length; i++) {
    const [x, y] = bikePath[i - 1],
      [a, b] = bikePath[i];
    const box = new T.Box3(
      new T.Vector3(Math.min(x, a) - 2.85, 0.55, Math.min(-y, -b) - 2.85),
      new T.Vector3(Math.max(x, a) + 2.85, 7.7, Math.max(-y, -b) + 2.85),
    );
    const frame = new T.Matrix4().makeRotationY(Math.atan2(b - y, a - x));
    frame.setPosition((x + a) * 0.5, 0, -(b + y) * 0.5).invert();
    const length = Math.hypot(a - x, b - y) / 2;
    const corridor = new T.Box3(
      new T.Vector3(-length - 0.2, 0.55, -2.85),
      new T.Vector3(length + 0.2, 7.7, 2.85),
    );
    candidates(box, (id) => {
      if (!cells.has(id)) cells.set(id, []);
      cells.get(id).push({ box, i, corridor, frame });
    });
  }
  const localTriangle = new T.Triangle(),
    triangle = new T.Triangle(),
    bounds = new T.Box3(),
    matrix = new T.Matrix4(),
    hits = new Set();
  scene.traverse((mesh) => {
    if (!mesh.isMesh || mesh.material.transparent) return;
    const g = mesh.geometry,
      p = g.attributes.position,
      count = g.index?.count ?? p.count;
    if (!g.boundingBox) g.computeBoundingBox();
    const point = (v, j) => v.fromBufferAttribute(p, g.index ? g.index.getX(j) : j).applyMatrix4(matrix);
    for (let n = 0; n < (mesh.isInstancedMesh ? mesh.count : 1); n++) {
      if (mesh.isInstancedMesh) {
        mesh.getMatrixAt(n, matrix);
        matrix.premultiply(mesh.matrixWorld);
      } else matrix.copy(mesh.matrixWorld);
      bounds.copy(g.boundingBox).applyMatrix4(matrix);
      if (bounds.max.y < 0.55 || bounds.min.y > 7.7) continue;
      let local = false;
      candidates(bounds, (id) => {
        if (cells.has(id)) local = true;
      });
      if (!local) continue;
      for (let j = 0; j < count; j += 3) {
        point(triangle.a, j);
        point(triangle.b, j + 1);
        point(triangle.c, j + 2);
        bounds.makeEmpty().expandByPoint(triangle.a).expandByPoint(triangle.b).expandByPoint(triangle.c);
        if (bounds.max.y < 0.55 || bounds.min.y > 7.7) continue;
        candidates(bounds, (id) => {
          for (const { box, i, corridor, frame } of cells.get(id) || []) {
            if (!box.intersectsBox(bounds)) continue;
            localTriangle.a.copy(triangle.a).applyMatrix4(frame);
            localTriangle.b.copy(triangle.b).applyMatrix4(frame);
            localTriangle.c.copy(triangle.c).applyMatrix4(frame);
            if (corridor.intersectsTriangle(localTriangle))
              hits.add(
                (mesh.name || mesh.parent.name) +
                  " " +
                  i * 5 +
                  " " +
                  matrix.elements[12].toFixed(1) +
                  "/" +
                  (-matrix.elements[14]).toFixed(1),
              );
          }
        });
      }
    }
  });
  assert.deepEqual([...hits], []);
});

test("Gravel edges preserve the mapped area and sit flush with Walk's footpaths", () => {
  // Compute the source area independently, with inner rings subtracted.
  let source = 0;
  for (const [concrete, holes, points] of data.paving) {
    if (concrete) continue;
    const starts = [0, ...holes, points.length / 3];
    for (let r = 1; r < starts.length; r++) {
      let twice = 0;
      for (let i = starts[r - 1]; i < starts[r]; i++) {
        const j = i + 1 === starts[r] ? starts[r - 1] : i + 1;
        twice += points[i * 3] * points[j * 3 + 1] - points[j * 3] * points[i * 3 + 1];
      }
      source += (Math.abs(twice) / 200) * (r === 1 ? 1 : -1);
    }
  }
  const paths = addPaths(new T.Scene(), route, undefined, true);
  let total = 0,
    inside = 0,
    edge = 0;
  for (const mesh of paths.children) {
    const { position: p, uv } = mesh.geometry.attributes;
    const ix = mesh.geometry.index.array;
    for (let i = 0; i < ix.length; i += 3) {
      const a = ix[i],
        b = ix[i + 1],
        c = ix[i + 2];
      if (uv.getX(a) !== 2) continue;
      for (const id of [a, b, c]) {
        assert.equal(uv.getX(id), 2);
        assert.ok(Math.abs(p.getY(id) - 0.365) < 1e-6);
        const d = uv.getY(id);
        assert.ok(d >= 0 && d <= 3.201);
        if (d < 0.001) edge++;
        if (d > 0.7) inside++;
      }
      total +=
        Math.abs(
          (p.getX(b) - p.getX(a)) * (p.getZ(c) - p.getZ(a)) - (p.getX(c) - p.getX(a)) * (p.getZ(b) - p.getZ(a)),
        ) / 2;
    }
  }
  assert.ok(inside > 100 && edge > 100);
  assert.ok(Math.abs(total / source - 1) < 0.0001, [total, source]);
});
