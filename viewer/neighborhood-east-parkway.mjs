// The landward and river elevations respond to very different conditions
// on the Cambridge Parkway strip. Each study keeps its City roof profile.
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
  turnPen,
} from "./neighborhood-east-joinery.mjs";
import { rail, arched, archTrim } from "./district-stonework.mjs";
const high = { upper: true, section: true, inset: 60 };
const cream = 0xcfc2b0,
  patina = 0x5f8072,
  darkPatina = 0x3d5d57;
export const parkway = {
  15769: site("552-1", "Royal Sonesta · 40 Land", "brick", 0x99583f, 10, 301.73, "hotel", {
    ...high,
    frontX: 10047,
    frontY: -3944,
    frontWidth: 28.58,
  }),
  15768: site("552-6", "55 Cambridge Parkway", "brick", 0x925140, 9, 305.16, "office", {
    ...high,
    frontWidth: 45.09,
  }),
  15767: site("603-1", "River Court · 10 Rogers", "brick", 0x8f4e3e, 14, 331.65, "residential", {
    ...high,
    frontWidth: 16.84,
  }),
  14270: site(
    "552-8",
    "The Esplanade · 75–83 Cambridge Parkway",
    "brick",
    0x854633,
    13,
    125.1,
    "residential",
    { ...high, frontX: 9505, frontY: -4914, frontWidth: 54.09 },
  ),
  14216: site("552-7", "100 Land · Rowland building", "brick", 0x8d4e39, 3, 306.03, "office", {
    ...high,
    frontWidth: 44.79,
  }),
  14594: site("571-1", "Charles Park · 124 and 140 First", "brick", 0x924f38, 6, 279.04, "lab", {
    frontWidth: 149.34,
  }),
};

function porter(f, p) {
  // A half circle in the building plan. The walls on the two sides are
  // 100 feet apart. Center the portico on the recessed address point.
  const x = 65.7;
  p.apron([
    [2.92, 1],
    [29, 1],
    [29, -0.63],
    [31.86, -8.94],
    [40.72, -20.03],
    [51.81, -28.93],
    [64.5, -32.72],
    [78, -30.58],
    [91.04, -21.11],
    [98.71, -9.82],
    [100.16, 5.79],
    [125.23, 6.91],
    [123.52, 51.56],
    [2.92, 44.78],
  ]);
  const deep = 28.4;
  p.box(x, 13.36, -32 + deep / 2, 34.31, 0.68, deep, 0xa29178);
  p.box(x, 13.72, -32 + deep / 2, 35.18, 0.64, deep + 0.36, darkPatina);
  p.box(x, 14.32, -32 + deep / 2, 35.58, 0.29, deep + 0.51, patina);
  p.box(x, 12.78, -3.57, 35.32, 1.63, 0.82, darkPatina);
  p.sign(x, 12.95, -3.13, 19.76, 1.34, "ROYAL SONESTA", null, white);
  // Bronze address blade where the driveway meets the shaded entrance.
  const y = ground(f, x + 22.61, 12.4);
  p.box(x + 22.61, y - 0.31, 12.4, 4.28, 4.32, 1.47, granite);
  p.box(x + 22.61, y + 3.74, 12.4, 4.19, 4.78, 1.21, 0x4b483b);
  p.sign(x + 22.61, y + 5.61, 13.046, 2.79, 1.91, "40", null, 0xeba964);
  p.sign(x + 22.61, y + 4.37, 13.047, 3.67, 0.61, "LAND BLVD", null, white);
  if (f.fine)
    for (const s of [-1, 1]) {
      // Shallow wall lamps and upturned light caps flank the curved recess.
      const a = x + s * 13.61;
      p.column(a, -0.27, -2.44, 0.59, 3.11, 0x9a845e);
      p.column(a, 2.73, -2.44, 0.55, 0.21, 0xeed29c);
      p.column(a, 2.92, -2.44, 0.63, 0.13, 0x655540);
    }
  for (const side of [-1, 1]) {
    const a = x + side * 15.38;
    for (const d of [-6.13, -21.89]) {
      const y = ground(f, a, d);
      p.column(a, y - 0.91, d, 1.17, 14.41 - y, 0x93856e);
      p.column(a, y - 0.19, d, 1.63, 1.32, granite);
      p.column(a, 12.91, d, 1.87, 0.43, 0xbfb397);
    }
  }
  if (f.fine) {
    for (let i = 0; i < 6; i++) {
      p.box(x + (i - 2.5) * 5.65, 13.16, -18, 0.29, 0.27, 27.91, 0x695d4b);
      for (let j = 0; j < 3; j++)
        p.column(x + (i - 2.5) * 5.65, 13.04, -7.5 - j * 9.17, 0.58, 0.16, 0xf9d297);
    }
  }
}

function pediment(f, p, gable) {
  const { w, h, fine } = f;
  const y = gable ? h : h - 10.81;
  const tip = y + 11.24;
  p.form(
    [
      [0, y],
      [w, y],
      [w / 2, tip],
    ],
    0.21,
    patina,
  );
  for (const x of [0, w]) {
    rail(p, x, y, w / 2, tip, 0.47, 0.61, 0.9, darkPatina);
    rail(p, x, y + 0.35, w / 2, tip + 0.35, 0.53, 0.22, 1.12, 0x8d9f8c);
  }
  p.box(w / 2, y - 0.53, 0.39, w + 0.51, 0.73, 1.06, darkPatina);
  if (fine)
    for (let i = 1; i < 11; i++) {
      const width = w * (1 - i / 11);
      p.box(w / 2, y + i * 0.99, 0.228, width, 0.057, 0.08, darkPatina);
    }
}

function sonesta(f, p) {
  const { base, w, h, fine, front } = f;
  if (w < 3.32) return true;
  if (front) porter(f, p);
  const east = (f.X > 10057 && f.Y > -4080) || f.Y > -3970;
  const eave = h + base;
  const blankEnd = facing(f, 306.3, 1) && w > 53 && w < 54 && h > 123;
  if (blankEnd) {
    // Deliberately blank street wall on the original tower. The crest
    // belongs to the narrow rooftop shaft, not the west gabled wing.
    for (let i = 1; i < 7; i++) p.box((w * i) / 7, 31.8, 0.19, 0.38, h - 32, 0.53, 0x88513e);
    metalBand(p, w, h - 0.49, 0.54, 0.86, 0x705042);
    p.box(w / 2, h + 0.23, -3.52, w + 1.53, 6.43, 1.72, 0x939ea1);
    p.box(w / 2, h + 6.62, -3.51, w + 1.72, 0.36, 1.91, 0xc1c7c5);
    p.sign(w / 2, h + 0.77, -2.61, w - 1.38, 5.31, "ROYAL SONESTA", null, 0xf1ede6);
    for (const x of [5, w * 0.5, w - 5]) p.box(x, h - 0.51, -3.56, 0.69, 3.81, 1.07, iron);
    return true;
  }
  // Modernist sawtooth returns opposite the long blind end wall.
  if (east && eave > 120 && base < 105) {
    f.tone = 0x814435;
    const start = base ? base : 31.54;
    const levels = 8;
    const step = (eave - start) / levels;
    const count = Math.max(1, Math.round(w / 11.31));
    const pitch = w / count;
    if (w < 7) return true;
    if (!base && facing(f, 125, 53))
      curtain(f, p, 0.35, w - 0.71, 0.23, 30.97, 2, 5.12, { frame: iron, sill: 1.62 });
    for (let i = 0; i < count; i++) {
      const x = (i + 0.5) * pitch;
      const width = pitch - 1.46;
      for (let j = 0; j < levels; j++) {
        const y = start - base + j * step;
        p.glass(x, y + 0.22 * step, 0.19, width, step * 0.687, 4);
        if (fine) {
          p.box(x, y + 0.22 * step, 0.32, 0.171, step * 0.687, 0.22, 0x4a3f38);
          p.box(x, y + 0.753 * step, 0.346, width, 0.136, 0.24, 0x4a3f38);
        }
        p.box(x, y + 0.41, 0.27, pitch, 1.47, 0.73, 0x783e2c);
      }
      p.box(i * pitch + 0.31, start - base, 0.21, 0.83, eave - start, 0.69, 0x995234);
    }
    metalBand(p, w, h - 0.5, 0.53, 0.88, 0x74412e);
    return true;
  }
  if (!east && eave > 99 && base < 125) {
    f.tone = 0xae6042;
    const west = facing(f, 350.5, 3) || facing(f, 170.5, 3);
    const gable = west && w > 50 && eave > 129;
    if (!gable && base > 80) {
      mechanical(f, p);
      return true;
    }
    const stop = gable ? h - 12.21 : h;
    if (gable) pediment(f, p, true);
    if (base > 80) {
      metalBand(p, w, 0.13, 1.64, 0.74, patina);
      return true;
    }
    // Orange brick projections and green tile infills on the later wing.
    // Fit a smaller green tympanum below the cornice where the survey
    // omits a projecting gable on the flanking volumes.
    const top = !gable && west && w > 45 ? stop - 11.31 : stop;
    if (top !== stop) pediment(f, p, false);
    const bottom = base ? 0 : 30.83;
    const count = interval(w, 11.47, 6.51);
    if (!count) return true;
    const levels = Math.max(1, Math.round((top - bottom) / 10.79));
    const step = (top - bottom) / levels,
      pitch = w / count;
    if (!base) curtain(f, p, 0.14, w - 0.28, 0.12, bottom - 0.41, 2, 6.32, { frame: darkPatina, sill: 2.61 });
    for (let i = 0; i < count; i++) {
      const x = (i + 0.5) * pitch;
      const width = pitch * 0.577;
      if ((i + 1) % 2 === 1 && count > 1)
        p.box(x, bottom, 0.07, width + 0.61, top - bottom, 0.14, darkPatina);
      for (let j = 0; j < levels; j++) {
        const y = bottom + j * step;
        p.glass(x, y + step * 0.21, 0.192, width, step * 0.64, 4);
        if (fine) {
          p.box(x, y + 0.21 * step, 0.26, 0.151, step * 0.64, 0.23, 0x674636);
          p.box(x, y + step * 0.21 - 0.28, 0.24, width + 0.24, 0.26, 0.79, 0x90482f);
        }
      }
    }
    metalBand(p, w, stop - 0.61, 0.63, 0.81, patina);
    return true;
  }
  if (base > 80) {
    mechanical(f, p, 0x8d9695);
    return true;
  }
  const arc = facing(f, 304, 47) && w < 12 && Math.hypot(f.X - 10051, f.Y + 4004) < 37;
  const lobbyBay = arc && facing(f, 296.61, 1.4);
  const street = facing(f, 305, 7);
  if (arc) {
    curtain(f, p, 0.07, w - 0.14, 0.05, 13.31, 1, 3.46, { frame: 0x564739, kind: 2, sill: 0.93 });
    if (lobbyBay) door(f, p, w * 0.66, 5.48, 8.03, iron, 0.65);
  }
  if (!arc && w > 14) {
    const end = facing(f, 125, 28) || facing(f, 37, 7);
    if (end)
      curtain(f, p, 0.31, w - 0.62, 0.54, h - 1.41, 2, 5.68, {
        frame: darkPatina,
        kind: 2,
        sill: 2.32,
        spandrel: 0x735442,
      });
    else if (street) {
      const garage = w > 75 && w < 80;
      const span = (l, r, j) =>
        ribbon(
          f,
          p,
          (l + r) / 2,
          h * (0.11 + j * 0.45),
          r - l,
          h * 0.219,
          Math.round((r - l) / 7.88),
          4,
          iron,
        );
      span(0.705, w - 0.705, 1);
      if (!garage) span(0.705, w - 0.705, 0);
      else {
        span(0.705, w * 0.32 - 15.01, 0);
        span(w * 0.32 + 15.01, w - 0.705, 0);
        p.box(w * 0.32, 0.05, 0.48, 28.43, 10.8, 0.51, 0x24201c);
        p.box(w * 0.32, 10.41, 0.55, 28.93, 1, 0.85, 0x894230);
        p.sign(w * 0.32, 10.5, 1.01, 10.2, 0.79, "PARKING", null, white);
      }
    }
  }
  metalBand(p, w, h - 0.51, 0.52, 0.94, 0x6f4b39);
  return true;
}

function parkwayOffice(f, p) {
  const { base, w, h, front, fine } = f;
  if (w < 5) return true;
  if (base > 123) {
    mechanical(f, p, 0x85756d);
    return true;
  }
  const west = facing(f, 305);
  if (front) {
    const center = 22.73;
    const side = 9.29;
    const spring = 12.86,
      r = 10.69;
    arched(p, center, spring, 0.21, r, r, 0.03, 0x342723);
    archTrim(p, center, spring, 0.31, r + 0.04, r + 0.04, 1.18, 0x7f4433);
    for (const s of [-1, 1]) p.box(center + s * (r + 0.69), 0.11, 0.28, 1.43, spring, 0.75, 0x884537);
    lobby(f, p, center, side * 2, 12.11, "55", 0x47372d, iron, 0);
    for (let a = 1; a < 9; a++)
      rail(
        p,
        center,
        spring,
        center + 10.21 * Math.cos((Math.PI * a) / 9),
        spring + 10.21 * Math.sin((Math.PI * a) / 9),
        0.274,
        0.14,
        0.143,
        0xa99580,
      );
    metalBand(p, w, h - 0.68, 0.69, 0.86, 0x643f32);
    return true;
  }
  // Three open parking ribbons and deep rectangular cut-outs below
  // the offset office slab facing Land Boulevard.
  if (west && !base && w > 200) {
    for (let i = 0; i < 3; i++) {
      const y = i * 11.97 + 4.56;
      p.box(w / 2, y, 0.25, w - 2.44, 5.18, 0.42, 0x292724);
      p.box(w / 2, y - 0.26, 0.27, w - 2.03, 0.34, 0.58, 0xb3a597);
      for (let j = 1; j < 10; j++) {
        p.box((j * w) / 10, y, 0.42, 0.89, 5.21, 0.43, 0x856a5b);
        if (fine && j % 2 === 1) p.box(((j - 0.6) * w) / 10, y + 4.12, 0.51, 4.51, 0.13, 0.16, 0xeacda0);
      }
    }
    const x = 30.43;
    p.box(x, 0.11, 0.45, 34.47, 10.71, 0.54, 0x252221);
    p.box(x, 10.42, 0.56, 34.68, 0.69, 1.08, granite);
    return true;
  }
  const opening = base > 34 && west && w > 165;
  const start = opening ? 14.91 : 0;
  if (opening) {
    p.box(w / 2, 0.16, 0.12, w - 0.29, 14.56, 0.43, 0x443732);
    const n = Math.round(w / 28.81);
    for (let i = 0; i <= n; i++) p.box(0.71 + ((w - 1.43) * i) / n, 0.03, 0.31, 1.42, 14.92, 0.81, 0x905341);
  }
  const levels = Math.max(1, Math.round((h - start) / 12.56));
  const step = (h - start) / levels;
  for (let j = 0; j < levels; j++) {
    if (w < 15 && west) break;
    const y = start + j * step;
    const m = interval(w - 0.9, 5.43, 3.88);
    if (!m || step < 4) continue;
    const dx = (w - 1.12) / m;
    for (let i = 0; i < m; i++)
      p.glass(0.56 + (i + 0.5) * dx, y + 0.31 * step, 0.195, dx - 0.17, 0.65 * step, 4);
    p.box(w / 2, y + 0.3 * step, 0.31, w, 0.32, 0.74, 0x624537);
    if (fine) p.box(w / 2, y + 0.94 * step, 0.27, w, 0.21, 0.69, 0x603e31);
  }
  if (fine) for (let i = 5.7; i < w - 2; i += 10.86) p.box(i, start, 0.31, 0.127, h - start, 0.39, 0x634536);
  metalBand(p, w, h - 0.53, 0.58, 0.93, 0x623e31);
  return true;
}

// A pair of brick gate piers with glazed copper caps, facing along
// Rogers Street while the main entrance turns into the court.
function gate(f, p) {
  const angle = -0.666;
  const origin = 8.43;
  const q = turnPen(p, origin, 0, 30.23, angle);
  const y = ground(f, origin, 30.23);
  const dark = 0x30342e,
    red = 0x884433;
  for (const s of [-1, 1]) {
    const a = s * 6.71;
    const foot = ground(f, origin + a * Math.cos(angle), 30.23 - a * Math.sin(angle));
    q.box(a, foot - 0.97, 0, 2.21, 9.11, 2.24, red);
    for (const level of [foot + 0.32, foot + 3.71, foot + 7.77]) q.box(a, level, 0, 2.41, 0.31, 2.39, cream);
    q.box(a, foot + 8.07, 0, 1.75, 1.61, 1.76, 0x4a544d);
    q.glass(a, foot + 8.18, 0.916, 1.49, 1.36, 2, 0.843);
    q.box(a, foot + 9.61, 0, 2.82, 0.23, 2.78, darkPatina);
    for (let i = 0; i < 4; i++)
      q.box(a, foot + 9.83 + i * 0.21, 0, 2.3 - 0.57 * i, 0.22, 2.31 - 0.57 * i, patina);
    if (f.fine) {
      for (const d of [-0.42, 0.42]) q.box(a + d, foot + 8.17, 0.927, 0.096, 1.39, 0.084, dark);
      q.box(a, foot + 6.09, 1.16, 0.63, 0.61, 0.53, 0xd6cfac);
    }
    const outer = s * 10.43;
    q.box(outer, foot - 0.9, 0, 5.24, 2.37, 1.52, red);
    q.box(outer, foot + 1.4, 0, 5.31, 0.26, 1.69, sand);
    q.box(outer, foot + 5.15, 0, 5.29, 0.22, 0.28, dark);
    for (let j = 0; j < 7; j++) q.box(outer + (j - 3) * 0.74, foot + 1.62, 0, 0.113, 3.66, 0.124, dark);
  }
  q.box(0, y + 0.42, 0, 11.24, 0.22, 0.25, dark);
  q.box(0, y + 4.99, 0, 11.24, 0.22, 0.25, dark);
  for (let i = -8; i <= 8; i++) q.box(i * 0.63, y + 0.38, 0, i ? 0.117 : 0.25, 5.59, 0.13, dark);
  for (let i = -4; i < 4; i++) {
    rail(
      q,
      i * 1.4,
      y + 6.23 - 0.058 * i * i,
      (i + 1) * 1.4,
      y + 6.23 - 0.058 * (i + 1) ** 2,
      0.09,
      0.17,
      0.22,
      dark,
    );
  }
  p.apron([
    [1, 0],
    [15.79, 0],
    [13.79, 34.05],
    [3.21, 26.12],
  ]);
  p.apron([
    [3.21, 26.12],
    [13.79, 34.05],
    [4.51, 49.06],
    [-6.97, 40.25],
  ]);
}
function court(f, p) {
  const { base, w, h, front, fine, mobile } = f;
  if (w < 3.81) return true;
  const tall = base + h > 145;
  const frontGate = front && h > 95;
  const cap = base + h;
  const small = cap < 57;
  const top = base > 100;
  const baseHeight = base ? 0 : Math.min(15.31, h);
  const tower = tall && w < 22;
  const floors = Math.max(1, Math.round((h - baseHeight) / 10.73));
  const step = (h - baseHeight) / floors;
  const n = interval(w - 0.68, 12.69, 6.06);
  if (!base) {
    metalBand(p, w, -0.91, 2.17, 0.44, granite);
    if (frontGate) {
      lobby(f, p, w * 0.5, w - 0.66, baseHeight - 0.48, null, 0x394136, 0x789287, 4.31);
      p.box(w / 2, 12.34, 0.47, w - 0.14, 1.87, 0.8, cream);
      p.sign(w / 2, 12.49, 0.918, w - 0.74, 1.54, "RIVER COURT", null, 0x463a31);
      gate(f, p);
    } else if (w > 12 && !tower)
      curtain(f, p, 0.6, w - 1.2, 1.39, baseHeight - 2.84, 1, 5.8, {
        kind: 4,
        sill: 1.76,
        frame: darkPatina,
      });
    metalBand(p, w, baseHeight - 0.77, 0.74, 0.63, 0xc9bcab);
  }
  if (!n) return true;
  const pitch = (w - 0.68) / n;
  const ornate = fine && !mobile;
  if (!tower || top) {
    for (let i = 0; i < n; i++) {
      const a = 0.34 + pitch * (i + 0.5);
      const split = i % 2 && pitch > 9.6 && !small && !top;
      const width = Math.min(pitch * 0.73, small ? 9.64 : split ? 8.74 : 7.38);
      const balcony = small ? pitch > 9.33 && w > 20 : !tower && (i % 4 === 0 || frontGate);
      for (let j = 0; j < floors; j++) {
        const y = baseHeight + j * step;
        const dy = Math.min(step * 0.77, balcony ? 8.11 : 6.63);
        if (dy < 1.93) continue;
        const sill = y + (step - dy) * 0.5;
        const bits = split ? 3 : 1;
        for (let k = 0; k < bits; k++) {
          const x = a + width * ((k + 0.5) / bits - 0.5);
          const light = width / bits - (split ? 0.75 : 0.26);
          p.glass(x, sill, 0.18, light, dy, 4);
          if (fine && !split) {
            p.box(x, sill, 0.23, 0.153, dy, 0.19, darkPatina);
            p.box(x, sill + dy * 0.77, 0.27, light, 0.132, 0.25, darkPatina);
          }
        }
        if (!fine && (f.mobile || f.dist > 246)) continue;
        p.box(a, sill - 0.32, 0.24, width + 0.29, 0.33, 0.68, 0xab8976);
        if (!balcony) continue;
        p.box(a, sill - 0.48, 0.69, width + 0.48, 0.32, 1.5, granite);
        p.box(a, sill + 2.59, 1.36, width + 0.21, 0.182, 0.26, darkPatina);
        if (ornate && f.dist < 123 && j <= 3) {
          for (let k = -4; k <= 4; k++)
            p.box(a + k * 0.116 * width, sill - 0.17, 1.37, 0.084, 2.83, 0.114, darkPatina);
          for (const side of [-1, 1]) {
            const u = a + side * width * 0.25;
            p.box(u, sill + 0.78, 1.42, 2.07, 0.127, 0.087, darkPatina, 0.72);
            p.box(u, sill + 0.78, 1.43, 2.07, 0.127, 0.089, darkPatina, -0.72);
          }
        }
      }
    }
  } else {
    for (const k of [0.18, 0.5, 0.82]) {
      p.glass(w * k, h - 9.97, 0.21, w * 0.16, 4.09, 4);
      p.box(w * k, 15.34, 0.19, 0.21, h - 24.19, 0.35, 0x7e4038);
    }
  }
  if (cap > 110 && base < 107) {
    const y = 111.92 - base;
    if (y > 0) metalBand(p, w, y, 0.66, 0.91, cream);
  }
  metalBand(p, w, h - 1.09, 0.52, 0.86, cream);
  metalBand(p, w, h - 0.62, 0.63, 1.08, tower ? 0x777268 : 0x716259);
  if (fine) for (let i = 1.19; i < w; i += 4.27) p.box(i, h - 1.71, 0.39, 0.49, 0.66, 0.52, cream);
  return true;
}

// The bay turns away from the street plane. Close its sloping returns.
function bay(f, p, x, y, h, width, rows) {
  const deep = 3.04,
    b = width - 0.11;
  const left = x - b / 2,
    right = x + b / 2;
  const dy = h / rows;
  const span = Math.hypot(b, deep - 0.62);
  const pen = turnPen(p, left, y, deep, Math.atan2(deep - 0.62, b));
  pen.box(span / 2, 0, -0.18, span, h, 0.49, cream);
  p.box(left + 0.037, y, deep * 0.5, 0.25, h, deep, cream);
  p.box(right - 0.037, y, 0.31, 0.26, h, 0.62, cream);
  for (const v of [y, y + h])
    p.form(
      [
        [left, v, 0],
        [right, v, 0],
        [right, v, 0.62],
        [left, v, deep],
      ],
      0,
      cream,
      "plan",
    );
  const light = span - 0.91;
  for (let i = 0; i < rows; i++) {
    const a = dy * i;
    pen.glass(span / 2, a + 0.22 * dy, 0.157, light, 0.68 * dy, 5);
    if (!f.fine) continue;
    pen.box(span / 2, a + 0.209 * dy, 0.181, light, 0.181, 0.149, nickel);
    pen.box(span / 2, a + 0.22 * dy, 0.212, 0.121, 0.67 * dy, 0.17, nickel);
    pen.box(span / 2, a + 0.375 * dy, 0.188, light, 0.118, 0.142, nickel);
    if (!f.mobile) p.glass(left - 0.11, y + a + 0.22 * dy, 1.51, 2.24, 0.68 * dy, 5, 0.55, -Math.PI / 2);
  }
}
function esplanade(f, p) {
  const { w, h, base, front, fine } = f;
  if (w < 3.4) return true;
  const top = h + base,
    street = facing(f, 305, 6),
    water = facing(f, 125, 4);
  if (base > 127) {
    f.tone = cream;
    f.kind = "concrete";
    if (w > 10 && h > 9) ribbon(f, p, w * 0.5, h * 0.28, w - 0.91, h * 0.54, Math.round(w / 5.34), 4);
    return true;
  }
  if (water) {
    f.tone = cream;
    f.kind = "concrete";
  }
  const first = base ? 0 : Math.min(10.74, h);
  const floors = Math.max(1, Math.round((h - first) / 9.92));
  const step = (h - first) / floors;
  if (!base) {
    if (front) {
      const x = 27.56;
      lobby(f, p, x, 20.4, first - 0.4, "75", iron, 0xa2b7bb, 11.76);
      for (const s of [-1, 1]) {
        p.column(x + s * 9.74, 0.09, 10.44, 0.53, 10.51, iron);
        ribbon(f, p, x + s * 17.87, 1.47, 12.71, 7.89, 4, 4, nickel);
      }
      paving(p, x, 21.82, 23.36);
    } else {
      const span = w > 68 && street ? 21.42 : 12.78;
      const m = Math.max(1, Math.round(w / span));
      const width = (w - 0.83) / m;
      for (let i = 0; i < m; i++) {
        const x = 0.41 + (i + 0.5) * width;
        if (street && i === 0 && w > 71) {
          p.box(x, 0.28, 0.187, width - 1.52, 9.55, 0.42, 0x292525);
          p.box(x, 9.71, 0.21, width + 0.13, 0.46, 0.63, cream);
          continue;
        }
        if (width > 4) ribbon(f, p, x, 1.01, width - 1.19, 8.48, Math.round(width / 4.54), 4, nickel);
        p.box(x - width / 2, 0.09, 0.31, 0.81, 10.58, 0.74, water ? cream : 0x774735);
      }
    }
    metalBand(p, w, first - 0.44, 0.44, 0.81, water ? cream : 0x74412e);
  }
  if (step < 3) return true;
  const m = Math.max(1, Math.round(w / (street ? 23.81 : water ? 9.04 : 17.26)));
  const pitch = w / m;
  for (let i = 0; i < m; i++) {
    const x = (i + 0.5) * pitch;
    const projection = (street || (!water && top > 67)) && pitch > 11.88;
    if (projection) {
      const width = Math.min(9.47, pitch * 0.6);
      const a = x + pitch * 0.114;
      const count = street ? floors - 1 : floors - Math.min(i, 3);
      if (count > 0) bay(f, p, a, first + (floors - count) * step, count * step, width, count);
      const side = a - width * 0.5 - 0.81;
      const face = pitch * i + 0.66;
      const space = side - face;
      if (space > 1.41)
        for (let j = 0; j < floors; j++) {
          p.glass(face + space / 2, first + j * step + 0.246 * step, 0.19, space, step * 0.63, 4);
          if (fine)
            p.box(face + space / 2, first + j * step + 0.21 * step, 0.214, space + 0.18, 0.27, 0.47, cream);
        }
      for (let j = 0; j < floors - count; j++)
        p.glass(a, first + j * step + 0.246 * step, 0.191, width - 0.29, step * 0.62, 4);
      continue;
    }
    for (let j = 0; j < floors; j++) {
      const y = first + j * step;
      const width = pitch * (water ? 0.864 : 0.59);
      p.glass(x, y + step * 0.16, 0.217, width, step * 0.73, 5);
      if (fine) {
        p.box(x, y + step * 0.16, 0.258, 0.138, step * 0.73, 0.173, nickel);
        p.box(x, y + step * 0.36, 0.262, width, 0.126, 0.189, nickel);
      }
    }
  }
  if (water) {
    const a = base ? 0.01 : h - 0.34;
    p.box(w / 2, a, 0.52, w, 0.48, 1.37, cream);
    const n = Math.ceil(w / 3.6);
    for (let j = 0; j <= n; j++) p.box((w * j) / n, a, 0.88, 0.13, 3.62, 0.138, nickel);
    for (let i = 0; i < 3; i++) p.box(w * 0.5, a + 1.46 + i, 0.88, w, 0.147, 0.159, nickel);
  }
  metalBand(p, w, h - 0.49, 0.47, 0.78, cream);
  return true;
}

// Two inclined glazed clerestories along Land sit on the broad flat
// 14.3-foot surveyed strip. Folded frames follow each line of glazing.
function lightwell(f, p) {
  const { w, h } = f;
  const outline = [
    [0, h + 0.02],
    [-4.97, h + 5.17],
    [-8.44, h + 5.17],
    [-14.82, h + 0.05],
  ];
  const x = 0.48,
    r = w - 0.48;
  for (const a of [x, r]) {
    const quad = outline.map(([z, y]) => [a, y, z]);
    p.form(quad, 0, 0x814935, "side");
  }
  for (let j = 0; j < 3; j++) {
    const [z, y] = outline[j],
      [Z, Y] = outline[j + 1];
    const n = Math.round(w / 3.93);
    p.form(
      [
        [x, y, z],
        [r, y, z],
        [r, Y, Z],
        [x, Y, Z],
      ],
      0,
      j === 1 ? 0x455b63 : 0x788f97,
      "plan",
    );
    p.box(w / 2, y, z, w - 0.69, 0.19, 0.24, iron);
    for (let i = 0; i <= n; i++) {
      const a = x + ((r - x) * i) / n;
      p.box(
        a,
        (y + Y) / 2,
        (z + Z) / 2,
        Math.hypot(Y - y, Z - z),
        0.133,
        0.129,
        nickel,
        Math.atan2(Y - y, z - Z),
        Math.PI / 2,
      );
    }
  }
}
function rowland(f, p) {
  const { base, w, h, front, fine } = f;
  if (w < 5) return true;
  if (h > 63 || base > 39) {
    mechanical(f, p, 0x79544a, 0x573f3a);
    return true;
  }
  if (w > 140 && !base && h < 16) {
    lightwell(f, p);
    metalBand(p, w, h - 0.35, 0.41, 0.63, 0x69493e);
    return true;
  }
  const count = interval(w, 10.72, 5.44);
  if (!count) return true;
  if (front) {
    const x = w - 9.26;
    lobby(f, p, x, 16.54, 12.93, "100", iron, 0x55544d, 6.29);
    p.box(13, 0.11, 0.23, 21.84, 10.7, 0.51, 0x211f1c);
    p.box(13, 10.81, 0.25, 22.12, 0.58, 0.73, 0x6e4637);
    p.apron([
      [0.14, 0],
      [w, 0],
      [w, 33.06],
      [0.14, 37.13],
    ]);
  } else {
    const levels = Math.max(1, Math.min(3, Math.round(h / 14.55)));
    const step = h / levels;
    for (let i = 0; i < count; i++) {
      const dx = w / count;
      const x = (i + 0.5) * dx;
      const width = dx * 0.723;
      for (let j = 0; j < levels; j++) {
        const y = step * (0.235 + j),
          dy = step * 0.496;
        p.glass(x, y, 0.21, width, dy, 4);
        if (fine) {
          p.box(x, y - 0.26, 0.221, width + 0.31, 0.23, 0.46, 0x5d4135);
          p.box(x, y, 0.25, 0.119, dy, 0.137, 0x462d23);
        }
      }
    }
  }
  metalBand(p, w, h - 0.68, 0.71, 0.88, 0x6b4535);
  return true;
}

function charles(f, p) {
  const { w, h, fine, front } = f;
  if (w < 3) return true;
  const first = facing(f, 279);
  const corner = (facing(f, 9) || first) && w > 38.7 && w < 41.13;
  const aperture = corner || w < 56;
  const count = interval(w, aperture ? 9.93 : 16.41, 5.16);
  if (!count) return true;
  const step = w / count,
    mat = 0x9b6247;
  const start = 19.13;
  const pitch = 14.51;
  for (let j = 0; j < 5; j++) {
    const y = start + j * pitch;
    const band = corner && j === 3;
    if (band) metalBand(p, w, y, pitch, 0.31, cream);
    const cell = band ? 0.43 : 0.186;
    for (let i = 0; i < count; i++) {
      const x = (i + 0.5) * step,
        width = step * (aperture ? 0.634 : 0.808);
      if (j === 4 && corner) continue;
      p.glass(x, y + 2.76, cell, width, 8.77, aperture ? 4 : 5);
      if (fine) {
        p.box(x, y + 2.76, cell + 0.037, 0.175, 8.77, 0.156, iron);
        p.box(x, y + 8.63, cell + 0.078, width, 0.16, 0.136, iron);
      }
      if (band)
        for (const s of [-1, 1])
          p.box(x, y + 7.01, 0.55, Math.hypot(width, 8.6), 0.116, 0.119, iron, s * Math.atan2(8.56, width));
      if (!aperture && i > 0) p.box(x - step * 0.5, y, 0.31, 1.1, pitch, 0.61, mat);
    }
    if (!aperture) metalBand(p, w, y + 1.75, 0.63, 0.63, sand);
  }
  const x = front ? 59.33 : corner && first ? 18.91 : 0;
  if (x) {
    const span = front ? 28.67 : 19.1;
    const side = span * 0.5;
    lobby(f, p, x, span, start - 1.24, null, iron, nickel, 6.27);
    curtain(f, p, 0.07, x - side - 0.17, 0.37, start - 1.46, 1, 5.22, { kind: 3, sill: 0.62, frame: iron });
    curtain(f, p, x + side + 0.11, w - x - side - 0.17, 0.37, start - 1.46, 1, 5.22, {
      kind: 3,
      sill: 0.62,
      frame: iron,
    });
    p.box(x, 12.05, 6.14, span + 0.3, 1.29, 0.39, ink);
    p.sign(x, 12.23, 6.39, 4.43, 0.97, front ? "140" : "124", null, white);
  } else curtain(f, p, 0.11, w - 0.21, 0.57, start - 1.68, 1, 5.15, { kind: 3, sill: 1.16, frame: iron });
  for (let i = 0; i <= count; i++) {
    const a = 0.44 + ((w - 0.89) * i) / count;
    if (x && Math.abs(x - a) < 15) continue;
    p.box(a, -0.21, 0.31, 0.91, start + 0.43, 0.83, mat);
    p.box(a, -0.27, 0.35, 1.19, 1.59, 1.01, cream);
  }
  metalBand(p, w, start - 0.79, 0.84, 1.24, sand);
  metalBand(p, w, h - 10.97, 0.56, 0.68, sand);
  metalBand(p, w, h - 0.31, 0.39, 0.83, 0x625145);
  return true;
}

export function drawParkway(f, p) {
  switch (f.row) {
    case 15769:
      return sonesta(f, p);
    case 15768:
      return parkwayOffice(f, p);
    case 15767:
      return court(f, p);
    case 14270:
      return esplanade(f, p);
    case 14216:
      return rowland(f, p);
    case 14594:
      return charles(f, p);
    default:
      return false;
  }
}
