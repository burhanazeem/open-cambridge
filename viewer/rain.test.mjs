import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { afterRain, paneLevel, precipitation, reflectCamera } from "./rain.js";

test("Mirror camera leaves street points on the same pixel column and flips their rows", () => {
  const cam = new T.PerspectiveCamera(65, 1.6, 0.35, 1450);
  const mirror = new T.PerspectiveCamera();
  cam.position.set(5855, 5.75, 2447);
  cam.lookAt(5860, 8, 2437);
  cam.updateMatrixWorld();
  reflectCamera(cam, mirror, new T.Vector3());
  mirror.updateMatrixWorld();
  const point = new T.Vector3(5880, 0, 2375);
  const a = point.clone().project(cam);
  const b = point.clone().project(mirror);
  assert.ok(Math.abs(a.x - b.x) < 1e-9);
  assert.ok(Math.abs(a.y + b.y) < 1e-9);
  assert.equal(mirror.position.y, -cam.position.y);
});

test("Window light is stable at a given location regardless of tile order", () => {
  const samples = Array.from({ length: 30 }, (_, i) => [5855 + i * 4.5, 10, 2447]);
  const levels = samples.map((p) => paneLevel(...p));
  assert.ok(levels.includes(0) && levels.some((n) => n > 0));
  assert.deepEqual(
    levels,
    samples
      .reverse()
      .map((p) => paneLevel(...p))
      .reverse(),
  );
});

test("An evening pass restores the main view and releases its extra lights and materials", () => {
  const city = new T.Scene(),
    ground = new T.Group(),
    buildings = new T.Group();
  const dome = new T.Object3D(),
    cam = new T.PerspectiveCamera();
  const source = new T.MeshLambertMaterial();
  const mesh = new T.Mesh(new T.PlaneGeometry(), source);
  ground.add(mesh);
  ground.userData.lampHeads = Array.from({ length: 9 }, (_, i) => new T.Vector3(i * 20, 23, 0));
  let target;
  const renderer = {
    getDrawingBufferSize: (size) => size.set(3000, 2000),
    setRenderTarget: (value) => {
      target = value;
    },
    render: () => {
      assert.equal(mesh.visible, false);
      assert.equal(target.width, 760);
      throw new Error("test interruption");
    },
  };
  const effect = afterRain(
    city,
    renderer,
    ground,
    buildings,
    { walk: { mat: source }, pave: { mat: null } },
    dome,
  );
  assert.notEqual(mesh.material, source);
  assert.equal(city.children.filter((c) => c.isPointLight).length, 4);
  assert.throws(() => effect.beforeDraw(cam), /test interruption/);
  assert.equal(mesh.visible, true);
  assert.equal(target, null);
  effect.dispose();
  assert.equal(city.children.length, 0);
  assert.equal(mesh.material, source);
});

test("Dry nights light windows and lamp heads without a reflection pass or extra point lights", () => {
  const city = new T.Scene(), ground = new T.Group(), buildings = new T.Group();
  ground.userData.lampHeads = [new T.Vector3(2, 23, 4)];
  const pane = new T.Mesh(new T.PlaneGeometry(), new T.MeshLambertMaterial());
  pane.name = "Glazing";
  buildings.add(pane);
  const original = pane.material;
  const renderer = { getDrawingBufferSize: size => size.set(800, 600) };
  const lateNight = { value: true };
  const effect = afterRain(city, renderer, ground, buildings, null, null, false, lateNight);
  effect.beforeDraw(new T.PerspectiveCamera());
  assert.equal(city.children.length, 1);
  assert.ok(city.children[0].isPoints);
  assert.equal(city.children[0].material.uniforms.height.value, 600);
  assert.notEqual(pane.material, original);
  const shader = { ...T.ShaderLib.lambert, uniforms: {} };
  pane.material.onBeforeCompile(shader);
  assert.equal(shader.uniforms.lateNight, lateNight, "dry lamps update even when the batch stays in place");
  effect.dispose();
  assert.equal(pane.material, original);
  assert.equal(city.children.length, 0);
});

test("Rain and snow each use one depth-tested batch of 400 immutable seeds", () => {
  for (const kind of ["rain", "snow"]) {
    const drops = precipitation(kind, 1.55);
    assert.ok(drops.isPoints);
    assert.equal(drops.geometry.attributes.position.count, 400);
    assert.equal(drops.material.uniforms.snow.value, kind === "snow");
    assert.equal(drops.material.uniforms.pixelRatio.value, 1.55);
    assert.deepEqual(drops.material.uniforms.wind.value.toArray(), [0, 0]);
    assert.ok(drops.material.depthTest && !drops.material.depthWrite);
    assert.equal(drops.frustumCulled, false);
    drops.geometry.dispose();
    drops.material.dispose();
  }
});

test("rain reuses the reflection size and lamp order while looking around", (t) => {
  const city = new T.Scene(), ground = new T.Group(), cam = new T.PerspectiveCamera();
  const heads = ground.userData.lampHeads = [10, -10, 40, 50, 60].map(x => new T.Vector3(x, 20, 0));
  const distances = t.mock.method(heads[0], "distanceToSquared");
  let width = 900, target;
  const renderer = {
    getDrawingBufferSize: size => size.set(width, 600),
    setRenderTarget(value) { if (value) target = value; },
    render: t.mock.fn(),
  };
  const rain = afterRain(city, renderer, ground, new T.Group(), {}, new T.Object3D());
  rain.beforeDraw(cam);
  const resize = t.mock.method(target, "setSize");
  distances.mock.resetCalls();
  cam.rotation.y = Math.PI;
  rain.beforeDraw(cam);
  assert.equal(distances.mock.callCount(), 0);
  assert.equal(resize.mock.callCount(), 0);
  assert.equal(renderer.render.mock.callCount(), 2);

  const first = city.children.find(c => c.isPointLight);
  cam.position.x = -20;
  width = 1200;
  rain.beforeDraw(cam);
  assert.equal(first.position.x, -10);
  assert.equal(resize.mock.callCount(), 1);
  assert.equal(target.width, 600);
  cam.position.x = 0;
  rain.beforeDraw(cam);
  assert.equal(first.position.x, 10, "equal distances keep the original fixture order");
  rain.dispose();
});
