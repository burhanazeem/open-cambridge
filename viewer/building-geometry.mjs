// Geometry shared by the synchronous viewer and the block worker. Keep
// survey feet and double precision through clipping and UV projection.
import earcut from "earcut";

const limit = (n, a, b) => Math.max(a, Math.min(b, n));
export const wallTone = (z) => 0.78 + limit(z / 15, 0, 1) * 0.22;

export function fallback(b, illustratedHeight) {
  return extrude(b[3], illustratedHeight || b[1]);
}

function extrude(polygons, height) {
  const h = height || 0.35;
  const v = [],
    idx = [];
  for (const poly of polygons) {
    const pts = [],
      holes = [];
    for (const r of poly) {
      if (pts.length) holes.push(pts.length / 2);
      for (let i = 0; i < r.length; i += 2) {
        let o = v.length / 3,
          j = (i + 2) % r.length;
        let x = r[i] / 10,
          y = r[i + 1] / 10,
          X = r[j] / 10,
          Y = r[j + 1] / 10;
        pts.push(x, y);
        v.push(x, y, 0, X, Y, 0, X, Y, h, x, y, h);
        idx.push(o, o + 1, o + 2, o + 2, o + 3, o);
      }
    }
    const o = v.length / 3;
    for (let i = 0; i < pts.length; i += 2) v.push(pts[i], pts[i + 1], h);
    for (const n of earcut(pts, holes)) idx.push(n + o);
  }
  return { vertices: v, index: idx, floor: 0 };
}
export function dimensions({ vertices: v, floor }, keepSurveyFloor = false) {
  let max = -Infinity,
    min = Infinity;
  for (let n = 2; n < v.length; n += 3) {
    min = Math.min(min, v[n]);
    max = Math.max(max, v[n]);
  }
  // The ground plane is level. Some OBJ walls extend far below their catalog base.
  // Only an identified elevated walkway keeps its surveyed clearance.
  // Its lowest vertex is the deck underside rather than a foundation.
  const base = !keepSurveyFloor && min > floor + 0.5 ? min : floor,
    h = max - base;
  return { base, h, drop: base - floor };
}

// Test the actual corners in a plane local to this building. Rounding an
// angle and a distance from the world origin can split a quad on its diagonal
// or collapse two parallel walls at a setback into one unusable surface.
const planeTolerance = 0.038;
function sameWall(w, nx, ny, p, q, r) {
  return Math.abs(nx * w.nx + ny * w.ny) > 0.99999 &&
    Math.abs(w.nx * p[0] + w.ny * p[1] - w.d) < planeTolerance &&
    Math.abs(w.nx * q[0] + w.ny * q[1] - w.d) < planeTolerance &&
    Math.abs(w.nx * r[0] + w.ny * r[1] - w.d) < planeTolerance;
}

// One plane may have wings separated by a gap. Sort references, never the
// original face list: a bridging triangle can arrive after both wings.
function wallRuns({ nx, ny, triangles }, runs) {
  if (triangles.length > 2) triangles.sort((a, b) => a[2] - b[2]);
  const active = [];
  let merged = false;
  for (const face of triangles) {
    const [p, s, left] = face;
    const right = Math.max(s[0], s[1], s[2]);
    const lo = Math.min(p[0][2], p[1][2], p[2][2]);
    const hi = Math.max(p[0][2], p[1][2], p[2][2]);
    let wall;
    // An upper panel can start and end before the next ground-floor face.
    // Keep every run that can still meet the sweep, regardless of height.
    for (let i = active.length - 1; i >= 0; i--) {
      const other = active[i];
      if (left > other.max + planeTolerance) {
        runs.push(other);
      } else {
        // A gable can touch along its full eave, but a single shared corner
        // must not attach a neighbouring upper wall to the ground floor.
        const overlap = Math.min(right, other.max) - Math.max(left, other.min);
        const height = Math.min(hi, other.hi) - Math.max(lo, other.lo);
        if (overlap < -planeTolerance || height < -planeTolerance ||
            (overlap <= planeTolerance && height <= planeTolerance)) continue;
        if (!wall) {
          wall = other;
          continue;
        }
        // A vertical connector may join two previously separate runs.
        wall.min = Math.min(wall.min, other.min);
        wall.max = Math.max(wall.max, other.max);
        wall.hi = Math.max(wall.hi, other.hi);
        wall.lo = Math.min(wall.lo, other.lo);
        other.parent = wall;
        merged = true;
      }
      active[i] = active[active.length - 1];
      active.pop();
    }
    if (!wall) {
      wall = { min: left, max: right, hi, lo, nx, ny };
      active.push(wall);
    } else {
      wall.min = Math.min(wall.min, left);
      wall.max = Math.max(wall.max, right);
      wall.hi = Math.max(wall.hi, hi);
      wall.lo = Math.min(wall.lo, lo);
    }
    face[2] = wall;
  }
  for (const wall of active) runs.push(wall);
  if (merged) for (const face of triangles) {
    while (face[2].parent) face[2] = face[2].parent;
  }
}

// The street studies and entrances rely on all faces in one plane sharing
// the same region object. Keep these objects local to one building.
export function wallPlanes({ vertices: v, index: f }, { base, h }, stories, estimate, omitVertex, roof) {
  const verts = [];
  for (let n = 0; n < v.length; n += 3)
    verts.push([v[n], v[n + 1], Math.max(-0.15, v[n + 2] - base)]);
  const levels =
    stories && stories > 0
      ? Math.max(1, Math.floor(stories))
      : estimate || Math.max(1, Math.round((h - (h < 50 ? 5 : 0)) / (h > 52 ? 12 : 10)));
  // Index only large meshes. The neighbouring bins overlap the angular
  // tolerance, including across the half-turn, so quantization never
  // determines membership. Small models are faster with a direct scan.
  const bins = f.length > 1500 ? [] : null;
  const planes = [],
    faces = [];
  for (let i = 0; i < f.length; i += 3) {
    const p = verts[f[i]],
      q = verts[f[i + 1]],
      r = verts[f[i + 2]],
      pts = [p, q, r];
    // Only trim the old entrance in the illustrated copy of this mesh.
    if (omitVertex && pts.some(omitVertex)) continue;
    const a = q[0] - p[0],
      b1 = q[1] - p[1],
      c = q[2] - p[2],
      d = r[0] - p[0],
      e = r[1] - p[1],
      g = r[2] - p[2];
    let nx = b1 * g - c * e,
      ny = c * d - a * g,
      nz = a * e - b1 * d;
    const len = Math.hypot(nx, ny, nz);
    if (len < 0.0001) continue;
    nx /= len;
    ny /= len;
    nz /= len;
    if (Math.abs(nz) > 0.23) {
      if (Math.max(p[2], q[2], r[2]) < 0.5 && h > 1) continue;
      roof(pts, Math.abs(nz) > 0.988 ? 0.53 : 0.33);
      continue;
    }
    const xy = Math.hypot(nx, ny);
    nx /= xy;
    ny /= xy;
    if (nx < -0.001 || (Math.abs(nx) <= 0.001 && ny < 0)) {
      nx = -nx;
      ny = -ny;
    }
    let plane;
    // Adjacent triangles usually belong to the most recent wall.
    const bin = bins ? Math.floor(Math.atan2(ny, nx) * 256 / Math.PI) & 255 : 0;
    const pool = bins ? (bins[bin] ??= []) : planes;
    for (let j = pool.length - 1; j >= 0; j--) {
      if (!sameWall(pool[j], nx, ny, p, q, r)) continue;
      plane = pool[j];
      break;
    }
    if (!plane) {
      const offset = nx * p[0] + ny * p[1];
      // A tilted face cannot seed a vertical wall.
      const vertical = Math.abs(nx * q[0] + ny * q[1] - offset) < planeTolerance &&
        Math.abs(nx * r[0] + ny * r[1] - offset) < planeTolerance;
      plane = { nx, ny, d: vertical ? offset : Infinity, triangles: [] };
      planes.push(plane);
      if (bins && vertical) {
        for (let j = bin - 1; j <= bin + 1; j++) (bins[j & 255] ??= []).push(plane);
      }
    }
    const s = [
      p[0] * plane.ny - p[1] * plane.nx,
      q[0] * plane.ny - q[1] * plane.nx,
      r[0] * plane.ny - r[1] * plane.nx,
    ];
    const face = [pts, s, Math.min(s[0], s[1], s[2])];
    faces.push(face);
    plane.triangles.push(face);
  }
  const normals = [];
  for (const plane of planes) wallRuns(plane, normals);
  // Find the eaves at either end of each plane. Clip the decorative
  // window pattern where a wall narrows to a gable. Geometry stays intact.
  for (const [pts, s, r] of faces)
    for (let i = 0; i < 3; i++) {
      if (s[i] - r.min < 0.3) r.left = Math.max(r.left || 0, pts[i][2]);
      if (r.max - s[i] < 0.3) r.right = Math.max(r.right || 0, pts[i][2]);
    }
  for (const r of normals) {
    const eave = Math.min(r.left || 0, r.right || 0);
    const finish = eave > 7 && r.hi - eave > 1.4 ? eave : r.hi;
    const wallHeight = finish - Math.max(0, r.lo) - 0.6;
    const n = limit(
      levels,
      Math.max(1, Math.round(wallHeight / 14)),
      Math.max(1, Math.round(wallHeight / 8.25)),
    );
    r.band = limit(wallHeight / n, 6, 15);
    r.cut = finish;
  }
  return { faces, levels };
}

export function wallTriangles(faces, modern, plain, aux, emit) {
  for (const [pts, s, reg] of faces) {
    const w = reg.max - reg.min,
      count = Math.max(1, Math.round(w / (modern ? 6.4 : 8.3)));
    const blank = w < 4.5 || reg.hi - reg.lo < 6 || reg.lo > 4;
    function paint(tri, noWindows) {
      const uv = tri.map(([x, y, z]) => [
        ((x * reg.ny - y * reg.nx - reg.min) * count) / Math.max(w, 0.01),
        (z - 0.52) / reg.band,
      ]);
      // A clipped gable has no horizontal overhang above the upper triangle.
      // The window cutoff is an eave for the lower face only.
      emit(tri, uv, noWindows, reg, noWindows && reg.cut < reg.hi ? 0 : reg.cut);
    }
    if (plain || blank || aux || reg.cut >= reg.hi) {
      paint(pts, blank);
      continue;
    }
    for (const top of [true, false]) {
      const poly = [];
      for (let i = 0; i < 3; i++) {
        const a = pts[i],
          b = pts[(i + 1) % 3],
          u = a[2] - reg.cut,
          v = b[2] - reg.cut;
        if (top ? u >= 0 : u <= 0) poly.push(a);
        if (u * v < 0) poly.push(a.map((x, k) => x + ((b[k] - x) * u) / (u - v)));
      }
      for (let j = 2; j < poly.length; j++) paint([poly[0], poly[j - 1], poly[j]], top);
    }
  }
}

// Per vertex: world position, UV pair and grayscale shade.
export const TRIANGLE_FLOATS = 3 * 6;
export const ROOF = 0, WALL = 1, BLANK = 2;
export const roofUV = (pts) => pts.map((p) => [p[0] / 10, p[1] / 8]);

// Distant rows have no projecting trim or custom street design. Return
// consecutive triangle ranges so the viewer can preserve the exact material
// and picking order when interleaving these rows with nearby houses.
export function buildShells(input) {
  const rows = new Map(), vertices = [], surfaces = [], eaves = [];
  function emit(tri, uv, surface, shade, eave = 0) {
    eaves.push(eave);
    surfaces.push(surface);
    for (let i = 0; i < 3; i++) {
      const [x, y, z] = tri[i];
      vertices.push(x, z, -y, uv[i][0], uv[i][1], shade ?? wallTone(z));
    }
  }
  const roof = (pts, shade) => emit(pts, roofUV(pts), ROOF, shade);
  const wall = (pts, uv, blank, reg, eave) => emit(pts, uv, blank ? BLANK : WALL, undefined, eave);
  for (const { row, model, footprint, height, stories, estimate, modern, building } of input) {
    const shape = model ?? extrude(footprint, height);
    const size = dimensions(shape);
    const start = surfaces.length;
    const { faces } = wallPlanes(shape, size, stories, estimate, null, roof);
    wallTriangles(faces, modern, false, !building || size.h < 7, wall);
    rows.set(row, { ...size, start, end: surfaces.length });
  }
  return { rows, vertices: new Float32Array(vertices), surfaces: new Uint8Array(surfaces), eaves: new Float32Array(eaves) };
}
