// Science Park is one compound in tile H-3. Keep the tall tower,
// garage, exhibition halls and planetarium on their own measured planes.
import { decks } from "./district-first.mjs";

const buff = 0xd4c6ac,
  concrete = 0xaba28f,
  steel = 0x3b464b,
  white = 0xf3ebda,
  bronze = 0x726353,
  dark = 0x263137,
  gray = 0x788783;

function windows(p, x, y, w, h, n, trim = white, depth = 0.4) {
  const pitch = w / n;
  p.box(x, y, depth, w, h, 0.63, trim);
  for (let i = 0; i < n; i++) {
    const u = x + pitch * (i + 0.5 - n / 2);
    p.glass(u, y + 0.43, depth + 0.38, pitch - 0.41, h - 0.93, 5);
    p.box(u, y + h * 0.68, depth + 0.48, pitch - 0.36, 0.21, 0.22, trim);
  }
}

// A shallow cap over the octagonal drum. Its 44 ft walls sit on a
// raised sill. Project the facets into plan to keep the crown closed.
function dome(f, p) {
  const radius = 34.4,
    arc = f.mobile ? 24 : 48;
  const x = f.w / 2;
  function vertex(t, i) {
    const phi = (t * Math.PI) / 16,
      a = (2 * Math.PI * i) / arc,
      r = radius * Math.cos(phi);
    return [x + r * Math.cos(a), f.h - 0.48 + 30 * Math.sin(phi), r * Math.sin(a) - 32.98];
  }
  for (let j = 0; j < 8; j++)
    for (let i = 0; i < arc; i++) {
      p.form(
        [vertex(j, i), vertex(j, i + 1), vertex(j + 1, i + 1), vertex(j + 1, i)],
        0,
        i % 3 === 0 ? 0xe8e0d2 : white,
        "plan",
      );
    }
}

function roundel(p, x, y, r, z, tint, n = 28) {
  p.form(
    Array.from({ length: n }, (_, i) => [
      x + r * Math.sin((Math.PI * 2 * i) / n),
      y + r * Math.cos((Math.PI * 2 * i) / n),
    ]),
    z,
    tint,
  );
}

// Original astronomy panel, independent of which exhibit was on view
// when a reference photograph was taken.
function sky(p, x, y) {
  p.box(x, y, 0.34, 78, 21.1, 0.86, 0x1f364d);
  for (let i = 0; i < 75; i++) {
    const u = x + Math.sin(i * 123.456) * 37.3,
      v = y + 10.55 + 9.45 * Math.cos(i * 21.8);
    roundel(p, u, v, i % 3 ? 0.09 : 0.14, 0.8, white, 4);
  }
  roundel(p, x - 15, y + 10.54, 9.62, 0.86, 0xe28e50);
  roundel(p, x - 17.1, y + 11.6, 7.5, 0.91, 0xb74a3b);
  for (let i = 0; i < 48; i++) {
    const a = (i * Math.PI) / 24,
      b = ((i + 1) * Math.PI) / 24;
    function orbit(t, k) {
      return [x - 15 + k * 16.7 * Math.cos(t), y + 10.4 + k * (3.7 * Math.sin(t) + 5.66 * Math.cos(t))];
    }
    p.form([orbit(a, 1), orbit(b, 1), orbit(b, 0.81), orbit(a, 0.81)], i < 24 ? 0.82 : 0.99, 0xffda90);
  }
  roundel(p, x + 12, y + 9.1, 3.89, 0.91, 0x76c4c4);
  roundel(p, x + 21.8, y + 15.89, 1.11, 0.94, white);
  for (let j = 0; j < 5; j++) p.box(x + (j - 2) * 15, y - 0.54, 0.77, 0.12, 22.2, 0.13, steel);
}

function road(f, p) {
  const { w, h, fine, base } = f;
  const door = w - 111;
  const sill = Math.max(0, Math.min(6, f.rise?.(door, 2) ?? 0)) - base;
  p.box(w / 2, h - 1.31, 0.55, w, 1.33, 1.53, buff);
  p.box(w / 2, 0.12, 0.47, w, 2.14, 1.47, buff);
  p.box(w / 2, -base, 0.08, w, base + 0.14, 0.24, bronze);
  for (let i = 0; i < 14; i++) {
    const u = (w * (i + 0.5)) / 14;
    if (u < door - 60 || u > door + 62) {
      windows(p, u, -base + 2.87, 23.9, 9.46, 5, bronze);
      windows(p, u, h - 10.77, 22.8, 6.92, 5, steel);
    }
    p.box((w * i) / 14, -base, 0.97, 1.63, base + 2.21, 2.01, buff);
  }
  p.box(door, -base, 0.81, 119, 19.65, 1.65, dark);
  for (let i = 0; i < 26; i++) {
    const x = door + (i - 12.5) * 4.53,
      entry = Math.abs(x - door) < 19;
    p.glass(x, sill + 0.41, 1.73, 4.27, 9.92, entry ? 3 : 5, 0.19);
    p.glass(x, sill + 10.68, 1.73, 4.27, 0.71 - sill, 5);
    p.box(x - 2.27, -base + 0.15, 1.92, 0.18, 19.22, 0.36, steel);
    p.box(x, sill + 10.37, 1.89, 4.53, 0.22, 0.29, concrete);
    if (!entry) continue;
    p.box(x, 4.59 + sill, 1.94, 4.51, 0.31, 0.18, white);
    if (fine) p.box(x + (i % 2 ? -1 : 1) * 1.56, 3.12 + sill, 2.23, 0.15, 2.74, 0.32, buff);
  }
  p.box(door, 11.51, 3.93, 120.3, 1.57, 9.31, buff);
  p.box(door, 11.63, 8.63, 120.3, 0.94, 0.15, bronze);
  for (const d of [-1, 1]) {
    p.box(door + 58.6 * d, -base - 0.3, 4.78, 1.73, base + 11.96, 2.25, concrete);
    p.box(door + 58.6 * d, -base - 0.2, 5.89, 1.02, base + 11.82, 0.38, buff);
  }
  p.sign(door, 14.23, 0.57, 104, 8.57, "MUSEUM OF SCIENCE", null, white);
  sky(p, door, h - 26.7);
}

export function museum(f, p) {
  const { w, h, X, Y, bearing, base } = f;
  if (w < 3) return true;
  if (w > 378 && bearing < 36) {
    road(f, p);
  } else if (X < 10930 && Y > -3720 && w > 25 && h < 65) {
    f.kind = "concrete";
    f.tone = concrete;
    decks(f, p, 0, false);
  } else if (w > 160 && w < 168 && h > 54 && bearing > 211 && bearing < 216) {
    p.box(w / 2, -10, 0.29, w, 23, 0.83, dark);
    p.box(w / 2, 12.76, 0.57, w, 2.12, 1.63, buff);
    p.box(w / 2, h - 1.08, 0.22, w, 1.17, 0.83, buff);
    for (let i = 0; i < 6; i++) {
      const x = (w * i) / 5;
      p.box(x, -10, 0.59, 1.9, 22.84, 1.86, buff);
      p.box(x, 15, 0.22, 0.39, h - 16.12, 0.51, bronze);
      if (i < 5) {
        roundel(p, x + w / 10, 35, 6.22, 0.65, bronze, 8);
        roundel(p, x + w / 10, 35, 5.78, 0.71, gray, 8);
        roundel(p, x + w / 10, 35, 3.98, 0.84, buff, 3 + i);
      }
    }
  } else if (h > 95) {
    if (w > 41) {
      for (let j = 0; j < 6; j++) {
        if (w > 65) windows(p, w * 0.52, 28 + j * 11.36, w - 16, 6.21, 8, bronze);
        else if (j < 5) windows(p, w * 0.52, 22 + j * 12.78, w - 5, 10.94, 7);
      }
      if (w < 55) {
        p.sign(w / 2, 90, 0.53, w - 3, 5.72, "MUSEUM OF", null, white);
        p.sign(w / 2, 84, 0.53, w - 3, 5.72, "SCIENCE", null, white);
      }
      windows(p, w / 2, h - 5.91, w, 5.95, 9);
    } else if (w > 14 && w < 16 && h > 119 && bearing < 36) {
      p.column(w / 2, h - 0.29, -7, 0.61, 24.84, buff);
      p.column(w / 2, h + 24, -7, 0.22, 12.49, steel);
    }
  } else if (h > 42 && h < 46 && bearing > 213 && bearing < 215 && w > 27 && w < 28 && X > 11280) {
    dome(f, p);
  } else if (h > 50 && w > 28) {
    windows(p, w / 2, h - 10.49, w - 4, 7.16, Math.round(w / 6.8), steel);
    windows(p, w / 2, 1, w - 5, 10.16, Math.round(w / 5.6), bronze);
    p.box(w / 2, h - 0.95, 0.28, w, 1.01, 1.04, buff);
  } else if (h < 36 && base && w > 14) {
    f.kind = "concrete";
    f.tone = buff;
    windows(p, w / 2, h * 0.33, w - 3, h * 0.53, Math.round(w / 7.75), white);
  }
  return true;
}
