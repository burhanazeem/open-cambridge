// Drawing coordinates are local US survey feet. The intersection is TRANS_Centerlines
// node 1706 (Walk node 782). Measured against the project's curb, road, island and
// pavement marking layers (walk/street-sources.json), not surveyed travel paths.
// The eight Miovision movements recorded 2026-12-16 are through and right only.
export const center = [2187.6, -4507];
export const legNames = {
  N: "Prospect St",
  E: "Mass Ave toward MIT",
  S: "Central Sq / Western Ave",
  W: "Mass Ave toward Harvard",
};

// Rotate the street grid so Mass Ave runs left to right and Prospect runs up.
// The divided south leg enters from Central Sq at Magazine St and exits to Western Ave.
const axis = { N: [0, 1], E: [1, 0], S: [0, -1], W: [-1, 0] };
const scale = Math.sqrt(41);
function project([u, v]) {
  return [center[0] + (5 * u + 4 * v) / scale, center[1] + (5 * v - 4 * u) / scale];
}

// Each row is [feet out from the junction, lateral coordinate for through,
// right, through bike, right bike]. Omit a repeated final value. First row
// marks the inbound stop bar. N shares a single motor approach.
const inbound = {
  N: [
    [57, -9.9, -9.9, -15.5],
    [100, -9.9, -9.9, -15.6],
    [230, -9.4, -9.4, -15],
  ],
  E: [
    [49, 6.4, 20.2, 13.5, 25],
    [125, 6.4, 20.2, 13.5, 25],
    [184, 8.6, 21.4, 14.1, 26],
    [200, 8.6, 21.4, 14.1, 26],
  ],
  W: [
    [75, -8, -22.4, -14.5, -27],
    [142, -8, -21.9, -14.5, -26.7],
    [224, -9, -21.8, -14.5, -26],
  ],
  S: [
    [57.5, 0.5, 10.8, 16.8],
    [80, -0.5, 10.4, 16.5],
    [100, -3.4, 8.7, 15],
    [120, -8, 5.8, 11.5],
    [140, -15.1, -2, 5],
    [160, -26.2, -13, -6],
    [180, -40, -26, -19],
    [205, -57, -45, -40],
  ],
};
// Same layout on exit, with one motor and one bike path.
const outbound = {
  N: [
    [57, 4.7, 10.6],
    [130, 5.5, 11.2],
    [230, 5.7, 11.4],
  ],
  E: [
    [49, -7, -17],
    [126, -7, -16.4],
    [184, -8.4, -21],
    [229, -8.5, -21],
  ],
  W: [
    [48, 8, 17],
    [75, 8, 17],
    [155, 8, 17.5],
    [224, 8.5, 17],
  ],
  S: [
    [57.5, -25.5, -36],
    [82, -24, -34],
    [103, -25.2, -35.8],
    [121, -29.7, -40.1],
    [140, -37.4, -48],
    [160, -49.5, -61],
    [181, -67, -80],
    [210, -94, -109],
  ],
};

const distance = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]);
function tangents(nodes) {
  return nodes.map((p, i) => {
    const a = nodes[i - 1] ?? p,
      b = nodes[i + 1] ?? p,
      h = distance(a, b);
    return [(b[0] - a[0]) / h, (b[1] - a[1]) / h];
  });
}
const shift = (p, dir, r) => [p[0] + dir[0] * r, p[1] + dir[1] * r];
const along = (p, dir) => p[0] * dir[0] + p[1] * dir[1];
const mix = (a, b, t) => a + (b - a) * t;

function build(from, to, bike, wide) {
  const pair = from + to;
  const rightReach = { EN: 0.69, NW: bike ? 0.82 : 0.7, SE: 0.78, WS: wide ? 0.68 : 0.62 };
  const turn = Object.hasOwn(rightReach, pair);
  if (!turn && !["EW", "NS", "SN", "WE"].includes(pair))
    throw RangeError("Unrecorded Central Square movement");
  const a = axis[from],
    b = axis[to];
  const points = [];
  // Short chords give an arc-length lookup. Smooth the approach bends and
  // keep both tangents aligned with the lanes where they meet the intersection.
  function cubic(p, q, r, s) {
    const count = Math.ceil(distance(p, q) + distance(q, r) + distance(r, s));
    for (let j = 1; j <= count; j++) {
      const t = j / count,
        h = 1 - t;
      points.push(
        p.map((v, i) => h * h * h * v + 3 * h * h * t * q[i] + 3 * h * t * t * r[i] + t * t * t * s[i]),
      );
    }
  }
  function lane(nodes, direction, entering) {
    const dirs = tangents(nodes);
    dirs[entering ? nodes.length - 1 : 0] = direction;
    for (let i = 1; i < nodes.length; i++) {
      const p = nodes[i - 1],
        q = nodes[i],
        d = distance(p, q) / 3;
      cubic(p, shift(p, dirs[i - 1], d), shift(q, dirs[i], -d), q);
    }
  }
  // Large vehicles use more of the available turn pocket. Leave the
  // through-bike slot between the motor lanes on both Mass Ave approaches.
  const inset = wide ? ({ EN: 0.09, WS: 0.14, SE: 0.46 }[pair] ?? 0) : 0;
  const approach = inbound[from]
    .map(([s, straight, right, bikeLine, bikeRight = bikeLine]) => {
      const motor = turn ? mix(right, straight, inset) : straight;
      const cycle = turn ? bikeRight : bikeLine;
      const side = bike ? cycle : motor;
      return a[0] ? [a[0] * s, side] : [side, a[1] * s];
    })
    .reverse();
  const exit = outbound[to].map(([s, motor, cycle]) => {
    const side = bike ? cycle : motor;
    return b[0] ? [b[0] * s, side] : [side, b[1] * s];
  });
  points.push(approach[0]);
  lane(approach, [-a[0], -a[1]], true);
  const bar = points.length - 1;
  const p = approach.at(-1),
    q = exit[0],
    delta = [q[0] - p[0], q[1] - p[1]];
  const reach = turn ? rightReach[pair] : 0.4;
  cubic(p, shift(p, a, reach * along(delta, a)), shift(q, b, -reach * along(delta, b)), q);
  lane(exit, b, false);
  // s=0 is the leg bisector, so the stop offset accounts for turn radius.
  const bisect = (point) => along(point, a) - along(point, b);
  const mid = points.findIndex((point) => bisect(point) <= 0);
  const line = points.map(project),
    dirs = tangents(line),
    lengths = [0];
  for (let i = 1; i < line.length; i++) lengths.push(lengths[i - 1] + distance(line[i - 1], line[i]));
  const d0 = bisect(points[mid - 1]),
    d1 = bisect(points[mid]);
  const before = mix(lengths[mid - 1], lengths[mid], d0 / (d0 - d1)),
    after = lengths.at(-1) - before;
  function at(s) {
    const d = Math.max(0, Math.min(before + after, s + before));
    let lo = 0,
      hi = line.length - 1;
    while (hi - lo > 1) {
      const k = (hi + lo) >> 1;
      if (lengths[k] > d) hi = k;
      else lo = k;
    }
    const h = lengths[hi] - lengths[lo],
      t = (d - lengths[lo]) / h;
    const [x0, y0] = line[lo],
      [x1, y1] = line[hi];
    // Blend adjacent tangents to avoid snapping the heading at each chord.
    const dx = mix(dirs[lo][0], dirs[hi][0], t),
      dy = mix(dirs[lo][1], dirs[hi][1], t);
    const n = Math.hypot(dx, dy);
    return { x: mix(x0, x1, t), y: mix(y0, y1, t), dx: dx / n, dy: dy / n };
  }
  return { before, after, stop: before - lengths[bar], at };
}

const cache = new Map();
export function centralPath(from, to, kind) {
  const bike = kind === "bike" || kind === "Bicycle";
  const wide = ["bus", "articulated", "Bus", "ArticulatedTruck"].includes(kind);
  const key = from + "/" + to + "/" + (bike ? "bike" : wide ? "wide" : "motor");
  if (!cache.has(key)) cache.set(key, build(from, to, bike, wide));
  return cache.get(key);
}
