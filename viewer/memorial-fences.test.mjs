import * as T from "three";
import test from "node:test";
import assert from "node:assert/strict";
import { addFences } from "./memorial-fences.mjs";
import route from "../walk/memorial-route.json" with { type: "json" };
import { path } from "./memorial-course.mjs";

test("Parkway fences, walls and hedge solids clear the westbound line", () => {
  const scene = new T.Scene();
  const layer = addFences(scene, route);
  const matrix = new T.Matrix4(),
    center = new T.Vector3();
  const cells = new Map();
  // The path samples are five feet apart. Allow 3 ft for interpolation.
  const id = (x, z) => Math.floor(x / 50) * 10000 + Math.floor(z / 50);
  for (const [x, y] of path) {
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++) {
        const k = id(x + i * 50, -y + j * 50);
        if (!cells.has(k)) cells.set(k, []);
        cells.get(k).push([x, -y]);
      }
  }
  assert.ok(layer.children.length > 0);
  for (const mesh of layer.children)
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, matrix);
      assert.ok(matrix.elements.every(Number.isFinite));
      const a = matrix.elements;
      const w = Math.hypot(a[0], a[2]),
        depth = Math.hypot(a[8], a[10]);
      center.setFromMatrixPosition(matrix);
      const steps = Math.ceil(w / 4);
      for (let j = 0; j <= steps; j++) {
        const x = center.x + a[0] * (j / steps - 0.5),
          z = center.z + a[2] * (j / steps - 0.5);
        for (const [cx, cz] of cells.get(id(x, z)) || []) {
          assert.ok((x - cx) ** 2 + (z - cz) ** 2 > (15 + depth / 2) ** 2);
        }
      }
    }
});
