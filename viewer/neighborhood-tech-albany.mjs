// Linked industrial buildings along Albany. Street numbers come from the
// individual City address points, which diverge from the parcel at NW14.
import { iron, cement, faces, near, sash, portal, shutter } from "./neighborhood-tech-detail.mjs";
const buff = 0xc39e68,
  steel = 0x48484a,
  pale = 0xcfc6ad;
const lab = (id, name, tone, floors, bearing, extra = {}) => ({
  id,
  name,
  tone,
  floors,
  bearing,
  kind: "brick",
  use: "lab",
  blank: true,
  roof: 0x777677,
  ...extra,
});

export const albany = {
  4118: lab("702-3", "167 Albany Street NW16", 0x91604f, 2, 149, {
    frontWidth: 25.7,
    sourceHeight: 66.8,
    height: 34,
  }),
  17050: lab("699-6", "Francis Bitter Magnet Lab NW14–15", buff, 2, 329.3, {
    frontWidth: 98.7,
    upper: true,
    section: true,
  }),
  16936: lab("699-13", "170 Albany Street NW15", 0xc1b882, 1, 326, {
    kind: "metal",
    sourceHeight: 75.3,
    height: 34.4,
  }),
  17051: lab("699-2", "144 Albany Street NW13", 0x9a5542, 3, 329.5, {
    frontWidth: 53.7,
    sourceHeight: 75.3,
    height: 29.8,
  }),
  15703: lab("699-25", "138 Albany Street NW12", 0xc7b076, 2, 329.5, {
    frontWidth: 60,
    roof: 0x9ebacc,
    upper: true,
    section: true,
  }),
  3931: lab("699-16", "180 Albany Street NW20", 0xb69b55, 1, 56, { kind: "metal" }),
  4170: lab("666-11", "155 Massachusetts Avenue N10", 0xd7d4c5, 1, 236, { kind: "concrete" }),
  4185: lab("666-9", "68 Albany Street N9", 0xc3ae73, 1, 326, { kind: "metal" }),
  3736: lab("699-21", "270 Albany Street", 0x824b41, 2, 328, { frontWidth: 29, roof: 0x9b9e9b }),
  3773: lab("714-4", "281 Albany Street", 0xd4c9b8, 1, 146.1, {
    kind: "concrete",
    sourceHeight: 47.4,
    height: 19.8,
    peak: 34,
  }),
};

// Repetitive steel lights at NW16, paired over a pale plinth. The front
// door is in the middle of three separately measured, short brick walls.
function plasma(f, p) {
  const { w, h } = f;
  if (w < 6) return true;
  p.box(w / 2, 0.01, 0.14, w, 4.82, 0.33, 0xbab3a4);
  for (const y of [4.74, 17.57, h - 2.43, h - 0.51])
    p.box(w / 2, y, 0.38, w, 0.42, 0.81, y > 30 ? 0x805041 : 0xb49d84);
  if (w < 11) return true;
  const n = Math.max(1, Math.round((w - 4) / 11.5));
  const span = (w - 3.8) / n;
  const pier = 0x7f4e42;
  for (let j = 0; j < n; j++) {
    const x = 1.9 + span * (j + 0.5);
    if (j % 2 === 0) p.box(x - span / 2, 0.1, 0.31, 1.62, h - 0.61, 0.64, pier);
    for (let i = 0; i < 2; i++) {
      if (i === 0 && f.front && !j) {
        portal(f, p, x, Math.min(span - 0.94, 7.21), 12.96, steel, "167", 1.11);
        p.box(x, 13.06, 0.68, span - 0.38, 0.58, 1.39, pale);
        continue;
      }
      const y = 7.1 + i * 12.92,
        b = Math.min(8.59, span * 0.65);
      sash(f, p, x, y, b, 8.21, 2, 2, 0x393632, 4);
      if (near(f)) {
        p.box(x, y - 0.39, 0.35, b + 0.67, 0.36, 0.78, 0xb7ab93);
        p.box(x, y + 8.46, 0.22, b + 0.62, 0.62, 0.45, 0x7c4c3b);
      }
    }
  }
  return true;
}

// Translucent block panels framed in dark steel, changing into opaque
// louvres at the base. Only the closest frames need small glazing bars.
function glassBlock(f, p) {
  const { w, h, base } = f;
  if (w < 5) return true;
  f.kind = "concrete";
  f.tone = 0xc2bc98;
  const steps = Math.max(1, Math.round(w / 19)),
    dx = w / steps;
  const sill = base ? 0.66 : Math.min(h * 0.29, 9.74);
  const cut = h > 50 ? 2 : 1,
    dy = (h - sill - 0.83) / cut;
  for (let i = 0; i < steps; i++) {
    const x = (i + 0.5) * dx;
    for (let j = 0; j < cut; j++) {
      const y = sill + j * dy;
      p.box(x, y, 0.17, dx - 0.46, dy - 0.47, 0.28, (i + j) % 2 ? 0xc6bf9b : 0xd0c9a8);
      if (f.fine) {
        const bars = Math.ceil(dx / 3.8);
        for (let k = 1; k < bars; k++)
          p.box(x + dx * (k / bars - 0.5), y, 0.332, 0.062, dy - 0.49, 0.071, 0x9a9681);
        for (let b = 4; b < dy - 0.5; b += 4.17) p.box(x, y + b, 0.34, dx - 0.45, 0.074, 0.065, 0xa6a284);
      }
    }
    p.box(x - dx / 2, 0.1, 0.45, 0.53, h - 0.1, 0.91, 0x524839);
    if (!base) {
      if (
        (f.row === 16936 && f.front && i === 1) ||
        (f.row === 17050 && faces(f, 329) && w > 65 && i === 0)
      ) {
        portal(f, p, x, Math.min(8.16, dx - 0.84), sill - 0.04, 0x665a43, f.row === 16936 ? "170" : "166");
      } else {
        p.box(x, 0.57, 0.13, dx - 0.34, sill - 0.57, 0.29, 0x524b3c);
        if (near(f))
          for (let y = 0.91; y < sill - 0.17; y += 0.63) p.box(x, y, 0.39, dx - 0.74, 0.15, 0.46, 0x736656);
      }
    }
  }
  for (let i = 0; i <= cut; i++) p.box(w / 2, sill + i * dy - 0.36, 0.48, w, 0.54, 0.94, steel);
  return true;
}

function magnet(f, p) {
  const { w, h, base, front } = f;
  if (w < 6 || h < 9) return true;
  if (h > 48 || base > 25 || f.row === 16936) return glassBlock(f, p);
  if (base) return true;
  const ochre = 0xb48a4b;
  p.box(w / 2, 0.03, 0.15, w, 4.51, 0.35, 0x887968);
  for (const [y, t, d, c] of [
    [4.3, 0.34, 0.56, 0xbdb192],
    [h - 0.38, 0.54, 0.92, 0x72695a],
    [h - 1.22, 0.6, 0.64, 0x9b713e],
    [h - 3.25, 0.45, 0.67, ochre],
  ])
    p.box(w / 2, y, d / 2, w, t, d, c);
  if (h < 15 || w < 11) return true;
  const tiers = h > 30 ? 2 : 1,
    n = front ? 5 : Math.max(1, Math.floor(w / 18));
  const dx = (w - 3.1) / n,
    dy = (h - 8.58) / tiers;
  for (let i = 0; i < n; i++) {
    const x = 1.55 + (i + 0.5) * dx;
    p.box(x - dx / 2, 4.35, 0.36, 1.68, h - 4.94, 0.77, ochre);
    for (let j = 0; j < tiers; j++) {
      const y = 4.96 + j * dy;
      if (front && !j && !i) shutter(f, p, x, dx * 0.77, 13.82, 0x50514c);
      else if (front && !j && i === 2) {
        portal(f, p, x, 10.2, 12.64, iron, "150", 0.93);
        p.box(x, 12.84, 1.54, 13.2, 0.34, 3.18, 0x635d52);
      } else {
        const opening = dx * 0.734;
        sash(f, p, x, y, opening, dy - 2.12, 3, 3, 0x413c33, 4);
        if (near(f)) {
          p.box(x, y - 0.31, 0.41, opening + 0.84, 0.39, 0.92, 0x99937f);
          p.box(x, y + dy - 1.94, 0.28, opening + 1.21, 0.83, 0.67, 0xa47537);
        }
      }
    }
  }
  if (front) {
    p.box(w / 2, 17.37, 1.15, w - 1, 0.34, 2.43, 0x5b5140);
    if (f.fine) {
      const blocks = Math.floor(w / 2.49);
      for (let i = 0; i < blocks; i++)
        p.box(((i + 0.5) * w) / blocks, h - 2.75, 0.5, 1.36, 1.46, 1.11, i % 2 ? 0x76502b : 0xdec18c);
      for (let j = 0; j < 3; j++) p.box(24.2, 0, 0.67 + j * 0.48, 0.43, 17.38, 0.39, 0x82643b);
    }
  }
  return true;
}

// Each bay has its own shallow recessed arch. The infill leaves room
// for a third, smaller light and the yellow surround over the door.
function arch(f, p, x, y, width, rise) {
  const n = f.fine ? 14 : 7;
  const point = (i, d) => [
    x + (width * 0.5 + d) * Math.cos((Math.PI * i) / n),
    y + (rise + d) * Math.sin((Math.PI * i) / n),
  ];
  for (let i = 0; i < n; i++) {
    p.form(
      [point(i, 0), point(i + 1, 0), point(i + 1, 0.71), point(i, 0.71)],
      0.44,
      i % 2 ? 0x91503a : 0x7f4234,
    );
    p.form([point(i, 0), point(i + 1, 0), point(i + 1, 0.21), point(i, 0.21)], 0.46, 0x693e32);
  }
}

function arches(f, p) {
  const { w, h, front } = f;
  if (w < 15 || faces(f, 236) || faces(f, 59)) return true;
  const units = front ? 2 : Math.max(1, Math.round(w / 27)),
    dx = (w - 1.95) / units;
  p.box(w / 2, h - 0.23, 0.24, w, 0.28, 0.55, 0x62392d);
  p.box(w / 2, 0.1, 0.28, w, 1.1, 0.56, 0x898274);
  for (let i = 0; i < units; i++) {
    const x = 0.975 + dx * (i + 0.5);
    if (near(f)) {
      arch(f, p, x, 18.08, dx - 2.5, 9.44);
      for (const side of [-1, 1]) p.box(x + side * (dx / 2 - 1.06), 0.52, 0.28, 0.68, 17.67, 0.61, 0x824638);
    }
    for (const side of [-1, 1]) {
      const c = x + side * dx * 0.194;
      sash(f, p, c, 12.07, dx * 0.274, 6.43, 4, 4, iron, 1);
      if (!front || i === 1) sash(f, p, c, 2.65, dx * 0.252, 5.84, 3, 3, iron, 4);
    }
    sash(f, p, x, 21.15, dx * 0.249, 4.81, 3, 2, iron, 1);
    if (front && i === 0) {
      for (const side of [-1, 1]) p.box(x + side * 4.6, 0.01, 0.64, 1.34, 9.46, 1.39, 0xdab465);
      p.box(x, 9.17, 0.71, 10.81, 1.42, 1.62, 0xebc26e);
      portal(f, p, x, 7.87, 9.05, 0x554436);
      p.sign(x, 9.36, 1.57, 3.44, 0.96, "144", null, 0x503d31);
    }
  }
  return true;
}

function works(f, p) {
  const { w, h } = f;
  if (w < 7) return true;
  const gold = f.row === 3931;
  const panel = gold ? 0xaa8d52 : 0xb49a5a;
  p.box(w / 2, h - 0.28, 0.22, w, 0.41, 0.51, 0x615c50);
  p.box(w / 2, 0.02, 0.14, w, 1.18, 0.31, cement);
  if (gold && w > 84) {
    for (let i = 0; i < 6; i++) {
      const x = ((i + 0.49) * w) / 6;
      if (near(f)) {
        p.box(x, 1.04, 0.21, 0.16, h - 1.34, 0.39, panel);
        p.box(x, 18.15, 0.37, 4.8, 3.4, 0.48, 0x797c71);
        if (f.fine) for (let k = 0; k < 6; k++) p.box(x, 18.39 + k * 0.48, 0.62, 4.51, 0.13, 0.13, 0xabb2a1);
      }
      if (f.front && (i === 1 || i === 4)) {
        p.box(x, 0.13, 0.27, 4.52, 8.4, 0.31, 0x5d513b);
        p.box(x, 0.2, 0.51, 4, 7.99, 0.28, 0xccaa5f);
        p.box(x, 9.4, 0.65, 1.26, 0.55, 0.61, pale);
      }
    }
  } else if (f.front && !gold) {
    shutter(f, p, w * 0.38, 14.37, 15.79, 0xc3c2bc);
    p.box(w * 0.744, 0.19, 0.29, 3.77, 8.24, 0.23, 0x746749);
    p.box(w * 0.744, 0.24, 0.47, 3.42, 7.87, 0.19, 0xb59e65);
    p.sign(w * 0.725, 9.33, 0.49, 2.88, 1.23, "68", 0x454d4e, 0xfaf7f2);
  }
  return true;
}

function voltage(f, p) {
  const { w, h, front } = f;
  if (w < 10) return true;
  const cap = 0xb3b3a4,
    red = 0xb02b26;
  p.box(w / 2, h - 0.34, 0.17, w, 0.48, 0.6, 0x7c7d78);
  p.box(w / 2, 0.28, 0.21, w, 0.99, 0.49, cap);
  if (h > 30 || (!front && !faces(f, 146))) return true;
  const n = front ? 2 : 1;
  for (let i = 0; i < n; i++) {
    const x = front ? w * (i ? 0.725 : 0.21) : w * 0.6;
    p.box(x, 0.08, 0.17, 4.41, h - 0.69, 0.27, 0x626761);
    sash(f, p, x, 9.45, 3.96, h - 10.34, 1, 4, cap, 4, 0.47);
    p.box(x, 0.24, 0.38, 3.71, 8.21, 0.33, red);
    p.box(x, 8.49, 0.36, 4.51, 0.86, 0.57, 0xe9e6db);
    if (front && i === 1) {
      p.sign(x, 9.01, 0.67, 3.23, 1.09, "155", 0x383930, 0xfffcf1);
      p.apron?.([
        [x - 3, 0],
        [x + 3, 0],
        [x + 3, 18],
        [x - 3, 20],
      ]);
    }
    if (f.fine) p.box(x - 0.96, 3.22, 0.63, 0.11, 1.41, 0.13, 0xe5ce95);
  }
  return true;
}

// The white frame on the loft stops short of red masonry end towers.
// The lower lights sit beneath a sill-height spandrel.
function albanyLoft(f, p) {
  const { w, h, front } = f;
  const stone = 0xc6bdab,
    red = 0x783d34;
  if (w < 9) return true;
  p.box(w / 2, 0.11, 0.24, w, 1.01, 0.58, stone);
  p.box(w / 2, h - 1.03, 0.33, w, 0.81, 0.84, stone);
  if (h > 32 || w < 50) {
    p.box(w / 2, h - 3.38, 0.43, w, 1.69, 1.08, 0xb4a386);
    if (front) {
      portal(f, p, 7.74, 7.06, 9.58, iron, "270");
      p.box(7.74, 9.69, 1.19, 8.84, 0.47, 2.51, stone);
      sash(f, p, 7.74, 11.32, 6.52, 12, 3, 6, iron, 1);
      sash(f, p, 21, 7.02, 6.19, 16, 3, 6, iron, 4);
    }
    return true;
  }
  const frontEnd = faces(f, 326);
  const n = frontEnd ? 3 : Math.max(2, Math.round((w - 17) / 22));
  const dx = (w - 25) / n;
  p.box(w / 2, 1.15, 0.18, w - 25, h - 2.35, 0.49, stone);
  p.box(w / 2, 4.8, 0.44, w - 25, 1.52, 0.16, red);
  for (let i = 0; i < n; i++) {
    const x = 12.5 + (i + 0.5) * dx;
    const b = dx - 2;
    sash(f, p, x, 1.17, b, 3.21, 4, 2, iron, 4, 0.65);
    sash(f, p, x, 6.61, b, 10.94, 7, 5, iron, 1, 0.66);
    sash(f, p, x, 19.46, b, 8.21, 7, 4, iron, 1, 0.66);
    p.box(x - dx / 2, 1, 0.55, 1.61, h - 2.1, 0.57, stone);
  }
  p.box(w - 12.5, 1, 0.55, 1.61, h - 2.1, 0.57, stone);
  for (const x of [6.15, w - 6.15]) {
    if (x > 7 && frontEnd) portal(f, p, x, 6.16, 8.08, iron);
    else sash(f, p, x, 4.75, 5.43, 12.22, 3, 5, iron, 4);
    sash(f, p, x, 19.18, 5.43, 8.62, 3, 4, iron, 1);
    p.box(x, h - 2.68, 0.31, 12.35, 0.93, 0.85, stone);
    p.box(x, h - 1.92, 0.48, 12.35, 0.56, 1.04, stone);
  }
  return true;
}

function drum(f, p) {
  const { w, h, front, base } = f;
  // The light blue finish belongs only to the faceted drum, including
  // short arcs above the lower parts of the building.
  const east = f.X + (f.u * w) / 2,
    north = f.Y + (f.v * w) / 2;
  if (Math.hypot(east - 4213, north + 6461) < 40 && h + base > 36) {
    f.tone = 0x94b4c6;
    f.kind = "stucco";
    p.box(w / 2, h - 0.33, 0.06, w + 0.12, 0.29, 0.19, 0xa7c1cf);
    if (f.fine)
      for (const height of [10.54, 25.08]) {
        if (height > base + 0.2) p.box(w / 2, height - base, 0.04, w + 0.03, 0.055, 0.09, 0x7799aa);
      }
    return true;
  }
  if (w < 12 || h < 12) return true;
  p.box(w / 2, h - 0.42, 0.24, w, 0.41, 0.51, 0xa29e87);
  p.box(w / 2, 0.08, 0.25, w, 0.79, 0.54, cement);
  if (front) {
    f.tone = 0x9f5b44;
    for (let i = 0; i < 4; i++) {
      const x = (w * (i + 0.5)) / 4;
      for (const j of [0, 1, 2]) {
        if (!i && !j) {
          portal(f, p, 9.6, 7.27, 10.81, steel, "138");
          p.box(9.6, 11.3, 0.72, 10.2, 0.41, 1.57, pale);
        } else sash(f, p, x, 4.44 + 11.93 * j, 8.18, 7.2, 4, 3, steel, 4);
      }
    }
  } else if (faces(f, 329) && w > 55 && h < 15) {
    for (let i = 0; i < 3; i++) sash(f, p, 10.4 + 11.89 * i, 4, 7.38, 7.68, 3, 3, iron, 4);
    shutter(f, p, 47.8, 12.21, 11.87, 0x505653);
  } else if (h > 24) {
    const n = Math.max(1, Math.round(w / 13));
    for (let i = 0; i < n; i++)
      sash(f, p, (w * (i + 0.5)) / n, h - 11.3, Math.min((w / n) * 0.7, 7.23), 6.22, 3, 3, iron, 4);
  }
  return true;
}

// A shorter concrete frame at street level carries a setback screen.
// Its L-shaped top follows two runs of the 2021 height sample.
function perimeter(f, p) {
  const { w, h, front } = f;
  if (w < 9) return true;
  if (front) {
    p.box(73.7, 19.53, -39.97, 88.8, 14.13, 78.27, 0x85919a);
    p.box(57.6, 19.53, -106.48, 137.2, 14.01, 53.03, 0x94a1a7);
    for (const x of [43, 83, 113]) p.column(x, 33.5, -13, 0.95, 6.7, 0xbdc5c6);
    if (near(f)) {
      for (let y = 20.54; y < 33.6; y += 1.03) p.box(73.7, y, -0.63, 88.8, 0.44, 0.64, 0xc8cfd0, -0.002);
      for (let i = 0; i < 6; i++) p.box(29.4 + i * 17.71, 19.7, -0.42, 0.21, 14.04, 0.43, 0xb4bfc4);
    }
  }
  if (f.dist > (f.mobile ? 370 : 510)) return true;
  const n = front ? 8 : Math.max(1, Math.round(w / 19)),
    dx = (w - 2.84) / n;
  p.box(w / 2, 0.02, 0.35, w, 2.74, 0.72, 0xc4b8a5);
  p.box(w / 2, h - 0.34, 0.37, w, 0.44, 0.75, 0xcccbc0);
  for (let i = 0; i < n; i++) {
    const x = 1.42 + (i + 0.5) * dx;
    if (front && i === 3) {
      sash(f, p, x, 1, dx - 1.45, 14.91, 5, 3, 0x3c4d4e, 5);
      portal(f, p, x + 1.94, 9.64, 12.34, iron, "281", 1.03);
      p.box(x + 1.9, 15.97, 1.79, 28.8, 0.53, 3.85, 0x393f43);
      for (const side of [-1, 1]) p.column(x + 1.93 + side * 12.6, 0.03, 3.42, 0.48, 16, steel);
    } else if (i === 0 && !front && w > 120) shutter(f, p, x, dx * 0.72, 13.92);
    else if (!front || i !== 6) sash(f, p, x, 5.58, dx * 0.85, 10.27, 6, 4, 0x394345, 5);
    else p.box(x, 5.58, 0.19, dx * 0.85, 10.27, 0.34, 0xb4a999);
  }
  return true;
}

export function onAlbany(f, p) {
  switch (f.row) {
    case 3736:
      return albanyLoft(f, p);
    case 3773:
      return perimeter(f, p);
    case 4118:
      return plasma(f, p);
    case 17050:
    case 16936:
      return magnet(f, p);
    case 17051:
      return arches(f, p);
    case 15703:
      return drum(f, p);
    case 3931:
    case 4185:
      return works(f, p);
    case 4170:
      return voltage(f, p);
    default:
      return false;
  }
}
