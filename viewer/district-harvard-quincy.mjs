// The five different fronts around Quincy and Broadway. Heights are local
// to each supported plane. The existing City roof and circulation data stay
// intact. See walk/DISTRICT-HARVARD.md for the source views and limitations.
import { arched, archTrim, disk, stroke } from "./district-stonework.mjs";
import {
  centres,
  white,
  limestone,
  granite,
  iron,
  slate,
  shade,
  pair,
  ledge,
  sash,
  archedLight,
  doorway,
  pediment,
  porticoColumn,
  steps,
  medallion,
} from "./district-harvard-stone.mjs";
import { balustrade, dormers } from "./district-harvard-yard.mjs";

const school = (id, name, tone, roof, floors, bearing, frontWidth, options = {}) => ({
  id,
  name,
  tone,
  roof,
  floors,
  bearing,
  frontWidth,
  kind: "brick",
  use: "academic",
  blank: true,
  ...options,
});
export const quincyStudies = {
  7663: school("333-1", "Harvard Art Museums", 0x914c3c, 0x7c8c91, 4, 280.4, 120.3, {
    crown: [60.1, 0x779097, "glass"],
    seams: true,
  }),
  7240: school("333-3", "Harvard Faculty Club", 0x814337, slate, 2, 192, 48.9, { seams: true }),
  3452: school("999-3379", "Carpenter Center approach", 0x978976, 0x998c77, 1, 284.4, 43.68, {
    kind: "concrete",
    type: "OVHD-WALKWAY",
    sourceHeight: 18.3,
    height: 0.13,
    minH: 0.1,
  }),
  7406: school("333-2", "Carpenter Center for the Visual Arts", 0xb6afa1, 0xc7c4b9, 5, 254.5, 33.1, {
    kind: "concrete",
    upper: true,
  }),
  7893: school("323-1", "Arthur M. Sackler Building", 0xad6948, 0x918879, 5, 189.5, 57.1),
  15675: school("299-6", "Gund Hall", 0xc4b7a3, 0x758083, 5, 191.6, 72.3, { kind: "concrete", seams: true }),
};

const pale = 0xe2d9c3,
  buff = 0xcbbea5,
  cement = 0xb9b2a5,
  cream = 0xd9d3c8;
const frame = 0x373e40,
  metal = 0x999992,
  moss = 0x345449,
  night = 0x252e33;
const near = (a, b) => Math.abs(a - b) < 2;

function flemishCornice(f, p) {
  const { w, h } = f,
    x = w / 2;
  ledge(p, x, h - 1.14, w, 1.19, white, 1.38);
  ledge(p, x, h - 2.23, w, 0.615, buff, 0.896);
  if (!f.fine || f.mobile) return;
  const n = Math.max(1, Math.floor(w / 1.85));
  for (const a of centres(n, x, w / n)) p.box(a, h - 1.749, 0.383, 0.699, 0.585, 0.546, pale);
}

function faculty(f, p) {
  const { w, h, bearing } = f,
    x = w / 2;
  const main = f.front;
  const bow = near(bearing, 192) && w > 25 && w < 30 && f.X < -615;
  const count = main ? 5 : Math.max(1, Math.round(w / 10.61));
  ledge(p, x, 0.16, w, 2.68, granite);
  flemishCornice(f, p);
  if (h < 15 || w < 8) return;
  if (bow) {
    // The projecting heads of the courtyard wings carry round windows.
    pediment(p, f, x, h - 0.31, w + 0.47, 10.46, 0.43, white, 0x844236);
    medallion(p, x, h + 3.42, 1.73, white, shade, 7, 0.596);
    p.box(x, 2.55, 0.064, 17.24, 31.03, 0.092, pale);
    for (const y of [3.89, 19.26]) {
      archedLight(p, f, x, y, 8.69, 12.56, white, 1);
      for (const k of pair) sash(p, f, x + k * 6.49, y, 2.466, 8.914, white, 1);
    }
    ledge(p, x, 17.691, 17.44, 0.716, white, 0.981);
    return;
  }
  if (h > 29) ledge(p, x, 17.64, w, 0.588, 0x783625);
  for (const [i, a] of centres(count, x, w / count).entries()) {
    const width = Math.min(4.333, (w / count) * 0.431);
    if (main && i === 2) {
      steps(p, f, a, 2.99, 10.19, 1.32);
      doorway(p, f, a, 2.99, 4.863, 8.473, 0x96542e, white, 2);
      p.glass(a, 11.61, 0.271, 4.806, 1.812, 1);
      arched(p, a, 15.11, 0.292, 4.99, 2.182, 13.52, pale);
      archTrim(p, a, 15.12, 0.519, 4.785, 2.124, 0.542, white);
      for (const k of pair) {
        const u = a + k * 3.484;
        porticoColumn(p, f, u, 2.99, 0.435, 1.156, 10.71, white);
        p.box(a + 5.72 * k, 10.41, 0.471, 0.923, 1.539, 1.047, 0xefd6ac);
        p.box(a + 5.72 * k, 11.86, 0.477, 1.088, 0.357, 1.198, iron);
      }
      p.box(a, 13.63, 0.361, 10.58, 1.301, 1.536, white);
      if (f.fine) for (const u of centres(3, a, 1.214)) p.box(u, 11.591, 0.338, 0.143, 1.911, 0.146, white);
    } else sash(p, f, a, 5.672, width, 8.496, white, 1);
    if (h > 29) sash(p, f, a, 21.04, width, 8.802, white, 1);
  }
  if (main) dormers(f, p);
}

// Fogg, west entrance. The Ionic scrolls and crest are small abstractions.
// A recessed central wall sits between two taller-looking square pavilions.
function museumDoor(f, p) {
  const x = f.w / 2;
  steps(p, f, x, 6.31, 17.77, 1.42);
  p.apron([
    [x - 8.922, 7.1],
    [x + 8.922, 7.1],
    [x + 8.922, 28],
    [x - 8.922, 28],
  ]);
  for (const k of pair) {
    const u = x + k * 8.255;
    p.box(u, 1.327, 8.101, 0.738, 4.834, 16.182, granite);
    p.box(u, 6.109, 8.074, 0.888, 0.644, 16.24, limestone);
    for (const a of [0, 5.12, 10.17, 15.029]) {
      const top = 9.45 - a * 0.405;
      p.box(x + k * 6.275, top - 3.829, a, 0.137, 3.894, 0.137, iron);
    }
    p.box(x + k * 6.275, 6.209, 7.617, 16.58, 0.187, 0.194, iron, 0.384, Math.PI / 2);
  }
  doorway(p, f, x, 6.34, 7.962, 11.12, white, buff, 2);
  p.box(x, 17.55, 0.211, 8.08, 3.316, 0.296, shade);
  for (const a of centres(4, x, 1.62)) p.box(a, 17.61, 0.43, 0.181, 3.161, 0.141, white);
  for (const k of pair) {
    porticoColumn(p, f, x + k * 5.93, 6.327, 1.126, 1.67, 17.226, buff);
    for (const y of [6.341, 7.63, 22.82]) p.box(x + k * 5.93, y, 1.137, 2.686, 1.186, 2.814, pale);
    p.box(x + k * 4.614, 6.31, 0.336, 0.633, 15.609, 0.828, limestone);
    if (f.fine) {
      p.box(x + k * 9.491, 13.36, 0.463, 1.957, 3.925, 0.798, iron);
      for (const t of [14.39, 15.255, 16.121]) p.box(x + k * 9.491, t, 0.878, 1.565, 0.201, 0.106, buff);
    }
  }
  p.box(x, 23.41, 0.674, 16.647, 1.938, 2.841, pale);
  p.box(x, 25.261, 0.833, 17.269, 0.812, 3.106, buff);
  for (const k of pair) {
    const start = x + k * 1.874;
    archTrim(p, start, 26.377, 0.77, 4.651, 4.402, 0.883, pale);
    disk(p, start + k * 0.111, 29.611, 0.84, 1.513, limestone);
    disk(p, start + k * 0.061, 29.618, 0.874, 1.071, buff);
    if (f.fine) disk(p, start, 29.614, 0.91, 0.673, granite);
  }
  p.form(
    [
      [x - 2.52, 31.521],
      [x + 2.52, 31.521],
      [x + 1.956, 28.325],
      [x, 26.924],
      [x - 1.956, 28.325],
    ],
    1.062,
    buff,
  );
  p.box(x, 35.736, 0.243, 18.968, 2.486, 0.478, pale);
  if (f.dist < 287) p.sign(x, 36.167, 0.501, 16.432, 1.271, "HARVARD ART MUSEUMS", null, 0x725e4d);
}

function museumModern(f, p) {
  const { w, h, bearing } = f,
    x = w / 2;
  const broad = near(bearing, 100) && w > 138;
  f.kind = "metal";
  f.tone = 0xb1b0aa;
  if (w < 10) return;
  const strip = 13.96;
  p.box(x, 0.116, 0.053, w, strip, 0.099, night);
  const count = Math.max(1, Math.round(w / 6.168));
  for (const [i, a] of centres(count, x, w / count).entries()) {
    p.glass(a, 1.96, 0.142, w / count - 0.357, 11.731, broad && Math.abs(i - count / 2) < 2 ? 3 : 1, 0.241);
    if (f.fine) p.box(a, 10.527, 0.177, w / count, 0.223, 0.238, metal);
  }
  p.box(x, strip, 0.803, w + 0.11, 1.534, 2.117, 0xc6ad8c);
  p.box(x, strip + 1.186, 1.718, w, 0.514, 0.477, 0x8c8880);
  p.box(x, 0.097, 0.212, w, 1.747, 0.503, granite);
  if (!broad) return;
  // Perforated metal veil. Alternating slender ribs and panel joints read
  // against the much deeper overhang of the shopfront level below.
  if (f.dist < 288) {
    const n = Math.round(w / 8.112);
    for (const a of centres(n, x, w / n)) p.box(a, 15.96, 0.116, 0.116, h - 15.96, 0.207, 0x827f78);
    if (f.fine && !f.mobile) {
      const rows = Math.floor((h - 16.254) / 0.633);
      for (const y of centres(rows, (h + 15.99) / 2, 0.633))
        stroke(p, 0.16, y, w - 0.16, y, 0.182, 0.109, 0x99948b);
    }
  }
  for (const k of pair) p.box(x + k * 18.22, 1.48, 1.048, 0.436, 12.97, 0.434, metal);
  steps(p, f, x, 1.86, 32.366, 1.6);
}

function museum(f, p) {
  const { w, h } = f,
    x = w / 2;
  if (h > 56 || h < 47) return museumModern(f, p);
  if (w < 8) return;
  flemishCornice(f, p);
  ledge(p, x, 0.155, w, 5.626, 0x947460);
  if (f.front) {
    museumDoor(f, p);
    for (const k of pair)
      for (const v of [18.421, 30.132, 41.843, 53.554]) {
        const a = x + k * v;
        sash(p, f, a, 8.534, 6.374, 13.974, pale, 1);
        for (const q of pair) p.box(a + q * 3.474, 8.416, 0.185, 0.517, 14.301, 0.437, pale);
        pediment(p, f, a, 22.888, 8.991, 2.327, 0.476, pale, buff);
        p.box(a, 35.279, 0.122, 7.642, 4.714, 0.213, 0x7e3f33);
        p.box(a, 35.541, 0.197, 7.154, 4.246, 0.114, 0x934f3f);
      }
  } else {
    const n = Math.max(1, Math.round(w / 11.9));
    for (const a of centres(n, x, w / n)) {
      const width = Math.min(5.23, (w / n) * 0.581);
      for (const [y, height] of [
        [7.64, 12.16],
        [23.156, 10.519],
        [36.51, 5.144],
      ]) {
        sash(p, f, a, y, width, height, pale, 1);
        if (f.fine) ledge(p, a, y + height + 0.357, width + 0.933, 0.55, buff);
      }
    }
    ledge(p, x, 21.34, w, 0.721, buff);
  }
  ledge(p, x, 34.76, w, 0.632, buff);
  if (w > 24) balustrade(f, p, x, h - 0.091, w - 0.8, pale);
  if (f.front && f.dist < 375) skylight(f, p);
}

// Apply thin ribs directly to the measured sloping panels above the court.
// Clip each upright to the actual triangle. Only mark the west-facing glass.
function skylight(f, p) {
  if (!f.roof) return;
  const project = ([a, b, y]) => [(a - f.X) * f.u + (b - f.Y) * f.v, y, (a - f.X) * f.v - (b - f.Y) * f.u];
  const pitch = f.mobile ? 11.438 : 5.719;
  for (const tri of f.roof) {
    const pts = tri.map(project);
    const [a, b, c] = pts;
    const area = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
    if (
      Math.abs(area) < 12 ||
      Math.max(...pts.map((v) => v[2])) < -96 ||
      Math.min(...pts.map((v) => v[1])) < 54
    )
      continue;
    const slope = ((b[0] - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (b[2] - a[2])) / area;
    if (slope > -0.238 || slope < -3.5) continue;
    const left = Math.min(...pts.map((q) => q[0])),
      right = Math.max(...pts.map((q) => q[0]));
    for (let x = Math.ceil(left / pitch) * pitch; x < right; x += pitch) {
      const hits = [];
      for (let i = 0; i < 3; i++) {
        const [a, y, z] = pts[i],
          [b, Y, Z] = pts[(i + 1) % 3];
        if (a <= x === b <= x) continue;
        const t = (x - a) / (b - a);
        hits.push([y + (Y - y) * t, z + (Z - z) * t]);
      }
      if (hits.length !== 2 || Math.abs(hits[0][0] - hits[1][0]) < 0.2) continue;
      const [[y, z], [Y, Z]] = hits;
      p.form(
        [
          [x - 0.14, y, z],
          [x + 0.14, y, z],
          [x + 0.14, Y, Z],
          [x - 0.14, Y, Z],
        ],
        0.476,
        cream,
      );
    }
  }
}

// Sackler Building, Broadway. The stone facing changes width with each
// lift. A pair of louvered cylindrical piers flanks the glazed canopy.
function sackler(f, p) {
  const { h, w } = f,
    x = w / 2;
  if (w < 10) return;
  ledge(p, x, 0.135, w, 1.19, granite);
  if (!f.front) {
    if (w < 32) return;
    const levels = 5,
      pitch = (h - 3.4) / levels,
      count = Math.round(w / 6.71);
    for (let j = 0; j < levels; j++) {
      const y = 3.59 + pitch * j;
      p.box(x, y - 0.21, 0.064, w - 1.62, 6.472, 0.109, night);
      for (const a of centres(count, x, (w - 2.41) / count))
        p.glass(a, y, 0.177, (w - 2.41) / count - 0.258, 6.063, 4);
      if (f.fine) p.box(x, y - 0.19, 0.144, w - 2.28, 0.242, 0.49, metal);
    }
    return;
  }
  const blocks = 10;
  for (let i = 0; i < blocks; i++) {
    const span = i % 2 === 0 ? 25.94 : 32.757;
    const y = 0.359 + i * 5.337;
    p.box(x, y, 0.157, span, 5.232, 0.304, i % 2 ? pale : cream);
    if (f.fine)
      for (const k of pair) stroke(p, x + k * 9.26, y, x + k * 9.26, y + 5.222, 0.341, 0.093, granite);
  }
  const face = 0x343d42;
  p.glass(x, 35.27, 0.401, 18.22, 15.74, 4, 0.682);
  p.glass(x, 15.63, 0.41, 3.33, 19.76, 4, 0.682);
  for (const a of centres(3, x, 8.986)) p.box(a, 35.33, 0.546, 0.355, 15.62, 0.388, face);
  for (const y of [35.1, 43.68, 50.84]) p.box(x, y, 0.578, 18.67, 0.371, 0.496, face);
  p.box(x, 51.26, 0.849, 19.011, 0.459, 1.678, iron);
  for (const k of pair) {
    const u = x + k * 12.989;
    const stone = 0xd5d1c5;
    p.column(u, 0.674, 0.474, 6.618, 31.675, stone);
    p.column(u, 24.839, 0.496, 6.699, 7.812, 0x51654a);
    for (let i = 0; i < 4; i++) p.column(u, 25.91 + i * 1.729, 0.5, 6.721, 0.512, 0x7cb14c);
    for (const j of [-1, 0, 1]) {
      const a = j * 0.912;
      p.box(u + 3.194 * Math.sin(a), 24.812, 0.49 + 3.194 * Math.cos(a), 1.046, 7.93, 0.613, stone, 0, a);
    }
    p.column(u, 32.672, 0.474, 6.641, 1.742, buff);
    if (f.fine) for (let i = 1; i <= 4; i++) p.column(u, 0.829 + i * 5.335, 0.477, 6.651, 0.093, granite);
    p.glass(x + k * 22.01, 5.68, 0.159, 3.739, 5.141, 4);
  }
  steps(p, f, x, 1.09, 18.63, 1.39);
  // Polygonal greenhouse vestibule with successive frames along its depth.
  const r = 7.84;
  p.box(x, 1.08, 0.514, 2 * r, 11.64, 0.547, night);
  p.glass(x, 1.33, 0.858, 14.986, 10.66, 3);
  p.form(
    [
      [x - r, 12.37],
      [x + r, 12.37],
      [x + 1.88, 25.76],
      [x - 1.88, 25.76],
    ],
    1.13,
    night,
  );
  for (let i = 0; i < 3; i++) {
    const z = 0.972 + i * 2.545;
    p.box(x, 12.04, z, 16.08, 0.538, 0.621, frame);
    p.box(x, 25.41, z, 4.213, 0.39, 0.614, frame);
    for (const k of pair) {
      p.box(x + k * r, 1.126, z, 0.516, 11.547, 0.552, iron);
      const a = x + k * r,
        b = x + k * 1.83;
      p.box((a + b) / 2, 18.59, z, Math.hypot(a - b, 13.42), 0.459, 0.57, frame, Math.atan2(13.42, b - a));
      if (i === 1) {
        p.box(
          (a + b) / 2,
          18.55,
          z,
          Math.hypot(a - b, 13.42),
          0.169,
          5.021,
          0x54656a,
          Math.atan2(13.42, b - a),
        );
        p.box(a, 1.172, z, 0.203, 10.827, 4.766, 0x4b5f62);
      }
    }
  }
  p.box(x, 25.386, 3.519, 3.786, 0.166, 5.028, 0x556468);
  p.box(x, 10.328, 6.13, 15.376, 1.939, 0.288, frame);
  p.sign(x, 10.666, 6.302, 4.292, 1.29, "485", null, white);
  for (const a of centres(4, x, 3.936)) p.box(a, 1.132, 6.13, 0.114, 9.241, 0.161, iron);
}

// Concrete sun breakers. The bars project clear of the glass at their
// lower edge and cast modeled shadows over individual studio lights.
function baffles(f, p, x, width, y, h, n) {
  const pitch = width / n,
    dist = 1.438;
  p.box(x, y, 0.05, width, h, 0.092, night);
  for (const a of centres(n, x, pitch)) {
    p.glass(a, y + 0.28, 0.147, pitch - 0.349, h - 0.759, 1);
    p.box(a - pitch / 2, y, dist, 0.498, h, 2.976, cement);
    if (f.fine) {
      p.box(a, y + 0.177, 0.227, 0.197, h - 0.446, 0.313, iron);
      p.box(a, y + h * 0.41, 0.218, pitch, 0.18, 0.26, iron);
    }
  }
  p.box(x + width / 2, y, dist, 0.498, h, 2.976, cement);
  p.box(x, y + h - 0.633, 1.536, width + 0.48, 0.676, 3.271, 0xc6bfb0);
  p.box(x, y, 1.422, width + 0.41, 0.346, 2.916, 0xa39e91);
}

// The City represents the curved approach as a separate footprint. Trace
// the surveyed 69 ft run, 60 degree bend and final 42 ft to the studio door.
// The thin underlying plinth stays in the City outline, with a sloping deck
// and bronze handrails rather than a full-height extrusion in this view.
function ramp(f, p) {
  if (!f.front) return;
  const n = f.mobile ? 5 : 9;
  const radius = 19.91;
  const bend = Math.PI / 3;
  const length = 69 + radius * bend + 42.34;
  const path = [0, 17.25, 34.5, 51.75, 69];
  for (let j = 1; j <= n; j++) path.push(69 + (radius * bend * j) / n);
  for (const remaining of [31.755, 21.17, 10.585, 0]) path.push(length - remaining);
  function point(t, edge = 0, dy = 0) {
    const a = Math.max(0, Math.min(bend, (t - 69) / radius));
    const d = t < 69 ? t - 69 : Math.max(0, t - 69 - radius * bend);
    const x = -(radius + edge) * Math.sin(a) - d * Math.cos(a);
    const z = -5.066 - radius + (radius + edge) * Math.cos(a) - d * Math.sin(a);
    return [x, 0.265 + (14.792 * t) / length + dy, z];
  }
  for (const [i, t] of path.entries()) {
    const [x, y, z] = point(t);
    if (i === 2 || i === 4 || i === n + 4 || i === n + 6) p.column(x, -3.462, z, 1.551, y + 2.537, cement);
    if (!i) continue;
    const span = (edge, dy, h, w, c) => {
      const [l, b, a] = point(path[i - 1], edge, dy),
        [r, u, d] = point(t, edge, dy);
      const run = Math.hypot(r - l, d - a);
      const length = Math.hypot(r - l, d - a, u - b);
      p.box(
        (l + r) / 2,
        (b + u - h) / 2,
        (a + d) / 2,
        length + 0.077,
        h,
        w,
        c,
        Math.atan2(u - b, run),
        Math.atan2(a - d, r - l),
      );
    };
    span(0, -0.531, 1.014, 10.223, 0x9e9788);
    // Fill the mitres on the outer edge.
    span(3.88, -0.47, 0.93, 2.567, 0xa29b8f);
    span(4.692, 1.209, 2.743, 0.729, 0xc2b598);
    span(4.692, 2.579, 0.217, 0.88, cream);
    span(-4.821, 0.019, 0.678, 0.654, cement);
    span(-4.817, 2.894, 0.143, 0.149, metal);
    if (f.fine) for (const dy of [0.879, 1.411, 1.948, 2.441]) span(-4.817, dy, 0.059, 0.064, metal);
    const count = Math.max(1, Math.round((t - path[i - 1]) / 6.991));
    for (let j = 0; j < count; j++) {
      const [a, b, c] = point(path[i - 1] + ((t - path[i - 1]) * j) / count, -4.817);
      p.box(a, b + 0.29, c, 0.153, 2.633, 0.151, iron);
    }
  }
}

function carpenter(f, p) {
  const { h, w, bearing } = f,
    x = w / 2;
  if (f.front) {
    // West face of the lift tower. Dark vertical glazing to one side
    // rather than a regularly fenestrated academic block.
    const a = 7.11;
    for (let j = 0; j < 5; j++) {
      const y = 0.72 + j * 12.734;
      p.glass(a, y, 0.173, 12.494, 11.574, 4);
      p.box(x, y - 0.455, 0.12, w, 0.238, 0.368, 0x988f80);
      if (f.fine) for (const b of centres(3, a, 3.114)) p.box(b, y, 0.207, 0.171, 11.616, 0.136, metal);
    }
  } else if (w < 11 && h < 42) {
    // The two rounded ends have different heights. A dark recess behind
    // the pilotis reads under the overhanging concrete drum.
    p.box(x, -0.85, 0.038, w, 13.53, 0.075, night);
    if (w > 4.81) p.glass(x, 1.318, 0.128, w - 0.64, 10.344, 4);
    p.box(x, 12.631, 0.126, w + 0.065, 0.398, 0.456, 0x928c7e);
    p.box(x, h - 0.485, 0.116, w + 0.046, 0.484, 0.426, cream);
    if (near(h, 39.1)) {
      for (const y of [16.38, 28.51]) p.glass(x, y, 0.143, w - 0.789, 8.69, 1);
      p.box(x, 25.89, 0.074, w + 0.08, 0.573, 0.332, buff);
    }
    if (w > 6.7) p.column(x, -1.1, 0.851, 1.007, 13.941, cement);
    if (f.fine) for (const a of centres(2, x, w * 0.5)) stroke(p, a, 13, a, h - 0.48, 0.078, 0.066, 0x948e85);
  } else if (f.base > 20) {
    baffles(f, p, x, w - 0.639, 0.121, 11.89, 8);
    baffles(f, p, x, w - 0.639, 12.339, 11.955, 8);
  } else if (w > 36) {
    const n = Math.max(1, Math.round(w / 10.601));
    const levels = Math.floor(h / 12.42);
    const show = bearing < 120 || bearing > 260;
    for (let j = 0; j < levels; j++) {
      if (show && j > 0) baffles(f, p, x, w - 0.69, j * 12.551, 12.369, n);
      else {
        for (const a of centres(n, x, w / n)) p.glass(a, 1.28 + j * 12.571, 0.147, w / n - 0.546, 10.169, 1);
        p.box(x, j * 12.571 + 0.163, 0.124, w, 0.613, 0.346, cement);
      }
    }
    if (show) for (const a of centres(n, x, w / n)) p.column(a, -1.153, 0.921, 1.019, 13.67, cement);
  } else if (near(bearing, 254.5) && h > 44 && w > 14) {
    p.glass(x, 15.1, 0.156, w - 0.66, 9.012, 3);
    p.box(x, 14.924, 0.367, w - 0.39, 0.434, 1.044, metal);
    baffles(f, p, x, w - 0.47, 24.904, 12.19, 2);
    p.glass(x, 1.389, 0.293, w - 0.89, 10.678, 3);
  } else for (let j = 1; j * 12.598 < h; j++) p.box(x, j * 12.598, 0.106, w, 0.213, 0.251, 0x928f86);
}

// Section through Gund's glazed studio roof seen from Cambridge Street.
// Match the slanted roof edge and the four measured terrace steps. The
// underlying south curtain wall is rotated 3 degrees from the low plinth.
function gundSouth(f, p) {
  const x = f.w / 2;
  const panel = (l, r, b, h, H, c, d = 0) => {
    const pt = (u, y) => [x + u, y, -0.052 * u + d];
    p.form([pt(l, b), pt(r, b), pt(r, H), pt(l, h)], -15.142, c);
  };
  const roof = (u) => Math.min(75.228, 75.24 - 0.4376 * (u + 38.3));
  for (const [start, end, sill] of [
    [-46.81, -19.31, 46.69],
    [-19.27, 5.67, 35.72],
    [5.72, 30.18, 25.01],
    [30.24, 56.13, 14.91],
    [56.23, 79.61, 1.01],
  ]) {
    const n = f.fine ? 4 : 2;
    const pitch = (end - start) / n;
    for (let i = 0; i < n; i++) {
      const l = start + i * pitch,
        r = l + pitch;
      const y = Math.min(roof(l), roof(r));
      const top = Math.max(sill + 0.87, Math.floor((y - sill) / 5.391) * 5.391 + sill);
      panel(l, r, sill, roof(l), roof(r), pale);
      panel(l + 0.147, r - 0.149, sill, top, top, i % 2 ? 0x63848e : 0x769199, 0.062);
      panel(l, r, sill, sill + 0.383, sill + 0.383, iron, 0.111);
      panel(l, r, top - 0.38, top, top, iron, 0.121);
      panel(l, r, top - 0.103, top + 0.121, top + 0.121, 0xabbcbb, 0.125);
      if (f.fine)
        for (let t = sill + 5.39; t < top - 0.711; t += 5.39)
          panel(l, r, t, t + 0.245, t + 0.245, frame, 0.121);
      panel(l, l + 0.201, sill, top, top, frame, 0.122);
    }
  }
  p.box(x - 39.16, 12.691, 0.186, 25.686, 0.567, 0.521, 0xa29b89);
  p.box(x + 2.211, 0.252, 0.045, 39.056, 11.553, 0.082, night);
  for (const a of centres(6, x + 2.251, 6.238)) p.glass(a, 1.541, 0.174, 5.841, 9.629, 1, 0.426);
  p.box(x + 2.211, 11.427, 0.138, 39.44, 1.819, 0.716, buff);
}

function gund(f, p) {
  const { w, h, bearing } = f,
    x = w / 2;
  if (f.front) {
    gundSouth(f, p);
    return;
  }
  if (w < 18) return;
  if (near(bearing, 278.7) && w > 210) {
    const span = 222.173;
    const n = 10,
      pitch = span / n;
    p.box(x, -0.33, 0.054, span + 0.642, 30.86, 0.094, 0x665f58);
    for (const [i, a] of centres(n, x, pitch).entries()) {
      const entry = i === 7 || i === 8;
      for (const u of centres(4, a, pitch / 4)) {
        for (const y of [1.133, 15.539])
          p.glass(u, y, 0.166, pitch / 4 - 0.442, 13.156, entry && y < 2 ? 3 : 1, 0.67);
        if (f.fine) p.box(u - pitch / 8, 0.114, 0.277, 0.23, 28.931, 0.386, frame);
      }
    }
    for (const a of centres(n + 1, x, pitch)) {
      p.column(a, -0.851, 4.11, 1.781, 31.662, cream);
      p.column(a, 29.991, 4.11, 2.006, 1.57, granite);
      p.box(a, 30.196, 3.041, 1.783, 1.742, 7.17, cement);
    }
    p.box(x, 30.621, 2.687, w + 0.19, 2.381, 6.371, buff);
    p.box(x, 30.416, 5.705, w, 0.128, 0.791, 0x938c7e);
    for (const y of [33.224, 48.544]) {
      const count = 32;
      for (const u of centres(count, x, (w - 6.21) / count))
        p.glass(u, y, 0.163, (w - 6.21) / count - 0.253, 6.071, 4, 0.633);
      ledge(p, x, y - 0.631, w - 6.04, 0.66, 0x8a887f);
      ledge(p, x, y + 6.221, w - 6.07, 0.512, buff);
    }
    p.box(x, 61.86, 0.263, w, 0.359, 0.777, cement);
    if (f.fine) {
      for (const a of centres(16, x, w / 16)) stroke(p, a, 39.921, a, 48.341, 0.087, 0.13, 0xa99f8d);
      p.sign(x + 66.421, 30.961, 5.898, 16.19, 1.281, "GUND HALL", null, 0x544d48);
    }
    p.apron(
      [
        [8, 0],
        [w - 8, 0],
        [w - 8, 5],
        [8, 5],
      ],
      0xc0927c,
    );
  } else if (w > 120) {
    const n = Math.max(1, Math.round(w / 11));
    const high = h > 40;
    for (const a of centres(n, x, w / n)) {
      for (const y of high ? [2.664, 17.5, 32.43, 47.38] : [2.619])
        p.glass(a, y, 0.157, w / n - 0.468, high ? 10.391 : 16.731, 1);
      if (!high) p.column(a - (w / n) * 0.5, -0.511, 1.151, 1.143, 21.13, cream);
    }
  }
}
export function drawQuincy(f, p) {
  switch (f.row) {
    case 3452:
      ramp(f, p);
      break;
    case 7663:
      museum(f, p);
      break;
    case 7406:
      carpenter(f, p);
      break;
    case 7240:
      faculty(f, p);
      break;
    case 7893:
      sackler(f, p);
      break;
    case 15675:
      gund(f, p);
      break;
    default:
      return false;
  }
  return true;
}
