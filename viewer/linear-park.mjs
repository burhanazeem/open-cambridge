// Tables, chairs and glider benches on the brick terrace in Linear Park, east
// of Cameron Avenue. Their places and turns come from three photographs of
// December 30, 2026, solved together and tied to City trees and the landscape
// plan. walk/linear-park.md lists what is measured and estimated.
import * as T from "three";
import { addBarrier } from "./bridge-barriers.mjs";
import { batch, paving } from "./place-kit.mjs";

export const site = { x: -4757, y: 7179 };
export const nearLinearPark = (x, y) => Math.hypot(x - site.x, y - site.y) <= 900;

// East, north, and the way each seat faces in degrees counterclockwise from east.
export const tables = [[-4786, 7173.2], [-4777.1, 7178.4], [-4769.2, 7174.5], [-4747.6, 7183.6]];
export const chairs = [
  [-4787.47, 7175.35, 306], [-4784.14, 7174.82, 221], [-4779.59, 7178.18, 10], [-4774.72, 7179.56, 192],
  [-4771.12, 7176.91, 318], [-4766.5, 7174.84, 193], [-4750.3, 7183.5, 2], [-4744.8, 7184.2, 192],
];
export const armchairs = [[-4761.04, 7179.85, 271], [-4756.29, 7179.93, 234], [-4740.56, 7179.44, 294], [-4736.26, 7178.98, 232]];
export const gliders = [[-4767.3, 7185.6, 264.5], [-4727.6, 7182.4, 264.5]];
// Feet. Spreads are outside to outside at the ground.
export const size = {
  table: { height: 2.4, top: 2.4, base: 1.38, post: 0.2 },
  chair: { height: 2.67, spread: 1.98, seat: 1.42 },
  armchair: { height: 2.74, wide: 2.1, deep: 1.79, seat: 1.42 },
  glider: { height: 2.8, length: 6.6, seat: 1.32 },
};

// The terrace, on the axes of sheet LD-41 of the landscape plans. `u` runs along the plan
// and `v` up it, in feet from the plan's own corner near the gateway piers.
const turn = (-5.47 * Math.PI) / 180, origin = [-4757.9, 7181.2];
// Walk's paving is a little above the terrain.
const LIFT = 0.41, EDGE = 0.67;
export const onPlan = (u, v) => [origin[0] + u * Math.cos(turn) - v * Math.sin(turn), origin[1] + u * Math.sin(turn) + v * Math.cos(turn)];
// Both long edges follow the photographs where they show the brick, and the
// plan beyond that.
const south = [[-37.6, -10.7], [-32.9, -10.7], [-30.6, -11.5], [-29.4, -13], [-29, -15.3], [-22.9, -14.2], [-13.6, -12.4], [3.2, -9.2], [19, -5.7], [30.6, -3.5], [45.3, -0.6], [55.9, 1.9]];
const north = [[-37.6, -4.4], [-32.9, -4.3], [-30, -2.4], [-28.5, -0.3], [-26.6, 0.5], [-24.2, 2.3], [-20.6, 4], [-15.1, 5.6], [-7, 5.6], [-4.7, 4.4], [-1.5, 2.6], [0.5, 2.4], [2.6, 2.8], [4.5, 4.2], [5.2, 5.2],
  [14.6, 5.4], [15.6, 4.2], [17.4, 3.2], [19, 2.9], [21, 3.3], [23.2, 4.9], [33, 5.2], [52, 5.6], [53, 3.5], [55.9, 1.9]];
const at = (line, u) => {
  let i = 1;
  while (i < line.length - 1 && line[i][0] < u) i++;
  const [a, b] = line[i - 1], [c, d] = line[i];
  return b + ((d - b) * (u - a)) / (c - a);
};
export function onTerrace(x, y) {
  const a = x - origin[0], b = y - origin[1], u = a * Math.cos(turn) + b * Math.sin(turn), v = b * Math.cos(turn) - a * Math.sin(turn);
  return u > south[0][0] && u < south.at(-1)[0] && v > at(south, u) && v < at(north, u);
}

// Bricks eight inches by four, laid across the path in staggered courses.
export function brick(c, w, along) {
  const tones = ["#a0634e", "#956049", "#a87058", "#876350", "#a47a60", "#7a6a5e", "#a9674f", "#8f6c54"], n = 12, t = w / n;
  c.fillStyle = "#6f5a50";
  c.fillRect(0, 0, w, w);
  let k = 7;
  for (let i = 0; i < n; i++) for (let j = -1; j < n / 2; j++) {
    k = (k * 29 + 11) % 211;
    c.fillStyle = tones[(j < 0 ? i * 5 : k) % tones.length];
    const a = i * t + 1, b = (j + (i % 2) / 2) * 2 * t + 1;
    if (j < 0 && !(i % 2)) continue;
    // A brick cut by the tile's edge matches its other half.
    if (i % 2 && j === n / 2 - 1) c.fillStyle = tones[(i * 5) % tones.length];
    along ? c.fillRect(b, a, 2 * t - 2, t - 2) : c.fillRect(a, b, t - 2, 2 * t - 2);
  }
}

function terrace(g, ground) {
  const field = [], edge = [], steps = 190, [a, z] = [south[0][0], south.at(-1)[0] - 0.05];
  for (let i = 0; i <= steps; i++) {
    const u = a + ((z - a) * i) / steps, s = at(south, u), n = Math.max(at(north, u), s), e = Math.min(s + EDGE, n);
    field.push(Array.from({ length: 8 }, (_, k) => onPlan(u, e + ((n - e) * k) / 7)));
    edge.push([onPlan(u, s), onPlan(u, e)]);
  }
  g.add(paving("Linear Park terrace, brick", field, ground, LIFT, 4, (c, w) => brick(c, w, false), 0x9c5d4a));
  g.add(paving("Linear Park terrace, edge course", edge, ground, LIFT, 4, (c, w) => brick(c, w, false), 0xa9604b));
}

const PALE = 0xcfccca, SHADE = 0xb9b5b4, BLACK = 0x1d1e20, WORN = 0x36393c;

// Shapes are given as [forward, left, up] from the middle of each piece.
export function piece(b, [x, y, face = 0], ground) {
  const c = Math.cos((face * Math.PI) / 180), s = Math.sin((face * Math.PI) / 180), z = ground(x, y) + LIFT;
  const put = ([f, l, h]) => [x + f * c - l * s, y + f * s + l * c, z + h];
  const bar = (p, q, r, color, sides = 6) => b.tube(put(p), put(q), r, color, r, sides);
  // Bent metal: a smooth line through the points, with `n` pieces to each.
  const pipe = (points, r, color, sides = 6, n = 1) => {
    const line = n > 1 ? new T.CatmullRomCurve3(points.map((q) => new T.Vector3(...q)), false, "centripetal").getPoints((points.length - 1) * n).map((q) => q.toArray()) : points;
    for (let i = 1; i < line.length; i++) bar(line[i - 1], line[i], r, color, sides);
  };
  // A thin strip along points, `wide` measured to the left.
  const strip = (line, l, wide, color) => {
    for (let i = 1; i < line.length; i++) {
      const [p, h] = line[i - 1], [q, k] = line[i];
      b.quad([put([p, l - wide / 2, h]), put([p, l + wide / 2, h]), put([q, l + wide / 2, k]), put([q, l - wide / 2, k])], color);
    }
  };
  const disc = (h, t, r, color, rise = 0, sides = 28) => {
    const ring = (m, w) => Array.from({ length: sides }, (_, i) => put([m * Math.cos((i * 2 * Math.PI) / sides), m * Math.sin((i * 2 * Math.PI) / sides), w]));
    b.loft(ring(r, h), ring(r - rise, h + t), color);
  };
  const box = ([f, l, h], fw, lw, t, color) => b.block(put([f, l, h]), [c, s], fw, lw, t, color);
  return { put, bar, pipe, strip, disc, box, quad: (q, color) => b.quad(q.map(put), color) };
}

function table(b, spot, ground) {
  const p = piece(b, spot, ground), { height, top, base, post } = size.table;
  p.disc(0, 0.05, base / 2, SHADE, 0.05);
  p.bar([0, 0, 0.04], [0, 0, height - 0.06], post / 2, PALE, 12);
  p.disc(height - 0.06, 0.06, top / 2, PALE, 0.01, 40);
}

function chair(b, spot, ground) {
  const p = piece(b, spot, ground), { spread, seat, height } = size.chair, r = 0.045, f = spread / 2 - r;
  for (const m of [-1, 1]) {
    // One pipe makes the front leg and the arm, which runs back to the hoop.
    p.pipe([[f, m * f, 0], [0.74, m * 0.86, seat - 0.06], [0.66, m * 0.93, 1.72], [0.55, m * 0.95, 1.88], [0.34, m * 0.95, 1.96], [-0.5, m * 0.9, 2], [-0.79, m * 0.78, 1.98]], r, PALE, 6, 2);
    p.pipe([[-f, m * f, 0], [-0.68, m * 0.8, 1.56]], r, PALE);
    for (const q of [f, -f]) p.bar([q, m * f, 0], [q, m * f, 0.05], r + 0.012, 0x6d6a69);
    // Seat rail, turning up into the back.
    p.pipe([[0.74, m * 0.62, seat - 0.04], [0.68, m * 0.8, seat - 0.04], [-0.3, m * 0.78, seat - 0.07], [-0.55, m * 0.77, seat + 0.04], [-0.68, m * 0.78, 1.66], [-0.82, m * 0.78, 2.1], [-0.91, m * 0.73, 2.38], [-0.96, m * 0.58, 2.57], [-0.98, m * 0.36, height - r - 0.01], [-0.98, 0, height - r]], r, PALE, 6, 2);
  }
  p.pipe([[0.74, -0.62, seat - 0.04], [0.79, 0, seat - 0.04], [0.74, 0.62, seat - 0.04]], r, PALE);
  // Three seat panels with the two grooves between them, dished a little.
  for (const [q, w] of [[0.5, 0.42], [0.05, 0.42], [-0.38, 0.36]]) for (let i = 0; i < 6; i++) {
    const a = -0.76 + (i * 1.52) / 6, z = a + 1.52 / 6, d = (l) => seat - 0.05 + 0.07 * (l / 0.76) ** 2 - (q < 0 ? 0.02 : 0);
    p.quad([[q - w / 2, a, d(a)], [q + w / 2, a, d(a)], [q + w / 2, z, d(z)], [q - w / 2, z, d(z)]], PALE);
  }
  // Two back panels, curved around the sitter.
  const lean = (h) => -0.68 - (h - 1.66) * 0.32;
  for (const [low, high] of [[1.62, 1.97], [2.05, 2.43]]) for (let i = 0; i < 6; i++) {
    const a = -0.75 + i * 0.25, z = a + 0.25, d = (l, h) => [lean(h) - 0.07 * (1 - (l / 0.75) ** 2), l * (h > 2.3 ? 0.93 : 1), h];
    p.quad([d(a, low), d(z, low), d(z, high), d(a, high)], i % 5 ? PALE : SHADE);
  }
}

// Side view of the black armchair's slats, from the scroll behind the
// shoulders down to the roll under the knees.
const SCROLL = [[-1.1, 2.48], [-1.2, 2.51], [-1.26, 2.61], [-1.2, 2.71], [-1.09, 2.74], [-0.98, 2.66], [-0.88, 2.42], [-0.76, 2.1], [-0.63, 1.78], [-0.48, 1.56], [-0.26, 1.43], [0.05, 1.37],
  [0.38, 1.38], [0.7, 1.42], [0.9, 1.38], [0.99, 1.26], [0.96, 1.14], [0.85, 1.08]];

function armchair(b, spot, ground) {
  const p = piece(b, spot, ground), { wide, deep } = size.armchair, w = wide / 2 - 0.06, f = deep / 2, slats = 10;
  for (let i = 0; i < slats; i++) p.strip(SCROLL, -w + 0.15 + (i * (2 * w - 0.3)) / (slats - 1), 0.158, i % 2 ? BLACK : WORN);
  for (const m of [-1, 1]) {
    const l = m * w;
    p.pipe(SCROLL.slice(3, -3).map(([a, h]) => [a, l, h - 0.03]), 0.05, BLACK);
    // Round castings close the scroll and the roll.
    for (const [a, h, r] of [[-1.11, 2.6, 0.14], [0.84, 1.25, 0.15]]) {
      p.bar([a, l - m * 0.03, h], [a, l + m * 0.05, h], r, BLACK, 12);
      for (let k = 0; k < 4; k++) {
        const t = (k * Math.PI) / 4, [c, s] = [Math.cos(t) * r * 0.85, Math.sin(t) * r * 0.85];
        p.bar([a - c, l + m * 0.055, h - s], [a + c, l + m * 0.055, h + s], 0.014, WORN, 4);
      }
    }
    p.pipe([[-0.8, l, 2.2], [-0.64, l, 2.02], [-0.34, l, 1.95], [0.22, l, 1.98], [0.42, l, 1.93], [0.53, l, 1.8], [0.55, l, 1.62], [0.46, l, 1.48], [0.3, l, 1.43]], 0.05, BLACK, 6, 2);
    p.pipe([[-0.5, l, 1.5], [-0.56, l, 1], [-0.64, l, 0.55], [-f, l, 0.05]], 0.065, BLACK, 6, 2);
    p.pipe([[0.66, l, 1.2], [0.64, l, 0.85], [0.69, l, 0.45], [f, l, 0.05]], 0.065, BLACK, 6, 2);
    for (const q of [-1, 1]) p.box([q * f, l, 0], 0.3, 0.17, 0.05, BLACK);
    // The arch between the legs dips to a shell, which holds the crossbar.
    p.pipe([[-0.7, l, 0.38], [-0.5, l, 0.6], [-0.28, l, 0.68], [-0.1, l, 0.63], [0.02, l, 0.55], [0.14, l, 0.63], [0.32, l, 0.68], [0.54, l, 0.6], [0.72, l, 0.38]], 0.045, BLACK, 6, 2);
    for (let k = -2; k <= 2; k++) p.bar([0.02, l, 0.6], [0.02 + 0.15 * Math.sin(k * 0.6), l, 0.6 + 0.16 * Math.cos(k * 0.6)], 0.032, BLACK, 5);
    for (let k = -1; k <= 1; k++) p.bar([0.3, l, 1.43], [0.22 + k * 0.08, l, 1.6], 0.028, BLACK, 5);
  }
  p.bar([0.02, -w, 0.62], [0.02, w, 0.62], 0.035, BLACK);
}

function glider(b, spot, ground) {
  const p = piece(b, spot, ground), { length, seat, height } = size.glider, l = length / 2 - 0.09, w = l - 0.1;
  const back = (h) => -0.55 - (h - seat) * 0.3, [low, high] = [1.58, height - 0.16];
  for (const m of [-1, 1]) {
    const q = m * l;
    p.box([0.86, q, 0.1], 0.17, 0.17, 1.84, BLACK);
    p.box([-0.66, q, 0.1], 0.17, 0.17, 1.3, BLACK);
    p.box([0.1, q, 0.1], 1.6, 0.1, 0.1, BLACK);
    p.box([0.05, q, 1.94], 1.92, 0.22, 0.09, BLACK);
    p.box([0.1, q, seat - 0.2], 1.6, 0.1, 0.16, BLACK);
    p.pipe([[-0.55, q, seat - 0.1], [back(height), q, height]], 0.085, BLACK, 4);
    // The seat swings on links from a fixed hoop inside each end.
    const h = m * (l - 0.42);
    p.pipe([[-0.32, h, 0], [-0.32, h, 0.85], [-0.22, h, 1], [0.32, h, 1], [0.42, h, 0.85], [0.42, h, 0]], 0.06, BLACK);
    for (const a of [-0.28, 0.38]) p.bar([a, h + m * 0.12, 0.95], [a + 0.18, h + m * 0.28, 0.2], 0.04, WORN, 4);
  }
  p.box([0.42, 0, 0.26], 0.12, 2 * l - 0.84, 0.12, BLACK);
  for (let i = 0; i < 7; i++) p.box([-0.5 + i * 0.22, 0, seat - 0.05 + (i < 2 || i > 5 ? 0.02 : 0)], 0.17, 2 * l, 0.05, i % 2 ? BLACK : WORN);
  for (const [h, r] of [[low, 0.06], [height - 0.07, 0.085]]) p.bar([back(h), -w, h], [back(h), w, h], r, BLACK, 4);
  // Arches spring from the middle and from both lower corners, and cross.
  for (const [r, rise] of [[1.45, 0.58], [2.1, 0.82], [2.75, 1]]) for (const m of [-1, 0, 1]) {
    const n = m ? 9 : 18;
    p.pipe(Array.from({ length: n + 1 }, (_, i) => {
      const t = (i * Math.PI) / 18, h = low + (high - low) * rise * Math.sin(t);
      return [back(h), m * w - (m || 1) * r * Math.cos(t), h];
    }), 0.035, BLACK, 4);
  }
}

export function linearPark(g, x, y, terrain) {
  if (!nearLinearPark(x, y)) return null;
  const ground = (a, b) => terrain.elevationAt(a, b);
  terrace(g, ground);
  const b = batch();
  for (const t of tables) table(b, t, ground);
  for (const c of chairs) chair(b, c, ground);
  for (const c of armchairs) armchair(b, c, ground);
  for (const c of gliders) glider(b, c, ground);
  const m = b.mesh("Linear Park tables and chairs");
  g.add(m);
  // People walk around every piece and can't jump it like a rail.
  for (const [[a, c, face = 0], long, wide, tall] of [...tables.map((t) => [t, 0.01, 1.4, 2.4]), ...chairs.map((t) => [t, 1, 1.2, 2.6]), ...armchairs.map((t) => [t, 1, 1.4, 2.7]), ...gliders.map((t) => [t, 5, 1.6, 2.8])]) {
    const t = ((face + 90) * Math.PI) / 180, u = (Math.cos(t) * long) / 2, v = (Math.sin(t) * long) / 2;
    addBarrier(m, [[a - u, c - v], [a + u, c + v]], wide, tall, undefined, true);
  }
  return m;
}
