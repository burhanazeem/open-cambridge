// 359 Broadway. The nearly matching end pavilions flank a recessed
// schoolyard. The taller slim face on the back of the mesh is a chimney.
import { cornice, sash } from "./district-frontage.mjs";
import { archTrim, arched, disk, rail, stroke } from "./district-stonework.mjs";
import { doorway } from "./neighborhood-market.mjs";
import { millWindow } from "./neighborhood-workshop.mjs";
import { pivot } from "./neighborhood-joinery.mjs";
import { playground } from "./neighborhood-court.mjs";

const stone = 0xd7c4a4,
  light = 0xefe3c6,
  pale = 0xc5af8e,
  charcoal = 0x373431,
  red = 0x914d39,
  iron = 0x272c2b,
  bronze = 0x58483f;

function flight(f, p, x, dir, z) {
  // Steps run along the building so their low ends face the side paths.
  const n = 13,
    landing = 7.72;
  const a = x + dir * (7 + n),
    low = (f.rise?.(a, z) ?? 0) + 0.34;
  const step = (landing - low) / n;
  for (let j = 0; j < n; j++) {
    const height = landing - (j + 1) * step,
      u = x + dir * (7 + j + 0.5);
    p.box(u, low - 0.7, z, 1.013, height - low + 0.73, 7.55, red);
    p.box(u, height, z, 1.08, 0.18, 7.68, pale);
    if (f.fine || j % 2 === 0) p.column(u, height + 0.14, z + 3.62, 0.083, 2.91, iron);
  }
  rail(p, x + dir * 6.7, landing + 3.24, a, low + 3.13, z + 3.62, 0.122, 0.155, iron);
}

function portico(f, p) {
  const { w, h, X } = f,
    x = w / 2;
  const east = X > 2100;
  p.apron(
    [
      [0, 0],
      [w, 0],
      [w, east ? 24.68 : 23.95],
      [0, east ? 24.25 : 22.63],
    ],
    0xb97364,
  );
  p.box(x, 0.07, 3.95, 14.13, 7.69, 8.11, red);
  p.box(x, 7.63, 4.12, 14.78, 0.314, 8.42, light);
  for (const sign of [-1, 1]) {
    const u = x + sign * w * 0.24;
    sash(f, p, u, 10.84, 4.21, 6.46, iron, stone, 1);
    if (f.fine) for (let j = 0; j < 5; j++) p.box(u, 11.03 + j * 1.28, 0.269, 4.07, 0.074, 0.08, bronze);
    disk(p, u, 32.21, 0.21, 2.31, stone);
    disk(p, u, 32.21, 0.237, 1.86, pale);
    if (f.fine)
      for (let j = 0; j < 8; j++) {
        const a = (j * Math.PI) / 4;
        stroke(p, u, 32.21, u + 1.81 * Math.cos(a), 32.21 + 1.81 * Math.sin(a), 0.277, 0.293, light);
      }
    flight(f, p, x, sign, 4.05);
    for (const t of [0.135, 0.391]) {
      const a = x + sign * w * t;
      p.box(a, 8.45, 0.378, 2.15, h - 13.06, 0.99, stone);
      p.box(a, 8.43, 0.472, 2.73, 1.03, 1.31, light);
      p.box(a, h - 5.42, 0.476, 2.85, 1.57, 1.41, light);
      p.box(a, h - 3.84, 0.54, 3.03, 0.37, 1.62, pale);
      p.box(a, h - 1.28, 0.22, 2.64, 1.34, 0.71, stone);
      if (f.fine) {
        for (const dx of [-0.64, 0, 0.64]) p.box(a + dx, 10.42, 0.88, 0.19, h - 16.23, 0.091, pale);
        p.box(a, 8.9, 0.49, 2.94, 0.23, 1.58, pale);
      }
    }
  }
  // Below the stair and above it, the masonry rises uninterrupted.
  if (!east) {
    for (const sign of [-1, 1]) {
      const q = x + sign * w * 0.24;
      p.box(q, 17.89, 0.33, 8.71, 0.68, 1.05, stone);
      for (const k of [-1, 1]) {
        p.box(q + k * 3.01, 9.45, 0.261, 0.672, 8.52, 0.741, stone);
        rail(p, q, 20.48, q + k * 4.21, 18.69, 0.476, 0.46, 1.35, light);
      }
      p.form(
        [
          [q - 3.9, 18.46],
          [q, 20.42],
          [q + 3.9, 18.46],
        ],
        0.522,
        pale,
      );
    }
  }
  const door = pivot(p, x, 0.13, 0, 7.916);
  doorway(f, door, 0, 6.53, 9.12, iron, pale, 1);
  for (const a of [-3.97, 3.97]) {
    door.box(a, 0, 0.31, 1.11, 9.78, 0.963, stone);
    door.box(a, 9.34, 0.41, 1.74, 0.65, 1.24, light);
  }
  door.box(0, 9.94, 0.34, 10.84, 0.76, 1.43, light);
  for (const s of [-1, 1]) rail(door, 0, 12.82, s * 5.42, 10.77, 0.46, 0.46, 1.32, light);
  door.form(
    [
      [-4.91, 10.68],
      [0, 12.54],
      [4.91, 10.68],
    ],
    0.492,
    stone,
  );
  door.sign(0, 8.29, 0.465, 5.94, 0.738, east ? "353 BROADWAY" : "359 BROADWAY", iron, light);
  millWindow(f, p, x, 21.45, 6.52, 13.93, 3, bronze, pale);
  p.box(x, 27.43, 0.386, 6.73, 0.834, 0.365, stone);
  p.box(x, 38.48, 0.414, w, 1.05, 1.51, light);
  p.box(x, 7.88, 0.179, w, 0.61, 0.651, pale);
  // Rounded central balcony on the Antrim end, straight at Fayette.
  const joints = east ? 12 : 1;
  for (let j = 0; j < joints; j++) {
    const ang = east ? ((j + 0.5) / joints - 0.5) * Math.PI : 0;
    const q = pivot(p, x + 6.75 * Math.sin(ang), 8.15 + (east ? 6.75 * Math.cos(ang) : 0), ang);
    const width = east ? 1.814 : 13.51;
    if (east) {
      q.box(0, 2.69, -2.89, width, 5.02, 5.97, red);
      q.box(0, 7.67, -2.96, width + 0.23, 0.31, 6.52, stone);
      q.box(0, 2.26, -3.18, width, 0.51, 6.76, red);
    }
    q.box(0, 10.83, 0.13, width, 0.128, 0.163, iron);
    const n = east ? 4 : 24;
    for (let k = 0; k < n; k++) q.box(width * (k / n - 0.5), 7.92, 0.13, 0.079, 2.97, 0.093, iron);
  }
  if (east) p.column(x, -0.21, 8.15, 13.21, 3.01, red);
  else p.box(x, 9.91, 8.317, 10.93, 0.88, 0.12, iron);
  return true;
}

function tallLight(f, p, x) {
  arched(p, x, 34.54, 0.162, 4.84, 4.22, 17.11, stone);
  archTrim(p, x, 34.54, 0.235, 4.84, 4.22, 0.631, pale);
  arched(p, x, 34.08, 0.211, 3.53, 3.03, 18.05, bronze);
  archTrim(p, x, 34.08, 0.342, 3.53, 3.03, 0.382, light);
  for (const s of [-1, 1]) {
    p.box(x + s * 3.69, 18.15, 0.311, 0.57, 16.03, 0.746, light);
    p.glass(x + s * 1.68, 18.48, 0.314, 3.18, 15.56, 1);
  }
  p.box(x, 17.48, 0.43, 10.91, 0.76, 0.96, stone);
  p.box(x, 18.26, 0.435, 0.273, 18.47, 0.29, light);
  if (f.fine) {
    for (let i = 1; i < 8; i++) p.box(x, 18.31 + 1.97 * i, 0.464, 7.08, 0.106, 0.194, light);
    for (const s of [-1, 1]) p.box(x + s * 1.7, 18.42, 0.437, 0.091, 15.65, 0.177, light);
    for (let j = 0; j <= 8; j++) {
      const a = (j * Math.PI) / 8;
      stroke(p, x, 34.08, x + 3.52 * Math.cos(a), 34.08 + 3.09 * Math.sin(a), 0.516, 0.13, light);
    }
  }
  disk(p, x, 13.68, 0.362, 2.1, stone);
  disk(p, x, 13.68, 0.407, 1.57, iron);
  stroke(p, x, 13.68, x - 0.24, 14.99, 0.436, 0.122, light);
  stroke(p, x, 13.68, x + 1.08, 13.17, 0.437, 0.12, light);
}

function classrooms(f, p) {
  const { w, h, bearing: b } = f;
  const many = w > 130,
    court = f.front,
    returns = w > 103 && w < 108;
  const count = many ? 18 : returns ? 12 : w > 115 ? 13 : 11;
  if (court) playground(f, p);
  const sideExit = returns && b > 270 ? count - 1 : 0;
  const center = (count - 1) / 2;
  for (let i = 0; i < count; i++) {
    const a = ((i + 0.5) * w) / count;
    if (court && i === center) {
      tallLight(f, p, a);
      doorway(f, p, a, 6.82, 9.61, iron, stone, 1);
      p.box(a, 9.52, 0.374, 8.19, 0.71, 1.05, stone);
      continue;
    }
    if (returns && i === sideExit) {
      arched(p, a, 35.31, 0.172, 2.87, 2.94, 20.68, bronze);
      archTrim(p, a, 35.31, 0.331, 2.93, 2.94, 0.48, 0x704135);
      millWindow(f, p, a, 20.78, 5.18, 14.26, 2, iron, pale);
      const door = pivot(p, 0, 0, 0, 3.04);
      doorway(f, door, a, 5.41, 9.62, iron, stone, 1);
      const low = (f.rise?.(a, 6.04) ?? 0) + 0.357;
      for (let j = 0; j < 6; j++) {
        const top = 3.23 - ((3.23 - low) * j) / 6;
        p.box(a, low - 0.24, j * 1.03 + 0.57, 7.61, top - low + 0.24, 1.03, pale);
      }
      for (const u of [a - 3.68, a + 3.68]) {
        const side = pivot(p, u, 0, -Math.PI / 2);
        rail(side, 0.74, 6.13, 6.13, low + 3.33, 0, 0.137, 0.141, iron);
        for (let j = 0; j < 6; j++) {
          const y = 3.23 - ((3.23 - low) * j) / 6;
          p.box(u, y - 0.03, j * 1.03 + 0.61, 0.123, 3.06, 0.116, iron);
        }
      }
      continue;
    }
    for (let k = 0; k < 3; k++) {
      const y = 2.76 + k * 12.94;
      const width = ((k === 0 ? 0.59 : 0.644) * w) / count;
      millWindow(f, p, a, y, width, k === 0 ? 6.63 : 8.63, 2, bronze, stone, 1);
      if (f.fine) {
        p.box(a, y + (k === 0 ? 7.07 : 9.1), 0.159, width + 0.94, 0.814, 0.371, 0x814232);
        if (k === 2) p.box(a, y + 9.11, 0.227, 0.497, 0.854, 0.631, pale);
      }
    }
  }
  p.box(w * 0.5, 11.01, 0.232, w, 0.64, 0.824, stone);
  p.box(w * 0.5, h - 3.47, 0.12, w, 0.53, 0.664, 0x663b2a);
  return true;
}

export function longfellow(f, p) {
  if (f.row !== 6162) return false;
  if (f.w < 8) return true;
  cornice(f, p, stone, 1.32);
  if (f.w < 70) return portico(f, p);
  return classrooms(f, p);
}
