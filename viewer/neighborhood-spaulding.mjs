// Payette's 1980s L. Use the hypotenuse of the turn as a real tower,
// the short one-storey return as the door and the long run as an arcade.
import { archTrim,arched } from "./district-stonework.mjs";
import { cornice,sash } from "./district-frontage.mjs";
import { doorway } from "./neighborhood-market.mjs";
import { planter,pivot } from "./neighborhood-joinery.mjs";
import { millWindow } from "./neighborhood-workshop.mjs";

const honey=0xb8875e, pale=0xe1d1b3, buff=0xbda98d, bronze=0x594339,
      oxide=0x9e643f, iron=0x303333, coal=0x242325,blue=0x25616b;

function arcade(f,p,n,entrance=false){
  const pitch=f.w/n, r=pitch*.447, spring=9.46;
  p.box(f.w/2,13.48,.1,f.w,.46,.53,pale);
  for(let j=0;j<n;j++){
    const x=pitch*(j+.5);
    arched(p,x,spring,.103,r,3.42,.14,0x443127);
    archTrim(p,x,spring,.174,r,3.42,.46,oxide);
    archTrim(p,x,spring,.254,r,3.42,.234,pale);
    for(let i=0;i<=(j===n-1?1:0);i++){
      const a=x+(i-.5)*pitch;
      p.box(a,.03,.212,pitch*.079,spring,.866,buff);
      p.box(a,.07,.388,pitch*.098,1.02,1.17,pale);
      p.box(a,spring-.4,.42,pitch*.11,.611,1.262,pale);
      if(f.fine){
        p.box(a,spring-.74,.32,pitch*.103,.35,1.026,bronze);
        p.box(a,1.12,.639,pitch*.051,spring-1.83,.245,pale);
      }
    }
    if(entrance){
      doorway(f,pivot(p,x,.17,0,.94),0,8.29,8.44,bronze,pale,1);
      p.sign(x,14.75,.286,pitch-1.86,1.44,"SPAULDING",blue,pale);
      p.apron([[.21,.04],[pitch-.19,.04],[pitch-.19,5.4],[.21,5.4]],0xe0dccc);
    }else{
      millWindow(f,pivot(p,0,.101,0),x,2.41,r*1.66,6.92,3,bronze,buff,1);
      p.box(x,1.23,.216,r*1.98,.82,.917,buff);
    }
  }
}

// Inset twin louvers under one limestone arch at the top of each face.
function lantern(f,p){
  const {w,h}=f, x=w/2, spring=h-5.88, low=h-15.58;
  p.box(x,spring,-.072,w,5.88,.203,buff);
  arched(p,x,spring,.063,w*.389,3.79,low,bronze);
  archTrim(p,x,spring,.148,w*.389,3.79,.65,pale);
  for(const sign of [-1,1]){
    const a=x+sign*w*.194, r=w*.164;
    arched(p,a,spring,.117,r,1.86,low,coal);
    archTrim(p,a,spring,.177,r,1.86,.335,pale);
    if(f.fine)for(let i=0;i<15;i++)
      p.box(a,low+.32+.63*i,.174,r*1.92,.22,.176,0x404446);
  }
  p.box(x,low,.202,.854,spring-low,.546,honey);
  p.box(x,low-.361,.194,w*.791,.36,.821,bronze);
  p.box(x,h-.318,.145,w,.346,.537,pale);
}

function addition(f,p) {
  const {w,h,X,Y,bearing:b,base}=f;
  if(Y>-976||X>1479)return false;
  f.tone=honey;
  if(base){
    if(Math.abs(b-55)<3&&h>54)lantern(f,p);
    if(w>8&&w<27&&base>18&&base<21) {
      for(let i=0;i<3;i++)millWindow(f,p,w*.5,1.23+i*12.9,w*.67,6.72,Math.ceil(w/4.65),bronze,buff);
    }
    return true;
  }
  if(w<6)return true;
  if(h>74&&h<78){
    arcade(f,p,1);
    lantern(f,p);
    for(let i=0;i<3;i++)sash(f,p,w/2,19.74+i*12.81,5.27,5.64,bronze,oxide,1,2);
    return true;
  }
  if(h<21){
    if(Math.abs(b-143)<4&&w>15)arcade(f,p,1,true);
    else if(w>9)arcade(f,p,1);
    p.box(w/2,h-.83,.245,w,.79,.652,buff);
    return true;
  }
  if(h<54||h>61)return false;
  const west=w>60&&b>180&&b<200&&!f.front;
  if(f.front){
    arcade(f,p,8);
    // Retaining wall 5991 encloses the middle two arches. Place a walk
    // either side and carry it across in front of the low garden wall.
    p.apron([[0,0],[48.36,0],[48.36,9],[6,9],[6,24],[0,28]]);
    p.apron([[75.15,0],[w,0],[w,9],[75.15,9]]);
    p.apron([[6,13.8],[78.1,13.8],[78.1,8.93],[84,8.93],[84,19.9],[6,19.9]]);
  }
  else{
    p.box(w*.5,.01,.027,w,1.81,.137,oxide);
    for(let j=0;j<2;j++)p.box(w/2,11.89+4.85*j,.18,w,j?.233:.548,.434,pale);
    if(west){
      const x=w*.51;
      p.apron([[x-5,0],[x+5,0],[x+5,29],[x-5,29]]);
      doorway(f,pivot(p,0,0,0,1),x,7.68,8.98,bronze,buff);
      p.box(x,10.03,1.41,11.56,.68,3.21,buff);
    }
  }
  const n=west?2:Math.max(1,Math.round(w/13.94));
  for(let j=0;j<n;j++){
    const x=west?(j?.822:.49)*w:w*(j+.5)/n;
    const width=Math.min(w/n*.681,west&&!j?7.86:5.66);
    for(let k=0;k<3;k++){
      const y=19.77+k*12.81;
      sash(f,p,x,y,width,7.14,bronze,oxide,1,width>7?3:2);
      if(f.fine)p.box(x,y+7.58,.138,width+.63,.684,.353,0x996143);
    }
  }
  p.box(w/2,h-1.71,.184,w,.804,.58,oxide);
  cornice(f,p,buff);
  return true;
}

// Street-side pavilion and the east range behind it. Keep the tower
// openings aligned even where the survey splits out the lower wings.
function eastRange(f,p) {
  const {w,h,base}=f,high=h+base;
  if (base>79 || w<5.8)return true;
  if(high<27){
    if (h<17) return false;
    f.tone=0xb18c6b;
    if(w>20){
      p.box(w/2,.13,.025,w,3.14,.158,buff);
      p.box(w/2,12.44,.16,w,.398,.57,pale);
      const n=Math.max(1,Math.round(w/15.5));
      for(let j=0;j<n;j++){
        const a=(j+.5)*w/n;
        millWindow(f,p,a,4.28,w/n*.674,6.45,3,bronze,buff);
        p.box(a,14.85,.078,w/n*.706,3.9,.237,0xa0795a);
        if(f.fine){
          p.box(a,15.14,.21,w/n*.663,3.28,.134,0xbd9678);
          p.box(a,14.36,.287,w/n*.761,.46,.78,pale);
        }
      }
    }
    cornice(f,p,pale,1.3);
    return true;
  }
  if(h<45)return false;
  const n=Math.max(1,Math.round(w/9.86));
  f.tone=w>28?0xbf9468:0xb48060;
  for(let j=0;j<n;j++) {
    const a=w*(j+.5)/n;
    for(let i=0;i<8;i++){
      const y=4.15+9.89*i-base;
      if(y<.5 || y+4.91>h)continue;
      const w0=Math.min(w/n-.96,6.57);
      sash(f,p,a,y,w0,4.01,bronze,buff,0,2);
      if(f.fine && w0>4)p.box(a,y+3.82,.217,w0+.17,.18,.106,pale);
    }
  }
  p.box(w/2,h-5.45,.16,w,.341,.468,pale);
  cornice(f,p,buff);
  return true;
}

// Two-storey corner block with a separate one-storey entrance facing
// the parking court. Do not put front doors on the corner chamfers.
function clinic(f,p){
  const {w,h,bearing:b}=f, trim=0x4c4240;
  const door=b>143&&b<151&&h<20;
  if (door){
    f.tone=0x955c48;
    const a=w*.5;
    doorway(f,p,a,7.81,9.35,trim,pale,1);
    for(const s of [-1,1]){
      millWindow(f,p,a+s*6.98,1.54,5.44,7.63,2,trim,buff);
      p.box(a+s*9.72,.01,.217,.966,9.87,.713,buff);
    }
    p.box(a,9.74,1.63,w,2.77,3.58,0x484441);
    p.box(a,12.36,1.76,w+.35,.223,3.95,buff);
    p.sign(a,10.14,3.462,6.98,1.82,"1595",null,pale);
    p.apron([[.13,0],[w-.13,0],[w-.13,3.71],[8.3,3.87],[.13,8.77]]);
    return true;
  }
  if (h>34 || w<7.42) return false;
  const width=w>40?w-3.45:w*.53;
  const x=w/2,n=Math.max(1,Math.round(width/5.48));
  const short=w<22;
  f.tone=short?0x665951:0x998079;
  if(h>23){
    for(let k=0;k<2;k++){
      const y=3.69+13.79*k;
      p.box(x,y-.117,.077,width+.23,5.26,.167,0x6d3632);
      for(let j=0;j<n;j++){
        const a=x+width*((j+.5)/n-.5);
        p.glass(a,y+.098,.201,width/n-.247,4.68,1);
        if(f.fine)p.box(a,y+.124,.25,.144,4.7,.213,0x6e4542);
      }
      p.box(x,y-.368,.176,width+.34,.311,.551,bronze);
    }
    if(!short){
      p.box(x,.02,.036,width,3.24,.19,0xc0bdb7);
      const cols=Math.round(width/19.45);
      for(let j=0;j<=cols;j++)p.box(x+width*(j/cols-.5),0,.345,.846,9.23,.942,0x817b76);
    }
    if(b>231&&b<238){
      p.box(x,12.37,.391,w,10.77,.863,0x574945);
      p.sign(x,18.24,.857,w-.78,1.43,"Harvard Vanguard",null,pale);
      p.sign(x,16.68,.857,w-2.34,1.41,"Medical Associates",null,pale);
    }
  }
  cornice(f,p,trim,.96);
  return true;
}

function florist(f,p){
  const {w,h,bearing:b}=f;
  if(f.front){
    const brown=0x483c38,awning=0xa49b8b;
    doorway(f,p,14.16,3.44,8.06,brown,pale);
    doorway(f,p,20.44,3.34,8.06,brown,pale);
    millWindow(f,p,7.51,1.67,8.58,6.38,2,brown,buff,3);
    millWindow(f,p,27.82,2.89,6.88,5.07,2,brown,buff,3);
    // A continuous folded, raked upper fascia shared by both shops.
    p.form([[0,8.06,2.62],[w,8.06,2.62],[w,h+.281],[0,h+.281]],.18,awning);
    p.box(w/2,8.02,1.31,w,.32,2.95,0x766656);
    p.box(w/2,h+.13,.38,w,.17,.85,0xc3b5a2);
    for(const a of [.01,w-.01])
      p.form([[a,8.06,2.64],[a,8.06],[a,h+.287]],.18,awning,"side");
    p.sign(10.07,8.79,2.591,11.22,2.22,"Coady Florist",0x9cc5dc,0x345679);
    p.sign(27.73,8.58,2.646,6.39,.96,"CLEANERS",0xc1d75c,iron);
    p.sign(27.73,9.51,2.642,6.39,.93,"MID CAMBRIDGE",0xc1d75c,iron);
    if(f.fine){
      for(let i=1;i<32;i++){
        const x=i*w/32;
        p.form([[x,8.06,2.62],[x+.073,8.06,2.62],[x+.073,h+.281],[x,h+.281]],.225,0x6e665c);
      }
      p.box(10.07,8.74,2.282,11.31,2.33,.569,0x86a6b9);
      p.box(27.73,8.49,2.31,6.45,2.02,.586,0x626851);
      const colors=[0xf4c1cf,0xffefce,0xb73756,0xf5a737,0xc35f74];
      for(let i=0;i<5;i++){
        const x=4.33+i*1.63, y=(f.rise?.(x,1.79)??0)+.39;
        p.box(x,y,1.73,1.65,.19,1.79,brown);
        for(let j=0;j<2;j++)planter(p,x,y+.18+j*1.96,1.83,1.15,0x455751,colors[(i+j)%5]);
        p.box(x,y+1.93,1.76,1.65,.15,1.72,brown);
        if(i===0||i===4)for(const z of [1.19,2.46])p.box(x,y,z,.114,2.04,.113,iron);
      }
    }
    return true;
  }
  cornice(f,p,0x605d57);
  if(b>290&&b<310)for(const a of [7.84,17.72])millWindow(f,p,a,3.2,6.78,5.96,3,0x395448,buff,3);
  if(b>119&&b<124){
    p.box(w-13.37,4.11,.174,18.37,4.31,.368,0xe2dbbf);
    p.sign(w-13.37,4.97,.391,16.22,2.58,"Coady Florist",null,0x243a2c);
  }
  return true;
}

export function spaulding(f,p) {
  switch (f.row) {
    case 8257:return addition(f,p);
    case 16768:return eastRange(f,p);
    case 7925:return clinic(f,p);
    case 7624:return florist(f,p);
    default:return false;
  }
}
