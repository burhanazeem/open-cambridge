// The service shape supplies distances and bearings. Depth is a drawing
// estimate between station stair counts. Use Walk's measured decks at
// Longfellow and Lechmere.
import { along, matchTrack, measure } from "./rail.js";
import { longfellow, seatTrack } from "./longfellow-bridge.mjs";
import { seatLechmere, place, TRACK, platform } from "./lechmere-line.mjs";
import { runningSurface } from "./rail-finish.mjs";
import { carsAt, CONSISTS, tramPose } from "./walk-trains.js";
import { rideProgress } from "./subway-timetable.mjs";

const clamp = (n, a, b) => Math.min(b, Math.max(a, n));

// Reachability in the December feed's directed pathways.txt graph.
// Only Central and Kendall have separate street exits by direction.
// A door across the tracks can be closer than any on the right side.
const platformDoors = {
  70069: ["door-cntsq-ibmass", "door-cntsq-pearl", "door-cntsq-western"],
  70070: ["door-cntsq-essex", "door-cntsq-obmass", "door-cntsq-prospect"],
  70071: ["door-knncl-sbcarleton", "door-knncl-sbelevator", "door-knncl-sbmain", "door-knncl-sbsecond"],
  70072: ["door-knncl-nbhotel", "door-knncl-nbmain", "door-knncl-nbsecond"],
};

export function stationExits(data, platform) {
  const { station, point: [x, y] } = data.platforms[platform];
  const { entrances } = data.stations[station];
  const range = ([a, b]) => Math.hypot(x - a, y - b);
  return (platformDoors[platform] ?? Object.keys(entrances))
    .map(key => entrances[key]).filter(Boolean).sort((a, b) => range(a) - range(b));
}

export function subwayTrack(data, depth, run, terrain) {
  const red = run.route === "Red", spec = CONSISTS[run.route];
  const raw = data.paths[run.shape];
  const deck = red ? null : seatLechmere(raw);
  const line = red ? seatTrack(raw).line : deck?.line ?? raw, cum = measure(line);
  const span = spec.cars * spec.length + (spec.cars - 1) * 3;
  const cabin = { side: red && run.direction === 1 ? -1 : 1, car: red ? 2 : 0,
    ahead: (spec.length + 3) / 2, offset: spec.width / 2 + .2, turn: red ? .26 : 0, eye: red ? 7.1 : 5.95 };
  const length = cum.at(-1), shape = { line, cum, route: run.route };
  const point = d => along(line, cum, d);
  function project(at) {
    const hit = matchTrack({ at, route: run.route }, [shape], 145);
    if (!hit) throw Error("This platform is off the service path.");
    return hit.d;
  }
  const ground = ([x, y]) => terrain.enabled ? terrain.elevationAt(x, y) : 0;
  const levels = new Map(depth.stations.map(s => [s.stop_id, s]));
  const viaduct = deck && [cum[deck.level.findIndex(z => z != null)], cum[deck.level.findLastIndex(z => z != null)]];
  const flat = terrain.enabled ? 0 : 15;
  const platforms = data.patterns.find(p => p.shape === run.shape).stops.map(id => {
    const { station, point: p } = data.platforms[id], level = levels.get(id);
    let d = project(p);
    if (station === "place-lech" && deck) {
      // The feed locates the two stops at opposite ends of the island.
      // Bring the whole pair alongside it, keeping the closest valid stop.
      const side = run.direction ? -TRACK : TRACK;
      const [start, end] = platform.map(s => project(place(s, side)));
      d = clamp(d, Math.min(start, end) + span / 2 + 2, Math.max(start, end) - span / 2 - 2);
    }
    const height = level?.track_height_ft ?? 0, below = level?.track_depth_ft;
    // The Charles/MGH platform overlaps the last part of the measured deck.
    // Carry the track level into the station instead of adding the station
    // stair rise a second time on top of the raised approach.
    const lift = station === "place-lech" && deck ? deck.level[cum.findIndex(x => x >= d)] - flat
      : station === "place-chmnl" ? longfellow.deckLevel(1875) + runningSurface(0)
      : ground(point(d)) + (below ? -below : runningSurface(height));
    return { id, station, name: data.stations[station].name, d, lift, below: !!below, exits: stationExits(data, id) };
  });
  if (platforms[0].d < span / 2 || length - platforms.at(-1).d < span / 2 ||
      platforms.some((s, i) => i && s.d <= platforms[i - 1].d)) throw Error("Scheduled train does not fit this path.");
  const stops = run.calls.map(c => platforms.find(s => s.id === c.platform));
  const half = red ? 225 : 87;
  const profile = [], knot = (d, z) => profile.push({ d, z });
  for (const p of platforms) {
    if (deck && p.station === "place-lech") continue;
    // Keep cars level at the platform. The short Boston approach joins
    // Charles/MGH directly to the measured east end of the bridge.
    const extent = p.station === "place-chmnl" ? 0 : half;
    knot(p.d - extent, p.lift);
    if (extent) knot(p.d + extent, p.lift);
  }
  if (deck) deck.level.forEach((z, i) => {
    if (z !== null) knot(cum[i], z - flat);
  });
  let portal;
  if (red) {
    // The precise tunnel mouth isn't in GTFS. Keep the entire Kendall
    // platform enclosed, with a gradual rise to the Cambridge abutment.
    const sign = run.direction === 0 ? 1 : -1;
    const kendall = platforms.find(s => s.station === "place-knncl");
    portal = kendall.d + sign * 1250;
    for (let s = -175; s <= 1875; s += 25) {
      const d = project(longfellow.place(s, 0));
      // The initial block can be miles from the bridge before terrain.raised is set.
      const deck = longfellow.deckLevel(s);
      knot(d, deck + runningSurface(0));
    }
  }
  profile.sort((a, b) => a.d - b.d);
  function elevation(d) {
    let i = 0, j = profile.length - 1;
    if (d <= profile[0].d) return profile[0].z;
    if (d >= profile[j].d) return profile[j].z;
    while (j - i > 1) {
      const k = (i + j) >> 1;
      if (d < profile[k].d) j = k;
      else i = k;
    }
    const a = profile[i], b = profile[j];
    return a.z + (b.z - a.z) * (d - a.d) / (b.d - a.d);
  }
  const underground = d => red && (run.direction === 0 ? d < portal : d > portal);
  function direction(d, offset = 8) {
    const [a, b] = point(d - offset), [x, y] = point(d + offset);
    return Math.atan2(x - a, y - b);
  }
  // Local cross-sections use positive distances to the train's right.
  function world(d, side, height) {
    const [x, y] = point(d), yaw = direction(d);
    return [x + Math.cos(yaw) * side, elevation(d) + height, -y + Math.sin(yaw) * side];
  }
  function sample(when) {
    const tick = rideProgress(run, when), i = tick.index;
    const d = stops[i].d + (tick.fraction ? (stops[i + 1].d - stops[i].d) * tick.fraction : 0);
    const cars = carsAt(line, cum, d + span / 2, spec).map(car => {
      const hinge = red ? null : tramPose(line, cum, car), arm = .35 * car.length;
      return { ...car, at: hinge?.pivot ?? car.center, ends: hinge?.headings,
        lift: elevation(car.mid), pitch: Math.atan2(elevation(car.mid + arm) - elevation(car.mid - arm), 2 * arm) };
    });
    const seat = cars[cabin.car];
    const [spanAt, offset] = longfellow.station(...seat.at);
    const t = red && Math.abs(offset) < 55 ? clamp(Math.min((spanAt + 320) / 420, (2160 - spanAt) / 360), 0, 1) : 0;
    const bridge = t * t * (3 - 2 * t);
    return { ...tick, d, cars, at: seat.at, lift: seat.lift, heading: seat.heading,
      underground: underground(seat.mid), seat, red, cabin, bridge };
  }
  // Preload the mouth of the tunnel as the train reaches Kendall.
  // Accelerated playback aims one block ahead, within the overlap of
  // the current street drawings. Never prepare a block beyond our exit.
  function surface(pose, end, speed) {
    if (pose.underground) {
      const daylight = run.direction === 0 && stops[end].d > portal;
      return daylight && portal - pose.d < 1800 ? point(portal) : null;
    }
    if (speed === 1 || pose.phase !== "moving") return pose.at;
    return point(Math.min(stops[end].d + cabin.ahead, pose.seat.mid + Math.min(260, 50 * speed)));
  }
  return { sample, surface, world, point, direction, elevation, underground, red, cabin, portal, platforms, viaduct,
    stops, spec, span, length, half, line, cum, route: run.route, headsign: run.headsign };
}

// The south side faces Back Bay going either way. A small sweep west
// includes the skyline. Stay just clear of the fleet's opaque glazing.
export function frameSubway(cam, ride, width, height) {
  const { pose, orbit, elevation, zoom, yaw, windowSeat } = ride;
  const { at: [x, y], heading, lift, cabin } = pose, { side } = cabin;
  cam.clearViewOffset();
  cam.up.set(0, 1, 0);
  if (windowSeat) {
    const offset = cabin.offset * side;
    const a = x + offset * Math.cos(heading), b = y - offset * Math.sin(heading), eye = lift + cabin.eye;
    const sideLook = heading + side * Math.PI / 2 + cabin.turn;
    let aim = sideLook;
    if (pose.bridge) {
      // Bisect the two sightlines from this seat, including the return
      // track. An arithmetic average of bearings can point the wrong way
      // when a landmark crosses south. Use the mapped Boston footprints.
      const h = Math.atan2(10020 - a, -10430 - b);
      const p = Math.atan2(8023 - a, -11187 - b);
      const target = Math.atan2(Math.sin(h) + Math.sin(p), Math.cos(h) + Math.cos(p));
      const delta = target - sideLook;
      aim += pose.bridge * Math.atan2(Math.sin(delta), Math.cos(delta));
    }
    const look = aim + clamp(orbit, -.72, .72);
    const tilt = -.035 - .045 * pose.bridge + clamp(elevation, -.45, .45);
    cam.position.set(a, eye, -b);
    cam.lookAt(a + Math.sin(look), eye + Math.tan(tilt), -b - Math.cos(look));
    return;
  }
  const angle = yaw + side * (pose.underground ? .97 : .67) + orbit;
  const range = (width < height ? 139 : 107) * zoom, pitch = clamp(.41 + elevation, .2, 1.32);
  const back = range * Math.cos(pitch);
  cam.position.set(x - Math.sin(angle) * back, lift + 6 + range * Math.sin(pitch), -y + Math.cos(angle) * back);
  cam.lookAt(x, lift + 6, -y);
}
