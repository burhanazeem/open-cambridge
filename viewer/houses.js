// Convert the City's triangulated solids into ground-relative massing.
// Decorative siding and glazing are intentionally separate from the city geometry.
import * as T from "three";
import { facadeCanvas, FACADE_KINDS } from "./facades.js";
import { shadeArchitecture } from "./architecture.js";
import { relief, frontageStyle } from "./frontage.js";
import { addEntry, planEntry } from "./entry.js";
import {
  dimensions, fallback, roofUV, wallPlanes, wallTone, wallTriangles,
  ROOF, BLANK, TRIANGLE_FLOATS,
} from "./building-geometry.mjs";
export { fallback };
import manifest from "../walk/tiles/index.json" with { type: "json" };
const tiles = new Map(),
  models = new Map();
async function loadTile(tile) {
  const res = await fetch("walk/tiles/" + tile.file);
  if (!res.ok) throw Error("Tile " + tile.id + " is unavailable");
  const data = await res.arrayBuffer();
  const u = new Uint32Array(data),
    f = new Float32Array(data);
  if (data.byteLength !== tile.bytes || u[0] !== tile.count) throw Error("Incomplete tile " + tile.id);
  let o = 1;
  const rows = [];
  for (let i = 0; i < u[0]; i++) {
    const row = u[o],
      floor = f[o + 1],
      n = u[o + 2],
      m = u[o + 3];
    o += 4;
    const vertices = f.subarray(o, o + 3 * n);
    o += 3 * n;
    const index = u.subarray(o, o + 3 * m);
    o += 3 * m;
    rows.push([row, { vertices, index, floor }]);
  }
  if (o !== u.length) throw Error("Bad geometry " + tile.id);
  for (const [id, obj] of rows) models.set(id, obj);
}
export async function ensureTiles(x, y) {
  const needed = manifest.tiles.filter(
    ({ bbox: [a, b, c, d] }) => a <= x + 1050 && b <= y + 1050 && c >= x - 1050 && d >= y - 1050,
  );
  const result = await Promise.allSettled(
    needed.map((t) => {
      if (!tiles.has(t.id))
        tiles.set(
          t.id,
          loadTile(t).catch((e) => {
            tiles.delete(t.id);
            throw e;
          }),
        );
      return tiles.get(t.id);
    }),
  );
  return result.filter((r) => r.status === "rejected").length;
}
export const hasModel = (row) => models.has(row);
const cache = new Map();
let sharpness = 4;
export function setFacadeSharpness(n) {
  sharpness = n;
}
function wallMaterial(key, variant, plain) {
  let id = key + variant + plain;
  if (cache.has(id)) return cache.get(id);
  const c = facadeCanvas(key, variant, plain);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.anisotropy = sharpness;
  const mat = new T.MeshLambertMaterial({ map, side: T.DoubleSide, vertexColors: true });
  mat.userData.shared = true;
  shadeArchitecture(mat, plain ? "wall" : "facade");
  cache.set(id, mat);
  return mat;
}
class Batch {
  constructor(mat) {
    this.mat = mat;
    this.xyz = [];
    this.uv = [];
    this.cols = [];
    this.owners = [];
    this.info = mat === neutral ? null : [];
  }
  // One eave and room seed per face, including worker triangles and roofs.
  endFace(row, eave, room) {
    this.owners.push(row);
    this.info?.push(eave, room, eave, room, eave, room);
  }
  face(points, row, colors, uv, eave = 0, room = 0) {
    for (let i = 0; i < 3; i++) {
      const [x, y, z] = points[i],
        c = colors[i];
      this.xyz.push(x, z, -y);
      this.cols.push(c[0], c[1], c[2]);
      this.uv.push(uv[i][0], uv[i][1]);
    }
    this.endFace(row, eave, room);
  }
  append(vertices, triangle, row, eave, room) {
    let i = triangle * TRIANGLE_FLOATS;
    for (let j = 0; j < 3; j++, i += 6) {
      this.xyz.push(vertices[i], vertices[i + 1], vertices[i + 2]);
      this.uv.push(vertices[i + 3], vertices[i + 4]);
      const shade = vertices[i + 5];
      this.cols.push(shade, shade, shade);
    }
    this.endFace(row, eave, room);
  }
  finish(group) {
    if (!this.xyz.length) return;
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(this.xyz, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(this.cols, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(this.uv, 2));
    if (this.info) g.setAttribute("wallInfo", new T.Float32BufferAttribute(this.info, 2));
    g.computeVertexNormals();
    const m = new T.Mesh(g, this.mat);
    m.userData.rows = new Uint32Array(this.owners);
    m.castShadow = m.receiveShadow = true;
    group.add(m);
  }
}
const neutral = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
neutral.userData.shared = true;
const rgb = (v, t = 1) => [v * t, v * t, v * t];
function distanceTo(b, x, y) {
  return Math.hypot(
    Math.max(b.box[0] - x, x - b.box[2], 0),
    Math.max(b.box[1] - y, y - b.box[3], 0),
  );
}

const modernWall = (type) => type === "glass" || type === "metal";
const entryRange = 250;

// Send only the relevant geometry. Source views share entire cached tiles,
// so never transfer them or clone the backing tiles with each block.
export function shellInputs(near, x, y, exclude = () => false) {
  const houses = [];
  let bytes = 0;
  for (const b of near) {
    if (distanceTo(b, x, y) < entryRange || exclude(b)) continue;
    const row = b[4], model = models.get(row);
    if (model) bytes += model.vertices.byteLength + model.index.byteLength;
    houses.push({
      row, building: b[2] === "BLDG", modern: modernWall(b[7]?.[0]),
      stories: b[7]?.[2], estimate: b[8]?.[2],
      model, footprint: model ? null : b[3], height: b[1],
    });
  }
  // Pack the selected Float32 and Uint32 views into one transferable buffer.
  if (!bytes) return { houses, transfer: [] };
  const buffer = new ArrayBuffer(bytes);
  let offset = 0;
  function copy(view) {
    const packed = new view.constructor(buffer, offset, view.length);
    packed.set(view);
    offset += view.byteLength;
    return packed;
  }
  for (const house of houses) {
    if (!house.model) continue;
    const { vertices, index, floor } = house.model;
    house.model = { vertices: copy(vertices), index: copy(index), floor };
  }
  return { houses, transfer: [buffer] };
}

// Move the lower ring on a disposable display extrusion after measuring
// it. Preserve the original grade under the bridge and on both approaches.
export function raiseLink(shape, design) {
  if (!design?.soffit) return;
  for (let i = 2; i < shape.vertices.length; i += 3)
    if (shape.vertices[i] === 0) shape.vertices[i] = design.soffit;
}

export function houses(group, near, skip, mats, plain, streets, x, y, study, avenue, shells, district) {
  const groups = new Map();
  // Keep display adjustments on this block, separate from the source records.
  const heightAdjustments = (group.userData.heightAdjustments = new Map());
  function batch(mat) {
    if (!groups.has(mat)) groups.set(mat, new Batch(mat));
    return groups.get(mat);
  }
  const decoration = relief(group, mats);
  for (const b of near) {
    const replaceFront = !plain && study?.building === b;
    const row = b[4],
      official = models.get(row);
    if (skip.has(b[0])) continue;
    const ready = shells?.rows.get(row);
    const design = !plain && district?.sites.get(row);
    const shape = ready ? null : official || fallback(b, design?.height ?? avenue?.height(b));
    const size = ready ?? dimensions(shape, design?.supported);
    const { h, drop } = size;
    if (drop > 0 || (!official && !b[1] && !design?.height)) heightAdjustments.set(row, { drop, peak: h });
    if (!official && !ready) raiseLink(shape, design);
    const rec = b[7],
      type = rec?.[0],
      modern = modernWall(type);
    let key = FACADE_KINDS.includes(type)
      ? type
      : type === "concrete"
        ? "stone"
        : type
          ? "wood"
          : h > 61
            ? row % 4 === 0
              ? "glass"
              : "brick"
            : h > 38 && row % 3
              ? "brick"
              : "wood";
    if (FACADE_KINDS.includes(b[9]?.material)) key = b[9].material;
    const aux = b[2] !== "BLDG" || h < 7;
    const distance = distanceTo(b, x, y);
    b.detailed =
      !plain &&
      !aux &&
      distance < 210 &&
      h < 93 &&
      Math.max(b.box[2] - b.box[0], b.box[3] - b.box[1]) <= 175 &&
      key !== "glass";
    const style = frontageStyle(b, key);
    b.entryHint = { trim: style.trim, door: style.accent, ...b[9] };
    const wall = plain ? neutral : wallMaterial(key, b[9]?.tone ?? row % 4, aux);
    const roof = plain ? neutral : mats.shingle.mat;
    const interior = (b.residential ? 0 : 2) + ((row * 0.618) % 1) * 0.4;
    if (ready) {
      let blank;
      for (let i = ready.start; i < ready.end; i++) {
        const surface = shells.surfaces[i];
        const material = surface === ROOF ? roof : surface === BLANK
          ? (blank ??= wallMaterial(key, b[9]?.tone ?? row % 4, true)) : wall;
        batch(material).append(shells.vertices, i, row, shells.eaves[i], surface === ROOF ? 0 : interior);
      }
      b.shop = null;
      b.windows = 0;
      continue;
    }
    const wood = key === "wood",
      brick = key === "brick";
    const body = b.detailed
      ? wood
        ? mats.boards.mat
        : brick
          ? mats.brick.mat
          : wallMaterial(key, row % 4, true)
      : null;
    const baseTint = wood || b[9]?.wall ? new T.Color(style.wall) : new T.Color(0xfefefe);
    const roofFaces = design?.seams ? [] : null;
    const top = design?.crown;
    const crownColor = top?.[3] && new T.Color(top[1]);
    const roofColor = design?.roof != null && new T.Color(design.roof);
    const drawRoof = (pts, shade) => {
      roofFaces?.push(pts);
      const color = crownColor && pts.every(p => p[2] >= top[0]) ? crownColor : roofColor;
      if (color) {
        const c = color.toArray().map(v => v * shade / .55);
        batch(neutral).face(pts, row, [c, c, c], roofUV(pts));
        return;
      }
      const tone = plain ? official ? [0.41, 0.49, 0.53] : [0.58, 0.51, 0.39] : rgb(shade);
      batch(roof).face(pts, row, [tone, tone, tone], roofUV(pts));
    };
    const { faces, levels } = wallPlanes(
      shape, size, rec?.[2], b[8]?.[2], replaceFront && study.omitVertex, drawRoof,
    );
    const illustrated = design && district.draw(b, faces, roofFaces);
    if (illustrated || avenue?.draw(b, faces, distance)) b.detailed = false;
    wallTriangles(faces, modern, plain, aux, (tri, uv, noWindows, reg, eave) => {
      const art = reg.district ?? reg.avenue;
      const material = art?.material ?? (b.detailed
        ? body
        : plain
          ? neutral
          : noWindows
            ? wallMaterial(key, row % 4, true)
            : wall);
      batch(material).face(
        tri,
        row,
        tri.map((p) => {
          const l = wallTone(p[2]);
          if (art) {
            const {r,g,b:blue} = art.color;
            return [r*l,g*l,blue*l];
          }
          if (b.detailed) return [baseTint.r * l, baseTint.g * l, baseTint.b * l];
          return plain
            ? official
              ? [l * 0.66, l * 0.8, l * 0.85]
              : [l * 0.85, l * 0.66, l * 0.4]
            : rgb(l);
        }),
        art?.uv ?? uv,
        eave,
        interior,
      );
    });
    const site =
      !plain && !illustrated && !aux && b.residential && distance < entryRange ? planEntry({ row, faces, b, streets }) : null;
    if (site) addEntry({ row, faces, b, group, streets, site });
    b.shop = null;
    b.windows = b.detailed ? decoration.building(b, faces, levels, site, style, distance, streets) : 0;
  }
  decoration.flush();
  for (const pair of groups.values()) pair.finish(group);
}
