// Convert the City's triangulated solids into ground-relative massing.
// Decorative siding and glazing are intentionally separate from the city geometry.
import * as T from "three";
import { facadeCanvas, FACADE_KINDS } from "./facades.js";
import { shadeArchitecture } from "./architecture.js";
import { distantWindows, paintedWall, windowProfile } from "./window-mask.mjs";
import { finishNow } from "./slices.mjs";
import { commercialWalls } from "./commercial-walls.mjs";
import { commercialRoofs, useCityRoof } from "./commercial-roofs.mjs";
import { kendallTiers } from "./commercial.mjs";
import { relief, frontageStyle } from "./frontage.js";
import { addEntry, planEntry } from "./entry.js";
import { pitchedHouse, residentialHeight } from "./residential.mjs";
import { residentialRoofs, residentialRoofTint, residentialRoofUV } from "./residential-roofs.mjs";
import { atticOpenings, gableBatch } from "./residential-gables.mjs";
import { homePalette, cedarShingles, flatCover } from "./residential-finish.mjs";
import {
  dimensions, fallback, roofUV, wallPlanes, wallTone, wallTriangles,
  ROOF, BLANK, TRIANGLE_FLOATS,
} from "./building-geometry.mjs";
export { fallback };
import manifest from "../walk/tiles/index.json" with { type: "json" };
const tiles = new Map(),
  models = new Map();
async function loadTile(tile) {
  // A stalled response must reach the same fallback and retry as a missing tile.
  const res = await fetch("walk/tiles/" + tile.file, { signal: AbortSignal.timeout?.(8000) });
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
    this.frames = mat.defaultAttributeValues?.framePaint ? [] : null;
  }
  // One eave and room seed per face, including worker triangles and roofs.
  endFace(row, eave, room, frame) {
    if (this.frames) for (let i = 0; i < 3; i++) this.frames.push(frame.r, frame.g, frame.b);
    this.owners.push(row);
    this.info?.push(eave, room, eave, room, eave, room);
  }
  face(points, row, colors, uv, eave = 0, room = 0, frame) {
    for (let i = 0; i < 3; i++) {
      const [x, y, z] = points[i],
        c = colors[i];
      this.xyz.push(x, z, -y);
      this.cols.push(c[0], c[1], c[2]);
      this.uv.push(uv[i][0], uv[i][1]);
    }
    this.endFace(row, eave, room, frame);
  }
  append(vertices, triangle, row, eave, room, roofTint, paintTint, frame) {
    let i = triangle * TRIANGLE_FLOATS;
    const courses = roofTint && residentialRoofUV([i, i+6, i+12].map(k =>
      [vertices[k],-vertices[k+2],vertices[k+1]]));
    for (let j = 0; j < 3; j++, i += 6) {
      this.xyz.push(vertices[i], vertices[i + 1], vertices[i + 2]);
      if (courses) this.uv.push(...courses[j]);
      else this.uv.push(vertices[i + 3], vertices[i + 4]);
      const shade = vertices[i + 5];
      if (roofTint) this.cols.push(roofTint[0]*shade,roofTint[1]*shade,roofTint[2]*shade);
      else if (paintTint) this.cols.push(paintTint.r * shade, paintTint.g * shade, paintTint.b * shade);
      else this.cols.push(shade, shade, shade);
    }
    this.endFace(row, eave, room, frame);
  }
  finish(group) {
    if (!this.xyz.length) return;
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(this.xyz, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(this.cols, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(this.uv, 2));
    if (this.info) g.setAttribute("wallInfo", new T.Float32BufferAttribute(this.info, 2));
    if (this.frames) g.setAttribute("framePaint", new T.Float32BufferAttribute(this.frames, 3));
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

const palette = new Map();
function paint(hex) {
  if (!palette.has(hex)) palette.set(hex, new T.Color(hex));
  return palette.get(hex);
}
const modernWall = (type) => type === "glass" || type === "metal";
const defaultDetail = { entry: 250, windows: 210 };

// Send only the relevant geometry. Source views share entire cached tiles,
// so never transfer them or clone the backing tiles with each block.
export function shellInputs(near, x, y, exclude = () => false, detail = defaultDetail) {
  const houses = [];
  let bytes = 0;
  for (const b of near) {
    if (distanceTo(b, x, y) < detail.entry || exclude(b)) continue;
    const row = b[4], model = models.get(row);
    // The worker extrudes a constant height. Let the main thread clip
    // evidence-backed roof forms so they do not flatten during movement.
    if (!model && (b.business?.peak || (b.housing && (b[8]?.[0] || !b[1])))) continue;
    if (model) bytes += model.vertices.byteLength + model.index.byteLength;
    houses.push({
      row, building: b[2] === "BLDG", modern: modernWall(b[7]?.[0]),
      stories: b.business?.stories ?? b[7]?.[2], estimate: b[8]?.[2],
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

// Initial views and offline coverage exhaust the same generator in one pass.
// During movement the viewer can give control back to the visible scene.
export function houses(...args) {
  return finishNow(housesSteps(...args));
}
export function* housesSteps(group, near, skip, mats, plain, streets, x, y, study, avenue, shells, district, detail = defaultDetail, appearances, distantSites) {
  const groups = new Map();
  // Keep display adjustments on this block, separate from the source records.
  const heightAdjustments = (group.userData.heightAdjustments = new Map());
  function batch(mat) {
    if (!groups.has(mat)) groups.set(mat, new Batch(mat));
    return groups.get(mat);
  }
  const decoration = relief(group, mats, { ...detail, eye: [x, y] });
  const roofs = residentialRoofs(group);
  const attic = gableBatch(group);
  const workWalls = commercialWalls(group, mats, { ...detail, eye: [x, y] });
  const workRoofs = commercialRoofs(group);
  const workplaces = group.userData.commercialDetails = new Map();
  const applied = group.userData.housingDetails = new Map();
  let count = 0;
  for (const b of near) {
    if (count === 2) {
      yield;
      count = 0;
    }
    count++;
    const replaceFront = !plain && study?.building === b;
    const row = b[4],
      official = models.get(row);
    if (skip.has(b[0])) continue;
    // A superseded walk must not update the visible block's picking
    // information. Keep the source object's identity for all ownership tests.
    const view = appearances ? Object.create(b) : b;
    appearances?.set(b, view);
    const ready = shells?.rows.get(row);
    const distant = !plain && distantSites?.get(row);
    const design = !plain && (district?.sites.get(row) ?? distant);
    const housing = view.homeDetail = !!(!plain && b.housing && !replaceFront && !design);
    const work = !plain && !replaceFront && !design && b.business;
    view.workDetail = view.workFront = null;
    const proposed = !official && !ready ? design?.height ?? avenue?.height(b) : undefined;
    const customHeight = proposed !== b[1] ? proposed : undefined;
    const project = work && !official && !b[1] && customHeight == null ? work.peak : undefined;
    const estimate = project ?? (housing && !b[1] ? residentialHeight(b) : undefined);
    const pitch = housing && !ready && !official && customHeight == null ?
      pitchedHouse(b, b[1] || estimate) : null;
    const shape = ready ? null : official || pitch || (project && kendallTiers(b)) || fallback(b, customHeight ?? estimate);
    const size = ready ?? dimensions(shape, design?.supported);
    const { h, drop } = size;
    if (drop > 0 || (!official && !b[1] && !design?.height))
      heightAdjustments.set(row, estimate && customHeight == null
        ? { drop, peak:h, ...(project ? {commercial:true} : {housing:true}) } : { drop, peak:h });
    if (!official && !ready) raiseLink(shape, design);
    const rec = b[7],
      type = rec?.[0] || (project ? "glass" : undefined),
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
    if (work && !housing && !type && key === "wood")
      key = ["garage","industrial","service"].includes(work.kind) ? "stone" : "brick";
    if (FACADE_KINDS.includes(b[9]?.material)) key = b[9].material;
    const aux = b[2] !== "BLDG" || h < 7;
    const distance = distanceTo(b, x, y);
    const span = Math.max(b.box[2] - b.box[0], b.box[3] - b.box[1]);
    const domestic = h < 93 && span <= 175 && key !== "glass";
    // Keep curtain walls continuous. Give apartment blocks full bays only
    // up close, where the extra trim can actually be seen.
    const apartment = housing && h <= 175 && span <= 290 && key !== "glass";
    const canDetail = !plain && !aux && (domestic || apartment);
    view.detailed = canDetail && distance < (domestic ? detail.windows : (detail.apartments ?? 128));
    const style = frontageStyle(b, key);
    if (housing) homePalette(b, style);
    view.entryHint = { trim: style.trim, door: style.accent, ...b[9] };
    // Choose the paint from the building alone. The anchor only controls
    // whether a window projects or is drawn on the same wall.
    const variant = b[9]?.tone ?? row % 4;
    // Only studies marked blank paint the entire shell. A color specified
    // for one frontage must not spread around its ordinary side walls.
    const painted = design?.blank;
    const body = painted ? paintedWall() : !canDetail ? null : key === "wood"
      ? housing && type === "shingle" ? cedarShingles() : mats.boards.mat
      : key === "brick" ? mats.brick.mat : wallMaterial(key, variant, true);
    const baseTint = painted ? paint(design.tone)
      : body && paint(key === "wood" || b[9]?.wall ? style.wall : style.masonry || 0xfefefe);
    const profile = painted && modernWall(design.kind) ? "modern" : body && windowProfile(style);
    const wood = (painted ? design.kind : key) === "wood";
    const wall = plain ? neutral : body ? distantWindows(body, wood, profile)
      : wallMaterial(key, variant, aux);
    const frame = body && paint((painted ? design.frame ?? design.trim : null)
      ?? (profile === "modern" ? style.accent : style.trim));
    const tint = (housing || work) && !aux ? residentialRoofTint(b) : null;
    const roof = plain ? neutral :
      ((housing || work) && !aux && flatCover(b, !!project)) || mats.shingle.mat;
    const interior = (b.residential ? 0 : 2) + ((row * 0.618) % 1) * 0.4;
    const top = design?.crown;
    // A nearby district can also have no eligible frames. Its crown
    // still belongs to the shell, just as in the worker pass.
    const upperWall = top && paint(top[1]);
    const crownColor = top?.[3] && new T.Color(top[1]).multiplyScalar(1 / .55);
    const roofColor = design?.roof != null && new T.Color(design.roof).multiplyScalar(1 / .55);
    if (ready) {
      let blank;
      for (let i = ready.start; i < ready.end; i++) {
        const surface = shells.surfaces[i];
        const k = i * TRIANGLE_FLOATS;
        const upper = top && shells.vertices[k + 1] >= top[0] &&
          shells.vertices[k + 7] >= top[0] && shells.vertices[k + 13] >= top[0];
        const color = surface === ROOF ? (upper && crownColor || roofColor) : upper && upperWall;
        const material = color ? neutral : surface === ROOF ? roof : surface === BLANK
          ? (blank ??= body ?? wallMaterial(key, variant, true)) : wall;
        batch(material).append(shells.vertices, i, row, shells.eaves[i], surface === ROOF ? 0 : interior,
          surface === ROOF && tint, color || (surface !== ROOF && baseTint), frame);
      }
      view.shop = null;
      view.windows = 0;
      continue;
    }
    const slopes = housing && view.detailed && distance < (detail.residential ?? detail.finish ?? 145) ? [] : null;
    const roofFaces = !distant && design?.seams ? [] : null;
    const drawRoof = (pts, shade) => {
      roofFaces?.push(pts);
      const color = crownColor && pts.every(p => Math.fround(p[2]) >= top[0]) ? crownColor : roofColor;
      if (color) {
        const c = color.toArray().map(v => v * Math.fround(shade));
        batch(neutral).face(pts, row, [c, c, c], roofUV(pts));
        return;
      }
      if (slopes && shade < .4) slopes.push(pts);
      // Match the worker's float32 inputs before quantizing roof angles.
      // A rounding difference at a half-degree boundary shifts the shingles.
      const uv = tint ? residentialRoofUV(pts.map(p => p.map(Math.fround))) : roofUV(pts);
      const tone = plain ? official ? [0.41, 0.49, 0.53] : [0.58, 0.51, 0.39]
        : tint ? tint.map(v => v * Math.fround(shade)) : rgb(shade);
      batch(roof).face(pts, row, [tone, tone, tone], uv);
    };
    const { faces, levels } = wallPlanes(
      shape, size, work?.stories ?? rec?.[2], b[8]?.[2], replaceFront && study.omitVertex, drawRoof,
    );
    // The normal facade heuristic estimates a floor count separately
    // per wall. Keep the documented total across all tiers of a project.
    if (project) for (const [, , reg] of faces) reg.band = (project - .6) / work.stories;
    const illustrated = design && !distant && district.draw(b, faces, roofFaces);
    const avenueFront = !illustrated && avenue?.draw(b, faces, distance);
    if (illustrated || avenueFront) view.detailed = false;
    // Authored Avenue fronts retain ownership of the walls. Fit surveyed
    // roof equipment only to the corresponding City mesh.
    const closeWork = work && !aux && distance < (detail.commercial ?? 240);
    if (closeWork && !avenueFront) view.workDetail = work;
    // On the Avenue only unclaimed side and rear planes receive relief.
    const walls = closeWork && !view.detailed ?
      workWalls.building(view, faces, levels, style, distance, streets) : null;
    const equipment = official && !plain && !replaceFront && !aux && useCityRoof(b, design)
      ? workRoofs.building(b, shape, size, distance) : null;
    const edge = closeWork && !housing ?
      roofs.building({...b, homeDetail:true}, shape, size, distance, style) : null;
    if (housing && !aux && distance < (detail.residential ?? 230)) {
      const profile = roofs.building(view, shape, size, distance, style);
      const openings = view.detailed && slopes ? atticOpenings(view, faces, h, slopes) : [];
      attic.add(view, openings, style, distance < 95);
      const frame = !walls && !avenueFront && !view.detailed && !domestic && !apartment && distance<175
        ? attic.frame(view,faces,modern,style) : 0;
      applied.set(row, { pitch: pitch ? b[8][0] : "", profile, frame,
        attic: openings.length, sash: openings.filter(o=>o.sash).length });
    }
    wallTriangles(faces, modern, plain, aux, (tri, uv, noWindows, reg, eave) => {
      const art = reg.district ?? reg.avenue;
      const upper = upperWall && tri.every(p => Math.fround(p[2]) >= top[0]);
      const wallTint = upper ? upperWall : baseTint;
      const finish = art?.profile
        ? (noWindows ? paintedWall() : distantWindows(paintedWall(), false, art.profile))
        : art?.material;
      const material = finish ?? (upper ? neutral : view.detailed
        ? body
        : plain
          ? neutral
          : noWindows && !(project && reg.lo > 4)
            ? body ?? wallMaterial(key, variant, true)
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
          if (wallTint) {
            // The worker emits float32 shades. Round in the same order here.
            const shade = Math.fround(l);
            return [wallTint.r * shade, wallTint.g * shade, wallTint.b * shade];
          }
          return plain
            ? official
              ? [l * 0.66, l * 0.8, l * 0.85]
              : [l * 0.85, l * 0.66, l * 0.4]
            : rgb(l);
        }),
        art?.uv ?? uv,
        eave,
        interior,
        frame || (art?.profile && paint(style.trim)),
      );
    });
    const site =
      !plain && !illustrated && !aux && b.residential && distance < detail.entry ? planEntry({ row, faces, b: view, streets }) : null;
    if (site) addEntry({ row, faces, b: view, group, streets, site });
    view.shop = null;
    view.windows = view.detailed ? decoration.building(view, faces, levels, site, style, distance, streets) : 0;
    if (equipment || (closeWork && (walls || view.workFront || project || (edge && Object.values(edge).some(Boolean)))))
      workplaces.set(row, { walls, equipment, edge, front:view.workFront, project });
  }
  yield;
  workWalls.flush();
  yield;
  workRoofs.flush();
  yield;
  yield* decoration.flushSteps();
  yield;
  roofs.flush();
  yield;
  attic.flush();
  for (const pair of groups.values()) {
    yield;
    pair.finish(group);
  }
}
