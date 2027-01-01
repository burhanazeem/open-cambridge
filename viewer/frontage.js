// Wall-local architectural relief. The underlying mesh and all parcel calculations
// remain separate. Every small detail is instanced and picks back to its source row.
import { longfellowFront } from "./longfellow.js";
import * as T from "three";
import { finishNow } from "./slices.mjs";
import { summerPreview } from "./summer-preview.mjs";
import { fadeTrim, flatWindowDistance, projectedTrim } from "./window-mask.mjs";
import { seasonalUnits, windowUnit } from "./window-units.mjs";
import { trimCells, trimShapes } from "./trim-cells.mjs";
import { detailBay, belt } from "./details.js";
import { storefront } from "./shop.js";
import { streetDirection, wallSupports, shopClearance } from "./entry.js";
import { supportedRuns } from "./wall-runs.mjs";
import { wallDirection } from "./district-frames.mjs";
import { keepShader } from "./window-sky.js";
import { HOME, SHOP, OFFICE, instanceRooms } from "./rooms.js";
import { deepBay, entryReveal, depthLimits } from "./depth.js";
import { homeWindow, joinHomeWalls, windowProfile, profileFinish } from "./residential-windows.mjs";
import { canvasProfile, opal, workFinish, fittedShop, workDoor, workBay, workCourse, mixedFrame } from "./commercial-front.mjs";

// A parcel use alone does not identify a shop. Require a matching assessment
// category, a clear parcel association, and a plausible wall on the named street.
const retail = new Set(["RETAIL-STORE", "RESTAURANT", "MARKET", "FAST-FOOD-RS", "COM SHOP CTR"]);
const mixed = new Set(["MIX NBHD CTR W/RES", "MIX NBHD CTR W/COM"]);
export function shopEvidence(b) {
  if (b.residential || b[2] !== "BLDG" || !b[8]?.[3] || !(b[5]?.[0]?.[1] >= 85)) return false;
  const ground = b.use === "Residential with Ground Floor Commercial";
  const commercial = b.use === "Commercial" || b.use === "Commercial with Residential";
  const category = b[7]?.[1];
  if (((commercial || ground) && retail.has(category)) || (ground && mixed.has(category))) return true;
  // A food permit can also describe a canteen inside an office, club, hotel
  // or factory. Only use it with ground-floor use or a mixed-center assessment.
  return !!(b.workDetail?.permit && (ground || (commercial && mixed.has(category))) &&
    ["food", "mixed", "retail"].includes(b.workDetail.kind));
}

export function shopWall(b, planes, faces, streets, style, lobby = false) {
  if (!streets?.paths) return;
  if (lobby) {
    // A neutral entrance is not a shop. Still require a strong parcel match
    // and a compatible ground storey before considering a door.
    if (!b.workDetail || b.residential || b[2] !== "BLDG" || !(b[5]?.[0]?.[1] >= 85) ||
        ((b.workDetail.kind === "mixed" || b.homeDetail) &&
          b.use !== "Residential with Ground Floor Commercial")) return;
  } else if (!shopEvidence(b)) return;
  const cx = (b.box[0] + b.box[2]) * 0.5,
    cy = (b.box[1] + b.box[3]) * 0.5;
  const road = streetDirection(streets, cx, cy, b.address);
  if (!road?.named) return;
  let selected;
  for (const [reg, tris] of planes) {
    const w = reg.max - reg.min,
      span = w - 0.52,
      end = reg.cut;
    if (reg.lo > 0.36 || span < 7.2 || span > (lobby ? 175 : 56) || end < 9.8 ||
        (b.workDetail && reg.avenue)) continue;
    const [px, py] = tris[0][0][0],
      d = px * reg.nx + py * reg.ny;
    if (tris.some(([ps]) => ps.some((p) => Math.abs(p[0] * reg.nx + p[1] * reg.ny - d) > 0.045)))
      continue;
    const side = Math.sign(d - cx * reg.nx - cy * reg.ny) || 1,
      u = reg.nx * side,
      v = reg.ny * side;
    const alignment = u * road.dx + v * road.dy;
    if (alignment < 0.865) continue;
    const center = (reg.max + reg.min) / 2,
      X = d * reg.nx + reg.ny * center,
      Y = d * reg.ny - reg.nx * center;
    const front = (X - cx) * road.dx + (Y - cy) * road.dy;
    const cross = Math.abs((X - cx) * road.dy - (Y - cy) * road.dx);
    if (front < 3 || road.d - front < 8 || road.d - front > 55) continue;
    const low = style.kind === "wood" && end > 14 ? 1.75 : 0.65;
    const levels = Math.max(1, Math.min(20, Math.round((end - 0.65) / reg.band)));
    const h = (end - low - 0.05) / levels;
    const height = Math.min(13.6, low + h - 0.57);
    if (h < 5.8 || height < 9.25 || !wallSupports(tris, center, span, height + 0.36)) continue;
    const count = Math.ceil(span / 14.5),
      slot = span / count;
    let ok = true;
    for (let i = 0; i < count; i++) {
      const a = slot * (i + 0.5) - span * 0.5;
      const site = { reg, u, v, X: X - v * a, Y: Y + u * a, top: height + 0.36 };
      if (shopClearance(streets, faces, site, slot * 0.5) < 1.7) {
        ok = false;
        break;
      }
    }
    const score = front + alignment * 25 + Math.min(span, 27) * 0.26 - cross * 0.38;
    if (ok && (!selected || score > selected.score))
      selected = { reg, center, count, slot, height, score };
  }
  return selected;
}
const paints = [
  "#f1eee1",
  "#bbcbc9",
  "#c4bcad",
  "#8d9c93",
  "#b5bbc1",
  "#d5cfb8",
  "#9eacb6",
  "#ece7d8",
  "#d9c6b7",
  "#a6aba3",
  "#d6d9d5",
  "#768d9c",
  "#f0d59f",
  "#637a85",
  "#8e9b89",
  "#b9b9ab",
  "#8094ac",
];
const palettes = new Map();
function color(c) {
  if (!palettes.has(c)) palettes.set(c, new T.Color(c));
  return palettes.get(c);
}
export function frontageStyle(b, key, paint) {
  const seed = Math.imul(b[4], 2654435761) >>> 0;
  const wall = b[9]?.wall || paints[(seed >>> 10) % paints.length];
  const trim = b[9]?.trim || ["#efe8d6", "#ede6db", "#fbf8f0", "#e7e4dc"][seed % 4];
  const accent =
    b[9]?.accent || ["#3f5054", "#4f5a44", "#704738", "#354b57", "#745d50", "#454744"][seed % 6];
  const kind = key === "wood" ? "wood" : key;
  const style = { wall, trim, accent, kind, seed, year: b[7]?.[3] || 0, style: b[7]?.[1] || "" };
  return paint ? { ...style, ...paint, customPaint:true } : style;
}
// A small eased arris on instanced rails and window frames. Use the
// existing box dimensions to keep it the same width on a door and a sash.
// Ignore rounded supports, skip the glass and fade before it aliases.
function easedTrim(material) {
  const compile = material.onBeforeCompile;
  const key = material.customProgramCacheKey();
  material.customProgramCacheKey = () => key+"-arris";
  material.onBeforeCompile = function(shader, renderer) {
    compile.call(this,shader,renderer);
    const varying = "varying vec3 trimPoint,trimHalf;\n";
    shader.vertexShader = varying+shader.vertexShader.replace("#include <begin_vertex>", `
      #include <begin_vertex>
      trimHalf = vec3(1.);
      trimPoint = vec3(0.);
      #ifdef USE_INSTANCING
        if (all(greaterThan(abs(position),vec3(.4999)))) {
          vec3 sizeFt = vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
          trimPoint = position*sizeFt;
          trimHalf = .5*sizeFt+abs(normal);
        }
      #endif`);
    shader.fragmentShader = varying+shader.fragmentShader.replace("#include <opaque_fragment>", `
      vec3 rimFt = trimHalf-abs(trimPoint);
      float rim = min(rimFt.x,min(rimFt.y,rimFt.z));
      float pixelFt = length(fwidth(trimPoint));
      float roll = (1.-smoothstep(.004,.018+.48*pixelFt,rim))*(1.-smoothstep(.026,.10,pixelFt));
      float bevel = rimFt.y<=rim && trimPoint.y<0. ? -.26 : .19;
      outgoingLight *= 1.+roll*bevel;
      #include <opaque_fragment>`);
  };
}
const surfaces = new Map();
export function finish(mat) {
  if (!surfaces.has(mat)) {
    const m = keepShader(mat.clone(), mat);
    m.vertexColors = false;
    m.side = T.FrontSide;
    m.userData.shared = true;
    if (summerPreview && m.userData.architecture && !m.userData.reflective && !m.map) easedTrim(m);
    surfaces.set(mat, m);
  }
  return surfaces.get(mat);
}
// Use the backing at the window height. A high parapet on a narrow pier
// can overstate the height of a whole one-storey wall. A lintel can also
// join two wings with opposite outward directions across an open passage.
function reliefRuns(b, planes, entry, shop, lobby) {
  const additions = [];
  for (const [r, tris] of planes) {
    if (tris.length <= 2 || r === entry || r === shop || r === lobby ||
        r.lo > .35 || r.cut < 7 || r.max - r.min < 7 || r.max - r.min > 290) continue;
    let cut = r.cut;
    if (Math.round((cut - .65) / r.band) === 1) {
      // A wide horizontal edge identifies the lower roof line. Require
      // the nominal top to lack enough backing for a standard bay.
      let ledge = 0, middle;
      for (const [pts, s] of tris) for (let i = 0; i < 3; i++) {
        const j = (i + 1) % 3, z = pts[i][2];
        const lower = Math.min(z, pts[j][2]), width = Math.abs(s[i] - s[j]);
        if (z > cut - .65 || lower < 7 || width < 7) continue;
        // A long residential eave can slope a few inches. Use its
        // lower end, and only if the full bay is backed by wall below.
        const rise = Math.abs(z - pts[j][2]);
        if (rise >= .02 && !(b.residential && width >= 15 &&
            rise <= Math.min(.2, width * .01))) continue;
        if (lower >= cut * .65) ledge = Math.max(ledge, lower);
        if (rise >= .02) continue;
        // A low eave between two taller ends can suppress all the
        // middle windows. Only split at a measured horizontal edge.
        const l = Math.min(s[i], s[j]), h = Math.max(s[i], s[j]);
        if (b.residential && l - r.min >= 7 && r.max - h >= 7)
          middle = [l, h, lower];
      }
      if (middle) {
        const [l, h, eave] = middle;
        const ends = supportedRuns(tris, .5, cut - .35);
        const base = supportedRuns(tris, .5, eave - .05);
        if (ends.length === 2 && base.length === 1 &&
            Math.abs(ends[0][1] - l) < .05 && Math.abs(ends[1][0] - h) < .05 &&
            base[0][0] <= l && base[0][1] >= h) {
          planes.delete(r);
          for (const [min, max] of ends) additions.push([{ ...r, min, max }, tris]);
          additions.push([{ ...r, min: l, max: h, cut: eave }, tris]);
          continue;
        }
      }
      if (ledge && !supportedRuns(tris, .5, cut - .65).some(([a, b]) => b - a >= 5))
        cut = ledge;
    }
    if (cut === r.cut && r.hi <= cut + .05) continue;
    const spans = supportedRuns(tris, .5, cut - .05);
    if (cut === r.cut) {
      if (spans.length < 2) continue;
      // Require a through-opening and positive evidence that the wings
      // face opposite ways before changing their shared bay spacing.
      const base = supportedRuns(tris, .5, 1);
      if (base.length !== spans.length || spans.some(([a, b], i) =>
        a - base[i][0] > .05 || base[i][1] - b > .05)) continue;
      const [x, y] = tris[0][0][0], d = x * r.nx + y * r.ny;
      const sides = spans.map(([l, h]) => {
        const s = (l + h) * .5;
        return wallDirection(b, r.nx * d + r.ny * s, r.ny * d - r.nx * s, r.nx, r.ny, h - l);
      });
      if (!sides.includes(1) || !sides.includes(-1)) continue;
    } else if (!spans.some(([a, b]) => b - a >= 7)) continue;
    planes.delete(r);
    for (const [min, max] of spans)
      additions.push([{ ...r, min, max, cut }, tris]);
  }
  for (const [r, tris] of additions) planes.set(r, tris);
}

export function relief(group, mats, opts = {}) {
  // Near-wall depth (heads, sills, entrance reveals). Mobile limits follow walk.js's 700 px rule.
  const mobile = opts.mobile ?? (globalThis.innerWidth ?? 1024) < 700;
  const lim = depthLimits(mobile);
  // A new block brings different neighbors. An entrance across the street
  // must not displace the trim on a door directly in front of the camera.
  // Keep the reveal budget local to the wall batch (one batch off Walk).
  const reveals = trimCells(opts.trimCell, () => ({ count: 0 }));
  const projected = opts.windowBlend && new Set();
  const cells = trimCells(opts.trimCell),
    glass = [], cooling = [],
    footings = opts.footings ?? [],
    profiles = new Map();
  // Profiled frames have many more faces than a plain box. Give only
  // the busy profiles spatial batches so rare shapes stay a single draw.
  function profileBatches([name, items]) {
    const material = name === "opal" ? opal : profileFinish;
    if (!opts.trimCell || items.length < 400) return [[items, material, false, name]];
    const patches = trimCells(opts.trimCell * 1.5);
    for (const item of items) patches.at(item[1], item[2]).push(item);
    return Array.from(patches.lists(), patch => [patch, material, false, name]);
  }
  // Large commercial walls and small frontages use the same transform,
  // trim material and room attributes. Keep their ownership per instance.
  function include(metal, panes) {
    // Commercial relief projects over an already painted window grid.
    // Fade those added parts on the same schedule as residential trim.
    let previous;
    for (const item of metal) {
      if (projected && item[0] !== previous) projected.add(previous = item[0]);
      cells.at(item[1], item[2]).push(item);
    }
    for (const item of panes) glass.push(item);
  }
  function* flushSteps() {
    opts.weather?.(glass, footings);
    const shape = trimShapes();
    for (const [items, material, isGlass, profile] of [
      ...Array.from(cells.lists(), items => [items, mats.solid.mat, false]),
      [glass, mats.glass.mat, true],
      [cooling, mats.solid.mat, false],
      [footings, mats.brick.mat, false],
      ...[...profiles].flatMap(profileBatches),
    ]) {
      if (!items.length) continue;
      yield;
      const mesh = new T.InstancedMesh(
        isGlass ? new T.PlaneGeometry() : shape(profile, () =>
          profile === "canvas" ? canvasProfile() : !profile || profile === "opal" ? new T.BoxGeometry() :
            windowProfile(profile)),
        profile ? material : finish(material),
        items.length,
      );
      if (profile === "canvas" || profile === "opal") mesh.userData.workProfile = profile;
      else if (profile) mesh.userData.windowProfile = profile;
      const rows = (mesh.userData.instances = new Uint32Array(items.length));
      // The new instances are identity matrices. Place each face in its
      // wall's tangent frame without constructing a matrix or a new color
      // for each sash. Keep the same column order as Matrix4.set().
      const matrix = mesh.instanceMatrix.array;
      const rgb = new Float32Array(items.length * 3);
      const sky = isGlass && color("#eaf1f2"), tint = isGlass && new T.Color();
      for (let i = 0; i < items.length; i++) {
        if (i && i % 1024 === 0) yield;
        const [row, X, Y, H, nx, ny, w, h, d, c] = items[i];
        const j = i * 16;
        matrix[j] = -ny * w;
        matrix[j + 2] = -nx * w;
        matrix[j + 5] = h;
        matrix[j + 8] = nx * d;
        matrix[j + 10] = -ny * d;
        matrix[j + 12] = X;
        matrix[j + 13] = H;
        matrix[j + 14] = -Y;
        const col = isGlass ? tint.copy(color(c)).lerp(sky, .67) : color(c);
        rgb[3 * i] = col.r;
        rgb[3 * i + 1] = col.g;
        rgb[3 * i + 2] = col.b;
        rows[i] = row;
      }
      mesh.instanceColor = new T.InstancedBufferAttribute(rgb, 3);
      if (items === cooling) {
        // Keep the window-distance fade, with visibility owned by the season.
        if (projected) fadeTrim(mesh, new Uint8Array(rows.length).fill(1), flatWindowDistance);
        group.userData.windowUnits = seasonalUnits(mesh, rows);
      } else if (projected && items !== footings) projectedTrim(group, mesh, rows, projected);
      if (isGlass) {
        // Every pane knows which room it looks into. Both sashes of a window share one.
        const { room, pane } = instanceRooms(items.map((q) => q[10]), items.map((q) => q[11]));
        mesh.geometry.setAttribute("room", room);
        mesh.geometry.setAttribute("pane", pane);
      }
      mesh.instanceMatrix.needsUpdate = true;
      mesh.castShadow = !isGlass && profile !== "opal";
      mesh.receiveShadow = true;
      // Walk seats the instances on terrain and computes final bounds
      // before publication. Avoid a second scan of every matrix here.
      if (!opts.trimCell) mesh.computeBoundingSphere();
      mesh.name = isGlass ? "Glazing" : items === cooling ? "Illustrated window air conditioners" : "Architectural trim";
      group.add(mesh);
    }
  }
  function building(b, faces, levels, site, style, dist, streets, adjoining, mask, cool = false) {
    if (projected) projected.add(b[4]);
    const row = b[4],
      cx = (b.box[0] + b.box[2]) / 2,
      cy = (b.box[1] + b.box[3]) / 2;
    const blocks = cells.at(cx, cy);
    const planes = new Map();
    for (const [pts, s, r] of faces) {
      if (!planes.has(r)) planes.set(r, []);
      planes.get(r).push([pts, s]);
    }
    const work = b.workDetail && !b.residential && b[2] === "BLDG" ? b.workDetail : null;
    const trim = (b.homeDetail ? opts.residential : undefined) ?? opts.trim ?? 105;
    const scheme = work && workFinish(style, work);
    const stats = work && { bays: 0, doors: 0, awnings: 0, lights: 0, courses: 0 };
    const choose = !site && dist < (opts.shop ?? 155);
    let shop = choose ? shopWall(b, planes, faces, streets, style) : null;
    const beforeJoin = planes.size;
    if (b.homeDetail || work) joinHomeWalls(planes, site?.reg, shop?.reg);
    if (work && choose && !shop && planes.size < beforeJoin) {
      shop = shopWall(b, planes, faces, streets, style);
    }
    const lobby = work && choose && !shop && shopWall(b, planes, faces, streets, style, true);
    // A broad mixed-use frontage can support glazing even if there is no
    // safe place to project a canopy. Require the explicit ground-floor
    // category and the addressed street. Never infer a shop or door here.
    const street = work && !site && streets?.paths && b[5]?.[0]?.[1] >= 85 &&
      b.use === "Residential with Ground Floor Commercial" &&
      streetDirection(streets, cx, cy, b.address);
    let placed = 0;
    // Centroids of the two south dormer front faces from tile E-3. Each face
    // has multiple nearly parallel triangles, so mark one window per dormer.
    if (
      row === 8639 &&
      b[0] === "288-1" &&
      b[6]?.[0] === "2010-04-14" &&
      b[9]?.name === "Longfellow House"
    ) {
      for (const [X, Y] of [
        [-3904.15, -422.6],
        [-3875.83, -432.45],
      ]) {
        const nx = -0.344,
          ny = -0.939;
        const draw = (a, z, k, u, v, dep, c, arr = blocks) =>
          arr.push([row, X - ny * a + nx * k, Y + nx * a + ny * k, 31.52 + z, nx, ny, u, v, dep, c,
            [9, 8.5, X, HOME], [a, z + 4.4, u, v]]);
        draw(0, 0, 0.15, 3.85, 4.95, 0.33, style.trim);
        for (const t of [-1, 1]) {
          draw(0, t * 1.07, 0.354, 3.18, 2.11, 1, "#314954", glass);
          draw(t * 0.55, 0, 0.36, 0.078, 4.35, 0.105, style.trim);
          draw(0, t * 1.07, 0.37, 3.26, 0.091, 0.1, style.trim);
        }
        draw(0, 0, 0.38, 3.28, 0.16, 0.12, style.trim);
        draw(0, -2.45, 0.3, 4.18, 0.22, 0.72, style.trim);
        placed++;
      }
    }
    reliefRuns(b, planes, site?.reg, shop?.reg, lobby?.reg);
    for (const [r, tris] of planes) {
      const w = r.max - r.min,
        end = r.cut;
      if (r.lo > 3 || w < 2 || end < 5 || w > 290) continue;
      // Detached runs can inherit their normal from a slightly different
      // wing. Centre the projection on this run, preserving the wall fit.
      const [x, y] = tris[0][0][0];
      let d = x * r.nx + y * r.ny;
      let back = d, face = d;
      for (const [pts] of tris) for (const p of pts) {
        const offset = p[0] * r.nx + p[1] * r.ny;
        back = Math.min(back, offset);
        face = Math.max(face, offset);
      }
      if (d - back > .055 || face - d > .055) {
        if ((face - back) * .5 > .038) continue;
        d = (back + face) * .5;
      }
      // The bounding-box centre can be in a courtyard or outside an L-shaped
      // house. Test the footprint on both sides before placing the glazing.
      const center = (r.min + r.max) / 2;
      const side = wallDirection(b, d * r.nx + r.ny * center, d * r.ny - r.nx * center, r.nx, r.ny, w)
          ?? (Math.sign(d - cx * r.nx - cy * r.ny) || 1),
        nx = side * r.nx,
        ny = side * r.ny;
      // Pane size, spacing and sash colors belong to the opening. Keep
      // them for its entire lifetime, including on low apartment blocks.
      const near = dist < Math.max(trim, opts.windows ?? 0),
        front = site ? nx * site.u + ny * site.v > 0.6 : true;
      const low = style.kind === "wood" && end > 14 ? 1.75 : 0.65;
      const count = Math.max(1, Math.min(20, Math.round((end - 0.65) / r.band)));
      const bh = (end - low - 0.05) / count;
      if (bh < 5.8) continue;
      const covered = (a, z) =>
        tris.some(([ps, s]) => {
          let above = false,
            below = false;
          for (let i = 0; i < 3; i++) {
            const j = (i + 1) % 3;
            const v = (s[j] - s[i]) * (z - ps[i][2]) - (ps[j][2] - ps[i][2]) * (a - s[i]);
            if (v > 0.01) above = true;
            else if (v < -0.01) below = true;
          }
          return !above || !below;
        });
      let mid = center,
        bottom = low;
      const residential = b.residential || b.homeWing;
      const kind = style.kind === "glass" || style.kind === "metal" || !residential ? OFFICE : HOME;
      let room = null, candidate = null;
      function put(arr, a, h, depth, width, height, thick, c) {
        if (
          width <= 0 ||
          height <= 0 ||
          thick <= 0 ||
          !Number.isFinite(a + h + depth + width + height + thick)
        )
          return;
        const t = mid - side * a;
        const X = r.nx * d + r.ny * t + nx * depth;
        const Y = r.ny * d - r.nx * t + ny * depth;
        const part = [
          row,
          X,
          Y,
          bottom + h,
          nx,
          ny,
          width,
          height,
          thick,
          c,
          ...(arr === glass ? [room ?? [width + 4.5, bh, row + mid, kind], [room ? a : 0, h, width, height]] : []),
        ];
        arr ??= cells.at(X, Y);
        if (candidate) candidate.push([arr,part]);
        else arr.push(part);
      }
      const box = (a, z, k, u, v, w, c, profile) => {
        if (profile && !profiles.has(profile)) profiles.set(profile, []);
        put(profile ? profiles.get(profile) : null, a, z, k, u, v, w, c);
      };
      const pane = (a, z, k, u, v, c) => put(glass, a, z, k, u, v, 1, c);
      const whole = (z, l = r.min + 0.1, h = r.max - 0.1) =>
        covered(l, z) && covered(h, z) && covered((l + h) / 2, z);
      const retailWall = shop?.reg === r;
      const entranceWall = lobby?.reg === r;
      const offset = side * (d - cx * r.nx - cy * r.ny);
      const publicFront = street?.named && r.lo <= .36 && offset > 3 &&
        nx * street.dx + ny * street.dy >= .865 && street.d - offset >= 8 && street.d - offset < 55;
      // Seat the lobby at the threshold instead of continuing a raised
      // water table through the doors. Terrain extends this course downhill.
      if (entranceWall) put(footings, 0, .152-low, .04, w-.52, .31, .13, scheme.cap);
      if (!retailWall && !entranceWall && whole(0.65) && w < 120) {
        put(footings, 0, -low * 0.5, 0.04, w, low, 0.13, "#d0b6ab");
        box(0, 0.04, 0.09, w, 0.16, 0.2, style.trim);
        if (near && style.kind === "wood" && whole(end - 0.35)) {
          for (const sn of [-1, 1])
            box(sn * (w / 2 - 0.12), (end - low) * 0.5, 0.055, 0.28, end - low, 0.14, style.trim);
        }
      }
      if (work?.kind === "mixed" && !site && !retailWall && !entranceWall && !r.avenue &&
          w >= 9 && w <= 110 && count >= 2 && r.lo < .35 &&
          whole(end-.25) && whole(end-1.3) && wallSupports(tris, mid, w-.15, end-.16)) {
        mixedFrame(style, scheme, box, w, end-low, near);
        stats.frames = (stats.frames || 0) + 1;
      }
      if (row === 8639 && b[9]?.name === "Longfellow House") {
        const bays = longfellowFront({
          width: w,
          end,
          nx,
          ny,
          box,
          pane,
          style,
          east: r.nx * d + r.ny * mid + 3889,
        });
        if (bays !== null) {
          placed += bays;
          continue;
        }
      }
      if (site && r === site.reg && near && dist < lim.entryFt + (opts.overlap ?? 0)) {
        const bucket = reveals.at(cx, cy);
        if (bucket.count < lim.maxEntries) {
          mid = site.center;
          bottom = 0;
          if (entryReveal(site, box, style.trim, lim)) bucket.count++;
        }
      }
      const p = {
        ...style,
        front,
        quality: near ? 1 : 0,
        height: Math.min(14, Math.max(6, bh)),
        levels: count,
      };
      for (let level = 0; level < count; level++) {
        bottom = low + level * bh;
        mid = (r.min + r.max) * 0.5;
        p.story = level;
        p.width = w;
        if (retailWall && level === 0) {
          // Replace one wall's ground-floor bays. Continuous footing reaches
          // the lowest terrain plane. Exactly one bay receives the door.
          const { slot, height, count: n, center } = shop;
          bottom = 0.31;
          box(0, -0.285, 0.12, slot * n, 0.59, 0.28, "#89847a");
          const start = glass.length;
          for (let j = 0; j < n; j++) {
            mid = center - side * (j + 0.5 - n * 0.5) * slot;
            room = [slot - 0.1, height, (style.seed % 997) + j * 7.3, SHOP];
            const shopBay = {
              ...p,
              width: slot - 0.04,
              height,
              seed: style.seed + j * 71,
              door: j === Math.floor(n / 2),
              fittedAwning: !!work,
            };
            storefront(shopBay, box, pane);
            if (work) fittedShop(shopBay, scheme, box, stats);
          }
          if (work) {
            stats.bays += n;
            stats.doors++;
          }
          room = null;
          b.shop = { bays: n, panes: glass.length - start, doors: 1 };
          continue;
        }
        const top = bottom + bh,
          entry = site && r === site.reg && bottom < site.top + 0.2;
        if (whole(top - 0.45) && w > 3 && w < 135 && (!entry || site.top < top - 0.9)) {
          if (work && !entry && !r.avenue && level === 0 && (count > 1 || work.kind === "mixed") && whole(top - .1)) {
            workCourse({ ...p, height: bh }, scheme, box, near);
            stats.courses++;
          } else belt({ ...p, height: bh }, box);
        }
        const ranges = entry
          ? [
              [r.min, site.center - site.radius - 0.22],
              [site.center + site.radius + 0.22, r.max],
            ]
          : [[r.min, r.max]];
        for (const [l, h] of ranges) {
          const size = h - l;
          if (size < 3.5) continue;
          const n = Math.max(1, Math.round(size / (style.kind === "glass" ? 6.5 : 8.1)));
          const slot = size / n;
          for (let i = 0; i < n; i++) {
            mid = l + slot * (i + 0.5);
            p.width = Math.min(10.9, slot - 0.22);
            if (p.width < 3.2) continue;
            const commercial = work && !r.avenue && ((work.kind !== "mixed" && !b.homeDetail) ||
              ((entranceWall || publicFront) && level === 0));
            const supported = span => whole(bottom + .7, mid - span, mid + span) &&
              whole(bottom + bh / 2, mid - span, mid + span) &&
              whole(top - .65, mid - span, mid + span);
            const wide = commercial && supported(p.width * .5);
            if (!wide && !supported(Math.min(2.32, p.width * .445))) continue;
            // Hold a complete bay while testing an overlapping wall
            // on this solid or a neighboring building. Its sash may
            // still fit between a corner and the end of this run.
            if (mask || adjoining?.blocked(r.nx*d+r.ny*mid,r.ny*d-r.nx*mid,nx,ny,
                p.width+.12,bottom+.75,.77)) candidate=[];
            p.seed = (style.seed + level * 109 + i * 31) >>> 0;
            room = [Math.max(slot - 0.3, p.width), bh, (p.seed % 9973) * 0.37, kind];
            // Keep the projected sill, cap and their mouldings at the same
            // depth throughout the high-detail part of the wall.
            const enhanced = p.quality && dist < Math.max(lim.bayFt + (opts.overlap ?? 0), opts.finish ?? 0);
            const firstPane = glass.length;
            if (wide) {
              const [ex, ey] = opts.eye || [cx, cy];
              const close = near && Math.hypot(r.nx*d+r.ny*mid-ex, r.ny*d-r.nx*mid-ey, bottom) <
                (opts.finish ?? (mobile ? 60 : 110));
              if (entranceWall && level === 0 && i === Math.floor(n/2)) {
                bottom = .31;
                room[1] = lobby.height;
                workDoor({ ...p, height: lobby.height }, scheme, box, pane, stats);
                bottom = low;
              } else {
                workBay({ ...p, height: Math.min(14,bh) }, scheme, box, pane, close);
              }
              stats.bays++;
            } else if (b.homeDetail && (p.quality || candidate)) {
              const [ex, ey] = opts.eye || [cx, cy];
              const range = Math.hypot(r.nx*d+r.ny*mid-ex, r.ny*d-r.nx*mid-ey, bottom);
              // The coarser sash can be wider than the close-up sash.
              // Use one outline at both distances next to a party wall.
              homeWindow(p.quality ? p : { ...p, quality:1 }, style.seed, box, pane,
                enhanced ? lim : null, near && range < (opts.finish ?? (mobile ? 60 : 110)));
            } else {
              const deep = enhanced ? deepBay(box, pane, lim) : null;
              detailBay(p, deep ? deep.box : box, deep ? deep.pane : pane);
              deep?.flush();
            }
            room = null;
            if (candidate) {
              const parts=candidate;
              candidate=null;
              if (mask && !mask.fit(r,d,parts,glass,site)) continue;
              if (adjoining && parts.some(([target,part])=>target===glass && adjoining.covered(part))) continue;
              for (const [target,part] of parts) target.push(part);
            }
            if (cool && level === 1 && front && !commercial && site?.reg === r &&
                Math.abs(mid - site.center) > site.radius + 2 &&
                windowUnit(cooling, glass, firstPane, adjoining)) cool = false;
            placed++;
          }
        }
      }
    }
    if (stats && (stats.bays || stats.courses || stats.frames)) b.workFront = stats;
    return placed;
  }
  return { building, include, flushSteps, flush: () => finishNow(flushSteps()) };
}
