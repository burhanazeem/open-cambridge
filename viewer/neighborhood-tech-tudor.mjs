// Tudor and Emily. Different generations of industrial window frames,
// restored entrances and clerestories anchored to the present mesh.
import { faces, sash, near, portal, iron, cement } from "./neighborhood-tech-detail.mjs";

const stone = 0xbaa995,
  honey = 0xccb18d,
  cream = 0xdaccb8,
  lead = 0x343737,
  black = 0x22282d;
const plant = (id, name, tone, floors, bearing, frontWidth, options = {}) => ({
  id,
  name,
  tone,
  floors,
  bearing,
  frontWidth,
  kind: "brick",
  use: "lab",
  roof: 0x80827e,
  blank: true,
  upper: true,
  section: true,
  ...options,
});
export const tudor = {
  4112: plant("694-4", "130 Brookline Street", 0xc7ae8a, 2, 308, 46.4, { crown: [33.13, 0xb7afa2, "metal"] }),
  4064: plant("694-6", "17 Tudor Street", 0x935549, 2, 38.2, 50.3),
  4034: plant("694-7", "15 Tudor Street", 0x7d4537, 2, 127.8, 23.1, {
    frontX: 2301,
    frontY: -6579,
    groundInset: 16,
    use: "office",
  }),
  16569: plant("707-9", "12 Emily Street", 0x8c5043, 2, 38.3, 120),
  3997: plant("707-16", "149 Sidney Street", 0xc1a783, 2, 132.5, 218.2),
  3875: plant("705-2", "148 Sidney Street", 0xcbbfa7, 1, 313, 95.6),
  3960: plant("705-3", "128 Sidney Street", 0x8a483b, 1, 311.1, 171.3),
};

function limestonePortal(f, p) {
  const x = f.w / 2;
  p.box(x, 0.15, 0.41, 9, 9.67, 0.9, stone);
  p.box(x, 8.86, 1.04, 11.64, 0.54, 2.25, stone);
  p.box(x, 9.4, 1.19, 12.43, 0.31, 2.65, cream);
  p.box(x, 9.7, 0.57, 11.94, 0.64, 1.31, stone);
  p.box(x, 10.34, 0.51, 8.23, 1.13, 1.24, cream);
  p.box(x, 11.26, 0.11, 6.87, 2.83, 0.51, cream);
  p.sign(x, 11.58, 0.39, 4.3, 2.01, "130", null, lead);
  for (const s of [-1, 1]) {
    const j = x + s * 4.59;
    p.box(j, 0, 0.61, 0.89, 9.38, 1.5, stone);
    p.box(j, 5.98, 0.96, 1.1, 2.8, 2.02, stone);
    if (!f.fine) continue;
    p.box(j, 6.24, 1.47, 0.67, 2.48, 1.17, cream);
    p.box(j, 6.86, 1.97, 0.63, 0.93, 0.33, stone);
    p.box(j, 8.39, 1.22, 1.24, 0.52, 2.34, cream);
    p.box(j, 1.3, 0.64, 1.12, 0.46, 1.44, cream);
    p.column(x + s * 7.55, -0.11, 4.36, 0.43, 3.42, black);
    p.column(x + s * 7.55, 3.31, 4.36, 0.47, 0.18, honey);
  }
  portal(f, p, x, 7.88, 8.86, lead, null, 1.1);
  p.apron?.([
    [0.2, 0.04],
    [f.w - 0.2, 0.04],
    [f.w + 0.62, 20.27],
    [-0.32, 20.27],
  ]);
}

function pediment(p, c, y, r, z, hex) {
  // Rounded shoulders over the short middle bay.
  const path = [
    [c - r, y],
    [c - r, y + 0.47],
    [c - r * 0.88, y + 0.48],
    [c - r * 0.88, y + 1.07],
  ];
  for (let i = 0; i <= 16; i++) {
    const a = (Math.PI * i) / 16;
    path.push([c - 0.74 * r * Math.cos(a), y + 1.08 + Math.sin(a) * r * 0.27]);
  }
  path.push([c + 0.88 * r, y + 1.07], [c + 0.88 * r, y + 0.48], [c + r, y + 0.47], [c + r, y]);
  p.form(path, z, hex);
}
function brookline(f, p) {
  const { w, h, base } = f;
  if (base) {
    if (!near(f) || w < 8) return true;
    const n = Math.max(1, Math.round(w / 10));
    for (let i = 0; i < n; i++) p.box((w * (i + 0.5)) / n, 0.28, 0.12, 0.19, h - 0.39, 0.29, 0x898986);
    p.box(w / 2, h - 0.67, 0.27, w, 0.38, 0.61, 0x8a8883);
    return true;
  }
  const big = f.front,
    cols = big
      ? [17.52, w - 35.04, 17.52]
      : w > 160
        ? Array(9).fill(w / 9)
        : w > 95
          ? Array(6).fill(w / 6)
          : w > 49
            ? [w * 0.395, w * 0.394, w * 0.211]
            : [w];
  const foot = 0xc1ad94;
  p.box(w / 2, -0.34, 0.12, w, 3.19, 0.28, foot);
  p.box(w / 2, 12.26, 0.16, w, 2.12, 0.36, cream);
  p.box(w / 2, h - 3.31, 0.14, w, 1.82, 0.35, stone);
  p.box(w / 2, h - 1.44, 0.43, w, 0.75, 0.94, honey);
  p.box(w / 2, h - 0.51, 0.6, w, 0.38, 1.27, cream);
  if (big) {
    limestonePortal(f, p);
    pediment(p, w / 2, h - 0.67, 6.88, 0.64, cream);
    pediment(p, w / 2, h - 0.69, 5.76, 0.74, honey);
    if (f.fine) p.box(w / 2, h - 2.55, 0.41, w * 0.36, 1.54, 0.93, 0xb69e7a);
  }
  let u = 0;
  for (let i = 0; i < cols.length; i++) {
    const pitch = cols[i],
      b = pitch - 2.78,
      x = u + pitch / 2;
    const groups = Math.max(1, Math.round(b / 5.55));
    for (let j = 0; j < 2; j++) {
      if (!j && big && i === 1) continue;
      const y = j ? 16.77 : 2.88,
        a = j ? 10.69 : 9.37;
      // Fine subdivisions follow each broad iron sash, over pale sills.
      sash(f, p, x, y, b, a, f.fine ? 3 * groups : groups, 5, black, 1, 0.29);
      p.box(x, y - 0.34, 0.43, b + 0.41, 0.28, 0.96, cream);
      if (near(f)) {
        for (let m = 1; m < groups; m++) p.box(x + b * (m / groups - 0.5), y, 0.46, 0.28, a, 0.36, lead);
        p.box(x, y + a * 0.77, 0.39, b, 0.21, 0.31, lead);
      }
    }
    u += pitch;
  }
  let k = 0;
  for (let i = 0; i <= cols.length; i++) {
    const edge = i === 0 || i === cols.length,
      x = i === 0 ? 0.58 : i === cols.length ? w - 0.58 : k,
      r = edge ? 1.23 : 2.43;
    p.box(x, 0, 0.37, r, h - 2.99, 0.82, honey);
    p.box(x, -0.13, 0.49, r + 0.18, 1.91, 1.13, foot);
    p.box(x, 28.18, 0.56, r + 0.42, 0.39, 1.26, cream);
    if (near(f)) {
      p.box(x, 27.34, 0.43, r + 0.16, 0.68, 1.02, stone);
      p.box(x, 28.52, 0.47, r + 0.18, 0.71, 1.24, honey);
      if (f.fine) for (let j = 0; j < 3; j++) p.box(x, 27.14 + j * 0.46, 0.62, r + 0.12, 0.136, 1.29, honey);
    }
    k += cols[i] ?? 0;
  }
  return true;
}

function seventeen(f, p) {
  const { w, h, base } = f,
    front = f.front;
  if (w < 10) return true;
  const cols = front
    ? [15.2, 10.11, 10.09, w - 35.4]
    : Array(Math.max(1, Math.round(w / 15.33))).fill(w / Math.max(1, Math.round(w / 15.33)));
  if (front) {
    p.box(w / 2, h - 0.31, 0.11, 27, 0.96, 0.38, 0x975549);
    p.box(w / 2, h + 0.36, 0.23, 26.97, 0.34, 0.63, lead);
    p.form(
      [
        [w / 2 - 7.43, h + 0.57],
        [w / 2, h + 2.47],
        [w / 2 + 7.43, h + 0.57],
      ],
      0.65,
      0x8d4d3c,
    );
    for (const s of [-1, 1]) p.box(w / 2 + 3.68 * s, h + 1.45, 0.49, 7.8, 0.26, 0.77, lead, -s * 0.249);
  }
  p.box(w / 2, h - 0.54, 0.61, w + 0.75, 0.48, 1.42, lead);
  let u = 0;
  for (let i = 0; i < cols.length; i++) {
    const width = cols[i],
      x = u + width / 2,
      b = width - 3.15;
    if (i > 0) p.box(u, 0, 0.17, 1.34, h - 0.38, 0.42, 0x8d5145);
    if (base || h > 20) {
      const y = 15.37 - base;
      sash(f, p, x, y, b, 8.91, width > 14 ? 3 : 2, 2, lead, 1, 0.25);
      p.box(x, y - 0.4, 0.47, b + 0.36, 0.37, 0.99, stone);
    }
    if (!base) {
      const a = Math.min(8.94, h - 3.16);
      sash(f, p, x, 2.36, b, a, width > 14 ? 3 : 2, 2, lead, 1, 0.25);
      p.box(x, a + 2.45, 0.25, b + 0.63, 0.53, 0.55, cream);
      if (!front && w > 90 && faces(f, 128) && i === 2) {
        portal(f, p, x, 9.4, 10.7, lead, "17", 0.89);
        p.box(x, 10.58, 1.85, 12.41, 0.45, 3.79, lead);
      }
    }
    u += width;
  }
  return true;
}

function tilt(p, x, y, b, d, shade) {
  p.form(
    [
      [x - b / 2, y, 0.04],
      [x + b / 2, y, 0.04],
      [x + b / 2, y - d * 0.4, d],
      [x - b / 2, y - d * 0.4, d],
    ],
    0,
    shade,
    "plan",
  );
  for (const u of [x - b / 2, x + b / 2])
    p.form(
      [
        [u, y, 0.13],
        [u, y - d * 0.4, 0.13],
        [u, y - d * 0.4, d],
      ],
      0,
      shade,
      "side",
    );
  p.box(x, y - 0.42 - d * 0.4, d, b, 0.48, 0.09, shade);
}
function slit(f, p) {
  const { w, h, base } = f;
  if (w < 8 || base) return true;
  const high = h > 19,
    bay = high ? 8.61 : 13.3;
  const n = Math.max(2, Math.round(w / bay));
  const vermilion = 0x843c3a;
  const low = faces(f, 38) && !high && w > 100;
  p.box(w / 2, -0.36, 0.13, w, 3.53, 0.32, 0x72433a);
  p.box(w / 2, h - 1.28, 0.44, w, 1.26, 0.96, vermilion);
  p.box(w / 2, h - 2.44, 0.37, w, 1.17, 0.81, cream);
  p.box(w / 2, h - 1.77, 0.59, w, 0.2, 1.31, 0xb6b095);
  for (let i = 0; i < n; i++) {
    const x = (w * (i + 0.5)) / n;
    const door = (f.front && Math.abs(x - 139.6) < w / n / 2) || (low && Math.abs(x - 43.6) < w / n / 2);
    if (door) {
      portal(f, p, x, Math.min(w / n - 0.2, 7.86), 9.71, lead, f.front ? "149" : "24");
      tilt(p, x, 11.38, Math.min(12.56, w / n + 0.89), 3.93, vermilion);
    } else sash(f, p, x, 3.21, 1.95, 7.2, 1, 1, 0x614c3e, 1);
    if (high) {
      sash(f, p, x, 15.85, 2.03, 7.83, 1, 1, 0x644942, 1);
      p.box(x - 1.41, 3, 0.17, 0.43, 20.89, 0.42, 0xb3946f);
      if (near(f)) p.box(x + 1.4, 3, 0.17, 0.29, 20.89, 0.38, 0xd6b989);
    }
  }
  return true;
}

function emily(f, p) {
  const { w, h, base } = f;
  if (w < 12) return true;
  const n = Math.max(1, Math.round(w / 14.4)),
    step = w / n;
  p.box(w / 2, h - 0.57, 0.43, w, 0.43, 0.94, lead);
  p.box(w / 2, h - 1.98, 0.23, w, 0.51, 0.52, 0x773e34);
  if (!base) p.box(w / 2, -0.41, 0.09, w, 2.66, 0.21, 0x927b6a);
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * step,
      a = step - 2.52;
    if (h > 25 || base > 10)
      sash(f, p, x, 15.8 - base, a, Math.min(8.64, h + base - 16.84), 3, 1, black, 1, 0.27);
    if (base) continue;
    if (f.front && i === 4) {
      portal(f, p, x, a, 10.98, lead, "12");
      p.box(x, 10.83, 0.69, a + 0.66, 0.28, 1.46, lead);
    } else {
      sash(f, p, x, 2.62, a, Math.min(9.41, h - 3.78), 3, 2, black, 1, 0.27);
      p.box(x, 2.26, 0.26, a + 0.25, 0.22, 0.62, stone);
    }
  }
  return true;
}

function narrow(f, p) {
  const { w, h } = f;
  if (w < 8) return true;
  const n = Math.max(1, Math.round(w / 10)),
    step = w / n;
  p.box(w / 2, -0.17, 0.13, w, 2.01, 0.31, lead);
  p.box(w / 2, h - 0.34, 0.38, w, 0.34, 0.89, lead);
  for (let j = 0; j < 2; j++) p.box(w / 2, h - 3.54 + j * 2.37, 0.18, w, 0.25, 0.46, lead);
  for (let i = 0; i < n; i++) {
    const x = step * (i + 0.5);
    if (f.front && i === 4) {
      portal(f, p, x, 7.62, 9.74, lead, "148");
      p.box(x, 9.56, 1.31, 9.46, 0.39, 2.79, cream);
      continue;
    }
    if ((f.front && (i === 1 || i === 5)) || (!f.front && i % 5 === 3)) continue;
    sash(f, p, x, 2.81, 2.52, 6.49, 1, 4, lead, 1, 0.27);
    p.box(x, h - 3.42, 0.26, 2.71, 2.32, 0.56, lead);
    if (f.fine) for (let j = 0; j < 8; j++) p.box(x, h - 3.31 + j * 0.27, 0.32, 2.77, 0.068, 0.63, 0x464845);
  }
  return true;
}

function segment(f, p, x, y, w, h, trim) {
  sash(f, p, x, y, w, h, 2, 2, trim, 1, 0.2);
  const top = y + h;
  const profile = [];
  for (let i = -3; i <= 3; i++) profile.push([x + (w * 0.525 * i) / 3, top + 0.74 * (1 - (i * i) / 9)]);
  p.form(profile, 0.26, trim);
  p.form(
    [
      ...profile,
      ...profile
        .slice()
        .reverse()
        .map(([x, y]) => [x, y + 0.69]),
    ],
    0.28,
    0x733e35,
  );
  p.box(x, y - 0.39, 0.41, w + 0.43, 0.36, 0.91, stone);
}

function fifteen(f, p) {
  const { w, h } = f;
  p.box(w / 2, h - 0.65, 0.31, w, 0.61, 0.81, lead);
  p.box(w / 2, h - 1.5, 0.42, w, 0.31, 1.03, 0x6d413a);
  if (f.front) {
    // The elevated loading door faces a landing bounded by two taller
    // wings, about 11 feet back from the main siding line.
    const y = 6.23,
      x = w / 2;
    p.box(x, 0, 1.03, w - 1.7, y, 0.49, 0x76463a);
    p.box(x, y - 0.57, 2.54, w - 0.25, 0.54, 5.4, lead);
    p.box(x, 17.72, 2.67, w - 0.11, 0.59, 5.53, lead);
    for (const s of [-1, 1]) p.box(x + s * (x - 1.39), y, 4.6, 0.37, 11.7, 0.39, lead);
    portal({ ...f, rise: () => y }, p, x, 9, 17, lead, "125");
    for (let i = 0; i < 10; i++) {
      const a = 10 - i;
      p.box(x, (y * a) / 10 - 0.42, 5.51 + i * 0.77, 6.74, 0.39, 0.86, lead);
    }
    for (const s of [-1, 1]) {
      const xx = x + s * 3.29;
      p.box(xx, 1.835, 8.98, 0.17, 9.33, 0.16, lead, -0.89, Math.PI / 2);
      p.box(x + s * 3.11, -1.97, 8.89, 0.26, 9.99, 0.51, lead, -0.89, Math.PI / 2);
      p.box(xx, y + 2.93, 4.31, 0.14, 0.12, 2.51, lead);
      p.box(xx, y, 3.12, 0.16, 3.09, 0.16, lead);
      for (let i = 0; i <= 9; i += 3)
        p.box(xx, (y * (10 - i)) / 10 - 0.16, 5.54 + i * 0.77, 0.16, 3.16, 0.16, lead);
    }
    return true;
  }
  if (w < 11) return true;
  const n = Math.max(1, Math.round(w / 10.75));
  const step = w / n;
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * step,
      b = Math.min(7.69, step - 2.04);
    if (i > 0) p.box(i * step, 0.31, 0.17, 1.29, h - 1.63, 0.39, 0x754338);
    if (faces(f, 38) && i === 1) portal(f, p, x, 7.83, 8.49, lead, "15");
    else segment(f, p, x, 0.79, b, 5.56, lead);
    segment(f, p, x, 11.04, b, 7.36, lead);
  }
  return true;
}
function pressed(f, p) {
  const { w, h, base } = f;
  if (w < 9 || base) return true;
  const n = Math.max(1, Math.round(w / 12.45));
  const step = w / n;
  p.box(w / 2, -0.29, 0.08, w, 1.98, 0.22, 0x847a70);
  p.box(w / 2, h - 0.61, 0.44, w, 0.65, 0.97, lead);
  p.box(w / 2, h - 1.44, 0.23, w, 0.44, 0.61, 0x784537);
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * step;
    if (f.front && Math.abs(x - 74.12) < step / 2) {
      portal(f, p, x, 10.13, 11.49, lead, "128");
      p.box(x, 11.57, 2.26, 11.58, 0.47, 4.72, iron);
    } else segment(f, p, x, 3.28, Math.min(7.53, step - 2.86), 9.84, lead);
  }
  return true;
}

export function onTudor(f, p) {
  switch (f.row) {
    case 4112:
      return brookline(f, p);
    case 4064:
      return seventeen(f, p);
    case 4034:
      return fifteen(f, p);
    case 16569:
      return emily(f, p);
    case 3997:
      return slit(f, p);
    case 3875:
      return narrow(f, p);
    default:
      return pressed(f, p);
  }
}
