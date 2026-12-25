// Draw an approved building from its permit drawings. Illustrated view only.
import * as T from "three";
import { permitShape } from "./permit-shape.mjs";

const colors = { panel: "#dcdddb", cement: "#cfcfca", ascot: "#f3f1ea", dove: "#a3a5a5", charcoal: "#55565a",
  coping: "#3f4246", frame: "#25282c", door: "#5e6467", roof: "#b9b8b2", soffit: "#6d6963", screen: "#9b9fa1",
  sedum: "#7f9a68", boardwalk: "#8a6243", glass: "#5f7785", storefront: "#5f7785" };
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

const cache = new Map();
function material(finish, model, finishGlass) {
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

export function permitModel(model, finishGlass) {
  const group = new T.Group(), { east, north, turn } = model.placement;
  for (const [finish, { positions, uvs }] of permitShape(model)) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(uvs, 2));
    g.computeVertexNormals();
    const mesh = new T.Mesh(g, material(finish, model, finishGlass));
    mesh.castShadow = mesh.receiveShadow = finish !== "sign";
    // A click opens the card for the footprint this building replaces.
    mesh.userData.landmarkRow = model.replaces[0];
    mesh.name = `Permit ${model.id} ${finish}`;
    group.add(mesh);
  }
  group.position.set(east, 0, -north);
  group.rotation.y = (turn * Math.PI) / 180;
  return group;
}
