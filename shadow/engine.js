/* Plain JS, shared unchanged by browser, computation worker and node:test. */
function shadowEngine() {
  'use strict';
  const rad = Math.PI / 180,
    sin = Math.sin,
    cos = Math.cos,
    atan = Math.atan,
    tan = Math.tan;
  // NAD83 / Massachusetts Mainland (ftUS), inverse ellipsoidal Lambert conformal conic.
  const a = 6378137,
    f = 1 / 298.257222101,
    e = Math.sqrt(f * (2 - f));
  const m = (p) => cos(p) / Math.sqrt(1 - e * e * sin(p) ** 2);
  const t = (p) => tan(Math.PI / 4 - p / 2) / ((1 - e * sin(p)) / (1 + e * sin(p))) ** (e / 2);
  const p1 = 41.71666666666667 * rad,
    p2 = 42.68333333333333 * rad;
  const n = Math.log(m(p1) / m(p2)) / Math.log(t(p1) / t(p2)),
    F = m(p1) / (n * t(p1) ** n);
  const rho0 = a * F * t(41 * rad) ** n;
  function location(x, y) {
    const dx = (x * 1200) / 3937 - 200000,
      dy = rho0 - ((y * 1200) / 3937 - 750000);
    const rho = Math.hypot(dx, dy),
      theta = Math.atan2(dx, dy);
    const T = (rho / (a * F)) ** (1 / n);
    let p = 0;
    for (let i = 0; i < 8; i++)
      p = Math.PI / 2 - 2 * atan(T * ((1 - e * sin(p)) / (1 + e * sin(p))) ** (e / 2));
    return {
      lat: p / rad,
      lon: theta / n / rad - 71.5,
      convergence: theta / rad,
      scale: (n * rho) / (a * m(p)),
    };
  }
  // The study uses the Cambridge civil dates containing the four astronomical events.
  const dates = ['2026-03-20', '2026-06-21', '2026-09-22', '2026-12-21'];
  function sun(loc, date, minute) {
    if (!dates.includes(date)) throw Error('Unsupported study date');
    const utc = minute + (date === dates[3] ? 300 : 240);
    const jd = Date.parse(date + 'T00:00:00Z') / 86400000 + 2440587.5 + utc / 1440;
    const T = (jd - 2451545) / 36525;
    const L = ((280.46646 + T * (36000.76983 + T * 0.0003032)) % 360) * rad;
    const M = (357.52911 + T * (35999.05029 - T * 0.0001537)) * rad;
    const E = 0.016708634 - T * (0.000042037 + 0.0000001267 * T);
    const C =
      sin(M) * (1.914602 - T * (0.004817 + 0.000014 * T)) +
      sin(2 * M) * (0.019993 - 0.000101 * T) +
      sin(3 * M) * 0.000289;
    const omega = (125.04 - 1934.136 * T) * rad;
    const lambda = L + (C - 0.00569 - 0.00478 * sin(omega)) * rad;
    const eps =
      (23 +
        (26 + (21.448 - T * (46.815 + T * (0.00059 - T * 0.001813))) / 60) / 60 +
        0.00256 * cos(omega)) *
      rad;
    const dec = Math.asin(sin(eps) * sin(lambda)),
      y = tan(eps / 2) ** 2;
    const eq =
      (y * sin(2 * L) -
        2 * E * sin(M) +
        4 * E * y * sin(M) * cos(2 * L) -
        0.5 * y * y * sin(4 * L) -
        1.25 * E * E * sin(2 * M)) /
      rad;
    const H = (utc / 4 + loc.lon + eq - 180) * rad,
      p = loc.lat * rad;
    const alt = Math.asin(sin(p) * sin(dec) + cos(p) * cos(dec) * cos(H));
    const azimuth = (Math.atan2(sin(H), cos(H) * sin(p) - tan(dec) * cos(p)) / rad + 180) % 360;
    const gridAzimuth = azimuth - loc.convergence,
      g = gridAzimuth * rad;
    const x = sin(g),
      b = cos(g),
      slope = tan(alt) / loc.scale;
    return {
      altitude: alt / rad,
      azimuth,
      gridAzimuth,
      minute,
      x,
      y: b,
      slope,
      dx: alt > 0 ? -x / slope : 0,
      dy: alt > 0 ? -b / slope : 0,
    };
  }
  function bounds(polys) {
    let l = Infinity,
      b = Infinity,
      r = -Infinity,
      t = -Infinity;
    for (const poly of polys)
      for (const ring of poly)
        for (let i = 0; i < ring.length; i += 2) {
          l = Math.min(l, ring[i]);
          r = Math.max(r, ring[i]);
          b = Math.min(b, ring[i + 1]);
          t = Math.max(t, ring[i + 1]);
        }
    return { l, b, r, t };
  }
  const union = (u, v) => ({
    l: Math.min(u.l, v.l),
    r: Math.max(u.r, v.r),
    b: Math.min(u.b, v.b),
    t: Math.max(u.t, v.t),
  });
  const intersects = (u, v) => u.r >= v.l && u.t >= v.b && u.l <= v.r && u.b <= v.t;
  const center = (q) => [(q.l + q.r) / 2, (q.b + q.t) / 2];
  function inRing(x, y, r) {
    let c = false;
    for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2)
      if (
        r[i + 1] > y !== r[j + 1] > y &&
        x < ((r[j] - r[i]) * (y - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]
      )
        c = !c;
    return c;
  }
  function inside(x, y, polys) {
    return polys.some((poly) => inRing(x, y, poly[0]) && !poly.slice(1).some((r) => inRing(x, y, r)));
  }
  function area(polys) {
    return polys.reduce(
      (s, p) =>
        p.reduce((a, r, k) => {
          let z = 0;
          for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2)
            z += (r[j] - r[0]) * (r[i + 1] - r[1]) - (r[i] - r[0]) * (r[j + 1] - r[1]);
          return a + (k ? -1 : 1) * Math.abs(z / 2);
        }, s),
      0,
    );
  }
  // Reject crossed, retraced, degenerate and unreasonably large digitized outlines.
  function valid(r) {
    if (
      !Array.isArray(r) ||
      r.length < 6 ||
      r.length % 2 ||
      r.length > 1024 ||
      !r.every(Number.isFinite)
    )
      return false;
    let q = bounds([[r]]);
    if (area([[r]]) < 1 || q.r - q.l > 6000 || q.t - q.b > 6000) return false;
    const s = r.concat(r[0], r[1], r[2], r[3]);
    const side = (i, j) =>
      (s[i + 2] - s[i]) * (s[j + 1] - s[i + 1]) - (s[i + 3] - s[i + 1]) * (s[j] - s[i]);
    const outside = (i, j) => Math.max(s[i], s[i + 2]) < Math.min(s[j], s[j + 2]);
    for (let i = 0; i < r.length; i += 2) {
      if (Math.hypot(s[i + 2] - s[i], s[i + 3] - s[i + 1]) < 0.01) return false;
      if (
        Math.abs(side(i, i + 4)) < 1e-8 &&
        (s[i] - s[i + 2]) * (s[i + 4] - s[i + 2]) + (s[i + 1] - s[i + 3]) * (s[i + 5] - s[i + 3]) > 0
      )
        return false;
      for (let j = i + 4; j < r.length; j += 2) {
        if (!i && j === r.length - 2) continue;
        if (outside(i, j) || outside(j, i) || outside(i + 1, j + 1) || outside(j + 1, i + 1)) continue;
        if (side(i, j) * side(i, j + 2) <= 0 && side(j, i) * side(j, i + 2) <= 0) return false;
      }
    }
    return true;
  }
  const prep = (o) => Object.assign(o, bounds(o.polys));
  // Hierarchy stores the tallest roof below each node. Rays travel toward the
  // sun until above it. There is no arbitrary search radius or azimuth binning.
  function tree(objs) {
    if (!objs.length) return null;
    if (objs.length === 1) return objs[0];
    const q = objs.reduce(union),
      d = q.r - q.l > q.t - q.b;
    objs.sort(d ? (a, b) => a.l + a.r - b.l - b.r : (a, b) => a.b + a.t - b.b - b.t);
    const i = objs.length >> 1,
      left = tree(objs.slice(0, i)),
      right = tree(objs.slice(i));
    return { ...q, left, right, h: Math.max(left.h, right.h) };
  }
  function hit(o, x, y, z, s) {
    if (!o || o.h <= z) return false;
    const u = (o.l - x) / s.x,
      v = (o.r - x) / s.x,
      w = (o.b - y) / s.y,
      k = (o.t - y) / s.y;
    const end = (o.h - z) / s.slope;
    if (Math.max(0, Math.min(u, v), Math.min(w, k)) > Math.min(end, Math.max(u, v), Math.max(w, k)))
      return false;
    if (o.left) return hit(o.left, x, y, z, s) || hit(o.right, x, y, z, s);
    // A receptor is always outside every taller solid at its elevation.
    for (const poly of o.polys)
      for (const r of poly) {
        for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
          const a = r[j] - x,
            b = r[j + 1] - y,
            ex = r[i] - r[j],
            ey = r[i + 1] - r[j + 1];
          const det = s.x * ey - s.y * ex;
          if (Math.abs(det) < 1e-12) continue;
          const f = (a * s.y - b * s.x) / det;
          if (f < 0 || f > 1) continue;
          const d = (a * ey - b * ex) / det;
          if (d >= 0 && d <= end) return true;
        }
      }
    return false;
  }
  function dataset(city) {
    const all = city.buildings.map(prep);
    const dict = new Map(all.map((a) => [a.row, a]));
    return { all, dict };
  }
  function model(data, config) {
    const ids = new Set(config.changes.map((i) => i.row).filter(Boolean));
    const old = Array.from(ids, (i) => data.dict.get(i));
    const add = config.changes.map((o) =>
      prep({ polys: o.row ? data.dict.get(o.row).polys : [[o.ring]], h: o.h, row: o.row }),
    );
    const alt = add.map((o) => ({ ...o, h: Math.min(o.h, config.cap) }));
    const context = data.all.filter((i) => !ids.has(i.row));
    const box = add.map((b) => bounds(b.polys)).reduce(union);
    const loc = location(...center(box));
    return { old, add, alt, context, box, loc };
  }
  function prepare(data, cfg, minSpacing = 5) {
    const m = model(data, cfg),
      q = cfg.target,
      z = q.z || 0,
      box = bounds(q.polys);
    // Keep mapped footprints on the common-ground mask even for demolition.
    // A zero-height new outline occupies no ground in either condition.
    const solids = [...data.all, ...m.add.filter((o) => o.h > 0)].filter(
      (a) => intersects(a, box) && (a.h > z || !z),
    );
    const pts = [];
    let spacing = Math.max(minSpacing, Math.ceil(Math.sqrt(((box.r - box.l) * (box.t - box.b)) / 1300)));
    for (let x = (Math.floor(box.l / spacing) + 0.5) * spacing; x < box.r; x += spacing)
      for (let y = (Math.floor(box.b / spacing) + 0.5) * spacing; y < box.t; y += spacing)
        if (inside(x, y, q.polys) && !solids.some((o) => inside(x, y, o.polys))) pts.push([x, y]);
    if (!pts.length)
      throw Error(
        'No sample points on exposed ground. Choose a larger area, avoid buildings or check the receiving height.',
      );
    const build = (items) => tree(items.filter((b) => b.h > z));
    const context = build(m.context),
      old = build(m.old),
      add = build(m.add),
      alt = build(m.alt);
    function shade(s, [x, y]) {
      if (hit(context, x, y, z, s)) return 7;
      return +hit(old, x, y, z, s) + 2 * hit(add, x, y, z, s) + 4 * hit(alt, x, y, z, s);
    }
    const local = data.all.filter((b) =>
      intersects(b, { l: box.l - 1000, r: box.r + 1000, b: box.b - 1000, t: box.t + 1000 }),
    );
    return {
      m,
      pts,
      spacing,
      shade,
      local: local.length,
      missing: local.filter((b) => !b.h).map((b) => b.row),
    };
  }
  function instant(study, date, minute) {
    const s = sun(study.m.loc, date, minute);
    if (s.altitude <= 0) return null;
    const counts = [0, 0, 0, 0, 0];
    for (const pt of study.pts) {
      const h = study.shade(s, pt);
      counts[0] += h & 1;
      counts[1] += (h >> 1) & 1;
      counts[2] += (h >> 2) & 1;
      counts[3] += (h & 3) === 2;
      counts[4] += (h & 3) === 1;
    }
    return counts;
  }
  function daily(study, date, step = 5) {
    if (!Number.isInteger(step) || step < 1 || 1440 % step) throw Error('Invalid time step');
    const { pts, shade, m } = study,
      N = pts.length;
    const samples = pts.map(() => ({
      sun: [0, 0, 0],
      run: [0, 0, 0],
      best: [0, 0, 0],
      lost: 0,
      gain: 0,
    }));
    let daylight = 0,
      peak = 0,
      peakAt = 0;
    const series = [];
    for (let i = step / 2; i < 1440; i += step) {
      const s = sun(m.loc, date, i);
      if (s.altitude <= 0) continue;
      daylight += step;
      const counts = [0, 0, 0, 0, 0];
      for (let j = 0; j < N; j++) {
        const h = shade(s, pts[j]),
          a = samples[j];
        for (let k = 0; k < 3; k++) {
          if (h & (1 << k)) {
            a.run[k] = 0;
            counts[k]++;
          } else {
            a.sun[k] += step;
            a.run[k] += step;
            a.best[k] = Math.max(a.best[k], a.run[k]);
          }
        }
        if ((h & 3) === 2) {
          a.lost += step;
          counts[3]++;
        }
        if ((h & 3) === 1) {
          a.gain += step;
          counts[4]++;
        }
      }
      if (counts[3] > peak) {
        peak = counts[3];
        peakAt = i;
      }
      series.push([i, ...counts]);
    }
    const sum = (fn) => samples.reduce((a, p) => a + fn(p), 0);
    return {
      date,
      step,
      daylight,
      peak,
      peakAt,
      series,
      samples,
      mean: [0, 1, 2].map((k) => sum((p) => p.sun[k]) / N),
      five: [0, 1, 2].map((k) => sum((p) => +(p.best[k] >= 300)) / N),
      affected: sum((p) => +(p.lost > 0)),
      lost: sum((p) => p.lost) / N,
      gain: sum((p) => p.gain) / N,
      worst: Math.max(...samples.map((p) => p.lost)),
      snaps: [540, 720, 900, 1080].map((t) => instant(study, date, t)),
    };
  }
  return {
    dates,
    sun,
    location,
    bounds,
    center,
    union,
    intersects,
    area,
    inside,
    valid,
    prep,
    tree,
    hit,
    dataset,
    model,
    prepare,
    instant,
    daily,
  };
}
if (typeof module !== 'undefined') module.exports = shadowEngine();
