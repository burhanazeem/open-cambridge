// "Underground Music" by Matthew Mazzotta at Camp Cameron, the brick circle
// where Linear Park meets Cameron Avenue. One steel hatch opens on a gramophone
// and the one facing it opens on a tufted chaise. The other two stay shut.
// Shapes follow five photographs of December 30, 2026. See walk/camp-cameron.md.
import * as T from "three";
import { addBarrier } from "./bridge-barriers.mjs";
import { batch, canvasOf, paving } from "./place-kit.mjs";

// The middle of the four hatches. `u` runs along the pad, mostly east, and `v`
// across it, mostly north.
export const site = { x: -4941.6, y: 7202.3, turn: (-4.9 * Math.PI) / 180 };
const cos = Math.cos(site.turn), sin = Math.sin(site.turn);
export const place = (u, v) => [site.x + u * cos - v * sin, site.y + u * sin + v * cos];
export const nearCampCameron = (x, y) => Math.hypot(x - site.x, y - site.y) <= 900;

// Outside edges of each steel frame, measured from the middle of the pad.
export const hatch = { near: 1.11, far: 6.64, south: 0.53, north: 4.66, strip: 0.63, bar: 0.11 };
export const lid = { tilt: (62 * Math.PI) / 180, length: 4.72, south: 0.58, north: 4.62, thick: 0.12 };
// The sculpted bodies sit between these two sides.
const SOUTH = 0.61, NORTH = 4.6;

const pink = 0xf2646c, blush = 0xf77a7e, peach = 0xf59a70, rust = 0x4a2e24, steel = 0x8a857c,
  bronze = 0x88593f, bright = 0xa3744e, throat = 0x86705a;

// Side profiles as [distance from the middle, height], foot first.
export const crest = {
  gramophone: [[1.81, 0], [1.86, 0.23], [2.02, 0.41], [2.35, 0.49], [3, 0.54], [3.65, 0.57], [4.3, 0.637], [4.95, 0.767],
    [5.47, 0.92], [5.86, 1.09], [6.25, 1.32], [6.57, 1.58], [6.9, 1.905], [7.22, 2.36], [7.55, 2.965], [7.87, 3.56],
    [8.1, 3.95], [8.33, 4.135], [8.62, 4.1], [8.8, 4.06]],
  chaise: [[2.105, 0], [2.12, 0.38], [2.2, 0.77], [2.33, 1.03], [2.56, 1.29], [2.89, 1.44], [3.21, 1.46], [3.73, 1.385],
    [4.38, 1.22], [5.03, 1.125], [5.68, 1.11], [6.07, 1.22], [6.4, 1.55], [6.66, 2], [6.79, 2.52], [6.88, 2.98],
    [7.05, 3.43], [7.27, 3.79], [7.57, 4.02], [7.86, 4.12], [8.2, 4.03], [8.5, 3.87], [8.7, 3.8]],
};
export const nailheads = [[2.755, 0.04], [2.72, 0.44], [2.7, 0.7], [2.79, 0.93], [3.02, 1.125], [3.4, 1.216], [3.93, 1.18],
  [4.58, 1.09], [5.23, 0.98], [5.88, 0.99], [6.27, 1.157], [6.53, 1.385], [6.79, 1.74], [6.98, 2.13], [7.14, 2.59],
  [7.31, 3.01], [7.5, 3.335], [7.7, 3.66], [7.89, 3.8], [8.05, 3.79], [8.09, 3.6], [8.28, 3.4]];
// Rows of two and three buttons, by distance along the padding from the foot.
export const buttons = [[0.7, 2], [1.6, 3], [2.55, 2], [3.5, 3], [4.5, 2], [5.62, 3], [6.65, 2], [7.6, 3]].flatMap(([t, n]) =>
  (n === 2 ? [1.97, 3.24] : [1.35, 2.605, 3.86]).map((v) => [t, v]));
export const horn = { neck: [-5.7, 1.34], turn: [-5.061, 2.05], rim: [-3.607, 2.697], v: 2.53, radius: 1.526, lobes: 11 };

// A smooth line through measured points, looked up by distance along it.
function curve(points) {
  const line = new T.CatmullRomCurve3(points.map(([u, z]) => new T.Vector3(u, z, 0)), false, "centripetal").getSpacedPoints(240);
  const step = [0];
  for (let i = 1; i < line.length; i++) step.push(step[i - 1] + line[i].distanceTo(line[i - 1]));
  const length = step.at(-1);
  const at = (s) => {
    const k = Math.max(0, Math.min(239.999, (s / length) * 240)), i = Math.floor(k), f = k - i;
    return [line[i].x + (line[i + 1].x - line[i].x) * f, line[i].y + (line[i + 1].y - line[i].y) * f];
  };
  // Unit normal on the upper, padded side.
  const out = (s) => {
    const [a, b] = at(Math.max(0, s - 0.05)), [c, d] = at(Math.min(length, s + 0.05)), l = Math.hypot(c - a, d - b) || 1;
    return [-(d - b) / l, (c - a) / l];
  };
  return { at, out, length };
}

// Rounded forms share their vertices so that light runs smoothly across them.
function modeling(z0) {
  const p = [], c = [], ix = [], tone = new T.Color();
  const put = ([u, v, z], color, shade = 1) => {
    const [x, y] = place(u, v);
    p.push(x, z0 + z, -y);
    tone.set(color).multiplyScalar(shade);
    c.push(tone.r, tone.g, tone.b);
    return p.length / 3 - 1;
  };
  // Turn new faces away from a point, so that light and shadow agree.
  function outward(first, from, inward) {
    const a = new T.Vector3(), b = new T.Vector3(), d = new T.Vector3(), [x, y] = place(from[0], from[1]), o = new T.Vector3(x, z0 + from[2], -y);
    let flux = 0;
    for (let i = first; i < ix.length; i += 3) {
      [a, b, d].forEach((q, k) => q.fromArray(p, ix[i + k] * 3).sub(o));
      flux += a.dot(b.cross(d));
    }
    if (flux < 0 !== inward) for (let i = first; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]];
  }
  // Rows of [u, v, z, shade]. `wrap` joins each row's end to its start.
  function sheet(rows, color, wrap = false, from = rows[0][0], inward = false) {
    const first = ix.length, ids = rows.map((r) => r.map((q) => put(q, color, q[3])));
    for (let j = 1; j < ids.length; j++)
      for (let i = wrap ? 0 : 1; i < ids[j].length; i++) {
        const h = i ? i - 1 : ids[j].length - 1, a = ids[j - 1][h], b = ids[j - 1][i], d = ids[j][h], e = ids[j][i];
        ix.push(a, b, e, a, e, d);
      }
    outward(first, from, inward);
  }
  // A flat upright outline in the plane of one side.
  function side(outline, v, color) {
    const first = ix.length, ids = outline.map(([u, z]) => put([u, v, z], color));
    for (const t of T.ShapeUtils.triangulateShape(outline.map(([u, z]) => new T.Vector2(u, z)), [])) ix.push(...t.map((i) => ids[i]));
    outward(first, [outline[0][0], 2.6, 0], false);
  }
  // A round bead of modeling run along points.
  function cord(line, r, color, closed = false, sides = 5) {
    const n = line.length, q = line.map((a) => new T.Vector3(...a)), up = new T.Vector3(), f = new T.Vector3(), g = new T.Vector3();
    const rows = q.map((a, i) => {
      const before = q[closed ? (i + n - 1) % n : Math.max(0, i - 1)], after = q[closed ? (i + 1) % n : Math.min(n - 1, i + 1)];
      const d = after.clone().sub(before).normalize();
      up.set(0, Math.abs(d.y) > 0.8 ? 0 : 1, Math.abs(d.y) > 0.8 ? 1 : 0);
      f.crossVectors(d, up).normalize();
      g.crossVectors(d, f);
      return Array.from({ length: sides }, (_, k) => {
        const t = (k * 2 * Math.PI) / sides;
        return [a.x + r * (f.x * Math.cos(t) + g.x * Math.sin(t)), a.y + r * (f.y * Math.cos(t) + g.y * Math.sin(t)), a.z + r * (f.z * Math.cos(t) + g.z * Math.sin(t))];
      });
    });
    if (closed) rows.push(rows[0]);
    sheet(rows, color, true);
  }
  function bead([u, v, z], r, color) {
    const rows = [-1, -0.6, 0, 0.6, 1].map((s) => Array.from({ length: 7 }, (_, k) => {
      const t = (k * 2 * Math.PI) / 7, w = r * Math.sqrt(1 - s * s);
      return [u + w * Math.cos(t), v + w * Math.sin(t), z + r * s];
    }));
    sheet(rows, color, true);
  }
  function mesh(name) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(c, 3));
    g.setIndex(ix);
    g.computeVertexNormals();
    const m = new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }));
    m.name = name;
    m.castShadow = m.receiveShadow = true;
    return m;
  }
  return { sheet, side, cord, bead, mesh };
}

const leaning = (z) => hatch.far + z / Math.tan(lid.tilt);

function gramophone(m) {
  const line = curve(crest.gramophone), n = 84, r = 0.13;
  const rim = (s, d) => {
    const [a, z] = line.at(s), [h, k] = line.out(s);
    return [a + h * d, Math.max(0, z + k * d)];
  };
  // The playing surface with a rounded shoulder down each side.
  const rows = Array.from({ length: n + 1 }, (_, i) => {
    const s = (line.length * i) / n, across = [];
    for (let k = 0; k <= 4; k++) across.push([SOUTH + r * (1 - Math.cos((k * Math.PI) / 8)), -r * (1 - Math.sin((k * Math.PI) / 8))]);
    for (let k = 1; k < 8; k++) across.push([SOUTH + r + ((NORTH - SOUTH - 2 * r) * k) / 8, 0]);
    for (let k = 4; k >= 0; k--) across.push([NORTH - r * (1 - Math.cos((k * Math.PI) / 8)), -r * (1 - Math.sin((k * Math.PI) / 8))]);
    return across.map(([v, d]) => { const [a, z] = rim(s, d); return [-a, v, z]; });
  });
  m.sheet(rows, pink, false, [-5, 2.6, -1]);
  const outline = Array.from({ length: n + 1 }, (_, i) => rim((line.length * i) / n, -r)).filter(([a, z]) => a < leaning(z) + 0.01);
  outline.push([leaning(4), 4], [hatch.far, 0]);
  for (const v of [SOUTH, NORTH]) m.side(outline.map(([a, z]) => [-a, z]), v, pink);

  // Raised border around the playing surface, scooped in at the corners.
  const on = (s, v, d = 0.01) => { const [a, z] = rim(s, d); return [-a, v, z]; };
  for (const inset of [0.24, 0.36]) {
    const a = 0.48 + inset, b = line.length - 0.38 - inset, l = SOUTH + inset, k = NORTH - inset, scoop = 0.24, path = [];
    const run = (s, v, S, V) => {
      const q = Math.max(1, Math.ceil(Math.abs(S - s) / 0.12));
      for (let i = 1; i < q; i++) path.push(on(s + ((S - s) * i) / q, v + ((V - v) * i) / q));
    };
    const corner = (s, v, from) => {
      for (let i = 0; i <= 6; i++) { const t = from - (i * Math.PI) / 12; path.push(on(s + scoop * Math.cos(t), v + scoop * Math.sin(t))); }
    };
    run(a + scoop, l, b - scoop, l);
    corner(b, l, Math.PI);
    run(b, l + scoop, b, k - scoop);
    corner(b, k, 1.5 * Math.PI);
    run(b - scoop, k, a + scoop, k);
    corner(a, k, 2 * Math.PI);
    run(a, k - scoop, a, l + scoop);
    corner(a, l, 0.5 * Math.PI);
    m.cord(path, 0.034, peach, true);
  }
  // The pointed oval around the horn, with two short leaves at each tip.
  const mid = 4.5, half = 1.45;
  for (const g of [1, 0.84]) for (const k of [-1, 1])
    m.cord(Array.from({ length: 27 }, (_, i) => {
      const e = i / 13 - 1;
      return on(mid + half * g * e, horn.v + k * 0.76 * g * (1 - Math.abs(e) ** 2.4), 0.012);
    }), 0.036, peach);
  for (const e of [-1, 1]) for (const k of [-1, 1])
    m.cord(Array.from({ length: 5 }, (_, i) => on(mid + e * (half - 0.06 + 0.055 * i), horn.v + k * 0.011 * i * i, 0.012)), 0.034, peach);

  // Raised panels on both upright sides.
  const inner = (s, d) => rim(s, -d), back = (z, d) => leaning(z) - d;
  const upright = (path, v, closed = true) => m.cord(path.map(([a, z]) => [-a, v, z]), 0.032, peach, closed);
  const along = (s, S, d, q = 22) => Array.from({ length: q + 1 }, (_, i) => inner(s + ((S - s) * i) / q, d));
  // Where the inset line reaches a height on the rising back.
  const level = (z) => { let s = 3; while (s < line.length && inner(s, 0.33)[1] < z) s += 0.02; return s; };
  for (const v of [SOUTH, NORTH]) {
    // One line follows the crest from foot to top.
    upright(along(0.5, line.length - 0.6, 0.17, 60), v, false);
    // Long panel beside the lid.
    const long = along(level(2.02), level(3.8), 0.33);
    upright([...long, [back(long.at(-1)[1], 0.17), long.at(-1)[1]], [back(1.9, 0.17), 1.9]], v);
    for (const [z, d] of [[long.at(-1)[1] - 0.12, -1], [2.1, 1]]) {
      const a = back(z, 0.27);
      upright([[a, z], [a - 0.2, z], [back(z + d * 0.27, 0.32), z + d * 0.27]], v);
    }
    // The corner panel over the hinge, with a quarter round at its foot.
    const curl = Array.from({ length: 7 }, (_, i) => [hatch.far - 0.17 - 0.36 * Math.cos((i * Math.PI) / 12), 0.13 + 0.36 * Math.sin((i * Math.PI) / 12)]);
    const sweep = along(2.75, level(1.66), 0.33);
    upright([...sweep, [back(1.66, 0.2), 1.66], [back(0.55, 0.17), 0.55], ...curl.toReversed(), [sweep[0][0], 0.13]], v);
    upright(curl.map(([a, z]) => [a + 0.09, z - 0.06]), v, false);
    // Low panel to the foot.
    const lowest = along(0.75, 2.45, 0.27, 12);
    upright([...lowest, [lowest.at(-1)[0], 0.13], [lowest[0][0], 0.13]], v);
    for (const [a, d] of [[lowest[0][0] + 0.08, 1], [lowest.at(-1)[0] - 0.08, -1]]) upright([[a, 0.16], [a, 0.22], [a + d * 0.13, 0.18]], v);
  }
}

function drawHorn(m) {
  const [A, B, C] = [horn.neck, horn.turn, horn.rim];
  const axis = (t) => [0, 1].map((i) => (1 - t) ** 2 * A[i] + 2 * t * (1 - t) * B[i] + t * t * C[i]);
  const heading = (t) => { const d = [0, 1].map((i) => (1 - t) * (B[i] - A[i]) + t * (C[i] - B[i])), l = Math.hypot(...d); return d.map((q) => q / l); };
  const taper = [[0, 0.12], [0.15, 0.155], [0.35, 0.235], [0.55, 0.36], [0.68, 0.5], [0.78, 0.7], [0.87, 0.97], [0.94, 1.25], [1, horn.radius]];
  const width = (t) => {
    const i = Math.max(1, taper.findIndex(([q]) => q >= t)), [a, r] = taper[i - 1], [b, R] = taper[i], f = (t - a) / (b - a);
    return r + (R - r) * f;
  };
  const N = 144;
  const ring = (t, k, inside) => {
    const [a, z] = axis(t), [d, h] = heading(t), bell = Math.max(0, (t - 0.72) / 0.28);
    return Array.from({ length: N }, (_, i) => {
      const o = (i * 2 * Math.PI) / N;
      // Two dozen petals spread over the bell, and flutes run down the neck.
      const petal = Math.cos(12 * o), fold = bell > 0 && bell < 0.97 ? Math.sin(Math.PI * Math.min(1, bell * 1.08)) * petal : 0;
      const flute = bell ? 0 : Math.cos(12 * o);
      const lobe = bell ** 3 * (0.045 * Math.abs(Math.cos((horn.lobes * o) / 2)) - 0.03);
      const r = (width(t) + k) * (1 + lobe) + 0.02 * fold + 0.012 * flute * (width(t) > 0.2 ? 1 : 0);
      const out = 0.05 * bell ** 3 * Math.cos(horn.lobes * o), c = r * Math.cos(o);
      const shade = (inside ? 0.8 + 0.25 * bell : 1) * (1 + (inside ? 0.26 : 0.16) * fold + 0.08 * flute);
      return [a - h * c + d * out, horn.v + r * Math.sin(o), z + d * c + h * out, shade];
    });
  };
  const steps = [0, 0.03, 0.06, 0.09, 0.12, 0.16, 0.24, 0.32, 0.4, 0.48, 0.56, 0.62, 0.66, 0.7, 0.74, 0.78, 0.82, 0.86, 0.9, 0.93, 0.96, 0.98, 1];
  const mouth = [C[0], horn.v, C[1]];
  const raised = { 0.06: 0.035, 0.12: 0.03, 0.62: 0.02, 0.66: 0.055, 0.7: 0.045 };
  m.sheet(steps.map((t) => ring(t, raised[t] ?? 0, false)), bronze, true, mouth);
  const deep = 0.66;
  m.sheet(steps.filter((t) => t >= deep).map((t) => ring(t, -0.035, true)), throat, true, mouth, true);
  m.cord(ring(1, -0.018, false).map((q) => q.slice(0, 3)), 0.03, bright, true);
  // Small beads around the band where the neck meets the bell.
  const band = ring(0.68, 0.045, false);
  for (let i = 0; i < N; i += 6) m.bead(band[i].slice(0, 3), 0.035, bright);
  // A flat cover closes the throat. The phone goes in at its slots.
  const [a, z] = axis(deep), [d, h] = heading(deep), r = width(deep) - 0.03;
  const face = (s, t, o) => [a - h * s + d * o, horn.v + t, z + d * s + h * o];
  const disc = (R, o) => Array.from({ length: N }, (_, i) => face(R * Math.cos((i * 2 * Math.PI) / N), R * Math.sin((i * 2 * Math.PI) / N), o));
  m.sheet([disc(r, 0.03), disc(0.02, 0.03)], 0x7d6650, true, [...A.slice(0, 1), horn.v, A[1]]);
  for (const [s, w] of [[0.05, 0.13], [-0.16, 0.09]]) m.sheet([[face(s - 0.022, -w, 0.04), face(s - 0.022, w, 0.04)], [face(s + 0.022, -w, 0.04), face(s + 0.022, w, 0.04)]], 0x17110d);
  // The collar on the playing surface.
  const [u, foot] = A, [e, g] = heading(0);
  m.sheet([[0.23, -0.25], [0.22, -0.08], [0.17, -0.02], [0.1, -0.01]].map(([R, o]) => Array.from({ length: 20 }, (_, i) => {
    const t = (i * Math.PI) / 10;
    return [u - g * R * Math.cos(t) + e * o, horn.v + R * Math.sin(t), foot + e * R * Math.cos(t) + g * o];
  })), peach, true);
}

function chaise(m) {
  const pad = curve(crest.chaise), seam = curve(nailheads), roll = 0.34, n = 104, across = 44;
  // Creases run between each button and its nearest neighbors in the next row.
  const creases = buttons.flatMap((a) => buttons.filter((b) => b[0] > a[0] && b[0] - a[0] < 1.3 && Math.abs(b[1] - a[1]) < 0.8).map((b) => [a, b]));
  const sink = (s, v) => {
    let d = 0;
    for (const [t, w] of buttons) d = Math.max(d, 0.2 * Math.exp(-((s - t) ** 2 + (v - w) ** 2) / 0.035));
    for (const [[t, w], [T1, W]] of creases) {
      const e = T1 - t, f = W - w, k = Math.max(0, Math.min(1, ((s - t) * e + (v - w) * f) / (e * e + f * f)));
      d = Math.max(d, (0.075 + 0.08 * Math.abs(2 * k - 1) ** 2) * Math.exp(-((s - t - k * e) ** 2 + (v - w - k * f) ** 2) / 0.018));
    }
    return d;
  };
  const surface = (s, v) => {
    const [a, z] = pad.at(s), [h, k] = pad.out(s), w = (v - SOUTH - roll) / (NORTH - SOUTH - 2 * roll);
    const ends = Math.min(1, s / 0.6, (pad.length - s) / 0.9), d = 0.21 * Math.max(0, Math.sin(Math.PI * w)) ** 0.55 * Math.max(0, ends), low = sink(s, v) * Math.min(1, Math.max(0, ends));
    return [a + h * (d - low), v, Math.max(0, z + k * (d - low)), 1 - low * 1.1];
  };
  const rows = Array.from({ length: n + 1 }, (_, i) => {
    const s = (pad.length * i) / n, P = pad.at(s), Q = seam.at((seam.length * i) / n), row = [];
    const edge = (v0, k) => (j) => {
      const o = (j * Math.PI) / 14, f = Math.sin(o);
      return [Q[0] + (P[0] - Q[0]) * f, v0 + k * roll * (1 - Math.cos(o)), Q[1] + (P[1] - Q[1]) * f];
    };
    const near = edge(SOUTH, 1), far = edge(NORTH, -1);
    for (let j = 0; j < 7; j++) row.push(near(j));
    for (let j = 0; j <= across; j++) row.push(surface(s, SOUTH + roll + ((NORTH - SOUTH - 2 * roll) * j) / across));
    for (let j = 6; j >= 0; j--) row.push(far(j));
    return row;
  });
  m.sheet(rows, blush, false, [5, 2.6, -1]);
  // Smooth upholstery below the nailheads.
  const outline = Array.from({ length: 61 }, (_, i) => seam.at((seam.length * i) / 60));
  outline.push([leaning(3.8), 3.8], [hatch.far, 0]);
  const count = Math.round(seam.length / 0.105);
  for (const [v, face] of [[SOUTH, 0.05], [NORTH, -0.05]]) {
    m.side(outline, v + face, pink);
    m.sheet([outline.slice(0, 61).map(([a, z]) => [a, v, z]), outline.slice(0, 61).map(([a, z]) => [a, v + face, z])], pink);
    for (let i = 0; i <= count; i++) { const [a, z] = seam.at((seam.length * i) / count); m.bead([a, v, Math.max(0.03, z)], 0.047, peach); }
  }
  for (const [s, v] of buttons) { const [a, , z] = surface(s, v), [h, k] = pad.out(s); m.bead([a + h * 0.03, v, z + k * 0.03], 0.085, peach); }
}

// Steel frames set in the brick, the two open lids and the stays that hold them.
function ironwork(b, z) {
  const at = (u, v, h) => [...place(u, v), z + h], east = [cos, sin];
  for (const i of [-1, 1]) for (const j of [-1, 1]) {
    const mid = (hatch.near + hatch.far) / 2, wide = hatch.far - hatch.near, v = (hatch.south + hatch.north) / 2, deep = hatch.north - hatch.south;
    const bar = (u, w, l, d) => b.block(at(u, w, -0.3), east, l, d, 0.335, rust);
    for (const e of [hatch.south, hatch.north]) bar(i * mid, j * (e + (e === hatch.south ? 0.5 : -0.5) * hatch.bar), wide, hatch.bar);
    for (const e of [hatch.near, hatch.far]) bar(i * (e + (e === hatch.near ? 0.5 : -0.5) * hatch.bar), j * v, hatch.bar, deep);
    bar(i * (hatch.near + hatch.strip), j * v, 0.06, deep);
    bar(i * mid, j * v, wide - 0.05, deep - 0.05 - 0.02);
  }
  const c = Math.cos(lid.tilt), s = Math.sin(lid.tilt);
  for (const i of [-1, 1]) {
    const p = (l, o, v) => at(i * (hatch.far + l * c + o * s), v, l * s - o * c);
    const ring = (o) => [[0, lid.south], [lid.length, lid.south], [lid.length, lid.north], [0, lid.north]].map(([l, v]) => p(l, o, v));
    b.loft(ring(0), ring(lid.thick), steel, 0x6b5a49);
    for (const v of [lid.south - 0.03, lid.north + 0.03]) {
      const pin = at(i * 6.75, v, 0.75);
      b.tube(p(2.2, -0.1, v), pin, 0.035, steel);
      b.tube(pin, at(i * 6, v, 0.05), 0.035, steel);
      b.tube(at(i * 6.75, v - 0.05, 0.75), at(i * 6.75, v + 0.05, 0.75), 0.06, 0xb5b0a6);
    }
  }
}

// Raised lozenges in alternating directions.
function treadplate(c, w) {
  c.fillStyle = "#c9c0ab";
  c.fillRect(0, 0, w, w);
  const n = 8, k = w / n;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    c.save();
    c.translate((i + 0.5) * k, (j + 0.5) * k);
    c.rotate((i + j) % 2 ? Math.PI / 4 : -Math.PI / 4);
    for (const [o, tone] of [[3, "#948a76"], [0, "#e2dac6"]]) {
      c.fillStyle = tone;
      c.beginPath();
      c.ellipse(o, o, k * 0.5, k * 0.13, 0, 0, 7);
      c.fill();
    }
    c.restore();
  }
}

function lettering(c, w, h) {
  c.fillStyle = "#5a3322";
  c.fillRect(0, 0, w, h);
  c.fillStyle = "#3c231a";
  for (let i = 0; i < w; i += 22) c.fillRect(i, 0, 5, h);
  c.fillStyle = "#54301f";
  c.fillRect(24, 14, w - 48, h - 28);
  c.font = `600 ${h * 0.62}px Futura, "Century Gothic", Avenir, sans-serif`;
  c.textAlign = "center";
  c.textBaseline = "middle";
  for (const [o, tone] of [[4, "#2c1912"], [0, "#87492c"]]) {
    c.fillStyle = tone;
    c.fillText("UNDERGROUND MUSIC", w / 2 + o, h * 0.54 + o, w - 70);
  }
}

// A flat face through four corners. Its picture starts at the first and runs
// toward the second.
function plate(name, corners, map, color, [across, up] = [1, 1]) {
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(corners.flatMap(([x, y, h]) => [x, h, -y]), 3));
  g.setAttribute("uv", new T.Float32BufferAttribute([0, 0, across, 0, across, up, 0, up], 2));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  g.computeVertexNormals();
  const m = new T.Mesh(g, new T.MeshLambertMaterial({ color, ...(map && { map }), side: T.DoubleSide }));
  m.name = name;
  m.receiveShadow = true;
  return m;
}

// The brick circle, kept inside the City's own footpath outline.
export const circle = { x: -4943, y: 7191, radius: 22, footpath: 355 };
export function bricks(footpath) {
  const [cx, cy] = [site.x - circle.x, site.y - circle.y];
  return Array.from({ length: 97 }, (_, i) => {
    const t = (i * Math.PI) / 48, u = Math.cos(t), v = Math.sin(t), k = cx * u + cy * v;
    let reach = -k + Math.sqrt(k * k - cx * cx - cy * cy + circle.radius ** 2);
    for (let j = 0, n = footpath.length; j < n; j += 2) {
      const [a, b, c, d] = [footpath[j] / 10 - site.x, footpath[j + 1] / 10 - site.y, footpath[(j + 2) % n] / 10 - site.x, footpath[(j + 3) % n] / 10 - site.y];
      const e = c - a, f = d - b, q = u * f - v * e, along = (a * f - b * e) / q, part = (a * v - b * u) / q;
      if (along > 0 && part >= 0 && part <= 1) reach = Math.min(reach, along);
    }
    return [site.x + u * reach, site.y + v * reach];
  });
}

// Eight inch bricks running north to south, with charcoal ones mixed in.
function runningBond(c, w) {
  const u = w / 16, tones = ["#a86250", "#b06a56", "#9c5e50", "#b57765", "#a96a58", "#77695f", "#a26656", "#b5705c", "#85736a"];
  c.fillStyle = "#5e473f";
  c.fillRect(0, 0, w, w);
  let n = 7;
  for (let i = 0; i < 16; i++) for (let j = -1; j < 8; j++) {
    n = (n * 73 + 41) % 997;
    c.fillStyle = tones[n % tones.length];
    const y = (j + (i % 2) / 2) * 2 * u;
    for (const o of j < 0 && i % 2 ? [0, w] : [0]) c.fillRect(i * u + 1.2, y + o + 1.2, u - 2.4, 2 * u - 2.4);
  }
}

function plaza(footpath, terrain) {
  const edge = bricks(footpath), rows = [0, 0.25, 0.5, 0.75, 1].map((k) => edge.map(([x, y]) => [site.x + (x - site.x) * k, site.y + (y - site.y) * k]));
  const m = paving("Camp Cameron brick circle", rows, (x, y) => terrain.elevationAt(x, y), 0.405, 1, runningBond, 0x9c5443);
  const uv = m.geometry.attributes.uv;
  rows.flat().forEach(([x, y], i) => {
    const e = x - site.x, n = y - site.y;
    uv.setXY(i, (e * cos + n * sin) / (16 / 3), (n * cos - e * sin) / (16 / 3));
  });
  return m;
}

export function campCameron(group, x, y, terrain, footpaths) {
  if (!nearCampCameron(x, y)) return;
  // Walk's paving is a little above the terrain.
  const z = terrain.elevationAt(site.x, site.y) + 0.4, m = modeling(z), b = batch(), parts = [];
  const outline = footpaths?.[circle.footpath]?.[0];
  if (outline) parts.push(plaza(outline, terrain));
  gramophone(m);
  drawHorn(m);
  chaise(m);
  ironwork(b, z);
  const tread = canvasOf(512, 512, treadplate), words = canvasOf(2048, 312, lettering);
  if (tread) tread.wrapS = tread.wrapT = T.RepeatWrapping;
  const at = (u, v, h) => [...place(u, v), z + h];
  const { near, far, south, north, strip, bar } = hatch, c = Math.cos(lid.tilt), s = Math.sin(lid.tilt), o = lid.thick + 0.006;
  for (const i of [-1, 1]) {
    const back = (l, v) => at(i * (far + l * c + o * s), v, l * s - o * c);
    parts.push(plate("Underground Music, closed hatch", [at(i * (near + strip + 0.03), -north + bar, 0.045), at(i * (far - bar), -north + bar, 0.045), at(i * (far - bar), -south - bar, 0.045), at(i * (near + strip + 0.03), -south - bar, 0.045)], tread, 0xe0d8c6, [6.2, 5.2]),
      plate("Underground Music, open lid", [back(0.04, lid.south + 0.04), back(lid.length - 0.04, lid.south + 0.04), back(lid.length - 0.04, lid.north - 0.04), back(0.04, lid.north - 0.04)], tread, 0x8f8880, [6.2, 5.2]));
    // The padlock recess is near the inner end of each closed lid.
    b.block(at(i * (near + strip + 0.55), -north + 0.95, 0.03), [cos, sin], 0.36, 0.26, 0.025, 0x3b2a20);
    b.block(at(i * (near + strip + 0.55), -north + 0.95, 0.03), [cos, sin], 0.13, 0.15, 0.05, 0xb59a55);
    for (const j of [-1, 1]) {
      const [lo, hi] = j > 0 ? [south + bar, north - bar] : [-north + bar, -south - bar], a = near + bar, e = near + strip - 0.03;
      // Letters read north to south on the east pair and the other way on the west.
      const corners = i > 0 ? [[a, hi], [a, lo], [e, lo], [e, hi]] : [[-a, lo], [-a, hi], [-e, hi], [-e, lo]];
      parts.push(plate("Underground Music, lettering", corners.map(([u, v]) => at(u, v, 0.045)), words, words ? 0xffffff : 0x6b3d29));
    }
  }
  const body = m.mesh("Underground Music, gramophone and chaise");
  for (const i of [-1, 1]) addBarrier(body, [place(i * 3.9, 2.6), place(i * 6.9, 2.6)], 3.6, 4.2, undefined, true);
  parts.push(body, b.mesh("Underground Music, steel frames"));
  group.add(...parts);
  return body;
}
