import { portrait } from "./portrait.mjs";
import { graphics } from "./summer-preview.mjs";
import { beaver, beaverHead, sweater, paw, boot } from "./mit-beaver.mjs";
// Procedural figures with CC0 portrait geometry (walk/PORTRAITS.md). Local coordinates [right, up, forward] in feet.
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

// Proportions for a chosen character. The seeded passersby keep all ones.
const plain = { shoulder: 1, chest: 1, waist: 1, hip: 1, height: 1 };
const builds = {
  woman: { shoulder: 0.9, chest: 0.97, waist: 0.85, hip: 1.04, height: 0.97 },
  man: { shoulder: 1.05, chest: 1.04, waist: 1.02, hip: 0.97, height: 1.03 },
  nonbinary: { shoulder: 0.98, chest: 0.98, waist: 0.95, hip: 1, height: 1 },
};

export function sequence(seed) {
  let n = Math.imul(seed + 74123, 982451653);
  return () => {
    n = (Math.imul(n ^ (n >>> 16), 0x45d9f3b) + 0x17b77) | 0;
    return (n >>> 0) / 4294967296;
  };
}

function tailor(racing, distant = false, dressed = false) {
  const p = [],
    colors = [],
    idx = [],
    rgb = new T.Color();
  let rest,
    normals,
    knit = false;
  const uv = [];
  const garment = dressed && graphics === "full" ? [] : null;
  let leather = false;
  const geometry = new T.BufferGeometry();
  function vertex(x, y, z, col, shade = 1) {
    const i = p.length / 3;
    p.push(x, y, -z);
    // Keep texture coordinates attached to the part as joints turn.
    if (garment) garment.push(2*x + 1.4*z, 2*y - .84*z, leather ? 1 : col === metal ? 2 : 0);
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
    // For distant standing figures, keep the endpoints of each limb and
    // the width of the central section, with four faces around the axis.
    // Their colors, poses and scale still come from the same seed.
    if (distant) {
      n = 4;
      if (rows.length > 2) {
        const mid = rows[rows.length >> 1];
        const edge = ([y, w, d, ...rest]) => [y, (w + mid[1]) / 2, (d + mid[2]) / 2, ...rest];
        rows = [edge(rows[0]), edge(rows.at(-1))];
      }
    }
    const start = p.length / 3;
    for (const [y, w, d, z = 0, shade = 1, dx = 0, dye = col] of rows) {
      const k = p.length / 3;
      for (let i = 0; i < n; i++) {
        const a = (i * tau) / n;
        // Keep creases in rest space so they follow each articulated limb.
        const fabric = !distant && w >= .36 && y < 1.6;
        const fold = fabric ? .014 * sin(a * 5 + y * 4) + .008 * cos(a * 3 - y * 6) : 0;
        vertex(x + dx + (w + fold) * cos(a), y, z + (d + fold) * sin(a), dye, shade * (1 + fold * 11));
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
    if (distant) n = 4;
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
  function part(draw, grip, eyes) {
    const from = p.length;
    draw();
    const to = p.length;
    return (x, y, z, a = 0, yaw = 0) => {
      const c = cos(a),
        s = sin(a),
        u = cos(yaw),
        v = sin(yaw);
      // The midpoint of the pupils uses the same transform as the head
      // vertices, even when the simplified model omits the eyes.
      if (eyes) {
        const f = eyes.height * s - eyes.forward * c;
        eyes.at.set(x + f*v, y + eyes.height*c + eyes.forward*s, -z + f*u);
      }
      // Palm center in the same arm frame as the animated fingers.
      if (grip) {
        grip[0] = x - .912 * s * v;
        grip[1] = y - .912 * c;
        grip[2] = -z - .912 * s * u;
      }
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
  // A skirt hangs from the hips. Its front follows the leading thigh and its
  // back the trailing one, so a long stride never cuts through the fabric.
  function drape(draw, depth) {
    const from = p.length;
    draw();
    const to = p.length;
    return (y, z, front, back, yaw) => {
      const u = cos(yaw), v = sin(yaw), pos = geometry.attributes.position.array;
      for (let i = from; i < to; i += 3) {
        const f = -rest[i + 2],
          a = (f > 0 ? front : back) * Math.sqrt(Math.min(1, Math.abs(f) / depth)) * Math.min(1, -rest[i + 1] * 2 + 0.6),
          h = rest[i + 1] * cos(a) + f * sin(a),
          k = f * cos(a) - rest[i + 1] * sin(a);
        pos[i] = rest[i] * u - k * v;
        pos[i + 1] = y + h;
        pos[i + 2] = -z - k * u - rest[i] * v;
      }
    };
  }
  // Cloth whose whole shape moves. `at` places each point from the waistband
  // (ring 0) to the hem and once around the body. The normals follow it.
  function cloth(col, rings, n) {
    const start = p.length / 3;
    for (let i = 0; i <= rings; i++) {
      for (let j = 0; j < n; j++) vertex(0, 0, 0, col, i === rings ? 0.72 : 1);
      if (i) join(start + i * n, start + (i - 1) * n, n);
    }
    return (at) => {
      const pos = geometry.attributes.position.array, nor = geometry.attributes.normal.array;
      const spot = (i, j) => 3 * (start + Math.min(rings, Math.max(0, i)) * n + ((j + n) % n));
      for (let i = 0; i <= rings; i++) for (let j = 0; j < n; j++) {
        const [x, y, z] = at(i, (tau * j) / n);
        pos.set([x, y, -z], spot(i, j));
      }
      for (let i = 0; i <= rings; i++) for (let j = 0; j < n; j++) {
        const [a, b, c, d] = [spot(i - 1, j), spot(i + 1, j), spot(i, j - 1), spot(i, j + 1)];
        const [ux, uy, uz, vx, vy, vz] = [0, 1, 2].map((k) => pos[b + k] - pos[a + k])
          .concat([0, 1, 2].map((k) => pos[d + k] - pos[c + k]));
        const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, size = Math.hypot(nx, ny, nz) || 1;
        nor.set([nx / size, ny / size, nz / size], spot(i, j));
      }
    };
  }
  function finish() {
    geometry.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    geometry.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    if (garment) geometry.setAttribute("garment", new T.Float32BufferAttribute(garment, 3));
    if (racing) geometry.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    geometry.setIndex(idx);
    geometry.computeVertexNormals();
    rest = geometry.attributes.position.array.slice();
    normals = geometry.attributes.normal.array.slice();
    p.length = colors.length = idx.length = 0;
    return geometry;
  }
  function features(seed, skin) {
    const start = p.length / 3;
    portrait(seed, (x, y, z, light, lip) => {
      vertex(x, y, z, skin, light);
      colors[colors.length - 2] *= 1 - .52 * lip;
      colors[colors.length - 1] *= 1 - .37 * lip;
    }, (a, b, c) => idx.push(start + a, start + b, start + c));
  }
  return { features, part, drape, cloth, form, bead, stitch, finish, hoop, fabric, bib, leather(on) { leather = on; } };
}

function bicycle(model, frame, detail, racing, fitted = false) {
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
  if (fitted) {
    // A wide pad under the hips and a narrow nose between the thighs.
    model.leather(true);
    bead(black, 0, 3.075, -0.605, 0.235, 0.088, 0.235, 12);
    stitch(black, [0, 3.078, -0.6], [0, 3.062, -0.09], 0.084, 9, 0.047);
    model.leather(false);
  } else bead(black, 0, 3.05, -0.56, 0.24, 0.109, 0.414, 8);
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
  return (phase, roll = phase * 2.38) => {
    wheels[0](0, radius, -1.84, -roll);
    wheels[1](0, radius, 1.77, -roll);
    cranks[0](0, 1.02, 0, -phase);
    cranks[1](0, 1.02, 0, -phase + Math.PI);
  };
}

// A point on a skirt worn on the saddle, as [right, up, forward] from the hips.
// Thighs only swing fore and aft, 0.346 ft either side of the frame. The front
// is stretched over both of them, clear of their 0.2 ft radius. The sides hang
// outside their widest point, and the back falls behind the saddle.
function seatedSkirt(ring, around, [left, right], lean, waist) {
  const side = cos(around), fore = sin(around), leg = 0.346, long = 1.1;
  const mix = (a, b, t) => a + (b - a) * t, clamp = (t) => Math.min(1, Math.max(0, t));
  // The trunk's own lean keeps the waistband inside the shirt.
  const band = (y, wide, deep) => [wide * side, y * cos(lean) + deep * fore * sin(lean), -y * sin(lean) + deep * fore * cos(lean)];
  if (!ring) return band(0.2, 0.9 * waist, 0.28);
  const u = (ring - 1) / 9, t = u * long, flare = clamp(t / 0.22);
  const r = mix(waist - leg, 0.255, flare * flare * (3 - 2 * flare)) + 0.035 * u;
  // A point along each thigh and square to it, blended across the lap.
  const thigh = (x, along, off) => {
    const share = clamp(x * 2 + 0.5);
    return [left, right].reduce(([y, f], a, i) => {
      const k = i ? share : 1 - share;
      return [y + k * (off * sin(a) - along * cos(a)), f + k * (along * sin(a) + off * cos(a))];
    }, [0, 0]);
  };
  if (fore > -1e-6) {
    const x = (leg + r) * side, out = Math.max(0, Math.abs(x) - leg);
    return [x, ...thigh(x, t, Math.sqrt(Math.max(0, r * r - out * out)))];
  }
  // The hem runs from the knee, under the thigh, to a corner behind the saddle.
  const back = Math.asin(-fore) / (Math.PI / 2), s = Math.sign(side) || 1;
  const knee = thigh(s, long, 0), under = thigh(s, long - 0.05, -0.25), corner = [-0.53, -0.35], tail = [-0.6, -0.42];
  const run = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k)];
  const hem = back < 1 / 6 ? run(knee, under, back * 6) : back < 2 / 3 ? run(under, corner, back * 2 - 1 / 3) : run(corner, tail, back * 3 - 2);
  const wide = back < 2 / 3 ? mix(leg + r, 0.43, back * 1.5) : 0.43 * cos((back - 2 / 3) * 1.5 * Math.PI);
  const [x, y, f] = band(0.1, waist, 0.34);
  return [mix(x, s * wide, clamp(u * (5 - 3.5 * back))), mix(y, hem[0], u), mix(f, hem[1], u) - 0.05 * back * sin(Math.PI * u)];
}

// `look` dresses one figure by choice (walker.mjs) in place of the seeded wardrobe.
export function streetFigure(role, id, detail = true, distant = false, look = null) {
  const rng = sequence(id),
    pick = (a) => a[Math.floor(rng() * a.length)];
  const racing = role === "rider",
    ride = role === "bike" || racing,
    jog = role === "jog",
    watch = role === "watch",
    still = role === "stand" || watch;
  let face = pick(skin),
    locks = pick(hair),
    top = racing ? 0xc83e1d : pick(jog || ride ? sports : fall),
    pants = racing ? 0x232c3b : pick(denim);
  let pale = racing ? cream : pick(whites),
    kicks = racing ? 0xecece7 : pick([black, pale, 0x7e5946, jog ? 0xbd5336 : 0x343e4c]);
  let build = racing ? 1 : 0.88 + 0.27 * rng(),
    scale = ride ? 1 : 0.935 + 0.16 * rng();
  let shorts = jog && rng() > 0.41,
    sleeves = racing || ((jog || ride) && rng() > 0.39),
    pack = !racing && (ride || (!jog && rng() > 0.55));
  let luggage = pick([0x38494b, 0x763c27, 0x282933, 0x4a515b, 0x766543]),
    scarf = !ride && !jog && rng() > 0.72;
  let headwear = ride ? "helmet" : rng() > 0.73 ? (jog || rng() > 0.51 ? "cap" : "knit") : "";
  let longHair = !racing && rng() > 0.54,
    pony = longHair && (jog || rng() > 0.58),
    shades = racing || rng() > 0.77;
  const gesture = still ? id % 5 : -1,
    phone = gesture === 1,
    coffee = gesture === 3;
  let shoes = pick(sports);
  let zip = !jog, crest = true, collar = true, tucked = false;
  const shape = look ? builds[look.body] : plain,
    hoodie = look?.top === "hoodie",
    polo = look?.top === "polo",
    skirt = look?.bottom === "skirt",
    style = look?.hair ?? "";
  if (look) {
    face = look.skin;
    locks = look.hairColor;
    top = look.topColor;
    pants = look.bottomColor;
    kicks = look.shoes;
    pale = cream;
    shoes = look.shoes === black ? metal : black;
    luggage = look.extraColor;
    build = 1;
    scale = ride ? 1 : shape.height;
    shorts = look.bottom !== "trousers";
    sleeves = look.top === "tee";
    pack = look.backpack;
    scarf = look.scarf;
    headwear = ride ? "helmet" : look.hat === "beanie" ? "knit" : look.hat === "cap" ? "cap" : "";
    longHair = style === "long" || style === "ponytail";
    pony = style === "ponytail";
    shades = look.glasses === "sunglasses";
    zip = look.top === "jacket";
    crest = collar = zip;
    tucked = !still && (polo || (look.belt && sleeves));
  }
  const model = tailor(racing, distant && role === "stand", !!look && look !== beaver),
    { form, bead, stitch, part } = model;
  const n = racing ? 22 : look ? 18 : detail ? 10 : 6,
    m = racing || look ? 12 : detail ? 7 : 4;
  const wheels = ride
    ? bicycle(model, racing ? 0x15465c : look ? luggage : pick([0x32537b, 0x8f3227, 0x3c716c, 0xab8b54]), detail, racing, !!look)
    : null;
  const w = build * (jog ? 0.95 : 1),
    armX = look === beaver ? .64 : (ride ? 0.558 : 0.532) * w * shape.shoulder;
  const hem = still ? -0.222 : 0.069;
  const trunk = part(() => {
    if (look === beaver) return sweater(model);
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
            [-0.168, 0.402 * w * shape.hip, 0.229, 0, 0.69],
            [-0.026, 0.47 * w * shape.hip, 0.295],
            [0.169, 0.449 * w * shape.hip, 0.29],
          ],
          n,
        );
      form(
        top,
        [
          ...(tucked
            ? [[0.21, 0.452 * w * shape.hip, 0.3, 0, 0.9], [0.29, 0.482 * w * shape.hip, 0.333, 0.006], [0.38, 0.474 * w * shape.waist, 0.33, 0.014]]
            : [[hem, 0.491 * w * shape.hip, 0.359, 0, 0.74],
              [hem + 0.119, 0.511 * w * shape.hip, 0.375],
              [still ? 0.135 : 0.281, 0.483 * w * shape.hip, 0.345, 0.01, 0.88]]),
          ...(detail ? [[.406, .475 * w * shape.waist, .334, .026, .86],
            [.454, .462 * w * shape.waist, .324, .024, .69],
            [.49, .473 * w * shape.waist, .328, .03, .95]] : []),
          [0.555, 0.446 * w * shape.waist, 0.31 * shape.waist, 0.036],
          [1.137, 0.547 * w * shape.chest, 0.366, 0.026],
          [1.405, 0.613 * w * shape.shoulder, 0.327, 0, .91],
          ...(detail ? [[1.515, .599 * w * shape.shoulder, .29, 0, .83]] : []),
          [1.581, 0.526 * w * shape.shoulder, 0.263],
          [1.688, 0.218, 0.183],
        ],
        n,
      );
    }
    if (tucked) {
      // Trousers rise to a waistband, with loops and a buckle on a belt.
      const hip = w * shape.hip;
      form(pants, [[-0.02, 0.474 * hip, 0.31], [0.13, 0.47 * hip, 0.318], [0.265, 0.466 * hip, 0.32]], n);
      if (look.belt) {
        const leather = 0x4a2d20;
        model.leather(true);
        form(leather, [[0.125, 0.48 * hip, 0.329], [0.135, 0.485 * hip, 0.333], [0.225, 0.483 * hip, 0.333], [0.235, 0.478 * hip, 0.329]], n);
        model.leather(false);
        for (const side of both) {
          stitch(metal, [side * 0.06, 0.125, 0.345], [side * 0.06, 0.235, 0.345], 0.011, 5);
          stitch(metal, [-0.06, 0.18 + side * 0.055, 0.345], [0.06, 0.18 + side * 0.055, 0.345], 0.011, 5);
          stitch(pants, [side * 0.27 * hip, 0.1, 0.287], [side * 0.27 * hip, 0.26, 0.285], 0.018, 4);
        }
      }
    }
    if (polo) {
      // Open placket, two buttons and a soft fold-down collar.
      stitch(look.skin, [0, 1.52, 0.298], [0, 1.66, 0.225], 0.04, 6);
      const shade = new T.Color(top).multiplyScalar(0.72).getHex();
      for (const side of both) stitch(shade, [side * 0.045, 1.2, 0.386], [side * 0.052, 1.54, 0.3], 0.011, 4);
      for (const y of [1.26, 1.4]) bead(cream, 0, y, 0.388 - (y - 1.2) * 0.17, 0.017, 0.017, 0.012, 6);
      form(top, [[1.575, 0.3, 0.25, -0.035, 0.7], [1.66, 0.262, 0.222, -0.03, 0.96], [1.74, 0.218, 0.19, -0.03, 0.8]], n);
      for (const side of both) {
        stitch(top, [side * 0.17, 1.69, 0.15], [side * 0.11, 1.54, 0.285], 0.062, 7, 0.036);
        stitch(shade, [side * 0.215, 1.6, 0.2], [side * 0.105, 1.51, 0.306], 0.01, 4);
      }
    }
    if (detail) {
      if (!racing && !tucked)
        form(
          top,
          [
            [hem + 0.001, 0.495 * w * shape.hip, 0.37, 0, 0.71],
            [hem + 0.114, 0.522 * w * shape.hip, 0.387, 0, 0.83],
          ],
          n,
        );
      if (zip) {
        stitch(pale, [0, racing ? 0.454 : hem + 0.142, 0.377], [0, 0.59, 0.348], 0.013, 4);
        stitch(pale, [0, 0.59, 0.348], [0, 1.21, 0.391], 0.015, 4);
        stitch(pale, [0, 1.21, 0.391], [0, 1.65, 0.212], 0.014, 4);
      }
      if (crest) bead(jog ? pale : luggage, -0.26 * w, 1.205, 0.34, 0.073, 0.036, 0.013);
      if (jog) {
        // Reflective yoke and taped half zip on running shells.
        stitch(pale, [0, 0.823, 0.388], [0, 1.23, 0.382], 0.014, 4);
        stitch(pale, [0, 1.23, 0.382], [0, 1.645, 0.211], 0.013, 4);
        for (const side of both) {
          stitch(pale, [side * 0.15, 1.32, -0.328], [side * 0.333, 1.405, -0.291], 0.019, 4);
        }
      }
      if (hoodie) {
        // Front pocket, drawstrings and a hood resting on the shoulders.
        form(top, [
          [0.2, 0.33 * w, 0.1, 0.3, 0.8],
          [0.31, 0.32 * w, 0.106, 0.298, 0.93],
          [0.55, 0.2 * w, 0.08, 0.282, 0.8],
        ], n);
        for (const side of both) stitch(cream, [side * 0.1, 1.55, 0.262], [side * 0.115, 1.2, 0.399], 0.014, 5);
        form(top, [
          [1.42, 0.3, 0.17, -0.27, 0.7],
          [1.56, 0.375, 0.27, -0.16, 0.9],
          [1.72, 0.335, 0.27, -0.11],
          [1.79, 0.26, 0.2, -0.11, 0.72],
        ], n);
      }
      if (zip && !ride)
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
    else if (detail && collar)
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
  const eyes = {
    height: look === beaver ? .13 : .009,
    forward: look === beaver ? .606 : .306,
    at: new T.Vector3(),
  };
  const head = part(() => {
    if (look === beaver) return beaverHead(model);
    if (detail && !distant) model.features(id, face);
    else form(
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
    if (style === "shaved") bead(face, 0, 0.27, -0.012, 0.268, 0.16, 0.305, m);
    else if (style === "crop") {
      // Short back and sides, with a little height swept up at the front.
      const sides = new T.Color(locks).lerp(new T.Color(face), 0.3).getHex();
      form(sides, [[-0.06, 0.262, 0.2, -0.16, 0.8], [0.08, 0.298, 0.27, -0.085], [0.25, 0.303, 0.335, -0.03], [0.33, 0.27, 0.31, -0.03]], n);
      form(locks, [[0.262, 0.297, 0.345, -0.024, 0.8], [0.34, 0.29, 0.352, -0.016], [0.435, 0.238, 0.305, 0.0], [0.485, 0.15, 0.21, 0.016]], n);
      bead(locks, 0.02, 0.4, 0.215, 0.2, 0.082, 0.115, m);
    } else form(
      locks,
      [
        [0.138, 0.293, 0.335, -0.035, 0.83],
        [0.268, 0.314, 0.368, -0.032],
        [0.403, 0.251, 0.301, -0.024],
        [0.455, 0.166, 0.198, -0.029],
      ],
      n,
    );
    if (detail && !headwear && !["shaved", "curly"].includes(style)) {
      // Short swept locks break up the lip of the cap of hair.
      for (let j = 0; j < 16; j++) {
        const a = j * tau / 16, drift = .035 * sin(37 * j + id);
        const tint = new T.Color(locks).multiplyScalar(.87 + .33 * cos(j * 19)).getHex();
        stitch(tint, [.235 * cos(a), .354, .288 * sin(a) - .032],
          [.289 * cos(a + .18), .126 + drift + .075 * sin(a), .337 * sin(a + .18) - .042], .048, 5, .017);
      }
    }
    if (style !== "shaved" && style !== "crop") bead(locks, 0, 0.089, -0.169, 0.285, 0.283, 0.234, m);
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
    if (style === "bun") {
      bead(locks, 0, headwear ? 0.02 : 0.43, headwear ? -0.44 : -0.22, 0.17, 0.155, 0.17, m);
      stitch(luggage, [-0.09, headwear ? 0.03 : 0.33, headwear ? -0.36 : -0.17], [0.09, headwear ? 0.03 : 0.33, headwear ? -0.36 : -0.17], 0.05, 6);
    }
    if (style === "curly") {
      const rand = sequence(41);
      for (let i = 0; i < 64; i++) {
        // An even spiral over the scalp leaves the face and collar clear.
        const up = 1 - (i + 0.5) / 44, turn = i * 2.39996, ring = Math.sqrt(Math.max(0, 1 - up * up));
        const x = 0.33 * ring * sin(turn), z = -0.04 + 0.37 * ring * cos(turn), y = 0.13 + 0.36 * up;
        if ((z > 0.1 && y < 0.24) || y < -0.12 || (headwear && y > 0.12)) continue;
        const size = 0.115 + 0.035 * rand();
        bead(locks, x, y, z, size, size, size, 7);
      }
    }
    if (look?.beard) {
      form(locks, [
        [-0.375, 0.1, 0.1, 0.176, 0.8],
        [-0.29, 0.208, 0.182, 0.136, 0.92],
        [-0.19, 0.258, 0.262, 0.092],
        [-0.09, 0.289, 0.29, 0.052],
        [0.0, 0.294, 0.15, -0.01],
      ], n);
      bead(locks, 0, -0.118, 0.356, 0.092, 0.02, 0.02, 8);
    }
    if (look?.headphones && !ride) {
      for (const side of both) bead(luggage, side * 0.325, -0.01, 0.004, 0.065, 0.13, 0.115, m);
      for (let i = 0; i < 12; i++) {
        const [a, b] = [i, i + 1].map((k) => (Math.PI * k) / 12);
        const crown = headwear ? 0.52 : style === "curly" ? 0.56 : 0.48;
        const wide = style === "curly" ? 0.42 : 0.345;
        stitch(black, [wide * cos(a), 0.02 + crown * sin(a), 0], [wide * cos(b), 0.02 + crown * sin(b), 0], 0.03, 6);
      }
    }
    if (pony) {
      bead(locks, 0, 0.099, -0.386, 0.129, 0.121, 0.161, m);
      stitch(locks, [0, 0.088, -0.416], [0, -0.185, -0.557], 0.118, m, 0.103);
      stitch(locks, [0, -0.168, -0.555], [0, -0.401, -0.536], 0.103, m, 0.045);
    }
    if (detail) {
      for (const side of both) {
        if (shades) {
          bead(black, side * 0.125, 0.014, 0.322, 0.131, 0.075, 0.042);
          stitch(black, [side * 0.224, 0.045, 0.278], [side * 0.299, 0.035, 0.005], 0.016, 4);
        } else {
          const x = side * .105;
          bead(0xb9aca0, x, .009, .287, .048, .016, .017, 8);
          bead(0x362920, x, .009, .301, .018, .015, .006, 8);
          bead(0x161619, x, eyes.height, eyes.forward, .009, .01, .003);
          bead(0xe6e2d6, x - .005, .015, .309, .004, .004, .002, 4);
          stitch(locks, [x - side * .045, .022, .31], [x + side * .045, .019, .292], .005, 5);
          if (look?.glasses === "glasses") {
            const [a, b, c, d] = [[0.045, 0.082, 0.362], [0.205, 0.082, 0.318], [0.195, -0.045, 0.318], [0.055, -0.045, 0.362]]
              .map(([x, y, z]) => [side * x, y, z]);
            for (const [from, to] of [[a, b], [b, c], [c, d], [d, a]]) stitch(black, from, to, 0.011, 5);
            stitch(black, b, [side * 0.299, 0.05, 0.005], 0.011, 5);
            stitch(black, a, [0, 0.07, 0.372], 0.011, 5);
          }
          stitch(locks, [side * .055, .067, .332], [side * .131, .076, .303], .012, 6);
          stitch(locks, [side * .131, .076, .303], [side * .183, .06, .273], .008, 5);
        }
      }
    }
    if (headwear) {
      const color = ride ? pale : look ? luggage : headwear === "cap" ? pants : luggage;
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
  }, null, eyes);
  // On a bicycle the skirt lies over both thighs and falls behind the saddle.
  const lap = skirt && ride ? model.cloth(pants, 10, 24) : null;
  const skirted = skirt && !ride
    ? model.drape(() => form(pants, [
        [-1.12, 0.6 * w * shape.hip, 0.47, 0, 0.72],
        [-1.05, 0.605 * w * shape.hip, 0.475],
        [-0.5, 0.54 * w * shape.hip, 0.4],
        [-0.05, 0.495 * w * shape.hip, 0.335],
        [0.2, 0.44 * w * shape.waist, 0.29],
      ], 24), 0.44)
    : null;
  const grip = [0, 0, 0];
  const limbs = both.map((s) => {
    const outer = part(() => {
      if (look === beaver) return form(pants, [[-1.51,.2,.21],[-.44,.243,.26],[.18,.24,.247]], 14);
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
      else if (lap)
        return form(face, [[-1.518, 0.143, 0.154, 0, 0.9], [-0.9, 0.183, 0.2], [-0.3, 0.19, 0.2], [-0.08, 0.13, 0.14], [0.05, 0.08, 0.09]], m);
      else
        form(
          skirt ? face : pants,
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
      if (look === beaver) return form(pants, [[-1.45,.17,.18],[-.55,.212,.24],[.1,.196,.217]], 14);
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
      if (look === beaver) return boot(model);
      model.leather(kicks === 0x7e5946 || kicks === 0x9c6136);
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
      model.leather(false);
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
      if (look === beaver) return form(top, [[-.98,.18,.19],[-.2,.23,.25],[.10,.193,.2],[.16,.103,.14]], 14);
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
      if (look === beaver) return paw(model, s);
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
            [detail && !ride && !(s > 0 && (phone || coffee)) ? -.944 : -1.041, 0.052, 0.058],
            [-0.912, 0.092, 0.115],
            [-0.784, 0.089, 0.104],
            [-0.693, 0.068, 0.073],
          ],
          m,
        );
      if (detail) {
        if (!ride && !racing && !(s > 0 && (phone || coffee))) {
          for (let j = 0; j < 4; j++) {
            const z = .069 - j * .047;
            stitch(face, [0, -.897, z], [-s * .026, -1.052 + .023 * Math.abs(j - 1), z - .01], .028, 6, .019);
          }
        }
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
    }, s < 0 ? grip : null);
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
  // `roll` turns the wheels on their own while a chosen rider coasts.
  function pose(cycle, effort = 1, roll) {
    const thighs = [0, 0];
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
      thighs[i] = angle;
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
    skirted?.(hipY, hipF, Math.max(...thighs) + 0.04, Math.min(...thighs) - 0.04, twist);
    lap?.((ring, around) => {
      const [x, y, f] = seatedSkirt(ring, around, thighs, lean, 0.49 * w * shape.hip);
      return [x, hipY + y, hipF + f];
    });
    wheels?.(a, roll);
  }
  pose(0);
  // A chosen character walks, runs and jumps with walker-gait.mjs.
  const rig = look && { trunk, head, limbs, skirted, armX, contacts };
  return { geometry, scale, stride: stride * scale, pose, contacts, rig, grip, eyes: eyes.at };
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
