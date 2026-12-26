import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { afterRain } from "./rain.js";
import { disposeMaterials } from "./dispose.js";

test("rain shaders outlive the old block for one frame and leave the street texture intact", () => {
  const scene = new T.Scene(), ground = new T.Group(), deferred = new Set();
  ground.userData.lampHeads = [new T.Vector3(10, 22, 8)];
  const map = new T.Texture(), source = new T.MeshLambertMaterial({ map });
  const street = new T.Mesh(new T.PlaneGeometry(), source);
  ground.add(street);
  const effect = afterRain(scene, {}, ground, new T.Group(), { walk: { mat: source } }, null);
  let maps = 0, programs = 0;
  map.addEventListener("dispose", () => maps++);
  street.material.addEventListener("dispose", () => programs++);
  effect.dispose(deferred);
  assert.equal(street.material, source);
  assert.equal(programs, 0);
  assert.equal(scene.children.length, 0);
  disposeMaterials(deferred);
  assert.equal(programs, 1);
  assert.equal(maps, 0);
  assert.equal(deferred.size, 0);
});
