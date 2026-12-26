// Smaller neighborhood shops. Dimensions in feet. Use the actual jambs
// of the source wall for the returns. All tenant marks are typeset text.
import { display } from "./district-shop.mjs";
import { pivot, planter } from "./neighborhood-joinery.mjs";
import { rail } from "./district-stonework.mjs";

const iron=0x272a2b, granite=0xb8aea0, pearl=0xebe1c8, gold=0xd3ab68;

export function cloth(f,p,x,y,w,paint,edge,striped=false,depth=2.91) {
  if(w<3 || y<7.52) return;
  const n=Math.max(3,Math.ceil(w/.76)|1);
  const a=x-w/2, step=w/n;
  // A stitched scalloped valance. Only near eaves need the folds.
  const near=f.fine && f.dist<128;
  const d=Math.min(w*.32,depth), high=Math.min(2.21,d*.65), front=.75+d;
  for(let k=0;k<(near||striped?n:1);k++){
    const u=a+step*k, v=near||striped?u+step:a+w;
    const tone=striped&&k%2?edge:paint;
    p.form([[u,y,d],[v,y,d],[v,y+high,0],[u,y+high,0]],.75,tone);
    if (near){
      const scallop=[[u,y],[v,y],[v,y-.38]];
      for(let i=1;i<=6;i++)scallop.push([v-(v-u)*i/6,y-.38-.16*Math.sin(Math.PI*i/6)]);
      p.form(scallop,front,tone);
      p.form([[u,y,d],[u+.032,y+.031,d],[u+.032,y+high+.031,0],[u,y+high,0]],.752,tone);
    } else p.box((u+v)/2,y-.43,front,v-u,.45,.064,tone);
  }
  p.box(x,y-.016,front-.03,w,.099,.125,striped?iron:edge);
  for(const u of [a+.04,a+w-.04]){
    p.form([[u,y,d],[u,y,0],[u,y+high,0]],.75,paint,"side");
    if (f.fine){
      p.box(u,y-.1,.67+d/2,.092,.09,d+.31,iron);
      const s=pivot(p,u,.62,-Math.PI/2);
      rail(s,.04,y-1.91,d,y,0,.077,.089,iron);
    }
  }
}

export function blade(f,p,x,y,label,color,ink=pearl,w=3.5,h=1.79){
  if(f.dist>240)return;
  const z=w/2+1.22;
  p.box(x,y-.2,.37,.31,h+1.28,.71,iron);
  p.box(x,y+h+.52,z-.32,.149,.15,w+1.64,iron);
  p.box(x,y,z,.236,h+.1,w+.11,color);
  for(const side of [-1,1]){
    p.box(x,y+h,z+side*.34*w,.083,.572,.083,iron);
    p.sign(x+side*.131,y+.06,z,w-.08,h-.09,label,color,ink,side*Math.PI/2);
    if(f.fine)p.box(x,y+h+.395,z+side*.45*w,.24,.39,.1,gold);
  }
}

function lamps(f,p,x,y,w){
  if(!f.fine || w<6) return;
  const n=Math.min(5,Math.max(1,Math.floor(w/9.5)));
  for(let k=0;k<n;k++){
    const a=x+(k+.5-n*.5)*w/n;
    const stem=pivot(p,a,.64,-Math.PI/2);
    rail(stem,0,y,1.16,y+.42,0,.074,.082,iron);
    rail(stem,1.16,y+.42,1.42,y+.13,0,.069,.082,iron);
    p.column(a,y+.02,2.06,.33,.15,iron);
    p.column(a,y-.044,2.06,.65,.097,iron);
    p.column(a,y-.092,2.06,.47,.052,0xffe1a6);
  }
}

export function doorway(f,p,x,w,h,trim,ink=pearl,room=3,seed=.62){
  const leaves=w>5.6?2:1, pitch=w/leaves;
  p.box(x,.16,.097,w+.14,h-.1,.23,iron);
  for(let j=0;j<leaves;j++){
    const a=x+(j+.5-leaves*.5)*pitch;
    p.box(a,.28,.218,pitch-.14,h-.32,.168,trim);
    p.glass(a,1.63,.32,pitch-.64,h-1.99,room,seed);
    if(f.fine){
      const handle=a+(j?-.5:.5)*(pitch-.66);
      p.box(a,.51,.316,pitch-.48,.83,.104,iron);
      p.box(a,.59,.377,pitch-.66,.66,.09,trim);
      p.box(a,.243,.32,pitch-.24,.22,.092,ink);
      p.box(handle,2.71,.524,.094,1.32,.11,ink);
      for(const y of [2.84,3.89])p.box(handle,y,.409,.11,.126,.28,ink);
    }
  }
  p.box(x,.042,.549,w+.28,.199,1.39,granite);
  for(const s of [-1,1])p.box(x+s*(w/2+.135),.14,.43,.27,h-.1,.76,trim);
}

function showcase(f,p,x,y,w,h,paint,light,room,seed,tile){
  if(w<1.03 || h<2) return;
  const count=Math.max(1,Math.round(w/6)), pitch=w/count;
  p.box(x,.124,.253,w,y-.25,.54,paint);
  for(let i=0;i<count;i++){
    const cx=x+(i+.5-count/2)*pitch;
    p.glass(cx,y,.354,pitch-.148,h,room,seed);
    if(i) p.box(cx-pitch/2,y-.25,.423,.158,h+.35,.21,paint);
    if(!f.fine)continue;
    p.box(cx,.37,.536,pitch-.46,Math.max(.17,y-.84),.104,iron);
    if(y>1.25) p.box(cx,.471,.585,pitch-.66,y-1.04,.082,paint);
    if(tile && y>1.44){
      const n=Math.floor((pitch-.81)/.53);
      for(let j=0;j<n;j++){
        const a=cx+(j+.5-n*.5)*.531;
        p.box(a,.491+(y-1.36)/2,.649,.294,.294,.054,j%2===0?tile:light,Math.PI/4);
      }
    }
  }
  p.box(x,y-.21,.497,w,.238,.576,light);
  p.box(x,y+h-.02,.396,w,.18,.381,paint);
  if (f.fine){
    for(const side of [-1,1])p.box(x+side*w*.5,y,.51,.149,h,.21,paint);
    p.box(x,.14,.276,w,.219,.76,iron);
  }
}

// A display bay consists of one or two lights, an optional set-back door
// and a toplight. Clamp all dimensions before emitting anything.
export function shop(f,p,name,paint,options={}) {
  const {x=f.w*.5,w=f.w-.28,h=Math.min(12.21,f.h-.28),ink=pearl,
    sill=1.83,awning,stripes,tile,box,bar,entry=.5,mark,trim=paint,transom=true,
    seed,style,accent=ink,band=paint,full=false,light=true}=options;
  if(w<4.1||h<7.97||f.base) return false;
  const {kind,seed:code}=display(name,f.row,0);
  const room=style??kind,r=seed??code;
  const left=x-w*.5,right=x+w*.5;
  const labelH=Math.min(2.53,h*.181);
  const fascia=h-labelH-.26;
  const head=transom?Math.min(fascia-.19,8.19):fascia-.19;
  const doorW=entry===false||w<7.3?0:Math.min(full?6.72:3.92,w*.405);
  const a=doorW?Math.max(left+1+doorW/2,Math.min(right-1-doorW/2,left+entry*w)):right-.475;
  const jamb=.485;
  p.box(x,.13,.053,w,h-.195,.135,paint);
  for(const side of [-1,1]){
    const X=x+side*(w*.5-jamb*.5);
    p.box(X,.05,.319,jamb,h-.1,.75,trim);
    if (f.fine) {
      p.box(X,.06,.29,jamb+.22,.83,.99,iron);
      p.box(X,fascia-.176,.388,jamb+.2,.409,.955,accent);
      p.box(X,1.19,.699,.14,fascia-1.54,.051,accent);
    }
  }
  const slots=doorW?[[left+jamb,a-doorW/2-.275],[a+doorW/2+.275,right-jamb]]:[[left+jamb,right-jamb]];
  for(const [s,t] of slots) showcase(f,p,(s+t)/2,sill,t-s,head-sill,paint,accent,room,r,tile);
  if(doorW)doorway(f,p,a,doorW,head,paint,accent,room,r);
  if(fascia-head>.78){
    const span=w-2*jamb,lights=Math.max(1,Math.round(span/(f.fine?2:4))),dx=span/lights;
    for(let i=0;i<lights;i++)p.glass(left+jamb+dx*(i+.5),head+.16,.265,dx-.114,fascia-head-.31,4,r);
    p.box(x,head-.05,.353,span,.23,.441,trim);
  }
  p.box(x,fascia,.379,w-.18,labelH,.58,band);
  if(name){
    const ht=Math.min(2.51,labelH*.881);
    p.sign(x,fascia+(labelH-ht)/2,.706,Math.min(w-1.14,ht*Math.max(4,name.length*.823)),ht,name,null,ink);
  }
  p.box(x,h-.29,.466,w,.296,1.06,bar??trim);
  if(f.fine){
    p.box(x,h-.42,.543,w-.21,.121,.583,accent);
    p.box(x,fascia,.491,w-.14,.093,.52,accent);
    p.box(x,h-.12,.55,w,.114,1.192,iron);
    if(box && f.dist<102)for(const [s,t] of slots){
      if(t-s<6) continue;
      for(const c of [s+1.04,t-1.04])planter(p,c,(f.rise?.(c,1.35)??0)+.174,1.351,1.14,box);
    }
  }
  if(awning && fascia>9.35)cloth(f,p,x,fascia-1.62,w-.62,awning,ink,stripes,2.5);
  if(light && name)lamps(f,p,x,h-.11,w);
  if(mark && w>7.9)blade(f,p,left+.26,h-2.48,mark,paint,ink);
  return true;
}
