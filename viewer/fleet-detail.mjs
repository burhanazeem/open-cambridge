// Street-scale illustrations, feet. +Z forward, -X curb side on the bus.
// Bake the hardware into one indexed mesh per silhouette, shared across reports.
import * as T from "three";
import { railCenter, railHead } from "./rail-finish.mjs";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

const rubber = 0x171c22,
  recess = 0x0c141b,
  metal = 0x9aa6ac,
  rim = 0xd3d8d7,
  shadow = 0x44505b,
  white = 0xf1f2ef,
  gold = 0xffbf14,
  amber = 0xff8717,
  ruby = 0xda1920,
  lamp = 0xffffdc;
const both = [-1, 1];
const panes = new Set([0x587585, 0x43616e, 0x496579, 0x537083, 0x324557, 0x486072, 0x557485, 0x516c7e]);
function workshop(articulated = false) {
  const spans = [];
  let joint = false;
  const finishCodes = [],
    pos = [],
    normal = [],
    colors = [],
    indices = [],
    tint = new T.Color();
  function add(g, x, y, z, c, fade = 1) {
    const base = pos.length / 3,
      p = g.attributes.position,
      n = g.attributes.normal,
      start = indices.length;
    tint.set(c);
    const code =
      c === 0x496579 ? 3 : c === 0x537083 ? 4 : panes.has(c) ? 1 : c === amber || c === ruby || c === lamp ? 2 : 0;
    g.computeBoundingBox();
    const h = g.boundingBox.max.y - g.boundingBox.min.y || 1;
    for (let i = 0; i < p.count; i++) {
      const gain = fade + ((1 - fade) * (p.getY(i) - g.boundingBox.min.y)) / h;
      pos.push(p.getX(i) + x, p.getY(i) + y, p.getZ(i) + z);
      normal.push(n.getX(i), n.getY(i), n.getZ(i));
      finishCodes.push(code);
      colors.push(tint.r * gain, tint.g * gain, tint.b * gain);
    }
    if (g.index) for (const i of g.index.array) indices.push(base + i);
    else for (let i = 0; i < p.count; i++) indices.push(base + i);
    if (articulated)
      spans.push({
        base,
        end: pos.length / 3,
        start,
        stop: indices.length,
        low: z + g.boundingBox.min.z,
        high: z + g.boundingBox.max.z,
        joint,
      });
    g.dispose();
  }
  function box(x, y, z, w, h, d, c, r = 0, fade = 1) {
    add(r ? new RoundedBoxGeometry(w, h, d, 1, r) : new T.BoxGeometry(w, h, d), x, y, z, c, fade);
  }
  function rod(a, b, r, c, n = 6) {
    const u = new T.Vector3(...a),
      v = new T.Vector3(...b),
      mid = u.clone().lerp(v, 0.5);
    const g = new T.CylinderGeometry(r, r, u.distanceTo(v), n);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), v.sub(u).normalize()));
    add(g, ...mid.toArray(), c);
  }
  function disc(x, y, z, r, d, c, axis = "x", n = 20) {
    const g = new T.CylinderGeometry(r, r, d, n);
    if (axis === "x") g.rotateZ(Math.PI / 2);
    if (axis === "z") g.rotateX(Math.PI / 2);
    add(g, x, y, z, c);
  }
  function roundel(x, y, z, s, axis = "x") {
    const end = axis === "z",
      dx = end ? 0 : s,
      dz = end ? s : 0;
    disc(x, y, z, 0.61, 0.035, recess, axis, 32);
    disc(x + 0.021 * dx, y, z + 0.021 * dz, 0.55, 0.02, white, axis, 32);
    for (const [dy, w, h] of [
      [0.22, 0.81, 0.17],
      [-0.1, 0.18, 0.54],
    ])
      box(x + 0.04 * dx, y + dy, z + 0.04 * dz, end ? w : 0.025, h, end ? 0.025 : w, recess);
  }
  function finish() {
    const g = new T.BufferGeometry();
    for (const [key, list] of [
      ["position", pos],
      ["normal", normal],
      ["color", colors],
    ])
      g.setAttribute(key, new T.Float32BufferAttribute(list, 3));
    g.setAttribute("finish", new T.Uint8BufferAttribute(finishCodes, 1));
    g.setIndex(indices);
    g.computeBoundingSphere();
    return g;
  }
  // Share a pivot at z=0. Keep the power collector, central truck and
  // bellows rigid. Clip long body parts underneath the folds, with a small
  // overlap entirely concealed by the central sleeve.
  function split(source) {
    return [0, 1, -1].map((section) => {
      const geom = new T.BufferGeometry(),
        ix = [],
        xyz = [],
        rgb = [],
        types = [];
      for (const span of spans) {
        if (span.joint !== (section === 0)) continue;
        if ((section === 1 && span.high <= 0) || (section === -1 && span.low >= 0)) continue;
        const delta = xyz.length / 3 - span.base;
        for (let i = span.start; i < span.stop; i++) ix.push(indices[i] + delta);
        for (let i = span.base; i < span.end; i++) {
          const p = source.attributes.position,
            z = p.getZ(i);
          xyz.push(p.getX(i), p.getY(i), section ? section * Math.max(-0.16, z * section) : z);
          rgb.push(colors[i * 3], colors[i * 3 + 1], colors[i * 3 + 2]);
          types.push(finishCodes[i]);
        }
      }
      geom.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
      geom.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
      geom.setAttribute("finish", new T.Uint8BufferAttribute(types, 1));
      geom.setIndex(ix);
      geom.computeVertexNormals();
      geom.computeBoundingSphere();
      return geom;
    });
  }
  return {
    box,
    disc,
    rod,
    roundel,
    finish,
    split,
    atJoint: (value) => {
      joint = value;
    },
  };
}

export function busGeometry() {
  const { box, disc, rod, roundel, finish } = workshop();
  // Rounded coachwork over a dark inset chassis. Break the skirts around the tires.
  box(0, 2.05, 0, 7.1, 2.5, 38.9, rubber, 0.32);
  box(0, 6.22, 0, 8.44, 6.28, 39.66, white, 0.48, 0.71);
  box(0, 6.66, 0, 8.5, 4.7, 39.76, recess, 0.43);
  box(0, 4.18, 0, 8.48, 0.39, 39.72, rubber, 0.13);
  box(0, 3.58, 0, 8.49, 0.94, 39.74, gold, 0.16, 0.82);
  box(0, 9.31, 0, 8.42, 0.94, 39.56, white, 0.38);
  box(0, 9.76, -1.9, 7.8, 0.48, 34.5, white, 0.21);
  box(0, 10.24, -11, 7.44, 1.12, 14.2, white, 0.42);
  box(0, 9.62, 14.86, 8.2, 0.56, 9.54, white, 0.22);
  box(0, 9.93, 12.21, 7.12, 0.43, 6.13, white, 0.2);
  box(0, 10.35, 5.88, 2.07, 0.89, 1.6, metal, 0.27);
  box(0, 10.28, 3.4, 6.94, 0.97, 13.8, white, 0.39);
  for (const z of [-15, -11, -7]) {
    disc(0, 10.81, z, 1.75, 0.07, shadow, "y", 28);
    disc(0, 10.86, z, 1.5, 0.06, rubber, "y", 28);
    for (let i = -4; i <= 4; i++)
      box(i * 0.3, 10.91, z, 0.054, 0.055, 2 * Math.sqrt(2.25 - (i * 0.3) ** 2), metal);
  }
  for (const s of both) {
    const side = (z, y, w, h, c, f = 0, d = 0.044, r = 0, fade = 1) =>
      box(s * (4.23 + f), y, z, d, h, w, c, r, fade);
    for (const [z, l] of [
      [-16.95, 5.5],
      [0.6, 21.6],
      [17.5, 4.4],
    ]) {
      side(z, 2.19, l, 2.06, white, -0.145, 0.29, 0.12, 0.68);
      side(z, 1.18, l, 0.19, rubber, -0.08, 0.14);
    }
    for (const z of [-12.2, 13.25]) {
      disc(s * 3.8, 1.94, z, 1.92, 0.72, recess);
      disc(s * 3.87, 1.68, z, 1.67, 0.79, rubber, "x", 32);
      disc(s * 4.28, 1.68, z, 1.04, 0.06, metal, "x", 28);
      disc(s * 4.32, 1.68, z, 0.87, 0.08, z < 0 ? shadow : rim);
      disc(s * 4.39, 1.68, z, 0.43, 0.14, metal);
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5;
        disc(s * 4.37, 1.68 + 0.71 * Math.cos(a), z + 0.71 * Math.sin(a), 0.108, 0.055, recess, "x", 7);
        disc(s * 4.48, 1.68 + 0.34 * Math.cos(a), z + 0.34 * Math.sin(a), 0.049, 0.05, rim, "x", 6);
      }
      for (let i = 0; i < 14; i++) {
        const pt = (a) => [s * 4.23, 1.68 + 1.91 * Math.sin(a), z + 1.91 * Math.cos(a)];
        rod(pt((i * Math.PI) / 14), pt(((i + 1) * Math.PI) / 14), 0.088, shadow);
      }
    }
    const bays =
      s < 0
        ? [
            [-13.42, 4.6],
            [-8.72, 4.3],
            [-0.17, 4.25],
            [4.32, 4.26],
            [8.83, 4.25],
            [13.1, 3.8],
          ]
        : Array.from({ length: 8 }, (_, i) => [-13.48 + i * 4.32, 4.09]);
    for (const [z, w] of bays) {
      side(z, 6.62, w, 3.85, 0x587585, 0.034, 0.096, 0.047, 0.14);
      side(z, 7.63, w, 0.102, rubber, 0.09);
      side(z, 6.17, w - 0.19, 0.075, 0x47616b, 0.085);
      side(z - w * 0.44, 6.04, 0.085, 2.47, 0x354c5b, 0.084);
      side(z - w * 0.5, 2.28, 0.028, 1.53, metal);
    }
    for (let i = 0; i < 14; i++) side(-17.66, 5.05 + i * 0.223, 3.08, 0.092, shadow, 0.04);
    for (let i = 0; i < 9; i++) side(-12.6 + i * 0.92, 10.25, 0.39, 0.53, shadow, -0.49);
    // Hinged service covers, lower reflectors, latches and belt gasket.
    for (const [mid, span] of [
      [-16.91, 4.88],
      [-8.47, 2.63],
      [0.27, 3.63],
      [5.25, 5.81],
    ]) {
      for (const t of both) side(mid + (t * span) / 2, 2.16, 0.033, 1.72, shadow, 0.025);
      side(mid, 2.92, span, 0.041, metal, 0.024);
      side(mid, 2.68, 0.37, 0.148, rubber, 0.036);
      side(mid, 2.71, 0.21, 0.05, rim, 0.062);
    }
    side(0, 4.42, 38.37, 0.092, metal, 0.03);
    side(0, 4.26, 38.34, 0.128, 0x307b91, 0.033);
    // Side lamp bezels, rain gutter and maintenance fasteners.
    side(0.1, 8.83, 38.5, 0.12, rubber, 0.018);
    side(0.1, 8.94, 38.24, 0.051, rim, 0.036);
    for (const z of [-18.9, -8.6, 8.9, 18.9]) side(z, 3.72, 0.52, 0.247, metal, 0.025);
    for (const z of [-14.37, 11.23]) side(z, 1.03, 0.18, 0.94, rubber, -0.28, 0.55);
    for (const z of [-13.78, -6.81, 1.6, 8.4]) side(z, 3.11, 0.15, 0.073, shadow, 0.045);
    for (const z of [-18.9, -8.6, 8.9, 18.9]) side(z, 3.72, 0.41, 0.16, amber, 0.04);
    if (s < 0) {
      side(11.34, 8.08, 7.09, 1.07, recess, 0.16);
      for (const z of [17.39, -4.52]) {
        side(z, 4.93, 4.12, 8.24, rubber, 0.026, 0.13, 0.06);
        for (const t of both) {
          side(z + t * 0.98, 4.91, 1.86, 7.63, shadow, 0.1);
          side(z + t * 0.98, 5.21, 1.57, 6.57, 0x43616e, 0.14, 0.08, 0.035, 0.16);
          side(z + t * 0.98, 4.23, 1.66, 0.14, rubber, 0.19);
          side(z + t * 0.24, 4.14, 0.08, 2.81, gold, 0.2);
        }
        side(z, 1.02, 3.98, 0.13, gold, 0.12);
      }
    }
    roundel(s * 4.27, 2.22, 8.35, s);
    // Mirror stalk, housing and silvered back.
    rod([s * 3.9, 8.54, 19.36], [s * 5.04, 8.17, 19.85], 0.087, rubber);
    rod([s * 5.04, 8.17, 19.85], [s * 5.04, 7.29, 19.85], 0.075, rubber);
    box(s * 5.04, 7.06, 19.85, 0.78, 1.42, 0.37, rubber, 0.15);
    box(s * 5.04, 7.06, 19.651, 0.61, 1.22, 0.042, metal);
    // Curved black mask around two windscreens, wipers and lamp clusters.
    box(s * 1.91, 5.7, 19.87, 3.72, 4.12, 0.112, 0x496579, 0.054, 0.13);
    rod([s * 1.23, 3.63, 19.96], [s * 2.61, 5.09, 19.96], 0.054, rubber);
    rod([s * 1.51, 4.39, 19.97], [s * 3.47, 5.66, 19.97], 0.044, recess);
    // Thin turquoise accent above the yellow, dipping under the windscreen.
    for (const [height, c, r] of [
      [3.63, white, 0.093],
      [3.45, 0x307b91, 0.068],
      [3.28, gold, 0.11],
      [3.09, gold, 0.105],
    ]) {
      rod([0, height - 0.21, 19.948], [s * 2.11, height - 0.14, 19.948], r, c, 10);
      rod([s * 2.11, height - 0.14, 19.948], [s * 3.97, height + 0.19, 19.89], r, c, 10);
    }
    box(s * 3.34, 2.65, 19.82, 1.35, 0.96, 0.24, shadow, 0.11);
    box(s * 3.34, 2.65, 19.93, 1.22, 0.71, 0.06, recess, 0.025);
    for (const x of [3.04, 3.58]) disc(s * x, 2.66, 19.958, 0.289, 0.07, metal, "z");
    box(s * 3.42, 2.019, 19.976, 1.16, 0.09, 0.08, rim);
    for (const x of [3.04, 3.58]) disc(s * x, 2.66, 19.97, 0.218, 0.076, lamp, "z");
    box(s * 3.36, 3.23, 19.98, 0.97, 0.128, 0.08, amber);
    for (const z of [17.4, -4.5]) {
      if (s < 0) side(z, 0.875, 4.09, 0.089, metal, 0.12);
    }
    box(s * 3.55, 4.65, -19.84, 0.72, 4.35, 0.12, rubber);
    for (let j = 0; j < 5; j++)
      disc(s * 3.55, 3.1 + j * 0.77, -19.93, 0.255, 0.1, [ruby, white, ruby, amber, ruby][j], "z");
  }
  for (const s of both) {
    box(0, 1.61, s * 19.68, 8.37, 0.85, 0.64, rubber, 0.24);
    for (const x of [-3.48, -0.64, 0, 0.64, 3.48])
      box(x, 9.27, s * 19.798, 0.32, 0.16, 0.089, s > 0 ? amber : ruby);
  }
  box(0, 2.56, 19.78, 5.18, 1.16, 0.31, gold, 0.14);
  box(0, 2.06, 19.91, 5.24, 0.26, 0.13, metal, 0.042);
  box(0, 1.84, 19.994, 7.53, 0.093, 0.067, shadow);
  for (const t of both) {
    box(t * 2.77, 1.57, 20.02, 0.36, 0.16, 0.07, metal, 0.028);
    box(t * 1.64, 2.67, 19.953, 1.6, 0.45, 0.033, 0x34393b);
    for (let i = 0; i < 3; i++) box(t * 1.64, 2.53 + i * 0.139, 19.979, 1.55, 0.034, 0.029, metal);
  }
  roundel(0, 2.82, 19.95, 1, "z");
  box(0, 4.88, -19.81, 6.24, 5.69, 0.16, white);
  for (let i = 0; i < 11; i++) box(0, 2.48 + i * 0.195, -19.92, 5.64, 0.103, 0.09, shadow);
  box(0, 7.76, -19.9, 3.7, 1.24, 0.06, recess);
  roundel(0, 5.52, -19.93, -1, "z");
  for (const side of both) {
    box(side * 2.56, 6.41, -19.951, 0.72, 1.56, 0.069, shadow);
    for (let k = 0; k < 5; k++) box(side * 2.56, 5.83 + k * 0.27, -19.991, 0.65, 0.086, 0.047, metal);
    box(side * 2.67, 1.27, -19.97, 0.93, 0.12, 0.08, ruby);
  }
  // Folded bicycle carrier.
  for (const x of [-2.34, -1.86, 1.86, 2.34]) rod([x, 1.59, 20], [x, 3.16, 20.48], 0.064, shadow);
  for (const y of [1.75, 2.11, 3.12]) rod([-2.53, y, 20.45], [2.53, y, 20.45], 0.072, metal);
  for (const t of both) {
    rod([t * 2.48, 1.75, 20.45], [t * 2.48, 3.12, 20.45], 0.065, metal);
    rod([t * 0.52, 1.62, 20.43], [t * 0.52, 3.38, 20.49], 0.061, rim);
    rod([t * 0.52, 3.38, 20.49], [t * 1.68, 3.38, 20.49], 0.058, metal);
    box(t * 1.54, 2.13, 20.52, 0.41, 0.172, 0.094, rubber);
  }
  return finish();
}

export function busSign(route, vehicle) {
  const directions = new Set(
    (route?.patterns || []).filter((p) => p.direction === vehicle.direction).map((p) => p.toward),
  );
  const toward = directions.size === 1 ? [...directions][0] : null;
  return [route?.name || vehicle.route, toward].filter(Boolean).join("  ").toUpperCase();
}

// Reference families follow the fleet dimensions in walk-trains.js.
// Only the live layer supplies individual numbers.
export function railGeometry(spec, variant = "car", route = "Green-D", articulated = false) {
  const { box, disc, rod, roundel, finish, split, atJoint } = workshop(articulated);
  const engine = variant === "loco",
    tram = !!spec.pantograph,
    coach = !!spec.lead && !engine;
  const vintage = spec.model?.startsWith("red-1") || spec.model?.startsWith("red-2");
  const fluted = spec.model === "red-3-bombardier";
  const highFloor = spec.model?.startsWith("green-type7");
  const lowFloor = spec.model === "green-type8";
  const look = engine ? { ...spec, ...spec.lead } : spec;
  const half = look.length / 2,
    w = look.width / 2,
    h = engine ? 14.1 : coach ? 14.9 : tram ? 10.55 : 11.93;
  const paint = Number.parseInt(look.stripe.slice(1), 16),
    body = engine ? 0x682961 : highFloor ? 0xe7e2cf : tram ? white : vintage ? 0xe9eae6 : 0xc2cacf;
  const floor = highFloor ? 2.59 : tram ? 1.42 : 3,
    cap = half - 0.34;
  const cab = (s) =>
    engine ? s === 1 : !coach && (variant === "single" || variant === (s > 0 ? "head" : "tail"));
  box(0, 2.22, 0, w * 1.57, 1.21, 2 * half - 3, shadow, 0.35, 0.46);
  box(0, (floor + h) / 2, 0, w * 2 - 0.17, h - floor, 2 * cap, body, 0.51, 0.67);
  box(0, h - 0.05, 0, w * 1.86, 0.69, 2 * cap - 0.84, metal, 0.33);
  for (const s of both) {
    const end = s * half;
    const nose = cab(s),
      light = s > 0 ? lamp : ruby;
    const face = (x, y, width, height, color, depth = 0.14, offset = 0.14, r = 0, fade = 1) =>
      box(x, y, end - s * offset, width, height, depth, color, r, fade);
    face(0, (h + floor) / 2, 2 * w - 0.64, h - floor - 0.27, nose ? paint : shadow, 0.37, 0.34, 0.16);
    face(0, 2.12, 1.3, 0.77, shadow, 0.93, 0.465);
    if (nose) {
      face(0, h - 3.22, 2 * w - 0.87, 5.76, recess, 0.164, 0.137, 0.079);
      for (const t of both) {
        const a = t * w * 0.55;
        face(a, h - 3.26, w * 0.68, 3.57, 0x537083, 0.09, 0.07, 0.044, 0.12);
        rod([a - 0.73, h - 4.89, end - s * 0.016], [a + 0.71, h - 3.41, end - s * 0.016], 0.044, rubber);
        face(a, floor + 1.47, 1.89, 0.79, rubber, 0.17, 0.102, 0.08);
        for (const k of both) disc(a + k * 0.41, floor + 1.47, end - s * 0.032, 0.26, 0.06, light, "z");
        face(a, h - 0.94, 0.68, 0.2, amber, 0.08, 0.048);
      }
      face(0, h - 1.13, 3.73, 0.68, recess, 0.1, 0.066);
      // Seven-row amber matrix. Show a route, never invent a terminus.
      const letters = {
        D: [30, 17, 17, 17, 17, 17, 30],
        E: [31, 16, 16, 30, 16, 16, 31],
        R: [30, 17, 17, 30, 20, 18, 17],
        C: [15, 16, 16, 16, 16, 16, 15],
      };
      const code = engine ? "CR" : tram ? route.slice(-1) : "RED";
      [...code].forEach((letter, i) =>
        letters[letter].forEach((bits, j) => {
          for (let k = 0; k < 5; k++)
            if (bits & (16 >> k))
              face(
                s * ((i - (code.length - 1) / 2) * 0.57 + (k - 2) * 0.083),
                h - 0.904 - j * 0.077,
                0.068,
                0.061,
                amber,
                0.017,
                0.015,
              );
        }),
      );
      if (!tram && !engine) {
        face(0, 6.81, 2.31, 7.22, paint, 0.09, 0.064);
        face(0, 8.33, 1.84, 3.79, 0x324557, 0.045, 0.03);
      }
      face(0, floor + 0.18, w * 1.66, 0.56, rubber, 0.22, 0.12, 0.09);
      // Coupler pocket, air hoses, anticlimber bars and pilot.
      face(0, 2.07, 1.35, 0.86, rubber, 0.52, 0.26, 0.11);
      face(0, 2.16, 1.08, 0.39, metal, 0.14, 0.068);
      for (const t of both) {
        rod([t * 0.79, 2.59, end - s * 0.42], [t * 1.21, 1.84, end - s * 0.24], 0.075, rubber);
        face(t * 0.82 * w, floor + 1.47, 0.24, 0.79, metal, 0.1, 0.06, 0.032);
        for (let j = 0; j < 3; j++)
          face(t * 0.47 * w, floor + 0.01 + 0.149 * j, w * 0.72, 0.047, shadow, 0.096, 0.042);
      }
      if (!engine && !tram) {
        face(0, 5.84, 2.33, 0.124, metal, 0.099, 0.049);
        for (const t of both) {
          face(t * 1.01, 5.04, 0.085, 1.27, metal, 0.07, 0.034);
          face(t * 2.59, 5.71, 2.24, 0.132, metal, 0.092, 0.043);
          face(t * 2.59, 4.47, 1.64, 0.077, rim, 0.063, 0.03);
          for (let j = 0; j < 4; j++) face(t * 1.8, 3.86 + j * 0.23, 0.66, 0.063, shadow, 0.084, 0.046);
        }
      }
      if (engine) {
        face(0, 1.47, w * 1.73, 1.94, shadow, 0.28, 0.15);
        face(0, 2.29, w * 1.94, 0.49, metal, 0.21, 0.12);
        face(0, 6.2, w * 1.86, 2.72, body, 0.13, 0.076);
        face(0, 7.69, w * 1.78, 0.26, metal, 0.13, 0.076);
        face(0, 6.31, 1.51, 1.53, recess, 0.11, 0.058);
        for (const y of [6.01, 6.62]) disc(0, y, end - 0.032, 0.248, 0.06, lamp, "z");
        for (const t of both) rod([t * 3.57, 3.24, end - 0.12], [t * 3.57, 7.26, end - 0.12], 0.068, metal);
      }
    } else {
      face(0, 6.81, 3.28, 7.38, rubber, 0.22, 0.15);
      face(0, 6.76, 2.69, 6.91, metal, 0.09, 0.062);
      face(0, 8.19, 2.06, 2.65, recess, 0.055, 0.033);
    }
    const bogie = s * (half - (tram ? 7 : 10));
    box(0, 1.59, bogie, w * 1.55, 2.23, 10.54, rubber, 0.32);
    for (const t of both) {
      for (const dz of engine ? [-4, 0, 4] : [-3, 3]) {
        const z = bogie + dz;
        const axle = 1.32 + railHead;
        disc(t * railCenter, axle, z, 1.32, 0.56, shadow);
        disc(t * (railCenter + 0.25), axle, z, 1.14, 0.22, rubber);
        disc(t * (w - 0.76), axle, z, 0.53, 0.42, metal, "x", 10);
        if (t === 1) disc(0, axle, z, 0.29, 2 * (w - 0.76), rubber, "x", 10);
      }
      box(t * (w - 0.99), 1.54, bogie, 0.41, 0.64, 10.3, shadow);
      for (let k = -2; k < 3; k++) box(t * (w - 0.88), 2.34, bogie + k * 0.35, 0.29, 0.72, 0.18, rubber);
    }
    box(0, h + 0.39, s * half * 0.48, w * 1.39, 0.92, 11.6, metal, 0.29);
    for (const dz of [-2.6, 2.6]) {
      disc(0, h + 0.86, s * half * 0.48 + dz, 1.73, 0.11, shadow, "y");
      disc(0, h + 0.94, s * half * 0.48 + dz, 0.47, 0.14, metal, "y");
    }
    // Springs, journal covers and brake rigging on the exposed side of each truck.
    for (const side of both) {
      for (const dz of engine ? [-4, 0, 4] : [-3, 3]) {
        const z = bogie + dz;
        disc(side * (w - 0.54), 1.29, z, 0.375, 0.07, shadow, "x", 12);
        disc(side * (w - 0.49), 1.29, z, 0.149, 0.061, rim, "x", 8);
        for (const t of both)
          for (let j = 0; j < 4; j++)
            box(side * (w - 0.72), 1.63 + j * 0.155, z + t * 0.88, 0.41, 0.079, 0.52, j % 2 ? metal : shadow);
      }
      for (let j = 0; j < 4; j++) box(side * (w - 0.65), 2.05 + j * 0.168, bogie, 0.43, 0.087, 1.44, shadow);
    }
    const side = (z, y, len, height, c, f = 0, depth = 0.035, r = 0, fade = 1) =>
      box(s * (w - 0.083 + f), y, z, depth, height, len, c, r, fade);
    side(0, tram ? 4.54 : coach ? 8.92 : 5.33, 2 * cap - 0.72, coach ? 1.51 : 1.12, paint);
    if (coach || engine) side(0, coach ? 8.04 : 4.54, 2 * cap - 0.68, 0.21, gold);
    if (!tram)
      for (let i = 0; i < (fluted ? 8 : 4); i++)
        side(0, 3.27 + i * (fluted ? 0.183 : 0.239), 2 * cap - 0.97, 0.058, metal, 0.03);
    if (vintage) side(0, 10.81, 2 * cap - 1.3, 0.4, paint, 0.02);
    if (highFloor) side(0, 3.38, 2 * cap - 1.12, 1.56, paint, 0.022);
    if (lowFloor) side(0, 9.27, 2 * cap - 1.56, 0.46, 0x407256, 0.024);
    side(0, h - 0.31, 2 * cap - 1, 0.085, shadow, 0.022);
    if (!tram && !engine) {
      for (let j = -1; j < 2; j++) {
        const z = j * 9.45;
        side(z, 1.83, 8.34, 1.66, shadow, -0.76, 0.68, 0.15, 0.63);
        for (let k = -3; k <= 3; k++) side(z + k * 0.87, 1.81, 0.087, 1.15, rubber, -0.406, 0.061);
        for (const t of both) side(z + t * 3.59, 1.87, 0.13, 1.54, metal, -0.398, 0.08);
      }
    }
    if (engine) {
      // Access panels, cab ladder, rain lip, handrails and lower skirting.
      side(cap - 5, 12.62, 7.65, 0.17, metal, 0.045, 0.15);
      side(cap - 10.4, 8.92, 3.18, 9.42, shadow, 0.017);
      side(cap - 10.4, 8.92, 2.96, 9.16, body, 0.039);
      side(cap - 10.4, 10.54, 2.23, 3.07, recess, 0.055);
      for (const z of [cap - 12.01, cap - 8.78])
        rod([s * (w - 0.01), 2.83, z], [s * (w - 0.01), 8.89, z], 0.055, rim);
      for (let i = 0; i < 5; i++) side(cap - 10.4, 1.18 + i * 0.61, 3.18, 0.16, metal, -0.17, 0.29);
      side(-3, 2.67, half * 0.78, 0.78, shadow, -0.36, 0.22);
      for (let i = 0; i < 5; i++) side(-12 + i * 5, 2.19, 0.24, 1.15, rubber, -0.31, 0.23);
      for (let i = 0; i < 6; i++) side(cap - 15 - i * 8.23, 4.13, 7.76, 0.14, metal, 0.039);
      side(cap - 5, 10.65, 6.97, 3.3, recess, 0.02);
      for (const z of [cap - 3.38, cap - 6.62]) side(z, 10.64, 2.95, 2.8, 0x486072, 0.05);
      for (let k = 0; k < 6; k++) {
        const z = cap - 15 - k * 8.24;
        side(z, 10.32, 7.5, 4.85, recess, 0.02);
        for (let i = 0; i < 10; i++) side(z, 8.23 + i * 0.46, 7.47, 0.11, shadow, 0.054);
        side(z, 6.67, 7.54, 0.033, metal, 0.03);
      }
      roundel(s * (w - 0.03), 7.6, cap - 5, s);
      continue;
    }
    const positions = vintage
      ? [-cap + 7, 0, cap - 7]
      : coach
        ? [-cap + 5, cap - 5]
        : tram
          ? [-cap + 4, -8, 8, cap - 4]
          : [-cap + 7, -10, 10, cap - 7];
    const dw = coach ? 3.5 : highFloor ? 3.7 : 4.84;
    for (const z of positions) {
      const top = coach ? 11.7 : h - 1.38;
      if (highFloor) for (let i = 0; i < 3; i++) side(z, 1.19 + i * 0.47, dw - 0.18, 0.17, rim, -0.36, 0.52);
      side(z, (floor + top) / 2, dw, top - floor, recess, 0.02);
      for (const t of both) {
        const a = z + t * dw * 0.242;
        side(
          a,
          (floor + top) / 2,
          dw * 0.468,
          top - floor - 0.22,
          coach || fluted || highFloor ? metal : paint,
          0.039,
        );
        side(a, top - 2.3, dw * 0.357, 3.36, rubber, 0.063);
        side(a, top - 2.3, dw * 0.31, 3.11, 0x557485, 0.081, 0.027, 0, 0.16);
        side(a, top + 0.26, 0.34, 0.19, amber, 0.04);
        side(a - t * dw * 0.192, floor + 1.57, 0.056, 2.16, shadow, 0.06);
        side(a, top - 4.31, dw * 0.397, 0.091, metal, 0.063);
        side(a, floor + 0.29, dw * 0.39, 0.11, shadow, 0.06);
        for (const edge of both) side(a + edge * dw * 0.17, top - 2.28, 0.038, 3.24, metal, 0.085);
      }
      side(z, floor + 0.09, dw, 0.13, rim, 0.063);
    }
    const bounds = [-cap + 0.88, ...positions, cap - 0.88];
    for (let i = 1; i < bounds.length; i++) {
      const lo = bounds[i - 1] + (i > 1 ? dw / 2 + 0.44 : 0),
        hi = bounds[i] - (i < bounds.length - 1 ? dw / 2 + 0.44 : 0);
      if (hi - lo < 2.1 || (tram && i === 3)) continue;
      const count = Math.max(1, Math.round((hi - lo) / (coach ? 5.5 : 5)));
      const span = (hi - lo) / count;
      for (let j = 0; j < count; j++) {
        const z = lo + (j + 0.5) * span;
        for (const y of coach ? [6.21, 11.62] : [h - 3.6]) {
          const height = coach ? 2.58 : 3.66;
          side(z, y, span - 0.22, height, rubber, 0.015, 0.093, 0.046);
          side(z, y, span - 0.52, height - 0.33, 0x516c7e, 0.065, 0.042, 0.02, 0.13);
          side(z, y + 0.65, span - 0.44, 0.075, shadow, 0.089);
        }
      }
    }
    if (tram) {
      atJoint(true);
      if (s === 1) {
        box(0, 5.89, 0, w * 2 - 0.01, 9.19, 7.97, rubber, 0.14);
        box(0, 1.79, 0, w * 1.55, 1.94, 8.12, rubber, 0.16);
        for (const z of [-2.68, 2.68]) {
          const axle = 1.32 + railHead;
          disc(0, axle, z, 0.29, w * 1.8, shadow);
          for (const t of both) {
            disc(t * railCenter, axle, z, 1.32, 0.56, shadow);
            disc(t * (w - 0.64), axle, z, 0.54, 0.39, metal);
            disc(t * (w - 0.42), axle, z, 0.36, 0.09, shadow);
          }
        }
        for (let i = -8; i <= 8; i++)
          box(0, 5.95, i * 0.49, w * 2 + 0.025, 8.97, 0.3, i % 2 ? rubber : shadow, 0.126);
        if (lowFloor) for (const t of both) box(0, 5.92, t * 3.09, w * 2 + 0.09, 8.88, 1.58, metal, 0.11);
      }
      rod([s * 1.67, h + 0.45, -5], [s * 1.67, h + 3.21, 1], 0.103, rubber);
      rod([s * 1.67, h + 3.21, 1], [s * 1.67, h + 5.88, -3.34], 0.089, rubber);
      atJoint(false);
    }
    roundel(s * (w - 0.025), tram ? 3.22 : coach ? 8.93 : 5.29, coach ? 0 : half * 0.5, s);
  }
  if (tram) {
    atJoint(true);
    rod([-3.57, h + 5.88, -3.34], [3.57, h + 5.88, -3.34], 0.1, metal);
    box(0, h + 0.47, -4.4, 4.25, 0.43, 4.8, shadow, 0.15);
    for (const t of both) box(t * 1.66, h + 0.65, -5, 0.37, 0.61, 0.76, rubber);
  }
  if (engine) {
    box(0, h + 0.58, 2, 6.78, 0.76, 10, shadow, 0.24);
    for (let i = 0; i < 9; i++) box(0, h + 0.96, -2 + i, 6.41, 0.13, 0.19, metal);
    for (const t of both) disc(t * 1.24, h + 0.75, 10, 0.87, 1.43, rubber, "y");
  }
  const geometry = finish(),
    p = geometry.attributes.position;
  // Sweep the windscreen back and pinch the leading corners. Use the same
  // deformation on the wipers, lights and glazing so they follow the cab.
  const reach = engine ? 8 : tram ? 4 : 3;
  for (let i = 0; i < p.count; i++) {
    const z = p.getZ(i),
      y = p.getY(i),
      x = p.getX(i),
      dir = Math.sign(z);
    if (!cab(dir) || (engine && y < 2.75) || Math.abs(z) < half - reach) continue;
    const f = 1 - (half - Math.abs(z)) / reach;
    const slope =
      Math.max(0, y - (engine ? 7 : tram ? 4 : 6)) *
      (engine ? 0.35 : highFloor ? 0.06 : tram ? 0.23 : vintage ? 0.01 : 0.09);

    p.setXYZ(i, x * (1 - f * (engine ? 0.105 : tram ? 0.087 : 0.046)), y, z - dir * f * slope);
  }
  if (tram && articulated) return split(geometry);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}

// Keep the boards separate from the shared body. Use the route direction only
// where all loaded patterns agree. It isn't a claim about the trip's last stop.
export function destinationBoard(text) {
  const canvas = document.createElement("canvas"),
    ctx = canvas.getContext("2d");
  canvas.width = 768;
  canvas.height = 96;
  ctx.fillStyle = "#090f12";
  ctx.fillRect?.(0, 0, 768, 96);
  ctx.font = text.length <= 3 ? "bold 86px monospace" : "bold 74px monospace";
  ctx.fillStyle = "#ffb63b";
  ctx.textAlign = "center";
  if (text.length <= 3) {
    ctx.save?.();
    ctx.translate?.(384, 0);
    ctx.scale?.(2.35, 1);
    ctx.fillText(text, ctx.translate ? 0 : 384, 79, 310);
    ctx.restore?.();
  } else ctx.fillText(text, 384, 74, 734);
  ctx.fillStyle = "rgba(10,12,12,.37)";
  for (let x = 0; x < 768; x += 6) ctx.fillRect?.(x, 0, 1.3, 96);
  for (let y = 0; y < 96; y += 6) ctx.fillRect?.(0, y, 768, 1.3);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  return new T.MeshBasicMaterial({ map });
}
