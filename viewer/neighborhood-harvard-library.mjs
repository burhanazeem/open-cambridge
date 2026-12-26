// Both library elevations preserve the surveyed shoulders and setbacks.
// On Sherrill the masonry itself, rather than regular window bays, carries
// the street view. Tall openings concentrate on the campus side.
import {
  at,
  layout,
  centres,
  pair,
  offset,
  panel,
  light,
  ledge,
  lamp,
  stair,
  doorway,
  arched,
  archTrim,
  granite,
  limestone,
  iron,
} from "./neighborhood-harvard-joinery.mjs";
import { lancet } from "./neighborhood-harvard-chapel.mjs";
import { ledgestone } from "./neighborhood-harvard-johns.mjs";
import { doors } from "./neighborhood-harvard-story.mjs";

export const library = {
  8427: {
    id: "288-13",
    name: "Wright Hall",
    tone: 0x998779,
    kind: "stone",
    use: "academic",
    floors: 1,
    roof: 0x727579,
    bearing: 288.8,
    frontWidth: 19.68,
    frontX: -3397.8,
    frontY: -519.6,
    blank: true,
  },
  8367: {
    id: "288-14",
    name: "Sherrill Hall",
    tone: 0xd4c8ae,
    kind: "stone",
    use: "academic",
    floors: 3,
    roof: 0x6f7068,
    bearing: 341.93,
    frontWidth: 20.44,
    blank: true,
    upper: true,
    section: true,
  },
};

function wright(f, p) {
  const { w, h } = f,
    x = w / 2;
  panel(p, x, -1.362, 0.058, w, 3.368, 0x817065);
  ledgestone(f, p, 0, w, 2.086, h - 2.333, 0.029);
  ledge(p, x, 1.812, w, 0.486, 0xbea892);
  ledge(p, x, h - 0.556, w + 0.233, 0.386, 0xb8a28e);
  if (!f.front) {
    if (w < 5) return;
    const n = layout(w, 9.715),
      pitch = w / n;
    for (const a of centres(n, x, pitch)) {
      const window = Math.min(5.544, pitch * 0.546);
      for (const b of centres(2, a, window / 2))
        light(f, p, b, 4.282, window / 2 - 0.632, h - 7.78, 0xb29e83, 1, 4, 1);
      ledge(p, a, h - 3.36, window + 0.876, 0.628, limestone);
      ledge(p, a, 3.871, window + 0.764, 0.497, limestone);
    }
    for (const a of centres(n + 1, x, (w - 1.183) / n)) {
      p.box(a, 1.641, 0.289, 1.074, h - 4.642, 0.916, 0xa38c73);
      p.box(a, h - 3.441, 0.412, 1.299, 0.511, 1.058, limestone);
    }
    return;
  }
  stair(f, p, x, 1.249, 13.811, 3.078, true);
  arched(p, x, 8.346, 0.138, 4.252, 2.424, 1.25, 0x523623, true);
  archTrim(p, x, 8.349, 0.197, 4.246, 2.42, 0.845, limestone, true);
  doorway(p, f, x, 1.249, 7.119, 6.879, 0x5b3622, 0x443833, 2);
  for (const d of pair) {
    const a = x + 4.674 * d;
    p.box(a, 1.204, 0.265, 0.865, 7.238, 0.79, limestone);
    p.box(a, 1.23, 0.378, 1.571, 1.321, 1.04, granite);
    p.box(a, 8.073, 0.399, 1.247, 0.511, 0.931, limestone);
    lamp(f, p, x + 6.635 * d, 6.48, 0.814, 0.88);
    const b = x + d * 8.817;
    p.box(b, 1.243, 0.546, 1.571, 27.511, 1.223, 0xb69e85);
    for (const y of [2.197, 10.831, 24.226, 27.818]) p.box(b, y, 0.613, 1.829, 0.422, 1.326, limestone);
  }
  lancet(f, p, x, 13.175, 20.972, 4.218, 5.893, 3);
  for (const y of [11.881, 27.902]) ledge(p, x, y, w + 0.411, 0.573, limestone, 0.853);
  for (const a of centres(12, x, w / 12)) p.box(a, 28.685, 0.243, 0.719, 0.454, 0.652, 0xb1977b);
  p.apron?.([
    [x - 5.063, 2.729],
    [x + 5.063, 2.729],
    [x + 5.063, 14.968],
    [x - 5.063, 14.968],
  ]);
}

const rib = 0xdfd4bf,
  layer = 0xc8baa3,
  reveal = 0x897d6e,
  chalk = 0xd8ccb4;
function sherrill(f, p) {
  const { w, h, base } = f,
    x = w / 2;
  if (base < 1) {
    panel(p, x, -1.364, 0.052, w, 3.994, 0xb1a18b);
    ledge(p, x, 2.409, w, 0.322, layer);
  }
  const street = at(f, 162, 4),
    returns = at(f, 72, 7),
    court = at(f, 342, 6);
  const layers = Math.max(1, Math.round(h / 14.883));
  const pitch = (h - 0.781) / layers;
  const n = layout(w, 4.879),
    step = w / n;
  p.box(x, h - 0.688, 0.136, w + 0.224, 0.667, 0.684, layer);
  for (let j = 0; j < layers; j++) {
    const edge = j * pitch;
    const floor = (base + edge) / 14.8;
    const top = edge + pitch;
    if (j || base) ledge(p, x, edge - 0.017, w, 0.241, rib);
    if (f.front && !j) {
      doors(f, p, x, 0.37, 14.287, 10.521, null, 5.11);
      stair(f, p, x, 0.477, 17.114, 2.511);
      p.apron?.(
        [
          [1.473, 1.487],
          [w - 1.473, 1.487],
          [w - 1.473, 10.775],
          [1.473, 10.775],
        ],
        0xd8d0c1,
      );
      continue;
    }
    if (w < 4.071 || pitch < 10.13) continue;
    const count = street && w > 45 ? Math.round(w / 8.425) : layout(w, 6.958);
    for (const [k, a] of centres(count, x, w / count).entries()) {
      const border = w / count;
      const visible = street
        ? floor > 0.96 && w > 47 && (k === count - 2 || (k === count - 3 && floor < 1.5))
        : returns
          ? floor > 1 && k === Math.floor(count * 0.5)
          : court
            ? w > 11 && (floor < 0.5 || k % 4 !== 0)
            : w > 9 && floor > 1 && k % 3 !== 1;
      if (!visible) continue;
      const width = street || returns ? Math.min(4.128, border * 0.6) : border * 0.811;
      const depth = offset(p, 0, 0, 0.098);
      const y = edge + (floor < 0.5 ? 3.057 : 1.59),
        height = top - y - 1.668;
      panel(p, a, y - 0.442, 0.079, width + 0.84, height + 0.93, reveal);
      light(f, depth, a, y, width, height, iron, width > 5.57 ? 2 : 1, floor < 1 ? 3 : 1, 4);
      if (f.fine)
        for (const d of pair)
          depth.box(a + d * (width * 0.5 + 0.329), y - 0.295, 0.166, 0.304, height + 0.74, 0.441, rib);
    }
    if (street || returns) {
      // Repeated vertical rebates terminate just below the thin horizontal
      // slab joint. Leave broad uninterrupted surfaces at the base.
      const step = street && w > 45 ? w / count : w / n;
      const num = street && w > 45 ? count : n;
      for (const [i, a] of centres(num + 1, x, step).entries()) {
        if (!i || i === num) continue;
        panel(p, a, edge + 0.12, 0.103, 0.084, pitch - 0.301, reveal);
        if (floor < 0.96) continue;
        const dz = fineDepth(f, i, j);
        const pitchH = pitch - 1.321;
        p.box(a, edge + 0.21, dz, 0.357, pitchH, dz * 2 + 0.083, rib);
        p.form(
          [
            [a - 0.17, top - 1.16, dz * 2],
            [a + 0.17, top - 1.16, dz * 2],
            [a + 0.17, top - 0.269, 0],
            [a - 0.17, top - 0.269, 0],
          ],
          0.03,
          chalk,
        );
      }
    }
  }
  if (f.fine && w > 5)
    for (const a of centres(n, x, step)) p.box(a, h - 0.823, 0.384, 0.389, 0.252, 0.412, rib);
}
function fineDepth(f, i, j) {
  return f.fine ? 0.153 + ((i + j) % 3) * 0.035 : 0.151;
}

export function drawLibrary(f, p) {
  if (f.row === 8427) wright(f, p);
  else if (f.row === 8367) sherrill(f, p);
  else return false;
  return true;
}
