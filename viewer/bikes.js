// Bike share stations on the parcel map and in the street view (viewer/walk-bikes.js), read live from
// the public GBFS feed. The browser asks for it only while the layer is on: the station list
// once an hour, and bike and dock counts every minute, which is how often the feed changes. No key.
// Nothing is saved in this repository, so a station that moves or closes needs no update here.
import { local, liveSession, LIVE_EVERY_MS } from "./rail.js";

const FEED = "https://gbfs.lyft.com/gbfs/2.3/bos/en/";
export const STATIONS_URL = FEED + "station_information.json", STATUS_URL = FEED + "station_status.json";
export const CAMBRIDGE = "8";              // region_id, named in the feed's 1.1 system_regions.json
export const BIKES_EVERY_MS = 60000;
export const SILENT_MS = 3600000;          // a station that has not reported for an hour has no known count
const STATIONS_EVERY_MS = 3600000;
const SOURCES = ["https://bluebikes.com/system-data"];
const count = n => Number.isSafeInteger(n) && n >= 0;

// The feed's two files as one plain record per station in Cambridge. Counts are kept as reported.
export function parseStations(information, status) {
  const reports = new Map((status?.data?.stations || []).map(s => [s.station_id, s]));
  return (information?.data?.stations || [])
    .filter(s => s.region_id === CAMBRIDGE && s.station_id && Number.isFinite(s.lon) && Number.isFinite(s.lat))
    .map(s => {
      const r = reports.get(s.station_id);
      const bikes = r?.num_bikes_available, docks = r?.num_docks_available;
      const measured = count(bikes) && count(docks) && count(r.last_reported) && r.last_reported < 8640000000000
        ? r.last_reported * 1000 : null;
      return {
        id: s.station_id, name: s.name, at: local(s.lon, s.lat), capacity: count(s.capacity) ? s.capacity : 0,
        installed: !r || !!r.is_installed, renting: !!r?.is_renting, returning: !!r?.is_returning,
        bikes, docks, measured,
        ebikes: count(r?.num_ebikes_available) ? r.num_ebikes_available : 0,
        broken: count(r?.num_bikes_disabled) ? r.num_bikes_disabled : 0,
      };
    })
    .filter(s => s.installed);
}

// Whether a station's counts can be shown. Some stations stop reporting for hours, and the feed then
// lists all their bikes as out of service, which must not read as an empty station.
export const reporting = (s, now = Date.now()) =>
  !!s.measured && s.measured <= now + BIKES_EVERY_MS && now - s.measured <= SILENT_MS;

const many = (n, one, more = one + "s") => n + " " + (n === 1 ? one : more);
export function bikeCard(s, now = Date.now()) {
  const card = { title: s.name, lines: [], sources: SOURCES };
  if (!reporting(s, now)) {
    card.lines.push(s.measured > 86400000 * 2 && s.measured <= now
      ? "No count since " + new Date(s.measured).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })
      : "No current count");
    if (s.capacity) card.lines.push(many(s.capacity, "dock"));
    if (s.placement) card.lines.push(s.placement);
    return card;
  }
  card.lines.push([many(s.bikes, "bike") + (s.ebikes ? " (" + s.ebikes + " electric)" : ""), many(s.docks, "open dock"),
    new Date(s.measured).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })].join(" · "));
  if (s.broken) card.lines.push(many(s.broken, "bike") + " out of service");
  if (!s.renting) card.lines.push("Not renting now");
  if (!s.returning) card.lines.push("Not taking returns now");
  if (s.placement) card.lines.push(s.placement);
  return card;
}

async function read(url, signal, cache) {
  const response = await fetch(url, { signal, cache });
  if (!response.ok) throw Error("Bike share feed returned " + response.status);
  return response.json();
}

// Poll while shown. receive(stations, error): after a failed request the stations stay where they
// are, without counts, because their places have not changed.
export function bikeFeed(receive, get = read) {
  let information = null, informationAt = 0, last = [];
  return liveSession((stations, error) => {
    last = error ? last.map(s => ({ ...s, measured: null })) : stations;
    receive(last, error);
  }, async signal => {
    const old = !information || Date.now() - informationAt > STATIONS_EVERY_MS;
    const [list, status] = await Promise.all([old ? get(STATIONS_URL, signal, "default") : information, get(STATUS_URL, signal, "no-store")]);
    if (!Array.isArray(list?.data?.stations) || !Array.isArray(status?.data?.stations))
      throw Error("Bike share feed is incomplete");
    const stations = parseStations(list, status);
    if (old && !signal.aborted) [information, informationAt] = [list, Date.now()];
    return stations;
  }, error => (error ? LIVE_EVERY_MS : BIKES_EVERY_MS));
}

const BLUE = "#1769aa", PALE = "#c9dcea", GREY = "#7d8587", PAPER = "#fffefa";
export function bikesLayer() {
  const state = { stations: [], at: 0, error: null };
  let targets = [];
  const feed = bikeFeed((stations, error) => {
    Object.assign(state, { stations, error, at: Date.now() });
    state.onchange?.();
  });

  function details() {
    if (state.error) return "Live counts unavailable. Retrying.";
    if (!state.at) return "Loading stations…";
    const known = state.stations.filter(s => reporting(s)), sum = key => known.reduce((n, s) => n + s[key], 0);
    const silent = state.stations.length - known.length;
    return [many(state.stations.length, "station"), known.length && many(sum("bikes"), "bike"),
      known.length && many(sum("docks"), "open dock"),
      silent && silent + " not reporting"].filter(Boolean).join(" · ");
  }

  // Each station is a ring filled by its share of bikes to open docks, with its bike count inside
  // once zoomed in. A station that is not reporting is a dashed grey ring.
  function draw(ctx, W, H, x, y, z) {
    const r = Math.max(4, Math.min(15, 62 * z)), wide = Math.max(2, r * 0.32);
    targets = [];
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const s of state.stations) {
      const a = W / 2 + (s.at[0] - x) * z, b = H / 2 - (s.at[1] - y) * z;
      if (a < -r || b < -r || a > W + r || b > H + r) continue;
      const known = reporting(s), share = known && s.bikes ? s.bikes / (s.bikes + s.docks) : 0;
      const ring = (from, to, color) => {
        ctx.beginPath();
        ctx.arc(a, b, r - wide / 2, from, to);
        ctx.lineWidth = wide;
        ctx.strokeStyle = color;
        ctx.stroke();
      };
      ctx.beginPath();
      ctx.arc(a, b, r + 1.5, 0, 2 * Math.PI);
      ctx.fillStyle = PAPER;
      ctx.fill();
      if (!known) ctx.setLineDash([wide, wide]);
      ring(0, 2 * Math.PI, known ? PALE : GREY);
      ctx.setLineDash([]);
      if (share) ring(-Math.PI / 2, -Math.PI / 2 + 2 * Math.PI * share, BLUE);
      if (r >= 9.5 && known) {
        ctx.font = "750 " + Math.round(r * 0.86) + "px system-ui";
        ctx.fillStyle = "#123c5c";
        ctx.fillText(s.bikes, a, b + 0.5);
      }
      targets.push({ id: s.id, a, b });
    }
    ctx.restore();
    targets.radius = Math.max(r + 3, 10);
  }

  function hit(a, b) {
    let best = null;
    for (const t of targets) {
      const gap = Math.hypot(t.a - a, t.b - b);
      if (gap <= targets.radius && (!best || gap < best.gap)) best = { id: t.id, gap };
    }
    return best ? stationHit(best.id) : null;
  }

  // A selection follows a stable station ID across count updates and map pans.
  function stationHit(id) {
    const station = state.stations.find(s => s.id === id);
    if (!station) return null;
    const card = bikeCard(station);
    return { stationId: id, card, text: card.title + ". " + card.lines.join(" · "), sources: card.sources };
  }

  return { state, details, draw, hit, stationHit,
    start() { feed.start(); },
    stop() {
      feed.stop();
      Object.assign(state, { stations: [], at: 0, error: null });
      targets = [];
    } };
}
