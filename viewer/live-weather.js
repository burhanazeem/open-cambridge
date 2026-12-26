// Cambridge, MA. Longitude is positive east of Greenwich.
const latitude = 42.3736;
const longitude = -71.1097;
const rad = Math.PI / 180;
const sunDistance = 300; // Feet from the shadow target, inside the 650 ft shadow camera.

function sunOffset(elevation, azimuth) {
  const horizontal = sunDistance * Math.cos(elevation * rad);
  return [
    horizontal * Math.sin(azimuth * rad),
    sunDistance * Math.sin(elevation * rad),
    -horizontal * Math.cos(azimuth * rad),
  ];
}

// US Naval Observatory approximation, https://aa.usno.navy.mil/faq/sun_approx
// Geometric elevation (no refraction), azimuth clockwise from true north.
// Use UTC throughout so the visitor's time zone cannot move the sun.
export function solarPosition(date) {
  const days = (date.getTime() - Date.UTC(2000, 0, 1, 12)) / 86400000;
  const anomaly = (357.529 + 0.98560028 * days) * rad;
  const mean = (280.459 + 0.98564736 * days) * rad;
  const ecliptic = mean + rad * (1.915 * Math.sin(anomaly) + 0.02 * Math.sin(2 * anomaly));
  const tilt = (23.439 - 0.00000036 * days) * rad;
  const ascension = Math.atan2(Math.cos(tilt) * Math.sin(ecliptic), Math.cos(ecliptic));
  const declination = Math.asin(Math.sin(tilt) * Math.sin(ecliptic));
  const hour = (360 * (days % 1) + longitude) * rad + mean - ascension;
  const lat = latitude * rad;
  const meridian = Math.cos(declination) * Math.cos(hour);
  const east = -Math.cos(declination) * Math.sin(hour);
  const up = Math.sin(lat) * Math.sin(declination) + Math.cos(lat) * meridian;
  const south = Math.sin(lat) * meridian - Math.cos(lat) * Math.sin(declination);
  const elevation = Math.asin(up) / rad;
  const azimuth = (Math.atan2(east, -south) / rad + 360) % 360;
  return { elevation, azimuth, offset: [east, up, south].map(component => component * sunDistance) };
}

export function resolveLiveLook({ elevation, azimuth, offset }, weather) {
  const rising = azimuth < 180;
  let name = "day";
  if (weather?.wet) name = "rain";
  else if (elevation < -2) name = "blueHourEmber";
  else if (weather?.overcast) name = "springAfterRain";
  else if (elevation <= 6) name = rising ? "blueHourEmber" : "golden";
  else if (rising && elevation < 22) name = "morning";

  // Keep the illustrated halo just above the horizon at night, at the true bearing.
  if (elevation < 1 || !offset) offset = sunOffset(Math.max(elevation, 1), azimuth);
  const twilight = Math.max(0, Math.min(1, (-6 - elevation) / 6));
  const nightFactor = twilight * twilight * (3 - 2 * twilight);
  const cloudBias = weather?.cloudCover == null ? 0 : weather.cloudCover / 100 - 0.5;
  return {
    name, offset, nightFactor, cloudBias,
    // Illustrated moon opposite the solar bearing. Compress its arc for street views.
    moon: nightFactor ? sunOffset(15 - .4 * elevation, azimuth + 180) : null,
    foggy: /fog/i.test(weather?.summary ?? ""),
    wind: weather?.wind ?? [0, 0],
    precipitation: weather?.precipitation ?? null,
  };
}

const nws = "https://api.weather.gov/stations/KBOS/observations/latest";
const meteo = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}` +
  "&timezone=GMT&current=temperature_2m,weather_code,cloud_cover,precipitation,wind_speed_10m,wind_direction_10m";
const fahrenheit = c => Number.isFinite(c) ? Math.round(c * 1.8 + 32) : null;

// Wind bearings say where the wind comes from. Return downwind east/south
// components in m/s. Open-Meteo and KBOS both default to km/h.
function wind(speed, bearing, unit) {
  if (!Number.isFinite(speed) || speed <= 0 || !Number.isFinite(bearing)) return [0, 0];
  const mps = speed * (unit === "wmoUnit:m_s-1" ? 1 : unit === "wmoUnit:kt" ? 0.514444 : 1 / 3.6);
  return [-Math.sin(bearing * rad) * mps, Math.cos(bearing * rad) * mps];
}

// Approximate oktas by the middle of each METAR band. Layers are cumulative.
const cover = { CLR: 0, SKC: 0, FEW: 19, SCT: 44, BKN: 75, OVC: 100, VV: 100 };
function nwsCover(layers, summary) {
  if (/overcast|fog/i.test(summary)) return 100;
  const reported = layers?.map(layer => cover[layer.amount]).filter(Number.isFinite);
  if (reported?.length) return Math.max(...reported);
  if (/mostly cloudy|^cloudy$/i.test(summary)) return 75;
  if (/partly cloudy|partly sunny/i.test(summary)) return 44;
  if (/mostly clear|mostly sunny|fair/i.test(summary)) return 19;
  if (/clear|sunny/i.test(summary)) return 0;
  return null;
}

// Allow an hourly station report plus 30 minutes for publication and transit.
function fresh(weather, now) {
  const age = now - weather?.reportedAt;
  return age >= 0 && age <= 90 * 60000;
}

export function parseNWS(data) {
  const p = data?.properties;
  const summary = p?.textDescription?.trim();
  const reportedAt = typeof p?.timestamp === "string" && /(?:Z|[+-]\d\d:\d\d)$/.test(p.timestamp)
    ? Date.parse(p.timestamp) : NaN;
  if (!Number.isFinite(reportedAt) || !summary || /^(unknown|unavailable)$/i.test(summary)) return null;
  // A past hour accumulation can remain positive long after a shower ends.
  const conditions = [summary, ...(p.presentWeather ?? []).map(w => w.weather)].join(" ");
  const precipitation = /snow|flurr/i.test(conditions) ? "snow"
    : /rain|drizzle|shower|sleet|hail|ice pellets|thunderstorm/i.test(conditions) ? "rain" : null;
  const wet = precipitation !== null;
  const cloudCover = nwsCover(p.cloudLayers, summary) ?? (wet ? 95 : null);
  return {
    source: "NWS KBOS", reportedAt, temperatureF: fahrenheit(p.temperature?.value), summary, wet,
    overcast: cloudCover >= 75, cloudCover, precipitation,
    wind: wind(p.windSpeed?.value, p.windDirection?.value, p.windSpeed?.unitCode),
  };
}

// WMO current weather groups used by Open-Meteo.
export function parseOpenMeteo(data) {
  const current = data?.current;
  const code = current?.weather_code;
  // Open-Meteo returns local ISO minutes without an offset. We explicitly request GMT.
  const reportedAt = typeof current?.time === "string" && /^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(current.time)
    ? Date.parse(current.time + "Z") : NaN;
  if (!Number.isFinite(reportedAt) || !Number.isInteger(code)) return null;
  let summary = ["Clear", "Mainly clear", "Partly cloudy", "Overcast"][code];
  if (code === 45 || code === 48) summary = "Fog";
  if ([51, 53, 55, 56, 57].includes(code)) summary = "Drizzle";
  if ([61, 63, 65, 66, 67].includes(code)) summary = "Rain";
  if ([71, 73, 75, 77, 85, 86].includes(code)) summary = "Snow";
  if ([80, 81, 82].includes(code)) summary = "Showers";
  if ([95, 96, 99].includes(code)) summary = "Thunderstorm";
  if (!summary) return null;
  const wet = code >= 51 || current.precipitation > 0;
  const cloudCover = Number.isFinite(current.cloud_cover)
    ? Math.max(0, Math.min(100, current.cloud_cover))
    : [0, 19, 44][code] ?? 100;
  return {
    source: "Open-Meteo", reportedAt, temperatureF: fahrenheit(current.temperature_2m), summary, wet,
    overcast: code >= 3 || cloudCover >= 75, cloudCover,
    precipitation: wet ? (summary === "Snow" ? "snow" : "rain") : null,
    wind: wind(current.wind_speed_10m, current.wind_direction_10m),
  };
}

export async function fetchWeather(signal = new AbortController().signal, request = fetch) {
  for (const [url, parse] of [[nws, parseNWS], [meteo, parseOpenMeteo]]) {
    if (signal.aborted) break;
    // Keep the same five-second deadline and cancellation on browsers without AbortSignal.any.
    const controller = new AbortController();
    const abort = () => controller.abort();
    signal.addEventListener("abort", abort, { once: true });
    const timeout = setTimeout(abort, 5000);
    try {
      const response = await request(url, { signal: controller.signal });
      if (!response.ok) continue;
      const weather = parse(await response.json());
      if (!controller.signal.aborted && fresh(weather, Date.now())) return weather;
    } catch {
      // A timeout, network error or malformed observation can use the next source.
    } finally {
      clearTimeout(timeout);
      signal.removeEventListener("abort", abort);
    }
  }
  return null;
}

export function liveStatus(date, weather) {
  if (weather === null) return "Solar time only (weather offline)";
  const time = date.toLocaleTimeString("en-US", {
    timeZone: "America/New_York", hour: "numeric", minute: "2-digit", timeZoneName: "short",
  });
  if (!weather) return time;
  const reported = new Date(weather.reportedAt).toLocaleTimeString("en-US", {
    timeZone: "America/New_York", hour: "numeric", minute: "2-digit",
  });
  const temperature = weather.temperatureF;
  return [time, temperature == null ? null : temperature + "°F", weather.summary,
    weather.source + " at " + reported].filter(Boolean).join(" · ");
}

// Paint the solar sky immediately, including while either weather service is pending.
export function watchLiveWeather(update, request = fetch) {
  const controller = new AbortController();
  let weather;
  function paint() {
    const now = new Date();
    if (weather && !fresh(weather, now.getTime())) weather = null;
    update(resolveLiveLook(solarPosition(now), weather), liveStatus(now, weather), weather?.source);
  }
  async function refresh() {
    weather = await fetchWeather(controller.signal, request);
    if (!controller.signal.aborted) paint();
  }
  paint();
  refresh();
  const clock = setInterval(paint, 60000);
  const observations = setInterval(refresh, 600000);
  return () => {
    controller.abort();
    clearInterval(clock);
    clearInterval(observations);
  };
}
