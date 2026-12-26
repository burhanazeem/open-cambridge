// Trains on the parcel map and in the street view, in two separate modes that never mix:
//   live     positions the MBTA reports, requested from the browser only while selected
//   history  dated lines and stations by year
// Everything is in the map's local US survey feet. Only marker sizes and labels use pixels.

// Massachusetts State Plane Mainland (EPSG:2249), the same Lambert Conformal Conic as
// layers/shapes.py. Returns local east and north in US survey feet.
const A = 6378137, F = 1 / 298.257222101, E2 = F * (2 - F), E = Math.sqrt(E2);
const RAD = Math.PI / 180, US_FOOT = 1200 / 3937, ORIGIN = [761000, 2963000];
const m = p => Math.cos(p) / Math.sqrt(1 - E2 * Math.sin(p) ** 2);
const t = p => Math.tan(Math.PI / 4 - p / 2) / ((1 - E * Math.sin(p)) / (1 + E * Math.sin(p))) ** (E / 2);
const LAT1 = (42 + 41 / 60) * RAD, LAT2 = (41 + 43 / 60) * RAD, LAT0 = 41 * RAD, LON0 = -71.5 * RAD;
const N = (Math.log(m(LAT1)) - Math.log(m(LAT2))) / (Math.log(t(LAT1)) - Math.log(t(LAT2)));
const FC = m(LAT1) / (N * t(LAT1) ** N), R0 = A * FC * t(LAT0) ** N;
export function local(lon, lat) {
  const r = A * FC * t(lat * RAD) ** N, th = N * (lon * RAD - LON0);
  return [(200000 + r * Math.sin(th)) / US_FOOT - ORIGIN[0], (750000 + R0 - r * Math.cos(th)) / US_FOOT - ORIGIN[1]];
}

export function measure(line) {
  const cum = [0];
  for (let i = 1; i < line.length; i++)
    cum.push(cum[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  return cum;
}

export function along(line, cum, d) {
  if (d <= 0) return line[0];
  if (d >= cum.at(-1)) return line.at(-1);
  let lo = 0, hi = cum.length - 1;
  while (hi - lo > 1) { const mid = (lo + hi) >> 1; cum[mid] <= d ? (lo = mid) : (hi = mid); }
  const k = (d - cum[lo]) / (cum[hi] - cum[lo] || 1);
  return [line[lo][0] + k * (line[hi][0] - line[lo][0]), line[lo][1] + k * (line[hi][1] - line[lo][1])];
}

export const openIn = (periods, year) => periods.some(([a, b]) => year >= a && (b == null || year < b));
export const nameIn = (names, year) => (names.filter(([y]) => y <= year).at(-1) || names[0])[1];

// Join by the vehicle's trip relationship, never by route alone. A trip may be
// absent or inconsistent during a change of service. Keep the position either way.
function relatedId(record, key) {
  const id = record?.relationships?.[key]?.data?.id;
  return typeof id === "string" && id ? id : null;
}

export function parseVehicles(json, retrieved) {
  const trips = new Map((json.included || []).filter(t => t.type === "trip" && t.id).map(t => [t.id, t]));
  return (json.data || []).map(v => {
    const a = v.attributes || {};
    const route = relatedId(v, "route"), tripId = relatedId(v, "trip");
    const trip = trips.get(tripId), tripRoute = relatedId(trip, "route"), direction = trip?.attributes?.direction_id;
    const conflict = (tripRoute && route && tripRoute !== route) ||
      (direction != null && a.direction_id != null && direction !== a.direction_id);
    const headsign = trip?.attributes?.headsign, stopId = relatedId(v, "stop");
    return {
      id: v.id, route, label: a.label, direction: a.direction_id,
      tripId: conflict ? null : tripId, stopId, stop: stopId,
      carriages: Array.isArray(a.carriages) ? a.carriages.map(c => c?.label ?? null) : [],
      patternId: conflict ? null : relatedId(trip, "route_pattern"),
      headsign: !conflict && typeof headsign === "string" ? headsign.trim() : "",
      lon: a.longitude, lat: a.latitude, bearing: a.bearing, status: a.current_status,
      measured: a.updated_at ? Date.parse(a.updated_at) : null, retrieved,
    };
  }).filter(v => Number.isFinite(v.lon) && Number.isFinite(v.lat));
}

export const vehiclesUrl = (routes, cars = false) => "https://api-v3.mbta.com/vehicles?filter[route]=" + routes.join(",") +
  "&fields[vehicle]=label,latitude,longitude,bearing,current_status,direction_id,updated_at" + (cars ? ",carriages" : "") +
  "&include=trip&fields[trip]=headsign,direction_id,route,route_pattern";
export const LIVE_URL = vehiclesUrl(["Red", "Green-D", "Green-E", "CR-Fitchburg", "CR-Lowell"], true);
export const LIVE_STALE_MS = 120000;
export const LIVE_NEAR_FT = 600;
export const LIVE_EVERY_MS = 15000;

// One request to the MBTA. Each vehicle gains its local position in feet.
export async function fetchLive(signal, url = LIVE_URL) {
  const retrieved = Date.now();
  const r = await fetch(url, { cache: "no-store", signal });
  if (!r.ok) throw Error("MBTA returned " + r.status);
  return parseVehicles(await r.json(), retrieved).map(v => ({ ...v, at: local(v.lon, v.lat) }));
}

// One polling session per viewer. Invalidate previous responses even if a request
// completes after the user switches layers or reopens Live.
// Accept either a fixed poll interval or a wait(error) callback for adaptive feeds.
export function liveSession(receive, request = fetchLive, wait = LIVE_EVERY_MS) {
  let current, timer;
  function stop() {
    clearTimeout(timer);
    current?.abort();
    current = null;
  }
  async function poll() {
    const controller = current = new AbortController();
    const timeout = setTimeout(() => controller.abort(), LIVE_EVERY_MS);
    let vehicles = [], error = null;
    try {
      vehicles = await request(controller.signal);
    } catch (e) {
      error = e.message || "unavailable";
    } finally {
      clearTimeout(timeout);
    }
    if (controller !== current) return;
    timer = setTimeout(poll, typeof wait === "function" ? wait(error) : wait);
    receive(vehicles, error);
  }
  return { stop, start() { stop(); return poll(); } };
}

export function staleReport(vehicle, now = Date.now()) {
  return !vehicle.measured || now - vehicle.measured > LIVE_STALE_MS;
}

// On the 2D map a report can become stale between polls. Refresh labels and
// markers at that boundary without fetching again or changing the last check time.
export function mapFeed(state, receive, request) {
  let expiry;
  function refresh() {
    clearTimeout(expiry);
    const now = Date.now();
    let next = Infinity;
    for (const v of state.live)
      if (!staleReport(v, now)) next = Math.min(next, v.measured + LIVE_STALE_MS + 1);
    if (next - now <= LIVE_STALE_MS + 1) expiry = setTimeout(refresh, next - now);
    state.onchange?.();
  }
  const feed = liveSession((vehicles, error) => {
    receive(vehicles, error);
    refresh();
  }, request);
  return { start: feed.start, stop() { clearTimeout(expiry); feed.stop(); } };
}

// The trip destination on the next line may differ from the current stop.
export function vehicleStatus(status, stopId) {
  if (status === "STOPPED_AT") return stopId ? "stopped at #" + stopId : "stopped at the stop";
  const next = stopId ? "stop " + stopId : "next stop";
  if (status === "INCOMING_AT") return "approaching " + next;
  if (status === "IN_TRANSIT_TO") return "in transit to " + next;
  return typeof status === "string" ? status.toLowerCase().replaceAll("_", " ") : "";
}

// Distance in feet from a point to the nearest of several lines.
export function distanceToLines(p, lines) {
  let best = Infinity;
  for (const line of lines)
    for (let i = 1; i < line.length; i++) {
      const [a, b] = line[i - 1], [c, d] = line[i], dx = c - a, dy = d - b;
      const k = Math.max(0, Math.min(1, ((p[0] - a) * dx + (p[1] - b) * dy) / (dx * dx + dy * dy || 1)));
      best = Math.min(best, Math.hypot(a + k * dx - p[0], b + k * dy - p[1]));
    }
  return best;
}

// The nearest service shape of the vehicle's route that runs in its direction of travel, and the
// distance along it. Bearing is degrees clockwise from north. Used only to lay a drawn train along
// track; the reported point stays as reported. Returns null when no shape is within maxGap feet.
export function matchTrack(vehicle, shapes, maxGap = LIVE_NEAR_FT) {
  let best = null;
  shapes.forEach((shape, index) => {
    if (shape.route !== vehicle.route) return;
    const { line, cum } = shape, p = vehicle.at;
    for (let i = 1; i < line.length; i++) {
      const [a, b] = line[i - 1], [c, d] = line[i], dx = c - a, dy = d - b, len2 = dx * dx + dy * dy || 1;
      const k = Math.max(0, Math.min(1, ((p[0] - a) * dx + (p[1] - b) * dy) / len2));
      const gap = Math.hypot(a + k * dx - p[0], b + k * dy - p[1]);
      if (gap > maxGap) continue;
      let score = gap;
      if (Number.isFinite(vehicle.bearing)) {
        const hx = Math.sin(vehicle.bearing * RAD), hy = Math.cos(vehicle.bearing * RAD);
        if ((dx * hx + dy * hy) < 0) score += maxGap;   // runs the other way: prefer the opposite shape
      } else if (vehicle.direction != null && shape.direction != null && vehicle.direction !== shape.direction) {
        score += maxGap;
      }
      if (!best || score < best.score) best = { index, d: cum[i - 1] + k * Math.sqrt(len2), gap, score };
    }
  });
  return best;
}

// Fleet classes (data/train-fleet.json, from Railwayback's fleet records) that run on a route.
export function fleetFor(fleet, routeId) {
  const id = String(routeId || "");
  return (fleet?.classes || []).filter(c => (c.routes || []).some(r => r === id || (r === "CR" && id.startsWith("CR-"))));
}
// The class whose car-number ranges include a live vehicle label (the lead car number).
export function classForLabel(fleet, routeId, label) {
  const n = parseInt(String(label || "").match(/\d+/)?.[0], 10);
  if (!Number.isFinite(n)) return null;
  return fleetFor(fleet, routeId).find(c => (c.numbers || []).some(([a, b]) => n >= a && n <= b)) || null;
}

const time = ms => (ms ? new Date(ms).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) : "");
// A successful fetch can still contain old vehicle measurements.
export function reportTime(v) {
  if (!v.measured) return "Report time unknown";
  return time(v.measured) + (staleReport(v) ? " (over 2 minutes old)" : "");
}
export function liveCount(vehicles, singular, plural) {
  const now = Date.now(), old = vehicles.filter(v => staleReport(v, now)).length;
  const fresh = vehicles.length - old;
  return fresh + " " + (fresh === 1 ? singular : plural) + " live" + (old ? " · " + old + " stale" : "");
}
// The card shown on hover or click: what the train is, where its position comes from, and sources.
export function trainCard({ fleet, vehicle, routeName, where = "", car = null }) {
  const v = car ? { ...vehicle, label: car.label || (car.car === 0 ? vehicle.label : null) } : vehicle;
  const lines = [], sources = ["https://www.mbta.com/developers/v3-api"];
  lines.push([v.label && "Car " + v.label, vehicleStatus(v.status, v.stopId), reportTime(v)]
    .filter(Boolean).join(" · "));
  if (v.headsign) lines.push("Toward " + v.headsign);
  const match = classForLabel(fleet, v.route, v.label);
  if (match) {
    lines.push([match.name, match.builder && "built by " + match.builder, match.builtYears && "built " + match.builtYears,
      match.inServiceSince && "in service since " + match.inServiceSince, match.lengthFt, match.power,
      match.status && match.status !== "active" && match.status].filter(Boolean).join(" · "));
    if (match.facts?.[0]) lines.push(match.facts[0]);
    sources.push(...(match.sources || []));
  }
  if (car) lines.push("Car " + (car.car + 1) + " of " + car.of + (car.lead ? ", the locomotive" : ""));
  if (where) lines.push(where.trim());
  return { title: routeName, lines, vehicle, sources: [...new Set(sources.filter(u => /^https?:\/\//.test(u)))] };
}

export async function railLayer() {
  const [shapesResponse, historyResponse, depthResponse, fleetResponse] = await Promise.all([
    fetch("data/service-shapes.json"), fetch("data/rail-history.json"), fetch("data/rail-depth.json").catch(() => null),
    fetch("data/train-fleet.json").catch(() => null)]);
  if (!shapesResponse.ok || !historyResponse.ok) throw Error("Missing rail data");
  const service = await shapesResponse.json(), history = await historyResponse.json();
  const depth = depthResponse?.ok ? await depthResponse.json() : null;
  const fleet = fleetResponse?.ok ? await fleetResponse.json() : null;
  const depthById = new Map((depth?.shapes || []).map(s => [s.id, s]));
  const shapes = service.shapes.map(s => ({ ...s, cum: measure(s.line), depth: depthById.get(s.id) }));
  const routes = service.routes;
  const colorOf = id => routes.find(r => r.id === id)?.color || "#555";
  const state = { mode: "live", year: 1912, live: [], liveError: null, liveAt: 0 };
  let targets = [];

  // Grade and estimated depth near a reported position (see layers/underground.py).
  function whereAt(vehicle) {
    const hit = matchTrack(vehicle, shapes);
    const shape = hit && shapes[hit.index];
    if (!shape?.depth?.grade) return "";
    let k = shape.cum.findIndex(c => c >= hit.d);
    if (k < 0) k = shape.cum.length - 1;
    const grade = shape.depth.grade[k], z = shape.depth.depth_ft[k], h = shape.depth.height_ft?.[k];
    if (grade === 7 && z != null) return "Underground, about " + Math.round(z) + " ft down";
    if (grade === 4) return "Elevated" + (h ? ", about " + Math.round(h) + " ft up" : "");
    return "";
  }

  const feed = mapFeed(state, (vehicles, error) => {
    state.live = vehicles.filter(v => distanceToLines(v.at, shapes.map(s => s.line)) <= LIVE_NEAR_FT);
    state.liveAt = Date.now();
    state.liveError = error;
  });

  function setMode(mode) {
    feed.stop();
    state.mode = mode;
    state.live = [];
    state.liveAt = 0;
    state.liveError = null;
    targets = [];
    if (mode === "live") feed.start();
  }

  function details() {
    if (state.mode === "live") {
      if (state.liveError) return "Live trains unavailable. Retrying.";
      if (!state.liveAt) return "Loading live trains…";
      return liveCount(state.live, "train", "trains") + " · checked " + time(state.liveAt);
    }
    const open = history.records.filter(r => openIn(r.periods, state.year));
    const lines = open.filter(r => r.kind === "line").length, stations = open.filter(r => r.kind === "station").length;
    return state.year + " · " + lines + " lines, " + stations + " stations";
  }

  function draw(ctx, W, H, x, y, z) {
    const screen = ([e, n]) => [W / 2 + (e - x) * z, H / 2 - (n - y) * z];
    const path = pts => { ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(...screen(p)) : ctx.moveTo(...screen(p))); };
    const stroke = (c, w) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.stroke(); };
    const dot = ([a, b], r, fill, ring = "#fffefa", hollow = false) => {
      ctx.beginPath(); ctx.arc(a, b, r, 0, 2 * Math.PI);
      ctx.lineWidth = 3; ctx.strokeStyle = ring; ctx.stroke();
      if (hollow) { ctx.lineWidth = 2; ctx.strokeStyle = fill; ctx.stroke(); } else { ctx.fillStyle = fill; ctx.fill(); }
    };
    const label = (p, text, color = "#173a3c") => {
      if (z < 0.09) return;
      const [a, b] = screen(p);
      ctx.font = "600 11px system-ui"; ctx.textAlign = "left"; ctx.textBaseline = "middle";
      ctx.lineWidth = 4; ctx.strokeStyle = "#fffefa"; ctx.strokeText(text, a + 9, b);
      ctx.fillStyle = color; ctx.fillText(text, a + 9, b);
    };
    ctx.save();
    ctx.lineJoin = ctx.lineCap = "round";
    targets = [];
    const r = Math.max(3.5, Math.min(8, 10 * z));
    if (state.mode === "history") {
      for (const rec of history.records.filter(rec => rec.kind === "line")) {
        const now = openIn(rec.periods, state.year), started = rec.periods[0][0] <= state.year;
        if (!started) continue;
        for (const run of rec.lines) {
          path(run);
          if (!now) ctx.setLineDash([6, 6]);
          stroke("#fffefa", 6);
          stroke(now ? colorOf(rec.route) : "#8a8f8a", now ? 3.5 : 2);
          ctx.setLineDash([]);
        }
      }
      for (const rec of history.records.filter(rec => rec.kind === "station")) {
        if (rec.periods[0][0] > state.year) continue;
        const now = openIn(rec.periods, state.year), p = screen(rec.point);
        if (rec.estimated) ctx.setLineDash([3, 3]);
        dot(p, r, now ? colorOf(rec.route) || "#173a3c" : "#8a8f8a", "#fffefa", !now || rec.estimated);
        ctx.setLineDash([]);
        label(rec.point, nameIn(rec.names, state.year) + (now ? "" : " (closed)") + (rec.estimated ? " · place estimated" : ""),
          now ? "#173a3c" : "#6b6f6b");
        targets.push({ rec, a: p[0], b: p[1], radius: Math.max(11, r + 3) });
      }
    } else {
      for (const s of shapes) {
        path(s.line);
        stroke("#fffefa", 5);
        stroke(colorOf(s.route) + "aa", 2.2);
      }
      for (const st of service.stations) {
        const [a, b] = screen(st.point);
        dot([a, b], r * 0.75, "#fffefa", "#173a3c");
        label(st.point, st.name);
        // Keep the station name selectable when a train covers the marker.
        targets.push({ station: st, a, b, radius: Math.max(10, r + 2),
          labelWidth: z >= 0.09 ? ctx.measureText(st.name).width + 9 : 0 });
      }
      for (const v of state.live) {
        const p = screen(v.at), stale = staleReport(v);
        const color = stale ? colorOf(v.route) : state.vehicleColor?.(v) || colorOf(v.route);
        dot(p, r, color, "#fffefa", stale);
        targets.push({ vehicle: v, a: p[0], b: p[1], radius: Math.max(11, r + 3) });
      }
    }
    ctx.restore();
  }

  function hit(a, b) {
    // Pick the topmost marker when a train is over its station.
    const found = targets.findLast(t => Math.hypot(t.a - a, t.b - b) <= t.radius) ||
      targets.find(t => t.labelWidth && a >= t.a && a <= t.a + t.labelWidth && Math.abs(t.b - b) <= 8);
    if (!found) return null;
    if (found.rec) {
      const rec = found.rec, span = rec.periods.map(([o, c]) => o + "–" + (c ?? "today")).join(", ");
      return { text: nameIn(rec.names, state.year) + " · " + span, sources: rec.sources };
    }
    if (found.station) {
      const s = found.station;
      const lines = [s.routes.map(id => routes.find(r => r.id === id)?.name || id).join(", ")];
      const card = { title: s.name, lines, stopId: s.id, sources: ["https://www.mbta.com/stops/" + encodeURIComponent(s.id)] };
      return { card, stopId: s.id, text: card.title + ". " + lines[0], sources: card.sources };
    }
    return vehicleHit(found.vehicle.id);
  }

  function vehicleHit(id) {
    const v = state.live.find(v => v.id === id);
    if (!v) return null;
    const card = trainCard({ fleet, vehicle: v, routeName: routes.find(r => r.id === v.route)?.name || v.route, where: whereAt(v) });
    if (depth && card.lines.some(l => l.startsWith("Underground") || l.startsWith("Elevated"))) card.sources.push(depth.sources.massgis.url);
    return { vehicleId: v.id, vehicle: v, card, text: card.title + ". " + card.lines.join(" "), sources: card.sources };
  }

  return { state, setMode, details, draw, hit, vehicleHit, service, history, fleet,
    stop() { setMode("off"); } };
}
