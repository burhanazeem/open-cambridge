// Walk detail selection for cambridge-2026-12-23. Land use describes a
// parcel. It does not establish the occupancy of each wing or shared lot.
import earcut from "earcut";

export const housingUses = new Set([
  "Residential", "Residential with Ground Floor Commercial", "Residential with Commercial",
  "Commercial with Residential", "Education Residential", "Boarding House/Assisted Living",
]);

export function housingShare(b, parcels) {
  if (b[2] !== "BLDG") return 0;
  let share = 0;
  for (const [index, pct] of b[5]) if (housingUses.has(parcels[index]?.[7])) share += pct;
  return share;
}

// The optional floor count is from the existing assessment crosswalk.
// Storeys above ground, estimated 10.5 ft per level with 2 ft for the cap.
export function residentialHeight(b) {
  if (b[1]) return b[1];
  const levels = b[7]?.[2] || b[8]?.[2];
  if (levels >= 1 && levels <= 30 && b[5]?.[0]?.[1] >= 85) return 2 + 10.5 * levels;
}

const pitched = new Set(["gable", "gambrel", "hip", "mansard", "shed"]);

// For an extrusion only, orient the ridge to the long side of the minimum
// area enclosing rectangle. Keep the original footprint, including returns.
// The lower envelope of sloped planes gives a continuous piecewise-linear
// height. Clip walls AND roof triangles so a ridge never bridges a notch.
export function pitchedHouse(b, peak) {
  const form = b[8]?.[0];
  if (!pitched.has(form) || !(peak >= 13) || b[6] || b[3].length !== 1 ||
      b[3][0].length !== 1 || !(b[5]?.[0]?.[1] >= 85)) return null;
  const r = b[3][0][0];
  const points = [];
  for (let i = 0; i < r.length; i += 2) points.push([r[i]/10, r[i+1]/10]);
  let fit;
  for (let i = 0; i < points.length; i++) {
    const p = points[i], q = points[(i+1)%points.length];
    const dx = q[0]-p[0], dy = q[1]-p[1], length = Math.hypot(dx,dy);
    if (length < 1) continue;
    const a = dx/length, c = dy/length;
    const along = points.map(([x,y]) => x*a+y*c), cross = points.map(([x,y]) => y*a-x*c);
    const span = v => Math.max(...v)-Math.min(...v);
    const area = span(along)*span(cross);
    if (!fit || area < fit.area-.01)
      fit = span(along) >= span(cross) ? {area,a,c} : {area,a:-c,c:a};
  }
  if (!fit) return null;
  const {a,c} = fit;
  const U = ([x,y]) => x*a+y*c, V = ([x,y]) => y*a-x*c;
  const u = points.map(U), v = points.map(V);
  const left=Math.min(...u), right=Math.max(...u), low=Math.min(...v), high=Math.max(...v);
  const half = (high-low)/2;
  if (half < 5 || half > 47) return null;
  const width = (right-left)/2;
  const rise = Math.min(peak*.29, 13, half*(form==="shed" ? .36 : .66));
  const eave = peak-rise, slope = rise/half;
  const sides = [p=>V(p)-low, p=>high-V(p)];
  const ends = [p=>U(p)-left, p=>right-U(p)];
  let planes;
  if (form==="shed") planes = [p=>eave+slope*.5*sides[0](p)];
  else if (form==="mansard")
    planes = [()=>peak, ...[...sides,...ends].map(d=>p=>eave+slope*2.65*d(p))];
  else if (form==="hip")
    planes = [...sides,...ends].map(d=>p=>eave+slope*d(p));
  else if (form==="gambrel")
    planes = sides.flatMap(d=>[p=>eave+slope*1.7*d(p), p=>peak-slope*.53*(half-d(p))]);
  else planes = sides.map(d=>p=>eave+slope*d(p));
  const height = p=>Math.min(...planes.map(fn=>fn(p)));
  function clip(poly, fn) {
    const cut = [];
    for (let i=0; i<poly.length; i++) {
      const s=poly[i], t=poly[(i+1)%poly.length], m=fn(s), n=fn(t);
      if (m>=0) cut.push(s);
      if ((m>=0)!==(n>=0)) cut.push(s.map((x,k)=>x+(t[k]-x)*m/(m-n)));
    }
    return cut;
  }
  const vertices=[], index=[];
  function tri(p,q,t) {
    const i=vertices.length/3;
    vertices.push(...p,...q,...t);
    index.push(i,i+1,i+2);
  }
  const top = earcut(points.flat());
  let area=0, max=0;
  for (let i=0; i<top.length; i+=3) {
    const roof = top.slice(i,i+3).map(j=>points[j]);
    for (const f of planes) {
      let cell = roof;
      for (const g of planes) if (f!==g) cell = clip(cell,p=>g(p)-f(p));
      for (let j=2; j<cell.length; j++) {
        const [p,q,t] = [cell[0],cell[j-1],cell[j]];
        const cross = Math.abs((q[0]-p[0])*(t[1]-p[1])-(q[1]-p[1])*(t[0]-p[0]));
        if (cross<1e-8) continue;
        area+=cross/2;
        max=Math.max(max,f(p),f(q),f(t));
        tri([...p,f(p)],[...q,f(q)],[...t,f(t)]);
      }
    }
  }
  if (area < .58*fit.area || Math.abs(max-peak)>.01 || width>130) return null;
  for (let i=0; i<points.length; i++) {
    const p=points[i], q=points[(i+1)%points.length];
    const breaks=[0,1];
    // Split only where the lowest plane actually changes.
    for (let j=0; j<planes.length; j++) for (let k=0; k<j; k++) {
      const m=planes[j](p)-planes[k](p), n=planes[j](q)-planes[k](q);
      if (m*n<0) {
        const f=m/(m-n), pt=p.map((x,l)=>x+f*(q[l]-x));
        if (Math.abs(planes[j](pt)-height(pt))<1e-6) breaks.push(f);
      }
    }
    breaks.sort((x,y)=>x-y);
    for (let j=1; j<breaks.length; j++) {
      if (breaks[j]-breaks[j-1]<1e-8) continue;
      const point = f=>p.map((x,k)=>x+f*(q[k]-x));
      const s=point(breaks[j-1]), t=point(breaks[j]);
      tri([...s,0],[...t,0],[...t,height(t)]);
      tri([...s,0],[...t,height(t)],[...s,height(s)]);
    }
  }
  return {vertices,index,floor:0};
}
