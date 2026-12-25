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

  let vehicles = [], retrieved = 0, error = null;
  const drawn = new Map();
  const url = vehiclesUrl([...routes.keys()]);
  const feed = liveSession((next, failure) => {
    vehicles = next.filter(v => distanceToLines(v.at, lines) <= NEAR_FT);
    error = failure;
    if (error) drawn.clear();
    else retrieved = Date.now();
  }, signal => fetchLive(signal, url));

  const m = new T.Matrix4(), q = new T.Quaternion(), up = new T.Vector3(0, 1, 0), v = new T.Vector3(), one = new T.Vector3(1, 1, 1);
  let last = performance.now();
  // Place every reported bus near (x, y). Returns how many are in range.
  function update(x, y) {
    const now = performance.now(), dt = Math.min(1, (now - last) / 1000);
    last = now;
    let n = 0;
    mesh.userData.buses.length = 0;
    const nowMs = Date.now();
    for (const vehicle of vehicles) {
      // Reports older than two minutes are left out, as for trains.
      if (staleReport(vehicle, nowMs)) continue;
      if (n >= MAX || Math.hypot(vehicle.at[0] - x, vehicle.at[1] - y) > RANGE) continue;
      const reported = headingFor(vehicle.bearing), target = nav ? onStreet(nav, vehicle.at, reported) : { at: vehicle.at, heading: reported };
      if (!target) {
        drawn.delete(vehicle.id);
        continue;
      }
      const shown = glide(drawn.get(vehicle.id), target.at, target.heading, dt);
      // Keep the gliding bus on a street: a straight glide between two reports can cross a corner.
      const kept = nav && onStreet(nav, shown.at, shown.heading);
      if (kept) {
        shown.at = kept.at;
        shown.heading = kept.heading;   // always along the street it is drawn on, never across it
      }
      drawn.set(vehicle.id, shown);
      q.setFromAxisAngle(up, yawFor(shown.heading));
      m.compose(v.set(shown.at[0], 0, -shown.at[1]), q, one);
      const route = routes.get(vehicle.route), badge = badgeAt(n);
      badge.material = badgeMaterial(badgeText(route, vehicle));
      badge.position.set(shown.at[0], BADGE_Y, -shown.at[1]);
      badge.visible = true;
      mesh.setMatrixAt(n++, m);
      mesh.userData.buses.push({ bus: true, vehicle, route });
    }
    mesh.count = n;
    mesh.instanceMatrix.needsUpdate = true;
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
    get retrieved() { return retrieved; },
    get error() { return error; },
    set visible(on) {
      if (group.visible === on) return;
      group.visible = on;
      if (on) feed.start();
      else {
        feed.stop();
        vehicles = [];
        error = null;
        drawn.clear();
        mesh.count = 0;
        for (const badge of badges) badge.visible = false;
      }
    },
    get visible() { return group.visible; },
    get count() { return mesh.count; },
  };
}
