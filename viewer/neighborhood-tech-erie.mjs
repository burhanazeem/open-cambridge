// The Cambridgeport workshops south of Emily. Coated metals and pale
// painted brick on the recent labs, red masonry on the older courts.
import { faces, sash, portal, near, iron, cement } from "./neighborhood-tech-detail.mjs";
import { gate } from "./neighborhood-tech-decks.mjs";

const smoke = 0x46494b,
  bright = 0xd3d3cb,
  steel = 0x8b9397,
  silver = 0xb3bcbe,
  red = 0x874538;
const shell = (id, name, tone, bearing, frontWidth, other = {}) => ({
  id,
  name,
  tone,
  bearing,
  frontWidth,
  kind: "brick",
  floors: 2,
  use: "lab",
  roof: 0x737778,
  blank: true,
  upper: true,
  section: true,
  ...other,
});
export const erie = {
  3878: shell("707-6", "167 Sidney Street", 0x939fa0, 132.5, 201.7),
  3914: shell("707-3", "99 Erie Street", 0xa7adaf, 218.7, 120.9),
  3844: shell("720-1", "158–160 Sidney Street", 0xa7adb0, 309.3, 57.8),
  3823: shell("720-2", "162 Sidney Street", 0x824d3e, 312.3, 20.5, { use: "office" }),
  3816: shell("720-3", "47 Erie Street garage", 0x8c8a86, 218.7, 99.3, {
    kind: "concrete",
    floors: 5,
    use: "civic",
  }),
  3793: shell("720-4", "21 Erie Street", 0x955448, 219.2, 124.7),
};

function newLabs(f, p) {
  const { w, h, base, front, row } = f;
  const east = row === 3878;
  if (w < 7.66) return true;
  const high = h + base > 25;
  const joint = (x, y, b) => p.box(x, y, 0.23, b, 0.34, 0.56, steel);
  if (!base) p.box(w / 2, -0.24, 0.08, w, 1.94, 0.19, east ? 0x7e8688 : 0x939a9b);
  if (!base || w > 16) {
    joint(w / 2, h - 1.32, w);
    p.box(w / 2, h - 0.51, 0.38, w, 0.45, 0.83, 0xa8a99e);
  }
  const bay = (x, pitch, entry = false) => {
    const narrow = pitch < 11;
    if (high) {
      const width = entry ? pitch * 0.8 : pitch * (east ? 0.61 : 0.66);
      const y = (east ? 17.44 : 15.66) - base;
      if (y >= 0) {
        const span = Math.min(h - y - 1.26, east ? 6.91 : 8.33);
        sash(f, p, x, y, width, span, narrow ? 1 : 2, 2, east ? steel : smoke, 5, 0.27);
        if (near(f)) joint(x, y - 0.37, width + 0.52);
      }
    }
    if (base || entry) return;
    const y = high ? 3 : 2.86;
    const width = pitch * (east ? 0.81 : 0.68);
    sash(f, p, x, y, width, Math.min(9.12, h - y - 2.14), east ? 3 : 2, 2, east ? silver : smoke, 5, 0.26);
    if (near(f)) joint(x, y - 0.37, width + 0.43);
  };
  if (!front) {
    const n = Math.max(1, Math.round(w / (w > 50 ? 15.27 : 16.44)));
    for (let i = 0; i < n; i++) bay((w * (i + 0.5)) / n, w / n);
    return true;
  }
  const center = east ? 116.1 : 59.7,
    entry = east ? 25.36 : 17.24;
  for (const [lo, hi] of [
    [0, center - entry / 2],
    [center + entry / 2, w],
  ]) {
    const n = Math.round((hi - lo) / (east ? 15.8 : 13.4)),
      pitch = (hi - lo) / n;
    for (let i = 0; i < n; i++) bay(lo + (i + 0.5) * pitch, pitch);
  }
  const pitch = entry / 2;
  for (const side of [-1, 1]) {
    const x = center + (side * pitch) / 2;
    bay(x, pitch, true);
    if (east) {
      if (side > 0) sash(f, p, x, 0.73, 10.22, 10.95, 4, 3, silver, 5, 0.35);
      else portal(f, p, x, 11.59, 11.81, silver, null, 0.61);
      p.box(center + side * (entry / 2 - 0.44), 0.08, 0.41, 0.89, 12.31, 0.93, steel);
    } else {
      const a = 0x858a8a;
      portal(f, p, x, 6.86, 8.86, smoke, null, 0.66);
      p.box(x, 8.82, 0.41, 7.97, 4.09, 0.87, a);
      p.form(
        [
          [x - 1.54, 11.69],
          [x + 1.54, 11.69],
          [x + 1.23, 9.94],
          [x - 1.23, 9.94],
        ],
        0.97,
        bright,
      );
      p.box(center + side * (entry / 2 - 0.14), 0, 0.53, 0.57, 13.14, 1.15, steel);
    }
  }
  if (east) {
    p.box(center, 0.09, 0.62, 1.96, 11.75, 1.37, steel);
    p.box(center, 11.87, 1.99, entry + 0.24, 1.94, 4.31, bright);
    p.sign(center, 12.17, 4.19, entry - 2.04, 1.27, "167  S I D N E Y  S T R E E T", null, iron);
    for (let i = 0; i < 8; i++) p.box(center - 0.64 + i * 0.18, 0.82, 1.39, 0.092, 10.69, 0.09, 0x858989);
  } else {
    p.box(center, 0.04, 0.53, 1.18, 13.56, 1.17, steel);
    p.box(center, 12.92, 1.1, entry + 0.72, 0.49, 2.4, steel);
    p.box(center, 13.38, 1.24, entry + 1.62, 0.46, 2.84, 0xb8bcbb);
  }
  p.box(center, -0.22, 0.65, entry, 0.38, 1.37, cement);
  return true;
}

function court(f, p) {
  const { w, h, base } = f;
  if (base || w < 6) return true;
  p.box(w / 2, h - 0.39, 0.24, w, 0.34, 0.56, steel);
  p.box(w / 2, -0.22, 0.14, w, 1.26, 0.33, 0x8c8f90);
  if (f.front) {
    // Two storeys at the far end of the little court.
    const trim = 0xd2d0c4;
    sash(f, p, 13.18, 13.33, 20.28, 4.78, 5, 2, trim, 1, 0.72);
    sash(f, p, 34.18, 1.27, 13.76, 16.51, 3, 4, trim, 1, 0.37);
    p.box(13.18, 1.11, 0.28, 23.14, 18.92, 0.53, 0x9eaaad);
    portal(f, p, 14.18, 16.45, 9.73, trim, "160", 0.91);
    p.box(12.87, 10.01, 1.68, 22.49, 1.61, 3.53, 0x343e52);
    p.box(12.87, 11.58, 0.41, 22.49, 1.63, 0.87, 0xc3c2ba);
    for (let i = 0; i < 2; i++) sash(f, p, 49.4, 3.58 + 9.1 * i, 8.5, 4.83, 3, 1, trim, 1, 0.35);
    return true;
  }
  const n = Math.max(1, Math.round(w / 14.7)),
    pitch = w / n;
  const entry = faces(f, 219) && w < 34;
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * pitch;
    if (entry && i === 0) portal(f, p, x, 6.11, 9.19, smoke, "158");
    else sash(f, p, x, 2.71, pitch - 0.99, 6.43, 3, 2, silver, 5);
    if (h > 19) sash(f, p, x, 12.72, pitch * 0.78, 5.65, 3, 1, silver, 5);
  }
  return true;
}

function corner(f, p) {
  const { w, h } = f,
    black = 0x303339;
  p.box(w / 2, h - 1.48, 0.56, w, 1.17, 1.23, 0x733d32);
  p.box(w / 2, h - 0.52, 0.75, w + 0.5, 0.47, 1.83, black);
  p.box(w / 2, -0.16, 0.23, w, 1.03, 0.51, cement);
  const side = faces(f, 43),
    n = side || w > 23 ? 4 : 2;
  const step = w / n;
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * step;
    if (f.front && i === 0) portal(f, p, 7.24, 6.34, 8.77, black, "162");
    else sash(f, p, x, 1.96, 4.27, 5.81, 1, 2, iron, 0, 0.21);
    if (!f.front || i === 1) {
      sash(f, p, x, 11.26, 3.65, 6.41, 1, 2, smoke, 0, 0.22);
      p.box(x, 10.8, 0.35, 4.35, 0.34, 0.81, cement);
    }
    if (!side) continue;
    p.box(x, 8.1, 0.99, 4.62, 0.32, 2.12, black);
    p.form(
      [
        [x - 2.33, 9.33, 0.09],
        [x + 2.33, 9.33, 0.09],
        [x + 2.33, 8.4, 2.07],
        [x - 2.33, 8.4, 2.07],
      ],
      0,
      black,
      "plan",
    );
  }
  if (f.front) {
    p.form(
      [
        [1.15, 10.72, 0.04],
        [w - 1.15, 10.72, 0.04],
        [w - 1.15, 8.61, 3.14],
        [1.15, 8.61, 3.14],
      ],
      0,
      black,
      "plan",
    );
    p.box(w / 2, 8.02, 3.07, w - 2.21, 0.68, 0.2, black);
    for (const x of [1.15, w - 1.15])
      p.form(
        [
          [x, 10.74, 0.03],
          [x, 8.06, 0.03],
          [x, 8.06, 3.14],
          [x, 8.63, 3.14],
        ],
        0,
        black,
        "side",
      );
  }
  return true;
}

function erieGarage(f, p) {
  const { w, h, front, base } = f;
  if (base || w < 19.12) return true;
  const slab = 0xb7b2a6,
    wire = 0xc1c4bf,
    deck = 0x353a3a;
  const pitch = (h - 1.1) / 5;
  const n = front ? 7 : Math.max(2, Math.round(w / 16.6)),
    spacing = w / n;
  p.box(w / 2, -0.24, 0.12, w, h - 0.11, 0.31, deck);
  for (let k = 0; k < 5; k++) {
    const y = pitch * k;
    p.box(w / 2, y + pitch - 2.26, 0.38, w, 1.41, 0.82, 0x6c7070);
    p.box(w / 2, y + pitch - 1.17, 0.51, w, 1.23, 1.09, slab);
    if (!k) continue;
    p.box(w / 2, y + 1.38, 0.75, w, 0.41, 1.54, steel);
    p.box(w / 2, y + 2.91, 0.87, w, 0.23, 1.82, wire);
    if (!near(f)) continue;
    for (let i = 0; i < n; i++) {
      const x = spacing * (i + 0.5);
      if ((i * 3 + k * 2) % 5 <= 2) {
        p.box(x, y + 0.06, 0.36, 7.6, 2.03, 0.71, (i + k) % 3 ? 0x77797c : 0x754745);
        p.form(
          [
            [x - 3.66, y + 1.6],
            [x - 2.57, y + 3.5],
            [x + 2.31, y + 3.5],
            [x + 3.63, y + 1.6],
          ],
          0.43,
          0x59605f,
        );
      }
      if (f.fine && i % 2) p.box(x, y + pitch - 3.27, 0.31, 2.52, 0.17, 0.32, 0xf2e4c3);
    }
  }
  p.box(w / 2, h - 0.86, 0.53, w, 0.81, 1.27, wire);
  if (near(f))
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) * spacing;
      if (front && (i === 3 || i === 4)) {
        gate(f, p, x, spacing, pitch - 1.1, i === 4);
        continue;
      }
      const m = f.fine ? 15 : 5;
      for (let j = 0; j < m; j++)
        p.box((i + (j + 0.5) / m) * spacing, 0.06, 0.64, 0.125, pitch - 1.11, 0.18, steel);
    }
  for (let i = 0; i <= n; i++)
    p.box(Math.max(0.34, Math.min(w - 0.34, i * spacing)), -0.41, 0.98, 0.77, h + 0.38, 0.84, wire);
  if (front)
    p.apron?.([
      [spacing * 3, 0],
      [spacing * 5, 0],
      [spacing * 5, 4.66],
      [spacing * 3, 4.66],
    ]);
  return true;
}

function eastEnd(f, p) {
  const { w, h, base } = f;
  if (w < 12) return true;
  if (base) {
    f.kind = "metal";
    f.tone = 0xacaba4;
    if (near(f)) p.box(w / 2, h - 0.43, 0.33, w, 0.37, 0.71, steel);
    return true;
  }
  const white = faces(f, 39) && h < 26;
  if (white) f.tone = 0xb6b3ad;
  if (faces(f, 308) && w > 75) return true;
  p.box(w / 2, h - 0.41, 0.31, w, 0.38, 0.68, smoke);
  p.box(w / 2, -0.18, 0.15, w, 1.97, 0.33, cement);
  if (f.front) p.box(w / 2, h - 2.68, 0.21, w, 0.66, 0.47, bright);
  const n = Math.max(2, Math.round(w / 11.34)),
    a = w / n;
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * a;
    if (white) {
      if (i % 2) sash(f, p, x, h - 9.43, 4.51, 6.2, 1, 2, smoke, 1);
      for (const sign of [-1, 1]) sash(f, p, x + 2.05 * sign, 4.94, 2.63, 2.11, 1, 1, smoke, 4);
      continue;
    }
    if (f.front && i === 7) portal(f, p, x, 9.42, 10.76, silver, "21");
    else sash(f, p, x, 3.19, a * 0.61, 6.62, 2, 1, silver, 1);
    sash(f, p, x, 13.98, a * 0.64, 7.11, 2, 1, silver, 1);
    if (f.fine) {
      if (!(f.front && i === 7)) p.box(x, 2.86, 0.33, a * 0.61 + 0.55, 0.28, 0.71, bright);
      p.box(x, 13.65, 0.33, a * 0.64 + 0.55, 0.28, 0.71, bright);
    }
  }
  return true;
}

export function onErie(f, p) {
  switch (f.row) {
    case 3878:
    case 3914:
      return newLabs(f, p);
    case 3844:
      return court(f, p);
    case 3823:
      return corner(f, p);
    case 3816:
      return erieGarage(f, p);
    default:
      return eastEnd(f, p);
  }
}
