// View-only joinery on the same roof triangles that houses.js draws. Lengths
// are in feet. See residential-roofs.md for source dates and design limits.
import * as T from "three";
import { shadeArchitecture } from "./architecture.js";
import { roofUV } from "./building-geometry.mjs";

// Linear multipliers for Walk's common shingle wash. Preserve the separate
// pitched and flat brightnesses. The combined slate/clay class is ambiguous.
const covers = new Map([
  ["asphalt", [0.81, 0.79, 0.76]],
  ["composition", [0.78, 0.79, 0.81]],
  ["slate-clay", [0.59, 0.69, 0.81]],
  ["membrane", [1.26, 1.29, 1.32]],
  ["gravel", [1.03, 0.98, 0.89]],
  ["rolled", [0.74, 0.78, 0.81]],
  ["metal", [0.73, 0.97, 0.96]],
  ["tile", [1.57, 0.70, 0.44]],
  ["wood", [1.11, 0.87, 0.66]],
]);

export function residentialRoofTint(b) {
  const base = covers.get(b[8]?.[1]) ?? [0.86, 0.87, 0.88];
  // Same grain across a worker boundary and the detailed range.
  const light = 0.86 + (Math.imul(b[4], 2654435761) >>> 28) * 0.018;
  return base.map(c => c * light);
}

const flatSlope = 0.08;

// The texture spans ten feet along a course and eight up the sloping deck.
// Project into the plane itself. A half-degree grid keeps adjacent triangles
// of the same face in phase despite rounding in the municipal tile vertices.
export function residentialRoofUV(pts) {
  const [p, q, r] = pts;
  const ax = q[0] - p[0], ay = q[1] - p[1], az = q[2] - p[2];
  const bx = r[0] - p[0], by = r[1] - p[1], bz = r[2] - p[2];
  const det = ax * by - ay * bx;
  if (Math.abs(det) < 0.0001) return roofUV(pts);
  const gx = (az * by - ay * bz) / det, gy = (ax * bz - az * bx) / det;
  const slope = Math.hypot(gx, gy);
  if (slope < flatSlope) return roofUV(pts);
  const step = Math.PI / 360;
  const angle = step * Math.round(Math.atan2(gy, gx) / step);
  const pitch = step * Math.round(Math.atan(slope) / step);
  const east = Math.cos(angle), north = Math.sin(angle), up = Math.sin(pitch), run = Math.cos(pitch);
  return pts.map(([x, y, z]) => [
    (x * north - y * east) / 10,
    ((x * east + y * north) * run + z * up) / 8,
  ]);
}

const material = new T.MeshLambertMaterial();
material.userData.shared = true;
shadeArchitecture(material);

// Weld coincident corners. Clipping fallback planes can leave tiny differences
// at a shared point. A 0.001 ft key joins them without moving a source vertex.
// Each edge remembers which way the roof slopes *into* each incident plane.
// A boundary needs a wall dropping away from it; the foot of a dormer or
// terrace wall must not acquire a projecting eave.
function edgesOf({ vertices: v, index }, base, minRun) {
  const ids = new Map(), points = [], edges = new Map();
  for (let i = 0; i < v.length; i += 3) {
    const key = Math.round(v[i] * 1000) + "/" + Math.round(v[i + 1] * 1000) + "/" + Math.round(v[i + 2] * 1000);
    if (!ids.has(key)) ids.set(key, { id: i / 3, x: v[i], y: v[i + 1], z: v[i + 2] - base });
    points.push(ids.get(key));
  }
  function side(p, q, r, roof, gx, gy) {
    if (Math.min(p.z, q.z) < 6) return;
    const dx = q.x - p.x, dy = q.y - p.y, dz = q.z - p.z;
    const run = Math.hypot(dx, dy);
    if (run < minRun || Math.abs(dz) > 2.8 * run) return;
    const key = Math.min(p.id, q.id) * points.length + Math.max(p.id, q.id);
    let edge = edges.get(key);
    if (!edge) {
      edge = { count: 0, roof: 0, p, q, run };
      edges.set(key, edge);
    }
    edge.count++;
    if (!roof) {
      const t = ((r.x - p.x) * dx + (r.y - p.y) * dy) / (run * run);
      edge.support = p.z + dz * t - r.z > 0.15;
      return;
    }
    // Triangles are oriented with their interior to the left of p -> q.
    const slope = (gy * dx - gx * dy) / run;
    edge.roof++;
    if (edge.roof === 1) {
      edge.p = p;
      edge.q = q;
      edge.run = run;
      edge.inward = slope;
    } else if (p === edge.q) edge.other = slope;
  }
  for (let i = 0; i < index.length; i += 3) {
    const p = points[index[i]];
    let q = points[index[i + 1]], r = points[index[i + 2]];
    const ax = q.x - p.x, ay = q.y - p.y, az = q.z - p.z;
    const bx = r.x - p.x, by = r.y - p.y, bz = r.z - p.z;
    const nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
    const length = Math.hypot(nx, ny, nz);
    if (length < 0.0001 || Math.max(p.z, q.z, r.z) < 6) continue;
    const roof = Math.abs(nz) > 0.23 * length; // wallPlanes in building-geometry.mjs
    const gx = roof ? -nx / nz : 0, gy = roof ? -ny / nz : 0;
    if (nz < 0) [q, r] = [r, q];
    side(p, q, r, roof, gx, gy);
    side(q, r, p, roof, gx, gy);
    side(r, p, q, roof, gx, gy);
  }
  // A long roof edge sometimes spans several short walls separated by
  // bays. Transfer support only to the actual wall segments. Leave the
  // space between them clear, including any missing or ambiguous spans.
  const loose = [];
  for (const e of edges.values()) if (e.count === 1 && e.roof) loose.push(e);
  for (const e of edges.values()) {
    if (e.count === 1 && !e.roof && e.support) {
      let match;
      for (const side of loose) {
        if (side.run + 0.04 < e.run || !onEdge(e.p, side) || !onEdge(e.q, side)) continue;
        if (match) { match = null; break; }
        match = side;
      }
      if (!match) continue;
      if ((match.q.x - match.p.x) * (e.q.x - e.p.x) + (match.q.y - match.p.y) * (e.q.y - e.p.y) < 0)
        [e.p, e.q] = [e.q, e.p];
      e.inward = match.inward;
      e.roof = 1;
      e.count = 2;
    }
    if (e.count !== 2 || e.roof !== 1 || !e.support) continue;
    e.p.outgoing = e;
    e.q.incoming = e;
  }
  return edges.values();
}

function onEdge(v, { p, q, run }) {
  const dx = q.x - p.x, dy = q.y - p.y, x = v.x - p.x, y = v.y - p.y;
  if (Math.abs(dx * y - dy * x) > 0.035 * run) return false;
  const t = (x * dx + y * dy) / run;
  return t >= -0.035 && t <= run + 0.035 && Math.abs(v.z - p.z - (q.z - p.z) * t / run) < 0.035;
}

// Close a convex corner up to the face of its neighbouring board. Keep
// returns short at re-entrant corners, shallow bends and unsupported ends.
function overrun(a, b, reach, rakeReach) {
  if (!a || !b) return 0.05;
  const dx = a.q.x - a.p.x, dy = a.q.y - a.p.y;
  const ex = b.q.x - b.p.x, ey = b.q.y - b.p.y;
  const turn = dx * ey - dy * ex;
  if (turn <= 0) return 0.05;
  if (Math.abs(a.q.z - a.p.z) > flatSlope * a.run || Math.abs(b.q.z - b.p.z) > flatSlope * b.run)
    return rakeReach;
  return reach * Math.min(1.1, turn / Math.max(0.001, a.run * b.run + dx * ex + dy * ey));
}

export function residentialRoofs(group) {
  const matrices = [], colors = [], owners = [];
  const mobile = (globalThis.innerWidth ?? 1024) < 700;

  function building(b, shape, size, distance, style) {
    // Houses sets homeDetail explicitly. Pilot and waterfront rows can
    // bypass that pass and come directly from the housing selection.
    if (!(b.homeDetail ?? b.housing ?? b.residential) || b[2] !== "BLDG" || b.sharedSite || !shape ||
        size.h < 7 || distance >= 230) return;
    const form = b[8]?.[0], close = distance < (mobile ? 90 : 140);
    // A few very large blocks have hundreds of individual coping segments.
    // Keep their silhouette and omit secondary mouldings even at close range.
    const fine = close && shape.index.length < 3 * (mobile ? 450 : 900);
    const wood = style.kind === "wood", tall = size.h > 56;
    const trim = new T.Color(style.trim);
    if (!wood) trim.lerp(new T.Color(0xafa99d), 0.56);
    const shadow = new T.Color(style.accent).multiplyScalar(0.76);
    const stone = trim.clone().multiplyScalar(0.61);
    const tin = new T.Color(0x708083).lerp(shadow, 0.27);
    const cap = new T.Color(...residentialRoofTint(b)).multiplyScalar(0.139);
    const counts = { eave: 0, rake: 0, coping: 0, ridge: 0, hip: 0, valley: 0, break: 0 };
    for (const e of edgesOf(shape, size.base, close ? 1.35 : 2.5)) {
      if (e.count !== 2 || !e.roof) continue;
      const { p, q, run, inward, other } = e;
      const slope = (q.z - p.z) / run;
      const rake = Math.abs(slope) > flatSlope;
      let type;
      if (e.roof === 2) {
        if (other === undefined || Math.abs(inward + other) < 0.2) continue;
        if (inward < -0.075 && other < -0.075) type = rake ? "hip" : "ridge";
        else if (fine && inward > 0.075 && other > 0.075) type = "valley";
        else if (!rake && (form === "mansard" || form === "gambrel") && inward + other < -0.5)
          type = "break";
        else continue;
      } else {
        if (!e.support) continue;
        const flat = Math.hypot(slope, inward) < flatSlope;
        type = rake ? "rake" : flat && (!form || form === "flat") ? "coping" : "eave";
      }
      counts[type]++;

      // Local axes are the 3D edge, its perpendicular up and the horizontal
      // outward normal. Roll the last two together for folded flashing. In
      // Three coordinates an east/north/elevation point is [east, up, -north].
      const x = (q.x - p.x) / run, y = (q.y - p.y) / run;
      const length = Math.hypot(run, q.z - p.z);
      const cos = run / length, sin = (q.z - p.z) / length;
      const middleX = (p.x + q.x) / 2, middleY = (p.y + q.y) / 2, middleZ = (p.z + q.z) / 2;
      function strip(from, to, bottom, top, color, start, roll = 0, end = start) {
        const c = Math.cos(roll), s = Math.sin(roll);
        const out = (from + to) / 2, up = (bottom + top) / 2;
        const w = length + start + end, h = top - bottom, d = to - from;
        const shift = (end - start) * 0.5;
        const ux = -x * sin * c - y * s, uy = cos * c, uz = y * sin * c - x * s;
        const ox = y * c - x * sin * s, oy = cos * s, oz = x * c + y * sin * s;
        matrices.push(
          x * cos * w, sin * w, -y * cos * w, 0,
          ux * h, uy * h, uz * h, 0,
          ox * d, oy * d, oz * d, 0,
          middleX + x * cos * shift + ox * out + ux * up,
          middleZ + sin * shift + oy * out + uy * up,
          -middleY - y * cos * shift + oz * out + uz * up, 1,
        );
        colors.push(color.r, color.g, color.b);
        owners.push(b[4]);
      }

      if (e.roof === 2) {
        // A separate leg follows each plane, including asymmetric hips.
        const valley = type === "valley", flashing = valley || type === "break";
        const width = valley ? 0.24 : form === "hip" || type === "ridge" ? 0.42 : 0.34;
        const finish = flashing ? tin : cap, height = flashing ? 0.062 : 0.11;
        strip(-width, 0.035, -0.03, height, finish, 0.04, -Math.atan(inward * cos));
        strip(-0.035, width, -0.03, height, finish, 0.04, Math.atan(other * cos));
        continue;
      }
      if (type === "coping") {
        const h = tall ? 0.67 : form === "flat" ? 0.46 : 0.28;
        // Low curb, projecting cap with a metal drip, inset roof-side apron.
        strip(-0.64, 0.18, -0.31, h, stone, 0.17);
        strip(-0.77, 0.32, h - 0.01, h + 0.15, trim, 0.31);
        if (fine) {
          strip(0.17, 0.245, h - 0.115, h, shadow, 0.23);
          strip(-1.04, -0.56, 0.012, 0.083, tin, 0.32);
        }
      } else {
        // Keep the lower moulding set back under the drip. A sloping rake
        // follows the gable outline, independent of the floor-level cornice.
        // A shallower projection on low attached roofs leaves more space
        // between neighbouring wings and above adjacent landings.
        const lower = Math.max(p.z, q.z) < size.h * 0.7;
        const rakeReach = lower ? 0.32 : wood ? 0.56 : 0.38;
        const out = rake ? rakeReach : lower ? 0.56 : wood ? 0.99 : 0.66;
        const h = rake ? 0.51 : 0.58;
        const start = rake ? 0.025 : overrun(p.incoming, e, out, rakeReach);
        const end = rake ? 0.025 : overrun(e, q.outgoing, out, rakeReach);
        strip(-0.03, out, -h, -0.036, trim, start, 0, end);
        strip(-0.09, out + 0.085, -0.056, 0.085, cap, start + 0.08, 0, end + 0.08);
        if (fine) {
          strip(0, out * 0.54, -h - 0.145, -h + 0.025, stone, start * 0.51, 0, end * 0.51);
          strip(out - 0.04, out + 0.045, -0.2, -0.108, shadow, start + 0.02, 0, end + 0.02);
        }
      }
    }
    return counts;
  }

  function flush() {
    if (!owners.length) return;
    const mesh = new T.InstancedMesh(new T.BoxGeometry(), material, owners.length);
    mesh.name = "Residential roof trim";
    mesh.instanceMatrix.array.set(matrices);
    mesh.instanceColor = new T.InstancedBufferAttribute(new Float32Array(colors), 3);
    mesh.userData.instances = new Uint32Array(owners);
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
    matrices.length = colors.length = owners.length = 0;
  }
  return { building, flush };
}
