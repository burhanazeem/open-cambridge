// Walter J. Sullivan building. The clock is over the smaller pond-side
// entrance. The taller tower at the main entry has a band of windows.
import { cornice, sash } from "./district-frontage.mjs";
import { archTrim, arched, disk, stroke, roundHead } from "./district-stonework.mjs";
import { brackets } from "./neighborhood-bays.mjs";
import { doorway } from "./neighborhood-market.mjs";
import { pivot } from "./neighborhood-joinery.mjs";

const stone = 0xb5a99a,
  cream = 0xe0d6bd,
  granite = 0x8e8376,
  dark = 0x293239,
  bronze = 0x373128,
  copper = 0x785438,
  brick = 0x894733,
  red = 0x974d39,
  slate = 0x5b646a,
  glass = 0x416077;

function dial(f, p, x, y, r) {
  disk(p, x, y, 0.234, r * 1.169, brick);
  disk(p, x, y, 0.325, r * 1.07, bronze);
  disk(p, x, y, 0.406, r, 0xffeab9);
  if (f.fine)
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6,
        u = Math.cos(a) * r,
        v = Math.sin(a) * r;
      stroke(
        p,
        x + u * 0.77,
        y + v * 0.77,
        x + u * 0.964,
        y + v * 0.964,
        0.429,
        i % 3 === 0 ? 0.152 : 0.092,
        dark,
      );
    }
  stroke(p, x, y, x - r * 0.51, y + r * 0.32, 0.462, 0.16, dark);
  stroke(p, x, y, x + r * 0.448, y + r * 0.659, 0.497, 0.134, dark);
  disk(p, x, y, 0.535, 0.187, bronze);
}

function roundLight(f, p, x, y, r) {
  disk(p, x, y, 0.195, r + 0.29, stone);
  disk(p, x, y, 0.232, r, bronze);
  disk(p, x, y, 0.261, r - 0.128, glass);
  if (!f.fine) return;
  stroke(p, x - r + 0.1, y, x + r - 0.1, y, 0.313, 0.113, bronze);
  stroke(p, x, y - r + 0.1, x, y + r - 0.1, 0.313, 0.113, bronze);
}

function arch(f, p, x, r, bottom, spring, entry = false) {
  const t = entry ? 1.163 : 0.604,
    stoneRise = entry ? r * 0.947 : r * 1.044;
  const y = spring;
  arched(p, x, y, 0.242, r, stoneRise, bottom, bronze);
  arched(p, x, y, 0.303, r - 0.239, stoneRise - 0.231, bottom + 0.088, glass);
  archTrim(p, x, y, 0.414, r, stoneRise, t, stone);
  archTrim(p, x, y, 0.484, r - 0.23, stoneRise - 0.226, 0.24, dark);
  if (f.fine) roundHead(p, x, y, 0.49, r + t, stoneRise + t, entry ? 0.612 : 0.385, granite, stone);
  for (const side of [-1, 1]) {
    const a = x + side * (r + 0.5 * t);
    p.box(a, bottom, 0.218, t, spring - bottom, 0.646, stone);
    p.box(a, spring - 0.309, 0.275, t + 0.27, 0.411, 0.883, cream);
    if (f.fine && spring - bottom > 5)
      for (let j = 0; j < 4; j++)
        p.box(a, bottom + ((spring - bottom) * j) / 4, 0.537, t, 0.044, 0.048, granite);
  }
  if (entry) {
    const w = 2 * r;
    const q = pivot(p, x, 0.318, 0, bottom);
    for (const s of [-1, 1]) q.glass(s * r * 0.773, 0.67, 0.114, w * 0.162, y - bottom - 0.881, 1);
    doorway(f, q, 0, w * 0.562, y - bottom - 0.14, bronze, cream, 1);
    q.box(0, 0.049, 0.713, w + 0.67, 0.217, 2.028, stone);
    if (f.fine)
      for (const s of [-1, 1]) {
        q.box(s * r * 1.411, 0.08, 0.517, 0.679, 3.642, 0.581, granite);
        q.box(s * r * 1.411, 3.612, 0.538, 0.824, 0.298, 0.718, cream);
      }
  } else {
    p.glass(x, bottom + 0.267, 0.375, 2 * r - 0.397, y - bottom - 0.447, 1);
    for (const dx of [-0.638, 0, 0.638]) p.box(x + r * dx, bottom, 0.458, 0.121, y - bottom, 0.165, bronze);
    p.box(x, bottom + 0.635 * (y - bottom), 0.433, 2 * r, 0.137, 0.193, bronze);
    p.box(x, bottom - 0.273, 0.31, 2 * r + 1.625, 0.345, 0.923, stone);
  }
  p.box(x, y - 0.177, 0.423, r * 2, 0.193, 0.193, bronze);
  if (f.fine) {
    for (let j = 1; j < 6; j++) {
      const a = (j * Math.PI) / 6;
      stroke(p, x, y, x + r * Math.cos(a), y + stoneRise * Math.sin(a), 0.399, 0.114, bronze);
    }
    archTrim(p, x, y, 0.416, r * 0.658, stoneRise * 0.651, 0.113, bronze);
  }
}

function trim(f, p) {
  const { w, h } = f,
    x = w * 0.5;
  p.box(x, 0.044, 0.051, w, 3.021, 0.194, granite);
  p.box(x, 3.024, 0.152, w, 0.473, 0.387, stone);
  p.box(x, h - 1.518, 0.119, w, 0.386, 0.411, stone);
  p.box(x, h - 1.134, 0.257, w, 0.676, 0.736, stone);
  p.box(x, h - 0.459, 0.248, w + 0.143, 0.473, 0.876, slate);
}

function tall(f, p) {
  const { w, h } = f,
    x = w * 0.5;
  for (const edge of [1.082, w - 1.082]) {
    p.box(edge, 3.359, 0.154, 2.163, h - 4.75, 0.387, red);
    p.box(edge, 0.059, 0.249, 2.338, 3.411, 0.714, stone);
  }
  for (const y of [24.461, 39.388, 47.382]) p.box(x, y, 0.21, w, 0.619, 0.687, stone);
  for (const a of [4.433, 7.475, 10.506, 13.518, 16.552]) {
    sash(f, p, a, 40.652, 2.61, 5.724, stone, stone, 1);
    p.box(a, 43.628, 0.238, 2.51, 0.141, 0.151, bronze);
  }
  for (const y of [19.742, 30.978]) sash(f, p, x, y, 1.218, 4.019, stone, stone, 4);
  brackets(f, p, x, h - 1.107, w - 0.697, 14, granite, 0.78);
}

function entry(f, p) {
  const { w } = f,
    x = w * 0.5;
  arch(f, p, x, 6.526, 0.256, 7.941, true);
  p.box(x, 16.557, 0.221, w, 0.68, 0.694, stone);
  for (const s of [-1, 0, 1]) {
    const a = x + s * 4.094;
    sash(f, p, a, 18.467, 3.511, 2.729, stone, stone, 1, 2);
    p.box(a, 19.668, 0.251, 3.557, 0.143, 0.253, bronze);
  }
  p.box(x, 21.499, 0.339, 16.171, 0.598, 0.864, granite);
  p.box(x, 21.995, 0.454, 16.738, 0.352, 1.327, stone);
  p.apron(
    [
      [-1.128, 0.057],
      [w + 1, 0.057],
      [w + 1, 11.987],
      [16.553, 14.428],
      [2.18, 12.48],
      [-2.722, 6.167],
    ],
    0xc8bda9,
  );
}

function rotunda(f, p) {
  const { w } = f,
    x = w * 0.5;
  arch(f, p, x, Math.min(3.187, (w - 1.913) / 2), 2.964, 11.227);
  roundLight(f, p, x, 19.09, 1.482);
}

function parallel(f, p, pond) {
  const { w, h } = f;
  const dx = pond ? 13.95 : 17.5;
  const bays = Math.max(1, Math.round(w / dx)),
    pitch = w / bays;
  for (let j = 0; j < bays; j++) {
    const x = (j + 0.5) * pitch;
    const pair = j === bays - 1 && w > 100 && f.bearing < 55;
    arch(f, p, x, Math.min(pitch * 0.339, pair ? 5.97 : 4.583), 3.914, 10.64);
    if (pond) roundLight(f, p, x, 19.216, 1.27);
    else if (f.fine) p.box(x, 20.547, 0.189, 4.193, 0.414, 0.481, stone);
    if (!j) continue;
    p.box(j * pitch, 3.1, 0.152, 1.522, h - 4.106, 0.411, brick);
    p.box(j * pitch, 19.19, 0.193, 1.827, 0.771, 0.553, stone);
  }
}

export function reservoir(f, p) {
  if (f.row !== 10713) return false;
  const { w, h, base, bearing, Y } = f,
    x = w / 2;
  if (base) {
    if (base > 31 && base + h > 50 && w > 8) {
      cornice(f, p, stone, 1.431);
      for (const a of [0.252, 0.5, 0.748])
        sash(f, p, a * w, 41.091 - base, Math.min(w * 0.185, 3.242), 4.768, stone, stone, 1);
      for (const y of [39.391, 47.382]) p.box(x, y - base, 0.196, w, 0.613, 0.672, stone);
    }
    return true;
  }
  trim(f, p);
  if (f.front && Math.abs(w - 20.92) < 0.36 && h < 23) entry(f, p);
  else if (h > 49 && w > 19) tall(f, p);
  else if (h > 35 && w > 7 && w < 12) {
    if (bearing > 300) {
      dial(f, p, x, 31.318, 3.323);
      arch(f, p, x, 3.372, 0.319, 8.561, true);
      p.apron(
        [
          [-1, 0],
          [w + 0.79, 0],
          [w + 1, 6.3],
          [-1.351, 6.3],
        ],
        0xbaa88e,
      );
    } else if (bearing < 50) for (const y of [14.39, 28.694]) sash(f, p, x, y, 1.614, 5.367, stone, granite);
    p.box(x, 25.473, 0.369, w + 0.488, 0.645, 0.883, stone);
    p.box(x, 26.115, 0.359, w + 0.215, 0.246, 0.55, granite);
  } else if (w > 7.31 && w < 12.632 && Y > 1971) rotunda(f, p);
  else if (w > 25 && h > 23) parallel(f, p, bearing > 300);
  return true;
}
