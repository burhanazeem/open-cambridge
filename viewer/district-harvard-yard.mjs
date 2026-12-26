// Johnston Gate to Sever Quadrangle. Geometry here sits on five different
// historic profiles from the E-3 tile. The rest of the Yard has its own
// schedule. See walk/DISTRICT-HARVARD.md for references and assumptions.
import { arched, archTrim, roundHead, disk, stroke } from "./district-stonework.mjs";
import {
  white,
  limestone,
  granite,
  iron,
  bronze,
  shade,
  green,
  slate,
  pair,
  centres,
  rail,
  ledge,
  arch,
  medallion,
  sash,
  archedLight,
  doorway,
  steps,
  pediment,
} from "./district-harvard-stone.mjs";

export const yardStudies = {
  7701: {
    id: "318-16",
    name: "University Hall",
    tone: 0xc5bfaf,
    roof: slate,
    kind: "stone",
    use: "academic",
    floors: 3,
    bearing: 283,
    blank: true,
  },
  7669: {
    id: "318-18",
    name: "Massachusetts Hall",
    tone: 0x884433,
    roof: 0x605950,
    kind: "brick",
    use: "academic",
    floors: 3,
    bearing: 13,
    seams: true,
    blank: true,
  },
  7765: {
    id: "318-14",
    name: "Harvard Hall",
    tone: 0xa35740,
    roof: 0x605659,
    kind: "brick",
    use: "academic",
    floors: 2,
    bearing: 193.4,
    frontWidth: 35.1,
    blank: true,
    seams: true,
    crown: [48.1, 0xe0d6bd, "wood", true],
  },
  7889: {
    id: "318-3",
    name: "Holden Chapel",
    tone: 0x7f3e34,
    roof: 0x595358,
    kind: "brick",
    use: "academic",
    floors: 1,
    bearing: 282.4,
    blank: true,
  },
  7695: {
    id: "318-17",
    name: "Sever Hall",
    tone: 0x934635,
    roof: 0xa95a40,
    kind: "brick",
    use: "academic",
    floors: 3,
    bearing: 283.1,
    frontWidth: 30.4,
    blank: true,
  },
};

const brick = 0x884639,
  darkBrick = 0x623429,
  ashlar = 0xbeb3a0;
const blind = 0x272d31;

// Move along the normal to a second plane, for example an inset dormer on
// a roof, while keeping the glass normal and source row from the near wall.
export function atDepth(p, delta) {
  return {
    box: (x, y, z, ...rest) => p.box(x, y, z + delta, ...rest),
    glass: (x, y, z, ...rest) => p.glass(x, y, z + delta, ...rest),
    form: (path, z, c) => p.form(path, z + delta, c),
  };
}

// Eaves, bay returns and dormers can have multiple source triangles at the
// same x. Use the three coordinates of each vertical triangle. Keep the
// rectangle only if its partner closes the sill and both upper corners.
function elevated(f) {
  const spans = new Map(),
    cheeks = [];
  for (const [points] of f.walls ?? []) {
    if (points.some((p) => p[2] < 8)) continue;
    const depths = points.map(([x, y]) => (x - f.X) * f.v - (y - f.Y) * f.u);
    const d = Math.max(...depths);
    if (d < -22 || d > 9) continue;
    const us = points.map(([x, y]) => (x - f.X) * f.u + (y - f.Y) * f.v);
    const ys = points.map((pt) => pt[2]);
    const lo = Math.min(...us),
      hi = Math.max(...us),
      sill = Math.min(...ys),
      top = Math.max(...ys);
    if (hi - lo < 0.111 && top - sill > 3.5 && top - sill < 7.1 && d - Math.min(...depths) > 1.61) {
      cheeks.push({ lo, hi, d, sill, top, points: us.map((x, i) => [x, ys[i], depths[i]]) });
      continue;
    }
    if (hi - lo < 2.14 || top - sill < 3.55 || d - Math.min(...depths) > 0.087) continue;
    const key = [lo, hi, d, top, sill].map((x) => Math.round(x * 12)).join("/");
    if (!spans.has(key)) spans.set(key, { lo, hi, sill, top, d, corners: new Set() });
    for (let i = 0; i < 3; i++) {
      if (Math.min(hi - us[i], us[i] - lo) < 0.08 && Math.min(top - ys[i], ys[i] - sill) < 0.09)
        spans.get(key).corners.add((us[i] - lo < 0.08 ? 0 : 2) + (ys[i] - sill < 0.09 ? 0 : 1));
    }
  }
  return { spans: Array.from(spans.values()).filter((s) => s.corners.size === 4), cheeks };
}

export function dormers(f, p) {
  if (!f.front || f.dist > 350) return;
  const { spans, cheeks } = elevated(f);
  // The east wing of row 7300 steps back behind Wadsworth.
  const limit = f.row === 7300 ? -14 : -9;
  for (const { lo, hi, d, sill, top } of spans) {
    if (hi - lo > 4.54 || top - sill > 7 || sill < 19 || d < limit) continue;
    // Only cap a return when its measured triangle shares the front edge.
    // A slight outward taper keeps the projected triangle nondegenerate.
    for (const side of cheeks) {
      if (Math.abs(side.d - d) > 0.1 || Math.abs(side.sill - sill) > 0.1 || Math.abs(side.top - top) > 0.1)
        continue;
      const k = Math.abs(side.lo - lo) < 0.104 ? -1 : Math.abs(side.hi - hi) < 0.104 ? 1 : 0;
      if (k)
        p.form(
          side.points.map(([x, y, z]) => [x + k * (0.053 + (d - z) * 0.015), y, z]),
          0,
          0xc0b59d,
        );
    }
    const x = (hi + lo) / 2,
      w = hi - lo,
      h = top - sill;
    const t = atDepth(p, d);
    t.box(x, sill + 0.07, 0.041, w - 0.095, h - 0.11, 0.079, white);
    t.glass(x, sill + 0.43, 0.112, w - 0.81, h - 0.79, 0);
    if (f.fine) {
      t.box(x, (sill + top) / 2, 0.145, w - 0.66, 0.149, 0.123, white);
      t.box(x, top - 0.29, 0.126, w + 0.22, 0.283, 0.55, white);
      if (!f.mobile) t.box(x, sill + 0.32, 0.151, 0.115, h - 0.59, 0.047, white);
    }
  }
}

function grating(p, f, x, y, w, h) {
  p.glass(x, y, 0.151, w, h, 4);
  if (f.fine) {
    for (const a of centres(4, x, w / 4)) stroke(p, a, y, a, y + h, 0.209, 0.072, iron);
    p.box(x, y + h * 0.5, 0.177, w, 0.108, 0.15, iron);
  }
}

export function balustrade(f, p, x, y, w, c = white) {
  p.box(x, y, 0.36, w, 0.29, 0.66, c);
  p.box(x, y + 2.18, 0.36, w, 0.28, 0.66, c);
  const count = Math.max(1, Math.round(w / 12.19));
  for (let i = 0; i <= count; i++) p.box(x - w / 2 + (w * i) / count, y, 0.36, 0.73, 2.25, 0.66, c);
  if (f.dist > 290) return;
  const n = Math.max(1, Math.floor(w / (f.fine ? 1.19 : 1.69)));
  for (const a of centres(n, x, w / n)) {
    stroke(p, a, y + 0.16, a, y + 2.31, 0.47, 0.21, c);
    if (f.fine && !f.mobile)
      p.form(
        [
          [a - 0.1, y + 0.19],
          [a + 0.1, y + 0.19],
          [a + 0.205, y + 0.87],
          [a, y + 1.75],
          [a - 0.205, y + 0.87],
        ],
        0.526,
        c,
      );
  }
}

function pilaster(p, f, x, y, h, w) {
  const { box } = p;
  box(x, y, 0.226, w, h, 0.59, ashlar);
  box(x, y + h - 1.67, 0.32, w * 1.31, 1.78, 0.91, limestone);
  box(x, y, 0.29, w * 1.23, 0.884, 0.83, granite);
  if (f.fine) {
    for (const a of centres(5, x, w * 0.173)) stroke(p, a, y + 0.94, a, y + h - 1.78, 0.529, 0.097, 0x918774);
    for (const k of pair) {
      disk(p, x + k * w * 0.543, y + h - 1.04, 0.818, w * 0.241, 0x9a8b74, 14);
      disk(p, x + k * w * 0.543, y + h - 1.04, 0.855, w * 0.183, limestone, 14);
      disk(p, x + k * w * 0.543, y + h - 1.04, 0.885, w * 0.071, 0x948776, 11);
    }
  }
}

function university(f, p) {
  const { w, h } = f,
    x = w / 2,
    long = w > 100;
  ledge(p, x, 0.02, w, 1.19, granite);
  ledge(p, x, 4.63, w, 0.53, ashlar);
  ledge(p, x, 18.85, w, 0.38, ashlar);
  ledge(p, x, h - 3.43, w, 0.86, limestone);
  ledge(p, x, h - 1.51, w, 1.61, white, 1.72);
  if (f.fine) {
    for (let y = 1.21; y < 5; y += 1.24) stroke(p, 0.1, y, w - 0.1, y, 0.082, 0.047, 0x746e61);
    for (const a of centres(Math.floor(w / 1.97), x, 1.96))
      p.box(a, h - 1.81, 0.57, 0.49, 0.52, 0.57, limestone);
  }
  // Chelmsford granite end walls have three shorter ranks. The long
  // facades have double-height lights in the centre flanked by entrances.
  const regular = (a) => {
    grating(p, f, a, 1.28, 4.08, 2.86);
    sash(p, f, a, 8.62, 4.19, 7.32, 0x8c806f, 1);
    sash(p, f, a, 22.67, 4.19, 7.17, 0x8c806f, 1);
    sash(p, f, a, 33.73, 4.19, 3.76, 0x9d9281, 1);
  };
  if (!long) {
    for (const a of centres(5, x, 9.47)) regular(a);
    return;
  }
  const pitch = w / 15.55;
  for (const k of pair) for (const a of [5, 6, 7]) regular(x + k * pitch * a);
  const middle = centres(7, x, pitch);
  for (const a of middle) {
    grating(p, f, a, 1.29, 4.26, 2.88);
    sash(p, f, a, 8.49, 4.59, 7.63, 0x8b8271, 1);
    archedLight(p, f, a, 22.25, 4.86, 13.57, 0xb0a696, 1);
  }
  for (const k of pair) {
    const a = x + 4.032 * pitch * k;
    for (const j of pair) pilaster(p, f, a + 5.14 * j, 5.12, 33.92, 2.32);
    archedLight(p, f, a, 22.25, 4.86, 13.57, 0xb0a696, 1);
    steps(p, f, a, 5.13, 12.72, 1.22);
    doorway(p, f, a, 5.13, 5.84, 8.21, 0x2c3d3b, 0x9a927f, 2);
    arch(p, a, 13.34, 2.95, 2.92, 0.47, limestone, blind);
    roundHead(p, a, 13.34, 0.355, 3.11, 3.11, 1.08, 0xb1a894, 0xccc1ad);
    if (f.fine) {
      for (const j of pair) {
        const b = a + j * 6.13;
        for (let i = 0; i < 10; i++) p.box(b, 5.13 - i * 0.57, 1.24 * i + 0.48, 0.107, 3.09, 0.112, iron);
        p.box(b, 5.09, 1, 0.163, 3.35, 0.196, iron);
        p.box(b, 5.61, 6.11, 12.32, 0.127, 0.145, iron, Math.atan(0.461), Math.PI / 2);
      }
    }
  }
  balustrade(f, p, x, h - 0.06, pitch * 9.41);
}

function massachusetts(f, p) {
  const { w, h } = f,
    x = w / 2;
  if (w < 7) return;
  for (const y of [9.67, 19.52]) ledge(p, x, y, w, 0.39, darkBrick, 0.43);
  ledge(p, x, h - 0.7, w, 0.78, white, 0.91);
  const long = w > 90,
    west = w > 40 && !long;
  const n = long ? 11 : west ? 4 : w > 20 ? 3 : 1;
  const spacing = (w - 2) / n;
  for (const [i, a] of centres(n, x, spacing).entries()) {
    const entry = long && (i === 2 || i === 8);
    if (entry) {
      steps(p, f, a, 0.52, 6.43);
      doorway(p, f, a, 0.49, 3.66, 6.61, green, white);
      p.glass(a, 7.12, 0.271, 3.28, 0.757, 4);
      for (const k of pair) p.box(a + k * 2.2, 0.49, 0.208, 0.63, 7.75, 0.69, white);
      p.box(a, 7.98, 0.34, 5.43, 0.39, 0.96, white);
      p.box(a, 8.41, 0.411, 6.21, 0.317, 1.24, 0xe7daba);
    } else sash(p, f, a, 2.14, 3.3, 5.72);
    sash(p, f, a, 12.03, 3.3, 5.73);
    sash(p, f, a, 21.57, 3.3, 5.29);
  }
  if (long) {
    for (const k of pair) p.box(x + k * (x - 1.12), 0.42, 0.28, 0.279, h - 1.26, 0.31, 0x4c4536);
    dormers(f, p);
  }
  if (west) {
    ledge(p, x, h - 0.3, w, 0.29, brick);
    for (const a of centres(3, x, 9.81)) sash(p, f, a, 31.96, 3.52, 5.88);
    for (const k of pair) rail(p, x + k * x, 30.1, x + k * 10.78, 41.56, 0.168, 0.436, 0.44, white);
    if (f.fine) {
      p.box(x, 39.56, 0.188, 8.42, 1.31, 0.425, 0xa39683);
      p.box(x, 39.88, 0.48, 7.61, 0.387, 0.351, 0xb4ac98);
    }
  }
}

function harvard(f, p) {
  const { w, h, bearing } = f,
    x = w / 2;
  const back = w > 80;
  const low = h < 30;
  const end = w > 40 && w < 44;
  const brickTrim = 0x874332;
  const n = back ? 11 : end ? 3 : w < 20 ? 1 : 4;
  ledge(p, x, 0.06, w, 4.37, ashlar, 0.448);
  ledge(p, x, 4.5, w, 0.36, limestone);
  ledge(p, x, 22.94, w, 0.91, limestone, 1.22);
  if (!low) ledge(p, x, h - 1.02, w, 1.14, limestone, 1.04);
  const center = f.front || back;
  if (center) {
    const isSouth = f.front;
    const y = isSouth ? 5.36 : 0.61;
    if (isSouth) {
      steps(p, f, x, y, 16.86, 1.59);
      for (const k of pair) {
        const a = x + k * 8.48;
        p.box(a, 0.29, 7.52, 0.9, 5.1, 15.82, granite);
        p.box(a, 5.35, 7.46, 1.2, 0.395, 16.01, limestone);
      }
    }
    doorway(p, f, x, y, 5.43, 8.59, green, limestone, 2);
    const rise = y + 8.63;
    arched(p, x, 16.35, 0.26, 3.25, 3.14, rise, shade);
    archTrim(p, x, 16.35, 0.35, 3.22, 3.14, 0.61, limestone);
    for (const k of pair) {
      p.box(x + k * 3.59, y, 0.28, 0.73, 16.36 - y, 0.81, limestone);
      p.box(x + k * 4.62, y, 0.182, 1.51, 16.36 - y, 0.36, 0x413c37);
      p.box(x + k * 5.53, y, 0.308, 0.45, 16.36 - y, 0.99, limestone);
    }
    if (f.fine) {
      for (const j of [-2, -1, 0, 1, 2])
        p.box(x + j * 1.11, rise, 0.369, 0.119, 16.36 - rise + 2.18, 0.135, limestone);
      for (const q of [16.29, 17.88]) p.box(x, q, 0.415, 6.09, 0.169, 0.156, limestone);
    }
    if (isSouth) {
      archTrim(p, x, 23.67, 0.651, 6.43, 2.11, 0.48, limestone);
      pediment(p, f, x, 38.96, 35.23, 8.27, 0.519, limestone, brick);
      medallion(p, x, 42.62, 1.83, limestone, blind, 8, 0.75);
      for (const a of centres(3, x, 10.18)) sash(p, f, a, 27.11, 4.44, 8.21, limestone, 1);
      // The two second-floor wings sit a full 14.1 feet behind the
      // projecting arches. Test for their planes before filling them.
      for (const k of pair) {
        const found = f.walls?.some(([pts]) =>
          pts.every(([a, b, c]) => {
            const z = (a - f.X) * f.v - (b - f.Y) * f.u;
            const u = (a - f.X) * f.u + (b - f.Y) * f.v;
            return Math.abs(z + 14.1) < 0.33 && k * (u - x) > 16.9 && c >= 23.51;
          }),
        );
        if (!found) continue;
        const t = atDepth(p, -14.12);
        for (const a of centres(4, x + k * 35.61, 8.84)) sash(t, f, a, 27.17, 4.32, 8.06, limestone, 1);
      }
      cupola(f, p);
    }
  }
  if (low && w > 24) balustrade(f, p, x, h - 0.08, w - 0.37, limestone);
  const openings = f.front ? [x - 11.76, x + 11.76] : centres(n, x, w / n);
  for (const a of openings) {
    if (center && Math.abs(a - x) < 6.6) continue;
    grating(atDepth(p, 0.29), f, a, 1.35, 4.15, 2.63);
    archedLight(p, f, a, 7.31, 4.36, 10.85, limestone);
    if (f.fine) archTrim(p, a, 15.98, 0.18, 2.59, 2.58, 0.66, brickTrim);
    if (back) sash(p, f, a, 26.84, 4.33, 8.13, limestone, 1);
  }
  if (end) {
    for (const k of pair) rail(p, x + k * x, 39.17, x, 48, 0.27, 0.458, 0.72, limestone);
    for (const k of pair) p.box(x + k * (x - 0.57), 4.89, 0.301, 1.12, 18.06, 0.687, brickTrim);
  }
}

// Existing eight-sided lantern, centre and radii measured in the 2010 tile.
function cupola(f, p) {
  const x = f.w / 2 - 0.29,
    z = -35.52;
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const face = (y, r, w, h, d, c) => p.box(x + r * Math.sin(a), y, z + r * Math.cos(a), w, h, d, c, 0, a);
    face(50.17, 6.41, 5.5, 18.5, 0.37, white);
    face(54.41, 6.64, 3.21, 11.19, 0.27, 0x746652);
    face(55.12, 6.792, 2.72, 9.69, 0.218, 0x443e33);
    for (const y of [51.13, 53.95, 66.14, 68.11]) face(y, 6.52, 5.81, 0.69, 0.81, white);
    if (f.fine) for (let j = 0; j < 8; j++) face(55.65 + 1.1 * j, 6.935, 2.79, 0.253, 0.167, limestone);
  }
}

function holden(f, p) {
  const { w, h } = f,
    x = w / 2;
  ledge(p, x, 0.19, w, 0.56, granite);
  ledge(p, x, h - 1, w, 1.09, white, 1.31);
  for (const k of pair)
    for (const a of [1.83, 5.1]) p.box(x + k * (x - a), 0.37, 0.192, 1.66, h - 1.34, 0.55, 0x71382c);
  if (w > 40) {
    for (const a of centres(3, x, 11.35)) archedLight(p, f, a, 5.68, 4.15, 12.31);
    return;
  }
  doorway(p, f, x, 0.5, 4.78, 8.31, 0x1b312f, white);
  steps(p, f, x, 0.54, 8.32);
  arch(p, x, 8.82, 2.42, 2.22, 0.47, white, limestone);
  for (const k of pair) p.box(x + k * 3.02, 0.51, 0.28, 1.04, 11.31, 0.89, white);
  p.box(x, 11.55, 0.29, 7.65, 1.29, 0.9, white);
  ledge(p, x, 12.79, 8.26, 0.68, white, 1.32);
  if (f.front) {
    pediment(p, f, x, h - 0.15, w + 0.76, 12.46, 0.52, white, 0x355275);
    // Simplified carved scrolls, deliberately omitting the school insignia.
    medallion(p, x, h + 4.39, 1.24, white, 0x84483d, 9, 0.73);
    for (const k of pair) {
      for (const [dx, dy, r] of [
        [1.79, 4.51, 1.31],
        [3.63, 3.45, 1.09],
        [5.94, 2.78, 0.87],
        [7.61, 2.13, 0.56],
      ]) {
        archTrim(p, x + k * dx, h + dy, 0.852, r, r, 0.26, white);
        rail(p, x + k * dx, h + dy - r, x + k * (dx + 1.73), h + dy - 0.24, 0.824, 0.27, 0.25, white);
      }
      for (let i = 0; i < 6; i++)
        p.box(x + k * (i + 1.8), h + 1.07 + i * 0.49, 0.861, 0.45, 1.04, 0.25, white, -k * 0.55);
    }
  }
}

function severBands(f, p) {
  const { w, h } = f,
    x = w / 2;
  p.box(x, 0.19, 0.055, w, 3.88, 0.159, 0x864735);
  for (const y of [4.17, 17.93, 33.06, h - 1.71]) {
    const opening = y < 5 && (f.front || (w > 60 && Math.abs(f.bearing - 103) < 1));
    const span = opening ? x - 8.52 : w;
    for (const a of opening ? [span / 2, w - span / 2] : [x]) {
      p.box(a, y, 0.174, span, 0.44, 0.54, darkBrick);
      if (f.fine) p.box(a, y + 0.39, 0.195, span, 0.23, 0.58, 0xb47054);
    }
  }
  p.box(x, h - 1.02, 0.157, w, 0.84, 0.81, 0x5e3b33);
}

function severBay(f, p, x, span, count, level) {
  const pitch = span / count;
  const h = [8.15, 8.84, 7.65][level];
  const y = [6.19, 20.11, 36.44][level];
  p.box(x, y - 0.21, 0.075, span, h + 0.39, 0.133, 0x452c26);
  for (const a of centres(count, x, pitch)) {
    const width = Math.min(3.56, pitch - 0.48);
    p.glass(a, y, 0.176, width, h, 1);
    if (f.fine) {
      p.box(a, y + h * 0.669, 0.211, width, 0.186, 0.129, bronze);
      if (!f.mobile) p.box(a, y + h * 0.669, 0.21, 0.117, h * 0.329, 0.113, bronze);
    }
    if (a > x - span / 2 + pitch) p.box(a - pitch / 2, y, 0.221, 0.36, h, 0.57, 0xb27353);
  }
  if (level === 0 && f.fine) for (const a of centres(2, x, 4.36)) grating(p, f, a, 1.37, 3.18, 1.91);
  ledge(p, x, y - 0.52, span + 0.62, 0.48, 0xa9654d);
  if (f.fine) p.box(x, y + h + 0.231, 0.172, span + 0.37, 0.349, 0.514, brick);
}

function severPortal(f, p) {
  const { w } = f,
    x = w / 2;
  const deep = 0x412d27,
    trim = 0xa75b43;
  steps(p, f, x, 3.08, 15.78, 1.38);
  arched(p, x, 9.46, 0.194, 7.68, 7.56, 3.08, deep);
  // Three recessed archivolts over a pair of arched doors.
  for (let i = 0; i < 3; i++) {
    const r = 5.67 + i * 0.938,
      z = 0.33 + i * 0.242;
    archTrim(p, x, 9.47, z, r, r, 0.67, i === 1 ? 0x86402f : 0xaa654e);
    for (const k of pair) p.box(x + k * (r + 0.28), 3.01, z - 0.11, 0.69, 6.53, 0.29, trim);
  }
  roundHead(p, x, 9.46, 0.859, 7.97, 7.97, 0.609, brick, 0x95503a, 23);
  arched(p, x, 9.49, 0.272, 4.91, 4.75, 3.18, 0x4e5349);
  p.box(x, 3.21, 0.286, 0.13, 10.99, 0.071, iron);
  for (const k of pair) {
    p.box(x + k * 8.11, 8.49, 0.553, 1.78, 1.17, 1.19, ashlar);
    p.box(x + k * 0.85, 5.43, 0.361, 0.136, 1.09, 0.145, 0xb99458);
    if (f.fine)
      for (const y of [5.09, 7.73, 10.27]) {
        p.box(x + k * 2.38, y, 0.319, 4.71, 0.127, 0.064, iron);
        for (const j of pair) rail(p, x + k * 2.01, y, x + k * 3.23, y + j * 0.621, 0.33, 0.124, 0.082, iron);
      }
  }
  pediment(p, f, x, 51.05, w + 0.44, 10.03, 0.61, 0x8f5e50, 0x84432f);
  for (const level of [1, 2]) {
    severBay(f, p, x, 21.43, 5, level);
    const y = level === 1 ? 16.67 : 33.28;
    p.box(x, y, 0.419, 23.78, 2.72, 0.89, 0xa65538);
    p.box(x, y + 0.27, 0.878, 23.11, 2.14, 0.17, 0x743727);
    if (f.fine)
      for (const a of centres(13, x, 1.686)) {
        const color = 0xbd7351;
        p.box(a, y + 0.856, 0.985, 1.01, 1.01, 0.163, color, Math.PI / 4);
        p.box(a, y + 1.065, 1.079, 0.55, 0.55, 0.121, 0x753827, Math.PI / 4);
      }
  }
}

function sever(f, p) {
  const { bearing, w } = f,
    x = w / 2;
  severBands(f, p);
  if (f.front) {
    severPortal(f, p);
  } else if (w < 7) {
    // The existing rounded stair towers are faceted. Set one narrow
    // dark sash on each supported return and keep the belt at the sill.
    for (const y of [6.19, 20.11, 36.44]) {
      p.glass(x, y, 0.159, w * 0.755, 7.91, 1);
      if (f.fine) p.box(x, y + 5.66, 0.184, w * 0.799, 0.16, 0.174, bronze);
    }
  } else if (w > 76) {
    // The short ends of Sever deliberately have long runs of plain brick.
    for (let j = 0; j < 3; j++) severBay(f, p, x, 12.84, 3, j);
  } else if (w > 60 && Math.abs(bearing - 103) < 1) {
    // Classical return on the east, distinct from the Yard portal.
    steps(p, f, x, 2.64, 14.73);
    doorway(p, f, x, 2.64, 8.71, 10.72, bronze, ashlar, 2);
    pediment(p, f, x, 13.75, 12.15, 2.66, 0.76, ashlar, 0x794331);
    for (const k of pair)
      for (let j = 0; j < 3; j++) severBay(f, p, x + k * 23.37, 15.27, j === 2 ? 4 : 3, j);
    for (const j of [1, 2]) severBay(f, p, x, 19.44, 5, j);
  } else {
    for (let j = 0; j < 3; j++) severBay(f, p, x, Math.min(23, w * 0.77), w > 24 ? 5 : j === 2 ? 4 : 3, j);
  }
}

export function drawYard(f, p) {
  switch (f.row) {
    case 7701:
      university(f, p);
      break;
    case 7669:
      massachusetts(f, p);
      break;
    case 7765:
      harvard(f, p);
      break;
    case 7889:
      holden(f, p);
      break;
    case 7695:
      sever(f, p);
      break;
    default:
      return false;
  }
  return true;
}
