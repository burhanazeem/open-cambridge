import test from "node:test";
import assert from "node:assert/strict";
import { gunzipSync } from "node:zlib";
import { readFileSync } from "node:fs";
import * as T from "three";

globalThis.location = {search: "?summer=1&quality=full"};
const { finishedMaterial } = await import("./street-pbr.mjs");
const { avenueBridge } = await import("./avenue-bridge.mjs");
const { longfellowBridge } = await import("./longfellow-bridge.mjs");
const { streetFigure } = await import("./streetside-figure.mjs");
const { figureBatch } = await import("./streetside-life.mjs");
const { defaultLook } = await import("./walker.mjs");
const { beaver } = await import("./mit-beaver.mjs");
delete globalThis.location;

function shaderFor(material) {
  assert.ok(material.isMeshStandardMaterial);
  const shader = {...T.ShaderLib.standard, uniforms: {}};
  material.onBeforeCompile(shader);
  assert.match(shader.vertexShader, /vNormalMapUv = /);
  assert.match(shader.fragmentShader, /normal = normalize\(tbn \* mapN\)/);
  assert.match(shader.fragmentShader, /getHemisphereLightIrradiance/);
  assert.doesNotMatch(shader.vertexShader + shader.fragmentShader, /undefined/);
  return shader;
}

test("metal, stone and leather use distinct reusable linear normal and wear tiles", () => {
  const steel = finishedMaterial("steel","rivet"), paint = finishedMaterial("iron","rod");
  const stone = finishedMaterial("stone","sheet"), leather = finishedMaterial("leather","avatar");
  assert.ok(steel.roughness < paint.roughness && paint.roughness < leather.roughness && leather.roughness < stone.roughness);
  assert.ok(steel.metalness > .8 && paint.metalness < .1 && !stone.metalness && !leather.metalness);
  assert.equal(steel.normalMap, paint.normalMap);
  assert.equal(new Set([steel,stone,leather].map(m => m.normalMap)).size, 3);
  for (const surface of [steel,paint,stone,leather]) {
    shaderFor(surface);
    const texture = surface.normalMap, {data} = texture.image;
    assert.ok(texture.generateMipmaps && texture.wrapS === T.RepeatWrapping && texture.wrapT === T.RepeatWrapping);
    assert.equal(texture.colorSpace, T.NoColorSpace);
    const wear = new Set();
    for (let i=0; i<data.length; i+=4) {
      const length = Math.hypot(data[i]-127.5, data[i+1]-127.5, data[i+2]-127.5);
      assert.ok(Math.abs(length-127.5) < 2 && data[i+2] > 128);
      wear.add(data[i+3]);
    }
    assert.ok(wear.size > 50);
  }
});

test("the mixed Harvard Bridge panels keep their batches and Longfellow keeps mortar and haze", () => {
  const streets = JSON.parse(gunzipSync(readFileSync(new URL("../walk/streets.json.gz", import.meta.url))));
  const bridge = avenueBridge(new T.Group(), streets, 5571.2, -8340.8, {pave: {mat: {map:new T.Texture()}}}, false);
  const panels = bridge.children.filter(o => o.name === "Bridge rails and posts");
  assert.equal(panels.length,3);
  const ids = new Set();
  for (const mesh of panels) {
    const attr = mesh.geometry.attributes.hardware;
    assert.ok(attr.isInstancedBufferAttribute && attr.count === mesh.count);
    for (const id of attr.array) ids.add(id);
    const shader = shaderFor(mesh.material);
    assert.equal(shader.uniforms.ironRelief.value, bridge.getObjectByName("Bridge lamps and guardrails").material.normalMap);
  }
  assert.deepEqual(ids,new Set([0,1,2]));
  const span = longfellowBridge(new T.Scene(), {enabled:true, elevationAt: () => 4});
  const masonry = shaderFor(span.getObjectByName("Longfellow Bridge masonry").material);
  assert.match(masonry.fragmentShader, /bool isBrick/);
  assert.match(masonry.fragmentShader, /float veil/);
  const steel = shaderFor(span.getObjectByName("Longfellow Bridge steel box").material);
  assert.match(steel.fragmentShader,/float exposed/);
});

test("the visitor's leather and metal tags follow articulation without changing other walkers", () => {
  const group = new T.Group(), batch = figureBatch(group,true,"Your character");
  assert.match(shaderFor(group.children[0].material).fragmentShader,/if\(amount < 1\./);
  const garment = group.children[0].geometry.attributes.garment;
  const point = {x:0, y:0, ground:0, h:0, yaw:0, role:"walk", fade:1, travel:1, effort:1};
  function draw(model) {
    batch.begin();
    assert.ok(batch.add(point,0,true,model));
    batch.finish();
    return new Set(garment.array.filter((v,i) => i%3 === 2));
  }
  const look = {...defaultLook, backpack:false};
  assert.deepEqual(draw(streetFigure("walk",0,true,false,look)), new Set([0]));
  for (const outfit of [{shoes:0x7e5946},{shoes:0x9c6136},{top:"polo",belt:true}]) {
    assert.ok(draw(streetFigure("walk",0,true,false,{...look,...outfit})).has(1));
  }
  const bike = streetFigure("bike",0,true,false,look);
  assert.deepEqual(draw(bike), new Set([0,1,2]));
  const previous = garment.version;
  point.travel += 2;
  draw(bike);
  assert.equal(garment.version, previous);
  point.eyes = new T.Vector3();
  assert.deepEqual(draw(streetFigure("walk",0,true,false,beaver)), new Set([0]));
  assert.ok(point.eyes.y > 4 && point.eyes.y < 6 && point.eyes.z < -.45);
  const crowd = new T.Group();
  figureBatch(crowd,true);
  assert.ok(crowd.children[0].material.isMeshLambertMaterial && !crowd.children[0].geometry.attributes.garment);
});

test("the eye anchor follows both posed pupils through head turns, jumps and bike lean", () => {
  const group = new T.Group(), batch = figureBatch(group,true,"Your character");
  const pupil = new T.Color(0x161619);
  for (const role of ["walk","bike"]) for (const detail of [true,false]) {
    const model = streetFigure(role,0,detail,false,{...defaultLook, body:"woman"});
    const eyes = new T.Vector3();
    const point = {x:20,y:42,ground:11,h:.3,air:1.4,yaw:-1.2,lean:.24,role,fade:1,eyes};
    if (role === "walk") point.gait = {cycle:.37,speed:3,effort:.65,head:.31,time:.42};
    else point.ride = {crank:.31,wheel:1.3};
    batch.begin();
    assert.ok(batch.add(point,0,detail,model));
    batch.finish();
    assert.ok(eyes.y > 16 && eyes.y < 19);
    if (!detail) continue;
    const {position,color} = group.children[0].geometry.attributes;
    const center = new T.Vector3(), read = new T.Vector3();
    let count = 0;
    for (let i=0; i<model.geometry.attributes.position.count; ++i) {
      // Each pupil has three rings. The bottom ring uses 75% of the tint.
      const diff = shade => Math.abs(color.getX(i)-pupil.r*shade) + Math.abs(color.getY(i)-pupil.g*shade)
        + Math.abs(color.getZ(i)-pupil.b*shade);
      if (Math.min(diff(1),diff(.75)) > 1e-7) continue;
      center.add(read.fromBufferAttribute(position,i));
      count++;
    }
    assert.equal(count,36);
    assert.ok(center.divideScalar(count).distanceTo(eyes) < .0001);
  }
});
