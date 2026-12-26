// Between Cambridge and Hampshire streets. Dimensions from split wall
// surfaces. Long sides are often different buildings at the same address.
import { sash,cornice } from "./district-frontage.mjs";
import { archTrim,arched,rail,disk } from "./district-stonework.mjs";
import { shop,cloth,doorway } from "./neighborhood-market.mjs";
import { pivot,planter } from "./neighborhood-joinery.mjs";

const dark=0x292f32, buff=0xd3c7af, stone=0xb5aca2, sand=0xe8e0d3,
 milk=0xf5f1e5, rust=0x95573a, spruce=0x234d44, cream=0xf2e0bf, gold=0xd5b577;

function ventLight(f,p,x,y,w,h) {
  p.box(x,y,.056,w+.28,h,.152,0x505052);
  p.glass(x,y+1.02,.158,w,h-1.12,0);
  p.box(x,y+.93,.228,w+.18,.1,.196,0x363536);
  p.box(x,y-.216,.214,w+.39,.21,.529,0x989696);
  if(!f.fine)return;
  for(const s of [-1,1])p.box(x+s*w/2,y,.172,.107,h,.168,0x4f5052);
  for(let j=0;j<4;j++)p.box(x,y+.147+.182*j,.17,w,.046,.094,0x82807e);
}

// The assessor calls it glass. Photos 1 and 2 of the 2022 bagel shop
// filing show light cladding and punched openings with low dark panels.
function bakery(f,p) {
  const {bearing:b,front,base,h,w}=f;
  const corner=b>350 && w<9;
  const prospect=b>295&&b<300;
  const graphite=0x55565b, metal=0xc5c2bc;
  if(base){
    f.tone=0xbbb8b4;
    if(w>5) {
      const n=Math.ceil(w/8);
      for(let k=0;k<n;k++)p.glass((k+.5)*w/n,1.74,.163,w/n-1.42,5.39,0);
    }
    cornice(f,p,graphite,.66);
    return true;
  }
  if(w<5)return true;
  p.box(w/2,h-.44,.71,w+.37,.61,2.18,metal);
  p.box(w/2,h-.64,1.324,w+.39,.224,.93,graphite);
  const end=prospect&&f.Y>-2165;
  const xs=front?[.137,.263,.389,.52,.75,.91]:corner?[.5]:
      prospect&&w>25?[.154,.416,.744,.935]:
      Array.from({length:Math.max(1,Math.floor(w/7.1))},(_,i,a)=>(i+.5));
  if(!front&&!corner&&(!prospect||w<=25))for(let i=0;i<xs.length;i++)xs[i]/=xs.length;
  for(let i=0;i<xs.length;i++){
    const x=xs[i]*w;
    const short=prospect&&!end && (i===0||w<15);
    const top=Math.min(.34*w,short?2.05:2.8);
    for(let j=0;j<3;j++)ventLight(f,p,x,14.18+10.41*j+(short?2.66:0),top,short?4.09:7.64);
  }
  if(f.fine){
    const n=Math.ceil(w/5.84);
    for(let j=0;j<=n;j++)p.box(j*w/n,11.41,.018,.037,h-12,.084,0x9f9d98);
    for(let j=0;j<18;j++)p.box(w/2,12.18+j*1.78,.036,w,.031,.091,0xaaa9a3);
  }
  if (front){
    shop(f,p,"",0xa09e9c,{w:19.4,x:10.71,h:10.94,entry:.794,transom:false,full:true,sill:.74,trim:sand,light:false,style:2});
    p.box(w/2,11.31,.12,w,.14,.38,metal);
    doorway(f,p,39.5,4.03,8.51,graphite,cream);
    p.sign(39.5,8.69,.636,3.91,.97,"168",graphite,cream);
    for(const x of [33.88,45.09,49.18]){
      p.glass(x,1.13,.17,3.79,7.88,3,.728);
      p.box(x,.67,.24,3.81,.494,.526,graphite);
    }
    p.box(41.39,9.3,.91,19.25,1.83,2.26,sand);
    p.sign(41.39,9.54,2.087,16.52,1.34,"BROOKLYN BAGEL FACTORY",null,0x4a342b);
  }else if(corner){
    p.glass(w/2,1.03,.272,w-.71,8.03,3,.728);
    p.box(w/2,.47,.35,w,.63,.85,stone);
    p.box(w/2,9.31,1.03,w+1.94,1.83,2.46,sand);
    disk(p,w/2,5.43,.298,1.99,0x8e4932);
    disk(p,w/2,5.43,.334,1.68,cream);
    p.sign(w/2,4.93,.365,3.12,1.04,"BAGELS",null,0x663b2e);
  } else if(end){
    const pitch=(w-.86)/5;
    for(let j=0;j<5;j++){
      const x=.43+(j+.5)*pitch;
      p.glass(x,.94,.19,pitch-.24,8.18,3,.728);
      p.box(x,.31,.26,pitch-.15,.63,.523,graphite);
      if(j)p.box(x-pitch/2,.33,.34,.238,8.98,.6,metal);
    }
    p.box(w/2,9.28,1.01,w+1.74,1.84,2.43,sand);
    p.sign(w/2,9.51,2.261,19.34,1.31,"BROOKLYN BAGEL FACTORY",null,dark);
    for(const x of [.25,w-.25])p.box(x,.248,.437,.543,9.14,.985,metal);
  } else if(prospect && w>22){
    doorway(f,p,w*.41,5.92,8.74,graphite);
    p.box(w*.41,9.15,1.21,9.33,.49,3.12,metal);
    p.glass(w*.791,1.43,.245,3.51,7.17,1);
  } else {
    const n=Math.max(1,Math.floor(w/9));
    for(let i=0;i<n;i++)sash(f,p,(i+.5)*w/n,2.44,Math.min(4,w-2),6.28,graphite,metal,0);
  }
  return true;
}

function market(f,p){
  const {w,h,bearing:b}=f;
  if(b<245||b>345) return false;
  const darkRed=0x812c2a;
  cornice(f,p,sand,.92);
  if(f.front)shop(f,p,"AL BARAH MARKET",spruce,{h:11.76,entry:.81,awning:darkRed,mark:"MARKET",tile:gold,style:2,seed:.62});
  else if(w>6) {
    doorway(f,p,w/2,3.42,8.04,0x423629);
    p.box(w/2,8.54,.76,w-.27,.45,1.79,darkRed);
    p.sign(w/2,9.36,.16,2.63,.87,"306",spruce,milk);
  }else{
    p.box(w/2,.25,.11,w,10.89,.25,spruce);
    p.glass(w/2,1.91,.29,w-.54,6.67,2,.62);
    p.box(w/2,7.88,.33,w,.39,.812,darkRed);
  }
  for(let j=0;j<2;j++){
    const n=w>12?2:1;
    for(let k=0;k<n;k++)sash(f,p,(k+.5)*w/n,14.06+j*10.43,Math.min(3.79,w-.81),6.11,sand,sand,0);
  }
  p.box(w/2,11.53,.19,w,.54,.68,sand);
  return true;
}

function convenience(f,p){
  const {bearing:b,h,w}=f;
  if(b>129&&b<312){
    if(w>50) {
      doorway(f,p,w*.72,4.13,7.85,0x595453);
      for(let j=0;j<2;j++)p.box(w*(.34+.105*j),7.25,.183,4.85,2.49,.428,0x625b54);
    }
    cornice(f,p,stone,.56);
    return true;
  }
  const hue=0x285143;
  if(f.front){
    p.box(w/2,.05,.06,w,1.86,.34,0x746556);
    // Recessed double entrance on the long side overlooking the lot.
    shop(f,p,"",0x413d37,{w:w*.694,x:w*.559,h:11.39,entry:.56,full:true,transom:false,sill:1.78,light:false,style:2,seed:.56});
    for(const a of [.101,.942])p.box(w*a,2.95,.18,5.76,4.27,.33,0x726151);
  }else if(b<55) {
    shop(f,p,"",dark,{w:w-7.44,h:11.36,entry:false,sill:2.18,style:2,seed:.56,light:false});
  }
  p.box(w/2,10.49,.213,w,3.36,.87,milk);
  for(const [y,c] of [[10.84,hue],[11.57,0xb3402b],[12.3,0xde792f]])
    p.box(w/2,y,.68,w,.54,.167,c);
  if(f.front||b<55)p.sign(w*.5,10.24,.826,12.46,3.31,"7-ELEVEN",milk,hue);
  p.box(w/2,h-.52,.34,w,.298,1.16,0x393633);
  return true;
}

function barbers(f,p) {
  const {w,h,bearing:b}=f;
  if(b<15||b>80||h<31)return false;
  const mahogany=0x6c4337, chalk=0xeedecc;
  if (f.front){
    shop(f,p,"CAMBRIDGE BARBER",0x373737,{h:11.68,entry:.79,mark:"BARBER",style:2,seed:.52,box:0x7b4137});
    if(f.fine){
      const x=w-.51;
      for(const y of [4.66,8.34])p.box(x,y,.738,.26,.209,1.549,dark);
      p.column(x,4.85,1.46,.544,3.47,chalk);
      for(let i=0;i<30;i++){
        const a=.46*i;
        p.box(x+Math.cos(a)*.277,4.94+i*.106,1.46+Math.sin(a)*.277,.147,.299,.153,i<15?0xa43634:0x253d73,.35,a);
      }
      for(const y of [4.37,8.16])p.column(x,y,1.46,.72,.55,0xcdac6d);
    }
  }else if(w>5.73){
    p.box(w/2,.24,.131,w,10.87,.35,mahogany);
    p.glass(w/2,1.86,.34,w-.72,7.38,3,.84);
    p.box(w/2,1.56,.22,w,.323,.79,chalk);
  }else{
    p.box(w/2,.19,.116,w,11.07,.32,mahogany);
    p.glass(w/2,1.72,.32,w-.73,7.73,3,.84);
  }
  for(let j=0;j<2;j++){
    sash(f,p,w/2,13.61+j*10.21,w>10?4.34:Math.min(w-.96,3.17),6.27,chalk,chalk,0);
  }
  p.box(w*.5,11.61,.27,w,.55,.73,chalk);
  cornice(f,p,mahogany,1.13);
  return true;
}

function hampshire(f,p){
  const {w,h}=f;
  if(f.base) {
    const n=Math.max(1,Math.round(w/9.62));
    for(let i=0;i<n;i++)sash(f,p,w*(i+.5)/n,1.67,Math.min(w-.82,3.88),Math.min(h-3.09,6.13),milk,sand,0);
    cornice(f,p,sand,.64);
    return true;
  }
  if(!f.front)return false;
  for(const [x,name,c,awn] of [[.26,"",0x323532,0x3b6165],[.75,"",0x663832,0xb57f54]]){
    shop(f,p,name,c,{x:x*w,w:w*.482,h:12.73,entry:x<.5?.79:.171,awning:awn,tile:0xc4936f,style:2,seed:x});
  }
  p.box(w/2,h-.73,.219,w,.51,.67,0x624238);
  p.box(w*.5,h-.29,.37,w,.25,.91,sand);
  return true;
}

const catalog={
  6580:bakery,6765:convenience,6978:market,6844:barbers,7036:hampshire,
};
export function prospect(f,p,s) {
  return catalog[f.row]?.(f,p,s)??false;
}
