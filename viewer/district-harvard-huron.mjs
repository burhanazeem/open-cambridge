// The two blocks either side of Lake View Avenue. The bend in Huron
// crosses one shopfront and the two corner stores meet it quite differently.
import { shopRow } from "./district-shop.mjs";
import { arched, archTrim } from "./district-stonework.mjs";
import {
  white,
  limestone,
  granite,
  iron,
  slate,
  pair,
  centres,
  ledge,
  sash,
  pediment,
  medallion,
} from "./district-harvard-stone.mjs";

const store = (id, name, bearing, tone, extra = {}) => ({
  id,
  name,
  bearing,
  tone,
  kind: "brick",
  use: "shop",
  floors: 1,
  blank: true,
  ...extra,
});
export const huronStudies = {
  16795: store("235-1", "340 Huron Avenue", 353.7, 0x905040),
  9905: store("235-2", "344–356 Huron Avenue", 353.7, 0x955440),
  9891: store("238-2", "Formaggio Kitchen", 344.8, 0x493d37, { frontWidth: 35.3 }),
  16794: store("238-3", "364–372 Huron Avenue", 345.2, 0xdcd5c9, { sourceHeight: 38.7, height: 15.5 }),
  16798: store("192-46", "Eastern Bank on Huron", 174, 0x985241, {
    floors: 2,
    upper: true,
    roof: slate,
    frontWidth: 20.8,
  }),
  17011: store("192-45", "359 Huron Avenue", 173.8, 0x914637, { sourceHeight: 36.6, height: 15.2 }),
  10000: store("192-47", "365 Huron Avenue", 164.9, 0xa26147, { sourceHeight: 36.6, height: 15.5 }),
  9970: store("225-12", "Bryn Mawr Book Store", 117.1, 0x904736, { frontWidth: 7.3 }),
};
const charcoal = 0x222a2c,
  cream = 0xe6d9ba,
  black = 0x1f292e,
  mustard = 0xe7ae56,
  rose = 0xb37252;

function cornice(f, p, color, drop = 0) {
  const { w, h } = f,
    x = w / 2;
  ledge(p, x, h - drop - 0.49, w, 0.48, color, 1.37);
  ledge(p, x, h - drop - 1.31, w, 0.445, color, 0.66);
  if (!f.fine || f.mobile) return;
  const n = Math.ceil(w / 1.356);
  for (const a of centres(n, x, w / n)) p.box(a, h - drop - 0.957, 0.39, 0.355, 0.46, 0.511, color);
}

function flowerTub(f, p, x, z, pink) {
  if (!f.fine) return;
  p.column(x, -1.01, z, 1.19, 2.443, 0x454441);
  p.column(x, 1.23, z, 1.56, 0.25, 0x635957);
  p.column(x, 1.46, z, 1.33, 0.757, 0x46592f);
  for (let i = 0; i < 7; i++) {
    const angle = i * 2.4;
    const a = x + 0.661 * Math.sin(angle),
      b = z + 0.661 * Math.cos(angle);
    const h = 0.77 + 0.39 * Math.sin(3 * angle);
    p.box(a, 1.606, b, 0.391, h, 0.47, i % 2 ? 0x53713f : 0x698239, 0.4 * Math.sin(angle), angle);
    p.column(a, 1.606 + h * 0.85, b, 0.321, 0.34, i % 3 ? pink : cream);
  }
}

// The bookshop has a very narrow independent wall on the chamfer.
// Transom lights and the shaped headboard turn onto both street faces.
function books(f, p) {
  const { w, h, bearing } = f,
    x = w / 2;
  const paint = 0xb09271,
    wood = 0x70452f;
  if (bearing > 200) return;
  if (f.front) {
    p.box(x, 0, 0.139, w - 0.61, 15.8, 0.24, paint);
    p.box(x + 0.7, 0.16, 0.25, 3.57, 8.19, 0.334, wood);
    p.glass(x + 0.7, 1.34, 0.46, 2.95, 6.44, 3, 0.338);
    p.box(x - 0.96, 3.44, 0.59, 0.165, 1.22, 0.183, 0xc39957);
    p.box(x, -0.927, 0.49, w, 1.153, 1.05, limestone);
    p.box(x, -0.927, 1.34, w, 0.753, 0.846, granite);
    p.glass(x, 8.65, 0.353, w - 0.91, 2.65, 4);
    for (const a of centres(3, x, 1.59)) p.box(a, 8.47, 0.449, 0.123, 2.94, 0.15, wood);
    arched(p, x, 14.86, 0.61, 3.72, 1.49, 11.61, charcoal);
    arched(p, x, 14.66, 0.68, 3.47, 1.41, 11.85, cream);
    archTrim(p, x, 14.739, 0.755, 3.443, 1.334, 0.112, wood);
    p.sign(x, 13.35, 0.784, 6.231, 1.207, "BRYN MAWR", null, wood);
    p.sign(x, 12.143, 0.786, 6.231, 1.171, "BOOK STORE", null, iron);
    return;
  }
  const start = bearing < 120 ? 1.31 : w - 31.65;
  const span = 30.3,
    u = start + span / 2;
  p.box(u, 0.11, 0.122, span, 14.34, 0.235, paint);
  for (const a of centres(6, u, span / 6)) {
    p.glass(a, 2.311, 0.305, span / 6 - 0.26, 7.37, 2, 0.361);
    p.glass(a, 10.014, 0.305, span / 6 - 0.26, 1.617, 4);
    if (!f.fine) continue;
    p.box(a, 2.189, 0.351, 5.04, 0.206, 0.447, wood);
    // A few spines at sill height distinguish this from a generic display.
    for (const [i, b] of centres(8, a, 0.407).entries()) {
      const color = [rose, slate, cream, 0x41604e, 0xba8739][(i + Math.floor(a)) % 5];
      p.box(b, 2.4, 0.338, 0.37, 0.741 + 0.307 * Math.cos(i * 2 + a), 0.037, color);
    }
  }
  p.box(u, 11.721, 0.33, span, 2.91, 0.423, charcoal);
  p.sign(u, 12.064, 0.59, span * 0.92, 2.068, "BRYN MAWR BOOK STORE", null, cream);
  ledge(p, u, 14.41, span, 0.314, paint, 0.913);
  if (bearing < 120) return;
  p.form(
    [
      [start, 8.26, 3],
      [start + span, 8.26, 3],
      [start + span, 11.241],
      [start, 11.241],
    ],
    0.471,
    mustard,
  );
  p.box(u, 7.82, 3.46, span, 0.501, 0.139, mustard);
  if (f.fine) {
    const n = 23;
    for (const a of centres(n, u, span / n)) {
      const r = (span / n) * 0.5;
      p.form(
        [
          [a - r, 7.831],
          [a + r, 7.831],
          [a + r * 0.57, 7.531],
          [a - r * 0.57, 7.531],
        ],
        3.48,
        mustard,
      );
    }
    for (const a of [start + 0.13, start + span - 0.13]) p.box(a, 8.024, 1.885, 0.112, 0.101, 3.18, wood);
  }
}

function market(f, p) {
  const { w, h, bearing } = f,
    x = w / 2;
  if (bearing < 340 && bearing > 55) return;
  const entry = bearing > 350;
  p.box(x, -0.11, 0.103, w, 19.792, 0.194, black);
  cornice(f, p, 0x263437);
  ledge(p, x, 13.46, w, 0.436, 0x303d40, 0.891);
  const n = entry ? 6 : Math.round(w / 5.18);
  const pitch = (w - 1.16) / n;
  for (const [i, a] of centres(n, x, pitch).entries()) {
    const door = entry && i === 2;
    const y = door ? 0.36 : 1.036;
    p.glass(a, y, 0.236, pitch - 0.156, 12.793 - y, door ? 3 : 2, 0.174);
    if (door) {
      p.box(a, 0.067, 0.416, pitch, 0.298, 0.936, granite);
      p.box(a, 8.62, 0.329, pitch, 0.334, 0.325, black);
      p.box(a - pitch * 0.424, 3.12, 0.43, 0.129, 2.674, 0.27, limestone);
    } else {
      p.box(a, 1.02, 0.281, pitch - 0.166, 3.116, 0.068, 0x9faeab);
      if (f.fine) {
        p.box(a, 4.37, 0.288, pitch - 0.149, 0.127, 0.076, 0x93a6a3);
        p.box(a, 12.217, 0.331, pitch - 0.106, 0.482, 0.231, charcoal);
      }
    }
    if (i) p.box(a - pitch / 2, 0.236, 0.319, 0.142, 12.841, 0.199, 0x182326);
  }
  if (!entry) return;
  const a = x - pitch / 2;
  p.box(a, 11.847, 0.671, 14.74, 4.87, 0.297, white);
  p.box(a, 11.971, 0.826, 14.46, 4.61, 0.103, 0x23443d);
  p.sign(a, 13.716, 0.913, 13.07, 1.943, "F O R M A G G I O", null, white);
  p.sign(a, 12.32, 0.916, 8.02, 1.228, "K I T C H E N", null, white);
}

function bank(f, p) {
  const { w, h, bearing } = f,
    x = w / 2;
  if (w < 7) return;
  const street = Math.abs(bearing - 174) < 1;
  ledge(p, x, h - 0.68, w, 0.675, white, 1.08);
  if (f.front) {
    pediment(p, f, x, h - 0.34, w + 0.39, 10.676, 0.477, white, 0x969591);
    medallion(p, x, 28.283, 1.799, white, iron, 8, 0.73);
  }
  const n = Math.max(1, Math.round(w / 11.57));
  if (h > 22 || f.base) {
    const y = h - 8.613;
    p.box(x, y, 0.086, w, 7.839, 0.136, 0x999794);
    if (f.fine) for (let j = 1; j < 10; j++) p.box(x, y + j * 0.765, 0.173, w, 0.058, 0.066, 0x727674);
    for (const a of centres(n, x, w / n))
      sash(p, f, a, y + 1.23, Math.min(4.62, (w / n) * 0.601), 5.19, white, 1);
    if (f.base) return;
  }
  ledge(p, x, 10.31, w, 0.675, white, 0.66);
  if (street || bearing < 120) {
    if (f.front) p.box(x, 0.1, 0.09, w, 0.799, 0.272, granite);
    for (const [i, a] of centres(n, x, w / n).entries()) {
      const door = street && !f.front && i === 0;
      const width = door ? 5.745 : Math.min(8.36, (w / n) * 0.821);
      p.box(a, door ? 0.08 : 1.845, 0.129, width + 0.41, door ? 10.17 : 8.453, 0.236, white);
      p.glass(a, door ? 0.29 : 2.16, 0.286, width, door ? 9.53 : 7.74, door ? 3 : 1);
      p.box(a, 7.64, 0.33, width, 0.173, 0.184, white);
      for (const b of centres(door ? 1 : 2, a, width / 3))
        p.box(b, door ? 0.11 : 2.104, 0.333, 0.158, door ? 9.984 : 7.781, 0.16, white);
    }
    if (street && !f.front) p.sign(x, 11.54, 0.409, 18.01, 2.694, "Eastern Bank", cream, 0x1b3652);
  }
}

// Keep the fitted woodwork but choose a different interior for each tenant.
// The display and its door must sample the same room in the atlas.
function room(p, choose, level = 0) {
  return {
    box: (x, y, ...rest) => p.box(x, y + level, ...rest),
    column: (x, y, ...rest) => p.column(x, y + level, ...rest),
    sign: (x, y, ...rest) => p.sign(x, y + level, ...rest),
    form: (path, ...rest) =>
      p.form(
        path.map(([a, b, c = 0]) => [a, b + level, c]),
        ...rest,
      ),
    glass(x, y, z, w, h, kind, seed = null) {
      const display = kind === 4 ? null : choose(x);
      if (display) {
        const door = kind === 3 || kind === 7 || kind === 9;
        kind = display[0] + Number(door);
        seed = display[1];
      }
      p.glass(x, y + level, z, w, h, kind, seed);
    },
  };
}

// This 101 ft stretch loses three feet from one end to the other in Walk's
// terrain. Step each bay by the local grade at its threshold. Let the taller
// uphill brick strip run continuously above the separate door and sign bands.
function steppedRow(f, p) {
  const scale = (f.w - 0.32) / 100;
  const shops = [
    [31, "BASE CRAVE", 0x452d26, 0x8b4334, [6, 0.83], -0.14],
    [16, "", 0x494846, 0, [8, 0.59], -0.63],
    [25, "HANAYA FLORAL", 0x36483a, 0, [2, 0.367], -1.244],
    [28, "", 0x444446, 0, [6, 0.102], -2.126],
  ];
  let start = 0.16;
  for (const [fraction, label, color, awning, scene, level] of shops) {
    const width = fraction * scale,
      q = room(p, () => scene, level);
    shopRow(f, q, 13.48 - level * 0.427, [[1, label, color, awning]], start, width);
    q.box(start + width / 2, -1.019, 0.117, width, 1.19, 0.383, granite);
    q.box(start + 2.674, -0.533, 0.444, 4.542, 0.644, 1.022, limestone);
    if (label === "HANAYA FLORAL") {
      for (const [i, a] of [6.81, 9.508, 21.891].entries())
        flowerTub(f, q, start + a, 1.553, i === 1 ? 0xddba56 : 0xbb565c);
    }
    start += width;
  }
}

function villageRow(f, p) {
  const { w, h, row } = f,
    x = w / 2;
  if (row === 9905 && f.bearing > 309 && f.bearing < 312) {
    p.box(x, 1.138, 0.176, w - 2, 9.27, 0.249, iron);
    p.glass(x, 1.537, 0.309, w - 2.63, 8.624, 2, 0.21);
  }
  if (row === 17011 && Math.abs(f.bearing - 174) < 2 && !f.front && w > 10)
    shopRow(
      f,
      room(p, () => [6, 0.896]),
      12.44,
      [[1, "", 0x493b34]],
    );
  if (!f.front) return;
  if (row === 16794) {
    cornice(f, p, white);
    const scenes = [
      [22, 6, 0.357],
      [42, 2, 0.823],
      [68, 6, 0.129],
      [91, 2, 0.918],
      [112, 8, 0.57],
      [140, 6, 0.326],
    ];
    const q = room(p, (a) => scenes.find(([end]) => a < end).slice(1));
    shopRow(f, q, 13.343, [
      [22, "GRAY MIST", 0x59686b],
      [20, "The Salon at Huron Village", 0xe1dbce, 0, 0x27323f],
      [26, "CRATE ESCAPE TOO", 0x354244],
      [23, "ESTETIKA", 0x6c6c63],
      [21, "", 0x344445],
      [27, "", 0x606459],
    ]);
    // The salon has a dark-framed shop window either side of a timber door.
    // This bay is centred with a 3.82 ft leaf by shopRow's offset rule.
    const a = 0.16 + ((w - 0.32) * 32) / 139;
    for (const k of pair) {
      flowerTub(f, p, a + k * 6.33, 1.721, 0xe0aa39);
      p.box(a + k * 1.81, 0.31, 0.456, 0.229, 8.277, 0.211, 0x8a512e);
    }
    p.box(a, 8.141, 0.427, 3.827, 0.324, 0.21, 0x985a37);
    p.sign(a, 6.847, 0.587, 1.21, 0.57, "366", null, cream);
    p.box(a, -0.48, 0.614, 4.424, 0.611, 1.652, limestone);
    if (f.fine)
      for (const k of pair) {
        p.box(a + k * 5.601, 3.613, 0.391, 6.465, 0.613, 0.128, 0x294569);
        p.sign(a + k * 5.601, 3.629, 0.468, 6.147, 0.586, "The Salon", null, white);
      }
  } else if (row === 16795) {
    shopRow(
      f,
      room(p, () => [6, 0.393]),
      10.59,
      [[1, "J. MILES", 0x46524a]],
    );
  } else if (row === 9905) {
    cornice(f, p, limestone);
    steppedRow(f, p);
  } else if (row === 17011) {
    cornice(f, p, 0x483831);
    shopRow(
      f,
      room(p, () => [6, 0.896]),
      12.865,
      [[1, "SUMI HOUSE", 0x423835]],
    );
  } else {
    cornice(f, p, 0xddd0b5);
    shopRow(f, p, 12.877, [
      [1, "", 0x494849, 0x304b43],
      [1, "", 0x6c493a],
    ]);
  }
}

export function drawHuron(f, p) {
  if (!huronStudies[f.row]) return false;
  if (f.row === 9970) books(f, p);
  else if (f.row === 9891) market(f, p);
  else if (f.row === 16798) bank(f, p);
  else villageRow(f, p);
  return true;
}
