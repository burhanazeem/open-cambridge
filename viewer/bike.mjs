// Cycling physics, camera feel, and brass bell audio for Bike Cambridge.
// Coordinates use local east/north feet, and yaw runs clockwise from grid north,
// matching viewer/roam.mjs and the Walk camera.
export const MPH_TO_FPS = 22 / 15;
export const FPS_TO_MPH = 15 / 22;
export const CRUISE_SPEED = 12 * MPH_TO_FPS; // 17.6 ft/s (~12 mph)
export const SPRINT_SPEED = 17 * MPH_TO_FPS; // ~24.93 ft/s (~17 mph)
export const WALK_EYE_HEIGHT = 5.75; // ft
export const BIKE_EYE_HEIGHT = 4.9; // ft seated commuter cyclist eye level
export const MAX_LEAN = (3.5 * Math.PI) / 180; // 3.5 deg clamped corner lean

const CRUISE_ACCEL = 7.5; // ft/s^2
const SPRINT_ACCEL = 10.5; // ft/s^2
const BRAKE_DECEL = 24; // ft/s^2
const ROLLING_DRAG = 1.6; // ft/s^2
const AIR_DRAG = 0.08; // 1/s
const WALL_SCRAPE_DECEL = 18; // ft/s^2 scaled by lost normal fraction
const STOP_EPSILON = 0.05; // ft/s
const MAX_BOB = 0.05; // ft (~0.6 in) subtle pedal cadence bob

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

export function createBikeState() {
  return { speed: 0, steer: 0, lean: 0, phase: 0, bob: 0 };
}

export function resetBike() {
  return createBikeState();
}

export function speedMph(speed) {
  return Math.max(0, speed * FPS_TO_MPH);
}

export function bikeInput(held) {
  const has = (k) => held?.has?.(k) || false;
  return {
    pedal: has("w") || has("ArrowUp"),
    brake: has("s") || has("ArrowDown") || has(" "),
    sprint: has("Shift"),
    steer: (has("d") || has("ArrowRight") ? 1 : 0) - (has("a") || has("ArrowLeft") ? 1 : 0),
  };
}

// Advance cycling kinematics by dt seconds, resolving solid building collisions
// via roam.mjs's createWalls instance when provided.
export function stepBike(
  bike,
  { held = new Set(), dt = 0, yaw = 0, x = 0, y = 0, turnDelta = 0, walls = null } = {},
) {
  const step = clamp(dt, 0, 0.1);
  if (step === 0) {
    return {
      state: { ...bike },
      x,
      y,
      yaw,
      moved: 0,
      blocked: false,
      mph: speedMph(bike.speed),
      eyeHeight: BIKE_EYE_HEIGHT + bike.bob,
      active: false,
    };
  }

  const { pedal, brake, sprint, steer: steerInput } = bikeInput(held);

  // 1. Longitudinal speed: brake > pedal > rolling coast.
  let speed = bike.speed;
  if (brake) {
    speed = Math.max(0, speed - BRAKE_DECEL * step);
  } else if (pedal) {
    const top = sprint ? SPRINT_SPEED : CRUISE_SPEED;
    if (speed < top) {
      speed = Math.min(top, speed + (sprint ? SPRINT_ACCEL : CRUISE_ACCEL) * step);
    } else if (speed > top) {
      speed = Math.max(top, speed - (ROLLING_DRAG + AIR_DRAG * speed) * step);
    }
  } else if (speed > 0) {
    speed = Math.max(0, speed - (ROLLING_DRAG + AIR_DRAG * speed) * step);
    if (speed < STOP_EPSILON) speed = 0;
  }

  // 2. Smooth steering and heading update.
  let steer = bike.steer + (steerInput - bike.steer) * Math.min(1, 9 * step);
  if (Math.abs(steer) < 1e-4 && steerInput === 0) steer = 0;
  const speedRatio = Math.min(1, speed / CRUISE_SPEED);
  const turnRate = 1.15 + 0.35 * speedRatio;
  const nextYaw = yaw + steer * turnRate * step;

  // 3. Subtle clamped camera lean into turns (proportional to turn and speed).
  const mouseSteer = turnDelta ? clamp(turnDelta / Math.max(step, 0.016) / 1.8, -1, 1) : 0;
  const combinedSteer = clamp(steer + mouseSteer, -1, 1);
  const leanFactor = Math.min(1, speed / (8 * MPH_TO_FPS));
  const targetLean = combinedSteer * MAX_LEAN * leanFactor;
  let lean = clamp(
    bike.lean + (targetLean - bike.lean) * Math.min(1, 8 * step),
    -MAX_LEAN,
    MAX_LEAN,
  );
  if (Math.abs(lean) < 1e-5 && targetLean === 0) lean = 0;

  // 4. Wall-safe displacement in local east/north feet.
  const dist = speed * step;
  const dx = Math.sin(nextYaw) * dist;
  const dy = Math.cos(nextYaw) * dist;
  let nextX = x + dx;
  let nextY = y + dy;
  let moved = dist;
  let blocked = false;
  if (dist > 1e-6 && walls) {
    [nextX, nextY] = walls.move(x, y, dx, dy);
    moved = Math.hypot(nextX - x, nextY - y);
    if (moved < dist * 0.99) {
      const ratio = moved / dist;
      if (ratio < 0.15) {
        speed = 0;
        blocked = true;
      } else {
        speed = Math.max(0, speed - (1 - ratio) * WALL_SCRAPE_DECEL * step);
      }
    }
  }

  // 5. Gentle pedal cadence bob proportional to rolling speed.
  let phase = bike.phase;
  let bob = bike.bob;
  if (speed > 0.35) {
    const cadence = 0.8 + (speed / CRUISE_SPEED) * 0.65;
    phase = (phase + step * cadence * 2 * Math.PI) % (2 * Math.PI);
    bob = Math.sin(phase) * MAX_BOB * Math.min(1, speed / (6 * MPH_TO_FPS));
  } else {
    bob = bob * Math.max(0, 1 - 10 * step);
    if (Math.abs(bob) < 1e-4) bob = 0;
  }

  const nextState = { speed, steer, lean, phase, bob };
  const active =
    speed > 0 ||
    Math.abs(steer) > 1e-4 ||
    Math.abs(lean) > 1e-4 ||
    Math.abs(bob) > 1e-4 ||
    moved > 1e-6;

  return {
    state: nextState,
    x: nextX,
    y: nextY,
    yaw: nextYaw,
    moved,
    blocked,
    mph: speedMph(speed),
    eyeHeight: BIKE_EYE_HEIGHT + bob,
    active,
  };
}

let bellCtx = null;

// Synthesize a classic two-strike brass bicycle bell ("bring-bring!") using Web Audio.
// Safely returns false when AudioContext is unavailable or blocked.
export function ringBell(AudioCtx = globalThis.AudioContext || globalThis.webkitAudioContext) {
  if (!AudioCtx) return false;
  try {
    if (!bellCtx || bellCtx.state === "closed" || !(bellCtx instanceof AudioCtx)) {
      bellCtx = new AudioCtx();
    }
    if (bellCtx.state === "suspended" && typeof bellCtx.resume === "function") {
      void bellCtx.resume();
    }
    const now = bellCtx.currentTime;
    const strikes = [
      { at: now + 0.005, tail: 0.32, gain: 0.13 },
      { at: now + 0.14, tail: 0.68, gain: 0.15 },
    ];
    // Metallic brass dome partials with a gentle shimmer beat pair.
    const partials = [
      { freq: 2160, weight: 0.52, decay: 1.0 },
      { freq: 2174, weight: 0.34, decay: 0.92 },
      { freq: 4380, weight: 0.18, decay: 0.45 },
      { freq: 5960, weight: 0.08, decay: 0.22 },
    ];
    for (const strike of strikes) {
      for (const p of partials) {
        const osc = bellCtx.createOscillator();
        const env = bellCtx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(p.freq, strike.at);
        const peak = Math.max(0.0005, strike.gain * p.weight);
        const end = strike.at + strike.tail * p.decay;
        env.gain.setValueAtTime(0.0001, strike.at);
        env.gain.linearRampToValueAtTime(peak, strike.at + 0.003);
        env.gain.exponentialRampToValueAtTime(0.0001, end);
        osc.connect(env);
        env.connect(bellCtx.destination);
        osc.start(strike.at);
        osc.stop(end + 0.02);
      }
    }
    return true;
  } catch {
    return false;
  }
}
