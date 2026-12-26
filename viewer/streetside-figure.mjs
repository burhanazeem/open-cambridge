// Original street figures. Local coordinates [right, up, forward] in feet.
// A part is a contiguous range of an indexed mesh, never a separate draw call.
import * as T from "three";

const tau = Math.PI * 2,
  { sin, cos, atan2 } = Math;
const both = [-1, 1];
const skin = [0xc78961, 0x92583d, 0xd9a47c, 0x75452f, 0xeca980, 0x996849, 0xd58c60, 0xe7bb98];
const hair = [0x302622, 0x211f22, 0x512e19, 0x382621, 0x8a5633, 0xba8956, 0x59504b, 0x241b1b];
const fall = [
  0x222d3d, 0x412d34, 0x81483c, 0x426068, 0xb0a084, 0x414641, 0x536342, 0xb06830, 0x535566, 0x722c36,
  0x344961, 0xb8afa1, 0x394953, 0x333835, 0x418378,
];
const sports = [
  0x397c8e, 0x302b3b, 0x677683, 0xf37750, 0x6f373f, 0x2a414e, 0x125456, 0x95536a, 0xb6bec1, 0x4d7886,
  0x96aa4c,
];
const denim = [0x363638, 0x314357, 0x344860, 0x414249, 0x5b594d, 0x232934, 0x4d5d65, 0x393431];
const whites = [0xb8c2be, 0xd0c6ac, 0xe9e6db, 0xb9b4aa];
const black = 0x1e2228,
  rubber = 0x232327,
  metal = 0x85888a,
  cream = 0xe6e3d9;

export function sequence(seed) {
  let n = Math.imul(seed + 74123, 982451653);
  return () => {
    n = (Math.imul(n ^ (n >>> 16), 0x45d9f3b) + 0x17b77) | 0;
    return (n >>> 0) / 4294967296;
  };
}

function tailor(racing) {
  const p = [],
    colors = [],
    idx = [],
    rgb = new T.Color();
  let rest,
    normals,
    knit = false;
  const uv = [];
  const geometry = new T.BufferGeometry();
  function vertex(x, y, z, col, shade = 1) {
    const i = p.length / 3;
    p.push(x, y, -z);
    if (racing) {
      if (knit) uv.push(0.25 + x * 0.21 + z * 0.086, 0.49 + y * 0.24);
      else uv.push(0.486, 0.015);
    }
    rgb.setHex(col);
    colors.push(rgb.r * shade, rgb.g * shade, rgb.b * shade);
    return i;
  }
  function join(k, m, n) {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      idx.push(k + i, k + j, m + j, k + i, m + j, m + i);
    }
  }
  function lid(a, n, top) {
    for (let i = 2; i < n; i++) {
      if (top) idx.push(a, a + i - 1, a + i);
      else idx.push(a, a + i, a + i - 1);
    }
  }
  // Cross sections can change depth, center and shading along the seam.
  function form(col, rows, n = 7, x = 0) {
    const start = p.length / 3;
    for (const [y, w, d, z = 0, shade = 1, dx = 0, dye = col] of rows) {
      const k = p.length / 3;
      for (let i = 0; i < n; i++) {
        const a = (i * tau) / n;
        vertex(x + dx + w * cos(a), y, z + d * sin(a), dye, shade);
      }
      if (k > start) join(k - n, k, n);
    }
    lid(start, n, false);
    lid(p.length / 3 - n, n, true);
  }
  function bead(col, x, y, z, w, h, d, n = 6) {
    form(
      col,
      [
        [y - h, 0.35 * w, 0.35 * d, z, 0.75],
        [y, w, d, z],
        [y + h, 0.45 * w, 0.45 * d, z],
      ],
      n,
      x,
    );
  }
  // Round tube normal to any pair of vertices. Used also for garment seams.
  function stitch(col, a, b, r, n = 5, width = r) {
    const dir = new T.Vector3(...b).sub(new T.Vector3(...a)).normalize();
    const u = (Math.abs(dir.x) > 0.9 ? new T.Vector3(0, 1, 0) : new T.Vector3(1, 0, 0))
      .cross(dir)
      .normalize();
    const v = u.clone().cross(dir);
    const start = p.length / 3;
    for (const q of [a, b]) {
      const k = q === a ? r : width;
      for (let i = 0; i < n; i++) {
        const x = k * cos((i * tau) / n),
          y = k * sin((i * tau) / n);
        vertex(q[0] + x * u.x + y * v.x, q[1] + x * u.y + y * v.y, q[2] + x * u.z + y * v.z, col);
      }
    }
    join(start, start + n, n);
    lid(start, n, false);
    lid(start + n, n, true);
  }
  // Smoothly shaded tire or ring around a horizontal axle.
  function hoop(color, x, y, z, radius, w, h, n = 42) {
    const start = p.length / 3;
    for (let i = 0; i < n; i++) {
      const a = (tau * i) / n;
      for (let j = 0; j < 8; j++) {
        const b = (tau * j) / 8;
        const r = radius - h * sin(b);
        vertex(x + w * cos(b), y + cos(a) * r, z + sin(a) * r, color, 1 - 0.28 * Math.max(0, sin(b)));
      }
    }
    for (let i = 0; i < n; i++) join(start + i * 8, start + ((i + 1) % n) * 8, 8);
  }
  function fabric(draw) {
    knit = true;
    draw();
    knit = false;
  }
  function bib() {
    // Wrap the race number around the back, above the rear pockets.
    const start = p.length / 3;
    for (let i = 0; i <= 8; i++)
      for (let j = 0; j < 3; j++) {
        const x = (i - 4) * 0.0975,
          y = 0.748 + j * 0.293;
        const z = [-0.327, -0.355, -0.352][j] + x * x * 0.55;
        const k = vertex(x, y, z, 0xffffff);
        uv[k * 2] = 0.5 + (0.5 * i) / 8;
        uv[k * 2 + 1] = 0.3125 + (0.375 * j) / 2;
        if (j < 2 && i < 8) {
          const a = start + 3 * i + j;
          idx.push(a, a + 3, a + 1, a + 3, a + 4, a + 1);
        }
      }
  }
  // A bone rotates about its own origin. Pose from rest to avoid accumulated error.
  function part(draw) {
    const from = p.length;
    draw();
    const to = p.length;
    return (x, y, z, a = 0, yaw = 0) => {
      const c = cos(a),
        s = sin(a),
        u = cos(yaw),
        v = sin(yaw);
      const pos = geometry.attributes.position.array,
        nor = geometry.attributes.normal.array;
      for (let i = from; i < to; i += 3) {
        const f = rest[i + 1] * s + rest[i + 2] * c;
        pos[i] = x + rest[i] * u + f * v;
        pos[i + 1] = y + rest[i + 1] * c - rest[i + 2] * s;
        pos[i + 2] = -z + f * u - rest[i] * v;
        const t = normals[i + 1] * s + normals[i + 2] * c;
        nor[i] = normals[i] * u + t * v;
        nor[i + 1] = normals[i + 1] * c - normals[i + 2] * s;
        nor[i + 2] = t * u - normals[i] * v;
      }
    };
  }
  function finish() {
    geometry.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    geometry.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    if (racing) geometry.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    geometry.setIndex(idx);
    geometry.computeVertexNormals();
    rest = geometry.attributes.position.array.slice();
    normals = geometry.attributes.normal.array.slice();
    p.length = colors.length = idx.length = 0;
    return geometry;
  }
  return { part, form, bead, stitch, finish, hoop, fabric, bib };
}

function bicycle(model, frame, detail, racing) {
  const { stitch, part, bead, hoop } = model;
  const radius = 1.103,
    wheels = [];
  for (const z of [-1.84, 1.77]) {
    const n = detail ? 22 : 14;
    const rim = (a, r) => [0, radius + r * cos(a), z + r * sin(a)];
    if (racing) {
      hoop(0x242326, 0, radius, z, radius - 0.062, 0.067, 0.062, 52);
      hoop(0x3b4147, 0, radius, z, radius - 0.139, 0.058, 0.043, 52);
      for (const side of both) hoop(0xc2c6c7, 0.061 * side, radius, z, radius - 0.092, 0.007, 0.011);
    } else
      for (let i = 0; i < n; i++) {
        const a = (tau * i) / n,
          b = (tau * (i + 1)) / n;
        stitch(rubber, rim(a, radius - 0.055), rim(b, radius - 0.055), 0.06, 5);
        if (detail) stitch(metal, rim(a, 0.987), rim(b, 0.987), 0.025, 4);
      }
    stitch(metal, [-0.14, radius, z], [0.14, radius, z], 0.077, 6);
    wheels.push(
      part(() => {
        const m = racing ? 14 : detail ? 9 : 5;
        for (let j = 0; j < m; j++) {
          const a = (Math.PI * j) / m,
            y = 0.988 * cos(a),
            f = 0.988 * sin(a);
          stitch(metal, [0.036, -y, -f], [-0.036, y, f], 0.009, 3);
        }
        bead(0xd89536, 0.063, 0.64, 0.46, 0.022, 0.04, 0.092);
        if (racing) {
          stitch(0x33353a, [0, -0.96, 0], [0, -0.852, 0], 0.018, 5);
          for (let i = 0; i < 38; i++) {
            const a = (tau * i) / 38,
              b = a + 0.037;
            stitch(
              0x343436,
              [-0.034, 1.084 * cos(a), 1.084 * sin(a)],
              [0.034, 1.084 * cos(b), 1.084 * sin(b)],
              0.012,
              4,
            );
          }
        }
      }),
    );
  }
  const seat = [0, 2.82, -0.55],
    stem = [0, 2.56, 1.23],
    axle = [0, 1.02, 0];
  stitch(frame, seat, stem, 0.056);
  stitch(frame, seat, axle, 0.068);
  stitch(frame, axle, stem, 0.084);
  stitch(frame, [0, 2.28, 1.31], [0, 2.91, 1.15], 0.075);
  stitch(metal, seat, [0, 3.078, -0.61], 0.052);
  bead(black, 0, 3.05, -0.56, 0.24, 0.109, 0.414, 8);
  for (const side of both) {
    const aft = [0.136 * side, radius, -1.84];
    stitch(frame, seat, aft, 0.038);
    stitch(frame, axle, aft, 0.04);
    stitch(black, stem, [0.133 * side, radius, 1.77], 0.049);
    stitch(black, [0.495 * side, 3.29, 1.4], [0.854 * side, 3.26, 1.36], 0.072);
    if (detail && !racing)
      stitch(black, [0.151, 1.02 + side * 0.21, 0], [0.151, 1.107 + side * 0.08, -1.84], 0.018, 4);
  }
  stitch(metal, stem, [0, 3.29, 1.39], 0.052);
  stitch(black, [-0.65, 3.29, 1.4], [0.65, 3.29, 1.4], 0.045);
  if (racing) {
    // Cassette, derailleur, chain, brake cables and reflector.
    stitch(black, [-0.23, 1.02, 0], [0.23, 1.02, 0], 0.105, 10);
    for (let i = 0; i < 6; i++)
      hoop(i % 2 ? 0xb6bbbd : metal, 0.105 + i * 0.018, radius, -1.84, 0.212 - i * 0.019, 0.012, 0.026, 22);
    const chain = (a, b) => stitch(0x56616a, [0.211, ...a], [0.211, ...b], 0.017, 5);
    chain([1.33, 0], [1.244, -1.84]);
    chain([0.712, 0], [0.666, -1.686]);
    chain([0.666, -1.686], [0.844, -1.976]);
    chain([0.844, -1.976], [1.1, -1.977]);
    // Tuck the two jockey wheels into the cassette silhouette in chase view.
    stitch(metal, [0.06, 1.103, -1.84], [0.237, 1.103, -1.84], 0.089, 9);
    stitch(black, [0.181, 1.117, -1.84], [0.149, 0.854, -1.91], 0.093);
    stitch(metal, [0.153, 0.884, -1.91], [0.161, 0.727, -1.686], 0.053);
    for (const [y, z] of [
      [0.727, -1.686],
      [0.884, -1.91],
    ]) {
      stitch(metal, [0.065, y, z], [0.222, y, z], 0.026);
      hoop(black, 0.196, y, z, 0.051, 0.02, 0.018, 12);
    }
    for (const s of both) {
      stitch(0x313943, [s * 0.686, 3.262, 1.365], [s * 0.554, 3.139, 1.479], 0.036, 6);
      stitch(0xc9beab, [s * 0.641, 3.16, 1.43], [s * 0.477, 3.166, 1.452], 0.029, 5);
      stitch(black, [s * 0.387, 3.29, 1.39], [s * 0.417, 2.907, 1.42], 0.012, 4);
      stitch(black, [s * 0.417, 2.907, 1.42], [0, 2.58, 1.254], 0.012, 4);
      stitch(black, [s * 0.105, 2.397, -0.864], [s * 0.115, 2.229, -1.117], 0.038);
      stitch(cream, [s * 0.098, 2.328, -0.922], [s * 0.111, 2.268, -1.007], 0.041);
    }
    bead(black, 0, 2.768, -0.669, 0.138, 0.137, 0.083, 9);
    bead(0xe03b21, 0, 2.773, -0.741, 0.108, 0.089, 0.043, 10);
    bead(0xffb684, 0, 2.806, -0.777, 0.057, 0.021, 0.013, 8);
    stitch(black, [0, 2.836, -0.686], [0, 2.869, -0.522], 0.038);
  } else stitch(metal, [-0.198, 1.02, 0], [0.198, 1.02, 0], 0.229, 10);
  if (detail) {
    stitch(cream, [0, 1.44, -0.02], [0, 2.12, -0.185], 0.113, 7);
    bead(0xbb2823, 0, 2.78, -0.643, 0.091, 0.087, 0.061);
    bead(cream, 0, 3.258, 1.459, 0.089, 0.066, 0.08);
  }
  const cranks = both.map((s) =>
    part(() => {
      if (racing && s === 1) {
        hoop(black, 0.2, 0, 0, 0.277, 0.021, 0.036, 38);
        for (let i = 0; i < 5; i++) {
          const a = (i * tau) / 5;
          stitch(black, [0.199, 0, 0], [0.199, 0.262 * cos(a), 0.262 * sin(a)], 0.035);
          bead(metal, 0.223, 0.227 * cos(a), 0.227 * sin(a), 0.016, 0.023, 0.022);
        }
        for (let i = 0; i < 34; i++) {
          const a = (i * tau) / 34;
          stitch(
            metal,
            [0.2, 0.292 * cos(a), 0.292 * sin(a)],
            [0.2, 0.321 * cos(a), 0.321 * sin(a)],
            0.018,
            4,
          );
        }
      }
      stitch(black, [s * 0.235, 0, 0], [s * 0.236, -0.548, 0], 0.047, 5);
      stitch(metal, [s * 0.236, -0.548, 0], [s * 0.467, -0.548, 0], 0.049, 5);
    }),
  );
  return (phase) => {
    wheels[0](0, radius, -1.84, -phase * 2.38);
    wheels[1](0, radius, 1.77, -phase * 2.38);
    cranks[0](0, 1.02, 0, -phase);
    cranks[1](0, 1.02, 0, -phase + Math.PI);
  };
}

export function streetFigure(role, id, detail = true) {
  const rng = sequence(id),
    pick = (a) => a[Math.floor(rng() * a.length)];
  const racing = role === "rider",
    ride = role === "bike" || racing,
    jog = role === "jog",
    watch = role === "watch",
    still = role === "stand" || watch;
  const face = pick(skin),
    locks = pick(hair),
    top = racing ? 0xc83e1d : pick(jog || ride ? sports : fall),
    pants = racing ? 0x232c3b : pick(denim);
  const pale = racing ? cream : pick(whites),
    kicks = racing ? 0xecece7 : pick([black, pale, 0x7e5946, jog ? 0xbd5336 : 0x343e4c]);
  const build = racing ? 1 : 0.88 + 0.27 * rng(),
    scale = ride ? 1 : 0.935 + 0.16 * rng();
  const shorts = jog && rng() > 0.41,
    sleeves = racing || ((jog || ride) && rng() > 0.39),
    pack = !racing && (ride || (!jog && rng() > 0.55));
  const luggage = pick([0x38494b, 0x763c27, 0x282933, 0x4a515b, 0x766543]),
    scarf = !ride && !jog && rng() > 0.72;
  const headwear = ride ? "helmet" : rng() > 0.73 ? (jog || rng() > 0.51 ? "cap" : "knit") : "";
  const longHair = !racing && rng() > 0.54,
    pony = longHair && (jog || rng() > 0.58),
    shades = racing || rng() > 0.77;
  const gesture = still ? id % 5 : -1,
    phone = gesture === 1,
    coffee = gesture === 3;
  const shoes = pick(sports),
    model = tailor(racing),
    { form, bead, stitch, part } = model;
  const n = racing ? 22 : detail ? 10 : 6,
    m = racing ? 12 : detail ? 7 : 4;
  const wheels = ride
    ? bicycle(model, racing ? 0x15465c : pick([0x32537b, 0x8f3227, 0x3c716c, 0xab8b54]), detail, racing)
    : null;
  const w = build * (jog ? 0.95 : 1),
    armX = (ride ? 0.558 : 0.532) * w;
  const hem = still ? -0.222 : 0.069;
  const trunk = part(() => {
    if (racing) {
      model.fabric(() =>
        form(
          top,
          [
            [-0.191, 0.469, 0.346, 0, 0.74, 0, pants],
            [-0.068, 0.48, 0.353, 0, 0.84, 0, pants],
            [0.38, 0.441, 0.319, 0.021, 0.79, 0, pants],
            [0.401, 0.452, 0.326, 0.021, 1, 0, cream],
            [0.435, 0.452, 0.326, 0.021, 1, 0, cream],
            [0.459, 0.436, 0.328, 0.021, 0.83],
            [0.635, 0.449, 0.324, 0.02],
            [0.69, 0.455, 0.326, 0.02, 0.87],
            [1.137, 0.539, 0.357, 0.022],
            [1.378, 0.61, 0.324, 0.006],
            [1.544, 0.544, 0.276],
            [1.68, 0.25, 0.195],
          ],
          n,
        ),
      );
      for (const side of [-1, 0, 1]) {
        const z = side ? -0.278 : -0.349;
        form(
          0xa9331b,
          [
            [-0.035, 0.128, 0.056, z, 0.62],
            [0.352, 0.142, 0.067, z + 0.031],
            [0.378, 0.142, 0.057, z + 0.036],
          ],
          10,
          0.254 * side,
        );
        stitch(
          cream,
          [0.254 * side - 0.099, 0.367, z - 0.016],
          [0.254 * side + 0.099, 0.367, z - 0.016],
          0.014,
        );
      }
      model.bib();
    } else {
      // A separate waistband keeps the hem clear of the rising thigh.
      if (!still)
        form(
          pants,
          [
            [-0.168, 0.402 * w, 0.229, 0, 0.69],
            [-0.026, 0.47 * w, 0.295],
            [0.169, 0.449 * w, 0.29],
          ],
          n,
        );
      form(
        top,
        [
          [hem, 0.491 * w, 0.359, 0, 0.74],
          [hem + 0.119, 0.511 * w, 0.375],
          [still ? 0.135 : 0.281, 0.483 * w, 0.345, 0.01, 0.88],
          [0.555, 0.446 * w, 0.31, 0.036],
          [1.137, 0.547 * w, 0.366, 0.026],
          [1.405, 0.613 * w, 0.327],
          [1.581, 0.526 * w, 0.263],
          [1.688, 0.218, 0.183],
        ],
        n,
      );
    }
    if (detail) {
      if (!racing)
        form(
          top,
          [
            [hem + 0.001, 0.495 * w, 0.37, 0, 0.71],
            [hem + 0.114, 0.522 * w, 0.387, 0, 0.83],
          ],
          n,
        );
      if (!jog) {
        stitch(pale, [0, racing ? 0.454 : hem + 0.142, 0.377], [0, 0.59, 0.348], 0.013, 4);
        stitch(pale, [0, 0.59, 0.348], [0, 1.21, 0.391], 0.015, 4);
        stitch(pale, [0, 1.21, 0.391], [0, 1.65, 0.212], 0.014, 4);
      }
      bead(jog ? pale : luggage, -0.26 * w, 1.205, 0.34, 0.073, 0.036, 0.013);
      if (jog) {
        // Reflective yoke and taped half zip on running shells.
        stitch(pale, [0, 0.823, 0.388], [0, 1.23, 0.382], 0.014, 4);
        stitch(pale, [0, 1.23, 0.382], [0, 1.645, 0.211], 0.013, 4);
        for (const side of both) {
          stitch(pale, [side * 0.15, 1.32, -0.328], [side * 0.333, 1.405, -0.291], 0.019, 4);
        }
      }
      if (!jog && !ride)
        for (const side of both) {
          stitch(top, [side * 0.32 * w, 0.435, 0.235], [side * 0.413 * w, 0.141, 0.204], 0.027, 5);
          stitch(black, [side * 0.32 * w, 0.43, 0.24], [side * 0.413 * w, 0.14, 0.21], 0.012, 4);
        }
    }
    form(
      face,
      [
        [1.536, 0.17, 0.156, 0, 0.7],
        [1.91, 0.153, 0.158, 0.043, 0.86],
      ],
      m,
    );
    if (scarf)
      form(
        luggage,
        [
          [1.495, 0.32, 0.3, 0, 0.77],
          [1.625, 0.361, 0.337],
          [1.782, 0.288, 0.281],
        ],
        n,
      );
    else if (detail)
      form(
        top,
        [
          [1.554, 0.347, 0.285, -0.03, 0.69],
          [1.672, 0.28, 0.226, -0.03],
          [1.705, 0.242, 0.208, -0.03, 0.75],
        ],
        n,
      );
    if (pack) {
      form(
        luggage,
        [
          [0.097, 0.283, 0.19, -0.506, 0.54],
          [0.245, 0.432, 0.276, -0.497],
          [1.204, 0.446, 0.292, -0.465],
          [1.461, 0.326, 0.238, -0.407],
          [1.536, 0.195, 0.159, -0.393],
        ],
        n,
      );
      form(
        black,
        [
          [0.264, 0.329, 0.094, -0.71, 0.68],
          [0.724, 0.352, 0.092, -0.725],
          [0.794, 0.314, 0.063, -0.704],
        ],
        m,
      );
      for (const side of both) {
        stitch(luggage, [side * 0.35 * w, 1.57, 0.173], [side * 0.418 * w, 1.23, 0.293], 0.07);
        stitch(luggage, [side * 0.418 * w, 1.23, 0.293], [side * 0.44 * w, 0.585, -0.023], 0.067);
        if (detail) {
          stitch(black, [side * 0.35 * w, 1.56, 0.17], [side * 0.282 * w, 1.525, -0.343], 0.075);
          stitch(metal, [side * 0.347, 0.695, -0.694], [side * 0.35, 0.61, -0.723], 0.017, 4);
        }
      }
      if (detail) stitch(ride ? cream : metal, [-0.244, 0.724, -0.781], [0.244, 0.724, -0.781], 0.02);
    }
  });
  const head = part(() => {
    form(
      face,
      [
        [-0.315, 0.116, 0.125, 0.159, 0.64],
        [-0.263, 0.204, 0.176, 0.125, 0.83],
        [-0.128, 0.268, 0.285, 0.054],
        [0.057, 0.291, 0.348, 0.007],
        [0.226, 0.282, 0.319],
        [0.37, 0.214, 0.245],
      ],
      n,
    );
    form(
      locks,
      [
        [0.138, 0.293, 0.335, -0.035, 0.83],
        [0.268, 0.314, 0.368, -0.032],
        [0.403, 0.251, 0.301, -0.024],
        [0.455, 0.166, 0.198, -0.029],
      ],
      n,
    );
    bead(locks, 0, 0.089, -0.169, 0.285, 0.283, 0.234, m);
    if (longHair && !pony)
      form(
        locks,
        [
          [-0.584, 0.287, 0.148, -0.284, 0.78],
          [-0.38, 0.341, 0.231, -0.245],
          [0.164, 0.314, 0.31, -0.096],
        ],
        n,
      );
    if (pony) {
      bead(locks, 0, 0.099, -0.386, 0.129, 0.121, 0.161, m);
      stitch(locks, [0, 0.088, -0.416], [0, -0.185, -0.557], 0.118, m, 0.103);
      stitch(locks, [0, -0.168, -0.555], [0, -0.401, -0.536], 0.103, m, 0.045);
    }
    if (detail) {
      for (const side of both) {
        bead(face, side * 0.286, -0.018, 0.004, 0.048, 0.092, 0.071);
        if (shades) {
          bead(black, side * 0.125, 0.014, 0.322, 0.131, 0.075, 0.042);
          stitch(black, [side * 0.224, 0.045, 0.278], [side * 0.299, 0.035, 0.005], 0.016, 4);
        } else {
          bead(0x332522, side * 0.113, 0.024, 0.327, 0.042, 0.019, 0.014);
          stitch(locks, [side * 0.06, 0.075, 0.355], [side * 0.166, 0.08, 0.303], 0.012, 4);
        }
      }
      bead(face, 0, -0.061, 0.345, 0.058, 0.092, 0.068);
      bead(0x81483c, 0, -0.169, 0.331, 0.074, 0.013, 0.012);
    }
    if (headwear) {
      const color = ride ? pale : headwear === "cap" ? pants : luggage;
      form(
        color,
        [
          [0.133, 0.336, 0.411, 0, 0.75],
          [0.234, 0.356, 0.423],
          [0.406, 0.296, 0.35],
          [0.493, 0.171, 0.232],
        ],
        n,
      );
      if (headwear !== "knit") bead(color, 0, 0.149, 0.391, 0.316, 0.03, ride ? 0.177 : 0.265, m);
      if (racing) {
        form(
          black,
          [
            [0.119, 0.341, 0.411],
            [0.16, 0.344, 0.423],
          ],
          n,
        );
        for (const s of both) {
          stitch(0x36414c, [s * 0.199, 0.201, -0.357], [s * 0.168, 0.297, -0.357], 0.039, 7);
          stitch(black, [s * 0.07, 0.203, -0.42], [s * 0.067, 0.304, -0.41], 0.036, 7);
          stitch(black, [s * 0.322, 0.237, -0.21], [s * 0.315, 0.264, 0.172], 0.034, 7);
          stitch(0xcc381a, [s * 0.22, 0.359, -0.263], [s * 0.212, 0.401, 0.187], 0.022, 7);
        }
        stitch(0xb82d1d, [-0.114, 0.138, -0.4], [0.114, 0.138, -0.4], 0.026);
      }
      if (detail && ride)
        for (const s of both) {
          stitch(black, [s * 0.303, 0.163, 0.163], [s * 0.2, -0.29, 0.064], 0.017, 4);
          stitch(black, [s * 0.185, 0.431, -0.203], [s * 0.172, 0.436, 0.207], 0.036);
        }
    }
  });
  const limbs = both.map((s) => {
    const outer = part(() => {
      if (racing)
        model.fabric(() =>
          form(
            pants,
            [
              [-1.504, 0.166, 0.159],
              [-1.143, 0.175, 0.199],
              [-1.126, 0.177, 0.198, 0, 1, 0, cream],
              [-1.087, 0.175, 0.202, 0, 1, 0, cream],
              [-1.068, 0.177, 0.205],
              [-0.658, 0.21, 0.253],
              [-0.304, 0.226, 0.268],
              [0.116, 0.215, 0.24],
            ],
            m,
          ),
        );
      else
        form(
          pants,
          [
            [-(shorts ? 0.92 : 1.506), shorts ? 0.23 : 0.155, 0.161, 0, 0.82],
            [-0.76, 0.203, 0.227],
            [-0.304, 0.231, 0.262, -0.013],
            [0.064, 0.207, 0.206, -0.034, 0.72],
          ],
          m,
        );
      if (shorts)
        form(
          face,
          [
            [-1.518, 0.143, 0.154],
            [-0.885, 0.195, 0.208, 0, 0.78],
          ],
          m,
        );
    });
    const lower = part(() => {
      form(
        shorts ? face : pants,
        [
          [-1.429, 0.111, 0.123, 0, 0.7],
          [-1.195, 0.118, 0.143, -0.012],
          [-0.533, 0.164, 0.19, -0.034],
          [0.075, 0.156, 0.157],
        ],
        m,
      );
      if (detail) {
        form(
          shorts ? pale : pants,
          [
            [-1.452, 0.128, 0.133],
            [-1.245, 0.135, 0.148, 0, 0.82],
          ],
          m,
        );
        bead(shorts ? face : pants, 0, -0.001, 0.031, 0.156, 0.158, 0.163, m);
      }
    });
    const foot = part(() => {
      form(
        kicks,
        [
          [-0.206, 0.157, 0.432, 0.168, 0.82],
          [-0.099, 0.164, 0.436, 0.161],
          [0.018, 0.125, 0.229, 0.018],
          [0.088, 0.122, 0.164, -0.016],
        ],
        m,
      );
      form(
        pale,
        [
          [-0.236, 0.159, 0.431, 0.168, 0.76],
          [-0.174, 0.171, 0.451, 0.169],
        ],
        m,
      );
      if (ride) {
        // The platform swivels with the shoe. Its axle is on the crank tip.
        form(
          black,
          [
            [-0.352, 0.158, 0.156, 0.156],
            [-0.295, 0.187, 0.19, 0.156],
            [-0.246, 0.178, 0.154, 0.156],
          ],
          8,
        );
        if (racing) stitch(metal, [-0.114, -0.296, -0.012], [0.114, -0.296, -0.012], 0.021);
      }
      if (racing) {
        for (let k = 0; k < 3; k++)
          stitch(
            0x33383e,
            [-0.122, 0.005 - 0.026 * k, 0.114 + 0.085 * k],
            [0.122, 0.005 - 0.026 * k, 0.114 + 0.085 * k],
            0.019,
          );
        form(
          0x28343c,
          [
            [-0.248, 0.154, 0.43, 0.164],
            [-0.199, 0.172, 0.44, 0.167],
          ],
          m,
        );
      } else if (detail) stitch(shoes, [s * 0.153, -0.119, 0.249], [s * 0.149, -0.01, 0.069], 0.027, 4);
    });
    const upper = part(() => {
      const sleeve = sleeves ? -0.454 : -0.944;
      form(
        top,
        [
          [sleeve, sleeves ? 0.167 : 0.129, 0.151, 0, 0.79],
          [-0.361, 0.169, 0.179, -0.02],
          [-0.023, 0.18, 0.187],
          [0.134, 0.094, 0.128, 0, 1.05, s * -0.042],
        ],
        m,
      );
      if (racing) {
        form(
          pants,
          [
            [-0.497, 0.162, 0.165],
            [-0.391, 0.177, 0.186],
          ],
          m,
        );
        form(
          cream,
          [
            [-0.436, 0.181, 0.19],
            [-0.404, 0.181, 0.19],
          ],
          m,
        );
        stitch(pants, [0.119 * s, 0.04, -0.103], [0.128 * s, -0.38, -0.104], 0.034);
      }
      if (sleeves)
        form(
          face,
          [
            [-0.956, 0.102, 0.121],
            [-0.433, 0.139, 0.145, 0, 0.76],
          ],
          m,
        );
    });
    const arm = part(() => {
      form(
        sleeves ? face : top,
        [
          [-0.787, sleeves ? 0.075 : 0.11, 0.1, 0, 0.78],
          [-0.284, 0.131, 0.14],
          [0.07, 0.119, 0.129],
        ],
        m,
      );
      if (detail && jog) {
        const z = sleeves ? 0.089 : 0.127;
        form(
          pale,
          [
            [-0.607, z + 0.002, z + 0.006],
            [-0.558, z + 0.007, z + 0.009],
          ],
          m,
        );
      }
      if (racing)
        form(
          black,
          [
            [-1.044, 0.065, 0.082],
            [-0.927, 0.122, 0.143],
            [-0.766, 0.124, 0.153],
            [-0.701, 0.091, 0.111],
          ],
          m,
        );
      else
        form(
          face,
          [
            [-1.041, 0.052, 0.058],
            [-0.912, 0.092, 0.115],
            [-0.784, 0.089, 0.104],
            [-0.693, 0.068, 0.073],
          ],
          m,
        );
      if (detail) {
        bead(face, -s * 0.07, -0.825, 0.074, 0.047, 0.075, 0.062);
        if (s > 0)
          form(
            black,
            [
              [-0.751, 0.108, 0.106],
              [-0.684, 0.117, 0.12],
            ],
            m,
          );
      }
    });
    const prop =
      s > 0 && (phone || coffee)
        ? part(() => {
            if (phone) {
              form(
                black,
                [
                  [-0.138, 0.128, 0.036, 0],
                  [0.324, 0.13, 0.036, 0],
                ],
                8,
              );
              if (detail) bead(metal, -0.06, 0.265, 0.031, 0.022, 0.023, 0.01);
            } else {
              form(
                pale,
                [
                  [-0.205, 0.105, 0.109],
                  [0.233, 0.141, 0.145],
                ],
                m,
              );
              form(
                black,
                [
                  [0.205, 0.148, 0.154],
                  [0.259, 0.146, 0.15],
                ],
                m,
              );
              if (detail)
                form(
                  0x765237,
                  [
                    [-0.077, 0.127, 0.127],
                    [0.102, 0.14, 0.142],
                  ],
                  m,
                );
            }
          })
        : null;
    return { outer, lower, foot, upper, arm, prop };
  });
  const geometry = model.finish();
  const stride = ride ? 16.49 : jog ? 6.68 : 4.32;
  const contacts = [0, 0];
  function pose(cycle, effort = 1) {
    const run = still ? 0 : effort,
      a = tau * cycle;
    const twist = (jog ? 0.142 * cos(a + 0.35) : ride ? 0.032 * sin(a) : 0.09 * cos(a)) * run;
    const lean = ride ? -0.53 : jog ? -0.148 : phone ? -0.096 : -0.037;
    const hipY = ride
      ? 3.36
      : 3.004 - run * (jog ? 0.148 + 0.14 * cos(2 * a - 1.64) : 0.112 + 0.103 * cos(2 * a - 0.52));
    const hipF = ride ? -0.57 : 0;
    trunk(0, hipY, hipF, lean, twist);
    head(
      0,
      hipY + 2.054 * cos(lean),
      hipF + 0.075 - 2.054 * sin(lean),
      phone && !watch ? -0.436 : ride ? -0.137 : -0.045,
      phone
        ? -0.295
        : watch
          ? 0.29 * sin(id) + 0.21 * sin(a * 0.36 + id)
          : still
            ? 0.29 * sin(id)
            : twist * 0.4 + (role === "walk" ? 0.19 * sin(a * 0.199 + id) : 0),
    );
    for (let i = 0; i < 2; i++) {
      const { outer, lower, foot, upper, arm, prop } = limbs[i];
      const s = both[i],
        u = (cycle + 0.5 * i) % 1,
        t = tau * u;
      const stance = jog ? 0.321 : 0.582,
        swing = Math.max(0, (u - stance) / (1 - stance));
      const lift = sin(Math.PI * swing);
      const spread = 0.5 * stance * stride;
      const travel =
        u < stance ? spread - stride * u : -spread * cos(swing * Math.PI) - 0.26 * sin(swing * tau);
      const tilt = ride ? 0 : run * (-(jog ? 0.942 : 0.553) * lift * (1.1 - swing) + 0.1 * cos(t));
      const h = 0.237 + Math.max(-0.592 * sin(tilt), 0.244 * sin(tilt));
      const ankleY = ride ? 1.315 - 0.548 * cos(t) : h + run * (jog ? 0.95 : 0.27) * lift * (1.35 - swing);
      const ankleF = ride ? -0.548 * sin(t) - 0.156 : run * travel + (1 - run) * s * 0.217;
      const x = s * (ride ? 0.346 : 0.228);
      const dy = hipY - ankleY,
        dz = ankleF - hipF;
      const bend = Math.acos(Math.min(1, Math.hypot(dy, dz) / 2.814));
      const angle = atan2(dz, dy) + bend;
      outer(x, hipY, hipF, angle);
      lower(x, hipY - 1.407 * cos(angle), hipF + 1.407 * sin(angle), angle - 2 * bend);
      contacts[i] = ankleF + 0.1;
      foot(x, ankleY, ankleF, tilt);

      const shoulderY = hipY + (ride ? 1.454 : 1.414) * cos(lean),
        shoulderF = hipF - 1.454 * sin(lean) + s * armX * sin(twist);
      let elbow = -run * (jog ? 0.658 : 0.392) * cos(t + (jog ? 0.367 : -0.15)) - (jog ? 0.307 : 0.185);
      let wrist = elbow + (jog ? 1.624 : 0.412);
      let outward = 0,
        wave = 0;
      if (ride) {
        const y = shoulderY - 3.29,
          z = 1.409 - shoulderF;
        elbow = atan2(z, y) - Math.acos(Math.min(1, Math.hypot(y, z) / 1.771));
        wrist = atan2(z - 0.897 * sin(elbow), y - 0.897 * cos(elbow));
      }
      if (still) {
        elbow = s * 0.086 - 0.162;
        wrist = s * 0.203 + 0.363;
        if (s > 0 && phone) {
          elbow = watch ? 1.18 : 0.299;
          wrist = watch ? 2.58 : 2.246;
        }
        if (s > 0 && coffee) {
          elbow = -0.124;
          wrist = 1.394;
        }
        if (gesture === 2) {
          elbow = -0.386;
          wrist = 0.785;
        }
        if (gesture === 4 && s < 0) {
          elbow = 0.394;
          wrist = 1.77;
        }
        if (watch && (gesture === 4 || gesture === 0) && s < 0) {
          // Some spectators wave overhead, others at shoulder height.
          outward = 0.48;
          wave = 0.91 * sin(2.07 * a + id);
          elbow = (gesture === 0 ? 1.46 : 2.26) + 0.145 * sin(a);
          wrist = 2.744 + 0.198 * sin(a + 0.432);
        }
      }
      upper(s * armX, shoulderY, shoulderF, elbow, outward);
      const ex = s * armX - 0.898 * sin(elbow) * sin(outward),
        ey = shoulderY - 0.898 * cos(elbow),
        ez = shoulderF + 0.898 * sin(elbow) * cos(outward);
      arm(ex, ey, ez, wrist, wave);
      if (prop)
        prop(
          armX,
          ey - 0.87 * cos(wrist),
          ez + 0.87 * sin(wrist) + (phone ? 0.078 : 0.152),
          phone && !watch ? 0.475 : 0,
        );
    }
    wheels?.(a);
  }
  pose(0);
  return { geometry, scale, stride: stride * scale, pose, contacts };
}

// The race jersey and number are original illustrations. Its map uses
// a quiet weave on the left and a sewn-on local race number on the right.
function riderCloth() {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1024;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, 1024, 1024);
  const rand = sequence(617);
  for (let y = 0; y < 1024; y += 6)
    for (let x = 0; x < 480; x += 5) {
      const l = 196 + Math.floor(58 * rand());
      ctx.fillStyle = "rgb(" + l + " " + l + " " + l + ")";
      ctx.fillRect(x + (y % 12 ? 2 : 0), y, 3, 4);
    }
  ctx.translate(512, 320);
  ctx.fillStyle = "#f7f2df";
  ctx.fillRect(0, 0, 512, 384);
  ctx.fillStyle = "#152e43";
  ctx.fillRect(0, 0, 512, 86);
  ctx.textAlign = "center";
  ctx.fillStyle = "#fbf7e6";
  ctx.font = "bold 51px Arial";
  ctx.fillText("CAMBRIDGE", 256, 60);
  ctx.font = "bold 289px Arial";
  ctx.fillStyle = "#112a40";
  ctx.fillText("617", 256, 312, 455);
  ctx.fillStyle = "#c44126";
  ctx.fillRect(0, 346, 512, 38);
  for (const x of [24, 488])
    for (const y of [21, 363]) {
      ctx.beginPath();
      ctx.arc(x, y, 9, 0, tau);
      ctx.fillStyle = "#c9bda9";
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, tau);
      ctx.fillStyle = "#474943";
      ctx.fill();
    }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

// Shared player mesh for the lit ride and its projected stencil shadow.
export function streetRider(seed = 617) {
  const { geometry, stride, pose } = streetFigure("rider", seed);
  const rider = new T.Group();
  const jersey = new T.MeshStandardMaterial({
    map: riderCloth(),
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 0.76,
  });
  const body = new T.Mesh(geometry, jersey);
  body.receiveShadow = true;
  body.name = "Charles River · rider 617";
  rider.add(body);
  geometry.boundingSphere = new T.Sphere(new T.Vector3(0, 2.8, 0), 4.82);
  for (const key of ["position", "normal"]) geometry.attributes[key].setUsage(T.DynamicDrawUsage);
  return {
    rider,
    pose(distanceFt) {
      // Spokes rotate faster than the crank, so retain complete revolutions.
      pose(distanceFt / stride);
      geometry.attributes.position.needsUpdate = true;
      geometry.attributes.normal.needsUpdate = true;
    },
  };
}

// A parked version of the same commuter bicycle. Front is local -Z.
// The single pose is baked before the rack and other bikes are batched.
export function parkedCycle(color, detail, variant) {
  const model = tailor(false);
  const pose = bicycle(model, color, detail, false);
  const { stitch, bead } = model;
  // Lock, rear carrier, rack stays and taillight.
  stitch(black, [0, 2.36, -.19], [.38, 2.36, .02], .048);
  stitch(black, [.38, 2.36, .02], [.38, 1.94, .05], .048);
  stitch(0xc99931, [.38, 1.94, .05], [0, 2.17, -.2], .073);
  if (variant % 3 !== 1) {
    for (const x of [-.21, .21]) {
      stitch(metal, [x, 2.34, -1.02], [x, 2.34, -2.55], .036);
      stitch(metal, [x, 1.1, -1.84], [x, 2.34, -2.39], .031);
      stitch(metal, [x, 1.1, -1.84], [x, 2.34, -1.47], .031);
    }
    for (const z of [-2.55, -2.18, -1.71, -1.03]) stitch(metal, [-.21, 2.34, z], [.21, 2.34, z], .039);
    bead(0xba291c, 0, 2.24, -2.55, .14, .081, .075);
    if (variant % 2) {
      // Rolled pannier on one side.
      const dye = variant % 5 < 2 ? 0x9e5439 : 0x334552;
      model.form(dye, [[1.23,.21,.41,-1.99,.65],[2.23,.29,.65,-1.97],[2.41,.27,.59,-1.97]], 8, -.47);
      stitch(black, [-.47, 2.4, -2.57], [-.47, 2.4, -1.35], .091);
      stitch(cream, [-.757, 1.61, -2.28], [-.757, 1.61, -1.63], .046);
    }
  }
  const geometry = model.finish();
  pose(variant * .73);
  return geometry;
}
