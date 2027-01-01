// Code that Walk fetches when a view first needs it. walk.js imports the names
// below as usual. Each one holds a do-nothing answer until its pack loads, then
// the real function takes its place. The files in packs/ list what is in each pack.
import { supply } from "./walk-data.mjs";

// walk-build.mjs writes each pack's scripts and JSON here. The source modules
// can also run without a build, and then there is nothing to fetch ahead.
const built = "@@PACKS@@";
const manifest = typeof built === "string" ? {} : built;

const RETRY = 10000; // ms before a frame may ask again for a pack that failed
export function lazy(load, bind, { scripts = [], data = [] } = {}) {
  let loading = null, failed = -Infinity;
  const pack = {
    ready: false,
    load() {
      return loading ??= (async () => {
        // Ask for every script at once. Otherwise each one waits for its importer.
        for (const href of scripts) preload(href);
        await Promise.all(data.map(([file, version]) => supply(file, file + "?v=" + version)));
        const made = await load();
        // Walk may be published again while a page is open. A newer pack brings its own
        // copy of the shared code, which knows nothing about this page.
        if (made.supply && made.supply !== supply) throw Error("Walk has been updated. Reload the page.");
        bind(made);
        pack.ready = true;
        return pack;
      })().catch((e) => {
        loading = null;
        failed = performance.now();
        throw e;
      });
    },
    // For the frame loop. True once the pack is in, and quiet until then.
    want() {
      if (!pack.ready && !loading && performance.now() - failed > RETRY)
        pack.load().catch((e) => console.warn("Part of Walk could not load", e));
      return pack.ready;
    },
  };
  return pack;
}
// Something the visitor asked for that needs a pack first. They can change their
// mind while it loads. after() answers true only if this is still what they want.
export function request() {
  let turn = 0, waiting = false;
  return {
    get waiting() { return waiting; },
    cancel() {
      turn++;
      waiting = false;
    },
    async after(loading) {
      const mine = ++turn;
      waiting = true;
      try {
        await loading;
      } catch (e) {
        if (mine !== turn) return false;
        waiting = false;
        throw e;
      }
      if (mine !== turn) return false;
      waiting = false;
      return true;
    },
  };
}
const asked = new Set();
function preload(href) {
  if (asked.has(href) || typeof document === "undefined") return;
  asked.add(href);
  document.head.append(Object.assign(document.createElement("link"), { rel: "modulepreload", href }));
}

export let housesSteps, ensureTiles, modelFor, skylinePaint, setFacadeSharpness, shellInputs,
  hasHouse, hasModel, hasOpenings, hasCloseDetail, houseAddress, houseLook, modelNote, courtPaving, courtTree,
  fitCogswellBed, houseCourt, houseSeats, houseStreetView, modeledFence, photoGates;
export const models = lazy(() => import("./packs/models.mjs"), (m) => ({
  housesSteps, ensureTiles, modelFor, skylinePaint, setFacadeSharpness, shellInputs,
  hasHouse, hasModel, hasOpenings, hasCloseDetail, houseAddress, houseLook, modelNote, courtPaving, courtTree,
  fitCogswellBed, houseCourt, houseSeats, houseStreetView, modeledFence, photoGates,
} = m), manifest.models);

// Geometry draws none of these, but it builds its block with the same steps. The
// answers here are the ones each function gives when there is nothing to draw.
const nothing = () => {}, same = (_, rows) => rows;
// A building on a shared lot keeps its own door number in Geometry.
const doors = new Map((typeof OC_DOORS === "undefined" ? [] : OC_DOORS).map(([row, id, address]) => [row, { id, address }]));
export let gateOpenings = nothing, gates = [], courtPlantings = nothing, districtSeats = nothing,
  districtLayer = nothing, addLandmarks = same, landmarkFor = nothing, publishSummerFacades = nothing,
  buildPilot = () => [], mountPilot = () => new Set(), summerWater = nothing, flightPonds = nothing, yieldTraffic = nothing,
  setRiverConditions = nothing, refreshShore = nothing,
  districtStudy = (b) => doors.get(b[4])?.id === b[0] ? doors.get(b[4]) : undefined;
// The rest are only reached once state.plain is false, and nothing sets that
// before this pack is ready.
export let serviceFinish, summerTurfSteps, summerBank, summerPlantingSteps, summerGround, summerPonds,
  setWaterSurvey, distantHeight, skylineHeight, skylineStyle, campusCanopy, addDecks, houseOpenings,
  residentialFronts, elmwoodTrees, photoCrowns, clearYardDoors, fitCivicCrowns, squareLindens, windsorElm, auburnTree,
  useHouseShell, studyRoofs, exteriorSource, stationWork, districtSites, terraceLift, studyFor,
  estimatedHeight, bridgeBackdrop, avenueDistance, onAvenue, avenueLayerSteps, skylineSteps,
  isAvenueStudy, isNamedAvenueStudy, addHarvardSquare, drawnHere, oldPlaza, paveSquare, squareLamps,
  squareTrees, twinGlobe, prepareStata, useCampusModel, inTowerRange, westWalkSteps, groves,
  eastWalkSteps, streetMaterials, blendPaving, blockFinish, neighborhoodMaterials, rampGradeSteps,
  drawTactile, drawApproachSigns, stationApproaches, subwayEntrances, streetscapeSteps, longyWall, concordHiker, nearHiker, johnHarvard, downeySquare, lechmereStation,
  longfellowLift, longfellowPark, nearLongfellowPark,
  cambridgeCommon, nearCircle, civilWarMonument, jfkPark, nearPark, aldenLift, aldenPark, nearAlden, fieldLift, nearField, sacramentoField,
  charlesSumner, islandLift, nearSumner, linearPark, linearPath, pathLift, replacedPathFence,
  johnstonGate, nearJohnston, nearBurying, oldBuryingGround,
  nearWashingtonGate, washingtonGate,
  fortLift, fortWashington, nearFort,
  sheltersAt, railingRest, riverPath, matchingRailings,
  selectPilot, cityShapes, walkPilot, farCitySteps, aerialRoof, roofLevels, bostonSteps, neighborSteps;
export const drawings = lazy(() => import("./packs/drawings.mjs"), (m) => ({
  gateOpenings, gates, courtPlantings, districtSeats, districtLayer, addLandmarks, landmarkFor,
  publishSummerFacades, buildPilot, mountPilot, summerWater, flightPonds, yieldTraffic, setRiverConditions,
  refreshShore, districtStudy,
  serviceFinish, summerTurfSteps, summerBank, summerPlantingSteps, summerGround, summerPonds,
  setWaterSurvey, distantHeight, skylineHeight, skylineStyle, campusCanopy, addDecks, houseOpenings,
  residentialFronts, elmwoodTrees, photoCrowns, clearYardDoors, fitCivicCrowns, squareLindens, windsorElm, auburnTree,
  useHouseShell, studyRoofs, exteriorSource, stationWork, districtSites, terraceLift, studyFor,
  estimatedHeight, bridgeBackdrop, avenueDistance, onAvenue, avenueLayerSteps, skylineSteps,
  isAvenueStudy, isNamedAvenueStudy, addHarvardSquare, drawnHere, oldPlaza, paveSquare, squareLamps,
  squareTrees, twinGlobe, prepareStata, useCampusModel, inTowerRange, westWalkSteps, groves,
  eastWalkSteps, streetMaterials, blendPaving, blockFinish, neighborhoodMaterials, rampGradeSteps,
  drawTactile, drawApproachSigns, stationApproaches, subwayEntrances, streetscapeSteps, longyWall, concordHiker, nearHiker, johnHarvard, downeySquare, lechmereStation,
  longfellowLift, longfellowPark, nearLongfellowPark,
  cambridgeCommon, nearCircle, civilWarMonument, jfkPark, nearPark, aldenLift, aldenPark, nearAlden, fieldLift, nearField, sacramentoField,
  charlesSumner, islandLift, nearSumner, linearPark, linearPath, pathLift, replacedPathFence,
  johnstonGate, nearJohnston, nearBurying, oldBuryingGround,
  nearWashingtonGate, washingtonGate,
  fortLift, fortWashington, nearFort,
  sheltersAt, railingRest, riverPath, matchingRailings,
  selectPilot, cityShapes, walkPilot, farCitySteps, aerialRoof, roofLevels, bostonSteps, neighborSteps,
} = m), manifest.drawings);

export let riverParkSteps, illustrateBankSteps, localStreets, moored, parkwayTraffic;
export const riverside = lazy(() => import("./packs/riverside.mjs"), (m) => {
  ({ riverParkSteps, illustrateBankSteps, localStreets, moored, parkwayTraffic } = m);
  // Ponds may already share the shore texture, drawn without the park's own bank.
  refreshShore();
}, manifest.riverside);

export let placeView;
export const place = lazy(() => import("./packs/place.mjs"), (m) => ({ placeView } = m), manifest.place);

export let commuteCar, walkTraffic, walkTrains, CONSISTS, subwayPanel, subwayScene, frameSubway, walkBuses, stopStatus, walkGrandJunction,
  dailyBus, furnishPlaza, pavePlaza, createKaiju, lumber, playBlast, playStep;
export const extras = lazy(() => import("./packs/extras.mjs"), (m) => ({
  commuteCar, walkTraffic, walkTrains, CONSISTS, subwayPanel, subwayScene, frameSubway, walkBuses, stopStatus, walkGrandJunction,
  dailyBus, furnishPlaza, pavePlaza, createKaiju, lumber, playBlast, playStep,
} = m), manifest.extras);

export let makeUnderground;
export const underground = lazy(() => import("./packs/underground.mjs"), (m) => ({ makeUnderground } = m), manifest.underground);

export let photoLinks = () => [];
export const sources = lazy(() => import("./packs/sources.mjs"), (m) => ({ photoLinks } = m), manifest.sources);
