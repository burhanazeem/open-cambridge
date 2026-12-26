// River reconstruction study, L9 (G-3.05). Distances in US survey feet.
// u runs from station 31+50 toward Central Square, v is to the right.
import * as T from "three";
import { riverHardware } from "./river-hardware.js";

import { grid, local, c, s } from "./river-route.mjs";
export function riverPatch(x, y) {
  const [u, v] = local(x, y);
  if (Math.hypot(Math.max(0, -u, u - 600), v) > 660) return null;
  return {
    replaceLamp(x, y) {
      const [u, v] = local(x, y);
      return u >= 0 && u <= 600 && v > -32 && v < 29;
    },
    build(group, batches) {
      for (const batch of Object.values(batches)) cutBlock(batch);
      streetDeck(batches);
      return riverHardware(group, grid, c, s, ramps, deckHeight, u, v);
    },
  };
}

// Cut only the illustrated ground, retaining every part of a crossing
// triangle outside the boundary. Vertices carry the original UVs and tint.
const planes = [
  [1, 0, 0],
  [-1, 0, 600],
  [0, 1, 32],
  [0, -1, 29],
];
function cutBlock(b) {
  const { pos, uv, rgb, ix } = b;
  const coords = [];
  const point = (i) => (coords[i] ??= local(pos[3 * i], -pos[3 * i + 2]));
  const result = [];
  function emit(ids) {
    for (let j = 2; j < ids.length; j++) result.push(ids[0], ids[j - 1], ids[j]);
  }
  function split(a, d, t) {
    const index = pos.length / 3;
    for (const [arr, n] of [
      [pos, 3],
      [uv, 2],
      [rgb, 3],
    ])
      for (let j = 0; j < n; j++) arr.push(arr[a * n + j] * (1 - t) + arr[d * n + j] * t);
    return index;
  }
  for (let i = 0; i < ix.length; i += 3) {
    const a = ix[i],
      d = ix[i + 1],
      e = ix[i + 2];
    const [ax, ay] = point(a),
      [dx, dy] = point(d),
      [ex, ey] = point(e);
    if (
      Math.max(ax, dx, ex) <= 0 ||
      Math.min(ax, dx, ex) >= 600 ||
      Math.max(ay, dy, ey) <= -32 ||
      Math.min(ay, dy, ey) >= 29
    ) {
      result.push(a, d, e);
      continue;
    }
    let ids = [a, d, e];
    for (const [p, q, r] of planes) {
      if (ids.length < 3) break;
      const outside = [],
        inside = [];
      const side = (i) => point(i)[0] * p + point(i)[1] * q + r;
      let last = ids.at(-1),
        prev = side(last);
      for (const k of ids) {
        const dist = side(k);
        if (prev < 0 !== dist < 0) {
          const mid = split(last, k, prev / (prev - dist));
          inside.push(mid);
          outside.push(mid);
        }
        (dist < 0 ? outside : inside).push(k);
        last = k;
        prev = dist;
      }
      emit(outside);
      ids = inside;
    }
  }
  b.ix = result;
}

// [station, front curb offset]. Straight and flared sections read from
// TR-1.05. The mouths at the edge of the sample meet the GIS side streets.
const northBank = [
  [
    [0, -17.3],
    [86, -17.3],
    [92, -12.6],
    [95, -11.35],
    [118, -11.35],
    [125, -13],
    [129, -17],
    [129.5, -26],
    [129.5, -32],
  ],
  [
    [156.8, -32],
    [156.8, -26],
    [156.8, -20],
    [157, -15],
    [162, -11.35],
    [196, -11.35],
    [201, -12.5],
    [208, -17.5],
    [330, -17.5],
    [335, -16],
    [340, -12],
    [344, -11.35],
    [373, -11.35],
    [380, -12],
    [385, -15],
    [389, -21],
    [389, -26],
  ],
  [
    [412, -23.5],
    [412, -21],
    [413, -17],
    [416, -13],
    [421, -11.35],
    [504, -11.35],
    [509, -13],
    [515, -17.3],
    [600, -17.3],
  ],
];
const southBank = [
  [
    [0, 15.7],
    [12, 11.2],
    [287, 11.2],
    [291, 12],
    [294, 15],
    [294, 19],
    [294, 23],
    [294, 25],
  ],
  [
    [321.9, 29],
    [321.9, 24],
    [321.9, 17],
    [322.5, 13],
    [324, 11.2],
    [536, 11.2],
    [541, 13],
    [542, 18],
    [542, 23],
    [542, 29],
  ],
  [
    [567.8, 29],
    [567.8, 23],
    [567.8, 18],
    [569, 13],
    [573, 11.2],
    [590, 11.2],
    [600, 15.7],
  ],
];
// Crosswalk station, usable ramp width, curb face offset and inland direction.
export const ramps = [
  [121, 8, -12.05, -1],
  [167, 8, -11.35, -1],
  [423, 9, -11.35, -1],
  [124, 8, 11.2, 1],
  [164, 8, 11.2, 1],
  [423, 9, 11.2, 1],
];
const clamp = (t) => Math.max(0, Math.min(1, t));
// Match the older GIS roadway mouths at the clip boundary rather than
// running a vertical curb across the continuation of Pleasant Street.
function rear(bank, u) {
  if (bank === northBank[1]) return -32 + 6 * clamp((u - 377) / 12);
  if (bank === northBank[2]) {
    const t = clamp((441 - u) / 29);
    return -32 + 7 * t + 1.5 * t ** 22;
  }
  if (bank === southBank[0]) return 29 - 4 * clamp((u - 236) / 58);
  return bank[0][1] < 0 ? -32 : 29;
}
export function deckHeight(u, v) {
  let h = 0.39;
  for (const [x, w, y, sign] of ramps) {
    const across = clamp((Math.abs(u - x) - w / 2) / 3.5);
    const inland = clamp(((v - y) * sign) / 6);
    if ((v - y) * sign >= -2) h = Math.min(h, 0.035 + 0.355 * Math.max(across, inland));
  }
  // Side street curb returns. The dropped landing faces its crosswalk.
  for (const [x, y, dir] of [
    [130, -23, -1],
    [156.8, -23, 1],
    [389, -21, -1],
    [412, -21, 1],
    [294, 21, -1],
    [321.9, 21, 1],
    [542, 22, -1],
    [567.8, 22, 1],
  ]) {
    if (Math.abs(u - x) < 10)
      h = Math.min(
        h,
        0.035 + 0.355 * Math.max(clamp(((u - x) * dir - 1) / 6), clamp((Math.abs(v - y) - 3.5) / 3.5)),
      );
  }
  return h;
}
export function walkingHeight(x, y) {
  const [u, v] = local(x, y);
  if (u < 0 || u > 600 || v < -32 || v > 29) return 0;
  for (const bank of v < 0 ? northBank : southBank)
    for (let i = 1; i < bank.length; i++) {
      if (Math.abs(v) > Math.abs(rear(bank, u))) continue;
      const [a, b] = bank[i - 1],
        [d, e] = bank[i];
      if (a === d || u < Math.min(a, d) || u > Math.max(a, d)) continue;
      if (Math.abs(v) >= Math.abs(b + ((e - b) * (u - a)) / (d - a))) return deckHeight(u, v);
    }
  return 0;
}

function streetDeck({ solid, road, walk }) {
  const color = (n) => new T.Color(n);
  const pavement = color(0xf8f4ea);
  const white = color(0xfff9e4),
    stone = color(0xb4aea0),
    edge = color(0x92897c);
  const paint = color(0xb24a3d),
    green = color(0x177756);
  const pt = (x, y, h) => [...grid(x, y), h];
  function stripe(x, y, X, Y, w, tint, h = 0.024, batch = solid) {
    const f = (0.5 * w) / Math.hypot(X - x, Y - y),
      a = (y - Y) * f,
      b = (X - x) * f;
    batch.quad(pt(x + a, y + b, h), pt(X + a, Y + b, h), pt(X - a, Y - b, h), pt(x - a, y - b, h), tint);
  }
  // A single replacement asphalt bed also closes streets where a corner was cut back.
  stripe(0, -1.5, 600, -1.5, 61, color(0xffffff), 0, road);
  const joint = color(0x8b8479);
  for (const [banks, back, dir] of [
    [northBank, -32, -1],
    [southBank, 29, 1],
  ]) {
    for (const bank of banks)
      for (let k = 1; k < bank.length; k++) {
        const [x, y] = bank[k - 1],
          [X, Y] = bank[k];
        const distance = Math.hypot(X - x, Y - y),
          count = Math.ceil(distance / 1.25);
        const dx = (X - x) / count,
          dy = (Y - y) / count;
        for (let i = 0; i < count; i++) {
          const a = x + dx * i,
            b = y + dy * i,
            d = a + dx,
            e = b + dy;
          const p = (u, v, z = 0) => pt(u, v, deckHeight(u, v) + z);
          const fine =
            ramps.some(([x]) => Math.abs(a - x) < 10) ||
            [130, 157, 389, 412, 294, 322, 542, 568].some((x) => Math.abs(x - a) < 10);
          const n = fine
            ? Math.max(1, Math.ceil(Math.max(Math.abs(back - b), Math.abs(back - e)) / 1.25))
            : 2;
          for (let j = 0; j < n; j++) {
            const at = (u, v, t) => p(u, v + ((rear(bank, u) - v) * t) / n);
            const q = [at(a, b, j), at(d, e, j), at(d, e, j + 1), at(a, b, j + 1)];
            if (dir > 0) q.reverse();
            walk.quad(...q, pavement);
          }
          const w = 0.49 * dir,
            vx = (-dy * count * w) / distance,
            vy = (dx * count * w) / distance;
          solid.quad(pt(a, b, -0.04), pt(d, e, -0.04), p(d, e, 0.01), p(a, b, 0.01), edge);
          solid.quad(
            p(a, b, 0.012),
            p(d, e, 0.012),
            p(d + vx, e + vy, 0.012),
            p(a + vx, b + vy, 0.012),
            stone,
          );
          if (i % 5 === 0)
            solid.quad(
              p(a, b, 0.017),
              p(a + vx, b + vy, 0.017),
              p(a + vx + 0.04, b + vy, 0.017),
              p(a + 0.04, b, 0.017),
              joint,
            );
        }
      }
  }
  for (const [bank, left, right] of [
    [northBank[1], 377, 389],
    [northBank[2], 412, 441],
    [southBank[0], 236, 294],
  ]) {
    for (let u = left; u < right; u++) {
      const v = rear(bank, u),
        next = rear(bank, u + 1);
      const dir = v < 0 ? 1 : -1;
      const a = pt(u, v, deckHeight(u, v) + 0.01),
        b = pt(u + 1, next, deckHeight(u + 1, next) + 0.01);
      solid.quad(pt(u, v, -0.04), pt(u + 1, next, -0.04), b, a, edge);
      solid.quad(a, b, pt(u + 1, next + 0.39 * dir, b[2]), pt(u, v + 0.39 * dir, a[2]), stone);
    }
  }
  // Red transit lane, right-turn gaps, skip lines and advance yield bars.
  for (const [a, b] of [
    [0, 92],
    [172, 287],
    [324, 370],
    [429, 498],
    [508, 518],
    [528, 538],
    [573, 600],
  ])
    stripe(a, 5.5, b, 5.5, 11, paint, 0.014);
  for (const [a, b] of [
    [0, 92],
    [172, 287],
    [324, 370],
    [429, 498],
  ])
    stripe(a, 0, b, 0, 0.46, white);
  for (const [a, b] of [
    [0, 92],
    [172, 370],
    [429, 503],
  ])
    stripe(a, -10.55, b, -10.55, 0.36, white);
  for (const [a, b] of [
    [287, 324],
    [498, 573],
  ])
    for (let x = a; x < b; x += 8) stripe(x, 0, Math.min(x + 3, b), 0, 0.42, white);
  for (const x of [94, 372])
    for (let y = -9; y <= 9; y += 2.3)
      solid.quad(pt(x, y - 1, 0.035), pt(x - 3, y, 0.035), pt(x, y + 1, 0.035), pt(x, y, 0.035), white);
  for (const [x, slant] of [
    [122, -0.12],
    [166, -0.09],
    [423, 0],
  ])
    for (let i = -2; i <= 2; i++)
      stripe(x - 5 + i * 4 * slant, i * 4, x + 5 + i * 4 * slant, i * 4, 2, white, 0.04);
  for (const [a, b, y] of [
    [132, 155, -23],
    [392, 411, -21],
    [296, 321, 23],
    [544, 567, 23],
  ])
    for (let x = a + 1; x < b; x += 4) stripe(x, y - 4, x, y + 4, 2, white, 0.044);
  stripe(130, -30.6, 155, -30.6, 1.35, white);
  // The new edge strip remains visible beside the lane, including the
  // ramp cutouts. Granite joints and a thin gutter shadow follow the curb.
  for (const banks of [northBank, southBank]) {
    for (const bank of banks)
      for (let i = 1; i < bank.length; i++) {
        const [x, v] = bank[i - 1],
          [X, V] = bank[i];
        stripe(x, v, X, V, 0.22, color(0x554f48), 0.029);
      }
  }
  // Raised cycle track and two green conflict areas. Use the same slope
  // as the pavement so the white paint follows the crossing landings.
  for (const [a, b] of [
    [15, 293],
    [322, 542],
    [568, 591],
  ]) {
    const tint = color(0x777c77);
    for (let x = a; x < b; x += 0.5) {
      const p = (u, v) => pt(u, v, deckHeight(u, v) + 0.018);
      solid.quad(p(x, 13), p(x, 18.5), p(x + 0.5, 18.5), p(x + 0.5, 13), tint);
      if ([124, 164, 204, 223, 423].some((t) => Math.abs(t - x) < 4))
        for (const v of [13, 17.6]) {
          const w = (u, y) => pt(u, y, deckHeight(u, y) + 0.036);
          solid.quad(w(x, v), w(x, v + 0.9), w(x + 0.5, v + 0.9), w(x + 0.5, v), white);
        }
    }
  }
  for (const [a, b] of [
    [294, 322],
    [542, 568],
  ]) {
    stripe(a, 15.75, b, 15.75, 5.5, green, 0.03);
    for (const v of [13, 18.5]) stripe(a, v, b, v, 0.4, white, 0.05);
  }
}
