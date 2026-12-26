// Turn the measured dimensions in data/permit-models into triangles. No drawing is copied.
// Plan points are feet right and up on the plan sheet from the model's origin, before the lot is turned.
// Heights stay on the drawing's own datum until they leave this file.
import earcut from "earcut";

const add = ([x, y], [u, v], k) => [x + u * k, y + v * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1];
const area = (p) => p.reduce((sum, a, i) => {
  const b = p[(i + 1) % p.length];
  return sum + a[0] * b[1] - b[0] * a[1];
}, 0) / 2;

function edge(a, b) {
  const length = Math.hypot(b[0] - a[0], b[1] - a[1]), along = [(b[0] - a[0]) / length, (b[1] - a[1]) / length];
  return { a, b, length, along, out: [along[1], -along[0]] };
}

// The finished wall edges by name. An edge without a finish is a seam inside the building.
export function wallsOf(model) {
  const found = [];
  for (const volume of model.volumes) volume.outline.forEach(([x, y, finish, name, top], i) => {
    const [u, v] = volume.outline[(i + 1) % volume.outline.length];
    if (finish) found.push({ ...edge([x, y], [u, v]), finish, name, bottom: volume.bottom, top: volume.top, parapet: top, trims: volume.trims });
  });
  return found;
}

const elevationOf = (name) => /^(ground|office)-east$|^east/.test(name) ? "east" : /^north/.test(name) ? "north"
  : /^west/.test(name) ? "west" : "south";

// Convert a distance read along an elevation into a distance along one wall.
function onWall(model, wall, at) {
  const { origin, toward } = model.elevations[elevationOf(wall.name)], size = Math.hypot(...toward);
  const p = add(origin, toward, at / size);
  return dot([p[0] - wall.a[0], p[1] - wall.a[1]], wall.along);
}

// An opening can name its wall, or name a side of the plan: "+x", "-x", "+y" or "-y". Its place is then the
// plan coordinate along that side, and it goes on the outermost wall there. `inner` steps back past nearer walls.
// On an angled building it can give a plan point instead, as `near`, and it goes on the closest wall.
const SIDES = { "+x": [1, 0], "-x": [-1, 0], "+y": [0, 1], "-y": [0, -1] };
function nearWall(walls, point, width, bottom, top) {
  const holds = walls.filter((w) => bottom > w.bottom - 0.01 && top < w.top + 0.01).map((w) => {
    const from = [point[0] - w.a[0], point[1] - w.a[1]];
    return { wall: w, s: dot(from, w.along), gap: Math.abs(dot(from, w.out)) };
  }).filter(({ wall, s }) => s - width / 2 > -0.01 && s + width / 2 < wall.length + 0.01);
  return holds.sort((a, b) => a.gap - b.gap)[0];
}
function sideWall(walls, { side, at, inner = 0 }, width, bottom, top) {
  const out = SIDES[side], axis = out[0] ? 1 : 0;
  const holds = walls.filter((w) => dot(w.out, out) > 0.7 && bottom > w.bottom - 0.01 && top < w.top + 0.01).map((w) => {
    const s = (at - w.a[axis]) / w.along[axis];
    return { wall: w, s, reach: dot(add(w.a, w.along, s), out) };
  }).filter(({ wall, s }) => s - width / 2 > -0.01 && s + width / 2 < wall.length + 0.01);
  return holds.sort((a, b) => b.reach - a.reach)[inner];
}

export function openingsOf(model, walls = wallsOf(model)) {
  const found = [];
  const place = (spec, width, bottom, top, extra) => {
    if (spec.side || spec.near) {
      const hit = spec.near ? nearWall(walls, spec.near, width, bottom, top) : sideWall(walls, spec, width, bottom, top);
      if (!hit) throw Error(`No wall holds the opening at ${spec.near || spec.side + " " + spec.at}, ${bottom} to ${top} ft`);
      found.push({ wall: hit.wall, left: hit.s - width / 2, right: hit.s + width / 2, bottom, top, ...extra });
      return;
    }
    const { wall: name, at } = spec;
    const wall = walls.find((w) => {
      if (w.name !== name || bottom < w.bottom || top > w.top) return false;
      const s = onWall(model, w, at);
      return s - width / 2 > -0.01 && s + width / 2 < w.length + 0.01;
    });
    if (!wall) throw Error(`No ${name} wall holds the opening at ${at} ft, ${bottom} to ${top} ft`);
    const s = onWall(model, wall, at);
    found.push({ wall, left: s - width / 2, right: s + width / 2, bottom, top, ...extra });
  };
  for (const w of model.windows) for (const level of w.levels) {
    const type = model.windowTypes[w.type], floor = model.levels[level];
    place(w, type.width, floor + type.bottom, floor + type.top,
      { level, type: w.type, mullion: type.mullion, bars: type.bars, rail: type.rail && floor + type.rail });
  }
  for (const d of model.doors || []) place(d, d.width, d.bottom, d.top, { door: true, glazed: d.glazed, bars: d.bars, rail: d.rail });
  return found;
}

export function permitShape(model) {
  const parts = new Map(), walls = wallsOf(model), openings = openingsOf(model, walls);
  const push = (finish, points, uvs) => {
    if (!parts.has(finish)) parts.set(finish, { positions: [], uvs: [] });
    const part = parts.get(finish);
    points.forEach(([x, y, z], i) => {
      part.positions.push(x, z - model.grade, -y);
      part.uvs.push(...uvs[i]);
    });
  };
  // A flat piece of wall, moved out from its face by `out` feet. Holes are [left, right, bottom, top].
  const face = (w, finish, left, right, bottom, top, out = 0, holes = [], uv) => {
    const ring = [[left, bottom], [right, bottom], [right, top], [left, top]], flat = ring.flat(), starts = [];
    for (const [l, r, b, t] of holes) {
      starts.push(flat.length / 2);
      flat.push(l, b, l, t, r, t, r, b);
    }
    const at = (i) => [flat[2 * i], flat[2 * i + 1]], cuts = earcut(flat, starts);
    for (let i = 0; i < cuts.length; i += 3) {
      let tri = [at(cuts[i]), at(cuts[i + 1]), at(cuts[i + 2])];
      if (area(tri) < 0) tri.reverse();
      push(finish, tri.map(([s, z]) => [...add(add(w.a, w.along, s), w.out, out), z]),
        tri.map(([s, z]) => uv ? [(s - left) / (right - left), (z - bottom) / (top - bottom)] : [s, z - model.levels[1]]));
    }
  };
  const flat = (finish, ring, z, down = false) => {
    const cuts = earcut(ring.flat());
    for (let i = 0; i < cuts.length; i += 3) {
      let tri = [ring[cuts[i]], ring[cuts[i + 1]], ring[cuts[i + 2]]];
      if (area(tri) < 0 !== down) tri.reverse();
      push(finish, tri.map((p) => [...p, z]), tri);
    }
  };
  const block = (finish, ring, bottom, top, topFinish = finish) => {
    if (area(ring) < 0) ring = [...ring].reverse();
    ring.forEach((a, i) => {
      const w = edge(a, ring[(i + 1) % ring.length]);
      face(w, finish, 0, w.length, bottom, top);
    });
    flat(topFinish, ring, top);
    flat(finish, ring, bottom, true);
  };
  // A box along a wall, from `back` to `front` feet out from its face.
  const strip = (finish, w, left, right, bottom, top, back, front) => {
    const at = (s, out) => add(add(w.a, w.along, s), w.out, out);
    block(finish, [at(left, front), at(right, front), at(right, back), at(left, back)], bottom, top);
  };

  for (const w of walls) {
    const holes = openings.filter((o) => o.wall === w);
    face(w, w.finish, 0, w.length, w.bottom, w.top, 0, holes.map((o) => [o.left, o.right, o.bottom, o.top]));
    if (w.finish === "storefront") {
      const rail = model.storefrontRail;
      for (const s of [0.1, w.length / 2, w.length - 0.1]) strip("frame", w, s - 0.1, s + 0.1, Math.max(w.bottom, model.grade), w.top, 0, 0.12);
      if (rail) strip("frame", w, 0, w.length, rail, rail + 0.2, 0, 0.12);
    }
    // A cornice, sill or water table that runs around the whole volume.
    for (const [bottom, top, out, finish = "coping"] of w.trims || []) strip(finish, w, -out, w.length + out, bottom, top, -0.05, out);
    if (w.parapet > w.top) {
      if (w.parapet - 0.95 > w.top) strip(w.finish, w, 0, w.length, w.top, w.parapet - 0.95, -1, 0);
      strip("coping", w, -0.25, w.length + 0.25, w.parapet - 0.95, w.parapet, -1, 0.25);
    }
  }
  const depth = 0.32;
  for (const o of openings) {
    const { wall: w, left, right, bottom, top } = o, trim = 0.17;
    const p = (s, z, out) => [...add(add(w.a, w.along, s), w.out, out), z];
    for (const [a, b] of [[[left, bottom], [right, bottom]], [[right, bottom], [right, top]], [[right, top], [left, top]], [[left, top], [left, bottom]]]) {
      const q = [p(...a, 0), p(...b, 0), p(...b, -depth), p(...a, -depth)];
      push("frame", [q[0], q[1], q[2], q[0], q[2], q[3]], Array(6).fill([0, 0]));
    }
    face(w, o.door && !o.glazed ? "door" : "glass", left, right, bottom, top, -depth, [], true);
    const bar = (l, r, b, t) => face(w, "frame", l, r, b, t, 0.12 - depth);
    bar(left, right, bottom, bottom + trim);
    bar(left, right, top - trim, top);
    bar(left, left + trim, bottom, top);
    bar(right - trim, right, bottom, top);
    if (o.rail) bar(left, right, o.rail - 0.14, o.rail + 0.14);
    for (const b of o.bars || []) bar(left + b - 0.12, left + b + 0.12, bottom, top);
    if (o.mullion) bar((left + right) / 2 - 0.12, (left + right) / 2 + 0.12, o.rail || bottom, top);
  }
  for (const [name, finish, from, to, bottom, top] of model.accents || []) {
    const w = walls.find((v) => v.name === name), s = [onWall(model, w, from), onWall(model, w, to)];
    face(w, finish, Math.min(...s), Math.max(...s), bottom, top, 0.05);
  }
  for (const [name, bottom, top] of model.bands || []) {
    const w = walls.find((v) => v.name === name);
    strip("coping", w, -0.2, w.length + 0.2, bottom, top, 0, 0.2);
  }
  for (const volume of model.volumes) {
    const ring = volume.outline.map((p) => p.slice(0, 2));
    if (volume.roof !== false) flat(volume.roof || "roof", ring, volume.top);
    if (volume.soffit) flat("soffit", ring, volume.bottom, true);
  }
  // Decks, steps, posts and canopies are plain blocks.
  for (const c of model.canopies || []) block(c.finish || "coping", c.outline, c.bottom, c.top);
  for (const { line, bottom, top, finish = "screen" } of [model.screen || [], model.railings || []].flat())
    for (let i = 1; i < line.length; i++) {
      const w = edge(line[i - 1], line[i]);
      if (finish !== "railing") {
        strip(finish, w, 0, w.length, bottom, top, -0.1, 0.1);
        continue;
      }
      face(w, "railing", 0, w.length, bottom, top);
      strip("frame", w, 0, w.length, top - 0.15, top, -0.08, 0.08);
    }
  // A sloped roof plane or a gable, listed as x, y, z corners.
  for (const { finish, corners } of model.slopes || []) {
    const [a, b, c] = corners, u = b.map((v, i) => v - a[i]), v = c.map((q, i) => q - a[i]);
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]].map(Math.abs);
    const drop = n.indexOf(Math.max(...n)), cuts = earcut(corners.flatMap((p) => p.filter((_, i) => i !== drop)));
    const slant = Math.hypot(...n) / (Math.hypot(n[0], n[1]) || 1);
    for (let i = 0; i < cuts.length; i += 3) {
      const tri = [corners[cuts[i]], corners[cuts[i + 1]], corners[cuts[i + 2]]];
      const uv = tri.map(([x, y, z]) => n[2] < 1e-6 ? [n[0] > n[1] ? y : x, z - model.levels[1]] : [n[0] > n[1] ? y : x, z * slant]);
      push(finish, tri, uv);
      push(finish, [...tri].reverse(), [...uv].reverse());
    }
  }
  for (const ring of model.greenRoofs || []) flat("sedum", ring, model.roof + 0.25);
  if (model.sign) {
    const sign = model.sign, w = walls.find((v) => v.name === sign.wall), s = onWall(model, w, sign.at);
    face(w, "sign", s - sign.width / 2, s + sign.width / 2, sign.bottom, sign.top, 0.08, [], true);
  }
  return parts;
}
