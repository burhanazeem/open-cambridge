// The housing envelope zoning allows on a lot, from envelopes.py. Lots are keyed by loc_id:
// [[district, [stories, feet], conditional limit or null, volumes], ...], street frontage in feet, other
// overlays. Each volume is [top in feet, 1 when conditional, polygons or 0 to repeat those below].
import * as T from "three";
import earcut from "earcut";

const COLORS = [0x2a8a98, 0xf0a63c];

export function volumes(parts) {
  return parts.flatMap(([, , , stack = []]) => {
    let floor = 0, shape;
    return stack.map(([top, conditional, polygons]) => {
      shape = polygons || shape;
      const volume = { floor, top, conditional, polygons: shape };
      floor = top;
      return volume;
    });
  });
}

// Outline corners, but not every step of the arc around a rounded setback.
function corner(r, i) {
  const n = r.length, a = (i + n - 2) % n, b = (i + 2) % n;
  const turn = Math.atan2(r[b + 1] - r[i + 1], r[b] - r[i]) - Math.atan2(r[i + 1] - r[a + 1], r[i] - r[a]);
  return Math.cos(turn) < 0.9;
}

export function envelopeMesh(parts, seeThrough) {
  const group = new T.Group();
  for (const { floor, top, conditional, polygons } of volumes(parts)) {
    const faces = [], edges = [];
    for (const polygon of polygons) {
      const flat = [], holes = [];
      for (const r of polygon) {
        if (flat.length) holes.push(flat.length / 2);
        for (let i = 0; i < r.length; i += 2) {
          const j = (i + 2) % r.length;
          const [a, b, c, d] = [r[i] / 10, -r[i + 1] / 10, r[j] / 10, -r[j + 1] / 10];
          flat.push(a, b);
          faces.push(a, floor, b, c, floor, d, c, top, d, c, top, d, a, top, b, a, floor, b);
          edges.push(a, top, b, c, top, d);
          if (!floor) edges.push(a, 0.9, b, c, 0.9, d);
          if (corner(r, i)) edges.push(a, floor, b, a, top, b);
        }
      }
      for (const i of earcut(flat, holes)) faces.push(flat[i * 2], top, flat[i * 2 + 1]);
    }
    const solid = new T.BufferGeometry(), lines = new T.BufferGeometry();
    solid.setAttribute("position", new T.Float32BufferAttribute(faces, 3));
    solid.computeVertexNormals();
    lines.setAttribute("position", new T.Float32BufferAttribute(edges, 3));
    const color = COLORS[conditional];
    group.add(
      new T.Mesh(solid, new T.MeshLambertMaterial({ color, side: T.DoubleSide, transparent: seeThrough,
        opacity: seeThrough ? 0.3 : 1, depthWrite: !seeThrough, polygonOffset: true, polygonOffsetFactor: 1 })),
      new T.LineSegments(lines, new T.LineBasicMaterial({ color: seeThrough ? color : 0xffffff })),
    );
  }
  return group;
}

const limit = ([stories, feet]) => stories + " stories, " + feet + " ft";
const joined = (list) => list.length < 2 ? list.join("") : list.slice(0, -1).join(", ") + " and " + list.at(-1);

// Plain sentences for the card. Peak is the mapped height of the building there now, in feet.
export function envelopeNotes({ rules, lots }, loc, peak) {
  const found = lots[loc];
  if (!found?.[0].length) return { drawn: false, lines: ["Zoning was not worked out here. The City maps this as a way, rail or water."] };
  const [parts, frontage, overlays] = found, lines = [], drawn = volumes(parts).length > 0;
  for (const [district, base, more, stack] of parts) {
    const [condition, front, mainFront, side, mainDepth, open, , , , missing, inclusionary] = rules[district];
    if (missing) {
      lines.push(district + " is not drawn. " + missing);
      continue;
    }
    if (!stack.length) {
      lines.push(district + " leaves no room wider than 10 ft after its yards.");
      continue;
    }
    let text = district + " allows housing up to " + limit(base) + (more ? ", or " + limit(more) + " " + condition : "") + ".";
    if (inclusionary && (more || base)[0] > inclusionary) text += " Above " + inclusionary + " stories it must include inclusionary housing.";
    const yards = [];
    const fronts = [...new Set([front, mainFront].filter(Boolean))];
    if (fronts.length) yards.push(fronts.join(" or ") + " ft along streets");
    if (side) yards.push(side + " ft on other lot lines" + (mainDepth ? " away from the main street" : ""));
    lines.push(text + (yards.length ? " Usual yards: " + joined(yards) + "." : ""));
    if (open) lines.push(open + "% of the lot must stay open, so one building may not fill this shape.");
  }
  if (drawn && peak) {
    // On a split lot the building may stand in either district, so leave the comparison to the drawing.
    const top = parts.length === 1 && parts[0][1][1], over = Math.round(peak) - top;
    lines.push("The building here now peaks near " + Math.round(peak) + " ft" + (top ? ", " +
      (over > 0 ? over + " ft above" : over < 0 ? -over + " ft below" : "at") + " the " + top + " ft limit." : "."));
  }
  if (frontage < 20) lines.push("The map shows " + frontage + " ft of street frontage. A new building needs 20 ft.");
  if (overlays.length) lines.push("Also in " + joined(overlays) + ". Special permits and other rules there are not drawn.");
  return { drawn, conditional: volumes(parts).some((v) => v.conditional), lines };
}

// The sections and ordinances behind a lot's districts.
export function envelopeSources({ rules, lots }, loc) {
  const parts = lots[loc]?.[0] || [];
  const links = new Map(parts.flatMap(([district]) => rules[district][8]));
  const sections = [...new Set(parts.map(([district]) => rules[district][6]))];
  return { sections, links: [...links] };
}
