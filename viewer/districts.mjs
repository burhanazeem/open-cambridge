// Additional architecture on selected, previously generic Walk walls.
// The catalog identifies illustrations. It never patches the city records.
import * as T from "three";
import { Batch } from "./ground.js";
import { facadeBatches } from "./avenue-batches.mjs";
import { roofField } from "./avenue-light.mjs";
import { illustrationHeight } from "./avenue-catalog.mjs";
import { isAvenueStudy, isNamedAvenueStudy } from "./avenue.mjs";
import { districtFrames, faceDistance } from "./district-frames.mjs";
import { districtWall, finishes } from "./district-wall.mjs";
import { cycleParking } from "./district-racks.mjs";
import { ornaments } from "./district-ornament.mjs";
import { frontage } from "./district-frontage.mjs";
import * as harvard from "./district-harvard.mjs";
import * as mit from "./district-mit.mjs";
import * as kendall from "./district-kendall.mjs";
import * as squares from "./district-squares.mjs";

import * as harvardArea from "./neighborhood-harvard.mjs";
import * as techArea from "./neighborhood-tech.mjs";
import * as eastArea from "./neighborhood-east.mjs";
import * as midArea from "./neighborhood-mid.mjs";
import * as westArea from "./neighborhood-west.mjs";

export const neighborhoods = [harvardArea, techArea, eastArea, midArea, westArea];
export const districts = [harvard, mit, kendall, squares, ...neighborhoods];
const drawings = new Map();
for (const district of districts)
  for (const [row, study] of Object.entries(district.studies)) {
    if (drawings.has(+row)) throw Error("Duplicate architectural study on row " + row);
    drawings.set(+row, { study, draw: district.draw });
  }

export function districtStudy(b) {
  const study = drawings.get(b[4])?.study;
  if (!study || study.id !== b[0] || b[2] !== (study.type ?? "BLDG") || b[9]) return;
  // Russell Street's corner shop shares an 83-foot fallback with its
  // neighbor. Only this unmeshed, automatically illustrated shop changes
  // here. A named Avenue illustration always takes precedence.
  if (isAvenueStudy(b) && (b[4] !== 18176 || isNamedAvenueStudy(b))) return;
  if ((study.height || study.soffit) && (b[6] || study.sourceHeight !== b[1])) return;
  if (study.ring && JSON.stringify(b[3]) !== study.ring) return;
  if (study.supported && (b[2] !== "OVHD-WALKWAY" || !b[6] || study.sourcePeak == null)) return;
  // Measured clearances and artwork based on a construction-stage mesh
  // are valid only while its acquisition date, top and footprint match.
  if (
    study.sourcePeak !== undefined &&
    (study.sourcePeak !== b[6]?.[4] || study.sourceDate !== b[6]?.[0] || study.sourceHeight !== b[1])
  ) return;
  return study;
}

// A wide shopfront can fill most of a street even two blocks away.
// Give those faces more overlap before reducing them to shell paint.
function frontageOverlap(b, study) {
  const [l, s, r, n] = b.box;
  return study.use === "shop" ? Math.min(130, Math.max(0, Math.max(r - l, n - s) - 100)) : 0;
}

// Decide before either the distant building worker or the waterfront can
// claim the same wall. When a City mesh is missing, leave its normal
// fallback intact rather than projecting surveyed details onto an extrusion.
export function districtSites(near, x, y, mobile, hasModel, owned, distantSites) {
  const sites = new Map();
  for (const b of near) {
    const study = districtStudy(b);
    if (!study || owned?.(b) || (b[6] && !hasModel(b[4]))) continue;
    const [l, s, r, n] = b.box;
    const distance = Math.hypot(Math.max(l - x, x - r, 0), Math.max(s - y, y - n, 0));
    if (study.height || study.peak || study.soffit || study.supported || distance < (mobile ? 350 : 505) + frontageOverlap(b, study)) sites.set(b[4], study);
    // Keep the same palette on a distant shell without asking for facade
    // geometry or a lighting atlas. Only the active sites own custom drawings.
    else if (b[2] === "BLDG" && !study.dependsOn) distantSites?.set(b[4], study);
  }
  // At Friends Meeting the neighboring mesh already contains the link
  // roof. Keep the independent fallback if either outline changes, or
  // if a tile is missing, too far away or claimed by another study.
  for (const [row, study] of sites)
    if (study.dependsOn && !sites.has(study.dependsOn)) sites.delete(row);
  return sites;
}

// A survey-time construction fence intersects the completed station.
// Fence and retaining wall IDs can coincide. Check the full run too.
const stationFence = [
  70258, -56773, 70186, -57470, 69755, -57421, 69829, -56696, 69687, -56565, 69565, -56533,
];
// The 2020 survey also contains a construction perimeter through the
// later Binney Street mobility hub. See walk/NEIGHBORHOOD-EAST.md.
const hubFence = [
  85839, -47396, 85882, -47092, 85940, -46921, 86012, -46495, 86093, -46129,
  86132, -46026, 86181, -45936, 86468, -45947, 86710, -45948, 86731, -46040,
];
// Two other construction runs inside the later 585 Kendall building
// and across its doors. The adjacent 121 Broadway site is separate.
const platformFences = new Map([
  [447, [
    79585,-49405,80305,-49528,80741,-49598,81560,-49735,81284,-51408,81171,-51399,80873,-51312,
    80900,-51208,80819,-51186,80795,-51288,79487,-50911,79503,-50861,79127,-50749,79192,-50388,
    79210,-50208,79275,-49896,79336,-49508,79369,-49373,79425,-49378,
  ]],
  [1544, [79151,-50615,78824,-50850,78388,-50719,77949,-50595,78472,-49350,79003,-49451]],
]);
// The previous construction perimeter crossed the completed entrance and
// public terrace facing the park at 441 Morgan. See NEIGHBORHOOD-EAST.md.
const morganFence = [
  105811,-25171,105837,-25133,106255,-25255,106555,-25337,106804,-25411,
  107677,-25653,107902,-25687,108052,-25688,108414,-25783,
];
export function stationWork(sites, id, kind, path) {
  if (!sites || kind !== "FENCE") return false;
  let fence;
  if (id === 1529 && sites.get(17920)?.canopy) fence = stationFence;
  if (id === 3903 && sites.get(17874)?.morganEntry) fence = morganFence;
  if (id === 462 && sites.get(17900)?.mobilityHub) fence = hubFence;
  if (!fence && sites.get(17977)?.platform) fence = platformFences.get(id);
  return !!fence && path.length === fence.length && fence.every((x, i) => path[i] === x);
}

// Use the same height for shadows and distant silhouettes as at the curb.
export function districtHeight(b, active) {
  const study = districtStudy(b);
  if (study?.dependsOn && !active?.has(b[4])) return illustrationHeight(b);
  if (study?.supported) return study.sourcePeak;
  return study?.peak ?? study?.height ?? illustrationHeight(b);
}

export function districtLayer({
  fineRange,
  sites,
  group,
  near,
  x,
  y,
  streets,
  sky,
  field,
  mobile,
  ground,
  walk,
  terrain,
  riseAt,
}) {
  if (!sites?.size) return;
  const affected = new Map();
  group.userData.districtWalls = affected;
  const ownField = !field;
  field ??= roofField(near, x, y, mobile, (b) => {
    const design = sites.get(b[4]);
    return design?.peak ?? design?.height ?? (b[6]?.[4] || b[1] || 0);
  });
  const pens = facadeBatches(group, sky, field, mobile, "District");
  const details = ornaments(group);
  // Entry slabs and court paint sit below surveyed walks. Drape the
  // whole batch over the terrain after drawing the walls.
  const paving = ground && walk && new Batch(walk);
  if (paving) paving.alignSlabs = true;
  const material = districtWall(field, mobile);
  let painted = false;
  return {
    affected,
    field,
    sites,
    draw(b, faces, roof) {
      const row = b[4],
        study = sites.get(row);
      if (!study) return;
      // Distant extrusions still use these heights even when the window
      // batches have been culled. Disclose that on the parcel too.
      if (study.height || study.peak || study.soffit || study.supported) affected.set(row, study);
      const draw = drawings.get(row).draw;
      const frames = districtFrames(b, faces, study, streets);
      const extra = frontageOverlap(b, study);
      if (!frames.length) return;
      const paint = (tone, kind) => {
        const uv = [finishes.indexOf(kind), (row % 197) / 7];
        return { material, color: new T.Color(tone), uv: [uv, uv, uv] };
      };
      const art = paint(study.tone, study.kind);
      const crown = study.crown && paint(study.crown[1], study.crown[2]);
      const covered = new Map();
      let openCanopy = false;
      for (const { f, tris } of frames) {
        if (f.front && roof) {
          f.roof = roof;
          f.walls = faces;
        }
        // The street and the loading dock can differ by several feet.
        // Sample only when an entrance needs an explicit threshold.
        if (riseAt) f.rise = (a, d = 0) => riseAt(b, f.X + a * f.u + d * f.v, f.Y + a * f.v - d * f.u);
        f.mobile = mobile;
        f.dist = faceDistance(f, x, y);
        f.fine = f.dist < (fineRange ?? (mobile ? 105 : 195));
        if (f.dist > (mobile ? 405 : 570) + extra && !study.peak && !study.soffit && !study.supported && !study.canopy) continue;
        const pen = pens.writer(f);
        pen.form = details.writer(f);
        pen.apron = (path, tint = 0xf5f1ea, marking = false) => {
          if (!paving || f.base > 3 || f.dist > 315) return;
          const ring = path.flatMap(([a, b]) => [
            10 * (f.X + a * f.u + b * f.v),
            10 * (f.Y + a * f.v - b * f.u),
          ]);
          paving.plane([ring], marking ? 0.38 : 0.357, new T.Color(tint));
        };
        const custom = draw(f, pen, study);
        if (!custom && !frontage(f, pen, study)) continue;
        if (custom && study.canopy && f.front && roof?.length) openCanopy = true;
        const surface = f.tone != null || f.kind ? paint(f.tone ?? study.tone, f.kind ?? study.kind) : art;
        for (const face of tris) if (!covered.has(face)) covered.set(face, surface);
      }
      if (!covered.size) return;
      // The survey extrudes the Kendall canopy to grade. Only when the
      // illustrated supports and soffit were drawn, omit this block's copy
      // of those vertical triangles. Keep the roof, picking and solid
      // footprint for movement. The source mesh stays intact.
      if (openCanopy) faces.length = 0;
      for (const face of faces) {
        const upper = crown && face[0].every((p) => p[2] >= study.crown[0]);
        if (upper || study.blank || covered.has(face)) {
          face[2] = { ...face[2], district: upper ? crown : (covered.get(face) ?? art) };
          painted = true;
        }
      }
      affected.set(row, study);
      return true;
    },
    finish() {
      if (ground) {
        const bikes = cycleParking(sites, x, y, mobile, terrain);
        if (bikes) ground.add(bikes);
      }
      this.lettering = pens.finish();
      details.finish();
      if (!painted) material.dispose();
      if (paving?.ix.length) {
        paving.mount(ground, "Illustrated entrance paving");
        return ground.children.at(-1);
      }
    },
    dispose() {
      if (ownField) field.texture.dispose();
    },
  };
}
