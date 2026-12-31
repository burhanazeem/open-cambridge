// The Civil War Monument on Cambridge Common, with Lincoln under its canopy and
// a soldier on top, inside its paved circle. The 2021 USGS lidar gives the
// place, the turn and the heights. Shapes follow openly licensed photographs.
// What is measured and what is estimated is listed in walk/cambridge-common.md.
import { batch, herringbone, paving } from "./place-kit.mjs";

const TURN = (-52.5 * Math.PI) / 180; // the side Lincoln and the soldier face
export const monument = { x: -2261.6, y: -597.8, out: [Math.cos(TURN), Math.sin(TURN)] };
export const plaza = { x: -2258, y: -600.8, r: 86.3, ring: [44.4, 50.2] };
export const HEIGHT = 58.7; // top of the soldier's head above the paving
export const PLINTH = 48.8, FLOOR = 15.5;
// Granite benches along the edge of the circle, and posts on the pale ring.
export const benches = [[-2176, -616], [-2178.5, -629], [-2184, -640.5], [-2191.5, -651.5], [-2252, -683], [-2264, -683.5], [-2276, -682], [-2220.5, -525.5], [-2209.5, -532], [-2181, -567], [-2176.5, -577.5], [-2341, -582.5], [-2341, -594], [-2326.5, -648.5], [-2320.5, -655.5]];
export const lamps = [[-2262.5, -556], [-2219, -574], [-2213.5, -621], [-2250.5, -650], [-2294.5, -631.5], [-2300.5, -584.5]];

const GRANITE = 0xc3c1b8, LIGHT = 0xd2d0c7, SHADE = 0xa9a79f, DARK = 0x8f8d86, BRONZE = 0x2c2621, LETTER = 0x6d6048;
const LINCOLN = 0x342f2a, COAT = 0x453e37, IRON = 0x202326, SOIL = 0x55402f, GREEN = 0x4b5f34;

function pale(c, w) {
  c.fillStyle = "#a5a7a4";
  c.fillRect(0, 0, w, w);
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
    c.fillStyle = ["#c2c3be", "#cbccc7", "#b9bbb7", "#c6c6c1"][(i * 3 + j * 5) % 4];
    c.fillRect(i * 128 + 3, j * 128 + 3, 122, 122);
  }
}

// One side of the monument: s runs to the statue's left, o outward, h up.
const sideOf = (ground, k) => {
  const [u, v] = monument.out, c = [1, 0, -1, 0][k], s = [0, 1, 0, -1][k];
  const o = [u * c - v * s, u * s + v * c], l = [-o[1], o[0]];
  const at = (a, d, h) => [monument.x + l[0] * a + o[0] * d, monument.y + l[1] * a + o[1] * d, ground + h];
  return Object.assign(at, { o, l });
};

// A square with its corners cut off by `cut`, as a ring of eight points.
const octagon = (at, half, cut, h) => [[half - cut, half], [-half + cut, half], [-half, half - cut], [-half, -half + cut], [-half + cut, -half], [half - cut, -half], [half, -half + cut], [half, half - cut]].map(([a, o]) => at(a, o, h));
const square = (at, half, h) => [[half, half], [-half, half], [-half, -half], [half, -half]].map(([a, o]) => at(a, o, h));

function star(b, at, a, d, h, r, color) {
  for (let i = 0; i < 5; i++) {
    const t = (i * 2 * Math.PI) / 5, p = (q, m) => at(a + m * Math.sin(q), d, h + m * Math.cos(q));
    b.quad([at(a, d + 0.06, h), p(t - Math.PI / 5, r * 0.42), p(t, r), p(t + Math.PI / 5, r * 0.42)], color);
  }
}

// Bronze plaque. The names on it are shown only as lines.
function plaque(b, at, a, d, h, w, t, columns = 2) {
  const q = (x, X, y, Y, z, c) => b.quad([at(x, z, y), at(X, z, y), at(X, z, Y), at(x, z, Y)], c);
  q(a - w / 2, a + w / 2, h, h + t, d + 0.06, 0x191512);
  q(a - w / 2 + 0.1, a + w / 2 - 0.1, h + 0.1, h + t - 0.1, d + 0.1, BRONZE);
  const each = (w - 0.5) / columns;
  for (let k = 0; k < columns; k++) for (let i = 0; i < 9; i++) {
    const x = a - w / 2 + 0.25 + k * each, y = h + 0.32 + (i * (t - 0.6)) / 9, l = each * (0.62 + ((i * 7 + k * 5) % 6) * 0.05);
    q(x, x + l, y, y + 0.07, d + 0.13, LETTER);
  }
}

function base(b, ground) {
  const at = sideOf(ground, 0);
  // Three steps, then the die with its moulded foot and wide cap.
  b.loft(square(at, 14.9, 0), square(at, 14.8, 2.9), SHADE, LIGHT);
  b.loft(square(at, 13.9, 2.9), square(at, 13.8, 3.65), GRANITE, LIGHT);
  b.loft(square(at, 12.9, 3.65), square(at, 12.8, 4.4), GRANITE, LIGHT);
  b.loft(square(at, 7.1, 4.4), square(at, 7.1, 5.4), GRANITE, LIGHT);
  b.loft(square(at, 7.1, 5.4), square(at, 6.45, 6), LIGHT);
  b.loft(square(at, 6.4, 6), square(at, 6.4, 11.9), GRANITE);
  b.loft(square(at, 6.5, 11.6), square(at, 7.35, 12.2), SHADE);
  b.loft(square(at, 7.6, 12.2), square(at, 7.6, 12.85), LIGHT);
  b.loft(square(at, 7.6, 12.85), square(at, 7.1, 13.1), LIGHT);
  b.loft(square(at, 7, 13.1), square(at, 6.95, 14.3), GRANITE, LIGHT);
  b.loft(square(at, 6.55, 14.3), square(at, 6.5, FLOOR), GRANITE, LIGHT);
  for (let k = 0; k < 4; k++) {
    const side = sideOf(ground, k), [u, v] = side.l;
    b.block(side(0, 6.45, 6.2), [u, v], 6.9, 0.3, 5.2, LIGHT);
    // The rear and side tablets run larger than the front one.
    if (k === 0) plaque(b, side, 0, 6.6, 7.3, 5, 2.1, 1);
    else plaque(b, side, 0, 6.6, 6.9, 6.3, 3, 3);
    // A block on each diagonal, with a tablet on both long faces.
    const r = Math.SQRT1_2, d = [(side.o[0] + u) * r, (side.o[1] + v) * r], e = [-d[1], d[0]];
    const p = (a, o, h) => [monument.x + e[0] * a + d[0] * o, monument.y + e[1] * a + d[1] * o, ground + h];
    const ring = (w, from, to, h) => [[w, to], [-w, to], [-w, from], [w, from]].map(([a, o]) => p(a, o, h));
    b.loft(ring(2.75, 6, 15.5, 4.4), ring(2.75, 6, 15.5, 5.4), GRANITE, LIGHT);
    b.loft(ring(2.75, 6, 15.5, 5.4), ring(2.2, 6, 14.95, 6), LIGHT);
    b.loft(ring(2.2, 6, 14.95, 6), ring(2.15, 6, 14.9, 10.2), GRANITE);
    b.loft(ring(2.3, 6, 15.05, 10.2), ring(2.3, 6, 15.05, 10.45), LIGHT);
    b.loft(ring(2.3, 6, 15.05, 10.45), ring(1.5, 6, 14.2, 11.1), LIGHT);
    for (const s of [-1, 1]) {
      const face = (a, o, h) => p(s * o, 11.9 - s * a, h);
      plaque(b, face, 0, 2.2, 6.9, 4.8, 2.6);
    }
    const end = (a, o, h) => p(a, o, h);
    for (const [x, X, y, Y] of [[-1.2, 1.2, 6.9, 7.02], [-1.2, 1.2, 9.4, 9.52], [-1.2, -1.08, 6.9, 9.5], [1.08, 1.2, 6.9, 9.5]])
      b.quad([end(x, 14.98, y), end(X, 14.98, y), end(X, 14.98, Y), end(x, 14.98, Y)], DARK);
  }
}

// Open canopy: corner piers with fluted Ionic pilasters, an arch on each side.
function canopy(b, ground) {
  const R = 2.85, SPRING = 23.9, TOP = 27.7, W = 5.3, IN = 4;
  const main = sideOf(ground, 0);
  for (const x of [-1, 1]) for (const y of [-1, 1]) b.block(main(x * 4.08, y * 4.08, FLOOR), main.l, 2.45, 2.45, TOP - FLOOR, GRANITE);
  for (let k = 0; k < 4; k++) {
    const at = sideOf(ground, k), n = 14;
    const arc = (i, r = R) => { const t = Math.PI * (1 - i / n); return [r * Math.cos(t), SPRING + r * Math.sin(t)]; };
    for (let i = 0; i < n; i++) {
      const [a, y] = arc(i), [A, Y] = arc(i + 1);
      for (const d of [W, IN]) b.quad([at(a, d, y), at(A, d, Y), at(A, d, TOP), at(a, d, TOP)], GRANITE);
      b.quad([at(a, W, y), at(A, W, Y), at(A, IN, Y), at(a, IN, y)], SHADE);
      for (const [r0, r1, z, c] of [[R, R + 0.55, 0.16, LIGHT], [R + 0.6, R + 0.75, 0.24, LIGHT]]) {
        const [p, q, s, t] = [arc(i, r0), arc(i + 1, r0), arc(i + 1, r1), arc(i, r1)];
        b.quad([p, q, s, t].map(([x, h]) => at(x, W + z, Math.min(h, TOP))), c);
        b.quad([at(s[0], W, Math.min(s[1], TOP)), at(t[0], W, Math.min(t[1], TOP)), at(t[0], W + z, Math.min(t[1], TOP)), at(s[0], W + z, Math.min(s[1], TOP))], SHADE);
      }
    }
    // Imposts and the starred keystone.
    for (const s of [-1, 1]) for (const [h, w, z] of [[SPRING - 0.75, 0.75, 0.2], [SPRING - 0.35, 0.95, 0.34]]) b.block(at(s * (R + w / 2 - 0.08), W - 0.5, h), at.l, w, 1 + 2 * z, 0.36, LIGHT);
    b.loft([[-0.5, W], [0.5, W], [0.5, W + 0.55], [-0.5, W + 0.55]].map(([a, d]) => at(a, d, SPRING + R - 0.35)), [[-0.68, W], [0.68, W], [0.68, W + 0.65], [-0.68, W + 0.65]].map(([a, d]) => at(a, d, TOP)), LIGHT);
    star(b, at, 0, W + 0.66, TOP - 0.7, 0.42, SHADE);
    for (const s of [-1, 1]) {
      const c = s * 4.6;
      b.block(at(c, W + 0.15, FLOOR), at.l, 2.1, 0.95, 1.3, GRANITE, LIGHT);
      b.block(at(c, W + 0.13, FLOOR + 1.3), at.l, 1.9, 0.8, 0.35, LIGHT);
      b.block(at(c, W + 0.1, FLOOR + 1.6), at.l, 1.55, 0.6, 9.1, LIGHT);
      for (let i = 0; i < 6; i++) {
        const x = c - 0.55 + i * 0.22;
        b.quad([at(x - 0.045, W + 0.43, FLOOR + 1.9), at(x + 0.045, W + 0.43, FLOOR + 1.9), at(x + 0.045, W + 0.43, FLOOR + 10.3), at(x - 0.045, W + 0.43, FLOOR + 10.3)], SHADE);
      }
      b.block(at(c, W + 0.15, FLOOR + 10.7), at.l, 1.7, 0.75, 0.4, LIGHT);
      b.block(at(c, W + 0.18, FLOOR + 11.55), at.l, 2, 0.95, 0.65, LIGHT);
      for (const t of [-1, 1]) {
        b.tube(at(c + t * 0.82, W - 0.1, FLOOR + 11.3), at(c + t * 0.82, W + 0.62, FLOOR + 11.3), 0.42, LIGHT, 0.42, 12);
        b.tube(at(c + t * 0.82, W + 0.62, FLOOR + 11.3), at(c + t * 0.82, W + 0.7, FLOOR + 11.3), 0.17, SHADE, 0.17, 8);
      }
    }
    // Stars on the frieze, dentils under the cornice, and a gable.
    for (let i = -2; i <= 2; i++) star(b, at, i * 2.3, 5.72, 29.65, 0.38, SHADE);
    for (let i = 0; i < 26; i++) b.block(at(-5.6 + i * 0.448, 5.85, 30.3), at.l, 0.24, 0.3, 0.22, LIGHT);
    b.quad([at(-6, 5.8, 31), at(6, 5.8, 31), at(0, 5.8, 33.7)], GRANITE);
    for (const s of [-1, 1]) {
      const cut = (d) => [[s * 6.75, 31], [0, 33.75], [0, 34.3], [s * 6.75, 31.5]].map(([a, h]) => at(a, d, h));
      b.loft(cut(6.45), cut(0), LIGHT);
      const under = (d) => [[s * 6.2, 31], [0, 33.45], [0, 33.8], [s * 6.2, 31.35]].map(([a, h]) => at(a, d, h));
      b.loft(under(6.1), under(5), SHADE);
    }
  }
  b.loft(square(main, 5.45, TOP), square(main, 5.45, TOP + 0.9), LIGHT);
  b.quad(square(main, 5.3, TOP), SHADE);
  b.loft(square(main, 5.65, TOP + 0.9), square(main, 5.65, 30.5), GRANITE);
  b.loft(square(main, 5.8, 30.5), square(main, 6.4, 30.8), LIGHT);
  b.loft(square(main, 6.5, 30.8), square(main, 6.6, 31.1), LIGHT);
}

function shaft(b, ground) {
  const at = sideOf(ground, 0);
  const rows = [[4.7, 1.3, 31.5], [4.6, 1.3, 34.5], [4.1, 1.15, 34.8], [4.05, 1.15, 36], [3.65, 1, 36.6], [3.45, 0.95, 39.3], [3.6, 1, 39.5], [3.35, 0.95, 40.3], [3, 0.85, 40.7], [2.85, 0.8, 45.1], [3.35, 0.95, 45.7], [3.4, 0.95, 46.2], [2.7, 0.75, 46.6], [2.6, 0.7, 47.1]];
  for (let i = 1; i < rows.length; i++) b.loft(octagon(at, ...rows[i - 1]), octagon(at, ...rows[i]), i % 2 ? GRANITE : LIGHT, LIGHT);
  b.loft(square(at, 1.85, 47.1), square(at, 1.75, 47.6), GRANITE);
  b.loft(square(at, 2.15, 47.6), square(at, 2.1, 48), LIGHT);
  b.loft(square(at, 1.75, 48), square(at, 1.7, PLINTH), GRANITE, LIGHT);
  for (let k = 0; k < 4; k++) {
    const s = sideOf(ground, k);
    const frame = (w, y, Y, d, D) => {
      for (const [x, X, h, H] of [[-w, w, y - 0.12, y], [-w, w, Y, Y + 0.12], [-w - 0.12, -w, y - 0.12, Y + 0.12], [w, w + 0.12, y - 0.12, Y + 0.12]]) {
        const z = (q) => d + ((D - d) * (q - y)) / (Y - y);
        b.quad([s(x, z(h), h), s(X, z(h), h), s(X, z(H), H), s(x, z(H), H)], DARK);
      }
    };
    // Arms on the lower stage, a round seal on the upper one.
    frame(1.95, 37, 39, 3.68, 3.53);
    for (const t of [-1, 1]) {
      b.tube(s(-t * 1.5, 3.66, 37.4), s(t * 1.5, 3.62, 38.6), 0.1, LIGHT, 0.07, 6);
      b.tube(s(-t * 1.5, 3.66, 37.4), s(-t * 1.15, 3.66, 37.55), 0.2, LIGHT, 0.12, 6);
    }
    b.block(s(0, 3.62, 37.5), s.l, 0.8, 0.35, 0.95, LIGHT);
    frame(1.55, 41.4, 44.6, 3.02, 2.92);
    b.tube(s(0, 2.85, 43), s(0, 3.05, 43), 1.32, LIGHT, 1.32, 28);
    b.tube(s(0, 3.05, 43), s(0, 3.09, 43), 1.12, SHADE, 1.12, 28);
    b.tube(s(0, 3.09, 43), s(0, 3.14, 43), 0.88, LIGHT, 0.88, 24);
    b.block(s(0, 3.14, 42.65), s.l, 1.05, 0.12, 0.2, DARK);
    for (const a of [-0.3, 0.05, 0.35]) b.block(s(a, 3.14, 42.85), s.l, 0.12, 0.1, 0.5, DARK);
  }
}

// Standing figures six units tall. a runs to their left, o forward, h up.
function body(at, scale) {
  const p = ([a, o, h]) => at(a * scale, o * scale, h * scale);
  const oval = (a, o, w, d, h, fold = 0, n = 16) => Array.from({ length: n }, (_, i) => {
    const t = (i * 2 * Math.PI) / n, m = 1 - (i % 2) * fold;
    return p([a + Math.cos(t) * w * m, o + Math.sin(t) * d * m, h]);
  });
  return { p, oval, tube: (b, q, r, w, W, c, n = 9) => b.tube(p(q), p(r), w * scale, c, W * scale, n) };
}
function head(b, { oval, tube }, color, dark, h, hair) {
  tube(b, [0, 0, h - 0.95], [0, 0.03, h - 0.6], 0.17, 0.16, color);
  const rows = [[h - 0.82, 0.1, 0.12, 0.12], [h - 0.7, 0.2, 0.2, 0.06], [h - 0.45, 0.24, 0.27, 0.02], [h - 0.2, 0.25, 0.28, 0], [h - 0.05, 0.17, 0.2, 0], [h, 0.05, 0.06, 0]];
  for (let i = 1; i < rows.length; i++) {
    const [y, w, d, o] = rows[i - 1], [Y, W, D, O] = rows[i];
    b.loft(oval(0, o, w, d, y, 0, 12), oval(0, O, W, D, Y, 0, 12), i > 3 ? dark : color);
  }
  tube(b, [0, 0.27, h - 0.33], [0, 0.34, h - 0.46], 0.03, 0.05, color, 6);
  for (const s of [-1, 1]) {
    tube(b, [s * 0.04, 0.27, h - 0.31], [s * 0.17, 0.22, h - 0.32], 0.03, 0.02, dark, 5);
    tube(b, [s * 0.2, 0.02, h - 0.12], [s * 0.21, -0.02, h - 0.42], 0.07, hair * 0.6, dark, 6);
  }
  // Hair covers the crown and the back of the head.
  for (const [y, w, d, Y, W, D] of [[h - 0.62, 0.2, 0.18, h - 0.4, 0.27, 0.26], [h - 0.4, 0.27, 0.26, h - 0.12, 0.27, 0.28], [h - 0.12, 0.27, 0.28, h + 0.02, 0.15, 0.17]]) b.loft(oval(0, -0.07, w, d, y, 0.05, 14), oval(0, -0.06, W, D, Y, 0.05, 14), dark);
}

function soldier(b, ground) {
  const m = body((a, o, h) => sideOf(ground + PLINTH, 0)(a, o, h), (HEIGHT - PLINTH) / 6), { oval, tube, p } = m;
  // Trousers and boots below a long pleated overcoat.
  for (const [s, o] of [[-1, -0.05], [1, 0.22]]) {
    tube(b, [s * 0.27, o, 0.16], [s * 0.25, o * 0.6, 1.3], 0.2, 0.24, SHADE);
    tube(b, [s * 0.29, o - 0.12, 0.1], [s * 0.34, o + 0.42, 0.09], 0.17, 0.11, GRANITE, 8);
  }
  const coat = [[0.85, 0.8, 0.62, 0.1], [1.7, 0.76, 0.58, 0.09], [2.7, 0.66, 0.48, 0.05], [3.25, 0.6, 0.42, 0]];
  for (let i = 1; i < coat.length; i++) b.loft(oval(0, 0, coat[i - 1][1], coat[i - 1][2], coat[i - 1][0], coat[i - 1][3]), oval(0, 0, coat[i][1], coat[i][2], coat[i][0], coat[i][3]), i % 2 ? LIGHT : GRANITE);
  b.loft(oval(0, 0, 0.63, 0.45, 3.2), oval(0, 0, 0.63, 0.45, 3.38), DARK);
  b.loft(oval(0, 0, 0.6, 0.42, 3.35), oval(0, 0, 0.74, 0.44, 4.6), GRANITE);
  // The cape hangs over the shoulders and is thrown open at the arms.
  const cape = [[3.4, 1.12, 0.52, 0.07], [4.1, 1.05, 0.5, 0.05], [4.5, 0.93, 0.46, 0.03], [4.75, 0.72, 0.4, 0], [4.92, 0.42, 0.31, 0]];
  for (let i = 1; i < cape.length; i++) { const [h, w, d, f] = cape[i - 1], [H, W, D, F] = cape[i]; b.loft(oval(0, -0.1, w, d, h, f), oval(0, -0.08, W, D, H, F), i % 2 ? LIGHT : GRANITE); }
  b.loft(oval(0, -0.02, 0.34, 0.29, 4.85), oval(0, 0, 0.29, 0.27, 5.2), GRANITE);
  for (let i = 0; i < 3; i++) tube(b, [0, 0.36 - i * 0.04, 4.45 + i * 0.16], [0, 0.42 - i * 0.04, 4.45 + i * 0.16], 0.035, 0.03, DARK, 6);
  // Forearms cross over the muzzle of the grounded rifle.
  tube(b, [-0.98, 0.1, 3.85], [0.14, 0.62, 3.92], 0.25, 0.17, GRANITE);
  tube(b, [0.98, 0.1, 3.9], [-0.02, 0.62, 4.2], 0.25, 0.17, LIGHT);
  tube(b, [0.12, 0.62, 3.92], [0.36, 0.62, 3.95], 0.14, 0.09, LIGHT, 7);
  tube(b, [0, 0.64, 4.2], [-0.2, 0.66, 4.3], 0.14, 0.09, GRANITE, 7);
  tube(b, [0.14, 0.72, 3.8], [-0.3, 0.8, 1.2], 0.055, 0.08, DARK, 7);
  tube(b, [-0.3, 0.8, 1.2], [-0.52, 0.84, 0.04], 0.09, 0.17, SHADE, 7);
  b.loft([[-0.72, 0.32, 2.75], [-0.34, 0.52, 2.75], [-0.34, 0.6, 2.75], [-0.72, 0.42, 2.75]].map(p), [[-0.72, 0.32, 3.2], [-0.34, 0.52, 3.2], [-0.34, 0.6, 3.2], [-0.72, 0.42, 3.2]].map(p), SHADE);
  head(b, m, LIGHT, SHADE, 6, 0.08);
  tube(b, [-0.12, 0.27, 5.44], [0.12, 0.27, 5.44], 0.05, 0.05, SHADE, 6);
}

function lincoln(b, ground) {
  const at = sideOf(ground + FLOOR, 0);
  b.loft(square(at, 1.55, 0), square(at, 1.5, 1.1), LIGHT);
  b.loft(square(at, 1.35, 1.1), square(at, 1.35, 1.35), BRONZE);
  const m = body((a, o, h) => at(a, o, h + 1.35), 6.75 / 6), { oval, tube, p } = m;
  for (const [s, o] of [[-1, -0.08], [1, 0.12]]) {
    tube(b, [s * 0.21, o, 0.12], [s * 0.19, o * 0.4, 2.9], 0.15, 0.22, LINCOLN);
    tube(b, [s * 0.22, o - 0.14, 0.09], [s * 0.29, o + 0.4, 0.07], 0.12, 0.09, LINCOLN, 8);
  }
  b.loft(oval(0, 0, 0.36, 0.26, 2.8), oval(0, 0, 0.42, 0.28, 4.5), LINCOLN);
  // Frock coat, open down the front.
  const hem = (h, w, d) => Array.from({ length: 13 }, (_, i) => { const t = Math.PI * (0.62 + (i / 12) * 1.76), f = 1 - (i % 2) * 0.05; return [Math.cos(t) * w * f, Math.sin(t) * d * f, h]; });
  const rows = [hem(1.7, 0.56, 0.42), hem(2.9, 0.47, 0.36), hem(3.9, 0.52, 0.36), hem(4.75, 0.5, 0.3)];
  for (let j = 1; j < rows.length; j++) for (let i = 0; i < 12; i++) b.quad([rows[j - 1][i], rows[j - 1][i + 1], rows[j][i + 1], rows[j][i]].map(p), (i + j) % 3 ? COAT : LINCOLN);
  b.loft(oval(0, -0.02, 0.6, 0.31, 4.55), oval(0, 0, 0.2, 0.18, 5.05), COAT);
  // His left hand holds the lapel. The right arm goes behind his back.
  tube(b, [0.58, -0.02, 4.7], [0.74, 0.02, 3.75], 0.17, 0.15, COAT);
  tube(b, [0.74, 0.02, 3.75], [0.32, 0.36, 4.3], 0.15, 0.1, COAT);
  tube(b, [0.34, 0.35, 4.28], [0.24, 0.36, 4.42], 0.1, 0.07, LINCOLN, 7);
  tube(b, [-0.58, -0.02, 4.7], [-0.76, -0.12, 3.7], 0.17, 0.15, COAT);
  tube(b, [-0.76, -0.12, 3.7], [-0.32, -0.42, 3.3], 0.15, 0.11, COAT);
  head(b, m, COAT, LINCOLN, 5.95, 0.09);
}

// Rounded square used by the planting bed, its curb and the iron fence.
const bed = (half, n = 6, corner = 8) => {
  const at = sideOf(0, 0), r = Math.max(0.5, corner - (23.4 - half)), points = [];
  for (let k = 0; k < 4; k++) for (let i = 0; i <= n; i++) {
    const t = (k + i / n) * Math.PI / 2, [sx, sy] = [[1, 1], [-1, 1], [-1, -1], [1, -1]][k];
    points.push(at(sx * (half - r) + r * Math.cos(t), sy * (half - r) + r * Math.sin(t), 0).slice(0, 2));
  }
  return points;
};

function planting(b, ground) {
  const lift = (points, h) => points.map(([x, y]) => [x, y, ground + h]);
  b.loft(lift(bed(23.5), -0.8), lift(bed(23.4), 0.9), GRANITE, LIGHT);
  const rows = [[22.2, 0.92, GREEN], [20, 1.35, GREEN], [18.4, 1.75, SOIL], [15.4, 2.2, SOIL], [14.6, 2.3, SOIL]];
  for (let j = 1; j < rows.length; j++) {
    const a = lift(bed(rows[j - 1][0]), rows[j - 1][1]), c = lift(bed(rows[j][0]), rows[j][1]);
    a.forEach((q, i) => { const k = (i + 1) % a.length; b.quad([q, a[k], c[k], c[i]], j === 2 && i % 3 === 0 ? 0x5a4a30 : rows[j - 1][2]); });
  }
  // Low groundcover, thinner toward the steps.
  for (let i = 0; i < 260; i++) {
    const t = i * 2.39996, line = bed(21.4 - ((i * 13) % 30) / 10), [x, y] = line[Math.floor((t / (2 * Math.PI) % 1) * line.length)];
    const [X, Y] = line[(Math.floor((t / (2 * Math.PI) % 1) * line.length) + 1) % line.length], s = ((i * 29) % 100) / 100;
    b.tube([x + (X - x) * s, y + (Y - y) * s, ground + 0.95], [x + (X - x) * s, y + (Y - y) * s, ground + 1.75], 0.6, [0x4e6b35, 0x5c7a3d, 0x43602f][i % 3], 0.2, 5);
  }
  // Iron pickets with spear points inside the curb.
  const line = bed(22.3);
  line.forEach(([x, y], i) => {
    const [X, Y] = line[(i + 1) % line.length], l = Math.hypot(X - x, Y - y), n = Math.max(1, Math.round(l / 0.55));
    for (const h of [1.25, 3.6]) b.tube([x, y, ground + h], [X, Y, ground + h], 0.06, IRON, 0.06, 4);
    for (let k = 0; k < n; k++) {
      const px = x + ((X - x) * k) / n, py = y + ((Y - y) * k) / n;
      b.tube([px, py, ground + 0.85], [px, py, ground + 4.05], 0.045, IRON, 0.045, 4);
      b.tube([px, py, ground + 4.05], [px, py, ground + 4.4], 0.1, IRON, 0.01, 4);
    }
  });
}

function lamp(b, [x, y], floor) {
  const z = floor(x, y);
  b.tube([x, y, z - 0.3], [x, y, z + 1.1], 0.36, IRON, 0.28, 10);
  b.tube([x, y, z + 1.1], [x, y, z + 12.6], 0.19, IRON, 0.15, 8);
  b.tube([x, y, z + 10.2], [x, y, z + 10.8], 0.42, IRON, 0.42, 8);
  b.tube([x, y, z + 12.6], [x, y, z + 13.4], 0.22, 0xd4d8d4, 0.75, 12);
  b.tube([x, y, z + 13.4], [x, y, z + 13.6], 1.05, IRON, 0.95, 14);
}

export const nearMonument = (x, y) => Math.hypot(x - monument.x, y - monument.y) <= 900;

export function civilWarMonument(group, x, y, terrain) {
  if (!nearMonument(x, y)) return;
  // Walk's paved surfaces stand half a foot above the bare terrain.
  const floor = (a, c) => terrain.elevationAt(a, c) + 0.52, ground = floor(monument.x, monument.y) - 0.1;
  const ringAt = (r, n = 96) => Array.from({ length: n + 1 }, (_, i) => [plaza.x + r * Math.cos((i * 2 * Math.PI) / n), plaza.y + r * Math.sin((i * 2 * Math.PI) / n)]);
  const b = batch();
  const brick = paving("Civil War Monument circle, brick", [0.01, 10, 20, 30, 38, 46, 54, 62, 70, 78, plaza.r].map((r) => ringAt(r)), floor, 0.16, 5.3, herringbone, 0xa8533f);
  const band = paving("Civil War Monument circle, granite band", [plaza.ring[0], 47.3, plaza.ring[1]].map((r) => ringAt(r)), floor, 0.2, 5.8, pale, 0xc2c3be);
  base(b, ground);
  canopy(b, ground);
  shaft(b, ground);
  lincoln(b, ground);
  soldier(b, ground);
  planting(b, ground);
  for (const l of lamps) lamp(b, l, floor);
  for (const [X, Y] of benches) {
    const d = Math.hypot(X - plaza.x, Y - plaza.y), along = [-(Y - plaza.y) / d, (X - plaza.x) / d], z = floor(X, Y);
    b.block([X, Y, z - 0.4], along, 9.2, 2.2, 0.9, DARK);
    b.block([X, Y, z + 0.5], along, 10, 2.8, 1, 0xb5b0a4, 0xc6c1b5);
  }
  group.add(brick, band, b.mesh("Civil War Monument"));
}
