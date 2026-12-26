// 114 Inman. Approximation of Khalsa A-302/304, with the roof short of
// the returns on the adjacent house. There is no source mesh here.
import { pivot, planter } from "./neighborhood-joinery.mjs";
import { sash } from "./district-frontage.mjs";
import { arched, archTrim, rail } from "./district-stonework.mjs";
import { doorway } from "./neighborhood-market.mjs";

const siding = 0xe6e4d8,
  trim = 0xfaf5e8,
  slate = 0x514f4d,
  ink = 0x343b41;
function rakes(p, w, y, peak, tone) {
  for (const [x, y0, length] of [
    [0, y, w / 2],
    [w, y, -w / 2],
  ]) {
    rail(p, x, y0, x + length, peak, 0.26, 0.68, 1.36, tone);
    rail(p, x, y0 - 0.53, x + length, peak - 0.53, 0.29, 0.174, 1.1, tone);
    p.box(x + Math.sign(length) * 1.7, y0 - 0.46, 0.31, 4.39, 0.59, 1.39, tone);
  }
}

function shed(f, p) {
  const span = 32.2,
    low = 18.93,
    high = 28.77,
    top = 31.47,
    deep = 16.53;
  const run = pivot(p, 21, -3.26, 0);
  // Side wall of a wide recessed shed dormer with triangular cheeks.
  run.box(span * 0.5, low, -0.24, span, high - low, 0.52, siding);
  for (const x of [0, span]) {
    run.form(
      [
        [x, low],
        [x, high],
        [x, top, -deep],
      ],
      0,
      siding,
      "side",
    );
    run.box(x, low, 0.11, 0.338, high - low, 0.31, trim);
  }
  run.form(
    [
      [-0.43, high, 0.77],
      [span + 0.43, high, 0.77],
      [span + 0.43, top, -deep],
      [-0.43, top, -deep],
    ],
    0,
    slate,
    "plan",
  );
  run.box(span * 0.5, high - 0.431, 0.21, span + 0.91, 0.47, 1.16, trim);
  for (const a of [0.147, 0.5, 0.84]) sash(f, run, a * span, 21.38, 4.88, 5.66, trim, trim, 0, 2);
}
function spire(p, x, y, top) {
  const base = -6.25;
  p.box(x, y - 2.73, base, 4.39, 7.45, 4.39, trim);
  p.box(x, y + 4.18, base, 4.96, 0.54, 4.96, 0xd3cbbb);
  p.box(x, y + 4.72, base, 5.41, 0.36, 5.41, trim);
  for (let i = 0; i < 8; i++) {
    const point = (r, a, b) => [
      x + r * Math.cos((a * Math.PI) / 4),
      b,
      base + r * Math.sin((a * Math.PI) / 4),
    ];
    p.form(
      [
        point(3.85, i, y + 5.1),
        point(3.85, i + 1, y + 5.1),
        point(1.15, i + 1, y + 6.22),
        point(1.15, i, y + 6.22),
      ],
      0,
      trim,
      "plan",
    );
    p.form([point(1.17, i, y + 6.2), point(1.17, i + 1, y + 6.2), [x, top - 1.67, base]], 0, siding, "plan");
  }
  p.column(x, top - 2.33, base, 0.18, 2.33, 0x6d6657);
  p.column(x, top - 1.21, base, 0.62, 0.67, 0xbca572);
}

function roof(f, p, top) {
  const { w, h } = f,
    c = w / 2,
    peak = 31.53,
    len = 73.28;
  for (const d of [0, -len]) {
    const end = pivot(p, d ? w : 0, d, d ? Math.PI : 0);
    end.form(
      [
        [0, h - 0.03],
        [c, peak],
        [w, h - 0.03],
      ],
      0.01,
      siding,
    );
    rakes(end, w, h, peak, trim);
  }
  for (const x of [-0.39, w + 0.39]) {
    p.form(
      [
        [x, h - 0.31, 0.76],
        [c, peak + 0.21, 0.76],
        [c, peak + 0.21, -len - 0.69],
        [x, h - 0.31, -len - 0.69],
      ],
      0,
      slate,
      "plan",
    );
    p.box(x, h - 0.65, -len / 2, 0.39, 0.51, len + 0.93, trim);
  }
  p.box(c, peak - 0.134, -len / 2, 0.68, 0.38, len + 1.3, 0x414043);
  spire(p, c, peak, top);
}

export function formerChapel(f, p, study) {
  const { w, h, front, bearing } = f;
  for (const x of [0.18, w - 0.18]) p.box(x, 0.32, 0.088, 0.367, h - 0.43, 0.25, trim);
  p.box(w / 2, 0.12, 0.138, w, 0.48, 0.38, 0xc8c4b4);
  if (front) {
    roof(f, p, study.peak);
    const x = w / 2;
    // Two separate lights with a broad central stile. The lower panes
    // belong to the wall, the upper fanlights occupy the new gable.
    arched(p, x, 22.84, 0.162, 3.9, 3.43, 17.378, ink);
    archTrim(p, x, 22.84, 0.248, 3.93, 3.5, 0.57, trim);
    for (const s of [-1, 1]) {
      const a = x + s * 1.99;
      p.glass(a, 17.68, 0.213, 3.38, 4.81, 0);
      p.box(x + s * 4.121, 17.13, 0.281, 0.496, 5.85, 0.487, trim);
      const side = x + s * 12.21;
      sash(f, p, side, 9.93, 3.17, 5.76, trim, trim, 0);
      sash(f, p, side, 0.74, 3.25, 3.26, trim, trim, 0);
      if (f.fine) {
        p.box(a, 17.71, 0.295, 0.114, 8.12, 0.14, trim);
        p.box(a, 24, 0.317, 3.12, 0.12, 0.162, trim);
        p.box(a, 20.14, 0.317, 3.52, 0.117, 0.168, trim);
      }
    }
    p.box(x, 17.12, 0.24, 8.92, 0.42, 0.64, trim);
    p.box(x, 17.12, 0.28, 0.49, 9.48, 0.52, trim);
    p.box(x, 22.53, 0.29, 8.01, 0.498, 0.49, trim);
    doorway(f, p, x, 5.84, 7.66, ink, trim, 0);
    for (const s of [-1, 1]) {
      p.box(x + s * 4.13, 0.1, 0.39, 0.833, 8.58, 1.013, trim);
      p.box(x + s * 4.13, 0.142, 0.53, 1.13, 1.37, 1.16, 0xd3cdc2);
      rail(p, x, 10.49, x + s * 5, 9.12, 0.66, 0.42, 1.47, trim);
      if (f.fine) planter(p, x + s * 5.79, 0.23, 1.74, 1.66, 0x797064, 0xd2b678);
    }
    p.box(x, 7.84, 0.346, 8.44, 1.29, 0.71, trim);
    p.form(
      [
        [x - 5, 9.08],
        [x, 10.43],
        [x + 5, 9.08],
      ],
      0.37,
      siding,
    );
    p.apron(
      [
        [x - 4.9, 0],
        [x + 4.9, 0],
        [x + 4.9, 11],
        [x - 4.9, 11],
      ],
      0xe3dcd4,
    );
    return true;
  }
  const n = Math.max(1, Math.round(w / 12.66));
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) * w) / n;
    sash(f, p, x, 9.85, Math.min(w - 1.57, 4.39), 5.41, trim, trim, 0, 2);
    if (w > 16 && (i === 0 || i === n - 1) && bearing < 260) doorway(f, p, x, 3.72, 7.62, ink, trim, 0);
    else sash(f, p, x, 1.43, Math.min(w - 1.57, 3.54), 4.78, trim, trim, 0);
  }
  if (Math.abs(bearing - 207) < 2 || Math.abs(bearing - 27) < 2) {
    // Both long sides abut one pitched roof. Draw its dormer just once
    // per side, on the longest face of each.
    if (w > 50) shed(f, pivot(p, w < 60 ? -19 : 0, 0, 0));
  }
  return true;
}
