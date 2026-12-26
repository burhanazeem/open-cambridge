// Distant ordinary houses use the same siding, brickwork and vertex paint
// as the close model. Only the projecting window parts become a flat mask.
// Keep it independent of wall color so neighboring houses share a batch.
import * as T from "three";
import { shadeArchitecture } from "./architecture.js";
import { detailBay, period } from "./details.js";

const masks = new Map();
const materials = new WeakMap();

// District colors already include the wall finish. A white texel lets the
// same window shader carry their full tint without a second coat of brick.
let painted;
export function paintedWall() {
  if (!painted) {
    const map = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
    map.needsUpdate = true;
    painted = shadeArchitecture(new T.MeshLambertMaterial({ map, side: T.DoubleSide, vertexColors: true }));
    painted.userData.shared = true;
  }
  return painted;
}

// A representative bay for each opening shape. The close pass still fits
// each sill, paired sash and entry to the actual width and height available.
export function windowProfile(style) {
  const era = period(style.style, style.kind, style.year);
  if (era === "modern") return "modern";
  return ["threedecker", "apartment", "colonial"].includes(era) ? "paired" : "single";
}

// R = casing, G = glass, B = lintel/sill. Disjoint coverage gives a
// well-defined mix even when the whole opening shrinks to a few pixels.
function windowMask(wood, shape) {
  const key = wood + shape;
  if (masks.has(key)) return masks.get(key);
  const size = 128, width = 8.1, height = 10.5;
  const data = new Uint8Array(size * size * 4);
  const px = (t) => Math.max(0, Math.min(size, Math.round(size * t)));
  function rect(channel, x, y, w, h) {
    const l = px(.5 + (x - w / 2) / width), r = px(.5 + (x + w / 2) / width);
    const low = px((y - h / 2) / height), high = px((y + h / 2) / height);
    for (let v = low; v < high; v++) for (let u = l; u < r; u++) {
      const i = (v * size + u) * 4;
      data[i] = data[i + 1] = data[i + 2] = 0;
      data[i + channel] = 255;
    }
  }
  const panes = [];
  const style = { modern: "modern", single: "greek", paired: "colonial" }[shape];
  detailBay({ width, height, kind: wood ? "wood" : "brick", style,
    quality: 0, trim: "#ffffff", accent: "#ffffff" },
    (x, y, z, w, h, d, color) => rect(color === "#ffffff" ? 0 : 2, x, y, w, h),
    (x, y, z, w, h) => panes.push([x, y, w, h]));
  for (const pane of panes) rect(1, ...pane);
  if (shape === "paired") for (const [, y, , h] of panes) rect(0, 0, y, .4, h);
  const map = new T.DataTexture(data, size, size);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.magFilter = T.LinearFilter;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  masks.set(key, map);
  return map;
}

export function distantWindows(body, wood, shape) {
  let cache = materials.get(body);
  if (!cache) materials.set(body, cache = new Map());
  const mask = windowMask(wood, shape);
  if (cache.has(mask)) return cache.get(mask);
  const mat = new T.MeshLambertMaterial({ map: body.map, side: T.DoubleSide, vertexColors: true });
  mat.userData.shared = true;
  shadeArchitecture(mat, "facade");
  const compile = mat.onBeforeCompile;
  mat.customProgramCacheKey = () => "oc-cladding-windows";
  // The short strips used on hills have no openings and no frame attribute.
  mat.defaultAttributeValues.framePaint = [1, 1, 1];
  mat.onBeforeCompile = (shader) => {
    compile(shader);
    shader.uniforms.ocWindowMask = { value: mask };
    shader.vertexShader = "attribute vec3 framePaint;\nvarying vec3 vFramePaint;\n" +
      shader.vertexShader.replace("#include <color_vertex>", "#include <color_vertex>\nvFramePaint = framePaint;");
    shader.fragmentShader = "uniform sampler2D ocWindowMask;\nvarying vec3 vFramePaint;\n" +
      shader.fragmentShader.replace("#include <color_fragment>", `
        #include <color_fragment>
        vec3 windowParts = texture2D(ocWindowMask, vMapUv).rgb;
        diffuseColor.rgb = diffuseColor.rgb * max(0., 1.-dot(windowParts,vec3(1.)))
          + vFramePaint * (windowParts.r + windowParts.b*.65)
          + vec3(.055,.08,.105)*windowParts.g;
        // architecture.js reads half-alpha as glazing, including in evening light.
        diffuseColor.a = 1.-.5*windowParts.g;
      `);
  };
  cache.set(mask, mat);
  return mat;
}
