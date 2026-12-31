// navigation.js: street-walk navigation for the Open Cambridge 3D atlas.
// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Open Cambridge contributors
//
// Input:  paths = [[streetName, [x,y,x,y,...], majorRoad, fromNode, toNode], ...]
//         coordinates are integer tenths of a US foot (local east/north plane).
// Output: every public value is in FEET.
//   pos = { i, d, dir }  i = original path index, d = feet from the path's first
//   vertex (independent of travel direction), dir = 1 (toward last vertex) or -1.
//
// Connectivity comes only from shared node ids at path endpoints whose
// coordinates agree. Geometry never joins roads, so bridges, overpasses and
// near-misses stay separate. Zero-length paths and segments are ignored.

const DEG = 180 / Math.PI;

export function createNavigator(paths, options = {}) {
  if (!Array.isArray(paths)) throw new TypeError("paths must be an array");
  const nodeTol = options.nodeTolerance ?? 1; // ft: max endpoint gap for a shared node id
  const look = options.headingLookahead ?? 30; // ft: distance used to measure headings at nodes
  const uTurn = options.uTurnDegrees ?? 150; // turns sharper than this are never taken
  const nameBias = options.sameStreetBias ?? 60; // degrees of deviation a same-street choice can win by
  const maxHops = options.maxHops ?? 10000;

  const n = paths.length;
  const XY = new Array(n),
    CUM = new Array(n),
    NAME = new Array(n),
    KEY = new Array(n);
  const LEN = new Float64Array(n),
    MAJOR = new Uint8Array(n);
  const FIRST = new Int32Array(n),
    LAST = new Int32Array(n); // first/last segment with length > 0
  let x0 = Infinity,
    y0 = Infinity,
    x1 = -Infinity,
    y1 = -Infinity;

  for (let i = 0; i < n; i++) {
    const p = Array.isArray(paths[i]) ? paths[i] : [];
    const c = p[1];
    NAME[i] = p[0] == null ? "" : String(p[0]);
    KEY[i] = NAME[i].trim().toLowerCase();
    MAJOR[i] = p[2] ? 1 : 0;
    let m = c && typeof c.length === "number" ? c.length >> 1 : 0;
    const xy = new Float64Array(m * 2);
    for (let k = 0; k < m * 2; k++) {
      const v = +c[k];
      if (!Number.isFinite(v)) {
        m = 0;
        break;
      }
      xy[k] = v / 10;
    }
    const cum = new Float64Array(Math.max(m, 1));
    let f = -1,
      l = -1;
    for (let k = 1; k < m; k++) {
      const s = Math.hypot(xy[2 * k] - xy[2 * k - 2], xy[2 * k + 1] - xy[2 * k - 1]);
      cum[k] = cum[k - 1] + s;
      if (s > 0) {
        if (f < 0) f = k - 1;
        l = k - 1;
      }
    }
    XY[i] = m ? xy : new Float64Array(0);
    CUM[i] = cum;
    LEN[i] = m ? cum[m - 1] : 0;
    FIRST[i] = f;
    LAST[i] = l;
    if (LEN[i] > 0)
      for (let k = 0; k < m; k++) {
        const x = xy[2 * k],
          y = xy[2 * k + 1];
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
  }

  // ---- geometry helpers -------------------------------------------------
  function seg(i, d, dir) {
    // index of the positive-length segment that carries travel at d
    const c = CUM[i],
      m = XY[i].length >> 1;
    let lo = 0,
      hi = m - 1;
    if (dir > 0) {
      // last k with c[k] <= d
      while (lo < hi) {
        const mid = (lo + hi + 1) >> 1;
        if (c[mid] <= d) lo = mid;
        else hi = mid - 1;
      }
      return lo > LAST[i] ? LAST[i] : lo;
    }
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (c[mid] >= d) hi = mid;
      else lo = mid + 1;
    } // first k with c[k] >= d
    return lo - 1 < FIRST[i] ? FIRST[i] : lo - 1;
  }
  function point(i, d, out) {
    const k = seg(i, d, 1),
      c = CUM[i],
      xy = XY[i];
    const t = (d - c[k]) / (c[k + 1] - c[k]);
    out[0] = xy[2 * k] + t * (xy[2 * k + 2] - xy[2 * k]);
    out[1] = xy[2 * k + 1] + t * (xy[2 * k + 3] - xy[2 * k + 1]);
    return out;
  }

  // ---- nodes: group endpoints by node id (or exact coordinates when id missing)
  // end id e = 2*i + (0 start | 1 end). OUT holds the unit heading leaving the node along that end.
  const NODE = new Int32Array(2 * n).fill(-1);
  const OUT = new Float64Array(4 * n);
  const groups = [];
  {
    const byKey = new Map(),
      a = [0, 0],
      b = [0, 0];
    for (let i = 0; i < n; i++) {
      if (!(LEN[i] > 0)) continue;
      const p = paths[i],
        c = p[1],
        m = XY[i].length >> 1;
      for (let e = 0; e < 2; e++) {
        const id = p[3 + e];
        const ex = XY[i][e ? 2 * m - 2 : 0],
          ey = XY[i][e ? 2 * m - 1 : 1];
        const key =
          id == null || id === "" ? "p" + c[e ? 2 * m - 2 : 0] + "," + c[e ? 2 * m - 1 : 1] : "n" + id;
        let g = byKey.get(key);
        if (g === undefined) {
          g = groups.length;
          groups.push({ x: ex, y: ey, ends: [] });
          byKey.set(key, g);
        }
        if (Math.hypot(groups[g].x - ex, groups[g].y - ey) > nodeTol) continue; // bad id: leave unjoined
        groups[g].ends.push(2 * i + e);
        NODE[2 * i + e] = g;
        const L = Math.min(look, LEN[i]);
        point(i, e ? LEN[i] : 0, a);
        point(i, e ? LEN[i] - L : L, b);
        const h = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        OUT[4 * i + 2 * e] = (b[0] - a[0]) / h;
        OUT[4 * i + 2 * e + 1] = (b[1] - a[1]) / h;
      }
    }
  }

  // signed degrees from heading (hx,hy) to (ox,oy); positive = right (clockwise)
  const angle = (hx, hy, ox, oy) => -Math.atan2(hx * oy - hy * ox, hx * ox + hy * oy) * DEG;

  // Onward branches at end e of path i, excluding the way we came.
  function options_(i, e, includeSharpBranches = false) {
    const g = NODE[2 * i + e];
    if (g < 0) return [];
    const hx = -OUT[4 * i + 2 * e],
      hy = -OUT[4 * i + 2 * e + 1];
    const res = [];
    for (const end of groups[g].ends) {
      if (end === 2 * i + e) continue;
      const j = end >> 1,
        f = end & 1;
      const a = angle(hx, hy, OUT[2 * end], OUT[2 * end + 1]);
      if (!includeSharpBranches && Math.abs(a) > uTurn) continue;
      res.push({ i: j, d: f ? LEN[j] : 0, dir: f ? -1 : 1, angle: a });
    }
    return res;
  }
  function pick(i, e) {
    let best = null,
      bs = Infinity;
    for (const o of options_(i, e)) {
      let s = Math.abs(o.angle);
      if (!(KEY[i] && KEY[o.i] === KEY[i])) s += nameBias;
      if (MAJOR[o.i] !== MAJOR[i]) s += 5;
      if (s < bs) {
        bs = s;
        best = o;
      }
    }
    return best;
  }

  function norm(pos) {
    const i = pos && pos.i;
    if (!Number.isInteger(i) || i < 0 || i >= n) throw new RangeError("bad path index: " + i);
    let d = +pos.d;
    if (!(d > 0)) d = 0;
    if (d > LEN[i]) d = LEN[i];
    return { i, d, dir: pos.dir < 0 ? -1 : 1 };
  }

  // ---- spatial grid over segments --------------------------------------
  let cell = options.cellSize ?? 200;
  const W = () => Math.floor((x1 - x0) / cell) + 1,
    H = () => Math.floor((y1 - y0) / cell) + 1;
  if (x0 !== Infinity) while (W() * H() > 4e6) cell *= 2;
  const gw = x0 === Infinity ? 0 : W(),
    gh = x0 === Infinity ? 0 : H();
  const grid = new Array(gw * gh);
  for (let i = 0; i < n; i++) {
    if (!(LEN[i] > 0)) continue;
    const xy = XY[i],
      c = CUM[i];
    for (let k = FIRST[i]; k <= LAST[i]; k++) {
      if (c[k + 1] === c[k]) continue;
      const ax = xy[2 * k],
        ay = xy[2 * k + 1],
        bx = xy[2 * k + 2],
        by = xy[2 * k + 3];
      const cx0 = Math.floor((Math.min(ax, bx) - x0) / cell),
        cx1 = Math.floor((Math.max(ax, bx) - x0) / cell);
      const cy0 = Math.floor((Math.min(ay, by) - y0) / cell),
        cy1 = Math.floor((Math.max(ay, by) - y0) / cell);
      for (let cx = cx0; cx <= cx1; cx++)
        for (let cy = cy0; cy <= cy1; cy++) {
          const id = cy * gw + cx;
          (grid[id] || (grid[id] = [])).push(i, k);
        }
    }
  }

  function nearest(x, y, opt = {}) {
    if (!gw || !Number.isFinite(x) || !Number.isFinite(y)) return null;
    const maxDist = opt.maxDist ?? Infinity;
    const qx = Math.floor((x - x0) / cell),
      qy = Math.floor((y - y0) / cell);
    const rMax = Math.max(Math.abs(qx), Math.abs(qx - gw + 1), Math.abs(qy), Math.abs(qy - gh + 1));
    let best = Infinity,
      bi = -1,
      bd = 0,
      bk = 0;
    const visit = (cx, cy) => {
      if (cx < 0 || cy < 0 || cx >= gw || cy >= gh) return;
      const list = grid[cy * gw + cx];
      if (!list) return;
      for (let t = 0; t < list.length; t += 2) {
        const i = list[t],
          k = list[t + 1],
          xy = XY[i];
        const ax = xy[2 * k],
          ay = xy[2 * k + 1],
          ux = xy[2 * k + 2] - ax,
          uy = xy[2 * k + 3] - ay;
        const L2 = ux * ux + uy * uy;
        let s = ((x - ax) * ux + (y - ay) * uy) / L2;
        s = s < 0 ? 0 : s > 1 ? 1 : s;
        const dd = Math.hypot(ax + s * ux - x, ay + s * uy - y);
        if (dd < best || (dd === best && i < bi)) {
          best = dd;
          bi = i;
          bk = k;
          bd = CUM[i][k] + s * (CUM[i][k + 1] - CUM[i][k]);
        }
      }
    };
    for (let r = 0; r <= rMax; r++) {
      if (r === 0) visit(qx, qy);
      else
        for (let t = -r; t <= r; t++) {
          visit(qx + t, qy - r);
          visit(qx + t, qy + r);
          if (t > -r && t < r) {
            visit(qx - r, qy + t);
            visit(qx + r, qy + t);
          }
        }
      if (best <= r * cell || r * cell > maxDist) break;
    }
    if (bi < 0 || best > maxDist) return null;
    let dir = 1;
    if (opt.dx != null || opt.dy != null) {
      const xy = XY[bi];
      dir =
        (xy[2 * bk + 2] - xy[2 * bk]) * (opt.dx || 0) +
          (xy[2 * bk + 3] - xy[2 * bk + 1]) * (opt.dy || 0) <
        0
          ? -1
          : 1;
    }
    return { i: bi, d: bd, dir, dist: best };
  }

  function sample(pos) {
    const { i, d, dir } = norm(pos),
      xy = XY[i];
    if (!(LEN[i] > 0))
      return { x: xy.length ? xy[0] : NaN, y: xy.length ? xy[1] : NaN, dx: 0, dy: 0, name: NAME[i] };
    const k = seg(i, d, dir),
      c = CUM[i],
      s = c[k + 1] - c[k],
      t = (d - c[k]) / s;
    const ux = xy[2 * k + 2] - xy[2 * k],
      uy = xy[2 * k + 3] - xy[2 * k + 1];
    return {
      x: xy[2 * k] + t * ux,
      y: xy[2 * k + 1] + t * uy,
      dx: (dir * ux) / s,
      dy: (dir * uy) / s,
      name: NAME[i],
    };
  }

  function advance(pos, feet) {
    let { i, d, dir } = norm(pos);
    feet = +feet;
    if (!feet || !(LEN[i] > 0)) return { i, d, dir };
    if (feet < 0) {
      const r = advance({ i, d, dir: -dir }, -feet);
      return { i: r.i, d: r.d, dir: -r.dir };
    }
    let rem = feet;
    for (let hops = 0; ; hops++) {
      const room = dir > 0 ? LEN[i] - d : d;
      if (rem <= room) {
        d += dir * rem;
        return { i, d: d < 0 ? 0 : d > LEN[i] ? LEN[i] : d, dir };
      }
      rem -= room;
      d = dir > 0 ? LEN[i] : 0;
      const nx = hops < maxHops ? pick(i, dir > 0 ? 1 : 0) : null;
      if (!nx) return { i, d, dir }; // dead end: clamp
      i = nx.i;
      d = nx.d;
      dir = nx.dir;
    }
  }

  // Look past intermediate junctions along the same path that advance() would
  // follow. Map labels can see sharp branches without taking them.
  function junctions(pos, { maxAhead = 5280, limit = 3, includeSharpBranches = false } = {}) {
    let { i, d, dir } = norm(pos);
    const result = [], visited = new Set();
    if (!(LEN[i] > 0)) return result;
    let distance = 0;
    for (let hops = 0; hops < maxHops && result.length < limit; hops++) {
      distance += dir > 0 ? LEN[i] - d : d;
      const end = dir > 0 ? 1 : 0;
      if (distance > maxAhead || visited.has(2 * i + end)) break;
      visited.add(2 * i + end);
      const choices = options_(i, end, includeSharpBranches);
      if (!choices.length) break;
      if (choices.length > 1) {
        result.push(choices.slice().sort((a, b) => a.angle - b.angle).map((o) => ({
          pos: { i: o.i, d: o.d, dir: o.dir },
          name: NAME[o.i],
          angle: Math.round(o.angle * 10) / 10 + 0,
          major: !!MAJOR[o.i],
          distance,
        })));
      }
      const next = choices.length === 1 && !includeSharpBranches ? choices[0] : pick(i, end);
      if (!next) break;
      ({ i, d, dir } = next);
    }
    return result;
  }

  function turns(pos, { maxAhead = 600 } = {}) {
    return junctions(pos, { maxAhead, limit: 1 })[0] ?? [];
  }

  return { nearest, sample, advance, turns, junctions };
}
