import { createTrips } from "./trips.js";
import { busLayer as loadBuses, placeOnRoute } from "./bus.js";
import { railLayer as loadRail, staleReport } from "./rail.js";
import { isRail, validId } from "./trip-data.js";

// North-up State Plane Massachusetts Mainland, US survey feet. All overlays
// share one transform. Reuse the last exact map extent while a new one loads.
const $ = (id) => document.getElementById(id),
  canvas = $("map"),
  ctx = canvas.getContext("2d");
const plan = {
  city: [-430, -20, 27000],
  central: [2255, -4595, 1420],
  harvard: [-1860, -1570, 1370],
  kendall: [7080, -5620, 1670],
  inman: [3531.8, -2085.4, 1030],
  brattle: [-3880, -434, 810],
  berkshire: [5942, -2470, 920],
  porter: [-2060, 3710, 1650],
};
const bands = [
  ["#b57248", "2010"],
  ["#b9a4d8", "2014–17"],
  ["#37bda8", "2018"],
  ["#5496e6", "2020–23"],
  ["#9b9d96", "No 3D match"],
  ["#f03758", "Review date"],
];
const box = (polys) => {
  let l = Infinity,
    r = -Infinity,
    s = Infinity,
    n = -Infinity;
  for (const poly of polys) {
    const a = poly[0];
    for (let i = 0; i < a.length; i += 2) {
      l = Math.min(l, a[i]);
      r = Math.max(r, a[i]);
      s = Math.min(s, a[i + 1]);
      n = Math.max(n, a[i + 1]);
    }
  }
  return [l / 10, s / 10, r / 10, n / 10];
};
const bound = (v, a, b) => Math.max(a, Math.min(b, v)),
  format = (n) => Number(n).toLocaleString("en-US", { maximumFractionDigits: 1 });
let W,
  H,
  x,
  y,
  z,
  split = 0.5,
  compare = false,
  selected = -1,
  foot = null,
  seq = 0,
  timeout,
  frame,
  P = [],
  B = [],
  water = [],
  zoomReady = false;
let conflicts = [],
  reviewIndex = -1;
let mapSearch = () => [],
  doors = new Map(),
  found = [],
  addressUi = null;
const escapeHtml = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
async function unpack(url) {
  const res = await fetch(url);
  if (!res.ok) throw Error("Missing " + url);
  const bytes = new Uint8Array(await res.arrayBuffer());
  if (bytes[0] !== 31) return JSON.parse(new TextDecoder().decode(bytes));
  return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"))).json();
}
function showLotAddresses(p) {
  const el = $("lotAddresses");
  el.replaceChildren();
  if (!p || !addressUi) return;
  el.innerHTML = addressUi.addressList(doors.get(p[2]), p[0], escapeHtml);
}
const layers = {},
  flight = Object.create(null),
  params = new URLSearchParams(location.hash.slice(1));
const service = "https://gisserver.cambridgema.gov/arcgis/rest/services/Images/";
function band(b) {
  const year = Number(b[6]?.[0]?.slice(0, 4));
  if (!year) return 4;
  return Math.max(Number(b[7]?.[3] || 0), Number(b[9]?.completed || 0)) > year
    ? 5
    : year <= 2010
      ? 0
      : year < 2018
        ? 1
        : year === 2018
          ? 2
          : 3;
}
const bounds = () => [x - W / 2 / z, y - H / 2 / z, x + W / 2 / z, y + H / 2 / z];
function visible(b, view) {
  return b[0] <= view[2] && b[1] <= view[3] && b[2] >= view[0] && b[3] >= view[1];
}
function path(polys) {
  ctx.beginPath();
  for (const poly of polys)
    for (const ring of poly) {
      for (let i = 0; i < ring.length; i += 2) {
        const u = W / 2 + (ring[i] / 10 - x) * z,
          v = H / 2 - (ring[i + 1] / 10 - y) * z;
        if (!i) ctx.moveTo(u, v);
        else ctx.lineTo(u, v);
      }
      ctx.closePath();
    }
}
const paths = (polys, fill, stroke, width = 1) => {
  path(polys);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill("evenodd");
  }
  if (stroke) {
    ctx.lineWidth = width;
    ctx.strokeStyle = stroke;
    ctx.stroke();
  }
};
function base(view) {
  ctx.fillStyle = "#dce5dc";
  ctx.fillRect(0, 0, W, H);
  for (const poly of water) if (visible(poly.box, view)) paths([poly], "#96c8d1");
  for (const p of P)
    if (visible(p.box, view))
      paths(
        p[8],
        /Open Space|Park/.test(p[7]) ? "#a6c799" : "#faf7ea",
        z > 0.11 ? "#a8bbad" : null,
        0.75,
      );
  const square = z > 0.34 ? squareDrawing() : null;
  if (square) squareGround();
  for (const b of B)
    if (visible(b.box, view)) {
      const known = square?.atlasColor(b);
      paths(b[3], known ? "#" + known : "#c4c2b6", z > 0.28 ? "#918977" : null, 0.72);
    }
  if (square) squareNames(square.names);
}
// Brick paving and place names at Harvard Square on the vector map (walk/HARVARD-SQUARE.md).
let brick, drawing, drawingLoading;
function squareDrawing() {
  if (Math.hypot(x + 1960, y + 1600) > 2600) return null;
  drawingLoading ??= Promise.all([
    import("./harvard-square-data.mjs"),
    fetch("walk/harvard-square.json").then((r) => (r.ok ? r.json() : null)),
  ]).then(([module, paving]) => {
    [drawing, brick] = [module, paving];
    paint();
  }).catch(() => {});
  return drawing;
}
function squareGround() {
  for (const poly of brick?.brick || []) paths([poly], "#dfa793");
}
function squareNames(names) {
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  for (const [name, east, north, angle] of names) {
    const road = angle !== undefined;
    if (!road && z < 0.6) continue;
    ctx.save();
    ctx.translate(W / 2 + (east - x) * z, H / 2 - (north - y) * z);
    if (road) ctx.rotate((angle * Math.PI) / 180);
    ctx.font = (road ? "600 12px" : "700 11px") + " system-ui";
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = "#fffdf4ee";
    ctx.fillStyle = road ? "#345658" : "#6d2a19";
    ctx.strokeText(name, 0, 0);
    ctx.fillText(name, 0, 0);
    ctx.restore();
  }
  ctx.restore();
}
function placeRaster(asset) {
  const [l, s, r, n] = asset.view;
  ctx.drawImage(asset.img, W / 2 + (l - x) * z, H / 2 - (n - y) * z, (r - l) * z, (n - s) * z);
}
let transitLayer, transitLoading, transitKey;
let railLayer, railLoading;
let busLayer, busLoading, busWanted = "";   // the route from the link, until the route list loads
let bikesLayer, bikesLoading, bikesRequest = 0;
// Keep a selection by feed ID even when it pans out of view. MBTA stops and
// historical stations are static, bike counts and vehicle reports can change.
function setTransitPick(pick, found) {
  // Updating the text must not remove a source link under keyboard focus.
  const same = (found?.vehicleId && found.vehicleId === pick.dataset.vehicle) ||
    (found?.stationId && found.stationId === pick.dataset.station);
  if (same &&
      found.sources.length === pick.children.length &&
      found.sources.every((source, i) => pick.children[i].href === new URL(source.url || source).href)) {
    pick.firstChild.textContent = found.text + " ";
    return;
  }
  delete pick.dataset.vehicle;
  delete pick.dataset.station;
  if (!found) return void (pick.textContent = "");
  if (found.vehicleId) pick.dataset.vehicle = found.vehicleId;
  if (found.stationId) pick.dataset.station = found.stationId;
  pick.textContent = found.text + " ";
  for (const source of found.sources) {
    const url = source.url || source;
    const link = document.createElement("a");
    link.href = url;
    link.target = "_blank";
    link.rel = "noopener";
    link.textContent = new URL(url).hostname + " ↗";
    pick.append(link, " ");
  }
}
function refreshTransitPick(pick, layer) {
  if (pick.dataset.vehicle) setTransitPick(pick, layer.vehicleHit(pick.dataset.vehicle));
  if (pick.dataset.station) setTransitPick(pick, layer.stationHit(pick.dataset.station));
  const tip = $("railTip");
  if (tip.dataset.live === pick.id) tip.hidden = true;
}

// The board temporarily shows both networks. Keep the visitor's previous
// layers and history year when they return to the parcel controls.
let previousLayers, delayColor, marker;
function mapLayers() {
  return { rail: $("rail").checked, mode: railMode(), bus: $("bus").checked,
    route: busWanted || $("busRoute").value, compare };
}
function liveMap() {
  if (previousLayers) {
    if (!$("rail").checked) { $("rail").checked = true; enableRail("live"); }
    if (!$("bus").checked) { $("bus").checked = true; enableBus(); }
    return;
  }
  previousLayers = mapLayers();
  closeShopCard();
  $("railTip").hidden = true;
  $("rail").checked = $("bus").checked = true;
  if (compare) { compare = false; show(); }
  if (!previousLayers.rail || previousLayers.mode !== "live") enableRail("live");
  if (!previousLayers.bus || previousLayers.route) enableBus("");
}
function restoreMap() {
  marker = null;
  if (!previousLayers) return;
  const saved = previousLayers, current = mapLayers();
  previousLayers = null;
  $("rail").checked = saved.rail;
  $("bus").checked = saved.bus;
  compare = saved.compare;
  if (saved.rail !== current.rail || saved.mode !== current.mode) enableRail(saved.mode);
  if (saved.bus !== current.bus || saved.route !== current.route) enableBus(saved.route);
  show();
}
function locateTrip(point, first) {
  if (!point) return;
  marker = point;
  $("where").value = "custom";
  if (first) move(...point, innerWidth <= 730 ? 920 : 1700);
  else if (Math.hypot(point[0] - x, point[1] - y) > 1) { [x, y] = point; changed(); }
  else paint();
}
function trackPosition() {
  const target = trips.following;
  if (!target) return;
  const rail = isRail(target.route), layer = rail ? railLayer : busLayer;
  const v = layer?.state.live.find(v => v.id === target.vehicleId && v.route === target.route &&
    v.tripId === target.tripId && !staleReport(v) && v.measured <= Date.now() + 30000);
  if (!v) {
    if (layer?.state.liveAt >= target.retrieved || layer?.state.live.some(v =>
        v.id === target.vehicleId && v.measured >= target.measured && (v.tripId !== target.tripId || staleReport(v)))) {
      marker = null;
      trips.stopFollowing("Waiting for a matching vehicle position.");
    }
    return;
  }
  const at = rail ? v.at : placeOnRoute(layer.routes.get(v.route), v, layer.data.routes.flatMap(r => r.patterns)).at;
  locateTrip(at, false);
}
const trips = createTrips({
  mode: "map",
  onFollow(target) { liveMap(); locateTrip(target.at, true); },
  onLocate(s) { liveMap(); marker = null; locateTrip(s.point, true); paint(); },
  onLeave() { marker = null; paint(); },
  onColors(fn) {
    delayColor = fn;
    for (const layer of [busLayer, railLayer]) if (layer) layer.state.vehicleColor = fn;
    paint();
  },
  onChange() {
    if (trips.visible && !previousLayers) liveMap();
    trackPosition();
    if (zoomReady) share();
  },
  onClose: restoreMap,
});

function busText() {
  if (!busLayer) return;
  $("busDetail").textContent = busLayer.details();
  const r = busLayer.routes.get($("busRoute").value), list = $("busVariants");
  list.replaceChildren(...(r ? busLayer.routeSummary(r) : []).map(t => Object.assign(document.createElement("li"), { textContent: t })));
  list.hidden = !r;
}
// Local places (viewer/storefronts.js). ?at=2026-12-28T13:00 previews another time.
let shopLayer, shopModule, shopLoading, shopTick;
let shopRequest = 0;
function closeShopCard() {
  $("shopCard").hidden = true;
  if (shopLayer) shopLayer.state.selected = null;
}
const shopGroup = () => document.querySelector("#shopKey [data-shops][aria-pressed=true]")?.dataset.shops || "all";
const shopOpenOnly = () => $("shopsOpen").getAttribute("aria-pressed") === "true";
function setShopFilter(group, openOnly) {
  document.querySelectorAll("#shopKey [data-shops]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.shops === group)));
  $("shopsOpen").setAttribute("aria-pressed", String(openOnly));
}
function changeShopFilter(group, openOnly) {
  setShopFilter(group, openOnly);
  if (shopLayer) Object.assign(shopLayer.state, { group, openOnly });
  closeShopCard();
  shopText();
  paint();
  share();
}
function shopText() {
  if (!shopLayer) return;
  const count = shopLayer.counts(), when = shopModule.cambridgeTime(shopLayer.now()), day = shopModule.holiday(when);
  const { group, openOnly, date } = shopLayer.state;
  $("shopDetail").textContent = openOnly ? count.open + " open by their listed hours"
    : count.total + " places, " + count.open + " open now";
  const notes = [];
  if (day?.major) notes.push("Few places list their " + day.name + " hours, so most show no status.");
  if (date) notes.push("Preview for " + shopModule.DAY_NAMES[when.weekday] + " " + shopModule.timeText(when.minutes) + ".");
  $("shopNote").textContent = notes.join(" ");
  $("shopNote").hidden = !notes.length;
  $("shopLegend").replaceChildren(...Object.entries(shopModule.CATEGORIES).map(([key, c]) => {
    const row = document.createElement("li"), number = document.createElement("span");
    number.textContent = count.category[key] || 0;
    row.append(shopModule.icon(key, 22), c.name, number);
    row.classList.toggle("off", group !== "all" && c.group !== group);
    return row;
  }));
}
function openShopCard(items) {
  shopLayer.state.selected = items[0].key;
  shopModule.showPlaces($("shopCardBody"), items, shopLayer.data, { date: shopLayer.now(),
    preview: !!shopLayer.state.date,
    links: (item) => shopModule.placeLinks(item, true, new URLSearchParams(location.search).get("at")) });
  $("shopCard").hidden = false;
  $("shopCard").scrollTop = 0;
  paint();
}
async function enableShops() {
  const request = ++shopRequest;
  $("shopKey").hidden = !$("shops").checked;
  clearTimeout(shopTick);
  if (!$("shops").checked) {
    closeShopCard();
    $("railTip").hidden = true;
    return paint();
  }
  try {
    shopLoading ??= import("./storefronts.js").then(async (m) => {
      const layer = await m.storefrontLayer();
      layer.state.date = m.fromCambridge(new URLSearchParams(location.search).get("at"));
      return [m, layer];
    });
    const loaded = await shopLoading;
    if (request !== shopRequest || !$("shops").checked) return;
    [shopModule, shopLayer] = loaded;
  } catch {
    // A failed load must be retried even if the layer was switched off while waiting.
    shopLoading = undefined;
    if (request !== shopRequest) return;
    $("shops").checked = false;
    $("shopKey").hidden = true;
    $("shopError").hidden = false;
    share();
    return;
  }
  $("shopError").hidden = true;
  Object.assign(shopLayer.state, { group: shopGroup(), openOnly: shopOpenOnly() });
  // Open and closed change with the clock.
  function tick() {
    if (!$("shopCard").hidden) shopModule.refreshPlaces($("shopCardBody"), shopLayer.now());
    $("railTip").hidden = true;
    shopText();
    paint();
    if (!shopLayer.state.date) shopTick = setTimeout(tick, 60000 - Date.now() % 60000);
  }
  tick();
}
let busRequest = 0;
async function enableBus(route) {
  const request = ++busRequest;
  if (route !== undefined) {
    busWanted = route;
    $("busRoute").value = route;
    setTransitPick($("busPick"), null);
  }
  $("busKey").hidden = !$("bus").checked;
  if (!$("bus").checked) {
    busLayer?.stop();
    setTransitPick($("busPick"), null);
    $("railTip").hidden = true;
    return paint();
  }
  try {
    busLoading ??= loadBuses();
    const loaded = await busLoading;
    if (request !== busRequest || !$("bus").checked) return;
    busLayer = loaded;
    busLayer.state.vehicleColor = delayColor;
  } catch {
    busLoading = undefined;
    if (request !== busRequest) return;
    $("bus").checked = false;
    $("busKey").hidden = true;
    $("busError").hidden = false;
    if (trips.following && !isRail(trips.following.route)) trips.stopFollowing("Bus layer unavailable. Select Follow to retry.");
    share();
    return;
  }
  $("busError").hidden = true;
  if ($("busRoute").options.length < 2)
    for (const r of busLayer.data.routes)
      $("busRoute").append(new Option(r.name + " · " + r.long_name, r.id));
  if (busWanted) $("busRoute").value = busLayer.routes.has(busWanted) ? busWanted : "";
  busWanted = "";
  busLayer.state.route = $("busRoute").value;
  busLayer.state.onchange = () => {
    refreshTransitPick($("busPick"), busLayer);
    trackPosition();
    busText();
    paint();
  };
  busLayer.start();
  busText();
  paint();
}
// Request Bluebikes data only while the bike share layer is enabled.
async function enableBikes() {
  const request = ++bikesRequest;
  $("bikesKey").hidden = !$("bikes").checked;
  $("bikesError").hidden = true;
  if (!$("bikes").checked) {
    bikesLayer?.stop();
    setTransitPick($("bikesPick"), null);
    $("railTip").hidden = true;
    return paint();
  }
  try {
    bikesLoading ??= import("./bikes.js").then(m => m.bikesLayer());
    const loaded = await bikesLoading;
    if (request !== bikesRequest || !$("bikes").checked) return;
    bikesLayer = loaded;
  } catch {
    bikesLoading = undefined;
    if (request !== bikesRequest) return;
    $("bikes").checked = false;
    $("bikesKey").hidden = true;
    $("bikesError").hidden = false;
    share();
    return;
  }
  bikesLayer.state.onchange = () => {
    refreshTransitPick($("bikesPick"), bikesLayer);
    $("bikesDetail").textContent = bikesLayer.details();
    paint();
  };
  bikesLayer.start();
  bikesLayer.state.onchange();
}
// A what-if for Harvard Square (viewer/car-free.js), kept apart from the mapped streets.
let squareLayer, squareLoading, squareRequest = 0;
const squareView = () => document.querySelector("#squareKey [aria-pressed=true]")?.dataset.square || "car-free";
function setSquare(view) {
  document.querySelectorAll("#squareKey [data-square]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.square === view)));
  $("squareFlows").hidden = view === "today";
  $("squareLanes").hidden = $("squareBuses").hidden = view !== "car-free";
  $("squareBlock").hidden = view !== "brattle";
  $("squareWalk").href = "walk.html?square=" + view + (view === "brattle" ? "#street=brattle" : "#street=harvard");
  $("squareWalk").textContent = { today: "Walk the Square today", brattle: "Walk the Brattle block version", "car-free": "Walk the car-free Square" }[view] + " →";
  $("squareNow").hidden = view !== "today";
  $("squarePick").textContent = "";
  $("railTip").hidden = true;
  if (squareLayer) squareLayer.state.view = view;
  paint();
}
async function enableSquare(moveCamera = true) {
  const request = ++squareRequest;
  $("squareKey").hidden = !$("square").checked;
  $("squareError").hidden = true;
  if (!$("square").checked) {
    $("railTip").hidden = true;
    return paint();
  }
  try {
    squareLoading ??= import("./car-free.js").then(m => m.carFreeLayer());
    const loaded = await squareLoading;
    if (request !== squareRequest || !$("square").checked) return;
    squareLayer = loaded;
  } catch {
    if (request !== squareRequest) return;
    squareLoading = undefined;
    $("square").checked = false;
    $("squareKey").hidden = true;
    $("squareError").hidden = false;
    return;
  }
  setSquare(squareView());
  if (moveCamera) {
    select(-1, null);
    $("where").value = "custom";
    move(-1900, -1530, Math.max(2500, (2350 * W) / H));
  }
}
const railMeaning = {
  live: "Live MBTA trains, updated every 15 seconds.",
  history: "Lines and stations open in the chosen year.",
};
// Keep all event years and preserve exact years in shared links, even between events.
let railYears = [], railWanted = 1912;
const railYear = () => (railYears.length ? railYears[+$("railYearIn").value] : railWanted);
function railYearsFrom(events) {
  if (railYears.length) return;
  const input = $("railYearIn");
  const first = +input.min, last = +input.max;
  const requested = Number.isInteger(railWanted) ? Math.max(first, Math.min(last, railWanted)) : 1912;
  railYears = [...new Set([first, last, requested, ...events.map(e => e.year)])].sort((a, b) => a - b);
  Object.assign(input, { min: 0, max: railYears.length - 1, step: 1, value: railYears.indexOf(requested) });
}
function railMode() {
  return document.querySelector("#railKey [aria-pressed=true]")?.dataset.rail || "live";
}
function railText() {
  if (!railLayer) return;
  const mode = railMode();
  $("railMeaning").textContent = railMeaning[mode];
  $("railYear").hidden = mode !== "history";
  $("railYearOut").textContent = railYear();
  $("railYearIn").setAttribute("aria-valuetext", railYear());
  $("railDetail").textContent = railLayer.details();
  // The chosen year's events, each with its sources.
  const list = $("railEvents"), events = mode === "history" ? (railLayer.history.events || []).filter(e => e.year === railYear()) : [];
  list.replaceChildren();
  for (const e of events) {
    const item = document.createElement("li");
    item.append(e.text + " ");
    for (const source of e.sources) {
      const link = document.createElement("a");
      link.href = source.url;
      link.target = "_blank";
      link.rel = "noopener";
      link.textContent = (source.publisher || new URL(source.url).hostname) + " ↗";
      item.append(link, " ");
    }
    list.append(item);
  }
  list.hidden = !events.length;
}
let railRequest = 0;
async function enableRail(mode) {
  const request = ++railRequest;
  if (mode) setRailMode(mode, false);
  $("railKey").hidden = !$("rail").checked;
  if (!$("rail").checked) {
    railLayer?.stop();
    setTransitPick($("railPick"), null);
    $("railTip").hidden = true;
    return paint();
  }
  try {
    railLoading ??= loadRail();
    const loaded = await railLoading;
    if (request !== railRequest || !$("rail").checked) return;
    railLayer = loaded;
    railLayer.state.vehicleColor = delayColor;
  } catch {
    railLoading = undefined;
    if (request !== railRequest) return;
    $("rail").checked = false;
    $("railKey").hidden = true;
    $("railError").hidden = false;
    if (trips.following && isRail(trips.following.route)) trips.stopFollowing("Train layer unavailable. Select Follow to retry.");
    share();
    return;
  }
  $("railError").hidden = true;
  railLayer.state.onchange = () => {
    refreshTransitPick($("railPick"), railLayer);
    trackPosition();
    railText();
    paint();
  };
  railYearsFrom(railLayer.history.events || []);
  railLayer.state.year = railYear();
  railLayer.setMode(railMode());
  railText();
  paint();
}
function shopHover(a, b) {
  const items = $("shops").checked && shopLayer?.hit(a, b);
  if (!items) return null;
  const [first] = items, more = items.length - 1;
  return { card: { title: first.name + (more ? " and " + more + " more" : ""),
    lines: [more ? "Select to see each one." : shopModule.stateOf(first, shopLayer.now()).label] } };
}
// Test markers in reverse drawing order, for both clicks and hover.
function transitHit(a, b) {
  for (const [id, layer] of [["rail", railLayer], ["bus", busLayer], ["bikes", bikesLayer]]) {
    const found = $(id).checked && layer?.hit(a, b);
    if (found) return { id, found };
  }
}
function railHover(e) {
  const tip = $("railTip");
  if (e.pointerType !== "mouse" || (compare && e.offsetX < W * split)) return void (tip.hidden = true);
  const live = transitHit(e.offsetX, e.offsetY);
  const found = live?.found || shopHover(e.offsetX, e.offsetY) ||
    ($("square").checked && squareLayer?.hit(e.offsetX, e.offsetY));
  if (!found) return void (tip.hidden = true);
  tip.dataset.live = found.vehicleId || found.stationId ? live.id + "Pick" : "";
  const card = found.card || { title: found.text.split(". ")[0], lines: [found.text.split(". ").slice(1).join(". ")] };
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
  tip.style.left = Math.min(e.offsetX + 14, canvas.clientWidth - tip.offsetWidth - 8) + "px";
  tip.style.top = Math.min(e.offsetY + 14, canvas.clientHeight - tip.offsetHeight - 8) + "px";
}
function setRailMode(mode, apply = true) {
  document.querySelectorAll("#railKey [data-rail]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.rail === mode)));
  setTransitPick($("railPick"), null);
  $("railTip").hidden = true;
  if (apply && railLayer) {
    railLayer.setMode(mode);
    railText();
    paint();
  }
  // A mode can be chosen before the route data has finished loading.
  if (apply) share();
}
function inspectTransit(key, moveCamera = true) {
  const f = transitLayer.byKey(key);
  transitKey = f?.key;
  $("transitDetail").textContent = transitLayer.details(transitKey);
  if (!moveCamera) return;
  select(-1, null);
  $("where").value = "custom";
  if (f) {
    const width = Math.max(120, W / 3.7);
    if (compare && split > 0.68) splitTo(0.5);
    move(f.center[0] - (compare ? split * width / 2 : 0), f.center[1], width);
  } else move(2062, -4403, Math.max(1450, (1190 * W) / H));
  if (innerWidth <= 730) $("transitKey").scrollIntoView({block: "nearest"});
}
async function enableTransit(key, moveCamera = true) {
  $("transitKey").hidden = !$("transit").checked;
  $("transitTag").hidden = !$("transit").checked || compare;
  transitKey = undefined;
  if ($("transit").checked) {
    $("transitNext").disabled = $("transitHome").disabled = true;
    try {
      transitLoading ??= import("./central-transit.js").then(m => m.centralTransit());
      transitLayer = await transitLoading;
    } catch {
      transitLoading = undefined;
      $("transit").checked = false;
      $("transitKey").hidden = true;
      $("transitError").hidden = false;
    }
    if ($("transit").checked) {
      $("transitError").hidden = true;
      $("transitNext").disabled = $("transitHome").disabled = false;
      inspectTransit(key, moveCamera);
    }
  }
  show();
}
function draw() {
  frame = 0;
  if (!zoomReady) return;
  const view = bounds(),
    aerial = $("air").checked && layers[2026],
    age = $("age").checked;
  if (!aerial || !layers[2026].view.every((a, i) => Math.abs(a - view[i]) < 0.002)) base(view);
  if (aerial) placeRaster(aerial);
  if (age)
    for (const b of B)
      if (visible(b.box, view))
        paths(b[3], bands[band(b)][0] + "df", z > 0.16 ? "#293e4699" : null, 0.65);
  if ($("lots").checked && z > 0.06) {
    for (const p of P)
      if (visible(p.box, view))
        paths(p[8], null, aerial ? "#fff2b5de" : "#417679ad", z > 0.43 ? 1.28 : 0.79);
  }
  if (P[selected]) paths(P[selected][8], "#ffb73c39", "#ffb533", 3.4);
  if (foot) paths(foot[3], "#fff6", "#fffbef", 2.15);
  if ($("evidence").checked) drawEvidence(view);
  if ($("transit").checked) transitLayer?.draw(ctx, W, H, x, y, z, transitKey);
  if ($("square").checked) squareLayer?.draw(ctx, W, H, x, y, z);
  if ($("shops").checked) shopLayer?.draw(ctx, W, H, x, y, z);
  if ($("bikes").checked) bikesLayer?.draw(ctx, W, H, x, y, z);
  // Keep station names and route numbers legible above the selection ring.
  if (marker) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(W / 2 + (marker[0] - x) * z, H / 2 - (marker[1] - y) * z, 18, 0, Math.PI * 2);
    ctx.lineWidth = 5;
    ctx.strokeStyle = "#fffefa";
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#075b59";
    ctx.stroke();
    ctx.restore();
  }
  if ($("bus").checked) busLayer?.draw(ctx, W, H, x, y, z);
  if ($("rail").checked) railLayer?.draw(ctx, W, H, x, y, z);
  if (compare) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, W * split, H);
    ctx.clip();
    ctx.fillStyle = "#eee9d9";
    ctx.fillRect(0, 0, W, H);
    const historic = layers[$("year").value];
    if (historic) placeRaster(historic);
    ctx.restore();
  }
  const scale =
    [10, 25, 50, 100, 200, 500, 1000, 2000, 5000]
      .filter((d) => d * z < Math.min(W * 0.25, 137))
      .at(-1) || 10;
  const bottom = H - 46;
  ctx.lineCap = "butt";
  ctx.fillStyle = "#fffdf4eb";
  ctx.fillRect(10, bottom - 21, scale * z + 20, 34);
  ctx.fillStyle = "#173a3c";
  ctx.font = "600 11px system-ui";
  ctx.fillText(format(scale) + " ft", 19, bottom - 4);
  ctx.fillRect(19, bottom, scale * z, 3);
}
function paint() {
  if (!frame) frame = requestAnimationFrame(draw);
}
function note(msg) {
  $("banner").hidden = !msg;
  $("banner").textContent = msg || "";
}
function share() {
  const qs = new URLSearchParams({ x: x.toFixed(1), y: y.toFixed(1), w: Math.round(W / z) });
  // Encode the user's choices, without the live layers added temporarily by the board.
  const saved = previousLayers || mapLayers();
  if (saved.compare) {
    qs.set("year", $("year").value);
    qs.set("split", Math.round(split * 100));
  }
  if ($("evidence").checked) qs.set("evidence", "1");
  if ($("transit").checked) qs.set("transit", transitKey || "1");
  if (saved.bus) qs.set("bus", saved.route || "all");
  if ($("bikes").checked) qs.set("bikes", "1");
  if ($("square").checked) qs.set("square", squareView());
  if (saved.rail) {
    qs.set("rail", saved.mode);
    if (saved.mode === "history") qs.set("ry", railYear());
  }
  if ($("shops").checked) qs.set("shops",
    [shopGroup() === "all" ? "" : shopGroup(), shopOpenOnly() ? "open" : ""].filter(Boolean).join(".") || "1");
  if (P[selected]) qs.set("lot", P[selected][2]);
  if (foot) qs.set("row", foot[4]);
  if ($("age").checked) qs.set("dates", "1");
  if (!$("lots").checked) qs.set("lots", "0");
  if (!$("air").checked) qs.set("air", "0");
  trips.writeParams(qs);
  history.replaceState(null, "", "#" + qs);
}
async function refresh(n) {
  share();
  const years = [...($("air").checked ? ["2026"] : []), ...(compare ? [$("year").value] : [])];
  if (!years.length) {
    note("");
    paint();
    return;
  }
  const view = bounds(),
    bbox = view.map((v, i) => +(v + (i % 2 ? 2963000 : 761000)).toFixed(4)).join(",");
  const ratio = Math.min(devicePixelRatio || 1, 1.55, 2280 / W, 1960 / H);
  const dims = [Math.round(W * ratio), Math.round(H * ratio)].join(",");
  note("Loading city imagery…");
  const failures = [];
  await Promise.all(
    years.map(async (year) => {
      const name =
        year === "1916" ? "Bromley_1916" : year === "2023" ? "Bluesky_2023" : "Cambridge_" + year;
      const url =
        service +
        name +
        "/MapServer/export?bbox=" +
        bbox +
        "&bboxSR=2249&imageSR=2249&size=" +
        dims +
        "&format=jpg&f=image";
      if (layers[year]?.url === url) return;
      const img = new Image();
      img.referrerPolicy = "no-referrer";
      img.alt = "City layer " + year;
      flight[year] = img;
      try {
        img.src = url;
        await img.decode();
        if (n !== seq) return;
        if (!img.naturalWidth || img.naturalWidth !== Math.round(W * ratio))
          throw new Error("No image");
        layers[year] = { view, img, url };
      } catch (e) {
        if (n === seq) {
          failures.push(year);
          delete layers[year];
        }
      } finally {
        if (flight[year] === img) delete flight[year];
      }
      paint();
    }),
  );
  if (n !== seq) return;
  $("right").innerHTML =
    $("air").checked && layers[2026]
      ? "<strong>2026</strong> City imagery"
      : "<strong>2026</strong> Vector map";
  note(failures.length ? failures.join(" and ") + " imagery unavailable. Move the map to retry." : "");
  paint();
}
function changed(delay = 290) {
  $("railTip").hidden = true;
  x = bound(x, -13600, 12700);
  y = bound(y, -9350, 9580);
  z = bound(z, Math.min(W / 27000, H / 19600), 4.3);
  paint();
  clearTimeout(timeout);
  const n = ++seq;
  timeout = setTimeout(() => refresh(n), delay);
}
function resize() {
  const last = W;
  W = canvas.clientWidth;
  H = canvas.clientHeight;
  const r = Math.min(devicePixelRatio || 1, 2);
  canvas.width = Math.round(r * W);
  canvas.height = Math.round(r * H);
  ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
  if (zoomReady) {
    z *= W / last;
    changed();
  }
}
function move(u, v, width) {
  x = u;
  y = v;
  z = W / width;
  changed(25);
}
function place(id) {
  const [u, v, w] = plan[id];
  $("where").value = id;
  select(-1, null);
  move(u, v, id === "city" ? Math.max(w, (19600 * W) / H) : w * Math.min(1, Math.max(0.62, W / 860)));
}
function zoom(f, a = W / 2, b = H / 2) {
  const old = z;
  z = bound(z * f, Math.min(W / 27000, H / 19600), 4.3);
  x += (a - W / 2) * (1 / old - 1 / z);
  y -= (b - H / 2) * (1 / old - 1 / z);
  $("where").value = "custom";
  changed();
}
// These observations are independent of height, area, model age and the conflict list.
const siteEvents = new Map(), assessments = new Map(), observations = new Map();
const evidenceTypes = [
  [assessments, "#1e6385", "●", "assessment profiles"],
  [siteEvents, "#b64c23", "■", "dated site records"],
  [observations, "#654492", "◆", "exterior observations"],
];
let evidenceRows = [];
// Put the navigation marker inside a filled span of the footprint. Even/odd
// crossings exclude courtyard holes. This point never enters the survey data.
const anchors = new WeakMap();
function evidenceAnchor(b) {
  if (anchors.has(b)) return anchors.get(b);
  const [l, s, r, n] = b.box;
  let best = -Infinity, point;
  for (const t of [0.5, 0.375, 0.625, 0.25, 0.75, 0.125, 0.875]) {
    const north = s + (n - s) * t, cuts = [];
    for (const poly of b[3]) for (const ring of poly) {
      for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
        const u = ring[i + 1], v = ring[j + 1];
        if ((u > north * 10) === (v > north * 10)) continue;
        cuts.push((ring[i] + (ring[j] - ring[i]) * (10 * north - u) / (v - u)) / 10);
      }
    }
    cuts.sort((a, b) => a - b);
    for (let i = 1; i < cuts.length; i += 2) {
      const span = cuts[i] - cuts[i - 1], score = span * (1 - Math.abs(t - 0.5));
      if (span > 0 && score > best) {
        point = [(cuts[i] + cuts[i - 1]) / 2, north];
        best = score;
      }
    }
  }
  anchors.set(b, point || [(l + r) / 2, (s + n) / 2]);
  return anchors.get(b);
}
function evidencePoint(b) {
  const [east, north] = evidenceAnchor(b);
  return [W / 2 + (east - x) * z, H / 2 - (north - y) * z];
}
function drawEvidence(view) {
  ctx.save();
  const r = bound(3 + z * 18, 3.2, 7);
  for (const [records, ink, symbol] of evidenceTypes) {
    for (const b of records.keys()) {
      if (!visible(b.box, view)) continue;
      const [u, v] = evidencePoint(b);
      if (z > 0.19) paths(b[3], ink + "46", ink, b === foot ? 3 : 1.4);
      ctx.save();
      ctx.translate(u, v);
      ctx.beginPath();
      if (symbol === "●") ctx.arc(0, 0, r, 0, Math.PI * 2);
      else {
        if (symbol === "◆") ctx.rotate(Math.PI / 4);
        ctx.rect(-r, -r, r * 2, r * 2);
      }
      ctx.fillStyle = ink;
      ctx.strokeStyle = "#fffef8";
      ctx.lineWidth = r > 5 ? 2 : 1.2;
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }
  ctx.restore();
}
function evidenceHit(u, v) {
  let nearest, distance = 12;
  for (const b of evidenceRows) {
    const [a, c] = evidencePoint(b);
    if (compare && a < W * split) continue;
    const d = Math.hypot(a - u, c - v);
    if (d <= distance) {
      nearest = b;
      distance = d;
    }
  }
  return nearest;
}
function evidenceFocus(b) {
  if (!b) return;
  if (compare) { compare = false; show(); }
  if (transitKey) inspectTransit(undefined, false);
  focus(b[5][0][0], b);
  $("evidenceKey").scrollIntoView({ block: "start" });
}
function evidenceCard(b) {
  const enabled = $("evidence").checked;
  $("evidenceKey").hidden = !enabled;
  $("evidenceLegend").hidden = !!b && evidenceRows.includes(b);
  $("changes").hidden = enabled || !siteEvents.size;
  if (!enabled) return;
  const box = $("evidenceDetail"), index = evidenceRows.indexOf(b);
  $("evidenceCount").textContent = index < 0 ? evidenceRows.length + " buildings"
    : (index + 1) + " of " + evidenceRows.length;
  box.replaceChildren();
  const item = (tag, text) => {
    const el = document.createElement(tag);
    el.textContent = text;
    box.append(el);
    return el;
  };
  const link = (text, href) => {
    const a = item("a", text);
    a.href = href;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
  };
  if (index < 0) {
    item("p", b ? "This footprint has no individual note yet." :
      "Each marker links to a building record.");
  } else {
    const profile = assessments.get(b), event = siteEvents.get(b), obs = observations.get(b);
    item("h3", event?.address || profile?.address || obs?.name);
    for (const e of [event, profile].filter(Boolean)) {
      item("small", e.kind + " · " + (e.roll || e.event_date));
      item("p", e.description);
      item("p", e.qualification);
      link(e.publisher + " ↗", e.source);
    }
    if (obs) {
      item("small", "Exterior · source reviewed " + obs.reviewed);
      item("p", obs.feature);
      link("Exterior source ↗", obs.source);
    }
  }
  if (b?.[2] === "BLDG") {
    const lot = P[b[5][0]?.[0]];
    if (lot) link("Street view →", "walk.html#" + lot[2] + "~row-" + b[4]);
    link("Check this building →", "verify/?q=%23" + b[4]);
  }
  else link("Explore the index →", "verify/");
}
function refreshEvidence() {
  const legend = $("evidenceLegend");
  legend.replaceChildren();
  const rows = new Set();
  for (const [records, ink, symbol, name] of evidenceTypes) {
    for (const b of records.keys()) rows.add(b);
    const el = document.createElement("span"), icon = document.createElement("b");
    icon.style.color = ink;
    icon.textContent = symbol;
    el.append(icon, records.size + " " + name);
    legend.append(el);
  }
  evidenceRows = [...rows].sort((a,b) => a[4] - b[4]);
  $("evidenceNext").disabled = !evidenceRows.length;
  evidenceCard(foot);
  paint();
}
function evidenceUnavailable(name) {
  $("evidenceGaps").hidden = false;
  $("evidenceGaps").append(name + " unavailable. Counts show loaded records only. ");
}
async function loadAssessments() {
  const res = await fetch("data/assessment-notes.json");
  if (!res.ok) throw Error("Assessments " + res.status);
  const shapes = new Map(B.map(b => [b[4], b]));
  for (const e of await res.json()) {
    const b = shapes.get(e.row), p = P[b?.[5]?.[0]?.[0]];
    if (!p || b[0] !== e.building || p[2] !== e.parcel || p[0] !== e.address ||
        !/^https:\/\//.test(e.source) || !/^FY[0-9]{4}$/.test(e.roll) ||
        e.kind !== "Assessment" || e.event_date || assessments.has(b)) continue;
    assessments.set(b, e);
  }
  refreshEvidence();
  if ($("evidence").checked && assessments.has(foot)) $("evidenceKey").scrollIntoView({ block: "start" });
}
function siteCard(b) {
  const box = $("siteEvent"), e = siteEvents.get(b);
  box.replaceChildren();
  $("nextChange").textContent = e
    ? "Next · " + (e.index + 1) + " of " + siteEvents.size + " →"
    : "Explore " + siteEvents.size + " sites →";
  if (!e) return;
  const item = (tag, text) => {
    const el = document.createElement(tag);
    el.textContent = text;
    box.append(el);
    return el;
  };
  item("h3", e.address);
  item("div", e.kind + " · " + e.event_date).className = "when";
  item("p", e.description);
  item("p", e.qualification);
  const a = item("a", e.publisher + " ↗");
  a.href = e.source;
  a.title = "Source checked " + e.checked;
  a.target = "_blank";
  a.rel = "noopener noreferrer";
}
async function loadEvents() {
  const res = await fetch("data/site-history.json");
  if (!res.ok) throw Error("Site history " + res.status);
  const events = await res.json(), shapes = new Map(B.map(b => [b[4], b]));
  for (const e of events) {
    const b = shapes.get(e.row), p = P[b?.[5]?.[0]?.[0]];
    if (!p || b[0] !== e.building || p[2] !== e.parcel || p[0] !== e.address ||
        !/^https:\/\//.test(e.source) || siteEvents.has(b)) continue;
    siteEvents.set(b, { ...e, index: siteEvents.size });
  }
  if (!siteEvents.size) return;
  refreshEvidence();
  $("nextChange").onclick = () => {
    const next = ((siteEvents.get(foot)?.index ?? -1) + 1) % siteEvents.size;
    const b = [...siteEvents.keys()][next];
    focus(b[5][0][0], b);
    $("changes").scrollIntoView({ block: "start" });
  };
  siteCard(foot);
  if (siteEvents.has(foot)) ($("evidence").checked ? $("evidenceKey") : $("changes")).scrollIntoView({ block: "start" });
}
function select(i, b) {
  siteCard(b);
  evidenceCard(b);
  selected = i;
  foot = b;
  const p = P[i],
    r = $("record"),
    links = $("jump");
  r.replaceChildren();
  links.replaceChildren();
  $("clear").hidden = !p && !b;
  const row = (k, v) => {
    let el = document.createElement("div");
    el.className = "pair";
    el.append(k);
    const val = document.createElement("b");
    val.textContent = v;
    el.append(val);
    r.append(el);
  };
  const link = (t, h) => {
    const a = document.createElement("a");
    a.href = h;
    a.textContent = t;
    links.append(a);
  };
  if (!p && !b) {
    $("sub").textContent = "City inventory";
    $("parcel").textContent = "12,920 parcel polygons";
    showLotAddresses(null);
    row("Footprint features", format(B.length));
    row("Matched 3D records", "13,567");
    row("From 2010", "11,706");
    $("explain").textContent =
      "The current lots were published for FY2027. Older 3D models can disagree with the 2026 footprint layer. Turn on model dates to see where.";
    return;
  }
  $("sub").textContent = p ? "Map–lot · " + p[1] : "No parcel match";
  $("parcel").textContent = p?.[0] || b?.[9]?.name || p?.[2] || "Unlabeled footprint";
  showLotAddresses(p);
  if (p) {
    row("Mapped area", format(p.area) + " ft²");
    row("City land area", p[5] ? format(p[5]) + " ft²" : "Unknown");
    row("Parcel layer", "Sep 2026");
    row("Base districts", p[6].split("|").join(" · ") || "Unknown");
  }
  if (b) {
    row("Building", b[0] || "Row " + b[4]);
    row("Footprint layer", "Oct 2026");
    row("3D source", b[6]?.[0] || "No match");
    if (b[7]?.[3]) row("Assessor year built", b[7][3]);
    if (b[9]?.feature) row("Record", b[9].name);
    if (b[9]?.completed) row("Project completed", b[9].completed);
    if (b[9]?.reviewed) row("Source checked", b[9].reviewed);
    if (b[6]) row("Shape overlap", b[6][1] + "%");
  }
  $("explain").textContent =
    b && band(b) === 5
      ? "Review needed. The construction or completion year is later than the 3D source. Check the imagery before reusing this shape."
      : b?.[9]?.feature ||
        "Layer dates describe revisions. Actual survey dates may differ. Parcel areas use the mapped polygon and the city land use record.";
  if (p) {
    link("3D parcel →", "Cambridge.html#" + p[2]);
    link("Check zoning →", "lots/#" + p[2]);
    const exact = b?.[2] === "BLDG" && b[5][0]?.[0] === i;
    link("Street view →", "walk.html#" + p[2] + (exact ? "~row-" + b[4] : ""));
  }
  if (/^https:\/\//.test(b?.[9]?.source || "")) link("Exterior source ↗", b[9].source);
}
function focus(i, b) {
  const p = P[i];
  if (!p) return;
  select(i, b || p.main);
  $("where").value = "custom";
  const [l, s, r, n] = b?.box || p.box;
  move((l + r) / 2, (s + n) / 2, Math.max(380, (r - l) * 1.7, (((n - s) * W) / H) * 1.6));
  $("search").value = "";
  $("suggest").hidden = true;
}
function openHit(hit) {
  trips.close();
  if (!hit) return;
  if (hit.point) {
    select(-1, null);
    $("where").value = "custom";
    $("parcel").textContent = hit.label;
    $("sub").textContent = "Map location";
    $("explain").textContent = "This City address has no linked parcel. The map is centered on the City's point.";
    move(hit.point[0], hit.point[1], 380);
    $("search").value = "";
    $("suggest").hidden = true;
    return;
  }
  const p = P[hit.lot];
  const building = hit.building && B.find((b) => b[0] === hit.building && b[5][0]?.[0] === hit.lot);
  focus(hit.lot, hit.landmark || building || addressUi?.matchingLandmark(p, $("search").value));
}
function pick(a, b) {
  if (compare && a < W * split) {
    note("Select a lot on the 2026 side.");
    return;
  }
  const live = transitHit(a, b);
  if (live) {
    const { id, found } = live;
    if (validId(found.stopId)) return trips.open(found.stopId);
    if (validId(found.vehicle?.tripId) && !staleReport(found.vehicle)) return trips.select(found.vehicle);
    trips.close();
    closeShopCard();
    if (!$(id).checked || (id === "rail" && found.vehicle && railMode() !== "live")) return;
    setTransitPick($(id + "Pick"), found);
    $(id + "Key").scrollIntoView({ block: "nearest" });
    paint();
    return;
  }
  trips.close();
  if ($("shops").checked && shopLayer) {
    const items = shopLayer.hit(a, b);
    if (items) return openShopCard(items);
    closeShopCard();
  }
  const street = $("square").checked && squareLayer?.hit(a, b);
  if (street) {
    $("squarePick").textContent = street.text + " ";
    for (const [url, name] of street.sources) {
      const link = document.createElement("a");
      Object.assign(link, { href: url, target: "_blank", rel: "noopener", textContent: name + " ↗" });
      $("squarePick").append(link, " ");
    }
    if (innerWidth <= 730) $("squareKey").scrollIntoView({ block: "nearest" });
    return;
  }
  if ($("transit").checked && transitLayer) {
    const key = transitLayer.hit(a, b);
    if (key) {
      inspectTransit(key);
      return;
    }
    inspectTransit(undefined, false);
  }
  if ($("evidence").checked) {
    const marker = evidenceHit(a, b);
    if (marker) return evidenceFocus(marker);
  }
  const e = x + (a - W / 2) / z,
    n = y - (b - H / 2) / z,
    pt = [e, n, e, n];
  if (z < 0.079) {
    zoom(3.5, a, b);
    return;
  }
  const hit = (items, id) =>
    items.findIndex((t) => {
      if (!visible(t.box, pt)) return false;
      path(t[id]);
      return ctx.isPointInPath((a * canvas.width) / W, (b * canvas.height) / H, "evenodd");
    });
  const i = hit(P, 8),
    j = hit(B, 3);
  select(i >= 0 ? i : (B[j]?.[5]?.[0]?.[0] ?? -1), B[j] || P[i]?.main);
  if (innerWidth <= 730 && selected >= 0) {
    if ($("evidence").checked) $("evidenceKey").scrollIntoView({ block: "start" });
    else $("side").scrollTop = $("side").scrollHeight;
  }
  note("");
  share();
  paint();
}
function splitTo(v) {
  $("railTip").hidden = true;
  split = bound(v, 0.04, 0.96);
  $("splitter").style.left = split * 100 + "%";
  $("splitter").setAttribute("aria-valuenow", Math.round(split * 100));
  paint();
}
function show() {
  for (const k of ["year", "splitter", "left"]) $(k).hidden = !compare;
  $("transitTag").hidden = !$("transit").checked || compare;
  $("compare").setAttribute("aria-pressed", compare);
  $("now").setAttribute("aria-pressed", !compare);
  $("colorKey").hidden = !$("age").checked;
  $("review").hidden = !$("age").checked || !conflicts.length;
  $("guide").hidden = !$("age").checked;
  $("guide").textContent =
    "Colors show the date of the matched 3D source. Pink marks a later construction or completion year.";
  $("left").innerHTML =
    "<strong>" + $("year").value + "</strong> " + ($("year").value === "1916" ? "Bromley" : "Aerial");
  $("credit").textContent =
    "City of Cambridge GIS" +
    (compare && $("year").value === "1916" ? " · Bromley / Harvard Map Collection" : "") +
    (compare ? " · Modern lots on right" : " · FY2027 parcels");
  $("right").innerHTML = $("air").checked
    ? "<strong>2026</strong> City imagery"
    : "<strong>2026</strong> Vector map";
  changed(15);
}
function bind() {
  $("departures").disabled = false;
  $("departures").onclick = () => trips.open();
  $("review").textContent = "Inspect " + conflicts.length + " date conflicts →";
  $("review").onclick = () => {
    reviewIndex = (reviewIndex + 1) % conflicts.length;
    const b = conflicts[reviewIndex];
    compare = false;
    focus(b[5][0][0], b);
    show();
    $("review").textContent = "Next conflict · " + (reviewIndex + 1) + " of " + conflicts.length + " →";
  };
  $("sources").onclick = () => $("about").showModal();
  $("colorKey").innerHTML = bands
    .map(([c, t]) => '<span><i class="chip" style="background:' + c + '"></i>' + t + "</span>")
    .join("");
  $("evidence").onchange = () => {
    evidenceCard(foot);
    show();
  };
  $("evidenceAll").onclick = () => {
    place("city");
    $("evidenceKey").scrollIntoView({ block: "nearest" });
  };
  $("evidenceNext").onclick = () => evidenceFocus(evidenceRows[(evidenceRows.indexOf(foot) + 1) % evidenceRows.length]);
  $("transit").onchange = () => enableTransit();
  $("shops").onchange = () => { enableShops(); share(); };
  document.querySelectorAll("#shopKey [data-shops]").forEach(b => {
    b.onclick = () => changeShopFilter(b.dataset.shops, shopOpenOnly());
  });
  $("shopsOpen").onclick = () => changeShopFilter(shopGroup(), !shopOpenOnly());
  $("shopClose").onclick = () => {
    closeShopCard();
    paint();
  };
  $("shopCard").onkeydown = (e) => {
    if (e.key === "Escape") $("shopClose").click();
  };
  $("rail").onchange = () => { enableRail(); share(); };
  $("bus").onchange = () => { enableBus(); share(); };
  $("bikes").onchange = () => { enableBikes(); share(); };
  $("square").onchange = () => { enableSquare(); share(); };
  document.querySelectorAll("#squareKey [data-square]").forEach(b => (b.onclick = () => { setSquare(b.dataset.square); share(); }));
  $("busRoute").onchange = () => {
    setTransitPick($("busPick"), null);
    $("railTip").hidden = true;
    if (busLayer) busLayer.state.route = $("busRoute").value;
    busText();
    paint();
    share();
  };
  document.querySelectorAll("#railKey [data-rail]").forEach(b => (b.onclick = () => setRailMode(b.dataset.rail)));
  $("railYearIn").oninput = () => {
    setTransitPick($("railPick"), null);
    $("railTip").hidden = true;
    if (railLayer) railLayer.state.year = railYear();
    railText();
    paint();
  };
  $("railYearIn").onchange = share;
  $("transitNext").onclick = () => inspectTransit(transitLayer.next(transitKey));
  $("transitHome").onclick = () => inspectTransit();
  $("where").onchange = () => place($("where").value);
  $("year").onchange = show;
  for (const k of ["age", "lots", "air"]) $(k).onchange = show;
  $("now").onclick = () => {
    compare = false;
    show();
  };
  $("compare").onclick = () => {
    compare = true;
    show();
  };
  $("clear").onclick = () => {
    select(-1, null);
    share();
    paint();
  };
  $("plus").onclick = () => zoom(1.6);
  $("minus").onclick = () => zoom(1 / 1.6);
  $("all").onclick = () => { trips.close(); place("city"); };
  const divider = $("splitter");
  divider.onpointerdown = (e) => divider.setPointerCapture(e.pointerId);
  divider.onpointermove = (e) => {
    if (divider.hasPointerCapture(e.pointerId))
      splitTo((e.clientX - canvas.getBoundingClientRect().left) / W);
  };
  divider.onpointerup = () => share();
  divider.onkeydown = (e) => {
    if (["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) {
      e.preventDefault();
      splitTo(
        e.key === "Home"
          ? 0.04
          : e.key === "End"
            ? 0.96
            : split + (e.key === "ArrowLeft" ? -0.05 : 0.05),
      );
      share();
    }
  };
  canvas.onwheel = (e) => {
    e.preventDefault();
    zoom(Math.exp(-e.deltaY * 0.0018), e.offsetX, e.offsetY);
  };
  const points = new Map();
  let drag;
  canvas.onpointerleave = () => { $("railTip").hidden = true; };
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId);
    points.set(e.pointerId, e);
    drag = points.size === 1 ? [e.offsetX, e.offsetY] : null;
  };
  canvas.onpointermove = (e) => {
    const old = points.get(e.pointerId);
    if (!old) return railHover(e);
    if (points.size === 2) {
      const q = [...points.values()].find((a) => a.pointerId !== e.pointerId);
      const r = (v) => Math.hypot(q.offsetX - v.offsetX, q.offsetY - v.offsetY);
      if (r(old) > 4) zoom(r(e) / r(old), (q.offsetX + e.offsetX) / 2, (q.offsetY + e.offsetY) / 2);
    } else {
      if (trips.following && (!drag || Math.hypot(e.offsetX-drag[0], e.offsetY-drag[1]) >= 5)) trips.stopFollowing();
      x -= (e.offsetX - old.offsetX) / z;
      y += (e.offsetY - old.offsetY) / z;
      $("where").value = "custom";
      changed();
    }
    points.set(e.pointerId, e);
  };
  canvas.onpointerup = (e) => {
    if (drag && Math.hypot(e.offsetX - drag[0], e.offsetY - drag[1]) < 5) pick(e.offsetX, e.offsetY);
    points.delete(e.pointerId);
    drag = null;
  };
  canvas.onpointercancel = () => {
    points.clear();
    drag = null;
  };
  canvas.onkeydown = (e) => {
    if (e.key === "+" || e.key === "=") zoom(1.6);
    if (e.key === "-") zoom(1 / 1.6);
    if (e.key.startsWith("Arrow")) {
      if (trips.following) trips.stopFollowing();
      e.preventDefault();
      x += (({ ArrowLeft: -1, ArrowRight: 1 }[e.key] || 0) * 100) / z;
      y += (({ ArrowUp: 1, ArrowDown: -1 }[e.key] || 0) * 100) / z;
      changed();
    }
  };
  const q = $("search"),
    list = $("suggest");
  q.oninput = () => {
    list.replaceChildren();
    found = [];
    if (!q.value.trim()) {
      list.hidden = true;
      return;
    }
    found = mapSearch(q.value, 10);
    for (const [n, hit] of found.entries()) {
      const p = P[hit.lot],
        b = document.createElement("button");
      b.dataset.hit = n;
      const landmark = hit.landmark || addressUi?.matchingLandmark(p, q.value);
      b.textContent = landmark
        ? landmark[9].name + " · " + (landmark[9].address || p[0])
        : (hit.label || p?.[0] || p?.[2] || "") + " · " + (hit.point ? "Map location" : p[1]);
      b.onclick = () => openHit(hit);
      list.append(b);
    }
    if (!found.length) list.textContent = "No matching parcel";
    list.hidden = false;
  };
  q.onkeydown = (e) => {
    if (!list.hidden && !e.isComposing && e.key === "Enter") {
      const btn = list.querySelector("button");
      if (!found[btn?.dataset.hit]?.elsewhere) btn?.click();
    }
  };
  import("./search-keys.mjs").then(({ bindSearchKeys }) => {
    bindSearchKeys(q, list, {
      close: () => {
        list.hidden = true;
      },
      open: () => !list.hidden,
    });
  });
  document.addEventListener("pointerdown", (e) => {
    if (!e.target.closest("#searchBox")) list.hidden = true;
  });
  new ResizeObserver(resize).observe($("stage"));
}
async function init() {
  const res = await fetch("walk/sites.dat?v=20261223c");
  if (!res.ok) throw Error("Could not load parcels");
  const bytes = new Uint8Array(await res.arrayBuffer());
  const data =
    bytes[0] === 31
      ? await new Response(
          new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip")),
        ).json()
      : JSON.parse(new TextDecoder().decode(bytes));
  P = data.P;
  B = data.B;
  water = data.water;
  for (const poly of water) poly.box = box([poly]);
  for (const p of P) {
    p.box = box(p[8]);
    p.area = p[9];
  }
  for (const b of B) {
    b.box = box(b[3]);
    const p = P[b[5][0]?.[0]];
    if (!p) continue;
    if (b[9]?.name) (p.landmarks ??= []).push(b);
    const score = (b[2] === "BLDG" ? 1e8 : 0) + (b.box[2] - b.box[0]) * (b.box[3] - b.box[1]);
    if (!p.main || score > p.score) {
      p.main = b;
      p.score = score;
    }
  }
  conflicts = B.filter((b) => band(b) === 5 && b[5]?.length).sort(
    (a, b) => (b[9]?.completed || 0) - (a[9]?.completed || 0) || a[4] - b[4],
  );
  addressUi = await import("./baseline-search.mjs");
  mapSearch = addressUi.createMapSearch(P, B);
  addressUi.placeAddressTip();
  unpack("walk/addresses.json.gz").then((addresses) => {
    mapSearch = addressUi.createMapSearch(P, B, addresses);
    doors = addressUi.addressesByLot(addresses);
    showLotAddresses(P[selected]);
    if (document.activeElement === $("search") && $("search").value) $("search").oninput();
  }).catch((e) => console.warn("Address list unavailable", e));
  resize();
  bind();
  zoomReady = true;
  if ([...$("year").options].some((o) => o.value === params.get("year"))) {
    compare = true;
    $("year").value = params.get("year");
  }
  $("lots").checked = params.get("lots") !== "0";
  $("air").checked = params.get("air") !== "0";
  $("age").checked = params.get("dates") === "1";
  $("evidence").checked = params.get("evidence") === "1";
  for (const b of B) if (b[9]?.source?.startsWith("https://") && b[5]?.length) observations.set(b, b[9]);
  refreshEvidence();
  splitTo(+params.get("split") / 100 || 0.5);
  const i = P.findIndex((p) => p[2] === params.get("lot"));
  if (
    ["x", "y", "w"].every((k) => params.has(k) && Number.isFinite(+params.get(k))) &&
    +params.get("w") > 0
  ) {
    $("where").value = "custom";
    select(i, B.find((b) => b[4] === +params.get("row") && b[5].some((q) => q[0] === i)) || P[i]?.main);
    move(+params.get("x"), +params.get("y"), +params.get("w"));
  } else if (i >= 0)
    focus(
      i,
      B.find((b) => b[4] === +params.get("row") && b[5].some((q) => q[0] === i)),
    );
  else place(Object.hasOwn(plan, params.get("place")) ? params.get("place") : "central");
  if (params.has("bus")) {
    $("bus").checked = true;
    enableBus(params.get("bus") === "all" ? "" : params.get("bus"));
  }
  if (params.get("bikes") === "1") {
    $("bikes").checked = true;
    enableBikes();
  }
  if (params.has("shops")) {
    $("shops").checked = true;
    const wanted = params.get("shops").split(".");
    setShopFilter(["food", "shops"].find(g => wanted.includes(g)) || "all", wanted.includes("open"));
    enableShops();
  }
  if (params.has("square")) {
    $("square").checked = true;
    setSquare(["today", "brattle"].includes(params.get("square")) ? params.get("square") : "car-free");
    enableSquare(!params.has("x") && !params.has("departures") && !params.has("trip"));
  }
  if (params.has("rail")) {
    $("rail").checked = true;
    if (params.has("ry")) railWanted = +params.get("ry") || railWanted;
    enableRail(params.get("rail") === "history" ? "history" : "live");
  }
  if (params.has("transit")) {
    $("transit").checked = true;
    enableTransit(params.get("transit"), i < 0 && !params.has("x") && !params.has("place") &&
      !params.has("departures") && !params.has("trip"));
  }
  show();
  if (!$("air").checked && !compare) note("");
  trips.startFromUrl(params);
  addEventListener("hashchange", () => {
    const next = new URLSearchParams(location.hash.slice(1));
    if (next.has("departures") || next.has("trip")) trips.startFromUrl(next);
    else trips.close();
  });
  loadEvents().catch(() => evidenceUnavailable("Site history"));
  loadAssessments().catch(() => evidenceUnavailable("Assessment profiles"));
}
init().catch((e) => {
  console.error(e);
  note("The map could not start. " + e.message);
});
