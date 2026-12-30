// Pilgrim Street, Auburn Court. The City surface model closes the five
// balconies to grade. Use the deck plan, 2021 heights and visible
// setbacks on copies of these two solids only.
import { signature } from "./homes/roof-levels.mjs";
import { site, facing, ground, ink, granite } from "./neighborhood-east-joinery.mjs";
import { rail } from "./district-stonework.mjs";
import { pivot } from "./neighborhood-joinery.mjs";
import { letters, light } from "./shopfronts/joinery.mjs";

export const pilgrim = {
  4299: site("665-9", "41 Pilgrim Street", "wood", 0xeacb90, 3, 219.45, "residential", {
    sourceParcels: "[[8959,89.695],[12688,10.305]]", sourceDate: "2010-04-14", sourcePeak: 32.22, sourceHeight: 32.5,
    frontWidth: 22.92, upper: true, section: true, minW: 2, minH: 5, requiresTerrain: true,
    roof: 0xecebe6, seams: true, displayShape: fortyOne,
    streetView: [2456, -5976, 2481, -5961, 12.3],
    exteriorNote: "The 1997 street photograph shows the entry to 41, blue sash, recessed top floor and white railings. City decks, the 2021 scan and the 2026 aerial guide the open balconies, roof heights and solar rows. Hidden openings, current colors, steps, branches and fittings are estimates.",
  }),
  4290: site("665-10", "46–48 Pilgrim Street", "wood", 0xd9d3bb, 3, 38.65, "residential", {
    sourceParcels: "[[8959,100]]", sourceDate: "2018-04-12", sourcePeak: 30.911, sourceHeight: 33.3,
    frontWidth: 24.31, upper: true, section: true, minW: 2, minH: 5, requiresTerrain: true,
    roof: 0xf2f0e9, seams: true, displayShape: paired,
    streetView: [2419, -5948, 2389, -5963, 11.4],
    exteriorNote: "The City maps separate addresses under the two street balconies and a third deck on the court. The 2021 scan guides heights, the 2026 aerial the solar rows. The doors, window layout, railings, nearby branches, siding and colors are an interpretation of the complex. The rear link retains its survey shape.",
  }),
};

// The numbers below index the original tile. Reuse each inside corner of a
// former deck as its new jamb. No base shift or change to collision, picking
// footprints, the distant city or the source used for Geometry.
function copy(shape, base) {
  const v = shape.vertices.slice(), tris = [];
  function at(i, a, b = a, t = 0) {
    for (const k of [0, 1]) v[3 * i + k] = v[3 * a + k] * (1 - t) + v[3 * b + k] * t;
  }
  function offset(a, b, depth, corners) {
    const dx = v[3 * b] - v[3 * a], dy = v[3 * b + 1] - v[3 * a + 1];
    const t = depth / Math.hypot(dx, dy);
    for (const i of corners) {
      v[3 * i] -= t * dy;
      v[3 * i + 1] += t * dx;
    }
  }
  function height(z, ...corners) {
    for (const i of corners) v[3 * i + 2] = base + z;
  }
  function keep(first, last) {
    tris.push(...shape.index.subarray(3 * first, 3 * (last + 1)));
  }
  function quad(a, b, c, d) {
    tris.push(a, b, c, a, c, d);
  }
  return { at, offset, height, keep, quad, tris, finish: () => ({ ...shape, vertices: v, index: new Uint32Array(tris) }) };
}

function fortyOne(shape, { base }) {
  if (base !== 8.292486190795898 || signature(shape) !== 3744052776) return shape;
  const { at, offset, height, keep, quad, tris, finish } = copy(shape, base);
  height(31.69, 0, 2, 5, 7, 11, 13, 18, 20);
  height(23.39, 6, 8, 9, 12, 17, 21, 23, 26, 28);
  // The deck starts 22.92 ft from the end. Meet the inset upper wall
  // exactly at its two ends, preserving its slight angle in plan.
  at(15, 25, 15, 22.92 / 31.689);
  at(17, 15);
  at(27, 12, 14, (22.92 - 2.09) / 29.37);
  at(28, 27);
  at(29, 14);
  at(30, 8);
  height(0.047, 30);
  // The two curb faces are 1.8–2.3 ft forward of the parcel outline.
  // The upper floor scan starts behind the model by the same amount.
  offset(25, 15, 1.82, [11,12,13,14,15,16,17,18,19,20,25,26,27,28,29]);
  offset(25, 15, 1.31, [0,1,2,3,4,5,6,7,8,9,10,30]);
  offset(25, 15, 0.77, [21,22,23,24]);
  keep(0, 10);
  quad(12, 28, 13, 11);
  tris.push(28, 14, 13);
  quad(15, 27, 28, 17);
  quad(27, 29, 14, 28);
  quad(29, 16, 18, 14);
  tris.push(14, 18, 13);
  keep(17, 26);
  // Courtyard balcony between the rear return and the narrow stair.
  quad(10, 30, 8, 9);
  quad(30, 24, 21, 8);
  keep(33, 38);
  quad(26, 17, 28, 12);
  keep(41, 44);
  // Close the underside at the two new notches.
  tris.push(25,22,24, 25,24,30, 25,30,10, 25,10,15, 15,10,27, 27,10,29,
    29,10,4, 29,4,19, 29,19,16, 4,3,19, 1,3,4);
  return finish();
}

function paired(shape, { base }) {
  if (base !== 10.000110626220703 || signature(shape) !== 1636649141) return shape;
  const { at, offset, height, keep, quad, tris, finish } = copy(shape, base);
  height(30.83, 28, 30, 32, 34, 35, 38, 41, 44);
  // 46 and 48 are different widths. The full-height wall in the City
  // tile runs through both projecting rooms. Keep only the exposed spans.
  for (const [i, x] of [[4, 21.42], [6, 31.58], [12, 53.13]]) {
    at(i, 29, 31, x / 61.285);
    at(i + 1, i);
  }
  // Here the mismatch goes in the other direction. The address and
  // deck lines, return of fence 15153 and scan put the building nearer
  // the street. Stop the adjustment before the neighboring link.
  offset(29, 31, -1.68, [0,1,2,3,4,5,6,7,8,9,10,11,12,13,29,30,31,32,33,34,35,36,50,51]);
  offset(29, 31, -3.11, [16,17,18,19,21,23,24,26,28,44,45]);
  keep(0, 1);
  quad(3, 5, 4, 1);
  quad(5, 7, 6, 4);
  quad(7, 8, 9, 6);
  keep(8, 9);
  quad(10, 13, 12, 11);
  quad(13, 31, 51, 12);
  keep(14, 17);
  quad(24, 23, 21, 26);
  quad(18, 50, 30, 28);
  // Retain the short upper edge at each change of depth.
  tris.push(50,4,30, 4,6,30, 6,12,32, 12,51,32, 6,32,30);
  quad(31, 33, 34, 51);
  tris.push(51, 34, 32);
  keep(32, 39);
  // Split the two existing long vertical edges at the adjoining ledges.
  tris.push(43, 44, 42, 42, 44, 41);
  keep(41, 43);
  tris.push(16, 18, 21, 18, 28, 21);
  keep(45, 55);
  quad(2, 1, 4, 50);
  quad(9, 11, 12, 6);
  // Preserve the full link towards the adjoining building as surveyed.
  keep(66, 73);
  tris.push(0,19,16, 7,45,13, 39,49,46, 31,37,36, 36,33,31, 7,10,8,
    5,3,0, 0,16,23, 49,39,43, 37,31,39, 10,7,13, 5,0,23, 43,39,45,
    45,31,13, 24,5,23, 31,45,39, 5,24,7, 45,7,24);
  return finish();
}

const ivory = 0xf6f1df, pearl = 0xe1dcca, porcelain = 0xf6f5ee, blue = 0x284e64,
  red = 0x994e39, sage = 0x526863, raisin = 0x595057, stone = 0xbda994, oat = 0xe0c698;

// Narrow colored sash inside deep white casings. Larger upper openings
// have continuous heads and several lights, without a horizontal meeting rail.
function sash(f, p, x, y, width, height, color, count = 1, hung = true) {
  const bar = count > 1 ? 0.19 : 0.146;
  light(f, p, x, y, width, height, { kind: 0, cols: count, rows: hung ? 2 : 1, frame: color, bar, z: 0.145 });
  if (!f.fine && (f.mobile || f.dist > 290)) return;
  const head = count >= 3 ? 0.52 : 0.36;
  for (const s of [-1, 1])
    p.box(x + s * (width / 2 + 0.285), y - 0.16, 0.137, 0.287, height + 0.29, 0.32, ivory);
  p.box(x, y + height + 0.123, 0.151, width + 0.895, head, 0.342, ivory);
  p.box(x, y - 0.294, 0.177, width + 0.91, 0.178, 0.394, porcelain);
}

function rim(f, p, top = f.h, bottom = 0, x = f.w / 2, w = f.w) {
  p.box(x, top - 0.59, 0.129, w, 0.59, 0.34, ivory);
  if (f.dist < 305) {
    p.box(x, top - 0.13, 0.19, w + 0.09, 0.172, 0.47, porcelain);
    p.box(x, top - 0.765, 0.083, w, 0.153, 0.226, pearl);
  }
  for (const s of [-1, 1]) p.box(x + s * (w / 2 - 0.14), bottom, 0.061, 0.303, top - bottom - 0.59, 0.19, ivory);
  if (!f.base && bottom === 0) p.box(x, -0.6, 0.033, w - 0.64, 1.82, 0.109, stone);
}

function porchDoor(f, p, x, floor, color, number) {
  const entry = number != null;
  const w = entry ? 3.16 : 3.46, y = floor + 0.09;
  p.box(x, floor, 0.18, w + 0.6, 0.145, 0.48, granite);
  p.box(x, y, 0.068, w, 6.91, 0.19, color);
  const b = entry ? 2.35 : 0.61;
  p.glass(x, y + b, 0.18, w - 0.61, 6.47 - b, 3, 0.84);
  p.box(x, y + 6.85, 0.126, w + 0.78, 0.41, 0.342, ivory);
  for (const s of [-1, 1]) p.box(x + s * (w / 2 + 0.14), y, 0.122, 0.304, 6.85, 0.32, ivory);
  if (!f.fine) return;
  if (entry) {
    for (const s of [-1, 1]) {
      p.box(x + s * 0.65, y + 0.27, 0.166, 1.1, 1.83, 0.078, ink);
      p.box(x + s * 0.65, y + 0.36, 0.218, 0.939, 1.66, 0.069, color);
    }
    p.box(x + 2.42, y + 4.97, 0.205, 0.5, 0.68, 0.47, ink);
    p.box(x + 2.42, y + 5.01, 0.266, 0.42, 0.56, 0.426, 0xffe6ba);
    if (number !== "41") letters(f, p, x + 2.42, y + 4.22, 0.12, 0.99, 0.67, number, ink, ivory);
  }
  p.box(x - w / 2 + 0.168, y + 2.74, 0.291, 0.095, 0.85, 0.262, granite);
}

function guard(f, p, x, top, d, width, depth) {
  // A single plane of upright balusters inset from the outside fascia.
  for (const y of [0.24, 3.09]) {
    p.box(x, top + y, d, width, 0.144, 0.156, ivory);
    for (const side of [-1, 1])
      p.box(x + side * width / 2, top + y, d - depth / 2, 0.159, 0.148, depth, ivory);
  }
  const n = f.fine ? Math.ceil(width / 0.387) : 7;
  for (let i = 1; i < n; i++)
    p.box(x + (i / n - 0.5) * width, top + 0.34, d, 0.082, 2.755, 0.085, porcelain);
  if (f.fine) for (const side of [-1, 1])
    for (let s = 0.44; s < depth - 0.18; s += 0.39)
      p.box(x + side * width / 2, top + 0.34, d - s, 0.09, 2.755, 0.084, ivory);
}

function decks(f, p, x, width, depth, first, second, frame, door, exposed = 0) {
  for (const y of [first, second]) {
    p.box(x, y - 0.55, depth / 2, width, 0.54, depth + 0.07, pearl);
    p.box(x, y - 0.64, depth, width + 0.14, 0.67, 0.177, ivory);
    p.box(x, y - 0.155, depth, width + 0.18, 0.161, 0.221, porcelain);
    porchDoor(f, p, door, y, frame);
    if (f.fine || !f.mobile || f.dist < 240) guard(f, p, x, y, depth - 0.2, width - 0.5, depth - 0.235);
  }
  // Posts continue through the lower rail to the second rim.
  for (const s of [-1, 1]) {
    const u = x + s * (width / 2 - 0.25);
    p.box(u, -0.62, depth - 0.2, 0.417, second + 4.02, 0.418, ivory);
    p.box(u, second + 3.4, depth - 0.2, 0.551, 0.113, 0.53, porcelain);
    p.box(u, -0.72, depth - 0.2, 0.63, 1.88, 0.67, granite);
  }
  if (exposed && f.fine) for (const y of [first, second])
    p.box(x + exposed * (width / 2 - 0.24), y, 0.192, 0.245, 3.26, 0.24, ivory);
}

// The photograph of 41 shows a raised landing with black rails. Follow
// the sidewalk at its foot. The City does not map individual tread depths.
function approach(f, p, x, number, depth, step) {
  const width = step ? 4.66 : number === null ? 3.83 : 4.57, run = depth + (step ? 2.8 : 0);
  const foot = ground(f, x, run), top = foot + (step ? 1.26 : 0.14);
  const left = x - width / 2, right = x + width / 2;
  porchDoor(f, p, x, top, number === "46" ? sage : blue, number);
  p.apron([[left, 0.01], [right, 0.01], [right, depth + 6.25], [left, depth + 6.25]], 0xe3dace);
  p.box(x, -0.79, depth / 2, width, top + 0.79, depth, granite);
  p.box(x, top - 0.122, depth / 2, width + 0.089, 0.124, depth + 0.07, pearl);
  if (!step) return;
  const pitch = (run - depth) / 3, rise = (top - foot) / 3;
  for (let i = 0; i < 3; i++) {
    const y = top - i * rise, d = depth + i * pitch;
    p.box(x, -0.62, d + pitch / 2, width - 0.04, 0.594 + y, pitch, granite);
    p.box(x, y - 0.135, d + pitch / 2, width, 0.14, pitch + 0.049, pearl);
  }
  for (const side of [-1, 1]) {
    const u = x + side * (width / 2 - 0.21);
    const pen = pivot(p, u, 0, -Math.PI / 2);
    const lip = depth + 0.75, end = run + 0.26;
    rail(pen, 0.16, top + 2.92, lip, top + 2.92, 0, 0.121, 0.148, ink);
    rail(pen, lip, top + 2.92, end, foot + 2.94, 0, 0.12, 0.148, ink);
    for (const [d, y] of [[0.34, top], [lip, top], [end, foot]])
      p.box(u, y - 0.069, d, 0.114, 3, 0.119, ink);
  }
}

// Aerial rows in the plane of the main roof. Each tuple is a measured
// run, including the breaks around hatches. The module divisions, tilt
// and the racking above the membrane are illustrative.
function array(f, p, z, pitch, depth, runs, slope) {
  for (const [left, d, count] of runs) {
    const length = pitch * count;
    // One shared rail pair connects each bank down to the white roof.
    for (const s of [-1, 1])
      p.box(left + length / 2, z - 0.014, d + s * depth * 0.31, length - 0.32, 0.39 + s * slope * depth * 0.31, 0.226, 0x8a9193);
    for (let j = 0; j < count; j++) {
      const x = left + pitch * (j + 0.5), y = z + 0.346;
      p.box(x, y, d, depth, 0.135, pitch - 0.094, 0x727984, slope, -Math.PI / 2);
      const a = x - pitch / 2 + 0.127, b = x + pitch / 2 - 0.127;
      const half = depth / 2 - 0.097, rise = half * Math.tan(slope), h = y + 0.158;
      p.form([[a,h-rise,d-half], [a,h+rise,d+half], [b,h+rise,d+half], [b,h-rise,d-half]],
        0, (j % 3) ? 0x273347 : 0x2c374c, "plan");
    }
  }
}

function solar41(f, p) {
  // L-shaped roof. A six-foot break over the front entrance, and a
  // longer north-south bank on the return beyond the stair.
  const pitch = 5.38;
  array(f, p, 31.69, pitch, 3.1, [
    [3.97, -9.28, 4], [3.97 + 6 * pitch, -9.28, 2], [3.97, -14.08, 8],
    [3.97, -18.9, 6], [3.97 + pitch, -23.71, 4],
    [37.83, -22.16, 2], [37.66, -26.95, 2], [37.51, -31.74, 2], [37.36, -36.53, 2],
    [37.21, -41.32, 2], [31.68, -46.11, 3], [31.53, -50.9, 3],
  ], -0.128);
  p.box(27.04, 31.67, -36.81, 3.44, 0.81, 3.09, granite);
  p.box(27.04, 32.47, -36.81, 3.65, 0.157, 3.27, pearl);
}

function solarPair(f, p) {
  // Refer the plan to the first projecting room, 2.68 ft out from
  // the upper facade. Keep the break for the small hatch by 48.
  const pitch = 3.66, left = 9.96;
  array(f, p, 30.83, pitch, 3.28, [
    [left, -9.95, 18], [left, -14.02, 12], [left + 14 * pitch, -14.02, 2],
    [left, -18.09, 12], [left + 14 * pitch, -18.09, 2],
    [left, -22.16, 10], [left + 12 * pitch, -22.16, 4],
    [left + 2 * pitch, -26.23, 6], [left + 12 * pitch, -26.23, 4],
    [left + 2 * pitch, -30.3, 6], [left + 10 * pitch, -30.3, 6],
  ], 0.092);
  for (const [x, d] of [[57.3, -14.03], [59.2, -35.19]]) {
    p.box(x, 30.81, d, 3.16, 0.66, 2.77, granite);
    p.box(x, 31.455, d, 3.32, 0.152, 2.96, pearl);
  }
}

function front41(f, p) {
  const w = f.w;
  if (f.front && Math.abs(w - 22.92) < 0.06) {
    rim(f, p);
    // The two broad sash are close together on the left at both levels.
    for (const y of [2.18, 12.7]) {
      sash(f, p, 5.23, y, 3.03, 6.49, blue);
      sash(f, p, 9.72, y, 3.46, 6.49, blue);
      sash(f, p, 17.91, y, 3.78, 6.49, blue);
    }
    p.apron([[0, 0], [w, 0], [w, 3.15], [0.8, 3.3]], 0x896348, false, "bed");
    solar41(f, p);
  } else if (f.base) {
    f.tone = 0xbfa9a1;
    rim(f, p);
    sash(f, p, 8.19, 0.425, 10.45, 5.73, red, 4, false);
  } else if (w < 9) {
    f.tone = oat;
    rim(f, p, f.h, 20.73);
    decks(f, p, 4.39, 7.79, 4.62, 10.99, 20.73, blue, 4.91);
    approach(f, p, 4.85, "41", 5.29, true);
  } else {
    f.tone = 0xe6decd;
    rim(f, p);
    for (const y of [3.58, 14.42, 24.85]) {
      sash(f, p, 6.72, y, 2.72, 5.17, blue);
      sash(f, p, 16.02, y - 1.44, 2.94, 6.59, red);
    }
    p.apron([[0.2, 0], [w - 0.31, 0], [w - 0.71, 3.06], [1, 3.31]], 0x866047, false, "bed");
    // Street number at the outside corner, visible from the sidewalk.
    p.box(0.39, 1.11, 0.063, 0.43, 8.67, 0.183, ivory);
    letters(f, p, 0.345, 6.53, 0.174, 0.57, 0.538, "41", ink);
    if (f.fine) {
      p.box(3.36, 9.67, 0.087, 0.53, 0.49, 0.196, granite);
      p.box(3.36, 9.74, 0.364, 0.319, 0.314, 0.52, red);
      p.box(3.36, 9.75, 0.631, 0.247, 0.251, 0.06, 0xb14833);
    }
  }
}

function fortyOneWalls(f, p) {
  // Check the particular lifted surfaces before drawing. A changed tile
  // that failed the mesh signature has neither of these two heights.
  const top = f.base + f.h;
  if (Math.abs(top - 31.69) > 0.015 && Math.abs(top - 23.39) > 0.015) return;
  if (facing(f, 219.45)) return front41(f, p);
  if (facing(f, 39.6)) {
    if (f.base) {
      f.tone = 0xbfa9a1;
      rim(f, p);
      sash(f, p, 6.5, 0.567, 5.94, 5.48, red, 2, false);
    } else if (f.w > 21) {
      f.tone = 0xddd9c5;
      rim(f, p);
      for (const y of [2.92, 13.26, 23.68]) {
        sash(f, p, 6.42, y, 5.85, 5.33, blue, 2);
        sash(f, p, 16.82, y, 3.12, 5.33, blue);
      }
    } else if (top < 25) {
      rim(f, p);
      for (const y of [2.68, 13.01]) {
        sash(f, p, 4.31, y, 2.95, 5.51, blue);
        sash(f, p, 10.12, y, 3.13, 5.51, blue);
      }
    } else {
      // West of the return, the outer rail is a little over 46 ft
      // back from the front. Its support line is offset from the door.
      rim(f, p, f.h, 23.39);
      decks(f, p, 9.55, 7.87, 4.87, 10.76, 20.67, red, 9.64, -1);
      sash(f, p, 9.64, 2.41, 3.14, 5.97, blue);
      approach(f, p, 2.53, null, 2.6, false);
      for (const y of [14.31, 24.29]) sash(f, p, 2.85, y, 2.61, 3.06, blue, 1, false);
    }
  } else if (facing(f, 128) && f.w > 50) {
    f.tone = 0xe1dbce;
    rim(f, p);
    for (const y of [2.89, 13.28, 23.67]) {
      for (const x of [8.36, 18.2, 46.52]) sash(f, p, x, y, 3.16, 5.45, blue);
      sash(f, p, 33.6, y, 5.87, 5.45, red, 2);
    }
  } else if (facing(f, 308) && f.w > 13) {
    if (f.base) f.tone = 0xbfa9a1;
    rim(f, p);
    // Keep the narrow passage looking toward the next building quiet.
    if (f.w < 20)
      for (const y of [3.4, 13.68, 24.24]) sash(f, p, 8.26, y, 3.12, 4.8, sage);
  } else f.tone = oat;
}

function pairedStreet(f, p) {
  if (f.base) {
    f.tone = 0xb3a8a0;
    rim(f, p);
    sash(f, p, 7.83, 0.53, 9.26, 5.58, raisin, 3, false);
    sash(f, p, 17.04, 1.13, 2.83, 4.98, sage);
  } else if (f.w < 12) {
    const first = f.w > 9, x = first ? 5.32 : 4.1;
    f.tone = first ? 0xddc29a : 0xe4d2ab;
    rim(f, p, f.h, 22.83);
    // Follow the two address points. The narrower deck at 48 returns
    // into the projecting end wall. 46 has a free right corner.
    decks(f, p, first ? 4.78 : 4.1, first ? 8.32 : 7.66, first ? 5.27 : 5.11,
      first ? 10.47 : 10.41, first ? 20.28 : 20.01, sage, x, first ? 1 : -1);
    approach(f, p, first ? 5.62 : 4.64, first ? "46" : "48", 4.28, false);
  } else if (f.w < 20) {
    f.tone = 0xe9dec3;
    rim(f, p);
    for (const y of [2.78, 12.82, 22.86]) {
      sash(f, p, 4.67, y + 0.77, 2.71, 4.97, blue);
      sash(f, p, 12.93, y, 5.81, 5.74, raisin, 2);
    }
  } else {
    const start = f.front ? 4.96 : 3.52;
    f.tone = f.front ? 0xc4c7ae : 0xd4c6b5;
    rim(f, p);
    for (const y of [2.29, 12.34]) {
      sash(f, p, start, y, 3.07, 6.14, sage);
      sash(f, p, start + 4.36, y, 3.12, 6.14, sage);
      sash(f, p, f.w - 5.43, y, 3.78, 6.14, sage);
    }
    if (f.front && f.roof?.some(t => Math.abs(t[0][2] - 30.83) < 0.01)) solarPair(f, p);
  }
}

function pairedWalls(f, p) {
  // The original two-story front is the same height but its filled
  // balconies have a different wall arrangement. Only draw its sash.
  if (facing(f, 38.65)) {
    if (Math.abs(f.h + f.base - 30.83) < 0.02 || (f.w > 20 && f.h > 22.8 && f.h < 22.86))
      pairedStreet(f, p);
    return;
  }
  if (facing(f, 218.2) && f.w > 52) {
    f.tone = 0xe4d1ac;
    rim(f, p);
    decks(f, p, 35.56, 8.53, 6.19, 10.11, 19.21, blue, 35.44, 1);
    sash(f, p, 35.44, 2.6, 3.18, 5.49, sage);
    approach(f, p, 27.46, null, 2.45, false);
    for (const y of [2.96, 12.95, 22.93]) {
      sash(f, p, 9.91, y, 5.97, 5.65, raisin, 2);
      sash(f, p, 19.33, y, 3.12, 5.65, sage);
      sash(f, p, 46.28, y, 5.77, 5.65, sage, 2);
      if (y > 10) sash(f, p, 27.37, y + 1.2, 2.99, 3.25, blue, 1, false);
    }
  } else if (facing(f, 128.8) && f.w > 33) {
    if (f.base) f.tone = 0xb3a8a0;
    rim(f, p);
    for (const x of [7.78, 18.82, 28.54])
      for (const y of f.base ? [1] : [3.11, 13.17]) sash(f, p, x, y, 2.91, 4.94, sage);
  } else if (facing(f, 303.4) && f.w > 47) {
    f.tone = 0xe1d6bd;
    rim(f, p);
    for (const y of [2.97, 12.96, 22.95]) {
      sash(f, p, 7.82, y, 3.19, 5.4, raisin);
      sash(f, p, 17.54, y, 3.19, 5.4, raisin);
      sash(f, p, 30.05, y, 5.84, 5.4, blue, 2);
    }
  }
}

export function drawPilgrim(f, p) {
  if (f.row === 4299) fortyOneWalls(f, p);
  else pairedWalls(f, p);
  return true;
}
