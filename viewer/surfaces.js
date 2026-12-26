// A local contact-shadow texture built once per block. The map is sampled
// in world space, independently of the repeating material UVs.
import * as T from "three";
import { finishNow } from "./slices.mjs";
import { grassFinish } from "./memorial-lawn.mjs";
import { sidewalk } from "../journey/central/sidewalk.mjs";
import { grainMaps } from "./grain.js";
import { shadeArchitecture } from "./architecture.js";
import route from "../walk/memorial-route.json" with { type: "json" };
import { asphalt, driveSections } from "./avenue-asphalt.mjs";
import { streetStone, sidewalkStone } from "./paving-stone.mjs";

export function streetMaterials(source, pixels, anisotropy = 4) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = pixels;
  const field = new T.CanvasTexture(canvas);
  field.channel = 1;
  // Soft shade and fine grain gain nothing visible from long samples. Color takes them instead.
  field.anisotropy = 2;
  const ctx = canvas.getContext("2d");
  const mats = { ...source };
  for (const key of ["pave", "walk", "grass"]) {
    const original = source[key];
    const mat =
      key === "grass"
        ? original.mat.clone()
        : new T.MeshStandardMaterial({
            map: key === "walk" ? sidewalk(T, { size: 256, anisotropy }) : original.mat.map,
            side: T.DoubleSide,
            vertexColors: true,
            ...grainMaps(key === "walk"),
          });
    for (const map of [mat.normalMap, mat.roughnessMap]) if (map) map.anisotropy = 2;
    mat.aoMap = field;
    mat.userData.shared = true;
    mats[key] = { ...original, mat: shadeArchitecture(mat, "ground") };
  }
  // Curbs, lane paint and water sit in the street, clear of the shade that gathers on walls.
  const curb = source.solid.mat.clone();
  curb.userData.shared = true;
  mats.curb = { ...source.solid, mat: shadeArchitecture(curb, "ground") };
  // Walls and trim keep their textures and take the shared light. The plain originals stay
  // untouched for Geometry view.
  for (const key of ["solid", "boards", "shingle", "brick"]) {
    const mat = source[key].mat.clone();
    mat.userData.shared = true;
    mats[key] = { ...source[key], mat: shadeArchitecture(mat) };
  }

  // Keep distinct material identities for wet reflections. The waterfront
  // shares the city's AO/normal maps, but never changes its shaders.
  let river, sections;
  function waterfront() {
    if (river) return river;
    sections = driveSections(route);
    river = Object.create(mats);
    for (const key of ["pave", "walk", "solid"]) {
      const mat = mats[key].mat.clone();
      mat.userData.shared = true;
      mat.onBeforeCompile = key === "solid" ? streetStone : key === "walk" ? sidewalkStone
        : (shader) => asphalt(shader, false, null, null, sections.values);
      mat.customProgramCacheKey = () => "oc-waterfront-" + key;
      // Only the ground batch carries material tags in its UVs. Keep
      // lamp posts and other solid geometry on their own plain material.
      river[key === "solid" ? "streetSolid" : key] = { ...mats[key], mat };
    }
    return river;
  }

  // Keep an independent material for the illustrated avenues. A block
  // can still be visible while a neighbouring one is being prepared.
  let turf;
  const size = 640, scale = pixels / size;
  // Prepare only the incoming meshes. Painting the shared map must wait
  // until the previous block can no longer be drawn.
  function* prepare(group, buildings, x, y) {
    const cx = Math.round(x * scale) / scale,
      cy = Math.round(y * scale) / scale;
    for (const mesh of group.children) {
      if (mesh.material.aoMap !== field) continue;
      if (group.userData.paved && mesh.material === mats.grass.mat) {
        if (!turf) {
          turf = mats.grass.mat.clone();
          turf.onBeforeCompile = grassFinish;
        }
        mesh.material = turf;
      }
      yield;
      const pos = mesh.geometry.attributes.position;
      const uv = new T.BufferAttribute(new Float32Array(2 * pos.count), 2);
      for (let i = 0; i < pos.count; i++) {
        if (i && i % 16384 === 0) yield;
        uv.setXY(i, 0.5 + (pos.getX(i) - cx) / size, 0.5 + (-pos.getZ(i) - cy) / size);
      }
      mesh.geometry.setAttribute("uv1", uv);
    }
    return () => paint(group, buildings, x, y, cx, cy);
  }

  function bake(...args) {
    const publish = finishNow(prepare(...args));
    publish();
  }

  function paint(group, buildings, x, y, cx, cy) {
    if (sections) sections.update(x, -y);
    ctx.resetTransform();
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, pixels, pixels);
    ctx.save();
    ctx.beginPath();
    ctx.rect(3, 3, pixels - 6, pixels - 6);
    ctx.clip();
    ctx.setTransform(scale, 0, 0, -scale, pixels / 2 - cx * scale, pixels / 2 + cy * scale);
    ctx.lineJoin = ctx.lineCap = "round";
    function stroke(path, width, strength) {
      ctx.lineWidth = width;
      ctx.strokeStyle = "rgba(0,0,0," + strength + ")";
      ctx.stroke(path);
    }
    const walls = new Path2D();
    for (const b of buildings) {
      const [l, s, r, n] = b.box;
      if (b[2] !== "BLDG" || l > cx + 330 || r < cx - 330 || s > cy + 330 || n < cy - 330) continue;
      for (const polygon of b[3])
        for (const ring of polygon) {
          walls.moveTo(ring[0] / 10, ring[1] / 10);
          for (let i = 2; i < ring.length; i += 2) walls.lineTo(ring[i] / 10, ring[i + 1] / 10);
          walls.closePath();
        }
    }
    for (const [w, a] of [
      [15, 0.07],
      [10, 0.1],
      [6.4, 0.16],
      [3.6, 0.24],
      [1.7, 0.42],
    ])
      stroke(walls, w, a);
    const curbs = new Path2D();
    for (const line of group.userData.localCurbs) {
      curbs.moveTo(line[0] / 10, line[1] / 10);
      for (let i = 2; i < line.length; i += 2) curbs.lineTo(line[i] / 10, line[i + 1] / 10);
    }
    for (const [w, a] of [
      [3, 0.08],
      [1.9, 0.14],
      [1.12, 0.35],
    ])
      stroke(curbs, w, a);
    // Three reads red for AO. Store a distance falloff for the gutter in
    // green only, leaving the illumination, lawn and wall sampling intact.
    if (group.userData.paved) {
      ctx.globalCompositeOperation = "multiply";
      for (const [width, amount] of [[4.2, .21], [2.8, .45], [1.75, .94]]) {
        ctx.lineWidth = width;
        ctx.strokeStyle = "rgba(255,0,255," + amount + ")";
        ctx.stroke(curbs);
      }
    }
    ctx.restore();
    field.needsUpdate = true;
  }
  return { mats, bake, prepare, get waterfront() { return waterfront(); } };
}
