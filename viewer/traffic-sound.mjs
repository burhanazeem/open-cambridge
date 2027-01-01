// Walk's music control owns the audio context, gesture, volume and pause
// policy. This mix never creates or resumes a context and uses no samples.
const clamp = (x, low, high) => Math.max(low, Math.min(high, x));
const MPH = 22 / 15, EARSHOT = 165; // feet per second in one mph, feet

export function electric(car) {
  if (car.kind === "plaid") return true;
  const { make, model } = car.car?.appearance ?? car.car?.details ?? {};
  return make === "Tesla" || make === "Rivian" || make === "Lucid" || make === "Polestar" ||
    /^(Bolt|Volt|Leaf|Ioniq [56]|ID\.4|EV[69]|i[34X]|Mach-E|Mustang Mach-E|e-tron)\b/i.test(model);
}

// A four-cylinder engine fires twice per turn. Successive shifts bring
// the firing rate back down. Electric motors have only a faint, smooth
// speed-dependent tone. Both have air and tire noise on the pavement.
export function motor(speed, throttle, ev) {
  const mph = Math.abs(speed) / MPH, roll = Math.min(1, mph / 55);
  const gas = clamp(throttle, 0, 1);
  const ratio = mph < 18 ? 177 : mph < 33 ? 109 : mph < 52 ? 77 : mph < 78 ? 56 : 39;
  const rpm = clamp(820 + mph * ratio + gas * 590, 820, 6500);
  return {
    frequency: ev ? Math.min(1750, 145 + mph * 8) : rpm / 30,
    power: ev ? Math.min(1, mph / 8) * (.006 + .018 * gas) : .052 + .028 * roll + .095 * gas,
    road: Math.min(.115, mph * .00185),
    band: Math.min(2050, 380 + mph * 14),
  };
}

// A short horn is justified by an imminent crossing, head-on pass in
// the same lane, or emergency stop directly behind a braking player.
// No horn for the ordinary six-foot queue, a red light or another deck.
export function conflict(car, driver) {
  const a = car.pose, b = driver.pose, w = driver.wheel;
  if (car.parked || car.speed < 6 || car.age < .6 || car.away > .1 ||
      Math.abs(a.z - b.z) > 5 || w.clearance > 1.5) return false;
  const dx = b.x - a.x, dy = b.y - a.y;
  const s = Math.sin(a.heading), c = Math.cos(a.heading);
  const front = dx * s + dy * c, side = dx * c - dy * s;
  if (front <= 0 || front > 75 || Math.abs(side) > 24) return false;
  const ahead = w.vx * s + w.vy * c, across = w.vx * c - w.vy * s;
  const closing = car.speed - ahead;
  if (closing < 11) return false;
  const cos = Math.abs(Math.cos(b.heading - a.heading)), sin = Math.abs(Math.sin(b.heading - a.heading));
  const gap = front - (car.size + driver.size * cos) / 2 - 3.1 * sin;
  const t = Math.max(0, gap / closing);
  if (gap < -2 || t > .86 || closing * closing < 40 * gap) return false;
  const width = 2.8 + 2.8 * cos + .45 * driver.size * sin;
  if (Math.abs(side + t * across) >= width) return false;
  const crossing = Math.abs(across) > 6 && (side * across <= 0 || Math.abs(side) < 3);
  return crossing || ahead < -4 || (!!w.braking && t < .55);
}

// Camera right is the first column of its world matrix. City north
// points along negative Z. Include the difference in road heights.
export function passing(car, camera, driver) {
  const { pose, speed } = car, eye = camera.position;
  const x = pose.x - eye.x, y = pose.y + eye.z, z = pose.z + 3 - eye.y;
  const d2 = x * x + y * y + z * z;
  if (!(d2 < EARSHOT * EARSHOT)) return;
  const d = Math.max(1, Math.sqrt(d2)), right = camera.matrixWorld.elements;
  const pan = clamp((x * right[0] - y * right[2]) / d, -.93, .93);
  const vx = speed * Math.sin(pose.heading) - (driver?.wheel?.vx ?? 0);
  const vy = speed * Math.cos(pose.heading) - (driver?.wheel?.vy ?? 0);
  const radial = (x * vx + y * vy) / d;
  const gain = .36 * (1 - d / EARSHOT) * (car.parked ? 1 : Math.min(1, speed / 9)) *
    (car.age ?? 1) * (1 - (car.away ?? 0)) / (1 + d2 / 1350);
  return { pan, gain, shift: clamp(1125 / (1125 + radial), .84, 1.16) };
}

function output(ctx) {
  const master = ctx.createGain();
  master.gain.value = 0;
  master.connect(ctx.destination);
  const wave = (harmonics) => ctx.createPeriodicWave(new Float32Array(harmonics.length), Float32Array.from(harmonics));
  const engine = wave([0, 1, .74, .36, .23, .1, .084, .035, .023]);
  const horn = wave([0, 1, .71, .43, .24, .15, .13, .055]);
  const noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 1.6), ctx.sampleRate);
  const data = noise.getChannelData(0);
  let seed = 23;
  for (let i = 0; i < data.length; i++) {
    seed = (seed * 16807) % 2147483647;
    data[i] = seed / 1073741824 - 1;
  }
  return { ctx, master, engine, horn, noise, offset: 0 };
}

// StereoPanner is optional on older mobile browsers.
function channel({ ctx, master }) {
  const gain = ctx.createGain(), stereo = ctx.createStereoPanner?.();
  gain.gain.value = 0;
  if (stereo) gain.connect(stereo).connect(master);
  else gain.connect(master);
  return { gain, pan: stereo?.pan };
}

function rolling(mix, car) {
  const { ctx, noise } = mix, ev = electric(car);
  const { gain, pan } = channel(mix);
  const tone = ctx.createOscillator(), volume = ctx.createGain();
  if (ev) tone.type = "sine";
  else tone.setPeriodicWave(mix.engine);
  tone.frequency.value = motor(car.speed, 0, ev).frequency;
  volume.gain.value = 0;
  tone.connect(volume).connect(gain);
  const wheel = ctx.createBufferSource(), band = ctx.createBiquadFilter(), road = ctx.createGain();
  wheel.buffer = noise;
  wheel.loop = true;
  road.gain.value = 0;
  band.type = "bandpass";
  band.Q.value = .75;
  wheel.connect(band).connect(road).connect(gain);
  tone.start();
  wheel.start(0, mix.offset);
  mix.offset = (mix.offset + .29) % noise.duration;
  return {
    set(speed, throttle, level, side, shift) {
      const t = ctx.currentTime, sound = motor(speed, throttle, ev);
      tone.frequency.setTargetAtTime(sound.frequency * shift, t, .07);
      volume.gain.setTargetAtTime(sound.power, t, .045);
      band.frequency.setTargetAtTime(sound.band, t, .09);
      wheel.playbackRate.setTargetAtTime(shift * (.75 + Math.min(.7, Math.abs(speed) / 142)), t, .08);
      road.gain.setTargetAtTime(car.wheel?.clearance > .15 ? 0 : sound.road, t, .06);
      gain.gain.setTargetAtTime(level, t, .05);
      pan?.setTargetAtTime(side, t, .045);
    },
    stop() {
      const t = ctx.currentTime;
      gain.gain.setTargetAtTime(0, t, .018);
      wheel.stop(t + .09);
      tone.stop(t + .09);
    },
  };
}

function horn(mix, car, side, level, length) {
  const { ctx } = mix, { gain, pan } = channel(mix), t = ctx.currentTime;
  if (pan) pan.value = side;
  const heavy = car.kind === "truck" || car.kind === "van";
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(level, t + .014);
  gain.gain.setTargetAtTime(level * .83, t + .022, .035);
  gain.gain.setTargetAtTime(0, t + length, .023);
  for (const hz of heavy ? [316, 391] : [404, 502]) {
    const bell = ctx.createOscillator();
    bell.setPeriodicWave(mix.horn);
    bell.frequency.setValueAtTime(.96 * hz, t);
    bell.frequency.linearRampToValueAtTime(hz, t + .028);
    bell.connect(gain);
    bell.start(t);
    bell.stop(t + length + .13);
  }
}

export function trafficSound() {
  let mix, failed, wait = 0, ownNext = 0, otherNext = 0;
  const voices = new Map(), warnings = new WeakMap();
  function stop() {
    if (!mix) return;
    for (const voice of voices.values()) voice.stop();
    voices.clear();
    // Also silence any short horn tail immediately on mute or exit.
    mix.master.disconnect();
    mix = null;
    wait = 0;
  }
  function ready(music) {
    const ctx = music?.score?.ctx;
    return !music?.muted && !music?.paused && music?.score?.active && music.level > 0 &&
      ctx && ctx !== failed && ctx.state === "running" ? ctx : null;
  }
  function open(ctx, volume) {
    if (mix?.ctx !== ctx) {
      stop();
      mix = output(ctx);
    }
    if (mix.volume !== volume) {
      mix.volume = volume;
      mix.master.gain.setTargetAtTime(volume / 100, ctx.currentTime, .02);
    }
    return mix;
  }
  function fail(ctx) {
    failed = ctx;
    stop();
  }
  return {
    stop,
    honk(music, driver) {
      const ctx = ready(music);
      if (!ctx || !driver?.wheel || ctx.currentTime < ownNext) return false;
      try {
        horn(open(ctx, music.level), driver, 0, .18, .29);
        ownNext = ctx.currentTime + .43;
        music.duck?.();
        return true;
      } catch { fail(ctx); return false; }
    },
    update(music, dt, camera, shown, driver, throttle, mobile) {
      const ctx = ready(music);
      if (!ctx) return stop();
      // Sample the existing draw list, never the entire traffic model.
      // A small preference for current voices avoids swapping at a tie.
      if ((wait -= dt) > 0) return;
      wait = driver ? 1 / 25 : 1 / 12;
      const limit = mobile ? 2 : 4, nearby = [];
      const warn = driver?.wheel && ctx.currentTime >= otherNext;
      let warning;
      for (const car of shown) {
        if (car === driver || car.away >= 1) continue;
        // A fast impact can happen between mix updates. The solver
        // marks the struck car parked and gives it the measured dents.
        // Only a car heard moving immediately beforehand can react.
        const hit = warn && car.parked && car.damage && voices.has(car) &&
          Object.values(car.damage).some(d => d > .03) && Math.abs(car.pose.z - driver.pose.z) < 5 &&
          Math.hypot(car.pose.x - driver.pose.x, car.pose.y - driver.pose.y) < 26;
        if (!hit && (car.parked || car.speed < 1.5)) continue;
        const pass = passing(car, camera, driver);
        if (!pass || pass.gain < .002) continue;
        if (warn && !warning && !(warnings.get(car) > ctx.currentTime) &&
            (hit || conflict(car, driver))) warning = { car, pass };
        if (hit) continue;
        const score = pass.gain * (voices.has(car) ? 1.2 : 1);
        let i = nearby.length;
        while (i && score > nearby[i - 1].score) i--;
        if (i >= limit) continue;
        nearby.splice(i, 0, { car, pass, score });
        if (nearby.length > limit) nearby.pop();
      }
      const moving = driver && (Math.abs(driver.speed) > .55 || throttle > 0);
      if (!moving && !nearby.length && !mix) return;
      try {
        open(ctx, music.level);
        for (const [car, voice] of voices) {
          if ((moving && car === driver) || nearby.some(p => p.car === car)) continue;
          voice.stop();
          voices.delete(car);
        }
        function play(car, power, gain, pan, shift) {
          if (!voices.has(car)) voices.set(car, rolling(mix, car));
          voices.get(car).set(car.speed, power, gain, pan, shift);
        }
        if (moving) play(driver, throttle, 1, 0, 1);
        for (const { car, pass } of nearby) play(car, .28, pass.gain, pass.pan, pass.shift);
        if (warning) {
          const { car, pass } = warning;
          horn(mix, car, pass.pan, pass.gain * .35, .18);
          warnings.set(car, ctx.currentTime + 18);
          otherNext = ctx.currentTime + 5;
        }
      } catch { fail(ctx); }
    },
  };
}
