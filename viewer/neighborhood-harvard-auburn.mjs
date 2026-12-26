// Front, busway and parking-deck elevations differ on this block. Keep
// their own floor datums across the short planes at survey breaks.
import {
  at,
  centres,
  layout,
  grade,
  pair,
  offset,
  panel,
  light,
  lamp,
  lintel,
  stair,
  shops,
  granite,
  limestone,
  black,
  bronze,
  brass,
  arched,
  archTrim,
  roundHead,
  stroke,
} from "./neighborhood-harvard-joinery.mjs";
import { sashBand, doors } from "./neighborhood-harvard-story.mjs";
const common = { kind: "brick", blank: true, section: true, upper: true, use: "office", roof: 0x777370 };
const copper = 0x647d71,
  cream = 0xe2d8c3,
  cast = 0xb7a78c,
  steel = 0x475052,
  charcoal = 0x252d2f,
  smoke = 0x585c5c;

export const auburn = {
  15643: {
    ...common,
    id: "380-6",
    name: "Harvard Square Hotel",
    tone: 0xb07659,
    use: "hotel",
    floors: 6,
    bearing: 26.52,
    frontWidth: 21.72,
    inset: 53,
    groundInset: 49,
    minH: 7,
  },
  7103: {
    ...common,
    id: "380-3",
    name: "114 Mount Auburn and Flour",
    tone: 0x9d5038,
    bearing: 26.17,
    frontWidth: 64.05,
    floors: 7,
    crown: [71.13, copper, "metal"],
  },
  7171: {
    ...common,
    id: "380-1",
    name: "Chapman Arms",
    tone: 0x74392d,
    bearing: 26.23,
    frontWidth: 42.31,
    use: "residential",
    floors: 4,
    minW: 2.9,
  },
  7261: {
    ...common,
    id: "356-26",
    name: "University Place",
    tone: 0x994932,
    bearing: 26.51,
    frontWidth: 48.48,
    floors: 6,
  },
  15888: {
    ...common,
    id: "356-28",
    name: "University Green",
    tone: 0x924332,
    bearing: 25.6,
    frontWidth: 23.6,
    use: "residential",
    floors: 5,
    roof: 0x5a5a5c,
  },
};

function slit(p, x, y, width, depth, paint, shade) {
  p.box(x, y, 0.211, width, 0.327, depth, paint);
  p.box(x, y + 0.274, 0.148, width, 0.069, depth + 0.015, shade);
}

function hotel(f, p) {
  const { w, h, base } = f,
    x = w / 2;
  if (w < 4.31) return;
  if (f.front) {
    // Blank stair blade with a narrow slot on its return. The hotel
    // sign is low and flush, well below the upper landing.
    p.box(x, 4.31, 0.148, w * 0.824, 5.443, 0.467, 0xb8b29f);
    p.sign(x, 6.449, 0.426, w * 0.751, 2.243, "HARVARD SQUARE", null, charcoal);
    p.sign(x, 4.768, 0.426, w * 0.371, 1.56, "HOTEL", null, charcoal);
    p.box(x, h - 0.65, 0.172, w, 0.672, 0.457, limestone);
    if (f.fine)
      for (const a of centres(2, x, 9.4)) {
        p.box(a, 10.62, 0.51, 0.208, 0.146, 1, steel);
        p.box(a, 10.39, 1.053, 0.617, 0.341, 0.376, steel);
      }
    return;
  }
  if (w < 11 && at(f, 297.6, 1) && h > 50) {
    for (let i = 0; i < 5; i++) sashBand(f, p, x, 1.98 + i * 10.282, w * 0.875, 9.32, 2, grayRail, 0.471);
    return;
  }
  if (base === 0 && at(f, 26.5) && w > 14 && h > 19 && h < 22) {
    const g = grade(f, x) + 0.274;
    doors(f, p, x, g, w - 1.317, 10.8 - g, "", 4.83);
    p.box(x, 10.084, 2.56, w + 0.13, 0.91, 5.316, charcoal);
    p.box(x, 10.85, 5.211, w + 0.247, 0.24, 0.193, 0xa39678);
    p.apron?.([
      [0.8, 0],
      [w - 0.8, 0],
      [w + 1, 19],
      [-1, 19],
    ]);
    sashBand(f, p, x, 13.21, w * 0.624, 5.188, 2, steel, 0);
    return;
  }
  if (!base && h < 12) {
    // The model retains an opaque parking deck. Paint its openings
    // against a dark backing instead of pretending they can be entered.
    const count = layout(w, 15.6),
      t = w / count;
    for (const a of centres(count, x, t)) {
      panel(p, a, 1.27, 0.061, t - 1.16, 6.39, 0x26282a);
      if (f.fine) {
        panel(p, a, 5.583, 0.081, t - 1.183, 1.544, 0x373a39);
        panel(p, a, 4.817, 0.091, Math.min(2.53, t * 0.56), 0.081, 0xdbce98);
        for (const d of pair) p.box(a, 1.84 + d * 0.454, 0.239, t - 0.61, 0.106, 0.29, grayRail);
      }
      p.box(a - t / 2 + 0.374, -1, 0.217, 0.74, 9.19, 0.542, granite);
      p.box(a - t / 2 + 0.374, -0.74, 0.264, 0.76, 4.01, 0.577, 0xbc8c38);
    }
    p.box(x, 7.42, 0.194, w, 1.687, 0.59, granite);
    p.box(x, 9.08, 0.248, w, 0.473, 0.711, cream);
    return;
  }
  if (w < 6.7) return;
  if (base > 49) {
    const n = layout(w, 10.13),
      pitch = w / n;
    for (const a of centres(n, x, pitch))
      sashBand(f, p, a, 1.01, pitch * 0.784, Math.min(h - 1.89, 7.27), 2, cream, 0);
    p.box(x, h - 0.695, 0.242, w, 0.691, 0.641, cream);
    return;
  }
  const start = base ? 0 : h > 45 ? 10.57 : 0;
  const levels = layout(h - start, 10.02),
    bays = layout(w, w > 100 ? 18.86 : 13.31);
  const step = w / bays,
    q = (h - start - 0.46) / levels;
  if (start) {
    panel(p, x, 0.46, 0.098, w - 0.2, start - 0.64, 0x373431);
    for (const a of centres(bays, x, step)) {
      p.box(a - step * 0.41, -1, 0.296, 1.31, start + 1.08, 0.657, granite);
      if (f.fine) p.glass(a + 0.78, 1.32, 0.126, step - 3.079, 7.1, 4);
    }
    p.box(x, start - 0.493, 0.208, w, 0.5, 0.552, cream);
  }
  for (let i = 0; i < levels; i++) {
    const y = start + (i + 0.24) * q;
    for (const [j, a] of centres(bays, x, step).entries()) {
      if (step > 15 && j % 4 !== 0) {
        for (const d of pair) light(f, p, a + d * step * 0.21, y, step * 0.312, q * 0.511, cream, 2, 1);
      } else light(f, p, a, y, Math.min(step * 0.62, 7.21), q * 0.514, cream, 2, 1);
    }
  }
  p.box(x, h - 0.43, 0.154, w, 0.443, 0.425, cream);
}

const grayRail = 0xb1ada0;
function copperStory(f, p, y, w, h) {
  panel(p, w / 2, y, 0.086, w, h, copper);
  const n = layout(w, 12.22),
    t = w / n;
  for (const a of centres(n, w / 2, t)) {
    sashBand(f, p, a, y + h * 0.177, t * 0.778, h * 0.645, layout(t, 4.091), steel, 0.693);
    if (f.fine) {
      for (const d of pair) p.box(a + d * t * 0.45, y, 0.156, 0.132, h, 0.144, 0x435e55);
    }
  }
  p.box(w / 2, y + h - 0.287, 0.199, w, 0.313, 0.633, steel);
}
function flour(f, p) {
  const { w, h, base } = f,
    x = w / 2;
  if (w < 4.63) return;
  if (base > 82) {
    if (w > 18 && f.fine)
      for (let i = 0; i < 5; i++) panel(p, x, h * 0.31 + i * 0.57, 0.123, w * 0.721, 0.29, steel);
    return;
  }
  if (base > 70) {
    copperStory(f, p, 0, w, h);
    return;
  }
  const top = h > 80 ? 71.207 : h;
  const side = at(f, 116, 2) && h > 80;
  const group = side && w > 17 && w < 24;
  const ground = 14.2;
  if (f.front) {
    const east = w * 0.677;
    shops(f, p, ground, [[1, "FLOUR", 0x4b534e, 0xb7ad88, 0xffefc9]], 0.26, east - 0.26);
    const a = east + (w - east) * 0.5;
    const g = grade(f, a) + 0.317;
    doors(f, p, a, g, w - east - 1.155, ground - g - 0.87, "114", 3.66);
    p.box(east, 0.107, 0.59, 0.776, ground - 0.27, 1.271, granite);
    p.apron?.([
      [east + 0.58, 0],
      [w, 0],
      [w, 10.2],
      [east + 0.58, 10.2],
    ]);
  } else {
    const nb = layout(w, 17.14),
      step = w / nb;
    for (const a of centres(nb, x, step))
      sashBand(f, p, a, 2.3, step - 1.81, 10.2, layout(step, 4.48), steel, 0.753, side);
    p.box(x, -1, 0.117, w, 3.012, 0.47, granite);
  }
  slit(p, x, 13.852, w, 0.683, cast, grayRail);
  const n = layout(w, group ? 17.96 : 13.15),
    pitch = w / n,
    q = (top - ground - 0.654) / 5;
  const pen = group ? offset(p, 0, 0, 0.72) : p;
  if (group) p.box(x, ground, 0.329, w, top - ground, 0.774, copper);
  for (let i = 0; i < 5; i++) {
    const y = ground + i * q;
    for (const a of centres(n, x, pitch)) {
      const width = pitch * (group ? 0.863 : 0.746),
        ww = Math.max(width - 1.285, 1.874);
      const b = y + 0.982,
        gh = q - 3.491;
      panel(pen, a, b, 0.077, width, gh + 1.63, group ? 0x556f65 : cast);
      sashBand(f, pen, a, b + 0.796, ww, gh, layout(ww, 3.769), cream, 0.686);
      if (f.fine) {
        for (const d of pair)
          pen.box(a + d * (width / 2 - 0.254), b, 0.165, 0.481, gh + 1.543, 0.337, group ? copper : cast);
        pen.box(a, b + 0.257, 0.235, width + 0.171, 0.47, 0.599, group ? copper : limestone);
      }
    }
    if (group) p.box(x, y + q - 0.288, 0.681, w, 0.349, 0.409, steel);
  }
  p.box(x, top - 0.713, 0.403, w, 0.684, 0.98, cast);
  if (h > 80) copperStory(f, p, top, w, h - top);
}

function craigieEntry(f, p, x) {
  const g = grade(f, x) + 2.43,
    b = g + 7.67,
    r = 3.22;
  arched(p, x, b, 0.136, r, r, g, 0x292c2c);
  for (const d of pair) {
    p.box(x + d * (r + 0.464), g, 0.212, 0.911, 7.696, 0.463, cream);
    p.box(x + d * (r + 0.926), g, 0.237, 0.09, 7.716, 0.513, limestone);
    p.box(x + d * 2.62, g, 0.266, 0.957, 7.76, 0.58, cream);
    p.glass(x + d * 2.617, g + 2.26, 0.581, 0.623, 4.815, 4);
    for (let j = 0; j < 4; j++) panel(p, x + d * 2.617, g + 2.26 + 1.2 * j, 0.592, 0.666, 0.091, cream);
  }
  roundHead(p, x, b, 0.42, r, r, 0.958, cream, 0xd9c7a7, 19);
  archTrim(p, x, b, 0.468, r - 0.157, r - 0.157, 0.177, limestone);
  p.box(x, g, 0.167, 4.213, 7.72, 0.495, 0x455765);
  p.glass(x, g + 2.96, 0.437, 3.47, 4.12, 4);
  p.box(x, b - 0.185, 0.274, r * 2 + 0.306, 0.483, 0.709, cream);
  p.box(x, g + 2.79, 0.473, 3.84, 0.198, 0.152, cream);
  if (f.fine) {
    for (let i = -1; i <= 1; i++) panel(p, x + i * 0.827, g + 2.96, 0.476, 0.106, 4.121, steel);
    for (let i = 1; i <= 3; i++) panel(p, x, g + 2.96 + i, 0.49, 3.526, 0.096, steel);
    p.box(x + 1.81, g + 3.21, 0.555, 0.117, 1.458, 0.284, brass);
    p.box(x, b + 0.681, 0.467, 0.109, 2.872, 0.243, black);
    lamp(f, offset(p, 0, 0, 0.52), x, b - 0.17, 0.54, 0.77);
  }
  stair(f, p, x, g, 7.769, 5.313, true);
  p.apron?.([
    [x - 4.72, 4.83],
    [x + 4.72, 4.83],
    [x + 4.72, 15.2],
    [x - 4.72, 15.2],
  ]);
}
function chapman(f, p) {
  const { w, h } = f,
    x = w / 2;
  if (f.base || h < 44) return;
  const round = w < 5.1;
  const r = round ? 0.268 : 0;
  const skin = 0x6a3428;
  const span = w + 2 * r;
  p.box(x, -1, 0.151, span, 3.641, 0.387, skin);
  p.box(x, 2.386, 0.122, span, 0.614, 0.516, limestone);
  p.box(x, 13.375, 0.136, span, 0.566, 0.479, cream);
  p.box(x, 45.44, 0.181, span, 4.96, 0.487, cream);
  for (const [b, t, d] of [
    [45.027, 0.482, 0.79],
    [48.92, 0.549, 1.346],
    [49.642, 0.858, 1.788],
  ]) {
    p.box(x, b, 0.298, span + r, t, d, cream);
  }
  // The two drums are faceted arcs on a measured radius. Only every
  // other facet carries a light. Slip each ring past the shared edge.
  if (round && ![26.4, 80.2, 336.7, 298.5, 127, 170, 207, 241].some((a) => at(f, a, 3.7))) return;
  const n = f.front ? 5 : layout(w, 9.392),
    t = w / n;
  for (let i = 0; i < 4; i++) {
    const y = 4.042 + 10.693 * i;
    for (const [j, a] of centres(n, x, t).entries()) {
      if (f.front && j === 2 && !i) {
        craigieEntry(f, p, a);
        continue;
      }
      const width = round ? Math.min(w - 0.967, 3.187) : Math.min(t * 0.492, 4.079);
      const high = i ? 6.477 : 6.72;
      if (!i && !round) {
        panel(p, a, 0.483, 0.374, width * 0.817, 1.31, charcoal);
        if (f.fine) for (const q of [-1, 0, 1]) panel(p, a + q * 0.713, 0.487, 0.398, 0.097, 1.279, grayRail);
      }
      light(f, p, a, y, width, high, 0xc2b59f, 2, 2, 0);
      const trim = i === 3 ? cream : 0xd2bd9b;
      if (i === 0 || i === 3 || f.fine)
        lintel(
          f,
          p,
          a,
          y + high + 0.229,
          width - 0.03,
          trim,
          i === 3 ? 2.996 : i === 0 ? 1.659 : 0.692,
          false,
        );
      if (f.fine) p.box(a, y - 0.38, 0.251, width + 0.722, 0.335, 0.685, trim);
    }
  }
}

function portico(f, p, x, w, y, high) {
  const r = w / 2 - 0.961;
  const rise = Math.min(3.77, r * 0.524);
  const b = high - rise;
  arched(p, x, b, 0.228, r, rise, y, 0x342c26);
  archTrim(p, x, b, 0.272, r, rise, 0.635, cast);
  for (const d of pair) {
    p.box(x + d * (r + 0.33), y, 0.341, 0.812, b - y, 0.726, cast);
    p.box(x + d * (r + 0.39), b - 0.51, 0.492, 1.069, 0.466, 1.062, limestone);
  }
  if (f.fine) {
    for (let i = 1; i < (b - y) / 2.47; i++)
      for (const d of pair) panel(p, x + d * (r + 0.33), y + i * 2.466, 0.719, 0.789, 0.083, 0x695344);
    roundHead(p, x, b, 0.344, r + 0.07, rise + 0.091, 0.511, 0xbaa98f, 0xb59f7d, 17);
  }
}
function offices(f, p) {
  const { w, h, base } = f,
    x = w / 2;
  if (w < 6 || base > 45) return;
  const main = at(f, 26.5) || at(f, 116.3);
  const count = layout(h, 12.62),
    bottom = base ? 0 : 15.432;
  const levels = base ? count : Math.max(1, count - 1);
  const q = (h - bottom - 1.31) / levels;
  const bays = f.front ? 3 : layout(w, 15.34),
    t = w / bays;
  if (!base) {
    panel(p, x, -0.91, 0.057, w, bottom + 1.625, cast);
    const n = layout(w, 14.87),
      pitch = w / n;
    for (const [j, a] of centres(n, x, pitch).entries()) {
      if (main && pitch > 10) {
        portico(f, p, a, pitch, -0.43, bottom - 1.16);
        // Recessed glass behind the arched shadow.
        if (f.front && j === 1) {
          const g = grade(f, a) + 0.379;
          doors(f, offset(p, 0, 0, 0.213), a, g, pitch - 4.248, 11.628 - g, "124", 1.418);
          stair(f, p, a, g, pitch - 3.75, 1.818);
          p.apron?.([
            [a - 7, 0],
            [a + 7, 0],
            [a + 7, 18],
            [a - 7, 18],
          ]);
        } else sashBand(f, offset(p, 0, 0, 0.237), a, 1.026, pitch - 3.871, 9.975, 3, charcoal, 0.719, true);
      } else sashBand(f, p, a, 2.498, pitch * 0.731, 9.777, 2, bronze, 0.716);
    }
    p.box(x, bottom - 0.199, 0.204, w, 0.41, 0.534, 0x853c2e);
  }
  for (let i = 0; i < levels; i++) {
    const y = bottom + i * q;
    const crown = i === levels - 1 && h > 73 && main;
    for (const [j, a] of centres(bays, x, t).entries()) {
      const width = t * 0.69,
        low = y + q * 0.187,
        high = q * (crown ? 0.51 : 0.619);
      if (crown || j === 0 || j === bays - 1) {
        sashBand(f, p, a, low, width, high, 2, steel, 0);
        if (crown) {
          arched(p, a, low + high, 0.124, width * 0.5, 1.68, low + high, steel);
          archTrim(p, a, low + high, 0.189, width * 0.5, 1.68, 0.703, 0x84402b);
          if (f.fine) p.box(a, low + high, 0.154, 0.103, 1.611, 0.17, 0x99927e);
        }
      } else {
        for (const d of pair) sashBand(f, p, a + d * width * 0.282, low, width * 0.445, high, 1, steel, 0);
      }
      if (f.fine) p.box(a, low - 0.276, 0.219, width + 0.46, 0.261, 0.559, cast);
    }
    p.box(x, y + q - 0.066, 0.119, w, 0.153, 0.288, 0x733321);
  }
  if (f.front) {
    // Segmented coping follows the actual shallow vault, set nearly
    // two feet back. The front wall frame itself stops below the arc.
    const points = [
      [2.2, 90.2],
      [7.2, 93.3],
      [12.6, 95.6],
      [18.2, 97],
      [24, 97.5],
      [29.9, 97],
      [35.5, 95.6],
      [40.9, 93.3],
      [45.9, 90.2],
    ];
    for (let i = 1; i < points.length; i++) {
      const [a, b] = points[i - 1],
        [u, v] = points[i];
      stroke(p, a, b - 0.371, u, v - 0.371, -1.58, 0.616, cast);
    }
    if (f.fine)
      for (let k = 0; k < 5; k++) panel(p, 24.05, 90.9 + 0.786 * k, -1.701, 24 - 2.414 * k, 0.46, smoke);
  }
  p.box(x, h - 1.26, 0.186, w, 1.29, 0.51, limestone);
  p.box(x, h - 0.358, 0.311, w, 0.377, 0.786, grayRail);
}
function green(f, p) {
  const { w, h } = f,
    x = w / 2;
  if (f.base || w < 6.87 || h < 10) return;
  const n = layout(h, 11.516),
    t = (h - 1.384) / n;
  const count = layout(w, 13.271),
    pitch = w / count;
  const gable = at(f, 26) && Math.abs(f.left - f.right) > 7 && w > 22;
  const porch = at(f, 26) && w > 13.34 && w < 13.9;
  p.box(x, -0.937, 0.137, w, 2.38, 0.384, 0xa1755b);
  for (let i = 0; i < n; i++) {
    if (!i && gable) continue;
    for (const a of centres(count, x, pitch)) {
      if ((gable && Math.abs(a - w * 0.5) < 1) || (gable && (f.left > f.right ? a < x : a > x))) continue;
      const high = t * 0.581,
        bottom = (i + 0.237) * t,
        sw = pitch * (porch ? 0.91 : 0.575);
      if (f.fine) sashBand(f, p, a, bottom, sw, high, layout(sw, 3.66), 0xbfae92, 0.467);
      else p.glass(a, bottom, 0.123, sw, high, 0);
      if (porch) {
        p.box(a, bottom - 1.42, 0.587, pitch - 0.31, 0.679, 1.394, cast);
        p.box(a, bottom + 1.683, 1.193, pitch - 0.32, 0.15, 0.137, steel);
        if (f.fine)
          for (const at of centres(19, a, (pitch - 0.54) / 19))
            p.box(at, bottom - 0.76, 1.201, 0.072, 2.49, 0.072, steel);
      }
    }
  }
  if (gable && f.front) {
    const a = w,
      span = 19.276;
    const y = grade(f, a) + 0.5;
    for (const d of pair) light(f, p, a + d * 17.53, 3.081, 5.26, 6, cream, 2, 1);
    panel(p, a, -0.87, 0.149, span + 3, 25.322, cast);
    portico(f, offset(p, 0, 0, 0.184), a, span, 0.152, 20.51);
    doors(f, offset(p, 0, 0, 0.327), a, y, span - 4.334, 12.711 - y, "", 1.926);
    stair(f, p, a, y, span - 4.56, 1.77);
    p.apron?.([
      [a - 7, 0],
      [a + 7, 0],
      [a + 7, 10.7],
      [a - 7, 10.7],
    ]);
    p.sign(a, 21.46, 0.218, 4.395, 1.792, "130", null, charcoal);
    for (const high of [24.88, 35.51, 45.32]) {
      portico(f, p, a, span - 1, high, high + (high > 45 ? 7.012 : 8.269));
      sashBand(
        f,
        offset(p, 0, 0, 0.219),
        a,
        high + 0.389,
        span - 4.098,
        high > 45 ? 3.84 : 4.816,
        3,
        cream,
        0,
      );
      p.box(a, high + 2.09, 0.932, span - 1.605, 0.107, 0.231, steel);
      if (f.fine)
        for (const at of centres(21, a, (span - 1.7) / 21))
          p.box(at, high, 0.936, 0.089, 2.103, 0.093, steel);
    }
  }
  p.box(x, h - 0.549, 0.201, w, 0.54, 0.597, cream);
}
export function drawAuburn(f, p) {
  switch (f.row) {
    case 15643:
      hotel(f, p);
      break;
    case 7103:
      flour(f, p);
      break;
    case 7171:
      chapman(f, p);
      break;
    case 7261:
      offices(f, p);
      break;
    case 15888:
      green(f, p);
      break;
    default:
      return false;
  }
  return true;
}
