import { places, placeFor, placeKey, matchPlaces, nearbyPlace, streetEntry } from "./places.mjs";
import { placeView } from "./place-view.js";
import { addLandmarks, landmarkFor, landmarks } from "./campus/landmarks.mjs";
import { createFoundryFront, foundryDoor, foundryLot, foundryPhoto, foundryRow, oldFence,
  isFoundry, oldVestibule } from "./foundry.mjs";
import { reflectSky } from "./window-sky.js";
import { recordsFor } from "./walk-records.js";
import { setWallFinish, trialTextures } from "./oc-materials.js";
import { streetMaterials } from "./surfaces.js";
import { afterRain, precipitation } from "./rain.js";
import { createLighting, lightName } from "./lighting.js";
import { watchLiveWeather, resolveLiveLook } from "./live-weather.js";
import { streetscape } from "./intersection.js";
import { dataFile, readCity } from "./context.js";
import { addressesByLot, addressList, createSearch, norm, placeAddressTip, splitAddress } from "./addresses.mjs";
import { linkedBuilding, lotLink, searchedBuilding } from "./links.mjs";
import * as T from "three";
import earcut from "earcut";
import { createNavigator } from "./navigation.mjs";
import { faster, followTurn, readPace, turnLabel, walkRate } from "./walking.mjs";
import { alongPath, bearing, createWalls, look, rejoin } from "./roam.mjs";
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
import { drawGround } from "./ground.js";
import { materials, sky, clamp } from "./finishes.js";
import { houses, ensureTiles, hasModel } from "./houses.js";
import { dispose } from "./dispose.js";
import { greenery } from "./green.js";
import { addPilot } from "./pilot.js";
import { streetViewURL, gridHeading } from "./streetlinks.mjs";
import { walkTrains } from "./walk-trains.js";
import { trainCard } from "./rail.js";
import { walkBuses } from "./walk-buses.js";
import { walkGrandJunction } from "./walk-gj.js";
import { busCard } from "./bus.js";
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
const city = new T.Scene(),
  cam = new T.PerspectiveCamera(61, 1, 0.35, 1450),
  clock = new T.Clock(false),
  ray = new T.Raycaster();
let renderer,
  lighting,
  liveLook,
  stopWeather,
  drops,
  evening,
  skybox,
  mats,
  surfaces,
  groundMats,
  nav,
  streets,
  water,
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
  pace: readPace(new URLSearchParams(location.search).get("pace")),
  grade: (new URLSearchParams(location.search).get("grade") ?? "film") === "film",
  textures: trialTextures(location.search),
  textured: new URLSearchParams(location.search).get("surfaces") !== "basic",
  light: lightName(new URLSearchParams(location.search).get("light")),
  auto: false,
  bike: new URLSearchParams(location.search).get("bike") === "1",
  showBars: true,
};
let bike = createBikeState(),
  bikeMouseYaw = 0,
  lastMph = -1,
  bellTimer;
let anchor = [Infinity, Infinity],
  stamp = 0,
  building = false,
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
const at = () => {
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
  busesLoading = null,
  busCount = 0;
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
// A train car or a bus under the pointer, trains first.
const vehicleAt = (x, y) => trainAt(x, y) || busAt(x, y);
function showTrainCard(info, x, y) {
  const tip = $("trainTip");
  if (!info) return void (tip.hidden = true);
  if (info.bus) return showCard(busCard(info.route, info.vehicle), x, y);
  const route = trains.data.routes.find((r) => r.id === info.route);
  const card = trainCard({ fleet: trains.fleet, vehicle: info.vehicle, routeName: route?.name || info.route, car: info,
    where: info.depth != null ? "Underground, about " + Math.round(info.depth) + " ft down"
      : info.height != null ? "Elevated, about " + Math.round(info.height) + " ft up" : "" });
  showCard(card, x, y);
}
function showCard(card, x, y) {
  const tip = $("trainTip");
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
  g?.traverse((o) => {
    if (!o.isMesh) return;
    if (on && !o.userData.solidMaterial) {
      o.userData.solidMaterial = o.material;
      const see = (m) => Object.assign(m.clone(), { transparent: true, opacity: 0.16, depthWrite: false });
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
function shopAt(x, y) {
  if (!shops?.visible || localView) return null;
  ray.setFromCamera(new T.Vector2((2 * x) / innerWidth - 1, 1 - (2 * y) / innerHeight), cam);
  return shops.pick(ray);
}
function showShopCard(items) {
  closeDetails();
  setWalk(false);
  $("trainTip").hidden = true;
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
      inside: (p) => walls.inside(...p), date: shopDate });
    try {
      const loaded = await shopsLoading;
      if (request !== shopRequest || !$("shops").checked) return;
      shops = loaded;
    } catch (err) {
      if (request !== shopRequest) return;
      shopsLoading = null;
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
async function showBuses(on) {
  const request = ++busRequest;
  const url = new URL(location.href);
  if (on) url.searchParams.set("buses", "1");
  else url.searchParams.delete("buses");
  history.replaceState(null, "", url);
  if (on) {
    busesLoading ??= walkBuses(city, nav);
    try {
      const loaded = await busesLoading;
      if (request !== busRequest || !$("buses").checked) return;
      buses = loaded;
    } catch (err) {
      if (request !== busRequest) return;
      busesLoading = null;
      throw err;
    }
    const s = at();
    busCount = buses.update(s.x, s.y);
  }
  if (buses) buses.visible = on;
  if (!on) {
    busFailure = false;
    $("trainTip").hidden = true;
  }
  dirty = true;
}
async function showGrandJunction(on) {
  const url = new URL(location.href);
  if (on) url.searchParams.set("gj", "1");
  else url.searchParams.delete("gj");
  history.replaceState(null, "", url);
  if (on) {
    gjLoading ??= walkGrandJunction(city, water);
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
  dirty = true;
}
async function showTrains(on) {
  const request = ++trainRequest;
  const url = new URL(location.href);
  if (on) url.searchParams.set("trains", "1");
  else url.searchParams.delete("trains");
  history.replaceState(null, "", url);
  if (on) {
    trainsLoading ??= walkTrains(city, water);
    try {
      const loaded = await trainsLoading;
      if (request !== trainRequest || !$("trains").checked) return;
      trains = loaded;
    } catch (err) {
      if (request !== trainRequest) return;
      trainsLoading = null;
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
    $("trainTip").hidden = true;
    xrayGround(false);
  }
  dirty = true;
}
function setup() {
  renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 700 ? 1.45 : 1.55));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  city.background = new T.Color("#cfe6ee");
  city.fog = new T.FogExp2("#e7e8dc", 0.0039);
  skybox = sky(city);
  skybox.scale.setScalar(1.32);
  const sun = new T.DirectionalLight();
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
function notice(s, lasting = 3800) {
  clearTimeout(statusTimer);
  $("notice").textContent = s;
  $("notice").hidden = false;
  statusTimer = setTimeout(() => ($("notice").hidden = true), lasting);
}
function shadowAt(x, y) {
  lighting.aim(x, y);
  renderer.shadowMap.needsUpdate = true;
}
let shadowCenter = [Infinity, Infinity];
function blockCenter(s) {
  return state.roof && focusB ? focusB : [s.x, s.y];
}
async function loadBlock(force = false) {
  const s = at(),
    [x, y] = blockCenter(s);
  if (!force && (building || Math.hypot(x - anchor[0], y - anchor[1]) < 155)) return;
  const seq = ++stamp;
  building = true;
  const missing = await ensureTiles(x, y);
  if (seq !== stamp) return;
  const g = new T.Group(),
    h = new T.Group(),
    t = new T.Group();
  const group = B.filter((b) => near(b.box, x, y, 760));
  const detail = !state.plain && state.textured;
  if (detail) surfaces ??= streetMaterials(mats, innerWidth < 650 ? 512 : 1024);
  groundMats = detail ? surfaces.mats : mats;
  drawGround(g, streets, water, x, y, groundMats);
  if (detail) surfaces.bake(g, group, x, y);
  const foundry = !state.plain && hasModel(foundryRow) && group.find(isFoundry);
  const study = foundry ? { building: foundry, omitVertex: oldVestibule } : null;
  if (!state.plain) streetscape(g, streets, x, y, mats, foundry ? oldFence : null);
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
  const pilot = state.plain ? new Set() : addPilot(h, x, y, 485, finishGlass);
  houses(h, addLandmarks(h, group, state.plain), pilot, groundMats, state.plain, streets, x, y, study);
  if (!state.plain) {
    const flora = greenery(T, t, 0, { castShadows: true });
    const maxTrees = innerWidth < 650 ? 50 : 85;
    const points = streets.trees.filter(
      (p) => Math.abs(p[0] - 10 * x) < 3300 && Math.abs(p[1] - 10 * y) < 3300,
    );
    const distance = (a) => (a[0] / 10 - x) ** 2 + (a[1] / 10 - y) ** 2;
    points.sort((a, b) => distance(a) - distance(b));
    for (const p of points.slice(0, maxTrees)) flora.tree(p[0] / 10, -p[1] / 10, p[2] || 11);
    flora.finish();
    lighting.tintTrees(t);
  }
  evening?.dispose();
  evening = null;
  dispose(ground);
  dispose(solids);
  dispose(trees);
  ground = g;
  solids = h;
  trees = t;
  trees.visible = !state.roof;
  ids = pilot;
  city.add(g, h, t);
  if (trains?.visible && trains.xray) xrayGround(true, g);
  if (embedGhost) ghostBuildings(true);
  anchor = [x, y];
  building = false;
  shadowAt(x, y);
  shadowCenter = [x, y];
  mapRoads = streets.paths.filter((r) => near(r.box, x, y, 555));
  mapShapes = group.filter((b) => near(b.box, x, y, 555));
  mapLots = P.filter((p) => near(p.box, x, y, 555));
  dirty = true;
  lastUI = 0;
  if (missing) notice("Some city models could not load. Showing footprint volumes here.");
  if (!$("detail").hidden && chosen) describe(chosen);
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
  ctx.rotate(state.yaw);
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
  shownMap = s;
}
function updateHUD(s) {
  syncPlaces(s);
  updateMap(s);
  if (s.name !== lastStreet) {
    lastStreet = s.name;
    $("search").placeholder = localView ? "Find a place" : s.name ? s.name : "Find a parcel";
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
          g,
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
  if(mark)mark.visible = state.roof;
}
// A short local walk is connected to a street, never part of the street graph.
let localView=null,placeBusy=false,nearby=null;
const placeHash=p=>"#place="+placeKey(p);
function syncPlaces(s){
  const p=localView?.place;
  const next=p||nearbyPlace(s);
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
function localStep(feet){
  if(!localView)return false;
  const old=localView.sample();
  localView.d+=localView.dir*feet;
  if(localView.d<0||localView.d>localView.path.length){
    releasePlace();
    notice("Continuing on "+at().name,1700);
    return false;
  }
  const next=localView.sample();
  state.yaw+=Math.atan2(Math.sin(next.yaw-old.yaw),Math.cos(next.yaw-old.yaw));
  state.tilt=clamp(state.tilt+next.tilt-old.tilt,-1.05,1.32);
  dirty=true;
  return true;
}
async function goPlace(place,onStreet=false,initial=false){
  if(placeBusy)return;
  setWalk(false);clearBike();held.clear();clearTurn();
  const same=localView?.place.id===place.id;
  const resume=!onStreet&&nearby?.id===place.id&&!state.roof?pos:null;
  const match=same&&place.id==="central"
    ? {distance:localView.d,dir:localView.dir,yaw:state.yaw,tilt:state.tilt}
    : null;
  const hash=onStreet?"#street="+place.id:placeHash(place);
  releasePlace(false);
  placeBusy=true;
  $("placeSettings").open=false;
  $("search").blur();$("search").value="";$("results").replaceChildren();
  $("detail").hidden=true;$("notice").hidden=true;
  $("cover").hidden=false;$("loading").textContent="Opening "+place.title+"…";
  state.roof=false;state.plain=false;selected=-1;focusB=null;chosen=null;
  pos=resume||streetEntry(nav,place);
  if(!resume)foot=null;
  $("atlas").href="Cambridge.html";
  turnToPath();
  if(place.id==="alewife"&&!place.model&&!onStreet){
    const s=at();
    state.yaw=ang(place.origin[0]-s.x,place.origin[1]-s.y);
  }
  showMode();
  if(!initial&&location.hash!==hash) history.pushState(null,"",hash);
  try{
    await loadBlock(true);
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
    localView.render(state);
    refreshHUD(localView.sample());
    dirty=false;
    return;
  }
  const wet = !state.plain && (state.light === "rain" || liveLook?.precipitation === "rain");
  parcelOverlay();
  if (shops) shops.visible = $("shops").checked && !state.roof;
  const s = at(),
    dx = Math.sin(state.yaw),
    dy = Math.cos(state.yaw);
  if (state.roof) {
    const pivot = focusB || [s.x, s.y],
      hor = state.range * Math.cos(state.angle);
    cam.up.set(0, 1, 0);
    cam.position.set(
      pivot[0] - dx * hor,
      state.range * Math.sin(state.angle) + 15,
      -pivot[1] + dy * hor,
    );
    cam.lookAt(pivot[0], 15, -pivot[1]);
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
    const riding = bikeActive();
    const eyeY = riding ? BIKE_EYE_HEIGHT + bike.bob : WALK_EYE_HEIGHT;
    cam.up.set(0, 1, 0);
    cam.position.set(s.x, eyeY, -s.y);
    const dip = riding ? bike.brakeDip * 0.012 : 0;
    cam.lookAt(s.x + dx, eyeY + Math.tan(state.tilt - dip), -s.y - dy);
    const roll = riding ? cameraRoll(bike.lean, wet) : 0;
    if (roll) cam.rotateZ(roll);
  }
  lighting.setFog(state.plain, state.roof);
  // The story page frames wider rooftop views, so its embedded view uses thinner haze.
  if (state.roof && document.body.classList.contains("embed")) city.fog.density *= 0.45;
  skybox.position.copy(cam.position);
  const [cx, cy] = blockCenter(s);
  if (Math.hypot(cx - shadowCenter[0], cy - shadowCenter[1]) > 86) {
    shadowAt(cx, cy);
    shadowCenter = [cx, cy];
  }
  const glow = wet || (embedNight || liveLook)?.nightFactor > 0;
  if (evening && (!glow || evening.wet !== wet)) {
    evening.dispose();
    evening = null;
  }
  if (glow) {
    evening ??= afterRain(city, renderer, ground, solids, groundMats, skybox, wet);
    evening.beforeDraw(cam);
  }
  renderer.render(city, cam);
  refreshHUD(s);
  dirty = false;
}
function bikeActive() {
  return state.bike && !state.roof && !localView;
}
function updateBikeUI() {
  const active = bikeActive();
  const engaged = state.bike && !localView;
  $("bike").classList.toggle("on", engaged);
  $("bike").setAttribute("aria-pressed", String(engaged));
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
  held.clear();
  clearBike();
  dirty = true;
}
function clearBike() {
  held.delete("pedal");
  held.delete("brake");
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
  const url = new URL(location.href);
  if (on) url.searchParams.set("bike", "1");
  else url.searchParams.delete("bike");
  history.replaceState(null, "", url);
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
  ringBell();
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
  let s = at();
  state.yaw = ang(s.dx, s.dy);
  state.tilt = 5 * rad;
  focusB = null;
  dirty = true;
}
function step(feet) {
  if(placeBusy||localStep(feet))return;
  if (!$("turns").hidden) closeTurnMenu();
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
  if (Math.hypot(next.x - anchor[0], next.y - anchor[1]) > 155) loadBlock().catch(error);
  dirty = true;
}
// Held keys and the wheel move relative to the camera, not the street.
const farthest = 700; // ft from any mapped street
function roam(dir, feet) {
  if (placeBusy) return;
  if (localView) {
    const way = alongPath(localView.path, localView.d, dir);
    if (!way) return;
    const { length } = localView.path,
      d = localView.d + way * feet;
    const oldYaw = localView.sample().yaw;
    localView.d = clamp(d, 0, length);
    state.yaw += localView.sample().yaw - oldYaw;
    if (d !== localView.d) notice("End of this path. Choose City streets to keep exploring.", 1700);
    dirty = true;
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
  if (Math.hypot(next[0] - anchor[0], next[1] - anchor[1]) > 155) loadBlock().catch(error);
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
  if(placeBusy){requestAnimationFrame(frame);return}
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
        if (Math.hypot(next[0] - anchor[0], next[1] - anchor[1]) > 155) loadBlock().catch(error);
      } else {
        bike = { ...bike, speed: 0 };
      }
      dirty = true;
    } else if (out.active || Math.abs(out.yaw - prevYaw) > 1e-6) {
      dirty = true;
    }
    if (dirty || out.active) updateBikeUI();
  } else {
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
  if (trains?.visible && !localView && (trainWait += dt) > 0.1) {
    trainWait = 0;
    const s = at(), n = trains.update(s.x, s.y);
    if (trains.error && !trainFailure) notice("Live trains unavailable. Retrying automatically.");
    trainFailure = !!trains.error;
    if ((!n && !busCount) || trainFailure) $("trainTip").hidden = true;
    if (n || trainCount) dirty = true;
    trainCount = n;
  }
  if (shops && $("shops").checked && !localView && !state.roof) {
    const s = at();
    shops.visible = true;
    if (shops.update(s.x, s.y)) {
      if (!$("detail").hidden) refreshPlaces($("parcel"), shopDate());
      dirty = true;
    }
  }
  if (gj?.visible && !localView) {
    gj.update();
    dirty = true;
  }
  if (buses?.visible && !localView) {
    const s = at(), n = buses.update(s.x, s.y);
    if (buses.error && !busFailure) notice("Live buses unavailable. Retrying automatically.");
    busFailure = !!buses.error;
    if ((!n && !trainCount) || busFailure) $("trainTip").hidden = true;
    if (buses.changed) dirty = true;
    busCount = n;
  }
  const weatherFrame = liveLook && animateWeather(dt);
  if (dirty) draw();
  else {
    if (pendingHUD) refreshHUD(pendingHUD);
    if (weatherFrame) renderer.render(city, cam);
  }
  requestAnimationFrame(frame);
}
function closeDetails() {
  $("detail").hidden = true;
  if (!chosen) return;
  chosen = null;
  updateLink();
}
function updateLink() {
  if (P[selected]) history.replaceState(null, "", lotLink(selected, P[selected][2], state, chosen, matched));
}
function changeView(roof) {
  if (state.roof === roof) return;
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
  if (Math.hypot(x - anchor[0], y - anchor[1]) > 155) loadBlock(true).catch(error);
  updateLink();
  if (!roof && focusB) {
    const s = at();
    state.yaw = ang(focusB[0] - s.x, focusB[1] - s.y);
  }
  dirty = true;
}
function targetPos(x, y, name) {
  const defaultPos = nav.nearest(x, y);
  if (!name) return defaultPos;
  const n = norm(name.replace(/^[0-9.]+[a-zA-Z]?(?:-[0-9]+[a-zA-Z]?)?\s+/, ""));
  if (!n || n === norm(streets.paths[defaultPos.i][0])) return defaultPos;
  let winner = null;
  for (let i = 0; i < streets.paths.length; i++) {
    const r = streets.paths[i];
    if (norm(r[0]) !== n) continue;
    const a = r[1];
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
  renderer.shadowMap.enabled = embedNight
    ? lighting.set("live", false, innerWidth < 700, embedNight)
    : lighting.set(state.light, state.plain, innerWidth < 700, liveLook);
  if (trees) {
    lighting.tintTrees(trees);
    lighting.aim(...shadowCenter);
  }
  renderer.shadowMap.needsUpdate = true;
  dirty = true;
}
function syncLighting() {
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
  $("light").value = state.light;
  $("lightPicker").hidden = state.plain;
  $("surfaces").checked = state.textured;
  $("surfaces").disabled = state.plain;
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
async function goPoint(x, y, address = "", building) {
  releasePlace(false);
  setWalk(false);
  clearBike();
  clearTurn();
  $("detail").hidden = true;
  $("search").value = "";
  $("results").replaceChildren();
  selected = -1;
  chosen = null;
  const target = (focusB = [x, y]);
  approach(x, y, splitAddress(address).street);
  const s = at();
  state.yaw = ang(x - s.x, y - s.y);
  const height = (building && byId.get(building)?.[1]) || 0;
  state.tilt = clamp(Math.atan2(height * 0.42 - 5, Math.hypot(x - s.x, y - s.y)), 0.04, 0.42);
  state.range = 155;
  const link = "#point=" + Math.round(x) + "," + Math.round(y);
  $("atlas").href = "Cambridge.html" + link;
  showMode();
  history.replaceState(null, "", link);
  await loadBlock(true);
  if (focusB !== target || !trees) return;
  trees.visible = !state.roof;
  notice((address || "Map location") + " · City map point, no lot", 2300);
  dirty = true;
}
async function jump(i, initial = false, targetRow, address) {
  releasePlace(false);
  setWalk(false);
  clearBike();
  clearTurn();
  $("detail").hidden = true;
  $("search").value = "";
  $("results").replaceChildren();
  const p = P[i];
  selected = i;
  chosen = null;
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
  state.tilt = clamp(Math.atan2((target?.[1] || 30) * 0.42 - 5, dist), 0.04, 0.42);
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
    focusB = [p[3], p[4]];
    notice("Large site. The closest mapped street may be outside this view.");
  }
  if (initial && bikeActive() && !location.hash) turnToPath();
  $("atlas").href = "Cambridge.html#" + p[2];
  showMode();
  if (!initial) updateLink();
  await loadBlock(true);
  if (selected !== i || !trees) return;
  trees.visible = !state.roof;
  if (!initial && dist <= 470)
    notice((address || p[0] || p[1]) + " · " + (state.roof ? "Roof view" : "From " + s.name), 2300);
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
  const changedBuilding = chosen !== b;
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
  const notes = foundry ? "Illustrated Rogers Street entrance. Choose Geometry for the 2018 city model."
    : landmark ? "Illustrative architecture. Choose Geometry for the city model." : pilot
    ? "Custom facade study from Walk Cambridge. Check Geometry for the city record."
    : matched
      ? ""
      : "A registered city mesh is unavailable here.";
  let html =
    "<h2>" +
    clean(foundry ? "The Foundry · " + site : landmark ? landmark.title : site) +
    "</h2>" +
    (landmark ? '<p class="campusLinks"><a href="' + landmark.url + '">Explore ' + landmark.place +
      ' in 3D →</a>' + (landmark.id === "668-32" ?
      ' <a href="campus/?site=mit&view=tunnels">See the tunnels →</a>' : '') + '</p>' : "") +
    '<div id="lotAddresses"></div>' +
    (b[2] === "BLDG" ? '<div id="walkEvidence" aria-live="polite"></div>' : "") +
    "<dl>" +
    (landmark ? line("Parcel address",site) : "") +
    line("Building ID", b[0] || "Unknown");
  if (p)
    html +=
      line("Map-lot", p[1]) +
      line("Land area", p[5] ? fmt(p[5]) + " ft²" : "Unknown") +
      line("Base districts", p[6] || "None");
  if (b[1]) html += line("Footprint peak", fmt(b[1]) + " ft");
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
    html += '<a href="Cambridge.html#' + p[2] + '">Parcel details →</a>';
    $("atlas").href = "Cambridge.html#" + p[2];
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
    $("atlas").href = "Cambridge.html";
  }
  html +=
    '<a href="https://www.cambridgema.gov/gis/3d/3ddata" target="_blank" rel="noopener">City GIS ↗</a></div>';
  $("parcel").innerHTML = html;
  showAddresses();
  $("detail").hidden = false;
  if (changedBuilding) $("detail").scrollTop = 0;
  if ($("walkEvidence")) reportEvidence($("walkEvidence"), b, p);
  focusB = [(b.box[0] + b.box[2]) / 2, (b.box[1] + b.box[3]) / 2];
  dirty = true;
}
function pick(x, y) {
  if(localView){
    notice("Choose City streets to select buildings and inspect parcels.",2100);
    return;
  }
  ray.setFromCamera(new T.Vector2((2 * x) / innerWidth - 1, 1 - (2 * y) / innerHeight), cam);
  for (let hit of ray.intersectObject(solids, true)) {
    const d = hit.object.userData,
      b = d.bldgID
        ? byId.get(d.bldgID)
        : byRow.get(d.landmarkRow ?? d.instances?.[hit.instanceId] ?? d.rows?.[hit.faceIndex]);
    if (b) {
      describe(b);
      return;
    }
  }
  closeDetails();
}
function controls() {
  // Discrete actions should refresh on their first draw, even during motion.
  const immediate = () => { lastUI = 0; };
  addEventListener("click", immediate, true);
  addEventListener("change", immediate, true);
  placeAddressTip();
  const q = $("search"),
    list = $("results");
  for(const place of places){
    const button=document.createElement("button");
    button.textContent=place.title;button.dataset.id=place.id;
    button.title=place.title+" · "+place.hint;
    button.onclick=()=>{ $("views").open=false; $("views").querySelector("summary").focus(); goPlace(place).catch(error); };
    button.setAttribute("aria-pressed",String(nearby?.id===place.id));
    $("places").append(button);
  }
  $("openSpot").onclick=()=>{
    if(nearby)goPlace(nearby.id==="alewife"?placeFor("deck"):nearby).catch(error);
  };
  $("backToCity").onclick=()=>{setWalk(false);releasePlace()};
  let search = createSearch(P), found = [];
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
    } else hits = search(q.value);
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
        if (point) return void goPoint(...point, label, building).catch(error);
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
  canvas.onpointerdown = (e) => {
    if (captured()) {
      if (e.button === 0) {
        immediate();
        setWalk(false);
        pauseRide();
        const sign = shopAt(innerWidth / 2, innerHeight / 2);
        if (sign) showShopCard(sign);
        else pick(innerWidth / 2, innerHeight / 2);
        if (sign || chosen) notice("Press Esc to use the panel.");
      }
      return;
    }
    // Browsers reject pointer capture once a lock is pending, so take it first.
    canvas.setPointerCapture(e.pointerId);
    if ($("mouseLook").checked && e.pointerType === "mouse" && e.button === 0 && !state.roof) capture();
    pointer = [e.clientX, e.clientY, state.yaw, state.roof ? state.angle : state.tilt];
  };
  let hoverWait = 0;
  canvas.onpointermove = (e) => {
    if (!pointer) {
      if (e.pointerType === "mouse" && (trains?.visible || buses?.visible) && performance.now() - hoverWait > 80) {
        hoverWait = performance.now();
        showTrainCard(vehicleAt(e.clientX, e.clientY), e.clientX, e.clientY);
      }
      return;
    }
    const dx = e.clientX - pointer[0],
      dy = e.clientY - pointer[1];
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
      const car = vehicleAt(e.clientX, e.clientY);
      const sign = !car && shopAt(e.clientX, e.clientY);
      if (car) showTrainCard(car, e.clientX, e.clientY);
      else if (sign) showShopCard(sign);
      else {
        $("trainTip").hidden = true;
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
      if (state.roof) state.range = clamp(state.range * Math.exp(e.deltaY * 0.002), 80, 480);
      else {
        const feet = clamp(-e.deltaY * 0.065, -24, 24);
        roam(bearing(new Set(["w"]), state.yaw), feet);
      }
      dirty = true;
    },
    { passive: false },
  );
  const key = (e) => (e.key.length === 1 ? e.key.toLowerCase() : e.key);
  addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      for (const menu of [$("views"), $("placeSettings")]) {
        if (menu.open) {
          menu.open=false;
          menu.querySelector("summary").focus();
          return;
        }
      }
    }
    if (
      $("views").contains(e.target) ||
      $("placeSettings").contains(e.target) ||
      e.target === $("light") ||
      e.target === q ||
      list.contains(e.target) ||
      e.metaKey ||
      e.ctrlKey ||
      e.altKey
    )
      return;
    if (e.key === "Escape") {
      closeTurnMenu();
      closeDetails();
      setWalk(false);
      clearBike();
    }
    if (e.key === "Shift") {
      held.add("Shift");
    }
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "a", "s", "w", "d"].includes(key(e))) {
      e.preventDefault();
      setWalk(false);
      if (!bikeActive() || !e.repeat) held.add(key(e));
    }
    if (bikeActive() && key(e) === "b" && !e.repeat) {
      e.preventDefault();
      soundBell();
    }
    if (e.key === " ") {
      if (bikeActive() && (e.target === canvas || e.target === document.body)) {
        e.preventDefault();
        held.add(" ");
      } else if (e.target === canvas) {
        e.preventDefault();
        if (!e.repeat) $("walk").click();
      }
    }
  });
  addEventListener("keyup", (e) => held.delete(key(e)));
  addEventListener("blur", () => {
    held.clear();
    setWalk(false);
    clearBike();
    pointer = null;
  });
  $("close").onclick = closeDetails;
  for (const menu of [$("views"), $("placeSettings")]) {
    menu.addEventListener("toggle", () => {
      if (!menu.open) return;
      setWalk(false);
      closeTurnMenu();
      list.replaceChildren();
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
    if (state.roof) changeView(false);
    if (state.bike) setBike(false, false);
    if (!localView && !state.auto && Math.cos(ang(at().dx, at().dy) - state.yaw) < Math.cos(1.1)) turnToPath();
    setWalk(!state.auto);
  };
  $("bike").onclick = () => setBike(!state.bike);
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
      held.add(action);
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
    if(localView)localView.dir*=-1;
    pos.dir *= -1;
    turnToPath();
  };
  $("center").onclick = () => turnToPath();
  $("street").onclick = () => changeView(false);
  $("roof").onclick = () => changeView(true);
  async function style(value) {
    if (value === state.plain) return;
    state.plain = value;
    updateLink();
    showMode();
    setWalk(false);
    await loadBlock(true);
    if (chosen && (landmarkFor(chosen) || isFoundry(chosen))) describe(chosen);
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
  $("trains").checked = new URLSearchParams(location.search).get("trains") === "1";
  $("trains").onchange = (e) =>
    showTrains(e.target.checked).catch((err) => {
      console.error(err);
      e.target.checked = false;
      notice("Live trains could not load.");
    });
  $("xray").checked = new URLSearchParams(location.search).get("xray") === "1";
  $("xray").onchange = async (e) => {
    const url = new URL(location.href);
    if (e.target.checked) url.searchParams.set("xray", "1");
    else url.searchParams.delete("xray");
    history.replaceState(null, "", url);
    if (e.target.checked && !$("trains").checked) {
      $("trains").checked = true;
      await $("trains").onchange({ target: $("trains") });
    }
    if (trains) trains.xray = e.target.checked;
    xrayGround(e.target.checked && $("trains").checked);
    dirty = true;
  };
  if ($("trains").checked) $("trains").onchange({ target: $("trains") });
  $("buses").checked = new URLSearchParams(location.search).get("buses") === "1";
  $("buses").onchange = (e) =>
    showBuses(e.target.checked).catch((err) => {
      console.error(err);
      e.target.checked = false;
      notice("Live buses could not load.");
    });
  if ($("buses").checked) $("buses").onchange({ target: $("buses") });
  $("gj").checked = new URLSearchParams(location.search).get("gj") === "1";
  $("gj").onchange = (e) =>
    showGrandJunction(e.target.checked).catch((err) => {
      console.error(err);
      e.target.checked = false;
      notice("The Grand Junction proposal could not load.");
    });
  if ($("gj").checked) $("gj").onchange({ target: $("gj") });
  $("shops").checked = new URLSearchParams(location.search).get("shops") === "1";
  $("shops").onchange = (e) =>
    showShops(e.target.checked).catch((err) => {
      console.error(err);
      e.target.checked = false;
      notice("Local places could not load.");
    });
  if ($("shops").checked) $("shops").onchange({ target: $("shops") });
  $("slowWalk").onchange = (event) => setPace(event.target.checked ? "stroll" : 1);
  $("surfaces").onchange = (e) => {
    state.textured = e.target.checked;
    const url = new URL(location.href);
    if (state.textured) url.searchParams.delete("surfaces");
    else url.searchParams.set("surfaces", "basic");
    history.replaceState(null, "", url);
    loadBlock(true).catch(error);
  };
  $("light").onchange = (e) => {
    setWalk(false);
    state.light = lightName(e.target.value);
    const url = new URL(location.href);
    if (state.light === "springAfterRain") url.searchParams.delete("light");
    else url.searchParams.set("light", state.light);
    history.replaceState(null, "", url);
    syncLighting();
  };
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
  setup();
  // Start the opening block's mesh requests alongside city data, for any parcel link.
  // A parcel id is its point in state-plane feet, F_<x + 761000>_<y + 2963000> in
  // walk coordinates (median offset exactly that across all 12,920 parcels). loadBlock
  // shares the in-flight tile promises and retries any failed requests.
  const opening = /^F_(\d{6})_(\d{7})$/.exec(location.hash.slice(1).split("~")[0] || "F_766939_2960510");
  if (opening) void ensureTiles(+opening[1] - 761000, +opening[2] - 2963000);
  ({ P, B, water, streets } = await readCity());
  // Pilot meshes carry an ID only. A reused ID cannot identify a single
  // footprint. The city meshes use their exact source row instead.
  byId = new Map();
  for (const b of B) byId.set(b[0], byId.has(b[0]) ? null : b);
  byRow = new Map(B.map((b) => [b[4], b]));
  nav = createNavigator(streets.paths);
  walls = createWalls(B);
  home = P.findIndex((p) => p[2] === "F_766939_2960510");
  $("loading").textContent = "Matching roof geometry to building footprints…";
  async function locate() {
    const requestedHash = location.hash;
    const [loc, ...modes] = requestedHash.slice(1).split("~");
    const place=/^(place|street)=([a-z]+)$/.exec(loc);
    if(place&&placeFor(place[2]))return goPlace(placeFor(place[2]),place[1]==="street",true);
    releasePlace(false);
    state.plain = modes.includes("geometry");
    state.roof = modes.includes("roof");
    const point = /^point=(-?\d{1,5}),(-?\d{1,5})$/.exec(loc);
    if (point) return goPoint(+point[1], +point[2]);
    const index = P.findIndex((p) => p[2] === loc);
    const { token, building: target } = linkedBuilding(modes, byRow, index);
    await jump(index >= 0 ? index : home, true, target);
    if (location.hash !== requestedHash) return;
    if (target && selected === index) describe(target);
    else if (token) notice("This footprint could not be matched to the selected lot.");
  }
  await locate();
  controls();
  updateBikeUI();
  addEventListener("hashchange", () => locate().catch(error));
  if(!localView)renderer.compile(city, cam);
  clock.start();
  frame();
  if (new URLSearchParams(location.search).get("embed") === "1") embedMode();
  $("cover").hidden = true;
}
start().catch(error);
