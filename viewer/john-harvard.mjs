// Daniel Chester French's seated John Harvard, in front of University Hall in Harvard Yard.
// The 2021 USGS lidar gives the position and height. The pose, chair, pedestal and lettering
// follow two openly licensed photographs. See walk/DISTRICT-HARVARD.md.
import { batch, panel } from "./place-kit.mjs";

// The middle of University Hall's west wall, and the direction he faces.
const WALL = [[-1404.7, -1353.3], [-1372.3, -1212.5]];
const length = Math.hypot(WALL[1][0] - WALL[0][0], WALL[1][1] - WALL[0][1]);
const out = [-(WALL[1][1] - WALL[0][1]) / length, (WALL[1][0] - WALL[0][0]) / length];
const AWAY = 7.3;
export const statue = { x: (WALL[0][0] + WALL[1][0]) / 2 + out[0] * AWAY, y: (WALL[0][1] + WALL[1][1]) / 2 + out[1] * AWAY, out };
export const SEAT = 4.7, HEIGHT = 9.9; // top of the bronze base, and of the head, above the paving

const STONE = 0xb5a89d, STONE_LIGHT = 0xc2b6ab, STONE_DARK = 0xa1958b;
const BRONZE = 0x40372e, LIT = 0x554a3d, DIM = 0x2b2621, WORN = 0x9c7d48, PAGE = 0x6a5c49;

// Feet above the bronze base. `a` runs toward his left, `o` forward.
function figure(b, at) {
  const t = (p, q, r, R = r, color = BRONZE, sides = 10) => b.tube(at(...p), at(...q), r, color, R, sides);
  const slab = (points, up, color, cap = color) => b.loft(points.map((p) => at(...p)), points.map(([a, o, h]) => at(a + up[0], o + up[1], h + up[2])), color, cap);

  // Armchair: turned legs, seat, arms and a tall carved back that leans away.
  for (const k of [-1, 1]) {
    t([k * 1.02, -1.35, 0], [k * 1.02, -1.4, 1.7], 0.13, 0.13, DIM, 6);
    t([k * 1.02, 0.35, 0], [k * 1.02, 0.35, 2.55], 0.12, 0.12, DIM, 6);
    t([k * 1.02, -1.35, 0.55], [k * 1.02, 0.35, 0.55], 0.09, 0.09, DIM, 6);
    t([k * 1.05, -1.45, 2.65], [k * 1.05, 0.5, 2.6], 0.15, 0.17, BRONZE, 7);
    t([k * 1.02, -1.4, 1.6], [k * 0.98, -1.85, 4.35], 0.13, 0.11, DIM, 6);
  }
  slab([[-1.1, -1.45, 1.5], [1.1, -1.45, 1.5], [1.1, 0.45, 1.5], [-1.1, 0.45, 1.5]], [0, 0, 0.22], DIM);
  slab([[-1, -1.42, 1.7], [1, -1.42, 1.7], [1, -1.56, 1.7], [-1, -1.56, 1.7]], [0, -0.44, 2.75], BRONZE);
  slab([[-1.1, -1.8, 4.2], [1.1, -1.8, 4.2], [1.1, -1.98, 4.2], [-1.1, -1.98, 4.2]], [0, -0.05, 0.32], LIT);

  // The gown falls around the seat and over the left arm of the chair.
  const skirt = (h, w, back, front) => Array.from({ length: 14 }, (_, i) => {
    const s = (i / 14) * 2 * Math.PI, fold = i % 2 ? 1 : 0.9;
    return at(Math.cos(s) * w * fold, (front + back) / 2 + Math.sin(s) * (front - back) * 0.5 * fold, h);
  });
  b.loft(skirt(0.1, 1.0, -1.1, 0.85), skirt(1.9, 0.92, -1.15, 0.75), DIM, BRONZE);
  for (const [o, r] of [[-1.15, 0.2], [-0.8, 0.24], [-0.42, 0.21], [-0.08, 0.25], [0.24, 0.18]]) {
    t([1.24, o, 2.75], [1.3 + r * 0.3, o + 0.06, 0.45 + r], r, r * 1.15, o === -0.42 ? LIT : BRONZE, 7);
  }
  t([-1.18, -1.1, 2.7], [-1.2, -1.0, 0.8], 0.22, 0.26, BRONZE, 7);

  // Breeches, stockings and buckled shoes. His left foot reaches forward.
  for (const [k, knee, ankle] of [[-1, [-0.62, 1.0, 2.2], [-0.62, 1.02, 0.42]], [1, [0.52, 1.02, 2.24], [0.3, 1.52, 0.42]]]) {
    t([k * 0.42, -0.6, 2.12], knee, 0.5, 0.4, BRONZE, 12);
    t([knee[0], knee[1] - 0.12, knee[2] + 0.05], [knee[0], knee[1] + 0.06, knee[2] - 0.42], 0.42, 0.34, LIT, 12);
    for (let i = 0; i < 6; i++) {
      const s = i / 6 * 2 * Math.PI;
      t([knee[0] + Math.cos(s) * 0.3, knee[1] + 0.06 + Math.sin(s) * 0.3, knee[2] - 0.36], [knee[0] + Math.cos(s) * 0.33, knee[1] + 0.06 + Math.sin(s) * 0.33, knee[2] - 0.6], 0.1, 0.07, DIM, 5);
    }
    const calf = knee.map((v, i) => v + (ankle[i] - v) * 0.45);
    t([knee[0], knee[1] + 0.05, knee[2] - 0.35], [calf[0], calf[1] - 0.05, calf[2]], 0.24, 0.29, LIT, 11);
    t([calf[0], calf[1] - 0.05, calf[2]], ankle, 0.29, 0.16, LIT, 11);
    const toe = [ankle[0] + (k < 0 ? -0.12 : 0.02), ankle[1] + 0.78, 0.15];
    t([ankle[0], ankle[1] - 0.16, 0.2], [ankle[0], ankle[1] + 0.3, 0.24], 0.2, 0.22, BRONZE, 9);
    t([ankle[0], ankle[1] + 0.3, 0.24], toe, 0.22, 0.14, k > 0 ? WORN : LIT, 9);
    t([ankle[0], ankle[1] - 0.16, 0], [ankle[0], ankle[1] - 0.16, 0.2], 0.14, 0.17, DIM, 7);
    for (const s of [-1, 1]) t([ankle[0], ankle[1] + 0.26, 0.5], [ankle[0] + s * 0.24, ankle[1] + 0.3, 0.44], 0.06, 0.13, k > 0 ? 0x776040 : LIT, 6);
  }

  // Doublet with a row of buttons, belt, open gown and a square collar.
  t([0, -0.62, 1.95], [0, -0.66, 2.5], 0.68, 0.62, BRONZE, 14);
  t([0, -0.66, 2.46], [0, -0.67, 2.62], 0.66, 0.66, DIM, 14);
  t([0, -0.67, 2.6], [0, -0.78, 3.35], 0.62, 0.74, LIT, 14);
  t([0, -0.78, 3.35], [0, -0.82, 3.78], 0.74, 0.34, BRONZE, 14);
  slab([[-0.13, -0.02, 2.46], [0.13, -0.02, 2.46], [0.13, 0.03, 2.46], [-0.13, 0.03, 2.46]], [0, -0.01, 0.17], LIT);
  for (let i = 0; i < 6; i++) t([0, -0.06 - i * 0.012, 2.72 + i * 0.13], [0, 0.0 - i * 0.012, 2.72 + i * 0.13], 0.035, 0.03, DIM, 5);
  for (const k of [-1, 1]) {
    t([k * 0.5, -0.32, 3.5], [k * 0.62, -0.16, 2.2], 0.17, 0.24, BRONZE, 7);
    slab([[k * 0.05, -0.38, 3.72], [k * 0.42, -0.5, 3.72], [k * 0.45, -0.24, 3.5], [k * 0.08, -0.12, 3.46]], [0, 0, 0.06], LIT);
    // Full sleeves, cuffs and hands: one on the book, one on the chair arm.
    const elbow = [k * 1.08, -0.62, 2.78], hand = k < 0 ? [-0.62, 0.42, 2.76] : [1.02, 0.5, 2.82];
    t([k * 0.62, -0.8, 3.48], elbow, 0.31, 0.36, BRONZE, 11);
    t(elbow, hand.map((v, i) => v + (elbow[i] - v) * 0.22), 0.33, 0.25, LIT, 11);
    t(hand.map((v, i) => v + (elbow[i] - v) * 0.26), hand.map((v, i) => v + (elbow[i] - v) * 0.16), 0.25, 0.23, DIM, 11);
    t(hand.map((v, i) => v + (elbow[i] - v) * 0.16), hand, 0.13, 0.15, LIT, 8);
    for (let i = 0; i < 4; i++) t([hand[0] + (i - 1.5) * 0.075, hand[1], hand[2]], [hand[0] + (i - 1.5) * 0.09, hand[1] + 0.27, hand[2] - 0.07], 0.045, 0.035, LIT, 5);
  }
  // An open book rests on his right knee.
  slab([[-1.12, 0.1, 2.6], [-0.18, 0.1, 2.6], [-0.18, 0.92, 2.56], [-1.12, 0.92, 2.56]], [0, 0, 0.05], DIM);
  for (const [from, to] of [[-1.07, -0.67], [-0.63, -0.23]]) slab([[from, 0.14, 2.65], [to, 0.14, 2.65], [to, 0.88, 2.61], [from, 0.88, 2.61]], [0, 0, 0.09], PAGE, LIT);

  // Head in stacked rings: long hair, brow, nose, mustache and chin.
  t([0, -0.8, 3.7], [0, -0.74, 4.12], 0.21, 0.2, LIT, 10);
  const slice = (h, w, front, back) => Array.from({ length: 14 }, (_, i) => {
    const s = i / 14 * 2 * Math.PI, d = Math.sin(s);
    return at(Math.cos(s) * w, -0.72 + (d > 0 ? d * front : d * back), h);
  });
  const rows = [[4.02, 0.1, 0.24, 0.16], [4.14, 0.22, 0.32, 0.24], [4.34, 0.285, 0.34, 0.32], [4.56, 0.31, 0.34, 0.37], [4.76, 0.32, 0.345, 0.39], [4.95, 0.3, 0.3, 0.37], [5.1, 0.22, 0.2, 0.27], [5.18, 0.08, 0.07, 0.1]];
  for (let i = 1; i < rows.length; i++) b.loft(slice(...rows[i - 1]), slice(...rows[i]), i > 4 ? BRONZE : LIT);
  for (let i = 0; i < 9; i++) {
    const s = Math.PI * (1 + i / 8) + (i - 4) * 0.05;
    t([Math.cos(s) * 0.3, -0.74 + Math.sin(s) * 0.34, 4.86], [Math.cos(s) * 0.36, -0.78 + Math.sin(s) * 0.36, 3.92], 0.11, 0.08, i % 2 ? BRONZE : DIM, 6);
  }
  t([0, -0.4, 4.68], [0, -0.29, 4.5], 0.03, 0.065, LIT, 6);
  for (const k of [-1, 1]) {
    t([k * 0.05, -0.42, 4.7], [k * 0.2, -0.45, 4.69], 0.035, 0.03, DIM, 5);
    t([k * 0.01, -0.365, 4.41], [k * 0.1, -0.395, 4.4], 0.018, 0.012, BRONZE, 5);
  }
}

function lettering(c, w, h) {
  c.clearRect(0, 0, w, h);
  c.textAlign = "center";
  c.textBaseline = "alphabetic";
  const line = (y, parts, gap) => {
    const font = (size) => { c.font = `${size}px Georgia, "Times New Roman", serif`; };
    const letters = parts.flatMap(([text, size]) => [...text].map((letter) => {
      font(size);
      return { letter, size, wide: c.measureText(letter).width };
    }));
    let x = (w - letters.reduce((sum, l) => sum + l.wide + gap, -gap)) / 2;
    for (const { letter, size, wide } of letters) {
      font(size);
      c.fillStyle = "#695e56";
      c.fillText(letter, x + wide / 2, y);
      x += wide + gap;
    }
  };
  // Tall first letters, as cut in the granite.
  line(h * 0.32, [["J", 78], ["OHN ", 56], ["H", 78], ["ARVARD", 56]], 3);
  line(h * 0.62, [["FOUNDER", 36]], 5);
  line(h * 0.88, [["1638", 34]], 40);
}

function seal(c, w, h) {
  c.clearRect(0, 0, w, h);
  const oval = (r, color) => {
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(w / 2, h / 2, w * 0.49 * r, h * 0.49 * r, 0, 0, 7);
    c.fill();
  };
  oval(1, "#2c2822"); oval(0.95, "#4b4238"); oval(0.8, "#2f2a24"); oval(0.77, "#423a31");
  // A shield with three open books, only suggested.
  c.fillStyle = "#5c5142";
  c.beginPath();
  c.moveTo(w * 0.28, h * 0.3); c.lineTo(w * 0.72, h * 0.3); c.lineTo(w * 0.7, h * 0.56);
  c.quadraticCurveTo(w * 0.64, h * 0.7, w / 2, h * 0.76); c.quadraticCurveTo(w * 0.36, h * 0.7, w * 0.3, h * 0.56);
  c.fill();
  c.fillStyle = "#2f2a24";
  for (const [x, y] of [[0.4, 0.38], [0.6, 0.38], [0.5, 0.56]]) for (const s of [-1, 1]) c.fillRect(w * x + (s > 0 ? 2 : -w * 0.075 - 2), h * y, w * 0.075, h * 0.07);
}

export const nearHarvardStatue = (x, y) => Math.hypot(x - statue.x, y - statue.y) <= 900;

export function johnHarvard(group, x, y, terrain) {
  if (!nearHarvardStatue(x, y)) return;
  const b = batch(), dir = [-out[1], out[0]], ground = terrain.elevationAt(statue.x, statue.y) + 0.5;
  const at = (a, o, h) => [statue.x + dir[0] * a + out[0] * o, statue.y + dir[1] * a + out[1] * o, ground + h];
  // Worn granite setts around the step.
  for (let row = 0; row < 5; row++) {
    const w = 2.75 + row * 0.66, d = 3.2 + row * 0.66;
    for (const [from, to, turn] of [[[-w, d], [w, d], dir], [[-w, -d], [w, -d], dir], [[w, -d], [w, d], out], [[-w, -d], [-w, d], out]]) {
      const l = Math.hypot(to[0] - from[0], to[1] - from[1]), n = Math.round(l / 0.82);
      for (let i = 0; i < n; i++) {
        const s = (i + 0.5) / n, a = from[0] + (to[0] - from[0]) * s, o = from[1] + (to[1] - from[1]) * s, tint = (i * 7 + row * 11) % 5;
        const [X, Y] = at(a, o, 0);
        b.block([X, Y, terrain.elevationAt(X, Y) - 0.02], turn, l / n - 0.07, 0.58, 0.55 + (tint % 3) * 0.02, [0x8b8c8d, 0x7f8183, 0x969490, 0x888179, 0x9b9b9a][tint]);
      }
    }
  }
  // Granite step, moulded base, tapering die and carved band.
  const ring = (w, d, h) => [[-w, -d], [w, -d], [w, d], [-w, d]].map(([a, o]) => at(a / 2, o / 2, h));
  b.loft(ring(5.2, 6, -0.8), ring(5.1, 5.9, 0.6), STONE, STONE_LIGHT);
  b.loft(ring(3.95, 4.75, 0.6), ring(3.85, 4.65, 1.15), STONE_DARK, STONE);
  b.loft(ring(3.85, 4.65, 1.15), ring(3.62, 4.42, 1.32), STONE_LIGHT, STONE);
  b.loft(ring(3.62, 4.42, 1.32), ring(3.18, 3.98, 3.72), STONE);
  b.loft(ring(3.26, 4.06, 3.68), ring(3.26, 4.06, 3.86), STONE_DARK, STONE_LIGHT);
  for (let side = 0; side < 4; side++) {
    const wide = side % 2 ? 4.06 : 3.26, deep = (side % 2 ? 3.26 : 4.06) / 2, n = side % 2 ? 17 : 14, sign = side < 2 ? 1 : -1;
    for (let i = 0; i < n; i++) {
      const s = ((i + 0.5) / n - 0.5) * wide;
      const [a, o] = side % 2 ? [sign * deep, s] : [s, sign * deep];
      b.block(at(a, o, 3.7), side % 2 ? out : dir, wide / n * 0.62, 0.09, 0.14, STONE_LIGHT);
    }
  }
  b.loft(ring(3.2, 4, 3.86), ring(3.32, 4.12, 4.02), STONE_LIGHT, STONE);
  b.loft(ring(3.32, 4.12, 4.02), ring(3.05, 3.9, 4.3), STONE, STONE_LIGHT);
  b.loft(ring(3, 3.85, 4.3), ring(3, 3.85, SEAT), BRONZE, LIT);
  figure(b, (a, o, h) => at(a, o + 0.05, h + SEAT));

  // The faces lean back a little, and so do the letters and the seals.
  const lean = Math.atan2(0.22, 2.4), face = (h) => 2.21 - (h - 1.32) * 0.22 / 2.4;
  const flat = { transparent: true, alphaTest: 0.12, polygonOffset: true, polygonOffsetFactor: -2 };
  const name = panel("John Harvard, Founder, 1638", at(0, face(2.55) + 0.03, 2.55), out, 2.75, 1.5, [560, 306], lettering, flat);
  name.rotateX(-lean);
  const plaques = [1, -1].map((k) => {
    const plaque = panel("Bronze seal on the John Harvard pedestal", at(k * (face(2.6) - 0.4 + 0.05), 0, 2.6), dir.map((v) => v * k), 1.15, 1.5, [230, 300], seal, { ...flat, alphaTest: 0.5 });
    plaque.rotateX(-lean);
    return plaque;
  });
  group.add(b.mesh("John Harvard"), name, ...plaques);
}
