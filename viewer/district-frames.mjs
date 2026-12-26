// Fit an illustration to vertical faces of one existing Walk solid. Local east,
// north, height and drawing dimensions are all in US survey feet.
import { streetDirection } from "./entry.js";

function inside(r, x, y) {
  let hit = false;
  for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
    if (r[i + 1] > y !== r[j + 1] > y && x < r[i] + ((r[j] - r[i]) * (y - r[i + 1])) / (r[j + 1] - r[i + 1]))
      hit = !hit;
  }
  return hit;
}

function direction(b, X, Y, nx, ny, w, inset) {
  const test = (s, t) =>
    b[3].some((poly) => {
      const x = (X + nx * t + ny * s) * 10,
        y = (Y + ny * t - nx * s) * 10;
      return inside(poly[0], x, y) && !poly.slice(1).some((r) => inside(r, x, y));
    });
  // Footprints and roof models can be from different years. A centre sample
  // alone can land inside a porch. Never guess which side of an interior
  // partition to draw on when none of the samples identifies an outside.
  const depths = [1.1, 3.5, 8];
  if (inset > 8) depths.push(inset);
  for (const depth of depths) {
    let score = 0;
    for (const s of [0, -w * 0.32, w * 0.32]) score += +test(s, -depth) - +test(s, depth);
    if (score) return Math.sign(score);
  }
}

// Quantized normals in the base renderer can put halves of the same quad
// in different bins. Compare the actual corners with the first plane. Keep
// the original triangles and their identity for rendering and picking.
function planes(faces) {
  const result = [];
  for (const face of faces) {
    const [pts, , r] = face;
    let plane = result.find(
      (p) =>
        Math.abs(p.nx * r.nx + p.ny * r.ny) > 0.99999 &&
        pts.every(([x, y]) => Math.abs(p.nx * x + p.ny * y - p.d) < 0.038),
    );
    if (!plane) {
      let { nx, ny } = r,
        d = nx * pts[0][0] + ny * pts[0][1];
      const misses = () => pts.some(([x, y]) => Math.abs(nx * x + ny * y - d) > 0.04);
      if (misses()) {
        // Several long shop elevations share a quantized normal despite
        // a slight change of direction. Recover the precise axis from the
        // triangle. Keep rejecting genuinely sloped faces.
        const [a, b, c] = pts;
        const dx = b[0] - a[0],
          dy = b[1] - a[1],
          dz = b[2] - a[2];
        const ex = c[0] - a[0],
          ey = c[1] - a[1],
          ez = c[2] - a[2];
        nx = dy * ez - dz * ey;
        ny = dz * ex - dx * ez;
        const length = Math.hypot(nx, ny);
        if (length < 1e-6) continue;
        nx /= length;
        ny /= length;
        d = nx * a[0] + ny * a[1];
        if (misses()) continue;
      }
      plane = { nx, ny, d, tris: [] };
      result.push(plane);
    }
    plane.tris.push({ face, s: pts.map(([x, y]) => x * plane.ny - y * plane.nx) });
  }
  return result;
}

// Slice at projected vertices. Between consecutive vertices each triangle
// intersects the section in an interval bounded by two straight lines.
// Find the union, retaining the exact heights at both ends of each interval.
function section(tris, a, b) {
  const mid = (a + b) / 2,
    spans = [];
  for (const { face, s } of tris) {
    const ends = [];
    for (let i = 0; i < 3; i++) {
      const j = (i + 1) % 3;
      if (s[i] < mid === s[j] < mid) continue;
      const z = face[0][i][2],
        slope = (face[0][j][2] - z) / (s[j] - s[i]);
      const at = (x) => z + (x - s[i]) * slope;
      ends.push({ left: at(a), right: at(b), y: at(mid) });
    }
    if (ends.length !== 2) continue;
    const [lo, hi] = ends.sort((l, r) => l.y - r.y);
    spans.push({ a, b, lo, hi, tris: [face] });
  }
  const union = [];
  for (const span of spans.sort((l, r) => l.lo.y - r.lo.y)) {
    const last = union.at(-1);
    if (!last || last.hi.y < span.lo.y - 0.025) {
      union.push(span);
    } else {
      if (last.hi.y < span.hi.y) last.hi = span.hi;
      last.tris.push(...span.tris);
    }
  }
  return union;
}

// Break on an actual step, gap, or overhang. This keeps the full height
// of both wings of a stepped building without glazing across its recess.
function runs(plane, minH) {
  const edges = plane.tris.flatMap((t) => t.s).sort((a, b) => a - b);
  const cuts = [];
  for (const x of edges) if (!cuts.length || x - cuts.at(-1) > 0.04) cuts.push(x);
  const result = [];
  for (let i = 1; i < cuts.length; i++) {
    const a = cuts[i - 1],
      b = cuts[i];
    for (const { lo, hi, tris } of section(plane.tris, a, b)) {
      const base = Math.max(lo.left, lo.right),
        top = Math.min(hi.left, hi.right);
      if (top - Math.max(0, base) < minH) continue;
      const last = result.find(
        (r) =>
          r.b === a &&
          Math.abs(r.base - base) < 0.4 &&
          Math.abs(r.right - hi.left) < 1.15 &&
          Math.abs(r.top - top) < 25,
      );
      if (last) {
        last.b = b;
        last.right = hi.right;
        last.base = Math.max(last.base, base);
        last.top = Math.min(last.top, top);
        last.tris.push(...tris);
      } else {
        result.push({ a, b, left: hi.left, right: hi.right, base, top, tris });
      }
    }
  }
  return result;
}

// On a setback the ground footprint may completely surround the upper
// wall. At three points on the actual wall count intersections on either
// side, skipping the wall itself. Only a closed section has one odd side
// (inside) and one even side (outside). Missing triangles and sloped roofs
// can leave an open section, so require two independent votes.
function sectionDirection(faces, cx, cy, nx, ny, w, base, h) {
  let vote = 0;
  for (const [s, level] of [
    [0, 0.43],
    [-0.29, 0.59],
    [0.24, 0.285],
  ]) {
    const x = cx + ny * w * s,
      y = cy - nx * w * s,
      z = base + level * h;
    const hits = [];
    for (const [[a, b, c]] of faces) {
      if (Math.max(a[2], b[2], c[2]) < z || Math.min(a[2], b[2], c[2]) > z) continue;
      // Barycentric coordinates in the tangent/height projection.
      const dx = b[0] - a[0],
        dy = b[1] - a[1],
        dz = b[2] - a[2];
      const ex = c[0] - a[0],
        ey = c[1] - a[1],
        ez = c[2] - a[2];
      const d = dx * ny - dy * nx,
        e = ex * ny - ey * nx,
        det = d * ez - dz * e;
      if (Math.abs(det) < 1e-8) continue;
      const r = (x - a[0]) * ny - (y - a[1]) * nx,
        t = z - a[2];
      const u = (r * ez - t * e) / det,
        v = (t * d - r * dz) / det;
      if (u < 0 || v < 0 || u + v > 1) continue;
      const dist = nx * (a[0] + dx * u + ex * v - x) + ny * (a[1] + dy * u + ey * v - y);
      if (Math.abs(dist) > 0.1) hits.push(dist);
    }
    hits.sort((a, b) => a - b);
    let side = 0;
    for (let i = 0; i < hits.length; i++) {
      if (i && hits[i] - hits[i - 1] < 0.045) continue;
      side ^= hits[i] < 0 ? 1 : 2;
    }
    if (side === 1) vote++;
    if (side === 2) vote--;
  }
  if (Math.abs(vote) >= 2) return Math.sign(vote);
}

function fit(b, { nx, ny, d }, span, study, minH, faces) {
  const { a, b: end, left, right, top } = span;
  const base = span.base <= 0.46 ? 0 : span.base;
  const w = end - a,
    h = top - base;
  if (w < (study.minW ?? 3) || h < minH || (base && !study.upper)) return;
  const mid = (a + end) / 2,
    cx = d * nx + mid * ny,
    cy = d * ny - mid * nx;
  const upper = study.section && base ? sectionDirection(faces, cx, cy, nx, ny, w, base, h) : undefined;
  const sign = upper ?? direction(b, cx, cy, nx, ny, w, base ? study.inset : study.groundInset);
  if (!sign) return;
  const u = -ny * sign,
    v = nx * sign;
  const bearing = ((Math.atan2(v, -u) * 180) / Math.PI + 360) % 360;
  return {
    X: cx - (w * u) / 2,
    Y: cy - (w * v) / 2,
    u,
    v,
    w,
    h,
    base,
    bearing,
    row: b[4],
    front: false,
    left: (sign > 0 ? right : left) - base,
    right: (sign > 0 ? left : right) - base,
  };
}

// Choose the same principal face from either direction and after a reload.
// A scheduled compass bearing takes precedence over the parcel address,
// which can refer to a different part of a large campus.
export function districtFrames(b, faces, study, streets) {
  const result = [];
  const minH = study.minH ?? 8;
  for (const plane of planes(faces))
    for (const span of runs(plane, minH)) {
      const f = fit(b, plane, span, study, minH, faces);
      if (!f) continue;
      const { X, Y, u, v, w, h, bearing } = f;
      let score = Math.min(w, 200) + Math.min(h, 60) * 0.4;
      if (study.bearing != null) {
        const facing = Math.cos(((study.bearing - bearing) * Math.PI) / 180);
        score += 620 * facing;
      } else if (streets) {
        const road = streetDirection(streets, X + (w * u) / 2, Y + (w * v) / 2, b.address);
        if (road) score += (road.dx * v - road.dy * u) * 150 + (road.named ? 38 : 0) - road.d * 0.3;
      }
      if (study.frontWidth != null) score -= Math.abs(w - study.frontWidth) * 3;
      if (study.frontX != null && study.frontY != null)
        score -= 3 * Math.hypot(X + (w * u) / 2 - study.frontX, Y + (w * v) / 2 - study.frontY);
      if (f.base > (study.frontBase ?? 0)) score -= 2500;
      result.push({ f, tris: [...new Set(span.tris)], score });
    }
  result.sort((a, b) => b.score - a.score);
  if (result.length) result[0].f.front = true;
  return result;
}

export function faceDistance({ X, Y, u, v, w }, x, y) {
  const along = Math.max(0, Math.min(w, (x - X) * u + (y - Y) * v));
  return Math.hypot(x - X - along * u, y - Y - along * v);
}
