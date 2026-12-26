// Arc length, velocity and cross-track offset are all in local US survey feet.
// Distance increases monotonically. The last point joins the first, so there
// is no camera cut, teleport, or special driving rule at the start line.
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(v, hi));
export const wrap = (s, length) => ((s % length) + length) % length;
export const mph = 3600 / 5280;
export function clock(time) {
  if (!Number.isFinite(time)) return "—:——.——";
  const cs = Math.floor(time * 100),
    pad = (n) => String(n).padStart(2, "0");
  return Math.floor(cs / 6000) + ":" + pad(Math.floor(cs / 100) % 60) + "." + pad(cs % 100);
}
const mix = (a, b, k) => a + (b - a) * k;
function angle(a, b) {
  return Math.atan2(Math.sin(b - a), Math.cos(b - a));
}

export function buildCourse(data) {
  const { length, points, legs, clearance, clearanceStep } = data;
  const count = Math.ceil(length / 4),
    step = length / count;
  let segment = 0,
    s = 0;
  const raw = Array.from({ length: count }, (_, i) => {
    const d = i * step;
    for (;;) {
      const [x, y] = points[segment],
        [X, Y] = points[segment + 1],
        span = Math.hypot(X - x, Y - y);
      if ((span && s + span >= d) || segment === points.length - 2) {
        const k = clamp((d - s) / (span || 1), 0, 1);
        return [mix(x, X, k), mix(y, Y, k)];
      }
      s += span;
      segment++;
    }
  });
  // A short symmetric filter rounds the corners of the polylines. Preserve
  // the surveyed stationing for the width samples and street boundaries.
  const rows = raw.map((_, i) => {
    let x = 0,
      y = 0;
    for (let j = -4; j <= 4; j++) {
      const point = raw[wrap(i + j, count)],
        weight = (5 - Math.abs(j)) / 25;
      x += point[0] * weight;
      y += point[1] * weight;
    }
    const d = i * step;
    let left = 12,
      right = 12;
    if (clearance) {
      const a = Math.floor(d / clearanceStep),
        b = (a + 1) % clearance.length;
      const k = (d - a * clearanceStep) / ((b ? b * clearanceStep : length) - a * clearanceStep);
      [left, right] = [0, 1].map((axis) => clamp(mix(clearance[a][axis], clearance[b][axis], k) - 3.8, 0.35, 12));
    }
    return { x, y, left, right };
  });
  const at = (i) => rows[wrap(i, count)];
  rows.forEach((r, i) => {
    const a = at(i - 2),
      b = at(i + 2);
    r.yaw = Math.atan2(b.x - a.x, b.y - a.y);
    r.l = r.left;
    r.r = r.right;
    // Start narrowing before a refuge island, allowing for the nose of the car.
    for (let k = -12; k <= 12; k++) {
      const q = at(i + k),
        taper = Math.max(0, Math.abs(k) - 2) * 1.12;
      r.l = Math.min(r.l, q.left + taper);
      r.r = Math.min(r.r, q.right + taper);
    }
  });
  rows.forEach((r, i) => {
    r.bend = angle(at(i - 5).yaw, at(i + 5).yaw) / (10 * step);
    r.limit = clamp(Math.sqrt(56 / (Math.abs(r.bend) + 0.00012)), 34, 188);
  });
  // A backward braking pass gives human and CPU racers the same bend cues.
  for (let i = count * 2 - 1; i >= 0; i--) {
    const p = at(i),
      q = at(i + 1);
    p.target = Math.min(p.limit, Math.sqrt((q.target ?? q.limit) ** 2 + 2 * step * 53));
  }
  function sample(distance, offset = 0) {
    const f = wrap(distance, length) / step,
      i = Math.floor(f),
      k = f - i;
    const a = at(i),
      b = at(i + 1),
      yaw = a.yaw + angle(a.yaw, b.yaw) * k;
    const u = Math.sin(yaw),
      v = Math.cos(yaw);
    return {
      x: mix(a.x, b.x, k) + v * offset,
      y: mix(a.y, b.y, k) - u * offset,
      u,
      v,
      yaw,
      left: mix(a.l, b.l, k),
      right: mix(a.r, b.r, k),
      bend: mix(a.bend, b.bend, k),
      target: mix(a.target, b.target, k),
      limit: mix(a.limit, b.limit, k),
    };
  }
  function leg(distance) {
    const d = wrap(distance, length);
    return legs.findLastIndex((l) => l.s <= d);
  }
  const turns = [];
  for (let i = 0; i < count; i++) {
    const r = at(i);
    if (r.limit > 104) continue;
    const prev = turns.at(-1);
    if (prev && i * step - prev.end < 128 && Math.sign(prev.bend) === Math.sign(r.bend)) {
      prev.end = i * step;
      if (prev.limit > r.limit) Object.assign(prev, { s: i * step, limit: r.limit, bend: r.bend });
    } else turns.push({ s: i * step, end: i * step, bend: r.bend, limit: r.limit });
  }
  function nextTurn(distance) {
    const d = wrap(distance, length);
    const turn = turns.find((t) => t.s > d - 5) ?? turns[0];
    return turn ? { ...turn, distance: wrap(turn.s - d + 5, length) - 5 } : null;
  }
  return { sample, leg, legs, length, rows, step, nextTurn, turns };
}
