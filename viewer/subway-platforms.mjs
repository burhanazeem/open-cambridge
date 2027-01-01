// Illustrated station sections for a single scheduled ride. Attribution,
// stop positions and the limits of the vertical estimates are in SUBWAY.md.
import * as T from "three";
import { runningSurface, trackBuilder } from "./rail-finish.mjs";
import { longfellow } from "./longfellow-bridge.mjs";

import { station, stations } from "./subway-stations.mjs";

// Cross-sections follow the service path, including curves. Batch small
// details in a single indexed mesh per platform or tunnel section.
function surfaces(track, group, material) {
  const points = [], colors = [], indices = [], tint = new T.Color();
  const at = track.world;
  function quad(a, b, c, d, color, shade = 1) {
    const i = points.length / 3;
    points.push(...a, ...b, ...c, ...d);
    tint.setHex(color).multiplyScalar(shade);
    for (let k = 0; k < 4; k++) colors.push(tint.r, tint.g, tint.b);
    indices.push(i, i + 1, i + 2, i + 2, i + 3, i);
  }
  function strip(a, b, x, y, u, v, color, shade) {
    quad(at(a, x, y), at(a, u, v), at(b, u, v), at(b, x, y), color, shade);
  }
  function box(a, b, x, u, y, v, color) {
    const p = at(a, x, y), q = at(a, u, y), r = at(a, u, v), s = at(a, x, v);
    const P = at(b, x, y), Q = at(b, u, y), R = at(b, u, v), S = at(b, x, v);
    quad(s, r, R, S, color);
    quad(p, s, S, P, color, .77);
    quad(q, r, R, Q, color, .71);
    quad(p, q, r, s, color, .61);
    quad(P, Q, R, S, color, .61);
    quad(p, q, Q, P, color, .44);
  }
  function finish() {
    if (!points.length) return;
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(points, 3));
    geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    geo.setIndex(indices);
    group.add(new T.Mesh(geo, material));
  }
  return { quad, strip, box, finish };
}

// Follow peels away one side of the tunnel. Continue the concrete
// section into a softly lit cut through the ground. The layers are
// illustrative shading, not a survey of the geology at this location.
function sectionFace(section, track, a, b, side, station) {
  const { quad, strip } = section;
  const spec = station && stations[station.station];
  const s = side, back = spec ? spec.back + .4 : 9.1;
  const crown = spec ? Math.max(17, spec.ceiling) : 17;
  const ridge = Math.max(31, back + 5);
  const plane = (x, y, u, v, tint) => strip(a, b, s * x, y, s * u, v, tint);
  // Slab, drainage lip, service channel and the exposed face below it.
  plane(-10.2, -.65, -6.4, -.65, 0x949998);
  plane(-10.2, -.65, -10.2, -1.35, 0x656e72);
  plane(-10.2, -1.35, -10.2, -3.3, 0x38464c);
  plane(-10.22, -1.57, -10.22, -1.87, 0xc38e53);
  plane(-10.22, -2.39, -10.22, -2.67, 0x6d8083);
  plane(-10.2, -3.3, -10.2, -4.4, 0x747e80);
  plane(-10.2, -4.4, -10.2, -6, 0x47555c);
  plane(-10.2, -.68, -9.75, -.02, 0xbac0be);
  plane(-9.75, -.02, -9.1, -.02, 0xb9b9aa);
  plane(-9.1, -.02, -9.1, -.65, 0x566269);
  plane(-9, -3.3, back, -3.3, 0x38484e);
  // The far wall ends in a ribbed concrete crown. Keep it just behind
  // the platform even where the section widens at a station.
  plane(back, -3.3, back, crown, 0x525d60);
  plane(back, crown, back + 1, crown + 1.5, 0x879094);
  plane(back + 1, crown + 1.5, back + 3.6, crown + 1.5, 0xa9adaa);
  plane(back + 3.6, crown + 1.5, back + 4, crown + 3.2, 0x404e55);
  plane(back + 4, crown + 3.2, ridge, crown + 3.2, 0x495961);
  const bands = (x, base, dir, palette) => {
    const at = (d, i) => track.world(d, s * x, base + dir * (
      i ? 1.7 * i * i + 2.2 * i + 1.2 * Math.sin(d / 44 + i) + .86 * Math.sin(d / 15 + i) : 0));
    let p = at(a, 0), q = at(b, 0);
    for (let i = 0; i < palette.length; i++) {
      const u = at(a, i + 1), v = at(b, i + 1);
      quad(p, q, v, u, palette[i], .94 + .06 * Math.cos((a + b) / 108 + i * 2));
      p = u; q = v;
    }
  };
  bands(ridge, crown + 3.2, 1, [0x536369, 0x4a575c, 0x425159, 0x3c4b52, 0x34434c, 0x2e3c46, 0x27343e, 0x232f39]);
  bands(-10.2, -6, -1, [0x596469, 0x48565e, 0x3c4e58, 0x394853, 0x30404b, 0x2d3a45, 0x263440, 0x232f39]);
}

// Build in short sections, so a station several miles away costs no draws.
// The removable lid opens the tunnel in Follow and encloses the passenger.
export function subwayPlatforms(track, side, root) {
  const material = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide });
  const chunks = [];
  const add = (d, radius) => {
    const group = new T.Group(), roofs = new T.Group(), section = new T.Group();
    group.add(roofs, section);
    root.add(group);
    chunks.push({ d, radius, group, roofs, section });
    return { group, roofs, section };
  };
  const lowLimit = track.stops[0].d - 1900, highLimit = track.stops.at(-1).d + 1900;
  for (const p of track.platforms) {
    if (p.d + track.half < lowLimit || p.d - track.half > highLimit) continue;
    const { group, roofs } = add(p.d, track.half);
    group.name = p.name;
    station(p, track, side, group, surfaces(track, group, material), surfaces(track, roofs, material));
  }
  const { length, point, elevation, underground, platforms, half, red } = track;
  const breaks = [0, length];
  for (const p of platforms) breaks.push(Math.max(0, p.d - half), Math.min(length, p.d + half));
  if (red) breaks.push(track.portal);
  if (track.viaduct) breaks.push(...track.viaduct);
  breaks.sort((a, b) => a - b);
  for (let n = 1; n < breaks.length; n++) {
    const low = breaks[n - 1], high = breaks[n];
    for (let start = low; start < high; start += 470) {
      const end = Math.min(start + 470, high), center = (start + end) / 2;
      if (end < lowLimit || start > highLimit) continue;
      // Lechmere already owns its deck, both pairs of rails and the wires.
      if (track.viaduct && center >= track.viaduct[0] && center <= track.viaduct[1]) continue;
      const { group, roofs, section } = add(center, (end - start) / 2);
      const below = underground(center), station = platforms.find(p => Math.abs(center - p.d) <= half);
      const body = surfaces(track, group, material), cover = surfaces(track, roofs, material);
      const cut = surfaces(track, section, material);
      const rails = trackBuilder();
      const count = Math.max(1, Math.ceil((end - start) / 20));
      for (let i = 0; i < count; i++) {
        const a = start + (end - start) * i / count, b = start + (end - start) * (i + 1) / count;
        const [x, y] = point(a), [u, v] = point(b), z = elevation(a), w = elevation(b);
        rails.segment(x, y, u, v, z - runningSurface(0), w - runningSurface(0), 0, false);
        const onDeck = red && longfellow.near(x, y, 8);
        if (!onDeck) {
          body.strip(a, b, -6.4, -.38, 6.4, -.38, below ? 0x272825 : 0x625d56);
          body.strip(a, b, -6.4, -2.9, -6.4, -.38, 0x736f69);
          body.strip(a, b, 6.4, -2.9, 6.4, -.38, 0x736f69);
        }
        if (!red) {
          body.strip(a, b, 0, 16.45, 0, 16.58, 0x433b32);
          body.strip(a, b, -.07, 16.52, .07, 16.52, 0x46382a);
          if (i % 4 === 1) {
            body.box(a, a + .45, -side * 6.3, -side * 6.73, -2, 18, 0x4e5254);
            body.box(a, a + .3, -side * 6.5, side * .7, 17.27, 17.66, 0x4b4e52);
            body.box(a, a + .3, -.08, .08, 16.5, 17.6, 0x4b4e52);
            body.box(a - 1.7, a + 1.7, -1.74, 1.74, -33, -2.7, 0x77756e);
          }
        }
        if (!below) continue;
        sectionFace(cut, track, a, b, side, station);
        const shade = [.91, 1.2, 1.04, .81][i % 4];
        for (const s of [-1, 1]) {
          if (station && s === side) continue;
          const surface = s === side ? body : cover;
          surface.strip(a, b, s * 8.7, -.37, s * 8.7, 11.6, 0x535b5d, shade);
          surface.strip(a, b, s * 8.7, 11.6, s * 6.2, 15.5, 0x687173, shade);
          surface.strip(a, b, s * 6.2, 15.5, 0, 16.9, 0x505c61, shade);
          surface.strip(a, b, s * 6.17, 15.4, s * 6.5, 14.89, 0x303b41);
          if (i % 2 === 1) {
            const lamp = Math.min(a + 13, b);
            surface.strip(a + 1, lamp, s * 6.9, 14.2, s * 6.1, 15.32, 0xa5aea7);
            surface.strip(a + 1, lamp, s * 6.78, 14.25, s * 6.16, 15.06, 0xfff8d7);
          }
          surface.strip(a, a + .49, s * 8.68, 11.5, s * 6.13, 15.47, 0x36464c);
          surface.strip(a, a + .49, s * 6.13, 15.47, 0, 16.82, 0x37454d);
          surface.strip(a, b, s * 8.65, -.2, s * 6.4, -.37, 0x50504b);
          for (const h of [2.1, 2.38, 5.5, 9.4])
            surface.strip(a, b, s * 8.39, h, s * 8.39, h + .17, 0x151d20);
          surface.box(a, a + .52, s * 8.29, s * 8.66, 0, 11.6, 0x252d32);
          if (i % 3 === 1) surface.box(a + 1, a + 5, s * 8.25, s * 8.56, 8.1, 8.67, 0xe1e7cf);
        }
      }
      body.finish();
      cover.finish();
      cut.finish();
      group.add(new T.Mesh(rails.finish(), material));
    }
  }
  return (d, seat, below) => {
    for (const c of chunks) {
      c.group.visible = Math.abs(c.d - d) < c.radius + (below ? 860 : 1900);
      c.roofs.visible = seat || !track.underground(c.d);
      c.section.visible = below && !seat;
    }
  };
}
