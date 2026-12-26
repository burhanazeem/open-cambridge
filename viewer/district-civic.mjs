// The library and garage are a single City extrusion, separate from the
// registered Manning tower on the same parcel. Preserve the mapped corners.
import { disk, rail, stroke } from "./district-stonework.mjs";
import { cornice, sash } from "./district-frontage.mjs";

const concrete = 0xc0b6a6,
  stone = 0xd4c8ad,
  recess = 0x47433d,
  dark = 0x263437;
const wood = 0x9b4735,
  bronze = 0xa7906b,
  silver = 0x9a9e9d,
  ivory = 0xe6d9bf;

function parking(f, p) {
  const { w, h, fine } = f;
  const n = Math.max(1, Math.round(w / 26)),
    pitch = w / n;
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * pitch;
    const drive = f.bearing < 55 && w > 145 && i === 2;
    for (let j = 0; j < 2; j++) {
      const y = 12.17 * j;
      const open = !j && drive;
      p.box(x, y + (open ? 0.15 : 3.18), 0.09, pitch - 1.84, open ? 10.54 : 7.43, 0.19, 0x222424);
      if (fine && !open) {
        for (let b = 0; b < 4; b++) p.box(x, y + 3.75 + b * 0.62, 0.29, pitch - 1.85, 0.077, 0.08, silver);
        for (let k = -1; k <= 1; k++) p.box(x + pitch * k * 0.27, y + 3.19, 0.29, 0.11, 2.63, 0.14, dark);
        if ((i + j) % 3) p.box(x + 0.8, y + 9.74, 0.26, pitch * 0.28, 0.14, 0.04, 0xedd8a9);
      }
      p.box(x, y + 10.66, 0.31, pitch - 0.76, 1.36, 0.8, concrete);
    }
    if (drive) {
      p.box(x, 9, 0.41, pitch - 1.5, 1.86, 0.43, dark);
      p.sign(x, 9.03, 0.65, 18.2, 1.78, "GREEN STREET GARAGE", null, 0xf3eade);
      for (const s of [-1, 1]) {
        p.box(x + s * (pitch * 0.5 - 1.82), 0.11, 0.61, 0.54, 4.22, 0.44, 0xd7a542);
        p.box(x + s * 5, 7.3, 0.39, 2.41, 0.18, 0.32, 0xd4d5c4);
      }
    }
  }
  for (let i = 0; i <= n; i++) {
    const x = i === 0 ? 0.52 : i === n ? w - 0.52 : i * pitch;
    p.box(x, 0, 0.39, i === 0 || i === n ? 0.97 : 1.82, h, 0.9, concrete);
  }
}

// Original abstract colour panels evoke a library's book spines. They
// deliberately make no representation of the artist's actual mural.
function books(x, y, w, h, p) {
  const hues = [0xc56136, 0x296a70, 0xd9a139, 0x28575e, 0xa23d31, 0x7f8653, 0xce873f];
  let left = x;
  for (let i = 0; left + 0.5 < x + w; i++) {
    const sw = Math.min((i % 3 ? 0.063 : 0.083) * w, x + w - left);
    p.box(left + sw / 2, y, 0.46, sw - 0.035, h, 0.19, hues[i % hues.length]);
    for (const level of [h * ((i % 4) * 0.097 + 0.14), h * 0.812])
      p.box(left + sw / 2, y + level, 0.57, sw * 0.81, 0.115, 0.074, stone);
    left += sw;
  }
}

export function library(f, p) {
  const { w, h, fine, front } = f;
  if (w < 9) return true;
  if (f.bearing < 80 || (f.bearing > 300 && f.Y > -5000)) {
    parking(f, p);
    return true;
  }
  const count = Math.max(1, Math.round(w / 15.36)),
    pitch = w / count;
  p.box(w / 2, 0.06, 0.2, w, 1.47, 0.61, concrete);
  p.box(w / 2, 11.1, 0.35, w, 2.33, 0.82, concrete);
  p.box(w / 2, 21.78, 0.43, w, h - 21.83, 0.91, concrete);
  for (let i = 0; i < count; i++) {
    const x = (i + 0.5) * pitch,
      entry = front && i === Math.floor(count * 0.37);
    const mural = front && i === count - 2;
    if (mural) {
      books(i * pitch + 0.28, 1.08, pitch - 0.55, 20.74, p);
      continue;
    }
    if (entry) {
      p.box(x, 0.03, 0.33, pitch - 1.45, 10.92, 0.28, dark);
      for (const s of [-1, 1]) {
        p.glass(x + s * 1.95, 0.54, 0.49, 3.48, 7.59, 3, 0.89);
        p.box(x + s * 0.53, 2.82, 0.58, 0.12, 2.1, 0.18, ivory);
      }
      p.box(x, 8.62, 1.28, pitch + 1.62, 0.78, 2.72, wood);
      p.box(x, 10.9, 0.94, pitch + 10, 2.4, 0.52, 0x253e47);
      p.sign(x, 11, 1.26, pitch + 8, 2.2, "CAMBRIDGE PUBLIC LIBRARY", null, ivory);
    } else {
      p.glass(x, 1.47, 0.23, pitch - 1.03, 9.63, 8, 0.26);
      if (fine) for (const j of [-1, 1]) p.box(x + (j * pitch) / 6, 1.47, 0.34, 0.18, 9.61, 0.34, dark);
      p.box(x, 8.26, 0.34, pitch - 0.47, 0.19, 0.34, dark);
    }
    if (i % 3 === 1) p.box(x, 13.43, 0.26, pitch, 8.32, 0.55, wood);
    else {
      p.glass(x, 13.62, 0.22, pitch - 0.76, 7.95, 5);
      p.box(x, 13.38, 0.26, 0.16, 8.28, 0.29, dark);
    }
    if (i) p.box(i * pitch, 0.11, 0.33, 0.74, h - 0.16, 0.74, concrete);
  }
  if (fine && w > 34) {
    // Tubular rail above the deck, set just inside the parapet.
    const n = Math.max(1, Math.round(w / 6));
    for (let i = 0; i <= n; i++) p.box((i * w) / n, h, -0.47, 0.104, 2.61, 0.104, recess);
    p.box(w / 2, h + 2.52, -0.47, w, 0.13, 0.14, recess);
  }
  return true;
}

export function manning(f, p) {
  const { w, h, fine } = f;
  if (w < 7 || h < 9) return true;
  if (h < 100) return false;
  const stories = Math.round((h - 10) / 9.84),
    rise = (h - 11.82) / stories;
  const n = Math.max(1, Math.round(w / 10.83)),
    pitch = w / n;
  p.box(w / 2, 0.06, 0.14, w, 11.14, 0.33, dark);
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * pitch,
      band = n > 3 ? i === Math.floor(n / 2) : f.bearing < 190 && !i;
    if (band) p.box(x, 11.1, 0.13, pitch, h - 11.27, 0.32, 0x4c595b);
    p.glass(x, 1.32, 0.35, pitch - 0.88, 9.24, 1);
    if (fine) p.box(x, 1.27, 0.42, 0.14, 9.32, 0.25, ironTone(band));
    for (let k = 0; k < stories; k++) {
      const y = 11.38 + rise * k;
      const sw = pitch * (band ? 0.83 : 0.645);
      p.glass(x, y + rise * 0.23, 0.336, sw, rise * 0.6, 0);
      if (fine && k < 10) p.box(x - sw * 0.119, y + rise * 0.23, 0.41, 0.17, rise * 0.61, 0.21, dark);
    }
    if (i) p.box(i * pitch, 11.23, 0.28, 0.117, h - 11.31, 0.16, silver);
  }
  p.box(w * 0.5, 10.95, 0.52, w, 0.47, 1.02, stone);
  p.box(w * 0.5, h - 0.52, 0.29, w, 0.45, 0.79, dark);
  return true;
}
const ironTone = (band) => (band ? silver : dark);

// Former police headquarters. Keep the principal four storeys separate
// from the smaller lights in the attic. Western Ave has a shorter frontage.
export function western(f, p) {
  const { w, h, fine, front } = f;
  if (w < 8) return true;
  if (h < 28 || f.base) return false;
  const n = front ? 7 : w > 115 ? 12 : Math.max(1, Math.round(w / 10)),
    pitch = w / n;
  const floors = h >= 48 ? 4 : 3;
  cornice(f, p, 0xafaa98, 1.24);
  p.box(w * 0.5, 0, 0.16, w, 3.32, 0.42, 0x988f7d);
  p.box(w * 0.5, 12.33, 0.34, w, 0.69, 0.98, ivory);
  p.box(w * 0.5, 12.07, 0.21, w, 0.24, 0.61, recess);
  for (let i = 0; i < n; i++) {
    const x = pitch * (i + 0.5);
    const end = i === 0 || i === n - 1;
    if (front && i === 3) {
      p.box(x, 0, 0.43, 10.83, 12.22, 1.19, stone);
      p.box(x, 0.1, 1.08, 8.5, 10.15, 0.22, dark);
      for (const s of [-1, 1]) {
        p.glass(x + s * 1.91, 0.64, 1.26, 3.57, 7.28, 3);
        p.box(x + s * 0.42, 3.46, 1.41, 0.13, 1.99, 0.26, bronze);
        p.box(x + s * 4.83, 1, 0.83, 0.71, 10.67, 1.2, ivory);
        p.box(x + s * 5.37, 7, 0.95, 0.53, 2.28, 0.76, dark);
        p.box(x + s * 5.37, 7.23, 1.36, 0.37, 1.86, 0.24, 0xe9cf93);
      }
      p.box(x, 10.12, 1.01, 12.61, 0.42, 2.27, bronze);
      p.sign(x, 10.67, 1.26, 10.35, 1.22, "5 WESTERN AVENUE", null, recess);
    } else {
      sash(f, p, x, 3.72, pitch * 0.55, 6.5, dark, stone, 1, 2);
      if (fine)
        for (let j = -3; j <= 3; j++) p.box(x + j * pitch * 0.075, 3.66, 0.423, 0.07, 6.59, 0.13, dark);
    }
    for (let k = 1; k < floors; k++) {
      const high = k === 1,
        y = 14.43 + (k - 1) * 11;
      sash(f, p, x, y, pitch * 0.504, high ? 7.92 : 6.94, dark, ivory, 1, 2);
      if (high && fine) {
        p.box(x, 22.82, 0.271, pitch * 0.732, 0.28, 0.76, stone);
        p.box(x, 22.39, 0.279, 1.13, 0.88, 0.59, ivory);
      }
    }
    if (i > 0) p.box(x - pitch / 2, 13.2, 0.21, 0.68, 10.67, 0.55, stone);
    if (end) p.box(x + (i ? 1 : -1) * pitch * 0.395, 0, 0.23, 0.99, h - 0.9, 0.5, stone);
    if (floors < 4) continue;
    if (i % 2 === 0) {
      disk(p, x, 48.53, 0.19, 1.78, stone);
      disk(p, x, 48.53, 0.26, 1.43, dark);
      for (const [u, v] of [
        [1.38, 0],
        [0, 1.38],
      ])
        stroke(p, x - u, 48.53 - v, x + u, 48.53 + v, 0.37, 0.11, bronze);
    } else sash(f, p, x, 47.02, pitch * 0.48, 2.89, dark, stone, 1, 3);
  }
  if (floors === 4) {
    p.box(w / 2, 45.16, 0.29, w, 0.59, 1.05, stone);
    if (front) rail(p, w - 7, h - 3, w - 7, h + 9.3, 0.69, 0.148, 0.148, silver);
  }
  return true;
}
