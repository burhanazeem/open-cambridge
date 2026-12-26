// Gable and dormer infill in illustrated Walk. Only use existing exposed
// wall triangles above the ordinary window grid. Do not grow the silhouette.
import * as T from "three";
import { shadeArchitecture } from "./architecture.js";
import { wallSupports } from "./entry.js";

const finish = shadeArchitecture(new T.MeshLambertMaterial());
finish.userData.shared = true;

// A wall floating above grade can also be a chimney or a utility box.
// Require a pitched roof just below it, sloping down toward the viewer.
function onSlope(slopes, x, y, u, v, sill) {
  for (const [a,b,c] of slopes) {
    const dx=b[0]-a[0], dy=b[1]-a[1], dz=b[2]-a[2];
    const ex=c[0]-a[0], ey=c[1]-a[1], ez=c[2]-a[2];
    const det=dx*ey-dy*ex;
    if (Math.abs(det)<1e-6) continue;
    const gx=(dz*ey-dy*ez)/det, gy=(dx*ez-dz*ex)/det;
    if (gx*u+gy*v>-.22 || Math.abs(gx*v-gy*u)>.22) continue;
    const X=x+.2*u-a[0], Y=y+.2*v-a[1];
    const p=(X*ey-Y*ex)/det, q=(Y*dx-X*dy)/det;
    if (p>=0 && q>=0 && p+q<=1 && Math.abs(a[2]+gx*X+gy*Y-sill)<.92) return true;
  }
  return false;
}

export function atticOpenings(b, faces, height, slopes=[]) {
  const walls = new Map(), result = [];
  if (height < 14 || height > 80 || b[8]?.[0]==="flat") return result;
  for (const face of faces) {
    const r = face[2], w = r.max-r.min;
    if (w < 3.8 || w > 62 || r.hi < height-16 || r.hi < 13) continue;
    if (r.lo > 6 ? w > 18 || r.hi-r.lo > 14 : r.hi-r.cut < 4.3 || r.cut < 8) continue;
    if (!walls.has(r)) walls.set(r, []);
    walls.get(r).push(face);
  }
  const [l,s,e,n]=b.box;
  for (const [r,tris] of walls) {
    const [x,y]=tris[0][0][0], d=r.nx*x+r.ny*y;
    if (tris.some(([points])=>points.some(([a,c])=>Math.abs(a*r.nx+c*r.ny-d)>.07))) continue;
    const side = Math.sign(d-r.nx*(l+e)/2-r.ny*(n+s)/2);
    if (!side) continue;
    const dormer = r.lo>6;
    let mid = (r.min+r.max)/2;
    if (!dormer) {
      let min=Infinity, max=-Infinity;
      for (const [pts,u] of tris) for(let j=0;j<3;j++) if (pts[j][2]>r.hi-.16) {
        min=Math.min(min,u[j]); max=Math.max(max,u[j]);
      }
      const apex=(min+max)/2;
      if (Math.abs(apex-mid)>(r.max-r.min)*.32 || max-min>(r.max-r.min)*.38) continue;
      mid=.8*apex+.2*mid;
    }
    const base = dormer ? r.lo : r.cut, rise=r.hi-base;
    const upperStorey = b[7]?.[2]%1 >= .25 || b[8]?.[2]>Math.round(r.cut/r.band);
    const sash = rise >= 6.25 && (dormer || upperStorey);
    const w = sash ? Math.min(3.5, (r.max-r.min)*.57) : Math.min(2.6,rise*.39);
    const low=base+(dormer ? .94 : Math.max(.64,rise*(sash ? .115 : .235)));
    const high=low+(sash ? Math.min(4.75,rise*.53) : w*.91);
    if (high>r.hi-.64 || !wallSupports(tris,mid,w+.54,high+.45,low-.27)) continue;
    // A dormer face must actually meet the roof slope. Skip long raised
    // wings and the triangular side cheeks with just one low corner.
    if (dormer && (r.hi-r.lo<4.6 || r.hi-r.lo>11.5 || r.max-r.min>11 ||
        !onSlope(slopes,r.nx*d+r.ny*mid,r.ny*d-r.nx*mid,r.nx*side,r.ny*side,base))) continue;
    result.push({x:r.nx*d+r.ny*mid, y:r.ny*d-r.nx*mid,
      u:r.nx*side,v:r.ny*side,w,low,high,sash});
  }
  return result;
}

export function gableBatch(group) {
  const boxes=[], tint=new T.Color();
  // Larger apartment blocks keep their continuous facade texture. Align a
  // lightweight grid of projecting piers and slab edges with its own UVs.
  // Avoid bridging through an alley, return, setback or unsupported floor.
  function frame(b,faces,modern,style) {
    const walls=new Map();
    for(const face of faces) {
      const r=face[2];
      if(r.lo>3 || r.cut<16 || r.max-r.min<10 || r.band<6)continue;
      if(!walls.has(r))walls.set(r,[]);
      walls.get(r).push(face);
    }
    const [left,south,right,north]=b.box;
    let count=0;
    for(const [r,tris] of walls) {
      const [px,py]=tris[0][0][0], d=px*r.nx+py*r.ny;
      const side=Math.sign(d-r.nx*(left+right)/2-r.ny*(south+north)/2);
      if(!side || tris.some(([ps])=>ps.some(([x,y])=>Math.abs(x*r.nx+y*r.ny-d)>.08)))continue;
      const u=r.nx*side,v=r.ny*side, width=r.max-r.min;
      const m=(r.min+r.max)*.5, bays=Math.max(1,Math.round(width/(modern?6.4:8.3)));
      const band=modern ? "#7f9195" : style.kind==="brick" ? "#c1a48c" : "#d5d0c4";
      function add(mid,z,w,h,depth,c) {
        boxes.push([b[4],r.nx*d+r.ny*mid+u*depth/2,r.ny*d-r.nx*mid+v*depth/2,
          z,u,v,w,h,depth,c]);
        count++;
      }
      if (!wallSupports(tris,m,width-.6,r.cut-.5,Math.max(r.lo,.52)+.3)) continue;
      const bottom=Math.max(.7,r.lo+.3);
      for(let i=modern ? 1 : 2;i<bays;i+=modern?1:3) {
        add(r.min+width*i/bays,(r.cut+bottom)/2,modern ? .24 : .65,r.cut-bottom,.33,band);
      }
      for(let level=1;.52+level*r.band<r.cut-.6;level++) {
        if(!modern && level>1 && level%3)continue;
        const z=.52+level*r.band;
        add(m,z,width,.39,.41,band);
        add(m,z-.24,width,.095,.36,"#50575a");
      }
    }
    return count;
  }
  function add(b, features, style, near) {
    for (const {x,y,u,v,w,low,high,sash} of features) {
      const box=(at,h,d,width,rise,depth,color)=>
        boxes.push([b[4],x+u*d-v*at,y+v*d+u*at,h,u,v,width,rise,depth,color]);
      const mid=(low+high)/2, size=high-low;
      const trim=style.trim, shadow=style.accent;
      box(0,mid,.064,w,size,.122,trim);
      box(0,mid,.136,w-.35,size-.34,.04,sash ? "#344655" : "#393933");
      box(0,low,.18,w+.34,.16,.34,trim);
      box(0,high,.14,w+.2,.17,.28,trim);
      if(sash) {
        box(0,mid+size*.22,.164,w-.47,size*.41,.026,"#697f8a");
        box(0,mid,.193,w-.28,.103,.093,trim);
        if (near) box(0,mid,.182,.066,size-.28,.077,trim);
      } else {
        const count=Math.max(3,Math.round((size-.32)/.23));
        for(let i=0;i<count;i++)
          box(0,low+.2+(i+.5)*(size-.4)/count,.197,w-.33,.11,.108,near ? shadow : trim);
      }
      if (near) {
        box(0,high+.128,.193,w+.38,.095,.363,trim);
        for(const sign of [-1,1])
          box(sign*(w-.155)/2,mid,.156,.154,size,.147,trim);
      }
    }
  }
  function flush() {
    if(!boxes.length)return;
    const mesh=new T.InstancedMesh(new T.BoxGeometry(),finish,boxes.length);
    const m=new T.Matrix4(), ids=new Uint32Array(boxes.length);
    boxes.forEach(([id,x,y,h,u,v,w,r,d,color],i)=>{
      ids[i]=id;
      m.set(-v*w,0,u*d,x, 0,r,0,h, -u*w,0,-v*d,-y, 0,0,0,1);
      mesh.setMatrixAt(i,m);
      mesh.setColorAt(i,tint.set(color));
    });
    mesh.name="Residential wall trim";
    mesh.userData.instances=ids;
    mesh.castShadow=mesh.receiveShadow=true;
    group.add(mesh);
  }
  return {add,frame,flush};
}
