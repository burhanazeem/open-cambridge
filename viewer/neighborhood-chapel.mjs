// Gothic openings on a local wall. The center, spring point, rise and
// jambs all use the same frame. The art stays inside the pointed head.
import { archTrim, arched, disk, rail, stroke } from "./district-stonework.mjs";

import { pivot, planter } from "./neighborhood-joinery.mjs";

const ink = 0x292831, steel = 0x45404a, bronze = 0xa67f51;
const jewel = [0x60819d,0x607b8a,0x495d7c,0x5d7280,0x805c48,0x4b6771,0x557870,0x525676];

export function lancet(f,p,x,y,w,h,trim,options={}) {
  const {sill=trim, stone=false, light=true, divisions=1, shutters=false} = options;
  const r=w/2, rise=Math.min(h*.39,r*1.38), spring=y+h-rise;
  const t=Math.min(.32,w*.068);
  arched(p,x,spring,.165,r,rise,y,ink,true);
  archTrim(p,x,spring,.235,r,rise,t,trim,true);
  if (stone) archTrim(p,x,spring,.206,r+t,rise+t,t*.79,stone,true);
  for (const s of [-1,1]) {
    p.box(x+s*(r+t/2),y,.141,t,spring-y, .32,trim);
    if(stone) p.box(x+s*(r+t*1.4),y,.105,t*.77,spring-y,.25,stone);
  }
  p.box(x,y-t,.22,w+t*3,t,.67,sill);
  if (shutters) {
    const blades=f.fine ? Math.round((spring-y)/.51) : 5;
    for(let i=0;i<blades;i++) p.box(x,y+(spring-y)*i/blades,.221,w-.12,.17,.29,steel);
    for(let i=0;i<4;i++) p.box(x,spring+i*rise/4,.21,w*(.88-.21*i),.15,.28,steel);
    p.box(x,y,.243,.112,h,.23,trim);
    return;
  }
  const pitch=w/divisions;
  const n=f.fine?Math.min(10,Math.round((spring-y)/1.5)):2;
  for(let i=0;i<divisions;i++){
    const cx=x+(i+.5-divisions/2)*pitch;
    if(i) p.box(cx-pitch/2,y,.238,.136,spring-y,.22,trim);
    p.glass(cx,y+.112,.196,pitch-.19,spring-y-.178,4,.53+.07*i);
    if (!light || !f.fine) continue;
    for(let k=0;k<n;k++){
      const v=y+(spring-y)*(k+.5)/n;
      if(k) p.box(cx,v-(spring-y)*.5/n,.24,pitch-.03,.071,.091,steel);
      const a=Math.min(pitch*.375,(spring-y)*.412/n);
      if(k%3===1||pitch>2.75){
        p.form([[cx-a,v],[cx,v+a],[cx+a,v],[cx,v-a]],.26,jewel[(i*7+k*3+f.row)%jewel.length]);
        disk(p,cx,v,.274,a*.235,k%2?bronze:0x9ebad2,8);
      }
      if(pitch>2.6)for(const dir of [-1,1])
        p.box(cx+dir*pitch*.364,v-(spring-y)*.5/n,.215,.05,(spring-y)/n,.08,trim);
    }
  }
  if(light && f.fine){
    const rr=Math.min(r*.58,rise*.38), c=spring+rise*.39;
    disk(p,x,c,.239,rr,trim,24);
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3;
      disk(p,x+rr*.58*Math.cos(a),c+rr*.58*Math.sin(a),.25,rr*.278,jewel[i],10);
    }
    disk(p,x,c,.256,rr*.24,bronze,12);
  }
}

// Separate plinths keep stairs attached to the site's pavement on slopes.
// Keep the bottom tread just above the ground at the downhill edge.
export function flight(f,p,x,w,height,landing,run,steps,granite,metal=ink) {
  const grade=f.rise?.(x,landing+run)??0;
  const start=Math.min(grade+.28,height-.16);
  const rise=(height-start)/steps;
  const bottom=Math.min(-.16,grade-.14);
  p.box(x,bottom,landing/2,w+.34,height-bottom,landing+.13,granite);
  p.box(x,height-.257,landing/2,w+.54,.259,landing+.22,0xd4cebf);
  for(let i=0;i<steps;i++){
    const z=landing+run*(i+.5)/steps,top=height-rise*(i+1);
    p.box(x,bottom,z,w,top-bottom,run/steps+.02,granite);
    p.box(x,top-.087,z+.091,w+.07,.09,run/steps+.095,0xdcd6c9);
  }
  if(!f.fine && f.dist>245)return;
  for(const s of [-1,1]){
    const a=x+s*(w*.5-.24);
    for(const z of [.32,landing])p.box(a,height-.13,z,.125,3.07,.125,metal);
    p.box(a,height+2.83,landing/2,.152,.128,landing,metal);
    // Two web faces follow the rake in the vertical section.
    for(const dx of [-.067,.067]){
      const y=height+2.96;
      p.form([[a+dx,y,landing],[a+dx,y-.14,landing],[a+dx,start+2.82,landing+run],[a+dx,start+2.96,landing+run]],0,metal,"side");
    }
    for(let k=1;k<=3;k++){
      const t=k/3,z=landing+run*t;
      p.box(a,height-t*(height-start)-.81,z-.082,.14,3.77,.14,metal);
    }
  }
}

export function pointedDoor(f,p,x,y,w,h,paint,trim){
  const z=y+h-w*.6;
  arched(p,x,z,.18,w/2,w*.6,y,trim,true);
  archTrim(p,x,z,.256,w/2,w*.6,.28,ink,true);
  for (const s of [-1,1]){
    const cx=x+s*w*.246;
    p.box(x+s*w*.5,y,.19,.29,z-y,.44,ink);
    p.box(cx,y,.214,w*.472,z-y-.12,.133,paint);
    if(!f.fine)continue;
    for(let k=0;k<2;k++)for(const dx of [-1,1]){
      p.box(cx+dx*w*.104,y+.25+(z-y)*k*.47,.29,w*.174,(z-y)*.424,.074,ink);
      p.box(cx+dx*w*.104,y+.36+(z-y)*k*.47,.318,w*.142,(z-y)*.388,.071,paint);
    }
    p.box(x+s*.24,y+2.2,.414,.108,1.33,.197,bronze);
    for(let k=0;k<3;k++)
      p.box(x+s*(.34+k*.35),z,.23,.066,w*(.48-.14*k),.07,ink);
  }
  p.box(x,z-.071,.28,w,.145,.216,ink);
  if (f.fine) disk(p,x,z+.62,.31,.165,bronze,14);
}

function garden(f,wall,door) {
  if(f.dist>285)return;
  // Place the gate in the measured gap between runs 1017 and 671.
  // The walk is offset from the doorway. Keep it square at the stair
  // but turn the last few feet to meet the public walk on Cambridge St.
  const x=0,z=0,stone=0xb8b5ad;
  const local=(a,b)=>[(a-f.X)*f.u+(b-f.Y)*f.v,(a-f.X)*f.v-(b-f.Y)*f.u];
  const [ax,az]=local(2782.9,-1524.7),[bx,bz]=local(2772,-1523.4);
  const cx=(ax+bx)/2,cz=(az+bz)/2;
  const p=pivot(wall,cx,cz,-Math.atan2(bz-az,bx-ax));
  const y=(f.rise?.(cx,cz)??0)+.45;
  wall.apron([[door-3.76,9],[door+3.76,9],[door+3.76,14.3],p.point(3.97,-4.65),p.point(3.97,1.1),
    p.point(-3.97,1.1),p.point(-3.97,-3.5),[door-3.76,15.8]],0xe6dacc);
  if (f.fine) for(const side of [-1,1]){
    const a=door+side*4.82;
    planter(wall,a,(f.rise?.(a,10.7)??0)+.18,10.7,1.56,0x3e4378,0xbd5074);
  }
  for(const s of [-1,1]){
    const a=x+5.18*s;
    p.box(a,y-.68,z,1.19,4.19,1.24,stone);
    for(let k=0;k<5;k++)p.box(a,y+3.49+k*.166,z,1.19-k*.21,.175,1.24-k*.21,stone);
    p.box(a,y+2.32,z+.637,.88,.66,.068,0xeae8df);
    if(s===1)p.sign(a,y+2.452,z+.683,.81,.364,"1418",null,ink);
    for(const g of [.067,4.57])p.box(x+s*g,y+.05,z,.073,2.94,.085,ink);
  }
  for (const v of [.06,1.52,2.97])p.box(x,y+v,z,9.18,.068,.08,ink);
  if(f.fine){
    const c=y+1.52;
    for(let i=0;i<32;i++){
      const a=i*Math.PI/16,b=a+Math.PI/16;
      stroke(p,x+.69*Math.cos(a),c+.69*Math.sin(a),x+.69*Math.cos(b),c+.69*Math.sin(b),z+.06,.067,ink);
      if(i%2||i%8===0)continue;
      const u=4.54*Math.cos(a),v=1.44*Math.sin(a),r=1/Math.max(Math.abs(Math.cos(a)),Math.abs(Math.sin(a)));
      stroke(p,x+u*.69/Math.hypot(u,v),c+v*.69/Math.hypot(u,v),x+u*r,c+v*r,z+.059,.059,ink);
    }
  }
}

function buttress(p,x,h,tone) {
  for(const [y,r,d] of [[0,h*.493,1.46],[h*.493,h*.507,.97]]){
    p.box(x,y,d*.47,1.31,r,d,tone);
    p.form([[x-.79,y+r,d+.16],[x+.79,y+r,d+.16],[x+.79,y+r+.68,-.02],[x-.79,y+r+.68,-.02]],0,steel);
    p.box(x,y+r-.15,d/2,1.55,.19,d+.24,steel);
  }
}

export function firstUnited(f,p,study) {
  const {w,h,base,bearing:b,fine}=f;
  const dark=0x37323b, ochre=0xe1cea1;
  if(!base) p.box(w/2,.08,.082,w,3.41,.19,0xb7aba0);
  if(h>42&&w>13){
    // Cambridge Street on the short side of the bell tower.
    if(Math.abs(b-28)<2){
      for (const x of [.72,w-.72])buttress(p,x,29.48,ochre);
      pointedDoor(f,p,w*.5,4.6,5.61,11.16,0x323266,dark);
      flight(f,p,w/2,7.73,4.6,2.96,7.8,8,0x99968d);
      garden(f,p,w*.5);
      p.box(w*.5,17.62,.148,6.82,5.22,.32,dark);
      for(const i of [-1,0,1]){
        const x=w*.5+i*2.11;
        p.glass(x,17.9,.336,1.87,4.61,1);
        p.box(x,20.66,.371,2.04,.113,.124,ink);
      }
      p.box(w*.5,22.82,.28,7.21,.35,.57,dark);
      p.box(w*.5,17.45,.24,7.4,.25,.68,dark);
      p.sign(w*.5,15.85,.248,7.76,.91,"FIRST UNITED",null,dark);
    } else lancet(f,p,w/2,6.8,3.81,11.1,dark);
  }
  if(h+base>44 && w>9){
    const top=h-3.22,high=10.63;
    lancet(f,p,w/2,top-high,4.97,high,dark,{shutters:true});
    p.box(w/2,h-.64,.23,w+.4,.44,.74,dark);
    p.box(w/2,h-.8,.145,w,.16,.48,ochre);
  } else if(f.front){
    // The city roof ridge lands left of centre, in line with the nave.
    const ridge=13.1;
    rail(p,.07,25.32,ridge,40.52,.228,.36,.64,dark);
    rail(p,ridge,40.52,w,20.48,.228,.36,.64,dark);
    lancet(f,p,ridge,6.61,12.82,21.17,dark,{divisions:4,sill:steel});
    for(const side of [-1,1]){
      lancet(f,p,ridge+10.36*side,6.7,3.31,6.68,dark);
      p.glass(ridge+4.93*side,.59,.21,3.8,2.02,4);
      if (fine) p.box(ridge+4.93*side,.53,.23,.14,2.1,.17,dark);
    }
    buttress(p,w-1.14,16.27,ochre);
    p.box(ridge,30.42,.26,.32,4.92,.59,dark);
    p.box(ridge,33.19,.26,2.63,.32,.59,dark);
  } else if(w>13&&!base){
    const n=Math.max(1,Math.floor(w/10.3)),span=w/n;
    for(let i=0;i<n;i++){
      const x=(i+.5)*span;
      lancet(f,p,x,5.61,Math.min(4.2,span*.36),Math.min(11.76,h-6.95),dark,{divisions:2});
      if(i&&w>24)buttress(p,i*span,h-1.14,study.tone);
      if(fine)p.glass(x,.82,.216,3.12,1.76,4);
    }
    p.box(w/2,h-.32,.16,w,.3,.47,dark);
  }
  if(!base && h<42) p.box(w/2,3.34,.18,w,.24,.62,dark);
  return true;
}
