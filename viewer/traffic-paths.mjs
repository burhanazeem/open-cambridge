import { centralPath, center, legNames } from "./central-paths.mjs";
import { sites } from "./traffic-survey.mjs";

const radians = Math.PI / 180;
const cache = new Map();
const plus = ([x, y], [dx, dy], t) => [x + dx * t, y + dy * t];
const sub = ([x, y], [u, v]) => [x - u, y - v];
const mag = ([x, y]) => Math.hypot(x, y);
const unit = ([x, y], h = Math.hypot(x, y)) => [x / h, y / h];
const cross = ([x, y], [u, v]) => x * v - y * u;
const mix = (a, b, t) => a + (b - a) * t;

function lane(site, code, incoming, bike, offset = 0) {
  const [, degrees, ...sections] = site[code];
  const a = degrees * radians,
    c = Math.cos(a),
    d = Math.sin(a);
  const points = sections.map(([t, left, right, inBike = left - 5.7, outBike = right + 5.7], i) => {
    const motor = (incoming ? left : right) + (i === 0 ? offset : 0);
    const cycle = incoming ? inBike : outBike;
    const v = bike ? cycle : motor;
    return [d * t + c * v, c * t - d * v];
  });
  return incoming ? points.reverse() : points;
}

function tangents(line) {
  return line.map((p, i) => unit(sub(line[i + 1] ?? p, line[i - 1] ?? p)));
}

// A cubic joins the two road mouths. Its controls lie along the lane tangents.
// Use rays to adapt to skew intersections and a symmetric join for through trips.
function reach(p, q, a, b) {
  const delta = sub(q, p),
    den = cross(a, b);
  const fallback = mag(delta) * 0.36;
  if (Math.abs(den) < 0.25) return [fallback, fallback];
  const da = cross(delta, b) / den,
    db = cross(a, delta) / den;
  if (Math.min(da, db) < 8 || Math.max(da, db) > 145) return [fallback, fallback];
  return [da * 0.62, db * 0.62];
}

function build(slug, from, to, bike) {
  const [center, , , site, turns] = sites[slug];
  const exit = slug === "garden-mass" && to === "N" ? "P" : to;
  const arms = turns[from + "-" + to];
  const arriving = lane(site, from, true, bike, arms?.[4]);
  const leaving = lane(site, exit, false, bike, arms?.[5]);
  // Porter Road joins Mass Ave upstream of the median. Feed this offset
  // approach into the common southbound lane before entering the junction.
  if (slug === "mass-somerville" && from === "W") {
    arriving.push(bike ? [-82, 169] : [-82, 172], bike ? [-69, 153] : [-62, 151]);
    arriving.push(...lane(site, "N", true, bike).slice(-2));
  }
  const points = [arriving[0]],
    lengths = [0];
  function cubic(p, c, d, q) {
    const n = Math.ceil(mag(sub(c, p)) + mag(sub(d, c)) + mag(sub(q, d)));
    for (let i = 1; i <= n; i++) {
      const t = i / n,
        h = 1 - t;
      const xy = p.map(
        (v, j) => h * h * h * v + 3 * t * h * h * c[j] + 3 * t * t * h * d[j] + t * t * t * q[j],
      );
      lengths.push(lengths.at(-1) + mag(sub(xy, points.at(-1))));
      points.push(xy);
    }
  }
  function approach(line) {
    const dirs = tangents(line);
    for (let i = 1; i < line.length; i++) {
      const p = line[i - 1],
        q = line[i],
        arm = mag(sub(q, p)) / 3;
      cubic(p, plus(p, dirs[i - 1], arm), plus(q, dirs[i], -arm), q);
    }
  }
  approach(arriving);
  const bar = lengths.at(-1);
  const p = arriving.at(-1),
    q = leaving[0];
  const a = unit(sub(p, arriving.at(-2))),
    b = unit(sub(leaving[1], q));
  if (slug === "cambridge-springfield" && from === "E" && to === "W") {
    // Bend the westbound lane south of the pair of refuge islands.
    const mid = [0, bike ? 16 : 12],
      tangent = unit([-1, 0.17]);
    cubic(p, plus(p, a, 25), plus(mid, tangent, -24), mid);
    cubic(mid, plus(mid, tangent, 24), plus(q, b, -25), q);
  } else {
    const i = bike ? 2 : 0;
    const [r, s] = arms?.[i] ? [arms[i], arms[i + 1]] : reach(p, q, a, b);
    cubic(p, plus(p, a, r), plus(q, b, -s), q);
  }
  // Zero marks half the arc between the two mouths. The release model
  // measures travel in feet, so interpolate by arc length instead of time.
  const stop = (lengths.at(-1) - bar) / 2,
    before = bar + stop;
  approach(leaving);
  const dirs = tangents(points),
    total = lengths.at(-1);
  function at(offset) {
    const d = Math.max(0, Math.min(total, offset + before));
    let lo = 0,
      hi = lengths.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (lengths[mid] > d) hi = mid;
      else lo = mid;
    }
    const t = (d - lengths[lo]) / (lengths[hi] - lengths[lo]);
    const dx = mix(dirs[lo][0], dirs[hi][0], t),
      dy = mix(dirs[lo][1], dirs[hi][1], t);
    const n = Math.hypot(dx, dy);
    return {
      x: center[0] + mix(points[lo][0], points[hi][0], t),
      y: center[1] + mix(points[lo][1], points[hi][1], t),
      dx: dx / n,
      dy: dy / n,
    };
  }
  return { before, after: total - before, stop, at };
}

const central = {
  center,
  legs: legNames,
  path: centralPath,
  curb: [2192.285, -4561.973],
  yaw: Math.atan2(4, 5),
};

export function geometry(slug) {
  if (slug === "central") return central;
  if (!Object.hasOwn(sites, slug)) throw new RangeError("Unknown intersection");
  if (!cache.has(slug)) {
    const [center, curb, degrees, site] = sites[slug];
    const legs = {},
      exits = {},
      paths = new Map();
    for (const [code, [name]] of Object.entries(site)) {
      if (code === "P") exits.N = name;
      else legs[code] = name;
    }
    function path(from, to, kind) {
      const bike = kind === "bike" || kind === "Bicycle";
      if (!Object.hasOwn(legs, from) || !Object.hasOwn(legs, to))
        throw new RangeError("Unknown leg for " + slug);
      const key = from + "/" + to + "/" + (bike ? "bike" : "motor");
      if (!paths.has(key)) paths.set(key, build(slug, from, to, bike));
      return paths.get(key);
    }
    cache.set(slug, { center, curb, yaw: degrees * radians, legs, exits, path });
  }
  return cache.get(slug);
}
