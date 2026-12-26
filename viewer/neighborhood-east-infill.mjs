// Two occupied towers from a period with footprint updates but no matching
// height field or municipal mesh. Fit only the original null-height rows.
// Footprint dimensions and derived heights are in feet, see the study notes.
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
  curtain,
  door,
  facing,
  ground,
  lobby,
  metalBand,
  paving,
  ribbon,
  shade,
  turnPen,
} from "./neighborhood-east-joinery.mjs";

export const infill = {
  17209: site("591-6", "220 Binney · Volpe Center", "glass", 0x506370, 13, 8.79, "civic", {
    height: 51,
    peak: 207,
    sourceHeight: null,
    roof: 0x777974,
  }),
  17973: site("591-3", "290 Binney", "glass", 0x526776, 16, 9.43, "lab", {
    height: 250,
    sourceHeight: null,
    roof: 0x727a78,
  }),
};

const pearl = 0xcdcec7;
const blue = 0x596e7b;
const light = 0xb5bfc4;

function upperVolpe(f, p, study) {
  // The long broad base faces Binney. Set the upper bar a little back on
  // that side, leaving the larger assumed terrace towards Potter.
  const { w, h, fine, mobile } = f;
  const rise = study.peak - h;
  const left = 19.5,
    right = w - 16,
    front = -28,
    back = -133;
  const width = right - left,
    depth = front - back,
    x = (left + right) / 2,
    z = (front + back) / 2;
  const cap = 17.6,
    body = rise - cap;
  p.box(x, h - 0.09, z, width, body + 0.09, depth, blue);
  p.box(x, h + body, z, width - 8, cap - 1.04, depth - 11, 0x8b969b);
  p.box(x, h + rise - 1.04, z, width - 7, 0.85, depth - 9.5, 0x777e7f);
  if (f.dist > (mobile ? 427 : 645)) return;
  // Short returns carry the vertical brise-soleil. Long façades run north
  // and south with horizontal blades on the latter and open north glass.
  for (const [a, b, turn, W, kind] of [
    [left, front, 0, width, "north"],
    [right, front, Math.PI / 2, depth, "west"],
    [right, back, Math.PI, width, "south"],
    [left, back, -Math.PI / 2, depth, "east"],
  ]) {
    const q = turnPen(p, a, h, b, turn);
    const east = kind === "east",
      short = east || kind === "west";
    const dy = body / 10,
      n = Math.round(W / (short ? 5.85 : 6.49));
    const compact = !fine && mobile;
    // One open light per mullion spacing at the edge of the block.
    curtain(f, q, 0, W, 0, body, 10, W / n, {
      frame: short ? nickel : 0x78888e,
      thickness: 0.19,
      kind: 5,
      sill: kind === "south" ? 2.7 : 1.34,
      spandrel: short ? 0x657b88 : 0x627785,
    });
    if (short) {
      for (let i = 0; i <= n; i++) {
        const u = (i * W) / n;
        q.box(u, 0.12, 1.43, 0.21, body - 0.12, 3.08, 0xc4c9c9, 0, east ? 0.14 : -0.14);
        if (fine) q.box(u + (east ? 0.2 : -0.2), 0.03, 2.93, 0.18, body - 0.04, 0.13, white);
      }
    }
    for (let k = 0; k < 10; k++) {
      const y = k * dy + 0.33;
      const south = kind === "south";
      if (south || !compact) q.box(W / 2, y, 0.53, W, 0.35, south ? 2.96 : 1.25, pearl);
      if (south && !compact) q.box(W / 2, y + dy - 2.46, 1.27, W, 0.12, 2.01, light);
    }
    const set = short ? 5.5 : 4,
      d = short ? 4 : 5.5;
    q.box(W / 2, body - 0.67, 0.18, W + 0.22, 0.67, 1.11, light);
    q.box(W / 2, body + 1.25, -d + 0.14, W - set * 2, cap - 4.12, 0.37, 0x747f83);
    if (!compact)
      for (let i = 0; i <= n; i++) {
        q.box(set + ((W - set * 2) * i) / n, body + 1.03, -d + 0.36, 0.17, cap - 3.88, 0.32, light);
      }
    if (fine)
      for (let j = 0; j < 7; j++)
        q.box(W / 2, body + 2.21 + j * 1.73, -d + 0.35, W - set * 2, 0.16, 0.58, nickel);
  }
  // Low perimeter at the roof terrace and a modest photovoltaic field.
  p.box(x, h + 0.01, back - 56, width - 11, 0.08, 99, 0xaaa698);
  if (!mobile || fine)
    for (let i = 0; i < 5; i++) {
      const d = z + (i - 2) * 14.5;
      p.box(x, h + rise - 0.19, d, width * 0.67, 0.132, 10.53, 0x42596a);
      for (let j = -6; j <= 6; j++)
        p.box(x + j * width * 0.048, h + rise - 0.21, d, 0.094, 0.21, 10.45, 0x83909a);
    }
}
function binneyBays(f, p) {
  const { w, fine } = f;
  const start = 54.87,
    step = 32.81,
    end = start + step * 6;
  for (let i = 0; i < 6; i++) {
    const u = start + (i + 0.5) * step,
      y = ground(f, u) - 0.11;
    const width = 24.67;
    p.box(u, y - 0.48, 0.12, step - 0.29, 17.36, 0.47, 0x717e83);
    p.box(u, y, 0.37, width + 0.79, 14.69, 0.44, 0x3e4a52);
    const n = fine ? 4 : 2;
    for (let j = 0; j < n; j++)
      p.glass(u + (j + 0.5 - n * 0.5) * (width / n), y + 0.27, 0.62, width / n - 0.27, 13.46, 4, 0.7);
    for (let j = 0; j < 7; j++) p.box(u, y + j * 2, 0.691, width, 0.155, 0.29, zinc);
    for (let j = 0; j <= n; j++) p.box(u + (j / n - 0.5) * width, y, 0.688, 0.21, 14, 0.276, nickel);
    p.box(u, y + 14, 0.63, width + 0.39, 0.31, 0.91, 0x667177);
    p.box(u, y + 15.04, 0.71, width + 1, 0.26, 1.62, light);
    p.box(u - step / 2 + 0.16, -0.17, 0.43, 0.55, 17.41, 1.17, nickel);
  }
  for (const [a, t] of [
    [0.13, start - 0.42],
    [end + 0.24, w - end - 0.45],
  ])
    curtain(f, p, a, t, 0.24, 17.2, 1, 5.66, { sill: 0.56, kind: 1, frame: iron });
  curtain(f, p, 0, w, 17.61, 33.3, 2, 6.29, { kind: 5, frame: zinc, sill: 1.53, spandrel: blue });
}
function fifthStreet(f, p) {
  // A tall glazed lobby looks onto Fifth. Its transparent jambs break
  // the spacing of the short aluminum blades along the rest of this wall.
  const { w, h, fine } = f;
  const x = w * 0.67,
    width = 68.4,
    left = x - width / 2,
    right = x + width / 2;
  for (const [u, W] of [
    [0, left],
    [right, w - right],
  ]) {
    curtain(f, p, u, W, 0.35, h - 0.63, 3, 6.2, { sill: 1.32, spandrel: blue, kind: 5, frame: nickel });
    const n = Math.round(W / 5.6);
    for (let i = 0; i <= n; i++) p.box(u + (W * i) / n, 0.88, 1.23, 0.239, h - 1.25, 2.69, pearl, 0, 0.132);
  }
  curtain(f, p, left, width, 0.12, h - 0.45, 3, 6.42, { sill: 0.21, kind: 1, frame: 0x647477, depth: 0.19 });
  for (const side of [-1, 1]) {
    const u = x + side * (width / 2 - 0.77);
    p.box(u, 0.12, 1.17, 1.45, h - 0.33, 2.75, pearl);
    if (fine)
      for (let j = 0; j < 4; j++) p.box(u + (j - 1.5) * 0.257, 0.21, 2.57, 0.14, h - 0.49, 0.18, 0xb28354);
  }
  // The pavement source predates the lobby. Fan the plaza from its
  // glass section out to the surveyed curb, clear of Fifth Street.
  p.apron([
    [left - 0.6, 0],
    [right + 0.6, 0],
    [right + 0.6, 14.34],
    [x + 14.7, 31.56],
    [x + 14.7, 58.6],
    [x + 23.6, 67.96],
    [x - 21.11, 67.96],
    [x - 14.7, 59.17],
    [x - 14.7, 34.39],
    [left - 0.6, 14.62],
  ]);
  for (const side of [-1, 1]) {
    const u = x + side * 16.28,
      y = ground(f, u, 42);
    p.box(u, y - 0.62, 44, 2.45, 1.89, 19.85, 0x979184);
    p.box(u, y + 1.27, 44, 2.64, 0.16, 20.07, 0xc0b6a5);
    if (fine) {
      for (let j = -3; j <= 3; j++) p.box(u + j * 0.29, y + 1.41, 44, 0.245, 0.16, 19.96, 0x9e764e);
    }
  }
  lobby(f, p, x, 23.82, 16.73, null, 0x414b52, 0x877056, 0);
  shade(p, x, 14.42, width - 2.26, 9.14, 0x816749, 0xa6adae);
  if (fine) for (let j = -24; j <= 24; j++) p.box(x + j * 1.29, 14.21, 4.39, 0.36, 0.21, 8.57, 0xaf8056);
}
function volpe(f, p, study) {
  if (f.front) upperVolpe(f, p, study);
  if (f.dist > (f.mobile ? 388 : 502)) return true;
  if (f.front) binneyBays(f, p);
  else if (facing(f, 100)) fifthStreet(f, p);
  else {
    const south = facing(f, 190);
    curtain(f, p, 0, f.w, 0, f.h, 3, 5.85, {
      sill: south ? 2.71 : 1.51,
      frame: light,
      fin: south ? 0 : 2.51,
      finEvery: 1,
      finColor: pearl,
      spandrel: blue,
    });
    if (south) for (let i = 1; i < 3; i++) metalBand(p, f.w, 17 * i, 0.39, 3.16, light);
  }
  metalBand(p, f.w, f.h - 0.51, 0.62, 0.97, pearl);
  metalBand(p, f.w, f.h, 0.53, 0.81, 0x6d7673);
  return true;
}

function terracottaTower(f, p) {
  const { w, h, front, fine, dist, mobile } = f;
  if (dist > (mobile ? 409 : 567)) return true;
  const south = facing(f, 185, 55),
    east = facing(f, 107, 25);
  const glazed = front || south;
  const clay = 0xbb906f,
    brass = 0xbc986f;
  const podium = 22.45,
    dy = (h - podium) / 15;
  const n = Math.round(w / 5.44);
  const threshold = front ? w * 0.46 : 0;
  const near = fine && !mobile;
  if (front) {
    const width = 38.81;
    curtain(f, p, 0, threshold - width / 2, 0.38, podium - 0.59, 1, 5.27, { sill: 1, frame: iron, kind: 1 });
    lobby(f, p, threshold, width, podium, "290", 0x595049, 0xa9825d, 9.71);
    curtain(f, p, threshold + width / 2, w - threshold - width / 2, 0.38, podium - 0.59, 1, 5.27, {
      sill: 1,
      frame: iron,
      kind: 1,
    });
    for (const side of [-1, 1]) {
      p.column(threshold + side * 18.68, -0.38, 6.74, 0.52, 12.73, zinc);
      p.box(threshold + side * 20.09, -0.29, 1.22, 1.38, podium, 2.56, 0xc3ae91);
    }
    paving(p, threshold, width + 1.53, 31.13);
  } else {
    curtain(f, p, 0.15, w - 0.3, 0.24, podium - 0.45, 1, 5.1, {
      sill: 0.81,
      frame: iron,
      kind: south ? 1 : 5,
      depth: 0.23,
    });
    const count = Math.round(w / 19.45);
    for (let j = 0; j <= count; j++) p.box((w * j) / count, 0.13, 0.51, 0.83, podium - 0.43, 1.21, 0xb5a48e);
    metalBand(p, w, 12.85, 0.265, 0.91, 0x86796c);
  }
  curtain(f, p, 0, w, podium, h - podium, 15, w / n, {
    sill: glazed ? 1.8 : 3.25,
    frame: 0x736c64,
    kind: 5,
    depth: 0.276,
    spandrel: glazed ? 0x5d717d : clay,
  });
  for (let j = 0; j < 15; j++) {
    const y = podium + j * dy;
    metalBand(p, w, y - 0.33, 0.64, 1.16, glazed ? zinc : brass);
    if (!glazed && fine)
      for (const offset of [0.73, 1.29, 1.85, 2.41, 2.97]) metalBand(p, w, y + offset, 0.103, 0.72, 0xcfac86);
  }
  for (let i = 0; i <= n; i++) {
    const x = (w * i) / n;
    if (i % 2 && !glazed) {
      p.box(x, podium, 0.67, 0.58, h - podium, 1.11, 0xb39c83);
      if (near) p.box(x + 0.29, podium, 0.81, 0.13, h - podium, 1.21, 0xd4c2ae);
    } else if (!i || i === n || i % 4 === 2) {
      p.box(x, podium, 0.74, 0.27, h - podium, 1.46, east ? 0x8c7d69 : nickel);
    }
  }
  if (!glazed) {
    for (const x of [w * 0.205, w * 0.786]) {
      p.box(x, podium, 0.53, 1.44, h - podium, 1.13, clay);
      if (fine) p.box(x + 0.5, podium, 0.92, 0.33, h - podium, 0.86, 0x8b6b54);
    }
  }
  metalBand(p, w, h - 0.81, 0.91, 1.02, 0xa0a7a6);
  return true;
}
export function drawInfill(f, p, study) {
  if (f.row === 17209) return volpe(f, p, study);
  if (f.row === 17973) return terracottaTower(f, p);
  return false;
}
