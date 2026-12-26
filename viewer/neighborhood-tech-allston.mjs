// A shingled church and a Hamilton Street apartment house.
// The narrow chords on Hamilton retain the original municipal normals.
import { iron, sash, portal, near, faces } from "./neighborhood-tech-detail.mjs";

export const allston = {
  3819: {
    id: "713-33",
    name: "St. Augustine’s African Orthodox Church",
    bearing: 217.67,
    frontWidth: 23.6,
    kind: "wood",
    tone: 0x8e4136,
    floors: 1,
    use: "civic",
    roof: 0x595552,
    blank: true,
    upper: true,
    section: true,
    inset: 13,
  },
  4073: {
    id: "697-9",
    name: "209 Hamilton",
    bearing: 220.38,
    frontWidth: 14.9,
    kind: "brick",
    tone: 0x914638,
    floors: 4,
    use: "residential",
    roof: 0x645951,
    blank: true,
    minW: 2.23,
    groundInset: 5,
    upper: true,
    section: true,
    inset: 13,
  },
};
const dark = 0x362620,
  cedar = 0x9c4a37,
  sand = 0xceb58c,
  clay = 0x773526,
  beige = 0xe0d2b5;

function fan(p, x, y, r, ry, z, c) {
  const arc = Array.from({ length: 19 }, (_, i) => [
    x + r * Math.cos((Math.PI * i) / 18),
    y + ry * Math.sin((Math.PI * i) / 18),
  ]);
  p.form(arc, z, c);
}

function ramp(f, p) {
  const x = 27.64;
  p.box(x, -0.28, -0.71, 8.18, 2.94, 4.36, dark);
  p.box(x, 2.6, -0.63, 8.26, 0.22, 4.38, 0x775541);
  for (let i = 0; i < 4; i++) p.box(x, -0.31, 4.74 - i * 0.93, 6.97, 1.02 + i * 0.54, 0.97, 0x664839);
  p.apron([
    [23.26, 3.27],
    [31.91, 3.27],
    [31.91, 6.82],
    [23.26, 6.82],
  ]);
  const flat = (d, y, g) => p.box(d, y, g, 0.15, 3.09, 0.15, dark);
  for (const side of [-1, 1]) {
    const a = x + side * 3.51;
    p.box(a, 4.77, 2.88, Math.hypot(3.72, 2.1), 0.19, 0.21, dark, Math.atan2(2.1, 3.72), Math.PI / 2);
    for (let i = 0; i < 4; i++) flat(a, 0.72 + i * 0.54, 4.74 - i * 0.93);
  }
  p.box(24.08, 5.74, -0.42, 0.19, 0.19, 4.21, dark);
  for (let i = 0; i <= 7; i++) flat(24.08, 2.74, -2.36 + 0.526 * i);
  p.box(33.51, -0.23, -1.42, 4.88, 2.98, 5.94, dark);
  p.box(33.51, 2.69, -1.42, 5.11, 0.15, 6.16, 0x765643);
  p.box(33.49, 5.74, 1.38, 5.12, 0.19, 0.19, dark);
  p.box(35.93, 5.74, -1.45, 0.19, 0.19, 5.82, dark);
  for (let i = 0; i <= 11; i++) flat(35.93, 2.75, -4.28 + 0.512 * i);
  for (let i = 0; i <= 9; i++) flat(31.31 + 0.502 * i, 2.72, 1.41);
  // Two long handrails and a sloping timber deck beyond the entry.
  const length = 29.84;
  const elev = (t) => 2.84 - 2.45 * t;
  p.form(
    [
      [31.54, 2.84, -4.38],
      [35.96, 2.84, -4.38],
      [35.96, 0.39, -34.22],
      [31.54, 0.39, -34.22],
    ],
    0,
    0x675041,
    "plan",
  );
  for (const a of [31.57, 35.93]) {
    p.form(
      [
        [a, -0.33, -4.38],
        [a, elev(0), -4.38],
        [a, elev(1), -34.22],
        [a, -0.33, -34.22],
      ],
      0,
      dark,
      "side",
    );
    const n = f.fine ? 56 : 12;
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      flat(a, elev(t) - 0.02, -4.38 - length * t);
    }
    p.box(a, 4.6, -19.3, Math.hypot(length, 2.45), 0.18, 0.18, dark, Math.atan2(2.45, length), -Math.PI / 2);
  }
}

function artLight(f, p, x, y, w, h, tone) {
  sash(f, p, x, y, w, h, 2, 3, dark, 4);
  if (!near(f)) return;
  // Translucent colors in the borders suggest stained glass. There is
  // deliberately no image of the original pictorial or patterned glazing.
  for (const side of [-1, 1]) {
    p.box(x + side * (w / 2 - 0.27), y + 0.11, 0.31, 0.41, h - 0.21, 0.09, tone);
    p.box(x, y + h * 0.5 + side * (h / 2 - 0.28), 0.32, w - 0.16, 0.35, 0.085, tone);
  }
  if (f.fine)
    for (const s of [-1, 1]) {
      const y0 = y + h * 0.61;
      p.box(x + s * w * 0.21, y0, 0.34, w * 0.34, h * 0.21, 0.068, tone === 0x28666c ? 0x28626a : 0x6c6284);
      p.box(
        x + s * w * 0.21,
        y + h * 0.16,
        0.34,
        w * 0.34,
        h * 0.15,
        0.068,
        tone === 0x28666c ? 0x375c4b : 0xc3b3a2,
      );
    }
}

function saint(f, p) {
  const { w, h } = f;
  if (f.front) {
    p.box(w / 2, -0.33, 0.14, w, 1.24, 0.45, 0x6d5f54);
    for (const x of [4.35, 18.75]) artLight(f, p, x, 6.87, 3.91, 7.77, 0x28666c);
    artLight(f, p, 11.13, 1.46, 4.57, 8.51, 0x726278);
    artLight(f, p, 11.13, 16.86, 4.66, 7.87, 0x726278);
    fan(p, 11.13, 24.63, 2.72, 0.97, 0.27, dark);
    const cx = 11.13;
    p.form(
      [
        [7.44, 24.94],
        [8.36, 29.71],
        [8.36, 39.48],
        [13.94, 39.48],
        [13.94, 29.71],
        [14.92, 24.94],
      ],
      0.104,
      0x914338,
    );
    p.box(cx, 32.98, 0.13, 3.66, 5.52, 0.14, 0x241914);
    fan(p, cx, 38.47, 1.83, 2.59, 0.22, 0x241914);
    for (let j = 0; j < 8; j++) p.box(cx, 33.21 + j * 0.61, 0.25, 3.39, 0.15, 0.16, 0x3c2721);
    p.box(cx, 44.04, -0.36, 0.18, 3.96, 0.19, iron);
    p.box(cx, 46.36, -0.36, 2.07, 0.18, 0.19, iron);
    p.box(cx, 47.36, -0.36, 1.29, 0.14, 0.18, iron);
    p.box(cx, 45.13, -0.36, 1.78, 0.15, 0.19, iron, 0.36);
    if (f.fine) {
      for (let y = 25.81; y < 32.81; y += 0.52) p.box(cx, y, 0.16, 5.37, 0.084, 0.095, 0x7b322a);
      for (let j = 1; j < 12; j++) p.box(cx, 2 + j * 0.56, 0.42, 0.094, 0.093, 0.08, 0x906585);
    }
    ramp(f, p);
    return true;
  }
  if (f.base > 26) {
    if (f.fine) for (let y = 0.45; y < h - 0.29; y += 0.52) p.box(w / 2, y, 0.034, w, 0.084, 0.12, 0x733629);
    return true;
  }
  if (h < 12 && faces(f, 218)) {
    p.box(w / 2, 2.62, 0.11, 4.89, 5.41, 0.32, dark);
    fan(p, w / 2, 8.01, 2.44, 1.98, 0.25, dark);
    for (let x = w / 2 - 2.11; x < w / 2 + 2.12; x += 0.41) p.box(x, 2.8, 0.32, 0.292, 5.09, 0.138, 0x49322b);
    p.box(w / 2, 7.82, 0.29, 4.94, 0.33, 0.36, 0x2b231e);
    return true;
  }
  if (h < 12 && faces(f, 128)) {
    p.box(w / 2, 4.12, 0.11, 7.69, 3.46, 0.27, 0x452d24);
    fan(p, w / 2, 7.49, 3.86, 1.72, 0.26, dark);
    return true;
  }
  if (w < 10) return true;
  const n = w > 60 ? 6 : w > 25 ? 2 : 1;
  for (let i = 0; i < n; i++) {
    artLight(f, p, (w * (0.5 + i)) / n, 6.45, 4.69, 7.08, 0x624b4f);
  }
  p.box(w / 2, h - 0.36, 0.29, w, 0.44, 0.67, dark);
  return true;
}

function porch(f, p) {
  const { w, h } = f;
  p.box(w / 2, 0, 0.06, w, 12, 0.24, 0x4f3429);
  portal(f, p, w / 2, 7.52, 9.12, 0x3c2c25);
  for (const side of [-1, 1]) {
    const x = w / 2 + side * 5.44;
    p.box(x, 0.12, 0.24, 3.55, 9.34, 0.64, clay);
    p.box(x, -0.44, 0.39, 3.75, 1.93, 0.83, 0x58352c);
    for (let i = 0; i < 8; i++) p.box(x, 1.43 + i * 0.89, 0.41, 3.62, 0.69, 0.72, 0x944739);
    p.box(x, 8.68, 0.51, 4.14, 1.19, 1.12, 0x6c5746);
  }
  p.box(w / 2, 9.83, 0.3, w + 0.42, 1.33, 1.01, 0x554137);
  p.box(w / 2, 11.07, 0.47, w + 0.75, 0.74, 1.36, 0x674f3e);
  p.box(w / 2, h + 2.72, 0.02, w + 0.03, 0.39, 0.69, 0x6c5847);
  for (let i = 0; i <= 17; i++) {
    const x = 0.31 + (i * (w - 0.62)) / 17;
    p.column(x, h - 0.16, 0.14, 0.25, 2.94, 0x7c6654);
    if (f.fine) p.column(x, h + 0.46, 0.14, 0.53, 1.26, 0x6b5546);
  }
  return true;
}

function round(f, p) {
  const { w, h, base } = f;
  if (f.front) return porch(f, p);
  if (h < 15) {
    p.box(w / 2, 9.85, 0.41, w + 0.26, 1.96, 1.32, 0x654d3d);
    for (let i = 0; i < 10; i++) p.box(w / 2, 0.56 + i * 0.866, 0.09, w, 0.67, 0.39, i % 2 ? clay : 0x804033);
    return true;
  }
  const crown = base > 11;
  const side = !crown && w >= 7;
  const tiny = w < 5;
  const curved = w < 5 && f.bearing > 161 && !(faces(f, 310, 3) && f.X > 804);
  const opening =
    side ||
    !tiny ||
    faces(f, 220, 4) ||
    faces(f, 253, 4) ||
    faces(f, 288, 4) ||
    faces(f, 169, 5) ||
    faces(f, 321, 4) ||
    crown;
  if (crown || faces(f, 262, 3) || faces(f, 348, 3) || (faces(f, 310, 4) && w < 9)) {
    p.box(w / 2, 0, 0.055, w + 0.06, h - 0.42, 0.16, sand);
    if (near(f)) for (let y = 1.11; y < h - 2.21; y += 1.03) p.box(w / 2, y, 0.14, w, 0.058, 0.122, 0x867257);
  }
  const color = curved ? 0x84412f : clay;
  for (let y = 1.49; !crown && y < 11.68; y += 1.12) p.box(w / 2, y, 0.12, w + 0.04, 0.096, 0.25, color);
  for (const [top, height, d] of [
    [12.84, 0.51, 0.35],
    [35.71, 0.71, 0.44],
    [46.1, 2.17, 0.65],
  ]) {
    if (top <= base || top > base + h) continue;
    p.box(w / 2, top - base, 0.21, w + 0.41, height, d + 0.53, sand);
  }
  if (near(f)) {
    for (let x = 0.72; x < w; x += 1.71) p.box(x, h - 1.75, 0.74, 0.53, 1.27, 0.84, beige);
    p.box(w / 2, h - 0.37, 0.62, w + 1.21, 0.48, 1.67, beige);
  }
  if (!opening) return true;
  const count = Math.max(1, Math.round(w / 9.44)),
    pitch = w / count;
  for (let i = 0; i < count; i++)
    for (let k = crown ? 1 : 0; k < 4; k++) {
      const x = pitch * (i + 0.5),
        y = 4.11 + 10.95 * k - base;
      const d = Math.min(pitch - 0.31, 3.72);
      sash(f, p, x, y, d, 6.93, 1, 2, 0x433631, 0, 0.28);
      if (!near(f)) continue;
      p.box(x, y - 0.34, 0.31, d + 0.27, 0.35, 0.79, sand);
      if (k === 1 || k === 2) {
        const t = y + 6.92;
        p.form(
          [
            [x - d * 0.53, t],
            [x + d * 0.53, t],
            [x + d * 0.63, t + 0.92],
            [x - d * 0.63, t + 0.92],
          ],
          0.5,
          sand,
        );
        p.box(x, t + 0.07, 0.45, 0.46, 1.31, 0.37, beige);
      }
    }
  return true;
}

export function onAllston(f, p) {
  return f.row === 3819 ? saint(f, p) : round(f, p);
}
