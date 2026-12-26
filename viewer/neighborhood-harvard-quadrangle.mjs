// Lawrence, Reed and Burnham Halls, from the west of the former Episcopal
// school quadrangle to the east. See walk/NEIGHBORHOOD-HARVARD.md.
import {
  at,
  pair,
  centres,
  offset,
  layout,
  panel,
  light,
  stair,
  archTrim,
  arched,
  disk,
  rail,
  stroke,
  granite,
  bronze,
  ledge,
  doorway,
  lamp,
  cornice,
} from "./neighborhood-harvard-joinery.mjs";
import { ledgestone } from "./neighborhood-harvard-johns.mjs";

const stone = 0x998777,
  ash = 0x352c29,
  jamb = 0x8f4736,
  sand = 0xd4b792,
  brown = 0x754133,
  slate = 0x595a62;
const graniteField = [0xb29779, 0x9e8c78, 0x857263, 0x938174, 0xb5a391, 0x736559];
const school = { kind: "stone", use: "academic", tone: stone, blank: true, floors: 2, roof: slate };
export const quadrangle = {
  8549: {
    ...school,
    id: "288-9",
    name: "Lawrence Hall",
    bearing: 108.705,
    frontWidth: 58.96,
    upper: true,
    section: true,
    minH: 4,
    crown: [38.4, 0x844033, "brick"],
  },
  17000: {
    ...school,
    id: "288-8",
    name: "Reed Hall",
    bearing: 199.01,
    frontWidth: 22.05,
    upper: true,
    section: true,
    crown: [46.398, brown, "brick"],
  },
  16771: {
    ...school,
    id: "288-10",
    name: "Burnham Hall",
    bearing: 199.08,
    frontWidth: 30.9,
    sourceHeight: 68.4,
    height: 14.2,
    peak: 38.2,
  },
};

function rectangular(f, p, x, y, w, h, segment = false) {
  if (w < 1.24 || h < 2.3) return;
  panel(p, x, y - 0.196, 0.073, w + 0.933, h + 0.632, jamb);
  light(f, p, x, y, w, h, ash, segment ? 2 : 3, segment ? 3 : 4, 1);
  if (segment) archTrim(p, x, y + h + 0.178, 0.149, w * 0.5 + 0.127, 0.424, 0.49, jamb);
  else ledge(p, x, y + h + 0.177, w + 1.068, 0.561, sand, 0.532);
  ledge(p, x, y - 0.571, w + 0.951, 0.356, sand);
}
function coursework(f, p, low = 2.639) {
  const { w, h } = f,
    x = w / 2;
  panel(p, x, -1.517, 0.043, w, 1.518 + low, 0x675d54);
  ledge(p, x, low - 0.59, w, 0.527, sand);
  if (f.fine) ledgestone(f, p, 0, w, low, Math.max(0, h - low - 0.14), 0.025, 0, graniteField);
}
function back(f, p, n = layout(f.w, 10)) {
  const { w, h } = f,
    x = w / 2;
  if (f.base || w < 3.562 || h < 8.1) return;
  const t = f.dist < 92 ? f : { ...f, fine: false };
  coursework(t, p, 2.056);
  const m = layout(h - 2.351, 12.242),
    pitch = w / n,
    dy = (h - 2.638) / m;
  for (const a of centres(n, x, pitch))
    for (let k = 0; k < m; k++) {
      rectangular(
        t,
        p,
        a,
        2.665 + dy * (k + 0.134),
        Math.min(3.661, pitch * 0.469),
        Math.min(7.277, dy * 0.581),
        k > 0,
      );
    }
  ledge(p, x, h - 0.412, w, 0.452, brown);
}

function lawrence(f, p) {
  const { w, h, base } = f,
    x = w / 2,
    front = at(f, 108.715, 2.3);
  if (base > 37.95) {
    ledge(p, x, h - 0.72, w + 0.25, 0.695, brown, 0.763);
    if (f.fine) for (const a of centres(2, x, w / 3)) panel(p, a, h - 1.855, 0.102, w * 0.218, 0.89, ash);
    return;
  }
  if (base > 23) {
    if (w > 4.3 && w < 6.151 && front) {
      f.kind = "brick";
      f.tone = jamb;
      rectangular(f, p, x, 0.441, 2.788, Math.max(3.168, h - 1.68), true);
      for (const d of pair) rail(p, x + d * (x + 0.101), h - 0.126, x, h + 1.236, 0.159, 0.262, 0.601, ash);
    }
    return;
  }
  if (!front || h < 23) return back(f, p);
  coursework(f, p, 3.173);
  const paired = w > 10 && w < 11 && h > 34;
  const useDoor = (w > 20 && w < 21) || (w > 12.13 && w < 12.2);
  const n = f.front ? 5 : paired ? 1 : layout(w, 10.61),
    pitch = w / n;
  for (const d of pair) {
    const a = x + d * (x - 0.444);
    p.box(a, 2.954, 0.083, 0.888, h - 3.055, 0.298, jamb);
    if (paired) rail(p, x + d * (x + 0.186), h - 0.074, x, h + 2.422, 0.201, 0.387, 0.689, ash);
  }
  for (const [i, a] of centres(n, x, pitch).entries()) {
    for (const [j, y] of [5.028, 16.623, 28.484].entries()) {
      if (j === 2 && !paired) continue;
      if (!j && ((useDoor && !i) || (f.front && i === 2))) {
        stair(f, p, a, 3.171, 8.683, 4.719, true);
        panel(p, a, 3.003, 0.096, 7.986, 9.915, jamb);
        doorway(p, f, a, 3.171, 5.918, 8.424, 0x65432b, ash, 2);
        ledge(p, a, 12.001, 7.642, 0.429, sand);
        lamp(f, p, a + 3.772, 9.128);
        p.apron?.([
          [a - 3.873, 4.212],
          [a + 3.873, 4.212],
          [a + 3.873, 19.72],
          [a - 3.873, 19.72],
        ]);
        continue;
      }
      if (paired) {
        for (const b of centres(2, a, 4.066)) rectangular(f, p, b, y, 2.797, j === 2 ? 5.24 : 6.663, true);
      } else rectangular(f, p, a, y, 3.68, 6.674, true);
    }
    if (paired) {
      for (const y of [4.19, 15.798, 27.654]) ledge(p, a, y, w + 0.174, 0.496, sand, 1.117);
    }
  }
  for (const y of [14.138, 25.842]) ledge(p, x, y, w, 0.387, jamb);
  if (!paired) ledge(p, x, h - 0.682, w, 0.623, ash, 0.869);
}

// Eleven adjoining arch spans, the outermost tying the other halls to
// the arcade. Their shadowed backing lies just in front of the actual
// stepped City surface. The colonnade is decorative and not traversable.
function loggia(f, p) {
  const x = f.w / 2,
    y = 0.86;
  const edges = [
    -27.23, -20.778, -14.234, -7.858, -1.441, 6.284, 15.762, 23.489, 29.904, 36.282, 42.824, 49.276,
  ];
  p.box(x, -0.646, -0.056, 76.514, y + 0.651, 3.083, granite);
  p.box(x, y - 0.253, -0.251, 76.902, 0.32, 3.821, sand);
  p.box(x, 12.036, -1.042, 76.519, 0.964, 4.981, sand);
  p.box(x, 13.012, -1.125, 76.833, 0.432, 5.384, 0xa68564);
  p.box(x, 13.331, -1.328, 77.121, 0.339, 5.933, sand);
  for (let i = 0; i < edges.length - 1; i++) {
    const l = edges[i],
      r = edges[i + 1],
      c = (l + r) / 2,
      radius = (r - l) * 0.5 - 0.599;
    const central = i === 5,
      inner = i >= 4 && i <= 6;
    const top = 8.478,
      rise = central ? 2.981 : 2.532;
    const depth = inner ? 0.124 : -3.412;
    const q = offset(p, 0, 0, depth);
    panel(q, c, y, -0.007, r - l + 0.012, 11.083, 0x411f17);
    arched(q, c, top, 0.039, radius + 0.324, rise + 0.374, y, central ? 0x281815 : 0x35231f, true);
    if (central) {
      doorway(q, f, x, 0.918, 5.892, 7.784, 0x55341f, 0x8a593b, 2);
      stair(f, p, x, 0.937, 7.149, 2.843);
      p.apron?.([
        [x - 4.107, 2.23],
        [x + 4.107, 2.23],
        [x + 4.107, 15.181],
        [x - 4.107, 15.181],
      ]);
    } else if (f.fine && !inner) {
      panel(q, c, 2.807, 0.076, 2.951, 4.866, 0x242426);
      panel(q, c, 4.918, 0.134, 2.96, 0.161, brown);
      ledge(q, c, 2.7, 3.392, 0.318, 0x8e674b);
    }
    const cap = offset(p, 0, 0, 0.869);
    const u = radius + 0.498;
    for (const d of pair)
      cap.form(
        [
          [c, top + rise],
          [c + d * u, top],
          [c + d * u, 12.114],
          [c, 12.114],
        ],
        0,
        jamb,
      );
    archTrim(cap, c, top, 0.117, radius, rise, 0.712, jamb, true);
    archTrim(cap, c, top, 0.179, radius + 0.507, rise + 0.496, 0.154, ash, true);
    cap.form(
      [
        [c - 0.401, top + rise - 0.112],
        [c + 0.401, top + rise - 0.112],
        [c + 0.691, top + rise + 0.746],
        [c - 0.691, top + rise + 0.746],
      ],
      0.255,
      sand,
    );
    if (f.fine) {
      for (const d of pair)
        cap.form(
          [
            [c + d * (radius - 0.161), top],
            [c + d * (radius + 0.671), top + 0.141],
            [c + d * radius, top + 1.097],
            [c + d * (radius - 0.457), top + 0.88],
          ],
          0.204,
          sand,
        );
      cap.form(
        [
          [c - 0.391, top + rise - 0.029],
          [c + 0.391, top + rise - 0.029],
          [c + 0.375, top + rise - 0.076, -1.057],
          [c - 0.375, top + rise - 0.076, -1.057],
        ],
        0.112,
        0xaa805b,
        "plan",
      );
    }
  }
  for (const [i, a] of edges.entries()) {
    const pier = i === 5 || i === 6 || !i || i === edges.length - 1;
    if (pier) {
      p.box(a, y, 0.433, 1.582, 8.114, 1.586, jamb);
      p.box(a, 1.232, 1.237, 0.794, 5.943, 0.164, brown);
      p.box(a, y, 0.437, 2.133, 0.681, 1.834, sand);
    } else p.column(a, y, 0.852, 1.089, 6.974, 0xc2a07a);
    p.box(a, 7.861, 0.789, 1.588, 0.681, 1.424, sand);
    p.box(a, 8.446, 0.738, 1.872, 0.336, 1.759, sand);
    p.box(a, y, 0.722, 1.633, 0.712, 1.561, sand);
    if (f.fine) {
      p.column(a, 7.426, 0.841, 1.424, 0.551, 0xb08d68);
      for (const d of pair) {
        disk(p, a + d * 0.375, 8.161, 1.516, 0.226, 0x79523b, 13);
        disk(p, a + d * 0.375, 8.161, 1.543, 0.136, sand, 9);
      }
    }
  }
}

function reed(f, p) {
  const { w, h, base } = f,
    x = w / 2;
  if (base) return;
  if (at(f, 199) && !f.front) {
    if (w > 10) {
      ledgestone(f, p, 0, w, 12.679, h - 12.705);
      for (const a of centres(2, x, w * 0.555)) rectangular(f, p, a, 16.204, 3.771, 9.14);
      cornice(f, p, h, brown, ash, 0.814);
    }
    if (w > 6) for (const y of [14.119, 25.839]) ledge(p, x, y, w, 0.481, jamb);
    return;
  }
  if (!f.front) return back(f, p);
  loggia(f, p);
  ledgestone(f, p, 0, w, 13.54, 18.327);
  for (const a of centres(4, x, 5.01)) {
    panel(p, a, 14.15, 0.079, 5.062, 16.931, jamb);
    light(f, p, a, 15.419, 4.042, 10.149, ash, 2, 4, 1);
    light(f, p, a, 26.752, 4.042, 3.181, ash, 2, 1, 1);
    for (const d of pair) p.box(a + d * 2.387, 14.69, 0.172, 0.271, 15.608, 0.456, brown);
  }
  for (const y of [14.687, 25.999, 30.524]) ledge(p, x, y, w + 0.482, 0.584, sand, 0.97);
  // Stepped pediment behind a sloping canopy. The raised return lies
  // 5.4 ft behind this frame in the 2018 model.
  p.form(
    [
      [-0.15, 32.064, 0.458],
      [w + 0.15, 32.064, 0.458],
      [w + 0.18, 36.73, -5.288],
      [-0.15, 36.73, -5.288],
    ],
    0,
    slate,
    "plan",
  );
  for (const a of centres(14, x, 1.636))
    p.form(
      [
        [a - 0.067, 32.121, 0.483],
        [a + 0.073, 32.121, 0.483],
        [a + 0.073, 36.768, -5.286],
        [a - 0.067, 36.768, -5.286],
      ],
      0,
      0x717075,
      "plan",
    );
  const g = offset(p, 0, 0, -5.214);
  ledgestone(f, g, -0.36, w + 0.343, 36.5, 16.68, 0.083, 0.66);
  for (const a of centres(2, x, 4.264)) rectangular(f, g, a, 37.299, 2.734, 5.679);
  for (const y of [44.811, 45.59]) ledge(g, x, y, 10.173, 0.468, jamb);
  for (const d of pair) {
    let b = x + d * 11.324,
      y = 36.319;
    for (const [step, lift] of [
      [1.87, 3.6],
      [5.402, 6.729],
    ]) {
      g.form(
        [
          [b, y - 0.34],
          [b, y + lift],
          [x, y + lift],
          [x, y - 0.34],
        ],
        0.035,
        stone,
      );
      g.box(b, y, 0.189, 0.74, lift, 0.761, jamb);
      ledge(g, b, y + lift - 0.271, 1.33, 0.387, brown);
      const u = b - step * d;
      rail(g, u, y + lift, b, y + lift, 0.218, 0.637, 0.717, jamb);
      b = u;
      y += lift;
    }
    rail(g, b, y, x, 53.649, 0.217, 0.536, 0.697, jamb);
  }
}

function tiledRoof(f, p, left, right, front, back, eave, ridge, color = stone) {
  const peak = (right + left) / 2;
  for (const z of [front, back])
    p.form(
      [
        [left, eave - 0.162],
        [right, eave - 0.162],
        [peak, ridge],
      ],
      z,
      color,
    );
  for (const a of [left, right]) {
    p.form(
      [
        [a, eave, front],
        [peak, ridge, front],
        [peak, ridge, back],
        [a, eave, back],
      ],
      0,
      slate,
      "plan",
    );
    if (f.fine)
      for (let j = 1; j < 17; j++) {
        const line = (k) => [a + ((peak - a) * k) / 17, eave + ((ridge - eave) * k) / 17 + 0.047];
        const [A, H] = line(j),
          [B, J] = line(j + 0.114);
        p.form(
          [
            [A, H, front],
            [B, J, front],
            [B, J, back],
            [A, H, back],
          ],
          0,
          0x3b4148,
          "plan",
        );
      }
  }
}

function roseWindow(f, p, x, y, r) {
  const full = f.fine ? 64 : 32;
  disk(p, x, y, 0.156, r + 0.858, brown, full);
  disk(p, x, y, 0.194, r + 0.47, sand, full);
  disk(p, x, y, 0.23, r, ash, full);
  disk(p, x, y, 0.25, r - 0.487, 0x292b32, full);
  const n = 12;
  for (let j = 0; j < n; j++) {
    const a = (j * Math.PI * 2) / n;
    const u = Math.sin(a),
      v = Math.cos(a);
    disk(p, x + r * 0.696 * u, y + r * 0.696 * v, 0.259, r * 0.155, 0x4e5861, 12);
    stroke(
      p,
      x + r * 0.188 * u,
      y + r * 0.188 * v,
      x + r * 0.477 * u,
      y + r * 0.477 * v,
      0.273,
      0.147,
      bronze,
    );
    if (f.fine) {
      const at = (d, radius) => [x + Math.sin(a + d) * radius, y + Math.cos(a + d) * radius];
      p.form(
        [at(-0.223, r + 0.615), at(0.224, r + 0.615), at(0.224, r + 0.958), at(-0.223, r + 0.958)],
        0.322,
        j % 3 ? jamb : sand,
      );
    }
  }
  disk(p, x, y, 0.288, r * 0.226, brown, 24);
  disk(p, x, y, 0.329, r * 0.162, 0x515970, 24);
}

// The City has no Burnham roof. Only the unmeshed, guarded illustrated
// copy uses this lower wall. The 2021 scan shows a rear volume almost a
// story higher than the front. Ridge positions and the transverse bay
// come from sections perpendicular to the 30.90 ft south wall.
function refectoryRoof(f, p) {
  const w = f.w,
    x = w / 2;
  tiledRoof(f, p, -0.057, 30.937, 0.033, -55.349, 14.202, 33.112);
  // North extension and its higher eaves. Panels stop at the party roof.
  p.box(10.63, 14.18, -76.841, 25.309, 10.185, 44.693, stone);
  tiledRoof(f, p, -2.043, 23.34, -54.34, -99.241, 24.314, 38.178);
  // The front of the higher extension is visible on both roof cheeks.
  const cheek = offset(p, 0, 0, -54.291);
  ledgestone(f, cheek, -2.026, 23.349, 24.342, 13.686, 0.048, 0.929, graniteField);
  for (const a of [-1.994, 23.35]) rail(cheek, a, 24.361, 10.652, 38.146, 0.18, 0.55, 0.623, jamb);
  for (const a of [5.038, 11.022]) rectangular(f, cheek, a, 28.975, 1.827, 3.267, true);
  // Low eastern wing under a second gable across the rear of the refectory.
  tiledRoof(f, p, 15.313, 46.425, -37.477, -68.21, 14.177, 27.922);
  p.box(30.414, 22.51, -40.459, 3.282, 14.86, 3.983, jamb);
  p.box(30.414, 37.116, -40.459, 3.826, 0.923, 4.447, brown);
  const east = offset(p, 29.34, 0, -37.437);
  for (const d of pair) rail(east, 1.545, 27.906, 1.545 + d * 15.55, 14.261, 0.174, 0.648, 0.632, jamb);
  rectangular(f, east, 8.13, 14.777, 2.431, 4.479, true);
  // Stepped polychrome south face around a large wheel of tracery.
  ledgestone(f, p, 0, w, 14.178, 18.756, 0.077, 0.822, graniteField);
  roseWindow(f, p, x, 15.231, 5.791);
  for (const d of pair) {
    const foot = x + d * 15.161;
    const knee = x + d * 11.113;
    p.form(
      [
        [foot, 14.24],
        [foot, 18.485],
        [knee, 18.485],
        [knee, 14.24],
      ],
      0.063,
      stone,
    );
    p.box(foot, 8.355, 0.211, 0.602, 10.542, 0.69, jamb);
    ledge(p, foot, 18.635, 1.39, 0.341, brown);
    rail(p, foot, 18.454, knee, 18.454, 0.226, 0.495, 0.657, jamb);
    const h = 33.175 - ((33.175 - 14.207) * 11.113) / 15.44;
    rail(p, knee, h, x, 33.175, 0.234, 0.665, 0.748, jamb);
    for (const y of [3.347, 5.474, 7.966]) ledge(p, x + d * 12.128, y, 6.266, 0.33, jamb);
    p.box(x + d * 14.822, 1.278, 0.342, 0.913, 8.083, 0.883, jamb);
  }
  ledge(p, x, 23.196, 15.67, 0.554, jamb);
  for (const a of centres(3, x, 2.022)) panel(p, a, 25.129, 0.173, 1.197, 1.863, ash);
}

function burnham(f, p) {
  const { w } = f,
    x = w / 2;
  coursework(f, p, 2.113);
  if (f.front) {
    refectoryRoof(f, p);
    return;
  }
  const tall =
    (at(f, 19) && w > 24) || (at(f, 289) && w > 39 && w < 43) || (at(f, 109) && w > 30.878 && w < 32);
  const hall = (at(f, 289) && w > 44) || (at(f, 109) && w > 36);
  const n = layout(w, hall ? 8.553 : 9.736);
  if (!hall && w < 6.323) return;
  if (tall) {
    panel(p, x, 14.157, 0.035, w, 10.17, stone);
    ledgestone(f, p, 0, w, 14.23, 10.1, 0.055, 0, graniteField);
    ledge(p, x, 23.813, w, 0.594, ash);
    if (at(f, 19)) {
      ledgestone(f, p, 0, w, 24.356, 13.644, 0.147, 0.927, graniteField);
      for (const d of pair) rail(p, x, 38.092, x + d * x, 24.304, 0.253, 0.663, 0.664, jamb);
      for (const a of centres(2, x, 4.591)) rectangular(f, p, a, 25.519, 2.496, 5.261);
    }
  }
  for (const a of centres(n, x, w / n)) {
    rectangular(f, p, a, hall ? 4.742 : 3.066, hall ? 4.084 : 3.582, hall ? 7.355 : 6.974, true);
    if (tall) rectangular(f, p, a, 14.94, 3.254, 6.778, true);
  }
  ledge(p, x, 13.779, w, 0.487, brown, 0.972);
  if (hall)
    for (const a of centres(n + 1, x, (w - 1.323) / n)) {
      p.box(a, 1.254, 0.368, 1.106, 10.109, 0.728, jamb);
      p.box(a, 11.302, 0.486, 1.36, 0.465, 0.971, sand);
    }
}

export function drawQuadrangle(f, p) {
  switch (f.row) {
    case 17000:
      reed(f, p);
      break;
    case 8549:
      lawrence(f, p);
      break;
    case 16771:
      burnham(f, p);
      break;
    default:
      return false;
  }
  return true;
}
