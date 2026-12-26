// Four small industrial sites along Brookline Street. A low 2018
// mesh and the 2021 roof records independently locate the loft.
import { iron, cement, sash, shutter, faces, near } from "./neighborhood-tech-detail.mjs";
export const brookline = {
  3903: {
    id: "710-2",
    name: "201 Brookline lofts",
    kind: "brick",
    tone: 0x985944,
    use: "residential",
    roof: 0x635d57,
    floors: 1,
    bearing: 218.76,
    frontWidth: 93,
    blank: true,
    peak: 27.1,
    sourceHeight: 27.1,
    sourcePeak: 16.588,
    sourceDate: "2018-04-12",
  },
  3981: {
    id: "700-48",
    name: "175 Brookline Street",
    kind: "concrete",
    tone: 0xbcbab1,
    use: "office",
    roof: 0x766d64,
    floors: 1,
    bearing: 128.8,
    frontWidth: 72,
    blank: true,
  },
  16571: {
    id: "700-45",
    name: "171 Brookline Street",
    kind: "wood",
    tone: 0x897667,
    use: "office",
    roof: 0x65554c,
    floors: 1,
    bearing: 127.8,
    frontWidth: 27.1,
    height: 13.1,
    peak: 16.1,
    sourceHeight: 38.4,
    blank: true,
  },
  3978: {
    id: "707-13",
    name: "168 and 170 Brookline",
    kind: "wood",
    tone: 0xc2a16a,
    use: "shop",
    roof: 0x6f6657,
    floors: 1,
    bearing: 308.1,
    frontWidth: 21.2,
    blank: true,
  },
};
const trim = 0xe3d8b5,
  moss = 0x436070,
  basalt = 0x362f2c;

// 700 high readings occupy x 60–84, z -69 to -41, clear of the light
// well. The walls start inside the City roof and tuck under its new cap.
function study(f, p, peak) {
  p.box(72, 15.19, -55, 23.83, peak - 15.38, 26.92, 0xb97e50);
  p.box(72, peak - 0.35, -55, 24.72, 0.35, 27.71, basalt);
  if (f.dist > (f.mobile ? 350 : 490)) return;
  for (const s of [-1, 1]) {
    for (const d of [-1, 1]) {
      p.glass(72 + s * 6.72, 17.52, -55 + d * 13.66, 5.2, 8.63, 1, 0.66, d === 1 ? 0 : Math.PI);
      p.glass(72 + s * 12.05, 17.52, -55 + d * 7.17, 7.74, 8.63, 1, 0.67, (s * Math.PI) / 2);
      if (!near(f)) continue;
      p.box(72 + s * 6.72, 17.32, -55 + d * 13.49, 5.72, 9.03, 0.19, basalt);
      p.box(72 + s * 11.95, 17.32, -55 + d * 7.17, 0.18, 9.03, 8.24, basalt);
      p.box(72 + s * 12.11, 17.51, -55 + d * 7.17, 0.15, 8.77, 0.26, basalt);
    }
    if (f.fine)
      for (let i = 0; i < 9; i++)
        p.box(72 + s * 11.97, 16.42, -57.96 + i * 0.73, 0.12, 10.32, 0.068, 0x865836);
  }
}

function loft(f, p, s) {
  const { w, h } = f;
  if (f.front) study(f, p, s.peak);
  if (f.dist > (f.mobile ? 350 : 490) || w < 17) return true;
  const long = faces(f, 128) && w > 90;
  const n = long ? 6 : Math.max(1, Math.round(w / 16.44)),
    pitch = w / n;
  const steel = 0x443839;
  p.box(w / 2, -0.8, 0.16, w, 2.92, 0.41, 0x8b7763);
  for (let i = 0; i < n; i++) {
    const x = pitch * (i + 0.5);
    if (f.front && i === 3) {
      p.box(x + 0.51, 0.21, 0.24, 9.29, 11.81, 0.5, 0x6d3c30);
      p.box(x + 0.52, 0.46, 0.51, 7.91, 10.84, 0.12, 0xa5987c);
      p.box(x + 0.52, 0.34, 0.61, 0.26, 10.94, 0.17, steel);
      p.box(x + 0.52, 11.89, 0.41, 10.28, 0.66, 0.95, cement);
      for (const sign of [-1, 1]) p.box(x + 0.52 + sign * 0.48, 3.19, 0.83, 0.21, 1.12, 0.14, steel);
      continue;
    }
    const width = pitch - (long ? 3.37 : 5.74);
    sash(f, p, x, 5.25, width, 6.74, 4, 3, steel, 1, 0.24);
    if (near(f)) {
      p.box(x, 4.89, 0.28, width + 0.39, 0.38, 0.81, 0x884936);
      p.box(x, 12.04, 0.14, width + 0.91, 0.51, 0.47, 0xaf9881);
      if (f.fine)
        for (let j = 0; j < 3; j++)
          p.box(x + pitch * 0.276 * j - pitch * 0.274, 3.12, 0.17, 0.32, 0.58, 0.36, 0xb69b83);
    }
    if (long) {
      p.box(x - pitch / 2, 0.44, 0.29, 1.4, 14.23, 0.73, 0x8c4c38);
      p.box(x - pitch / 2, 14.52, 0.27, 1.68, 0.34, 0.79, cement);
    }
  }
  p.box(w / 2, h - 0.36, 0.29, w, 0.38, 0.76, steel);
  if (long) p.box(w / 2, 12.72, 0.18, w, 0.35, 0.57, 0xab9787);
  return true;
}

function overhead(f, p) {
  const { w, h } = f;
  if (!f.front && w < 48) return true;
  p.box(w / 2, h - 0.42, 0.21, w, 0.48, 0.62, 0x6a665b);
  if (!f.front) return true;
  const gate = 37;
  const joints = [0, gate - 6.45, gate + 6.45, 47, 51.47, 54.55, 58.61, 61, 64.07, 66.37, 70.34, w];
  // Block-faced cladding: omit the courses crossing the jambs.
  if (f.fine)
    for (let j = 0; j < 31; j++) {
      const y = j * 0.51 + 0.47;
      const line = (i, k) =>
        p.box(
          (joints[i] + joints[k]) / 2,
          y,
          0.076,
          joints[k] - joints[i],
          0.13,
          0.165,
          j % 2 ? 0xa7a294 : 0xd6d3c8,
        );
      line(0, 1);
      if (y > 11.9) line(1, 2);
      if (y < 4 || y > 8.08) {
        line(2, 7);
        line(8, 11);
        if (y > 8) line(7, 8);
      } else {
        line(2, 3);
        line(4, 5);
        line(6, 7);
        line(8, 9);
        line(10, 11);
      }
    }
  p.box(gate, 0, 0.26, 13.27, 12.21, 0.35, iron);
  shutter(f, p, gate, 12.87, 11.8, 0x444445);
  p.box(gate, 12.65, 0.33, 1.84, 1.01, 0.83, iron);
  p.box(gate, 12.59, 0.82, 1.48, 0.61, 0.32, 0xd5c79e);
  for (const i of [3, 5, 9])
    sash(f, p, (joints[i] + joints[i + 1]) / 2, 4.2, joints[i + 1] - joints[i], 3.77, 1, 1, iron, 4, 0.37);
  p.box(62.5, 0.41, 0.21, 3.24, 7.65, 0.47, 0x472924);
  p.box(61.45, 3.33, 0.5, 0.21, 0.76, 0.18, 0xbab8a1);
  p.box(62.5, 0.07, 0.47, 3.85, 0.57, 0.93, cement);
  return true;
}

function cedar(f, p, s) {
  const { w } = f;
  if (f.front) {
    // A timber false front over the low workshop, against the height
    // of the ridge indicated by the central line of airborne returns.
    p.box(w / 2, 12.74, -0.03, w, s.peak - 12.74, 0.72, 0x887468);
    p.box(w / 2, s.peak - 0.29, 0.27, w + 1.21, 0.36, 1.31, 0xae9f89);
    p.form(
      [
        [0.32, 13.12, 0],
        [13.6, 15.29, 0],
        [14.4, 15.29, -58.9],
        [1.41, 13.12, -58.9],
      ],
      0,
      0x5d5149,
      "plan",
    );
    p.form(
      [
        [13.6, 15.29, 0],
        [26.91, 13.12, 0],
        [28.23, 13.12, -58.9],
        [14.4, 15.29, -58.9],
      ],
      0,
      0x665950,
      "plan",
    );
    p.form(
      [
        [1.41, 13.1, -58.9],
        [28.23, 13.1, -58.9],
        [14.4, 15.3, -58.9],
      ],
      0,
      0x7d6659,
    );
  }
  if (f.dist > (f.mobile ? 310 : 450)) return true;
  if (!f.front) {
    if (w < 20) return true;
    const n = Math.floor(w / 11.51);
    for (let j = 0; j < n; j++) sash(f, p, ((j + 0.5) * w) / n, 5.17, 4.85, 4.13, 1, 2, moss, 1);
    return true;
  }
  if (near(f))
    for (let i = 0; i < 17; i++) {
      const y = 0.82 + i * 0.874;
      p.box(w / 2, y, 0.26, w, 0.83, 0.23, [0x867164, 0x806859, 0x947f6c][i % 3]);
      if (f.fine) {
        p.box(w / 2, y + 0.74, 0.41, w, 0.09, 0.22, 0x5c4d42);
        for (let x = 0.25 + ((i * 0.553) % 0.67); x < w; x += 1.08)
          p.box(x, y + 0.05, 0.38, 0.039, 0.69, 0.062, 0x745f53);
      }
    }
  for (const [x, y, width, height] of [
    [5.84, 2.91, 3.54, 4.68],
    [13.29, 2.91, 3.54, 4.68],
    [13.29, 9.81, 3.41, 2.92],
  ]) {
    p.box(x, y - 0.32, 0.32, width + 0.84, height + 0.67, 0.63, moss);
    sash(f, p, x, y, width, height, 3, y > 9 ? 2 : 3, moss, 0, 0.74);
  }
  p.box(22.34, 0.56, 0.39, 4.62, 7.52, 0.7, moss);
  p.box(22.34, 0.72, 0.87, 3.69, 6.89, 0.13, 0xa7876a);
  p.box(21.17, 3.56, 1.04, 0.24, 0.35, 0.23, basalt);
  p.box(22.34, 0.06, 1.17, 6.71, 0.77, 2.55, cement);
  p.box(22.34, 0.04, 2.82, 6.72, 0.34, 1.11, cement);
  p.apron?.([
    [18.91, 2.88],
    [25.72, 2.88],
    [25.74, 7.97],
    [18.88, 7.97],
  ]);
  return true;
}

function shop(f, p) {
  const { w, h } = f;
  if (f.front) {
    p.box(w / 2, 1, 0.12, w, 1.96, 0.32, 0xab8851);
    p.box(w / 2, 11.31, 0.54, w + 1.1, 1.36, 1.48, 0xebe0c6);
    for (const x of [4.42, w - 4.42]) {
      sash(f, p, x, 3.13, 7.37, 6.23, 3, 3, trim, 5, 0.21);
      p.box(x, 2.89, 0.39, 8.27, 0.34, 0.91, trim);
      for (let j = 0; j < 3; j++) p.box(x + 2.49 * (j - 1), 1.22, 0.23, 2.11, 1.51, 0.15, 0xb9945f);
    }
    p.box(w / 2, 0.87, 0.14, 4.11, 9.14, 0.35, 0x67553c);
    sash(f, p, w / 2, 2.16, 2.82, 6.91, 2, 4, trim, 3, 0.49);
    for (const x of [8.48, w - 8.48]) p.box(x, 1.06, 0.31, 0.39, 9.73, 0.61, trim);
    p.box(w / 2, 0.28, 0.34, 4.88, 0.63, 0.73, 0x66513b);
  } else if (faces(f, 218) && w > 35) {
    p.box(w - 5.21, 0.12, 0.15, 4.12, 8.78, 0.37, trim);
    p.box(w - 5.21, 0.45, 0.43, 3.46, 7.9, 0.23, 0x59301f);
    sash(f, p, w - 5.21, 3.16, 1.69, 4.43, 1, 2, basalt, 3, 0.65);
    p.box(w - 5.21, 9.05, 0.74, 6.11, 0.57, 1.64, trim);
    f.tone = 0xc1bfb1;
  } else if (w > 18 && h > 14) {
    for (let j = 0; j < 2; j++) sash(f, p, ((j + 0.5) * w) / 2, 5.61, 4.8, 5.72, 2, 2, trim, 0);
  }
  return true;
}

export function onBrookline(f, p, s) {
  switch (f.row) {
    case 3903:
      return loft(f, p, s);
    case 3981:
      return overhead(f, p);
    case 16571:
      return cedar(f, p, s);
    case 3978:
      return shop(f, p);
  }
}
