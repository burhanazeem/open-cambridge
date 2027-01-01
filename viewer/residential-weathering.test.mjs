import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { weatheredHome, residentialMarks } from "./residential-weathering.mjs";
import { seatBuildings } from "./terrain.js";
import { grassFinish } from "./memorial-lawn.mjs";
import { summerGround } from "./summer-ground.mjs";
import { summerTurfSteps } from "./summer-turf.mjs";
import { finishNow } from "./slices.mjs";

const eligible = new Set([37]);
function sample() {
  const b = [0, 21, "BLDG", [[[0,0,320,0,320,-150,0,-150]]], 37];
  b.residential = true;
  b.box = [0,-15,32,0];
  return b;
}
function panes() {
  const glass = [];
  for (let x = 3; x < 32; x += 5) for (const center of [5.4,15.4])
    for (const dy of [2.2, 0]) glass.push([37, x, .066, center + dy, 0, 1, 2.88, 2.2]);
  return glass;
}

test("only a fixed subset of ordinary homes can receive weathering", () => {
  const b = sample(), home = { ordinary: true };
  let count = 0;
  for (let row = 0; row < 1000; row++) {
    b[4] = row;
    if (weatheredHome(b, home)) count++;
    assert.equal(weatheredHome(b, undefined), false);
    assert.equal(weatheredHome(b, { ...home, spec: {} }), false);
    assert.equal(weatheredHome(b, home, true), false);
  }
  assert.ok(count > 510 && count < 610);
});

test("runoff follows accepted panes, one tint per duplicated footing, with stable placement on grade", () => {
  const foot = [37, 16, .04, .875, 0, 1, 30, 1.75, .13], glass = panes();
  const group = new T.Group();
  const mesh = residentialMarks(group, eligible, glass, [foot, foot]);
  const repeat = residentialMarks(new T.Group(), eligible, glass, [foot]);
  assert.equal(group.children.length, 1);
  assert.deepEqual(group.userData.weathered, eligible);
  assert.ok(mesh.isInstancedMesh && mesh.material.transparent && !mesh.material.depthWrite && !mesh.castShadow);
  assert.equal(mesh.material.blending, T.MultiplyBlending);
  assert.equal(mesh.material.premultipliedAlpha, true, "WebGL must multiply the wall rather than draw a white patch");
  const m = mesh.instanceMatrix.array, weather = mesh.geometry.getAttribute("weather");
  assert.ok(m.every(Number.isFinite));
  assert.deepEqual(m, repeat.instanceMatrix.array);
  assert.deepEqual(weather.array, repeat.geometry.attributes.weather.array);
  assert.ok(mesh.count > 1 && mesh.count < glass.length / 2 + 1);
  for (let i = 0; i < mesh.count - 1; i++) {
    const j = 16 * i;
    assert.ok(weather.getY(i) > 0);
    assert.ok(glass.some(([, x,, center,,,, h], k) =>
      k % 2 && x === m[j + 12] && Math.abs(m[j + 13] + m[j + 5] / 2 - center + h / 2 + .13) < .001));
  }
  assert.ok(weather.getY(mesh.count - 1) < 0);
  const before = m.slice(), b = sample();
  const sites = seatBuildings(group, { enabled:true, elevationAt:() => 11 }, {find:() => b, plain:false, mats:{}});
  for (let j = 13; j < m.length; j += 16) assert.ok(Math.abs(m[j] - before[j] - sites.get(b).base) < .0001);
  assert.equal(residentialMarks(new T.Group(), new Set(), glass, [foot]), undefined);
  assert.equal(residentialMarks(new T.Group(), eligible, glass.filter((a, i) => i % 2), []), undefined);
});

test("dry patches use the existing growth sample at matching blade and ground coordinates", () => {
  const group = new T.Group(), lawn = new T.Mesh(new T.PlaneGeometry(25,25).rotateX(-Math.PI/2), new T.MeshLambertMaterial());
  lawn.name = "Ground and verges";
  lawn.geometry.translate(0,.31,0);
  lawn.material.onBeforeCompile = grassFinish;
  group.add(lawn);
  summerGround(group, true);
  finishNow(summerTurfSteps(group, {elevationAt:() => 0}, 0, 0, true));
  const shader = mesh => {
    const model = { ...T.ShaderLib.lambert, uniforms:{} };
    mesh.material.onBeforeCompile(model);
    return model;
  };
  const ground = shader(lawn), blades = shader(group.getObjectByName("Summer lawn blades"));
  assert.equal(ground.uniforms.turfTile.value, blades.uniforms.turfTile.value);
  assert.match(ground.fragmentShader, /dot\(summerFt,vec2\(\.043,\.067\)\)/);
  assert.match(blades.vertexShader, /dot\(foot\.xz,vec2\(\.043,\.067\)\)/);
  for (const code of [ground.fragmentShader, blades.vertexShader]) {
    assert.equal((code.match(/float straw =/g) ?? []).length, 1);
    assert.match(code, /\.74\*growth\.g\+\.26\*growth\.b\+drift/);
  }
});
