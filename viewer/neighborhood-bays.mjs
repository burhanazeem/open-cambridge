// A three-sided oriel sits above the sidewalk. Each face has its own
// glass plane and reflection normal. The cap and underside connect to the
// same two ends on the wall, even where the parcel edge runs diagonally.
import { pivot } from "./neighborhood-joinery.mjs";

export function oriel(f,p,x,bottom,w,depth,height,count,paint,trim,finish,frontPanes=2) {
  if(w<6.1||height/count<6||depth<.8)return;
  const flare=Math.min(depth*1.05,w*.309);
  const path=[[x-w/2,.014],[x-w/2+flare,depth],[x+w/2-flare,depth],[x+w/2,.014]];
  for(const y of [bottom,bottom+height])p.form(path.map(([a,d])=>[a,y,d]),0,paint,"plan");
  const pitch=height/count;
  for(let j=1;j<path.length;j++){
    const [a,d]=path[j-1],[b,e]=path[j];
    const span=Math.hypot(b-a,e-d);
    const r=pivot(p,(a+b)*.5,(d+e)*.5,-Math.atan2(e-d,b-a));
    r.box(0,bottom,-.089,span+.08,height,.238,paint);
    for(let l=0;l<count;l++) {
      const panes=j===2?frontPanes:1, step=(span-.6)/panes;
      const y=bottom+l*pitch,base=y+.211*pitch,h=pitch*.623;
      for(let i=0;i<panes;i++){
        const cx=(i+.5-panes/2)*step;
        r.glass(cx,base,.097,step-.285,h,0);
        if(!f.fine)continue;
        r.box(cx,base+.489*h,.192,step-.21,.133,.26,trim);
        for(const s of [-1,1])r.box(cx+s*(step*.5-.13),base,.15,.156,h,.188,trim);
        r.box(cx,y+.514,.124,step-.22,pitch*.21-.887,.139,finish);
        r.box(cx,y+.646,.194,step-.44,pitch*.21-1.134,.068,paint);
      }
      r.box(0,base-.19,.144,span+.19,.26,.436,trim);
      r.box(0,y+pitch-.35,.139,span+.11,.32,.495,finish);
      if(f.fine){
        r.box(0,y+pitch-.69,.164,span+.1,.15,.374,finish);
        r.box(0,base+h-.034,.135,span,.172,.34,trim);
      }
    }
    for(const s of [-1,1])r.box(s*span*.487,bottom,.1,.196,height,.251,finish);
    for(const y of [bottom,bottom+height-.12])r.box(0,y-.107,.218,span+.32,.26,.594,finish);
    if(f.fine)r.box(0,bottom-.27,.104,span+.07,.19,.283,trim);
  }
}

export function brackets(f,p,x,y,w,count,paint,depth=.84){
  if(!f.fine)return;
  for(let k=0;k<count;k++){
    const a=count===1?x:x+w*(k/(count-1)-.5),q=pivot(p,a,0,-Math.PI/2);
    for(const s of [-1,1]){
      q.form([[0,y-1.31],[.24*depth,y-1.22],[.42*depth,y-.64],[.94*depth,y-.29],[depth,y],[0,y]],s*.16,paint);
    }
    p.box(a,y-.31,.49*depth,.33,.349,depth,paint);
    p.box(a,y-1.27,.14,.349,1.18,.32,paint);
    p.box(a,y-1.4,.21,.416,.24,.433,paint);
  }
}
