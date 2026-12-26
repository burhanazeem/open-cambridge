// The low Prospect wall already includes the depth of the green hood.
// Place a new rake over its roof, with an ornamental frieze on the
// recessed parapet behind. The entrance is on the parking court.
import { onGround } from "./neighborhood-joinery.mjs";
import { doorway } from "./neighborhood-market.mjs";
import { cornice } from "./district-frontage.mjs";

const black=0x242526, cream=0xded6c8, fern=0x10534c, gray=0xaaa698;
function rack(p,stock){
  const l=4.35;
  for(const x of [-1.99,1.99])for(const z of [-.86,.86])p.column(x,-.21,z,.144,4.78,black);
  for(let k=0;k<3;k++){
    const y=.37+k*1.22;
    p.box(0,y,0,l,.17,1.92,0x443c35);
    p.box(0,y+.17,.85,l,.33,.21,0x996a41);
    p.box(0,y+.21,.96,.84,.24,.058,cream);
    for(let i=0;i<7;i++){
      const a=-1.83+i*.61;
      const top=y+.27+(i%3)*.061;
      p.column(a,top,.43,.579,.411,stock[k]);
      p.column(a+.033,top+.39,.4,.48,.126,stock[k]);
      p.column(a,top+.5,.41,.092,.13,0x49622f);
    }
  }
  p.box(0,4.27,0,l,.15,1.96,black);
}

function entry(f,p){
  const {w,h}=f,x=w/2;
  p.box(x,.034,.052,w,h,.127,black);
  onGround(f,p,x,0,q=>{
    doorway(f,q,0,7.16,8.83,black,cream,3,.147);
    for(const side of [-1,1]){
      for(let j=0;j<2;j++){
        const a=side*(6.11+j*4.89);
        q.glass(a,.51,.139,4.62,8.53,2,.147);
      }
      q.column(side*7.98,-.26,2.19,.44,4.19,0xf7ba2c);
      q.column(side*7.98,3.3,2.19,.455,.2,0xf9edbd);
    }
  });
  p.form([[.06,h-.26],[w-.06,h-.26],[x,h+4.52]],2.58,fern);
  for(const s of [.06,w-.06]){
    p.form([[s,h-.26,2.58],[x,h+4.52,2.58],[x,h+4.71,-7],[s,h-.14,-7]],0,fern,"plan");
  }
  p.box(x,h-1.17,2.48,w,.93,.214,fern);
  p.box(x,h-1.22,2.52,w,.16,.31,0x183934);
  p.sign(x,h+.13,2.62,12.21,1.64,"WHOLE FOODS",null,0xffffef);
  p.sign(x,h-1.04,2.63,7.55,1.05,"M A R K E T",cream,0x24312d);
  p.apron([[0,0],[w,0],[w,3.41],[0,3.41]],0xd6cdbd);
  if(f.dist<(f.mobile?100:174)){
    onGround(f,p,2.63,1.38,q=>rack(q,[0xf28e2e,0xb33d2a,0x7b973d]));
    onGround(f,p,w-2.69,1.38,q=>rack(q,[0x88a142,0xeeba2f,0xab445c]));
  }
}
function avenue(f,p){
  const {w,h}=f,x=w/2;
  p.box(x,0,.031,w,h,.087,black);
  onGround(f,p,x,0,q=>{
    const pitch=w/9;
    for(let i=-4;i<=4;i++){
      q.glass(i*pitch,1.73,.116,pitch-.23,7.38,2,.108);
      q.box(i*pitch,.11,.173,pitch-.07,1.62,.336,black);
      if(f.fine)q.box(i*pitch,9.09,.266,pitch,.21,.48,black);
    }
  });
  // Hood, three courses of buff tile and the repeated reliefs.
  p.form([[0,10.08,2.32],[w,10.08,2.32],[w,15.85,-5.96],[0,15.85,-5.96]],0,fern,"plan");
  p.box(x,9.03,2.23,w,1.084,.209,fern);
  p.box(x,8.98,1.072,w,.14,2.41,0x183632);
  p.box(x,11.34,-5.95,w,5.64,.38,0xb78547);
  p.box(x,16.53,-5.89,w,4.26,.49,cream);
  for(const end of [0,w]){
    p.form([[end,10.08,2.32],[end,15.85,-5.96],[end,9.19,-5.96]],0,fern,"side");
    p.box(end===0?-2.1:w+2.1,11.51,-5.99,4.17,9.3,.75,cream);
  }
  p.box(x,20.5,-5.97,w+9.18,.412,1.06,0xd1c8b8);
  for(let i=0;i<12;i++){
    const a=2+4*i;
    p.box(a,16.51,-5.6,3.69,3.43,.17,gray);
    p.box(a,16.89,-5.44,3.21,3,.21,cream);
    if(f.fine){
      p.box(a,18.09,-5.27,1.24,1.24,.25,0xc4bdab,Math.PI/4);
      p.box(a,17.59,-5.13,.328,1.67,.18,cream);
      p.box(a,17.44,-5.12,1.26,.22,.29,cream);
    }
  }
}

export function grocery(f,p){
  if(f.row!==14841)return false;
  if(f.front)avenue(f,p);
  else if(f.bearing>204&&f.bearing<212 && f.w>25 && f.w<29)entry(f,p);
  else if(f.h<12 && f.w<10){
    f.tone=black;f.kind="metal";
    p.box(f.w/2,f.h-1.43,.12,f.w,1.43,.49,fern);
  }else if(f.w<5){
    f.kind="stone";f.tone=cream;
    for(let i=0;i<3;i++)p.box(f.w*(i+.5)/3,.05,.119,f.w*.28,f.h-.26,.37,cream);
  }else {
    const {w,h}=f;
    cornice(f,p,0x6b5045,.76);
    p.box(w/2,h-4.11,.134,w,.48,.496,0x804838);
    if(w>90)for(let j=0;j<7;j++){
      const x=(j+.5)*w/7;
      p.glass(x,6.63,.18,5.94,4.41,1);
      p.box(x,6.37,.16,6.4,.31,.54,gray);
      if(f.fine)p.box(x,6.61,.191,.167,4.57,.16,black);
    }
  }
  return true;
}
