// An illustrative entry occupies one repeated window bay. Input faces and the
// City's geometry stay untouched. East and north are local US survey feet.
import * as T from "three";
import { pointIndex } from "./point-index.mjs";
import { shadeArchitecture } from "./architecture.js";

const finish = shadeArchitecture(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }));
finish.userData.shared = true;
const colors = new Map(),
  surfaces = new WeakMap();
const doors = [0x28515b, 0x7e382f, 0x23493e, 0x404852, 0x7a543e, 0x3e6170];

function inside(r, x, y) {
  let hit = false;
  for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2)
    if (
      r[i + 1] > y !== r[j + 1] > y &&
      x < r[i] + ((r[j] - r[i]) * (y - r[i + 1])) / (r[j + 1] - r[i + 1])
    )
      hit = !hit;
  return hit;
}

const norm = (s) => s?.toLowerCase().replace(/[^a-z0-9]/g, "");
// The snapshot's street paths are immutable. Expand once by the search
// distance so an address needs one bucket, with original tie order intact.
const pathIndexes = new WeakMap();
const reach = 145;
function candidates(paths, x, y) {
  if (paths.length < 64) return paths;
  if (!pathIndexes.has(paths)) {
    const index = pointIndex(256);
    for (const line of paths) {
      if (!line.box) {
        pathIndexes.set(paths, null);
        return paths;
      }
      const [w, s, e, n] = line.box;
      index.add(w - reach, s - reach, e + reach, n + reach, line);
    }
    pathIndexes.set(paths, index);
  }
  return pathIndexes.get(paths)?.at(x, y) ?? paths;
}
function frontage(streets, x, y, address) {
  const name = norm(address?.replace(/^\d+[A-Za-z]?(?:-\d+[A-Za-z]?)?\s+/, ""));
  let best = Infinity,
    road;
  for (const line of candidates(streets.paths, x, y)) {
    const box = line.box;
    if (box && (box[2] < x - reach || box[0] > x + reach || box[3] < y - reach || box[1] > y + reach)) continue;
    const a = line[1],
      penalty = name && norm(line[0]) !== name ? 38 : 0;
    for (let i = 2; i < a.length; i += 2) {
      const u = a[i - 2] / 10 - x,
        v = a[i - 1] / 10 - y,
        dx = a[i] / 10 - x - u,
        dy = a[i + 1] / 10 - y;
      const len = dx * dx + dy * dy;
      if (!len) continue;
      const t = Math.max(0, Math.min(1, -(u * dx + v * dy) / len));
      const X = u + dx * t,
        Y = v + dy * t,
        d = Math.hypot(X, Y);
      if (d > reach || d < 9 || d + penalty >= best) continue;
      best = d + penalty;
      road = { dx: X / d, dy: Y / d, d, named: !!name && !penalty };
    }
  }
  return road;
}

// Clip the projected triangles against the whole surround. A bounding box
// alone can span a gap between two wings, a raised floor or a roof slope.
function backed(triangles, center, width, top, bottom = 0.46) {
  const target = width * (top - bottom);
  let area = 0;
  for (const [pts, s] of triangles) {
    let poly = pts.map((p, i) => [s[i] - center, p[2]]);
    for (const [axis, sign, edge] of [
      [0, 1, width / 2],
      [0, -1, width / 2],
      [1, 1, top],
      [1, -1, -bottom],
    ]) {
      const out = [];
      for (let i = 0; i < poly.length; i++) {
        const a = poly[i],
          b = poly[(i + 1) % poly.length];
        const u = sign * a[axis] - edge,
          v = sign * b[axis] - edge;
        if (u <= 0) out.push(a);
        if (u <= 0 !== v <= 0) out.push(a.map((q, j) => q + ((b[j] - q) * u) / (u - v)));
      }
      poly = out;
      if (!poly.length) break;
    }
    let twice = 0;
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i],
        b = poly[(i + 1) % poly.length];
      twice += a[0] * b[1] - a[1] * b[0];
    }
    area += Math.abs(twice) / 2;
  }
  return Math.abs(area - target) < target * 0.001;
}

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

// Build this spatial index once per street dataset. Coordinates in each ring
// are east/north in tenths of a foot, as in ground.js.
function obstacles(streets, X, Y) {
  let bins = surfaces.get(streets);
  const key = (i, j) => i * 65536 + j;
  if (!bins) {
    bins = new Map();
    surfaces.set(streets, bins);
    for (const set of [streets.roads, streets.walks, streets.islands])
      for (const poly of set || []) {
        let w = Infinity,
          e = -Infinity,
          n = -Infinity,
          s = Infinity;
        const ring = poly[0];
        for (let i = 0; i < ring.length; i += 2) {
          w = Math.min(w, ring[i]);
          e = Math.max(e, ring[i]);
          s = Math.min(s, ring[i + 1]);
          n = Math.max(n, ring[i + 1]);
        }
        const item = { w: w / 10, e: e / 10, s: s / 10, n: n / 10, poly };
        for (let i = Math.floor(w / 1280); i <= Math.floor(e / 1280); i++)
          for (let j = Math.floor(s / 1280); j <= Math.floor(n / 1280); j++) {
            const k = key(i, j);
            if (!bins.has(k)) bins.set(k, []);
            bins.get(k).push(item);
          }
      }
  }
  const found = new Set();
  for (let i = Math.floor((X - 34) / 128); i <= Math.floor((X + 34) / 128); i++)
    for (let j = Math.floor((Y - 34) / 128); j <= Math.floor((Y + 34) / 128); j++)
      for (const { w, e, s, n, poly } of bins.get(key(i, j)) || [])
        if (w < X + 34 && e > X - 34 && s < Y + 34 && n > Y - 34) found.add(poly);
  return found;
}

// Local coordinates for an observer facing the door, right and toward the street.
function project({ X, Y, u, v }, x, y) {
  return [(y - Y) * u - (x - X) * v, (x - X) * u + (y - Y) * v];
}

// Clip every ground boundary to the full width swept out by the stair, porch
// or roof. Check wall returns too, including angled sides of projecting bays.
function clearance(opt, faces, streets) {
  const edges = [],
    { X, Y } = opt;
  function edge(a, b, wall) {
    if (
      Math.max(a[1], b[1]) <= (wall ? 0.08 : 0) ||
      Math.min(a[1], b[1]) > 20 ||
      Math.max(a[0], b[0]) < -17 ||
      Math.min(a[0], b[0]) > 17
    )
      return;
    edges.push([a[0], a[1], b[0], b[1], wall]);
  }
  for (const poly of obstacles(streets, X, Y)) {
    if (inside(poly[0], 10 * X, 10 * Y) && !poly.some((r, i) => i && inside(r, 10 * X, 10 * Y)))
      return () => 0;
    for (const ring of poly) {
      let p = project(opt, ring.at(-2) * 0.1, ring.at(-1) * 0.1);
      for (let i = 0; i < ring.length; i += 2) {
        const q = project(opt, ring[i] * 0.1, ring[i + 1] * 0.1);
        edge(p, q, false);
        p = q;
      }
    }
  }
  for (const [pts, , reg] of faces) {
    if (reg === opt.reg || reg.lo > opt.top + 2) continue;
    let p = project(opt, ...pts[2]);
    for (const t of pts) {
      const q = project(opt, ...t);
      edge(p, q, true);
      p = q;
    }
  }
  return (l, r) => {
    let gap = 19;
    for (const [a, b, c, d, wall] of edges) {
      const left = l - 0.035,
        right = r + 0.035;
      if (Math.max(a, c) < left || Math.min(a, c) > right) continue;
      const x0 = a === c ? 0 : clamp((left - a) / (c - a), 0, 1),
        x1 = a === c ? 1 : clamp((right - a) / (c - a), 0, 1);
      const y0 = b + (d - b) * x0,
        y1 = b + (d - b) * x1;
      if (Math.max(y0, y1) > (wall ? 0.08 : 0)) gap = Math.min(gap, y0, y1);
    }
    return Math.max(0, gap - 0.095);
  };
}

function nearbyFeatures(features, opt) {
  const porch = [],
    step = [];
  for (const key of ["porches", "decks", "steps"]) {
    const rings = features?.[key];
    if (!rings) continue;
    let i = -1;
    for (const r of rings) {
      i++;
      if (r.length < 6) continue;
      let l = Infinity,
        t = -Infinity,
        f = -Infinity,
        h = Infinity,
        area = 0;
      let first = project(opt, r.at(-2) / 10, r.at(-1) / 10);
      for (let j = 0; j < r.length; j += 2) {
        const [a, d] = project(opt, r[j] / 10, r[j + 1] / 10);
        area += first[0] * d - first[1] * a;
        first = [a, d];
        l = Math.min(l, a);
        t = Math.max(t, a);
        h = Math.min(h, d);
        f = Math.max(f, d);
      }
      const w = t - l,
        mid = (l + t) / 2;
      if (f < 0.85 || f > 22 || h < -3.3 || w < 2.1 || w > 43 || Math.abs(area) < 0.95 * w * (f - h))
        continue;
      const z = key === "decks" ? features.deckHeights?.[i] : 0;
      const record = { kind: key, l, r: t, h, f, w, mid, z };
      if (key === "steps") {
        if (h <= 12 && w < 14 && f - h > 0.72) step.push(record);
      } else if (h < 1.85 && w >= 4.15 && f <= 13 && (!z || z < 5.2)) porch.push(record);
    }
  }
  return { porch, step };
}

function matchEvidence(opt, features) {
  const { porch, step } = nearbyFeatures(features, opt);
  opt.porch = porch
    .filter((p) => p.l < -1.38 && p.r > 1.38)
    .sort(
      (a, b) => (b.kind === "porches") - (a.kind === "porches") || Math.abs(a.mid) - Math.abs(b.mid),
    )[0];
  const lip = opt.porch?.f || 0.8;
  opt.step = step
    .filter(
      (q) =>
        Math.abs(q.mid) < (opt.porch ? Math.min(4.8, opt.porch.w * 0.35) : 2.25) &&
        q.h <= lip + 1.8 &&
        q.f >= lip + 0.4,
    )
    .sort((a, b) => Math.abs(a.mid) - Math.abs(b.mid))[0];
  return (
    (opt.porch ? 27 - Math.abs(opt.porch.mid) * 0.32 : 0) +
    (opt.step ? 17 - 3 * Math.abs(opt.step.mid) : 0)
  );
}

// The city model sometimes includes a fully faceted bay. Identify only
// actual front planes flanked by two oblique returns. Preserve the projection.
function bayEdges(opt, regs) {
  const width = opt.reg.max - opt.reg.min;
  if (width < 3.15 || width > 10.5 || opt.reg.hi < 12) return;
  const edges = [];
  for (const sign of [-1, 1]) {
    let result;
    for (const [r, tris] of regs) {
      if (r === opt.reg || r.lo > 3 || r.hi < opt.reg.hi * 0.6) continue;
      const dot = Math.abs(r.nx * opt.u + r.ny * opt.v);
      if (dot < 0.29 || dot > 0.91) continue;
      const [a, b] = tris[0][0][0],
        d = r.nx * a + r.ny * b;
      const ends = [r.min, r.max].map((s) => project(opt, r.nx * d + r.ny * s, r.ny * d - r.nx * s));
      ends.sort((a, b) => b[1] - a[1]);
      const [p, q] = ends;
      if (
        Math.abs(p[0] - sign * width * 0.5) > 0.28 ||
        Math.abs(p[1]) > 0.23 ||
        q[1] > -1.08 ||
        q[1] < -6.8 ||
        (q[0] - p[0]) * sign < 0.8
      )
        continue;
      result = { p, q, reg: r };
      break;
    }
    if (!result) return;
    edges.push(result);
  }
  return edges;
}

function layout(opt, faces, b, streets, hint) {
  const { reg, center, width, band, porch, step } = opt;
  const clear = clearance(opt, faces, streets);
  const left = Math.min(...[reg.min, reg.max].map((s) => opt.sign * (center - s)));
  const right = Math.max(...[reg.min, reg.max].map((s) => opt.sign * (center - s)));
  if (clear(-width / 2 - 0.15, width / 2 + 0.15) < 0.6) return;
  const old = /VICTORIAN|COLONIAL|OLD STYLE|DECKER|CAPE|CONVENTIONAL|DUPLEX/.test(b[7]?.[1]);
  let l = Math.max(left + 0.18, -Math.max(width * 0.5, 2.36)),
    r = Math.min(right - 0.18, Math.max(width * 0.5, 2.36));
  let landing = 1.55,
    canopy = false,
    posts = false;
  if (porch || hint.porch) {
    const wanted = typeof hint.porch === "number" ? hint.porch : 9.4;
    let L = Math.max(left + 0.26, porch?.l ?? -wanted / 2, -12.5);
    let R = Math.min(right - 0.26, porch?.r ?? wanted / 2, 12.5);
    if (L > -2.2) L = Math.max(left + 0.26, -2.2);
    if (R < 2.2) R = Math.min(right - 0.26, 2.2);
    if (L <= -2 && R >= 2) {
      const size = clear(L - 0.22, R + 0.22);
      const available = Math.min(size - 0.29, porch?.f || 5.25, 9.8);
      if (available >= 1.96 && R - L >= 4.9) {
        l = L;
        r = R;
        landing = available;
        canopy = hint.porch !== false && (porch?.kind === "porches" || !!hint.porch);
        posts = canopy && r - l >= 5.65 && l < -2.55 && r > 2.55 && landing > 2.32;
      }
    }
  }
  const margin = posts ? 0.77 : 0.13;
  const half = Math.min(3.45, Math.max(1.85, (step?.w || 4.25) * 0.5), (r - l) / 2 - margin);
  const offset = clamp(step?.mid || 0, l + half + margin, r - half - margin);
  const gap = Math.min(clear(offset - half - 0.08, offset + half + 0.08) - 0.08, 18);
  const maxLanding = Math.min(clear(l - 0.07, r + 0.07) - 0.1, gap);
  if (maxLanding < 0.57) return;
  const desired = step?.f || (porch ? landing + 2.78 : 3.73);
  const end = Math.min(desired, gap, landing + 4.9);
  landing = clamp(landing, 0.57, Math.min(maxLanding, end));
  if (!porch && !posts) landing = Math.min(maxLanding, step ? clamp(step.h, 1.1, 3.85) : 1.55);
  if (end - landing < 0.73 && landing > 2.35) landing -= 0.85;
  if (landing < 1.9) posts = canopy = false;
  let count = clamp(Math.round((end - landing) / 0.94), 0, 5);
  const maxTop = Math.min(reg.hi - 0.18, 0.46 + 1.17 * band);
  while (count && 0.35 + (count + 1) * 0.528 + 7.04 > maxTop) count--;
  const base = 0.35 + (count + 1) * 0.528,
    top = Math.min(maxTop, Math.max(opt.top, base + 7.31));
  if (top < base + 6.93 || !backed(opt.tris, center, width, top)) return;
  const run = count ? Math.min(1.17, (end - landing) / count) : 0;
  if (count && run < 0.65) return;
  const depth = landing + run * count;
  // Shallow hoods hang from brackets. Full posts require a mapped porch or a site-specific hint.
  if (
    !canopy &&
    hint.porch !== false &&
    old &&
    !porch &&
    band > 8.5 &&
    width > 4.1 &&
    clear(-width / 2 - 0.2, width / 2 + 0.2) > 2.42
  )
    canopy = true;
  let roof = canopy ? (posts ? landing + 0.24 : Math.min(2.12, depth)) : 0;
  if (roof > 0.4 && clear(l - 0.22, r + 0.22) < roof + 0.02) roof = 0;
  if (roof < 1.1) roof = 0;
  const gable =
    !!roof &&
    old &&
    r - l < 12 &&
    maxTop > top + 1.44 &&
    band > 9.45 &&
    hint.roof !== "flat" &&
    (posts || b[4] % 3 === 1 || hint.roof === "gable");
  const cap = Math.min(2.18, maxTop - top - 0.32);
  const leaves = hint.leaves === 2 && width > 5.6 ? 2 : 1;
  return {
    ...opt,
    l,
    r,
    landing,
    half,
    offset,
    count,
    base,
    run,
    depth,
    top,
    roof,
    posts: posts && !!roof,
    gable,
    cap,
    leaves,
    radius: width / 2 + 0.21,
    doorTop: top,
    opening: [center - width / 2 - 0.21, center + width / 2 + 0.21, top],
  };
}

// The result uses the same wall coordinate as houses.js. Omit windows on
// site.reg within site.center ± site.radius up to site.top. Detailed walls
// are blank, so a surveyed stair can place the opening between paint bays.
export function planEntry({
  row,
  faces,
  b,
  streets,
  hint = b.entryHint || {},
  features = b.entryFeatures,
}) {
  if (
    !streets?.paths ||
    !b.box ||
    b[2] !== "BLDG" ||
    b[3].length !== 1 ||
    b[3][0].length !== 1 ||
    hint.entry === false
  )
    return;
  if (["metal", "glass"].includes(b[7]?.[0])) return;
  const [w, s, e, n] = b.box,
    x = (w + e) / 2,
    y = (s + n) / 2,
    ring = b[3][0][0];
  const height = b[6]?.[4] || b[1];
  const limit = features ? 125 : 103;
  const larger = b.homeDetail && b.detailed && features &&
    (features.steps?.length || features.porches?.length);
  if (
    !(height >= 10 && height <= (larger ? 98 : features ? 60 : 52)) ||
    Math.max(e - w, n - s) > (larger ? 190 : limit) ||
    Math.min(e - w, n - s) < 12
  )
    return;
  let area = 0;
  for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2)
    area += ring[j] * ring[i + 1] - ring[j + 1] * ring[i];
  const sqft = Math.abs(area) / 200;
  if (sqft > (larger ? 14000 : features ? 4400 : 3100) || sqft < 250) return;
  const requireGuide = height > 60 || Math.max(e-w,n-s) > limit || sqft > 4400;
  const road = frontage(streets, x, y, b.address);
  if (!road) return;
  const regs = new Map();
  for (const face of faces) {
    const reg = face[2];
    if (!regs.has(reg)) regs.set(reg, []);
    regs.get(reg).push(face);
  }
  const opts = [],
    bays = [];
  const fraction = Array.isArray(hint.entry) ? hint.entry[0] : hint.entry;
  let aMin = Infinity,
    aMax = -Infinity;
  for (let i = 0; i < ring.length; i += 2) {
    const a = (ring[i + 1] / 10 - y) * road.dx - (ring[i] / 10 - x) * road.dy;
    aMin = Math.min(aMin, a);
    aMax = Math.max(aMax, a);
  }
  const target = Number.isFinite(fraction) ? aMin + (aMax - aMin) * clamp(fraction, 0, 1) : null;
  for (const [reg, tris] of regs) {
    const { nx, ny, min, max, hi, lo } = reg,
      W = max - min,
      mid = (min + max) / 2;
    const facing = road.dx * nx + road.dy * ny;
    if (lo > 0.46 || hi < 8.5 || W < 3.15) continue;
    const [px, py] = tris[0][0][0],
      d = nx * px + ny * py;
    if (tris.some(([ps]) => ps.some((p) => Math.abs(nx * p[0] + ny * p[1] - d) > 0.05))) continue;
    const sign = Math.abs(facing) > 0.58 ? Math.sign(facing) : Math.sign(d - nx * x - ny * y) || 1;
    const u = nx * sign,
      v = ny * sign;
    const count = Math.max(1, Math.round(W / 8.3)),
      bay = W / count;
    const shutters = row % 4 === 2 && !["brick", "stucco", "concrete", "stone"].includes(b[7]?.[0]);
    const band =
      reg.band || clamp((hi - 0.6) / Math.max(1, Math.floor(b[7]?.[2] || height / 10)), 8.75, 13.3);
    const midX = d * nx + mid * ny,
      midY = d * ny - mid * nx;
    const wall = { X: midX, Y: midY, u, v, reg, tris, band, sign };
    const edges = b.detailed && Math.abs(facing) > 0.72 && W < 10.6 ? bayEdges(wall, regs) : null;
    if (edges && (midX - x) * road.dx + (midY - y) * road.dy > 4) bays.push({ ...wall, edges });
    if (W < 4.7 || (!features && Math.abs(facing) < 0.73)) continue;
    let width = b.detailed
      ? Math.min(W - 0.52, hint.leaves === 2 ? 6.49 : W > 8.3 ? 5.05 : 4.31)
      : Math.max(4.28, (shutters ? 0.78 : 0.535) * bay + 0.12);
    if (width > 7.55 || (!b.detailed && (band < 7.2 || bay < width + 0.55))) continue;
    const top = b.detailed ? 8.5 : Math.max(8.75, 0.52 + 0.83 * band);
    const centers = [];
    function push(a) {
      const center = clamp(mid - sign * a, min + width * 0.5 + 0.25, max - width * 0.5 - 0.25);
      if (!centers.some((t) => Math.abs(t - center) < 0.08)) centers.push(center);
    }
    if (b.detailed) {
      const { porch, step } = nearbyFeatures(features, wall);
      if (target !== null && Math.abs(facing) > 0.68)
        push((target - (midY - y) * road.dx + (midX - x) * road.dy) / Math.abs(facing));
      for (const p of [...step, ...porch]) push(p.mid);
      push(0);
    }
    for (let i = 0; i < count; i++) centers.push(min + bay * (i + 0.5));
    for (const center of centers) {
      const X = d * nx + center * ny,
        Y = d * ny - center * nx;
      const front = (X - x) * road.dx + (Y - y) * road.dy;
      const side = (Y - y) * road.dx - (X - x) * road.dy;
      if (front < -4 || road.d - front < 5.5) continue;
      const opt = { ...wall, X, Y, center, width, top };
      const evidence = matchEvidence(opt, features);
      if (requireGuide && !opt.step && opt.porch?.kind !== "porches") continue;
      if (evidence === 0 && (Math.abs(facing) < 0.73 || front < 3)) continue;
      if (front < 1.0 && evidence < 13) continue;
      const address = target === null ? -0.43 * Math.abs(side) : 26 - 3.4 * Math.abs(side - target);
      opt.score =
        evidence +
        front -
        20 * (1 - facing * sign) +
        address +
        Math.min(W, 20) * 0.15 -
        (edges ? 29 : 0);
      opts.push(opt);
    }
  }
  opts.sort((a, b) => b.score - a.score);
  for (const opt of opts) {
    const { X, Y, u, v } = opt;
    const inHouse = (d) => inside(ring, 10 * (X + u * d), 10 * (Y + v * d));
    if (!inHouse(-2.5) || inHouse(2.5) || inHouse(6)) continue;
    const site = layout(opt, faces, b, streets, hint);
    if (site) {
      site.bays = bays.filter((t) => t.reg !== site.reg && t.edges.every((e) => e.reg !== site.reg));
      return site;
    }
  }
}

// The wall-local drawing API uses right, up, forward. Every part, including
// railings and number plates, shares a single indexed mesh and one material.
function drawing() {
  const pos = [],
    rgb = [],
    idx = [];
  let frame;
  const color = (c) => {
    if (c?.isColor) return c;
    if (!colors.has(c)) colors.set(c, new T.Color(c));
    return colors.get(c);
  };
  function face(points, paint) {
    const { X, Y, u, v } = frame,
      c = color(paint),
      i = pos.length / 3;
    for (const [a, h, d] of points) {
      pos.push(X + u * d - v * a, h, -Y - v * d - u * a);
      rgb.push(c.r, c.g, c.b);
    }
    idx.push(i, i + 1, i + 2);
    if (points.length === 4) idx.push(i, i + 2, i + 3);
  }
  const faces = [
    [0, 1, 2, 3],
    [5, 4, 7, 6],
    [1, 5, 6, 2],
    [4, 0, 3, 7],
    [3, 2, 6, 7],
    [4, 5, 1, 0],
  ];
  function box(center, w, low, high, back, front, paint, slope = 0, pitch = 0) {
    if (w <= 0 || high <= low || front <= back) return;
    const corners = [];
    for (const d of [front, back])
      for (const h of [low, high]) {
        const x = w / 2;
        for (const a of h === low ? [-x, x] : [x, -x])
          corners.push([center + a, h + slope * (d - back) + pitch * a, d]);
      }
    for (const f of faces)
      face(
        f.map((j) => corners[j]),
        paint,
      );
  }
  function panel(x, w, y, t, z, c) {
    if (w > 0 && t > y)
      face(
        [
          [x - w * 0.5, y, z],
          [x + w * 0.5, y, z],
          [x + w * 0.5, t, z],
          [x - w * 0.5, t, z],
        ],
        c,
      );
  }
  function column(x, z, y, t, r, R, paint, sides = 8) {
    let a, b;
    for (let i = 0; i <= sides; i++) {
      const angle = (i * 2 * Math.PI) / sides,
        dx = Math.sin(angle),
        dz = Math.cos(angle);
      const p = [x + dx * r, y, z + dz * r],
        q = [x + dx * R, t, z + dz * R];
      if (i) face([a, p, q, b], paint);
      a = p;
      b = q;
    }
  }
  function build(group, row) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    const mesh = new T.Mesh(g, finish);
    mesh.name = "Illustrated entry";
    mesh.userData.rows = new Uint32Array(idx.length / 3).fill(row);
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  }
  return {
    box,
    column,
    face,
    panel,
    build,
    color,
    at(site) {
      frame = site;
    },
  };
}

// Small house numerals are drawn directly as strokes to avoid per-address textures.
const strokes = [
  [
    [1, 0],
    [3, 0],
    [4, 1],
    [4, 5],
    [3, 6],
    [1, 6],
    [0, 5],
    [0, 1],
    [1, 0],
  ],
  [
    [0, 5],
    [2, 6],
    [2, 0],
    [0, 0],
    [4, 0],
  ],
  [
    [0, 5],
    [1, 6],
    [3, 6],
    [4, 5],
    [4, 4],
    [0, 0],
    [4, 0],
  ],
  [
    [0, 6],
    [4, 6],
    [2, 3.5],
    [4, 3],
    [4, 1],
    [3, 0],
    [1, 0],
    [0, 1],
  ],
  [
    [3, 0],
    [3, 6],
    [0, 2],
    [4, 2],
  ],
  [
    [4, 6],
    [0, 6],
    [0, 3],
    [3, 3],
    [4, 2],
    [4, 1],
    [3, 0],
    [1, 0],
    [0, 1],
  ],
  [
    [4, 6],
    [2, 6],
    [0, 4],
    [0, 1],
    [1, 0],
    [3, 0],
    [4, 1],
    [4, 2],
    [3, 3],
    [0, 3],
  ],
  [
    [0, 6],
    [4, 6],
    [1, 0],
  ],
  [
    [1, 3],
    [0, 4],
    [0, 5],
    [1, 6],
    [3, 6],
    [4, 5],
    [4, 4],
    [3, 3],
    [1, 3],
    [0, 2],
    [0, 1],
    [1, 0],
    [3, 0],
    [4, 1],
    [4, 2],
    [3, 3],
  ],
  [
    [0, 0],
    [2, 0],
    [4, 2],
    [4, 5],
    [3, 6],
    [1, 6],
    [0, 5],
    [0, 4],
    [1, 3],
    [4, 3],
  ],
];
function numberPlate({ box, face }, value, h) {
  const half = (value.length * 0.28 + 0.29) * 0.5;
  box(0, 2 * half, h - 0.21, h + 0.21, 0.27, 0.365, 0x35413e);
  box(0, 2 * half - 0.055, h - 0.18, h + 0.18, 0.35, 0.376, 0xf8f0d9);
  for (let i = 0; i < value.length; i++) {
    const line = strokes[value[i]],
      x = (i - (value.length - 1) * 0.5) * 0.28 - 0.09;
    for (let j = 1; j < line.length; j++) {
      const [a, b] = line[j - 1],
        [c, d] = line[j],
        size = 0.018 / Math.hypot(c - a, d - b);
      const sx = (c - a) * size,
        sy = (d - b) * size;
      const X = x + 0.045 * a,
        Y = h - 0.13 + 0.044 * b,
        U = x + 0.045 * c,
        V = h - 0.13 + 0.044 * d;
      face(
        [
          [X - sx + sy, Y - sy - sx, 0.379],
          [U + sx + sy, V + sy - sx, 0.379],
          [U + sx - sy, V + sy + sx, 0.379],
          [X - sx - sy, Y - sy + sx, 0.379],
        ],
        0x273732,
      );
    }
  }
}

function doorway(g, site, b, row, palette) {
  const { box, panel } = g,
    { base, top, width, leaves } = site;
  const { trim, shadow, wood, woodLo, woodHi, iron, stone } = palette;
  const head = Math.min(top - 0.34, base + 7.12),
    doorWidth = leaves === 2 ? Math.min(5.87, width - 0.76) : 3.22;
  const half = width / 2;
  box(0, width, -0.28, top, -0.07, 0.135, trim);
  box(0, doorWidth + 0.21, base, head, 0.13, 0.191, shadow);
  for (let j = 0; j < leaves; j++) {
    const w = doorWidth / leaves - 0.045,
      x = ((j - (leaves - 1) / 2) * doorWidth) / leaves;
    box(x, w, base + 0.035, head - 0.09, 0.18, 0.242, wood);
    for (const side of [-1, 1]) {
      const p = x + side * w * 0.19;
      panel(p, w * 0.31, base + 0.4, base + 2.93, 0.25, woodLo);
      panel(p, w * 0.31 - 0.09, base + 0.46, base + 2.88, 0.259, woodHi);
      panel(p, w * 0.31 - 0.18, base + 0.53, base + 2.8, 0.263, wood);
    }
    const low = base + 3.26;
    panel(x, w * 0.76, low - 0.1, head - 0.48, 0.246, woodLo);
    panel(x, w * 0.7, low, head - 0.59, 0.253, 0x324451);
    panel(x, w * 0.7, head - 1.69, head - 0.59, 0.257, 0x536978);
    if (row % 3 !== 1)
      for (const f of [-0.12, 0.12]) panel(x + f * w, 0.056, low, head - 0.59, 0.268, trim);
    panel(x, w * 0.7, head - 1.72, head - 1.66, 0.272, trim);
    const k = x + (j === 1 ? -1 : 1) * w * 0.4;
    box(k, 0.145, base + 2.78, base + 3.35, 0.24, 0.3, 0xae8248);
    box(k, 0.17, base + 2.96, base + 3.15, 0.296, 0.422, 0xe5c078);
    if (row % 3 === 0) box(x, 0.83, base + 2.93, base + 3.075, 0.241, 0.305, 0xc99859);
  }
  if (top - head > 1.04) {
    panel(0, doorWidth, head + 0.1, top - 0.32, 0.15, 0x3f515d);
    for (const x of [-0.25, 0, 0.25]) panel(x * doorWidth, 0.05, head + 0.1, top - 0.32, 0.162, trim);
    if (top - head > 2.46)
      panel(0, doorWidth, (head + top) / 2 - 0.14, (head + top) / 2 - 0.08, 0.165, trim);
  }
  for (const side of [-1, 1]) {
    const x = side * (half - 0.16),
      gap = (width - doorWidth) / 2;
    box(x, 0.29, base, top - 0.2, 0.13, 0.29, trim);
    box(x, 0.34, base, base + 0.47, 0.125, 0.33, trim);
    box(x, 0.36, head - 0.15, head + 0.1, 0.115, 0.34, trim);
    if (gap > 1.04) {
      const mid = (side * (half + doorWidth / 2 - 0.18)) / 2;
      panel(mid, gap - 0.57, base + 2.91, head - 0.36, 0.143, 0x364959);
      for (const y of [base + 4.28, head - 1.54]) panel(mid, gap - 0.57, y, y + 0.055, 0.154, trim);
    }
  }
  const number = /^([1-9]\d{0,3})\s+[\p{L}]/u.exec(b.address || "")?.[1];
  const verified = number && b[5]?.length === 1 && b[5][0][1] > 99.5 && b.residential === true;
  box(0, width + 0.2, top - 0.285, top - 0.2, 0.125, 0.375, shadow);
  box(0, width + 0.28, top - 0.205, top, 0.09, 0.49, trim);
  box(0, width + 0.18, base - 0.075, base + 0.054, -0.06, 0.445, stone);
  if (verified) {
    const h = top - head > 0.98 ? head - 0.31 : top - 0.53;
    box(0, 1.52, h - 0.26, h + 0.26, 0.13, 0.28, trim);
    numberPlate(g, number, h);
  }
  if (width > 4.87 && leaves === 1) {
    for (const side of [-1, 1]) {
      const x = side * (half - 0.165);
      box(x, 0.29, base + 5.1, base + 6.12, 0.275, 0.42, iron);
      box(x, 0.36, base + 5.29, base + 5.92, 0.38, 0.65, 0xf6dca3);
      box(x, 0.44, base + 5.88, base + 6.02, 0.32, 0.71, iron);
      box(x, 0.42, base + 5.22, base + 5.31, 0.34, 0.69, iron);
      for (const d of [-0.15, 0.15]) panel(x + d, 0.044, base + 5.27, base + 5.94, 0.656, iron);
    }
  }
}

function stoop(g, site, row, p) {
  const { box } = g,
    { l, r, landing, half, offset, count, run, base, depth, posts } = site;
  const { trim, stone, iron, shadow, deck } = p;
  const width = r - l,
    mid = (r + l) / 2;
  box(mid, width - 0.11, -0.28, base - 0.25, -0.06, landing - 0.07, posts ? 0x786555 : 0x8d867d);
  box(mid, width + 0.07, base - 0.27, base - 0.095, -0.055, landing + 0.03, deck);
  box(mid, width + 0.1, base - 0.1, base, -0.05, landing + 0.054, posts ? 0xa6927c : stone);
  if (posts)
    for (let j = 0; j < Math.floor(landing / 0.45); j++) {
      const d = landing - 0.11 - 0.45 * j;
      box(mid, width - 0.065, base, base + 0.012, d - 0.014, d + 0.012, deck);
    }
  for (let i = 0; i < count; i++) {
    const low = landing + i * run,
      t = low + run,
      h = base - (i + 1) * 0.528;
    box(offset, 2 * half, -0.28, h - 0.1, low - 0.07, t, posts ? deck : 0x88837c);
    box(offset, 2 * half + 0.08, h - 0.11, h, low - 0.015, t + 0.051, posts ? 0xb8a28b : stone);
    box(offset, 2 * half - 0.03, h - 0.18, h - 0.108, t, t + 0.012, shadow);
  }
  if (!count) return;
  const color = posts && row % 3 !== 1 ? trim : iron;
  const weight = color === trim ? 0.145 : 0.093;
  if (count >= 2)
    for (const side of [-1, 1]) {
      const a = offset + side * (half - 0.117);
      const end = depth - 0.086,
        start = landing - 0.086;
      for (let j = 0; j <= count; j++) {
        const h = base - j * 0.528,
          d = start + j * run;
        const w = j === 0 || j === count ? weight * 1.42 : weight;
        box(a, w, h - 0.02, h + 2.91, d - w * 0.5, d + w * 0.5, color);
        if (j === 0 || j === count)
          box(a, w + 0.067, h + 2.84, h + 3.02, d - w * 0.5 - 0.038, d + w * 0.5 + 0.038, color);
      }
      box(a, weight + 0.057, base + 2.85, base + 2.99, start, end + 0.06, color, -0.528 / run);
      if (width < 2 * half + 0.9) box(a, weight + 0.057, base + 2.85, base + 2.99, 0.12, start, color);
    }
  // Guard the landing, leaving the entire stair opening clear.
  function rail(a, c, d, along = false) {
    const len = c - a;
    if (len < 0.55) return;
    const w = color === trim ? 0.121 : 0.072;
    function piece(mid, span, lo, hi, t) {
      if (along) box(d, t, base + lo, base + hi, mid - span / 2, mid + span / 2, color);
      else box(mid, span, base + lo, base + hi, d - t / 2, d + t / 2, color);
    }
    for (const h of [0.31, 2.78]) piece((a + c) * 0.5, len, h, h + 0.15, w + 0.083);
    const n = Math.floor(len / 0.51);
    for (let i = 1; i <= n; i++) piece(a + (len * i) / (n + 1), w, 0.43, 2.81, w);
    for (const j of [a, c]) piece(j, 0.155, 0, 2.98, 0.16);
  }
  if (base > 1.45 || posts) {
    rail(l + 0.16, offset - half + 0.09, landing - 0.115);
    rail(offset + half - 0.09, r - 0.16, landing - 0.115);
    if (width >= 2 * half + 0.9)
      for (const x of [l + 0.16, r - 0.16]) rail(0.1, landing - 0.115, x, true);
  }
}

function canopy(g, site, b, row, p) {
  const { roof, posts, l, r, top, landing, offset, half, base, gable, cap } = site;
  if (!roof) return;
  const { box, column, face } = g,
    { trim, shadow, slate } = p;
  const width = r - l + 0.37,
    mid = (l + r) * 0.5,
    beam = top - 0.2;
  if (posts) {
    const z = landing - 0.31;
    const columns = Math.max(2, 1 + Math.ceil((width - 0.8) / 9.25));
    for (let i = 0; i < columns; i++) {
      const x = l + 0.34 + ((r - l - 0.68) * i) / (columns - 1);
      if (i > 0 && i < columns - 1 && Math.abs(x - offset) < half + 0.36) continue;
      if (Math.abs(x - offset) < half + 0.18) continue;
      box(x, 0.64, base, base + 0.97, z - 0.32, z + 0.32, trim);
      box(x, 0.73, base + 0.92, base + 1.04, z - 0.35, z + 0.35, trim);
      if (row % 3 === 0 || /CONTEMPORARY|STACK/.test(b[7]?.[1]))
        box(x, 0.47, base + 1, beam, z - 0.235, z + 0.235, trim);
      else column(x, z, base + 1, beam, 0.285, 0.221, trim);
      box(x, 0.57, beam - 0.45, beam - 0.19, z - 0.285, z + 0.285, trim);
      box(x, 0.83, beam - 0.21, beam + 0.1, z - 0.415, z + 0.415, trim);
    }
  } else
    for (const x of [l + 0.23, r - 0.23]) {
      box(x, 0.19, beam - 1.45, beam, -0.025, 0.29, trim);
      box(x, 0.175, beam - 1.305, beam - 1.087, 0.24, roof - 0.21, trim, 1.22 / (roof - 0.45));
    }
  box(mid, width - 0.24, beam - 0.07, beam + 0.1, 0.045, roof - 0.11, 0xc9bca5);
  box(mid, width - 0.04, beam + 0.06, beam + 0.32, 0.02, roof - 0.058, trim);
  box(mid, width + 0.015, beam + 0.32, beam + 0.41, 0.01, roof, shadow);
  if (gable) {
    const level = beam + 0.39;
    const a = mid - width * 0.5,
      c = mid + width * 0.5;
    face(
      [
        [a, level, roof - 0.092],
        [c, level, roof - 0.092],
        [mid, level + cap, roof - 0.092],
      ],
      trim,
    );
    for (const j of [-1, 1]) {
      const slope = (-j * 2 * cap) / width,
        x = mid + j * width * 0.25;
      box(
        x,
        width * 0.5 + 0.045,
        level + cap * 0.5 - 0.025,
        level + cap * 0.5 + 0.12,
        -0.02,
        roof,
        slate,
        0,
        slope,
      );
      box(
        x,
        width * 0.5,
        level + cap * 0.5 - 0.2,
        level + cap * 0.5 - 0.022,
        roof - 0.155,
        roof,
        trim,
        0,
        slope,
      );
    }
    box(mid, width, level - 0.1, level + 0.045, roof - 0.136, roof, trim);
  } else {
    box(mid, width + 0.045, beam + 0.41, beam + 0.53, 0.01, roof, slate);
    box(mid, width + 0.02, beam + 0.26, beam + 0.35, roof - 0.12, roof - 0.015, trim);
  }
}

function bayTrim(g, site, p) {
  for (const bay of site.bays) {
    g.at(bay);
    const width = bay.reg.max - bay.reg.min;
    const y = Math.min(bay.reg.cut || bay.reg.hi, ...bay.edges.map((e) => e.reg.cut || e.reg.hi));
    if (y < 10) continue;
    const [, right] = bay.edges,
      [left] = bay.edges;
    const points = [left.q, [-width / 2, 0], [width / 2, 0], right.q];
    for (const [x, z] of points.slice(1, -1))
      g.box(x, 0.17, 0.37, y - 0.16, z - 0.08, z + 0.14, p.trim);
    for (let i = 1; i < 4; i++) {
      const [a, d] = points[i - 1],
        [b, e] = points[i];
      const len = Math.hypot(b - a, e - d),
        dx = (d - e) / len,
        dz = (b - a) / len;
      for (const [h, t, thick, col] of [
        [y - 0.5, y - 0.28, 0.19, p.trim],
        [y - 0.28, y - 0.2, 0.22, p.shadow],
        [y - 0.2, y - 0.033, 0.31, p.trim],
        [1.64, 1.81, 0.17, p.trim],
      ]) {
        const l = [a + dx * thick, h, d + dz * thick],
          r = [b + dx * thick, h, e + dz * thick];
        const L = [l[0], t, l[2]],
          R = [r[0], t, r[2]];
        g.face([l, r, R, L], col);
        g.face([L, R, [b, t, e], [a, t, d]], col);
        g.face([[a, h, d], [b, h, e], r, l], col);
        g.face([[a, h, d], l, L, [a, t, d]], col);
        g.face([r, [b, h, e], [b, t, e], R], col);
      }
    }
  }
}

function paint(value, fallback) {
  if (Number.isInteger(value) && value >= 0 && value <= 0xffffff) return value;
  if (typeof value === "string" && /^#?[0-9a-f]{6}$/i.test(value))
    return Number.parseInt(value.replace("#", ""), 16);
  return fallback;
}

export function addEntry({
  row,
  faces,
  b,
  group,
  streets,
  hint = b.entryHint || {},
  features = b.entryFeatures,
  site,
}) {
  site = site || planEntry({ row, faces, b, streets, hint, features });
  if (!site) return;
  const g = drawing(),
    wood = paint(hint.door, doors[row % doors.length]);
  const p = {
    wood,
    trim: paint(hint.trim, 0xf4eedf),
    iron: 0x364243,
    shadow: 0x514b45,
    slate: 0x4b5257,
    deck: row % 2 ? 0x6f5748 : 0x827062,
    stone: 0xbcb6ab,
    woodHi: g.color(wood).clone().multiplyScalar(1.21),
    woodLo: g.color(wood).clone().multiplyScalar(0.45),
  };
  g.at(site);
  doorway(g, site, b, row, p);
  stoop(g, site, row, p);
  canopy(g, site, b, row, p);
  bayTrim(g, site, p);
  return g.build(group, row);
}

// Storefronts can abut a sidewalk. Keep awnings clear of the road surface
// and check the full width against intersecting walls, as for a stoop.
const roadOnly = new WeakMap();
export function shopClearance(streets, faces, site, half) {
  if (!roadOnly.has(streets)) roadOnly.set(streets, { roads: streets.roads, islands: streets.islands });
  return clearance(site, faces, roadOnly.get(streets))(-half, half);
}
export { frontage as streetDirection, backed as wallSupports };
