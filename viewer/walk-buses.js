import { fleetPaint, fleetNumber } from "./fleet-glass.mjs";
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
// - Distant buses have a route badge. Near buses use the destination boards.
// - The generic 40 ft bus has a close exterior and a cheaper distance model.
//   Door locations, livery and roof equipment are illustrative.
import { busGeometry, busSign, destinationBoard } from "./fleet-detail.mjs";
import { labelMaterials } from "./label-materials.mjs";
import * as T from "three";
import { reportedPattern } from "./bus.js";
import { riding } from "./ride-camera.js";
import { fetchLive, vehiclesUrl, distanceToLines, liveSession, staleReport } from "./rail.js";
import { carGeometry, onRoad, setDelayColor, yawFor } from "./walk-trains.js";

export const BUS = { cars: 1, length: 40, width: 8.5, body: "#E4E6E3", stripe: "#FFC72C", tall: 1.12 };
const RANGE = 2600, MAX = 160, STREET_FT = 60, LANE_FT = 6, NEAR_FT = 400, GLIDE_FT_S = 45, JUMP_FT = 800, BADGE_FT = 5, BADGE_Y = 16;

// Heading in radians clockwise from north, from the MBTA's bearing in degrees; null if missing.
// The text on a bus's badge: the route's public name (for example "1" or "SL5"), else its id.
export const badgeText = (route, vehicle) => String(route?.name || vehicle.route || "");

// A trip headsign can distinguish short turns on the same route and bearing.
// Without a reported pattern, use the direction only when all branches agree.
function destination(route, vehicle) {
  const toward = vehicle.headsign || reportedPattern(route, vehicle)?.toward;
  return toward ? (badgeText(route, vehicle) + "  " + toward).toUpperCase() : busSign(route, vehicle);
}

// Only show a stop name when the MBTA supplies an ID in our local stop list.
export function stopStatus(status, stop) {
  if (status === "IN_TRANSIT_TO") return stop ? "En route to " + stop : "In transit";
  if (status === "INCOMING_AT") return stop ? "Approaching " + stop : "Approaching a stop";
  if (status === "STOPPED_AT") return stop ? "Stopped at " + stop : "At a stop";
  return "";
}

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

export async function walkBuses(scene, nav, terrain, environment) {
  const response = await fetch("data/bus-routes.json");
  if (!response.ok) throw Error("Missing bus data");
  const data = await response.json();
  const routes = new Map(data.routes.map(r => [r.id, r]));
  const stops = new Map((data.stops || []).map(s => [s.id, s.name]));
  const lines = data.routes.flatMap(r => r.patterns.map(p => p.line));

  const group = new T.Group();
  group.name = "Live buses";
  const body = new T.MeshLambertMaterial({ vertexColors: true });
  function batch(geometry, material = body) {
    const mesh = new T.InstancedMesh(geometry, material, MAX);
    mesh.receiveShadow = true;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.frustumCulled = false;
    mesh.count = 0;
    mesh.userData.buses = [];
    group.add(mesh);
    return mesh;
  }
  const near = batch(busGeometry(), fleetPaint(environment, "bus")), far = batch(carGeometry(BUS, "car"));
  // A soft footprint follows pitch without re-rendering the whole city's
  // shadow map on every position update. The surveyed road is unchanged.
  const contact = new T.InstancedMesh(
    new T.PlaneGeometry(12, 43).rotateX(-Math.PI / 2).translate(0, .13, 0),
    new T.ShaderMaterial({
      transparent:true, depthWrite:false, polygonOffset:true, polygonOffsetFactor:-1,
      vertexShader:`varying vec2 at;
        void main(){at=uv;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec2 at;
        void main(){
          vec2 d=abs(at-.5)*2.;
          float shade=(1.-smoothstep(.52,1.,d.x))*(1.-smoothstep(.79,1.,d.y));
          gl_FragColor=vec4(.022,.024,.029,.52*shade);
        }`,
    }), MAX);
  contact.instanceMatrix = near.instanceMatrix;
  contact.frustumCulled = false;
  contact.count = 0;
  contact.raycast = () => {};
  group.add(contact);
  const signs = labelMaterials(16, destinationBoard), boards = [], panel = new T.PlaneGeometry(7.33, .91);
  const offsets = [
    new T.Matrix4().makeTranslation(0, 8.31, 19.928),
    new T.Matrix4().makeRotationY(-Math.PI / 2).scale(new T.Vector3(.93, .95, 1)).setPosition(-4.44, 8.08, 11.34),
    new T.Matrix4().makeRotationY(Math.PI).scale(new T.Vector3(.45, 1, 1)).setPosition(0, 7.76, -19.96),
  ];
  function boardAt(i, text, matrix) {
    const material = signs.get(text);
    if (!boards[i]) {
      boards[i] = new T.Mesh(panel, material);
      boards[i].matrixAutoUpdate = false;
      group.add(boards[i]);
    }
    const board = boards[i];
    board.visible = true;
    board.material = material;
    board.matrix.multiplyMatrices(matrix, offsets[i % 3]);
    board.matrixWorldNeedsUpdate = true;
  }
  // Buses on the same route share a badge. Only paint one when a distant bus needs it.
  const badgeMaterials = labelMaterials(32, text => {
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
    return new T.SpriteMaterial({ map, fog: false });
  });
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

  let buses = new Map(), retrieved = 0, error = null, changed = false, hills = !!terrain?.enabled;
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
      const bus = same ? old : { shown: old?.shown, pose: old?.pose };
      const route = routes.get(vehicle.route);
      bus.info = { bus: true, vehicle, route, title: destination(route, vehicle) };
      reports.set(vehicle.id, bus);
    }
    buses = reports;
    error = failure;
    if (!error) retrieved = Date.now();
  }, signal => fetchLive(signal, url));

  const m = new T.Matrix4(), q = new T.Quaternion(), turn = new T.Euler(), v = new T.Vector3(), one = new T.Vector3(1, 1, 1);
  let last = performance.now(), pose = null;
  // Place every reported bus near (x, y). Returns how many are in range.
  function update(x, y, targetRide, colorFor) {
    pose = null;
    const now = performance.now(), dt = Math.min(1, (now - last) / 1000);
    last = now;
    let n = 0, close = 0, distant = 0;
    changed = false;
    // Parked buses keep their pose between frames. Place them again when the hills turn on or off.
    if (hills !== !!terrain?.enabled) {
      hills = !!terrain?.enabled;
      near.userData.buses.length = far.userData.buses.length = 0;
    }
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

      const detailed = Math.hypot(bus.shown.at[0] - x, bus.shown.at[1] - y) < 420;
      const mesh = detailed ? near : far, slot = detailed ? close++ : distant++;
      const previous = mesh.userData.buses[slot];
      if (detailed && fleetNumber(mesh, slot, vehicle.label)) changed = true;
      if (setDelayColor(mesh, slot, colorFor?.(vehicle))) changed = true;
      const badge = badgeAt(n++);
      const badgeMoved = badge.userData.bus !== vehicle.id || badge.userData.route !== vehicle.route;
      badge.userData.bus = vehicle.id;
      badge.userData.route = vehicle.route;
      if (!detailed && (badgeMoved || !badge.visible)) badge.material = badgeMaterials.get(badgeText(route, vehicle));
      badge.visible = !detailed;
      if (badgeMoved || !previous || previous.vehicle.id !== vehicle.id || previous.vehicle.route !== vehicle.route ||
          (detailed && previous.title !== bus.info.title) || !samePose(shown, bus.shown)) {
        const { at, heading } = bus.shown, road = onRoad(terrain, at, heading, BUS.length);
        q.setFromEuler(turn.set(-road.pitch, yawFor(heading), 0, "YXZ"));
        m.compose(v.set(at[0], road.y, -at[1]), q, one);
        mesh.setMatrixAt(slot, m);
        bus.pose = { at, heading, lift: road.y };
        if (detailed) {
          const { title } = bus.info;
          boardAt(slot * 3, title, m);
          boardAt(slot * 3 + 1, title, m);
          boardAt(slot * 3 + 2, badgeText(route, vehicle), m);
        }
        badge.position.set(at[0], road.y + BADGE_Y, -at[1]);
        changed = true;
      }
      if (riding(targetRide, vehicle) && route && vehicle.measured <= nowMs + 30000) {
        bus.onRoute ??= distanceToLines(vehicle.at, route.patterns.map(p => p.line)) <= NEAR_FT;
        if (bus.onRoute) pose = bus.pose;
      }
      mesh.userData.buses[slot] = bus.info;
    }
    for (const mesh of [near, far]) {
      const size = mesh === near ? close : distant;
      if (mesh.count !== size) changed = true;
      mesh.count = mesh.userData.buses.length = size;
      if (changed) mesh.instanceMatrix.needsUpdate = true;
    }
    contact.count = close;
    for (let i = close * 3; i < boards.length; i++) boards[i].visible = false;
    for (let i = n; i < badges.length; i++) badges[i].visible = false;
    if (changed) {
      signs.trim(boards);
      badgeMaterials.trim(badges);
    }
    return n;
  }

  // Look on demand beyond the current draw radius. Keep the same eligibility
  // and street snapping as the live layer. A missing report never creates a bus.
  function nearestReport(x, y, routeId = null) {
    if (!group.visible || error) return null;
    const now = Date.now(), candidates = [];
    for (const bus of buses.values()) {
      const { vehicle } = bus.info;
      if ((routeId && vehicle.route !== routeId) || staleReport(vehicle, now)) continue;
      candidates.push([Math.hypot(vehicle.at[0] - x, vehicle.at[1] - y), bus]);
    }
    for (const [, bus] of candidates.sort((a,b) => a[0] - b[0])) {
      const { vehicle } = bus.info, heading = headingFor(vehicle.bearing);
      const target = bus.target === undefined
        ? nav ? onStreet(nav, vehicle.at, heading) : { at: vehicle.at, heading }
        : bus.target;
      if (target) return { ...bus.info, ...(bus.shown || target) };
    }
    return null;
  }

  // The bus under a ray, for hover and click: { bus: true, vehicle, route }.
  function pick(raycaster) {
    let best = null, distance = Infinity;
    for (const mesh of [near, far]) {
      if (!mesh.count) continue;
      mesh.boundingSphere = null;
      const hit = raycaster.intersectObject(mesh, false)[0];
      if (hit && (!best || hit.distance < distance)) {
        best = mesh.userData.buses[hit.instanceId];
        distance = hit.distance;
      }
    }
    return best;
  }

  return {
    group, update, pick, data, routes, stops, nearestReport,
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
        contact.count = 0;
        error = null;
        for (const mesh of [near, far]) mesh.count = mesh.userData.buses.length = 0;
        for (const board of boards) board.visible = false;
        for (const badge of badges) badge.visible = false;
        signs.clear();
        badgeMaterials.clear();
      }
    },
    get visible() { return group.visible; },
    get count() { return near.count + far.count; },
  };
}
