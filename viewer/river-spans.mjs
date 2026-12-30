// Shared parts for the masonry bridges over the Charles: a raised deck that
// people and vehicles can cross, and the arches below it. Station s runs in
// feet along the bridge and o is the offset to its left. Heights are NAVD88.
import * as T from "three";
import { kit, sheets } from "./bu-bridge.mjs";

// spec: { name, start, axis, level: { from, step, heights }, right, left, open }
// open: the stations between which the deck stands clear of the banks.
// course: this bridge's name in the Memorial Drive course, whose flat sidewalks
// it replaces.
// cuts: roads that pass below the deck, as { from, to, level }.
// flare: { right, left } corner points [s, o] where the edges are not straight.
export function crossing({ name, course, start, axis, level, right, left, open, flare, cuts = [] }) {
  const [U, V] = axis;
  const { from, step, heights } = level,
    to = from + step * (heights.length - 1);
  const station = (x, y) => [
    (x - start[0]) * U + (y - start[1]) * V,
    (y - start[1]) * U - (x - start[0]) * V,
  ];
  const place = (s, o) => [start[0] + U * s - V * o, start[1] + V * s + U * o];
  const deckLevel = (s) => {
    const k = Math.max(0, Math.min(heights.length - 1.000001, (s - from) / step)),
      i = Math.floor(k);
    return heights[i] + (heights[i + 1] - heights[i]) * (k - i);
  };
  const edges = (s) => (flare ? [offset(flare.right, s), offset(flare.left, s)] : [right, left]);
  const near = (x, y, radius = 525) => {
    const [s, o] = station(x, y);
    return Math.hypot(Math.max(0, from - s, s - to), Math.max(0, right - o, o - left)) < radius;
  };
  // The mapped pavement can reach a little past the parapets.
  const EDGE = 3.6;
  const onDeck = (s, o, extra = EDGE) => {
    if (s < from || s > to) return false;
    const [a, b] = edges(s);
    return o >= a - extra && o <= b + extra;
  };
  // Earth beside the approaches slopes away from the road, and stops short of
  // the water and of any path that passes under the first span.
  // Below the deck itself it meets the abutment at full height.
  const fill = (s, o) => {
    if (s < from || s > to || (s > open[0] && s < open[1])) return -Infinity;
    const [a, b] = edges(s),
      out = Math.max(0, a - o, o - b),
      gap = Math.min(Math.abs(s - open[0]), Math.abs(s - open[1]));
    if (out > 60) return -Infinity;
    return deckLevel(s) - 0.9 - out * 0.4 - Math.max(0, 24 - gap) * 0.5 * Math.min(1, out / 12);
  };

  // A road below the deck stays at its own grade, and climbs away on each side.
  const sunk = (h, s, o) => {
    for (const cut of cuts) {
      const bank = Math.max(0, cut.from - s, s - cut.to) * 0.6;
      h = Math.min(h, cut.level + bank + Math.max(0, right - 5 - o, o - left - 5) * 0.046);
    }
    return h;
  };

  // Broad bounds for repeated terrain samples. Include the sloping banks,
  // flared ends, and the full blend into each approach road.
  const taper = 150;
  const width = Math.max(Math.abs(left), Math.abs(right),
    ...[...(flare?.left ?? []), ...(flare?.right ?? [])].map(([, o]) => Math.abs(o)));
  const [x, y] = place((from + to) / 2, 0);
  const along = (to - from) / 2 + taper;
  const dx = Math.abs(U) * along + Math.abs(V) * (width + 60) + 1;
  const dy = Math.abs(V) * along + Math.abs(U) * (width + 60) + 1;
  const box = [x - dx, y - dy, x + dx, y + dy];

  // Pavement, people and vehicles use the returned terrain. Water, lawns and
  // the riverbank use its .land, which stays below the deck. Settings pass
  // through, so several crossings can wrap the same ground.
  function over(terrain) {
    const pass = (key) => ({ get: () => terrain[key], set: (v) => { terrain[key] = v; } });
    const top = Object.create(terrain, { enabled: pass("enabled"), raised: pass("raised") });
    // The last River Street sample stands over nine feet above bare earth.
    // Ease the pavement back to grade over six 25 ft terrain cells. Keep
    // the measured deck, banks, water and paths below it unchanged.
    const lifted = (x, y) => {
      if (!terrain.enabled || !terrain.raised) return null;
      const [s, o] = station(x, y);
      const end = Math.max(from, Math.min(to, s)), d = Math.abs(s - end);
      if (d >= taper) return null;
      if (!d) return onDeck(s, o) ? [s, 0] : null;
      // Connecting roads enter sideways at Eliot Circle and Memorial
      // Drive. Feather across the shoulder too, outside the parapet.
      const [a, b] = edges(end), side = Math.max(0, a - o - EDGE, o - b - EDGE);
      const shoulder = Math.min(20, d * 3);
      if (side >= shoulder) return null;
      const t = Math.hypot(d / taper, side / shoulder);
      return t < 1 ? [end, t] : null;
    };
    // Never lift the river's own level surface.
    const banked = (h, x, y) => {
      if (!terrain.enabled || !terrain.raised || h <= 1.5 || !near(x, y, 60)) return h;
      const [s, o] = station(x, y);
      return sunk(Math.max(h, fill(s, o)), s, o);
    };
    top.elevationAt = (x, y) => {
      const h = banked(terrain.elevationAt(x, y), x, y),
        at = lifted(x, y);
      if (!at) return h;
      const deck = deckLevel(at[0]), t = at[1];
      return deck > h ? deck + (h - deck) * t * t * (3 - 2 * t) : h;
    };
    top.slopeAt = (x, y, target = [0, 0]) => {
      const at = lifted(x, y);
      if (!at || terrain.elevationAt(x, y) > deckLevel(at[0])) return terrain.slopeAt(x, y, target);
      if (at[1]) {
        // Follow the same blended surface across the joining roads.
        target[0] = (top.elevationAt(x + 1, y) - top.elevationAt(x - 1, y)) / 2;
        target[1] = (top.elevationAt(x, y + 1) - top.elevationAt(x, y - 1)) / 2;
        return target;
      }
      const k = (deckLevel(at[0] + 1) - deckLevel(at[0] - 1)) / 2;
      target[0] = U * k;
      target[1] = V * k;
      return target;
    };
    // The City maps walls and rails along both edges. The parapets replace them.
    top.covers = (x, y) => {
      if (terrain.enabled && terrain.raised) {
        if (onDeck(...station(x, y), 14)) return true;
      }
      return !!terrain.covers?.(x, y);
    };
    top.decks = [...(terrain.decks ?? []), course];
    const land = terrain.land ?? terrain;
    top.land = Object.create(land, {
      elevationAt: { value: (x, y) => banked(land.elevationAt(x, y), x, y) },
    });
    // The bed below the banks stays under those roads too.
    if (cuts.length && land.floorAt) top.land.floorAt = (x, y) => {
      const h = land.floorAt(x, y), [s, o] = station(x, y);
      return terrain.enabled && terrain.raised && near(x, y, 60) ? Math.min(h, sunk(h + 0.4, s, o) - 0.4) : h;
    };
    return top;
  }

  // One group in bridge coordinates, with tools for solid parts and surfaces.
  function build(scene, terrain, draw) {
    const group = new T.Group();
    group.name = name;
    group.position.set(start[0], 0, -start[1]);
    group.rotation.y = Math.atan2(V, U);
    const solid = kit(group),
      skin = sheets(group),
      paint = sheets(group);
    const land = terrain.land ?? terrain;
    const ground = (s, o) => land.elevationAt(...place(s, o));
    draw({ group, solid, skin, paint, ground, g: terrain.enabled ? deckLevel : () => 0 });
    solid.finish(name, {box: "stone", rod: "iron"});
    skin.finish(name + " masonry", false, "stone");
    paint.finish(name + " markings", true);
    for (const mesh of group.children)
      if (mesh.name === name + " masonry" || mesh.name === name + " box") bond(mesh.material);
    scene.add(group);
    return group;
  }
  return { name, from, to, right, left, edges, station, place, deckLevel, near, over, build, box };
}

// Offset at station s on a line of corner points.
export function offset(line, s) {
  let i = 1;
  while (i < line.length - 1 && line[i][0] < s) i++;
  const [a, p] = line[i - 1],
    [b, q] = line[i];
  return p + (q - p) * Math.max(0, Math.min(1, (s - a) / (b - a)));
}

// Brick courses and mortar on any brick-colored face, in bridge coordinates.
// Stone and concrete keep a faint grain. The joints fade with distance.
function bond(material) {
  const before = material.onBeforeCompile;
  material.customProgramCacheKey = () => "river-span-bond";
  material.onBeforeCompile = (shader, renderer) => {
    before?.(shader, renderer);
    shader.vertexShader = "varying vec3 bondAt;\nvarying vec3 bondUp;\n" + shader.vertexShader.replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
      vec4 bondSpot = vec4(position, 1.);
      vec3 bondFace = normal;
      #ifdef USE_INSTANCING
        bondSpot = instanceMatrix * bondSpot;
        bondFace = mat3(instanceMatrix) * bondFace;
      #endif
      bondAt = bondSpot.xyz;
      bondUp = normalize(bondFace);`,
    );
    shader.fragmentShader = "varying vec3 bondAt;\nvarying vec3 bondUp;\n" + shader.fragmentShader.replace(
      "#include <color_fragment>",
      `#include <color_fragment>
      {
        vec3 face = abs(bondUp);
        vec2 tile = face.y > .7 ? bondAt.xz : vec2(face.x > face.z ? bondAt.z : bondAt.x, bondAt.y);
        bool isBrick = diffuseColor.r > diffuseColor.b * 1.9 && diffuseColor.r > .12;
        vec2 cell = tile * (isBrick ? vec2(1.45, 4.2) : vec2(.24, .62));
        cell.x += .5 * mod(floor(cell.y), 2.);
        vec2 id = floor(cell);
        float tone = fract(sin(dot(id, vec2(12.99, 78.23))) * 43758.55);
        vec2 edge = abs(fract(cell) - .5);
        vec2 width = fwidth(cell);
        float near = 1. - smoothstep(.25, .9, max(width.x, width.y));
        float joint = max(smoothstep(.45, .485, edge.x), smoothstep(.40, .46, edge.y));
        if (isBrick) {
          diffuseColor.rgb *= 1. + near * .42 * (tone - .5);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.46, .40, .35), near * joint * .62);
        } else diffuseColor.rgb *= 1. + near * (.07 * (tone - .5) - .10 * joint);
      }`,
    );
  };
}

// Height of an elliptical arch [a, b] that springs at `foot` to `crown`.
export const archHeight = ({ a, b, foot, crown }, s) => {
  const r = (b - a) / 2;
  return foot + (crown - foot) * Math.sqrt(Math.max(0, 1 - ((s - a - r) / r) ** 2));
};

// Barrel vaults between two faces. Every face has a ring of stones and the
// wall above it, and each vault has a darker underside.
export function vaults({ quad }, { g, arches, faces, ring = 1.8, wall, stones, under, top = 0 }) {
  const steps = 32;
  for (const arch of arches) {
    const { a, b } = arch,
      m = (a + b) / 2,
      r = (b - a) / 2;
    const at = (i, grow) => {
      const t = Math.PI * (i / steps);
      return [
        m - (r + grow) * Math.cos(t),
        arch.foot + (arch.crown - arch.foot + grow) * Math.sin(t),
      ];
    };
    for (let i = 0; i < steps; i++) {
      const [s, h] = at(i, 0),
        [e, k] = at(i + 1, 0),
        [S, H] = at(i, ring),
        [E, K] = at(i + 1, ring);
      quad([s, h, faces[0]], [s, h, faces[1]], [e, k, faces[1]], [e, k, faces[0]], under);
      faces.forEach((o, side) => {
        const out = o + (side ? 0.18 : -0.18);
        quad([s, h, out], [S, H, out], [E, K, out], [e, k, out], stones[i % stones.length]);
        quad([S, H, o], [S, g(S) + top, o], [E, g(E) + top, o], [E, K, o], wall);
      });
    }
  }
}

// Solid wall down to `foot(s, o)` along a face, for piers and approaches.
export function wall({ quad }, g, from, to, o, foot, color, top = 0, step = 8) {
  const n = Math.max(1, Math.ceil((to - from) / step));
  for (let i = 0; i < n; i++) {
    const s = from + ((to - from) * i) / n,
      e = from + ((to - from) * (i + 1)) / n;
    const h = g(s) + top,
      k = g(e) + top;
    quad([s, Math.min(h, foot(s, o)), o], [s, h, o], [e, k, o], [e, Math.min(k, foot(e, o)), o], color);
  }
}

// A straight run that follows the deck, such as a parapet, coping or rail.
export function run({ beam }, g, from, to, o, low, high, thick, color, step = 10) {
  const n = Math.max(1, Math.round((to - from) / step)),
    mid = (low + high) / 2;
  for (let i = 0; i < n; i++) {
    const s = from + ((to - from) * i) / n,
      e = from + ((to - from) * (i + 1)) / n;
    beam([s, g(s) + mid, o], [e, g(e) + mid, o], thick, high - low, color);
  }
}

// Parapet courses along a line of corner points: [low, high, thickness, color].
export function parapet({ beam }, g, line, courses, step = 10) {
  for (let i = 1; i < line.length; i++) {
    const [a, p] = line[i - 1],
      [b, q] = line[i],
      n = Math.max(1, Math.round(Math.hypot(b - a, q - p) / step));
    for (let k = 0; k < n; k++) {
      const s = a + ((b - a) * k) / n,
        e = a + ((b - a) * (k + 1)) / n,
        o = p + ((q - p) * k) / n,
        w = p + ((q - p) * (k + 1)) / n;
      for (const [low, high, thick, color] of courses)
        beam([s, g(s) + (low + high) / 2, o], [e, g(e) + (low + high) / 2, w], thick, high - low, color);
    }
  }
}

// Wall below a line of corner points, down to `foot(s, o)`.
export function skirt({ quad }, g, line, foot, color, top = 0, step = 6) {
  for (let i = 1; i < line.length; i++) {
    const [a, p] = line[i - 1],
      [b, q] = line[i],
      n = Math.max(1, Math.round(Math.hypot(b - a, q - p) / step));
    for (let k = 0; k < n; k++) {
      const s = a + ((b - a) * k) / n,
        e = a + ((b - a) * (k + 1)) / n,
        o = p + ((q - p) * k) / n,
        w = p + ((q - p) * (k + 1)) / n,
        h = g(s) + top,
        j = g(e) + top;
      quad([s, Math.min(h, foot(s, o)), o], [s, h, o], [e, j, w], [e, Math.min(j, foot(e, w)), w], color);
    }
  }
}

// Pavement between both edges, under the City's mapped pavement: a roadway to
// `curb` on each side of the middle, with raised walks beyond it.
export function floor({ quad }, river, g, from, to, curb, road, walk, step = 6) {
  const n = Math.ceil((to - from) / step),
    lane = (o, side) => (side < 0 ? Math.max(o, -curb) : Math.min(o, curb));
  for (let i = 0; i < n; i++) {
    const s = from + ((to - from) * i) / n,
      e = from + ((to - from) * (i + 1)) / n,
      [a, b] = river.edges(s),
      [c, d] = river.edges(e),
      h = g(s),
      k = g(e);
    quad([s, h - 0.15, lane(a, -1)], [s, h - 0.15, lane(b, 1)], [e, k - 0.15, lane(d, 1)], [e, k - 0.15, lane(c, -1)], road);
    for (const [p, q, side] of [[a, c, -1], [b, d, 1]])
      quad([s, h + 0.2, side * curb], [s, h + 0.2, p], [e, k + 0.2, q], [e, k + 0.2, side * curb], walk);
  }
}
