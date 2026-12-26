import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { makeCircuitCar } from "./circuit-car.mjs";

function carParts(index) {
  const car = makeCircuitCar(index);
  const [body, wheels, contact] = car.group.children;
  return { ...car, body, wheels, contact };
}
function close(value, target) {
  assert.ok(Math.abs(value - target) < 1e-5, `${value} vs ${target}`);
}
function matrix(wheels, i) {
  const m = new T.Matrix4();
  wheels.getMatrixAt(i, m);
  return m;
}

test("the coupe fits in one lane and keeps independent wheels at road level", () => {
  const { group, dispose, body, wheels, contact } = carParts();
  assert.equal(group.children.length, 3);
  assert(wheels.isInstancedMesh && wheels.count === 4);
  assert(body.material === wheels.material);
  const size = new T.Box3().setFromObject(group).getSize(new T.Vector3());
  assert(size.x < 9 && size.y < 5.1);
  const painted = body.geometry.boundingBox;
  assert(painted.min.z < -7 && painted.max.z > 7);
  assert(painted.max.x <= 3.7 && painted.min.x >= -3.7);
  assert(painted.min.y > 0.1);
  assert(contact.position.y > 0 && contact.position.y < 0.1 && !contact.material.depthWrite);
  let triangles = 0;
  for (const o of group.children) {
    const geometry = o.geometry;
    for (const attr of Object.values(geometry.attributes)) assert(attr.array.every(Number.isFinite));
    assert(geometry.index.array.every((i) => i < geometry.attributes.position.count));
    triangles += (geometry.index.count * (o.count ?? 1)) / 3;
  }
  assert(triangles < 30000);
  const { min, max } = wheels.geometry.boundingBox;
  for (let i = 0; i < 4; i++) {
    const m = matrix(wheels, i);
    close(min.y + m.elements[13], 0);
    close(max.y - m.elements[13], 0);
    close(m.determinant(), 1);
    assert.equal(Math.sign(m.elements[14]), i < 2 ? -1 : 1);
  }
  dispose();
});

test("wheel travel is distance-based, front steering and lamp state are independent", () => {
  const { wheels, body, animate, dispose } = carParts();
  const initial = Array.from(wheels.instanceMatrix.array);
  const shader = { uniforms: {}, vertexShader: "", fragmentShader: "" };
  body.material.onBeforeCompile(shader);
  const braking = shader.uniforms.braking;
  const rollingRadius = matrix(wheels, 0).elements[13];
  animate(72, 0, false, (rollingRadius * Math.PI) / 2);
  for (let i = 0; i < 4; i++) {
    const up = new T.Vector3(0, 1, 0).transformDirection(matrix(wheels, i));
    close(up.z, -1);
  }
  animate(72, 0, false, rollingRadius * 2 * Math.PI);
  wheels.instanceMatrix.array.forEach((v, i) => close(v, initial[i]));
  animate(100, 1, true, 0);
  assert.equal(braking.value, 1);
  assert(body.rotation.x < 0 && body.rotation.z > 0);
  assert(new T.Vector3(0, 0, -1).transformDirection(matrix(wheels, 1)).x > 0);
  assert.deepEqual(Array.from(wheels.instanceMatrix.array.slice(32)), initial.slice(32));
  animate(0, 0, false, 0);
  assert.equal(braking.value, 0);
  close(body.rotation.x, 0);
  close(body.rotation.z, 0);
  assert.deepEqual(Array.from(wheels.instanceMatrix.array), initial);
  dispose();
});

test("numbered liveries are distinct, deterministic and safe to unload independently", () => {
  const pack = [0, 1, 2, 3].map(carParts);
  for (let i = 0; i < pack.length; i++) {
    const { body, group } = pack[i];
    assert(group.name.endsWith(i + "7"));
    for (let j = 0; j < i; j++)
      assert.notDeepEqual(
        body.geometry.attributes.color.array.slice(0, 3),
        pack[j].body.geometry.attributes.color.array.slice(0, 3),
      );
  }
  const duplicate = carParts();
  assert.deepEqual(duplicate.body.geometry.attributes.color.array, pack[0].body.geometry.attributes.color.array);
  const scene = new T.Scene();
  scene.add(duplicate.group);
  let released = 0;
  for (const resource of [
    duplicate.body.geometry,
    duplicate.wheels.geometry,
    duplicate.contact.geometry,
    duplicate.wheels,
    duplicate.body.material,
    duplicate.contact.material,
  ])
    resource.addEventListener("dispose", () => released++);
  duplicate.dispose();
  duplicate.dispose();
  assert.equal(released, 6);
  assert.equal(scene.children.length, 0);
  for (const car of pack) {
    car.animate(55, -0.65, false, 2142);
    assert(car.wheels.instanceMatrix.array.every(Number.isFinite));
    car.dispose();
  }
});
