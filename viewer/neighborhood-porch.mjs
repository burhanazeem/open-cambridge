// Painted sash, timber doorcases and real-depth stoops in a wall frame.
// Heights and widths are local feet. Distances to walks vary by building.
import { rail,archTrim,arched } from "./district-stonework.mjs";
import { pivot } from "./neighborhood-joinery.mjs";

export const chalk=0xf1e9d9,bone=0xdcd3bc,coal=0x343539,stone=0x9d9a91,
      iron=0x393731,black=0x282b2a,brick=0x854939;

export function doubleHung(f,p,x,y,w,h,trim=chalk,paint=coal,shutter,cap=trim) {
  if(w<1.4||h<2.16)return;
  p.box(x,y-.17,.043,w+.48,h+.46,.157,paint);
  p.glass(x,y,.166,w,h,0);
  p.box(x,y-.365,.195,w+.741,.328,.757,trim);
  p.box(x,y+h+.088,.178,w+.627,.318,.572,cap);
  for(const s of [-1,1]){
    const a=x+s*(w*.5+.113);
    p.box(a,y-.09,.19,.228,h+.176,.334,trim);
    if(shutter){
      const u=x+s*(w*.68+.408);
      p.box(u,y-.065,.139,w*.328,h+.189,.238,shutter);
      if(f.fine){
        for(let j=0;j<2;j++)p.box(u,y+.186+j*h*.467,.28,w*.267,h*.415,.073,0x202424);
        if(f.dist<83)for(let j=0;j<18;j++)
          p.box(u,y+.19+(h-.36)*j/17,.321,w*.265,.106,.09,shutter);
      }
    }
  }
  p.box(x,y+h*.49,.261,w,.141,.211,paint);
  if(!f.fine)return;
  if(w>2.41){
    p.box(x,y+h*.51,.265,.061,h*.483,.113,paint);
    p.box(x,y+h*.717,.26,w,.068,.122,paint);
  }
  p.box(x,y+h+.467,.23,w+.97,.16,.798,trim);
  p.box(x,y-.48,.164,w+.42,.178,.448,cap);
}

export function watertable(f,p,base=2.7,trim=bone,tint=brick) {
  p.box(f.w*.5,.06,.019,f.w,base-.06,.125,tint);
  p.box(f.w*.5,base-.1,.146,f.w,.296,.532,trim);
  for(const a of [.204,f.w-.204])p.box(a,base,.123,.37,Math.max(.1,f.h-base),.308,trim);
}

// Climb to the existing door. The last tread reaches the local site
// grade, even when the two ends of the building have different levels.
export function stoop(f,p,x,landing,width,depth,run,rails=true,tint=stone){
  const low=(f.rise?.(x,depth+run)??0)+.352;
  const delta=Math.max(.11,landing-low), n=Math.max(1,Math.round(delta/.579));
  const tread=run/n;
  const foot=Math.min(0,low-.21);
  if(landing<=foot)return;
  p.box(x,foot,depth*.5,width,landing-foot,depth,tint);
  p.box(x,landing-.214,depth*.5,width+.29,.23,depth+.223,bone);
  for(let j=0;j<n;j++){
    const rise=landing-delta*(j+1)/(n+1);
    const z=depth+(j+.5)*tread;
    p.box(x,foot-.014,z,width,Math.max(.03,rise-foot),tread+.021,tint);
    p.box(x,rise-.139,z+.042,width+.143,.157,tread+.091,bone);
  }
  if(!rails)return;
  const a=depth-.066, b=depth+run-.24;
  for(const s of [-1,1]){
    const u=x+s*(width/2-.166);
    const side=pivot(p,u,0,-Math.PI/2);
    rail(side,a,landing+2.96,b,low+3.06,0,.12,.131,iron);
    p.box(u,landing+2.904,(a+.19)*.5,.136,.129,a-.18,iron);
    const count=f.fine?2*n:n;
    for(let j=0;j<=count;j++){
      const v=j/count;
      p.box(u,landing-delta*v-.29,a+(b-a)*v,j%count?.071:.135,3.27,.094,iron);
    }
    p.box(u,landing,.28,.131,2.97,.127,iron);
  }
}

export function panelDoor(f,p,x,y,w,h,color,trim=chalk,room=0){
  p.box(x,y,.085,w+.44,h,.249,coal);
  p.box(x,y+.07,.236,w,h-.132,.197,color);
  p.glass(x,y+.458*h,.352,w*.733,h*.463,room);
  for(const s of [-1,1]){
    const a=x+s*(w/2+.19);
    p.box(a,y,.221,.337,h,.427,trim);
    if(!f.fine)continue;
    p.box(x+s*w*.206,y+.42,.353,w*.325,h*.295,.105,iron);
    p.box(x+s*w*.206,y+.541,.414,w*.275,h*.263,.046,color);
    p.box(x+s*w*.367,y+.453*h,.429,.093,h*.482,.184,trim);
  }
  p.box(x+.33*w,y+3.09,.547,.178,.264,.174,0xb28d57);
  p.box(x,y+h,.286,w+.88,.465,.664,trim);
  if(f.fine){
    p.box(x,y+h+.428,.345,w+1.26,.168,.931,trim);
    p.box(x,y+h*.462,.404,w*.774,.124,.217,trim);
    p.box(x,y+h*.684,.371,w*.732,.091,.13,color);
    p.box(x,y+h*.458,.389,.098,h*.456,.124,color);
  }
}

export function portico(f,p,x,options={}){
  const {height=3.21,width=8.5,depth=4.18,run=4.85,walk,
    trim=chalk,door=0x6b3731,panel=3.53,cap=0x655c55,round=false,
    top=9.6,peak=0,columns=true,railing=true,stairs=stone}=options;
  if(walk) {
    const w=width*.365;
    p.apron([[x-w,.021],[x+w,.021],[x+w,walk],[x-w,walk]],0xdac7b7);
  }
  stoop(f,p,x,height,width,depth,run,railing,stairs);
  panelDoor(f,p,x,height,panel,7.56,door,trim);
  const y=height+top;
  if(!columns)return;
  for(const s of [-1,1]){
    const a=x+s*(width*.5-.54);
    if(round)p.column(a,height,depth-.473,.621,top,trim);
    else p.box(a,height,depth-.473,.558,top,.566,trim);
    p.box(a,height,depth-.473,.842,.81,.83,bone);
    p.box(a,y-.93,depth-.473,.779,.855,.763,bone);
    p.box(a,y-.339,depth-.473,1.04,.352,.963,trim);
    if(f.fine){
      p.box(a,y-.971,depth-.473,.912,.164,.912,trim);
      p.box(a,height+.78,depth-.473,.888,.16,.911,trim);
    }
  }
  p.box(x,y,depth*.5,width+.47,.79,depth+.45,trim);
  p.box(x,y+.721,depth*.5,width+.91,.28,depth+.92,cap);
  if(peak){
    const e=width/2+.412;
    for(const z of [.29,depth+.27])
      p.form([[x-e,y+.86],[x,y+.86+peak],[x+e,y+.86]],z,trim);
    for(const s of [-1,1])
      rail(p,x,y+.99+peak,x+s*e,y+.99,depth*.5,.226,depth+.925,cap);
  }
}

export function archedPair(f,p,x,y,trim=chalk){
  for(const u of [x-1.27,x+1.27]){
    arched(p,u,y+4.79,.124,1.024,1.48,y,coal);
    archTrim(p,u,y+4.79,.263,1.024,1.48,.257,trim);
    p.glass(u,y,.165,2.02,4.79,0);
    for(const a of [u-1.12,u+1.12])p.box(a,y,.141,.241,4.92,.272,trim);
    p.box(u,y+2.39,.23,2.08,.132,.137,trim);
  }
  p.box(x,y-.44,.223,5.84,.417,.891,trim);
}
