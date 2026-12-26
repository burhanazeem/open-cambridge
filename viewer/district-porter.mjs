// Looking across the T plaza. Use the setbacks of the 3D model on Mass Ave
// and keep the returns of the curved Galleria in their surveyed planes.
import { shopRow } from "./district-shop.mjs";
import { cornice, sash } from "./district-frontage.mjs";
import { rail } from "./district-stonework.mjs";

const ink = 0x272e32,
  bronze = 0x493832,
  zinc = 0x565e65,
  bright = 0xefebe1,
  cream = 0xddd0bb,
  sandstone = 0xb6a691,
  red = 0xb32229,
  pine = 0x314e45;

function shopGlass(f, p, a, b, bottom, top, depth, every, frame, kind, seed, door = -1) {
  const n = Math.max(1, Math.round((b - a) / every)),
    w = (b - a) / n;
  p.box((a + b) / 2, bottom, depth, b - a, top - bottom, 0.29, frame);
  for (let i = 0; i < n; i++) {
    const x = a + w * (i + 0.5),
      entry = i === door;
    p.glass(
      x,
      bottom + (entry ? 0.39 : 0.59),
      depth + 0.16,
      w - 0.21,
      top - bottom - 0.83,
      entry ? kind + 1 : kind,
      seed,
    );
    if (!f.fine) continue;
    p.box(x - w / 2, bottom, depth + 0.18, 0.178, top - bottom, 0.325, frame);
    if (entry) p.box(x + w * 0.29, bottom + 2.7, depth + 0.38, 0.15, 2.1, 0.16, cream);
  }
}

// The Mass Ave side is stepped twice below the third storey. Its narrow
// uninterrupted left pier is the origin for the projecting glazed base,
// the middle ribbon and both taller wings.
export function hotel(f, p) {
  const { box, glass, sign } = p,
    { w, h, bearing, fine } = f;
  if (f.front) {
    shopGlass(f, p, -12.25, 113.44, 0.09, 9.2, 10.23, 4.32, ink, 6, 0.57, 13);
    box(50.64, 8.15, 10.56, 126.18, 1.16, 0.91, ink);
    box(50.64, 9.31, 10.74, 126.25, 0.16, 1.21, zinc);
    for (const x of [-11.6, 4, 17.8, 33.5, 49, 66, 82.7, 97.4, 112.5]) {
      box(x, -0.34, 10.52, 1.09, 8.76, 0.92, zinc);
      box(x, -0.3, 10.67, 1.23, 1.28, 0.94, sandstone);
    }
    box(57.5, 7.91, 12.46, 16.56, 0.65, 4.63, ink);
    box(57.5, 8.54, 14.72, 16.56, 0.1, 0.19, sandstone);
    sign(89.38, 8.02, 11.04, 14.35, 1.42, "CAFFÈ NERO", null, bright);
    shopGlass(f, p, 5.62, 93.43, 9.31, 17.82, 4.36, 5.4, zinc, 1);
    box(49.53, 17.42, 4.66, 88.12, 0.53, 0.81, ink);
    box(49.53, 16.08, 4.58, 87.96, 1.44, 0.71, zinc);
    for (const [start, end, n, z] of [
      [-12.24, 5.65, 2, 5.62],
      [93.4, 116.46, 3, 5.71],
    ]) {
      const pitch = (end - start) / n,
        middle = (start + end) * 0.5;
      box(middle, 9.19, z, end - start, 33.31, 0.29, zinc);
      for (let i = 0; i < n; i++) {
        const x = start + (i + 0.5) * pitch;
        for (const y of [11.01, 21.69, 32.52]) {
          glass(x, y, z + 0.17, pitch - 0.93, 7.71, 0);
          box(x, y - 0.47, z + 0.31, pitch - 0.61, 0.43, 0.64, ink);
          if (fine) box(x - 0.93, y, z + 0.24, 0.21, 7.81, 0.27, ink);
        }
        box(start + i * pitch, 9.35, z + 0.29, 0.46, 33.02, 0.53, ink);
      }
      box(middle, 42.17, z + 0.28, end - start + 0.27, 0.42, 0.71, ink);
    }
    for (const y of [17.96, 40.91, 52.32]) box(49.53, y, 0.23, 99.5, 0.49, 0.72, zinc);
    // A darker metal cap and paired top lights below the roof ridge.
    box(49.53, 41.38, 0.071, 99, 10.97, 0.18, 0x484f54);
    for (let i = 0; i < 8; i++) {
      const x = 11.54 + i * 10.86;
      for (const y of [20.22, 31.22]) sash(f, p, x, y, 6.05, 7.67, ink, zinc, 0, 2);
      box(x, 42, 0.48, 8.12, 9.14, 0.89, zinc);
      box(x, 50.93, 0.63, 8.5, 0.51, 1.57, ink);
      glass(x, 42.8, 0.97, 6.5, 7.19, 0);
      box(x, 42.64, 1, 0.2, 7.44, 0.23, ink);
    }
    // The address is ordinary type, without using the hotel's mark.
    box(57.56, 9.15, 4.88, 16.71, 5.98, 0.76, ink);
    sign(57.56, 10.81, 5.29, 15.42, 2.66, "HOTEL 1868", null, bright);
    return true;
  }
  if (f.base || w < 16 || (bearing > 68 && bearing < 88)) return true;
  if (bearing > 330) {
    f.kind = "metal";
    f.tone = zinc;
    shopGlass(f, p, 0, w, 0.07, 9.05, 0.15, 4, ink, 6, 0.57, 2);
    box(w / 2, 9.04, 1.56, w, 0.58, 3.61, ink);
    sign(10.5, 9.53, 0.19, 16, 2.11, "CAFFÈ NERO", null, bright);
  } else if (bearing > 240) {
    box(w / 2, 0, 0.12, w - 1, 9.71, 0.38, 0x222325);
    for (let i = 0; i <= 8; i++) box(0.81 + ((w - 1.62) * i) / 8, -0.21, 0.46, 1.59, 10.61, 0.98, sandstone);
  }
  const bays = Math.max(1, Math.round(w / 11.1));
  for (let i = 0; i < bays; i++)
    for (const y of [h - 21.02, h - 10.46])
      sash(f, p, ((i + 0.5) * w) / bays, y, 4.76, 7.46, ink, zinc, 0, 2);
  cornice(f, p, zinc);
  return true;
}

// The first eight units run from 1 to 23 White Street. Follow the
// lease-plan sequence around the small dog-leg and into the grocery wing.
const white = [
  [37, "DUNKIN’", 0x78344b, 0xb55838],
  [32, "PANERA BREAD", 0x52603a, pine],
  [24, "SOUP SHACK", bronze],
  [29, "WINE & SPIRITS", 0x593036],
  [28, "THE HALAL GUYS", 0x853a28],
  [48, "AFC", 0x343b50],
  [36, "GENTLE DENTAL", 0x3d5256],
  [36, "CAMBRIDGE NATURALS", pine, 0x62603b],
];

export function shoppingCenter(f, p) {
  const { w, h, bearing, fine } = f;
  // The two semicircular shopfronts have over 60 survey segments, most
  // barely a foot wide. Keep their curved outline through all the panes.
  if (f.X > -1850 && f.X < -1692 && f.Y < 4293 && w < 22) {
    const m = w / 2;
    p.box(m, 0, 0.12, w + 0.05, 14.55, 0.32, pine);
    p.glass(m, 1.39, 0.31, w - 0.09, 10.61, 6, 0.275);
    p.box(m, 9.65, 0.36, w + 0.04, 0.16, 0.21, ink);
    p.box(m, 14.39, 0.56, w + 0.25, 0.57, 1.43, sandstone);
    p.box(m, h - 0.68, 0.27, w + 0.14, 0.62, 0.74, sandstone);
    return true;
  }
  if (w < 9) return true;
  cornice(f, p, sandstone, 0.79);
  if (bearing > 140 && bearing < 146) {
    if (w > 145)
      p.apron([
        [0, 0],
        [w, 0],
        [w, 10.5],
        [0, 10.5],
      ]);
    const bays = f.front
      ? white
      : w > 150
        ? [[1, "STAR MARKET", 0x3b4346, 0x972626]]
        : w > 35 && f.X < -1700
          ? [[1, "CAFE ZING", pine]]
          : w > 24 && f.X < -1700
            ? [[1, "TAGS HARDWARE", 0x7c2c2b]]
            : [[1, "", ink]];
    shopRow(f, p, 14.56, bays);
    const n = Math.round(w / 17);
    for (let i = 0; i <= n; i++) {
      const x = 0.49 + ((w - 0.98) * i) / n;
      p.box(x, 14.28, 0.52, 0.91, 7.82, 1.54, 0x7d4b3b);
      p.box(x, 21.48, 0.53, 1.39, 0.56, 1.79, cream);
      if (fine) for (let k = 0; k < 3; k++) p.box(x, 20.61 + 0.26 * k, 1.32, 1.2, 0.1, 0.12, sandstone);
    }
    p.box(w / 2, 14.48, 0.63, w, 0.35, 1.75, sandstone);
    p.box(w / 2, 15.29, 0.44, w, 0.12, 1.36, cream);
    if (w > 150 && !f.front) {
      p.box(w / 2, 12, 1.87, 47, 10, 1.21, 0x8d2b2b);
      p.sign(w / 2, 13.14, 2.49, 44, 7.04, "STAR MARKET", null, bright);
    }
  } else if (w > 27) {
    for (let x = 9; x < w - 8; x += 28) {
      p.box(x, 0.1, 0.19, 8.63, 9.3, 0.39, zinc);
      if (fine) for (let y = 1; y < 9; y += 0.67) p.box(x, y, 0.39, 8.62, 0.08, 0.14, ink);
    }
    p.box(w / 2, 0, 0.14, w, 1.04, 0.36, sandstone);
  }
  return true;
}

export function whiteCorner(f, p) {
  const { w, h } = f;
  if (w < 7) return true;
  cornice(f, p, cream);
  if (h < 16) {
    shopRow(f, p, h - 0.92, [[1, "", ink]]);
    return true;
  }
  shopGlass(f, p, 0.33, w - 0.33, 0.25, 13.22, 0.12, 5.67, ink, 2, 0.38, 2);
  p.box(w / 2, 12.84, 0.91, w, 0.73, 2.24, ink);
  p.box(w / 2, 16.7, 0.33, w, 0.64, 0.83, sandstone);
  const n = Math.max(1, Math.round(w / 10));
  for (let j = 0; j < n; j++)
    sash(f, p, (w * (j + 0.5)) / n, 20.78, (w / n) * 0.72, 9.1, ink, sandstone, 1, 2);
  if (f.front || w > 85) {
    p.sign(w * 0.34, 13.45, 0.29, 13.86, 3.21, "CVS", bright, red);
    if (w > 83) p.sign(w * 0.72, 13.58, 0.29, 22, 2.81, "HEALTHWORKS", null, bright);
  }
  return true;
}

export function galleria(f, p) {
  const { w, h, bearing } = f;
  // The rear of the retail arcade shares a wall with the Somerville wing.
  if (w < 6 || bearing < 161 || bearing > 330) return true;
  if (f.base || h > 40) {
    f.tone = 0x989892;
    f.kind = "metal";
    const y = 33.7 - f.base,
      H = h - y - 2;
    p.box(w / 2, y, 0.31, w, H, 0.72, zinc);
    for (const s of [-1, 1]) {
      const x = w * (0.5 + s * 0.219);
      p.glass(x, y + 0.61, 0.73, w * 0.4, H - 0.93, 5);
      rail(p, x - w * 0.191, y + 0.39, x + w * 0.191, y + H - 0.18, 0.91, 0.34, 0.38, cream);
      rail(p, x + w * 0.191, y + 0.39, x - w * 0.191, y + H - 0.18, 0.91, 0.34, 0.38, cream);
    }
    p.box(w / 2, h - 1.41, 0.27, w + 1.48, 1.38, 1.62, sandstone);
    if (f.base) return true;
  }
  const entry = bearing > 245 || bearing < 208;
  shopGlass(f, p, 0.21, w - 0.21, 0.12, 11.51, 0.21, 4, ink, 2, 0.17, entry ? 1 : -1);
  p.box(w / 2, 11.26, 1.22, w + 0.12, 0.49, 2.9, zinc);
  if (entry) {
    p.box(w / 2, 11.71, 0.39, w + 0.23, 5.78, 0.83, red);
    if (f.front) p.sign(w / 2, 12.18, 0.86, w * 0.86, 4.61, "target", null, bright);
    const n = Math.ceil(w / 5.2);
    for (let j = 0; j < n; j++) {
      const a = (j * w) / n,
        b = ((j + 1) * w) / n;
      rail(p, a, 10.48 + (j % 2), b, 11.48 - (j % 2), 2.56, 0.19, 0.24, zinc);
    }
    p.box(w / 2, 10.46, 2.56, w, 0.18, 0.22, zinc);
  }
  const n = Math.max(1, Math.round(w / 8.47));
  for (let j = 0; j < n; j++)
    sash(f, p, (w * (j + 0.5)) / n, 19.11, (w / n) * 0.65, 8.61, ink, sandstone, 1, 2);
  p.box(w / 2, 31.29, 0.2, w + 0.19, 0.71, 0.72, cream);
  return true;
}
