// 8 Inman. No mesh. The low-pitched roof, inset square tower and round
// panels follow the building now on Inman, after the loss of the steeple.
// The original extrusion remains available in the Geometry view.
import { arched, archTrim, disk, rail } from "./district-stonework.mjs";
import { cornice } from "./district-frontage.mjs";
import { pivot } from "./neighborhood-joinery.mjs";
import { flight } from "./neighborhood-chapel.mjs";
import { doubleHung, watertable } from "./neighborhood-porch.mjs";

const trim = 0xf1eee6,
  chalk = 0xfdf9ea,
  siding = 0xe4e1d8,
  shade = 0xbdbbb1;
const timber = 0x704637,
  slate = 0x555355,
  iron = 0x2e3031,
  granite = 0xa5a298;

function rose(f, p, x) {
  const center = 26.78;
  arched(p, x, center, 0.153, 6.81, 6.78, 15.33, 0x2c343b);
  archTrim(p, x, center, 0.327, 6.81, 6.78, 0.571, trim);
  for (const s of [-1, 1]) p.box(x + s * 7.05, 15.05, 0.314, 0.528, 11.73, 0.719, trim);
  for (const i of [-1, 0, 1]) {
    const a = x + i * 4.36;
    p.glass(a, 15.81, 0.268, 4.025, 4.55, 4, 0.37);
    p.box(a - 2.113, 15.61, 0.319, 0.24, 5.16, 0.458, trim);
    if (f.fine) p.box(a, 15.83, 0.336, 0.091, 4.67, 0.126, iron);
  }
  p.box(x, 20.28, 0.34, 13.59, 0.43, 0.559, chalk);
  p.box(x, 15.01, 0.38, 14.99, 0.51, 0.938, trim);
  // Six smaller circles surrounding a foliated central light.
  disk(p, x, center, 0.34, 5.94, shade);
  disk(p, x, center, 0.36, 5.71, trim);
  for (let j = 0; j < 6; j++) {
    const t = ((j + 0.5) * Math.PI) / 3,
      a = x + 3.883 * Math.cos(t),
      b = center + 3.883 * Math.sin(t);
    disk(p, a, b, 0.395, 1.57, iron, 15);
    disk(p, a, b, 0.405, 1.32, [0x4a5864, 0x535b65, 0x404957][j % 3], 15);
    if (f.fine) rail(p, a, b - 1.27, a, b + 1.27, 0.416, 0.081, 0.124, iron);
    disk(p, x + 1.39 * Math.cos(t), center + 1.39 * Math.sin(t), 0.418, 0.93, 0x494452, 14);
  }
  disk(p, x, center, 0.424, 1.24, 0x493e37, 16);
  disk(p, x, center, 0.443, 0.84, 0x947764, 16);
}

function post(p, a, y, d, h, r) {
  p.box(a, y, d, r * 1.31, 0.88, r * 1.31, trim);
  p.column(a, y + 0.87, d, r, h - 2.29, chalk);
  for (const [v, b, rw, color] of [
    [0.82, 0.28, 1.25, shade],
    [1.1, 0.43, 1.19, trim],
    [h - 1.94, 0.28, 1.05, shade],
    [h - 1.66, 0.76, 1.2, trim],
    [h - 0.94, 0.68, 1.36, chalk],
  ])
    p.column(a, y + v, d, r * rw, b, color);
  p.box(a, y + h - 0.34, d, r * 1.47, 0.451, r * 1.47, trim);
}

function entrance(f, p, x) {
  p.box(x, 1.72, 0.173, 9.96, 8.69, 0.469, 0x2c2827);
  for (const s of [-1, 1]) {
    const a = x + s * 2.42;
    p.box(a, 1.84, 0.399, 4.78, 8.2, 0.19, timber);
    if (f.fine) {
      for (let j = 0; j < 3; j++)
        for (const side of [-1, 1]) {
          const c = a + side * 1.056;
          p.box(c, 2.17 + j * 2.57, 0.512, 1.85, 2.32, 0.138, 0x432a25);
          p.box(c, 2.27 + j * 2.57, 0.581, 1.58, 2.11, 0.135, timber);
        }
      p.box(x + s * 0.49, 4.49, 0.765, 0.18, 1.58, 0.22, 0xc2a579);
    }
    post(p, x + s * 5.72, 1.63, 0.767, 8.86, 0.713);
    rail(p, x, 14.68, x + s * 6.83, 11.37, 1.133, 0.57, 2.48, trim);
    rail(p, x, 14.1, x + s * 6.75, 10.96, 1.27, 0.18, 2.11, shade);
  }
  p.form(
    [
      [x - 6.76, 11.34],
      [x + 6.76, 11.34],
      [x, 14.61],
    ],
    1.08,
    siding,
  );
  p.box(x, 10.46, 0.945, 13.92, 1.03, 2.46, trim);
  p.box(x, 11.23, 0.97, 14.39, 0.336, 2.77, chalk);
  flight(f, p, x, 12.42, 1.83, 3.46, 2.18, 2, granite);
  p.apron(
    [
      [x - 6.44, 0.18],
      [x + 6.44, 0.18],
      [x + 6.44, 12.96],
      [x - 6.44, 12.96],
    ],
    0xb48b70,
  );
}

function steepleBase(f, p, x, peak) {
  const depth = -14.19,
    r = 9.29;
  p.box(x, 46.82, depth, 2 * r, 25.37, 2 * r, siding);
  p.box(x, 71.54, depth, 2 * r + 1.6, 1.08, 2 * r + 1.6, shade);
  p.box(x, 72.39, depth, 2 * r + 2.37, 0.431, 2 * r + 2.37, slate);
  for (const s of [-1, 1])
    for (const t of [-1, 1]) {
      const a = x + s * r,
        d = depth + t * r;
      p.box(a, 48.04, d, 0.921, 24.11, 0.921, trim);
      p.box(a, 72.26, d, 1.51, 0.93, 1.51, trim);
      for (const [i, j] of [
        [1, 1],
        [1, -1],
        [-1, -1],
        [-1, 1],
      ]) {
        const turn = i * j;
        p.form(
          [
            [a + i * 0.86, 73.13, d + j * 0.86],
            [a + i * turn * 0.86, 73.13, d - j * turn * 0.86],
            [a, peak, d],
          ],
          0,
          trim,
          turn > 0 ? "side" : "wall",
        );
      }
    }
  for (let j = 0; j < 4; j++) {
    const t = (j * Math.PI) / 2;
    const q = pivot(p, x + r * Math.sin(t), depth + r * Math.cos(t), t);
    disk(q, 0, 63.31, 0.119, 5.91, shade);
    disk(q, 0, 63.31, 0.196, 5.54, chalk);
    disk(q, 0, 63.31, 0.22, 5.22, 0xdad8ca);
    archTrim(q, 0, 63.31, 0.29, 6.41, 6.54, 0.56, trim);
    q.box(0, 70.11, 0.159, 18.49, 0.31, 0.65, trim);
    if (f.fine)
      for (let k = -6; k <= 6; k++) {
        q.box(k * 1.38, 70.41, 0.397, 0.49, 1.135, 1.04, chalk);
        q.box(k * 1.38, 72.77, 0.16, 0.113, 1.35, 0.152, 0x786f5e);
      }
    q.box(0, 74.09, 0.174, 18.52, 0.168, 0.211, 0x82745b);
  }
}
function roof(f, p, x, peak) {
  // The sanctuary extends ~99 ft from the two shoulders. A slightly
  // narrower gable stands over the portico at the start of the footprint.
  const ridge = 60.21;
  for (const side of [-1, 1]) {
    const a = x + side * 30.72,
      b = x + side * 28.02;
    p.form(
      [
        [a, 46.94, -11.62],
        [x, ridge, -11.62],
        [x + 1.25, ridge, -111.3],
        [b + 1.25, 46.94, -111.3],
      ],
      0,
      slate,
      "plan",
    );
    p.form(
      [
        [x, 46.92, -11.66],
        [a, 46.92, -11.66],
        [x, ridge, -11.66],
      ],
      0,
      siding,
    );
    p.form(
      [
        [x + 1.25, 46.92, -111.25],
        [b + 1.25, 46.92, -111.25],
        [x + 1.25, ridge, -111.25],
      ],
      0,
      siding,
    );
    rail(p, a, 46.81, x, ridge, -11.45, 0.89, 1.58, trim);
    const u = x + side * 19.08;
    p.form(
      [
        [u, 46.84, 1.09],
        [x, 54.92, 1.09],
        [x, 54.92, -16.89],
        [u, 46.84, -16.89],
      ],
      0,
      slate,
      "plan",
    );
    rail(p, u, 46.71, x, 54.91, 1.077, 1.07, 2.2, chalk);
    rail(p, u, 45.95, x, 54.19, 1.181, 0.29, 2.09, shade);
  }
  p.form(
    [
      [x - 18.78, 46.7],
      [x, 54.83],
      [x + 18.78, 46.7],
    ],
    0.77,
    siding,
  );
  steepleBase(f, p, x, peak);
}

function front(f, p, study) {
  const x = 11.51;
  roof(f, p, x, study.peak);
  for (const a of [x - 11.32, x + 11.32]) {
    p.box(a, 0.17, 0.692, 5.42, 9.56, 1.65, trim);
    p.box(a, 8.6, 0.712, 5.81, 1.19, 2.36, shade);
    post(p, a, 9.64, 1.087, 32.4, 3.41);
  }
  p.box(x, 41.99, -0.127, 37.58, 4.74, 4.97, siding);
  p.box(x, 41.64, 0.134, 38.47, 0.64, 5.65, trim);
  p.box(x, 45.43, 0.197, 38.09, 0.517, 5.41, shade);
  p.box(x, 45.79, 0.199, 38.84, 1.16, 6.12, chalk);
  if (f.fine) for (let j = -11; j <= 11; j++) p.box(x + j * 1.63, 45.23, 2.826, 0.691, 0.57, 0.539, trim);
  rose(f, p, x);
  entrance(f, p, x);
}

export function sanctuary(f, p, study) {
  if (f.row !== 14552) return false;
  const { w, h, bearing } = f;
  if (f.front) front(f, p, study);
  else {
    watertable(f, p, 8.03, trim, 0xaaa598);
    cornice(f, p, trim, 2.51);
    p.box(w / 2, h - 4.87, 0.145, w, 0.48, 0.874, trim);
    if (w < 10.5) {
      for (const a of [0.53, w - 0.54]) p.box(a, 8.31, 0.253, 0.982, h - 10.51, 0.683, trim);
      return true;
    }
    const n = Math.max(1, Math.floor(w / 11.87)),
      dx = w / n;
    for (let j = 0; j < n; j++) {
      const a = (j + 0.5) * dx;
      const width = Math.min(4.54, dx * 0.397),
        r = width / 2;
      if (bearing > 300 && bearing < 320) {
        p.box(a, 0.64, 0.197, 5.41, 7.12, 0.319, iron);
        p.box(a, 0.86, 0.367, 5.09, 6.75, 0.096, timber);
        p.box(a, 7.7, 0.366, 6.17, 0.438, 0.885, trim);
      } else doubleHung(f, p, a, 1.74, width * 0.86, 4.42, shade, iron);
      doubleHung(f, p, a, 12.17, width, 9.46, trim, shade);
      doubleHung(f, p, a, 25.01, width, 10.16, trim, shade);
      arched(p, a, 35.48, 0.19, r, r, 35.14, 0x444750);
      archTrim(p, a, 35.48, 0.24, r, r, 0.285, chalk);
      if (f.fine) {
        p.box(a, 35.29, 0.275, 0.111, r + 0.19, 0.17, shade);
        p.box(a, 9.75, 0.226, 1.44, 0.63, 0.32, trim);
        p.box(a, 10.32, 0.146, 0.361, 1.32, 0.49, trim);
      }
    }
  }
  return true;
}
