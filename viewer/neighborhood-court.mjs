// Old Longfellow. The brick court fits *inside* the existing Broadway
// retaining wall and the diagonal return. Keep the old play space visible.
import { onGround,pivot } from "./neighborhood-joinery.mjs";
import { rail } from "./district-stonework.mjs";

const paint=0xf9f3e7, iron=0x303838, brick=0xb8756d, orange=0xb44028;

function target(p){
  p.column(0,-.15,0,.45,11.77,iron);
  p.box(0,10.71,-1.1,.25,.254,2.23,iron);
  const arm=pivot(p,0,0,Math.PI/2);
  rail(arm,2.31,10.32,0,8,0,.112,.112,iron);
  p.box(0,9.06,-2.26,6,3.52,.21,orange);
  p.box(0,9.18,-2.283,5.76,3.28,.221,paint);
  for(const x of [-1,1]){
    p.box(x,9.92,-2.42,.106,1.54,.08,orange);
    rail(p,0,11.19,2.1*x,11.89,-2.07,.11,.25,iron);
  }
  for(const y of [9.92,11.34])p.box(0,y,-2.42,2.1,.112,.08,orange);
  p.box(0,9.95,-2.51,.43,.18,.37,orange);
  for(let i=0;i<16;i++){
    const a=(i+.5)*Math.PI/8,x=Math.cos(a),z=Math.sin(a);
    p.box(.755*x,10,-3.4+.755*z,.318,.085,.093,orange,0,Math.PI/2-a);
    const lace=pivot(p,.75*x,-3.4+.75*z,-a);
    rail(lace,0,9.99,-.294,8.83,0,.03,.03,paint);
    if(i%2)rail(lace,-.28,8.83,0,9.82,.07,.028,.029,paint);
  }
}

function pitchLines(p){
  function stripe(x,z,a,d){
    const t=.091/Math.hypot(x-a,z-d),dx=(z-d)*t,dz=(a-x)*t;
    p.apron([[x+dx,z+dz],[x-dx,z-dz],[a-dx,d-dz],[a+dx,d+dz]],paint,true);
  }
  function rectangle(x,z,w,d){
    stripe(x,z,x+w,z);
    stripe(x,z,x,z+d);
    stripe(x,z+d,x+w,z+d);
    stripe(x+w,z,x+w,z+d);
  }
  rectangle(27.57,39,47.68,78.85);
  rectangle(45.27,99,12.21,18.85);
  for(let i=0;i<26;i++){
    const a=i*Math.PI/26, b=(i+1)*Math.PI/26;
    stripe(51.37+6.1*Math.cos(a),99-6.1*Math.sin(a),51.37+6.1*Math.cos(b),99-6.1*Math.sin(b));
  }
  // A smaller four-square game stands beside the key.
  rectangle(69.92,88.3,16,16);
  stripe(77.92,88.3,77.92,104.3);
  stripe(69.92,96.3,85.92,96.3);
}

function table(p){
  p.box(0,2.52,0,6.72,.14,2.65,0x746251);
  for(const s of [-1,1]){
    p.box(0,1.39,s*2.07,6.72,.15,1.09,0x7d6e5c);
    for(const a of [-2.24,2.24]){
      p.box(a,-.08,s*1.24,.17,2.62,.17,iron);
      p.box(a,1.27,s*1.81,.15,.133,1.37,iron);
    }
  }
}

export function playground(f,p){
  const {w}=f;
  if(f.dist>311)return;
  p.apron([[0,0],[w,0],[w,128.9],[0,128.9]],brick);
  pitchLines(p);
  onGround(f,p,51.37,120.2,target);
  if(f.dist>244)return;
  for(const x of [20,33.65,48.6,69.5])
    onGround(f,p,x,10.36,table);
  if(!f.fine)return;
  for(const x of [18,27.4,37.12]){
    onGround(f,p,x,125.57,q=>{
      q.box(0,1.42,0,7.59,.15,1.56,iron);
      q.box(0,1.51,.71,7.52,1.61,.15,iron,-.003);
      for(const s of [-1,1]){
        q.box(s*2.88,-.06,0,.166,1.61,1.15,iron);
        q.box(s*3.41,1.5,0,.128,.72,.152,iron);
        q.box(s*3.41,2.21,.266,.128,.119,.938,iron);
      }
    });
  }
}
