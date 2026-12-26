// The Dreyfus and Landau buildings share I. M. Pei's deeply recessed
// concrete grids. Follow their different sequences of service walls,
// transverse bands, open pilotis and dark stair windows.
import { surface } from "./district-mit-roofs.mjs";

export const peiStudies = {
  4092: {
    id: "668-18",
    name: "Camille Edouard Dreyfus Building",
    kind: "concrete",
    tone: 0xb9b5a7,
    use: "lab",
    floors: 5,
    bearing: 156,
    blank: true,
    roof: 0x958f83,
  },
  4182: {
    id: "668-66",
    name: "Ralph Landau Building",
    kind: "concrete",
    tone: 0xbcb3a8,
    use: "lab",
    floors: 5,
    bearing: 155,
    blank: true,
    roof: 0x938d83,
  },
};

const cement = 0xb8b2a6,
  sun = 0xc8c2b5,
  under = 0x716f67,
  steel = 0x414443;
const pitch = 12.17,
  head = 8.64;
const datum = (i) => 1.23 + i * pitch;

function joints(f, p) {
  const { w, h, fine } = f;
  p.box(w / 2, 0.09, 0.14, w, 0.94, 0.51, 0x918d86);
  p.box(w / 2, h - 0.24, 0.12, w, 0.26, 0.38, 0x838079);
  // Reveal an expansion joint on each course of the flanking cores.
  for (let i = 1; i < 6; i++) p.box(w / 2, datum(i) - 0.66, 0.064, w, 0.078, 0.112, 0x86857d);
  if (fine) for (let x = 12; x < w - 3; x += 12.5) p.box(x, 0.69, 0.046, 0.063, h - 1.12, 0.086, 0xa09d93);
}

function squareBays(f, p, left, width, n) {
  const module = width / n;
  const near = f.dist < (f.mobile ? 208 : 371);
  // A continuous back lining in shade and one pier per bay. Preserve the
  // silhouette without separate mullions on every room in distant views.
  for (let i = 0; i < 5; i++) {
    const y = datum(i);
    p.box(left + width / 2, y, 0.146, width, head + 0.24, 0.088, 0x444b48);
    const x = left + width / 2;
    p.box(x, y + head, 0.74, width, 1.25, 1.56, under);
    p.box(x, y + head + 0.34, 1.03, width, 2.73, 1.27, cement);
    p.box(x, y - 0.57, 1.03, width, 0.53, 1.39, sun);
    for (let j = 0; j < n; j++) {
      const cx = left + module * (j + 0.5);
      const opening = module - 1.06;
      p.glass(cx, y + 0.14, 0.27, opening, head - 0.23, i === 0 ? 1 : 5);
      if (near) {
        p.box(cx, y + 0.03, 0.61, opening, 0.27, 0.83, steel);
        if (f.fine) p.box(cx - opening * 0.154, y + 0.16, 0.39, 0.125, head - 0.37, 0.19, steel);
      }
    }
  }
  for (let i = 0; i <= n; i++) {
    const x = left + i * module;
    p.box(x, 0.54, 0.85, 1.22, datum(4) + head - 0.43, 1.46, cement);
    if (f.fine) {
      p.box(x + 0.5, 0.71, 0.71, 0.22, datum(4) + head - 0.71, 1.39, 0x918f84);
      p.box(x - 0.58, 0.69, 0.77, 0.16, datum(4) + head - 0.69, 1.47, sun);
    }
  }
  p.box(
    left + width / 2,
    datum(4) + head + 2.85,
    0.83,
    width + 1.1,
    f.h - datum(4) - head - 2.85,
    1.74,
    cement,
  );
}

function ribbon(f, p, x, width, level, beam = true) {
  const y = datum(level),
    center = x + width / 2;
  const n = Math.max(1, Math.round(width / 4.21)),
    span = width / n;
  p.box(center, y, 0.14, width, head, 0.163, steel);
  for (let j = 0; j < n; j++) {
    const cx = x + (j + 0.5) * span;
    p.glass(cx, y + 0.12, 0.27, span - 0.11, head - 0.35, 5, 0.64);
    if (f.fine) p.box(cx - span / 2, y, 0.38, 0.136, head, 0.34, steel);
  }
  p.box(center, y, 0.57, width, 0.34, 0.73, 0x504d44);
  p.box(center, y + head - 0.25, 0.49, width, 0.29, 0.78, 0x555447);
  if (beam) {
    // Express the inset beam and projecting lintels at the ends.
    p.box(center, y + head, 0.63, width, 1.9, 1.32, 0x88867d);
    p.box(center, y + head + 1.17, 1.32, width - 2.13, 1.34, 1.08, cement);
    for (const k of [-1, 1]) {
      p.box(center + k * (width * 0.5 - 3.33), y + head - 0.24, 0.99, 6.66, 2.98, 2.18, sun);
    }
  }
}

function lobby(f, p, start, width) {
  const bays = Math.max(2, Math.round(width / 5.2)),
    dx = width / bays;
  p.box(start + width * 0.5, 0.2, 0.15, width, 12.21, 0.25, 0x2f302e);
  for (let j = 0; j < bays; j++) {
    const x = start + dx * (j + 0.5);
    const door = Math.abs(x - start - width / 2) < 6.1;
    p.glass(x, 0.58, 0.31, dx - 0.15, 10.87, door ? 5 : 4, 0.53);
    if (f.fine) {
      p.box(x - dx / 2, 0.52, 0.42, 0.19, 10.94, 0.31, steel);
      if (door) p.box(x, 3.13, 0.67, 0.113, 2.21, 0.14, 0xc3b798);
    }
  }
  p.box(start + width * 0.5, 11.52, 1.24, width, 0.87, 2.57, under);
  p.box(start + width * 0.5, 12.07, 1.36, width, 1.18, 2.75, cement);
  for (const k of [0.072, 0.928]) {
    p.box(start + width * k, 0.19, 1.32, 1.31, 11.62, 2.57, 0xaca99d);
  }
  if (f.fine) for (let x = 3; x < width; x += 10.93) p.column(start + x, 11.43, 1.61, 0.58, 0.12, 0xd5cdb7);
}

function slit(f, p, x, width) {
  for (let i = 1; i < 5; i++) {
    const y = datum(i);
    p.glass(x, y, 0.18, width, head, 4, 0.5);
    p.box(x, y - 0.19, 0.38, width + 0.11, 0.22, 0.82, steel);
    p.box(x + width / 2, y, 0.43, 0.46, head, 0.94, under);
    if (f.fine) p.box(x - width / 2, y, 0.5, 0.43, head, 1.13, cement);
  }
}

export function dreyfus(f, p) {
  if (f.w < 3 || f.h < 63) return false;
  const { w, bearing } = f;
  joints(f, p);
  if (f.front) {
    lobby(f, p, 0, w);
    for (let i = 1; i < 5; i++) ribbon(f, p, 1.34, w - 2.68, i);
  } else if (bearing < 90 && w < 107) {
    // Stair core at the open south end, facing McDermott Court.
    lobby(f, p, 0, w - 1.35);
    slit(f, p, 22.7, 3.61);
    slit(f, p, 31.18, 6.28);
    slit(f, p, 49.27, 3.72);
    for (let i = 1; i < 5; i++) {
      p.box(26.21, datum(i), 0.79, 2.5, head, 1.72, cement);
      p.box(27, datum(i) + head, 0.82, 19.65, 1.21, 1.8, 0x939084);
    }
  } else if (bearing < 90) {
    squareBays(f, p, 1.23, w - 10.41, 18);
  } else if (w > 240) {
    squareBays(f, p, 8.91, w - 83.71, 20);
    slit(f, p, w - 47.44, 3.65);
    slit(f, p, w - 25.76, 6.17);
    lobby(f, p, w - 66.72, 66.72);
  } else if (w > 16) {
    for (let i = 0; i < 5; i++) ribbon(f, p, 0.97, w - 1.94, i, false);
  }
  return true;
}

// Narrow vent risers on the measured triangular mechanical penthouse.
function risers(f, p) {
  const { local } = surface(f, p);
  for (const [a, b] of [
    [6191, -6186],
    [6234, -6180],
    [6274, -6174],
  ]) {
    const [x, z] = local(a, b);
    p.column(x, 74.39, z, 2.24, 5.42, 0x828680);
    p.column(x, 79.52, z, 3.12, 3.78, 0xb6bab7);
    p.column(x, 83.15, z, 3.25, 0.29, 0x727977);
  }
}

export function landau(f, p) {
  if (f.w < 3 || f.h < 63) return false;
  const { w, bearing } = f;
  joints(f, p);
  if (f.front) {
    // South elevation. The broad horizontal band at the point of the
    // wedge continues on the adjoining short return toward Ames Street.
    risers(f, p);
    squareBays(f, p, 3.64, w - 39.18, 19);
    for (let i = 2; i < 5; i++) ribbon(f, p, w - 35.3, 35.3, i, false);
    lobby(f, p, w - 35.25, 35.25);
  } else if (w > 200) {
    // On the north side a service block separates the court windows
    // from the link toward Biology.
    squareBays(f, p, 34.3, w - 72.63, 17);
    slit(f, p, w - 14.4, 7.61);
  } else if (w > 30 && bearing > 223) {
    lobby(f, p, 0, w);
    for (let i = 1; i < 5; i++) ribbon(f, p, 0.75, w - 1.5, i, false);
  } else if (w > 22) {
    slit(f, p, w * 0.34, 6.12);
    for (let i = 2; i < 5; i++) ribbon(f, p, w * 0.57, w * 0.43, i, false);
  }
  return true;
}
