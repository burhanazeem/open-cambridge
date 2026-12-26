// 40 Landsdowne has no solid in the two City tiles. The footprint's
// 240.3 ft would carry the low entrance pavilion all the way to the top.
// Use the actual plan below 63 ft. Above it follow an inset ring fitted
// to the 2021 returns. See walk/DISTRICT-MIT.md for dates and uncertainties.
import { surface } from "./district-mit-roofs.mjs";
export const landsdowneStudy = {
  id: "695-2",
  name: "40 Landsdowne Street",
  kind: "brick",
  tone: 0xb18d70,
  use: "lab",
  floors: 10,
  bearing: 329,
  frontWidth: 16.5,
  minW: 1.1,
  blank: true,
  roof: 0x898a82,
  sourceHeight: 240.3,
  height: 62.8,
  peak: 151.8,
};

const angle = (30.9 * Math.PI) / 180,
  C = Math.cos(angle),
  S = Math.sin(angle);
const metal = 0x747d80,
  dark = 0x313d42,
  stone = 0xb39579;
const toWorld = (x, y) => [3270 + C * x + S * y, -6323 + S * x - C * y];
const projected = (x, y) => [(x - 3270) * C + (y + 6323) * S, (x - 3270) * S - (y + 6323) * C];

// Survey sections at 10 ft intervals. The first few, and the run
// facing the glass pavilion, are curved in plan. Use shorter chords
// there and longer spans in the straight-sided rear block.
const upperRing = [
  [7.8, 46.4],
  [16, 43.2],
  [24, 40.7],
  [31, 36.4],
  [37, 32],
  [42, 26.5],
  [47, 19.4],
  [51.3, 14.4],
  [55.7, 6.9],
  [67.8, 10.4],
  [71.5, 14.8],
  [87, 13.6],
  [101, 14.5],
  [115, 16.3],
  [128, 20.2],
  [141, 24.6],
  [153, 26.1],
  [165.8, 26.7],
  [165.8, 120.6],
  [148, 121.7],
  [148, 143.2],
  [198.1, 143.2],
  [198.1, 185.5],
  [38.3, 185.5],
  [38.3, 89.9],
  [7.8, 89.9],
];

function upper(f, p, study) {
  const { local } = surface(f, p);
  const datum = study.height,
    top = 137.2;
  const frontAngle = Math.atan2(f.v, f.u);
  const near = f.dist < (f.mobile ? 170 : 303);
  const point = (x, y) => local(...toWorld(x, y));
  p.form(
    upperRing.map(([x, y]) => {
      const [a, z] = point(x, y);
      return [a, top, z];
    }),
    0,
    0x939590,
    "plan",
  );
  for (let i = 0; i < upperRing.length; i++) {
    const [x, y] = upperRing[i],
      [a, b] = upperRing[(i + 1) % upperRing.length];
    const w = Math.hypot(a - x, b - y),
      u = (a - x) / w,
      v = (b - y) / w;
    const turn = angle - Math.atan2(v, u) - frontAngle;
    const piece = (along, level, depth, width, height, gauge, tone) => {
      const [px, pz] = point(x + along * u + depth * v, y + along * v - depth * u);
      p.box(px, level, pz, width, height, gauge, tone, 0, turn);
    };
    // Positive depth is outward in the reflected survey plane. Reverse
    // each pane's tangent to put its reflective normal on that side.
    const light = (s, level, depth, width, height, kind) => {
      const [px, pz] = point(x + s * u + depth * v, y + s * v - depth * u);
      p.glass(px, level, pz, width, height, kind, kind === 5 ? 0.51 : null, turn + Math.PI);
    };
    const curved = i < 8 || (i >= 10 && i < 17);
    piece(w / 2, datum - 0.19, -0.64, w + 0.46, top - datum + 0.19, 1.46, curved ? 0x536e78 : stone);
    piece(w / 2, top - 0.8, 0.12, w + 0.14, 0.88, 0.67, metal);
    if (curved) {
      for (let k = 0; k < 5; k++) {
        const level = datum + 12.24 * k;
        piece(w / 2, level, 0.22, w + 0.19, 1.31, 0.42, dark);
        if (near) {
          piece(w / 2, level + 2.13, 0.24, w + 0.14, 0.39, 0.44, dark);
        }
        light(w / 2, level + 2.66, 0.29, w + 0.09, 9.27, 5);
      }
      if (near) piece(0.2, datum, 0.34, 0.27, 61.1, 0.4, dark);
      piece(w / 2, 124.18, 0.29, w + 0.12, 12.42, 0.56, 0x839092);
    } else if (w > 8) {
      const n = Math.max(1, Math.round(w / 13.3)),
        span = w / n;
      for (let j = 0; j < n; j++) {
        const x = span * (j + 0.5);
        for (let k = 0; k < 5; k++) {
          const level = datum + 1.81 + k * 14.3;
          light(x, level, 0.42, span * 0.54, 8.88, 1);
          if (near) {
            piece(x, level - 0.37, 0.41, span * 0.58, 0.36, 0.84, metal);
            piece(x, level, 0.53, 0.17, 8.88, 0.17, dark);
          }
        }
      }
    }
  }
  for (const [x, y, w, d] of [
    [70.5, 65.4, 16, 36],
    [103.6, 87, 51, 49.1],
    [118, 164, 149, 32],
  ]) {
    const [a, z] = point(x, y),
      turn = angle - frontAngle;
    p.box(a, top - 0.42, z, w, study.peak - top + 0.42, d, 0x888988, 0, turn);
    p.box(a, study.peak - 0.68, z, w + 0.91, 0.68, d + 0.91, metal, 0, turn);
  }
}

// Storey rhythm on the glass cube, stair and curved return at grade.
export function landsdowne(f, p, study) {
  if (f.front) upper(f, p, study);
  const { X, Y, u, v, w, h } = f;
  const [s, d] = projected(X + u * w * 0.5, Y + v * w * 0.5);
  const cube = s > 89 && d < 38;
  const arch = s < 72 && d < 54;
  const glass = cube || arch;
  const count = Math.max(1, Math.round(w / (glass ? 6.4 : 13.33))),
    pitch = w / count;
  const close = f.dist < (f.mobile ? 140 : 276);
  const story = (h - 0.65) / 5;
  if (glass) {
    f.tone = 0x4b5555;
    f.kind = "metal";
  }
  p.box(w * 0.5, h - 0.4, 0.23, w, 0.41, 0.54, metal);
  for (let j = 0; j < 5; j++) {
    const y = j * story;
    for (let i = 0; i < count; i++) {
      const x = pitch * (i + 0.5);
      if (glass) {
        p.glass(x, y + 0.42, 0.17, pitch - 0.097, story - 0.62, j ? 5 : 1, 0.51);
      } else if (w > 7) {
        p.glass(x, y + 2.19, 0.24, pitch * 0.58, story * 0.63, 1);
        if (close) p.box(x, y + 1.86, 0.42, pitch * 0.65, 0.32, 0.86, metal);
      }
    }
    if (glass) {
      p.box(w / 2, y + 0.09, 0.26, w + 0.06, 0.34, 0.58, arch ? dark : metal);
      if (f.fine && cube) p.box(w / 2, y + story * 0.64, 0.31, w + 0.07, 0.15, 0.22, metal);
    }
  }
  if (cube) {
    p.box(w / 2, story - 0.4, 0.53, w + 0.13, 0.86, 1.19, dark);
    if (close) {
      p.column(0.28, 0.02, 0.71, 0.94, story - 0.41, 0x7c817c);
      for (let j = 0; j < count; j++) p.box(j * pitch, story, 0.62, 0.16, h - story, 0.91, 0x9ea4a1);
    }
  }
}
