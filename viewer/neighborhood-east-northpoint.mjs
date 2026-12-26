// Earhart and Glassworks. Visible façades of the taller residences
// repeat up the smaller supported upper planes as the floor plates step.
import {
  site,
  facing,
  interval,
  ground,
  paving,
  lobby,
  door,
  shade,
  metalBand,
  mechanical,
  ribbon,
  curtain,
  white,
  sand,
  coal,
  ink,
  iron,
  nickel,
  granite,
  zinc,
} from "./neighborhood-east-joinery.mjs";
const stepped = { upper: true, section: true, inset: 58 };
export const northpoint = {
  6572: site("378-1", "Twenty|20", "metal", 0xdedfd9, 20, 301.7, "residential", {
    ...stepped,
    frontWidth: 35.7,
  }),
  6188: site("378-10", "Tango · 2 Earhart", "metal", 0xa99b8d, 12, 286, "residential", {
    ...stepped,
    frontWidth: 121.7,
  }),
  6308: site("378-9", "Sierra · 1 Earhart", "metal", 0xc5b8a9, 7, 106, "residential", {
    ...stepped,
    frontWidth: 105.4,
  }),
  6064: site("378-3", "AVA North Point · Glassworks", "brick", 0x725244, 6, 16.1, "residential", {
    frontWidth: 54.27,
  }),
  5966: site("378-2", "AVA North Point · Leighton", "brick", 0x7c5f52, 6, 124.4, "residential", {
    frontWidth: 22.35,
  }),
  5887: site("378-4", "Maple Leaf Building", "concrete", 0xcac5b9, 6, 214.4, "residential", {
    frontWidth: 203.2,
  }),
  5784: site("378-11", "Elevate · 1 Leighton", "stone", 0xc5bba6, 22, 304.5, "residential", {
    ...stepped,
    frontWidth: 50.94,
  }),
  5964: site("460-1", "Regatta Riverview", "brick", 0x957562, 24, 125.6, "residential", {
    ...stepped,
    groundInset: 26,
    frontWidth: 25.04,
    frontX: 10953,
    frontY: -2817,
  }),
};

function twenty(f, p) {
  const { w, h, base, front, fine, mobile } = f;
  if (w < 7) return;
  if (base > 207) {
    if (w > 46) mechanical(f, p, white, iron);
    return;
  }
  const levels = Math.max(1, Math.round((h - (base ? 0 : 14)) / 11.87));
  const y0 = base ? 0 : 14.4;
  const step = (h - y0) / levels;
  if (!base) {
    if (front) {
      lobby(f, p, 9.68, 18.18, 13.67, "20", coal, white, 7.39);
      lobby(f, p, 28.34, 13.62, 13.67, "10", coal, white, 3.6);
      paving(p, w / 2, w - 0.17, 23.46);
    } else if (facing(f, 302) && w > 69 && w < 73) {
      lobby(f, p, 38.2, 20, 13.92, "40", coal, white, 4.8);
      for (const [x, width] of [
        [14, 27.4],
        [59.48, 21.46],
      ])
        ribbon(f, p, x, 0.88, width, 11.87, 4, 1, coal);
    } else curtain(f, p, 0.16, w - 0.32, 0.1, 13.47, 1, 5.16, { frame: iron, sill: 0.77, kind: 1 });
  }
  const glazed = w < 47;
  if (glazed) {
    curtain(f, p, 0.06, w - 0.12, y0, h - y0 - 0.84, levels, fine && !mobile ? 4.53 : 7.74, {
      kind: 5,
      spandrel: 0x5b737c,
      frame: iron,
      sill: step > 0.3 ? 2.14 : 1.31,
    });
  } else {
    const n = interval(w, 29.2, 12.86);
    for (let j = 0; j < levels; j++) {
      const y = y0 + j * step + 2.06;
      const start = (j + Math.round(base / 11.87)) % 2 ? -0.5 : 0;
      for (let i = 0; i < n + 1; i++) {
        const a = Math.max(0, (w * (i + start)) / n) + 1.15;
        const b = Math.min(w, (w * (i + 1 + start)) / n) - 1.15;
        if (b - a < 3.04) continue;
        const width = b - a;
        ribbon(
          f,
          p,
          (a + b) / 2,
          y,
          width,
          step - 4.03,
          fine && !mobile ? Math.ceil(width / 5.47) : 2,
          1,
          iron,
        );
      }
    }
  }
  metalBand(p, w, h - 0.67, 0.66, 0.81, white);
  if (front) {
    metalBand(p, w, h - 16.92, 13.61, 0.69, coal);
    if (fine) for (let k = 0; k < 14; k++) metalBand(p, w, h - 16.41 + k * 0.9, 0.24, 1.08, iron);
    metalBand(p, w, h - 2.49, 2.31, 5.48, white);
  }
}

function earhart(f, p, tango) {
  const { w, h, base, fine, mobile } = f;
  if (w < 6.5) return;
  if (base > 110) {
    if (w > 42) mechanical(f, p, zinc);
    return;
  }
  const y0 = base ? 0 : 14.43;
  const step = h - y0;
  const rows = Math.max(1, Math.round(step / 11.59));
  const bands = Math.ceil(rows / 2),
    dy = (h - y0 - 1.13) / bands;
  const n = interval(w, tango ? 12.7 : 15.24, 7.88),
    pitch = w / n;
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * pitch;
    const pane = pitch * (i % 3 === 0 ? 0.79 : 0.64);
    if (i % 4 === 1) p.box(x, y0, 0.13, pitch, h - y0, 0.28, tango ? 0xd2cbc0 : 0xa98e79);
    for (let k = 0; k < bands; k++) {
      const y = y0 + k * dy + 1.17;
      const height = dy - 2.57;
      const z = i % 4 === 1 ? 0.42 : 0.23;
      if (fine && !mobile) ribbon(f, p, x, y, pane, height, 2, 5, 0x758788, z);
      else if (height > 0.58) p.glass(x, y, z, pane, height, 5);
      if (height > 6) {
        p.box(x, y + height * 0.54, z + 0.04, pane, 0.24, 0.29, iron);
        if (fine && !mobile) p.box(x, y + height * 0.24, z + 0.05, pane, 0.136, 0.26, nickel);
      }
    }
    if (!base && (!f.front || Math.abs(x - (tango ? 46.3 : 56.8)) > pitch / 2 + 12.7))
      ribbon(f, p, x, 1.62, pane, 11.64, 2, 1, iron, 0.24);
  }
  metalBand(p, w, h - 0.58, 0.58, 0.83, nickel);
  if (f.front) {
    const x = tango ? 46.3 : 56.8,
      y = ground(f, x);
    p.box(x, y, 0.08, 24, 14.46, 0.24, 0x524948);
    p.box(x, y - 0.39, 2.21, 23.91, 2.61, 4.61, 0x8b7c71);
    for (let i = 0; i < 4; i++) p.box(x, y - 0.31, 5.03 + i * 1.21, 10.31, 2.13 - i * 0.48, 1.36, granite);
    door(f, p, x, 8.18, 8.86, zinc, 0.61, y + 2.14);
    p.sign(x, y + 11.45, 0.61, 2.41, 1.72, tango ? "2" : "1", null, white);
    for (const s of [-1, 1]) {
      const u = x + 11.5 * s;
      p.box(u, y, 1.01, 1.59, 13.76, 2.12, zinc);
      for (const v of [2.77, 3.49, 4.24]) p.box(x + 8.6 * s, y + v, 4.37, 6.26, 0.12, 0.14, nickel);
      for (let i = 0; i < 4; i++) p.box(x + (5.61 + 1.91 * i) * s, y + 2.21, 4.37, 0.09, 2.12, 0.14, nickel);
    }
    shade(p, x, y + 13.62, 24.74, 4.35, iron, zinc);
    paving(p, x, 25.15, tango ? 8.38 : 19.34);
  }
}

function ava(f, p, glassworks) {
  const { w, h, fine, base } = f;
  if (w < 4.43 || h < 19 || base > 3) return;
  const bay = w > 8.94 && w < 11.86 && h < 69;
  const y0 = 25.82;
  metalBand(p, w, -0.53, 15.38, 0.35, 0xcfc4b5);
  metalBand(p, w, 14.84, 10.91, 0.43, 0xb5b6ad);
  const address =
    glassworks && facing(f, 16) && w > 29 && w < 31 ? "3" : f.front ? (glassworks ? "5" : "2") : null;
  if (address) {
    const x = address === "3" ? 11.1 : address === "5" ? 27.15 : 8.7;
    lobby(f, p, x, 15.36, 13.43, address, coal, nickel, 4.1);
    paving(p, x, 16.55, address === "5" ? 18.09 : address === "3" ? 13.6 : 12.31);
    for (const [a, b] of [
      [0.58, x - 8.17],
      [x + 8.17, w - 0.58],
    ])
      if (b - a > 2) ribbon(f, p, (a + b) / 2, 1.4, b - a, 11.48, Math.round((b - a) / 5), 1, coal, 0.43);
  } else if (glassworks && facing(f, 16) && w > 31 && w < 35) {
    for (const i of [1, 2]) {
      const x = (w * i) / 3;
      p.box(x, 0.51, 0.35, 8.44, 10.5, 0.45, iron);
      for (let j = 0; j < 7; j++) p.box(x, 0.72 + j * 1.44, 0.56, 7.81, 1.29, 0.18, nickel);
    }
  } else ribbon(f, p, w / 2, 1.36, w - 0.89, 11.79, Math.round(w / 5.1), 1, iron, 0.397);
  const n = interval(w, 10.87, 4.28),
    dx = w / n;
  const levels = h > 65 ? 4 : 3;
  const rise = (h - y0 - 0.5) / levels;
  for (let i = 0; i < n; i++) {
    const x = dx * (i + 0.5);
    const project = bay || (w > 44 && i % 5 === 1);
    if (project) {
      const t = bay ? 0.54 : 1.16;
      p.box(x, y0, t / 2, dx - 0.12, h - y0, t + 0.15, nickel);
      curtain(f, p, x - dx * 0.5 + 0.26, dx - 0.52, y0, h - y0 - 0.51, levels, 4.75, {
        depth: t + 0.19,
        kind: 1,
        sill: 1.8,
        spandrel: 0xc5ccca,
        frame: zinc,
      });
    } else
      for (let j = 0; j < levels; j++) {
        const width = dx * (i % 3 === 1 ? 0.41 : 0.58);
        const y = y0 + rise * j + 1.43;
        p.glass(x, y, 0.24, width, rise - 3.27, 2);
        if (fine) {
          p.box(x, y + 0.81, 0.27, width, 0.16, 0.24, iron);
          p.box(x, y - 0.19, 0.23, width + 0.24, 0.21, 0.53, nickel);
        }
      }
    p.glass(x, 16.82, 0.51, dx * 0.6, 6.91, 5);
  }
  metalBand(p, w, h - 0.52, 0.52, 0.69, zinc);
}

function maple(f, p) {
  const { w, h, fine, mobile } = f;
  if (w < 8 || h < 24) return;
  const n = interval(w, w > 120 ? 15.75 : 13.04, 8.47);
  const step = w / n,
    dy = (h - 1.42) / 6;
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * step;
    const dark = i % 4 === 0 || i % 4 === 2;
    const width = step * (dark ? 0.91 : 0.75);
    if (dark) p.box(x, 0.96, 0.24, width + 1.03, h - 1.78, 0.55, iron);
    for (let j = 0; j < 6; j++) {
      if (f.front && j < 2 && Math.abs(x - 91.3) < step / 2 + 10) continue;
      const y = j * dy + 1.85;
      const z = dark ? 0.61 : 0.234;
      if (fine && !mobile) ribbon(f, p, x, y, width, dy - 3.08, 4, 1, iron, z);
      else p.glass(x, y, z, width, dy - 3.08, 1);
      if (fine) {
        p.box(x, y + dy * 0.48, z + 0.11, width, 0.162, 0.27, coal);
        if (dark) p.box(x, y + dy * 0.23, z + 0.075, width, 0.137, 0.24, coal);
      }
    }
  }
  metalBand(p, w, h - 0.84, 0.85, 1.34, sand);
  if (f.front) {
    p.box(91.3, 0.74, 0.25, 20.43, 22.63, 0.59, coal);
    door(f, p, 91.3, 7.23, 9.34, iron, 0.77);
    for (const s of [-1, 1]) p.box(91.3 + 8.45 * s, 0.74, 1.26, 1.09, 19.5, 2.73, ink);
    shade(p, 91.3, 10.73, 21.39, 5.23, iron, coal);
    p.sign(91.3, 13.39, 0.58, 11.51, 1.46, "10 GLASSWORKS", null, white);
    for (let j = 0; j < 5; j++) {
      const x = 4.28;
      p.box(x, 10 + j * 1.81, 1.16, 2.92, 1.88, 2.61, coal);
      p.sign(x, 10.3 + j * 1.81, 2.48, 1.16, 1.19, "STFOL"[j], null, white);
    }
    paving(p, 91.3, 19.88, 10.94);
  }
}

function residences(f, p, regatta) {
  const { w, h, fine, mobile, base } = f;
  if (w < 5) return;
  if (f.front && regatta) {
    lobby(f, p, w / 2, w - 0.43, 14.23, null, iron, nickel, 0);
    shade(p, w / 2, 11.21, w + 0.17, 5.36, zinc, 0x86999c);
    p.box(w / 2, 11.12, 5.17, w, 2.59, 0.61, zinc);
    p.sign(w / 2, 11.77, 5.518, 17.8, 1.29, "REGATTA RIVERVIEW", null, white);
    for (const x of [2.22, w - 2.22]) p.box(x, 13, 2.81, 5.67, 0.113, 0.154, iron, 0.54, Math.PI / 2);
    paving(p, w / 2, w - 0.43, 13.3);
    return;
  }
  if (base > 194) {
    if (w > 17) mechanical(f, p, sand, iron);
    return;
  }
  if (h < 35) {
    if (regatta && base > 14 && w > 76) {
      ribbon(f, p, w / 2, 0.34, w - 1.08, h - 1.95, Math.round(w / 3.55), 5, white);
      for (let j = 1; j < 4; j++) metalBand(p, w, (h * j) / 4, 0.16, 0.53, white);
      metalBand(p, w, h - 1.44, 1.43, 0.86, 0x987964);
    } else if (!base) {
      const n = interval(w, 25.73, 9.14);
      for (let i = 0; i < n; i++) {
        const u = (w * (i + 0.5)) / n;
        const width = (w / n) * 0.87;
        ribbon(f, p, u, 0.89, width, h - 3.77, Math.ceil(width / 4), 1, nickel);
        if (fine)
          for (let k = 1; k < 4; k++) p.box(u, h * (0.38 + k * 0.12), 0.26, width, 0.135, 0.22, nickel);
      }
      metalBand(p, w, h - 1.1, 1, 0.83, sand);
    }
    return;
  }
  const y0 = base ? 0 : 13.56;
  if (!base) {
    if (f.front) {
      lobby(f, p, 22.91, 22.34, 12.94, "1", iron, zinc, 9.1);
      paving(p, 22.91, 29, 24.6);
      for (const [a, b] of [
        [0.27, 11.3],
        [34.53, w - 0.26],
      ])
        ribbon(f, p, (a + b) / 2, 0.93, b - a, 10.76, 3, 1, coal);
    } else curtain(f, p, 0.3, w - 0.6, 0.31, 12.96, 1, 5.44, { kind: 1, sill: 0.53, frame: iron });
  }
  const n = Math.max(1, interval(w, regatta ? 13.29 : 12.16, 6.41));
  const pane = w / n;
  const rows = Math.max(1, Math.round((h - y0) / (regatta ? 9.18 : 11.13)));
  const dy = (h - y0 - 0.92) / rows;
  const simple = !fine || mobile;
  const wide = regatta ? w > 24 : w > 46;
  for (let i = 0; i < n; i++) {
    const x = pane * (i + 0.5),
      span = pane * (wide ? 0.79 : 0.65);
    const glazed = !regatta && i % 4 === 1;
    if (glazed) p.box(x, y0, 0.16, pane - 0.53, h - y0 - 0.91, 0.49, 0x657680);
    for (let j = 0; j < rows; j++) {
      const y = y0 + j * dy + (regatta ? 1.46 : 1.85);
      const z = glazed ? 0.53 : 0.196;
      const wh = dy - (regatta ? 2.76 : 3.33);
      p.glass(x, y, z, span, wh, regatta ? 1 : 5);
      if (!simple && j < 11) {
        p.box(x, y, z + 0.031, 0.18, wh, 0.21, nickel);
        if (i % 2 === 0) p.box(x, y + 0.57 * wh, z + 0.035, span, 0.151, 0.19, nickel);
      }
    }
  }
  if (regatta) {
    for (let j = 1; j < rows; j++) metalBand(p, w, y0 + j * dy, 0.62, 0.79, sand);
  } else {
    for (let i = 0; i <= n; i++) p.box(pane * i, y0, 0.58, 0.61, h - y0, 1.27, i % 4 === 1 ? white : sand);
  }
  metalBand(p, w, h - 0.74, 0.73, 0.93, white);
}

export function drawNorthpoint(f, p) {
  switch (f.row) {
    case 6572:
      twenty(f, p);
      break;
    case 6188:
    case 6308:
      earhart(f, p, f.row === 6188);
      break;
    case 6064:
    case 5966:
      ava(f, p, f.row === 6064);
      break;
    case 5887:
      maple(f, p);
      break;
    default:
      residences(f, p, f.row === 5964);
  }
  return true;
}
