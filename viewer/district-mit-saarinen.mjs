import { surface, roofSeams } from "./district-mit-roofs.mjs";

// W15 and W16, a pair of very different curved elevations by Eero Saarinen.
// Each vertical chord comes directly from the city mesh. Coordinates of
// extra fittings use local east, north, height in the same survey feet.
export const saarinenStudies = {
  3795: {
    id: "708-13",
    name: "Kresge Auditorium",
    kind: "metal",
    tone: 0x344246,
    roof: 0x90b2ad,
    use: "civic",
    floors: 1,
    minH: 5,
    bearing: 63,
    frontX: 4677,
    frontY: -7187,
    blank: true,
    seams: true,
  },
  3798: {
    id: "708-12",
    name: "MIT Chapel",
    kind: "brick",
    tone: 0xab6e5e,
    roof: 0x625d57,
    use: "civic",
    floors: 1,
    bearing: 336,
    frontWidth: 43,
    blank: true,
  },
};

const ash = 0x75797a,
  zinc = 0xa7aaab,
  metal = 0x414242;

export function kresge(f, p) {
  const { w, left, right, bearing, fine } = f;
  if (w < 3 || f.h < 5) return false;
  if (f.front) {
    const { beam, local } = surface(f, p);
    // Three fields of copper standing seams, one parallel to each side.
    if (f.roof && f.dist < 450)
      roofSeams(
        f.roof,
        beam,
        f.mobile || !fine ? 5.4 : 2.7,
        [4614, -7207],
        [
          [0.897, 0.442],
          [-0.102, -0.995],
          [-0.81, 0.586],
        ],
        0x5d8780,
        0.13,
      );
    // Low points of the measured shell. The small shoes and plinths
    // suggest the three supports without cutting holes into the wall.
    for (const [a, b, high] of [
      [4529, -7245.7, 7.1],
      [4690.3, -7261.9, 7.1],
      [4622.6, -7114.8, 6.1],
    ]) {
      const [x, z] = local(a, b);
      const turn = Math.atan2(a - 4614, -b - 7207) - Math.atan2(f.v, f.u);
      p.box(x, 0.04, z, 4.4, 1.06, 4.4, 0xbcb9ad, 0, turn);
      p.box(x, 1.1, z, 3.3, 0.46, 3.3, 0x8b8b80, 0, turn);
      p.box(x, 1.51, z, 1.81, high - 1.55, 1.81, ash, 0, turn);
      p.box(x, high - 1.73, z, 2.12, 1.63, 2.12, 0x998b7d, 0, turn);
    }
  }
  // Follow the edge profile even on steep faces next to the supports.
  const slope = Math.atan2(right - left, w),
    eave = (x) => left + ((right - left) * x) / w;
  const strip = (x, span, drop, z, height, depth, color) => {
    p.box(x, eave(x) - drop - height / 2, z, span / Math.cos(slope) + 0.08, height, depth, color, slope);
  };
  const lights = Math.max(2, Math.round(w / 4.6)),
    pitch = w / lights;
  const lobby = bearing > 54 && bearing < 72;
  const doors = lobby && (f.front || w < 10);
  const rails = [9.6, 18.9, 27.5];
  p.box(w / 2, 0.02, 0.14, w, 0.44, 0.53, 0x878783);
  for (let i = 0; i < lights; i++) {
    const x = pitch * (i + 0.5),
      h = eave(x) - 1;
    const lower = doors ? 9.6 : 0.39;
    if (doors) {
      p.glass(x, 0.51, 0.18, pitch - 0.15, 8.91, 5, 0.23);
      p.box(x, 0.5, 0.26, pitch, 0.25, 0.25, ash);
      p.box(x, 3.47, 0.42, pitch * 0.79, 0.13, 0.15, 0xc5bfaa);
      if (fine) {
        p.box(x + pitch * (i % 2 ? -0.32 : 0.32), 2.93, 0.44, 0.11, 1.92, 0.15, 0xc5bfaa);
        p.box(x, 9.26, 0.32, pitch, 0.24, 0.34, 0xabaa9a);
      }
    }
    // A continuous reflection behind the split mullions.
    p.glass(x, lower, 0.14, pitch - 0.1, h - lower, 5, 0.37);
    p.box(i * pitch, 0.34, 0.25, 0.14, eave(i * pitch) - 1.46, 0.39, zinc);
    for (const y of rails) if (h > y + 0.25) p.box(x, y, 0.23, pitch, 0.105, 0.19, ash);
    if (fine && i % 2 === 1) {
      p.column(x, h - 1.14, 0.52, 0.39, 0.84, metal);
      p.column(x, h - 1.2, 0.52, 0.35, 0.09, 0xebdbbe);
    }
  }
  strip(w / 2, w, 1.09, 0.24, 1.01, 0.7, metal);
  strip(w / 2, w, 0.65, 0.32, 1.24, 0.96, 0x866f64);
  strip(w / 2, w, 0.57, 0.83, 1.14, 0.13, 0x97877d);
  strip(w / 2, w, 0.06, 0.63, 0.25, 0.64, 0x645644);
  if (fine) strip(w / 2, w, 1.28, 0.79, 0.11, 0.25, 0x403f3a);
  return true;
}

// Theodore Roszak's aluminium bell tower. The open load-bearing frame,
// arched feet, bell skirt and three separate tips read against the sky.
// Heights are visual estimates above a 35.5 ft eave. The City snapshot
// includes the roof light but no model of the spire.
function tower(f, p) {
  const { local, beam } = surface(f, p);
  const cx = 4846,
    cy = -7145.5;
  const [x, z] = local(cx, cy);
  const at = (a, r, h) => [cx + r * Math.cos(a), cy + r * Math.sin(a), 35.4 + h];
  const steel = 0x929699,
    light = 0xbfc0ba;
  for (let i = 0; i < 3; i++) {
    const a = 0.31 + (i * 2 * Math.PI) / 3;
    // Curved feet and open lower arch.
    const radii = [8.45, 7.35, 6, 4.42, 2.84, 1.44, 0];
    const heights = [-0.19, 2.96, 5.31, 6.89, 7.73, 8.12, 8.21];
    for (let j = 1; j < radii.length; j++) {
      beam(at(a, radii[j - 1], heights[j - 1]), at(a, radii[j], heights[j]), 0.39 + 0.087 * j, steel, 0.54);
    }
    const post = at(a, 2.23, 0);
    // Lower post and tapered arm with a second dark edge for depth.
    const profile = [
      [2.23, 0],
      [2.23, 8.12],
      [2.15, 16],
      [1.82, 22],
      [1.23, 25.34],
      [0.86, 26.64],
      [1.59, 31.73],
      [1.75, 34.5],
    ];
    for (let j = 1; j < profile.length; j++) {
      beam(
        at(a, ...profile[j - 1]),
        at(a, ...profile[j]),
        [0, 0.49, 0.6, 0.74, 0.86, 0.92, 0.58, 0.27][j],
        i === 1 ? light : steel,
        0.55,
      );
    }
    beam(post, at(a, 8.45, 0.1), 0.17, metal, 0.24);
    beam(at(a, 1.75, 34.5), at(a, 1.67, i === 0 ? 42.4 : 36.1 - i * 0.95), 0.118, steel, 0.145);
    beam(at(a, 0.86, 26.53), at(a, 0, 26.53), 0.86, ash, 0.83);
  }
  p.column(x, 41.94, z, 0.55, 1.72, metal);
  for (const [d, y, h] of [
    [2.12, 40.7, 0.92],
    [2.67, 38.86, 2.04],
    [3, 38.33, 0.72],
    [3.48, 37.92, 0.46],
    [0.42, 37.5, 0.57],
  ]) {
    p.column(x, y + 0.54, z, d, h, 0x627570);
  }
}

// The surrounding Walk ground samples range from -0.58 to +0.62
// relative to the drum. Leave clearance above the highest paved edge
// and extend the coping down to the lowest grass.
const pool = 1.075;
function moat(f, p) {
  const { beam } = surface(f, p);
  const span = 2 * Math.PI - 0.48,
    step = span / 38;
  for (let i = 0; i < 38; i++) {
    const a = 0.422 + 0.24 + i * step;
    const at = (angle, r, y) => [4859.4 + r * Math.cos(angle), -7139.6 + r * Math.sin(angle), y];
    beam(
      at(a, 30.12, pool),
      at(a + step + 0.005, 30.12, pool),
      0.052,
      i % 5 === 1 ? 0x475851 : 0x404f4a,
      6.87,
    );
    beam(at(a, 33.58, 0.174), at(a + step + 0.006, 33.58, 0.174), 1.93, 0x878372, 0.62);
    beam(at(a, 33.55, pool + 0.094), at(a + step + 0.005, 33.55, pool + 0.094), 0.23, 0xacaa99, 0.78);
    if (f.fine && i % 3 !== 1)
      beam(at(a + 0.012, 32, pool + 0.037), at(a + step * 0.53, 32, pool + 0.037), 0.019, 0x788378, 0.08);
  }
}

function narthex({ w, h, bearing, fine }, p) {
  const door = bearing > 51 && bearing < 80;
  p.box(w / 2, 0.08, 0.17, w, 0.63, 0.48, ash);
  p.box(w / 2, h - 0.55, 0.2, w, 0.68, 0.59, metal);
  p.box(w / 2, h - 0.22, 0.47, w, 0.14, 0.31, 0x877264);
  const n = Math.round(w / (door ? 2.75 : 1.76)),
    pitch = w / n;
  const panes = [0x8b8882, 0x838892, 0x686d66, 0x706e69, 0xaa9892, 0x738281, 0x8d9387];
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * pitch;
    p.box(x - pitch / 2, 0.54, 0.24, 0.127, h - 1, 0.32, 0x383635);
    if (door && i > 0 && i < n - 1) {
      p.glass(x, 0.49, 0.22, pitch - 0.11, h - 1.12, 5, 0.2);
      p.box(x, 2.9, 0.45, 0.12, 2.4, 0.11, 0xb69262);
      p.box(x, 8.35, 0.25, pitch, 0.16, 0.29, metal);
    } else {
      // Irregular, mostly cool translucent tones set between leads.
      const count = fine ? 5 + (i % 3) : 3;
      for (let j = 0; j < count; j++) {
        const y = (k) =>
          0.67 + ((h - 1.16) * (k === 0 || k === count ? k : k + 0.22 * Math.sin(i * 3 + k * 13.8))) / count;
        p.box(
          x,
          y(j),
          0.12,
          pitch - 0.104,
          y(j + 1) - y(j) - 0.047,
          0.13,
          panes[(j * 11 + i * 31 + j * i) % panes.length],
        );
      }
    }
  }
}

// The base of the drum has two broad pale insets on either side of a
// small one, and low dark arches around the moat. Fit the panels to
// each supporting chord, sampling more finely at the steep spring line.
function arcade(f, p) {
  const { w, X, Y, u, v, fine } = f;
  const along = (x) => {
    const radial = Math.atan2(Y + v * x + 7139.6, X + u * x - 4859.4) - 0.422;
    return 27.22 * Math.atan2(-Math.sin(radial), -Math.cos(radial));
  };
  const first = along(0),
    last = along(w);
  if (last <= first) return;
  function arch(center, span, cap, pale) {
    function fill(grow, raise, z, color) {
      const rx = span + grow,
        ry = cap + grow;
      const a = Math.max(-1, (first - center) / rx),
        b = Math.min(1, (last - center) / rx);
      if (b - a < 0.001) return;
      const start = Math.asin(a),
        finish = Math.asin(b);
      const n = Math.max(2, Math.ceil((finish - start) * (fine && !f.mobile ? 13 : 6)));
      const points = [];
      for (let j = 0; j <= n; j++) {
        const theta = start + ((finish - start) * j) / n;
        points.push([
          ((center + rx * Math.sin(theta) - first) * w) / (last - first),
          pool + 0.025 + raise + ry * Math.cos(theta),
        ]);
      }
      p.form([[points[0][0], 0.31], ...points, [points.at(-1)[0], 0.31]], z, color);
    }
    fill(0.58, 0.11, 0.046, 0x774636);
    fill(0.51, 0.09, 0.063, 0x9d604b);
    fill(0.09, 0.06, 0.085, 0x6a3b30);
    fill(0, 0, 0.107, pale ? 0x735543 : 0x33241e);
    if (pale) {
      // Darken the head of the inset below the projecting brick arch.
      fill(-0.035, -0.083, 0.124, 0x997960);
      fill(-0.062, -0.226, 0.14, 0xb69b7f);
      fill(-0.089, -0.369, 0.155, 0xc5af90);
      fill(-0.12, -0.563, 0.17, 0xd0bd9f);
    }
  }
  arch(0, 2.29, 2.94, true);
  for (const side of [-1, 1]) {
    arch(side * 10.38, 6.55, 6.43, true);
    for (let i = 0; i < 6; i++) arch(side * (23.23 + 10.59 * i), 4.79, 1.38, false);
  }
}

export function chapel(f, p) {
  if (f.w < 3 || f.h < 8) return false;
  if (f.front) {
    tower(f, p);
    moat(f, p);
  }
  if (f.h < 15) narthex(f, p);
  else {
    p.box(f.w / 2, f.h - 0.21, 0.075, f.w + 0.06, 0.29, 0.23, 0x978574);
    if (f.dist < 370) arcade(f, p);
    // Scattered projecting clinker ends on the otherwise unbroken drum.
    if (f.fine && !f.mobile)
      for (let i = 0; i < 10; i++) {
        const t = f.bearing * 2.3 + i * 1.357;
        const x = 0.36 + (0.5 + Math.sin(t) * 0.5) * (f.w - 0.72);
        const y = 8 + Math.round((1 + Math.cos(t * 5.4)) * 54) * 0.235;
        p.box(x, y, 0.029, i % 2 ? 0.58 : 0.38, 0.185, 0.11, i % 3 === 0 ? 0x804c42 : 0x905b4c);
      }
  }
  return true;
}
