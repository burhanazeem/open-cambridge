// The tower of Christ Church, the double gable of Fire Headquarters,
// Larsen Hall and the paired brick facades across the Radcliffe Yard.
// Source building IDs, reference views and model dates in DISTRICT-HARVARD.md.
import { archTrim, arched, disk, stroke, roundHead, rail } from "./district-stonework.mjs";
import {
  pair,
  centres,
  white,
  granite,
  limestone,
  iron,
  slate,
  sash,
  ledge,
  doorway,
  steps,
  pediment,
  arch,
  archedLight,
  medallion,
  porticoColumn,
} from "./district-harvard-stone.mjs";
import { balustrade } from "./district-harvard-yard.mjs";

const study = (id, name, use, tone, floors, bearing, frontWidth, extra = {}) => ({
  id,
  name,
  use,
  tone,
  floors,
  bearing,
  frontWidth,
  kind: "brick",
  roof: slate,
  blank: true,
  upper: true,
  section: true,
  ...extra,
});
export const civicStudies = {
  7934: study("319-8", "Christ Church Cambridge", "civic", 0xcccfc9, 1, 32.3, 21, { kind: "wood" }),
  7936: study("323-2", "Cambridge Fire Headquarters", "civic", 0x88483a, 3, 279.6, 46.7, {
    crown: [61.6, 0xd9cfb9, "stone"],
  }),
  7980: study("319-7", "Larsen Hall", "academic", 0x99523f, 8, 42, 31.7, { upper: false }),
  8317: study("307-5", "Elizabeth Cary Agassiz House", "academic", 0x8e4b3e, 2, 117.5, 43.7, {
    upper: false,
  }),
  8328: study("307-2", "Fay House", "academic", 0x8d5040, 3, 222.1, 12.5),
};

const cream = 0xede8db,
  black = 0x272a2b,
  gold = 0xd4b36e,
  pale = 0xd3c8b4,
  wood = 0x56372b;
const near = (a, b, d = 1.4) => Math.abs(a - b) < d;

function blocks(f, p, x, y, w, color) {
  if (!f.fine || f.mobile) return;
  const n = Math.round(w / 1.263);
  for (const a of centres(n, x, w / n)) p.box(a, y, 0.586, 0.553, 0.441, 0.661, color);
}

// The open lights of the bell stage have a diagonal grille. Clip both
// families of oblique bars to the jambs and the circular head.
function lattice(p, x, y, r, h, z, tone) {
  const size = 0.738;
  for (const k of pair)
    for (let j = -Math.floor(r / size); j <= Math.ceil((h + 2 * r) / size); j++) {
      const level = j * size,
        offset = level - h;
      if (offset > Math.SQRT2 * r) continue;
      let a = Math.max(-r, -level),
        b = r;
      if (offset > -r) {
        const d = Math.sqrt(2 * r * r - offset * offset);
        b = (d - offset) / 2;
        if (offset > r) a = (-d - offset) / 2;
      }
      if (a >= b) continue;
      stroke(p, x + a * k, y + level + a, x + b * k, y + level + b, z, 0.084, tone);
    }
}

function meetingTower(f, p) {
  const { w, h } = f,
    x = w / 2;
  ledge(p, x, h - 1.628, w, 1.649, cream, 1.904);
  blocks(f, p, x, h - 2.013, w, white);
  for (const k of pair) {
    p.box(x + k * (x - 0.724), 0, 0.286, 1.204, h - 1.509, 0.554, cream);
    ledge(p, x + k * (x - 0.732), h - 2.854, 1.805, 0.61, white, 1.173);
  }
  if (f.base) {
    const r = 3.731,
      y = 1.326,
      t = 10.134;
    arched(p, x, t, 0.127, r, r, y, 0x24272a);
    archTrim(p, x, t, 0.361, r, r, 0.448, white);
    for (const k of pair) p.box(x + k * (r + 0.196), y, 0.258, 0.423, t - y, 0.257, cream);
    ledge(p, x, y - 0.412, 8.867, 0.451, white, 1.124);
    if (f.fine) lattice(p, x, y, r, t - y, 0.259, 0x655f57);
    return;
  }
  // Semicircular high lights, with short mullions crossing the arch.
  const y = 29.961,
    r = f.front ? 5.446 : 4.671;
  arch(p, x, y, r, r, 0.432, cream, 0x323a3c);
  for (const [i, a] of centres(7, x, r * 0.244).entries()) {
    const top = Math.sqrt((r - 0.204) ** 2 - (a - x) ** 2);
    p.box(a, y, 0.328, i % 2 ? 0.22 : 0.111, top, 0.134, white);
  }
  for (const b of [1.317, 2.79]) {
    const span = Math.sqrt((r - 0.19) ** 2 - b * b);
    p.box(x, y + b, 0.337, span * 2, 0.116, 0.136, cream);
  }
  ledge(p, x, 29.481, 2 * r + 0.841, 0.486, white, 0.969);
  ledge(p, x, 0, w, 1.217, granite);
  if (!f.front) return;
  medallion(p, x, 19.504, 2.643, cream, 0x35393b, 9, 0.317);
  for (let i = 0; i < 8; i++) {
    const t = (i * Math.PI) / 4;
    stroke(p, x, 19.503, x + 2.497 * Math.cos(t), 19.503 + 2.497 * Math.sin(t), 0.423, 0.151, white);
  }
  disk(p, x, 19.503, 0.451, 0.786, 0x3b4547, 20);
  disk(p, x, 19.503, 0.461, 0.721, white, 20);
  disk(p, x, 19.503, 0.487, 0.513, 0x303838, 20);
  steps(p, f, x, 0.989, 7.163, 1.498);
  arched(p, x, 9.909, 0.178, 3.568, 3.541, 0.895, 0x30251d);
  archTrim(p, x, 9.906, 0.517, 3.59, 3.571, 0.463, white);
  doorway(p, f, x, 0.988, 5.647, 8.684, 0x8a2a27, wood, 2);
  for (const k of pair) {
    p.box(x + k * 3.839, 0.878, 0.461, 0.438, 9.164, 0.543, cream);
    p.box(x + k * 7.304, 5.441, 0.212, 3.466, 5.223, 0.337, iron);
    p.box(x + k * 7.304, 5.667, 0.412, 3.078, 4.807, 0.124, white);
    if (f.fine)
      for (let i = 0; i < 6; i++)
        p.box(x + k * 7.304, 7.736 + i * 0.346, 0.514, 1.572 + 0.537 * Math.sin(i), 0.061, 0.053, slate);
  }
  p.apron(
    [
      [x - 3.819, 1.37],
      [x + 3.819, 1.37],
      [x + 3.819, 60.217],
      [x - 3.819, 60.217],
    ],
    0xe9caba,
  );
}

function christChurch(f, p) {
  const { w, h, base } = f,
    x = w / 2;
  if (h > 40 || (base > 41 && w > 10)) return meetingTower(f, p);
  if (w < 4 || base) return;
  ledge(p, x, h - 0.872, w, 0.878, cream, 1.242);
  ledge(p, x, 0.146, w, 0.814, 0x8c8272);
  if (h > 21.96 && h < 23.79) {
    const n = Math.max(1, Math.round(w / 14.331));
    for (const a of centres(n, x, w / n)) archedLight(p, f, a, 4.329, 6.552, 14.832, white, 1);
    for (const k of pair) p.box(x + k * (x - 0.636), 1.063, 0.236, 1.238, h - 1.781, 0.435, cream);
    blocks(f, p, x, h - 1.336, w, cream);
    return;
  }
  if (w < 7 || h < 10) return;
  const n = Math.max(1, Math.round(w / 10.3));
  for (const a of centres(n, x, w / n)) {
    sash(p, f, a, 2.612, 3.209, 5.414, white, 1);
    if (h > 15.1) sash(p, f, a, h - 6.623, 3.235, 4.682, white, 1);
  }
}

// Five shallow arches occupy three separate wall planes on the west side.
// Fit a full grid to each overhead door, including the higher middle stile.
function engineDoor(f, p, x, width, stone) {
  const r = width / 2,
    y = 12.461,
    rise = 1.534;
  const jamb = stone ? 0x9f8f76 : 0x774734;
  arched(p, x, y, 0.38, r, rise, 0.125, black);
  archTrim(p, x, y, 0.546, r, rise, 0.462, jamb);
  p.glass(x, 0.579, 0.419, width - 0.16, y - 0.594, 4, 0.365);
  for (const k of pair) {
    p.box(x + k * (r + 0.165), 0.19, 0.277, 0.329, y - 0.143, 0.643, jamb);
    p.box(x + k * r, 0.352, 0.482, 0.238, y - 0.272, 0.229, pale);
  }
  for (const a of centres(3, x, width / 4)) {
    const h = y + rise * Math.sqrt(1 - ((a - x) / r) ** 2) - 0.456;
    p.box(a, 0.381, 0.521, 0.239, h, 0.247, pale);
  }
  for (let j = 0; j < 7; j++) p.box(x, 0.385 + 1.931 * j, 0.519, width, 0.23, 0.234, pale);
  if (!f.fine) return;
  roundHead(
    p,
    x,
    y,
    0.624,
    r + 0.482,
    rise + 0.486,
    0.511,
    stone ? limestone : 0x864b3a,
    stone ? pale : 0x804334,
    13,
  );
  p.form(
    [
      [x - 0.426, 14.047],
      [x + 0.426, 14.047],
      [x + 0.632, 15.218],
      [x - 0.632, 15.218],
    ],
    0.692,
    white,
  );
  if (!stone)
    for (const k of pair) p.box(x + k * (r + 0.44), y - 0.149, 0.496, 0.715, 1.248, 0.812, pale, -k * 0.346);
}

function stationTop(f, p) {
  const x = f.w / 2;
  // Fit the pediment to the smaller of the two City shoulders.
  const y = 51.493;
  pediment(p, f, x, y, 23.371, 6.844, 0.866, pale, 0xb9a990);
  for (const k of pair) {
    rail(p, x + 9.886 * k, y + 0.748, x, 56.949, 0.974, 0.399, 0.321, cream);
    // Carved scrolls lead from the broad shoulder to the smaller gable.
    const a = x + k * 11.632;
    const profile = [
      [0, 50.625],
      [0.822, 49.421],
      [1.615, 48.667],
      [2.724, 48.258],
      [3.468, 47.435],
      [3.953, 46.623],
      [4.037, 45.647],
      [0, 45.647],
    ];
    p.form(
      profile.map(([v, y]) => [a + k * v, y]),
      0.362,
      0xb49e84,
    );
    if (f.fine) {
      medallion(p, a + k * 2.827, 46.891, 0.787, pale, 0x988972, 5, 0.437);
      stroke(p, a, 49.568, a + k * 2.293, 47.674, 0.444, 0.278, pale);
    }
    medallion(p, x + k * 10.636, 39.319, 1.989, pale, 0xb8a98e);
    disk(p, x + k * 10.636, 39.319, 0.31, 1.509, limestone, 23);
  }
  if (f.fine) {
    medallion(p, x, 54.041, 1.582, cream, 0xac9b86, 7, 1.04);
    for (const k of pair) {
      for (let i = 0; i < 4; i++)
        p.box(x + k * (2.282 + 0.885 * i), 52.536, 1.05, 0.282, 1.548 - i * 0.237, 0.176, cream, k * 0.57);
    }
  }
  const sill = 31.381,
    t = 42.672,
    r = 4.947;
  arch(p, x, t, r, r, 0.726, white, 0x586071, false, 12, 0.597);
  ledge(p, x, 30.238, 12.12, 0.989, limestone, 1.318);
  for (const k of pair) {
    p.glass(x + 3.487 * k, sill, 0.245, 1.878, 9.788, 1);
    p.box(x + 4.731 * k, sill, 0.349, 0.475, t - sill, 0.537, pale);
    porticoColumn(p, f, x + k * 2.231, sill, 0.454, 0.633, 10.917, white);
    ledge(p, x + k * 3.738, 41.61, 3.57, 0.774, pale, 1.237);
  }
  archedLight(p, f, x, sill, 3.787, 13.917, cream, 1);
  for (let j = 1; j < 10; j++) {
    const a = (j * Math.PI) / 10;
    stroke(p, x, t, x + 4.487 * Math.cos(a), t + 4.487 * Math.sin(a), 0.699, 0.137, white);
  }
  p.box(x, 47.658, 0.613, 0.676, 2.361, 0.577, pale);
}

function headquarters(f, p) {
  const { w, h, base, bearing } = f,
    x = w / 2;
  if (base > 60) {
    f.tone = white;
    f.kind = "stone";
    p.box(x, 1.127, 0.169, 5.712, 9.215, 0.319, black);
    for (const a of centres(7, x, 0.872)) p.box(a, 1.227, 0.429, 0.453, 8.959, 0.443, limestone);
    ledge(p, x, h - 0.95, w, 0.972, white, 1.928);
    return;
  }
  if (base > 29.6 && base < 31) {
    ledge(p, x, h - 1.027, w, 1.025, pale);
    return;
  }
  if (base || w < 7 || h < 14) return;
  const west = near(bearing, 279.6),
    east = near(bearing, 99.6);
  const gable = (west || east) && h > 39;
  const wing = (west || east) && near(h, 30.1);
  const count = gable ? 3 : Math.max(1, Math.round(w / 15.773));
  const pitch = w / count;
  if (gable) stationTop(f, p);
  if (wing) balustrade(f, p, x, h - 0.113, w - 0.713, pale);
  if (h > 28) {
    ledge(p, x, 15.742, w, 0.754, pale, 1.288);
    ledge(p, x, 29.342, w, 0.74, pale, 1.453);
    blocks(f, p, x, 28.89, w, limestone);
  } else ledge(p, x, h - 0.688, w, 0.68, pale, 1.187);
  if (f.front) {
    p.box(x, 0.152, 0.106, w, 15.63, 0.212, limestone);
    if (f.fine) {
      for (let j = 1; j <= 8; j++) stroke(p, 0, 1.785 * j, w, 1.785 * j, 0.237, 0.062, 0x928778);
      for (const a of centres(7, x, w / 8)) stroke(p, a, 0.265, a, 15.781, 0.24, 0.066, 0x908473);
    }
    for (const k of pair) {
      const a = x + k * (x - 0.922);
      p.box(a, 10.582, 0.639, 0.934, 2.133, 1.141, iron);
      p.box(a, 10.877, 0.791, 0.656, 1.494, 1.036, 0xdabb79);
    }
  }
  for (const a of centres(count, x, pitch)) {
    if (west && (gable || wing)) engineDoor(f, p, a, Math.min(11.472, pitch * 0.683), f.front);
    else {
      const width = Math.min(5.323, pitch * 0.492);
      sash(p, f, a, 3.681, width, h > 28 ? 8.573 : 11.561, white, 1);
      ledge(p, a, h > 28 ? 12.756 : 15.701, width + 1.013, 0.567, pale);
    }
    if (h < 28) continue;
    const width = Math.min(4.027, pitch * 0.432);
    sash(p, f, a, 18.782, width, 8.593, white, 1);
    ledge(p, a, 27.642, width + 1.534, 0.899, pale, 1.109);
    if (gable && west) balustrade(f, p, a, 16.498, width + 1.168, white);
  }
  if (f.front) {
    // Low red cap above the four small faces of the central lantern.
    p.column(x - 0.12, 76.328, -50.884, 7.269, 1.783, 0x873527);
    p.column(x - 0.12, 78.107, -50.884, 5.727, 1.587, 0xa4402c);
    p.column(x - 0.12, 79.642, -50.884, 4.126, 0.961, 0xa5422e);
    p.column(x, 80.594, -50.877, 0.376, 1.421, gold);
  }
}

function slit(p, f, x, y, width, h) {
  p.box(x, y, 0.079, width, h, 0.106, 0x3b2926);
  p.glass(x - 0.124, y + 0.421, 0.151, width - 0.711, h - 0.642, 4);
  if (f.fine) {
    p.form(
      [
        [x + width / 2, y],
        [x + width / 2, y + h],
        [x + width / 2 - 0.601, y + h - 0.241],
        [x + width / 2 - 0.601, y + 0.428],
      ],
      0.176,
      0x613227,
    );
    p.form(
      [
        [x - width / 2, y],
        [x + width / 2, y],
        [x + width / 2 - 0.601, y + 0.428],
        [x - width / 2 + 0.22, y + 0.429],
      ],
      0.179,
      0x874b37,
    );
  }
}

// Larsen's window clusters skip whole courses of otherwise uninterrupted
// red brick. Adjacent walls deliberately use different sparse arrangements.
function larsen(f, p) {
  const { w, h, bearing } = f,
    x = w / 2;
  const entry = f.front || (near(bearing, 222.3) && w > 25 && h > 108);
  if (entry) {
    const a = x + (f.front ? 3 : -2.263);
    arched(p, a, 15.117, 0.178, 6.178, 7.148, 0.276, 0x392825);
    archTrim(p, a, 15.117, 0.365, 6.178, 7.147, 0.592, 0x843a2d);
    p.glass(a, 9.788, 0.218, 10.866, 5.178, 5, 0.368);
    p.glass(a, 1.217, 0.221, 6.751, 7.646, 3, 0.916);
    p.box(a, 9.084, 0.561, 12.079, 1.39, 1.44, copperTrim);
    p.box(a, 1.141, 0.331, 0.231, 7.781, 0.321, black);
    for (const k of pair) p.box(a + k * 3.488, 0.873, 0.305, 0.267, 8.117, 0.49, black);
    steps(p, f, a, 1.193, 12.871, 1.683);
  }
  if (w < 9) return;
  const key = ((Math.floor(f.X + f.Y) % 5) + 5) % 5;
  if (!entry && near(bearing, 132) && w > 21) {
    p.box(x, 0.046, 0.142, w - 0.372, 10.448, 0.211, 0x42312c);
    p.glass(x, 1.616, 0.278, w - 5.429, 7.345, 1);
    p.box(x, 10.373, 1.453, w, 0.824, 3.026, 0x8d6e55);
  }
  for (let j = 0; j < 6; j++) {
    const i = (j + key) % 6;
    const count = Math.min(Math.floor((w - 3) / 5.313), [2, 0, 3, 1, 0, 2][i]);
    if (!count) continue;
    const center = x + (w - count * 5.296) * 0.31 * Math.sin(j * 2.48 + key);
    const y = 27.063 + j * 11.739;
    for (const a of centres(count, center, 5.319)) slit(p, f, a, y, 2.701, 5.073);
  }
}
const copperTrim = 0x47645c;

function agassiz(f, p) {
  const { w, h, bearing } = f,
    x = w / 2;
  if (w < 5) return;
  ledge(p, x, 0.146, w, 3.619, granite, 1.386);
  ledge(p, x, h - 1.262, w, 1.276, white, 1.772);
  blocks(f, p, x, h - 1.675, w, white);
  if (h < 35) {
    if (w > 8) sash(p, f, x, 6.383, 3.95, 7.018, cream, 1);
    return;
  }
  ledge(p, x, 17.917, w, 1.187, limestone, 1.312);
  if (f.front) {
    const pitch = (w - 4.124) / 3;
    p.box(x, 3.828, 0.086, w - 0.712, 31.086, 0.158, 0x6c4236);
    steps(p, f, x, 4.352, w - 0.908, 1.398);
    for (const a of centres(4, x, pitch)) {
      porticoColumn(p, f, a, 4.326, 2.72, 2.86, 30.829, pale);
      if (f.fine) {
        for (const k of pair) disk(p, a + 1.547 * k, 33.273, 4.236, 0.598, white, 21);
        for (const k of pair) p.box(a + k * 0.57, 5.864, 4.043, 0.101, 25.317, 0.091, 0xc7bca5);
      }
    }
    p.box(x, 35.088, 1.729, w + 0.82, 4.436, 5.194, pale);
    p.box(x, 39.496, 1.849, w + 1.147, 0.718, 5.384, cream);
    for (const [i, a] of centres(3, x, pitch).entries()) {
      if (i === 1) {
        doorway(p, f, a, 4.373, 6.53, 10.627, wood, cream, 2);
        p.glass(a, 15.591, 0.28, 6.731, 1.812, 1);
        p.box(a, 20.641, 0.368, 7.914, 13.012, 0.257, 0x8d1e31);
        p.sign(a, 25.711, 0.525, 6.893, 1.874, "RADCLIFFE", null, white);
      } else {
        sash(p, f, a, 5.371, 6.526, 9.706, white, 1);
        sash(p, f, a, 21.211, 6.947, 12.482, white, 1);
      }
      ledge(p, a, 34.109, 8.963, 0.787, cream);
    }
    p.apron([
      [x - 9.294, 6.78],
      [x + 9.294, 6.78],
      [x + 9.294, 19.96],
      [x - 9.294, 19.96],
    ]);
    return;
  }
  if (w < 9) return;
  const n = Math.max(1, Math.round(w / 14.124));
  for (const a of centres(n, x, w / n)) {
    sash(p, f, a, 6.088, 4.192, 9.165, cream, 1);
    if (near(bearing, 117.5)) sash(p, f, a, 21.571, 5.45, 12.411, white, 1);
    else archedLight(p, f, a, 22.117, 5.28, 13.517, cream);
    ledge(p, a, 35.878, 6.872, 0.778, limestone);
  }
}

function fay(f, p) {
  const { w, h, base } = f,
    x = w / 2;
  if (f.front) {
    steps(p, f, x, 2.418, 10.726, 1.261);
    doorway(p, f, x, 2.423, 4.886, 8.418, white, white, 2);
    for (const k of pair) {
      p.glass(x + k * 1.252, 6.567, 0.421, 2.114, 3.947, 4);
      const a = x + k * 4.081;
      p.box(a, 2.385, 0.833, 1.487, 9.847, 1.497, cream);
      ledge(p, a, 11.647, 1.953, 0.585, white, 2.149);
      rail(p, a, 5.143, a - 0.27 * k, 2.814, 2.421, 0.146, 0.181, iron);
    }
    p.box(x, 12.063, 0.77, w + 0.763, 1.783, 2.261, white);
    balustrade(f, p, x, 13.831, w - 0.387, cream);
    return;
  }
  if (w < 3.62 || base > 20) return;
  ledge(p, x, h - 1.073, w, 1.073, cream, 1.199);
  blocks(f, p, x, h - 1.469, w, cream);
  if (base) {
    for (const a of centres(3, x, 2.845)) sash(p, f, a, 3.742, 2.544, 7.89, white, 1);
    sash(p, f, x, 15.032, 3.842, 6.851, white, 1);
    return;
  }
  ledge(p, x, 0.228, w, 1.813, granite);
  const n = Math.max(1, Math.round(w / 10.024));
  const width = Math.min(3.863, (w / n) * 0.682);
  for (const a of centres(n, x, w / (n + 0.129))) {
    for (const y of [4.139, 17.373, 28.748]) {
      if (y + 7.641 >= h - 1.083) continue;
      const t = y > 28 ? 6.969 : 7.656;
      sash(p, f, a, y, width, t, white, 1);
      if (f.fine) archTrim(p, a, y + t + 0.085, 0.278, width * 0.581, 0.389, 0.249, limestone);
    }
  }
}

export function drawCivic(f, p) {
  switch (f.row) {
    case 7934:
      christChurch(f, p);
      return true;
    case 7936:
      headquarters(f, p);
      return true;
    case 7980:
      larsen(f, p);
      return true;
    case 8317:
      agassiz(f, p);
      return true;
    case 8328:
      fay(f, p);
      return true;
    default:
      return false;
  }
}
