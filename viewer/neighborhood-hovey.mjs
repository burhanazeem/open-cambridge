// Station 10, from the two Cambridge Fire Department photos of June 2024.
// Only the parked cabs near the thresholds are visible. Leave the opposite
// wall and navigation footprint intact, and keep both cabs on the apron.
import { doorway } from "./neighborhood-market.mjs";
import { pivot } from "./neighborhood-joinery.mjs";
import { rail, disk } from "./district-stonework.mjs";

const scarlet=0xc13526, crimson=0xa52218, cab=0xc42414, chalk=0xe3dac9,
 steel=0x868b88, black=0x1c1e21, silver=0xc5c5b9, white=0xf7f2e5,
 rubber=0x1c1a18, gold=0xf9b965;

function engine(f,p,ladder) {
  const near=f.fine&&f.dist<137;
  const lip=ladder?4.05:3.48, edge=lip+.25;
  const w=8.19;
  for(const s of [-1,1]){
    p.box(3.26*s,.146,1.83,1.15,3.27,2.94,rubber);
    p.box(3.27*s,1.38,lip,.97,1.28,.793,rubber);
  }
  p.box(0,1.39,lip/2,w,6.26,lip,cab);
  p.box(0,7.62,lip/2,8.02,1.19,lip-.11,ladder?white:cab);
  p.box(0,8.77,lip/2,w+.17,.22,lip+.19,silver);
  p.box(0,4.74,lip+.04,w-.11,2.93,.239,black);
  p.box(0,3.48,edge,w+.06,.35,.109,white);
  p.box(0,.818,edge,w+.39,.96,1.29,steel);
  p.box(0,1.54,edge+.284,w+.49,.214,.86,silver);
  p.box(0,1.96,edge,3.73,1.28,.295,silver);
  p.box(0,2.037,edge+.145,3.42,1.17,.143,black);
  if(near){
    for(let i=-7;i<=7;i++)p.box(i*.22,2.07,edge+.233,.047,1.14,.06,steel);
    p.sign(0,1.005,edge+.669,1.74,.48,ladder?"LADDER 1":"ENGINE 1",crimson,white);
    p.sign(0,3.965,edge+.05,4.55,.621,"CAMBRIDGE",null,white);
    p.box(0,6.35,.413,1.17,.89,.452,rubber);
    for(const d of [-1,1]){
      p.box(d*.551,2.15,edge+.27,.64,.67,.32,crimson);
      p.box(d*1.55,.796,edge+.717,.27,.29,.167,black);
    }
  }
  for(const s of [-1,1]){
    const a=1.967*s;
    p.glass(a,4.92,edge,3.636,2.53,4,.103);
    p.box(3.08*s,2.013,edge+.094,1.826,1.16,.283,silver);
    p.box(3.32*s,2.892,edge+.265,.762,.34,.128,crimson);
    for(const delta of [-.35,.35]){
      const x=3.016*s+delta;
      if(near)disk(p,x,2.469,edge+.251,.329,black,10);
      disk(p,x,2.469,edge+.271,.26,0xffecbd,12);
    }
    p.box(3.01*s,8.953,lip-.89,1.38,.462,.64,crimson);
    p.box(2.19*s,8.961,lip-.89,.34,.459,.633,white);
    if (!near) continue;
    rail(p,a-1,5.054,a+1.34,5.632,edge+.094,.094,.13,black);
    rail(p,a+.11,5.352,a+.57,4.75,edge+.112,.083,.121,black);
    p.box(4.31*s,6.89,lip-.932,1.023,.085,.093,steel);
    p.box(4.72*s,5.71,lip-.934,.384,1.24,.259,black);
    p.box(4.72*s,5.81,lip-.783,.29,.986,.081,steel);
    p.box(3.83*s,7.96,lip-.048,.307,.153,.172,gold);
    if(ladder){
      p.box(s*.888,9.02,1.49,.212,1.08,2.83,steel);
      p.box(s*.868,9.848,1.49,.38,.287,3.11,silver);
    }
  }
  if(ladder)p.box(0,9.103,1.624,1.71,.726,2.65,0x575a5a);
}

function bay(f,p,x,w,i){
  const entry=pivot(p,x,0,0);
  const width=w-4.59, reveal=width/2;
  entry.box(0,.073,.154,width,16.18,.39,0x19191c);
  entry.box(0,14.69,.392,width+.63,1.93,.739,chalk);
  entry.box(0,14.31,.505,width,.45,.828,crimson);
  const title=["CAMBRIDGE","FIRE","DEPARTMENT","STATION 10"][i];
  entry.sign(0,14.91,.78,title.length<5?4.02:9.47,1.13,title,null,0x672f20);
  entry.box(0,16.64,.47,1.12,.68,.726,black);
  entry.box(0,16.663,.88,.92,.354,.18,0xece3c5);
  for(const s of [-1,1]){
    entry.box(s*reveal,.08,.367,.524,14.34,.71,silver);
    entry.box(s*(reveal+.46),.14,.34,.423,14.6,.62,crimson);
    entry.box(s*(reveal+1.25),.132,.316,1.29,16.57,.59,chalk);
    entry.box(s*(reveal+1.3),8.82,.472,1.69,.576,.91,scarlet);
    entry.box(s*(reveal+1.26),.178,1.09,.372,2.89,.389,0xafa797);
  }
  if(f.fine){
    // Folded segments of the overhead apparatus doors.
    for(let k=0;k<5;k++){
      const a=k*.238;
      entry.box(0,13.886-.12*k,.168+.059*k,width-a,.093,.18,steel);
      for(const side of [-1,1])entry.box(side*(reveal-.12-.137*k),.17,.26-a*.1,.092,13.71-k*.26,.175,steel);
    }
    for(const k of [0,1,2])entry.box(0,12.71-.566*k,.42,2.61-k*.534,.092,.17,k===2?steel:white);
  }
  if(i<2 && f.dist<246)engine(f,pivot(p,x,0,0,(f.rise?.(x,2.88)??0)+.39),i===1);
}

export function hovey(f,p){
  if(f.row!==17963)return false;
  const {w,h,bearing:b,front}=f;
  const hall=f.X<1110&&f.Y<-930;
  if(front){
    // The tall bay spans the long part of the southern module only.
    // Use its 43-foot end wall for the return depth.
    p.box(w/2,h-.085,-21.38,w,19.54-h,42.83,scarlet);
    p.box(w/2,.04,.026,w,19.19,.123,chalk);
    p.box(w/2,14.38,.089,w,5.14,.316,scarlet);

    const dx=(w-.73)/4;
    for(let j=0;j<4;j++)bay(f,p,.365+dx*(j+.5),dx,j);
    p.box(w/2,19.02,.35,w+.41,.49,1.16,scarlet);
    // The measured inner edge of the Hovey sidewalk varies from
    // 23.4 to 24.7 feet away. Leave its curb and lamp pole intact.
    const pave=(a,b,color)=>p.apron([[a,.2],[b,.2],[b,23.53+b*.014],[a,23.53+a*.014]],color);
    for(let k=0;k<4;k++){
      const x=.365+dx*k;
      pave(x+.128,x+dx-.128,0xa39e96);
      if(k)pave(x-.128,x+.128,0xf6edce);
    }
  }else if(hall){
    f.tone=0xa82c21;
    for(let j=0;j<4;j++)p.box((j+.5)*w/4,.2,.186,.194,h-1,.37,0x95231c);
    p.box(w/2,h-.474,.23,w,.461,.651,chalk);
    if(w>25&&b>140&&b<250){
      doorway(f,p,w-7.38,4.37,8.44,scarlet);
      p.sign(w/2,8.29,.459,20.74,1.93,"CAMBRIDGE FIRE",null,chalk);
    }
  }else{
    const count=Math.max(1,Math.floor(w/10.22));
    for(let i=0;i<count;i++){
      const x=(i+.5)*w/count;
      if(i===0&&b>93&&b<110&&w>46)doorway(f,p,x,3.24,8.1,scarlet);
      else if(w>11.18){
        p.glass(x,4.27,.175,3.36,4.28,1);
        p.box(x,4.21,.225,3.55,.21,.391,steel);
        p.box(x,6.13,.217,3.44,.119,.212,black);
      }
    }
    p.box(w/2,h-.66,.361,w,.49,1.15,crimson);
    p.box(w/2,h-.22,.172,w,.25,.691,steel);
  }
  return true;
}
