import { photoFinish } from "./summer-photos.mjs";
import { summerPreview } from "./summer-preview.mjs";
// Additional architecture on selected, previously generic Walk walls.
// The catalog identifies illustrations. It never patches the city records.
import { finishNow } from "./slices.mjs";
import { gravelLayer } from "./district-gravel.mjs";
import * as T from "three";
import { Batch } from "./ground.js";
import { facadeBatches } from "./avenue-batches.mjs";
import { roofField } from "./avenue-light.mjs";
import { illustrationHeight } from "./avenue-catalog.mjs";
import { isAvenueStudy, isNamedAvenueStudy } from "./avenue.mjs";
import { drawnOnFootprint, sharedPeak } from "./shared-peak.mjs";
import { districtFrames, faceDistance, openWallRuns } from "./district-frames.mjs";
import { districtWall, finishes } from "./district-wall.mjs";
import { cycleParking } from "./district-racks.mjs";
import { addFlag } from "./flag-cloth.mjs";
import { ornaments } from "./district-ornament.mjs";
import { frontage } from "./district-frontage.mjs";
import { wallSections } from "./shopfronts/arcade.mjs";
import * as harvard from "./district-harvard.mjs";
import * as mit from "./district-mit.mjs";
import * as kendall from "./district-kendall.mjs";
import * as subway from "./district-subway.mjs";
import * as squares from "./district-squares.mjs";
import * as riverside from "./district-riverside.mjs";
import * as magazine from "./district-magazine.mjs";
import * as dewolfe from "./district-dewolfe.mjs";
import * as taylorSquare from "./district-taylor-square.mjs";
import * as commander from "./district-commander.mjs";
import * as epworth from "./district-epworth.mjs";
import * as longy from "./district-longy.mjs";
import * as downey from "./district-downey.mjs";
import * as weld from "./district-weld.mjs";
import * as boatClub from "./district-boat-club.mjs";
import * as saintJohn from "./district-st-john.mjs";
import * as longfellow from "./district-longfellow.mjs";
import * as skatingClub from "./district-skating-club.mjs";
import { fences as parkFences, walls as parkWalls } from "./jfk-park.mjs";
import { fences as longfellowFences, walls as longfellowWalls } from "./longfellow-park.mjs";
import { fences as aldenFences, walls as aldenWalls } from "./alden-park.mjs";
import { fences as fieldFences } from "./sacramento-field.mjs";
import { fences as sumnerFences } from "./charles-sumner.mjs";
import { fences as fortFences } from "./fort-washington-survey.mjs";
import { walls as johnstonWalls } from "./johnston-gate.mjs";
import { walls as washingtonWalls } from "./washington-gate.mjs";
import { higherEd } from "./higher-ed/index.mjs";

import * as harvardArea from "./neighborhood-harvard.mjs";
import * as techArea from "./neighborhood-tech.mjs";
import * as eastArea from "./neighborhood-east.mjs";
import * as midArea from "./neighborhood-mid.mjs";
import * as westArea from "./neighborhood-west.mjs";
import * as shopfronts from "./shopfronts/index.mjs";
import * as civic from "./civic/index.mjs";

export const neighborhoods = [harvardArea, techArea, eastArea, midArea, westArea, shopfronts, civic];
export const districts = [harvard, mit, kendall, subway, squares, riverside, magazine, dewolfe,
  taylorSquare, commander, epworth, longy, downey,
  weld, boatClub, saintJohn, skatingClub, longfellow, ...higherEd, ...neighborhoods];
const drawings = new Map();
for (const district of districts)
  for (const [row, study] of Object.entries(district.studies)) {
    if (drawings.has(+row)) throw Error("Duplicate architectural study on row " + row);
    drawings.set(+row, { study, draw: district.draw });
  }

// Metadata lookups can still read the study with terrain switched off.
// Renderers pass the terrain setting for both the skyline and nearby walls.
export function districtStudy(b, terrainEnabled = true) {
  const study = drawings.get(b[4])?.study;
  if (!terrainEnabled && study?.requiresTerrain) return;
  // An exterior record keeps its name and source beside a study that allows it.
  if (!study || study.id !== b[0] || b[2] !== (study.type ?? "BLDG") || (b[9] && (!study.recorded || study.recorded !== b[9].name))) return;
  // Russell Street's corner shop shares an 83-foot fallback with its
  // neighbor. Only this unmeshed, automatically illustrated shop changes
  // here. A named Avenue illustration always takes precedence.
  if (isAvenueStudy(b) && (b[4] !== 18176 || isNamedAvenueStudy(b))) return;
  if ((study.height || study.soffit) && ((b[6] && !sharedPeak(b)) || study.sourceHeight !== b[1])) return;
  if (study.sourceParcels && JSON.stringify(b[5]) !== study.sourceParcels) return;
  if (study.ring && JSON.stringify(b[3]) !== study.ring) return;
  if (study.supported && (b[2] !== "OVHD-WALKWAY" || !b[6] || study.sourcePeak == null)) return;
  // Measured clearances and artwork based on a construction-stage mesh
  // are valid only while its acquisition date, top and footprint match.
  // Only a drawing made on this exact extrusion can use a missing
  // survey. Retire it as soon as a matched model becomes available.
  if (study.sourcePeak === null) {
    if ((b[6] && !sharedPeak(b)) || !study.ring || study.sourceDate !== null || study.sourceHeight !== b[1]) return;
  } else if (
    study.sourcePeak !== undefined &&
    (study.sourcePeak !== b[6]?.[4] || study.sourceDate !== b[6]?.[0] || study.sourceHeight !== b[1])
  ) return;
  return study;
}

// A wide shopfront can fill most of a street even two blocks away.
// Give those faces more overlap before reducing them to shell paint.
function frontageOverlap(b, study) {
  if (study.use !== "shop") return 0;
  const [l, s, r, n] = b.box;
  return Math.min(130, Math.max(0, Math.max(r - l, n - s) - 100));
}

// Decide before either the distant building worker or the waterfront can
// claim the same wall. When a City mesh is missing, leave its normal
// fallback intact rather than projecting surveyed details onto an extrusion.
export function districtSites(near, x, y, mobile, hasModel, owned, distantSites, terrainEnabled = true, drawRange = 0) {
  const sites = new Map();
  for (const b of near) {
    const study = districtStudy(b, terrainEnabled);
    if (!study || owned?.(b) || (b[6] && !drawnOnFootprint(b, study) && !hasModel(b[4]))) continue;
    const [l, s, r, n] = b.box;
    // Walk loads rectangular blocks. Keep each fitted study with its mesh
    // even at a corner of that block. Circuit uses its own distance budget.
    const dx = Math.max(l - x, x - r, 0), dy = Math.max(s - y, y - n, 0);
    const active = drawRange ? Math.max(dx, dy) <= drawRange
      : Math.hypot(dx, dy) < (mobile ? 350 : 505) + frontageOverlap(b, study);
    if (active || study.height || (study.peak && !study.fittedFallback) || study.soffit || study.supported || study.keepSilhouette) sites.set(b[4], study);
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

// Some industrial sites have their lowest wall in a downhill yard.
// Keep the measured datum through the switch to distant paint. A block
// may be discarded mid-build, so never write it to Walk's terrain cache.
export function districtSeats(near, distant, byRow, site) {
  if (!near) return;
  let placed;
  for (const drawings of [near, distant]) {
    if (!drawings) continue;
    for (const [row, study] of drawings) {
      if (study.surveyBase == null) continue;
      const b = byRow.get(row);
      if (!b || districtStudy(b) !== study) continue;
      const ordinary = site(b);
      (placed ??= new Map()).set(b, {
        ...ordinary,
        base: study.surveyBase,
        bottom: Math.min(ordinary.bottom, study.surveyBase),
      });
    }
  }
  return placed;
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
// The surveyed fence south of the boat club is absent from the photographs
// of December 26, 2026. See DISTRICT-RIVERSIDE.md.
const boathouseFence = [
  -10499,-73628,-10509,-73603,-10520,-73589,-10579,-73538,-10603,-73512,
  -10628,-73442,-10634,-73343,-10631,-73308,-10559,-73120,-10521,-72963,
];
// A survey-time perimeter stood across the powder magazine's front door. The
// December 2026 photographs show open paving. See walk/magazine-beach.md.
const magazineFence = [
  -8324,-81113,-8923,-81116,-8939,-81059,-8944,-80756,-8930,-80625,
  -8770,-80608,-8325,-80594,-8309,-80811,-8292,-81115,-8324,-81113,
];
// Generic low walls where DeWolfe Boathouse's plaza walls are now drawn from
// photographs. See walk/dewolfe-boathouse.md.
const boathouseWalls = new Map([
  [962, [11121,-89671,10986,-89656,10974,-89741]],
  [1012, [12565,-89677,12550,-89913]],
  [2278, [11214,-89843,11224,-89658]],
  [5289, [12362,-89661,12192,-89656]],
  [5290, [11645,-89625,11442,-89619]],
]);
// City fences redrawn from photographs as granite posts and rails.
const hikerFences = new Map([
  [9955, [-32781,2753,-32454,2160,-32526,2104,-32711,2236,-33072,2503]],
  [9956, [-33138,2551,-33362,2715,-33396,2747,-33404,2802,-33389,2856,-33263,2973,-33084,3126,-33032,3127,-32981,3105,-32945,3054,-32825,2832]],
]);
// City fences redrawn from photographs as granite posts and rails.
const commonFences = new Map([
  [10168, [-26952,-5283,-26867,-5381,-26798,-5455,-26713,-5532,-26628,-5601,-26555,-5651,-26371,-5766,-26036,-5959,-25866,-6064,-25769,-6119]],
  [10169, [-25696,-6167,-25329,-6373,-25100,-6513,-24483,-6876,-24083,-7118,-23965,-7185]],
]);
// Generic pickets around the First Church lawns. The photograph of December
// 27, 2026 shows wooden split rails there, drawn with the church.
const churchFences = new Map([
  [10156, [-28704,-4093,-28601,-4259,-28465,-4463,-28677,-4562]],
  [10157, [-28628,-4674,-28403,-4563,-28160,-4941,-28122,-5013,-28112,-5069,-28118,-5097,-28135,-5136,-28159,-5171,-28197,-5203,-28527,-5317,-28581,-5182]],
]);
// The former schoolyard wall runs through the new lobby on Vassal Lane.
const schoolWall = [-75857,22943,-75847,22658,-75314,22410,-75195,22497];
export function stationWork(sites, id, kind, path) {
  if (kind?.endsWith("WALL") && sites?.longfellowPark && longfellowWalls.has(id)) {
    const wall = longfellowWalls.get(id);
    return path.length === wall.length && wall.every((x, i) => path[i] === x);
  }
  if (kind?.endsWith("WALL") && sites?.johnston && johnstonWalls.has(id)) {
    const wall = johnstonWalls.get(id);
    return path.length === wall.length && wall.every((x, i) => path[i] === x);
  }
  if (kind?.endsWith("WALL") && sites?.washingtonGate && washingtonWalls.has(id)) {
    const wall = washingtonWalls.get(id);
    return path.length === wall.length && wall.every((x, i) => path[i] === x);
  }
  if (kind?.endsWith("WALL") && sites?.park && parkWalls.has(id)) {
    const wall = parkWalls.get(id);
    return path.length === wall.length && wall.every((x, i) => path[i] === x);
  }
  if (kind?.endsWith("WALL") && sites?.get(5866) === civic.studies[5866] && civic.prisonWall(id, kind, path))
    return true;
  if (kind?.endsWith("WALL") && sites?.alden && aldenWalls.has(id)) {
    const wall = aldenWalls.get(id);
    return path.length === wall.length && wall.every((x, i) => path[i] === x);
  }
  if (kind === "WALL" && civic.courtWalls.has(id) && sites?.get(17483) === civic.studies[17483]) {
    const wall = civic.courtWalls.get(id);
    return path.length === wall.length && wall.every((x, i) => path[i] === x);
  }
  if (kind === "WALL" && id === 5965 && sites?.get(6445) === civic.studies[6445])
    return path.length === civic.sixthWall.length && civic.sixthWall.every((x, i) => path[i] === x);
  if (kind === "WALL" && id === 6052 && sites?.get(14885) === civic.studies[14885])
    return path.length === civic.mosesWall.length && civic.mosesWall.every((x, i) => path[i] === x);
  if (kind === "WALL" && id === 4805 && sites?.get(18016) === civic.studies[18016])
    return path.length === schoolWall.length && schoolWall.every((x, i) => path[i] === x);
  if (kind?.endsWith("WALL") && sites?.get(5)?.plazaWalls) {
    const wall = boathouseWalls.get(id);
    return !!wall && path.length === wall.length && wall.every((x, i) => path[i] === x);
  }
  if (!sites || kind !== "FENCE") return false;
  let fence;
  if (id === 16655 && sites.get(6195) === civic.studies[6195]) fence = civic.beehiveFence;
  if (civic.beginnersRails.has(id) && sites.get(6269) === civic.studies[6269]) fence = civic.beginnersRails.get(id);
  if (civic.courtRails.has(id) && sites.get(6300) === civic.studies[6300]) fence = civic.courtRails.get(id);
  if (id === 11501 && sites.get(6421) === civic.studies[6421]) fence = civic.fifthRail;
  if (civic.fourthRails.has(id) && sites.get(6489) === civic.studies[6489]) fence = civic.fourthRails.get(id);
  if (civic.admissionRails.has(id) && sites.get(6551) === civic.studies[6551]) fence = civic.admissionRails.get(id);
  if (id === 15994 && sites.get(13067) === civic.studies[13067]) fence = civic.poolFence;
  if (id === 18041 && sites.get(14885) === civic.studies[14885]) fence = civic.mosesFence;
  if (id === 2394 && sites.get(14585) === civic.studies[14585]) fence = civic.schoolFence;
  if (id === 3368 && sites.has(3751)) fence = boathouseFence;
  if (id === 1529 && sites.get(17920)?.canopy) fence = stationFence;
  if (id === 3903 && sites.get(17874)?.morganEntry) fence = morganFence;
  if (id === 462 && sites.get(17900)?.mobilityHub) fence = hubFence;
  if (sites.hiker && hikerFences.has(id)) fence = hikerFences.get(id);
  if (sites.common && commonFences.has(id)) fence = commonFences.get(id);
  if (longfellow.fences.has(id) && sites.get(8639)?.lattice) fence = longfellow.fences.get(id);
  if (sites.longfellowPark && longfellowFences.has(id)) fence = longfellowFences.get(id);
  if (sites.park && parkFences.has(id)) fence = parkFences.get(id);
  if (sites.alden && aldenFences.has(id)) fence = aldenFences.get(id);
  if (sites.sumner && sumnerFences.has(id)) fence = sumnerFences.get(id);
  if (sites.fort && fortFences.has(id)) fence = fortFences.get(id);
  if (sites.field && fieldFences.has(id)) fence = fieldFences.get(id);
  if (churchFences.has(id) && sites.get(8513)?.railFence) fence = churchFences.get(id);
  if (id === 3995 && sites.get(3504)) fence = magazineFence;
  if (!fence && sites.get(17977)?.platform) fence = platformFences.get(id);
  return !!fence && path.length === fence.length && fence.every((x, i) => path[i] === x);
}

// The survey closes a covered porch down to grade. Set its outer wall back by
// f.recess feet, or leave out an f.omit end. Copy the moved vertices so the
// source mesh, picking and the solid footprint for movement stay as they were.
export function openPorch(faces, opened) {
  if (!opened.size) return;
  const kept = [];
  for (const face of faces) {
    const f = opened.get(face);
    if (f?.omit) continue;
    // A stepped arcade can split a face at the lintel and at each return.
    if (typeof f?.recess === "function") kept.push(...f.recess(face));
    else kept.push(f ? face.with(0, face[0].map(([x, y, z]) => [x - f.v * f.recess, y + f.u * f.recess, z])) : face);
  }
  faces.splice(0, faces.length, ...kept);
}

// Fit the upper and lower finishes to the same surveyed wall. Preserve
// the existing surface between the non-overlapping bands, including at
// the foot of any part of the wall that meets a neighbouring wing.
export function returnBands(f, bands) {
  const zones = [];
  let edge = -Infinity;
  for (const [left, right, top, finish] of bands) {
    if (left > edge) zones.push([edge, left, -Infinity, Infinity, 0]);
    zones.push([left, right, top, Infinity, 0], [left, right, -Infinity, top, 0, finish]);
    edge = right;
  }
  zones.push([edge, Infinity, -Infinity, Infinity, 0]);
  return wallSections(f, zones);
}

// Use the same height for shadows and distant silhouettes as at the curb.
export function districtHeight(b, active, plain = false, terrainEnabled = true) {
  const study = districtStudy(b, terrainEnabled);
  if (plain && study?.keepSummerRoof) return illustrationHeight(b);
  if ((study?.dependsOn || study?.activeHeightOnly) && !active?.has(b[4])) return illustrationHeight(b);
  if (study?.supported) return study.sourcePeak;
  return study?.peak ?? study?.height ?? illustrationHeight(b);
}

// Small walkable terraces can stand several feet above the interpolated
// terrain. Keep camera height local to the same frames that drew them.
// Wall collision, underlying terrain and the Geometry view stay intact.
export function terraceLift(terraces, x, y, ground) {
  let lift = 0;
  for (const { X, Y, u, v, level, base } of terraces) {
    const a = x - X, b = y - Y;
    const surface = level(a * u + b * v, a * v - b * u);
    if (surface != null) lift = Math.max(lift, base + surface - ground - 0.36);
  }
  return lift;
}

// Match the material selectors in sidewalkStone. Stripes use pigment
// with a little surface grain, just like a painted school yard.
const pavingFinishes = new Map([["stripe", -1], ["brick", 2], ["asphalt", 3], ["bed", 4], ["play", 5], ["inlay", 5]]);

export function districtLayer({
  fineRange,
  drawRange = 0,
  overlap = 0,
  trimCell,
  sites,
  group,
  near,
  roofRows = near,
  x,
  y,
  streets,
  sky,
  field,
  mobile,
  ground,
  textured = false,
  walk,
  terrain,
  riseAt,
}) {
  if (!sites?.size) return;
  const affected = new Map();
  const terraces = [];
  group.userData.districtWalls = affected;
  const ownField = !field;
  field ??= roofField(roofRows, x, y, mobile, (b) => {
    const design = sites.get(b[4]);
    return design?.peak ?? design?.height ?? (b[6]?.[4] || b[1] || 0);
  });
  const trimEnd = overlap && fineRange > overlap + 90 ? fineRange - overlap - 10 : 0;
  const pens = facadeBatches(group, sky, field, mobile, "District", trimCell, trimEnd);
  const details = ornaments(group),
    loose = ornaments(group, true);
  // Entry slabs and court paint sit below surveyed walks. Drape the
  // whole batch over the terrain after drawing the walls.
  const paving = ground && walk && new Batch(walk);
  if (paving) paving.alignSlabs = true;
  const gravel = ground && gravelLayer();
  const photographs = summerPreview && textured;
  const material = districtWall(field, mobile, photographs);
  let painted = false, screens, courtPaving;
  return {
    affected,
    terraces,
    field,
    sites,
    draw(b, faces, roof, pendingRoof) {
      const row = b[4],
        study = sites.get(row);
      if (!study) return;
      // Distant extrusions still use these heights even when the window
      // batches have been culled. Disclose that on the parcel too.
      if (study.height || study.peak || study.soffit || study.supported || study.keepSilhouette) affected.set(row, study);
      const draw = drawings.get(row).draw;
      const frames = districtFrames(b, faces, study, streets);
      const extra = drawRange ? 0 : frontageOverlap(b, study);
      if (!frames.length) return;
      // All walls and roof panels of an open structure must agree. If a
      // tile changes, keep the complete shell, including the end walls.
      const panels = study.openRoof?.(frames, roof);
      if (study.openRoof && (!panels?.length || !panels.every(t => pendingRoof?.has(t)))) return;
      const paint = (tone, kind) => {
        const index=finishes.indexOf(kind);
        const uv = [photographs && kind===study.kind ? photoFinish(b,index) : index, (row % 197) / 7];
        return { material, color: new T.Color(tone), uv: [uv, uv, uv] };
      };
      const art = paint(study.tone, study.kind);
      const crown = study.crown && paint(study.crown[1], study.crown[2]);
      const covered = new Map(),
        opened = new Map();
      let openCanopy = false;
      for (const { f, tris } of frames) {
        if (f.front && roof) {
          f.roof = roof;
          f.walls = faces;
        }
        // The street and the loading dock can differ by several feet.
        // Sample only when an entrance needs an explicit threshold.
        if (riseAt) f.rise = (a, d = 0) => riseAt(b, f.X + a * f.u + d * f.v, f.Y + a * f.v - d * f.u);
        if (f.front) f.waterOffset = ground?.userData?.waterOffset;
        f.mobile = mobile;
        // A walker can be a whole stride closer than the loading point.
        // Let the individual studies budget their window bars and door
        // details for that nearest view. Keep the footprint checks local.
        // A setback tower is drawn by its front face, even on the
        // far side of a large block. Its rear fins can be the closest
        // part of the building when approaching from behind.
        const [l, s, r, n] = b.box;
        const distance = drawRange && f.front && study.peak
          ? Math.hypot(Math.max(l - x, x - r, 0), Math.max(s - y, y - n, 0))
          : faceDistance(f, x, y);
        f.dist = Math.max(0, distance - overlap);
        f.fine = distance < (fineRange ?? (mobile ? 105 : 195));
        // Keep the wall finish on all sides of an active Walk study.
        // The rear or a long return can cross the frame cutoff before
        // the rest of the building, changing its color in a single frame.
        if (!drawRange && distance > (mobile ? 405 : 570) + extra && !study.peak && !study.soffit && !study.supported && !study.canopy && !panels) continue;
        const pen = pens.writer(f);
        // Only an active bathhouse drawing supplies a basin. Ground has
        // already been draped, so seat the water once at the building base.
        if (f.front && ground && sky && study.poolSurface) {
          const base = f.rise ? terrain.elevationAt(f.X, f.Y) - f.rise(0, 0) : 0;
          const pool = study.poolSurface(f, base, sky, pen);
          ground.add(pool);
          this.poolTime = pool.userData.clock;
        }
        pen.form = details.writer(f);
        if (study.screenFinish && f.front) {
          // Screen paths include their own continuous footing. The
          // terrain pass must not add another skirt to the same faces.
          screens ??= ornaments(group, true, material);
          pen.screen = screens.writer(f, art.uv[0]);
          courtPaving ??= ornaments(group, true, material);
          pen.pavement = courtPaving.writer(f, art.uv[0]);
          f.screenWalls = streets?.perimeters?.walls;
        }
        if (summerPreview && textured && study.photoDetails && ground && sky) study.photoDetails(f, group);
        pen.object = loose.writer(f);
        pen.flag = (...cloth) => addFlag(group, f, ...cloth);
        pen.apron = (path, tint = 0xf5f1ea, marking = false, finish) => {
          // A long apron can reach much closer than its wall. Use the
          // same camera allowance as the doors and columns above it.
          if (!paving || f.base > 3 || f.dist > 315) return;
          const ring = path.flatMap(([a, b]) => [
            10 * (f.X + a * f.u + b * f.v),
            10 * (f.Y + a * f.v - b * f.u),
          ]);
          // Use the same brick joints and planting beds as the mapped walks.
          // These may share a batch with painted and plain entrance slabs.
          paving.kind = pavingFinishes.get(finish) ?? (study.paintedYard ? -1 : 0);
          if (paving.kind) paving.types ??= Array(paving.pos.length / 3).fill(0);
          const axis = finish === "brick" ? study.brickAxis : undefined;
          // A line on a surfaced court sits above both the mapped path
          // and its illustrated finish.
          paving.plane([ring], finish === "stripe" || finish === "inlay" ? 0.403 : marking ? 0.38 : 0.357, new T.Color(tint), axis);
        };
        pen.gravel = (...strip) => {
          if (gravel && f.base <= 3 && f.dist <= 400) gravel.writer(f)(...strip);
        };
        const custom = draw(f, pen, study);
        if (!custom && study.returns) {
          // Some studies suppress the standard wall grid but describe
          // their own secondary elevations. Clip these at adjoining
          // wings before fitting the bays to the remaining width.
          const bands = [];
          for (const side of openWallRuns(b, f, near)) {
            const wall = pens.writer(side);
            wall.form = details.writer(side);
            const offset = (side.X - f.X) * f.u + (side.Y - f.Y) * f.v;
            for (const [left, right, top, tone] of study.returns(side, wall) ?? []) {
              bands.push([offset + left, offset + right, side.base + top, paint(tone, study.kind)]);
            }
          }
          if (bands.length) f.recess = returnBands(f, bands);
        } else if (!custom && !frontage(f, pen, study)) continue;
        if (f.walkLevel || (f.dockLevel && terrain)) {
          const { X, Y, u, v, dockLevel } = f;
          const base = f.rise ? terrain.elevationAt(X, Y) - f.rise(0, 0) : 0;
          if (f.walkLevel) terraces.push({ X, Y, u, v, level: f.walkLevel, base });
          // Unlike a terrace, the boat landing may be below the ground grid.
          if (dockLevel) this.dockHeight = (east, north) => {
            const a = east - X, b = north - Y;
            const height = dockLevel(a * u + b * v, a * v - b * u);
            return height == null ? null : base + height;
          };
        }
        if (custom && study.canopy && f.front && roof?.length) openCanopy = true;
        const surface = f.tone != null || f.kind ? paint(f.tone ?? study.tone, f.kind ?? study.kind) : art;
        for (const face of tris) if (!covered.has(face)) covered.set(face, surface);
        if (f.omit || f.recess) for (const face of tris) opened.set(face, f);
      }
      if (!covered.size) return;
      if (panels) for (const panel of panels) pendingRoof.delete(panel);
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
      openPorch(faces, opened);
      affected.set(row, study);
      return true;
    },
    finish() {
      return finishNow(this.finishSteps());
    },
    *finishSteps() {
      if (ground) {
        const bikes = cycleParking(sites, x, y, mobile, terrain, overlap);
        if (bikes) ground.add(bikes);
        this.parking = bikes?.userData;
        yield;
      }
      this.lettering = yield* pens.finishSteps();
      yield;
      details.finish();
      screens?.finish();
      courtPaving?.finish({ pavement: true });
      yield;
      loose.finish();
      if (!painted) material.dispose();
      this.gravel = gravel?.mount(ground);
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
