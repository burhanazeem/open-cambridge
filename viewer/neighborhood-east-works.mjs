// Binney west of Fifth and the former Foundry Works parcel across Rogers.
// Use the historic monitor ends, angular glazed corner and opposite arcs
// of 300/301 as the controlling geometry for these studies.
import { archTrim, arched, disk, rail, roundHead } from "./district-stonework.mjs";
import {
  coal,
  iron,
  ink,
  zinc,
  nickel,
  sand,
  granite,
  white,
  oxblood,
  fired,
  brass,
  site,
  door,
  factorySash,
  facing,
  ground,
  interval,
  metalBand,
  paving,
  ribbon,
  shade,
  curtain,
  mechanical,
  lobby,
  seam,
  standingSeams,
} from "./neighborhood-east-joinery.mjs";

const upper = { upper: true, inset: 80, section: true };
export const cross = {
  17813: site("581-1", "225 Binney · historic works and offices", "glass", 0x637579, 6, 189.6, "office", {
    ...upper,
    seams: true,
    frontWidth: 114.3,
    roof: 0x56595a,
    crown: [74.72, 0x8f9a9c, "metal"],
  }),
  17157: site("569-1", "249 Third · Foundry Works site", "brick", 0x924632, 5, 113.1, "residential", {
    ...upper,
    frontWidth: 141.8,
    roof: 0x6e7372,
  }),
  14574: site("573-1", "301 Binney", "brick", 0x944f3c, 7, 189.4, "lab", {
    ...upper,
    frontWidth: 366.9,
    roof: 0x62686b,
    crown: [73.52, 0x7b8282, "metal"],
  }),
  14692: site("554-1", "320 Bent", "brick", 0x864c3b, 4, 189.7, "lab", {
    ...upper,
    frontWidth: 180.1,
    crown: [72.8, 0x7f8688, "metal"],
  }),
  14443: site("591-23", "300 Binney", "glass", 0x485d6a, 6, 16.5, "lab", {
    ...upper,
    frontWidth: 21.3,
    crown: [90.41, 0x748187, "metal"],
  }),
  18010: site("467-9", "325 Binney · laboratory campus", "metal", 0xc8c8c3, 6, 214.2, "lab", {
    ...upper,
    frontWidth: 47.4,
    crown: [105.95, 0x91999b, "metal"],
  }),
  15038: site("417-30", "399 Binney", "concrete", 0xc5b7a1, 2, 202.6, "lab", {
    ...upper,
    frontWidth: 106.7,
    crown: [46.57, 0x98928a, "metal"],
  }),
};

export function stoop(f, p, x, width, level, depth) {
  const { box } = p;
  const y = ground(f, x),
    u = width / 2;
  const n = Math.max(2, Math.ceil(level / 0.49));
  const reach = depth + n * 0.83;
  box(x, y - 0.21, depth / 2, width, level + 0.21, depth, granite);
  for (let j = 1; j <= n; j++) {
    const z = depth + (j - 0.5) * 0.83,
      base = ground(f, x, z) - 0.34;
    const top = y + (level * (n - j)) / n;
    box(x, Math.min(base, top - 0.21), z, width, Math.max(0.21, top - base), 0.838, sand);
  }
  for (const side of [-1, 1]) {
    const X = x + side * (u - 0.22);
    box(X, y + level + 2.91, depth / 2, 0.124, 0.156, depth + 0.07, iron);
    for (const d of [0.41, depth, reach - 0.44])
      box(X, y, d, 0.128, 2.97 + (d <= depth ? level : 0), 0.139, iron);
    box(
      X,
      y + level * 0.5 + 2.91,
      depth + 0.5 * (reach - depth),
      Math.hypot(level, reach - depth),
      0.14,
      0.139,
      iron,
      Math.atan2(level, reach - depth),
      Math.PI / 2,
    );
    if (f.fine) for (let j = 1; j < 7; j++) box(X, y + level, (depth * j) / 7, 0.066, 2.95, 0.094, iron);
  }
}
function industrial225(f, p) {
  const { w, h, fine } = f,
    { box } = p;
  const sixth = facing(f, 279.6) && w > 40,
    east = facing(f, 99.6);
  const brick = 0x914a38;
  f.tone = brick;
  f.kind = "brick";
  const levels = h > 29 ? 2 : 1;
  const n = sixth ? 5 : interval(w, 10.62, 5.84);
  if (!n) return;
  const step = w / n;
  const gable = sixth || (w > 36 && w < 39 && h < 34 && !east);
  const spring = sixth ? 21.48 : h;
  if (gable) {
    // Reveal the roof's gabled end without a flat panel floating in
    // front of the ridge. A stepped brick coping echoes the old profile.
    const peak = sixth ? 37.8 : h < 22 ? 29.49 : 45.86;
    const stone = 0xbfae8d;
    for (let i = 0; i < 9; i++) {
      const x = ((i + 0.5) * w) / 9,
        d = 1 - Math.abs((x - w / 2) / (w / 2));
      const t = spring + (peak - spring) * d;
      const y = spring + Math.max(0, d - 0.12) * (peak - spring);
      box(x, y - 0.75, 0.21, w / 9 + 0.06, t - y + 0.93, 0.91, 0x86412e);
      box(x, t + 0.14, 0.28, w / 9 + 0.13, 0.36, 1.31, stone);
    }
    if (sixth) {
      const x = w / 2;
      factorySash(f, p, x, 24.64, 4.03, 6.61, 2, iron, fired, 0.33);
      for (const side of [-1, 1]) factorySash(f, p, x + side * 7.39, 23.76, 3.17, 2.69, 2, iron, fired);
    } else {
      disk(p, w / 2, h + 4.84, 0.19, 2.16, stone);
      disk(p, w / 2, h + 4.84, 0.209, 1.79, ink);
      if (fine)
        for (let i = -2; i <= 2; i++)
          box(w / 2, h + 4.84 + i * 0.54, 0.216, i % 2 ? 2.57 : 2.23, 0.184, 0.16, iron);
    }
  } else {
    metalBand(p, w, h - 0.79, 0.49, 0.93, oxblood);
    metalBand(p, w, h - 0.31, 0.38, 1.55, 0x4a504c);
  }
  metalBand(p, w, -0.13, 1.65, 0.42, granite);
  const dy = (h - 1.63) / levels;
  for (let i = 0; i < n; i++) {
    const x = step * (i + 0.5);
    const doorBay = (sixth && i === 3) || (east && w > 104 && i === 1);
    if (doorBay) {
      const rise = sixth ? 1.84 : 0.62;
      stoop(f, p, x, Math.min(7.49, step - 0.49), rise, 3.41);
      door(f, p, x, 5.54, 8.11, 0x31312d, 0.56, ground(f, x) + rise);
      box(x, 9.04 + rise, 0.306, 6.41, 0.49, 0.97, sand);
      if (sixth) {
        box(x, 10.16 + rise, 0.13, 4.51, 1.38, 0.53, 0x57473a);
        p.sign(x, 10.31 + rise, 0.408, 3.21, 1.04, "140", null, white);
      }
    }
    if (sixth) {
      if (!doorBay) factorySash(f, p, x, 3.42, 4.17, 8.26, 2, 0x313c34, fired, 0.48);
      factorySash(f, p, x, 15.38, 3.75, 4.29, 2, 0x3e483a, fired, 0.18);
    } else
      for (let j = 0; j < levels; j++) {
        if (!j && doorBay) continue;
        factorySash(
          f,
          p,
          x,
          dy * j + 3.14,
          Math.min(6.75, step * 0.64),
          Math.min(11.43, dy - 4.65),
          3,
          iron,
          fired,
          0.62,
        );
      }
    if (!sixth && i) box(i * step, 1.39, 0.091, 0.88, h - 2.18, 0.335, 0x833f2d);
  }
}

function oldAndNew(f, p) {
  const { w, h, base, front, fine } = f,
    { box } = p;
  if (front) standingSeams(f, p, 2.41, 0x686d6e, (t) => t.every(([x, y]) => y < 50 && (x < -153 || x > 130)));
  if (h < 37 && !base) {
    industrial225(f, p);
    return true;
  }
  const westPortal = facing(f, 189.6) && w > 9.62 && w < 10.92 && f.X < 7180 && base === 0;
  if (base > 41 || h < 11.21) {
    if (w > 18) mechanical(f, p);
    return true;
  }
  if (w < 5) return true;
  const side = facing(f, 279.6, 9) || facing(f, 9.5);
  const volume = base ? h : Math.min(h, 75);
  const levels = base ? Math.max(1, Math.round(volume / 12.23)) : h < 69 ? 5 : 6;
  const groundFloor = base ? 0 : 15.11;
  const rise = (volume - groundFloor) / (base ? levels : levels - 1);
  if (!base) {
    const doors = front && w > 87;
    if (westPortal) lobby(f, p, w / 2, w - 0.54, groundFloor, "225", iron, 0xb6ada2, 5.73);
    else if (doors) {
      const x = w * 0.32;
      curtain(f, p, 0.13, x - 14.78, 0.16, groundFloor - 0.39, 1, 4.24, { sill: 0.67, kind: 1, frame: iron });
      lobby(f, p, x, 29.23, groundFloor, null, 0x514a41, 0xb3a28b, 6.47);
      curtain(f, p, x + 14.66, w - x - 14.79, 0.16, groundFloor - 0.39, 1, 4.24, {
        sill: 0.67,
        kind: 1,
        frame: iron,
      });
    } else {
      curtain(f, p, 0, w, 0.16, groundFloor - 0.22, 1, 5.62, { sill: 0.97, kind: 1, frame: zinc });
    }
    metalBand(p, w, groundFloor - 0.85, 0.89, 1.04, 0xc3c3bc);
  }
  const bands = base ? levels : levels - 1;
  if (side) {
    const n = Math.max(1, Math.round(w / 8.28)),
      step = w / n;
    f.kind = "metal";
    f.tone = 0xaaaead;
    for (let j = 0; j < bands; j++) {
      const y = groundFloor + j * rise;
      metalBand(p, w, y, 0.34, 0.77, white);
      metalBand(p, w, y + 0.42, 1.16, 0.45, j % 2 ? 0x959998 : 0xc6c6bf);
      for (let i = 0; i < n; i++) {
        const x = step * (i + 0.5);
        p.glass(x, y + 2.55, 0.19, step * 0.77, rise - 3.83, 5);
        if (fine) p.box(x, y + 2.55, 0.23, 0.13, rise - 3.85, 0.19, zinc);
      }
    }
  } else {
    curtain(f, p, 0.12, w - 0.24, groundFloor, volume - groundFloor, bands, 5.07, {
      sill: 1.86,
      frame: 0x6e7b84,
      spandrel: 0x506471,
      pier: w > 74 ? [w * (front ? 0.833 : 0.32), 9.32] : null,
      extra: true,
    });
    for (let i = 0; i < bands; i++) {
      const y = groundFloor + i * rise;
      metalBand(p, w, y, 0.21, 0.91, nickel);
      if (w > 47) {
        const W = w * (i % 2 ? 0.37 : 0.47);
        box(i % 2 ? W / 2 : w - W / 2, y + 0.22, 0.347, W, 1.54, 0.81, 0xbec1bf);
      }
    }
    if (w > 74) {
      const x = front ? w * 0.833 : w * 0.32;
      box(x, groundFloor, 0.48, 9.32, h - groundFloor, 1.19, 0x945540);
      if (fine) for (let y = groundFloor; y < h; y += 1.91) box(x, y, 1.081, 9.32, 0.081, 0.052, oxblood);
    }
  }
  metalBand(p, w, h - 0.39, 0.44, 1.37, 0xcbd0cd);
  return true;
}

function foundryFlats(f, p) {
  const { w, h, base, front, fine } = f,
    { box } = p;
  const shingle = 0x767f82,
    precast = 0xbeb3a3;
  if (base) {
    if (w > 9 && h > 9) {
      f.kind = "metal";
      f.tone = shingle;
      ribbon(f, p, w / 2, 1.69, w * 0.53, h - 3.29, 2, 0, coal);
    }
    return true;
  }
  if (w < 6.4 || h < 26) return true;
  const top = h > 51,
    levels = top ? 5 : 4;
  const pitch = (h - 1.9) / levels;
  const n = interval(w, 12.07, 6.37),
    step = w / n;
  if (!n) return true;
  metalBand(p, w, -0.26, 2.25, 0.72, granite);
  metalBand(p, w, 1.99, 0.69, 0.91, precast);
  metalBand(p, w, pitch - 0.23, 0.69, 0.83, precast);
  metalBand(p, w, h - 0.91, 0.52, 1.35, iron);
  metalBand(p, w, h - 0.39, 0.42, 1.8, 0xadacab);
  if (top) {
    metalBand(p, w, h - pitch - 1.52, pitch, 0.19, shingle);
    if (fine) for (let i = 0; i < 8; i++) metalBand(p, w, h - pitch - 1.49 + i * 1.19, 0.073, 0.27, 0x626a69);
  }
  for (let i = 0; i < n; i++) {
    const x = step * (i + 0.5),
      bay = front && i % 3 === 2,
      stoopBay = front && i % 4 === 1;
    const d = bay ? 1.12 : 0.28;
    if (bay) box(x, pitch + 0.28, d / 2, step * 0.78, h - pitch - 1.62, d + 0.08, 0x6a6e69);
    if (stoopBay) {
      const lead = i === 1;
      const rise = lead ? 1.32 : 1.86;
      const width = lead ? 7.52 : 6.87;
      stoop(f, p, x, width, rise, 3.48);
      door(f, p, x, width - 1.37, 7.92, coal, 0.76, ground(f, x) + rise);
      shade(p, x, 10.68, width + 0.72, 3.69, iron);
      if (lead) {
        box(x, 10.04, 3.63, 5.35, 1.62, 0.24, iron);
        p.sign(x, 10.27, 3.768, 3.1, 1.14, "249", null, white);
      }
      paving(p, x, width + 0.62, 7.35);
    }
    for (let j = stoopBay ? 1 : 0; j < levels; j++) {
      const panes = step > 8.3 && i % 3 !== 0 ? 2 : 1;
      const v = panes === 1 ? Math.min(4.19, step * 0.63) : Math.min(7.09, step * 0.69);
      const y = j * pitch + (j ? 2.21 : 3.43);
      const height = pitch - (j ? 3.61 : 4.77);
      const z = !j ? 0.31 : d + 0.09;
      ribbon(f, p, x, y, v, height, panes, 0, coal, z);
      box(x, y - 0.29, z - 0.05, v + 0.72, 0.29, 0.64, precast);
      if (fine) box(x, y + height * 0.683, z + 0.036, v, 0.111, 0.159, iron);
      if (j && bay) {
        box(x, y - 0.28, z + 0.66, v + 0.68, 0.31, 1.99, precast);
        box(x, y + 3.01, z + 1.37, v + 0.43, 0.135, 0.153, iron);
        const count = fine ? 11 : 3;
        for (let k = 0; k <= count; k++)
          box(x + (k / count - 0.5) * (v + 0.34), y, z + 1.37, 0.082, 3.1, 0.105, iron);
      }
    }
    if ((front || facing(f, 112.5)) && !top) {
      box(x, h + 0.91, -0.58, step, 0.19, 2.77, iron);
      box(x - step * 0.5 + 0.11, h - 0.27, 0.14, 0.18, 1.33, 0.26, coal);
      if (fine)
        for (let k = 0; k < 5; k++)
          box(x + ((k - 2) * step) / 5, h + 1.07, -0.58, 0.12, 0.18, 3.17, 0x4e5555);
    }
  }
  return true;
}

// 301 wraps its lighter cladding around the short western chords. Most of
// the block follows the long brick-and-ribbon rhythm it shares with Bent.
function biotech(f, p) {
  const { w, h, base, front, fine } = f,
    { box } = p;
  const bent = f.row === 14692;
  const arc = !bent && h < 46.6 && h > 41.9 && f.X < 6635;
  const cream = 0xd6d2bf;
  if (base > 0) {
    if (h >= 11.21 && w > 13 && base < 62) {
      if (arc || facing(f, 189.4))
        curtain(f, p, 0, w, 0.03, h - 0.36, Math.round(h / 14.74), 5.64, {
          frame: iron,
          sill: 1.77,
          spandrel: 0x82918f,
        });
      else mechanical(f, p);
    } else if (w > 21) mechanical(f, p);
    return true;
  }
  if (w < 4 || h < 15) return true;
  const dy = arc ? 15.09 : bent ? 18.21 : 14.96;
  const levels = Math.max(1, Math.round(h / dy));
  const height = h / levels;
  if (arc || (!bent && w < 17)) {
    if (arc && facing(f, 239, 1.2)) {
      lobby(f, p, w * 0.5, w - 0.29, 15, "301", iron, cream, 3.6);
      paving(p, w / 2, w - 0.48, 9.19);
    }
    f.tone = 0x54696b;
    f.kind = "glass";
    curtain(f, p, 0, w, 0.06, h - 0.22, levels, 4.81, { frame: iron, sill: 1.61, spandrel: 0x50808b });
    for (let j = 1; j <= levels; j++) {
      const y = height * j;
      metalBand(p, w, y - 1.72, 1.44, 1.08, cream);
      metalBand(p, w, y - 0.28, 0.28, 1.37, white);
    }
    return true;
  }
  if (bent && facing(f, 279.5) && w > 9.1 && w < 11 && h > 33) {
    lobby(f, p, w * 0.5, w - 0.41, 16.42, null, iron, cream, 4.12);
    paving(p, w * 0.5, w - 0.42, 9.71);
    curtain(f, p, 0, w, 16.48, h - 16.65, Math.round((h - 16.48) / 14.24), 5.37, { spandrel: 0x65777d });
    return true;
  }
  const n = interval(w, bent ? 19.63 : 16.81, 6.64);
  if (!n) return true;
  const step = w / n;
  const lobbyBay = front ? Math.round(n * (bent ? 0.31 : 0.43)) : -5;
  const useGlass = front || (bent && facing(f, 99.7));
  if (front) {
    const x = (lobbyBay + 0.5) * step,
      size = step * 2.88;
    lobby(f, p, x, size, height - 0.41, bent ? "320" : null, 0x43484a, cream, 6.86);
    paving(p, x, size * 0.53, bent ? 20.29 : 10.08);
    const wrap = bent ? 0.36 : 0.86;
    box(x, height - 0.33, 1.71, size + 1.09, 0.69, 3.81, cream);
    box(x, height + 0.36, 0.75, size, 0.43, 1.79, iron);
    for (const side of [-1, 1])
      box(x + side * (size / 2 + 0.09), -0.37, 1.42, 1.51, height + 0.83, 2.91, cream);
    for (const side of [-1, 1])
      for (let j = 0; j < 3; j++)
        box(
          x + side * (size / 2 + j * 0.61),
          height,
          0.81,
          0.27,
          h - height,
          1.94,
          side > 0 ? cream : 0xbec6c3,
        );
    if (fine)
      for (let j = -8; j <= 8; j++)
        box(x + j * 2.23, height + 0.07, 1.92, 0.31, 0.41, 2.57, wrap > 0.5 ? 0xb2a58a : 0x858e8e);
  }
  const compact = !fine && (f.mobile || f.dist > 265);
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) * step,
      inset = Math.abs(i - lobbyBay) <= 1;
    const tower = inset || (useGlass && (i < 2 || i >= n - 2)) || (!bent && i % 8 === 6);
    if (tower) {
      const lo = inset ? height : 0.29;
      curtain(f, p, u - step / 2 + 0.17, step - 0.34, lo, h - lo - 0.42, levels - (inset ? 1 : 0), 5.11, {
        sill: 1.48,
        frame: iron,
        spandrel: 0x597984,
        kind: 5,
        depth: inset ? 0.73 : 0.43,
      });
      for (let j = 1; j <= levels; j++) {
        const y = j * height;
        box(u, y - 0.89, 0.53, step, 0.81, 1.29, cream);
        if (fine) box(u, y - 0.21, 0.65, step, 0.21, 1.44, white);
      }
      continue;
    }
    const width = step * (bent ? 0.83 : 0.791);
    for (let j = 0; j < levels; j++) {
      const y = j * height;
      if (compact) p.glass(u, y + 2.29, 0.21, width, height - 4.35, 1);
      else ribbon(f, p, u, y + 2.21, width, height - 4.26, 3, 1, 0x425054, 0.32);
      if (fine) box(u, y + height - 4.21, 0.39, width, 0.16, 0.22, iron);
    }
    if (fine && bent) box(i * step + 0.37, 0.84, 0.184, 0.94, h - 1.57, 0.57, 0x7d4535);
  }
  metalBand(p, w, h - 0.72, 0.74, 1.16, cream);
  for (let j = 1; j < levels; j++) {
    metalBand(p, w, j * height - 0.88, bent ? 1.58 : 0.93, 0.58, bent ? 0x8c7a6b : 0xb9bcaa);
    if (fine) metalBand(p, w, j * height - 0.89, 0.139, 0.99, 0x786b61);
  }
  if (!bent && w > 112)
    for (let j = 2; j < n; j += 5) {
      if (Math.abs(j - lobbyBay) <= 1.5) continue;
      box(j * step, -0.09, 0.39, 2.82, h - 0.31, 1.07, cream);
      if (fine)
        for (let k = 0; k < 32; k++) box(j * step, (k * (h - 0.6)) / 32, 0.961, 2.79, 0.054, 0.049, 0x8d887a);
    }
  return true;
}

function curve300(f, p) {
  const { w, h, base, front, fine } = f;
  if (base) {
    if (w > 12) mechanical(f, p, 0x808e91, 0x606a6f);
    return true;
  }
  if (w < 3.2 || h < 8) return true;
  const tall = h > 61;
  const podium = tall ? 16.82 : h > 20 ? 14.37 : h;
  const levels = tall ? 5 : h > 20 ? 1 : 0;
  const silver = 0xbbc2c3;
  const dim = facing(f, 182, 43) && w > 29;
  if (front) {
    lobby(f, p, w / 2, w - 0.82, podium, "300", iron, 0x889997, 8.6);
    paving(p, w / 2, w - 0.85, 6.68);
    for (const side of [-1, 1]) {
      p.column(w / 2 + side * (w / 2 - 1.43), -0.38, 6.89, 0.46, 12.76, zinc);
    }
  } else {
    curtain(f, p, 0, w, 0.23, podium - 0.35, 1, 4.47, { frame: 0x526369, kind: 1, sill: 0.47 });
    metalBand(p, w, 10.48, 0.19, 0.51, iron);
  }
  if (!levels) return true;
  curtain(f, p, 0, w, podium, h - podium, levels, 5.23, {
    sill: dim ? 2.72 : 2.21,
    spandrel: dim ? 0x717e81 : 0x617784,
    frame: 0x677275,
    kind: 5,
    thickness: 0.123,
    extra: true,
  });
  const rise = (h - podium) / levels;
  for (let j = 0; j <= levels; j++) {
    const y = podium + j * rise;
    metalBand(p, w, y - 0.72, 0.54, 1.31, silver);
    metalBand(p, w, y - 0.18, 0.18, 1.67, white);
    if (fine && j < levels) metalBand(p, w, y + 1.93, 0.21, 0.87, nickel);
  }
  if (dim) for (let i = 1; i < w / 18; i++) p.box(i * 18, podium, 0.71, 0.55, h - podium, 1.55, nickel);
  return true;
}

// 325 Binney. At Fulkerson, the stepped survey distinguishes the low
// lobby, projected entry, main stack and shorter rear wing. The warm
// shading screens and projecting frames move with the wall sections.
function campus325(f, p) {
  const { w, h, base, front, fine } = f,
    { box } = p;
  const end = base + h;
  const high = base > 80 || (end < 51 && base > 13),
    angular = base >= 18 && base < 38;
  if (high && !angular) {
    if (w > 13) mechanical(f, p, 0xb0b6b4, 0x7b8081);
    return true;
  }
  if (w < 3.75 || h < 10.68) return true;
  const bronze = 0x9b623a,
    oak = 0xbd8a56;
  const wall = 0xd5d4ca;
  if (!base && h < 34) {
    if (front) {
      const x = w * 0.512;
      lobby(f, p, x, 29.96, 18.35, "325", coal, bronze, 9.14);
      curtain(f, p, 0, x - 15.31, 0.39, 18.09, 1, 5.44, { kind: 1, frame: iron, sill: 0.26 });
      curtain(f, p, x + 15.31, w - x - 15.31, 0.39, 18.09, 1, 5.44, { kind: 1, frame: iron, sill: 0.26 });
      curtain(f, p, 0, w, 18.48, h - 18.67, 1, 5.44, { kind: 1, frame: iron, sill: 0.28 });
      for (const side of [-1, 1]) box(x + side * 15.15, 0.15, 0.78, 0.89, 18.41, 1.76, bronze);
      metalBand(p, w, 18.33, 0.76, 1.66, 0x7b6652);
      paving(p, x, 32.74, 19.09);
    } else
      curtain(f, p, 0.07, w - 0.14, 0.29, h - 0.51, h > 26 ? 2 : 1, 5.44, {
        kind: 5,
        frame: iron,
        sill: 1.17,
      });
    metalBand(p, w, h - 0.71, 0.86, 1.51, oak);
    if (w > 32) for (let x = 4.62; x < w; x += 14.62) box(x, -0.1, 0.32, 0.39, h, 1.12, 0x665549);
    return true;
  }
  const start = base ? 0 : 19.4;
  const louver = angular && (facing(f, 214, 31) || facing(f, 112, 11));
  const levels = Math.max(1, Math.round((h - start) / 16.91));
  const dy = (h - start) / levels;
  if (!base) {
    curtain(f, p, 0, w, 0.34, start - 0.67, 1, 5.61, { frame: 0x5e6264, kind: 1, sill: 0.32 });
    metalBand(p, w, 13.16, 0.23, 0.69, 0x626864);
  }
  if (louver) {
    curtain(f, p, 0, w, start, h - start, levels, 5.17, {
      frame: bronze,
      kind: 5,
      depth: 0.44,
      sill: 1.39,
      spandrel: 0x695546,
    });
    for (let j = 0; j < levels; j++) {
      const y = start + j * dy;
      box(w * 0.5, y + 0.12, 0.94, w, 0.68, 2.41, 0xb9ae98);
      const n = fine ? 9 : 4;
      const east = facing(f, 99, 14);
      for (let i = 0; i < n; i++) {
        const length = w * (east ? 0.57 : 0.89);
        box(
          east ? length / 2 : w - length / 2,
          y + 1.12 + ((dy * 0.86) / n) * i,
          1.21,
          length,
          fine ? 0.31 : 0.46,
          1.21,
          i % 3 === 1 ? bronze : oak,
        );
      }
    }
    for (let x = 9; x < w; x += 14) box(x, 0.1, 0.71, 0.21, h - 0.2, 1.41, bronze);
  } else {
    const n = Math.max(1, Math.round(w / 9.91)),
      step = w / n;
    f.tone = wall;
    for (let j = 0; j < levels; j++) {
      const y = start + j * dy;
      const height = Math.max(1.71, dy - 3.51);
      metalBand(p, w, y, 1.37, 0.95, wall);
      if (fine) metalBand(p, w, y + 0.73, 0.083, 1.06, 0xaba99e);
      for (let i = 0; i < n; i++) {
        const x = step * (i + 0.5),
          span = step * 0.74;
        p.glass(x, y + 1.76, 0.172, span, height, 5);
        if (fine) {
          box(x, y + 1.75, 0.29, 0.14, height, 0.29, iron);
          box(x, y + height * 0.69 + 1.76, 0.23, span, 0.16, 0.22, iron);
        }
        box(x - span * 0.5, y + 1.51, 0.56, 0.39, height + 0.41, 1.22, oak);
        if (!fine) continue;
        box(x + span * 0.5, y + 1.51, 0.39, 0.22, height + 0.41, 0.82, bronze);
        box(x, y + 1.51, 0.49, span + 0.45, 0.23, 1.14, bronze);
      }
    }
    for (let i = 0; i <= n; i++) {
      const x = i * step;
      box(x, start, 0.29, 0.64, h - start, 0.88, 0xe0e0d6);
      if (fine)
        for (const sign of [-1, 1]) box(x + sign * 0.56, start, 0.29, 0.117, h - start, 0.79, 0xf0eee4);
    }
  }
  metalBand(p, w, h - 0.71, 0.73, 1.43, wall);
  return true;
}

function ipe(f, p) {
  const { w, h, base, front, fine } = f,
    { box } = p;
  if (base) {
    mechanical(f, p, 0x969897, 0x676e71);
    return true;
  }
  if (w < 4 || h < 12) return true;
  const rise = h * 0.49;
  const boxwood = 0x894f32;
  const main = facing(f, 202.6, 4) && w > 90;
  const sand = 0xcebfaa;
  if (front) {
    const width = 24.49,
      x = w * 0.68;
    curtain(f, p, 0, x - width * 0.5, 0.27, rise - 0.51, 1, 5.41, { frame: iron, sill: 1.02, kind: 1 });
    lobby(f, p, x, width, 14.73, null, coal, boxwood, 7.38);
    curtain(f, p, x + width * 0.5, w - x - width * 0.5, 0.27, rise - 0.51, 1, 5.41, {
      frame: iron,
      sill: 1.02,
      kind: 1,
    });
    curtain(f, p, x - width * 0.5, width, 14.71, rise - 15.02, 1, 5.41, { frame: iron, sill: 0.31, kind: 1 });
    box(x - width * 0.5 - 4.21, 0.02, 0.63, 7.89, rise, 1.67, sand);
    p.sign(x - width * 0.5 - 4.21, 12.02, 1.49, 6.98, 2.93, "399", null, iron);
    for (let i = 0; i < 15; i++)
      box(x + (i - 7) * 1.61, 11.788, 3.38, 0.96, 0.28, 6.48, i % 2 ? 0xa8754f : 0x935831);
  } else {
    curtain(f, p, 0, w, 0.21, rise - 0.46, 1, 5.54, { sill: 1.89, kind: main ? 1 : 5, frame: 0x6f7e82 });
    const spacing = main ? 23.71 : 15.69;
    for (let x = spacing * 0.5; x < w; x += spacing) box(x, 0.08, 0.37, 2.86, rise, 0.97, sand);
  }
  curtain(f, p, 0, w, rise, h - rise, 1, 6.04, { sill: 1.92, frame: 0x60747a, kind: 5 });
  metalBand(p, w, rise - 1.02, 1.27, 1.44, 0xcdc1ab);
  metalBand(p, w, h - 1.82, 1.88, 1.31, sand);
  if (main) {
    paving(p, w / 2, w, front ? 9.24 : 8.67);
    const n = Math.round(w / 4.21);
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) * w) / n;
      box(x, rise + 0.19, 1.24, 0.22, h - rise - 1.61, 2.75, i % 3 === 0 ? 0x9a6445 : boxwood, 0, 0.35);
      if (fine) box(x + 0.44, rise + 0.31, 2.49, 0.14, h - rise - 1.83, 0.18, 0xc58b59);
    }
    for (let i = 0; i < 3; i++) box(w * 0.5, rise + 1.35 + i * 5.11, 0.86, w, 0.23, 1.72, 0xa9b5b1);
  } else {
    const n = Math.max(1, Math.round(w / 16.22));
    for (let i = 0; i < n; i++) box(((i + 0.5) * w) / n, rise, 0.58, 2.51, h - rise, 1.21, sand);
  }
  return true;
}

export function drawWorks(f, p) {
  switch (f.row) {
    case 17813:
      return oldAndNew(f, p);
    case 17157:
      return foundryFlats(f, p);
    case 14574:
    case 14692:
      return biotech(f, p);
    case 14443:
      return curve300(f, p);
    case 18010:
      return campus325(f, p);
    case 15038:
      return ipe(f, p);
    default:
      return false;
  }
}
