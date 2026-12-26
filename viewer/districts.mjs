// Additional architecture on selected, previously generic Walk walls.
// The catalog identifies illustrations. It never patches the city records.
import * as T from "three";
import { Batch } from "./ground.js";
import { facadeBatches } from "./avenue-batches.mjs";
import { roofField } from "./avenue-light.mjs";
import { illustrationHeight } from "./avenue-catalog.mjs";
import { isAvenueStudy } from "./avenue.mjs";
import { districtFrames, faceDistance } from "./district-frames.mjs";
import { districtWall, finishes } from "./district-wall.mjs";
import { cycleParking } from "./district-racks.mjs";
import { ornaments } from "./district-ornament.mjs";
import { frontage } from "./district-frontage.mjs";
import * as harvard from "./district-harvard.mjs";
import * as mit from "./district-mit.mjs";
import * as kendall from "./district-kendall.mjs";
import * as squares from "./district-squares.mjs";

export const districts = [harvard, mit, kendall, squares];
const drawings = new Map();
for (const district of districts)
  for (const [row, study] of Object.entries(district.studies)) {
    if (drawings.has(+row)) throw Error("Duplicate architectural study on row " + row);
    drawings.set(+row, { study, draw: district.draw });
  }

export function districtStudy(b) {
  const study = drawings.get(b[4])?.study;
  if (!study || study.id !== b[0] || b[2] !== (study.type ?? "BLDG") || b[9] || isAvenueStudy(b)) return;
  if ((study.height || study.soffit) && (b[6] || study.sourceHeight !== b[1])) return;
  return study;
}

// Decide before either the distant building worker or the waterfront can
// claim the same wall. When a City mesh is missing, leave its normal
// fallback intact rather than projecting surveyed details onto an extrusion.
export function districtSites(near, x, y, mobile, hasModel, owned) {
  const sites = new Map();
  for (const b of near) {
    const study = districtStudy(b);
    if (!study || owned?.(b) || (b[6] && !hasModel(b[4]))) continue;
    const [l, s, r, n] = b.box;
    const distance = Math.hypot(Math.max(l - x, x - r, 0), Math.max(s - y, y - n, 0));
    if (study.height || study.soffit || distance < (mobile ? 350 : 505)) sites.set(b[4], study);
  }
  return sites;
}

// A survey-time construction fence intersects the completed station.
// Fence and retaining wall IDs can coincide. Check the full run too.
const stationFence = [
  70258, -56773, 70186, -57470, 69755, -57421, 69829, -56696, 69687, -56565, 69565, -56533,
];
export function stationWork(sites, id, kind, path) {
  return (
    id === 1529 &&
    kind === "FENCE" &&
    !!sites?.get(17920)?.canopy &&
    path.length === stationFence.length &&
    stationFence.every((x, i) => path[i] === x)
  );
}

// Use the same height for shadows and distant silhouettes as at the curb.
export function districtHeight(b) {
  const study = districtStudy(b);
  return study?.peak ?? study?.height ?? illustrationHeight(b);
}

export function districtLayer({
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
  // Only fill the gap from a drawn entrance to the pavement. Keep these
  // slabs under the surveyed walks and follow the terrain separately.
  const paving = ground && walk && new Batch(walk);
  if (paving) paving.alignSlabs = true;
  const material = districtWall(field, mobile);
  let painted = false;
  return {
    affected,
    sites,
    draw(b, faces, roof) {
      const row = b[4],
        study = sites.get(row);
      if (!study) return;
      // Distant extrusions still use these heights even when the window
      // batches have been culled. Disclose that on the parcel too.
      if (study.height || study.soffit) affected.set(row, study);
      const draw = drawings.get(row).draw;
      const frames = districtFrames(b, faces, study, streets);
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
        f.fine = f.dist < (mobile ? 105 : 195);
        if (f.dist > (mobile ? 405 : 570) && !study.peak && !study.soffit && !study.canopy) continue;
        const pen = pens.writer(f);
        pen.form = details.writer(f);
        pen.apron = (path, tint = 0xf5f1ea) => {
          if (!paving || f.base > 3 || f.dist > 315) return;
          const ring = path.flatMap(([a, b]) => [
            10 * (f.X + a * f.u + b * f.v),
            10 * (f.Y + a * f.v - b * f.u),
          ]);
          paving.plane([ring], 0.357, new T.Color(tint));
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
      pens.finish();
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
