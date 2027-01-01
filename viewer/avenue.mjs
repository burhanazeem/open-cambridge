import { finishNow } from "./slices.mjs";
import { riverProfile } from "./river-houses.mjs";
import { flatNormals } from "./flat-normals.mjs";
import { splitFronts } from "./avenue-harvard.mjs";
// Street-level details on real wall planes, with a hard boundary between
// illustrations and City geometry. Nothing in this module edits a source row.
import * as T from "three";
import { dimensions, wallTone } from "./building-geometry.mjs";
import { shadeArchitecture } from "./architecture.js";
import { finishSkyline, roofPlan, roofPrint } from "./skyline-finish.mjs";
import { wallSupports } from "./entry.js";
import { districtFrames, insideRing as within, openWallRuns, wallDirection } from "./district-frames.mjs";
import { addedFronts, cutWall, drawFront, measuredFronts } from "./measured-fronts.mjs";
import { closest, axisSegments, studyFor, estimatedHeight, illustrationHeight } from "./avenue-catalog.mjs";
import { roofField, shaded, streetShade } from "./avenue-light.mjs";
import { facadeBatches } from "./avenue-batches.mjs";
import { design, hasReturns } from "./avenue-design.mjs";
import { avenueBrook } from "./avenue-brook.mjs";
import { avenueTransit } from "./avenue-transit.mjs";
import { avenuePaint } from "./avenue-paint.mjs";
import { avenueBridgeSteps } from "./avenue-bridge.mjs";
import { avenueLifeSteps } from "./avenue-life.mjs";

const cache = new WeakMap();
function axis(streets) {
  if (!cache.has(streets)) cache.set(streets, axisSegments(streets.paths));
  return cache.get(streets);
}
export function avenueDistance(streets, x, y) {
  return closest(axis(streets), x, y)?.dist ?? Infinity;
}
export function onAvenue(streets, x, y, radius = 325) {
  return avenueDistance(streets, x, y) < radius;
}

export { openWallRuns };

export function frontFrame(b, r, tris, lines, wrap = false) {
  // Straus Hall has a small notch next to the gabled end. Stop before it.
  let min = b[4] === 7623 && studyFor(b) && r.max - r.min > 165 ? r.min + 3.2 : r.min;
  // Porter's lower elevator wall ends at a step in the same plane as
  // the platform wing. Keep its original extent and street-facing centre.
  let cut = r.cut;
  if (b[4] === 11891 && studyFor(b) && tris.length === 6 && r.max - min > 90) {
    for (const [pts, s] of tris) {
      const top = Math.max(...pts.map(p => p[2]));
      if (top > 10 && top < cut) {
        min = Math.min(...s);
        cut = top;
      }
    }
  }
  const w = r.max - min,
    mid = (r.max + min) / 2;
  // Pemberton's long, low shop wing and four deeper civic/retail fronts.
  // Keep the same footprint, facing and full triangle support checks.
  const row = studyFor(b) ? b[4] : 0;
  if (w < (row === 3800 || row === 17065 || row === 17066 ? 4 : 10) || !Number.isFinite(w) || r.lo > 0.46 || r.cut < (row === 12992 ? 8.5 : 10))
    return;
  const [px, py] = tris[0][0][0];
  const d = r.nx * px + r.ny * py;
  const cx = d * r.nx + mid * r.ny,
    cy = d * r.ny - mid * r.nx;
  const road = closest(lines, cx, cy);
  const campus = row === 17061 || row === 17174;
  // A deep side wall can meet the sidewalk even with its centre well
  // behind the front. The front itself must still meet the same setback.
  if (!road || (!wrap && road.dist > (campus ? 166 : 140) + Math.min(w / 2, 100))) return;
  // Stored normals can have either sign. Test both sides of the plane, using
  // the footprint only for orientation, never as the wall itself.
  const inside = (delta) =>
    b[3].some((poly) => within(poly[0], 10 * (cx + r.nx * delta), 10 * (cy + r.ny * delta)));
  let sign = Math.sign(road.dx * r.nx + road.dy * r.ny) || 1;
  for (const range of [1.5, 4, 9]) {
    const a = inside(range),
      c = inside(-range);
    if (a !== c) {
      sign = a ? -1 : 1;
      break;
    }
  }
  const u = -r.ny * sign,
    v = r.nx * sign;
  const setback = campus ? 166 : [3922, 11891, 13950].includes(row) ? 140 : 122;
  // The station wall turns toward Somerville Avenue. At Smith the low
  // horizontal courses stop at the first step in the roofline.
  const facing = row === 11891 ? 0.75 : row === 16736 ? 0.685 : 0.78;
  const front = road.dx * v - road.dy * u > facing * road.dist && road.dist < setback;
  const h = Math.min(cut, r.hi, row === 7110 ? 109.2 : row === 7623 ? 32.1 : Infinity);
  if (!wallSupports(tris, mid, w - 0.16, h - 0.2)) return;
  return { X: cx - (u * w) / 2, Y: cy - (v * w) / 2, u, v, w, h, row: b[4], front, dist: road.dist };
}

// Continue a street elevation around an exposed corner, never through a
// party wall. The original frontFrame checks supply full triangle support.
export function exposedReturn(b, side, front, near) {
  const { X, Y, u, v, w } = side;
  if (w < 12 || w > 210 || side.h > 100 || Math.abs(u * front.u + v * front.v) > 0.5) return false;
  const meets = (x, y) => Math.hypot(x - front.X, y - front.Y) < 6 ||
    Math.hypot(x - front.X - front.w * front.u, y - front.Y - front.w * front.v) < 6;
  if (!meets(X, Y) && !meets(X + u * w, Y + v * w)) return false;
  if (wallDirection(b, X + u * w / 2, Y + v * w / 2, v, -u, w) !== 1) return false;
  for (const other of near) {
    if (other === b || other[2] !== "BLDG") continue;
    const [l, s, r, n] = other.box;
    if (r < Math.min(X, X + u * w) - 4 || l > Math.max(X, X + u * w) + 4 ||
        n < Math.min(Y, Y + v * w) - 4 || s > Math.max(Y, Y + v * w) + 4) continue;
    // Probe at one-foot intervals, including at the ends. A short
    // adjoining wing can land between widely spaced percentage samples.
    for (let d = .5; d < w; d++) for (const offset of [1, 4]) {
      const x = 10 * (X + d * u + offset * v), y = 10 * (Y + d * v - offset * u);
      if (other[3].some(poly => within(poly[0], x, y) && !poly.slice(1).some(r => within(r, x, y)))) return false;
    }
  }
  return true;
}

// Only footprints that reach the actual wall survey can interrupt a
// return. Compute the search rectangle once per building, including
// changes to a wing that extends beyond the parcel's ground footprint.
function adjoining(faces, near) {
  let left = Infinity, bottom = Infinity, right = -Infinity, top = -Infinity;
  for (const [pts] of faces) for (const p of pts) {
    left = Math.min(left, p[0]);
    bottom = Math.min(bottom, p[1]);
    right = Math.max(right, p[0]);
    top = Math.max(top, p[1]);
  }
  return near.filter(other => {
    if (other[2] !== "BLDG") return false;
    const [l, s, r, n] = other.box;
    return l <= right + 4 && r >= left - 4 && s <= top + 4 && n >= bottom - 4;
  });
}

// The survey and adjoining footprints normally repeat from one block
// to the next. Keep just the last plan per site. Its triangle indices
// refer to the new draw, never to old render objects or their materials.
const plans = new WeakMap();
function wallLayout(b, faces, lines, near, named, wrap) {
  if (!wrap) return fitWalls(b, faces, lines, near, named, false);
  const neighbors = adjoining(faces, near);
  const last = plans.get(b);
  if (last && last.lines === lines && last.foot === b[3] &&
      last.shapes.length === neighbors.length && neighbors.every((p, i) => p[3] === last.shapes[i]) &&
      sameWalls(last.positions, faces)) return last.parts;
  const parts = fitWalls(b, faces, lines, neighbors, named, true);
  const positions = new Float64Array(faces.length * 9);
  let i = 0;
  for (const [pts] of faces) for (const point of pts) {
    positions[i++] = point[0];
    positions[i++] = point[1];
    positions[i++] = point[2];
  }
  plans.set(b, { lines, foot: b[3], shapes: neighbors.map(p => p[3]), positions, parts });
  return parts;
}

function sameWalls(positions, faces) {
  if (positions.length !== faces.length * 9) return false;
  let i = 0;
  for (const [pts] of faces) for (const point of pts) {
    if (positions[i++] !== point[0] || positions[i++] !== point[1] || positions[i++] !== point[2]) return false;
  }
  return true;
}

function fitWalls(b, faces, lines, neighbors, named, wrap) {
  const planes = new Map();
  for (const face of faces) {
    if (!planes.has(face[2])) planes.set(face[2], []);
    planes.get(face[2]).push(face);
  }
  if (named && (b[4] === 6931 || b[4] === 12181)) splitFronts(planes);
  if (named && b[4] === 13270) splitFronts(planes, 89, 4);
  // At 13950 and 16838 the two triangles share a diagonal but fall into different
  // normal bins. Project onto a common basis before checking coverage.
  if (named && (b[4] === 13950 || b[4] === 16838)) {
    for (const [reg, tris] of planes) {
      if (tris.length !== 1) continue;
      const [points] = tris[0];
      const level = ([x, y]) => x * reg.nx + y * reg.ny;
      for (const [other, pair] of planes) {
        if (reg === other || pair.length !== 1) continue;
        const [pts] = pair[0];
        if (!pts.every((p) => Math.abs(level(p) - level(points[0])) < 0.01)) continue;
        if (pts.filter((p) => points.some((v) => p.every((q, i) => q === v[i]))).length !== 2) continue;
        tris.push([pts, pts.map(([x, y]) => x * reg.ny - y * reg.nx), other]);
        planes.delete(other);
        break;
      }
    }
  }
  const candidates = [], stepped = [];
  // The landmark courtyards already follow the footprint. Three shop
  // designs previously left their non-street elevations empty.
  const clipSides = [5030, 17064, 17065, 17066].includes(b[4]) ||
    named && ["rice", "winebar", "restaurant"].includes(named[1]);
  // Deep side walls can extend beyond the street setback. Keep the
  // original test for the front, including split shop elevations.
  for (const [reg, tris] of planes) {
    const f = frontFrame(b, reg, tris, lines, wrap);
    if (!f) {
      if (wrap && reg.max - reg.min >= 12 && reg.hi >= 10 && reg.lo <= .46)
        stepped.push(...tris);
      continue;
    }
    // A low adjoining wing can hide the ground floor of a tower and
    // leave all its upper floors visible. Preserve fitted street returns.
    // Apply ground-footprint clipping to newly reached walls and to the
    // courtyard studies that already use it.
    const dorm = b[4] === 3800;
    const extra = !f.front && (!named || f.dist > (dorm || b[4] === 5235 ? 125 : 102) || f.w < (dorm ? 4 : 16));
    if (wrap && !f.front && (extra || clipSides)) {
      const runs = openWallRuns(b, f, neighbors);
      for (const side of runs) candidates.push({ f: side, reg, score: 0 });
      if (!runs.length && f.w >= 12) stepped.push(...tris);
      continue;
    }
    candidates.push({ f, reg, extra, street: true, score: f.w - Math.abs(f.dist - 50) * 1.6 });
  }
  candidates.sort((a, b) => b.score - a.score);
  const best = candidates.find((c) => c.f.front);
  if (!best) return;
  const limit = b[4] === 5235 ? Infinity : best.f.dist + (named && b[4] === 17064 ? 25 : 14);
  if (wrap) {
    for (const { f, reg } of candidates)
      if (f.front && f.dist > limit)
        stepped.push(...planes.get(reg));
    // A coplanar wing can end below the main roof or break at a gap.
    // A setback can face the street too. Give its exposed, supported
    // runs the side treatment without repeating the main storefront.
    if (stepped.length) {
      for (const { f, tris } of districtFrames(b, stepped, { minW: 12, minH: 10 })) {
        f.front = false;
        for (const side of openWallRuns(b, f, neighbors)) candidates.push({ f: side, tris });
      }
    }
  }
  // Adjacent normal bins can share an axis for the drawing. Keep
  // ownership on the original triangle in the survey.
  const index = new Map(faces.map(([points], i) => [points, i]));
  const parts = [];
  for (const candidate of candidates) {
    const { reg, f } = candidate;
    if (f.front && f.dist > limit) continue;
    if (candidate.extra && !exposedReturn(b, f, best.f, neighbors)) continue;
    const tris = candidate.tris ?? planes.get(reg);
    if (!candidate.street) f.returnWall = f.u * best.f.u + f.v * best.f.v < -.5 ? "rear" : "side";
    parts.push({ frame: f, indices: tris.map(([pts]) => index.get(pts)), main: candidate === best, extra: candidate.extra });
  }
  return parts;
}

// Landmarks with their own drawing in a neighborhood module: row → BldgID.
const drawnElsewhere = { 11834: "112-1", 10007: "220-1" };

// Away from the individual studies, only
// draw anonymous fronts for a commercial use facing the mapped avenue.
function genericStudy(b) {
  if (drawnElsewhere[b[4]] === b[0]) return;
  if (!/ Massachusetts Ave\b/i.test(b.address || "") || b[9] || b.residential || b[2] !== "BLDG") return;
  if (!/Commercial|Office/.test(b.use || "")) return;
  const family = b[7]?.[0];
  if (family && !["glass", "brick", "metal", "concrete", "stone", "stucco"].includes(family)) return;
  const office = b.use === "Office" || family === "glass" || family === "metal";
  const shades = office ? [0xb7b1a7, 0xb9b7ac, 0xbeb4a2] : [0xac5e47, 0x9a4e36, 0x915241, 0xb47357];
  const color =
    family === "brick"
      ? 0xa25640
      : family === "stone" || family === "concrete"
        ? 0xc8bbab
        : shades[b[4] % shades.length];
  return [b[0], office ? "office" : "shop", color, 0, "", b[7]?.[2]];
}

const isKiosk = (b) => (b[4] === 15272 && b[0] === "999-3888" || b[4] === 15266) && b[2] === "OUTBLDG";

// Keep possible street designs on the rendering thread. They need the
// original wall planes, and an unmatched row may use an illustrated height.
export function isNamedAvenueStudy(b) {
  return !!(isKiosk(b) || studyFor(b));
}

export function isAvenueStudy(b) {
  return isNamedAvenueStudy(b) || !!genericStudy(b);
}

// Far walls use just two triangles per edge. A second row of real footprints
// avoids a white hole at the end of the block without a second city mesh load.
// On ordinary streets haze hides low walls first. Carry just the taller
// silhouettes past the geometry tiles so they don't appear against the sky.
export function* skylineSteps({ group, all, near, x, y, mobile, skylineRange = 0, modelFor, roofProfileFor, displayHeight = illustrationHeight, displayColor, roofColorOf }, corridor = false) {
  const radius = corridor ? (mobile ? 1320 : 1970) : (mobile ? 1150 : 1500);
  // At the Avenue's lower haze density, distant towers still silhouette
  // against the sky. Carry those simple walls to the camera's far plane.
  const horizon = Math.max(radius, skylineRange);
  const loaded = new Set(near);
  // Count first. Growing several arrays of tens of thousands of doubles
  // and converting them all at once used to stall dense block changes.
  const plan = [];
  let count = 0, capacity = 0;
  for (const b of all) {
    if (++count % 1024 === 0) yield;
    if (loaded.has(b) || b[2] !== "BLDG") continue;
    const [l, s, r, n] = b.box;
    const distance = Math.hypot(Math.max(l - x, x - r, 0), Math.max(s - y, y - n, 0));
    if (distance > horizon) continue;
    const h = displayHeight(b);
    // Across water or a playing field even a low, wide facade can
    // span the street. Keep its simple painted outline behind the block.
    const broad = skylineRange && h >= 30 && Math.max(r - l, n - s) >= 130;
    if (!broad && h < (corridor && distance <= radius ? 12 : 48)) continue;
    // A stepped tower is recognizable well beyond the trim and glazing
    // range. Use its actual survey silhouette whenever its tile is in
    // memory. The illustrated river landmarks also color those same
    // triangles and carry a few details on the measured faces.
    const survey = h >= 55 && modelFor?.(b[4]);
    const model = survey
      ? (roofProfileFor && riverProfile(b, h, survey)) || survey
      : roofProfileFor?.(b, h);
    plan.push({ b, h, model });
    if (model) capacity += model.capacity ?? model.index.length;
    else for (const [ring] of b[3]) capacity += 3 * ring.length;
  }
  if (!capacity) return;
  const points = new Float32Array(3 * capacity), tints = new Float32Array(3 * capacity),
    uv = new Float32Array(2 * capacity), rows = new Uint32Array(capacity / 3);
  let vertex = 0, face = 0;
  function add(x, y, z, col, light, u, v) {
    const i = 3 * vertex, j = 2 * vertex++;
    points[i] = x; points[i+1] = y; points[i+2] = z;
    tints[i] = col.r * light; tints[i+1] = col.g * light; tints[i+2] = col.b * light;
    uv[j] = u; uv[j+1] = v;
  }
  for (const { b, h, model } of plan) {
    if (++count % 64 === 0) yield;
    const study = studyFor(b) || genericStudy(b);
    const col = new T.Color(study?.[2] ?? displayColor?.(b, h) ?? [0x916557, 0xb7a995, 0x948882, 0x8f7167, 0x817a79][b[4] % 5]);
    if (model?.river) {
      const start = vertex;
      model.draw((x, y, z, normal, part, u, v, color) =>
        add(x, Math.max(0, y), z, color, part === "wall" ? wallTone(y) : 1, u, v));
      rows.fill(b[4], face, face + (vertex - start) / 3);
      face += (vertex - start) / 3;
      continue;
    }
    if (model) {
      const { base } = dimensions(model);
      const swatch = roofColorOf?.(b);
      // Some compact waterfront records carry only the survey triangles.
      // Use a world-aligned tile when there is no footprint edge to follow.
      const ring = b[3][0]?.[0], print = roofPrint(b[4]);
      const roof = ring?.length ? roofPlan(ring, b[4]) : (x,y) => [(x-b.box[0])/80 + print, (y-b.box[1])/80];
      const { vertices: v, index } = model;
      for (let j = 0; j < index.length; j += 3) {
        if (j && !(j % 3072)) yield;
        const a = 3 * index[j], c = 3 * index[j+1], d = 3 * index[j+2];
        const dx = v[c]-v[a], dy = v[c+1]-v[a+1], dz = v[c+2]-v[a+2];
        const ex = v[d]-v[a], ey = v[d+1]-v[a+1], ez = v[d+2]-v[a+2];
        const nx = dy*ez - dz*ey, ny = dz*ex - dx*ez, nz = dx*ey - dy*ex;
        const length = Math.hypot(nx, ny);
        const wall = length > 3 * Math.abs(nz);
        const u = wall ? -ny / (length * 8.5) : 0, w = wall ? nx / (length * 8.5) : 0;
        for (let k = j; k < j+3; k++) {
          const p = index[k]*3, z = Math.max(0, v[p+2] - base);
          const top = !wall && nz > 0 && swatch;
          const light = wall ? wallTone(z) : top ? 1 : .46;
          if (wall) add(v[p], z, -v[p+1], col, light, v[p]*u + v[p+1]*w, z/11.6);
          else add(v[p], z, -v[p+1], top || col, light, ...roof(v[p], v[p+1]));
        }
        rows[face++] = b[4];
      }
      continue;
    }
    for (const [ring] of b[3])
      for (let j = 0; j < ring.length; j += 2) {
        const k = (j + 2) % ring.length;
        const a = ring[j] / 10,
          c = -ring[j + 1] / 10,
          d = ring[k] / 10,
          e = -ring[k + 1] / 10;
        const span = Math.hypot(a - d, c - e);
        if (span < 0.1) continue;
        const width = Math.max(1, Math.round(span / 8.5));
        const levels = Math.max(1, Math.round(h / 11.6));
        add(a, 0, c, col, wallTone(0), 0, 0);
        add(d, 0, e, col, wallTone(0), width, 0);
        add(d, h, e, col, 1, width, levels);
        add(a, 0, c, col, wallTone(0), 0, 0);
        add(d, h, e, col, 1, width, levels);
        add(a, h, c, col, 1, 0, levels);
        rows[face++] = b[4];
        rows[face++] = b[4];
      }
  }
  if (!vertex) return;
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.BufferAttribute(points.subarray(0, 3 * vertex), 3));
  geo.setAttribute("color", new T.BufferAttribute(tints.subarray(0, 3 * vertex), 3));
  geo.setAttribute("uv", new T.BufferAttribute(uv.subarray(0, 2 * vertex), 2));
  yield;
  geo.setAttribute("normal", flatNormals(geo.attributes.position.array));
  const material = shadeArchitecture(new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true }), "wall", "skyline");
  material.defines = { USE_UV: "" };
  const shade = material.onBeforeCompile;
  material.customProgramCacheKey = () => "oc-skyline";
  material.onBeforeCompile = (shader) => {
    shade(shader);
    finishSkyline(shader);
  };
  const mesh = new T.Mesh(geo, material);
  mesh.name = corridor ? "Avenue distance" : "Neighborhood distance";
  mesh.userData.rows = rows.subarray(0, face);
  // These follow the survey shape, roof included. The others are walls alone.
  mesh.userData.modeled = plan.filter(({ model }) => model).map(({ b }) => b[4]);
  group.add(mesh);
  return mesh;
}

export function avenueLayer(options) {
  return finishNow(avenueLayerSteps(options));
}

export function* avenueLayerSteps({ all, near, streets, x, y, ground, group, mats, sky, mobile, trimCell, fineRange, drawRange = 0, overlap = 0, skylineRange, modelFor, roofProfileFor, facadesOnly = false, textured, square, displayHeight = illustrationHeight, displayColor, roofColorOf }) {
  const lines = axis(streets);
  const skyline = yield* skylineSteps({ group, all, near, x, y, mobile, skylineRange, modelFor, roofProfileFor, displayHeight, displayColor, roofColorOf }, !facadesOnly);
  // Buildings on the Avenue can still be seen from side streets well
  // beyond the loading radius for traffic, lane paint and park furniture.
  let life, brookTrees, bridge;
  if (!facadesOnly) {
    life = new T.Group();
    group.add(life);
    yield;
    yield* avenueLifeSteps(life, streets, x, y, mats, mobile, square, overlap);
    yield;
    avenuePaint(life, x, y, mobile, streets, lines, overlap);
    avenueTransit(life, streets, x, y, mats, mobile, overlap);
    yield;
    bridge = yield* avenueBridgeSteps(life, streets, x, y, mats, mobile, ground);
    yield;
  }
  brookTrees = avenueBrook(life ?? skyline, streets, x, y, mats, mobile, facadesOnly);
  const field = roofField(near, x, y, mobile, displayHeight);
  field.paths = streets.paths;
  // Finish fading the small trim before the next anchor can drop it.
  const trimEnd = overlap && fineRange > overlap + 90 ? fineRange - overlap - 10 : 0;
  const pens = facadeBatches(group, sky, field, mobile, "Avenue", trimCell, trimEnd);
  const wall = shaded(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), field, mobile);
  const affected = new Map();
  return {
    field,
    affected,
    life,
    bridge,
    skyline,
    brookTrees,
    mats: textured && !facadesOnly ? streetShade(ground, mats, field, mobile) : mats,
    height(b) {
      const estimate = estimatedHeight(b);
      if (estimate) affected.set(b[4], { named: true, estimate });
      return estimate || b[1];
    },
    draw(b, faces, distance, own) {
      // A detailed model keeps its own shops. Only add the signs it left out.
      const added = own ? addedFronts(b[4]) : [];
      if (added.length) {
        if (distance < 420) for (const front of added) {
          const [X, Y] = front.left, [x, y] = front.right, w = Math.hypot(x - X, y - Y);
          const f = { X, Y, u: (x - X) / w, v: (y - Y) / w, w, h: front.base, row: b[4], front: true, fine: true };
          drawFront(f, pens.writer(f), { front, x: 0 });
        }
        return;
      }
      // The small street structure by the Essex entrance is a separate
      // outbuilding. Retain the City roof and all four mapped walls.
      if (isKiosk(b) && distance < 320 + overlap) {
        let drew = false;
        const seen = new Set();
        for (const [pts, , r] of faces) {
          if (seen.has(r) || r.lo > 0.5 || r.cut < 7 || r.max - r.min < 6) continue;
          seen.add(r);
          const t = r.nx * pts[0][0] + r.ny * pts[0][1];
          const f = { row: b[4], u: r.ny, v: -r.nx, X: t * r.nx + r.min * r.ny, Y: t * r.ny - r.min * r.nx };
          // The wall's frame must project outward on both sides of the kiosk.
          const [x0, y0, x1, y1] = b.box;
          if (t > ((x0 + x1) * r.nx + (y0 + y1) * r.ny) / 2) {
            f.X = t * r.nx + r.max * r.ny;
            f.Y = t * r.ny - r.max * r.nx;
            f.u *= -1;
            f.v *= -1;
          }
          const found = measuredFronts({ ...f, w: r.max - r.min });
          if (found.length) {
            for (const front of found) drawFront({ ...f, w: r.max - r.min, h: r.cut, front: true, fine: true }, pens.writer(f), front);
            r.avenue = { color: new T.Color(found[0].front.finish), material: wall };
            drew = true;
            continue;
          }
          const { glass, box } = pens.writer(f);
          const w = r.max - r.min,
            h = r.cut;
          for (let i = 0; i < 3; i++) glass(((i + 0.5) * w) / 3, 2.2, 0.15, w / 3 - 0.33, h - 3.45, 4);
          box(w * 0.5, h - 0.46, 0.16, w + 0.12, 0.45, 0.38, 0x50615c);
          box(w * 0.5, 1.88, 0.16, w, 0.33, 0.38, 0x56605c);
          r.avenue = { color: new T.Color(0x334443), material: wall };
          drew = true;
        }
        if (drew) affected.set(b[4], { named: false, estimate: 0 });
        return drew;
      }
      const named = studyFor(b),
        study = named || genericStudy(b);
      if (!study) return;
      // Keep named shopfronts and tower piers consistent over the full
      // run of survey walls. Use flat windows on distant generic façades.
      const tower = drawRange && ((!estimatedHeight(b) && b[6]?.[4]) || b[1]) >= 90;
      const distant = !tower && !(named && drawRange) && distance > Math.max(drawRange, mobile ? 395 : 540);
      const wrap = named && hasReturns(b[4], study[1]);
      const parts = wallLayout(b, faces, lines, near, named, wrap);
      if (!parts) return;
      const openings = [];
      const fine = distance < Math.max((fineRange ?? 0) + (tower ? 100 : 0), mobile ? 145 : 247);
      // Use the same supported wall planes on both sides of the drawing
      // limit. Beyond it, share flat windows and skip the projecting trim.
      const color = new T.Color(study[2]);
      const finish = distant
        ? { color, profile: study[1] === "office" ? "modern" : "single" }
        : { color, material: wall };
      if (named && study[1] === "hall" && !distant) {
        finish.material = shaded(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }),
          field, mobile, "granite");
        // The tower emerges part way up the roof. Its upper walls
        // lack a street-level rectangle but share the entrance stone.
        for (const [, , reg] of faces)
          if (reg.hi > 120 && reg.max - reg.min > 26 && reg.max - reg.min < 29) reg.avenue = finish;
      }
      for (const { frame, indices, main, extra } of parts) {
        for (const i of indices) faces[i][2].avenue = finish;
        if (distant) continue;
        const f = { ...frame, fine: !extra && fine };
        const useShops = main && (!!named || b.use !== "Office");
        const art = study.slice();
        if (!main) art[4] = "";
        if (!f.front && !f.returnWall && ["savings", "dowse", "essex", "station", "frieze"].includes(art[1]))
          art[1] = "shop";
        // Generic returns share the front's finish but never repeat a
        // named storefront, door, sign or other site-specific drawing.
        if (extra) {
          art[1] = study[1] === "office" ? "office" : "shop";
          design({ ...f, row: 0 }, pens.writer(f), art, false);
        } else {
          design(f, pens.writer(f), art, useShops);
          openings.push([new Set(indices.map((i) => faces[i])), f]);
        }
      }
      for (const [wall, f] of openings) cutWall(faces, wall, f);
      if (!distant) affected.set(b[4], { named: !!named, estimate: estimatedHeight(b) });
      return true;
    },
    finish() {
      return finishNow(this.finishSteps());
    },
    *finishSteps() {
      this.lettering = yield* pens.finishSteps();
      if (!affected.size) wall.dispose();
    },
  };
}
