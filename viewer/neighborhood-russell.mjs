// The two attached buildings at Russell Street both inherited a height
// of 83 feet in the 2D fallback. See the returns and photo at 2107 Mass Ave.
import { cornice, sash } from "./district-frontage.mjs";
import { archTrim, arched, rail } from "./district-stonework.mjs";
import { doorway } from "./neighborhood-market.mjs";
import { portico, doubleHung, watertable, bone, chalk, coal } from "./neighborhood-porch.mjs";
import { onGround } from "./neighborhood-joinery.mjs";

const ink=0x333433, bronze=0x595249, stone=0xb5aca0, white=0xe4dac4;

function pair(f,p,x){
  p.box(x,.014,.082,4.16,10.34,.249,ink);
  onGround(f,p,x,.279,q=>doorway(f,q,0,3.33,7.32,bronze,0xd6b77e,1,.197));
  for(const j of [-1,0,1])for(const y of [7.96,9.14])p.glass(x+j*1.219,y,.268,1.13,1.063,1,.59);
  for(const s of [-1,1])p.box(x+s*2.24,.06,.14,.559,10.56,.593,white);
  p.box(x,10.56,.297,5.74,1.19,.86,white);
  p.box(x,11.54,.251,1.91,2.05,.667,white);
  p.box(x,11.98,.613,1.31,1.21,.19,stone);
}
function returnRoof(p){
  // A raised portion starts about 31 feet behind the front wall.
  p.box(18.3,31.63,-45.13,30.62,9.43,28.41,0x96553e);
  p.box(18.3,40.83,-45.13,31.15,.716,29.04,0xa39381);
  for(const x of [5.27,31.31])p.box(x,31.69,-35.73,1.14,9.73,10.28,0x91513b);
}
function adjacent(f,p){
  const {w,h,front}=f,x=w/2;
  if(!front){
    if(w>32){
      p.box(x,h-1.09,.187,w,.61,.68,stone);
      const n=Math.floor(w/11);
      for(let j=0;j<n;j++)sash(f,p,(j+.5)*w/n,17.61,3.13,7.21,bronze,white,1);
    }
    return;
  }
  returnRoof(p);
  p.box(x,2.92,.138,w,.61,.396,stone);
  p.box(x,26.18,.113,w,1.13,.32,white);
  p.box(x,29.12,.293,w,.87,1.13,bronze);
  p.box(x,29.84,.331,w,.57,1.36,stone);
  for(const s of [-1,1]){
    const a=x+s*w*.376;
    pair(f,p,a);
    for(const u of [a-2.49*s,a+2.49*s]){
      p.box(u,14.71,.213,.23,11.48,.37,0x86412e);
    }
    p.box(x+s*9.56,3.18,.126,1.48,23.49,.46,0xa05c43);
    for(const y of [3.67,24.98,26.04])p.box(x+s*9.56,y,.221,2.29,1.23,.621,white);
  }
  for(const i of [-1,0,1]){
    const a=x+i*5.009;
    sash(f,p,a,4.12,2.57,5.86,white,white,1,2);
    p.box(a,10.46,.216,3.38,.817,.59,white);
    p.box(a,4.28,.168,.133,5.76,.259,white);
  }
  for(const j of [-2,-1,0,1,2]){
    const a=x+(Math.abs(j)===2?j*w*.188:j*5.12);
    sash(f,p,a,15.46,Math.abs(j)===2?2.58:3.56,9.41,white,white,1);
  }
  p.box(x,14.94,.197,15.92,.59,.537,white);
  p.apron([[0,0],[w,0],[w,1.56],[0,1.56]],0xbfae95);
}

function cornerRoof(p,w){
  // Ridge parallel with the avenue above the wide corner shop. Turn
  // through ninety degrees to follow the narrower row behind it.
  const eave=33.2,slate=0x544f47;
  const left=.17,right=w+3.25;
  const a=[left,eave,.13],b=[right,eave,.13],c=[right,eave,-20.75],d=[left,eave,-20.75];
  const r=[7.69,44.21,-10.37],s=[w-3.71,44.21,-10.37];
  for(const poly of [[a,b,s,r],[b,c,s],[c,d,r,s],[d,a,r]])p.form(poly,0,slate,"plan");
  for(const side of [-1,1]){
    const t=14.61+13.86*side;
    p.form([[t,eave,-17],[14.59,41.64,-17],[14.59,41.64,-94.62],[t,eave,-94.62]],0,slate,"plan");
  }
  for(const z of [-17.16,-94.58])p.form([[.77,eave],[28.33,eave],[14.59,41.64]],z,0xc7b7a0);
}
function corner(f,p){
  const {front,w,h,bearing}=f,x=w/2;
  const side=bearing>310&&bearing<324, commercial=front || side&&f.X < -3161;
  if(front)cornerRoof(p,w);
  if(!commercial){
    if(w<4.3)return;
    f.kind="wood";f.tone=0xd7ccaf;
    const n=w<6.4?1:Math.max(2,Math.round(w/9.22));
    for(let y=4.14;y<28;y+=10.16)for(let j=0;j<n;j++)doubleHung(f,p,w*(j+.5)/n,y,Math.min(2.96,w/n-.91),5.93,chalk,bronze);
    cornice(f,p,white,.976);
    return;
  }
  cornice(f,p,white,.951);
  const n=front?6:3;
  for(let j=0;j<n;j++){
    const a=(j+.5)*w/n;
    for(const y of [14.66,24.27])doubleHung(f,p,a,y,3.32,6.81,bronze,white);
    if(front&&j===4){
      onGround(f,p,a,0,q=>doorway(f,q,0,4.17,9.91,white,ink,3,.919));
    }else{
      p.glass(a,2.04,.125,w/n-.19,8.18,1,.39);
      p.box(a,.057,.123,w/n,2.02,.31,stone);
    }
    p.box(j*w/n,.18,.156,.238,10.17,.351,ink);
  }
  p.box(x,10.24,.297,w,1.47,.731,ink);
  if(front)p.sign(w*.749,10.33,.685,5.22,1.36,"2107",null,chalk);
}

function mass(f,p){
  const {w,h,bearing}=f;
  if(f.base){
    if(h>12 && w>9)sash(f,p,w/2,4.2,4.66,5.68,white,stone,0,2);
    return true;
  }
  p.box(w/2,h-.516,.269,w,.528,.69,0xb7b1a7);
  if(bearing>111&&bearing<131)return true;
  if(bearing>39 || bearing<19)return false;
  const n=Math.round(h/9.91),wide=w>40,span=wide?w*.71:w;
  for(let i=1;i<n;i++){
    const y=3.68+i*9.73;
    const count=wide?4:w<24?2:3;
    for(let j=0;j<count;j++){
      const a=span*(j+.5)/count, two=(j%2===1 || j===0&&w<24);
      const width=two?4.36:2.32;
      if(wide&&i<=3&&j===1)continue;
      p.glass(a,y,.136,width,5.36,0);
      for(const s of [-1,1])p.box(a+s*width/2,y,.125,.122,5.44,.218,white);
      p.box(a,y-.184,.162,width+.46,.231,.33,stone);
      if(f.fine){
        p.box(a,y+2.57,.163,width,.112,.122,white);
        p.box(a,y+5.33,.131,width+.344,.184,.261,white);
        if(two)p.box(a,y,.19,.162,5.41,.239,white);
      }
    }
  }
  if(wide){
    const a=span*.375;
    p.box(a,.02,.046,10.46,38.62,.133,0x513e36);
    for(let k=0;k<4;k++){
      const y=k*9.64;
      if(!k)onGround(f,p,a,0,q=>doorway(f,q,0,5.91,8.38,ink,white,1));
      else{
        p.glass(a,y+.58,.151,8.64,7.85,1);
        p.box(a,y+.11,.359,10.41,2.98,.76,0x724636);
        p.box(a,y+3.06,.397,10.45,.288,1.09,stone);
      }
    }
    p.sign(a+14,10.22,.26,4.22,1.64,"2060",null,white);
  }
  for(let j=0;j<(wide?2:1);j++){
    const a=wide?(j?26.44:4.32):w/2, len=wide?(j?11.42:7.43):w-3.37;
    p.glass(a,2.68,.171,len,5.72,1,.188);
    const count=Math.max(2,Math.round(len/3.58));
    p.box(a,2.44,.207,len+.31,.26,.476,stone);
    for(let k=0;k<=count;k++)p.box(a+len*(k/count-.5),2.6,.247,.17,5.89,.21,white);
  }
  return true;
}

export function russell(f,p){
  switch(f.row){
    case 16833:adjacent(f,p);return true;
    case 18176:corner(f,p);return true;
    case 12326:return mass(f,p);
    default:return false;
  }
}
