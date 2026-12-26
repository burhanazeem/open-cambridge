// Upper Massachusetts Ave. Continuous storefronts below the setbacks,
// tall angled bays and projecting wood porches.
import { cornice } from "./district-frontage.mjs";
import { archTrim, rail, disk, arched } from "./district-stonework.mjs";
import { brackets } from "./neighborhood-bays.mjs";
import { shop, cloth } from "./neighborhood-market.mjs";
import { pivot, planter } from "./neighborhood-joinery.mjs";
import { panelDoor, doubleHung, stoop, chalk, bone, coal } from "./neighborhood-porch.mjs";

const wine = 0x802634,
  pale = 0xe7decc,
  sage = 0x6a704c,
  deep = 0x433331,
  stone = 0xb4aa93,
  red = 0x77362e,
  navy = 0x434952,
  copper = 0xa38243;

function shops(f, p) {
  const { w, h, bearing, front, base } = f,
    x = w / 2;
  const corn = 0xe0d5b8;
  if (base) {
    if (w < 5 || h < 5) return true;
    const n = Math.round(w / 8.33);
    for (let j = 0; j < n; j++) doubleHung(f, p, (w * (j + 0.5)) / n, 0.82, 2.85, 5.161, chalk, deep);
    cornice(f, p, chalk, 0.92);
    return true;
  }
  if (bearing > 228 && bearing < 234 && w > 16) {
    const corner = w > 18;
    shop(f, p, "", corner ? deep : sage, {
      h: 12.017,
      trim: corn,
      entry: corner ? false : front ? 0.697 : 0.33,
      band: corner ? deep : sage,
      style: 6,
      seed: 0.616,
      accent: pale,
      sill: 1.72,
      light: false,
    });
    if (front || corner) cloth(f, p, x, 9.248, w - 0.36, wine, pale, false, 3.415);
    p.box(x, 12.035, 0.348, w, 0.59, 1.064, stone);
    p.box(x, 12.567, 0.75, w + 0.118, 0.339, 1.659, chalk);
    brackets(f, p, x, 12.01, w - 1, 8, corn, 1.279);
    if (front) {
      p.apron(
        [
          [-14.76, 2.11],
          [0.11, 2.11],
          [0.11, 0.08],
          [37.43, 0.08],
          [37.43, -37.6],
          [46.12, -37.6],
          [46.18, 13.57],
          [-14.76, 14.11],
        ],
        0xb19c8b,
      );
      // The small penthouse has no reliable vertical plane on the
      // right side of the shop. Seat both windows on the setback.
      for (const u of [20.47, 25.21])
        doubleHung(f, pivot(p, u, -8.168, 0), 0, 17.439, 2.72, 5.802, chalk, deep);
      for (const [u, z] of [
        [-7.784, -9.12],
        [6.117, -1.122],
        [22.824, -9.19],
      ]) {
        const sill = u === 6.117 ? 25.617 : 25.341;
        const q = pivot(p, u, z, 0);
        q.box(0, sill - 0.257, -1.478, 4.373, 6.938, 3.483, gray);
        q.box(0, sill + 6.68, -1.579, 4.828, 0.313, 4.113, chalk);
        doubleHung(f, pivot(q, 0, 0.294, 0), 0, sill + 0.328, 2.943, 5.354, chalk, deep);
      }
      for (const a of [w * 0.23, w * 0.42, w * 0.77]) doubleHung(f, p, a, 15.692, 2.823, 6.118, chalk, deep);
      p.box(x, 23.575, 0.416, w + 0.587, 0.436, 0.984, stone);
      p.box(x, 24.011, 0.531, w + 0.841, 0.439, 1.392, chalk);
      brackets(f, p, x, 23.682, w - 0.868, 8, bone, 1.038);
      for (const u of [3.23, 11.74]) if (f.fine) planter(p, u, 0.25, 1.623, 1.216, 0x483528, 0xc56d61);
    }
    if (corner) {
      // Small rail on the private forecourt, clear of the sidewalk edge.
      for (const z of [0.36, 3.483]) p.box(x, z, 6.43, w, 0.166, 0.17, coal);
      for (let i = 0; i <= 28; i++) p.box((i * w) / 28, 0.28, 6.43, 0.083, 3.282, 0.092, coal);
    }
    return true;
  }
  if (bearing > 139 && bearing < 143 && w > 38) {
    shop(f, p, "", deep, {
      x: 4.815,
      w: 9.511,
      h: 12,
      trim: corn,
      entry: false,
      light: false,
      style: 6,
      seed: 0.616,
    });
    p.box(x, 12.264, 0.511, w, 0.643, 1.443, chalk);
    brackets(f, p, x, 12.258, w - 0.86, 17, corn, 1.194);
    if (f.fine) {
      for (const u of [16.48, 18.455, 20.43]) {
        p.box(u, 0.691, 0.267, 1.571, 2.291, 0.667, gray);
        p.box(u, 2.827, 0.219, 1.72, 0.247, 0.888, stone);
        p.column(u, 2.886, 0.374, 0.096, 3.23, gray);
      }
    }
    return true;
  }
  return false;
}

const gray = 0x7b7c73;
function guesthouse(f, p) {
  const { w, h, front, base } = f,
    x = w / 2;
  if (front) {
    f.tone = 0x55524f;
    const a = 8.147,
      z = 3.85;
    panelDoor(f, p, a, z, 4.21, 8.308, deep, chalk);
    for (const u of [3.114, 16.173]) doubleHung(f, p, u, 5.937, 3.037, 6.21, 0xaaaaa1, navy);
    p.box(x, 13.404, 1.368, w + 0.419, 0.983, 3.119, navy);
    p.box(x, 14.261, 1.561, w + 0.76, 0.389, 3.479, bone);
    p.box(x, 0.067, 1.344, w, z - 0.08, 2.961, coal);
    p.box(x, z - 0.313, 1.48, w + 0.041, 0.317, 3.049, stone);
    stoop(f, p, a, z, 7.169, 3.19, 5.619);
    for (const b of [1.111, 4.221, 12.114, 19.083]) {
      p.column(b, z, 2.524, 0.564, 9.779, 0xb6b4a9);
      p.box(b, 12.734, 2.524, 1.05, 0.769, 1.068, chalk);
      p.box(b, 3.727, 2.524, 0.814, 0.967, 0.819, bone);
    }
    // Turn twice and miter the fabric at the two bends. The left
    // end exits through a gate just inside the neighboring shop wall.
    const end = -5.81,
      r = 3.124;
    const profile = (t) => {
      const u = r * Math.cos(t),
        h = 9.634 + r * Math.sin(t);
      return [
        [a + u, h, 2.72],
        [a + u, h, 12 + u],
        [end + u, h, 12 + u],
        [end + u, h, 18.214],
      ];
    };
    for (let i = 0; i < 16; i++) {
      const v = profile((i * Math.PI) / 16),
        w = profile(((i + 1) * Math.PI) / 16);
      for (let j = 0; j < 3; j++) p.form([v[j], v[j + 1], w[j + 1], w[j]], 0, wine, "plan");
    }
    p.apron(
      [
        [end - 3.05, 9],
        [a + 3.11, 9],
        [a + 3.11, 15.04],
        [end + 3, 15.04],
        [end + 3, 19.04],
        [end - 3.05, 19.04],
      ],
      0xb5a792,
    );
    for (const side of [-1, 1]) {
      for (const u of [end + side * r, a + side * r]) p.column(u, -0.227, 12 + side * r, 0.178, 9.894, navy);
      p.column(end + side * r, -0.227, 18.187, 0.178, 9.894, navy);
      p.box((end + a) * 0.5 + side * r, 8.687, 12 + side * r, a - end, 1.008, 0.067, wine);
      const z = 12 + side * r;
      p.box(end + side * r, 8.687, (z + 18.23) / 2, 0.073, 1.008, 18.23 - z, wine);
      p.box(a + side * r, 8.687, (z + 2.72) / 2, 0.073, 1.008, z - 2.72, wine);
    }
    p.sign((end + a) * 0.5 + r, 8.72, 15.267, 11.683, 0.912, "GUEST HOUSE", null, bone);
    return true;
  }
  if (w > 20) return false;
  const trim = 0x626a78;
  if (h > 18) {
    const n = w > 10 ? 3 : w > 6.19 ? 2 : 1;
    const step = w / n;
    for (let k = 0; k < (base ? 2 : 3); k++) {
      const y = (base ? 1.688 : 5.294) + k * 10.909;
      if (y + 6.54 > h) continue;
      for (let i = 0; i < n; i++)
        doubleHung(f, p, (i + 0.5) * step, y, Math.min(step - 0.77, 3.027), 5.673, trim, chalk);
    }
    cornice(f, p, navy, 1.39);
    for (const y of [13.593, 33.286])
      if (y > base && y < base + h - 1) p.box(x, y - base, 0.171, w, 0.963, 0.546, trim);
    if (base && w > 10) {
      archTrim(p, x, 17.684, 0.414, 1.765, 1.677, 0.238, trim);
      disk(p, x, 19.654, 0.484, 0.231, trim);
    }
  }
  return true;
}

function veranda(f, p) {
  const { w, h, base, bearing } = f,
    x = w / 2;
  if (base) return true;
  if (!f.front) {
    if (w < 7 && h > 21 && h < 26 && bearing > 161 && bearing < 291) {
      doubleHung(f, p, x, 14.373, 2.648, 5.884, red, deep);
      p.box(x, 11.888, 0.174, w, 1.458, 0.432, deep);
      cornice(f, p, red, 1.09);
      return true;
    }
    return false;
  }
  const a = 1.611;
  for (const s of [-1, 1]) rail(p, a, 33.136, a + s * 12.441, 24.323, 0.221, 0.543, 0.892, deep);
  arched(p, a, 29.583, 0.197, 1.228, 1.214, 26.542, navy);
  archTrim(p, a, 29.583, 0.339, 1.22, 1.23, 0.263, red);
  p.glass(a, 26.731, 0.237, 2.317, 2.843, 0);
  p.box(a, 26.448, 0.245, 3.136, 0.328, 0.713, red);
  for (const s of [-1, 1]) p.box(a + s * 1.337, 26.512, 0.242, 0.213, 3.139, 0.412, red);
  for (const u of [3.127, 10.471]) doubleHung(f, p, u, 14.479, 2.919, 5.933, red, deep);
  // The enclosed ground-floor porch crosses the left bay at its toe.
  const z = 6.38;
  p.box(a, 0.113, z / 2, 24.377, 3.536, z, 0xb27b4e);
  p.box(a, 3.461, z / 2, 24.65, 0.394, z + 0.297, red);
  p.box(a, 3.76, z / 2, 24.356, 8.66, z, 0x897862);
  p.box(a, 12.092, z / 2, 25.216, 0.642, z + 1.353, red);
  p.box(a, 12.624, z / 2, 25.632, 0.239, z + 1.974, deep);
  const q = pivot(p, 0, z + 0.013, 0);
  for (let i = 0; i < 4; i++) doubleHung(f, q, 1.668 + i * 3.344, 5.514, 2.832, 5.451, red, bone);
  for (const u of [-9.661, -0.228, 13.019]) q.box(u, 3.614, 0.122, 0.529, 8.772, 0.684, deep);
  panelDoor(f, q, -5.04, 3.826, 3.879, 7.579, red, bone);
  for (const v of [-8.221, -1.928]) q.glass(v, 5.193, 0.144, 1.316, 5.882, 0);
  stoop(f, p, -5.04, 3.82, 5.44, z + 1.81, 5.369);
  p.apron(
    [
      [-7.384, 8],
      [-2.511, 8],
      [-2.511, 36.124],
      [-7.384, 36.124],
    ],
    0xac9d8a,
  );
  for (const s of [-1, 1]) {
    const side = pivot(p, a + s * 12.193, z * 0.5, (s * Math.PI) / 2);
    doubleHung(f, side, 0, 5.496, 4.656, 5.41, red, bone);
  }
  return true;
}

export function avenue(f, p) {
  if (f.row === 13150) return shops(f, p);
  if (f.row === 12942) return guesthouse(f, p);
  if (f.row === 12860) return veranda(f, p);
  return false;
}
