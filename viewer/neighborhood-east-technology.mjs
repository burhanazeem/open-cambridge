// Technology Square. The local address points associate the individual
// laboratory IDs with buildings on much larger, jointly numbered parcels.
import {
  coal,
  iron,
  ink,
  zinc,
  nickel,
  sand,
  granite,
  white,
  site,
  door,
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
} from "./neighborhood-east-joinery.mjs";

const slab = { upper: true, section: true, inset: 75, roof: 0x717573 };
export const technology = {
  15497: site("610-7", "100 Technology Square", "concrete", 0xcac1ac, 9, 186, "lab", {
    ...slab,
    frontWidth: 33.7,
    crown: [125.04, 0x98a1a0, "metal"],
  }),
  16924: site("610-3", "200 Technology Square", "concrete", 0xbcb7ab, 9, 184.7, "lab", {
    ...slab,
    frontWidth: 99.3,
    crown: [136.45, 0x828c8d, "metal"],
  }),
  14164: site("610-1", "300 Technology Square", "concrete", 0xcfc6b3, 8, 275.6, "office", {
    ...slab,
    frontWidth: 95.5,
    groundInset: 23,
    crown: [117.71, 0x949c9c, "metal"],
  }),
  14208: site("610-5", "400 Technology Square", "concrete", 0xcdc9bd, 10, 185.6, "lab", {
    ...slab,
    frontWidth: 185.4,
    crown: [142.02, 0x7b8485, "metal"],
  }),
  14169: site("610-8", "500 Technology Square", "concrete", 0xc9c8bf, 9, 95.4, "office", {
    ...slab,
    frontWidth: 162.9,
    crown: [141.36, 0x7c8181, "metal"],
  }),
  14172: site("610-6", "600 Technology Square", "concrete", 0xc3bca9, 4, 186, "office", {
    ...slab,
    frontWidth: 143.6,
    crown: [74.16, 0x8e9594, "metal"],
  }),
  14213: site("610-4", "700 Technology Square", "concrete", 0xbbaf99, 5, 186.1, "office", {
    ...slab,
    frontWidth: 120.5,
    crown: [71.78, 0x999c9b, "metal"],
  }),
  14293: site("610-2", "555 Technology Square · Draper", "concrete", 0xa49984, 7, 285.2, "office", {
    ...slab,
    frontWidth: 99.8,
    crown: [122.83, 0x85817b, "metal"],
  }),
};
const guide = {
  15497: [100, 19.22, 7.93],
  16924: [200, 16.14, 7.43],
  14164: [300, 80.23, 8.79],
  14208: [400, 75.46, 7.89],
  14169: [500, 58.62, 7.86],
  14172: [600, 116.14, 9.46],
  14213: [700, 49.31, 9.31],
};

function draper(f, p) {
  const { w, h, base, fine, front } = f;
  if (w < 4) return true;
  const glass = 0x7b8784;
  if (base > 51 || h < 8) {
    if (w > 22) mechanical(f, p, 0x8c877e, 0x635f58);
    return true;
  }
  const vestibule = front || (base === 0 && h < 20);
  if (vestibule) {
    if (front) {
      const x = 55.14,
        W = 28.27;
      curtain(f, p, 0, x - W / 2, 0, h, 1, 5.12, { frame: iron, sill: 0.79, kind: 1 });
      curtain(f, p, x + W / 2, w - x - W / 2, 0, h, 1, 5.12, { frame: iron, sill: 0.79, kind: 1 });
      lobby(f, p, x, W, h, "555", coal, 0x626764, 9.54, 1);
      p.box(x, 11.51, 9.48, 18.64, 1.91, 0.67, 0x394748);
      p.sign(x, 11.71, 9.832, 16.41, 1.54, "DRAPER", null, white);
      paving(p, x, 36.86, 45.49);
    } else curtain(f, p, 0, w, 0, h, 1, 4.99, { frame: iron, kind: 1, sill: 0.6 });
    metalBand(p, w, h - 0.47, 0.54, 1.08, zinc);
    return true;
  }
  if (base && base < 22 && w > 73) {
    const floors = Math.max(1, Math.round(h / 11.79));
    curtain(f, p, 0, w, 0, h, floors, 5.114, { sill: 0.37, frame: 0x5b6b72, kind: 5 });
    for (let i = 0; i < 8; i++) p.box(((i + 0.5) * w) / 8, 0.04, 0.34, 0.32, h - 0.04, 0.96, nickel);
    return true;
  }
  const n = Math.max(1, Math.round(h / 14.66));
  const rise = h / n;
  const ending = facing(f, 55) || facing(f, 136);
  const facade = ending ? 0xb2a58f : 0xb6ab99;
  const compact = !fine && (f.mobile || f.dist > 277);
  for (let j = 0; j < n; j++) {
    const y = j * rise;
    const bottom = y + (j || base ? 3.02 : 1.11);
    const height = y + rise - 1.77 - bottom;
    if (height < 1.2) continue;
    const count = Math.max(1, Math.round(w / 6.13)),
      step = w / count;
    for (let k = 0; k < count; k++) p.glass((k + 0.5) * step, bottom, 0.18, step - 0.12, height, 4);
    metalBand(p, w, y + rise - 1.78, 0.57, 1.41, 0x827863);
    metalBand(p, w, y + rise - 1.21, 1.26, 2.04, facade);
    if (j) metalBand(p, w, y, 2.61, 2.08, facade);
    if (compact) continue;
    metalBand(p, w, bottom - 0.29, 0.19, 1.1, 0x605b52);
    if (fine) {
      for (let k = 1; k < count; k++) p.box(k * step, bottom, 0.29, 0.172, height, 0.22, 0x474942);
      if (j) metalBand(p, w, y + 0.41, 0.094, 2.11, 0x8c826e);
    }
  }
  if (!base) for (let x = 0.71; x < w; x += 24.32) p.box(x, 0.01, 0.23, 1.17, rise - 0.14, 0.72, 0x9a907f);
  return true;
}

// The reinforced concrete mid-century buildings and later textured
// additions are keyed separately. Their projected floor bands line up
// across adjacent survey frames, including the shop podiums on Main.
function panelRows(f, p, number, start, top, count, pitch) {
  const { w, fine, mobile } = f,
    { box } = p;
  if (top - start <= 0.3 || count <= 0) return;
  const original = [200, 400, 500].includes(number);
  const strong = number === 400 || number === 600;
  const stone = original ? 0xd2cec1 : number === 100 ? 0xc7beae : 0xcec1ac;
  const dark = number === 400 ? 0x393f42 : 0x565956;
  const framed = number === 100 || number === 300;
  const compact = !fine && (mobile || f.dist > 252);
  const span = interval(w, pitch, 3.4);
  if (!span) return;
  const cell = w / span,
    dy = (top - start) / count;
  const wide = number === 300 ? 0.79 : number === 600 ? 0.845 : original ? 0.71 : 0.681;
  const glass = original ? 4 : 5;
  for (let i = 0; i < count; i++) {
    const y = start + i * dy;
    const sill = framed ? 1.69 : strong ? 2.61 : 2.09;
    const height = dy - sill - (original ? 2.23 : 1.63);
    if (height <= 1.08) continue;
    const single = number === 300 && facing(f, 276) && i === count - 1;
    if (single) {
      curtain(f, p, 0.13, w - 0.26, y, dy, 1, 4.93, { sill: 0.93, frame: zinc, kind: 5, depth: 0.15 });
    } else
      for (let j = 0; j < span; j++) {
        const x = (j + 0.5) * cell;
        const width = cell * wide;
        if (!compact) box(x, y + sill - 0.09, 0.044, width + 0.28, height + 0.26, 0.18, dark);
        p.glass(x, y + sill, 0.151, width, height, glass);
        if (!fine) continue;
        if (framed || number === 700) box(x + width * 0.18, y + sill, 0.19, 0.14, height, 0.17, iron);
        if (number === 600) box(x, y + sill + height * 0.69, 0.21, width, 0.172, 0.14, dark);
        if (!mobile) box(x, y + sill - 0.32, 0.217, width + 0.57, 0.28, 0.61, 0xb4ac9d);
      }
    if (compact) continue;
    metalBand(p, w, y, 0.099, 0.31, 0x998f7d);
    if (strong) metalBand(p, w, y + 0.12, 0.59, 0.89, stone);
    if (framed) metalBand(p, w, y + dy - 1.51, 0.39, 0.71, 0xa99f91);
  }
  if (!compact)
    for (let j = 0; j <= span; j++) {
      const x = cell * j;
      if (strong) box(x, start, 0.149, 0.638, top - start, 0.62, stone);
      if (fine) box(x + 0.14, start, 0.162, 0.074, top - start, 0.31, 0xa39889);
      if (framed && j % 3 === 0) box(x, start, 0.33, 0.68, top - start, 0.88, 0xbcb19c);
    }
  metalBand(p, w, top - 0.66, 0.59, 0.92, stone);
  metalBand(p, w, top - 0.077, 0.133, 1.16, zinc);
}

function patio(f, p, x, z, tint) {
  const y = ground(f, x, z);
  p.column(x, y - 0.24, z, 0.149, 7.99, iron);
  p.column(x, y + 2.41, z, 3.39, 0.139, 0x706557);
  p.column(x, y - 0.29, z, 0.83, 0.47, iron);
  const sides = 8;
  for (let k = 0; k < sides; k++) {
    const edge = (n, v = 0) => [
      x + 4.02 * Math.cos((n * Math.PI) / 4),
      y + 6.81 + v,
      z + 4.02 * Math.sin((n * Math.PI) / 4),
    ];
    p.form([[x, y + 7.84, z], edge(k), edge(k + 1)], 0, tint, "plan");
    const [X, , Z] = edge(k),
      [a, , b] = edge(k + 1);
    p.form(
      [edge(k, -0.31), edge(k + 1, -0.31), edge(k + 1), edge(k)],
      0,
      tint,
      Math.abs(X - a) > Math.abs(Z - b) ? "wall" : "side",
    );
  }
  for (const side of [-1, 1]) {
    const u = x + side * 2.48;
    p.box(u, y + 1.21, z, 1.46, 0.14, 1.43, iron);
    p.box(u + side * 0.634, y + 1.32, z, 0.14, 1.51, 1.43, iron);
    for (const v of [-1, 1]) p.box(u, y - 0.14, z + 0.56 * v, 0.83, 1.42, 0.104, iron);
  }
}

function central(f, p, s) {
  const { row, w, h, base, front, fine } = f;
  const [number, entry, pitch] = guide[row];
  if (w < 3.41) return true;
  if (base > 60) {
    const topCourse = number === 300 && base < 107 && h > 12.1;
    if (topCourse) curtain(f, p, 0, w, 0, h, 1, 6.5, { sill: 1.21, frame: iron, kind: 5 });
    else if (w > 15) mechanical(f, p);
    return true;
  }
  const main = number === 100 && front;
  const light = 0xd0c5b6,
    edge = 0x68635e;
  if (main) {
    // Tall shared atrium with 200. The survey has a short narrow face
    // where the two buildings meet. Fit its full height behind the canopy.
    const x = w / 2;
    curtain(f, p, 0, w, 17.41, h - 17.62, 8, 4.35, { frame: zinc, sill: 0.52, kind: 5, depth: 0.39 });
    for (let i = 0; i <= 6; i++) p.box((w * i) / 6, 17.16, 0.71, 0.26, h - 17.33, 0.88, 0x939d9e);
    lobby(f, p, x, w - 0.21, 17.49, "100", iron, 0x625c51, 9.79);
    shade(p, x, 17.41, w + 1.14, 6.19, iron, ink);
    if (fine) for (let k = 0; k < 7; k++) p.box((w * k) / 6, 16.83, 3.46, 0.16, 0.61, 6.01, 0x666c6a);
    return true;
  }
  const baseOnly = h <= 25.5;
  const paneFloor = base ? 0 : baseOnly ? h : Math.min(h * 0.364, number === 400 ? 17.32 : 15.88);
  if (!base) {
    const center = entry,
      width = Math.min(w - 0.27, entry * 2 - 1.19, (w - entry) * 2 - 1.19, 25.68);
    const doorBay = front && width > 7.52;
    const low = number === 300 || number === 500 || (number === 400 && front);
    const retail = low && facing(f, 185, 96);
    const options = { frame: iron, sill: 0.75, kind: retail ? 2 : 1, depth: 0.238 };
    if (doorBay) {
      curtain(f, p, 0.12, center - width / 2 - 0.21, 0.27, paneFloor - 0.42, 1, 5.39, options);
      lobby(
        f,
        p,
        center,
        width,
        paneFloor,
        number === 400 ? null : String(number),
        iron,
        edge,
        number === 400 ? 8.63 : 6.11,
      );
      curtain(
        f,
        p,
        center + width / 2 + 0.12,
        w - center - width / 2 - 0.21,
        0.27,
        paneFloor - 0.42,
        1,
        5.39,
        options,
      );
      if (number === 400) {
        p.box(center, 12.08, 8.61, width + 1.36, 1.42, 0.61, ink);
        p.sign(center, 12.17, 8.936, 6.34, 1.18, "400", null, white);
      }
      if (number === 300) {
        // Address point and court face. The café frontage shares a
        // broad glazed terrace with the office entrance.
        const x = 27.6;
        p.box(x, 10.01, 0.36, 38.36, 2.71, 0.91, 0x302e29);
        p.sign(x, 10.35, 0.84, 19.34, 1.81, "CATALYST", null, 0xe7d8c0);
        for (let j = 0; j < 3; j++) shade(p, x + (j - 1) * 12.92, 9.49, 12.78, 3.51, 0x60584b, 0x423f3d);
        door(f, p, x, 6.73, 8.71, coal, 0.59);
        if (fine) for (let i = 0; i < 4; i++) patio(f, p, 9 + i * 12.66, 10.93, 0x9b3e34);
      }
      if (number === 500 && fine) for (let i = 0; i < 3; i++) patio(f, p, 114 + i * 12.32, 11.78, 0xb74838);
    } else if (number === 300 && baseOnly) {
      const count = interval(w, 17.6, 4.1);
      if (!count) return true;
      const cell = w / count;
      const edge = 0x423e39;
      curtain(f, p, 0.14, w - 0.28, 0, 13.44, 1, 4.98, options);
      curtain(f, p, 0.14, w - 0.28, 13.6, paneFloor - 13.81, 1, 4.98, {
        ...options,
        kind: 4,
        sill: 2.21,
        spandrel: edge,
      });
      if (w > 43 && facing(f, 278)) {
        for (let i = 0; i < count; i++) {
          const a = (i + 0.5) * cell;
          shade(p, a, 10.58, cell - 0.86, 4.78, 0x5d5144, edge);
          if (fine) p.box(a, 10.21, 4.79, cell - 0.86, 0.51, 0.24, 0x544738);
          if (i === 1 || i === count - 2) door(f, p, a, 6.12, 8.58, coal, 0.61);
        }
      }
    } else curtain(f, p, 0.11, w - 0.22, 0.27, paneFloor - 0.42, 1, 5.01, options);
    const n = Math.max(1, Math.round(w / 18.47));
    for (let i = 0; i <= n; i++) {
      const x = ((w - 0.72) * i) / n + 0.36;
      if ((doorBay && Math.abs(x - center) < width * 0.54) || (front && number === 300 && x < 50)) continue;
      p.box(x, -0.28, 0.39, 0.91, paneFloor + 0.28, 0.97, light);
    }
    metalBand(p, w, paneFloor - 0.73, 0.75, 1.54, light);
    if (fine) metalBand(p, w, paneFloor - 0.84, 0.12, 1.91, edge);
  }
  if (baseOnly) return true;
  const levels = base
    ? Math.max(1, Math.round(h / 14.19))
    : Math.max(
        1,
        Math.min(
          number === 100 ? 7 : s.floors - 1,
          Math.round((h - paneFloor) / (number === 600 ? 17 : 13.71)),
        ),
      );
  panelRows(f, p, number, paneFloor, h, levels, pitch);
  return true;
}
export function drawTechnology(f, p, s) {
  return f.row === 14293 ? draper(f, p) : central(f, p, s);
}
