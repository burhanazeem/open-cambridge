// Draw an approved building from its permit drawings. Illustrated view only.
import * as T from "three";
import { permitShape } from "./permit-shape.mjs";
import { groundWalls, modelSite } from "./permit-ground.mjs";

const colors = { panel: "#dcdddb", cement: "#cfcfca", ascot: "#f3f1ea", dove: "#a3a5a5", charcoal: "#55565a",
  coping: "#3f4246", frame: "#25282c", door: "#5e6467", roof: "#b9b8b2", soffit: "#6d6963", screen: "#9b9fa1",
  sedum: "#7f9a68", boardwalk: "#8a6243", footing: "#a7a197", glass: "#5f7785", storefront: "#5f7785" };
function canvas(w, h, draw) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d"), w, h);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.anisotropy = 4;
  return map;
}
// One floor of panels. The two level joints meet the window heads and sills, as drawn.
// The upright joints are illustrative.
const panels = () => {
  const map = canvas(1024, 512, (c, w, h) => {
    c.fillStyle = "#fff";
    c.fillRect(0, 0, w, h);
    c.fillStyle = "#8d9092";
    const y = (feet) => h - (feet / 11) * h, joints = [0, 2.1, 4.9, 6.2, 8.7, 11.9, 13.2, 16, 18.6, 19.9, 22.4];
    for (const feet of [1.53, 8.41]) c.fillRect(0, y(feet) - 1.5, w, 3);
    joints.forEach((x, i) => {
      c.fillRect((x / 24) * w, y(8.41), 3, y(1.53) - y(8.41));
      if (i % 2) return;
      c.fillRect(((x + 1) / 24) * w, 0, 3, y(8.41));
      c.fillRect(((x + 1) / 24) * w, y(1.53), 3, h);
    });
  });
  map.repeat.set(1 / 24, 1 / 11);
  return map;
};
const boards = () => {
  const map = canvas(256, 256, (c, w, h) => {
    for (let i = 0; i < 8; i++) {
      c.fillStyle = `rgb(${[232, 246, 224, 255, 238, 228, 250, 236].slice(i, i + 1).flatMap((v) => [v, v, v])})`;
      c.fillRect((i * w) / 8, 0, w / 8, h);
      c.fillStyle = "#5d5148";
      c.fillRect((i * w) / 8, 0, 4, h);
    }
  });
  map.repeat.set(1 / 4, 1 / 4);
  return map;
};
const louvers = () => {
  const map = canvas(8, 64, (c, w, h) => {
    c.fillStyle = "#fff";
    c.fillRect(0, 0, w, h);
    c.fillStyle = "#777";
    c.fillRect(0, 0, w, 12);
  });
  map.repeat.set(1, 1.25);
  return map;
};
const lettering = (lines) => canvas(512, 384, (c, w, h) => {
  c.fillStyle = "#fff";
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.font = "600 178px Barlow, Arial, sans-serif";
  lines.forEach((line, i) => c.fillText(line, w / 2, ((i + 0.5) / lines.length) * h, w));
  c.fillRect(0, h / 2 - 5, w, 10);
});

// Siding, shingle and brick courses at their usual sizes. The drawings rarely give the exact course.
const courses = (feet, joint, brick) => {
  const map = canvas(256, 256, (c, w, h) => {
    c.fillStyle = "#fff";
    c.fillRect(0, 0, w, h);
    c.fillStyle = joint;
    for (let i = 0; i < 4; i++) {
      c.fillRect(0, (i * h) / 4, w, brick ? 7 : 9);
      if (brick) for (const x of [0, w / 2]) c.fillRect(x + (i % 2 ? w / 4 : 0), (i * h) / 4, 5, h / 4);
    }
  });
  map.repeat.set(1 / (brick || 4), 1 / (4 * feet));
  return map;
};
const balusters = () => {
  const map = canvas(64, 64, (c, w, h) => {
    c.fillStyle = "#fff";
    for (const x of [0, w / 2]) c.fillRect(x, 0, 11, h);
    c.fillRect(0, h - 5, w, 5);
  });
  map.repeat.set(1, 1 / 3);
  return map;
};
const patterns = { panel: panels, boards, louvers, clapboard: () => courses(0.5, "#a9abab"),
  shingle: () => courses(0.45, "#a3a19c", 1.4), brick: () => courses(0.22, "#c9c4bb", 1.33), railing: balusters };

const cache = new Map();
function material(finish, model, finishGlass) {
  const own = model.finishes?.[finish];
  if (own || finish === "railing") {
    const { color, pattern } = own || { color: "#2f3235", pattern: "railing" }, key = `${pattern} ${color}`;
    if (!cache.has(key)) {
      const made = new T.MeshLambertMaterial({ color, map: patterns[pattern]?.() || null });
      if (finish === "railing") Object.assign(made, { alphaTest: 0.5, side: T.DoubleSide });
      made.userData.shared = true;
      cache.set(key, made);
    }
    return cache.get(key);
  }
  const glazed = finish === "glass" || finish === "storefront";
  const key = finish === "sign" ? finish + model.id : finish + (glazed && finishGlass ? "-sky" : "");
  if (cache.has(key)) return cache.get(key);
  const map = finish === "panel" || finish === "cement" ? panels() : finish === "boardwalk" ? boards()
    : finish === "screen" ? louvers() : finish === "sign" ? lettering(model.sign.text) : null;
  const made = new T.MeshLambertMaterial({ color: colors[finish] || "#ffffff", map, transparent: finish === "sign" });
  if (glazed) finishGlass?.(made);
  made.userData.shared = true;
  cache.set(key, made);
  return made;
}

export function permitModel(model, finishGlass, terrain) {
  const group = new T.Group(), { east, north, turn } = model.placement;
  const parts = permitShape(model), { base, bottom } = modelSite(model, terrain);
  // Continue the walls down to sloping ground.
  const footing = { positions: [], uvs: [] };
  if (terrain?.enabled) for (const { a: [x, y], b: [u, v], top } of groundWalls(model)) {
    if (top <= bottom) continue;
    footing.positions.push(x, bottom, -y, u, bottom, -v, u, top, -v, x, bottom, -y, u, top, -v, x, top, -y);
    footing.uvs.push(...Array(12).fill(0));
  }
  if (footing.positions.length) parts.set("footing", footing);
  for (const [finish, { positions, uvs }] of parts) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(uvs, 2));
    g.computeVertexNormals();
    const mesh = new T.Mesh(g, material(finish, model, finishGlass));
    mesh.castShadow = mesh.receiveShadow = finish !== "sign";
    // A click opens the card for the footprint this building replaces.
    if (model.replaces.length) mesh.userData.landmarkRow = model.replaces[0];
    else mesh.userData.permitLot = model.lot;
    mesh.name = `Permit ${model.id} ${finish}`;
    group.add(mesh);
  }
  group.position.set(east, base, -north);
  group.rotation.y = (turn * Math.PI) / 180;
  return group;
}
