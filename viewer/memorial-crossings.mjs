import * as T from "three";
import { bikePath } from "./memorial-paths.mjs";
import { sample } from "./memorial-course.mjs";

// Labels identify the junctions, not a survey of the sign inventory. Stations
// follow the connected Cambridge centerlines. This is a closed-course signal
// arrangement. The westbound lights stay green throughout a run.
const junctions = [
  [1760, "Wadsworth St", 22],
  [2712, "Ames St", 19, false],
  [5530, "Endicott St", 20],
  [7870, "Amesbury St", 17],
  [8558, "Vassar St", 19, false],
  [10775, "Magazine St", 18, false],
  [11833, "Pleasant St", 17],
  [12793, "River St", 18],
  [13820, "Western Ave", 17],
  [15670, "DeWolfe St", 19],
  [17135, "JFK St", 18],
  [18878, "Hawthorn St", 23],
];
function signTexture(label, style) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 112;
  const ctx = c.getContext("2d");
  ctx.fillStyle = style === "race" ? "#152f33" : "#00614d";
  ctx.fillRect(0, 0, 512, 112);
  ctx.lineWidth = 4;
  ctx.strokeStyle = "#fcfff3";
  ctx.strokeRect(5, 5, 502, 102);
  ctx.font = style === "race" ? "bold italic 65px Helvetica,Arial" : "600 64px Helvetica,Arial";
  ctx.fillStyle = style === "race" ? "#ffdb69" : "#f9fff6";
  ctx.textAlign = "center";
  ctx.fillText(label, 256, 78, 461);
  if (style === "race") {
    for (const x of [18, 422])
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 4; j++) {
          if ((i + j) % 2 === 0) ctx.fillRect(x + i * 18, 20 + j * 18, 18, 18);
        }
  }
  const map = new T.CanvasTexture(c);
  map.anisotropy = 8;
  map.colorSpace = T.SRGBColorSpace;
  return map;
}
export function addCrossings(scene) {
  const steel = 0x445356,
    silver = 0x9b9f9a,
    black = 0x20272b;
  const boxShape = new T.BoxGeometry(),
    signPlane = new T.PlaneGeometry();
  const bulbShape = new T.CylinderGeometry(1, 1, 1, 12).rotateX(Math.PI / 2);
  const poleShape = new T.CylinderGeometry(0.5, 0.59, 1, 9);
  const glow = new T.MeshBasicMaterial({ color: 0x48ffb1 });
  const paint = new T.MeshLambertMaterial();
  function frame(d, points) {
    const path = sample(d, 0, 8, points);
    const group = new T.Group();
    group.position.set(path.x, path.h, -path.y);
    group.rotation.y = -path.yaw;
    scene.add(group);
    const geometry = new Map();
    function place(g, x, h, z, w, l, b, c) {
      if (!geometry.has(g)) geometry.set(g, []);
      geometry.get(g).push([new T.Matrix4().makeScale(w, l, b).setPosition(x, h, z), new T.Color(c)]);
    }
    const box = (...v) => place(boxShape, ...v);
    function panel(text, x, h, z, w, type) {
      const m = new T.Mesh(signPlane, new T.MeshBasicMaterial({ map: signTexture(text, type) }));
      m.scale.set(w, (w * 112) / 512, 1);
      m.position.set(x, h, z);
      group.add(m);
      box(x, h, z - 0.095, w + 0.12, (w * 112) / 512 + 0.12, 0.16, steel);
    }
    function signal(x, h, z) {
      box(x, h, z, 1.9, 4.57, 0.58, black);
      box(x, h, z + 0.31, 1.65, 4.29, 0.09, 0xc69547);
      box(x, h, z + 0.4, 1.53, 4.14, 0.2, black);
      for (let i = -1; i <= 1; i++) {
        const y = h + i * 1.31;
        box(x, y + 0.54, z + 0.75, 1.15, 0.09, 0.84, black);
        place(bulbShape, x, y, z + 0.55, 0.56, 0.56, 0.13, 0x101914);
        if (i === -1) {
          const lens = new T.Mesh(bulbShape, glow);
          lens.scale.set(0.43, 0.43, 0.075);
          lens.position.set(x, y, z + 0.64);
          group.add(lens);
        } else place(bulbShape, x, y, z + 0.64, 0.43, 0.43, 0.055, i ? 0x622c22 : 0x62492a);
      }
    }
    function finish() {
      for (const [g, instances] of geometry) {
        const mesh = new T.InstancedMesh(g, paint, instances.length);
        instances.forEach(([m, c], i) => {
          mesh.setMatrixAt(i, m);
          mesh.setColorAt(i, c);
        });
        mesh.castShadow = mesh.receiveShadow = true;
        mesh.computeBoundingSphere();
        group.add(mesh);
      }
    }
    return { box, signal, panel, finish, pole: (...v) => place(poleShape, ...v) };
  }
  for (const [station, label, right, light = true] of junctions) {
    const { pole, box, panel, signal, finish } = frame(station + 57);
    const h = light ? 22 : 11;
    pole(right, h / 2, 0, 0.61, h, 0.61, steel);
    pole(right, 0.95, 0, 1.12, 1.9, 1.12, steel);
    pole(right, 2.05, 0, 0.88, 0.35, 0.88, silver);
    pole(right, h, 0, 0.74, 0.36, 0.74, silver);
    if (light) {
      box((right - 9) / 2, 20.2, 0, right + 10, 0.46, 0.47, steel);
      box((right - 7) / 2, 20.51, 0, right + 7, 0.14, 0.23, silver);
      for (const x of [-5.5, 5]) signal(x, 19.6, 0.38);
      signal(right, 11, 0.38);
      panel(label, right - 2, 20.45, 0.66, 9.45);
    } else panel(label, right, 10.5, 0.42, 8);
    finish();
  }
  for (const [station, title] of [
    [102, "START"],
    [21248, "FINISH"],
  ]) {
    const { box, panel, pole, finish } = frame(station);
    const opening = station === 102;
    if (!opening) {
      for (const x of [-16, 16]) pole(x, 9, 0, 0.43, 18, 0.43, steel);
      box(0, 17, 0, 32, 0.4, 0.4, steel);
    }
    panel(title, 0, opening ? 18 : 17, 1.35, opening ? 12 : 16, "race");
    for (let i = -24; i < 24; i++)
      for (let j = 0; j < 3; j++)
        box((i + 0.5) * 0.51, 0.1, j * 0.53, 0.51, 0.025, 0.53, (i + j) % 2 ? 0xe6e3cf : 0x2b3237);
    finish();
  }
  // Compact start and finish flags follow the bike alignment. Keep the
  // posts outside the ride envelope, including maximum lateral steering.
  for (const [station, label] of [
    [28, "START"],
    [21266, "FINISH"],
  ]) {
    const { box, panel, pole, finish } = frame(station, bikePath);
    for (const x of [-4.15, 4.15]) pole(x, 5.4, 0, 0.16, 10.8, 0.16, steel);
    box(0, 10.6, 0, 8.6, 0.18, 0.2, steel);
    panel(label, 0, 10.42, 0.16, 6.1, "race");
    for (let i = -8; i < 8; i++)
      for (let j = 0; j < 2; j++)
        box((i + 0.5) * 0.45, 0.033, j * 0.45, 0.45, 0.024, 0.45, (i + j) % 2 ? 0x252828 : 0xf2ecd8);
    finish();
  }
  // The two crossings above the route get individual fascia rather than
  // painting their lanes and pedestrian crossings on the surface below.
  const { panel, finish } = frame(4291);
  panel("Massachusetts Ave", 0, 12.55, 1.5, 11.8);
  finish();
}
