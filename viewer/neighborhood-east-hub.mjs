// The c.1907 factory and the new transportation hub share one City row.
// The outer roof edges give the actual curve of the lower glass pavilion.
import {
  coal,
  iron,
  ink,
  zinc,
  nickel,
  sand,
  oxblood,
  fired,
  brass,
  site,
  door,
  factorySash,
  facing,
  ground,
  metalBand,
  paving,
  ribbon,
} from "./neighborhood-east-joinery.mjs";

export const maple = site(
  "607-2",
  "90 Binney · Maple Syrup Building and Mobility Hub",
  "brick",
  0x934c39,
  3,
  99.56,
  "civic",
  {
    frontWidth: 91.8,
    upper: true,
    section: true,
    seams: true,
    minW: 1.55,
    roof: 0x575c5d,
    mobilityHub: true,
  },
);

function soffit(f, p) {
  // The high building's Second Street wall points toward Binney.
  // Sort the low roof nodes from the party wall east to the corner.
  const nodes = new Map();
  for (const tri of f.roof)
    for (const [x, y, h] of tri) {
      const u = (x - f.X) * f.u + (y - f.Y) * f.v,
        v = (x - f.X) * f.v - (y - f.Y) * f.u;
      if (Math.abs(h - 18.185) < 0.1 && u > 120) nodes.set(x + "/" + y, [u, v]);
    }
  const rim = [...nodes.values()].sort((a, b) => a[1] - b[1]);
  if (rim.length < 6) return;
  // Keep fascia and underside continuous between adjacent facets, with
  // a deeper shelter at the double doors. The apparent slope is inferred.
  const edge = rim.map(([x, z]) => {
    const t = (z - rim[0][1]) / (rim.at(-1)[1] - rim[0][1]);
    return [x + 3.2 + 3.7 * Math.sin(Math.PI * t), 15.33 + 0.89 * t, z - 0.92];
  });
  for (let j = 1; j < rim.length; j++) {
    const [x, z] = rim[j - 1],
      [u, v] = rim[j];
    const a = edge[j - 1],
      b = edge[j];
    const strip = (lo, hi, tone, shift = 0) => {
      const point = ([r, y, d], off) => [r + shift, y + off, d];
      p.form([point(a, lo), point(b, lo), point(b, hi), point(a, hi)], 0, tone, "side");
    };
    p.form([[x - 0.5, 15.67, z], a, b, [u - 0.5, 15.67, v]], 0, 0x5d5348, "plan");
    p.form(
      [
        [x, 18.21, z],
        [a[0], a[1] + 1.67, a[2]],
        [b[0], b[1] + 1.67, b[2]],
        [u, 18.21, v],
      ],
      0,
      0x4e6351,
      "plan",
    );
    strip(0, 1.67, coal);
    strip(0.08, 0.14, nickel, 0.018);
    strip(1.58, 1.79, iron, 0.014);
    if (f.fine) strip(0.29, 0.38, ink, 0.012);
  }
  for (const i of [0, rim.length - 1]) {
    const [x, z] = rim[i],
      [X, Y, Z] = edge[i];
    p.form(
      [
        [x - 0.5, 15.67, z],
        [X, Y, Z],
        [X, Y + 1.67, Z],
        [x, 18.21, z],
      ],
      0,
      iron,
    );
  }
  const a = 127.17,
    z = -19.04,
    turn = Math.PI / 2 + 0.2;
  // Address type, posts and the blue kiosk sit within the canopy outline.
  p.box(a + 0.67, 11.31, z, 14.06, 3.76, 0.24, coal, 0, turn);
  p.sign(a + 0.803, 11.51, z, 13.65, 3.19, "90 BINNEY", null, 0xfdf1d6, turn);
  for (const d of [-29.69, -12.74, 2.45]) {
    const u = d > 0 ? 137.78 : d < -20 ? 126.26 : 129.43;
    const base = ground(f, u, d) - 0.32;
    p.column(u, base, d, 0.32, 15.77 - base, 0x64655d);
    p.column(u, base, d, 0.51, 0.89, zinc);
  }
  p.apron([
    [127, -35.7],
    [156.6, -35.7],
    [162, 4.38],
    [142, 4.38],
    [135, -2],
    [132, -10],
    [131.47, -13.14],
    [130.38, -21.34],
    [126.94, -21.34],
  ]);
  // Slatted seats at either end of the forecourt, keeping the central
  // swath between the kiosk and the double doors clear.
  for (const [u, d] of [
    [145.25, -32.4],
    [149.44, 0.08],
  ]) {
    const b = ground(f, u, d) - 0.09;
    for (const v of [-3, 3]) p.box(u + v, b - 0.22, d, 0.24, 1.62, 1.72, iron);
    p.box(u, b + 1.19, d, 8.05, 0.19, 1.19, coal);
    for (let j = -3; j <= 3; j++)
      p.box(u, b + 1.36, d + j * 0.271, 8.53, 0.115, 0.218, j % 2 ? 0xad7247 : 0xb47e54);
  }
  const base = ground(f, 130.65, -9.55);
  p.box(130.65, base - 0.1, -9.55, 2.05, 5.78, 0.91, 0x226289, 0, turn);
  p.box(131.14, base + 3.3, -9.65, 1.46, 1.82, 0.09, ink, 0, turn);
  p.box(131.21, base + 3.79, -9.66, 1.13, 0.72, 0.06, 0x9cd5db, 0, turn);
}

const panels = [0xeabd49, 0x32788f, 0x56857a, 0xb33530, 0xcb6c4a, 0xb9b0a5, 0x6c4154];
function lobby(f, p) {
  const { w, h } = f;
  f.kind = "metal";
  f.tone = 0x303d45;
  const n = Math.max(1, Math.round(w / 5.17)),
    span = w / n;
  const doors = f.bearing > 353.7 && f.bearing < 359.9 && w < 5 && f.X > 8634;
  const base = ground(f, w / 2);
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * span;
    p.box(x - span * 0.5, base - 0.51, 0.2, 0.15, 16.58, 0.45, iron);
    if (doors) {
      door(f, p, x, Math.min(4, span - 0.21), 8.76, iron, 0.49);
      p.glass(x, base + 9.1, 0.19, span - 0.18, 5.87, 1);
    } else {
      p.glass(x, base + 0.26, 0.19, span - 0.18, 14.74, 1);
      p.box(x, base - 0.51, 0.2, span, 0.78, 0.38, zinc);
      if (f.fine) {
        // An original arrangement of suspended slivers suggests color
        // behind the glazing. The site's artwork is not reproduced.
        for (let j = 0; j < 5; j++) {
          const s = Math.abs(Math.floor(f.X * 17) + i * 4 + j),
            dx = x + (j - 2) * span * 0.163;
          const r = 0.78 + Math.cos(s * 1.33) * 0.44;
          const y = 9.37 + Math.cos(s * 0.43) * 1.58;
          p.form(
            [
              [dx - 0.12, y],
              [dx + 0.24, y + r],
              [dx + 0.12, y + 1.81 * r],
              [dx - 0.22, y + r],
            ],
            0.208,
            panels[s % panels.length],
          );
        }
      }
    }
  }
  metalBand(p, w, base + 8.93, 0.17, 0.49, iron);
  metalBand(p, w, 15.34, h - 15.34, 0.63, coal);
  if (facing(f, 99, 3) && w > 30) {
    p.box(w / 2, 15.11, 1.23, w, 1.94, 2.84, coal);
    p.box(w / 2, 15.24, 2.656, w, 0.095, 0.11, nickel);
  }
  return true;
}

export function mobility(f, p) {
  const { w, h, base, fine } = f;
  if (h < 19) return lobby(f, p);
  if (f.front && f.roof && Math.abs(w - 91.8) < 0.2) soffit(f, p);
  if (w < 7) return true;
  const floors = base ? 2 : 3;
  const n = intervalCount(w),
    pitch = w / n;
  const y = base ? 0.19 : 4.85,
    rise = (h - y - 2.06) / floors;
  if (!base) metalBand(p, w, -0.1, 0.91, 0.36, graniteCap);
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * pitch,
      opening = Math.min(5.46, pitch * 0.66);
    const entry = !base && f.front && i === 1;
    for (let k = 0; k < floors; k++) {
      if (!k && entry) {
        door(f, p, x, Math.min(6.08, pitch - 0.95), 9.1, coal);
        p.box(x, 10.48, 2.18, pitch - 0.5, 0.48, 4.83, coal);
        if (fine)
          for (const a of [-1, 1])
            p.box(x + a * 2.46, 11.83, 2.17, 4.53, 0.097, 0.093, iron, 0.54, Math.PI / 2);
        paving(p, x, 7.98, 9.37);
      } else {
        factorySash(f, p, x, y + rise * k + 0.73, opening, rise - 0.99 - 2.54, 3, coal, fired, 0.55);
      }
    }
    if (!base && !entry) {
      p.glass(x, 1.17, 0.115, opening * 0.92, 2.39, 4);
      if (fine)
        for (let j = -1; j <= 1; j++) p.box(x + opening * j * 0.23, 1.14, 0.17, 0.135, 2.46, 0.17, coal);
    }
  }
  for (const [y, t, d, c] of [
    [h - 2.54, 0.28, 0.5, oxblood],
    [h - 1.31, 0.62, 0.83, fired],
    [h - 0.69, 0.52, 1.04, oxblood],
    [h - 0.17, 0.27, 1.29, sand],
  ])
    metalBand(p, w, y, t, d, c);
  if (fine) for (let x = 0.41; x < w - 0.3; x += 1.13) p.box(x, h - 1.83, 0.23, 0.58, 0.55, 0.74, 0xa15237);
  for (const x of [0.51, w - 0.51]) p.box(x, 0, 0.093, 0.94, h - 0.87, 0.41, oxblood);
  return true;
}
const graniteCap = 0x78695d;
function intervalCount(w) {
  return Math.max(1, Math.round(w / 8.18));
}
