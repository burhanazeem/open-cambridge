// Generic surface fittings, in survey feet. Only the source point, orientation
// and available plan length are measured. Do not infer service connections,
// traffic indications, sign legends or dimensions from the symbol geometry.
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const iron = 0x344345, steel = 0x889491, dark = 0x20292b;
const enamel = 0xc7442c, timber = 0xa06b40, edge = 0xced4cd;
const halfPi = Math.PI / 2;

// Merge the colored parts of each symbol locally. This leaves one draw call
// per kind, one pickable instance per GIS record and no per-feature materials.
function geometryFor(kind) {
  const parts = [];
  function put(g, color, x, h, z, rx = 0, rz = 0) {
    const rgb = new T.Color(color);
    const colors = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < colors.length; i += 3) rgb.toArray(colors, i);
    g.setAttribute("color", new T.BufferAttribute(colors, 3));
    if (rx) g.rotateX(rx);
    if (rz) g.rotateZ(rz);
    parts.push(g.translate(x, h, z));
  }
  function box(color, x, h, z, width, height, depth, tilt = 0) {
    put(new T.BoxGeometry(width, height, depth), color, x, h, z, tilt);
  }
  function post(color, x, z, bottom, top, radius, topRadius = radius, sides = 10) {
    put(new T.CylinderGeometry(topRadius, radius, top - bottom, sides),
      color, x, (bottom + top) / 2, z);
  }
  function disk(color, x, h, z, radius, length, alongX = false) {
    put(new T.CylinderGeometry(radius, radius, length, 10),
      color, x, h, z, alongX ? 0 : halfPi, alongX ? halfPi : 0);
  }
  function standard(top, radius) {
    post(iron, 0, 0, 0, 0.52, radius * 2.05);
    post(iron, 0, 0, 0.5, 1.08, radius * 1.68, radius * 1.14);
    post(iron, 0, 0, 1.08, top, radius, radius * 0.79);
    post(steel, 0, 0, 1.08, 1.15, radius * 1.29);
  }
  switch (kind) {
    case "hydrant":
      post(iron, 0, 0, 0, 0.62, 0.52);
      post(enamel, 0, 0, 0.62, 2.62, 0.39);
      for (const h of [0.72, 2.48]) post(enamel, 0, 0, h, h + 0.12, 0.46);
      post(enamel, 0, 0, 2.6, 2.83, 0.435, 0.28);
      post(iron, 0, 0, 2.83, 3.01, 0.13, 0.13, 6);
      disk(enamel, 0, 1.9, 0, 0.21, 1.18, true);
      for (const k of [-1, 1]) {
        disk(iron, 0.62 * k, 1.9, 0, 0.235, 0.13, true);
        box(steel, 0.71 * k, 1.9, 0, 0.08, 0.13, 0.13);
      }
      disk(enamel, 0, 1.59, 0.41, 0.255, 0.36);
      disk(iron, 0, 1.59, 0.63, 0.285, 0.14);
      box(steel, 0, 1.59, 0.73, 0.16, 0.16, 0.08);
      break;
    case "inlet":
      // Road surface is at 0. Leave the slots dark between raised iron ribs.
      box(iron, 0, 0.002, 0, 2.5, 0.056, 1.96);
      box(0x141b1b, 0, 0.031, 0, 2.27, 0.014, 1.71);
      for (let i = -5; i <= 5; i++) box(iron, i * 0.202, 0.047, 0, 0.083, 0.032, 1.8);
      box(iron, 0, 0.049, 0, 2.4, 0.037, 0.12);
      break;
    case "ramp": {
      // A tactile marker above Walk's 0.39 ft sidewalk and 0.415 ft curb.
      // The point record alone cannot define an actual grading profile.
      box(0xb4822d, 0, 0.402, 0, 4, 0.058, 2);
      for (const x of [-0.99, 0.99]) box(0xe4a636, x, 0.437, 0, 1.964, 0.016, 1.96);
      // Low relief cut from a six-triangle fan. The panel hides the bottom.
      const stud = new T.CircleGeometry(0.055, 6).rotateX(-halfPi);
      stud.attributes.position.setY(0, 0.024);
      stud.computeVertexNormals();
      for (let i = 0; i < 16; i++) {
        for (let j = 0; j < 8; j++) {
          put(stud.clone(), 0xf3bf50, (i - 7.5) / 4, 0.445, (j - 3.5) / 4);
        }
      }
      stud.dispose();
      break;
    }
    case "pole":
      post(0x625247, 0, 0, 0, 31, 0.52, 0.29);
      for (const h of [5.5, 24.5, 28.4]) {
        const radius = 0.54 - h * 0.007;
        post(steel, 0, 0, h, h + 0.105, radius);
      }
      break;
    case "signal":
      standard(13.8, 0.18);
      box(iron, 0, 11.45, 0.59, 1.34, 3.63, 0.81);
      box(dark, 0, 11.45, 1, 1.54, 3.84, 0.08);
      // All lenses are unlit. The data supplies no live signal state.
      for (const h of [10.31, 11.45, 12.59]) {
        disk(0x445254, 0, h, 1.055, 0.464, 0.074);
        disk(0x182729, 0, h, 1.105, 0.397, 0.046);
        box(iron, 0, h + 0.458, 1.32, 1.025, 0.064, 0.63, 0.095);
      }
      break;
    case "bench":
      for (const x of [-2.25, 2.25]) {
        for (const z of [-0.52, 0.52]) post(iron, x, z, 0, 1.8, 0.092);
        box(iron, x, 1.67, 0, 0.135, 0.22, 1.58);
        box(iron, x, 2.34, -0.68, 0.14, 1.96, 0.14, -0.14);
        post(iron, x, 0.52, 1.82, 2.48, 0.066);
        box(iron, x, 2.5, 0, 0.154, 0.11, 1.26);
      }
      for (let i = 0; i < 5; i++) box(timber, 0, 1.845, (i - 2) * 0.31, 6, 0.14, 0.27);
      for (let i = 0; i < 3; i++) box(timber, 0, 2.39 + i * 0.355, -0.58 - i * 0.05,
        6, 0.306, 0.115, -0.14);
      break;
    case "bin":
      post(iron, 0, 0, 0, 0.59, 0.86);
      post(0x304e46, 0, 0, 0.58, 3.19, 0.82, 0.89, 16);
      for (const h of [0.7, 2.98]) post(iron, 0, 0, h, h + 0.1, 0.926);
      post(iron, 0, 0, 3.14, 3.36, 0.93, 0.71, 16);
      post(0x171e1d, 0, 0, 3.355, 3.373, 0.53);
      break;
    case "shelter":
      for (const x of [-5.25, 5.25]) {
        for (const z of [-1.74, 1.45]) box(iron, x, 4.38, z, 0.18, 8.76, 0.18);
        box(steel, x, 3.33, -0.14, 0.1, 0.108, 3.26);
      }
      box(iron, 0, 8.78, 0, 11.95, 0.31, 4.81);
      box(0x7e999b, 0, 8.986, 0, 11.69, 0.12, 4.58);
      for (const h of [1.04, 3.33, 8.45]) box(iron, 0, h, -1.74, 10.45, 0.14, 0.133);
      box(iron, 0, 4.42, -1.74, 0.15, 8.84, 0.14);
      for (const x of [-3, 3]) post(iron, x, -0.87, 0, 1.8, 0.113);
      for (const z of [-1.29, -0.87, -0.45]) box(steel, 0, 1.87, z, 7.72, 0.16, 0.37);
      break;
    case "extraLight":
      standard(20.8, 0.172);
      post(iron, 0, 0, 20.8, 21.23, 0.21, 0.12);
      box(iron, 1.53, 20.68, 0, 3.15, 0.154, 0.16);
      box(iron, 3.36, 20.69, 0, 1.94, 0.37, 1.14);
      box(0xece2bd, 3.38, 20.46, 0, 1.55, 0.15, 0.91);
      break;
    case "overheadSign":
      for (const x of [-5.58, 5.58]) post(steel, x, 0, 0, 20.8, 0.217);
      for (const h of [18.1, 20.46]) box(steel, 0, h, 0, 12, 0.21, 0.275);
      box(0xaebcb9, 0, 19.28, 0.19, 9.83, 3.84, 0.135);
      break;
    case "sign":
      post(steel, 0, 0, 0, 9.33, 0.084, 0.084, 8);
      box(iron, 0, 8.36, 0.1, 1.72, 2.31, 0.095);
      box(edge, 0, 8.36, 0.16, 1.62, 2.21, 0.035);
      for (const h of [7.54, 9.16]) disk(steel, 0, h, 0.182, 0.037, 0.032);
      break;
    case "meter":
      standard(3.52, 0.118);
      box(iron, 0, 3.99, 0, 0.78, 1.085, 0.565);
      disk(iron, 0, 4.49, 0, 0.39, 0.565);
      box(0x87a79c, 0, 4.38, 0.295, 0.53, 0.304, 0.043);
      box(steel, 0, 3.88, 0.309, 0.362, 0.164, 0.059);
      box(dark, 0, 3.88, 0.349, 0.222, 0.047, 0.024);
      break;
    default:
      return null;
  }
  const geometry = mergeGeometries(parts);
  for (const g of parts) g.dispose();
  return geometry;
}

const spans = new Map([
  ["inlet", 2.5], ["ramp", 4], ["bench", 6], ["shelter", 12], ["overheadSign", 12],
]);

export function cityFixtures(features) {
  const batches = new Map(), meshes = [];
  for (const item of features) {
    if (!item || !Number.isFinite(item.x) || !Number.isFinite(item.y)) continue;
    if (!batches.has(item.kind)) batches.set(item.kind, []);
    batches.get(item.kind).push(item);
  }
  const matrix = new T.Matrix4(), scale = new T.Vector3();
  for (const [kind, items] of batches) {
    const geometry = geometryFor(kind);
    if (!geometry) continue;
    const mesh = new T.InstancedMesh(geometry, new T.MeshLambertMaterial({ vertexColors: true }), items.length);
    mesh.name = "Cambridge fixtures • " + kind;
    mesh.userData.items = items;
    const span = spans.get(kind);
    for (const [i, item] of items.entries()) {
      const { x, y, angle = 0, length = 0 } = item;
      const width = span && Number.isFinite(length) && length > 0 ? length / span : 1;
      matrix.makeRotationY(Number.isFinite(angle) ? angle : 0);
      matrix.scale(scale.set(width, 1, 1)).setPosition(x, 0, -y);
      mesh.setMatrixAt(i, matrix);
    }
    meshes.push(mesh);
  }
  return meshes;
}
