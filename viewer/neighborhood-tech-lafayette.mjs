// Main Street at Lafayette Square. The adjoining Baptist church and
// clapboard house share a street line, with a narrow court between them.
import { near, sash, portal, shutter, faces, cement, iron } from "./neighborhood-tech-detail.mjs";
const house = (id, name, tone, kind, floors, bearing, fields = {}) => ({
  id,
  name,
  tone,
  kind,
  floors,
  bearing,
  use: "residential",
  blank: true,
  roof: 0x756f66,
  ...fields,
});
const pewter = 0xc5c5bf,
  ivory = 0xe0ded2,
  cream = 0xd5cdb6,
  slate = 0x393e45,
  red = 0x9b5645;
export const lafayette = {
  14122: house("650-1", "882 Main Street", 0xb8b4aa, "wood", 3, 8.3, { frontWidth: 6.6 }),
  14120: house("650-4", "Union Baptist Church", 0xd6d7d2, "wood", 2, 4.6, {
    frontWidth: 31.7,
    use: "civic",
    upper: true,
    section: true,
    roof: 0x4a5052,
  }),
  14118: house("650-3", "State Street warehouse", 0xd0d1ca, "metal", 5, 4.7, {
    upper: true,
    section: true,
    use: "office",
  }),
  14117: house("650-5", "844 Main Street", 0xc1b391, "concrete", 2, 5.7, { frontWidth: 91, use: "shop" }),
  17805: house("650-6", "Cambridge Brands", 0xcac9c0, "concrete", 5, 5.6, {
    frontWidth: 134.2,
    use: "lab",
    roof: 0x959593,
  }),
  14107: house("650-7", "Main Street Apartments", 0x994f3e, "brick", 4, 5.7, {
    frontWidth: 16.7,
    upper: true,
    section: true,
  }),
};

function bands(f, p, y, period, count, color, depth = 0.21) {
  for (let j = 0; j < count; j++) p.box(f.w / 2, y + period * j, depth, f.w + 0.059, 0.061, 0.058, color);
}
function gable(p, x, y, w, h, z, base, cap) {
  p.form(
    [
      [x - w / 2, y],
      [x + w / 2, y],
      [x, y + h],
    ],
    z,
    base,
  );
  for (const side of [-1, 1]) {
    const a = x + side * (w / 2 + 0.22);
    p.form(
      [
        [x, y + h],
        [a, y - 0.11],
        [a, y + 0.24],
        [x, y + h + 0.38],
      ],
      z + 0.11,
      cap,
    );
  }
}

// A two-centred pointed head. Keep coloured glass, stone and leading
// together in the pickable ornament pass, independent of shop windows.
function lancet(f, p, x, y, w, h, z, shade, leading = false) {
  const rise = Math.min(w * 0.91, h * 0.54);
  const shoulder = y + h - rise;
  const widthAt = (t) => w * 0.5 * Math.max(0, Math.cos(Math.asin(0.68 * t)) - 0.734 * t ** 1.79);
  const pts = (b) => {
    const out = [
      [x - w / 2 - b, y - b],
      [x + w / 2 + b, y - b],
      [x + w / 2 + b, shoulder],
    ];
    for (let i = 1; i < 12; i++) {
      const t = (6 - Math.abs(i - 6)) / 6;
      out.push([x + Math.sign(6 - i) * (widthAt(t) + b * (1 - t)), shoulder + (rise + b) * t]);
    }
    out.push([x - w / 2 - b, shoulder]);
    return out;
  };
  p.form(pts(0.26), z, slate);
  p.form(pts(0), z + 0.043, shade);
  p.box(x, y - 0.33, z - 0.08, w + 0.88, 0.28, 0.6, 0xaba99e);
  if (!leading || !near(f)) return;
  const n = w > 7 ? 6 : 2;
  const bars = 0x454c50;
  for (let i = 1; i < n; i++) {
    const factor = (2 * i) / n - 1;
    const high = h - rise * (1 - Math.sqrt(1 - Math.abs(factor)));
    p.box(x + w * factor * 0.5, y, z + 0.13, 0.08, high, 0.08, bars);
  }
  const levels = w > 7 ? 4 : 3;
  for (let i = 1; i < levels; i++) {
    const high = (h * i) / levels;
    const t = Math.max(0, (high - h + rise) / rise);
    p.box(x, y + high, z + 0.18, 2 * widthAt(t), 0.074, 0.12, bars);
  }
}

function porch(f, p) {
  const x = 18.52;
  const timber = 0xac763e,
    tan = 0x78502c;
  // Four corbelled pinnacles, set forward of the brick skin. The door
  // is offset towards the tower, as in the municipal address point.
  p.box(x, 0.27, 0.55, 18.12, 11.57, 0.93, 0x864b42);
  for (const side of [-1, 1]) {
    const a = x + side * 5.87;
    lancet(f, p, a, 3.74, 2.08, 6.23, 1.14, 0x5f584d, true);
    for (const dx of [3.74, 8.03]) {
      const X = x + side * dx;
      p.box(X, 0.18, 1.09, 1.26, 14.66, 2.09, 0x944f41);
      p.box(X, 14.54, 1.12, 1.39, 0.29, 2.18, slate);
      p.box(X, 14.83, 1.17, 1.19, 0.46, 2.01, slate);
      for (const e of [-1, 1]) {
        p.form(
          [
            [X - 0.76, 15.25, 1.1 + e * 1.02],
            [X + 0.76, 15.25, 1.1 + e * 1.02],
            [X, 17.11, 1.1],
          ],
          0,
          slate,
        );
        p.form(
          [
            [X + e * 0.76, 15.25, 0.08],
            [X + e * 0.76, 15.25, 2.12],
            [X, 17.11, 1.1],
          ],
          0,
          slate,
          "side",
        );
      }
    }
    const c = x + side * 1.56;
    p.box(c, 1.83, 1.22, 3.07, 7.09, 0.32, timber);
    p.box(c, 2.48, 1.41, 2.43, 4.51, 0.15, tan);
    p.box(c, 2.64, 1.53, 2.11, 4.17, 0.16, timber);
    gable(p, c, 7.39, 2.39, 1.03, 1.49, timber, tan);
    p.box(x + side * 0.34, 4.52, 1.72, 0.18, 0.39, 0.56, iron);
    p.box(x + side * 3.62, 8.45, 3.12, 0.18, 1.76, 4.33, 0x4b4237);
  }
  p.box(x, 9.67, 3.21, 9.44, 0.34, 5.57, slate);
  for (const sign of [-1, 1]) {
    const front = [
      [x + sign * 4.72, 10, 5.89],
      [x, 12.14, 5.89],
      [x, 12.14, 0.57],
      [x + sign * 4.72, 10, 0.57],
    ];
    p.form(front, 0, slate, "plan");
  }
  gable(p, x, 9.86, 9.4, 2.22, 5.93, timber, slate);
  for (let i = 0; i < 3; i++) {
    const h = 1.82 - 0.57 * i;
    p.box(x, -0.28, 1.98 + 1.05 * i, 7.6, h + 0.28, 1.13, 0x817d73);
    p.box(x, h - 0.17, 1.98 + 1.05 * i, 7.76, 0.193, 1.22, cement);
  }
  p.apron?.([
    [x - 5, 3.28],
    [x + 5, 3.28],
    [x + 5, 8.4],
    [x - 5, 8.4],
  ]);
}

function baptist(f, p) {
  const { front, w, h, base } = f;
  const bell = w < 13;
  const curb = 0xa6a6a0;
  const darkPane = 0x464952,
    leaded = 0x75818a;
  if (base > 40) {
    p.box(w / 2, h - 0.62, 0.29, w + 0.7, 0.74, 0.8, curb);
    return true;
  }
  const height = 13.46;
  p.box(w / 2, -0.18, 0.11, w, height + 0.18, 0.29, red);
  p.box(w / 2, height - 0.29, 0.18, w, 0.38, 0.49, 0x86483e);
  if (f.fine) {
    bands(f, p, height + 0.41, 0.73, Math.floor((h - height - 0.64) / 0.73), 0xb8bcba, 0.076);
    bands(f, p, 0.45, 0.35, 37, 0xab715f, 0.263);
    if (front)
      for (let y = 43.07; y < 52.1; y += 0.73) {
        const a = Math.max(0, (y - 43.15) * 1.346),
          b = Math.min(w, w - (y - 49.5) * 1.38);
        p.box((a + b) / 2, y, 0.076, b - a, 0.057, 0.059, 0xbdc0ba);
      }
  }
  for (const x of [0.26, w - 0.26]) {
    p.box(x, height, 0.23, 0.45, h - height, 0.5, ivory);
    p.box(x, 0.05, 0.27, 0.55, height, 0.56, 0x874136);
  }
  if (bell) {
    for (const sign of [-1, 1]) {
      const x = w / 2 + sign * 2.01;
      lancet(f, p, x, 25.16, 2.81, 15.64, 0.36, darkPane);
      if (f.fine) p.box(x, 25.26, 0.52, 0.18, 12.45, 0.19, 0x656965);
    }
    lancet(f, p, w / 2, 15.58, 2.44, 6.38, 0.37, 0x52505a);
    for (const y of [22.9, 23.76, h - 1.18, h - 0.57])
      p.box(w / 2, y, 0.43, w + 0.93, 0.53, 1.13, y > 50 ? slate : ivory);
    for (const x of [1.1, w - 1.1]) p.box(x, 13.36, 0.29, 0.94, 10.88, 0.65, ivory);
    return true;
  }
  if (front) {
    // The 2010 mesh has a truncated gable. Fit the lancets to its
    // outline, without extending the earlier historical spire.
    porch(f, p);
    lancet(f, p, 4.51, 19.45, 4.81, 13.63, 0.37, 0x717279, true);
    for (const x of [8.29, 28.9]) {
      p.box(x, height, 0.41, 1.39, 22.24, 0.84, ivory);
      p.box(x, 34.7, 0.61, 1.76, 0.62, 1.24, curb);
    }
    for (let j = -2; j <= 2; j++) lancet(f, p, 18.59 + j * 2.97, 17.8, 1.85, 6.88, 0.47, darkPane);
    lancet(f, p, 18.59, 28.26, 12.89, 15.82, 0.49, leaded, true);
    p.box(18.59, 26.88, 0.33, 15.62, 0.4, 0.77, curb);
    const profile = [
      [0, 43.16],
      [12.3, 52.44],
      [27.7, 52.44],
      [31.7, 49.5],
    ];
    for (let i = 1; i < profile.length; i++) {
      const [a, b] = profile[i - 1],
        [c, d] = profile[i];
      p.form(
        [
          [a, b],
          [c, d],
          [c, d - 0.76],
          [a, b - 0.76],
        ],
        0.84,
        curb,
      );
      p.form(
        [
          [a, b],
          [c, d],
          [c, d - 0.25],
          [a, b - 0.25],
        ],
        0.87,
        slate,
      );
    }
  } else {
    p.box(w / 2, h - 0.83, 0.31, w + 0.21, 0.89, 0.83, ivory);
    const n = Math.max(3, Math.round(w / 10.8)),
      dx = (w - 2.84) / n;
    for (let i = 0; i < n; i++) {
      const x = 1.42 + dx * (i + 0.5);
      lancet(f, p, x, 17.58, Math.min(4.53, dx * 0.47), 15.69, 0.24, 0x777978, true);
      sash(f, p, x, 5.89, Math.min(3.56, dx * 0.44), 6.41, 1, 2, curb, 4, 0.42);
    }
  }
  return true;
}

function porchRail(f, p, x, y, w, z) {
  p.box(x, y + 2.91, z, w, 0.22, 0.28, slate);
  p.box(x, y + 0.22, z, w, 0.18, 0.19, slate);
  const n = f.fine ? Math.round(w / 0.49) : Math.round(w / 1.44);
  if (near(f))
    for (let i = 0; i <= n; i++) p.box(x + w * (i / n - 0.5), y + 0.32, z, 0.082, 2.69, 0.116, slate);
}

function siding(f, p) {
  const { w, h, front } = f;
  const street = faces(f, 1, 44) || faces(f, 326);
  p.box(w / 2, h - 0.47, 0.51, w + 0.45, 0.48, 1.12, ivory);
  p.box(w / 2, h - 1.28, 0.24, w + 0.26, 0.95, 0.68, cream);
  p.box(w / 2, 0.03, 0.09, w, 2.11, 0.21, 0x979487);
  if (near(f) && street) {
    const n = Math.round(w / 0.82);
    for (let i = 0; i < n; i++) p.box(((i + 0.5) * w) / n, h - 1.61, 0.32, 0.28, 0.53, 0.53, ivory);
  }
  if (f.fine) bands(f, p, 2.68, 0.62, 48, 0xadaaa2, 0.05);
  const span = faces(f, 274) && w > 33;
  const edge = 0xe9e6dd;
  const trim = 0x443c39;
  const frame = (x, y) => {
    p.box(x, y - 0.39, 0.17, 3.54, 6.6, 0.38, edge);
    sash(f, p, x, y, 2.81, 5.84, 1, 2, trim, 0, 0.49);
    p.box(x, y - 0.56, 0.34, 3.82, 0.29, 0.87, cream);
  };
  if (span) {
    // The historic survey puts the western elevation on one long line.
    // Stacked porches occupy the Main end of that run after renovation.
    const width = 19.04,
      x = width / 2 + 0.37;
    for (const u of [1.14, 9.72, 18.42]) p.box(u, 0.12, 4.22, 0.58, h - 0.19, 0.59, ivory);
    for (let i = 0; i < 3; i++) {
      const y = 2.53 + 10.1 * i;
      p.box(x, y - 0.73, 2.21, width, 0.73, 4.72, ivory);
      p.box(x, y - 0.88, 2.26, width, 0.18, 4.52, 0xbb9063);
      porchRail(f, p, x, y, width, 4.24);
      p.box(x + 2.6, y, 0.29, 3.34, 7.43, 0.63, 0x735335);
      frame(x - 3.5, y + 1.07);
      frame(30.81, y + 1.69);
    }
    p.box(x, h - 0.71, 2.2, width + 0.61, 0.76, 5.13, ivory);
    return true;
  }
  const n = street || w < 14 ? 1 : Math.round(w / 12);
  for (const i of [0, 1, 2]) {
    const y = 4.01 + i * 10.02;
    if (front && !i) {
      p.box(w / 2, 2.28, 0.27, w - 0.28, 8.46, 0.57, 0x5f4635);
      p.box(w / 2, 2.37, 0.58, 3.18, 7.31, 0.32, 0x94724b);
      p.glass(w / 2, 5.38, 0.767, 2.43, 3.56, 3, 0.14);
      for (let j = 0; j < 4; j++) p.box(w / 2, -0.39, 1.34 + j * 0.97, w, 2.74 - j * 0.59, 1.02, cement);
      p.apron?.([
        [0, 4.33],
        [w, 4.33],
        [w, 11],
        [0, 11],
      ]);
    } else for (let j = 0; j < n; j++) frame((w * (j + 0.5)) / n, y);
  }
  for (const side of [-1, 1]) p.box(w / 2 + side * (w / 2 - 0.18), 2.14, 0.18, 0.36, h - 3.2, 0.39, ivory);
  if (street) for (const y of [2.01, 11.55, 21.66]) p.box(w / 2, y, 0.21, w + 0.14, 0.54, 0.61, ivory);
  return true;
}

// The taller storage block is largely opaque. Its short north face
// has a slight setback, explicitly present in the City solid.
function storage(f, p) {
  const { w, h, base, front } = f;
  const gray = 0x999991;
  p.box(w / 2, h - 0.28, 0.19, w, 0.46, 0.53, frosting);
  if (!base) {
    p.box(w / 2, -0.46, 0.13, w, 14.23, 0.32, 0x908478);
    p.box(w / 2, 13.58, 0.16, w, 0.56, 0.44, 0x79746d);
  }
  const top = base ? 0 : 14.21;
  if (f.fine) {
    const n = Math.floor(w / 1.29);
    for (let i = 0; i < n; i++)
      p.box((w * (i + 0.5)) / n, top, 0.078, 0.064, h - top - 0.24, 0.119, 0xa2a49d);
  }
  for (let y = base ? 2.7 : 27; y < h - 2; y += 13.38) p.box(w / 2, y, 0.24, w, 0.12, 0.5, gray);
  if (front) {
    shutter(f, p, 12.3, 15.8, 12.35, 0xd4d4cc);
    p.box(w * 0.63, 0.27, 0.33, 11.14, 9.2, 0.27, 0xb7a79a);
    p.box(w * 0.83, 0.19, 0.29, 3.78, 7.95, 0.26, 0x736c62);
    p.box(w * 0.83, 0.27, 0.42, 3.39, 7.47, 0.14, 0x928679);
    p.box(w * 0.83 + 0.9, 3.18, 0.53, 0.08, 0.83, 0.15, 0x504f48);
    for (let j = 0; j < 5; j++) p.box(w * 0.62, 10.16 + j * 0.28, 0.33, 3.21, 0.19, 0.31, 0x716660);
    if (near(f))
      for (let j = 0; j < 14; j++) p.box(w * 0.63, 0.68 + j * 0.63, 0.49, 11.16, 0.068, 0.12, 0xa28e80);
  }
  const n = Math.round(w / 42);
  if (w > 74 && !faces(f, 185)) return true;
  for (let i = 0; i < n; i++) {
    const x = (w * (0.63 + i)) / n;
    const floors = base ? 2 : front ? 1 : 4;
    for (let j = 0; j < floors; j++) sash(f, p, x, top + 4.33 + j * 13.45, 4.64, 5.31, 1, 1, gray, 4, 0.26);
  }
  return true;
}

const frosting = 0xc6c8c2;

// A blade on an exposed steel frame. Lettering uses plain type.
function blade(f, p, x) {
  const rust = 0xa54132;
  const border = 0x433e3a;
  const high = 6.02;
  const reach = 5.42;
  p.box(x, 10.23, 2.68, 0.73, 30.21, 5.04, border);
  for (let i = 0; i < 5; i++) {
    const y = 10.32 + high * i;
    const text = "LUAHU"[i];
    for (const side of [-1, 1]) {
      const a = x + 0.41 * side;
      p.sign(a, y + 0.36, 2.74, 4.76, high - 0.49, text, 0xe9dfce, 0x222625, (side * Math.PI) / 2);
      p.box(a, y + 0.09, 2.74, 0.13, 0.38, reach, rust);
    }
  }
  if (near(f)) {
    for (const z of [0.52, 2.73, 5.17]) p.box(x, 25.11, z, 0.21, 15.57, 0.22, iron);
    for (let j = 0; j < 6; j++) p.box(x, 18 + j * 3.88, 0.48, 7.33, 0.19, 0.31, iron);
    for (const a of [x - 3.5, x + 3.5]) {
      p.box(a, 15.36, 0.38, 0.18, 24.86, 0.26, iron);
      for (let j = 0; j < 5; j++) p.box(a, 18.04 + j * 4.11, 1.54, 0.18, 0.23, 3.09, iron);
    }
  }
}

function store(f, p) {
  const { w, h, front } = f;
  if (w < 13) return true;
  const redline = 0xb43924;
  p.box(w / 2, h - 0.53, 0.34, w, 0.59, 0.77, 0x5d5854);
  if (!front) {
    const n = Math.round(w / 20.77);
    if (n < 1) return true;
    p.box(w / 2, 14.15, 0.18, w, 0.41, 0.53, 0x845447);
    p.box(w / 2, 1, 0.13, w, 1.32, 0.32, 0x805a45);
    for (let i = 0; i < n; i++) {
      const x = (w * (i + 0.5)) / n;
      if (h > 27) sash(f, p, x, 17.35, (w / n) * 0.77, 8.41, 6, 3, iron, 4);
      if ((i === 1 || i === 4) && faces(f, 186)) shutter(f, p, x, Math.min((w / n) * 0.79, 13.92), 12.07);
      else p.box(x, 1.57, 0.08, (w / n) * 0.77, 10.61, 0.19, 0xac9675);
    }
    return true;
  }
  const n = 6,
    dx = w / n;
  // The narrow vertical sign stands in front of the cream parapet.
  const center = dx * 3;
  p.box(w / 2, 14.04, 0.19, w, 2.73, 0.41, redline);
  for (const x of [w * 0.25, w * 0.75]) {
    p.sign(x, 20.46, 0.27, w * 0.31, 4.86, x < w / 2 ? "U-HAUL" : "U-STORE", null, 0x343634);
    if (near(f)) {
      const point = (i, j) => [x + ((i / 18 - 0.5) * w) / 2, 17.72 + 0.49 * Math.sin(i * 1.18) + j];
      for (let i = 0; i < 18; i++)
        p.form([point(i, 0), point(i + 1, 0), point(i + 1, 1.25), point(i, 1.25)], 0.23, redline);
    }
  }
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * dx;
    const open = i === 1 || i === 3;
    p.box(x - dx / 2 + 0.21, 0.18, 0.39, 0.94, 16.42, 0.87, frosting);
    if (open) portal(f, p, x, dx - 1.16, 13.76, graphite, "844");
    else sash(f, p, x, 0.71, dx - 1.03, 12.9, 3, 1, graphite, i ? 4 : 1);
    p.box(x, 0.26, 0.24, dx - 0.84, 0.45, 0.49, 0x96765c);
    p.box(x, 10.15, 0.34, dx - 1, 0.36, 0.71, graphite);
  }
  blade(f, p, center);
  return true;
}

const graphite = 0x373b3c;

// Closely tiled translucent factory lights with occasional operable
// rectangular panes. Foreground sill and pier depth reads from Main.
function factory(f, p) {
  const { w, h, front } = f;
  const blue = 0x28497b;
  if (h < 20 || w < 16) return true;
  const n = front ? 7 : Math.max(1, Math.round(w / 19.03));
  const dx = (w - 2.4) / n;
  p.box(w / 2, 0.13, 0.19, w, 1.58, 0.42, 0xb8b1a5);
  p.box(w / 2, h - 1.18, 0.43, w, 0.96, 0.95, frosting);
  p.box(w / 2, h - 0.22, 0.72, w + 0.88, 0.38, 1.59, 0xbabcb9);
  const steel = 0x939a9c;
  const dy = (h - 2.68) / 5;
  for (let j = 0; j < n; j++) {
    const x = 1.2 + dx * (j + 0.5),
      b = dx - 1.74;
    p.box(x - dx / 2, 0.22, 0.37, 1.47, h - 1.13, 0.86, frosting);
    for (let i = 0; i < 5; i++) {
      const y = 2.34 + i * dy;
      if (i === 0 && front && j < 2) {
        if (!j) portal(f, p, 8.41, 7.26, 9.86, 0x4b4944, "810", 0.95);
        else shutter(f, p, x, dx - 0.82, 10.88, 0xa9a9a5);
        continue;
      }
      const open = (i === 4 && front && j >= 2 && j < 6) || (i === 3 && j % 4 === 2);
      if (open) {
        sash(f, p, x, y + 1.34, b, 6.12, 6, 2, 0x878f91, 1);
        p.box(x, y + 1.27, 0.25, b, 0.17, 0.5, steel);
      } else {
        const height = 7.11;
        p.box(x, y + 0.71, 0.17, b, height, 0.23, (j + i) % 3 === 1 ? 0xa0a6a5 : 0xa5acac);
        if (f.fine) {
          const rows = 4;
          for (let k = 1; k < rows; k++)
            p.box(x, y + 0.79 + (k * height) / rows, 0.32, b, 0.082, 0.1, 0x858f93);
          for (let k = 1; k < 8; k++)
            p.box(x + b * (k / 8 - 0.5), y + 0.68, 0.34, 0.094, height, 0.1, k === 4 ? 0xc0c4bf : 0x8d9494);
        }
        if (i >= 2 && (j + 3 * i) % 5 === 1) {
          p.box(x + b * 0.21, y + 3.06, 0.41, 2.74, 2.12, 0.32, 0xc2c2ba);
          p.box(x + b * 0.21, y + 3.29, 0.61, 2.31, 1.71, 0.23, 0x585c5b);
        }
      }
      p.box(x, y + 0.32, 0.24, b + 0.73, 0.24, 0.58, 0xb0b2af);
    }
  }
  if (front) {
    const end = 2 * dx + 1.62;
    p.form(
      [
        [0.49, 12.81, 0.05],
        [end, 12.81, 0.05],
        [end, 11.21, 4.98],
        [0.49, 11.21, 4.98],
      ],
      0,
      blue,
      "plan",
    );
    p.box(end * 0.5, 10.71, 4.96, end, 0.59, 0.19, 0x253f67);
    for (const x of [0.52, end])
      p.form(
        [
          [x, 12.81, 0.03],
          [x, 10.76, 0.03],
          [x, 10.76, 5.02],
          [x, 11.23, 5.02],
        ],
        0,
        blue,
        "side",
      );
  } else if (faces(f, 276)) {
    const n = w > 60 ? 4 : 2;
    for (let i = 0; i < n; i++) {
      const x = (w * (0.52 + i)) / n;
      p.column(x, 1, 0.84, 0.46, h - 2.49, 0x949995);
      if (near(f)) for (let y = 4.38; y < h; y += 12.5) p.box(x, y, 0.51, 0.65, 0.23, 1.33, 0x808481);
    }
  }
  return true;
}

function flats(f, p) {
  const { w, h, base } = f;
  if (h < 20) return true;
  const roof = 0x493535;
  const cap = 0x784135;
  const frame = 0x3c3334;
  const street = faces(f, 6, 62);
  const main = street && w > 14;
  const floors = base ? 3 : 4;
  const dy = (h - 2.21) / floors;
  const mansard = h - dy - 0.74;
  p.box(w / 2, mansard, 0.13, w + 0.19, h - mansard, 0.33, roof);
  p.box(w / 2, mansard - 0.47, 0.37, w + 0.24, 0.55, 0.83, cap);
  p.box(w / 2, h - 0.57, 0.32, w + 0.21, 0.63, 0.72, 0x623d33);
  if (!base) p.box(w / 2, 0.08, 0.17, w, 1.27, 0.44, 0x84766a);
  if (near(f)) {
    const n = Math.round(w / 0.71);
    for (let i = 0; i < n; i++) p.box((w * (i + 0.51)) / n, mansard - 0.96, 0.42, 0.41, 0.59, 0.71, 0x784435);
  }
  const count = street ? (main ? 2 : 1) : Math.max(1, Math.round(w / 8.43));
  const dx = w / count;
  for (let k = 0; k < count; k++) {
    const x = dx * (k + 0.5);
    const b = Math.min(3.83, dx - 0.65);
    for (let i = 0; i < floors; i++) {
      const y = 3.73 + i * dy;
      if (main && !i) {
        // Paired openings set back between the six faceted window bays.
        if (k) {
          portal(
            f,
            p,
            x,
            Math.min(6.16, dx - 0.83),
            10.2,
            frame,
            String(f.X > 4100 ? 784 : f.X > 4060 ? 790 : 796),
            0.91,
          );
        } else sash(f, p, x, 4.03, b, 5.77, 1, 2, frame, 0);
        continue;
      }
      const height = dy * 0.524;
      const upper = i === floors - 1;
      const z = upper ? 0.69 : 0.34;
      sash(f, p, x, y, b, height, 1, 2, frame, 0, z);
      p.box(x, y - 0.42, z - 0.22, b + 0.48, 0.41, 0.52, upper ? 0x4b3836 : 0x91513c);
      if (near(f)) {
        p.box(x, y + height + 0.12, z - 0.11, b + 0.63, 0.54, 0.57, upper ? 0x443334 : cap);
        for (const side of [-1, 1]) p.box(x + side * (b / 2 + 0.16), y, z - 0.14, 0.25, height, 0.36, frame);
      }
    }
  }
  if (main) {
    p.form(
      [
        [0.26, 12.13, 0.32],
        [w - 0.26, 12.13, 0.32],
        [w - 0.26, 10.14, 5.74],
        [0.26, 10.14, 5.74],
      ],
      0,
      0x744039,
      "plan",
    );
    p.box(w / 2, 9.82, 5.71, w - 0.42, 0.43, 0.25, 0x643b34);
    if (f.fine)
      for (let y = 0; y < 6; y++)
        p.box(w / 2, 10.15 + y * 0.342, 5.74 - y * 0.93, w - 0.48, 0.09, 0.18, 0x63312c);
    p.apron?.([
      [1.07, 0],
      [w - 1, 0],
      [w - 1, 8],
      [1.07, 8],
    ]);
  }
  return true;
}

export function onLafayette(f, p) {
  switch (f.row) {
    case 14122:
      return siding(f, p);
    case 14120:
      return baptist(f, p);
    case 14118:
      return storage(f, p);
    case 14117:
      return store(f, p);
    case 17805:
      return factory(f, p);
    case 14107:
      return flats(f, p);
    default:
      return false;
  }
}
