// Convert the City's triangulated solids into ground-relative massing.
// Decorative siding and glazing are intentionally separate from the city geometry.
import * as T from "three";
import { facadeCanvasSteps, FACADE_KINDS } from "./facades.js";
import { shadeArchitecture } from "./architecture.js";
import { distantWindows, paintedWall, windowProfile } from "./window-mask.mjs";
import { finishNow } from "./slices.mjs";
import { cityFallback, needsFittedRoof } from "./summer-fallback.mjs";
import { roofFinish } from "./summer-roof.mjs";
import { summerPreview } from "./summer-preview.mjs";
import { flatNormals } from "./flat-normals.mjs";
import { commercialWalls } from "./commercial-walls.mjs";
import { commercialRoofs, useCityRoof } from "./commercial-roofs.mjs";
import { kendallTiers } from "./commercial.mjs";
import { drawnOnFootprint } from "./shared-peak.mjs";
import { estimatedHeight } from "./avenue-catalog.mjs";
import { windowUnitCandidate } from "./window-units.mjs";
import { residentialMarks, weatheredHome } from "./residential-weathering.mjs";
import { relief, frontageStyle } from "./frontage.js";
import { addEntry, planEntrySteps } from "./entry.js";
import { pitchedHouse, residentialHeight } from "./residential.mjs";
import { residentialRoofs, residentialRoofTint, residentialRoofUV } from "./residential-roofs.mjs";
import { atticOpenings, gableBatch } from "./residential-gables.mjs";
import { homePalette, cedarShingles, smoothBrick, flatCover } from "./residential-finish.mjs";
import {
  dimensions, fallback, roofUV, wallPlanes, wallTone, wallTriangles,
  ROOF, BLANK, TRIANGLE_FLOATS,
} from "./building-geometry.mjs";
export { fallback };
import { chimneyRow, finishParts, houseLook, paintOver, tiles as houseTiles } from "./house-models.mjs";
import { detailFor, detailsNear, drawDetailSteps, isMeasured, measuredApproach } from "./house-details.mjs";
import { prospectTiles } from "./prospect-tiles.mjs";
import { parkFiles } from "./alden-park.mjs";
import { fieldFiles } from "./sacramento-field.mjs";
import manifest from "../walk/tiles/index.json" with { type: "json" };
const tiles = new Map(),
  models = new Map(),
  // Our own shapes. hasModel() and the custom scenes keep reading the City's.
  drawn = new Map();
const sources = [...manifest.tiles.map((t) => ["walk/tiles/", t, models]),
  ...houseTiles.map((t) => ["walk/house-models/", t, drawn])];
async function loadTile(folder, tile, into) {
  // A stalled response must reach the same fallback and retry as a missing tile.
  const res = await fetch(folder + tile.file, { signal: AbortSignal.timeout?.(8000) });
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
    rows.push([row, { vertices, index, floor, ...(into === drawn && finishParts(row)) }]);
  }
  if (o !== u.length) throw Error("Bad geometry " + tile.id);
  // A late river overview tile must never displace a full survey tile.
  for (const [id, obj] of rows) if (folder !== "walk/" || !into.has(id)) into.set(id, obj);
}
export async function ensureTiles(x, y, plain = false, extraTile) {
  const needed = sources.filter(
    ([, { bbox: [a, b, c, d] }, into]) =>
      (!plain || into === models) && a <= x + 1050 && b <= y + 1050 && c >= x - 1050 && d >= y - 1050,
  );
  if (!plain && extraTile) needed.push(["walk/", extraTile, models]);
  const result = await Promise.allSettled([
    ...(plain ? [] : [...detailsNear(x, y), ...parkFiles(x, y), ...fieldFiles(x, y)]),
    ...needed.map(([folder, t, into]) => {
      const id = folder + t.id;
      if (!tiles.has(id))
        tiles.set(
          id,
          loadTile(folder, t, into).catch((e) => {
            tiles.delete(id);
            throw e;
          }),
        );
      return tiles.get(id);
    }),
  ]);
  return result.filter((r) => r.status === "rejected").length;
}
export const hasModel = (row) => models.has(row);
export const modelFor = (row) => models.get(row);
// The openings are drawn as measured, not laid out by Walk.
export const hasOpenings = (b, group) => group ? !!group.userData.measuredHouses?.has(b[4])
  : isMeasured(b) && !!detailFor(b);
export const hasHouse = (b, group) =>
  !group?.userData.fallbackHouses?.has(b[4]) && drawn.has(b[4]) && !!houseLook(b);
// The finish is part of the index. Keep it on the fallback shape
// while a model tile is missing. Geometry ignores both, even after
// a successful retry puts the illustrated shape into the cache.
const finishFor = (b, plain) => plain ? null : houseLook(b);
const cache = new Map();
let sharpness = 4;
export function setFacadeSharpness(n) {
  sharpness = n;
}
function wallMaterial(key, variant, plain) {
  return finishNow(wallMaterialSteps(key, variant, plain));
}
function* wallMaterialSteps(key, variant, plain) {
  let id = key + variant + plain;
  if (cache.has(id)) return cache.get(id);
  const c = yield* facadeCanvasSteps(key, variant, plain);
  if (cache.has(id)) return cache.get(id);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.anisotropy = sharpness;
  const mat = new T.MeshLambertMaterial({ map, side: T.DoubleSide, vertexColors: true });
  mat.userData.shared = true;
  const surface = key === "wood" ? "wood" : ["brick", "stone", "stucco"].includes(key) ? "masonry" : "";
  shadeArchitecture(mat, plain ? "wall" : "facade", surface);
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
  // A fitted rake has an eave height at each vertex. Ordinary walls and
  // worker triangles share one height across the face.
  endFace(row, eave, room, frame, projected) {
    if (this.frames) for (let i = 0; i < 3; i++) this.frames.push(frame.r, frame.g, frame.b, projected ? 0 : 1);
    this.owners.push(row);
    if (Array.isArray(eave)) this.info?.push(eave[0], room, eave[1], room, eave[2], room);
    else this.info?.push(eave, room, eave, room, eave, room);
  }
  face(points, row, colors, uv, eave = 0, room = 0, frame, projected) {
    for (let i = 0; i < 3; i++) {
      const [x, y, z] = points[i],
        c = colors[i];
      this.xyz.push(x, z, -y);
      this.cols.push(c[0], c[1], c[2]);
      this.uv.push(uv[i][0], uv[i][1]);
    }
    this.endFace(row, eave, room, frame, projected);
  }
  markRoof() {
    (this.roofFaces ??= []).push(this.owners.length);
  }
  // Finished triangles for one building, already in the viewer's axes.
  extend({ xyz, cols, uv }, row) {
    for (let i = 0; i < xyz.length; i++) this.xyz.push(xyz[i]);
    for (let i = 0; i < cols.length; i++) this.cols.push(cols[i]);
    for (let i = 0; i < uv.length; i++) this.uv.push(uv[i]);
    for (let i = 0; i < xyz.length; i += 9) this.endFace(row, 0, 0, paint("#ffffff"), true);
  }
  append(vertices, triangle, row, eave, room, roofTint, paintTint, frame, projectRoof) {
    let i = triangle * TRIANGLE_FLOATS;
    const courses = (roofTint || projectRoof) && residentialRoofUV([i, i+6, i+12].map(k =>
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
    if (this.roofFaces) {
      const flags = new Uint8Array(this.owners.length * 3);
      for (const i of this.roofFaces) flags.fill(1, i * 3, i * 3 + 3);
      g.setAttribute("roofCourse", new T.BufferAttribute(flags, 1));
    }
    if (this.info) g.setAttribute("wallInfo", new T.Float32BufferAttribute(this.info, 2));
    if (this.frames) g.setAttribute("framePaint", new T.Float32BufferAttribute(this.frames, 4));
    g.setAttribute("normal", flatNormals(g.attributes.position.array));
    const m = new T.Mesh(g, this.roofFaces ? coursed : this.mat);
    m.userData.rows = new Uint32Array(this.owners);
    m.castShadow = m.receiveShadow = true;
    group.add(m);
  }
}
// Give each measured house its own frustum and keep the fine carving
// independent of the block's changing wall and roof batches.
const paintData = new WeakMap();
function paintedHouse(group, list, row, casts = true) {
  const { xyz, cols, uv } = list;
  if (!paintData.has(list)) paintData.set(list, {
    normals: flatNormals(xyz).array, rows: new Uint32Array(xyz.length / 9).fill(row),
  });
  const { normals, rows } = paintData.get(list);
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.BufferAttribute(xyz, 3));
  g.setAttribute("normal", new T.BufferAttribute(normals, 3));
  g.setAttribute("color", new T.BufferAttribute(cols, 3));
  g.setAttribute("uv", new T.BufferAttribute(uv, 2));
  const mesh = new T.Mesh(g, neutral);
  mesh.name = "Measured house trim";
  mesh.userData.rows = rows;
  mesh.userData.measuredRow = row;
  mesh.castShadow = casts;
  mesh.receiveShadow = true;
  group.add(mesh);
}
const neutral = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
neutral.userData.shared = true;
// Constant vertex attributes belong to the WebGL context. A different
// draw can change a missing roofCourse from zero to one between frames.
// Only a batch with explicit per-vertex flags can use the roof shader.
const coursed = neutral.clone();
roofFinish(coursed, true);
const rgb = (v, t = 1) => [v * t, v * t, v * t];
function distanceTo(b, x, y) {
  return Math.hypot(
    Math.max(b.box[0] - x, x - b.box[2], 0),
    Math.max(b.box[1] - y, y - b.box[3], 0),
  );
}

// Mirror the close-detail choice for the gate pass, which runs before
// the building meshes. A recovering tile keeps its previous fallback.
export function hasCloseDetail(b, x, y, range, previous) {
  return distanceTo(b, x, y) < range && hasHouse(b, previous) && hasOpenings(b);
}

const palette = new Map();
function paint(hex) {
  if (!palette.has(hex)) palette.set(hex, new T.Color(hex));
  return palette.get(hex);
}
const modernWall = (type) => type === "glass" || type === "metal";
// Use the same wall family when checking a site's drawn details offline.
export function wallKind(type,h,row) {
  if (FACADE_KINDS.includes(type)) return type;
  if (type === "concrete") return "stone";
  if (type) return "wood";
  if (h > 61) return row % 4 === 0 ? "glass" : "brick";
  return h > 38 && row % 3 ? "brick" : "wood";
}
function wallPlan(b, h, type, work, housing, home) {
  let key = wallKind(type, h, b[4]);
  if (work && !housing && !type && key === "wood")
    key = ["garage","industrial","service"].includes(work.kind) ? "stone" : "brick";
  if (home?.spec && !home.spec.stucco) key = home.spec.masonry ? "brick" : "wood";
  if (FACADE_KINDS.includes(b[9]?.material)) key = b[9].material;
  const aux = b[2] !== "BLDG" || h < 7;
  const span = Math.max(b.box[2] - b.box[0], b.box[3] - b.box[1]);
  const domestic = h < 93 && span <= 175 && key !== "glass";
  // Keep curtain walls continuous. Give apartment blocks full bays only
  // up close, where the extra trim can actually be seen.
  const apartment = housing && h <= 175 && span <= 290 && key !== "glass";
  return { key, aux, domestic, apartment };
}

// Linear-light averages of the opaque tiles in facades.js, by variant,
// converted to sRGB. The skyline should not have to paint every possible
// 384 x 512 tile, read it back, or request another building model.
const wallColors = {
  brick: [0x996458, 0x764d44, 0xb27e69, 0xd8d5cd],
  wood: [0xd6d4cd, 0x6d7d88, 0xcfc397, 0x4e5b50],
  stucco: [0xddd0b6, 0xa3a19c, 0x9b9994, 0xc8ac95],
  stone: [0xc6bda7, 0x908f8d, 0x795042, 0x9b9387],
  metal: [0x696f74, 0x989c9d, 0xbdb5a4, 0x8b4523],
  glass: [0x546d72, 0x2b2d2f, 0x82898c, 0xa2afbc],
};
export function skylinePaint(b, h, textured) {
  const look = houseLook(b);
  if (look) return look.wall;
  if (b[9]?.wall) return b[9].wall;
  const type = b[7]?.[0] || (!b[1] && b.business?.peak ? "glass" : undefined);
  const { key, aux, domestic, apartment } = wallPlan(b, h, type, b.business, b.housing);
  const variant = b[9]?.tone ?? b[4] % 4;
  const solid = !aux && (domestic || apartment);
  if (!solid || (key !== "wood" && key !== "brick")) return wallColors[key][variant];
  const style = frontageStyle(b, key);
  if (b.housing) homePalette(b, style);
  // Ordinary homes use the boards or brick tile under their finish.
  const coat = key === "wood" ? 0xe7e6e3 : textured ? 0xae6d53 : 0xb8705a;
  return new T.Color(coat).multiply(paint(key === "wood" ? style.wall : style.masonry ?? 0xfefefe));
}
const defaultDetail = { entry: 250, windows: 210 };

// Send only the relevant geometry. Source views share entire cached tiles,
// so never transfer them or clone the backing tiles with each block.
export function shellInputs(near, x, y, exclude = () => false, detail = defaultDetail, plain = false) {
  const houses = [];
  let bytes = 0;
  for (const b of near) {
    if (distanceTo(b, x, y) < detail.entry || exclude(b)) continue;
    const row = b[4], look = finishFor(b, plain), model = (look && drawn.get(row)) ?? models.get(row);
    // The worker extrudes a constant height. Let the main thread clip
    // evidence-backed roof forms so they do not flatten during movement.
    if (!model && !plain && summerPreview && needsFittedRoof(b, true)) continue;
    if (!model && (b.business?.peak || (b.housing && (b[8]?.[0] || !b[1])))) continue;
    if (model) bytes += model.vertices.byteLength + model.index.byteLength;
    houses.push({
      row, building: b[2] === "BLDG", modern: modernWall(look?.kind ?? b[7]?.[0]),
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
    const { vertices, index, ...rest } = house.model;
    house.model = { vertices: copy(vertices), index: copy(index), ...rest };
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
export function* housesSteps(group, near, skip, mats, plain, streets, x, y, study, avenue, shells, district, detail = defaultDetail, appearances, distantSites, homes, previous) {
  const groups = new Map();
  // Keep display adjustments on this block, separate from the source records.
  const heightAdjustments = (group.userData.heightAdjustments = new Map());
  function batch(mat) {
    if (!groups.has(mat)) groups.set(mat, new Batch(mat));
    return groups.get(mat);
  }
  const weathered = new Set();
  const decoration = relief(group, mats, { ...detail, eye: [x, y], footings: homes?.footings,
    weather: (glass, footings) => residentialMarks(group, weathered, glass, footings),
  });
  const roofs = residentialRoofs(group, detail.facadeCell);
  const attic = gableBatch(group, detail.windowBlend);
  const workWalls = commercialWalls(group, mats, { ...detail, eye: [x, y] });
  const workRoofs = commercialRoofs(group);
  const workplaces = group.userData.commercialDetails = new Map();
  const applied = group.userData.housingDetails = new Map();
  for (const b of near) {
    const replaceFront = !plain && study?.building === b;
    if (skip.has(b[0])) continue;
    const row = b[4], distance = distanceTo(b, x, y);
    // If a tile recovers mid-walk, don't move a door or a roof in front
    // of the walker. At the edge of the entry range the distant worker
    // and the inline path can both switch to the recovered model.
    const look = finishFor(b, plain);
    const hold = look && detail.keepFallback?.has(row) && distance < detail.entry;
    const own = look && !hold ? drawn.get(row) : undefined;
    const distant = !plain && distantSites?.get(row);
    let design = !plain && (district?.sites.get(row) ?? distant);
    // A separately mapped door hood can meet a particular packed wall.
    // Never extend a return into a substitute wall or a recovered tile
    // still being held on its fallback. Leave the host building untouched.
    if (design?.backing) {
      const { row: host, fits } = design.backing;
      const other = near.find((item) => item[4] === host);
      if (!other || skip.has(other[0]) || !houseLook(other) || isMeasured(other) ||
          (detail.keepFallback?.has(host) && distanceTo(other, x, y) < detail.entry) ||
          !fits(other, drawn.get(host))) design = undefined;
    }
    const outlined = drawnOnFootprint(b, design) || (!plain && !design && avenue && estimatedHeight(b));
    const official = own ?? (outlined ? undefined : models.get(row));
    if (look && !own) (group.userData.fallbackHouses ??= new Set()).add(row);
    // A superseded walk must not update the visible block's picking
    // information. Keep the source object's identity for all ownership tests.
    const view = appearances ? Object.create(b) : b;
    appearances?.set(b, view);
    const housing = view.homeDetail = !!(!plain && b.housing && !replaceFront && !design);
    const work = !plain && !replaceFront && !design && b.business;
    const yard = !plain && !own && !replaceFront && !design && !work && b[2]==="OUTBLDG" &&
      homes?.outbuilding?.(b,official);
    // An extruded worker shell has no pitched eaves. Keep the fitted
    // silhouette across a block transition even beyond the trim range.
    const roofFit = !official && (!b[6] || drawnOnFootprint(b, design)) && design?.fittedFallback?.(b);
    const upperRoof = housing && !own && !work && official && homes?.upperRoof?.(b,official);
    const shell = plain || yard?.shape || roofFit || upperRoof ? undefined : shells?.rows.get(row);
    const home = housing && !work && (official || shell) &&
      (own ? homes?.fitted?.(b, own) : homes?.match(b,!!upperRoof,official));
    // A simplified shell has neither the painted face assignments
    // nor the recesses of an illustrated house. Use its measured walls
    // to the end of the block. Fine trim still follows the usual range.
    const measured = !!(official && home?.spec);
    const ready = measured ? undefined : shell;
    // A distant shell must not inherit a measured footing via the
    // appearance prototype after an earlier close-up.
    if (view.footing) view.footing = null;
    view.workDetail = view.workFront = null;
    const proposed = !official && !ready ? design?.height ?? avenue?.height(b) : undefined;
    const customHeight = proposed !== b[1] ? proposed : undefined;
    const project = work && !official && !b[1] && customHeight == null ? work.peak : undefined;
    const estimate = project ?? (housing && !b[1] ? residentialHeight(b) : undefined);
    const estimatedRoof = summerPreview && !plain && !official && !ready && !design && !replaceFront &&
      customHeight == null && !project && needsFittedRoof(b, true) ? cityFallback(b) : null;
    const pitch = !estimatedRoof && housing && !ready && !official && customHeight == null ?
      pitchedHouse(b, b[1] || estimate) : null;
    const shape = ready ? null : upperRoof || yard?.shape || official || roofFit || estimatedRoof || pitch || (project && kendallTiers(b)) || fallback(b, customHeight ?? estimate);
    const size = ready ?? dimensions(shape, design?.supported);
    const { h, drop } = size;
    if (drop > 0 || (!official && !b[1] && !design?.height))
      heightAdjustments.set(row, estimate && customHeight == null
        ? { drop, peak:h, ...(project ? {commercial:true} : {housing:true}) } : { drop, peak:h, ...(estimatedRoof ? { inferred: true } : {}) });
    if (!official && !ready) raiseLink(shape, design);
    view.homeWing = !!home?.wing;
    const rec = b[7],
      type = look?.kind || rec?.[0] || (project ? "glass" : undefined),
      modern = modernWall(type);
    const { key, aux, domestic, apartment } = wallPlan(b, h, type, work, housing, home);
    const canDetail = !plain && !aux && (domestic || apartment);
    view.detailed = canDetail && (measured || distance < (domestic ? detail.windows : (detail.apartments ?? 128)));
    const style = yard?.style ?? frontageStyle(b, key, home?.paint);
    if (housing) homePalette(b, style);
    const siding = own && home?.paint?.wall || look?.wall;
    if (look) {
      style.trim = look.trim;
      if (key === "wood") style.wall = siding;
    }
    view.entryHint = { trim: style.trim, door: style.accent, ...b[9] };
    if (own?.steep) view.entryHint.steepRoof = true;
    // Choose the paint from the building alone. The anchor only controls
    // whether a window projects or is drawn on the same wall.
    const variant = b[9]?.tone ?? row % 4;
    // Only studies marked blank paint the entire shell. A color specified
    // for one frontage must not spread around its ordinary side walls.
    const painted = design?.blank;
    const bodyFor = function* (key, type) {
      return !canDetail ? null : key === "wood"
        ? housing && type === "shingle" && !home?.spec?.lap ? cedarShingles() : mats.boards.mat
        : key === "brick" ? mats.brick.mat : yield* wallMaterialSteps(key, variant, true);
    };
    const body = painted ? paintedWall() : yard ? mats.boards.mat
      : canDetail && key === "wood" && home?.spec?.scallop ? homes.fishScaleShingles() : yield* bodyFor(key, type);
    const baseTint = painted ? paint(design.tone)
      : home?.spec?.stucco && body ? paintOver(style.wall,body)
      : look ? paintOver(siding, body ?? (yield* wallMaterialSteps(key, variant, true))) : body && paint(key === "wood" || b[9]?.wall ? style.wall : style.masonry || 0xfefefe);
    const profile = painted && modernWall(design.kind) ? "modern" : body && windowProfile(style);
    const wood = (painted ? design.kind : key) === "wood";
    const wall = plain ? neutral : yard ? body : body ? distantWindows(body, wood, profile)
      : yield* wallMaterialSteps(key, variant, aux);
    // The model's other wall finishes. The main one still decides the
    // openings and trim, so a run keeps its windows across a change of
    // material. Published records for the whole building win.
    const coats = [];
    if (look) for (const { kind, wall: hex } of look.more) {
      if (kind === "roof") {
        // The sides of a mansard. Keep shingles there even below a flat roof.
        coats.push({ roof: paintOver(hex, mats.shingle.mat, .45).toArray() });
        continue;
      }
      if (painted || b[9]?.material) { coats.push(undefined); continue; }
      const key = wallKind(kind, h, row), body = yield* bodyFor(key, kind);
      const blank = body ?? (yield* wallMaterialSteps(key, variant, true));
      coats.push({ body, blank, tint: paintOver(hex, blank),
        wall: body ? distantWindows(body, key === "wood", profile) : yield* wallMaterialSteps(key, variant, aux) });
    }
    const frame = body && paint((painted ? design.frame ?? design.trim : null)
      ?? (profile === "modern" ? style.accent : style.trim));
    const roof = plain ? neutral : estimatedRoof && ["flat", "inset"].includes(estimatedRoof.form) ?
      flatCover(b,true) || flatCover([],true) :
      ((housing || work) && !aux && flatCover(b, !!project)) || mats.shingle.mat;
    // Roof faces carry a shade near .45 for their slope.
    const tint = look ? paintOver(look.roof, roof, .45).toArray()
      : yard || (housing || work) && !aux ? residentialRoofTint(b) : null;
    const interior = (b.residential ? 0 : 2) + ((row * 0.618) % 1) * 0.4;
    const top = design?.crown;
    // Retain the seed but use a residential window for a secondary
    // house volume. Its source still has no separate dwelling assigned.
    const room = home?.wing ? interior-2 : interior;
    const aerial = yard ? homes.roofColor(yard,tint) : home && homes.roofFinishes(b,tint,upperRoof);
    if (yard) applied.set(row,{source:yard.source,aerial:!!aerial});
    const pitchTone = aerial?.pitched || tint, flatTone = aerial?.flat || tint;
    const pitched = aerial?.cover ?? roof;
    const lowRoof = yard || aerial?.flat ? (flatCover(b,true) || flatCover([],true)) : roof;
    const smooth = aerial?.slope && flatCover([],true);
    // An identified mansard can cross the wall classifier's steepness
    // threshold. Use the same shingle courses in both rendering paths.
    const steep = home?.steep && ((tri) => {
      if (!home.steep(tri)) return false;
      const c = tint.map(v => v * Math.fround(.33));
      batch(mats.shingle.mat).face(tri, row, [c,c,c], residentialRoofUV(tri));
      return true;
    });
    // A nearby district can also have no eligible frames. Its crown
    // still belongs to the shell, just as in the worker pass.
    const upperWall = top && paint(top[1]);
    const crownColor = top?.[3] && new T.Color(top[1]).multiplyScalar(1 / .55);
    const roofColor = design?.roof != null && new T.Color(design.roof).multiplyScalar(1 / .55);
    // Explicit seams, crowns and smooth, metal or tile covers retain their
    // own finishes. The remaining pitched shells can take a course relief.
    const courses = summerPreview && !plain && roofColor && !design.seams && design.roofShade == null &&
      (!b[8]?.[1] || ["wood", "asphalt", "composition", "slate-clay"].includes(b[8][1]));
    // The finished model has its own windows, doors, porches and chimney.
    const finished = own && !ready && distance < detail.entry && detailFor(b);
    if (finished) {
      if (homes) measuredApproach(b, homes);
      const shingle = paintOver(look.roof, mats.shingle.mat, .45).toArray();
      const surfaces = {
        wall: finished.siding
          ? { batch: batch(mats.boards.mat), tint: paintOver(finished.siding, mats.boards.mat).toArray() }
          : { batch: batch(body ?? neutral), tint: (body ? baseTint : paint(look.wall)).toArray() },
        roof: { batch: batch(mats.shingle.mat), tint: shingle },
        brick: { batch: batch(mats.brick.mat), tint: paintOver(look.brick, mats.brick.mat).toArray() },
        paint: { batch: batch(neutral) },
      };
      if (finished.materials?.has("stucco"))
        surfaces.stucco = { batch: batch(yield* wallMaterialSteps("stucco", 0, true)) };
      if (finished.materials?.has("boards")) surfaces.boards = { batch: batch(mats.boards.mat) };
      if (finished.materials?.has("cedar")) surfaces.cedar = { batch: batch(cedarShingles()) };
      if (finished.materials?.has("scallop") && homes?.fishScaleShingles)
        surfaces.scallop = { batch: batch(homes.fishScaleShingles()) };
      if (finished.materials?.has("ashlar"))
        surfaces.ashlar = { batch: batch(yield* wallMaterialSteps("stone", variant, true)) };
      // The pale masonry on Seventh has little contrast between bricks.
      if (finished.materials?.has("buffBrick"))
        surfaces.buffBrick = { batch: batch(yield* wallMaterialSteps("brick", 3, true)) };
      if (finished.materials?.has("smoothBrick")) {
        surfaces.smoothBrick = { batch: batch(smoothBrick()) };
        surfaces.soldierBrick = { batch: batch(smoothBrick(true)) };
      }
      const dark = paint("#374754").toArray();
      const tiles = row === 5748 && prospectTiles(b);
      if (tiles && typeof document !== "undefined") surfaces.tiles = { ...tiles, batch: batch(tiles.material()) };
      (group.userData.measuredHouses ??= new Set()).add(row);
      view.windows = yield* drawDetailSteps(finished, row, {
        surfaces, group, previous,
        paintMesh: (list, row, casts) => paintedHouse(group, list, row, casts),
        linear: (hex) => paint(hex).toArray(),
        pane({ X, Y, u, v, low, width, height, exterior }) {
          // Seat the room behind the glass on the floor under the window.
          const base = low - Math.min(2.3, Math.max(0, low));
          if (homes) return homes.entry(row, { X, Y, u, v, base, top: base + 8.4 }).pane(0, width, low, low + height, .01, exterior);
          const at = (s, z) => [X - v * s * width / 2 + u * .01, Y + u * s * width / 2 + v * .01, z];
          const [a, c, d, e] = [at(-1, low), at(1, low), at(1, low + height), at(-1, low + height)];
          for (const tri of [[a, c, d], [a, d, e]])
            batch(neutral).face(tri, row, [dark, dark, dark], roofUV(tri));
        },
      });
      view.footing = paint(finished.footing);
      view.detailed = true;
      view.shop = null;
      yield;
      continue;
    }
    // The model's chimneys are few enough to skip the worker.
    const stack = own && drawn.get(chimneyRow(row));
    if (stack) {
      const brick = mats.brick.mat, at = stack.vertices;
      const shade = paintOver(look.brick, brick).toArray();
      for (let i = 0; i < stack.index.length; i += 3) {
        const pts = [0, 1, 2].map((j) => [0, 1, 2].map((k) => at[stack.index[i + j] * 3 + k]));
        const flat = pts.every((p) => Math.abs(p[2] - pts[0][2]) < .05);
        const wide = Math.abs(pts[0][0] - pts[1][0]) + Math.abs(pts[0][0] - pts[2][0]) >
          Math.abs(pts[0][1] - pts[1][1]) + Math.abs(pts[0][1] - pts[2][1]);
        batch(brick).face(pts, row, [shade, shade, shade],
          pts.map((p) => [p[wide ? 0 : 1] / 8, (flat ? p[wide ? 1 : 0] : p[2]) / 10]));
      }
    }
    if (ready) {
      let blank;
      for (let i = ready.start; i < ready.end; i++) {
        const surface = shells.surfaces[i];
        const k = i * TRIANGLE_FLOATS;
        const points = (surface === BLANK && steep || surface === ROOF && aerial?.slope) &&
          [k,k+6,k+12].map(p => [shells.vertices[p],-shells.vertices[p+2],shells.vertices[p+1]]);
        if (points && surface === BLANK && steep(points)) continue;
        const upper = top && shells.vertices[k + 1] >= top[0] &&
          shells.vertices[k + 7] >= top[0] && shells.vertices[k + 13] >= top[0];
        const color = surface === ROOF ? (upper && crownColor || roofColor) : upper && upperWall;
        const flat = surface === ROOF && shells.vertices[k+5] > .4;
        const facet = points && surface === ROOF && !flat && aerial.slope(points);
        const coat = coats[shells.finishes[i] - 1];
        const material = color ? neutral : surface === ROOF ? coat?.roof ? mats.shingle.mat : (facet?.smooth ? smooth : flat ? lowRoof : pitched) : surface === BLANK
          ? coat?.blank ?? (blank ??= body ?? wallMaterial(key, variant, true)) : coat?.wall ?? wall;
        const customRoof = courses && surface === ROOF && !flat && color === roofColor;
        if (customRoof) batch(neutral).markRoof();
        batch(material).append(shells.vertices, i, row, shells.eaves[i], surface === ROOF ? 0 : room,
          surface === ROOF && (coat?.roof ?? facet?.tint ?? (flat ? flatTone : pitchTone)), color || (surface !== ROOF && (coat?.tint ?? baseTint)), frame,
          customRoof || (summerPreview && surface === ROOF && !flat && material === mats.shingle.mat));
      }
      view.shop = null;
      view.windows = 0;
      yield;
      continue;
    }
    const slopes = housing && view.detailed && distance < (detail.residential ?? detail.finish ?? 145) ? [] : null;
    const roofFaces = !distant && design?.seams ? [] : null;
    // A surveyed envelope can close over an open frame. Only the active
    // illustration can exchange its matching panels for the drawn beams.
    const pendingRoof = roofFaces && design.openRoof ? new Map() : null;
    // Keep the original roof until the entire drawing fits. Some
    // plates have a balcony rail or chimney cap in place of eaves.
    const balconies = view.detailed && (home?.spec?.balconies || home?.spec?.roofCaps) ? new Map() : null;
    const drawRoof = (pts, shade, number) => {
      if (!pendingRoof) roofFaces?.push(pts);
      const color = crownColor && pts.every(p => Math.fround(p[2]) >= top[0]) ? crownColor : roofColor;
      if (color) {
        // A single membrane can cross the flat/pitched threshold. Let
        // the face normals light that continuous surface without a stripe.
        const c = color.toArray().map(v => v * Math.fround(design?.roofShade ?? shade));
        const detailed = courses && shade < .4 && color === roofColor;
        if (detailed) batch(neutral).markRoof();
        const uv = detailed ? residentialRoofUV(pts.map(p => p.map(Math.fround))) : roofUV(pts);
        batch(neutral).face(pts, row, [c, c, c], uv);
        return;
      }
      if (slopes && shade < .4) slopes.push(pts);
      // Match the worker's float32 inputs before quantizing roof angles.
      // A rounding difference at a half-degree boundary shifts the shingles.
      const coords = (tint || (summerPreview && !plain && shade < .4 && pitched === mats.shingle.mat)) && pts.map(p => p.map(Math.fround));
      const uv = coords ? residentialRoofUV(coords) : roofUV(pts);
      const steepSide = coats[number - 1]?.roof;
      const facet = shade<.4 && aerial?.slope?.(coords);
      const roofTone = steepSide ?? facet?.tint ?? (shade > .4 ? flatTone : pitchTone);
      const tone = plain ? official ? [0.41, 0.49, 0.53] : [0.58, 0.51, 0.39]
        : roofTone ? roofTone.map(v => v * Math.fround(shade)) : rgb(shade);
      batch(steepSide ? mats.shingle.mat : facet?.smooth ? smooth : shade > .4 ? lowRoof : pitched).face(pts, row, [tone, tone, tone], uv);
    };
    // A surveyed entrance may start below grade or include a lost tower.
    // Adjust just the drawing copy, after all measurements and only in art.
    const display = !distant && design?.displayShape ? design.displayShape(shape, size) : shape;
    const { faces, levels } = wallPlanes(
      display, size, work?.stories ?? rec?.[2], b[8]?.[2], replaceFront && study.omitVertex,
      pendingRoof ? (pts, shade) => {
        roofFaces.push(pts);
        pendingRoof.set(pts, shade);
      } : balconies ? (pts, shade) => balconies.set(pts, shade) : drawRoof,
    );
    // The normal facade heuristic estimates a floor count separately
    // per wall. Keep the documented total across all tiers of a project.
    if (project) for (const [, , reg] of faces) reg.band = (project - .6) / work.stories;
    if (yard?.rake) for (const [, , reg] of faces) reg.band = yard.rake.band;
    const illustrated = design && !distant && district.draw(b, faces, roofFaces, pendingRoof);
    if (pendingRoof) for (const [pts, shade] of pendingRoof) drawRoof(pts, shade);
    const avenueFront = !illustrated && avenue?.draw(b, faces, distance, own);
    if (illustrated || avenueFront) view.detailed = false;
    const next = (home || yard) && (view.detailed || distance < detail.entry) ? homes.adjacent(b,models) : undefined;
    const outbuilding = yard && !illustrated && !avenueFront && distance < detail.entry &&
      homes.finishOutbuilding(b,faces,yard,distance,next);
    const portrait = view.detailed && home?.spec && homes.draw(b, faces, style, home.spec, distance, balconies?.keys());
    if (balconies) for (const [pts, shade] of balconies) drawRoof(portrait?.plates?.get(pts) ?? pts, shade);
    const ordinaryFaces = portrait?.relief ?? faces;
    // Keep the overlap check on untreated sides of a fitted porch.
    // The study owns the removed faces and its own arched openings.
    const mask = home && view.detailed ? homes.windowMask?.(b,official,ordinaryFaces) : undefined;
    // Authored Avenue fronts retain ownership of the walls. Fit surveyed
    // roof equipment only to the corresponding City mesh.
    // Match the roof, attic and wall detail available from the closest
    // camera position in this block, including the side facing a turn.
    const trimDistance = Math.max(0, distance - (detail.overlap ?? 0));
    const closeWork = work && !aux && distance < (detail.commercial ?? 240);
    if (closeWork && !avenueFront) view.workDetail = work;
    // On the Avenue only unclaimed side and rear planes receive relief.
    const walls = closeWork && !view.detailed ?
      workWalls.building(view, faces, levels, style, distance, streets) : null;
    const equipment = official && !own && !plain && !replaceFront && !aux && useCityRoof(b, design, display)
      ? workRoofs.building(b, shape, size, trimDistance, false, design?.fanTops, display) : null;
    const edge = closeWork && !housing ?
      roofs.building({...b, homeDetail:true}, shape, size, trimDistance, style) : null;
    if (housing && !aux && distance < (detail.residential ?? 230)) {
      const profile = roofs.building(view, shape, size, trimDistance, style, portrait?.plates);
      const small = home && view.detailed && homes.dormers(b, ordinaryFaces, style, slopes, distance,next);
      const atticFaces = view.detailed && slopes && !portrait?.ownAttic ? atticOpenings(view, ordinaryFaces, h, slopes) : [];
      const visible = mask ? atticFaces.filter(a => (!next || next.visible(a)) &&
        !mask.blocked(a.x,a.y,a.u,a.v,a.w/2,a.low,a.high)) : next ? atticFaces.filter(next.visible) : atticFaces;
      const openings = small ? visible.filter(small.keep) : visible;
      attic.add(view, openings, style, trimDistance < 95);
      const frame = !walls && !avenueFront && !view.detailed && !domestic && !apartment && (detail.windowBlend || trimDistance < 175)
        ? attic.frame(view,faces,modern,style) : 0;
      applied.set(row, { pitch: pitch ? b[8][0] : "", profile, frame,
        source: portrait && home.source, wing: home?.wing, aerial: !!aerial, lower: upperRoof?.lower,
        attic: openings.length + (small?.count ?? 0), sash: openings.filter(o=>o.sash).length + (small?.count ?? 0) });
    }
    if (portrait) for (const tri of portrait.caps) {
      if (portrait.slate) {
        const slate=[.171,.185,.245];
        batch(mats.shingle.mat).face(tri,row,[slate,slate,slate],residentialRoofUV(tri));
      } else drawRoof(tri,.33);
    }
    if (portrait?.boundary) {
      const tint = paint(portrait.boundary.brick).toArray();
      for (const [tri, uv] of portrait.boundary.courses)
        batch(mats.brick.mat).face(tri, row, [tint, tint, tint], uv);
    }
    const site =
      !portrait && !plain && !illustrated && !aux && b.residential && distance < detail.entry
        ? yield* (home ? homes.planSteps : planEntrySteps)({ row, faces, b:view, streets },next) : null;
    if (site) yield;
    const fitted = home && view.detailed;
    if (site) addEntry({ row, faces, b: view, group, streets, site, glazing: fitted && homes.entry(row, site) });
    view.shop = null;
    if (fitted) homes.paving.add(b, portrait?.shell ?? faces, site, portrait,next);
    if (site && housing && !look && !work && !avenueFront && !isMeasured(b))
      homes?.bins?.(b, faces, site);
    if (fitted && site && weatheredHome(b, home, look || portrait || avenueFront || isMeasured(b))) weathered.add(row);
    const windowFaces = mask ? mask.visibleFaces(site) : ordinaryFaces;
    const details = fitted &&
      homes.elevations(b, windowFaces, style, site, distance, portrait && home.spec,next,upperRoof,mask);
    if (details?.roof && applied.has(row)) applied.get(row).roof = details.roof;
    // Only the ordinary relief batch fades to the painted window mask.
    // A fitted front, a return or a side drawn in houseBatch keeps its
    // own openings. Never paint a second set through those frames.
    const reliefFaces = details?.relief ?? windowFaces;
    const paintable = detail.windowBlend && reliefFaces !== faces
      ? new Set(reliefFaces.map(t => t[2])) : null;
    wallTriangles(portrait?.shell ?? outbuilding?.shell ?? faces, modern, plain, aux, (tri, uv, noWindows, reg, eave, number) => {
      if (steep && noWindows && steep(tri)) return;
      const art = reg.district ?? reg.avenue;
      const upper = upperWall && tri.every(p => Math.fround(p[2]) >= top[0]);
      const panel = portrait?.finishes?.get(reg);
      const accent = panel && (panel[1] && tri.every(p => p[2]>=reg.cut) ? panel[1] : panel[0]);
      const coat = coats[number - 1];
      const wallTint = upper ? upperWall : accent ? paint(accent) : coat?.tint ?? baseTint;
      // Preserve one shingle size across a polygonal bay's narrow faces.
      const tiled = portrait && home.spec.scallop ?
        tri.map(([x,y,z])=>[(x*reg.ny-y*reg.nx)/8,z/8]) : uv;
      // White boards on a dormer or a porch need their own material.
      // A tint alone would leave the brick courses showing through.
      const finish = panel?.[2]==="boards" ? mats.boards.mat :
        panel?.[2]==="cedar" ? cedarShingles() :
        panel?.[2]==="brick" ? mats.brick.mat : art?.profile
        ? (noWindows ? paintedWall() : distantWindows(paintedWall(), false, art.profile))
        : art?.material;
      const projected = detail.windowBlend && view.detailed && !noWindows && !finish && !upper &&
        (!paintable || paintable.has(reg));
      const material = finish ?? (upper ? neutral : view.detailed
        ? projected ? coat?.wall ?? wall : coat?.body ?? body
        : plain
          ? neutral
          : noWindows && !(project && reg.lo > 4)
            ? coat?.blank ?? body ?? wallMaterial(key, variant, true)
            : coat?.wall ?? wall);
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
        art?.uv ?? tiled,
        yard?.rake ? tri.map(yard.rake.at) : eave,
        room,
        frame || (art?.profile && paint(style.trim)),
        projected,
      );
    });
    if (view.detailed) yield;
    const cool = site && windowUnitCandidate(b, home, look || portrait || avenueFront || isMeasured(b));
    view.windows = view.detailed ? decoration.building(view, reliefFaces, levels, site, style, distance, streets,next,mask,cool)
      + (portrait?.windows ?? 0) + (details?.windows ?? 0) : 0;
    if (equipment || (closeWork && (walls || view.workFront || project || (edge && Object.values(edge).some(Boolean)))))
      workplaces.set(row, { walls, equipment, edge, front:view.workFront, project });
    yield;
  }
  yield;
  workWalls.flush(detail.trimCell ? decoration : null);
  yield;
  workRoofs.flush();
  yield;
  yield* decoration.flushSteps();
  if (homes) yield* homes.flush();
  yield;
  roofs.flush();
  yield;
  attic.flush();
  for (const pair of groups.values()) {
    yield;
    pair.finish(group);
  }
}
