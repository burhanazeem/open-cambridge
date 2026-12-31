// 476-23. The green upper storey is narrower behind the front room.
// The shutters face Putnam and the yard, leaving the side sash plain.
import { signature } from "../homes/roof-levels.mjs";
import { pivot } from "../neighborhood-joinery.mjs";
import { arcade } from "./arcade.mjs";
import { facing, letters, light } from "./joinery.mjs";
import { roofAt } from "./shed-parts.mjs";

export const putnamCafe = {
  5263: {
    bearing: 96.29,
    frontWidth: 36.04,
    floors: 2,
    minW: 2.2,
    minH: 5,
    seams: true,
    requiresTerrain: true,
    kind: "wood",
    tone: 0x567866,
    roof: 0x555456,
    displayShape: decks,
    paint: exterior,
    exteriorNote:
      "The archived assessor view shows the entrance, striped fabric and four shuttered windows. The shutters are red in the 2024 City view. Circus Cooperative Cafe lists 31 Putnam as its address. The lettering is illustrative. Hidden openings, window recesses and the rear fittings are estimates.",
  },
};

// The roof of the rear wing drops to the yard. Only the elevations
// on the two measured planes change. Even the short corner returns
// and both levels of the step at 47.23 ft keep their original plan.
function decks(shape, size) {
  if (signature(shape) !== 264945216) return shape;
  const v = shape.vertices.slice();
  for (const [i,h] of [
    [2,25.023], [3,25.021], [5,25.006], [7,24.985], [9,25.004], [11,25.006],
    [13,25.061], [14,25.078], [15,9.581], [16,9.631], [19,9.101], [21,9.152],
  ]) v[i * 3 + 2] = size.base + h;
  return { ...shape, vertices: v };
}

const ivory = 0xeee5c8,
  white = 0xf7efe0,
  putty = 0xc2b48e,
  berry = 0x963e32,
  plum = 0x542c37,
  deep = 0x36252b,
  gold = 0xb58d4f,
  iron = 0x494543,
  zinc = 0x898782,
  sage = 0x799464;

function shuttered(f, p, x, y, w, h, shutters) {
  light(f, p, x, y, w, h, { rows: 2, frame: white, bar: 0.143, z: 0.213 });
  for (const d of [-1,1]) {
    p.box(x + d * (w / 2 + 0.183), y - 0.22, 0.177, 0.324, h + 0.46, 0.273, white);
    if (!shutters) continue;
    const u = x + d * (w / 2 + 1.034);
    p.box(u, y - 0.32, 0.116, 1.284, h + 0.68, 0.192, berry);
    if (f.fine) {
      for (const dx of [-0.57,0.57]) p.box(u + dx, y - 0.335, 0.206, 0.149, h + 0.72, 0.141, berry);
      const count = Math.floor(h / 0.236);
      for (let i = 0; i < count; i++) p.box(u, y + i * h / count, 0.24, 1.028, 0.095, 0.074, 0x76372e);
    }
  }
  for (const at of [y - 0.33,y + h]) p.box(x, at, 0.157, w + 0.76, 0.32, 0.42, white);
}

function entablature(f, p, run) {
  const half = run / 2;
  p.box(half, 22.21, 0.104, run, 2.8, 0.271, ivory);
  for (const [y, height, d, color] of [
    [22.21,0.133,0.434,putty], [23.12,0.135,0.456,putty], [24.16,0.206,0.604,ivory],
    [24.81,0.175,1.126,putty], [24.97,0.278,1.36,ivory], [25.22,0.119,1.416,iron],
  ]) p.box(half, y, d / 2 - 0.033, run + Math.min(1.81,d), height, d, color);
  const n = Math.round(run / 1.74);
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * run / n;
    p.box(x, 24.39, 0.53, 0.35, 0.46, 0.78, ivory);
    if (f.fine) p.box(x, 24.67, 0.65, 0.493, 0.187, 0.842, white);
  }
  if (f.fine) for (let i = 0; i < n * 5; i++)
    p.box((i + 0.5) * run / (n * 5), 23.78, 0.298, 0.168, 0.41, 0.237, ivory);
}

function canvas(f, p) {
  const left = 0.9, right = f.w - 0.93, count = f.fine ? 37 : 29;
  const color = [0x533440, 0x3b5352, 0x402c37, 0x364548];
  for (let i = 0; i < count; i++) {
    const a = left + (i / count) * (right - left), b = left + ((i + 1) / count) * (right - left);
    const fill = color[i % 4];
    const seam = f.fine ? 0.061 : 0;
    const stripe = (l, r, c) => p.form([[l,11.64,0.49], [r,11.64,0.49], [r,9.57,3.39], [l,9.57,3.39]], 0, c, "plan");
    stripe(a, b - seam, fill);
    if (seam) stripe(b - seam, b, putty);
    p.form([[a,9.61], [b,9.61], [b,8.74], [b - 0.127,8.62], [a + 0.153,8.62], [a,8.74]], 3.377, fill);
    if (seam) p.box(b - seam / 2, 8.714, 3.378, seam, 0.865, 0.041, putty);
  }
  p.box(f.w / 2, 11.58, 0.435, right - left + 0.64, 0.216, 0.569, iron);
  for (const x of [left,right]) {
    p.form([[x,9.57,0.41], [x,11.64,0.41], [x,9.57,3.39]], 0, plum, "side");
    p.box(x, 9.54, 1.847, 0.115, 0.131, 3.061, iron);
  }
  p.box(f.w / 2, 9.49, 3.35, right - left + 0.17, 0.116, 0.113, plum);
}

function shop(f, p) {
  const left = 14.06, right = 22.53, back = 3.43;
  f.recess = arcade(f, 10.54, [[-Infinity, left, 0], [left, right, back], [right, Infinity, 0]]);
  p.box(f.w / 2, 11.64, 0.115, f.w, 2.22, 0.346, ivory);
  p.box(f.w / 2, 13.66, 0.203, f.w + 0.19, 0.22, 0.655, white);
  p.box(f.w / 2, 13.38, 0.203, f.w, 0.234, 0.483, putty);
  p.box(f.w / 2, 11.79, 0.184, f.w + 0.17, 0.17, 0.587, plum);
  p.box(18.29, 12.027, 0.329, 21.68, 1.23, 0.192, 0x426656);
  letters(f, p, 18.29, 12.12, 0.459, 18.227, 1.01, "CIRCUS COOPERATIVE CAFE", white);
  for (const x of [7.04,29.55]) {
    p.box(x, 12.979, 0.561, 0.133, 0.148, 1.169, iron);
    p.box(x, 12.68, 1.115, 0.524, 0.322, 0.588, gold);
  }
  // Walk 2542 stops about two feet from the glass. Continue its edge
  // to the shop, then seat the threshold above the high end of the slope.
  p.apron([[0, 0], [f.w, 0], [f.w, 1.98], [6.3, 2.19], [3.2, 1.78], [0, 2]], 0xc5c0b8);
  const y = (f.rise?.(left, 0.52) ?? 0) + 0.418;
  p.box(18.295, y - 0.735, -1.477, right - left + 0.11, 0.737, 3.95, 0x9a9085);
  p.box(18.295, 10.455, -1.52, right - left, 0.113, 3.92, plum);
  p.box(18.295, y, -back + 0.11, right - left, 10.57 - y, 0.247, deep);
  p.box(18.295, y + 0.052, -back + 0.238, 3.91, 7.761, 0.184, gold);
  p.glass(18.295, y + 0.53, -back + 0.342, 3.42, 6.91, 3, 0.264);
  p.glass(18.295, y + 7.98, -back + 0.252, 3.5, 1.822, 2, 0.607);
  if (f.fine) {
    p.box(19.871, y + 2.52, -back + 0.53, 0.11, 1.62, 0.136, ivory);
    for (const t of [2.58,4.09]) p.box(19.871, y + t, -back + 0.411, 0.118, 0.12, 0.211, gold);
  }
  for (const side of [-1,1]) {
    const jamb = side < 0 ? left : right, outside = side < 0 ? 0.81 : f.w - 0.86;
    const x = (jamb + outside) / 2, w = Math.abs(outside - jamb);
    const q = pivot(p, jamb, 0.28, side * -Math.PI / 2);
    // Local x along the entrance return runs into the building on
    // the left, towards the window on the right.
    const c = -side * 1.83;
    q.box(c, y - 0.38, -0.066, 3.84, 10.847 - y, 0.199, plum);
    q.glass(c, 3.19, 0.051, 3.093, 6.78, 2, 0.701);
    p.glass(18.295 + side * 2.91, 3.19, -back + 0.251, 1.337, 6.78, 2, 0.651);
    p.box(x, -0.46, 0.163, w + 0.279, 11.48, 0.457, plum);
    light(f, p, x, 3.187, w - 0.912, 7.04, { z: 0.514, kind: 2, frame: gold });
    p.box(x, 3.03, 0.528, w - 0.751, 0.147, 0.255, gold);
    for (const u of [jamb, outside]) {
      p.box(u, -0.15, 0.408, 0.642, 10.77, 0.315, deep);
      p.box(u, 3.08, 0.567, 0.237, 7.21, 0.131, sage);
    }
    for (let i = -1; i <= 1; i++) {
      p.box(x + i * w * 0.305, 0.614, 0.388, w * 0.275, 2.142, 0.106, deep);
      p.box(x + i * w * 0.305, 0.787, 0.463, w * 0.244, 1.791, 0.071, plum);
    }
  }
  canvas(f,p);
}

function roof(f, p) {
  if (!f.roof || f.dist > 312) return;
  const at = roofAt(f);
  const h = at(7.79,28.1);
  if (h < 24 || h > 26) return;
  p.box(7.79, h - 0.112, -28.1, 3.61, 0.95, 3.66, zinc);
  p.box(7.79, h + 0.833, -28.1, 3.91, 0.137, 3.9, white);
  p.box(7.79, h + 0.967, -28.1, 3.34, 0.125, 3.34, 0xaabbc0);
  const flue = at(18.84,44.07);
  if (flue > 24 && flue < 26) {
    p.box(18.84, flue - 0.125, -44.07, 1.73, 4.063, 1.313, 0x895245);
    p.box(18.84, flue + 3.89, -44.07, 1.91, 0.306, 1.54, putty);
  }
}

function exterior(f, p) {
  if (f.front) {
    shop(f, p);
    for (const x of [5.56, 14.22, 22.66, 30.83]) shuttered(f, p, x, 15.91, 3.21, 5.518, true);
    entablature(f, p, f.w);
    roof(f, p);
  } else if (facing(f, 6.29) && f.w > 34) {
    for (const x of [13.26, 19.27, 24.15]) shuttered(f, p, x, 16.02, 2.73, 5.33, false);
    p.box(f.w / 2, 24.51, 0.073, f.w, 0.393, 0.291, white);
  } else if (facing(f, 6.29) && f.w > 12 && f.w < 13) {
    shuttered(f, p, 3.77, 15.91, 2.92, 5.49, false);
    p.box(2.68, 11.68, 0.052, 5.36, 2.13, 0.391, ivory);
    entablature(f, p, 5.46);
  } else if (facing(f, 276.29) && f.base > 8) {
    for (const x of [3.65, 10.76, 18.35]) shuttered(f, p, x, 5.63, 2.85, 5.33, true);
    p.box(25.32, 0, 0.117, 3.59, 8.09, 0.263, white);
    light(f, p, 25.32, 3.69, 2.42, 3.21, { frame: white, rows: 2, cols: 2, z: 0.369 });
  }
  return true;
}
