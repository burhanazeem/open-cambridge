// Paint one spray of leaves in a 512 x 512 cell. The twig enters at the left edge and
// runs right. Down on the sheet is down in the scene, so leaves hang from it.
import { groups, kinds, stemHeight } from "./leaf-shapes.mjs";

const TAU = 2 * Math.PI, size = 512;
const clamp = (x, a, b) => Math.min(Math.max(a, x), b);
function random(seed) {
  let a = seed | 0;
  return () => {
    a ^= a << 13;
    a ^= a >>> 17;
    a ^= a << 5;
    return (a >>> 0) / 4294967296;
  };
}

// Half outlines from the stem to the tip. The first number runs along the leaf, the
// second is the distance from the midrib. Mirrored to make the whole leaf.
const outlines = {
  oval: [[0.1, 0.42], [0.28, 0.9], [0.45, 1], [0.65, 0.82], [0.85, 0.38]],
  toothed: [[0.06, 0.4], [0.16, 0.62], [0.17, 0.78], [0.3, 0.84], [0.31, 1], [0.46, 0.88], [0.47, 0.98], [0.62, 0.68], [0.63, 0.78], [0.78, 0.38], [0.79, 0.46], [0.92, 0.1]],
  maple: [[-0.04, 0.2], [-0.1, 0.5], [0.08, 0.5], [0.06, 0.84], [0.24, 0.68], [0.36, 0.8], [0.5, 1], [0.48, 0.62], [0.64, 0.66], [0.54, 0.26], [0.72, 0.34], [0.78, 0.14]],
  oak: [[0.12, 0.12], [0.2, 0.52], [0.28, 0.5], [0.3, 0.2], [0.42, 0.86], [0.5, 0.84], [0.5, 0.28], [0.64, 1], [0.72, 0.92], [0.7, 0.3], [0.85, 0.56], [0.9, 0.2]],
  plane: [[-0.02, 0.3], [0, 0.62], [0.14, 0.6], [0.2, 0.96], [0.36, 0.72], [0.5, 1], [0.58, 0.9], [0.58, 0.5], [0.76, 0.46], [0.84, 0.16]],
  fan: [[0.36, 0.05], [0.76, 0.87], [0.92, 0.72], [1.05, 0.3], [0.88, 0.02]],
};
// Leaf length and half width in cell units, how many to draw, how firmly each turns
// to hang (0 follows the twig, 1 points straight down), and length of the leaf stalk.
const looks = {
  oval: { long: 42, wide: 13.5, count: 600, down: 0.62, stalk: 0.25 },
  toothed: { long: 38, wide: 11.5, count: 700, down: 0.6, stalk: 0.18 },
  maple: { long: 58, wide: 32, count: 270, down: 0.72, stalk: 0.55 },
  oak: { long: 68, wide: 21, count: 300, down: 0.5, stalk: 0.14 },
  plane: { long: 68, wide: 38, count: 200, down: 0.7, stalk: 0.45 },
  fan: { long: 38, wide: 22, count: 480, down: 0.55, stalk: 0.5 },
  leaflets: { long: 92, wide: 19, count: 230, down: 0.6, stalk: 0 },
  needles: { long: 44, wide: 13, count: 520, down: 0, stalk: 0 },
};

export function leafSpray(g, cell) {
  const kind = kinds[cell], r = random(5733 + 617 * cell);
  g.beginPath();
  g.rect(3, 3, size - 6, size - 6);
  g.clip();
  if (kind === "shrub") return shrub(g, r);
  const look = looks[kind], flat = kind === "needles";
  const middle = size * (1 - stemHeight), points = [];
  const stroke = (list, width) => {
    g.strokeStyle = "#50452f";
    g.lineWidth = width;
    g.beginPath();
    g.moveTo(list[0].x, list[0].y);
    for (const p of list.slice(1)) g.lineTo(p.x, p.y);
    g.stroke();
  };
  // A twig that starts along one angle and sinks as it goes. Returns points along it.
  const twig = (x, y, angle, long, sink, depth) => {
    const list = [{ x, y, a: angle, depth, end: 0 }], n = 14;
    for (let i = 1; i <= n; i++) {
      const a = angle + (flat ? 0 : sink * (i / n) * Math.cos(angle)) + (r() - 0.5) * 0.12;
      x += (Math.cos(a) * long) / n;
      y += (Math.sin(a) * long) / n;
      list.push({ x, y, a, depth, end: i / n });
    }
    return list;
  };
  const main = twig(4, middle, flat ? 0.02 : -0.16, 415, 0.42, 0);
  const all = [[main, 4.2]];
  for (let i = 0; i < 15; i++) {
    const t = 0.06 + (0.88 * i) / 15, p = main[Math.round(t * 14)], side = i % 2 ? 1 : -1;
    const long = (flat ? 165 : 205) * (1 - 0.6 * t) * (0.8 + 0.35 * r()) * (side < 0 && !flat ? 0.78 : 1);
    const list = twig(p.x, p.y, p.a + side * (0.75 + 0.4 * r()), long, 0.75, r());
    all.push([list, 2]);
    // Finer twigs fill the space between.
    for (const k of [5, 9]) all.push([twig(list[k].x, list[k].y, list[k].a + (k === 5 ? -side : side) * (0.6 + 0.4 * r()), long * 0.42, 0.7, list[0].depth), 1.3]);
  }
  for (const [list, width] of all) {
    stroke(list, width);
    points.push(...list.slice(list === main ? 3 : 2));
  }
  // Shorter, more numerous leaves open small gaps at the edge of the
  // spray while preserving its core. Fine leaves need a lighter touch
  // so their strokes survive on the smaller phone sheet.
  const fine = flat || kind === "leaflets";
  const scale = fine ? 0.88 : 0.8;
  const count = Math.round(look.count * (fine ? 1.45 : 2));
  const leaves = Array.from({ length: count }, (_, i) => {
    const p = points[Math.floor(r() * points.length)], side = i % 2 ? 1 : -1;
    // Turn from the twig's side toward straight down, each by its own amount.
    const out = p.a + side * (0.55 + 0.7 * r()), turn = clamp(look.down + (r() - 0.5) * 0.55, 0, 1);
    const x = Math.cos(out) * (1 - turn), y = Math.sin(out) * (1 - turn) + turn;
    // Smaller toward the end of the twig, which also keeps the cell's edge clear.
    const long = look.long * scale * (0.72 + 0.5 * r()) * (p.x > 430 ? 0.8 : 1);
    return { x: p.x + (r() - 0.5) * 7, y: p.y + (r() - 0.5) * 7, angle: Math.atan2(y, x) + (r() - 0.5) * 0.3, long, wide: look.wide * (long / look.long) * (0.62 + 0.42 * r()), depth: (p.depth + r()) / 2 };
  }).sort((a, b) => a.depth - b.depth);
  for (const p of leaves) {
    // Leaves behind are in the shade of those in front. Undersides below are darker.
    const light = (0.26 + 0.42 * p.depth + 0.2 * (1 - p.y / size)) * (0.76 + 0.42 * r()) + r() ** 8 * 0.45;
    paint(g, r, kind, p, light);
  }
}

// One leaf, or one short row of needles or leaflets.
function paint(g, r, kind, { x, y, angle, long, wide }, light) {
  const look = looks[kind];
  const hue = r() * 15 - 7, c = Math.cos(angle), s = Math.sin(angle);
  const color = (l) => `rgb(${clamp(7 + 108 * l + hue, 14, 230) | 0},${clamp(26 + 124 * l + hue * 0.28, 32, 235) | 0},${clamp(15 + 51 * l - hue * 0.3, 16, 136) | 0})`;
  const at = (u, v) => [x + c * u * long - s * v * wide, y + s * u * long + c * v * wide];
  if (kind === "needles") {
    g.strokeStyle = color(light);
    g.lineWidth = 2.1;
    g.beginPath();
    for (let i = 0; i < 9; i++) for (const side of [-1, 1]) {
      g.moveTo(...at(i * 0.09, 0));
      g.lineTo(...at(i * 0.09 + 0.3, side * (0.75 + 0.25 * r())));
    }
    g.stroke();
    return;
  }
  if (kind === "leaflets") {
    // Paired leaflets along one stalk leave more daylight through a fine crown.
    g.fillStyle = color(light);
    g.beginPath();
    for (let i = 0; i < 8; i++) for (const side of [-1, 1]) {
      const u = 0.08 + i * 0.115, reach = side * (i > 5 ? 0.8 : 1);
      g.moveTo(...at(u, 0));
      g.quadraticCurveTo(...at(u - 0.02, reach * 0.62), ...at(u + 0.075, reach));
      g.quadraticCurveTo(...at(u + 0.1, reach * 0.4), ...at(u, 0));
    }
    g.fill();
    return;
  }
  const stalk = look.stalk, half = outlines[kind], tip = kind === "fan" ? [0.88, 0] : [1, 0];
  const place = ([u, v], side) => at(stalk + u * (1 - stalk * 0.4), v * side);
  if (stalk > 0.3) {
    g.strokeStyle = color(light * 0.8 + 0.1);
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(...place([0, 0], 1));
    g.stroke();
  }
  // Fold each leaf a little along the midrib, so its halves catch different light.
  const fold = (r() - 0.5) * 0.17;
  for (const side of [-1, 1]) {
    g.fillStyle = color(light + side * fold);
    g.beginPath();
    g.moveTo(...place([0, 0], side));
    for (const p of half) g.lineTo(...place(p, side));
    g.lineTo(...place(tip, side));
    // Overlap the midrib so no gap shows between the halves.
    g.lineTo(...place([0.5, -0.05], side));
    g.fill();
  }
}

// Many sprays seen from far off, for a card that stands in for all of them. Each one is a
// clump of leaves, lit on top and dark beneath, with a little sky between clumps.
export function leafGroup(g, cell) {
  const kind = groups[cell - kinds.length], r = random(9371 + 433 * cell), look = looks[kind], level = kind === "needles";
  g.beginPath();
  g.rect(4, 4, size - 8, size - 8);
  g.clip();
  const count = 34, clumps = Array.from({ length: count }, (_, i) => {
    const a = i * 2.4 + r() * 0.5, d = Math.sqrt((i + 0.5) / count) * (0.86 + 0.16 * r());
    return { x: size / 2 + Math.cos(a) * d * 192, y: size / 2 + Math.sin(a) * d * 182, depth: r() };
  }).sort((a, b) => a.depth - b.depth);
  // A crown's core is drawn with the middle of this cell, so leave no gaps there.
  g.fillStyle = "#22391b";
  g.beginPath();
  g.ellipse(size / 2, size / 2, 158, 150, 0, 0, TAU);
  if (!level) g.fill();
  for (const c of clumps) for (let i = 0; i < 30; i++) {
    const a = r() * TAU, d = Math.sqrt(r()), x = c.x + Math.cos(a) * d * 58, y = c.y + Math.sin(a) * d * 44;
    const long = look.long * 0.5 * (0.75 + 0.5 * r()), side = Math.cos(a) * (level ? 1 : 0.7);
    const light = (0.35 + 0.4 * c.depth - 0.2 * Math.sin(a) * d + 0.12 * (1 - y / size)) * (0.78 + 0.4 * r());
    paint(g, r, kind, { x, y, angle: Math.atan2(level ? 0.15 : 0.9, side), long, wide: look.wide * (long / look.long) * 0.95 }, light);
  }
}

// Shrubs grow up from the ground, so their cells keep an upright, rounded clump.
function shrub(g, r) {
  g.translate(18, 18);
  g.scale(0.93, 0.93);
  const twig = (x, y, u, v, w, color) => {
    g.strokeStyle = color;
    g.lineWidth = w;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x * 0.47 + u * 0.53 + (r() - 0.5) * 23, (y + v) / 2 + 5, u, v);
    g.stroke();
  };
  const leaf = (x, y, angle, long, w, l) => {
    const dx = long * Math.cos(angle), dy = long * Math.sin(angle), wx = -w * Math.sin(angle), wy = w * Math.cos(angle), hue = r() * 15 - 7;
    g.fillStyle = `rgb(${clamp(7 + 108 * l + hue, 14, 230) | 0},${clamp(26 + 124 * l + hue * 0.28, 32, 235) | 0},${clamp(15 + 51 * l - hue * 0.3, 16, 136) | 0})`;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + dx * 0.45 + wx, y + dy * 0.45 + wy, x + dx, y + dy);
    g.quadraticCurveTo(x + dx * 0.61 - wx * 0.85, y + dy * 0.61 - wy * 0.85, x, y);
    g.fill();
  };
  const sprays = Array.from({ length: 28 }, (_, i) => {
    const phase = i * 2.39996 + r(), rad = Math.sqrt((i + 0.25) / 28) * (0.83 + 0.19 * r());
    const x = 256 + Math.cos(phase) * rad * 188, y = 272 + Math.sin(phase) * rad * 155 + Math.abs(x - 256) * 0.14;
    twig(255, 398 + r() * 43, x, y, 1 + r() * 2, "#544833");
    return { x, y, v: r() };
  }).sort((a, b) => b.y - a.y);
  for (const s of sprays) {
    const base = 0.24 + s.v * 0.33 + (1 - s.y / 512) * 0.37;
    for (let j = 0; j < 16; j++) {
      const angle = r() * TAU, d = Math.sqrt(r()) * 52, x = s.x + Math.cos(angle) * d, y = s.y + Math.sin(angle) * d, a = angle + (r() - 0.5) * 1.6;
      twig(s.x, s.y, x, y, 1.35, "#484329");
      const ambient = base * (0.65 + 0.53 * r()) + (s.y - y) * 0.002, L = 13 + r() * 8;
      for (let i = 0; i < 11; i++) {
        const along = (i * 0.081 - 0.5) * L * 2;
        leaf(x + along * Math.cos(a), y + along * Math.sin(a), (i % 2 ? -1 : 1) * (0.45 + r() * 1.2) + a, L * (0.7 + 0.5 * r()), L * 0.53, ambient * (0.74 + 0.48 * r()) + r() ** 8 * 0.55);
      }
    }
  }
}
