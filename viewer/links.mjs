import { summerPreview } from "./summer-preview.mjs";
import { lightName } from "./lighting.js";
import { trialTextures } from "./oc-materials.js";
import { readPace } from "./walking.mjs";

// Links to a lot in the street viewer, such as #F_759365_2962999~row-17010.
// Building rows are [id, height, kind, , row, [[lot, ...], ...]].
export const onLot = (building, lot) => building?.[2] === "BLDG" && building[5][0]?.[0] === lot;

// The building a search result names. Building IDs repeat, so only accept one on this lot.
export const searchedBuilding = (buildings, { building, lot }) =>
  (building && buildings.find((b) => b[0] === building && onLot(b, lot))) || undefined;

export function searchTarget(buildings, parcels, hit) {
  // City address 10995 names the same building as 4, but links to the
  // adjoining lot at 8. Follow this one result to the building's primary
  // lot so the link, arrival card and permits all agree. A parcel range,
  // an unmatched point or a second building with the ID cannot opt in.
  if (hit.label === "6 Holworthy Ter" && hit.building === "279-35" && hit.point === null &&
      hit.lot === 10897 && parcels[hit.lot]?.[2] === "F_750462_2962644" &&
      parcels[8793]?.[2] === "F_750470_2962604") {
    const matches = buildings.filter(b => b[0] === hit.building && b[2] === "BLDG");
    const [b] = matches;
    if (matches.length === 1 && b[4] === 18126 &&
        JSON.stringify(b[5]) === "[[8793,96.6252],[10897,3.3748]]")
      return { lot: b[5][0][0], building: b };
  }
  return { lot: hit.lot, building: searchedBuilding(buildings, hit) };
}

// A click or a row link can identify a detached structure without
// assigning the parcel's postal address to it. Keep ambiguous overlaps
// out of the link and keep address searches on principal buildings.
function namedOnLot(b, lot) {
  return onLot(b,lot) || (b?.[2] === "OUTBLDG" && b[5].length === 1 &&
    b[5][0][0] === lot && b[5][0][1] >= 94);
}

// Locations without a lot still need to preserve the selected display modes.
export function viewLink(loc, { roof, plain }) {
  return "#" + loc + (roof ? "~roof" : "") + (plain ? "~geometry" : "");
}

// Riverbend is a named map point, with cycling on by default. An explicit
// opt-out must survive changing the view, copying the URL and going Back.
const riverbend = (hash) => /^#riverbend(?:~|$)/.test(hash);
export function pointViewLink(hash, state) {
  return riverbend(hash) || /^#(?:dome(?:~|$)|(?:point|district|crossing|wildlife|art)=)/.test(hash) ? viewLink(hash.slice(1).split("~")[0], state) : null;
}

// The parcel map keeps its layers in the hash. Accept "&art=1" there on a street link too, and
// move it to the query with the street's other layers. Null when the link has nothing to move.
export function artLink(href) {
  const url = new URL(href), hash = url.hash.replace(/&art=1(?=&|~|$)/, "");
  if (hash === url.hash && !/^#art=(?!1(?:~|$))/.test(hash)) return null;
  if (hash === url.hash && url.searchParams.get("art") === "1") return null;
  url.hash = hash;
  url.searchParams.set("art", "1");
  return url;
}

// A body between the camera and a stamp hides the lettering at close range.
// Honor an explicit third-person link and leave other landmarks alone.
export function pavementCloseup(item, params) {
  return !!(item.drawn || item.record.plate) && params.get("view") !== "third";
}

export function bikeLink(href, on) {
  const url = new URL(href);
  if (on) url.searchParams.set("bike", "1");
  else if (riverbend(url.hash)) url.searchParams.set("bike", "0");
  else url.searchParams.delete("bike");
  return url;
}

// Name the first of these buildings that stands on the lot. A large lot can hold many, and
// without a row the link opens the lot's main building.
export function lotLink(lot, loc, state, ...buildings) {
  const building = buildings.find((b) => namedOnLot(b, lot));
  return viewLink(loc, state) + (building ? "~row-" + building[4] : "");
}

// The building a link names, or undefined when the row is absent or on another lot.
export function linkedBuilding(modes, byRow, lot) {
  const token = modes.find((mode) => /^row-[1-9][0-9]*$/.test(mode));
  const building = token && byRow.get(Number(token.slice(4)));
  return { token, building: lot >= 0 && namedOnLot(building, lot) ? building : undefined };
}

// A missing layer parameter means its default. Cars and riders can also
// carry a simulation time instead of a simple on/off flag. Live feeds
// (trains, buses, bikes) stay off until asked for, so Walk opens without them.
const defaultLayers = new Set(["stops", "cars", "parked", "riders", "art"]);
export function layerValue(params, name) {
  return params.get(name) ?? (defaultLayers.has(name) ? "1" : "0");
}

export function setLayer(params, name, value) {
  if (value === (defaultLayers.has(name) ? "1" : "0")) params.delete(name);
  else params.set(name, value);
}

// Use the same defaults on first load and when returning to an earlier street.
export function walkSettings(params, hash = "") {
  return {
    pace: readPace(params.get("pace")),
    grade: (params.get("grade") ?? "film") === "film",
    textures: trialTextures(params),
    memorial: params.get("memorial") !== "0",
    avenue: params.get("avenue") !== "0",
    districts: params.get("districts") !== "0",
    textured: params.get("surfaces") !== "basic",
    stopSigns: layerValue(params, "stops") === "1",
    light: lightName(params.get("light") ?? (summerPreview || params.get("summer") === "1" ? "day" : null)),
    bike: riverbend(hash) ? params.get("bike") !== "0" : params.get("bike") === "1",
  };
}

// Back/Forward can change both the street and its settings. A query change can
// deliver only popstate, while a fragment change can deliver both events.
export function watchWalkLinks(win, navigate) {
  let popped;
  const visit = () => navigate(new URLSearchParams(win.location.search));
  win.addEventListener("popstate", () => {
    popped = win.location.href;
    visit();
  });
  win.addEventListener("hashchange", (e) => {
    if (popped !== e.newURL) visit();
    popped = null;
  });
}
