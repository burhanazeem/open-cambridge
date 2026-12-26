// Romanesque openings at 99 and 130 Prospect. The long sashes at
// 130 span the two levels above the lower string course.
import { arched, archTrim, roundHead, disk, rail } from "./district-stonework.mjs";
import { sash, cornice } from "./district-frontage.mjs";
import { flight } from "./neighborhood-chapel.mjs";
import { doorway } from "./neighborhood-market.mjs";
import { pivot } from "./neighborhood-joinery.mjs";

const stone = 0xb9b1a0,
  cream = 0xe4dace,
  iron = 0x28262a,
  brick = 0x864332,
  dark = 0x63382d;

function roundWindow(f, p, x, y, w, spring, trim, style) {
  const r = w / 2,
    shutter = style === "louvers",
    office = style === "office";
  const inner = office ? 0x667575 : 0x393846;
  arched(p, x, spring, 0.122, r, r, y, shutter ? iron : inner);
  archTrim(p, x, spring, 0.248, r, r, 0.44, trim);
  if (f.fine) roundHead(p, x, spring, 0.265, r + 0.45, r + 0.45, 0.49, dark, brick, 13);
  for (const s of [-1, 1]) p.box(x + s * (r + 0.216), y, 0.197, 0.43, spring - y, 0.32, trim);
  p.box(x, y - 0.341, 0.278, w + 1.32, 0.387, 0.73, stone);
  if (shutter) {
    const n = f.fine ? 13 : 7;
    for (let i = 1; i < n; i++)
      p.box(x, y - 0.21 + (i * (spring - y)) / n, 0.226, w - 0.08, 0.331, 0.49, 0x58443b);
    return;
  }
  const divider = y + (spring - y) * 0.591;
  for (const [bottom, top] of [
    [y, divider],
    [divider, spring],
  ]) {
    p.glass(x, bottom + 0.15, 0.164, w - 0.29, top - bottom - 0.23, office ? 1 : 4);
    p.box(x, top - 0.07, 0.201, w, 0.19, 0.26, iron);
    if (!f.fine) continue;
    if (!office) p.box(x, (top + bottom) / 2, 0.248, w, 0.103, 0.19, iron);
    for (const s of [-1, 0, 1]) {
      const u = x + s * w * 0.262;
      p.box(u, bottom + 0.04, 0.193, 0.147, top - bottom - 0.04, 0.213, iron);
    }
  }
  if (f.fine) {
    for (const j of [1, 2, 3, 4, 5]) {
      const a = (Math.PI * j) / 6;
      rail(p, x, spring, x + r * Math.cos(a), spring + r * Math.sin(a), 0.214, 0.097, 0.142, iron);
    }
    archTrim(p, x, spring, 0.201, r - 0.154, r - 0.154, 0.179, iron);
  }
}

function offices(f, p) {
  const { w, h } = f,
    x = w / 2;
  if (w < 28) return false;
  for (const y of [6.91, 19.11]) {
    p.box(x, y, 0.146, w, 0.63, 0.45, stone);
    p.box(x, y - 0.27, 0.19, w, 0.27, 0.53, dark);
  }
  p.box(x, h - 4.48, 0.17, w, 0.71, 0.63, dark);
  p.box(x, h - 3.87, 0.195, w, 0.42, 0.76, brick);
  cornice(f, p, dark, 1.14);
  const n = Math.round(w / 11.76),
    dx = (w - 8.4) / n;
  for (let j = 0; j < n; j++) {
    const a = 4.2 + (j + 0.5) * dx;
    roundWindow(f, p, a, 21.21, 5.66, 37.21, 0x774432, "office");
    if (f.fine) {
      p.form(
        [
          [a - 0.51, 40.17],
          [a + 0.51, 40.17],
          [a + 0.85, 41.86],
          [a - 0.85, 41.86],
        ],
        0.482,
        stone,
      );
      p.box(a, 20.18, 0.168, 7.82, 0.32, 0.56, brick);
    }
    sash(f, p, a, 10.28, 3.83, 6.47, iron, stone, 1);
    if (f.front && j === n - 3) {
      const rise = f.rise?.(a, 1) ?? 0;
      doorway(f, pivot(p, a, 0, 0, rise), 0, 5.08, 6.72, iron, cream);
      p.box(a, 7.46, 0.571, 6.47, 1.24, 1.18, iron);
      p.sign(a, 7.53, 1.202, 4.96, 1.08, "130", null, cream);
    } else {
      p.glass(a, 1.81, 0.13, 2.9, 3.87, 1);
      if (f.fine) {
        p.box(a, 1.51, 0.139, 3.31, 0.311, 0.481, stone);
        for (const i of [-1, 0, 1]) p.box(a + i * 0.81, 1.82, 0.187, 0.086, 3.83, 0.108, iron);
      }
    }
  }
  return true;
}

function tower(f, p) {
  const { w, base, h } = f,
    x = w / 2;
  // The bell openings continue around the corner. The lower side is
  // narrower in the model where the turret and sanctuary join the tower.
  const short = f.bearing > 202 && f.bearing < 213;
  const wide = f.bearing < 36;
  const start = short ? w - 25.18 : 0;
  const span = short || wide ? 25.18 : w,
    a = start + span / 2;
  const q = pivot(p, 0, 0, 0, -base);
  if (w >= 11) {
    for (const d of [-3.42, 3.42]) roundWindow(f, q, a + d, 57.32, 4.81, 69.33, dark, "louvers");
    for (let i = 0; i < 6; i++) {
      const u = start + 2.6 + i * 3.984;
      archTrim(q, u, 71.49, 0.23, 1.72, 2.26, 0.341, 0x70382d);
      q.box(u, 76.1, 0.55, 1.34, 1.62, 1.63, cream);
      if (f.fine) q.box(u, 75.77, 0.32, 0.911, 0.88, 0.851, stone);
    }
    q.box(a, 77.64, 0.52, span, 0.76, 1.92, 0x48362f);
    q.box(a, 55.41, 0.226, span, 0.69, 0.84, dark);
    q.box(a, 56.06, 0.38, span, 0.21, 1.17, stone);
  }
  if (base) return;
  if (w > 16) {
    roundWindow(f, p, a, 19.68, 7.07, 35.65, dark, "church");
    archTrim(p, a, 35.65, 0.3, 5.21, 5.37, 0.79, dark);
    disk(p, a, 48.56, 0.217, 2.34, dark);
    disk(p, a, 48.56, 0.24, 1.77, 0x414350);
    if (f.fine) {
      for (let i = 0; i < 4; i++) {
        const u = (Math.PI * i) / 4,
          b = 1.66 * Math.cos(u),
          c = 1.66 * Math.sin(u);
        rail(p, a - b, 48.56 - c, a + b, 48.56 + c, 0.269, 0.094, 0.164, iron);
      }
      for (const j of [-1, 1]) p.box(a + j * 5.6, 19.2, 0.219, 0.79, 16.65, 0.49, brick);
    }
    for (const j of [-1, 1]) p.box(a + j * 9.21, 35.66, 0.179, 6.71, 0.44, 0.64, dark);
  }
  for (const y of [3.45, 8.6, 17.61]) p.box(x, y, 0.21, w, 0.39, 0.72, dark);
  p.box(x, 18.51, 0.49, w, 0.49, 1.32, stone);
  if (f.fine) for (let u = 0.44; u < w; u += 1.591) p.box(u, 17.11, 0.461, 0.714, 1.03, 0.97, 0x934a38);
  if (!f.front) {
    if (w > 11) roundWindow(f, p, w * 0.5, 1.99, 3.83, 8.89, dark, "church");
    return;
  }
  // Porch face. Three concentric rings of pale stone and narrow
  // colonnettes set the timber doors into a deep shaded reveal.
  const spring = 8.71;
  arched(p, x, spring, 0.689, 7.7, 7.7, 1.29, 0x482e2a);
  arched(p, x, spring, 0.715, 4.07, 4.07, 1.25, 0x73412b);
  for (const s of [-1, 1]) {
    p.box(x + s * 1.99, 1.39, 0.755, 3.86, 7.84, 0.067, 0x70402a);
    for (let k = 0; k < 3; k++) {
      const r = 4.39 + k * 1.13;
      if (s < 0) archTrim(p, x, spring, 1.01 + k * 0.243, r, r, 0.77, [stone, 0x8f8877, cream][k]);
      const a = x + s * (r + 0.39);
      p.column(a, 1.25, 0.979 + k * 0.27, 0.617, 7.55, 0x61504a);
      p.box(a, 8.31, 1.094 + k * 0.27, 1.112, 0.73, 1.11, cream);
      p.box(a, 1.17, 0.94 + k * 0.27, 1.144, 1.152, 1.11, stone);
      if (f.fine) p.box(x + s * (1.62 + k * 0.72), 1.61, 0.804, 0.074, 7.22, 0.055, dark);
    }
    p.box(x + s * 0.61, 4.1, 0.895, 0.146, 1.37, 0.119, 0xd6aa6c);
  }
  p.box(x, 1.24, 0.781, 0.141, 10.94, 0.156, iron);
  flight(f, p, x, 16.86, 1.33, 2.87, 5.42, 5, stone);
  p.apron(
    [
      [x - 8.62, 0],
      [x + 8.62, 0],
      [x + 8.62, 56.81],
      [x - 8.62, 56.81],
    ],
    0xa36a4b,
  );
  if (f.fine)
    for (let k = 0; k < 13; k++) {
      const z = 9.43 + k * 3.71;
      p.apron(
        [
          [x - 8.61, z],
          [x + 8.61, z],
          [x + 8.61, z + 0.064],
          [x - 8.61, z + 0.064],
        ],
        0x90553f,
        true,
      );
    }
}

function sanctuary(f, p) {
  const { w, h, bearing } = f;
  if (h + f.base > 76) return tower(f, p);
  if (f.base) return;
  const n = w > 79 ? 6 : Math.max(1, Math.round(w / 19)),
    dx = w / n;
  p.box(w / 2, 2.79, 0.271, w, 0.58, 0.819, stone);
  if (h < 21) {
    cornice(f, p, dark);
    for (let i = 0; i < n; i++) {
      if (dx < 6) continue;
      sash(f, p, (i + 0.5) * dx, 6.5, Math.min(5.33, dx * 0.53), 6.56, iron, stone, 1, 2);
    }
    return;
  }
  const end = bearing > 100 && bearing < 170;
  for (let j = 0; j < n; j++) {
    const a = (j + 0.5) * dx;
    if (dx > 6.51)
      roundWindow(f, p, a, end ? 7.61 : 5.86, Math.min(6.08, dx * 0.5), end ? 19.35 : 21.5, dark, "church");
    if (!end) {
      p.box(j * dx + 0.28, 3.34, 0.146, 1.44, h - 3.6, 0.52, 0x934731);
      p.box(a, h - 1.34, 0.169, dx, 0.86, 0.83, dark);
      if (f.fine)
        for (let k = 0; k < 8; k++)
          p.box(j * dx + ((k + 0.5) * dx) / 8, h - 2.18, 0.22, 0.91, 1.14, 0.67, 0x82402f);
    }
  }
}

export function roman(f, p) {
  if (f.row === 14926) return offices(f, p);
  if (f.row !== 14756) return false;
  sanctuary(f, p);
  return true;
}
