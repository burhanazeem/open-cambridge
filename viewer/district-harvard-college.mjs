// Residential blocks around the Old Yard, Canaday and Massachusetts Avenue.
// Each row follows its own supported wall spans. Windows and entrances are
// located relative to those spans, with smaller details reserved for walking.
import { archTrim, arched, stroke } from "./district-stonework.mjs";
import {
  centres,
  pair,
  green,
  white,
  slate,
  iron,
  limestone,
  granite,
  bronze,
  shade,
  rail,
  ledge,
  sash,
  doorway,
  steps,
  pediment,
  medallion,
} from "./district-harvard-stone.mjs";
import { atDepth, dormers } from "./district-harvard-yard.mjs";

const dorm = (id, name, floors, bearing, tone, options = {}) => ({
  id,
  name,
  floors,
  bearing,
  tone,
  roof: slate,
  kind: "brick",
  use: "residential",
  blank: true,
  ...options,
});
export const collegeStudies = {
  7300: dorm("318-28", "Wadsworth House and west Wigglesworth", 2, 199.9, 0xdfc494, {
    kind: "wood",
    use: "academic",
    frontWidth: 9,
    frontX: -1647.8,
    frontY: -1721.7,
    seams: true,
    roof: 0x675952,
    crown: [24, 0x894537, "brick"],
  }),
  7170: dorm("318-32", "Wigglesworth Hall, middle range", 2, 199.8, 0x914b3b, { seams: true }),
  7027: dorm("318-36", "Wigglesworth Hall, east range", 2, 199.8, 0x874435, { seams: true }),
  7856: dorm("318-11", "Lionel Hall", 2, 103.3, 0x924538, { seams: true, roof: 0x585251 }),
  8028: dorm("318-5", "Mower Hall", 2, 103.3, 0x893e34, { seams: true, roof: 0x645958 }),
  7830: dorm("318-12", "Hollis Hall", 4, 103.1, 0x84483a),
  7983: dorm("318-7", "Stoughton Hall", 4, 102.7, 0x8f513e),
  8018: dorm("318-6", "Holworthy Hall", 4, 192.9, 0x9e5c46),
  7894: dorm("318-2", "Thayer Hall", 5, 282.7, 0x8e4238),
  7528: dorm("318-22", "Weld Hall", 4, 282.9, 0x934538, { roof: 0x48464b }),
  7385: dorm("318-26", "Grays Hall", 4, 13.4, 0x8c4032, {
    frontWidth: 6.9,
    frontX: -1555,
    frontY: -1555,
    roof: 0x594e4a,
  }),
  7897: dorm("318-1", "Canaday Hall, eastern wings", 4, 192.7, 0x965643),
  7938: dorm("318-10", "Canaday Hall, western wings", 4, 192.7, 0xa2624d),
  7972: dorm("318-9", "Canaday Hall, north range", 5, 192.9, 0x975c49),
};

const clay = 0x7f3d30,
  putty = 0xcfc2ae,
  coal = 0x20282b;
const facing = (b, bearing) => Math.abs(b - bearing) < 2;

function woodwork(f, p) {
  const { w, h } = f,
    x = w / 2;
  ledge(p, x, 0.11, w, 1.14, granite);
  ledge(p, x, h - 0.74, w, 0.8, white, 0.88);
  if (f.fine && w > 12)
    for (const k of pair) p.box(x + k * (x - 0.33), 1.25, 0.167, 0.49, h - 1.86, 0.47, white);
}

export function shutters(p, f, x, y, w, h, paint = green) {
  if (f.dist > 376) return;
  const width = w * 0.425;
  for (const k of pair) {
    const a = x + k * (w * 0.51 + width * 0.59 + 0.154);
    p.box(a, y - 0.17, 0.138, width, h + 0.44, 0.142, paint);
    if (!f.fine || f.mobile) continue;
    for (const b of pair)
      stroke(
        p,
        a + b * (width / 2 - 0.149),
        y - 0.09,
        a + b * (width / 2 - 0.149),
        y + h + 0.12,
        0.223,
        0.121,
        coal,
      );
    for (const t of [y, y + h * 0.5, y + h]) stroke(p, a - width / 2, t, a + width / 2, t, 0.23, 0.155, coal);
    if (f.dist < 57)
      for (let j = 1; j < 15; j++)
        stroke(
          p,
          a - width * 0.42,
          y + (h * j) / 15,
          a + width * 0.42,
          y + (h * j) / 15,
          0.215,
          0.059,
          0x43514c,
        );
  }
}

// The two adjoining buildings share one City ID. Wadsworth's front is
// split by a two-foot projection. The upper sash and five small dormers
// recede to the measured planes behind the entrance.
function wadsworth(f, p) {
  const { bearing, w, h } = f,
    x = w / 2;
  if (h > 23.5 && f.X + f.u * x > -1615) {
    f.kind = "brick";
    f.tone = 0x944e3b;
    return wigglesworth(f, p);
  }
  woodwork(f, p);
  if (f.front) {
    steps(p, f, x, 1.26, 7.02, 1.24);
    doorway(p, f, x, 1.24, 4.11, 6.57, coal, white);
    p.box(x, 7.79, 0.29, 4.17, 1.14, 0.083, shade);
    if (f.fine) {
      for (const a of centres(4, x, 0.83)) p.box(a, 7.83, 0.376, 0.072, 1.08, 0.093, putty);
      p.box(x, 4.56, 0.395, 3.21, 0.334, 0.103, white);
    }
    for (const k of pair) {
      const a = x + 2.82 * k;
      p.box(a, 1.22, 0.239, 1.04, 7.84, 0.81, white);
      for (const y of [1.16, 8.84]) p.box(a, y, 0.316, 1.44, 0.437, 0.94, putty);
    }
    ledge(p, x, 9.67, 7.77, 0.67, white, 1.34);
    pediment(p, f, x, 10.77, 9.19, 2.76, 0.373, white, 0xc6a780);
    sash(atDepth(p, -2.26), f, x, 13.65, 3.54, 5.74);
    dormers(f, p);
    return;
  }
  if (w < 5) return;
  const street = facing(bearing, 199.5);
  const wing = h < 14;
  const count = street && !wing ? 2 : Math.max(1, Math.round(w / 9.54));
  const pitch = street && !wing ? 8.89 : w / count;
  const pane = Math.min(3.52, pitch * 0.439);
  for (const a of centres(count, x, pitch)) {
    sash(p, f, a, 3.42, pane, 5.77);
    if (street) shutters(p, f, a, 3.42, pane, 5.77, coal);
    if (wing) continue;
    sash(p, f, a, h - 7.12, pane, 5.77);
    if (street) shutters(p, f, a, h - 7.12, pane, 5.77, coal);
  }
}

function lantern(p, f, x, y) {
  if (!f.fine) return;
  p.box(x, y + 0.11, 0.27, 0.37, 0.57, 0.49, iron);
  p.box(x, y + 0.64, 0.614, 0.168, 0.111, 1.19, iron);
  p.box(x, y + 0.94, 1.02, 0.79, 1.249, 0.79, iron);
  p.box(x, y + 1.11, 1.02, 0.652, 0.913, 0.831, 0xe1cfa9);
  p.box(x, y + 2.136, 1.02, 1.01, 0.189, 1.01, iron);
  p.box(x, y + 2.291, 1.02, 0.659, 0.223, 0.669, iron);
  p.box(x, y + 2.5, 1.02, 0.199, 0.259, 0.181, iron);
}

function paintedEntry(f, p, x, archedCap = false) {
  steps(p, f, x, 1.27, 6.89, 1.24);
  doorway(p, f, x, 1.27, 3.88, 7.11, green, white);
  for (const k of pair) {
    const a = x + k * 2.73;
    p.box(a, 1.27, 0.265, 0.919, 7.92, 0.66, white);
    for (const y of [1.27, 8.52]) p.box(a, y, 0.26, 1.34, 0.51, 0.909, putty);
    if (f.fine) {
      p.box(x + k * 3.215, 1.16, 1.104, 0.111, 2.76, 0.123, iron);
      p.box(x + k * 3.215, 0.08, 2.321, 0.111, 3.19, 0.123, iron);
      p.box(x + k * 3.215, 3.62, 1.33, 2.66, 0.112, 0.111, iron, 0.341, Math.PI / 2);
    }
  }
  p.box(x, 8.39, 0.169, 4.39, 0.79, 0.27, 0x4a453e);
  if (f.fine) for (const a of centres(4, x, 0.85)) p.box(a, 8.41, 0.324, 0.115, 0.78, 0.162, white);
  ledge(p, x, 9.16, 6.97, 1.24, white, 1.03);
  if (archedCap) {
    arched(p, x, 10.34, 0.425, 3.82, 1.83, 10.25, putty);
    archTrim(p, x, 10.34, 0.49, 3.64, 1.72, 0.37, white);
    p.box(x, 10.28, 0.314, 8, 0.19, 0.64, white);
  } else pediment(p, f, x, 10.44, 7.81, 2.35, 0.411, white, putty);
  lantern(p, f, x + 3.82, 7.29);
}

function dormEaves(p, f) {
  const { w, h } = f,
    x = w / 2;
  ledge(p, x, 0.111, w, 1.45, granite);
  ledge(p, x, h - 0.96, w, 0.94, white, 1.32);
  p.box(x, h * 0.51, 0.093, w, 0.47, 0.41, clay);
  if (!f.fine) return;
  p.box(x, h - 1.39, 0.133, w, 0.13, 0.58, putty);
  for (const k of pair) p.box(x + k * (x - 0.381), 1.57, 0.171, 0.276, h - 2.49, 0.359, iron);
  if (!f.mobile && f.dist < 91) {
    const n = Math.ceil(w / 1.6);
    for (const a of centres(n, x, w / n)) p.box(a, h - 1.25, 0.311, 0.411, 0.342, 0.48, putty);
  }
}

function wigglesworth(f, p) {
  const { w, h, bearing, row } = f,
    x = w / 2;
  if (w < 5) return;
  const yard = facing(bearing, 19.8),
    road = facing(bearing, 199.8);
  dormEaves(p, f);
  if (h < 17) {
    if (w > 7) sash(p, f, x, 3.41, 3.36, 6.32);
    return;
  }
  const gable = road && w > 25 && w < 30;
  const count = gable ? 3 : Math.max(1, Math.round(w / 8.49));
  // The academic entrances face the Yard. Along the avenue, the raised
  // pediments interrupt the line of glazed dormers.
  const doors = yard && w > 60 ? (row === 7300 ? 2 : row === 7170 ? 4 : 3) : 0;
  const entry = new Set(centres(doors, count / 2 - 0.5, count / Math.max(doors, 1)).map(Math.round));
  const pitch = w / count;
  for (const [i, a] of centres(count, x, pitch).entries()) {
    const width = Math.min(3.32, pitch * 0.529);
    if (entry.has(i)) paintedEntry(f, p, a, i % 2 === 0);
    else {
      sash(p, f, a, 3.43, width, 6.43);
      if (f.fine) p.box(a, 9.97, 0.095, width + 0.44, 0.45, 0.193, 0xb28c72);
    }
    sash(p, f, a, h - 8.41, width, 6.71);
  }
  if (gable) {
    pediment(p, f, x, h - 0.3, w + 0.44, 9.76, 0.51, white, 0x8f493b);
    medallion(p, x, h + 3.19, 1.688, white, 0x454138, 7, 0.64);
    if (f.fine) {
      stroke(p, x, h + 1.69, x, h + 4.68, 0.71, 0.123, white);
      stroke(p, x - 1.5, h + 3.19, x + 1.5, h + 3.19, 0.71, 0.123, white);
    }
  }
  if (f.front) dormers(f, p);
}

function twins(f, p) {
  const { w, h } = f,
    x = w / 2;
  dormEaves(p, f);
  const count = w > 80 ? 11 : w > 16 ? 3 : 1;
  for (const [i, a] of centres(count, x, w > 80 ? 8.881 : w / count).entries()) {
    if (f.front && (i === 2 || i === 8)) paintedEntry(f, p, a);
    else sash(p, f, a, 3.66, 3.47, 6.63);
    sash(p, f, a, h - 8.19, 3.47, 6.27);
  }
  if (f.front) dormers(f, p);
}

function yardDoor(f, p, x, y = 1.06) {
  doorway(p, f, x, y, 3.81, 7, green, white);
  steps(p, f, x, y, 6.49, 0.99);
  p.box(x, y + 7.16, 0.27, 6.2, 0.4, 0.77, putty);
  p.box(x, y + 7.49, 0.27, 6.81, 0.41, 1.19, white);
  for (const k of pair) {
    p.box(x + 2.531 * k, y, 0.236, 0.744, 7.18, 0.6, white);
    p.box(x + 2.531 * k, y + 6.49, 0.284, 0.97, 0.497, 0.726, putty);
  }
}

// Hollis and Stoughton face across the Old Yard. Their triangular
// pediments span just the center section between two brick returns.
function oldYard(f, p) {
  const { row, h, w, bearing } = f,
    x = w / 2;
  const hollis = row === 7830;
  const center = w > 41 && w < 47;
  const end = w >= 47;
  ledge(p, x, 0.19, w, 0.79, granite);
  ledge(p, x, h - 1.16, w, 1.12, white, 1.54);
  for (const y of [10.27, 20.02, 29.89]) p.box(x, y, 0.139, w, 0.514, 0.39, clay);
  const count = center ? 5 : end ? 4 : 3;
  for (const [i, a] of centres(count, x, w / count).entries()) {
    for (let j = 0; j < 4; j++) {
      const door = center && (i === 0 || i === count - 1);
      if (j === 0 && door) yardDoor(f, p, a);
      else sash(p, f, a, 2.84 + j * 9.69, 3.31, j === 3 ? 5.83 : 6.09);
    }
  }
  if (center) {
    pediment(p, f, x, h - 0.17, w, hollis ? 13.37 : 9.85, 0.48, white, hollis ? 0x894335 : 0x8d4c3b);
    for (const k of pair) medallion(p, x + k * 7.3, h + 3.24, 1.41, white, shade, 6, 0.65);
    sash(atDepth(p, 0.591), f, x, h + 0.22, 2.9, 7.42, white);
  }
  if (end && f.fine && facing(bearing, 193)) p.box(x, 6.84, 0.177, 3.79, 1.51, 0.244, bronze);
}

function holworthy(f, p) {
  const { w, h } = f,
    x = w / 2;
  const large = w > 100,
    count = large ? 15 : 4,
    pitch = w / count;
  ledge(p, x, 0.34, w, 1.44, granite);
  ledge(p, x, h - 1.31, w, 1.28, putty, 1.61);
  for (const y of [13.18, 24.1, 35.03]) p.box(x, y, 0.13, w, 0.36, 0.583, clay);
  for (const [i, a] of centres(count, x, pitch).entries()) {
    const door = f.front && i % 5 === 2;
    if (door) yardDoor(f, p, a, 1.954);
    else {
      sash(p, f, a, 4.64, 3.66, 6.53);
      if (f.fine) p.glass(a, 1.11, 0.188, 2.96, 1.67, 4);
    }
    for (const y of [15.74, 26.74]) sash(p, f, a, y, 3.66, 6.53);
    sash(p, f, a, 37.74, 3.22, 4.35);
  }
}

const lintel = 0xc1a686,
  umber = 0x744738;

// The dormitories built in the 1870s have different trim and silhouette.
// Their darker joinery comes in singles or pairs under splayed brick caps.
function doubleHung(f, p, x, y, w, h, pairing, trim) {
  const width = pairing ? (w - 0.47) / 2 : w;
  const extra = f.fine && !f.mobile && f.dist < 120;
  for (const a of centres(pairing ? 2 : 1, x, width + 0.47)) {
    if (f.dist < 316) {
      const low = y - 0.19,
        high = y + h + 0.19;
      const l = a - width / 2 - 0.147,
        r = a + width / 2 + 0.147;
      p.form(
        [
          [l, low],
          [r, low],
          [r, high],
          [l, high],
        ],
        0.073,
        0x40322c,
      );
    }
    p.glass(a, y, 0.142, width, h, 0);
    if (!f.fine) continue;
    p.box(a, y + h * 0.49, 0.185, width, 0.17, 0.092, umber);
    if (extra) {
      stroke(p, a, y, a, y + h, 0.215, 0.091, bronze);
      for (const j of [0.25, 0.75])
        stroke(p, a - width / 2, y + j * h, a + width / 2, y + j * h, 0.222, 0.078, bronze);
    }
  }
  const left = x - w / 2,
    right = x + w / 2,
    top = y + h + 0.19;
  if (f.dist < 342) p.box(x, y - 0.367, 0.139, w + 0.69, 0.266, 0.474, trim);
  p.form(
    [
      [left - 0.13, top],
      [right + 0.13, top],
      [right + 0.499, top + 0.759],
      [left - 0.499, top + 0.759],
    ],
    0.09,
    trim,
  );
  if (!f.fine) return;
  p.form(
    [
      [x - 0.32, top],
      [x + 0.32, top],
      [x + 0.46, top + 0.89],
      [x - 0.46, top + 0.89],
    ],
    0.127,
    0xd6bb98,
  );
}

function thayer(f, p) {
  const { w, h, bearing } = f,
    x = w / 2;
  const center = h > 60;
  const short = w < 30;
  const entry = facing(bearing, 282.7) && !short;
  ledge(p, x, 0.092, w, 3.31, granite);
  ledge(p, x, h - 1.24, w, 1.23, 0x6e5550, 1.46);
  for (const y of [12.92, 25.28, 37.64, 50]) if (y < h - 3) p.box(x, y, 0.161, w, 0.47, 0.537, 0xba9c7f);
  const count = short ? 2 : center ? 7 : 5,
    pitch = w / count;
  for (const [i, a] of centres(count, x, pitch).entries()) {
    if (short || i === 0 || i === count - 1) {
      if (!f.fine) continue;
      p.glass(a, 1.11, 0.226, 4.48, 1.88, 4);
      for (const k of centres(4, a, 1.02)) stroke(p, k, 1.14, k, 2.97, 0.27, 0.119, iron);
    }
  }
  for (const [i, a] of centres(count, x, pitch).entries()) {
    if (entry && i === (count - 1) / 2) {
      steps(p, f, a, 2.77, 9.24, 1.18);
      doorway(p, f, a, 2.77, 5.68, 8.74, green, putty, 2);
      for (const k of pair) p.box(a + k * 3.64, 2.68, 0.32, 1.18, 9.21, 0.92, putty);
      archTrim(p, a, 12, 0.615, 4.29, 0.91, 0.751, granite);
      p.box(a, 11.64, 0.294, 8.62, 0.889, 1.38, putty);
      for (const k of pair) lantern(p, f, a + k * 4.72, 7.59);
    }
    const paired = short || Math.abs(i - (count - 1) / 2) === 1;
    for (let j = 0; j < (center ? 5 : 4); j++) {
      if (entry && !j && i === (count - 1) / 2) continue;
      doubleHung(f, p, a, 4.67 + j * 12.36, paired ? 6.46 : 3.52, 6.51, paired, lintel);
    }
  }
  if (f.fine && !f.mobile)
    for (const a of centres(Math.round(w / 2.74), x, 2.74))
      p.box(a, h - 2.04, 0.276, 0.72, 0.959, 0.79, umber);
}

function weld(f, p) {
  const { w, h } = f,
    x = w / 2;
  const gable = w > 25 && w < 30;
  const side = w > 50;
  const levels = w > 50 ? 3 : 4;
  const golden = 0xcfac77;
  ledge(p, x, 0.133, w, 1.23, granite);
  for (const y of [11.15, 23.16, 35.18]) p.box(x, y, 0.097, w, 0.681, 0.374, golden);
  if (!side) ledge(p, x, h - 0.677, w, 0.71, umber, 0.89);
  if (w < 9) return;
  const n = w < 13 ? 1 : gable ? 3 : Math.round(w / 11);
  const pitch = w / n;
  for (const [i, a] of centres(n, x, pitch).entries()) {
    const paired = !gable || i === 1;
    for (let level = 0; level < levels; level++) {
      if (f.front && !level && i === 0) {
        steps(p, f, a, 1.14, 7.65);
        doorway(p, f, a, 1.17, 4.46, 8.52, green, lintel);
        arched(p, a, 9.74, 0.247, 3.34, 1.43, 9.62, green);
        archTrim(p, a, 9.71, 0.39, 3.29, 1.51, 0.68, golden);
        continue;
      }
      doubleHung(f, p, a, 4.13 + 12.04 * level, paired ? 6.23 : 3.42, 6.28, paired, golden);
    }
  }
  if (!gable) return;
  // Stepped roof profile measured at the two projecting stair towers.
  for (const k of pair) {
    const offset = x + k * w * 0.3;
    rail(p, x + k * x, h, offset, 59.53, 0.21, 0.54, 0.663, clay);
    rail(p, offset, 59.53, x, 64.87, 0.21, 0.54, 0.663, clay);
    if (f.fine) {
      p.box(x + k * 0.77, 64.37, 0.17, 0.48, 0.93, 0.48, umber);
      rail(p, x + k * 7.08, 59.22, x, 63.48, 0.175, 0.33, 0.46, 0xb47256);
    }
  }
  p.box(x, 54.31, 0.174, w * 0.78, 0.39, 0.52, golden);
  medallion(p, x, 58.03, 1.843, lintel, 0x865a43);
  if (f.fine)
    for (let i = 0; i < 9; i++) {
      const a = (2 * Math.PI * i) / 9;
      stroke(p, x, 58.03, x + 1.51 * Math.cos(a), 58.03 + 1.51 * Math.sin(a), 0.33, 0.155, golden);
    }
}

function grays(f, p) {
  const { w, h, bearing } = f,
    x = w / 2;
  const key = facing(bearing, 13.4);
  const entry = key && w > 6.65 && w < 7.13 && h > 45;
  const attic = h > 46 && h < 51;
  const tower = h > 58;
  const main = w > 9 && w < 11;
  const wing = w > 11;
  const count = w > 16 ? 2 : 1,
    pitch = w / count;
  const levels = tower ? 4 : 3;
  ledge(p, x, 0.139, w, 2.07, granite);
  for (const y of [13.57, 26.28, 38.78]) p.box(x, y, 0.153, w, 0.539, 0.524, 0x8b7665);
  if (!main && !entry && !wing && w < 6.7) return;
  if (entry) {
    steps(p, f, x, 2.39, 7.84, 1.26);
    doorway(p, f, x, 2.41, 5.73, 9.33, green, granite, 2);
    arched(p, x, 11.74, 0.312, 3.07, 0.86, 11.69, green);
    archTrim(p, x, 11.76, 0.352, 3.06, 0.86, 0.43, limestone);
  }
  for (const a of centres(count, x, pitch)) {
    const wide = main || wing;
    if (!entry && f.fine) p.glass(a, 1.01, 0.257, 4.16, 1.53, 4);
    for (let j = entry ? 1 : 0; j < levels; j++)
      doubleHung(f, p, a, 5.31 + 12.71 * j, wide ? 6.23 : 3.62, 6.58, wide, 0x956a54);
    if (attic) {
      p.box(a, 40.36, 0.113, 6.88, 8, 0.47, 0x523932);
      for (const c of centres(2, a, 2.87)) p.glass(c, 41.12, 0.369, 2.47, 5.89, 0);
    }
  }
  if (h > 55 || attic) ledge(p, x, h - 0.82, w, 1, umber, 0.89);
}

// Canaday has small paired openings and a deliberate expanse of plain brick
// between them. A shaded return and ceiling suggest its recessed passages.
function canaday(f, p) {
  const { w, h } = f,
    x = w / 2;
  const count = Math.max(1, Math.round(w / 17));
  const pitch = w / count;
  const levels = h > 47 ? 5 : 4,
    dy = (h - 1.63) / levels;
  const door = w > 64 && f.bearing > 179 && f.bearing < 202;
  p.box(x, h - 0.34, 0.106, w, 0.477, 0.549, 0x555654);
  if (w < 16) return;
  for (const [i, a] of centres(count, x, pitch).entries()) {
    if (door && i === 1) {
      const r = 6.37;
      p.box(a, 0.11, 0.102, 2 * r, 8.4, 0.154, 0x343130);
      p.form(
        [
          [a - r, 0.14],
          [a - 3.19, 1.65],
          [a - 3.19, 6.35],
          [a - r, 8.41],
        ],
        0.26,
        0x533f35,
      );
      p.form(
        [
          [a - r, 8.41],
          [a + r, 8.41],
          [a + 2.98, 6.46],
          [a - 3.19, 6.46],
        ],
        0.27,
        granite,
      );
      p.box(a - 1.75, 1.25, 0.236, 2.53, 5.35, 0.087, 0x404e52);
      p.glass(a + 2.66, 0.39, 0.293, 4.64, 5.92, 1);
      if (f.fine) {
        for (const k of pair) p.box(a + 2.65 + k * 0.759, 0.211, 0.319, 0.218, 6.02, 0.164, iron);
        p.box(a, 8.28, 0.187, 12.83, 0.619, 0.319, putty);
        p.box(a - 0.937, 3.51, 0.359, 0.122, 0.684, 0.104, 0xb19067);
      }
    }
    const width = Math.min(4.2, pitch * 0.272);
    for (let j = 0; j < levels; j++) {
      if (door && !j && i === 1) continue;
      for (const k of pair) {
        const b = a + k * (width / 2 + 0.702),
          y = 2.31 + j * dy;
        if (f.dist < 248) p.box(b, y - 0.24, 0.077, width + 0.48, 6.29, 0.114, 0x674438);
        p.glass(b, y, 0.159, width, 5.77, 0);
        if (f.fine) {
          p.box(b, y - 0.17, 0.174, width + 0.17, 0.198, 0.311, putty);
          p.box(b + width * 0.19 * k, y, 0.18, 0.146, 5.78, 0.101, white);
        }
      }
    }
  }
}

export function drawCollege(f, p) {
  switch (f.row) {
    case 7300:
      wadsworth(f, p);
      break;
    case 7170:
    case 7027:
      wigglesworth(f, p);
      break;
    case 7856:
    case 8028:
      twins(f, p);
      break;
    case 7830:
    case 7983:
      oldYard(f, p);
      break;
    case 8018:
      holworthy(f, p);
      break;
    case 7894:
      thayer(f, p);
      break;
    case 7528:
      weld(f, p);
      break;
    case 7385:
      grays(f, p);
      break;
    case 7897:
    case 7938:
    case 7972:
      canaday(f, p);
      break;
    default:
      return false;
  }
  return true;
}
