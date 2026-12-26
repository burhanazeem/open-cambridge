// First Parish on Church Street and Memorial Church opposite Widener.
// Dimensions in feet come from the two *different* tower meshes in E-3.
// See walk/DISTRICT-HARVARD.md for camera directions and source photographs.
import {
  white,
  limestone,
  granite,
  iron,
  shade,
  pair,
  centres,
  rail,
  ledge,
  arch,
  medallion,
  archedLight,
  sash,
  doorway,
  steps,
  porticoColumn,
  pediment,
} from "./district-harvard-stone.mjs";

const paint = 0xece5d5;
const red = 0x862a30;
const slateBlue = 0x415364;
const chancel = 0x572d26;

// For the upper belfries the footprint normals are unreliable. Draw the four
// visible returns from the single supported south/east elevation. q measures
// quarter turns about the measured centre of the stage.
function stage(p, x, z, q, depth) {
  const angle = (q * Math.PI) / 2,
    co = Math.cos(angle),
    si = Math.sin(angle);
  return {
    box(u, y, v, w, h, d, c, a = 0) {
      p.box(x + co * u + si * (v + depth), y, z + co * (v + depth) - si * u, w, h, d, c, a, angle);
    },
  };
}

// Each of the six lancets has alternating blue and amber glass. Lead cames
// cross one another in a diamond, interrupted at the two heavier transoms.
function tracery(p, f, x, y, w, h, lights, hero = false) {
  const r = w / 2,
    rise = w * 0.54,
    t = hero ? 0.39 : 0.32,
    end = y + h - rise,
    cell = w / lights;
  const fine = f.fine && (!f.mobile || hero);
  const { box } = p;
  box(x, y, 0.116, w, end - y, 0.124, 0x273543);
  ledge(p, x, y - 0.5, w + 1, 0.52, limestone);
  arch(p, x, end, r, rise, t, paint, slateBlue, true, fine ? 7 : 4);
  for (const k of pair) box(x + k * r, y, 0.258, t, end - y, 0.34, paint);
  const divisions = hero ? 3 : 2;
  const band = (end - y) / divisions;
  const glass = [0x465978, 0x566b7f, 0x3b5665, 0x3a475b, 0x516878];
  for (const [i, u] of centres(lights, x, cell).entries()) {
    if (i) box(u - cell / 2, y, 0.256, 0.165, end - y, 0.17, paint);
    if (fine) {
      for (let j = 0; j < divisions; j++) {
        const start = y + j * band;
        box(u, start + 0.12, 0.198, cell - 0.18, band - 0.18, 0.047, glass[(i * 3 + j) % 5]);
        if (hero && !f.mobile) {
          const dh = (band - 0.26) / 3,
            hw = (cell - 0.18) / 2;
          for (let a = 0; a < 3; a++)
            for (const side of pair) {
              const low = start + 0.11 + dh * a;
              rail(p, u - hw * side, low, u + hw * side, low + dh, 0.227, 0.055, 0.058, 0xa8a89a);
            }
          box(
            u,
            start + band * 0.5 - 0.17,
            0.278,
            0.34,
            0.34,
            0.06,
            (i + j) % 2 ? 0xb18251 : 0x8a5142,
            Math.PI / 4,
          );
        }
      }
      for (const k of pair) rail(p, u + k * cell * 0.5, end, u, end + 0.87 * cell, 0.304, 0.14, 0.13, paint);
    }
  }
  for (let j = 1; j < divisions; j++) box(x, y + j * band - 0.08, 0.29, w, 0.26, 0.24, paint);
  if (fine) {
    for (const side of pair) {
      rail(p, x, end + 0.98 * cell, x + r * 0.5 * side, end + rise * 0.58, 0.281, 0.155, 0.18, paint);
      rail(p, x + r * 0.5 * side, end + rise * 0.58, x, end + rise, 0.281, 0.155, 0.18, paint);
    }
    box(x, end + 0.88 * cell, 0.285, 0.145, rise - 0.88 * cell, 0.159, white);
  }
}

function dial(p, f, x, y) {
  const r = 3.22,
    tone = 0xe4c088;
  medallion(p, x, y, r, 0x907a4d, 0x391c20, f.fine ? 11 : 7, 0.39);
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    p.box(x + Math.cos(a) * 2.65, y + Math.sin(a) * 2.65 - 0.086, 0.533, 0.59, 0.17, 0.16, tone, a);
  }
  rail(p, x, y, x + 2.2, y + 1.13, 0.58, 0.165, 0.12, tone);
  rail(p, x, y, x - 1.48, y + 0.84, 0.59, 0.211, 0.139, tone);
  p.box(x, y - 0.22, 0.67, 0.44, 0.44, 0.16, tone, Math.PI * 0.25);
}

function belfry(p, f) {
  const x = f.w / 2;
  // Project the 26.8 ft deep square belfry. Its two short, visible lower
  // returns have separate wall frames, but the full upper tier has none.
  for (let i = 0; i < 4; i++) {
    const t = stage(p, x, -13.39, i, i % 2 ? 13.96 : 13.4);
    const { box } = t;
    box(0, 54.6, 0.16, 26.85, 0.43, 0.82, limestone);
    box(0, 72.98, 0.19, 27.42, 0.44, 0.89, granite);
    box(0, 73.34, 0.26, 27.63, 1.1, 1.46, paint);
    box(0, 58.91, 0.095, 12.55, 11.3, 0.142, 0x25272c);
    for (const a of centres(7, 0, 2.08)) box(a, 58.8, 0.302, 0.3, 11.72, 0.31, paint);
    for (const y of [58.37, 70.29]) box(0, y, 0.24, 13.29, 0.53, 0.74, paint);
    if (f.fine) {
      for (const a of centres(6, 0, 2.08))
        for (const k of pair) rail(t, a, 69.82, a + k * 1.06, 68.5, 0.31, 0.18, 0.21, paint);
      for (let j = 0; j < 13; j++) box(0, 59.52 + j * 0.69, 0.189, 12.41, 0.165, 0.105, 0x4c4541);
    }
  }
}

function parishEntry(p, f, x) {
  steps(p, f, x, 2.94, 13.45, 0.87);
  doorway(p, f, x, 2.96, 7.9, 8.3, red, limestone, 2);
  arch(p, x, 11.23, 3.95, 2.21, 0.57, white, red, true, 6, 0.39);
  for (const k of pair) {
    const a = x + 5.35 * k;
    p.box(a, 2.92, 0.31, 1.03, 10.64, 0.81, paint);
    for (const level of [2.96, 10.45, 12.87]) p.box(a, level, 0.36, 1.46, 0.47, 1.03, limestone);
    rail(p, x + k * 4.8, 13.69, x, 14.6, 0.48, 0.39, 0.82, white);
    if (f.fine) {
      p.box(x + k * 9.58, 4.42, 0.25, 2.24, 3.81, 0.51, iron);
      for (let a = 0; a < 5; a++) p.box(x + k * 9.58, 5 + a * 0.455, 0.522, 1.65, 0.113, 0.085, limestone);
    }
  }
}

function parishHouse(p, f) {
  const { w, h, bearing } = f,
    x = w / 2;
  if (w < 4.5) return;
  // The attached parish house has a darker fieldstone-and-ashlar frontage.
  f.kind = "stone";
  f.tone = 0xb3a38b;
  ledge(p, x, 1.15, w, 0.55, limestone);
  ledge(p, x, h - 0.75, w, 0.7, limestone);
  const count = Math.max(1, Math.floor(w / 8));
  const porch = bearing > 162 && bearing < 180 && w > 21;
  for (const a of centres(count, x, w / count)) {
    if (porch && Math.abs(a - x) < 4) {
      doorway(p, f, x, 0.75, 6.4, 9.18, red, granite, 2);
      arch(p, x, 9.96, 3.44, 1.44, 0.56, limestone, shade, true);
      steps(p, f, x, 0.75, 8.25);
    } else if (w > 5) archedLight(p, f, a, 3.72, Math.min(4, w * 0.53), 8.2, limestone, 4);
    if (h >= 24 && w > 5) archedLight(p, f, a, 16.43, Math.min(4, w * 0.53), 7.1, limestone, 4);
  }
}

export function parish(f, p) {
  const { w, h, bearing } = f,
    x = w / 2;
  if (w < 4.5) return;
  if (h > 70 && f.front) {
    parishEntry(p, f, x);
    tracery(p, f, x, 15.21, 12.39, 30.69, 6, true);
    dial(p, f, x, 50.36);
    belfry(p, f);
    for (const side of pair) p.box(x + side * (x - 0.55), 0.4, 0.212, 0.84, 73.2, 0.52, paint);
  } else if (h > 70) {
    // Keep the tower louvres and belt course continuous above the gables.
    tracery(p, f, x, 7.73, 5.11, 25.16, 3);
    ledge(p, x, 2.38, w, 0.68, granite);
  } else if ((w > 75 && h > 30) || (w > 19 && w < 24 && bearing < 90)) {
    ledge(p, x, 0.46, w, 2.35, granite);
    ledge(p, x, h - 1.11, w, 1.2, paint, 1.22);
    const nave = w > 75;
    const n = nave ? 3 : 1;
    for (const a of centres(n, x, w * 0.242)) tracery(p, f, a, 6.25, nave ? 9.41 : 7.65, 23.85, nave ? 4 : 3);
    if (nave) {
      for (const k of pair)
        for (const a of [x + k * w * 0.382, x + k * (x - 0.73)]) {
          p.box(a, 2.82, 0.21, 1.13, h - 3.43, 0.59, paint);
          p.box(a, h - 2.1, 0.25, 1.72, 1.34, 0.76, white);
        }
      for (const k of pair) sash(p, f, x + k * w * 0.44, 22.16, 4.18, 6.31, paint, 4);
    } else {
      // Front return on Mass Ave, projected trim at the street corner.
      p.box(x, 1.68, 0.18, w - 0.69, 0.43, 0.56, white);
    }
  } else parishHouse(p, f);
}

function memorialTower(p, f) {
  const x = f.w / 2;
  // Capped portions in the 2010 tile are offset independently. The lower
  // brick shaft sits 28 ft behind the south portico. Each stage narrows.
  for (let q = 0; q < 4; q++) {
    const b = stage(p, x - 0.16, -28.05, q, q % 2 ? 14.5 : 14.6);
    b.box(0, 93.57, 0.31, 29.64, 1.36, 1.23, white);
    b.box(0, 92.77, 0.14, 28.89, 0.72, 0.79, granite);
    b.box(0, 68.4, 0.16, 8.72, 16.75, 0.54, white);
    b.box(0, 68.91, 0.42, 7.75, 15.76, 0.18, 0x625452);
    arch(b, 0, 84.59, 4.13, 4.09, 0.39, white, 0x756462, false, 4, 0.44);
    if (f.fine) {
      for (let a = 0; a < 22; a++) b.box(0, 69.44 + a * 0.699, 0.523, 7.6, 0.24, 0.149, 0xb4a795);
      b.box(0, 69.05, 0.56, 0.292, 15.8, 0.41, paint);
    }
    const t = stage(p, x - 0.47, -28.1, q, 9.84);
    t.box(0, 95.14, 0.19, 20.45, 2.1, 1.08, white);
    t.box(0, 99.56, 0.31, 20.12, 0.86, 1.11, white);
    t.box(0, 123.53, 0.1, 20.13, 1.07, 0.83, limestone);
    t.box(0, 124.52, 0.19, 20.77, 1.1, 1.36, white);
    t.box(0, 101.14, 0.11, 10.08, 14.48, 0.61, iron);
    arch(t, 0, 115.59, 5, 5.1, 0.55, white, iron, false, 4, 0.523);
    if (f.fine) {
      for (const k of pair) {
        t.box(k * 7.59, 100.96, 0.25, 2.14, 21.92, 1.01, white);
        t.box(k * 7.59, 121.46, 0.42, 2.64, 1.05, 1.16, limestone);
      }
    }
    const c = stage(p, x - 0.24, -28.26, q, 7.2);
    c.box(0, 126.1, 0.15, 14.84, 0.95, 0.85, granite);
    c.box(0, 130.15, 0.14, 5.7, 10.38, 0.39, limestone);
    c.box(0, 145.63, 0.17, 15.11, 1.35, 0.94, white);
  }
}

// Both porches are modelled as solid projections by the City. A dark
// back panel and free-standing Doric columns suggest the depth of the
// recessed entrances without moving the structural or collision surface.
function memorialPorch(p, f, south) {
  const { w, h } = f,
    x = w / 2,
    plinth = 4.22,
    shaft = h - 6.16 - plinth;
  const { box } = p;
  steps(p, f, x, plinth, w - 1.45, 1.73);
  box(x, plinth, 0.112, w - 0.45, shaft, 0.22, chancel);
  for (const a of centres(4, x, w * 0.285)) porticoColumn(p, f, a, plinth, 3.44, 4.16, shaft);
  for (const a of centres(3, x, w * 0.285)) {
    const main = Math.abs(a - x) < 0.1;
    if (south && !main) {
      archedLight(p, f, a, 10.9, 5.22, 12.72, paint, 4);
    } else {
      const dw = main ? 7.76 : 6.87,
        dh = main ? 13.05 : 11.91;
      doorway(p, f, a, plinth, dw, dh, 0x3e5f60, white, 2);
      arch(p, a, plinth + dh, dw / 2, dw / 2, 0.49, white, shade, false, 6, 0.316);
      if (f.fine)
        for (let i = 1; i < 8; i++) {
          const rad = (i * Math.PI) / 8;
          rail(
            p,
            a,
            plinth + dh,
            a + dw * 0.5 * Math.cos(rad),
            plinth + dh + dw * 0.5 * Math.sin(rad),
            0.369,
            0.133,
            0.159,
            paint,
          );
        }
    }
  }
  box(x, 24.62, 0.25, 9.33, 4.1, 0.54, limestone);
  if (f.fine) for (let i = 0; i < 5; i++) box(x, 25.25 + i * 0.65, 0.55, 7.29, 0.11, 0.1, 0x99816c);
  box(x, h - 6.3, 2.66, w, 5.92, 6.16, 0xbab09c);
  for (const y of [h - 6.31, h - 5.05, h - 1.55]) box(x, y, 2.71, w + 0.23, 0.67, 6.31, white);
  pediment(p, f, x, h - 0.55, w + 0.63, 14.57, 5.91, white, 0xd4cbbc);
  if (f.fine) for (const a of centres(16, x, w / 16)) box(a, h - 1.93, 6.02, 0.58, 0.64, 0.55, white);
  if (south) memorialTower(p, f);
}

export function memorial(f, p) {
  const { w, h, bearing } = f,
    x = w / 2;
  if (w < 5) return;
  if (f.front || (w > 52 && w < 55 && Math.abs(bearing - 283) < 1)) {
    memorialPorch(p, f, f.front);
    return;
  }
  ledge(p, x, 0.28, w, 2.22, granite);
  ledge(p, x, h - 1.42, w, 1.5, white, 1.11);
  p.box(x, h - 5.85, 0.19, w, 4.45, 0.51, 0x625449);
  if (w < 14) return;
  const isPorticoSide = (w > 33 && w < 37 && bearing > 100 && bearing < 290) || (w > 22 && w < 25);
  if (isPorticoSide) {
    p.box(x, 2.55, 0.14, w - 0.54, h - 8.49, 0.27, chancel);
    for (const k of pair) porticoColumn(p, f, x + k * w * 0.345, 2.45, 1.11, 3.57, h - 8.28);
    archedLight(p, f, x, 10.2, 6.47, 13.62, white, 4);
  } else {
    const n = Math.max(1, Math.round(w / 16));
    for (const a of centres(n, x, w / n))
      archedLight(p, f, a, 8.2, Math.min(6.65, w * 0.42), 21.05, paint, 4);
  }
}
