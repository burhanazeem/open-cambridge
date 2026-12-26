// Illustrative dinghies on the Charles. Water level and station offsets
// use the same local feet as memorial-road.mjs. No harbor survey is implied.
import * as T from "three";
import { sample } from "./memorial-course.mjs";

// [station, distance left of the drive, length, heading, sail up]
// The groups bracket the bridge and stay clear of mapped buildings.
// Inspect actual hull clearances with memorial-landmarks.test.mjs.
export const moorings = [
  [1370, 250, 21, 2.3],
  [1465, 281, 22, 2.5],
  [1520, 262, 18, 2.2],
  [1630, 321, 21, 2.3],
  [1780, 420, 23, -2.02, true],
  [1870, 495, 22, -1.94, true],
  [1980, 370, 19, 1.8, true],
  [2075, 273, 13, 2.5],
  [2100, 251, 13, 2.4],
  [2180, 260, 13, 2.4],
  [2290, 337, 17, 2.4],
  [2530, 410, 23, -2.25, true],
  [2610, 550, 24, -2.1, true],
  [2780, 326, 12.5, 2.4],
  [2800, 324, 12.5, 2.4],
  [2820, 320, 12.5, 2.4],
  [2840, 318, 12.5, 2.4],
  [2940, 392, 14, 2.3],
  [3020, 410, 21, 2.5],
  [3120, 300, 12.5, 2.4],
  [3143, 306, 12.5, 2.4],
  [3170, 316, 12.5, 2.4],
  [3260, 389, 18, 2.3],
  [3420, 336, 15, -1.85, true],
  [3480, 391, 16, -1.88, true],
  [3670, 480, 22, -1.72, true],
  [3770, 505, 23, -1.75, true],
  [4940, 272, 16, 2.46],
  [5020, 280, 19, 2.27],
  [5200, 500, 23, 1.74, true],
  [5350, 430, 24, 1.79, true],
  [5460, 390, 19, 1.82, true],
  [6000, 525, 21, -2, true],
  [6280, 365, 18, -1.74, true],
];

// Cross sections from the transom to the bow of a 12½-foot hull. Scale
// individual boats about their waterline. The keel is below the surface.
const sections = [
  [-6.25, 1.49, 1.12],
  [-3.6, 2.09, 1.05],
  [0, 2.2, 1.02],
  [2.8, 1.78, 1.18],
  [4.9, 0.96, 1.42],
  [6.25, 0, 1.7],
];
const white = 0xfffdf0,
  metal = 0xd0d2d3,
  cord = 0x646565;
const fleet = [0x17435e, 0xaf3435, 0x1c8299, 0xe2a03f, 0x2f6489];

// Each group is an indexed static draw. Small details are built from
// tapered strips and swept columns to keep the skyline inexpensive.
function flotilla(scene, material, group) {
  const pos = [],
    colors = [],
    index = [],
    tint = new T.Color();
  for (const [id, [station, delta, length, yaw, underWay]] of group) {
    const p = sample(station, -delta);
    const c = Math.cos(yaw),
      s = Math.sin(yaw),
      scale = length / 12.5;
    const color = fleet[id % fleet.length];
    const vertex = ([x, y, z]) => {
      pos.push(p.x + scale * (x * c + z * s), -4.5 + scale * y, -p.y + scale * (z * c - x * s));
      colors.push(tint.r, tint.g, tint.b);
      return pos.length / 3 - 1;
    };
    function quad(a, b, c, d, paint) {
      tint.setHex(paint);
      const i = vertex(a);
      vertex(b);
      vertex(c);
      vertex(d);
      index.push(i, i + 1, i + 2, i, i + 2, i + 3);
    }
    function rod(a, b, r, paint) {
      const start = new T.Vector3(...a),
        finish = new T.Vector3(...b);
      const v = finish.clone().sub(start).normalize();
      const u = v
        .clone()
        .cross(new T.Vector3(0, 0, 1))
        .normalize();
      if (!u.lengthSq()) u.set(1, 0, 0);
      const w = v.clone().cross(u);
      let prevA, prevB;
      for (let j = 0; j <= 5; j++) {
        const t = (j * 2 * Math.PI) / 5;
        const offset = u
          .clone()
          .multiplyScalar(Math.cos(t) * r)
          .addScaledVector(w, Math.sin(t) * r);
        const a = start.clone().add(offset).toArray(),
          b = finish.clone().add(offset).toArray();
        if (j) quad(prevA, a, b, prevB, paint);
        prevA = a;
        prevB = b;
      }
    }
    for (let j = 1; j < sections.length; j++) {
      const [x0, w0, y0] = sections[j - 1],
        [x1, w1, y1] = sections[j];
      for (const sign of [-1, 1]) {
        const a = w0 * sign,
          b = w1 * sign;
        quad([x0, -0.33, a * 0.65], [x0, y0 - 0.28, a], [x1, y1 - 0.28, b], [x1, -0.33, b * 0.65], color);
        quad([x0, y0 - 0.28, a], [x0, y0, a], [x1, y1, b], [x1, y1 - 0.28, b], white);
        quad([x0, y0, a], [x0, y0, 0.81 * a], [x1, y1, 0.81 * b], [x1, y1, b], white);
        quad([x0, y0, 0.81 * a], [x0, 0.14, 0], [x1, 0.14, 0], [x1, y1, 0.81 * b], 0x666a65);
      }
    }
    quad([-6.25, 0, -1], [-6.25, 1.12, -1.49], [-6.25, 1.12, 1.49], [-6.25, 0, 1], white);
    // Mast, shrouds, boom and pennant.
    rod([2, 0.5, 0], [1.7, 18, 0], 0.1, metal);
    rod([2, 3.7, 0], [-5.8, 3.5, 0], 0.115, cord);
    for (const sign of [-1, 1]) rod([-0.2, 1.02, 2.1 * sign], [1.75, 14, 0], 0.027, cord);
    quad([1.72, 17.94, 0], [1.72, 17.42, 0], [0.32, 17.58, 0.13], [0.42, 17.72, 0.11], color);
    if (!underWay) {
      rod([1.8, 3.85, 0], [-5.5, 3.65, 0], 0.25, color);
      rod([6, 1.56, 0], [11, 0.1, 0], 0.037, cord);
      rod([11, -0.08, 0], [11, 0.55, 0], 0.35, 0xdf7d35);
      continue;
    }
    // A lightly cambered sail. Fabric seams and a single coloured panel
    // catch the light from either approach, with a small jib on larger boats.
    function canvas(offset, span, y, top, bow) {
      const point = (u, v) => [
        offset + span * (1 - v * 0.975) * u - 0.32 * v,
        y + (top - y) * v - 0.23 * u * (1 - v),
        (0.83 * Math.sin(u * Math.PI) + 0.55 * u) * (1 - v),
      ];
      for (let k = 0; k < 8; k++)
        for (let j = 0; j < 4; j++) {
          const u = j / 4,
            v = k / 8;
          const tone = !bow && k === 5 ? color : k % 2 ? white : 0xf4f1de;
          quad(point(u, v), point(u + 0.25, v), point(u + 0.25, v + 0.125), point(u, v + 0.125), tone);
        }
    }
    canvas(1.94, -7.55, 3.74, 17.2, false);
    if (length > 16) canvas(2.12, 4.03, 2.1, 13.6, true);
    rod([-1.6, 0.65, -1.5], [-1.5, 2.3, -1.8], 0.45, color);
    rod([-1.48, 2.2, -1.8], [-1.45, 2.95, -1.81], 0.31, 0x49362d);
    rod([-1.49, 2.84, -1.82], [-1.48, 3.02, -1.83], 0.39, white);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  g.computeBoundingSphere();
  const boats = new T.Mesh(g, material);
  boats.name = "Charles River · sailboats";
  scene.add(boats);
  return boats;
}

export function addRiver(scene) {
  const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  const groups = new Map();
  moorings.forEach((spec, i) => {
    const key = Math.floor(spec[0] / 1200);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push([i, spec]);
  });
  return Array.from(groups.values(), (list) => flotilla(scene, material, list));
}
