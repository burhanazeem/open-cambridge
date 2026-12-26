// MBTA V3 JSON:API relationships are scoped by type. Never identify a trip by
// the route, headsign, proximity, or the bus that ran it on a previous day.
import { local, parseVehicles, distanceToLines, staleReport, LIVE_NEAR_FT } from "./rail.js";

export const isRail = route => /^(Red$|Green-|CR-|Blue$|Orange$|Mattapan$)/.test(route);
export const validId = id => typeof id === "string" && /^[\w.:-]{1,100}$/.test(id);
const relation = (item, name) => item?.relationships?.[name]?.data?.id;
const clock = new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", hour: "numeric", minute: "2-digit" });
export const localTime = ms => clock.format(ms).replace(" AM", "a").replace(" PM", "p");

export function catalog(rail, bus) {
  const stations = rail.stations.map(s => ({ ...s, station: true, name: s.id === "place-cntsq" ? "Central Square" : s.name }));
  const stops = [...stations, ...bus.stops.slice().sort((a, b) => a.name.localeCompare(b.name))];
  const index = new Map(stops.map(s => [s.id, s]));
  const paths = new Map(bus.routes.map(r => [r.id, r.patterns.map(p => p.line)]));
  for (const route of rail.routes)
    paths.set(route.id, rail.shapes.filter(s => s.route === route.id).map(s => s.line));
  return {
    stops, index,
    // A short straight-line radius, not a claim about walkability or transfers.
    boardIds(stop) {
      if (!stop.station) return [stop.id];
      return [stop.id, ...bus.stops.filter(s => Math.hypot(s.point[0] - stop.point[0], s.point[1] - stop.point[1]) <= 600)
        .map(s => s.id)];
    },
    inRange(v) {
      const lines = paths.get(v.route);
      return !!lines && distanceToLines(v.at, lines) <= (isRail(v.route) ? LIVE_NEAR_FT : 400);
    }
  };
}

export function predictionUrl(key, ids, colors = false) {
  if (!["trip", "stop"].includes(key) || !ids.length || !ids.every(validId)) throw Error("Unknown stop or trip");
  return "https://api-v3.mbta.com/predictions?filter[" + key + "]=" + ids.join(",") +
    (colors ? "&include=schedule&fields[prediction]=departure_time,schedule_relationship,trip,schedule,vehicle,stop,route,stop_sequence,revenue&fields[schedule]=departure_time,stop_sequence,pickup_type" :
      "&include=vehicle,trip,schedule,stop&sort=" + (key === "trip" ? "stop_sequence" : "departure_time"));
}

// Delay is a prediction minus its corresponding scheduled event, in minutes.
// Never substitute a missing timetable, an arrival for a departure, or GPS age.
export function delayStyle(minutes) {
  if (minutes == null) return { color: "#919898", text: "No schedule" };
  return { color: minutes >= 5 ? "#e4513d" : minutes >= 2 ? "#ffb02e" : "#25ba94",
    text: minutes === 0 ? "On time" : Math.abs(minutes) + " min " + (minutes < 0 ? "early" : "late") };
}

function matchingSchedule(p, schedule) {
  if (!schedule || ["trip", "stop", "route"].some(k =>
    relation(schedule, k) && relation(schedule, k) !== relation(p, k))) return null;
  const seq = schedule.attributes?.stop_sequence;
  return seq != null && p.attributes.stop_sequence != null && seq !== p.attributes.stop_sequence ? null : schedule;
}
function delayFor(p, schedule, event) {
  const scheduled = Date.parse(schedule?.attributes?.[event]);
  if (!Number.isFinite(scheduled)) return null;
  return Math.round((Date.parse(p.attributes[event]) - scheduled) / 60000);
}
const excluded = a => ["CANCELED", "CANCELLED", "SKIPPED", "NO_DATA"].includes(a.schedule_relationship) ||
  a.revenue === "NON_REVENUE";
function included(raw) {
  if (!Array.isArray(raw.data) || !Array.isArray(raw.included || [])) throw Error("Invalid prediction feed");
  return new Map((raw.included || []).map(i => [i.type + "/" + i.id, i]));
}

export function predictions(raw, { tripId = null, now = Date.now() } = {}) {
  const records = included(raw);
  const vehicles = parseVehicles({ data: (raw.included || []).filter(o => o.type === "vehicle"), included: raw.included }, now);
  const fleet = new Map(vehicles.map(v => [v.id, { ...v, at: local(v.lon, v.lat) }]));
  const rows = [];
  for (const p of raw.data) {
    const a = p.attributes, id = relation(p, "trip"), route = relation(p, "route"), stopId = relation(p, "stop");
    if (!a || excluded(a) || !validId(id) || !validId(route) || !validId(stopId) || (tripId && id !== tripId)) continue;
    const get = type => records.get(type + "/" + relation(p, type));
    const trip = get("trip"), stop = get("stop"), schedule = matchingSchedule(p, get("schedule"));
    if (relation(trip, "route") && relation(trip, "route") !== route) continue;
    if (!tripId && schedule?.attributes?.pickup_type === 1) continue;
    const event = a.departure_time ? "departure_time" : "arrival_time";
    const time = Date.parse(a[event]);
    if ((!tripId && !a.departure_time) || !Number.isFinite(time) || time < now - 30000) continue;
    const v = fleet.get(relation(p, "vehicle"));
    const current = v && v.route === route && v.tripId === id && !staleReport(v, now) && v.measured <= now + 30000;
    const name = stop?.attributes?.name || stopId;
    const parent = relation(stop, "parent_station");
    rows.push({ tripId: id, route, time, sequence: a.stop_sequence, stopId, parent, name,
      platform: stop?.attributes?.platform_code,
      headsign: a.trip_headsign || schedule?.attributes?.stop_headsign || trip?.attributes?.headsign || route,
      vehicle: current ? v : null, delay: delayFor(p, schedule, event) });
  }
  if (tripId) return rows.sort((a,b) => a.sequence - b.sequence || a.time - b.time);
  // A trip may call at several nearby boarding points. List the first only.
  const seen = new Set();
  return rows.sort((a,b) => a.time - b.time).filter(r => {
    if (seen.has(r.tripId)) return false;
    seen.add(r.tripId);
    return true;
  });
}

export function rideTarget(row, places, expectedVehicle, now = Date.now()) {
  const v = row?.vehicle;
  if (!v || !validId(v.id) || (expectedVehicle && expectedVehicle !== v.id) || staleReport(v, now) || v.measured > now + 30000 ||
      row.tripId !== v.tripId || row.route !== v.route || !places.inRange(v)) return null;
  return { ...v, vehicleId: v.id, headsign: row.headsign || v.headsign };
}

// One opt-in, citywide snapshot. Use the next predicted departure in Cambridge
// for this particular trip and vehicle. Keep unmatched vehicles visibly gray.
export function delayColors(raw, now = Date.now()) {
  const records = included(raw), next = new Map();
  for (const p of raw.data) {
    const id = relation(p, "trip"), vehicle = relation(p, "vehicle"), a = p.attributes;
    const time = Date.parse(a?.departure_time);
    if (!id || !vehicle || !Number.isFinite(time) || time < now || excluded(a)) continue;
    if (next.get(id)?.time <= time) continue;
    const schedule = matchingSchedule(p, records.get("schedule/" + relation(p, "schedule")));
    if (schedule?.attributes?.pickup_type === 1) continue;
    next.set(id, { vehicle, route: relation(p, "route"), time, delay: delayFor(p, schedule, "departure_time") });
  }
  return (v) => {
    const event = next.get(v.tripId);
    const valid = event && event.vehicle === v.id && event.route === v.route && event.time >= Date.now() - 30000;
    return delayStyle(valid ? event.delay : null).color;
  };
}
