// Cambridgeport Commons. Five City solids under the land record
// for 20 Chestnut Street. The short steps of the blue-door ranges
// face the courts. Canted bays mark the street sides.
import { sash, near, portal, faces, cement } from "./neighborhood-tech-detail.mjs";
import { planter } from "./neighborhood-joinery.mjs";
const red = 0xa2523e,
  wall = 0x9a8c81,
  sill = 0x695849,
  stone = 0xdbd7cc,
  trim = 0xf0e7da,
  blue = 0x305589;
const low = {
  kind: "brick",
  tone: red,
  roof: 0x6f6962,
  use: "residential",
  floors: 3,
  groundInset: 10,
  upper: true,
  section: true,
  blank: true,
};
const high = { ...low, tone: 0x964430, roof: 0x827365, floors: 6, groundInset: 13 };
export const commons = {
  3500: { ...low, id: "748-1", name: "Chestnut and Henry townhouses", bearing: 217.2, frontWidth: 14.85 },
  3479: { ...low, id: "748-6", name: "Henry Street court", bearing: 10.9, frontWidth: 15.8 },
  3485: { ...low, id: "748-3", name: "Chestnut Street court", bearing: 217.8, frontWidth: 15.3 },
  3490: { ...high, id: "748-2", name: "20 Chestnut Street", bearing: 126.7, frontWidth: 9.5 },
  3481: { ...high, id: "748-5", name: "2 Chestnut Street", bearing: 307.2, frontWidth: 9.9 },
};
function guard(f, p, x, y, z, w) {
  p.box(x, y + 2.95, z, w, 0.14, 0.17, stone);
  p.box(x, y + 1.42, z, w, 0.13, 0.17, stone);
  p.box(x, y + 0.24, z, w, 0.13, 0.17, stone);
  const n = Math.ceil(w / (f.fine ? 2.46 : 5.5));
  for (let i = 0; i <= n; i++) p.box(x + w * (i / n - 0.5), y, z, 0.13, 3.02, 0.15, stone);
}

function walkUp(f, p, x, level) {
  p.box(x, level - 0.24, 0.24, 4.92, 9.2, 0.56, sill);
  p.box(x, level, 0.62, 4.13, 8.73, 0.29, blue);
  p.box(x, level + 0.34, 0.89, 3.83, 8.01, 0.17, 0x163871);
  p.box(x + 1.42, level + 3.32, 1.14, 0.18, 0.31, 0.19, 0xa69772);
  p.box(x, level - 0.44, 1.13, 5.72, 0.51, 2.42, cement);
  p.box(x, level + 8.74, 0.66, 5.17, 0.54, 1.52, stone);
}

// The two-storey recesses are not stair cores. Hold the windows
// apart at grade, with a small open landing above the door.
function deck(f, p) {
  const { w, h } = f,
    x = w / 2;
  f.tone = wall;
  f.kind = "wood";
  p.box(x, 0, 0.11, w, 9.82, 0.28, 0x655d55);
  const first = faces(f, 11) || faces(f, 217);
  const entryX = first ? x * 0.55 : w - x * 0.55;
  const level = Math.max(0.2, Math.min(1.27, (f.rise?.(entryX, 2.3) ?? 0) + 0.2));
  walkUp(f, p, entryX, level);
  sash(f, p, w - entryX, 2.12, 4.06, 5.56, 1, 2, stone, 0, 0.54);
  p.box(x, 9.51, 1.19, w, 0.79, 2.57, 0x7f7b73);
  p.box(x, 10.07, 1.27, w, 0.34, 2.62, stone);
  guard(f, p, x, 10.31, 2.53, w - 0.75);
  if (f.fine) planter(p, x + 0.75, 10.38, 1.61, 1.04, 0xb78a60);
  sash(f, p, x, 12.74, w - 4.73, 5.88, 3, 2, trim, 0, 0.21);
  p.box(x, h - 0.74, 0.71, w + 0.69, 0.72, 1.56, sill);
}

function semi(f, p, x, y, r) {
  const path = [];
  for (let i = 0; i <= 16; i++)
    path.push([x + r * Math.cos((i * Math.PI) / 16), y + r * 0.73 * Math.sin((i * Math.PI) / 16)]);
  p.form(path, 0.25, 0xc4c9c6);
  p.box(x, y - 0.08, 0.47, r * 2 + 0.71, 0.26, 0.97, 0x893e2a);
  if (f.fine)
    for (let i = 1; i < 6; i++) {
      const theta = (i * Math.PI) / 6;
      const rx = 0.94 * r * Math.cos(theta),
        ry = 0.7 * r * Math.sin(theta);
      p.box(x + rx / 2, y - 0.04 + ry / 2, 0.38, Math.hypot(rx, ry), 0.083, 0.14, sill, Math.atan2(ry, rx));
    }
}

function house(f, p) {
  const { w, h, base } = f;
  if (w < 3.6) return true;
  if (!base && h > 18 && h < 23.71 && w > 13 && w < 17) {
    deck(f, p);
    return true;
  }
  const clipped = base > 0;
  const street = faces(f, 281) || faces(f, 191) || faces(f, 38);
  const angled = w < 8.4 && h < 35 && h > 25;
  const triplet = !angled && w > 15.01 && w < 21;
  const point = w > 3.6 && w < 5.12 && h > 37;
  const timber = angled || (!street && !point && !triplet);
  if (timber) {
    f.kind = "wood";
    f.tone = wall;
  }
  if (point) {
    p.box(w / 2, h - 0.49, 0.32, w + 0.57, 0.5, 0.84, 0x744937);
    return true;
  }
  if (!base) p.box(w / 2, -0.7, 0.16, w, 1.84, 0.41, 0x784535);
  p.box(w / 2, h - 0.6, 0.32, w + 0.42, 0.61, 0.78, trim);
  if (!near(f) && w < 5.2) return true;
  if (triplet && street) {
    semi(f, p, w / 2, h - 7.19, w * 0.266);
  }
  const n = triplet ? 3 : Math.max(1, Math.round(w / 10.71)),
    step = w / n;
  for (let i = 0; i < n; i++) {
    const x = step * (i + 0.5);
    for (let j = 0; j < 3; j++) {
      if (j === 2 && triplet && street) continue;
      const y = 2.17 + j * 10.29 - base;
      if (y < 0 || y + 6.88 > h - 0.49) continue;
      const width = Math.min(step - 1.43, angled ? 3.93 : triplet ? 2.99 : 5.23);
      const split = width > 4.74;
      if (j === 0 && !clipped && w > 18 && !street && i === 0) {
        walkUp(f, p, x, Math.max(0.32, (f.rise?.(x, 2) ?? 0) + 0.19));
        continue;
      }
      sash(f, p, x, y, width, 6.72, split ? 2 : 1, 2, stone, 0, 0.29);
      if (f.fine) p.box(x, y - 0.33, 0.31, width + 0.47, 0.32, 0.68, sill);
      if (angled && j === 1) {
        p.box(w / 2, y - 0.77, 0.28, w, 0.33, 0.76, 0x9e8c7f);
        p.box(w / 2, y + 7.12, 0.41, w + 0.43, 0.41, 1.03, sill);
      }
    }
  }
  return true;
}

function lobby(f, p) {
  const { w } = f,
    x = w / 2;
  const main = f.row === 3490;
  const z = main ? 4.42 : 3.99;
  // Opaque side returns behind the projecting brick piers.
  for (const side of [-1, 1]) {
    const a = x + side * (x - 0.42);
    p.box(a, 0.14, z - 1.24, 1.91, 21.17, 2.42, red);
    p.box(a, 0.06, z - 1.24, 2.02, 0.61, 2.57, 0x746861);
    if (f.fine) {
      for (let y = 1.11; y < 20; y += 1.41) p.box(a, y, z, 0.11 + 1.74, 0.069, 0.062, 0x844936);
      p.box(x + side * (x - 0.84), 0.16, 0.35, 0.53, 19.16, 0.7, 0x9b958d);
    }
  }
  portal(f, p, x, w - 1.71, 9.61, stone);
  sash(f, p, x, 9.91, w - 1.66, 9.66, 2, 2, stone, 5, 0.33);
  p.box(x, 20.14, z / 2, w + 1.31, 0.76, z + 0.48, 0x945040);
  p.box(x, 20.71, z / 2, w + 1.54, 0.26, z + 0.51, stone);
  p.box(x, 9.35, 0.69, w - 1.55, 0.81, 0.43, stone);
  p.sign(x, 9.43, 0.94, w - 1.68, 0.65, main ? "20 CHESTNUT" : "2 CHESTNUT", null, 0x423628);
  p.apron?.(
    [
      [-0.67, 0.07],
      [w + 0.67, 0.07],
      [w + 0.67, main ? 12.47 : 14.11],
      [-0.67, main ? 12.61 : 14.11],
    ],
    0xceae96,
  );
}

function block(f, p) {
  const { w, h, base } = f;
  const high = h + base > 67;
  const balcony = base > 24 && base < 33 && w >= 10 && w < 16;
  const glass = w < 7.89 || balcony;
  const large = w > 19;
  if (f.front) lobby(f, p);
  if (w < 4.27) return true;
  const end = faces(f, 37) || faces(f, 191) || faces(f, 113);
  const n = Math.max(1, Math.round(w / (large ? (end ? 8.13 : 7.22) : 10.7))),
    pitch = w / n;
  for (let j = 0; j < 6; j++) {
    const y = 2.71 + j * 10.17 - base;
    if (y < 0 || y + 6.24 > h - 0.67 || (f.front && j < 2)) continue;
    if (balcony) {
      p.box(w / 2, y - 1.5, 0.19, w, 8.94, 0.41, 0x705544);
      sash(f, p, w / 2, y - 0.35, w - 2.42, 7.72, 3, 1, trim, 1, 0.44);
      p.box(w / 2, y - 1.97, 1.16, w, 0.58, 2.67, cement);
      guard(f, p, w / 2, y - 1.43, 2.37, w - 0.27);
      continue;
    }
    for (let i = 0; i < n; i++) {
      const x = pitch * (i + 0.5);
      const width = Math.min(pitch - 1.55, glass ? 4.17 : large ? 3.15 : 5.74);
      sash(f, p, x, y, width, 6.18, width > 5.1 ? 2 : 1, 2, trim, 0, 0.2);
      if (near(f)) {
        p.box(x, y - 0.22, 0.25, width + 0.37, 0.27, 0.58, sill);
        if (j < 2 || end) p.box(x, y + 6.26, 0.23, width + 0.34, 0.54, 0.54, stone);
      }
    }
  }
  if (!base) p.box(w / 2, -0.24, 0.26, w, 0.81, 0.64, sill);
  if (high) {
    p.box(w / 2, h - 2.37, 0.33, w, 0.64, 0.76, 0x743e32);
    p.box(w / 2, h - 0.66, 0.29, w + 0.61, 0.63, 0.83, 0x714739);
  } else if (h + base > 50) p.box(w / 2, h - 0.58, 0.32, w + 0.69, 0.58, 0.78, trim);
  return true;
}

export function onCommons(f, p) {
  if (f.row === 3481 || f.row === 3490) return block(f, p);
  return house(f, p);
}
