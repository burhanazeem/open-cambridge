// The main building at the North Cambridge carhouse, set back from the avenue.
// Its walls and roof stay on the City survey, which agrees with the 2021 lidar.
import { offset, panel } from "./neighborhood-harvard-joinery.mjs";

const block = 0xa8917a, joint = 0x8d7863, rough = 0x7b6250, tan = 0xbdb096, panelLine = 0xb3a283, red = 0x9a5646, cap = 0x4c4844, concrete = 0xaaa69b;
const frame = 0xc3c5bf, glass = 0x46585c, green = 0x3f5a55, door = 0x5d605f, doorLine = 0x4b4e4d, gray = 0x8f9798, metal = 0xb4b8b6, white = 0xdfe0da;

// Survey feet from the middle: s runs southeast along the front, n runs out toward the avenue.
const center = [-4559, 6928], turn = (140.2 * Math.PI) / 180, S = [Math.sin(turn), Math.cos(turn)], E = [S[1], -S[0]];
const world = (s, n) => [center[0] + s * S[0] + n * E[0], center[1] + s * S[1] + n * E[1]];
// Corners from left to right, seen from outside, starting on the front.
export const corners = [[-64, 30], [63.6, 29.8], [63.6, -29.7], [-64.1, -29.6]];
export const top = 24.5;
// Bus doors, measured from the left end of the front.
export const doors = { at: [32.2, 53.1, 74, 94.6, 115.5], w: 14.2, h: 14.5 };
// Glass roof ridges: middle, then the front and back runs.
export const skylights = { at: [-20.9, 0, 21], half: 3.35, eave: 25.6, ridge: 27.9, runs: [[2, 29.8], [-29.2, -1.5]] };

export const carhouse = {
  13555: {
    id: "25-14", name: "North Cambridge carhouse", kind: "brick", tone: block, floors: 1, use: "garage", bearing: 230.2, frontWidth: 127.7,
    sourceDate: "2010-04-14", sourcePeak: 31.393, sourceHeight: 30.1,
    blank: true, entry: false, upper: true, section: true, screenFinish: true, minH: 0.8, minW: 1, roof: 0x9d978b,
    exteriorSource: {
      label: "Wikimedia Commons · 4300streetcar, 13 December 2026",
      url: "https://commons.wikimedia.org/wiki/File:North_Cambridge_Carhouse_December_2026.jpg",
    },
    exteriorNote: "Photographs from 2017 and 2026 guide the front. The back is drawn like the front, and the two ends are estimated.",
  },
};

const far = (f) => f.dist > (f.mobile ? 180 : 330);
const near = (f) => f.dist < (f.mobile ? 80 : 170);
function wall(f, p, from, to) {
  const spot = ([s, n]) => {
    const [X, Y] = world(s, n), x = X - f.X, y = Y - f.Y;
    return [x * f.u + y * f.v, x * f.v - y * f.u];
  };
  const [x, z] = spot(from), [X, Z] = spot(to), pen = offset(p, x, 0, z, Math.atan2(z - Z, X - x));
  pen.w = Math.hypot(X - x, Z - z);
  return pen;
}

function busDoor(f, pen, x) {
  const { w, h } = doors;
  panel(pen, x, 0, 0.06, w + 0.7, h + 0.4, frame);
  panel(pen, x, -0.6, 0.1, w, h + 0.6, door);
  // Tan panels close the top of the older, taller opening.
  panel(pen, x, h + 0.4, 0.1, w + 0.7, 6.6, tan);
  if (far(f)) return;
  pen.box(x, h + 0.2, 0.15, w + 0.7, 0.4, 0.5, frame);
  if (near(f)) {
    for (let k = 1; k < 7; k++) panel(pen, x, (h * k) / 7, 0.13, w, 0.12, doorLine);
    for (const k of [-0.25, 0, 0.25]) panel(pen, x + k * w, h + 0.6, 0.13, 0.08, 4.4, panelLine);
    panel(pen, x, h + 5, 0.13, w + 0.6, 0.1, panelLine);
  }
  // Rough block down both sides of each opening.
  for (const k of [-1, 1]) pen.box(x + k * (w / 2 + 1.1), -0.8, 0.12, 1.1, top - 2.3, 0.45, rough);
}

function crown(f, pen, l, r) {
  pen.box((l + r) / 2, 21.5, 0.12, r - l, 2.1, 0.4, red);
  if (near(f)) for (let x = l + 10.4; x < r - 2; x += 10.4) panel(pen, x, 21.5, 0.35, 0.12, 2.1, 0x8f3f2e);
}
const rim = (pen) => pen.box(pen.w / 2, 23.6, 0.1, pen.w + 0.6, 1.05, 0.9, cap);
const plinth = (f, pen, l, r) => pen.box((l + r) / 2, -2, 0.08, r - l, 5, 0.35, concrete);

function sideDoor(f, pen, x, y = 0) {
  panel(pen, x, y - 0.2, 0.3, 3.8, 7.6, frame);
  panel(pen, x, y - 0.1, 0.34, 3.2, 7.1, gray);
  if (near(f)) pen.box(x + 1.2, y + 3.2, 0.45, 0.4, 0.18, 0.25, cap);
}

function lamp(f, pen, x, y) {
  if (near(f)) { pen.box(x, y, 0.45, 1, 0.8, 0.9, metal); pen.box(x, y - 0.1, 0.55, 0.8, 0.1, 0.6, 0xf3ecd0); }
}

function front(f, pen, office) {
  for (const x of doors.at) busDoor(f, pen, office ? x : pen.w - x);
  const [l, r] = office ? [11.4, pen.w - 3.2] : [3.2, pen.w - 11.4];
  crown(f, pen, l, r);
  rim(pen);
  if (far(f)) return;
  const gap = (doors.at[0] + doors.at[1]) / 2;
  for (const x of [gap, doors.at[2] - 10.4 + 20.8]) lamp(f, pen, office ? x : pen.w - x, 18.8);
  if (!office) return;
  plinth(f, pen, 0, 11.4);
  // Tall office window over the staff door.
  const x = 15.2, w = 6;
  panel(pen, x, -0.3, 0.05, w, 21.6, frame);
  panel(pen, x, 7.6, 0.08, w - 0.4, 1.2, joint);
  if (near(f)) {
    for (let k = 0; k < 6; k++) for (let c = 0; c < 3; c++) panel(pen, x + (c - 1) * 1.88, 9.1 + k * 2.02, 0.1, 1.7, 1.86, k === 1 || k === 2 ? green : glass);
    pen.glass(x - 2, 0.2, 0.1, 1.5, 7.1);
  } else panel(pen, x, 9, 0.1, w - 0.5, 12, glass);
  sideDoor(f, pen, x + 1);
  sideDoor(f, pen, (doors.at[3] + doors.at[4]) / 2);
  lamp(f, pen, 21.5, 16.6);
  lamp(f, pen, 8.4, 9);
  if (!near(f)) return;
  // Bench beside the door, and the conduits between the first two bus doors.
  pen.box(7.6, 1.2, 1.2, 6, 0.25, 1.5, cap);
  for (const k of [-2.4, 2.4]) pen.box(7.6 + k, -0.6, 1.2, 0.3, 1.8, 1.2, cap);
  pen.box(gap, 16.2, 0.5, 2, 2.5, 0.8, metal);
  for (const k of [-0.7, -0.25, 0.2, 0.65]) pen.box(gap + k, 0.5, 0.25, 0.2, 15.7, 0.25, metal);
}

function roofs(f, p) {
  if (far(f)) return;
  const pen = wall(f, p, [0, 0], [1, 0]), { half, eave, ridge, runs } = skylights, up = 0.35, eaveGlass = 0x6f8ea0;
  for (const s of skylights.at) for (const [a, b] of runs) {
    for (const k of [-1, 1]) {
      const quad = [[s + k * half, eave + up, a], [s + k * half, eave + up, b], [s, ridge + up, b], [s, ridge + up, a]];
      pen.form(k > 0 ? quad.reverse() : quad, 0, eaveGlass, "plan");
      if (near(f)) for (let z = a, n = 9, i = 0; i <= n; i++) {
        const at = z + ((b - z) * i) / n, q = [[s + k * half, eave + up * 2, at - 0.1], [s + k * half, eave + up * 2, at + 0.1], [s, ridge + up * 2, at + 0.1], [s, ridge + up * 2, at - 0.1]];
        pen.form(k > 0 ? q.reverse() : q, 0, white, "plan");
      }
    }
    pen.box(s, ridge, (a + b) / 2, 0.4, 0.3, b - a, white);
    // White gable ends show over the parapet.
    for (const [z, way] of [[b + 0.06, 1], [a - 0.06, -1]]) {
      const gable = [[s - half, top, z], [s + half, top, z], [s + half, eave + up, z], [s, ridge + up, z], [s - half, eave + up, z]];
      pen.form(way > 0 ? gable : gable.reverse(), 0, white);
    }
  }
}

export function drawCarhouse(f, p) {
  if (f.row !== 13555) return false;
  if (!f.front) return true;
  const [a, b, c, d] = corners, sides = [wall(f, p, a, b), wall(f, p, b, c), wall(f, p, c, d), wall(f, p, d, a)];
  front(f, sides[0], true);
  front(f, sides[2], false);
  for (const i of [1, 3]) {
    rim(sides[i]);
    if (!far(f)) plinth(f, sides[i], 0, sides[i].w);
  }
  if (!far(f)) sideDoor(f, sides[3], 38);
  roofs(f, p);
  return true;
}
