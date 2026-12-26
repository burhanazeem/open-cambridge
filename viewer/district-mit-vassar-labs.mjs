// Three volumes facing Vassar in succession. 45 has its frame expressed
// in front of reflective panels, 46 leads into a deep glazed recess, and
// 48 has the outsized openings for its double-height laboratory.
import { surface } from "./district-mit-roofs.mjs";
export const labStudies = {
  17906: {
    id: "667-3",
    name: "MIT Schwarzman College of Computing",
    kind: "glass",
    tone: 0x496168,
    bearing: 146,
    frontWidth: 51.7,
    use: "academic",
    floors: 8,
    blank: true,
    roof: 0x939c9b,
  },
  14074: {
    id: "667-2",
    name: "Brain and Cognitive Sciences",
    kind: "stone",
    tone: 0xd1cbbe,
    bearing: 5,
    use: "lab",
    floors: 6,
    blank: true,
    roof: 0x979995,
    upper: true,
  },
  14069: {
    id: "667-1",
    name: "Parsons Laboratory",
    kind: "stone",
    tone: 0xc9beaa,
    bearing: 146,
    use: "lab",
    floors: 4,
    blank: true,
    roof: 0x928d81,
  },
};

const joint = 0x35444a,
  anodized = 0x727e82,
  steel = 0x9ca6a7,
  concrete = 0xc4bba9;
const middle = (f) => f.dist < (f.mobile ? 232 : 363);

function glazing(f, p, x, y, width, height, cols, rows, kind, depth = 0.17) {
  const dx = width / cols,
    dy = height / rows;
  p.box(x + 0.5 * width, y, 0.067, width, height, 0.12, joint);
  for (let i = 0; i < rows; i++)
    for (let j = 0; j < cols; j++) {
      p.glass(x + (j + 0.5) * dx, y + i * dy + 0.088, depth, dx - 0.16, dy - 0.21, kind, 0.62);
    }
  if (middle(f)) {
    for (let i = 1; i < cols; i++) p.box(x + dx * i, y, depth + 0.11, 0.16, height, 0.22, anodized);
    for (let j = 1; j < rows; j++)
      p.box(x + width / 2, y + j * dy - 0.1, depth + 0.13, width, 0.22, 0.36, joint);
  }
}

function revolving(f, p, center, y, depth) {
  p.box(center, y, depth, 11.41, 10.36, 0.31, joint);
  for (let i = 0; i < 3; i++) {
    const x = center + (i - 1) * 3.71;
    p.glass(x, y + 0.14, depth + 0.24, 3.46, 9.76, 4);
    if (f.fine) p.box(x - 1.11, y + 2.43, depth + 0.46, 0.15, 3.13, 0.21, steel);
  }
  p.box(center, y + 10.19, depth + 0.31, 13.46, 0.43, 1.27, anodized);
}

function brace(p, c, y) {
  const rise = y - 1.2,
    run = 18.7;
  const reach = Math.hypot(rise, run);
  p.box(c, 0.06, 1.27, 3.45, 1.51, 2.89, concrete);
  for (const side of [-1, 1]) {
    // Tilt about the strip midpoint. The pen's bottom argument precedes
    // rotation, so compensate for the hypotenuse, not just its run.
    const angle = -side * Math.atan2(run, rise);
    p.box(c + side * run * 0.5, 1.24 + (rise - reach) / 2, 1.17, 1.54, reach, 1.6, steel, angle);
    p.box(c + side * run * 0.5, 1.24 + (rise - reach) / 2, 1.99, 1.47, reach, 0.09, 0xe0e0d8, angle);
  }
}

export function computing(f, p) {
  const { w, h, bearing, fine } = f;
  if (w < 8 || h < 93) return false;
  const wing = bearing > 140 && bearing < 151 && !f.front;
  const n = wing ? 9 : Math.max(2, Math.round(w / 8.48)),
    dx = w / n;
  const rise = 26.41,
    top = 103.12;
  const floor = (top - rise) / 5;
  glazing(f, p, 0, 0.19, w, rise, Math.ceil(w / 6.69), 2, f.front ? 4 : 1);
  glazing(f, p, 0, rise, w, top - rise, n, 5, f.front ? 1 : 5);
  if (h > 108) glazing(f, p, 0, top, w, h - top, n, 1, 5);
  if (f.front) {
    revolving(f, p, w / 2, 0.16, 0.52);
    p.box(w / 2, 10.72, 2.56, w * 0.82, 0.47, 5.24, 0x4e5757);
    p.box(w / 2, 11.12, 2.81, w * 0.83, 0.28, 5.69, steel);
  }
  for (let i = 0; i <= 5; i++) {
    p.box(w / 2, rise + i * floor - 0.34, 0.47, w, 0.66, 0.64, joint);
    if (fine) p.box(w / 2, rise + i * floor - 0.26, 0.79, w, 0.17, 0.16, steel);
  }
  if (wing) {
    brace(p, w / 2, rise);
    p.box(w / 2, rise - 0.76, 1.11, w, 0.72, 2.29, 0x4a585b);
    // The double skin projects past the cornice as an open screen.
    // Keep the skyline visible between the exposed silver fins.
    for (let j = 0; j <= n; j++) {
      const x = dx * j;
      p.box(x, rise, 0.72, 0.42, top - rise + 10.77, 1.35, 0x54676f);
      if (middle(f)) p.box(x - 0.17, rise, 1.42, 0.32, top - rise + 10.74, 0.109, steel);
      if (fine && j < n)
        for (let i = 0; i < 5; i++) {
          p.box(x + dx * 0.5, rise + i * floor + 0.16, 0.53, dx - 0.3, 0.34, 0.79, anodized);
          p.box(x + dx * 0.48, rise + i * floor + 0.49, 0.37, 0.078, floor - 0.76, 0.23, anodized);
        }
    }
    p.box(w / 2, top + 10.43, 0.75, w + 0.36, 0.37, 0.78, anodized);
  } else if (middle(f)) {
    for (let j = 1; j < n; j++) p.box(dx * j, 0, 0.36, 0.16, top, 0.33, 0x78898c);
  }
  return true;
}

function panelJoints(f, p) {
  p.box(f.w / 2, 0.02, 0.19, f.w, 0.77, 0.44, 0x99988e);
  p.box(f.w / 2, f.h - 0.34, 0.2, f.w, 0.29, 0.46, steel);
  if (f.fine)
    for (let i = 4.58; i < f.h - 1; i += 4.58) p.box(f.w / 2, i, 0.045, f.w, 0.048, 0.074, 0xb3aea2);
}

function inset(f, p, x, y, w, h, kind = 1) {
  p.glass(x, y, 0.26, w, h, kind);
  if (!middle(f)) return;
  p.box(x, y - 0.21, 0.13, w + 0.64, h + 0.48, 0.18, 0x474743);
  p.box(x, y - 0.38, 0.59, w + 0.96, 0.34, 1.19, concrete);
  if (f.fine) {
    for (const side of [-1, 1])
      p.box(x + side * (w / 2 + 0.39), y - 0.13, 0.44, 0.39, h + 0.44, 0.91, side > 0 ? 0x958e7e : 0xbfb6a5);
    p.box(x, y + h - 0.06, 0.46, w + 0.76, 0.34, 0.88, 0x797464);
  }
}

function ribbons(f, p) {
  const { w, h } = f;
  const n = Math.max(1, Math.round((w - 5.56) / 6.9)),
    step = (w - 5.56) / n;
  for (let i = 0; i < 5; i++) {
    const y = 19.24 + 15.45 * i;
    if (y + 6.95 >= h) break;
    let j = 0;
    while (j < n) {
      const length = Math.min(n - j, [7, 5, 11, 4][(i + j) % 4]);
      const x = 2.78 + step * j;
      glazing(f, p, x, y, length * step, 6.86, length, 1, 5);
      p.box(x + length * step * 0.5, y - 0.22, 0.24, length * step, 0.23, 0.53, anodized);
      j += length + 1 + ((i + j) % 2);
    }
  }
  if (w > 41) glazing(f, p, 7.01, 0.51, w * 0.58, 11.49, Math.ceil((w * 0.58) / 5), 1, 1);
}

// The short entry plane starts well above the street in the survey.
// A shallow flight and two cheek walls lead up from the plaza. Their
// lengths are estimates within the gap to the existing Vassar sidewalk.
function bcsPlaza(f, p) {
  if (!p.apron) return;
  const { local } = surface(f, p);
  const approach = (x, z) => local(5585.99 + 0.83334 * x + 0.55276 * z, -5753.18 + 0.55276 * x - 0.83334 * z);
  p.apron([approach(-11, 14), approach(11, 14), approach(11, 39), approach(-11, 39)]);
}
function bcsSteps(f, p) {
  const center = f.w / 2,
    n = 15,
    tread = 1.03;
  const rise = (f.base - 0.18) / n;
  const y = -f.base - 1;
  p.box(center, y, 1.58, 21.2, -y + 0.04, 3.28, 0xb4ae9e);
  for (let i = 0; i < n; i++) {
    const z = 3.28 + (i + 0.5) * tread;
    const high = -y - i * rise;
    p.box(center, y, z, 20, high, tread + 0.03, 0xb8b4a8);
    if (f.fine) p.box(center, y + high - 0.13, z + 0.51, 20, 0.11, 0.16, 0xd4d0c6);
  }
  for (const sign of [-1, 1]) {
    const x = center + sign * 10.3;
    p.box(x, y, 1.59, 0.89, -y + 1.49, 3.38, concrete);
    p.form(
      [
        [x - 0.42, y],
        [x + 0.42, y],
        [x + 0.42, 1.55],
        [x - 0.42, 1.55],
      ],
      3.32,
      concrete,
    );
    for (let i = 0; i < n; i++) {
      const high = -y + 1.47 - i * rise;
      p.box(x, y, 3.28 + (i + 0.5) * tread, 0.84, high, tread + 0.04, concrete);
    }
    if (f.fine)
      for (let i = 0; i <= n; i += 3) p.column(x, 1.13 - i * rise, 3.39 + tread * i, 0.15, 1.85, anodized);
  }
  if (f.fine) {
    const { beam } = surface(f, p);
    const anchor = (x, z, y) => [f.X + x * f.u + z * f.v, f.Y + x * f.v - z * f.u, y];
    for (const x of [center - 10.3, center + 10.3]) {
      beam(anchor(x, 3.33, 2.96), anchor(x, 3.39 + tread * n, 2.96 - n * rise), 0.17, anodized);
    }
  }
}
export function bcs(f, p) {
  const { w, h, bearing, base } = f;
  if (w < 6 || h < 29 || base > 100) return true;
  if (f.front) bcsPlaza(f, p);
  panelJoints(f, p);
  const vassar = bearing > 140 && bearing < 152;
  if (vassar && w > 122 && w < 132) {
    // The square punched windows of the limestone wing end at the
    // service enclosure on the community plaza.
    for (let i = 0; i < 5; i++)
      for (let j = 0; j < 11; j++) {
        if ((i === 1 && j >= 8) || (i === 4 && j >= 9)) continue;
        inset(f, p, 6.61 + j * 11.37, 6.22 + i * 17.98, 6.84, 8.44);
      }
    p.box(w - 18.35, 22.36, 2.12, 28.56, 15.33, 4.32, 0xc4baa6);
    p.box(w - 18.35, 37.55, 2.17, 28.74, 0.45, 4.43, steel);
    p.box(w - 7.87, 0.31, 0.19, 8.54, 15.62, 0.34, 0x434441);
  } else if (vassar && w > 29 && w < 35) {
    // Framed opening proud of the glass entrance wall.
    glazing(f, p, 0, 0, w, h, 5, 3, 4);
    for (const k of [1.4, w - 1.4]) p.box(k, 0, 1.31, 2.89, h, 2.78, concrete);
    p.box(w / 2, h - 2.99, 1.37, w, 3.12, 2.82, concrete);
    revolving(f, p, w / 2, 0.04, 0.63);
    bcsSteps(f, p);
  } else if ((vassar && w > 39 && w < 90) || (bearing > 54 && bearing < 59 && w > 20 && w < 29)) {
    glazing(f, p, 0, 0.11, w, h - 0.5, Math.ceil(w / 9.34), Math.round(h / 6.21), w > 50 ? 5 : 1);
  } else if (bearing > 54 && bearing < 59 && w > 70) {
    for (const [x, y, width, height] of [
      [10, 33, 6, 7],
      [24, 53, 8, 6],
      [43, 44, 9, 8],
      [36, 76, 8, 7],
      [72, 58, 7, 6],
    ]) {
      inset(f, p, x, y, width, height);
    }
    glazing(f, p, 0, 77, 21, 25, 3, 3, 5);
  } else if (vassar && w > 200) {
    // Recessed long wall behind the glazed bay, with an open screen
    // above the service level. No new pavement or doors below the span.
    glazing(f, p, 103, 27, w - 103, 55, Math.round((w - 103) / 8), 6, 5);
    for (const x of [106, 168, w - 2]) p.box(x, 23, 0.36, 4.2, 61, 1.02, concrete);
    p.box(w * 0.7, 35, 0.53, 89, 5.67, 1.26, concrete);
  } else if (h >= 85 && w >= 11) ribbons(f, p);
  else if (bearing < 21 && w > 45 && base > 30) {
    glazing(f, p, 0, 0, w, 52.91, 9, 6, 5);
    p.box(w / 2, 27.5, 0.68, w + 1, 4.65, 1.59, 0xd1ccbf, -0.11);
  }
  return true;
}

export function parsons(f, p) {
  const { w, h } = f;
  panelJoints(f, p);
  if (w < 28) return true;
  if (w < 53) {
    if (w > 35 && h > 46) for (let x = 9; x < w - 4; x += 10) inset(f, p, x, 6, 5.75, 5.94);
    return true;
  }
  const n = Math.round((w - 6) / 8.45),
    dx = (w - 6) / n;
  for (let j = 0; j < n; j++) {
    const x = 3 + dx * (j + 0.5);
    const tall = f.front && j > 2 && j <= 14;
    for (let i = tall ? 2 : 0; i < 4; i++) {
      if (f.front && i === 0 && j === n - 1) {
        inset(f, p, x, 0.32, 5.43, 10.87, 4);
        if (f.fine) p.box(x + 1.75, 3.45, 0.57, 0.17, 1.74, 0.46, anodized);
      } else inset(f, p, x, 4.69 + 11.69 * i, 4.98, 6.39);
    }
    if (tall) {
      glazing(f, p, x - 2.87, 1.68, 5.74, 21.33, 2, 4, 4);
      p.box(x + 3.19, 1.51, 0.56, 0.67, 21.76, 1.15, 0x958d7e);
      p.box(x, 1.34, 0.63, 7.1, 0.44, 1.36, concrete);
    }
  }
  return true;
}
