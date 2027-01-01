import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import * as T from "three";
import { dispose } from "./dispose.js";
import { drawGround } from "./ground.js";
import { localStreets } from "./memorial-layer.mjs";
import { grassFinish, lawnShader } from "./memorial-lawn.mjs";
import { lookConditions, typical } from "../river/conditions.mjs";
import { isCharles, riverWater, setRiverConditions } from "./memorial-water.mjs";
import { animalClock } from "./wildlife.mjs";

const { water } = JSON.parse(gunzipSync(readFileSync(new URL("../walk/sites.dat", import.meta.url))));

test("Only the Charles receives the river finish. Walk's original water and other ponds stay intact", () => {
  const [river, ...extra] = [...water].reverse().filter(isCharles);
  assert.ok(river);
  assert.deepEqual(extra, []);
  const streets = localStreets({ trees: [] });
  // Place a second small test polygon in the same drawing extent.
  const pond = [[52200, -76450, 52200, -76400, 52250, -76400, 52250, -76450]];
  const m = { mat: new T.MeshLambertMaterial(), w: 1, h: 1 };
  const make = (bank) => {
    const g = new T.Group();
    drawGround(
      g,
      streets,
      [pond, river],
      5200,
      -7650,
      { solid: m, grass: m, pave: m, walk: m },
      null,
      false,
      bank,
    );
    return g;
  };
  const plain = make(false),
    detailed = make(true);
  assert.ok(!plain.getObjectByName("Charles River"));
  const surface = detailed.getObjectByName("Charles River");
  assert.equal(surface.material, riverWater());
  assert.ok(surface.receiveShadow);
  const { position } = surface.geometry.attributes;
  const original = plain.getObjectByName("Curbs, paint and water").geometry.attributes.position;
  const ordinary = detailed.getObjectByName("Curbs, paint and water").geometry.attributes.position;
  assert.equal(ordinary.count, 4);
  assert.equal(original.count, position.count + ordinary.count);
  for (let i = 0; i < original.count; i++) {
    const layer = i < 4 ? ordinary : position,
      j = i < 4 ? i : i - 4;
    assert.equal(layer.getY(j), -4.5);
    assert.equal(layer.getX(j), original.getX(i));
    assert.equal(layer.getZ(j), original.getZ(i));
  }
  let dropped = false;
  surface.material.addEventListener("dispose", () => {
    dropped = true;
  });
  dispose(detailed);
  assert.ok(!dropped);
});

test("Walk breaks up midday reflections but leaves live readings and the boats' wind alone", () => {
  const { rippleGain, breeze, current, surfaceMap } = riverWater().uniforms;
  for (const light of ["morning", "golden", "blueHourEmber", "day", "autumn", "springAfterRain"]) {
    const c = lookConditions(light);
    setRiverConditions(c, light);
    assert.equal(breeze.value.z, c.wind);
    if (c.hour >= 12 && c.hour <= 15) assert.ok(rippleGain.value > 1, light);
    else assert.ok(rippleGain.value < .5, light);
  }
  const c = typical(10, 8);
  setRiverConditions(c, "time");
  const map = surfaceMap.value, version = map.version, flow = current.value;
  const gains = [8, 10, 12, 15, 18].map(hour => {
    setRiverConditions({ ...c, hour }, "time");
    return rippleGain.value;
  });
  assert.ok(gains[0] < gains[1] && gains[1] < gains[2] && gains[2] > gains[3] && gains[3] > gains[4]);
  setRiverConditions({ ...c, wind: 0, flow: c.flow * 2 }, "live");
  assert.equal(rippleGain.value, 1);
  assert.equal(breeze.value.z, 0);
  assert.equal(current.value, flow * 2);
  assert.equal(map.version, version, "changing the clock, flow or speed reuses the same shelter map");
  setRiverConditions({ ...c, from: c.from + 10 }, "live");
  assert.equal(map.version, version + 1);
  setRiverConditions(lookConditions("day"));
  assert.equal(rippleGain.value, 1, "standalone water has no preset adjustment");
});

test("Both wind patch channels are distinct and cross the texture seam smoothly", () => {
  const { data, width, height } = riverWater().uniforms.slopes.value.image;
  let aa = 0, ab = 0, bb = 0;
  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 2] - 127.5, b = data[i + 3] - 127.5;
    aa += a * a;
    ab += a * b;
    bb += b * b;
  }
  assert.ok(aa > width * height * 100 && bb > width * height * 100);
  assert.ok(Math.abs(ab / Math.sqrt(aa * bb)) < .1);
  for (const channel of [2, 3]) {
    const cell = (x, y) => data[(x + y * width) * 4 + channel];
    for (let x = 0; x < width; x++) assert.ok(Math.abs(cell(x, 0) - cell(x, height - 1)) < 16);
    for (let y = 0; y < height; y++) assert.ok(Math.abs(cell(0, y) - cell(width - 1, y)) < 16);
  }
});

test("The fixed moon shines on the 11 pm river and a live evening restores its own light", () => {
  const { moonlit, breeze, rippleGain } = riverWater().uniforms;
  const conditions = lookConditions("lateNight");
  assert.deepEqual(conditions, typical(10, 23));
  assert.equal(animalClock("lateNight").hour, 23);
  setRiverConditions(conditions, "lateNight");
  assert.equal(moonlit.value, true);
  assert.equal(rippleGain.value, .42);
  assert.equal(breeze.value.z, conditions.wind);
  setRiverConditions(conditions, "live");
  assert.equal(moonlit.value, false);
  assert.equal(rippleGain.value, 1);
  for (const light of ["day", "golden", "morning"]) {
    setRiverConditions(lookConditions(light), light);
    assert.equal(moonlit.value, false);
    assert.ok(light === "day" ? rippleGain.value > 1 : rippleGain.value < .5);
  }
  setRiverConditions(lookConditions("day"));
});

test("The reflection camera owns its render target and clock while texture fields are reused", () => {
  const shared = riverWater();
  assert.equal(shared, riverWater());
  shared.uniforms.time.value = 12;
  shared.onBeforeRender();
  assert.equal(shared.uniforms.time.value, 12);
  assert.equal(shared.uniforms.reflection.value, 0);
  const view = {
    time: { value: 43 },
    reflection: { value: 1 },
    mirrored: { value: new T.Texture() },
    mirrorVP: { value: new T.Matrix4() },
  };
  const mirrored = riverWater(view);
  for (const [key, uniform] of Object.entries(view)) {
    assert.equal(mirrored.uniforms[key], uniform);
    assert.notEqual(shared.uniforms[key], uniform);
  }
  for (const key of ["slopes", "shore"]) {
    const tex = mirrored.uniforms[key].value;
    assert.equal(tex, shared.uniforms[key].value);
    const { width, height, data } = tex.image;
    const n = key === "shore" ? 2 : 4;
    assert.equal(data.length, width * height * n);
    for (let channel = 0; channel < 2; channel++) {
      let low = 255,
        high = 0;
      for (let j = channel; j < data.length; j += n) {
        low = Math.min(low, data[j]);
        high = Math.max(high, data[j]);
      }
      assert.ok(high - low > 175);
    }
  }
  const waves = mirrored.uniforms.slopes.value;
  assert.ok(waves.generateMipmaps);
  assert.equal(waves.minFilter, T.LinearMipmapLinearFilter);
  assert.equal(waves.wrapS, T.RepeatWrapping);
  assert.equal(waves.wrapT, T.RepeatWrapping);
});

test("Walk and the standalone lawn use one mipmapped field without replacing the lighting stages", () => {
  const local = { ...T.ShaderLib.lambert, uniforms: {} };
  const drive = { uniforms: {} };
  grassFinish(local);
  lawnShader(drive);
  const texture = local.uniforms.turfTile.value;
  assert.equal(texture, drive.uniforms.turfTile.value);
  assert.equal(texture.wrapS, T.RepeatWrapping);
  assert.equal(texture.wrapT, T.RepeatWrapping);
  assert.ok(texture.generateMipmaps);
  assert.match(local.vertexShader, /parkPosition=position\.xz/);
  assert.match(local.fragmentShader, /turf\(parkPosition/);
  assert.match(local.fragmentShader, /#include <lights_fragment_begin>/);
});
