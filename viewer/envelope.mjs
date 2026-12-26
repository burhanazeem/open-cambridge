// Illustrative housing envelopes keyed by LOC_ID. Each district piece carries
// [zone, base, upper, volumes, tiers, primary street relation, primary lines].
// Each volume is [top in feet, 1 when conditional, polygons or 0 to repeat those below].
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

export function envelopeMesh(parts, seeThrough, baseOnly = false) {
  const group = new T.Group();
  for (const { floor, top, conditional, polygons } of volumes(parts)) {
    if (baseOnly && conditional) continue;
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

// Keep the card and the mesh on the same tier schedule. Color denotes a height
// condition only. Size, use and site rules may still apply below that height.
export function envelopeNotes({ rules, lots }, loc, peak) {
  const found = lots[loc];
  if (!found?.[0].length) return { drawn: false, lines: ["No estimate for this way, rail line, water or unmapped district."] };
  const [parts, frontage, overlays] = found, lines = [], shapes = volumes(parts);
  if (frontage < 20) lines.push("Check frontage first. The longest mapped stretch is about " + frontage +
    " ft. Ordinary new construction needs 20 ft on one street (§5.21.2).");
  if (parts.length > 1) lines.push("Split parcel. Verify district boundaries and any §3.32 extension.");
  for (const [district, , , stack, tiers, location] of parts) {
    const [, front, mainFront, side, mainDepth, , , , , missing] = rules[district];
    if (missing) {
      lines.push(district + " is not drawn. " + missing);
      continue;
    }
    if (!stack.length) {
      lines.push(district + " has no modeled footprint after yards and the width screen.");
      continue;
    }
    lines.push(district + " · " + tiers.map(([n, ft, flags]) => {
      const terms = [];
      if (flags & 2) terms.push("inclusionary housing");
      if (flags & 1) terms.push("active ground-floor uses");
      return limit([n, ft]) + (terms.length ? " with " + joined(terms) : " base");
    }).join(" · ") + ".");
    const yards = [], faces = [...new Set([front, mainFront].filter(v => v !== ""))];
    if (faces.length) yards.push(faces.join(" or ") + " ft along streets");
    if (side) yards.push(side + " ft on other lot lines" + (mainDepth ? " beyond " + mainDepth + " ft from a primary street" : ""));
    if (yards.length) lines.push("Typical yards are " + joined(yards) + ".");
    if (location === "near") lines.push("Height restricted near a primary street. Verify the street line and April 2026 frontage.");
    const [, , , open, publicShare] = tiers.at(-1);
    if (open) {
      const from = district.startsWith("CAM-") ? 7 : district.startsWith("MAS-") ? 9 : 0;
      lines.push("Reserve " + open + "% of the lot for open space" + (from ? " from " + from + " stories" : "") +
        (publicShare ? ", including " + publicShare + "% of the lot for public or publicly beneficial use from 9 stories" : "") + ".");
    }
  }
  if (shapes.length) {
    lines.push("Inclusionary rules can also apply at 10 homes or 10,000 ft² of residential floor area.");
    if (peak) {
      const top = parts.length === 1 && parts[0][1][1], over = Math.round(peak) - top;
      lines.push("The building here now peaks near " + Math.round(peak) + " ft" + (top ? ", " +
        (over > 0 ? over + " ft above" : over < 0 ? -over + " ft below" : "at") + " the " + top + " ft base estimate." : "."));
    }
  }
  if (overlays.length) lines.push("Also in " + joined(overlays) + ". Check additional rules and approvals.");
  return { drawn: shapes.length > 0, conditional: shapes.some(v => v.conditional), lines };
}

// The sections and ordinances behind a lot's districts.
export function envelopeSources({ rules, lots }, loc) {
  const parts = lots[loc]?.[0] || [];
  const links = new Map(parts.flatMap(([district]) => rules[district][8]));
  const sections = [...new Set(parts.map(([district]) => rules[district][6]))];
  return { sections, links: [...links] };
}

// AHO replaces district dimensions. Compare heights without recycling the
// ordinary housing footprint or assuming a corridor or square designation.
export function scenarios(data, loc, area) {
  const parts = data.lots[loc]?.[0] || [];
  const levels = volumes(parts);
  const base = Math.max(0, ...levels.filter(v => !v.conditional).map(v => v.top));
  const top = Math.max(0, ...levels.map(v => v.top));
  if (!top) return null;
  const single = parts.length === 1;
  const [, low, high] = parts[0];
  const tiers = parts[0][4];
  // If conditional rights straddle the threshold, the applicable district
  // standard must be confirmed before choosing an AHO reference.
  const stable = single && (low[1] >= 75 || (high || low)[1] < 75);
  const aho = stable ? (low[1] >= 75 ? [13, 150] : [9, 100]) : null;
  const percent = single ? tiers[0][3] : 0;
  const required = percent && area > 0 ? Math.ceil(area * percent / 100) : null;
  const tall = single && tiers.at(-1)[4] > 0;
  return { base, top, aho, required, tall: tall && area > 0 ?
    [Math.ceil(area * tiers.at(-1)[3] / 100), Math.ceil(area * tiers.at(-1)[4] / 100)] : null };
}

export function projectChecks(rule, { stories, height, units, residential }) {
  const reasons = [];
  if (rule[10] && (stories > rule[10] || height > (rule[10] === 7 ? 85 : 75))) reasons.push("corridor height");
  if (units >= 10) reasons.push("10+ units");
  if (residential >= 10000) reasons.push("10,000+ ft² of residential gross floor area");
  return reasons;
}
