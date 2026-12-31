// Western at Dodge, opposite the cut stone corner. Three separate
// levels on the Dodge side carry the small lights and red side door.
import { rail } from "../district-stonework.mjs";
import { pivot } from "../neighborhood-joinery.mjs";
import { arcade } from "./arcade.mjs";
import { facing, flight, light } from "./joinery.mjs";

export const westernGable = {
  4744: {
    bearing: 174.46,
    frontWidth: 40.64,
    kind: "wood",
    tone: 0xd3c7b0,
    roof: 0x65625e,
    minW: 2.2,
    minH: 4.6,
    floors: 3,
    requiresTerrain: true,
    paint: exterior,
    exteriorNote:
      "The Western Avenue photo shows a brick front under a flared shingle hood, two broad windows and a recessed entry. The red door and three short windows on Dodge follow the 2024 City view. The side steps follow the City outline. The covered threshold, side trim and rear openings are estimates.",
  },
};

const white = 0xeeeade,
  clay = 0x9d624b,
  slate = 0x615958,
  stone = 0x99938a,
  shade = 0x403632;

// The left hip wraps a short way down Dodge. Individual courses have
// staggered butt joints. Join the return at the same rake on every row.
function hood(f, p) {
  const reach = 2.24, top = 15.36, fall = 4.78;
  const point = (t, u) => {
    const d = 0.12 + t * reach;
    const l = -d * 0.924, r = f.w + d * 0.994;
    return [l + (r - l) * u, top - t * fall, d];
  };
  const courses = f.fine ? 10 : 5, pieces = f.fine ? 43 : 1;
  const shakes = [0x5d4f48, 0x6e5e52, 0x756357, 0x65554f, 0x67584f];
  for (let i = 0; i < courses; i++) {
    const a = i / courses, b = (i + 1) / courses;
    const shift = i % 2 && f.fine ? 0.52 : 0;
    for (let j = 0; j < pieces + shift; j++) {
      const l = Math.max(0, (j - shift) / pieces), r = Math.min(1, (j + 1 - shift) / pieces);
      p.form([point(a, l), point(a, r), point(b, r), point(b, l)], 0,
        shakes[(3 * i + 7 * j + Math.floor(j * j / 9)) % shakes.length]);
    }
    const [l, y, d] = point(b, 0), [r] = point(b, 1);
    p.box((l + r) / 2, y - 0.051, d, r - l, 0.079, 0.113, shade);
    p.form([point(a, 0), point(b, 0), [l + 0.32, y, -2.67], [point(a,0)[0] + 0.24, top - a * fall, -2.67]],
      0, shakes[i % shakes.length], "side");
  }
  const [a,h,d] = point(1,0), [b] = point(1,1);
  p.form([[a, h, d], [a + 0.32, h, -2.67], [0.22, h, -2.67], [0, h, 0], [f.w, h, 0], [b, h, d]], 0, white, "plan");
  p.form([point(0,1),point(1,1),[f.w,h,0],[f.w,top,0]], 0, slate, "side");
  p.box(f.w / 2, 15.28, 0.14, f.w + 0.62, 0.51, 0.67, white);
  p.box(f.w / 2, 15.73, 0.16, f.w + 0.744, 0.221, 0.776, stone);
}

function front(f, p) {
  f.kind = "brick";
  f.tone = clay;
  hood(f, p);
  // The tall narrow lights either side of each broad fixed pane have
  // a horizontal check rail, unlike the centre.
  for (const [x, w] of [[10.44, 8.09], [30.93, 7.23]]) {
    const y = 4.24;
    p.box(x, y - 0.22, 0.155, w + 0.62, 5.77, 0.316, white);
    light(f, p, x, y, w, 4.93, { frame: white, z: 0.421, sill: stone });
    for (const d of [-1,1]) {
      const u = x + d * (w / 2 - 1.54);
      p.box(u, y - 0.04, 0.487, 0.216, 5.03, 0.174, white);
      p.box(u + d * 0.77, y + 2.43, 0.504, 1.54, 0.116, 0.094, white);
    }
  }
  const x = 23.34, w = 4.47, back = 2.35;
  f.recess = arcade(f, 9.05, [[-Infinity, x - w / 2, 0], [x - w / 2, x + w / 2, back], [x + w / 2, Infinity, 0]]);
  const y = (f.rise?.(x, 0) ?? 0) + 0.67;
  p.box(x, y - 0.85, -1.04, w + 0.239, 0.86, 2.85, stone);
  p.box(x, 8.94, -back / 2, w, 0.139, back + 0.015, shade);
  for (const d of [-1,1]) p.box(x + d * w / 2, y - 0.316, -back / 2, 0.23, 9.32 - y, back + 0.019, 0x744538);
  p.box(x, y, -2.21, w - 0.05, 8.97 - y, 0.293, shade);
  p.box(x, y + 0.03, -2.034, 3.29, 7.76, 0.111, 0x664031);
  if (f.fine) {
    for (const u of [x - 0.7,x + 0.7])
      for (const h of [y + 0.47,y + 3.71]) p.box(u,h,-1.965,1.17,2.87,0.082,shade);
    p.box(x + 1.38, y + 2.89, -1.806, 0.15, 0.41, 0.297, stone);
  }
}

function sash(f, p, x, y, w = 2.64, h = 4.85) {
  light(f, p, x, y, w, h, { rows: 2, frame: white, z: 0.222, bar: 0.138 });
  p.box(x, y - 0.221, 0.144, w + 0.67, 0.221, 0.54, white);
  for (const d of [-1,1]) p.box(x + d * (w / 2 + 0.153), y, 0.133, 0.24, h + 0.24, 0.33, white);
}

function gable(f, p) {
  const ridge = 15.503, peak = 21.71, eave = 8.88;
  for (const x of [13.14, 17.55]) sash(f, p, x, 9.49, 2.64, 5.2);
  for (const x of [0, 32.09]) {
    rail(p, x, eave, ridge, peak, 0.18, 0.594, 0.59, white);
    rail(p, x, eave + 0.24, ridge, peak + 0.24, 0.56, 0.161, 0.397, stone);
    p.box(x + (x ? -1.32 : 1.32), eave - 0.147, 0.25, 3.06, 0.48, 0.854, white);
  }
}

function stair(f, p) {
  const x = 2.29, width = 4.22, floor = 2.01;
  p.box(x, -0.26, 0.59, width, floor + 0.26, 1.45, stone);
  flight(f, p, x, width, floor, 3.74, 2, clay, 1.307, [0.29,4.28]);
  p.box(x, floor, 0.133, 3.67, 7.88, 0.28, white);
  p.box(x, floor + 0.069, 0.311, 3.09, 7.49, 0.131, 0x933d32);
  for (const dx of [-0.656,0.656])
    for (const dy of [0.51,3.61]) p.box(x + dx, floor + dy, 0.392, 1.08, dy < 3 ? 2.49 : 3.46, 0.064, 0x80332a);
  p.box(x + 1.27, floor + 3.04, 0.475, 0.143, 0.253, 0.222, shade);
  p.box(x, 9.867, 1.09, 4.94, 0.32, 2.25, white);
  p.box(x, 10.166, 1.11, 5.13, 0.174, 2.39, slate);
  for (const u of [0.37,4.22])
    rail(pivot(p, u, 0, -Math.PI / 2), 0, 8.36, 1.73, 9.91, 0, 0.129, 0.136, white);
}

function exterior(f, p) {
  if (f.front) front(f, p);
  else if (f.base > 15 && facing(f, 174) && f.w > 30) gable(f, p);
  else if (facing(f, 269.01, 0.14) && f.w > 24) {
    f.kind = "shingle";
    f.tone = 0x784f40;
    for (const x of [2.93, 7.61, 20.46]) {
      light(f, p, x, 7.47, 2.97, 1.64, { cols: 2, frame: white, z: 0.239 });
      p.box(x, 7.19, 0.072, 3.56, 2.17, 0.187, white);
    }
    p.box(f.w / 2, 15.41, 0.2, f.w + 0.24, 0.45, 0.59, white);
    p.box(23.21, -0.1, 0.37, 0.24, 15.73, 0.28, white);
    p.box(23.21, 15.26, 0.12, 0.26, 0.341, 0.54, white);
  } else if (!f.base && facing(f, 263.6, 0.15) && Math.abs(f.w - 6.48) < 0.05) stair(f, p);
  else if (facing(f, 263.98, 0.1)) {
    if (f.base > 15) {
      light(f, p, 3.81, 4.82, 2.39, 1.41, { cols: 2, frame: white });
      sash(f, p, 13.66, 1.17, 2.7, 5.08);
    } else if (!f.base && f.w > 9) {
      for (const x of f.w > 14 ? [8.02] : [2.09, 7.41])
        for (const y of [5.14, 16.94]) sash(f, p, x, y);
    }
    if (f.w > 9) p.box(f.w / 2, f.h - 0.37, 0.18, f.w, 0.38, 0.59, white);
  } else if (!f.base && facing(f, 353.98, 0.1) && f.w > 23) {
    light(f, p, 3.64, 19.54, 2.589, 1.35, { cols: 2, frame: white });
    light(f, p, 9.19, 5.23, 1.08, 2.1, { frame: white });
    p.box(f.w / 2, f.h - 0.37, 0.18, f.w, 0.41, 0.59, white);
    // The two attic openings sit up on the triangle 14.17 ft
    // behind this wall. Keep the relief on the triangle itself.
    for (const x of [9.46, 13.48]) {
      p.box(x, 25.11, -14.116, 3.07, 5.14, 0.21, white);
      p.box(x, 25.39, -13.98, 2.51, 4.59, 0.102, 0x43464b);
      p.box(x, 27.58, -13.91, 2.52, 0.14, 0.089, white);
    }
  }
  return true;
}
