// Illustrated Walk only. Keep the opening schedule, paired rooms and trim count
// from details.js. Work in a single bay's local coordinates, in feet.
import * as T from "three";
import { shadeArchitecture } from "./architecture.js";
import { detailBay } from "./details.js";
import { deepBay } from "./depth.js";

export const profileFinish = shadeArchitecture(new T.MeshLambertMaterial({ vertexColors: true }));
profileFinish.userData.shared = true;

// Two triangles of the same rectangular wall can fall into different
// buckets in wallPlanes. Their normals are multiplied by city coordinates
// when quantizing a plane. A tiny vertex shift can split the bucket.
// Reunite only sheets sharing an exact diagonal, with the other two
// vertices at opposite corners to within .01 ft. The renderer's local map
// changes, never the shell, entry choice or source regions.
export function joinHomeWalls(planes, entry, shop) {
  const halves = new Map();
  for (const [r, tris] of planes) {
    if (tris.length !== 1 || r === shop || r.avenue ||
        r.lo > 3 || r.hi-r.lo < 5.8 || r.max-r.min < 3.5) continue;
    const points = tris[0][0];
    for (let i=0; i<3; i++) {
      const a = points[i], b = points[(i+1)%3], c = points[(i+2)%3];
      if (Math.abs(a[2]-b[2]) < 5.8) continue;
      const high = a[2]>b[2] ? a : b, low = a===high ? b : a;
      if (Math.hypot(high[0]-low[0],high[1]-low[1]) < 3.5) continue;
      const top = Math.abs(c[2]-high[2]) < .01;
      const opposite = top ? low : high;
      if ((!top && Math.abs(c[2]-low[2]) >= .01) ||
          Math.hypot(c[0]-opposite[0],c[1]-opposite[1]) >= .01) continue;
      const key = high.join(",") + "/" + low.join(",");
      const other = halves.get(key);
      if (!other) halves.set(key, { r, tris, top });
      else if (other.top !== top) {
        // A landing can be backed by just the lower triangle. Keep its own
        // region and coordinate frame so the doorway stays reserved.
        const keep = r === entry ? r : other.r, omit = r === entry ? other.r : r;
        const vertices = planes.get(omit)[0][0];
        planes.get(keep).push([vertices,vertices.map(([x,y]) => x*keep.ny-y*keep.nx)]);
        planes.delete(omit);
        halves.delete(key);
      }
      break;
    }
  }
}

// A house gets one finish scheme, independent of the seed that varies its rooms.
const limestone = ["#c9bea8", "#b7ab94", "#c4bdb2", "#e0d6bf"];
const sash = ["#5c5750", "#596453", "#63453e", "#495863"];
const liner = ["#978c7e", "#95947b", "#9e8675", "#818a8b"];

export function homeWindow(p, seed, box, pane, limits, close) {
  const parts = [], glazing = [];
  const solid = (...args) => parts.push(args), light = (...args) => glazing.push(args);
  const deep = limits && deepBay(solid, light, limits);
  const { period } = detailBay(p, deep ? deep.box : solid, deep ? deep.pane : light);
  deep?.flush();

  if (period === "modern") {
    for (const q of glazing) pane(...q);
    for (const [x,y,z,w,h,d,c] of parts) {
      // Project a thin return on punched windows. Preserve curtain wall glazing.
      if (p.kind !== "glass" && h > 2 && w < .12) {
        box(x,y,.2,w,h,.38,liner[seed % 4],close ? "casing" : null);
      } else if (p.kind !== "glass" && w > 1 && h < .11 && y > glazing[0][1]) {
        box(x,y,.216,w,h,.41,p.trim,close ? "cap" : null);
      } else box(x,y,z,w,h,d,c);
    }
    return;
  }
  const wood = p.kind === "wood";
  const italian = period === "italianate", queen = period === "queenanne";
  const classical = period === "greek" || period === "federal";
  const index = (seed >>> 13) % 4;
  const paint = italian || queen || period === "apartment" ? sash[index] :
    period === "threedecker" && (seed & 4) ? liner[index] : p.trim;
  const stone = limestone[(seed >>> 6) % 4];
  const [[,upper,,ow,half],[,lower]] = glazing;
  const sill = lower-half/2, top = upper+half/2, mid = (upper+lower)/2;
  const pair = ow > 4.5;
  // Let every opening share a head line and keep caps below the storey belt.
  // A smaller source slot still limits the outer edges of a wide pair.
  let outer = 0, highest = top, divided = false;
  for (const [x,y,,w,h] of parts) {
    outer = Math.max(outer,Math.abs(x)+w/2);
    highest = Math.max(highest,y+h/2);
    if (Math.abs(x)+w/2 < ow/2-.1 && y>sill && y<top && Math.min(w,h)<.071) divided=true;
  }
  const target = pair ? 6.12 : italian ? 3.14 : classical ? 2.84 : 2.96;
  const sx = Math.min(p.width/(outer*2),1.12,target/ow);
  const room = p.height-sill-(highest-top)-(p.story===p.levels-1 ? .84 : .64);
  const sy = Math.min(1.06, Math.max(2.45,Math.min(room,p.height*(p.story ? .55 : .59)))/(2*half));
  const at = y => y >= top ? y-(1-sy)*2*half : y <= sill ? y : sill+(y-sill)*sy;
  for (const [x,y,z,w,h,c] of glazing) pane(x*sx,at(y),z,w*sx,h*sy,c);
  // Preserve the local attachment and wall clearance even on the deepest setting.
  function emit(x,y,z,w,h,d,c,profile) {
    const lo = at(y-h/2), hi = at(y+h/2);
    box(x*sx,(lo+hi)/2,z,w*sx,hi-lo,d,c,profile);
  }
  const hood = close && italian && room >= 3.3 && (wood || p.kind === "brick");
  for (const [x,y,z,w,h,d,c] of parts) {
    const high = y+h/2, low = y-h/2, face = z+d/2, edge = Math.abs(x)+w/2;
    // Stiles, rails and narrow bars share the moving sash's paint. A broad
    // mullion between paired openings remains part of the fixed surround.
    if (low >= sill-.001 && high <= top+.001 && edge <= ow/2+.001) {
      if (close && !divided && w>ow-.5 && Math.abs(mid-y)<.025 &&
          (italian || queen || period === "threedecker" || period === "apartment")) {
        emit(0,mid,.136,w,half*2-.29,.096,paint,pair ? "twin" : italian ? "cross" : "upper");
      } else {
        emit(x,y,z,w,h,d,paint);
      }
    } else if (wood && h > half && w>.7 && edge > ow/2+.6) {
      emit(x,y,.104,w,h,.18,p.accent,close ? "shutter" : null);
    } else if (wood && h > half && w>.23 && edge > ow/2) {
      emit(x,y,.114,w,h,.21,p.trim,close ? "casing" : null);
    } else if (h > half && w<.1 && edge>ow/2 && edge<ow/2+.09) {
      emit(x,y,z,w,h,d,wood ? liner[index] : c);
    } else if (w>ow && high<=sill+.035 && high>sill-.08) {
      emit(x,y,z,w,h,d,wood ? p.trim : stone,close ? "sill" : null);
    } else if (w>ow && low>top-.03 && high>top+.12) {
      if (hood && h>.4) {
        // Set the hood board lower so the crown's slope reads against the wall.
        emit(x,top+.105,z,w,.23,d,wood ? liner[index] : stone);
      } else if (hood && face>.22) {
        emit(x,top+.585,z,w,.82,d,wood ? p.trim : stone,p.kind==="brick" ? "arch" : "pediment");
      } else if (h<.2 && face>.24) {
        emit(x,y,z,w,h,d,wood ? p.trim : stone,close ? "cap" : null);
      } else if (h>.24 && wood) {
        emit(x,y,z,w,h,d,queen ? liner[index] : p.trim,close ? "frieze" : null);
      } else {
        emit(x,y,z,w,h,d,wood ? c : stone);
      }
    } else if (hood && y>top && w<.2 && h>.2) {
      emit(x,top+.1,.197,Math.min(w*1.23,2*(outer-Math.abs(x))),.5,.37,wood ? p.trim : stone,"bracket");
    } else if (close && queen && y>top && w>.25 && w<.45) {
      emit(x,y,.14,w,h,.21,p.trim,"boss");
    } else {
      emit(x,y,z,w,h,d,c);
    }
  }
}

// Unit profiles. Local +Z faces the street. Color is relative to the house's
// paint in linear light. One instanced batch per profile for the entire block.
const templates = new Map();
export function windowProfile(name) {
  if (!templates.has(name)) templates.set(name, buildProfile(name));
  // Three attaches per-instance terrain offsets to each block's geometry.
  return templates.get(name).clone();
}

function buildProfile(name) {
  const positions = [], colors = [], indices = [];
  function face(tone,...points) {
    const n = positions.length/3;
    for (const [x,y,z] of points) {
      positions.push(x-.5,y-.5,z-.5);
      colors.push(tone,tone,tone);
    }
    indices.push(n,n+1,n+2);
    if (points.length===4) indices.push(n+2,n+3,n);
  }
  // Slab with independently sloping lower and upper rims. The back lies
  // against another part. Inner ends may be omitted along a continuous arch.
  function slab(l,r,b,t,d=1,tone=1,B=b,T=t,left=true,right=true) {
    const a=[l,b,d], x=[r,B,d], y=[r,T,d], z=[l,t,d];
    const A=[l,b,0], X=[r,B,0], Y=[r,T,0], Z=[l,t,0];
    face(tone,a,x,y,z);
    face(.86,z,y,Y,Z);
    face(.54,A,X,x,a);
    if (left) face(.72,A,a,z,Z);
    if (right) face(.72,x,X,Y,y);
  }
  // Sweep a section across the opening or vertically along a casing.
  function mill(points,vertical=false) {
    const pt = (s,[v,d]) => vertical ? [v,1-s,d] : [s,v,d];
    for (let i=1; i<points.length; i++) {
      const a=points[i-1], b=points[i];
      face(b[2],pt(0,a),pt(1,a),pt(1,b),pt(0,b));
      if (a[0] === b[0]) continue;
      const end = [[a[0],0]];
      if (a[1]) end.push(a);
      if (b[1]) end.push(b);
      end.push([b[0],0]);
      face(.74,...end.map(p => pt(0,p)));
      face(.74,...end.reverse().map(p => pt(1,p)));
    }
  }
  switch(name) {
    case "cap":
      mill([[0,0],[.04,.62,.48],[.31,.69,.66],[.47,1,.77],[.93,1,1],[1,0,.98]]);
      break;
    case "sill":
      mill([[0,0],[.03,.72,.45],[.22,.78,.55],[.27,1,.76],[.76,1,1],[1,0,.96]]);
      break;
    case "bracket":
      mill([[0,0],[.04,.61,.65],[.23,.79,.87],[.64,.79,.77],[.84,1,.93],[1,1,1],[1,0,1]]);
      break;
    case "casing":
      mill([[0,0],[.01,1,.8],[.16,1,1],[.27,.73,.59],[.73,.73,.83],[.84,1,.78],[.99,1,1],[1,0,.8]],true);
      break;
    case "frieze":
      mill([[0,0],[.01,.88,.42],[.19,.88,.66],[.32,1,1],[.83,1,.96],[.93,.79,.65],[1,0,.58]]);
      break;
    case "arch":
    case "pediment": {
      const steps = name==="arch" ? 6 : 2;
      const rise = t => steps===2 ? 1-1.22*Math.abs(t-.5) : 1-2.4*(t-.5)**2;
      for (let i=0; i<steps; i++) {
        const l=i/steps, r=(i+1)/steps, h=rise(l), H=rise(r);
        slab(l,r,0,h-.2,.58,.86,0,H-.2,i===0,i+1===steps);
        slab(l,r,h-.2,h,1,1,H-.2,H,i===0,i+1===steps);
      }
      break;
    }
    case "cross":
    case "upper":
    case "twin":
      slab(0,1,.485,.515);
      for (const x of name==="twin" ? [.24,.76] : [.5]) {
        const d = name==="twin" ? .007 : .013;
        slab(x-d,x+d,name==="cross" ? 0 : .5,1,.7);
      }
      break;
    case "shutter":
      slab(0,1,0,1,.47,.53);
      for (const x of [0,.88]) slab(x,x+.12,0,1);
      for (const y of [0,.48,.96]) slab(.12,.88,y,y+.04,.96);
      for (let i=1; i<20; i++) {
        if (i===10) continue;
        const y=i/20;
        face(.9,[.12,y,.87],[.88,y,.87],[.88,y+.035,.54],[.12,y+.035,.54]);
      }
      break;
    case "boss":
      slab(0,1,0,1,.7,.82);
      for (let i=0; i<4; i++) {
        const p = [[.5,.07,.7],[.93,.5,.7],[.5,.93,.7],[.07,.5,.7]];
        face([.6,.86,1,.78][i],p[i],p[(i+1)%4],[.5,.5,1]);
      }
      break;
    default: throw new RangeError("Unknown window profile " + name);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position",new T.Float32BufferAttribute(positions,3));
  g.setAttribute("color",new T.Float32BufferAttribute(colors,3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}
