// Additional intersections have different geometry, opposing left turns and even
// same-leg returns. The only observed timing is a count per 900 seconds. Give
// each approach an illustrative release window, then separate conflicting paths.
// The drawing cannot establish signal timing, delays or road capacity.
const CYCLES = 10;
const STEP = 0.12; // seconds between footprint samples
export const HORIZON = 30; // seconds on either side of a crossing

// Ease through a turn, returning smoothly to cruising speed on either side.
// time is signed relative to crossing. The same function drives checks and poses.
export function positionAlong(a, time) {
  return a.speed * time - a.slow * 2 * Math.tanh(time / 2);
}

function footprint(a) {
  const poses = [];
  for (let i = -HORIZON / STEP; i <= HORIZON / STEP; i++) {
    const t = i * STEP, d = positionAlong(a, t);
    if (d < -a.path.before - a.speed * STEP || d > a.path.after + a.speed * STEP) continue;
    const p = a.path.at(d);
    poses.push({ ...p, t });
  }
  if (!poses.length || poses[0].t <= -HORIZON || poses.at(-1).t >= HORIZON)
    throw Error("Replay path exceeds time horizon");
  // Cover a half-step of travel and the sweep of each long vehicle's corners.
  for (let i = 0; i < poses.length; i++) {
    const p = poses[i], prev = poses[i - 1] || p, next = poses[i + 1] || p;
    const swing = Math.max(Math.hypot(p.dx - prev.dx, p.dy - prev.dy),
      Math.hypot(p.dx - next.dx, p.dy - next.dy));
    p.l = (a.length + a.speed * STEP + a.width * swing) / 2 + 0.9;
    p.w = (a.width + a.length * swing) / 2 + 0.35;
    p.radius = Math.hypot(p.l, p.w);
  }
  return poses;
}

// Two paths can meet at the junction, ahead of it, or on a shared exit.
// Find the range of relative crossing times that would overlap anywhere.
// Cache it per pair of movements and dimensions, never per individual vehicle.
function conflict(first, second) {
  let lo = Infinity, hi = -Infinity;
  for (const a of first) {
    for (const b of second) {
      const x = b.x - a.x, y = b.y - a.y, r = a.radius + b.radius;
      if (x * x + y * y > r * r) continue;
      const cos = Math.abs(a.dx * b.dx + a.dy * b.dy);
      const sin = Math.abs(a.dx * b.dy - a.dy * b.dx);
      if (Math.abs(a.dx * x + a.dy * y) > a.l + b.l * cos + b.w * sin ||
          Math.abs(a.dy * x - a.dx * y) > a.w + b.l * sin + b.w * cos ||
          Math.abs(b.dx * x + b.dy * y) > b.l + a.l * cos + a.w * sin ||
          Math.abs(b.dy * x - b.dx * y) > b.w + a.l * sin + a.w * cos) continue;
      lo = Math.min(lo, a.t - b.t - STEP);
      hi = Math.max(hi, a.t - b.t + STEP);
    }
  }
  return { lo, hi };
}

export function trafficScheduler(random, interval) {
  const types = new Map(), samples = [], windows = [];
  const duration = interval / CYCLES;
  let previous = [];

  function prepare(a) {
    const key = a.from + "/" + a.to + "/" + a.kind;
    if (!types.has(key)) {
      const p = a.path.at(-a.path.stop), q = a.path.at(a.path.after);
      const bend = Math.max(0, Math.min(1, 1 - p.dx * q.dx - p.dy * q.dy));
      const motion = {
        track: types.size,
        speed: a.kind === "bike" ? 14 : 27, // ft/s
        slow: (a.kind === "bike" ? 3 : 9) * bend,
      };
      types.set(key, motion);
      samples.push(footprint({ ...a, ...motion }));
      windows.push([]);
    }
    Object.assign(a, types.get(key));
  }

  // Find the nearest clear time on either side, always inside the source bin.
  function reserve(a, target, start, booked) {
    const end = start + interval;
    let lower = target, upper = target;
    while (lower > start || upper < end) {
      const t = lower > start && (upper >= end || target - lower < upper - target) ? lower : upper;
      let left = t, right = t;
      for (let i = booked.length - 1; i >= 0; i--) {
        const b = booked[i];
        if (b.cross < t - 2 * HORIZON) break;
        if (b.cross > t + 2 * HORIZON) continue;
        let span = windows[b.track][a.track];
        if (!span) {
          span = conflict(samples[b.track], samples[a.track]);
          windows[b.track][a.track] = span;
          windows[a.track][b.track] = { lo: -span.hi, hi: -span.lo };
        }
        if (t >= b.cross + span.lo && t <= b.cross + span.hi) {
          left = Math.min(left, b.cross + span.lo - 0.01);
          right = Math.max(right, b.cross + span.hi + 0.01);
        }
      }
      if (left === t) {
        a.cross = t;
        let i = booked.length;
        while (i && booked[i - 1].cross > t) i--;
        booked.splice(i, 0, a);
        return;
      }
      if (lower >= left && lower <= right) lower = left;
      if (upper >= left && upper <= right) upper = right;
    }
    throw Error("No clear crossing time in the recorded quarter hour");
  }

  return function schedule(lanes, start) {
    const approaches = new Map();
    for (const lane of lanes) for (const a of lane) {
      prepare(a);
      if (!approaches.has(a.from)) approaches.set(a.from, []);
      approaches.get(a.from).push(a);
    }
    // Spread each entry's stream across ten 90-second cycles. Proportionate
    // windows let unusually heavy approaches use more of the available time.
    const waves = Array.from({ length: CYCLES }, () => []);
    for (const lane of approaches.values()) {
      for (let i = lane.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [lane[i], lane[j]] = [lane[j], lane[i]];
      }
      const offset = random();
      lane.forEach((a, i) => {
        const slot = CYCLES * (i + offset) / lane.length;
        const cycle = Math.floor(slot);
        // Interleave opposing traffic. Diagonal approaches share the east-west window.
        const phase = a.from === "N" || a.from === "S" ? 1 : 0;
        waves[cycle].push({ a, order: phase + slot - cycle });
      });
    }
    const booked = previous.slice();
    for (const [cycle, wave] of waves.entries()) {
      wave.sort((u, v) => u.order - v.order);
      wave.forEach(({ a }, i) => {
        const fraction = (i + 0.25 + 0.5 * random()) / wave.length;
        reserve(a, start + duration * (cycle + fraction), start, booked);
      });
    }
    const result = booked.slice(previous.length);
    previous = result.filter(a => a.cross >= start + interval - 2 * HORIZON);
    return result;
  };
}
