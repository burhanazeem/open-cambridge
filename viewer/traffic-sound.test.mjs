import test from "node:test";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { conflict, electric, motor, passing, trafficSound } from "./traffic-sound.mjs";

const camera = { position: { x: 0, y: 3, z: 0 }, matrixWorld: { elements: [1, 0, 0] } };
function car(x = 0, y = 0, speed = 20, heading = 0) {
  return { pose: { x, y, heading, z: 0 }, size: 15, speed, kind: "sedan", age: 1, away: 0 };
}
function player(speed = 20, heading = 0) {
  return { ...car(0, 0, speed, heading), wheel: { vx: speed * Math.sin(heading), vy: speed * Math.cos(heading) } };
}

// A small recording WebAudio graph. It only exists after the music
// control has been started, as in Walk. No audio device is needed.
function music() {
  const tones = [], wheels = [], gains = [];
  const param = () => ({
    setTargetAtTime(v) { this.value = v; },
    setValueAtTime(v) { this.value = v; },
    linearRampToValueAtTime(v) { this.value = v; this.ramped = true; },
  });
  const node = () => ({
    connect(to) { return to; },
    disconnect() { this.off = true; },
    start() { this.on = true; },
    stop(t) { this.end = t; },
  });
  const ctx = {
    state: "running", currentTime: 0, sampleRate: 32000, destination: {},
    createGain() { const out = { ...node(), gain: param() }; gains.push(out); return out; },
    createStereoPanner: () => ({ ...node(), pan: param() }),
    createPeriodicWave: (_, values) => values,
    createBuffer: (_, n, rate) => ({ duration: n / rate, getChannelData: () => new Float32Array(n) }),
    createBiquadFilter: () => ({ ...node(), frequency: param(), Q: {} }),
    createBufferSource() {
      const wheel = { ...node(), playbackRate: param() };
      wheels.push(wheel);
      return wheel;
    },
    createOscillator() {
      const tone = { ...node(), frequency: param(), setPeriodicWave(wave) { this.wave = wave; } };
      tones.push(tone);
      return tone;
    },
  };
  const control = { score: { ctx, active: true }, level: 38, ducks: 0, duck() { this.ducks++; } };
  const mix = trafficSound();
  const tick = (shown, me, mobile = false) => {
    ctx.currentTime += .1;
    mix.update(control, .1, camera, shown, me, .5, mobile);
  };
  return { ctx, control, mix, tick, tones, wheels, gains, horns: () => tones.filter(t => t.frequency.ramped) };
}

test("engine note follows speed, gear changes and throttle, while electrics keep tire noise", () => {
  const slow = motor(8, 0, false), gas = motor(8, 1, false);
  assert.ok(gas.frequency > slow.frequency && gas.power > slow.power);
  assert.ok(motor(25, 1, false).frequency > motor(28, 1, false).frequency);
  assert.ok(motor(60, 0, true).road > slow.road);
  assert.equal(motor(60, 0, true).road, motor(-60, 0, false).road);
  assert.equal(motor(0, 0, true).power, 0);
  for (const [make, model] of [["Tesla", "Model 3"], ["BMW", "i3"], ["Nissan", "Leaf"],
    ["Chevrolet", "Bolt"], ["Kia", "EV6"], ["Volkswagen", "ID.4"], ["Hyundai", "Ioniq 5"]])
    assert.equal(electric({ car: { appearance: { make, model } } }), true);
  assert.equal(electric({ car: { appearance: { make: "Toyota", model: "Matrix" } } }), false);
  const { mix, control, tones, wheels } = music();
  const ev = { ...player(88), kind: "plaid" };
  mix.update(control, .1, camera, [], ev, 1, false);
  assert.equal(tones[0].type, "sine");
  assert.equal(tones[0].wave, undefined);
  assert.ok(wheels[0].on);
});

test("an approaching car shifts up, pans past the listener and fades with distance and height", () => {
  const a = car(-21, 0, 30, Math.PI / 2), b = car(21, 0, 30, Math.PI / 2);
  const left = passing(a, camera), right = passing(b, camera);
  assert.ok(left.pan < -.8 && right.pan > .8 && left.shift > 1 && right.shift < 1);
  assert.equal(left.gain, right.gain);
  assert.ok(left.gain < 1 && passing(car(82, 0), camera).gain < left.gain);
  a.pose.z = 60;
  assert.ok(passing(a, camera).gain < left.gain);
  assert.equal(passing(car(200, 0), camera), undefined);
  assert.equal(passing(b, camera, player(30, Math.PI / 2)).shift, 1);
});

test("the existing music switch owns activation, volume, pause and mute", () => {
  const { mix, control, ctx, tones, wheels, tick, gains } = music(), me = player();
  mix.update({}, .1, camera, [car()], me, 1, false);
  assert.equal(mix.honk({}, me), false);
  for (const key of ["paused", "muted"]) {
    control[key] = true;
    tick([], me);
    assert.equal(mix.honk(control, me), false);
    control[key] = false;
  }
  ctx.state = "suspended";
  tick([], me);
  assert.equal(tones.length, 0);
  ctx.state = "running";
  tick([], me);
  assert.equal(gains[0].gain.value, .38);
  control.level = 15;
  tick([], me);
  assert.equal(gains[0].gain.value, .15);
  control.muted = true;
  tick([], me);
  assert.ok(gains[0].off && tones.every(t => t.end) && wheels.every(w => w.end));
});

test("only a few nearest moving cars get voices, with no repeated setup each frame", () => {
  for (const mobile of [true, false]) {
    const { tick, tones, wheels } = music();
    const me = player(), cars = Array.from({ length: 40 }, (_, i) => car(0, 10 + 3 * i));
    const parked = { ...car(), parked: true }, gone = { ...car(), away: 1 };
    tick([parked, gone, car(0, 0, 0)], me, mobile);
    assert.equal(tones.length, 1);
    for (let i = 0; i < 30; i++) tick(cars.reverse(), me, mobile);
    const count = mobile ? 3 : 5;
    assert.equal(tones.length, count);
    assert.equal(wheels.length, count);
    tick([], null, mobile);
    assert.ok(tones.every(t => t.end) && wheels.every(w => w.end));
  }
});

test("a driver can tap the horn at rest, never leave it stuck or trigger it while riding along", () => {
  const { mix, control, ctx, horns } = music(), me = player(0);
  assert.equal(mix.honk(control, car()), false);
  assert.ok(mix.honk(control, me));
  assert.equal(mix.honk(control, me), false);
  assert.deepEqual(horns().map(t => t.frequency.value), [404, 502]);
  assert.ok(horns().every(t => t.end > .29 && t.end <= .43));
  ctx.currentTime = .5;
  assert.ok(mix.honk(control, me));
  assert.equal(control.ducks, 2);
});

test("a warning requires a closing conflict in the same lane at the same elevation", () => {
  const a = car(0, -29, 28), me = player(23, Math.PI);
  assert.equal(conflict(a, me), true);
  assert.equal(conflict(a, player(24)), false);
  assert.equal(conflict(a, player(0)), false);
  assert.equal(conflict(car(8, -29, 28), me), false);
  assert.equal(conflict(car(0, -100, 28), me), false);
  assert.equal(conflict({ ...a, parked: true }, me), false);
  assert.equal(conflict({ ...a, age: .2 }, me), false);
  me.pose.z = 20;
  assert.equal(conflict(a, me), false);
  const cut = player(21, Math.PI / 2);
  cut.pose.x = -12;
  assert.ok(conflict(a, cut));
  cut.pose.x = 12;
  assert.equal(conflict(a, cut), false);
});

test("nearby drivers wait between honks and never repeat a recorded impact", () => {
  const { tick, ctx, horns } = music();
  const me = player(23, Math.PI), first = car(0, -29, 28), second = car(0, -27, 31);
  tick([first], me);
  tick([first, second], me);
  assert.equal(horns().length, 2);
  ctx.currentTime += 6;
  tick([first], me);
  assert.equal(horns().length, 2);
  tick([second], me);
  assert.equal(horns().length, 4);
  const adjacent = car(5, -9, 12);
  ctx.currentTime += 6;
  tick([adjacent], me);
  adjacent.parked = true;
  adjacent.damage = { front: .3 };
  tick([adjacent], me);
  assert.equal(horns().length, 6);
  ctx.currentTime += 30;
  tick([adjacent], me);
  assert.equal(horns().length, 6);
});

test("H and the touch button share the driver's horn and respect the current ride and sound settings", () => {
  const markup = readFileSync(new URL("walk.html", import.meta.url), "utf8");
  const app = readFileSync(new URL("walk.js", import.meta.url), "utf8");
  assert.match(markup, /<button[^>]+id="rideHorn"[^>]+aria-keyshortcuts="H"/);
  assert.match(app, /\$\("rideHorn"\)\.onclick = soundHorn/);
  assert.match(app, /key\(e\) === "h"[\s\S]{0,150}if \(!e\.repeat\) soundHorn\(e\)/);
  const functions = app.slice(app.indexOf("function audibleTraffic()"), app.indexOf('document.addEventListener("visibilitychange", () => { if (document.hidden) motors.stop()'));
  const { control, mix, horns } = music();
  const env = {
    $: () => control, motors: mix, ride: { wheel: true }, cars: { chosen: player(0) }, rideInCar: () => true,
    carsShown: () => true, document: { hidden: false }, state: {}, thumbs: {}, localView: false, notice() {},
  };
  const honk = new Function("env", "with (env) {" + functions + "\nreturn soundHorn; }")(env);
  const event = { isTrusted: true };
  for (const [object, key] of [[control, "muted"], [env.document, "hidden"], [env.thumbs, "paused"], [env.state, "roof"]]) {
    object[key] = true;
    honk(event);
    object[key] = false;
  }
  env.ride.wheel = false;
  honk(event);
  assert.equal(horns().length, 0);
  env.ride.wheel = true;
  honk(event);
  assert.equal(horns().length, 2);
});
