// Original fastback illustration, in feet. The fleet builder takes forward
// as +z and flips it into Three's -Z when writing the vertex buffer.
import { fleetGeometry, PAINT_MARK as paint } from "./vehicles.js";

const dark = 0x14161b, lip = 0x2d3036, glass = 0x324854, trim = 0x70767d;
const led = 0xffefca, red = 0xb53428;
const axles = [-4.855, 4.855], radius = 1.14;

// A shared grid gives the paint and glass smooth normals between sections.
function skin(g, rows, color) {
  const points = [], indices = [], n = rows[0].length;
  for (const row of rows) for (const [x, y, z] of row) {
    const i = points.length / 3;
    points.push(x, y, -z);
    if (i >= n && i % n) indices.push(i - n - 1, i - n, i, i - n - 1, i, i - 1);
  }
  g.shell(points, indices, 1000, 1000, 1000, color);
}

// Rear to nose. Half width and shoulder height at each station.
const sections = [
  [-8.235, 1.55, 2.56], [-8.13, 2.37, 2.74], [-7.78, 2.89, 2.89],
  [-7.25, 3.08, 2.98], [-6.3, 3.19, 3.01], [-4.8, 3.26, 3.01],
  [-3.4, 3.2, 2.92], [-.4, 3.15, 2.8], [2.8, 3.17, 2.72],
  [4.7, 3.25, 2.67], [5.8, 3.23, 2.58], [6.75, 3.15, 2.41],
  [7.45, 2.94, 2.18], [7.91, 2.48, 1.99], [8.16, 1.75, 1.91], [8.235, .74, 1.89],
];

function station(z) {
  const i = Math.max(1, sections.findIndex(r => r[0] >= z));
  const [a, w, y] = sections[i - 1], [b, v, h] = sections[i];
  const t = (z - a) / (b - a);
  return [w + t * (v - w), y + t * (h - y)];
}

function body(g) {
  const strips = sections.map(([z]) => [z, .53]);
  for (const center of axles) {
    for (const side of [-1, 1]) strips.push([center + side * 1.27, .53]);
    for (let i = 0; i <= 16; i++) {
      const t = Math.PI * i / 16;
      strips.push([center + 1.24 * Math.cos(t), radius + 1.24 * Math.sin(t)]);
    }
  }
  strips.sort((a, b) => a[0] - b[0]);
  const rows = [];
  for (const [z, floor] of strips) {
    const d = Math.min(...axles.map(a => Math.abs(z - a)));
    if (floor < 1 && d <= 1.241) continue;
    const [w, h] = station(z), arch = floor > 1;
    const end = Math.sign(z) * Math.max(0, (Math.abs(z) - 6.3) / 1.935);
    const half = sign => [
      [sign * (w - (arch ? .01 : .22)), floor + .23 * Math.abs(end), z - .32 * end],
      [sign * (w - (arch ? .005 : .09)), floor + (h - floor) * .24, z - .1 * end],
      [sign * (w - .04), floor + (h - floor) * .58, z],
      [sign * w, h - .2, z],
      [sign * (w - .03), h - .05, z - .025 * end],
      [sign * (w - .14), h + .06, z - .046 * end],
      [sign * w * .75, h + .12, z - .082 * end],
    ];
    rows.push([...half(-1), [0, h + .165, z - .1 * end], ...half(1).reverse()]);
  }
  skin(g, rows, paint);
  for (const end of [rows[0], rows.at(-1)]) {
    skin(g, end.slice(0, 7).map((v, i) => [v, end.at(-1 - i)]), paint);
    g.face(paint, ...end.slice(6, 9));
  }
  skin(g, rows.map(row => {
    const [x, y, z] = row[0], w = Math.min(-x, 2.19);
    const bottom = .48 + Math.max(0, Math.abs(z) - 6.4) * .11;
    return [[x, y, z], [-w, bottom, z], [w, bottom, z], [-x, y, z]];
  }), dark);
  for (const s of [-1, 1]) {
    // Close the inner fenders behind the spinning tires.
    for (const z of axles) {
      g.box(2.19 * s, 1.48, z, .15, 1.98, 2.62, dark);
      const arch = [];
      for (let i = 0; i <= 16; i++) {
        const t = Math.PI * i / 16, at = z + 1.24 * Math.cos(t), y = radius + 1.24 * Math.sin(t);
        arch.push([[2.19 * s, y, at], [s * (station(at)[0] - .01), y, at]]);
      }
      skin(g, arch, dark);
    }
    g.box(2.84 * s, .55, 0, .5, .23, 6.98, lip);
    g.tube([3.035 * s, .7, -3.5], [3.055 * s, .76, 3.5], .039, trim);
    for (const z of [-3.03, .02, 3.12]) {
      const [w, h] = station(z);
      g.tube([s * (w - .071), 1.01, z - .08], [s * (w + .01), 2, z], .012, dark);
      g.tube([s * (w + .01), 2, z], [s * (w - .01), h, z + .03], .012, dark);
    }
    for (const z of [-2.5, .72]) {
      const [w, h] = station(z);
      g.box(s * w, h - .28, z, .052, .075, .57, trim);
    }
  }
}

// Side glass from the belt to the roof rail, then a continuous dark
// panorama from the sloping rear hatch over the roof to the windshield.
function canopy(g) {
  // z, lower edge, width there, rail height, rail width, roof crown
  const cuts = [
    [-6.94, 3.04, 2.69, 3.1, 2.35, 3.2],
    [-5.81, 3.08, 2.84, 3.34, 2.31, 3.53],
    [-4.7, 3.07, 2.89, 3.65, 2.34, 3.94],
    [-3.46, 3.03, 2.9, 4.02, 2.37, 4.32],
    [-2.17, 2.98, 2.92, 4.26, 2.42, 4.56],
    [-.8, 2.92, 2.93, 4.36, 2.47, 4.68],
    [.36, 2.87, 2.92, 4.34, 2.49, 4.65],
    [1.28, 2.83, 2.9, 4.16, 2.5, 4.42],
    [2.43, 2.82, 2.87, 3.64, 2.55, 3.87],
    [3.42, 2.78, 2.8, 3.07, 2.64, 3.23],
    [4.12, 2.73, 2.74, 2.78, 2.7, 2.83],
  ];
  const roof = cuts.map(([z, , , h, w, y]) =>
    [-1, -.93, -.78, -.44, 0, .44, .78, .93, 1].map(t => [t * w, y - (y - h) * t ** 4, z]));
  skin(g, roof, glass);
  for (const s of [-1, 1]) {
    const windows = cuts.map(([z, base, width, rail, top]) => [[s * width, base - .08, z], [s * top, rail, z]]);
    skin(g, windows.slice(2, -1), glass);
    for (let i = 1; i < cuts.length; i++) {
      const [a, b] = windows[i - 1], [c, d] = windows[i];
      if (i <= 2 || i === cuts.length - 1) g.face(paint, a, b, d, c);
      g.tube(a, c, .035, lip);
      g.tube(b, d, .068, paint);
      if (i === 3 || i === 6 || i === 9) g.tube(c, d, i === 6 ? .092 : .063, dark);
    }
    g.tube([2.78 * s, 3.04, 2.63], [3.28 * s, 3.1, 2.56], .095, lip);
    g.profile([[3.03, .2, .14, 2.55], [3.14, .39, .24, 2.55], [3.26, .32, .18, 2.56],
      [3.3, .12, .07, 2.58]], paint, 10, 3.18 * s);
    g.end(2.319, 3.23 * s, 3.16, .5, .116, trim);
  }
}

function wheel(g, s, z) {
  const start = g.count();
  const at = (x, r, a) => [s * x, radius + r * Math.cos(a), z + r * Math.sin(a)];
  const ring = (x, r) => Array.from({ length: 28 }, (_, i) => at(x, r, i * Math.PI / 14));
  const tire = [ring(2.29, 1.07), ring(2.37, radius), ring(3.08, radius), ring(3.16, 1.07), ring(3.17, .9)];
  g.cap(tire[0], dark);
  for (let i = 1; i < tire.length; i++) g.link(tire[i - 1], tire[i], i === 3 ? lip : dark);
  g.link(tire.at(-1), ring(3.18, .854), trim);
  g.link(ring(3.18, .854), ring(2.95, .854), lip);
  g.cap(ring(2.95, .854), dark);
  g.cap(ring(2.997, .69), 0x56575b);
  for (let i = 0; i < 10; i++) {
    const a = i * Math.PI / 5;
    const inner = at(3.187, .175, a), tip = at(3.18, .87, a + .26);
    g.face(0x363a41, inner, at(3.19, .21, a + .44), at(3.18, .87, a + .47), tip);
    g.face(0x92989e, inner, at(3.19, .18, a + .13), at(3.19, .87, a + .313), tip);
  }
  g.cap(ring(3.21, .215), lip);
  g.cap(ring(3.213, .109), trim);
  g.axles.push([start, g.count(), radius, -z]);
  g.box(s * 3.062, radius, z + .57, .096, .64, .21, 0xa02926);
}

export function plaidGeometry() {
  return fleetGeometry(g => {
    body(g);
    canopy(g);
    // Smooth closed nose, narrow lower intake and swept daytime lamps.
    g.end(-8.229, 0, 2.48, 3.1, .069, trim);
    for (const s of [-1, 1]) {
      const at = (x, y, z) => [s * x, y, z];
      const strip = (points, r, color) => {
        for (let i = 1; i < points.length; i++) g.tube(points[i - 1], points[i], r, color);
      };
      const intake = [at(0, .83, 8.077), at(1.63, .83, 8.026), at(2.31, .86, 7.883)];
      const top = [at(0, 1.21, 8.244), at(1.63, 1.21, 8.192), at(2.31, 1.13, 8.026)];
      for (let i = 1; i < top.length; i++) g.face(dark, intake[i - 1], intake[i], top[i], top[i - 1]);
      strip([at(0, .73, 8.074), at(1.56, .73, 8.017), at(2.39, .75, 7.893), at(2.74, .76, 7.553)], .056, lip);
      const eye = [at(1.53, 1.88, 8.196), at(1.8, 1.93, 8.126), at(2.39, 2.031, 7.963),
        at(2.78, 2.192, 7.664), at(2.975, 2.33, 7.367)];
      const low = [at(1.55, 1.745, 8.21), at(1.87, 1.69, 8.177), at(2.43, 1.718, 7.979),
        at(2.821, 2.01, 7.663), at(3.006, 2.211, 7.364)];
      for (let i = 1; i < eye.length; i++) g.face(0x46566a, eye[i - 1], eye[i], low[i], low[i - 1]);
      strip(eye, .05, led);
      strip(low.slice(2), .036, led);
      g.tube(at(1.91, 1.819, 8.167), at(2.27, 1.893, 8.059), .049, led);
      strip([at(1.52, 2.48, -8.232), at(2.33, 2.59, -8.152), at(2.75, 2.635, -7.957),
        at(2.94, 2.66, -7.752), at(3.12, 2.69, -7.19)], .084, red);
      strip([at(2.05, 2.27, -8.201), at(2.38, 2.29, -8.144), at(2.84, 2.414, -7.89)], .05, red);
      strip([at(0, 2.85, -8.111), at(1.55, 2.84, -8.091), at(2.65, 2.94, -7.91)], .064, lip);
      strip([at(0, .94, -8.151), at(1.67, .94, -8.135), at(2.75, 1.09, -7.83)], .08, lip);
      for (const x of [.31, .95, 1.59]) g.box(x * s, .78, -7.992, .095, .25, .27, dark);
      for (const z of axles) wheel(g, s, z);
    }
  });
}
