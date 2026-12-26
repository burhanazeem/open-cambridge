// The old county buildings between Second and Third Streets. The square,
// octagonal and domed stages of the courthouse use the existing model.
// See walk/DISTRICT-SQUARES.md for photographs and the district survey.
import { pi, archTrim, arched, disk, rail, roundHead, stroke } from "./district-stonework.mjs";
import { sash, cornice } from "./district-frontage.mjs";

const white = 0xe1d6be,
  stone = 0xc0b399,
  granite = 0xada798,
  graniteDark = 0x8b897d,
  warm = 0x9b644d,
  brick = 0x8b4131,
  seam = 0x623830,
  gold = 0xd0ad71,
  iron = 0x384444,
  black = 0x1b2529,
  copper = 0x617166,
  oak = 0x563427;

function arcade(f, p, x, low, spring, radius, surround, keystone, width = 0.74) {
  const rise = radius * 0.97;
  arched(p, x, spring, 0.14, radius, rise, low, black);
  archTrim(p, x, spring, 0.23, radius, rise, width, surround);
  if (f.fine) roundHead(p, x, spring, 0.32, radius + 0.16, rise + 0.16, width * 0.61, surround, keystone, 11);
  for (const s of [-1, 1]) {
    const at = x + s * (radius + width * 0.42);
    p.box(at, low, 0.31, width * 0.87, spring - low, 0.55, surround);
    p.box(at, spring - 0.34, 0.41, width * 1.72, 0.55, 0.8, keystone);
    p.glass(x + s * radius * 0.5, low + 0.14, 0.28, radius - 0.19, spring - low - 0.17, 1);
    if (f.fine) p.box(x + s * radius * 0.48, low, 0.35, 0.097, spring - low, 0.18, iron);
  }
  p.box(x, spring - 0.12, 0.39, radius * 2.21, 0.32, 0.38, iron);
  p.box(x, low - 0.42, 0.41, radius * 2 + width * 2.3, 0.44, 0.93, keystone);
  const y = spring + rise;
  p.form(
    [
      [x - 0.36, y - 0.24],
      [x + 0.36, y - 0.24],
      [x + 0.64, y + width + 0.41],
      [x - 0.64, y + width + 0.41],
    ],
    0.48,
    keystone,
  );
  if (!f.fine) return;
  const count = Math.max(2, Math.round((spring - low) / 3.6));
  for (let i = 1; i < count; i++)
    p.box(x, low + (i * (spring - low)) / count, 0.39, 2 * radius, 0.14, 0.19, iron);
  for (let k = 1; k <= 5; k++)
    stroke(
      p,
      x,
      spring,
      x + Math.cos((pi * k) / 6) * radius,
      spring + Math.sin((pi * k) / 6) * rise,
      0.26,
      0.085,
      graniteDark,
    );
}

function portal(f, p, x, y, width, height, stonework) {
  p.box(x, y, 0.49, width, height, 0.88, stonework);
  p.box(x, y, 0.93, width - 1.36, height - 0.51, 0.28, black);
  const w = (width - 2.32) / 2,
    h = height - 2.64;
  for (const s of [-1, 1]) {
    const X = x + (s * (w + 0.11)) / 2;
    p.box(X, y, 1.14, w, h, 0.25, oak);
    p.glass(X, y + h * 0.35, 1.29, w - 0.58, h * 0.59, 1);
    if (f.fine) {
      p.box(X, y + 0.56, 1.28, w - 0.62, h * 0.22, 0.17, seam);
      p.box(x + 0.41 * s, y + 2.98, 1.41, 0.13, 1.7, 0.21, gold);
      p.box(X, y + h * 0.69, 1.37, w, 0.15, 0.21, oak);
    }
  }
  p.glass(x, y + h + 0.24, 1.21, width - 2.03, 1.59, 1);
  p.box(x, y + height - 0.32, 0.81, width + 1.15, 0.59, 1.77, stonework);
  p.box(x, y + height + 0.27, 0.86, width + 2.08, 0.38, 1.96, stonework);
}

// The two entrances share a threshold, but the mapped south walk lies
// about 1.8 ft below the north walk. Use extra risers there, with the
// footing below the lowest corner on each side. Dimensions are inferred.
function stairs(p, x, south) {
  const width = 29.36,
    landing = 3.54,
    tread = 0.95,
    steps = south ? 26 : 24;
  const grade = south ? -2.72 : -1,
    footing = grade - 1.25,
    rise = (15.52 - grade) / steps;
  const run = (steps - 1) * tread,
    reach = landing + run;
  // Each stone runs to the next riser. Avoid stacking coplanar faces
  // along the sides, and carry the top landing all the way to the door.
  for (let i = 0; i < steps; i++) {
    const edge = reach - i * tread,
      top = grade + (i + 1) * rise;
    const depth = i === steps - 1 ? landing : tread;
    p.box(x, footing, edge - depth / 2, width, top - footing, depth, granite);
    p.box(x, top - 0.14, edge, width + 0.04, 0.16, 0.24, stone);
  }
  for (const s of [-1, 1]) {
    const X = x + s * (width * 0.5 - 0.67),
      posts = Math.ceil((steps - 1) / 3);
    for (let j = 0; j <= posts; j++) {
      const i = Math.round((j * (steps - 1)) / posts);
      p.box(X, grade + (i + 1) * rise - 0.1, reach - i * tread - 0.27, 0.15, 3.34, 0.15, iron);
    }
    const climb = (steps - 1) * rise;
    p.box(
      X,
      grade + rise + 3.13 + climb * 0.5,
      reach - run * 0.5 - 0.27,
      Math.hypot(run, climb) + 0.62,
      0.19,
      0.19,
      iron,
      -Math.atan2(climb, run),
      -pi / 2,
    );
  }
  // On level ground the lowest south steps disappear below grade.
  // Continue the mapped footpath to the first visible tread in that view.
  if (south) {
    const a = x - width / 2,
      b = x + width / 2;
    p.apron([
      [a, 22],
      [b, 22],
      [b, 27.45],
      [a, 27.45],
    ]);
  }
}

// A plane on one side of the clock or louvred octagon. Some sides face
// at right angles to our host, so triangulate those in depth and height.
function facet(p, angle, apothem) {
  const c = Math.cos(angle),
    s = Math.sin(angle);
  return {
    form(path, depth, color) {
      const r = apothem + depth;
      p.form(
        path.map(([x, y]) => [29.96 + c * x + s * r, y, -16.86 + c * r - s * x]),
        0,
        color,
        Math.abs(c) < 0.12 ? "side" : "wall",
      );
    },
  };
}

function clock(p, fine) {
  const cx = 29.93,
    z = -16.84;
  for (const [y, w, h] of [
    [62.61, 33.2, 0.89],
    [63.46, 34.5, 1.16],
  ])
    p.box(cx, y, z, w, h, w, white);
  for (let i = 0; i < 8; i++) {
    const angle = (i * pi) / 4,
      c = Math.cos(angle),
      s = Math.sin(angle);
    const side = facet(p, angle, 13.31);
    arched(side, 0, 87.15, 0.1, 3.56, 3.81, 70.7, black);
    archTrim(side, 0, 87.15, 0.21, 3.55, 3.81, 0.59, white);
    for (let j = 0; j < (fine ? 17 : 9); j++) {
      const y = 71 + j * (fine ? 1.06 : 2.06);
      p.box(cx + 13.58 * s, y, z + 13.58 * c, 6.44, fine ? 0.47 : 0.76, 0.39, 0x787c70, 0, angle);
    }
    for (const [y, r, width, h, tone] of [
      [65, 13.5, 11.52, 1.04, white],
      [69.38, 13.33, 11.37, 0.79, white],
      [93.47, 13.58, 11.39, 1.27, stone],
      [96.11, 13.77, 11.76, 1.25, white],
      [98.19, 13.51, 11.6, 0.72, copper],
      [100.09, 9.78, 8.56, 0.83, white],
      [110.13, 10.03, 8.67, 1.21, copper],
    ])
      p.box(cx + r * s, y, z + r * c, width, h, 1.26, tone, 0, angle);
    p.column(cx + 13.16 * s + 4.72 * c, 70.08, z + 13.16 * c - 4.72 * s, 1.37, 23.65, white);
    if (i % 2) continue;
    const dial = facet(p, angle, 9.68);
    disk(dial, 0, 105.5, 0.07, 3.94, white);
    disk(dial, 0, 105.5, 0.13, 3.73, black);
    disk(dial, 0, 105.5, 0.19, 3.39, 0xdad2b7);
    for (let j = 0; j < 12; j++) {
      const a = (j * pi) / 6;
      stroke(
        dial,
        2.65 * Math.cos(a),
        105.5 + 2.65 * Math.sin(a),
        3.22 * Math.cos(a),
        105.5 + 3.22 * Math.sin(a),
        0.24,
        0.19,
        black,
      );
    }
    stroke(dial, 0, 105.5, 1.66, 107.67, 0.28, 0.21, black);
    stroke(dial, 0, 105.5, -1.71, 106.17, 0.29, 0.28, black);
    disk(dial, 0, 105.5, 0.32, 0.33, black, 10);
  }
  p.column(cx, 118.2, z, 0.48, 4.46, copper);
  p.column(cx, 121.47, z, 1.14, 1.12, gold);
}

export function superior(f, p) {
  const { w, h, front, fine, bearing } = f;
  const west = Math.abs(bearing - 279) < 3;
  const east = Math.abs(bearing - 99) < 3;
  const pavilion = west && w > 50 && w < 53;
  const main = west && front;
  if (f.base || w < 10 || h < 34) return true;
  p.box(w / 2, -0.03, 0.18, w, 9.16, 0.45, granite);
  p.box(w / 2, 8.96, 0.47, w + 0.24, 0.72, 1.05, stone);
  const n = pavilion ? 3 : main || (east && w > 70) ? 5 : Math.max(1, Math.round(w / 11.9));
  const pitch = (w - 2.13) / n;
  for (let i = 0; i < n; i++) {
    const x = 1.065 + (i + 0.5) * pitch;
    const center = i === (n - 1) / 2;
    if ((main || pavilion || (east && w > 70)) && center) {
      portal(f, p, x, 0.49, 10.48, 10.38, stone);
      arcade(f, p, x, 13.02, 28.25, 4.17, iron, graniteDark);
      p.apron([
        [x - 6.74, 0],
        [x + 6.74, 0],
        [x + 6.74, 8.6],
        [x - 6.74, 8.6],
      ]);
    } else {
      p.glass(x, 2.19, 0.47, Math.min(5, pitch * 0.56), 4.76, 1);
      if (main || center || (east && w > 70))
        arcade(f, p, x, 11.64, 28.22, Math.min(4.08, pitch * 0.35), iron, graniteDark);
      else for (const y of [11.94, 23.79]) sash(f, p, x, y, 5.21, 8.41, iron, granite);
    }
    p.box(x, 34.8, 0.15, pitch * 0.64, 1.94, 0.33, warm);
    p.box(x, 35.09, 0.31, pitch * 0.57, 1.26, 0.11, brick);
  }
  p.box(w / 2, 37.11, 0.33, w, 0.67, 0.83, stone);
  cornice(f, p, warm, 1.67);
  if (pavilion || (east && w > 70)) {
    const y = pavilion ? 55.97 : 59.98;
    for (const s of [-1, 1]) rail(p, w / 2 + (s * w) / 2, 41.36, w / 2, y, 0.31, 0.74, 1.26, stone);
    arched(p, w / 2, 43.41, 0.21, 6.67, 5.18, 43.39, black);
    archTrim(p, w / 2, 43.41, 0.37, 6.67, 5.18, 0.74, white);
    for (let i = 1; i < 8; i++)
      stroke(
        p,
        w / 2,
        43.41,
        w / 2 + 6.67 * Math.cos((i * pi) / 8),
        43.41 + 5.18 * Math.sin((i * pi) / 8),
        0.37,
        0.15,
        stone,
      );
    p.box(w / 2, 42.86, 0.42, 15.8, 0.67, 0.86, stone);
  }
  if (main) {
    clock(p, fine);
    // The tower base sits behind, rather than on, the arcade.
    for (let j = -1; j <= 1; j++) {
      const x = 29.72 + j * 8.52,
        top = j === 0 ? 58.67 : 56.29;
      arched(p, x, top, -1.19, 2.82, 2.65, 48.26, black);
      archTrim(p, x, top, -1.12, 2.82, 2.65, 0.45, white);
      p.glass(x, 48.59, -1.04, 4.79, top - 48.63, 1);
      p.box(x, 48.45, -0.97, 0.24, top - 48.38, 0.31, white);
    }
  }
  return true;
}

export function registry(f, p) {
  const { w, h, bearing, fine } = f;
  if (w < 6.4 || h < 15) return true;
  const full = h > 63;
  const center = w > 66 && w < 69 && full;
  const pediment = center && (bearing < 20 || (bearing > 180 && bearing < 200));
  const middle = w / 2;
  if (h < 34) {
    for (let x = 6; x < w - 3; x += 11) sash(f, p, x, 4, 5.7, 10, iron, granite);
    return true;
  }
  p.box(middle, -0.04, 0.14, w, 1.42, 0.37, granite);
  p.box(middle, 13.94, 0.47, w + 0.09, 1.18, 0.97, warm);
  p.box(middle, 15.14, 0.52, w + 0.11, 0.46, 1.21, stone);
  if (fine) for (let i = 0; i < 8; i++) p.box(middle, 1.92 + i * 1.54, 0.095, w, 0.69, 0.28, brick);
  const n = center ? 5 : Math.max(1, Math.round(w / 11.1)),
    pitch = w / n;
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * pitch,
      entry = center && i === 2;
    if (!entry) {
      p.glass(x, 3.84, 0.27, Math.min(4.73, pitch * 0.56), 7.03, 1);
      p.box(x, 3.37, 0.36, 5.41, 0.43, 0.88, granite);
      p.box(x, 10.9, 0.32, 5.43, 0.61, 0.77, redCap);
    }
    const r = Math.min(pitch * 0.34, 4.33);
    if (entry) {
      portal(f, p, x, 15.47, 11.62, 13.64, stone);
      arcade(f, p, x, 31.33, 38.42, r, brick, redCap);
    } else arcade(f, p, x, 18.27, 38.42, r, brick, redCap);
    if (full) {
      sash(f, p, x, 49.25, r * 1.43, 5.98, iron, redCap, 1, 2);
      p.box(x, 55.48, 0.23, r * 1.85, 0.49, 0.57, warm);
    }
    if (!center) continue;
    const X = pitch * i + (i ? 0 : 1.37);
    p.column(X, 15.79, 1.54, 3.29, 42.77, brick);
    p.box(X, 15.43, 1.51, 4.01, 1.48, 3.89, warm);
    p.box(X, 57.21, 1.49, 3.96, 1.56, 4.16, warm);
    if (i === n - 1) {
      p.column(w - 1.37, 15.79, 1.54, 3.29, 42.77, brick);
      for (const y of [15.43, 57.21]) p.box(w - 1.37, y, 1.51, 4.01, 1.53, 3.89, warm);
    }
  }
  const depth = center ? 4.26 : 1.05;
  for (const [y, rise, c] of [
    [h - 6.85, 0.64, warm],
    [h - 3.77, 1.45, copper],
    [h - 2.42, 0.58, seam],
    [h - 0.66, 0.67, warm],
  ]) {
    p.box(middle, y, depth / 2, w + 0.39, rise, depth, c);
  }
  if (full) p.box(middle, 47.74, 0.36, w, 0.76, 0.97, warm);
  if (center) {
    // A central flight, set within the portico apron. Reduce the projection
    // at the side returns beside Second and Third Streets.
    p.box(middle, 14.67, 2.11, w, 1.12, 4.42, warm);
    if (pediment) {
      for (const s of [-1, 1]) {
        rail(p, middle + s * middle, h, middle, 81.36, 1.79, 0.98, 5.06, copper);
        rail(p, middle + s * (middle - 5.86), h + 0.4, middle, 79.09, 0.39, 0.69, 1.14, warm);
      }
      p.box(middle, h - 0.14, 1.73, w + 0.73, 0.85, 5.15, copper);
      p.box(middle, 61.36, 2.14, w, 2.71, 4.11, brick);
      if (f.front) p.sign(middle, 61.62, 4.27, 31.52, 2.37, "REGISTRY OF DEEDS", null, white);
      stairs(p, middle, bearing > 180);
    } else {
      // Side pavilions are tight to the pavement.
      p.box(middle, 0.13, 0.42, 22.1, 14.57, 1.36, brick);
      portal(f, p, middle, 0.46, 9.61, 10.7, granite);
    }
  }
  return true;
}
const redCap = 0xa15c41;

export function artsCenter(f, p) {
  const { w, h, fine } = f;
  if (w < 6 || h < 20) return true;
  if (h > 73) {
    p.box(w / 2, h - 4.61, 0.32, w, 0.64, 0.91, stone);
    p.glass(w / 2, h - 19.68, 0.13, w * 0.59, 11.75, 4);
    return true;
  }
  const count = Math.max(1, Math.round(w / 12.96)),
    pitch = w / count;
  const base = h * 0.25;
  p.box(w / 2, 0, 0.12, w, base, 0.27, graniteDark);
  p.box(w / 2, base - 0.61, 0.47, w, 0.81, 1.07, stone);
  cornice(f, p, warm, 1.43);
  for (let i = 0; i < count; i++) {
    const x = (i + 0.5) * pitch;
    if (f.front && i === Math.floor(count / 2)) {
      portal(f, p, x, 0.53, 11.83, base - 0.64, stone);
      p.box(x, base - 0.71, 1.87, 14.57, 0.77, 4.3, iron);
      p.sign(x, base - 1.17, 4.06, 14.28, 1.24, "MULTICULTURAL ARTS CENTER", iron, white);
      p.apron([
        [x - 7, 0],
        [x + 7, 0],
        [x + 7, 7],
        [x - 7, 7],
      ]);
    } else p.glass(x, base * 0.25, 0.29, pitch * 0.44, base * 0.48, 1);
    arcade(f, p, x, base + 3.27, h - 12.3, Math.min(4.81, pitch * 0.32), warm, stone);
    p.box(x - pitch * 0.44, base + 0.31, 0.38, 1.46, h - base - 2.27, 0.89, warm);
    if (fine) p.box(x, base + 11.46, 0.47, pitch * 0.68, 1.26, 0.87, iron);
  }
  return true;
}
