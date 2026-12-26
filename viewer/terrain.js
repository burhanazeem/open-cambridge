// Measured ground elevation for the walk. data/terrain.json holds USGS 3DEP bare earth in tenths
// of a NAVD88 foot (layers/terrain.py). Everything in the walk is first built on a level plane,
// where a height means feet above the local ground. This module then moves it onto the hills:
//
// - Ground, curbs, paint and water are cut along a 25 ft lattice and draped. Every layer bends at
//   the same lines, so paint stays 0.3 inch above asphalt on any slope.
// - A building keeps its floors level. It sits at the elevation of its street front, and its walls
//   and stoop continue down as a foundation past the lowest ground around its footprint.
// - Trees, lamps, signals, fences and benches shift by the ground elevation under each part.
//
// Local feet: x east, y north, height up. The scene stores them as (x, height, -y).
import * as T from "three";
import { finishNow } from "./slices.mjs";
import { streetDirection } from "./entry.js";

const LATTICE = 25;         // ft between draped vertices
const WINDOW = 925;         // ft of ground kept around the viewer, as in ground.js
export const MARGIN = 2;    // ft a foundation continues below the lowest ground beside it
export const BURY = 2;      // ft of wall that rising ground may cover, below any window sill
export const LIFT = 2;      // ft a floor may rise above its street front to keep the rear uncovered
const SILL = 0.2;           // share of a storey below the windows drawn in a facade texture
const STRIP = [0.02, 0.14]; // the windowless part of that storey, used to fill others
const SAMPLE = 8;           // ft between ground samples along a footprint edge

// Bilinear elevation in NAVD88 feet from the data file. Clamped at the edges of the grid.
export function sampleGrid(data, x, y) {
  const g = data.grid, rows = data.values;
  const u = Math.min(Math.max((x - g.west) / g.step, 0), g.cols - 1),
    v = Math.min(Math.max((g.north - y) / g.step, 0), g.rows - 1);
  const i = Math.min(Math.floor(u), g.cols - 2), j = Math.min(Math.floor(v), g.rows - 2),
    s = u - i, t = v - j;
  return ((rows[j][i] * (1 - s) + rows[j][i + 1] * s) * (1 - t) +
    (rows[j + 1][i] * (1 - s) + rows[j + 1][i + 1] * s) * t) / 10;
}

// Every lattice cell that a mapped water polygon touches gets the level of that water. The surface
// stays flat to the bank, and the slope starts on land. Basins that share a cell share one level.
function levelWater(z, cols, rows, west, north, water) {
  const basins = [], owner = new Map();
  for (const polygon of water) {
    const wet = new Set(), inner = [];
    let top = Infinity, bottom = -Infinity;
    for (const ring of polygon)
      for (let k = 0; k < ring.length; k += 2) {
        const e = (k + 2) % ring.length;
        const u = (ring[k] / 10 - west) / LATTICE, v = (north - ring[k + 1] / 10) / LATTICE,
          du = (ring[e] / 10 - west) / LATTICE - u, dv = (north - ring[e + 1] / 10) / LATTICE - v;
        const n = Math.max(1, Math.ceil(Math.hypot(du, dv) * 4));
        for (let s = 0; s < n; s++) {
          // The river runs past the grid, where elevationAt repeats the edge.
          const i = Math.min(Math.max(Math.floor(u + (du * s) / n), 0), cols - 2),
            j = Math.min(Math.max(Math.floor(v + (dv * s) / n), 0), rows - 2), k = j * cols + i;
          wet.add(k).add(k + 1).add(k + cols).add(k + cols + 1);
        }
        top = Math.min(top, v);
        bottom = Math.max(bottom, v);
      }
    for (let j = Math.max(0, Math.ceil(top)); j <= Math.min(rows - 1, bottom); j++) {
      const y = 10 * (north - j * LATTICE), cross = [];
      for (const ring of polygon)
        for (let k = 0, e = ring.length - 2; k < ring.length; e = k, k += 2)
          if (ring[k + 1] > y !== ring[e + 1] > y)
            cross.push(ring[k] + ((ring[e] - ring[k]) * (y - ring[k + 1])) / (ring[e + 1] - ring[k + 1]));
      cross.sort((a, b) => a - b);
      for (let k = 0; k + 1 < cross.length; k += 2) {
        const last = Math.min(cols - 1, Math.floor((cross[k + 1] / 10 - west) / LATTICE));
        for (let i = Math.max(0, Math.ceil((cross[k] / 10 - west) / LATTICE)); i <= last; i++)
          inner.push(j * cols + i);
      }
    }
    if (!wet.size && !inner.length) continue;
    const basin = { inner, wet };
    for (const k of [...wet]) {
      const other = owner.get(k);
      if (other && other !== basin) {
        for (const n of other.inner) basin.inner.push(n);
        for (const n of other.wet) {
          basin.wet.add(n);
          owner.set(n, basin);
        }
        basins.splice(basins.indexOf(other), 1);
      }
      owner.set(k, basin);
    }
    basins.push(basin);
  }
  // Open water gives the median inside it. A stream narrower than the lattice gives its lowest point.
  for (const { inner, wet } of basins) {
    const levels = (inner.length ? inner : [...wet]).map((k) => z[k]).sort((a, b) => a - b);
    const level = inner.length ? levels[levels.length >> 1] : levels[0];
    for (const k of inner) z[k] = level;
    for (const k of wet) z[k] = level;
  }
}

export function createTerrain(data, water = []) {
  const g = data.grid, fine = g.step / LATTICE;
  if (data.schema_version !== 1 || data.layer !== "terrain" || data.crs !== "EPSG:2249" ||
      data.vertical_datum !== "NAVD88" || data.vertical_unit !== "US survey foot" ||
      data.value_unit !== "tenths of a foot" || g.origin_east_north?.[0] !== 761000 || g.origin_east_north[1] !== 2963000)
    throw Error("Unrecognized Walk terrain coordinates or units");
  if (![g.west, g.north, g.step].every(Number.isFinite) || !Number.isInteger(fine) || fine < 1 ||
      !Number.isInteger(g.cols) || !Number.isInteger(g.rows) || Math.min(g.cols, g.rows) < 2 ||
      g.cols * g.rows * fine * fine > 4e6 || !Array.isArray(data.values) || data.values.length !== g.rows ||
      data.values.some(row => !Array.isArray(row) || row.length !== g.cols || !row.every(Number.isFinite)))
    throw Error("Invalid terrain grid");
  const cols = (g.cols - 1) * fine + 1, rows = (g.rows - 1) * fine + 1, { west, north } = g;
  const z = new Float32Array(cols * rows);
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) z[j * cols + i] = sampleGrid(data, west + i * LATTICE, north - j * LATTICE);
  levelWater(z, cols, rows, west, north, water);

  // The drawn surface. It matches the bilinear grid at every lattice point. Inside a cell it follows
  // the two triangles that are drawn, so an object placed with it always touches the ground.
  function surface(x, y) {
    const u = Math.min(Math.max((x - west) / LATTICE, 0), cols - 1),
      v = Math.min(Math.max((north - y) / LATTICE, 0), rows - 1);
    const i = Math.min(Math.floor(u), cols - 2), j = Math.min(Math.floor(v), rows - 2),
      s = u - i, t = v - j, k = j * cols + i;
    const a = z[k], d = z[k + cols + 1];
    return s >= t ? a + s * (z[k + 1] - a) + t * (d - z[k + 1])
      : a + t * (z[k + cols] - a) + s * (d - z[k + cols]);
  }
  // Rise per foot toward the east and north at each lattice point, over a street width so shading
  // has no creases.
  const slope = new Float32Array(2 * cols * rows);
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      const w = Math.max(0, i - 2), e = Math.min(cols - 1, i + 2), n = Math.max(0, j - 2), s = Math.min(rows - 1, j + 2),
        k = j * cols + i;
      slope[2 * k] = (z[j * cols + e] - z[j * cols + w]) / ((e - w) * LATTICE);
      slope[2 * k + 1] = (z[n * cols + i] - z[s * cols + i]) / ((s - n) * LATTICE);
    }
  return {
    data,
    enabled: true,
    // Feet above the NAVD88 datum, or 0 everywhere while the level view is on.
    elevationAt(x, y) {
      return this.enabled ? surface(x, y) : 0;
    },
    slopeAt(x, y, target = [0, 0]) {
      if (!this.enabled) {
        target[0] = target[1] = 0;
        return target;
      }
      const u = Math.min(Math.max((x - west) / LATTICE, 0), cols - 1),
        v = Math.min(Math.max((north - y) / LATTICE, 0), rows - 1);
      const i = Math.min(Math.floor(u), cols - 2), j = Math.min(Math.floor(v), rows - 2),
        a = u - i, b = v - j, k = 2 * (j * cols + i), m = k + 2 * cols;
      for (let c = 0; c < 2; c++)
        target[c] = (slope[k + c] * (1 - a) + slope[k + 2 + c] * a) * (1 - b) +
          (slope[m + c] * (1 - a) + slope[m + 2 + c] * a) * b;
      return target;
    },
    normalAt(x, y, target = new T.Vector3()) {
      const [e, n] = this.slopeAt(x, y);
      return target.set(-e, 1, n).normalize();
    },
  };
}

// ---------------------------------------------------------------- draped surfaces

// Cut every triangle along the lattice and its diagonals, then lift the pieces. All attributes are
// interpolated. With a center, ground outside the window around it is dropped.
export function drapeGeometry(...args) {
  return finishNow(drapeGeometrySteps(...args));
}

export function* drapeGeometrySteps(geometry, terrain, center) {
  if (!terrain.enabled) return geometry;
  if (!geometry.attributes.normal) geometry.computeVertexNormals();
  const names = Object.keys(geometry.attributes), { west, north } = terrain.data.grid;
  names.sort((a, b) => (b === "position") - (a === "position") || (b === "normal") - (a === "normal"));
  const sizes = names.map((n) => geometry.attributes[n].itemSize),
    arrays = names.map((n) => {
      // A normalized byte color becomes a float after clipping. Interpolate
      // its linear channel value, or all nonzero colors will saturate.
      const a = geometry.attributes[n];
      if (!a.normalized) return a.array;
      return Float32Array.from(a.array, (_, i) => a.getComponent(Math.floor(i/a.itemSize), i%a.itemSize));
    });
  // One vertex: lattice u and v, then position, normal and the other attributes.
  const S = 2 + sizes.reduce((a, b) => a + b, 0);
  const index = geometry.index?.array, count = index ? index.length : geometry.attributes.position.count;
  // Keep indices outside the interpolated attributes. Share a vertex only
  // by its input index or when a cut point belongs to both clipped halves.
  // Coincident points with different normals, paint or UVs stay distinct.
  const source = S, output = S + 1;
  const emitted = index ? new Int32Array(geometry.attributes.position.count).fill(-1) : null;
  const slope = [0, 0];
  let room = Math.max(1024, 2 * count), made = 0, ix = new Uint32Array(3 * room), corners = 0;
  const out = sizes.map((n) => new Float32Array(n * room));
  const grow = (a) => {
    const b = new a.constructor(2 * a.length);
    b.set(a);
    return b;
  };
  const lo = [-Infinity, -Infinity], hi = [Infinity, Infinity];
  if (center) {
    const u = (center[0] - west) / LATTICE, v = (north - center[1]) / LATTICE, r = WINDOW / LATTICE;
    lo[0] = Math.floor(u - r); hi[0] = Math.ceil(u + r);
    lo[1] = Math.floor(v - r); hi[1] = Math.ceil(v + r);
  }
  // Each intersection is shared by both halves. Reuse its storage only
  // after the parts that reference it have been emitted into the output.
  const cuts = [];
  let used = 0;
  // Split a polygon by a*u + b*v = c into the part below and the part above.
  function split(poly, a, b, c) {
    const below = [], above = [], n = poly.length;
    for (let k = 0; k < n; k++) {
      const p = poly[k], q = poly[(k + 1) % n];
      let d = a * p[0] + b * p[1] - c, e = a * q[0] + b * q[1] - c;
      if (Math.abs(d) < 1e-7) d = 0;
      if (Math.abs(e) < 1e-7) e = 0;
      if (d <= 0) below.push(p);
      if (d >= 0) above.push(p);
      if (d * e < 0) {
        const t = d / (d - e), m = cuts[used++] ??= new Float64Array(S + 2);
        for (let h = 0; h < S; h++) m[h] = p[h] + (q[h] - p[h]) * t;
        m[source] = m[output] = -1;
        below.push(m);
        above.push(m);
      }
    }
    return [below, above];
  }
  function emit(poly) {
    const n = poly.length;
    if (n < 3) return;
    if (made + n > room) {
      room *= 2;
      for (let k = 0; k < out.length; k++) out[k] = grow(out[k]);
    }
    if (corners + 3 * n > ix.length) ix = grow(ix);
    for (let i = 0; i < n; i++) {
      const p = poly[i];
      if (p[output] >= 0) continue;
      p[output] = made;
      if (p[source] >= 0) emitted[p[source]] = made;
      const x = p[2], y = -p[4], at = 3 * made;
      terrain.slopeAt(x, y, slope);
      out[0][at] = x;
      out[0][at + 1] = p[3] + terrain.elevationAt(x, y);
      out[0][at + 2] = p[4];
      // Shear the normal with the surface: vertical curb faces stay vertical.
      const a = p[5] - slope[0] * p[6], b = p[6], c = p[7] + slope[1] * p[6], len = Math.sqrt(a * a + b * b + c * c) || 1;
      out[1][at] = a / len;
      out[1][at + 1] = b / len;
      out[1][at + 2] = c / len;
      for (let k = 2, h = 8; k < sizes.length; h += sizes[k++])
        for (let m = 0; m < sizes[k]; m++) out[k][sizes[k] * made + m] = p[h + m];
      made++;
    }
    for (let k = 2; k < n; k++) {
      ix[corners++] = poly[0][output];
      ix[corners++] = poly[k - 1][output];
      ix[corners++] = poly[k][output];
    }
  }
  // Walk the lattice bands that a polygon covers along one axis.
  function bands(poly, axis, visit) {
    let min = Infinity, max = -Infinity;
    for (const p of poly) {
      min = Math.min(min, p[axis]);
      max = Math.max(max, p[axis]);
    }
    if (max <= lo[axis] || min >= hi[axis]) return;
    const a = 1 - axis, b = axis;
    let rest = poly, k = Math.floor(min + 1e-7);
    if (k < lo[axis]) rest = split(rest, a, b, (k = lo[axis]))[1];
    const end = Math.min(hi[axis], Math.max(k + 1, Math.ceil(max - 1e-7)));
    for (; k < end && rest.length > 2; k++) {
      if (max <= k + 1 + 1e-7) return visit(rest, k);
      const [part, more] = split(rest, a, b, k + 1);
      // Keep the edge shared with 'more', release cuts made inside this band.
      const mark = used;
      visit(part, k);
      used = mark;
      rest = more;
    }
  }
  const corner = [0, 1, 2].map(() => new Float64Array(S + 2));
  for (let f = 0; f < count; f += 3) {
    if (f && !(f % 384)) yield;
    used = 0;
    const tri = corner;
    for (let c = 0; c < 3; c++) {
      const i = index ? index[f + c] : f + c, p = tri[c];
      p[source] = index ? i : -1;
      p[output] = emitted ? emitted[i] : -1;
      for (let k = 0, h = 2; k < sizes.length; h += sizes[k++])
        for (let m = 0; m < sizes[k]; m++) p[h + m] = arrays[k][i * sizes[k] + m];
      p[0] = (p[2] - west) / LATTICE;
      p[1] = (north + p[4]) / LATTICE;
    }
    // Most curb and paint triangles already lie inside one lattice triangle.
    const i = Math.floor(tri[0][0]), j = Math.floor(tri[0][1]);
    if (Math.floor(tri[1][0]) === i && Math.floor(tri[2][0]) === i &&
      Math.floor(tri[1][1]) === j && Math.floor(tri[2][1]) === j) {
      if (i < lo[0] || i >= hi[0] || j < lo[1] || j >= hi[1]) continue;
      const side = (p) => p[0] - p[1] >= i - j;
      if (side(tri[0]) === side(tri[1]) && side(tri[1]) === side(tri[2])) {
        emit(tri);
        continue;
      }
    }
    bands(tri, 0, (strip, i) =>
      bands(strip, 1, (cell, j) => {
        const [low, high] = split(cell, 1, -1, i - j);
        emit(low);
        emit(high);
      }));
  }
  const g = new T.BufferGeometry();
  names.forEach((name, k) => g.setAttribute(name, new T.BufferAttribute(out[k].slice(0, made * sizes[k]), sizes[k])));
  // 65535 is reserved for primitive restart. All output vertices are indexed.
  const indices = made <= 65535 ? new Uint16Array(ix.subarray(0, corners)) : ix.slice(0, corners);
  g.setIndex(new T.BufferAttribute(indices, 1));
  geometry.dispose();
  return g;
}

// Lift vertices without cutting. Trunks, poles and lamp arms are narrow, so each base meets the ground.
function* liftVertices(mesh, terrain) {
  const p = mesh.geometry.attributes.position;
  for (let i = 0; i < p.count; i++) {
    if (i && i % 8192 === 0) yield;
    p.setY(i, p.getY(i) + terrain.elevationAt(p.getX(i), -p.getZ(i)));
  }
  p.needsUpdate = true;
  mesh.geometry.computeBoundingSphere();
}

// The meshes of ground.js.
export function drapeGround(...args) {
  return finishNow(drapeGroundSteps(...args));
}

export function* drapeGroundSteps(group, terrain, x, y) {
  if (!terrain.enabled) return;
  for (const mesh of group.children) {
    yield;
    if (mesh.isInstancedMesh) drapeDetails(mesh, terrain);
    else if (mesh.name === "Street lights") yield* liftVertices(mesh, terrain);
    else mesh.geometry = yield* drapeGeometrySteps(mesh.geometry, terrain, [x, y]);
  }
  for (const head of group.userData.lampHeads || []) head.y += terrain.elevationAt(head.x, -head.z);
}

export function drapeTrees(group, terrain) {
  return finishNow(drapeTreeSteps(group, terrain));
}

export function* drapeTreeSteps(group, terrain) {
  if (terrain.enabled) for (const mesh of group.children) yield* liftVertices(mesh, terrain);
}

// Harvard Square mixes building batches with paving, traffic and café furniture.
// Keep actors rigid and leave every owned face and instance for seatBuildings.
export function drapeSquareDetails(group, start, terrain) {
  if (!terrain.enabled) return;
  for (const root of group.children.slice(start)) {
    const first = root.isMesh ? root : root.getObjectByProperty("isMesh", true);
    const data = first?.userData;
    if (!data || data.rows || data.instances || data.landmarkRow !== undefined || data.bldgID) continue;
    const { x, z } = root.position;
    if (x || z) root.position.y += terrain.elevationAt(x, -z);
    else if (root.name === "Harvard Square ground") root.geometry = drapeGeometry(root.geometry, terrain);
    else drapeDetails(root, terrain);
  }
}

// Static street studies and waterfront scenery contain nested batches,
// including LOD groups whose local origins differ from the city origin.
// World coordinates locate the ground. Keep shared instanced models intact.
export function drapeDetails(group, terrain) {
  if (!terrain.enabled) return;
  group.updateWorldMatrix(true, true);
  const pt = new T.Vector3(), up = new T.Vector3(), inverse = new T.Matrix4();
  group.traverse(mesh => {
    if (!mesh.geometry) return;
    const matrix = mesh.matrixWorld;
    inverse.copy(matrix).invert();
    up.set(0, 1, 0).applyMatrix3(new T.Matrix3().setFromMatrix4(inverse));
    if (mesh.isInstancedMesh) {
      const m = mesh.instanceMatrix.array;
      for (let i = 0; i < mesh.count; i++) {
        const k = 16 * i + 12;
        pt.fromArray(m, k).applyMatrix4(matrix);
        const height = terrain.elevationAt(pt.x, -pt.z);
        m[k] += up.x * height;
        m[k + 1] += up.y * height;
        m[k + 2] += up.z * height;
      }
      mesh.instanceMatrix.needsUpdate = true;
      mesh.boundingBox = mesh.boundingSphere = null;
      return;
    }
    // The waterfront overlays have long triangles across curves. Without
    // the same lattice cuts as the adjacent sidewalk, they dip under it
    // between samples and expose alternating wedges of gravel and asphalt.
    if (mesh.isMesh && (mesh.name === "Charles River paths" || /paint|symbols/i.test(mesh.name)) &&
        matrix.equals(new T.Matrix4())) {
      mesh.geometry = drapeGeometry(mesh.geometry, terrain);
      return;
    }
    const p = mesh.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      pt.fromBufferAttribute(p, i).applyMatrix4(matrix);
      const h = terrain.elevationAt(pt.x, -pt.z);
      p.setXYZ(i, p.getX(i) + h * up.x, p.getY(i) + h * up.y, p.getZ(i) + h * up.z);
    }
    p.needsUpdate = true;
    mesh.geometry.boundingBox = mesh.geometry.boundingSphere = null;
  });
}

// Shift one instance by the ground under its center, and lean each of its axes with the slope.
// Uprights have no run, so they stay plumb.
export function leanMatrix(m, terrain, at = 0) {
  const x = m[at + 12], z = m[at + 14], ground = (a, b) => terrain.elevationAt(a, -b);
  let y = ground(x, z), longest = 0;
  for (const c of [0, 4, 8]) {
    const dx = m[at + c] / 2, dz = m[at + c + 2] / 2, run = Math.hypot(dx, dz);
    if (run < 0.02) continue;
    const a = ground(x - dx, z - dz), b = ground(x + dx, z + dz);
    m[at + c + 1] += b - a;
    if (run > longest) {
      longest = run;
      y = (a + b) / 2;
    }
  }
  m[at + 13] += y;
}

// Fences, walls, signals, benches and painted lanes from intersection.js.
export function drapeProps(group, terrain, from = 0) {
  if (!terrain.enabled) return;
  for (const mesh of group.children.slice(from)) {
    if (!mesh.isInstancedMesh) {
      mesh.position.y += terrain.elevationAt(mesh.position.x, -mesh.position.z);
      continue;
    }
    const old = mesh.instanceMatrix.array, tint = mesh.instanceColor?.array;
    const box = mesh.geometry.type === "BoxGeometry";
    let paint = box;
    for (let i = 0; i < mesh.count && paint; i++) paint = old[16 * i + 5] < 0.02;
    if (paint) {
      group.remove(mesh);
      group.add(drapePaint(mesh, terrain));
      continue;
    }
    // Long rails bend with the ground. Cut them into short lengths first.
    const matrices = [], colors = [];
    for (let i = 0; i < mesh.count; i++) {
      const m = old.slice(16 * i, 16 * i + 16), runs = [0, 8].map((c) => Math.hypot(m[c], m[c + 1], m[c + 2]));
      const c = runs[0] >= runs[1] ? 0 : 8, n = box ? Math.max(1, Math.ceil(Math.max(...runs) / 12)) : 1;
      const axis = [m[c], m[c + 1], m[c + 2]], center = [m[12], m[13], m[14]];
      for (let k = 0; k < 3; k++) m[c + k] /= n;
      for (let k = 0; k < n; k++) {
        const piece = m.slice(), s = (k + 0.5) / n - 0.5;
        for (let h = 0; h < 3; h++) piece[12 + h] = center[h] + axis[h] * s;
        leanMatrix(piece, terrain);
        matrices.push(...piece);
        if (tint) colors.push(tint[3 * i], tint[3 * i + 1], tint[3 * i + 2]);
      }
    }
    mesh.instanceMatrix = new T.InstancedBufferAttribute(new Float32Array(matrices), 16);
    if (tint) mesh.instanceColor = new T.InstancedBufferAttribute(new Float32Array(colors), 3);
    mesh.count = matrices.length / 16;
    mesh.boundingSphere = mesh.boundingBox = null;
  }
}

// Painted lanes are thin boxes a fraction of an inch above the road. Keep their tops as one surface.
function drapePaint(mesh, terrain) {
  const pos = [], color = [], uv = [], ix = [], v = new T.Vector3(), m = new T.Matrix4(), c = new T.Color();
  for (let i = 0; i < mesh.count; i++) {
    mesh.getMatrixAt(i, m);
    mesh.getColorAt(i, c);
    const n = pos.length / 3;
    for (const [a, b] of [[-0.5, 0.5], [0.5, 0.5], [0.5, -0.5], [-0.5, -0.5]]) {
      v.set(a, 0.5, b).applyMatrix4(m);
      pos.push(v.x, v.y, v.z);
      color.push(c.r, c.g, c.b);
      uv.push(0, 0);
    }
    ix.push(n, n + 1, n + 2, n, n + 2, n + 3);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setAttribute("color", new T.Float32BufferAttribute(color, 3));
  g.setIndex(ix);
  const draped = new T.Mesh(drapeGeometry(g, terrain), mesh.material);
  draped.name = "Painted lanes";
  draped.receiveShadow = true;
  mesh.dispose();
  mesh.geometry.dispose();
  return draped;
}

// ---------------------------------------------------------------- buildings

// Where a building stands. The floor follows the ground at the street front. Where ground rises
// behind it by more than BURY feet, the floor comes up by at most LIFT feet and the rest of the rear
// wall is cut into the hill, as on Massachusetts Avenue. The foundation bottom lies MARGIN feet below
// the lowest ground along the footprint.
export function buildingSite(b, terrain, streets) {
  if (!terrain.enabled) return { base: 0, bottom: 0, low: 0, high: 0, street: 0 };
  const road = streets?.paths && streetDirection(streets, (b.box[0] + b.box[2]) / 2, (b.box[1] + b.box[3]) / 2, b.address);
  // Keep just the distance along the street direction and the corresponding
  // height. Accumulate the street average in the original sampling order.
  const samples = [];
  let low = Infinity, high = -Infinity, edge = -Infinity;
  for (const [ring] of b[3])
    for (let i = 0; i < ring.length; i += 2) {
      const j = (i + 2) % ring.length, x = ring[i] / 10, y = ring[i + 1] / 10,
        dx = ring[j] / 10 - x, dy = ring[j + 1] / 10 - y, n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / SAMPLE));
      for (let k = 0; k < n; k++) {
        const u = x + (dx * k) / n, v = y + (dy * k) / n, h = terrain.elevationAt(u, v);
        const reach = road ? u * road.dx + v * road.dy : 0;
        low = Math.min(low, h);
        high = Math.max(high, h);
        edge = Math.max(edge, reach);
        samples.push(reach, h);
      }
    }
  let sum = 0, count = 0;
  for (let i = 0; i < samples.length; i += 2) {
    if (samples[i] <= edge - 6) continue;
    sum += samples[i + 1];
    count++;
  }
  const street = sum / count;
  return { base: Math.max(street, Math.min(high - BURY, street + LIFT)), bottom: low - MARGIN, low, high, street };
}

const tint = (hex) => new T.Color(hex);
const footingBrick = tint(0xb9a298), footingStone = tint(0xa7a197), footingPlain = tint(0x6f7f84);

// Move everything that houses.js, pilot.js and the landmark models built onto its site, then
// extend each wall and stoop down to the foundation bottom. find(row) and byId(id) return buildings.
export function seatBuildings(...args) {
  return finishNow(seatBuildingsSteps(...args));
}

export function* seatBuildingsSteps(group, terrain, { find, byId, streets, mats, plain, appearances, sites = new Map() }) {
  if (!terrain.enabled) return sites;
  function site(b) {
    const cached = sites.get(b);
    if (cached) return cached;
    const result = buildingSite(b, terrain, streets);
    sites.set(b, result);
    return result;
  }
  const brick = foundation(plain ? mats.solid : mats.brick), stone = foundation(mats.solid);
  // The finish of a building's own footing course wins, so corners show one material.
  const course = new Map();
  const footing = (b) => course.get(b[4]) || (plain ? [stone, footingPlain]
    : ["stone", "concrete", "stucco", "glass", "metal", "drum"].includes(
        group.userData.districtWalls?.get(b[4])?.kind ?? b[7]?.[0],
      ) ? [stone, footingStone] : [brick, footingBrick]);
  // Index edges by the lesser endpoint's x coordinate. Check all remaining
  // coordinates and the owner exactly, without serializing floats per edge.
  const seen = new Map();
  function duplicate(row, x, z, X, Z) {
    if (x > X || (x === X && z > Z)) return duplicate(row, X, Z, x, z);
    let edges = seen.get(x);
    if (!edges) seen.set(x, edges = []);
    for (let i = 0; i < edges.length; i += 4)
      if (edges[i] === z && edges[i + 1] === X && edges[i + 2] === Z && edges[i + 3] === row) return true;
    edges.push(z, X, Z, row);
    return false;
  }
  function skirt(b, x, z, X, Z, top) {
    if (Math.hypot(X - x, Z - z) < 0.05) return;
    if (duplicate(b[4], x, z, X, Z)) return;
    const { base, bottom } = site(b);
    const [batch, color] = footing(b);
    batch.quad(b[4], x, z, X, Z, bottom, base + top, color, base);
  }
  // Instanced trim comes first, because it names the footing finish that the walls reuse.
  const sunk = plain ? new Map() : sunkenPanes();
  const roots = [...group.children].sort((a, b) => !!b.userData.instances - !!a.userData.instances);
  for (const root of roots) {
    yield;
    const first = root.isMesh || root.userData.landmarkRow != null ? root : root.getObjectByProperty("isMesh", true);
    const d = first?.userData || {};
    if (d.landmarkRow !== undefined) {
      const b = find(d.landmarkRow);
      if (!b) continue;
      root.position.y += site(b).base;
      for (const polygon of b[3])
        for (const ring of polygon)
          for (let i = 0; i < ring.length; i += 2) {
            const j = (i + 2) % ring.length;
            skirt(b, ring[i] / 10, -ring[i + 1] / 10, ring[j] / 10, -ring[j + 1] / 10, 0.3);
          }
    } else if (!root.isMesh) continue; // Street detail has its own ground pass.
    else if (d.instances) yield* seatInstances(root, d.instances);
    else if (d.bldgID) {
      const b = byId(d.bldgID);
      if (b) yield* seatShell(root, b);
    } else if (d.rows) yield* seatShell(root);
  }
  for (const batch of new Set([brick, stone])) {
    yield;
    yield* batch.mount(group);
  }
  return sites;

  // Where a hill crosses a wall, windows of the storey it cuts would stand half in the ground. The
  // panes that do, by building. Buildings that stay clear of the hill are not looked at.
  function sunkenPanes() {
    const found = new Map();
    for (const mesh of group.children) {
      if (mesh.name !== "Glazing" || !mesh.userData.instances) continue;
      const m = mesh.instanceMatrix.array, rows = mesh.userData.instances;
      let placement;
      for (let i = 0; i < rows.length; i++) {
        const row = rows[i];
        if (!i || row !== rows[i - 1]) {
          const b = find(row);
          placement = b && site(b);
        }
        if (!placement || placement.high - placement.base < BURY + 0.2) continue;
        const k = 16 * i, half = m[k + 5] / 2, y = m[k + 13];
        if (terrain.elevationAt(m[k + 12], -m[k + 14]) < placement.base + y - half + 0.5) continue;
        if (!found.has(row)) found.set(row, []);
        found.get(row).push([m[k + 12], m[k + 14], y, half + 2]);
      }
    }
    return found;
  }
  // The pane itself, or the sill, head, bars and shutters around it.
  function besideSunk(panes, x, y, z) {
    return panes.some((p) => Math.abs(y - p[2]) < p[3] && Math.hypot(x - p[0], z - p[1]) < 3.2);
  }

  // Farther walls carry their windows in the texture, one column to each unit of u and one storey to
  // each unit of v. Cover the storeys that the hill cuts with the plain strip under the same windows.
  function blankWall(b, blank, p, uv, color, a, e, o) {
    const { base, high } = site(b);
    if (high - base < BURY + 0.2) return;
    const at = (i) => [p.getX(i), p.getY(i), p.getZ(i), uv.getX(i), uv.getY(i)], A = at(a), E = at(e), O = at(o);
    const storey = (O[1] - A[1]) / (O[4] - A[4]), wide = E[3] - A[3];
    if (!(storey > 4) || Math.abs(wide) < 0.01) return;
    const point = (u) => [0, 2].map((c) => A[c] + ((E[c] - A[c]) * (u - A[3])) / wide);
    const run = Math.hypot(E[0] - A[0], E[2] - A[2]), nx = (0.1 * (E[2] - A[2])) / run, nz = (-0.1 * (E[0] - A[0])) / run;
    const from = Math.min(A[3], E[3]), to = Math.max(A[3], E[3]), first = A[1] - A[4] * storey;
    for (let col = Math.floor(from + 1e-6); col < to - 1e-6; col++) {
      const ground = Math.max(...[0, 0.5, 1].map((t) => {
        const [x, z] = point(col + t);
        return terrain.elevationAt(x, -z);
      })) - base;
      const cut = Math.floor((ground - first) / storey - SILL) + 1;
      if (cut < 1) continue;
      const l = Math.max(from, col), h = Math.min(to, col + 1), [x, z] = point(l), [X, Z] = point(h);
      const top = Math.min(first + cut * storey, O[1]), rise = storey * (STRIP[1] - STRIP[0]);
      for (let y = Math.max(0, first); y < top - 0.01; y += rise) {
        const Y = Math.min(y + rise, top), v = STRIP[0], V = v + (Y - y) / storey;
        for (const d of [-1, 1])
          for (const [cx, cy, cz, cu, cv] of [[x, y, z, l, v], [X, y, Z, h, v], [X, Y, Z, h, V],
            [x, y, z, l, v], [X, Y, Z, h, V], [x, Y, z, l, V]]) {
            blank.pos.push(cx + d * nx, base + cy, cz + d * nz);
            blank.uv.push(cu, cv);
            blank.bases?.push(base);
            // houses.js darkens a wall toward its foot over 15 ft.
            const shade = (0.78 + 0.22 * Math.min(1, cy / 15)) / 0.78;
            blank.color.push(color.getX(a) * shade, color.getY(a) * shade, color.getZ(a) * shade);
          }
        blank.rows.push(b[4], b[4], b[4], b[4]);
      }
    }
  }

  // Trim, glass and footing courses. A course that rests on the ground becomes the face of the
  // foundation, so its bricks keep their size however deep it goes.
  function* seatInstances(mesh, rows) {
    const m = mesh.instanceMatrix.array, color = new T.Color();
    const bases = mesh.material.userData.architecture && new Float32Array(mesh.count);
    if (bases) mesh.geometry.setAttribute("wallBase", new T.InstancedBufferAttribute(bases, 1));
    const trim = mesh.name === "Architectural trim", glazing = mesh.name === "Glazing";
    // Windows, bars and trim arrive in long runs owned by the same building.
    let placement, panes;
    for (let i = 0; i < mesh.count; i++) {
      if (i && !(i % 512)) yield;
      if (!i || rows[i] !== rows[i - 1]) {
        const b = find(rows[i]);
        placement = b && site(b);
        panes = sunk.get(rows[i]);
      }
      const k = 16 * i, half = m[k + 5] / 2, y = m[k + 13];
      // Street furniture can share a batch with a building, without a source row.
      if (!placement) {
        const h = terrain.elevationAt(m[k + 12], -m[k + 14]);
        if (bases) bases[i] = h;
        m[k + 13] += h;
        continue;
      }
      const { base, bottom } = placement;
      if (bases) bases[i] = base;
      m[k + 13] += base;
      if (mesh.userData.seatTrim) {
        // A level doorway or pier may overhang the downhill side of its
        // lot. Extend only upright pieces that meet grade. Upper trim,
        // glazing and the tops of supports stay on their original lines.
        const grade = mesh.userData.trimGrades?.[i] ?? 0;
        if (y - half <= grade + .21 && half > .09 && Math.abs(m[k + 1]) < 1e-5 && Math.abs(m[k + 9]) < 1e-5) {
          const x = m[k + 12], z = m[k + 14];
          let foot = base + y - half;
          for (const a of [-.5,.5]) for (const c of [-.5,.5])
            foot = Math.min(foot, terrain.elevationAt(x + a*m[k] + c*m[k+8], -z - a*m[k+2] - c*m[k+10]) - .15);
          const extra = base + y - half - foot;
          m[k + 5] += extra;
          m[k + 13] -= extra / 2;
        }
        continue;
      }
      // Mass Ave columns, doorways and display panels keep their full dimensions.
      if (!trim && !glazing) continue;
      if (y - half > 0.03) {
        if (panes && besideSunk(panes, m[k + 12], y, m[k + 14])) m.fill(0, k, k + 12);
        continue;
      }
      if (!mesh.instanceColor || glazing) continue;
      mesh.getColorAt(i, color);
      const batch = mesh.material.map && !plain ? brick : stone;
      if (!course.has(rows[i])) course.set(rows[i], [batch, color.clone()]);
      const [ax, az, nx, nz] = [m[k], m[k + 2], m[k + 8], m[k + 10]].map((n) => n / 2), x = m[k + 12], z = m[k + 14];
      const corners = [[x - ax - nx, z - az - nz], [x - ax + nx, z - az + nz], [x + ax + nx, z + az + nz], [x + ax - nx, z + az - nz]];
      for (let c = 0; c < 3; c++)
        batch.quad(rows[i], ...corners[c], ...corners[c + 1], bottom, base + y + half, color, base);
      m[k + 5] = 0.01;
      m[k + 13] = base + y + half - 0.005;
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }

  // A mesh in which each face belongs to one building.
  function* seatShell(mesh, owner) {
    const p = mesh.geometry.attributes.position, index = mesh.geometry.index?.array;
    const faces = (index ? index.length : p.count) / 3, moved = index && new Uint8Array(p.count);
    // A stoop's own boxes start just below ground. Deepen those instead of adding a wall.
    const solid = mesh.name === "Illustrated entry";
    const bases = mesh.material.userData.architecture && new Float32Array(p.count);
    if (bases) mesh.geometry.setAttribute("wallBase", new T.BufferAttribute(bases, 1));
    // Killian Court is a single rotated assembly. Its wings share a base,
    // but its courtyard surfaces have no building row and follow the ground.
    const court = mesh.name === "MIT · Killian Court";
    const world = new T.Vector3();
    if (court) mesh.updateWorldMatrix(true, false);
    const level = (i) => {
      world.fromBufferAttribute(p, i);
      if (court) world.applyMatrix4(mesh.matrixWorld);
      return terrain.elevationAt(world.x, -world.z);
    };
    const { uv, color } = mesh.geometry.attributes, blank = { pos: [], uv: [], color: [], rows: [], bases: bases ? [] : null };
    const windows = !plain && !index && !solid && uv && color && mesh.material.map;
    // Never pull the bottom vertices of a doorway or shop pane down
    // through its plinth when the sidewalk falls away.
    const extend = index && !mesh.name.startsWith("Avenue ") && !mesh.name.startsWith("District ");
    const rows = mesh.userData.rows;
    let b, siteAt;
    for (let f = 0; f < faces; f++) {
      if (f && !(f % 512)) yield;
      if (!f || (!owner && rows[f] !== rows[f - 1])) {
        b = owner || find(rows[f]);
        siteAt = b && site(court ? find(17173) : b);
      }
      const first = 3 * f;
      // Inspect the unseated triangle in place. A skirt needs two low corners.
      if (b && !solid && !index) {
        for (let c = 0; c < 3; c++) {
          const a = first + c, e = first + (c + 1) % 3, o = first + (c + 2) % 3;
          if (p.getY(a) >= 0.6 || p.getY(e) >= 0.6 || !upright(p, a, e, o)) continue;
          skirt(b, p.getX(a), p.getZ(a), p.getX(e), p.getZ(e), Math.min(p.getY(a), p.getY(e)));
          if (windows && !(appearances?.get(b) ?? b).detailed) blankWall(b, blank, p, uv, color, a, e, o);
        }
      }
      for (let c = 0; c < 3; c++) {
        const i = index ? index[first + c] : first + c;
        if (moved?.[i]) continue;
        if (moved) moved[i] = 1;
        const base = b ? siteAt.base : level(i), h = p.getY(i);
        if (bases) bases[i] = base;
        const y = !b ? base + h : solid && h < -0.2 ? siteAt.bottom
          : extend && h < 0.06 ? Math.min(base + h, level(i) - MARGIN) : base + h;
        p.setY(i, y);
      }
    }
    p.needsUpdate = true;
    mesh.geometry.computeBoundingSphere();
    if (blank.rows.length) group.add(wallMesh(blank, mesh.material, "Walls cut into a hill"));
  }
}

function wallMesh({ pos, uv, color, rows, bases }, material, name) {
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setAttribute("color", new T.Float32BufferAttribute(color, 3));
  if (bases) g.setAttribute("wallBase", new T.Float32BufferAttribute(bases, 1));
  g.computeVertexNormals();
  const mesh = new T.Mesh(g, material);
  mesh.name = name;
  mesh.userData.rows = new Uint32Array(rows);
  mesh.receiveShadow = mesh.castShadow = true;
  return mesh;
}

function upright(p, a, b, c) {
  const x = p.getX(a), y = p.getY(a), z = p.getZ(a);
  const ux = p.getX(b) - x, uy = p.getY(b) - y, uz = p.getZ(b) - z;
  const vx = p.getX(c) - x, vy = p.getY(c) - y, vz = p.getZ(c) - z;
  const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
  return Math.abs(ny) <= 0.3 * Math.hypot(nx, ny, nz);
}

// Record each side once. Write straight into the final typed buffers in
// bounded batches, preserving the original triangle order for picking.
function foundation(finish) {
  const sides = [];
  return {
    quad(row, x, z, X, Z, low, top, c, base) {
      sides.push(row, x, z, X, Z, low, top, c.r, c.g, c.b, base);
    },
    *mount(group) {
      const count = sides.length / 11;
      if (!count) return;
      const vertices = count * 4;
      const pos = new Float32Array(vertices * 3), normals = new Float32Array(vertices * 3);
      const uv = new Float32Array(vertices * 2), color = new Float32Array(vertices * 3);
      const bases = finish.mat.userData.architecture ? new Float32Array(vertices) : null;
      const rows = new Uint32Array(count * 2);
      // WebGL reserves 65535 for primitive restart.
      const Index = vertices <= 65535 ? Uint16Array : Uint32Array;
      const index = new Index(6 * count), normal = new T.Vector3();
      for (let i = 0; i < count; i++) {
        if (i && i % 512 === 0) yield;
        const a = i * 11, v = i * 4, j = i * 6;
        const x = sides[a + 1], z = sides[a + 2], X = sides[a + 3], Z = sides[a + 4];
        const low = sides[a + 5], top = sides[a + 6];
        const w = Math.hypot(X - x, Z - z) / finish.w;
        const l = low / finish.h, t = top / finish.h;
        // Only the diagonal is shared. Adjoining sides have their own UVs and normals.
        pos.set([x, low, z, X, low, Z, X, top, Z, x, top, z], 3 * v);
        uv.set([0, l, w, l, w, t, 0, t], 2 * v);
        rows[i * 2] = rows[i * 2 + 1] = sides[a];
        index[j] = index[j + 3] = v;
        index[j + 1] = v + 1;
        index[j + 2] = index[j + 4] = v + 2;
        index[j + 5] = v + 3;
        // Match computeVertexNormals on the float32 positions. Both triangles
        // lie in the same vertical plane, so normalize just once per side.
        const at = 3 * v, h = pos[at + 7] - pos[at + 1];
        normal.set(Math.fround(h * (pos[at + 2] - pos[at + 5])), 0,
          Math.fround(h * (pos[at + 3] - pos[at]))).normalize();
        for (let k = v; k < v + 4; k++) {
          normal.toArray(normals, 3 * k);
          color[3 * k] = sides[a + 7];
          color[3 * k + 1] = sides[a + 8];
          color[3 * k + 2] = sides[a + 9];
          if (bases) bases[k] = sides[a + 10];
        }
      }
      const g = new T.BufferGeometry();
      g.setIndex(new T.BufferAttribute(index, 1));
      g.setAttribute("position", new T.BufferAttribute(pos, 3));
      g.setAttribute("normal", new T.BufferAttribute(normals, 3));
      g.setAttribute("uv", new T.BufferAttribute(uv, 2));
      g.setAttribute("color", new T.BufferAttribute(color, 3));
      if (bases) g.setAttribute("wallBase", new T.BufferAttribute(bases, 1));
      const mesh = new T.Mesh(g, finish.mat);
      mesh.name = "Foundations";
      mesh.userData.rows = rows;
      mesh.receiveShadow = mesh.castShadow = true;
      group.add(mesh);
    },
  };
}
