// Large research buildings at Cambridge Crossing. Keep the broad early
// survey podiums distinct from the inset strips and rooftop equipment.
import {
  site,
  facing,
  interval,
  ground,
  paving,
  lobby,
  metalBand,
  mechanical,
  ribbon,
  curtain,
  shade,
  white,
  sand,
  coal,
  ink,
  iron,
  nickel,
  zinc,
  brass,
} from "./neighborhood-east-joinery.mjs";
const silver = 0xbbc7ca,
  gray = 0x9da8ae;
const stepped = { upper: true, section: true, inset: 68 };
export const crossing = {
  17875: site("378-6", "222 Jacobs Street", "glass", 0x607780, 9, 188.27, "lab", {
    ...stepped,
    frontWidth: 35.9,
  }),
  17132: site("378-5", "350 Water Street", "glass", 0x7293a6, 12, 211.7, "lab", {
    ...stepped,
    groundInset: 68,
    frontWidth: 102.8,
  }),
  17133: site("378-12", "450 Water Street", "glass", 0x71828a, 9, 221.45, "office", {
    ...stepped,
    groundInset: 68,
    frontWidth: 77.13,
  }),
  17874: site("378-14", "441 Morgan Avenue", "glass", 0x445359, 10, 7.56, "lab", {
    ...stepped,
    morganEntry: true,
    frontWidth: 36,
  }),
};

function jacobs(f, p) {
  const { w, h, fine, mobile, base, front } = f;
  if (base > 144) {
    if (w > 31 && h > 10) mechanical(f, p, 0x919999, 0x737c7f);
    return;
  }
  if (w < 4.81 || h < 8.4) return;
  const level = base ? 0 : 21.6;
  const end = Math.min(151.2 - base, h);
  if (!base) {
    if (front) {
      // Tall opening in the center seam, with the narrow ribbed
      // silver wall rising directly over the entry.
      lobby(f, p, 17.18, 30.64, 20.45, "222", coal, nickel, 9);
      paving(p, 17.18, 32.2, 22.5);
      p.box(w / 2, level, 0.19, w - 0.36, h - level - 0.34, 0.55, 0x7e8f94);
      const n = fine && !mobile ? 74 : 22;
      for (let i = 0; i < n; i++) p.box(w / 2, level + ((h - level) * i) / n, 0.57, w, 0.26, 0.61, silver);
      for (const i of [-1, 1]) p.box(w / 2 + i * (w / 2 - 0.37), 0.22, 0.67, 0.83, h - 0.23, 1.49, nickel);
      return;
    }
    const n = interval(w, 25.3, 10.86);
    curtain(f, p, 0.28, w - 0.56, 0, 20.39, 1, 5.62, { kind: 1, frame: iron, extra: true, sill: 0.71 });
    for (let i = 1; i < n; i++) p.box((w * i) / n, 0, 0.94, 1.88, 21.6, 2.35, 0x9b7054);
    metalBand(p, w, 20.26, 1.19, 1.34, coal);
  }
  const n = base ? 7 : end < 50 ? 1 : 8;
  if (end - level > 4) {
    const step = (end - level) / n;
    curtain(f, p, 0.06, w - 0.12, level, end - level, n, fine && !mobile ? 5.47 : 10.74, {
      kind: 5,
      sill: 1.24,
      spandrel: gray,
      frame: iron,
      extra: fine,
    });
    for (let i = 0; i < n; i++) {
      const y = level + (i + 0.8) * step;
      if (fine) metalBand(p, w, y, 0.192, 0.43, zinc);
      metalBand(p, w, y + 0.24, 0.21, 0.81, silver);
    }
  }
  if (h - end > 1.8) {
    p.box(w / 2, end, 0.137, w, h - end, 0.34, gray);
    const n = interval(w, 8.45, 4.29);
    if (fine) for (let i = 1; i < n; i++) p.box((w * i) / n, end, 0.25, 0.21, h - end, 0.37, nickel);
  }
}

function water(f, p, office) {
  const { w, h, fine, front, mobile, base } = f;
  if (w < 6.18) return;
  const top = office ? 161 : 198.55;
  if (base > top - 4) {
    if (w > 70 && h > 12) mechanical(f, p, zinc);
    return;
  }
  const plaza = h < 62;
  const level = base ? 0 : office ? 21.51 : 26.12;
  const end = Math.min(top, h);
  if (!base) {
    if (front) {
      // These two address cues are at the corners facing the common
      // walk. The civic points here are well inside the building.
      const x = office ? 30.5 : 51;
      const levelWidth = office ? 25.38 : 31.2;
      lobby(f, p, x, levelWidth, level - 0.51, office ? "450" : "350", iron, white, 7.61);
      for (const [a, b] of [
        [0.45, x - levelWidth / 2 - 0.43],
        [x + levelWidth / 2 + 0.43, w - 0.45],
      ]) {
        curtain(f, p, a, b - a, 0.3, level - 0.77, 1, 5.21, { kind: 1, frame: iron });
      }
      if (office) paving(p, x, 19.17, 34.15);
    } else {
      curtain(f, p, 0.26, w - 0.52, 0.38, level - 0.93, 1, 5.83, { frame: coal, kind: 1, sill: 0.45 });
      if (!office && plaza) {
        const n = interval(w, 32, 19);
        for (let i = 0; i <= n; i++) if (n) p.box((w * i) / n, 0, 0.81, 2.44, level, 1.91, silver);
      }
    }
  }
  const rise = end - level;
  if (rise < 4) return;
  if (!office && plaza) {
    curtain(f, p, 0.26, w - 0.52, level, rise - 1.86, 1, 6.7, { sill: 2.8, frame: iron, spandrel: gray });
    metalBand(p, w, h - 2.13, 2.13, 1.38, silver);
    return;
  }
  const floors = office ? Math.max(1, Math.round(rise / 17.46)) : 11;
  const unit = rise / floors;
  if (floors > 2) {
    curtain(f, p, 0.16, w - 0.32, level, rise, floors, fine && !mobile ? 5.36 : 10.63, {
      sill: office ? 1.7 : 2.45,
      spandrel: office ? iron : 0x8399a3,
      pier: !office && facing(f, 206) && h > 185 && w > 158 ? [0.708 * w, 14.7] : null,
      kind: 5,
      frame: zinc,
      extra: fine,
    });
  } else ribbon(f, p, w / 2, level + 0.4, w - 0.41, rise - 1.4, Math.round(w / 6), 5, zinc);
  if (office) {
    // Full-height light blades stand proud of the darker office glass.
    const n = interval(w, 5.39, 3.5);
    for (let j = 0; j <= n; j++) {
      const x = (w * j) / n;
      p.box(x, level, 0.82, 0.68, rise, 1.38, silver);
      if (fine && !mobile) p.box(x, level, 1.56, 0.41, rise, 0.22, white);
    }
  } else {
    for (let j = 0; j < floors; j++) {
      const y = level + (j + 0.83) * unit;
      metalBand(p, w, y, 0.26, 1.19, silver);
      if (fine && !mobile) metalBand(p, w, y + 0.69, 0.21, 0.55, iron);
    }
    if (facing(f, 206) && h > 185 && w > 158) {
      const x = 0.708 * w;
      p.box(x, level, 0.62, 14.7, rise, 1.49, 0x8299a2);
      for (let i = 0; i < 3; i++) {
        const u = level + (floors - 0.86 - i) * unit;
        p.box(x, u, 1.48, 4.21, 7.71, 0.32, 0x946f56);
        if (fine) for (let k = 0; k < 8; k++) p.box(x, u + k * 0.87, 1.71, 4.33, 0.22, 0.23, 0xa98463);
      }
    }
  }
  if (h - end > 3) {
    p.box(w / 2, end, 0.27, w, h - end, 0.62, office ? gray : 0xd0cebf);
    metalBand(p, w, h - 1.44, 0.86, 1.22, silver);
    if (fine)
      for (let k = 0; k < 4; k++) metalBand(p, w, end + (h - end) * (0.15 + 0.21 * k), 0.31, 0.78, 0xaeb2ab);
  }
}

const clay = 0x99523c,
  weathered = 0x723c31;
function morgan(f, p) {
  const { w, h, base, fine, mobile } = f;
  if (base > 164) {
    if (w > 33) mechanical(f, p, weathered);
    return;
  }
  if (w < 6 || h < 8) return;
  const groundFloor = base ? 0 : 17.74;
  const park = facing(f, 10, 41) || facing(f, 302, 8);
  const high = Math.min(h, 177 - base);
  const end = high - groundFloor;
  if (!base) {
    if (f.front) {
      const x = 13.61;
      lobby(f, p, x, 25.28, 16.71, "441", iron, clay, 6.75);
      paving(p, x, 25.69, 18.9);
      // The broad copper-colored reveal frames a louvered upper wall.
      const warm = 0xb46339;
      p.box(x, 16.89, 0.26, 24.81, 19.78, 0.63, 0x674333);
      for (let j = 0; j < 12; j++) p.box(x, 17.23 + j * 1.61, 0.95, 24.22, 0.44, 1.48, warm);
      p.box(x, 36.16, 1.07, 26.42, 1.7, 2.44, warm);
      for (const i of [-1, 1]) p.box(x + 12.65 * i, 0, 0.89, 1.3, 37.72, 2.22, warm);
      p.box(w - 4.32, 1.25, 0.42, 6.85, 15.89, 0.91, coal);
      p.sign(w - 4.32, 11.31, 0.909, 4.72, 2.47, "441", null, white);
      p.sign(w - 4.32, 10.15, 0.909, 5.28, 1.01, "MORGAN", null, white);
      if (h > 40)
        curtain(f, p, 0.16, w - 0.32, 38.17, h - 38.9, 2, 5.03, {
          sill: 1.47,
          frame: clay,
          spandrel: weathered,
        });
      return;
    }
    curtain(f, p, 0.17, w - 0.34, 0.18, 16.91, 1, 5.39, { frame: coal, kind: 1, sill: 0.36 });
    metalBand(p, w, 16.71, 1.02, 1.84, weathered);
  }
  if (end < 4) return;
  const count = Math.max(1, Math.round(end / 17.3));
  curtain(f, p, 0.24, w - 0.48, groundFloor, end, count, fine && !mobile ? 5.18 : 10.19, {
    sill: park ? 1.16 : 2.14,
    spandrel: park ? 0x666e72 : weathered,
    frame: coal,
  });
  const n = interval(w, 5.12, 3.78);
  for (let i = 0; i <= n; i++) {
    const x = (i * w) / n;
    const heading = (i % 2 ? 1 : -1) * (park ? 0.37 : 0.21);
    const color = park ? (i % 3 ? nickel : 0xa9a9a1) : clay;
    p.box(x, groundFloor, 0.82, park ? 0.66 : 1.24, end, 1.65, color, 0, heading);
    if (fine && i % 3 === 1 && !mobile) p.box(x, groundFloor, 1.64, 0.13, end, 0.19, iron);
  }
  metalBand(p, w, high - 0.42, 0.42, 0.91, iron);
  if (h - high > 2.41) {
    p.box(w / 2, high, 0.16, w, h - high, 0.47, park ? iron : weathered);
    for (let i = 0; i < n; i++)
      p.box(((i + 0.5) * w) / n, high, 0.68, 0.63, h - high, 1.38, park ? nickel : clay);
  }
}
export function drawCrossing(f, p) {
  if (f.row === 17875) jacobs(f, p);
  else if (f.row === 17874) morgan(f, p);
  else water(f, p, f.row === 17133);
  return true;
}
