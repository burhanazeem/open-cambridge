// What could be: rail on the Grand Junction, drawn in the street view. Each proposal in
// data/grand-junction-story.json (today, the 2012 MassDOT study's two bounds, the 2024 Cambridge
// Redevelopment Authority study's core route and its Lynn extension) sets the tracks, stations,
// trains and gate timing. The line, crossings and the 2024 study's platform sites come from
// data/grand-junction-proposal.json (layers/grand_junction.py). Nothing here is planned or funded.
//
// Drawn as an illustration: platforms, canopies, ramps and the path follow the 2024 study's typical
// dimensions; the second track's side is an estimate; the electric train is a plain double-deck unit
// after the study's example vehicle (Figure 67), without logos; the 2012 plan's trains are MBTA diesel
// commuter trains; today's moves are a locomotive and a few cars. Trains run the studies' timetables
// (viewer/gj-sim.js) on this page's clock.
import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { measure, along } from "./rail.js";
import { trainsAt } from "./gj-sim.js";
import { inWater } from "./walk-trains.js";

const C = {
  ballast: "#9a9284", tie: "#5b5047", rail: "#3a3d42", path: "#b9b2a4", platform: "#d8d3c9", edge: "#e8c547",
  canopy: "#5d646b", glass: "#9fb4bf", magenta: "#c8268f", white: "#f4f4f2", skirt: "#3b3f45", window: "#1d252e",
};

// A polyline moved sideways by off feet (positive is to the right of the direction of travel).
export function offsetLine(line, off) {
  return line.map((p, i) => {
    const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)];
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
    return [p[0] + (dy / l) * off, p[1] - (dx / l) * off];
  });
}

const colorize = (g, hex) => {
  const c = new T.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  g.setAttribute("color", new T.BufferAttribute(a, 3));
  if (g.attributes.uv) g.deleteAttribute("uv");
  return g.index ? g.toNonIndexed() : g;
};
function ribbon(line, cum, a, b, left, right, z, hex, step = 8) {
  const pos = [], idx = [], n = Math.max(1, Math.ceil((b - a) / step));
  const ln = offsetLine(line, left), rn = offsetLine(line, right);
  for (let i = 0; i <= n; i++) {
    const d = a + ((b - a) * i) / n, p = along(ln, cum, d), q = along(rn, cum, d), h = typeof z === "function" ? z(d) : z;
    pos.push(p[0], h, -p[1], q[0], h, -q[1]);
    if (i) idx.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i, 2 * i - 1, 2 * i + 1);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return colorize(g, hex);
}
function boxAt(w, h, d, hex, x, y, z, yaw = 0) {
  const g = new T.BoxGeometry(w, h, d);
  g.rotateY(yaw);
  g.translate(x, y, z);
  return colorize(g, hex);
}
const yawAlong = (line, cum, d) => {
  const a = along(line, cum, d - 3), b = along(line, cum, d + 3);
  return Math.atan2(b[0] - a[0], -(b[1] - a[1]));
};

// A double-deck electric car in feet, nose toward +z when it leads. After the 2024 study's example
// vehicle: white body, magenta band, dark skirt, two decks of windows, doors. Illustrative proportions.
export function bilevelCar(L = 85, lead = false, tail = false) {
  const W = 9.2, H = 15, nose = 11, parts = [];
  const profile = (z0, z1, inset = 0) => {
    const s = new T.Shape(), f = L / 2, r = -L / 2;
    s.moveTo(r + (tail ? nose * 0.7 : 0), z0);
    s.lineTo(f - (lead ? nose * 0.7 : 0), z0);
    if (lead) s.quadraticCurveTo(f, z0, f, Math.min(z1, z0 + 4));
    s.lineTo(lead ? f - nose : f, z1);
    s.lineTo(tail ? r + nose : r, z1);
    if (tail) {
      s.lineTo(r, Math.min(z1, z0 + 4));
      s.quadraticCurveTo(r, z0, r + nose * 0.7, z0);
    }
    const g = new T.ExtrudeGeometry(s, { depth: W - inset * 2, bevelEnabled: false, curveSegments: 6 });
    g.translate(0, 0, -(W - inset * 2) / 2);
    g.rotateY(-Math.PI / 2);
    return g;
  };
  parts.push(colorize(profile(1.2, 3.4, 0.5), C.skirt), colorize(profile(3.4, H), C.white), colorize(profile(9.6, 11.2, -0.03), C.magenta));
  for (const side of [1, -1]) {
    for (const [y, h] of [[5.3, 2.4], [11.8, 2.2]])
      for (let z = -L / 2 + 14; z < L / 2 - 14; z += 7.5) {
        if (Math.abs(z - L * 0.18) < 4 || Math.abs(z + L * 0.18) < 4) continue;
        parts.push(boxAt(0.1, h, 5.2, C.window, side * (W / 2 + 0.02), y + h / 2, z));
      }
    for (const z of [L * 0.18, -L * 0.18]) parts.push(boxAt(0.1, 6.8, 4.4, "#cfd3d6", side * (W / 2 + 0.03), 7.2, z));
  }
  if (lead) parts.push(boxAt(W * 0.8, 3.2, 0.2, C.window, 0, H - 3, L / 2 - nose + 0.6));
  const g = mergeGeometries(parts);
  g.computeVertexNormals();
  return g;
}
function plainCar(kind) {
  const m = (parts) => mergeGeometries(parts);
  if (kind === "crloco") return m([boxAt(10, 14, 64, "#80276C", 0, 9, 0), boxAt(10.2, 1.4, 64.2, "#FFD100", 0, 7, 0), boxAt(9, 4, 10, C.window, 0, 14, 26)]);
  if (kind === "coach") return m([boxAt(10, 14, 84, "#c4c8cc", 0, 9, 0), boxAt(10.15, 1.2, 84.2, "#80276C", 0, 6.5, 0),
    boxAt(10.1, 2.2, 76, C.window, 0, 10.3, 0), boxAt(10.1, 2.2, 76, C.window, 0, 12.6, 0)]);
  if (kind === "loco") return m([boxAt(10, 12, 60, "#2d3a4a", 0, 8, 0), boxAt(10.2, 1.5, 60.2, "#d9b23a", 0, 6, 0), boxAt(9, 4, 14, C.window, 0, 13, 20)]);
  return m([boxAt(9.5, 11, 50, "#7a4b37", 0, 7.5, 0), boxAt(9.6, 0.6, 50.2, "#5c392a", 0, 13, 0)]);
}

const minutesNow = () => {
  const d = new Date();
  return d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60;
};

// terrain() returns the street view's current terrain; the line is regraded when it changes.
export async function walkGrandJunction(scene, water = [], terrain = () => null) {
  const [gj, story] = await Promise.all([
    fetch("data/grand-junction-proposal.json").then((r) => (r.ok ? r.json() : Promise.reject(Error("Missing Grand Junction data")))),
    fetch("data/grand-junction-story.json").then((r) => (r.ok ? r.json() : Promise.reject(Error("Missing Grand Junction proposals")))),
  ]);
  const line = gj.line, cum = measure(line), L = cum.at(-1);
  // The labels are drawn on canvases in the site's fonts (declared by the street view page), so wait for them.
  await Promise.all(["600 46px Barlow", "500 26px Instrument"].map((f) => document.fonts?.load(f))).catch(() => {});
  const proposals = Object.fromEntries(story.proposals.map((p) => [p.id, p]));
  const stationsFor = (p) => (p.stations === "cra2024" ? gj.stations : p.stations || []);
  const group = new T.Group();
  group.name = "Grand Junction";
  const flat = new T.MeshLambertMaterial({ vertexColors: true });
  let rail = new T.Group();
  group.add(rail);

  // Outside Cambridge the street view has no City map data and shows its bare grass plane. A neutral
  // tone laid over that plane, with the City boundary cut out, keeps Allston and Boston from reading
  // as open fields. It is a 50 ft grid around the line that follows the terrain (layOutside), so hills
  // do not cover it; cells that touch the City or the line are left out. The City's water is drawn again on top so
  // the river stays blue.
  const outside = (() => {
    if (!(gj.boundary?.length > 2)) return null;
    const S = 50, pad = 6000, xs = line.map((p) => p[0]), ys = line.map((p) => p[1]);
    const x0 = Math.min(...xs) - pad, y0 = Math.min(...ys) - pad;
    const nx = Math.ceil((Math.max(...xs) + pad - x0) / S), ny = Math.ceil((Math.max(...ys) + pad - y0) / S);
    // Which grid points fall outside the City, by scanning each row across the boundary.
    const out = new Uint8Array((nx + 1) * (ny + 1)).fill(1), b = gj.boundary;
    for (let j = 0; j <= ny; j++) {
      const y = y0 + j * S, cross = [];
      for (let k = 0, e = b.length - 1; k < b.length; e = k++)
        if (b[k][1] > y !== b[e][1] > y) cross.push(b[k][0] + ((b[e][0] - b[k][0]) * (y - b[k][1])) / (b[e][1] - b[k][1]));
      cross.sort((a, c) => a - c);
      for (let k = 0; k + 1 < cross.length; k += 2)
        for (let i = Math.max(0, Math.ceil((cross[k] - x0) / S)); i <= Math.min(nx, Math.floor((cross[k + 1] - x0) / S)); i++) out[j * (nx + 1) + i] = 0;
    }
    // Leave the ground along the line itself to the trackbed and path: no tone within 50 ft of it.
    for (let d = 0; d <= L; d += 10) {
      const [x, y] = along(line, cum, d), r = Math.ceil(50 / S);
      const ci = Math.round((x - x0) / S), cj = Math.round((y - y0) / S);
      for (let j = Math.max(0, cj - r - 1); j <= Math.min(ny, cj + r + 1); j++)
        for (let i = Math.max(0, ci - r - 1); i <= Math.min(nx, ci + r + 1); i++)
          if (Math.hypot(x0 + i * S - x, y0 + j * S - y) < 50 + S) out[j * (nx + 1) + i] = 0;
    }
    const pos = new Float32Array((nx + 1) * (ny + 1) * 3), idx = [];
    for (let j = 0; j <= ny; j++)
      for (let i = 0; i <= nx; i++) pos.set([x0 + i * S, 0, -(y0 + j * S)], (j * (nx + 1) + i) * 3);
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const a = j * (nx + 1) + i, c = a + nx + 1;
        if (out[a] && out[a + 1] && out[c] && out[c + 1]) idx.push(a, a + 1, c, a + 1, c + 1, c);
      }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.BufferAttribute(pos, 3));
    g.setIndex(idx);
    const mask = new T.Mesh(g, new T.MeshLambertMaterial({ color: "#d8d4ca", side: T.DoubleSide }));
    mask.receiveShadow = true;
    mask.frustumCulled = false;
    group.add(mask);
    const rivers = [];
    for (const polygon of water) {
      const ring = polygon[0], pts = [];
      for (let i = 0; i < ring.length; i += 2) pts.push(new T.Vector2(ring[i] / 10, ring[i + 1] / 10));
      if (pts.length < 3) continue;
      const wg = new T.ShapeGeometry(new T.Shape(pts));
      wg.rotateX(-Math.PI / 2);
      const river = new T.Mesh(wg, new T.MeshLambertMaterial({ color: 0x517f93 }));
      river.userData.at = [ring[0] / 10, ring[1] / 10];
      rivers.push(river);
      group.add(river);
    }
    return { mask, rivers };
  })();
  // Lift the neutral tone onto the ground, and each redrawn water body to its level, just above the tone.
  function layOutside() {
    if (!outside) return;
    const p = outside.mask.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, ground(p.getX(i), -p.getZ(i)) + 1.5);
    p.needsUpdate = true;
    outside.mask.geometry.computeVertexNormals();
    for (const r of outside.rivers) r.position.y = ground(...r.userData.at) + 2;
  }
  // The half-mile walkshed around the tracks inside Cambridge, which the 2012 study used to count jobs and
  // residents near the line. Drawn as a stroked path on a canvas and clipped to the City boundary.
  const walkshed = (() => {
    const half = 2640, xs = line.map((p) => p[0]), ys = line.map((p) => p[1]);
    const x0 = Math.min(...xs) - half - 200, x1 = Math.max(...xs) + half + 200;
    const y0 = Math.min(...ys) - half - 200, y1 = Math.max(...ys) + half + 200;
    const scale = 1024 / Math.max(x1 - x0, y1 - y0), W = Math.ceil((x1 - x0) * scale), H = Math.ceil((y1 - y0) * scale);
    const cv = document.createElement("canvas");
    cv.width = W;
    cv.height = H;
    const ctx = cv.getContext("2d"), px = ([x, y]) => [(x - x0) * scale, (y1 - y) * scale];
    if (gj.boundary?.length > 2) {
      ctx.beginPath();
      gj.boundary.forEach((q, i) => ctx[i ? "lineTo" : "moveTo"](...px(q)));
      ctx.closePath();
      ctx.clip();
    }
    const stroke = (w, style, op = "source-over") => {
      ctx.globalCompositeOperation = op;
      ctx.beginPath();
      line.forEach((q, i) => ctx[i ? "lineTo" : "moveTo"](...px(q)));
      ctx.lineCap = ctx.lineJoin = "round";
      ctx.strokeStyle = style;
      ctx.lineWidth = w;
      ctx.stroke();
    };
    // An orange edge at half a mile, with a light yellow fill inside it.
    stroke(2 * half * scale, "#ff9600");
    stroke(2 * (half - 40) * scale, "#000", "destination-out");
    stroke(2 * (half - 40) * scale, "rgba(255, 216, 87, 0.45)");
    const tex = new T.CanvasTexture(cv);
    tex.colorSpace = T.SRGBColorSpace;
    const g = new T.PlaneGeometry(x1 - x0, y1 - y0, 96, 96);
    g.rotateX(-Math.PI / 2);
    g.translate((x0 + x1) / 2, 0, -(y0 + y1) / 2);
    const m = new T.Mesh(g, new T.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.9, depthWrite: false, fog: false }));
    m.renderOrder = 2;
    m.visible = false;
    group.add(m);
    return m;
  })();
  // Lay the walkshed on the ground, a few feet up so the terrain between lattice points stays under it.
  function placeWalkshed() {
    const p = walkshed.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, ground(p.getX(i), -p.getZ(i)) + 3);
    p.needsUpdate = true;
    walkshed.geometry.computeBoundingSphere();
  }
  // Where the line passes over the City's mapped water (the Charles River), it needs a bridge.
  const spans = [];
  for (let d = 0, open = null; d <= L; d += 5) {
    const [x, y] = along(line, cum, d), wet = inWater(x, y, water);
    if (wet && open == null) open = d;
    if ((!wet || d + 5 > L) && open != null) {
      spans.push([open, d]);
      open = null;
    }
  }

  // One grade profile for everything on the line (track, platforms, gates, trains, bridge): feet above
  // the street view's datum at each distance along the centerline. It follows the ground under the
  // trackbed and beside it, eased over about 200 ft as a railbed would be, and never drops more than a
  // few inches below the ground. Over the river it runs straight from bank to bank. An estimate from
  // the terrain grid, not a survey of the railbed.
  const GSTEP = 20, gn = Math.ceil(L / GSTEP) + 1;
  let profile = new Float32Array(gn), gradedWith = null, gradedOn = null;
  const ground = (x, y) => terrain()?.elevationAt(x, y) ?? 0;
  const grade = (d) => {
    const u = Math.min(Math.max(d / GSTEP, 0), gn - 1), i = Math.min(Math.floor(u), gn - 2), t = u - i;
    return profile[i] * (1 - t) + profile[i + 1] * t;
  };
  function regrade() {
    const raw = new Float32Array(gn), side = offsetLine(line, 9), other = offsetLine(line, -9);
    for (let i = 0; i < gn; i++) {
      const d = Math.min(L, i * GSTEP);
      raw[i] = Math.max(ground(...along(line, cum, d)), ground(...along(side, cum, d)), ground(...along(other, cum, d)));
    }
    for (const [a, b] of spans) {
      const i0 = Math.max(0, Math.floor((a - 40) / GSTEP)), i1 = Math.min(gn - 1, Math.ceil((b + 40) / GSTEP));
      for (let i = i0 + 1; i < i1; i++) raw[i] = raw[i0] + ((raw[i1] - raw[i0]) * (i - i0)) / (i1 - i0);
    }
    const ease = (src, r) => src.map((_, i) => {
      let sum = 0, n = 0;
      for (let j = Math.max(0, i - r); j <= Math.min(gn - 1, i + r); j++) (sum += src[j]), n++;
      return sum / n;
    });
    let g = ease(raw, 5).map((v, i) => Math.max(v, raw[i]));
    g = ease(g, 2).map((v, i) => Math.max(v, raw[i] - 0.3));
    profile = g;
    const t = terrain();
    gradedWith = t;
    gradedOn = !!t?.enabled;
    placeWalkshed();
    layOutside();
  }
  // Distance along the centerline for a distance along one of the two tracks.
  const centerAt = (dir, d) => {
    const cm = dir === "northbound" ? tracks.cumN : tracks.cumS, k = d * (L / cm.at(-1));
    return dir === "northbound" ? k : L - k;
  };

  const trainMat = new T.MeshLambertMaterial({ vertexColors: true });
  const meshes = {
    lead: new T.InstancedMesh(bilevelCar(85, true, false), trainMat, 24),
    tail: new T.InstancedMesh(bilevelCar(85, false, true), trainMat, 24),
    crloco: new T.InstancedMesh(plainCar("crloco"), trainMat, 6),
    coach: new T.InstancedMesh(plainCar("coach"), trainMat, 30),
    loco: new T.InstancedMesh(plainCar("loco"), trainMat, 4),
    car: new T.InstancedMesh(plainCar("car"), trainMat, 20),
  };
  for (const m of Object.values(meshes)) {
    m.instanceMatrix.setUsage(T.DynamicDrawUsage);
    m.frustumCulled = false;
    m.castShadow = true;
    m.count = 0;
    group.add(m);
  }

  let proposal = null, gates = [], tracks = null;
  // A station name tag that keeps the same size on screen, drawn over everything, with a short leader
  // line down to the platform.
  function stationTag(name, sub) {
    const cv = document.createElement("canvas"), ctx = cv.getContext("2d");
    const f1 = '600 46px Barlow, "Arial Narrow", sans-serif', f2 = '500 26px Instrument, Arial, sans-serif';
    ctx.font = f1;
    const w1 = ctx.measureText(name).width;
    ctx.font = f2;
    const w2 = sub ? ctx.measureText(sub).width : 0;
    const W = Math.ceil(Math.max(w1, w2)) + 44, Hh = sub ? 108 : 72;
    cv.width = W;
    cv.height = Hh;
    ctx.fillStyle = "#102750";
    ctx.beginPath();
    ctx.roundRect(0, 0, W, Hh - 6, 12);
    ctx.fill();
    ctx.fillStyle = "#ffd857";
    ctx.fillRect(0, Hh - 10, W, 4);
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = "#fff6da";
    ctx.font = f1;
    ctx.fillText(name, 22, 50);
    if (sub) {
      ctx.fillStyle = "#ffd857";
      ctx.font = f2;
      ctx.fillText(sub, 22, 86);
    }
    const tex = new T.CanvasTexture(cv);
    tex.colorSpace = T.SRGBColorSpace;
    const tag = new T.Sprite(new T.SpriteMaterial({ map: tex, depthTest: false, fog: false, transparent: true, sizeAttenuation: false }));
    const sc = 0.0009;
    tag.scale.set(W * sc, Hh * sc, 1);
    tag.center.set(0.5, 0);
    tag.renderOrder = 7;
    return tag;
  }
  // Free the replaced scenario's buffers, materials and label textures on the GPU.
  function disposeRail(g) {
    g.traverse((o) => {
      o.geometry?.dispose();
      for (const m of [o.material].flat()) {
        m?.map?.dispose();
        m?.dispose();
      }
    });
  }
  function build(p) {
    proposal = p;
    group.remove(rail);
    disposeRail(rail);
    rail = new T.Group();
    const parts = [], two = p.tracks === 2, half = two ? 7 : 0;
    const lift = (z) => (d) => z + grade(d);
    parts.push(ribbon(line, cum, 0, L, -half - 6.5, half + 6.5, lift(0.68), C.ballast));
    if (p.path) {
      // The path beside the tracks keeps to the ground under it where that is higher than the trackbed.
      const mid = offsetLine(line, half + 20);
      parts.push(ribbon(line, cum, 0, L, half + 14, half + 26, (d) => Math.max(grade(d), ground(...along(mid, cum, d))) + 0.7, C.path));
    }
    for (const side of two ? [half, -half] : [0]) {
      const c = offsetLine(line, side);
      for (let d = 2.5; d < L; d += 2.5) {
        const q = along(c, cum, d);
        parts.push(boxAt(8.5, 0.35, 0.75, C.tie, q[0], 0.86 + grade(d), -q[1], yawAlong(line, cum, d)));
      }
      for (const r of [2.35, -2.35]) parts.push(ribbon(line, cum, 0, L, side + r - 0.13, side + r + 0.13, lift(1.2), C.rail));
    }
    for (const st of stationsFor(p)) {
      for (const dir of st.single ? ["northbound"] : ["northbound", "southbound"]) {
        const [a, b] = st[dir], s = dir === "northbound" ? 1 : -1;
        const e0 = half + 5.6, e1 = e0 + 12, h = 1.6;
        const span = (u, w) => [Math.min(s * u, s * w), Math.max(s * u, s * w)];
        parts.push(ribbon(line, cum, a, b, ...span(e0, e1), lift(h), C.platform));
        parts.push(ribbon(line, cum, a, b, ...span(e0, e0 + 2), lift(h + 0.03), C.edge));
        for (const [d0, d1] of [[a - 15, a], [b, b + 15]]) parts.push(ribbon(line, cum, d0, d1, ...span(e0 + 4, e1), lift(h / 2), C.platform));
        const mid = (a + b) / 2, cLen = 120, yaw = yawAlong(line, cum, mid), cl = offsetLine(line, s * (e0 + 7.5));
        for (let d = mid - cLen / 2; d <= mid + cLen / 2 + 0.1; d += 24) {
          const q = along(cl, cum, d);
          parts.push(boxAt(0.7, 11, 0.7, C.canopy, q[0], h + 5.5 + grade(d), -q[1], yaw));
        }
        const q = along(cl, cum, mid), gm = grade(mid);
        parts.push(boxAt(11, 0.8, cLen + 4, C.canopy, q[0], h + 11.4 + gm, -q[1], yaw));
        const wb = along(offsetLine(line, s * (e1 - 1)), cum, mid);
        parts.push(boxAt(0.3, 7, 30, C.glass, wb[0], h + 3.5 + gm, -wb[1], yaw));
        const bench = along(offsetLine(line, s * (e1 - 3)), cum, mid + 30);
        parts.push(boxAt(2, 1.6, 8, "#8b6b4f", bench[0], h + 0.8 + grade(mid + 30), -bench[1], yaw));
        const totem = along(offsetLine(line, s * (e0 + 6)), cum, a + 12);
        parts.push(boxAt(1, 9, 2.5, C.magenta, totem[0], h + 4.5 + grade(a + 12), -totem[1], yaw));
      }
    }
    // A plain steel bridge: a dark deck under the ties, plate girders along both sides and concrete
    // piers. Its form is illustrative, not the real bridge's design.
    for (const [a0, b0] of spans) {
      const a = a0 - 12, b = b0 + 12, w = half + 6.5;
      parts.push(ribbon(line, cum, a, b, -w, w, lift(0.66), "#4b4640"));
      for (const s of [w - 0.4, -w + 0.4]) {
        const side = offsetLine(line, s);
        for (let d = a; d < b; d += 8) {
          const q = along(side, cum, d + 4);
          parts.push(boxAt(0.8, 5.5, 8.3, "#7b4b33", q[0], 2.6 + grade(d + 4), -q[1], yawAlong(line, cum, d + 4)));
        }
      }
      for (let d = a + 40; d < b - 20; d += 95) {
        // Each pier stands from the water (or bank) up to the deck.
        const q = along(line, cum, d), top = grade(d) + 0.1, foot = Math.min(ground(...q), top - 7) - 2;
        parts.push(boxAt(2 * w + 4, top - foot, 9, "#9a968d", q[0], (top + foot) / 2, -q[1], yawAlong(line, cum, d)));
      }
    }
    const mesh = new T.Mesh(mergeGeometries(parts), flat);
    mesh.receiveShadow = mesh.castShadow = true;
    rail.add(mesh);
    gates = [];
    const armMat = new T.MeshLambertMaterial({ color: "#f4f2ec" }), poleMat = new T.MeshLambertMaterial({ color: "#2f3338" });
    const lampMat = new T.MeshBasicMaterial({ color: "#d23b2a" });
    for (const x of gj.crossings) {
      // Today most crossings have flashers and a bell but no gates (CRA 2024, Table 41). Gates stand at
      // Cambridge Street, where the FRA crossing inventory counts gate arms, and at the Fort Washington
      // footpath, which Table 41 lists with pedestrian gates. The study calls for gates at every
      // crossing once passenger trains run, so every proposal draws them.
      const gated = p.id !== "today" || x.today?.gate_arms > 0 || /Fort Washington/.test(x.street || "");
      for (const s of [1, -1]) {
        const off = s * (half + 12), post = along(offsetLine(line, off), cum, x.at_ft - s * 24), tip = along(offsetLine(line, off), cum, x.at_ft);
        const gp = grade(x.at_ft - s * 24), pivot = new T.Group();
        pivot.position.set(post[0], 5 + gp, -post[1]);
        pivot.rotation.order = "YXZ";
        pivot.rotation.y = Math.atan2(tip[0] - post[0], -(tip[1] - post[1]));
        if (gated) {
          const arm = new T.Mesh(new T.BoxGeometry(0.6, 0.6, 24), armMat);
          arm.position.z = 12;
          pivot.add(arm);
        }
        const pole = new T.Mesh(new T.BoxGeometry(1, 10, 1), poleMat);
        pole.position.set(post[0], 5 + gp, -post[1]);
        const lamp = new T.Mesh(new T.SphereGeometry(0.9, 10, 8), lampMat);
        lamp.position.set(post[0], 9 + gp, -post[1]);
        rail.add(pivot, pole, lamp);
        gates.push({ at: x.at_ft, pivot, lamp, gated, angle: Math.PI / 2 });
      }
    }
    // Name each station above its platforms, with where it sits underneath (from the study's site notes).
    const lead = new T.MeshBasicMaterial({ color: 0x102750, depthTest: false, fog: false });
    for (const st of stationsFor(p)) {
      if (!st.northbound) continue;
      const mid = (st.northbound[0] + st.northbound[1]) / 2, [x, y] = along(line, cum, mid), top = 70;
      const sub = (st.site || "").split(/[,(]/)[0].trim();
      const tag = stationTag(st.name, sub);
      const gm = grade(mid);
      tag.position.set(x, top + gm, -y);
      const stick = new T.Mesh(new T.BoxGeometry(0.8, top - 2, 0.8), lead);
      stick.position.set(x, top / 2 + 1 + gm, -y);
      stick.renderOrder = 6;
      rail.add(tag, stick);
    }
    group.add(rail);
    tracks = two ? { northbound: offsetLine(line, half), southbound: offsetLine(line, -half).reverse() } : { northbound: line, southbound: [...line].reverse() };
    tracks.cumN = measure(tracks.northbound);
    tracks.cumS = measure(tracks.southbound);
  }

  const m4 = new T.Matrix4(), q = new T.Quaternion(), pitch = new T.Quaternion(), side = new T.Vector3(1, 0, 0), up = new T.Vector3(0, 1, 0), one = new T.Vector3(1, 1, 1), v = new T.Vector3();
  // Headlights: a glow at the front of each train and a pool of light on the track ahead, shown at night.
  const glowTex = (() => {
    const cv = document.createElement("canvas");
    cv.width = cv.height = 64;
    const c = cv.getContext("2d"), g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.25, "rgba(255,236,190,0.75)");
    g.addColorStop(1, "rgba(255,220,150,0)");
    c.fillStyle = g;
    c.fillRect(0, 0, 64, 64);
    return new T.CanvasTexture(cv);
  })();
  let night = false;
  const lamps = Array.from({ length: 4 }, () => {
    const glow = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: 0xfff0cc, blending: T.AdditiveBlending, depthWrite: false, transparent: true, fog: false }));
    glow.scale.set(22, 22, 1);
    const pg = new T.PlaneGeometry(1, 1);
    pg.rotateX(-Math.PI / 2);
    const pool = new T.Mesh(pg, new T.MeshBasicMaterial({ map: glowTex, color: 0xffe3a6, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.85, fog: false }));
    pool.scale.set(30, 1, 120);
    glow.visible = pool.visible = false;
    group.add(glow, pool);
    return { glow, pool };
  });
  // A named landmark: a ring on the ground, a leader line and a label above it, drawn over the buildings.
  const landmark = (() => {
    const g = new T.Group();
    g.visible = false;
    const ring = new T.Mesh(new T.RingGeometry(1, 1.06, 96).rotateX(-Math.PI / 2),
      new T.MeshBasicMaterial({ color: 0xffd857, transparent: true, opacity: 0.95, depthTest: false, fog: false }));
    ring.renderOrder = 5;
    const lead = new T.Mesh(new T.BoxGeometry(1.6, 1, 1.6), new T.MeshBasicMaterial({ color: 0x102750, depthTest: false, fog: false }));
    lead.renderOrder = 5;
    const cv = document.createElement("canvas");
    const tex = new T.CanvasTexture(cv);
    tex.colorSpace = T.SRGBColorSpace;
    const tag = new T.Sprite(new T.SpriteMaterial({ map: tex, depthTest: false, fog: false, transparent: true }));
    tag.renderOrder = 6;
    g.add(ring, lead, tag);
    group.add(g);
    return {
      set(spec) {
        g.visible = !!spec;
        if (!spec) return;
        const { x, y, r = 180, h = 120, top = 260, label = "" } = spec;
        const ctx = cv.getContext("2d"), fs = 44;
        ctx.font = `600 ${fs}px Barlow, "Arial Narrow", sans-serif`;
        const w = Math.ceil(ctx.measureText(label).width) + 48;
        cv.width = w;
        cv.height = 76;
        ctx.font = `600 ${fs}px Barlow, "Arial Narrow", sans-serif`;
        ctx.fillStyle = "#102750";
        ctx.beginPath();
        ctx.roundRect(0, 0, w, 76, 14);
        ctx.fill();
        ctx.fillStyle = "#ffd857";
        ctx.fillRect(0, 70, w, 6);
        ctx.fillStyle = "#fff6da";
        ctx.textBaseline = "middle";
        ctx.fillText(label, 24, 38);
        tex.needsUpdate = true;
        const sc = 0.95;
        tag.scale.set(w * sc, 76 * sc, 1);
        const g0 = ground(x, y);
        tag.position.set(x, top + 22 + g0, -y);
        ring.scale.set(r, 1, r);
        ring.position.set(x, 2 + g0, -y);
        lead.scale.set(1, top - h, 1);
        lead.position.set(x, (top + h) / 2 + g0, -y);
      },
    };
  })();
  function place(trains) {
    let lit = 0;
    const n = { lead: 0, tail: 0, crloco: 0, coach: 0, loco: 0, car: 0 }, occ = [];
    for (const tr of trains) {
      const ln = tracks[tr.dir], cm = tr.dir === "northbound" ? tracks.cumN : tracks.cumS;
      const lengths = tr.kind === "freight" ? [60, ...Array(tr.cars || 4).fill(50)] : tr.kind === "cr" ? [64, ...Array(tr.cars || 5).fill(84)] : Array(tr.cars || 2).fill(85);
      let back = 0;
      lengths.forEach((len, i) => {
        const f = tr.head - back, r = f - len;
        back += len + 3;
        if (r < 0 || f > cm.at(-1)) return;
        const A = along(ln, cm, f), B = along(ln, cm, r), gA = grade(centerAt(tr.dir, f)), gB = grade(centerAt(tr.dir, r));
        const key = tr.kind === "freight" ? (i ? "car" : "loco") : tr.kind === "cr" ? (i ? "coach" : "crloco") : i === lengths.length - 1 && i ? "tail" : "lead";
        const mesh = meshes[key];
        if (n[key] >= mesh.instanceMatrix.count) return;
        if (i === 0 && night && lit < lamps.length) {
          const { glow, pool } = lamps[lit++], dx = A[0] - B[0], dy = A[1] - B[1], dl = Math.hypot(dx, dy) || 1;
          glow.position.set(A[0] + (dx / dl) * 2, 9 + gA, -(A[1] + (dy / dl) * 2));
          pool.position.set(A[0] + (dx / dl) * 62, 1.4 + grade(centerAt(tr.dir, f + 62)), -(A[1] + (dy / dl) * 62));
          pool.rotation.y = Math.atan2(dx, dy);
          glow.visible = pool.visible = true;
        }
        // Turn the car along the track, then tip it to the grade between its two ends.
        q.setFromAxisAngle(up, Math.PI - Math.atan2(A[0] - B[0], A[1] - B[1]));
        q.multiply(pitch.setFromAxisAngle(side, -Math.atan2(gA - gB, len)));
        m4.compose(v.set((A[0] + B[0]) / 2, 1.25 + (gA + gB) / 2, -(A[1] + B[1]) / 2), q, one);
        mesh.setMatrixAt(n[key]++, m4);
      });
      const front = tr.dir === "northbound" ? tr.head : L - tr.head;
      occ.push({ dir: tr.dir, front, rear: tr.dir === "northbound" ? front - back : front + back, speed: tr.speed || 0 });
    }
    for (let i = lit; i < lamps.length; i++) lamps[i].glow.visible = lamps[i].pool.visible = false;
    for (const k in n) {
      meshes[k].count = n[k];
      meshes[k].instanceMatrix.needsUpdate = true;
    }
    return occ;
  }
  function setGates(occ, approach, dt) {
    let shut = 0;
    for (const g of gates) {
      const closed = occ.some(({ dir, front, rear, speed }) => {
        if (g.at >= Math.min(front, rear) - 15 && g.at <= Math.max(front, rear) + 15) return true;
        const ahead = dir === "northbound" ? g.at - front : front - g.at;
        return ahead > 0 && ahead < Math.max(speed, 15) * approach;
      });
      if (closed && g.gated) shut++;
      const target = closed ? 0 : Math.PI / 2;
      g.angle += Math.sign(target - g.angle) * Math.min(Math.abs(target - g.angle), dt * 2);
      g.pivot.rotation.x = -g.angle;
      g.lamp.visible = closed && Math.floor(performance.now() / 450) % 2 === 0;
    }
    return shut / 2;
  }

  // The clock follows local time unless a page drives it (setClock).
  let clock = null, speed = 1, playing = true, lastReal = performance.now(), gateSeconds = 0, gateWindow = 0, gateLastHour = null;
  let lastTrains = [];
  // A story page can place one train by hand (setHero): its front at a distance along the northbound
  // track, in place of the timetable. Its speed comes from how fast that distance changes.
  let hero = null, heroPrev = null, heroSpeed = 0, heroKind = { kind: "emu", cars: 2 }, heroHidden = false;
  const trainLength = (kind, cars) => (kind === "freight" ? 60 + (cars || 4) * 53 : kind === "cr" ? 67 + (cars || 5) * 87 : (cars || 2) * 88);
  regrade();
  build(proposals[new URLSearchParams(location.search).get("gjplan")] || proposals["cra-core"]);
  group.visible = false;
  scene.add(group);
  return {
    group,
    proposals: story.proposals,
    get visible() { return group.visible; },
    set visible(x) { group.visible = x; },
    get proposal() { return proposal; },
    setLandmark(spec) {
      landmark.set(spec);
    },
    setNight(on) {
      night = !!on;
    },
    setWalkshed(on) {
      walkshed.visible = !!on;
    },
    setProposal(id) {
      if (proposals[id] && proposal?.id !== id) {
        build(proposals[id]);
        gateSeconds = gateWindow = 0;
        gateLastHour = null;
      }
    },
    setClock({ minute, rate, play } = {}) {
      if (minute != null) clock = minute;
      if (rate != null) speed = rate;
      if (play != null) playing = play;
    },
    // kind and cars pick the train drawn: "emu" (the 2024 plans), "cr" (2012) or "freight" (today).
    // hidden: leave the train undrawn, for a camera inside it.
    setHero(at, kind = "emu", cars, hidden = false) {
      heroHidden = hidden;
      if (at == null) {
        hero = null;
        return;
      }
      hero = Math.max(0, Math.min(L + 900, at));
      heroKind = { kind, cars: cars || (kind === "emu" ? 2 : kind === "cr" ? 5 : 4) };
    },
    // Where the hand-placed train is: its middle, a point ahead and its heading (clockwise from north).
    heroView() {
      if (hero == null) return null;
      const len = trainLength(heroKind.kind, heroKind.cars), cm = tracks.cumN, ln = tracks.northbound;
      const mid = along(ln, cm, Math.max(0, hero - len / 2)), a = along(ln, cm, Math.max(0, hero - len)), b = along(ln, cm, hero);
      // The front, and a point down the track for a view from the cab.
      return { mid, front: b, ahead: along(ln, cm, hero + 220), heading: Math.atan2(b[0] - a[0], b[1] - a[1]) };
    },
    // A point near the hand-placed train for an eye camera: off feet along the track from its front
    // (negative is back along the train), lat feet to the right of travel, at height h.
    heroPoint(off, lat = 0, h = 0) {
      if (hero == null) return null;
      const cm = tracks.cumN, ln = tracks.northbound, d = Math.max(0, hero + off);
      const a = along(ln, cm, d - 2), b = along(ln, cm, d + 2), p = along(ln, cm, d);
      const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
      return [p[0] + (dy / l) * lat, h + grade(centerAt("northbound", d)), -(p[1] - (dx / l) * lat)];
    },
    get heroLength() {
      return trainLength(heroKind.kind, heroKind.cars);
    },
    // The train nearest the middle of Cambridge, for a camera to follow: its middle and heading.
    trainView() {
      if (!lastTrains.length) return null;
      const t = lastTrains.reduce((a, b) => (Math.abs(b.head - L / 2) < Math.abs(a.head - L / 2) ? b : a));
      const len = t.kind === "freight" ? 60 + (t.cars || 4) * 53 : t.kind === "cr" ? 67 + (t.cars || 5) * 87 : (t.cars || 2) * 88;
      const ln = tracks[t.dir], cm = t.dir === "northbound" ? tracks.cumN : tracks.cumS;
      const mid = along(ln, cm, Math.max(0, t.head - len / 2)), a = along(ln, cm, Math.max(0, t.head - len)), b = along(ln, cm, t.head);
      return { mid, heading: Math.atan2(b[0] - a[0], b[1] - a[1]) };
    },
    // The lead train's front, for riding along.
    lead() {
      const t = lastTrains.find((x) => x.kind === "emu") || lastTrains[0];
      if (!t) return null;
      const ln = tracks[t.dir], cm = t.dir === "northbound" ? tracks.cumN : tracks.cumS;
      return { at: along(ln, cm, t.head + 2), ahead: along(ln, cm, t.head + 160) };
    },
    status() {
      return { minute: clock ?? minutesNow(), trains: lastTrains.length, gateMinutes: gateLastHour, proposal: proposal.id, playing, speed };
    },
    update() {
      // Terrain arrives after the line on a fresh load, and the level view turns it off and on.
      const t = terrain();
      if (t !== gradedWith || !!t?.enabled !== gradedOn) {
        regrade();
        build(proposal);
      }
      const now = performance.now(), dt = Math.min(0.1, (now - lastReal) / 1000);
      lastReal = now;
      if (clock == null) clock = minutesNow();
      else if (playing) clock = (clock + (dt * speed) / 60 + 1440) % 1440;
      if (hero != null) {
        heroSpeed = heroPrev == null ? 0 : Math.abs(hero - heroPrev) / Math.max(dt, 1e-3);
        heroPrev = hero;
        lastTrains = [{ dir: "northbound", head: hero, speed: heroSpeed, kind: heroKind.kind, cars: heroKind.cars }];
      } else {
        heroPrev = null;
        lastTrains = trainsAt(proposal, stationsFor(proposal), L, clock);
      }
      const occ = place(lastTrains);
      if (hero != null && heroHidden) for (const m of Object.values(meshes)) m.count = 0;
      const shut = setGates(occ, proposal.gateApproachSec || 30, dt * Math.min(8, Math.max(1, speed)));
      // Minutes of gates down per crossing, over each simulated hour.
      const simDt = playing ? dt * speed : 0;
      gateSeconds += simDt * (shut / gj.crossings.length);
      gateWindow += simDt;
      if (gateWindow >= 3600) {
        gateLastHour = gateSeconds / 60;
        gateSeconds = gateWindow = 0;
      }
      return lastTrains.length;
    },
  };
}
