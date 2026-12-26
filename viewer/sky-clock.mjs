// Civil time is Cambridge's even if the visitor is in a different time zone.
// Keep the instant in UTC. In particular the two 1:30s in November must round-trip.
export const firstDay = "1600-01-01", lastDay = "2200-12-31";
const dayMs = 86400000;
const formatter = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit",
  hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23", timeZoneName: "short",
});

export function localFields(ms) {
  const parts = Object.fromEntries(formatter.formatToParts(ms).map(({ type, value }) => [type, value]));
  const day = [parts.year, parts.month, parts.day].join("-");
  const time = [parts.hour, parts.minute, parts.second].join(":");
  return { day, time, zone: parts.timeZoneName };
}

function offsetAt(ms) {
  const { day, time } = localFields(ms);
  return Date.parse(day + "T" + time + "Z") - ms;
}

// Test both sides of a possible offset change, then reject normalized dates and
// nonexistent wall times. The input can include seconds, unlike most DST offsets.
export function instants(day, time) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !/^\d{2}:\d{2}(:\d{2})?$/.test(time)) return [];
  if (time.length === 5) time += ":00";
  const wall = Date.parse(day + "T" + time + "Z");
  if (!Number.isFinite(wall)) return [];
  const offsets = new Set([offsetAt(wall - dayMs), offsetAt(wall + dayMs)]);
  return [...offsets].map(offset => wall - offset).filter(ms => {
    const local = localFields(ms);
    return local.day === day && local.time === time;
  }).sort((a, b) => a - b);
}

export const firstInstant = instants(firstDay, "00:00")[0];
export const lastInstant = instants(lastDay, "23:59:59")[0];

export function dayBounds(day) {
  const tomorrow = new Date(Date.parse(day + "T00:00Z") + dayMs).toISOString().slice(0, 10);
  return [instants(day, "00:00")[0], instants(tomorrow, "00:00")[0]];
}

export function skyInstant(params, fallback = Date.now()) {
  const value = params.get("sky");
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?Z$/.test(value)) {
    const ms = Date.parse(value);
    if (ms >= firstInstant && ms <= lastInstant && new Date(ms).toISOString().startsWith(value.slice(0, -1))) return ms;
  }
  return Math.floor(fallback / 1000) * 1000;
}

export function skyURL(href, light, ms) {
  const url = new URL(href);
  if (light === "springAfterRain") url.searchParams.delete("light");
  else url.searchParams.set("light", light);
  if (light === "time") url.searchParams.set("sky", new Date(ms).toISOString().slice(0, 19) + "Z");
  else {
    url.searchParams.delete("sky");
    url.searchParams.delete("skyView");
  }
  return url;
}

// Keep the existing Walk hash for the street. A copied sky link can also
// face a particular part of the sky, even when the clock is paused.
export function skyView(params) {
  const value = params.get("skyView");
  if (!/^-?\d+(?:\.\d+)?,-?\d+(?:\.\d+)?$/.test(value)) return null;
  const [bearing, elevation] = value.split(",").map(Number);
  if (Math.abs(bearing) > 360 || Math.abs(elevation) >= 90) return null;
  return { yaw: bearing * Math.PI / 180, tilt: elevation * Math.PI / 180 };
}
