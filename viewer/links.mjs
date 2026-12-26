import { lightName } from "./lighting.js";
import { trialTextures } from "./oc-materials.js";
import { readPace } from "./walking.mjs";

// Links to a lot in the street viewer, such as #F_759365_2962999~row-17010.
// Building rows are [id, height, kind, , row, [[lot, ...], ...]].
export const onLot = (building, lot) => building?.[2] === "BLDG" && building[5][0]?.[0] === lot;

// The building a search result names. Building IDs repeat, so only accept one on this lot.
export const searchedBuilding = (buildings, { building, lot }) =>
  (building && buildings.find((b) => b[0] === building && onLot(b, lot))) || undefined;

// Locations without a lot still need to preserve the selected display modes.
export function viewLink(loc, { roof, plain }) {
  return "#" + loc + (roof ? "~roof" : "") + (plain ? "~geometry" : "");
}

// Riverbend is a named map point, with cycling on by default. An explicit
// opt-out must survive changing the view, copying the URL and going Back.
const riverbend = (hash) => /^#riverbend(?:~|$)/.test(hash);
export function pointViewLink(hash, state) {
  return riverbend(hash) || /^#(?:dome(?:~|$)|(?:point|district|crossing)=)/.test(hash) ? viewLink(hash.slice(1).split("~")[0], state) : null;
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
  const building = buildings.find((b) => onLot(b, lot));
  return viewLink(loc, state) + (building ? "~row-" + building[4] : "");
}

// The building a link names, or undefined when the row is absent or on another lot.
export function linkedBuilding(modes, byRow, lot) {
  const token = modes.find((mode) => /^row-[1-9][0-9]*$/.test(mode));
  const building = token && byRow.get(Number(token.slice(4)));
  return { token, building: lot >= 0 && onLot(building, lot) ? building : undefined };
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
    stopSigns: params.get("stops") === "1",
    light: lightName(params.get("light")),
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
