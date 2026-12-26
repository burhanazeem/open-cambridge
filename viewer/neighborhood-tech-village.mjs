// The two storefronts west of the outdoor court, Green Street, Pacific.
import { iron, cement, near, sash, portal, faces } from "./neighborhood-tech-detail.mjs";

const ink = 0x303037,
  silk = 0xdad6c9,
  lead = 0x53575b,
  cherry = 0x754036;
export const village = {
  4136: {
    id: "694-3",
    name: "100 Pacific",
    tone: 0xc78b65,
    kind: "brick",
    roof: 0x655f55,
    bearing: 308.2,
    frontWidth: 53.6,
    use: "residential",
    floors: 4,
    upper: true,
    section: true,
    groundInset: 11,
    crown: [51.3, 0xc8c5b7, "metal"],
    blank: true,
  },
  4325: {
    id: "662-15",
    name: "13 Landsdowne at Green",
    tone: 0x998a7e,
    kind: "brick",
    bearing: 149.3,
    frontWidth: 93.9,
    use: "office",
    floors: 1,
    roof: 0x727172,
    height: 16.2,
    sourceHeight: 49.6,
    blank: true,
  },
  16590: {
    id: "662-13",
    name: "11–15 Green Street",
    tone: 0x783f32,
    kind: "brick",
    bearing: 217.9,
    frontWidth: 86.6,
    upper: true,
    use: "residential",
    floors: 4,
    roof: 0x70706e,
    blank: true,
  },
  17040: {
    id: "669-3",
    name: "301 Massachusetts Avenue",
    tone: 0xdcd9cb,
    kind: "brick",
    bearing: 220.9,
    frontWidth: 45.2,
    use: "shop",
    floors: 1,
    roof: 0x777470,
    blank: true,
  },
  15498: {
    id: "669-2",
    name: "297 Massachusetts Avenue",
    tone: 0xd8d2c1,
    kind: "brick",
    bearing: 186.6,
    frontWidth: 49.5,
    use: "shop",
    floors: 1,
    roof: 0x777470,
    blank: true,
  },
};

function rail(f, p, y, len, z) {
  p.box(len / 2, y, z / 2 - 0.1, len + 1.02, 0.68, z + 0.52, ink);
  p.box(len / 2, y + 3.8, z, len + 0.84, 0.17, 0.16, ink);
  const n = Math.max(2, Math.round(len / (f.fine ? 0.57 : 2.2)));
  for (let i = 0; i <= n; i++) p.box(((len + 0.58) * i) / n - 0.29, y + 0.58, z, 0.088, 3.31, 0.092, ink);
}

function pacific(f, p) {
  const { w, h, base } = f;
  if (w < 5.1) return true;
  const a = w / 2;
  if (base > 51) {
    f.tone = 0xb5ab96;
    f.kind = "metal";
    p.box(a, h - 0.54, 0.82, w + 1.54, 0.62, 1.8, ink);
    if (w > 10)
      sash(f, p, a, 0.6, w - 3.2, Math.min(6.71, h - 1.35), Math.max(1, Math.round(w / 6.13)), 1, ink, 5);
    return true;
  }
  const terrace = w < 22 && base > 25;
  const corner = h < 30 && !base;
  const stack = corner || terrace || w < 15;
  const tall = base + h > 49;
  if (tall) {
    p.box(a, h - 1.41, 0.89, w + 1.62, 1.34, 2.37, ink);
    p.box(a, h - 1.72, 1.14, w + 1.47, 0.29, 2.67, 0x917359);
  }
  if (corner) {
    // Ground-level transparent returns under the two stacked iron balconies.
    rail(f, p, h - 0.76, w, 1.91);
    const right = faces(f, 308) || faces(f, 128);
    for (let j = 0; j < 2; j++) {
      const y = j * 12.3 + 3.17;
      const edge = Math.max(3.22, Math.min(6.33, w * 0.35));
      sash(f, p, right ? edge / 2 + 0.39 : w - edge / 2 - 0.39, y, edge, 11.71, 2, 2, ink, 5, 0.32);
      if (w > 16.54) sash(f, p, right ? w - 2.79 : 2.79, y, 4.38, 10.5, 1, 2, ink, 1, 0.35);
    }
    p.box(a, 0, 0.14, w, 2.82, 0.36, 0x99715f);
    return true;
  }
  if (terrace) {
    const notch = faces(f, 38) || faces(f, 218);
    sash(f, p, a, 1.71, w - 5.3, 7.63, 3, 1, ink, 1, 0.2);
    if (notch && h > 17) {
      p.box(a, 11.67, 0.14, w - 0.51, h - 13, 0.37, 0x554336);
      sash(f, p, a, 11.93, w - 4.65, h - 14, 3, 1, ink, 1, 0.46);
      rail(f, p, 10.99, w, 1.76);
      for (const d of [-1, 1]) p.box(a + d * (a - 0.69), 11.4, 1.48, 0.23, h - 12, 0.23, ink);
    }
    return true;
  }
  const n = Math.max(1, Math.round(w / 11.5));
  const pitch = w / n;
  if (!base) p.box(a, -0.1, 0.23, w, 2.43, 0.51, 0xaf795e);
  for (let j = 0; j < 4; j++) {
    const y = 3.4 + j * 11.86;
    if (y + 8.45 > h) continue;
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) * pitch;
      if (f.front && j === 0 && i === 3) {
        portal(f, p, x, 8, 10.4, ink, "100");
        p.box(x, 10.55, 1.68, 11, 0.47, 3.59, ink);
        continue;
      }
      const glass = stack || (faces(f, 38) && i === 1);
      const span = glass ? pitch - 1.38 : Math.min(pitch - 2.1, 5.95);
      sash(
        f,
        p,
        x,
        glass ? y - 1.42 : y,
        span,
        glass ? 10.72 : 8.14,
        2,
        glass ? 2 : 1,
        ink,
        glass ? 5 : 1,
        0.25,
      );
      if (f.fine) p.box(x, y - (glass ? 1.65 : 0.29), 0.39, span + 0.33, 0.23, 0.8, lead);
    }
  }
  return true;
}

function garage(f, p, x, w, height) {
  p.box(x, 0, 0.14, w, height, 0.31, 0x4a332b);
  p.box(x, 0.06, 0.29, w - 0.62, height - 0.45, 0.15, 0x743930);
  if (f.fine)
    for (let y = 0.47; y < height - 0.4; y += 0.61) p.box(x, y, 0.39, w - 0.68, 0.067, 0.082, 0x552a25);
  p.box(x, height, 0.26, w + 0.76, 0.26, 0.61, lead);
}

function lowGreen(f, p) {
  const { w, h } = f;
  const corner = faces(f, 218);
  p.box(w / 2, h - 0.56, 0.23, w, 0.52, 0.72, lead);
  p.box(w / 2, h - 1.29, 0.09, w, 0.24, 0.25, 0x766f68);
  if (!f.front && !corner) return true;
  p.box(w / 2, -0.33, 0.14, w, 1.53, 0.31, 0x897d70);
  if (corner) {
    garage(f, p, 8.7, 13.5, 11.62);
    garage(f, p, 23.6, 13.5, 11.62);
    for (const x of [44.52, 56.47, 68.44]) {
      sash(f, p, x, 6.23, 8.46, 4.49, 2, 1, 0x69362c, 1, 0.21);
      p.box(x, 1.48, 0.24, 8.49, 4.32, 0.49, 0x8a7b6f);
      p.box(x, 5.9, 0.41, 8.93, 0.29, 0.72, 0x73675d);
    }
    if (f.fine) {
      p.box(37.56, 11.92, 0.39, 2.53, 0.53, 0.79, lead);
      p.box(37.56, 11.21, 0.62, 2.32, 0.53, 0.48, ink);
    }
  } else {
    portal(f, p, 5.18, 6, 9.8, 0x704136);
    for (const x of [13.46, 21.41, 29.41]) sash(f, p, x, 6.16, 6.93, 4.74, 2, 1, 0x69362c, 1, 0.21);
    garage(f, p, 48.77, 14.81, 12.11);
    garage(f, p, 77.83, 13.95, 11.33);
    p.sign(21.38, 11.42, 0.32, 7.44, 1.7, "13", silk, ink);
  }
  return true;
}

// Fabric quadrants. Make a half circle in plan at the eaves, taper as
// the profile rises and return the last row of segments to the wall.
function hood(f, p, x, label) {
  const y = 9.49,
    r = 3.91,
    n = f.fine ? 12 : 7,
    tiers = f.fine ? 5 : 3;
  function point(i, j) {
    const t = (Math.PI * i) / n,
      phi = (Math.PI * j) / (tiers * 2);
    return [
      x - r * Math.cos(t) * Math.cos(phi),
      y + r * Math.sin(phi),
      0.18 + r * Math.sin(t) * Math.cos(phi),
    ];
  }
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < tiers; j++) {
      const a = point(i, j),
        b = point(i + 1, j),
        c = point(i + 1, j + 1),
        d = point(i, j + 1);
      p.form(j + 1 === tiers ? [a, b, c] : [a, b, c, d], 0, i % 2 ? 0x225653 : 0x295e5c, "plan");
    }
    const a = point(i, 0),
      b = point(i + 1, 0);
    p.form([a, b, [b[0], y - 0.65, b[2]], [a[0], y - 0.65, a[2]]], 0, 0x1a4343);
  }
  p.box(x, y - 0.7, r + 0.145, 1.84, 0.76, 0.16, 0x1a4343);
  p.sign(x, y - 0.64, r + 0.25, 1.77, 0.63, label, null, silk);
}

function green(f, p) {
  const { w, h, base } = f;
  if (w < 9.13) return true;
  if (faces(f, 130)) return true;
  const n = f.front ? 10 : Math.max(1, Math.round(w / 9.04));
  const step = w / n;
  if (!base) p.box(w / 2, -0.2, 0.08, w, 1.75, 0.23, 0x5e4238);
  for (let j = 0; j < 4; j++) {
    const y = 4.27 + j * 11.21 - base;
    if (y < 0 || y + 6.94 > h) continue;
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) * step;
      if (f.front && j === 0 && (i === 2 || i === 7)) {
        p.box(x, 0, 0.25, 6.5, 9.28, 0.62, 0x412d28);
        p.box(x, 0.18, 0.59, 4.93, 8.79, 0.23, 0x50332a);
        sash(f, p, x, 2.84, 3.37, 4.52, 2, 1, 0x372a26, 3, 0.88);
        p.box(x, -0.13, 0.84, 6.6, 0.54, 1.92, cement);
        hood(f, p, x, i === 2 ? "15" : "11");
        continue;
      }
      const a = f.front && j === 0 && (i === 4 || i === 5) ? 2.1 : Math.min(3.62, step - 2.65);
      sash(f, p, x, y, a, 6.61, 1, 2, ink, 0);
      if (near(f)) {
        p.box(x, y - 0.4, 0.33, a + 0.51, 0.38, 0.78, 0x776254);
        if (j && !f.mobile)
          p.form(
            [
              [x - a * 0.55, y + 6.63],
              [x, y + 7.19],
              [x + a * 0.55, y + 6.63],
            ],
            0.3,
            0x432b28,
          );
        if (!j) sash(f, p, x, 0.26, a, 1.27, 2, 1, iron, 4, 0.36);
      }
    }
  }
  if (h + base > 47) {
    p.box(w / 2, h - 1.53, 0.35, w, 0.77, 0.79, 0x603628);
    p.box(w / 2, h - 0.45, 0.37, w, 0.42, 0.89, lead);
    if (f.fine) for (let x = 1; x < w - 0.2; x += 1.84) p.box(x, h - 2.23, 0.26, 0.82, 0.74, 0.59, cherry);
  }
  return true;
}

function shop(f, p) {
  const { w, h } = f,
    side = faces(f, 221);
  const boutique = f.row === 17040;
  if (!f.front && !side && !faces(f, 118)) return true;
  p.box(w / 2, h - 0.66, 0.21, w, 0.72, 0.57, boutique ? silk : cherry);
  p.box(w / 2, -0.29, 0.11, w, 1.35, 0.29, cement);
  if (boutique) {
    // The single frame reaches two corner piers and the broad transoms.
    for (const x of [10.3, w - 10.76]) sash(f, p, x, 0.88, 16.93, 10.12, 3, 1, ink, 2, 0.35);
    for (const x of [10.3, w - 10.76]) sash(f, p, x, 9.21, 16.93, 1.83, 3, 1, ink, 5, 0.67);
    portal(f, p, 22.46, 5.75, 11.05, ink, "301");
    p.sign(22.46, 11.54, 0.44, 17.7, 1.66, "THE POPP BOUTIQUE", null, ink);
    return true;
  }
  if (f.front) {
    // Vacated patio side. Keep the three tall openings, return and fascia
    // but omit the restaurant's former sign, truck and café seating.
    const pitch = w / 3;
    for (let i = 0; i < 3; i++) {
      const x = pitch * (i + 0.5);
      sash(f, p, x, 1.18, pitch - 2.35, 9.4, 4, 3, lead, 5, 0.29);
      p.box(x, 10.68, 0.51, pitch - 1.48, 0.58, 0.99, lead);
      p.box(x, 10.51, 1.4, pitch - 1.39, 0.25, 2.95, silk);
    }
    p.apron?.(
      [
        [1, 0.12],
        [w - 2, 0.12],
        [w - 2, 30],
        [1, 24],
      ],
      0xc29176,
    );
  } else if (side) {
    sash(f, p, w / 2, 1.05, w - 4.1, 10.28, 5, 3, ink, 5, 0.29);
    p.box(w / 2, h - 0.83, 0.34, w, 0.68, 0.93, 0x84393b);
    p.box(w / 2, 12.59, 0.53, w, 0.35, 1.26, 0x884137);
  } else {
    portal(f, p, w / 2, 11.78, 10.26, ink, "297");
  }
  return true;
}
export function onVillage(f, p) {
  switch (f.row) {
    case 4136:
      return pacific(f, p);
    case 16590:
      return green(f, p);
    case 4325:
      return lowGreen(f, p);
    default:
      return shop(f, p);
  }
}
