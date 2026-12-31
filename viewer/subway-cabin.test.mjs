import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { cabinView, seatMotion } from "./subway-cabin.mjs";

const pose = (fraction, side = 1, bend = 0) => ({
  phase: "moving", index: 0, fraction, cabin: { side }, cars: [{ heading: 1 }, { heading: 1 - bend }],
});
const rest = { eye: 0, heave: 0, roll: 0, grip: 0, twist: 0 };

test("the seated passenger and hanging grip respond to starts, stops, bends and the side of the car", () => {
  function response(f, side, bend) {
    const step = seatMotion(), p = pose(f, side, bend);
    let move;
    for (let i = 0; i < 25; i++) move = step(p, 1 / 60, false);
    return move;
  }
  const start = response(.01, 1), stop = response(.99, 1), other = response(.01, -1);
  assert.ok(start.eye > 0 && start.grip > start.eye);
  assert.ok(stop.eye < 0 && stop.grip < stop.eye);
  assert.ok(Math.abs(other.grip - stop.grip) < 1e-6);
  assert.ok(response(.5, 1, .36).grip > response(.5, 1, -.36).grip);
});

test("the carriage settles at stops and respects reduced motion without storing a later impulse", () => {
  const step = seatMotion(), p = pose(.02);
  for (const phase of ["waiting", "station", "arrived", "moving"]) {
    assert.notDeepEqual(step(p, .09, false), rest);
    assert.deepEqual(step({ ...p, phase }, .09, phase === "moving"), rest);
    assert.deepEqual(step(p, .016, false), seatMotion()(p, .016, false));
  }
  assert.deepEqual(seatMotion()(p, 3600, false), seatMotion()(p, .1, false));
});

test("seat motion stays bounded from 12 to 144 fps at every timetable speed", () => {
  function sample(hz, speed) {
    const step = seatMotion();
    let m;
    for (let i = 0; i < hz * 6; i++) {
      const f = i / hz * speed / 60 % 1;
      m = step(pose(f, 1, .22 * Math.sin(f * 9)), 1 / hz, false);
      assert.ok(Math.abs(m.eye) < .11 && Math.abs(m.heave) <= .016 && Math.abs(m.roll) < .013);
      assert.ok(Math.abs(m.grip) <= .29 && Math.abs(m.twist) <= .05);
    }
    return m;
  }
  for (const speed of [1, 2, 5, 10, 30]) {
    const reference = sample(60, speed);
    for (const hz of [12, 30, 144]) {
      const m = sample(hz, speed);
      assert.ok(Math.abs(reference.grip - m.grip) < .08);
      assert.ok(Math.abs(reference.eye - m.eye) < .018);
    }
  }
});

test("the interior frames a clear view, follows the train calls and releases its materials", t => {
  const before = globalThis.document, labels = [], noop = () => {};
  t.after(() => { if (before === undefined) delete globalThis.document; else globalThis.document = before; });
  globalThis.document = { createElement: () => ({ getContext: () => ({
    fillRect: noop, arc: noop, fill: noop, beginPath: noop, fillText: label => labels.push(label),
  }) }) };
  for (const red of [true, false]) {
    const car = cabinView(red), ride = {
      pose: pose(.3), orbit: 0, elevation: 0,
      subway: { run: { calls: [{ name: "A" }, { name: "B" }] }, end: 1 },
    };
    let frame, clears = 0;
    const renderer = {
      autoClear: true, clearDepth() { clears++; },
      render(scene, eye) {
        assert.equal(this.autoClear, false);
        eye.updateMatrixWorld(); scene.updateMatrixWorld();
        frame = scene;
        const ray = new T.Raycaster();
        for (const x of [-.35, 0, .35]) for (const y of [-.22, 0, .24]) {
          ray.setFromCamera(new T.Vector2(x, y), eye);
          assert.equal(ray.intersectObjects(scene.children).length, 0);
        }
      },
    };
    const disposed = [], tracked = new Set();
    const watch = asset => {
      if (!asset || tracked.has(asset)) return;
      tracked.add(asset);
      asset.addEventListener("dispose", () => disposed.push(asset));
    };
    labels.length = 0;
    for (const a of [16 / 9, 390 / 844, 390 / 844, 1]) {
      car.draw(renderer, ride, a, { ...rest, grip: .21, twist: .016 });
      assert.ok(renderer.autoClear);
      assert.equal(frame.children.length, 4);
      assert.equal(frame.getObjectByName("Hanging grip 0").rotation.z, .21);
      assert.notEqual(frame.getObjectByName("Hanging grip 1").rotation.z, .21);
      for (const mesh of frame.children) {
        watch(mesh.geometry); watch(mesh.material); watch(mesh.material.map);
      }
    }
    assert.deepEqual(labels, ["Next   B"]);
    assert.equal(disposed.length, 2);
    ride.pose = { ...ride.pose, index: 1, phase: "arrived" };
    car.draw(renderer, ride, 1, rest);
    assert.equal(clears, 5);
    assert.deepEqual(labels, ["Next   B", "At   B"]);
    assert.equal(frame.getObjectByName("Hanging grip 0").rotation.z, 0);
    renderer.render = () => { throw Error("interrupted"); };
    assert.throws(() => car.draw(renderer, ride, 1, rest), /interrupted/);
    assert.ok(renderer.autoClear);
    car.dispose();
    assert.equal(disposed.length, tracked.size);
    assert.deepEqual(new Set(disposed), tracked);
  }
});
