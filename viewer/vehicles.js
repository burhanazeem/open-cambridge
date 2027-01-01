import { portrait, pupil } from "./portrait.mjs";
import { coachwork, vehicleFinish } from "./coachwork.mjs";
// Illustrative street actors for Open Cambridge. Geometry uses feet.
// Local coordinates are [right, up, forward]. North is Three.js -Z.
// Reuse actors by ID across frames. Phase is a stride or crank rotation in cycles.
import * as T from "three";

export const ACTOR_SIZE = {
  car: [15.5, 6.15],
  bus: [40, 8.5],
  truck: [25, 8.25],
  articulated: [55, 8.5],
  bike: [6, 2.1],
  ped: [1.8, 2],
};
const TAU = 2 * Math.PI,
  sin = Math.sin,
  cos = Math.cos;
const sides = [-1, 1],
  dark = 0x202a30,
  tyre = 0x202127,
  steel = 0x7a8283,
  bright = 0xdce1da;
const glass = 0x243e4a,
  sky = 0x517382,
  red = 0xb53428,
  amber = 0xf7a645,
  lens = 0xffefca;
const paint = [
  0xd8dbd7, 0x305877, 0x832e31, 0x454b50, 0x8a999d, 0x274f4a, 0xeeeae1, 0x708597, 0x184369, 0xa54b39,
  0x2c333a, 0xc6cdc9, 0xb6a486,
];
const actors = new WeakMap();
let material, carMaterial,
  users = 0;
function rng(seed) {
  let n = 1977;
  for (const c of String(seed)) n = Math.imul(n ^ c.charCodeAt(0), 16777619);
  return () => {
    n = (Math.imul(n ^ (n >>> 16), 0x45d9f3b) + 0x17b77) | 0;
    return (n >>> 0) / 4294967296;
  };
}
export { rng as vehicleRandom };
const choose = (random, list) => list[Math.floor(random() * list.length)];

// One indexed vertex-colored mesh per actor. Moving parts are ranges in the
// same vertex buffer. A bicycle and its rider stay in a single draw call.
function model(axles) {
  let p = [],
    c = [],
    ix = [],
    colors = new Map(),
    joints = [],
    source,
    normals;
  const rgb = (v) => {
    if (!colors.has(v)) colors.set(v, new T.Color(v));
    return colors.get(v);
  };
  function face(col, a, b, d, e) {
    const i = p.length / 3,
      t = rgb(col);
    function point(q) {
      p.push(q[0], q[1], -q[2]);
      c.push(t.r, t.g, t.b);
    }
    point(a);
    point(b);
    point(d);
    ix.push(i, i + 1, i + 2);
    if (e) {
      point(e);
      ix.push(i, i + 2, i + 3);
    }
  }
  function shell(points, indices, width, height, length, col) {
    const base = p.length / 3, t = rgb(col);
    for (let i = 0; i < points.length; i += 3) {
      const y = points[i + 1] * height / 1000;
      p.push(points[i] * width / 1000, y, points[i + 2] * length / 1000);
      const shade = col === PAINT_MARK || col === 0x324854 || col === red || col === lens
        ? 1 : .62 + .38 * Math.min(1, Math.max(0, y / 2.6));
      c.push(t.r * shade, t.g * shade, t.b * shade);
    }
    for (const i of indices) ix.push(base + i);
  }
  function link(a, b, col) {
    for (let i = 0; i < a.length; i++) {
      const j = (i + 1) % a.length;
      face(col, a[i], a[j], b[j], b[i]);
    }
  }
  function cap(a, col) {
    for (let i = 2; i < a.length; i++) face(col, a[0], a[i - 1], a[i]);
  }
  function box(x, y, z, w, h, d, col) {
    const a = x - w / 2,
      b = x + w / 2,
      l = y - h / 2,
      u = y + h / 2,
      f = z + d / 2,
      r = z - d / 2;
    const F = [
        [a, l, f],
        [b, l, f],
        [b, u, f],
        [a, u, f],
      ],
      R = [
        [a, l, r],
        [b, l, r],
        [b, u, r],
        [a, u, r],
      ];
    link(F, R, col);
    face(col, ...F);
    face(col, ...R);
  }
  function end(z, x, y, w, h, col) {
    face(
      col,
      [x - w / 2, y - h / 2, z],
      [x + w / 2, y - h / 2, z],
      [x + w / 2, y + h / 2, z],
      [x - w / 2, y + h / 2, z],
    );
  }
  function side(x, y, z, h, d, col) {
    face(
      col,
      [x, y - h / 2, z - d / 2],
      [x, y - h / 2, z + d / 2],
      [x, y + h / 2, z + d / 2],
      [x, y + h / 2, z - d / 2],
    );
  }
  function tube(a, b, r, col, n = 6, R = r, capped = false) {
    const h = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
    const u = (Math.abs(h.x) > 0.84 ? new T.Vector3(0, 1, 0) : new T.Vector3(1, 0, 0))
      .cross(h)
      .normalize();
    const v = h.clone().cross(u),
      A = [],
      B = [];
    for (let i = 0; i < n; i++) {
      const dx = u
        .clone()
        .multiplyScalar(cos((TAU * i) / n))
        .addScaledVector(v, sin((TAU * i) / n))
        .toArray();
      A.push(a.map((q, k) => q + dx[k] * r));
      B.push(b.map((q, k) => q + dx[k] * R));
    }
    link(A, B, col);
    if (capped) {
      cap(A, col);
      cap(B, col);
    }
  }
  // Horizontal, elliptical sections of a body or article of clothing.
  function profile(rows, col, n = 7, x = 0) {
    let prev;
    for (const [h, w, d, z = 0] of rows) {
      const ring = [];
      for (let i = 0; i < n; i++) {
        const a = (TAU * i) / n;
        ring.push([x + w * cos(a), h, z + d * sin(a)]);
      }
      if (prev) link(prev, ring, col);
      else cap(ring, col);
      prev = ring;
    }
    cap(prev, col);
  }
  function moving(fn) {
    const a = p.length;
    fn();
    const b = p.length;
    function place(y, z, angle) {
      const C = cos(angle),
        S = sin(angle);
      const pos = geo.attributes.position.array,
        nor = geo.attributes.normal.array;
      for (let j = a; j < b; j += 3) {
        const Y = source[j + 1],
          Z = source[j + 2],
          U = normals[j + 1],
          V = normals[j + 2];
        pos[j + 1] = y + Y * C - Z * S;
        pos[j + 2] = -z + Y * S + Z * C;
        nor[j + 1] = U * C - V * S;
        nor[j + 2] = U * S + V * C;
      }
    }
    joints.push(place);
    return place;
  }
  const geo = new T.BufferGeometry();
  function finish() {
    geo.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    geo.setAttribute("color", new T.Float32BufferAttribute(c, 3));
    geo.setIndex(ix);
    geo.computeVertexNormals();
    if (joints.length) {
      source = geo.attributes.position.array.slice();
      normals = geo.attributes.normal.array.slice();
      for (const key of ["position", "normal"]) geo.attributes[key].setUsage(T.DynamicDrawUsage);
      geo.boundingSphere = new T.Sphere(new T.Vector3(0, 3, 0), 5.75);
    }
    p = c = ix = colors = null;
    return geo;
  }
  function features(skin, seed, detailed) {
    const start = p.length / 3, t = rgb(skin);
    portrait(seed, (x, y, z, light, lip) => {
      p.push(x, y + 2.027, -z);
      c.push(t.r * light, t.g * light * (1 - .52 * lip), t.b * light * (1 - .37 * lip));
    }, (a, b, d) => ix.push(start + a, start + b, start + d), true, detailed);
  }
  return { shell, features, face, link, cap, box, end, side, tube, profile, moving, finish, axles, count: () => p.length / 3 };
}

function wheel(g, x, y, z, r, w, s, fleet = false) {
  const start = g.count();
  const n = fleet ? 14 : r > 1.18 ? 24 : 12;
  function rim(offset, radius) {
    const pts = [];
    for (let i = 0; i < n; i++) {
      const a = (i * TAU) / n;
      pts.push([x + offset * s, y + radius * cos(a), z + radius * sin(a)]);
    }
    return pts;
  }
  const a = rim(-w, r),
    b = rim(-0.055, r),
    c = rim(0, r * 0.91),
    d = rim(0.005, r * 0.56),
    e = rim(0.055, r * 0.43);
  g.link(a, b, tyre);
  g.link(b, c, 0x2f3033);
  g.link(c, d, tyre);
  g.link(d, e, 0xb0b7b8);
  g.cap(e, fleet ? steel : 0x41494c);
  if (fleet) {
    g.cap(rim(0.063, r * 0.28), 0xb0b3ad);
    for (let j = 0; j < 6; j++) {
      const a = (TAU * j) / 6;
      g.side(x + s * 0.07, y + 0.36 * r * cos(a), z + 0.36 * r * sin(a), r * 0.115, r * 0.115, dark);
    }
  } else {
    const front = x + s * 0.065;
    for (let j = 0; j < 5; j++) {
      const a = (TAU * j) / 5;
      const point = (angle, R) => [front, y + R * r * cos(angle), z + R * r * sin(angle)];
      g.face(
        0xbfc5c4,
        point(a - 0.45, 0.12),
        point(a + 0.35, 0.12),
        point(a + 0.23, 0.445),
        point(a - 0.058, 0.445),
      );
    }
    g.cap(rim(0.07, r * 0.17), 0x909da1);
  }
  g.axles?.push([start, g.count(), y, -z]);
}

// The moving street layer shares one immutable geometry per paint scheme.
// Store wheel centers alongside the original vertices so each instance can
// roll at its own speed in the shader without allocating a second mesh.
export function rollingGeometry(coach, id) {
  return withHubs((g) => (coach ? bus(g, rng("bus/" + id)) : car(g, rng("car/" + id))));
}
function withHubs(build) {
  const axles = [], g = model(axles);
  build(g);
  const geo = g.finish();
  const hubs = new T.BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2);
  for (const [start, end, y, z] of axles) {
    for (let i = start; i < end; i++) hubs.setXY(i, y, z);
  }
  geo.setAttribute("hub", hubs);
  return geo;
}

// Specialist traffic bodies use the same pivots and wheel shader.
export function fleetGeometry(build) {
  return withHubs(g => build(g, (x, r, z, s) => wheel(g, x, r, z, r, .81, s, true),
    () => car(g, rng("car"), "suv")));
}

// A plain body for a known kind of car. Its paint is PAINT_MARK, so one shape can be tinted
// for every car that shares it.
export const PAINT_MARK = 0xff00ff;
export function bodyGeometry(shape, close = false) {
  if (close && ["sedan", "suv", "fastback"].includes(shape))
    return withHubs(g => coachwork(g, shape, PAINT_MARK, wheel));
  return withHubs((g) => (shape === "truck" ? freight(g, rng("truck"), false, true) : car(g, rng("car"), shape)));
}

// Curbside illustrations and the same car in Drive share this choice.
function finishOf(random) {
  const color = choose(random, paint), variant = Math.floor(random() * 4);
  return { color, variant, kind: ["sedan", "suv", "fastback", "sedan"][variant] };
}
export function parkedFinish(id) {
  return finishOf(rng("car/" + id));
}

// Wrapped body cross sections, roof pillars and glazing keep the silhouette
// legible at a low camera angle and from the intersection overview.
function car(g, random, shape, detailed = true) {
  const { face, box, end, side, tube } = g;
  const { color: chosen, variant: rolled, kind } = finishOf(random),
    body = shape ? PAINT_MARK : chosen,
    variant = shape ? { sedan: 0, wagon: 3 }[shape] ?? 1 : rolled;
  if (!shape && detailed)
    return coachwork(g, kind, chosen, wheel);
  const pickup = shape === "pickup", van = shape === "van";
  const high = variant === 1 || variant === 2,
    wagon = variant !== 0,
    truck = variant === 2;
  const h = high ? 3.61 : 3.18,
    roof = van ? 7.3 : high ? 5.66 : 4.94;
  const rear = pickup ? -2.1 : wagon ? -7.57 : -5.62,
    back = pickup ? -1.75 : van ? -7.3 : wagon ? -6.33 : -3.31,
    front = van ? 3.1 : 2.1,
    top = van ? 2.62 : 2.2;
  let prev;
  for (const [z, w, t, l] of [
    [-7.68, 2.68, h - 0.31, 0.98],
    [-7.19, 2.99, h, 0.73],
    [-4.4, 3.05, h, 0.72],
    [4.31, 3.05, h - 0.12, 0.72],
    [7.13, 2.98, h - 0.51, 0.77],
    [7.68, 2.67, h - 0.72, 1],
  ]) {
    const q = [
      [-w + 0.22, l, z],
      [w - 0.22, l, z],
      [w, l + 0.23, z],
      [w, t - 0.25, z],
      [w - 0.2, t, z],
      [-w + 0.2, t, z],
      [-w, t - 0.25, z],
      [-w, l + 0.23, z],
    ];
    if (prev) g.link(prev, q, body);
    else g.cap(q, body);
    prev = q;
  }
  g.cap(prev, body);
  box(0, 0.82, 0, 5.93, 0.29, 13.84, dark);
  box(0, 0.97, 7.63, 5.37, 0.32, 0.18, dark);
  box(0, 1, -7.62, 5.29, 0.29, 0.2, dark);
  const profile = (w, y, z) => [-1, 1].map((s) => [s * w, y, z]);
  const b0 = profile(2.77, h - 0.03, rear),
    b1 = profile(top + 0.01, roof - 0.14, back);
  const a0 = profile(2.76, h - 0.11, 4.61),
    a1 = profile(top - 0.01, roof - 0.14, front);
  face(glass, ...a0, a1[1], a1[0]);
  face(0x324854, ...b0, b1[1], b1[0]);
  face(body, ...b1, a1[1], a1[0]);
  const roofMid = (back + front) / 2;
  box(0, roof - 0.098, roofMid, top * 2 - 0.09, 0.178, front - back - 0.06, body);
  if (pickup) {
    box(0, h + 0.02, -4.85, 5.1, 0.05, 4.9, dark);
    for (const s of sides) box(s * 2.8, h + 0.14, -4.85, 0.42, 0.34, 5.4, body);
    box(0, h + 0.14, -7.4, 5.9, 0.34, 0.36, body);
  }
  for (let i = 0; i < 2; i++) {
    const s = sides[i];
    face(0x344f60, b0[i], a0[i], a1[i], b1[i]);
    tube(a0[i], a1[i], 0.119, body, 5, 0.119, true);
    tube(b0[i], b1[i], wagon ? 0.18 : 0.25, body, 5, wagon ? 0.16 : 0.21, true);
    tube(b1[i], a1[i], 0.105, body, 5);
    if (van) {
      // Panel sides behind the front doors.
      const wall = (y, z) => [s * (y < 5 ? 2.84 : top + 0.05), y, z];
      face(body, wall(h - 0.03, -7.55), wall(h - 0.03, 0.2), wall(roof - 0.1, 0.2), wall(roof - 0.1, -7.3));
    }
    tube([s * 2.79, h - 0.015, -0.55], [s * (top + 0.035), roof - 0.12, -0.55], 0.104, van ? body : dark, 4);
    if (wagon && !pickup && !van) tube([s * 2.79, h - 0.02, -4.02], [s * 2.235, roof - 0.1, -4.02], 0.094, dark, 4);
    tube([s * 2.84, h - 0.045, rear], [s * 2.84, h - 0.14, 4.69], 0.048, bright, 4);
    if (high && !pickup && !van) box(s * 1.92, roof + 0.05, roofMid, 0.093, 0.105, front - back - 0.65, steel);
    side(s * 3.066, 1.17, 0, 0.115, 7.24, truck ? dark : steel);
    side(s * 3.062, (h + 0.72) / 2, -0.57, h - 1.18, 0.039, dark);
    for (const z of [-3.62, -0.06])
      box(s * 3.063, h - 0.46, z, 0.075, 0.097, 0.54, body === 0xd8dbd7 ? steel : bright);
    box(s * 3.03, h + 0.23, 3.37, 0.63, 0.28, 0.37, body);
    end(3.177, s * 3.1, h + 0.23, 0.46, 0.194, steel);
    for (const z of [-6.05, 3.52]) side(s * 3.053, h - 0.73, z, 0.036, 1.19, steel);
    for (const z of [-4.92, 4.99])
      wheel(g, s * 3.106, high ? 1.14 : 1.045, z, high ? 1.14 : 1.045, 0.78, s);
    end(7.703, s * 2.03, h - 1.06, 1.16, 0.42, lens);
    end(7.717, s * 2.44, h - 1.13, 0.22, 0.21, amber);
    end(-7.7, s * 2.02, h - 0.86, 1.24, 0.47, red);
    end(-7.714, s * 1.82, h - 0.89, 0.54, 0.13, bright);
  }
  if (van || pickup || shape === "wagon") {
    // Keep the measured class length and the cargo silhouette.
    for (const s of sides) {
      box(s * 2.87, h + .25, 3.21, .52, .21, .14, dark);
      box(s * 3.16, h + .32, 3.1, .34, .39, .39, body);
      end(2.896, s * 3.16, h + .32, .28, .32, sky);
      side(s * 3.065, 1.08, 0, .094, 6.85, steel);
      for (let j = 0; j < 3; j++) end(-7.721, s * 2.02, h - 1.02 + j * .118, 1.14, .034, red);
      if (van) side(s * 3.069, h - .39, -3.29, .073, 5.28, dark);
    }
  }
  end(7.711, 0, h - 1.22, 2.62, 0.68, dark);
  for (let j = 0; j < 3; j++) end(7.722, 0, h - 1.04 - j * 0.17, 2.53, 0.039, steel);
  for (const s of sides) end(s * 7.742, 0, 1.45, 1.03, 0.47, 0xe2e3d7);
}

function bus(g, random) {
  const { box, end, side, tube } = g;
  const vintage = random() < 0.68;
  const body = vintage ? 0x24564c : 0x495461,
    cream = vintage ? 0xf4e6c3 : 0xe7e6de,
    band = vintage ? 0xd2a84d : 0xe5ad31;
  const profile = [
    [-3.82, 0.78],
    [3.82, 0.78],
    [4.17, 1.23],
    [4.17, 9.62],
    [3.84, 10.18],
    [3.2, 10.49],
    [-3.2, 10.49],
    [-3.84, 10.18],
    [-4.17, 9.62],
    [-4.17, 1.23],
  ];
  let prev;
  for (const [z, k] of [
    [-19.92, 0.92],
    [-19.35, 1],
    [19.35, 1],
    [19.92, 0.92],
  ]) {
    const section = profile.map(([x, y]) => [x * k, y, z]);
    if (prev) g.link(prev, section, cream);
    else g.cap(section, cream);
    prev = section;
  }
  g.cap(prev, cream);
  box(0, 10.719, -6, 5.74, 0.53, 10.9, 0xabb1a9);
  box(0, 10.61, 11.2, 3.24, 0.28, 3.1, bright);
  for (let k = 0; k < 9; k++) box(0, 11.018, -9.8 + k * 0.94, 4.25, 0.054, 0.38, steel);
  for (const s of sides) {
    const x = s * 4.184;
    side(x, 2.77, 0, 3.66, 38.72, body);
    side(x * 1.0004, 4.49, 0, 0.27, 38.68, band);
    side(x * 1.0005, 1.69, 0, 0.1, 38.63, bright);
    for (let i = 0; i < 10; i++) {
      const z = -17.47 + i * 3.87,
        door = s > 0 && (i === 9 || i === 4);
      if (door) {
        side(x + s * 0.024, 4.78, z, 7.58, 3.63, dark);
        for (const f of [-1, 1]) {
          side(x + s * 0.038, 6.36, z + 0.85 * f, 3.64, 1.44, sky);
          side(x + s * 0.038, 3.02, z + 0.85 * f, 2.46, 1.44, glass);
        }
        side(x + s * 0.045, 1.2, z, 0.21, 3.5, band);
      } else {
        side(x + s * 0.014, 6.88, z, 3.53, 3.71, dark);
        side(x + s * 0.028, 6.89, z, 3.23, 3.47, glass);
        side(x + s * 0.045, 7.96, z, 0.96, 3.45, sky);
        side(x + s * 0.055, 7.43, z, 0.089, 3.56, steel);
      }
    }
    for (const z of [-12.16, 11.73]) wheel(g, s * 4.235, 1.73, z, 1.73, 1, s, true);
    for (const z of [-18, -8, 7, 14]) side(x + s * 0.039, 1.96, z, 0.14, 0.34, amber);
    end(19.95, s * 1.835, 6.32, 3.55, 4.15, dark);
    end(19.96, s * 1.835, 6.34, 3.31, 3.94, glass);
    end(19.971, s * 1.835, 7.61, 3.31, 1.23, sky);
    tube([s * 0.78, 4.5, 19.99], [s * 2.22, 6.47, 19.99], 0.046, dark, 4);
    box(s * 4.04, 7.79, 19.37, 1.36, 0.136, 0.155, dark);
    box(s * 4.6, 7.18, 19.37, 0.44, 1.24, 0.32, dark);
    end(19.974, s * 2.99, 2.7, 1.29, 0.64, lens);
    end(19.984, s * 3.48, 3.39, 0.43, 0.32, amber);
    end(-19.97, s * 3.31, 3.56, 0.53, 1.36, red);
    end(-19.98, s * 3.31, 4.43, 0.53, 0.31, amber);
  }
  for (const s of sides) {
    end(19.941 * s, 0, 2.66, 7.56, 3.24, body);
    end(19.964 * s, 0, 4.18, 7.51, 0.21, band);
    box(0, 1.17, 19.89 * s, 7.71, 0.51, 0.215, dark);
  }
  end(19.951, 0, 9.18, 6.89, 1.15, dark);
  // A city name on the destination board, without a route assignment.
  const lettering = ["34443", "25755", "HRLHH", "65656", "65655", "72227", "65556", "34553", "74647"];
  let cursor = -3.18;
  for (const glyph of lettering) {
    const w = glyph[0] === "H" ? 5 : 3;
    for (let i = 0; i < 5; i++)
      for (let j = 0; j < w; j++)
        if (parseInt(glyph[i], 32) & (1 << (w - 1 - j)))
          end(19.975, -cursor - j * 0.169, 9.18 + 0.153 * (2 - i), 0.136, 0.123, amber);
    cursor += (w + 1) * 0.169;
  }
  for (let j = 0; j < 3; j++) end(19.975, 0, 2.98 - j * 0.27, 3.32, 0.08, steel);
  end(-19.96, 0, 7.06, 6.76, 2.92, glass);
  for (let j = 0; j < 6; j++) end(-19.979, 0, 2.25 + j * 0.25, 5.02, 0.115, dark);
}

function freight(g, random, semi, plain) {
  const { box, side, end, tube } = g;
  const nose = semi ? 27.5 : 12.5,
    tail = -nose,
    split = nose - (semi ? 14.7 : 7.95),
    width = semi ? 8.46 : 8.2;
  const painted = choose(random, [0x32536b, 0xb44c32, 0xf1eee0, 0x286454, 0x7b3031]), color = plain ? PAINT_MARK : painted;
  const top = semi ? 13.18 : 11.59,
    bed = semi ? 4 : 3.15;
  const length = split - tail,
    center = (tail + split) / 2;
  const panels = choose(random, [0xe9e8df, 0xc7caca, 0xe7dfc7, 0xd2d5cb]);
  box(0, 2.31, nose - 7, 5.56, 1.23, 13.4, dark);
  box(0, (top + bed) * 0.5, center, width, top - bed, length - 0.19, panels);
  box(0, bed - 0.28, center, width + 0.019, 0.56, length - 0.12, steel);
  box(0, top, center, width + 0.035, 0.23, length - 0.12, bright);
  box(0, bed - 1.75, tail + 0.41, width - 0.35, 0.29, 0.36, steel);
  const front = nose - (semi ? 4.75 : 0.15),
    rear = split + (semi ? 1.83 : 0.62),
    cab = (front + rear) / 2;
  const h = semi ? 10.1 : 8.94;
  box(0, 4.18, cab, 7.73, 4.07, front - rear, color);
  box(0, (6.04 + h) / 2, cab, 7.4, h - 6.04, front - rear - 0.13, color);
  box(0, h + 0.17, cab, 7.61, 0.4, front - rear + 0.06, color);
  box(0, h + 0.69, rear + 1.7, 6.55, 0.7, 3.64, panels);
  const hood = semi ? 5.13 : 7.5;
  if (semi) box(0, 4.25, nose - 2.51, 5.33, 3.45, 5.08, color);
  end(front - 0.046, 0, 7.67 + (h - 9) / 2, 6.88, h - 6.68, glass);
  end(front - 0.037, 0, h - 0.67, 6.85, 0.73, sky);
  end(front - 0.029, 0, 7.67 + (h - 9) / 2, 0.09, h - 6.6, dark);
  box(0, 1.87, nose - 0.16, 7.73, 0.89, 0.3, steel);
  end(nose + 0.031, 0, 4.02, hood - 0.42, 3.18, dark);
  for (let i = 0; i < 7; i++) end(nose + 0.04, 0, 2.73 + i * 0.417, hood - 0.61, 0.09, steel);
  const rearAxles = semi ? [tail + 5.15, tail + 9.1, split + 0.22, split + 4.04] : [tail + 4.7];
  for (const s of sides) {
    const x = s * (width * 0.5 + 0.019),
      X = s * 3.725;
    side(x, bed + 0.24, center, 0.17, length - 0.24, red);
    for (let z = tail + 1; z < split; z += 2.21)
      side(x + 0.015 * s, bed + 0.245, z, 0.166, 1.08, bright);
    for (let z = tail + 0.38; z < split; z += 2.57)
      side(x, bed + (top - bed) / 2, z, top - bed - 0.94, 0.065, 0xb0baba);
    side(x, bed + (top - bed) * 0.7, center, 0.77, length - 0.14, color);
    side(X, h - 1.44, front - 2.64, h - 6.48, 4.45, glass);
    side(X + s * 0.013, h - 0.66, front - 2.64, 0.55, 4.45, sky);
    side(3.89 * s, 4.58, front - 4.39, 0.16, 0.64, dark);
    box(4.12 * s, h - 1.26, front - 0.25, 1.1, 0.13, 0.13, steel);
    box(4.41 * s, h - 1.87, front - 0.25, 0.51, 1.46, 0.35, dark);
    if (semi) {
      box(2.99 * s, 4.13, nose - 2.38, 1.85, 1.42, 4.65, color);
      tube(
        [3.45 * s, 2.94, split + 1.02],
        [3.45 * s, 11.78, split + 1.02],
        0.181,
        steel,
        7,
        0.181,
        true,
      );
      tube([3.43 * s, 2.2, split + 4.33], [3.43 * s, 2.2, front - 1.61], 0.695, steel, 9, 0.695, true);
    }
    for (const z of [...rearAxles, nose - 2.96])
      wheel(g, s * (semi ? 4.18 : 4.076), semi ? 1.8 : 1.52, z, semi ? 1.8 : 1.52, 1.03, s, true);
    end(nose + 0.053, s * 3.19, 3.23, 1.21, 0.48, lens);
    end(nose + 0.056, s * 3.58, 3.69, 0.33, 0.19, amber);
    box(s * 2.63, bed - 1.16, tail + 0.41, 0.23, 1.34, 0.2, dark);
    end(tail + 0.026, s * 3.27, bed - 0.24, 0.88, 0.29, red);
    box(s * 1.09, (top + bed) / 2, tail + 0.061, 0.08, top - bed - 0.76, 0.105, steel);
    for (const h of [bed + 0.63, top - 1, top - 3.3]) end(tail + 0.03, s * 3.66, h, 0.72, 0.21, steel);
  }
  end(tail + 0.06, 0, (top + bed) / 2, 0.07, top - bed, dark);
}

const skinColors = [0xb6744f, 0xe0a579, 0x8c573f, 0x704632, 0xd08c60, 0xf0c29a];
const hairColors = [0x362a25, 0x292426, 0xa77143, 0x464447, 0x593b27, 0x918979];
const jackets = [0xbe573b, 0x315868, 0x486148, 0xd19730, 0xa75d68, 0x754831, 0x416b92, 0x94382b];
const jeans = [0x354656, 0x594e49, 0x25313e, 0x695d50, 0x254963, 0x514b45];

function bicycle(g, random) {
  const { box, tube, face } = g;
  const color = choose(random, [0xc24432, 0x2e6768, 0xe19d36, 0x697d89, 0x456991]),
    r = 1.066;
  const hubs = [-1.81, 1.81],
    wheels = [];
  for (const center of hubs) {
    const ring = (x, radius) =>
      Array.from({ length: 20 }, (_, i) => [
        x,
        r + radius * sin((i * TAU) / 20),
        center + radius * cos((i * TAU) / 20),
      ]);
    const a = ring(-0.083, r),
      b = ring(0.083, r);
    g.link(a, b, tyre);
    for (const s of sides) {
      const inner = ring(s * 0.068, r - 0.094);
      g.link(s < 0 ? a : b, inner, tyre);
      g.link(inner, ring(s * 0.07, r - 0.126), steel);
    }
    tube([-0.166, r, center], [0.166, r, center], 0.095, steel, 6, 0.095, true);
    wheels.push(
      g.moving(() => {
        for (let i = 0; i < 7; i++) {
          const a = (TAU * i) / 14,
            dy = 0.94 * cos(a),
            dz = 0.94 * sin(a);
          face(
            steel,
            [0, -dy - 0.016, -dz],
            [0, dy - 0.016, dz],
            [0, dy + 0.016, dz + 0.016],
            [0, -dy + 0.016, -dz + 0.016],
          );
        }
      }),
    );
  }
  const axle = [0, 1.01, 0],
    seat = [0, 2.94, -0.56],
    head = [0, 2.62, 1.265];
  tube(axle, seat, 0.073, color, 6);
  tube(head, axle, 0.074, color, 6);
  tube(seat, head, 0.068, color, 6);
  tube([0, 2.38, 1.34], [0, 3.088, 1.135], 0.091, color, 6);
  for (const s of sides) {
    const a = [s * 0.148, r, hubs[0]],
      b = [s * 0.148, r, hubs[1]];
    tube(seat, a, 0.049, color, 5);
    tube(a, [s * 0.14, 1.01, 0], 0.057, color, 5);
    tube(head, b, 0.064, steel, 5);
    tube([s * 0.58, 3.21, 1.44], [s * 0.79, 3.17, 1.37], 0.077, dark, 6);
  }
  box(0, 3.038, -0.54, 0.53, 0.119, 0.77, dark);
  tube([0, 3.07, 1.15], [0, 3.21, 1.44], 0.063, steel, 5);
  tube([-0.72, 3.21, 1.44], [0.72, 3.21, 1.44], 0.063, steel, 5);
  tube([-0.228, 1.01, 0], [0.228, 1.01, 0], 0.247, steel, 10, 0.247, true);
  for (const s of sides)
    tube([0.218, 1.01 + s * 0.22, 0], [0.215, r + s * 0.096, -1.81], 0.022, dark, 4);
  box(0, 2.56, -0.62, 0.2, 0.135, 0.12, red);
  box(0, 2.9, 1.36, 0.17, 0.17, 0.16, lens);
  if (random() > 0.53) {
    box(0, 2.26, -1.77, 0.79, 0.067, 1.42, steel);
    box(-0.363, 1.83, -1.88, 0.39, 0.78, 1.02, color);
    box(-0.363, 2.159, -1.88, 0.41, 0.18, 1.05, dark);
  }
  const crank = sides.map((s) =>
    g.moving(() => tube([s * 0.223, 0, 0], [s * 0.23, -0.533, 0], 0.046, steel, 5)),
  );
  return (phase) => {
    for (let i = 0; i < 2; i++) {
      wheels[i](r, hubs[i], phase * 2.38);
      crank[i](1.01, 0, phase + Math.PI * i);
    }
  };
}

// Two-link inverse kinematics pin the sole to the moving pedal or pavement.
// A small hip rise accompanies each step. Arms counter-swing during walking.
function person(g, random, bike, detailed) {
  const { box, tube, profile, moving } = g;
  const skin = choose(random, skinColors),
    hair = choose(random, hairColors),
    coat = choose(random, jackets);
  const trousers = choose(random, jeans),
    shoe = choose(random, [0x383437, 0x9d7351, 0xd9d6c8]);
  const long = random() > 0.62,
    pack = bike || random() > 0.55;
  const torso = moving(() => {
    profile(
      [
        [-0.146, 0.488, 0.36],
        [0.58, 0.43, 0.31],
        [1.35, 0.57, 0.353],
        [1.56, 0.46, 0.29],
        [1.64, 0.21, 0.2],
      ],
      coat,
      8,
    );
    profile(
      [
        [1.52, 0.169, 0.156],
        [1.81, 0.162, 0.147],
      ],
      skin,
      6,
    );
    g.features(skin, hair ^ coat, detailed);
    for (const s of sides) {
      tube([s * .065, 2.035, .299], [s * .145, 2.035, .29], .016, 0xb5a397);
      const x = s * pupil.x, y = 2.027 + pupil.y;
      tube([x, y, pupil.back], [x, y, pupil.front], .018, 0x2d2724, 8, .016, true);
      tube([s * .054, 2.095, .334], [s * .163, 2.093, .284], .011, hair);
    }
    profile(
      [
        [2.116, 0.306, 0.34, -0.018],
        [2.263, 0.338, 0.366, -0.025],
        [2.43, 0.211, 0.245, -0.031],
      ],
      hair,
      8,
    );
    if (long) box(0, 1.913, -0.251, 0.51, 0.54, 0.229, hair);
    if (bike) {
      profile(
        [
          [2.2, 0.37, 0.44],
          [2.38, 0.362, 0.46],
          [2.56, 0.218, 0.32],
        ],
        bright,
        8,
      );
      box(0, 2.242, 0.359, 0.583, 0.066, 0.32, dark);
      for (const s of sides) box(s * 0.126, 2.552, -0.011, 0.059, 0.046, 0.515, dark);
    } else if (random() > 0.69) {
      profile(
        [
          [2.16, 0.346, 0.38],
          [2.34, 0.294, 0.327],
          [2.48, 0.17, 0.21],
        ],
        trousers,
        8,
      );
      box(0, 2.188, 0.326, 0.535, 0.078, 0.38, trousers);
    }
    box(0, 0.733, 0.333, 0.04, 1.36, 0.057, steel);
    if (pack) {
      profile(
        [
          [0.28, 0.314, 0.145, -0.46],
          [0.425, 0.426, 0.255, -0.46],
          [1.34, 0.412, 0.264, -0.46],
          [1.49, 0.275, 0.15, -0.46],
        ],
        dark,
      );
      box(0, 0.676, -0.711, 0.632, 0.48, 0.11, trousers);
      for (const s of sides) tube([s * 0.26, 0.685, 0.273], [s * 0.36, 1.57, 0.21], 0.055, dark, 4);
    }
  });
  const limbs = sides.map((s) => {
    const x = s * (bike ? 0.36 : 0.25),
      arm = s * 0.58;
    const thigh = moving(() => tube([x, 0.065, 0], [x, -1.43, 0], 0.222, trousers, 7, 0.155, true));
    const shin = moving(() => tube([x, 0.123, 0], [x, -1.4, 0], 0.156, trousers, 7, 0.112, true));
    const foot = moving(() => {
      box(x, -0.089, 0.14, 0.297, 0.224, 0.811, shoe);
      box(x, -0.207, 0.154, 0.316, 0.076, 0.85, bright);
      if (bike) box(x, -0.281, 0.154, 0.311, 0.077, 0.324, dark);
    });
    const upper = moving(() => tube([arm, 0.119, 0], [arm, -0.905, 0], 0.174, coat, 7, 0.129, true));
    const lower = moving(() => {
      tube([arm, 0.079, 0], [arm, -0.781, 0], 0.135, long ? coat : skin, 7, 0.093, true);
      tube([arm, -0.751, 0], [arm, -0.945, 0], 0.101, skin, 6, 0.123, true);
      tube([arm, -0.945, 0], [arm, -1.017, 0], 0.123, skin, 6, 0.085, true);
    });
    return { thigh, shin, foot, upper, lower };
  });
  return (phase) => {
    const lean = bike ? -0.393 : -0.042,
      bob = cos(2 * phase);
    const pelvis = bike ? 3.28 + 0.023 * bob : 2.866 - 0.098 * bob;
    const offset = bike ? -0.54 : 0;
    torso(pelvis, offset, lean);
    for (let i = 0; i < 2; i++) {
      const t = phase + i * Math.PI,
        { thigh, shin, foot, upper, lower } = limbs[i];
      const lift = Math.max(0, sin(t));
      const ay = bike ? 1.296 - 0.533 * cos(t) : 0.246 + 0.368 * lift;
      const az = bike ? 0.533 * sin(t) - 0.154 : -1.05 * cos(t);
      const dy = pelvis - ay,
        dz = az - offset;
      const bend = Math.acos(clamp(Math.hypot(dy, dz) / 2.78, 0, 1));
      const angle = Math.atan2(dz, dy) + bend;
      thigh(pelvis, offset, angle);
      shin(pelvis - 1.39 * cos(angle), offset + 1.39 * sin(angle), angle - 2 * bend);
      foot(ay, az, bike ? 0 : 0.28 * lift * cos(t));
      const sy = pelvis + 1.435 * cos(lean),
        sz = offset - 1.435 * sin(lean);
      let a = 0.48 * cos(t) - 0.136,
        elbow = a + 0.36;
      if (bike) {
        const d = sy - 3.21,
          f = 1.44 - sz,
          D = Math.hypot(d, f);
        a = Math.atan2(f, d) - Math.acos(clamp(D / 1.788, 0, 1));
        elbow = Math.atan2(f - 0.894 * sin(a), d - 0.894 * cos(a));
      }
      upper(sy, sz, a);
      lower(sy - 0.894 * cos(a), sz + 0.894 * sin(a), elbow);
    }
  };
}
function clamp(v, a, b) {
  return Math.max(a, Math.min(v, b));
}

/** Construct one reusable actor. Keep the returned group until its trip ends. */
export function createActor(kind, id = 0, detailed = true) {
  if (kind === "pedestrian") kind = "ped";
  if (!Object.hasOwn(ACTOR_SIZE, kind)) throw new RangeError("Unknown street actor " + kind);
  const actor = new T.Group(),
    g = model(),
    random = rng(kind + "/" + id);
  let wheels, body;
  if (kind === "ped" || kind === "bike") {
    if (kind === "bike") wheels = bicycle(g, random);
    body = person(g, random, kind === "bike", detailed);
    if (kind === "ped") actor.scale.setScalar(0.915 + 0.166 * random());
  } else if (kind === "bus") bus(g, random);
  else if (kind === "car") car(g, random, null, detailed);
  else freight(g, random, kind === "articulated");
  if (!material) {
    material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
    material.userData.shared = true;
  }
  users++;
  if (kind === "car" && !carMaterial) {
    carMaterial = vehicleFinish(material.clone());
    carMaterial.userData.shared = true;
  }
  const mesh = new T.Mesh(g.finish(), kind === "car" ? carMaterial : material);
  mesh.name = kind;
  mesh.castShadow = mesh.receiveShadow = true;
  actor.add(mesh);
  actor.name = "Street " + kind;
  actor.userData.kind = kind;
  actor.userData.id = id;
  actors.set(actor, { mesh, wheels, body, cycle: null });
  return poseActor(actor, 0, 0, 0, 0);
}

/** poseActor(actor, eastFt, northFt, clockwiseRadiansFromNorth, phaseCycles)
 * or poseActor(actor, {x,y,dx,dy,elevation}, phaseCycles).
 * Advance the phase approximately once per 5.3 ft walked or 16 ft ridden.
 * Freeze phase for stopped actors. Optional elevation is the local ground in ft.
 */
export function poseActor(actor, x, y, heading = 0, phase = 0) {
  const record = actors.get(actor);
  if (!record) return actor;
  let base = 0;
  if (typeof x === "object") {
    const s = x;
    phase = y ?? s.phase ?? 0;
    heading = s.heading ?? Math.atan2(s.dx, s.dy);
    x = s.x;
    y = s.y;
    base = s.elevation ?? 0;
  }
  actor.position.set(x, base + 0.014, -y);
  actor.rotation.y = -heading;
  if (record.body && record.cycle !== phase) {
    record.cycle = phase;
    record.wheels?.(phase * TAU);
    record.body(phase * TAU);
    const attrs = record.mesh.geometry.attributes;
    attrs.position.needsUpdate = true;
    attrs.normal.needsUpdate = true;
  }
  return actor;
}

/** Detach an actor and release its buffers. Shared material lives until the last disposal. */
export function disposeActor(actor) {
  const record = actors.get(actor);
  if (!record) return;
  actor.removeFromParent();
  record.mesh.geometry.dispose();
  actor.remove(record.mesh);
  actors.delete(actor);
  if (--users === 0) {
    material.dispose();
    carMaterial?.dispose();
    carMaterial = null;
    material = null;
  }
}
