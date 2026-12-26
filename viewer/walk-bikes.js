// Bike share stations in the street view, from the same live feed as the parcel map (viewer/bikes.js).
//
// What is reported: one point per station, its number of docks, and how many bikes are in them.
// What is assumed, because the feed does not say:
// - Direction. The row of docks runs along the nearest City street, with bikes on the side away from
//   it. A row reported in the roadway stands against the nearest curb, clear of side streets.
//   Slide or turn to clear obstacles. If the row cannot fit, only the station badge is shown.
// - Which docks are full. Bikes fill the row from the pillar end, bikes out of service last, in grey.
// - Shape. One plain dock, pillar and bike for every station, DOCK_FT apart, with no logo.
// A station that has not reported for an hour is drawn without bikes and with a "?" on its badge.
import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { bikeFeed, reporting, SILENT_MS } from "./bikes.js";

export const DOCK_FT = 2.5;
const RANGE = 900, MOVED_FT = 60, ROW_DEPTH_FT = 6, STREET_FT = 400, ROAD_FT = 60, BADGE_FT = 3.4, BADGE_Y = 10.5;
const PILLAR_FT = 3, CLEARANCE = 0.2; // includes the rear tire overhang
const BLUE = "#1769aa", STEEL = "#8d9698", DARK = "#23282b", GREY = "#8b8f90";

// All City polygon rings use east/north tenths of a foot. A row overlaps a
// polygon if its center is inside, or any edge intersects the rectangle. This
// also catches narrow crossings and obstacles wholly between two dock samples.
function inside(rings, x, y) {
  let odd = false;
  for (const r of rings)
    for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2)
      if (r[i + 1] > y !== r[j + 1] > y && x < ((r[j] - r[i]) * (y - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) odd = !odd;
  return odd;
}

function crosses(rings, x, y, u, v, w, h) {
  for (const r of rings) {
    let dx = r.at(-2) / 10 - x, dy = r.at(-1) / 10 - y;
    let a = dx * u[0] + dy * u[1], b = dx * v[0] + dy * v[1];
    for (let i = 0; i < r.length; i += 2) {
      dx = r[i] / 10 - x;
      dy = r[i + 1] / 10 - y;
      const c = dx * u[0] + dy * u[1], d = dx * v[0] + dy * v[1];
      // Separating axes: each local axis and the edge normal.
      if (Math.min(a, c) <= w && Math.max(a, c) >= -w && Math.min(b, d) <= h && Math.max(b, d) >= -h &&
          Math.abs(a * d - b * c) <= w * Math.abs(d - b) + h * Math.abs(c - a)) return true;
      a = c;
      b = d;
    }
  }
  return false;
}

export function buildingObstacles(buildings) {
  return roadway(buildings.flatMap(b => ["BLDG", "OUTBLDG", "MOBILE"].includes(b[2]) ? b[3] : []));
}

export function roadway(polygons, cell = 200) {
  const grid = new Map();
  for (const rings of polygons) {
    let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
    for (let i = 0; i < rings[0].length; i += 2) {
      x0 = Math.min(x0, rings[0][i] / 10);
      x1 = Math.max(x1, rings[0][i] / 10);
      y0 = Math.min(y0, rings[0][i + 1] / 10);
      y1 = Math.max(y1, rings[0][i + 1] / 10);
    }
    const item = { rings, x0, y0, x1, y1 };
    for (let i = Math.floor(x0 / cell); i <= x1 / cell; i++)
      for (let j = Math.floor(y0 / cell); j <= y1 / cell; j++) {
        const key = i + "," + j;
        if (!grid.has(key)) grid.set(key, []);
        grid.get(key).push(item);
      }
  }
  const contains = (x, y) => (grid.get(Math.floor(x / cell) + "," + Math.floor(y / cell)) || []).some(p =>
    x >= p.x0 && y >= p.y0 && x <= p.x1 && y <= p.y1 && inside(p.rings, x * 10, y * 10));
  contains.overlaps = (x, y, u, v, w, h) => {
    const dx = Math.abs(u[0]) * w + Math.abs(v[0]) * h, dy = Math.abs(u[1]) * w + Math.abs(v[1]) * h;
    if (contains(x, y)) return true;
    for (let i = Math.floor((x - dx) / cell); i <= (x + dx) / cell; i++)
      for (let j = Math.floor((y - dy) / cell); j <= (y + dy) / cell; j++)
        for (const p of grid.get(i + "," + j) || [])
          if (x + dx >= p.x0 && y + dy >= p.y0 && x - dx <= p.x1 && y - dy <= p.y1 &&
              crosses(p.rings, x, y, u, v, w, h)) return true;
    return false;
  };
  return contains;
}

function overlaps(obstacle, [east, north], u, v, docks) {
  if (!obstacle) return false;
  // The pillar extends the row at the negative end of the along-street axis.
  const x = east - u[0] * PILLAR_FT / 2, y = north - u[1] * PILLAR_FT / 2;
  const w = (docks * DOCK_FT + PILLAR_FT) / 2 + CLEARANCE, h = ROW_DEPTH_FT / 2 + CLEARANCE;
  if (obstacle.overlaps) return obstacle.overlaps(x, y, u, v, w, h);
  // Plain point predicates are supported for callers without polygon data.
  const n = Math.ceil(2 * w), m = Math.ceil(2 * h);
  for (let i = 0; i <= n; i++)
    for (let j = 0; j <= m; j++) {
      const a = w * (2 * i / n - 1), b = h * (2 * j / m - 1);
      if (obstacle(x + a * u[0] + b * v[0], y + a * u[1] + b * v[1])) return true;
    }
  return false;
}

// Keep the bikes on the side facing away from the street. Null means there
// is no safe modeled row. Use a marker near the reported point instead.
export function placeRow(nav, at, docks, blocked, road) {
  if (!Number.isInteger(docks) || docks <= 0 || docks > 256) return null;
  const street = nav.nearest(at[0], at[1], { maxDist: STREET_FT });
  let along = [0, 1], side = [1, 0], center = at;
  if (street) {
    const s = nav.sample(street);
    if (s.dx || s.dy) {
      const sign = (at[0] - s.x) * s.dy - (at[1] - s.y) * s.dx < 0 ? -1 : 1;
      along = [s.dx * sign, s.dy * sign];
      side = [along[1], -along[0]];
      // Find the nearest curb with room for both sides of the row.
      if (road) search: for (let out = 0; out <= ROAD_FT; out++)
        for (const way of [1, -1]) {
          const x = at[0] + side[0] * out * way, y = at[1] + side[1] * out * way;
          const edge = ROW_DEPTH_FT / 2 + CLEARANCE;
          if (road(x, y) || road(x + side[0] * edge, y + side[1] * edge) ||
              road(x - side[0] * edge, y - side[1] * edge)) continue;
          center = [x, y];
          if (way < 0) {
            along = along.map(v => -v);
            side = side.map(v => -v);
          }
          break search;
        }
    }
  }
  let best = null;
  for (const turned of [false, true]) {
    const [u, v] = turned ? [side, [-along[0], -along[1]]] : [along, side];
    for (const slide of [0, 6, -6, 12, -12, 20, -20, 30, -30, 45, -45])
      for (const back of [0, 1, 2, 4, 6]) {
        const score = Math.abs(slide) + 2 * back + (turned ? 25 : 0);
        if (best && score >= best.score) break;
        const c = [center[0] + u[0] * slide + v[0] * back, center[1] + u[1] * slide + v[1] * back];
        if (Math.hypot(c[0] - at[0], c[1] - at[1]) > ROAD_FT ||
            overlaps(road, c, u, v, docks) || overlaps(blocked, c, u, v, docks)) continue;
        best = { at: c, heading: Math.atan2(u[0], u[1]), score, hits: 0 };
      }
  }
  return best;
}

// Geometry in feet. A row runs along local x; bikes sit toward local +z.
function builder() {
  const parts = [], color = new T.Color();
  const add = (geometry, hex, matrix) => {
    if (matrix) geometry.applyMatrix4(matrix);
    const n = geometry.attributes.position.count, c = new Float32Array(n * 3);
    color.set(hex);
    for (let i = 0; i < n; i++) c.set([color.r, color.g, color.b], i * 3);
    geometry.setAttribute("color", new T.BufferAttribute(c, 3));
    parts.push(geometry);
  };
  const up = new T.Vector3(0, 1, 0);
  return {
    add,
    box: (x, y, z, w, h, d, hex) => add(new T.BoxGeometry(w, h, d).translate(x, y, z), hex),
    rod(a, b, width, hex) {
      const p = new T.Vector3(...a), q = new T.Vector3(...b), way = q.clone().sub(p), length = way.length();
      add(new T.CylinderGeometry(width / 2, width / 2, length, 5, 1, true), hex, new T.Matrix4().compose(
        p.lerp(q, 0.5), new T.Quaternion().setFromUnitVectors(up, way.normalize()), new T.Vector3(1, 1, 1)));
    },
    done: () => mergeGeometries(parts),
  };
}
export function dockGeometry() {
  const g = builder();
  g.box(0, 0.3, 0, DOCK_FT, 0.6, ROW_DEPTH_FT, "#6f777a");   // plate, thick enough to clear a sidewalk
  g.box(0, 1.75, -2.5, 0.62, 2.3, 0.75, STEEL);
  g.box(0, 2.95, -2.5, 0.66, 0.14, 0.8, DARK);
  return g.done();
}
export function pillarGeometry() {
  const g = builder();
  g.box(0, 0.3, 0, PILLAR_FT, 0.6, ROW_DEPTH_FT, "#6f777a");
  g.box(0, 4.2, -1, 2.1, 7.2, 0.6, BLUE);
  g.box(0, 5, -0.68, 1.5, 1.9, 0.06, DARK);
  return g.done();
}
// Step-through bike, front wheel in the dock.
export function bikeGeometry(paint) {
  const g = builder(), y = 0.6, R = 1.06, front = -1.45, back = 2.05;
  for (const z of [front, back]) {
    g.add(new T.TorusGeometry(R - 0.09, 0.09, 4, 14).rotateY(Math.PI / 2).translate(0, y + R, z), DARK);
    g.rod([-0.12, y + R, z], [0.12, y + R, z], 0.22, STEEL);
  }
  const crank = [0, y + 0.95, 0.55], seat = [0, y + 2.75, 0.95], head = [0, y + 2.6, -0.95];
  g.rod(head, [0, y + 1.3, -0.35], 0.24, paint);
  g.rod([0, y + 1.3, -0.35], crank, 0.24, paint);
  g.rod(crank, seat, 0.16, paint);
  g.rod(crank, [0, y + R, back], 0.12, paint);
  g.rod([0, y + 1.9, 0.76], [0, y + R, back], 0.1, paint);
  g.rod([0, y + 3.45, -0.72], [0, y + R, front], 0.13, paint);
  g.box(0, y + 2.85, 1, 0.5, 0.18, 0.85, DARK);
  g.rod([-0.95, y + 3.5, -0.6], [0.95, y + 3.5, -0.6], 0.1, DARK);
  g.box(0, y + 2.95, -1.35, 1.15, 0.65, 0.75, DARK);          // basket
  g.box(0, y + 1.95, back + 0.25, 0.14, 0.75, 1.5, paint);    // rear guard
  return g.done();
}

export const badgeText = (s, now) => (reporting(s, now) ? String(s.bikes) : "?");
// Bikes to draw in a row: available, then out of service, never more than its docks.
export function docked(s, now) {
  const docks = Math.max(s.capacity, 1);
  if (!reporting(s, now)) return { docks, ready: 0, broken: 0 };
  const ready = Math.min(s.bikes, docks);
  return { docks, ready, broken: Math.min(s.broken, docks - ready) };
}

// Some reported points fall inside a building. Prefer a badge just outside
// that footprint, keeping the same maximum displacement as a full row.
function markerPoint([x, y], blocked, road) {
  for (let radius = 0; radius <= ROAD_FT; radius += 2)
    for (let i = 0; i < (radius ? 32 : 1); i++) {
      const a = i * Math.PI / 16, e = x + Math.cos(a) * radius, n = y + Math.sin(a) * radius;
      if (road?.(e, n) || blocked?.(e, n)) continue;
      if (!blocked?.overlaps?.(e, n, [1, 0], [0, 1], 2, 2)) return [e, n];
    }
  return [x, y];
}

// A row can be longer than a terrain cell. Fit each dock plate to the local
// grade, keeping the posts upright. Its bike and pick volume use the same matrix.
function dockFrame(row, along, width, terrain) {
  const dx = Math.sin(row.heading), dy = Math.cos(row.heading);
  const x = row.at[0] + along * dx, y = row.at[1] + along * dy;
  const height = (u, v) => terrain.elevationAt(x + dx * u + dy * v, y + dy * u - dx * v);
  const m = new T.Matrix4().makeRotationY(Math.PI / 2 - row.heading);
  if (!terrain?.enabled) return m.setPosition(x, 0, -y);
  m.elements[1] = (height(width / 2, 0) - height(-width / 2, 0)) / width;
  m.elements[9] = (height(0, ROW_DEPTH_FT / 2) - height(0, -ROW_DEPTH_FT / 2)) / ROW_DEPTH_FT;
  return m.setPosition(x, height(0, 0), -y);
}

export function walkBikes(scene, nav, blocked, road, terrain) {
  const group = new T.Group();
  group.name = "Bike share stations";
  const material = new T.MeshLambertMaterial({ vertexColors: true });
  const kinds = { docks: dockGeometry(), pillars: pillarGeometry(), ready: bikeGeometry(BLUE), broken: bikeGeometry(GREY) };
  const meshes = {};
  group.visible = false;
  scene.add(group);

  // An instanced mesh that is replaced by a larger one when a block needs more of its kind.
  function fill(kind, matrices) {
    let mesh = meshes[kind];
    if (!mesh || mesh.instanceMatrix.count < matrices.length) {
      if (mesh) {
        group.remove(mesh);
        mesh.dispose();
      }
      mesh = meshes[kind] = new T.InstancedMesh(kinds[kind], material, Math.max(32, Math.ceil(matrices.length * 1.5)));
      mesh.frustumCulled = false;
      group.add(mesh);
    }
    matrices.forEach((m, i) => mesh.setMatrixAt(i, m));
    mesh.count = matrices.length;
    mesh.instanceMatrix.needsUpdate = true;
  }

  const badgeMaterials = new Map(), badges = [];
  function badgeMaterial(text) {
    if (!badgeMaterials.has(text)) {
      const c = document.createElement("canvas"), g = c.getContext("2d");
      c.width = 128;
      c.height = 64;
      g.fillStyle = text === "?" ? "#6d7577" : BLUE;
      g.strokeStyle = "#fffefa";
      g.lineWidth = 5;
      g.beginPath();
      g.roundRect(4, 4, 120, 56, 28);
      g.fill();
      g.stroke();
      g.strokeStyle = g.fillStyle = "#fffefa";
      g.lineWidth = 3.5;
      g.lineJoin = "round";
      for (const x of [27, 53]) {      // a bicycle beside the count
        g.beginPath();
        g.arc(x, 39, 8.5, 0, 2 * Math.PI);
        g.stroke();
      }
      g.beginPath();
      for (const [i, [x, y]] of [[27, 39], [34, 25], [48, 25], [39, 39], [27, 39]].entries()) i ? g.lineTo(x, y) : g.moveTo(x, y);
      g.moveTo(53, 39);
      g.lineTo(46, 18);
      g.lineTo(52, 18);
      g.moveTo(39, 39);
      g.lineTo(32, 20);
      g.moveTo(28, 20);
      g.lineTo(37, 20);
      g.stroke();
      g.font = "800 38px system-ui, sans-serif";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(text, 91, 34);
      const map = new T.CanvasTexture(c);
      map.colorSpace = T.SRGBColorSpace;
      map.anisotropy = 4;
      badgeMaterials.set(text, new T.SpriteMaterial({ map, fog: false }));
    }
    return badgeMaterials.get(text);
  }

  let stations = [], error = null, drawnAt = null, shown = [];
  const rows = new Map();   // a row keeps its place while its point and docks stay the same
  const feed = bikeFeed((next, failure) => {
    stations = next;
    error = failure;
    drawnAt = null;
  });
  function rowFor(s) {
    const key = s.at.join() + ":" + s.capacity, old = rows.get(s.id);
    if (old?.key === key) return old.row;
    const row = placeRow(nav, s.at, s.capacity, blocked, road) ??
      { at: markerPoint(s.at, blocked, road), marker: true };
    rows.set(s.id, { key, row });
    return row;
  }

  const box = (w, h) => new T.Box3(new T.Vector3(-w / 2, 0, -ROW_DEPTH_FT / 2),
    new T.Vector3(w / 2, h, ROW_DEPTH_FT / 2));
  const pillarBox = box(PILLAR_FT, 7.8), fullBox = box(DOCK_FT, 4.3), emptyBox = box(DOCK_FT, 3.02);
  let hills, nextExpiry = Infinity;
  // Redraw for movement, terrain changes, incoming reports and expiring counts.
  function update(x, y) {
    const now = Date.now();
    if (drawnAt && hills === terrain?.enabled && now < nextExpiry &&
        Math.hypot(drawnAt[0] - x, drawnAt[1] - y) < MOVED_FT) return false;
    hills = terrain?.enabled;
    nextExpiry = Infinity;
    drawnAt = [x, y];
    const lists = { docks: [], pillars: [], ready: [], broken: [] };
    shown = [];
    for (const s of stations) {
      if (Math.hypot(s.at[0] - x, s.at[1] - y) > RANGE) continue;
      if (reporting(s, now)) nextExpiry = Math.min(nextExpiry, s.measured + SILENT_MS + 1);
      const row = rowFor(s), boxes = [];
      const badge = badges[shown.length] ??= new T.Sprite();
      if (!badge.parent) group.add(badge);
      badge.scale.set(BADGE_FT * 2, BADGE_FT, 1);
      badge.material = badgeMaterial(badgeText(s, now));
      badge.visible = true;
      if (row.marker) {
        const base = hills ? terrain.elevationAt(...row.at) : 0;
        badge.position.set(row.at[0], base + BADGE_Y, -row.at[1]);
      } else {
        const { docks, ready, broken } = docked(s, now), start = -docks * DOCK_FT / 2;
        const pillar = dockFrame(row, start - PILLAR_FT / 2, PILLAR_FT, terrain);
        lists.pillars.push(pillar);
        boxes.push({ frame: pillar, inverse: pillar.clone().invert(), box: pillarBox });
        badge.position.set(0, BADGE_Y, -1).applyMatrix4(pillar);
        for (let i = 0; i < docks; i++) {
          const frame = dockFrame(row, start + (i + .5) * DOCK_FT, DOCK_FT, terrain);
          lists.docks.push(frame);
          if (i < ready) lists.ready.push(frame);
          else if (i < ready + broken) lists.broken.push(frame);
          boxes.push({ frame, inverse: frame.clone().invert(), box: i < ready + broken ? fullBox : emptyBox });
        }
      }
      badge.updateMatrixWorld();
      const distance = Math.round(Math.hypot(row.at[0] - s.at[0], row.at[1] - s.at[1]));
      const placement = row.marker ? "Station marker" : "Illustrated docks";
      shown.push({ station: { ...s, placement: distance ? placement + " · " + distance + " ft from reported point" : placement },
        badge, boxes });
    }
    for (const [kind, matrices] of Object.entries(lists)) fill(kind, matrices);
    for (let i = shown.length; i < badges.length; i++) badges[i].visible = false;
    return true;
  }

  // The station under a ray and its world-space distance, for hover and click.
  function pick(raycaster) {
    let best = null;
    const ray = new T.Ray(), point = new T.Vector3();
    for (const { station, badge, boxes } of shown) {
      const hit = raycaster.camera && raycaster.intersectObject(badge, false)[0];
      if (hit && (!best || hit.distance < best.distance)) best = { station, distance: hit.distance };
      for (const { frame, inverse, box } of boxes) {
        ray.copy(raycaster.ray).applyMatrix4(inverse);
        if (!ray.intersectBox(box, point)) continue;
        const distance = point.applyMatrix4(frame).distanceTo(raycaster.ray.origin);
        if (!best || distance < best.distance) best = { station, distance };
      }
    }
    return best;
  }

  return {
    group, update, pick,
    station(id) { return shown.find(item => item.station.id === id)?.station ?? null; },
    get error() { return error; },
    get count() { return shown.length; },
    get visible() { return group.visible; },
    set visible(on) {
      if (group.visible === on) return;
      group.visible = on;
      drawnAt = null;
      if (on) feed.start();
      else {
        feed.stop();
        stations = shown = [];
        error = null;
      }
    },
  };
}
