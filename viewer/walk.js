import { flagMotion } from "./flag-motion.mjs";
import { animalClock, wildlife, wildlifeStops, enterHabitat } from "./wildlife.mjs";
import { riverPortrait, riverZoom } from "./summer-river.mjs";
import { onPhotoLoad, appendPhotos } from "./summer-photos.mjs";
import { review } from "./summer-review.mjs";
import { performanceBudget } from "./summer-performance.mjs";
import { riverTile, riverSightlines, retainRiverStudies } from "./summer-sightlines.mjs";
import { summerPreview, graphics } from "./summer-preview.mjs";
import { summerCanopy, summerTime } from "./summer-canopy.mjs";
import { summerLight, summerSky } from "./summer-light.mjs";
import { covers } from "./walk-parcel.mjs";
import { campusGate, beaver } from "./mit-beaver.mjs";
import { walkWaterfront, waterfrontProfile } from "./walk-waterfront.mjs";
import { describe as describeRiver, gauge, live as liveRiver, lookConditions } from "../river/conditions.mjs";
import { campusFade, parkFade, parkRange, parkWeight } from "./walk-groves.mjs";
import { streetCanopy } from "./walk-canopy.mjs";
import { visibleTrim } from "./window-mask.mjs";
import { groundJobs } from "./walk-ground.mjs";
import { uploadSteps } from "./walk-upload.mjs";
import { seatEnvelopeGround } from "./envelope-ground.mjs";
import { showChecks } from "./site-checks.mjs";
import { scenarioPanel, wireProposal } from "./scenarios.mjs";
import { canopyLight, autumnVerge } from "./avenue-verge.mjs";
import { figureBatch, streetsideLife } from "./streetside-life.mjs";
import { crewFleet } from "./rowing-crews.mjs";
import { streetFigure } from "./streetside-figure.mjs";
import { skid, movingInTraffic } from "./street-physics.mjs";
import { RANGE, SHOULDER, createMotion, facing, fly, followCamera, footSpeed, gaitOf, leap, loadWalker, saveWalker, createTrunks, steer, stepMotion, trail } from "./walker.mjs";
import { dogFor, dogs } from "./walk-dogs.mjs";
import { walkerPanel } from "./walker-panel.mjs";
import { frameWardrobe, wardrobeGaze } from "./wardrobe-camera.mjs";
import { blinkAt } from "./walker-gait.mjs";
import { parkTrees } from "./memorial-park.mjs";
import { createFooting, levelSurfaces } from "./walker-footing.mjs";
import { waterRecovery, wheelStep } from "./water-recovery.mjs";
import { spelling } from "./kaiju-word.mjs";
import { streetContact } from "./street-contact.mjs";
import { nearBrook } from "./avenue-brook.mjs";
import { boathouseGrove } from "./district-riverside.mjs";
import { projectSources } from "./commercial.mjs";
import { districtStops, districtStop, districtFocus } from "./district-stops.mjs";
import { drawnOnFootprint } from "./shared-peak.mjs";
import { avenueStops, avenuePlace } from "./avenue-route.mjs";
import { bridgeAt, bridgeLink, matchBridges, namesBridge } from "./bridge-search.mjs";
import { stride, walkDetail, avenueRange, corridorWeight, streetDensity, shadowTile, snapShadow, shadowFade, streetShadows, needsBlock, outsideOverlap, ridingReach, aimAhead, farDensity, farReach } from "./walk-visibility.mjs";
import { places, placeFor, placeKey, matchPlaces, nearbyPlace, streetEntry } from "./places.mjs";
import { networkViewer, modes as gridModes } from "./city-layers.js";
import { utilityViewer, transparentStreet } from "./river-cutaway.js";
import { riverPatch, walkingHeight } from "./river-street.js";
import { bearing as riverYaw, grid as riverGrid, onBlock, sidewalk, stops } from "./river-route.mjs";
import { nearHarvard, squareBuilding } from "./harvard-square-data.mjs";
import { landmarks } from "./campus/landmark-names.mjs";
import { createFoundryFront, foundryDoor, foundryLot, foundryPhoto, foundryRow, oldFence,
  isFoundry, oldVestibule } from "./foundry.mjs";
import { reflectSky } from "./window-sky.js";
import { recordsFor } from "./walk-records.js";
import { setWallFinish } from "./oc-materials.js";
import { crossingView } from "./crossing-views.mjs";
import { afterRain, precipitation } from "./rain.js";
import { createAtmosphere } from "./atmosphere.mjs";
import { createLighting, lightName } from "./lighting.js";
import { watchLiveWeather, resolveLiveLook } from "./live-weather.js";
import { createSkyMenu } from "./sky-menu.mjs";
import { createTimeMachine } from "./time-machine.mjs";
import { westNear, westBuilding, replacedFence, towerBarrier, world as mitWorld } from "./campus/west-plan.mjs";
import { eastNear, eastBuilding } from "./campus/east-plan.mjs";
import { hacks, linkedHack } from "./dome-stories.mjs";
import { galleryView, mountGallery } from "./dome-gallery.mjs";
import { domeCamera, domeStop, domeViews, finishCrown, mountCruiser, showsCruiser } from "./dome-hack.mjs";
import { createTimedSky } from "./timed-sky.mjs";
import { createStarField } from "./sky-stars.mjs";
import { skyURL, skyView } from "./sky-clock.mjs";
import { dataFile, readCity } from "./context.js";
import { addressesByLot, buildingAddressList, createSearch, norm, placeAddressTip, splitAddress } from "./addresses.mjs";
import { layerValue, setLayer, artLink, pavementCloseup, bikeLink, linkedBuilding, lotLink, onLot, pointViewLink, searchTarget, viewLink, walkSettings, watchWalkLinks } from "./links.mjs";
import { envelopeMesh, envelopeNotes, envelopeSources } from "./envelope.mjs";
import { permitCard, permitLines, permitNamed, permitsFor, permitSites, permitSteps, permitURL } from "./permits.mjs";
import { permitModel } from "./permit-model.mjs";
import { massingFor, massingNotes } from "./massing.mjs";
import { massingModel } from "./massing-model.mjs";
import * as T from "three";
import earcut from "earcut";
import { createNavigator } from "./navigation.mjs";
import { nearbyJunction } from "./walk-map-location.mjs";
import { faster, followTurn, turnLabel, walkRate } from "./walking.mjs";
import { alongPath, bearing, courtFoot, createWalls, look, rejoin, pressMovement } from "./roam.mjs";
import {
  BIKE_EYE_HEIGHT,
  WALK_EYE_HEIGHT,
  bikeInput,
  cameraRoll,
  createBikeState,
  resetBike,
  rigPose,
  ringBell,
  speedMph,
  stepBike,
  treadPath,
} from "./bike.mjs";
import { finishNow, resumeSoon, runSlices } from "./slices.mjs";
import { drawGroundSteps } from "./ground.js";
import { nearDeck, riverWall } from "./harvard-deck.mjs";
import { riverBank, nearBasin } from "./river-level.mjs";
import { buildingSite, createTerrain, drapeGeometry, drapeGeometrySteps, drapeGroundSteps, drapeDetails, drapeDetailsSteps, drapeSquareDetails, drapePropsSteps, drapeTreeSteps, seatBuildingsSteps } from "./terrain.js";
import { materials, sky, clamp } from "./finishes.js";
import { art } from "./architecture.js";
import { blockRetirement, dispose, disposeMaterials, publishReused } from "./dispose.js";
import { addExtraTrees, treeIndex, treeCard, treeHit, yardTrees } from "./tree-records.mjs";
import extraTrees from "../tree-models/extra-trees.json" with { type: "json" };
import { generateTreeSteps, greenery } from "./green.js";
import { treeShapes } from "./tree-mesh.mjs";
import { TRIANGLE_FLOATS } from "./building-geometry.mjs";
import { geometryJobs } from "./geometry-jobs.mjs";
import { buBridge, bridgeDistance, nearBridge, shareRailway } from "./bu-bridge.mjs";
import { eliotUnderpass } from "./eliot-bridge.mjs";
import { besideTracks, belowLongfellow, clearing as longfellowGround } from "./longfellow-bridge.mjs";
import { bridgeBarriers } from "./bridge-barriers.mjs";
import { riverCrossings, walkSurface } from "./walk-surface.mjs";
import { esplanadeOpen } from "./esplanade.mjs";
import { name as newell, near as nearNewell, clearing as newellGround, newellBoathouse } from "./newell-boathouse.mjs";
import { riverDistance, lakeDistance, nearMemorial, memorialDistance, memorialRecords, courtBuildings } from "./memorial-bounds.mjs";
import { streetViewURL, gridHeading } from "./streetlinks.mjs";
import { createTrips } from "./trips.js";
import { crownSize } from "./distant-trees.mjs";
import { createCrowns, frameBoat, frameChase, frameResponse, frameRide, rideHeading, seatRide, setRiderView, tripSeat } from "./ride-camera.js";
import { trafficSound } from "./traffic-sound.mjs";
import { Held, rideControls } from "./ride-controls.js";
import { screenshotMode } from "./screenshot-mode.mjs";
import { airTraffic, flyby, frameFlight, presetStart } from "./walk-air.mjs";
import { fleet } from "./flight-paths.mjs";
import { flightLandmarks, landmarkInView } from "./flight-landmarks.mjs";
import { walkingLanding } from "./drone-landing.mjs";
import { AIR_CEILING, CEILING, atFlightEdge, column, droneCamera, droneExit, flyDrone, GEAR, launch, mph, sticks } from "./drone.mjs";
import { droneModel, roofMap } from "./drone-model.mjs";
import { flightContacts } from "./flight-obstacles.mjs";
import { crashLanding, strikeBridge } from "./drone-impacts.mjs";
import { farGround } from "./drone-ground.mjs";
import { distantBoston } from "./boston-distance.mjs";
import { regionView } from "./region.mjs";
import { neighborhood } from "./towns.mjs";
import { clear, haze, openAir } from "./river-haze.mjs";
import { isCharles } from "./charles.mjs";
import { walkBikes, roadway, buildingObstacles } from "./walk-bikes.js";
import { bikeExit, nearbyBike } from "./bike-entry.mjs";
import { bikeCard } from "./bikes.js";
import { staleReport, trainCard } from "./rail.js";
import { yachtTraffic } from "./basin-cruisers.mjs";
import { riverCrews } from "./walk-crews.mjs";
import { quadOuting } from "./quad-outing.mjs";
import { dockApproach, landingHeight, landingStep } from "./riverside-landing.mjs";
import { techDinghies } from "./tech-dinghies.mjs";
import { cambridgeClock, carTime } from "../traffic/model.mjs";
import { samples as responseSamples } from "./response-rates.mjs";
import { MPH, PLAID_NAME, PLAID_LIMIT, plaidSpot } from "./plaid.mjs";
import { curbCar, carCandidate, inCar } from "./car-entry.mjs";
import { vehicleKey, closestVehicle } from "./vehicle-key.mjs";
import { subwayLanding } from "./subway-landing.mjs";
import { rates, subwayClock } from "./subway-time.mjs";
import { DAY_NAMES, readCars } from "./cars-link.mjs";
import { trafficPanel, linkedTrafficTime } from "./traffic-panel.mjs";
import { ridersPanel } from "./riders-panel.mjs";
import { bikeCity, readRiders, walkRiders } from "./walk-riders.js";
import { lanes } from "../bikes/ride.mjs";
import { bikeGraph, createRouter } from "./commute-route.mjs";
import { bikePath, buildPath, createSurfaces } from "./commute-path.mjs";
import { allowance, createCommute, drawnSpeed, nextBlock, rollBike, substeps, tripInstant, tripStatus, turnRate, duck, underBridge } from "./commute.mjs";
import { createTripMap, drawRoute } from "./commute-map.mjs";
import { dailyLifeSteps, travelPath, localSeconds } from "./daily-life.mjs";
import { walkBeside, addNeighbor } from "./neighbor-walk.mjs";
import { createDailyPanel } from "./daily-panel.mjs";
import { createCommutePanel } from "./commute-panel.mjs";
import { bikeKeys, driveInput } from "./commute-guide.mjs";
import { destinationPanel } from "./commute-now.mjs";
import { busCard } from "./bus.js";
import { carFreeData, nearSquare, version, viewName, visiblePlaza } from "./car-free.js";
import { clearView, walkStorefronts } from "./walk-storefronts.js";
import { labelMaterials } from "./label-materials.mjs";
// These arrive in packs, after the first view asks for them (walk-packs.mjs).
import * as packs from "./walk-packs.mjs";
import {
  longfellowLift, longfellowPark, nearLongfellowPark,
  aldenLift, aldenPark, nearAlden, fieldLift, nearField, sacramentoField, charlesSumner, islandLift, nearSumner, johnstonGate, nearJohnston, nearBurying, oldBuryingGround,
  nearWashingtonGate, washingtonGate,
  fortLift, fortWashington, nearFort,
  addDecks, addHarvardSquare, addLandmarks, aerialRoof, auburnTree, avenueDistance,
  avenueLayerSteps, blendPaving, blockFinish, bostonSteps, bridgeBackdrop, buildPilot,
  cambridgeCommon, campusCanopy, cityShapes, clearYardDoors, commuteCar, concordHiker, johnHarvard, CONSISTS, lechmereStation, civilWarMonument,
  courtPaving, courtPlantings, courtTree, createKaiju, dailyBus, distantHeight, districtLayer,
  districtSeats, districtSites, districtStudy, downeySquare, drawApproachSigns, stationApproaches, subwayEntrances, drawnHere,
  drawTactile, eastWalkSteps, elmwoodTrees, ensureTiles, estimatedHeight, exteriorSource,
  farCitySteps, fitCivicCrowns, fitCogswellBed, furnishPlaza, gateOpenings, gates, groves,
  hasCloseDetail, hasHouse, hasModel, hasOpenings, houseAddress, houseCourt, houseLook, houseOpenings,
  houseSeats, housesSteps, houseStreetView, illustrateBankSteps, inTowerRange, isAvenueStudy,
  isNamedAvenueStudy, jfkPark, landmarkFor, localStreets, longyWall, lumber, matchingRailings,
  modeledFence, modelFor, modelNote, moored, mountPilot, nearCircle, nearHiker, nearPark, neighborhoodMaterials,
  neighborSteps, oldPlaza, onAvenue, parkwayTraffic, pavePlaza, paveSquare, photoCrowns, photoGates,
  photoLinks, placeView, playBlast, playStep, prepareStata, publishSummerFacades, railingRest,
  rampGradeSteps, residentialFronts, riverParkSteps, riverPath, roofLevels, selectPilot,
  serviceFinish, setFacadeSharpness, setRiverConditions, setWaterSurvey, shellInputs, sheltersAt,
  skylineHeight, skylinePaint, skylineSteps, skylineStyle, squareLamps, squareLindens,
  squareTrees, stationWork, stopStatus, streetMaterials, streetscapeSteps, studyFor, studyRoofs,
  summerBank, summerGround, summerPlantingSteps, summerPonds, summerTurfSteps, summerWater, flightPonds,
  terraceLift, twinGlobe, useCampusModel, useHouseShell, walkBuses, walkGrandJunction, walkPilot,
  walkTraffic, walkTrains, subwayPanel, subwayScene, frameSubway, westWalkSteps, windsorElm, yieldTraffic,
} from "./walk-packs.mjs";
import { fromCambridge, placeLinks, refreshPlaces, showPlaces } from "./storefronts.js";
const $ = (id) => document.getElementById(id),
  canvas = $("scene"),
  mini = $("mini"),
  ctx = mini.getContext("2d");
const pi = Math.PI,
  rad = pi / 180,
  ang = (x, y) => Math.atan2(x, y);
const clean = (t) =>
  String(t || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("|", ", ");
const fmt = (x) => Number(x).toLocaleString("en-US", { maximumFractionDigits: 1 });
const near = (b, x, y, r) => x + r >= b[0] && x - r <= b[2] && y + r >= b[1] && y - r <= b[3];
const STREET_NEAR = 0.35; // ft to the near plane while walking
const city = new T.Scene(),
  cam = new T.PerspectiveCamera(61, 1, STREET_NEAR, 1450),
  clock = new T.Clock(false),
  ray = new T.Raycaster();
let district, avenue, skyline, river, riverStreets, bankRows;
const pavingWeight = { value: 1 };
let fauna, animalTime, wildMotion = false;
let contact, life, traffic;
let companions;
const moveFlags = flagMotion();
let streetMotion = false, poolMotion = false, streetTime = 0, streetWait = 0;
const pocket = matchMedia("(max-width:760px), (pointer:coarse)");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
let renderer,
  sun,
  lighting,
  liveLook,
  stopWeather,
  drops,
  evening,
  skybox,
  mats,
  surfaces,
  sidewalkData,
  paintData,
  groundMats,
  nav,
  streets,
  water,
  // Measured ground (terrain.js). A level plane until the data loads, or if it cannot.
  terrain = { enabled: false, elevationAt: () => 0, slopeAt: () => [0, 0] },
  P,
  B,
  byId,
  meshed, // pilot IDs drawn from their City mesh instead
  byRow,
  pos,
  foot = null, // [east, north] after leaving the mapped centerline
  walls, barriers,
  ground,
  solids,
  trees,
  ids = new Set(),
  selected = -1,
  chosen = null,
  matched = null, // The building a search or link asked for, kept in the link while its card is closed
  focusB = null;
let state = {
  yaw: 0,
  tilt: 11 * rad,
  roof: false,
  range: 225,
  angle: 38 * rad,
  plain: false,
  ...walkSettings(new URLSearchParams(location.search), location.hash),
  auto: false,
  showBars: true,
  terrain: new URLSearchParams(location.search).get("terrain") !== "0",
  envelope: "",
};
// The visitor's character (walker.mjs). First person hides it.
const embedded = new URLSearchParams(location.search).get("embed") === "1",
  walker = loadWalker(() => localStorage, new URLSearchParams(location.search)),
  footing = createFooting();
// A pavement close-up can run before controls() saves the initial character.
// Keep that temporary camera out of the saved walking preference.
let preferredView = walker.view;
function saveCharacter() {
  saveWalker(() => localStorage, { view: preferredView, look: walker.look });
}
let dressing = null, // the wardrobe form
  swing = 0, // radians the camera trails a turning bicycle
  orbit = 0, // radians the visitor has turned the camera around a bicycle
  orbiting = false, // while a drag is doing so
  orbitIdle = 0, // seconds since that last changed
  person = null,
  trunks = () => 1, // keeps the camera in front of trees
  crownReach = () => 1, // and a car's camera out of their branches
  motion = createMotion(),
  walkerDt = 0,
  walkerZoom = 1,
  stepsAhead = 0, // ft still to go after a press of − or +
  yawAhead = 0, // radians the guided camera has yet to turn at a corner
  walkerHint = false,
  cameraSettling = false,
  kaiju = null, // the monster of kaiju.mjs, while someone is one
  wardrobe = null; // The street view to return to while the character is being dressed
let bike = createBikeState(),
  bikeMouseYaw = 0,
  lastMph = -1,
  bellTimer;
let sharpness = 4,
  anchor = [Infinity, Infinity],
  stamp = 0,
  building = false,
  pendingCenter = null,
  dirty = true,
  lastDraw = 0,
  held = new Held(),
  mapRoads = new Path2D(),
  mapShapes = new Path2D(),
  mapLots = new Map(),
  statusTimer,
  lastStreet = "",
  lastUI = 0,
  pendingHUD = null,
  shownMap;
// Created with the other controls, after the opening view.
let skyMenu, timeMachine, timedSky, timedLook, updateStars;
let trips, ride, vehicleColor, bikes, bikesFailure = false;
let courtMesh, cruiser, beaconLeft, libraryFence;
const domePose = { ...domeViews.cruiser };
const domeOrbit = () => !ride && state.roof && focusB === domeStop.focus && !state.plain && state.memorial && !!courtMesh;
const hackMorning = () => !!timeMachine?.active && showsCruiser(timeMachine.instant);
// Historical illustrations override the clock only in the dedicated roof orbit.
// Build one at a time. Returning to the street restores the normal timed scene.
let exhibit, drawing, caption, galleryTime = 0;
function syncCruiser() {
  const active = domeOrbit() && !localView ? exhibit : null;
  const on = (active ? active.id === "cruiser" : hackMorning()) && !state.plain && state.memorial;
  if (courtMesh && on && !cruiser) {
    cruiser = mountCruiser(courtMesh);
    beaconLeft = true;
  }
  if (cruiser) cruiser.group.visible = on;
  if (drawing && (drawing.group.parent !== courtMesh || drawing.story !== active)) {
    drawing.dispose();
    drawing = null;
  }
  if (active && !on && !drawing) {
    drawing = { ...mountGallery(courtMesh, active.id), story: active };
    galleryTime = 0;
  }
  const story = active || (on && hacks.find(h => h.id === "cruiser"));
  const nextCaption = active?.id ?? (on ? "timed-cruiser" : "clock");
  if (caption === nextCaption) return;
  caption = nextCaption;
  $("hackSelect").value = active?.id ?? "";
  $("hackCount").textContent = active ? (hacks.indexOf(active) + 1) + " / " + hacks.length : "CLOCK";
  $("hackDate").textContent = story ? story.date + " ·" : "";
  $("hackStory").textContent = story ? story.story : "Choose an illustration to explore the hacks. Follow the clock to return to the dated Walk scene.";
  $("hackSource").href = story ? story.source : "https://hacks.mit.edu/Hacks/by_location/great_dome.html";
  $("domeClose").textContent = active ? "Detail" : on ? "Cruiser" : "Crown";
}
function chooseHack(story) {
  exhibit = story;
  syncCruiser();
  frameDome(story || hackMorning() ? "cruiser" : "dome");
  history.replaceState(null, "", "#dome~roof" + (story ? "~hack=" + story.id : ""));
}
function frameDome(name) {
  const detail = name === "cruiser" && exhibit;
  Object.assign(domePose, { aim: undefined, z: 0 }, detail ? galleryView(exhibit.id) : domeViews[name]);
  state.yaw = domePose.yaw;
  for (const button of $("domeBar").querySelectorAll("[data-dome]"))
    button.setAttribute("aria-pressed", String(button.dataset.dome === name));
  dirty = true;
}
const at = () => {
  if (ride?.pose) {
    const [x, y] = ride.pose.at;
    return { x, y, name: ride.target.headsign || ride.target.route };
  }
  const s = nav.sample(pos);
  return foot ? { ...s, x: foot[0], y: foot[1] } : s;
};
// Live trains (viewer/walk-trains.js). Loaded the first time the option is turned on.
let trains = null,
  trainsLoading = null,
  trainWait = 0,
  trainCount = 0;
// Proposed Grand Junction rail (viewer/walk-gj.js): a what-could-be scene, loaded on first use.
let gj = null,
  gjLoading = null;
// Live buses (viewer/walk-buses.js), loaded the same way.
let buses = null,
  busesLoading = null;
// Simulated cars (viewer/walk-traffic.js), loaded the same way.
let cars = null,
  carsLoading = null,
  curbside = null,
  carsRequest = 0,
  carsURL = null,
  carsMoved = false,
  carsAsked = false, // someone wants the clock, so the panel stays open without a car
  carsUI = 0,
  offered = 0;
// The routes use today's street network. In particular, keep them off the
// pedestrian plaza and the River Street design, including on shared links.
const carScenario = () => riverDesign || visiblePlaza(square, false, ...anchor);
const carsShown = () => !!cars?.group.visible;
const rideInCar = () => !!ride?.car && !ride.boat && !ride.trip && !ride.rider; // one of the simulated cars
let special, parkedSpecial;
const nearSpecial = (x, y, feet) => special && Math.abs(x - special.x) < feet && Math.abs(y - special.y) < feet;
function borrowableCars() {
  const avenueCars = avenue?.life?.visible ? avenue.life.userData.parkedCars ?? [] : [];
  return parkedSpecial?.group.visible ? [...avenueCars, special] : avenueCars;
}
// Curb illustrations block vehicles and reserve spaces. Only the cars
// at the specific driveways can be borrowed by a walker.
function parkedCars(x, y) {
  const fixed = borrowableCars();
  return curbside?.parked(x, y, fixed) ?? fixed;
}
// Load one detailed model on its own block. It stays borrowable with
// simulated traffic switched off, and returns when the drive ends.
function parkSpecial(s, roof, night) {
  const show = !roof && !state.plain && !utilities.mode && !network.mode &&
    packs.extras.ready && nearSpecial(s.x, s.y, 440) && !ride?.plaid;
  if (!show) {
    if (parkedSpecial) parkedSpecial.group.visible = false;
    return;
  }
  if (!parkedSpecial) {
    parkedSpecial = commuteCar(special);
    city.add(parkedSpecial.group);
  }
  parkedSpecial.group.visible = true;
  const { x, y, heading } = special, [east, north] = terrain.enabled ? terrain.slopeAt(x, y) : [0, 0];
  const sin = Math.sin(heading), cos = Math.cos(heading), dx = x - cam.position.x, dy = y + cam.position.z;
  const clear = Math.max(Math.abs(dx * sin + dy * cos) - special.size / 2, Math.abs(dx * cos - dy * sin) - 3.5);
  parkedSpecial.place({ at: [x, y], heading, lift: terrain.elevationAt(x, y) + special.lift(x, y),
    climb: Math.atan(east * sin + north * cos) }, 0, false, night, T.MathUtils.smoothstep(clear, .42, 1.95));
}
// Simulated bikes follow the car clock whenever both layers are on.
const riders = ridersPanel({
  $, camera: cam, solids: () => solids, load: () => walkRiders(city, terrain, pocket.matches, travelSurfaces.road), notice: (...words) => notice(...words), changed: () => { dirty = true; },
  scene: () => ({
    ...at(), above: state.roof, clockRequested: trafficRequested(), still: reducedMotion.matches && !ride?.car && !ride?.trip,
    trip: ride?.trip ? { day: ride.trip.day, minute: ride.trip.minute, seconds: ride.seconds, guest: ride.self } : null,
    available: !localView && !state.plain && !utilities.mode && !network.mode && !carScenario(),
    sky: state.light === "time" && !ride?.car ? timeMachine : null, cars: $("cars").checked || ride?.trip ? cars : null, carsShown: carsShown(),
  }),
  opened: () => { showTrainCard(null); closeDetails(); cars?.choose(null); trafficUI.open("bike"); },
  getOn: (o) => getOn(o), leave: () => { if (ride?.rider) getOut(); },
});
// Both tabs belong to the same panel. On an ordinary visit the two
// simulations run quietly until someone asks for a clock or a vehicle.
function trafficRequested() {
  return carsAsked || riders.requested || !!cars?.chosen || rideInCar() || !!ride?.rider || !$("carOffers").hidden;
}
const trafficUI = trafficPanel({
  $,
  read() {
    const machine = state.light === "time" && !ride?.car;
    const show = trafficRequested() && !ride?.trip && !localView && !state.plain && !utilities.mode && !network.mode && !carScenario();
    return {
      cars: show && $("cars").checked ? cars : null,
      bikes: show ? riders.time : null,
      ride: ride?.rider ? "bike" : rideInCar() ? "car" : null,
      machine, paused: machine && timeMachine.fastForwarding,
    };
  },
  setTime(car, bike, now) {
    if (car) {
      setCarTime(car.day, car.minute, !now, now ? 1 : cars.seed);
      if (now) saveCars("1");
    }
    if (bike) riders.setTime(bike, now);
  },
  cancelOffers() { if (!$("carOffers").hidden) offerCars(false); },
});
// The card for the train car under the pointer, as on the parcel map (viewer/rail.js trainCard).
function trainAt(x, y) {
  if (!trains?.visible || localView) return null;
  ray.setFromCamera(new T.Vector2((2 * x) / innerWidth - 1, 1 - (2 * y) / innerHeight), cam);
  return trains.pick(ray);
}
function busAt(x, y) {
  if (!buses?.visible || localView) return null;
  ray.setFromCamera(new T.Vector2((2 * x) / innerWidth - 1, 1 - (2 * y) / innerHeight), cam);
  return buses.pick(ray);
}
// The Harvard Square what-ifs (viewer/walk-car-free.js). Null shows the streets as mapped.
let square = null,
  squareRequest = 0;
// Keep buildings in front of bike-share docks selectable.
function stationAt(x, y) {
  if (!bikes?.visible || localView) return null;
  ray.setFromCamera(new T.Vector2((2 * x) / innerWidth - 1, 1 - (2 * y) / innerHeight), cam);
  const found = bikes.pick(ray);
  if (!found || ray.intersectObject(solids, true)[0]?.distance < found.distance) return null;
  return found;
}
const vehicleAt = (x, y) => trainAt(x, y) || busAt(x, y) || stationAt(x, y) || crewAt(x, y);
function crewAt(x, y) {
  if (!(crews?.group.visible || sails?.group.visible) || localView) return null;
  ray.setFromCamera(new T.Vector2((2 * x) / innerWidth - 1, 1 - (2 * y) / innerHeight), cam);
  for (const boats of [crews, sails]) {
    const boat = boats.pick(ray, solids);
    if (boat) return { boat, boats };
  }
  return null;
}
// Only expire the visible card when its own feed changes or the report ages out.
let transitTip;
function expireTransitTip(layer, count) {
  if (!transitTip || transitTip.layer !== layer) return;
  if (!count || layer.error || layer.retrieved !== transitTip.retrieved || staleReport(transitTip.vehicle))
    showTrainCard(null);
}
function showTrainCard(info, x, y) {
  const tip = $("trainTip");
  if (info?.station) {
    transitTip = { layer: bikes, id: info.station.id, x, y };
    return showCard(bikeCard(info.station), x, y);
  }
  if (info?.boat) {
    transitTip = null;
    return showCard(info.boats.card(info.boat), x, y);
  }
  const layer = info?.bus ? buses : trains;
  transitTip = info && { layer, retrieved: layer.retrieved, vehicle: info.vehicle };
  if (!info) return void (tip.hidden = true);
  showCard(vehicleCard(info), x, y);
}
function vehicleCard(info) {
  if (info.bus) {
    const {vehicle} = info;
    const card = busCard(info.route, {...vehicle, status: null});
    const status = stopStatus(vehicle.status, buses.stops.get(vehicle.stop));
    if (status) card.lines.splice(1, 0, status);
    return card;
  }
  const route = trains.data.routes.find((r) => r.id === info.route);
  return trainCard({ fleet: trains.fleet, vehicle: info.vehicle, routeName: route?.name || info.route, car: info,
    where: info.depth != null ? "Underground, about " + Math.round(info.depth) + " ft down"
      : info.height != null ? "Elevated, about " + Math.round(info.height) + " ft up" : "" });
}
function hideTreeCard() { $("treeTip").hidden = true; }
function showTreeCard(card, x, y) {
  showTrainCard(null);
  showCard(card, x, y, $("treeTip"));
}
function showCard(card, x, y, tip = $("trainTip")) {
  tip.replaceChildren();
  const title = document.createElement("strong");
  title.textContent = card.title;
  tip.append(title);
  for (const line of card.lines) {
    const p = document.createElement("p");
    p.textContent = line;
    tip.append(p);
  }
  tip.hidden = false;
  tip.style.left = Math.min(x + 14, innerWidth - tip.offsetWidth - 8) + "px";
  tip.style.top = Math.min(y + 14, innerHeight - tip.offsetHeight - 8) + "px";
}
// X-ray cutaway: see-through copies of the ground materials, so underground trains show below the
// street while buildings keep hiding what is behind them. Ground materials are shared with buildings,
// so each mesh gets its own copy, and the original comes back when X-ray turns off.
function xrayGround(on, g = ground) {
  if (utilities?.mode || network?.mode) on = false;
  // Train X-ray must borrow the dry material, never a wet reflection shader.
  if (evening?.wet) {
    evening.dispose();
    evening = null;
  }
  g?.traverse((o) => {
    if (!o.isMesh) return;
    if (on && !o.userData.solidMaterial) {
      o.userData.solidMaterial = o.material;
      // River ripples write opaque alpha and own shared texture uniforms.
      // A cutaway needs only a translucent water surface, never a second clock.
      const see = (m) => {
        const copy = m.isShaderMaterial && m.name === "Charles River ripples"
          ? new T.MeshBasicMaterial({ color: 0x517983, side: m.side })
          : m.clone();
        return Object.assign(copy, { transparent: true, opacity: 0.16, depthWrite: false });
      };
      o.material = Array.isArray(o.material) ? o.material.map(see) : see(o.material);
    } else if (!on && o.userData.solidMaterial) {
      for (const m of [o.material].flat()) m.dispose();
      o.material = o.userData.solidMaterial;
      delete o.userData.solidMaterial;
    }
  });
  dirty = true;
}
// Local place signs (viewer/walk-storefronts.js), loaded the first time the option is turned on.
// ?at=2026-12-28T13:00 shows open and closed as of another Cambridge time.
const shopAtTime = new URLSearchParams(location.search).get("at");
const shopPreview = fromCambridge(shopAtTime);
const shopDate = () => shopPreview || new Date();
let shops = null, shopsLoading = null, shopRequest = 0;
// The nearest point on the street an address names, for the side of a building a sign goes on.
function shopStreet([x, y], address) {
  const s = nav.sample(targetPos(x, y, splitAddress(address || "").street));
  return [s.x, s.y];
}
// The ground a sign's height counts from: the pavement, or the floor of its building where that is higher.
function shopLevel(at, building) {
  const ground = terrain.elevationAt(...at);
  return building ? Math.max(ground, buildingSite(building, terrain, streets).base) : ground;
}
function shopAt(x, y) {
  if (!shops?.visible || localView) return null;
  ray.setFromCamera(new T.Vector2((2 * x) / innerWidth - 1, 1 - (2 * y) / innerHeight), cam);
  return shops.pick(ray);
}
function showShopCard(items) {
  trips?.close();
  closeDetails();
  setWalk(false);
  showTrainCard(null);
  showPlaces($("parcel"), items, shops.data, { date: shopDate(), preview: !!shopPreview,
    links: (item) => placeLinks(item, false, shopAtTime) });
  $("detail").hidden = false;
  $("detail").scrollTop = 0;
}
async function showShops(on) {
  const request = ++shopRequest;
  const url = new URL(location.href);
  if (on) url.searchParams.set("shops", "1");
  else url.searchParams.delete("shops");
  history.replaceState(null, "", url);
  if (on) {
    shopsLoading ??= walkStorefronts(city, { byRow, buildings: B, streetPoint: shopStreet,
      inside: (p) => walls.inside(...p), date: shopDate, level: shopLevel });
    try {
      const loaded = await shopsLoading;
      if (request !== shopRequest || !$("shops").checked) return;
      shops = loaded;
    } catch (err) {
      // A failed load must be retried even if the layer was switched off while waiting.
      shopsLoading = null;
      if (request !== shopRequest) return;
      throw err;
    }
    const s = at();
    shops.visible = !state.roof;
    shops.update(s.x, s.y);
  } else if (shops) {
    shops.visible = false;
    if ($("parcel").querySelector(".storeClock")) closeDetails();
  }
  dirty = true;
}
const meetModule = "../viewer/walk-multiplayer.js?v=20261229-3";
const invite = new URLSearchParams(location.search);
let meetup, meetLoading;
function loadMeetup() {
  const { Group, Mesh, BoxGeometry, PlaneGeometry, CanvasTexture, TorusGeometry, MeshBasicMaterial, MeshLambertMaterial, Vector3, DoubleSide } = T;
  meetLoading ??= Promise.all([import(meetModule), packs.extras.load()]).then(([m]) => {
    meetup = m.walkMultiplayer({ Group, Mesh, BoxGeometry, PlaneGeometry, CanvasTexture, TorusGeometry,
      MeshBasicMaterial,
      MeshLambertMaterial, Vector3, DoubleSide, streetFigure, droneModel, commuteCar, crewFleet, beaver },
    { city, cam, invite, notice, standingHeight, read: () => ({ ...at(), state, ride, bike, walker, motion, costumed,
      input: bikeInput(held), lift: chasing() ? footing.lift : 0 }),
      go({ x, y, z, mode, yaw }) {
        // A forced rebuild can freeze the page for 20 seconds and drop it from the
        // room. Load in slices, as riding does, and keep a block already here.
        const reload = !!localView || state.roof || !!network.mode || !!utilities.mode || building || cleared >= 0;
        getOut();
        toStreet(false);
        setBike(false, false);
        setWalkerView("third", false);
        const ready = goPoint(x, y, { reload, stop: { focus: [x, y], yaw, tilt: .06 } });
        if (mode === "bike") setBike(true, false);
        state.yaw = yaw;
        if (mode === "drone") {
          flyOff(false);
          Object.assign(ride.craft, { x, y, z, rise: null, home: [x, y] });
          ride.pose.at = [x, y];
          advanceDrone(0);
        }
        canvas.focus({ preventScroll: true });
        dirty = true;
        return ready;
      } });
  }).catch(() => {
    meetLoading = null;
    $("meet").open = false;
    notice("Could not load Meet up. Try again.");
  });
}
// Sidewalk poems and public art. The module, its styles and its records are fetched the first time
// the option is turned on, so this bundle carries only the switch.
const artModule = "../viewer/walk-public-art.js?v=20261230-moon";
let publicArt = null, artLoading = null, artRequest = 0;
const artShown = () => $("publicArt").checked && !(state.roof && !ride?.pose) && !network?.mode && !utilities?.mode;
function loadArt() {
  const { Group, Mesh, InstancedMesh, Object3D, Sprite, SpriteMaterial, CanvasTexture, BufferGeometry, BoxGeometry,
    PlaneGeometry, CylinderGeometry, Float32BufferAttribute, MeshBasicMaterial, MeshLambertMaterial,
    MeshPhysicalMaterial, MeshStandardMaterial, SRGBColorSpace, DataTexture, LinearFilter, LinearMipmapLinearFilter, Vector3, DoubleSide, AlwaysDepth } = T;
  artLoading ??= import(artModule).then((m) => m.walkPublicArt({ Group, Mesh, InstancedMesh, Object3D, Sprite,
    SpriteMaterial, CanvasTexture, BufferGeometry, BoxGeometry, PlaneGeometry, CylinderGeometry,
    Float32BufferAttribute, MeshBasicMaterial, MeshLambertMaterial, MeshPhysicalMaterial, MeshStandardMaterial, SRGBColorSpace,
    DataTexture, LinearFilter, LinearMipmapLinearFilter, Vector3, DoubleSide, AlwaysDepth }, city, {
    drape: (geometry) => drapeGeometry(geometry, terrain),
    level: (p) => terrain.elevationAt(...p), street: (p) => shopStreet(p, ""), inside: (p) => walls.inside(...p),
    clear: (from, to) => clearView(from, to, B), labels: labelMaterials, soften: streetShadows, warm: warmArt, phone: innerWidth < 650,
    anisotropy: Math.min(8, renderer.capabilities.getMaxAnisotropy()),
    date: () => (state.light === "time" && timeMachine?.active ? new Date(timeMachine.instant) : null),
  })).then((layer) => (publicArt = layer), (err) => {
    // A failed load must be retried even if the layer was switched off while waiting.
    artLoading = null;
    throw err;
  });
  return artLoading;
}
// Compile the layer's shaders off the main thread, for both ways Walk draws: straight to the screen
// and through the contact shading pass.
async function warmArt(layer) {
  const target = new T.WebGLRenderTarget(4, 4);
  for (const into of [target, null]) {
    const before = renderer.getRenderTarget();
    renderer.setRenderTarget(into);
    const ready = renderer.compileAsync(layer, cam, city);
    renderer.setRenderTarget(before);
    await ready;
  }
  target.dispose();
}
function artAt(x, y) {
  if (!publicArt?.visible || localView) return null;
  ray.setFromCamera(new T.Vector2((2 * x) / innerWidth - 1, 1 - (2 * y) / innerHeight), cam);
  return publicArt.pick(ray, () => ray.intersectObject(solids, true)[0]?.distance);
}
function showArtCard(items) {
  trips?.close();
  closeDetails();
  setWalk(false);
  showTrainCard(null);
  $("detail").classList.remove("compact", "arrival");
  publicArt.show($("parcel"), items);
  $("detail").hidden = false;
  $("detail").scrollTop = 0;
  dirty = true;
}
// A failed load is not a choice, so it never writes an opt-out into the address.
async function showPublicArt(on, failed = false) {
  const request = ++artRequest;
  const url = new URL(location.href);
  if (!failed) setLayer(url.searchParams, "art", on ? "1" : "0");
  if (!on) {
    // A work hash would turn the layer back on when reopening the link.
    if (publicArt && url.hash.startsWith("#art=")) {
      const { x, y } = at();
      url.hash = viewLink("point=" + Math.round(x) + "," + Math.round(y), state);
    }
  }
  history.replaceState(null, "", url);
  if (on) {
    await loadArt();
    if (request !== artRequest || !$("publicArt").checked) return;
  } else if (publicArt) {
    publicArt.visible = false;
    if ($("parcel").querySelector(".artRecord")) closeDetails();
  }
  dirty = true;
}
const switchArt = (on, quiet) => showPublicArt(on).catch((err) => {
  console.error(err);
  $("publicArt").checked = false;
  showPublicArt(false, true);
  if (!quiet) notice("Public art could not load.");
});
// The poem or work a link names, with the place to stand, or null with a word about why.
async function askedArt(id) {
  let item = null;
  try {
    item = (await loadArt()).find(decodeURIComponent(id));
  } catch {
    return null; // The switch has already said that it could not load.
  }
  if (item && !item.indoors) return { item, stop: publicArt.stop(item) };
  notice(item ? item.name + " is indoors, so it isn't on the street map." : "That poem or work isn't on the street map.");
  return null;
}
let trainRequest = 0, trainFailure = false;
let busRequest = 0, busFailure = false;
function busStatus() {
  const ready = buses?.visible && buses.retrieved && !buses.error;
  const text = buses?.error ? "MBTA unavailable · Retrying" : !ready ? "Checking the MBTA…" :
    buses.count + (buses.count === 1 ? " bus" : " buses") + " within half a mile";
  if ($("busStatus").textContent !== text) $("busStatus").textContent = text;
  for (const id of ["routeOne", "nearestBus"]) if ($(id).disabled === !!ready) $(id).disabled = !ready;
}

async function visitBus(routeId) {
  const here = at(), report = buses?.nearestReport(here.x, here.y, routeId);
  if (!report) {
    const text = routeId ? "No recent Route 1 report nearby." : "No recent bus reports nearby.";
    $("busStatus").textContent = text;
    $("placeSettings").open = false;
    notice(text, 3200);
    return;
  }
  $("placeSettings").open = false;
  const { at: [x,y], heading, vehicle, route } = report;
  const dx = Math.sin(heading), dy = Math.cos(heading);
  // Try the curb side a short distance ahead of the bus. At a corner
  // retreat to the road if a building would block the line of sight.
  let eye;
  const offsets = innerWidth < 650
    ? [[49,14], [49,10], [48,-14], [42,6], [38,0]]
    : [[37,19], [39,13], [37,-14], [34,6], [30,0]];
  for (const [advance, side] of offsets) {
    const e = x + advance*dx + side*dy, n = y + advance*dy - side*dx;
    if ([.35,.65,.85,1].some(t => walls.inside(x+(e-x)*t,y+(n-y)*t))) continue;
    eye = [e,n];
    break;
  }
  if (!eye) { notice("No clear street view near this report.", 2700); return; }
  // A successful finder action explicitly requests live buses, even if
  // the ride had enabled them temporarily. Keep the chosen bus in view.
  if (ride?.layer === "buses" && ride.borrowed) {
    ride.borrowed = false;
    const url = new URL(location.href);
    url.searchParams.set("buses", "1");
    history.replaceState(null, "", url);
  }
  if (utilities.mode) setUnderground("");
  changeView(false);
  const [e,n] = eye;
  const target = { focus: [x,y], yaw: ang(x+6*dx-e,y+6*dy-n), tilt: .026 };
  await goPoint(e, n, { stop: target });
  if (focusB !== target.focus || !buses.visible) return;
  history.replaceState(null, "", viewLink("point=" + Math.round(e) + "," + Math.round(n), state));
  notice("Route " + (route?.name || vehicle.route) + " · MBTA report · Select bus for details", 3300);
}

async function showBuses(on, persist = true) {
  const request = ++busRequest;
  $("busJump").hidden = !on;
  if (on) busStatus();
  dirty = true; // Hide staged traffic even while the live layer is loading.
  const url = new URL(location.href);
  setLayer(url.searchParams, "buses", on ? "1" : "0");
  if (persist) history.replaceState(null, "", url);
  if (on) {
    busesLoading ??= packs.extras.load().then(() => walkBuses(city, nav, terrain, { sky: lighting.windowSky, field: () => avenue?.field }));
    try {
      const loaded = await busesLoading;
      if (request !== busRequest || !$("buses").checked) return;
      buses = loaded;
    } catch (err) {
      busesLoading = null;
      if (request !== busRequest) return;
      throw err;
    }
    const s = at();
    buses.update(s.x, s.y);
  }
  if (buses) buses.visible = on;
  if (!on) {
    busFailure = false;
    expireTransitTip(buses, 0);
  }
  dirty = true;
}
// Let the active proposal supply the rails. Use its schematic bridge only
// while the detailed river crossing is absent (including level terrain).
function syncRailBridge() {
  if (!gj) return;
  gj.plainBridge = !shareRailway(river, gj.visible);
}
async function showGrandJunction(on) {
  const url = new URL(location.href);
  if (on) url.searchParams.set("gj", "1");
  else url.searchParams.delete("gj");
  history.replaceState(null, "", url);
  if (on) {
    gjLoading ??= packs.extras.load().then(() => walkGrandJunction(city, water, () => terrain));
    try {
      gj = await gjLoading;
    } catch (err) {
      gjLoading = null;
      throw err;
    }
    if (!$("gj").checked) return;
    gj.update();
    notice("Proposed: passenger rail on the Grand Junction, from the 2024 Grand Junction Transit Study. Not planned or funded.", 6000);
  }
  if (gj) gj.visible = on;
  syncRailBridge();
  dirty = true;
}
function loadTraffic() {
  return carsLoading ??= packs.extras.load().then(() => walkTraffic(city, terrain, pocket.matches, streets, parkedCars));
}
function tickParking() {
  if (!curbside) return;
  const visible = $("parked").checked && !state.roof && !localView && !state.plain && !utilities.mode && !network.mode && !carScenario();
  const { x, y } = at();
  if (curbside.update(x, y, visible, carsShown() ? cars.streetCars : undefined))
    renderer.shadowMap.needsUpdate = dirty = true;
}
async function showParking(on, quiet) {
  if (!quiet) {
    const url = new URL(location.href);
    setLayer(url.searchParams, "parked", on ? "1" : "0");
    history.replaceState(null, "", url);
  }
  if (on && !curbside) {
    const loaded = await loadTraffic();
    if (!$("parked").checked) return;
    curbside ??= loaded.parking();
  }
  tickParking();
}
// Traffic follows the Time Machine except during a ride, which runs in real time.
function saveCars(value) {
  carsURL = value;
  const url = new URL(location.href);
  setLayer(url.searchParams, "cars", value ?? "0");
  history.replaceState(null, "", url);
}
// quiet: Walk turned this on by default, so say nothing and leave the panel closed.
async function showCars(on, asked, { quiet = false, failed = false } = {}) {
  if (ride?.trip) return setTripCars(on);
  const request = ++carsRequest;
  dirty = true;
  if (!on) {
    if (!ride?.rider && !ride?.drone) getOut();
    offerCars(false);
    $("carPanel").hidden = true;
    carsAsked = false;
    $("carsClock").hidden = true;
    if (cars) cars.choose(null);
    if (failed) carsURL = null;
    else saveCars(null);
    return;
  }
  if (!cars && !quiet) notice("Loading traffic…");
  try {
    const loaded = await loadTraffic();
    if (request !== carsRequest) return;
    cars = loaded;
    carsAsked = !quiet;
    $("carsClock").hidden = false;
  } catch (err) {
    carsLoading = null;
    if (request === carsRequest) throw err;
    return;
  }
  // If the switch was used during a bike ride, start cars at the rider's
  // current position in time, including any seconds spent loading.
  asked ??= riders.carTime;
  if (asked?.day) setCarTime(asked.day, asked.minute, true, asked.seed);
  else {
    const now = cambridgeClock(new Date());
    setCarTime(now.day, now.minute);
    saveCars("1");
  }
  if (!quiet && (carScenario() || state.plain || network.mode || utilities.mode))
    notice("Simulated traffic is available on today’s illustrated streets.");
}
function setCarTime(day, minute, keep = false, seed = 1) {
  if (ride?.trip) return void (ride.before.cars = { day, minute, seed }); // for after the commute
  // Cars may join a bike ride at its own time.
  // Default traffic can finish loading after the pilot has taken off.
  if (!ride?.drone && !(ride?.rider && riders.sameTime(day, minute))) getOut();
  offerCars(false);
  cars.setTime(day, minute, seed);
  cars.choose(null);
  if (keep) saveCars(carTime(day, minute, seed));
  carsMoved = true;
  carsUI = 0;
}
function tickCars(dt) {
  if (!cars || ride?.trip) return; // a commute moves them with its own clock
  const panel = $("carPanel");
  const available = $("cars").checked && !localView && !state.plain && !utilities.mode && !network.mode && !carScenario();
  // Traffic starts on, so keep the street clear until someone asks for the clock, a car or a ride.
  const open = available && trafficRequested();
  if (panel.hidden === open) {
    panel.hidden = !open;
    carsUI = 0;
  }
  $("carsClock").setAttribute("aria-pressed", String(open && trafficUI.expanded && $("trafficPanel").dataset.kind === "car"));
  if (!available && !carsShown()) return;
  const still = reducedMotion.matches && !ride?.car, machine = state.light === "time" && !ride?.car;
  // Accelerated sky playback can skip hours in one frame. Rebuild the
  // matching traffic once on pause, never on each intermediate frame.
  const paused = machine && timeMachine.fastForwarding;
  const s = at(), show = available && !paused && (rideInCar() || cars.covers(s.x, s.y));
  if (show !== carsShown()) {
    cars.group.visible = show;
    cars.choose(null);
    offerCars(false);
    carsMoved = dirty = true;
    carsUI = 0;
  }
  if (!available) return;
  if (machine && !paused) {
    const clock = cambridgeClock(timeMachine.instant);
    if (clock.day !== cars.day || Math.abs(clock.minute - cars.minute) > 0.0005) {
      cars.setTime(clock.day, clock.minute);
      carsMoved = true;
    }
  } else if (!machine && !still && !document.hidden) {
    cars.advance(dt);
    carsMoved = true;
  }
  // Keep the clock moving for bikes even outside the car coverage area.
  if (!show) {
    if (performance.now() - carsUI > 400) {
      carsUI = performance.now();
      carPanel(machine, paused);
    }
    return;
  }
  // Walking into view of new cars has to place them even when the clock is still.
  if (carsMoved || dirty) {
    cars.update(s.x, s.y, still ? 0 : dt, state.roof, cam);
    cars.settle();
    dirty = true;
  }
  carsMoved = false;
  if (performance.now() - carsUI > 400) {
    carsUI = performance.now();
    carPanel(machine);
  }
}
function carPanel(machine, paused = false) {
  const s = at(), put = (id, text) => { if ($(id).textContent !== text) $(id).textContent = text; };
  put("carNote", paused ? "Pause the Time Machine to show simulated cars at the selected time."
    : !cars.covers(s.x, s.y) ? "No simulated traffic here. It covers Cambridge."
    : (machine ? "Following the Time Machine, " + DAY_NAMES[cars.day].toLowerCase() + ". " : "") +
      (cars.moving === 1 ? "1 car driving nearby." : cars.moving + " cars driving nearby.") + (cars.chosen ? "" : " Select one for its details."));
  if (!$("carOffers").hidden && performance.now() - offered > 4000 && !$("carOffers").matches(":hover,:focus-within")) listOffers();
  $("responseRides").hidden = !!ride || machine || !carsShown() || !$("carOffers").hidden;
  const card = cars.card();
  $("trafficDrive").hidden = !!card || !carsShown() || !!ride || !$("carOffers").hidden;
  $("carDetail").hidden = !card;
  if (!card) return;
  put("carStatus", ride?.wheel && ride.drivingStatus || card.status);
  $("carRide").hidden = !!ride?.car || cars.ended();
  const rows = card.rows.flat().join("|");
  if ($("carRows").dataset.rows === rows) return;
  $("carRows").dataset.rows = rows;
  $("carRows").replaceChildren(...card.rows.flatMap(([a, b]) => ["dt", "dd"].map((tag, i) => Object.assign(document.createElement(tag), { textContent: i ? b : a }))));
}
function carAt(x, y) {
  return carsShown() ? cars.pick(new T.Vector2((2 * x) / innerWidth - 1, 1 - (2 * y) / innerHeight), cam, solids) : null;
}
// The simulated bike at a point on the screen, unless a car is in front of it.
function riderAt(x, y, touch) {
  if (!riders.shown || ride || utilities.mode || network.mode) return null;
  const found = riders.find(x, y, { touch }), car = found && carAt(x, y);
  return !car ? found : riders.find(x, y, { touch, car: Math.hypot(car.pose.x - cam.position.x, car.pose.y + cam.position.z) });
}
function chooseCar(x, y) {
  const found = carAt(x, y);
  if (!found) return false;
  showTrainCard(null);
  closeDetails();
  offerCars(false);
  cars.choose(found);
  trafficUI.open("car");
  carsMoved = true;
  carsUI = 0;
  return true;
}
// Drive: sit in one of the simulated cars. It keeps to its own trip. You look around, and get out
// where you like, or where it parks or leaves the map.
function toStreet(illustrate = true) {
  trips?.close();
  closeDetails();
  clearTurn();
  if (localView) releasePlace();
  if (network.mode) setNetwork("");
  if (utilities.mode) setUnderground("");
  if (illustrate && state.plain) $("art").click();
  if (state.roof) changeView(false);
  setWalk(false);
}
let switching = null; // settles once a switch to Illustrated has happened, failed or been dropped
const seat = packs.request(); // Drive, while it waits for that switch
async function drive() {
  if (!$("carOffers").hidden) return trafficUI.close();
  if (carScenario()) return notice("Switch to today’s streets to ride in a simulated car.");
  if (ride?.drone || ride?.boat || ride?.trip || ride?.rider) getOut();
  timeMachine.pause();
  toStreet();
  if (state.bike) clearBike(); // coast to a stop, and stay on the bike until a car is chosen
  if (state.plain) {
    // Cars only run in Illustrated, and its drawings may still be loading. Fetch both together.
    packs.extras.load().catch(() => {}); // showCars reports this
    if (!await seat.after(switching)) return;
    if (state.plain || state.auto || state.roof || localView || ride || trips?.visible) return;
  }
  if (!$("cars").checked) {
    $("cars").checked = true;
    await showCars(true);
  } else if (!cars) await carsLoading;
  // Loading may finish after the visitor has chosen another mode.
  if (!$("cars").checked || !cars || state.auto || state.roof || localView || ride || trips?.visible) return;
  const s = at();
  if (!cars.covers(s.x, s.y)) return notice("No simulated cars here. Drive works across Cambridge.", 5000);
  cars.choose(null);
  carsMoved = true;
  tickCars(0);
  if (carsShown()) offerCars(true);
}
function offerCars(on) {
  $("carOffers").hidden = !on;
  $("carPanel").classList.toggle("offering", on);
  $("drive").setAttribute("aria-pressed", String(on || rideInCar()));
  $("drive").classList.toggle("on", on);
  if (!on) return;
  trafficUI.open("car");
  listOffers();
  $("carOffers").querySelector("button")?.focus({ preventScroll: true });
}
function listOffers() {
  offered = performance.now();
  const s = at(), list = cars.offers(s.x, s.y);
  $("carNone").hidden = list.length > 0;
  $("carList").replaceChildren(...list.map(({ o, name, color, to, feet, minutes }) => {
    const item = document.createElement("li"), button = document.createElement("button"), title = document.createElement("b"), more = document.createElement("span");
    title.textContent = name;
    more.textContent = `${color}, to ${to}. ${Math.round(minutes)} min left, ${Math.max(10, Math.round(feet / 10) * 10)} ft away`;
    button.type = "button";
    button.append(title, more);
    button.onclick = () => getIn(o);
    item.append(button);
    return item;
  }));
}
// The Drive menu offers longer passenger trips. On foot, include the
// parked and stopped cars right beside the visitor, regardless of schedule.
function carWithinReach(curbOnly = false) {
  if (!onFoot() || state.plain || quadNear || kaiju || wardrobe || placeBusy || fall || motion.feet !== null ||
      document.body.dataset.racing || carScenario() || timeMachine.fastForwarding || !$("carOffers").hidden) return;
  const fixed = borrowableCars(), live = !curbOnly && carsShown() ? cars.streetCars : [];
  if (!fixed.length && !live.length) return;
  const s = at();
  return carCandidate(s, state.yaw, live, fixed, (x, y, dx, dy, z) =>
    walls.reach(x, y, dx, dy) === 1 && Math.abs(standingHeight(x, y) - (z ?? terrain.elevationAt(x + dx, y + dy))) < 5);
}
let loadingCar = false;
function nearVehicle() {
  if (!loadingCar && onFoot()) return closestVehicle(carWithinReach(), bikeWithinReach());
}
function vehiclePrompt() {
  const target = nearVehicle(), button = $("carPrompt");
  if (button.hidden === !!target?.body) button.hidden = !target?.body;
  if (target?.body) {
    const label = target.body.kind === "plaid" ? "Drive " + PLAID_NAME : "Drive this car";
    if ($("carPromptText").textContent !== label) $("carPromptText").textContent = label;
  }
  bikePrompt(target?.body ? undefined : target);
  const door = !target && nearSubway(), prompt = $("subwayPrompt");
  if (prompt.hidden === !!door) prompt.hidden = !door;
  if (door && prompt.dataset.station !== door[0]) {
    prompt.dataset.station = door[0];
    prompt.textContent = "Ride the T · " + door[1];
  }
}
function enterNearby() {
  const target = nearVehicle();
  if (target) return target.body ? driveNearby() : rideNearbyBike();
  const door = nearSubway();
  if (door) openSubway(door[0]);
}
async function driveNearby() {
  if (loadingCar) return;
  const car = carWithinReach()?.body;
  if (!car) return;
  if (!carsShown()) {
    // A parked illustration can be here even with traffic off.
    // Loading the driving simulation must never move the visitor to it.
    loadingCar = true;
    try {
      if (!$("cars").checked) {
        $("cars").checked = true;
        await showCars(true);
      } else await carsLoading;
    } catch (err) {
      console.error(err);
      $("cars").checked = false;
      showCars(false);
      return notice("Simulated traffic could not load.");
    } finally {
      loadingCar = false;
    }
    if (!$("cars").checked || !cars || carWithinReach(true)?.body.id !== car.id) return;
    tickCars(0);
  }
  if (carsShown()) getIn(car.pose ? car : curbCar(car), true);
}
function getIn(o, driveNow = false) {
  if (!o || !carsShown() || ride) return;
  timeMachine.pause();
  releasePlace();
  if (document.pointerLockElement) document.exitPointerLock();
  trips?.close();
  setWalk(false);
  if (state.bike) setBike(false, false);
  if (state.roof) changeView(false);
  closeDetails();
  hideTreeCard();
  clearTurn();
  showTrainCard(null);
  offerCars(false);
  cars.board(o, true);
  if (!cars.ridden()) { cars.board(null); return notice("That car has gone. Choose another."); }
  ride = { car: true, target: { route: "" }, seat: true, orbit: 0, elevation: 0, zoom: 0.55, turn: 0 };
  document.body.dataset.riding = "car";
  updateBikeUI();
  clearBike();
  seatView(true);
  advanceDrive(0);
  if (!ride?.car) return;
  trafficUI.open("car");
  carPanel(false);
  if (driveNow) return takeTheWheel();
  $("carOut").focus({ preventScroll: true });
  notice("This simulated ride runs in real time. Drag to look around. Press F or Esc to get out here.", 5000);
}
// Take the wheel: from here the car goes where you steer it, with the Charles Circuit's driving.
function takeTheWheel() {
  if (!ride?.car || ride.wheel || !cars.takeOver()) return;
  held.clear();
  ride.wheel = true;
  ride.plaid = cars.chosen.kind === "plaid";
  $("carMeterLabel").textContent = ride.plaid ? "Plaid · 200 mph" : "Boost";
  $("carPower").textContent = ride.plaid ? "Power" : "Boost";
  seatView(false);
  document.body.dataset.driving = "";
  $("screenshotEnter").removeAttribute("aria-keyshortcuts");
  $("trafficSpeed").textContent = Math.round(Math.abs(ride.pose?.mph ?? 0)) + " mph";
  canvas.focus({ preventScroll: true });
  carsUI = 0;
  if (ride.plaid) {
    ride.waiting = true;
    return notice(thumbs.wants() || $("carPad").offsetWidth
      ? "Hold Go to accelerate. Steer out of the driveway. Brake to stop."
      : "Model S Plaid · W or ↑ to accelerate, S or ↓ to brake, A and D or ← and → to steer. F to get out.", 6500);
  }
  if (thumbs.wants()) {
    seatView(false);
    return notice("The car drives on by itself. Slide to steer.", 4500);
  }
  notice($("carPad").offsetWidth ? "Hold Go to drive. Steer with the arrows." : "W or ↑ to go, S or ↓ to brake and reverse, A and D or ← and → to steer, Space to boost. H to honk. F to get out.", 6500);
}
const PACE = 25 * 1.467, PUSH = 40 * 1.467; // ft/s a car keeps by itself on a phone, and with Boost held
const thumbs = rideControls({ $, held, act: {
  out() {
    if (ride?.wheel) getOut("Back on foot.");
    else setBike(false);
  },
  go(mode) {
    if (ride?.wheel) getOut();
    if (mode === "walk") setBike(false);
    else $({ bike: "bike", car: "drive", drone: "flyDrone" }[mode]).click();
  },
  camera: () => (ride?.wheel ? ride.seat : walker.view === "first") ? (ride?.wheel ? "Driver's seat" : "First person") : "Behind",
  turnCamera: () => $(ride?.wheel ? "carView" : "walkerView").click(),
  music: () => $("music").toggle.click(),
  photo: () => $("photos").click(),
  atlas: () => $("atlas").click(),
  roof() {
    if (ride?.wheel) getOut();
    $("roof").click();
  },
} });
const motors = trafficSound();
function audibleTraffic() {
  return carsShown() && !document.hidden && !localView && !state.roof && !state.plain &&
    !ride?.trip && !thumbs.paused && (rideInCar() || (!reducedMotion.matches && state.light !== "time"));
}
function soundHorn(e) {
  if (!ride?.wheel || !audibleTraffic() || !cars.chosen?.wheel) return;
  const music = $("music");
  if (music.muted) return notice("Sound is muted.", 1600);
  // A keyboard-only driver may not have clicked the canvas yet. Let
  // the existing music control unlock its context on the real gesture.
  if (e.isTrusted && (!music.started || music.score?.ctx.state === "suspended")) music.begin?.();
  if (!motors.honk(music, cars.chosen) && music.score?.ctx.state === "suspended")
    ride.hornUntil = performance.now() + 250;
}
function trafficAudio(dt) {
  if (!audibleTraffic()) return motors.stop();
  const driver = ride?.wheel && cars.chosen?.wheel ? cars.chosen : null, music = $("music");
  if (driver && ride.hornUntil && music.score?.ctx.state === "running") {
    if (performance.now() < ride.hornUntil) motors.honk(music, driver);
    ride.hornUntil = 0;
  }
  motors.update(music, dt, cam, cars.streetCars, driver, ride?.throttle ?? 0, pocket.matches);
}
document.addEventListener("visibilitychange", () => { if (document.hidden) motors.stop(); });
addEventListener("pagehide", motors.stop);
function showThumbs() {
  const wheel = !!ride?.wheel && !!ride.pose;
  thumbs.update(wheel ? { mode: "car", name: ride.target.route, mph: ride.pose.mph, waiting: ride.waiting, plaid: ride.plaid }
    : bikeActive() && $("carOffers").hidden ? { mode: "bike", name: lastStreet, mph: speedMph(bike.speed) } : null);
}
// Pavement affects traction only. Leave mapped roadways open through
// building overhangs and across decks, even outside the traffic network.
function carBlocked(x, y) {
  if (travelSurfaces.road(x, y)) return false;
  return walls.inside(x, y);
}
function steerCar(dt) {
  if (!ride?.wheel || !carsShown()) return;
  const has = (...keys) => keys.some((k) => held.has(k)), brake = has("s", "ArrowDown"), push = has(" ");
  const input = { gas: has("w", "ArrowUp"), brake, left: has("a", "ArrowLeft"), right: has("d", "ArrowRight"), boost: push, steer: held.turn };
  if (destinationInput) {
    Object.assign(input, driveInput(destinationInput, cars.chosen.wheel.speed));
  } else if (thumbs.wants()) {
    // Brake to a stop and the car waits there. Keep holding a moment longer to back up.
    const still = Math.abs(ride.pose?.mph ?? 0) < 1;
    if (brake && still) ride.waiting = true;
    ride.rest = brake && ride.waiting ? (ride.rest ?? 0) + dt : 0;
    if (still && ride.rest < 0.7) input.brake = false;
    const before = ride.stuck ?? 0;
    ride.stuck = still && !brake && !ride.waiting && !thumbs.paused ? before + dt : 0;
    if (before < 2.5 && ride.stuck >= 2.5) notice("Something is in the way. Hold Brake to back up.", 4000);
    if (push || input.gas) ride.waiting = false;
    Object.assign(input, { boost: false, pace: push ? PUSH : PACE, gas: !brake && !ride.waiting });
    if (ride.plaid) {
      // The phone starts at rest too. A held Go gives full power, then
      // releasing it returns to the ordinary gentle automatic pace.
      if (push || has("w", "ArrowUp")) delete input.pace;
    }
    if (thumbs.paused) Object.assign(input, { gas: false, brake: !still });
  }
  const live = trains?.visible && trains.bodies, proposed = gj?.visible && gj.bodies;
  const rails = live?.length && proposed?.length ? live.concat(proposed) : live?.length ? live : proposed;
  const w = cars.steer(input, dt, carBlocked, rails);
  ride.throttle = input.brake ? (w.back ? .45 : 0) : input.boost ? 1 :
    input.gas ? (input.pace && w.speed >= input.pace - 1 ? .22 : .82) : 0;
  // The speed display updates before the next input frame. Remember a stop
  // now, even when the driver releases Brake as soon as the display hits 0.
  if (input.pace && brake && Math.abs(w.speed) < 1.467) ride.waiting = true;
  // The traffic data boundary is not a wall. Test open water only at
  // ground contact, so leaving a high deck gives a fall before recovery.
  const [x, y] = ride.pose.at;
  const splash = !w.clearance && recovery.entry(ride.airborne ? null : { x, y }, w, false);
  ride.airborne = !!w.clearance;
  if (splash) {
    const land = recovery.ashore(splash, { x, y });
    getOut("Car in the water. Back on foot nearby.", false);
    return stepOut(land ?? [x, y], w.heading, true, !!land);
  }
  ride.steer = w.steer;
  const mph = Math.round(Math.abs(w.speed) / (ride.plaid ? MPH : 1.467));
  const damage = Math.round(100 * Math.max(...Object.values(w.damage)));
  const speed = (w.speed < -.7 ? "R · " : "") + mph + " mph";
  if ($("trafficSpeed").textContent !== speed) $("trafficSpeed").textContent = speed;
  ride.drivingStatus = speed +
    (w.clearance > 1 ? " · Airborne" : w.offroad ? " · Off road" : "") +
    (damage ? " · Worst dent " + damage + "%" : "") +
    (w.suspension ? " · Suspension damage " + Math.ceil(100 * w.suspension) + "%" : "");
  if (w.landed) {
    carsUI = 0;
    notice("Hard landing. Suspension damaged, grip reduced.", 2600);
  } else if (w.bumped) {
    carsUI = 0;
    if (ride.seat) notice("Impact. Switch to Outside view to see the damage.", 2000);
  }
  $("carBoost").setAttribute("width", (166 * (ride.plaid ? Math.max(0, w.speed) / PLAID_LIMIT : w.charge)).toFixed(1));
}
function seatView(seat) {
  ride.seat = seat;
  ride.orbit = ride.elevation = 0;
  cars.board(cars.chosen, seat);
  cam.clearViewOffset();
  $("carRig").toggleAttribute("hidden", !seat);
  $("carView").textContent = seat ? "Outside view" : "Driver's seat";
  carsMoved = true;
  carsUI = 0;
  dirty = true;
}
// The quad at Riverside Boat Club. It counts as a car for the view and the exits:
// `ride.boat` marks what differs. quad-outing.mjs moves it.
const quad = quadOuting();
const dockHint = "The drawbridge is down. Tap + or walk forward to take the free seat.";
let quadNear = false, quadHint = false, quadUI = 0;
const riverOpen = () => !!river?.visible && !state.roof && !state.plain && !utilities.mode && !network.mode && $("activity").checked;
function tickQuad(dt) {
  if (ride?.boat) return;
  const afoot = !!crews?.group.visible && riverOpen() && onFoot(), s = afoot ? at() : null;
  const near = !!s && quad.beside(s.x, s.y);
  if (near !== quadNear) {
    quadNear = near;
    $("quadPrompt").hidden = !near;
    if (near && $("notice").textContent === dockHint) $("notice").hidden = true;
  }
  if (near) quadHint = true;
  if (s && !quadHint && Math.hypot(s.x + 1052, s.y + 7215) < 60) {
    quadHint = true;
    notice(dockHint, 5500);
  }
}
function boardQuad() {
  if (!quadNear || ride) return;
  const { look } = walker;
  if (document.pointerLockElement) document.exitPointerLock();
  trips?.close();
  setWalk(false);
  closeDetails();
  hideTreeCard();
  clearTurn();
  showTrainCard(null);
  offerCars(false);
  openWardrobe(false);
  held.clear();
  quadNear = false;
  $("quadPrompt").hidden = true;
  quad.board({
    kit: look.topColor, legwear: look.bottomColor, skin: look.skin, locks: look.hairColor,
    build: look.build, face: look.face, hair: look.hair, long: ["long", "ponytail", "bun"].includes(look.hair),
  });
  ride = { car: true, boat: true, target: { route: "Charles River" }, seat: walker.view === "first", orbit: 0, elevation: 0, zoom: 0.62, duck: 0 };
  document.body.dataset.riding = "boat";
  $("quadPanel").hidden = false;
  $("quadView").textContent = ride.seat ? "Outside view" : "Bow seat";
  updateBikeUI();
  advanceQuad(0);
  canvas.focus({ preventScroll: true });
  notice($("quadPad").offsetWidth ? "Hold Row to go. Steer with the arrows." : "W to row, Shift to sprint, S to stop and back up, A and D to steer. V changes the view.", 7500);
}
function quadView() {
  if (!ride?.boat) return;
  ride.seat = !ride.seat;
  ride.orbit = ride.elevation = 0;
  $("quadView").textContent = ride.seat ? "Outside view" : "Bow seat";
  dirty = true;
}
// F steps out at the dock. Away from it, say how to finish.
function leaveQuad() {
  if (quad.home()) getOut("Back on the dock. Nice row.");
  else notice("Row back to Riverside's dock to step out, or press Esc to finish here.", 4500);
}
function advanceQuad(dt) {
  if (dt && !riverOpen()) return getOut("The river is turned off, so you're back on the dock.");
  const has = (...keys) => keys.some((k) => held.has(k));
  const said = dt ? quad.step({ row: has("w", "ArrowUp"), back: has("s", "ArrowDown"), left: has("a", "ArrowLeft"), right: has("d", "ArrowRight"), sprint: has("Shift") },
    Math.min(dt, 0.1), crews?.drive ?? 0.317, crews?.shown) : "";
  if (said && performance.now() > (ride.said ?? 0)) {
    ride.said = performance.now() + 5000;
    notice(said);
  }
  const { boat } = quad;
  ride.pose = { at: [boat.x, boat.y], lift: -4.5, heading: boat.heading, reach: 6.9 };
  ride.yaw = ride.seat ? boat.heading : rideHeading(ride.yaw, boat.heading, dt * 0.45);
  // Come down to the water to follow the boat under a bridge.
  ride.duck += ((quad.bridge < 150 ? 1 : 0) - ride.duck) * (1 - Math.exp(-dt * 1.6));
  if ((quadUI -= dt) <= 0) {
    quadUI = 0.2;
    const now = quad.reading();
    $("quadSplit").textContent = now.split;
    $("quadRate").textContent = now.rate;
    $("quadMeters").textContent = now.meters.toLocaleString("en-US");
    const call = quad.clock < 0 ? "Shoving off" : quad.call || (quad.home() && boat.distance > 150 ? "At the dock. Press F to step out" : "");
    if ($("quadCall").textContent !== call) $("quadCall").textContent = call;
  }
  dirty = true;
  if (needsBlock(ride.pose.at, anchor, pendingCenter)) loadBlock().catch(error);
}
function advanceDrive(dt) {
  if (ride.boat) return advanceQuad(dt);
  if (ride.trip) return advanceTrip(dt);
  if (ride.rider) return advanceRider(dt);
  const pose = carsShown() ? cars.ridden() : null;
  if (!pose) return getOut(carsShown() ? "Your car left the map, so you're back on foot." : "");
  if (pose.hidden) return getOut("Your car turned into a lot or driveway, so you're back on foot.");
  const yaw = rideHeading(ride.yaw, pose.heading, dt), rate = dt ? Math.atan2(Math.sin(yaw - ride.yaw), Math.cos(yaw - ride.yaw)) / dt : 0;
  ride.turn += ((ride.wheel ? ride.steer * 110 : clamp(rate * 150, -200, 200)) - ride.turn) * Math.min(1, dt * 7);
  ride.pose = pose;
  if (ride.wheel) {
    // Fall back as the car speeds up, and look a little way into a turn.
    const quick = reducedMotion.matches ? 0 : Math.min(1, Math.abs(pose.mph) / 40), ease = 1 - Math.exp(-2.5 * dt);
    ride.pull = (ride.pull ?? 0) + (quick * 0.3 - (ride.pull ?? 0)) * ease;
    ride.into = (ride.into ?? 0) + (ride.steer * quick * 0.3 - (ride.into ?? 0)) * ease;
  }
  ride.yaw = ride.wheel && ride.seat ? pose.heading : yaw;
  ride.eye = pose.eye;
  if (pose.street || !ride.streetWait || performance.now() > ride.streetWait) {
    ride.target.route = pose.street || nav.sample(nav.nearest(...pose.at, { dx: Math.sin(yaw), dy: Math.cos(yaw) })).name;
    ride.streetWait = performance.now() + 500;
  }
  dirty = true;
  if (ride.seat) showDashboard(pose.mph);
  if (pose.arrived && !ride.arrived) {
    ride.arrived = true;
    notice("You've arrived. Get out to look around.", 5000);
  }
  if (needsBlock(pose.at, anchor, pendingCenter)) loadBlock().catch(error);
}
function showDashboard(speed) {
  $("carWheel").setAttribute("transform", `rotate(${ride.turn.toFixed(1)} 300 176)`);
  const mph = String(Math.abs(Math.round(speed)));
  if ($("carMph").textContent !== mph) $("carMph").textContent = mph;
  // Looking away from the road moves the dashboard out of view.
  $("carRig").style.transform = `translate3d(calc(-50% - ${(ride.orbit * innerWidth * 0.7).toFixed(0)}px), ${(ride.elevation * innerHeight * 0.8).toFixed(0)}px, 0)`;
}
// Walk up to a bike on the street or at a rack or Bluebikes station.
// The Bike button still works anywhere, including with both layers off.
let borrowedBike;
function bikeWithinReach() {
  if (!onFoot() || state.plain || quadNear || kaiju || wardrobe || placeBusy || fall || motion.feet !== null ||
      document.body.dataset.racing || timeMachine.fastForwarding || !$("carOffers").hidden) return;
  const parked = district?.parking?.parkedBikes ?? [], live = riders.streetBikes, docks = bikes?.pickups ?? [];
  const path = riders.shown ? [] : life?.streetBikes ?? [];
  if (!parked.length && !live.length && !docks.length && !path.length) return;
  return nearbyBike(at(), state.yaw, live, parked, docks, (x, y, dx, dy, ground) =>
    walls.reach(x, y, dx, dy) === 1 &&
    Math.abs(standingHeight(x, y) - (ground ?? terrain.elevationAt(x + dx, y + dy))) < 5, path);
}
function bikePrompt(target) {
  const prompt = $("bikePrompt");
  if (prompt.hidden === !!target) prompt.hidden = !target;
  if (!target) return;
  const blue = target.source === "station" || target.rider?.ride.kind === "bluebikes";
  const action = $("bikeAction"), text = blue ? "Ride a Bluebike" : "Ride this bike";
  if (action.textContent !== text) action.textContent = text;
}
function rideNearbyBike() {
  const target = bikeWithinReach();
  if (!target) return;
  const { source, point, rider } = target;
  trips?.close();
  closeDetails();
  clearTurn();
  if (rider) {
    getOn(rider);
    if (!ride?.rider) return;
    return steerMyself();
  }
  if (document.pointerLockElement) document.exitPointerLock();
  hideTreeCard();
  showTrainCard(null);
  setBike(true);
  borrowedBike = { source, point, color: point.color };
  if (source === "path") {
    // Memorial Drive's illustrated cyclists run independently of traffic.
    foot = [point.x, point.y];
    state.yaw = point.heading;
    bike = { ...bike, speed: point.speed };
    updateBikeUI();
  }
}
// The loaded block can change while riding. Hide the borrowed frame only
// while its rack is in this block, and restore it on every way out of Bike.
function syncBikeLoan() {
  bikes?.borrowBike(borrowedBike?.source === "station" ? borrowedBike.point : undefined);
  const rack = borrowedBike?.source === "rack" ? borrowedBike.point.id : undefined;
  if (district?.parking?.borrowBike(rack)) renderer.shadowMap.needsUpdate = true;
}
// Ride along with a simulated bike. Like the quad it counts as a car for the view and the exits, and
// `ride.rider` marks what differs. The bike keeps to its own trip, and you look around.
function getOn(o) {
  if (!o || !riders.shown) return;
  getOut("", false);
  if (ride) trips.stopFollowing();
  timeMachine.pause();
  toStreet();
  if (document.pointerLockElement) document.exitPointerLock();
  if (state.bike) setBike(false, false);
  hideTreeCard();
  showTrainCard(null);
  openWardrobe(false);
  offerCars(false);
  if (cars) cars.choose(null);
  if (!riders.board(o)) { riders.board(null); return notice("That bike has gone. Choose another."); }
  ride = { car: true, rider: { mode: "bike", color: o.bikeColor }, route: { legs: [{ points: riders.route }] }, target: { route: "" }, zoom: 1, bike: createBikeState() };
  document.body.dataset.riding = "rider";
  motion = createMotion();
  clearBike();
  riderSeat();
  advanceRider(0);
  if (!ride?.rider) return;
  trafficUI.open("bike");
  lastUI = 0;
  $("riderOut").focus({ preventScroll: true });
  notice("Drag to look around. Choose Rider’s view or press V to switch cameras. Press F, Esc or Get off to walk from here.", 5000);
}
function riderSeat(seat) {
  setRiderView(cam, ride, seat);
  $("riderView").textContent = ride.seat ? "Outside view" : "Rider's view";
  dirty = true;
}
function advanceRider(dt) {
  const pose = riders.ridden();
  if (!pose) return getOut(riders.shown ? `This ride is over${ride.to ? " at " + ride.to : ""}, so you're back on foot.` : "");
  const { at: [x, y], heading, speed } = pose, last = ride.pose?.heading ?? heading;
  const turn = dt ? clamp(Math.atan2(Math.sin(heading - last), Math.cos(heading - last)) / dt, -1.5, 1.5) : 0;
  ride.pose = pose;
  ride.to = pose.to;
  ride.yaw = rideHeading(ride.yaw, heading, dt);
  ride.target.route = pose.street;
  motion = stepMotion({ ...motion, steering: true, arriving: false, drive: 0, feet: null, rise: 0 }, { x, y, yaw: heading, dt });
  motion = { ...motion, heading, speed };
  walkerDt = dt;
  ride.bike = rollBike(ride.bike, { speed, rate: 1, turn: reducedMotion.matches ? 0 : turn, dt });
  $("bikeRig").hidden = !ride.seat || !state.showBars;
  if (ride.seat) showHandlebars(ride.bike, ride.orbit, ride.elevation);
  dirty = true;
  if (needsBlock(pose.at, anchor, pendingCenter)) loadBlock().catch(error);
}
// From here the bike is yours, with the same keys as the Bike button.
function steerMyself() {
  if (!ride?.rider) return;
  const { speed } = ride.bike, { color } = ride.rider;
  const view = ride.seat ? "first" : "third";
  riders.release();
  trafficUI.close();
  getOut();
  // Keep the ride camera without overwriting the walking preference.
  setWalkerView(view, false);
  setBike(true);
  borrowedBike = { source: "rider", color };
  bike = { ...bike, speed };
  updateBikeUI();
}
function getOff(message, dropOff) {
  const { pose, yaw } = ride;
  ride = null;
  delete document.body.dataset.riding;
  cam.clearViewOffset();
  riders.board(null);
  held.clear();
  motion = createMotion();
  carsMoved = true;
  carsUI = lastUI = 0;
  if (pose && dropOff) {
    stepOut(pose.at, yaw);
    if (!walls.inside(...pose.at)) foot = [...pose.at];
  }
  updateBikeUI();
  if (message) notice(message, 4500);
  dirty = true;
}
// A current-position route steers the existing mode. It never replaces
// the chosen car, changes the clock or moves the traveler to a graph node.
let directions, destinationInput;
function destinationMode() {
  if (embedded || placeBusy || kaiju || fall || localView || meetup?.waiting || document.body.dataset.racing) return;
  if (ride?.wheel && cars?.chosen?.wheel) return "drive";
  if (ride?.drone && !ride.craft.failed) return "drone";
  if (bikeActive()) return "bike";
  if (onFoot()) return "walk";
}
function destinationActor() {
  const mode = destinationMode();
  if (!mode) return;
  const me = mode === "drive" ? cars.chosen.wheel : mode === "drone" ? ride.craft :
    { ...at(), heading: state.yaw, speed: mode === "bike" ? bike.speed : motion.drive };
  return { mode, vehicle: ride, me };
}
function guideFrame(dt) {
  if (!directions) return;
  const mode = destinationMode();
  for (const id of ["destinationOpen", "destinationRide"]) {
    const button = $(id);
    if (button.hidden === !!mode) button.hidden = !mode;
  }
  const manual = held.size || held.turn || bikeMouseYaw || state.auto || stepsAhead || pendingTurn || thumbs.paused;
  destinationInput = directions.tick(dt, manual);
  if (destinationInput?.dir && mode === "walk")
    state.yaw = rideHeading(state.yaw, destinationInput.heading, dt);
}

// My commute: a trip along a route found in the browser. Like the quad it counts as a car for the
// view and the exits, and `ride.trip` marks what differs. viewer/commute.mjs keeps its time.
let commute = null, commuteTools = {}, planned = null, ownCar = null,
  tripSky = null; // the moment a commute lights the scene for, in place of the visitor's sky
const tripPaths = new WeakMap();
let daily, dailyLoading, dailyPanel, coach, dailyRequested = false;
function loadDaily() {
  // Street life and the panel share one request. After a failure, opening the
  // panel can retry without the render loop asking again on every frame.
  dailyRequested = true;
  dailyLoading ??= dataFile("walk/daily-life.json.gz?v=@@DAILY@@").then(async data => {
    const steps = dailyLifeSteps(data, (x, y) => nav.sample(nav.nearest(x, y)).name);
    daily = await runSlices(steps, () => true, resumeSoon);
    dirty = true;
    return daily;
  }).catch(err => {
    dailyLoading = null;
    throw err;
  });
  return dailyLoading;
}
function dailyClock() {
  if (ride?.trip) return ride.trip.minute * 60;
  if (state.light === "time" && timeMachine?.active) return localSeconds(timeMachine.instant);
  if (state.light === "live") return localSeconds(Date.now());
  const hour = { morning: 8, golden: 17, evening: 18, lateNight: 23, blueHourEmber: 20 }[state.light] ?? 12;
  return hour * 3600 + streetTime;
}
function walkWithNeighbor(resident, i, elapsed) {
  const leg = resident.legs[i], mode = leg.bus ? "drive" : "walk";
  const path = travelPath(leg, elapsed);
  const route = { legs: [{ points: leg.line.points }], resident, bus: leg.bus };
  tripPaths.set(route, path);
  return startTrip({ route, mode, day: "weekday", minute: ((leg.start + elapsed) / 60) % 1440 });
}
function showDaily(hit) {
  departure.cancel();
  if (ride) getOut();
  closeDetails();
  closeTurnMenu();
  if (trips.visible) trips.close();
  openWardrobe(false);
  offerCars(false);
  commute?.close();
  if (network.mode) setNetwork("");
  if (utilities.mode) setUnderground("");
  $("views").open = false;
  dailyPanel.open(hit);
}

// Bikes take the simulated bikes' streets and lanes. Everyone else takes the City's street lines.
const TRIP_TOOLS = {
  bike: async () => {
    const { city: bikes, lanes: spots } = await bikeCity(), paths = lanes(bikes, spots, travelSurfaces.road);
    return { router: createRouter(bikeGraph(bikes)), follow: (route) => bikePath(route, bikes, paths, walls) };
  },
  street: async () => {
    const router = createRouter(await dataFile("walk/commute-graph.json.gz?v=@@COMMUTE@@")), surfaces = travelSurfaces;
    return { router, follow: (route) => buildPath(route, { surfaces, inside: walls.inside }) };
  },
};
function routeTools(mode) {
  const kind = mode === "bike" ? "bike" : "street";
  return (commuteTools[kind] ??= TRIP_TOOLS[kind]()).catch((err) => {
    commuteTools[kind] = null; // a later try can load it
    throw err;
  });
}
async function planTrip({ from, to, mode, stops }) {
  const { router, follow } = await routeTools(mode);
  const route = router.route(from, to, mode, stops);
  if (!route.ok) return route;
  const path = follow(route), result = { ...route, seconds: path.duration };
  tripPaths.set(result, path);
  return result;
}
function previewTrip(route) {
  planned = route;
  $("map").toggleAttribute("data-route", !!route);
  if (route) return drawTripPreview();
  lastUI = 0;
  dirty = true;
}
function drawTripPreview() {
  $("mapLocation").hidden = true;
  return tripMap.draw();
}
const departure = packs.request(); // a trip that is still loading
// Answers false if the visitor closed the form or chose another trip meanwhile.
async function startTrip({ route, mode, day, minute }) {
  const path = tripPaths.get(route);
  if (!path) throw Error("Plan the trip first");
  if (!await departure.after(Promise.all([packs.extras.load(), state.plain && !fitted ? readyDrawings() : null]))) return false;
  getOut();
  offerCars(false);
  toStreet();
  if (ride || localView) throw Error("Close the detailed view first");
  timeMachine.pause();
  if (state.bike) setBike(false, false);
  if (document.pointerLockElement) document.exitPointerLock();
  hideTreeCard();
  showTrainCard(null);
  openWardrobe(false);
  held.clear();
  const trip = createCommute(path, { mode, day, minute });
  ride = {
    car: true, trip, route, target: { route: "" }, resident: route.resident, seat: tripSeat(mode, walker.view, route.resident), orbit: 0, elevation: 0, zoom: 1, near: 1, eye: 4.1,
    turn: 0, rolled: 0, still: 0, wait: 0, bike: createBikeState(), dawn: tripInstant(Date.now(), day, minute),
    before: { light: state.light, cars: cars && { day: cars.day, minute: cars.minute, seed: cars.seed } },
    self: { x: 0, y: 0, size: mode === "drive" ? 15.5 : mode === "bike" ? 6 : 2 }, cars: true, failed: false,
  };
  if (route.resident && mode === "walk") {
    ride.beside = walkBeside(trip, {
      walk: travelSurfaces.walk, road: travelSurfaces.road,
      clear: (x, y, dx, dy) => cameraReach(x, y, dx, dy) === 1 &&
        !walls.inside(x + dx, y + dy) && !recovery.open(x + dx, y + dy, false),
    });
  }
  document.body.dataset.riding = "commute";
  $("carPanel").hidden = true;
  if (cars) cars.choose(null);
  if (route.bus) {
    coach ??= dailyBus({ sky: lighting.windowSky, field: () => avenue?.field });
    city.add(coach.group);
    ride.eye = 6;
  } else if (mode === "drive") city.add((ownCar ??= commuteCar()).group);
  tripSky = ride.dawn;
  state.light = "time";
  syncLighting();
  motion = createMotion();
  updateBikeUI();
  setTripCars(true);
  advanceTrip(0);
}
// Simulated traffic for the trip's day and time, whatever the Traffic switch says. The switch
// itself stays as the visitor left it.
function setTripCars(on) {
  const current = ride;
  current.cars = on;
  if (!on || cars) return;
  loadTraffic().then((loaded) => { cars = loaded; }).catch((err) => {
    console.warn("Simulated traffic unavailable", err);
    carsLoading = null;
    current.failed = true;
  });
}
function tripTraffic(seconds) {
  const { trip, self, pose: { at: [x, y] } } = ride;
  const usable = ride.cars && !state.plain && !utilities.mode && !network.mode && !carScenario(), show = !!cars && usable && cars.covers(x, y);
  if (cars && show !== carsShown()) cars.group.visible = show;
  if (show) {
    Object.assign(self, { x, y });
    cars.yieldTo(self);
    cars.setTime(trip.day, trip.minute);
    cars.update(x, y, seconds, false, cam, substeps(seconds));
  }
  return !usable || show ? "" : ride.failed ? "Simulated traffic could not load." : !cars ? "Loading simulated traffic…"
    : "No simulated traffic here. It covers Cambridge.";
}
// The ground a trip travels on, which is the road below a bridge rather than its deck.
function tripGround(x, y) {
  return (terrain.land && underBridge(ride.trip.pose, x, y) ? terrain.land : terrain).elevationAt(x, y);
}
function advanceTrip(dt) {
  const { trip } = ride;
  if (!building) {
    const next = nextBlock(trip, anchor);
    if (next) {
      ride.center = next;
      loadBlock().catch(error);
    }
  }
  // Wait for the city rather than leave the picture behind.
  const share = canopy?.jumping ? 0 : allowance(trip, anchor, dt, pendingCenter), going = !trip.paused && !trip.arrived;
  ride.wait = share < 1 && going ? ride.wait + dt : 0;
  const seconds = ride.seconds = trip.advance(dt * share), { heading, speed, street } = trip.pose, rate = trip.rate * share;
  const { x, y } = ride.beside ? ride.beside() : trip.pose;
  const lift = trip.mode === "drive" ? tripGround(x, y) : standingHeight(x, y);
  const [east, north] = !terrain.enabled ? [0, 0] : !underBridge(trip.pose, x, y) ? terrain.slopeAt(x, y)
    : [(tripGround(x + 1, y) - tripGround(x - 1, y)) / 2, (tripGround(x, y + 1) - tripGround(x, y - 1)) / 2];
  const turn = seconds ? turnRate(trip) : 0;
  ride.pose = { at: [x, y], heading, lift, climb: Math.atan(east * Math.sin(heading) + north * Math.cos(heading)) };
  ride.yaw = rideHeading(ride.yaw, heading, dt * (1 + rate / 5));
  ride.target.route = street;
  if (trip.mode === "drive") {
    ride.rolled += seconds ? drawnSpeed("drive", speed, rate) * dt : 0;
    ride.turn += (clamp(turn * 150, -200, 200) - ride.turn) * Math.min(1, dt * 7);
    $("carRig").toggleAttribute("hidden", !ride.seat || !!ride.route.bus);
    if (ride.seat && !ride.route.bus) showDashboard(seconds ? speed / 1.467 : 0);
  } else {
    motion = stepMotion({ ...motion, steering: true, arriving: false, drive: 0, feet: null, rise: 0 }, { x, y, yaw: heading, dt });
    motion = { ...motion, heading, speed: Math.min(motion.speed, drawnSpeed(trip.mode, Infinity, 1)) };
    walkerDt = dt;
    if (trip.mode === "bike") {
      ride.bike = rollBike(ride.bike, { speed: seconds ? speed : 0, rate, turn: reducedMotion.matches ? 0 : turn, dt });
      $("bikeRig").hidden = !ride.seat || !state.showBars;
      if (ride.seat) showHandlebars(ride.bike, ride.orbit, ride.elevation);
    }
  }
  // A minute moves the sun a quarter of a degree. Relight that often, not every frame.
  const now = ride.dawn + trip.elapsed * 1000;
  if (tripSky !== null && Math.abs(now - tripSky) >= 60000) {
    tripSky = now;
    applyLighting();
  }
  ride.traffic = tripTraffic(seconds);
  // Settle after a stop, then leave the picture alone until something moves.
  ride.still = seconds || share < 1 ? 0 : ride.still + dt;
  if (ride.still < 1.5) dirty = true;
  if (performance.now() > (ride.told ?? 0) || trip.arrived !== ride.arrived) {
    ride.told = performance.now() + 180;
    ride.arrived = trip.arrived;
    const status = tripStatus(trip, { seat: ride.seat, slowed: ride.wait > 0.12, traffic: ride.traffic });
    if (ride.resident) dailyPanel.update(status);
    else commute?.update(status);
  }
}
// A control acts at once, even on a trip that has come to rest.
function steerTrip(change) {
  if (!ride?.trip) return;
  change(ride.trip);
  ride.still = ride.told = 0;
  dirty = true;
}
function tripView() {
  steerTrip(() => {
    ride.seat = !ride.seat;
    ride.orbit = ride.elevation = 0;
    cam.clearViewOffset();
  });
}
function endTrip(message, dropOff) {
  if (ride.resident) dailyPanel.close();
  coach?.group.removeFromParent();
  const { pose, yaw, before } = ride;
  ride = null;
  delete document.body.dataset.riding;
  cam.clearViewOffset();
  $("carRig").toggleAttribute("hidden", true);
  ownCar?.group.removeFromParent();
  if (cars) {
    cars.yieldTo(null);
    cars.group.visible = false;
    if (before.cars) cars.setTime(before.cars.day, before.cars.minute, before.cars.seed);
    carsMoved = true;
  }
  if (tripSky !== null) {
    tripSky = null;
    state.light = before.light;
    syncLighting();
  }
  motion = createMotion();
  held.clear();
  carsUI = lastUI = 0;
  // The page link keeps the place from before the trip, so it never holds an address from it.
  if (pose && dropOff) {
    stepOut(pose.at, yaw, false);
    if (!walls.inside(...pose.at)) foot = [...pose.at];
  }
  updateBikeUI();
  commute?.update(null);
  if (message) notice(message, 4500);
  dirty = true;
}
// The traveler on foot or on a bike, from behind or through their eyes.
function seeTraveler(s, wet) {
  if (!ride.seat) return followWalker(s);
  if (ride.beside) {
    beginFigures();
    person.draws.finish();
  }
  const riding = (ride.trip ?? ride.rider).mode === "bike", look = ride.yaw + ride.orbit;
  const eye = ride.pose.lift + (riding ? BIKE_EYE_HEIGHT : WALK_EYE_HEIGHT);
  cam.clearViewOffset();
  cam.position.set(s.x, eye, -s.y);
  cam.lookAt(s.x + Math.sin(look), eye + Math.tan(clamp(ride.elevation - 0.03, -1, 1)), -s.y - Math.cos(look));
  const roll = riding ? cameraRoll(ride.bike.lean, wet) : 0;
  if (roll) cam.rotateZ(roll);
}
function seeOwnCar() {
  if (ride.route.bus) {
    coach.group.visible = !ride.seat;
    coach.place(ride.pose, ride.route.bus, terrain);
    if (ride.seat) return seatRide(cam, ride);
    return frameRide(cam, ride, null, innerWidth, innerHeight);
  }
  ownCar.group.visible = !ride.seat;
  ownCar.place(ride.pose, ride.rolled, !ride.trip.paused && ride.trip.pose.speed < 4, timedLook?.nightFactor ?? Number(lighting.windowSky.lateNight.value));
  if (ride.seat) return seatRide(cam, ride);
  // Lower and closer than the view of a bus, to stay under the street trees.
  const frame = (near) => frameRide(cam, { ...ride, zoom: ride.zoom * 0.45 * near, elevation: ride.elevation - 0.34 }, null, innerWidth, innerHeight);
  frame(1);
  // Come in closer than a building between the camera and the car.
  const [x, y] = ride.pose.at, free = walls.reach(x, y, cam.position.x - x, -cam.position.z - y);
  ride.near = free < ride.near ? free : ride.near + (free - ride.near) * 0.06;
  if (ride.near < 0.99) frame(Math.max(0.35, ride.near));
  keepUnderDeck(ride.trip.pose);
}
function keepUnderDeck(route) {
  const [x, y] = ride.pose.at;
  const low = Math.max(duck(route, x, y), duck(route, cam.position.x, -cam.position.z));
  if (low) {
    const { lift } = ride.pose;
    cam.position.y += Math.min(0, lift + 7.5 - cam.position.y) * low;
    cam.lookAt(x, lift + 6, -y);
  }
}
// The planned route on the small map, where it can be dragged.
const tripMap = createTripMap(mini, {
  streets: () => streets.paths, route: () => (ride?.trip ? null : planned),
  stops: () => commute.stops, change: (stops) => commute.reroute(stops),
});
// Boston across the river (viewer/boston.mjs). It loads the first time the visitor comes near the
// Charles or takes off, and stays out of the way everywhere else.
const CLEAR_AIR = new Set(["day", "morning", "golden", "springAfterRain", "autumn", "blueHourEmber", "lateNight", "live"]);
const BOSTON_NEAR = 900, standIns = new Set(["Back Bay stand-in", "Back Bay stand-in trees", "Back Bay towers"]);
let riverShape = null, boston = null, bostonLoading = null, standInsOf = [];
let outerBoston, bostonStreetLoading;
const bostonFar = () => innerWidth < 700 ? 9000 : 17000;
// A reflection can see a distant ground map before the main camera ever does.
// Decode off the draw path so the first water pass never has to unpack a
// full-size WebP. ImageBitmap uploads ignore texture.flipY.
async function townTexture(url) {
  const map = await new T.TextureLoader().loadAsync(url).catch(() => null);
  if (!map) return null;
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(map.image, { imageOrientation: "flipY", premultiplyAlpha: "none" });
      map.image = bitmap;
      map.flipY = false;
      map.addEventListener("dispose", () => bitmap.close());
    } catch { /* Keep the original image on browsers without bitmap options. */ }
  }
  return map;
}
// Link distant scenery in the background, as a block does, before a frame draws it.
async function linkScenery(made) {
  await contact.compileAsync(made.group, cam, city);
  return made;
}
function loadBoston() {
  return bostonLoading ??= Promise.all([
    dataFile("walk/boston.json.gz?v=@@BOSTON@@"),
    townTexture("walk/boston-ground.webp?v=@@BOSTON_GROUND@@"),
    packs.riverside.load(), // the far bank's shoreline
  ]).then(([data, map]) => runSlices(bostonSteps({ data, map, river: riverShape, compact: innerWidth < 700 }), () => true)).then(linkScenery).then((made) => {
    boston = made;
    dirty = true;
  }).catch((e) => console.warn("Boston is unavailable", e));
}
function acrossTheRiver(cx, cy, roof) {
  const plainStreet = !roof && !state.plain && !localView && !utilities.mode && !network.mode;
  const show = plainStreet && (!!ride?.drone || !!ride?.subway && ride.pose.bridge > 0 ||
    distanceToWater(cx, cy, BOSTON_NEAR) < BOSTON_NEAR);
  if (show && !bostonLoading) loadBoston();
  const on = show && !!boston;
  if (boston && on !== !!boston.group.parent) on ? city.add(boston.group) : boston.group.removeFromParent();
  // The bridge used to end at made-up blocks. Keep them only until the mapped ones arrive.
  if (standInsOf[0] !== solids || standInsOf[1] !== avenue || standInsOf[2] !== on) {
    standInsOf = [solids, avenue, on];
    // Layers, because the bridge switches its own meshes on and off as the visitor moves.
    for (const group of city.children) if (group !== boston?.group)
      group.traverse((mesh) => { if (standIns.has(mesh.name)) on ? mesh.layers.disableAll() : mesh.layers.enable(0); });
  }
  // Cambridge walkers see the all-distance sheet across the Charles.
  // Fetch the fine street layer separately for the drone. A failed request
  // leaves the skyline and the regular sheet in place.
  if (on && ride?.drone && !bostonStreetLoading) {
    bostonStreetLoading = dataFile("walk/boston-streets.json.gz?v=@@BOSTON_STREETS@@")
      .then(rows => { boston.loadStreets(rows); dirty = true; })
      .catch(e => console.warn("Boston street detail is unavailable", e));
  }
  if (on) boston.tint(state.light === "autumn" ? 0xffb060 : 0xffffff);
  if (!on) clear.value = 0;
  // The camera range and street haze follow the eye, even while the
  // first Boston request is in flight or the map is unavailable.
  return show;
}
// The other towns past the city line (viewer/neighbors.mjs). street_build.py lists whichever are built.
const neighbors = neighborhood(OC_NEIGHBORS, (town, air) => Promise.all([
  dataFile(town.data),
  townTexture(town.picture),
]).then(([data, map]) => runSlices(neighborSteps({ data, map, terrain, air, compact: innerWidth < 700 }), () => true)).then(linkScenery).finally(() => { dirty = true; }));
// Drone: the visitor becomes a small camera drone over the same streets (viewer/drone.mjs).
let flights, airTime = 0, airWait = 0, flightIndex = 0;
function endFlyby() {
  if (ride?.preview) {
    delete ride.preview;
    drone.group.visible = true;
    $("spotFlight").textContent = "Spot flight";
    $("spotFlight").setAttribute("aria-pressed", "false");
    dirty = true;
  }
}
function spotFlight() {
  if (!ride?.drone || ride.craft.failed || state.plain || !$("airTraffic").checked) return;
  if (ride.preview) return endFlyby();
  ride.preview = flyby(flightIndex++);
  $("spotFlight").setAttribute("aria-pressed", "true");
  $("spotFlight").textContent = "End flyby";
  notice("Simulated flyby · " + fleet[ride.preview.event.type].name, 3000);
  canvas.focus({ preventScroll: true });
  dirty = true;
}
let region, groundMap;
let drone = null, roofs = null, below = null, beyond = null, shownBlock = null;
const droneRange = () => innerWidth < 700 ? 4500 : 9000;
// On foot, on the bike or in a car the view runs down streets and over the river, so the rest of
// the city matters there too. Buildings close by hide most of it, and a shorter reach is enough.
const streetRange = () => farReach(innerWidth < 700);
const farStreets = () => !state.roof && !state.plain && !localView && !utilities.mode && !network.mode && !(trains?.visible && trains.xray);
function farCity(s) {
  const flying = !!ride?.drone || !!kaiju, show = flying || farStreets();
  // A drone or a kaiju can leave from Geometry, before anything illustrated has loaded.
  if (flying && !fitted && packs.drawings.want()) fitDrawings();
  if (show && !beyond && fitted && (flying || !sceneBusy)) {
    beyond = new T.Group();
    beyond.name = "The rest of the city";
    runSlices(farCitySteps({
      summer: summerPreview, describeTree,
      buildings: B, trees: streets.trees, from: [s.x, s.y], terrain, compact: innerWidth < 700, group: beyond,
      range: flying ? droneRange() : streetRange(),
      settings: () => skylineStyle(state, terrain.enabled),
      onChange: () => { if (beyond.parent) dirty = true; },
      roofProfileFor: (b, height) => !state.plain && roofLevels(b, height),
      heightOf: b => distantHeight(b, state, bankPeaks, terrain.enabled),
      roofColorOf: b => state.textures && !state.plain ? aerialRoof(b) : undefined,
      colorOf: (b, h) => studyFor(b)?.[2] ?? skylinePaint(b, h, state.textures),
    }), () => true).catch(console.error);
  }
  if (!beyond) return show;
  if (show !== !!beyond.parent) show ? city.add(beyond) : beyond.removeFromParent();
  const far = beyond.userData.city;
  if (!far) return show;
  if (!show) {
    far.pause();
    return false;
  }
  if (shownBlock !== solids) {
    shownBlock = solids;
    far.hide([...(solids.userData.drawn ?? []), ...(skyline?.userData.modeled ?? [])]);
  }
  far.see(s.x, s.y, flying ? droneRange() : streetRange());
  far.tint(state.light === "autumn" ? 0xffb060 : 0xffffff);
  return true;
}
const pads = {};
// A dock exists only while its surveyed building and landing are drawn.
const dockHeight = (x, y) => !state.plain && state.districts && terrain.enabled ? district?.dockHeight?.(x, y) ?? null : null;
const survey = (x, y) => {
  const boards = dockHeight(x, y);
  if (boards !== null) return neighbors.survey(x, y, { land: boards, water: boards, top: roofs.top(x, y) });
  let land = terrain.elevationAt(x, y);
  // A fitted shoreline can lift the dry corners of a water cell. It
  // isn't a bridge. Keep mapped decks, islands and dock boards intact.
  const wet = terrain.waterAt?.(x, y) ?? land;
  if (land !== wet && recovery?.open(x, y, !state.plain && state.districts)) land = wet;
  if (boston?.on(x, y)) {
    const ground = boston.groundAt(x, y);
    return neighbors.survey(x, y, { land: ground, water: ground, top: boston.topAt(x, y) });
  }
  const spot = neighbors.survey(x, y, { land, water: terrain.waterAt?.(x, y) ?? land, top: roofs.top(x, y) });
  if (recovery.flightWater(x, y, !state.plain && state.districts, spot.land - spot.water > 7))
    spot.waterline = spot.water - (ground?.userData.waterOffset ?? .13);
  return spot;
};
// Arches and piers leave gaps that a height alone cannot describe. Near a bridge, test the short
// path against the stonework as it is drawn.
const flight = new T.Raycaster(), heading = new T.Vector3();
function toBridge(a, b, room, physical = false) {
  const { land, water: wet } = survey(b.x, b.y);
  if (land - wet < 5 || b.z > land + 6) return Infinity;
  const near = [["BU Bridge", nearBridge], ...riverCrossings.map(([span]) => [span.name, span.near])]
    .filter(([, close]) => close(b.x, b.y, 40)).map(([name]) => river?.getObjectByName(name)).filter(Boolean);
  const harvard = city.getObjectByName("Harvard Bridge");
  if (harvard) near.push(harvard);
  if (!near.length) return Infinity;
  heading.set(b.x - a.x, b.z - a.z, a.y - b.y);
  const far = heading.length();
  if (far < 1e-4) return Infinity;
  flight.set(cam.position.clone().set(a.x, a.z, -a.y), heading.divideScalar(far));
  flight.far = far + room;
  const hit = flight.intersectObjects(near, true)[0];
  if (physical && hit?.face) {
    const matrix = hit.object.matrixWorld.clone();
    if (hit.instanceId != null) {
      const instance = new T.Matrix4();
      hit.object.getMatrixAt(hit.instanceId, instance);
      matrix.multiply(instance);
    }
    const n = hit.face.normal.clone().applyNormalMatrix(new T.Matrix3().getNormalMatrix(matrix));
    if (n.dot(heading) > 0) n.negate();
    // The landing gear is closer to the hub than the propeller tips.
    if (n.y < .6 || hit.distance <= far + GEAR) strikeBridge(a, b, [n.x, -n.z, n.y]);
  }
  return hit?.distance ?? Infinity;
}
const touchSticks = () => $("dronePads").offsetWidth > 0;
function flyOff(illustrate = true) {
  if (ride?.drone) return walkFromDrone();
  getOut();
  offerCars(false);
  toStreet(illustrate);
  if (ride || localView) return;
  if (state.bike) setBike(false, false);
  if (document.pointerLockElement) document.exitPointerLock();
  hideTreeCard();
  showTrainCard(null);
  held.clear();
  roofs ??= roofMap(renderer);
  drone ??= droneModel();
  below ??= farGround(streets, water, terrain, innerWidth < 700, summerPreview, B);
  if (groundMap) below.backdrop(groundMap);
  city.add(drone.group, below.group);
  // Start over the street, clear of awnings and front steps.
  const s = nav.sample(pos), craft = launch(s.x, s.y, terrain.elevationAt(s.x, s.y), state.yaw);
  ride = { drone: true, craft, pose: { at: [s.x, s.y] }, yaw: state.yaw, target: { route: s.name }, seat: false, orbit: 0, elevation: 0, zoom: 1 };
  document.body.dataset.riding = "drone";
  $("flyDrone").classList.add("on");
  $("flyDrone").setAttribute("aria-pressed", "true");
  $("droneHealth").textContent = "100";
  $("droneHealth").removeAttribute("data-low");
  $("droneLandmark").textContent = "";
  $("droneBar").hidden = false;
  $("droneView").textContent = "Drone's camera";
  updateBikeUI();
  canvas.focus({ preventScroll: true });
  // The keyboard legend stays on the flight panel. Touch replaces it with sticks.
  if (touchSticks()) notice("Left stick to climb, descend and turn. Right stick to fly. Drag to look around.", 8000);
  dirty = true;
}
function droneView() {
  if (!ride?.drone) return;
  endFlyby();
  ride.seat = !ride.seat;
  ride.orbit = ride.elevation = 0;
  $("droneView").textContent = ride.seat ? "Outside view" : "Drone's camera";
  canvas.focus({ preventScroll: true });
  dirty = true;
}
function advanceDrone(dt) {
  const gamepad = navigator.getGamepads?.().find?.((g) => g?.connected && g.axes.length >= 4) ?? null;
  let stick = sticks(held, pads, gamepad);
  const before = ride.craft;
  if (destinationInput?.stick) {
    if (stick.turn || stick.ahead || stick.side || stick.climb) directions.cancel("You have control.", true);
    else stick = destinationInput.stick;
  }
  const typing = document.activeElement?.matches?.("input, select, textarea");
  roofs.update(solids, before.x, before.y);
  below.update(before.x, before.y).catch(console.error);
  if (ride.preview) {
    ride.preview.age += dt;
    if (ride.preview.age >= 7 || stick.climb || stick.turn || stick.ahead || stick.side || ride.dragging) endFlyby();
  }
  const contacts = flightContacts(before, dt, {
    points: trees?.visible && canopy?.points, dimensions: crownDimensions, terrain,
    groups: [ground, avenue?.life, network.overhead], cars: carsShown() ? cars.streetCars : [],
    parked: parkedCars(), still: reducedMotion.matches || state.light === "time",
  });
  const next = flyDrone(before, typing ? sticks(new Set()) : stick, dt, survey, true, contacts);
  toBridge(before, next, 1.4, true);
  // The loaded Boston terrain and roof index also support drone flight.
  // Keep the old edge outside their bounds, and for the Geometry view.
  const road = nav.nearest(next.x, next.y, { dx: Math.sin(next.yaw), dy: Math.cos(next.yaw) });
  const surveyArea = boston?.group.parent && !state.plain ? boston : null;
  if (atFlightEdge(before, next, road.dist, ride.road, surveyArea)) {
    Object.assign(next, { x: before.x, y: before.y, vx: 0, vy: 0, splash: false });
    if (!ride.edge) notice("That's the edge of the map.");
    ride.edge = true;
  } else {
    ride.edge = false;
    ride.road = road.dist;
  }
  if (next.splash) {
    ride.craft = next;
    return landDrone("Drone fell in the water. Back at the launch point.", true);
  }
  if (!ride.highNotice && next.z > CEILING + survey(next.x, next.y).land) {
    ride.highNotice = true;
    notice("High flight is simulated. Hold Shift to climb faster.");
  }
  if (next.capped && !before.capped) notice(AIR_CEILING + " ft · top of the simulated airspace.");
  ride.craft = next;
  if (next.crashed) return landDrone("Drone crashed. Back at the launch point.", true);
  if (next.damage > (before.damage ?? 0)) {
    if (directions?.active) directions.cancel();
    endFlyby();
    if (next.failed && ride.seat) droneView();
    notice(next.failed ? "Motors failed. The drone is falling." : "Impact · " + (100 - next.damage) + "% health left.");
    $("droneHealth").textContent = String(100 - next.damage);
    $("droneHealth").toggleAttribute("data-low", next.damage >= 65);
  }
  ride.pose = { at: [next.x, next.y] };
  // The view turns with the drone. After a look around, it swings back behind once you fly on.
  if (!ride.dragging && ride.orbit && (stick.turn || stick.ahead || stick.side)) {
    ride.orbit = Math.atan2(Math.sin(ride.orbit), Math.cos(ride.orbit)) * Math.exp(-2.6 * dt);
    if (Math.abs(ride.orbit) < 0.002) ride.orbit = 0;
  }
  // Keep drawing while the propellers turn.
  dirty = true;
  ride.yaw = next.yaw;
  if (performance.now() > (ride.streetWait ?? 0)) {
    ride.streetWait = performance.now() + 500;
    ride.target.route = nav.sample(road).name;
  }
  const { floor } = column(survey(next.x, next.y), next.z), put = (id, text) => { if ($(id).textContent !== text) $(id).textContent = text; };
  put("droneLand", next.landed ? "Walk here" : "Land");
  put("droneHeight", String(Math.max(0, Math.round(next.z - GEAR - floor))));
  put("droneFar", String(Math.round(Math.hypot(next.x - next.home[0], next.y - next.home[1]))));
  put("droneSpeed", String(Math.round(mph(next))));
  put("droneFacing", ["N", "NE", "E", "SE", "S", "SW", "W", "NW"][((Math.round(next.yaw / (pi / 4)) % 8) + 8) % 8]);
  if (needsBlock(ride.pose.at, anchor, pendingCenter)) loadBlock().catch(error);
}
let flightTargets;
function showFlightLandmark() {
  const now = performance.now();
  if (now < (ride.labelAt ?? 0)) return;
  ride.labelAt = now + 160;
  const note = $("droneLandmark");
  const name = ride.preview ? "" : landmarkInView(cam, flightTargets ??= flightLandmarks(byRow), {
    range: droneRange(), fog: city.fog.density, ground: terrain.elevationAt, top: roofs.top,
    buildingAt: walls.buildingAt, height: b => distantHeight(b, state, bankPeaks, terrain.enabled) || b[1] || 12,
    trees: trees?.visible && canopy?.points, crown: crownDimensions,
  }, note.textContent);
  if (note.textContent !== name) note.textContent = name;
}
const poseNormal = new T.Vector3();
function poseDrone() {
  const enabled = !state.plain && $("airTraffic").checked && !utilities.mode && !network.mode && !(trains?.visible && trains.xray);
  $("spotFlight").hidden = !enabled || !!ride.craft.failed;
  if (!enabled) endFlyby();
  drone.group.visible = !ride.preview;
  if (ride.preview) return frameFlight(cam, ride.preview);
  const d = ride.craft, spot = survey(d.x, d.y), { floor } = column(spot, d.z);
  if (floor === spot.land && terrain.enabled) terrain.normalAt(d.x, d.y, poseNormal);
  else poseNormal.set(0, 1, 0);
  const night = Math.max(lighting.windowSky.nightFactor.value, state.light === "blueHourEmber" ? 0.7 : 0);
  drone.pose(d, { floor, normal: poseNormal, seat: ride.seat, night, overWater: floor === spot.waterline });
  const { eye, target } = droneCamera(d, ride, (x, y, z) => {
    const c = column(survey(x, y), z);
    return c.solid || z < c.floor + 0.8 || z > c.ceiling - 0.8;
  });
  if (!ride.seat) {
    // Under an arch, bring the view in front of the stone.
    const [a, b] = [target, eye].map(([x, y, z]) => ({ x, y, z })), clear = toBridge(a, b, 0.8), range = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
    if (clear < Infinity) for (let i = 0; i < 3; i++) eye[i] = target[i] + ((eye[i] - target[i]) * Math.max(1.2, clear - 0.8)) / range;
  }
  cam.position.set(eye[0], eye[2], -eye[1]);
  cam.lookAt(target[0], target[2], -target[1]);
}
// A drone can reach places a walker cannot. Leave the pilot in control
// there until they choose dry ground or use Escape to return to launch.
function droneFooting() {
  return walkingLanding(ride.craft, {
    survey, ground: standingHeight, blocked: carBlocked,
    wet: (x, y) => recovery.open(x, y, !state.plain && state.districts),
  });
}
function walkFromDrone() {
  if (!ride?.drone) return;
  const at = droneFooting();
  if (!at) {
    if (ride.craft.failed) return getOut("Back at the launch point.");
    endFlyby();
    $("droneReturn").hidden = false;
    notice("Move to clear ground or return to launch.", 4200);
    canvas.focus({ preventScroll: true });
    return;
  }
  landDrone("Back on foot.", true, at);
  canvas.focus({ preventScroll: true });
}
function landDrone(message, dropOff, at = null) {
  // Exits caused by a mode change also retain a valid touchdown. A
  // disabled aircraft never teleports the walker to the impact site.
  const d = ride.craft;
  const exact = dropOff && (at ?? droneFooting());
  if (dropOff && !exact && !d.failed && !d.splash && !d.crashed) {
    Object.assign(ride, crashLanding(d));
    if (message) message = "Back at the launch point.";
  }
  if (ride.craft.failed) Object.assign(ride, crashLanding(ride.craft));
  endFlyby();
  const exit = droneExit(ride);
  if (exact) exit[0] = exact;
  ride = null;
  drone.group.removeFromParent();
  below.group.removeFromParent();
  delete document.body.dataset.riding;
  delete pads.left;
  delete pads.right;
  $("droneLand").textContent = "Land";
  $("droneReturn").hidden = true;
  $("flyDrone").classList.remove("on");
  $("flyDrone").setAttribute("aria-pressed", "false");
  $("droneBar").hidden = true;
  held.clear();
  lastUI = 0;
  if (dropOff) stepOut(...exit, true, exact ? "landing" : false);
  updateBikeUI();
  if (message) notice(message, 4500);
  dirty = true;
}
function stepOut(spot, yaw, link = true, offroad = false) {
  pos = nav.nearest(...spot, { dx: Math.sin(yaw), dy: Math.cos(yaw) });
  // droneFooting already checked the actual drawn landing and walkway.
  const keep = offroad === "landing" || (offroad && !carBlocked(...spot) && !recovery.open(...spot, false));
  foot = keep ? [...spot] : null;
  focusB = null;
  selected = -1;
  state.yaw = yaw;
  state.tilt = 5 * rad;
  const s = at();
  if (link) history.replaceState(null, "", viewLink("point=" + Math.round(s.x) + "," + Math.round(s.y), state));
  if (Math.hypot(s.x - anchor[0], s.y - anchor[1]) > stride) loadBlock().catch(error);
}
// Only record a drop-off when leaving at this spot. A visit already has
// its own destination and URL, including history and shared camera links.
function getOut(message, dropOff = true) {
  if (ride?.subway) return leaveSubway(false, message);
  if (ride?.drone) return landDrone(message, dropOff);
  if (!ride?.car) return;
  if (ride.boat) return stepAshore(message, dropOff);
  if (ride.trip) return endTrip(message, dropOff);
  if (ride.rider) return getOff(message, dropOff);
  const { pose, yaw, wheel } = ride;
  motors.stop();
  ride = null;
  delete document.body.dataset.riding;
  delete document.body.dataset.driving;
  $("screenshotEnter").setAttribute("aria-keyshortcuts", "H");
  cam.clearViewOffset();
  $("carRig").toggleAttribute("hidden", true);
  $("drive").setAttribute("aria-pressed", "false");
  cars.board(null, false);
  cars.choose(null);
  held.clear();
  carsMoved = true;
  carsUI = lastUI = 0;
  if (pose && dropOff) stepOut(pose.at, yaw, true, wheel);
  updateBikeUI();
  if (message) notice(message, 4500);
  dirty = true;
}
function stepAshore(message, dropOff) {
  ride = null;
  delete document.body.dataset.riding;
  cam.clearViewOffset();
  $("quadPanel").hidden = true;
  held.clear();
  lastUI = 0;
  const [x, y] = quad.land();
  if (dropOff) {
    foot = [x, y];
    pos = nav.nearest(x, y);
    focusB = null;
    selected = -1;
    motion = createMotion();
    state.yaw = -1.2;
    state.tilt = 0;
    history.replaceState(null, "", viewLink("point=" + Math.round(x) + "," + Math.round(y), state));
    if (Math.hypot(x - anchor[0], y - anchor[1]) > stride) loadBlock().catch(error);
  }
  updateBikeUI();
  if (message) notice(message, 4500);
  dirty = true;
}
// Where to stand to look down the Brattle Street block from the Mass Ave end.
const brattleEnd = () => ({ id: "brattle", title: "Brattle Street", position: nav.nearest(-2056, -1670, { dx: -1, dy: -0.24 }), look: [-2012, -1662, -1.81, 0.02] });
async function showSquare(view, move = false) {
  if (move && state.plain) return;
  const request = ++squareRequest, on = view !== "today";
  const url = new URL(location.href);
  if (on) url.searchParams.set("square", view);
  else url.searchParams.delete("square");
  history.replaceState(null, "", url);
  for (const b of $("squareBar").querySelectorAll("button"))
    b.setAttribute("aria-pressed", String(b.dataset.square === view));
  $("squareNote").hidden = !on;
  $("squareTrucks").hidden = view !== "brattle";
  $("squareNote").querySelector("a").href = "baseline.html#place=harvard&square=" + view;
  const next = on ? version(await carFreeData(), view) : null;
  if (request !== squareRequest) return;
  square = next;
  // From the plaza the block is around the corner, so picking it walks you there.
  if (view === "brattle" && move && !state.plain && !state.roof && Math.hypot(at().x + 2160, at().y + 1695) > 140) return goPlace(brattleEnd(), true);
  await loadBlock(true);
}
function showBikes(on) {
  const url = new URL(location.href);
  setLayer(url.searchParams, "bikes", on ? "1" : "0");
  history.replaceState(null, "", url);
  if (on) bikes ??= walkBikes(city, nav, buildingObstacles(B), roadway(streets.roads), terrain);
  if (bikes) bikes.visible = on;
  if (!on) {
    bikesFailure = false;
    if (transitTip?.layer === bikes) showTrainCard(null);
  }
  dirty = true;
}

// Scheduled rides have their own clock. Never turn a scheduled stop into
// a live vehicle position or change the user's transit layer preferences.
const subwayDoors = OC_SUBWAY_DOORS;
let subwayData, subwayUI, subwayLoad, subwayRequest = 0;
function nearSubway() {
  if (!onFoot() || wardrobe || placeBusy || kaiju || fall || quadNear || !$("carOffers").hidden) return;
  const { x, y } = at();
  let nearest, distance = 65;
  for (const record of subwayDoors) {
    for (const [a, b] of record[2]) {
      if (Math.abs(a - x) > distance || Math.abs(b - y) > distance) continue;
      const gap = Math.hypot(a - x, b - y);
      if (gap < distance) { nearest = record; distance = gap; }
    }
  }
  return nearest;
}
async function openSubway(station) {
  if (embedded || placeBusy || kaiju || ride?.subway) return;
  if (directions?.active) directions.cancel();
  const dialog = $("subwayDialog"), request = ++subwayRequest;
  $("placeSettings").open = $("views").open = false;
  if (document.pointerLockElement) document.exitPointerLock();
  held.clear();
  setWalk(false);
  if (!dialog.open) dialog.showModal();
  $("subwayForm").hidden = true;
  $("subwayLoading").hidden = false;
  $("subwayLoading").textContent = "Opening the MBTA schedule…";
  const read = async url => {
    const response = await fetch(url);
    if (!response.ok) throw Error("Missing subway data");
    return response.json();
  };
  try {
    subwayLoad ??= Promise.all([read("data/subway-timetable.json?v=@@SUBWAY@@"),
      read("data/rail-depth.json?v=@@DEPTH@@"), packs.extras.load()]);
    const [data, depth] = await subwayLoad;
    if (subwayRequest !== request || !dialog.open) return;
    subwayData = { data, depth };
    subwayUI ??= subwayPanel($, data, boardSubway);
    const { x, y } = at();
    subwayUI.open(x, y, station);
  } catch {
    subwayLoad = null;
    if (request === subwayRequest) $("subwayLoading").textContent = "The schedule could not load. Close and try again.";
  }
}
async function boardSubway(run, waiting) {
  const dialog = $("subwayDialog"), request = ++subwayRequest;
  if (!dialog.open) return;
  $("subwayForm").hidden = true;
  $("subwayLoading").hidden = false;
  $("subwayLoading").textContent = "Opening " + run.calls[0].name + "…";
  try {
    await readyDrawings();
    if (request !== subwayRequest || !dialog.open) return;
    const { data, depth } = subwayData;
    const stage = subwayScene(city, data, depth, run, terrain, { sky: lighting.windowSky, field: () => avenue?.field });
    dialog.close();
    getOut();
    trips.close();
    boarding.cancel();
    offerCars(false);
    if (network.mode) setNetwork("");
    if (utilities.mode) setUnderground("");
    releasePlace();
    closeDetails();
    hideTreeCard();
    clearTurn();
    showTrainCard(null);
    setWalk(false);
    clearBike();
    held.clear();
    const saved = { plain: state.plain, memorial: state.memorial, roof: state.roof, districts: state.districts };
    Object.assign(state, { plain: false, memorial: true, roof: false, districts: true });
    if (run.calls.some(c => c.station === "place-chmnl")) loadBoston();
    const replay = { run, stage, saved, clock: subwayClock(run, waiting), end: run.calls.length - 1 };
    const current = ride = { target: run, rail: true, subway: replay, orbit: 0, elevation: 0, zoom: 1,
      windowSeat: false, pose: stage.track.sample(waiting ? Date.now() : run.departure) };
    current.yaw = current.pose.heading;
    // Pause the live renderer during the replay without clearing its
    // checkboxes or persisting a different choice to the link.
    if (trains?.visible) trains.visible = false;
    if ($("xray").checked) xrayGround(false);
    document.body.dataset.riding = "train";
    document.body.dataset.subway = "";
    $("subwayRide").hidden = false;
    canvas.focus({ preventScroll: true });
    advanceSubway(0);
    if (!current.pose.underground) await loadBlock(true);
    else if (replay.surface) loadBlock().catch(error);
    if (ride === current) {
      replay.start = performance.now();
      replay.clock.start(replay.start);
    }
  } catch (err) {
    console.warn("Scheduled ride unavailable", err);
    if (request !== subwayRequest) return;
    if (ride?.subway) return leaveSubway(false, "The subway ride could not load.");
    $("subwayLoading").textContent = "The subway ride could not load. Close and try again.";
  }
}
function advanceSubway(dt) {
  const r = ride.subway;
  const now = r.clock.step(Date.now(), performance.now(), r.end);
  // Wait on the platform. Eight seconds of illustrated boarding before
  // departure never changes the time assigned to the next platform.
  const visible = now >= r.run.departure - 8000;
  const position = now < r.run.departure ? null : now;
  if (r.last === position && r.seat === ride.windowSeat && visible === r.stage.train.visible &&
      Math.abs(ride.pose.heading - ride.yaw) < .001) {
    subwayUI.update(ride, now);
    return;
  }
  const pose = ride.pose = r.stage.track.sample(now);
  ride.yaw = rideHeading(ride.yaw, pose.heading, dt * r.clock.rate);
  r.stage.place(pose, ride.windowSeat);
  r.stage.moveSeat(pose, dt, reducedMotion.matches);
  r.stage.train.visible = visible;
  r.last = position;
  r.seat = ride.windowSeat;
  subwayUI.update(ride, now);
  // Let the current block finish, even if a fast replay has already
  // crossed its edge. loadBlock follows up at the latest position.
  r.surface = r.stage.track.surface(pose, r.end, r.clock.rate);
  if (r.start != null && r.surface && !pendingCenter && needsBlock(r.surface, anchor, null)) loadBlock().catch(error);
  dirty = true;
}
function subwayView(seat) {
  if (!ride?.subway || ride.pose.phase === "waiting") return;
  ride.windowSeat = seat;
  ride.orbit = ride.elevation = 0;
  ride.zoom = 1;
  dirty = true;
}
function subwaySkip() {
  const r = ride?.subway;
  if (r && ride.pose.phase === "waiting") r.clock.skip(performance.now());
}
function subwaySpeed(speed) {
  const r = ride?.subway;
  if (!r || ride.pose.index >= r.end) return;
  r.clock.setRate(speed, performance.now());
  dirty = true;
}
function subwayExit() {
  if (!ride?.subway) return;
  const { subway: r, pose } = ride;
  if (pose.index >= r.end) return leaveSubway(true);
  if (pose.phase === "waiting") return;
  const next = r.run.calls.findIndex((c, i) => i > pose.index && c.dropoff);
  if (next > 0) r.end = Math.min(r.end, next);
}
function leaveSubway(arrived, message) {
  if (!ride?.subway) return;
  const { subway: r, yaw } = ride;
  const call = r.run.calls[r.end];
  ++subwayRequest;
  ride = null;
  r.stage.dispose();
  held.clear();
  delete document.body.dataset.subway;
  delete document.body.dataset.riding;
  $("subwayRide").hidden = true;
  $("subwaySpeed").value = "1";
  cam.clearViewOffset();
  Object.assign(state, r.saved);
  if (arrived) {
    state.roof = false;
    const { entrances } = subwayData.data.stations[call.station];
    const landing = subwayLanding(entrances, r.stage.track.stops[r.end].exits, yaw, walls, travelSurfaces);
    stepOut(landing?.point ?? call.point, landing?.yaw ?? yaw, true, !!landing);
  }
  showMode();
  updateBikeUI();
  if ($("trains").checked) showTrains(true, false).catch(() => notice("Live trains could not load."));
  lastUI = 0;
  dirty = true;
  loadBlock(true).catch(error);
  canvas.focus({ preventScroll: true });
  if (message) notice(message);
}

async function showTrains(on, persist = true) {
  const request = ++trainRequest;
  const url = new URL(location.href);
  setLayer(url.searchParams, "trains", on ? "1" : "0");
  if (persist) history.replaceState(null, "", url);
  if (on) {
    trainsLoading ??= packs.extras.load().then(() => walkTrains(city, water, terrain, { sky: lighting.windowSky, field: () => avenue?.field }));
    try {
      const loaded = await trainsLoading;
      if (request !== trainRequest || !$("trains").checked) return;
      trains = loaded;
      if (ride?.subway) return;
    } catch (err) {
      trainsLoading = null;
      if (request !== trainRequest) return;
      throw err;
    }
    trains.xray = $("xray").checked;
    xrayGround($("xray").checked);
    const s = at();
    trainCount = trains.update(s.x, s.y);
  }
  if (trains) trains.visible = on;
  if (!on) {
    trainFailure = false;
    expireTransitTip(trains, 0);
    xrayGround(false);
  }
  dirty = true;
}
// A ride borrows a live layer. Leave the pedestrian position, camera settings
// and any layers enabled by the visitor intact when they get off.
function leaveRide() {
  boarding.cancel();
  if (!ride) return;
  const { layer, borrowed, cutaway, pose } = ride;
  ride = null;
  delete document.body.dataset.riding;
  if (cutaway) {
    $("xray").checked = false;
    if (trains) trains.xray = false;
    xrayGround(false);
  }
  if (borrowed) {
    $(layer).checked = false;
    (layer === "trains" ? showTrains : showBuses)(false, false);
  }
  cam.clearViewOffset();
  showTrainCard(null);
  updateBikeUI();
  if (pose) loadBlock().catch(error);
  lastUI = 0;
  dirty = true;
}

const boarding = packs.request(); // a live vehicle that is still loading
async function followRide(target) {
  try {
    if (!await boarding.after(packs.extras.load())) return;
  } catch {
    return trips.stopFollowing("The 3D vehicle layer could not load.");
  }
  if (placeBusy || target.at?.length !== 2 || !target.at.every(Number.isFinite))
    return trips.stopFollowing("3D view unavailable here.");
  getOut();
  offerCars(false);
  if (network.mode) setNetwork("");
  if (utilities.mode) setUnderground("");
  releasePlace();
  if (document.pointerLockElement) document.exitPointerLock();
  setWalk(false);
  closeDetails();
  hideTreeCard();
  clearTurn();
  showTrainCard(null);
  const rail = Object.hasOwn(CONSISTS, target.route);
  const layer = rail ? "trains" : "buses";
  const cutaway = target.route === "Red" && !$("xray").checked;
  const current = ride = { target, rail, layer, cutaway, borrowed: !$(layer).checked,
    orbit: 0, elevation: 0, zoom: 1, started: Date.now() };
  clearBike();
  $(layer).checked = true;
  if (cutaway) $("xray").checked = true;
  try {
    await (rail ? showTrains : showBuses)(true, false);
    if (ride === current) current.ready = true;
  } catch {
    if (ride === current) trips.stopFollowing("The 3D vehicle layer could not load.");
  }
}

// Match against the vehicle layer's own latest frame after it has applied the
// age, service area, track and road checks. Never chase a raw GPS coordinate.
function advanceRide(dt) {
  if (ride?.subway) return advanceSubway(dt);
  if (ride?.car) return advanceDrive(dt);
  if (ride?.drone) return advanceDrone(dt);
  if (!ride?.ready) return;
  const layer = ride.rail ? trains : buses;
  if (!layer?.visible || layer.error) return trips.stopFollowing("Live vehicle position unavailable.");
  if (!layer.pose) {
    if (!ride.pose && layer.retrieved < ride.started && Date.now() - ride.started < 30000) return;
    return trips.stopFollowing("This trip no longer has a fresh position on a mapped street or track.");
  }
  const pose = layer.pose;
  const yaw = rideHeading(ride.yaw, pose.heading, dt);
  if (!ride.pose) lastUI = 0;
  if (ride.pose !== pose || ride.yaw !== yaw) dirty = true;
  ride.pose = pose;
  ride.yaw = yaw;
  if (needsBlock(pose.at, anchor, pendingCenter)) loadBlock().catch(error);
}

let fieldLight;
function summerStreet(roof) {
  return !roof && !state.plain && !network.mode && !utilities.mode && !(trains?.visible && trains.xray);
}
function fieldEnabled() {
  return liveLook?.precipitation !== "rain" && state.light !== "rain" &&
    (state.light === "day" || state.light === "morning" || state.light === "golden" ||
      state.light === "blueHourEmber" || state.light === "lateNight" || !!timedLook || !!liveLook || !!embedNight);
}
const summerBudget = summerPreview && performanceBudget(graphics);
function resolution() {
  const dpr = summerBudget ? summerBudget.ratio(innerWidth,innerHeight,devicePixelRatio)
    : Math.min(devicePixelRatio,innerWidth < 700 ? 1.45 : 1.55);
  if (dpr !== renderer.getPixelRatio()) renderer.setPixelRatio(dpr);
}
function setup() {
  if (summerPreview) {
    onPhotoLoad(() => { dirty = true; });
    fieldLight = summerLight(() => { dirty = true; });
    addEventListener("keydown", e => {
      if (e.key.toLowerCase() !== "g" || e.repeat || e.altKey || e.metaKey || e.ctrlKey ||
        e.target.matches?.("input,textarea,select,[contenteditable]")) return;
      notice(fieldLight.toggle() ? "Bounced light on" : "Bounced light off", 1350);
    });
  }
  renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  resolution();
  // On dense desktop displays the street view is already supersampled.
  // Avoid an additional multisample resolve above a full HD frame.
  contact = streetContact(renderer, { highDensityLimit: summerPreview ? 1750000 : 2100000, summer: fieldLight });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  city.background = new T.Color("#cfe6ee");
  city.fog = new T.FogExp2("#e7e8dc", 0.0039);
  skybox = sky(city);
  skybox.scale.setScalar(1.32);
  sun = new T.DirectionalLight();
  const fill = new T.HemisphereLight();
  city.add(sun, sun.target, fill);
  lighting = createLighting(sun, fill, skybox, city.fog, city.background,
    summerPreview && summerSky(() => { dirty = true; }), graphics === "full" ? createAtmosphere() : null);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(innerWidth < 700 ? 1024 : summerBudget && summerBudget.tier === 2 ? Math.min(4096, renderer.capabilities.maxTextureSize) : 2048);
  Object.assign(sun.shadow.camera, {
    left: -165,
    right: 165,
    bottom: -155,
    top: 155,
    near: 1,
    far: 1000,
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = 0.08;
  sun.shadow.bias = -0.00030; // Keep the same 0.3 ft offset across the deeper camera.
  mats = materials();
  // Oblique views down a street are the common case here. Eight samples keep slabs and siding crisp.
  sharpness = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  for (const { mat } of Object.values(mats)) if (mat.map) mat.map.anisotropy = sharpness;
  for (const v of Object.values(mats)) v.mat.userData.shared = true;
  function size() {
    if (summerBudget) resolution();
    renderer.setSize(innerWidth, innerHeight, false);
    cam.aspect = innerWidth / innerHeight;
    cam.fov = innerWidth < 640 ? 73 : 66;
    cam.updateProjectionMatrix();
    if(localView)localView.fit();else applyLighting();
    dirty = true;
  }
  size();
  addEventListener("resize", size);
}
const tileNotice = "Some city models could not load. Showing footprint volumes here.";
function notice(s, lasting = 3800) {
  clearTimeout(statusTimer);
  $("notice").textContent = s;
  $("notice").hidden = false;
  statusTimer = setTimeout(() => ($("notice").hidden = true), lasting);
}
// Sunlight is aimed at the local street, so shadows keep their depth range on a hill.
function aimSun(x, y) {
  lighting.aim(x, y);
  const lift = domeOrbit() ? courtMesh.geometry.boundingBox.max.y - 10 : terrain.elevationAt(x, y);
  for (const p of [sun.position, sun.target.position]) p.y += lift;
  snapShadow(sun);
}
function shadowAt(x, y) {
  aimSun(x, y);
  renderer.shadowMap.needsUpdate = true;
}
let shadowCenter = [Infinity, Infinity];
function blockCenter(s) {
  return !ride?.pose && state.roof && focusB ? focusB : [s.x, s.y];
}
// Trees and trim hide the glass, glass hides the walls and buildings hide the ground. Drawing in
// that order skips shading for anything already covered. The picture is the same.
function nearestFirst(ground, buildings) {
  for (const mesh of buildings.children) {
    if (mesh.renderOrder) continue;
    if (mesh.name === "Glazing" || mesh.userData.pilotGlass) mesh.renderOrder = 1;
    else if (mesh.geometry?.attributes.wallInfo) mesh.renderOrder = 2;
  }
  for (const mesh of ground.children)
    if (mesh.isMesh && !mesh.renderOrder && !mesh.material.transparent) mesh.renderOrder = 3;
}
const requestGround = groundJobs(() => {
  const worker = new Worker("walk/ground-worker.js?v=@@GROUND@@");
  worker.postMessage({ setup: { water } });
  return worker;
});
const requestTrees = geometryJobs(
  () => new Worker("walk/tree-worker.js?v=@@WORKER@@"),
  (output) => output.wood && output.leaves,
);
const requestBuildings = geometryJobs(
  () => new Worker("walk/building-worker.js?v=@@BUILDINGS@@"),
  ({ shells, pilot }, input) =>
    shells.rows instanceof Map && shells.rows.size === input.houses.length &&
    shells.vertices instanceof Float32Array && shells.surfaces instanceof Uint8Array &&
    shells.vertices.length === shells.surfaces.length * TRIANGLE_FLOATS &&
    shells.eaves instanceof Float32Array && shells.eaves.length === shells.surfaces.length &&
    shells.finishes instanceof Uint8Array && shells.finishes.length === shells.surfaces.length &&
    Array.isArray(pilot) && !!pilot.length === !!input.sites.length,
);
const previousMaterials = new Set();
const retiring = blockRetirement();
let inventory, treeRecords, treeShape = () => undefined, shapeData;
let canopy, sceneBusy = false;
// A block and its tree window can finish in either order. A manual
// step is ready when the new camera can use its own tree distances.
function sceneStatus() {
  const busy = !!(building || (!localView && !state.roof && canopy?.jumping));
  if (busy === sceneBusy) return;
  sceneBusy = busy;
  if (busy) canvas.setAttribute("aria-busy", "true");
  else canvas.removeAttribute("aria-busy");
}
function crownDimensions(tree) {
  return crownSize(tree, describeTree, clamp(5 + (tree[2] || 14) * 0.4, 7, 14));
}
function describeTree(p, level) {
  const record = treeRecords.get(p);
  let shape = record && treeShape(record[1]);
  if (shape && !state.plain && state.districts) {
    if (record[1] === 8683 && byRow?.has(5754))
      shape = windsorElm(shape, p, districtStudy(byRow.get(5754), terrain.enabled));
    else shape = auburnTree(record[1], p, shape, byRow, terrain.enabled);
  }
  return [p[0] / 10, -p[1] / 10, p[2] || 11, level === 2,
    record?.[0], record?.[1], shape, level];
}
function blockTrees(x, y) {
  const ordered = [];
  // The MIT lawns are visible from cross streets outside the Avenue.
  if (state.avenue) campusCanopy({ tree: (...point) => ordered.push(point) }, x, y, innerWidth < 700, stride * 3);
  return ordered;
}
// A commute loads the road ahead of it. Everything else loads around the camera.
let buildSeconds = 8; // how long the last block took while the visitor kept moving
const riding = () => bikeActive() || !!ride?.drone || !!kaiju;
function loadCenter() {
  const s = at(), d = ride?.craft;
  if (ride?.subway?.surface) return ride.subway.surface;
  if (ride?.trip && ride.center) return ride.center;
  if (!riding()) return blockCenter(s);
  return aimAhead([s.x, s.y], d ? [d.vx, d.vy] : kaiju ? [motion.drive * Math.sin(motion.heading), motion.drive * Math.cos(motion.heading)] : [bike.speed * Math.sin(state.yaw), bike.speed * Math.cos(state.yaw)], buildSeconds);
}
// Nothing sets state.plain to false before the drawings are in. Geometry opens
// without them, so each switch to Illustrated waits here first.
let fitted = false;
async function readyDrawings() {
  await packs.drawings.load();
  fitDrawings();
}
async function loadBlock(force = false) {
  const center = loadCenter();
  if (!force && !needsBlock(center, anchor, pendingCenter, riding() ? ridingReach : undefined)) return;
  retiring.flush();
  pendingCenter = center;
  const [x, y] = center;
  const seq = ++stamp;
  building = true;
  sceneStatus();
  try {
    // Start the light request alongside the building work. Use the eye
    // because the block center can run well ahead of a bike or a drone.
    if (fieldLight && state.grade && summerStreet(state.roof && !ride?.pose) && fieldEnabled()) {
      const eye = at();
      fieldLight.prepare(eye.x, eye.y, embedNight ? "live" : state.light, timedLook ?? liveLook ?? embedNight);
    }
    await buildBlock(seq, x, y, force);
  } finally {
    if (seq === stamp) {
      building = false;
      pendingCenter = null;
      sceneStatus();
    }
  }
  // Movement or a view change may have shifted the center while waiting.
  if (seq === stamp && !localView && (!ride?.subway || ride.subway.surface)) {
    const [cx, cy] = loadCenter();
    if (Math.hypot(cx - x, cy - y) > stride) return loadBlock();
  }
}
// The Carleton podium and tower are already modeled for Memorial Drive.
// They have no base height in Walk. Let those same designs meet the
// completed station on Main Street, respecting both visibility controls.
const carleton = new Map((typeof OC_CARLETON === "undefined" ? [] : OC_CARLETON).map(b => [b[0], b]));
// The court extends inland past the waterfront's loading radius. Reuse
// its existing five-row ownership checks without loading the whole river.
const courtOnly = new Map();
const bankPeaks = new Map(typeof OC_BANK_PEAKS === "undefined" ? [] : OC_BANK_PEAKS);
let waterfrontBuildings, distanceToWater, distanceToLake;
// Tall, stepped roofs are especially visible when a single-height skyline
// extrusion takes over. Keep them on the existing 1,050 ft tile budget.
function inBlock(b, x, y) {
  const tall = !state.plain && (b[1] >= 55 || b[6]?.[4] >= 55 ||
    (state.memorial && !b[1] && bankPeaks.get(b[4]) >= 55));
  if (near(b.box, x, y, tall ? 1000 : 760)) return true;
  // A low mill, arcade or storefront can still span the view across
  // a park. Keep it with its neighbors inside the same survey tiles.
  if (!state.plain && !tall && near(b.box, x, y, 1000)) {
    if (state.avenue && isAvenueStudy(b)) return true;
    if (state.districts && (b[1] >= 32 || b[6]?.[4] >= 32) && districtStudy(b, terrain.enabled)) return true;
  }
  // Tall illustrated fronts on footprints without a survey mesh cost no
  // tile fetch. Keep those roofs and their openings with the skyline. A
  // taller municipal height can describe a whole multi-wing complex.
  if (!state.plain && near(b.box, x, y, walkDetail.skyline)) {
    if (state.avenue && estimatedHeight(b) >= 50) return true;
    const site = state.districts && districtStudy(b, terrain.enabled);
    if ((!b[6] || drawnOnFootprint(b, site)) && (site?.peak ?? site?.height) >= 50) return true;
  }
  // Keep the lightweight, painted wall just past the edge of its tile
  // window when the neighborhood study and the survey are both present.
  // Reuse cached models only. A missing tile keeps the skyline fallback.
  if (state.plain || !near(b.box, x, y, walkDetail.district) || !hasModel(b[4])) return false;
  return (state.avenue && isNamedAvenueStudy(b)) ||
    ((tall || b[1] >= 32) && state.districts && !!districtStudy(b, terrain.enabled)?.blank);
}
// The dome and five connected wings are visible over the river well
// beyond the first survey tile. Use the same limit as the skyline.
function courtInView(x, y) {
  return !state.plain && state.memorial &&
    Math.hypot(x - domeStop.focus[0], y - domeStop.focus[1]) < walkDetail.skyline;
}
async function buildBlock(seq, x, y, force) {
  // Water in view needs the surveyed shoreline even with the park switched off.
  const waterfrontNear = !state.plain && (distanceToWater(x, y, parkRange) < parkRange || courtInView(x, y));
  const bank = !state.plain && state.memorial && (nearMemorial(x, y, parkRange) || nearBridge(x, y, parkRange) || distanceToWater(x, y, parkRange) < parkRange ||
    nearNewell(x, y, parkRange) || riverCrossings.some(([span]) => span.near(x, y, parkRange)));
  const changed = terrain.setRoutes?.(!state.plain && state.avenue, !state.plain && state.memorial, !state.plain);
  // Walk uses the district facades instead of the park's simplified boat bays.
  // Rebuild the cached landings when the user switches those facades on or off.
  if (river && (changed || river.userData.boathouses !== state.districts)) {
    dispose(river);
    river = null;
  }
  if (changed || terrain.raised !== bank) {
    terrain.raised = bank;
    terrainSites.clear();
    // The selected parcel and estimate can outlive a block. Reseat both
    // when switching the illustrated grade beneath them (e.g. 515 Memorial).
    marked = undefined;
    if (envelope && P[selected]) seatEnvelope();
  }
  const studies = !state.plain && state.memorial && (bank || waterfrontBuildings.some(b => inBlock(b, x, y)));
  const station = !bank && !state.plain && state.districts && state.memorial &&
    byRow.has(17920) && near(byRow.get(17920).box, x, y, 750);
  // High keeps a handful of authored river landmarks in sight from
  // either bank and from the drone, without widening the city grid.
  const sightlines = graphics === "full" && !state.plain && state.districts
    ? riverSightlines(byRow, x, y, innerWidth < 700, stride) : null;
  const [missing, waterfront] = await Promise.all([
    ensureTiles(x, y, state.plain, sightlines?.size ? riverTile : null), studies ? walkWaterfront(modelFor) : null,
    bank || studies || station || waterfrontNear ? packs.riverside.load() : null,
    visiblePlaza(square, state.plain, x, y) || (!state.plain && nearSpecial(x, y, 950)) ? packs.extras.load() : null,
  ]);
  if (seq !== stamp) return;
  // A cached full study can cover a missing tile. Keep valid compact
  // entries if neither the survey nor the backup is available.
  const backup = missing && waterfront?.incomplete &&
    waterfrontBuildings.some(b => inBlock(b, x, y) && waterfront.incomplete(b[4]))
    ? await memorialRecords() : null;
  if (seq !== stamp) return;
  const fallback = station ? carleton : courtInView(x, y) ? courtOnly : null;
  const records = backup ?? waterfront ?? fallback;
  // Planned buildings take the place of today's footprints. A lot cleared for a zoning
  // estimate shows the estimate alone.
  const standing = (state.plain ? [] : await approvedNear(x, y)).filter((m) => cleared < 0 || m.lot !== cleared);
  if (seq !== stamp) return;
  if (sightlines) for (const row of sightlines)
    if (!hasModel(row) || !districtStudy(byRow.get(row), terrain.enabled)) sightlines.delete(row);
  const stage = { g: new T.Group(), h: new T.Group(), t: new T.Group(), sightlines };
  const steps = assembleBlockSteps(seq, x, y, force, bank, records === carleton, missing, records, stage, standing);
  try {
    const began = performance.now();
    if (force) finishNow(steps);
    else await runSlices(steps, () => seq === stamp, riding() ? resumeSoon : undefined, riding() ? 8 : undefined);
    if (!force && seq === stamp) buildSeconds = Math.min(20, (performance.now() - began) / 1000);
  } finally {
    if (stage.g !== ground) {
      stage.district?.dispose();
      stage.street?.field.texture.dispose();
      dispose(stage.g);
      dispose(stage.h);
      dispose(stage.t);
      dispose(stage.river);
    }
  }
}

// Build into private groups. Until the final swap we may be cancelled at
// any yield by a newer camera, terrain change, or display-mode switch.
function* assembleBlockSteps(seq, x, y, force, bank, station, missing, records, stage, standing) {
  const { g, h, t } = stage;
  const gone = new Set(standing.flatMap((m) => m.replaces));
  const planned = standing.filter(({ placement: { east, north } }) => near([east, north, east, north], x, y, 760));
  // Exclude the lot before dispatching shells or selecting the illustrated
  // facades. The Avenue skyline and Memorial's linked wings can also draw
  // buildings outside the local block.
  const keep = (b) => !gone.has(b[4]) && (cleared < 0 || b[5][0]?.[0] !== cleared);
  const basin = bank && terrain.enabled && terrain.basin && nearBasin(x, y);
  // The same selection drives both omission and drawing. A cleared lot or
  // approved project must never grow a second shelter from the scenery.
  const shelters = basin ? sheltersAt(x, y, byRow, keep) : null;
  if (shelters) for (const row of shelters.keys()) gone.add(row);
  // Only the skyline reaches beyond the detailed block. Reject distant
  // boxes once, before either pass does model or frontage lookups. Keep
  // the source order for picking, overlap and material batches.
  const { sightlines } = stage;
  const nearby = B.filter(b => (near(b.box, x, y, walkDetail.skyline) || sightlines?.has(b[4])) && keep(b));
  const west = !state.plain && westNear(x, y);
  const east = !state.plain && eastNear(x, y);
  // Reserve each illustrated footprint once, before pilot and worker selection.
  // Keep Mass Ave studies and the linked Killian Court wings with their renderers.
  const campusOwns = b => {
    const westSpec = west && westBuilding(b);
    if (!westSpec && !(east && eastBuilding(b))) return false;
    if (state.avenue && isNamedAvenueStudy(b)) return false;
    if (records && courtBuildings.get(b[4]) === b[0]) return false;
    const study = state.districts && districtStudy(b, terrain.enabled);
    return useCampusModel(b[4], westSpec, study);
  };
  // Retain the silhouette past the survey tile edge only for self-contained
  // towers. A district, Court or named avenue drawing still takes precedence.
  const localRows = nearby.filter(b => inBlock(b, x, y) || sightlines?.has(b[4]) ||
    (east && inTowerRange(b, x, y) && campusOwns(b)));
  const campusRows = west || east ? localRows.filter(campusOwns) : [];
  const campus = new Set(campusRows);
  const group = campus.size ? localRows.filter(b => !campus.has(b)) : localRows;
  const detail = !state.plain && state.textured;
  if (detail) surfaces ??= streetMaterials(mats, innerWidth < 650 ? 512 : 1024, sharpness);
  const along = !state.plain && state.avenue && onAvenue(streets, x, y, avenueRange);
  const avenueFronts = along || (!state.plain && state.avenue && (nearBrook(x, y) || group.some(isAvenueStudy)));
  // Leave the plan studies and utility symbols with their own ground.
  const plaza = visiblePlaza(square, state.plain, x, y);
  g.userData.cutaway = !!(network?.mode || utilities?.mode);
  const illustratedStreet = !state.plain && !g.userData.cutaway && !riverDesign && !plaza;
  const finish = detail && illustratedStreet
    ? blockFinish(streets, sidewalkData, paintData, x, y, along) : null;
  const nextMats = !detail ? mats : bank && !along ? surfaces.waterfront
    : finish && !along ? (surfaces.neighborhood ??= neighborhoodMaterials(surfaces.mats)) : surfaces.mats;
  const fixtures = finish ? Object.assign(Object.create(nextMats), nextMats, { fittedStreet: true }) : nextMats;
  if (bank) riverStreets ??= localStreets(streets);
  const local = bank ? riverStreets : streets;
  const harvard = !state.plain && nearHarvard(x, y);
  // The plaza, lights and crowds have a local radius. Keep the same
  // building owner for as long as its footprint is loaded, even when
  // looking down Massachusetts Avenue from outside the plaza radius.
  const squareFronts = harvard || (!state.plain && group.some(drawnHere));
  const distantSites = new Map();
  const frontages = !state.plain && state.districts
    ? districtSites(group, x, y, innerWidth < 700, hasModel, drawnHere, distantSites, terrain.enabled, walkDetail.district) : null;
  if (frontages) {
    retainRiverStudies(sightlines, frontages, distantSites);
    frontages.hiker = nearHiker(x, y);
    frontages.common = nearCircle(x, y);
    frontages.park = nearPark(x, y);
    frontages.longfellowPark = nearLongfellowPark(x, y);
    frontages.alden = nearAlden(x, y);
    frontages.field = nearField(x, y);
    frontages.sumner = nearSumner(x, y);
    frontages.johnston = nearJohnston(x, y);
    frontages.washingtonGate = nearWashingtonGate(x, y);
    frontages.fort = nearFort(x, y);
  }
  yield;
  const points = state.plain ? [] : blockTrees(x, y);
  if (west) groves((u, v, h) => {
    const [e, n] = mitWorld(u, v);
    if (Math.hypot(e - x, n - y) < 1050) points.push([e, -n, h]);
  });
  // Trees follow the visitor. A block aimed ahead of a rider must not move them.
  const crowns = riding() ? blockCenter(at()) : [x, y];
  const reuseCanopy = !force && canopy?.points === local.trees && !outsideOverlap(crowns, canopy.center);
  const nextCanopy = state.plain ? null : reuseCanopy ? canopy : streetCanopy(local.trees, describeTree, innerWidth < 700, summerPreview);
  if (frontages?.has(3751)) boathouseGrove({ tree: (...point) => points.push(point) }, x, y, stride);
  courtPlantings(frontages, {
    tree: (...point) => points.push(point),
    shrub: (...point) => points.push(["shrub", ...point]),
  }, x, y, innerWidth < 700, stride * 2);
  // Only movement can keep drawing the previous block. Opening the page,
  // jumping to a distant camera or changing modes must never wait on a worker.
  const pending = !force && points.length && requestTrees(seq, points);
  const stata = !force && !state.plain && prepareStata(group, solids,
    () => new Worker("walk/stata-worker.js?v=@@STATA@@"));
  // Four of the pilot sites also have a street study. Choose a single
  // owner before either generator emits walls, and leave the pilot alone
  // if a building ID no longer identifies one and only one footprint.
  const studies = avenueFronts ? group.filter(studyFor) : [];
  // Background sites with a City mesh go to the ordinary house renderer.
  const omit = new Set(meshed);
  for (const b of studies) if (byId.get(b[0]) === b) omit.add(b[0]);
  // A study fitted to a later survey can take over one of the original sites.
  if (frontages) for (const b of group)
    if (frontages.get(b[4])?.replacesPilot && byId.get(b[0]) === b) omit.add(b[0]);
  // A tall pilot can have a stepped roof or a different setback from
  // its survey mesh. Keep its silhouette until it leaves the block.
  const retain = new Set();
  for (const b of group)
    if (((!b[6] && b[1] >= 55) || b[6]?.[4] >= 120) && byId.get(b[0]) === b) retain.add(b[0]);
  const sites = [];
  if (!state.plain) for (const site of selectPilot(x, y, 485 + stride, omit, retain)) {
    const b = byId.get(site.id);
    if (!b || (keep(b) && !campus.has(b))) sites.push(walkPilot(site, b, nearby));
  }
  // Nearby and distant views must agree about who draws each shell.
  // Retain the waterfront studies for authored wings, towers and terraces.
  const houseRows = new Set();
  if (records) for (const b of group)
    if (b.business?.peak || useHouseShell(b, records.get(b[4]), hasModel(b[4]))) houseRows.add(b[4]);
  let buildings;
  if (!force && !state.plain) {
    const ids = new Set(sites.map((site) => site.id));
    const { houses: far, transfer } = shellInputs(group, x, y, (b) =>
      ids.has(b[0]) || frontages?.has(b[4]) || (records?.has(b[4]) && !houseRows.has(b[4]) && !distantSites.has(b[4])) ||
      isFoundry(b) || landmarkFor(b) || (avenueFronts && isAvenueStudy(b)) || (squareFronts && drawnHere(b)), walkDetail, state.plain);
    if (far.length || sites.length) buildings = requestBuildings(seq, { houses: far, sites }, transfer);
  }
  yield;
  const riverWork = riverDesign && !state.plain ? riverPatch(x,y) : null;
  const deck = !state.plain && state.avenue && nearDeck(x, y);
  g.userData.waterOffset = bank || deck ? 4.5 : .13;
  const drawnWater = illustratedStreet ? summerPonds(g,water,x,y,bank || deck, !!local.riverWater,
    summerPreview ? null : nextMats.solid.mat, terrain) : water;
  const fittings = yield* drawGroundSteps(g, local, drawnWater, x, y, nextMats, riverWork, along, bank || deck, false, harvard ? twinGlobe : undefined, finish, deck, basin ? terrain.basin : null, terrain.enabled, state.plain ? null : water);
  if (finish) {
    drawTactile(g, x, y);
    yield;
    yield* rampGradeSteps(g, x, y);
  }
  yield;
  if (illustratedStreet && state.stopSigns) drawApproachSigns(g, x, y);
  // Only the full version shows the plaza finished. The Brattle block leaves the rest as it is today.
  const finished = !!plaza?.service_lanes;
  if (harvard) {
    paveSquare(g, x, y, finished, !!finish);
    squareLamps(g, streets.lights);
  }
  if (plaza) pavePlaza(g, plaza, nextMats);
  const stationGate = illustratedStreet && frontages
    ? stationApproaches(g, x, y, frontages, nextMats.walk, innerWidth < 700, stride) : null;
  if (detail && new URLSearchParams(location.search).get("wear") !== "0")
    serviceFinish(g, x, y, innerWidth < 700, () => { dirty = true; });
  // Capture only the pavement meshes. The shared AO canvas still belongs
  // to the visible block until this one is ready to take its place.
  // Keep the water in the scene and mirror pass, outside the moving
  // pavement clip and the worker's local height window.
  const pavement = { children: g.children.filter(mesh => !mesh.geometry?.userData.waterTiles), userData: g.userData };
  if (fittings) g.add(fittings);
  const surfaceCount = g.children.length;
  const foundry = !state.plain && hasModel(foundryRow) && group.find(isFoundry);
  const study = foundry ? { building: foundry, omitVertex: oldVestibule } : null;
  yield;
  const showHomes = !state.plain && new URLSearchParams(location.search).get("homes") !== "0";
  const districtGates = gateOpenings(frontages, gates);
  const yardGates = showHomes ? houseOpenings(group, P, modelFor, frontages, districtGates) : districtGates;
  const closeModel = row => {
    const b = byRow.get(row);
    return b && group.includes(b) && hasCloseDetail(b, x, y, walkDetail.entry, force ? undefined : solids);
  };
  const streetGates = state.plain ? yardGates : photoGates(closeModel, yardGates);
  const openings = stationGate ? (...run) => stationGate(...run) ?? streetGates?.(...run) : streetGates;
  const railing = basin && matchingRailings(local.perimeters);
  if (!state.plain) yield* streetscapeSteps(g, local, x, y, fixtures,
    (...run) => (foundry && oldFence(...run)) || (west && replacedFence(...run)) || oldPlaza(...run) || (modeledFence(...run) && closeModel(10350)) || stationWork(frontages, ...run),
    railing ? (...run) => railingRest(...run) ?? openings?.(...run) : openings, stride);
  if (foundry) h.add(createFoundryFront());
  const finishGlass = detail ? mat => reflectSky(mat, lighting.windowSky) : null;
  if (finishGlass) {
    if (!surfaces.mats.glass.mat.userData.reflective) {
      const glass = mats.glass.mat.clone();
      glass.userData.shared = glass.userData.reflective = true;
      finishGlass(glass);
      surfaces.mats.glass = { ...mats.glass, mat: glass };
    }
  }
  // Pilot meshes come before the landmark and street layers. On blocks
  // without a pilot, overlap those layers with the ordinary roof and wall job.
  yield;
  let prepared = sites.length && buildings ? yield buildings : null;
  const pilot = mountPilot(h, prepared?.pilot ?? buildPilot(sites), finishGlass, sharpness);
  yield;
  const preparedStata = stata ? yield stata : null;
  const ordinary = addLandmarks(h, group, state.plain, solids, preparedStata);
  // Reserve named Avenue facades before houses() draws them. The Avenue's
  // affected map is populated during that draw, too late to decide ownership.
  const reserved = new Set(studies.map(b => b[4]));
  for (const row of houseRows) reserved.add(row);
  for (const row of distantSites.keys()) reserved.add(row);
  if (records && (cleared >= 0 || gone.size)) for (const b of B) if (!keep(b)) reserved.add(b[4]);
  if (frontages) for (const row of frontages.keys()) reserved.add(row);
  const nextBankRows = records ? yield* illustrateBankSteps(h,
    station ? ordinary.filter(b => records.has(b[4])) : ordinary, byRow, records, pilot, reserved,
    renderer, force ? null : ids => {
      const worker = new Worker("walk/finish-worker.js?v=@@FINISH@@");
      worker.postMessage(ids);
      return worker;
    }, courtInView(x, y), solids) : null;
  const drawnRows = [...localRows.map((b) => b[4]), ...gone, ...(cleared < 0 ? [] : B.filter((b) => !keep(b)).map((b) => b[4]))];
  // Killian Court can span the edge of the loaded block. Keep its far wings
  // out of the background wall batch as well.
  const loaded = nextBankRows || pilot.size || campus.size ? new Set(localRows) : null;
  if (nextBankRows) for (const row of nextBankRows) loaded.add(byRow.get(row));
  for (const id of pilot) loaded.add(byId.get(id));
  yield;
  const context = {
    all: nearby, near: loaded ? [...loaded] : group, x, y, group: h,
    mobile: innerWidth < 700, trimCell: walkDetail.facadeCell, skylineRange: walkDetail.skyline,
    roofProfileFor: state.plain ? undefined : roofLevels,
    modelFor(row) {
      const b = byRow.get(row);
      if (state.districts && drawnOnFootprint(b, districtStudy(b, terrain.enabled))) return;
      if (state.avenue && estimatedHeight(b)) return;
      const model = modelFor(row);
      if (model || !state.memorial || !bankPeaks.has(row)) return model;
      return waterfrontProfile(records, byRow.get(row));
    },
    roofColorOf: state.textures && !state.plain ? aerialRoof : undefined,
    displayColor(b, height) {
      const study = state.districts && districtStudy(b, terrain.enabled);
      // A color for one front must not cover the rest of the shell.
      return study?.blank ? study.tone : skylinePaint(b, height, state.textures);
    },
    displayHeight: b => skylineHeight(b, state, bankPeaks, terrain.enabled, frontages),
  };
  const street = stage.street = avenueFronts
    ? yield* avenueLayerSteps({
        ...context, streets, ground: g, mats: fixtures, facadesOnly: !along,
        sky: lighting.windowSky, fineRange: walkDetail.windows + 90, drawRange: walkDetail.avenue, overlap: stride, textured: detail, square: harvard,
      })
    : null;
  if (detail && (bank || along)) blendPaving(street?.mats ?? nextMats, surfaces.mats, pavingWeight);
  const nextSkyline = street ? street.skyline :
    state.plain || !state.avenue ? null : yield* skylineSteps(context);
  if (nextSkyline && !street?.bridge) {
    const supports = bridgeBackdrop(nextSkyline, streets, x, y, innerWidth < 700);
    if (supports) yield* drapeDetailsSteps(supports, terrain);
  }
  // The bridge reads flat water and fence heights before the block moves onto terrain.
  // Drape the independent pavement and river layers alongside the
  // incoming buildings. Forced moves never wait for a worker.
  const draping = !force && requestGround(seq, pavement, terrain, x, y);
  yield* drapeGroundSteps(draping?.other ?? pavement, terrain, x, y);
  yield;
  yield* drapePropsSteps(g, terrain, surfaceCount);
  if (frontages) {
    if (illustratedStreet) subwayEntrances(g, x, y, terrain, byRow, innerWidth < 700, stride, frontages);
    concordHiker(g, x, y, terrain);
    johnHarvard(g, x, y, terrain);
    lechmereStation(g, x, y, terrain);
    longyWall(g, x, y, terrain);
    downeySquare(g, x, y, terrain);
    cambridgeCommon(g, x, y, terrain);
    civilWarMonument(g, x, y, terrain);
    jfkPark(g, x, y, terrain);
    stage.longfellowPark = longfellowPark(g, x, y, terrain, nextMats.grass, streets.footpaths);
    aldenPark(g, x, y, terrain);
    sacramentoField(g, x, y, terrain);
    charlesSumner(g, x, y, terrain, nextMats.grass);
    johnstonGate(g, x, y, terrain);
    oldBuryingGround(g, x, y, terrain);
    washingtonGate(g, x, y, terrain);
    fortWashington(g, x, y, terrain, nextMats.grass);
  }
  if (deck) riverWall(g, x, y, terrain, basin);
  if (basin) {
    riverBank(g, x, y, terrain, deck);
    yield;
    riverPath(g, x, y, terrain, innerWidth < 700, shelters, railing);
  }
  yield;
  if (fittings) drapeDetails(fittings, terrain);
  if (street?.life) yield* drapeDetailsSteps(street.life, terrain);
  else if (street?.brookTrees) drapeDetails(street.brookTrees, terrain);
  if (!sites.length && buildings) prepared = yield buildings;
  const buffers = pending ? yield pending : null;
  yield;
  const remaining = nextBankRows ? ordinary.filter(b => !nextBankRows.has(b[4])) : ordinary;
  // The Avenue draws its own named fronts, so the Square adds only the buildings it leaves out.
  const squareStart = h.children.length;
  const mine = squareFronts ? addHarvardSquare(h, remaining, x, y, nextMats, finished, avenueFronts ? isAvenueStudy : null) : remaining;
  if (squareFronts) drapeSquareDetails(h, squareStart, terrain);
  yield;
  let seats = terrain.enabled && districtSeats(frontages, distantSites, byRow,
    b => buildingSite(b, terrain, streets));
  const riseAt = terrain.enabled ? (b, east, north) => {
    const seat = seats?.get(b);
    if (seat) return terrain.elevationAt(east, north) - seat.base;
    if (!terrainSites.has(b)) terrainSites.set(b, buildingSite(b, terrain, streets));
    return terrain.elevationAt(east, north) - terrainSites.get(b).base;
  } : undefined;
  const nextDistrict = stage.district = districtLayer({
    // Reflections need the campus roofs even when a district does not draw
    // their walls. Otherwise leaving the Avenue batch changes nearby glass.
    textured: detail, sites: frontages, group: h, near: group, roofRows: localRows, streets, x, y, ground: g, walk: nextMats.walk, terrain,
    sky: lighting.windowSky, mobile: innerWidth < 700, fineRange: walkDetail.residential + 60, trimCell: walkDetail.facadeCell, drawRange: walkDetail.district, overlap: stride + 125, field: street?.field,
    riseAt,
  });
  yield;
  const appearances = new Map();
  const homes = showHomes
    ? residentialFronts(h, nextMats, streets, walkDetail, P, g, x, y,
        (view,e,n)=>riseAt?.(byRow.get(view[4]),e,n) ?? 0,group,terrain) : null;
  // Carry only the published block's fallback shapes. A new destination
  // or an explicit view change always takes the latest available models.
  const keepFallback = !force && solids?.userData.fallbackHouses;
  const houseDetail = keepFallback ? { ...walkDetail, keepFallback } : walkDetail;
  yield* housesSteps(h, mine, pilot, nextMats, state.plain, streets, x, y, study, street, prepared?.shells, nextDistrict, houseDetail, appearances, distantSites, homes, solids);
  if (terrain.enabled && !state.plain) {
    seats = houseSeats(byRow, (b, closeOnly) =>
      appearances.has(b) && hasHouse(b, h) && (!closeOnly || hasOpenings(b, h)),
      terrain, b => buildingSite(b, terrain, streets), seats);
  }
  yield;
  if (!state.plain && (nextBankRows || pilot.size))
    studyRoofs(h, byId, byRow, nextBankRows, records, x, y, stride);
  yield;
  const paths = homes?.paving.finish();
  if (paths) paths.geometry = yield* drapeGeometrySteps(paths.geometry, terrain, [x, y]);
  const aprons = nextDistrict ? yield* nextDistrict.finishSteps() : null;
  for (const mesh of [aprons, nextDistrict?.gravel, homes?.paving.gravel, homes?.paving.lawn])
    if (mesh) mesh.geometry = yield* drapeGeometrySteps(mesh.geometry, terrain, [x, y]);
  yield;
  if (street) yield* street.finishSteps();
  yield;
  // The roof heights and painted signs are private to this block. Submit
  // each texture while the previous block is still visible. Cancellation
  // releases them through the same material and field cleanup as a swap.
  if (!force) {
    for (const map of [street?.field.texture ?? nextDistrict?.field.texture,
      ...(street?.lettering ?? []), ...(nextDistrict?.lettering ?? [])]) {
      if (!map) continue;
      renderer.initTexture(map);
      yield;
    }
  }
  yield* seatBuildingsSteps(h, terrain, { find: (row) => byRow.get(row), byId: (id) => byId.get(id),
    streets, mats: nextMats, plain: state.plain, appearances, sites: terrainSites, seats, previous: solids });
  // These seat themselves, so they join after the City's buildings have moved onto the ground.
  if (east) yield* eastWalkSteps(g, h, campusRows, terrain, x, y, solids);
  if (west) yield* westWalkSteps(g, h, campusRows, terrain, x, y, solids);
  for (const m of planned)
    h.add(m.shape ? massingModel(m.shape, m.lot, terrain) : permitModel(m, finishGlass, terrain));
  yield;
  if (!state.plain) {
    addDecks(h, ordinary, terrain, streets, x, y, stride, appearances);
    yield;
    const flora = greenery(T, t, 0, { castShadows: true });
    flora.finish(buffers ?? (yield* generateTreeSteps(T, points, 0, true)));
    const campusEnd = t.children.length;
    if (plaza) {
      const added = greenery(T, t, 0, { castShadows: true });
      if (harvard && finished) for (const [east, north] of squareTrees()) added.tree(east, -north, 8);
      const furnitureStart = h.children.length;
      for (const [east, north] of furnishPlaza(h, plaza, group)) added.tree(east, -north, 9);
      drapeSquareDetails(h, furnitureStart, terrain);
      added.finish();
    }
    // Plant only the beds belonging to successfully drawn house fronts.
    // They follow the illustrated terrain without changing the tree inventory.
    if (homes?.shrubs.length) {
      const beds = greenery(T, t, 0, { castShadows: true });
      for (const shrub of homes.shrubs) beds.shrub(...shrub);
      beds.finish();
    }
    yield;
    yield* drapeTreeSteps(t, terrain);
    canopyLight(t);
    if (summerPreview) summerCanopy(t);
    // Keep Harvard Plaza independent of the supplemental campus trees.
    // The measured inventory has its own overlapping cells.
    for (let i = 0; i < campusEnd; i++) campusFade(t.children[i], innerWidth < 700);
    if (nextCanopy !== canopy) yield* nextCanopy.initial(t, ...crowns, terrain, force ? null : renderer, !canopy);
    yield;
    if (along) {
      g.userData.leaves = autumnVerge(g.userData.localCurbs, x, y, pocket.matches);
      if (g.userData.leaves) {
        drapeDetails(g.userData.leaves, terrain);
        g.add(g.userData.leaves);
      }
    }
  }
  yield;
  // The first river approach includes the full shared park. Spread its
  // vegetation, terrain and texture work over the same cancellable slices.
  if (bank && !river) {
    const shore = stage.river = new T.Group();
    shore.userData.boathouses = state.districts;
    const decks = terrain.enabled && terrain.raised ? terrain.decks : [];
    const park = yield* riverParkSteps(shore, true, decks, { boathouses: state.districts, clearing: (e, n, r) => newellGround(e, n, r) || longfellowGround(e, n, r) || esplanadeOpen(e, n, r), sails: false });
    shore.userData.updateGrove = parkFade(park, shore.getObjectByName("Riverbend canopy"), summerPreview);
    yield* drapeDetailsSteps(shore, terrain.land ?? terrain);
    streetShadows(shore);
    if (!force) {
      const maps = new Set();
      shore.traverse(mesh => { if (mesh.material?.map) maps.add(mesh.material.map); });
      for (const map of maps) {
        renderer.initTexture(map);
        yield;
      }
      yield contact.compileAsync(shore, cam, city);
    }
  }
  const warmGround = !force && innerWidth < 700 ? renderer : null;
  if (draping) yield* draping.finish();
  if (summerPreview && detail && illustratedStreet && summerBudget.tier > 0)
    yield* summerTurfSteps(g, terrain, x, y, pocket.matches, courtPaving(h));
  if (summerPreview && detail && illustratedStreet && !pocket.matches && summerBudget.tier > 0) summerBank(g,terrain,x,y,bank ? (stage.river ?? river) : null, water);
  if (summerPreview && finish) yield* summerPlantingSteps(g, local.trees, x, y, innerWidth < 700);
  const paintGround = detail ? yield* surfaces.prepare(pavement, group, x, y, warmGround, g) : null;
  if (summerPreview && detail && illustratedStreet) summerGround(pavement, pocket.matches, () => { dirty = true; });
  yield;
  if (!state.plain) {
    streetShadows(g);
    streetShadows(h);
    streetShadows(t);
    // Entrance paving, signs and glazing can introduce programs away
    // from a corridor crossing. Link after all the ground and district
    // meshes have joined, while we can still draw the outgoing block.
    if (!force) {
      yield contact.compileAsync(g, cam, city);
      yield contact.compileAsync(h, cam, city);
    }
  }
  // Three would otherwise scan every new vertex for culling during the
  // first visible frame. Prepare those bounds in the same movement slices.
  if (!force) {
    const unbounded = [];
    const visible = state.roof && !ride?.pose ? [g, h] : [g, h, t];
    if (stage.river) visible.push(stage.river);
    for (const group of visible) group.traverse(mesh => {
      if (!mesh.isMesh || !mesh.frustumCulled) return;
      const target = mesh.isInstancedMesh ? mesh : mesh.geometry;
      if (!target.boundingSphere) unbounded.push(target);
    });
    for (const target of unbounded) {
      if (!target.boundingSphere) target.computeBoundingSphere();
      yield;
    }
    // Rooftop panning hides the trees. A transit ride still uses street level.
    yield* uploadSteps(renderer, visible);
  }
  // Build the map paths privately so publication only swaps references.
  const overview = yield* mapPaths(group, x, y);
  yield;
  // The AO canvas and the active materials are shared with the visible
  // block. From here through publication never give up the main thread.
  // Sky or weather can change while the geometry is being prepared.
  if (!state.plain) {
    if (nextCanopy === canopy) canopy.attach(t);
    lighting.tintTrees(t);
    if (street?.brookTrees) lighting.tintTrees(street.brookTrees);
  }
  paintGround?.();
  for (const [b, appearance] of appearances) Object.assign(b, appearance);
  groundMats = street?.mats ?? nextMats;
  art.on.value = detail ? 1 : 0;
  publishSummerFacades(detail, street?.field ?? nextDistrict?.field, localRows, x, y, local.trees);
  if (detail) nearestFirst(g, h);
  disposeMaterials(previousMaterials);
  evening?.dispose(previousMaterials);
  publishReused(h);
  evening = null;
  district?.dispose();
  district = nextDistrict;
  avenue?.field.texture.dispose();
  // Publish the river, picking rows and block together after any pending
  // worker job. A newer camera can supersede this block while it waits.
  if (stage.river) {
    river = stage.river;
    city.add(river);
  }
  // Omit the steelwork until the crossing could enter the 2,200 ft
  // view. Include a block of slack, then reuse it across block swaps.
  if (bank && nearBridge(x, y, 2600) && !river.getObjectByName("BU Bridge"))
    buBridge(river, terrain);
  if (bank && terrain.enabled && terrain.raised) for (const [span, draw] of riverCrossings) {
    if (span.near(x, y, 2200) && !river.getObjectByName(span.name)) draw(river, terrain);
  }
  if (bank && nearNewell(x, y, 2600) && !river.getObjectByName(newell)) newellBoathouse(river, terrain.land ?? terrain);
  if (river) river.visible = bank;
  syncRailBridge();
  lighting.corridor(!state.plain);
  bankRows = nextBankRows;
  avenue = street;
  barriers = bridgeBarriers(terrain, avenue?.bridge, bank ? river : null, stage.longfellowPark);
  skyline = nextSkyline;
  transparentStreet(ground,null);
  xrayGround(false,ground);
  if (force) {
    dispose(ground, previousMaterials);
    dispose(solids, previousMaterials);
    dispose(trees, previousMaterials);
  } else {
    retiring.detach(ground, solids, trees);
  }
  footing.newBlock(force);
  ground = g;
  libraryFence = g.children.find(mesh => mesh.userData.libraryFrontage);
  h.userData.mitBuildings = campus;
  h.userData.drawn = [...drawnRows, ...(nextBankRows ?? [])];
  // Keep the URL preference when a plan or Geometry hides estimates.
  $("stopSigns").disabled = !illustratedStreet;
  $("stopSigns").checked = illustratedStreet && state.stopSigns;
  solids = h;
  deckPatch = previousStep = null;
  courtMesh = nextBankRows?.has(domeStop.row) ? h.getObjectByName("MIT · Killian Court") : null;
  if (courtMesh) courtMesh.geometry.computeBoundingBox();
  if (domeOrbit()) finishCrown(courtMesh);
  cruiser = null;
  syncCruiser();
  hideTreeCard();
  trees = t;
  canopy = nextCanopy;
  trees.visible = !state.roof;
  ids = pilot;
  city.add(g, h, t);
  placed = new Set(planned.map((m) => m.id));
  if (trains?.visible && trains.xray) xrayGround(true, g);
  if (embedGhost) ghostBuildings(true);
  anchor = [x, y];
  shadowCenter = shadowTile(...blockCenter(at()));
  shadowAt(...shadowCenter);
  mapRoads = overview.roads;
  mapShapes = overview.shapes;
  mapLots = overview.lots;
  dirty = true;
  lastUI = 0;
  if (missing) notice(tileNotice);
  else if ($("notice").textContent === tileNotice) $("notice").hidden = true;
  if (!$("detail").hidden && chosen) describe(chosen);
  else if (!$("detail").hidden) showPermits();
}
// The mini-map pans about a dozen times per second. Keep the local
// outlines in map coordinates until this block retires. Only individual
// lots need their own path, since the selection can change while panning.
function* mapPaths(group, x, y) {
  function line(path, ring) {
    path.moveTo(ring[0], ring[1]);
    for (let i = 2; i < ring.length; i += 2) path.lineTo(ring[i], ring[i + 1]);
  }
  function outline(path, polygons) {
    for (const poly of polygons) for (const ring of poly) {
      line(path, ring);
      path.closePath();
    }
    return path;
  }
  const roads = new Path2D(), shapes = new Path2D(), lots = new Map();
  for (const r of streets.paths) if (near(r.box, x, y, 555)) line(roads, r[1]);
  yield;
  for (const b of group) if (near(b.box, x, y, 555)) outline(shapes, b[3]);
  yield;
  for (const p of P) if (near(p.box, x, y, 555))
    lots.set(p, mapLots.get(p) ?? outline(new Path2D(), p[8]));
  return { roads, shapes, lots };
}
function updateMap(s) {
  if (planned && !ride?.trip) return drawTripPreview();
  if (mini.width !== 344) {
    mini.width = mini.height = 344;
    mini.removeAttribute("title");
  }
  const size = 344,
    center = 172,
    k = 0.49;
  ctx.clearRect(0, 0, size, size);
  ctx.fillStyle = "#f9f7ee";
  ctx.fillRect(0, 0, size, size);
  ctx.save();
  ctx.translate(center - k * s.x, center + k * s.y);
  ctx.scale(k / 10, -k / 10);
  ctx.strokeStyle = "#bccbbd";
  ctx.lineWidth = 10;
  for (const [p, path] of mapLots) {
    ctx.fillStyle = P[selected] === p ? "#ffcf86" : "#dfe5d7";
    ctx.fill(path, "evenodd");
    ctx.stroke(path);
  }
  ctx.fillStyle = "#9faeac";
  ctx.fill(mapShapes, "evenodd");
  ctx.strokeStyle = "#fffef7";
  ctx.lineWidth = 152;
  ctx.stroke(mapRoads);
  if (ride?.route) drawRoute(ctx, ride.route.legs, 110);
  ctx.restore();
  ctx.save();
  ctx.translate(center, center);
  ctx.rotate(ride?.pose ? ride.yaw + ride.orbit : state.yaw);
  ctx.fillStyle = "#e35527";
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(0, -22);
  ctx.lineTo(15, 15);
  ctx.lineTo(0, 9);
  ctx.lineTo(-15, 15);
  ctx.closePath();
  ctx.stroke();
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = "#263752";
  ctx.font = "700 23px system-ui";
  ctx.textAlign = "center";
  ctx.fillText("N", 172, 36);
  const street = onFoot() ? s.name : "";
  // Only look for a junction that can fit on the neighborhood map.
  const radius = 150;
  const junction = street && nearbyJunction(nav, pos, street, radius / k);
  let crossStreet = "";
  let junctionMark;
  if (junction) {
    const dx = k * (junction.x - s.x), dy = -k * (junction.y - s.y);
    const distance = Math.hypot(dx, dy);
    if (distance <= radius) {
      crossStreet = junction.name;
      // The nearby street remains readable when its junction is under the
      // position arrow or too close to the north label for a separate mark.
      if (distance > 40 && Math.hypot(dx, center + dy - 29) > 27) {
        junctionMark = [center + dx, center + dy];
      }
    }
  }
  const location = $("mapLocation");
  location.hidden = !street;
  if (street) {
    const streetLabel = $("mapStreet"), junctionLabel = $("mapJunction");
    const nearby = crossStreet ? "Near " + crossStreet : "";
    if (streetLabel.textContent !== street) streetLabel.textContent = street;
    if (junctionLabel.textContent !== nearby) junctionLabel.textContent = nearby;
    junctionLabel.hidden = !nearby;
  }
  for(const site of places){
    const x=center+k*(site.origin[0]-s.x),y=center-k*(site.origin[1]-s.y);
    if(Math.hypot(x-center,y-center)<28||Math.hypot(x-center,y-center)>152)continue;
    if (junctionMark && Math.hypot(x - junctionMark[0], y - junctionMark[1]) <= 24) junctionMark = null;
    ctx.fillStyle="#176e7b";ctx.strokeStyle="white";ctx.lineWidth=4;
    ctx.beginPath();ctx.arc(x,y,12,0,2*Math.PI);ctx.fill();ctx.stroke();
  }
  if (sites) for (const { lot } of sites) {
    const x = center + k * (P[lot][3] - s.x), y = center - k * (P[lot][4] - s.y);
    if (Math.hypot(x - center, y - center) > 152) continue;
    if (junctionMark && Math.hypot(x - junctionMark[0], y - junctionMark[1]) <= 24) junctionMark = null;
    ctx.fillStyle = "#176e7b";
    ctx.strokeStyle = "white";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(x, y, 11, 0, 2 * Math.PI);
    ctx.fill();
    ctx.stroke();
  }
  if (junctionMark) {
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#263752";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(...junctionMark, 8, 0, 2 * Math.PI);
    ctx.fill();
    ctx.stroke();
  }
  shownMap = s;
}
function updateHUD(s) {
  $("jumpRail").hidden = !onFoot() || !!kaiju || !!fall || motion.feet !== null || !railAhead(s);
  syncPlaces(s);
  updateMap(s);
  if (s.name !== lastStreet) {
    lastStreet = s.name;
    const streetName = s.name === "Massachusetts Ave" && innerWidth < 640 ? "Mass Ave" : s.name;
    $("search").placeholder = localView ? "Find a place" : streetName || "Find a parcel";
    $("search").title = s.name;
  }
  if (pendingTurn) $("direction").textContent = turnLabel(pendingTurn) + " · " + Math.ceil(pendingTurn.distance) + " ft";
  $("photos").href = streetViewURL(
    s.x,
    s.y,
    gridHeading(s.x, s.y, Math.sin(state.yaw), Math.cos(state.yaw)),
    Math.round(state.tilt / rad),
    84,
  );
}
const terrainSites = new Map(); // Building elevations, kept between blocks
let mark,
  marked = -1;
function parcelOverlay() {
  if (marked !== selected) {
    dispose(mark);
    mark = new T.Group();
    city.add(mark);
    marked = selected;
    const verts = [],
      outline = [];
    for (const polygon of P[selected]?.[8] || []) {
      const flat = [],
        holes = [];
      for (const r of polygon) {
        if (flat.length) holes.push(flat.length / 2);
        for (let i = 0; i < r.length; i += 2) {
          flat.push(r[i], r[i + 1]);
          const j = (i + 2) % r.length;
          const a = r[i] / 10,
            b = r[i + 1] / 10,
            c = r[j] / 10,
            d = r[j + 1] / 10;
          const w = 0.67 / Math.max(0.01, Math.hypot(c - a, d - b)),
            u = (d - b) * w,
            v = (a - c) * w;
          outline.push(
            a - u,
            0.83,
            -b + v,
            a + u,
            0.83,
            -b - v,
            c + u,
            0.83,
            -d - v,
            c + u,
            0.83,
            -d - v,
            c - u,
            0.83,
            -d + v,
            a - u,
            0.83,
            -b + v,
          );
        }
      }
      for (const j of earcut(flat, holes)) verts.push(flat[j * 2] / 10, 0.75, -flat[j * 2 + 1] / 10);
    }
    for (const [points, opacity] of [
      [verts, 0.25],
      [outline, 1],
    ]) {
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(points, 3));
      mark.add(
        new T.Mesh(
          drapeGeometry(g, terrain),
          new T.MeshBasicMaterial({
            color: 0xff872e,
            side: T.DoubleSide,
            transparent: true,
            opacity,
            depthWrite: false,
          }),
        ),
      );
    }
  }
  if(mark)mark.visible = state.roof && !ride?.pose;
}
// New construction permits from permits.py. A permit with measured drawings can stand in for
// today's buildings. Other 2026 permits can add a see-through massing. Neither records what was built.
let permits = null,
  permitsLoading = null,
  permitsOpen = false,
  approved = null,
  approving = 0,
  sites = null, // Every lot with a 3D model, while "New construction" is on
  switched = -1, // The lot whose card has shrunk to its switch
  placed = new Set(); // Planned buildings standing in the block on screen. The card reads this, not the request.
const siteModels = new Map(), // Planned buildings already read, by permit
  missed = new Set(), // Drawings that failed to load, until a retry works
  setBack = new Set(); // Sites switched back to today's buildings
function loadPermits() {
  permitsLoading ??= dataFile("walk/permits.json.gz?v=@@PERMITS@@").then((data) => (permits = data)).catch((e) => {
    permitsLoading = null;
    throw e;
  });
  return permitsLoading;
}
async function loadApproved(record) {
  const permit = permitNamed(await loadPermits(), record), lot = P.findIndex((p) => p[2] === permit?.parcel);
  if (lot < 0) return null;
  if (!permit.model) {
    const { shape } = massingFor(permit, P[lot][8]);
    return shape ? { id: record, lot, shape, replaces: [], placement: { east: shape.center[0], north: shape.center[1] } } : null;
  }
  try {
    const res = await fetch("data/permit-models/" + permit.model + ".json");
    if (!res.ok) throw Error("Missing permit drawing " + record);
    const model = await res.json();
    missed.delete(permit.model);
    return { ...model, lot };
  } catch (e) {
    missed.add(permit.model);
    throw e;
  }
}
// The planned buildings to draw around a point. One that can't load leaves today's building in place.
async function approvedNear(x, y) {
  const close = (sites || []).filter((s) => !setBack.has(s.model) && Math.hypot(P[s.lot][3] - x, P[s.lot][4] - y) < 1100);
  const read = await Promise.all(close.map(({ model }) => {
    if (!siteModels.has(model)) siteModels.set(model, loadApproved(model).catch((e) => {
      siteModels.delete(model);
      console.warn("Permit drawing unavailable", e);
      return null;
    }));
    return siteModels.get(model);
  }));
  return [...read, approved].filter(Boolean);
}
const atlasLink = (hash = "") => "Cambridge.html" + (sites ? "?construction=1" : "") + hash;
async function readSites() {
  const all = await loadPermits();
  return permitSites(all, P.map((p) => p[2])).filter((s) => s.model);
}
let siteTurn = 0;
// Open the planned buildings that a link names, on first load and on Back or Forward.
async function readPermitLink(params) {
  const turn = ++siteTurn, pick = ++approving, record = params.get("permit"), on = params.get("construction") === "1";
  const next = on ? sites || await readSites().catch((e) => {
    console.warn("New construction unavailable", e);
    notice("New construction could not load.");
    return null;
  }) : null;
  let single = null;
  if (record && !(next && permitNamed(permits, record)?.model))
    single = await loadApproved(record).catch((e) => (console.warn("Permit drawing unavailable", e), null));
  if (turn !== siteTurn || pick !== approving) return;
  if (!next !== !sites) setBack.clear();
  sites = next;
  approved = single;
  switched = -1;
  $("construction").checked = !!sites;
}
async function showSites(on) {
  const turn = ++siteTurn, next = on ? await readSites() : null;
  if (turn !== siteTurn) return;
  sites = next;
  approved = null;
  approving++;
  switched = -1;
  setBack.clear();
  if (on && state.envelope) leaveLot();
  const url = new URL(location.href);
  url.searchParams.delete("permit");
  if (on) url.searchParams.set("construction", "1");
  else url.searchParams.delete("construction");
  history.replaceState(null, "", url);
  $("atlas").href = atlasLink(new URL($("atlas").href).hash);
  if (on && state.plain) {
    if (!fitted) await readyDrawings();
    if (turn !== siteTurn) return;
    state.plain = false;
    updateLink();
    showMode();
  }
  if (!localView) await loadBlock(true);
  updateMap(at());
  showPermits();
  dirty = true;
}
function showPermits() {
  const el = $("permits"), p = P[selected];
  $("detail").classList.remove("compact");
  if (!el || !p) return;
  if (!permits) {
    el.innerHTML = "";
    loadPermits().then(showPermits, (e) => console.warn("Building permits unavailable", e));
    return;
  }
  const list = permitsFor(permits, p[2]);
  if (!list.length) return void (el.innerHTML = "");
  const lot = selected, n = sites ? sites.findIndex((s) => s.lot === lot) : -1;
  // A permit offers its measured building, a simple massing, or neither.
  const views = list.map((r) => ({ r, id: r.model || r.record, massing: massingFor(r, p[8]) })).filter((v) => v.r.model || v.massing.shape);
  const first = views.find((v) => v.r.model) || views[0];
  const current = state.plain ? null : views.find((v) => placed.has(v.id) && (n >= 0 ? !setBack.has(v.id) : v.id === approved?.id));
  // Today's building stays when a drawing can't load. Say so instead of naming a view that isn't there.
  const miss = !state.plain && !current && views.find((v) => missed.has(v.id) && !setBack.has(v.id));
  const compact = !!first && !state.envelope && (n >= 0 || !!current || !!miss || switched === lot);
  if (current) switched = lot;
  const choice = (record, on, label) => '<button data-permit="' + record + '" aria-pressed="' + on + '">' + label + "</button>";
  el.innerHTML = permitCard(list, {
    picture: first?.r.model && !compact ? "walk/permit-pictures/" + first.r.model + ".webp" : "",
    action: !first ? "" : compact
      ? '<div class="permitSwitch" role="group" aria-label="Building shown">' + choice("", !current, "Today") + choice(first.r.record, !!current, "Planned") + "</div>" +
        (miss ? '<p class="permitMiss" role="alert"><span>The 3D drawing didn’t load, so you’re seeing today’s site.</span><button data-permit="' + miss.r.record + '">Try again</button></p>' : "")
      : '<button class="permitAction" data-permit="' + first.r.record + '">' + (first.r.model ? "See it in 3D" : "See its size in 3D") + "</button>",
    steps: n >= 0 ? permitSteps(n, sites.length) : "",
    open: permitsOpen,
    label: compact ? "Lot and permit details" : "Permit details",
    body: list.map((r) => {
      const view = views.find((v) => v.r === r), shown = !!view && view.id === current?.id, massing = massingFor(r, p[8]);
      return "<section><h3>New construction" + (r.address !== p[0] ? " at " + clean(r.address) : "") + "</h3><dl>" +
        permitLines(r).map(([a, v]) => "<dt>" + a + "</dt><dd>" + clean(v) + "</dd>").join("") + "</dl>" +
        (view && !r.model && views.length > 1 ? choice(shown ? "" : r.record, shown, (shown ? "Hide" : "Show") + " massing") : "") +
        (massing.reason ? "<p><small>" + clean(massing.reason) + "</small></p>" : "") +
        (shown && massing.shape ? massingNotes(massing.shape).map((n) => "<p><small>" + clean(n) + "</small></p>").join("") : "") +
        (shown && r.model ? "<p><small>We measured this from the plans the City had when it issued the permit" + (r.change ? ", then updated it from the revised plans" : "") + ". The finished building may differ. " +
          "The panel joints and exact colors are our best reading.</small></p>" : "") +
        '<p><a href="' + permitURL(r) + '" target="_blank" rel="noopener">City permit record ↗</a></p></section>';
    }).join(""),
  });
  const shrink = () => $("detail").classList.toggle("compact", compact && !permitsOpen);
  shrink();
  dirty = true;
  $("permitDetails").ontoggle = (e) => {
    permitsOpen = e.target.open;
    shrink();
    dirty = true;
  };
  const picture = el.querySelector(".permitPicture");
  if (picture) picture.onerror = () => picture.remove();
  for (const b of el.querySelectorAll("[data-permit]"))
    b.onclick = () => (n >= 0 ? switchSite(sites[n].model, !b.dataset.permit) : chooseApproved(b.dataset.permit)).catch((e) => {
      console.warn(e);
      if (!missed.size) return notice("That building could not load.");
      showPermits();
      $("permits")?.querySelector(".permitMiss button")?.focus({ preventScroll: true });
    });
  for (const b of el.querySelectorAll("[data-step]"))
    b.onclick = () => goSite((n + +b.dataset.step + sites.length) % sites.length, b.dataset.step).catch(error);
}
async function switchSite(model, today) {
  if (today) setBack.add(model);
  else {
    setBack.delete(model);
    if (state.envelope) leaveLot();
  }
  if (state.plain) {
    if (!fitted) await readyDrawings();
    state.plain = false;
    updateLink();
    showMode();
  }
  await loadBlock(true);
  showPermits();
  $("permits")?.querySelector('.permitMiss button, .permitSwitch [aria-pressed="true"]')?.focus({ preventScroll: true });
}
async function goSite(n, step) {
  const { lot } = sites[n];
  if (state.envelope) leaveLot();
  setBack.clear();
  permitsOpen = false;
  state.roof = true;
  await jump(lot);
  await loadPermits(); // The card opens once permits are read.
  if (selected === lot) $("permits")?.querySelector('[data-step="' + step + '"]')?.focus({ preventScroll: true });
}
async function chooseApproved(record) {
  if (!record) missed.clear();
  const turn = ++approving, next = record ? await loadApproved(record) : null;
  if (next && !fitted) await readyDrawings();
  if (turn !== approving) return;
  if (next && state.envelope) leaveLot();
  approved = next;
  const url = new URL(location.href);
  if (approved) {
    url.searchParams.set("permit", approved.id);
    if (state.plain) {
      state.plain = false;
      showMode();
    }
  } else url.searchParams.delete("permit");
  history.replaceState(null, "", url);
  updateLink();
  await loadBlock(true);
  showPermits();
  $("permits")?.querySelector('.permitMiss button, .permitSwitch [aria-pressed="true"]')?.focus({ preventScroll: true });
}
// "allowed" remains the URL key for existing links. Only the opaque estimate
// hides mapped buildings, and only when a shape exists for this parcel.
// Keep one proposal while the same lot is redrawn or switched to Compare.
let siteMaps, comparison;
let envelopes, envelopesLoading, envelope, envelopeHeight, envelopeShown = "", cleared = -1;
function setEnvelopeMode(mode) {
  state.envelope = mode;
  if (!mode) comparison = null;
  const url = new URL(location.href);
  if (mode) url.searchParams.set("envelope", mode);
  else url.searchParams.delete("envelope");
  if (url.href !== location.href) history.replaceState(null, "", url);
}
function frameEnvelope(p) {
  const [left, south, right, north] = p.box;
  focusB = [(left + right) / 2, (south + north) / 2];
  state.range = clamp(Math.max(right - left, north - south) * 2, 240, 480);
  state.angle = 38 * rad;
}
// Aim at the space between the estimate note and the card, which moves
// below the drawing on a phone. Keep pointer picking in the same projection.
function fitEnvelope() {
  if (!envelope || !state.roof) {
    if (cam.view?.enabled) cam.clearViewOffset();
    return;
  }
  if (cam.view?.enabled && cam.view.width === innerWidth && cam.view.height === innerHeight) return;
  const card = $("detail").getBoundingClientRect();
  const left = card.width < innerWidth / 2 ? card.right : 0;
  const top = $("estimateNote").getBoundingClientRect().bottom;
  const bottom = left ? $("nav").getBoundingClientRect().top : card.top;
  cam.setViewOffset(innerWidth, innerHeight, -left / 2, (innerHeight - top - bottom) / 2, innerWidth, innerHeight);
  const room = Math.max(100, Math.min(innerWidth - left, bottom - top));
  const [w, s, e, n] = P[selected].box;
  const span = Math.max(e - w, n - s, envelopeHeight);
  const fit = span * innerHeight / (1.65 * room * Math.tan(cam.fov * rad / 2));
  state.range = clamp(Math.max(Math.min(Math.max(e - w, n - s) * 2, 480), fit), 240, 950);
}
function seatEnvelope() {
  seatEnvelopeGround(envelope, terrain, P[selected].box);
}
function envelopeOverlay(loc = "") {
  const baseOnly = !!comparison?.baseOnly;
  const key = loc && loc + state.envelope + baseOnly;
  if (key === envelopeShown) return;
  dispose(envelope);
  if (cam.view?.enabled && !(loc && envelopeShown.startsWith(loc))) cam.clearViewOffset();
  envelope = null;
  envelopeShown = "";
  $("estimateNote").hidden = true;
  dirty = true;
  if (!loc) return;
  envelope = envelopeMesh(envelopes.lots[loc][0], state.envelope === "compare", baseOnly);
  envelopeHeight = new T.Box3().setFromObject(envelope).max.y;
  seatEnvelope();
  city.add(envelope);
  envelopeShown = key;
  $("estimateNote").hidden = false;
}
async function clearLot(next = -1) {
  if (next === cleared) return;
  cleared = next;
  await loadBlock(true);
}
// A jump already requests a new block. Reset the lot without starting a second rebuild.
function leaveLot() {
  envelopeOverlay();
  cleared = -1;
  setEnvelopeMode("");
}
async function showEnvelope() {
  const el = $("envelope"), p = P[selected], mode = state.envelope;
  if (!el || !p) {
    setEnvelopeMode("");
    envelopeOverlay();
    return clearLot();
  }
  const loc = p[2], id = encodeURIComponent(loc);
  const linksToLot = '<div class="lotTools"><a href="lots/#' + id + '">Check this lot →</a></div>';
  const start = '<button class="pine" data-envelope="allowed">Estimate what you could build</button>';
  const button = (key, label) => '<button data-envelope="' + key + '"' + (key ? ' aria-pressed="' +
    (mode === key) + '"' + (mode === key ? ' class="on"' : "") : "") + ">" + label + "</button>";
  const render = (html) => {
    el.innerHTML = html;
    for (const b of el.querySelectorAll("button")) b.onclick = () => chooseEnvelope(b.dataset.envelope).catch(error);
  };
  if (!mode) {
    envelopeOverlay();
    render(start + linksToLot);
    return clearLot();
  }
  let drawn;
  try {
    if (!envelopes) {
      render('<div class="envelopeModes"><span role="status">Loading estimate…</span>' + button("", "Hide") + '</div>' + linksToLot);
      envelopesLoading ??= dataFile("walk/envelopes.json.gz?v=@@ENVELOPES@@");
      const data = await envelopesLoading;
      if (!data?.lots || !data.rules) throw Error("Invalid zoning data");
      envelopes = data;
      if (!el.isConnected || $("detail").hidden || state.envelope !== mode) return;
    }
    if (comparison?.loc !== loc) comparison = { loc, baseOnly: false };
    const notes = envelopeNotes(envelopes, loc, chosen?.[1] || 0);
    const { sections, links } = envelopeSources(envelopes, loc);
    drawn = notes.drawn;
    envelopeOverlay(drawn ? loc : "");
    const key = '<p class="envelopeKey"><i></i>Base estimate' +
      (notes.conditional ? '<span id="conditionalKey"' + (comparison.baseOnly ? " hidden" : "") + '><i></i>Conditional</span>' : "") + "</p>";
    render('<div class="envelopeModes" role="group" aria-label="Housing estimate">' +
      (drawn ? button("allowed", "Est. shape") + button("compare", "Compare") : '<span>No shape drawn</span>') +
      button("", "Hide") + "</div>" + (drawn ? key : "") + linksToLot +
      '<details id="siteChecks"><summary>Checking site maps…</summary><div></div></details>' +
      scenarioPanel(envelopes, loc, p[5], comparison.baseOnly) +
      notes.lines.map((line) => "<p>" + clean(line) + "</p>").join("") +
      (links.length ? "<small>City maps and ordinances through " + clean(envelopes.through) + ". § " +
        clean(sections.join(", ")) + " · " + links.map(([name, url]) => '<a href="' + clean(url) +
        '" target="_blank" rel="noopener">' + clean(name) + " ↗</a>").join(" ") +
        ' <a href="https://github.com/burhanazeem/open-cambridge/blob/main/ZONING.md" target="_blank" rel="noopener">Method ↗</a></small>' : ""));
    const checks = el.querySelector("#siteChecks");
    checks.open = !!comparison.checks?.open;
    comparison.checks = checks;
    siteMaps ??= dataFile("walk/site-checks.json.gz?v=@@CHECKS@@").then(data => {
      if (!data?.sites || !data.levels) throw Error("Invalid site maps");
      return data;
    }).catch(() => {
      siteMaps = null;
      return null;
    });
    siteMaps.then(data => {
      if (checks.isConnected) showChecks(checks, data, loc);
    });
    // Reuse the inputs and their listeners. loadBlock() can rebuild the
    // entire parcel card, even with no change to the selected parcel.
    const panel = el.querySelector(".scenario");
    if (panel && comparison.panel) panel.replaceWith(comparison.panel);
    else if (panel) {
      comparison.panel = panel;
      wireProposal(el, envelopes, loc);
    }
    const toggle = el.querySelector("#extraHeight");
    if (toggle) toggle.onchange = () => {
      comparison.baseOnly = !toggle.checked;
      el.querySelector("#conditionalKey").hidden = comparison.baseOnly;
      envelopeOverlay(loc);
    };
  } catch (e) {
    envelopesLoading = null;
    if (!el.isConnected || $("detail").hidden || state.envelope !== mode) return;
    console.warn("Zoning estimate unavailable", e);
    envelopes = null;
    envelopeOverlay();
    setEnvelopeMode("");
    render('<p role="alert">The estimate could not load.</p>' + button(mode, "Try again") + linksToLot);
    return clearLot();
  }
  return clearLot(drawn && mode === "allowed" ? selected : -1);
}
async function chooseEnvelope(mode) {
  const i = selected;
  if (mode && !state.envelope) {
    frameEnvelope(P[i]);
    changeView(true);
  }
  setEnvelopeMode(mode);
  updateLink();
  showPermits();
  await showEnvelope();
  if (selected === i && !$("detail").hidden && (!state.envelope || mode === state.envelope)) {
    const el = $("envelope");
    (el?.querySelector("[aria-pressed=true]") || el?.querySelector("button"))?.focus({ preventScroll: true });
  }
}
// A short local walk is connected to a street, never part of the street graph.
let localView=null,placeBusy=false,nearby=null;
const riverRide = {id:"memorial", title:"Memorial Drive", hint:"Ride & race"};
function launchRide() {
  const dialog = $("course");
  if (dialog.open) return;
  $("views").open = false;
  setWalk(false);
  held.clear();
  pauseRide();
  // Release the parent view's multisampled buffers while the embedded
  // ride owns a second WebGL renderer. draw() recreates them on return.
  contact.dispose();
  const ride = document.createElement("iframe");
  ride.title = "Memorial Drive";
  const embedded = $("memorialPage");
  if (embedded) {
    const bytes = Uint8Array.from(atob(embedded.textContent), c => c.charCodeAt(0));
    ride.srcdoc = new TextDecoder().decode(bytes);
  } else ride.src = "memorial.html";
  // Keep an exit outside the iframe until its first rendered frame. The
  // response may be missing, or WebGL may be unavailable on this device.
  const back = document.createElement("button");
  back.textContent = "← Back to city";
  back.onclick = () => dialog.close();
  ride.addEventListener("rideready", () => {
    back.remove();
    if (dialog.open) ride.focus();
  }, { once: true });
  dialog.replaceChildren(ride, back);
  dialog.showModal();
  $("music").toggleAttribute("paused", true);
  dialog.onclose = () => {
    $("music").toggleAttribute("paused", false);
    dialog.replaceChildren();
    canvas.focus({ preventScroll:true });
    clock.getDelta();
    dirty = true;
  };
}
let pendingVisit; // Only the latest Back/Forward destination matters during a place load.
const placeHash=p=>"#place="+placeKey(p);
function syncPlaces(s){
  $("squareBar").hidden = state.plain || !!localView || !nearSquare(s.x, s.y);
  const p=localView?.place;
  let next=p||nearbyPlace(s);
  if(next?.id==="river" && !onBlock(s.x,s.y)) next=null;
  if(!next && !state.plain && state.memorial && nearMemorial(s.x,s.y,180)) next=riverRide;
  const river=next?.id==="river";
  const design = riverDesign && !state.plain;
  if (nearby === next && (!river || ($("riverCompare").disabled === state.plain &&
      $("riverCompare").getAttribute("aria-pressed") === String(design)))) return;
  $("riverControls").hidden=!river;
  $("openSpot").hidden=$("vicinity").hidden=river;
  if(river){
    $("riverCompare").textContent=design?"2022 design ⇄":"City GIS ⇄";
    $("riverCompare").disabled=state.plain;
    $("riverCompare").setAttribute("aria-pressed",String(design));
    $("riverCompare").title=state.plain?"Choose Illustrated to compare the plans":riverDesign?
      "Show the original GIS at this camera":"Show the 2022 design study at this camera";
  }
  if(nearby===next)return;
  nearby=next;
  for(const btn of $("places").children){
    btn.setAttribute("aria-pressed",String(btn.dataset.id===next?.id));
  }
  $("placeBar").hidden=!next||!!p;
  if(next&&!p){
    $("vicinity").textContent=next.title;
    $("openSpot").textContent=next.id==="alewife"?"Explore the park →":next.hint+" →";
  }
}
function restoreCity(){
  renderer.shadowMap.autoUpdate=false;
  renderer.toneMapping=T.NoToneMapping;
  resolution();
  renderer.setSize(innerWidth,innerHeight,false);
  delete document.body.dataset.place;
  $("localBar").hidden=true;
  $("placeSettings").open=false;
  lastStreet="";lastUI=0;nearby=null;
  showMode();
  updateBikeUI();
}
function releasePlace(update=true){
  if(!localView)return;
  const site=localView.place;
  clearPathNotice();
  localView.dispose();
  localView=null;
  restoreCity();
  turnToPath();
  if(update&&location.hash.startsWith("#place="))history.replaceState(null,"","#street="+site.id);
  dirty=true;
}
function facePlace(){
  const view=localView.sample();
  state.yaw=view.yaw+(localView.dir<0?Math.PI:0);
  state.tilt=clamp(view.tilt,-.5,.62);
  dirty=true;
}
const pathEndNotice = "End of path. Use ↶ to turn back or choose City streets.";
function clearPathNotice() {
  if ($("notice").textContent === pathEndNotice) $("notice").hidden = true;
}
function localStep(feet, guided = true){
  if(!localView)return false;
  // Held keys already follow the camera. Only Walk and ± use the route direction.
  const { path, d, dir } = localView;
  const move = path.advance(d, guided ? dir * feet : feet);
  if (move.d !== d) {
    if (d === 0 || d === path.length) clearPathNotice();
    localView.d = move.d;
    state.yaw += move.yaw;
    if (guided) state.tilt = clamp(state.tilt + move.tilt, -1.05, 1.32);
    dirty = true;
  }
  if (move.end) {
    if (state.auto) setWalk(false);
    if (guided || move.d !== d || $("notice").hidden) notice(pathEndNotice);
  }
  // Never let this step fall through and advance the city underneath.
  return true;
}
let riverDesign=false, riverRoute=null, utilities=null, network=null;
// The utility sections use depths relative to a level street. Keep the
// preference in the link and restore it when returning above ground.
function syncTerrain(rebuild = false) {
  const cutaway = !!(network?.mode || utilities?.mode);
  const enabled = !!terrain.data && state.terrain && !cutaway;
  $("terrain").disabled = !terrain.data || cutaway;
  $("terrain").checked = enabled;
  $("terrain").title = !terrain.data ? "Elevation unavailable" : cutaway ? "Utility sections use level ground" : "";
  if (terrain.enabled === enabled) {
    // Even with terrain disabled, switching into the utility view must
    // retire the decorative street layer before showing surveyed fixtures.
    if (rebuild && ground && (building || ground.userData.cutaway !== cutaway)) loadBlock(true).catch(error);
    return;
  }
  terrain.enabled = enabled;
  terrainSites.clear();
  marked = -1;
  trains?.layTrack();
  if (shops) shops.visible = false;
  publicArt?.reground();
  if (river) {
    dispose(river);
    river = null;
  }
  if (envelope) seatEnvelope();
  if (rebuild && ground) loadBlock(true).catch(error);
  dirty = true;
}
function setNetwork(next,update=true,scope){
  if (next) getOut();
  if (next) trips?.close();
  if(next){
    if(utilities.mode)setUnderground("");
    if(riverDesign || riverRoute){
      riverRoute=null;riverDesign=false;$("riverStop").value="";
      loadBlock(true).catch(error);
    }
    if(state.roof)changeView(false);
    closeDetails();
    $("placeSettings").open=false;
    showTrainCard(null);
    if(document.pointerLockElement)document.exitPointerLock();
  }
  evening?.dispose();evening=null;
  transparentStreet(ground,null);
  xrayGround(false);
  network.setView(next,scope);
  syncTerrain(true);
  if(!next && trains?.visible && trains.xray)xrayGround(true);
  if(update){
    const s=at();
    const target="point="+Math.round(s.x)+","+Math.round(s.y)+(next&&foot?"~field":"");
    const filter=(network.scope==="dry"?"~routes":network.scope==="all"?"~networks":"")+
      (network.subset?"~"+network.subset:$("networkInferred").checked?"":"~direct")+
      ($("networkWire").checked?(next==="fixtures"?"~wires":""):"~no-wires");
    if(next || location.hash.startsWith("#point="))
      history.replaceState(null,"",viewLink(target,state)+(next?filter+"~"+next:""));
  }
  renderer.shadowMap.needsUpdate=true;
  dirty=true;
}
function setUnderground(next,update=true){
  if (next) getOut();
  if (next) trips?.close();
  if(next && network?.mode)setNetwork("",false);
  if(!utilities)return;
  // Return borrowed materials before swapping display modes or rebuilding.
  evening?.dispose();evening=null;
  transparentStreet(ground,null);
  xrayGround(false);
  utilities.setView(next);
  syncTerrain(true);
  if (next) showTrainCard(null);
  if(!utilities.mode && trains?.visible && trains.xray) xrayGround(true);
  if(update && /^#(?:place|street)=river(?:~|$)/.test(location.hash)){
    const base=location.hash.replace(/~(underground|below|block)$/,"");
    history.replaceState(null,"",base+(utilities.mode?"~"+utilities.mode:""));
  }
  renderer.shadowMap.needsUpdate=true;
  lastUI=0;dirty=true;
}
const onRiverWalk = () => riverRoute && riverRoute.foot===foot && !state.bike;
function setRiverFoot(u,dir) {
  foot=sidewalk(u);
  riverRoute={u,dir,foot};
  const [dx,dy]=[Math.sin(riverYaw)*dir,Math.cos(riverYaw)*dir];
  pos=nav.nearest(...riverGrid(u,0),{dx,dy});
}
function aimRiver() {
  const glance = innerWidth < 650 ? .29 : .38;
  state.yaw=riverYaw+(riverRoute.dir===1?glance:Math.PI-glance);
  state.tilt=-.095;
  dirty=true;
}
function stepRiver(feet) {
  const {u,dir}=riverRoute;
  const target=u+feet*dir;
  setRiverFoot(clamp(target,8,593),dir);
  if(target!==riverRoute.u){
    setWalk(false);
    notice("End of the sidewalk study. Reverse or use WASD to keep exploring.");
  }
  const s=at();
  if (Math.hypot(s.x-anchor[0],s.y-anchor[1])>stride) loadBlock().catch(error);
  focusB=null;closeDetails();dirty=true;
}
async function goPlace(place,onStreet=false,initial=false,stop="pleasant",view){
  if(network?.mode)setNetwork("",false);
  if(placeBusy)return;
  if(!fitted){
    await readyDrawings();
    if(placeBusy)return;
  }
  getOut();
  setWalk(false);clearBike();clearTurn();
  showTrainCard(null);
  const same=localView?.place.id===place.id;
  const resume=!onStreet&&nearby?.id===place.id&&!state.roof?pos:null;
  const match=same&&place.id==="central"
    ? {distance:localView.d,dir:localView.dir,yaw:state.yaw,tilt:state.tilt}
    : null;
  const river=place.id==="river"&&!onStreet;
  const cut=place.id==="river"?(view??utilities.mode):"";
  const hash=(onStreet?"#street="+place.id:placeHash(place)+(river&&stop!=="pleasant"?"~"+stop:""))+(cut?"~"+cut:"");
  if(!initial&&location.hash!==hash) history.pushState(null,"",hash);
  trips?.close();
  utilities.clear();
  setUnderground(cut,false);
  releasePlace(false);
  placeBusy=true;
  $("placeSettings").open=false;
  $("search").blur();$("search").value="";$("results").replaceChildren();
  $("detail").hidden=true;$("notice").hidden=true;
  $("cover").hidden=false;$("loading").textContent="Opening "+place.title+"…";
  state.roof=false;state.plain=false;selected=-1;focusB=null;chosen=null;
  pos=place.position||resume||streetEntry(nav,place);
  if(!resume)foot=null;
  $("atlas").href=atlasLink();
  turnToPath();
  if (place.position && place.look) {
    const [x, y, yaw, pitch] = place.look;
    foot = [x, y];
    state.yaw = yaw;
    state.tilt = pitch;
  }
  if(river){
    if(state.bike)setBike(false,false);
    riverDesign=true;
    const [u,tilt,glance]=stops[stop];
    setRiverFoot(u,1);
    aimRiver();
    if(glance) state.yaw=riverYaw+glance;
    state.tilt=tilt;
    $("riverStop").value=stop;
  } else {
    riverRoute=null;
    riverDesign=false;
    $("riverStop").value="";
  }
  if(place.id==="alewife"&&!place.model&&!onStreet){
    const s=at();
    state.yaw=ang(place.origin[0]-s.x,place.origin[1]-s.y);
  }
  showMode();
  leaveLot();
  try{
    await loadBlock(true);
    if (pendingVisit) return;
    if(place.model&&!onStreet){
      try{
        await packs.place.load();
        localView=await placeView(renderer,place,()=>{dirty=true});
        syncLighting();
        document.body.dataset.place=place.model;
        $("localBar").hidden=false;
        $("localName").textContent=place.title;
        const alt=({now:"then",then:"central",deck:"station",station:"deck"})[place.model];
        $("alternate").hidden=!alt;
        $("alternate").textContent=({then:"1916",central:"Today",station:"Add station",deck:"Park only"})[alt]||"";
        $("alternate").onclick=()=>goPlace(placeFor(alt)).catch(error);
        $("placeTrafficName").textContent=place.id==="alewife"?"Train":place.model==="then"?"Motorcar":"Traffic";
        canvas.classList.remove("film");
        await localView.start();
        if(match){
          localView.d=match.distance;localView.dir=match.dir;
          state.yaw=match.yaw;state.tilt=match.tilt;
        }else facePlace();
      }catch(e){
        console.warn("Detailed view unavailable",e);
        localView?.dispose();localView=null;
        restoreCity();
        turnToPath();
        notice("The detailed view could not load. You can still walk the city streets.");
      }
    }
    nearby=null;lastUI=0;dirty=true;
    updateBikeUI();
    draw();
  }finally{
    placeBusy=false;
    $("cover").hidden=true;
    clock.getDelta();
    const visit = pendingVisit;
    pendingVisit = null;
    visit?.();
  }
}

// Keep the last sample so a short drag or key press gets a final HUD update
// even when the scene no longer needs a frame.
function refreshHUD(s) {
  const now = performance.now();
  if (lastUI && now - lastUI < 80) {
    pendingHUD = s;
    return;
  }
  updateHUD(s);
  lastUI = now;
  pendingHUD = null;
}
let drawnAt;
// Link the opening view's shaders before its first frame. draw() sets the scene up
// as usual, then hands it to the compiler in place of the renderer. The browser can
// link many programs at once, but only while nothing is waiting to draw with them.
let warming = null;
async function warmOpening() {
  warming = {};
  let ready;
  try {
    draw();
    ready = warming.ready;
  } finally {
    warming = null;
    dirty = true;
  }
  // A block replaced in the meantime can leave its programs unfinished. Draw anyway.
  if (ready) await Promise.race([ready, new Promise(resolve => setTimeout(resolve, 15000))]);
}
function draw() {
  const orbit = domeOrbit() && !localView;
  if (!state.roof || state.plain || focusB !== domeStop.focus) exhibit = null;
  if ($("domeBar").hidden === orbit) {
    $("domeBar").hidden = !orbit;
    syncCruiser();
  }
  const framing = orbit ? domeCamera(domePose.range, cam.aspect) : null;
  const cardHeight = orbit ? $("domeBar").offsetHeight : 0;
  const room = Math.max(.42, 1 - (cardHeight + 72) / innerHeight);
  const portrait = focusB === riverPortrait.focus && !state.roof && !localView && !ride &&
    foot && foot[0] === riverPortrait.x && foot[1] === riverPortrait.y && !chasing() && !bikeActive();
  const railView = ride?.subway && ride.windowSeat ? ride.pose.bridge : 0;
  const zoom = railView ? 1 + railView * (innerWidth < 700 ? .14 : .33)
    : portrait ? riverZoom(cam) : framing ? Math.min(framing.zoom, 2.48 * room) : 1;
  if (cam.zoom !== zoom) {
    cam.zoom = zoom;
    cam.updateProjectionMatrix();
  }
  if (ride?.subway && ride.pose.underground) {
    // The passenger must keep moving while a street block, its trees or
    // its lighting are still loading in the background.
    cam.near = STREET_NEAR;
    frameSubway(cam, ride, innerWidth, innerHeight);
    ride.subway.stage.drawTunnel(renderer, cam);
    ride.subway.stage.drawSeat(renderer, ride, cam.aspect);
    retiring.afterDraw();
    dirty = false;
    return;
  }
  if (onCampus && (wardrobe || costumed)) syncCostume();
  if(localView){
    beyond?.userData.city?.pause();
    disposeMaterials(previousMaterials);
    localView.render(state);
    retiring.afterDraw();
    refreshHUD(localView.sample());
    if (sceneBusy) sceneStatus();
    dirty=false;
    return;
  }
  // A ride, a trip change, or a return to the sidewalk can jump miles.
  // Never render the new camera against the previous neighborhood. Someone who
  // rides past the edge has not jumped, so their picture keeps moving.
  const here = blockCenter(at()), jumped = outsideOverlap(here, anchor) && outsideOverlap(here, drawnAt ?? anchor);
  if (pendingCenter && ground && jumped) return;
  if (!jumped) drawnAt = here;
  if (utilities.mode&&!utilities.valid(at())) setUnderground("");
  const wet = !state.plain && (state.light === "rain" || liveLook?.precipitation === "rain");
  const night = timedLook?.nightFactor ?? liveLook?.nightFactor ?? Number(lighting.windowSky.lateNight.value);
  parcelOverlay();
  // Following a vehicle temporarily borrows the street camera without
  // changing the visitor's rooftop setting when the trip ends.
  const roof = state.roof && !ride?.pose;
  const [cx, cy] = blockCenter(at());
  shadowFade.value = !roof && !network.mode && !utilities.mode && !state.plain;
  if (canopy && !roof) {
    const current = canopy;
    canopy.move(cx, cy, terrain, renderer, () => current === canopy, added => {
      streetShadows(added);
      lighting.tintTrees(added);
      // The shadows drawn at opening are missing the trees still on their way.
      if (current.filling) renderer.shadowMap.needsUpdate = true;
      dirty = true;
      return trees;
    })?.catch(error);
    if (canopy.jumping) return sceneStatus();
  }
  if (trees.visible === roof) {
    trees.visible = !roof;
    renderer.shadowMap.needsUpdate = true;
  }
  if (orbit) {
    // Compose above the story on narrow phones and short windows.
    const shift = Math.max(0, (cardHeight - 55) / 2);
    if (!cam.view?.enabled || cam.view.offsetY !== shift || cam.view.width !== innerWidth || cam.view.height !== innerHeight)
      cam.setViewOffset(innerWidth, innerHeight, 0, shift, innerWidth, innerHeight);
  } else if (!ride?.pose) fitEnvelope();
  if (shops) shops.visible = $("shops").checked && !roof;
  if (publicArt) {
    publicArt.visible = artShown();
    if (!$("detail").hidden && !publicArt.current() && $("parcel").querySelector(".artRecord")) closeDetails();
  }
  const s = at(),
    dx = Math.sin(state.yaw),
    dy = Math.cos(state.yaw);
  if (ride?.drone) {
    cam.up.set(0, 1, 0);
    poseDrone();
    // Seeing for miles needs finer depth. Nothing is close to the lens up here except the drone.
    const nearPlane = ride.craft.z - terrain.elevationAt(s.x, s.y) > 60 && (ride.seat || cam.position.distanceTo(drone.at) > 4.4) ? 2 : STREET_NEAR;
    if (cam.near !== nearPlane) {
      cam.near = nearPlane;
      cam.updateProjectionMatrix();
    }
  } else if (ride?.pose && ride.car) {
    if (cam.near !== STREET_NEAR) {
      cam.near = STREET_NEAR;
      cam.updateProjectionMatrix();
    }
    cam.up.set(0, 1, 0);
    if (ride.boat) frameBoat(cam, ride);
    else if (ride.trip) ride.trip.mode === "drive" ? seeOwnCar() : seeTraveler(s, wet);
    else if (ride.rider) seeTraveler(s, wet);
    else if (ride.seat) seatRide(cam, ride);
    else if (ride.pose.service) frameResponse(cam, ride, cameraReach, innerWidth, innerHeight);
    else if (ride.wheel) frameChase(cam, ride, cameraReach, crownReach, innerWidth, innerHeight);
    else frameRide(cam, ride, null, innerWidth, innerHeight);
    if (rideInCar() && !ride.seat) keepUnderDeck(ride.pose.below ? { street: "Memorial Dr" } : ride.pose);
  } else if (ride?.pose) {
    cam.near = STREET_NEAR;
    cam.up.set(0, 1, 0);
    if (!document.body.dataset.riding) document.body.dataset.riding = ride.rail ? "train" : "bus";
    if (ride.subway) frameSubway(cam, ride, innerWidth, innerHeight);
    else frameRide(cam, ride, $("tripPanel").getBoundingClientRect(), innerWidth, innerHeight);
  } else if (roof) {
    // On a phone the shrunken card covers the top half, so step back and set the building below it.
    const covered = innerWidth < 650 && !$("detail").hidden && $("detail").classList.contains("compact");
    const offset = orbit ? domePose.z : 0;
    const pivot = offset
      ? [focusB[0] - offset * Math.sin(domeViews.court.yaw), focusB[1] - offset * Math.cos(domeViews.court.yaw)]
      : focusB || [s.x, s.y];
    const { angle } = orbit ? domePose : state,
      range = orbit ? domePose.range : state.range * (covered ? 1.4 : 1),
      below = !orbit && covered ? range * 0.2 : 0,
      hor = range * Math.cos(angle),
      level = framing ? courtMesh.geometry.boundingBox.max.y + (domePose.aim ?? framing.aboveCrown)
        : focusB === domeStop.focus ? terrain.elevationAt(...pivot) + 100
        : terrain.elevationAt(...pivot) + (envelope ? envelopeHeight / 2 : 15),
      x = pivot[0] - dx * hor,
      y = pivot[1] - dy * hor;
    const nearPlane = framing ? 1 : 4;
    if (cam.near !== nearPlane) {
      cam.near = nearPlane; // Finer depth steps keep paint above the ground from far away
      cam.updateProjectionMatrix();
    }
    cam.up.set(0, 1, 0);
    // Stay clear of a hill behind the camera.
    cam.position.set(x, Math.max(range * Math.sin(angle) + level, terrain.elevationAt(x, y) + 30), -y);
    cam.lookAt(pivot[0] + dx * below, level + below * 0.35, -pivot[1] - dy * below);
    // An eye camera on or beside the story's train replaces the orbit view.
    if (embedFollow && embedEye && gj?.visible) {
      const at = (q) => q && gj.heroPoint(q[0] === "len" ? -gj.heroLength + (q[3] || 0) : q[0], q[1], q[2]);
      const from = at(embedEye.from), to = at(embedEye.to);
      if (from && to) {
        cam.position.set(...from);
        cam.lookAt(...to);
      }
    }
  } else {
    // The kaiju sees for miles, which needs finer depth.
    const nearPlane = kaiju?.size > 0.5 ? 2 : STREET_NEAR;
    if (cam.near !== nearPlane) {
      cam.near = nearPlane;
      cam.updateProjectionMatrix();
    }
    const riding = bikeActive();
    const eyeY = standingHeight(s.x, s.y) + (riding ? BIKE_EYE_HEIGHT + bike.bob : WALK_EYE_HEIGHT) - sink;
    cam.up.set(0, 1, 0);
    if (kaiju) {
      if (cam.view?.enabled) cam.clearViewOffset();
      kaiju.draw(cam, { yaw: state.yaw, tilt: state.tilt, zoom: walkerZoom, first: walker.view === "first" });
    } else if (chasing()) followWalker(s);
    else {
      const hop = motion.feet === null ? 0 : Math.max(0, motion.feet - standingHeight(s.x, s.y));
      cam.position.set(s.x, eyeY + hop, -s.y);
      const dip = riding ? bike.brakeDip * 0.012 : 0;
      cam.lookAt(s.x + dx, eyeY + hop + Math.tan(state.tilt - dip), -s.y - dy);
      if (portrait) {
        const { east, north } = riverPortrait;
        const eye = terrain.elevationAt(east,north) + 4.5 + .9/.3048;
        cam.position.set(east,eye,-north);
        cam.lookAt(east+dx,eye+Math.tan(state.tilt),-north-dy);
      }
      const roll = riding ? cameraRoll(bike.lean, wet) : 0;
      if (roll) cam.rotateZ(roll);
      if (!riding && publicArt?.visible && !$("detail").hidden && $("parcel").querySelector(".artRecord"))
        publicArt.inspect(cam, s, state, innerWidth < 650);
    }
  }
  const abroad = !!ride && !ride.seat && (!!ride.rider || (!!ride.trip && ride.trip.mode !== "drive"));
  if (person && (kaiju || !chasing()) && !abroad && !ride?.beside) person.group.visible = false;
  showWalkerControls();
  yieldTraffic(roof ? null : s, solids, carsShown());
  const vehicleNight = Math.max(night, state.light === "blueHourEmber" ? 0.7 : 0);
  if (cars) cars.night = vehicleNight;
  parkSpecial(s, roof, vehicleNight);
  if (summerPreview) summerTime.value = streetTime;
  lighting.setFog(state.plain, roof);
  if (avenue?.life) {
    avenue.life.visible = !roof;
    if (!roof) avenue.life.userData.focusFigures?.(s.x, s.y, terrain);
    if (avenue.life.userData.borrowCar?.(ride?.wheel ? cars.chosen?.curb?.id : undefined)) renderer.shadowMap.needsUpdate = true;
  }
  if (skyline) skyline.visible = !roof;
  const longView = (avenue?.life || river?.visible) && !roof;
  if (river?.visible) {
    river.userData.autumn.value = state.light === "autumn";
    if (!river.userData.conditions) syncRiver();
    // The same clock holds the water still during reduced-motion redraws.
    riverStreets.riverWater().uniforms.time.value = streetTime;
  }
  const rowing = riverOpen();
  if (rowing) {
    crews ??= Object.assign(riverCrews(city, pocket.matches, summerPreview && !pocket.matches), { guest: quad.guest });
    // From the bow seat, draw the oars without the rower the eye belongs to.
    quad.guest.first = !!ride?.boat && ride.seat;
    sails ??= techDinghies(city, moored, pocket.matches);
    const dim = Math.max(night, state.light === "blueHourEmber" ? 0.6 : 0);
    crews.update(cam, riverClock(), dim);
    sails.update(cam, riverClock(), riverNow, dim);
    if ($("launches").checked) {
      launches ??= yachtTraffic(city, pocket.matches);
      launches.update(cam, riverClock());
    }
  } else if (crews) crews.group.visible = sails.group.visible = false;
  if (launches && (!rowing || !$("launches").checked)) launches.group.visible = false;
  const pool = district?.poolTime;
  if (pool) {
    pool.value = streetTime;
    pool.active = false;
  }
  const leaves = ground.userData.leaves;
  if (leaves) leaves.visible = !!avenue?.life && !roof && state.light === "autumn" &&
    !state.plain && !utilities.mode && !network.mode;
  if (!state.plain) {
    // A vehicle can enter the blend while the corridor model is still loading.
    const bank = state.memorial ? memorialDistance(cx, cy) : Infinity;
    if (river?.visible) {
      const d = Math.min(bank, bridgeDistance(cx, cy));
      const weight = roof ? 1 : parkWeight(d);
      river.userData.updateGrove(cam, weight === 1 ? 1 : Math.max(weight, parkWeight(distanceToWater(cx, cy, parkRange))));
    }
    const distance = Math.min(state.avenue ? avenueDistance(streets, cx, cy) : Infinity, bank);
    pavingWeight.value = corridorWeight(distance);
    if (!roof && ["day", "morning", "golden", "springAfterRain", "autumn"].includes(state.light))
      city.fog.density = streetDensity(city.fog.density, distance, state.light === "springAfterRain");
  }
  const nearRiver = acrossTheRiver(cx, cy, roof);
  const overRiver = nearRiver && !!boston;
  const farther = farCity(s);
  const groundFar = railView ? Math.max(10500, bostonFar()) : nearRiver ? bostonFar() : ride?.drone || kaiju ? droneRange() + 500 :
    state.plain || roof ? 1450 : farther ? streetRange() + 500 : 2200;
  const far = ride?.drone ? Math.hypot(groundFar, Math.max(0, Math.ceil(cam.position.y / 100) * 100 - 400)) : groundFar;
  if (cam.far !== far) {
    cam.far = far;
    cam.updateProjectionMatrix();
  }
  // The story page frames wider rooftop views, so its embedded view uses thinner haze.
  if (state.roof && document.body.classList.contains("embed")) city.fog.density *= 0.45;
  // Use the eye, not the loaded block, for the transition. The middle of
  // the Charles can be well away from both Memorial Drive and Mass Ave.
  if (farther) {
    const open = ride?.drone ? 1 : Math.max(pavingWeight.value, corridorWeight(90 + distanceToWater(cx, cy, 210)));
    city.fog.density = farDensity(city.fog.density, state.light, innerWidth < 700, open);
  }
  // Use one atmosphere for both banks. A cloud deck is not ground fog.
  const poorVisibility = state.light === "rain" || !!(liveLook?.precipitation || liveLook?.foggy);
  const airy = nearRiver && (CLEAR_AIR.has(state.light) || state.light === "time") && !poorVisibility;
  const height = ride?.drone ? ride.craft.z - terrain.elevationAt(s.x, s.y) : 0;
  const openWater = airy ? (boston?.on(cx, cy) ? 1 : 1 - Math.min(700, distanceToWater(cx, cy, 700)) / 700) : 0;
  const lake = farther && !poorVisibility ? corridorWeight(distanceToLake(cx, cy, 1500) * .2) : 0;
  city.fog.density = openAir(city.fog.density, height, Math.max(openWater, lake), innerWidth < 700, poorVisibility);
  if (kaiju) city.fog.density += (Math.min(city.fog.density, innerWidth < 700 ? 0.0004 : 0.00024) - city.fog.density) * kaiju.size;
  if (railView && airy) city.fog.density += (Math.min(city.fog.density, .000066) - city.fog.density) * railView;
  if (overRiver) boston.update(city.fog.density, airy, cx, cy, cam.position.y);
  if (ride?.drone || outerBoston) {
    outerBoston ??= distantBoston(city, () => { dirty = true; });
    const flying = ride?.drone && nearRiver && !(trains?.visible && trains.xray);
    outerBoston.update(cam, flying ? ride.craft.z - terrain.elevationAt(s.x, s.y) : 0, innerWidth < 700,
      state.light === "blueHourEmber" ? .65 : night,
      state.light === "rain" || !!(liveLook?.precipitation || liveLook?.foggy));
  }
  neighbors.update({
    x: cx, y: cy, scene: city, show: !roof && !state.plain && !localView && !utilities.mode && !network.mode,
    reach: ride?.drone || kaiju ? droneRange() : overRiver ? (innerWidth < 700 ? 1500 : 4500) : 900,
    density: city.fog.density, river: overRiver && airy ? haze.value : city.fog.density, leaves: state.light === "autumn" ? 0xffb060 : 0xffffff,
  });
  // The outer relief stays behind the local depth buffer, even when the
  // drone looks beyond the normal clipping distance.
  region ??= regionView(city, map => {
    groundMap = map;
    below?.backdrop(map);
    dirty = true;
  });
  const regional = !state.plain && !localView && !network.mode && !utilities.mode && !(trains?.visible && trains.xray);
  // Keep the large relief maps off ordinary street and waterfront visits.
  region.update(regional && !!ride?.drone,
    ride?.drone ? ride.craft.z - terrain.elevationAt(s.x, s.y) : 0,
    state.light === "blueHourEmber" ? .65 : night,
    state.light === "rain" || !!(liveLook?.precipitation || liveLook?.foggy));
  visibleTrim(solids, cam, shadowFade.value);
  if (solids?.userData.windowUnits?.show(shadowFade.value ? (animalTime ?? animalClock(state.light)).month : 0))
    renderer.shadowMap.needsUpdate = true;
  skybox.position.copy(cam.position);
  // Recalculate for a new viewpoint, even if the clock is paused.
  if (timedLook && Math.hypot(cx - timedLook.x, cy - timedLook.y) > (ride?.trip ? 1000 : 30)) applyLighting();
  const airOn = !state.plain && !utilities.mode && !network.mode && !(trains?.visible && trains.xray) && $("airTraffic").checked;
  if (airOn) {
    flights ??= airTraffic(city, pocket.matches);
    flights.group.visible = true;
    flights.update(cam, airTime, city.fog.color, state.light === "blueHourEmber" ? .65 : night, wet ? 1 : 0, ride?.preview);
  } else if (flights) flights.group.visible = false;
  const tile = shadowTile(cx, cy);
  if (tile[0] !== shadowCenter[0] || tile[1] !== shadowCenter[1]) {
    shadowCenter = tile;
    shadowAt(...tile);
  }
  wildMotion = false;
  if (!localView && !roof && !state.plain && !utilities.mode && !network.mode &&
      !(trains?.visible && trains.xray) && $("wildlife").checked) {
    fauna ??= wildlife(city, pocket.matches);
    wildMotion = fauna.update(cam, streetTime, terrain, animalTime ?? animalClock(state.light), river?.visible) > 0;
  } else if (fauna) fauna.group.visible = false;
  const { x: eastFt, z: southFt } = cam.position, y0 = terrain.elevationAt(eastFt, -southFt);
  if (drops) drops.material.uniforms.street.value.set(y0, ...terrain.slopeAt(eastFt, -southFt));
  const moving = !roof && !state.plain && !utilities.mode && !network.mode &&
    !(trains?.visible && trains.xray) && $("activity").checked;
  if (moving && !dailyRequested) loadDaily().catch(err => console.warn("Daily walks unavailable", err));
  streetMotion = !!(longView || daily) && moving;
  const neighbor = ride?.neighbor;
  const theirDog = neighbor && !state.plain && dogFor(neighbor.resident.id, neighbor);
  const dog = (onFoot() || neighbor) && !kaiju && !fall && !state.plain && !costumed && walker.look.dog !== "none" && walker.look.dog;
  if (dog || theirDog || streetMotion) {
    companions ??= dogs(city, pocket.matches);
    companions.begin();
    if (dog) {
      const third = neighbor ? !ride.seat : thirdPerson();
      const yaw = third || neighbor ? -motion.heading : -state.yaw;
      const grip = third ? person.grip :
        [s.x - .56 * Math.cos(yaw), standingHeight(s.x, s.y) + 2.63, -s.y + .56 * Math.sin(yaw)];
      companions.add({ x: s.x, y: s.y, yaw, ground: standingHeight(s.x, s.y), h: third ? footing.to : 0,
        effort: motion.effort, fade: 1, grip, avoid: neighbor }, -1, dog,
        { cam, height: standingHeight, reach: cameraReach, time: motion.time }, !third);
    }
    if (theirDog) companions.add({ ...neighbor, avoid: s }, neighbor.resident.id, theirDog,
      { cam, height: standingHeight, reach: cameraReach, time: streetTime });
  } else if (companions) companions.group.visible = false;
  if (streetMotion) {
    const areas = { terrain, avenue: !!avenue?.life, memorial: !!river?.visible, simulatedBikes: riders.shown, walker: chasing() || ride?.trip || ride?.rider ? [s.x, s.y] : null };
    if (borrowedBike?.source === "path") areas.omitBike = borrowedBike.point.id;
    areas.dogFor = dogFor;
    areas.onDog = (point, id, breed) => companions.add(point, id, breed, {
      cam, height: (x,y) => terrain.elevationAt(x,y), reach: cameraReach, time: streetTime,
    });
    life ??= streetsideLife(city, pocket.matches);
    life.update(cam, streetTime, { ...areas, daily, clock: dailyClock(), omit: ride?.resident?.id, neighbor });
    if (longView && !$("buses").checked && !carsShown() && !ride?.trip && packs.riverside.want()) {
      traffic ??= parkwayTraffic(city, pocket.matches, lighting.windowSky.towardSun.value);
      traffic.update(cam, streetTime, areas);
    }
  }
  if (dog || theirDog || streetMotion) companions.finish();
  if (!streetMotion && life) life.group.visible = false;
  if ((!longView || !streetMotion || $("buses").checked || carsShown() || ride?.trip) && traffic) traffic.group.visible = false;
  // The pavement mirror and the main view must share the current wire layer.
  network.syncOverhead(s, !localView && !roof && (!state.plain || network.mode) &&
    !utilities.mode && !riverDesign, avenue?.life?.userData, terrain, previousMaterials);
  const glow = wet || lighting.windowSky.nightFactor.value > 0;
  // The transparent X-ray copies have no mirror sampler.
  const reflective = wet && !utilities.mode && !network.mode && !(trains?.visible && trains.xray);
  if (evening && (!glow || evening.wet !== reflective)) {
    evening.dispose();
    evening = null;
  }
  if (glow) evening ??= afterRain(city, renderer, ground, solids, groundMats, skybox, reflective, lighting.windowSky.lateNight);
  if (publicArt?.visible) {
    publicArt.look({ geometry: state.plain, rain: reflective ? evening : null, light: state.light,
      night: lighting.windowSky.nightFactor.value });
    publicArt.frame(cam);
  }
  if (libraryFence) libraryFence.visible = !publicArt?.libraryGarden;
  if (glow) {
    const reflect = () => evening.beforeDraw(cam, y0, terrain.enabled ? terrain.normalAt(eastFt, -southFt) : undefined);
    if (reflective && publicArt?.visible) publicArt.reflect(reflect);
    else reflect();
  }
  let summerPass = !pocket.matches;
  if (summerPreview) {
    const illustrated = summerStreet(roof);
    const enabled = fieldEnabled();
    summerPass ||= illustrated && enabled;
    const ready = fieldLight.update(cam, illustrated && state.grade && enabled,
      embedNight ? "live" : state.light, timedLook ?? liveLook ?? embedNight);
    const status = ready && !fieldLight.settling ? "ready" : "ambient";
    if(canvas.dataset.summerLight !== status) canvas.dataset.summerLight = status;
  }
  // Reuse the cropped water mirror, including in rain and Light mode
  // during low flight. A high or distant drone needs no additional pass.
  if ((summerPreview || drone) && !warming) {
    const flying = ride?.drone && !ride.preview;
    const low = flying && ride.craft.z - y0 < 80;
    if (!summerPreview) flightPonds(ground, flying);
    const tier = summerBudget ? (pocket.matches ? Math.min(1, summerBudget.tier) : summerBudget.tier) : 0;
    const reflect = () => summerWater(renderer, city, cam, summerStreet(roof) && (low || (summerPreview && !wet)),
      ground, skybox, low ? Math.max(1, tier) : tier, streetTime);
    if (flying) drone.reflect(reflect);
    else reflect();
  }
  if(network.mode)network.render(renderer,cam,s,state,ground,skybox,avenue?.life?.userData,river?.visible);
  else if(utilities.mode)utilities.render(renderer,cam,s,state,ground,solids,trees,skybox);
  // Keep the same render target while the light tile loads. Switching
  // destinations recompiles the visible scene on the first lit phone frame.
  else {
    const shaded = !roof && state.grade && !state.plain &&
      !wet && (summerPreview ? summerPass : (!pocket.matches && state.light !== "live" && !timedLook));
    if (warming) {
      warming.ready = contact.warm(city, cam, shaded);
      return;
    }
    contact.draw(city, cam, shaded);
  }
  if (ride?.drone) showFlightLandmark();
  if (ride?.subway) ride.subway.stage.drawSeat(renderer, ride, cam.aspect);
  poolMotion = moving && (!!pool?.active || !!ground.userData.pondMotion);
  disposeMaterials(previousMaterials);
  retiring.afterDraw();
  refreshHUD(s);
  if (sceneBusy) sceneStatus();
  dirty = !roof && !!(canopy?.settling || fieldLight?.settling);
}
// Keep the river comparison at one elevation. Use a drawn landing
// only in the block and mode in which the walker can see it.
function standingHeight(x, y) {
  const boards = !state.plain && state.districts ? landingHeight(x, y) ?? dockHeight(x, y) : null;
  if (boards !== null) return boards;
  const ground = ride?.trip ? tripGround(x, y) : terrain.elevationAt(x, y);
  return ground + (((riverDesign && !state.plain) || onRiverWalk()) ? walkingHeight(x, y)
    : !state.plain && state.districts
      ? Math.max(terraceLift(district?.terraces ?? [], x, y, ground), aldenLift(x, y, terrain, ground),
          longfellowLift(x, y, terrain, ground), fieldLift(x, y), islandLift(x, y), fortLift(x, y)) : 0);
}
let onCampus, costumed = false;
function syncCostume() {
  const button = $("tim");
  const { x, y } = at();
  const available = onCampus(thirdPerson() && !state.plain, x, y);
  if (!available) costumed = false;
  if (button.hidden === !available && button.getAttribute("aria-pressed") === String(costumed)) return;
  button.hidden = !available;
  button.setAttribute("aria-pressed", String(costumed));
  button.textContent = costumed ? "Return to my character" : "Walk as Tim the Beaver";
  $("timNote").hidden = !costumed;
  for (const control of $("walkerPanel").querySelectorAll("form, [data-random], [data-reset], [data-saved]"))
    control.hidden = costumed;
}
// The underground layers, rides, the bicycle and embeds have cameras of their own.
const onFoot = () => !embedded && !state.roof && !localView && !ride && !state.bike && !utilities?.mode && !network?.mode;
const thirdPerson = () => walker.view === "third" && onFoot();
const cycling = () => bikeActive() && !embedded && !utilities?.mode && !network?.mode;
const cameraReach = (...line) => Math.min(walls.reach(...line), state.plain ? 1 : trunks(...line));
const chasing = () => walker.view === "third" && (onFoot() || cycling());
let shoulder = SHOULDER;
function beginFigures() {
  if (!person) {
    const group = new T.Group();
    group.name = "Your character";
    city.add(group);
    person = { group, grip: [], draws: figureBatch(group, true, "Your character") };
  }
  person.group.visible = true;
  person.draws.begin(city.children.find((o) => o.isDirectionalLight));
  if (ride?.beside) ride.neighbor = addNeighbor(person.draws, ride.resident, ride.trip, standingHeight);
}
function followWalker(s) {
  const trip = ride?.trip ?? ride?.rider, front = trip ? ride.pose.heading : state.yaw;
  motion = stepMotion(motion, { ...s, yaw: front, dt: 0 });
  const riding = trip ? trip.mode === "bike" : cycling(), rider = trip ? ride.bike : bike;
  const yaw = trip ? ride.yaw + ride.orbit : state.yaw + (riding ? swing + orbit : 0);
  const base = standingHeight(s.x, s.y);
  const lift = footing.step({ ground, solids, east: s.x, north: s.y, base, feet: motion.feet, dt: walkerDt });
  if (trip) motion = { ...motion, px: s.x, py: s.y }; // sped up, a trailing camera would fall behind
  motion = trail(motion, { height: base + lift, inside: walls.inside, dt: walkerDt });
  // Gates and the race line are centered, so the rider is too. Ease across.
  const side = document.body.dataset.racing ? 0 : SHOULDER, off = (shoulder - side) * Math.exp(-4 * walkerDt);
  shoulder = Math.abs(off) < .01 ? side : side + off;
  const neighbor = ride?.beside && trip.pose;
  const view = followCamera(motion, {
    side: wardrobe || neighbor ? 0 : shoulder,
    x: neighbor ? (s.x + neighbor.x) / 2 : motion.px, y: neighbor ? (s.y + neighbor.y) / 2 : motion.py,
    yaw, tilt: trip ? clamp(5 * rad - ride.elevation, -1.05, 1.32) : state.tilt, reach: cameraReach, dt: walkerDt,
    range: wardrobe ? 8.5 : RANGE * (trip ? ride.zoom : walkerZoom) * (riding ? 1.2 : 1),
  });
  walkerDt = 0;
  motion = { ...motion, range: view.range };
  cameraSettling = view.settling || motion.trailing || footing.settling || shoulder !== side;
  const eye = Math.max(motion.eye + view.height, standingHeight(view.x, view.y) + 1.4);
  cam.position.set(view.x, eye, -view.y);
  cam.lookAt(view.x + Math.sin(yaw), eye + Math.tan(view.tilt), -view.y - Math.cos(yaw));
  if (neighbor) {
    if (innerWidth <= 740 || innerHeight <= 590) cam.setViewOffset(innerWidth, innerHeight, 0, innerHeight * .16, innerWidth, innerHeight);
    else cam.clearViewOffset();
  }
  beginFigures();
  const role = riding ? "bike" : "walk";
  const look = costumed && !riding ? beaver : walker.look;
  const bikeColor = riding ? (trip ? ride.rider?.color : borrowedBike?.color) : undefined;
  if (person.look !== look || person.role !== role || person.bikeColor !== bikeColor) {
    person.figure?.geometry.dispose();
    const figure = streetFigure(role, 0, true, false, bikeColor ? { ...look, bikeColor } : look);
    Object.assign(person, { look, role, figure, bikeColor });
  }
  if (wardrobe) {
    cam.position.y = standingHeight(view.x, view.y) + 1.4;
    frameWardrobe(cam, {
      width: innerWidth, height: innerHeight, panel: $("walkerPanel").getBoundingClientRect(),
      floor: motion.eye, scale: person.figure.scale, yaw, range: view.range,
      pitch: state.tilt, portrait: wardrobe.portrait && !costumed,
    });
  }
  const gait = riding ? null : gaitOf(motion, trip ? front : state.yaw);
  if (wardrobe && gait) {
    gait.head = wardrobeGaze(motion.heading, yaw);
    gait.blink = wardrobe.blink ?? 0;
    gait.pocket = look.bottom === "trousers" && (look.top === "polo" || (look.top === "tee" && look.belt));
  }
  person.group.visible = !!neighbor || view.fade > 0;
  // Figures turn counterclockwise, the reverse of a compass heading.
  person.draws.add({
    x: s.x, y: s.y, ground: base - sink, h: riding && motion.feet !== null ? Math.max(lift, motion.feet - base) : lift, grip: person.grip, yaw: -(riding ? front : motion.heading), role, fade: view.fade,
    ...(riding ? {
      // The rider leans further than the first-person camera, which stays gentle.
      ride: { crank: rider.phase / (2 * Math.PI), wheel: rider.wheelPhase }, lean: rider.lean * 3.4,
    } : {
      air: motion.feet === null ? 0 : Math.max(0, motion.feet - base - lift), gait,
    }),
  }, 0, true, person.figure);
  person.draws.finish();
}
// Test only free movement, after steering and jump physics, in either view.
// Keep a small patch of the illustrated dock boards above the river. Never
// probe moving objects, boats or the water mesh for solid footing.
let travelSurfaces, recovery, deckPatch, previousStep, fall, ripple, sink = 0;
function dryDeck(x, y) {
  if (dockHeight(x, y) !== null) return true;
  // A few road centerlines (including Alewife Brook) outlast their GIS pavement.
  if (nav.nearest(x, y, { maxDist: 4 })) return true;
  if (!solids || state.plain || !state.districts || !river?.visible) return false;
  const h = terrain.waterAt?.(x, y) ?? 0;
  // Survey the drawn dock boards only on a low approach. Building a
  // fresh patch of triangles every 45 feet is wasted work at altitude.
  if (ride?.drone && ride.craft.z > h + 20) return false;
  if (deckPatch?.root !== solids || !deckPatch.surface.contains(x, y))
    deckPatch = { root: solids, surface: levelSurfaces([solids], x, y, h) };
  return (deckPatch.surface.under(x, y, h + 2) ?? -Infinity) > h - 4.35;
}
function stopAtWater() {
  setWalk(false);
  clearTurn();
  clearBike();
  motion = createMotion();
  footing.newBlock(true);
  yawAhead = swing = orbit = 0;
}
function resetWater() {
  previousStep = fall = null;
  sink = 0;
  if (ripple) ripple.visible = false;
}
function checkWater(dt) {
  if (kaiju || (!onFoot() && !cycling())) return resetWater();
  const s = at(), docks = !state.plain && state.districts;
  // A new map selection or view takes priority over a pending recovery.
  if (fall && (s.x !== fall.x || s.y !== fall.y)) resetWater();
  if (!fall) {
    if (motion.feet !== null) { previousStep = null; return; }
    const from = previousStep;
    if (from && from.x === s.x && from.y === s.y && from.docks === docks) return;
    const hit = recovery.entry(from, s, docks);
    if (!hit) { previousStep = { x: s.x, y: s.y, docks }; return; }
    const land = recovery.ashore(hit, from);
    if (!land) return;
    stopAtWater();
    foot = [hit.x, hit.y];
    const level = (terrain.waterAt?.(...foot) ?? 0) - (river?.visible ? 4.5 : .13);
    const depth = standingHeight(...foot) - level + (cycling() ? BIKE_EYE_HEIGHT : WALK_EYE_HEIGHT) - .6;
    fall = { ...hit, land, level, depth, elapsed: 0 };
  }
  dirty = true;
  fall.elapsed += dt;
  if (!reducedMotion.matches && fall.elapsed < .84) {
    sink = Math.min(fall.depth, 16.1 * fall.elapsed ** 2);
    if (sink > fall.depth - 5) {
      if (!ripple) {
        ripple = new T.Mesh(new T.RingGeometry(.87, 1, 40), new T.MeshBasicMaterial({
          color: 0xd5f4fc, transparent: true, depthWrite: false, side: T.DoubleSide,
        }));
        ripple.rotation.x = -Math.PI / 2;
        city.add(ripple);
      }
      ripple.visible = true;
      ripple.position.set(fall.x, fall.level + .11, -fall.y);
      ripple.scale.setScalar(.7 + fall.elapsed ** 2 * 6);
      ripple.material.opacity = .85 * (1 - fall.elapsed / .84);
    }
    return;
  }
  stopAtWater();
  foot = fall.land;
  state.yaw = Math.atan2(foot[0] - fall.x, foot[1] - fall.y);
  pos = nav.nearest(...foot, { dx: Math.sin(state.yaw), dy: Math.cos(state.yaw) });
  focusB = null;
  resetWater();
  if (Math.hypot(foot[0] - anchor[0], foot[1] - anchor[1]) > stride) loadBlock().catch(error);
  notice("You fell in! Back on dry land nearby.", 3200);
}
// Walk with WASD, run with Shift and jump with Space, in either view.
function controlWalker(dir, dt) {
  if (kaiju) return controlKaiju(dir, dt);
  if (motion.vault && motion.feet !== null) {
    // Keep the push directed across the rail only until the body clears it.
    // Every step still has to pass both the wall and rail collision tests.
    const { dir: normal, distance } = motion.vault, before = at();
    roam(normal, Math.min(distance, Math.max(10, motion.drive) * dt));
    const after = at();
    const left = distance - (after.x - before.x) * normal[0] - (after.y - before.y) * normal[1];
    motion.vault = left > 0.001 ? { dir: normal, distance: left } : null;
    return;
  }
  const third = thirdPerson();
  const speed = footSpeed(state.pace, held.has("Shift"));
  if (dir) stepsAhead = 0;
  if (!dir && (state.auto || stepsAhead)) {
    // Follow the street. First person keeps the original guided pace.
    const goal = third ? (held.has("Shift") || stepsAhead ? Math.max(speed, 11) : speed) : walkRate(state, 0);
    const drive = third ? Math.min(goal, motion.drive + (6 + goal) * dt) : goal;
    motion = { ...motion, drive, keyed: false, steering: false };
    if (state.auto) return step(drive * dt);
    const feet = Math.sign(stepsAhead) * Math.min(Math.abs(stepsAhead), drive * dt);
    stepsAhead -= feet;
    return step(feet);
  }
  const s = at();
  motion = steer(motion, { dir, speed, dt, turning: third });
  if (!motion.drive) {
    if (dir) dirty = true; // turning on the spot
    return;
  }
  const { step: [x, y], drive } = motion;
  roam([x / (drive * dt), y / (drive * dt)], drive * dt);
  // A wall takes the speed away, so the legs never run on the spot.
  const next = at(), moved = Math.hypot(next.x - s.x, next.y - s.y);
  motion = { ...motion, drive: Math.min(drive, moved / dt + 1.5) };
  dirty = true;
}
// Typing "kaiju" on foot turns the visitor into a giant squid (kaiju.mjs), and typing it again,
// or Escape, turns them back. Their character is not touched or saved.
const typedKaiju = spelling(), summons = packs.request();
function setKaiju(on) {
  if (on && !packs.extras.ready) {
    summons.after(packs.extras.load())
      .then((wanted) => { if (wanted && onFoot() && !placeBusy && !document.body.dataset.racing) setKaiju(true); })
      .catch(() => notice("Kaiju mode could not load. Try again."));
    return;
  }
  summons.cancel();
  if (on) {
    roofs ??= roofMap(renderer);
    if (kaiju) kaiju.stay();
    else kaiju = createKaiju(city, {
      ground: standingHeight, top: (x, y) => roofs.top(x, y), still: () => reducedMotion.matches,
      onStep: (hard) => { if (!$("music").muted) playStep(hard); },
    });
    openWardrobe(false);
    closeDetails();
    stepsAhead = 0;
    motion = { ...stepMotion(createMotion(), { ...at(), yaw: state.yaw, dt: 0 }), arriving: false };
    inkBlast();
    notice("KAIJU MODE · Shift to charge · Space for ink · Esc to turn back", 5200);
  } else if (kaiju && !kaiju.leaving) kaiju.leave();
  dirty = true;
}
function inkBlast() {
  if (kaiju.blast() && !$("music").muted) playBlast();
  dirty = true;
}
function endKaiju() {
  kaiju.dispose();
  kaiju = null;
  motion = createMotion();
  // It walks through houses. A person who was left inside one goes back to the street.
  const { x, y } = at();
  if (foot && walls.inside(x, y)) foot = null;
  dirty = true;
  if (!localView) loadBlock().catch(error);
}
function controlKaiju(dir, dt) {
  const running = held.has("Shift"), pace = state.pace === "stroll" ? 0.6 : state.pace;
  if (dir) stepsAhead = 0;
  if (!dir && (state.auto || stepsAhead)) {
    const drive = Math.min(88, 30 * pace);
    motion = { ...motion, drive, keyed: false, steering: false };
    if (state.auto) return step(drive * dt);
    const feet = Math.sign(stepsAhead) * Math.min(Math.abs(stepsAhead), drive * dt);
    stepsAhead -= feet;
    return step(feet);
  }
  motion = lumber(motion, { dir, running, pace, size: kaiju.size, dt, turning: thirdPerson() });
  const { step: [x, y], drive } = motion;
  if (drive) roam([x / (drive * dt), y / (drive * dt)], drive * dt);
}
function moveKaiju(dt) {
  // Rides, races, the roof view and local places have cameras of their own.
  if (!onFoot() || document.body.dataset.racing) return endKaiju();
  if (!dt) return;
  const s = at();
  // The roofs on screen, so that its arms can find a way between them.
  roofs.update(solids, s.x, s.y);
  if (yawAhead) {
    const turn = Math.abs(yawAhead) < 0.004 ? yawAhead : yawAhead * (1 - Math.exp(-2 * dt));
    state.yaw += turn;
    yawAhead -= turn;
  }
  motion = stepMotion(motion, { ...s, yaw: state.yaw, dt });
  const facing = walker.view === "first" ? state.yaw : motion.heading;
  if (!kaiju.tick(dt, { ...s, heading: facing, speed: motion.speed, yaw: state.yaw })) return endKaiju();
  dirty = true;
}
function railAhead({ x, y }, dir = [Math.sin(state.yaw), Math.cos(state.yaw)]) {
  return !state.plain && barriers?.vault(x, y, standingHeight(x, y), dir);
}
function jumpWalker() {
  if (kaiju) return inkBlast();
  if (fall || motion.skid?.delay || motion.feet !== null) return;
  if (motion.x === null) motion = { ...stepMotion(motion, { ...at(), yaw: state.yaw, dt: 0 }) };
  const { x, y } = at();
  const vault = railAhead({ x, y }, bearing(held, state.yaw) ?? undefined);
  if (vault) {
    setWalk(false);
    clearTurn();
  }
  motion = leap(motion, standingHeight(x, y) + (thirdPerson() ? footing.to : 0), vault);
  motion.arriving = false;
  dirty = true;
}
// Resolve free movement after traffic advances, before the camera or water
// recovery reads the visitor. Keep impulses in motion so changing a location
// or starting a ride also discards any remaining skid.
function visitorPhysics(dt) {
  if (fall || motion.x === null) return;
  const free = !wardrobe && !state.auto && !meetup?.waiting && !document.body.dataset.racing;
  if (!free) motion.skid = null;
  const riding = cycling();
  if (motion.skid) {
    const push = skid(motion.skid, dt, motion.feet !== null);
    if (push.dx || push.dy) roam([push.dx, push.dy], 1);
    motion.skid = push.delay || Math.hypot(push.vx, push.vy) > .1 ? push : null;
  }
  const to = at(), base = standingHeight(to.x, to.y) + (chasing() ? footing.to : 0);
  const obstacles = carsShown() ? cars : riding && curbside?.group.visible ? curbside : null;
  const hit = free && $("detail").hidden && obstacles && movingInTraffic(motion, to, riding) && obstacles.contact(motion, to, dt, {
    bike: riding, yaw: state.yaw, feet: motion.feet ?? base,
    still: reducedMotion.matches || state.light === "time",
  });
  if (hit) {
    roam([hit.dx, hit.dy], 1);
    if (riding) bike.speed = Math.min(bike.speed, Math.max(0, hit.vx * Math.sin(state.yaw) + hit.vy * Math.cos(state.yaw)));
    if (hit.impact > 7) {
      if (riding) bike.speed = 0;
      if (riding && hit.impact > 12) setBike(false, false);
      motion.drive = 0;
      motion.arriving = false;
      motion.skid = { vx: hit.vx, vy: hit.vy, delay: Math.min(.85, hit.impact / 48) };
      if (hit.impact > 12 && motion.feet === null) {
        motion.feet = base;
        motion.rise = Math.min(15, hit.impact * .42);
      }
      notice(riding && !cycling() ? "Knocked off your bike. Choose Bike to get back on." : "Collision with simulated traffic.", 2300);
    }
  }
  // Continue from the previous support when stepping off a ledge. Ignore
  // teleports, level switches, and changes to an idle character's footing.
  const distance = Math.hypot(to.x - motion.x, to.y - motion.y);
  if (free && motion.feet === null && distance > .01 && distance < 10 && motion.surface > base + .95 && motion.terrain === terrain.enabled) {
    motion.feet = motion.surface;
    motion.rise = 0;
  }
  motion.surface = base;
  motion.terrain = terrain.enabled;
  if (motion.feet !== null) {
    const speed = 32 * dt - motion.rise;
    motion = fly(motion, base, dt);
    if (motion.feet === null) {
      footing.lift = footing.to;
      if (free && speed > 22) {
        if (cycling()) setBike(false, false);
        motion.drive = 0;
        motion.skid = { vx: 0, vy: 0, delay: Math.min(1.8, (speed - 18) / 18) };
        notice("Hard landing. Catch your balance.", 1900);
      }
    }
    dirty = true;
  }
}
function moveWalker(dt) {
  if (kaiju) return moveKaiju(dt);
  if (!onFoot() && !cycling()) {
    if (motion.drive || motion.feet !== null || motion.skid) motion = createMotion();
    return;
  }
  if (!dt) return;
  visitorPhysics(dt);
  const s = at();
  if (cycling()) {
    // The bicycle steers itself (bike.mjs). The camera swings in behind it.
    const turned = motion.x === null ? 0 : state.yaw - motion.heading;
    swing = clamp(swing - Math.atan2(Math.sin(turned), Math.cos(turned)), -0.6, 0.6) * Math.exp(-5 * dt);
    if (Math.abs(swing) < 0.002) swing = 0;
    // Look at the rider from any side. Riding on brings the camera back behind.
    orbitIdle = orbiting || bike.speed < 1 ? 0 : orbitIdle + dt;
    orbit = Math.atan2(Math.sin(orbit), Math.cos(orbit));
    if (orbit && bike.speed > 1 && orbitIdle > 2.5) orbit = Math.abs(orbit) < 0.002 ? 0 : orbit * Math.exp(-2.6 * dt);
    motion = { ...stepMotion({ ...motion, steering: true, drive: 0, arriving: false }, { ...s, yaw: state.yaw, dt }), heading: state.yaw, arriving: false };
    if (walker.view !== "third") return;
    walkerDt = dt;
    if (motion.active || swing || cameraSettling || (orbit && bike.speed > 1)) dirty = true;
    return;
  }
  if (yawAhead) {
    // Swing through a corner of the guided route, in place of a jump cut.
    const turn = Math.abs(yawAhead) < 0.004 ? yawAhead : yawAhead * (1 - Math.exp(-4.5 * dt));
    state.yaw += turn;
    yawAhead -= turn;
    dirty = true;
  }
  motion = stepMotion(motion, { ...s, yaw: state.yaw, dt });
  if (!thirdPerson()) return;
  walkerDt = dt;
  if (motion.active || cameraSettling) dirty = true;
}
function showWalkerControls() {
  const afoot = onFoot(), on = afoot || cycling(), third = walker.view === "third";
  if ($("walkerCard").hidden === on) $("walkerCard").hidden = !on;
  if ($("walkerLook").hidden === afoot) $("walkerLook").hidden = !afoot;
  if (!afoot && wardrobe) openWardrobe(false);
  const label = third ? "First person" : "Third person";
  if ($("walkerView").textContent !== label) {
    $("walkerView").textContent = label;
    $("walkerView").title = `Switch to ${label.toLowerCase()} (V)`;
  }
}
function setWalkerView(view, remember = true) {
  walker.view = view;
  if (view === "first") openWardrobe(false);
  showWalkerControls();
  motion = createMotion();
  stepsAhead = yawAhead = swing = orbit = 0;
  updateBikeUI();
  dirty = true;
  if (!remember) return;
  preferredView = view;
  saveCharacter();
  const url = new URL(location.href);
  if (url.searchParams.has("view")) {
    url.searchParams.delete("view");
    history.replaceState(null, "", url);
  }
}
function openWardrobe(open) {
  if (open === !!wardrobe) return;
  if (open) {
    if (kaiju) endKaiju();
    setWalk(false);
    closeDetails();
    closeTurnMenu();
    if (document.pointerLockElement) document.exitPointerLock();
    if (walker.view !== "third") setWalkerView("third");
    const { x, y } = at();
    motion = stepMotion(motion, { x, y, yaw: state.yaw, dt: 0 });
    wardrobe = { yaw: state.yaw, tilt: state.tilt, x, y, portrait: false };
    $("walkerCloseUp").textContent = "Close-up";
    dressing?.opened();
    motion.arriving = false;
    state.yaw = facing(motion, cameraReach, 9);
    state.tilt = 0;
  } else {
    // Turn back to the street unless the visitor has already walked on.
    const { x, y } = at();
    if (Math.hypot(x - wardrobe.x, y - wardrobe.y) < 1) Object.assign(state, { yaw: wardrobe.yaw, tilt: wardrobe.tilt });
    wardrobe = null;
  }
  $("walkerPanel").hidden = !open;
  $("walkerLook").setAttribute("aria-expanded", String(open));
  dirty = true;
}
function bikeActive() {
  return state.bike && !state.roof && !localView && !ride;
}
function syncMusic() {
  const light = liveLook?.name ?? state.light;
  const quiet = ["rain", "blueHourEmber", "lateNight"].includes(light);
  const mix = bikeActive() ? "ride" : quiet ? "evening" : light === "morning" ? "morning" : "walk";
  const music = $("music");
  if (music.getAttribute("mix") !== mix) music.setAttribute("mix", mix);
}
function updateBikeUI() {
  const active = bikeActive();
  if ($("bike").classList.contains("on") !== active) syncMusic();
  $("bike").classList.toggle("on", active);
  $("bike").setAttribute("aria-pressed", String(active));
  $("bikeRig").hidden = !active || !state.showBars || chasing();
  $("bikeSpeed").hidden = !active;
  $("faster").hidden = active;
  if (active) {
    const mph = Math.round(speedMph(bike.speed));
    if (mph !== lastMph) {
      lastMph = mph;
      $("bikeSpeed").textContent = mph + " mph";
    }
    showHandlebars(bike);
  }
}
// On a commute, looking away from the road moves the bars out of view.
function showHandlebars(bike, aside = 0, up = 0) {
  const pose = rigPose(bike), x = pose.x - aside * innerWidth * 0.7, y = pose.y + up * innerHeight * 0.8;
  $("bikeRig").style.transform =
    `translate3d(calc(-50% + ${x.toFixed(1)}px), ${y.toFixed(1)}px, 0) ` +
    `rotate(${pose.roll.toFixed(2)}deg) scale(${pose.scale.toFixed(4)})`;
  $("bikeWheel").setAttribute("transform", `rotate(${pose.wheel.toFixed(2)} 420 196)`);
  $("bikeTread").setAttribute("d", treadPath(bike.wheelPhase));
}
function pauseRide() {
  if (!bikeActive()) return;
  clearBike();
  dirty = true;
}
function clearBike() {
  // Reset keyboard and touch input together so a held key cannot carry into another mode.
  held.clear();
  bike = resetBike();
  bikeMouseYaw = 0;
  lastMph = -1;
  updateBikeUI();
}
function setBike(on, announce = true) {
  if (on) offerCars(false);
  if (on && localView) releasePlace();
  if (on && state.roof) changeView(false);
  if (on) {
    setWalk(false);
    if (!state.bike && Math.cos(ang(at().dx, at().dy) - state.yaw) < Math.cos(thumbs.wants() ? 0.2 : 1.1)) turnToPath();
  }
  if (!on && state.bike && walker.view !== preferredView) setWalkerView(preferredView, false);
  if (!on) borrowedBike = undefined;
  state.bike = on;
  orbit = 0;
  clearBike();
  history.replaceState(null, "", bikeLink(location.href, on));
  if (on && announce) {
    canvas.focus({ preventScroll: true });
    notice(thumbs.wants() ? "Hold Pedal to ride. Slide to steer." : $("pedal").offsetWidth
      ? "Hold Pedal to ride · Drag to steer · Hold Brake to stop"
      : "W/S to pedal and brake · Shift to sprint · A/D to steer · " + (chasing() ? "Drag to look around" : "B for bell") + " · F to get off", 4200);
  }
  dirty = true;
}
function soundBell() {
  if (!bikeActive()) return;
  meetup?.bell();
  if (ringBell()) $("music").duck?.();
  const bell = $("bikeBell");
  if (!bell) return;
  clearTimeout(bellTimer);
  bell.classList.remove("ringing");
  void bell.getBoundingClientRect();
  bell.classList.add("ringing");
  bellTimer = setTimeout(() => bell.classList.remove("ringing"), 480);
}
let pendingTurn = null;
function closeTurnMenu() {
  $("turns").hidden = true;
  $("nextTurn").setAttribute("aria-expanded", "false");
  $("turnPlan").hidden = !pendingTurn;
}
function clearTurn() {
  pendingTurn = null;
  closeTurnMenu();
}
function setWalk(run) {
  if (!run) stepsAhead = 0;
  if (run) {
    offerCars(false);
    closeTurnMenu();
    if (state.bike) setBike(false, false);
  }
  state.auto = run;
  document.body.classList.toggle("strolling", run && state.light === "rain" && !state.plain);
  $("walk").classList.toggle("on", run);
  $("walk").textContent = run ? "Ⅱ  Pause" : "▶  Walk";
  dirty = true;
}
function turnToPath() {
  if(localView)return facePlace();
  if(onRiverWalk())return aimRiver();
  let s = at();
  state.yaw = ang(s.dx, s.dy);
  state.tilt = 5 * rad;
  focusB = null;
  dirty = true;
}
function towardDock(feet) {
  return foot && onFoot() && state.districts && riverOpen() && !pendingTurn && dockApproach(foot, state.yaw, feet);
}
const stepTolerance = .0001;
function step(feet) {
  if(fall||placeBusy||localStep(feet))return;
  if (!$("turns").hidden) closeTurnMenu();
  // During acceleration the first frame can ask for less than the
  // distance we use to detect a dead end. Let the next frame move us.
  if (Math.abs(feet) <= stepTolerance) return;
  if(onRiverWalk()&&!pendingTurn&&!state.roof)return stepRiver(feet);
  const approach = towardDock(feet);
  if (approach) {
    const before = foot;
    roam(approach.dir, approach.feet);
    if (approach.arrived || foot === before) setWalk(false);
    return;
  }
  const prev = at();
  if (state.roof) foot = null;
  if (foot) {
    const result = rejoin(walls, foot, nav.sample(pos), feet);
    if (result.blocked) {
      setWalk(false);
      pauseRide();
      notice("Path blocked. Use WASD to go around, jump a rail with Space or tap the map to return to the street.");
      return;
    }
    foot = result.foot;
    feet = result.feet;
  }
  if (feet && pendingTurn) {
    const result = followTurn(nav, pos, feet, pendingTurn);
    pos = result.pos;
    pendingTurn = result.turn;
    if (!pendingTurn) clearTurn();
  } else if (feet) pos = nav.advance(pos, feet);
  const next = at();
  motion.arriving = false;
  focusB = null;
  if (Math.hypot(next.x - prev.x, next.y - prev.y) < stepTolerance) {
    setWalk(false);
    if (!held.size) notice("End of this route. Reverse direction or select a nearby street.");
    return;
  }
  if (next.name !== prev.name || next.dx !== prev.dx || next.dy !== prev.dy) {
    let change = ang(next.dx, next.dy) - ang(prev.dx, prev.dy);
    change = Math.atan2(Math.sin(change), Math.cos(change));
    if (thirdPerson()) yawAhead += change;
    else state.yaw += change;
  }
  closeDetails();
  if (Math.hypot(next.x - anchor[0], next.y - anchor[1]) > stride) loadBlock().catch(error);
  dirty = true;
}
// Held keys and the wheel move relative to the camera, not the street.
const farthest = 700; // ft from any mapped street
function roam(dir, feet) {
  if (placeBusy || fall) return;
  if (localView) {
    const way = alongPath(localView.path, localView.d, dir);
    if (way) localStep(way * feet, false);
    return;
  }
  const s = at(),
    from = state.roof && focusB ? focusB : [s.x, s.y],
    step = [dir[0] * feet, dir[1] * feet];
  let next = state.roof ? [from[0] + step[0], from[1] + step[1]] : kaiju ? [from[0] + step[0], from[1] + step[1]] : walls.move(...from, ...step);
  if (!state.roof && !kaiju && !state.plain && state.districts) next = landingStep(from, next);
  if (Math.hypot(next[0] - from[0], next[1] - from[1]) < 0.0001) return;
  motion.arriving = false;
  // Keep the nearest street current for its name, turns and guided travel.
  const road = nav.nearest(...next, { dx: Math.sin(state.yaw), dy: Math.cos(state.yaw) });
  if (road.dist > farthest && road.dist > nav.nearest(...from).dist) return;
  clearTurn();
  pos = road;
  foot = next;
  focusB = null;
  closeDetails();
  if (Math.hypot(next[0] - anchor[0], next[1] - anchor[1]) > stride) loadBlock().catch(error);
  dirty = true;
}
let weatherElapsed = 0;
function animateWeather(dt) {
  const wind = liveLook.wind;
  const drifting = lighting.drift(wind, dt);
  if (!drops && !drifting) return false;
  if (drops) {
    const u = drops.material.uniforms;
    u.time.value += dt;
    u.drift.value.x += wind[0] * dt;
    u.drift.value.y += wind[1] * dt;
  }
  // Follow every navigation frame. At rest reuse the mirror, shadows and HUD.
  weatherElapsed += dt;
  const interval = drops ? 1 / 30 : 1 / 8;
  if (!dirty && weatherElapsed < interval) return false;
  weatherElapsed = dirty ? 0 : weatherElapsed % interval;
  return true;
}
// Embedded in another Open Cambridge page (?embed=1), such as the Grand Junction story: the menus are
// hidden and the page steers the rooftop camera and the Grand Junction layer with window messages
// from the same origin: {gj: "view", x, y, yaw, range, angle, ms}, {gj: "plan", id},
// {gj: "clock", minute, rate, play}, {gj: "ride", on}. A status message goes back every half second.
let embedTween = null, embedRide = false, embedFollow = null, embedChase = null, embedGhost = false, embedEye = null, embedNight = null, embedPass = null;
// See-through buildings for the story page, so a train behind them stays in view. Each building mesh
// swaps its material for a faint copy, cached per material, and swaps back when turned off.
const ghostMats = new Map();
function ghostBuildings(on) {
  solids?.traverse((o) => {
    if (!o.isMesh) return;
    if (on) {
      o.userData.solidMat ??= o.material;
      const list = Array.isArray(o.userData.solidMat) ? o.userData.solidMat : [o.userData.solidMat];
      const ghosts = list.map((m) => {
        if (!ghostMats.has(m)) {
          const g = m.clone();
          Object.assign(g, { transparent: true, opacity: 0.16, depthWrite: false });
          ghostMats.set(m, g);
        }
        return ghostMats.get(m);
      });
      o.material = Array.isArray(o.userData.solidMat) ? ghosts : ghosts[0];
      o.castShadow = false;
    } else if (o.userData.solidMat) {
      o.material = o.userData.solidMat;
      o.castShadow = true;
    }
  });
  renderer.shadowMap.needsUpdate = true;
  dirty = true;
}
function embedMode() {
  document.body.classList.add("embed");
  $("gj").checked = true;
  const ready = showGrandJunction(true);
  addEventListener("message", async (e) => {
    if (e.origin !== location.origin || !e.data || typeof e.data.gj !== "string") return;
    const m = e.data;
    await ready;
    if (m.gj === "view") {
      if (!state.roof) changeView(true);
      const to = { x: +m.x, y: +m.y, yaw: +m.yaw, range: +m.range, angle: +m.angle };
      const from = { x: (focusB || [at().x, at().y])[0], y: (focusB || [at().x, at().y])[1], yaw: state.yaw, range: state.range, angle: state.angle };
      // Load the city around the destination while the camera travels.
      const keep = focusB;
      focusB = [to.x, to.y];
      loadBlock(true).catch(error);
      focusB = keep || [from.x, from.y];
      embedTween = { from, to, t0: performance.now(), ms: Math.max(1, +m.ms || 1600) };
      embedRide = false;
      embedFollow = embedChase = embedPass = null;
      gj?.setHero(null);
    } else if (m.gj === "plan") gj?.setProposal(m.id);
    else if (m.gj === "clock") gj?.setClock({ minute: m.minute, rate: m.rate, play: m.play });
    else if (m.gj === "ride") embedRide = !!m.on;
    else if (m.gj === "xray") {
      // {gj: "xray", on}: see-through buildings.
      if (embedGhost !== !!m.on) {
        embedGhost = !!m.on;
        ghostBuildings(embedGhost);
      }
    } else if (m.gj === "passAt") {
      if (embedPass) embedPass.k = Math.min(1, Math.max(0, +m.k || 0));
    } else if (m.gj === "night") {
      // {gj: "night", on}: a clear night, about two hours after sunset, with lit windows and street lamps.
      const night = m.on ? resolveLiveLook({ elevation: -24, azimuth: 300 }, null) : null;
      gj?.setNight(!!night);
      if (!!night !== !!embedNight) {
        embedNight = night;
        applyLighting();
      }
    } else if (m.gj === "pass") {
      // {gj: "pass", from, to, ms, kind, cars}: run one train past a fixed camera, over and over;
      // {gj: "pass", off: true} stops.
      // scrub: true holds the train still until {gj: "passAt", k} places it k of the way from `from` to `to`.
      embedPass = m.off ? null : { from: +m.from, to: +m.to, ms: Math.max(1000, +m.ms || 12000), kind: m.kind || "freight", cars: m.cars, t0: performance.now(), scrub: !!m.scrub, k: Math.min(1, Math.max(0, +m.k || 0)) };
      if (!embedPass) gj?.setHero(null);
      // cam: {side, range, angle} keeps the camera beside the passing train instead of fixed.
      // With cam.at, the camera is set once, as it would be beside a train at that distance, and stays put.
      else if (m.cam) {
        if (!state.roof) changeView(true);
        embedFollow = { side: +m.cam.side || 0.9, range: +m.cam.range || 360, angle: +m.cam.angle || 0.5, shift: +m.cam.shift || 0, up: +m.cam.up || 0, cab: false, snap: true };
        embedTween = null;
        if (m.cam.at != null) {
          gj?.setHero(+m.cam.at, embedPass.kind, embedPass.cars);
          embedStep();
          const keep = focusB;
          focusB = keep;
          loadBlock(true).catch(error);
          embedFollow = null;
        }
      }
    } else if (m.gj === "landmark") {
      // {gj: "landmark", x, y, r, h, top, label}: ring and label a building; {gj: "landmark"} clears it.
      gj?.setLandmark(m.label ? { x: +m.x, y: +m.y, r: +m.r || 180, h: +m.h || 120, top: +m.top || 260, label: String(m.label) } : null);
    } else if (m.gj === "walkshed") {
      // {gj: "walkshed", on}: the half-mile band around the tracks, seen from high enough to take it in.
      gj?.setWalkshed(!!m.on);
      cam.far = m.on ? 14000 : 1450;
      cam.updateProjectionMatrix();
      lighting.setFog(state.plain, state.roof);
      if (state.roof) city.fog.density *= m.on ? 0 : 0.45;
    }
    else if (m.gj === "chase") {
      // {gj: "chase", side, range, angle}: keep the camera beside whichever timetable train is
      // nearest the middle of Cambridge; {gj: "chase", off: true} stops.
      embedChase = m.off ? null : { side: +m.side || 1.1, range: +m.range || 300, angle: +m.angle || 0.34, shift: +m.shift || 0 };
      if (embedChase) embedPass = null;
      if (embedChase) {
        if (!state.roof) changeView(true);
        embedFollow = null;
        gj?.setHero(null);
        embedTween = null;
      }
    } else if (m.gj === "follow") {
      // {gj: "follow", at, side, range, angle}: place the story's train and keep the camera on it;
      // {gj: "follow", off: true} hands the train back to the timetable.
      if (m.off) {
        embedFollow = null;
        embedEye = null;
        gj?.setHero(null);
      } else {
        if (!state.roof) changeView(true);
        embedPass = null;
        gj?.setHero(+m.at, m.kind, m.cars, !!m.inside);
        // cab: look down the track from just behind the front of the train.
        embedFollow = { side: +m.side || 0, range: +m.range || 260, angle: +m.angle || 0.32, shift: +m.shift || 0, lead: +m.lead || 0, toward: Array.isArray(m.toward) ? m.toward.map(Number) : null, cab: !!m.cab, snap: !!m.snap };
        // eye: {from: [off, lat, h], to: [off, lat, h]} puts the camera at a point on or beside the train
        // (inside a car, at the track) looking at another, in feet relative to the train's front.
        embedEye = m.eye || null;
        embedTween = null;
        embedRide = false;
      }
    }
    dirty = true;
  });
  setInterval(() => {
    if (gj && parent !== window) parent.postMessage({ gj: "status", ...gj.status() }, location.origin);
  }, 500);
}
function embedStep() {
  if ((embedFollow || embedChase) && !embedTween && gj?.visible) {
    // Ease toward a view beside the train, so the train stays centered as it moves.
    const cfg = embedFollow || embedChase, v = embedFollow ? gj.heroView() : gj.trainView();
    if (v) {
      const k = cfg.snap ? 1 : cfg.cab ? 0.35 : 0.12;
      let point = cfg.cab && v.ahead ? v.ahead : v.mid;
      // toward: [x, y, k] pulls the pivot part of the way to a landmark, so the train and it share the frame.
      if (cfg.toward) point = [point[0] + (cfg.toward[0] - point[0]) * cfg.toward[2], point[1] + (cfg.toward[1] - point[1]) * cfg.toward[2]];
      const yaw = v.heading + cfg.side, shift = cfg.shift || 0, lead = cfg.lead || 0, up = cfg.up || 0;
      // shift (feet) moves the camera's pivot to screen-left, so the train sits right of center;
      // lead (feet) moves it up the line ahead of the train, to bring a landmark into the frame.
      const target = {
        // up (feet) pulls the pivot back toward the camera, which raises the train in the frame.
        x: point[0] - Math.cos(yaw) * shift + Math.sin(v.heading) * lead - Math.sin(yaw) * up,
        y: point[1] + Math.sin(yaw) * shift + Math.cos(v.heading) * lead - Math.cos(yaw) * up,
        yaw,
      };
      if (!focusB) focusB = [target.x, target.y];
      focusB = [focusB[0] + (target.x - focusB[0]) * k, focusB[1] + (target.y - focusB[1]) * k];
      let dyaw = target.yaw - state.yaw;
      dyaw = ((dyaw + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
      state.yaw += dyaw * k;
      state.range += (cfg.range - state.range) * k;
      state.angle += (cfg.angle - state.angle) * k;
      if (Math.hypot(focusB[0] - anchor[0], focusB[1] - anchor[1]) > 260 && !building) loadBlock(true).catch(error);
      dirty = true;
    }
    return;
  }
  if (embedTween) {
    const { from, to, t0, ms } = embedTween, k = Math.min(1, (performance.now() - t0) / ms);
    const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
    let dyaw = to.yaw - from.yaw;
    dyaw = ((dyaw + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
    focusB = [from.x + (to.x - from.x) * e, from.y + (to.y - from.y) * e];
    state.yaw = from.yaw + dyaw * e;
    state.range = from.range + (to.range - from.range) * e;
    state.angle = from.angle + (to.angle - from.angle) * e;
    if (k >= 1) {
      embedTween = null;
      loadBlock(true).catch(error);
    }
    dirty = true;
  } else if (embedRide && gj?.visible) {
    const lead = gj.lead();
    if (lead) {
      focusB = lead.ahead;
      state.yaw = Math.atan2(lead.ahead[0] - lead.at[0], lead.ahead[1] - lead.at[1]);
      state.range = 175;
      state.angle = 0.1;
      if (Math.hypot(focusB[0] - anchor[0], focusB[1] - anchor[1]) > 300 && !building) loadBlock(true).catch(error);
      dirty = true;
    }
  }
}
function frame() {
  const dt = Math.min(clock.getDelta(), 0.093);
  if (embedPass && gj?.visible) {
    const p = embedPass, k = p.scrub ? p.k : ((performance.now() - p.t0) % (p.ms + 2500)) / p.ms;
    gj.setHero(k <= 1 ? p.from + (p.to - p.from) * k : p.to, p.kind, p.cars, k > 1);
    dirty = true;
  }
  if (embedTween || embedRide || embedFollow || embedChase) embedStep();
  if (placeBusy || $("course").open) { motors.stop(); requestAnimationFrame(frame); return; }
  timeMachine.tick();
  if (drawing?.animate && !reducedMotion.matches && !document.hidden && domeOrbit()) {
    galleryTime += dt;
    drawing.animate(galleryTime, riverNow);
    dirty = true;
  }
  if (cruiser?.group.visible && !localView && !document.hidden) {
    const left = reducedMotion.matches || Math.floor(performance.now() / 520) % 2 === 0;
    if (left !== beaconLeft) {
      beaconLeft = left;
      cruiser.flash(left);
      dirty = true;
    }
  }
  if(localView?.animate(dt))dirty=true;
  guideFrame(dt);
  if ((fall || motion.skid?.delay) && (onFoot() || cycling())) {
    if (fall) held.clear();
  } else if (bikeActive() && !meetup?.waiting) {
    // Pedal along the selected route until the junction. Steering takes over immediately.
    if (pendingTurn && (bikeMouseYaw || bikeInput(held).steer)) clearTurn();
    const s = at(),
      prevYaw = state.yaw,
      [east, north] = terrain.slopeAt(s.x, s.y),
      out = stepBike(bike, {
        held: destinationInput ? bikeKeys(destinationInput, bike.speed) : held,
        grade: east * Math.sin(state.yaw) + north * Math.cos(state.yaw),
        airborne: motion.feet !== null,
        dt,
        yaw: state.yaw,
        x: s.x,
        y: s.y,
        turnDelta: bikeMouseYaw,
        walls: pendingTurn ? null : walls,
      });
    bikeMouseYaw = 0;
    bike = out.state;
    state.yaw = out.yaw;
    if (pendingTurn && out.moved > 1e-5) {
      step(out.moved);
    } else if (out.moved > 1e-5) {
      const next = [out.x, out.y];
      const road = nav.nearest(...next, { dx: Math.sin(state.yaw), dy: Math.cos(state.yaw) });
      if (road.dist <= farthest || road.dist <= nav.nearest(s.x, s.y).dist) {
        clearTurn();
        pos = road;
        foot = next;
        focusB = null;
        closeDetails();
        if (Math.hypot(next[0] - anchor[0], next[1] - anchor[1]) > stride) loadBlock().catch(error);
      } else {
        bike = { ...bike, speed: 0 };
      }
      dirty = true;
    } else if (out.active || Math.abs(out.yaw - prevYaw) > 1e-6) {
      dirty = true;
    }
    if (dirty || out.active) updateBikeUI();
  } else if (!ride && !meetup?.waiting) {
    if (held.has("ArrowLeft")) {
      state.yaw -= 1.25 * dt;
      dirty = true;
    }
    if (held.has("ArrowRight")) {
      state.yaw += 1.25 * dt;
      dirty = true;
    }
    const dir = bearing(held, state.yaw);
    if (onFoot()) controlWalker(destinationInput?.dir ?? dir, dt);
    else if (dir) roam(dir, dt * walkRate(state, 1));
    else if (state.auto) step(dt * walkRate(state, 0));
  }
  // A driver and a passing train share the same simulation step. Other
  // views keep the lower update rate and the existing live polling clock.
  const driver = ride?.wheel && !localView ? { ...at(), dt } : null;
  if (trains?.visible && !localView && (driver || (trainWait += dt) > (ride?.rail ? 1 / 30 : 0.1) || (ride?.rail && !ride.pose))) {
    trainWait = 0;
    const s = at(), target = ride?.rail ? ride.target : null;
    const [x, y] = target && !ride.pose ? target.at : [s.x, s.y];
    const n = trains.update(x, y, target, vehicleColor, driver);
    if (trains.error && !trainFailure) notice("Live trains unavailable. Retrying automatically.");
    trainFailure = !!trains.error;
    expireTransitTip(trains, trains.count);
    if (n || trainCount) dirty = true;
    trainCount = n;
  }
  if (shops && $("shops").checked && !localView && (!state.roof || ride?.pose)) {
    const s = at();
    shops.visible = true;
    if (shops.update(s.x, s.y)) {
      if (!$("detail").hidden) refreshPlaces($("parcel"), shopDate());
      dirty = true;
    }
  }
  if (publicArt && !localView && artShown()) {
    const s = at();
    publicArt.visible = true;
    if (publicArt.update(s.x, s.y)) dirty = true;
  }
  if (gj?.visible && !localView) {
    gj.update(driver);
    dirty = true;
  }
  if (buses?.visible && !localView) {
    const s = at(), target = ride && !ride.car && !ride.rail ? ride.target : null;
    const [x, y] = target && !ride.pose ? target.at : [s.x, s.y];
    const n = buses.update(x, y, target, vehicleColor);
    if (buses.error && !busFailure) notice("Live buses unavailable. Retrying automatically.");
    busFailure = !!buses.error;
    if ($("placeSettings").open) busStatus();
    expireTransitTip(buses, n);
    if (buses.changed) dirty = true;
  }
  steerCar(dt);
  tickCars(dt);
  riders.tick(dt);
  trafficUI.update();
  tickQuad(dt);
  syncBikeLoan();
  if (!ride?.drone || !meetup?.waiting) advanceRide(dt);
  tickParking();
  trafficAudio(dt);
  if (riding() && needsBlock(loadCenter(), anchor, pendingCenter, ridingReach)) loadBlock().catch(error);
  if (bikes?.visible && !localView) {
    const s = at();
    if (bikes.update(s.x, s.y)) {
      dirty = true;
      if (transitTip?.layer === bikes) {
        const { id, x, y } = transitTip, station = bikes.station(id);
        showTrainCard(station ? { station } : null, x, y);
      }
    }
    if (bikes.error && !bikesFailure) notice("Live bike counts unavailable. Retrying automatically.");
    bikesFailure = !!bikes.error;
  }
  vehiclePrompt();
  if (!localView && !state.plain && !utilities.mode && !network.mode && !(trains?.visible && trains.xray) &&
      !document.hidden && !reducedMotion.matches && moveFlags(dt, cam, riverNow, pocket.matches, solids, ground, river)) dirty = true;
  // Keep idle views cheap. Resume with the same stride when returning from
  // a menu, a hidden tab or any of the analytical layers.
  if (!localView && (streetMotion || poolMotion || wildMotion) && !document.hidden && !reducedMotion.matches) {
    // An empty frustum must still advance until the next passer-by arrives.
    const afloat = Math.min(crews?.group.visible ? crews.nearest : Infinity, sails?.group.visible ? sails.nearest : Infinity,
      launches?.group.visible ? launches.nearest : Infinity);
    const interval = afloat < 400 ? 1 / 30 : poolMotion || wildMotion || life?.active || traffic?.group.visible || afloat < Infinity ? 1 / 18 : .4;
    streetTime += dt;
    streetWait += dt;
    if (streetWait >= interval) dirty = true;
    if (dirty) streetWait = 0;
  }
  // Check the sky infrequently when no aircraft is in view. A passing
  // flight must not make a stationary street view render continuously.
  if (!document.hidden && !localView && !reducedMotion.matches) {
    airTime += dt;
    if (flights?.group.visible && (airWait += dt) >= (flights.active ? 1 / 18 : .4)) {
      airWait = 0;
      if (flights.active || flights.inFrame(cam, airTime)) dirty = true;
    }
  }
  moveWalker(dt);
  if (wardrobe && !document.hidden && person?.figure?.rig?.eyes) {
    const blink = reducedMotion.matches ? 0 : blinkAt(motion.time);
    // A stationary view may sleep. Draw the last open frame of a blink.
    if (blink !== wardrobe.blink) {
      wardrobe.blink = blink;
      dirty = true;
    }
  }
  showThumbs();
  checkWater(dt);
  if (meetup?.frame(dt)) dirty = true;
  const weatherFrame = liveLook && animateWeather(dt);
  if (summerBudget && summerBudget.sample(performance.now(), dirty && !document.hidden &&
      !building && !sceneBusy && !localView && !state.plain)) resolution();
  if (dirty) draw();
  else {
    if (pendingHUD) refreshHUD(pendingHUD);
    if (weatherFrame) { if (utilities.mode || network.mode || ride?.subway) draw(); else renderer.render(city, cam); }
  }
  requestAnimationFrame(frame);
}
function closeDetails() {
  if (publicArt?.visible && !$("detail").hidden) dirty = true;
  $("detail").hidden = true;
  if (!chosen && !state.envelope) return;
  if (state.envelope) {
    setEnvelopeMode("");
    envelopeOverlay();
    clearLot().catch(error);
  }
  chosen = null;
  updateLink();
}
function updateLink() {
  if (P[selected]) history.replaceState(null, "", lotLink(selected, P[selected][2], state, chosen, matched) +
    (state.envelope && !state.roof ? "~street" : ""));
  else {
    const link = pointViewLink(location.hash, state);
    if (link) history.replaceState(null, "", link);
  }
}
function changeView(roof) {
  getOut();
  offerCars(false);
  if (ride) trips.stopFollowing();
  if(roof && network?.mode)setNetwork("");
  if (state.roof === roof) return;
  showTrainCard(null);
  state.roof = roof;
  if (focusB === domeStop.focus) {
    if (roof) frameDome(hackMorning() ? "cruiser" : "dome");
    else state.tilt = domeStop.tilt;
  }
  if (roof && document.pointerLockElement) document.exitPointerLock();
  if (roof && $("parcel").querySelector(".storeClock")) closeDetails();
  if (!roof && foot && walls.inside(...foot)) foot = null;
  setWalk(false);
  clearBike();
  $("street").classList.toggle("on", !roof);
  $("roof").classList.toggle("on", roof);
  trees.visible = !roof;
  renderer.shadowMap.needsUpdate = true;
  const [x, y] = blockCenter(at());
  if (Math.hypot(x - anchor[0], y - anchor[1]) > stride) loadBlock(true).catch(error);
  updateLink();
  if (!roof && focusB) {
    const s = at();
    state.yaw = ang(focusB[0] - s.x, focusB[1] - s.y);
  }
  dirty = true;
}
// A street can have many segments. Keep source order for equal-distance matches.
let pathsByName;
function targetPos(x, y, name) {
  const defaultPos = nav.nearest(x, y);
  if (!name) return defaultPos;
  const n = norm(name.replace(/^[0-9.]+[a-zA-Z]?(?:-[0-9]+[a-zA-Z]?)?\s+/, ""));
  if (!n || n === norm(streets.paths[defaultPos.i][0])) return defaultPos;
  if (!pathsByName) {
    pathsByName = new Map();
    streets.paths.forEach(([label], i) => {
      const key = norm(label);
      if (!pathsByName.has(key)) pathsByName.set(key, []);
      pathsByName.get(key).push(i);
    });
  }
  let winner = null;
  for (const i of pathsByName.get(n) || []) {
    const a = streets.paths[i][1];
    let d = 0;
    for (let j = 2; j < a.length; j += 2) {
      let u = a[j - 2] / 10,
        v = a[j - 1] / 10,
        dx = a[j] / 10 - u,
        dy = a[j + 1] / 10 - v,
        ll = dx * dx + dy * dy;
      if (!ll) continue;
      const f = clamp(((x - u) * dx + (y - v) * dy) / ll, 0, 1),
        dist = Math.hypot(x - u - f * dx, y - v - f * dy);
      if (!winner || dist < winner.dist) winner = { i, d: d + f * Math.sqrt(ll), dir: 1, dist };
      d += Math.sqrt(ll);
    }
  }
  return winner && winner.dist < Math.max(250, defaultPos.dist * 2) ? winner : defaultPos;
}
function syncPrecipitation(kind) {
  if (drops && drops.name !== kind) {
    dispose(drops);
    cam.layers.disable(1);
    drops = null;
  }
  if (kind && !drops) {
    drops = precipitation(kind, renderer.getPixelRatio());
    // Keep falling particles out of the pavement mirror.
    drops.layers.set(1);
    cam.layers.enable(1);
    city.add(drops);
  }
}
// Wind and flow on the Charles. The fixed lights use a typical October hour, the
// Time Machine its own month and hour, and Live the weather and the USGS gauge.
let riverNow, riverGauge, riverAsked = 0;
// Crews follow the same clock, running on from the hour of the chosen light.
let launches = null;
let crews = null, sails = null, riverLight, riverHour, riverSeconds = 0, riverSince = 0;
const riverClock = () => riverSeconds + streetTime - riverSince;
function syncRiver() {
  const isLive = state.light === "live";
  animalTime = animalClock(state.light, timedLook ? tripSky ?? timeMachine.instant : isLive ? new Date() : null);
  riverNow = timedLook ? liveRiver(tripSky ?? timeMachine.instant) : isLive ? liveRiver(new Date(), liveLook?.wind, riverGauge) : lookConditions(state.light);
  if (riverLight !== state.light || (timedLook ? Math.abs(riverNow.hour - riverHour) > 0.02 : isLive && Math.abs(riverNow.hour * 3600 - riverClock()) > 90)) {
    riverHour = riverNow.hour;
    riverSeconds = riverHour * 3600;
    riverSince = streetTime;
    airTime = timedLook || isLive ? riverSeconds + new Date(timedLook ? tripSky ?? timeMachine.instant : Date.now()).getUTCSeconds()
      : presetStart(riverHour);
  }
  riverLight = state.light;
  setRiverConditions(riverNow, state.light);
  if (river) river.userData.conditions = describeRiver(riverNow);
  // Ask for the gauge only in Live, near the river, and at most every 30 minutes.
  if (isLive && river?.visible && performance.now() > riverAsked) {
    riverAsked = performance.now() + 30 * 60000;
    gauge().then((reading) => {
      riverGauge = reading;
      if (reading) { syncRiver(); dirty = true; }
    });
  }
}
function applyLighting() {
  syncMusic();
  syncCruiser();
  if (timeMachine?.active || tripSky !== null) {
    timedSky ??= createTimedSky(lighting);
    timedLook = timedSky(tripSky ?? timeMachine.instant, ...blockCenter(at()));
    if (tripSky === null) timeMachine.report(timedLook);
  } else timedLook = null;
  if (timedLook?.nightFactor > 0) {
    updateStars ??= createStarField(skybox, () => dataFile("walk/sky-stars.json.gz"),
      () => { dirty = true; }, () => notice("Stars unavailable. Reopen Time Machine to retry."));
  }
  updateStars?.(timedLook, renderer.getPixelRatio());
  syncRiver();
  renderer.shadowMap.enabled = embedNight
    ? lighting.set("live", false, innerWidth < 700, embedNight)
    : lighting.set(state.light, state.plain, innerWidth < 700, timedLook ?? liveLook);
  if (trees) {
    lighting.tintTrees(trees);
    if (avenue?.brookTrees) lighting.tintTrees(avenue.brookTrees);
    aimSun(...shadowCenter);
  }
  renderer.shadowMap.needsUpdate = true;
  dirty = true;
}
function syncLighting() {
  timeMachine.show(state.light === "time" && tripSky === null && !state.plain && !localView);
  const chip = $("liveWeather");
  chip.hidden = state.light !== "live" || state.plain || !!localView;
  if (chip.hidden) {
    stopWeather?.();
    stopWeather = liveLook = null;
    syncPrecipitation(null);
  } else if (!stopWeather) {
    stopWeather = watchLiveWeather((look, status, source) => {
      liveLook = look;
      syncPrecipitation(look.precipitation);
      if (drops) drops.material.uniforms.wind.value.fromArray(look.wind);
      $("liveConditions").textContent = status;
      chip.title = source ?? "Cambridge solar time";
      applyLighting();
    });
    return;
  }
  if (!localView) applyLighting();
}
function chooseSky(value) {
  tripSky = null; // a sky picked during a commute stays
  lastUI = 0;
  setWalk(false);
  state.light = lightName(value);
  skyMenu.show(state.light);
  history.replaceState(null, "", skyURL(location.href, state.light, timeMachine.instant));
  syncLighting();
}
function aimSky(which) {
  if (!timedLook) return;
  setWalk(false);
  clearBike();
  if (state.roof) changeView(false);
  const { direction, altitude } = timedLook[which];
  state.yaw = Math.atan2(direction.x, -direction.z);
  state.tilt = Math.min(altitude * rad, 1.55);
  dirty = true;
}
function showFinishes() {
  for (const name of ["textures", "grade"]) {
    $(name).checked = state[name];
    $(name).disabled = state.plain;
  }
  canvas.classList.toggle("film", state.grade && !state.plain);
  setWallFinish(mats, state.textures && !state.plain);
  dirty = true;
}
function showMode() {
  showFinishes();
  $("roof").classList.toggle("on", state.roof);
  $("street").classList.toggle("on", !state.roof);
  syncLighting();
  skyMenu?.show(state.light);
  if (state.plain) skyMenu?.close();
  $("lightPicker").hidden = state.plain;
  $("memorial").checked = state.memorial;
  $("memorial").disabled = state.plain;
  $("avenue").checked = state.avenue;
  $("avenue").disabled = state.plain;
  $("districts").checked = state.districts;
  $("districts").disabled = state.plain;
  $("surfaces").checked = state.textured;
  $("surfaces").disabled = state.plain;
  $("activity").disabled = state.plain;
  $("airTraffic").disabled = state.plain;
  $("wildlife").disabled = state.plain;
  $("raw").setAttribute("aria-pressed", String(state.plain));
  $("art").setAttribute("aria-pressed", String(!state.plain));
  $("raw").classList.toggle("on", state.plain);
  $("art").classList.toggle("on", !state.plain);
}
// Stand on the named street, short of the target and on the side that faces it.
function approach(x, y, street) {
  foot = null;
  pos = targetPos(x, y, street);
  const q = at();
  if (q.dx * (y - q.y) - q.dy * (x - q.x) > 0) pos.dir *= -1;
  const pos2 = nav.advance(pos, -Math.min(48, Math.max(18, pos.dist * 0.61)));
  if (nav.sample(pos2).name === q.name) pos = pos2;
}
// Some doors have no lot, such as a park or kiosk in the street. Show the City's point alone.
async function goPoint(x, y, { address = "", building, riverbend = false, stop, transitStop = false, reload = true } = {}) {
  getOut();
  if (!transitStop) trips?.close();
  else {
    riverRoute = null;
    riverDesign = false;
    $("riverStop").value = "";
  }
  if(network?.mode)setNetwork("",false);
  releasePlace(false);
  setWalk(false);
  clearBike();
  clearTurn();
  motion = createMotion();
  yawAhead = 0;
  showTrainCard(null);
  $("detail").hidden = true;
  $("search").value = "";
  $("results").replaceChildren();
  selected = -1;
  chosen = null;
  leaveLot();
  const target = (focusB = stop ? stop.focus ?? districtFocus(stop, byRow.get(stop.row)) : [x, y]);
  if (stop) {
    state.yaw = stop.yaw;
    state.tilt = stop.tilt;
    state.range = 220;
    pos = nav.nearest(x, y, { dx: Math.sin(stop.yaw), dy: Math.cos(stop.yaw) });
    foot = walls.inside(x, y) ? null : [x, y];
    if (stop === domeStop && state.roof) {
      exhibit = linkedHack(location.hash);
      const view = location.hash.split("~").find(key => ["cruiser", "wide", "court"].includes(key));
      const initial = exhibit || (state.light === "time" && showsCruiser(timeMachine.instant)) ? "cruiser" : "dome";
      frameDome(view === "wide" ? "dome" : view ?? initial);
    }
  } else {
    approach(x, y, transitStop ? "" : splitAddress(address).street);
    const s = at();
    state.yaw = ang(x - s.x, y - s.y);
    const height = (building && byId.get(building)?.[1]) || 0,
      rise = terrain.elevationAt(x, y) - terrain.elevationAt(s.x, s.y);
    state.tilt = clamp(Math.atan2(height * 0.42 - 5 + rise, Math.hypot(x - s.x, y - s.y)), 0.04, 0.42);
    state.range = 155;
  }
  const point = "point=" + Math.round(x) + "," + Math.round(y);
  $("atlas").href = atlasLink("#" + point);
  if (riverbend) {
    foot = [x, y];
    state.yaw = -0.74;
    state.tilt = 0;
  }
  showMode();
  if (stop === domeStop && timeMachine.active) timeMachine.collapse();
  if (!riverbend && !stop) history.replaceState(null, "", viewLink(point, state));
  await loadBlock(reload);
  if (focusB !== target || !trees) return;
  trees.visible = !state.roof;
  if (!riverbend && !stop && !transitStop) {
    const named = !address && bridgeAt([x, y]);
    notice(named ? named.title + " · " + named.hint : (address || "Map location") + " · City map point, no lot", 2300);
  }
  dirty = true;
}
async function jump(i, initial = false, targetRow, address) {
  getOut();
  trips?.close();
  if(network?.mode)setNetwork("",false);
  releasePlace(false);
  setWalk(false);
  clearBike();
  clearTurn();
  motion = createMotion();
  yawAhead = 0;
  showTrainCard(null);
  $("detail").hidden = true;
  $("search").value = "";
  $("results").replaceChildren();
  const p = P[i];
  selected = i;
  chosen = null;
  envelopeOverlay();
  cleared = -1;
  matched = targetRow || null;
  let x = p[3],
    y = p[4];
  const target = targetRow || p.main;
  if (target) {
    x = (target.box[0] + target.box[2]) / 2;
    y = (target.box[1] + target.box[3]) / 2;
  }
  focusB = [x, y];
  foot = null;
  // Only a direct link to a drawn exterior needs this sight line.
  // Searches still approach from the named street. Keep the lot's
  // original focus for roof mode and the existing Geometry camera.
  const direct = initial && targetRow && !address && !state.envelope && !state.roof && !state.plain && state.districts;
  // The street can face a different building on a shared lot. Pick the
  // driveway from the ID-checked index and mapped paving, even if the
  // shape tile is still in flight. Drawing still requires the loaded mesh.
  const house = direct && terrain.enabled && houseLook(targetRow);
  const driveway = house && houseCourt(targetRow, streets);
  const exterior = direct && !driveway && !hasHouse(targetRow) && districtStudy(targetRow);
  const view = (house && houseStreetView(targetRow, streets)) || exterior?.streetView;
  const court = driveway || (terrain.enabled && exterior?.courtView);
  const street = view && nav.nearest(view[0], view[1], {
    dx: view[2] - view[0], dy: view[3] - view[1], maxDist: 4,
  });
  let aimHeight;
  if (i === home) {
    pos = nav.advance(nav.nearest(5855, -2447, { dx: 1, dy: 1 }), -30);
    x = 5899;
    y = -2469;
  } else if (isFoundry(target) && !state.roof) {
    // Look between the street trees. Allow more room for the sign in portrait.
    [x, y] = foundryDoor;
    const portrait = innerWidth < innerHeight;
    pos = targetPos(x - (portrait ? 32.5 : 27), y - 32, "Rogers St");
    if (portrait) x -= 4;
  } else if (street) {
    pos = street;
    x = view[2];
    y = view[3];
    aimHeight = house && walker.view === "first" && Number.isFinite(view[5]) ? view[5] : view[4];
  } else if (court && !walls.inside(court[0], court[1])) {
    // Some doors face a parking court well back from the road.
    // At Pemberton the nearest point would lead back through a house.
    x = court[2];
    y = court[3];
    const [sx, sy] = driveway ? court.slice(4) : court;
    pos = nav.nearest(sx, sy, { dx: x - court[0], dy: y - court[1] });
    foot = courtFoot(court);
    aimHeight = exterior?.courtHeight;
  } else {
    // A corner lot can have doors on two streets. Face the one that was searched.
    approach(x, y, address ? splitAddress(address).street : p[0]);
  }
  const s = at();
  state.yaw = ang(x - s.x, y - s.y);
  if (i === home) state.yaw -= innerWidth < 640 ? 0.35 : 0.48;
  const dist = Math.hypot(x - s.x, y - s.y);
  const base = target ? buildingSite(target, terrain, streets).base : terrain.elevationAt(x, y),
    rise = base - terrain.elevationAt(s.x, s.y);
  state.tilt = clamp(Math.atan2((target?.[1] || 30) * 0.42 - 5 + rise, dist), 0.04, 0.42);
  // A low booth or a doorway under a tree can sit below the usual
  // skyline framing. Aim in feet above the site base.
  if (Number.isFinite(aimHeight)) state.tilt = clamp(Math.atan2(aimHeight + rise - WALK_EYE_HEIGHT, dist), -0.42, 0.42);
  if (isFoundry(target) && !state.roof) state.tilt = Math.atan2(14, dist);
  if (i === home && state.light === "rain" && !state.plain && !state.roof) {
    // Frame the pavement as well as the roofs in the evening opening view.
    state.yaw -= innerWidth < 640 ? 0.42 : 0.14;
    state.tilt = 0.102;
  }
  state.range = clamp(Math.max(p.box[2] - p.box[0], p.box[3] - p.box[1]) * 1.33, 155, 425);
  if (state.roof && state.plain && i === home) {
    // Align the first rooftop view with the north-up parcel previews.
    state.angle = 64 * rad;
    state.range = 220;
    state.yaw = 0;
    focusB = [p[3], p[4]];
  }
  if (state.roof && target?.[4] === 8639 && !state.plain) {
    state.yaw = 0.322;
    state.angle = 17 * rad;
    state.range = 159;
    focusB = [-3889, -406];
  }
  if (state.roof && target && !state.plain && landmarkFor(target)) {
    const yard = target[4] === 7428;
    state.yaw = yard ? -2.65 : 2.63;
    state.angle = (yard ? 32 : 40) * rad;
    state.range = yard ? 375 : 447;
  }
  if (dist > 470) {
    state.roof = true;
    updateBikeUI();
    focusB = [p[3], p[4]];
    notice("Large site. The closest mapped street may be outside this view.");
  }
  if (initial && bikeActive() && !location.hash) turnToPath();
  if (state.envelope) frameEnvelope(p);
  $("atlas").href = atlasLink("#" + p[2]);
  showMode();
  if (!initial) updateLink();
  // An address can name the rear house on a shared permit lot. Walking
  // clears this focus and another selection replaces it, even on this lot.
  const searched = address && onLot(targetRow, i) ? targetRow : null;
  const arrivalFocus = focusB;
  await loadBlock(true);
  if (selected !== i || !trees) return;
  trees.visible = !state.roof;
  if (!initial && dist <= 470)
    notice((address || p[0] || p[1]) + " · " + (state.roof ? "Roof view" : "From " + s.name), 2300);
  if (!p.main && (!initial || state.envelope)) describeLot(i);
  else if (!initial && state.envelope) describe(target);
  // A row link opens its own card after jump returns. A cached permit
  // must not select the main building and rewrite that link first.
  if (!initial || !targetRow) loadPermits().then((all) => {
    if (selected !== i || matched !== (targetRow || null) || localView || !$("detail").hidden ||
        (searched && focusB !== arrivalFocus) || !permitsFor(all, p[2]).length) return;
    if (searched) describe(searched);
    else if (p.main?.[5][0]?.[0] === i) describe(p.main);
    else describeLot(i);
    $("detail").classList.add("arrival");
  }, (e) => console.warn("Building permits unavailable", e));
  dirty = true;
}
// Every selection gets its own destination node. A slow fetch for a previous
// building cannot overwrite the current card, including after loading a block.
// A parcel address can describe a different entrance. Match both footprint
// identifiers before naming an interior in the illustrated view.
const mitEntrances = new Map([
  [17053, {id:"668-31", title:"MIT Building 31 · Sloan Laboratories", label:"the level 3 bridge", stop:"?stop=u31",
    source:"https://capitalprojects.mit.edu/projects/aeroastro-and-meche-building-31"}],
  [17906, {id:"667-3", title:"MIT Building 45 · College of Computing", label:"the oak lobby", stop:"?stop=computing",
    source:"https://computing.mit.edu/about/mit-stephen-a-schwarzman-college-of-computing-building/"}],
  [14074, {id:"667-2", title:"MIT Building 46 · Brain and Cognitive Sciences", label:"the atrium", stop:"?stop=atrium",
    source:"https://capitalprojects.mit.edu/projects/bcs-complex-building-46"}],
  [3970, {id:"668-50", title:"MIT Building 50 · Walker Memorial", label:"Morss Hall", stop:"?stop=morss",
    source:"https://listart.mit.edu/art-artists/walker-memorial-mural-1923-30"}],
  [16938, {id:"668-57", title:"MIT Building 57 · Alumni Pool and Wang Fitness Center", label:"Alumni Pool", stop:"?stop=pool",
    source:"https://daper.mit.edu/location/alumni-pool-and-wang-fitness-center/"}],
  [3795, {id:"708-13", title:"MIT Kresge Auditorium · W16", label:"Kresge Auditorium", stop:"?stop=kresge",
    source:"https://capitalprojects.mit.edu/projects/kresge-building-w16"}],
  [17981, {id:"708-3", title:"MIT Linde Music Building · W18", label:"Thomas Tull Concert Hall", stop:"?stop=music",
    source:"https://campusplanning.mit.edu/highlights-and-initiatives/seen-and-heard-the-new-edward-and-joyce-linde-music-building/"}],
  [3922, {id:"708-18", sheet:true, title:"MIT Stratton Student Center · W20", label:"Student Center", stop:"?study=W20",
    source:"https://web.mit.edu/origamit/www/assets/legacy/convention/conv25/conv_25_map.pdf"}],
  [4006, {id:"708-20", sheet:true, title:"MIT Zesiger Center · W35", label:"Zesiger Center", stop:"?study=W35",
    source:"https://news.mit.edu/2002/zesiger-pool-1009"}],
  [3798, {id:"708-12", title:"MIT Chapel · W15", label:"MIT Chapel", stop:"?stop=chapel",
    source:"https://capitalprojects.mit.edu/projects/mit-chapel-building-w15"}],
  [17064, {id:"668-7", title:"MIT Building 7 · Rogers", label:"Lobby 7", stop:"",
    source:"https://news.mit.edu/2002/lobby7-0109"}],
  [17173, {id:"668-10", title:"MIT Building 10 · Maclaurin", label:"Memorial Lobby", stop:"?stop=m10",
    source:"https://calendar.mit.edu/memorial_lobby"}]
]);
function mitEntrance(b) {
  const entry = mitEntrances.get(b[4]);
  return b[2] === "BLDG" && entry?.id === b[0] ? entry : null;
}
async function reportEvidence(panel, b, p) {
  const [{ events, profiles, unavailable }] = await Promise.all([recordsFor(b, p),
    packs.sources.load().catch((e) => console.warn("Photo sources unavailable", e))]);
  if (!panel.isConnected || chosen !== b) return;
  const append = (tag, text) => {
    const el = document.createElement(tag);
    el.textContent = text;
    panel.append(el);
    return el;
  };
  panel.replaceChildren();
  for (const e of [...events, ...profiles]) {
    const label = e.roll ? "Assessment · " + e.roll + " roll" : e.kind + " · " + e.event_date;
    append("strong", label);
    append("p", e.description);
    append("small", e.qualification);
    const source = append("a", e.publisher + " ↗");
    source.href = e.source;
    source.target = "_blank";
    source.rel = "noopener noreferrer";
    source.title = "Source checked " + e.checked;
  }
  if (unavailable.length) append("small", "Unavailable here · " + unavailable.join(" and "));
  if (!state.plain && hasHouse(b, solids)) {
    const link = append("a", "Model sources and checks ↗");
    link.href = "https://github.com/burhanazeem/open-cambridge/blob/main/building-models/specs/" + b[4] + ".json";
    link.target = "_blank";
    link.rel = "noopener noreferrer";
  }
  const section = !state.plain && district?.affected.get(b[4])?.shopSources;
  if (section) {
    const link = append("a", "Exterior sources · row " + b[4] + " ↗");
    link.href = "https://github.com/burhanazeem/open-cambridge/blob/main/walk/SHOPFRONTS.md#" + section;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
  }
  const drawing = !state.plain && solids?.userData.housingDetails?.get(b[4]);
  if (drawing?.source) {
    append("small", drawing.source.note);
    const link = append("a", drawing.source.label + " ↗");
    link.href = drawing.source.url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
  }
  if (drawing?.lower) {
    const link = append("a", "USGS 2021 laser survey ↗");
    link.href = "https://s3-us-west-2.amazonaws.com/usgs-lidar-public/MA_CentralEastern_1_2021/ept.json";
    link.target = "_blank";
    link.rel = "noopener noreferrer";
  }
  if (drawing?.roof?.banks > drawing?.roof?.recent) {
    const link = append("a", "City solar outlines ↗");
    link.href = "https://www.cambridgema.gov/gis/gisdatadictionary/basemap/basemap_rooftopsolarpanels";
    link.target = "_blank";
    link.rel = "noopener noreferrer";
  }
  if (drawing?.roof?.recent || drawing?.roof?.lights || drawing?.aerial) {
    const link = append("a", "City aerial survey ↗");
    link.href = "https://gisserver.cambridgema.gov/arcgis/rest/services/Images/Cambridge_2026/MapServer";
    link.target = "_blank";
    link.rel = "noopener noreferrer";
  }
  if (!state.plain && b.business?.peak) {
    for (const [label,url] of projectSources(b[4])) {
      const source = append("a", label + " ↗");
      source.href = url;
      source.target = "_blank";
      source.rel = "noopener noreferrer";
    }
  }
  const entrance = !state.plain && mitEntrance(b);
  if (entrance) {
    const source = append("a", "MIT · " + entrance.label + " ↗");
    source.href = entrance.source;
    source.target = "_blank";
    source.rel = "noopener noreferrer";
  }
  const campus = !state.plain && landmarkFor(b);
  if (!state.plain && isFoundry(b) && hasModel(foundryRow)) {
    const photo = append("a", "Foundry facade · City photo ↗");
    photo.href = foundryPhoto;
    photo.target = "_blank";
    photo.rel = "noopener noreferrer";
  }
  if (campus) {
    const source = append("a", campus.id === "668-32" ? "MIT Capital Projects ↗" : "Harvard University Archives ↗");
    source.href = campus.id === "668-32" ? "https://capitalprojects.mit.edu/node/34"
      : "https://hollisarchives.lib.harvard.edu/catalog/hua22016";
    source.target = "_blank";
    source.rel = "noopener noreferrer";
  }
  const reference = !state.plain && exteriorSource(b[4], district?.affected.get(b[4]));
  if (reference) {
    const link = append("a", reference.label + " ↗");
    link.href = reference.url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
  }
  appendPhotos(panel,b);
  for (const photo of photoLinks(b)) {
    const link = append("a", photo.name + " ↗");
    link.href = photo.url;
    link.title = photo.description;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
  }
  if (!panel.childElementCount && !b[9]?.source) {
    append("small", "This footprint still needs a building-specific source.");
  }
  const review = append("a", "Check this building →");
  review.href = "verify/?q=%23" + b[4];
  review.className = "reviewRow";
}
function buildingAddress(b, parcel) {
  return districtStudy(b)?.address || (!state.plain && houseAddress(b, parcel));
}

let doors = new Map();
function showAddresses() {
  const el = $("lotAddresses"), p = P[chosen?.[5][0]?.[0]];
  if (el && p) {
    const door = buildingAddress(chosen, p) || p[0];
    el.innerHTML = buildingAddressList(doors.get(p[2]), door, clean);
  }
}
function describe(b) {
  trips?.close();
  const changedBuilding = chosen !== b;
  if (changedBuilding) $("detail").classList.remove("arrival");
  chosen = b;
  setWalk(false);
  const p = P[b[5][0]?.[0]],
    // A park parcel can hold several buildings, each with its own door number.
    door = buildingAddress(b, p),
    site = door || p?.[0] || "Structure " + b[0],
    model = b[6],
    material = b[7];
  const pilot = ids.has(b[0]),
    matched = !!model && hasModel(b[4]);
  const line = (a, v) => "<dt>" + a + "</dt><dd>" + clean(v) + "</dd>";
  const landmark = !state.plain && landmarkFor(b);
  const entrance = !state.plain && mitEntrance(b);
  const foundry = !state.plain && isFoundry(b) && matched;
  const redrawn = !state.plain && !avenue?.affected.has(b[4]) && squareBuilding(b);
  const facade = !state.plain && avenue?.affected.get(b[4]);
  const exterior = !state.plain && district?.affected.get(b[4]);
  const mit = !state.plain && solids?.userData.mitBuildings?.has(b) && (eastBuilding(b) || westBuilding(b));
  const notes = mit ? "MIT illustration · Approximate height " + fmt(mit[1]) +
    " ft. Finishes and landscaping are illustrative. Choose Geometry for the city record."
    : exterior ? clean(exterior.name) + " · Illustrated façade. Windows, finishes and entrances are approximate. " +
    (exterior.exteriorNote ? exterior.exteriorNote + " " : "") +
    (exterior.height ? "Illustrated height " + fmt(exterior.height) + " ft" +
      (exterior.peak ? " at base, with an upper volume at " + fmt(exterior.peak) + " ft" : "") + ". " : "") +
    (exterior.fittedFallback && exterior.peak
      ? "The illustrated wing rises to about " + fmt(exterior.peak) +
        " ft using 2021 laser measurements. No City model is matched here. " : "") +
    (exterior.sourcePeak != null && exterior.peak
      ? exterior.shapeNote
        ? "The illustrated peak is " + fmt(exterior.peak) + " ft above grade. "
        : "An illustrated upper volume reaches " + fmt(exterior.peak) +
          " ft above grade. The City model shows an earlier construction stage. " : "") +
    (exterior.shapeNote ? clean(exterior.shapeNote) + " " : "") +
    (exterior.terrace ? "Entrance terrace and stair levels are illustrated. " : "") +
    (exterior.supported ? "The deck keeps its clearance above the City model’s ground level. " : "") +
    (exterior.soffit ? "Illustrated underside " + fmt(exterior.soffit) + " ft above grade. " : "") +
    "Choose Geometry to see the source shape."
    : facade ? (b[2] === "OUTBLDG" ? "The kiosk finish is illustrative. " :
    "Mass Ave illustration. Shop names span different dates. Signs, windows and interiors are approximate. ") +
    (facade.estimate ? "Illustrated height " + fmt(facade.estimate) + " ft. " : "") +
    "Choose Geometry to see the source shape."
    : bankRows?.has(b[4]) ? "Memorial Drive illustration. Façades are approximate. Some roofs use earlier city models. Choose Geometry for the source shape."
    : foundry ? "Illustrated Rogers Street entrance. Choose Geometry for the 2018 city model."
    : landmark ? "Illustrative architecture. Choose Geometry for the city model."
    : redrawn ? redrawn.note + " Choose Geometry for the city model." : pilot
    ? "Custom facade study from Walk Cambridge. Check Geometry for the city record."
    : matched
      ? ""
      : "A registered city mesh is unavailable here.";
  let html =
    "<h2>" +
    clean(!state.plain && b[4] === 17977 && b.business?.peak ? "585 Kendall Street" : foundry ? "The Foundry · " + site : landmark ? landmark.title : entrance ? entrance.title : mit ? mit[4] : redrawn ? redrawn.name || site : site) +
    "</h2>" +
    (redrawn ? '<p class="campusLinks"><a href="' + clean(redrawn.source) + '" target="_blank" rel="noopener">See the drawings and photos ↗</a></p>' : "") +
    (entrance ? '<p class="campusLinks"><a href="campus/inside.html' + entrance.stop + '">' +
      (entrance.sheet ? 'View ' + entrance.label + ' drawing' : 'Enter ' + entrance.label) + ' →</a></p>' : "") +
    (landmark ? '<p class="campusLinks"><a href="' + landmark.url + '">Explore ' + landmark.place +
      ' in 3D →</a>' + (landmark.id === "668-32" ?
      ' <a href="campus/inside.html?stop=m32">Enter Stata →</a> <a href="campus/?site=mit&view=tunnels">See the tunnels →</a>' : '') + '</p>' : "") +
    '<div id="lotAddresses"></div>' +
    (p ? '<div id="permits"></div>' : "") +
    (p ? '<div id="envelope"></div>' : "") +
    (b[2] === "BLDG" ? '<div id="walkEvidence" aria-live="polite"></div>' : "") +
    "<dl>" +
    (landmark || entrance || mit || (!state.plain && b[4] === 17977 && b.business?.peak) ? line("Parcel address",site) : door && p?.[0] ? line("Parcel address",p[0]) : "") +
    line("Building ID", b[0] || "Unknown");
  if (p)
    html +=
      line("Map-lot", p[1]) +
      line("Land area", p[5] ? fmt(p[5]) + " ft²" : "Unknown") +
      line("Base districts", p[6] || "None");
  html += line("Footprint peak", b[1] ? fmt(b[1]) + " ft" : "Unknown");
  if (matched)
    html +=
      line("City model date", model[0] || "Unknown") +
      line("Matched by", model[2].toLowerCase().includes("id") ? "ID and shape" : "Shape only") +
      line("Model peak", fmt(model[4]) + " ft") +
      line("Shape overlap", fmt(model[1]) + "%");
  if (material?.[0]) html += line("Wall type hint", material[0]);
  if (material?.[3]) html += line("Assessor year built", String(material[3]));
  if (material?.[1]) html += line("Assessor style", material[1]);
  if (material?.[2]) html += line("Reported stories", material[2]);
  if (b[8]?.[0] || b[8]?.[1]) html += line("Roof record", b[8].slice(0, 2).filter(Boolean).join(" · "));
  const extras = b.entryFeatures;
  if (extras)
    html += line(
      "Mapped nearby",
      ["porches", "steps", "decks"]
        .filter((k) => extras[k]?.length)
        .map((k) => (k === "porches" ? "porch" : k))
        .join(", "),
    );
  if (!state.plain && !pilot && b.windows) {
    const source = solids?.userData.housingDetails?.get(b[4])?.source;
    html += line("Window layout", source ? "Photo-guided front" : "Illustrative");
  }
  if (!state.plain && solids?.userData.weathered?.has(b[4])) html += line("Weathering", "Illustrated");
  if (b[9]?.completed) html += line("Project completion", String(b[9].completed));
  if (b[9]?.reviewed) html += line("Source checked", b[9].reviewed);
  if (b[9]?.name) html += line("Building", b[9].name);
  if (b[9]?.feature) html += line("Exterior record", b[9].feature);

  const flags = [];
  const display = solids?.userData.heightAdjustments?.get(b[4]);
  if (display?.drop)
    flags.push("The viewer lowers this model by " + fmt(display.drop) +
      " ft to sit on level ground. The displayed peak is " + fmt(display.peak) + " ft.");
  else if (display?.commercial)
    flags.push(b[4] === 17977
      ? "The developer describes 585 Kendall as 250 ft tall. The illustrated setbacks are estimates."
      : b[4] === 17973 ? "The 250 ft illustration uses the planned height and 16 reported floors."
      : "The estimated 60 ft peak uses four reported floors at 15 ft per floor.");
  else if (display?.housing)
    flags.push("Height unknown. The illustration estimates " + fmt(display.peak) +
      " ft from the recorded floor count.");
  else if (display?.inferred)
    flags.push("Height unknown. The illustration estimates " + fmt(display.peak) +
      " ft from the median of nine similar City buildings.");
  else if (display)
    flags.push("Height unknown. The " + display.peak.toFixed(2) + " ft thickness only marks the footprint.");
  const work = solids?.userData.commercialDetails?.get(b[4]);
  if (work && !state.plain) {
    flags.push("Commercial details are illustrative. FY2027 parcel use does not establish current tenants.");
    if (work.equipment)
      flags.push("Equipment follows 2018 City rooftop outlines. Heights and finishes are approximate.");
  }
  if (!state.plain && hasHouse(b, solids)) flags.push(modelNote(b, hasOpenings(b, solids)));
  const joinery = solids?.userData.housingDetails?.get(b[4]);
  // An outbuilding can have its own drawing without any of the
  // assessment history or photos attached to the main house.
  const detached = !state.plain && b[2] === "OUTBLDG" && joinery?.source;
  if (joinery && !state.plain) {
    if (detached) flags.push(clean(detached.note));
    if (joinery.pitch) flags.push("The illustrated " + joinery.pitch +
      " roof follows the assessor category. Its slopes and orientation are estimates.");
    if (joinery.wing) flags.push("Exterior details are illustrative. This secondary structure has no separate dwelling or entrance assigned here.");
    else if (!joinery.source) flags.push("Windows, woodwork and exterior colors are illustrative. Parcel use may cover multiple buildings.");
    if (joinery.lower) flags.push("The illustration lowers the upper roof by " +
      joinery.lower.toFixed(1) + " ft to fit the 2021 laser survey. Geometry keeps the City roof.");
    if (joinery.aerial) flags.push("Roof colors are estimated from City aerial photographs.");
    if (joinery.roof?.recent) flags.push("Solar rows follow the 2026 City aerial. Mounts and panel divisions are estimates.");
    if (joinery.roof?.lights) flags.push("Roof lights follow the 2023 and 2026 City aerials. Their profiles are estimated.");
    if (joinery.roof?.banks > joinery.roof?.recent) flags.push("Solar panels follow 2018 City outlines. Mounts and panel divisions are estimates.");
    if (joinery.roof?.stacks) flags.push("Raised roof details follow 2021 laser returns. Their function is unknown.");
  }
  if (p && b[5][0][1] < 90)
    flags.push("Showing the largest parcel overlap (" + fmt(b[5][0][1]) + "%).");
  if (matched && b[1] && Math.abs(b[1] - model[4]) >= 5)
    flags.push("The two peak estimates differ by " + fmt(Math.abs(b[1] - model[4])) + " ft.");
  if (
    matched &&
    Math.max(Number(material?.[3] || 0), b[9]?.completed || 0) > Number(model[0]?.slice(0, 4))
  )
    flags.push("The building record is newer than this 3D model.");
  html +=
    "</dl>" +
    (flags.length ? '<p class="caution">' + flags.join(" ") + "</p>" : "") +
    (notes ? "<p><small>" + notes + "</small></p>" : "") +
    (!state.plain && solids?.userData.illustratedBins?.has(b[4]) ? "<p><small>Household bins are illustrations.</small></p>" : "") +
    (!state.plain && solids?.userData.windowUnits?.rows.has(b[4]) ? "<p><small>The summer window air conditioner is an illustration.</small></p>" : "") +
    '<div id="refs">';
  if (detached)
    html += '<a href="' + clean(detached.url) + '" target="_blank" rel="noopener">' +
      clean(detached.label) + ' ↗</a>';
  if (/^https:\/\/[^\s"<>]+$/.test(b[9]?.source || ""))
    html +=
      '<a href="' + clean(b[9].source) + '" target="_blank" rel="noopener">Exterior source ↗</a>';
  if (p) {
    html += '<a href="' + atlasLink("#" + p[2]) + '">Parcel details →</a>';
    $("atlas").href = atlasLink("#" + p[2]);
    html +=
      '<a href="baseline.html#lot=' +
      encodeURIComponent(p[2]) +
      "&amp;row=" +
      b[4] +
      '&amp;dates=1">Check dates ↗</a>';
    selected = b[5][0][0];
    updateLink();
  } else {
    selected = -1;
    $("atlas").href = atlasLink();
  }
  html +=
    '<a href="https://www.cambridgema.gov/gis/3d/3ddata" target="_blank" rel="noopener">City GIS ↗</a></div>';
  $("parcel").innerHTML = html;
  showAddresses();
  showPermits();
  $("detail").hidden = false;
  if (changedBuilding) $("detail").scrollTop = 0;
  if ($("walkEvidence")) reportEvidence($("walkEvidence"), b, p);
  if (p && state.envelope) {
    if (changedBuilding) frameEnvelope(p);
  } else focusB = [(b.box[0] + b.box[2]) / 2, (b.box[1] + b.box[3]) / 2];
  showEnvelope().catch(error);
  dirty = true;
}
// A lot with no primary building can still be selected from the ground, and may have permits to read.
function describeLot(i) {
  trips?.close();
  const p = P[i];
  chosen = null;
  selected = i;
  $("detail").classList.remove("arrival");
  setWalk(false);
  $("parcel").innerHTML = "<h2>" + clean(p[0] || "Lot " + p[1]) + '</h2><div id="permits"></div><div id="envelope"></div><dl><dt>Map–lot</dt><dd>' +
    clean(p[1]) + "</dd><dt>Land area</dt><dd>" + (p[5] ? fmt(p[5]) + " ft²" : "Unknown") + "</dd><dt>Base districts</dt><dd>" +
    clean(p[6] || "None") + '</dd></dl>' + (p.main ? "" : "<p><small>No building is assigned to this lot in the map.</small></p>") +
    '<div id="refs"><a href="' + atlasLink("#" + p[2]) + '">Parcel details →</a></div>';
  showPermits();
  $("detail").hidden = false;
  $("detail").scrollTop = 0;
  $("atlas").href = atlasLink("#" + p[2]);
  if (state.envelope) frameEnvelope(p);
  else focusB = [(p.box[0] + p.box[2]) / 2, (p.box[1] + p.box[3]) / 2];
  updateLink();
  showEnvelope().catch(error);
  dirty = true;
}
function pick(x, y) {
  if (domeOrbit()) return;
  if(localView){
    notice("Choose City streets to select buildings and inspect parcels.",2100);
    return;
  }
  if(utilities.pick(ray,x,y,cam))return;
  ray.setFromCamera(new T.Vector2((2 * x) / innerWidth - 1, 1 - (2 * y) / innerHeight), cam);
  if(network.pick(ray))return;
  const wall = envelope && state.envelope === "allowed" ? ray.intersectObject(envelope, true)[0]?.distance : undefined;
  const walls = ray.intersectObject(solids, true);
  if (dailyPanel && !ride && !state.roof && !state.plain && !utilities.mode && !network.mode) {
    const neighbor = life?.pick(ray, Math.min(wall ?? Infinity, walls[0]?.distance ?? Infinity));
    if (neighbor) return showDaily(neighbor);
  }
  if (!state.roof && !network.mode && !utilities.mode && inventory) {
    const record = treeHit(ray, trees, Math.min(wall ?? Infinity, walls[0]?.distance ?? Infinity));
    if (record !== undefined) {
      showTreeCard(treeCard(inventory, record, treeShape(record)?.row), x, y);
      return;
    }
  }
  for (let hit of walls) {
    if (hit.distance > wall) return;
    const d = hit.object.userData;
    if (d.permitLot >= 0) return P[d.permitLot].main ? describe(P[d.permitLot].main) : describeLot(d.permitLot);
    const b = d.bldgID
        ? byId.get(d.bldgID)
        : byRow.get(d.landmarkRow ?? d.instances?.[hit.instanceId] ?? d.rows?.[hit.faceIndex]);
    if (b) {
      describe(b);
      return;
    }
  }
  if (wall !== undefined) return;
  const hit = state.roof && (terrain.enabled ? ray.intersectObjects(ground.children, false)[0]?.point
    : ray.ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0)), new T.Vector3()));
  const lot = hit ? P.findIndex((p) => covers(p, hit.x * 10, -hit.z * 10)) : -1;
  if (lot >= 0) return P[lot].main ? describe(P[lot].main) : describeLot(lot);
  closeDetails();
}
function controls(locate) {
  const screenshot = screenshotMode($);
  const tripKeys = ["departures", "trip", "vehicle", "route", "tripColors"];
  let restoring = false;
  trips = createTrips({
    mode: "walk", onFollow: followRide, onLeave: leaveRide,
    onLocate(stop) {
      if (!stop.point || placeBusy) return;
      if (utilities.mode) setUnderground("");
      goPoint(...stop.point, { transitStop: true }).catch(error);
    },
    onColors(fn) { vehicleColor = fn; dirty = true; },
    onChange() {
      if (restoring) return;
      const url = new URL(location.href);
      for (const key of tripKeys) url.searchParams.delete(key);
      trips.writeParams(url.searchParams);
      if (url.href !== location.href) history.replaceState(null, "", url);
      dirty = true;
    },
  });
  // Folding the panel can move the camera even when the vehicle is stationary.
  new ResizeObserver(() => { if (ride) dirty = true; }).observe($("tripPanel"));
  $("subwayOpen").onclick = $("subwaySchedule").onclick = e => { e.preventDefault(); openSubway(); };
  $("subwayClose").onclick = () => $("subwayDialog").close();
  $("subwayDialog").onclose = () => {
    const url = new URL(location.href);
    if (url.searchParams.has("subway")) {
      url.searchParams.delete("subway");
      history.replaceState(null, "", url);
    }
  };
  $("subwayPrompt").onclick = () => openSubway($("subwayPrompt").dataset.station);
  $("subwayFollow").onclick = () => subwayView(false);
  $("subwayWindow").onclick = () => subwayView(true);
  $("subwaySkip").onclick = subwaySkip;
  $("subwaySpeed").onchange = e => subwaySpeed(Number(e.target.value));
  $("subwayGetOff").onclick = subwayExit;
  $("subwayCancel").onclick = () => leaveSubway(false);
  $("departures").onclick = () => {
    $("placeSettings").open = false;
    $("placeSettings").querySelector("summary").focus();
    closeDetails();
    trips.open();
  };
  // Discrete actions should refresh on their first draw, even during motion.
  const immediate = () => { lastUI = 0; };
  addEventListener("click", immediate, true);
  addEventListener("change", immediate, true);
  placeAddressTip();
  const q = $("search"),
    list = $("results");
  // A saved sky angle belongs to the copied location. A new tour stop has
  // its own camera, while Back should still restore the original sky view.
  function visitStop(link) {
    const url = new URL(location.href);
    if (!trips.visible && !url.searchParams.has("skyView")) {
      if (url.hash === link) locate().catch(error);
      else location.hash = link;
      return;
    }
    // Keep the whole board or ride in the previous entry for Back.
    for (const key of tripKeys) url.searchParams.delete(key);
    url.searchParams.delete("skyView");
    url.hash = link;
    history.pushState(null, "", url);
    visit(url.searchParams);
  }
  const wildlifeMenu = $("wildlifeStops");
  for (const stop of wildlifeStops) wildlifeMenu.add(new Option(stop.name, stop.id));
  wildlifeMenu.onchange = () => {
    const id = wildlifeMenu.value;
    wildlifeMenu.value = "";
    $("views").open = false;
    $("wildlife").checked = true;
    $("views").querySelector("summary").focus();
    if (id === "rat") chooseSky("blueHourEmber");
    else if (animalTime && (animalTime.hour < 7 || animalTime.hour >= 16)) chooseSky("day");
    visitStop("#wildlife=" + id);
  };
  const tour = $("districtStops");
  for (const stop of districtStops) tour.add(new Option(stop.name, stop.id));
  tour.onchange = () => {
    const stop = districtStop(tour.value);
    tour.value = "";
    $("views").open = false;
    $("views").querySelector("summary").focus();
    if (!stop) return;
    visitStop("#district=" + stop.id);
  };
  const stops = $("avenueStops");
  for (const [id, title] of avenueStops) stops.add(new Option(title, id));
  stops.onchange = () => {
    const id = stops.value;
    stops.value = "";
    $("views").open = false;
    $("views").querySelector("summary").focus();
    visitStop("#massave=" + id);
  };
  for(const place of places){
    const button=document.createElement("button");
    button.textContent=place.title;button.dataset.id=place.id;
    button.title=place.title+" · "+place.hint;
    button.onclick=()=>{ $("views").open=false; canvas.focus({preventScroll:true}); goPlace(place).catch(error); };
    button.setAttribute("aria-pressed",String(nearby?.id===place.id));
    $("places").append(button);
  }
  $("riverStop").onchange=()=>{
    const stop=$("riverStop").value;
    if(stop) goPlace(placeFor("river"),false,false,stop).catch(error);
    else goPlace(placeFor("river"),true).catch(error);
  };
  $("riverCompare").onclick=()=>{
    if(network.mode)setNetwork("");
    setWalk(false);riverDesign=!riverDesign;
    syncPlaces(at());loadBlock(true).catch(error);
  };
  $("riverRace").onclick = e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    launchRide();
  };
  $("riverBend").onclick = () => { $("views").open = false; };
  $("openSpot").onclick=()=>{
    if (nearby === riverRide) return launchRide();
    if(nearby)goPlace(nearby.id==="alewife"?placeFor("deck"):nearby).catch(error);
  };
  $("backToCity").onclick=()=>{setWalk(false);releasePlace()};
  let search, found = [];
  // Search works from parcel labels alone until the City's fuller list arrives, or if it cannot load.
  dataFile("walk/addresses.json.gz?v=@@ADDRESSES@@").then((addresses) => {
    search = createSearch(P, addresses);
    doors = addressesByLot(addresses);
    showAddresses();
    if (document.activeElement === q && q.value) results();
    if ($("destination").open && !$("destinationField").readOnly && $("destinationField").value)
      $("destinationField").dispatchEvent(new Event("input"));
  }).catch((e) => console.warn("Address list unavailable", e));
  function results() {
    const query = norm(q.value);
    list.replaceChildren();
    let hits = [];
    if (!query) {
      const presets = [
        "112 Berkshire St",
        "561 Cambridge St",
        "105 Brattle St",
        "66 Oxford St",
        "Linnaean St",
        "Cambridge St",
        "1 Harvard Sq",
        "350 Main St",
        "727 Memorial Dr",
      ];
      hits = presets
        .map((s) => P.findIndex((p) => p[0] === s || p[0].endsWith(" " + s)))
        .filter((i) => i !== -1)
        .map((i) => ({ lot: i, label: P[i][0] }));
    } else {
      // Only build a temporary parcel index if someone searches before the address list arrives.
      search ??= createSearch(P);
      hits = search(q.value);
    }
    if (query.length >= 3 && ["thefoundry", "foundry101", "cambridgefoundry"].some(name => name.startsWith(query))) {
      const b = byRow.get(foundryRow);
      if (isFoundry(b)) {
        const lot = b[5][0]?.[0];
        if (P[lot]?.[2] === foundryLot)
          hits = [{ lot, label: "The Foundry · 101 Rogers St", building: b[0] },
            ...hits.filter(h => h.lot !== lot && !h.corrected && !h.nearby)];
      }
    }
    const campus = landmarks.filter(l => !query || (query.length >= 3 && l.search.split(" ").some(name => name.startsWith(query))));
    // Keep the usual street abbreviations applied by norm().
    const inside = (!query || query.length >= 3) && [
      ["insidemit mitinteriors 77massave", "", "Walk the Infinite Corridor and tunnels"],
      ["lobby7 mitlobby7", "?stop=m7", "Lobby 7"],
      ["infinitecorridor", "?stop=m3", "Infinite Corridor"],
      ["lobby10 mitlobby10 memoriallobby", "?stop=m10", "Memorial Lobby"],
      ["mittunnels statatunnels", "?stop=t32", "Beneath Stata"],
      ["statacenter mitstata studentst", "?stop=m32", "Student Street"],
      ["mitchapel chapel", "?stop=chapel", "MIT Chapel"],
      ["tunnelwalk borderline mitmurals mitglasslab glasslab", "?tour=tunnels", "Walk from the courtyard to the murals"],
      ["mit45 building45 schwarzman collegeofcomputing", "?stop=computing", "College of Computing"],
      ["mit46 building46 brainandcognitivesciences", "?stop=atrium", "Brain and Cognitive Sciences atrium"],
      ["mit50 building50 morsshall walkermemorial", "?stop=morss", "Morss Hall"],
      ["mit57 building57 alumnipool", "?stop=pool", "Alumni Pool"],
      ["mitw16 kresgeauditorium", "?stop=kresge", "Kresge Auditorium"],
      ["mitw18 lindemusicbuilding thomastull", "?stop=music", "Linde Music Building"]
    ].find(([names]) => names.split(" ").some(name => name.startsWith(query)));
    const tunnels = !query || (query.length >= 3 && ["tunnels", "mittunnels", "statatunnels", "mit", "stata"].some(name => name.startsWith(query)));
    const matches=matchPlaces(query), spans=matchBridges(query);
    // A named place is a real match. Skip spelling suggestions, such as State St for Stata.
    if ((hits[0]?.corrected || hits[0]?.nearby) && (campus.length || inside || tunnels || matches.length || spans.length)) hits = [];
    found = hits;
    if (!hits.length) list.innerHTML = "<span>No match. Try another number, street or map-lot.</span>";
    else
      list.innerHTML =
        (!query ? "<span>Explore a street</span>" : "") +
        hits
          .map(
            (h, n) =>
              '<button data-hit="' +
              n +
              '">' +
              clean(h.label || P[h.lot][2]) +
              "<small>" +
              (h.point ? "Map location" : clean(P[h.lot][1])) +
              "</small></button>",
          )
          .join("");
    if (campus.length || inside || tunnels) {
      const link = (url, name, label) => '<button data-campus="' + url + '">' + name + '<small>' + label + '</small></button>';
      const items = campus.map(l => link(l.url,l.title,l.place)).join("") +
        (inside ? link("campus/inside.html" + inside[1], "Inside MIT", inside[2]) : "") +
        (tunnels ? link("campus/?site=mit&view=tunnels","MIT tunnels","Cutaway") : "");
      list.innerHTML = (query ? "" : "<span>Explore a campus</span>") + items + (hits.length ? list.innerHTML : "");
    }
    if (matches.length || spans.length) {
      const places = matches.map(p => '<button data-place="'+p.id+'">'+p.title+'<small>'+p.hint+'</small></button>').join("");
      const bridges = spans.map(b => '<button data-stop="'+bridgeLink(b)+'">'+b.title+'<small>'+b.hint+'</small></button>').join("");
      const other = hits.length || campus.length || inside || tunnels ? list.innerHTML : "";
      const first = namesBridge(query) || !other;
      const items = places + (first ? bridges : "");
      list.innerHTML = (items ? '<span>Walk here</span>' + items : "") + other + (first ? "" : bridges);
    }
    fitSearch();
  }
  // My commute reuses this search, and turns a lot into a point on the map.
  function commutePlaces(text) {
    search ??= createSearch(P);
    return search(text, 8).map(({ lot, label, building, point, nearby, elsewhere }) => {
      const b = !point && ((building && byId.get(building)) || P[lot].main);
      const [x, y] = point ?? (b ? [(b.box[0] + b.box[2]) / 2, (b.box[1] + b.box[3]) / 2] : [P[lot][3], P[lot][4]]);
      return { label: label || P[lot][2], x, y, street: splitAddress(label || "").street, nearby, elsewhere };
    });
  }
  if ($("dailyPanel")) {
    dailyPanel = createDailyPanel($("dailyPanel"), {
      start: walkWithNeighbor, load: loadDaily, now: dailyClock, change: steerTrip,
      end: () => {
        departure.cancel();
        if (ride?.resident) getOut();
      },
      nearby: () => life?.group.visible ? life.residents : [],
    });
    $("dailyOpen").onclick = e => {
      e.preventDefault();
      showDaily();
    };
  }
  if ($("commute")) {
    commute = createCommutePanel($("commute"), {
      search: commutePlaces,
      here() {
        const { x, y, name } = at();
        return { label: name ? "My spot on " + name : "My spot on the map", x, y, street: name || "" };
      },
      plan: planTrip, preview: previewTrip, start: startTrip,
      pause: () => steerTrip((trip) => trip.pause()),
      resume: () => steerTrip((trip) => trip.resume()),
      restart: () => steerTrip((trip) => {
        trip.restart();
        motion = createMotion();
      }),
      setRate: (n) => steerTrip((trip) => trip.setRate(n)),
      end: () => {
        departure.cancel();
        if (ride?.trip) getOut("Back on foot.");
      },
      camera: tripView,
    });
    const planner = () => {
      departure.cancel();
      if (ride?.resident) getOut();
      dailyPanel?.close();
      // Clear whatever else uses the left side, or hides the form.
      closeDetails();
      closeTurnMenu();
      if (trips.visible) trips.close();
      openWardrobe(false);
      offerCars(false);
      if (network.mode) setNetwork("");
      if (utilities.mode) setUnderground("");
      commute.open();
      $("views").open = false;
    };
    directions = destinationPanel($, {
      planner, actor: destinationActor, load: routeTools, search: commutePlaces, survey,
      blocked: (mode, x, y) => (mode === "drive" ? carBlocked(x, y) : walls.inside(x, y)) ||
        recovery.open(x, y, mode !== "drive" && !state.plain && state.districts),
      traffic: () => {
        const fixed = parkedCars().filter(o => o.id !== cars.chosen?.curb?.id);
        return fixed.length ? cars.streetCars.concat(fixed) : cars.streetCars;
      },
      focus: () => canvas.focus({ preventScroll: true }),
      prepare() {
        departure.cancel();
        if (document.pointerLockElement) document.exitPointerLock();
        if (ride?.preview) endFlyby();
        if (ride?.wheel) ride.waiting = true;
        setWalk(false);
        clearTurn();
        held.clear();
        held.turn = bikeMouseYaw = 0;
        commute.close();
        dailyPanel?.close();
        if (trips.visible) trips.close();
        openWardrobe(false);
        offerCars(false);
        closeDetails();
        trafficUI.close();
        $("views").open = $("placeSettings").open = $("meet").open = false;
        const query = list.firstChild ? q.value.trim() : "";
        list.replaceChildren();
        q.value = "";
        return query;
      },
      release(message, manual) {
        destinationInput = null;
        if (ride?.wheel) ride.waiting = !manual;
        if (message) notice(message, 3800);
        dirty = true;
      },
    });
    $("commuteOpen").onclick = e => {
      e.preventDefault();
      if (destinationMode()) directions.open();
      else planner();
    };
  }
  function fitSearch() {
    const v = window.visualViewport;
    if (!v || !list.firstChild) return;
    const room = v.offsetTop + v.height - list.getBoundingClientRect().top - 12;
    list.style.maxHeight = Math.max(48, Math.min(innerHeight * 0.52, room)) + "px";
  }
  window.visualViewport?.addEventListener("resize", fitSearch);
  window.visualViewport?.addEventListener("scroll", fitSearch);
  q.onfocus = () => {
    setWalk(false);
    clearBike();
    results();
  };
  q.oninput = results;
  q.onkeydown = (e) => {
    if (e.isComposing) return;
    if (e.key === "ArrowDown" && list.querySelector("button")) {
      e.preventDefault();
      list.querySelector("button").focus();
    }
    if (e.key === "Enter") {
      // Open the first result, but never another street unless it is chosen.
      const btn = list.querySelector("button");
      if (!found[btn?.dataset.hit]?.elsewhere) btn?.click();
    }
    if (e.key === "Escape") {
      list.replaceChildren();
      q.blur();
    }
  };
  list.onkeydown = (e) => {
    const all = [...list.querySelectorAll("button")];
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const to = all.indexOf(e.target) + (e.key === "ArrowDown" ? 1 : -1);
      if (to < 0) q.focus();
      else all[Math.min(to, all.length - 1)]?.focus();
    } else if (e.key === "Escape") {
      e.preventDefault();
      q.focus();
      list.replaceChildren();
    }
  };
  list.onclick = (e) => {
    const btn = e.target.closest("button");
    if (btn) {
      q.blur();
      if (btn.dataset.stop) {
        q.value = "";
        list.replaceChildren();
        visitStop("#" + btn.dataset.stop);
      } else if (btn.dataset.place)goPlace(placeFor(btn.dataset.place)).catch(error);
      else if (btn.dataset.campus) location.assign(btn.dataset.campus);
      else {
        const hit = found[+btn.dataset.hit];
        if (hit.point) return void goPoint(...hit.point, { address: hit.label, building: hit.building }).catch(error);
        const target = searchTarget(B, P, hit);
        jump(target.lot, false, target.building, hit.label).catch(error);
      }
    }
  };
  document.addEventListener("pointerdown", (e) => {
    if (!e.target.closest("#meet")) $("meet").open=false;
    if (!e.target.closest("#views")) $("views").open=false;
    if (!e.target.closest("#placeSettings"))$("placeSettings").open=false;
    if (!e.target.closest("#searchbox")) list.replaceChildren();
    if (!e.target.closest("#junction")) closeTurnMenu();
  });
  let pointer,
    capturing = false;
  const captured = () => document.pointerLockElement === canvas;
  // A mouse steers like a first-person game on the street. Touch, the roof view
  // and browsers that refuse the lock keep the drag controls below.
  function captureUnavailable() {
    capturing = false;
    $("mouseLook").checked = false;
    notice("Mouse capture unavailable. Drag to look around.");
  }
  async function capture() {
    if (!canvas.requestPointerLock) return captureUnavailable();
    capturing = true;
    try {
      // Raw input skips the pointer acceleration of the operating system.
      await canvas.requestPointerLock({ unadjustedMovement: true });
    } catch {
      capturing = true;
      try {
        await canvas.requestPointerLock();
      } catch {
        captureUnavailable();
      }
    }
  }
  document.addEventListener("pointerlockerror", () => {
    if (!captured()) capturing = false;
  });
  document.addEventListener("pointerlockchange", () => {
    capturing = false;
    pointer = null;
    $("crosshair").hidden = !captured();
    if (screenshot.active) {
      if (captured()) document.exitPointerLock();
      return;
    }
    if (!captured()) $("mouseLook").checked = false;
    if (captured())
      notice(
        bikeActive()
          ? `W/S to pedal and brake · ${chasing() ? "A/D to steer · Mouse to look around" : "Shift to sprint · Mouse to steer"} · B for bell · Esc to exit`
          : "WASD to walk · Shift to run · Space to jump · Esc to release the mouse",
      );
  });
  document.addEventListener("mousemove", (e) => {
    if (!captured() || state.roof || placeBusy) return;
    const prevYaw = state.yaw;
    Object.assign(state, look(state, e.movementX, e.movementY));
    motion.arriving = false;
    yawAhead = 0;
    if (cycling() && chasing()) {
      orbit += state.yaw - prevYaw;
      orbitIdle = 0;
      state.yaw = prevYaw;
    } else if (bikeActive()) bikeMouseYaw += state.yaw - prevYaw;
    dirty = true;
  });
  document.addEventListener("pointerdown", hideTreeCard, true);
  document.addEventListener("keydown", hideTreeCard);
  canvas.addEventListener("wheel", hideTreeCard);
  function selectVehicle(car, x, y) {
    if (!car) return false;
    if (captured()) document.exitPointerLock();
    if (car.station || !car.vehicle?.tripId || staleReport(car.vehicle)) {
      showTrainCard(car, x, y);
    } else {
      showTrainCard(null);
      closeDetails();
      trips.select(car.vehicle, vehicleCard(car));
    }
    return true;
  }
  let aimed = null;
  canvas.onpointerdown = (e) => {
    aimed = null;
    if (captured()) {
      if (screenshot.active) return;
      if (e.button === 0) {
        immediate();
        setWalk(false);
        pauseRide();
        if (!utilities.mode && !network.mode &&
            selectVehicle(vehicleAt(innerWidth / 2, innerHeight / 2), innerWidth / 2, innerHeight / 2)) return;
        if (riders.choose(riderAt(innerWidth / 2, innerHeight / 2)) || chooseCar(innerWidth / 2, innerHeight / 2)) return;
        const sign = !utilities.mode && !network.mode && shopAt(innerWidth / 2, innerHeight / 2);
        const work = !sign && !utilities.mode && !network.mode && artAt(innerWidth / 2, innerHeight / 2);
        if (sign) showShopCard(sign);
        else if (work) showArtCard(work);
        else pick(innerWidth / 2, innerHeight / 2);
        if (sign || work || chosen) notice("Press Esc to use the panel.");
      }
      return;
    }
    // Browsers reject pointer capture once a lock is pending, so take it first.
    canvas.setPointerCapture(e.pointerId);
    if (ride) {
      pointer = [e.clientX, e.clientY, ride.orbit, ride.elevation];
      ride.dragging = true;
      return;
    }
    if (!screenshot.active && !utilities.mode && !network.mode && $("mouseLook").checked && e.pointerType === "mouse" && e.button === 0 && !state.roof) capture();
    // A bike rides on while the button is down, so note which one was under the pointer first.
    if (!screenshot.active) aimed = riderAt(e.clientX, e.clientY, e.pointerType === "touch");
    pointer = [e.clientX, e.clientY, state.yaw, domeOrbit() ? domePose.angle : state.roof ? state.angle : state.tilt];
    // In third person a drag circles the rider. A finger steers while the bike is moving.
    if (cycling() && chasing() && (e.pointerType === "mouse" || bike.speed < 1)) {
      orbiting = true;
      pointer.orbit = orbit;
    }
  };
  canvas.onpointerleave = (e) => {
    if (e.pointerType === "mouse") showTrainCard(null);
  };
  let hoverWait = 0, riderWait = 0;
  canvas.onpointermove = (e) => {
    if (!pointer) {
      if (screenshot.active) return;
      if (e.pointerType === "mouse" && performance.now() - riderWait > 80) {
        riderWait = performance.now();
        canvas.classList.toggle("onRider", !!riderAt(e.clientX, e.clientY));
      }
      if ($("treeTip").hidden && !utilities.mode && !network.mode && e.pointerType === "mouse" && (trains?.visible || buses?.visible || bikes?.visible) && performance.now() - hoverWait > 80) {
        hoverWait = performance.now();
        showTrainCard(vehicleAt(e.clientX, e.clientY), e.clientX, e.clientY);
      }
      return;
    }
    if (utilities.mode === "block") return;
    const dx = e.clientX - pointer[0],
      dy = e.clientY - pointer[1];
    if (ride) {
      ride.orbit = pointer[2] - dx * 0.005;
      ride.elevation = clamp(pointer[3] + dy * 0.004, ...(ride.drone ? [-0.6, 1.45] : [-0.38, 0.92]));
      dirty = true;
      return;
    }
    if (pointer.orbit !== undefined) {
      orbit = pointer.orbit - dx * 0.005;
      state.tilt = clamp(pointer[3] + dy * 0.004, -1.05, 1.32);
      dirty = true;
      return;
    }
    const prevYaw = state.yaw;
    state.yaw = pointer[2] - dx * 0.005;
    yawAhead = 0;
    if (Math.abs(dx) > 4) motion.arriving = false;
    if (bikeActive()) bikeMouseYaw += state.yaw - prevYaw;
    if (domeOrbit()) domePose.angle = clamp(pointer[3] + dy * .004, domePose.range < 150 ? -.04 : -.11, 84 * rad);
    else if (state.roof) state.angle = clamp(pointer[3] + dy * 0.004, 16 * rad, 84 * rad);
    else state.tilt = clamp(pointer[3] + dy * 0.004, -1.05, 1.32);
    dirty = true;
  };
  canvas.onpointerup = (e) => {
    // Framing a shot must not open a hidden panel or stop a ride on a tap.
    if (!screenshot.active && pointer && !ride?.car && !ride?.drone && !ride?.subway && !capturing && Math.hypot(e.clientX - pointer[0], e.clientY - pointer[1]) < 5) {
      setWalk(false);
      immediate();
      pauseRide();
      const car = !utilities.mode && !network.mode && vehicleAt(e.clientX, e.clientY);
      const sign = !utilities.mode && !network.mode && !car && shopAt(e.clientX, e.clientY);
      const work = !utilities.mode && !network.mode && !car && !sign && !ride && artAt(e.clientX, e.clientY);
      if (car) selectVehicle(car, e.clientX, e.clientY);
      else if (!ride && (riders.choose(aimed) || chooseCar(e.clientX, e.clientY))) { /* shown in its panel */ }
      else if (ride) trips.stopFollowing();
      else if (sign) showShopCard(sign);
      else if (work) showArtCard(work);
      else {
        showTrainCard(null);
        pick(e.clientX, e.clientY);
      }
    }
    pointer = null;
    if (ride) ride.dragging = false;
  };
  canvas.onpointercancel = () => {
    pointer = null;
    if (ride) ride.dragging = false;
  };
  // The pointer release can put a card link under the fingertip. Suppress
  // the follow-up click for this canvas touch. Taps on the card still work.
  canvas.addEventListener("touchend", (e) => {
    if (e.cancelable && !$("detail").hidden) e.preventDefault();
  }, { passive: false });
  canvas.addEventListener("lostpointercapture", () => (orbiting = false));
  canvas.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      if (chasing()) {
        // The wheel moves the camera, as in other third-person games.
        walkerZoom = clamp(walkerZoom * Math.exp(e.deltaY * 0.002), 0.45, 2.4);
        dirty = true;
        return;
      }
      setWalk(false);
      if (ride) ride.zoom = clamp(ride.zoom * Math.exp(e.deltaY * 0.002), 0.57, 3.2);
      else if (domeOrbit()) {
        domePose.range = clamp(domePose.range * Math.exp(e.deltaY * .002), 14, 610);
        if (domePose.range < 150) domePose.angle = Math.max(-.04, domePose.angle);
      } else if (state.roof) state.range = clamp(state.range * Math.exp(e.deltaY * 0.002), 80, envelope ? 950 : 480);
      else {
        const feet = clamp(-e.deltaY * 0.065, -24, 24);
        if (!recovery || fall) return;
        wheelStep(at(), feet, d => roam(bearing(new Set(["w"]), state.yaw), d), start => {
          previousStep = start;
          checkWater(0);
        });
      }
      dirty = true;
    },
    { passive: false },
  );
  $("timeMachine").addEventListener("focusin", () => {
    setWalk(false);
    clearBike();
  });
  const key = (e) => (e.key.length === 1 ? e.key.toLowerCase() : e.key);
  addEventListener("keydown", (e) => {
    if ($("destination").open || $("subwayDialog").open || $("timeMachine").contains(e.target)) return;
    if (e.key === "Escape" && directions?.active) {
      e.preventDefault();
      directions.cancel("Route canceled. You have control.");
      return;
    }
    if (e.key === "Escape" && e.repeat) return;
    if (ride?.subway) {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "Escape") leaveSubway(false);
      else if (e.key === "[" || e.key === "]") {
        e.preventDefault();
        const i = rates.indexOf(ride.subway.clock.rate);
        subwaySpeed(rates[clamp(i + (e.key === "[" ? -1 : 1), 0, rates.length - 1)]);
      }
      else if (key(e) === "v") subwayView(!ride.windowSeat);
      else if (vehicleKey(e)) subwayExit();
      return;
    }
    if (e.key === "Escape") {
      // Let the native dialog dismiss itself without also ending the ride.
      if ($("rideMenu").open) return;
      if (skyMenu.isOpen) return skyMenu.close(true);
      for (const menu of [$("views"), $("placeSettings"), $("meet")]) {
        if (menu.open) {
          menu.open=false;
          menu.querySelector("summary").focus();
          return;
        }
      }
    }
    if (
      ($("domeBar").contains(e.target) && e.key !== "Escape") ||
      ($("meet").open && $("meet").contains(e.target)) ||
      ($("views").open && $("views").contains(e.target)) ||
      ($("placeSettings").open && $("placeSettings").contains(e.target)) ||
      ($("walkerPanel").contains(e.target) && !/^([wasdv]|Escape)$/i.test(e.key)) ||
      skyMenu.isOpen ||
      ($("lightPicker").contains(e.target) && e.defaultPrevented) ||
      ([$("trafficTime"), $("carDay"), $("riderMonth"), $("riderDay")].includes(e.target) && e.key !== "Escape") ||
      (e.target.type === "range" && e.key.startsWith("Arrow")) ||
      (e.target.type === "number" && e.key !== "Escape") ||
      (e.target === $("riverStop") && e.key !== "Escape") ||
      e.target === q ||
      (e.target === $("rideHorn") && (e.key === " " || e.key === "Enter")) ||
      list.contains(e.target) ||
      e.metaKey ||
      e.ctrlKey ||
      e.altKey
    )
      return;
    if (key(e) === "n" && !e.repeat && !e.isComposing && !e.defaultPrevented &&
        !e.target.closest?.("input,textarea,select,[contenteditable],[role=textbox]") && destinationMode()) {
      e.preventDefault();
      return directions.open();
    }
    if (e.key === "Escape") {
      // Whatever else Escape closes here, it also calls off anything still loading.
      summons.cancel();
      departure.cancel();
      seat.cancel();
      // The first press dismisses a visible disclosure. Holding Escape
      // cannot then eject the driver. F always exits directly.
      if (ride?.wheel && e.repeat) return;
      if (ride?.wheel && trafficUI.expanded && $("trafficPanel").offsetWidth) {
        trafficUI.close();
        canvas.focus({ preventScroll: true });
        return;
      }
      if (ride?.car || ride?.drone) return getOut(ride.boat ? "Back on Riverside's dock." : "Back on foot.");
      if (!$("carOffers").hidden) {
        offerCars(false);
        return $("drive").focus();
      }
      if (trafficUI.expanded && $("trafficPanel").contains(e.target)) {
        trafficUI.close();
        return $("trafficToggle").focus();
      }
      if (wardrobe) {
        openWardrobe(false);
        return $("walkerLook").focus();
      }
      if (trips.visible) return trips.close();
      if(network.selected){network.clear();return;}
      if(network.mode){setNetwork("");return;}
      if(utilities.selected){utilities.clear();dirty=true;return;}
      if(utilities.mode){setUnderground("");return;}
      closeTurnMenu();
      closeDetails();
      setWalk(false);
      clearBike();
      setKaiju(false);
    }
    if (!e.repeat && onFoot() && !wardrobe && !placeBusy && !document.body.dataset.racing && typedKaiju(e.key, e.timeStamp))
      setKaiju(!summons.waiting && (!kaiju || kaiju.leaving));
    if (e.key === "Shift" && !e.repeat) held.add("Shift");
    if (pressMovement(held, key(e), e.repeat)) {
      e.preventDefault();
      if (ride?.drone) return;
      if (ride?.car) {
        if (ride.wheel || ride.boat) return;
        held.clear();
        if (!e.repeat) notice(ride.trip ? "Your commute follows its route. Drag to look around, or press Esc to get out."
          : ride.rider ? "This bike follows its own route. Choose Steer myself to ride where you like." : "The car drives itself. Choose Take the wheel to drive.");
        return;
      }
      if (!e.repeat) {
        if (ride) trips.stopFollowing();
        setWalk(false);
        // Leave the last button pressed, or Space would press it again.
        if (e.target.closest?.("button, a")) canvas.focus({ preventScroll: true });
        if (onFoot() && !walkerHint) {
          walkerHint = true;
          notice("Shift to run · Space to jump" + (thirdPerson() ? " · Scroll to zoom" : ""), 3200);
        }
      }
    }
    if (vehicleKey(e)) {
      if (ride?.boat) return leaveQuad();
      if (inCar(ride)) return getOut("Back on foot.");
      const exit = bikeExit(ride, cycling());
      if (exit === "passenger") return getOut("Back on foot.");
      if (exit === "bike") {
        setBike(false);
        return notice("Back on foot.");
      }
      if (quadNear) return boardQuad();
      return enterNearby();
    }
    if (key(e) === "v" && !e.repeat && ride?.boat) quadView();
    if (key(e) === "v" && !e.repeat && ride?.trip) return tripView();
    if (key(e) === "v" && !e.repeat && ride?.rider) return riderSeat(!ride.seat);
    if (ride?.drone && key(e) === "v" && !e.repeat) return droneView();
    if (key(e) === "v" && !e.repeat && (onFoot() || cycling())) setWalkerView(walker.view === "third" ? "first" : "third");
    if (ride?.wheel && key(e) === "h" && !e.target.closest?.("input,textarea,select,[contenteditable]")) {
      e.preventDefault();
      if (!e.repeat) soundHorn(e);
      return;
    }
    if (bikeActive() && key(e) === "b" && !e.repeat) {
      e.preventDefault();
      soundBell();
    }
    if (e.key === " ") {
      if (ride?.boat || ride?.trip || ride?.rider) {
        if (e.target !== canvas && e.target !== document.body) return;
        e.preventDefault();
        if (ride.trip && !e.repeat) steerTrip((trip) => (trip.paused ? trip.resume() : trip.pause()));
      } else if (ride?.wheel && (e.target === canvas || e.target === document.body)) {
        e.preventDefault();
        held.add(" ");
      } else if (bikeActive() && (e.target === canvas || e.target === document.body)) {
        e.preventDefault();
        if (!e.repeat) held.add(" ");
      } else if (e.target === canvas || (e.target === document.body && onFoot())) {
        e.preventDefault();
        if (e.repeat) return;
        if (onFoot()) jumpWalker();
        else $("walk").click();
      }
    }
  });
  addEventListener("keyup", (e) => held.delete(key(e)));
  addEventListener("blur", () => {
    if (directions?.active && !$("destination").open) directions.cancel();
    setWalk(false);
    clearBike();
    pointer = null;
  });
  $("close").onclick = closeDetails;
  for (const menu of [$("views"), $("placeSettings"), $("meet")]) {
    menu.addEventListener("toggle", () => {
      if (!menu.open) return;
      setWalk(false);
      clearBike();
      closeTurnMenu();
      list.replaceChildren();
      skyMenu.close();
      for (const other of [$("views"), $("placeSettings"), $("meet")]) if (other !== menu) other.open=false;
      if (menu.id === "meet") loadMeetup();
    });
    menu.addEventListener("focusout", e => {
      if (e.relatedTarget && !menu.contains(e.relatedTarget)) menu.open=false;
    });
  }
  $("jumpRail").onclick = () => {
    if (onFoot() && railAhead(at())) jumpWalker();
  };
  $("walk").onclick = () => {
    if (ride?.drone) return walkFromDrone();
    if (ride?.trip || ride?.rider) return getOut("Back on foot.");
    if (ride) trips.stopFollowing();
    if (state.roof) changeView(false);
    if (state.bike) setBike(false, false);
    if (!localView && !state.auto && !towardDock(1) && Math.cos(ang(at().dx, at().dy) - state.yaw) < Math.cos(1.1)) turnToPath();
    setWalk(!state.auto);
  };
  $("walkerView").onclick = () => setWalkerView(walker.view === "third" ? "first" : "third");
  $("walkerLook").onclick = () => openWardrobe(!wardrobe);
  $("walkerCloseUp").onclick = () => {
    if (!wardrobe) return;
    wardrobe.portrait = !wardrobe.portrait;
    $("walkerCloseUp").textContent = wardrobe.portrait ? "Full outfit" : "Close-up";
    state.tilt = 0;
    dirty = true;
  };
  // Keep the first visit's random character, or one that arrived in a link.
  saveCharacter();
  if (new URLSearchParams(location.search).has("character")) {
    const url = new URL(location.href);
    url.searchParams.delete("character");
    history.replaceState(history.state, "", url);
  }
  $("tim").onclick = () => {
    costumed = !costumed;
    syncCostume();
    dirty = true;
  };
  dressing = walkerPanel($("walkerPanel"), {
    look: walker.look,
    change(look) {
      walker.look = look;
      saveCharacter();
      dirty = true;
    },
    close() {
      openWardrobe(false);
      $("walkerLook").focus();
    },
  });
  $("bike").onclick = () => {
    if (ride?.rider) return steerMyself();
    if (ride?.drone || ride?.trip) getOut();
    if (ride) trips.stopFollowing();
    setBike(!bikeActive());
  };
  for (const action of ["pedal", "brake"]) {
    const button = $(action);
    button.onpointerdown = (e) => {
      if (e.button !== 0 || !bikeActive()) return;
      button.setPointerCapture(e.pointerId);
      held.add(action);
    };
    const release = () => held.delete(action);
    button.onpointerup = button.onpointercancel = button.onlostpointercapture = release;
    button.onkeydown = (e) => {
      if (e.key !== " " && e.key !== "Enter") return;
      e.preventDefault();
      e.stopPropagation();
      if (!e.repeat) held.add(action);
    };
    button.onkeyup = (e) => {
      if (e.key === " " || e.key === "Enter") release();
    };
    button.onblur = release;
    button.oncontextmenu = (e) => e.preventDefault();
  }
  $("bikeBell").onclick = (e) => {
    e.stopPropagation();
    soundBell();
    if (e.detail > 0) canvas.focus({ preventScroll: true });
  };
  $("bikeBell").onkeydown = (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      e.stopPropagation();
      soundBell();
    }
  };
  $("showBars").onchange = (e) => {
    state.showBars = e.target.checked;
    updateBikeUI();
  };
  function stepOnce(feet) {
    if (ride?.trip || ride?.rider) return;
    if (thirdPerson() && !onRiverWalk()) {
      // Jog the distance, so the character is seen to cover it.
      const left = stepsAhead;
      setWalk(false);
      stepsAhead = clamp(left + feet, -112, 112);
      return;
    }
    setWalk(false);
    clearBike();
    step(feet);
    if (!localView && !state.roof && canopy) {
      canopy.stepTo(...blockCenter(at()));
      sceneStatus();
    }
  }
  $("prev").onclick = () => stepOnce(-28);
  $("next").onclick = () => stepOnce(28);
  $("reverse").onclick = () => {
    clearTurn();
    clearBike();
    if (localView) {
      clearPathNotice();
      localView.dir *= -1;
    } else {
      if (onRiverWalk()) riverRoute.dir *= -1;
      pos.dir *= -1;
    }
    turnToPath();
  };
  $("center").onclick = () => turnToPath();
  $("street").onclick = () => {if(network.mode)setNetwork("");if(utilities.mode)setUnderground("");changeView(false)};
  $("roof").onclick = () => {if(utilities.mode)setUnderground("");changeView(true)};
  const selector = $("hackSelect");
  selector.onchange = () => chooseHack(hacks.find(h => h.id === selector.value));
  for (const button of $("domeBar").querySelectorAll("[data-step]")) {
    button.onclick = () => {
      const step = Number(button.dataset.step);
      const shown = exhibit ?? (hackMorning() ? hacks.find(h => h.id === "cruiser") : null);
      const current = shown ? hacks.indexOf(shown) : step > 0 ? -1 : 0;
      chooseHack(hacks[(current + step + hacks.length) % hacks.length]);
    };
  }
  for (const button of $("domeBar").querySelectorAll("[data-dome]")) {
    button.onclick = () => {
      const view = button.dataset.dome;
      frameDome(view);
      history.replaceState(null, "", "#dome~roof~" + (view === "dome" ? "wide" : view) + (exhibit ? "~hack=" + exhibit.id : ""));
    };
  }
  let styling = 0;
  async function style(value) {
    const turn = ++styling;
    let settled = () => {};
    if (!value && !fitted) {
      switching = new Promise((done) => { settled = done; });
      notice("Loading the illustrated view…");
      try {
        await readyDrawings();
      } catch (e) {
        // Geometry still works, so stay there. The button can be pressed again.
        console.warn("The illustrated view could not load", e);
        if (turn === styling) notice("The illustrated view could not load. Try again.");
        return settled();
      }
      if (turn !== styling) return settled();
      $("notice").hidden = true;
    }
    if (value === state.plain) return settled();
    if (value) getOut();
    state.plain = value;
    settled();
    updateLink();
    showMode();
    setWalk(false);
    await loadBlock(true);
    if (chosen && (landmarkFor(chosen) || eastBuilding(chosen) || westBuilding(chosen) || mitEntrance(chosen) || isFoundry(chosen) || squareBuilding(chosen) || districtStudy(chosen))) describe(chosen);
    else if (!$("detail").hidden) showPermits();
    trees.visible = !state.roof;
  }
  for (const name of ["textures", "grade"]) {
    $(name).onchange = (e) => {
      state[name] = e.target.checked;
      const url = new URL(location.href);
      if (state[name]) url.searchParams.delete(name);
      else url.searchParams.set(name, name === "textures" ? "0" : "off");
      history.replaceState(null, "", url);
      showFinishes();
    };
  }
  function showPace() {
    const pace = state.pace;
    const speed = pace === "stroll" ? "Stroll" : pace + "×";
    const action = pace === 4 ? "Reset" : "Faster";
    $("slowWalk").checked = pace === "stroll";
    $("faster").textContent = action + " · " + speed;
    $("faster").title = (pace === 4 ? "Reset speed" : "Walk faster") + " · " + faster(pace) + "×";
  }
  function setPace(pace) {
    state.pace = pace;
    showPace();
    const url = new URL(location.href);
    if (pace === 1) url.searchParams.delete("pace");
    else url.searchParams.set("pace", pace);
    history.replaceState(null, "", url);
  }
  showPace();
  $("faster").onclick = () => setPace(faster(state.pace));
  for (const id of ["trains", "buses", "xray"]) {
    $(id).addEventListener("change", () => {
      if (ride && !$(id).checked && (id === ride.layer || (id === "xray" && ride.target.route === "Red")))
        trips.stopFollowing();
    });
  }
  $("bikes").onchange = (e) => showBikes(e.target.checked);
  $("trains").onchange = (e) =>
    showTrains(e.target.checked).catch((err) => {
      console.error(err);
      e.target.checked = false;
      showTrains(false);
      notice("Live trains could not load.");
    });
  $("xray").onchange = async (e) => {
    const url = new URL(location.href);
    if (e.target.checked) url.searchParams.set("xray", "1");
    else url.searchParams.delete("xray");
    history.replaceState(null, "", url);
    if (e.target.checked && !$("trains").checked) {
      $("trains").checked = true;
      await $("trains").onchange({ target: $("trains") });
    }
    if (trains) {
      expireTransitTip(trains, 0);
      trains.xray = e.target.checked;
    }
    xrayGround(e.target.checked && $("trains").checked);
    dirty = true;
  };
  $("routeOne").onclick = () => visitBus("1").catch(error);
  $("nearestBus").onclick = () => visitBus(null).catch(error);
  $("buses").onchange = (e) =>
    showBuses(e.target.checked).catch((err) => {
      console.error(err);
      e.target.checked = false;
      showBuses(false);
      notice("Live buses could not load.");
    });
  $("construction").checked = !!sites;
  $("construction").onchange = (e) =>
    showSites(e.target.checked).catch((err) => {
      console.error(err);
      e.target.checked = !!sites;
      notice("New construction could not load.");
    });
  $("gj").onchange = (e) =>
    showGrandJunction(e.target.checked).catch((err) => {
      console.error(err);
      e.target.checked = false;
      notice("The Grand Junction proposal could not load.");
    });
  $("parked").onchange = (e) =>
    showParking(e.target.checked, e.quiet).catch((err) => {
      console.warn("Parked cars unavailable", err);
      carsLoading = null;
      e.target.checked = false;
      if (!e.quiet) notice("Illustrative parked cars could not load.");
    });
  $("cars").onchange = (e) =>
    showCars(e.target.checked, e.asked ?? riders.carTime, { quiet: e.quiet }).catch((err) => {
      console.error(err);
      e.target.checked = false;
      showCars(false, null, { failed: true });
      if (!e.quiet) notice("Simulated traffic could not load.");
    });
  $("riders").onchange = (e) => riders.show(e.target.checked, e.asked);
  for (const [button, kind] of [["carsClock", "car"], ["ridersClock", "bike"]]) {
    $(button).onclick = () => {
      const show = !trafficUI.expanded || $("trafficPanel").dataset.kind !== kind;
      carsAsked = show && kind === "car";
      riders.clock(show && kind === "bike");
      if (show) {
        $("placeSettings").open = false;
        trafficUI.open(kind);
      } else trafficUI.close();
      dirty = true;
    };
  }
  $("trafficDrive").onclick = $("drive").onclick = () => drive().catch((err) => {
    console.error(err);
    $("cars").checked = false;
    showCars(false, null, { failed: true });
    notice("Simulated traffic could not load.");
  });
  $("flyDrone").onclick = $("carDrone").onclick = flyOff;
  $("droneLand").onclick = walkFromDrone;
  $("droneReturn").onclick = () => {
    if (!ride?.drone) return;
    Object.assign(ride, crashLanding(ride.craft));
    landDrone("Back at the launch point.", true, false);
    canvas.focus({ preventScroll: true });
  };
  $("droneView").onclick = droneView;
  $("spotFlight").onclick = spotFlight;
  $("airTraffic").onchange = () => { dirty = true; };
  for (const pad of $("dronePads").children) {
    const knob = pad.firstElementChild, side = pad.dataset.stick;
    const move = (e) => {
      const box = pad.getBoundingClientRect(), r = box.width / 2;
      let x = (e.clientX - box.left - r) / (r * 0.72), y = (e.clientY - box.top - r) / (r * 0.72);
      const n = Math.max(1, Math.hypot(x, y));
      x /= n;
      y /= n;
      // A small dead zone keeps a straight climb from drifting into a turn.
      pads[side] = [x, y].map((v) => (Math.abs(v) < 0.14 ? 0 : v));
      knob.style.transform = `translate(${(x * r * 0.55).toFixed(1)}px, ${(y * r * 0.55).toFixed(1)}px)`;
    };
    pad.onpointerdown = (e) => {
      e.preventDefault();
      pad.setPointerCapture(e.pointerId);
      move(e);
    };
    pad.onpointermove = (e) => { if (pads[side]) move(e); };
    pad.onpointerup = pad.onpointercancel = pad.onlostpointercapture = () => {
      delete pads[side];
      knob.style.transform = "";
    };
    pad.oncontextmenu = (e) => e.preventDefault();
  }
  $("carOffersOff").onclick = () => offerCars(false);
  $("carRide").onclick = () => getIn(cars.chosen);
  for (const button of $("responseRides").querySelectorAll("button")) {
    button.onclick = () => {
      if (!carsShown() || ride || state.light === "time") return;
      const role = button.dataset.service, [minute, x, y] = responseSamples[role];
      setCarTime("weekday", minute, true);
      cars.update(x, y, 0, false, cam);
      const offer = cars.offers(x, y).find(({ o }) => o.car.service === role);
      if (!offer) return notice("That example trip is no longer available.");
      getIn(offer.o);
      if (ride?.car) {
        seatView(false);
        // Look back under the Chestnut Street canopy at the start of the engine trip.
        ride.orbit = role === "fire" ? 2.91 : 0.27;
        if (role === "fire") ride.elevation = -0.18;
      }
    };
  }
  $("carOut").onclick = () => getOut("Back on foot.");
  $("carEnter").onclick = driveNearby;
  $("quadBoard").onclick = boardQuad;
  $("bikeEnter").onclick = rideNearbyBike;
  $("quadOut").onclick = () => getOut("Back on Riverside's dock.");
  $("quadView").onclick = () => {
    quadView();
    canvas.focus({ preventScroll: true });
  };
  $("carTake").onclick = takeTheWheel;
  $("rideHorn").onclick = soundHorn;
  $("riderTake").onclick = steerMyself;
  $("riderOut").onclick = () => getOut("Back on foot.");
  $("riderView").onclick = () => { if (ride?.rider) riderSeat(!ride.seat); };
  for (const button of [...$("carPad").children, ...$("quadPad").children]) {
    const key = button.dataset.key;
    button.onpointerdown = (e) => {
      e.preventDefault();
      button.setPointerCapture(e.pointerId);
      held.add(key);
    };
    button.onpointerup = button.onpointercancel = button.onlostpointercapture = () => held.delete(key);
    button.oncontextmenu = (e) => e.preventDefault();
  }
  $("carView").onclick = () => {
    if (!ride?.car) return;
    seatView(!ride.seat);
    if (ride.wheel) canvas.focus({ preventScroll: true });
  };
  $("carClear").onclick = () => {
    cars.choose(null);
    carsMoved = true;
    carsUI = 0;
  };
  $("shops").onchange = (e) =>
    showShops(e.target.checked).catch((err) => {
      console.error(err);
      e.target.checked = false;
      showShops(false);
      notice("Local places could not load.");
    });
  $("publicArt").onchange = (e) => switchArt(e.target.checked, e.quiet);
  function restoreLayers(params) {
    // X-ray is also a saved preference when trains are off. Restoring it
    // must not trigger the click handler that turns trains on.
    const xray = params.get("xray") === "1";
    $("xray").checked = xray;
    // "art" was already the Illustrated button, so its checkbox has a longer name than its parameter.
    for (const name of ["trains", "buses", "shops", "art", "bikes", "gj"]) {
      const control = $(name === "art" ? "publicArt" : name), on = layerValue(params, name) === "1";
      if (control.checked === on) continue;
      control.checked = on;
      // A link to one work still has to say when it can't open.
      control.onchange({ target: control, quiet: !params.has(name) && !location.hash.startsWith("#art=") });
    }
    const parking = $("parked"), on = layerValue(params, "parked") === "1";
    if (parking.checked !== on) {
      parking.checked = on;
      parking.onchange({ target: parking, quiet: true });
    }
    const value = layerValue(params, "cars");
    const asked = linkedTrafficTime(readCars(value), readRiders(layerValue(params, "riders")));
    if ($("cars").checked !== asked.on || (asked.on && value !== carsURL)) {
      $("cars").checked = asked.on;
      $("cars").onchange({ target: $("cars"), asked, quiet: !params.has("cars") });
    }
    riders.restore(layerValue(params, "riders"), !params.has("riders"));
    if (trains?.visible && trains.xray !== xray) {
      trains.xray = xray;
      xrayGround(xray);
    }
  }
  restoreLayers(new URLSearchParams(location.search));
  for (const b of $("squareBar").querySelectorAll("button"))
    b.onclick = () => showSquare(b.dataset.square, true).catch((err) => {
      console.error(err);
      showSquare("today").catch(error);
      notice("That version of the Square could not load.");
    });
  const squareAsked = viewName(new URLSearchParams(location.search).get("square"));
  if (squareAsked !== "today") showSquare(squareAsked).catch(error);
  $("slowWalk").onchange = (event) => setPace(event.target.checked ? "stroll" : 1);
  $("memorial").onchange = (e) => {
    state.memorial = e.target.checked;
    const url = new URL(location.href);
    if (state.memorial) url.searchParams.delete("memorial");
    else url.searchParams.set("memorial", "0");
    history.replaceState(null, "", url);
    loadBlock(true).catch(error);
  };
  if (location.protocol === "file:") $("riverRace").href = "Memorial-Drive.html";
  $("avenue").onchange = (e) => {
    state.avenue = e.target.checked;
    const url = new URL(location.href);
    if (state.avenue) url.searchParams.delete("avenue");
    else url.searchParams.set("avenue", "0");
    history.replaceState(null, "", url);
    loadBlock(true).catch(error);
  };
  $("districts").onchange = (e) => {
    state.districts = e.target.checked;
    const url = new URL(location.href);
    if (state.districts) url.searchParams.delete("districts");
    else url.searchParams.set("districts", "0");
    history.replaceState(null, "", url);
    loadBlock(true).then(() => {
      if (chosen && districtStudy(chosen)) describe(chosen);
    }).catch(error);
  };
  $("wildlife").onchange = () => { dirty = true; };
  $("activity").onchange = $("launches").onchange = () => { dirty = true; };
  $("surfaces").onchange = (e) => {
    state.textured = e.target.checked;
    const url = new URL(location.href);
    if (state.textured) url.searchParams.delete("surfaces");
    else url.searchParams.set("surfaces", "basic");
    history.replaceState(null, "", url);
    loadBlock(true).catch(error);
  };
  $("stopSigns").onchange = (e) => {
    state.stopSigns = e.target.checked;
    const url = new URL(location.href);
    setLayer(url.searchParams, "stops", state.stopSigns ? "1" : "0");
    history.replaceState(null, "", url);
    loadBlock(true).catch(error);
  };
  // Compare the measured hills with a level street from the same spot.
  $("terrain").onchange = (e) => {
    state.terrain = e.target.checked;
    const url = new URL(location.href);
    if (state.terrain) url.searchParams.delete("terrain");
    else url.searchParams.set("terrain", "0");
    history.replaceState(null, "", url);
    syncTerrain(true);
  };
  skyMenu = createSkyMenu($("lightPicker"), {
    onOpen() {
      setWalk(false);
      clearBike();
      closeTurnMenu();
      list.replaceChildren();
      $("views").open = $("placeSettings").open = false;
    },
    onChange: chooseSky,
  });
  skyMenu.show(state.light);
  let visitRequest = 0;
  watchWalkLinks(window, visit);
  function visit(params) {
    // A detailed scene owns the renderer until it has finished loading.
    if (placeBusy) {
      pendingVisit = () => visit(params);
      return;
    }
    skyMenu.close();
    getOut("", false);
    offerCars(false);
    // Back and Forward may replace just the trip. Release borrowed layers
    // without letting the old selection edit the incoming URL.
    restoring = true;
    trips.close();
    restoring = false;
    timeMachine.restore(params);
    Object.assign(state, walkSettings(params, location.hash));
    state.terrain = params.get("terrain") !== "0";
    syncTerrain();
    showPace();
    restoreLayers(params);
    const request = ++visitRequest;
    locate().then(() => {
      if (request === visitRequest && !trips.visible) return trips.startFromUrl(params);
    }).catch(error);
  }
  $("art").onclick = () => style(false).catch(error);
  $("raw").onclick = () => style(true).catch(error);
  $("nextTurn").onclick = () => {
    if (!$("turns").hidden) return closeTurnMenu();
    pauseRide();
    setWalk(false);
    held.clear();
    releasePlace();
    if (state.roof) changeView(false);
    closeDetails();
    const junctions = nav.junctions(pos);
    const el = $("turns");
    $("turnPlan").hidden = true;
    $("nextTurn").setAttribute("aria-expanded", "true");
    el.hidden = false;
    function menu(index) {
      const options = junctions[index];
      const head = document.createElement("div");
      head.className = "turnHeading";
      head.textContent = options ? "Junction · " + Math.ceil(options[0].distance) + " ft ahead" : "No junction ahead within a mile";
      el.replaceChildren(head);
      function button(label, click, holder = el) {
        const b = document.createElement("button");
        b.textContent = label;
        b.onclick = click;
        holder.append(b);
      }
      for (const item of options ?? []) {
        button(turnLabel(item), () => {
          pendingTurn = item;
          turnToPath();
          lastUI = 0;
          if (bikeActive()) {
            closeTurnMenu();
            notice("Pedal to follow your turn · Steer to cancel", 2400);
          } else setWalk(true);
          $("nextTurn").focus();
        });
      }
      if (junctions.length > 1) {
        const browse = document.createElement("div");
        browse.className = "browseTurns";
        if (index) button("‹ Earlier", () => menu(index - 1), browse);
        if (index < junctions.length - 1) button("Next junction ›", () => menu(index + 1), browse);
        el.append(browse);
      }
      if (!options) button("↶ Turn around", () => $("reverse").click());
      el.scrollTop = 0;
      el.querySelector("button").focus({ preventScroll: true });
    }
    menu(0);
  };
  $("cancelTurn").onclick = clearTurn;
  $("goNow").onclick = () => {
    if (!pendingTurn) return;
    // Jump to the chosen street's entry node. Let Walk continue from there.
    pos = pendingTurn.pos;
    foot = null;
    clearBike();
    clearTurn();
    turnToPath();
    closeDetails();
    loadBlock(true).catch(error);
  };
  mini.onclick = (e) => {
    if (!shownMap || (planned && !ride?.trip)) return;
    trips.close();
    clearTurn();
    clearBike();
    const b = mini.getBoundingClientRect(),
      x = shownMap.x + (((e.clientX - b.left) / b.width - 0.5) * 344) / 0.49,
      y = shownMap.y - (((e.clientY - b.top) / b.height - 0.5) * 344) / 0.49;
    for(const site of places){
      if(Math.hypot(site.origin[0]-x,site.origin[1]-y)<37){
        goPlace(site).catch(error);return;
      }
    }
    getOut();
    releasePlace();
    foot = null;
    pos = nav.nearest(x, y, { dx: Math.sin(state.yaw), dy: Math.cos(state.yaw) });
    setWalk(false);
    turnToPath();
    closeDetails();
    loadBlock(true).catch(error);
  };
}
function error(e) {
  console.error(e);
  $("cover").hidden = false;
  $("loading").textContent = "The 3D view could not load. " + e.message;
}
let home, yardData;
// Fit the illustrated trees to the houses they stand beside, once. Geometry draws
// no trees, so a page that opens there leaves this until someone switches.
function fitDrawings() {
  if (fitted || !packs.drawings.ready) return;
  fitted = true;
  const yards = yardData;
  setWaterSurvey(water, streets.trees);
  if (riverNow) setRiverConditions(riverNow, state.light);
  const homes = new URLSearchParams(location.search).get("homes") !== "0";
  if (homes) {
    clearYardDoors(inventory, shapeData, yards, streets.trees);
    fitCogswellBed(inventory, shapeData, yards, streets, B);
  }
  fitCivicCrowns(inventory, shapeData, yards, streets.trees);
  treeRecords = treeIndex(streets.trees, inventory);
  trunks = createTrunks([...streets.trees, ...parkTrees]);
  const surveyed = treeShapes(inventory, shapeData);
  const illustrated = homes ? photoCrowns(inventory, yards, courtTree(inventory, yards, elmwoodTrees(inventory, surveyed))) : surveyed;
  const withLindens = squareLindens(inventory, illustrated);
  treeShape = i => state.plain ? surveyed(i) : state.districts ? withLindens(i) : illustrated(i);
  crownReach = createCrowns([...streets.trees, ...parkTrees], crownDimensions);
  meshed = cityShapes(byId);
}
async function start() {
  // Start the opening block's mesh requests alongside city data, for any parcel link.
  // A parcel id is its point in state-plane feet, F_<x + 761000>_<y + 2963000> in
  // walk coordinates (median offset exactly that across all 12,920 parcels). loadBlock
  // shares the in-flight tile promises and retries any failed requests.
  const parts = location.hash.split("~"), plainStart = parts.includes("geometry");
  const modelsReady = packs.models.load(), drawingsReady = plainStart ? null : packs.drawings.load();
  drawingsReady?.catch(() => {}); // awaited below, once the city data is in
  const opening = /^F_(\d{6})_(\d{7})$/.exec(parts[0].slice(1) || "F_766939_2960510");
  modelsReady.then(() => {
    if (opening) void ensureTiles(+opening[1] - 761000, +opening[2] - 2963000, plainStart);
  }, () => {});
  const elevation = fetch("data/terrain.json", { signal: AbortSignal.timeout?.(8000) })
    .then(response => {
      if (!response.ok) throw Error("Missing elevation grid");
      return response.json();
    })
    .catch((e) => console.warn("Terrain unavailable. Showing level ground.", e));
  setup();
  network=networkViewer(city,()=>{dirty=true;},setNetwork,()=>streets.lights||[]);
  $("networkShow").onclick=()=>setNetwork(network.mode?"":"utilities");
  utilities=utilityViewer({
    scene:city, redraw:()=>{dirty=true}, stopWalk:()=>setWalk(false),
    load:()=>packs.underground.load().then(()=>packs.makeUnderground),
    failed:()=>{setUnderground("");notice("The underground layer could not load. Try again.");},
    switchMode:mode=>{
      if(state.roof)changeView(false);
      if(mode)closeDetails();
      setUnderground(mode);
    }
  });
  // Both display caches are optional. A stale offline copy or missing
  // supplement must not prevent the surveyed geometry from opening.
  const supplement = (url) => dataFile(url).catch(e => {
    console.warn("Street detail unavailable", e);
    return null;
  });
  let cityData, yards;
  [cityData, sidewalkData, inventory, paintData, shapeData, yards] = await Promise.all([
    readCity(), supplement("walk/sidewalks.json.gz?v=@@SIDEWALKS@@"),
    supplement("walk/tree-inventory.json.gz?v=@@TREE_INVENTORY@@"),
    supplement("walk/neighborhood-paint.json.gz?v=@@PAINT@@"),
    supplement("walk/tree-shapes.json.gz?v=@@TREE_SHAPES@@"),
    supplement("walk/yard-trees.json.gz?v=@@YARD_TREES@@"),
  ]);
  ({ P, B, water, streets } = cityData);
  special = plaidSpot(streets);
  onCampus = campusGate(P);
  distanceToWater = riverDistance(water);
  distanceToLake = lakeDistance(water);
  riverShape = water.find(isCharles) ?? null;
  addExtraTrees(streets.trees, inventory, shapeData, [...extraTrees.trees, ...yardTrees(yards)]);
  yardData = yards;
  await modelsReady;
  setFacadeSharpness(sharpness);
  treeRecords = treeIndex(streets.trees, inventory);
  treeShape = treeShapes(inventory, shapeData);
  const measured = await elevation;
  if (measured) {
    try {
      terrain = walkSurface(createTerrain(measured, water));
      streets.passesBelow = eliotUnderpass;
      streets.belowDeck = belowLongfellow;
    } catch (e) {
      console.warn("Invalid elevation grid. Showing level ground.", e);
    }
  }
  syncTerrain();
  // Pilot meshes carry an ID only. A reused ID cannot identify a single
  // footprint. The city meshes use their exact source row instead.
  byId = new Map();
  for (const b of B) byId.set(b[0], byId.has(b[0]) ? null : b);
  byRow = new Map(B.map((b) => [b[4], b]));
  // The same building must use the same study on both sides of the park
  // boundary. Only the row numbers ship with Walk, not the optional meshes.
  const bankRows = typeof OC_BANK_ROWS === "undefined" ? [] : OC_BANK_ROWS;
  waterfrontBuildings = bankRows.map(row => byRow.get(row)).filter(Boolean);
  nav = createNavigator(besideTracks(streets.paths));
  timeMachine = createTimeMachine($("timeMachine"), {
    change: applyLighting, aim: aimSky,
    live: () => {
      chooseSky("live");
      $("light").focus();
    },
    view: () => state.roof ? null : [(state.yaw / rad) % 360, state.tilt / rad],
  });
  const cityWalls = createWalls(B), annex = createWalls([towerBarrier()]);
  walls = {
    buildingAt: cityWalls.buildingAt,
    inside: (x, y) => cityWalls.inside(x, y) || (!state.plain && annex.inside(x, y)),
    reach: (...line) => state.plain ? cityWalls.reach(...line) : Math.min(cityWalls.reach(...line), annex.reach(...line)),
    move(x, y, dx, dy) {
      let end = cityWalls.move(x, y, dx, dy);
      if (state.plain) return end;
      if (westNear(x, y)) end = annex.move(x, y, end[0] - x, end[1] - y);
      if (!barriers || kaiju || !(onFoot() || cycling())) return end;
      return barriers.move(x, y, end, motion.feet ?? standingHeight(x, y));
    },
  };
  travelSurfaces = createSurfaces(streets);
  recovery = waterRecovery({ water, surfaces: travelSurfaces, blocked: walls.inside, supported: dryDeck });
  home = P.findIndex((p) => p[2] === "F_766939_2960510");
  if (drawingsReady) {
    await drawingsReady;
    fitDrawings();
  }
  $("loading").textContent = "Matching roof geometry to building footprints…";
  async function locate() {
    const view = skyView(new URLSearchParams(location.search));
    await locateStreet();
    if (view && timeMachine.active && !state.roof) {
      Object.assign(state, view);
      dirty = true;
    }
  }
  async function locateStreet() {
    if (walker.view !== preferredView) setWalkerView(preferredView, false);
    const withArt = artLink(location.href);
    if (withArt) {
      history.replaceState(null, "", withArt);
      $("publicArt").checked = true;
      switchArt(true);
    }
    const requestedHash = location.hash;
    await readPermitLink(new URLSearchParams(location.search));
    if (location.hash !== requestedHash) return;
    const [loc, ...modes] = requestedHash.slice(1).split("~");
    const stop = loc.startsWith("massave=") && avenuePlace(nav, loc.slice(8));
    if (stop) return goPlace(stop, true, true);
    if (loc === "street=brattle") return goPlace(brattleEnd(), true, true);
    const place=/^(place|street)=([a-z]+)$/.exec(loc);
    if(place&&placeFor(place[2]))return goPlace(placeFor(place[2]),place[1]==="street",true,
      Object.hasOwn(stops,modes[0])?modes[0]:"pleasant",
      modes.find(m=>["underground","below","block"].includes(m))||"");
    releasePlace(false);
    if(utilities.mode)setUnderground("",false);
    riverRoute=null;riverDesign=false;$("riverStop").value="";
    const plain = modes.includes("geometry");
    if (!plain && !fitted) {
      await readyDrawings();
      if (location.hash !== requestedHash) return;
    }
    state.plain = plain;
    state.roof = modes.includes("roof");
    if (loc.startsWith("wildlife=")) {
      const url = new URL(location.href);
      const habitat = enterHabitat(loc.slice(9), state, url);
      if (habitat) {
        $("wildlife").checked = true;
        if (url.href !== location.href) history.replaceState(null, "", url);
        // goPoint refreshes the controls and rebuilds the block once.
        return goPoint(habitat.x, habitat.y, { stop: habitat });
      }
    }
    if (loc === "dome") return goPoint(domeStop.x, domeStop.y, { stop: domeStop });
    const crossing = loc.startsWith("crossing=") && crossingView(loc.slice(9));
    if (crossing) return goPoint(crossing.x, crossing.y, { stop: crossing });
    const view = loc === "district=riverside-water" ? riverPortrait : loc.startsWith("district=") && districtStop(loc.slice(9));
    if (view && byRow.has(view.row)) return goPoint(view.x, view.y, { stop: view });
    const asked = loc.startsWith("art=") && await askedArt(loc.slice(4));
    if (location.hash !== requestedHash) return;
    if (asked) {
      if (!state.roof && !state.plain && pavementCloseup(asked.item, new URLSearchParams(location.search))) {
        setWalkerView("first", false);
      }
      await goPoint(asked.stop.x, asked.stop.y, { stop: asked.stop });
      if (location.hash !== requestedHash) return;
      if (publicArt.there(asked.item)) showArtCard(publicArt.withNeighbors(asked.item));
      else notice("Not here yet on the date you chose.");
      return;
    }
    if (loc === "yacht-club") {
      return goPoint(7485, -6580, { stop: { focus: [7470, -6910], yaw: 3.18, tilt: .045 } });
    }
    if (loc === "riverbend") return goPoint(-3716.99, -1971.95, { riverbend: true });
    const point = /^point=(-?\d{1,5}),(-?\d{1,5})$/.exec(loc);
    if (point) {
      const scope=modes.includes("routes")?"dry":modes.includes("networks")?"all":"wet";
      const layer=modes.find(m=>gridModes.includes(m)) || (scope!=="wet"?"utilities":"");
      await goPoint(+point[1],+point[2]);
      if(layer && focusB?.[0]===+point[1] && focusB[1]===+point[2]){
        pos=nav.nearest(+point[1],+point[2]);
        if(modes.includes("field") && pos.dist<2500){
          foot=[+point[1],+point[2]];
          await loadBlock(true);
          notice("Off-street view · nearest street shown · WASD to move",3800);
        }
        turnToPath();
        $("networkInferred").checked=!modes.includes("direct");
        network.subset=modes.includes("archive")?"archive":modes.includes("ducts")?"ducts":"";
        $("showWires").checked=$("networkWire").checked=!modes.includes("no-wires");
        setNetwork(layer,true,scope);
      }
      return;
    }
    const index = P.findIndex((p) => p[2] === loc);
    const { token, building: target } = linkedBuilding(modes, byRow, index);
    const mode = new URLSearchParams(location.search).get("envelope");
    setEnvelopeMode((index >= 0 || !loc) && (!token || target) && ["allowed", "compare"].includes(mode) ? mode : "");
    if (state.envelope && !modes.includes("street")) state.roof = true;
    await jump(index >= 0 ? index : home, true, target);
    if (location.hash !== requestedHash) return;
    if (target && selected === index) describe(target);
    else if (token) notice("This footprint could not be matched to the selected lot.");
    else if (state.envelope && P[selected]?.main) describe(P[selected].main);
  }
  // A shared Dome link selects its story during the first block build.
  // Adding options afterwards leaves the picker on Follow the clock.
  const selector = $("hackSelect");
  for (const h of hacks) selector.add(new Option(h.date.slice(-4) + " · " + h.title, h.id));
  await locate();
  controls(locate);
  updateBikeUI();
  // Rooftops and Geometry draw straight to the screen, which compile() already targets.
  if (!localView) {
    if (state.roof || state.plain) renderer.compile(city, cam);
    else await warmOpening();
  }
  clock.start();
  frame();
  if (new URLSearchParams(location.search).get("embed") === "1") embedMode();
  $("cover").hidden = true;
  if (!embedded && invite.has("room")) $("meet").open = true;
  review(canvas,fieldLight);
  await trips.startFromUrl();
  const station = new URLSearchParams(location.search).get("subway");
  if (station && !trips.visible && !ride && !embedded) openSubway(station);
}
start().catch(error);
