import { uploadSteps } from "./walk-upload.mjs";
import { seatEnvelopeGround } from "./envelope-ground.mjs";
import { showChecks } from "./site-checks.mjs";
import { scenarioPanel, wireProposal } from "./scenarios.mjs";
import { canopyLight, autumnVerge } from "./avenue-verge.mjs";
import { parkwayTraffic } from "./parkway-traffic.mjs";
import { streetsideLife } from "./streetside-life.mjs";
import { streetContact } from "./street-contact.mjs";
import { campusCanopy } from "./avenue-campus.mjs";
import { addDecks } from "./neighborhoods/decks.mjs";
import { useHouseShell, studyRoofs } from "./residential-studies.mjs";
import { projectSources } from "./commercial.mjs";
import { districtStops, districtStop, districtFocus } from "./district-stops.mjs";
import { gateOpenings, gates } from "./neighborhood-gates.mjs";
import { stationWork, districtStudy, districtSites, districtLayer, districtHeight } from "./districts.mjs";
import { studyFor } from "./avenue-catalog.mjs";
import { avenueStops, avenuePlace } from "./avenue-route.mjs";
import { photoLinks } from "./avenue-sources.mjs";
import { stride, walkDetail, avenueRange, streetDensity, shadowTile, needsBlock, outsideOverlap } from "./walk-visibility.mjs";
import { avenueDistance, onAvenue, avenueLayerSteps, skylineSteps, isAvenueStudy } from "./avenue.mjs";
import { places, placeFor, placeKey, matchPlaces, nearbyPlace, streetEntry } from "./places.mjs";
import { networkViewer, modes as gridModes } from "./city-layers.js";
import { utilityViewer, transparentStreet } from "./river-cutaway.js";
import { riverPatch, walkingHeight } from "./river-street.js";
import { bearing as riverYaw, grid as riverGrid, onBlock, sidewalk, stops } from "./river-route.mjs";
import { placeView } from "./place-view.js";
import { addHarvardSquare, drawnHere, oldPlaza, paveSquare, squareLamps, squareTrees, twinGlobe, yieldTraffic } from "./harvard-square.js";
import { nearHarvard, squareBuilding } from "./harvard-square-data.mjs";
import { addLandmarks, prepareStata, publishLandmarks, landmarkFor, landmarks } from "./campus/landmarks.mjs";
import { createFoundryFront, foundryDoor, foundryLot, foundryPhoto, foundryRow, oldFence,
  isFoundry, oldVestibule } from "./foundry.mjs";
import { reflectSky } from "./window-sky.js";
import { recordsFor } from "./walk-records.js";
import { setWallFinish } from "./oc-materials.js";
import { streetMaterials } from "./surfaces.js";
import { blockFinish, crossingView, neighborhoodMaterials } from "./walk-paving.mjs";
import { rampGradeSteps } from "./ramp-grades.mjs";
import { drawTactile } from "./tactile.mjs";
import { drawApproachSigns } from "./approach-signs.mjs";
import { afterRain, precipitation } from "./rain.js";
import { createLighting, lightName } from "./lighting.js";
import { watchLiveWeather } from "./live-weather.js";
import { createSkyMenu } from "./sky-menu.mjs";
import { createTimeMachine } from "./time-machine.mjs";
import { createTimedSky } from "./timed-sky.mjs";
import { createStarField } from "./sky-stars.mjs";
import { skyURL, skyView } from "./sky-clock.mjs";
import { streetscape } from "./intersection.js";
import { courtPlantings } from "./neighborhood-gardens.mjs";
import { dataFile, readCity } from "./context.js";
import { addressesByLot, addressList, createSearch, norm, placeAddressTip, splitAddress } from "./addresses.mjs";
import { bikeLink, linkedBuilding, lotLink, pointViewLink, searchedBuilding, viewLink, walkSettings, watchWalkLinks } from "./links.mjs";
import { envelopeMesh, envelopeNotes, envelopeSources } from "./envelope.mjs";
import { permitCard, permitLines, permitNamed, permitsFor, permitSites, permitSteps, permitURL } from "./permits.mjs";
import { permitModel } from "./permit-model.mjs";
import { massingFor, massingNotes } from "./massing.mjs";
import { massingModel } from "./massing-model.mjs";
import * as T from "three";
import earcut from "earcut";
import { createNavigator } from "./navigation.mjs";
import { faster, followTurn, turnLabel, walkRate } from "./walking.mjs";
import { alongPath, bearing, createWalls, look, rejoin, pressMovement } from "./roam.mjs";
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
import { finishNow, runSlices } from "./slices.mjs";
import { drawGroundSteps } from "./ground.js";
import { buildingSite, createTerrain, drapeGeometry, drapeGeometrySteps, drapeGroundSteps, drapeDetails, drapeSquareDetails, drapeProps, drapeTreeSteps, seatBuildingsSteps } from "./terrain.js";
import { materials, sky, clamp } from "./finishes.js";
import { housesSteps, ensureTiles, hasModel, setFacadeSharpness, shellInputs } from "./houses.js";
import { art } from "./architecture.js";
import { dispose, disposeMaterials } from "./dispose.js";
import { treeIndex, treeCard, treeHit } from "./tree-records.mjs";
import { generateTreeSteps, greenery } from "./green.js";
import { TRIANGLE_FLOATS } from "./building-geometry.mjs";
import { geometryJobs } from "./geometry-jobs.mjs";
import { riverPark, nearMemorial, memorialDistance, memorialRecords, illustrateBankSteps, localStreets } from "./memorial-layer.mjs";
import { selectPilot, buildPilot, mountPilot } from "./pilot.js";
import { streetViewURL, gridHeading } from "./streetlinks.mjs";
import { createTrips } from "./trips.js";
import { frameRide, rideHeading } from "./ride-camera.js";
import { walkBikes, roadway, buildingObstacles } from "./walk-bikes.js";
import { bikeCard } from "./bikes.js";
import { walkTrains, CONSISTS } from "./walk-trains.js";
import { staleReport, trainCard } from "./rail.js";
import { walkBuses, stopStatus } from "./walk-buses.js";
import { busCard } from "./bus.js";
import { carFreeData, version, viewName } from "./car-free.js";
import { furnishPlaza, nearSquare, pavePlaza, visiblePlaza } from "./walk-car-free.js";
import { walkStorefronts } from "./walk-storefronts.js";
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
let contact, life, traffic;
let streetMotion = false, streetTime = 0, streetWait = 0;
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
  byRow,
  pos,
  foot = null, // [east, north] after leaving the mapped centerline
  walls,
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
  held = new Set(),
  mapRoads = [],
  mapShapes = [],
  mapLots = [],
  statusTimer,
  lastStreet = "",
  lastUI = 0,
  pendingHUD = null,
  shownMap;
// Created with the other controls, after the opening view.
let skyMenu, timeMachine, timedSky, timedLook, updateStars;
let trips, ride, vehicleColor, bikes, bikesFailure = false;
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
// Live buses (viewer/walk-buses.js), loaded the same way.
let buses = null,
  busesLoading = null;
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
const vehicleAt = (x, y) => trainAt(x, y) || busAt(x, y) || stationAt(x, y);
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
  if (on) url.searchParams.set("buses", "1");
  else url.searchParams.delete("buses");
  if (persist) history.replaceState(null, "", url);
  if (on) {
    busesLoading ??= walkBuses(city, nav, terrain, { sky: lighting.windowSky, field: () => avenue?.field });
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
  if (on) url.searchParams.set("bikes", "1");
  else url.searchParams.delete("bikes");
  history.replaceState(null, "", url);
  if (on) bikes ??= walkBikes(city, nav, buildingObstacles(B), roadway(streets.roads), terrain);
  if (bikes) bikes.visible = on;
  if (!on) {
    bikesFailure = false;
    if (transitTip?.layer === bikes) showTrainCard(null);
  }
  dirty = true;
}

async function showTrains(on, persist = true) {
  const request = ++trainRequest;
  const url = new URL(location.href);
  if (on) url.searchParams.set("trains", "1");
  else url.searchParams.delete("trains");
  if (persist) history.replaceState(null, "", url);
  if (on) {
    trainsLoading ??= walkTrains(city, water, terrain, { sky: lighting.windowSky, field: () => avenue?.field });
    try {
      const loaded = await trainsLoading;
      if (request !== trainRequest || !$("trains").checked) return;
      trains = loaded;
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

async function followRide(target) {
  if (placeBusy || target.at?.length !== 2 || !target.at.every(Number.isFinite))
    return trips.stopFollowing("3D view unavailable here.");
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

function setup() {
  renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 700 ? 1.45 : 1.55));
  // On dense desktop displays the street view is already supersampled.
  // Avoid an additional multisample resolve above a full HD frame.
  contact = streetContact(renderer, { highDensityLimit: 2100000 });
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
  lighting = createLighting(sun, fill, skybox, city.fog, city.background);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(innerWidth < 700 ? 1024 : 2048);
  Object.assign(sun.shadow.camera, {
    left: -165,
    right: 165,
    bottom: -155,
    top: 155,
    near: 1,
    far: 650,
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = 0.08;
  sun.shadow.bias = -0.00046;
  mats = materials();
  // Oblique views down a street are the common case here. Eight samples keep slabs and siding crisp.
  sharpness = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  setFacadeSharpness(sharpness);
  for (const { mat } of Object.values(mats)) if (mat.map) mat.map.anisotropy = sharpness;
  for (const v of Object.values(mats)) v.mat.userData.shared = true;
  function size() {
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
  for (const p of [sun.position, sun.target.position]) p.y += terrain.elevationAt(x, y);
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
    Array.isArray(pilot) && !!pilot.length === !!input.sites.length,
);
const previousMaterials = new Set();
let inventory, treeRecords;
function blockTrees(x, y, along, local) {
  const ordered = [];
  const tree = (...point) => ordered.push(point);
  const maxTrees = innerWidth < 650 ? 50 : 85;
  const points = local.trees.filter(
    (p) => Math.abs(p[0] - 10 * x) < 3300 && Math.abs(p[1] - 10 * y) < 3300,
  );
  const distance = (a) => (a[0] / 10 - x) ** 2 + (a[1] / 10 - y) ** 2;
  points.sort((a, b) => distance(a) - distance(b));
  const detailed = points.slice(0, maxTrees);
  for (const p of detailed) tree(p[0] / 10, -p[1] / 10, p[2] || 11, false, ...(treeRecords.get(p) || []));
  // Retain a cheaper crown when a nearby tree drops out of the branch
  // budget, including streets outside the illustrated Avenue.
  const compact = innerWidth < 700;
  const nearTrees = new Set(detailed);
  const middle = local.trees.filter(p => !nearTrees.has(p) && distance(p) < 520 ** 2);
  middle.sort((a, b) => distance(a) - distance(b));
  for (const p of middle.slice(0, compact ? 150 : 300)) {
    tree(p[0]/10, -p[1]/10, p[2] || 11, true, ...(treeRecords.get(p) || []));
    nearTrees.add(p);
  }
  if (along) {
    campusCanopy({ tree }, x, y, compact);
    const farTrees = local.trees.filter(p => !nearTrees.has(p) &&
      distance(p) < (compact ? 720 : 1140) ** 2 && onAvenue(streets, p[0]/10, p[1]/10, 106));
    farTrees.sort((a, b) => distance(a) - distance(b));
    for (const p of farTrees.slice(0, compact ? 70 : 175))
      tree(p[0]/10, -p[1]/10, p[2] || 11, true, ...(treeRecords.get(p) || []));
  }
  return ordered;
}
async function loadBlock(force = false) {
  const center = blockCenter(at());
  if (!force && !needsBlock(center, anchor, pendingCenter)) return;
  pendingCenter = center;
  const [x, y] = center;
  const seq = ++stamp;
  building = true;
  canvas.setAttribute("aria-busy", "true");
  try {
    await buildBlock(seq, x, y, force);
  } finally {
    if (seq === stamp) {
      building = false;
      pendingCenter = null;
      canvas.removeAttribute("aria-busy");
    }
  }
  // Movement or a view change may have shifted the center while waiting.
  if (seq === stamp && !localView) {
    const [cx, cy] = blockCenter(at());
    if (Math.hypot(cx - x, cy - y) > stride) return loadBlock();
  }
}
// The Carleton podium and tower are already modeled for Memorial Drive.
// They have no base height in Walk. Let those same designs meet the
// completed station on Main Street, respecting both visibility controls.
const carleton = new Map((typeof OC_CARLETON === "undefined" ? [] : OC_CARLETON).map(b => [b[0], b]));
async function buildBlock(seq, x, y, force) {
  const bank = !state.plain && state.memorial && nearMemorial(x, y);
  const station = !bank && !state.plain && state.districts && state.memorial &&
    byRow.has(17920) && near(byRow.get(17920).box, x, y, 750);
  const [missing, records] = await Promise.all([
    ensureTiles(x, y), bank ? memorialRecords() : station ? carleton : null,
  ]);
  if (seq !== stamp) return;
  // Planned buildings take the place of today's footprints. A lot cleared for a zoning
  // estimate shows the estimate alone.
  const standing = (state.plain ? [] : await approvedNear(x, y)).filter((m) => cleared < 0 || m.lot !== cleared);
  if (seq !== stamp) return;
  const stage = { g: new T.Group(), h: new T.Group(), t: new T.Group() };
  const steps = assembleBlockSteps(seq, x, y, force, bank, station, missing, records, stage, standing);
  try {
    if (force) finishNow(steps);
    else await runSlices(steps, () => seq === stamp);
  } finally {
    if (stage.g !== ground) {
      stage.district?.dispose();
      stage.street?.field.texture.dispose();
      dispose(stage.g);
      dispose(stage.h);
      dispose(stage.t);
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
  const group = B.filter((b) => near(b.box, x, y, 760) && keep(b));
  const detail = !state.plain && state.textured;
  if (detail) surfaces ??= streetMaterials(mats, innerWidth < 650 ? 512 : 1024, sharpness);
  const along = !state.plain && state.avenue && onAvenue(streets, x, y, avenueRange);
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
  const distantSites = new Map();
  const frontages = !state.plain && state.districts
    ? districtSites(group, x, y, innerWidth < 700, hasModel, drawnHere, distantSites) : null;
  yield;
  const points = state.plain ? [] : blockTrees(x, y, along, local);
  courtPlantings(frontages, {
    tree: (...point) => points.push(point),
    shrub: (...point) => points.push(["shrub", ...point]),
  }, x, y, innerWidth < 700);
  // Only movement can keep drawing the previous block. Opening the page,
  // jumping to a distant camera or changing modes must never wait on a worker.
  const pending = !force && points.length && requestTrees(seq, points);
  const stata = !force && !state.plain && prepareStata(group, solids,
    () => new Worker("walk/stata-worker.js?v=@@STATA@@"));
  // Four of the pilot sites also have a street study. Choose a single
  // owner before either generator emits walls, and leave the pilot alone
  // if a building ID no longer identifies one and only one footprint.
  const studies = along ? group.filter(studyFor) : [];
  const omit = along ? new Set(studies.filter(b => byId.get(b[0]) === b).map(b => b[0])) : null;
  const sites = state.plain ? [] : selectPilot(x, y, 485, omit).filter(({ id }) => {
    const b = byId.get(id);
    return !b || keep(b);
  });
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
      isFoundry(b) || landmarkFor(b) || (along && isAvenueStudy(b)) || (harvard && drawnHere(b)), walkDetail);
    if (far.length || sites.length) buildings = requestBuildings(seq, { houses: far, sites }, transfer);
  }
  yield;
  const riverWork = riverDesign && !state.plain ? riverPatch(x,y) : null;
  const fittings = yield* drawGroundSteps(g, local, water, x, y, nextMats, riverWork, along, bank, false, harvard ? twinGlobe : undefined, finish);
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
    paveSquare(g, x, y, finished);
    squareLamps(g, streets.lights);
  }
  if (plaza) pavePlaza(g, plaza, nextMats);
  // Capture only the pavement meshes. The shared AO canvas still belongs
  // to the visible block until this one is ready to take its place.
  const pavement = { children: g.children.slice(), userData: g.userData };
  if (fittings) g.add(fittings);
  const surfaceCount = g.children.length;
  const foundry = !state.plain && hasModel(foundryRow) && group.find(isFoundry);
  const study = foundry ? { building: foundry, omitVertex: oldVestibule } : null;
  yield;
  if (!state.plain) streetscape(g, streets, x, y, fixtures,
    (...run) => (foundry && oldFence(...run)) || oldPlaza(...run) || stationWork(frontages, ...run),
    gateOpenings(frontages, gates));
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
    renderer, force ? null : () => new Worker("walk/finish-worker.js?v=@@FINISH@@")) : null;
  // Killian Court can span the edge of the loaded block. Keep its far wings
  // out of the background wall batch as well.
  const loaded = nextBankRows ? new Set(group) : null;
  if (loaded) for (const row of nextBankRows) loaded.add(byRow.get(row));
  yield;
  const context = {
    all: cleared < 0 && !gone.size ? B : B.filter(keep), near: loaded ? [...loaded] : group, x, y, group: h,
    mobile: innerWidth < 700, displayHeight: state.districts ? (b) => districtHeight(b, frontages) : undefined,
  };
  const street = stage.street = along
    ? yield* avenueLayerSteps({
        ...context, streets, ground: g, mats: fixtures,
        sky: lighting.windowSky, fineRange: walkDetail.trim, textured: detail, square: harvard,
      })
    : null;
  const nextSkyline = street ? street.skyline :
    state.plain || !state.avenue ? null : yield* skylineSteps(context);
  // The bridge reads flat water and fence heights before the block moves onto terrain.
  yield* drapeGroundSteps(pavement, terrain, x, y);
  yield;
  drapeProps(g, terrain, surfaceCount);
  yield;
  if (fittings) drapeDetails(fittings, terrain);
  if (street) drapeDetails(street.life, terrain);
  if (!sites.length && buildings) prepared = yield buildings;
  const buffers = pending ? yield pending : null;
  yield;
  const remaining = nextBankRows ? ordinary.filter(b => !nextBankRows.has(b[4])) : ordinary;
  // The Avenue draws its own named fronts, so the Square adds only the buildings it leaves out.
  const squareStart = h.children.length;
  const mine = harvard ? addHarvardSquare(h, remaining, x, y, nextMats, finished, along ? isAvenueStudy : null) : remaining;
  if (harvard) drapeSquareDetails(h, squareStart, terrain);
  yield;
  const nextDistrict = stage.district = districtLayer({
    sites: frontages, group: h, near: group, streets, x, y, ground: g, walk: nextMats.walk, terrain,
    sky: lighting.windowSky, mobile: innerWidth < 700, fineRange: walkDetail.trim, field: street?.field,
    riseAt: terrain.enabled ? (b, east, north) => {
      if (!terrainSites.has(b)) terrainSites.set(b, buildingSite(b, terrain, streets));
      return terrain.elevationAt(east, north) - terrainSites.get(b).base;
    } : undefined,
  });
  yield;
  const appearances = new Map();
  yield* housesSteps(h, mine, pilot, nextMats, state.plain, streets, x, y, study, street, prepared?.shells, nextDistrict, walkDetail, appearances, distantSites);
  yield;
  if (!state.plain && (nextBankRows || pilot.size))
    studyRoofs(h, byId, byRow, nextBankRows, records, x, y);
  yield;
  const aprons = nextDistrict?.finish();
  if (aprons) aprons.geometry = yield* drapeGeometrySteps(aprons.geometry, terrain, [x, y]);
  yield;
  street?.finish();
  yield;
  // The roof heights and painted signs are private to this block. Submit
  // each texture while the previous block is still visible. Cancellation
  // releases them through the same material and field cleanup as a swap.
  if (!force) {
    for (const map of [street?.field.texture ?? nextDistrict?.field.texture,
      street?.lettering, nextDistrict?.lettering]) {
      if (!map) continue;
      renderer.initTexture(map);
      yield;
    }
  }
  yield* seatBuildingsSteps(h, terrain, { find: (row) => byRow.get(row), byId: (id) => byId.get(id),
    streets, mats: nextMats, plain: state.plain, appearances, sites: terrainSites });
  // These seat themselves, so they join after the City's buildings have moved onto the ground.
  for (const m of planned)
    h.add(m.shape ? massingModel(m.shape, m.lot, terrain) : permitModel(m, finishGlass, terrain));
  yield;
  if (!state.plain) {
    addDecks(h, ordinary, terrain, streets, x, y);
    yield;
    const flora = greenery(T, t, 0, { castShadows: true });
    flora.finish(buffers ?? (yield* generateTreeSteps(T, points, 0, true)));
    if (plaza) {
      const added = greenery(T, t, 0, { castShadows: true });
      if (harvard && finished) for (const [east, north] of squareTrees()) added.tree(east, -north, 8);
      const furnitureStart = h.children.length;
      for (const [east, north] of furnishPlaza(h, plaza, group)) added.tree(east, -north, 9);
      drapeSquareDetails(h, furnitureStart, terrain);
      added.finish();
    }
    yield;
    yield* drapeTreeSteps(t, terrain);
    canopyLight(t);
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
  const paintGround = detail ? yield* surfaces.prepare(pavement, group, x, y) : null;
  yield;
  // Three would otherwise scan every new vertex for culling during the
  // first visible frame. Prepare those bounds in the same movement slices.
  if (!force) {
    const unbounded = [];
    for (const group of [g, h, t]) group.traverse(mesh => {
      if (!mesh.isMesh || !mesh.frustumCulled) return;
      const target = mesh.isInstancedMesh ? mesh : mesh.geometry;
      if (!target.boundingSphere) unbounded.push(target);
    });
    for (const target of unbounded) {
      if (!target.boundingSphere) target.computeBoundingSphere();
      yield;
    }
    // Rooftop panning hides the trees. A transit ride still uses street level.
    yield* uploadSteps(renderer, state.roof && !ride?.pose ? [g, h] : [g, h, t]);
  }
  // The AO canvas and the active materials are shared with the visible
  // block. From here through publication never give up the main thread.
  // Sky or weather can change while the geometry is being prepared.
  if (!state.plain) {
    lighting.tintTrees(t);
    if (street?.brookTrees) lighting.tintTrees(street.brookTrees);
  }
  paintGround?.();
  for (const [b, appearance] of appearances) Object.assign(b, appearance);
  groundMats = street?.mats ?? nextMats;
  art.on.value = detail ? 1 : 0;
  if (detail) nearestFirst(g, h);
  disposeMaterials(previousMaterials);
  evening?.dispose(previousMaterials);
  publishLandmarks(h);
  evening = null;
  district?.dispose();
  district = nextDistrict;
  avenue?.field.texture.dispose();
  // Publish the river, picking rows and block together after any pending
  // worker job. A newer camera can supersede this block while it waits.
  if (bank && !river) {
    river = riverPark(city, true);
    drapeDetails(river, terrain);
  }
  if (river) river.visible = bank;
  lighting.corridor(!state.plain);
  bankRows = nextBankRows;
  avenue = street;
  skyline = nextSkyline;
  transparentStreet(ground,null);
  xrayGround(false,ground);
  // Three releases a shader program when its last material is disposed.
  // Drop old geometry now, but let the next draw reuse matching programs.
  // A second swap before that draw still retains at most one block.
  dispose(ground, previousMaterials);
  dispose(solids, previousMaterials);
  dispose(trees, previousMaterials);
  ground = g;
  // Keep the URL preference when a plan or Geometry hides estimates.
  $("stopSigns").disabled = !illustratedStreet;
  $("stopSigns").checked = illustratedStreet && state.stopSigns;
  solids = h;
  hideTreeCard();
  trees = t;
  trees.visible = !state.roof;
  ids = pilot;
  city.add(g, h, t);
  placed = new Set(planned.map((m) => m.id));
  if (trains?.visible && trains.xray) xrayGround(true, g);
  anchor = [x, y];
  shadowCenter = shadowTile(...blockCenter(at()));
  shadowAt(...shadowCenter);
  mapRoads = streets.paths.filter((r) => near(r.box, x, y, 555));
  mapShapes = group.filter((b) => near(b.box, x, y, 555));
  mapLots = P.filter((p) => near(p.box, x, y, 555));
  dirty = true;
  lastUI = 0;
  if (missing) notice(tileNotice);
  else if ($("notice").textContent === tileNotice) $("notice").hidden = true;
  if (!$("detail").hidden && chosen) describe(chosen);
  else if (!$("detail").hidden) showPermits();
}
function updateMap(s) {
  const size = 344,
    center = 172,
    k = 0.49;
  ctx.clearRect(0, 0, size, size);
  ctx.fillStyle = "#f9f7ee";
  ctx.fillRect(0, 0, size, size);
  ctx.save();
  ctx.translate(center - k * s.x, center + k * s.y);
  ctx.scale(k / 10, -k / 10);
  function path(r, close) {
    ctx.moveTo(r[0], r[1]);
    for (let i = 2; i < r.length; i += 2) ctx.lineTo(r[i], r[i + 1]);
    if (close) ctx.closePath();
  }
  ctx.fillStyle = "#dfe5d7";
  ctx.strokeStyle = "#bccbbd";
  ctx.lineWidth = 10;
  for (const p of mapLots) {
    ctx.beginPath();
    for (const poly of p[8]) for (const r of poly) path(r, true);
    ctx.fillStyle = P[selected] === p ? "#ffcf86" : "#dfe5d7";
    ctx.fill("evenodd");
    ctx.stroke();
  }
  ctx.beginPath();
  for (const p of mapShapes) for (const poly of p[3]) for (const r of poly) path(r, true);
  ctx.fillStyle = "#9faeac";
  ctx.fill("evenodd");
  ctx.beginPath();
  for (const p of mapRoads) path(p[1], false);
  ctx.strokeStyle = "#fffef7";
  ctx.lineWidth = 152;
  ctx.stroke();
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
  for(const site of places){
    const x=center+k*(site.origin[0]-s.x),y=center-k*(site.origin[1]-s.y);
    if(Math.hypot(x-center,y-center)<28||Math.hypot(x-center,y-center)>152)continue;
    ctx.fillStyle="#176e7b";ctx.strokeStyle="white";ctx.lineWidth=4;
    ctx.beginPath();ctx.arc(x,y,12,0,2*Math.PI);ctx.fill();ctx.stroke();
  }
  if (sites) for (const { lot } of sites) {
    const x = center + k * (P[lot][3] - s.x), y = center - k * (P[lot][4] - s.y);
    if (Math.hypot(x - center, y - center) > 152) continue;
    ctx.fillStyle = "#176e7b";
    ctx.strokeStyle = "white";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(x, y, 11, 0, 2 * Math.PI);
    ctx.fill();
    ctx.stroke();
  }
  shownMap = s;
}
function updateHUD(s) {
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
  renderer.setPixelRatio(Math.min(devicePixelRatio,innerWidth<700?1.45:1.55));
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
  if (river) {
    dispose(river);
    river = null;
  }
  if (envelope) seatEnvelope();
  if (rebuild && ground) loadBlock(true).catch(error);
  dirty = true;
}
function setNetwork(next,update=true,scope){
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
function draw() {
  if(localView){
    disposeMaterials(previousMaterials);
    localView.render(state);
    refreshHUD(localView.sample());
    dirty=false;
    return;
  }
  // A ride, a trip change, or a return to the sidewalk can jump miles.
  // Never render the new camera against the previous neighborhood.
  if (pendingCenter && ground && outsideOverlap(blockCenter(at()), anchor)) return;
  if (utilities.mode&&!utilities.valid(at())) setUnderground("");
  const wet = !state.plain && (state.light === "rain" || liveLook?.precipitation === "rain");
  parcelOverlay();
  // Following a vehicle temporarily borrows the street camera without
  // changing the visitor's rooftop setting when the trip ends.
  const roof = state.roof && !ride?.pose;
  if (trees.visible === roof) {
    trees.visible = !roof;
    renderer.shadowMap.needsUpdate = true;
  }
  if (!ride?.pose) fitEnvelope();
  if (shops) shops.visible = $("shops").checked && !roof;
  const s = at(),
    dx = Math.sin(state.yaw),
    dy = Math.cos(state.yaw);
  if (ride?.pose) {
    cam.near = STREET_NEAR;
    cam.up.set(0, 1, 0);
    if (!document.body.dataset.riding) document.body.dataset.riding = ride.rail ? "train" : "bus";
    frameRide(cam, ride, $("tripPanel").getBoundingClientRect(), innerWidth, innerHeight);
  } else if (roof) {
    // On a phone the shrunken card covers the top half, so step back and set the building below it.
    const covered = innerWidth < 650 && !$("detail").hidden && $("detail").classList.contains("compact");
    const pivot = focusB || [s.x, s.y],
      range = state.range * (covered ? 1.4 : 1),
      hor = range * Math.cos(state.angle),
      below = covered ? range * 0.2 : 0,
      level = terrain.elevationAt(...pivot) + (envelope ? envelopeHeight / 2 : 15),
      x = pivot[0] - dx * hor,
      y = pivot[1] - dy * hor;
    if (cam.near !== 4) {
      cam.near = 4; // Finer depth steps keep paint above the ground from far away
      cam.updateProjectionMatrix();
    }
    cam.up.set(0, 1, 0);
    // Stay clear of a hill behind the camera.
    cam.position.set(x, Math.max(range * Math.sin(state.angle) + level, terrain.elevationAt(x, y) + 30), -y);
    cam.lookAt(pivot[0] + dx * below, level + below * 0.35, -pivot[1] - dy * below);
  } else {
    if (cam.near !== STREET_NEAR) {
      cam.near = STREET_NEAR;
      cam.updateProjectionMatrix();
    }
    const riding = bikeActive();
    const eyeY = terrain.elevationAt(s.x, s.y) + (riding ? BIKE_EYE_HEIGHT + bike.bob : WALK_EYE_HEIGHT);
    cam.up.set(0, 1, 0);
    // Keep the eye at the same elevation when comparing the two views.
    const floor = ((riverDesign&&!state.plain) || onRiverWalk()) ? walkingHeight(s.x,s.y) : 0;
    cam.position.set(s.x, eyeY+floor, -s.y);
    const dip = riding ? bike.brakeDip * 0.012 : 0;
    cam.lookAt(s.x + dx, eyeY + floor + Math.tan(state.tilt - dip), -s.y - dy);
    const roll = riding ? cameraRoll(bike.lean, wet) : 0;
    if (roll) cam.rotateZ(roll);
  }
  yieldTraffic(roof ? null : s, solids);
  lighting.setFog(state.plain, roof);
  if (avenue) avenue.life.visible = !roof;
  if (skyline) skyline.visible = !roof;
  const longView = (avenue || river?.visible) && !roof;
  if (river?.visible) {
    river.userData.autumn.value = state.light === "autumn";
    // The same clock holds the water still during reduced-motion redraws.
    riverStreets.riverWater().uniforms.time.value = streetTime;
  }
  const leaves = ground.userData.leaves;
  if (leaves) leaves.visible = !!avenue && !roof && state.light === "autumn" &&
    !state.plain && !utilities.mode && !network.mode;
  if (!state.plain && !roof &&
      ["day", "morning", "golden", "springAfterRain", "autumn"].includes(state.light)) {
    // A vehicle can enter the blend while the corridor model is still loading.
    const distance = Math.min(state.avenue ? avenueDistance(streets, s.x, s.y) : Infinity,
      state.memorial ? memorialDistance(s.x, s.y) : Infinity);
    city.fog.density = streetDensity(city.fog.density, distance, state.light === "springAfterRain");
  }
  const far = state.plain || roof ? 1450 : 2200;
  if (cam.far !== far) {
    cam.far = far;
    cam.updateProjectionMatrix();
  }
  skybox.position.copy(cam.position);
  const [cx, cy] = blockCenter(s);
  // Recalculate for a new viewpoint, even if the clock is paused.
  if (timedLook && Math.hypot(cx - timedLook.x, cy - timedLook.y) > 30) applyLighting();
  const tile = shadowTile(cx, cy);
  if (tile[0] !== shadowCenter[0] || tile[1] !== shadowCenter[1]) {
    shadowCenter = tile;
    shadowAt(...tile);
  }
  const { x: eastFt, z: southFt } = cam.position, y0 = terrain.elevationAt(eastFt, -southFt);
  if (drops) drops.material.uniforms.street.value.set(y0, ...terrain.slopeAt(eastFt, -southFt));
  streetMotion = !!longView && !state.plain && !utilities.mode && !network.mode &&
    !(trains?.visible && trains.xray) && $("activity").checked;
  if (streetMotion) {
    const areas = { terrain, avenue: !!avenue, memorial: !!river?.visible };
    life ??= streetsideLife(city, pocket.matches);
    life.update(cam, streetTime, areas);
    if (!$("buses").checked) {
      traffic ??= parkwayTraffic(city, pocket.matches, lighting.windowSky.towardSun.value);
      traffic.update(cam, streetTime, areas);
    }
  }
  if (!streetMotion && life) life.group.visible = false;
  if ((!streetMotion || $("buses").checked) && traffic) traffic.group.visible = false;
  // The pavement mirror and the main view must share the current wire layer.
  network.syncOverhead(s, !localView && !roof && (!state.plain || network.mode) &&
    !utilities.mode && !riverDesign, avenue?.life.userData, terrain, previousMaterials);
  const glow = wet || liveLook?.nightFactor > 0 || timedLook?.nightFactor > 0;
  // The transparent X-ray copies have no mirror sampler.
  const reflective = wet && !utilities.mode && !network.mode && !(trains?.visible && trains.xray);
  if (evening && (!glow || evening.wet !== reflective)) {
    evening.dispose();
    evening = null;
  }
  if (glow) {
    evening ??= afterRain(city, renderer, ground, solids, groundMats, skybox, reflective);
    evening.beforeDraw(cam, y0, terrain.enabled ? terrain.normalAt(eastFt, -southFt) : undefined);
  }
  if(network.mode)network.render(renderer,cam,s,state,ground,skybox,avenue?.life.userData,river?.visible);
  else if(utilities.mode)utilities.render(renderer,cam,s,state,ground,solids,trees,skybox);
  else contact.draw(city, cam, !roof && state.grade && !state.plain &&
    !pocket.matches && !wet && state.light !== "live" && !timedLook);
  disposeMaterials(previousMaterials);
  refreshHUD(s);
  dirty = false;
}
function bikeActive() {
  return state.bike && !state.roof && !localView && !ride;
}
function syncMusic() {
  const light = liveLook?.name ?? state.light;
  const quiet = ["rain", "blueHourEmber"].includes(light);
  const mix = bikeActive() ? "ride" : quiet ? "evening" : light === "morning" ? "morning" : "walk";
  const music = $("music");
  if (music.getAttribute("mix") !== mix) music.setAttribute("mix", mix);
}
function updateBikeUI() {
  const active = bikeActive();
  if ($("bike").classList.contains("on") !== active) syncMusic();
  $("bike").classList.toggle("on", active);
  $("bike").setAttribute("aria-pressed", String(active));
  $("bikeRig").hidden = !active || !state.showBars;
  $("bikeSpeed").hidden = !active;
  $("faster").hidden = active;
  if (active) {
    const mph = Math.round(speedMph(bike.speed));
    if (mph !== lastMph) {
      lastMph = mph;
      $("bikeSpeed").textContent = mph + " mph";
    }
    const pose = rigPose(bike);
    $("bikeRig").style.transform =
      `translate3d(calc(-50% + ${pose.x.toFixed(1)}px), ${pose.y.toFixed(1)}px, 0) ` +
      `rotate(${pose.roll.toFixed(2)}deg) scale(${pose.scale.toFixed(4)})`;
    $("bikeWheel").setAttribute("transform", `rotate(${pose.wheel.toFixed(2)} 420 196)`);
    $("bikeTread").setAttribute("d", treadPath(bike.wheelPhase));
  }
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
  if (on && localView) releasePlace();
  if (on && state.roof) changeView(false);
  if (on) {
    setWalk(false);
    if (!state.bike && Math.cos(ang(at().dx, at().dy) - state.yaw) < Math.cos(1.1)) turnToPath();
  }
  state.bike = on;
  clearBike();
  history.replaceState(null, "", bikeLink(location.href, on));
  if (on && announce) {
    canvas.focus({ preventScroll: true });
    notice($("pedal").offsetWidth
      ? "Hold Pedal to ride · Drag to steer · Hold Brake to stop"
      : "W/S to pedal and brake · Shift to sprint · A/D to steer · B for bell", 4200);
  }
  dirty = true;
}
function soundBell() {
  if (!bikeActive()) return;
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
  if (run) {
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
function step(feet) {
  if(placeBusy||localStep(feet))return;
  if (!$("turns").hidden) closeTurnMenu();
  if(onRiverWalk()&&!pendingTurn&&!state.roof)return stepRiver(feet);
  const prev = at();
  if (state.roof) foot = null;
  if (foot) {
    const result = rejoin(walls, foot, nav.sample(pos), feet);
    if (result.blocked) {
      setWalk(false);
      pauseRide();
      notice("Building in the way. Use WASD to go around it or tap the map to return to the street.");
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
  focusB = null;
  if (Math.hypot(next.x - prev.x, next.y - prev.y) < 0.0001) {
    setWalk(false);
    if (!held.size) notice("End of this route. Reverse direction or select a nearby street.");
    return;
  }
  if (next.name !== prev.name || next.dx !== prev.dx || next.dy !== prev.dy) {
    let change = ang(next.dx, next.dy) - ang(prev.dx, prev.dy);
    state.yaw += Math.atan2(Math.sin(change), Math.cos(change));
  }
  closeDetails();
  if (Math.hypot(next.x - anchor[0], next.y - anchor[1]) > stride) loadBlock().catch(error);
  dirty = true;
}
// Held keys and the wheel move relative to the camera, not the street.
const farthest = 700; // ft from any mapped street
function roam(dir, feet) {
  if (placeBusy) return;
  if (localView) {
    const way = alongPath(localView.path, localView.d, dir);
    if (way) localStep(way * feet, false);
    return;
  }
  const s = at(),
    from = state.roof && focusB ? focusB : [s.x, s.y],
    step = [dir[0] * feet, dir[1] * feet];
  const next = state.roof ? [from[0] + step[0], from[1] + step[1]] : walls.move(...from, ...step);
  if (Math.hypot(next[0] - from[0], next[1] - from[1]) < 0.0001) return;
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
function frame() {
  const dt = Math.min(clock.getDelta(), 0.093);
  if(placeBusy || $("course").open){requestAnimationFrame(frame);return}
  timeMachine.tick();
  if(localView?.animate(dt))dirty=true;
  if (bikeActive()) {
    // Pedal along the selected route until the junction. Steering takes over immediately.
    if (pendingTurn && (bikeMouseYaw || bikeInput(held).steer)) clearTurn();
    const s = at(),
      prevYaw = state.yaw,
      out = stepBike(bike, {
        held,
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
  } else if (!ride) {
    if (held.has("ArrowLeft")) {
      state.yaw -= 1.25 * dt;
      dirty = true;
    }
    if (held.has("ArrowRight")) {
      state.yaw += 1.25 * dt;
      dirty = true;
    }
    const dir = bearing(held, state.yaw);
    if (dir) roam(dir, dt * walkRate(state, 1));
    else if (state.auto) step(dt * walkRate(state, 0));
  }
  if (trains?.visible && !localView && ((trainWait += dt) > (ride?.rail ? 1 / 30 : 0.1) || (ride?.rail && !ride.pose))) {
    trainWait = 0;
    const s = at(), target = ride?.rail ? ride.target : null;
    const [x, y] = target && !ride.pose ? target.at : [s.x, s.y];
    const n = trains.update(x, y, target, vehicleColor);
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
  if (buses?.visible && !localView) {
    const s = at(), target = ride && !ride.rail ? ride.target : null;
    const [x, y] = target && !ride.pose ? target.at : [s.x, s.y];
    const n = buses.update(x, y, target, vehicleColor);
    if (buses.error && !busFailure) notice("Live buses unavailable. Retrying automatically.");
    busFailure = !!buses.error;
    if ($("placeSettings").open) busStatus();
    expireTransitTip(buses, n);
    if (buses.changed) dirty = true;
  }
  advanceRide(dt);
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
  // Keep idle views cheap. Resume with the same stride when returning from
  // a menu, a hidden tab or any of the analytical layers.
  if (!localView && streetMotion && !document.hidden && !reducedMotion.matches) {
    // An empty frustum must still advance until the next passer-by arrives.
    const interval = life.active || traffic?.group.visible ? 1 / 18 : .4;
    streetTime += dt;
    streetWait += dt;
    if (streetWait >= interval) dirty = true;
    if (dirty) streetWait = 0;
  }
  const weatherFrame = liveLook && animateWeather(dt);
  if (dirty) draw();
  else {
    if (pendingHUD) refreshHUD(pendingHUD);
    if (weatherFrame) { if(utilities.mode || network.mode)draw();else renderer.render(city, cam); }
  }
  requestAnimationFrame(frame);
}
function closeDetails() {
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
  if (ride) trips.stopFollowing();
  if(roof && network?.mode)setNetwork("");
  if (state.roof === roof) return;
  showTrainCard(null);
  state.roof = roof;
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
function applyLighting() {
  syncMusic();
  if (timeMachine?.active) {
    timedSky ??= createTimedSky(lighting);
    timedLook = timedSky(timeMachine.instant, ...blockCenter(at()));
    timeMachine.report(timedLook);
  } else timedLook = null;
  if (timedLook?.nightFactor > 0) {
    updateStars ??= createStarField(skybox, () => dataFile("walk/sky-stars.json.gz"),
      () => { dirty = true; }, () => notice("Stars unavailable. Reopen Time Machine to retry."));
  }
  updateStars?.(timedLook, renderer.getPixelRatio());
  renderer.shadowMap.enabled = lighting.set(state.light, state.plain, innerWidth < 700, timedLook ?? liveLook);
  if (trees) {
    lighting.tintTrees(trees);
    if (avenue?.brookTrees) lighting.tintTrees(avenue.brookTrees);
    aimSun(...shadowCenter);
  }
  renderer.shadowMap.needsUpdate = true;
  dirty = true;
}
function syncLighting() {
  timeMachine.show(state.light === "time" && !state.plain && !localView);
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
async function goPoint(x, y, { address = "", building, riverbend = false, stop, transitStop = false } = {}) {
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
  if (!riverbend && !stop) history.replaceState(null, "", viewLink(point, state));
  await loadBlock(true);
  if (focusB !== target || !trees) return;
  trees.visible = !state.roof;
  if (!riverbend && !stop && !transitStop) notice((address || "Map location") + " · City map point, no lot", 2300);
  dirty = true;
}
async function jump(i, initial = false, targetRow, address) {
  trips?.close();
  if(network?.mode)setNetwork("",false);
  releasePlace(false);
  setWalk(false);
  clearBike();
  clearTurn();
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
  await loadBlock(true);
  if (selected !== i || !trees) return;
  trees.visible = !state.roof;
  if (!initial && dist <= 470)
    notice((address || p[0] || p[1]) + " · " + (state.roof ? "Roof view" : "From " + s.name), 2300);
  if (!p.main && (!initial || state.envelope)) describeLot(i);
  else if (!initial && state.envelope) describe(target);
  // Open the card on arrival when a lot has permits, from the street as well as the roof.
  loadPermits().then((all) => {
    if (selected !== i || localView || !$("detail").hidden || !permitsFor(all, p[2]).length) return;
    if (p.main?.[5][0]?.[0] === i) describe(p.main);
    else describeLot(i);
    $("detail").classList.add("arrival");
  }, (e) => console.warn("Building permits unavailable", e));
  dirty = true;
}
// Every selection gets its own destination node. A slow fetch for a previous
// building cannot overwrite the current card, including after loading a block.
async function reportEvidence(panel, b, p) {
  const { events, profiles, unavailable } = await recordsFor(b, p);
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
  if (!state.plain && b.business?.peak) {
    for (const [label,url] of projectSources(b[4])) {
      const source = append("a", label + " ↗");
      source.href = url;
      source.target = "_blank";
      source.rel = "noopener noreferrer";
    }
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
let doors = new Map();
function showAddresses() {
  const el = $("lotAddresses"), p = P[chosen?.[5][0]?.[0]];
  if (el && p) el.innerHTML = addressList(doors.get(p[2]), p[0], clean);
}
function describe(b) {
  trips?.close();
  const changedBuilding = chosen !== b;
  if (changedBuilding) $("detail").classList.remove("arrival");
  chosen = b;
  setWalk(false);
  const p = P[b[5][0]?.[0]],
    site = p?.[0] || "Structure " + b[0],
    model = b[6],
    material = b[7];
  const pilot = ids.has(b[0]),
    matched = !!model && hasModel(b[4]);
  const line = (a, v) => "<dt>" + a + "</dt><dd>" + clean(v) + "</dd>";
  const landmark = !state.plain && landmarkFor(b);
  const foundry = !state.plain && isFoundry(b) && matched;
  const redrawn = !state.plain && !avenue?.affected.has(b[4]) && squareBuilding(b);
  const facade = !state.plain && avenue?.affected.get(b[4]);
  const exterior = !state.plain && district?.affected.get(b[4]);
  const notes = exterior ? clean(exterior.name) + " · Illustrated façade. Windows, finishes and entrances are approximate. " +
    (exterior.height ? "Illustrated height " + fmt(exterior.height) + " ft" +
      (exterior.peak ? " at base, with an upper volume at " + fmt(exterior.peak) + " ft" : "") + ". " : "") +
    (exterior.sourcePeak !== undefined && exterior.peak
      ? "An illustrated upper volume reaches " + fmt(exterior.peak) +
        " ft above grade. The City model shows an earlier construction stage. " : "") +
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
    clean(!state.plain && b[4] === 17977 && b.business?.peak ? "585 Kendall Street" : foundry ? "The Foundry · " + site : landmark ? landmark.title : redrawn ? redrawn.name || site : site) +
    "</h2>" +
    (redrawn ? '<p class="campusLinks"><a href="' + clean(redrawn.source) + '" target="_blank" rel="noopener">See the drawings and photos ↗</a></p>' : "") +
    (landmark ? '<p class="campusLinks"><a href="' + landmark.url + '">Explore ' + landmark.place +
      ' in 3D →</a>' + (landmark.id === "668-32" ?
      ' <a href="campus/?site=mit&view=tunnels">See the tunnels →</a>' : '') + '</p>' : "") +
    '<div id="lotAddresses"></div>' +
    (p ? '<div id="permits"></div>' : "") +
    (p ? '<div id="envelope"></div>' : "") +
    (b[2] === "BLDG" ? '<div id="walkEvidence" aria-live="polite"></div>' : "") +
    "<dl>" +
    (landmark || (!state.plain && b[4] === 17977 && b.business?.peak) ? line("Parcel address",site) : "") +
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
  if (!state.plain && !pilot && b.windows) html += line("Window layout", "Illustrative");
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
  else if (display)
    flags.push("Height unknown. The " + display.peak.toFixed(2) + " ft thickness only marks the footprint.");
  const work = solids?.userData.commercialDetails?.get(b[4]);
  if (work && !state.plain) {
    flags.push("Commercial details are illustrative. FY2027 parcel use does not establish current tenants.");
    if (work.equipment)
      flags.push("Equipment follows 2018 City rooftop outlines. Heights and finishes are approximate.");
  }
  const joinery = solids?.userData.housingDetails?.get(b[4]);
  if (joinery && !state.plain) {
    if (joinery.pitch) flags.push("The illustrated " + joinery.pitch +
      " roof follows the assessor category. Its slopes and orientation are estimates.");
    flags.push("Windows, woodwork and exterior colors are illustrative. Parcel use may cover multiple buildings.");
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
    '<div id="refs">';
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
// Even-odd test, so a ring inside a polygon counts as a hole. Lots use tenths of a foot.
function covers(p, x, y) {
  let inside = false;
  if (near(p.box, x / 10, y / 10, 0))
    for (const r of p[8].flat())
      for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2)
        if (r[i + 1] > y !== r[j + 1] > y && x < ((r[j] - r[i]) * (y - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) inside = !inside;
  return inside;
}
function pick(x, y) {
  if(localView){
    notice("Choose City streets to select buildings and inspect parcels.",2100);
    return;
  }
  if(utilities.pick(ray,x,y,cam))return;
  ray.setFromCamera(new T.Vector2((2 * x) / innerWidth - 1, 1 - (2 * y) / innerHeight), cam);
  if(network.pick(ray))return;
  const wall = envelope && state.envelope === "allowed" ? ray.intersectObject(envelope, true)[0]?.distance : undefined;
  const walls = ray.intersectObject(solids, true);
  if (!state.roof && !network.mode && !utilities.mode && inventory) {
    const record = treeHit(ray, trees, Math.min(wall ?? Infinity, walls[0]?.distance ?? Infinity));
    if (record !== undefined) {
      showTreeCard(treeCard(inventory, record), x, y);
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
    const tunnels = !query || (query.length >= 3 && ["tunnels", "mittunnels", "statatunnels", "mit", "stata"].some(name => name.startsWith(query)));
    const matches=matchPlaces(query);
    // A named place is a real match. Skip spelling suggestions, such as State St for Stata.
    if ((hits[0]?.corrected || hits[0]?.nearby) && (campus.length || tunnels || matches.length)) hits = [];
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
    if (campus.length || tunnels) {
      const link = (url, name, label) => '<button data-campus="' + url + '">' + name + '<small>' + label + '</small></button>';
      const items = campus.map(l => link(l.url,l.title,l.place)).join("") +
        (tunnels ? link("campus/?site=mit&view=tunnels","MIT tunnels","Cutaway") : "");
      list.innerHTML = (query ? "" : "<span>Explore a campus</span>") + items + (hits.length ? list.innerHTML : "");
    }
    if(matches.length){
      const items=matches.map(p=>'<button data-place="'+p.id+'">'+p.title+'<small>'+p.hint+'</small></button>').join("");
      list.innerHTML='<span>Walk here</span>'+items+(hits.length||campus.length||tunnels?list.innerHTML:"");
    }
    fitSearch();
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
      if (btn.dataset.place)goPlace(placeFor(btn.dataset.place)).catch(error);
      else if (btn.dataset.campus) location.assign(btn.dataset.campus);
      else {
        const { lot, label, building, point } = found[+btn.dataset.hit];
        if (point) return void goPoint(...point, { address: label, building }).catch(error);
        jump(lot, false, searchedBuilding(B, { building, lot }), label).catch(error);
      }
    }
  };
  document.addEventListener("pointerdown", (e) => {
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
    if (!captured()) $("mouseLook").checked = false;
    if (captured())
      notice(
        bikeActive()
          ? "W/S to pedal and brake · Shift to sprint · Mouse to steer · B for bell · Esc to exit"
          : "WASD to walk · Click a building for details · Esc to release the mouse",
      );
  });
  document.addEventListener("mousemove", (e) => {
    if (!captured() || state.roof || placeBusy) return;
    const prevYaw = state.yaw;
    Object.assign(state, look(state, e.movementX, e.movementY));
    if (bikeActive()) bikeMouseYaw += state.yaw - prevYaw;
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
  canvas.onpointerdown = (e) => {
    if (captured()) {
      if (e.button === 0) {
        immediate();
        setWalk(false);
        pauseRide();
        if (!utilities.mode && !network.mode &&
            selectVehicle(vehicleAt(innerWidth / 2, innerHeight / 2), innerWidth / 2, innerHeight / 2)) return;
        const sign = !utilities.mode && !network.mode && shopAt(innerWidth / 2, innerHeight / 2);
        if (sign) showShopCard(sign);
        else pick(innerWidth / 2, innerHeight / 2);
        if (sign || chosen) notice("Press Esc to use the panel.");
      }
      return;
    }
    // Browsers reject pointer capture once a lock is pending, so take it first.
    canvas.setPointerCapture(e.pointerId);
    if (ride) {
      pointer = [e.clientX, e.clientY, ride.orbit, ride.elevation];
      return;
    }
    if (!utilities.mode && !network.mode && $("mouseLook").checked && e.pointerType === "mouse" && e.button === 0 && !state.roof) capture();
    pointer = [e.clientX, e.clientY, state.yaw, state.roof ? state.angle : state.tilt];
  };
  canvas.onpointerleave = (e) => {
    if (e.pointerType === "mouse") showTrainCard(null);
  };
  let hoverWait = 0;
  canvas.onpointermove = (e) => {
    if (!pointer) {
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
      ride.elevation = clamp(pointer[3] + dy * 0.004, -0.38, 0.92);
      dirty = true;
      return;
    }
    const prevYaw = state.yaw;
    state.yaw = pointer[2] - dx * 0.005;
    if (bikeActive()) bikeMouseYaw += state.yaw - prevYaw;
    if (state.roof) state.angle = clamp(pointer[3] + dy * 0.004, 16 * rad, 84 * rad);
    else state.tilt = clamp(pointer[3] + dy * 0.004, -1.05, 1.32);
    dirty = true;
  };
  canvas.onpointerup = (e) => {
    if (pointer && !capturing && Math.hypot(e.clientX - pointer[0], e.clientY - pointer[1]) < 5) {
      setWalk(false);
      immediate();
      pauseRide();
      const car = !utilities.mode && !network.mode && vehicleAt(e.clientX, e.clientY);
      const sign = !utilities.mode && !network.mode && !car && shopAt(e.clientX, e.clientY);
      if (car) selectVehicle(car, e.clientX, e.clientY);
      else if (ride) trips.stopFollowing();
      else if (sign) showShopCard(sign);
      else {
        showTrainCard(null);
        pick(e.clientX, e.clientY);
      }
    }
    pointer = null;
  };
  canvas.onpointercancel = () => (pointer = null);
  canvas.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      setWalk(false);
      if (ride) ride.zoom = clamp(ride.zoom * Math.exp(e.deltaY * 0.002), 0.57, 3.2);
      else if (state.roof) state.range = clamp(state.range * Math.exp(e.deltaY * 0.002), 80, envelope ? 950 : 480);
      else {
        const feet = clamp(-e.deltaY * 0.065, -24, 24);
        roam(bearing(new Set(["w"]), state.yaw), feet);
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
    if ($("timeMachine").contains(e.target)) return;
    if (e.key === "Escape") {
      if (skyMenu.isOpen) return skyMenu.close(true);
      for (const menu of [$("views"), $("placeSettings")]) {
        if (menu.open) {
          menu.open=false;
          menu.querySelector("summary").focus();
          return;
        }
      }
    }
    if (
      ($("views").open && $("views").contains(e.target)) ||
      ($("placeSettings").open && $("placeSettings").contains(e.target)) ||
      skyMenu.isOpen ||
      ($("lightPicker").contains(e.target) && e.defaultPrevented) ||
      (e.target.type === "range" && e.key.startsWith("Arrow")) ||
      (e.target.type === "number" && e.key !== "Escape") ||
      (e.target === $("riverStop") && e.key !== "Escape") ||
      e.target === q ||
      list.contains(e.target) ||
      e.metaKey ||
      e.ctrlKey ||
      e.altKey
    )
      return;
    if (e.key === "Escape") {
      if (trips.visible) return trips.close();
      if(network.selected){network.clear();return;}
      if(network.mode){setNetwork("");return;}
      if(utilities.selected){utilities.clear();dirty=true;return;}
      if(utilities.mode){setUnderground("");return;}
      closeTurnMenu();
      closeDetails();
      setWalk(false);
      clearBike();
    }
    if (e.key === "Shift" && !e.repeat) held.add("Shift");
    if (pressMovement(held, key(e), e.repeat)) {
      e.preventDefault();
      if (!e.repeat) {
        if (ride) trips.stopFollowing();
        setWalk(false);
      }
    }
    if (bikeActive() && key(e) === "b" && !e.repeat) {
      e.preventDefault();
      soundBell();
    }
    if (e.key === " ") {
      if (bikeActive() && (e.target === canvas || e.target === document.body)) {
        e.preventDefault();
        if (!e.repeat) held.add(" ");
      } else if (e.target === canvas) {
        e.preventDefault();
        if (!e.repeat) $("walk").click();
      }
    }
  });
  addEventListener("keyup", (e) => held.delete(key(e)));
  addEventListener("blur", () => {
    setWalk(false);
    clearBike();
    pointer = null;
  });
  $("close").onclick = closeDetails;
  for (const menu of [$("views"), $("placeSettings")]) {
    menu.addEventListener("toggle", () => {
      if (!menu.open) return;
      setWalk(false);
      clearBike();
      closeTurnMenu();
      list.replaceChildren();
      skyMenu.close();
      (menu.id === "views" ? $("placeSettings") : $("views")).open=false;
    });
    menu.addEventListener("focusout", e => {
      if (e.relatedTarget && !menu.contains(e.relatedTarget)) menu.open=false;
    });
  }
  const compact = matchMedia("(max-width: 790px)");
  function fitDisplay(){
    if (compact.matches) $("citySettings").prepend($("style"));
    else $("toolbar").insertBefore($("style"), $("placeSettings"));
  }
  compact.addEventListener("change", fitDisplay);
  fitDisplay();
  $("walk").onclick = () => {
    if (ride) trips.stopFollowing();
    if (state.roof) changeView(false);
    if (state.bike) setBike(false, false);
    if (!localView && !state.auto && Math.cos(ang(at().dx, at().dy) - state.yaw) < Math.cos(1.1)) turnToPath();
    setWalk(!state.auto);
  };
  $("bike").onclick = () => {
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
  $("prev").onclick = () => {
    setWalk(false);
    clearBike();
    step(-28);
  };
  $("next").onclick = () => {
    setWalk(false);
    clearBike();
    step(28);
  };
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
  async function style(value) {
    if (value === state.plain) return;
    state.plain = value;
    updateLink();
    showMode();
    setWalk(false);
    await loadBlock(true);
    if (chosen && (landmarkFor(chosen) || isFoundry(chosen) || squareBuilding(chosen) || districtStudy(chosen))) describe(chosen);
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
  $("shops").onchange = (e) =>
    showShops(e.target.checked).catch((err) => {
      console.error(err);
      e.target.checked = false;
      showShops(false);
      notice("Local places could not load.");
    });
  function restoreLayers(params) {
    // X-ray is also a saved preference when trains are off. Restoring it
    // must not trigger the click handler that turns trains on.
    const xray = params.get("xray") === "1";
    $("xray").checked = xray;
    for (const name of ["trains", "buses", "shops", "bikes"]) {
      const control = $(name), on = params.get(name) === "1";
      if (control.checked === on) continue;
      control.checked = on;
      control.onchange({ target: control });
    }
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
  $("activity").onchange = () => { dirty = true; };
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
    if (state.stopSigns) url.searchParams.set("stops", "1");
    else url.searchParams.delete("stops");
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
    if (!shownMap) return;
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
let home;
async function start() {
  // Start the opening block's mesh requests alongside city data, for any parcel link.
  // A parcel id is its point in state-plane feet, F_<x + 761000>_<y + 2963000> in
  // walk coordinates (median offset exactly that across all 12,920 parcels). loadBlock
  // shares the in-flight tile promises and retries any failed requests.
  const opening = /^F_(\d{6})_(\d{7})$/.exec(location.hash.slice(1).split("~")[0] || "F_766939_2960510");
  if (opening) void ensureTiles(+opening[1] - 761000, +opening[2] - 2963000);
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
  let cityData;
  [cityData, sidewalkData, inventory, paintData] = await Promise.all([
    readCity(), supplement("walk/sidewalks.json.gz?v=@@SIDEWALKS@@"),
    supplement("walk/tree-inventory.json.gz?v=@@TREE_INVENTORY@@"),
    supplement("walk/neighborhood-paint.json.gz?v=@@PAINT@@"),
  ]);
  ({ P, B, water, streets } = cityData);
  treeRecords = treeIndex(streets.trees, inventory);
  const measured = await elevation;
  if (measured) {
    try {
      terrain = createTerrain(measured, water);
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
  nav = createNavigator(streets.paths);
  timeMachine = createTimeMachine($("timeMachine"), {
    change: applyLighting, aim: aimSky,
    live: () => {
      chooseSky("live");
      $("light").focus();
    },
    view: () => state.roof ? null : [(state.yaw / rad) % 360, state.tilt / rad],
  });
  walls = createWalls(B);
  home = P.findIndex((p) => p[2] === "F_766939_2960510");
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
    state.plain = modes.includes("geometry");
    state.roof = modes.includes("roof");
    const crossing = loc.startsWith("crossing=") && crossingView(loc.slice(9));
    if (crossing) return goPoint(crossing.x, crossing.y, { stop: crossing });
    const view = loc.startsWith("district=") && districtStop(loc.slice(9));
    if (view && byRow.has(view.row)) return goPoint(view.x, view.y, { stop: view });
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
  await locate();
  controls(locate);
  updateBikeUI();
  if(!localView)renderer.compile(city, cam);
  clock.start();
  frame();
  $("cover").hidden = true;
  await trips.startFromUrl();
}
start().catch(error);
