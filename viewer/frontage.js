// Wall-local architectural relief. The underlying mesh and all parcel calculations
// remain separate. Every small detail is instanced and picks back to its source row.
import { longfellowFront } from "./longfellow.js";
import * as T from "three";
import { detailBay, belt } from "./details.js";
import { storefront } from "./shop.js";
import { streetDirection, wallSupports, shopClearance } from "./entry.js";
import { keepShader } from "./window-sky.js";
import { HOME, SHOP, OFFICE, instanceRooms } from "./rooms.js";
import { deepBay, entryReveal, depthLimits } from "./depth.js";

// A parcel use alone does not identify a shop. Require a matching assessment
// category, a clear parcel association, and a plausible wall on the named street.
const retail = new Set(["RETAIL-STORE", "RESTAURANT", "MARKET", "FAST-FOOD-RS", "COM SHOP CTR"]);
const mixed = new Set(["MIX NBHD CTR W/RES", "MIX NBHD CTR W/COM"]);
export function shopEvidence(b) {
  if (b.residential || b[2] !== "BLDG" || !b[8]?.[3] || !(b[5]?.[0]?.[1] >= 85)) return false;
  const ground = b.use === "Residential with Ground Floor Commercial";
  const commercial = b.use === "Commercial" || b.use === "Commercial with Residential";
  return ((commercial || ground) && retail.has(b[7]?.[1])) || (ground && mixed.has(b[7]?.[1]));
}

export function shopWall(b, planes, faces, streets, style) {
  if (!streets?.paths || !shopEvidence(b)) return;
  const cx = (b.box[0] + b.box[2]) * 0.5,
    cy = (b.box[1] + b.box[3]) * 0.5;
  const road = streetDirection(streets, cx, cy, b.address);
  if (!road?.named) return;
  let selected;
  for (const [reg, tris] of planes) {
    const w = reg.max - reg.min,
      span = w - 0.52,
      end = reg.cut;
    if (reg.lo > 0.36 || span < 7.2 || span > 56 || end < 9.8) continue;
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
export function frontageStyle(b, key) {
  const seed = Math.imul(b[4], 2654435761) >>> 0;
  const wall = b[9]?.wall || paints[(seed >>> 10) % paints.length];
  const trim = b[9]?.trim || ["#efe8d6", "#ede6db", "#fbf8f0", "#e7e4dc"][seed % 4];
  const accent =
    b[9]?.accent || ["#3f5054", "#4f5a44", "#704738", "#354b57", "#745d50", "#454744"][seed % 6];
  const kind = key === "wood" ? "wood" : key;
  return { wall, trim, accent, kind, seed, year: b[7]?.[3] || 0, style: b[7]?.[1] || "" };
}
const surfaces = new Map();
export function finish(mat) {
  if (!surfaces.has(mat)) {
    const m = keepShader(mat.clone(), mat);
    m.vertexColors = false;
    m.side = T.FrontSide;
    m.userData.shared = true;
    surfaces.set(mat, m);
  }
  return surfaces.get(mat);
}
export function relief(group, mats, opts = {}) {
  // Near-wall depth (heads, sills, entrance reveals). Mobile limits follow walk.js's 700 px rule.
  const lim = depthLimits(opts.mobile ?? (globalThis.innerWidth ?? 1024) < 700);
  let entries = 0;
  const blocks = [],
    glass = [],
    footings = [];
  function flush() {
    for (const [items, material, isGlass] of [
      [blocks, mats.solid.mat, false],
      [glass, mats.glass.mat, true],
      [footings, mats.brick.mat, false],
    ]) {
      if (!items.length) continue;
      const mesh = new T.InstancedMesh(
        isGlass ? new T.PlaneGeometry() : new T.BoxGeometry(),
        finish(material),
        items.length,
      );
      const rows = (mesh.userData.instances = new Uint32Array(items.length));
      const m = new T.Matrix4();
      for (let i = 0; i < items.length; i++) {
        const [row, X, Y, H, nx, ny, w, h, d, c] = items[i];
        m.set(-ny * w, 0, nx * d, X, 0, h, 0, H, -nx * w, 0, -ny * d, -Y, 0, 0, 0, 1);
        mesh.setMatrixAt(i, m);
        mesh.setColorAt(i, isGlass ? color(c).clone().lerp(color("#eaf1f2"), 0.67) : color(c));
        rows[i] = row;
      }
      if (isGlass) {
        // Every pane knows which room it looks into. Both sashes of a window share one.
        const { room, pane } = instanceRooms(items.map((q) => q[10]), items.map((q) => q[11]));
        mesh.geometry.setAttribute("room", room);
        mesh.geometry.setAttribute("pane", pane);
      }
      mesh.instanceMatrix.needsUpdate = true;
      mesh.castShadow = !isGlass;
      mesh.receiveShadow = true;
      mesh.computeBoundingSphere();
      mesh.name = isGlass ? "Glazing" : "Architectural trim";
      group.add(mesh);
    }
  }
  function building(b, faces, levels, site, style, dist, streets) {
    const row = b[4],
      cx = (b.box[0] + b.box[2]) / 2,
      cy = (b.box[1] + b.box[3]) / 2;
    const planes = new Map();
    for (const [pts, s, r] of faces) {
      if (!planes.has(r)) planes.set(r, []);
      planes.get(r).push([pts, s]);
    }
    const shop = !site && dist < 155 ? shopWall(b, planes, faces, streets, style) : null;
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
    for (const [r, tris] of planes) {
      const w = r.max - r.min,
        end = r.cut;
      if (r.lo > 3 || w < 2 || end < 5 || w > 290) continue;
      const [x, y] = tris[0][0][0],
        d = x * r.nx + y * r.ny;
      if (tris.some(([ps]) => ps.some((p) => Math.abs(p[0] * r.nx + p[1] * r.ny - d) > 0.055)))
        continue;
      const side = Math.sign(d - cx * r.nx - cy * r.ny) || 1,
        nx = side * r.nx,
        ny = side * r.ny;
      // Use the side facing away from the building center for the relief.
      const near = dist < 105,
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
      let mid = (r.min + r.max) / 2,
        bottom = low;
      const kind = style.kind === "glass" || style.kind === "metal" || !b.residential ? OFFICE : HOME;
      let room = null;
      function put(arr, a, h, depth, width, height, thick, c) {
        if (
          width <= 0 ||
          height <= 0 ||
          thick <= 0 ||
          !Number.isFinite(a + h + depth + width + height + thick)
        )
          return;
        const t = mid - side * a;
        arr.push([
          row,
          r.nx * d + r.ny * t + nx * depth,
          r.ny * d - r.nx * t + ny * depth,
          bottom + h,
          nx,
          ny,
          width,
          height,
          thick,
          c,
          ...(arr === glass ? [room ?? [width + 4.5, bh, row + mid, kind], [room ? a : 0, h, width, height]] : []),
        ]);
      }
      const box = (a, z, k, u, v, w, c) => put(blocks, a, z, k, u, v, w, c);
      const pane = (a, z, k, u, v, c) => put(glass, a, z, k, u, v, 1, c);
      const whole = (z, l = r.min + 0.1, h = r.max - 0.1) =>
        covered(l, z) && covered(h, z) && covered((l + h) / 2, z);
      const retailWall = shop?.reg === r;
      if (!retailWall && whole(0.65) && w < 120) {
        put(footings, 0, -low * 0.5, 0.04, w, low, 0.13, "#d0b6ab");
        box(0, 0.04, 0.09, w, 0.16, 0.2, style.trim);
        if (near && style.kind === "wood" && whole(end - 0.35)) {
          for (const sn of [-1, 1])
            box(sn * (w / 2 - 0.12), (end - low) * 0.5, 0.055, 0.28, end - low, 0.14, style.trim);
        }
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
      if (site && r === site.reg && near && dist < lim.entryFt && entries < lim.maxEntries) {
        mid = site.center;
        bottom = 0;
        if (entryReveal(site, box, style.trim, lim)) entries++;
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
            storefront(
              {
                ...p,
                width: slot - 0.04,
                height,
                seed: style.seed + j * 71,
                door: j === Math.floor(n / 2),
              },
              box,
              pane,
            );
          }
          room = null;
          b.shop = { bays: n, panes: glass.length - start, doors: 1 };
          continue;
        }
        const top = bottom + bh,
          entry = site && r === site.reg && bottom < site.top + 0.2;
        if (whole(top - 0.45) && w > 3 && w < 135 && (!entry || site.top < top - 0.9)) {
          belt({ ...p, height: bh }, box);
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
            const span = Math.min(2.32, p.width * 0.445);
            if (
              ![bottom + 0.7, bottom + bh / 2, top - 0.65].every((z) =>
                whole(z, mid - span, mid + span),
              )
            )
              continue;
            p.seed = (style.seed + level * 109 + i * 31) >>> 0;
            room = [Math.max(slot - 0.3, p.width), bh, (p.seed % 9973) * 0.37, kind];
            const deep = p.quality && dist < lim.bayFt ? deepBay(box, pane, lim) : null;
            detailBay(p, deep ? deep.box : box, deep ? deep.pane : pane);
            deep?.flush();
            room = null;
            placed++;
          }
        }
      }
    }
    return placed;
  }
  return { building, flush };
}
