// Local relief in the illustrated layer only. A fitted warning plate fixes
// the orientation. The run and flares are estimates, not surveyed grades.
import * as T from "three";
import { finishNow } from "./slices.mjs";
import panels from "../walk/tactile.json" with { type: "json" };

const drop = .37;
function profile([, east, north, angle]) {
  const x = east / 10, z = -north / 10;
  const u = Math.cos(angle / 1000), v = Math.sin(angle / 1000);
  // Each plane gives a possible lowering. The shallowest wins. Across
  // the four-foot plate, the sides stay clear of the sloping surface.
  const across = p => (p[0]-x)*u - (p[2]-z)*v;
  const back = p => -(p[0]-x)*v - (p[2]-z)*u;
  return { x, z, planes: [
    () => drop,
    p => drop * (3.55-back(p))/4.7,
    p => drop * (5.35-across(p))/3.25,
    p => drop * (5.35+across(p))/3.25,
    // End the cut beyond the curb so it can't reach the next sidewalk.
    p => drop * (back(p)+3.3)/.55,
  ] };
}

// Split a convex face at a linear crease, keeping UVs, color and the
// previous depth on each new vertex. Never split a face lying on the line.
function split(face, distance) {
  const inside = [], outside = [];
  const snap = d => Math.abs(d)<1e-7 ? 0 : d;
  let p = face.at(-1), d = snap(distance(p));
  for (const q of face) {
    const e = snap(distance(q));
    if (d*e < 0) {
      const t = d/(d-e), meet = p.map((v,i) => v+t*(q[i]-v));
      inside.push(meet);
      outside.push(meet);
    }
    if (e >= 0) inside.push(q);
    if (e <= 0) outside.push(q);
    p = q;
    d = e;
  }
  return inside.length === face.length && inside.every((p,i) => p === face[i])
    ? [face, []] : [inside, outside];
}

function fold(face, planes) {
  // Only lower surfaces. Where two returns meet, take the deeper cut
  // rather than adding the two depths.
  if (planes.some(f => face.every(p => f(p) <= p[3]))) return [face];
  const keep = [];
  let run = face;
  for (const f of planes) {
    const [inner, outer] = split(run, p => f(p)-p[3]);
    if (inner.length < 3) return [face];
    if (outer.length >= 3) keep.push(outer);
    run = inner;
  }
  let pieces = [[run, planes[0]]];
  for (const f of planes.slice(1)) {
    const next = [];
    for (const [poly, prev] of pieces) {
      const [a,b] = split(poly, p => f(p)-prev(p));
      if (a.length >= 3) next.push([a,prev]);
      if (b.length >= 3) next.push([b,f]);
    }
    pieces = next;
  }
  for (const [poly, f] of pieces)
    keep.push(poly.map(p => [p[0],p[1],p[2],f(p),...p.slice(4)]));
  return keep;
}

// Cut only nearby triangles. Preserve the indexed vertices for the rest
// of the block. Do this before terrain draping so flat mode also works.
function* lower(g, ramps, solid) {
  const { position, uv, color, pavingType } = g.attributes;
  const pos = position.array, ids = g.index.array, added = [], index = [];
  function vertex(i) {
    return [pos[3*i], pos[3*i+1], pos[3*i+2], 0, uv.getX(i), uv.getY(i),
      color.getX(i), color.getY(i), color.getZ(i), pavingType?.getX(i) ?? 0];
  }
  for (let i=0; i<ids.length; i+=3) {
    // A long sidewalk may cross several ramps. Pause between faces,
    // keeping all fragments of one cut in the same triangle order.
    if (i && i % 768 === 0) yield;
    const a = ids[i], b = ids[i+1], c = ids[i+2];
    // On the solid batch touch only granite and sidewalk bedding.
    if (solid ? uv.getY(a) >= 0 && Math.abs(pos[3*a+1]-.354) > .001 : pos[3*a+1] < .3) {
      index.push(a,b,c);
      continue;
    }
    const lo = Math.min(pos[3*a],pos[3*b],pos[3*c])-6.5;
    const hi = Math.max(pos[3*a],pos[3*b],pos[3*c])+6.5;
    const minZ = Math.min(pos[3*a+2],pos[3*b+2],pos[3*c+2])-6.5;
    const maxZ = Math.max(pos[3*a+2],pos[3*b+2],pos[3*c+2])+6.5;
    let pieces;
    for (const r of ramps) {
      if (r.x<lo || r.x>hi || r.z<minZ || r.z>maxZ) continue;
      pieces ??= [[vertex(a),vertex(b),vertex(c)]];
      pieces = pieces.flatMap(poly => fold(poly,r.planes));
    }
    if (!pieces || (pieces.length === 1 && pieces[0].every(p=>p[3]===0))) {
      index.push(a,b,c);
      continue;
    }
    for (const poly of pieces) {
      const base = position.count+added.length;
      for (const p of poly) added.push(p);
      for (let k=2; k<poly.length; ++k) index.push(base,base+k-1,base+k);
    }
  }
  if (!added.length) return;
  yield;
  for (const [name,start] of [["position",0],["uv",4],["color",6],["pavingType",9]]) {
    const attr = g.attributes[name];
    if (!attr) continue;
    const n = attr.itemSize;
    const data = new Float32Array((position.count+added.length)*n);
    data.set(attr.array);
    let at = attr.array.length;
    for (const p of added) for (let j=0; j<n; ++j)
      data[at++] = start+j === 1 ? p[1]-p[3] : p[start+j];
    g.setAttribute(name,new T.BufferAttribute(data,n));
  }
  g.setIndex(index);
  g.deleteAttribute("normal");
  g.computeVertexNormals();
}

export function rampGrades(...args) {
  return finishNow(rampGradeSteps(...args));
}

export function* rampGradeSteps(group, x, y, rows = panels) {
  const ramps = rows.filter(([,a,b]) => (a/10-x)**2+(b/10-y)**2 <= 325**2).map(profile);
  if (!ramps.length) return;
  for (const mesh of group.children) {
    const solid = mesh.name === "Curbs, paint and water";
    if (solid || mesh.name === "Ground and verges" || mesh.name === "Sidewalks and footpaths" ||
        mesh.name === "Illustrative cast iron warning panels") {
      yield* lower(mesh.geometry,ramps,solid);
      yield;
    }
  }
}
