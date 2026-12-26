// First Street at Thorndike. The two structures opposite one another have
// very different screens. Follow the terrace and the deep reveals already
// present in the solids. Dimensions in feet from the left corner of a face.
import { sash } from "./district-frontage.mjs";

const steel = 0x343d45,
  slate = 0x626567,
  light = 0xd2c9b9,
  dark = 0x23252b,
  terra = 0xbf6441,
  returns = 0x873f30,
  clay = 0xa9573e,
  ivory = 0xe5e2d7;

// Terrace, tall two-story reveals, thin horizontal shelves and a dark
// metal crown. Keep one pane per light to split reflections around piers.
function upperOffice(f, p) {
  const { w, h, fine } = f;
  if (h < 48 || w < 12) return;
  const floors = 16,
    rise = (h - 7) / floors,
    bays = w > 165 ? 10 : 5,
    pitch = w / bays;
  const narrow = w < 165,
    divisions = narrow ? 3 : 4;
  const cross = narrow ? 3 : 2;
  for (let k = 0; k < floors; k++) {
    const y = k * rise,
      top = k >= floors - 3;
    const lintel = k % cross === 0 && !top;
    p.box(w / 2, y, 0.126, w, 2.96, 0.26, top ? steel : slate);
    p.box(w / 2, y + 0.16, 0.41, w, lintel ? 1.8 : 0.36, 0.84, lintel ? terra : steel);
    if (fine || top) p.box(w / 2, y + 2.78, 0.305, w, 0.17, 0.52, steel);
    for (let i = 0; i < bays; i++) {
      const width = pitch - (top ? 1.09 : 1.73);
      const span = width / divisions;
      for (let j = 0; j < divisions; j++) {
        const x = (i + 0.5) * pitch + (j - (divisions - 1) / 2) * span;
        p.glass(x, y + 2.95, 0.29, span - 0.16, rise - 3.07, 5);
        if (fine && k < 5 && j) p.box(x - span / 2, y, 0.37, 0.17, rise, 0.26, steel);
      }
      if (lintel && fine && k < 6) {
        const x = (i + 0.5) * pitch;
        for (const z of [0.68, 1.32, 1.96, 2.6]) p.box(x, y + 0.39, z, width, 0.14, 0.18, slate);
        for (const s of [-1, 1]) p.box(x + s * (width / 2 - 0.13), y + 0.28, 1.4, 0.14, 0.26, 2.7, steel);
      }
    }
  }
  const cap = rise * (floors - 3);
  for (let i = 0; i <= bays; i++) {
    const x = i * pitch;
    p.box(x, 0, 0.58, 1.48, cap, 1.24, returns);
    p.box(x, 0.07, 1.1, 1.31, cap - 0.07, 0.34, i % 3 ? terra : 0xb65d40);
    p.box(x, cap, 0.75, 0.98, h - cap, 1.62, steel);
    p.box(x, cap, 1.54, 0.79, h - cap, 0.25, clay);
    if (fine) for (let j = 0; j < cap; j += 4.5) p.box(x, j, 1.28, 1.3, 0.075, 0.05, returns);
  }
  p.box(w / 2, h - 7, 0.23, w, 6.97, 0.52, 0x969c9e);
  for (let i = 0; i < 5; i++) p.box(w / 2, h - 7 + i * 1.38, 0.47, w, 0.18, 0.29, slate);
  p.box(w / 2, h - 0.42, 0.53, w + 1.1, 0.47, 1.32, light);
}

function portal(f, p, x, span) {
  const sill = Math.max(0, Math.min(3, f.rise?.(x, 1) ?? 0));
  p.box(x, 0.04, 0.23, span, 15.8, 0.49, steel);
  for (const side of [-1, 1]) {
    const xx = x + side * 1.83;
    p.glass(xx, sill + 0.45, 0.53, 3.29, 8.68, 4, 0.19);
    p.glass(x + side * (span * 0.25 + 1.91), 0.54, 0.52, span * 0.5 - 4.15, 8.63, 4);
    p.box(xx, sill + 1.07, 0.58, 3.28, 0.2, 0.2, slate);
    p.box(x + side * 0.37, sill + 2.42, 0.81, 0.13, 4.6, 0.18, light);
    p.box(x + side * (span / 2 - 0.24), 0.03, 0.51, 0.49, 15.9, 0.51, slate);
  }
  p.glass(x, 9.64 + sill, 0.51, span - 0.98, 5.69 - sill, 4);
  p.box(x, 11.36, 3.5, span + 1.4, 0.35, 7.4, light);
  p.box(x, 11.53, 3.5, span + 1.58, 0.86, 7.7, steel);
  p.sign(x, 12.57, 0.59, 12, 2.11, "40 THORNDIKE", null, ivory);
  for (const i of [-1, 1]) p.column(x + i * (span / 2 - 0.64), 0, 5.7, 0.37, 11.52, slate);
}

export function thorndike(f, p) {
  if (f.base > 0) {
    upperOffice(f, p);
    return true;
  }
  const { w, h, fine, front } = f,
    n = Math.round(w / 21) | 1;
  const pitch = w / n,
    rise = (h - 17.5) / 3;
  const lobby = Math.floor(n / 2);
  p.box(w / 2, 0.1, 0.24, w, 16.96, 0.42, steel);
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * pitch;
    if (front && i === lobby) portal(f, p, x, pitch);
    else {
      const g = (pitch - 1.36) / 4;
      for (let j = 0; j < 4; j++) {
        const a = x + (j - 1.5) * g;
        p.glass(
          a,
          0.94,
          0.51,
          g - 0.17,
          10.64,
          front || (f.bearing > 190 && i < 4) ? 2 : 4,
          i % 2 === 0 ? 0.842 : 0.87,
        );
        p.glass(a, 11.89, 0.51, g - 0.17, 4.28, 5);
        if (fine) p.box(a - g / 2, 0.59, 0.56, 0.15, 15.89, 0.24, slate);
      }
      p.box(x, 11.53, 0.52, pitch, 0.38, 0.44, slate);
      p.box(x, 0.05, 0.37, pitch, 0.85, 0.92, steel);
    }
    for (let k = 0; k < 3; k++) {
      const y = 17.11 + k * rise;
      const width = (pitch - 2.35) / 4;
      for (let j = 0; j < 4; j++) {
        const a = x + (j - 1.5) * width;
        p.glass(a, y + 2.08, 0.24, width - 0.16, rise - 3.5, front ? 5 : 0);
        if (fine) p.box(a - width * 0.5, y + 2, 0.32, 0.15, rise - 3, 0.21, steel);
      }
      p.box(x, y + rise - 1.43, 0.22, pitch - 1.07, 0.43, 0.67, steel);
    }
    if (i) p.box(i * pitch, 0, 0.46, 1.03, 16.9, 1.09, slate);
    p.box(i * pitch + 0.75, 16.86, 0.39, 1.43, h - 17.42, 0.82, terra);
  }
  if (front)
    p.apron([
      [0, 0],
      [w, 0],
      [w, 11],
      [0, 11],
    ]);
  p.box(w / 2, 16.78, 0.42, w, 0.66, 1.32, steel);
  for (const y of [17.48, 17.48 + rise, 17.48 + rise * 2, h - 0.72]) {
    p.box(w / 2, y, 0.22, w, 0.54, 0.65, clay);
    p.box(w / 2, y + 0.46, 0.25, w, 0.17, 0.62, returns);
  }
  p.box(w / 2, h - 0.29, 0.18, w, 0.35, 0.84, light);
  return true;
}

export function decks(f, p, base, brick) {
  const { w, h, fine } = f;
  const spans = Math.max(1, Math.round(w / 29)),
    step = w / spans;
  const count = Math.max(1, Math.round((h - base) / 10.94)),
    rise = (h - base) / count;
  p.box(w / 2, base, 0.095, w, h - base, 0.19, brick ? 0x8b4933 : 0x9c8474);
  for (let k = 0; k < count; k++) {
    const y = base + k * rise;
    p.box(w / 2, y, 0.24, w, 0.63, 0.76, brick ? light : slate);
    p.box(w / 2, y + 2.49, 0.29, w, 0.51, 0.73, light);
    for (let i = 0; i < spans; i++) {
      const x = (i + 0.5) * step;
      p.box(x, y + 3, 0.22, step - 1.49, rise - 4.25, 0.17, dark);
      p.box(x, y + rise - 1.71, 0.36, step - 1.51, 0.54, 0.69, 0x473f3b);
      if (fine) {
        p.box(x, y + rise - 2.18, 0.348, step * 0.29, 0.17, 0.14, 0xe2ce98);
        for (let j = 0; j < 2; j++) p.box(x, y + 3.16 + 0.49 * j, 0.46, step - 1.45, 0.09, 0.11, slate);
        for (let j = -1; j <= 1; j++) p.box(x + step * 0.3 * j, y + 3, 0.47, 0.104, 1.08, 0.13, steel);
      }
    }
  }
  for (let i = 0; i < spans; i++)
    p.box(i * step + 0.61, base, 0.565, 1.14, h - base - 0.12, 1.21, brick ? clay : 0xb59987);
  p.box(w / 2, h - 0.38, 0.4, w, 0.38, 1.01, light);
}

export function firstMarket(f, p) {
  const { w, h, fine, front } = f;
  if (w < 11) return true;
  const deck = w > 60 && h > 56;
  if (!deck) {
    if (w > 14) for (let j = 4; j < h - 4; j += 10.4) p.glass(w / 2, j, 0.14, w * 0.46, 5.9, 4);
    return true;
  }
  decks(f, p, 14.3, false);
  if (front) {
    const cap = 18.2,
      length = w - cap * 2;
    p.box(w / 2, 0, 0.16, length, 14.4, 0.35, steel);
    const n = 8,
      step = length / n;
    for (let i = 0; i < n; i++) {
      const x = cap + (i + 0.5) * step;
      for (let j = 0; j < 4; j++) {
        const a = x + ((j - 1.5) * step) / 4;
        const door = (i === 2 || i === 5) && (j === 1 || j === 2);
        p.glass(a, door ? 0.76 : 1.32, 0.39, step / 4 - 0.27, door ? 7.86 : 7.3, door ? 7 : 6, 0.62);
        p.glass(a, 8.96, 0.39, step / 4 - 0.27, 3.11, 4);
        if (fine && door)
          p.box(a + (j === 1 ? 1 : -1) * (step / 8 - 0.37), 2.64, 0.54, 0.11, 2.16, 0.14, light);
        if (fine) p.box(a - step / 8, 0.12, 0.41, 0.18, 12.24, 0.21, steel);
      }
      p.box(x, 8.52, 0.41, step, 0.28, 0.38, steel);
      p.box(x, 10.03, 2.24, step, 0.28, 4.72, slate);
      p.box(x, 10.24, 4.51, step, 0.63, 0.23, steel);
      p.box(x - step / 2, 0, 0.54, 1.15, 14.24, 1.19, 0xa68774);
    }
    p.box(w / 2, 12.1, 0.89, length, 2.26, 0.88, steel);
    p.apron([
      [0, 0],
      [w, 0],
      [w, 12.2],
      [0, 12.2],
    ]);
    p.sign(w / 2, 12.28, 1.4, 27.1, 2.05, "FIRST STREET MARKET", null, ivory);
  } else {
    const n = Math.round(w / 30);
    for (let i = 0; i < n; i++) {
      const x = (w * (i + 0.5)) / n;
      if (i === 1 && f.bearing < 90) {
        p.box(x, 0.1, 0.16, w / n - 1.32, 11.74, 0.38, dark);
        p.sign(x, 11.68, 0.58, 21.8, 2.46, "P   FIRST STREET", steel, ivory);
      } else {
        p.box(x, 3, 0.13, w / n - 5, 7.4, 0.3, slate);
        if (fine) for (let k = 0; k < 12; k++) p.box(x, 3.1 + k * 0.6, 0.35, w / n - 5, 0.23, 0.29, steel);
      }
    }
  }
  return true;
}

// East Cambridge station. The three front doors are on separate, receding
// brick planes. The corner watch room is cantilevered over the last return.
export function stationThree(f, p) {
  const { w, h, X, Y, bearing } = f;
  const street = bearing < 20,
    x = w / 2;
  if (street && h > 30 && w >= 18 && w <= 22) {
    const door = w - 4.93;
    p.box(x, 0.21, 0.11, door + 0.69, 14.55, 0.26, 0x6e3025);
    p.box(x, 0.28, 0.24, door, 13.97, 0.17, dark);
    for (let i = 0; i < 5; i++) {
      const a = x + ((i - 2) * door) / 5;
      for (let j = 0; j < 7; j++)
        p.glass(a, 0.52 + 1.91 * j, 0.347, door / 5 - 0.18, 1.73, 4, 0.24 + i * 0.04);
    }
    for (let i = 0; i < 6; i++) p.box(x + ((i - 2.5) * door) / 5, 0.28, 0.413, 0.121, 13.54, 0.16, ivory);
    for (let i = 0; i < 8; i++) p.box(x, 0.34 + i * 1.91, 0.42, door, 0.158, 0.17, ivory);
    for (const s of [-1, 1]) p.box(x + s * (door / 2 + 0.13), 0.12, 0.28, 0.26, 14.19, 0.31, 0xb22f30);
    p.box(x, 14.12, 0.33, door + 0.43, 0.28, 0.37, 0xb22f30);
    const n = X > 9010 ? 3 : 2;
    const middle = x + (X > 9010 ? 1.55 : 2.1);
    for (let i = 0; i < n; i++) {
      const a = middle + (i - (n - 1) / 2) * 2.53;
      p.glass(a, h - 11.42, 0.22, 2.41, 7.97, 0);
      p.box(a, h - 8.9, 0.265, 2.51, 0.185, 0.16, ivory);
      p.box(a - 1.25, h - 11.5, 0.23, 0.18, 8.16, 0.22, ivory);
    }
    p.box(middle + n * 1.265, h - 11.5, 0.23, 0.18, 8.16, 0.22, ivory);
    for (const y of [h - 11.63, h - 3.56]) p.box(middle, y, 0.27, n * 2.53 + 0.31, 0.24, 0.42, ivory);
    if (n === 2) {
      p.box(3, h - 4.7, 0.11, 1.69, 1.62, 0.26, light);
      p.box(3, h - 4.5, 0.29, 1.23, 1.21, 0.22, dark);
    }
    p.apron(
      [
        [0, 0],
        [w, 0],
        [w, 14],
        [0, 14],
      ],
      0xdfdad1,
    );
  } else if (street && X < 8967 && h > 29 && w > 13) {
    const high = h - 15.51;
    p.box(x, high, 1.7, w - 3.77, 12.2, 3.81, ivory);
    for (let i = 0; i < 4; i++)
      p.glass(x + ((i - 1.5) * (w - 4)) / 4, high + 0.42, 3.64, (w - 4) / 4 - 0.27, 11.34, 0);
    p.box(x, high + 4.11, 3.73, w - 4, 0.31, 0.23, ivory);
    sash(f, p, x, 4.15, 7.24, 5.54, ivory, light, 1, 2);
  } else if (bearing > 180 && bearing < 200 && w > 19 && h > 29) {
    for (let k = 0; k < 2; k++) sash(f, p, x, 3.72 + k * 16, 7.69, 6.46, ivory, light, 0, 2);
  } else if (Y < -2400 && h > 27 && w > 26) {
    const n = Math.floor(w / 13);
    for (let j = 0; j < n; j++) sash(f, p, (w * (j + 0.5)) / n, 20, 5.65, 7.69, ivory, light, 0, 2);
  }
  p.box(x, h - 0.27, 0.06, w, 0.29, 0.41, light);
  return true;
}
