// Sensor counts are observations. Everything between quarter-hour boundaries is
// synthesized here. Evaluate positions from the clock so seeking never changes a trip.
import { ACTOR_SIZE } from "./vehicles.js";
import { centralPath } from "./central-paths.mjs";
import { trafficScheduler, positionAlong, HORIZON } from "./traffic-schedule.mjs";

export const INTERVAL = 900;
export const DAY = 96 * INTERVAL;
const kinds = {
  Light: "car",
  MotorizedVehicle: "car",
  Bus: "bus",
  SingleUnitTruck: "truck",
  ArticulatedTruck: "articulated",
  Bicycle: "bike",
};

export function routeKey(from, to) {
  return from.length === 1 && to.length === 1 ? from + to : from + "-" + to;
}

export function clock(seconds, precise = false) {
  const two = (n) => String(Math.floor(n)).padStart(2, "0");
  return two(seconds / 3600) + ":" + two((seconds / 60) % 60) + (precise ? ":" + two(seconds % 60) : "");
}

export function parseTime(value, fallback) {
  const match = /^(\d\d):([0-5]\d)(?::([0-5]\d))?$/.exec(value);
  if (!match || +match[1] >= 24) return fallback;
  return 3600 * +match[1] + 60 * +match[2] + Number(match[3] || 0);
}

export function summarize(movements) {
  const counts = { car: 0, bus: 0, truck: 0, bike: 0, all: 0 };
  for (const [, , name, n] of movements) {
    const kind = kinds[name];
    if (!Object.hasOwn(kinds, name) || !Number.isSafeInteger(n) || n < 0)
      throw Error("Invalid traffic count");
    if (name === "MotorizedVehicle") {
      if (n) counts.other = (counts.other || 0) + n;
    } else counts[kind === "articulated" ? "truck" : kind] += n;
    counts.all += n;
  }
  return counts;
}

export function peak(rows, key) {
  return rows.reduce((best, row, i) => (row[key] ?? 0) > (rows[best][key] ?? 0) ? i : best, 0);
}

// Illustrative 90-second cycle, ten per bin. Opposing through movements and
// their right turns run together. Group bikes separately and let them lead.
function scheduleLane(lane, start, random) {
  for (let i = lane.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [lane[i], lane[j]] = [lane[j], lane[i]];
  }
  const offset = random();
  let previous = -1, gap, queue;
  lane.forEach((a, i) => {
    const cycle = Math.floor(10 * (i + offset) / lane.length);
    const green = start + cycle * 90 + ("EW".includes(a.from) ? 45 : 0);
    const bike = a.kind === "bike";
    if (cycle !== previous) {
      previous = cycle;
      gap = (bike ? 0 : 3) + random() * 1.2;
      queue = 0;
    }
    // Distance to the front bumper's waiting position. Release each vehicle
    // with room for its predecessor to clear, including full-length trucks.
    a.speed = bike ? 14 : 20; // ft/s
    // Leave room on the east approach for the long truck from the plaza.
    const setback = a.from === "E" && a.to === "W" ? 5 : 0;
    a.wait = a.path.stop + a.length / 2 + queue + setback;
    a.release = green + gap - queue / a.speed;
    a.arrival = Math.min(a.release, green - 37 + 1.9 * gap);
    a.cross = a.release + a.wait / a.speed;
    if (a.cross >= green + 44) throw Error("Illustrative cycle capacity exceeded");
    queue += a.length + (bike ? 4 : 7);
    gap += Math.max(bike ? 1.3 : 2, (a.length + 13) / a.speed) + random() * 0.32;
  });
}

export function scheduleDay(bins, site) {
  if (bins.length !== DAY / INTERVAL) throw Error("Incomplete sensor day");
  let seed = 20261216, id = 0;
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  const central = !site || site.slug === "central" || site.path === centralPath;
  const schedule = central ? null : trafficScheduler(random, INTERVAL);
  return bins.map(({ time, movements }, i) => {
    const start = i * INTERVAL;
    if (time !== clock(start) || (!schedule && !movements.length)) throw Error("Missing or unordered sensor interval");
    summarize(movements);
    const lanes = new Map();
    for (const [from, to, name, count] of movements) {
      const kind = kinds[name], [length, width] = ACTOR_SIZE[kind];
      const path = schedule ? site.path(from, to, kind) : centralPath(from, to, kind);
      const key = from + (kind === "bike" ? "-bike" : "-motor");
      if (!lanes.has(key)) lanes.set(key, []);
      for (let j = 0; j < count; j++)
        lanes.get(key).push({ id: ++id, from, to, kind, sourceClass: name, length, width, path });
    }
    if (schedule) return schedule(lanes.values(), start);
    for (const lane of lanes.values()) scheduleLane(lane, start, random);
    return [...lanes.values()].flat().sort((a, b) => a.cross - b.cross);
  });
}

// Rounded positive part gives a short acceleration and braking ramp.
const ramp = (t) => t < -1.5 ? 0 : t > 1.5 ? t : (t + 1.5) ** 2 / 6;

export function actorsAt(day, seconds, route = "") {
  const actors = [], bin = Math.floor(seconds / INTERVAL);
  if (!day[bin]?.length) return actors; // Never fill a missing interval from its neighbors.
  // A queue can form in the preceding bin and a vehicle can leave in the next.
  for (let i = Math.max(0, bin - 1); i <= Math.min(day.length - 1, bin + 1); i++) {
    const trips = day[i];
    if (!trips.length || trips.at(-1).cross < seconds - HORIZON) continue;
    let low = 0, high = trips.length;
    while (low < high) {
      const mid = (low + high) >> 1;
      if (trips[mid].cross < seconds - HORIZON) low = mid + 1;
      else high = mid;
    }
    for (let j = low; j < trips.length; j++) {
      const a = trips[j];
      if (a.cross > seconds + (a.track === undefined ? 90 : HORIZON)) break;
      if (route && routeKey(a.from, a.to) !== route) continue;
      const s = a.track !== undefined ? positionAlong(a, seconds - a.cross)
        : a.speed * (ramp(seconds - a.release) - ramp(a.arrival - seconds)) - a.wait;
      if (s < -a.path.before || s > a.path.after) continue;
      actors.push({
        id: a.id, kind: a.kind, width: a.width, length: a.length,
        ...a.path.at(s), cycle: (s + a.path.before) / 16,
      });
    }
  }
  return actors;
}
