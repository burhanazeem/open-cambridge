// A small selection of City Bike Racks survey points on the walks
// outside these buildings. See walk/DISTRICT-SQUARES.md. Orientation,
// hardware, locks and occupancy are illustrations, not a parking service.
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { parkedCycle } from "./streetside-figure.mjs";

// Footprint row, feature in the pinned 2022 layer, east, north,
// clockwise axis and parked side (zero leaves the rack free).
export const racks = [
  [7651, 16, -2686.5, -1309.4, 147, -1],
  [7651, 2407, -2664.4, -1344.3, 147, 1],
  [14503, 82, 5515.2, -4207.7, 22, 1],
  [14503, 83, 5521.6, -4192.5, 23, 0],
  [17920, 1591, 6990.9, -5662.1, 97, 1],
  [17920, 1593, 7047, -5667.7, 8, 1],
  [17920, 1595, 7039.4, -5667.3, 8, -1],
  [17920, 1596, 7041.4, -5667.3, 8, 0],
  [17920, 1597, 7044, -5667.3, 8, 1],
  [14051, 1895, 6811.3, -5583.1, 95, -1],
  [14051, 1896, 6819, -5583.9, 95, 1],
  [16858, 1847, 6529.7, -5555, 111, 0],
  [6012, 1832, 8872.1, -2546.6, 100, 1],
  [7477, 1853, 3132.1, -1505.3, 10, -1],
  [7477, 1854, 3129.9, -1513.1, 10, 1],
  [7796, 1932, -127.5, -1471.8, 118, 1],
  [4853, 1944, 1835.1, -4613.2, 83, -1],
  [4853, 1945, 1823.8, -4615.1, 83, 1],
  [15197, 1988, 9367, -3228.5, 9, 0],
  [5855, 220, 2085.6, -2695, 118, -1],
  [5855, 241, 2075.4, -2689.4, 118, 0],
  [5832, 1908, 2311, -2759.7, 118, -1],
  [5832, 2310, 2275.1, -2745.2, 118, 1],
];

// The school racks are on the two private approaches beside the court.
// They use the same City source as the sidewalk racks above.
export const schoolRacks = [
  [6162, 1714, 2171.3, -2671.5, 118, 0],
  [6162, 1715, 2173.2, -2667.7, 118, 0],
  [6162, 1716, 2174.8, -2664.8, 118, 0],
  [6162, 1717, 2176.4, -2661.7, 118, 0],
  [6162, 1718, 2100.8, -2634.9, 118, -1],
  [6162, 1719, 2102.9, -2631.6, 118, 0],
  [6162, 1720, 2104.2, -2627.8, 118, 1],
  [6162, 1721, 2105.4, -2626.1, 118, 0],
];

// Illustrated merchandise at Broadway Bicycle School. There is no
// surveyed rack or public parking claim at these positions.
export const displayBikes = [
  // Coordinates give the top hook projected to the ground.
  ...[2.41,4.63,6.85,9.07,17.31,19.53,21.75].map((u,i) =>
    [5832,i%6,2280.722+.888*u-.459*1.02,-2733.24-.459*u-.888*1.02,207.34]),
];

const placements = [...racks, ...schoolRacks, ...displayBikes];
const frames = [0x934233, 0x255970, 0x2f4644, 0xa87a2e, 0x476d74, 0x272931];
function rail(parts, shape, tint) {
  shape.deleteAttribute("uv");
  const color = new T.Color(tint);
  const arr = new Float32Array(shape.attributes.position.count * 3);
  for (let i = 0; i < arr.length; i += 3) color.toArray(arr, i);
  shape.setAttribute("color", new T.BufferAttribute(arr, 3));
  parts.push(shape);
}

function rack(parts, id, fine, side) {
  const hitch = id === 2407 || (id >= 1714 && id <= 1721);
  const tint = id % 3 === 0 ? 0x677475 : 0x394846;
  const path = new T.CurvePath();
  const line = (y, z, Y, Z) => path.add(new T.LineCurve3(new T.Vector3(0, y, z), new T.Vector3(0, Y, Z)));
  if (hitch) {
    line(-0.22, 0, 3.09, 0);
    rail(parts, new T.TorusGeometry(0.98, 0.086, 5, 20).rotateY(Math.PI / 2).translate(0, 1.77, 0), tint);
  } else {
    line(-0.22, -1.29, 1.99, -1.29);
    path.add(
      new T.CubicBezierCurve3(
        new T.Vector3(0, 1.99, -1.29),
        new T.Vector3(0, 3.04, -1.29),
        new T.Vector3(0, 3.04, 1.29),
        new T.Vector3(0, 1.99, 1.29),
      ),
    );
    line(1.99, 1.29, -0.22, 1.29);
  }
  rail(parts, new T.TubeGeometry(path, hitch ? 1 : fine ? 24 : 14, 0.095, 6, false), tint);
  if (fine)
    for (const z of hitch ? [0] : [-1.29, 1.29])
      rail(parts, new T.CylinderGeometry(0.201, 0.224, 0.075, 9).translate(0, 0.035, z), tint);
  if (side) {
    const bike = parkedCycle(frames[id % frames.length], fine, id);
    // The same latch meets the rack from either side.
    if (side === 1) bike.rotateY(Math.PI);
    parts.push(bike.translate(0.34 * side, 0, 0));
  }
}

// Sample at both axles and pitch the whole bicycle to that line. Avoid
// draping each vertex, which would warp the frame on a sloped sidewalk.
export function cycleParking(sites, x, y, mobile, terrain) {
  const pieces = [];
  for (const [row, id, east, north, axis, side] of placements) {
    if (!sites.has(row)) continue;
    const d = Math.hypot(x - east, y - north);
    if (d > (mobile ? 146 : 224)) continue;
    const angle = (axis * Math.PI) / 180;
    const u = Math.sin(angle),
      v = Math.cos(angle);
    const grade = (a) => (terrain?.enabled ? terrain.elevationAt(east + a * u, north + a * v) : 0);
    if (side == null) {
      // Turn the shop display upright about the wheels’ common axle
      // direction. Its support is attached to the facade, not the road.
      const bike = parkedCycle(frames[id], !mobile && d<92, id);
      bike.rotateX(-Math.PI/2).rotateY(-angle).translate(east,grade(0)+3.55,-north);
      pieces.push(bike);
      continue;
    }
    const a = grade(-1.8),
      b = grade(1.8);
    const pitch = Math.atan2(b - a, 3.6);
    const parts = [];
    const fine = !mobile && d < 95;
    rack(parts, id, fine, side);
    for (const part of parts) {
      part
        .rotateX(pitch)
        .rotateY(-angle)
        .translate(east, (a + b) / 2 + 0.39, -north);
      pieces.push(part);
    }
  }
  if (!pieces.length) return;
  const mesh = new T.Mesh(
    mergeGeometries(pieces),
    new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }),
  );
  mesh.name = "Illustrated bicycle parking";
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}
