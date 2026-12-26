import { finishNow } from "./slices.mjs";
import { splitHarvard } from "./avenue-harvard.mjs";
// Street-level details on real wall planes, with a hard boundary between
// illustrations and City geometry. Nothing in this module edits a source row.
import * as T from "three";
import { wallSupports } from "./entry.js";
import { wallDirection } from "./district-frames.mjs";
import { closest, axisSegments, studyFor, illustrationHeight } from "./avenue-catalog.mjs";
import { roofField, shaded, streetShade } from "./avenue-light.mjs";
import { facadeBatches } from "./avenue-batches.mjs";
import { design } from "./avenue-design.mjs";
import { avenueBrook } from "./avenue-brook.mjs";
import { avenueTransit } from "./avenue-transit.mjs";
import { avenuePaint } from "./avenue-paint.mjs";
import { avenueBridge } from "./avenue-bridge.mjs";
import { avenueLifeSteps } from "./avenue-life.mjs";

const cache = new WeakMap();
function axis(streets) {
  if (!cache.has(streets)) cache.set(streets, axisSegments(streets.paths));
  return cache.get(streets);
}
export function avenueDistance(streets, x, y) {
  return closest(axis(streets), x, y)?.dist ?? Infinity;
}
export function onAvenue(streets, x, y, radius = 325) {
  return avenueDistance(streets, x, y) < radius;
}

function within(r, x, y) {
  let inside = false;
  for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
    if (r[i + 1] > y !== r[j + 1] > y && x < r[i] + ((r[j] - r[i]) * (y - r[i + 1])) / (r[j + 1] - r[i + 1]))
      inside = !inside;
  }
  return inside;
}

export function frontFrame(b, r, tris, lines) {
  // Straus Hall has a small notch next to the gabled end. Stop before it.
  let min = b[4] === 7623 && studyFor(b) && r.max - r.min > 165 ? r.min + 3.2 : r.min;
  // Porter's lower elevator wall ends at a step in the same plane as
  // the platform wing. Keep its original extent and street-facing centre.
  let cut = r.cut;
  if (b[4] === 11891 && studyFor(b) && tris.length === 6 && r.max - min > 90) {
    for (const [pts, s] of tris) {
      const top = Math.max(...pts.map(p => p[2]));
      if (top > 10 && top < cut) {
        min = Math.min(...s);
        cut = top;
      }
    }
  }
  const w = r.max - min,
    mid = (r.max + min) / 2;
  // Pemberton's long, low shop wing and four deeper civic/retail fronts.
  // Keep the same footprint, facing and full triangle support checks.
  const row = studyFor(b) ? b[4] : 0;
  if (w < (row === 3800 || row === 17065 || row === 17066 ? 4 : 10) || !Number.isFinite(w) || r.lo > 0.46 || r.cut < (row === 12992 ? 8.5 : 10))
    return;
  const [px, py] = tris[0][0][0];
  const d = r.nx * px + r.ny * py;
  const cx = d * r.nx + mid * r.ny,
    cy = d * r.ny - mid * r.nx;
  const road = closest(lines, cx, cy);
  const campus = row === 17061 || row === 17174;
  // A deep side wall can meet the sidewalk even with its centre well
  // behind the front. The front itself must still meet the same setback.
  if (!road || road.dist > (campus ? 166 : 140) + Math.min(w / 2, 100)) return;
  // Stored normals can have either sign. Test both sides of the plane, using
  // the footprint only for orientation, never as the wall itself.
  const inside = (delta) =>
    b[3].some((poly) => within(poly[0], 10 * (cx + r.nx * delta), 10 * (cy + r.ny * delta)));
  let sign = Math.sign(road.dx * r.nx + road.dy * r.ny) || 1;
  for (const range of [1.5, 4, 9]) {
    const a = inside(range),
      c = inside(-range);
    if (a !== c) {
      sign = a ? -1 : 1;
      break;
    }
  }
  const u = -r.ny * sign,
    v = r.nx * sign;
  const setback = campus ? 166 : [3922, 11891, 13950].includes(row) ? 140 : 122;
  // The station wall turns toward Somerville Avenue. At Smith the low
  // horizontal courses stop at the first step in the roofline.
  const facing = row === 11891 ? 0.75 : row === 16736 ? 0.685 : 0.78;
  const front = road.dx * v - road.dy * u > facing * road.dist && road.dist < setback;
  const h = Math.min(cut, r.hi, row === 7110 ? 109.2 : row === 7623 ? 32.1 : Infinity);
  if (!wallSupports(tris, mid, w - 0.16, h - 0.2)) return;
  return { X: cx - (u * w) / 2, Y: cy - (v * w) / 2, u, v, w, h, row: b[4], front, dist: road.dist };
}

// Continue a street elevation around an exposed corner, never through a
// party wall. The original frontFrame checks supply full triangle support.
export function exposedReturn(b, side, front, near) {
  const { X, Y, u, v, w } = side;
  if (w < 12 || w > 210 || side.h > 100 || Math.abs(u * front.u + v * front.v) > 0.5) return false;
  const meets = (x, y) => Math.hypot(x - front.X, y - front.Y) < 6 ||
    Math.hypot(x - front.X - front.w * front.u, y - front.Y - front.w * front.v) < 6;
  if (!meets(X, Y) && !meets(X + u * w, Y + v * w)) return false;
  if (wallDirection(b, X + u * w / 2, Y + v * w / 2, v, -u, w) !== 1) return false;
  for (const other of near) {
    if (other === b || other[2] !== "BLDG") continue;
    const [l, s, r, n] = other.box;
    if (r < Math.min(X, X + u * w) - 4 || l > Math.max(X, X + u * w) + 4 ||
        n < Math.min(Y, Y + v * w) - 4 || s > Math.max(Y, Y + v * w) + 4) continue;
    // Probe at one-foot intervals, including at the ends. A short
    // adjoining wing can land between widely spaced percentage samples.
    for (let d = .5; d < w; d++) for (const offset of [1, 4]) {
      const x = 10 * (X + d * u + offset * v), y = 10 * (Y + d * v - offset * u);
      if (other[3].some(poly => within(poly[0], x, y) && !poly.slice(1).some(r => within(r, x, y)))) return false;
    }
  }
  return true;
}

// Away from the individual studies, only
// draw anonymous fronts for a commercial use facing the mapped avenue.
function genericStudy(b) {
  if (!/ Massachusetts Ave\b/i.test(b.address || "") || b[9] || b.residential || b[2] !== "BLDG") return;
  if (!/Commercial|Office/.test(b.use || "")) return;
  const family = b[7]?.[0];
  if (family && !["glass", "brick", "metal", "concrete", "stone", "stucco"].includes(family)) return;
  const office = b.use === "Office" || family === "glass" || family === "metal";
  const shades = office ? [0xb7b1a7, 0xb9b7ac, 0xbeb4a2] : [0xac5e47, 0x9a4e36, 0x915241, 0xb47357];
  const color =
    family === "brick"
      ? 0xa25640
      : family === "stone" || family === "concrete"
        ? 0xc8bbab
        : shades[b[4] % shades.length];
  return [b[0], office ? "office" : "shop", color, 0, "", b[7]?.[2]];
}

const isKiosk = (b) => b[4] === 15272 && b[0] === "999-3888" && b[2] === "OUTBLDG";

// Keep possible street designs on the rendering thread. They need the
// original wall planes, and an unmatched row may use an illustrated height.
export function isNamedAvenueStudy(b) {
  return !!(isKiosk(b) || studyFor(b));
}

export function isAvenueStudy(b) {
  return isNamedAvenueStudy(b) || !!genericStudy(b);
}

// Far walls use just two triangles per edge. A second row of real footprints
// avoids a white hole at the end of the block without a second city mesh load.
// On ordinary streets haze hides low walls first. Carry just the taller
// silhouettes past the geometry tiles so they don't appear against the sky.
export function* skylineSteps({ group, all, near, x, y, mobile, displayHeight = illustrationHeight }, corridor = false) {
  const radius = corridor ? (mobile ? 1320 : 1970) : (mobile ? 1150 : 1500);
  const loaded = new Set(near);
  const points = [],
    tints = [],
    rows = [],
    uv = [];
  let count = 0;
  for (const b of all) {
    if (++count % 1024 === 0) yield;
    if (loaded.has(b) || b[2] !== "BLDG") continue;
    const [l, s, r, n] = b.box;
    if (Math.hypot(Math.max(l - x, x - r, 0), Math.max(s - y, y - n, 0)) > radius) continue;
    const h = displayHeight(b);
    if (h < (corridor ? 12 : 48)) continue;
    const study = studyFor(b) || genericStudy(b);
    const col = new T.Color(study?.[2] ?? [0x916557, 0xb7a995, 0x948882, 0x8f7167, 0x817a79][b[4] % 5]);
    for (const [ring] of b[3])
      for (let j = 0; j < ring.length; j += 2) {
        const k = (j + 2) % ring.length;
        const a = ring[j] / 10,
          c = -ring[j + 1] / 10,
          d = ring[k] / 10,
          e = -ring[k + 1] / 10;
        if (Math.hypot(a - d, c - e) < 0.1) continue;
        points.push(a, 0, c, d, 0, e, d, h, e, a, 0, c, d, h, e, a, h, c);
        for (const light of [0.42, 0.42, 1, 0.42, 1, 1]) tints.push(col.r * light, col.g * light, col.b * light);
        const width = Math.max(1, Math.round(Math.hypot(a - d, c - e) / 8.5));
        const levels = Math.max(1, Math.round(h / 11.6));
        uv.push(0, 0, width, 0, width, levels, 0, 0, width, levels, 0, levels);
        rows.push(b[4], b[4]);
      }
  }
  if (!points.length) return;
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(tints, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  const material = new T.MeshBasicMaterial({ side: T.DoubleSide, vertexColors: true });
  material.defines = { USE_UV: "" };
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <color_fragment>",
      `
      #include <color_fragment>
      vec2 coord = abs(fract(vUv)-.5);
      float window = 1.-smoothstep(.21,.37,max(coord.x,coord.y));
      float blur = smoothstep(.34,.94,length(fwidth(vUv)));
      float light = fract(sin(dot(floor(vUv),vec2(3.071,1.13)))*37.);
      vec3 blue = vec3(.056,.082,.107)*(.61+.77*light);
      diffuseColor.rgb = mix(diffuseColor.rgb,blue,mix(window,.3,blur));
    `,
    );
  };
  const mesh = new T.Mesh(geo, material);
  mesh.name = corridor ? "Avenue distance" : "Neighborhood distance";
  mesh.userData.rows = new Uint32Array(rows);
  group.add(mesh);
  return mesh;
}

export function avenueLayer(options) {
  return finishNow(avenueLayerSteps(options));
}

export function* avenueLayerSteps({ all, near, streets, x, y, ground, group, mats, sky, mobile, fineRange, textured, square, displayHeight = illustrationHeight }) {
  const lines = axis(streets);
  const skyline = yield* skylineSteps({ group, all, near, x, y, mobile, displayHeight }, true);
  const life = new T.Group();
  group.add(life);
  yield;
  yield* avenueLifeSteps(life, streets, x, y, mats, mobile, square);
  yield;
  avenuePaint(life, x, y, mobile, streets, lines);
  avenueTransit(life, streets, x, y, mats, mobile);
  yield;
  avenueBridge(life, streets, x, y, mats, mobile, ground);
  const brookTrees = avenueBrook(life, streets, x, y, mats, mobile);
  yield;
  const field = roofField(near, x, y, mobile, displayHeight);
  field.paths = streets.paths;
  const pens = facadeBatches(group, sky, field, mobile);
  const wall = shaded(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), field, mobile);
  const affected = new Map();
  return {
    field,
    affected,
    life,
    skyline,
    brookTrees,
    mats: textured ? streetShade(ground, mats, field, mobile) : mats,
    height(b) {
      const estimate = !b[6] && studyFor(b)?.[3];
      if (estimate) affected.set(b[4], { named: true, estimate });
      return estimate || b[1];
    },
    draw(b, faces, distance) {
      // The small street structure by the Essex entrance is a separate
      // outbuilding. Retain the City roof and all four mapped walls.
      if (isKiosk(b) && distance < 320) {
        let drew = false;
        const seen = new Set();
        for (const [pts, , r] of faces) {
          if (seen.has(r) || r.lo > 0.5 || r.cut < 7 || r.max - r.min < 6) continue;
          seen.add(r);
          const t = r.nx * pts[0][0] + r.ny * pts[0][1];
          const f = { row: b[4], u: r.ny, v: -r.nx, X: t * r.nx + r.min * r.ny, Y: t * r.ny - r.min * r.nx };
          // The wall's frame must project outward on both sides of the kiosk.
          const [x0, y0, x1, y1] = b.box;
          if (t > ((x0 + x1) * r.nx + (y0 + y1) * r.ny) / 2) {
            f.X = t * r.nx + r.max * r.ny;
            f.Y = t * r.ny - r.max * r.nx;
            f.u *= -1;
            f.v *= -1;
          }
          const { glass, box } = pens.writer(f);
          const w = r.max - r.min,
            h = r.cut;
          for (let i = 0; i < 3; i++) glass(((i + 0.5) * w) / 3, 2.2, 0.15, w / 3 - 0.33, h - 3.45, 4);
          box(w * 0.5, h - 0.46, 0.16, w + 0.12, 0.45, 0.38, 0x50615c);
          box(w * 0.5, 1.88, 0.16, w, 0.33, 0.38, 0x56605c);
          r.avenue = { color: new T.Color(0x334443), material: wall };
          drew = true;
        }
        if (drew) affected.set(b[4], { named: false, estimate: 0 });
        return drew;
      }
      const named = studyFor(b),
        study = named || genericStudy(b);
      if (!study) return;
      const distant = distance > (mobile ? 395 : 540);
      const planes = new Map();
      for (const face of faces) {
        if (!planes.has(face[2])) planes.set(face[2], []);
        planes.get(face[2]).push(face);
      }
      if (named && (b[4] === 6931 || b[4] === 12181)) splitHarvard(planes);
      // At 13950 and 16838 the two triangles share a diagonal but fall into different
      // normal bins. Project onto a common basis before checking coverage.
      if (named && (b[4] === 13950 || b[4] === 16838)) {
        for (const [reg, tris] of planes) {
          if (tris.length !== 1) continue;
          const [points] = tris[0];
          const level = ([x, y]) => x * reg.nx + y * reg.ny;
          for (const [other, pair] of planes) {
            if (reg === other || pair.length !== 1) continue;
            const [pts] = pair[0];
            if (!pts.every((p) => Math.abs(level(p) - level(points[0])) < 0.01)) continue;
            if (pts.filter((p) => points.some((v) => p.every((q, i) => q === v[i]))).length !== 2) continue;
            tris.push([pts, pts.map(([x, y]) => x * reg.ny - y * reg.nx), other]);
            planes.delete(other);
            break;
          }
        }
      }
      const candidates = [];
      for (const [reg, tris] of planes) {
        const f = frontFrame(b, reg, tris, lines);
        if (!f) continue;
        // Keep side returns close to the street. The drawing decides which signs wrap.
        const dorm = b[4] === 3800;
        const extra = !f.front && (!named || f.dist > (dorm || b[4] === 5235 ? 125 : 102) || f.w < (dorm ? 4 : 16));
        f.fine = !extra && distance < Math.max(fineRange ?? 0, mobile ? 145 : 247);
        candidates.push({ f, reg, extra, score: f.w - Math.abs(f.dist - 50) * 1.6 });
      }
      candidates.sort((a, b) => b.score - a.score);
      const best = candidates.find((c) => c.f.front);
      if (!best) return;
      // Use the same supported wall planes on both sides of the drawing
      // limit. Beyond it, share flat windows and skip the projecting trim.
      const color = new T.Color(study[2]);
      const finish = distant
        ? { color, profile: study[1] === "office" ? "modern" : "single" }
        : { color, material: wall };
      const limit = b[4] === 5235 ? Infinity : best.f.dist + (named && b[4] === 17064 ? 25 : 14);
      // The MIT wings turn at secondary street faces. Continue the
      // campus windows only from a front that is actually drawn.
      const wings = study[1] === "institute"
        ? candidates.filter(c => c.f.front && c.f.dist <= limit)
        : null;
      for (const candidate of candidates) {
        const { reg } = candidate;
        let { f } = candidate;
        if (f.front && f.dist > limit) continue;
        if (candidate.extra && wings) {
          if (!wings.some(c => exposedReturn(b, f, c.f, near))) continue;
          // The pier caps extend .24 ft past the edge. Leave room at
          // each seam, including slightly angled adjoining wings.
          const inset = .35;
          f = { ...f, X: f.X + inset * f.u, Y: f.Y + inset * f.v, w: f.w - 2 * inset };
        } else if (candidate.extra && !exposedReturn(b, f, best.f, near)) continue;
        for (const [, , plane] of planes.get(reg)) plane.avenue = finish;
        if (distant) continue;
        const useShops = candidate === best && (!!named || b.use !== "Office");
        const art = study.slice();
        if (candidate !== best) art[4] = "";
        if (!f.front && ["savings", "dowse", "essex", "station", "frieze"].includes(art[1])) art[1] = "shop";
        // Generic returns share the front's finish but never repeat a
        // named storefront, door, sign or other site-specific drawing.
        if (candidate.extra && !wings) {
          art[1] = study[1] === "office" ? "office" : "shop";
          design({ ...f, row: 0 }, pens.writer(f), art, false);
        } else design(f, pens.writer(f), art, useShops);
      }
      if (!distant) affected.set(b[4], { named: !!named, estimate: (!b[6] && study[3]) || 0 });
      return true;
    },
    finish() {
      this.lettering = pens.finish();
      if (!affected.size) wall.dispose();
    },
  };
}
