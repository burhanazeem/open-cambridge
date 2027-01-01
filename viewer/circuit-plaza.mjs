// DeGuglielmo Plaza on Brattle Street. See walk/CIRCUIT-PLAZA.md.
// The elevator and stair are independent of the main headhouse on Mass Ave.
import * as T from "three";
import { frame, mount, signs } from "./avenue-transit.mjs";

const granite = 0xbfbdb5,
  steel = 0x8e989a,
  light = 0xd4d9d6,
  dark = 0x354449;
const sides = [-1, 1];

// Replace the estimated extrusion with a low base under the glass enclosure.
export function plazaHeight(b) {
  return b[4] === 915 && b[0] === "999-863" && b[2] === "OUTBLDG" && !b[6] ? 0.44 : null;
}

function elevator({ place, face }, mobile) {
  place(0, 0.32, 0, 11.13, 0.63, 10.06, granite);
  place(0, 14.95, 0, 11.29, 0.37, 10.34, steel);
  place(0, 15.21, 0, 10.97, 0.17, 10.08, light);
  // Steel cage inside a clear lower shaft, frosted crown above the lift car.
  for (const s of sides) {
    for (const z of [-4.81, 4.81]) place(5.28 * s, 7.55, z, 0.33, 14.56, 0.33, steel);
    place(4.16 * s, 7.49, 0, 0.35, 14.7, 0.46, dark);
    place(0, 4.87, s * 4.94, 10.68, 8.44, 0.09, 0x6995a4, 0, true);
    place(0, 11.97, s * 4.94, 10.68, 5.75, 0.15, 0xacc2ca);
    place(s * 5.39, 11.97, 0, 0.15, 5.75, 9.76, 0x9fb8bf);
    place(s * 5.39, 4.87, 0, 0.09, 8.44, 9.67, 0x739ba6, 0, true);
    for (const h of [0.76, 3.03, 5.89, 9.08, 14.69]) {
      place(0, h, s * 4.99, 10.72, 0.18, 0.29, steel);
      place(s * 5.43, h, 0, 0.24, 0.19, 9.82, steel);
    }
    place(0, 7.6, s * 5.06, 0.31, 14.48, 0.22, dark);
    place(s * 5.47, 11.82, 0, 0.25, 5.73, 0.22, steel);
    if (!mobile) {
      place(0, 14.15, s * 5.44, 10.71, 0.16, 0.91, steel);
      place(0, 14.03, s * 5.78, 9.81, 0.13, 0.17, 0xfff8e3);
    }
    // Reflective cabin and the two door leaves facing into the plaza.
    place(s * 1.73, 4.3, 0, 3.21, 7.53, 7.9, 0x435761);
    place(s * 1.73, 5.91, 4, 3.02, 3.83, 0.08, 0x849798);
    place(5.52, 4.04, s * 1.43, 0.3, 7.99, 2.81, steel);
    place(5.69, 4.94, s * 1.4, 0.08, 4.69, 2.21, 0x36484f);
    place(5.71, 4.4, s * 3.31, 0.49, 8.75, 0.68, light);
  }
  place(7.2, 8.82, 0, 4.68, 0.37, 7.99, light);
  place(9.53, 8.79, 0, 0.16, 0.43, 8.05, steel);
  face(0, 11.66, 5.24, 3.63, 3.63, "T");
  face(5.67, 11.66, 0, 3.63, 3.63, "T", Math.PI / 2);
}

export function brattleStair({ place, face, beam }, mobile) {
  // The U-shaped surround follows City wall 4972. Use shaded treads rather
  // than cutting the ground surface to suggest the descent to the busway.
  place(0, 0.102, 0, 9.92, 0.1, 22.96, 0x151d1e);
  for (let j = 0; j < 12; j++) {
    const z = -10.94 + j * 0.98;
    const shade = new T.Color(0x988675).multiplyScalar(0.79 ** (j + 1)).getHex();
    place(0, 0.26 - j * 0.008, z, 9.23, 0.031, 0.955, shade);
    if (j === 0) place(0, 0.29, z - 0.29, 9.2, 0.045, 0.31, 0xe2b447);
  }
  place(0, 1.22, 11.55, 11.01, 2.45, 0.89, granite);
  for (const h of [2.7, 3.13, 3.55]) place(0, h, 11.55, 10.11, 0.1, 0.18, steel);
  for (const x of [-2.51, 0, 2.51]) place(x, 3, 11.55, 0.11, 1.12, 0.11, dark);
  for (const s of sides) {
    const x = s * 5.04;
    place(x, 1.14, 0, 0.96, 2.32, 23.17, granite);
    place(x, 2.36, 0, 1.01, 0.19, 23.34, light);
    place(x * 0.9, 0.97, 0, 0.15, 1.7, 22.27, 0x982724);
    for (const h of [2.72, 3.12, 3.56]) place(x, h, 0, 0.22, 0.097, 23.28, steel);
    for (let i = 0; i <= 8; i++) place(x, 3, 2.87 * (i - 4), 0.12, 1.12, 0.12, dark);
    place(x, 5.73, -8.94, 0.48, 6.61, 0.52, steel);
    place(0, 8.53, -8.94 + s * 0.73, 9.88, 0.15, 0.22, 0xfff9e7);
    face(0, 7.53, -8.94 + s * 0.34, 9.57, 1.26, "HARVARD|TRAINS/BUSES", s < 0 ? Math.PI : 0);
  }
  place(0, 7.88, -8.94, 10.45, 2.19, 0.62, steel);
  place(0, 9, -8.94, 10.99, 0.21, 2.32, 0x638381);
  for (const x of [-4.18, 0, 4.18]) {
    place(x, 1.53, -11.91, 0.14, 2.96, 0.14, steel);
    beam([x, 3, -11.91], [x, 3, -11.31], 0.15, steel);
    beam([x, 3, -11.31], [x, 0.32, -6.74], 0.15, steel);
    if (!mobile) place(x, 0.89, -8.65, 0.13, 1.48, 0.13, steel);
  }
}

export function plaza(group, x, y, mobile = false) {
  if (Math.hypot(x + 2321.75, y + 1712.05) > 680) return;
  if (typeof document !== "undefined") paving(group);
  const solid = [],
    glass = [],
    faces = [];
  const build = (e, n, yaw) => frame(e, n, yaw + Math.PI / 2, solid, glass, faces);
  elevator(build(-2321.75, -1712.05, 0.23), mobile);
  brattleStair(build(-2294.06, -1704.42, 0.218), mobile);
  mount(group, solid, false, "Brattle Square lift and busway stair");
  mount(group, glass, true, "Brattle Square elevator glazing");
  signs(group, faces, "Brattle Square wayfinding");
}

// Contour simplified from the December snapshot's walks. Leave both planted
// openings intact and stay behind the stone curb on the racing side.
function paving(group) {
  const contour = [
    [-2235, -1698.5],
    [-2244, -1701],
    [-2277, -1708.25],
    [-2332, -1721.1],
    [-2340, -1722],
    [-2347, -1721.9],
    [-2354, -1720.9],
    [-2360, -1719.4],
    [-2366.6, -1716.7],
    [-2372.5, -1713.1],
    [-2385, -1703.2],
    [-2393, -1695],
    [-2400.7, -1684.5],
    [-2419, -1656],
    [-2419, -1634],
    [-2391, -1642],
    [-2329, -1657],
    [-2298, -1662],
    [-2296, -1665],
    [-2275, -1668.3],
    [-2243, -1669.6],
    [-2226, -1687],
  ];
  const path = (points) => points.map(([e, n]) => new T.Vector2(e, n));
  const shape = new T.Shape(path(contour));
  for (const opening of [
    [
      [-2334, -1679.8],
      [-2333.5, -1684.4],
      [-2330.3, -1687.1],
      [-2302, -1690.6],
      [-2298.4, -1688.9],
      [-2297.3, -1684.2],
      [-2318, -1682.5],
    ],
    [
      [-2398.3, -1654],
      [-2399.7, -1657.4],
      [-2398.2, -1661.1],
      [-2370.5, -1674.9],
      [-2366.3, -1674],
      [-2363.9, -1670.6],
    ],
  ])
    shape.holes.push(new T.Path(path(opening)));
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const c = canvas.getContext("2d");
  c.fillStyle = "#92604e";
  c.fillRect(0, 0, 256, 256);
  const clay = ["#ac6652", "#b16d54", "#b77a68", "#b56d56", "#a7624b", "#a96656", "#aa7561"];
  for (let i = 0; i < 16; i++)
    for (let j = -1; j < 8; j++) {
      c.fillStyle = clay[(i * i + 3 * i + j * j + i * j + 34) % clay.length];
      c.fillRect(j * 32 + (i % 2) * 16, 16 * i, 31, 15);
    }
  const map = new T.CanvasTexture(canvas);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.repeat.set(0.1875, 0.1875);
  map.rotation = -0.23;
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const slab = new T.Mesh(new T.ShapeGeometry(shape), new T.MeshLambertMaterial({ map }));
  slab.name = "DeGuglielmo Plaza brick paving";
  slab.position.y = 0.449;
  slab.rotation.x = -Math.PI / 2;
  slab.receiveShadow = true;
  group.add(slab);
}
