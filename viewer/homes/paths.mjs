// Short illustrative connections. The walk surface stays below mapped
// paths and sidewalks. Do not remove a gate or bridge a void to make a fit.
import { Color } from "three";
import { Batch } from "../ground.js";
import { entryClearance, entryObstacles, insideRing } from "../entry.js";
import { visibleRuns } from "../perimeters.js";
import { local, point } from "./frame.mjs";
import { perimeterRadius } from "./streets.mjs";
import { pathHeight } from "./grade.mjs";
import { maxSpan } from "./scope.mjs";
import { circlePoint } from "./circle-shell.mjs";

const walks = new WeakMap();
const concrete = new Color(0xeee8df);

function hasEdge(streets, layer, X, Y, edge) {
  if (edge.length!==4) return false;
  for (const poly of entryObstacles(streets,X,Y)) {
    if (!layer?.includes(poly)) continue;
    const ring=poly[0];
    for (let i=0;i<ring.length;i+=2)
      if (edge.every((v,j)=>v===ring[(i+j)%ring.length])) return true;
  }
  return false;
}

function sidewalk(streets, f, half, limit, drive, edge, road) {
  if (edge) {
    // One front on Brattle Circle meets the paved turnaround directly.
    // For that landing and the long garden walks require the exact edge
    // in its original layer. Never switch to another ground polygon.
    const layer=road ? streets.roads : streets.walks;
    const [X,Y]=point(f,0,limit/2);
    if (hasEdge(streets,layer,X,Y,edge)) return meeting(f,half,limit,[[edge]]);
    return;
  }
  // A photographed court entrance may face a private drive. Look for
  // both surveyed endpoints. Never choose a different drive by proximity.
  if (drive) {
    if (drive.length!==4 || !streets.drives?.some(([r])=>drive.every((n,j)=>n===r[j]))) return;
    return meeting(f,half,limit,[[drive]]);
  }
  if (!walks.has(streets)) walks.set(streets, new Set(streets.walks));
  const set = walks.get(streets);
  return meeting(f,half,limit,entryObstacles(streets,f.X,f.Y),set);
}

function meeting(f,half,limit,polygons,set) {
  let best;
  for (const poly of polygons) {
    if (set && !set.has(poly)) continue;
    const ring = poly[0];
    let a = local(f,ring.at(-2)/10,ring.at(-1)/10);
    for (let i=0; i<ring.length; i+=2) {
      const b = local(f,ring[i]/10,ring[i+1]/10);
      if (Math.min(a[0],b[0]) <= -half && Math.max(a[0],b[0]) >= half) {
        const slope = (b[1]-a[1])/(b[0]-a[0]);
        const d = a[1] - a[0]*slope;
        if (d>.2 && d<limit && Math.abs(slope)<.66 && (!best || d<best.d))
          best = { d, left:d-half*slope, right:d+half*slope };
      }
      a = b;
    }
  }
  return best;
}

// Liang-Barsky on the rectangular sweep of the short walk. Test the
// entire line rather than only the vertices either side of a gate.
export function crosses(f, path, half, start, stop, slope = 0, closed = false) {
  let a = local(f,path[0]/10,path[1]/10);
  for (let i=2; i<path.length+(closed?2:0); i+=2) {
    const k = i%path.length;
    const b = local(f,path[k]/10,path[k+1]/10);
    let begin=0, end=1;
    // The last edge may follow an angled sidewalk.
    for (const [p,q] of [[a[0]+half,b[0]+half],[half-a[0],half-b[0]],
      [a[1]-start,b[1]-start],[stop+slope*a[0]-a[1],stop+slope*b[0]-b[1]]]) {
      const delta = q-p;
      if (Math.abs(delta)<1e-8) {
        if (p<0) begin=2;
      } else if (delta>0) begin = Math.max(begin,-p/delta);
      else end = Math.min(end,-p/delta);
      if (begin>end) break;
    }
    if (begin<=end) return true;
    a=b;
  }
  return false;
}

export function approach(streets, parcel, lines, faces, frame, x, start, width, next, lobby) {
  if (!parcel || width<2.55) return;
  const [X,Y] = point(frame,x);
  const f = {X,Y,u:frame.u,v:frame.v,reg:frame.reg,top:4};
  // A surveyed entrance without steps can start farther back under
  // a canopy. Keep all parcel, wall, fence and clearance tests.
  const half = Math.min(width/2-.08,lobby ? 4 : 2.37);
  const garden=lobby?.garden, limit=garden ? 55 : lobby ? 18.9 : 17;
  const edge = sidewalk(streets,f,half,limit,lobby?.drive,lobby?.road ?? garden?.edge,lobby?.road);
  if (!edge) return;
  const near = Math.min(edge.left,edge.right), far = Math.max(edge.left,edge.right);
  if (near-start < .39 || far-start > (lobby ? limit : 12.8)) return;
  if (next?.hit(f,-half-.04,half+.04,.1,start-.15,far+.08)) return;
  // Each clearance query covers at most 19 feet. Overlap the sweeps
  // on the garden path and test its full width at each station.
  for (let d=0;d<near;d+=16) {
    const [x,y]=point(f,0,d);
    const clear=entryClearance({...f,X:x,Y:y},faces,streets)(-half,half);
    if (clear < Math.min(near-d,18.9)-.15) return;
    if (near-d<=18.9) break;
  }
  // A single interior point and no boundary crossings guarantee one
  // contiguous parcel, even around a re-entrant corner or a small hole.
  // Allow the final three inches to meet the mapped walk edge, or the
  // measured strip between a lobby's property line and the sidewalk.
  const [a,b] = point(f,0,start);
  const slope = (edge.right-edge.left)/(2*half);
  const end=edge.d-(lobby?.verge ?? .25);
  if (!parcel[8].some(poly => insideRing(poly[0],a*10,b*10) &&
      !poly.slice(1).some(r=>insideRing(r,a*10,b*10)) &&
      !poly.some(r=>crosses(f,r,half,start,end,slope,true)))) return;
  for (const [left,right,south,north,id,kind,thick,path] of lines) {
    const range=garden ? limit+5 : 22;
    if (left > X+range || right < X-range || south > Y+range || north < Y-range) continue;
    const pad=perimeterRadius(id,kind,thick);
    const parts=lobby?.gate?.(id,kind,path);
    if (parts ? parts.some(p=>crosses(f,p,half+pad,start-.16-pad,far+pad)) :
      crosses(f,path,half+pad,start-.16-pad,far+pad)) return;
  }
  return [point(f,-half,start-.12),point(f,half,start-.12),
    point(f,half,edge.right+.075),point(f,-half,edge.left+.075)];
}

function gardenPath(paving,frame,pts,bands) {
  const [l,z]=local(frame,...pts[0]), [r]=local(frame,...pts[1]);
  let edge=pts.slice(0,2), start=z;
  const end=Math.min(...pts.slice(2).map(p=>local(frame,...p)[1]));
  const axis=[frame.u,frame.v];
  // The close pavement shader uses the surface code. RGB alone
  // would leave every strip looking like a slab of concrete.
  paving.types ??= new Array(paving.pos.length/3).fill(0);
  function strip(next,brick) {
    const ring=[...edge,next[1],next[0]];
    paving.kind=brick ? 2 : 1;
    paving.plane([ring.flat().map(v=>v*10)],pathHeight,new Color(brick ? 0xc58e74 : 0xe5dac4),axis);
    edge=next;
  }
  for (const [d,width] of bands) {
    if (d<=start || width<=0 || d+width>=end) continue;
    strip([point(frame,l,d),point(frame,r,d)],true);
    start=d+width;
    strip([point(frame,l,start),point(frame,r,start)],false);
  }
  strip([pts[3],pts[2]],true);
  paving.kind=0;
}

// The 2021, 2023 and 2026 flights show a straight path past the bay,
// unlike the earlier site plan. Estimate the last turn in tree shadow
// between the two houses and stop at the open side of the cottage stair.
// Break the long run into short strips so each follows Walk's grade.
export function circleWalk(streets, parcel, lines, {frame,stair}, next) {
  const road=[-79444,-9137,-79550,-9271];
  const [x,y]=circlePoint(47.84,-7.1);
  if (!hasEdge(streets,streets.roads,x,y,road)) return;
  const joints=[
    [46.08,-5.72,49.6,-8.66], [46.08,5,49.6,5], [46.08,17,49.6,17],
    [46.08,29,49.6,29], [46.08,40.38,49.6,42.82], [39.01,43.01,41.49,45.85],
    [36.03,48.64,38.13,52.16], [34.4,48.64,34.4,52.16],
  ].map(([a,b,c,d])=>[circlePoint(a,b),circlePoint(c,d)]);
  for (const [i,[X,Y]] of joints.at(-1).entries()) {
    const [a,b]=point(frame,stair.x+(i-.5)*stair.width,stair.run);
    if (Math.hypot(X-a,Y-b)>.02) return;
  }
  const strips=[];
  for (let i=1;i<joints.length;i++) {
    const strip=[...joints[i-1],joints[i][1],joints[i][0]];
    // Align each clearance rectangle with the outside of its turn.
    // A single box aligned with the stair also includes the neighboring eave.
    const [ox,oy]=strip[1], [dx,dy]=strip[2], span=Math.hypot(dx-ox,dy-oy);
    const axis={X:ox,Y:oy,u:(dx-ox)/span,v:(dy-oy)/span};
    const uv=strip.map(p=>local(axis,...p)), u=uv.map(p=>p[0]), v=uv.map(p=>p[1]);
    const l=Math.min(...u), r=Math.max(...u), a=Math.min(...v), b=Math.max(...v);
    const [X,Y]=point(axis,(l+r)/2), f={...axis,X,Y}, half=(r-l)/2;
    const [cx,cy]=point(f,0,a).map(t=>t*10);
    if (!parcel[8].some(poly=>insideRing(poly[0],cx,cy) &&
        !poly.slice(1).some(h=>insideRing(h,cx,cy)) &&
        !poly.some(ring=>crosses(f,ring,half,a,b,0,true)))) return;
    if (next?.hit(f,-half,half,.05,a,b)) return;
    for (const [,,,,id,kind,width,path] of lines) {
      const pad=perimeterRadius(id,kind,width);
      if (crosses(f,path,half+pad,a-pad,b+pad)) return;
    }
    strips.push(strip);
  }
  return strips;
}

export function paths(streets, lots, ground, walk, x, y, range) {
  const paving = new Batch(walk);
  paving.alignSlabs = true;
  let court, turnaround, cottage;
  let lines;
  function nearby() {
    // Distance is to the nearest point of the building box. Include
    // its far edge and the sweep beyond the longest possible stair.
    return lines ??= [...visibleRuns(streets.perimeters,x,y,range+maxSpan+28)];
  }
  return {
    nearby,
    add(b, faces, site, study, next) {
      if (study?.pavers) {
        if (!study.onCourt(streets)) return false;
        paving.types ??= new Array(paving.pos.length/3).fill(0);
        paving.kind = 2;
        const brick = new Color(0xc58e74);
        for (const pad of study.pavers) paving.plane([pad.flat().map(v => v*10)], pathHeight, brick, study.axis);
        paving.kind = 0;
        return true;
      }
      if (study?.threshold) {
        const axis=[study.frame.u,study.frame.v];
        const ring=points=>points.flat().map(v=>v*10);
        paving.types ??= new Array(paving.pos.length/3).fill(0);
        paving.kind=1;
        paving.plane([ring(study.threshold)],.314,concrete,axis);
        if (study.gardenWalk) {
          const [path,border,bed]=study.gardenWalk.map(ring);
          paving.plane([border,bed],pathHeight,new Color(0xe5dac4),axis);
          paving.kind=2;
          paving.plane([path,border],pathHeight,new Color(0xc58e74),axis);
          paving.kind=4;
          paving.plane([bed],pathHeight,new Color(0x795d44),axis);
        }
        paving.kind=0;
        return;
      }
      if (study?.landingEdge && !hasEdge(streets, streets.roads, ...study.landing[0], study.landingEdge)) return;
      if (study?.landing)
        paving.plane([study.landing.flat().map(v=>v*10)],pathHeight,concrete);
      if (study?.apron) {
        paving.plane([study.apron.flat().map(v=>v*10)],.314,concrete);
        return;
      }
      if (!study?.stair && !study?.walk && !site) return;
      const p = lots[b[5][0][0]];
      if (study?.stair && b[4]===8007 && p[1]==="246A-59") {
        cottage={study,p,next};
        return;
      }
      if (study?.walk) {
        const {x,run,width,garden}=study.walk;
        const runs=garden ? visibleRuns(streets.perimeters,study.frame.X,study.frame.Y,90) : nearby();
        const pts=approach(streets,p,runs,faces,study.frame,x,run,width,next,study.walk);
        if (pts && b[4]===8015 && p[1]==="246A-59") turnaround=p;
        if (pts && garden?.bands) return gardenPath(paving,study.frame,pts,garden.bands);
        if (pts) paving.plane([pts.flat().map(v=>v*10)],pathHeight,
          study.walk.concrete ? concrete : new Color(0xc88c70));
        return;
      }
      if (study?.court && p[1]==="91-72") {
        const [side,f]=study.court;
        (court ??= {})[side]=f;
        return;
      }
      const entries=study?.entrances ?? [{frame:site}];
      for (const {frame,stair} of entries) {
        const points=approach(streets,p,nearby(),faces,frame,stair?.x ?? site.offset,
          stair?.run ?? site.depth,stair?.width ?? 2*site.half,next);
        if (points) paving.plane([points.flat().map(v=>v*10)],pathHeight,concrete);
      }
    },
    finish() {
      if (turnaround && cottage?.p===turnaround) {
        const {study,p,next}=cottage;
        const lines=[...visibleRuns(streets.perimeters,study.frame.X,study.frame.Y,75)];
        const lane=circleWalk(streets,p,lines,study,next);
        for (const strip of lane ?? []) paving.plane([strip.flat().map(v=>v*10)],pathHeight,concrete);
      }
      // The red pavers end at the open apron. The court narrows
      // toward the west fence. Only lay it when both elevations are
      // present, continuing across the named access lane on this lot.
      if (court?.south && court.north) {
        const {south,north}=court;
        const ring=[point(south,115),point(south,1.8),point(north,103.1),point(north,1.3)];
        paving.types ??= new Array(paving.pos.length/3).fill(0);
        paving.kind=2;
        paving.plane([ring.flat().map(v=>10*v)],pathHeight,new Color(0xd6b197),[north.u,north.v]);
      }
      if (!paving.ix.length) return;
      paving.mount(ground,"Illustrated house walks");
      return ground.children.at(-1);
    },
  };
}
