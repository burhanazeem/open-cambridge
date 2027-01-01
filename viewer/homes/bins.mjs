// A few illustrated household carts. These do not describe residents,
// collections or the municipal litter bins recorded as street fixtures.
import * as T from "three";
import { entryClearance } from "../entry.js";
import { insidePolygon, insideRing } from "../footprint.mjs";
import { nearby } from "../ground.js";
import { point } from "./frame.mjs";
import { fenceClearance } from "./streets.mjs";

const trash = 0x42494b, recycling = 0x285d8a;
const radius = 1.72; // includes wheels, handles and a small turn

// Rings are in tenths of a foot. Check complete edges, including holes.
function nearEdge(ring, x, y, feet) {
  for (let j = ring.length - 2, i = 0; i < ring.length; j = i, i += 2) {
    const a = ring[j] - x, b = ring[j + 1] - y, u = ring[i] - ring[j], v = ring[i + 1] - ring[j + 1];
    const t = Math.min(1, Math.max(0, -(a * u + b * v) / (u * u + v * v || 1)));
    if ((a + u * t) ** 2 + (b + v * t) ** 2 <= (10 * feet) ** 2) return true;
  }
  return false;
}

function fits(x, y, house, lot, streets, buildings) {
  const a = x * 10, b = y * 10;
  const inside = poly => insidePolygon(poly, a, b) && !poly.some(r => nearEdge(r, a, b, radius));
  if (!lot[8].some(inside)) return false;
  let lawn = false, paved = false;
  nearby(streets.lawns, "poly", x, y, 0, poly => { if (inside(poly)) lawn = true; });
  if (!lawn) return false;
  for (const layer of [streets.drives, streets.footpaths, streets.parking])
    nearby(layer, "poly", x, y, 2.65, poly => {
      if (insidePolygon(poly, a, b) || poly.some(r => nearEdge(r, a, b, 2.65))) paved = true;
    });
  if (paved) return false;
  // Stay beside the house, clear of other walls and mapped steps.
  if (!house[3].some(poly => nearEdge(poly[0], a, b, 5))) return false;
  for (const other of buildings) {
    const [w, s, e, n] = other.box;
    if (x < w - 14 || x > e + 14 || y < s - 14 || y > n + 14) continue;
    const gap = other === house ? radius : 5;
    if (other[3].some(poly => insidePolygon(poly, a, b) || poly.some(r => nearEdge(r, a, b, gap)))) return false;
    for (const key of ["porches", "decks", "steps"])
      if (other.entryFeatures?.[key]?.some(r => insideRing(r, a, b) || nearEdge(r, a, b, 3))) return false;
  }
  return !streets.trees.some(p => (p[0] - a) ** 2 + (p[1] - b) ** 2 < 46 ** 2);
}

export function binSites(b, faces, site, lot, streets, buildings, fences) {
  const seed = Math.imul(b[4], 0x9e3779b1) >>> 0;
  if (!site || !b.residential || !lot || b[5].length !== 1 || seed % 100 >= 32) return [];
  const clear = fenceClearance(site, entryClearance(site, faces, streets), fences());
  const first = seed & 256 ? 1 : -1;
  for (const sign of [first, -first]) {
    const carts = [];
    // The illustrated path continues along the center of the steps.
    const edge = Math.max(3, sign > 0 ? site.r : -site.l, sign * site.offset + site.half);
    const paired = seed & 512;
    for (const gap of paired ? [4, 6.55] : [4]) {
      const side = sign * (edge + gap), depth = 2.65 + ((seed >>> 10) % 4) * .1;
      if (Math.abs(side) + radius > 13.9 || clear(side - radius, side + radius) < depth + radius + .5) break;
      const [x, y] = point(site, side, depth);
      if (!fits(x, y, b, lot, streets, buildings)) break;
      const blueFirst = !!(seed & 128);
      const color = blueFirst === (carts.length === 0) ? recycling : trash;
      const turn = ((seed >>> (carts.length ? 19 : 14)) % 9 - 4) * .014;
      carts.push({ x, y, yaw: Math.atan2(site.u, -site.v) + turn, color });
    }
    if (carts.length) return carts;
  }
  return [];
}

// Wheels sit at the back. The shell flares out below a broad lid.
function cart() {
  const xyz = [], rgb = [];
  function panel(a, b, c, d, tone) {
    for (const v of d ? [a, b, d, b, c, d] : [a, b, c]) {
      xyz.push(...v);
      rgb.push(tone, tone, tone);
    }
  }
  function box(x, y, z, w, h, d, tone, taper = 0) {
    const ring = (level, inset) => [[-1, 1], [1, 1], [1, -1], [-1, -1]]
      .map(([u, v]) => [x + u * (w / 2 - inset), level, z + v * (d / 2 - inset)]);
    const lo = ring(y, taper), hi = ring(y + h, 0);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      panel(lo[i], lo[j], hi[j], hi[i], tone);
    }
    panel(...hi, tone * 1.12);
    panel(...lo.reverse(), tone * .5);
  }
  box(0, .05, 0, 1.92, 3.05, 2.02, .88, .20);
  box(0, 2.96, 0, 2.00, .17, 2.09, .62);
  box(0, 3.13, .02, 2.08, .14, 2.18, 1.14);
  box(0, 3.27, .02, 1.79, .071, 1.86, .96);
  box(0, 3.02, -1.09, 1.72, .13, .17, .35);
  for (const s of [-1, 1]) {
    box(s * .67, 2.55, -1.04, .13, .59, .16, .68);
    box(s * .74, 2.22, 1, .098, .76, .069, 1.08);
    const tire = (x, i) => [x * s, .34 + .34 * Math.cos(i * Math.PI / 6), -.74 + .34 * Math.sin(i * Math.PI / 6)];
    for (let i = 0; i < 12; i++) {
      const a = tire(1, i), b = tire(1, i + 1);
      panel(a, b, tire(.78, i + 1), tire(.78, i), .095);
      panel([s, .34, -.74], a, b, null, .16);
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
  geometry.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
  geometry.computeVertexNormals();
  return geometry;
}

export function drawBins(ground, sites, terrain) {
  if (!sites.length) return;
  const mat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  const mesh = new T.InstancedMesh(cart(), mat, sites.length), pose = new T.Object3D();
  mesh.name = "Illustrated household bins";
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.raycast = () => {};
  sites.forEach(({ x, y, yaw, color }, i) => {
    const [e, n] = terrain.enabled ? terrain.slopeAt(x, y) : [0, 0], u = Math.sin(yaw), v = -Math.cos(yaw);
    pose.position.set(x, terrain.elevationAt(x, y) + .31, -y);
    pose.rotation.set(-Math.atan(e * u + n * v), yaw, Math.atan(n * u - e * v), "YXZ");
    pose.updateMatrix();
    mesh.setMatrixAt(i, pose.matrix);
    mesh.setColorAt(i, new T.Color(color));
  });
  ground.add(mesh);
  return mesh;
}
