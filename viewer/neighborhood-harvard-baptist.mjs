// Old Cambridge Baptist Church, Harvard Street. The survey includes the
// eight faces of the high stone spire and all twelve dormers. Give those
// surfaces their own finishes without replacing the E-3 mesh.
import { at, offset, panel, stair, stroke, rail, disk, arched, archTrim } from "./neighborhood-harvard-joinery.mjs";

const rubble = 0x777370, facing = 0xcfc4b0, sill = 0x958b7f, dark = 0x343338;
const slate = 0x535961, copper = 0x70645a, red = 0x952333, both = [-1,1];
const stone = [0x757271,0x857f72,0x655f59,0x9b958b,0x837c73,0x7b797d,0x655d58];
const panes = [0x4b6177,0x69536a,0x405363,0x89765b,0x455565,0x666177];
const near = f => f.dist < (f.mobile ? 165 : 312);

export const baptist = {
  6490: {
    id: "408-5", name: "Old Cambridge Baptist Church", recorded: "Old Cambridge Baptist Church", kind: "stone", use: "civic",
    tone: rubble, roof: slate, crown: [77.2,0x79736d,"stone"],
    bearing: 33.19, frontWidth: 38.33, blank: true, upper: true, section: true,
    floors: 1, minH: 2, minW: 1.15, seams: true, requiresTerrain: true,
    sourceDate: "2010-04-14", sourcePeak: 161.895, sourceHeight: 161.3,
  },
};

// Irregular courses of split stone. Leave occasional gaps exposing the
// underlying wall color and shrink the courses to fit the gable rake.
function masonry(f,p,x,y,w,h,rake=0) {
  if (!f.fine) return;
  let state=Math.round(Math.abs(f.X*421 + f.Y*11 + x*57 + y*97));
  const roll=() => ((state=Math.imul(state,16807)>>>0) / 4294967296);
  const size=f.mobile || f.dist>120 ? 1.83 : 1;
  for (let t=0; t<h-.65;) {
    const step=Math.min(h-t,(.86+.77*roll())*size), inset=rake*(t+step);
    const end=x+w/2-inset;
    for (let a=x-w/2+inset; a<end-.56;) {
      const span=Math.min(end-a,(1.63+2.22*roll())*size);
      if (roll()<.74) panel(p,a+span/2,y+t+.065,.045,span-.12,step-.125,stone[Math.floor(roll()*stone.length)]);
      a+=span;
    }
    t+=step;
  }
}

function rose(f,p,x,y,r) {
  disk(p,x,y,.281,r+.39,facing,20);
  disk(p,x,y,.316,r,dark,20);
  disk(p,x,y,.348,r*.77,0x68758c,16);
  if (!near(f)) return;
  for (let i=0; i<6; i++) {
    const a=i*Math.PI/3, u=x+.58*r*Math.cos(a), v=y+.58*r*Math.sin(a);
    disk(p,u,v,.38,r*.278,facing,9);
    disk(p,u,v,.408,r*.219,panes[i],9);
    if (f.fine) stroke(p,x,y,u,v,.452,.11,sill);
  }
  disk(p,x,y,.48,r*.245,0x956740,10);
}

// A stone lancet around a single opening. Heights are relative to the
// bottom of the drawing frame. Only the lower rectangular lights glow.
function lancet(f,p,x,y,w,h,shutter=false) {
  const r=w/2, spring=y+h-Math.min(h*.39,w*.82), rise=y+h-spring;
  const trim=Math.min(.52,w*.147);
  if (near(f)) {
    arched(p,x,spring,.143,r+trim,rise+trim,y-.14,facing,true);
    arched(p,x,spring,.188,r,rise,y,dark,true);
  } else {
    const shape=(k,h,z,c)=>p.form([[x-k,y],[x+k,y],[x+k,spring],[x,spring+h],[x-k,spring]],z,c);
    shape(r+trim,rise+trim,.143,facing);
    shape(r,rise,.188,dark);
  }
  if (shutter) {
    const n=f.fine?13:7;
    for (let j=0; j<n; j++) {
      const t=j/n;
      panel(p,x,y+.34+t*(h-.56),.245,(w-.4)*(t>.72?.63:.98),(h-.65)/n*.42,j%3?0x625d55:0x8a8072);
    }
  } else {
    const height=spring-y;
    p.glass(x,y+.16,.213,w-.36,height-.17,1);
    if (near(f)) {
      const n=Math.max(1,Math.round(height/2.2));
      for (let j=0; j<n; j++) {
        const v=y+(j+.5)*height/n;
        for (const s of both) {
          const u=x+s*w*.21;
          p.form([[u,v+.74*height/n/2],[u+.144*w,v],[u,v-.74*height/n/2],[u-.144*w,v]],
            .241,panes[(j*3+(s+1)+Math.floor(x+200))%panes.length]);
        }
      }
      panel(p,x,y,.256,.126,height+.33,sill);
      for (let j=1; j<n; j++) panel(p,x,y+j*height/n,.271,w,.069,dark);
      disk(p,x,spring+.29*rise,.282,Math.min(r*.5,rise*.24),0x74798b,8);
    }
  }
  if (f.fine) archTrim(p,x,spring,.237,r+.06,rise+.06,.16,0xe2d9c7,true);
  panel(p,x,y-.395,.287,w+trim*2.82,.36,sill);
}

function greatWindow(f,p,x,y,w,h) {
  const spring=y+h*.55, rise=h*.45;
  arched(p,x,spring,.123,w/2+1.18,rise+1.48,y-1.28,facing,true);
  arched(p,x,spring,.154,w/2+.45,rise+.61,y-.46,0x514d51,true);
  if (near(f)) archTrim(p,x,spring,.191,w/2+1.19,rise+1.49,.34,sill,true);
  const pitch=w/5;
  for (let i=-2; i<=2; i++) {
    const u=x+i*pitch;
    lancet(f,offset(p,0,0,.044),u,y,pitch-.63,h*(.65-.038*Math.abs(i)));
    if (i<2) p.box(u+pitch/2,y-.43,.302,.53,h*.549,.42,facing);
  }
  for (const sign of both) {
    rose(f,p,x+sign*w*.284,spring+.209*rise,w*.097);
    p.box(x+sign*(w/2+1.01),y-1.09,.26,1.14,spring-y+1.18,.51,facing);
  }
  rose(f,p,x,spring+.456*rise,w*.157);
  p.box(x,y-1.5,.43,w+3.4,.72,1.31,facing);
}

function portal(f,p,x,w,threshold) {
  const r=w/2, spring=threshold+w*1.16, rise=w*.79;
  const low=f.rise?.(x,.71)??0;
  const height=threshold-low;
  if (height>.36) stair(f,p,x,threshold,w+2.83,Math.min(5.25,height*1.43+.49),true,sill);
  arched(p,x,spring,.16,r+1.46,rise+1.71,threshold,facing,true);
  arched(p,x,spring,.21,r+.66,rise+.72,threshold,dark,true);
  arched(p,x,spring,.27,r,rise,threshold,red,true);
  archTrim(p,x,spring,.32,r+.77,rise+.88,.35,sill,true);
  panel(p,x,threshold,.302,.094,spring+rise-threshold,dark);
  for (const s of both) {
    p.box(x+s*(r+1.15),threshold,.41,.71,spring-threshold,.82,facing);
    if (near(f)) {
      panel(p,x+s*.85,threshold+4.82,.339,.86,1.56,0x372d31);
      panel(p,x+s*.44,threshold+3.03,.4,.22,1.11,0xc4984f);
      for (const h of [1.74,6.87]) panel(p,x+s*r*.76,threshold+h,.36,r*.44,.11,copper);
    }
  }
  disk(p,x,spring+.37*rise,.375,.38,0xb19869,8);
}

function pier(f,p,x,height,depth) {
  const w=height>37?2.36:1.84;
  p.box(x,-1.54,.48*depth,w,height+1.54,depth,0x817973);
  p.box(x,-1.54,.64*depth,w+.5,6.12,depth*1.31,sill);
  for (const h of [4.58,height*.57,height-1.46])
    p.box(x,h,.54*depth,w+.32,.63,1.14*depth,facing);
  if (f.fine) for (let i=6; i<height-1; i+=2.78)
    panel(p,x,i,depth+.125,w-.16,1.21,stone[i%5|0]);
}

// The steep spire facets are in the survey's wall array, not its roof.
// Follow each taper independently. A narrow face at each clipped corner
// carries the same string courses as the four larger cardinal faces.
function spire(f,p) {
  let finial = false;
  for (const [tri] of f.walls??[]) {
    const apex=tri.find(q=>q[2]>159);
    if (!apex) continue;
    const foot=tri.filter(q=>q[2]>77 && q[2]<78);
    if (foot.length!==2) continue;
    const [a,b]=foot, w=Math.hypot(b[0]-a[0],b[1]-a[1]);
    const nx=(b[1]-a[1])/w, ny=(a[0]-b[0])/w;
    const side=(a[0]-apex[0])*nx+(a[1]-apex[1])*ny>0 ? 1 : -1;
    const plane=Math.abs(nx*f.v-ny*f.u)>.7?"wall":"side";
    const at=(u,h,d) => {
      const t=(h-a[2])/(apex[2]-a[2]);
      const x=(a[0]+(b[0]-a[0])*u)*(1-t)+apex[0]*t+nx*side*d-f.X;
      const y=(a[1]+(b[1]-a[1])*u)*(1-t)+apex[1]*t+ny*side*d-f.Y;
      return [x*f.u+y*f.v,h,x*f.v-y*f.u];
    };
    const course=(u,v,lo,hi,z,c) => p.form([at(u,lo,z),at(v,lo,z),at(v,hi,z),at(u,hi,z)],0,c,plane);
    course(0,1,77.26,78.52,.18,facing);
    course(0,1,78.56,79.13,.164,slate);
    for (const u of [.012,.944]) course(u,u+.044,78.44,157.8,.153,sill);
    if (near(f)) {
      const step=f.fine?1.56:3.21;
      for (let i=0; i<Math.floor(72/step); i++) {
        const h=79.2+i*step;
        const pieces=w>10 && h<121?3:2;
        for (let j=0; j<pieces; j++) {
          const join=k=>k===0||k===pieces?k/pieces:(k+.48*(i%3-1)*.5)/pieces;
          course(join(j)+.008,join(j+1)-.006,h,h+step-.13,.069,stone[(i+j*3)%7]);
        }
      }
    }
    if (w>10) {
      p.form([at(.285,79.4,.24),at(.715,79.4,.24),at(.5,94.38,.24)],0,facing,plane);
      p.form([at(.37,79.74,.29),at(.63,79.74,.29),at(.5,90.92,.29)],0,dark,plane);
      course(.484,.516,79.74,89.55,.35,sill);
    }
    if (!finial) {
      finial=true;
      const [x,h,z]=at(.5,apex[2],0);
      p.box(x,h-.38,z,.27,3.76,.25,slate);
      p.box(x,h+2.12,z,2.42,.23,.27,slate);
    }
  }
}

// The main roof has two different runs from eave to ridge. Limit these
// narrow laying courses to the uninterrupted pitches above the dormers.
function roofCourses(f,p) {
  if (!near(f)) return;
  const rows=f.fine?19:10;
  for (const eave of [-3.12,38.33]) {
    const edge=h=>17.9+(eave-17.9)*(68.25-h)/(68.25-32.05);
    for (let i=0; i<rows; i++) {
      const h=44.99+22.87*i/rows, a=edge(h), b=edge(h+.106);
      p.form([[a,h+.128,-1.29],[a,h+.128,-111.36],
        [b,h+.234,-111.36],[b,h+.234,-1.29]],0,i%5?0x41464c:0x777978,"plan");
    }
  }
  p.box(17.9,68.07,-57.32,.49,.43,114.51,copper);
}

function westGable(f,p) {
  const x=17.9;
  masonry(f,p,f.w/2,0,f.w,32);
  masonry(f,p,x,32,35.7,35,.49);
  for (const edge of [0,f.w]) {
    const h=edge?32.05:37.42;
    rail(p,edge,h,x,68,.377,1.04,1.04,facing);
    if (near(f)) rail(p,edge,h-1.2,x,66.5,.204,.41,.48,sill);
  }
  for (let i=-2; i<=2; i++) lancet(f,p,x+i*3.89,5.16,2.56,8.35);
  greatWindow(f,p,x,17.19,20.67,29.6);
  lancet(f,p,x,52.15,2.08,5.01);
  p.box(x,67.4,0,.59,3.13,.58,facing);
  p.box(x,69.13,.06,2.42,.48,.54,facing);
  p.box(f.w-1.32,0,.96,2.54,31.54,2,sill);
  p.box(f.w/2,3.43,.327,f.w,.72,.82,sill);
}

function tower(f,p) {
  const x=f.w/2, w=f.w;
  if (f.h+f.base<75) return;
  masonry(f,p,x,f.base,w,77.24-f.base);
  for (const y of [4.21,21.45,44.48,48.23,74.92,76.17]) if (y>f.base) {
    if (y<5 && at(f,33.19)) {
      for (const sign of both) p.box(x+sign*6.77,y,.26,2.28,.62,.71,sill);
    } else p.box(x,y,.26,w+.26,.62,.71,y===44.48?sill:facing);
  }
  if (w>12) {
    for (const s of both) {
      lancet(f,p,x+s*2.95,51.11,4.1,17.43,true);
      const u=x+s*(x-.93);
      p.box(u,f.base-.12,.68,1.84,70.6-f.base,1.49,sill);
      for (const y of [20.79,44.57,62.95,69.27]) if (y>f.base) p.box(u,y,.81,2.09,.63,1.7,facing);
      p.form([[u-1.18,70.21],[u+1.18,70.21],[u,74.1]],1.35,facing);
    }
    rose(f,p,x,69.87,1.27);
    if (f.base>0) return;
    if (at(f,33.19)) {
      portal(f,p,x,7.83,1.61);
      for (const i of [-1,0,1]) lancet(f,p,x+i*3.45,27.02,2.41,11.27);
    } else {
      lancet(f,p,x,10.24,2.36,7.87);
      p.form([[x-4,24.53],[x+4,24.53],[x,37.8]],.19,sill);
      lancet(f,offset(p,0,0,.11),x,26.3,1.68,4.68);
    }
  } else if (w>7) {
    lancet(f,p,x,51.11,3.33,16.85,true);
    if (!f.base) pier(f,p,x,39.32,1.34);
  } else {
    for (let y=8.32; y<75; y+=7.28) if (y>f.base) panel(p,x,y,.143,w,.41,sill);
  }
}

function longAisle(f,p) {
  const w=f.w;
  masonry(f,p,w/2,0,w,23.95);
  for (const h of [3.08,20.93,23.11]) {
    const skip=h<5 && at(f,303.19)?12:0;
    p.box((w+skip)/2,h,.25,w-skip,.57,.64,sill);
  }
  const n=7, pitch=w/n;
  for (let i=0; i<n; i++) {
    const x=pitch*(i+.5);
    if (!i && at(f,303.19)) portal(f,p,x,5.68,2.23);
    else lancet(f,p,x,6.13,5.21,13.49);
    pier(f,p,i*pitch+.79,22.34,1.64);
  }
}

function dormer(f,p) {
  const x=f.w/2;
  lancet(f,p,x,.25,2.87,7.41);
  for (const s of both) {
    rail(p,x+s*(x-.09),4.82,x,12.63,.219,.43,.43,sill);
    if (near(f)) stroke(p,x+s*(x-.34),4.61,x,11.35,.266,.213,facing);
  }
}

function transept(f,p) {
  const x=f.w/2;
  masonry(f,p,x,0,f.w,24);
  masonry(f,p,x,24,f.w,19,.558);
  for (const s of both) {
    rail(p,x+s*x,24,x,43.6,.32,.93,.81,facing);
    pier(f,p,x+s*(x-1.36),24.38,1.64);
  }
  if (at(f,303.19)) greatWindow(f,p,x,5.61,13.45,23.31);
  else {
    for (let i=-1; i<=1; i++) lancet(f,p,x+i*5.07,4.8,3.78,12.7);
    for (const s of both) lancet(f,p,x+s*1.94,20.26,2.88,9.37,true);
    rose(f,p,x,31.29,1.31);
  }
}

export function drawBaptist(f,p) {
  if (f.row!==6490) return false;
  const { w,h,base }=f;
  if (f.front) {
    spire(f,p);
    roofCourses(f,p);
    westGable(f,p);
  } else if (base+h>75) tower(f,offset(p,0,-base,0));
  else if (base>31 && base<33 && w>6.8 && w<7.6) dormer(f,p);
  else if (base>0) {
    p.box(w/2,h-.53,.16,w+.16,.52,.49,sill);
  } else if (w>85) longAisle(f,p);
  else if (w>22.6 && w<25) transept(f,p);
  else if (w>35) {
    masonry(f,p,w/2,0,w,24);
    masonry(f,p,w/2,24,w,32,.63);
    for (const s of both) rail(p,w/2+s*w/2,24,w/2,57.43,.32,.82,.9,facing);
    greatWindow(f,p,w/2,11.4,15.9,24.58);
  } else if (w>6) {
    masonry(f,p,w/2,0,w,h);
    if (w>20) {
      for (const i of [-1,0,1]) lancet(f,p,w/2+i*5.3,6.4,3.14,11.3);
    } else if (at(f,33.19) && w>13 && w<15) portal(f,p,w/2,6.36,1.51);
    else lancet(f,p,w/2,5.05,Math.min(w*.41,3.82),Math.min(10.21,h-5.56));
    p.box(w/2,h-.59,.34,w,.57,.79,sill);
  }
  return true;
}
