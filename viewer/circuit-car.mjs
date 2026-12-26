// Original compact rally coupe. All dimensions are in feet, centered above
// the road. +X is the driver's right, -Z is forward and +Y is up.
import { reflectionGLSL, coupeShadow } from "./circuit-optics.mjs";
import * as T from "three";

const tau = 2 * Math.PI,
  { cos, sin, abs, min, max } = Math;
const radius = 1.14,
  axle = 4.33,
  track = 2.72;
const side = [-1, 1];
const rubber = 0x171b22,
  black = 0x101a23,
  alloy = 0x929eaa,
  clear = 0x132536;
const cream = 0xffefc9;
const liveries = [
  { paint: 0x094466, shoulderColor: 0x116688, accent: 0xff6a19, stripe: cream },
  { paint: 0xe43818, shoulderColor: 0xf45824, accent: 0x252f46, stripe: cream },
  { paint: 0xffcb44, shoulderColor: 0xffde62, accent: 0xe34421, stripe: 0x202d42 },
  { paint: 0x09815b, shoulderColor: 0x18a472, accent: 0xffbc22, stripe: cream },
];
const glyphs = [
  [
    [0, 0, 0, 2],
    [1, 0, 1, 2],
    [0, 0, 1, 0],
    [0, 2, 1, 2],
  ],
  [
    [0.55, 0, 0.55, 2],
    [0.2, 1.7, 0.55, 2],
    [0.15, 0, 0.92, 0],
  ],
  [
    [0, 2, 1, 2],
    [1, 1, 1, 2],
    [0, 1, 1, 1],
    [0, 0, 0, 1],
    [0, 0, 1, 0],
  ],
  [
    [0, 2, 1, 2],
    [1, 0, 1, 2],
    [0, 1, 1, 1],
    [0, 0, 1, 0],
  ],
];
const matte = 0,
  enamel = 1,
  glass = 2,
  lamp = 3,
  stop = 4,
  metal = 5,
  brakeOnly = 6;
const mix = (a, b, t) => a + (b - a) * t;
const unit = (x) => max(0, min(1, x));

// Generate separate grids at hard creases. Within each grid the sharing
// of vertices gives continuous highlights over curved sheet metal.
function panels() {
  const positions = [],
    colors = [],
    finishes = [],
    indices = [],
    color = new T.Color();
  function grid(cols, rows, fn, tint, finish = matte, flip = false) {
    color.setHex(tint);
    for (let j = 0; j <= rows; j++) {
      for (let i = 0; i <= cols; i++) {
        const k = finishes.length;
        positions.push(...fn(i / cols, j / rows));
        colors.push(color.r, color.g, color.b);
        finishes.push(finish);
        if (i && j) {
          if (flip) indices.push(k - cols - 2, k, k - cols - 1, k - cols - 2, k - 1, k);
          else indices.push(k - cols - 2, k - cols - 1, k, k - cols - 2, k, k - 1);
        }
      }
    }
  }
  function quad(a, b, c, d, tint, kind = matte) {
    grid(1, 1, (u, v) => (v ? (u ? c : d) : u ? b : a), tint, kind);
  }
  function beam(a, b, w, h, tint, kind = matte) {
    const start = new T.Vector3(...a),
      end = new T.Vector3(...b);
    const v = end.clone().sub(start).normalize();
    const across = new T.Vector3(0, 1, 0);
    if (abs(v.y) > 0.99) across.set(0, 0, 1);
    across.cross(v).normalize();
    const up = v.clone().cross(across);
    const corners = [start, end].flatMap((p) =>
      [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ].map(([s, t]) =>
        p
          .clone()
          .addScaledVector(across, (s * w) / 2)
          .addScaledVector(up, (t * h) / 2)
          .toArray(),
      ),
    );
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      quad(corners[i], corners[j], corners[j + 4], corners[i + 4], tint, kind);
    }
    quad(...corners.slice(0, 4), tint, kind);
    quad(...corners.slice(4), tint, kind);
  }
  function box(x, y, z, w, h, d, tint, kind) {
    beam([x, y, z - d / 2], [x, y, z + d / 2], w, h, tint, kind);
  }
  function ellipsoid(x, y, z, w, h, d, tint, kind) {
    grid(
      16,
      7,
      (u, v) => {
        const a = u * tau,
          b = (v - 0.5) * Math.PI;
        return [x + w * cos(a) * cos(b), y + h * sin(b), z + d * sin(a) * cos(b)];
      },
      tint,
      kind,
    );
  }
  function finish() {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    g.setAttribute("finish", new T.Float32BufferAttribute(finishes, 1));
    g.setIndex(indices);
    g.computeVertexNormals();
    g.computeBoundingBox();
    g.computeBoundingSphere();
    return g;
  }
  return { grid, quad, box, beam, ellipsoid, finish };
}

// Cubic Hermite interpolation between measured-out design stations.
// Use a horizontal tangent on either side of a local peak or trough.
function profile(knots, index) {
  const slopes = knots.slice(1).map((p, i) => (p[index] - knots[i][index]) / (p[0] - knots[i][0]));
  const tangent = (i) => {
    const a = slopes[i - 1] ?? slopes[0],
      b = slopes[i] ?? slopes.at(-1);
    return a * b > 0 ? (2 * a * b) / (a + b) : 0;
  };
  return (z) => {
    let i = 0;
    while (i + 2 < knots.length && z > knots[i + 1][0]) i++;
    const a = knots[i],
      b = knots[i + 1],
      d = b[0] - a[0],
      t = unit((z - a[0]) / d);
    return (
      mix(a[index], b[index], t * t * (3 - 2 * t)) + t * (1 - t) * d * ((1 - t) * tangent(i) - t * tangent(i + 1))
    );
  };
}

const nose = -7.02,
  tail = 6.94;
// z, half width, center height, top of shoulder.
const shell = [
  [nose, 2.67, 1.96, 1.79],
  [-6.68, 2.96, 2.19, 2.08],
  [-5.69, 3.09, 2.41, 2.51],
  [-4.33, 3.15, 2.54, 2.74],
  [-2.88, 3.04, 2.66, 2.56],
  [0, 3.01, 2.71, 2.53],
  [2.56, 3.1, 2.78, 2.71],
  [4.33, 3.23, 2.86, 2.92],
  [5.97, 3.16, 2.91, 2.8],
  [6.67, 3.02, 2.84, 2.67],
  [tail, 2.79, 2.73, 2.55],
];
const width = profile(shell, 1),
  deck = profile(shell, 2),
  shoulder = profile(shell, 3);
function deckY(x, z) {
  const q = abs(x) / width(z);
  return deck(z) - 0.078 * q * q + (shoulder(z) - deck(z) + 0.136) * q ** 5;
}
function opening(z) {
  const delta = abs(abs(z) - axle);
  return delta >= 1.35
    ? 0.56
    : delta > 1.285
      ? mix(radius, 0.56, (delta - 1.285) / 0.065)
      : radius + Math.sqrt(1.285 ** 2 - delta ** 2);
}
function flank(z, y) {
  const t = unit((y - 0.56) / (shoulder(z) - 0.56));
  return width(z) - 0.094 * (1 - t) ** 2 - 0.057 * sin(2 * Math.PI * t);
}

function bodywork(p, { paint, shoulderColor, accent, stripe }, number) {
  const { grid, quad, box, beam, ellipsoid } = p;
  const Z = (t) => mix(nose, tail, t);
  const stripes = [
    [-0.69, 0.27, stripe],
    [0.381, 0.646, accent],
    [0.72, 0.79, stripe],
  ];
  for (const s of side) {
    grid(
      10,
      66,
      (u, v) => {
        const z = Z(v),
          x = s * 0.945 * u * width(z);
        return [x, deckY(x, z), z];
      },
      paint,
      enamel,
      s > 0,
    );
    grid(
      4,
      66,
      (u, v) => {
        const z = Z(v),
          x = 0.945 * width(z);
        return [
          s * (x + (width(z) - x) * sin((u * Math.PI) / 2)),
          mix(shoulder(z), deckY(x, z), cos((u * Math.PI) / 2)),
          z,
        ];
      },
      shoulderColor,
      enamel,
      s > 0,
    );
    grid(
      4,
      193,
      (u, v) => {
        const z = Z(v),
          y = mix(opening(z), shoulder(z), u);
        return [s * flank(z, y), y, z];
      },
      paint,
      enamel,
      s < 0,
    );
    // Curved steel lip around each opening and a dark inner liner.
    for (const center of [-axle, axle]) {
      for (const [ra, rb, col, material, offset] of [
        [1.26, 1.348, black, matte, 0.045],
        [1.347, 1.402, shoulderColor, enamel, 0.032],
      ]) {
        grid(
          30,
          1,
          (u, v) => {
            const a = mix(-0.405, Math.PI + 0.405, u),
              r = mix(ra, rb, v);
            const y = radius + r * sin(a),
              z = center + r * cos(a);
            return [s * (flank(z, y) + offset), y, z];
          },
          col,
          material,
        );
      }
      grid(
        26,
        1,
        (u, v) => {
          const a = mix(-0.41, Math.PI + 0.41, u);
          const y = radius + 1.265 * sin(a),
            z = center + 1.265 * cos(a);
          return [s * mix(1.93, flank(z, y) + 0.04, v), y, z];
        },
        black,
      );
    }
    // Rally livery rises past the rear quarter panel.
    for (const [h0, h1, tint] of [
      [0.05, 0.21, accent],
      [0.285, 0.625, stripe],
    ]) {
      grid(
        16,
        1,
        (u, v) => {
          const z = mix(-2.976, 3.016, u),
            y = 0.577 + mix(h0, h1, v) + max(0, u - 0.748) * 2.78;
          return [s * (flank(z, y) + 0.033), y, z];
        },
        tint,
        enamel,
      );
    }
    for (const z of [-2.52, 1.95]) {
      grid(
        1,
        11,
        (u, v) => {
          const y = mix(0.73, shoulder(z), v),
            a = z + u * 0.034 + 0.14 * sin(Math.PI * v);
          return [s * (flank(a, y) + 0.043), y, a];
        },
        black,
      );
    }
    box(s * 3.008, 0.552, 0, 0.28, 0.234, 6.02, black);
    box(s * 3.12, 0.563, 0.12, 0.082, 0.08, 5.78, accent, enamel);
    box(s * (flank(1.19, 2.29) + 0.043), 2.29, 1.19, 0.075, 0.132, 0.59, black);
    beam([s * 2.61, 2.82, -2.32], [s * 3.13, 3.085, -2.1], 0.14, 0.14, black);
    ellipsoid(s * 3.222, 3.128, -2.08, 0.42, 0.192, 0.24, accent, enamel);
    ellipsoid(s * 3.223, 3.119, -1.959, 0.367, 0.158, 0.152, black);
    ellipsoid(s * 3.222, 3.117, -1.924, 0.32, 0.123, 0.149, clear, glass);
  }
  // A cream competition number disc on either door.
  for (const s of side) {
    const letter = (y, d, push = 0.094) => {
      const z = -0.564 - (d + 0.564) * s;
      return [s * (flank(z, y) + push), y, z];
    };
    for (const [r, col, off] of [
      [0.698, black, 0.061],
      [0.648, cream, 0.073],
    ]) {
      grid(36, 3, (u, v) => letter(1.886 + sin(u * tau) * r * v, -0.564 + cos(u * tau) * r * v, off), col);
    }
    const stroke = (y0, z0, y1, z1, w) => {
      const theta = Math.atan2(y1 - y0, z1 - z0),
        x = 0.5 * w * cos(theta),
        z = 0.5 * w * sin(theta);
      grid(
        1,
        6,
        (u, v) => letter(mix(y0, y1, v) + x * (2 * u - 1), mix(z0, z1, v) - z * (2 * u - 1), 0.115),
        black,
      );
    };
    for (const [x0, y0, x1, y1] of glyphs[number])
      stroke(1.582 + y0 * 0.304, -0.917 + x0 * 0.264, 1.582 + y1 * 0.304, -0.917 + x1 * 0.264, 0.103);
    stroke(2.19, -0.519, 2.19, -0.172, 0.107);
    stroke(2.203, -0.226, 1.53, -0.443, 0.104);
  }
  for (const [from, to] of [
    [nose, -2.96],
    [4.74, tail],
  ]) {
    for (const [a, b, tint] of stripes) {
      grid(
        2,
        30,
        (u, v) => {
          const z = mix(from, to, v),
            x = mix(a, b, u);
          return [x, deckY(x, z) + 0.015, z];
        },
        tint,
        enamel,
        true,
      );
    }
  }
  // Close the underbody behind the wheel wells.
  box(0, 0.62, 0, 4.07, 0.25, 13.57, black);
  for (const [z, d] of [
    [-6.33, 1.32],
    [0, 5.93],
    [6.29, 1.27],
  ])
    box(0, 1.08, z, 5.12, 1.11, d, black);
  box(0, 1.438, 0, 4.1, 1.5, 12.37, black);
  // Thin cooling slots follow the curvature of the front fenders.
  for (const s of side)
    for (let j = 0; j < 5; j++) {
      const z = -4.48 + j * 0.187,
        x = s * 1.85;
      beam(
        [x - 0.442, deckY(x - 0.442, z) + 0.041, z],
        [x + 0.442, deckY(x + 0.442, z) + 0.041, z],
        0.125,
        0.061,
        black,
      );
    }
  for (const z of [nose, tail]) {
    grid(
      36,
      1,
      (u, v) => {
        const x = (2 * u - 1) * width(z);
        return [x, mix(0.57, deckY(x, z), v), z];
      },
      paint,
      enamel,
      z < 0,
    );
    for (const [a, b, tint] of stripes)
      quad(
        [a, 1.32, z * 1.002],
        [b, 1.32, z * 1.002],
        [b, deckY(b, z), z * 1.002],
        [a, deckY(a, z), z * 1.002],
        tint,
        enamel,
      );
  }
}

const canopy = [
  [-3.32, 2.56, 2.61],
  [-2.95, 2.49, 2.92],
  [-1.44, 2.137, 4.16],
  [-0.9, 2.078, 4.423],
  [0.07, 2.062, 4.532],
  [1.42, 2.129, 4.475],
  [1.98, 2.165, 4.352],
  [3.88, 2.417, 3.413],
  [4.9, 2.56, 2.842],
  [5.15, 2.63, 2.797],
];
const topWidth = profile(canopy, 1),
  top = profile(canopy, 2);
const roofY = (x, z) => top(z) - 0.144 * (x / topWidth(z)) ** 2;
function cabin({ grid, box, beam }, { accent, paint, stripe }) {
  const crown = (z0, z1, x0, x1, tint, finish, offset = 0) =>
    grid(
      15,
      Math.ceil((z1 - z0) * 6),
      (u, v) => {
        const z = mix(z0, z1, v),
          x = mix(x0, x1, u) * topWidth(z);
        return [x, roofY(x, z) + offset, z];
      },
      tint,
      finish,
      true,
    );
  crown(-3.32, 5.15, -1, 1, paint, enamel);
  for (const [z0, z1] of [
    [-3.16, -1.25],
    [1.81, 4.62],
  ]) {
    crown(z0 - 0.058, z1 + 0.053, -0.96, 0.96, black, matte, 0.016);
    crown(z0, z1, -0.925, 0.925, clear, glass, 0.039);
  }
  for (const [a, b, tint] of [
    [-0.69, 0.27, stripe],
    [0.381, 0.646, accent],
    [0.72, 0.79, stripe],
  ]) {
    grid(
      2,
      21,
      (u, v) => {
        const z = mix(-1.21, 1.755, v),
          x = mix(a, b, u);
        return [x, roofY(x, z) + 0.021, z];
      },
      tint,
      enamel,
      true,
    );
  }
  for (const s of side) {
    const wrap = (z0, z1, bottom, height, tint, kind, push) =>
      grid(
        32,
        5,
        (u, v) => {
          const z = mix(z0, z1, u),
            w = topWidth(z),
            t = mix(bottom, height, v);
          const lower = 2.735 + 0.07 * cos(z),
            x = mix(lower, w, t) + sin(t * Math.PI) * 0.051;
          return [s * (x + push), mix(deck(z) - 0.12, roofY(w, z), t), z];
        },
        tint,
        kind,
        s > 0,
      );
    wrap(-3.32, 5.15, 0, 1, paint, enamel, 0);
    wrap(-2.964, 3.605, 0.071, 0.975, black, matte, 0.023);
    wrap(-2.776, 1.065, 0.139, 0.921, clear, glass, 0.04);
    wrap(1.247, 3.396, 0.153, 0.902, clear, glass, 0.04);
    wrap(-2.763, 2.89, 0.079, 0.108, alloy, metal, 0.045);
    beam([s * 1.63, 2.97, 4.64], [s * 1.89, 2.965, 4.57], 0.12, 0.07, black);
  }
  // Demister wires and the high-mounted brake light are on the outside
  // of the curved glass by a few thousandths of a foot to avoid flicker.
  for (let j = 0; j < 9; j++) crown(2.12 + j * 0.242, 2.131 + j * 0.242, -0.9, 0.9, 0x364348, matte, 0.048);
  crown(1.885, 2.017, -0.308, 0.308, 0xfb2821, brakeOnly, 0.066);
  beam([-0.16, 4.45, 1.315], [-0.16, 4.989, 1.725], 0.044, 0.043, black);
  box(-0.16, 4.51, 1.36, 0.17, 0.104, 0.28, black);
}

function rear({ box, beam, grid, quad }, { accent, paint }, number) {
  const z = tail;
  // A continuous smoked lamp recess behind two nested light signatures.
  box(0, 2.105, z + 0.01, 5.53, 0.716, 0.114, black);
  box(0, 1.265, z + 0.02, 5.55, 0.83, 0.11, paint, enamel);
  box(0, 0.786, z + 0.05, 5.68, 0.468, 0.25, rubber);
  box(0, 0.552, z + 0.04, 5.86, 0.132, 0.39, black);
  for (let j = -3; j <= 3; j++) box(0.477 * j, 0.651, z + 0.213, 0.084, 0.385, 0.465, black);
  for (const s of side) {
    for (const [y0, y1, offset, color, finish] of [
      [1.79, 2.44, 0.031, black, matte],
      [2.22, 2.33, 0.061, 0xf62c19, stop],
      [1.991, 2.147, 0.059, 0x932322, matte],
    ]) {
      grid(
        9,
        2,
        (u, v) => {
          const z = tail - 0.68 * u,
            y = mix(y0, y1, v);
          return [s * (flank(z, y) + offset), y, z];
        },
        color,
        finish,
      );
    }
    for (let j = 0; j < 2; j++) {
      const t = 0.185 * j,
        y = 2.312 - t,
        d = 2.548 - 0.16 * j;
      beam([s * (0.91 + t), y, 7.044], [s * d, y, 7.044], 0.071, 0.102, 0xf92021, stop);
      beam([s * d, y, 7.045], [s * (d - 0.157), y - 0.243, 7.045], 0.076, 0.097, 0xff1b16, stop);
    }
    box(s * 1.972, 1.885, 7.048, 1.12, 0.071, 0.063, 0xec2925, stop);
    box(s * 2.61, 1.964, 7.045, 0.15, 0.155, 0.068, 0xfe841b, lamp);
    box(s * 1.19, 1.883, 7.045, 0.28, 0.078, 0.062, 0xdcdace);
    box(s * 2.37, 1.342, 7.032, 0.59, 0.086, 0.103, 0x981914, brakeOnly);
    box(s * 2.474, 0.985, 7.091, 0.65, 0.056, 0.109, accent);
    for (const x of [1.857, 2.271]) {
      const pipe = (r0, r1, z0, z1, col, kind) =>
        grid(
          20,
          1,
          (u, v) => {
            const a = tau * u,
              r = mix(r0, r1, v);
            return [s * x + r * cos(a), 0.837 + r * sin(a), mix(z0, z1, v)];
          },
          col,
          kind,
        );
      pipe(0.201, 0.201, 6.89, 7.338, alloy, metal);
      pipe(0.201, 0.163, 7.338, 7.343, 0xcad5d4, metal);
      pipe(0.163, 0.036, 7.343, 7.202, 0x080b0d);
    }
    // Painted end plates, short uprights and lower carbon airfoil.
    beam([s * 1.81, 2.85, 6.17], [s * 1.86, 3.33, 6.451], 0.099, 0.261, black);
    beam([s * 1.828, 2.84, 6.51], [s * 1.853, 3.31, 6.594], 0.112, 0.14, alloy);
    const x = 2.957 * s;
    quad([x, 3.022, 6.11], [x, 3.09, 6.96], [x, 3.669, 7.027], [x, 3.472, 6.232], black);
    beam([x, 3.465, 6.23], [x, 3.644, 7.013], 0.064, 0.083, accent, enamel);
  }
  // Recovery loop tucked into the diffuser.
  grid(
    22,
    6,
    (u, v) => {
      const r = 0.135 + 0.034 * cos(tau * v);
      return [-1.33 + r * cos(tau * u), 0.937 + r * sin(tau * u), 7.224 + 0.034 * sin(tau * v)];
    },
    accent,
    enamel,
  );
  box(-1.33, 1.087, 7.131, 0.124, 0.177, 0.227, black);
  const wing = (v0, v1, dh, color) =>
    grid(
      20,
      3,
      (u, v) => {
        const x = (u - 0.5) * 5.94,
          t = mix(v0, v1, v);
        return [x, 3.253 + 0.099 * (x / 2.97) ** 2 + 0.161 * t + dh, 6.162 + 0.747 * t];
      },
      color,
      enamel,
      true,
    );
  wing(0, 1, 0, black);
  wing(0.77, 0.967, 0.018, accent);
  grid(
    20,
    1,
    (u, v) => {
      const x = (u - 0.5) * 5.94;
      return [x, 3.311 + 0.099 * (x / 2.97) ** 2 + 0.102 * v, 6.911];
    },
    black,
  );
  grid(
    16,
    1,
    (u, v) => {
      const x = (u - 0.5) * 5.82;
      return [x, 3.336 + 0.099 * (x / 2.97) ** 2 + 0.048 * v, 6.93];
    },
    accent,
  );
  // Small chevron and rally number, independent of fonts or image assets.
  for (const s of side) beam([s * 0.358, 2.209, 7.032], [0, 2.024, 7.056], 0.061, 0.086, cream, enamel);
  box(0, 1.352, 7.064, 1.648, 0.639, 0.154, black);
  box(0, 1.354, 7.157, 1.474, 0.506, 0.043, cream);
  for (const s of side) box(s * 0.483, 1.353, 7.191, 0.182, 0.353, 0.032, accent);
  for (const [x0, y0, x1, y1] of glyphs[number]) {
    const point = (x, y) => [-0.265 + 0.212 * x, 1.2 + 0.154 * y, 7.194];
    beam(point(x0, y0), point(x1, y1), 0.051, 0.054, black);
  }
  box(0.149, 1.51, 7.194, 0.238, 0.059, 0.03, black);
  beam([0.23, 1.505, 7.19], [0.103, 1.177, 7.19], 0.031, 0.061, black);
}

function front({ box, beam }, accent) {
  box(0, 1.227, -7.031, 2.811, 1.026, 0.131, black);
  for (let j = 0; j < 6; j++) box(0, 0.862 + 0.144 * j, -7.108, 2.624, 0.043, 0.068, 0x313c43);
  box(0, 0.579, -7.041, 5.664, 0.159, 0.391, black);
  for (const s of side) {
    box(s * 2.08, 1.064, -7.033, 1.012, 0.703, 0.106, black);
    for (let i = -1; i <= 1; i++) box(s * 2.08, 1.06 + 0.174 * i, -7.101, 0.928, 0.044, 0.092, darkSlate);
    beam([s * 1.196, 1.641, -7.085], [s * 2.612, 1.744, -7.085], 0.143, 0.422, black);
    beam([s * 1.267, 1.743, -7.183], [s * 2.63, 1.833, -7.183], 0.072, 0.123, 0xfff5dc, lamp);
    beam([s * 2.63, 1.833, -7.181], [s * 2.404, 1.59, -7.177], 0.06, 0.091, 0xe4f1ff, lamp);
    beam([s * 1.626, 0.709, -7.217], [s * 2.735, 0.709, -7.217], 0.059, 0.074, accent);
  }
}
const darkSlate = 0x445159;

function wheel(accent) {
  const p = panels();
  const { grid, beam } = p;
  // Build one wheel facing out along +X. The opposite pair is rotated by
  // half a revolution about y, so the sidewalls stay correctly oriented.
  const point = (x, r, a) => [x, r * cos(a), r * sin(a)];
  const ring = (x0, r0, x1, r1, col, kind = matte, n = 36) =>
    grid(n, 1, (u, v) => point(mix(x0, x1, v), mix(r0, r1, v), tau * u), col, kind);
  ring(-0.448, 0.793, -0.457, 1.006, rubber);
  ring(-0.457, 1.006, -0.359, 1.123, rubber);
  ring(-0.359, 1.123, 0.359, 1.123, 0x101319);
  ring(0.359, 1.123, 0.456, 1.006, rubber);
  ring(0.456, 1.006, 0.466, 0.865, rubber);
  ring(0.466, 0.865, 0.439, 0.797, 0x21212a);
  ring(0.461, 0.928, 0.466, 0.916, 0x30313a);
  for (let i = 0; i < 40; i++)
    for (const s of side) {
      grid(
        1,
        1,
        (u, v) => point(s * mix(0.014, 0.366, v), radius, ((i + u * 0.741 + v * 0.439) * tau) / 40),
        i % 2 ? 0x21232b : 0x1e2026,
      );
    }
  ring(-0.433, 0.807, 0.457, 0.807, darkSlate, metal);
  ring(0.457, 0.807, 0.467, 0.753, alloy, metal);
  ring(0.467, 0.753, 0.474, 0.721, cream, metal);
  ring(0.469, 0.721, 0.34, 0.687, black);
  ring(0.31, 0.692, 0.31, 0.048, 0x4a5056, metal);
  ring(-0.39, 0.809, -0.39, 0.01, black);
  for (let i = 0; i < 8; i++) {
    const a = (i * tau) / 8;
    for (const s of side) {
      const spoke = point(0.473, 0.742, a + s * 0.158);
      beam(point(0.47, 0.372, a), spoke, 0.074, 0.078, cream, metal);
    }
    beam(point(0.472, 0.128, a), point(0.472, 0.428, a), 0.099, 0.13, cream, metal);
  }
  ring(0.496, 0.222, 0.501, 0.116, 0x39414a, metal, 20);
  ring(0.505, 0.116, 0.505, 0.008, accent, enamel, 18);
  return p.finish();
}

// MeshPhong keeps the walk's lighting, shadows, fog and display transform.
// Add a simple analytic environment on the paint and glass. The skyline
// stays in world coordinates when the driver turns or the camera moves.
function finishMaterial(brake, optics) {
  const material = new T.MeshPhongMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    specular: 0x717989,
    shininess: 58,
  });
  material.customProgramCacheKey = () => optics ? "chase" : "road";
  material.onBeforeCompile = (shader) => {
    if (optics) Object.assign(shader.uniforms, optics.uniforms);
    shader.uniforms.braking = brake;
    shader.vertexShader =
      "attribute float finish; varying float coating;\n" +
      shader.vertexShader.replace("#include <color_vertex>", "#include <color_vertex>\n coating=finish;");
    shader.fragmentShader =
      (optics ? reflectionGLSL : "") +
      "varying float coating; uniform float braking;\n" +
      shader.fragmentShader
        .replace(
          "#include <specularmap_fragment>",
          `#include <specularmap_fragment>
      if(coating < 0.5) specularStrength *= 0.08;
      `,
        )
        .replace(
          "#include <opaque_fragment>",
          `
        if(coating > 0.5 && coating < 2.5) {
          vec3 eye=normalize(vViewPosition);
          vec3 r=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
          float fresnel=pow(1.0-max(0.0,dot(eye,normal)),3.0);
          float horizon=.21+.11*sin(8.*r.x+1.5*r.z)+.043*cos(42.*r.z);
          vec3 sky=mix(vec3(.59,.73,.88),vec3(.165,.315,.52),smoothstep(.11,.87,r.y));
          float band=smoothstep(horizon-.009,horizon+.015,r.y);
          vec3 reflection=mix(vec3(.066,.083,.095)*(.8+.19*sin(r.x*34.)),sky,band);
          float sun=clamp(dot(irradiance,vec3(.15,.19,.09)),.22,1.0);
          float sheen = .5+.5*sin(16.*r.x + 2.*r.z + 4.*r.y);
          float streak = smoothstep(.76,.987,sheen);
          reflection += (.055*sheen+.069*streak)*vec3(.81,.918,1.0);
          ${optics ? `if(envBlend>=0.) {
            float blur=coating>1.5?.49:1.48;
            vec3 old=streetLight(envPrevious,projectPrevious,r,reflection,blur);
            vec3 now=streetLight(envCurrent,projectCurrent,r,reflection,blur);
            reflection=mix(reflection,mix(old,now,envBlend),.94);
            sun=mix(sun,1.,.73);
          }` : ""}
          if(coating>1.5) {
            outgoingLight=outgoingLight*.34+reflection*sun*(.34+.57*fresnel)*(.66+.41*smoothstep(.7,1.,r.y));
          } else {
            outgoingLight+=reflection*sun*(.048+.32*fresnel);
          }
        } else if(coating>2.5 && coating<4.5) {
          if(coating<3.5) outgoingLight+=diffuseColor.rgb*.83;
          else outgoingLight=diffuseColor.rgb*(.69+.95*braking)+vec3(.51,.025,.009)*braking;
        }
        if(coating>5.5) outgoingLight=diffuseColor.rgb*(.073+3.6*braking);
        #include <opaque_fragment>
      `,
        );
  };
  return material;
}

function contact() {
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
    vertexShader: `
    varying vec2 local;
    void main(){
      local=uv*2.0-1.0;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
    }`,
    fragmentShader: `
    varying vec2 local;
    void main(){
      vec2 p=abs(local);
      float footprint=dot(p*p*p,p*p*p);
      float wheel=length((p-vec2(.645,.515))*vec2(5.8,9.));
      float shade=.44*(1.0-smoothstep(.04,.77,footprint))+.33*(1.0-smoothstep(.01,1.,wheel));
      gl_FragColor=vec4(.012,.017,.021,shade);
    }`,
  });
  const mesh = new T.Mesh(new T.PlaneGeometry(8.43, 16.89).rotateX(-Math.PI / 2), material);
  mesh.position.y = 0.057;
  mesh.name = "Circuit · contact";
  return mesh;
}

export function makeCircuitCar(liveryIndex = 0, sun, optics) {
  const number =
    Number.isInteger(liveryIndex) && liveryIndex >= 0 && liveryIndex < liveries.length ? liveryIndex : 0;
  const livery = liveries[number],
    { accent } = livery;
  const group = new T.Group();
  group.name = "Circuit · coupe " + number + "7";
  const p = panels();
  bodywork(p, livery, number);
  cabin(p, livery);
  rear(p, livery, number);
  front(p, accent);
  const brake = { value: 0 },
    finish = finishMaterial(brake, optics);
  const chassis = new T.Mesh(p.finish(), finish);
  chassis.name = "Circuit · shell";
  const wheels = new T.InstancedMesh(wheel(accent), finish, 4);
  wheels.name = "Circuit · wheels";
  wheels.instanceMatrix.setUsage(T.DynamicDrawUsage);
  for (const part of [chassis, wheels]) {
    part.castShadow = true;
    part.receiveShadow = true;
  }
  const patch = sun ? coupeShadow(sun) : contact();
  group.add(chassis, wheels, patch);
  const pose = new T.Object3D();
  function animate(speedFtPerSec = 0, steer = 0, braking = false, distanceFtTotal = 0) {
    const speed = unit(abs(speedFtPerSec) / 78);
    const turn = max(-1, min(1, steer));
    brake.value = braking ? 1 : 0;
    const spin = -(distanceFtTotal / radius) % tau;
    let k = 0;
    for (const z of [-axle, axle])
      for (const s of side) {
        pose.position.set(s * track, radius, z);
        const yaw = z < 0 ? -turn * (0.475 - 0.21 * speed) : 0;
        pose.rotation.set(s * spin, yaw + (s === 1 ? 0 : Math.PI), 0, "YXZ");
        pose.updateMatrix();
        wheels.setMatrixAt(k++, pose.matrix);
      }
    wheels.instanceMatrix.needsUpdate = true;
    chassis.rotation.set(braking ? -0.012 * speed : 0, 0, 0.026 * turn * speed, "YXZ");
    chassis.position.y = -0.031 * speed;
  }
  animate();
  let released = false;
  function dispose() {
    if (released) return;
    released = true;
    group.removeFromParent();
    wheels.dispose();
    for (const part of [chassis, wheels, patch]) part.geometry.dispose();
    finish.dispose();
    patch.material.dispose();
    group.clear();
  }
  return { group, animate, dispose };
}
