// Render-only parkway layer. Feet in Three space, east / up / south.
// See walk/memorial-park.md for the inventory, estimated gaps and sizes.
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { greenery } from "./green.js";
import inventory from "../walk/memorial-park.json" with { type: "json" };

const pt = (x, y, z) => new T.Vector3(x, y, z);
const radial = (theta, r, y) => pt(Math.sin(theta) * r, y, Math.cos(theta) * r);
const TAU = 2 * Math.PI;
const seeded = (seed) => () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;

// Borrow the Walk's locally painted bough and bark textures. Both are cached by
// green.js, so generating this swatch costs the same regardless of course length.
function swatch() {
  if (typeof document === "undefined") return [null, null];
  const group = new T.Group(),
    sampler = greenery(T, group, 0, { castShadows: true });
  sampler.tree(0, 0);
  sampler.finish();
  const maps = group.children.map((m) => m.material.map);
  for (const m of group.children) {
    m.geometry.dispose();
    m.material.dispose();
  }
  return maps;
}

// The London planes have lighter, flaking plates of bark. Break the long
// vertical lines of the ordinary trunk texture with wrapped patches.
function mottledBark(bark) {
  if (!bark) return null;
  const n = 512,
    canvas = document.createElement("canvas");
  canvas.width = canvas.height = n;
  const ctx = canvas.getContext("2d"),
    random = seeded(44111);
  ctx.drawImage(bark.image, 0, 0, n, n);
  const image = ctx.getImageData(0, 0, n, n),
    p = image.data;
  const field = Float32Array.from({ length: n * n }, random);
  const noise = (x, y, w) => {
    const ix = x | 0,
      iy = y | 0,
      lo = ix % w,
      hi = (ix + 1) % w,
      a = n * (iy % w),
      b = n * ((iy + 1) % w);
    const u = x - ix,
      v = y - iy;
    return (
      (field[a + lo] * (1 - u) + field[a + hi] * u) * (1 - v) +
      (field[b + lo] * (1 - u) + field[b + hi] * u) * v
    );
  };
  const shades = [
    [90, 80, 64],
    [131, 124, 98],
    [167, 158, 127],
    [199, 189, 160],
    [213, 206, 182],
  ];
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = (y * n + x) * 4,
        u = x / n,
        v = y / n;
      const grain =
        0.5 * noise(u * 8, v * 8, 8) +
        0.26 * noise(u * 16, v * 16, 16) +
        0.15 * noise(u * 32, v * 32, 32) +
        0.065 * noise(u * 64, v * 64, 64) +
        0.025 * random();
      const color = shades[grain < 0.35 ? 0 : grain < 0.47 ? 1 : grain < 0.57 ? 2 : grain < 0.64 ? 3 : 4];
      const fleck = noise(u * 64, v * 64, 64) * 0.65 + random() * 0.35;
      const joint = Math.min(Math.abs(grain - 0.35), Math.abs(grain - 0.47), Math.abs(grain - 0.57));
      const grit = (random() - 0.5) * 28 - (joint < 0.006 ? 21 : 0) + (fleck > 0.82 ? 24 : 0);
      for (let k = 0; k < 3; k++) p[i + k] = 0.34 * p[i + k] + 0.66 * color[k] + grit;
    }
  ctx.putImageData(image, 0, 0);
  const map = new T.CanvasTexture(canvas);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 2;
  return map;
}

function batch() {
  const coord = [],
    normal = [],
    uv = [],
    tone = [],
    tri = [];
  return {
    point(p, n, u, v, k) {
      coord.push(p.x, p.y, p.z);
      normal.push(n.x, n.y, n.z);
      uv.push(u, v);
      tone.push(k, k, k);
      return coord.length / 3 - 1;
    },
    quad(a, b, c, d) {
      tri.push(a, b, c, a, c, d);
    },
    geometry() {
      const g = new T.BufferGeometry();
      for (const [name, buffer, dim] of [
        ["position", coord, 3],
        ["normal", normal, 3],
        ["color", tone, 3],
        ["uv", uv, 2],
      ])
        g.setAttribute(name, new T.Float32BufferAttribute(buffer, dim));
      g.setIndex(tri);
      return g;
    },
  };
}

// Bent, swept limbs. Use the previous segment's frame so that an inflection
// does not swap ring order. The flared root collar tucks below the grade.
function limb(wood, path, radii, faces, phase) {
  if (!wood.far && faces >= 5) {
    const curve = new T.CatmullRomCurve3(path);
    const steps = 2;
    path = curve.getPoints(steps * (path.length - 1));
    radii = path.map((_, i) => {
      const j = Math.floor(i / steps);
      return T.MathUtils.lerp(radii[j], radii[j + 1] ?? radii[j], i / steps - j);
    });
  }
  if (wood.far) faces = Math.min(faces, 4);
  let right = pt(1, 0, 0),
    t = phase,
    last;
  for (let i = 0; i < path.length; i++) {
    const p = path[i];
    const axis = path[Math.min(i + 1, path.length - 1)]
      .clone()
      .sub(path[Math.max(i - 1, 0)])
      .normalize();
    right.addScaledVector(axis, -axis.dot(right)).normalize();
    const across = right.clone().cross(axis);
    if (i) t += p.distanceTo(path[i - 1]) / 8;
    let begin;
    for (let j = 0; j <= faces; j++) {
      const a = (TAU * j) / faces;
      const n = right.clone().multiplyScalar(Math.cos(a)).addScaledVector(across, Math.sin(a));
      const r = radii[i] * (1 + (p.y < 1 ? 0.16 : 0.06) * Math.cos(a * 5 + phase));
      const ridge = 0.09 * Math.cos(a * 5 + phase + p.y * 0.12);
      const collar = i === 0 ? 0.27 : i === 1 ? 0.65 : 1;
      const k = p.y < 0.49 ? 0.22 : collar * Math.max(0.44, 0.84 - p.y * 0.009 + ridge);
      const v = wood.point(p.clone().addScaledVector(n, r), n, j / faces, t, k);
      if (!j) begin = v;
      if (j && i) wood.quad(last + j - 1, v - 1, v, last + j);
    }
    last = begin;
  }
}

// Tilt and roll each bough independently. The gently twisted leaf plane
// follows its twig, while normals follow the larger crown volume.
function spray(leaves, p, a, size, tilt, cell, light) {
  const u = radial(a + Math.PI / 2, size, 0),
    v = radial(a, size * Math.sin(tilt), size * Math.cos(tilt));
  const mid = radial(a, 1, 0.5).normalize();
  const roll = Math.sin(a * 1.2 + tilt * 2.7) * 0.48;
  const along = Math.cos(roll),
    across = Math.sin(roll);
  const twist = u
    .clone()
    .cross(v)
    .normalize()
    .multiplyScalar(size * 0.027);
  const corner = (x, y) => {
    const q = p
      .clone()
      .addScaledVector(u, (x - 0.5) * along + (y - 0.46) * across)
      .addScaledVector(v, (y - 0.46) * along - (x - 0.5) * across)
      .addScaledVector(twist, x === y ? 1 : -1);
    const n = pt(q.x, q.y - 31, q.z)
      .normalize()
      .addScaledVector(mid, 0.24);
    n.y += 0.27;
    return leaves.point(
      q,
      n.normalize(),
      ((cell % 3) + 0.008 + x * 0.984) / 3,
      ((cell < 3 ? 1 : 0) + 0.008 + y * 0.984) / 2,
      light * (0.68 + 0.54 * y),
    );
  };
  leaves.quad(corner(0, 0), corner(1, 0), corner(1, 1), corner(0, 1));
}

// Widen the old riverside crowns and carry the lateral branches over the
// road. Saplings have an upright leader, shorter side shoots and narrow bark.
function tree(kind, far = false, form = 0) {
  const rnd = seeded(417 + kind * 800 + form * 671);
  const wood = batch(),
    leaves = batch();
  wood.far = leaves.far = far;
  const caliper = [0.52, 0.89, 1.25][kind],
    width = [8.7, 15, 20][kind],
    fork = [8, 9.5, 11][kind];
  const w = () => rnd() - 0.5;
  const drift = kind ? 7 : 3.2;
  const shift = pt(w() * drift, 0, w() * drift);
  const leader = [
    pt(0, -0.65, 0),
    pt(0, 0.45, 0),
    pt(0.04, 2, 0),
    pt(0.43 * w(), fork * 0.6, 0.51 * w()),
    pt(0.96 * w(), fork, 1.05 * w()),
    pt(shift.x * 0.55, fork + 6, shift.z * 0.55),
    pt(shift.x, 26, shift.z),
    pt(shift.x + 1, 35 + 3 * kind, shift.z - 1),
  ];
  limb(
    wood,
    leader,
    [1.64, 1.27, 1, 0.95, 0.87, 0.69, 0.39, 0.04].map((n) => n * caliper),
    9,
    2,
  );
  // Buttresses taper into the grass below pavement height. Share the
  // same trunk mesh so the detail costs no additional draws per tree.
  if (!far && kind)
    for (let k = 0; k < 6; k++) {
      const a = (k * TAU) / 6;
      const tip = 1.79 + 0.45 * Math.cos(a * 2 + kind);
      limb(
        wood,
        [
          radial(a, caliper * 0.54, 1.69),
          radial(a, caliper * 1.11, 0.49),
          radial(a + 0.17, caliper * tip, 0.04),
        ],
        [0.35 * caliper, 0.32 * caliper, 0.08],
        3,
        a,
      );
    }
  const slender = !kind && !form;
  const count = kind === 0 ? 7 : 9;
  for (let i = 0; i < count; i++) {
    const f = i / count;
    const a = i * 2.399 + 1.1 + w() * 0.93;
    const start = leader[4].clone().lerp(leader[5], Math.min(1, f * 1.33));
    const height = 14.8 + width * (0.33 + f * 1.13) + w() * 6;
    const reach = width * (0.79 + 0.46 * w()) * (1 - 0.45 * f);
    const tip = radial(a, reach, height);
    const elbow = start
      .clone()
      .lerp(tip, 0.34)
      .add(radial(a + 0.92, 0.89 + w() * 3.7, w() * 3.6));
    const bend = elbow
      .clone()
      .lerp(tip, 0.58)
      .add(radial(a + 1.5, w() * 4.3, 0.63 + w() * 3.8));
    const radius = caliper * (0.5 - 0.17 * f);
    limb(
      wood,
      [start, elbow, bend, tip],
      [1, 0.86, 0.59, 0.34].map((n) => n * radius),
      5,
      rnd(),
    );
    // Lateral spurs split below the high crown. A separate sequence
    // keeps the same branch layout when distant trees omit fine wood.
    const low = seeded(7854 + kind * 204 + i * 13 + form * 1419);
    const side = a + (i % 2 ? 1 : -1) * (0.47 + low() * 0.97);
    const slip = bend.clone().add(radial(side, width * (0.21 + low() * 0.26), width * (0.06 + low() * 0.27)));
    const crook = elbow
      .clone()
      .lerp(slip, 0.57)
      .add(radial(a - 0.36, 0.98, low() * 1.34));
    if (!far && !slender) limb(wood, [elbow, crook, slip], [radius * 0.53, radius * 0.29, 0.05], 3, side);
    for (let j = 0; j < 3; j++) {
      const pos = slip.clone().add(radial(side + j * 2, 0.91 + low(), low() * 2));
      const spread = (0.38 + low() * 0.23) * width;
      const tilt = low() * 1.45 - 0.32;
      if (!slender && (!far || j < 2))
        spray(leaves, pos, side + j * 1.7, spread, tilt, (i + j) % 4, 0.56 + low() * 0.37);
    }
    if (!far && !slender && !(i % 2)) {
      const direction = side + 1.52;
      const twig = elbow.clone().add(radial(direction, width * 0.26, 1.83 + low() * 1.88));
      limb(wood, [elbow, twig], [0.32 * radius, 0.04], 3, direction);
      for (const turn of [-1, 1])
        spray(leaves, twig, direction + turn, 0.35 * width, 0.86 * low(), i % 4, 0.57 + low() * 0.36);
      if (kind) {
        const fork = twig
          .clone()
          .add(radial(direction + 1, width * (0.14 + 0.24 * low()), 1.9 + low() * 1.8));
        limb(wood, [twig, fork], [0.066, 0.032], 3, side);
        for (let j = 0; j < 4; j++) {
          const q = fork.clone().add(radial(side + j * 2.4, width * 0.112, low() * 1.37));
          spray(
            leaves,
            q,
            side + 1.54 * j,
            (0.24 + 0.28 * low()) * width,
            low() * 1.75 - 0.5,
            (i + j) % 4,
            0.61 + low() * 0.42,
          );
        }
      }
    }
    for (let k = 0; k < 3; k++) {
      const theta = a + (k - 1) * 0.83 + w() * 0.22;
      const bough = tip
        .clone()
        .add(radial(theta, width * (0.37 + 0.29 * w()), width * (0.02 + k * 0.21) + w() * 4.4));
      const fork = tip
        .clone()
        .lerp(bough, 0.44)
        .add(radial(theta + 0.7, w() * 1.5, w() * 2));
      const phase = rnd();
      if (!far && k !== 1) limb(wood, [tip, fork, bough], [radius * 0.43, radius * 0.21, 0.025], 3, phase);
      for (let j = 0; j < 4; j++) {
        const pos = bough.clone().add(radial(theta + j * 2.1, width * (0.067 + 0.04 * j), w() * 3.32));
        const shade = (0.54 + 0.67 * rnd()) * (0.68 + k * 0.21 + f * 0.73);
        const spread = (0.4 + rnd() * 0.46) * width;
        const tilt = j === 0 ? 1.18 + w() * 1.48 : rnd() * 1.75 - 0.56;
        if (!far || j < 3)
          spray(leaves, pos, theta + j * 1.94, spread * (far ? 1.07 : 1), tilt, (i + j) % 4, shade);
      }
    }
  }
  for (let k = 0; k < 14; k++) {
    const a = k * 2.4;
    const p = radial(a, width * 0.28, 23 + width * (0.37 + 1.02 * rnd()));
    spray(leaves, p, a, width * 0.75, rnd() * 1.31, k % 4, 0.63 + rnd() * 0.59);
  }
  return [wood.geometry(), leaves.geometry()];
}

function kit() {
  const parts = [];
  function add(g, color) {
    const c = new T.Color(color),
      rgb = [];
    for (let i = 0; i < g.attributes.position.count; i++) rgb.push(c.r, c.g, c.b);
    g.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
    parts.push(g);
  }
  function rod(a, b, r0, r1, color) {
    const v = b.clone().sub(a);
    const center = a.clone().lerp(b, 0.5);
    add(
      new T.CylinderGeometry(r1, r0, v.length(), 8, 1, true)
        .applyQuaternion(new T.Quaternion().setFromUnitVectors(pt(0, 1, 0), v.normalize()))
        .translate(...center),
      color,
    );
  }
  function box(x, y, z, w, h, d, color) {
    add(new T.BoxGeometry(w, h, d).translate(x, y, z), color);
  }
  return { add, box, rod, finish: () => mergeGeometries(parts) };
}

function pendant() {
  const { add, rod, finish } = kit();
  const metal = 0x284238,
    iron = 0x183330,
    band = 0x556356;
  const pieces = [
    [-0.52, 0.66],
    [0.6, 0.66],
    [0.77, 0.53],
    [2.45, 0.39],
    [2.7, 0.47],
    [2.9, 0.29],
    [18.2, 0.18],
    [18.4, 0.33],
    [18.56, 0.18],
    [22.5, 0.17],
    [22.62, 0.29],
    [22.88, 0.12],
    [23.2, 0.01],
  ];
  for (let i = 1; i < pieces.length; i++) {
    const [a, r] = pieces[i - 1],
      [b, s] = pieces[i];
    rod(pt(0, a, 0), pt(0, b, 0), r, s, i === 2 || i === 7 ? band : metal);
  }
  const arm = [pt(0, 22, 0), pt(3.5, 22, 0), pt(4.25, 21.85, 0), pt(4.9, 21.3, 0), pt(5, 20.5, 0)];
  for (let i = 1; i < arm.length; i++) rod(arm[i - 1], arm[i], 0.132, 0.132, metal);
  rod(pt(0, 18.52, 0), pt(1.25, 20.65, 0), 0.085, 0.085, iron);
  rod(pt(1.25, 20.65, 0), pt(3.6, 22, 0), 0.085, 0.085, iron);
  add(new T.TorusGeometry(0.56, 0.065, 4, 14).translate(0.9, 21.27, 0), band);
  rod(pt(5, 20.5, 0), pt(5, 20.1, 0), 0.31, 0.53, iron);
  rod(pt(5, 20.1, 0), pt(5, 19.75, 0), 0.53, 0.93, metal);
  rod(pt(5, 19.75, 0), pt(5, 19.61, 0), 0.93, 0.96, band);
  add(new T.SphereGeometry(1, 9, 6).scale(0.71, 1, 0.71).translate(5, 19.15, 0), 0xfff6d8);
  rod(pt(5, 18.27, 0), pt(5, 18.06, 0), 0.39, 0.14, iron);
  return finish();
}

function bench() {
  const { box, rod, finish } = kit();
  for (let j = 0; j < 5; j++) {
    const c = [0x92592e, 0xaf7542, 0x916039][j % 3];
    box(0, 1.79, -0.68 + 0.34 * j, 6.6, 0.13, 0.3, c);
    box(0, 2.0 + 0.297 * j, 0.76 + 0.046 * j, 6.6, 0.265, 0.115, c);
  }
  for (const x of [-2.46, 2.46]) {
    const steel = 0x324036;
    box(x, 1.61, 0, 0.17, 0.17, 1.65, steel);
    rod(pt(x, -0.52, 0.16), pt(x, 1.61, 0), 0.14, 0.12, steel);
    rod(pt(x, 1.61, 0.86), pt(x, 3.3, 1.09), 0.11, 0.1, steel);
  }
  return finish();
}

// A soft occlusion stain and scattered seed leaves at the grass grade.
// The raised sidewalk hides the sheet under urban tree wells.
function rootShadow() {
  if (typeof document === "undefined") return new T.MeshBasicMaterial({ transparent: true });
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext("2d");
  ctx.scale(2, 2);
  const grad = ctx.createRadialGradient(128, 128, 0, 128, 128, 125);
  grad.addColorStop(0, "rgba(18,16,14,.94)");
  grad.addColorStop(0.21, "rgba(29,24,13,.61)");
  grad.addColorStop(0.54, "rgba(29,28,16,.18)");
  grad.addColorStop(1, "rgba(24,30,17,0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const r = seeded(11087);
  // Radial streaks of soil between the spreading buttresses. Restrict
  // dense debris to the root circle. Thin fallen leaves extend beyond it.
  for (let i = 0; i < 75; i++) {
    const theta = TAU * r();
    const reach = 26 + r() * 43;
    ctx.strokeStyle = "rgba(64,45,22,.15)";
    ctx.lineWidth = 1 + r() * 9;
    ctx.beginPath();
    ctx.moveTo(128, 128);
    ctx.lineTo(128 + Math.cos(theta) * reach, 128 + Math.sin(theta) * reach);
    ctx.stroke();
  }
  for (let i = 0; i < 305; i++) {
    const a = TAU * r(),
      distance = 26 + 93 * r() ** 1.64;
    const x = 128 + Math.cos(a) * distance,
      y = 128 + Math.sin(a) * distance;
    const length = 1 + 3.9 * r(),
      turn = r() * TAU;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(turn);
    ctx.scale(length, length * (0.42 + r() * 0.48));
    ctx.fillStyle = "#2814098c";
    ctx.beginPath();
    ctx.ellipse(0.21, 0.28, 1.1, 0.73, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = ["#bb8547be", "#70502bcc", "#d9b55cce", "#ab6627bf", "#78653cbb"][i % 5];
    ctx.beginPath();
    ctx.moveTo(-1, 0);
    ctx.lineTo(-0.66, -0.73);
    ctx.lineTo(-0.28, -0.53);
    ctx.lineTo(0.15, -0.88);
    ctx.lineTo(0.29, -0.51);
    ctx.lineTo(1, 0);
    ctx.lineTo(0.11, 0.42);
    ctx.lineTo(-0.23, 0.79);
    ctx.lineTo(-0.66, 0.51);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return new T.MeshBasicMaterial({
    map,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -0.5,
    polygonOffsetUnits: -1,
  });
}

// Fine bark relief, strongest on the lower limbs. Derive the perturbation
// from map luminance and screen derivatives so trunk grain, knots and
// flaking plate edges all share their diffuse and normal directions.
function barkFinish(shader) {
  shader.fragmentShader = shader.fragmentShader.replace(
    "#include <normal_fragment_maps>",
    `
    #include <normal_fragment_maps>
    vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition);
    vec3 tx = cross(dy, normal), ty = cross(normal, dx);
    float det = dot(tx, dx);
    float rough = dot(diffuseColor.rgb,vec3(.25,.6,.15));
    float depth = 1. - smoothstep(27.,110.,length(vViewPosition));
    vec3 slope = dFdx(rough) * tx + dFdy(rough) * ty;
    normal = normalize(normal - depth * .054 * slope * sign(det) / max(abs(det),.00001));
  `,
  );
}

export function addPark(scene, route) {
  if (!route?.length) return;
  const [bark, boughs] = swatch();
  const wood = new T.MeshLambertMaterial({ map: bark, vertexColors: true });
  const plane = new T.MeshLambertMaterial({ map: mottledBark(bark), vertexColors: true });
  wood.onBeforeCompile = plane.onBeforeCompile = barkFinish;
  const leaves = new T.MeshLambertMaterial({
    map: boughs,
    vertexColors: true,
    side: T.DoubleSide,
    alphaTest: 0.435,
  });
  // One autumn state shared by both levels of detail. Vary the onset
  // per tree from the same seeded instance tint as the summer foliage.
  const autumn = { value: false };
  leaves.onBeforeCompile = (shader) => {
    shader.uniforms.autumn = autumn;
    shader.vertexShader = "varying float season;\n" + shader.vertexShader.replace(
      "#include <color_vertex>", `
        #include <color_vertex>
        season = clamp((instanceColor.r-.58)/.77,0.,1.);
      `);
    shader.fragmentShader = "uniform bool autumn; varying float season;\n" + shader.fragmentShader
      .replace("#include <color_fragment>", `
        #include <color_fragment>
        if (autumn) {
          float lightness=dot(diffuseColor.rgb,vec3(.27,.64,.09));
          vec3 bronze=mix(vec3(2.19,.265,.084),vec3(1.86,1.17,.133),smoothstep(.05,.54,season));
          diffuseColor.rgb=mix(lightness*bronze,diffuseColor.rgb*.84,smoothstep(.58,.79,season));
        }
      `)
      .replace(
        "#include <alphatest_fragment>",
        `
        // When the windward edge of a fan is nearly edge-on retain
        // only its densest leaf clusters. Avoid straight green slivers.
        vec3 surface = cross(dFdx(vViewPosition),dFdy(vViewPosition));
        float angle = abs(dot(normalize(surface),normalize(vViewPosition)));
        diffuseColor.a *= smoothstep(.111,.36,angle);
        #include <alphatest_fragment>
        `,
      )
      .replace(
        "#include <normal_fragment_begin>",
        "#include <normal_fragment_begin>\nnormal *= faceDirection;",
      )
      .replace(
        "#include <emissivemap_fragment>",
        `
        #include <emissivemap_fragment>
        // Soft diffuse transmission through a canopy seen against the sun.
        #if NUM_DIR_LIGHTS > 0
        vec3 towardSun = directionalLights[0].direction;
        float halo = pow(max(0.,dot(-normalize(vViewPosition),towardSun)),3.);
        vec3 transmitted = vec3(.084,.109,.066) + halo*vec3(.38,.36,.12);
        totalEmissiveRadiance += diffuseColor.rgb * directionalLights[0].color * transmitted;
        #endif
      `,
      );
  };
  const painted = new T.MeshLambertMaterial({ vertexColors: true });
  const farForms = new Map();
  const forms = [0, 1].map((variant) =>
    [0, 1, 2].map((kind) => {
      const near = tree(kind, false, variant),
        far = tree(kind, true, variant);
      near.forEach((part, j) => farForms.set(part, far[j]));
      return near;
    }),
  );
  const shadow = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const contact = rootShadow();
  const lamp = pendant(),
    seat = bench();
  const park = new T.Group(),
    bins = new Map();
  park.name = "Memorial Drive • park layer";
  const one = new T.Color(1, 1, 1);
  function post(x, z, angle, w, h, d, g, m, c = one, lean = 0) {
    const key = Math.floor(x / 540) + "/" + Math.floor(z / 540);
    if (!bins.has(key)) bins.set(key, new Map());
    const bucket = bins.get(key);
    if (!bucket.has(g)) bucket.set(g, { material: m, draw: [] });
    const matrix = new T.Matrix4()
      .makeRotationY(angle)
      .scale(pt(w, h, d))
      .setPosition(x, g === shadow ? 0.317 : 0, z);
    matrix.elements[4] += lean * Math.cos(angle);
    matrix.elements[6] += lean * Math.sin(angle);
    bucket.get(g).draw.push([matrix, c]);
  }
  for (const [x, y, d] of [...inventory.trees, ...inventory.illustrative]) {
    const rand = seeded(x * 13063 + y);
    const dbh = Math.min(45, d || 12 + rand() * 7);
    const kind = dbh < 12 ? 0 : dbh < 23 ? 1 : 2;
    // Switch templates by cell, not by draw. Adjacent cells give broad
    // riverside planes different forks while keeping the same batch count.
    const variant = kind === 0 ? +(dbh >= 4.5) : (Math.floor(x / 5400) + Math.floor(-y / 5400)) & 1;
    const pattern = forms[variant][kind];
    const size =
      (0.84 + 0.24 * rand()) *
      (kind === 0 ? 0.445 + 0.058 * dbh : kind === 1 ? 0.78 + 0.013 * dbh : 0.64 + 0.015 * dbh);
    const depth = size * (0.81 + 0.38 * rand());
    const height =
      (0.89 + 0.23 * rand()) *
      (kind === 0 ? 0.57 + 0.032 * dbh : kind === 1 ? 0.72 + 0.017 * dbh : 0.82 + 0.011 * dbh);
    const angle = rand() * TAU;
    const warm = rand();
    const tint =
      warm > 0.947
        ? new T.Color(2.1, 1.05, 0.52)
        : new T.Color(0.58 + warm * 0.77, 0.85 + rand() * 0.39, 0.98 + rand() * 0.51);
    const trunk = kind === 2 ? new T.Color(1.15, 1.2, 1.26) : new T.Color(1.06, 1.14, 1.08);
    const lean = (rand() - 0.5) * 0.19;
    post(x / 10, -y / 10, angle, size, height, depth, pattern[0], kind === 2 ? plane : wood, trunk, lean);
    post(x / 10, -y / 10, angle, size, height, depth, pattern[1], leaves, tint, lean);
    const radius = (7 + kind * 4.1) * size;
    post(x / 10, -y / 10, angle, radius, 1, radius * 0.92, shadow, contact);
  }
  for (const [x, y, a] of inventory.lamps) {
    post(x / 10, -y / 10, a / 1000, 1, 1, 1, lamp, painted);
    post(x / 10, -y / 10, 0, 4, 1, 4, shadow, contact);
  }
  for (const [x, y, a] of inventory.benches) post(x / 10, -y / 10, a / 1000, 1, 1, 1, seat, painted);
  // Near and distant versions share the silhouette and instance transforms.
  // In the distance skip fine branch tips, subdivision and ground contact.
  for (const [key, bucket] of bins) {
    const [cx, cz] = key.split("/").map((n) => (Number(n) + 0.5) * 540);
    const lod = new T.LOD(),
      close = new T.Group(),
      distant = new T.Group();
    lod.position.set(cx, 0, cz);
    close.position.set(-cx, 0, -cz);
    distant.position.copy(close.position);
    lod.addLevel(close, 0);
    lod.addLevel(distant, 838, 0.05);
    distant.visible = false;
    park.add(lod);
    for (const [g, { material, draw }] of bucket) {
      const mesh = new T.InstancedMesh(g, material, draw.length);
      draw.forEach(([matrix, c], i) => {
        mesh.setMatrixAt(i, matrix);
        mesh.setColorAt(i, c);
      });
      mesh.castShadow = mesh.receiveShadow = material !== contact;
      mesh.computeBoundingSphere();
      mesh.matrixAutoUpdate = false;
      if (farForms.has(g)) {
        close.add(mesh);
        const lower = mesh.clone();
        lower.geometry = farForms.get(g);
        lower.computeBoundingSphere();
        distant.add(lower);
      } else if (g === shadow) close.add(mesh);
      else park.add(mesh);
    }
  }
  park.userData.autumn = autumn;
  scene.add(park);
  return park;
}
