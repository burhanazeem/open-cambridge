// 114 Inman. Approximation of Khalsa A-302/304, with the roof short of
// the returns on the adjacent house. There is no source mesh here.
import { pivot,planter } from "./neighborhood-joinery.mjs";
import { sash } from "./district-frontage.mjs";
import { arched,archTrim,rail } from "./district-stonework.mjs";
import { doorway } from "./neighborhood-market.mjs";

const siding=0xe6e4d8, trim=0xfaf5e8, slate=0x514f4d, ink=0x343b41;
function rakes(p,w,y,peak,tone){
  for(const [x,y0,length] of [[0,y,w/2],[w,y,-w/2]]){
    rail(p,x,y0,x+length,peak,.26,.68,1.36,tone);
    rail(p,x,y0-.53,x+length,peak-.53,.29,.174,1.1,tone);
    p.box(x+Math.sign(length)*1.7,y0-.46,.31,4.39,.59,1.39,tone);
  }
}

function shed(f,p){
  const span=32.2, low=18.93, high=28.77, top=31.47, deep=16.53;
  const run=pivot(p,21,-3.26,0);
  // Side wall of a wide recessed shed dormer with triangular cheeks.
  run.box(span*.5,low,-.24,span,high-low,.52,siding);
  for(const x of [0,span]){
    run.form([[x,low],[x,high],[x,top,-deep]],0,siding,"side");
    run.box(x,low,.11,.338,high-low,.31,trim);
  }
  run.form([[-.43,high,.77],[span+.43,high,.77],[span+.43,top,-deep],[-.43,top,-deep]],0,slate,"plan");
  run.box(span*.5,high-.431,.21,span+.91,.47,1.16,trim);
  for (const a of [.147,.5,.84])sash(f,run,a*span,21.38,4.88,5.66,trim,trim,0,2);
}
function spire(p,x,y,top){
  const base=-6.25;
  p.box(x,y-2.73,base,4.39,7.45,4.39,trim);
  p.box(x,y+4.18,base,4.96,.54,4.96,0xd3cbbb);
  p.box(x,y+4.72,base,5.41,.36,5.41,trim);
  for(let i=0;i<8;i++){
    const point=(r,a,b)=>[x+r*Math.cos(a*Math.PI/4),b,base+r*Math.sin(a*Math.PI/4)];
    p.form([point(3.85,i,y+5.1),point(3.85,i+1,y+5.1),point(1.15,i+1,y+6.22),point(1.15,i,y+6.22)],0,trim,"plan");
    p.form([point(1.17,i,y+6.2),point(1.17,i+1,y+6.2),[x,top-1.67,base]],0,siding,"plan");
  }
  p.column(x,top-2.33,base,.18,2.33,0x6d6657);
  p.column(x,top-1.21,base,.62,.67,0xbca572);
}

function roof(f,p,top) {
  const {w,h}=f,c=w/2,peak=31.53,len=73.28;
  for(const d of [0,-len]){
    const end=pivot(p,d?w:0,d,d?Math.PI:0);
    end.form([[0,h-.03],[c,peak],[w,h-.03]],.01,siding);
    rakes(end,w,h,peak,trim);
  }
  for(const x of [-.39,w+.39]){
    p.form([[x,h-.31,.76],[c,peak+.21,.76],[c,peak+.21,-len-.69],[x,h-.31,-len-.69]],0,slate,"plan");
    p.box(x,h-.65,-len/2,.39,.51,len+.93,trim);
  }
  p.box(c,peak-.134,-len/2,.68,.38,len+1.3,0x414043);
  spire(p,c,peak,top);
}

export function formerChapel(f,p,study){
  const {w,h,front,bearing}=f;
  for (const x of [.18,w-.18])p.box(x,.32,.088,.367,h-.43,.25,trim);
  p.box(w/2,.12,.138,w,.48,.38,0xc8c4b4);
  if (front) {
    roof(f,p,study.peak);
    const x=w/2;
    // Two separate lights with a broad central stile. The lower panes
    // belong to the wall, the upper fanlights occupy the new gable.
    arched(p,x,22.84,.162,3.9,3.43,17.378,ink);
    archTrim(p,x,22.84,.248,3.93,3.5,.57,trim);
    for (const s of [-1,1]){
      const a=x+s*1.99;
      p.glass(a,17.68,.213,3.38,4.81,0);
      p.box(x+s*4.121,17.13,.281,.496,5.85,.487,trim);
      const side=x+s*12.21;
      sash(f,p,side,9.93,3.17,5.76,trim,trim,0);
      sash(f,p,side,.74,3.25,3.26,trim,trim,0);
      if(f.fine){
        p.box(a,17.71,.295,.114,8.12,.14,trim);
        p.box(a,24,.317,3.12,.12,.162,trim);
        p.box(a,20.14,.317,3.52,.117,.168,trim);
      }
    }
    p.box(x,17.12,.24,8.92,.42,.64,trim);
    p.box(x,17.12,.28,.49,9.48,.52,trim);
    p.box(x,22.53,.29,8.01,.498,.49,trim);
    doorway(f,p,x,5.84,7.66,ink,trim,0);
    for(const s of [-1,1]){
      p.box(x+s*4.13,.1,.39,.833,8.58,1.013,trim);
      p.box(x+s*4.13,.142,.53,1.13,1.37,1.16,0xd3cdc2);
      rail(p,x,10.49,x+s*5,9.12,.66,.42,1.47,trim);
      if(f.fine)planter(p,x+s*5.79,.23,1.74,1.66,0x797064,0xd2b678);
    }
    p.box(x,7.84,.346,8.44,1.29,.71,trim);
    p.form([[x-5,9.08],[x,10.43],[x+5,9.08]],.37,siding);
    p.apron([[x-4.9,0],[x+4.9,0],[x+4.9,11],[x-4.9,11]],0xe3dcd4);
    return true;
  }
  const n=Math.max(1,Math.round(w/12.66));
  for(let i=0;i<n;i++){
    const x=(i+.5)*w/n;
    sash(f,p,x,9.85,Math.min(w-1.57,4.39),5.41,trim,trim,0,2);
    if(w>16&&(i===0||i===n-1)&&bearing<260)doorway(f,p,x,3.72,7.62,ink,trim,0);
    else sash(f,p,x,1.43,Math.min(w-1.57,3.54),4.78,trim,trim,0);
  }
  if (Math.abs(bearing-207)<2||Math.abs(bearing-27)<2) {
    // Both long sides abut one pitched roof. Draw its dormer just once
    // per side, on the longest face of each.
    if(w>50) shed(f,pivot(p,w<60?-19:0,0,0));
  }
  return true;
}
