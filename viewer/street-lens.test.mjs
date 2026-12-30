import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { lensState } from "./street-lens.mjs";
import { streetContact } from "./street-contact.mjs";
import { visibleWater } from "./summer-mirror.mjs";

test("focus tracks the animated eye plane in a rotated camera and opens out at the edge", () => {
  const cam = new T.PerspectiveCamera(56, 1.8, .14, 5400);
  cam.position.set(60, 7, -110);
  cam.lookAt(64, 6, -103);
  cam.updateMatrixWorld();
  const { update, uniforms: u } = lensState();
  for (const [x, z] of [[0,-16], [4,-16], [-3,-9]]) {
    const eyes = new T.Vector3(x, 1, z).applyMatrix4(cam.matrixWorld);
    update(cam, null, false, {eyes});
    assert.ok(Math.abs(u.focusFt.value + z) < 1e-8);
    assert.equal(u.iris.value, 1);
  }
  update(cam, null, false, {eyes: new T.Vector3(1,0,.8).unproject(cam)});
  assert.ok(Math.abs(u.iris.value - .5) < 1e-6);
  for (const eyes of [null, new T.Vector3(0,0,3).applyMatrix4(cam.matrixWorld)]) {
    update(cam, null, false, {eyes});
    assert.equal(u.focusFt.value, 0);
  }
});

test("the current shadow map drives mist and projection with no stale night lighting", () => {
  const sun = new T.DirectionalLight(0xffc081, 3);
  sun.castShadow = true;
  sun.position.set(40,80,30);
  sun.updateMatrixWorld();
  sun.shadow.updateMatrices(sun);
  const cam = new T.PerspectiveCamera();
  cam.position.set(5, 6, 14);
  cam.lookAt(0, 0, 0);
  cam.updateMatrixWorld();
  const lens = lensState(), u = lens.uniforms;
  lens.update(cam, null, true, { sun });
  assert.equal(u.shaftMap.value, null);
  sun.shadow.map = new T.WebGLRenderTarget(4,4);
  lens.update(cam, null, true, { sun });
  assert.equal(u.shaftMap.value, sun.shadow.map.texture);
  const p = new T.Vector3(2,1,-5);
  assert.ok(p.clone().applyMatrix4(u.viewToSun.value).distanceTo(
    p.applyMatrix4(cam.matrixWorld).applyMatrix4(sun.shadow.matrix)) < 1e-7);
  assert.ok(u.shaftLight.value.r > u.shaftLight.value.b);
  for (const [shadows,night] of [[false,0],[true,1]]) {
    lens.update(cam,null,shadows,{sun,night});
    assert.equal(u.shaftLight.value.getHex(),0);
    assert.equal(u.shaftMap.value,null);
    assert.equal(u.daylight.value,1-night);
  }
  sun.shadow.map.dispose();
});

test("cinematic effects opt in on the contact pass and follow the off-axis lens", () => {
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(58, 1.6, .2, 1200);
  cam.setViewOffset(1600,1000,0,110,1600,1000);
  let quad;
  const renderer = {
    shadowMap:{enabled:false}, getRenderTarget(){return null;}, setRenderTarget(){},
    getDrawingBufferSize:p=>p.set(1600,1000),getPixelRatio:()=>1,
    render(object){if (object!==scene) quad=object;},
  };
  for (const cinematic of [false,true]) {
    const pass=streetContact(renderer,{cinematic});
    pass.draw(scene,cam,true,{eyes:new T.Vector3(0,0,-8)});
    const {defines,uniforms} = quad.material;
    assert.equal(!!defines.STREET_LENS,cinematic);
    assert.equal(uniforms.focusFt?.value,cinematic ? 8 : undefined);
    assert.equal(uniforms.lensShift.value.y,cam.projectionMatrix.elements[9]/2);
    pass.dispose();
  }
});

test("High reflections fade before switching to the sky and reach farther at altitude", () => {
  const ground = new T.Group(), cam = new T.PerspectiveCamera(60,1,.1,5000);
  const geometry = new T.PlaneGeometry(300,80).rotateX(-Math.PI/2).translate(0,0,-1350);
  const river = new T.Mesh(geometry, new T.ShaderMaterial({uniforms:{mirrorVP:{}}}));
  river.name = "Charles River";
  ground.add(river);
  cam.position.y = 9;
  const bank = visibleWater(ground,cam,2);
  assert.ok(bank.strength > 0 && bank.strength < 1);
  assert.equal(visibleWater(ground,cam,1),null);
  cam.position.y = 1700;
  cam.lookAt(0,0,-1350);
  assert.equal(visibleWater(ground,cam,2).strength,1);
});
