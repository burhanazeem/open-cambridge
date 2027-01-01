// The Charles River Esplanade: lagoon bridges, timber docks and the Fiedler footbridge.
// Positions come from Boston's shoreline map and the 2025 state aerial. Photographs guide
// the arches, railings and colors. Sources and estimates are in boston/esplanade.md.
import * as T from "three";

const STONE = 0x9b9484, CAP = 0xc3bcab, SHADE = 0x1f2b2e, IRON = 0x2b3331;
const PLANK = 0xb3a78f, SEAM = 0x8f836d, PILE = 0x4a4338, GRANITE = 0xc4beb0;
const SALMON = 0xd48a68, SALMON_SHADE = 0xad6a4d, WALK = 0xb9b2a4;
const WATER = -4.9;

// Axis from bank to bank, width, height of the bank. `open` bridges span mapped water. The
// shoreline map runs land under the others, so their arches are drawn as deep shade.
export const lagoonBridges = [
  { name: "Storrow Lagoon, west", from: [7409, -8890], to: [7425, -8943], width: 16.4, bank: 4.4 },
  { name: "Storrow Lagoon, east", from: [8364, -8536], to: [8386, -8592], width: 16.6, bank: 3.5 },
  { name: "Canoeway", from: [9346, -8146], to: [9364, -8201], width: 13.8, bank: 4.7 },
  { name: "Canoeway, Hatch lawn", from: [9994, -7818], to: [10043, -7860], width: 14, bank: 5.2, open: true },
  { name: "Lagoon mouth", from: [10156, -7536], to: [10212, -7531], width: 15, bank: 5.5 },
];

// Fixed docks cover shapes already in the shoreline map. Floats lie on open water beside them.
export const docks = [
  { name: "Gloucester Street landing", ring: [7049, -9035, 7001, -9053, 6993, -9032, 7105, -8991, 7113, -9012, 7064, -9031, 7066, -9037, 7052, -9041], bank: 5.4 },
  { name: "Fiedler Dock", ring: [9836, -7698, 9813, -7678, 9769, -7733, 9753, -7721, 9862, -7584, 9876, -7596, 9823, -7665, 9847, -7686], bank: 5.05 },
  { name: "Union Boat Club dock", ring: [10396, -7316, 10369, -7306, 10403, -7199, 10428, -7207, 10419, -7237, 10440, -7243, 10437, -7256, 10411, -7264], bank: 5 },
  { name: "Community Boating south dock", ring: [10541, -6932, 10511, -6921, 10503, -6948, 10478, -6942, 10500, -6866, 10525, -6872, 10516, -6903, 10531, -6907], bank: 4.85 },
  { name: "Community Boating walkway", ring: [10497, -6313, 10504, -6312, 10516, -6415, 10498, -6478, 10467, -6592, 10423, -6711, 10417, -6709, 10464, -6576, 10510, -6411], bank: 4.9 },
];
export const floats = [
  [10404, -7222, 10412, -7222, 10425, -7165, 10417, -7163],
  [10246, -7395, 10262, -7399, 10277, -7341, 10262, -7337],
  [10266, -7362, 10290, -7368, 10288, -7376, 10264, -7370],
  [10338, -6756, 10435, -6778, 10440, -6752, 10343, -6730],
];

// Center of the walking surface and its rise above the ground. Each end folds back under itself.
export const fiedler = [
  [10372, -7904, 1], [10340, -7908, 5], [10312, -7909, 8], [10299, -7903, 9.4], [10303, -7895, 10.4], [10320, -7891, 12],
  [10360, -7889, 15.4], [10400, -7893, 18], [10440, -7904, 19.4], [10480, -7922, 19.8], [10520, -7948, 19], [10550, -7975, 17],
  [10570, -8002, 14.2], [10585, -8030, 11], [10592, -8046, 9.2], [10586, -8055, 8], [10577, -8049, 6.8], [10562, -8021, 3.6], [10551, -7998, 1],
];
const fiedlerPiers = [[10372, -7889], [10430, -7901], [10500, -7934], [10545, -7970], [10576, -8012]];

// Hatch Shell plaza and lawn, bridge landings, docks and the footbridge: [x, y, x, y, radius].
const gaps = [
  ...lagoonBridges.map(({ from, to, width }) => {
    const l = Math.hypot(to[0] - from[0], to[1] - from[1]), u = (to[0] - from[0]) / l, v = (to[1] - from[1]) / l;
    return [from[0] - 25 * u, from[1] - 25 * v, to[0] + 25 * u, to[1] + 25 * v, width / 2 + 7];
  }),
  [7040, -9060, 7090, -9040, 30], [9815, -7665, 9862, -7705, 24], [10388, -7300, 10450, -7215, 22], [10500, -6900, 10560, -6925, 22],
  [10430, -6740, 10520, -6420, 30], [10260, -7370, 10312, -7370, 28],
  [10345, -7600, 10375, -7755, 92], [10390, -7470, 10395, -7500, 98],
  ...fiedler.slice(1).map(([x, y], i) => [fiedler[i][0], fiedler[i][1], x, y, 12]),
];
export function esplanadeGap(x, y, room = 0) {
  if (x < 5990 || x > 10800 || y < -9450 || y > -5950) return false;
  return gaps.some(([a, b, c, d, r]) => {
    const u = c - a, v = d - b, t = Math.max(0, Math.min(1, ((x - a) * u + (y - b) * v) / (u * u + v * v)));
    return Math.hypot(x - a - t * u, y - b - t * v) < r + room;
  });
}
// The park is grass under scattered shade trees. Keep a steady share of the planted bank.
export function esplanadeOpen(x, y, room = 0) {
  if (x < 6040 || y < -9400 || y > -6020) return false;
  if (esplanadeGap(x, y, room)) return true;
  const s = Math.sin(Math.round(x) * 12.9898 + Math.round(y) * 78.233) * 43758.5453;
  return s - Math.floor(s) > 0.34;
}

// One mesh of its own: nothing here has windows, so it needs none of the city walls' window data.
export function esplanade({ batch, kit, hazy, tops, groundAt, detailed }) {
  const b = batch(false), k = kit(b);
  const at = ([x, y], h) => [x, h, -y];
  const both = k.face; // the material shows both sides
  const grown = (ring, d) => {
    const n = ring.length / 2, p = Array.from({ length: n }, (_, i) => [ring[2 * i], ring[2 * i + 1]]);
    const area = p.reduce((s, [x, y], i) => { const [u, v] = p[(i + 1) % n]; return s + x * v - y * u; }, 0), side = area > 0 ? 1 : -1;
    return p.flatMap(([x, y], i) => {
      const [a, b] = p[(i + n - 1) % n], [c, e] = p[(i + 1) % n], l = Math.hypot(x - a, y - b), m = Math.hypot(c - x, e - y);
      const s = [(y - b) / l, (a - x) / l], t = [(e - y) / m, (x - c) / m], q = Math.max(0.35, 1 + s[0] * t[0] + s[1] * t[1]);
      return [x + side * d * (s[0] + t[0]) / q, y + side * d * (s[1] + t[1]) / q];
    });
  };
  const plain = { windows: false };

  for (const bridge of lagoonBridges) {
    const { from, to, width, bank, open } = bridge, span = Math.hypot(to[0] - from[0], to[1] - from[1]);
    const u = (to[0] - from[0]) / span, v = (to[1] - from[1]) / span, n = detailed ? 20 : 10, half = width / 2;
    const spot = (s, d) => [from[0] + u * s - v * d, from[1] + v * s + u * d];
    const deck = (s) => bank + 0.35 + 3.9 * (1 - (2 * s / span - 1) ** 2);
    // A low segmental arch between solid abutments.
    const a = 0.15 * span, b = 0.85 * span, arch = (s) => s <= a || s >= b ? WATER - 1 : WATER + 1.2 + (deck(span / 2) - 1.7 - WATER - 1.2) * Math.sqrt(Math.max(0, 1 - ((s - span / 2) / (b - a) * 2) ** 2));
    const stations = [...new Set([...Array.from({ length: n + 1 }, (_, i) => span * i / n), a, a + 0.01, b - 0.01, b])].sort((x, y) => x - y);
    for (let i = 1; i < stations.length; i++) {
      const s = stations[i - 1], t = stations[i], [low, next] = [arch(s), arch(t)];
      if (t - s < 0.02) { both([at(spot(s, -half), low), at(spot(s, half), low), at(spot(s, half), next), at(spot(s, -half), next)], STONE); continue; }
      both([at(spot(s, -half), deck(s)), at(spot(t, -half), deck(t)), at(spot(t, half), deck(t)), at(spot(s, half), deck(s))], WALK);
      both([at(spot(s, -half), low), at(spot(t, -half), next), at(spot(t, half), next), at(spot(s, half), low)], SHADE);
      for (const d of [-half, half]) {
        const e = d * 1.035, r = d * 1.05;
        both([at(spot(s, e), low), at(spot(t, e), next), at(spot(t, e), deck(t)), at(spot(s, e), deck(s))], STONE);
        // Projecting stone cap below the railing.
        both([at(spot(s, r), deck(s) - 0.5), at(spot(t, r), deck(t) - 0.5), at(spot(t, r), deck(t) + 0.3), at(spot(s, r), deck(s) + 0.3)], CAP);
        both([at(spot(s, r), deck(s) + 0.3), at(spot(t, r), deck(t) + 0.3), at(spot(t, d * 0.93), deck(t) + 0.3), at(spot(s, d * 0.93), deck(s) + 0.3)], CAP);
        if (!open && low > WATER) both([at(spot(s, d * 1.01), WATER - 1), at(spot(t, d * 1.01), WATER - 1), at(spot(t, d * 1.01), next), at(spot(s, d * 1.01), low)], SHADE);
        if (detailed && low > WATER) both([at(spot(s, r), low), at(spot(t, r), next), at(spot(t, r), next + 0.9), at(spot(s, r), low + 0.9)], CAP);
        for (const h of [0.75, 3.7]) k.bar(at(spot(s, d * 0.96), deck(s) + h), at(spot(t, d * 0.96), deck(t) + h), 0.18, IRON);
      }
    }
    const posts = Math.round(span / (detailed ? 1.5 : 7));
    for (let i = 0; i <= posts; i++) for (const d of [-half, half]) {
      const s = span * i / posts, p = spot(s, d * 0.96);
      k.bar(at(p, deck(s) + 0.3), at(p, deck(s) + 3.75), i % 6 ? 0.1 : 0.26, IRON);
    }
    // Flared ends meet the paths.
    for (const [s, out] of [[0, -9], [span, 9]])
      both([at(spot(s, -half), deck(s)), at(spot(s, half), deck(s)), at(spot(s + out, half + 5), bank + 0.12), at(spot(s + out, -half - 5), bank + 0.12)], WALK);
  }

  const timber = (ring, lo, top) => {
    const edge = grown(ring, 0.6);
    k.prism(edge, lo, top, SEAM, { ...plain, roof: PLANK });
    if (!detailed) return;
    // Two darker joints follow the longest side, enough to read as boards.
    const n = ring.length / 2;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, p = [edge[2 * i], edge[2 * i + 1]], q = [edge[2 * j], edge[2 * j + 1]], l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (l < 20) continue;
      for (let s = 6; s < l; s += 16) {
        const x = p[0] + (q[0] - p[0]) * s / l, y = p[1] + (q[1] - p[1]) * s / l;
        k.bar([x, WATER - 1, -y], [x, top + 0.9, -y], 0.9, PILE);
      }
      k.bar(at(p, top + 0.12), at(q, top + 0.12), 0.45, SEAM);
    }
  };
  for (const { ring, bank } of docks) {
    k.prism(grown(ring, 0.25), WATER - 2, bank - 1.4, SHADE, plain);
    timber(ring, bank - 1.6, bank + 0.3);
  }
  for (const ring of floats) timber(ring, WATER - 0.6, WATER + 1.5);

  // Granite steps at Gloucester Street and the paved landing beside the Hatch Shell.
  for (const [ring, top] of [[[7032, -9046, 7085, -9027, 7090, -9041, 7037, -9060], 5.75], [[10286, -7345, 10318, -7347, 10309, -7396, 10276, -7392], 5.6]])
    k.prism(ring, WATER - 2, top, GRANITE, plain);

  // Community Boating's fleet: bare masts along the walkway and a few boats on moorings.
  const boat = (x, y, turn) => {
    const c = Math.cos(turn), s = Math.sin(turn), p = (a, b) => [x + a * c - b * s, y + a * s + b * c];
    k.prism([[-7, -2.4], [2, -3], [7.5, 0], [2, 3], [-7, 2.4]].flatMap(([a, b]) => p(a, b)), WATER - 0.3, WATER + 1.7, 0xe9ebe8, { ...plain, roof: 0xcfd6d8 });
    k.bar(at(p(1.5, 0), WATER + 1.6), at(p(1.5, 0), WATER + 24), 0.28, 0xb9bdbd);
    k.bar(at(p(1.3, 0), WATER + 4.4), at(p(-6.4, 0), WATER + 4.2), 0.55, 0x3f6f9a);
  };
  for (let i = 0; i < 17; i++) boat(10478 - i * 3.1, -6530 - i * 9.4, 0.55);
  for (const [x, y] of [[10374, -6820], [10372, -6868], [10418, -6888], [10440, -6845], [10258, -6850], [10352, -6958], [10383, -6980]]) boat(x, y, 1.75);

  // Arthur Fiedler Footbridge. Solid concrete sides in the photographed salmon paint.
  const way = fiedler.map(([x, y, rise]) => [x, y, groundAt(x, y) + rise]);
  const normal = way.map((_, i) => {
    const [a, b] = way[Math.max(0, i - 1)], [c, d] = way[Math.min(way.length - 1, i + 1)], l = Math.hypot(c - a, d - b);
    return [-(d - b) / l, (c - a) / l];
  });
  const rib = (i, d, h) => [way[i][0] + normal[i][0] * d, way[i][2] + h, -(way[i][1] + normal[i][1] * d)];
  for (let i = 1; i < way.length; i++) {
    const j = i - 1, low = Math.min(fiedler[i][2], fiedler[j][2]) < 7;
    const strip = (d, h, e, g, hex) => both([rib(j, d, h), rib(i, d, h), rib(i, e, g), rib(j, e, g)], hex);
    strip(-4.6, 0, 4.6, 0, WALK);
    strip(-3.6, -2.2, 3.6, -2.2, SALMON_SHADE);
    for (const s of [-1, 1]) {
      strip(5.3 * s, -2.2, 5.3 * s, 3.5, SALMON);
      strip(4.6 * s, 0, 4.6 * s, 3.5, SALMON);
      strip(4.4 * s, 3.5, 5.5 * s, 3.5, 0xe0c3ad);
      strip(3.6 * s, -2.2, 5.3 * s, -2.2, SALMON_SHADE);
      if (low) strip(5.3 * s, -2.2, 5.3 * s, -9, SALMON_SHADE); // the low ramps are solid to the ground
    }
    tops.push([[-5.5, 5.5].flatMap((d) => [rib(j, d, 0), rib(i, d, 0)]).flatMap((_, q, all) => { const p = all[[0, 1, 3, 2][q]]; return [p[0], -p[2]]; }), Math.max(way[i][2], way[j][2]) + 3.5]);
  }
  for (const [x, y] of fiedlerPiers) {
    const near = way.reduce((a, b) => Math.hypot(b[0] - x, b[1] - y) < Math.hypot(a[0] - x, a[1] - y) ? b : a);
    k.prism(k.round(x, y, 1.9, 10), groundAt(x, y) - 1, near[2] - 2, SALMON, plain);
  }
  const mesh = b.mesh(hazy(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), "esplanade"));
  mesh.name = "Charles River Esplanade";
  return mesh;
}
