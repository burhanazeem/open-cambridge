// Engine 7 at 350 Main. The firehouse, dormer, hose tower and rear hotel
// read separately on the same City model. Keep the first story unobstructed.
const limestone = 0xe6cfaa,
  sandstone = 0xbda27c,
  iron = 0x292f32;
const burgundy = 0x68282a,
  cedar = 0x743a29,
  cream = 0xffebba;

// A narrow straight bar along a line in the wall plane.
function bar({ box }, x, y, a, b, z, h, depth, color) {
  box((x + a) / 2, (y + b - h) / 2, z, Math.hypot(a - x, b - y), h, depth, color, Math.atan2(b - y, a - x));
}

// Sash under a round brick arch. Dark infill between spokes joins the
// rectangular glazing to the curved fanlight. Wedge joints follow the radius.
function arch({ box, glass, form }, x, fine) {
  const bottom = 17.2,
    spring = 23.7,
    r = 3.17;
  const hi = spring - bottom;
  box(x, bottom - 0.15, 0.043, 2 * r + 0.4, hi + 0.23, 0.078, iron);
  glass(x, bottom, 0.104, r * 2, hi, 0);
  const n = fine ? 13 : 7,
    arc = Math.PI / n;
  for (let i = 0; i < n; i++) {
    const mid = i === (n - 1) / 2;
    const at = (j, rad) => [x - Math.cos(arc * j) * rad, spring + Math.sin(arc * j) * rad];
    const arcStone = (inner, outer, gap) => [
      at(i + gap, inner),
      at(i + 1 - gap, inner),
      at(i + 1 - gap, outer),
      at(i + gap, outer),
    ];
    form([[x, spring], at(i, r), at(i + 1, r)], 0.115, i % 2 === 0 ? 0x485864 : 0x44535d);
    form(
      arcStone(r - 0.01, r + (mid ? 1.079 : 0.81), 0.017),
      0.247,
      mid ? limestone : i % 2 ? 0x783726 : 0x893e2c,
    );
    if (fine) form(arcStone(r - 0.055, r + 0.121, 0), 0.273, limestone);
  }
  if (fine) {
    for (let a = 1; a < 6; a++) {
      const t = (Math.PI * a) / 6;
      bar({ box }, x, spring, x + Math.cos(t) * r, spring + Math.sin(t) * r, 0.186, 0.079, 0.105, limestone);
    }
    for (const dx of [-1.06, 1.06]) {
      box(x + dx, bottom, 0.164, 0.128, hi, 0.11, iron);
      box(x + dx, bottom, 0.217, 0.061, hi, 0.049, limestone);
    }
    box(x, bottom + hi * 0.49, 0.184, 2 * r, 0.107, 0.11, limestone);
  }
  for (const sign of [-1, 1]) {
    box(x + sign * (r + 0.055), bottom - 0.05, 0.155, 0.2, hi + 0.05, 0.21, limestone);
    box(x + sign * (r + 0.55), spring - 0.25, 0.228, 1.05, 0.39, 0.29, limestone);
  }
  box(x, spring - 0.18, 0.199, r * 2 + 0.27, 0.237, 0.185, limestone);
  box(x, bottom - 0.88, 0.102, 2 * r + 0.8, 0.55, 0.21, cedar);
  box(x, bottom - 0.42, 0.224, 2 * r + 1.34, 0.425, 0.37, limestone);
}

function canopy({ box, glass, sign }, c, fine) {
  // Warm metal grilles over three openings, with separate transoms.
  for (const s of [-1, 0, 1]) {
    const x = c + s * 11.08,
      w = s ? 8.46 : 9.28;
    box(x, 0.42, 0.049, w + 0.61, 11.23, 0.093, cedar);
    glass(x, 0.63, 0.108, w, 9.96, s === 0 ? 3 : 2, 0.875);
    box(x, 0.49, 0.183, w, 0.25, 0.133, iron);
    for (let j = -2; j <= 2; j++) {
      const px = x + w * j * 0.25;
      box(px, 0.7, 0.174, 0.174, 10.3, 0.128, burgundy);
      if (fine) box(px + 0.017, 0.78, 0.238, 0.055, 9.5, 0.036, sandstone);
    }
    box(x, 8, 0.21, w + 0.26, 0.35, 0.15, burgundy);
    if (fine) {
      box(x, 1.08, 0.202, w + 0.19, 0.23, 0.116, cedar);
      for (const d of [-0.273, 0.273]) {
        box(x + d, 3.39, 0.279, 0.11, 1.66, 0.1, 0xd7ad6b);
      }
    }
    if (s) sign(x, 8.66, 0.276, w - 0.25, 1.22, s < 0 ? "RESTAURANT" : "HOTEL", 0x302928, 0xffb27a);
    else sign(x, 8.48, 0.282, 3.2, 1.3, "350", 0x323030, cream);
  }
  for (const dx of [-16.31, -5.48, 5.48, 16.31]) {
    box(c + dx, 0.52, 0.079, 0.95, 10.48, 0.135, 0x8b4331);
    box(c + dx, 0.4, 0.184, 1.07, 1.78, 0.237, sandstone);
    box(c + dx, 9.77, 0.232, 1.37, 0.41, 0.286, limestone);
    if (fine) {
      box(c + dx, 6.65, 0.257, 0.57, 1.47, 0.25, iron);
      box(c + dx, 6.93, 0.343, 0.37, 0.99, 0.144, cream);
      box(c + dx, 8.11, 0.285, 0.81, 0.2, 0.26, iron);
    }
  }
  box(c, 10.42, 0.783, 34, 0.62, 1.49, iron);
  box(c, 10.87, 0.83, 34.44, 0.22, 1.55, 0x827d68);
  box(c, 10.405, 1.543, 33.97, 0.119, 0.079, 0xbc904b);
  box(c, 10.66, 1.288, 14.75, 2.19, 0.663, iron);
  sign(c, 10.77, 1.645, 14.48, 1.94, "The KENDALL", null, cream);
  if (fine) {
    for (let i = -10; i <= 10; i++) box(c + 1.56 * i, 10.301, 0.91, 0.093, 0.097, 1.21, 0xe8c692);
    for (const y of [10.702, 12.76]) box(c, y, 1.625, 14.75, 0.079, 0.075, 0xb19459);
  }
}

// An inset wall behind the main eaves on City model CAM_FX8O0-TWXU4-DY5U5.
// Its measured outline in this frame is (13.64–24.15, 31.10–36.93),
// peak (18.65, 42.72). The dormer itself sits 0.59 ft back from the front.
function dormer(p) {
  const c = 18.89;
  p.box(c, 31.33, -0.537, 8.64, 5.51, 0.12, cedar);
  for (const dx of [-1.954, 1.954]) {
    p.glass(c + dx, 31.65, -0.443, 3.56, 4.65, 0);
    p.box(c + dx, 33.8, -0.345, 3.66, 0.148, 0.114, limestone);
    p.box(c + dx, 34, -0.342, 0.111, 2.39, 0.125, limestone);
  }
  for (const dx of [-3.89, 0, 3.89]) p.box(c + dx, 31.56, -0.38, 0.216, 4.99, 0.224, limestone);
  p.box(c, 31.13, -0.352, 9.19, 0.39, 0.393, sandstone);
  p.box(c, 36.51, -0.382, 9.88, 0.32, 0.298, limestone);
  for (let i = 0; i < 5; i++)
    p.box(c - 0.153, 37.46 + i * 0.39, -0.446, 4.74 - i * 0.67, 0.206, 0.162, cedar);
  for (const dx of [-4.92, 4.92]) bar(p, c + dx, 36.75, 18.69, 42.21, -0.388, 0.319, 0.282, limestone);
}

// Three inset gables on the seven-storey wing share the street wall's
// bearing. Measured from that wall their bases are at y=68.92 and z=-58.89.
// Each rectangular base is 10.70 by 5.41. The ridges reach 79.76 feet.
function rearGables(p) {
  for (const [left, ridge] of [
    [0.48, 5.41],
    [13.72, 18.65],
    [27.07, 31.79],
  ]) {
    const x = left + 5.35;
    p.box(x, 69.12, -58.83, 7.267, 4.997, 0.114, iron);
    for (const dx of [-1.63, 1.63]) {
      p.glass(x + dx, 69.33, -58.741, 3.114, 4.513, 0);
      p.box(x + dx, 71.61, -58.663, 3.11, 0.14, 0.099, sandstone);
    }
    p.box(x, 69.276, -58.672, 0.157, 4.583, 0.138, limestone);
    p.box(x, 69.022, -58.642, 7.748, 0.313, 0.331, limestone);
    p.box(x, 73.919, -58.704, 7.691, 0.292, 0.283, sandstone);
    for (const dx of [-4.806, 4.806]) bar(p, x + dx, 74.087, ridge, 79.211, -58.692, 0.283, 0.313, sandstone);
  }
}

function oldHall(f, p) {
  const { w, fine } = f,
    c = w / 2;
  p.box(c, 0.27, 0.19, w - 0.095, 0.255, 0.345, sandstone);
  for (const x of [c - 11.03, c, c + 11.03]) arch(p, x, fine);
  for (const x of [1.02, w - 1.02]) {
    p.box(x, 0.35, 0.14, 1.86, 1.77, 0.264, sandstone);
    p.box(x, 2.06, 0.098, 1.49, 26.85, 0.182, 0x94442d);
    if (fine) for (let i = 0; i < 8; i++) p.box(x, 2.1 + 1.01 * i, 0.179, 1.82, 0.46, 0.187, 0x9d4933);
  }
  p.box(c, 13.73, 0.141, w - 0.17, 0.87, 0.23, cedar);
  p.box(c, 14.44, 0.235, w - 0.141, 0.423, 0.402, limestone);
  p.box(c, 28.42, 0.162, w - 0.25, 0.328, 0.285, sandstone);
  p.box(c, 29.55, 0.228, w - 0.207, 0.384, 0.383, cedar);
  p.box(c, 29.91, 0.337, w - 0.185, 0.512, 0.582, limestone);
  if (fine) for (let i = -14; i <= 14; i++) p.box(c + 1.261 * i, 28.751, 0.204, 0.37, 0.738, 0.337, 0xbc7552);
  canopy(p, c, fine);
  dormer(p);
  rearGables(p);
}

function tower(f, p) {
  const { w, h, base } = f,
    c = w / 2;
  const crown = base > 62;
  if (crown) {
    p.box(c, 0.99, 0.071, w * 0.66, 5.41, 0.12, iron);
    for (let i = 0; i < 7; i++) p.box(c, 1.33 + i * 0.716, 0.152, w * 0.65, 0.27, 0.18, 0x66736a);
    for (const y of [0.312, h - 0.673]) p.box(c, y, 0.149, w - 0.113, 0.527, 0.265, sandstone);
    return;
  }
  if (w < 7) return;
  for (const y of [30.09, 46.37, 61.64]) {
    p.box(c, y, 0.125, w - 0.346, 0.71, 0.222, sandstone);
  }
  for (const y of [35.41, 51.21]) {
    p.glass(c, y, 0.123, 2.682, 6.431, 0);
    p.box(c, y - 0.42, 0.182, 3.39, 0.42, 0.322, limestone);
    p.box(c, y + 6.43, 0.17, 3.13, 0.38, 0.295, sandstone);
    p.box(c, y + 3.2, 0.17, 2.682, 0.114, 0.132, limestone);
  }
}

function hotelRooms(f, p) {
  const { w, h, fine } = f;
  if (w < 9 || f.base) return;
  const levels = h > 60 ? 7 : h > 28 ? 2 : 1,
    count = Math.max(1, Math.round(w / 12.21));
  const bay = w / count,
    pitch = (h - 2.14) / levels;
  for (let k = 0; k < levels; k++) {
    const y = 2.1 + pitch * k,
      high = Math.min(pitch * 0.71, 6.46);
    for (let i = 0; i < count; i++) {
      const x = (i + 0.5) * bay,
        b = Math.min(5.47, bay * 0.623);
      p.glass(x, y, 0.104, b, high, 0);
      if (fine) {
        p.box(x, y, 0.152, 0.217, high, 0.135, limestone);
        p.box(x, y + high * 0.53, 0.151, b, 0.173, 0.143, sandstone);
        p.box(x, y - 0.337, 0.15, b + 0.63, 0.333, 0.273, sandstone);
        p.box(x, y + high, 0.099, b + 0.49, 0.313, 0.155, cedar);
      }
    }
  }
  p.box(w / 2, h - 0.856, 0.14, w - 0.27, 0.539, 0.243, sandstone);
}

export function engineSeven(f, p) {
  if (f.front && !f.base && Math.abs(f.w - 37.984) < 0.03 && Math.abs(f.h - 30.535) < 0.033) oldHall(f, p);
  else if ((!f.base && Math.abs(f.h - 63) < 0.13) || Math.abs(f.base - 63) < 0.13) tower(f, p);
  else hotelRooms(f, p);
  return true;
}
