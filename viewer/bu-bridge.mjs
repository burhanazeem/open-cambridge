// Boston University Bridge and the Grand Junction rail bridge below it.
// Station s runs in feet from the Memorial Drive end toward Boston, and o is
// the offset toward the downstream (Boston University Boathouse) side.
// Road heights follow USGS lidar. Steel sections and the lower crossing
// remain photographic estimates. See walk/BU-BRIDGE.md.
import * as T from "three";
import { finishedMaterial, bridgeMaterial } from "./street-pbr.mjs";
import { roadHeight } from "./bridge-profiles.mjs";
import { graffiti } from "./bu-graffiti.mjs";
import { bronze, towerFronts } from "./bu-tablet.mjs";

// Last two nodes of the City's "BU Bridge" path, extended back to its start.
const node = [437, -9000],
  last = [380.8, -9598.1];
const span = Math.hypot(last[0] - node[0], last[1] - node[1]);
const U = [(last[0] - node[0]) / span, (last[1] - node[1]) / span],
  E = [-U[1], U[0]];
const origin = [node[0] - U[0] * 69.3, node[1] - U[1] * 69.3];
export const HALF = 31.5,
  START = -45,
  END = 700;
const towers = [180, 484],
  crown = 332;

export function station(x, y) {
  const a = x - origin[0],
    b = y - origin[1];
  return [a * U[0] + b * U[1], a * E[0] + b * E[1]];
}
export function place(s, o) {
  return [origin[0] + U[0] * s + E[0] * o, origin[1] + U[1] * s + E[1] * o];
}
// The ground raster omits this deck. Use the separately classified returns.
export const deckLevel = (s) => roadHeight("bu", s);
const onDeck = (s, o) => s >= START - 1e-8 && s <= END + 1e-8 && Math.abs(o) <= HALF;
// Earth fill beside the two approaches, so the road does not float.
function fill(s, o) {
  const side = Math.max(0, Math.abs(o) - 32) * 0.55;
  const a = s - 40,
    b = (668 - s) * 2;
  const run = s < crown ? Math.max(0, a, (START - s) * 1.6) : Math.max(0, b, s - END);
  return deckLevel(s) - 1.4 - side - run * 0.5;
}
const box = [180, -9790, 780, -8800];

// People, vehicles and pavement use the returned terrain. Water, lawns and the
// riverbank use its .land, which stays below the deck.
export function overBridge(terrain) {
  const near = (x, y) => x > box[0] && x < box[2] && y > box[1] && y < box[3];
  const top = Object.create(terrain, {
    enabled: { value: true, writable: true },
    raised: { value: false, writable: true },
  });
  const ground = (x, y) => {
    if (!top.enabled) return 0;
    const h = terrain.elevationAt(x, y);
    // Never lift the river's own level surface.
    return top.raised && near(x, y) && h > 1.5 ? Math.max(h, fill(...station(x, y))) : h;
  };
  top.elevationAt = (x, y) => {
    const h = ground(x, y);
    if (!top.enabled || !top.raised || !near(x, y)) return h;
    const [s, o] = station(x, y);
    // Join the coarse ground before the rendered pavement begins.
    if (s < START && s > -125 && Math.abs(o) <= HALF) {
      const u = (s + 125) / (START + 125);
      const ground = terrain.elevationAt(x, y);
      return Math.max(h, ground + (deckLevel(s) - ground) * u * u * (3 - 2 * u));
    }
    return onDeck(s, o) ? Math.max(h, deckLevel(s)) : h;
  };
  top.slopeAt = (x, y, target = [0, 0]) => {
    if (top.enabled && top.raised && near(x, y)) {
      const [s, o] = station(x, y);
      if (onDeck(s, o)) {
        const k = (deckLevel(s + 1) - deckLevel(s - 1)) / 2;
        target[0] = U[0] * k;
        target[1] = U[1] * k;
        return target;
      }
    }
    if (!top.enabled) {
      target[0] = target[1] = 0;
      return target;
    }
    return terrain.slopeAt(x, y, target);
  };
  // The City's fence lines cross this footprint at river level.
  top.covers = (x, y) => {
    if (!top.raised || !near(x, y)) return false;
    const [s, o] = station(x, y);
    if (s > 8 && s < END && Math.abs(o) < 36) return true;
    if (!top.enabled) return false; // No lower rail crossing on level ground.
    const u = railAt(x, y),
      d = (y - south[1]) * V[0] - (x - south[0]) * V[1];
    return u > 0 && u < R && d > -24 && d < 40;
  };
  top.land = Object.create(top, {
    enabled: { get: () => top.enabled },
    elevationAt: { value: ground },
  });
  return top;
}
export function bridgeDistance(x, y) {
  const [s, o] = station(x, y);
  return Math.hypot(Math.max(0, -s, s - END), o);
}
export function nearBridge(x, y, radius = 525) {
  return bridgeDistance(x, y) < radius;
}

const steel = 0xa4a996,
  shade = 0x8b917f,
  pale = 0xc8cbbf,
  granite = 0xa7a297,
  coping = 0xbab5a9,
  concrete = 0x9c978c,
  green = 0x2f5144,
  stairGreen = 0x6f8069,
  rust = 0x633c2e,
  rustDark = 0x482e26;

// Keep the crossing legible from either bank, like the trees beyond it.
export function clearer(material) {
  material.customProgramCacheKey = () => "bu-bridge-haze";
  const finish = material.onBeforeCompile;
  material.onBeforeCompile = (shader, renderer) => {
    finish.call(material, shader, renderer);
    shader.fragmentShader = shader.fragmentShader.replace("#include <fog_fragment>", `
      #ifdef USE_FOG
        float veil = 1.-exp(-fogDensity*fogDensity*vFogDepth*vFogDepth*.16);
        gl_FragColor.rgb = mix(gl_FragColor.rgb,fogColor,min(veil,.62));
      #endif
    `);
  };
  return material;
}

// Boxes and rods between two points in a local frame of [along, up, offset].
export function kit(parent) {
  const lists = { box: [], rod: [], ball: [] };
  const X = new T.Vector3(),
    Y = new T.Vector3(),
    Z = new T.Vector3(),
    P = new T.Vector3();
  const beam = (a, b, wide, high, color, kind = "box") => {
    X.set(b[0] - a[0], b[1] - a[1], a[2] - b[2]);
    const length = X.length();
    if (length < 1e-6) return;
    X.divideScalar(length);
    Z.set(0, 0, 1);
    if (Math.abs(X.z) > 0.95) Z.set(1, 0, 0);
    Y.crossVectors(Z, X).normalize();
    Z.crossVectors(X, Y);
    const m = new T.Matrix4().makeBasis(X, Y, Z);
    P.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, -(a[2] + b[2]) / 2);
    m.scale(new T.Vector3(length, high, wide)).setPosition(P);
    lists[kind].push([m, color]);
  };
  const block = (s, o, low, high, along, across, color) =>
    beam([s - along / 2, (low + high) / 2, o], [s + along / 2, (low + high) / 2, o], across, high - low, color);
  const rod = (a, b, d, color) => beam(a, b, d, d, color, "rod");
  const ball = (s, h, o, d, color) => beam([s - d / 2, h, o], [s + d / 2, h, o], d, d, color, "ball");
  const finish = (name, surfaces = {}) => {
    const shapes = {
      box: () => new T.BoxGeometry(),
      rod: () => new T.CylinderGeometry(0.5, 0.5, 1, 8).rotateZ(Math.PI / 2),
      ball: () => new T.SphereGeometry(0.5, 8, 6),
    };
    const c = new T.Color();
    for (const [kind, items] of Object.entries(lists)) {
      if (!items.length) continue;
      const geometry = shapes[kind]();
      const material = bridgeMaterial(geometry, items, kind, surfaces[kind]);
      const mesh = new T.InstancedMesh(geometry, clearer(material), items.length);
      items.forEach(([m, color], i) => {
        mesh.setMatrixAt(i, m);
        mesh.setColorAt(i, c.setHex(color));
      });
      mesh.name = name + " " + kind;
      mesh.castShadow = mesh.receiveShadow = true;
      parent.add(mesh);
    }
  };
  return { beam, block, rod, ball, finish };
}
export function sheets(parent) {
  const pos = [],
    rgb = [],
    c = new T.Color();
  const quad = (a, b, d, e, color) => {
    c.setHex(color);
    for (const p of [a, b, d, a, d, e]) {
      pos.push(p[0], p[1], -p[2]);
      rgb.push(c.r, c.g, c.b);
    }
  };
  // A strip across offsets o..q, following a height function along s.
  const strip = (from, to, o, q, h, k, color, step = 10) => {
    const n = Math.max(1, Math.ceil((to - from) / step));
    for (let i = 0; i < n; i++) {
      const s = from + ((to - from) * i) / n,
        e = from + ((to - from) * (i + 1)) / n;
      quad([s, h(s), o], [e, h(e), o], [e, k(e), q], [s, k(s), q], color);
    }
  };
  const finish = (name, decal = false, surface) => {
    if (!pos.length) return;
    const geometry = new T.BufferGeometry();
    geometry.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    geometry.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
    geometry.computeVertexNormals();
    // Paint is laid flat: light it from above whichever way it was wound.
    if (decal) {
      const n = geometry.attributes.normal;
      for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0);
    }
    const mesh = new T.Mesh(
      geometry,
      clearer(finishedMaterial(surface, "sheet", {
        vertexColors: true, side: T.DoubleSide,
        polygonOffset: decal, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      })),
    );
    mesh.name = name;
    mesh.receiveShadow = true;
    mesh.castShadow = !decal;
    parent.add(mesh);
  };
  return { quad, strip, finish };
}

function ribLines(g) {
  const [a, b] = towers,
    mid = (a + b) / 2,
    half = (b - a) / 2,
    n = 22,
    top = g(mid);
  const lower = (s) => top + 18 - 43 * ((s - mid) / half) ** 2;
  return { n, lower, upper: (s) => lower(s) + 8.5, at: (i) => a + ((b - a) * i) / n };
}
function arch({ beam }, g) {
  const { n, lower, upper, at } = ribLines(g);
  for (const side of [-1, 1]) {
    const o = side * 22;
    for (let i = 0; i < n; i++) {
      const s = at(i),
        e = at(i + 1);
      beam([s, lower(s), o], [e, lower(e), o], 1.9, 2.7, steel);
      // The upper chord is two flanges tied by crossed lacing bars.
      for (const h of [-0.75, 0.75])
        beam([s, upper(s) + h, o], [e, upper(e) + h, o], 1.8, 0.35, h > 0 ? steel : shade);
      for (let k = 0; k < 4; k++) {
        const p = s + ((e - s) * k) / 4,
          q = s + ((e - s) * (k + 1)) / 4;
        for (const flip of [-1, 1])
          for (const w of [-0.8, 0.8])
            beam([p, upper(p) - 0.65 * flip, o + w], [q, upper(q) + 0.65 * flip, o + w], 0.1, 0.22, steel);
      }
      // Diagonals lean toward the crown on both halves.
      const [low, high] = i < n / 2 ? [s, e] : [e, s];
      beam([low, lower(low), o], [high, upper(high), o], 0.9, 0.95, shade);
    }
    for (let i = 0; i <= n; i++) {
      const s = at(i),
        l = lower(s),
        u = upper(s),
        d = g(s);
      beam([s, l, o], [s, u, o], 1.3, 1.5, steel);
      beam([s - 1.5, l + 0.9, o], [s + 1.5, l + 0.9, o], 2.05, 3.6, steel);
      beam([s - 1.2, u, o], [s + 1.2, u, o], 1.95, 2, steel);
      if (l > d + 1) {
        for (const w of [-0.6, 0.6]) beam([s, d - 2, o + w], [s, l, o + w], 0.22, 1.5, steel);
        beam([s, d - 2, o], [s, l, o], 1.1, 0.25, shade);
        beam([s, d, o], [s, d + 0.7, o], 1.7, 2, steel);
      } else if (u < d - 3) beam([s, u, o], [s, d - 3, o], 1.3, 1.5, steel);
    }
  }
  // Floor beams, then the overhead bracing where trucks can pass beneath it.
  for (let i = 0; i <= n; i++) {
    const s = at(i);
    beam([s, g(s) - 3.6, -30], [s, g(s) - 3.6, 30], 0.9, 2.6, shade);
  }
  const clear = [];
  for (let i = 0; i <= n; i += 2) if (upper(at(i)) - g(at(i)) > 17) clear.push(at(i));
  clear.forEach((s, i) => {
    const u = upper(s);
    for (const h of [-1.9, 0.5]) beam([s, u + h, -22], [s, u + h, 22], 0.7, 0.35, steel);
    for (let k = 0; k < 8; k++) {
      const o = -22 + k * 5.5;
      beam([s, u - 1.9, o], [s, u + 0.5, o + 5.5], 0.3, 0.3, steel);
      beam([s, u + 0.5, o], [s, u - 1.9, o + 5.5], 0.3, 0.3, steel);
      beam([s, u - 1.9, o], [s, u + 0.5, o], 0.35, 0.35, shade);
    }
    for (const side of [-1, 1]) beam([s, u - 6, side * 21.6], [s, u - 1.9, side * 17.5], 0.5, 0.6, steel);
    if (i) {
      const p = clear[i - 1];
      for (const side of [-1, 1]) beam([p, upper(p), -22 * side], [s, u, 22 * side], 0.7, 0.5, shade);
    }
  });
}

function railing({ beam, rod, ball }, g) {
  const [a, b] = [towers[0] + 4, towers[1] - 4],
    n = 21;
  for (const side of [-1, 1]) {
    const o = side * 30.2;
    for (let i = 0; i <= n; i++) {
      const s = a + ((b - a) * i) / n,
        h = g(s) + 0.4;
      rod([s, h, o], [s, h + 4, o], 0.62, pale);
      rod([s, h, o], [s, h + 0.35, o], 1, pale);
      ball(s, h + 4, o, 0.74, pale);
      if (i === n) break;
      const e = a + ((b - a) * (i + 1)) / n,
        k = g(e) + 0.4;
      const along = (t, y) => [s + (e - s) * t, h + (k - h) * t + y, o];
      rod(along(0, 3.65), along(1, 3.65), 0.4, pale);
      beam(along(0, 2.95), along(1, 2.95), 0.2, 0.22, pale);
      beam(along(0, 0.45), along(1, 0.45), 0.2, 0.22, pale);
      for (let q = 0; q < 7; q++) {
        beam(along(q / 7, 0.45), along((q + 1) / 7, 2.95), 0.09, 0.15, pale);
        beam(along(q / 7, 2.95), along((q + 1) / 7, 0.45), 0.09, 0.15, pale);
        if (q % 2) ball(...along(q / 7, 3.3), 0.42, pale);
      }
    }
  }
}

function masonry({ beam, block, rod, ball }, { quad, strip }, g, raised) {
  const [a, b] = towers;
  // Granite parapets on the approaches, with a rounded coping.
  for (const side of [-1, 1]) {
    const o = side * 30.4;
    for (const [from, to] of [[14, a - 5], [b + 5, head], [head + 9, END]]) {
      for (let s = from; s < to - 0.01; s += 12) {
        const e = Math.min(to, s + 12);
        beam([s, g(s) + 1.5, o], [e, g(e) + 1.5, o], 1.25, 3.4, granite);
        beam([s + 0.04, g(s) + 3.4, o], [e - 0.04, g(e) + 3.4, o], 1.75, 0.5, coping);
        beam([s + 0.04, g(s) + 3.7, o], [e - 0.04, g(e) + 3.7, o], 1.2, 0.22, coping);
      }
      for (const s of to - from > 80 ? [from, (from + to) / 2, to] : [from, to]) {
        // The wall runs straight into a tower, without a post.
        if (towers.some((t) => Math.abs(t - s) < 9)) continue;
        block(s, o, g(s) - 0.5, g(s) + 3.9, 4.4, 2, granite);
        block(s, o, g(s) + 3.9, g(s) + 4.6, 5, 2.5, coping);
      }
    }
    // Green picket railing before the first stone block.
    for (let s = START + 5; s < 12; s += 9.5) {
      const e = Math.min(12, s + 9.5),
        h = g(s) + 0.4,
        k = g(e) + 0.4;
      rod([s, h, o], [s, h + 4, o], 0.42, green);
      ball(s, h + 4.05, o, 0.5, green);
      for (const y of [0.4, 3.6]) beam([s, h + y, o], [e, k + y, o], 0.2, 0.2, green);
      for (let q = 1; q < 14; q++) {
        const p = s + ((e - s) * q) / 14,
          y = g(p) + 0.4;
        beam([p, y + 0.4, o], [p, y + 3.6, o], 0.08, 0.08, green);
      }
    }
  }
  // Towers at both ends of the arch.
  for (const s of towers)
    for (const side of [-1, 1]) {
      const o = side * 34,
        d = g(s);
      block(s, o, -10, d + 1, 10.5, 9.5, granite);
      block(s, o, d + 1, d + 2.7, 10.2, 7.8, granite);
      block(s, o, d + 2.7, d + 3.1, 10, 7.4, coping);
      block(s, o, d + 3.1, d + 13.5, 9.4, 6.6, granite);
      block(s, o, d + 3.1, d + 5.4, 10, 5.6, granite);
      // Bound bundles carved on the two narrow ends.
      for (const h of [6.4, 11.4]) {
        block(s, o, d + h, d + h + 1.5, 9.9, 5.4, coping);
        block(s, o, d + h + 0.5, d + h + 1, 10.2, 5.6, granite);
      }
      for (let k = -2; k <= 2; k++)
        for (const w of [-1, 1]) rod([s + w * 4.7, d + 7.8, o + k * 1.05], [s + w * 4.7, d + 11.5, o + k * 1.05], 1, coping);
      block(s, o, d + 13.3, d + 14, 10.1, 6.3, granite);
      block(s, o, d + 14, d + 14.75, 10.6, 6.4, coping);
      block(s, o, d + 14.75, d + 18.2, 7.4, 5, granite);
      block(s, o, d + 18.2, d + 18.7, 7.9, 5.5, coping);
    }
  // Side walls carry a masonry arch between each tower and its bank.
  // In the flat view there is no clearance for either arch. Its spring
  // line is 1 ft above the datum, which would cross the entire roadway.
  const openings = raised ? [[120, 173], [491, 546]] : [];
  const hollow = (s) => {
    for (const [p, q] of openings)
      if (s >= p && s <= q) {
        const t = (2 * s - p - q) / (q - p);
        return 1 + (g(s) - 7) * Math.sqrt(Math.max(0, 1 - t * t));
      }
    return -10;
  };
  for (const [from, to] of [[-10, a - 4], [b + 4, END]]) {
    const cuts = openings.flat().filter((s) => s > from && s < to);
    const edges = [from, ...cuts, to];
    for (let i = 1; i < edges.length; i++) {
      const p = edges[i - 1],
        q = edges[i],
        open = openings.some(([x]) => x === p);
      for (const o of [-31, 31])
        strip(p, q, o, o, (s) => g(s) - 0.2, open ? hollow : () => -10, concrete, open ? 2.5 : 12);
      if (open) {
        strip(p, q, -31, 31, hollow, hollow, 0x8f8778, 2.5);
        for (const o of [-31.25, 31.25]) strip(p, q, o, o, hollow, (s) => hollow(s) + 2, coping, 2.5);
      }
    }
    for (const o of [-31.4, 31.4]) strip(from, to, o, o, (s) => g(s) + 0.4, (s) => g(s) - 1.2, coping);
  }
  quad([END, g(END), -31], [END, g(END), 31], [END, -10, 31], [END, -10, -31], concrete);
}

// A green steel stair on each side of the Boston approach. It leaves a stone
// landing outside the parapet and runs back toward the river along the wall.
const head = 640;
function stairs({ beam, block, rod }, g, land) {
  for (const side of [-1, 1]) {
    const inner = 31.9,
      outer = 37.4,
      mid = side * ((inner + outer) / 2),
      top = g(head) + 0.4,
      ground = (s) => land(...place(s, mid));
    // Landing, its stone parapet and the wall that carries it.
    block(head + 4.5, side * 35, ground(head + 4.5) - 3, top - 0.05, 9.6, 8.4, concrete);
    for (const [s, o, along, across] of [[head + 4.6, 38.9, 10.6, 1.3], [head + 9.6, 35, 1.3, 7.6]]) {
      block(s, side * o, top - 0.5, top + 3.3, along, across, granite);
      block(s, side * o, top + 3.3, top + 3.9, along + 0.5, across + 0.5, coping);
    }
    block(head + 0.6, side * 38.9, top - 0.5, top + 3.5, 3.4, 2.1, granite);
    block(head + 0.6, side * 38.9, top + 3.5, top + 4.2, 4, 2.7, coping);

    const rise = 0.58,
      run = 0.95;
    let s = head,
      h = top,
      count = 0;
    const flights = [[[s, h]]];
    while (h - ground(s) > 0.7 && count < 90) {
      count++;
      h -= rise;
      const wide = count % 16 === 0 && h - ground(s) > 4 ? 5 : run;
      block(s - wide / 2, mid, h - 0.12, h, wide + 0.08, outer - inner, count % 2 ? stairGreen : 0x697963);
      beam([s, h, mid], [s, h + rise, mid], outer - inner, 0.08, 0x566450);
      if (wide > run) {
        // An intermediate landing on two steel posts.
        flights.at(-1).push([s, h]);
        flights.push([[s, h], [s - wide, h]], [[s - wide, h]]);
        for (const o of [inner + 0.5, outer - 0.3])
          rod([s - wide / 2, ground(s) - 1, side * o], [s - wide / 2, h - 0.1, side * o], 0.6, stairGreen);
      }
      s -= wide;
    }
    flights.at(-1).push([s, h]);
    for (const [[p, y], [q, z]] of flights) {
      if (p - q < 0.5) continue;
      for (const o of [inner, outer]) beam([p, y - 0.45, side * o], [q, z - 0.45, side * o], 0.25, 1.15, stairGreen);
      const o = side * outer,
        at = (t, up) => [p + (q - p) * t, y + (z - y) * t + up, o];
      beam(at(0, 3.5), at(1, 3.5), 0.34, 0.3, stairGreen);
      beam(at(0, 0.45), at(1, 0.45), 0.2, 0.2, stairGreen);
      rod([p, y + 3, side * (inner + 0.2)], [q, z + 3, side * (inner + 0.2)], 0.17, stairGreen);
      const pickets = Math.max(2, Math.round((p - q) / 0.55));
      for (let k = 1; k < pickets; k++) beam(at(k / pickets, 0.45), at(k / pickets, 3.5), 0.1, 0.1, stairGreen);
      for (const t of [0, 1]) {
        beam(at(t, -0.6), at(t, 4.1), 0.62, 0.62, stairGreen);
        beam(at(t, 4.1), at(t, 4.35), 0.85, 0.85, 0x82927b);
      }
    }
    block(s - 2, mid, ground(s - 2) - 1, ground(s - 2) + 0.3, 5, outer - inner + 1, 0xa39d90);
  }
}

// Round rivet heads on the plates that face the road and the sidewalks.
function rivets(parent, g) {
  const { n, lower, at } = ribLines(g);
  const spots = [];
  const slope = (s) => (lower(s + 0.5) - lower(s - 0.5));
  for (const side of [-1, 1])
    for (const face of [-1, 1]) {
      const add = (s, h, out) => {
        if (h > g(s) + 0.3) spots.push([s, h, side * 22 + face * out, face]);
      };
      for (let i = 0; i < n; i++) {
        const p = at(i),
          q = at(i + 1);
        for (let s = p + 1.9, k = 0; s < q - 1.8; s += 0.75, k++) {
          // The chord is straight between joints, so measure along its chord line.
          const line = lower(p) + ((lower(q) - lower(p)) * (s - p)) / (q - p),
            tilt = Math.hypot(1, slope(s));
          for (const edge of [-1.08, 1.08]) add(s, line + edge * tilt, 0.96);
          add(s, line + (k % 2 ? 0.72 : -0.72) * tilt, 0.96);
        }
        // Splice plate at mid-panel.
        const m = (p + q) / 2,
          line = (lower(p) + lower(q)) / 2;
        for (const x of [-0.35, 0.35]) for (const y of [-0.36, 0, 0.36]) add(m + x, line + y, 0.96);
      }
      for (let i = 0; i <= n; i++) {
        const s = at(i),
          l = lower(s);
        for (let x = -2; x <= 2; x++)
          for (let y = -2; y <= 2; y++) if (Math.abs(x) + Math.abs(y) > 1) add(s + x * 0.62, l + 0.9 + y * 0.75, 1.035);
        // Pairs up the post between the chords.
        for (let y = 3.2; y < 7; y += 0.8) for (const x of [-0.5, 0.5]) add(s + x, l + y, 0.66);
        for (const x of [-0.8, 0, 0.8]) for (const y of [-0.6, 0.6]) add(s + x, l + 8.5 + y, 0.985);
      }
    }
  const shape = new T.SphereGeometry(0.5, 5, 2, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2);
  const mesh = new T.InstancedMesh(shape, clearer(finishedMaterial("steel", "rivet", { color: 0x7c8272 })), spots.length);
  const m = new T.Matrix4(),
    turn = new T.Matrix4().makeRotationY(Math.PI),
    size = new T.Matrix4().makeScale(0.24, 0.24, 0.22);
  spots.forEach(([s, h, o, face], i) => {
    // Local z runs opposite to o.
    m.makeTranslation(s, h, -o);
    if (face > 0) m.multiply(turn);
    mesh.setMatrixAt(i, m.multiply(size));
  });
  mesh.name = "BU Bridge rivets";
  mesh.receiveShadow = true;
  parent.add(mesh);
}

function roadway({ beam, block, rod }, { strip, quad }, paint, g) {
  const up = (h) => (s) => g(s) + h;
  // Bedding just under the City's own pavement, which ends near mid-river.
  strip(START, END, -20.2, 20.6, up(-0.14), up(-0.14), 0x505255);
  for (const side of [-1, 1]) {
    strip(START, END, side * 20.4, side * 30.2, up(0.24), up(0.24), 0xaca596);
    strip(towers[0], towers[1], side * 31, side * 31, up(0.3), up(-3.2), steel);
    strip(START, END, side * 20.4, side * 20.4, up(-0.14), up(0.24), 0xaca596);
  }
  strip(towers[0], towers[1], -31, 31, up(-3), up(-3), 0x6d7165);
  const line = (from, to, o, w, color, h = 0.045) => paint.strip(from, to, o - w / 2, o + w / 2, up(h), up(h), color, 12);
  for (const side of [-1, 1]) {
    line(10, END, side * 17.6, 4.2, 0x3f6148, 0.035);
    line(10, END, side * 15, 0.36, 0xd9d6cb);
    for (let s = 24; s < END; s += 24) {
      rod([s, g(s), side * 14.8], [s, g(s) + 2.7, side * 14.8], 0.27, 0xf0efe8);
      block(s, side * 14.8, g(s), g(s) + 0.12, 0.8, 0.8, 0x34373a);
    }
    // Low concrete curb with a metal rail along its top.
    for (let s = 10; s < END; s += 12) {
      const e = Math.min(END, s + 12),
        o = side * 20.5;
      beam([s, g(s) + 0.5, o], [e, g(e) + 0.5, o], 1, 1.2, 0xa9a599);
      beam([s, g(s) + 2, o - side * 0.35], [e, g(e) + 2, o - side * 0.35], 0.22, 0.6, 0xb7bbb8);
      for (const k of [s + 0.2, (s + e) / 2]) block(k, o, g(k) + 1, g(k) + 2.1, 0.45, 0.5, 0x8e9390);
    }
  }
  // Yellow center lines, on the City's mapped alignment and on past its end.
  const bends = [
    [0, -3.99], [100, -3.89], [150, -4.13], [200, -4.4], [235, -4.1], [270, -4.42], [301, -4.28],
    [335, -4.77], [350, -3.92], [383, -1.96], [400, -0.72], [440, 2.2], [466, 4.08], [487, 5.16], [END, 5.25],
  ];
  for (let i = 1; i < bends.length; i++) {
    const [[p, a], [q, b]] = [bends[i - 1], bends[i]];
    for (const w of [-0.45, 0.45]) {
      const off = (s) => a + w + ((b - a) * (s - p)) / (q - p);
      const n = Math.ceil((q - p) / 12);
      for (let k = 0; k < n; k++) {
        const s = p + ((q - p) * k) / n,
          e = p + ((q - p) * (k + 1)) / n,
          h = g(s) + 0.05,
          j = g(e) + 0.05;
        paint.quad([s, h, off(s) - 0.24], [e, j, off(e) - 0.24], [e, j, off(e) + 0.24], [s, h, off(s) + 0.24], 0xd09a34);
      }
    }
  }
  // Tall green poles with one curved arm over the traffic.
  for (const [s, side] of [[40, -1], [95, 1], [150, -1], [515, 1], [585, -1], [655, 1]]) {
    const o = side * 21.8,
      h = g(s) + 0.4;
    rod([s, h, o], [s, h + 2.4, o], 1.25, green);
    rod([s, h + 2.4, o], [s, h + 27, o], 0.55, green);
    let p = [s, h + 27, o];
    for (let k = 1; k <= 5; k++) {
      const t = k / 5,
        q = [s, h + 27 + 2.6 * Math.sin((t * Math.PI) / 2), o - side * 8 * t];
      rod(p, q, 0.28, green);
      p = q;
    }
    beam([s, p[1], p[2]], [s, p[1] - 0.1, p[2] - side * 2.4], 0.9, 0.35, 0x6f7a76);
  }
}

// MassGIS centerline of the one track in place, in the same local feet. The
// last point is cut back to the foot of the Memorial Drive embankment.
export const track = [
  [-69, -9567.2], [-21.2, -9568.6], [33.9, -9564.3], [84.7, -9554.1], [144.2, -9538.1], [204.3, -9508.9],
  [239.1, -9479.8], [689.2, -9073.2], [764, -8995.6],
];
const south = track[6],
  north = track[7];
const R = Math.hypot(north[0] - south[0], north[1] - south[1]);
const V = [(north[0] - south[0]) / R, (north[1] - south[1]) / R];
export const railLevel = (u) => 11.4 + (0.6 * Math.max(-300, Math.min(R + 150, u))) / R;
const railAt = (x, y) => (x - south[0]) * V[0] + (y - south[1]) * V[1];
const piers = Array.from({ length: 7 }, (_, i) => 12 + (i * (R - 14)) / 6);
// The ends of each river pier under the rail bridge, for boats to steer clear of.
export const railPiers = piers.slice(1, 6).map((u) =>
  [-29.6, 46.6].map((t) => {
    const a = u + t * (E[0] * V[0] + E[1] * V[1]),
      b = 8.5 + t * (E[1] * V[0] - E[0] * V[1]);
    return [south[0] + V[0] * a - V[1] * b, south[1] + V[1] * a + V[0] * b];
  }),
);

// Handoff for another layer that brings its own track and trains, such as the
// Grand Junction layer proposed in #113. The structure stays. The other layer
// sets its rails in the bays, at this height, and hides the plain track here.
const BAYS = [0, 17],
  EASE = 160;
const leftOf = (x, y) => (y - south[1]) * V[0] - (x - south[0]) * V[1];
// 1 on the bridge, easing to 0 along the approaches.
function seated(x, y) {
  const d = leftOf(x, y);
  if (d < -150 || d > 150) return 0;
  const u = railAt(x, y),
    t = Math.max(0, 1 - Math.max(0, -u, u - R) / EASE);
  return t * t * (3 - 2 * t);
}
export function onRailBridge(x, y) {
  const u = railAt(x, y),
    d = leftOf(x, y);
  return u > piers[0] && u < piers[6] && d > -24 && d < 40;
}
// Top of rail on the bridge, eased into the caller's own height beyond it.
export function railHeight(x, y, beyond) {
  const w = seated(x, y);
  return w ? beyond + (railLevel(railAt(x, y)) - beyond) * w : beyond;
}
// Move a track sideways into bay 0 (downstream, in use) or bay 1 (upstream).
export function seatTrack(line, bay = 0) {
  const out = [];
  for (let i = 1; i < line.length; i++) {
    const [a, b] = line[i - 1],
      [c, d] = line[i],
      len = Math.hypot(c - a, d - b) || 1;
    const near = [0, 0.25, 0.5, 0.75, 1].some((t) => seated(a + (c - a) * t, b + (d - b) * t));
    const n = near ? Math.ceil(len / 10) : 1;
    for (let k = 0; k < n; k++) {
      const x = a + ((c - a) * k) / n,
        y = b + ((d - b) * k) / n,
        w = seated(x, y);
      out.push([x, y, w, -(d - b) / len, (c - a) / len]);
    }
  }
  // The sideways move that puts this track on the bay's centerline.
  const middle = out.filter(([x, y, w]) => w === 1 && Math.abs(railAt(x, y) - R / 2) < 60);
  const move = middle.length ? BAYS[bay] - middle.reduce((s, [x, y]) => s + leftOf(x, y), 0) / middle.length : 0;
  return [...out.map(([x, y, w, nx, ny]) => [x + nx * move * w, y + ny * move * w]), line.at(-1)];
}
// Show one track at a time. Returns whether this bridge is on screen, so the
// other layer knows when to hide its own.
export function shareRailway(river, other) {
  const own = river?.getObjectByName("Grand Junction track");
  if (own) own.visible = !other;
  return !!river?.visible && !!river.getObjectByName("Grand Junction rail bridge");
}

function railBridge(scene, terrain) {
  const parent = new T.Group();
  parent.name = "Grand Junction rail bridge";
  parent.position.set(south[0], 0, -south[1]);
  parent.rotation.y = Math.atan2(V[1], V[0]);
  const draw = kit(parent),
    { beam, block } = draw,
    paint = graffiti(parent);
  const first = piers[0],
    end = piers[6];
  // Granite piers lie along the current, so they cross the tracks at a skew
  // and every girder ends a little farther along than its neighbor.
  const e = [E[0] * V[0] + E[1] * V[1], -E[0] * V[1] + E[1] * V[0]];
  const skew = (d) => ((d - 8.5) * e[0]) / e[1];
  // Two side-by-side bays. Upstream has lost its track and floor.
  for (const [center, live] of [[0, true], [17, false]]) {
    for (const side of [-1, 1]) {
      const d = center + side * 7,
        outer = (live && side < 0) || (!live && side > 0);
      for (let i = 0; i < 6; i++) {
        const a = piers[i] + 0.7 + skew(d),
          b = piers[i + 1] - 0.7 + skew(d),
          m = railLevel((a + b) / 2),
          low = m - 5,
          high = m + 3.2;
        beam([a, (low + high) / 2, d], [b, (low + high) / 2, d], 0.35, high - low, rust);
        for (const h of [low, high]) beam([a, h, d], [b, h, d], 1.7, 0.3, h === high ? 0x704636 : rust);
        const count = 20;
        for (let k = 0; k <= count; k++) {
          const u = a + 0.3 + ((b - a - 0.6) * k) / count;
          for (const face of [-1, 1])
            beam([u, low, d + face * 0.42], [u, high, d + face * 0.42], 0.5, 0.2, paint.rib(i, k, face, face === side && outer));
        }
        // Two service pipes on brackets along the downstream side.
        if (live && side < 0) {
          for (const [h, o] of [[low + 1.5, -1.5], [low + 0.7, -1.75]]) beam([a, h, d + o], [b, h, d + o], 0.5, 0.5, 0x9b8f88, "rod");
          for (let u = a + 3; u < b; u += 7) beam([u, low + 0.45, d], [u, low + 1.15, d - 2.1], 0.3, 0.25, 0xb59a86);
        }
        // Painted faces: both outsides, and the insides seen from the deck.
        paint.girder(i, a, b, low + 0.2, high - 0.2, d + side * 0.2, side, outer);
        paint.girder(i, a, b, low + 0.2, high - 0.2, d - side * 0.2, -side, false);
      }
    }
    for (let i = 0; i < 6; i++) {
      const a = piers[i] + skew(center),
        b = piers[i + 1] + skew(center),
        n = 11,
        step = (b - a) / n;
      for (let k = 0; k <= n; k++) {
        const u = Math.min(b - 1, Math.max(a + 1, a + k * step)),
          h = railLevel(u) - 2.6;
        beam([u, h, center - 6.8], [u, h, center + 6.8], 0.8, 1.5, k % 2 ? rust : rustDark);
        for (const side of [-1, 1])
          beam([u, h + 0.6, center + side * 4.6], [u, h + 4.8, center + side * 6.7], 0.3, 0.5, rust);
        if (k < n) {
          for (const o of [-3, 3]) beam([u, h + 0.6, center + o], [u + step, h + 0.6, center + o], 0.7, 1.1, rustDark);
          if (!live) beam([u, h, center - 6.6], [u + step, h, center + 6.6], 0.4, 0.3, rust);
        }
      }
    }
  }
  piers.forEach((u, i) => {
    const m = railLevel(u) - 5.2,
      bank = i === 0 || i === 6,
      from = -29,
      // The painted river piers reach well out from under the girders.
      to = bank ? 29 : 46;
    const p = (t, h) => [u + t * e[0], h, 8.5 + t * e[1]];
    const blue = i === 2 || i === 3 || i === 4;
    beam(p(from, (m - 11) / 2), p(to, (m - 11) / 2), 8, m + 9, bank ? 0x8d8271 : blue ? 0x8f8674 : 0x9b907d);
    beam(p(from - 0.6, m - 0.7), p(to + 0.6, m - 0.7), 9.2, 1.4, 0xa89d89);
    if (!bank) paint.pier(i, p, from, to, -3, m - 1.5, 4.06, e);
    // Bearing blocks under each girder.
    for (const d of [-7, 7, 10, 24]) block(u + skew(d), d, m - 0.1, m + 0.4, 3, 2, rustDark);
  });
  draw.finish("Rail bridge steel and stone");
  paint.finish();
  scene.add(parent);

  // Track in world feet: it follows the state centerline off both ends. The
  // earth under the approaches is separate, so it stays when the track is hidden.
  const line = new T.Group(),
    earth = new T.Group();
  line.name = "Grand Junction track";
  earth.name = "Grand Junction approach banks";
  const t = kit(line),
    bank = kit(earth);
  const height = (x, y) => {
    const u = railAt(x, y);
    return u > first && u < end ? railLevel(u) : Math.max(railLevel(u), terrain.land.elevationAt(x, y) + 1);
  };
  const w = (x, y, h) => [x, h, y];
  for (let i = 1; i < track.length; i++) {
    const [a, b] = track[i - 1],
      [c, d] = track[i],
      len = Math.hypot(c - a, d - b),
      dx = (c - a) / len,
      dy = (d - b) / len;
    for (let q = 0; q < len; q += 1.9) {
      const x = a + dx * q,
        y = b + dy * q,
        h = height(x, y) - 0.75;
      t.beam(w(x + dy * 4.25, y - dx * 4.25, h), w(x - dy * 4.25, y + dx * 4.25, h), 0.75, 0.6, Math.round(q / 1.9) % 3 ? 0x6a5a4b : 0x57493d);
    }
    const n = Math.ceil(len / 20);
    for (let k = 0; k < n; k++) {
      const p = (len * k) / n,
        r = (len * (k + 1)) / n;
      const x = a + dx * p, y = b + dy * p, X = a + dx * r, Y = b + dy * r;
      for (const o of [-2.4, 2.4, -1.6, 1.6]) {
        const guard = Math.abs(o) < 2;
        if (guard && !(railAt(x, y) > first && railAt(X, Y) < end)) continue;
        t.beam(w(x + dy * o, y - dx * o, height(x, y) - 0.2), w(X + dy * o, Y - dx * o, height(X, Y) - 0.2), 0.24, 0.5, guard ? 0x6b4636 : 0x8b7a6d);
      }
      const u = railAt((x + X) / 2, (y + Y) / 2);
      if (u < first || u > end)
{
        // Ballast on an earth bank that reaches down to the measured ground.
        const top = Math.min(height(x, y), height(X, Y)) - 0.95,
          foot = Math.min(terrain.land.elevationAt(x, y), terrain.land.elevationAt(X, Y)) - 1.5;
        t.beam(w(x, y, top - 0.5), w(X, Y, top - 0.5), 12, 1, 0x837a70);
        if (top - 1 > foot) bank.beam(w(x, y, (top - 1 + foot) / 2), w(X, Y, (top - 1 + foot) / 2), 16, top - 1 - foot, 0x6d6551);
      }
    }
  }
  t.finish("Track");
  bank.finish("Approach banks");
  scene.add(line, earth);
}

export function buBridge(scene, terrain) {
  const level = terrain.enabled ? deckLevel : () => 0;
  const parent = new T.Group();
  parent.name = "BU Bridge";
  const road = new T.Group();
  road.name = "BU Bridge road and arch";
  road.position.set(origin[0], 0, -origin[1]);
  road.rotation.y = Math.atan2(U[1], U[0]);
  parent.add(road);
  const draw = kit(road),
    skin = sheets(road),
    paint = sheets(road);
  arch(draw, level);
  railing(draw, level);
  masonry(draw, skin, level, terrain.enabled);
  towerFronts(road, draw, towers, level, { granite, coping });
  bronze(road, towers[1], level(towers[1]));
  roadway(draw, skin, paint, level);
  rivets(road, level);
  if (terrain.enabled) stairs(draw, level, (x, y) => terrain.land.elevationAt(x, y));
  const painted = new Set([steel, shade, pale, green, stairGreen]);
  draw.finish("BU Bridge", {box: color => painted.has(color) ? 1 : 0, rod: "iron"});
  skin.finish("BU Bridge deck and walls", false, "stone");
  paint.finish("BU Bridge lanes", true);
  // A level street view has no room for the lower crossing.
  if (terrain.enabled) railBridge(parent, terrain);
  scene.add(parent);
  return parent;
}
