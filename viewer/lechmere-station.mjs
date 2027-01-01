// Lechmere station and its viaduct: steel girders on concrete piers, two decks
// that part around an island platform, a gull-wing canopy and a stair and
// elevator house at each end. See walk/DISTRICT-KENDALL.md.
import { batch, panel } from "./place-kit.mjs";
import { edges, heading, level, place, width, TRACK, platform } from "./lechmere-line.mjs";

const concrete = 0xadb1b3, pale = 0xbfc3c4, pier = 0xa3a7a8, ballast = 0x7f7b76, teal = 0x4b8590, green = 0x55806d,
  steel = 0xc6cacb, roof = 0xe3e5e4, soffit = 0xc3d8f2, dark = 0x2c2f31, rail = 0x6b5a4d, yellow = 0xe0a92e, block = 0x9b968e, band = 0x77736d;
const LAST = edges.length - 1, DECK = 23;
export { platform };
export const tail = [29.95, 32.8], canopy = [22.1, 28.4];
// Piers stand clear of Water Street, North First Street and East Street.
export const piers = [0.4, 2.7, 5, 7.3, 9.4, 10.8, 12.7, 14.9, 17.1, 19.2, 22.1, 25.1, 26.9, 28.8, 31, 33, 35, 37, 39, 40.4, 42, 44, 46, 48.6];
const rowsBetween = (a, b, step = 1) => {
  const out = [a];
  for (let s = Math.floor(a / step + 1) * step; s < b - 1e-6; s += step) out.push(s);
  return [...out, b];
};
// Two decks where the viaduct opens, one where it is narrow or carries the platform.
const joined = (s) => width(s) < 2 * DECK + 1 || (s >= platform[0] && s <= platform[1]) || (s >= tail[0] && s <= tail[1]);

const line = edges.map((_, s) => place(s, width(s) / 2));
export const nearLechmere = (x, y, reach = 2200) => line.some(([X, Y]) => Math.hypot(X - x, Y - y) < reach);

const at = (s, o, z) => [...place(s, o), z];
// A strip along the viaduct between two offsets, each with its own height.
function strip(b, from, to, o, p, z, q, color, step = 1) {
  const rows = rowsBetween(from, to, step), O = typeof o === "function" ? o : () => o, P = typeof p === "function" ? p : () => p;
  for (let i = 1; i < rows.length; i++) {
    const [s, t] = [rows[i - 1], rows[i]];
    b.quad([at(s, O(s), level(s) + z), at(t, O(t), level(t) + z), at(t, P(t), level(t) + q), at(s, P(s), level(s) + q)], color);
  }
}
function parapet(b, from, to, o, out) {
  // `out` is the direction of the open side, in offset feet.
  const inner = (s) => o(s) - out;
  strip(b, from, to, o, o, -1.6, 4.9, concrete);
  strip(b, from, to, o, inner, 4.9, 4.9, pale);
  strip(b, from, to, inner, inner, 0, 4.9, concrete);
}
function girder(b, from, to, o, color) {
  strip(b, from, to, o, o, -7.6, -1.6, color);
  const wide = (d) => (s) => (typeof o === "function" ? o(s) : o) + d;
  strip(b, from, to, wide(-0.8), wide(0.8), -7.6, -7.6, color);
}

function deck(b, detail) {
  const w = (s) => width(s), runs = [];
  // Break the viaduct wherever it changes between one deck and two.
  const rows = rowsBetween(0, LAST, 0.05);
  for (let i = 0, a = 0; i < rows.length; i++)
    if (i === rows.length - 1 || joined(rows[i + 1]) !== joined(rows[a])) { runs.push([rows[a], rows[Math.min(i + 1, rows.length - 1)], joined(rows[a])]); a = i + 1; }
  for (const [a, z, one] of runs) {
    const spans = one ? [[() => 0, w]] : [[() => 0, () => DECK], [(s) => w(s) - DECK, w]];
    for (const [o, p] of spans) {
      strip(b, a, z, o, p, 0, 0, ballast);
      strip(b, a, z, o, p, -1.6, -1.6, 0x7f8c9c);
      const span = p((a + z) / 2) - o((a + z) / 2), n = Math.max(3, Math.round(span / 8));
      for (let i = 0; i <= n; i++) {
        const inset = (s) => o(s) + 1.8 + ((p(s) - o(s) - 3.6) * i) / n;
        girder(b, a, z, inset, (i === 0 && o === spans[0][0]) || (i === n && p === spans.at(-1)[1]) ? teal : green);
      }
      if (detail) for (let s = a + 0.2; s < z; s += 0.4)
        b.quad([at(s, o(s) + 1.8, level(s) - 5.6), at(s, p(s) - 1.8, level(s) - 5.6), at(s, p(s) - 1.8, level(s) - 4.4), at(s, o(s) + 1.8, level(s) - 4.4)], green);
    }
    parapet(b, a, z, () => 0, -1);
    parapet(b, a, z, w, 1);
    if (!one) {
      parapet(b, a, z, () => DECK, 1);
      parapet(b, a, z, (s) => w(s) - DECK, -1);
    }
  }
  for (const s of [0, LAST]) b.quad([at(s, 0, level(s) - 7.6), at(s, w(s), level(s) - 7.6), at(s, w(s), level(s)), at(s, 0, level(s))], pier);
  for (const o of [() => TRACK, (s) => w(s) - TRACK]) for (const d of [-2.35, 2.35]) {
    strip(b, 0, LAST, (s) => o(s) + d - 0.14, (s) => o(s) + d + 0.14, 0.5, 0.5, rail);
    if (detail) strip(b, 0, LAST, (s) => o(s) + d, (s) => o(s) + d, 0, 0.5, rail);
  }
  if (detail) for (let s = 0.02; s < LAST; s += 0.05) for (const o of [TRACK, w(s) - TRACK])
    b.quad([at(s, o - 4, level(s) + 0.12), at(s, o + 4, level(s) + 0.12), at(s + 0.016, o + 4, level(s) + 0.12), at(s + 0.016, o - 4, level(s) + 0.12)], 0x5d5148);
}

function pierAt(b, s, ground, detail) {
  const w = width(s), u = heading(s, w / 2), top = level(s) - 7.6, across = [-u[1], u[0]], sides = detail ? 16 : 8;
  const cap = (o, half) => {
    const c = place(s, o), ring = (z, h) => [[-2.6, -h], [2.6, -h], [2.6, h], [-2.6, h]].map(([a, d]) => [c[0] + u[0] * a + across[0] * d, c[1] + u[1] * a + across[1] * d, z]);
    b.loft(ring(top - 4.6, Math.min(half, 5)), ring(top - 2.2, half), pier);
    b.loft(ring(top - 2.2, half), ring(top, half), pier);
  };
  const column = (o) => {
    const [x, y] = place(s, o);
    b.tube([x, y, ground(x, y) - 1], [x, y, top - 4], 3, pier, 3, sides);
  };
  if (joined(s) && w > 50) {
    cap(w / 2, w / 2 - 1.5);
    for (const o of [DECK / 2, w / 2, w - DECK / 2]) column(o);
  } else for (const [o, half] of w > 2 * DECK + 1 ? [[DECK / 2, DECK / 2 - 0.8], [w - DECK / 2, DECK / 2 - 0.8]] : [[w / 2, w / 2 - 1.2]]) {
    cap(o, half);
    column(o);
  }
}

// Steel poles on the outer walls carry the overhead wire.
function overhead(b, detail) {
  for (let s = 0.6; s < LAST; s += 2) for (const [o, out] of [[-0.6, -1], [width(s) + 0.6, 1]]) {
    const z = level(s), u = heading(s, o), [x, y] = place(s, o);
    b.block([x, y, z - 1.7], u, 5, 1.6, 6.8, pale);
    b.tube([x, y, z + 5], [x, y, z + 28], 0.42, 0x9ea3a3, 0.34, 6);
    const track = place(s, out < 0 ? TRACK : width(s) - TRACK);
    b.tube([x, y, z + 21.4], [...track, z + 19.4], 0.14, 0x8b9090, 0.14, 4);
    if (!detail) continue;
    for (const h of [22.5, 23.3]) b.block([x, y, z + h], u, 0.5, 3.6, 0.3, 0x9a6b43);
  }
  for (const o of [() => TRACK, (s) => width(s) - TRACK]) for (const h of [15.4, 19.3])
    strip(b, 0, LAST, o, o, h, h + 0.09, 0x3b3e40, 0.5);
  for (const o of [() => -0.6, (s) => width(s) + 0.6]) strip(b, 0, LAST, o, o, 23.6, 23.75, 0x3b3e40, 0.5);
}

function platforms(b, detail) {
  const edge = 16.4, w = (s) => width(s);
  for (const [a, z] of [platform, tail]) {
    strip(b, a, z, edge + 2, (s) => w(s) - edge - 2, 1.25, 1.25, 0xb4b2ac);
    for (const [o, p] of [[() => edge, () => edge + 2], [(s) => w(s) - edge - 2, (s) => w(s) - edge]]) strip(b, a, z, o, p, 1.27, 1.27, yellow);
    for (const o of [() => edge, (s) => w(s) - edge]) strip(b, a, z, o, o, 0, 1.27, concrete);
    for (const s of [a, z]) b.quad([at(s, edge, level(s)), at(s, w(s) - edge, level(s)), at(s, w(s) - edge, level(s) + 1.27), at(s, edge, level(s) + 1.27)], concrete);
  }
  // Canopy: folds at the ridge, over both rows of columns and at both eaves.
  const [a, z] = canopy, eave = (s) => 18.4 + 4 * Math.max(0, (s - 27.2) / 1.2), half = (s) => w(s) / 2;
  const folds = [[eave, 17], [(s) => eave(s) + (half(s) - eave(s)) * 0.46, 15.7], [half, 16.7], [(s) => w(s) - eave(s) - (half(s) - eave(s)) * 0.46, 15.7], [(s) => w(s) - eave(s), 17]];
  for (let i = 1; i < folds.length; i++) {
    strip(b, a, z, folds[i - 1][0], folds[i][0], folds[i - 1][1], folds[i][1], roof, 0.5);
    strip(b, a, z, folds[i - 1][0], folds[i][0], folds[i - 1][1] - 0.7, folds[i][1] - 0.7, soffit, 0.5);
  }
  for (const [o, h] of [folds[0], folds[4]]) strip(b, a, z, o, o, h - 0.75, h + 0.05, steel, 0.5);
  for (const s of [a, z]) for (let i = 1; i < folds.length; i++) {
    const [o, h] = folds[i - 1], [p, q] = folds[i];
    b.quad([at(s, o(s), level(s) + h - 0.75), at(s, p(s), level(s) + q - 0.75), at(s, p(s), level(s) + q + 0.05), at(s, o(s), level(s) + h + 0.05)], steel);
  }
  for (let s = a + 0.2; s < z; s += 0.5) {
    const g = level(s) + 1.25, u = heading(s, w(s) / 2);
    for (const k of [1, 3]) {
      const c = place(s, folds[k][0](s));
      b.block([...c, g], u, 2.6, 2.6, 1.9, concrete);
      b.block([...c, g + 1.9], u, 1, 1.1, 11.4, steel);
    }
    for (let i = 1; i < folds.length; i++) {
      const [o, h] = folds[i - 1], [p, q] = folds[i], n = level(s) - 0.7;
      b.quad([at(s, o(s), n + h - 0.9), at(s, p(s), n + q - 1.1), at(s, p(s), n + q), at(s, o(s), n + h)], steel);
    }
    if (detail) b.quad([at(s, half(s) - 0.25, level(s) + 15.3), at(s, half(s) + 0.25, level(s) + 15.3), at(s + 0.16, half(s) + 0.25, level(s) + 15.3), at(s + 0.16, half(s) - 0.25, level(s) + 15.3)], 0xfff3d0);
  }
  if (detail) for (let s = 22.6; s < 28.3; s += 1) {
    const g = level(s) + 1.25, u = heading(s, w(s) / 2), c = place(s, half(s)), side = [-u[1], u[0]];
    b.block([...c, g + 1.4], u, 6, 1.5, 0.2, dark);
    b.block([c[0] + side[0] * 0.8, c[1] + side[1] * 0.8, g + 1.6], u, 6, 0.15, 1.4, dark);
    for (const d of [-2.4, 2.4]) b.block([c[0] + u[0] * d, c[1] + u[1] * d, g], u, 0.25, 1.2, 1.4, dark);
  }
}

// Each house has its own frame: `a` runs toward Boston, `q` toward the highway.
function frame([X, Y], [u, v]) {
  const p = (a, q, z) => [X + u * a + v * q, Y + v * a - u * q, z];
  return { p, dir: [u, v], out: [v, -u] };
}
export const houses = {
  north: { ...frame([9511, -2219], [0.79, -0.613]), length: 53.8, wide: 19, low: 45, high: 55.2, up: 1, lifts: [[59, 4.4], [80.5, 4.4]] },
  south: { ...frame([9837, -2531], [0.641, -0.768]), length: 39, wide: 18.6, low: 47.4, high: 55.2, up: -1, lifts: [[-5.5, 14]] },
};

function house(b, h, ground, detail) {
  const { p, dir, length, wide, up } = h, g = ground(...p(length / 2, wide / 2, 0).slice(0, 2)), walk = 41.3;
  const roofAt = (a) => { const t = up > 0 ? a / length : 1 - a / length; return h.low + (h.high - h.low) * Math.max(0, Math.min(1, (t - 0.26) / 0.74)); };
  const cuts = [0, up > 0 ? 0.26 * length : 0.74 * length, length];
  for (let i = 1; i < cuts.length; i++) {
    const [a, c] = [cuts[i - 1], cuts[i]], z = roofAt(a), y = roofAt(c);
    b.quad([p(a, -0.6, z), p(c, -0.6, y), p(c, wide + 0.6, y), p(a, wide + 0.6, z)], roof);
    b.quad([p(a, -0.6, z - 0.9), p(c, -0.6, y - 0.9), p(c, wide + 0.6, y - 0.9), p(a, wide + 0.6, z - 0.9)], soffit);
    for (const q of [-0.6, wide + 0.6]) b.quad([p(a, q, z - 0.95), p(c, q, y - 0.95), p(c, q, y + 0.05), p(a, q, z + 0.05)], steel);
  }
  for (const a of [0, length]) b.quad([p(a, -0.6, roofAt(a) - 0.95), p(a, wide + 0.6, roofAt(a) - 0.95), p(a, wide + 0.6, roofAt(a) + 0.05), p(a, -0.6, roofAt(a) + 0.05)], steel);
  const bays = 4;
  for (let i = 0; i <= bays; i++) for (const q of [0.6, wide - 0.6]) {
    const a = 0.6 + ((length - 1.2) * i) / bays;
    b.block(p(a, q, g - 0.5), dir, 1, 1, roofAt(a) - g - 0.4, steel);
  }
  // A lower flight runs to a landing at the far end, then turns back up.
  const foot = up > 0 ? length - 5 : 5, turn = up > 0 ? 17 : length - 9, half = (g + walk) / 2;
  const flight = (from, to, z, y, q) => {
    const n = detail ? 22 : 8;
    for (let i = 0; i < n; i++) {
      const a = from + ((to - from) * (i + 0.5)) / n, rise = z + ((y - z) * (i + 1)) / n;
      b.block(p(a, q, rise - 0.9), dir, Math.abs(to - from) / n + 0.05, 7, 0.9, 0xa7a5a0);
    }
    for (const d of [-3.6, 3.6]) {
      b.tube(p(from, q + d, z + 3.4), p(to, q + d, y + 3.4), 0.12, dark, 0.12, 4);
      if (detail) for (let i = 0; i <= 12; i++) {
        const a = from + ((to - from) * i) / 12, y0 = z + ((y - z) * i) / 12;
        b.tube(p(a, q + d, y0), p(a, q + d, y0 + 3.4), 0.06, dark, 0.06, 3);
      }
    }
  };
  flight(foot, turn, g + 0.2, half, wide - 5);
  flight(turn, foot, half, walk, 5);
  b.block(p(turn - up * 3, wide / 2, half - 0.9), dir, 6, wide - 2, 0.9, 0xa7a5a0);
  // Elevator towers of dark framed glass.
  for (const [a, q] of h.lifts) {
    b.block(p(a, q, g - 0.5), dir, 9.4, 8.6, 61 - g, 0x476a6b, roof);
    for (const x of [-4.7, 0, 4.7]) for (const y of [-4.35, 4.35]) b.block(p(a + x, q + y, g), dir, 0.4, 0.3, 60.4 - g, dark);
    for (const y of [-4.35, 0, 4.35]) for (const x of [-4.75, 4.75]) b.block(p(a + x, q + y, g), dir, 0.3, 0.4, 60.4 - g, dark);
    for (let z = g + 9; z < 60; z += 9) b.block(p(a, q, z), dir, 9.8, 9, 0.4, dark);
  }
}

function northHouse(b, ground, detail) {
  const h = houses.north, { p, dir } = h, g = ground(...p(6, 8, 0).slice(0, 2));
  // Walkway past the elevators to the platform.
  b.quad([p(48, 9, 41.35), p(92, 9, 41.35), p(92, 19, 41.35), p(48, 19, 41.35)], 0xb4b2ac);
  b.block(p(70, 14, 39.6), dir, 44, 10, 1.6, concrete);
  for (const q of [9, 19]) b.tube(p(54, q, 44.8), p(92, q, 44.8), 0.12, dark, 0.12, 4);
  // Banded block booth beside the entrance.
  for (let i = 0; i < 6; i++) b.block(p(13, 19, g + i * 1.9 - (i ? 0 : 0.5)), dir, 21, 17, i ? 1.9 : 2.4, i % 2 ? band : block);
  for (const q of [14.6, 18.6]) b.block(p(2.45, q, g + 3.6), dir, 0.2, 2.7, 3.2, 0xb0a27c);
  b.block(p(2.45, 24.6, g), dir, 0.2, 3.2, 7, dark);
  entrance(b, p, dir, g, (d, o, z) => p(1 - o, 5.4 + d, z), true, detail);
}
function southHouse(b, ground, detail) {
  const h = houses.south, { p, dir } = h, g = ground(...p(18, 16, 0).slice(0, 2));
  for (let i = 0; i < 6; i++) b.block(p(29, 6, g + i * 1.9 - (i ? 0 : 0.5)), dir, 18, 11, i ? 1.9 : 2.4, i % 2 ? band : block);
  entrance(b, p, dir, g, (d, o, z) => p(12 - d, h.wide + o, z), false, detail);
  if (detail) for (let i = 0; i < 6; i++) { const c = p(i * 6 - 2, h.wide + 9, g - 0.3); b.tube(c, [c[0], c[1], g + 3.6], 0.42, 0x9aa2a4, 0.42, 9); }
  // Glazed shelter on the platform beyond the stair.
  const z = 52;
  b.quad([p(52, 4.6, z - 0.3), p(92, 4.6, z - 0.3), p(92, 13, z + 0.3), p(52, 13, z + 0.3)], 0xc6d6da);
  for (let a = 52; a <= 92; a += 5) b.block(p(a, 8.8, z - 0.5), dir, 0.35, 8.8, 0.4, steel);
  for (let a = 53; a <= 92; a += 9.5) for (const q of [5, 12.6]) b.block(p(a, q, 41.3), dir, 0.6, 0.6, z - 41.8, steel);
}
// A dark portal with a wide opening. `spot(d, o, z)` runs along the front.
function entrance(b, p, [u, v], g, spot, end, detail) {
  const along = end ? [v, -u] : [u, v];
  for (const d of [-6, 5.6]) b.block(spot(d, 0.2, g), along, d < 0 ? 4 : 1, 0.8, 11.6, dark);
  b.block(spot(0, 0.2, g + 8.4), along, 12.4, 0.8, 3.2, dark);
  if (detail) for (const d of [-1.5, 1.5]) b.block(spot(d + 1, -9, g), along, 2.3, 2, 6, 0xb8bec0);
}

function nameplate(ctx, w, h) {
  ctx.fillStyle = "#1c7a53"; ctx.fillRect(0, 0, w, h * 0.62);
  ctx.fillStyle = "#f4f5f2"; ctx.fillRect(0, h * 0.62, w, h);
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.font = `600 ${h * 0.44}px Helvetica, Arial, sans-serif`; ctx.fillText("LECHMERE", w / 2, h * 0.33);
  ctx.fillStyle = "#1c7a53"; ctx.font = `600 ${h * 0.21}px Helvetica, Arial, sans-serif`; ctx.fillText("GREEN LINE - ALL TRAINS", w / 2, h * 0.82);
}

export function lechmereStation(group, x, y, terrain) {
  if (!nearLechmere(x, y)) return;
  // Without terrain the ground lies flat at zero, so lower everything to match.
  const flat = terrain?.enabled ? 0 : 15, ground = (e, n) => (flat ? flat : terrain.elevationAt(e, n));
  const detail = nearLechmere(x, y, 900), b = batch();
  deck(b, detail);
  for (const s of piers) pierAt(b, s, ground, detail);
  overhead(b, detail);
  platforms(b, detail);
  for (const h of Object.values(houses)) house(b, h, ground, detail);
  northHouse(b, ground, detail);
  southHouse(b, ground, detail);
  const model = b.mesh("Lechmere station");
  model.position.y = -flat;
  group.add(model);
  if (!detail) return;
  const sign = (at, out, w, t) => { const m = panel("Lechmere sign", at, out, w, t, [512, 128], nameplate); m.position.y -= flat; group.add(m); };
  const { north, south } = houses, g = (h, a, q) => ground(...h.p(a, q, 0).slice(0, 2));
  sign(north.p(0.3, 5.4, g(north, 6, 8) + 10), [-north.dir[0], -north.dir[1]], 9, 2.25);
  sign(south.p(12, south.wide + 0.8, g(south, 18, 16) + 10), south.out, 9, 2.25);
  for (const s of [23.4, 25.2, 27]) for (const side of [-1, 1]) {
    const o = side < 0 ? 0.9 : width(s) - 0.9, u = heading(s, o), c = place(s, o);
    // Face the platform, and the street on the other side.
    for (const face of [-1, 1]) sign([c[0] + u[1] * side * face * -0.1, c[1] - u[0] * side * face * -0.1, level(s) + 7.4], [u[1] * side * face * -1, -u[0] * side * face * -1], 9, 2.25);
  }
}
