import * as T from "three";
import { panels } from "./river-signs.js";

const iron = 0x334448,
  metal = 0x9ea7a3,
  bright = 0xcbd2ce,
  graphite = 0x242d2e;
const upright = new T.Vector3(0, 1, 0);
const P = (x, z, h) => new T.Vector3(x, h, z);
const yaw = (a) => new T.Quaternion().setFromAxisAngle(upright, a);

// High-level objects are in local station coordinates. All repeated hardware
// is batched by shape to keep draw calls independent of the number of posts.
export function riverHardware(ground, grid, c, s, ramps, deckHeight, anchorU, anchorV) {
  const group = new T.Group(),
    signs = panels();
  group.name = "River Street • 2022 design study";
  const [x, y] = grid(0, 0);
  group.position.set(x, 0, -y);
  group.rotation.y = Math.atan2(s, c);
  const parts = { box: [], pipe: [], round: [], dot: [], lens: [] };
  function add(kind, p, q, w, h, d, col) {
    const matrix = new T.Matrix4().compose(p, q, new T.Vector3(w, h, d));
    parts[kind].push([matrix, col]);
  }
  const box = (x, z, h, w, d, height, col, angle = 0) =>
    add("box", P(x, z, h), yaw(angle), w, height, d, col);
  const tube = (x, z, a, b, r, col) => add("pipe", P(x, z, (a + b) / 2), yaw(0), r, b - a, r, col);
  function rod(p, q, w, col) {
    const delta = q.clone().sub(p),
      len = delta.length();
    add(
      "pipe",
      p.clone().lerp(q, 0.5),
      new T.Quaternion().setFromUnitVectors(upright, delta.normalize()),
      w,
      len,
      w,
      col,
    );
  }
  const ball = (x, z, h, w, d, t, col, kind = "round") => add(kind, P(x, z, h), yaw(0), w, t, d, col);

  function post(x, z, top, rad = 0.075) {
    tube(x, z, 0, top, rad, metal);
    tube(x, z, 0.38, 0.53, rad * 2.45, iron);
    tube(x, z, 0.53, 0.6, rad * 1.7, bright);
    tube(x, z, top, top + 0.04, rad * 1.1, iron);
  }
  // Blades reference D3-11 to D3-14. Secondary signs share the mounting
  // pole where the schedule groups them. Orientations are approximate.
  function sign(code, x, z, h, angle, w, d, both = false) {
    const cs = Math.cos(angle),
      sn = Math.sin(angle);
    const face = (name, offset, rot) => signs.face(name, x - cs * offset, z - sn * offset, h, rot, w, d);
    face(code, 0.134, angle);
    if (both) face(code, -0.134, angle + Math.PI);
    else if (!["cross", "stop"].includes(code)) face("aluminum", 0.108, angle + Math.PI);
    else {
      face("stopBack", 0.108, angle + Math.PI);
      // Octagonal backs follow the silhouettes of their front.
      const sides = code === "stop" ? 8 : 4,
        r = code === "stop" ? 0.505 : 0.486;
      for (let i = 0; i < sides; i++) {
        const theta = ((i + (sides === 8 ? 0.5 : 0)) * Math.PI * 2) / sides;
        const a = w * r * Math.cos(theta),
          b = d * r * Math.sin(theta);
        rod(
          P(x - 0.109 * cs - a * sn, z - 0.109 * sn + a * cs, h + b),
          P(x - 0.109 * cs, z - 0.109 * sn, h),
          0.03,
          metal,
        );
      }
    }
    for (const dh of [-d * 0.28, d * 0.28]) {
      tube(x, z, h + dh - 0.046, h + dh + 0.046, 0.107, iron);
      ball(x - 0.147 * cs, z - 0.147 * sn, h + dh, 0.025, 0.025, 0.025, metal);
    }
  }
  function blades(x, z, name, angle, control) {
    post(x, z, 11.6, 0.096);
    sign("River", x, z, 11.15, Math.PI / 2, 2.5, 0.75, true);
    sign(name, x, z, 10.29, angle, 2.5, 0.75, true);
    sign("oneWay", x, z, 9, Math.PI / 2, 3, 1);
    sign("oneLeft", x, z, 9, -Math.PI / 2, 3, 1);
    if (control) sign(control, x, z, 7, Math.PI / 2, 2.6, 2.6);
  }
  blades(111, -16.4, "Kinnaird", 0.13, "stop");
  blades(326, 12.35, "Cottage", -0.19, null);
  blades(416, -15.1, "Pleasant", 0.17, null);
  blades(574, 12.3, "William", -0.26, null);
  for (const [x, z, angle] of [
    [127, -28, Math.PI / 2],
    [325, 26, -Math.PI / 2],
    [569, 25, -Math.PI / 2],
  ]) {
    post(x, z, 8.5);
    sign("stop", x, z, 7.2, angle, 2.6, 2.6);
  }
  post(159, -28.2, 8.3);
  sign("noLeft", 159, -28.2, 7.2, Math.PI / 2, 2, 2);
  for (const [x, z, angle] of [
    [355, -15, -0.27],
    [290, 25, Math.PI * 0.65],
  ]) {
    post(x, z, 8.6);
    sign("enter", x, z, 7.25, angle, 2.5, 2.5);
  }
  function beacon(x, z, angle) {
    post(x, z, 12.65, 0.14);
    sign("cross", x, z, 9.44, angle, 3.58, 3.58, true);
    sign("pointer", x, z, 7.2, angle, 2, 1);
    box(x, z, 11.67, 0.5, 2.34, 0.53, graphite, -angle);
    for (const k of [-0.72, 0.72]) {
      const a = x - k * Math.sin(angle) - 0.27 * Math.cos(angle);
      const b = z + k * Math.cos(angle) - 0.27 * Math.sin(angle);
      box(a, b, 11.64, 0.054, 0.62, 0.29, 0xe59226, -angle);
      box(a, b, 11.85, 0.26, 0.72, 0.05, graphite, -angle);
    }
    box(x, z, 12.7, 1.2, 2.36, 0.12, metal, -angle);
    box(x, z, 12.79, 1.12, 2.25, 0.072, 0x273c56, -angle);
    box(x, z, 4.05, 0.48, 0.48, 0.94, iron);
    box(x, z, 4.2, 0.5, 0.5, 0.42, 0xe6b93a);
    ball(x - 0.26, z, 3.91, 0.07, 0.15, 0.15, bright);
  }
  for (const args of [
    [116, -12.6, 0],
    [132, 12.1, 0],
    [173, -13.1, Math.PI],
    [173, 12.1, Math.PI],
    [432, -14.8, 0],
    [431, 12.1, 0],
  ])
    beacon(...args);
  for (const [x, z] of [
    [48, -19],
    [204, -19.5],
    [262, -19.3],
    [345, -16],
    [517, -19.5],
    [560, -19.6],
  ]) {
    post(x, z, 9.9);
    sign("parking", x, z, 8.8, -0.32, 1.25, 2);
    sign("permit", x, z, 8.8, Math.PI - 0.32, 1.25, 2);
  }
  for (const [x, z, code, w, h] of [
    [52, 12.15, "yield", 2.5, 3],
    [369, 12.1, "yield", 2.5, 3],
    [469, 12, "limit", 2, 2.5],
    [496, -14, "lane", 3, 3],
    [225, 12.1, "busStop", 1.65, 2.6],
    [191, 12.1, "parking", 1.3, 2.1],
    [518, 12.1, "parking", 1.3, 2.1],
  ]) {
    post(x, z, 7.7 + h / 2);
    sign(code, x, z, 7.64, z < 0 ? -0.18 : 0.12, w, h);
  }

  // Street light points from INFRA_StreetLights rows 329, 331, 332, 3999,
  // 4700. South poles shift to the verge at +12.1 to clear the new track.
  // Mountings and arm curves are illustrative, heads also drive rain.
  for (const [x, z] of [
    [448.06, -19.76],
    [342.41, 12.1],
    [227.57, -19.37],
    [578, 12.1],
    [106.21, 12.1],
  ]) {
    const dir = z < 0 ? 1 : -1;
    tube(x, z, 0, 0.55, 0.61, 0xb8b4aa);
    tube(x, z, 0.55, 0.73, 0.45, iron);
    for (const a of [-0.28, 0.28])
      for (const b of [-0.28, 0.28]) tube(x + a, z + b, 0.71, 0.81, 0.056, bright);
    tube(x, z, 0.7, 1.86, 0.306, iron);
    tube(x, z, 1.86, 23.45, 0.167, 0x445958);
    for (const h of [1.72, 1.9, 3.2, 20.7, 21.32, 22.9, 23.4])
      tube(x, z, h, h + 0.08, h < 2 ? 0.33 : 0.203, metal);
    box(x - 0.15, z, 2.95, 0.07, 0.21, 0.73, graphite);
    let prev = P(x, z, 21.1);
    for (const [d, h] of [
      [1.25, 22.32],
      [2.65, 23.05],
      [4.12, 23.37],
      [6.02, 23.37],
    ]) {
      const next = P(x, z + dir * d, h);
      rod(prev, next, 0.113, iron);
      prev = next;
    }
    rod(P(x, z, 22.98), P(x, z + dir * 3.86, 23.32), 0.06, metal);
    const head = z + dir * 6.35;
    ball(x, head, 23.37, 0.69, 1.48, 0.306, iron);
    ball(x, head, 23.2, 0.64, 1.42, 0.148, bright);
    ball(x, head, 23.105, 0.53, 1.1, 0.156, 0xfff0ca, "lens");
    const [a, b] = grid(x, head);
    ground.userData.lampHeads.push(P(a, -b, 22.92));
  }
  // Active GIS hydrants. Omit a point in the revised travel lane and
  // a fifth point outside the modeled corridor.
  for (const [x, z] of [
    [86.15, -19.82],
    [574.32, 37.33],
    [300.04, 50.96],
  ]) {
    const red = 0xc9452c;
    tube(x, z, 0.32, 0.65, 0.54, iron);
    tube(x, z, 0.6, 2.51, 0.39, red);
    for (const h of [0.82, 2.45]) tube(x, z, h, h + 0.11, 0.47, red);
    ball(x, z, 2.6, 0.456, 0.456, 0.33, red);
    tube(x, z, 2.84, 3.01, 0.127, iron);
    for (const u of [-1, 1]) {
      rod(P(x, z, 1.92), P(x + 0.55 * u, z, 1.92), 0.207, red);
      rod(P(x + 0.54 * u, z, 1.92), P(x + 0.66 * u, z, 1.92), 0.238, iron);
    }
    rod(P(x, z, 1.6), P(x, z + 0.52, 1.6), 0.29, red);
  }
  // Tree openings sit on the mapped tree centers. Timber mulch, joint
  // seams and the stone borders are decorative, not surveyed dimensions.
  for (const [x, z] of [
    [40.19, -19.21],
    [197.83, -17.82],
    [278.52, -19.73],
    [293.47, -19.58],
    [336.91, -19.67],
    [582.89, -19.09],
  ]) {
    box(x, z, 0.407, 5.4, 2.81, 0.042, 0x554134);
    for (const k of [-1, 1]) {
      box(x, z + 1.4 * k, 0.445, 5.58, 0.15, 0.107, 0x958977);
      box(x + k * 2.73, z, 0.445, 0.15, 2.81, 0.107, 0xa29585);
    }
    for (let i = 1; i < 32; i++) {
      const u = 2.4 * Math.sin(i * 27.2),
        v = 1.19 * Math.cos(i * 38.56);
      box(x + u, z + v, 0.435, 0.26, 0.064, 0.04, i % 3 === 0 ? 0x785f44 : 0x453629, i);
    }
  }
  // Raised truncated domes and contrasting warning panels. Sample each
  // panel at its own ramp elevation rather than burying it in the sidewalk.
  function warning(x, z, inland, sideways = false) {
    const at = (u, v) => (sideways ? [x + v * inland, z + u] : [x + u, z + inland * v]);
    // Blocks recenter after 155 ft. Keep studs in relief within at
    // least 100 ft of the eye and use simple ochre slabs farther away.
    const near = Math.hypot(x - anchorU, z - anchorV) < 265;
    for (let j = 0; j < 8; j++) {
      for (let i = 0; i < 5; i++) {
        const [a, b] = at(i - 2, 0.68 + j * 0.24);
        const h = deckHeight(a, b);
        box(a, b, h + 0.014, sideways ? 0.244 : 1.004, sideways ? 1.004 : 0.244, 0.037, 0xe1a237);
        if (!near) continue;
        for (const off of [-0.37, -0.125, 0.125, 0.37]) {
          const [u, v] = at(i - 2 + off, 0.68 + j * 0.24);
          add("dot", P(u, v, deckHeight(u, v) + 0.049), yaw(0), 0.068, 0.04, 0.068, 0xfac84a);
        }
      }
    }
  }
  for (const [x, , z, dir] of ramps) warning(x, z + 0.49 * dir, dir);
  for (const args of [
    [128.6, -23, -1],
    [157, -23, 1],
    [388, -21, -1],
    [413, -21, 1],
    [293, 21, -1],
    [322, 21, 1],
    [541.6, 22, -1],
    [568, 22, 1],
  ])
    warning(...args, true);
  for (const [x, z] of [
    [34.57, -16.52],
    [114.2, -10.55],
    [207.73, -14.98],
    [284.78, -10.21],
    [327.23, -10.45],
    [439.99, -10.19],
    [518.95, -16.2],
    [593.42, -16.3],
  ]) {
    box(x, z, 0.017, 2.77, 1.45, 0.038, graphite);
    for (let i = -6; i <= 6; i++) box(x + 0.205 * i, z, 0.047, 0.083, 1.31, 0.031, 0x666b66);
    for (const v of [-0.62, 0, 0.62]) box(x, z + v, 0.05, 2.72, 0.085, 0.034, iron);
  }
  for (const x of [261, 438, 581]) {
    signs.paint("BUS", x - 4.1, 5.5, 0.054, 8, 7);
    signs.paint("ONLY", x + 4.1, 5.5, 0.054, 8, 7);
  }
  for (const x of [503, 523]) signs.paint("right", x, 5.5, 0.045, 7, 9.5);
  for (const [x, h] of [
    [134, 0.49],
    [179, 0.49],
    [302, 0.07],
    [349, 0.49],
    [437, 0.49],
    [551, 0.07],
  ]) {
    signs.paint("bike", x, 15.7, h, 3.7, 5.6);
    signs.paint("arrow", x + 7, 15.7, h, 2.3, 5.1);
  }
  const shapes = {
    box: new T.BoxGeometry(),
    pipe: new T.CylinderGeometry(1, 1, 1, 10),
    round: new T.SphereGeometry(1, 8, 5),
    dot: new T.CylinderGeometry(0.73, 1, 1, 5, 1, false),
    lens: new T.SphereGeometry(1, 10, 6),
  };
  const steel = new T.MeshLambertMaterial(),
    glass = new T.MeshLambertMaterial({ emissive: 0x836538 });
  for (const [kind, items] of Object.entries(parts)) {
    if (!items.length) continue;
    const mesh = new T.InstancedMesh(shapes[kind], kind === "lens" ? glass : steel, items.length);
    items.forEach(([m, tint], i) => {
      mesh.setMatrixAt(i, m);
      mesh.setColorAt(i, new T.Color(tint));
    });
    mesh.name = "River • " + kind;
    mesh.castShadow = kind !== "dot";
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  signs.finish(group);
  return group;
}
