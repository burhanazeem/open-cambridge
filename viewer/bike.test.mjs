import test from "node:test";
import assert from "node:assert/strict";
import {
  BIKE_EYE_HEIGHT,
  CRUISE_SPEED,
  MAX_LEAN,
  SPRINT_SPEED,
  WALK_EYE_HEIGHT,
  createBikeState,
  resetBike,
  ringBell,
  speedMph,
  stepBike,
} from "./bike.mjs";
import { createWalls } from "./roam.mjs";

const keys = (...k) => new Set(k);
const block = (ring, kind = "BLDG") => ({
  2: kind,
  3: [[ring.map((v) => v * 10)]],
  box: [0, 1]
    .map((k) => Math.min(...ring.filter((_, i) => i % 2 === k)))
    .concat([0, 1].map((k) => Math.max(...ring.filter((_, i) => i % 2 === k)))),
});
const square = [10, -20, 50, -20, 50, 20, 10, 20];

test("pedaling accelerates smoothly up to cruise speed and sprints with Shift", () => {
  let bike = createBikeState();
  let x = 0,
    y = 0,
    yaw = 0;

  // Pedal with W for 4 seconds: smooth ramp up to 12 mph cruise cap.
  let prev = 0;
  for (let i = 0; i < 80; i++) {
    const out = stepBike(bike, { held: keys("w"), dt: 0.05, yaw, x, y });
    assert.ok(out.state.speed >= prev, "speed should increase while pedaling");
    assert.ok(out.state.speed <= CRUISE_SPEED + 1e-9, "cruise speed must stay bounded");
    assert.ok(out.y > y, "facing north should move north");
    prev = out.state.speed;
    bike = out.state;
    x = out.x;
    y = out.y;
    yaw = out.yaw;
  }
  assert.ok(Math.abs(bike.speed - CRUISE_SPEED) < 1e-6);
  assert.ok(Math.abs(speedMph(bike.speed) - 12) < 1e-6);

  // Hold Shift + ArrowUp to sprint up to 17 mph.
  for (let i = 0; i < 60; i++) {
    const out = stepBike(bike, { held: keys("ArrowUp", "Shift"), dt: 0.05, yaw, x, y });
    assert.ok(out.state.speed <= SPRINT_SPEED + 1e-9, "sprint speed must stay bounded");
    bike = out.state;
    x = out.x;
    y = out.y;
  }
  assert.ok(Math.abs(bike.speed - SPRINT_SPEED) < 1e-6);
  assert.ok(Math.abs(speedMph(bike.speed) - 17) < 1e-6);

  // Releasing Shift while still holding W eases back down toward 12 mph instead of snapping.
  const firstEase = stepBike(bike, { held: keys("w"), dt: 0.05, yaw, x, y });
  assert.ok(firstEase.state.speed < SPRINT_SPEED);
  assert.ok(firstEase.state.speed > CRUISE_SPEED);
  for (let i = 0; i < 120; i++) {
    bike = stepBike(bike, { held: keys("w"), dt: 0.05, yaw, x, y }).state;
  }
  assert.ok(Math.abs(bike.speed - CRUISE_SPEED) < 1e-6);
});

test("releasing throttle coasts naturally with drag down to a full stop", () => {
  let bike = { ...createBikeState(), speed: CRUISE_SPEED };
  const initial = bike.speed;
  const afterHalfSec = stepBike(bike, { held: keys(), dt: 0.05 });
  assert.ok(afterHalfSec.state.speed < initial);
  assert.ok(afterHalfSec.state.speed > initial * 0.85, "coast should glide rather than halt abruptly");

  for (let i = 0; i < 200; i++) {
    bike = stepBike(bike, { held: keys(), dt: 0.05 }).state;
  }
  assert.equal(bike.speed, 0);
  assert.equal(bike.bob, 0);
});

test("braking with S, ArrowDown, or Space stops responsively and never reverses", () => {
  for (const brakeKey of ["s", "ArrowDown", " "]) {
    let bike = { ...createBikeState(), speed: SPRINT_SPEED };
    let ticks = 0;
    while (bike.speed > 0 && ticks < 40) {
      const out = stepBike(bike, { held: keys(brakeKey), dt: 0.05 });
      assert.ok(out.state.speed >= 0, "braking must never reverse into negative speed");
      bike = out.state;
      ticks++;
    }
    assert.equal(bike.speed, 0, `${brakeKey} should bring the bike to a stop`);
    assert.ok(ticks <= 25, `${brakeKey} should stop from sprint within ~1.25s`);
    // Continuing to hold brake stays at 0.
    const still = stepBike(bike, { held: keys(brakeKey), dt: 0.05 });
    assert.equal(still.state.speed, 0);
  }
});

test("steering leans smoothly into corners and clamps strictly to MAX_LEAN", () => {
  let bike = { ...createBikeState(), speed: SPRINT_SPEED };
  let yaw = 0;

  // Hard right turn with keyboard + strong mouse input must stay within MAX_LEAN.
  for (let i = 0; i < 80; i++) {
    const out = stepBike(bike, {
      held: keys("w", "d", "Shift"),
      dt: 0.05,
      yaw,
      turnDelta: 0.4,
    });
    assert.ok(out.yaw > yaw, "D turns right (clockwise)");
    assert.ok(out.state.lean >= 0);
    assert.ok(out.state.lean <= MAX_LEAN + 1e-12, "right lean must stay clamped");
    bike = out.state;
    yaw = out.yaw;
  }
  assert.ok(bike.lean > MAX_LEAN * 0.9, "lean should approach MAX_LEAN in a sustained fast turn");

  // Hard left turn mirrors into [-MAX_LEAN, 0].
  for (let i = 0; i < 100; i++) {
    const out = stepBike(bike, {
      held: keys("w", "a", "Shift"),
      dt: 0.05,
      yaw,
      turnDelta: -0.4,
    });
    assert.ok(out.state.lean >= -MAX_LEAN - 1e-12, "left lean must stay clamped");
    bike = out.state;
    yaw = out.yaw;
  }
  assert.ok(bike.lean < -MAX_LEAN * 0.9);

  // Standing still does not lean sideways when turning the handlebars.
  let parked = createBikeState();
  for (let i = 0; i < 20; i++) {
    parked = stepBike(parked, { held: keys("d"), dt: 0.05 }).state;
  }
  assert.equal(parked.lean, 0);
});

test("cyclist eye height sits naturally below walking eye height with subtle cadence bob", () => {
  assert.ok(BIKE_EYE_HEIGHT < WALK_EYE_HEIGHT);
  assert.ok(BIKE_EYE_HEIGHT >= 4.5 && BIKE_EYE_HEIGHT <= 5.2);

  let bike = { ...createBikeState(), speed: CRUISE_SPEED };
  let minY = Infinity,
    maxY = -Infinity;
  for (let i = 0; i < 40; i++) {
    const out = stepBike(bike, { held: keys("w"), dt: 0.05 });
    minY = Math.min(minY, out.eyeHeight);
    maxY = Math.max(maxY, out.eyeHeight);
    bike = out.state;
  }
  assert.ok(maxY > BIKE_EYE_HEIGHT, "bob rises slightly above base eye height");
  assert.ok(minY < BIKE_EYE_HEIGHT, "bob dips slightly below base eye height");
  assert.ok(maxY - minY < 0.15, "cadence bob stays subtle to avoid motion sickness");
});

test("walls block head-on collisions, allow smooth angled slides, and never clip buildings", () => {
  const walls = createWalls([block(square)]);

  // Head-on east into the west face of the square (x = 10, BODY clearance = 2 => x <= 8).
  let bike = { ...createBikeState(), speed: SPRINT_SPEED };
  let x = 0,
    y = 0;
  for (let i = 0; i < 40; i++) {
    const out = stepBike(bike, {
      held: keys("w", "Shift"),
      dt: 0.05,
      yaw: Math.PI / 2,
      x,
      y,
      walls,
    });
    assert.ok(!walls.inside(out.x, out.y), "cyclist must never enter a solid building");
    assert.ok(out.x <= 8 + 1e-6, "cyclist stops outside wall clearance");
    bike = out.state;
    x = out.x;
    y = out.y;
  }
  assert.equal(bike.speed, 0, "head-on wall impact stops bike speed");

  // Glancing angle northeast along the west face slides smoothly along x = 8.
  let angled = { ...createBikeState(), speed: CRUISE_SPEED };
  let sx = 7.5,
    sy = -10;
  for (let i = 0; i < 30; i++) {
    const out = stepBike(angled, {
      held: keys("w"),
      dt: 0.05,
      yaw: Math.PI / 6, // 30 deg east of north
      x: sx,
      y: sy,
      walls,
    });
    assert.ok(!walls.inside(out.x, out.y));
    assert.ok(out.x <= 8 + 1e-6);
    angled = out.state;
    sx = out.x;
    sy = out.y;
  }
  assert.ok(sy > 5, "cyclist slides along the wall rather than freezing");
  assert.ok(angled.speed > 0, "glancing wall slide preserves forward momentum");
});

test("resetBike clears all kinematics and ringBell guards missing or working AudioContext", () => {
  const clean = resetBike();
  assert.deepEqual(clean, { speed: 0, steer: 0, lean: 0, phase: 0, bob: 0 });

  assert.equal(ringBell(null), false);

  let started = 0;
  class FakeAudioContext {
    constructor() {
      this.currentTime = 0;
      this.state = "running";
      this.destination = {};
    }
    createOscillator() {
      return {
        type: "",
        frequency: { setValueAtTime() {} },
        connect() {},
        start() {
          started++;
        },
        stop() {},
      };
    }
    createGain() {
      return {
        gain: {
          setValueAtTime() {},
          linearRampToValueAtTime() {},
          exponentialRampToValueAtTime() {},
        },
        connect() {},
      };
    }
  }
  assert.equal(ringBell(FakeAudioContext), true);
  assert.equal(started, 8, "two strikes x four brass partials");
});
