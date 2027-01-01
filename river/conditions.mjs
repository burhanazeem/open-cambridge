// How the Charles usually runs and which way the wind usually blows, by month
// and hour, and what both do to the surface. Feet, seconds, and [east, north].
// Sources and limits are in README.md.
import basin from "./basin.json" with { type: "json" };
import data from "./conditions.json" with { type: "json" };

export const DEPTH = 10; // Feet. A round figure for the whole basin, not a survey.
const rad = Math.PI / 180, G = 9.81;
const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

// Middle flow for the month in cubic feet a second, and the usual wind in the hour.
export function typical(month, hour) {
  const h = ((hour % 24) + 24) % 24, a = data.wind[month - 1][Math.floor(h)], b = data.wind[month - 1][(Math.floor(h) + 1) % 24];
  const f = h % 1, turn = ((b[1] - a[1] + 540) % 360) - 180;
  return {
    hour: h,
    flow: data.flow[month - 1][1],
    wind: a[0] + (b[0] - a[0]) * f,
    from: (a[1] + turn * f + 360) % 360,
    gust: data.gust,
    basis: `Typical ${months[month - 1]}`,
  };
}

// The scene shows fall trees, so its fixed lights use a typical October hour.
export const LOOK_HOURS = { morning: 8, day: 13, autumn: 14, rain: 11, springAfterRain: 15, golden: 17, blueHourEmber: 18.5, lateNight: 23 };
export const lookConditions = (light) => typical(10, LOOK_HOURS[light] ?? 13);

// Downwind as [east, north], from the bearing the wind comes from.
export const downwind = (from) => [-Math.sin(from * rad), -Math.cos(from * rad)];

let cells;
function field() {
  if (cells) return cells;
  cells = new Uint8Array(basin.width * basin.height * 3).fill(128);
  for (let i = 2; i < cells.length; i += 3) cells[i] = 0;
  let at = 0;
  for (const [skip, text] of basin.runs) {
    at += skip * 3;
    const bytes = atob(text);
    for (let i = 0; i < bytes.length; i++) cells[at++] = bytes.charCodeAt(i);
  }
  return cells;
}
export const grid = { west: basin.west, north: basin.north, cell: basin.cell, width: basin.width, height: basin.height };
const cellAt = (x, y) => {
  const i = Math.floor((x - basin.west) / basin.cell), j = Math.floor((basin.north - y) / basin.cell);
  return i < 0 || j < 0 || i >= basin.width || j >= basin.height ? -1 : i + j * basin.width;
};

// The current at one place, in feet a second.
export function current(x, y, flow) {
  const k = cellAt(x, y), c = field();
  if (k < 0 || !c[k * 3 + 2]) return [0, 0];
  const scale = (flow * basin.share) / DEPTH;
  return [(c[k * 3] - 128) * scale, (c[k * 3 + 1] - 128) * scale];
}

// Open water upwind of every cell, in feet, swept once across the grid.
export function openWater(from) {
  const { width: w, height: h, cell } = basin, c = field(), out = new Float32Array(w * h);
  const [e, n] = downwind(from), a = Math.abs(e), b = Math.abs(n), sum = a + b;
  for (let q = 0; q < h; q++) {
    const j = n > 0 ? h - 1 - q : q, up = n > 0 ? j + 1 : j - 1;
    for (let p = 0; p < w; p++) {
      const i = e > 0 ? p : w - 1 - p, back = e > 0 ? i - 1 : i + 1, k = i + j * w;
      if (c[k * 3 + 2] < 60) continue;
      const side = back >= 0 && back < w ? out[back + j * w] : 0, above = up >= 0 && up < h ? out[i + up * w] : 0;
      out[k] = (cell + a * side + b * above) / sum;
    }
  }
  return out;
}

// Height of the larger waves in feet: the JONSWAP growth law for a short fetch
// (Hasselmann and others, 1973), which needs only the wind and the open water.
export function waveHeight(wind, feet) {
  if (wind < 0.3 || feet <= 0) return 0;
  return 3.281 * 0.0016 * (wind * wind / G) * Math.sqrt((G * feet) / 3.281 / (wind * wind));
}
// Mean square slope of open water at a wind speed, from Cox and Munk (1954).
export const roughness = (wind) => 0.003 + 0.00512 * wind;

// Two bytes a cell for the shader: the current is already in the field, so this
// is open water upwind as a share of 3,000 ft, square-rooted like the wave height.
export function surfaceField(from) {
  const c = field(), open = openWater(from), out = new Uint8Array(open.length * 4);
  for (let k = 0; k < open.length; k++) {
    out[k * 4] = c[k * 3];
    out[k * 4 + 1] = c[k * 3 + 1];
    out[k * 4 + 2] = 255 * Math.sqrt(Math.min(1, open[k] / 3000));
    out[k * 4 + 3] = c[k * 3 + 2];
  }
  return out;
}
export const currentScale = (flow) => (255 * flow * basin.share) / DEPTH;

// The USGS gauge at Waltham, about ten river miles upstream of the basin.
export const GAUGE = "https://waterservices.usgs.gov/nwis/iv/?format=json&sites=01104500&parameterCd=00060";
export function parseGauge(json, now = Date.now()) {
  const last = json?.value?.timeSeries?.[0]?.values?.[0]?.value?.at(-1), flow = Number(last?.value), at = Date.parse(last?.dateTime);
  // Missing readings are large negative numbers. An old one is not live.
  if (last?.value == null || !(flow >= 0 && flow < 10000) || !(now - at < 6 * 3600000 && now - at > -600000)) return null;
  return { flow, at };
}
export async function gauge(request = fetch) {
  try {
    const response = await request(GAUGE, { signal: AbortSignal.timeout?.(8000) });
    return response.ok ? parseGauge(await response.json()) : null;
  } catch { return null; }
}

// Live wind comes from the page's own weather, as downwind [east, south] in m/s.
export function live(date, wind, reading) {
  const part = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", month: "numeric", hour: "numeric", minute: "numeric", hourCycle: "h23" })
    .formatToParts(date).map((p) => [p.type, +p.value]));
  const usual = typical(part.month, part.hour + part.minute / 60), speed = wind ? Math.hypot(...wind) : 0;
  return {
    ...usual,
    ...(speed > 0 && { wind: speed, from: (Math.atan2(-wind[0], wind[1]) / rad + 360) % 360 }),
    ...(wind && speed === 0 && { wind: 0 }),
    ...(reading && { flow: reading.flow }),
    basis: reading && wind ? "Live" : reading ? "Live flow, typical wind" : wind ? "Live wind, typical flow" : usual.basis,
  };
}

const points = ["north", "northeast", "east", "southeast", "south", "southwest", "west", "northwest"];
export function describe(c) {
  const mph = Math.round(c.wind * 2.237);
  return `${c.basis}: ${mph ? `wind ${mph} mph from the ${points[Math.round(c.from / 45) % 8]}` : "calm"}, river flow ${c.flow} cubic feet a second`;
}
