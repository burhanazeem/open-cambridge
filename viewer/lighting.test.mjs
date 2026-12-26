import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { createLighting, lightName } from "./lighting.js";

function setup() {
  const sun = new T.DirectionalLight();
  const fill = new T.HemisphereLight();
  const dome = new T.Mesh();
  const fog = new T.FogExp2();
  const background = new T.Color(0xcfe6ee);
  const lighting = createLighting(sun, fill, dome, fog, background);
  return { sun, fill, dome, fog, lighting, background };
}

test("Unrecognized lighting links open in daylight", () => {
  assert.equal(lightName(null), "springAfterRain");
  for (const key of ["day", "", "constructor", "__proto__", "eclipse"]) {
    assert.equal(lightName(key), "day");
  }
});

test("Every sky draws at far depth after opaque buildings and before transparent weather", () => {
  const { dome, lighting } = setup();
  const live = { name: "rain", offset: [120, 90, 50], cloudBias: 0.3, nightFactor: 0.2 };
  for (const name of ["day", "morning", "golden", "autumn", "springAfterRain", "blueHourEmber", "rain", "live", "day"]) {
    lighting.set(name, false, false, live);
    const material = dome.material;
    assert.ok(dome.visible && dome.renderOrder > 0 && dome.renderOrder < 20);
    assert.equal(material.transparent, false);
    assert.equal(material.depthTest, true);
    assert.equal(material.depthFunc, T.LessEqualDepth);
    assert.equal(material.depthWrite, false);
    const shader = { vertexShader: material.vertexShader ?? T.ShaderLib.basic.vertexShader };
    material.onBeforeCompile(shader);
    assert.match(shader.vertexShader, /gl_Position\s*=.*\.xyww;/, name);
  }
});

test("The sky follows the sun when the scene moves between blocks", () => {
  const { sun, lighting, dome } = setup();
  for (const name of ["morning", "golden", "springAfterRain", "blueHourEmber"]) {
    lighting.set(name, false);
    for (const [x, y] of [
      [0, 0],
      [5855, -2447],
    ]) {
      lighting.aim(x, y);
      const ray = sun.position.clone().sub(sun.target.position).normalize();
      assert.equal(Math.sign(ray.x), ["morning", "springAfterRain"].includes(name) ? 1 : -1);
      assert.ok(ray.y > 0);
      assert.ok(ray.distanceTo(dome.material.uniforms.towardSun.value) < 1e-6);
    }
  }
});

test("Geometry ignores the light preset and restores the original neutral view", () => {
  const { sun, fill, dome, fog, lighting } = setup();
  const material = dome.material;
  for (const name of ["morning", "golden", "rain", "day", "springAfterRain", "blueHourEmber"]) {
    lighting.set(name, false);
    assert.ok(dome.visible);
    assert.ok(sun.castShadow);
    lighting.set(name, true);
    lighting.aim(0, 0);
    assert.equal(dome.visible, false);
    assert.equal(sun.castShadow, false);
    assert.equal(dome.material, material);
    assert.equal(sun.intensity, 1.65);
    assert.deepEqual(sun.position.toArray(), [119, 228, 145]);
    assert.equal(fill.color.getHex(), 0xf6fbff);
    assert.equal(fill.groundColor.getHex(), 0xeadac8);
    assert.equal(fog.color.getHex(), 0xe7e8dc);
  }
});

test("Street and rooftop cameras preserve their original haze outside the new presets", () => {
  const { fog, lighting } = setup();
  for (const [name, density, transmission] of [
    ["springAfterRain", 0.00115, [0.9953, 0.9207, 0.6212]],
    ["blueHourEmber", 0.00139, [0.9931, 0.8862, 0.4988]],
  ]) {
    assert.equal(lightName(name), name);
    for (const roof of [false, true]) {
      lighting.set(name, false);
      lighting.setFog(false, roof);
      assert.equal(fog.density, density);
      for (const [i, distance] of [60, 250, 600].entries()) {
        const visible = Math.exp(-((fog.density * distance) ** 2));
        assert.ok(Math.abs(visible - transmission[i]) < 0.0001);
      }
      lighting.set(name, true);
      lighting.setFog(true, roof);
      assert.equal(fog.density, 0);
      for (const legacy of ["day", "morning", "golden", "rain"]) {
        lighting.set(legacy, false);
        lighting.setFog(false, roof);
        assert.equal(fog.density, roof ? 0.00194 : 0.0037);
      }
    }
  }
});

test("The new skies reset foliage, mobile shading and rain uniforms when switched", () => {
  const { sun, fill, dome, fog, background, lighting } = setup();
  const tree = new T.Mesh();
  const trees = new T.Group().add(tree);
  for (const [name, flat, strength, ambient, leaves, haze, top, horizon, halo] of [
    ["springAfterRain", 0xc9dbeb, 1.55, 1.95, 0xeef6e0, 0xe2eaee, 0x9dbfe3, 0xeef0ea, 0xfff2da],
    ["blueHourEmber", 0x4a5578, 0.36, 1.48, 0xb8c3ce, 0x5c6b8d, 0x1e3465, 0xc68c74, 0xffbd88],
  ]) {
    lighting.set("rain", false);
    assert.equal(dome.material.uniforms.dusk.value, 1);
    assert.equal(lighting.set(name, false, true), false);
    assert.equal(sun.castShadow, false);
    assert.equal(dome.visible, true);
    assert.equal(background.getHex(), flat);
    assert.equal(sun.intensity, strength);
    assert.equal(fill.intensity, ambient);
    assert.equal(lighting.set(name, false, false), true);
    assert.ok(dome.visible);
    assert.equal(background.getHex(), 0xcfe6ee);
    lighting.tintTrees(trees);
    assert.equal(tree.material.color.getHex(), leaves);
    assert.equal(fog.color.getHex(), haze);
    const u = dome.material.uniforms;
    assert.equal(u.dusk.value, 0);
    assert.deepEqual([u.high, u.low, u.halo].map(x => x.value.getHex()), [top, horizon, halo]);
    lighting.set(name, false, true);
    lighting.set(name, true, true);
    assert.equal(background.getHex(), 0xcfe6ee);
    assert.equal(sun.intensity, 1.65);
    assert.equal(lighting.set("day", false, true), true);
    lighting.tintTrees(trees);
    assert.equal(tree.material.color.getHex(), 0xffffff);
    assert.equal(sun.intensity, 2.52);
  }
});
