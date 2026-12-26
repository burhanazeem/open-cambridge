// CHA. A single parcel polygon wraps two entirely different street
// buildings. The cross street toward the emergency drive is Camelia.
import { cornice, sash } from "./district-frontage.mjs";
import { archTrim, arched, rail } from "./district-stonework.mjs";
import { doorway } from "./neighborhood-market.mjs";

import { pivot, planter } from "./neighborhood-joinery.mjs";

const shade = 0x424346,
  ink = 0x243033,
  bone = 0xd8cfb7,
  chalk = 0xede4d4,
  cream = 0xf7efe3,
  red = 0xbb2731,
  blue = 0x0869a2,
  gray = 0x807d76;

// The lawn sign is a distinct plan element, not a raised window label.
// See 1493 Cambridge Street BZA 011630, sheets 53 and 58–59.
function entranceSign(f, p) {
  const x = 7.45,
    z = 19.46,
    y = (f.rise?.(x, z) ?? 0) + 0.15;
  const g = pivot(p, x, z, -0.37, y);
  g.box(0, -0.32, 0, 11.7, 2.65, 1.83, blue);
  g.box(0, 2.29, 0, 11.78, 4.91, 1.71, blue);
  g.box(0, 4.31, 0, 11.89, 0.124, 1.84, 0x82acb7);
  g.box(0, 7.15, 0, 11.86, 0.081, 1.86, 0x6a7a87);
  g.sign(0, 3.32, 0.872, 11.15, 0.87, "CHA Cambridge Hospital", null, cream);
  g.sign(-3.07, 2.36, 0.876, 5.48, 0.76, "EMERGENCY", red, cream);
  g.sign(2.94, 2.36, 0.884, 5.62, 0.76, "Main Entrance", null, cream);
  g.sign(-3.8, 5.35, 0.876, 3.34, 1.13, "CHA", null, cream);
  for (const k of [0, 1]) g.box(1.58, 5.54 + 0.4 * k, 0.867, 5.65, 0.099, 0.052, 0x8fc8e1);
  // Hint at the narrow evergreen plantings within the lawn.
  if (!f.fine) return;
  for (const a of [-7.24, 7.27, 8.7]) {
    const b = pivot(p, x, z, 0, y);
    b.column(a, -0.62, -0.5, 0.234, 3.23, 0x6d4c3b);
    for (let i = 0; i < 7; i++) {
      const d = 2.37 - 0.281 * i;
      b.box(a, 0.46 + i * 0.671, -0.5, d, 0.986, d, i % 2 ? 0x47633d : 0x3d5835, 0.06 * i - 0.225, i * 1.41);
    }
  }
}

// Five punched bays on the long side above a strip of entrance glazing.
// Keep the contrasting beam edges at the same levels across each turn.
function strip(f, p, x, y, w, h) {
  if (w < 2.24) return;
  p.box(x, y - 0.11, 0.127, w + 0.27, h + 0.23, 0.331, gray);
  const n = Math.max(1, Math.round(w / 4.22));
  for (let i = 0; i < n; i++) {
    const a = x + ((i + 0.5 - n / 2) * w) / n;
    p.glass(a, y, 0.314, w / n - 0.235, h, 1);
    if (f.fine) {
      p.box(a, y + 0.681 * h, 0.366, w / n - 0.12, 0.105, 0.257, shade);
      if (i) p.box(a - (w / n) * 0.5, y, 0.369, 0.204, h, 0.241, 0x756963);
    }
  }
  p.box(x, y - 0.36, 0.271, w + 0.32, 0.38, 0.842, 0xb2a696);
}

function mainFront(f, p) {
  const { w, h, bearing: b } = f;
  const corner = w < 38;
  const tower = corner && f.X < 1974;
  f.tone = tower ? 0x946e60 : 0x91644f;
  if (f.w < 9) return true;
  if (f.front) entranceSign(f, p);
  p.box(w / 2, 0.04, -0.12, w, 12.13, 0.371, tower ? 0x956d5e : 0x715347);
  p.box(w / 2, 11.64, 0.163, w, 1.54, 0.58, 0xb9b3a5);
  p.box(w / 2, 13.05, 0.41, w, 0.292, 1.04, 0xe1dbc9);
  if (tower) {
    p.box(w * 0.211, h - 7.9, 0.11, 3.46, 1.86, 0.25, 0x353232);
    if (f.front) {
      p.box(5.74, 14.42, 0.16, 7.68, 12.38, 0.39, 0x146b9e);
      p.sign(5.74, 22.82, 0.377, 5.53, 2.09, "CHA", null, cream);
      for (let j = 0; j < 6; j++)
        p.box(5.74, 16.53 + j * 0.57, 0.366, 5.42 - (j % 2) * 1.17, 0.105, 0.044, 0x7facc3);
    }
    p.box(w / 2, 0.21, 0.08, w, 1.12, 0.369, bone);
    for (let j = 0; j < 3; j++) p.box(w / 2, 2.21 + j * 2.84, 0.111, w, 0.12, 0.23, 0x714b3c);
    return true;
  }
  const n = Math.max(1, Math.round(w / 18.93)),
    pitch = w / n;
  for (let i = 0; i < n; i++) {
    const x = pitch * (i + 0.5);
    const broad = Math.min(pitch - 1.19, pitch * 0.801);
    for (let level = 0; level < 4; level++) strip(f, p, x, h - 43.54 + 10.84 * level, broad, 4.64);
    strip(f, p, x, 3.06, pitch - 1.21, 7.72);
    const a = x - 0.44 * pitch;
    p.box(a, 0.232, 0.392, 0.874, 11.66, 0.96, 0xc5bfae);
    if (f.fine) {
      p.box(a, 10.87, 0.39, 1.29, 0.786, 1.462, bone);
      p.box(a, 0.13, 0.383, 1.06, 0.78, 1.22, gray);
    }
  }
  p.box(w * 0.5, h - 0.61, 0.19, w, 0.679, 0.543, shade);
  return true;
}

function westWall(f, p) {
  const { w, h } = f,
    nearBay = w > 53;
  f.tone = 0x92705e;
  if (!nearBay) {
    if (w > 16) {
      // Recessed band between the two brick stair ends.
      const x = w * 0.74;
      for (let j = 0; j < 5; j++) {
        p.glass(x, 2.21 + 10.62 * j, 0.15, w * 0.403, 8.33, 1);
        p.box(x, 3.82 + 10.62 * j, 0.24, w * 0.438, 1.69, 0.481, bone);
      }
    }
    return true;
  }
  p.box(w / 2, 0.08, -0.129, w, 12.65, 0.311, 0x947968);
  p.box(w / 2, 12.67, 0.25, w, 1.13, 0.684, bone);
  for (let j = 0; j < 4; j++) strip(f, p, w * 0.39, h - 43.28 + 10.46 * j, w * 0.624, 4.81);
  p.box(w * 0.75, 13.84, 0.267, 1.25, h - 14.27, 0.786, 0x765345);
  for (let i = 0; i < 4; i++) strip(f, p, ((i + 0.5) * w) / 4, 3.14, w / 4 - 1.35, 7.72);
  return true;
}

// The low retaining wall follows the sweep of Camelia Avenue. It ends
// before this angled 24-foot face, where there is a level paved approach.
function canopy(f, p) {
  const { w, h } = f,
    x = w * 0.5;
  p.box(w / 2, 0.03, -0.123, w, 12.37, 0.32, 0x8b6a5c);
  p.box(w / 2, 12.31, 0.24, w, 0.74, 0.69, bone);
  for (let j = 0; j < 4; j++) strip(f, p, x, h - 43.28 + 10.46 * j, w - 4.73, 4.81);
  for (const s of [-1, 1]) {
    const a = x + s * 4.22;
    doorway(f, p, a, 7.91, 9.54, 0x445452, cream, 1);
    p.box(a, 3.84, 0.663, 7.45, 0.268, 0.15, blue);
    p.glass(x + s * 10.11, 0.95, 0.265, 3.06, 8.47, 1);
  }
  p.apron(
    [
      [0.09, 0.02],
      [w - 0.09, 0.02],
      [w - 0.09, 27.62],
      [0.09, 20.93],
    ],
    0xe6e3d8,
  );
  p.box(x, 10.94, 9.85, 23.29, 1.69, 20.72, 0xbfb19a);
  p.box(x, 10.73, 10.11, 23.63, 0.26, 20.43, bone);
  p.box(x, 12.53, 10.19, 23.51, 0.38, 20.58, 0xa6ac9f);
  p.sign(x, 11.16, 20.251, 20.18, 1.25, "CHA CAMBRIDGE HOSPITAL", null, ink);
  p.sign(x, 8.74, 19.91, 10.31, 1.38, "EMERGENCY", red, cream);
  for (const a of [x - 10.21, x + 10.21]) {
    for (const d of [2.58, 17.51]) {
      p.column(a, -0.35, d, 1.03, 11.41, bone);
      p.column(a, -0.4, d, 1.29, 1.77, gray);
      p.column(a, 9.72, d, 1.36, 1.19, 0x999387);
    }
    if (f.fine) planter(p, a, (f.rise?.(a, 9.84) ?? 0) + 0.37, 9.84, 1.79, 0x677479);
  }
  if (f.fine) {
    for (let j = 0; j < 5; j++) {
      const u = x - 9.62 + j * 4.81;
      p.box(u, 10.44, 9.97, 0.183, 0.42, 20.08, gray);
      for (const d of [5.45, 14.72]) p.box(u, 10.386, d, 0.74, 0.112, 1.39, 0xffe8c6);
    }
    for (const a of [x - 4.33, x + 4.33]) p.box(a, 9.63, 19.89, 0.093, 1.16, 0.116, gray);
  }
  return true;
}

// The masonry wing toward Hancock Street has a formal center section
// with narrow multi-light windows, a portico and a limestone ground floor.
function nurses(f, p) {
  const { w, h, bearing: b } = f,
    front = Math.abs(b - 189) < 3;
  const stone = 0xd3c2aa,
    frame = 0xe3d6bd;
  f.tone = 0x854739;
  p.box(w / 2, 0.08, -0.081, w, 10.88, 0.278, stone);
  p.box(w / 2, 10.69, 0.237, w, 0.52, 0.784, bone);
  cornice(f, p, frame, 1.26);
  p.box(w / 2, 45.54, 0.27, w, 0.388, 0.64, bone);
  if (w < 5.32) return true;
  const main = front && w > 78;
  // Align the ornamental axis to the whole street frontage, with its
  // separate 39-foot east return and the short jog between the two.
  const center = main ? 64.12 : 0;
  const n = Math.max(1, Math.round(w / 9.72));
  for (let j = 0; j < n; j++) {
    const x = ((j + 0.5) * w) / n;
    for (let i = 0; i < 5; i++) {
      if (main && Math.abs(x - center) < 14 && i < 4) continue;
      const y = i === 0 ? 2.26 : 13.46 + (i - 1) * 11.16;
      sash(f, p, x, y, Math.min(4.07, w - 1.25), i === 0 ? 6.16 : 6.98, frame, bone, 1);
      if (f.fine) p.box(x, y, 0.284, 0.08, i === 0 ? 6.16 : 6.98, 0.127, frame);
    }
  }
  if (!main) return true;
  for (const a of [-13.19, -4.46, 4.46, 13.19]) {
    const x = center + a;
    p.box(x, 10.73, 0.396, 1.41, 33.37, 0.921, stone);
    for (const y of [10.86, 43.14]) p.box(x, y, 0.56, 2.21, 1.1, 1.301, bone);
  }
  for (const dx of [-8.72, 0, 8.72]) {
    for (let i = 0; i < 3; i++) {
      const x = center + dx,
        y = 13.54 + 11 * i;
      sash(f, p, x, y, 4.14, 7.02, frame, bone, 1);
      if (!i) {
        rail(p, x - 2.84, y + 7.94, x, y + 9.26, 0.42, 0.29, 0.766, bone);
        rail(p, x, y + 9.26, x + 2.84, y + 7.94, 0.42, 0.29, 0.766, bone);
      }
    }
  }
  p.box(center, 44.19, 0.49, 29.34, 1.43, 0.96, bone);
  p.box(center, 45.61, 0.721, 30.12, 0.473, 1.26, frame);
  // Follow the lawn and turn through the gap west of hedge 19985.
  p.apron([
    [center - 4.4, 0],
    [center + 4.4, 0],
    [center + 4.4, 23],
    [20, 23],
    [7, 33],
    [7, 49],
    [1.5, 49],
    [1.5, 29.5],
    [17, 16],
    [center - 4.4, 16],
  ]);
  const door = pivot(p, center, 0.31, 0);
  doorway(f, door, 0, 6.38, 8.21, ink, frame, 1);
  for (const s of [-1, 1]) {
    sash(f, p, center + s * 10.52, 2.19, 3.48, 6.3, gray, bone, 1);
    p.column(center + s * 4.21, 0.29, 1.47, 1.18, 8.33, stone);
    p.box(center + s * 4.21, 0.12, 1.46, 1.65, 1.18, 1.66, bone);
  }
  arched(p, center, 9.11, 1.573, 5.56, 2.14, 8.32, stone);
  archTrim(p, center, 9.12, 1.812, 5.56, 2.14, 0.481, bone);
  p.box(center, 8.19, 1.12, 11.78, 0.593, 2.21, frame);
  if (f.fine)
    for (let j = 0; j < 14; j++) p.box(center + (j - 6.5) * 2.02, 43.96, 0.875, 0.781, 0.63, 0.71, frame);
  return true;
}

function draw(f, p) {
  const { bearing: b, w, X } = f;
  if (X >= 2160 && f.Y < -1265) return nurses(f, p);
  if (Math.abs(b - 189) < 4 && f.Y < -1260) return mainFront(f, p);
  if (Math.abs(b - 265) < 2 && w > 23 && w < 26 && f.X < 2000) return canopy(f, p);
  if (Math.abs(b - 279) < 4 && f.X <= 1982 && f.Y < -1160) return westWall(f, p);
  if (w <= 6.51) return true;
  const n = Math.max(1, Math.round(w / 13.45));
  for (let j = 0; j < n; j++)
    for (let i = 0; i < 5; i++) {
      const x = (w * (j + 0.5)) / n;
      strip(f, p, x, 3.15 + 11.07 * i, (w / n) * 0.679, 5.64);
    }
  cornice(f, p, bone, 0.82);
  return true;
}

// A level building sits up to six feet above the downhill walk. Move
// this face’s artwork as a unit and extend only its ground-level trim.
// Preserve the roof datum and the municipal volume on either setting.
export function cha(f, p) {
  if (f.row !== 7916) return false;
  const x = f.w * 0.5;
  const grade = Math.min(0, (f.rise?.(x, 1.08) ?? 0) + 0.27);
  if (!grade) return draw(f, p);
  f.trimGrade = grade;
  const adjusted = { ...f, h: f.h - grade, rise: (a, d) => f.rise(a, d) - grade };
  const result = draw(adjusted, pivot(p, 0, 0, 0, grade));
  f.tone = adjusted.tone;
  return result;
}
