// The Edward A. Hatch Memorial Shell on the Charles River Esplanade.
// A sphere fitted to 2021 USGS lidar gives the dome. The scan and 2025 state aerial give the stage,
// ring building and terraces. Photographs guide the wood rings and stone. See boston/hatch-shell.md.
//
// Local feet from the center of the dome: u runs east along the open front, v runs back from it,
// and h is a NAVD88 height.
import * as T from "three";

export const CENTER = [10391.24, -7494.97, 10.93], RADIUS = 40.68, FRONT = -5.95, TURN = -13.7 * Math.PI / 180;
const C = Math.cos(TURN), S = Math.sin(TURN);
export const place = (u, v) => [CENTER[0] + C * u - S * v, CENTER[1] + S * u + C * v];
export const station = (x, y) => {
  const e = x - CENTER[0], n = y - CENTER[1];
  return [C * e + S * n, C * n - S * e];
};
// The building and its terraces.
export const footprint = (x, y, r = 0) => {
  const [u, v] = station(x, y);
  return Math.hypot(u, v) < 84 + r && v > -56 - r || Math.hypot(x - 10469, y + 7447) < 34 + r;
};
// Also keep planting off the oval lawn and out of the opening toward the lagoon.
export const clearing = (x, y, r = 0) => footprint(x, y, r) ||
  ((x - 10350) / (108 + r)) ** 2 + ((y + 7690) / (146 + r)) ** 2 < 1 || x > 10255 - r && x < 10340 + r && y > -7590 - r && y < -7440 + r;

export const STAGE = 12.3, RING_ROOF = 16.5, TERRACE = 7.5, GROUND = 6;
// Inner edges of the wood rings: radius and depth behind the front. Read from one photograph.
export const rings = [[38.5, 0], [34.9, 6], [31.8, 12], [28.6, 18], [25.6, 24], [22.1, 30], [18.4, 36], [14.5, 40]];

const SHELL = 0x8d7d77, SHELL_LIGHT = 0x91817b, RIM = 0xb3a49b, GRANITE = 0xaea190, GRANITE_DARK = 0x968a7b, SHADOW = 0x3b2219;
const PAVING = 0xcdc8bb, ROOF = 0x9a9283, WHITE = 0xeef0ed, GOLD = [0.7, 0.5, 0.27], RED = [0.38, 0.17, 0.09];

export function hatchShell({ batch, kit, hazy, tops, detailed }) {
  const b = batch(false), k = kit(b), plain = { windows: false };
  const at = (u, v, h) => { const [x, y] = place(u, v); return [x, h, -y]; };
  const face = (points, hex) => k.face(points.map((p) => at(...p)), hex);
  const arc = (r, angle, v) => [r * Math.cos(angle), v, CENTER[2] + r * Math.sin(angle)];
  const steps = detailed ? 40 : 20;

  // The dome, in circles parallel to the open front.
  const across = (v) => Math.sqrt(Math.max(0, RADIUS ** 2 - v ** 2)), rows = detailed ? 16 : 9;
  for (let j = 0; j < rows; j++) {
    const back = (i) => i ? RADIUS * Math.sin(Math.asin(FRONT / RADIUS) + (Math.PI / 2 - Math.asin(FRONT / RADIUS)) * i / rows) : FRONT;
    const p = back(j), q = back(j + 1);
    for (let i = 0; i < steps; i++) {
      const a = Math.PI * i / steps, c = Math.PI * (i + 1) / steps, points = [arc(across(p), a, p), arc(across(p), c, p), arc(across(q), c, q), arc(across(q), a, q)];
      face(j === rows - 1 ? points.slice(0, 3) : points, (i + j) % 2 ? SHELL : SHELL_LIGHT);
    }
  }
  // Pale stone rim with a dark reveal inside it.
  const band = (r, s, v, w, hex) => {
    for (let i = 0; i < steps; i++) {
      const a = Math.PI * i / steps, c = Math.PI * (i + 1) / steps;
      face([arc(r, a, v), arc(r, c, v), arc(s, c, w), arc(s, a, w)], hex);
    }
  };
  const lip = across(FRONT);
  band(lip, lip, FRONT, FRONT - 0.5, RIM); band(lip, 39.1, FRONT - 0.5, FRONT - 0.5, RIM);
  band(39.1, 39.1, FRONT - 0.5, FRONT, SHADOW); band(39.1, rings[0][0], FRONT, FRONT, 0x5a5250);

  // Stepped rings of teak in a herringbone pattern: gold at the rim, darker toward the back.
  const wood = (ring, angle, tint) => {
    const deep = Math.min(1, 0.16 + ring * 0.17 + 0.3 * Math.sin(angle)) * (ring ? 1 : 0.35);
    return GOLD.reduce((hex, g, i) => hex * 256 + Math.round(255 * Math.min(1, (g + (RED[i] - g) * deep) * tint)), 0);
  };
  for (let n = 1; n < rings.length; n++) {
    const [outer, near] = rings[n - 1], [inner, far] = rings[n], r = outer + (n > 1 ? 0.9 : 0), v = FRONT + near + (n > 1 ? 0.6 : 0), w = FRONT + far;
    if (n > 1) band(outer, r, FRONT + near, v, SHADOW);
    const panels = 14, split = detailed ? 3 : 1;
    for (let i = 0; i < 2 * panels; i++) {
      const a = Math.PI * i / (2 * panels), c = Math.PI * (i + 1) / (2 * panels), up = i % 2;
      const spot = (s, t) => arc(r + (inner - r) * t, a + (c - a) * s, v + (w - v) * t);
      for (let m = 0; m < split; m++) {
        const lo = m / split, hi = (m + 1) / split, lean = detailed ? 0.5 / split : 0;
        // Slanted boards meet at every other joint.
        const skew = (s, t) => t <= 0 || t >= 1 ? t : t + (s === up ? lean : -lean);
        face([spot(0, skew(0, lo)), spot(1, skew(1, lo)), spot(1, skew(1, hi)), spot(0, skew(0, hi))], wood(n - 1, (a + c) / 2, 0.93 + 0.1 * ((m + up) % 2) + 0.05 * ((i * 7 + n * 3) % 4) / 3));
      }
    }
  }
  const [last, depth] = rings.at(-1);
  for (let i = 0; i < steps; i++) face([arc(0, 0, FRONT + depth + 0.6), arc(last + 0.8, Math.PI * i / steps, FRONT + depth + 0.6), arc(last + 0.8, Math.PI * (i + 1) / steps, FRONT + depth + 0.6)], i % 2 ? 0x7d4433 : 0x74402f);

  // Stage, then granite walls stepping down to the terrace. Outlines follow the aerial.
  const wall = (ring, lo, hi, top = GRANITE) => k.prism(ring, lo, hi, GRANITE, { ...plain, roof: top });
  const box = (u0, u1, v0, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].flatMap((p) => place(...p));
  const half = (r, v0) => [...place(-r, v0), ...place(r, v0), ...Array.from({ length: 17 }, (_, i) => place(r * Math.cos(Math.PI * i / 16), r * Math.sin(Math.PI * i / 16))).flat()];
  wall(half(39.6, -12.4), GROUND - 2, STAGE, 0x8b6a4d);
  wall([10341, -7490, 10352, -7494, 10367, -7503, 10383, -7513, 10396, -7514.5, 10408, -7513, 10418, -7514, 10437, -7514.5, 10440, -7505, 10391, -7494], GROUND - 2, 11.1, GRANITE);
  wall([10317, -7482, 10309, -7508, 10340, -7516, 10352, -7521, 10362, -7529, 10372, -7536, 10385, -7540, 10400, -7540, 10415, -7537, 10430, -7538, 10458, -7545, 10464, -7517, 10440, -7511.5, 10391, -7500, 10341, -7487.5], GROUND - 2, TERRACE, PAVING);
  // Low walls either side of the stage, where the scan sees narrow ledges.
  for (const side of [-1, 1]) {
    wall(box(...[side * 44, side * 76].sort((p, q) => p - q), -10.5, -8), GROUND - 2, 11, GRANITE);
    wall(box(...[side * 42, side * 56].sort((p, q) => p - q), -8.5, 3), GROUND - 2, 17, ROOF);
  }

  // The ring building wraps the dome under a flat roof with square skylights.
  const loop = (r, s, from, to, lo, hi, hex, top, n = detailed ? 28 : 14) => {
    for (let i = 0; i < n; i++) {
      const a = from + (to - from) * i / n, c = from + (to - from) * (i + 1) / n, p = (q, t) => [q * Math.cos(t), q * Math.sin(t)];
      const quad = (m, o, x, y, color) => face([[...m, x], [...o, x], [...o, y], [...m, y]], color);
      quad(p(s, a), p(s, c), lo, hi, hex); quad(p(r, a), p(r, c), lo, hi, hex);
      face([[...p(r, a), hi], [...p(r, c), hi], [...p(s, c), hi], [...p(s, a), hi]], top);
    }
    for (const t of [from, to]) face([[r * Math.cos(t), r * Math.sin(t), lo], [s * Math.cos(t), s * Math.sin(t), lo], [s * Math.cos(t), s * Math.sin(t), hi], [r * Math.cos(t), r * Math.sin(t), hi]], hex);
  };
  loop(39.5, 51.6, 0, Math.PI, GROUND - 2, RING_ROOF, GRANITE, ROOF);
  loop(50.6, 51.9, 0, Math.PI, RING_ROOF, 17.2, GRANITE, RIM); loop(38.6, 41, 0, Math.PI, RING_ROOF, 19.7, GRANITE, RIM);
  if (detailed) for (const h of [8.7, 11.3, 13.9]) loop(51.6, 51.68, 0, Math.PI, h, h + 0.14, GRANITE_DARK, GRANITE_DARK);
  for (let i = 0; i < 10; i++) {
    const a = (18 + 16 * i) * Math.PI / 180, [x, y] = place(46 * Math.cos(a), 46 * Math.sin(a));
    k.prism(k.rect(x, y, 5.6, 5, a + TURN + Math.PI / 2), RING_ROOF, RING_ROOF + 1.5, WHITE, { ...plain, roof: 0xdfe6e8 });
  }
  // Paved terrace behind, held by a low wall.
  loop(51.6, 72, -0.06, Math.PI + 0.06, GROUND - 2, GROUND + 0.25, PAVING, PAVING);
  loop(72, 73.2, 0.12, 1.02, GROUND - 2, 8.2, GRANITE, RIM); loop(72, 73.2, 1.75, 2.95, GROUND - 2, 8.2, GRANITE, RIM);

  // The curved service building east of the shell keeps its mapped outline.
  const service = [10434, -7416, 10444.5, -7400, 10460, -7411.5, 10473, -7426, 10482, -7439.5, 10489, -7457.5, 10493, -7475, 10493.5, -7494.5, 10474, -7493, 10473, -7471.5, 10465, -7449.5, 10452.5, -7431];
  k.prism(service, GROUND - 2, 15, 0x8f8171, { ...plain, roof: 0x918d7c });
  for (const [x, y] of [[10455, -7429], [10462, -7422], [10468, -7430], [10461, -7437], [10476, -7441], [10468, -7447], [10480, -7451], [10472, -7455]])
    k.prism(k.rect(x, y, 4.6, 4.6, -0.5), 15, 16.3, WHITE, { ...plain, roof: 0xdfe6e8 });

  // Dark vent on top of the dome and two flagpoles beside the stage.
  const [x, y] = place(0, 3.5);
  k.prism(k.rect(x, y, 7.6, 5.4, TURN), 50.4, 52, 0x3a3633, plain);
  for (const u of [-64, 64]) k.bar(at(u, -14, TERRACE), at(u, -14, 45), 0.45, WHITE);

  // A few levels are enough for anything that asks how high the roof is.
  tops.push([half(51.6, 0), RING_ROOF], [half(38, FRONT), 30], [half(29, FRONT), 40], [half(16, FRONT), CENTER[2] + RADIUS], [service, 15]);
  const mesh = b.mesh(hazy(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), "hatch-shell"));
  mesh.name = "Hatch Memorial Shell";
  return mesh;
}
