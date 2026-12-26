// Two former parish buildings on the same parcel. Keep the portico on
// the end wall of the church. Its address point is on a different wall.
import { faces, near, sash, iron, cement, portal } from "./neighborhood-tech-detail.mjs";

export const dana = {
  4133: {
    id: "692-10",
    name: "Dana Park Place, former church",
    kind: "brick",
    tone: 0x96513c,
    use: "residential",
    floors: 3,
    bearing: 128.42,
    frontWidth: 60.9,
    roof: 0x705044,
    upper: true,
    section: true,
    inset: 27,
    blank: true,
  },
  4174: {
    id: "692-5",
    name: "Dana Park Place, former school",
    kind: "brick",
    tone: 0x945744,
    use: "residential",
    floors: 3,
    bearing: 38.8,
    frontWidth: 132.8,
    roof: 0x755449,
    blank: true,
  },
  4219: {
    id: "692-1",
    name: "24 and 26 Corporal McTernan",
    kind: "stucco",
    tone: 0xd1c6ae,
    use: "residential",
    floors: 3,
    bearing: 38.9,
    frontWidth: 25.4,
    roof: 0x625043,
    blank: true,
    upper: true,
    inset: 11,
    section: true,
  },
};
const pale = 0xd2c2a4,
  sand = 0xbda886,
  red = 0x834937,
  bronze = 0x41332a;

function roundhead(p, x, y, r, d, color) {
  const arch = Array.from({ length: 21 }, (_, i) => [
    x + r * Math.cos(i * Math.PI * 0.05),
    y + r * Math.sin(i * Math.PI * 0.05),
  ]);
  p.form(arch, d, color);
}

function fluted(f, p, x) {
  const cut = 3.71,
    z = 2.32;
  p.box(x, cut, z, 4.46, 1.67, 4.42, sand);
  p.column(x, 5.38, z, 4.04, 0.65, pale);
  p.column(x, 6, z, 3.68, 38.02, pale);
  // The rebates follow the front half of the shaft. The round central
  // core still reads as a pillar from the park and at oblique angles.
  if (f.fine)
    for (let i = -5; i <= 5; i++) {
      const t = (i * Math.PI) / 12;
      p.box(x + 1.839 * Math.sin(t), 6.34, z + 1.839 * Math.cos(t), 0.13, 36.92, 0.074, sand, 0, t);
    }
  p.column(x, 43.76, z, 3.94, 0.66, sand);
  p.column(x, 44.37, z, 4.27, 1.04, pale);
  for (const s of [-1, 1]) {
    p.column(x + s * 1.39, 44.37, z + 0.86, 1.11, 1.41, sand);
    if (f.fine)
      for (const side of [-1, 1])
        p.box(x + s * 1.27 + side * 0.43, 44.02, z + 1.13, 0.31, 1.49, 0.52, pale, side * 0.51);
  }
  p.box(x, 45.77, z, 4.91, 0.7, 4.59, pale);
}

function portico(f, p) {
  const { w, h } = f,
    center = w * 0.5;
  // The City keeps a triangular brick tympanum. Match its crests, down
  // to the slight asymmetry in the measured ridge location.
  p.form(
    [
      [0.25, h - 0.14],
      [30.03, 68.71],
      [w - 0.21, h - 0.14],
    ],
    1.44,
    pale,
  );
  p.form(
    [
      [3.49, h + 0.21],
      [30.03, 67.24],
      [w - 3.41, h + 0.21],
    ],
    1.63,
    red,
  );
  for (const s of [-1, 1]) {
    const length = s < 0 ? 30.03 : w - 30.03,
      angle = Math.atan2(11.9, length);
    p.box(
      30.03 + (s * length) / 2,
      h + 5.63,
      0.76,
      Math.hypot(length, 11.9) + 1.48,
      0.61,
      2.78,
      pale,
      -s * angle,
    );
    if (near(f))
      for (let i = 1; i < 18; i++)
        p.box(
          30.03 + (s * length * i) / 18,
          67.58 - (i * 11.9) / 18,
          1.26,
          0.56,
          0.65,
          1.06,
          sand,
          -s * angle,
        );
  }
  p.box(center, h - 0.84, 1.12, w + 1.57, 0.96, 2.54, pale);
  p.box(center, h - 1.14, 0.79, w + 0.55, 0.32, 1.78, sand);
  if (near(f)) for (let x = 1.57; x < w; x += 1.72) p.box(x, h - 1.61, 0.84, 0.58, 0.55, 1.62, 0x8f583d);
  p.box(center, 3.61, 0.14, 40.06, 42.8, 0.41, 0x693527);
  p.box(center, 46.31, 1.77, 43.53, 3.45, 3.97, pale);
  p.box(center, 49.67, 1.98, 45.06, 0.64, 4.31, sand);
  p.box(center, 45.93, 1.88, 44.07, 0.59, 4.13, sand);
  p.box(center, 3.88, 0.53, 33.46, 12.42, 0.68, 0x3b2c27);
  for (const s of [-1, 0, 1]) {
    const x = center + s * 10.1;
    for (const u of [-1, 1]) {
      p.glass(x + u * 1.54, 4.14, 0.93, 2.82, 7.99, 3, 0.91);
      if (f.fine) p.box(x + u * 0.42, 7.05, 0.97, 0.11, 1.86, 0.18, sand);
    }
    sash(f, p, x, 12.37, 6.6, 3.44, 3, 1, bronze, 4, 1.02);
    for (let j = 0; j < 2; j++) sash(f, p, x, 20.93 + j * 12.34, 5.49, 8.17, 2, 3, bronze, 1, 0.64);
  }
  for (const s of [-1, 1]) {
    const x = center + s * 24.32;
    p.box(x, -0.81, 0.52, 12.31, 5.57, 1.19, sand);
    p.box(x, 4.61, 1.12, 12.83, 0.53, 2.54, pale);
    p.box(x, 5.14, 0.48, 10.57, 40.97, 1.12, red);
    p.box(x, 46.1, 0.59, 11.74, 4.17, 1.44, pale);
    p.box(x, 50.22, 1.14, 12.19, 0.45, 2.49, sand);
    p.box(x, 54.81, 0.62, 12.24, 0.41, 1.34, pale);
    p.box(x, 0, 0.91, 9.78, 3.49, 1.96, sand);
    if (f.fine) {
      for (let j = 0; j < 4; j++) p.box(x, 0.72 + j * 0.92, 1.91, 10.12, 0.05, 0.124, 0x98876b);
      for (let j = 0; j < 12; j++) p.box(x, 6.97 + j * 3.17, 1.043, 7.74, 0.058, 0.077, 0x78402f);
    }
    for (const d of [5.17, 15.47]) fluted(f, p, center + s * d);
  }
  const count = 7;
  for (let i = 0; i < count; i++)
    p.box(center, -0.84, 4.49 - 0.649 * i, 35.93, 1.01 + i * 0.597, 0.672, pale);
  for (const s of [-1, 0, 1]) {
    const x = center + s * 11.34;
    for (let i = 0; i < count; i++) p.column(x, 0.05 + i * 0.596, 4.49 - 0.649 * i, 0.134, 2.96, iron);
    if (f.fine)
      for (let i = 0; i <= 23; i++) p.box(x, 2.95 + i * 0.158, 4.49 - i * 0.169, 0.21, 0.213, 0.23, iron);
  }
  p.apron([
    [8, 0.03],
    [w - 8, 0.03],
    [w - 8, 5.63],
    [8, 5.63],
  ]);
  return true;
}

function arcade(f, p, x, w) {
  // Tall round opening in two registers with a thick cast panel.
  const r = w / 2;
  p.box(x, 9.61, 0.19, w + 0.7, 18.63, 0.51, 0x633221);
  roundhead(p, x, 28.19, r + 0.32, 0.42, 0x643421);
  roundhead(p, x, 28.19, r, 0.45, 0x342c28);
  sash(f, p, x, 10.17, w, 7.8, 2, 1, bronze, 1, 0.62);
  sash(f, p, x, 20.63, w, 7.61, 2, 1, bronze, 0, 0.64);
  p.box(x, 18.08, 0.54, w, 2.48, 0.39, 0x4d4944);
  p.box(x, 9.45, 0.43, w + 1.21, 0.42, 1.18, pale);
  if (!near(f)) return;
  for (let i = 1; i <= 14; i++) {
    const angle = (i * Math.PI) / 15;
    p.box(
      x + (r + 0.54) * Math.cos(angle),
      27.79 + (r + 0.54) * Math.sin(angle),
      0.35,
      0.68,
      0.77,
      0.52,
      0x894837,
      angle,
    );
  }
  for (let i = -1; i <= 1; i++) {
    const off = i * r * 0.41;
    p.box(x + off, 28.14, 0.57, 0.17, Math.sqrt(r * r - off * off), 0.25, 0x675b52);
  }
}

function phaseTwo(f, p) {
  const { w, h } = f;
  if (f.front) return portico(f, p);
  if (f.base) {
    if (w < 32) return true;
    if (h > 14) {
      p.box(w / 2, h - 0.69, 0.48, w, 0.71, 1.44, bronze);
      const count = 11,
        pitch = w / count;
      for (let i = 0; i < count; i++) {
        const x = pitch * (i + 0.5);
        sash(f, p, x, h - 8.8, pitch - 3.31, 6.21, 3, 1, bronze, 1);
        if (f.fine)
          for (let j = 0; j < 3; j++) p.box(x, h - 1.75, 0.47 + (j - 1) * 0.12, 0.54, 1.41, 0.83, red);
      }
    } else if (faces(f, 39)) {
      for (const x of [6.55, 19.48, 32.31]) sash(f, p, x, 1.53, 6.73, 7.28, 2, 2, bronze, 0);
    }
    return true;
  }
  if (w < 7) return true;
  if (h > 54) {
    p.box(w / 2, h - 0.62, 0.31, w + 0.76, 0.81, 1.56, bronze);
    const n = w > 40 ? 6 : 1;
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) * w) / n;
      sash(f, p, x, 7.12, 5.37, 9.33, 2, 2, bronze, 0);
      sash(f, p, x, 25.67, 5.37, 9.33, 2, 2, bronze, 0);
      sash(f, p, x, 46.94, 5.37, 6.66, 2, 1, bronze, 1);
    }
    return true;
  }
  p.box(w / 2, h - 0.44, 0.35, w + 0.27, 0.54, 1.11, 0x4a725e);
  p.box(w / 2, h - 1.79, 0.22, w, 0.36, 0.75, 0x7f392b);
  p.box(w / 2, -0.3, 0.13, w, 1.83, 0.44, sand);
  if (faces(f, 39) && h < 28 && w > 35) {
    portal(f, p, 20.16, 11.33, 11.19, bronze, "10");
    p.apron([
      [13, 0.31],
      [26, 0.31],
      [26, 7.92],
      [13, 7.92],
    ]);
    p.box(20.16, 11.41, 2.55, 14.72, 0.46, 5.62, 0x3a624d);
    for (const x of [5.95, 32.74])
      for (const y of [2.49, 15.73]) sash(f, p, x, y, 6.59, 6.74, 2, 1, bronze, 0);
    sash(f, p, 20.16, 15.73, 6.59, 6.74, 2, 1, bronze, 0);
  } else if (h > 36 && w > 23) {
    for (const x of [w * 0.274, w * 0.726]) {
      arcade(f, p, x, 7.55);
      sash(f, p, x, 2.41, 4.42, 3.1, 2, 1, bronze, 4);
    }
  } else {
    const count = Math.max(1, Math.floor(w / 7));
    for (let i = 0; i < count; i++)
      for (let y = 3.02; y < h - 7.2; y += 10.61)
        sash(f, p, (w * (0.5 + i)) / count, y, 3.73, 5.79, 1, 2, bronze, 0);
  }
  return true;
}

function entrance(f, p, x) {
  // Carved arch with voussoirs and a central keystone, facing the park.
  p.box(x, -0.67, 0.54, 15.02, 17.1, 1.21, pale);
  roundhead(p, x, 16.41, 7.51, 1.16, pale);
  roundhead(p, x, 16.41, 5.7, 1.23, 0x644135);
  roundhead(p, x, 16.41, 5.09, 1.31, 0x342f2c);
  for (let i = 0; i <= 14; i++) {
    const a = (i * Math.PI) / 14;
    const key = i === 7;
    p.box(
      x + 6.61 * Math.cos(a),
      15.74 + 6.61 * Math.sin(a),
      1.28,
      key ? 2.56 : 1.75,
      1.33,
      key ? 0.58 : 0.21,
      key ? pale : sand,
      a,
    );
  }
  p.box(x, 15.92, 0.91, 15.58, 0.56, 1.53, pale);
  p.box(x, 12.64, 0.79, 13.29, 0.82, 1.31, sand);
  portal(f, p, x, 8.79, 11.67, bronze, "20", 1.62);
  for (const s of [-1, 1]) {
    p.box(x + s * 5.23, 0, 1.13, 1.17, 12.68, 1.34, pale);
    p.box(x + s * 5.23, 11.97, 1.29, 1.73, 0.821, 1.42, sand);
    p.box(x + s * 5.23, -0.71, 1.12, 1.84, 2.81, 1.64, sand);
  }
  p.apron([
    [x - 7.74, 0.1],
    [x + 7.74, 0.1],
    [x + 7.74, 2.83],
    [x - 7.74, 2.83],
  ]);
}

function school(f, p) {
  const { w, h } = f;
  const high = h > 45,
    front = f.front;
  p.box(w / 2, -0.95, 0.17, w, 8.6, 0.59, 0xb8a991);
  p.box(w / 2, 7.6, 0.41, w, 0.62, 0.94, pale);
  p.box(w / 2, 21.99, 0.17, w, 0.57, 0.65, sand);
  p.box(w / 2, h - 0.84, 0.32, w + 0.43, 0.88, 1.36, pale);
  p.box(w / 2, h - 1.55, 0.31, w, 0.47, 0.83, sand);
  if (near(f))
    for (let x = 1.45; x < w - 0.91; x += 2.13) p.box(x, h - 2.09, 0.44, 0.61, 0.68, 1.02, 0xa58468);
  const light = (x) => {
    for (let k = 0; k < (high ? 4 : 3); k++) {
      const y = [1.33, 10.52, 25.34, 39.64][k],
        a = k === 0 ? 4.77 : 9.89;
      if (front && Math.abs(x - w / 2) < 8.13 && k < 2) continue;
      sash(f, p, x, y, 4.16, a, 1, k ? 3 : 1, 0x3c302b, 0, k ? 0.21 : 0.54);
      p.box(x, y - 0.41, 0.28, 4.64, 0.42, 0.86, sand);
      if (near(f) && k) {
        const z = y + a;
        p.form(
          [
            [x - 2.3, z],
            [x + 2.3, z],
            [x + 2.68, z + 0.84],
            [x - 2.68, z + 0.84],
          ],
          0.3,
          sand,
        );
        p.form(
          [
            [x - 0.48, z],
            [x + 0.48, z],
            [x + 0.71, z + 1.17],
            [x - 0.71, z + 1.17],
          ],
          0.43,
          pale,
        );
      }
    }
  };
  if (front) {
    entrance(f, p, w / 2);
    for (const s of [-1, 1]) {
      for (const d of [3.91, 11.43, 18.86, 26.37, 39.07, 46.49, 53.91, 61.33]) light(w / 2 + s * d);
      p.box(w / 2 + s * 32.7, 8.2, 0.47, 3.62, h - 9.53, 1.03, red);
      p.box(w / 2 + s * 32.7, 21.94, 0.79, 4.12, 0.59, 1.72, sand);
      if (near(f))
        for (let k = 0; k < 20; k++)
          p.box(w / 2 + s * 32.7, 8.54 + 2.08 * k, 0.67, k % 2 ? 3.64 : 4.61, 0.53, 1.27, 0xac7057);
    }
  } else {
    const n = Math.max(1, Math.floor(w / 9.92));
    for (let i = 0; i < n; i++) light((w / n) * (i + 0.5));
  }
  if (near(f))
    for (const s of [-1, 1]) {
      const x = w / 2 + s * (w / 2 - 0.71);
      for (let y = 8.25; y < h - 2.96; y += 2.64) p.box(x, y, 0.17, 1.73, 1.27, 0.57, sand);
    }
  return true;
}

function mcternan(f, p) {
  const { w, h } = f;
  const redwood = 0x5a3228;
  p.box(w / 2, h - 0.41, 0.39, w + 0.36, 0.52, 1.17, redwood);
  if (h < 13 && f.base === 0) {
    if (w < 7) return true;
    const x = w * 0.55;
    p.box(x, 0.28, 0.136, 3.89, 9.18, 0.39, redwood);
    p.glass(x, 3.74, 0.41, 2.51, 5.29, 3, 0.84);
    for (let i = 0; i < 4; i++) p.box(x, -0.61, 3.1 - i * 0.835, 5.92, 1.18 + i * 0.572, 0.88, 0xa7856a);
    roundhead(p, x, 9.36, 1.97, 0.41, redwood);
    p.column(0.69, -0.33, 1.73, 0.5, h - 0.23, redwood);
    p.box(0.69, 8.97, 1.74, 0.61, 3.88, 0.72, redwood);
    p.box(2.02, 10.47, 1.76, 0.22, 3.23, 0.29, redwood, -0.78);
    p.box(w / 2, h - 0.65, 0.87, w + 0.91, 0.69, 2.56, redwood);
    return true;
  }
  const n = Math.max(1, Math.round(w / (f.front ? 6 : 8.9)));
  for (let i = 0; i < n; i++) {
    const x = (w / n) * (i + 0.5);
    for (const y of f.base > 8 ? [f.base + 0.4, 22.88] : [3.32, 12.78, 22.88]) {
      if (y < f.base || y + 5.76 > f.base + h) continue;
      sash(f, p, x, y - f.base, Math.min(3.31, w / n - 1), 5.76, 1, 2, redwood, 0);
    }
  }
  return true;
}

export function onDana(f, p) {
  switch (f.row) {
    case 4133:
      return phaseTwo(f, p);
    case 4174:
      return school(f, p);
    case 4219:
      return mcternan(f, p);
  }
}
