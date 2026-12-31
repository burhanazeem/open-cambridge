// Memorial Hall. All frame coordinates are in feet above the base of the
// April 2010 E-3 mesh. The high tapered mansard is part of its wall set.
import { at, offset, panel, rail, stroke, disk, arched, archTrim, stair } from "./neighborhood-harvard-joinery.mjs";

const brick=0x984f3f, fired=0x773c32, shadow=0x362d32, sill=0xb8845b, stone=0xdac29b;
const slate=0x4c5054, silver=0xbeb9a8, red=0xab5949, copper=0x668278, iron=0x3b3737, gold=0xc69652;
const colors=[0x68526d,0x4c627b,0x84564a,0x506271,0xa17648,0x4f6264];
const both=[-1,1], tau=2*Math.PI;
const middle=f=>f.dist<(f.mobile?224:376);

export const memorialHall = {
  8306: {
    id: "266-20", replacesPilot: true, name: "Memorial Hall", use: "academic", kind: "brick", tone: brick,
    roof: slate, crown: [142.25,slate,"stone"], upper: true, section: true, seams: true,
    bearing: 189.52, frontWidth: 29.5, minH: 2, minW: 1.15, floors: 1, blank: true,
    sourceDate: "2010-04-14", sourceHeight: 210.2, sourcePeak: 196.723, requiresTerrain: true,
  },
};

function band(p,width,y,h,color,z=.157) {
  panel(p,width/2,y,z,width,h,color);
}

// The north and south slopes of Annenberg Hall start at different levels.
// Cut each band against the triangle it rests on, including the small
// dormer valleys and the many individual facets above Sanders Theatre.
function clip(points,side) {
  const out=[];
  let a=points.at(-1);
  for (const b of points) {
    const u=side(a), v=side(b);
    if ((u>=0)!==(v>=0)) out.push(a.map((x,i)=>x+(b[i]-x)*u/(u-v)));
    if (v>=0) out.push(b);
    a=b;
  }
  return out;
}
const course=(path,a,b)=>clip(clip(path,q=>q[1]-a),q=>b-q[1]);

const nave=[
  [47,48.1,silver],[50,52.8,red],[53.1,54.5,silver],[57,58.3,sill],
  [58.3,67.8,silver],[68.2,69.4,red],[70,71.4,silver],[75,77.5,red],
  [77.8,81.3,silver],[82,82.7,red],[84.8,86.7,sill],
];
const pyramids=[
  [64,65.4,silver],[65.6,72.5,red],[73.3,75,silver],[76.3,80.1,silver],
  [80.3,81.1,sill],[82.3,85.7,red],[86.4,89.7,silver],[91.2,92.3,silver],[93.4,94.7,red],
];
const theatre=[
  [47,48.7,silver],[48.9,51.1,red],[51.2,54,silver],[54.2,57,red],[57.4,58.7,silver],
  [59,61.9,copper],[65,75.3,0xd0be96],[75.5,78.2,sill],[78.4,82.7,red],
  [83.1,86.4,0xb3a283],[87.3,91,copper],
];
// The theatre has a low parapet with iron cresting along each surveyed
// top edge. Shared diagonals belong to the flat roof and are left bare.
function parapet(f,p,[a,b]) {
  const w=Math.hypot(b[0]-a[0],b[2]-a[2]);
  const edge=offset(p,a[0],a[1],a[2],Math.atan2(a[2]-b[2],b[0]-a[0]));
  edge.box(w/2,-.31,0,w,.58,.71,copper);
  panel(edge,w/2,1.28,0,w,.16,iron);
  const n=Math.ceil(w/(middle(f)?1.36:2.3));
  for (let i=0; i<n; i++) {
    panel(edge,i*w/n,0,0,.148,1.96,iron);
    if (f.fine) stroke(edge,i*w/n,.18,(i+1)*w/n,1.2,0,.113,iron);
  }
}

function slopes(f,p) {
  for (const tri of f.roof??[]) {
    const hi=Math.max(...tri.map(q=>q[2])), lo=Math.min(...tri.map(q=>q[2]));
    if (hi<44 || hi>105) continue;
    const path=tri.map(([a,b,y])=>[(a-f.X)*f.u+(b-f.Y)*f.v,y,(a-f.X)*f.v-(b-f.Y)*f.u]);
    if (hi-lo<1.25) {
      // Each small pyramid has one rectangular cap split into two
      // triangles. Use the northern edge to place each finial once.
      if (lo>102 && hi<104 && hi-lo<.01) {
        const d=Math.min(...path.map(q=>q[2])), v=Math.max(...path.map(q=>q[2]));
        if (path.filter(q=>q[2]<d+.1).length===2) {
          const x=(Math.min(...path.map(q=>q[0]))+Math.max(...path.map(q=>q[0])))/2;
          p.box(x,hi-.26,(d+v)/2,1.56,.45,v-d,iron);
          p.box(x,hi,(d+v)/2,.195,4.78,.195,iron);
          p.box(x,hi+2.87,(d+v)/2,2.43,.172,.21,iron);
        }
      }
      continue;
    }
    const x=path.reduce((sum,t)=>sum+t[0],0)/3-14.3;
    const scheme=x < -42 ? nave : (x>40 || Math.abs(hi-90.08)<.05) ? theatre : pyramids;
    const top=path.filter(q=>Math.abs(q[1]-90.08)<.05);
    if (top.length===2) parapet(f,p,top);
    const raise=(path,z,color)=>{
      const area=path.reduce((a,[x,,d],i)=>{
        const [u,,v]=path[(i+1)%path.length];
        return a+x*v-d*u;
      },0);
      if (Math.abs(area)>.008) p.form(path.map(([u,h,v])=>[u,h+z,v]),0,color,"plan");
    };
    for (const [a,b,c] of scheme) {
      if (a>=hi || b<=lo) continue;
      raise(course(path,a,b),.123,c);
    }
    if (scheme!==nave || hi<86) continue;
    // Trim each sawtooth against the actual ridge triangles. The two
    // halves of a slope meet at a slight angle along the diagonal.
    const row=course(path,76.04,81.45), grade=5.41/4.94;
    for (let j=0; j<15; j++) {
      const x=-183+(j+.5)*9.88;
      const left=clip(row,q=>q[1]-76.04+(q[0]-x)*grade);
      raise(clip(left,q=>q[1]-76.04-(q[0]-x)*grade),.223,slate);
    }
    if (f.fine) for (let h=48.43; h<85; h+=1.22)
      raise(course(path,h,h+.087),.269,0x635e5a);
  }
}

function crest(f,p,w) {
  p.box(w/2,-.33,.06,w+.53,.59,.78,iron);
  p.box(w/2,2.34,.08,w+.19,.24,.25,iron);
  const count=Math.round(w/2.53);
  for (let i=0; i<count; i++) {
    const l=w*i/count, r=w*(i+1)/count;
    panel(p,l,0,.173,.153,2.95,iron);
    if (middle(f)) {
      stroke(p,l,.31,r,2.29,.139,.132,iron);
      stroke(p,r,.31,l,2.29,.141,.132,iron);
    }
  }
  p.box(0,.03,.02,.24,4.83,.24,iron);
  p.box(0,3.68,.02,1.06,.18,.18,gold);
}

// Read the two actual mast levels in the selected south transept frame.
// The crest is a little east of the lower rectangle's center. Each side
// narrows and recedes at its own rate.
function lantern(f,p) {
  if (!f.walls) return;
  const levels=[[],[]];
  for (const [tri] of f.walls) {
    if (!tri.some(q=>q[2]>192)) continue;
    for (const [a,b,h] of tri) levels[h>192?1:0].push([(a-f.X)*f.u+(b-f.Y)*f.v,h,(a-f.X)*f.v-(b-f.Y)*f.u]);
  }
  if (!levels.every(points=>points.length)) return;
  for (const angle of [0,Math.PI/2,Math.PI,-Math.PI/2]) {
    const c=Math.cos(angle), s=Math.sin(angle), side=offset(p,0,0,0,angle);
    const [lower,upper]=levels.map(points=>{
      const u=points.map(([x,,z])=>c*x-s*z);
      const z=points.map(([x,,z])=>s*x+c*z);
      return { l:Math.min(...u),r:Math.max(...u),h:points[0][1],d:Math.max(...z) };
    });
    const node=(u,y,d=.163)=>{
      const t=(y-lower.h)/(upper.h-lower.h);
      const x=(lower.l+u*(lower.r-lower.l))*(1-t)+(upper.l+u*(upper.r-upper.l))*t;
      return [x,y,lower.d*(1-t)+upper.d*t+d];
    };
    const tile=(l,r,y,h,color,z=.152)=>side.form(
      [node(l,y,z),node(r,y,z),node(r,h,z),node(l,h,z)],0,color);
    for (const [a,b,color] of [[142.3,144.2,iron],[145,149.7,slate],[150,151,silver],[151.1,154.1,red],
      [154.2,165.5,silver],[166.5,167.5,silver],[168,169.1,red],[170.3,172,silver],
      [172.3,183.1,red],[183.2,187.9,silver],[188.7,189.8,sill],[190.8,192.8,iron]])
      tile(0,1,a,b,color);
    for (let i=0; i<6; i++) {
      const u=i/6, v=u+1/12;
      side.form([node(u,183.2,.248),node(v,180.3,.248),node(u+1/6,183.2,.248)],0,silver);
      side.form([node(u,185.1,.302),node(v,182.2,.302),node(u+1/6,185.1,.302)],0,red);
    }
    if (f.fine) for (let i=0; i<30; i++) tile(0,1,149.5+1.37*i,149.6+1.37*i,0x686359,.237);
    for (const u of [.005,.966]) {
      tile(u,u+.029,142.3,192.8,iron,.345);
      if (middle(f)) for (let j=0; j<12; j++) {
        const h=150.53+j*3.26;
        tile(u-.018,u+.047,h,h+.33,0x766559,.47);
      }
    }
    side.form([node(.397,155,1.61),node(.603,155,1.61),node(.603,174,1.61),node(.397,174,1.61)],0,iron);
    side.form([node(.397,155,.2),node(.603,155,.2),node(.603,155,1.61),node(.397,155,1.61)],0,iron,"plan");
    tile(.447,.553,156.2,170.1,0x8b8b81,1.65);
    tile(.487,.513,156,170.3,iron,1.72);
    for (const h of [161.1,165.6,170.2]) tile(.432,.568,h,h+.43,iron,1.73);
    // The louvered dormer stands proud of the slates under a pointed cap.
    for (const u of [.397,.603]) {
      side.form([node(u,155,.21),node(u,174,.21),node(u,174,1.61),node(u,155,1.61)],0,iron,"side");
    }
    side.form([node(.374,173,1.65),node(.626,173,1.65),node(.5,178,1.65)],0,iron);
    for (const u of [.374,.626]) side.form(
      [node(u,173,.25),node(u,173,1.65),node(.5,178,1.65),node(.5,178,.25)],0,0x514e4c,"plan");
    const [x,y,z]=node(.5,177.73,1.65);
    side.box(x,y,z,.19,2.8,.18,iron);
    side.box(x,y+1.72,z,1.2,.195,.22,iron);
    crest(f,offset(side,upper.l,upper.h,upper.d),upper.r-upper.l);
  }
}

function opening(f,p,x,y,w,h,blind=false) {
  const r=w/2, spring=y+h-Math.min(.82*w,h*.38), rise=y+h-spring;
  const arch=(width,height,bottom,z,color)=>{
    const t=width;
    p.form([[x-t,bottom],[x+t,bottom],[x+t,spring],[x+t*.78,spring+.53*height],
      [x,spring+height],[x-t*.78,spring+.53*height],[x-t,spring]],z,color);
  };
  arch(r+.52,rise+.58,y-.31,.235,sill);
  arch(r,rise,y,.267,shadow);
  if (!blind) {
    p.glass(x,y+.2,.31,w-.49,spring-y-.27,1);
    if (middle(f)) {
      panel(p,x,y,.335,.157,spring-y+.3,iron);
      const n=Math.max(1,Math.round((spring-y)/3.67));
      for (let i=0; i<n; i++) {
        const v=y+(spring-y)*(i+.5)/n;
        panel(p,x,v,.37,w-.24,.143,sill);
        if (f.fine) for (const s of both) {
          const a=x+s*w*.231;
          p.form([[a,v-.79],[a+w*.118,v],[a,v+.79],[a-w*.118,v]],.411,colors[(i+(s+1))%6]);
        }
      }
    }
  } else if (middle(f)) {
    panel(p,x-r+.34,y,.322,.48,spring-y,0x5a4139);
    if (f.fine) for (let j=1; j<8; j++) panel(p,x,y+(spring-y)*j/8,.286,w-.65,.13,0x51453d);
  }
  if (f.fine) archTrim(p,x,spring,.368,r+.27,rise+.29,.21,stone,true);
  panel(p,x,y-.49,.398,w+1.21,.42,stone);
}

function belfry(f,p) {
  const w=f.w, x=w/2;
  // Six openings on the long sides and five over the transept gables.
  const n=w>39?6:5, pitch=(w-5.92)/n;
  for (const h of [93,99,104,111,114.6,115.8,136.9,138.2,141.3])
    if (h>f.base) band(p,w,h,h>114?.61:.28,h===115.8||h===136.9?stone:fired);
  for (let j=0; j<n; j++) {
    const u=x+(j-(n-1)/2)*pitch;
    opening(f,p,u,117.52,pitch*.702,12.47,true);
    for (const s of both) stroke(p,u+s*pitch*.51,130,u,134.35,.424,.35,stone);
    disk(p,u,134.3,.45,.39,sill,7);
    if (middle(f)) {
      for (const s of both) {
        stroke(p,u+s*pitch*.43,130.25,u,133.21,.438,.237,sill);
        stroke(p,u+s*pitch*.43,126.31,u,130.92,.441,.3,sill);
      }
      disk(p,u,131.94,.48,.59,fired,8);
    }
    p.box(u-pitch/2,116.96,.412,.72,8.78,.862,sill);
    if (middle(f)) p.box(u-pitch/2,125.39,.478,1.35,.65,1.08,stone);
  }
  p.box(x,115.83,.47,w+.72,.82,1.17,sill);
  p.box(x,141.41,.66,w+1.37,1.04,1.76,sill);
  const teeth=Math.round(w/1.88);
  if (middle(f)) for (let j=0; j<teeth; j++) panel(p,(j+.5)*w/teeth,139.18,.351,1,1.27,fired);
  for (const u of [1,w-1]) {
    p.box(u,f.base+.09,.35,1.58,141.46-f.base,.96,fired);
    for (const h of [115.06,127.84,137.07]) p.box(u,h,.489,2.09,.62,1.11,sill);
  }
  // Each corner pier belongs to one side only.
  p.column(.52,135.83,.15,1.84,9.35,brick);
  for (const y of [137.2,141.6,144.8]) p.column(.52,y,.15,2.21,.72,sill);
  for (let j=0; j<5; j++) p.column(.52,145.54+j*1.27,.15,1.93-.358*j,1.29,j%2?stone:sill);
  p.column(.52,151.97,.15,.181,1.81,iron);
}

function rose(f,p,x,h,r) {
  disk(p,x,h,.39,r+1.16,sill,32);
  disk(p,x,h,.424,r+.65,stone,32);
  disk(p,x,h,.469,r,shadow,32);
  for (let i=0; i<10; i++) {
    const a=i*tau/10, dx=Math.sin(a)*r, dy=Math.cos(a)*r;
    const u=x+dx*.689,v=h+dy*.689;
    disk(p,u,v,.506,.199*r,stone,12);
    disk(p,u,v,.541,.157*r,colors[i%6],10);
    stroke(p,x,h,x+dx*.57,h+dy*.57,.534,.46,stone);
    if (middle(f)) {
      for (const s of both) {
        const b=a+s*tau/20, c=a+s*tau/40;
        stroke(p,u,v,x+.936*r*Math.sin(b),h+.936*r*Math.cos(b),.513,.366,sill);
        stroke(p,x+.277*r*Math.sin(c),h+.277*r*Math.cos(c),u,v,.521,.27,sill);
      }
      if (f.fine) {
        stroke(p,u-1.53,v,u+1.53,v,.566,.132,iron);
        stroke(p,u,v-1.53,u,v+1.53,.563,.128,iron);
        disk(p,u,v,.592,.56,colors[(i+2)%6],8);
      }
      const b=a+tau/20;
      disk(p,x+.428*r*Math.sin(b),h+.428*r*Math.cos(b),.576,.094*r,0x79869a,8);
    }
  }
  disk(p,x,h,.598,.261*r,stone,15);
  disk(p,x,h,.631,.207*r,0x596c83,13);
  disk(p,x,h,.66,.084*r,gold,9);
}

function transept(f,p) {
  const x=f.w/2, peak=84.44;
  for (const s of both) {
    rail(p,x+s*x,f.h+.22,x,peak,.48,.87,1.12,sill);
    rail(p,x+s*x,f.h-1.04,x,peak-1.5,.27,.47,.41,stone);
    p.box(x+s*(x-1.12),0,.54,1.93,57.3,1.19,fired);
    for (const h of [5,17.6,40.88,54.1]) p.box(x+s*(x-1.12),h,.66,2.56,.65,1.43,sill);
  }
  disk(p,x,75.12,.33,2.35,sill,16);
  disk(p,x,75.12,.44,1.77,shadow,16);
  for (let i=0; i<3; i++) {
    const h=61.81+2.31*i;
    panel(p,x,h,.173,f.w*(peak-h-1.45)/(peak-f.h),1.45,sill);
  }
  const openingWidth=f.w*.432;
  arched(p,x,49.2,.192,openingWidth,16.24,20.1,shadow,true);
  for (let i=0; i<3; i++) archTrim(p,x,49.2,.328+i*.048,openingWidth+.47*i,16.24+.37*i,.48,i===1?fired:sill,true);
  rose(f,p,x,51.92,9.74);
  for (let j=0; j<5; j++) {
    const u=x+(j-2)*4.74;
    opening(f,p,u,21.78,3.63,15.92);
    disk(p,u,39.01,.438,1.83,stone,12);
    disk(p,u,39.01,.472,1.36,colors[j],12);
  }
  const threshold=Math.max(.43,(f.rise?.(x,.71)??0)+.56);
  stair(f,p,x,threshold,14.32,2.4,false,sill);
  arched(p,x,11.92,.237,6,7.67,threshold,stone,true);
  arched(p,x,11.92,.294,5,6.42,threshold,shadow,true);
  panel(p,x,threshold,.327,9.11,11.52,0x523729);
  panel(p,x,threshold,.391,.23,11.52,iron);
  for (const s of both) {
    p.box(x+s*5.42,threshold,.53,.74,11.95-threshold,.97,stone);
    if (middle(f)) {
      for (const y of [1.26,5.41,9.33]) {
        panel(p,x+s*2.34,threshold+y,.374,3.42,1.68,0x362624);
        panel(p,x+s*2.34,threshold+y+.18,.389,3,1.36,0x573b2f);
      }
      p.box(x+s*.58,threshold+3.87,.466,.12,1.22,.192,gold);
    }
    opening(f,p,x+s*9.41,2.51,4.3,11.54,true);
    for (const h of [4.74,13.28,19.27]) p.box(x+s*6.37,h,.81,1.47,.74,1.42,sill);
    stroke(p,x+s*6.54,19.29,x+s*12.38,13.02,.467,.49,stone);
  }
  p.box(x,20.14,.72,f.w,1.07,1.58,sill);
}

function flankingTower(f,p) {
  const x=f.w/2, w=f.w;
  for (const h of [2.83,6.18,20.23,21.37,40.88,43.2,55.73,f.h-1.23])
    band(p,w,h,.74,h===20.23||h===40.88||h===55.73?stone:fired);
  for (const s of both) {
    p.box(x+s*(x-.89),.05,.46,1.83,f.h,.98,fired);
    opening(f,p,x+s*3.7,5.19,3.47,10.51,true);
  }
  for (const i of [-1,0,1]) opening(f,p,x+i*5.31,23.56,4.09,15.03);
  for (let j=-2; j<=2; j++) opening(f,p,x+j*3.88,45.4,2.71,8.03,true);
  p.box(x,f.h-1.21,.48,w+.58,1.12,1.19,sill);
  if (middle(f)) for (let j=0; j<15; j++) panel(p,w*(j+.5)/15,f.h-2.76,.42,.68,1.42,brick);
}

function classroom(f,p) {
  const n=Math.max(1,Math.round(f.w/16.2)), pitch=f.w/n;
  band(p,f.w,22.41,.86,stone);
  band(p,f.w,42.44,.59,sill);
  for (let i=0; i<n; i++) {
    const x=(i+.5)*pitch;
    opening(f,p,x,24.16,pitch*.64,16.78);
    if (f.base<1) {
      opening(f,p,x,5.67,4.28,9.52,true);
      p.box(i*pitch+1.36,-1,.87,2.42,38.62,1.95,brick);
      p.box(i*pitch+1.36,36.46,1.24,2.68,1.26,2.38,sill);
      p.box(i*pitch+1.36,18.74,1.32,2.96,.77,2.84,stone);
    }
    panel(p,x,24.27,.462,.321,12.55,sill);
    if (middle(f)) disk(p,x,37.4,.53,pitch*.118,0x5f6574,12);
  }
}

// The polygonal east end has narrow brick diaper panels on either side
// of each projecting window. The gables are in the original roof.
function sanders(f,p,w=f.w,x=w/2) {
  for (const y of [2.61,5.9,21.17,25.7,42.1,43.27])
    band(p,w,y,y===21.17?1.49:.51,y===21.17||y===43.27?stone:fired);
  if (w>15) {
    panel(p,x,6.45,.236,6.52,12.63,fired);
    p.glass(x,8.22,.278,4.13,9.72,1);
    p.box(x,17.91,.46,6.51,2.71,1.32,sill);
    p.box(x,28.1,.34,6.64,15.62,.88,brick);
    opening(f,offset(p,0,0,.71),x,29.83,4.36,12.4);
    for (const s of both) {
      p.box(x+s*4.24,25.9,.63,1.34,17.82,1.39,sill);
      p.box(x+s*(x-1.67),3.36,.43,2.18,37.27,1.02,brick);
      p.box(x+s*(x-1.67),39.05,.89,2.62,3.58,1.49,sill);
      if (w>27) {
        rail(p,x+s*5.65,43,x,55.9,.66,.7,.96,sill);
        if (middle(f)) {
          const span=(x-8.21)/3;
          for (let i=0; i<3; i++) for (let j=0; j<4; j++) {
            const u=x+s*(5.12+(i+.5)*span), h=29.96+j*3.22;
            for (const sign of both) {
              stroke(p,u-sign*span/2,h,u,h+1.61,.24,.134,fired);
              stroke(p,u-sign*span/2,h,u,h-1.61,.24,.134,fired);
            }
          }
        }
      }
    }
    if (w>27) {
      disk(p,x,46.24,.34,1.87,sill,13);
      disk(p,x,46.24,.381,1.22,shadow,11);
    }
  } else if (w>7) panel(p,x,27.61,.21,w-3.11,13.31,fired);
}

// The 2010 southeast view shows iron stairs across the right half of
// this bay. Keep the illustration over the grass inside the path loop.
function fireEscape(f,p,x) {
  const dark=0x312f32;
  const near=middle(f), left=x+3.44, right=x+11.29;
  const bottom=(f.rise?.(left,3.42)??0)+.06;
  const decks=[[left,bottom],[right,6.15],[left,12.93],[right,20.27],[left,27.83]];
  for (const u of [x-3.04,left,right,right+2.92]) {
    const y=(f.rise?.(u,3.7)??0)-.22;
    p.box(u,y,3.67,.25,(u>left?20.27:27.83)-y,.29,dark);
  }
  for (let i=1; i<decks.length; i++) {
    const [u,y]=decks[i-1], [v,h]=decks[i];
    const a=v===left?x-3.04:v, b=v===left?v:v+2.92;
    p.box((a+b)/2,h-.46,2.51,b-a,.46,3.06,dark);
    panel(p,(a+b)/2,h+2.66,4.07,b-a,.15,dark);
    const bars=near?Math.ceil((b-a)/.74):2;
    for(let j=0; j<=bars; j++) panel(p,a+(b-a)*j/bars,h,4.09,.113,2.78,dark);
    for (const z of [1.61,3.93]) {
      rail(p,u,y,v,h,z,.47,.26,dark);
      stroke(p,u,y+2.79,v,h+2.79,z,.181,dark);
    }
    if (near) for (let j=0; j<=10; j++) {
      const t=j/10, w=u+(v-u)*t, k=y+(h-y)*t;
      panel(p,w,k,3.94,.108,2.79,dark);
      if (j && f.fine) p.box(w,k-.14,2.81,.84,.14,2.34,dark);
    }
  }
}

function west(f,p) {
  const w=f.w, x=w/2;
  for (const s of both) {
    rail(p,x+s*x,44.47,x,86.4,.54,1.22,1.19,stone);
    p.box(x+s*(x-2.14),1.16,.76,2.87,43.1,1.88,brick);
  }
  for (const h of [6.4,20.22,43.29]) band(p,w,h,1.14,sill);
  for (let j=-3; j<=3; j++) {
    opening(f,p,x+j*7.72,23.46,4.66,16.28);
    if (j%2===0) opening(f,p,x+j*7.72,7.67,3.45,9.48,true);
  }
  for (let j=-2; j<=2; j++) opening(f,p,x+j*6.72,47.61,4.57,18.39-3.57*Math.abs(j),true);
  disk(p,x,71.61,.31,2.88,sill,14);
  disk(p,x,71.61,.39,2.09,shadow,14);
}

export function drawMemorialHall(f,p) {
  if (f.row!==8306) return false;
  const { w,h,base }=f, x=w/2;
  if (f.front) {
    slopes(f,p);
    lantern(f,p);
  }
  if (h+base>142 && w>35) belfry(f,offset(p,0,-base,0));
  else if (base>83 && w>28) {
    opening(f,p,x,4.78,4.01,16.46,true);
    for (const s of both) rail(p,x+s*x,11.7,x,30.27,.291,.94,.71,sill);
    band(p,w,2.55,.62,sill);
  } else if (base>57 && base<64 && w>6.7 && w<9.2) {
    opening(f,p,x,.75,3.39,7.83,true);
    for (const s of both) rail(p,x+s*x,h,x,h+4.09,.34,.57,.54,sill);
  } else if (w>100 && h+base>44) classroom(f,offset(p,0,-base,0));
  else if (base>0) {
    if (w>8) band(p,w,h-1.17,.61,sill);
  } else if (w>28 && w<31 && h>60) transept(f,p);
  else if (w>21 && h>57) flankingTower(f,p);
  else if (at(f,279.52) && w>65) west(f,p);
  else if (at(f,134.83,.1) && h>43) {
    // The survey splits one coplanar bay at the two ends of its gable.
    // The taller central run owns both flanks, 10.60 and 9.88 feet.
    if (h>45) {
      sanders(f,offset(p,-10.6,0,0),10.6+w+9.88,10.6+x);
      fireEscape(f,p,x);
    }
  } else if (h>43) sanders(f,p);
  else if (w>7.47) {
    const n=Math.max(1,Math.round(w/9.53));
    for (let j=0; j<n; j++) opening(f,p,w*(j+.5)/n,5.76,Math.min(4.32,w/n-2),9.33);
    band(p,w,h-1.52,.89,sill);
    band(p,w,3.75,.73,sill);
  }
  return true;
}
