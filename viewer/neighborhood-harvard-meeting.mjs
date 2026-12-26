// Longfellow Park and the church grounds farther west on Brattle.
// The Cambridge inventory puts the church and parish hall on one mesh.
import {
  at,
  centres,
  pair,
  offset,
  layout,
  panel,
  doorway,
  stair,
  light,
  lamp,
  ledge,
  arched,
  archTrim,
  disk,
  rail,
  stroke,
  porticoColumn,
  pediment,
  fan,
  cornice,
  limestone,
  white,
  granite,
  slate,
} from "./neighborhood-harvard-joinery.mjs";
import { path } from "./neighborhood-harvard-courts.mjs";

const lightStone = 0xded5be,
  dark = 0x4b3931,
  edge = 0xb5a997;
export const meeting = {
  9157: {
    id: "268-1",
    name: "Holy Trinity Armenian Church",
    tone: 0xd6cdbb,
    kind: "stone",
    use: "civic",
    bearing: 160.04,
    frontWidth: 25.83,
    blank: true,
    upper: true,
    section: true,
    roof: 0x464441,
    floors: 1,
  },
  16766: {
    id: "999-4983",
    name: "Friends covered link",
    tone: 0x874837,
    kind: "brick",
    use: "civic",
    bearing: 109.01,
    frontWidth: 15.65,
    blank: true,
    roof: slate,
    floors: 1,
    dependsOn: 16767,
    sourceHeight: 41.5,
    height: 9.85,
    ring: "[[[-41359,-7464,-41379,-7524,-41430,-7672,-41443,-7711,-41564,-7669,-41558,-7652,-41552,-7633,-41546,-7614,-41497,-7473,-41480,-7421]]]",
  },
  16767: {
    id: "305-28",
    name: "Friends Meeting House",
    sourceHeight: 41.5,
    sourcePeak: 36.771,
    sourceDate: "2010-04-14",
    ring: "[[[-41359,-7464,-41480,-7421,-41561,-7393,-41574,-7389,-41522,-7240,-41507,-7196,-41410,-6912,-41379,-6830,-41048,-6945,-41190,-7361,-41102,-7391,-41112,-7419,-41125,-7458,-41150,-7531,-41172,-7523,-41238,-7503,-41259,-7500]]]",
    tone: 0x894d38,
    kind: "brick",
    use: "civic",
    bearing: 109,
    frontWidth: 58.74,
    blank: true,
    upper: true,
    section: true,
    roof: 0x4e5150,
    floors: 1,
  },
  8235: {
    id: "305-8",
    name: "Friends Center",
    tone: 0x8b4b37,
    kind: "brick",
    use: "civic",
    bearing: 108.63,
    frontWidth: 30.43,
    blank: true,
    upper: true,
    section: true,
    roof: slate,
    floors: 2,
  },
};

function inlaidCross(p, x, y, z, r, c) {
  p.box(x, y - r * 0.568, z, r * 0.142, r * 1.116, 0.164, c);
  p.box(x, y + r * 0.061, z, r * 0.801, r * 0.136, 0.178, c);
  if (r > 1.14) {
    for (const [a, h] of [
      [0, -0.568],
      [0, 0.548],
      [-0.398, 0.129],
      [0.398, 0.129],
    ]) {
      disk(p, x + a * r, y + h * r, z + 0.091, r * 0.103, c, 16);
      disk(p, x + a * r, y + h * r, z + 0.121, r * 0.046, edge, 12);
    }
  }
}

function roundGlass(f, p, x, y, w, h, multi = false) {
  const r = w * 0.5,
    top = y + h - r;
  arched(p, x, top, 0.11, r + 0.18, r + 0.165, y - 0.13, dark);
  arched(p, x, top, 0.167, r, r, y, 0x454646);
  archTrim(p, x, top, 0.217, r + 0.023, r + 0.023, 0.528, lightStone);
  if (f.fine) {
    const cols = w > 4.237 ? 3 : 2,
      rows = layout(h - r, multi ? 1.753 : 2.278);
    const width = w / cols,
      gap = (h - r) / rows;
    const glass = multi
      ? [0x4b5870, 0x545e56, 0x906546, 0x42545d, 0x583f36, 0x405165]
      : [0x3a4d5a, 0x425160, 0x4e555e, 0x524e5b, 0x475563, 0x554f49];
    for (const [i, a] of centres(cols, x, width).entries())
      for (let j = 0; j < rows; j++) {
        panel(p, a, y + gap * j + 0.051, 0.193, width - 0.113, gap - 0.091, glass[(i * 7 + j * 5) % 6]);
      }
    for (const side of pair) p.box(x + side * (r + 0.198), y, 0.208, 0.483, top - y, 0.426, lightStone);
    for (const a of centres(cols - 1, x, width)) p.box(a, y, 0.215, 0.101, top - y, 0.09, edge);
    p.box(x, top - 0.057, 0.207, w, 0.134, 0.138, edge);
    for (let i = 1; i < 6; i++)
      stroke(
        p,
        x,
        top,
        x + r * Math.cos((i * Math.PI) / 6),
        top + r * Math.sin((i * Math.PI) / 6),
        0.214,
        0.079,
        edge,
      );
    if (multi) inlaidCross(p, x, y + (h - r) * 0.546, 0.247, r * 0.97, 0xc4a071);
  }
  ledge(p, x, y - 0.428, w + 1.263, 0.492, lightStone, 0.816);
}
function mainDoors(f, p) {
  const { w, h } = f,
    x = w / 2,
    y = 3.214;
  stair(f, p, x, y, 23.481, 7.946, true);
  path(p, x, 16.531, 86.157, 7.61);
  panel(p, x, 2.845, 0.082, w - 0.372, 28.352, 0xbab09c);
  for (const [i, a] of centres(3, x, 6.718).entries()) {
    const center = i === 1,
      w = center ? 5.573 : 4.554;
    doorway(p, f, a, y, w, 8.276, dark, lightStone, center ? 2 : 1);
    fan(p, f, a, 11.695, w * 0.531, w * 0.522, lightStone);
    for (const d of pair)
      if (f.fine) {
        p.box(a + d * (w * 0.5 + 0.573), y, 0.21, 0.464, 8.441, 0.598, lightStone);
        p.box(a + d * (w * 0.5 + 0.571), 11.162, 0.274, 0.637, 0.584, 0.706, white);
      }
    roundGlass(f, p, a, 17.81, w - 0.302, center ? 13.587 : 10.932, true);
  }
  for (const d of pair) {
    const a = x + d * 11.463;
    p.box(a, 2.276, 0.377, 1.962, 29.963, 1.049, lightStone);
    p.box(a, 2.274, 0.532, 2.356, 1.641, 1.354, white);
    p.box(a, 30.294, 0.613, 2.413, 0.812, 1.56, white);
  }
  // Shallow archivolt across the three tall lights. The City gable
  // stays behind it as the actual roof shape.
  archTrim(p, x, 28.769, 0.284, 10.727, 6.935, 1.196, lightStone);
  archTrim(p, x, 28.769, 0.316, 11.926, 8.115, 0.216, edge);
  inlaidCross(p, x, 33.701, 0.341, 2.44, 0x8c7450);
  for (const a of [14.778, 15.851]) ledge(p, x, a, w, 0.479, lightStone, 0.919);
}
function wing(f, p) {
  const { w, h } = f,
    x = w / 2;
  const tall = h > 36;
  for (const [i, a] of centres(3, x, w * 0.265).entries()) {
    if (tall) {
      roundGlass(f, p, a, 6.329, 5.429, 8.639, true);
      roundGlass(f, p, a, 17.018, 5.356, i === 1 ? 18.012 : 14.887, true);
    } else roundGlass(f, p, a, 7.22, 5.279, 14.392, true);
  }
  for (const a of centres(4, x, w * 0.265)) {
    p.box(a, 2.613, 0.183, 0.691, h - 4.7, 0.441, lightStone);
    ledge(p, a, h - 2.479, 1.166, 0.497, white);
  }
  if (tall) {
    ledge(p, x, 15.598, w, 0.677, lightStone);
    for (const d of pair) rail(p, x + d * x, h, x, 49.11, 0.25, 0.815, 0.87, edge);
  }
  ledge(p, x, h - 0.559, w + 0.141, 0.591, edge);
}
function parish(f, p) {
  const { w, h } = f,
    x = w / 2;
  const door = at(f, 160.2) && w > 85;
  const n = door ? 9 : layout(w, 10.669);
  const mid = door ? x : 0;
  for (const [i, a] of centres(n, x, w / n).entries()) {
    if (door && Math.abs(i - 4) <= 1) {
      const middle = 4 === i;
      doorway(p, f, a, 1.894, 5.418, 8.62, white, lightStone, 2);
      fan(p, f, a, 10.746, 3.171, 3.054, white);
      if (f.fine && middle) lamp(f, p, a, 14.652);
      continue;
    }
    light(f, p, a, 3.793, Math.min(4.5, (w / n) * 0.511), Math.min(h - 6.149, 10.286), white, 3, 6, 1);
  }
  if (door) {
    stair(f, p, mid, 1.894, 31.883, 6.798, true);
    for (const a of centres(4, mid, 10.215)) porticoColumn(p, f, a, 1.226, 3.77, 1.235, 13.641, white);
    p.box(mid, 14.653, 2.314, 34.131, 1.244, 5.152, white);
    pediment(p, f, mid, 15.866, 35.171, 5.242, 4.733, lightStone, 0xc5baa4);
    for (let i = 0; i < 4; i++) panel(p, mid, 17.187 + i * 0.397, 4.851, 2.095, 0.18, dark);
  }
}

function holy(f, p) {
  const { w, h, base } = f,
    x = w / 2;
  if (base > 44) {
    if (w > 3.111) roundGlass(f, p, x, 51.73 - base, Math.min(3.055, w - 0.919), 12.623);
    ledge(p, x, h - 0.667, w + 0.246, 0.636, lightStone, 1.162);
    ledge(p, x, h - 1.587, w + 0.132, 0.212, edge);
    return;
  }
  if (base) return;
  panel(p, x, -1.249, 0.047, w, 4.049, 0xa39b8c);
  ledge(p, x, 2.547, w, 0.383, lightStone);
  if (f.front) return mainDoors(f, p);
  if ((at(f, 70) || at(f, 250)) && w > 30 && w < 35 && h > 27) return wing(f, p);
  if (w > 15 && h > 13.885) return parish(f, p);
  if (w > 7 && h > 13.5) {
    light(f, p, x, 5.327, 3.771, 7.661, white, 2, 4, 1);
    cornice(f, p, h, lightStone, edge, 0.612);
  }
}

function friends(f, p) {
  const { w, h } = f,
    x = w / 2;
  if (f.base) {
    if (at(f, 199) && w > 13)
      for (const a of centres(2, x, 4.731)) light(f, p, a, 2.286, 3.401, 4.588, white, 3, 4);
    return;
  }
  if (h > 30) {
    f.kind = "brick";
    f.tone = 0x854735;
    ledge(p, x, h - 0.536, w + 0.392, 0.483, 0x703a2b);
    return;
  }
  panel(p, x, -1.689, 0.065, w, 3.373, granite);
  const end = at(f, 19) || at(f, 199);
  if (!end) cornice(f, p, h, white, limestone, 0.639);
  if (w > 39) {
    const count = f.front ? 6 : 5;
    for (const a of centres(count, x, w / (count + 0.373))) {
      light(f, p, a, 3.136, 4.449, 9.622, white, 3, 6, 1);
    }
  } else if (w > 8.3) {
    if (w > 14) for (const a of centres(2, x, 6.325)) light(f, p, a, 3.54, 3.762, 7.731, white, 3, 5);
    else light(f, p, x, 3.476, 3.81, 7.262, white, 3, 5);
  }
}
function center(f, p) {
  const { w, h } = f,
    x = w / 2;
  if (f.base) return;
  if (w < 5.3 || h < 8) return;
  const tall = h > 19;
  const n = layout(w, 10.251);
  panel(p, x, -1.367, 0.062, w, 3.006, granite);
  cornice(f, p, h, white, limestone, 0.699);
  for (const a of centres(n, x, w / n)) {
    for (const y of tall ? [3.69, 14.621] : [3.498]) {
      light(f, p, a, y, 3.633, tall ? 6.376 : 6.059, white, 3, 4);
    }
  }
  if (f.front) {
    const dormer = offset(p, 15.114, 25.781, -1.883);
    light(f, dormer, 0, 0.34, 2.984, 4.122, white, 3, 4);
    pediment(dormer, f, 0, 4.822, 4.17, 1.478, 0.368, white, limestone);
  }
}
// Row 16767's earlier mesh models this full connector, while 16766
// extrudes the shared parcel peak through it. Keep the latter within the
// older shell and paint the east face of the same covered passage.
function passage(f, p) {
  if (!f.front) return;
  const q = offset(p, 8.482, 0.247, 1.034);
  panel(q, 0, 0.095, 0.048, 25.945, 9.753, 0x49372b);
  for (const a of centres(3, 0, 8.33)) light(f, q, a, 0.976, 7.176, 7.846, 0x493d31, 3, 4);
  for (const a of centres(4, 0, 8.387)) q.box(a, -0.32, 0.191, 0.564, 10.211, 0.601, white);
  q.box(0, 9.623, 0.229, 26.193, 0.957, 0.91, white);
}
export function drawMeeting(f, p) {
  switch (f.row) {
    case 9157:
      holy(f, p);
      break;
    case 16766:
      passage(f, p);
      break;
    case 16767:
      friends(f, p);
      break;
    case 8235:
      center(f, p);
      break;
    default:
      return false;
  }
  return true;
}
