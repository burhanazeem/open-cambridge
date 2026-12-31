// The shops at Western and Hews. The City walls form a sharp point
// at the intersection. Below the red hood the shop door crosses it.
import { signature } from "../homes/roof-levels.mjs";
import { pivot } from "../neighborhood-joinery.mjs";
import { arcade } from "./arcade.mjs";
import { facing, letters, light } from "./joinery.mjs";

export const westernMarket = {
  4727: {
    address: "317 Western Ave",
    bearing: 170.97,
    frontWidth: 55.72,
    kind: "brick",
    tone: 0x935541,
    minW: 3,
    minH: 5,
    floors: 1,
    requiresTerrain: true,
    roof: 0x777774,
    displayShape: slope,
    paint: exterior,
    exteriorNote:
      "The parcel says 323 Western. City points for 317, 319, 321 and 321-A fall on this block. An archived assessor view shows three entrances, including one across the corner. The striped and red awnings also appear in the 2024 City view. The lettering recalls the older photo. Shop fittings, recess depths and hidden portions are estimates.",
  },
};

// Lower the two roof planes behind the cornice. The holdout test uses
// every third three-foot cell of the 2021 building returns. Keep the
// 2010 wall ends, the step between the roofs and all ground vertices.
function slope(shape, size) {
  if (signature(shape) !== 3515089734) return shape;
  const v = shape.vertices.slice();
  for (const [i, level] of [
    [11, 15.444], [0, 15.332], [2, 13.108], [5, 13.076],
    [4, 10.173], [6, 10.072], [14, 10.04], [15, 10.14],
  ]) v[3 * i + 2] = size.base + level;
  return { ...shape, vertices: v };
}

const blue = 0x245059,
  pine = 0x21453e,
  dark = 0x213538,
  oak = 0x8b392d,
  cream = 0xfff1cd,
  linen = 0xe9dfc6,
  stone = 0xa49684,
  bronze = 0x4d433b,
  scarlet = 0xb71e29;
const halfTurn = ((170.97 - 100.51) * Math.PI) / 360;
const cut = 3.78;

// Both lengths of the fabric, its rolled shoulder and the cap above
// it meet on the bisector. The brick continues beyond the Hews window.
function corner(f, p, front) {
  const end = front ? f.w : 0;
  const point = (y, d) => [end + (front ? 1 : -1) * d * Math.tan(halfTurn), y, d];
  const start = front ? 43.01 : 13.41;
  const fold = ([y, d], [top, z], color) => {
    p.form([[start, y, d], point(y, d), point(top, z), [start, top, z]], 0, color,
      Math.abs(z - d) > Math.abs(y - top) ? "plan" : "wall");
  };
  const section = [[10.13, 2.41], [13.13, 2.41], [13.69, 2.28],
    [14.18, 1.92], [14.54, 1.38], [14.69, 0.76], [14.69, 0.03]];
  for (let i = 1; i < section.length; i++) fold(section[i - 1], section[i], scarlet);
  p.form([[start, 10.13, 0], ...section.map(([y, d]) => [start, y, d])], 0, scarlet, "side");
  fold([10.13, 2.41], [10.13, 2.33], 0x811a23);
  const x = (start + point(0, 2.4)[0]) / 2;
  letters(f, p, x, 12.02, 2.44, 13.25, 0.96, "WESTERN MARKET", cream);
  letters(f, p, x, 11.06, 2.44, 12.65, 0.63, "CONVENIENCE STORE", linen);
  letters(f, p, x, 10.36, 2.44, 10.33, 0.45, "TROPICAL FOODS", cream);
  if (f.fine) {
    for (const y of [10.22, 13.04]) fold([y, 2.422], [y + 0.04, 2.422], 0xd14843);
    p.box(start, 10.27, 1.16, 0.079, 0.088, 2.29, bronze);
    p.box(start, 10.13, 2.42, 0.06, 3.06, 0.057, 0x861722);
  }
  const length = front ? f.w : 14.07;
  const mid = front ? end / 2 : length / 2;
  p.box(mid, 14.5, -0.23, length, 1.89, 0.52, 0x896451);
  for (const [y, h, d, color] of [
    [14.28, 0.27, 0.46, linen], [14.54, 0.87, 0.24, stone], [15.37, 0.37, 1.13, dark],
    [15.74, 0.14, 1.19, bronze], [15.88, 0.55, 0.47, 0x786055], [16.41, 0.12, 0.58, bronze],
  ]) {
    const extra = d * Math.tan(halfTurn);
    p.box(mid + (front ? 1 : -1) * extra / 2, y, d / 2, length + extra, h, d, color);
  }
  if (f.fine) {
    const n = front ? 35 : 9;
    for (let i = 0; i < n; i++) {
      const u = ((i + 0.5) * length) / n;
      p.box(u, 14.94, 0.54, 0.32, 0.42, 0.68, bronze);
      p.box(u, 15.22, 0.61, 0.45, 0.14, 0.72, linen);
    }
  }
  const width = front ? 6.05 : 7.69, center = front ? 47.23 : 8.69;
  p.box(center, 0, 0.07, width + 0.55, 10.39, 0.204, pine);
  light(f, p, center, 3.61, width, 6.73, { z: 0.265, kind: 2, frame: bronze, rows: 2, split: 0.82 });
  p.box(center, 3.32, 0.31, width + 0.49, 0.27, 0.41, stone);
  if (f.fine) {
    // Interior grille under the transom, with an uninterrupted sill.
    const bars = front ? 10 : 13;
    for (let i = 1; i < bars; i++)
      p.box(center + width * (i / bars - 0.5), 3.68, 0.317, 0.03, 5.38, 0.039, bronze);
    for (const y of [4.92, 6.28, 7.64])
      p.box(center, y, 0.315, width, 0.048, 0.039, bronze);
  }
}

function diagonal(f, p) {
  const half = cut * Math.cos(halfTurn), depth = cut * Math.sin(halfTurn);
  const q = pivot(p, f.w - depth * Math.sin(halfTurn), -depth * Math.cos(halfTurn), halfTurn);
  // Omit only the small corner below the sign. Close the opening at
  // the actual thresholds instead of pushing two copies of the door in.
  const y = (f.rise?.(f.w - 1.6, -1.49) ?? 0) + 0.38;
  q.box(0, y - 0.73, 0.46, 2 * half + 0.05, 0.74, 1.03, stone);
  q.box(0, y - 0.19, -0.146, 2 * half + 0.09, 10.59 - y, 0.314, bronze);
  q.box(-0.32, y, 0.102, 4.17, 8.32, 0.169, dark);
  q.glass(-0.32, y + 0.56, 0.208, 3.04, 7.28, 3, 0.38);
  q.box(-0.32, y + 0.025, 0.207, 3.41, 0.38, 0.097, stone);
  q.box(-0.32, y + 8.42, 0.045, 3.36, 1.25, 0.13, dark);
  if (f.fine) {
    q.box(1.05, y + 2.39, 0.359, 0.075, 1.8, 0.081, linen);
    for (const h of [2.41, 4.13]) q.box(1.05, y + h, 0.275, 0.089, 0.082, 0.16, bronze);
    for (const x of [-1.94, 1.3]) q.box(x, y + 0.44, 0.207, 0.15, 7.62, 0.083, stone);
  }
  p.form([[f.w - cut, 10.35, 0], [f.w, 10.35, 0],
    [f.w + cut * Math.sin(Math.PI / 2 - halfTurn * 2), 10.35, -cut * Math.sin(halfTurn * 2)]],
    0, bronze, "plan");
}

// Recess floors share the same grade as the sidewalk. The green
// entrance is deeper than the left-hand shop with the red panel door.
function lobby(f, p, x, w, depth, top, tone) {
  const y = (f.rise?.(x, -depth) ?? 0) + 0.42;
  p.box(x, y - 0.73, -depth / 2, w + 0.09, 0.731, depth + 0.41, stone);
  p.box(x, top - 0.15, -depth / 2, w, 0.165, depth + 0.22, linen);
  for (const d of [-1, 1]) {
    p.box(x + d * w / 2, y - 0.28, -depth / 2, 0.22, top - y + 0.26, depth + 0.34, tone);
    if (tone === pine)
      p.glass(x + d * (w / 2 - 0.13), y + 2.72, -depth / 2, depth - 0.35, 5.91, 2, 0.61, d * -Math.PI / 2);
  }
  const z = 0.25 - depth;
  p.box(x, y, z - 0.164, w, top - y - 0.16, 0.202, dark);
  p.box(x, y + 0.04, z, 3.46, 7.77, 0.147, tone === pine ? pine : oak);
  if (tone === pine) {
    p.glass(x, y + 0.56, z + 0.09, 2.95, 6.93, 3, 0.493);
    for (const d of [-1, 1]) p.glass(x + d * 2.46, y + 2.67, z, 1.13, 4.83, 2, 0.37);
  } else {
    light(f, p, x, y + 4, 2.86, 3.26, { z: z + 0.11, frame: oak });
    p.box(x, y + 0.63, z + 0.08, 2.77, 2.76, 0.076, 0x612d27);
    light(f, p, x, y + 8.12, 3.18, 2.21, { z: z + 0.072, frame: linen, cols: 2 });
  }
  if (f.fine) {
    p.box(x + 1.27, y + 2.78, z + 0.19, 0.107, 1.43, 0.11, linen);
    for (const h of [2.8, 4.14]) p.box(x + 1.27, y + h, z + 0.12, 0.1, 0.073, 0.13, bronze);
  }
}

function dining(f, p) {
  const x = 33.68;
  lobby(f, p, x, 7.08, 3.52, 10.84, pine);
  for (const [a, w] of [[27.43, 4.81], [39.97, 4.96]]) {
    p.box(a, -0.14, 0.096, w + 0.25, 11.87, 0.21, pine);
    light(f, p, a, 3.81, w - 0.28, 6.87,
      { frame: linen, cols: 2, rows: 2, split: 0.48, z: 0.318, kind: 2, bar: 0.21 });
    p.box(a, 3.58, 0.286, w + 0.21, 0.25, 0.32, linen);
    if (f.fine) {
      for (const u of [-1, 0, 1]) p.box(a + u * (w / 2 - 0.16), 1.01, 0.245, 0.105, 2.39, 0.149, linen);
      for (const y of [1, 3.32]) p.box(a, y, 0.241, w - 0.22, 0.12, 0.126, linen);
    }
  }
  p.box(x, 12.31, 0.241, 9.07, 1.88, 0.174, linen);
  p.box(x, 12.29, 0.34, 9.07, 0.62, 0.059, 0xaa362b);
  letters(f, p, x, 13.04, 0.36, 7.51, 0.94, "Basta Pasta", dark);
  letters(f, p, x, 12.36, 0.383, 6.32, 0.42, "TRATTORIA", cream);
  const left = 24.33, span = 18.43, n = f.fine ? 67 : 33;
  for (let i = 0; i < n; i++) {
    const a = left + span * i / n, b = left + span * (i + 1) / n;
    p.form([[a, 12.31, 0.29], [b, 12.31, 0.29], [b, 10.19, 3.28], [a, 10.19, 3.28]], 0,
      i % 2 ? linen : pine, "plan");
  }
  for (const u of [left, left + span])
    p.form([[u, 12.31, 0.23], [u, 10.14, 3.31], [u, 10.14, 0.23]], 0, pine, "side");
  p.box(left + span / 2, 10.02, 3.24, span + 0.09, 0.2, 0.2, linen);
  p.box(left + span / 2, 9.04, 3.217, span, 1.01, 0.112, pine);
  if (f.fine) for (let i = 0; i < 28; i++) {
    const a = left + span * i / 28, b = a + span / 28;
    p.form([[a, 9.09], [a, 9.02], [a + 0.16, 8.91], [b - 0.16, 8.91], [b, 9.02], [b, 9.09]], 3.246, pine);
  }
  letters(f, p, x, 9.16, 3.31, 5.11, 0.75, "Basta Pasta", cream);
}

function exterior(f, p) {
  if (f.front) {
    f.recess = arcade(f, 11.73, [
      [-Infinity, 17.59, 0], [17.59, 23.31, 2.01], [23.31, 30.14, 0],
      [30.14, 37.22, 3.52, 10.84], [37.22, f.w - cut, 0], [f.w - cut, Infinity, null, 10.35],
    ]);
    p.box(21.81, 11.71, 0.057, 42.46, 2.66, 0.18, blue);
    p.box(9.69, -0.25, 0.061, 15.94, 12.17, 0.19, blue);
    for (const [x, w, cols] of [[4.7, 3.42, 2], [9.94, 5.17, 3], [15.12, 3.36, 2]]) {
      light(f, p, x, 4.61, w, 6.89, { cols, frame: linen, kind: 2, z: 0.282 });
      if (!f.fine) continue;
      p.box(x, 1.07, 0.184, w + 0.1, 2.72, 0.14, stone);
      p.box(x, 1.25, 0.218, w - 0.31, 2.35, 0.147, blue);
      p.box(x, 1.1, 0.292, 0.143, 2.57, 0.088, linen);
    }
    p.box(20.45, 11.88, 0.28, 6.21, 2.18, 0.214, linen);
    letters(f, p, 20.45, 12.88, 0.401, 5.17, 0.56, "BARBER SHOP", dark);
    if (f.fine) for (const u of [17.72, 23.18])
      for (let i = 0; i < 7; i++) p.box(u, 12.09 + i * 0.229, 0.411, 0.262, 0.169, 0.049,
        i % 2 ? oak : blue, -0.43);
    lobby(f, p, 20.45, 5.72, 2.01, 11.73, blue);
    // Walk 2568 retreats at the striped awning and across the point.
    p.apron([[26.72, 0], [44.41, 0], [44.41, 1.08], [26.72, 0.48]], 0xbfbcb3);
    p.apron([[f.w - cut, 0], [f.w, -2.98], [f.w + 0.58, -2.98], [f.w, 0]], 0xbfbcb3);
    dining(f, p);
    diagonal(f, p);
    corner(f, p, true);
  } else if (facing(f, 100.51) && f.w > 46) {
    f.recess = arcade(f, 10.35, [[-Infinity, cut, null], [cut, Infinity, 0]]);
    corner(f, p, false);
    // Exposed end of the stepped cornice above the lower side roof.
    p.form([[14, 14.59], [46.59, 13], [46.59, 13.24], [14, 14.83]], 0.06, bronze);
  }
  return true;
}
