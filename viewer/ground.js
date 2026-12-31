// Cambridge public GIS uses tenths of a US survey foot here. The scene uses
// local feet, east / up / negative north. Cache bounds and tessellations on
// the source arrays so moving the camera only requires new nearby geometry.
import { centralStreet, measuredMarking } from "./central-street.mjs";
import * as T from "three";
import { nearFreshPond } from "./fresh-pond.mjs";
import { finishNow } from "./slices.mjs";
import earcut from "earcut";
import { nearDeck, splitFloor } from "./harvard-deck.mjs";
import { landFloor, nearBasin } from "./river-level.mjs";
import { reidCurbs, reidDeck, reidFinish, reidMarkings } from "./paving-reid.mjs";
import { coverFan, drainPlate, roadCovers, sidewalkGrates, slabAxis, streetDrains } from "./paving-stone.mjs";

const boxes = new WeakMap(),
  triangles = new WeakMap();
const TAU = 2 * Math.PI;
const white = new T.Color(0xffffff);

export function nearby(items, kind, x, y, radius, draw) {
  if (!items || !items.length) return;
  let b = boxes.get(items);
  if (!b) {
    b = new Float32Array(4 * items.length);
    for (let i = 0; i < items.length; i++) {
      const line = kind === "line" ? items[i] : items[i][kind === "road" ? 1 : 0];
      let l = Infinity,
        r = -Infinity,
        s = Infinity,
        n = -Infinity;
      for (let j = 0; j < line.length; j += 2) {
        l = Math.min(l, line[j]);
        r = Math.max(r, line[j]);
        s = Math.min(s, line[j + 1]);
        n = Math.max(n, line[j + 1]);
      }
      b.set([l, r, s, n], i * 4);
    }
    boxes.set(items, b);
  }
  const a = x * 10,
    c = y * 10,
    d2 = radius * radius * 100;
  for (let i = 0; i < items.length; i++) {
    const j = i * 4,
      dx = Math.max(0, b[j] - a, a - b[j + 1]),
      dy = Math.max(0, b[j + 2] - c, c - b[j + 3]);
    if (dx * dx + dy * dy <= d2) draw(items[i], i);
  }
}

export class Batch {
  constructor(finish) {
    this.f = finish;
    this.pos = [];
    this.uv = [];
    this.rgb = [];
    this.ix = [];
  }
  point(x, y, h, color) {
    this.pos.push(x, h, -y);
    if (this.types) this.types.push(this.kind || 0);
    if (this.ink) this.uv.push(0, this.paint ? 2 : 0);
    else if (this.axis) {
      const [u, v] = this.axis;
      this.uv.push((x*u + y*v) / this.f.w, (y*u - x*v) / this.f.h);
    } else this.uv.push(x / this.f.w, y / this.f.h);
    this.rgb.push(color.r, color.g, color.b);
    return this.pos.length / 3 - 1;
  }
  quad(a, b, c, d, color, s, t) {
    const j = this.point(...a, color);
    this.point(...b, color);
    this.point(...c, color);
    this.point(...d, color);
    if (s !== undefined) {
      for (let i = 0; i < 4; i++) {
        this.uv[(j+i)*2] = i === 0 || i === 3 ? s : t;
        // Preserve the local vertical coordinate through the terrain drape.
        this.uv[(j+i)*2+1] = this.relief ? -1 + this.pos[(j+i)*3+1] : 1;
      }
    }
    this.ix.push(j, j + 1, j + 2, j, j + 2, j + 3);
  }
  plane(poly, height, color = white, axis) {
    let idx = triangles.get(poly);
    if (!idx) {
      const flat = [],
        holes = [];
      for (const ring of poly) {
        if (flat.length) holes.push(flat.length / 2);
        for (const n of ring) flat.push(n);
      }
      idx = earcut(flat, holes, 2);
      triangles.set(poly, idx);
    }
    if (this.alignSlabs) this.axis = axis ?? slabAxis(poly[0]);
    const base = this.pos.length / 3;
    for (const ring of poly) {
      for (let i = 0; i < ring.length; i += 2)
        this.point(ring[i] * 0.1, ring[i + 1] * 0.1, height, color);
    }
    for (const i of idx) this.ix.push(base + i);
  }
  mount(group, name, cast = false, drape = false) {
    if (!this.ix.length) return;
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(this.pos, 3));
    geo.setAttribute("uv", new T.Float32BufferAttribute(this.uv, 2));
    geo.setAttribute("color", new T.Float32BufferAttribute(this.rgb, 3));
    if (this.types) geo.setAttribute("pavingType", new T.Float32BufferAttribute(this.types, 1));
    geo.setIndex(this.ix);
    // The terrain pass supplies these after ramp cuts, on the worker
    // when available. Avoid calculating and copying a throwaway buffer.
    if (!drape) geo.computeVertexNormals();
    const mesh = new T.Mesh(geo, this.f.mat);
    mesh.name = name;
    mesh.receiveShadow = true;
    mesh.castShadow = cast;
    group.add(mesh);
  }
}

// Continuous stone ribbons at the measured curb lines. The height and
// bevels are illustrative. Clipped tile edges never become vertical walls.
const curbTop = new T.Color(0xc3bdb2),
  curbSide = new T.Color(0x9d978e);
export function curb(batch, line) {
  let ax = line[0] / 10,
    ay = line[1] / 10;
  let run = 0, vx = 0,
    vy = 0,
    previous;
  for (let i = 0; i < line.length; i += 2) {
    let nx = vx,
      ny = vy;
    if (i + 2 < line.length) {
      const ex = line[i + 2] / 10 - ax,
        ey = line[i + 3] / 10 - ay;
      const len = Math.hypot(ex, ey) || 1;
      nx = -ey / len;
      ny = ex / len;
      if (i === 0) {
        vx = nx;
        vy = ny;
      }
    }
    const den = Math.max(0.72, 1 + nx * vx + ny * vy);
    const dx = ((vx + nx) * 0.26) / den,
      dy = ((vy + ny) * 0.26) / den;
    const row = batch.ink ? [
      [ax - dx, ay - dy, -.05],
      [ax - dx, ay - dy, .38],
      [ax - dx*.84, ay - dy*.84, .429],
      [ax + dx*.84, ay + dy*.84, .429],
      [ax + dx, ay + dy, .38],
      [ax + dx, ay + dy, -.05],
    ] : [
      [ax - dx, ay - dy, -0.05],
      [ax - dx, ay - dy, 0.415],
      [ax + dx, ay + dy, 0.415],
      [ax + dx, ay + dy, -0.05],
    ];
    if (previous && batch.ink) {
      const next = run + Math.hypot(ax-line[i-2]/10, ay-line[i-1]/10);
      for (let j = 0; j < 5; j++)
        batch.quad(previous[j], row[j], row[j + 1], previous[j + 1],
          j === 0 || j === 4 ? curbSide : curbTop, run, next);
      run = next;
    } else if (previous) {
      for (let j = 0; j < 3; j++)
        batch.quad(previous[j], row[j], row[j + 1], previous[j + 1], j === 1 ? curbTop : curbSide);
    }
    previous = row;
    ax = line[i + 2] / 10;
    ay = line[i + 3] / 10;
    vx = nx;
    vy = ny;
  }
}

function towardRoad(x, y, segments) {
  let best = Infinity,
    u = 1,
    v = 0;
  for (const [a, b, dx, dy, l2] of segments) {
    const t = Math.max(0, Math.min(1, ((x - a) * dx + (y - b) * dy) / l2));
    const ox = a + t * dx - x,
      oy = b + t * dy - y,
      d2 = ox * ox + oy * oy;
    if (d2 > 0.01 && d2 < best) {
      best = d2;
      const len = Math.sqrt(d2);
      u = ox / len;
      v = oy / len;
    }
  }
  return [u, v];
}

const metal = new T.Color(0x505b60),
  band = new T.Color(0x889396);
const lamp = new T.Color(0xb7bec0),
  lens = new T.Color(0xfff2ce);
const plinth = new T.Color(0xb5aea2);
function streetLight(batch, x, y, segments, close, avenue) {
  const [u, v] = towardRoad(x, y, segments);
  const N = close ? 10 : 6;
  // Lathe sections in the vertical plane facing the nearest street. Each
  // section gives distance from pole, height, forward radius and side radius.
  function lathe(rows, color) {
    const start = batch.pos.length / 3;
    for (let i = 0; i < rows.length; i++) {
      const [s, h, rx, ry = rx] = rows[i];
      for (let j = 0; j < N; j++) {
        const along = s + Math.cos((j * TAU) / N) * rx,
          side = Math.sin((j * TAU) / N) * ry;
        batch.point(x + u * along - v * side, y + v * along + u * side, h, color);
      }
      if (i)
        for (let j = 0; j < N; j++) {
          const a = start + (i - 1) * N + j,
            b = start + (i - 1) * N + ((j + 1) % N);
          batch.ix.push(a, b, b + N, a, b + N, a + N);
        }
    }
  }
  // The map supplies the pole centers. Around Lobby 7, the photographic
  // reference shows dark, downward-facing bells on braced arms.
  const along = (x - 5008) * .41 - (y + 6873) * .91;
  const across = (x - 5008) * .91 + (y + 6873) * .41;
  if (avenue && along > -404 && along < 524 && Math.abs(across) < 61) {
    const iron = new T.Color(0x222b2b);
    lathe([[0, 0, .62],[0,.86,.57],[0,1,.4],[0,4.21,.32],[0,4.32,.23],[0,24.7,.178],
      [0,24.8,.29],[0,25.15,.15],[0,25.45,.04]],iron);
    if (close) for(const h of [1.3,4.1,15.9,21.4,23.02,24.57])
      lathe([[0,h,.33],[0,h+.16,.34],[0,h+.29,.245]],iron);
    lathe([[0,22.35,.13],[3.7,22.35,.13],[4.33,22.1,.15],[4.5,21.71,.17]],iron);
    lathe([[0,24.17,.13],[3.73,22.35,.135]],iron);
    lathe([[4.5,19.66,1.23],[4.5,19.84,1.26],[4.5,20.02,.93],[4.5,20.85,.78],
      [4.5,21.39,.41],[4.5,21.6,.2],[4.5,21.77,.21]],iron);
    lathe([[4.5,19.37,.07],[4.5,19.51,.63],[4.5,19.66,1.06]],lens);
    return new T.Vector3(x+u*4.5,19.26,-y-v*4.5);
  }
  // A gently rising cantilever with an oval LED head. Positions are measured,
  // fixture type, orientation and dimensions are representative.
  lathe(
    [
      [0, -0.1, 0.62],
      [0, 0.52, 0.62],
      [0, 0.59, 0.49],
      [0, 0.59, 0.14],
    ],
    plinth,
  );
  lathe(
    [
      [0, 0.5, 0.37],
      [0, 1.06, 0.33],
      [0, 1.23, 0.21],
      [0, 23, 0.128],
      [0, 23.14, 0.02],
    ],
    metal,
  );
  if (close) {
    lathe(
      [
        [0, 0.64, 0.41],
        [0, 0.76, 0.41],
        [0, 0.8, 0.3],
      ],
      band,
    );
    lathe(
      [
        [0, 21.78, 0.18],
        [0, 22.02, 0.18],
      ],
      band,
    );
  }
  const arm = [
    [0, 21.9],
    [1.7, 22.8],
    [3.1, 23.2],
    [5.45, 23.3],
  ];
  for (let k = 1; k < arm.length; k++) {
    const [p, h] = arm[k - 1],
      [q, z] = arm[k];
    const angle = Math.atan2(z - h, q - p),
      start = batch.pos.length / 3;
    for (const [s, H] of [arm[k - 1], arm[k]])
      for (let j = 0; j < 6; j++) {
        const r = 0.115 * Math.cos((j * TAU) / 6),
          t = 0.115 * Math.sin((j * TAU) / 6);
        const along = s + Math.sin(angle) * r;
        batch.point(x + u * along - v * t, y + v * along + u * t, H - Math.cos(angle) * r, band);
      }
    for (let j = 0; j < 6; j++) {
      const a = start + j,
        b = start + ((j + 1) % 6);
      batch.ix.push(a, b, b + 6, a, b + 6, a + 6);
    }
  }
  lathe(
    [
      [6.3, 23.11, 1.35, 0.59],
      [6.3, 23.32, 1.29, 0.56],
      [6.3, 23.51, 0.85, 0.37],
      [6.3, 23.53, 0, 0],
    ],
    lamp,
  );
  lathe(
    [
      [6.3, 22.96, 0, 0],
      [6.3, 23.01, 1.04, 0.4],
      [6.3, 23.11, 1.35, 0.59],
    ],
    lens,
  );
  return new T.Vector3(x + u * 6.3, 22.82, -y - v * 6.3);
}

export function drawGround(...args) {
  return finishNow(drawGroundSteps(...args));
}

export function* drawGroundSteps(group, streets, water, x, y, mats, study = null, avenue = false, river = false, circuit = false, ownLamp = () => false, finish = null, harvardDeck = nearDeck(x, y), basin = null, drape = false, ponds = null) {
  const grass = new Batch(mats.grass),
    road = new Batch(mats.pave);
  const walk = new Batch(mats.walk),
    solid = new Batch(mats.streetSolid ?? (avenue || circuit ? mats.solid : mats.curb ?? mats.solid)),
    hardware = new Batch(mats.solid);
  const paved = (finish || avenue || river || circuit) && !!mats.pave.mat.isMeshStandardMaterial;
  if (paved) {
    group.userData.paved = true;
    walk.alignSlabs = true;
    solid.ink = true;
    if (finish) {
      solid.relief = true;
      walk.types = [];
    }
    const iron = new T.Color(0x514841);
    // The second coordinate also picks the casting drawn in paving-stone.mjs.
    const casting = (tag) => (east, north, u, v) => {
      const j = solid.point(east, north, .011, iron);
      solid.uv[j*2] = u;
      solid.uv[j*2+1] = v+tag;
      return j;
    };
    const lid = (a, b) => coverFan(a, b, casting(4), solid.ix);
    roadCovers(lid, x, y);
    if (finish) for (const [a, b] of finish.lids) {
      if ((a / 10 - x) ** 2 + (b / 10 - y) ** 2 <= 350 ** 2) lid(a / 10, b / 10);
    }
    if (finish) streetDrains((...at) => drainPlate(...at, casting(8), solid.ix), finish.drains, x, y);
    // Just above the .39 ft sidewalk.
    if (finish) sidewalkGrates((corners, bars) => {
      const [a, b, c, d] = corners.map(([east, north, s, t]) => {
        const j = solid.point(east, north, bars ? .412 : .402, iron);
        if (bars) solid.uv.splice(j*2, 2, s, 12+t/8);
        return j;
      });
      solid.ix.push(a, b, c, a, c, d);
    }, x, y);
  }
  const radius = 690;
  // Roads, curbs and paint that run under a raised bridge stay on the ground.
  const under = new Map([[road, new Batch(mats.pave)], [walk, new Batch(mats.walk)], [solid, new Batch(solid.f)]]);
  for (const [top, low] of under) for (const key of ["alignSlabs", "ink", "relief"]) if (top[key]) low[key] = top[key];
  if (walk.types) under.get(walk).types = [];
  // Draws a mapped shape, or its two parts where it crosses the bridge's end.
  const divide = (shape, batch, kind, paint) => {
    const parts = streets.belowDeck?.(shape, kind);
    if (!parts) return paint(shape, batch);
    for (const p of parts.up) paint(p, batch);
    for (const p of parts.down) paint(p, under.get(batch));
  };
  const surface = (items, batch, height, color = white) =>
    nearby(items, "poly", x, y, radius, (poly) => {
      if (under.has(batch)) divide(poly, batch, "area", (p, to) => to.plane(p, height, color));
      else batch.plane(poly, height, color);
    });

  // A slightly lower continuous plane closes small gaps between different
  // survey dates. The raised land mask is cut around roads, ponds and rivers.
  const a = 925, floor = river ? -4.65 : -0.27;
  const shore = river && basin && nearBasin(x, y);
  if (river && !circuit && harvardDeck) {
    // Land stays level up to the river wall by the Harvard Bridge.
    for (const { poly, land } of splitFloor(x, y, a, shore))
      grass.plane([poly.flatMap(([e, n]) => [e * 10, n * 10])], land ? -0.27 : -4.65, white);
  } else grass.quad(
    [x - a, y - a, floor],
    [x + a, y - a, floor],
    [x + a, y + a, floor],
    [x - a, y + a, floor],
    white,
  );
  // Land beside the basin stands above the river floor. See river-level.mjs.
  if (shore) {
    const floor = landFloor(x, basin, harvardDeck);
    if (floor.length) grass.plane(floor, -0.27, white);
  }
  surface(streets.lawns, grass, 0.31);
  // The path now sits above open water. Close the exposed edges of the
  // existing lawns down to the low floor, in the same batch as curbs.
  // The summer finish may already have taken the water out of this batch.
  if (drape && ponds && nearFreshPond(x, y, radius)) {
    const earth = new T.Color(0x766549);
    nearby(ponds, "poly", x, y, radius, ([ring]) => {
      for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
        const a = ring[j] / 10, b = ring[j + 1] / 10, e = ring[i] / 10, n = ring[i + 1] / 10;
        if (!nearFreshPond(e, n) || Math.abs(e - x) > 925 || Math.abs(n - y) > 925) continue;
        solid.quad([a, b, floor], [e, n, floor], [e, n, .31], [a, b, .31], earth);
      }
    });
  }
  const blue = new T.Color(0x517f93);
  if (river && streets.riverWater) {
    const wet = new Batch({ mat: streets.riverWater(), w: 1, h: 1 });
    nearby(water, "poly", x, y, radius, (poly) => {
      if (streets.isCharles(poly)) wet.plane(poly, -4.5);
      else solid.plane(poly, -4.5, blue);
    });
    wet.mount(group, "Charles River");
  } else surface(water, solid, river ? -4.5 : -0.13, blue);
  yield;
  surface(streets.roads, road, 0);
  surface(streets.drives, road, 0.33);
  surface(streets.parking, road, 0.34);
  // Walk's waterfront adds gravel at .365 ft over the City footpath. Keep
  // the base above the .31 ft lawn and below that finish, even at eye level.
  const pathHeight = river && streets.riverWater && !circuit ? .35 : .365;
  // A path that runs under a raised bridge stays with the bank below it.
  nearby(streets.footpaths, "poly", x, y, radius, (poly) => {
    if (streets.passesBelow?.(poly)) under.get(walk).plane(poly, pathHeight, white);
    else divide(poly, walk, "area", (p, to) => to.plane(p, pathHeight, white));
  });
  yield;
  // Separate survey polygons can leave fractions of an inch between
  // adjoining sidewalk edges. A recessed dark bedding strip keeps the
  // lawn from shining through. Do not move the original surface vertices.
  if (paved) {
    const bed = new T.Color(0x796f61);
    nearby(streets.walks, "poly", x, y, radius, (poly, i) => {
      const label = finish?.labels[i];
      walk.kind = label?.[1];
      const low = streets.belowDeck?.(poly, "area");
      // The drawing lays stretcher faces across the walk. UVs are
      // world-anchored and share a phase on either side of a tile cut.
      // A walk around a corner has one section per curb direction.
      for (const [bearing, part] of finish?.cuts.get(i) ?? [[label?.[2], poly]]) {
        const angle = bearing == null ? null : bearing / 1e5;
        const lay = (p, to) => {
          to.kind = walk.kind;
          to.plane(p, .39, white, angle == null ? null : [-Math.sin(angle), Math.cos(angle)]);
        };
        // A long walk on the deck stays there, whatever its cut sections span.
        if (low) divide(part, walk, "area", lay);
        else lay(part, walk);
      }
      if (low) return;
      const ring = poly[0];
      for (let i = 0; i < ring.length; i += 2) {
        const j = (i+2) % ring.length;
        const a = ring[i]/10, b = ring[i+1]/10, c = ring[j]/10, d = ring[j+1]/10;
        const len = Math.hypot(c-a,d-b);
        if (len < .3 || Math.hypot((a+c)/2-x,(b+d)/2-y) > 275 + len/2) continue;
        const u = .069*(b-d)/len, v = .069*(c-a)/len;
        solid.quad([a-u,b-v,.354],[c-u,d-v,.354],[c+u,d+v,.354],[a+u,b+v,.354],bed);
      }
    });
    if (finish) {
      walk.kind = 4;
      nearby(finish.wells, "poly", x, y, 390, (poly) => walk.plane(poly, .325));
    }
    walk.kind = 0;
  } else surface(streets.walks, walk, 0.39);
  yield;
  const deck = (circuit || river) && paved && reidDeck(streets, x, y);
  if (deck) reidFinish(deck, walk, solid);
  surface(streets.islands, walk, 0.4);
  const stripe = new T.Color(0xeee9d9), yellow = new T.Color(0xffc43d);
  solid.paint = !!finish;
  if (deck) nearby(streets.markings, "poly", x, y, radius, (poly) => {
    for (const p of reidMarkings(poly)) solid.plane(p, .025, stripe);
  });
  else nearby(streets.markings, "poly", x, y, radius, (poly) => {
    // Central Square's paint is drawn from measurements instead.
    if (avenue && measuredMarking(poly)) return;
    divide(poly, solid, "paint", (p, to) => {
      to.paint = solid.paint;
      to.plane(p, .025, finish?.paired?.has(poly) ? yellow : stripe);
      to.paint = to === solid && solid.paint;
    });
  });
  finish?.paint?.(solid);
  solid.paint = false;
  if (avenue && !deck) centralStreet(group, x, y, radius);
  yield;
  const localCurbs = (group.userData.localCurbs = []);
  nearby(streets.curbs, "line", x, y, radius, (line) => {
    for (const l of deck ? reidCurbs(line) : [line]) {
      localCurbs.push(l);
    }
  });
  for (let i = 0; i < localCurbs.length; i++) {
    if (i && i % 32 === 0) yield;
    divide(localCurbs[i], solid, "line", (line, to) => curb(to, line));
  }

  yield;
  const segments = [];
  nearby(streets.paths, "road", x, y, radius + 120, (row) => {
    const p = row[1];
    for (let i = 0; i + 3 < p.length; i += 2) {
      const dx = (p[i + 2] - p[i]) * 0.1,
        dy = (p[i + 3] - p[i + 1]) * 0.1;
      if (dx || dy) segments.push([p[i] * 0.1, p[i + 1] * 0.1, dx, dy, dx * dx + dy * dy]);
    }
  });
  const heads = (group.userData.lampHeads = []), posts = (group.userData.lampPosts = []);
  for (const [p, q] of streets.lights || []) {
    const dx = p * 0.1 - x,
      dy = q * 0.1 - y,
      d2 = dx * dx + dy * dy;
    if (d2 < radius * radius && !study?.replaceLamp(p * .1, q * .1) && !ownLamp(p * 0.1, q * 0.1)) {
      if (heads.length && heads.length % 16 === 0) yield;
      const head = streetLight(hardware, p * 0.1, q * 0.1, segments, d2 < 220 * 220, avenue);
      heads.push(head);
      posts.push([p * .1, q * .1, head.x, -head.z, head.y]);
    }
  }
  yield;
  const fittings = study?.build(group, {grass, road, walk, solid});
  grass.mount(group, "Ground and verges", false, drape);
  yield;
  road.mount(group, "Roads, parking and driveways", false, drape);
  yield;
  walk.mount(group, "Sidewalks and footpaths", false, drape);
  yield;
  solid.mount(group, "Curbs, paint and water", false, drape);
  yield;
  under.get(road).mount(group, "Roads below bridges", false, drape);
  under.get(walk).mount(group, "Paths below bridges", false, drape);
  under.get(solid).mount(group, "Curbs and paint below bridges", false, drape);
  yield;
  hardware.mount(group, "Street lights", true);
  yield;
  return fittings;
}
