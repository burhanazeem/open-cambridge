// Upgraded Walk mini-map (4-point compass, zoom, decluttered street labels)
// and expandable full-Cambridge interactive map with pan, zoom and click-to-teleport.
// Pure Canvas 2D over Walk's offline street, water, transit and place geometry.

export const MINI_SIZE = 344;
export const MINI_CENTER = MINI_SIZE / 2;
export const MINI_ZOOMS = [0.78, 0.49, 0.26, 0.13]; // pixels per foot on the 344px canvas
export const DEFAULT_MINI_ZOOM_INDEX = 1; // 0.49 px/ft matches Walk's original scale

// Four cardinal compass marks inset around the circular mini-map rim.
export const COMPASS_MARKS = [
  { label: "N", x: MINI_CENTER, y: 31, primary: true },
  { label: "E", x: MINI_SIZE - 26, y: MINI_CENTER + 8, primary: false },
  { label: "S", x: MINI_CENTER, y: MINI_SIZE - 17, primary: false },
  { label: "W", x: 26, y: MINI_CENTER + 8, primary: false },
];

// Recognizable Cambridge neighborhood centers (Walk feet) placed accurately and clear of T badges.
export const NEIGHBORHOODS = [
  { name: "Harvard Sq", x: -1600, y: -2050 },
  { name: "Central Sq", x: 1650, y: -5100 },
  { name: "Kendall / MIT", x: 5600, y: -6150 },
  { name: "Porter Sq", x: -3050, y: 3850 },
  { name: "Inman Sq", x: 3500, y: -1450 },
  { name: "East Cambridge", x: 7850, y: -2550 },
  { name: "Alewife", x: -8550, y: 5550 },
  { name: "Fresh Pond", x: -9150, y: 2150 },
  { name: "West Cambridge", x: -5700, y: -600 },
  { name: "Riverside", x: 250, y: -4000 },
  { name: "North Cambridge", x: -4900, y: 5150 },
  { name: "Cambridgeport", x: 2200, y: -6900 },
];

const CAMBRIDGE_STATIONS = new Set([
  "place-alfcl",
  "place-portr",
  "place-harsq",
  "place-cntsq",
  "place-knncl",
  "place-lech",
]);

const GREEN_LINE_STATIONS = new Set(["place-lech"]);

export const FULL_MIN_SCALE = 0.008; // px/ft (allows all of Cambridge to fit cleanly on 300px+ phones)
export const FULL_MAX_SCALE = 1.1; // px/ft (close-up street detail)
const ARTERIAL_LENGTH = 4200; // ft combined street length for primary road styling
const DRAG_THRESHOLD = 6; // CSS px before pointer movement counts as a pan instead of a click

export function clamp(v, lo, hi) {
  return Math.min(hi, Math.max(lo, v));
}

export function stepMiniZoom(index, delta) {
  if (!delta) return index;
  // delta > 0 zooms in (toward lower index / higher px-per-ft); delta < 0 zooms out.
  return clamp(index - Math.sign(delta), 0, MINI_ZOOMS.length - 1);
}

// Trackpad-safe wheel step accumulator: ignores zero-delta (horizontal swipes) and
// requires a threshold before moving one discrete mini-map zoom stop.
export function accumulateWheelStep(acc, deltaY, threshold = 60) {
  if (!deltaY || !Number.isFinite(deltaY)) return { acc, step: 0 };
  // Reset accumulator if scroll direction reverses.
  const next = acc && Math.sign(acc) !== Math.sign(deltaY) ? deltaY : acc + deltaY;
  if (Math.abs(next) < threshold) return { acc: next, step: 0 };
  return { acc: 0, step: next < 0 ? 1 : -1 };
}

export function worldToMini(wx, wy, centerX, centerY, k) {
  return [MINI_CENTER + k * (wx - centerX), MINI_CENTER - k * (wy - centerY)];
}

export function miniToWorld(clientX, clientY, rect, centerX, centerY, k) {
  const u = (clientX - rect.left) / rect.width - 0.5;
  const v = (clientY - rect.top) / rect.height - 0.5;
  return {
    x: centerX + (u * MINI_SIZE) / k,
    y: centerY - (v * MINI_SIZE) / k,
  };
}

export function worldToCanvas(wx, wy, view, width, height) {
  return [
    width / 2 + (wx - view.x) * view.k,
    height / 2 - (wy - view.y) * view.k,
  ];
}

export function canvasToWorld(px, py, view, width, height) {
  return {
    x: view.x + (px - width / 2) / view.k,
    y: view.y - (py - height / 2) / view.k,
  };
}

export function zoomAtPoint(view, width, height, px, py, factor, bounds) {
  const before = canvasToWorld(px, py, view, width, height);
  const k = clamp(view.k * factor, FULL_MIN_SCALE, FULL_MAX_SCALE);
  const next = {
    x: before.x - (px - width / 2) / k,
    y: before.y + (py - height / 2) / k,
    k,
  };
  return clampView(next, bounds);
}

// Zoom and pan simultaneously for two-finger touch pinch gestures.
export function pinchTransform(viewStart, width, height, startMidX, startMidY, curMidX, curMidY, ratio, bounds) {
  const anchor = canvasToWorld(startMidX, startMidY, viewStart, width, height);
  const k = clamp(viewStart.k * ratio, FULL_MIN_SCALE, FULL_MAX_SCALE);
  return clampView({
    x: anchor.x - (curMidX - width / 2) / k,
    y: anchor.y + (curMidY - height / 2) / k,
    k,
  }, bounds);
}

export function clampView(view, bounds) {
  if (!bounds) return view;
  const pad = 1600;
  return {
    x: clamp(view.x, bounds.minX - pad, bounds.maxX + pad),
    y: clamp(view.y, bounds.minY - pad, bounds.maxY + pad),
    k: clamp(view.k, FULL_MIN_SCALE, FULL_MAX_SCALE),
  };
}

export function fitBounds(bounds, width, height, pad = 28) {
  const spanX = Math.max(1, bounds.maxX - bounds.minX);
  const spanY = Math.max(1, bounds.maxY - bounds.minY);
  const usableW = Math.max(120, width - pad * 2);
  const usableH = Math.max(120, height - pad * 2);
  return {
    x: (bounds.minX + bounds.maxX) / 2,
    y: (bounds.minY + bounds.maxY) / 2,
    k: clamp(Math.min(usableW / spanX, usableH / spanY), FULL_MIN_SCALE, FULL_MAX_SCALE),
  };
}

export function shortStreetName(name) {
  if (!name) return "";
  return name
    .replace(/^Massachusetts Ave\b/, "Mass Ave")
    .replace(/^Mount Auburn St\b/, "Mt Auburn St")
    .replace(/^Alewife Brook Pkwy\b/, "Alewife Brook")
    .replace(/\bAvenue\b/g, "Ave")
    .replace(/\bStreet\b/g, "St")
    .replace(/\bDrive\b/g, "Dr")
    .replace(/\bParkway\b/g, "Pkwy")
    .replace(/\bSquare\b/g, "Sq");
}

export function cardinalDirection(dx, dy) {
  if (Math.hypot(dx, dy) < 1) return "";
  const angle = ((Math.atan2(dx, dy) * 180) / Math.PI + 360) % 360;
  const dirs = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  return dirs[Math.round(angle / 45) % 8];
}

export function formatDistance(feet) {
  if (!Number.isFinite(feet) || feet < 5) return "here";
  if (feet >= 1320) return `${(feet / 5280).toFixed(1)} mi`;
  return `${Math.round(feet / 10) * 10} ft`;
}

// Normalize OC_SUBWAY_DOORS tuples ([id, name, [[x, y, ...], ...]]) into Cambridge T station pins.
export function buildStations(subwayDoors = []) {
  const out = [];
  for (const record of subwayDoors) {
    if (!Array.isArray(record) || record.length < 3) continue;
    const [id, name, entrances] = record;
    if (!CAMBRIDGE_STATIONS.has(id)) continue;
    if (!Array.isArray(entrances) || !entrances.length) continue;
    let sx = 0, sy = 0, n = 0;
    for (const ent of entrances) {
      if (Array.isArray(ent) && Number.isFinite(ent[0]) && Number.isFinite(ent[1])) {
        sx += ent[0];
        sy += ent[1];
        n++;
      }
    }
    if (!n) continue;
    out.push({
      id,
      name,
      x: sx / n,
      y: sy / n,
      line: GREEN_LINE_STATIONS.has(id) ? "green" : "red",
    });
  }
  return out;
}

// Choose the closest clickable pin (T station or featured place) within reach.
export function pickNearestPin(px, py, stationPins, placePins, stationReach = 16, placeReach = 14) {
  let best = null;
  let bestDist = Infinity;
  for (const { st, sx, sy } of stationPins) {
    const d = Math.hypot(sx - px, sy - py);
    if (d <= stationReach && d < bestDist) {
      bestDist = d;
      best = { kind: "station", ...st };
    }
  }
  for (const { site, px: sx, py: sy } of placePins) {
    const d = Math.hypot(sx - px, sy - py);
    if (d <= placeReach && d < bestDist) {
      bestDist = d;
      best = { kind: "place", id: site.id, title: site.title, x: site.origin[0], y: site.origin[1], site };
    }
  }
  return best;
}

// Find readable candidate label anchors along the visible portion of a street segment inside
// a mini-map circle. Samples points in the mid-ring (away from both the center arrow and rim)
// so even the street directly under the walker gets labeled cleanly ahead or behind them.
export function visibleSegmentAnchor(seg, cx, cy, reach) {
  const { coords } = seg;
  let best = null;
  let bestScore = -Infinity;
  const inner = reach * 0.34;
  const ideal = reach * 0.62;
  const outer = reach * 0.86;
  for (let i = 2; i < coords.length; i += 2) {
    const ax = coords[i - 2] / 10, ay = coords[i - 1] / 10;
    const bx = coords[i] / 10, by = coords[i + 1] / 10;
    const dx = bx - ax, dy = by - ay;
    const len = Math.hypot(dx, dy);
    if (len < 12) continue;
    const tCenter = ((cx - ax) * dx + (cy - ay) * dy) / (len * len);
    const stepT = Math.min(0.45, ideal / len);
    const samples = [
      clamp(tCenter, 0.12, 0.88),
      clamp(tCenter + stepT, 0.12, 0.88),
      clamp(tCenter - stepT, 0.12, 0.88),
    ];
    for (const t of samples) {
      const mx = ax + dx * t;
      const my = ay + dy * t;
      const dist = Math.hypot(mx - cx, my - cy);
      if (dist < inner || dist > outer) continue;
      const score = -Math.abs(dist - ideal) + Math.min(len, 180) * 0.15;
      if (score > bestScore) {
        bestScore = score;
        let angle = Math.atan2(-dy, dx);
        if (angle > Math.PI / 2) angle -= Math.PI;
        if (angle < -Math.PI / 2) angle += Math.PI;
        best = { x: mx, y: my, angle };
      }
    }
  }
  return best;
}

// Precompute city bounds, street hierarchy, and label anchor points once per session.
export function indexStreets(paths) {
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  const totals = new Map();
  const segments = [];

  for (const row of paths) {
    const name = row[0] || "";
    const coords = row[1];
    if (!coords || coords.length < 4) continue;
    let len = 0;
    let segMinX = Infinity, segMaxX = -Infinity, segMinY = Infinity, segMaxY = -Infinity;
    for (let i = 0; i < coords.length; i += 2) {
      const x = coords[i] / 10;
      const y = coords[i + 1] / 10;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
      if (x < segMinX) segMinX = x;
      if (x > segMaxX) segMaxX = x;
      if (y < segMinY) segMinY = y;
      if (y > segMaxY) segMaxY = y;
      if (i >= 2) len += Math.hypot(x - coords[i - 2] / 10, y - coords[i - 1] / 10);
    }
    if (name) totals.set(name, (totals.get(name) || 0) + len);
    segments.push({ name, shortName: shortStreetName(name), coords, len, box: [segMinX, segMinY, segMaxX, segMaxY] });
  }

  const anchors = [];
  for (const seg of segments) {
    const totalLen = totals.get(seg.name) || 0;
    seg.major = totalLen >= ARTERIAL_LENGTH;
    seg.totalLen = totalLen;
    if (!seg.name || seg.len < 95) continue;
    const { coords, len } = seg;
    let walked = 0;
    const half = len / 2;
    let mx = coords[0] / 10, my = coords[1] / 10, angle = 0;
    for (let i = 2; i < coords.length; i += 2) {
      const ax = coords[i - 2] / 10, ay = coords[i - 1] / 10;
      const bx = coords[i] / 10, by = coords[i + 1] / 10;
      const d = Math.hypot(bx - ax, by - ay);
      if (walked + d >= half && d > 0) {
        const t = (half - walked) / d;
        mx = ax + (bx - ax) * t;
        my = ay + (by - ay) * t;
        angle = Math.atan2(-(by - ay), bx - ax);
        if (angle > Math.PI / 2) angle -= Math.PI;
        if (angle < -Math.PI / 2) angle += Math.PI;
        break;
      }
      walked += d;
    }
    anchors.push({
      name: seg.name,
      shortName: seg.shortName,
      x: mx,
      y: my,
      angle,
      len,
      totalLen,
      major: seg.major,
    });
  }

  const namedSegments = segments
    .filter((s) => s.name && s.len >= 40)
    .sort((a, b) => (b.major - a.major) || (b.totalLen - a.totalLen) || (b.len - a.len));
  anchors.sort((a, b) => (b.major - a.major) || (b.totalLen - a.totalLen) || (b.len - a.len));

  return {
    bounds: Number.isFinite(minX)
      ? { minX, maxX, minY, maxY }
      : { minX: -12000, maxX: 12000, minY: -9500, maxY: 9500 },
    segments,
    namedSegments,
    anchors,
  };
}

// Greedy non-overlapping label selector (using rotated bounding boxes) for mini-map and full-city map.
export function pickLabels(candidates, { maxLabels = 12, pad = 6, minSameNameDist = 140, blocked = [], blockedBoxes = [], clip = null } = {}) {
  const placed = [];
  const boxes = blockedBoxes.map((b) => ({ x: b.x, y: b.y, hw: b.hw, hh: b.hh }));
  const byName = new Map();

  for (const item of candidates) {
    if (placed.length >= maxLabels) break;
    const angle = item.angle || 0;
    const cos = Math.abs(Math.cos(angle));
    const sin = Math.abs(Math.sin(angle));
    const bw = item.width * cos + item.height * sin;
    const bh = item.width * sin + item.height * cos;
    const hw = bw / 2 + pad;
    const hh = bh / 2 + pad;
    if (clip) {
      if (clip.radius != null) {
        const edge = Math.hypot(item.x - clip.cx, item.y - clip.cy) + Math.min(Math.max(hw, hh), 36);
        if (edge > clip.radius) continue;
      } else {
        if (item.x - hw < clip.minX || item.x + hw > clip.maxX || item.y - hh < clip.minY || item.y + hh > clip.maxY) {
          continue;
        }
      }
    }
    const key = item.dedupeKey ?? item.text;
    const prev = byName.get(key);
    if (prev && prev.some((p) => Math.hypot(p.x - item.x, p.y - item.y) < minSameNameDist)) continue;

    let hit = false;
    const cCos = Math.cos(-angle), cSin = Math.sin(-angle);
    const lhw = item.width / 2 + pad;
    const lhh = item.height / 2 + pad;
    for (const circle of blocked) {
      // Test circle against the label's true oriented rectangle instead of an inflated AABB.
      const rx = circle.x - item.x, ry = circle.y - item.y;
      const lx = rx * cCos - ry * cSin;
      const ly = rx * cSin + ry * cCos;
      const dx = Math.max(0, Math.abs(lx) - lhw);
      const dy = Math.max(0, Math.abs(ly) - lhh);
      if (Math.hypot(dx, dy) < circle.r) {
        hit = true;
        break;
      }
    }
    if (hit) continue;

    for (const b of boxes) {
      if (Math.abs(item.x - b.x) < hw + b.hw && Math.abs(item.y - b.y) < hh + b.hh) {
        hit = true;
        break;
      }
    }
    if (hit) continue;

    placed.push(item);
    boxes.push({ x: item.x, y: item.y, hw, hh });
    if (!prev) byName.set(key, [item]);
    else prev.push(item);
  }
  return placed;
}

function buildWaterPath(water) {
  if (typeof Path2D === "undefined" || !Array.isArray(water)) return null;
  const path = new Path2D();
  for (const poly of water) {
    if (!Array.isArray(poly)) continue;
    for (const ring of poly) {
      if (!ring || ring.length < 6) continue;
      path.moveTo(ring[0], ring[1]);
      for (let i = 2; i < ring.length; i += 2) path.lineTo(ring[i], ring[i + 1]);
      path.closePath();
    }
  }
  return path;
}

function buildRoadPaths(segments) {
  if (typeof Path2D === "undefined") return { major: null, local: null };
  const major = new Path2D();
  const local = new Path2D();
  for (const seg of segments) {
    const target = seg.major ? major : local;
    const c = seg.coords;
    target.moveTo(c[0], c[1]);
    for (let i = 2; i < c.length; i += 2) target.lineTo(c[i], c[i + 1]);
  }
  return { major, local };
}

function drawCompassLabels(ctx, displayWidth = 155) {
  // Compensate canvas font size when the circle is smaller on phones so N/E/S/W stay legible.
  const boost = clamp(155 / Math.max(83, displayWidth), 1, 1.45);
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (const mark of COMPASS_MARKS) {
    const size = Math.round((mark.primary ? 24 : 20) * boost);
    ctx.font = `800 ${size}px system-ui`;
    ctx.lineWidth = Math.round(5.5 * boost);
    ctx.lineJoin = "round";
    ctx.strokeStyle = "rgba(249, 247, 238, 0.96)";
    const y = mark.label === "N" ? 24 : mark.label === "S" ? MINI_SIZE - 23 : MINI_CENTER;
    const x = mark.label === "W" ? 24 : mark.label === "E" ? MINI_SIZE - 24 : MINI_CENTER;
    ctx.strokeText(mark.label, x, y);
    ctx.fillStyle = mark.primary ? "#1f324d" : "#3a5458";
    ctx.fillText(mark.label, x, y);
  }
  ctx.restore();
}

function drawArrow(ctx, x, y, yaw, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(yaw);
  if (scale > 0.7) {
    const cone = ctx.createRadialGradient(0, 0, 2, 0, 0, 44 * scale);
    cone.addColorStop(0, "rgba(227, 85, 39, 0.30)");
    cone.addColorStop(1, "rgba(227, 85, 39, 0)");
    ctx.fillStyle = cone;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 44 * scale, -Math.PI / 2 - 0.52, -Math.PI / 2 + 0.52);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = "#e35527";
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 4.5 * scale;
  ctx.beginPath();
  ctx.moveTo(0, -20 * scale);
  ctx.lineTo(13.5 * scale, 13.5 * scale);
  ctx.lineTo(0, 8 * scale);
  ctx.lineTo(-13.5 * scale, 13.5 * scale);
  ctx.closePath();
  ctx.stroke();
  ctx.fill();
  ctx.restore();
}

// Create the controller shared by Walk's corner mini-map and full Cambridge modal.
export function createWalkMap({
  dialog,
  canvas,
  statusEl,
  zoomInBtn,
  zoomOutBtn,
  recenterBtn,
  fitBtn,
  closeBtn,
  miniZoomInBtn,
  miniZoomOutBtn,
  expandBtn,
  getStreets,
  getWater,
  getPlaces,
  getSubwayDoors,
  getPosition,
  getRoute,
  nearestStreet,
  onTeleport,
  onPlace,
  onOpen,
  onMiniRedraw,
}) {
  let miniZoomIndex = DEFAULT_MINI_ZOOM_INDEX;
  let indexed = null;
  let waterPath = null;
  let roadPaths = null;
  let stationList = null;

  // Full-map state
  let view = null;
  let hover = null;
  let pointers = new Map();
  let drag = null;
  let pinch = null;
  let resizeObserver = null;
  let fullWidth = 800;
  let fullHeight = 560;
  let hoverRaf = 0;
  let pendingHoverPt = null;

  function ensureData() {
    if (!indexed) {
      const paths = getStreets?.() || [];
      if (paths.length) {
        indexed = indexStreets(paths);
        roadPaths = buildRoadPaths(indexed.segments);
      } else {
        return {
          bounds: { minX: -12000, maxX: 12000, minY: -9500, maxY: 9500 },
          segments: [],
          namedSegments: [],
          anchors: [],
        };
      }
    }
    if (!waterPath) {
      const w = getWater?.();
      if (w?.length) waterPath = buildWaterPath(w);
    }
    if (!stationList) {
      stationList = buildStations(getSubwayDoors?.() || []);
    }
    return indexed;
  }

  function miniScale() {
    return MINI_ZOOMS[miniZoomIndex];
  }

  function syncMiniButtons() {
    if (miniZoomInBtn) miniZoomInBtn.disabled = miniZoomIndex <= 0;
    if (miniZoomOutBtn) miniZoomOutBtn.disabled = miniZoomIndex >= MINI_ZOOMS.length - 1;
  }

  function setMiniZoom(delta) {
    const next = stepMiniZoom(miniZoomIndex, delta);
    if (next === miniZoomIndex) return false;
    miniZoomIndex = next;
    syncMiniButtons();
    onMiniRedraw?.();
    return true;
  }

  function drawMini(ctx, s, { mapLots, mapShapes, mapRoads, selectedParcel, yaw, route, drawRoute, places, sites, junctionMark, displayWidth = 155 }) {
    const k = miniScale();
    const { anchors, namedSegments } = ensureData();
    const useWideLayer = k < 0.49;

    ctx.clearRect(0, 0, MINI_SIZE, MINI_SIZE);
    ctx.fillStyle = useWideLayer ? "#ebe7d8" : "#f9f7ee";
    ctx.fillRect(0, 0, MINI_SIZE, MINI_SIZE);

    ctx.save();
    ctx.translate(MINI_CENTER - k * s.x, MINI_CENTER + k * s.y);
    ctx.scale(k / 10, -k / 10);

    if (waterPath) {
      ctx.fillStyle = "#c7dee2";
      ctx.fill(waterPath, "evenodd");
      ctx.strokeStyle = "#8eb3bc";
      ctx.lineWidth = Math.max(18, 14 / k);
      ctx.stroke(waterPath);
    }

    if (!useWideLayer && mapLots) {
      ctx.strokeStyle = "#bccbbd";
      ctx.lineWidth = 10;
      for (const [p, path] of mapLots) {
        ctx.fillStyle = selectedParcel === p ? "#ffcf86" : "#dfe5d7";
        ctx.fill(path, "evenodd");
        ctx.stroke(path);
      }
      if (mapShapes) {
        ctx.fillStyle = "#9faeac";
        ctx.fill(mapShapes, "evenodd");
      }
    }

    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    if (useWideLayer && roadPaths?.local) {
      ctx.strokeStyle = "#adbdb3";
      ctx.lineWidth = Math.max(90, 42 / k);
      ctx.stroke(roadPaths.local);
      ctx.strokeStyle = "#fffef7";
      ctx.lineWidth = Math.max(58, 26 / k);
      ctx.stroke(roadPaths.local);
      ctx.strokeStyle = "#899e94";
      ctx.lineWidth = Math.max(165, 76 / k);
      ctx.stroke(roadPaths.major);
      ctx.strokeStyle = "#fffef7";
      ctx.lineWidth = Math.max(120, 52 / k);
      ctx.stroke(roadPaths.major);
    } else if (mapRoads) {
      ctx.strokeStyle = "#cfd8ce";
      ctx.lineWidth = 170;
      ctx.stroke(mapRoads);
      ctx.strokeStyle = "#fffef7";
      ctx.lineWidth = 148;
      ctx.stroke(mapRoads);
    }

    if (route && drawRoute) drawRoute(ctx, route.legs, Math.max(90, 56 / k));
    ctx.restore();

    const blocked = [
      { x: MINI_CENTER, y: MINI_CENTER, r: 24 },
      { x: MINI_CENTER, y: 24, r: 22 },
      { x: MINI_SIZE - 24, y: MINI_CENTER, r: 22 },
      { x: MINI_CENTER, y: MINI_SIZE - 23, r: 22 },
      { x: 24, y: MINI_CENTER, r: 22 },
    ];
    if (stationList?.length) {
      for (const st of stationList) {
        const [sx, sy] = worldToMini(st.x, st.y, s.x, s.y, k);
        if (Math.hypot(sx - MINI_CENTER, sy - MINI_CENTER) > 144) continue;
        ctx.fillStyle = st.line === "green" ? "#087651" : "#c8322b";
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(sx, sy, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#ffffff";
        ctx.font = "800 13px system-ui";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("T", sx, sy + 0.5);
        blocked.push({ x: sx, y: sy, r: 19 });
      }
    }

    let mark = junctionMark;
    for (const site of places || []) {
      const [px, py] = worldToMini(site.origin[0], site.origin[1], s.x, s.y, k);
      const dist = Math.hypot(px - MINI_CENTER, py - MINI_CENTER);
      if (dist < 28 || dist > 146) continue;
      if (mark && Math.hypot(px - mark[0], py - mark[1]) <= 24) mark = null;
      ctx.fillStyle = "#176e7b";
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(px, py, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      blocked.push({ x: px, y: py, r: 18 });
    }
    if (sites) {
      for (const { x: lx, y: ly } of sites) {
        const [px, py] = worldToMini(lx, ly, s.x, s.y, k);
        if (Math.hypot(px - MINI_CENTER, py - MINI_CENTER) > 146) continue;
        if (mark && Math.hypot(px - mark[0], py - mark[1]) <= 24) mark = null;
        ctx.fillStyle = "#176e7b";
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(px, py, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        blocked.push({ x: px, y: py, r: 16 });
      }
    }
    if (mark) {
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#263752";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(mark[0], mark[1], 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      blocked.push({ x: mark[0], y: mark[1], r: 14 });
    }

    // Decluttered street name labels sized cleanly for the actual displayed circle width.
    const boost = clamp(155 / Math.max(96, displayWidth), 1, 1.38);
    const fontPx = Math.round((k >= 0.4 ? 19 : 17) * boost);
    const reachFeet = 148 / k;
    ctx.save();
    ctx.font = `700 ${fontPx}px system-ui`;
    const candidates = [];

    // Feed every visible segment anchor (sorted major-first) into pickLabels so if one
    // segment's anchor hits a pin or the center arrow, another segment of the same street
    // still gets placed cleanly, while pickLabels deduplicates by street name.
    for (const seg of namedSegments) {
      if (useWideLayer && k < 0.2 && !seg.major) continue;
      const [minX, minY, maxX, maxY] = seg.box;
      if (maxX < s.x - reachFeet || minX > s.x + reachFeet || maxY < s.y - reachFeet || minY > s.y + reachFeet) continue;
      const hit = visibleSegmentAnchor(seg, s.x, s.y, reachFeet);
      if (!hit) continue;
      const [lx, ly] = worldToMini(hit.x, hit.y, s.x, s.y, k);
      candidates.push({
        text: seg.shortName,
        dedupeKey: seg.name,
        x: lx,
        y: ly,
        angle: hit.angle,
        width: ctx.measureText(seg.shortName).width,
        height: fontPx + 2,
      });
    }

    const compact = displayWidth < 135;
    const chosen = pickLabels(candidates, {
      maxLabels: compact ? 2 : 3,
      pad: 3,
      minSameNameDist: Infinity,
      blocked,
      clip: { cx: MINI_CENTER, cy: MINI_CENTER, radius: 150 },
    });
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const lbl of chosen) {
      ctx.save();
      ctx.translate(lbl.x, lbl.y);
      ctx.rotate(lbl.angle);
      ctx.lineWidth = Math.round(5 * boost);
      ctx.lineJoin = "round";
      ctx.strokeStyle = "rgba(249, 247, 238, 0.95)";
      ctx.strokeText(lbl.text, 0, 0);
      ctx.fillStyle = "#1f324d";
      ctx.fillText(lbl.text, 0, 0);
      ctx.restore();
    }
    ctx.restore();

    drawArrow(ctx, MINI_CENTER, MINI_CENTER, yaw, 1);
    drawCompassLabels(ctx, displayWidth);
  }

  // ---- Full interactive Cambridge map modal ----
  function isOpen() {
    return !!dialog?.open;
  }

  function isTouchLike() {
    if (fullWidth <= 640) return true;
    return typeof window !== "undefined" && !!window.matchMedia?.("(pointer: coarse)")?.matches;
  }

  function resizeFullCanvas() {
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    fullWidth = Math.round(rect.width);
    fullHeight = Math.round(rect.height);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.round(fullWidth * dpr);
    const targetH = Math.round(fullHeight * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
  }

  function updateStatus() {
    if (!statusEl) return;
    const me = getPosition?.();
    const verb = isTouchLike() ? "Tap" : "Click";
    if (hover?.kind === "station") {
      statusEl.textContent = `${verb} to jump to ${hover.name} Station`;
      return;
    }
    if (hover?.kind === "place") {
      statusEl.textContent = `${verb} to visit ${hover.title}`;
      return;
    }
    if (hover?.kind === "street") {
      const dist = me ? Math.hypot(hover.x - me.x, hover.y - me.y) : 0;
      const dir = me ? cardinalDirection(hover.x - me.x, hover.y - me.y) : "";
      const away = me ? ` · ${formatDistance(dist)}${dir ? " " + dir : ""}` : "";
      statusEl.textContent = `${verb} to move to ${hover.name || "this street"}${away}`;
      return;
    }
    statusEl.textContent = isTouchLike()
      ? "Tap a street or T stop to move there"
      : "Click any street, square, or T station to move there · Drag to pan · Scroll to zoom";
  }

  function currentPins() {
    const W = fullWidth, H = fullHeight;
    const stationPins = [];
    for (const st of stationList || []) {
      const [sx, sy] = worldToCanvas(st.x, st.y, view, W, H);
      if (sx < -20 || sx > W + 20 || sy < -20 || sy > H + 20) continue;
      stationPins.push({ st, sx, sy });
    }
    const placePins = [];
    for (const site of getPlaces?.() || []) {
      const [px, py] = worldToCanvas(site.origin[0], site.origin[1], view, W, H);
      if (px < -20 || px > W + 20 || py < -20 || py > H + 20) continue;
      // When zoomed out so a place dot would physically collide with a T badge (e.g. Central/Harvard),
      // offset the dot slightly northwest so both remain distinct and individually clickable.
      let dx = 0, dy = 0;
      for (const { sx, sy } of stationPins) {
        const dist = Math.hypot(px - sx, py - sy);
        if (dist < 17) {
          const ux = dist > 0.5 ? (px - sx) / dist : -0.7;
          const uy = dist > 0.5 ? (py - sy) / dist : -0.7;
          const push = 18 - dist;
          dx += ux * push;
          dy += uy * push;
        }
      }
      placePins.push({ site, px: px + dx, py: py + dy });
    }
    return { stationPins, placePins };
  }

  function drawFull() {
    if (!isOpen() || !canvas) return;
    resizeFullCanvas();
    const { bounds, anchors } = ensureData();
    if (!view) {
      const me = getPosition?.();
      view = me
        ? clampView({ x: me.x, y: me.y, k: 0.085 }, bounds)
        : fitBounds(bounds, fullWidth, fullHeight);
    }

    const ctx = canvas.getContext("2d");
    const dpr = canvas.width / Math.max(1, fullWidth);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const W = fullWidth, H = fullHeight;
    const k = view.k;

    ctx.fillStyle = "#f4f1e4";
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.translate(W / 2 - view.x * k, H / 2 + view.y * k);
    ctx.scale(k / 10, -k / 10);

    if (waterPath) {
      ctx.fillStyle = "#c7dee2";
      ctx.fill(waterPath, "evenodd");
      ctx.strokeStyle = "#9abbc2";
      ctx.lineWidth = Math.max(14, 12 / k);
      ctx.stroke(waterPath);
    }

    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    if (roadPaths?.local) {
      const localCasing = Math.max(22, 26 / k);
      const localFill = Math.max(14, 16 / k);
      if (k >= 0.032) {
        ctx.strokeStyle = "#d2dbd1";
        ctx.lineWidth = localCasing;
        ctx.stroke(roadPaths.local);
        ctx.strokeStyle = "#fffef7";
        ctx.lineWidth = localFill;
        ctx.stroke(roadPaths.local);
      } else {
        ctx.strokeStyle = "#dce3da";
        ctx.lineWidth = Math.max(18, 12 / k);
        ctx.stroke(roadPaths.local);
      }
    }

    if (roadPaths?.major) {
      ctx.strokeStyle = "#b9c7bc";
      ctx.lineWidth = Math.max(52, 54 / k);
      ctx.stroke(roadPaths.major);
      ctx.strokeStyle = "#fffef7";
      ctx.lineWidth = Math.max(36, 36 / k);
      ctx.stroke(roadPaths.major);
    }

    const activeRoute = getRoute?.();
    if (activeRoute?.legs) {
      ctx.beginPath();
      for (const { points } of activeRoute.legs) {
        points.forEach(([rx, ry], i) => ctx[i ? "lineTo" : "moveTo"](rx * 10, ry * 10));
      }
      ctx.strokeStyle = "#1b62c4";
      ctx.lineWidth = Math.max(46, 48 / k);
      ctx.stroke();
    }
    ctx.restore();

    const blocked = [
      { x: W - 44, y: 44, r: 34 },
    ];
    const me = getPosition?.();
    if (me) {
      const [mx, my] = worldToCanvas(me.x, me.y, view, W, H);
      blocked.push({ x: mx, y: my, r: 24 });
    }

    const { stationPins, placePins } = currentPins();
    const blockedBoxes = [];
    for (const { st, sx, sy } of stationPins) {
      blocked.push({ x: sx, y: sy, r: 20 });
      if (k >= 0.045) {
        const lw = st.name.length * 6.5 + 14;
        blockedBoxes.push({ x: sx + 12 + lw / 2, y: sy, hw: lw / 2, hh: 10 });
      }
    }
    for (const { px, py } of placePins) {
      blocked.push({ x: px, y: py, r: 16 });
    }

    // Neighborhood labels at wide / mid zoom
    if (k <= 0.14) {
      ctx.save();
      ctx.font = "700 11px system-ui";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const hoodCandidates = [];
      for (const h of NEIGHBORHOODS) {
        const [hx, hy] = worldToCanvas(h.x, h.y, view, W, H);
        if (hx < 40 || hx > W - 40 || hy < 30 || hy > H - 30) continue;
        const text = h.name.toUpperCase();
        hoodCandidates.push({ text, x: hx, y: hy, width: ctx.measureText(text).width + 6, height: 14 });
      }
      const hoods = pickLabels(hoodCandidates, {
        maxLabels: 12,
        pad: 10,
        blocked,
        blockedBoxes,
        clip: { minX: 16, maxX: W - 16, minY: 16, maxY: H - 16 },
      });
      for (const h of hoods) {
        ctx.lineWidth = 3.5;
        ctx.lineJoin = "round";
        ctx.strokeStyle = "rgba(244, 241, 228, 0.9)";
        ctx.strokeText(h.text, h.x, h.y);
        ctx.fillStyle = "rgba(38, 55, 82, 0.62)";
        ctx.fillText(h.text, h.x, h.y);
        // Block the entire neighborhood label rectangle so street names never overprint it.
        blockedBoxes.push({ x: h.x, y: h.y, hw: h.width / 2 + 8, hh: h.height / 2 + 6 });
      }
      ctx.restore();
    }

    // Featured places drawn beneath T stations so transit badges remain crisp on top.
    for (const { site, px, py } of placePins) {
      const isHot = hover?.kind === "place" && hover.id === site.id;
      const r = isHot ? 8.5 : 6.5;
      ctx.fillStyle = "#176e7b";
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = isHot ? 3 : 2;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    for (const { st, sx, sy } of stationPins) {
      const isHot = hover?.kind === "station" && hover.id === st.id;
      const r = isHot ? 10.5 : 8.5;
      ctx.fillStyle = st.line === "green" ? "#087651" : "#c8322b";
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = isHot ? 3 : 2;
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.font = "800 10px system-ui";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("T", sx, sy + 0.5);

      if (k >= 0.045 || isHot) {
        ctx.save();
        ctx.font = "700 11px system-ui";
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        const label = st.name;
        ctx.lineWidth = 3.5;
        ctx.strokeStyle = "rgba(244, 241, 228, 0.92)";
        ctx.strokeText(label, sx + r + 5, sy);
        ctx.fillStyle = st.line === "green" ? "#065f40" : "#9c221d";
        ctx.fillText(label, sx + r + 5, sy);
        ctx.restore();
      }
    }

    // Decluttered street names
    const padX = W / 2 / k + 200;
    const padY = H / 2 / k + 200;
    ctx.save();
    const fontSize = k >= 0.16 ? 12 : 11;
    ctx.font = `600 ${fontSize}px system-ui`;
    const streetCandidates = [];
    for (const a of anchors) {
      if (k < 0.095 && !a.major) continue;
      if (Math.abs(a.x - view.x) > padX || Math.abs(a.y - view.y) > padY) continue;
      const [lx, ly] = worldToCanvas(a.x, a.y, view, W, H);
      const text = a.shortName;
      streetCandidates.push({
        text,
        dedupeKey: a.name,
        x: lx,
        y: ly,
        angle: a.angle,
        width: ctx.measureText(text).width,
        height: fontSize + 4,
      });
    }
    const labels = pickLabels(streetCandidates, {
      maxLabels: k >= 0.16 ? 26 : 18,
      pad: 8,
      minSameNameDist: 170,
      blocked,
      blockedBoxes,
      clip: { minX: 18, maxX: W - 18, minY: 18, maxY: H - 18 },
    });
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const lbl of labels) {
      ctx.save();
      ctx.translate(lbl.x, lbl.y);
      ctx.rotate(lbl.angle);
      ctx.lineWidth = 3.5;
      ctx.lineJoin = "round";
      ctx.strokeStyle = "rgba(255, 254, 247, 0.92)";
      ctx.strokeText(lbl.text, 0, 0);
      ctx.fillStyle = "#263752";
      ctx.fillText(lbl.text, 0, 0);
      ctx.restore();
    }
    ctx.restore();

    if (hover && Number.isFinite(hover.x)) {
      let hx, hy;
      if (hover.kind === "place") {
        const pin = placePins.find((p) => p.site.id === hover.id);
        [hx, hy] = pin ? [pin.px, pin.py] : worldToCanvas(hover.x, hover.y, view, W, H);
      } else {
        [hx, hy] = worldToCanvas(hover.x, hover.y, view, W, H);
      }
      ctx.save();
      ctx.strokeStyle = "#176e7b";
      ctx.fillStyle = "rgba(23, 110, 123, 0.16)";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(hx, hy, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#176e7b";
      ctx.beginPath();
      ctx.arc(hx, hy, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    if (me) {
      const [mx, my] = worldToCanvas(me.x, me.y, view, W, H);
      drawArrow(ctx, mx, my, me.yaw ?? 0, 0.65);
    }

    drawFullCompass(ctx, W - 44, 44);
    drawScaleBar(ctx, 18, H - 18, k);
  }

  function drawFullCompass(ctx, cx, cy) {
    ctx.save();
    ctx.fillStyle = "rgba(252, 244, 229, 0.92)";
    ctx.strokeStyle = "#d4ded6";
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.arc(cx, cy, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "800 10px system-ui";
    ctx.fillStyle = "#e35527";
    ctx.fillText("N", cx, cy - 14);
    ctx.font = "700 9px system-ui";
    ctx.fillStyle = "#5c746d";
    ctx.fillText("S", cx, cy + 14.5);
    ctx.fillText("E", cx + 14.5, cy + 0.5);
    ctx.fillText("W", cx - 14.5, cy + 0.5);

    ctx.beginPath();
    ctx.moveTo(cx, cy - 7);
    ctx.lineTo(cx + 3, cy + 1);
    ctx.lineTo(cx, cy - 1);
    ctx.lineTo(cx - 3, cy + 1);
    ctx.closePath();
    ctx.fillStyle = "#263752";
    ctx.fill();
    ctx.restore();
  }

  function drawScaleBar(ctx, x, y, k) {
    const options = [100, 200, 500, 1000, 2640, 5280, 10560];
    let feet = 1000;
    for (const opt of options) {
      const px = opt * k;
      if (px >= 54 && px <= 145) {
        feet = opt;
        break;
      }
      if (px > 145) {
        feet = opt;
        break;
      }
    }
    const px = clamp(feet * k, 40, 155);
    const label = feet === 10560 ? "2 mi" : feet === 5280 ? "1 mi" : feet === 2640 ? "½ mi" : `${feet.toLocaleString()} ft`;
    ctx.save();
    ctx.fillStyle = "rgba(252, 244, 229, 0.9)";
    ctx.strokeStyle = "#d4ded6";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(x - 6, y - 24, px + 12, 26, 7);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = "#263752";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y - 8);
    ctx.lineTo(x, y - 4);
    ctx.lineTo(x + px, y - 4);
    ctx.lineTo(x + px, y - 8);
    ctx.stroke();

    ctx.fillStyle = "#263752";
    ctx.font = "600 10px system-ui";
    ctx.textAlign = "center";
    ctx.textBaseline = "bottom";
    ctx.fillText(label, x + px / 2, y - 9);
    ctx.restore();
  }

  function pickAt(px, py) {
    if (!view) return null;
    const { stationPins, placePins } = currentPins();
    const pin = pickNearestPin(px, py, stationPins, placePins, 16, 14);
    if (pin) return pin;
    const world = canvasToWorld(px, py, view, fullWidth, fullHeight);
    const snapped = nearestStreet?.(world.x, world.y);
    if (!snapped) return { kind: "street", x: world.x, y: world.y, name: "" };
    return { kind: "street", x: snapped.x, y: snapped.y, name: snapped.name || "" };
  }

  function commitPick(target) {
    if (!target) return;
    close();
    if (target.kind === "place" && target.site && onPlace) {
      onPlace(target.site);
      return;
    }
    onTeleport?.(target.x, target.y, target.kind === "station" ? `${target.name} Station` : target.name);
  }

  function clearInteraction() {
    pointers.clear();
    drag = null;
    pinch = null;
    hover = null;
    pendingHoverPt = null;
    if (hoverRaf) {
      cancelAnimationFrame(hoverRaf);
      hoverRaf = 0;
    }
  }

  function open() {
    if (!dialog || isOpen()) return;
    onOpen?.();
    const { bounds } = ensureData();
    const me = getPosition?.();
    dialog.showModal();
    canvas?.focus?.({ preventScroll: true });
    resizeFullCanvas();
    view = me
      ? clampView({ x: me.x, y: me.y, k: 0.085 }, bounds)
      : fitBounds(bounds, fullWidth, fullHeight);
    hover = null;
    updateStatus();
    drawFull();
    if (!resizeObserver && typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(() => {
        if (isOpen()) {
          updateStatus();
          drawFull();
        }
      });
      resizeObserver.observe(canvas);
    }
  }

  function close() {
    if (!dialog || !isOpen()) return;
    dialog.close();
  }

  function toggle() {
    if (isOpen()) close();
    else open();
  }

  // Run cleanup on every close path (close button, backdrop click, teleport, OR native Esc).
  dialog?.addEventListener("close", clearInteraction);

  miniZoomInBtn?.addEventListener("click", (e) => {
    e.stopPropagation();
    setMiniZoom(1);
  });
  miniZoomOutBtn?.addEventListener("click", (e) => {
    e.stopPropagation();
    setMiniZoom(-1);
  });
  expandBtn?.addEventListener("click", (e) => {
    e.stopPropagation();
    open();
  });
  zoomInBtn?.addEventListener("click", () => {
    if (!view) return;
    const { bounds } = ensureData();
    view = zoomAtPoint(view, fullWidth, fullHeight, fullWidth / 2, fullHeight / 2, 1.45, bounds);
    drawFull();
  });
  zoomOutBtn?.addEventListener("click", () => {
    if (!view) return;
    const { bounds } = ensureData();
    view = zoomAtPoint(view, fullWidth, fullHeight, fullWidth / 2, fullHeight / 2, 1 / 1.45, bounds);
    drawFull();
  });
  recenterBtn?.addEventListener("click", () => {
    const me = getPosition?.();
    if (!me) return;
    const { bounds } = ensureData();
    view = clampView({ x: me.x, y: me.y, k: Math.max(view?.k ?? 0.085, 0.085) }, bounds);
    drawFull();
  });
  fitBtn?.addEventListener("click", () => {
    const { bounds } = ensureData();
    view = fitBounds(bounds, fullWidth, fullHeight);
    drawFull();
  });
  closeBtn?.addEventListener("click", () => close());
  dialog?.addEventListener("click", (e) => {
    if (e.target === dialog) close();
  });

  // Trackpad-safe full-map wheel zoom (ignores horizontal-only deltaY === 0).
  canvas?.addEventListener("wheel", (e) => {
    e.preventDefault();
    if (!view || !e.deltaY) return;
    const rect = canvas.getBoundingClientRect();
    const { bounds } = ensureData();
    const factor = Math.exp(clamp(-e.deltaY, -180, 180) * 0.0022);
    view = zoomAtPoint(view, fullWidth, fullHeight, e.clientX - rect.left, e.clientY - rect.top, factor, bounds);
    drawFull();
  }, { passive: false });

  canvas?.addEventListener("pointerdown", (e) => {
    if (e.button && e.button !== 0) return;
    const rect = canvas.getBoundingClientRect();
    const pt = { x: e.clientX - rect.left, y: e.clientY - rect.top };
    pointers.set(e.pointerId, pt);
    canvas.setPointerCapture?.(e.pointerId);

    if (pointers.size === 1) {
      drag = { id: e.pointerId, startX: pt.x, startY: pt.y, viewStart: { ...view }, moved: false };
      pinch = null;
      canvas.style.cursor = "grabbing";
    } else if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      pinch = {
        dist: Math.max(1, Math.hypot(b.x - a.x, b.y - a.y)),
        midX: (a.x + b.x) / 2,
        midY: (a.y + b.y) / 2,
        viewStart: { ...view },
      };
      drag = null;
    }
  });

  canvas?.addEventListener("pointermove", (e) => {
    const rect = canvas.getBoundingClientRect();
    const pt = { x: e.clientX - rect.left, y: e.clientY - rect.top };
    if (pointers.has(e.pointerId)) pointers.set(e.pointerId, pt);

    if (pinch && pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      const dist = Math.max(1, Math.hypot(b.x - a.x, b.y - a.y));
      const midX = (a.x + b.x) / 2;
      const midY = (a.y + b.y) / 2;
      const { bounds } = ensureData();
      view = pinchTransform(pinch.viewStart, fullWidth, fullHeight, pinch.midX, pinch.midY, midX, midY, dist / pinch.dist, bounds);
      drawFull();
      return;
    }

    if (drag && drag.id === e.pointerId && view) {
      const dx = pt.x - drag.startX;
      const dy = pt.y - drag.startY;
      if (!drag.moved && Math.hypot(dx, dy) >= DRAG_THRESHOLD) drag.moved = true;
      if (drag.moved) {
        const { bounds } = ensureData();
        view = clampView({
          x: drag.viewStart.x - dx / drag.viewStart.k,
          y: drag.viewStart.y + dy / drag.viewStart.k,
          k: drag.viewStart.k,
        }, bounds);
        hover = null;
        updateStatus();
        drawFull();
      }
      return;
    }

    if (e.pointerType !== "touch" && isOpen()) {
      pendingHoverPt = pt;
      if (!hoverRaf) {
        hoverRaf = requestAnimationFrame(() => {
          hoverRaf = 0;
          if (!isOpen() || drag || pinch || !pendingHoverPt) return;
          hover = pickAt(pendingHoverPt.x, pendingHoverPt.y);
          canvas.style.cursor = hover ? "pointer" : "grab";
          updateStatus();
          drawFull();
        });
      }
    }
  });

  function releasePointer(e, cancelled = false) {
    const wasDrag = drag && drag.id === e.pointerId ? drag : null;
    pointers.delete(e.pointerId);
    if (pointers.size < 2) pinch = null;
    if (wasDrag) {
      drag = null;
      canvas.style.cursor = "grab";
      if (!cancelled && !wasDrag.moved) {
        const rect = canvas.getBoundingClientRect();
        const target = pickAt(e.clientX - rect.left, e.clientY - rect.top);
        commitPick(target);
      }
    }
  }

  canvas?.addEventListener("pointerup", (e) => releasePointer(e, false));
  canvas?.addEventListener("pointercancel", (e) => releasePointer(e, true));
  canvas?.addEventListener("pointerleave", () => {
    pendingHoverPt = null;
    if (!drag && !pinch && hover) {
      hover = null;
      updateStatus();
      drawFull();
    }
  });

  syncMiniButtons();

  return {
    miniScale,
    setMiniZoom,
    drawMini,
    open,
    close,
    toggle,
    isOpen,
    redrawFull: drawFull,
  };
}
