// The index is small enough to browse the whole city without loading the other
// days of movement rows. Only trusted slugs from the shipped index become paths.
import index from "../walk/traffic/index.json" with { type: "json" };
import { routeKey, summarize } from "./central-playback.mjs";

const titles = {
  central: "Mass Ave & Prospect",
  "cambridge-first": "Cambridge & First",
  "galileo-broadway": "Galilei Way & Broadway",
  "mass-alewife": "Mass Ave & Alewife Brook Pkwy",
  "mass-somerville": "Mass Ave & Somerville Ave",
  "homer-mount-auburn": "Homer Ave & Mt Auburn",
};
export const sites = index.map(row => ({
  ...row,
  title: titles[row.slug] || row.name.replaceAll("Massachusetts Avenue", "Mass Ave")
    .replaceAll("Mount Auburn", "Mt Auburn").replaceAll(" Street", "")
    .replaceAll(" Avenue", " Ave").replaceAll(" Road", " Rd").replace(" and ", " & "),
  total: row.motor + row.bicycle,
  file: row.slug === "central" ? "walk/central-counts.json" : "walk/traffic/" + row.slug + ".json",
}));
export const findSite = slug => sites.find(s => s.slug === slug) || sites.find(s => s.slug === "central");

// Missing quarter hours are distinct from unreported turns within a populated bin.
export function study(site, data) {
  if (data.source.id !== site.id || data.date !== "2026-12-16" || data.intervalMinutes !== 15 ||
      data.bins.length !== 96 || data.totals.motor !== site.motor || data.totals.bicycle !== site.bicycle)
    throw Error("Unexpected traffic snapshot for " + site.title);
  const routes = new Map();
  const missing = [];
  const totals = data.bins.map(({time, movements}) => {
    if (!movements.length) missing.push(time);
    for (const [from,to,kind] of movements) {
      const key = routeKey(from,to);
      if (!routes.has(key)) routes.set(key, {key, from, to, bikeOnly: true});
      if (kind !== "Bicycle") routes.get(key).bikeOnly = false;
    }
    return summarize(movements);
  });
  if (96 - missing.length !== site.bins || totals.reduce((n,r) => n + r.all, 0) !== site.total ||
      totals.reduce((n,r) => n + r.bike, 0) !== site.bicycle)
    throw Error("Inconsistent traffic counts for " + site.title);
  const order = ["W","E","N","S","NW","SE","NE","SW"];
  const entries = [...routes.values()].sort((a,b) =>
    order.indexOf(a.from) - order.indexOf(b.from) || order.indexOf(a.to) - order.indexOf(b.to));
  for (const r of entries) {
    r.rows = data.bins.map(({movements}) => summarize(movements.filter(
      ([from,to]) => r.from === from && r.to === to)));
  }
  return {totals, routes, entries, missing};
}

// Label the street that actually carries a movement, including offset approaches
// and the Garden Street turnaround. Use path geometry rather than compass codes
// to orient the labels on both camera projections.
export function describeLegs(site) {
  const axes = new Map();
  const names = site.slug === "central"
    ? { W: "Mass Ave W", E: "Mass Ave E", N: "Prospect St", S: "Central Sq" }
    : site.legs;
  for (const r of site.entries) {
    const path = site.path(r.from, r.to, r.bikeOnly ? "bike" : "car");
    r.path = path;
    r.origin = names[r.from];
    r.destination = site.exits?.[r.to] || names[r.to];
    r.description = site.legs[r.from] + " → " + (site.exits?.[r.to] || site.legs[r.to]);
    r.label = r.origin + " → " + r.destination;
    for (const [leg, label, s] of [[r.from, r.origin, -path.before], [r.to, r.destination, path.after]]) {
      const p = path.at(Math.sign(s) * Math.min(Math.abs(s), 126));
      const angle = Math.atan2(p.x - site.center[0], p.y - site.center[1]);
      const key = leg + "/" + label;
      if (!axes.has(key)) axes.set(key, {label, angle, keys: new Set()});
      axes.get(key).keys.add(r.key);
    }
  }
  return [...axes.values()];
}
