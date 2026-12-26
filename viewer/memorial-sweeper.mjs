// A fictional compact Cambridge Public Works sweeper, in survey feet.
// Kept shorter than the low clearance at the Harvard Bridge approach.
import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

function markings() {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 512;
  const a = c.getContext("2d");
  a.fillStyle = "#123959";
  a.fillRect(0, 0, 1024, 512);
  a.textAlign = "center";
  a.fillStyle = "#fff9dc";
  a.font = "bold 135px Helvetica, sans-serif";
  a.fillText("CAMBRIDGE", 512, 157, 933);
  a.font = "bold 66px Helvetica, sans-serif";
  a.fillStyle = "#afe2ef";
  a.fillText("P U B L I C   W O R K S", 512, 252);
  a.fillStyle = "#ffdf56";
  a.fillRect(0, 298, 1024, 214);
  a.fillStyle = "#ed4123";
  for (let x = -2; x < 4; x++)
    for (const sign of [-1, 1]) {
      a.beginPath();
      for (const [u, v] of [
        [0, 298],
        [90, 298],
        [304, 512],
        [214, 512],
      ])
        a.lineTo(512 + sign * (x * 180 + u), v);
      a.fill();
    }
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  return new T.MeshStandardMaterial({ map });
}
export function makeSweeper() {
  const body = new T.Group(),
    wheels = [],
    brushes = [];
  const navy = 0x15374a,
    blue = 0x14669c,
    cream = 0xfaf6e9,
    rubber = 0x20252a,
    steel = 0x91a4ac,
    amber = 0xffa21d,
    glass = 0x203e4e;
  const paint = new T.MeshStandardMaterial({ vertexColors: true, metalness: 0.14, roughness: 0.52 });
  function parts(parent) {
    const geos = [];
    function piece(g, color, x, y, z, rx = 0, ry = 0, rz = 0) {
      if (g.index) g = g.toNonIndexed();
      g.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x, y, z);
      const tint = new T.Color(color),
        colors = new Float32Array(3 * g.attributes.position.count);
      for (let j = 0; j < colors.length; j += 3) tint.toArray(colors, j);
      g.setAttribute("color", new T.BufferAttribute(colors, 3));
      geos.push(g);
    }
    const box = (x, y, z, w, h, d, color, r = 0, rx = 0, ry = 0, rz = 0) =>
      piece(
        r ? new RoundedBoxGeometry(w, h, d, 2, r) : new T.BoxGeometry(w, h, d),
        color,
        x,
        y,
        z,
        rx,
        ry,
        rz,
      );
    const can = (x, y, z, r, h, color, rx = 0, rz = 0, r2 = r) =>
      piece(new T.CylinderGeometry(r, r2, h, 24), color, x, y, z, rx, 0, rz);
    function finish() {
      const mesh = new T.Mesh(mergeGeometries(geos), paint);
      mesh.castShadow = mesh.receiveShadow = true;
      parent.add(mesh);
    }
    return { box, can, finish };
  }
  const { box, can, finish } = parts(body);
  box(0, 1.64, 0, 5.3, 1.22, 12.55, navy, 0.2);
  box(0, 2.98, 0.4, 5.95, 1.43, 12.2, blue, 0.19);
  // Panoramic cab, sloped glazing, sun visor and amber light bar.
  box(0, 4.75, -4.02, 5.74, 4.67, 4.1, cream, 0.38);
  box(0, 5.37, -4.3, 5.82, 3.49, 3.82, glass, 0.25);
  box(0, 5.45, -6.1, 5.27, 3.33, 0.18, 0x405f70, 0.07, -0.093);
  box(0, 7.26, -4.3, 6.14, 0.43, 4.6, cream, 0.2);
  box(0, 7.55, -4.2, 4.15, 0.18, 0.74, navy, 0.09);
  box(0, 2.13, -6.15, 5.79, 0.73, 0.62, rubber, 0.14);
  box(0, 2.99, -6.04, 3.18, 0.83, 0.21, navy);
  for (let j = 0; j < 5; j++) box(0, 2.7 + 0.14 * j, -6.162, 3.02, 0.05, 0.03, steel);
  // Rear hopper, rolled rim, hydraulic pivots, tailgate, and service vents.
  box(0, 4.61, 2.19, 6.03, 4.32, 8.03, cream, 0.34);
  box(0, 6.76, 2.01, 6.15, 0.43, 8.36, blue, 0.16);
  box(0, 7.03, 1.4, 5.34, 0.32, 5.81, steel, 0.15);
  box(0, 7.21, 1.4, 4.93, 0.11, 5.36, navy, 0.045);
  for (let j = 0; j < 15; j++) box(0, 7.29, -1.08 + j * 0.355, 4.96, 0.08, 0.105, steel);
  box(0, 4.72, 6.16, 5.56, 3.94, 0.66, blue, 0.28);
  box(0, 1.48, 6.46, 6.24, 0.58, 0.43, rubber, 0.11);
  box(0, 1.52, 6.71, 2, 0.3, 0.06, steel);
  const label = markings();
  const beacon = new T.MeshStandardMaterial({ color: amber, emissive: 0xff7800 });
  const stop = new T.MeshStandardMaterial({ color: 0xb20e0d, emissive: 0xd3180e });
  function lens(x, y, z, w, h, d, material) {
    const m = new T.Mesh(new RoundedBoxGeometry(w, h, d, 2, 0.08), material);
    m.position.set(x, y, z);
    body.add(m);
  }
  function decal(x, y, z, yaw, w) {
    const m = new T.Mesh(new T.PlaneGeometry(w, w / 2), label);
    m.rotation.y = yaw;
    m.position.set(x, y, z);
    body.add(m);
  }
  decal(0, 4.72, 6.502, 0, 4.78);
  for (const s of [-1, 1]) {
    decal(s * 3.025, 4.91, 2.54, (s * Math.PI) / 2, 5.58);
    box(s * 2.92, 5.35, -3.07, 0.13, 3.68, 0.13, cream);
    box(s * 3.15, 6.12, -5.79, 0.96, 0.11, 0.11, navy);
    box(s * 3.59, 5.6, -5.8, 0.24, 1.13, 0.49, rubber, 0.09);
    box(s * 3.03, 3.23, 2.1, 0.08, 0.32, 7.85, blue);
    box(s * 2.77, 4.54, 6.42, 0.21, 3.94, 0.28, steel, 0.07);
    box(s * 2.49, 6.53, 6.34, 0.61, 0.32, 0.44, navy, 0.08);
    box(s * 2.22, 2.23, 6.59, 1.55, 0.67, 0.27, navy, 0.09);
    lens(s * 1.91, 2.23, 6.75, 0.73, 0.42, 0.09, stop);
    lens(s * 2.64, 2.23, 6.75, 0.48, 0.42, 0.09, beacon);
    lens(s * 1.35, 7.8, -4.22, 1.23, 0.37, 0.65, beacon);
    lens(s * 2.1, 6.81, 6.24, 0.78, 0.28, 0.39, beacon);
    box(s * 2.27, 2.87, -6.11, 1, 0.56, 0.23, 0xffffd2, 0.085);
    for (const z of [-3.8, 4.24]) {
      const w = new T.Group();
      body.add(w);
      wheels.push(w);
      w.position.set(s * 2.66, 1.23, z);
      const p = parts(w);
      p.can(0, 0, 0, 1.23, 1.08, rubber, 0, Math.PI / 2);
      p.can(s * 0.56, 0, 0, 0.84, 0.13, steel, 0, Math.PI / 2);
      p.can(s * 0.64, 0, 0, 0.54, 0.12, navy, 0, Math.PI / 2);
      for (let n = 0; n < 7; n++)
        p.can(
          s * 0.72,
          0.36 * Math.cos(n * 0.898),
          0.36 * Math.sin(n * 0.898),
          0.078,
          0.09,
          steel,
          0,
          Math.PI / 2,
        );
      p.finish();
    }
    // Rotary gutter brooms and their articulated arms.
    const broom = new T.Group();
    broom.position.set(s * 3.46, 0, -0.49);
    body.add(broom);
    brushes.push(broom);
    box(s * 2.93, 1.31, -0.49, 1.53, 0.29, 0.36, amber, 0, 0, 0, -s * 0.27);
    can(s * 3.46, 1, -0.49, 0.23, 0.53, steel);
    const p = parts(broom);
    p.can(0, 0.71, 0, 1.14, 0.19, amber);
    p.can(0, 0.53, 0, 1.21, 0.17, rubber);
    for (let i = 0; i < 54; i++) {
      const t = (i * Math.PI) / 27;
      p.box(
        1.19 * Math.sin(t),
        0.255,
        1.19 * Math.cos(t),
        0.116,
        0.61,
        0.24,
        i % 9 === 0 ? 0xcdb169 : 0x363338,
        0,
        -0.52,
        t,
      );
    }
    p.finish();
  }
  finish();
  return {
    body,
    animate(d, t, braking) {
      wheels.forEach((w) => (w.rotation.x = -d / 1.23));
      brushes.forEach((b, i) => (b.rotation.y = (i ? -1 : 1) * d * 0.27));
      beacon.emissiveIntensity = 0.38 + 0.95 * Math.max(0, Math.cos(t * 5));
      stop.emissiveIntensity = braking ? 1.8 : 0.25;
    },
  };
}
