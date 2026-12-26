// North bank of the Lechmere Canal. The paired entrances of Thomas
// Graves Landing and the mill and Deco blocks of One First each share
// a single building ID with a number of distinct wall types.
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
import { disk, rail, arched, archTrim, roundHead } from "./district-stonework.mjs";

const high = { upper: true, section: true, inset: 68 };
const cream = 0xd7cfbd,
  stone = 0xb0a092,
  copper = 0x487363,
  red = 0x9c4937;
export const canal = {
  5508: site(
    "468-4",
    "4 and 6 Canal Park · Thomas Graves Landing",
    "brick",
    0x8f4737,
    8,
    34.3,
    "residential",
    { ...high, frontWidth: 26.9, frontX: 10043, frontY: -3007 },
  ),
  5860: site("468-2", "Two Canal Park", "brick", 0xac694e, 5, 189.94, "office", {
    ...high,
    frontWidth: 8.02,
    frontX: 9659,
    frontY: -2845,
  }),
  5983: site("461-10", "150 Cambridge · One First", "brick", 0x884938, 6, 9.5, "residential", {
    ...high,
    frontWidth: 64.39,
    frontX: 9218,
    frontY: -2612,
  }),
};

function portico(f, p, label) {
  const { w, h, fine } = f;
  const x = w * 0.5;
  for (const k of [-1, 1]) {
    const a = x + k * (x - 1.64);
    const y = ground(f, a);
    p.box(a, y - 1.29, 0.63, 3.14, h - y + 0.72, 1.33, 0x884134);
    p.box(a, y - 0.52, 0.91, 3.38, 3.29, 1.86, granite);
    for (const v of [9.73, h - 1.49, h + 0.23]) p.box(a, v, 0.71, 3.47, 0.54, 1.82, cream);
    p.column(a, h + 0.53, 0.61, 1.37, 0.66, cream);
    p.column(a, h + 1.07, 0.61, 1.19, 0.43, cream);
    if (fine) {
      p.box(a, 8.26, 1.5, 1.06, 1.92, 0.71, ink);
      p.box(a, 8.51, 1.877, 0.71, 1.38, 0.11, 0xf5d49b);
    }
    const pole = 8.41;
    p.column(x + k * 5.22, 10.61, 0.39, 0.48, 0.61, white);
    p.box(x + k * 5.22, 14.81, 4.48, Math.hypot(7.72, pole), 0.181, 0.172, white, -0.742, Math.PI / 2);
  }
  arched(p, x, 10.29, 0.272, x - 2.34, 2.33, 7.95, cream);
  lobby(f, p, x, w - 6.12, 10.43, null, 0xbabfb8, white, 0);
  p.box(x, 10.19, 0.41, 5.31, 1.26, 0.53, 0x544d47);
  p.sign(x, 10.28, 0.699, 5.09, 0.98, label + " CANAL PARK", null, white);
  if (fine)
    for (let i = -2; i <= 2; i++) {
      const a = x + i * 5.41;
      p.column(a, ground(f, a, 6.82) - 0.71, 6.82, 0.41, 3.85, nickel);
    }
  paving(p, x, w - 0.54, 16.73);
}

function graves(f, p) {
  const { w, h, base, front, fine } = f;
  const cap = base + h;
  const street = facing(f, 34.3),
    water = facing(f, 214.3);
  if (w < 4) return true;
  if (base > 86 || (base > 58 && h < 9.71)) {
    if (w > 12) mechanical(f, p, 0x777c75, iron);
    return true;
  }
  if (!base && h < 18) {
    if (front || (street && w > 25 && w < 27.2)) {
      portico(f, p, front ? "6" : "4");
      return true;
    }
    const n = interval(w, 10.82, 5.19);
    if (!n) return true;
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) * w) / n;
      ribbon(f, p, x, 2.84, w / n - 1.78, h - 5.67, 3, 4, nickel);
      if (i) p.box((w * i) / n, -0.61, 0.32, 1.18, h + 0.47, 1.12, red);
    }
    metalBand(p, w, -0.23, 2.91, 0.79, granite);
    metalBand(p, w, h - 1.86, 0.72, 0.72, cream);
    metalBand(p, w, h - 0.23, 0.29, 0.88, stone);
    return true;
  }
  const entranceBay = street && base > 11 && base < 17 && w > 19;
  const scale = street && w < 14.5;
  const single = street && (scale || cap > 96);
  const deck = water && w > 22 && base < 60;
  const levels = cap > 89 ? 8 : Math.max(1, Math.round(cap / 10.81));
  const floor = cap / levels;
  if (!base && cap > 68) {
    metalBand(p, w, -0.48, 2.67, 0.44, granite);
    metalBand(p, w, 11.37, 0.71, 0.78, cream);
  }
  for (let j = 0; j < levels; j++) {
    const y = j * floor - base;
    if (y < -0.51) continue;
    const upper = j === levels - 1;
    const count = single || entranceBay ? 1 : Math.max(1, Math.round(w / (water ? 10.99 : 11.67)));
    const step = w / count;
    for (let i = 0; i < count; i++) {
      const x = (i + 0.5) * step;
      const wide = entranceBay && !upper && j >= 1;
      const width = Math.min(step * (wide ? 0.72 : 0.68), wide ? 14.36 : upper ? 10.36 : 7.41);
      const height = j === 0 ? 6.53 : wide || water ? 7.32 : scale && !upper ? 4.11 : 6.2;
      const sill = y + (floor - height) * 0.52;
      p.box(x, sill - 0.21, 0.055, width + 0.38, height + 0.44, 0.156, cream);
      const panes = width > 9 ? 3 : width > 5.4 ? 2 : 1;
      p.glass(x, sill, 0.166, width, height, 4);
      if (fine)
        for (let k = 1; k < panes; k++)
          p.box(x + width * (k / panes - 0.5), sill, 0.22, 0.138, height, 0.118, nickel);
      if (wide) {
        p.box(x, sill - 0.34, 0.64, width + 1.73, 0.31, 1.69, cream);
        p.box(x, sill + height + 0.44, 1.26, width + 1.29, 0.28, 2.62, copper);
        p.box(x, sill + height + 0.025, 2.48, width + 1.32, 0.69, 0.28, 0x306453);
        if (fine)
          for (const s of [-1, 1])
            p.box(
              x + s * 0.45 * width,
              sill + height - 0.44,
              1.39,
              2.43,
              0.127,
              0.121,
              cream,
              -0.38,
              Math.PI / 2,
            );
      }
    }
    if (deck && !upper && j > 0) {
      p.box(w / 2, y + 0.53, 1.93, w - 0.19, 0.53, 4.06, cream);
      p.box(w / 2, y + 3.99, 3.84, w - 0.41, 0.18, 0.186, copper);
      if (fine) {
        const stops = Math.round(w / (f.mobile ? 2.93 : 1.19));
        for (let i = 0; i < stops; i++)
          p.box(((i + 0.5) * w) / stops, y + 1.02, 3.84, 0.086, 3.06, 0.087, iron);
      }
    }
  }
  metalBand(p, w, h - 0.42, 0.49, 0.81, cream);
  if (street && cap > 96 && w < 14 && base === 0) {
    disk(p, w * 0.5, h - 3.61, 0.23, 1.28, cream);
    p.box(w * 0.5, h - 5.18, 0.17, 3.32, 0.26, 0.53, stone);
  }
  return true;
}

function canalOffice(f, p) {
  const { w, h, base, fine, front } = f;
  if (w < 4) return true;
  if (base > 70) {
    mechanical(f, p, 0xb2aa9c);
    return true;
  }
  const corner = h > 68 && w > 26 && w < 31;
  const bay = base < 20 && h > 50 && facing(f, 189.5, 17) && w < 17;
  if (bay) {
    f.kind = "metal";
    f.tone = 0x91918a;
  }
  if (!base && h < 15) {
    p.box(w * 0.5, 0.13, 0.15, w - 0.31, h - 0.67, 0.34, 0x604e42);
    const n = Math.round(w / 21.83);
    if (n)
      for (let i = 0; i <= n; i++) p.box(0.61 + (i * (w - 1.22)) / n, 0.12, 0.31, 1.19, h - 0.51, 0.75, red);
    metalBand(p, w, h - 0.47, 0.5, 0.73, granite);
    return true;
  }
  const arch = !base && facing(f, 189.4) && w > 63 && w < 65;
  const first = base ? 0 : 13.69;
  if (!base) {
    if (bay) {
      if (front) {
        door(f, p, w / 2, 6.42, 8.62, iron, 0.64);
        p.box(w / 2, 9.79, 0.49, w - 0.09, 1.62, 1.19, iron);
        p.sign(w / 2, 9.94, 1.101, w - 0.57, 1.19, "2 CANAL PARK", null, white);
        shade(p, w * 0.5, 11.53, 17.77, 7.31, zinc, iron);
        paving(p, w * 0.5, 13.32, 14.91);
      } else curtain(f, p, 0.07, w - 0.14, 0.13, first - 0.41, 1, 4.83, { kind: 4, frame: iron });
    } else if (arch) {
      const x = 32.18;
      arched(p, x, 11.51, 0.16, 9.15, 8.61, 0.22, 0x56453a);
      archTrim(p, x, 11.51, 0.27, 9.21, 8.64, 1.26, cream);
      if (fine) roundHead(p, x, 11.51, 0.312, 9.21, 8.64, 1.26, 0xc6a78b, granite, 15);
      for (const s of [-1, 1]) {
        const a = x + s * 9.78;
        p.box(a, 0.23, 0.36, 1.32, 11.45, 0.82, cream);
        ribbon(f, p, x + s * 21.73, 2.63, 16.41, 9.43, 4, 4, iron);
      }
      door(f, p, x, 8.22, 8.84, darkFrame, 0.71);
    } else {
      curtain(f, p, 0.21, w - 0.42, 0.32, first - 0.56, 1, 5.29, { kind: 3, frame: darkFrame, sill: 0.97 });
      if (facing(f, 279) && w > 110) door(f, p, 59.41, 8.11, 8.54, iron, 0.57);
      const n = Math.floor(w / 16.52);
      for (let i = 0; i < n; i++) p.box(0.68 + (i * w) / n, -0.23, 0.41, 1.22, first + 0.23, 0.98, cream);
      metalBand(p, w, first - 0.81, 0.83, 0.91, cream);
    }
  }
  const stop = corner ? h - 12.43 : h;
  const count = Math.max(1, Math.round((stop - first) / 12.11));
  const dy = (stop - first) / count;
  const cells = Math.max(1, Math.round(w / (bay ? 5.1 : 12.23)));
  for (let j = 0; j < count; j++) {
    const y = first + j * dy;
    if (dy < 4) continue;
    for (let i = 0; i < cells; i++) {
      const x = ((i + 0.5) * w) / cells;
      const width = Math.min((w / cells) * (bay ? 0.87 : 0.75), 10.81),
        height = dy * 0.647;
      if (arch && j === 0 && Math.abs(x - 32.18) < 12.41) continue;
      p.glass(x, y + 0.178 * dy, 0.175, width, height, 5);
      if (fine || !bay) {
        p.box(x, y + 0.178 * dy - 0.24, 0.165, width + 0.27, 0.27, 0.54, cream);
        if (width > 5.92) p.box(x, y + 0.178 * dy, 0.21, 0.153, height, 0.147, nickel);
      }
    }
  }
  if (corner) {
    const x = w / 2;
    p.box(x, stop, 0.21, w * 0.43, h - stop, 0.53, 0xc0b59e);
    ribbon(f, p, x, stop + 1.48, w * 0.36, 8.42, 3, 5, nickel, 0.61);
    p.box(x, h - 1.32, 0.71, w * 0.6, 0.47, 1.91, cream);
  }
  metalBand(p, w, h - 0.57, 0.59, 0.92, cream);
  return true;
}

const darkFrame = 0x484f4d;
function sugar(f, p) {
  const { w, h, fine } = f;
  f.kind = "stucco";
  f.tone = 0xc6c0b1;
  const eave = 58.1;
  const x = 48.99;
  p.box(w / 2, eave, 0.171, w, h - eave, 0.39, 0x565e60);
  for (let i = 2; i < w; i += 3.51) p.box(i, eave, 0.42, 0.148, h - eave, 0.133, 0x444549);
  const pitch = 17.64;
  const left = 2.3;
  for (let i = 0; i < 3; i++) {
    const a = left + (i + 0.5) * pitch;
    const width = pitch - 2.56;
    for (let j = 0; j < 6; j++) {
      const y = 2.14 + j * 13.38;
      if (i === 2 && !j) continue;
      const height = j ? 8.46 : 10.43;
      p.box(a, y - 0.16, 0.44, width + 0.29, height + 0.37, 0.21, coal);
      p.glass(a, y, 0.571, width, height, 4);
      for (let k = 1; k <= 3; k++) p.box(a + width * (k / 4 - 0.5), y, 0.57, 0.169, height, 0.26, ink);
      if (fine)
        for (let k = 1; k < 4; k++)
          p.box(a, y + (height * k) / 4, 0.57, width, k === 2 ? 0.183 : 0.077, 0.247, coal);
    }
  }
  for (const a of [2.21, 19.94, 37.57, 55.11, 63.07]) {
    p.box(a, -0.66, 0.56, a === 55.11 ? 3.86 : 2.53, eave + 4.24, 1.34, white);
    p.box(a, eave + 0.92, 0.71, 1.36, 2.23, 1.54, cream);
    p.box(a, eave + 3.08, 0.74, 2.04, 0.36, 1.67, nickel);
  }
  const y = ground(f, x);
  p.box(x, y, 0.31, 10.36, 11.42, 0.64, coal);
  door(f, p, x, 8.31, 8.71, ink, 0.87);
  p.box(x, y + 8.88, 0.71, 9.28, 1.68, 0.95, 0x393936);
  p.sign(x, y + 9.12, 1.22, 3.77, 1.18, "150", null, white);
  shade(p, x, y + 10.73, 11.13, 4.41, zinc, iron);
  for (let j = 0; j < 4; j++) p.glass(59.56, 3.45 + 13.15 * j, 0.41, 3.87, 6.11, 4);
  metalBand(p, w, h - 0.53, 0.59, 0.84, iron);
}
function oneFirst(f, p) {
  const { base, w, h, front, fine } = f;
  if (w < 3.3) return true;
  if (front) {
    sugar(f, p);
    return true;
  }
  if (base > 64) {
    mechanical(f, p);
    return true;
  }
  const cap = base + h;
  const courtyard = facing(f, 9.5) && w < 50;
  const levels = Math.max(1, Math.round(h / 12.87));
  const step = h / levels;
  const n = Math.max(1, Math.round(w / (courtyard ? 11.33 : 9.16)));
  const pitch = w / n;
  const main = facing(f, 9.5, 1);
  const doors =
    !base &&
    (main && w > 98 && w < 101
      ? 14.26
      : main && w > 60 && w < 62
        ? 46.07
        : main && w > 102
          ? 95.59
          : facing(f, 189.5) && w > 42 && w < 44
            ? 35.36
            : 0);
  if (!base) metalBand(p, w, -5.52, 6.97, 0.48, granite);
  for (let j = 0; j < levels; j++) {
    const top = cap >= 76 && j >= levels - 2;
    const y = step * j;
    if (top) p.box(w / 2, y, 0.14, w, step, 0.34, 0x545c5d);
    const dy = step * 0.667;
    const sill = y + step * 0.177;
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) * pitch;
      if (!j && doors && Math.abs(x - doors) < 8.17) continue;
      const width = pitch * (top ? 0.762 : 0.556);
      const z = top ? 0.42 : 0.21;
      p.glass(x, sill, z, width, dy, 4);
      if (fine) {
        p.box(x, sill - 0.31, z, width + 0.39, 0.29, 0.56, stone);
        p.box(x, sill + dy + 0.14, z, width + 0.43, 0.61, 0.45, top ? iron : 0xa96049);
        p.box(x, sill + 0.57 * dy, z + 0.04, width, 0.146, 0.146, coal);
        if (!f.mobile) {
          for (const s of [-1, 1])
            p.box(x + s * width * 0.18, sill + 0.57 * dy, z + 0.06, 0.091, dy * 0.43, 0.136, coal);
        }
      }
    }
  }
  if (doors) {
    const u = Math.min(doors, w - 5.63);
    const y = ground(f, u);
    p.box(u, y - 0.58, 0.33, 10.35, 11.21, 0.72, 0x403d3b);
    door(f, p, u, 6.96, 8.44, iron, 0.75, y);
    shade(p, u, y + 9.48, 10.43, main ? 3.73 : 5.41, zinc, iron);
  }
  metalBand(p, w, h - 0.44, 0.54, 0.88, cap > 75 ? iron : cream);
  return true;
}

export function drawCanal(f, p) {
  switch (f.row) {
    case 5508:
      return graves(f, p);
    case 5860:
      return canalOffice(f, p);
    case 5983:
      return oneFirst(f, p);
    default:
      return false;
  }
}
