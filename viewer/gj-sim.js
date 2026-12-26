// Timetables for the Grand Junction story page: where each train is at a given minute of the day.
// A proposal lists services; each service runs every `headway` minutes in each direction, with
// stops at the platforms given in data/grand-junction-proposal.json and the study's minutes.
// Beyond the first and last Cambridge stops trains run at `outsideMph` (an estimate).

// Stops for one direction as [distance along that direction's track, arrive, depart] in minutes.
export function stopTimes(stations, timetable, length, direction, outsideMph = 20) {
  const nb = direction === "northbound";
  const byName = new Map(stations.map((s) => [s.name, s]));
  const stops = [];
  for (const [name, arr, dep] of timetable) {
    const st = byName.get(name);
    if (!st) continue;
    const [a, b] = st[direction];
    const mid = (a + b) / 2;
    stops.push([nb ? mid : length - mid, arr, dep]);
  }
  if (!stops.length) return null;
  const ftPerMin = (outsideMph * 5280) / 60;
  const first = stops[0], last = stops.at(-1);
  return [[0, null, first[1] - first[0] / ftPerMin], ...stops, [length, last[2] + (length - last[0]) / ftPerMin, null]];
}

// A non-stop pass at a steady speed (today's freight, or a train with no Cambridge stops).
export function throughTimes(length, mph) {
  return [[0, null, 0], [length, length / ((mph * 5280) / 60), null]];
}

// Distance along the track t minutes after the train enters, and its speed in ft/s, or null.
export function positionAt(stops, t) {
  if (!stops || t < stops[0][2] || t > stops.at(-1)[1]) return null;
  for (let i = 0; i < stops.length; i++) {
    const [d, arr, dep] = stops[i];
    if (arr != null && dep != null && t >= arr && t <= dep) return { d, speed: 0 };
    const next = stops[i + 1];
    if (next && dep != null && t >= dep && t <= next[1]) {
      const span = next[1] - dep || 1e-9, k = (t - dep) / span, dist = next[0] - d;
      // Entering only slows, leaving only speeds up, between stops both; through runs are steady.
      const through = stops.length === 2;
      const [e, de] = through ? [k, 1] : i === 0 ? [k * (2 - k), 2 - 2 * k] : i === stops.length - 2 ? [k * k, 2 * k] : [k * k * (3 - 2 * k), 6 * k * (1 - k)];
      return { d: d + dist * e, speed: (dist * de) / (span * 60) };
    }
  }
  return null;
}

// Minutes since each departure still in Cambridge at nowMin.
export function tripsAt(nowMin, headway, offset, length) {
  const out = [];
  const latest = Math.floor((nowMin - offset) / headway) * headway + offset;
  for (let start = latest; start > nowMin - length - headway; start -= headway) if (nowMin - start >= 0) out.push(nowMin - start);
  return out;
}

// Every train for a proposal at a minute of the day. Returns [{dir, head, speed, kind, cars, service}].
export function trainsAt(proposal, stations, length, nowMin, carLength = 85) {
  const out = [];
  for (const sv of proposal.services || []) {
    // Service hours may run past midnight (hours[1] > 24).
    const m = sv.hours && nowMin < sv.hours[0] * 60 ? nowMin + 1440 : nowMin;
    if (sv.hours && !(m >= sv.hours[0] * 60 && m < sv.hours[1] * 60)) continue;
    for (const dir of ["northbound", "southbound"]) {
      const stops = sv.through ? throughTimes(length, sv.mph) : stopTimes(stations, sv.timetable[dir], length, dir, sv.outsideMph);
      if (!stops) continue;
      const span = stops.at(-1)[1] - stops[0][2];
      const offset = dir === "southbound" ? sv.sbOffset ?? (sv.offset || 0) + sv.headway / 2 : sv.offset || 0;
      for (const t of tripsAt(nowMin, sv.headway, offset, span)) {
        const p = positionAt(stops, t + stops[0][2]);
        if (!p) continue;
        const cars = sv.kind === "freight" ? sv.cars : sv.cars || 2;
        const trainLen = sv.kind === "freight" ? 60 + cars * 53 : sv.kind === "cr" ? 67 + cars * 87 : cars * (carLength + 3);
        out.push({ dir, head: p.d + trainLen / 2, speed: p.speed, kind: sv.kind || "emu", cars, service: sv.name });
      }
    }
  }
  return out;
}
