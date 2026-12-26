// MBTA bus routes on the parcel map: each route's paths and stops from data/bus-routes.json,
// and live buses where the MBTA reports them. No timetable. Live positions are requested from the
// browser only while the layer is on, every 15 seconds, without a key (see viewer/rail.js).
import { fetchLive, vehiclesUrl, distanceToLines, mapFeed, staleReport, reportTime, liveCount, vehicleStatus } from "./rail.js";

const LIVE_NEAR_FT = 400;
const BUS_FT = [40, 8.5];   // length and width, as in the street view (walk-buses.js BUS)

// Several branches can share a street. Prefer the trip's exact pattern when it
// agrees with this snapshot's route and the vehicle's reported direction.
export function reportedPattern(route, vehicle) {
  if (!vehicle.patternId || (vehicle.route && route?.id !== vehicle.route)) return null;
  return route?.patterns.find(p => p.id === vehicle.patternId &&
    (vehicle.direction == null || p.direction === vehicle.direction));
}

export function variantFor(route, vehicle) {
  const reported = reportedPattern(route, vehicle);
  if (reported) return reported;
  if (!vehicle.at) return null;
  let best = null;
  for (const p of route.patterns) {
    if (vehicle.direction != null && p.direction !== vehicle.direction) continue;
    const gap = distanceToLines(vehicle.at, [p.line]);
    if (!best || gap < best.gap || (gap === best.gap && p.typicality === "typical")) best = { pattern: p, gap };
  }
  return best?.pattern || null;
}

// Where to draw a live bus on the map: on the nearest of its route's paths, preferring variants in
// its reported direction, turned along that path in its direction of travel, so a bus never lies
// across its street. A bus more than ON_PATH_FT from its own route (deadheading or on a detour) goes
// on the nearest path of any route instead, turned the way its bearing points. Farther than that
// from every path, it stays where reported, still turned along the nearest path.
const ON_PATH_FT = 150, OTHER_DIRECTION_FT = 60;
function nearestOn(patterns, vehicle, own) {
  let best = null;
  for (const p of patterns) {
    const other = own && vehicle.direction != null && p.direction !== vehicle.direction;
    const line = p.line;
    for (let i = 1; i < line.length; i++) {
      const [ax, ay] = line[i - 1], ux = line[i][0] - ax, uy = line[i][1] - ay, L2 = ux * ux + uy * uy;
      if (!L2) continue;
      const t = Math.max(0, Math.min(1, ((vehicle.at[0] - ax) * ux + (vehicle.at[1] - ay) * uy) / L2));
      const at = [ax + t * ux, ay + t * uy], gap = Math.hypot(at[0] - vehicle.at[0], at[1] - vehicle.at[1]);
      const score = gap + (other ? OTHER_DIRECTION_FT : 0);
      // A variant in the other direction runs the other way along the same street.
      if (!best || score < best.score) best = { at, gap, score, heading: Math.atan2(ux, uy) + (other ? Math.PI : 0) };
    }
  }
  return best;
}
export function placeOnRoute(route, vehicle, allPatterns = []) {
  const reported = reportedPattern(route, vehicle);
  if (reported) {
    const match = nearestOn([reported], vehicle, true);
    if (match && match.gap <= ON_PATH_FT) return { at: match.at, heading: match.heading, onPath: true };
  }
  const own = nearestOn(route?.patterns || [], vehicle, true);
  if (own && own.gap <= ON_PATH_FT) return { at: own.at, heading: own.heading, onPath: true };
  const any = nearestOn(allPatterns, vehicle, false);
  const bearing = Number.isFinite(vehicle.bearing) ? (vehicle.bearing * Math.PI) / 180 : null;
  const best = any && (!own || any.gap < own.gap) ? any : own;
  if (!best) return { at: vehicle.at, heading: bearing, onPath: false };
  let heading = best.heading;
  if (best === any && bearing != null && Math.cos(heading - bearing) < 0) heading += Math.PI;
  return best.gap <= ON_PATH_FT ? { at: best.at, heading, onPath: true } : { at: vehicle.at, heading, onPath: false };
}

// The card for a live bus, shared by the map and the street view.
export function busCard(route, v) {
  const p = !v.headsign && route && variantFor(route, v);
  const lines = [[v.label && "Bus " + v.label, vehicleStatus(v.status, v.stopId), reportTime(v)].filter(Boolean).join(" · ")];
  if (v.headsign) lines.push("Toward " + v.headsign);
  else if (p?.toward) lines.push("Toward " + p.toward + (p.id && p.id === v.patternId ? " (route pattern)" : " (estimated)"));
  return { title: "Route " + (route?.name || v.route) + (route ? ": " + route.long_name : ""), lines, vehicle: v,
    sources: ["https://www.mbta.com/developers/v3-api", "https://www.mbta.com/schedules/" + encodeURIComponent(v.route)] };
}

export function routeSummary(route) {
  return route.patterns.map(p => [p.name, p.typicality !== "typical" && (p.when || "occasional"),
    p.days.length === 7 ? "daily" : p.days.join(", "), p.stops.length + (p.stops.length === 1 ? " stop" : " stops")]
    .filter(Boolean).join(" · "));
}

export async function busLayer() {
  const response = await fetch("data/bus-routes.json");
  if (!response.ok) throw Error("Missing bus data");
  const data = await response.json();
  const routes = new Map(data.routes.map(r => [r.id, r]));
  const stops = new Map(data.stops.map(s => [s.id, s]));
  const lines = data.routes.flatMap(r => r.patterns.map(p => p.line));
  const allPatterns = data.routes.flatMap(r => r.patterns);
  const state = { route: "", live: [], liveAt: 0, error: null };
  let targets = [];
  const url = vehiclesUrl([...routes.keys()]);
  const feed = mapFeed(state, (vehicles, error) => {
    state.live = vehicles.filter(v => distanceToLines(v.at, lines) <= LIVE_NEAR_FT);
    state.liveAt = Date.now();
    state.error = error;
  }, signal => fetchLive(signal, url));

  function details() {
    const r = routes.get(state.route);
    const live = state.error ? "Live buses unavailable. Retrying." : !state.liveAt ? "Loading live buses…" :
      liveCount(state.live.filter(v => !state.route || v.route === state.route), "bus", "buses");
    if (!r) return data.routes.length + " routes · " + data.stops.length + " stops · " + live;
    return "Route " + r.name + ": " + r.long_name + " · " + live;
  }

  function draw(ctx, W, H, x, y, z) {
    const screen = ([e, n]) => [W / 2 + (e - x) * z, H / 2 - (n - y) * z];
    ctx.save();
    ctx.lineJoin = ctx.lineCap = "round";
    targets = [];
    const pick = state.route;
    for (const r of data.routes) {
      const on = !pick || r.id === pick;
      for (const p of r.patterns) {
        ctx.beginPath();
        p.line.forEach((q, i) => (i ? ctx.lineTo(...screen(q)) : ctx.moveTo(...screen(q))));
        if (p.typicality !== "typical") ctx.setLineDash([5, 5]);
        ctx.strokeStyle = on ? "#7a5a00" : "#7a5a0022";
        ctx.lineWidth = on && pick ? 4.5 : 2.6;
        ctx.stroke();
        ctx.strokeStyle = on ? r.color : r.color + "33";
        ctx.lineWidth = on && pick ? 2.8 : 1.4;
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }
    if (z >= 0.12) {
      const rad = Math.max(2.5, Math.min(5, 6 * z));
      for (const s of data.stops) {
        if (pick && !s.routes.includes(pick)) continue;
        const [a, b] = screen(s.point);
        ctx.beginPath();
        ctx.arc(a, b, rad, 0, 2 * Math.PI);
        ctx.fillStyle = "#fffefa";
        ctx.fill();
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = "#7a5a00";
        ctx.stroke();
        targets.push({ stop: s, a, b, radius: Math.max(9, rad + 3) });
      }
    }
    // Each bus at twice its real size, 80 by 17 ft, turned along its path, so it grows as you zoom
    // in. Zoomed out it stays at least 20 px long, and its route number shows once it is 28 px long.
    const length = Math.max(2 * BUS_FT[0] * z, 20), width = length * BUS_FT[1] / BUS_FT[0], labels = length >= 28;
    const font = Math.round(Math.min(Math.max(width * 0.62, 12), 26));
    ctx.font = "800 " + font + "px system-ui";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const v of state.live) {
      if (pick && v.route !== pick) continue;
      const place = placeOnRoute(routes.get(v.route), v, allPatterns);
      const [a, b] = screen(place.at), stale = staleReport(v), name = routes.get(v.route)?.name || v.route;
      const turn = place.heading ?? 0, color = stale ? "#fffefa" : state.vehicleColor?.(v) || "#ffc72c";
      ctx.save();
      ctx.translate(a, b);
      ctx.rotate(turn);   // bearing clockwise from north; the canvas turns clockwise with y down
      ctx.beginPath();
      ctx.roundRect(-width / 2, -length / 2, width, length, width * 0.22);
      ctx.lineWidth = 4;
      ctx.strokeStyle = "#fffefa";
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.fill();
      ctx.lineWidth = stale ? 2 : 1.6;
      ctx.strokeStyle = stale ? "#a07800" : "#7a5a00";
      ctx.stroke();
      if (place.heading != null) {   // windshield at the front
        ctx.fillStyle = "#2b2100";
        ctx.fillRect(-width * 0.34, -length / 2 + length * 0.04, width * 0.68, length * 0.07);
      }
      ctx.restore();
      const inside = width >= font * 1.25 && ctx.measureText(name).width <= length * 0.8;
      if (!labels) {
        // Too small to label: hover for the card.
      } else if (inside) {
        ctx.lineWidth = 3;
        ctx.strokeStyle = color === "#ffc72c" ? color : "#fffefa";
        ctx.strokeText(name, a, b + 1);
        ctx.fillStyle = stale ? "#7a5a00" : "#2b2100";
        ctx.fillText(name, a, b + 1);
      } else {
        const half = ctx.measureText(name).width / 2 + 5, top = b - length / 2 - font - 6;
        ctx.beginPath();
        ctx.roundRect(a - half, top, half * 2, font + 6, 5);
        ctx.fillStyle = "#fffefa";
        ctx.fill();
        ctx.lineWidth = 1.4;
        ctx.strokeStyle = "#7a5a00";
        ctx.stroke();
        ctx.fillStyle = "#2b2100";
        ctx.fillText(name, a, top + (font + 6) / 2 + 1);
      }
      targets.push({ bus: v, a, b, radius: Math.max(length / 2 + 4, 9) });
    }
    ctx.restore();
  }

  function hit(a, b) {
    const found = targets.slice().reverse().find(t => Math.hypot(t.a - a, t.b - b) <= t.radius);
    if (!found) return null;
    if (found.stop) {
      const s = found.stop;
      const card = { title: s.name, stopId: s.id, lines: ["Stop " + s.id, "Routes " + s.routes.map(id => routes.get(id)?.name || id).join(", ")],
        sources: ["https://www.mbta.com/stops/" + encodeURIComponent(s.id)] };
      return { card, stopId: s.id, text: card.title + ". " + card.lines.join(" "), sources: card.sources };
    }
    return vehicleHit(found.bus.id);
  }

  function vehicleHit(id) {
    const v = state.live.find(v => v.id === id && (!state.route || v.route === state.route));
    if (!v) return null;
    const card = busCard(routes.get(v.route), v);
    return { vehicleId: v.id, vehicle: v, card, text: card.title + ". " + card.lines.join(" "), sources: card.sources };
  }

  return {
    data, routes, state, details, draw, hit, vehicleHit, routeSummary,
    start() { feed.start(); },
    stop() {
      feed.stop();
      state.live = [];
      state.liveAt = 0;
      state.error = null;
      targets = [];
    },
  };
}
