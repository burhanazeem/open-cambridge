// Three very different residential blocks in and around the park.
import { near, sash, faces, portal, cement, iron } from "./neighborhood-tech-detail.mjs";
const pewter = 0xa3a7a3,
  linen = 0xddd5bf,
  slate = 0x465357,
  soot = 0x292d31;
export const courts = {
  16948: {
    id: "695-5",
    name: "100 Landsdowne",
    tone: 0x984f40,
    kind: "brick",
    use: "residential",
    floors: 18,
    bearing: 331,
    frontWidth: 18.9,
    frontX: 3012,
    frontY: -6529,
    blank: true,
    upper: true,
    section: true,
    groundInset: 13,
    inset: 14,
    crown: [207, 0x8b4436, "brick"],
    roof: 0x827e7b,
  },
  16581: {
    id: "665-17",
    name: "91 Sidney Street",
    tone: 0x914639,
    kind: "brick",
    use: "residential",
    floors: 10,
    bearing: 39.3,
    frontWidth: 20.3,
    frontX: 2677,
    frontY: -6202,
    upper: true,
    blank: true,
    crown: [102.4, 0x836354, "brick"],
    roof: 0x817d79,
  },
  14123: {
    id: "652-1",
    name: "Kennedy Biscuit Lofts",
    tone: 0x964d3e,
    kind: "brick",
    use: "residential",
    floors: 5,
    bearing: 218.6,
    frontWidth: 54,
    frontX: 2886,
    frontY: -5542,
    upper: true,
    blank: true,
    roof: 0x615f5b,
  },
};

function crown(f, p, start) {
  const { w, h } = f;
  // This dark, deeply framed inset also returns around the two sides of
  // the tall wing above the main volume.
  const lip = 0x813e34,
    rail = 0x6c6d6d;
  const width = w - Math.min(13, w * 0.33),
    high = h - start;
  p.box(w / 2, start + 0.9, 0.17, width, high - 4, 0.4, soot);
  p.box(w / 2, h - 2.77, 0.66, w, 2.19, 1.46, lip);
  p.box(w / 2, h - 0.7, 0.59, w, 0.71, 1.68, pewter);
  if (!near(f)) return;
  p.box(w / 2, start, 0.66, w, 1.2, 1.45, lip);
  for (const s of [-1, 1]) p.box(w / 2 + s * (width / 2 + 1), start, 0.54, 2.3, high - 2.6, 1.26, lip);
  const m = Math.max(1, Math.round(width / 8));
  for (let i = 1; i < m; i++)
    p.box(w / 2 + width * (i / m - 0.5), start + 0.9, 0.46, 0.29, high - 3, 0.54, rail);
  for (let y = start + 3; y < h - 3; y += 1.63) p.box(w / 2, y, 0.47, width, 0.21, 0.49, slate);
}

function landsdowne(f, p) {
  const { w, h, base } = f,
    mid = w / 2;
  if (f.front && h < 20) {
    f.tone = slate;
    portal(f, p, mid, 16, h - 0.5, slate, "100");
    p.apron?.([
      [mid - 5, 0.12],
      [mid + 5, 0.12],
      [mid + 5, 43.1],
      [mid - 5, 43.1],
    ]);
    p.box(mid, h - 0.84, 1.6, w + 0.48, 0.73, 3.4, pewter);
    for (const s of [-1, 1]) p.box(mid + s * (mid - 0.59), 0.1, 0.43, 1.09, h - 0.3, 1.14, cement);
    return true;
  }
  if (w < 7) return true;
  if (base > 203) {
    crown(f, p, 0);
    return true;
  }
  const shaft = h > 240,
    front = faces(f, 329),
    thick = front || faces(f, 306) || faces(f, 216);
  const stair = front && base > 8,
    end = w < 23 && !stair;
  if (stair || end) {
    f.tone = slate;
    f.kind = "metal";
  }
  if (shaft) crown(f, p, 207.15);
  if (!base) {
    const lobby = h < 20 ? Math.min(13, h - 1) : 13;
    p.box(mid, -0.23, 0.08, w, lobby + 0.38, 0.199, 0x897975);
    const n = Math.max(1, Math.round(w / 10));
    for (let i = 0; i < n; i++)
      sash(f, p, (w * (i + 0.5)) / n, 1.1, w / n - 1.29, lobby - 2.56, 3, 2, slate, 5, 0.45);
    p.box(mid, lobby - 0.28, 0.49, w, 0.76, 1.08, pewter);
    if (h < 20) return true;
  }
  const top = Math.min(207.15, h + base),
    strip = stair || end;
  const count = Math.max(1, Math.round(w / (strip ? 12 : 9.2)));
  const pitch = w / count;
  if (near(f))
    for (let i = 0; i <= count; i++) {
      if (i === 0 || i === count || strip) continue;
      p.box(
        i * pitch,
        Math.max(0, 13.17 - base),
        0.12,
        0.48,
        top - Math.max(13.17, base) - 1.3,
        0.36,
        0x803e35,
      );
    }
  for (let j = 0; j < 17; j++) {
    const y = 13.86 + 11.25 * j - base;
    if (y < -0.02 || y + 9.25 > top - base) continue;
    if (strip || (thick && (j === 2 || j === 15)))
      p.box(mid, y, 0.26, w, 0.55, 0.57, strip ? pewter : 0xced0c8);
    for (let i = 0; i < count; i++) {
      const wide = strip || i % 3 === 1;
      const x = (i + 0.5) * pitch,
        width = Math.min(pitch - 1, strip ? 11 : wide ? 7.45 : 5.38),
        hh = strip ? 9.18 : 6.55;
      sash(
        f,
        p,
        x,
        y + (strip ? 0.62 : 2.49),
        width,
        hh,
        wide ? 3 : 2,
        1,
        strip ? pewter : slate,
        wide ? 5 : 1,
        0.29,
      );
      if (thick && f.fine) p.box(x, y + 2.19, 0.4, width + 0.65, 0.31, 0.75, pewter);
    }
  }
  p.box(mid, top - base - 1.66, 0.39, w, 1.64, 0.89, shaft ? 0x813e34 : 0x9f5749);
  p.box(mid, top - base - 0.49, 0.71, w, 0.47, 1.54, pewter);
  return true;
}

function ninetyOne(f, p) {
  const { w, h, base } = f,
    mid = w / 2;
  const park = faces(f, 39),
    corner = (park && w > 24 && w < 28) || (faces(f, 141) && w > 14);
  const center = park && w < 18.9;
  const red = 0x884234;
  if (w < 5.6) return true;
  if (base > 99) {
    if (w > 14 && near(f)) {
      p.box(mid, h - 0.65, 0.33, w, 0.61, 0.78, pewter);
      if (f.fine && h > 7)
        for (let y = 2; y < h - 2; y += 0.95) p.box(mid, y, 0.11, w * 0.88, 0.21, 0.29, 0x69524a);
    }
    return true;
  }
  if (f.front && h < 20) {
    f.tone = slate;
    portal(f, p, mid, 16.5, 11.69, slate, "91");
    p.box(mid, 11.27, 0.23, w, 2.93, 0.55, pewter);
    p.box(mid, 11.66, 1.74, w + 0.52, 1.05, 3.74, slate);
    p.box(mid, 12.44, 1.77, w + 0.71, 0.32, 3.95, linen);
    if (f.fine) for (let x = 1; x < w - 0.2; x += 2.95) p.box(x, 11.69, 1.84, 0.16, 1.19, 3.72, pewter);
    return true;
  }
  const buff = (park && w > 35) || (!park && !corner);
  const tile = 0xb3a899;
  if (corner) {
    f.kind = "metal";
    f.tone = pewter;
  }
  if (!base) {
    if (park || corner) {
      const n = Math.max(1, Math.round(w / 11.2));
      p.box(mid, 0, 0.12, w, 19.76, 0.29, slate);
      for (let i = 0; i < n; i++) {
        for (const [y, hh] of [
          [1, 10.68],
          [12.42, 7.01],
        ])
          sash(
            f,
            p,
            ((i + 0.5) * w) / n,
            y,
            w / n - 0.63,
            hh,
            Math.max(1, Math.round(w / n / 3.92)),
            1,
            slate,
            5,
            0.48,
          );
      }
      p.box(mid, 11.65, 0.63, w, 0.62, 1.31, pewter);
    } else {
      for (let j = 0; j < 2; j++) {
        const n = Math.max(1, Math.round(w / 11));
        for (let i = 0; i < n; i++)
          sash(f, p, ((i + 0.5) * w) / n, j * 9.8 + 2, (w / n) * 0.64, 6.62, 2, 1, slate);
      }
    }
    p.box(mid, 19.68, 0.56, w, 0.87, 1.25, linen);
  }
  if (buff) p.box(mid, 71.7 - base, 0.04, w, 30.83, 0.13, tile);
  const n = center ? 1 : corner ? Math.round(w / 9.4) : Math.max(1, Math.round(w / 11.8));
  const pitch = w / n;
  for (let j = 0; j < 8; j++) {
    const y = 20.65 + 10.15 * j - base;
    const clear = corner || (center && j >= 4);
    if (clear) {
      p.box(mid, y, 0.18, w, 10.17, 0.42, pewter);
      p.box(mid, y, 0.54, w, 0.71, 1.14, linen);
    }
    for (let i = 0; i < n; i++) {
      const x = pitch * (i + 0.5);
      const faceW = pitch - (clear ? 0.86 : Math.min(4.65, 0.39 * pitch));
      const mull = clear && center && pitch > 11 ? 5 : clear ? 3 : 2;
      sash(
        f,
        p,
        x,
        y + (clear ? 0.95 : 2.23),
        faceW,
        clear ? 8.74 : 6.8,
        mull,
        1,
        clear ? linen : slate,
        clear ? 5 : 1,
        clear ? 0.73 : buff ? 0.39 : 0.26,
      );
      if (f.fine && !clear) p.box(x, y + 1.9, 0.54, faceW + 0.72, 0.33, 1.17, linen);
    }
  }
  if (center)
    for (const s of [-1, 1])
      p.box(mid + s * (mid - 0.24), 20.3 - base, 0.41, 0.54, h - (20.3 - base), 0.89, red);
  if (!corner) {
    p.box(mid, (center ? 60.8 : 71.2) - base, 0.37, w, 0.78, 0.86, linen);
    if (h + base > 104) p.box(mid, 102 - base, 0.27, w, h + base - 102, 0.61, red);
  }
  p.box(mid, h - 0.76, 0.51, w, 0.73, 1.15, linen);
  return true;
}

function segmentalHead(p, x, y, w) {
  // Shallow brick arch with a thin line of dark mortar along the reveal.
  const points = [],
    r = w * 0.533;
  for (let i = 0; i <= 6; i++) {
    const d = i / 3 - 1;
    points.push([x + d * r, y + 0.58 * (1 - d * d)]);
  }
  p.form(points, 0.29, soot);
  p.form(
    [
      ...points,
      ...points
        .slice()
        .reverse()
        .map(([x, y]) => [x, y + 0.63]),
    ],
    0.38,
    0x7a3e32,
  );
}

function kbl(f, p) {
  const { w, h, base } = f;
  if (w < 6.15) return true;
  const gate = f.front,
    wide = faces(f, 38) && w > 85;
  const tower = h > 67,
    low = h + base < 30;
  const n = Math.max(1, Math.round(w / (wide ? 10.2 : 8.4)));
  const step = w / n;
  if (!base) {
    p.box(w / 2, -0.3, 0.17, w, 1.98, 0.41, cement);
    if (gate) {
      portal(f, p, step * (n - 1.5), 11.62, 10.22, soot, "129");
      p.apron?.([
        [20, 0.06],
        [w, 0.06],
        [w, 23.8],
        [22, 24],
      ]);
      p.box(step * (n - 1.5), 10.26, 1.99, 16.27, 0.59, 4.19, soot);
      p.box(27.33, 4, 0.14, 1.44, 2.28, 0.33, 0x866245);
      if (f.fine) for (let y = 4.34; y < 6; y += 0.17) p.box(27.33, y, 0.34, 1.04, 0.081, 0.05, 0x483f39);
    }
  }
  const pitch = low ? 12.9 : 11.97;
  for (let j = 0; j < (low ? 2 : 5); j++) {
    const y = 2.19 + j * pitch - base;
    if (y < 0.18 || y + 8.1 > h) continue;
    for (let i = 0; i < n; i++) {
      const x = step * (i + 0.5),
        a = Math.min(step - 1.86, wide ? 7.72 : 4.56);
      if (gate && j === 0 && (i === n - 2 || i === n - 1 || i === n - 3)) continue;
      sash(f, p, x, y, a, 7.71, wide ? 4 : 2, 3, soot, 1, 0.21);
      if (near(f)) p.box(x, y - 0.43, 0.36, a + 0.81, 0.39, 0.77, linen);
      if (!wide && f.fine && f.dist < 110) segmentalHead(p, x, y + 7.7, a);
    }
  }
  if (h + base > 59 || low) {
    p.box(w / 2, h - 1.79, 0.35, w, 0.76, 0.82, 0x703b30);
    p.box(w / 2, h - 0.62, 0.53, w, 0.42, 1.17, cement);
    if (f.fine)
      for (let i = 0; i < n * 3; i++)
        p.box(((i + 0.5) * step) / 3, h - 2.36, 0.31, 1.13, 0.62, 0.68, 0x804638);
  }
  if (tower && w <= 14 && f.fine) {
    p.box(w / 2, h - 4.74, 0.31, w, 1.54, 0.72, 0x794334);
    p.box(w / 2, h - 5.4, 0.49, w, 0.59, 1.03, linen);
  }
  return true;
}

export function onCourts(f, p) {
  if (f.row === 16948) return landsdowne(f, p);
  if (f.row === 16581) return ninetyOne(f, p);
  return kbl(f, p);
}
