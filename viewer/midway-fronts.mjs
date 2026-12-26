// Illustrated finishes for existing December 2026 street studies only.
// The recorded business names select a window display, never a new tenant.
const cream=0xf0dfbb, brass=0xc39a57, iron=0x20282a, red=0xab3625, navy=0x213c73;
const colors=[
  [/PLOUGH|CANTAB|CELLAR/i,0x173a32,0xf2cc79],
  [/DANA HILL|DUMPLING|SINGH|HONG KONG/i,0x9e3025,0xffe2a3],
  [/MASS AVE DINER|Bartley/i,0x203554,0xfff1ce],
  [/Pammy|WAYPOINT|SAKANA/i,0xebe1ce,0x273a3a],
  [/Zinneken|JEWELER|TIBET|SEVEN STARS/i,0x4a3029,0xeac98b],
  [/TANJORE|PILL HARDWARE|TAVERN|ASMARA/i,0x782f27,0xffebc7],
  [/KUNG FU|DUNKIN|PIZZA/i,0xebe4d7,0xae3925],
];
export function shopColors(label){
  return colors.find(([match])=>match.test(label))?.slice(1);
}
export function windowScene(label,entry,seed){
  const style=/PLOUGH|CANTAB|CELLAR|SINGH|TAVERN|WAYPOINT|SAKANA|Pammy|DUMPLING|TANJORE|SUSHI|ASMARA|HONG KONG/i.test(label)?3
    :/DINER|COFFEE|Zinneken|TEA|dado|TATTE|Bartley/i.test(label)?2
    :/HARDWARE|JEWELER|DANA HILL/i.test(label)?0
    :/TIBET|ATTIC|MARKET|SEVEN STARS/i.test(label)?1:null;
  if(style===null)return [entry?3:2,seed];
  return [entry?7:6,(style+seed*.98)/4];
}
// Short courses form a rolled fabric canopy. The folds descend toward
// the street, with dark tie rods and a shallow hanging hem.
function canopy(box,x,y,w,c,stripe){
  const depth=2.48;
  for(let j=0;j<7;j++){
    const a=j/7;
    box(x,y-.14-1.33*a*a,.74+depth*a,w,.22+.29*a,.45,c);
  }
  box(x,y-1.65,2.99,w,.76,.14,c);
  if(stripe){
    const count=Math.floor(w/1.6);
    for(let i=0;i<count;i++)box(x+w*((i+.5)/count-.5),y-1.65,3.08,.36,.76,.055,stripe);
  }
  for(const s of [-1,1])box(x+s*(w/2-.26),y-1.54,1.81,.085,.1,2.36,iron);
}
export function fittings(f,pen,label,x,w,top,display,bg,fg,door){
  if(!f.fine||!label||w<8||display<7.8)return;
  const {box}=pen;
  const pub=/PLOUGH|CANTAB|CELLAR|TAVERN/i.test(label);
  const diner=/DINER|Bartley/i.test(label);
  const food=/SUSHI|TANJORE|WAYPOINT|SAKANA|SINGH|ASMARA|DUMPLING|Pammy/i.test(label);
  const book=/SEVEN STARS|PILL HARDWARE|JEWELER/i.test(label);
  const tea=/TEA|COFFEE|Zinneken|dado/i.test(label);
  const border=book||pub?brass:fg;
  for(const y of [display+.035,top-.19])box(x,y,.839,w-.12,.065,.105,border);
  // Fascia standoffs, paired downlights and narrow return moldings.
  for(const s of [-1,1]){
    const edge=x+s*(w/2-.28);
    box(edge,.54,.78,.145,display-.52,.21,bg);
    box(edge,display+.03,.82,.105,top-display-.17,.12,border);
    box(edge,.46,.79,.47,.59,.46,iron);
    if(w>=12){
      const at=x+s*w*.311;
      box(at,top-.08,1.35,.085,.13,1.68,iron);
      box(at,top-.42,2.11,.1,.43,.1,iron);
      box(at,top-.55,2.11,.59,.24,.48,iron);
      box(at,top-.61,2.11,.47,.072,.4,cream);
    }
  }
  if(display>9.45&&(diner||/Pammy|Zinneken|TANJORE|WAYPOINT|DUMPLING|PILL HARDWARE/i.test(label)))
    canopy(box,x,display,w-.33,diner?iron:/Pammy/i.test(label)?0x647368:bg,/Zinneken|Bartley|PILL/i.test(label)?cream:null);
  if(pub||food||tea||book){
    // Framed menu or notice in the window beside the door, not across it.
    const at=x+(door===0?1:-1)*(w*.5-1.44);
    box(at,3.02,.76,1.53,2.19,.098,book?iron:brass);
    box(at,3.13,.831,1.33,1.97,.053,pub?0x1b302a:cream);
    for(let i=0;i<8;i++)
      box(at,3.39+.189*i,.869,i%3===0?.62:.99,i===7?.084:.029,.028,pub?cream:iron);
  }
}
export function shopWindow(pen,label,x,w,top,bg){
  if(w<2.8||top<7.4)return;
  const {box}=pen;
  const pub=/PLOUGH|CANTAB|CELLAR|TAVERN/i.test(label);
  const diner=/DINER|Bartley/i.test(label);
  const bottles=/DANA HILL/.test(label);
  const books=/SEVEN STARS/.test(label);
  const jewelry=/JEWELER/.test(label);
  if(pub||diner){
    const height=pub?2.5:1.4;
    box(x,1.17,.68,w-.14,height,.14,pub?bg:0x912f22);
    box(x,1.34,.76,w-.59,height-.35,.07,pub?0x112b27:0xd9cbb0);
    box(x,1.51,.815,w-.92,height-.69,.061,pub?bg:0xaa3829);
    box(x,1.17+height,.78,w-.11,.115,.37,brass);
    if(pub)for(const t of [-1,0,1])box(x+t*w*.25,3.65,.6,.082,top-3.74,.13,bg);
  }
  if(bottles||books||jewelry){
    const count=Math.max(3,Math.floor((w-.48)/(jewelry?1.2:books?.54:.49)));
    const palette=[0x625135,0x405a42,0x642b26,0xb27842,0x333c47];
    for(let j=0;j<(jewelry?1:2);j++){
      const y=1.37+j*1.07;
      box(x,y,.67,w-.23,.11,.245,brass);
      for(let k=0;k<count;k++){
        const xx=x+((k+.5)/count-.5)*(w-.54),c=palette[(k*3+j)%5];
        if(jewelry){
          box(xx,y+.13,.69,.62,.74,.18,0xd8d4c9);
          for(const s of [-1,1])box(xx+s*.123,y+.35,.81,.055,.5,.05,brass,s*-.49);
        }else{
          const h=books?.72+.09*(k%3):.55;
          box(xx,y+.11,.68,books?.41:.25,h,.18,c);
          if(bottles)box(xx,y+.66,.68,.098,.27,.11,c);
          box(xx,y+.31,.789,books?.29:.21,books?.088:.21,.048,cream);
        }
      }
    }
  }
}

// The McDonough stores. See the Commission's 2023 awards slides 102 and
// 105–107. Use a high blade projecting from the parapet, readable both ways.
export function mcdonough(f,p){
  const {w,h,fine}=f,{box,sign}=p;
  if(w<55||h<13)return;
  const stone=0xd6cbb9,shadow=0x998b78;
  box(w/2,h-3.03,.75,w,3.04,.98,stone);
  for(const [y,d,c] of [[h-3.23,1.69,shadow],[h-3.02,1.86,cream],[h-2.73,1.64,stone],[h-.34,1.7,cream]]){
    box(w/2,y,.88,w,.22,d,c);
  }
  for(let j=0;j<=6;j++){
    const at=.72+j*(w-1.44)/6;
    if(j%2===0)box(at,.37,.8,.96,h-3.71,1.58,j<=2?navy:j<=4?iron:0x254134);
    box(at,h-2.52,1.24,1.11,2.12,.49,shadow);
    box(at,h-2.42,1.39,.87,1.91,.31,stone);
    if(j%2===0)continue;
    box(at,h-.47,1.04,6.22,.82,1.32,stone);
    for(const s of [-1,1])box(at+s*1.59,h+.49,1.01,3.29,.29,1.59,cream,-s*.182);
    if(fine)for(let k=0;k<16;k++){
      const a=k*Math.PI/8;
      box(at+1.01*Math.cos(a),h-1.33+.91*Math.sin(a),1.62,.29,.45,.34,k%2?cream:0xb6aa98,a+.28);
    }
  }
  const x=w*.607,y=h-6.9;
  for(const height of [y+.58,y+5.52])box(x,height,2.53,.24,.26,4.7,iron);
  // The outer border leans toward the street and curls around the foot.
  // Turn a local elevation through 90 degrees to build the sloping rail.
  box(x,y+.12,5.12,.69,10.73,1.96,cream);
  box(x,y+.23,5.12,.75,10.34,1.88,red);
  box(x,y+.18,6.71, .66,10.88,.56,cream,.148,Math.PI/2);
  box(x,y+.24,6.71,.54,10.73,.62,cream,.148,Math.PI/2);
  box(x,y+10.49,6.81,1.46,.48,.58,cream,.05,Math.PI/2);
  for(let k=0;k<7;k++){
    const a=(k+.5)*Math.PI/7;
    box(x,y+.82-.96*Math.sin(a),5.08+.93*Math.cos(a),.48,.29,.65,cream,Math.PI/2-a,Math.PI/2);
  }
  box(x,y+7.29,4.22,.85,2.32,5.94,0xc73b1f);
  for(const s of [-1,1]){
    const turn=s*Math.PI/2;
    sign(x+s*.438,y+7.36,4.22,5.73,2.18,"BOTTLED",0xbf371b,0xfff9dc,turn);
    for(const [i,l] of [..."LIQUORS"].entries())
      sign(x+s*.391,y+5.95-i*.934,5.12,1.46,.893,l,0xaa321c,0xfff9dc,turn);
    if(fine)for(let j=0;j<29;j++)for(const side of [-1,1]){
      const at=y+.59+j*.351, z=5.986+j*.052+side*.129;
      box(x+s*.316,at,z,.099,.163,.164,0x9a6739);
      box(x+s*.374,at+.016,z,.09,.129,.128,0xfff4b1);
    }
  }
}
