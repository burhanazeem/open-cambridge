// Oversized industrial windows with separate glass at each major mullion.
// The lights at the top of each pane are smaller than the working sash.
import { cornice,sash } from "./district-frontage.mjs";
import { doorway } from "./neighborhood-market.mjs";
import { pivot } from "./neighborhood-joinery.mjs";

const iron=0x33393b,coal=0x282725,concrete=0xb2ab9f, limestone=0xd8ccb0;

export function millWindow(f,p,x,y,w,h,n,paint=iron,trim=concrete,room=1) {
  if(w<1.3||h<1.4)return;
  const major=Math.max(1,Math.min(Math.floor(w/2.21),n)), dx=w/major;
  p.box(x,y-.074,.082,w+.34,h+.29,.221,coal);
  if(!f.fine){
    p.glass(x,y,.239,w,h,room);
    if(f.dist<310){
      for(let j=1;j<major;j++)p.box(x+(j-major/2)*dx,y,.29,.167,h,.183,paint);
      p.box(x,y+h*.69,.29,w,.182,.226,paint);
    }
    return;
  }
  for(let k=0;k<major;k++){
    const a=x+(k+.5-major*.5)*dx;
    p.glass(a,y,.246,dx-.134,h,room);
    if(dx>3.07&&f.dist<128)p.box(a,y,.312,.064,h,.107,paint);
  }
  for(let k=0;k<=major;k++)p.box(x+(k-major*.5)*dx,y-.12,.328,.189,h+.23,.251,paint);
  p.box(x,y-.42,.27,w+.77,.43,.897,trim);
  p.box(x,y+h+.078,.25,w+.76,.37,.69,trim);
  p.box(x,y+h-.114,.315,w+.24,.21,.364,paint);
  p.box(x,y+h*.69,.345,w,.183,.242,paint);
  if(h>6.25)p.box(x,y+.36*h,.319,w,.073,.135,paint);
  if(h>10.8&&f.dist<127){
    p.box(x,y+h*.847,.324,w,.073,.161,paint);
    p.box(x,y+h*.183,.324,w,.082,.163,paint);
  }
}

// The four full-height bays and lower, one-bay south annex are
// separate wall sections on the Inman elevation. See CDASH 27289.
function microfilm(f,p){
  const {w,bearing:b,base,h}=f;
  const sand=0xceb081, pale=0xd5bf99, dark=0x4f4031;
  if(f.front||(!base&&Math.abs(b-298)<2&&w<20)){
    const n=f.front?4:1, pitch=w/n;
    f.tone=0xd2b17d;
    p.box(w/2,.1,.144,w,2.19,.61,concrete);
    for(let k=0;k<n;k++){
      const x=(k+.5)*pitch,span=pitch-5.82;
      if(k===0&&f.front){
        p.box(x,.05,.31,span,16.98,.68,coal);
        const port=pivot(p,x,.63,0);
        doorway(f,port,0,6.17,9.03,0x363a35,limestone,1);
        for(const side of [-1,1]) {
          p.glass(x+side*4.85,.96,.743,2.67,7.85,1);
          p.box(x+side*3.42,.24,.884,.251,9.31,.41,iron);
        }
        for(let j=0;j<3;j++)p.glass(x+(j-1)*4.36,9.66,.724,4.15,6.88,1);
        p.box(x,8.95,1.36,span+.39,.88,2.8,dark);
        p.sign(x,9.01,2.79,3.18,.756,"100",null,limestone);
        p.box(x,0,.591,span+.16,.25,1.65,concrete);
      }else if (f.front)millWindow(f,p,x,2.44,span,14,3,iron,pale);
      else{
        p.box(x,.106,.23,span,15.66,.54,iron);
        for(let y=1;y<15;y++)p.box(x,y,.539,span-.37,.78,.201,0x5a5c59);
        for(const s of [-1,0,1])p.glass(x+4.24*s,9.1,.711,3.94,1.49,1);
      }
      millWindow(f,p,x,21.11,span,7.64,3,iron,pale);
      if(f.front)millWindow(f,p,x,33.89,span,8.24,3,iron,pale);
      p.box(x,17.24,.244,span+.33,2.98,.49,0x967248);
      p.box(x,17.58,.46,span-.55,2.34,.34,0xc5a671);
      if (f.fine)for(let j=0;j<4;j++)p.box(x+(j-1.5)*2.84,17.81,.643,2.49,1.81,.089,0xb99661);
    }
    for(let i=0;i<=n;i++){
      const side=i===0?1:i===n?-1:0,x=i*pitch+side*1.11;
      p.box(x,1.04,.509,side?1.92:3.33,h-1.04,1.29,sand);
      p.box(x,.14,.58,side?2.16:3.59,1.81,1.44,0xaaa597);
      p.box(x,h-.47,.73,side?2.16:3.61,.47,1.49,pale);
      if(f.fine){
        p.box(x,2.31,1.16,side?1.46:2.69,h-3.26,.092,0xc5a773);
        for(let y=4;y<h-2;y+=1.84)p.box(x,y,1.21,side?1.36:2.67,.048,.07,0x9e7d58);
      }
    }
    p.box(w*.5,h-.61,.211,w,.42,1.01,dark);
    p.box(w*.5,h-.22,.382,w,.24,1.16,pale);
    return true;
  }
  if(base&&h<10){
    f.kind="metal";f.tone=0x83756c;
    if(w>12)for(let k=0;k<6;k++)p.box(w/2,1.95+k*.55,.173,w-.88,.27,.442,0x504f50);
    return true;
  }
  if(w>7) {
    f.tone=0x915846;
    const n=Math.max(1,Math.round(w/16.23)), rows=h>32?3:h>20?2:1;
    for(let a=0;a<n;a++)for(let j=0;j<rows;j++){
      const pitch=h/rows;
      millWindow(f,p,w*(a+.5)/n,pitch*(j+.225),w/n*.71,pitch*.56,3);
    }
    cornice(f,p,concrete,.8);
  }
  return true;
}

function designOffice(f,p) {
  const {w,h,base,bearing:b}=f;
  const pale=0xe2dac6, hardware=0x465052;
  if(base)return false;
  if(!f.front&&b>229)return false;
  const n=Math.max(1,Math.round(w/17.76)),dx=w/n;
  p.box(w/2,.21,.16,w,1.47,.41,0x857969);
  for(let i=0;i<n;i++){
    const x=(i+.5)*dx;
    if(i===0&&f.front){
      doorway(f,p,x,7.17,9.81,hardware,limestone,1);
      p.box(x,10.01,1.27,dx-.95,.54,3.09,hardware);
      p.sign(x,10.71,.659,6.17,1.48,"1280",hardware,pale);
      p.apron([[x-4.61,0],[x+4.61,0],[x+4.61,4.57],[x-4.61,4.57]]);
    }else if(w>12) {
      millWindow(f,p,x,1.82,dx-1.82,Math.min(10.96,h-3.53),4,hardware,stoneTone);
    }
    if(h>20)millWindow(f,p,x,17.63,dx-2.14,8.69,3,hardware,stoneTone);
    for(const s of [-1,1]){
      const a=x+s*(dx/2-.35);
      p.box(a,1.17,.299,.666,h-1.56,.799,pale);
    }
  }
  if(h>19) {
    p.box(w/2,13.39,.34,w,2.41,.8,0xcbbfa9);
    p.box(w/2,15.73,.384,w,.22,.91,hardware);
  }
  cornice(f,p,pale,.93);
  return true;
}
const stoneTone=0xc2b6a8;

// A low warehouse front with grouped doors rather than a multi-floor
// office grid. Only the first bank has the tall entrance returns.
function utility(f,p){
  const {w,h,front}=f;
  const n=Math.max(1,Math.round(w/19.66));
  p.box(w/2,.04,.04,w,1.42,.83,0x827f79);
  for(let k=0;k<n;k++){
    const x=w*(k+.5)/n, dx=w/n;
    p.box(x,1.31,.178,dx-.86,h-2.77,.422,0xb7a799);
    p.box(x,h-11.21,.396,dx-4.73,7,.33,0x686866);
    if(f.fine)for(let j=0;j<12;j++)p.box(x,h-10.88+.511*j,.61,dx-4.54,.28,.34,0x777971);
    if(!front)continue;
    if(k===0){
      doorway(f,p,x,6.61,8.23,iron);
      p.sign(x,9.13,.59,3.45,1.11,"259",iron,limestone);
    }
    if(k>1){
      p.box(x,.12,.39,dx-3.49,15.22,.44,0x55595a);
      for(let j=0;j<12;j++)p.box(x,.31+j*1.22,.604,dx-3.98,1.14,.22,0x888480);
      p.box(x,15.23,.79,dx-3,.67,1.36,concrete);
    }
  }
  cornice(f,p,concrete,.73);
  return true;
}

const sites={6524:microfilm,7267:designOffice,6569:utility};
export function workshop(f,p,study){
  return sites[f.row]?.(f,p,study)??false;
}
