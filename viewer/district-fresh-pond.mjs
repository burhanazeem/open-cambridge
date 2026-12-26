// The Fresh Pond storefronts are on three long, nearly coplanar walls.
// Fit the major store signs to the raised fascia above the shop windows.
// Leasing plans establish order, but bay divisions and trim are estimates.
import { shopRow } from "./district-shop.mjs";

const slate = 0x344044,
  green = 0x285547,
  red = 0x9c3428,
  steel = 0x566268,
  cream = 0xe4d5ba,
  gray = 0x9a9183,
  charcoal = 0x283036,
  blue = 0x324867;

function superstore(f, p, a, b, letters, tone, metal = charcoal) {
  const span = b - a,
    x = (a + b) / 2;
  const center = a + 0.49 * span;
  const n = Math.max(2, 2 * Math.round((span - 24) / 26)),
    wide = (span - 24) / n;
  const height = Math.min(17.4, f.h - 7.1);
  p.box(x, 0, 0.14, span, height, 0.31, metal);
  for (let i = 0; i < n; i++) {
    const left = i < n / 2 ? a + wide * i : b - wide * (n - i);
    const X = left + wide / 2;
    p.box(X, 0.16, 0.18, wide - 0.23, 0.83, 0.81, gray);
    for (let k = 0; k < 3; k++) {
      const u = X + ((k - 1) * wide) / 3;
      p.glass(u, 1.26, 0.35, wide / 3 - 0.2, 9.57, letters === "WHOLE FOODS MARKET" ? 2 : 6, 0.094);
      p.glass(u, 11.12, 0.35, wide / 3 - 0.23, height - 11.46, 4);
      if (f.fine) p.box(u - wide / 6, 1, 0.42, 0.145, height - 1.28, 0.24, metal);
    }
    p.box(X, 10.78, 0.44, wide, 0.37, 0.42, metal);
    p.box(left, 0.04, 0.68, 0.68, height, 1.34, steel);
  }
  p.box(x, 0, 0.53, 23.6, height, 1.21, steel);
  for (let i = 0; i < 6; i++) {
    const X = x + (i - 2.5) * 3.8;
    p.glass(X, 0.98, 1.19, 3.61, 8.81, 3, 0.129);
    p.glass(X, 10.19, 1.19, 3.61, height - 10.47, 4);
    p.box(X, 3.69, 1.32, 3.66, 0.19, 0.12, metal);
  }
  p.box(x, 11.96, 2.98, 25.75, 0.7, 6.12, tone);
  for (const d of [-1, 1]) p.box(x + d * 11.71, -0.19, 2.21, 0.75, 12.54, 0.87, cream);
  p.box(x, height, 0.32, span, 0.72, 1.27, cream);
  p.box(x, height + 0.71, 0.15, span - 0.35, 5.71, 0.53, tone);
  p.sign(
    center,
    height + 0.89,
    0.49,
    Math.min(span - 4, letters.length * 4.8),
    5.23,
    letters,
    null,
    0xfff2d9,
  );
}

function ribbon(f, p) {
  const { w, h, fine } = f;
  const n = 35,
    pitch = w / n;
  p.box(w * 0.5, 20, 0.18, w, h - 20, 0.44, steel);
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * pitch;
    for (const d of [-1, 1]) p.glass(x + d * pitch * 0.25, 23.4, 0.47, pitch * 0.5 - 0.19, h - 24.37, 5);
    p.box(i * pitch, 20, 0.62, 0.34, h - 20, 0.66, i % 5 === 0 ? gray : slate);
    if (fine || i % 2 === 0) p.box(x, 31.5, 0.55, pitch - 0.18, 0.18, 0.44, gray);
    if (i % 7 === 0) p.box(i * pitch + 0.58, 0.04, 0.93, 1.16, h - 0.14, 1.96, gray);
  }
  p.box(w / 2, 20.81, 0.66, w, 1.03, 1.58, steel);
}

export function mall(f, p) {
  const { w, h, bearing } = f;
  const front = bearing > 300 && bearing < 302;
  if (w < 5) return true;
  p.box(w / 2, h - 0.69, 0.23, w + 0.03, 0.67, 0.87, steel);
  if (!front) {
    // Closed service walls with loading doors, not display bays.
    if (w > 120 && bearing > 115 && bearing < 220) {
      for (let x = 26; x < w - 21; x += 63) {
        p.box(x, 0.09, 0.13, 13.36, 13.83, 0.27, slate);
        p.box(x, 0.28, 0.36, 11.83, 12.54, 0.31, gray);
        if (f.fine) for (let j = 0; j < 18; j++) p.box(x, 0.44 + j * 0.68, 0.56, 11.75, 0.11, 0.16, steel);
      }
    }
    return true;
  }
  if (w > 270 && h < 30 && w < 300) {
    superstore(f, p, 0, 125, "STAPLES", red);
    superstore(f, p, 125, 183, "CENTRAL ROCK", slate);
    superstore(f, p, 183, w, "PETSMART", blue);
  } else if (w > 270 && h > 38) {
    shopRow(f, p, 19.83, [
      [44, "CARTER’S", blue],
      [34, "TREK", charcoal],
      [53, "McDonald’s", red],
      [37, "", charcoal],
      [45, "Xfinity", slate],
      [64, "Mattress Firm", red],
    ]);
    ribbon(f, p);
  } else if (w > 340) {
    superstore(f, p, 0, 144, "TJ MAXX", red);
    superstore(f, p, 144, 234, "HomeGoods", 0x8b3935);
    superstore(f, p, 234, w, "WHOLE FOODS MARKET", green, green);
  } else if (w > 41 && h > 31) {
    p.box(w / 2, 0, 0.29, w, 23.3, 0.69, green);
    for (let j = 0; j < 8; j++) {
      const x = (w * (j + 0.5)) / 8;
      p.glass(x, 0.85, 0.71, w / 8 - 0.29, 9.51, j >= 2 && j <= 5 ? 3 : 2, 0.115);
      p.glass(x, 10.67, 0.71, w / 8 - 0.29, 9.53, 5);
    }
    p.box(w / 2, 12.38, 3.9, w, 1.14, 8.21, green);
    p.box(w / 2, 22.42, 0.44, w, 1.81, 1.04, cream);
    for (let k = 0; k < 6; k++) p.glass((w * (k + 0.5)) / 6, 24.9, 0.21, w / 6 - 0.76, 7.3, 5);
  } else if (w > 67) {
    superstore(f, p, 0, w, "CAMBRIDGE WINE & SPIRITS", 0x623934);
  } else if (w > 11) shopRow(f, p, 16.7, [[1, "", green]]);
  p.apron([
    [0, 0],
    [w, 0],
    [w, 8.5],
    [0, 8.5],
  ]);
  return true;
}

export function cinema(f, p) {
  const { w, h, fine } = f;
  if (w < 6) return true;
  p.box(w / 2, 0.14, 0.24, w, 1.23, 0.53, gray);
  p.box(w / 2, h - 0.81, 0.13, w, 0.86, 0.68, steel);
  if (!f.front) return true;
  p.apron([
    [0, 0],
    [w, 0],
    [w, 13],
    [0, 13],
  ]);
  for (let j = 0; j < 4; j++)
    p.box(w / 2, -0.89, (9.1 - j * 1.26) / 2, 63 - j, 1.54 + 0.41 * j, 9.1 - j * 1.26, 0xb6ac99);
  const n = 14,
    pitch = (w - 10) / n;
  p.box(w / 2, 1.15, 0.18, w - 9.7, 22, 0.47, charcoal);
  for (let i = 0; i < n; i++) {
    const x = 5 + (i + 0.5) * pitch,
      entry = i >= 4 && i <= 9;
    p.glass(x, 2.32, 0.47, pitch - 0.29, 9.32, entry ? 4 : 5);
    p.glass(x, 12.18, 0.47, pitch - 0.29, 10.2, 5);
    if (entry && fine) {
      p.box(x, 4.86, 0.56, pitch - 0.33, 0.22, 0.21, steel);
      p.box(x + (i % 2 ? -1 : 1) * (pitch / 2 - 0.47), 4.27, 0.77, 0.16, 1.78, 0.14, cream);
    }
    if (!entry && i % 3 !== 1) {
      // Original geometric posters, intentionally independent of listings.
      p.box(x, 3.34, 0.57, pitch - 0.68, 6.95, 0.44, cream);
      p.box(x, 3.56, 0.89, pitch - 1.06, 6.49, 0.22, i % 2 ? blue : 0x8a573c);
      p.form(
        [
          [x - 1.86, 4],
          [x + 1.87, 4],
          [x + 0.9, 9.51],
        ],
        1.02,
        i % 2 ? 0xf0b262 : 0x7da7af,
      );
    }
    p.box(x - pitch / 2, 1.89, 0.59, 0.25, 21.12, 0.41, slate);
  }
  p.box(w / 2, 12.06, 4.7, w - 6, 0.82, 10.1, gray);
  p.box(w / 2, 12.64, 9.58, w - 6, 1.99, 0.51, steel);
  p.box(w / 2, 14.54, 9.64, w - 6, 0.23, 0.49, red);
  p.sign(w / 2, 23.79, 0.26, 43, 4.94, "APPLE CINEMAS", null, 0xac312d);
  if (fine)
    for (let i = 0; i < 38; i++) p.box(4.8 + (i * (w - 9.6)) / 37, 11.94, 9.34, 0.22, 0.18, 0.24, 0xffdfaa);
  return true;
}

// The points at 199–215 sit on the southeast face. The shops from 227
// up turn around to face the parking aisle. Follow each step in the roof.
export function parkway(f, p, study) {
  const { row, w, h, bearing } = f;
  if (w < 4) return true;
  p.box(w * 0.5, h - 0.63, 0.13, w + 0.12, 0.64, 0.82, cream);
  if (Math.abs(bearing - study.bearing) > 2 || w < 15) return true;
  p.box(w * 0.5, h - 1.32, 0.13, w, 0.51, 0.59, gray);
  const fascia = Math.min(15.1, h - 4.3);
  const shops = f.front
    ? study.shops
    : row === 12226 && w > 65
      ? [[1, "CVS pharmacy", red]]
      : row === 12043 && w > 46
        ? [
            [22, "T-Mobile", charcoal],
            [28, "CHIPOTLE", 0x77312a],
          ]
        : row === 12191 && w > 32
          ? [[1, "BON ME", 0x754835]]
          : [];
  if (shops.length) {
    shopRow(f, p, fascia, shops, 0.92, w - 1.84);
    p.apron([
      [0, 0],
      [w, 0],
      [w, 8.75],
      [0, 8.75],
    ]);
    p.box(w * 0.5, fascia, 0.41, w, 0.66, 1.31, cream);
    if (w > 69)
      for (const s of [-1, 1]) {
        const x = w * 0.5 + s * 7.6;
        p.column(x, -0.32, 5.4, 0.58, 3.93, slate);
        p.column(x, 3.24, 5.4, 0.61, 0.17, cream);
      }
  }
  for (const d of [1.1, w - 1.1]) {
    p.box(d, 0.14, 0.41, 1.86, h - 1.54, 0.89, study.tone);
    p.box(d, 0.12, 0.46, 1.99, 1.75, 1.03, gray);
    p.box(d, h - 3, 0.48, 2.06, 0.49, 1.11, cream);
  }
  return true;
}
