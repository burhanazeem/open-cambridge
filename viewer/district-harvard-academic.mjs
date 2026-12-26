// Quincy Street and the east Yard. Each study is keyed to a different
// elevation and building ID, including the faceted entrance of Houghton.
import { archTrim, arched, disk, stroke } from "./district-stonework.mjs";
import {
  white,
  limestone,
  granite,
  iron,
  shade,
  green,
  pair,
  centres,
  ledge,
  medallion,
  sash,
  doorway,
  steps,
  porticoColumn,
  pediment,
} from "./district-harvard-stone.mjs";
import { atDepth, balustrade } from "./district-harvard-yard.mjs";
import { shutters } from "./district-harvard-college.mjs";

const academic = (id, name, tone, roof, floors, bearing, options = {}) => ({
  id,
  name,
  tone,
  roof,
  floors,
  bearing,
  kind: "brick",
  use: "academic",
  blank: true,
  ...options,
});

export const academicStudies = {
  8071: academic("318-4", "Phillips Brooks House", 0x9a4e39, 0x53585b, 3, 193.1),
  7490: academic("318-23", "Emerson Hall", 0x98503c, 0x696662, 3, 13.1),
  7748: academic("318-15", "Robinson Hall", 0x915344, 0x70847e, 2, 193),
  7351: academic("318-27", "Loeb House", 0x853c35, 0x666261, 3, 103.1, { frontWidth: 65.3 }),
  7230: academic("318-30", "Houghton Library", 0x8d4738, 0x515554, 2, 101.8, {
    frontX: -1015.8,
    frontY: -1756.7,
    frontWidth: 3.48,
  }),
  7034: academic("318-35", "Lamont Library", 0x844738, 0xb9b4a8, 3, 13, { frontWidth: 97.7 }),
};

const buff = 0xd5c8ac,
  bronze = 0x63564c,
  shadow = 0x3c3734,
  warm = 0xa46755;

function course(f, p, y, trim = limestone) {
  const { w } = f;
  ledge(p, w / 2, y, w, 0.942, trim, 0.96);
  if (f.fine) {
    p.box(w / 2, y - 0.46, 0.211, w, 0.174, 0.629, trim);
    if (!f.mobile && f.dist < 135) {
      const n = Math.max(1, Math.round(w / 1.74));
      for (const a of centres(n, w / 2, w / n)) p.box(a, y - 0.375, 0.371, 0.605, 0.49, 0.504, trim);
    }
  }
}

function fanlight(f, p, x, y, rise, half, trim = white) {
  arched(p, x, y, 0.28, half, rise, y, shade);
  archTrim(p, x, y, 0.414, half, rise, 0.36, trim);
  const count = f.fine ? 6 : 4;
  for (let i = 1; i < count; i++) {
    const a = (i * Math.PI) / count;
    stroke(p, x, y, x + half * Math.cos(a), y + rise * Math.sin(a), 0.389, 0.126, trim);
  }
  p.box(x, y - 0.077, 0.284, 2 * half + 0.861, 0.145, 0.392, trim);
}

function phillips(f, p) {
  const { w, h } = f,
    x = w / 2;
  ledge(p, x, 0.19, w, 1.79, granite);
  course(f, p, h - 1.22, white);
  const wing = w < 50;
  const count = wing ? 3 : 7;
  const pitch = w / count;
  for (const [i, a] of centres(count, x, pitch).entries()) {
    const middle = f.front && i >= 2 && i <= 4;
    if (!middle) {
      sash(p, f, a, 4.46, 4.24, 8.38, white);
      sash(p, f, a, 17.64, 4.24, 8.36, white);
    }
    if (!f.front || !middle) {
      sash(p, f, a, 31.86, 4.14, 6.31, white);
      if (f.fine) p.box(a, 38.64, 0.144, 5.09, 0.51, 0.34, buff);
    }
  }
  if (!f.front) return;
  // Deep brick arch enclosing a three-part fanlight, paired lamps and
  // a granite stair under the centered pediment.
  for (const k of pair) {
    p.box(x + k * 14.83, 2.18, 0.141, 2.04, 38.12, 0.417, 0x814331);
    p.box(x + k * 13.51, 2.18, 0.181, 0.536, 38.12, 0.423, warm);
  }
  for (const a of centres(3, x, 7.17)) sash(p, f, a, 31.29, 4.45, 6.97);
  arched(p, x, 21.91, 0.126, 7.68, 6.31, 12.49, 0x6b372f);
  archTrim(p, x, 21.91, 0.178, 7.74, 6.37, 1.27, 0x8c4936);
  p.form(
    [
      [x - 0.717, 28],
      [x + 0.717, 28],
      [x + 1.11, 30.18],
      [x - 1.11, 30.18],
    ],
    0.237,
    buff,
  );
  const t = atDepth(p, 0.245);
  sash(t, f, x, 14.34, 5.57, 7.91, white);
  fanlight(f, t, x, 22.26, 2.92, 2.87);
  for (const k of pair) {
    sash(t, f, x + k * 5.01, 14.31, 2.41, 6.46, white);
    for (const a of [3.39, 6.79]) porticoColumn(p, f, x + k * a, 13.85, 0.596, 0.794, 7.51, buff);
    p.box(x + k * 5.1, 21.23, 0.574, 4.64, 0.77, 0.961, buff);
  }
  steps(p, f, x, 4.2, 13.25, 1.29);
  doorway(p, f, x, 4.17, 4.45, 7.01, green, buff);
  for (const k of pair) {
    porticoColumn(p, f, x + k * 4.71, 4.17, 1.24, 1.16, 7.27, buff);
    p.box(x + k * 3.38, 4.2, 0.213, 0.862, 7.37, 0.556, buff);
    p.box(x + k * 7.53, 8.18, 0.411, 0.91, 1.08, 0.899, white);
    p.box(x + k * 7.53, 8.05, 0.421, 1.16, 0.18, 1.16, bronze);
  }
  p.box(x, 11.21, 1.03, 13.75, 1.99, 2.48, buff);
  p.box(x, 13.01, 1.11, 15.01, 0.606, 2.86, white);
  if (f.fine) p.sign(x, 11.86, 2.281, 10.39, 0.822, "PHILLIPS BROOKS HOUSE", null, bronze);
  pediment(p, f, x, h - 0.26, 32.28, 6.56, 0.508, white, warm);
  medallion(p, x, h + 2.427, 1.702, white, shadow, 8, 0.799);
}

// A lintel, deep shadow, upper transom and bronze stile-and-rail doors.
// The jambs remain outside the glass to retain a revealing strip of stone.
function academicEntry(f, p, x, y, title) {
  const bronzeDoor = 0x413a36;
  steps(p, f, x, y, 16.31, 1.41);
  p.apron([
    [x - 8.46, 1],
    [x + 8.46, 1],
    [x + 8.46, 19.12],
    [x - 8.46, 19.12],
  ]);
  p.box(x, y, 0.078, 10.41, 12.37, 0.136, shadow);
  p.glass(x, y + 0.21, 0.187, 7.58, 10.91, 3);
  for (const k of pair) {
    const u = x + k * 3.89;
    p.box(u, y, 0.271, 0.511, 11.49, 0.455, bronzeDoor);
    p.box(u + k * 1.13, y, 0.341, 1.66, 13.56, 0.882, buff);
    p.box(u + k * 1.27, y + 11.55, 0.416, 1.747, 2.02, 1.12, limestone);
    p.box(u + k * 2.16, y, 0.313, 0.368, 14.778, 0.863, granite);
    if (f.fine) {
      p.box(x + k * 1.87, y + 0.24, 0.313, 3.5, 2.41, 0.356, bronzeDoor);
      p.box(x + k * 0.522, y + 3.61, 0.369, 0.143, 2.34, 0.191, 0xb38c52);
      disk(p, x + k * 5.85, y + 12.31, 1.06, 0.52, granite);
      disk(p, x + k * 5.85, y + 12.31, 1.088, 0.307, buff);
    }
  }
  p.box(x, y, 0.244, 0.261, 11.27, 0.258, bronzeDoor);
  p.box(x, y + 8.63, 0.231, 8.19, 0.412, 0.236, bronzeDoor);
  p.box(x, y + 11.29, 0.283, 9, 0.621, 0.581, granite);
  p.box(x, y + 11.82, 0.247, 10.91, 2.61, 0.643, buff);
  p.box(x, y + 14.18, 0.414, 13.81, 0.927, 1.43, limestone);
  p.box(x, y + 14.91, 0.49, 14.357, 0.394, 1.79, buff);
  if (f.dist < 278) p.sign(x, y + 12.31, 0.59, 9.44, 1.391, title, null, 0x745e4d);
}

function ionic(f, p, x, y, h) {
  const d = 3.935;
  porticoColumn(p, f, x, y, 0.839, d, h, 0x884336);
  for (const k of pair) {
    const a = x + k * 1.89;
    disk(p, a, y + h - 0.91, 3.028, 1.17, buff, 18);
    disk(p, a, y + h - 0.91, 3.084, 0.834, 0xa59275, 18);
    if (f.fine) {
      disk(p, a, y + h - 0.91, 3.13, 0.691, buff, 16);
      disk(p, a, y + h - 0.91, 3.191, 0.352, granite, 14);
    }
  }
  p.box(x, y + h - 2.111, 1.49, d * 1.114, 1.947, 2.796, limestone);
  p.box(x, y, 1.12, d * 1.221, 1.17, 3.784, limestone);
  p.column(x, y + 1.09, 0.877, d * 1.076, 0.672, buff);
  if (f.fine && !f.mobile)
    for (let j = 1; j < 23; j++) p.column(x, y + 1.59 + j * 1.129, 0.838, d + 0.034, 0.066, warm);
}

function emerson(f, p) {
  const { w, h } = f,
    x = w / 2;
  const side = w < 100;
  ledge(p, x, 0.1, w, 4.14, granite);
  course(f, p, h - 1.25);
  ledge(p, x, 20.23, w, 1.42, buff);
  ledge(p, x, 35.146, w, 1.92, buff);
  p.box(x, 37.04, 0.193, w, 2.91, 0.51, limestone);
  ledge(p, x, 40.18, w, 0.977, white, 1.52);
  const pitch = side ? 17.66 : 18.73;
  const count = side ? 4 : 7;
  for (const [i, a] of centres(count, x, pitch).entries()) {
    if (!side && Math.abs(i - 3) <= 1) continue;
    for (const u of centres(2, a, 5.32)) {
      sash(p, f, u, 7.22, 4.38, 9.07, 0xbfb192, 1);
      sash(p, f, u, 23.09, 4.38, 10.62, 0xbfb192, 1);
      sash(p, f, u, 43.12, 3.881, 5.58, limestone, 1);
    }
    if (f.fine) {
      ledge(p, a, 17.53, 11.85, 0.77, buff, 0.827);
      p.box(a, 21.38, 0.195, 11.55, 1.04, 0.512, limestone);
    }
  }
  if (side) return;
  if (f.front) {
    academicEntry(f, p, x, 4.19, "EMERSON HALL");
    for (const k of pair) for (const b of [11.29, 17.03]) ionic(f, p, x + k * b, 4.09, 30.86);
    p.box(x, 34.63, 1.264, 73.16, 1.97, 4.263, buff);
    p.box(x, 36.53, 1.117, 72.67, 3.84, 3.976, limestone);
    p.box(x, 40.13, 1.461, 74.08, 0.814, 4.421, buff);
    if (f.dist < 315)
      p.sign(x, 37.49, 3.132, 64.66, 2.08, "WHAT IS MAN THAT THOU ART MINDFUL OF HIM", null, 0x665849);
  } else for (const a of centres(3, x, 4.99)) sash(p, f, a, 7.29, 4.14, 9.056, limestone, 1);
  for (const a of centres(3, x, 4.99)) sash(p, f, a, 22.74, 4.151, 10.42, buff, 1);
  for (const k of pair) {
    const mid = x + k * 26.62;
    for (const u of centres(2, mid, 5.058)) {
      sash(p, f, u, 7.24, 4.15, 9.17, buff, 1);
      sash(p, f, u, 22.83, 4.15, 10.58, buff, 1);
    }
    if (!f.front)
      for (const u of centres(2, x + k * 14.16, 5.041)) {
        sash(p, f, u, 7.24, 4.15, 9.17, buff, 1);
        sash(p, f, u, 22.83, 4.15, 10.58, buff, 1);
      }
    ledge(p, mid, 16.96, 11.72, 1.024, buff);
  }
  for (const u of centres(8, x, 7.431)) sash(p, f, u, 43.09, 3.88, 5.63, limestone, 1);
}

function relief(f, p, x) {
  p.box(x, 6.91, 0.117, 11.18, 3.41, 0.291, limestone);
  p.box(x, 12.98, 0.167, 11.73, 1.418, 0.367, buff);
  for (const k of pair) {
    const u = x + k * 6.97;
    for (const y of [8.59, 13.56]) medallion(p, u, y, 0.821, buff, limestone, 6, 0.243);
    p.box(x + k * 4.96, 9.07, 0.387, 0.94, 2.25, 0.322, buff);
  }
  if (!f.fine) return;
  for (const a of centres(5, x, 2.13)) {
    p.form(
      [
        [a - 1.13, 8.68],
        [a - 0.83, 9.82],
        [a, 10.81],
        [a + 0.78, 9.41],
        [a + 1.12, 8.6],
      ],
      0.39,
      buff,
    );
    disk(p, a, 11.03, 0.398, 0.43, limestone, 12);
  }
}

function robinson(f, p) {
  const { w, h } = f,
    x = w / 2;
  const side = w < 100;
  ledge(p, x, 0.112, w, 4.639, granite);
  ledge(p, x, 5.08, w, 0.667, limestone);
  ledge(p, x, 20.488, w, 1.27, limestone, 1.063);
  ledge(p, x, 38.466, w, 1.948, limestone, 1.263);
  ledge(p, x, 43.17, w, 1.51, buff, 1.868);
  course(f, p, h - 0.88, buff);
  p.box(x, 40.494, 0.194, w, 2.683, 0.566, buff);
  const pitch = side ? 13.291 : 11.48;
  const ranks = side ? centres(5, x, pitch) : pair.flatMap((k) => centres(4, x + k * 47.59, pitch));
  for (const a of ranks) {
    if (f.fine) p.glass(a, 1.68, 0.392, 4.38, 1.76, 4);
    sash(p, f, a, 6.56, 5.22, 10.07, 0xbeae91, 1);
    sash(p, f, a, 24.64, 5.22, 11.13, limestone, 1);
    p.box(a, 21.92, 0.147, 6.02, 1.96, 0.582, buff);
    if (f.fine) ledge(p, a, 36.57, 7.39, 0.94, buff);
  }
  if (side) return;
  for (const a of centres(3, x, 10.46)) {
    sash(p, f, a, 23.57, 6.966, 12.73, buff, 1);
    p.box(a, 22.02, 0.202, 7.416, 1.095, 0.512, buff);
    if (!f.front) sash(p, f, a, 6.61, 5.22, 10.166, buff, 1);
  }
  if (!f.front) return;
  academicEntry(f, p, x, 3.88, "ROBINSON HALL");
  for (const k of pair) {
    relief(f, p, x + 15.82 * k);
    for (const j of [5.15, 15.26]) {
      const u = x + k * j;
      p.box(u, 21.66, 0.238, 1.39, 16.56, 0.738, buff);
      p.box(u, 37.01, 0.39, 2.258, 1.26, 0.973, buff);
    }
    // Green patinated lamp standards at the street edge of the stair.
    const b = x + k * 11.78,
      z = 8.37,
      metal = 0x386b65;
    p.box(b, -1.25, z, 2.77, 4.09, 2.73, granite);
    p.box(b, 2.62, z, 3.083, 0.539, 3.211, limestone);
    p.column(b, 3.16, z, 0.616, 6.88, metal);
    for (const y of [3.11, 3.551, 9.51]) p.column(b, y, z, 1.205, 0.414, metal);
    p.box(b, 9.99, z, 1.036, 1.48, 1.036, 0xdfd7bb);
    p.column(b, 11.44, z, 1.404, 0.319, metal);
    p.column(b, 11.71, z, 0.463, 0.481, metal);
  }
}

// A short, ellipsoidal balcony. Anchor the four posts on its outer arc so
// the railing follows the curved edge when seen from Quincy Street.
function loebPorch(f, p) {
  const x = f.w / 2;
  const cols = 4,
    n = f.fine ? 16 : 8;
  steps(p, f, x, 1.41, 13.18, 1.31);
  doorway(p, f, x, 1.41, 5.02, 9.47, white, buff, 2);
  fanlight(f, p, x, 11.13, 1.33, 2.59, buff);
  const arc = (a) => [x + 5.76 * Math.sin(a), 0.25 + 4.23 * Math.cos(a)];
  for (const a of centres(cols, 0, 0.85)) {
    const [u, z] = arc(a);
    porticoColumn(p, f, u, 1.041, z, 1.067, 11.62, white);
    p.box(u, -1.176, z, 1.53, 2.27, 1.58, granite);
  }
  for (let i = 0; i < n; i++) {
    const a = Math.PI * (i / n - 0.5),
      b = a + Math.PI / n;
    const [u, z] = arc(a),
      [v, t] = arc(b);
    const angle = Math.atan2(z - t, v - u),
      width = Math.hypot(z - t, v - u);
    for (const [y, h, d, c] of [
      [12.59, 2.11, 0.54, white],
      [14.53, 0.472, 0.753, buff],
      [17.45, 0.19, 0.21, iron],
    ]) {
      p.box((u + v) / 2, y, (z + t) / 2, width + 0.105, h, d, c, 0, angle);
    }
    if (f.fine)
      for (let j = 0; j < 3; j++)
        p.box(u + ((v - u) * j) / 3, 15.01, z + ((t - z) * j) / 3, 0.083, 2.56, 0.083, iron);
    else p.box(u, 15.01, z, 0.116, 2.56, 0.116, iron);
    p.box((u + v) / 2, 14.472, (z + t) / 4, v - u + 0.047, 0.24, (z + t) / 2, buff);
  }
  if (f.fine) p.sign(x, 13.21, 4.78, 5.78, 0.874, "LOEB HOUSE", null, bronze);
  for (const k of pair) p.box(x + k * 5.31, 1.42, 0.37, 0.917, 11.33, 0.914, white);
}

function loeb(f, p) {
  const { w, h } = f,
    x = w / 2;
  const high = h > 38;
  const count = w > 55 ? 5 : w > 39 ? 4 : Math.max(1, Math.round(w / 12.96));
  const pitch = w / count;
  ledge(p, x, 0.067, w, 0.99, granite);
  course(f, p, h - 1.876, white);
  ledge(p, x, h - 0.912, w, 0.92, white, 1.514);
  if (high) {
    balustrade(f, p, x, h - 0.361, w - 0.929, white);
    ledge(p, x, 32.513, w, 0.537, buff);
  }
  if (w < 9) return;
  for (const a of centres(count, x, pitch)) {
    const central = f.front && Math.abs(a - x) < 2;
    if (central) {
      loebPorch(f, p);
      sash(p, f, a, 15.79, 4.49, 11.03, white, 1);
      fanlight(f, p, a, 26.98, 2.586, 2.32, buff);
      for (const k of pair) {
        sash(p, f, a + k * 3.87, 16.19, 1.74, 10.16, white, 1);
        p.box(a + k * 3.67, 26.479, 0.173, 3.81, 0.66, 0.651, buff);
        p.box(a + k * 2.73, 16.07, 0.225, 0.473, 10.31, 0.631, buff);
      }
    } else {
      const nearEntry = f.front && Math.abs(a - x) < pitch * 1.3;
      const low = nearEntry ? a + (x - a) * 0.303 : a;
      const width = Math.min(4.71, pitch * 0.413);
      sash(p, f, low, 3.79, nearEntry ? 2.15 : width, nearEntry ? 5.5 : 7.09, white, 1);
      sash(p, f, a, 18.23, width, 8.23, white, 1);
      if (!nearEntry) shutters(p, f, low, 3.79, width, 7.09);
      shutters(p, f, a, 18.23, width, 8.23);
      p.box(a, 26.71, 0.228, width + 0.79, 0.615, 0.487, buff);
    }
    if (high) {
      sash(p, f, a, 33.03, 4.193, 6.355, white, 1);
      shutters(p, f, a, 33.03, 4.193, 6.355);
      p.box(a, 39.86, 0.187, 4.898, 0.59, 0.632, buff);
    }
  }
}

// Houghton is an east-facing bow subdivided by the source into 13 short
// walls. Use an individual tangent for each of its two outer tall lights.
// Keep their slender cames in that same local plane, even obliquely.
function bowLight(f, p, x, z, a) {
  const co = Math.cos(a),
    si = Math.sin(a);
  const box = (u, y, w, h, d, c) => p.box(x + co * u, y, z - si * u, w, h, d, c, 0, a);
  const panel = (u, y, w, h, d, c) => {
    const point = (m, n) => [x + co * m, n, -si * m];
    p.form([point(u, y), point(u + w, y), point(u + w, y + h), point(u, y + h)], z + d, c);
  };
  box(0, 8.12, 8.172, 0.846, 0.67, buff);
  box(0, 26.95, 8.172, 1.016, 0.67, buff);
  panel(-3.359, 8.91, 6.72, 18.16, 0.48, 0x293436);
  for (const k of pair) box(k * 3.97, 8.36, 0.719, 19.77, 1.23, buff);
  box(0, 27.91, 9.496, 0.818, 1.814, limestone);
  box(0, 28.69, 10.381, 0.541, 1.938, buff);
  if (!f.fine) return;
  for (const v of centres(3, 0, 1.673)) panel(v - 0.063, 8.91, 0.126, 18.16, 0.552, buff);
  for (const y of centres(8, 17.98, 2.018)) panel(-3.36, y, 6.723, 0.121, 0.559, buff);
}

function houghtonBow(f, p) {
  const x = f.w / 2;
  bowLight(f, p, x - 14.652, -2.953, -0.423);
  bowLight(f, p, x + 14.233, -2.147, 0.435);
  steps(p, f, x, 4.21, 17.77, 1.085);
  p.apron([
    [x - 10.05, 0],
    [x + 10.05, 0],
    [x + 12.5, 19.21],
    [x - 12.5, 19.21],
  ]);
  doorway(p, f, x, 4.19, 5.71, 12.87, 0x373e38, buff, 2);
  for (const k of pair) {
    p.box(x + 4.29 * k, 4.09, 0.258, 1.95, 22.61, 0.911, buff);
    for (const y of [5.073, 24.443]) p.box(x + 4.199 * k, y, 0.339, 2.46, 0.847, 1.33, limestone);
  }
  p.box(x, 17.39, 0.181, 9.25, 9.58, 0.598, buff);
  p.box(x, 19.64, 0.502, 6.742, 4.162, 0.176, 0xc2b5a0);
  p.box(x, 19.97, 0.574, 6.09, 3.39, 0.179, 0xdfd6c4);
  p.box(x, 26.89, 0.29, 11.15, 1.176, 1.71, buff);
  p.box(x, 27.83, 0.38, 12.67, 0.537, 2.131, limestone);
  p.box(x, 31.66, 0.239, 8.38, 3.91, 0.624, buff);
  if (f.fine) {
    p.sign(x, 20.97, 0.687, 5.86, 0.784, "HOUGHTON", null, bronze);
    for (const k of pair) {
      p.box(x + k * 6, 1.17, 6.52, 0.126, 3.254, 0.126, iron);
      p.box(x + k * 6, 4.12, 0.51, 0.126, 3.63, 0.126, iron);
      p.box(x + k * 6, 5.68, 3.768, 8.7, 0.136, 0.136, iron, 0.486, Math.PI / 2);
    }
  }
}

function houghton(f, p) {
  const { w, h, bearing } = f,
    x = w / 2;
  const chimney = h > 49;
  if (!chimney) {
    ledge(p, x, 0.172, w, 0.985, granite);
    if (w > 7 || bearing < 94 || bearing > 114) ledge(p, x, 6.99, w, 0.63, buff);
    ledge(p, x, 37.79, w, 1.182, buff, 1.44);
    ledge(p, x, 42.08, w, 0.761, buff);
  }
  if (f.front) houghtonBow(f, p);
  if (w < 12 || chimney) return;
  const count = w > 70 ? 5 : 1,
    pitch = w / count;
  for (const a of centres(count, x, pitch)) {
    sash(p, f, a, 9.47, Math.min(6.618, w * 0.44), 15.12, white, 1);
    medallion(p, a, 31.22, 2.021, buff, 0xdcd5c2);
    if (f.fine) p.box(a, 24.91, 0.189, 6.427, 0.718, 0.501, buff);
  }
  if (f.fine && w > 28) balustrade(f, p, x, 39.513, w - 0.725, limestone);
}

function lamontEntry(f, p, x) {
  steps(p, f, x, 2.011, 38.11, 1.44);
  p.apron([
    [x - 19, 0],
    [x + 19, 0],
    [x + 19, 11.1],
    [x - 19, 10.7],
  ]);
  p.box(x, 1.735, 0.116, 36.83, 19.89, 0.174, shadow);
  for (const [i, a] of centres(8, x, 4.387).entries()) {
    const door = i > 1 && i < 6;
    p.glass(a, 2.287, 0.267, 4.19, 18.15, door ? 3 : 1, 0.318);
    p.box(a, 12.72, 0.29, 4.41, 0.379, 0.297, bronze);
    if (f.fine && door) {
      p.box(a, 2.24, 0.361, 4.41, 0.746, 0.238, bronze);
      p.box(a, 6.291, 0.516, 3.776, 0.193, 0.142, buff);
      p.box(a + 1.917, 5.22, 0.396, 0.126, 1.526, 0.314, buff);
    }
    p.box(a - 2.19, 2.08, 0.29, 0.24, 18.68, 0.234, bronze);
  }
  // Stand the concrete portal clear of the glazed screen.
  for (const k of pair) {
    p.box(x + k * 18.727, -1.417, 2.441, 2.217, 24.23, 5.094, 0xb9b6a9);
    p.column(x + k * 11.194, 1.571, 3.135, 1.391, 19.59, 0xa39f95);
  }
  p.box(x, 20.754, 2.59, 39.71, 2.19, 5.389, 0xbbb7aa);
  p.box(x, 22.9, 2.652, 40.122, 0.327, 5.57, iron);
  if (f.fine) p.sign(x - 19.884, 10.447, 2.413, 4.412, 0.891, "LAMONT", null, bronze, -Math.PI / 2);
}

function lamont(f, p) {
  const { w, h } = f,
    x = w / 2;
  const cement = 0xb9b7ac,
    frame = 0xddd4bf;
  p.box(x, h - 0.563, 0.31, w + 0.413, 0.573, 1.62, 0x393936);
  ledge(p, x, h - 1.22, w, 0.657, cement, 1.341);
  ledge(p, x, 0.075, w, 1.47, cement);
  const count = Math.max(1, Math.round(w / 15.114));
  const pitch = w / count;
  for (const [i, a] of centres(count, x, pitch).entries()) {
    const wide = Math.min(10.602, pitch * 0.681);
    p.box(a, 31.725, 0.097, wide + 0.63, 7.55, 0.131, frame);
    p.glass(a, 32.053, 0.218, wide, 6.891, 1);
    if (f.fine) {
      p.box(a, 31.343, 0.168, wide + 0.869, 0.422, 0.494, cement);
      for (const k of pair) p.box(a + k * wide * 0.308, 32.05, 0.242, 0.165, 6.89, 0.157, frame);
    }
    if (f.front) continue;
    if (w < 30) continue;
    if (i % 2 === 0 || w < 65) {
      p.box(a, 10.518, 0.091, wide * 0.83, 16.988, 0.163, cement);
      p.glass(a, 10.923, 0.194, wide * 0.755, 16.227, 1);
      if (f.fine) {
        p.box(a, 10.9, 0.255, 0.191, 16.28, 0.198, frame);
        for (const y of [16.286, 21.705]) p.box(a, y, 0.244, wide * 0.756, 0.174, 0.171, frame);
      }
    }
    for (const b of centres(3, a, pitch * 0.274)) {
      const width = pitch * 0.239;
      p.glass(b, 3.22, 0.166, width, 4.471, 1);
      if (f.fine) p.box(b, 2.86, 0.164, width + 0.572, 0.388, 0.542, cement);
    }
  }
  if (f.front) {
    lamontEntry(f, p, 21.08);
    for (const a of centres(11, 67.99, 4.479)) {
      p.glass(a, 4.176, 0.225, 4.301, 16.06, 1, 0.242);
      p.box(a - 2.235, 4.28, 0.24, 0.216, 15.95, 0.264, iron);
    }
    for (const y of [3.666, 20.281]) p.box(67.99, y, 0.231, 50.286, 0.455, 0.661, cement);
  }
}

export function drawAcademic(f, p) {
  switch (f.row) {
    case 8071:
      phillips(f, p);
      break;
    case 7490:
      emerson(f, p);
      break;
    case 7748:
      robinson(f, p);
      break;
    case 7351:
      loeb(f, p);
      break;
    case 7230:
      houghton(f, p);
      break;
    case 7034:
      lamont(f, p);
      break;
    default:
      return false;
  }
  return true;
}
