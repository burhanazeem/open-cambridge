// From the two Biogen sites on the diagonal through the Kendall Street
// lab campus. Survey roof terraces determine the breaks in the façades.
import {
  coal,
  iron,
  ink,
  zinc,
  nickel,
  white,
  granite,
  sand,
  site,
  facing,
  interval,
  ground,
  paving,
  door,
  shade,
  metalBand,
  curtain,
  ribbon,
  mechanical,
  lobby,
} from "./neighborhood-east-joinery.mjs";

const high = { upper: true, section: true, inset: 65 };
export const eastern = {
  14315: site("591-16", "115 Broadway · Kendall Center", "metal", 0x4b5056, 6, 299.2, "lab", {
    ...high,
    frontBase: 1,
    frontWidth: 68.52,
  }),
  14402: site("591-1", "250 Binney · Biogen", "brick", 0x92523b, 2, 299.4, "lab", {
    ...high,
    frontWidth: 242.29,
  }),
  14334: site("607-1", "300 Third", "stone", 0xc6bba7, 4, 3.2, "lab", { ...high, frontWidth: 52.46 }),
  14272: site("620-11", "675 West Kendall and 318 Third", "brick", 0xcba66b, 6, 279.4, "lab", {
    ...high,
    frontWidth: 55.62,
  }),
  14253: site("620-88", "650 East Kendall", "glass", 0x56777e, 6, 279.35, "lab", {
    ...high,
    frontWidth: 177.25,
  }),
  14154: site("620-59", "450 Kendall · Innovation Clock", "glass", 0x445d63, 5, 279.66, "office", {
    ...high,
    frontWidth: 53.8,
  }),
  14215: site("620-2", "500 Kendall · Genzyme Center", "glass", 0x53686b, 12, 279.6, "office", {
    ...high,
    frontWidth: 42.49,
    frontX: 8209,
    frontY: -5083,
  }),
  15239: site("620-56", "350 Kendall · garage entrance", "metal", 0x677579, 1, 287.4, "office", {
    ...high,
    frontWidth: 69.89,
  }),
};

function broadway(f, p) {
  const { base, w, h, front, fine } = f;
  if (w < 4) return true;
  if (base > 85 || (base > 10 && h < 15)) {
    mechanical(f, p, 0x909396, 0x586166);
    return true;
  }
  const pier = 0x6e483a;
  if (w < 13 && h > 70) {
    f.kind = "brick";
    f.tone = pier;
    return true;
  }
  const edge = h + base,
    top = Math.min(94.45, edge - 0.45);
  // A row of lab windows is proud of the recessed base. Five courses
  // above a dark metal service zone end at tall masonry blades.
  const outer = front || facing(f, 209) || facing(f, 29);
  const end = outer && w > 63 ? Math.min(13.79, w * 0.141) : 0.42;
  const span = w - end - 0.46;
  if (!base || base < 1) {
    const first = h < 32 ? h : 15.26;
    const a = front ? 31.41 : 0,
      b = front ? 55.92 : w;
    if (front) {
      lobby(f, p, 44.5, 20.3, first - 0.22, "115", iron, 0x737e86, 8.06);
      paving(p, 44.5, 23.19, 27.48);
    }
    if (h < 32 || w < 14) curtain(f, p, 0.11, w - 0.22, 0.35, first - 0.81, 1, 5.3, { kind: 4, sill: 1.57 });
    else {
      for (const [l, r] of front
        ? [
            [0, a],
            [b, w - end],
          ]
        : [[0, w - end]]) {
        const n = Math.max(1, Math.round((r - l) / 15.7));
        const width = (r - l) / n;
        for (let i = 0; i < n; i++) {
          const x = l + (i + 0.5) * width;
          if (i % 3 !== 0) ribbon(f, p, x, 1.11, width - 1, first - 1.39, 3, 4, iron);
          else {
            p.box(x, 0.26, 0.154, width - 0.84, first - 0.31, 0.38, 0x424447);
            if (fine)
              for (let j = 0; j < 23; j++)
                p.box(x, 0.61 + j * 0.62, 0.39, width - 0.94, 0.18, 0.14, 0x65676b);
          }
          p.box(l + width * i + 0.24, -0.67, 0.424, 0.76, first + 0.67, 0.98, iron);
        }
      }
    }
    if (edge <= 32) return true;
  }
  const cutoff = top - base,
    brick = end > 1;
  if (brick) {
    p.box(w - end / 2, 0.11, 0.31, end, h - 0.17, 0.72, pier);
    p.box(w - end / 2, h - 0.52, 0.44, end + 0.34, 0.56, 0.93, iron);
    if (fine) for (let i = 1; i < h / 3; i++) p.box(w - end / 2, i * 3, 0.69, end, 0.058, 0.084, 0x866758);
  }
  if (edge > 95.6) {
    const deck = edge - 94.62;
    p.box(span / 2 + 0.3, 94.62 - base, 0.16, span, deck, 0.47, 0x999a9c);
    if (span > 12 && deck > 8)
      ribbon(f, p, span / 2 + 0.31, 97.51 - base, span - 5, 5.97, Math.round(span / 5.26), 4, iron, 0.473);
  }
  if (span < 3.33 || cutoff < 10) return true;
  const count = Math.max(1, Math.round(span / 6.38)),
    pitch = span / count;
  const close = fine && !f.mobile;
  for (let i = 0; i <= count; i++) p.box(0.42 + i * pitch, 0.35, 0.43, 0.181, cutoff - 0.37, 0.438, 0x41434b);
  for (let k = 0; k < 5; k++) {
    const y = 15.65 + k * 15.66 - base;
    if (y < -0.52 || cutoff - y < 8.12) continue;
    const height = Math.min(10.11, cutoff - y - 3.62);
    for (let i = 0; i < count; i++)
      p.glass(0.42 + (i + 0.5) * pitch, y + 3.31, 0.415, pitch - 0.19, height, 5);
    p.box(0.42 + span * 0.5, y, 0.287, span, 3.29, 0.71, 0x535861);
    p.box(0.42 + span * 0.5, y + 3.25, 0.42, span, 0.35, 0.61, iron);
    if (close) p.box(0.42 + span * 0.5, y + height + 0.71, 0.44, span, 0.148, 0.41, coal);
  }
  p.box(span * 0.5 + 0.42, cutoff - 0.46, 0.43, span, 0.47, 0.86, iron);
  return true;
}

function biogen(f, p) {
  const { base, w, h, front, fine } = f;
  if (base) {
    mechanical(f, p, 0xb2b5b6, 0x767877);
    return true;
  }
  if (w < 7) return true;
  metalBand(p, w, -0.71, 1.72, 0.49, granite);
  const margin = Math.min(w * 0.17, 18.69),
    gap = front ? 14.12 : 0;
  const inner = w - 2 * margin;
  const window = (l, u, y, dy) => {
    if (u - l < 4) return;
    const count = Math.round((u - l) / 6.41);
    ribbon(f, p, (l + u) * 0.5, y, u - l, dy, count, 4, 0x482f29);
    if (fine) {
      for (const v of [y - 0.23, y + dy]) p.box((l + u) * 0.5, v, 0.18, u - l + 0.5, 0.23, 0.55, 0x553a2f);
    }
  };
  const x = 127.4;
  if (inner > 2) {
    window(margin, w - margin, 22.6, 7.41);
    if (front) {
      window(margin, x - gap, 5.45, 7.62);
      window(x + gap, w - margin, 5.45, 7.62);
      p.box(x, 0.03, 0.142, gap * 2, 18.96, 0.34, 0x422e26);
      lobby(f, p, x, gap * 2 - 0.71, 17.9, "250", 0x433932, 0x614334, 6.38);
      for (const s of [-1, 1]) {
        p.box(x + s * gap, 0.11, 0.49, 1.31, 18.78, 1.06, 0x783931);
        p.box(x + s * (gap + 2.1), 9.5, 0.51, 0.69, 1.41, 0.95, 0xcbb996);
      }
    } else if (w > 22) window(margin, w - margin, 5.54, 7.41);
  }
  metalBand(p, w, h - 0.69, 0.64, 0.99, 0x623b2c);
  if (fine && w > 37)
    for (let i = 1; i < w / 28; i++)
      p.box((w * i) / Math.ceil(w / 28), 1.1, 0.09, 0.113, h - 2, 0.25, 0x754638);
  return true;
}

function third(f, p) {
  const { w, h, base, fine, front } = f;
  if (w < 3) return true;
  if (base > 54) {
    mechanical(f, p, 0xb6b8b5, 0x878d8d);
    return true;
  }
  const frame = 0x83857f,
    panel = 0xc6bba7;
  const cap = base + h;
  const south = facing(f, 292, 3),
    north = facing(f, 3, 2);
  // Recessed first floor, a two-story strip of glass between masonry
  // courses, and individual openings in the square upper piers.
  if (!base) {
    const limit = Math.min(h, 16.42);
    const x = 40.85;
    const end = front ? x - 9.93 : w;
    curtain(f, p, 0.11, end - 0.17, 0.18, limit - 0.78, 1, 5.32, { kind: 1, frame, sill: 0.85 });
    if (front) lobby(f, p, x, 19.24, limit - 0.71, "300", iron, white, 6.28);
    const s = Math.max(1, Math.round(end / 18.91));
    for (let k = 0; k <= s; k++) {
      const a = 0.45 + ((end - 0.91) * k) / s;
      p.box(a, -0.71, 0.48, 0.89, limit + 0.68, 1.22, panel);
      p.box(a, -0.21, 0.58, 1.12, 1.16, 1.38, granite);
    }
    metalBand(p, w, limit - 0.57, 0.63, 1.12, panel);
    if (south && w > 70) shade(p, w / 2, 13.14, w - 0.3, 5.29, 0xd0c9ba, iron);
    if (cap < 17.9) return true;
  }
  for (let j = 0; j < 4; j++) {
    const y = 16.92 + j * 14.22 - base;
    if (y < -0.39 || h - y < 7.21) continue;
    const dy = Math.min(8.79, h - y - 2.86);
    const count = interval(w, 9.77, 5.39);
    if (!count) continue;
    if (j < 2 && (south || north)) {
      ribbon(f, p, w * 0.5, y + 1.44, w - 0.69, dy, count, 5, frame);
      metalBand(p, w, y + 1.09, 0.36, 0.66, panel);
    } else {
      const pitch = w / count;
      for (let i = 0; i < count; i++) {
        const x = pitch * (i + 0.5);
        const width = pitch * 0.691;
        p.glass(x, y + 1.34, 0.176, width, dy, 5);
        if (fine) {
          p.box(x, y + 1.13, 0.174, width + 0.36, 0.25, 0.53, 0x9e9786);
          p.box(x, y + 1.38 + 0.793 * dy, 0.24, width, 0.14, 0.216, frame);
          p.box(x, y + 1.34, 0.263, 0.136, dy, 0.159, frame);
          for (let k = 0; k < 3; k++) p.box(x, y + 0.23 + 0.31 * k, 0.24, width, 0.14, 0.23, 0x837a6d);
        }
      }
    }
    metalBand(p, w, y + dy + 1.95, 0.21, 0.34, 0x9b9585);
  }
  metalBand(p, w, h - 0.71, 0.68, 0.86, panel);
  return true;
}

// The projecting glazed gallery on the north face stops below a sixth
// row of punched windows. Raised plates represent the slab-edge blinds.
function west(f, p) {
  const { base, w, h, front, fine } = f;
  if (w < 4) return true;
  if (base > 92) {
    mechanical(f, p, 0x9ba1a2);
    return true;
  }
  const tower = base > 76;
  const levels = tower ? 1 : h < 85 ? 5 : 6;
  const m = Math.max(1, Math.round(w / 10.75));
  const pitch = w / m,
    dy = h / levels;
  const gallery = facing(f, 9) && w > 172;
  const corner = facing(f, 99);
  const x = front ? 27.89 : corner && w > 88 && w < 101 ? 22 : corner && w >= 101 ? 14 : 0;
  const depth = corner ? (w < 101 ? 2.91 : 7.3) : 5.79;
  for (let i = 0; i < m; i++) {
    const u = (i + 0.5) * pitch;
    for (let j = 0; j < levels; j++) {
      if (!j && !tower && x && Math.abs(x - u) < 14.13) continue;
      if (gallery && j >= 1 && u > w * 0.245) continue;
      const width = Math.min(3.91, pitch * 0.42);
      p.glass(u, dy * (j + 0.18), 0.171, width, dy * 0.56, 4);
      if (fine && !f.mobile) {
        p.box(u, dy * (j + 0.18), 0.192, 0.084, dy * 0.56, 0.124, iron);
        p.box(u, dy * (j + 0.18) - 0.28, 0.185, width + 0.24, 0.28, 0.64, 0x977143);
      }
    }
  }
  if (gallery) {
    const l = w * 0.249,
      end = w - l;
    p.box(l + end * 0.5, dy, 0.483, end, h - dy, 0.94, 0x384d4e);
    curtain(f, p, l, end, dy, h - dy - 0.62, 4, 5.61, {
      kind: 4,
      frame: 0x536c6e,
      spandrel: 0x445050,
      sill: 2.31,
      depth: 1.09,
      extra: true,
    });
    if (fine && !f.mobile) {
      const n = Math.round(end / 5.61),
        b = end / n;
      for (let i = 0; i < 4; i++)
        for (let a = 0; a < n; a++) {
          if ((i * 7 + a * 13) % 11 > 4) continue;
          const count = 3 + ((i * 7 + a * 13) % 3);
          for (let k = 0; k < count; k++)
            p.box(
              l + (a + 0.21 + (0.57 * k) / (count - 1)) * b,
              dy * (i + 1) + 2.63,
              1.15,
              0.129,
              dy - 3.23,
              0.1,
              0x80928a,
            );
        }
    }
    metalBand(p, w, h - 0.72, 0.72, 1.86, iron);
  }
  if (x) {
    lobby(f, p, x, 23.46, dy - 0.39, front ? "318" : w < 101 ? "605" : "675", iron, zinc, depth);
    if (corner) paving(p, x, 22.56, depth + 0.11);
    if (front) {
      // Braced thin roof over the projecting gallery end.
      shade(p, w * 0.49, h - 1.24, w - 0.11, 9.51, zinc, nickel);
      for (let i = 1; i <= 4; i++) {
        const a = (w * (i - 0.5)) / 4;
        p.column(a, -0.29, 8.25, 0.78, h - 0.74, zinc);
        if (fine) p.box(a, h - 1.68, 4.87, 0.28, 0.75, 9.31, iron);
      }
    }
  }
  return true;
}

function east(f, p) {
  const { base, w, h, front, fine } = f;
  if (w < 3.5) return true;
  if (base > 72) {
    mechanical(f, p, 0x8d9798, 0x4d5353);
    return true;
  }
  const gold = 0xc48c51,
    steel = 0x839191,
    gray = 0x566464;
  const levels = h > 90 ? 6 : 5;
  const low = 18.36,
    dy = (h - low) / (levels - 1);
  if (dy < 5) {
    mechanical(f, p);
    return true;
  }
  const reveal = facing(f, 9) || facing(f, 190);
  const shadeSide = facing(f, 99, 3) && w > 32 && h > 97;
  const count = Math.max(1, Math.round(w / 5.13));
  const pitch = w / count;
  const blade = reveal && w > 88 && (w > 98 || facing(f, 190));
  const entrance = 86.45;
  const stop = front ? entrance - 15.36 : w;
  for (const [a, b] of front
    ? [
        [0, stop],
        [entrance + 15.36, w],
      ]
    : [[0, w]]) {
    if (b - a < 2.15) continue;
    const n = Math.max(1, Math.round((b - a) / 6.8)),
      step = (b - a) / n;
    const center = (a + b) * 0.5;
    p.box(center, 0.18, 0.203, b - a, low - 0.22, 0.42, gray);
    for (let i = 0; i < n; i++) {
      const x = a + (i + 0.5) * step;
      p.glass(x, 3.67, 0.442, step - 0.16, 6.41, 4);
      p.box(x, 0.74, 0.634, step - 0.23, 2.68, 0.224, gold);
      p.box(x, 10.21, 0.634, step - 0.23, 5.53, 0.22, gold);
      p.box(x - 0.5 * step, 0.09, 0.74, 0.127, low - 0.18, 0.22, steel);
    }
    if (fine)
      for (let i = 0; i < 16; i++) {
        const y = 1.04 + i * 0.925;
        if (i > 2 && i < 10 && i % 2) continue;
        p.box(center, y, 0.79, b - a, 0.167, 0.349, i >= 3 && i <= 10 ? gold : 0x8e6946);
      }
    if (front) {
      p.box(center, 15.89, 0.55, b - a, 2.38, 0.47, gray);
      for (let i = 0; i < n; i++) {
        const x = a + (i + 0.46) * step;
        p.box(x, 15.82, 1.77, 0.122, 0.132, 2.14, zinc);
        p.box(x, 16.71, 1.77, 0.116, 0.128, 2.67, zinc, 0.719, Math.PI / 2);
      }
    }
  }
  if (front) {
    lobby(f, p, entrance, 30.69, low - 0.19, "650", iron, white, 5.28);
    paving(p, entrance, 31.19, 6.09);
  }
  metalBand(p, w, low - 0.62, 0.64, 1.15, 0x334b51);
  for (let j = 1; j < levels; j++) {
    const y = low + (j - 1) * dy;
    for (let i = 0; i < count; i++) {
      p.glass((i + 0.5) * pitch, y + 0.38, 0.285, pitch - 0.123, dy - 0.86, 5);
    }
    if (!blade) {
      const n = fine ? 6 : 2;
      p.box(w / 2, y + 0.73 * dy, 0.31, w, dy * 0.25, 0.33, 0x406066);
      for (let i = 0; i < n; i++)
        p.box(w / 2, y + dy * 0.725 + (i * dy * 0.254) / n, 0.754, w, 0.18, 1.21, 0x47585b);
    } else p.box(w * 0.5, y + 0.12, 0.38, w, 0.49, 0.67, nickel);
  }
  if (shadeSide) metalBand(p, w, h - 0.62, 0.85, 3.08, gray);
  for (let i = 0; i <= count; i++) p.box(i * pitch, low, 0.324, 0.124, h - low, 0.58, steel);
  if (blade) {
    const n = Math.max(2, Math.round(w / (fine ? 2.11 : 3.64))),
      s = w / n;
    for (let i = 0; i < n; i++) {
      p.box((i + 0.5) * s, low + 0.12, 1.24, 0.68, h - low - 2.78, 1.73, 0xe2e4dd, 0, 0.293);
      if (fine && !f.mobile)
        p.box((i + 0.5) * s + 0.17, low + 0.16, 2.11, 0.73, h - low - 2.86, 0.14, 0xe6e8e4, 0, 0.293);
    }
  }
  if (front) shade(p, w * 0.5, h - 0.78, w - 0.15, 5.89, steel, iron);
  return true;
}

function lattice(f, p, x, y, span, depth, high) {
  const silver = 0xbac4c3;
  for (const side of [-1, 1]) {
    p.box(x + (side * span) / 2, y - 0.06, depth * 0.5, 0.316, 0.41, depth, silver);
    if (high) {
      const d = depth - 0.73,
        dy = 7.41;
      p.box(
        x + side * span * 0.43,
        y + dy / 2,
        0.31 + d / 2,
        Math.hypot(d, dy),
        0.126,
        0.126,
        zinc,
        Math.atan2(dy, d),
        Math.PI / 2,
      );
    }
  }
  const n = Math.floor(span / 1.26);
  for (let i = 0; i < n; i++) {
    p.box(x + span * ((i + 0.5) / n - 0.5), y + 0.19, depth * 0.5, 0.146, 0.16, depth, white);
  }
  p.box(x, y - 0.11, depth - 0.12, span + 0.45, 0.46, 0.31, silver);
  for (let j = 1; j < 4; j++) p.box(x, y - 0.07, (depth * j) / 4, span, 0.19, 0.29, zinc);
  if (!f.fine) return;
  // The canopy's lighting artwork is evoked by discrete colored blades.
  // This is a static sample. There is no clock or live data in the scene.
  const light = [0xb2d0d1, 0x89b3b6, 0x92b7c8, 0xe1dec1];
  for (let i = 0; i < n; i++) {
    const a = x + span * ((i + 0.5) / n - 0.5);
    p.box(a, y - 0.155, depth * 0.5, 0.162, 0.108, depth - 0.39, light[(i % 11) % 4]);
  }
}

function clock(f, p) {
  const { base, w, h, front, fine } = f;
  if (w < 3) return true;
  const south = facing(f, 198, 12);
  const height = h + base,
    whitePanel = 0xb1bfc0;
  const top = height > 86 ? Math.min(height, 81.18) : height;
  const start = base > 20 ? base : 16.16;
  const levels = Math.max(1, Math.round((top - start) / 15.74));
  if (!base) {
    const x = 15.37;
    const split = front ? 30.15 : 0;
    if (front) {
      lobby(f, p, x, 28.12, 16.11, "450", 0x5a686a, nickel, 0);
      // The footprint includes part of the canopy; use the actual
      // survey wall as a zero-depth datum for its public apron.
      p.apron([
        [0.43, 0],
        [51.72, 0],
        [51.72, 27.62],
        [0.43, 27.62],
      ]);
      p.apron([
        [0.43, 4.51],
        [0.43, 27.62],
        [-47.88, 20.57],
        [-47.88, 9.11],
      ]);
      lattice(f, p, 21.92, 14.31, 42.17, 9.31, false);
      lattice(f, p, 22.13, 57.94, 42.14, 10.72, true);
      for (const a of [3.08, 40.21]) {
        p.column(a, -0.72, 9.03, 0.61, 58.79, zinc);
        p.column(a, -0.72, 9.03, 0.86, 1.91, granite);
      }
      const iridescent = [0x92acb0, 0x8da9aa, 0x98acac, 0x96a4b4];
      for (let k = 0; k < 13; k++) {
        const a = 2.71 + k * 3.22;
        p.box(a, 14.52, 8.67, 0.154, 43.49, 1.43, iridescent[k % 4], 0, 0.11);
        if (fine) p.box(a + 0.083, 14.52, 9.39, 0.085, 43.53, 0.139, nickel);
      }
      if (fine) for (let k = 0; k < 3; k++) p.box(21.78, 23.31 + k * 13.31, 8.29, 41.95, 0.14, 0.28, zinc);
    }
    curtain(f, p, split, w - split, 0.17, 15.84, 1, 4.21, { frame: 0x435558, sill: 0.32, kind: 3 });
    metalBand(p, w, 15.71, 0.39, 0.96, 0x37474a);
  }
  if (top - start >= 3.3) {
    const y = start - base;
    curtain(f, p, 0.14, w - 0.28, y, top - start, levels, 4.6, {
      frame: 0x91a5a6,
      sill: south ? 5.27 : 2.57,
      kind: 5,
      spandrel: south ? whitePanel : 0x7e969b,
      fin: front ? 1.26 : 0,
      finEvery: 1,
      finColor: 0x94b2b4,
    });
    if (fine && south) {
      for (let j = 0; j < levels; j++)
        p.box(w / 2, y + ((j + 0.31) * (top - start)) / levels, 0.313, w, 0.2, 0.53, whitePanel);
    }
    if (south && base > 29) {
      p.box(w * 0.5, 0.15, 1.44, w - 0.18, 3.51, 0.166, 0x859d9f);
      p.box(w * 0.5, 3.56, 1.44, w - 0.14, 0.153, 0.216, zinc);
    }
  }
  if (height > 86) {
    p.box(w * 0.5, top - base, 0.13, w, height - top, 0.39, 0xb0bdbe);
    if (fine) {
      for (let i = 5; i < w; i += 5.1) p.box(i, top - base, 0.29, 0.052, height - top, 0.092, 0x6b787d);
    }
  }
  metalBand(p, w, h - 0.32, 0.39, 0.71, zinc);
  return true;
}

function genzyme(f, p) {
  const { base, w, h, front, fine } = f;
  if (w < 3.5) return true;
  if (base > 148) {
    mechanical(f, p, 0xb6beba);
    return true;
  }
  const westWall = facing(f, 279),
    eastWall = facing(f, 100, 16),
    corner = westWall && w > 56 && w < 71;
  const atrium = westWall && Math.abs(w - 42.49) < 2.04;
  const center = w * 0.5;
  const floor = base ? 0 : Math.min(17.82, h * 0.67);
  const cream = 0xc6c8c4;
  const whiteVolume =
    (!base && (corner || (westWall && w > 77) || facing(f, 196, 6))) || (eastWall && h < 68);
  const count = Math.max(1, Math.round((h - floor) / 12.31));
  if (!base) {
    if (front) {
      lobby(f, p, 15.27, 27.85, floor - 0.31, null, iron, nickel, 6.19);
      p.box(15.27, 10.1, 6.16, 28.7, 1.95, 0.37, 0x485259);
      p.sign(15.27, 10.28, 6.39, 4.26, 1.63, "500", null, white);
      if (fine) for (let i = 0; i < 6; i++) p.column(3.6 + i * 4.58, 10.51, 4.91, 0.32, 0.19, 0xf7e7ba);
      curtain(f, p, 29.35, w - 29.42, 0.22, floor - 0.58, 1, 5.64, { kind: 3 });
      paving(p, 15.27, 26.13, 10.68);
    } else {
      curtain(f, p, 0.13, w - 0.26, 0.31, floor - 0.6, 1, 5.14, { kind: 1, sill: 0.61, frame: iron });
      if (facing(f, 9) && w >= 58 && w <= 63) door(f, p, w - 16.72, 7.17, 8.89, iron, 0.63);
    }
    if (front || (westWall && w > 76)) {
      metalBand(p, w, floor - 2.29, 2.37, 1.83, cream);
      if (fine) for (let i = 0; i < w; i += 3.22) p.box(i, floor - 2.32, 0.98, 0.079, 2.47, 0.31, zinc);
    }
  }
  const n = Math.max(1, Math.round(w / 5.32));
  const pitch = w / n,
    step = (h - floor) / count;
  const frame = whiteVolume ? 0x929da0 : 0x546767;
  const inner = westWall && base > 45;
  if (step > 0.3) {
    curtain(f, p, 0.08, w - 0.16, floor, h - floor - 0.24, count, 5.32, {
      kind: 5,
      frame,
      depth: 0.37,
      sill: whiteVolume ? step * 0.36 : atrium ? 1.49 : 0.74,
      spandrel: whiteVolume ? cream : 0x455555,
      extra: true,
    });
    if (fine)
      for (let j = 0; j < count; j++) {
        const y = floor + step * j;
        if (whiteVolume) continue;
        p.box(center, y + step * 0.73, 0.441, w, 0.169, 0.36, frame);
        // Offset blind positions vary by bay and floor. Leave the atrium clear.
        if (atrium || j === count - 1 || f.mobile) continue;
        for (let i = 0; i < n; i++) {
          if ((i * 13 + j * 7) % 17 > 4) continue;
          const x = (i + 0.5) * pitch;
          const bars = 3 + ((i * j + 1) % 7);
          for (let k = 0; k < bars; k++)
            p.box(x, y + step * (0.942 - k * 0.038), 0.427, pitch - 0.42, 0.107, 0.067, 0x9fa9a7);
        }
      }
  }
  if (inner && atrium) {
    const green = 0x75a237;
    p.box(1.76, 0.04, 0.71, 3.28, h - 11.31, 1.38, green);
    p.box(center, h - 13.53, 0.73, w, 3.7, 1.41, green);
    p.box(center, h - 10.03, 0.55, w, 10.03, 0.91, 0xc7c8c1);
    for (const side of [-1, 1])
      p.box(center + side * (center - 0.42), 0.21, 0.61, 0.72, h - 0.26, 1.43, 0x435457);
  }
  if (!base && westWall) {
    metalBand(p, w, h - 0.44, 0.46, 0.93, nickel);
    if (fine) {
      p.box(center, h + 3.01, 0.07, w - 0.33, 0.21, 0.27, nickel);
      for (let i = 0.32; i < w; i += 4.9) p.box(i, h, 0.07, 0.131, 3.16, 0.169, nickel);
    }
  } else if (!atrium) metalBand(p, w, h - 0.29, 0.29, 0.51, frame);
  return true;
}

// The garage just south of the junction is underground. The City shell
// here is the ramp hood and the small, lifted shaft, not six deck levels.
function garageEntrance(f, p) {
  const { base, w, h, front, fine } = f;
  if (w < 6) return true;
  if (base) {
    curtain(f, p, 0, w, 0.16, h - 0.61, 2, 5.02, { frame: zinc, kind: 4, sill: 1.16, spandrel: iron });
    metalBand(p, w, h - 0.51, 0.55, 0.98, nickel);
    return true;
  }
  if (front) {
    const center = 23.23;
    const y = ground(f, center);
    p.box(center, y - 0.5, 0.21, 29.13, 11.64, 0.56, 0x25282a);
    for (let i = -1; i <= 1; i++) {
      const x = center + 14.31 * i;
      p.box(x, y - 0.36, 0.17, 1.17, 12.41, 0.99, zinc);
      if (i < 1) {
        p.box(x + 7.15, y + 9.54, 0.44, 13.09, 0.53, 0.31, 0x403730);
        for (let k = 0; k < 6; k++)
          p.box(x + 1.63 + 2.1 * k, y + 9.54, 0.618, 0.84, 0.51, 0.091, 0xebbf64, 0.236);
      }
      if (fine) p.column(x, y - 0.31, 1.52, 0.51, 3.34, 0xddae41);
    }
    p.box(center, y + 11.02, 0.52, 30.51, 2.64, 1.4, iron);
    p.sign(center, y + 11.75, 1.234, 21.66, 1.34, "350 KENDALL STREET", null, white);
    p.box(42.51, 8.6, 0.42, 5.21, 5.32, 0.88, 0x22689b);
    p.sign(42.51, 8.99, 0.93, 3.51, 4.22, "P", null, white);
    p.box(w / 2, 14.46, 0.23, w, 5.47, 0.62, 0x455863);
    if (fine) for (let i = 0; i < 11; i++) p.box(w / 2, 14.61 + 0.48 * i, 0.56, w, 0.2, 0.23, zinc);
    p.apron([
      [6.24, 0],
      [40.08, 0],
      [40.08, 26.42],
      [16.06, 43.72],
      [0, 43.72],
      [-1.56, 22.61],
      [-4.11, 11.62],
    ]);
    p.apron([
      [6.24, 0],
      [-4.11, 11.62],
      [-8.58, 0.17],
    ]);
  } else {
    curtain(f, p, 0.16, w - 0.32, 2.83, h - 3.41, 1, 5.51, { sill: 1.35, frame: zinc, kind: 4 });
    metalBand(p, w, -0.61, 4.68, 0.64, 0x9a998c);
  }
  metalBand(p, w, h - 0.69, 0.71, 0.94, nickel);
  return true;
}
export function drawEastern(f, p) {
  switch (f.row) {
    case 14315:
      return broadway(f, p);
    case 14402:
      return biogen(f, p);
    case 14334:
      return third(f, p);
    case 14272:
      return west(f, p);
    case 14253:
      return east(f, p);
    case 14154:
      return clock(f, p);
    case 14215:
      return genzyme(f, p);
    case 15239:
      return garageEntrance(f, p);
    default:
      return false;
  }
}
