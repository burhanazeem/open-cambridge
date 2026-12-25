// Turn the measured dimensions in data/permit-models into triangles. No drawing is copied.
// Plan points are feet east and north of the lot's southwest corner, before the lot is turned.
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
    if (finish) found.push({ ...edge([x, y], [u, v]), finish, name, bottom: volume.bottom, top: volume.top, parapet: top });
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

export function openingsOf(model, walls = wallsOf(model)) {
  const found = [];
  const place = (name, at, width, bottom, top, extra) => {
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
    place(w.wall, w.at, type.width, floor + type.bottom, floor + type.top,
      { level, type: w.type, mullion: type.mullion, rail: type.rail && floor + type.rail });
  }
  for (const d of model.doors) place(d.wall, d.at, d.width, d.bottom, d.top, { door: true });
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
      for (const s of [0.1, w.length / 2, w.length - 0.1]) strip("frame", w, s - 0.1, s + 0.1, model.grade, w.top, 0, 0.12);
      strip("frame", w, 0, w.length, 30.6, 30.8, 0, 0.12);
    }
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
    face(w, o.door ? "door" : "glass", left, right, bottom, top, -depth, [], true);
    const bar = (l, r, b, t) => face(w, "frame", l, r, b, t, 0.12 - depth);
    bar(left, right, bottom, bottom + trim);
    bar(left, right, top - trim, top);
    bar(left, left + trim, bottom, top);
    bar(right - trim, right, bottom, top);
    if (o.rail) bar(left, right, o.rail - 0.14, o.rail + 0.14);
    if (o.mullion) bar((left + right) / 2 - 0.12, (left + right) / 2 + 0.12, o.rail || bottom, top);
  }
  for (const [name, finish, from, to, bottom, top] of model.accents) {
    const w = walls.find((v) => v.name === name), s = [onWall(model, w, from), onWall(model, w, to)];
    face(w, finish, Math.min(...s), Math.max(...s), bottom, top, 0.05);
  }
  for (const [name, bottom, top] of model.bands) {
    const w = walls.find((v) => v.name === name);
    strip("coping", w, -0.2, w.length + 0.2, bottom, top, 0, 0.2);
  }
  for (const volume of model.volumes) {
    const ring = volume.outline.map((p) => p.slice(0, 2));
    flat("roof", ring, volume.top);
    if (volume.soffit) flat("soffit", ring, volume.bottom, true);
  }
  for (const c of model.canopies) block("coping", c.outline, c.bottom, c.top);
  const { line, bottom, top } = model.screen;
  for (let i = 1; i < line.length; i++) {
    const w = edge(line[i - 1], line[i]);
    strip("screen", w, 0, w.length, bottom, top, -0.1, 0.1);
  }
  for (const ring of model.greenRoofs) flat("sedum", ring, model.roof + 0.25);
  const sign = model.sign, w = walls.find((v) => v.name === sign.wall), s = onWall(model, w, sign.at);
  face(w, "sign", s - sign.width / 2, s + sign.width / 2, sign.bottom, sign.top, 0.08, [], true);
  return parts;
}
