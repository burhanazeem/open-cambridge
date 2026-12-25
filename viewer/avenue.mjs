// Street-level details on real wall planes, with a hard boundary between
// illustrations and City geometry. Nothing in this module edits a source row.
import * as T from "three";
import { wallSupports } from "./entry.js";
import { closest, axisSegments, studyFor, illustrationHeight } from "./avenue-catalog.mjs";
import { roofField, shaded, streetShade } from "./avenue-light.mjs";
import { facadeBatches } from "./avenue-batches.mjs";
import { design } from "./avenue-design.mjs";
import { avenueLife } from "./avenue-life.mjs";

const cache = new WeakMap();
function axis(streets) {
  if (!cache.has(streets)) cache.set(streets, axisSegments(streets.paths));
  return cache.get(streets);
}
export function onAvenue(streets, x, y) {
  return closest(axis(streets), x, y)?.dist < 325;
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
  const w = r.max - r.min,
    mid = (r.max + r.min) / 2;
  if (w < 10 || !Number.isFinite(w) || r.lo > 0.46 || r.cut < 10) return;
  const [px, py] = tris[0][0][0];
  const d = r.nx * px + r.ny * py;
  const cx = d * r.nx + mid * r.ny,
    cy = d * r.ny - mid * r.nx;
  const road = closest(lines, cx, cy);
  if (!road || road.dist > 140) return;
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
  const front = road.dx * v - road.dy * u > 0.78 * road.dist && road.dist < 122;
  const h = Math.min(r.cut, r.hi);
  if (!wallSupports(tris, mid, w - 0.16, h - 0.2)) return;
  return { X: cx - (u * w) / 2, Y: cy - (v * w) / 2, u, v, w, h, row: b[4], front, dist: road.dist };
}

// Intentionally conservative away from the Central Square studies. Only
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

// Far walls use just two triangles per edge. A second row of real footprints
// avoids a white hole at the end of the block without a second city mesh load.
function horizon(group, all, near, x, y, mobile) {
  const loaded = new Set(near);
  const points = [],
    tints = [],
    rows = [],
    uv = [];
  for (const b of all) {
    if (loaded.has(b) || b[2] !== "BLDG") continue;
    const [l, s, r, n] = b.box;
    if (Math.hypot(Math.max(l - x, x - r, 0), Math.max(s - y, y - n, 0)) > (mobile ? 1320 : 1970)) continue;
    const h = illustrationHeight(b);
    if (h < 12) continue;
    const col = new T.Color([0x916557, 0xb7a995, 0x948882, 0x8f7167, 0x817a79][b[4] % 5]);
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
  mesh.name = "Avenue distance";
  mesh.userData.rows = new Uint32Array(rows);
  group.add(mesh);
  return mesh;
}

export function avenueLayer({ all, near, streets, x, y, ground, group, mats, sky, mobile, textured }) {
  const lines = axis(streets);
  const field = roofField(near, x, y, mobile, illustrationHeight);
  field.paths = streets.paths;
  const pens = facadeBatches(group, sky, field, mobile);
  const wall = shaded(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), field, mobile);
  const affected = new Map();
  const skyline = horizon(group, all, near, x, y, mobile);
  const life = new T.Group();
  avenueLife(life, streets, x, y, mats, mobile);
  group.add(life);
  return {
    field,
    affected,
    life,
    skyline,
    mats: textured ? streetShade(ground, mats, field, mobile) : mats,
    height(b) {
      const estimate = !b[6] && studyFor(b)?.[3];
      if (estimate) affected.set(b[4], { named: true, estimate });
      return estimate || b[1];
    },
    draw(b, faces, distance) {
      // The small street structure by the Essex entrance is a separate
      // outbuilding. Retain the City roof and all four mapped walls.
      if (b[4] === 15272 && b[0] === "999-3888" && b[2] === "OUTBLDG" && distance < 320) {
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
      if (!study || distance > (mobile ? 395 : 540)) return;
      const planes = new Map();
      for (const face of faces) {
        if (!planes.has(face[2])) planes.set(face[2], []);
        planes.get(face[2]).push(face);
      }
      const candidates = [];
      for (const [reg, tris] of planes) {
        const f = frontFrame(b, reg, tris, lines);
        if (!f) continue;
        // Only the two tower studies wrap their corner signs around a return.
        if (!f.front && (!named || f.dist > 102 || f.w < 16)) continue;
        f.fine = distance < (mobile ? 145 : 247);
        candidates.push({ f, reg, score: f.w - Math.abs(f.dist - 50) * 1.6 });
      }
      candidates.sort((a, b) => b.score - a.score);
      const best = candidates.find((c) => c.f.front);
      if (!best) return;
      const color = new T.Color(study[2]);
      for (const candidate of candidates) {
        const { f, reg } = candidate;
        if (f.front && candidate !== best && f.dist > best.f.dist + 14) continue;
        const useShops = candidate === best && (!!named || b.use !== "Office");
        const art = study.slice();
        if (candidate !== best) art[4] = "";
        if (!f.front && ["savings", "dowse", "essex", "station", "frieze"].includes(art[1])) art[1] = "shop";
        design(f, pens.writer(f), art, useShops);
        reg.avenue = { material: wall, color };
      }
      affected.set(b[4], { named: !!named, estimate: (!b[6] && study[3]) || 0 });
      return true;
    },
    finish() {
      pens.finish();
      if (!affected.size) wall.dispose();
    },
  };
}
