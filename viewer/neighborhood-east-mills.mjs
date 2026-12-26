// Mill conversions and later neighbors between First and Third streets.
import { archTrim, arched } from "./district-stonework.mjs";
import {
  site,
  facing,
  interval,
  ground,
  door,
  lobby,
  paving,
  metalBand,
  mechanical,
  ribbon,
  curtain,
  white,
  sand,
  granite,
  coal,
  ink,
  iron,
  nickel,
  zinc,
  brass,
  oxblood,
  fired,
  factorySash,
  turnPen,
} from "./neighborhood-east-joinery.mjs";

export const mills = {
  14379: site("600-1", "161 First Street", "brick", 0x9b4935, 3, 99.3, "office", { frontWidth: 33.37 }),
  14628: site("566-2", "150 Second Street", "brick", 0x987166, 3, 189.6, "lab", {
    frontWidth: 128.21,
    upper: true,
    section: true,
  }),
  14641: site("559-3", "American Twine", "brick", 0x8a4832, 3, 279.6, "office", {
    frontWidth: 141.17,
    upper: true,
    section: true,
  }),
  16897: site("559-4", "58 Charles Street", "brick", 0x914939, 2, 99.6, "office", {
    frontWidth: 27.95,
    upper: true,
    section: true,
  }),
  16895: site("582-4", "Greenworks Building", "brick", 0x878879, 3, 9.6, "office", {
    frontBase: 1,
    upper: true,
    section: true,
  }),
  14784: site("547-1", "Charles Passage", "wood", 0x96aabd, 3, 279.5, "residential", { seams: true }),
  14988: site("521-8", "77 Hurley Street", "brick", 0x986452, 2, 189.9, "shop", {
    frontWidth: 42.7,
    upper: true,
    section: true,
  }),
};

const patina = 0x39635f;
function legacy(f, p, twine) {
  const { w, h, fine } = f;
  if (w < 8 || h < 9) return;
  const low = f.base > 6;
  const n = interval(w, twine ? 10.9 : 11.56, 7.47);
  const step = w / n,
    levels = low ? 1 : h > 49 ? 4 : h > 33 ? 3 : 2;
  const dy = (h - 2.36) / levels;
  const doorX = low
    ? null
    : f.front
      ? twine
        ? 63.5
        : w * 0.52
      : twine && facing(f, 99) && w > 42 && w < 43.3
        ? 26.2
        : null;
  const hat = twine ? 0x564037 : 0x78382d;
  metalBand(p, w, h - 0.52, 0.52, 1.19, hat);
  metalBand(p, w, h - 1.24, 0.71, 0.73, twine ? oxblood : 0x703c34);
  if (!twine) metalBand(p, w, h - 0.18, 0.27, 1.95, coal);
  if (!low) metalBand(p, w, -0.5, 1.72, 0.54, twine ? granite : 0x847869);
  for (let i = 0; i < n; i++) {
    const x = step * (i + 0.5);
    if (!twine) {
      p.box(i * step + 0.25, 0.41, 0.217, 0.87, h - 1.08, 0.51, 0x8e4434);
      if (fine) {
        for (const offset of [-0.26, 0.26]) p.box(x + offset * step, h - 1.63, 0.54, 0.36, 0.96, 1.09, hat);
        p.box(x, h - 2.31, 0.143, step - 0.83, 0.34, 0.43, fired);
      }
    }
    for (let j = 0; j < levels; j++) {
      if (doorX && j === 0 && Math.abs(x - doorX) < step * 0.47 + (twine ? 6 : 8.31)) continue;
      const y = 1.58 + dy * j + (twine ? 1.01 : 1.54),
        height = dy - (twine ? 5.91 : 5.35);
      if (height < 1.5) continue;
      const span = step * (twine ? 0.58 : 0.731);
      const detail = fine && (!f.mobile || f.front);
      if (detail)
        factorySash(
          f.front || (facing(f, 99) && !twine) ? f : { ...f, mobile: true },
          p,
          x,
          y,
          span,
          height,
          2,
          twine ? 0xa57536 : 0x564840,
          twine ? 0x70402c : 0xa05b42,
          0.72,
          1,
        );
      else {
        p.glass(x, y, 0.18, span, height, 1);
        if (fine || (!f.mobile && f.dist < 246)) {
          p.box(x, y, 0.22, 0.21, height, 0.22, twine ? 0xa57536 : iron);
          p.box(x, y - 0.23, 0.22, span + 0.44, 0.23, 0.56, sand);
        }
      }
      if (!twine && fine) p.box(x, y - 0.84, 0.13, span + 0.24, 0.21, 0.46, 0xa36550);
    }
  }
  if (doorX) {
    const y = ground(f, doorX);
    if (twine) {
      lobby(f, p, doorX, 12.41, 10.02, f.front ? "222" : "155", coal, hat, 1.87);
      if (f.front) {
        p.box(doorX, y + 11.02, 0.44, 16.8, 1.98, 0.94, 0xe1d3b9);
        p.sign(doorX, y + 11.43, 0.942, 14.7, 1.14, "AMERICAN TWINE", null, coal);
        paving(p, doorX, 15.5, 18);
      }
    } else {
      for (const [dy, span, d, tone] of [
        [9.6, 17.1, 1.64, granite],
        [10.41, 17.73, 2.07, sand],
        [11.38, 18.2, 2.35, white],
      ]) {
        p.box(doorX, y + dy, d / 2, span, 0.99, d, tone);
      }
      p.sign(doorX, y + 10.47, 2.09, 4.03, 0.82, "161", null, coal);
      for (const side of [-1, 1]) {
        const u = doorX + side * 6.32;
        p.box(u, y, 1.1, 1.14, 9.93, 2.26, sand);
        p.box(u, y, 1.16, 1.66, 1.59, 2.47, granite);
        for (let k = 0; k < 4; k++) p.box(u, y + 8.27 + k * 0.36, 1.08, 1.24 + 0.23 * k, 0.39, 2.57, sand);
        if (fine)
          for (let k = 0; k < 3; k++) p.box(u + (k - 1) * 0.31, y + 1.97, 2.23, 0.079, 5.82, 0.061, granite);
      }
      door(f, p, doorX, 7.6, 9, 0x543628, 0.66, y);
    }
  }
}

function second(f, p) {
  const { w, h, base, fine } = f;
  if (base > 32) {
    if (w > 33) mechanical(f, p);
    return;
  }
  if (w < 11 || h < 10) return;
  if (f.front) {
    curtain(f, p, 1, 66, 0.4, 15, 1, 5.17, { frame: nickel, kind: 5 });
    curtain(f, p, 89, w - 90, 0.4, 15, 1, 5.17, { frame: nickel, kind: 5 });
    lobby(f, p, 77.7, 20.78, 15.37, "150", iron, white, 7.5);
    paving(p, 77.7, 26, 14);
    return;
  }
  const count = base > 8 ? 2 : h > 37 ? 3 : 1;
  const step = h / count;
  const gap = facing(f, 280) && w > 100 ? 19 : 0;
  if (gap)
    curtain(f, p, w - gap + 1, gap - 2, 0.82, h - 1.46, count, 5.2, {
      frame: iron,
      spandrel: coal,
      sill: 3.57,
    });
  for (let j = 0; j < count; j++) {
    const width = w - gap - 4.3;
    const y = j * step + 1.36;
    const n = interval(width, 5.49, 3.92);
    ribbon(f, p, width / 2 + 2.15, y, width, step - 5.17, n, 5, nickel);
    if (fine) {
      p.box(width / 2 + 2.15, y + step - 8, 0.282, width, 0.235, 0.34, white);
      if (!f.mobile) p.box(width / 2 + 2.15, y + 1.99, 0.294, width, 0.146, 0.31, nickel);
    }
    p.box(width / 2 + 2.15, y - 0.46, 0.22, width + 0.36, 0.49, 0.78, white);
  }
  metalBand(p, w, h - 0.44, 0.44, 0.77, nickel);
}

function greenworks(f, p) {
  const { w, h } = f;
  if (f.base > 18) {
    if (w > 18) mechanical(f, p, granite);
    return;
  }
  if (w < 7 || h < 20) return;
  const levels = h > 37 ? 3 : 2,
    dy = (h - 2.53) / levels;
  const n = interval(w, 10.79, 6.8);
  const side = facing(f, 279) && w > 42 && w < 46;
  const k = side ? 4 : n;
  metalBand(p, w, h - 1.08, 1.08, 0.82, 0x8c8a7b);
  metalBand(p, w, dy + 0.34, 0.69, 0.54, 0x727467);
  if (f.fine)
    for (let i = 0; i < k * 4; i++)
      p.box(((i + 0.5) * w) / (4 * k), h - 1.69, 0.32, 0.75, 0.72, 0.86, 0x9b9b86);
  for (let i = 0; i < k; i++) {
    const x = (w * (i + 0.5)) / k;
    for (let j = 0; j < levels; j++) {
      if (side && i === 0 && j === 0) continue;
      const y = 2.85 + dy * j,
        wh = dy - 4.63;
      const span = Math.min(4.35, (w / k) * 0.55);
      p.box(x, y - 0.09, 0.088, span + 0.46, wh + 0.23, 0.19, ink);
      p.glass(x, y, 0.215, span, wh, 1);
      if (f.fine) {
        p.box(x, y + wh * 0.49, 0.26, span, 0.148, 0.204, ink);
        p.box(x, y - 0.34, 0.27, span + 0.58, 0.34, 0.58, sand);
        if (!f.mobile) p.box(x, y, 0.276, 0.105, wh, 0.148, ink);
      }
    }
  }
  if (side) lobby(f, p, 5.53, 8.37, 10.6, "160", iron, granite, 1.72);
}

function charles(f, p) {
  const { w, h, front } = f;
  if (h < 6.7 || w < 6.5) return;
  const elevated = f.base > 12;
  const strip = facing(f, 9) && w > 110;
  if (elevated) {
    if (h > 13 && w > 25) {
      const n = interval(w, 11.05, 7.8);
      for (let i = 0; i < n; i++)
        factorySash(f, p, (w * (i + 0.5)) / n, 3.83, 4.73, h - 8.09, 2, coal, oxblood, 0.39);
    }
    metalBand(p, w, h - 0.49, 0.49, 0.78, iron);
    return;
  }
  const short = h < 28 && h > 20;
  const n = interval(w, 9.68, 6.5),
    pitch = w / n;
  if (short) {
    metalBand(p, w, 18.64, 0.66, 0.9, patina);
    metalBand(p, w, 19.3, 0.41, 1.24, 0x587977);
    // Roof monitor just behind the green fascia.
    if (facing(f, 99) || facing(f, 9)) {
      ribbon(f, p, w / 2, 19.87, w - 2.18, h - 20.48, Math.floor(w / 4), 5, coal, 0.26);
      metalBand(p, w, h - 0.62, 0.61, 0.89, coal);
    }
  } else metalBand(p, w, h - 0.48, 0.48, 0.94, patina);
  if (front) {
    const x = 13,
      y = ground(f, x),
      slab = 2.39;
    door(f, p, x, 7.3, 9.74, 0x5e3d33, 0.72, y + slab);
    for (let i = 0; i < 4; i++)
      p.box(x, y - 0.83, 8.61 + i * 1.11, 13.98, slab + 0.91 - (i + 1) * 0.485, 1.23, granite);
    p.box(x, y - 0.82, 4.05, 19.05, slab + 0.88, 8.32, 0x756f66);
    for (const side of [-1, 1]) {
      const u = x + side * 7.61;
      for (const z of [1.28, 7.41]) {
        p.column(u, y + slab, z, 1.37, 12.42, 0x77958a);
        for (const [v, d, ht] of [
          [0, 1.97, 0.56],
          [0.56, 1.7, 0.26],
          [11.44, 1.57, 0.36],
          [11.8, 1.91, 0.62],
        ])
          p.column(u, y + slab + v, z, d, ht, patina);
      }
      const X = x + side * 9.43;
      p.box(X, y + slab - 0.04, 7.61, 0.79, 2.92, 0.78, coal);
      p.column(X, y + slab + 2.87, 7.61, 0.27, 1.63, iron);
      p.column(X, y + slab + 4.48, 7.61, 1.28, 1.09, 0xede1be);
      p.box(u, y + slab + 12.14, 4.12, 2.26, 2.12, 8.31, 0x445c59);
      if (f.fine) {
        const r = x + side * 6.84,
          end = 12.73;
        for (const [a, d] of [
          [8.26, 2.48],
          [end, 0.61],
        ])
          p.box(r, y + d, a, 0.136, 2.78, 0.17, iron);
        for (let j = 1; j < 9; j++)
          p.box(r, y + 2.48 - (1.87 * j) / 9, 8.26 + (4.47 * j) / 9, 0.078, 2.78, 0.085, iron);
        p.box(r, y + 1.48 + 2.78, 10.49, 4.92, 0.18, 0.16, iron, Math.atan2(1.87, 4.47), Math.PI / 2);
      }
      p.box(u, y + slab + 14.16, 4.12, 2.44, 0.28, 8.39, patina);
    }
    const cap = y + slab + 12.23;
    const path = [];
    for (let i = 0; i <= 18; i++) {
      const a = (Math.PI * i) / 18;
      const t = x + 8.56 * Math.cos(a),
        v = cap + 3.11 * Math.sin(a);
      if (i)
        p.form(
          [
            [path[i - 1][0], path[i - 1][1], 0],
            [t, v, 0],
            [t, v, 8.54],
            [path[i - 1][0], path[i - 1][1], 8.54],
          ],
          0,
          i % 2 ? 0x455b56 : 0x4e6460,
          "plan",
        );
      path.push([t, v]);
    }
    arched(p, x, cap, 8.54, 8.53, 3.1, cap - 0.12, 0x2b403e);
    archTrim(p, x, cap, 8.63, 8.52, 3.09, 0.33, patina);
    p.sign(x, cap + 0.31, 8.642, 13.71, 1.32, "58 CHARLES STREET", null, 0xf0e0b7);
    paving(p, x, 21, 25);
    return;
  }
  for (let i = 0; i < n; i++) {
    const x = pitch * (i + 0.5);
    const span = pitch * 0.69;
    if (h > 14) {
      p.glass(x, 0.7, 0.14, span, 2.8, 1);
      if (f.fine) archTrim(p, x, 3.51, 0.18, span / 2, 0.49, 0.31, oxblood);
    }
    const levels = h > 29 ? 2 : 1;
    const dy = ((short ? 18.65 : h) - 5.13) / levels;
    for (let j = 0; j < levels; j++) {
      if (dy < 5) continue;
      factorySash(f, p, x, 5.51 + dy * j, span, dy - 2.62, 3, coal, 0xa05641, 0.84, 1);
    }
  }
  if (strip) {
    // The broad mansard over Charles Street rises 11.81 ft and
    // retreats 6.5. Dormer outlines here are illustrative.
    p.form(
      [
        [0, h, 0.12],
        [w, h, 0.12],
        [111.21, 45.16, -6.43],
        [0, 45.16, -6.43],
      ],
      0,
      coal,
      "plan",
    );
    if (f.fine) metalBand(p, w, 18.28, 0.26, 0.52, 0x99503d);
    for (let i = 0; i < 12; i++) {
      const x = 5.68 + i * 9.08;
      p.box(x, h + 1.4, -3.37, 4.96, 8.47, 4.02, iron);
      p.box(x, h + 1.36, -1.25, 4.99, 8.58, 0.41, white);
      p.glass(x, h + 1.91, -1, 3.92, 7.25, 1);
      p.box(x, h + 9.63, -3.1, 5.53, 0.52, 4.83, nickel);
      if (f.fine) {
        p.box(x, h + 2, -0.93, 0.17, 7.23, 0.17, white);
        p.box(x, h + 5.51, -0.91, 3.96, 0.16, 0.19, white);
      }
    }
  }
}

function dental(f, p) {
  const { w, h, front } = f;
  if (w < 6 || h < 6) return;
  const low = h < 20 && !f.base;
  if (low) {
    f.kind = "stone";
    f.tone = 0x72665f;
  }
  if (front) {
    door(f, p, 8.17, 8.05, 8.91, coal);
    p.box(8.17, 9.74, 0.23, 9.47, 1.03, 0.56, nickel);
    p.sign(8.17, 11.75, 0.22, 11.72, 1.28, "CAMBRIDGESIDE", null, white);
    p.sign(10.35, 10.97, 0.232, 4.87, 0.72, "DENTAL", null, white);
    p.sign(2.11, 8.74, 0.26, 1.74, 0.84, "77", null, white);
    factorySash(f, p, 16.7, 2, 3.44, 7.47, 3, coal, nickel);
    factorySash(f, p, w - 6.7, 1.16, 10.26, 8.24, 4, coal, nickel);
  } else {
    const k = interval(w, 14.42, 6.3);
    for (let i = 0; i < k; i++) {
      const x = (w * (i + 0.5)) / k;
      if (!f.base && h >= 15) factorySash(f, p, x, 1.32, (w / k) * 0.65, 9.67, 3, ink, nickel);
      if (!low && h > 9)
        for (const s of [-1, 1]) {
          const t = x + (s * w * 0.158) / k;
          factorySash(f, p, t, h - 10.42, (w * 0.212) / k, 7.12, 2, ink, nickel);
        }
    }
  }
  metalBand(p, w, h - 0.34, 0.34, 0.74, iron);
  if (facing(f, 190) && h > 22)
    for (let i = 0; i < 4; i++) {
      const x = 1 + ((w - 2) * i) / 3;
      p.column(x, h, 0.14, 0.63, 0.57, sand);
      p.column(x, h + 0.52, 0.14, 0.84, 0.65, granite);
    }
}

// Recover the leading edges of real dormer tops. A mansard facet with
// no return in the mesh receives no applied window.
function dormers(f, p) {
  if (!f.roof || !f.fine) return;
  const planes = [
    [0, 0, 0],
    [0, 0, -Math.PI / 2],
    [f.w, 0, Math.PI / 2],
  ];
  for (const [x0, z0, angle] of planes) {
    const q = turnPen(p, x0, 0, z0, angle);
    const C = Math.cos(angle),
      S = Math.sin(angle);
    for (const triangle of f.roof) {
      const local = triangle.map(([X, Y, h]) => {
        const a = (X - f.X) * f.u + (Y - f.Y) * f.v - x0,
          b = (X - f.X) * f.v - (Y - f.Y) * f.u - z0;
        return [C * a - S * b, h, S * a + C * b];
      });
      if (local.some(([, h]) => Math.abs(h - 43.05) > 0.25)) continue;
      for (let i = 0; i < 3; i++) {
        const [a, h, z] = local[i],
          [b, , Z] = local[(i + 1) % 3];
        if (
          z < -1.73 ||
          z > -1.09 ||
          Math.abs(z - Z) > 0.012 ||
          Math.abs(a - b) < 3.12 ||
          Math.abs(a - b) > 6.43
        )
          continue;
        const x = (a + b) / 2,
          d = z + 0.24,
          width = Math.abs(a - b);
        q.box(x, f.h + 0.14, d, width + 0.13, h - f.h - 0.22, 0.84, white);
        q.glass(x, f.h + 0.66, d + 0.44, width - 0.86, h - f.h - 1.53, 2);
        q.box(x, f.h + 3.71, d + 0.51, width - 0.78, 0.114, 0.17, white);
        q.box(x, h - 0.34, d + 0.19, width + 0.51, 0.48, 1.31, white);
      }
    }
  }
}
function passage(f, p) {
  const { w, h, front } = f;
  if (w < 6.8) return;
  if (front) dormers(f, p);
  const n = interval(w, 6.61, 5.18);
  metalBand(p, w, -0.66, 1.74, 0.52, white);
  metalBand(p, w, 0.68 * h, 0.27, 0.64, white);
  metalBand(p, w, h - 1.31, 0.78, 0.52, white);
  metalBand(p, w, h - 0.53, 0.54, 1.01, white);
  for (let i = 0; i < n; i++) {
    const x = (w * (i + 0.5)) / n;
    if (f.fine) p.box(x, h - 1.65, 0.49, 0.51, 0.83, 0.95, white);
    for (let j = 0; j < 3; j++) {
      if (front && j === 0 && Math.abs(x - 103.9) < 8.21) continue;
      if (!front && facing(f, 9) && j === 1 && i < 4) continue;
      const y = 2.74 + ((h - 1.69) * j) / 3,
        span = Math.min(3.81, (w / n) * 0.61);
      p.box(x, y - 0.29, 0.15, span + 0.56, 7.7, 0.34, white);
      p.glass(x, y, 0.343, span, 7.13, 1);
      if (f.fine) {
        p.box(x, y + 3.59, 0.4, span, 0.164, 0.14, white);
        if (!f.mobile) p.box(x, y + 7.17, 0.39, span + 0.98, 0.33, 0.63, white);
      }
    }
  }
  if (front) {
    const y = ground(f, 103.9);
    door(f, p, 103.9, 6.77, 8.23, white, 0.49, y);
    for (const s of [-1, 1]) {
      const x = 103.9 + s * 4.17;
      p.box(x, y, 0.74, 0.87, 9.25, 1.43, white);
      p.box(x, y + 8.39, 0.96, 1.31, 0.72, 1.84, sand);
    }
    p.box(103.9, y + 9.09, 0.92, 10.44, 1.72, 1.98, white);
    p.sign(103.9, y + 9.46, 1.939, 2.61, 0.89, "110", null, ink);
  }
}

export function drawMills(f, p) {
  switch (f.row) {
    case 14379:
      legacy(f, p, false);
      break;
    case 14641:
      legacy(f, p, true);
      break;
    case 14628:
      second(f, p);
      break;
    case 16895:
      greenworks(f, p);
      break;
    case 16897:
      charles(f, p);
      break;
    case 14988:
      dental(f, p);
      break;
    case 14784:
      passage(f, p);
      break;
  }
  return true;
}
