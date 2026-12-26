// Live buses in the street view. Positions come from the MBTA V3 API, requested from the browser
// every 15 seconds only while buses are shown, for the routes in data/bus-routes.json (rail.js
// fetchLive and vehiclesUrl). No timetable.
//
// What is drawn, and what is not:
// - Each bus is moved from the point the MBTA reports to the nearest City street centerline, the
//   same streets the walk follows, then offset into the right-hand lane for the direction it
//   reports. It glides toward each new report and stays on a street while it glides, so a bus never
//   cuts a corner through a building. A bus reported more than 60 ft from any street, in a garage,
//   a yard or a busway inside a station, is not drawn. The lane is an assumption, not a report.
// - Buses near Cambridge only: within 400 ft of a route path in the bus data, as on the map. Reports
//   older than two minutes are left out, as for trains.
// - Each bus carries its route number on a yellow badge above the roof, turned to face the viewer.
// - One schematic bus for every vehicle: 40 ft by 8.5 ft, the common US transit bus length and the
//   102 inch federal width limit, built from the same boxes as the trains (walk-trains.js
//   carGeometry). The yellow band is the MBTA's bus color; it is not a photograph or a livery.
import * as T from "three";
import { riding } from "./ride-camera.js";
import { fetchLive, vehiclesUrl, distanceToLines, liveSession, staleReport } from "./rail.js";
import { carGeometry, yawFor } from "./walk-trains.js";

export const BUS = { cars: 1, length: 40, width: 8.5, body: "#E4E6E3", stripe: "#FFC72C", tall: 1.12 };
const RANGE = 2600, MAX = 160, STREET_FT = 60, LANE_FT = 6, NEAR_FT = 400, GLIDE_FT_S = 45, JUMP_FT = 800, BADGE_FT = 5, BADGE_Y = 16;

// Heading in radians clockwise from north, from the MBTA's bearing in degrees; null if missing.
// The text on a bus's badge: the route's public name (for example "1" or "SL5"), else its id.
export const badgeText = (route, vehicle) => String(route?.name || vehicle.route || "");

// Move a point onto the nearest street centerline (navigation.mjs nearest and sample), turn it
// along the street in the direction closest to its heading, and offset it LANE_FT to the right.
// Returns null when no street is within STREET_FT.
export function onStreet(nav, [x, y], heading) {
  const dx = heading == null ? 0 : Math.sin(heading), dy = heading == null ? 0 : Math.cos(heading);
  // At a corner the nearest centerline can be the cross street. Also try points a little ahead
  // and behind along the reported heading, and keep the street that best matches the heading.
  let best = null;
  for (const t of heading == null ? [0] : [0, 25, -25, 50, -50]) {
    const pos = nav.nearest(x + dx * t, y + dy * t, { dx, dy, maxDist: STREET_FT });
    if (!pos) continue;
    const s = nav.sample(pos);
    if (!Number.isFinite(s.x) || !(s.dx || s.dy)) continue;
    const gap = Math.hypot(s.x - x, s.y - y);
    if (gap > STREET_FT) continue;
    const align = heading == null ? 1 : s.dx * dx + s.dy * dy;   // 1 when the street runs the bus's way
    const score = gap + (1 - align) * 80;
    if (!best || score < best.score) best = { s, score };
  }
  if (!best) return null;
  const { s } = best, lane = heading == null ? 0 : LANE_FT;
  return { at: [s.x + s.dy * lane, s.y - s.dx * lane], heading: Math.atan2(s.dx, s.dy) };
}

export const headingFor = bearing => Number.isFinite(bearing) ? (bearing * Math.PI) / 180 : null;

// One frame of glide: move a drawn bus toward its reported point by at most rate * dt feet,
// turn it toward the reported heading, and jump when the report is far away or new.
export function glide(shown, target, heading, dt, rate = GLIDE_FT_S) {
  if (!shown || Math.hypot(target[0] - shown.at[0], target[1] - shown.at[1]) > JUMP_FT)
    return { at: [...target], heading: heading ?? shown?.heading ?? 0 };
  const dx = target[0] - shown.at[0], dy = target[1] - shown.at[1], gap = Math.hypot(dx, dy);
  const step = gap ? Math.min(1, (rate * dt) / gap) : 0;
  let h = shown.heading;
  if (heading != null) {
    const turn = Math.atan2(Math.sin(heading - h), Math.cos(heading - h));
    h += turn * Math.min(1, dt * 3);
  }
  return { at: [shown.at[0] + dx * step, shown.at[1] + dy * step], heading: h };
}

function samePose(a, b) {
  return a && Math.abs(a.at[0] - b.at[0]) < 1e-6 && Math.abs(a.at[1] - b.at[1]) < 1e-6 &&
    Math.abs(a.heading - b.heading) < 1e-6;
}

export async function walkBuses(scene, nav) {
  const response = await fetch("data/bus-routes.json");
  if (!response.ok) throw Error("Missing bus data");
  const data = await response.json();
  const routes = new Map(data.routes.map(r => [r.id, r]));
  const lines = data.routes.flatMap(r => r.patterns.map(p => p.line));

  const group = new T.Group();
  group.name = "Live buses";
  const mesh = new T.InstancedMesh(carGeometry(BUS, "car"), new T.MeshLambertMaterial({ vertexColors: true }), MAX);
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.frustumCulled = false;
  mesh.count = 0;
  mesh.userData.buses = [];
  group.add(mesh);
  // Route badges: one material per route, drawn once on a canvas; a pool of sprites, one per bus shown.
  const badgeMaterials = new Map();
  function badgeMaterial(text) {
    if (!badgeMaterials.has(text)) {
      const c = document.createElement("canvas"), g = c.getContext("2d");
      c.width = 128;
      c.height = 64;
      g.fillStyle = "#ffc72c";
      g.strokeStyle = "#2b2100";
      g.lineWidth = 5;
      g.beginPath();
      g.roundRect(4, 4, 120, 56, 14);
      g.fill();
      g.stroke();
      g.fillStyle = "#2b2100";
      g.font = "800 " + (text.length > 3 ? 34 : 42) + "px system-ui, sans-serif";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(text, 64, 35);
      const map = new T.CanvasTexture(c);
      map.colorSpace = T.SRGBColorSpace;
      map.anisotropy = 4;
      badgeMaterials.set(text, new T.SpriteMaterial({ map, fog: false }));
    }
    return badgeMaterials.get(text);
  }
  const badges = [];
  function badgeAt(i) {
    if (!badges[i]) {
      const sprite = new T.Sprite();
      sprite.scale.set(BADGE_FT * 2, BADGE_FT, 1);
      sprite.raycast = () => {};   // picking uses the bus itself
      group.add(sprite);
      badges[i] = sprite;
    }
    return badges[i];
  }
  group.visible = false;
  scene.add(group);

  let buses = new Map(), retrieved = 0, error = null, changed = false;
  const url = vehiclesUrl([...routes.keys()]);
  const feed = liveSession((next, failure) => {
    const reports = new Map();
    for (const vehicle of next) {
      if (distanceToLines(vehicle.at, lines) > NEAR_FT) continue;
      const prior = buses.get(vehicle.id);
      const old = prior?.info.vehicle.tripId === vehicle.tripId && prior?.info.vehicle.route === vehicle.route ? prior : null;
      const prev = old?.info.vehicle;
      const same = prev && prev.at[0] === vehicle.at[0] && prev.at[1] === vehicle.at[1] &&
        prev.bearing === vehicle.bearing;
      const bus = same ? old : { shown: old?.shown };
      bus.info = { bus: true, vehicle, route: routes.get(vehicle.route) };
      reports.set(vehicle.id, bus);
    }
    buses = reports;
    error = failure;
    if (!error) retrieved = Date.now();
  }, signal => fetchLive(signal, url));

  const m = new T.Matrix4(), q = new T.Quaternion(), up = new T.Vector3(0, 1, 0), v = new T.Vector3(), one = new T.Vector3(1, 1, 1);
  let last = performance.now();
  const tint = new T.Color(), colors = [];
  let pose = null;
  // Place every reported bus near (x, y). Returns how many are in range.
  function update(x, y, targetRide, colorFor) {
    pose = null;
    const now = performance.now(), dt = Math.min(1, (now - last) / 1000);
    last = now;
    let n = 0;
    changed = false;
    const nowMs = Date.now();
    for (const bus of buses.values()) {
      if (n >= MAX) break;
      const { vehicle, route } = bus.info;
      if (staleReport(vehicle, nowMs) || Math.hypot(vehicle.at[0] - x, vehicle.at[1] - y) > RANGE) continue;

      // Snap only in-range reports. Cache misses (null) as well as street targets.
      if (bus.target === undefined) {
        const heading = headingFor(vehicle.bearing);
        bus.target = nav ? onStreet(nav, vehicle.at, heading) : { at: vehicle.at, heading };
        if (!bus.target) bus.shown = null;
      }
      const { target, shown } = bus;
      if (!target) continue;
      if (!bus.settled) {
        const next = glide(shown, target.at, target.heading, dt);
        // Keep the glide on a street even when the reports straddle a corner.
        bus.shown = (nav && onStreet(nav, next.at, next.heading)) || next;
        // Without a bearing the target is on the centerline but the bus stays in its lane.
        bus.settled = samePose(bus.shown, target) ||
          (vehicle.bearing == null && samePose(shown, bus.shown));
      }

      const previous = mesh.userData.buses[n];
      if (!previous || previous.vehicle.id !== vehicle.id || previous.vehicle.route !== vehicle.route ||
          !samePose(shown, bus.shown)) {
        const { at, heading } = bus.shown;
        q.setFromAxisAngle(up, yawFor(heading));
        m.compose(v.set(at[0], 0, -at[1]), q, one);
        mesh.setMatrixAt(n, m);
        const badge = badgeAt(n);
        badge.material = badgeMaterial(badgeText(route, vehicle));
        badge.position.set(at[0], BADGE_Y, -at[1]);
        badge.visible = true;
        changed = true;
      }
      if (colorFor || mesh.instanceColor) {
        const color = colorFor?.(vehicle) || "#ffffff";
        if (colors[n] !== color) {
          colors[n] = color;
          mesh.setColorAt(n, tint.set(color));
          mesh.instanceColor.needsUpdate = true;
          changed = true;
        }
      }
      if (riding(targetRide, vehicle) && route) {
        bus.onRoute ??= distanceToLines(vehicle.at, route.patterns.map(p => p.line)) <= NEAR_FT;
        if (bus.onRoute) pose = bus.shown;
      }
      mesh.userData.buses[n++] = bus.info;
    }
    if (mesh.count !== n) changed = true;
    mesh.count = mesh.userData.buses.length = n;
    if (changed) mesh.instanceMatrix.needsUpdate = true;
    for (let i = n; i < badges.length; i++) badges[i].visible = false;
    return n;
  }

  // The bus under a ray, for hover and click: { bus: true, vehicle, route }.
  function pick(raycaster) {
    if (!mesh.count) return null;
    mesh.boundingSphere = null;   // buses move; three.js would keep the sphere from the first pick
    const hit = raycaster.intersectObject(mesh, false)[0];
    return hit ? mesh.userData.buses[hit.instanceId] || null : null;
  }

  return {
    group, update, pick, data, routes,
    get pose() { return pose; },
    get changed() { return changed; },
    get retrieved() { return retrieved; },
    get error() { return error; },
    set visible(on) {
      if (group.visible === on) return;
      group.visible = on;
      if (on) feed.start();
      else {
        feed.stop();
        buses.clear();
        pose = null;
        retrieved = 0;
        error = null;
        mesh.count = mesh.userData.buses.length = 0;
        for (const badge of badges) badge.visible = false;
      }
    },
    get visible() { return group.visible; },
    get count() { return mesh.count; },
  };
}
