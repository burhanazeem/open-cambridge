import { trainBodies } from "./train-bodies.mjs";
import { runningSurface, trackBuilder } from "./rail-finish.mjs";
import { fleetPaint, fleetNumber } from "./fleet-glass.mjs";
// Live trains in the street view. Positions come from the MBTA V3 API, requested from the browser
// every 15 seconds only while trains are shown (rail.js fetchLive). The MBTA reports one point per
// train; each train is drawn with its cars laid behind that point along the nearest service shape
// of its route in the direction reported (rail.js matchTrack), and glides between reports.
//
// What is drawn, and what is not:
// - Trains appear where the line is open to view. data/rail-depth.json marks each shape vertex
//   with its MassGIS grade; grade 7 (underground subway) is hidden unless X-ray is on. Without
//   that file, the Red Line shows only where it crosses mapped water (the Longfellow Bridge).
// - X-ray is a cutaway: the ground turns see-through and underground cars are drawn solid at an ESTIMATED
//   depth: steps from platform to street in the MBTA pathways times an assumed riser, plus an
//   assumed platform height, interpolated between stations. Not a survey or tunnel profile.
// - Depths and heights are measured from the ground above or below, which follows the terrain layer.
//   On elevated stretches (MassGIS grade 4) cars ride at an ESTIMATED height from the same stair
//   counts, on a plain schematic deck. At Lechmere they ride on the measured deck in lechmere-line.mjs.
//   Everywhere else trains sit on the ground.
// - Car lengths, widths, heights and colors are rounded public figures for each fleet, built
//   as fleet illustrations, with simplified distant cars. Cars follow the service shape, which is a
//   drawing aid rather than a surveyed track.
import { railGeometry } from "./fleet-detail.mjs";
import { riding } from "./ride-camera.js";
import { seatTrack } from "./longfellow-bridge.mjs";
import { seatLechmere } from "./lechmere-line.mjs";
import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { classForLabel, measure, along, liveSession, matchTrack, staleReport } from "./rail.js";

// Feet, from Railwayback's fleet records (railwayback.com, data/fleet.json): red-4-crrc 21.28 x 3.05 m,
// green-type9 21.95 x 2.64 m, cr-btc4d-rotem coach 25.91 x 3.05 m, cr-hsp46 locomotive 21.64 x 3.05 x 4.69 m,
// with each fleet's body and stripe colors. "tall" scales the standard car profile (see carGeometry).
const FT = 3.28084;
export const CONSISTS = {
  Red: { cars: 6, length: 21.28 * FT, width: 3.05 * FT, body: "#C4C8CC", stripe: "#DA291C", tall: 1 },
  "Green-D": { cars: 2, length: 21.95 * FT, width: 2.64 * FT, body: "#F2F2F0", stripe: "#00843D", tall: 1.12, pantograph: true },
  "Green-E": { cars: 2, length: 21.95 * FT, width: 2.64 * FT, body: "#F2F2F0", stripe: "#00843D", tall: 1.12, pantograph: true },
  "CR-Fitchburg": { cars: 6, length: 25.91 * FT, width: 3.05 * FT, body: "#C4C8CC", stripe: "#80276C", tall: 1.33,
    lead: { length: 21.64 * FT, body: "#80276C", stripe: "#FFD100", tall: 1.36 } },
  "CR-Lowell": { cars: 6, length: 25.91 * FT, width: 3.05 * FT, body: "#C4C8CC", stripe: "#80276C", tall: 1.33,
    lead: { length: 21.64 * FT, body: "#80276C", stripe: "#FFD100", tall: 1.36 } },
};
const GAP = 3, RANGE = 2600, MAX = 220;

// Colors belong to a slot in a particular mesh, not to a vehicle. A change
// in distance or consist order can give that same slot to another vehicle.
const tint = new T.Color();
export function setDelayColor(mesh, slot, color) {
  if (!color && !mesh.instanceColor) return false;
  const colors = mesh.userData.delayColors ??= [], value = color || "#ffffff";
  if (colors[slot] === value) return false;
  colors[slot] = value;
  mesh.setColorAt(slot, tint.set(value));
  mesh.instanceColor.needsUpdate = true;
  return true;
}

export function inWater(e, n, water) {
  const x = e * 10, y = n * 10;
  for (const polygon of water) {
    let hit = false;
    for (const ring of polygon)
      for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
        const xi = ring[i], yi = ring[i + 1], xj = ring[j], yj = ring[j + 1];
        if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
      }
    if (hit) return true;
  }
  return false;
}

// Full Red / Green reports may include the car numbers in train order.
// A missing trailing number is not evidence that it matches the lead car.
export function fleetCars(vehicle, fleet) {
  const spec = CONSISTS[vehicle.route];
  if (!spec || spec.lead) return null;
  const labels = vehicle.carriages || [];
  const complete = vehicle.route === "Red" ? [4, 6].includes(labels.length) : [1, 2, 3].includes(labels.length);
  const count = complete ? labels.length : spec.cars;
  return Array.from({length: count}, (_, i) => {
    const label = (complete && labels[i]) || (i === 0 ? String(vehicle.label || "").split("-")[0] : null);
    const model = classForLabel(fleet, vehicle.route, label)?.id || "";
    let length = spec.length;
    if (model.startsWith("green-type7") || model === "green-type8") length = 74;
    if (model === "green-type9") length = 72;
    if (model === "red-1-pullman" || model === "red-3-bombardier") length = 69.5;
    return { model, label, length };
  });
}

// Car centers and headings for a train whose head is at distance d along a shape.
export function carsAt(line, cum, d, spec) {
  const out = [];
  let back = 0;
  for (let i = 0; i < spec.cars + (spec.lead ? 1 : 0); i++) {
    const length = spec.units?.[i]?.length ?? (spec.lead && i === 0 ? spec.lead.length : spec.length);
    const front = d - back, rear = front - length;
    back += length + GAP;
    if (rear < 0) break;
    const a = along(line, cum, front), b = along(line, cum, rear);
    out.push({ center: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], heading: Math.atan2(a[0] - b[0], a[1] - b[1]),
      length, mid: front - length / 2, lead: Boolean(spec.lead) && i === 0 });
  }
  return out;
}

// At close range each half of a Green Line car follows the rails from
// the common pivot to its own truck. Limit articulation at coarse vertices.
export function tramPose(line, cum, car) {
  const pivot = along(line, cum, car.mid);
  const headings = [1, -1].map(s => {
    const point = along(line, cum, car.mid + s * (car.length / 2 - 7));
    const dx = s * (point[0] - pivot[0]), dy = s * (point[1] - pivot[1]);
    if (Math.hypot(dx, dy) < .01) return car.heading;
    const angle = Math.atan2(dx, dy) - car.heading;
    const delta = Math.atan2(Math.sin(angle), Math.cos(angle));
    return car.heading + Math.max(-.29, Math.min(.29, delta));
  });
  return { pivot, headings };
}

// Rotation about the vertical axis that turns a box's local +z toward a heading measured
// clockwise from north. The scene's z axis points south, so +z turned by theta faces
// (east sin theta, south cos theta), and north-facing needs theta = pi - heading.
export const yawFor = heading => Math.PI - heading;

// Height and pitch of a vehicle resting on the ground under its two ends. Pitch is positive uphill.
export function onRoad(terrain, [x, y], heading, length) {
  if (!terrain?.enabled) return { y: 0, pitch: 0 };
  const e = Math.sin(heading) * length * 0.35, n = Math.cos(heading) * length * 0.35;
  const a = terrain.elevationAt(x + e, y + n), b = terrain.elevationAt(x - e, y - n);
  return { y: Math.max((a + b) / 2, terrain.elevationAt(x, y)), pitch: Math.atan2(a - b, length * 0.7) };
}

// One car in feet, built the way Railwayback draws its trains (railwayback.com, app.js emitTrain):
// stacked slabs along the car (underframe, body, line-color stripe, glass band, roof) in units of
// u = width / 3, an end tapered to a nose where the car leads or trails the train, body-colored window
// pillars, and a pantograph box on light rail cars. Rails at y = 0, length along local +z (front).
// variant: "car", "head" (nose at +z), "tail" (nose at -z), "single" (both) or "loco".
const GLASS = "#18212c", ROOF = "#d6dae0", UNDER = "#282c34", PANTO = "#3a3f47";
export function carGeometry(spec, variant = "car") {
  const loco = variant === "loco", look = loco ? { ...spec, ...spec.lead } : spec;
  const L = look.length, W = spec.width, u = (W / 3) * (look.tall || 1);
  const z = a => a * u, parts = [], color = new T.Color();
  const front = variant === "head" || variant === "single" || loco, back = variant === "tail" || variant === "single";
  const taper = Math.min(W * 0.55, L * 0.2) / L;
  // Footprint samples, front (q = 0) to back (q = 1), with Railwayback's nose taper.
  const samples = [...(front ? [[0, 0.6], [taper, 1]] : [[0, 1]]), [1 / 3, 1], [2 / 3, 1],
    ...(back ? [[1 - taper, 1], [1, 0.6]] : [[1, 1]])];
  const tint = (geometry, hex) => {
    const n = geometry.attributes.position.count, c = new Float32Array(n * 3);
    color.set(hex);
    for (let i = 0; i < n; i++) c.set([color.r, color.g, color.b], i * 3);
    geometry.setAttribute("color", new T.BufferAttribute(c, 3));
    parts.push(geometry.index ? geometry.toNonIndexed() : geometry);
  };
  // A slab between heights z0 and z1 over the part of the footprint from q0 to q1.
  const slab = (q0, q1, shrink, z0, z1, hex) => {
    const widthAt = qq => {
      for (let i = 1; i < samples.length; i++)
        if (qq <= samples[i][0]) {
          const [qa, wa] = samples[i - 1], [qb, wb] = samples[i];
          return wa + (wb - wa) * (qq - qa) / (qb - qa || 1);
        }
      return samples.at(-1)[1];
    };
    const pts = samples.filter(([q]) => q > q0 + 1e-9 && q < q1 - 1e-9);
    pts.unshift([q0, widthAt(q0)]);
    pts.push([q1, widthAt(q1)]);
    const shape = new T.Shape();
    const left = pts.map(([q, w]) => [(W / 2) * shrink * w, L / 2 - q * L]);
    const right = pts.map(([q, w]) => [-(W / 2) * shrink * w, L / 2 - q * L]).reverse();
    [...left, ...right].forEach(([x, along], i) => (i ? shape.lineTo(x, -along) : shape.moveTo(x, -along)));
    const g = new T.ExtrudeGeometry(shape, { depth: z1 - z0, bevelEnabled: false });
    g.rotateX(-Math.PI / 2);
    g.translate(0, z0, 0);
    tint(g, hex);
  };
  slab(0, 1, 0.82, z(0.25), z(0.95), UNDER);
  if (loco) {
    slab(0, 1, 1, z(0.95), z(3.1), look.body);
    slab(0, 1, 1.01, z(2.0), z(2.35), look.stripe);
    slab(0, 1, 0.9, z(3.1), z(3.45), ROOF);
    slab(0.02, 0.16, 1.01, z(2.45), z(2.95), GLASS);   // cab windows
  } else {
    slab(0, 1, 1, z(0.95), z(2.05), look.body);
    slab(0, 1, 1.01, z(2.05), z(2.4), look.stripe);
    slab(0, 1, 0.985, z(2.4), z(3.15), GLASS);
    slab(0, 1, 0.92, z(3.15), z(3.5), ROOF);
    const n = Math.max(3, Math.min(8, Math.round(L / FT / 4.5)));
    for (let k = 1; k < n; k++) slab(k / n - 0.015, k / n + 0.015, 1.0, z(2.4), z(3.15), look.body);
    if (spec.pantograph) slab(0.42, 0.58, 0.45, z(3.5), z(3.95), PANTO);
  }
  const merged = mergeGeometries(parts);
  merged.computeVertexNormals();
  return merged;
}

// Value of a per-vertex series at distance d along a measured line, interpolated.
export function seriesAt(values, cum, d) {
  if (d <= 0) return values[0];
  if (d >= cum.at(-1)) return values.at(-1);
  let k = 1;
  while (cum[k] < d) k++;
  const a = values[k - 1], b = values[k];
  if (a == null || b == null) return a ?? b;
  return a + (b - a) * (d - cum[k - 1]) / (cum[k] - cum[k - 1] || 1);
}

// For drawing cars and tracks only. Interpolate by distance between matching
// subway or elevated grades. Leave other gaps undrawn and the source untouched.
function displayProfile(source, cum) {
  if (!source?.grade?.includes(null)) return source;
  const grade = source.grade.slice();
  const depth = source.depth_ft?.slice(), height = source.height_ft?.slice();
  for (let k = 0; k < grade.length; k++) {
    if (grade[k] != null) continue;
    const left = k - 1;
    while (k < grade.length && grade[k] == null) k++;
    if (left < 0 || k === grade.length || grade[left] !== grade[k]) continue;
    const values = grade[k] === 7 ? depth : grade[k] === 4 ? height : null;
    if (values?.[left] == null || values[k] == null) continue;
    const span = cum[k] - cum[left];
    if (!(span > 0)) continue;
    for (let j = left + 1; j < k; j++) {
      grade[j] = grade[k];
      values[j] = values[left] + (values[k] - values[left]) * (cum[j] - cum[left]) / span;
    }
  }
  return { grade, depth_ft: depth, height_ft: height };
}

export async function walkTrains(scene, water, terrain, environment) {
  const ground = (e, n) => (terrain ? terrain.elevationAt(e, n) : 0);
  const [response, depthResponse, fleetResponse] = await Promise.all([fetch("data/service-shapes.json"),
    fetch("data/rail-depth.json").catch(() => null), fetch("data/train-fleet.json").catch(() => null)]);
  if (!response.ok) throw Error("Missing timetable data");
  const data = await response.json();
  const depthData = depthResponse?.ok ? await depthResponse.json() : null;
  const fleet = fleetResponse?.ok ? await fleetResponse.json() : null;
  const byId = new Map((depthData?.shapes || []).map(s => [s.id, s]));
  const shapes = data.shapes.map(s => {
    const seat = s.route === "Red" ? seatTrack(s.line) : null;
    if (seat) s.line = seat.line;
    const source = byId.get(s.id), carried = s.route.startsWith("Green-") && source?.grade ? seatLechmere(s.line) : null;
    if (carried) {
      const cum = measure(s.line), depth = displayProfile(source, cum);
      const insert = (list, value) => list && [...list.slice(0, carried.from), ...carried.level.filter(z => z !== null).map(() => value), ...list.slice(carried.to)];
      s.line = carried.line;
      const profile = { grade: insert(depth.grade, 4), depth_ft: insert(depth.depth_ft, 0), height_ft: insert(depth.height_ft, 25) };
      return { route: s.route, direction: s.direction, line: s.line, cum: measure(s.line), depth: profile, carried: carried.level };
    }
    const cum = measure(s.line), depth = displayProfile(source, cum);
    // Raised ground already includes the Longfellow deck.
    const seated = seat && depth?.height_ft?.map((h, k) => (seat.onDeck[k] ? 0 : h));
    return { route: s.route, direction: s.direction, line: s.line, cum, depth, seated };
  });
  // The Lechmere deck has a measured level, so its height above the street
  // depends on the ground below. Flat ground stands at 15 feet there.
  const onDeck = new Map();
  const heightsOf = (i) => {
    const { carried, seated, depth, line } = shapes[i];
    if (!carried) return (terrain?.enabled && terrain.raised && seated) || depth?.height_ft;
    const key = i + ":" + Boolean(terrain?.enabled);
    if (!onDeck.has(key)) onDeck.set(key, depth.height_ft.map((h, k) => carried[k] === null ? h : carried[k] - (terrain?.enabled ? ground(...line[k]) : 15)));
    return onDeck.get(key);
  };
  // Underground stretches: MassGIS grade 7 where known; otherwise Red Line away from mapped water.
  const under = data.shapes.map((s, i) => {
    const known = shapes[i].depth?.grade;
    if (known) return known.map(g => g == null ? null : g === 7);
    return s.line.map(([e, n]) => s.route === "Red" && !inWater(e, n, water));
  });
  const undergroundAt = (i, d) => {
    const { cum } = shapes[i];
    let k = cum.findIndex(c => c >= d);
    if (k < 0) k = cum.length - 1;
    const a = under[i][Math.max(0, k - 1)], b = under[i][k];
    return a == null || b == null ? null : a || b;
  };
  const heightAt = (i, d) => {
    const h = heightsOf(i);
    return h ? Math.max(0, seriesAt(h, shapes[i].cum, d) ?? 0) : 0;
  };
  const depthAt = (i, d) => {
    const z = shapes[i].depth?.depth_ft;
    return z ? seriesAt(z, shapes[i].cum, d) ?? null : null;
  };

  const group = new T.Group();
  group.name = "Live trains";
  const PER = 90;
  const closeMaterial = fleetPaint(environment);
  const solidMaterial = new T.MeshLambertMaterial({ vertexColors: true });
  // Underground cars use the same solid material at their estimated depth. X-ray works as a cutaway:
  // the street view makes the ground see-through (walk.js xrayGround), so buildings still hide a train
  // behind them and nothing is drawn through a building.
  // A slight glow keeps them readable in the shadow and haze below the street.
  const ghostMaterial = new T.MeshLambertMaterial({ vertexColors: true, emissive: "#5a5f66", fog: false });
  const kinds = new Map();
  function kind(route, variant, close, unit) {
    const key = [route, variant, close, unit?.model].join(":");
    if (!kinds.has(key)) {
      const look = unit ? { ...CONSISTS[route], length: unit.length, model: unit.model } : CONSISTS[route];
      const hinge = close && look.pantograph;
      const shapes = hinge ? railGeometry(look, variant, route, true)
        : [close ? railGeometry(look, variant, route) : carGeometry(look, variant)];
      const [solid, ...ends] = shapes.map(g => new T.InstancedMesh(g, close ? closeMaterial : solidMaterial, PER));
      const ghost = new T.InstancedMesh(hinge ? carGeometry(look, variant) : shapes[0], ghostMaterial, PER);
      for (const mesh of [solid, ...ends, ghost]) {
        mesh.receiveShadow = mesh !== ghost;
        mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
        mesh.frustumCulled = false;
        mesh.count = 0;
        mesh.userData.cars = [];
        group.add(mesh);
      }
      for (const mesh of ends) mesh.userData.cars = solid.userData.cars;
      kinds.set(key, { solid, ends, ghost, n: 0, g: 0 });
    }
    return kinds.get(key);
  }
  // A thin line from the street down to each underground car, so depth reads at a glance.
  const box = new T.BoxGeometry(1, 1, 1);
  const stems = new T.InstancedMesh(box, new T.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.6,
    depthWrite: false }), MAX);
  stems.count = 0;
  stems.instanceMatrix.setUsage(T.DynamicDrawUsage);
  stems.frustumCulled = false;
  group.add(stems);
  // Tunnel lines at the estimated depth, shown with X-ray only.
  const tunnels = new T.LineSegments(new T.BufferGeometry(), new T.LineBasicMaterial({ color: "#da291c", transparent: true,
    opacity: 0.6, depthWrite: false }));
  tunnels.visible = false;
  group.add(tunnels);
  // Earth below the cutaway, beneath the deepest tunnel, so underground cars stand out.
  const earth = new T.Mesh(new T.PlaneGeometry(30000, 30000), new T.MeshBasicMaterial({ color: "#3a3129", fog: false }));
  earth.rotation.x = -Math.PI / 2;
  earth.position.y = -150;
  earth.visible = false;
  group.add(earth);
  let xray = false;
  // Along the stretches open to view: a ballast strip at street level, and on elevated stretches
  // (MassGIS grade 4) a plain deck on posts at the estimated height. Schematic: neither the bridge nor
  // the viaduct is modeled, only where the rails run and roughly how high.
  const bed = new T.Mesh(new T.BufferGeometry(), new T.MeshLambertMaterial({ color: "#6f675d", side: T.DoubleSide }));
  bed.renderOrder = -1;
  const deck = new T.Mesh(new T.BufferGeometry(), new T.MeshLambertMaterial({ color: "#9a9890" }));
  deck.name = "Schematic elevated deck";
  const track = new T.Mesh(new T.BufferGeometry(), new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
  track.name = "Illustrative rails, ties and elevated guards";
  group.add(bed, deck, track);
  // Track pieces short enough to follow the ground: both ends, and how far along the piece they lie.
  function pieces([a, b], [c, d]) {
    const n = terrain?.enabled ? Math.max(1, Math.ceil(Math.hypot(c - a, d - b) / 25)) : 1;
    return Array.from({ length: n }, (_, i) => [i / n, (i + 1) / n].map(t => [a + (c - a) * t, b + (d - b) * t, t]));
  }
  // Built once, and again when the terrain is turned on or off.
  function layTrack() {
    // The toggle changes the vertex counts. Rebuild normals and release
    // uploaded attributes together instead of resizing an in-use buffer.
    const ballast = new T.BufferGeometry(), tunnelGeometry = new T.BufferGeometry();
    const rails = trackBuilder();
    const strip = [], deckParts = [], tunnelPoints = [];
    data.shapes.forEach((s, i) => {
      const z = shapes[i].depth?.depth_ft;
      if (!z) return;
      for (let k = 1; k < s.line.length; k++) {
        if (!under[i][k] || !under[i][k - 1] || z[k] == null || z[k - 1] == null) continue;
        for (const ends of pieces(s.line[k - 1], s.line[k]))
          for (const [e, n, t] of ends) tunnelPoints.push(e, ground(e, n) - z[k - 1] - (z[k] - z[k - 1]) * t, -n);
      }
    });
    tunnelGeometry.setAttribute("position", new T.Float32BufferAttribute(tunnelPoints, 3));
    data.shapes.forEach((s, i) => {
      const h = heightsOf(i);
      let sincePost = 0;
      for (let k = 1; k < s.line.length; k++) {
        if (under[i][k] !== false || under[i][k - 1] !== false) continue;
        const lift = h ? ((h[k - 1] || 0) + (h[k] || 0)) / 2 : 0;
        // Interpolate each deck edge from the same vertical profile as the
        // cars. One constant lift per long shape segment produced steps.
        // The drawn Lechmere deck brings its own piers and parapets.
        const drawn = Boolean(shapes[i].carried) && shapes[i].carried[k] !== null && shapes[i].carried[k - 1] !== null;
        const endLift = t => !h ? 0 : (h[k-1] ?? h[k] ?? 0) * (1-t) + (h[k] ?? h[k-1] ?? 0) * t;
        for (const [[a, b, ta], [c, d, tb]] of pieces(s.line[k - 1], s.line[k])) {
          const len = Math.hypot(c - a, d - b) || 1, low = ground(a, b), high = ground(c, d);
          const riseA = lift > 1 ? endLift(ta) - lift : 0;
          const riseB = lift > 1 ? endLift(tb) - lift : 0;
          rails.segment(a, b, c, d, low + riseA, high + riseB, lift, s.route.startsWith("Green-"), !drawn);
          if (lift > 1) {
            const delta = high + riseB - low - riseA;
            const slab = new T.BoxGeometry(15, 2.5, Math.hypot(len, delta) + 0.5);
            slab.rotateX(-Math.atan2(delta, len));
            slab.rotateY(yawFor(Math.atan2(c - a, d - b)));
            slab.translate((a + c) / 2, (low + high + riseA + riseB) / 2 + lift - 1.25, -(b + d) / 2);
            deckParts.push(slab.toNonIndexed());
            if (drawn) continue;
            for (sincePost += len; sincePost > 110; sincePost -= 110) {
              const t = 1 - (sincePost - 110) / len, postTop = lift + riseA + (riseB - riseA) * t;
              if (postTop <= 1.5) continue;
              const post = new T.BoxGeometry(2.2, postTop - 1.5, 2.2);
              post.translate(a + (c - a) * t, low + (high - low) * t + (postTop - 3.5) / 2, -(b + (d - b) * t));
              deckParts.push(post.toNonIndexed());
            }
            continue;
          }
          const nx = (-(d - b) / len) * 5.5, ny = ((c - a) / len) * 5.5;
          const at = (e, n) => [e, ground(e, n) + 0.95, -n];
          strip.push(...at(a + nx, b + ny), ...at(a - nx, b - ny), ...at(c + nx, d + ny),
            ...at(a - nx, b - ny), ...at(c - nx, d - ny), ...at(c + nx, d + ny));
        }
      }
    });
    ballast.setAttribute("position", new T.Float32BufferAttribute(strip, 3));
    ballast.computeVertexNormals();
    for (const g of [ballast, tunnelGeometry]) g.computeBoundingSphere();
    track.geometry.dispose();
    track.geometry = rails.finish();
    bed.geometry.dispose();
    bed.geometry = ballast;
    tunnels.geometry.dispose();
    tunnels.geometry = tunnelGeometry;
    deck.geometry.dispose();
    deck.geometry = deckParts.length ? mergeGeometries(deckParts) : new T.BufferGeometry();
    deck.visible = deckParts.length > 0;
  }
  layTrack();
  group.visible = false;
  scene.add(group);

  const m = new T.Matrix4(), q = new T.Quaternion(), turn = new T.Euler(), v = new T.Vector3(), sc = new T.Vector3();
  let count = 0, ghostCount = 0;

  function place(mesh, i, [e, n], yaw, y, size = [1, 1, 1], pitch = 0) {
    q.setFromEuler(turn.set(-pitch, yaw, 0, "YXZ"));
    m.compose(v.set(e, y, -n), q, sc.set(size[0], size[1], size[2]));
    mesh.setMatrixAt(i, m);
  }

  let vehicles = [], retrieved = 0, error = null;
  const drawn = new Map(), contacts = trainBodies();
  const feed = liveSession((next, failure) => {
    vehicles = next.map(v => ({...v, units: fleetCars(v, fleet)}));
    error = failure;
    if (error) drawn.clear();
    else retrieved = Date.now();
  });
  let last = performance.now(), pose = null;
  // Place every reported train near (x, y). Returns how many are in range.
  function update(x, y, target, colorFor, driver) {
    contacts.begin(driver);
    pose = null;
    const now = performance.now(), dt = driver?.dt ?? Math.min(1, (now - last) / 1000);
    last = now;
    count = ghostCount = 0;
    for (const k of kinds.values()) { k.n = k.g = 0; k.solid.userData.cars.length = k.ghost.userData.cars.length = 0; }
    let near = 0;
    const nowMs = Date.now();
    for (const vehicle of vehicles) {
      if (staleReport(vehicle, nowMs)) continue;
      if (Math.hypot(vehicle.at[0] - x, vehicle.at[1] - y) > RANGE) continue;
      const { units } = vehicle;
      const spec = units ? { ...CONSISTS[vehicle.route], units, cars: units.length } : CONSISTS[vehicle.route];
      const match = spec && matchTrack(vehicle, shapes);
      if (!match) continue;
      const shape = shapes[match.index];
      let shown = drawn.get(vehicle.id);
      if (!shown || shown.tripId !== vehicle.tripId || shown.index !== match.index || Math.abs(shown.d - match.d) > 1500)
        shown = { tripId: vehicle.tripId, index: match.index, d: match.d };
      shown.d += Math.sign(match.d - shown.d) * Math.min(Math.abs(match.d - shown.d), 90 * dt);
      drawn.set(vehicle.id, shown);
      const cars = carsAt(shape.line, shape.cum, shown.d, spec), final = spec.cars + (spec.lead ? 1 : 0) - 1;
      const tracking = riding(target, vehicle) && vehicle.measured <= nowMs + 30000;
      const color = colorFor?.(vehicle);
      cars.forEach((car, i) => {
        const underground = undergroundAt(match.index, car.mid);
        if (underground == null) return;
        const variant = car.lead ? "loco" : final === 0 ? "single" : i === 0 ? "head" : i === final ? "tail" : "car";
        if (underground && !xray) return;
        const close = Math.hypot(car.center[0] - x, car.center[1] - y) < 610;
        const k = kind(vehicle.route, variant, close, units?.[i]), info = { vehicle, label: units?.[i]?.label, route: vehicle.route, car: i, of: final + 1, lead: car.lead };
        if (underground) {
          const z = depthAt(match.index, car.mid);
          if (!xray || z == null || k.g >= PER || ghostCount >= MAX) return;
          const street = ground(...car.center);
          setDelayColor(k.ghost, k.g, color);
          if (tracking && !i) pose = { at: car.center, heading: car.heading, lift: street - z, depth: z };
          place(stems, ghostCount++, car.center, yawFor(car.heading), street - z / 2 + 0.5, [0.7, z, 0.7]);
          place(k.ghost, k.g++, car.center, yawFor(car.heading), street - z);
          k.ghost.userData.cars.push({ ...info, depth: z });
          return;
        }
        if (k.n >= PER) return;
        const hinge = k.ends.length ? tramPose(shape.line, shape.cum, car) : null;
        const center = hinge?.pivot || car.center;
        const lift = heightAt(match.index, car.mid), road = onRoad(terrain, center, car.heading, car.length);
        const span = car.length * .35;
        const rise = heightAt(match.index, car.mid + span) - heightAt(match.index, car.mid - span);
        const pitch = road.pitch + (lift > 1 ? Math.atan2(rise, span * 2) : 0);
        if (close) fleetNumber(k.solid, k.n, info.label);
        const level = road.y + runningSurface(lift);
        if (tracking && !i) pose = { at: center, heading: car.heading, lift: level };
        setDelayColor(k.solid, k.n, color);
        if (hinge) k.ends.forEach((mesh, j) => {
          fleetNumber(mesh, k.n, info.label);
          setDelayColor(mesh, k.n, color);
          place(mesh, k.n, center, yawFor(hinge.headings[j]), level, undefined, pitch);
        });
        place(k.solid, k.n++, center, yawFor(car.heading), level, undefined, pitch);
        if (driver && close) {
          // Use the displayed height, including the Longfellow deck. At a
          // tram bend each half has its own heading around the same pivot.
          const key = [vehicle.id, vehicle.tripId, match.index, i, info.label].join("/");
          const height = spec.width * 1.15 * (car.lead ? spec.lead.tall : spec.tall);
          if (hinge) hinge.headings.forEach((heading, j) => {
            const d = (j ? -1 : 1) * car.length / 4, along = d * Math.cos(pitch);
            contacts.add(key + "/" + j, center[0] + along * Math.sin(heading), center[1] + along * Math.cos(heading),
              level + d * Math.sin(pitch), heading, pitch, car.length / 2, spec.width, height);
          });
          else contacts.add(key, ...center, level, car.heading, pitch, car.length, spec.width, height);
        }
        k.solid.userData.cars.push(lift > 1 ? { ...info, height: lift } : info);
        count++;
      });
      near++;
    }
    for (const k of kinds.values()) {
      for (const end of k.ends) {
        end.count = k.n;
        end.boundingSphere = null;
        end.instanceMatrix.needsUpdate = true;
      }
      k.solid.count = k.n;
      k.ghost.count = k.g;
      // Three.js caches the raycast bounds, but each update can move or replace every car.
      k.solid.boundingSphere = k.ghost.boundingSphere = null;
      k.solid.instanceMatrix.needsUpdate = k.ghost.instanceMatrix.needsUpdate = true;
    }
    stems.count = ghostCount;
    stems.instanceMatrix.needsUpdate = true;
    return near;
  }

  // The car under a ray, for hover and click: { trip, route, car, of, lead, depth? }.
  function pick(raycaster) {
    const meshes = [...kinds.values()].flatMap(k => xray ? [k.solid, ...k.ends, k.ghost] : [k.solid, ...k.ends]).filter(mesh => mesh.count);
    const hit = raycaster.intersectObjects(meshes, false)[0];
    return hit ? hit.object.userData.cars[hit.instanceId] || null : null;
  }

  return {
    group, update, pick, data, fleet, depth: depthData, layTrack,
    get pose() { return pose; },
    get bodies() { return contacts.bodies; },
    get retrieved() { return retrieved; },
    get error() { return error; },
    set visible(on) {
      if (group.visible === on) return;
      group.visible = on;
      if (on) feed.start();
      else {
        feed.stop();
        vehicles = [];
        // Drop every rendered slot so reopening cannot briefly show or pick
        // the previous trip before the first poll of the new session.
        update(0, 0);
        retrieved = 0;
        error = null;
        drawn.clear();
      }
    },
    get visible() { return group.visible; },
    set xray(on) { xray = on; tunnels.visible = earth.visible = on; },
    get xray() { return xray; },
    get count() { return count + ghostCount; },
  };
}
