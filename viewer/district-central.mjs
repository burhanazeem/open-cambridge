// Central Square Church, former First Baptist. Positions along the Magazine
// Street elevation use the City tower's left jamb as the local origin.
// The gable is set back four feet. The entrance projects another ten.
import { pi, archTrim, arched, disk, rail, stroke } from "./district-stonework.mjs";

const limestone = 0xd8c4a4,
  sandstone = 0xb79878,
  brown = 0x75432e,
  shade = 0x382c2a,
  bronze = 0xdab169,
  slate = 0x343e46,
  shadow = 0x191f23;

// Slender stone trefoils and colored lights on the gable. The pattern in
// the glass is an illustration. The city photos do not resolve the panes.
function rose(p, fine) {
  const x = 34.4,
    y = 42.15,
    z = -3.63;
  disk(p, x, y, z, 10.67, brown, 48);
  disk(p, x, y, z + 0.06, 10.22, sandstone, 48);
  disk(p, x, y, z + 0.11, 9.53, limestone, 48);
  disk(p, x, y, z + 0.16, 9.12, shadow, 48);
  for (let i = 0; i < 12; i++) {
    const a = (i * pi) / 6;
    const at = (d, w = 0) => [x + Math.cos(a) * d - Math.sin(a) * w, y + Math.sin(a) * d + Math.cos(a) * w];
    const light = at(7.15);
    disk(p, ...light, z + 0.21, 1.64, sandstone, 12);
    disk(p, ...light, z + 0.25, 1.29, [0x365666, 0x503b41, 0x454858][i % 3], 12);
    stroke(p, ...at(1.67), ...at(5.84), z + 0.22, 0.49, limestone);
    if (fine) {
      stroke(p, ...at(2.15), ...at(5.18), z + 0.27, 0.12, sandstone);
      stroke(p, ...at(5.99), ...at(8.33), z + 0.31, 0.085, shadow);
      stroke(p, ...at(7.15, -1.23), ...at(7.15, 1.23), z + 0.31, 0.085, shadow);
      disk(p, ...light, z + 0.34, 0.38, bronze, 8);
      const outer = at(9.87);
      p.box(outer[0], outer[1] - 0.34, z + 0.23, 0.9, 0.68, 0.3, limestone, a);
    }
  }
  disk(p, x, y, z + 0.28, 2.39, sandstone, 20);
  disk(p, x, y, z + 0.32, 1.92, slate, 20);
  disk(p, x, y, z + 0.36, 0.73, 0x766052, 12);
}

function dial(p, x, y, fine) {
  disk(p, x, y, 0.16, 6.41, sandstone);
  disk(p, x, y, 0.2, 5.92, shade);
  disk(p, x, y, 0.24, 5.64, bronze);
  disk(p, x, y, 0.28, 5.49, 0x1d2529);
  for (let i = 0; i < 12; i++) {
    const a = (-i * pi) / 6;
    const at = (w, h) => [x + w * Math.cos(a) - h * Math.sin(a), y + h * Math.cos(a) + w * Math.sin(a)];
    if (!fine) {
      stroke(p, ...at(0, 4.05), ...at(0, 5.07), 0.36, 0.28, bronze);
      continue;
    }
    const label = ["XII", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI"][i];
    const letter = (c) => (c === "I" ? 0.33 : 0.7);
    let pos = -[...label].reduce((s, c) => s + letter(c), 0) / 2;
    for (const c of label) {
      const w = letter(c);
      const base = c === "V" ? pos + w / 2 : pos + 0.055;
      if (c === "I") stroke(p, ...at(pos + w / 2, 4), ...at(pos + w / 2, 5.09), 0.34, 0.14, bronze);
      else {
        stroke(p, ...at(base, 4), ...at(pos + w - 0.055, 5.09), 0.34, 0.12, bronze);
        stroke(p, ...at(c === "V" ? base : pos + w - 0.055, 4), ...at(pos + 0.055, 5.09), 0.34, 0.1, bronze);
      }
      pos += w;
    }
    for (let j = -2; j <= 2; j++)
      stroke(p, ...at(j * 0.392, 3.67), ...at(j * 0.41, j ? 3.78 : 3.9), 0.38, 0.07, bronze);
  }
  rail(p, x - 0.43, y - 0.62, x + 2.07, y + 3.68, 0.45, 0.17, 0.1, 0xffe4a1);
  rail(p, x + 0.38, y - 0.28, x - 2.96, y + 1.24, 0.49, 0.26, 0.13, 0xffe4a1);
  disk(p, x, y, 0.62, 0.4, bronze, 10);
}

function lancet(p, x, y, z, w, h, fine) {
  const r = w / 2,
    top = y + h - r * 1.58;
  arched(p, x, top, z, r, r * 1.58, y, shadow, true);
  archTrim(p, x, top, z + 0.06, r, r * 1.58, 0.42, sandstone, true);
  p.box(x, y - 0.34, z + 0.1, w + 1.26, 0.43, 0.62, limestone);
  if (!fine) return;
  arched(p, x, top, z + 0.04, r * 0.83, r * 1.34, y + 0.31, 0x374251, true);
  for (const s of [-1, 1]) {
    const l = x + s * r * 0.43;
    arched(p, l, top - 0.54, z + 0.08, 0.35 * r, r * 0.68, y + 0.36, 0x25303b, true);
    p.box(l, (y + top) / 2 - 0.3, z + 0.11, r * 0.79, 0.1, 0.08, shade);
    p.box(x + s * (r + 0.17), y, z + 0.06, 0.29, top - y, 0.28, brown);
  }
  disk(p, x, top + r * 0.61, z + 0.09, r * 0.27, 0x927758, 10);
}

function tower(p, w, fine) {
  const x = w / 2;
  for (const y of [2, 19.3, 43.7, 62.3, 80.35]) p.box(x, y, 0.23, w + 0.24, 0.63, 0.79, limestone);
  for (const d of [-1, 1]) {
    p.box(x + d * (x - 0.89), 0, 0.25, 1.7, 80.36, 0.6, 0x91432f);
    for (const y of [3.5, 20.4, 45.1, 63.75, 79.3])
      p.box(x + d * (x - 0.89), y, 0.44, 1.89, 0.47, 0.69, sandstone);
  }
  lancet(p, x, 23.4, 0.26, 5.7, 15.3, fine);
  arched(p, x, 53.4, 0.22, 5.42, 7.38, 46.45, shadow, true);
  archTrim(p, x, 53.4, 0.3, 5.42, 7.38, 0.73, limestone, true);
  for (const d of [-1, 1]) {
    p.column(x + d * 5.67, 46.45, 0.37, 0.69, 7.26, limestone);
    archTrim(p, x + d * 2.62, 52.11, 0.4, 2.38, 3.4, 0.39, sandstone, true);
    if (fine) {
      for (let j = 0; j < 4; j++) p.box(x + d * 2.67, 48.21 + j * 0.84, 0.31, 4.3, 0.32, 0.2, 0x484039);
      p.box(x + d * 5.67, 53.14, 0.45, 1.04, 0.56, 0.94, limestone);
    }
  }
  p.column(x, 46.38, 0.52, 0.7, 6.03, limestone);
  disk(p, x, 57.24, 0.47, 1.09, sandstone, 12);
  disk(p, x, 57.24, 0.54, 0.66, shadow, 12);
  dial(p, x, 71.22, fine);
  for (const d of [-1, 1]) {
    lancet(p, x + d * 3.22, 3.5, 0.24, 4.1, 12.33, fine);
    if (fine) for (let i = 0; i < 4; i++) p.box(x + d * (1 + i * 1.68), 41.07, 0.12, 1.09, 1.8, 0.24, brown);
  }
}

function porch(p, fine) {
  // Width 20.05 ft, triangular cap at 31.49 ft, peak of the nave at 75.29 ft.
  const x = 34.31,
    z = 6.62;
  arched(p, x, 10.14, z, 7, 10.64, 0, shade, true);
  for (const s of [-1, 1]) {
    rail(p, x + s * 10, 16.36, x, 31.51, z + 0.12, 0.77, 0.81, sandstone);
    rail(p, x + s * 9.42, 15.22, x, 29.15, z + 0.19, 0.26, 0.54, brown);
    const door = x + s * 2.98;
    p.box(door, 1.24, z + 0.13, 5.75, 8.73, 0.22, 0x794329);
    for (const d of [-1, 1]) {
      const k = door + d * 1.31;
      p.glass(k, 4.66, z + 0.26, 2.18, 4.84, 4);
      if (fine) {
        p.box(k, 2.04, z + 0.25, 2.17, 2.12, 0.14, 0x572b1f);
        p.box(k, 6.73, z + 0.32, 2.2, 0.19, 0.17, brown);
        p.box(door + d * 0.34, 4.31, z + 0.41, 0.115, 1.61, 0.21, bronze);
      }
    }
    p.column(x + s * 6.9, 0.9, z + 0.45, 0.79, 9.32, limestone);
    p.column(x + s * 7.78, 0.9, z + 0.28, 0.61, 9.32, sandstone);
    p.box(x + s * 8.52, 0, z + 0.23, 2.86, 1.43, 1.24, sandstone);
    if (fine) {
      p.box(x + s * 7.44, 9.94, z + 0.42, 2.25, 0.65, 1.31, limestone);
      for (let i = 0; i < 7; i++) p.box(x + s * 8.9, 2.65 + i * 2.11, z + 0.17, 1.9, 0.33, 0.54, sandstone);
    }
  }
  p.box(x, 10, z + 0.45, 13.02, 0.49, 0.51, sandstone);
  for (let i = 0; i < 3; i++) {
    const r = 6.65 + i * 0.61;
    archTrim(
      p,
      x,
      10.14,
      z + 0.37 + i * 0.12,
      r,
      10.47 + i * 0.59,
      0.6,
      [sandstone, limestone, sandstone][i],
      true,
    );
  }
  for (let i = 0; i < 3; i++)
    p.box(x, i * 0.45, z + 0.68 - 0.48 * i, 14.3 - i * 0.49, 0.45, 3.41 - i * 0.89, 0xb5ab9f);
  disk(p, x, 14.19, z + 0.27, 2.48, sandstone);
  disk(p, x, 14.19, z + 0.32, 2.04, 0x263239);
  for (let j = 0; j < 4; j++) {
    const a = (j * pi) / 4,
      u = Math.cos(a) * 2,
      v = Math.sin(a) * 2;
    stroke(p, x + u, 14.19 + v, x - u, 14.19 - v, z + 0.41, 0.15, limestone);
  }
}

export function baptist(f, p) {
  const { w, h, fine } = f;
  if (h > 78 && w > 18 && w < 21) tower(p, w, fine);
  if (f.front) {
    rose(p, fine);
    porch(p, fine);
    rail(p, 31, 75, 52.43, 41.94, -3.58, 0.76, 0.84, sandstone);
    rail(p, 52.43, 41.94, 63.63, 29.41, -3.47, 0.76, 0.84, sandstone);
    rail(p, 19.95, 55.07, 31, 75, -3.67, 0.71, 0.84, sandstone);
    lancet(p, 32.94, 56.24, -3.61, 2.56, 8.55, fine);
    lancet(p, 51.8, 8.31, -3.49, 5.95, 20.11, fine);
    lancet(p, 59.3, 7.2, -3.46, 4.1, 16.52, fine);
    p.box(54.14, 3.48, -3.48, 19.07, 0.62, 0.75, limestone);
    p.box(54.14, 1.61, -3.48, 19.07, 0.4, 0.83, sandstone);
  }
  if (w < 41 || h > 38) return true;
  const count = Math.max(2, Math.floor(w / 15)),
    bay = w / count;
  p.box(w / 2, 2.16, 0.21, w, 0.81, 0.64, sandstone);
  p.box(w / 2, h - 1.1, 0.22, w, 0.75, 0.82, brown);
  for (let i = 0; i < count; i++) {
    lancet(p, bay * (i + 0.5), 5, 0.15, Math.min(7, bay * 0.49), h - 6.8, fine);
    if (!i) continue;
    p.box(i * bay, 0.09, 0.5, 2.21, h * 0.77, 1.1, 0x934734);
    p.box(i * bay, h * 0.77, 0.48, 2.39, 0.41, 1.27, sandstone);
  }
  return true;
}
