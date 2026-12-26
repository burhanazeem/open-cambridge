// A missing map bundle cannot be treated as an empty intersection.
export function siteMessages(data, loc) {
  if (!data) return ["Site maps unavailable. Check the City records directly."];
  const site = data.sites[loc] || {};
  const items = [];
  if (site.floodway) items.push("FEMA floodway intersects this parcel.");
  if (site.flood100) items.push("FEMA 1% annual flood area overlaps this parcel.");
  if (site.flood500) items.push("FEMA 0.2% annual flood area overlaps this parcel.");
  if (site.wetland) items.push("Mapped wetland overlap. Confirm boundaries with the Conservation Commission.");
  else if (site.nearWetland) items.push("Within 100 ft of a mapped wetland. Check jurisdiction before siting work.");
  if (site.historic) items.push(site.historic + " historic district.");
  if (site.conservation) items.push(site.conservation + " neighborhood conservation district.");
  if (site.landmark) items.push("City preservation records overlap this parcel. Check for a landmark, preservation easement, agreement or restriction.");
  if (site.cases) items.push("Planning Board records include " + site.cases.map(([id, status, type]) =>
    [id, type, status].filter(Boolean).join(" · ")).join(", ") + ". Check decisions and conditions.");
  return items;
}

const references = [
  ["FloodViewer and Green Factor", "cdd/zoninganddevelopment/sustainabledevelopment/climateresiliencezoning"],
  ["Wetlands and floodplains", "services/conservationcommission"],
  ["Tree removal", "en/iwantto/applyforatreeremovalpermit"],
  ["Demolition review", "historic/districtshistoricproperties/demolitionreview"],
  ["Stormwater", "departments/publicworks/initiatives/stormwatermanagement/wastewaterandstormwatermanagementguidance"],
];

export function floodNote(levels) {
  if (!levels) return "No verified 2070 elevation match. Check FloodViewer.";
  const [ten, one, page] = levels;
  const ft = n => n == null ? "N/A" : n.toFixed(1) + " ft";
  return "2070 flood elevations · 10% annual chance " + ft(ten) + " · 1% " + ft(one) +
    ". City table p. " + page + ". These are elevations above Cambridge City Base. They do not measure water depth. Compare surveyed grade in the same datum. N/A does not establish safety.";
}

export function showChecks(el, data, loc) {
  const messages = siteMessages(data, loc);
  const hasLevels = data?.levels?.[loc]?.slice(0, 2).some(v => v != null);
  el.querySelector("summary").textContent = !data ? "Site maps unavailable" :
    messages.length ? "Site checks · " + messages.length + " flagged" :
    hasLevels ? "Site checks · flood elevations" : "Site checks · review maps";
  const body = el.querySelector("div");
  body.replaceChildren();
  for (const line of [...messages, floodNote(data?.levels?.[loc]),
    "Confirm the legal lot, easements and current permits with the City. Map overlaps alone cannot establish which rules apply.",
    "These checks omit flood design, riverfront limits, drainage, protected trees, contamination, demolition eligibility and building code."]) {
    const p = document.createElement("p");
    p.textContent = line;
    body.append(p);
  }
  const lot = document.createElement("a");
  lot.href = "lots/#" + encodeURIComponent(loc);
  lot.textContent = "Every Lot · project and yard checks ↗";
  lot.target = "_blank";
  lot.rel = "noopener";
  body.append(lot);
  for (const [title, path] of references) {
    const a = document.createElement("a");
    a.href = "https://www.cambridgema.gov/" + path;
    a.rel = "noopener";
    a.target = "_blank";
    a.textContent = title + " ↗";
    body.append(a);
  }
}
