// The Adams blocks have *different* building campaigns. In particular, do
// not turn 6–8 Linden into another wing of Randolph or use its datum.
import {
 at,close,layout,grade,centres,pair,offset,panel,light,shutters,lintel,stair,lamp,fan,cornice,
 white,black,iron,green,slate,limestone,granite,warm,recess,brass,bronze,
 ledge,doorway,porticoColumn,pediment,archTrim,arched,roundHead,disk,rail,stroke
} from './neighborhood-harvard-joinery.mjs'
import {archedLight} from './district-harvard-stone.mjs'

const house={blank:true,kind:'brick',roof:slate,use:'residential',upper:true,section:true}
export const adams={
 16687:{...house,id:'401-11',name:'Russell Hall',tone:0xa14e3b,floors:5,bearing:288.45,frontWidth:78.43,crown:[82.98,white,'wood',true]},
 6634:{...house,id:'395-3',name:'Randolph Hall',tone:0x9b4730,floors:5,bearing:198.1,frontWidth:12.3,minW:1.96},
 6784:{...house,id:'395-4',name:'6–8 Linden',tone:0x9c5142,floors:3,bearing:288.5,use:'academic'},
 16712:{...house,id:'395-5',name:'Apthorp House',kind:'wood',tone:0xe5c784,floors:3,bearing:108.55,frontWidth:11.6,frontBase:1,crown:[40,0x9b5244,'brick']},
 6724:{...house,id:'389-15',name:'Claverly Hall',tone:0x96412e,floors:5,bearing:199.03,frontWidth:55.49,minW:2.65},
}

// Register to the 2010 City's octagon, keeping the gilded skin tight to
// the conical cap at its equator. The vane is an illustration in relief.
function gilding(f,p){
 const n=20,cx=39.36,cz=-33.23
 const point=(i,k)=>{
  const a=i*Math.PI*2/n,b=k*Math.PI*.1,r=5.78*Math.cos(b)
  return [cx+r*Math.cos(a),100.53+5.87*Math.sin(b),cz+r*Math.sin(a)]
 }
 for(let i=0;i<n;i++)for(let k=0;k<5;k++){
  const poly=[point(i,k),point(i+1,k),point(i+1,k+1)]
  if(k<4)poly.push(point(i,k+1))
  p.form(poly,0,[0xd19a2e,0xdcaa37,0xe2b347,0xeac359][(i+2)%4],'plan')
 }
 p.column(cx,105.86,cz,.26,5.1,bronze)
 p.column(cx,106.2,cz,.9,1.09,brass)
 p.column(cx,110.65,cz,.5,.49,brass)
 for(const a of [0,Math.PI/2]){
  const q=offset(p,cx,108.22,cz,a)
  q.box(0,0,0,3.51,.105,.126,iron)
  if(a)continue
  q.box(.17,1.24,0,5.13,.174,.185,brass)
  q.form([[1.4,.91],[3,.47],[3,2.39],[1.4,1.73]],.073,brass)
  q.form([[-3.01,1.32],[-1.88,.72],[-1.88,1.92]],.073,brass)
 }
}

// Pilasters, eight arched shadows and a solid stepped base between the
// chimneys are anchored to the vertical facets already in this mesh.
function lantern(f,p){
 const {w,h}=f,x=w/2
 if(w<4.7||h<11)return
 ledge(p,x,.39,w+.2,.56,white,.92)
 ledge(p,x,3.65,w+.16,.62,white,.96)
 arched(p,x,10,.17,1.97,2.1,4.24,0x282824)
 archTrim(p,x,10,.24,1.96,2.1,.44,white)
 for(const d of pair){
  const a=x+d*(w*.5-.51)
  p.box(a,4,.31,.6,8.75,.729,white)
  if(f.dist<355){
   p.box(a,9.57,.43,.91,.524,.88,limestone)
   p.box(a,4.17,.434,.92,.379,.76,limestone)
  }
 }
 p.box(x,11.92,.36,.626,.944,.71,limestone)
 cornice(f,p,h,white,limestone,1,.84)
 p.box(x,h+1.05,.1,w+.22,.2,.48,white)
 if(f.dist<352){
  for(const a of centres(6,x,w/6))p.box(a,h,.181,.192,1.062,.208,white)
 }
 p.column(w,h+.87,.083,.638,.48,white)
 p.column(w,h+1.32,.083,.39,.69,white)
}

// Midpoints taken on individual dormer planes. The little gables are
// already present. Their glazing is set back from the eave railing.
function dormers(f,p){
 const [centers,depth]=f.front?[[27.8,35.8,44,52],5.73]:
  at(f,108)?[[27.83,35.23,42.43,49.93],5.28]:
  at(f,18)?[[19.56,28.56,37.36,46.16],6.7]:[[17.6,27.9,38.4,49.1],6.18]
 for(const a of centers){
  const q=offset(p,a,0,.128-depth)
  panel(q,0,57.52,0,5.51,6.06,white)
  arched(q,0,61.37,.144,1.94,1.71,58.24,iron)
  if(f.fine){
   light(f,q,0,58.17,3.17,3.04,white,3,2)
   for(const d of pair)archTrim(q,d*.767,61.24,.235,.709,.951,.117,white)
   pediment(q,f,0,63.5,5.78,1.84,.216,white,limestone)
  }
 }
}

function russell(f,p){
 const {w,h,base}=f,x=w*.5
 if(base>81)return lantern(f,p)
 if(base>58){
  // Project brick caps on the nine separate chimney stacks only.
  ledge(p,x,h-.89,w+.32,.57,0x854739,.77)
  return
 }
 if(w<55||base)return
 if(f.front)gilding(f,p)
 dormers(f,p)
 cornice(f,p,h,white,limestone,1.17,1.64)
 p.box(x,h+2.67,-.23,w+.55,.28,.58,white)
 if(f.dist<345){
  const count=layout(w,9.65)
  for(let i=0;i<=count;i++)p.box(i*w/count,h,-.25,.76,3.14,.86,white)
  for(const a of centres(count*7,x,w/count/7))p.box(a,h,-.252,.198,2.7,.275,white)
 }
 panel(p,x,-2.61,.048,w,11.15,granite)
 ledge(p,x,8.15,w,.79,granite)
 p.box(x,8.89,.104,w,1.55,.29,limestone)
 ledge(p,x,10.21,w,.41,white)
 ledge(p,x,42.53,w,.38,limestone)
 ledge(p,x,44.74,w,.66,limestone)
 const n=w>70?9:7
 for(const [i,a] of centres(n,x,(w-12.6)/(n-1)).entries()){
  const corner=i===0||i===n-1||at(f,198)
  for(const [k,[y,l]] of [[2.12,4.81],[12.36,7.65],[24.19,6.5],[35.29,5.62],[46.22,5.05]].entries()){
   if(k===1&&corner){
    archedLight(p,f,a,y,4.54,8.71,white,0)
    roundHead(p,a,y+6.44,.21,2.46,2.46,.54,limestone,0xc4b196,9)
    continue
   }
   if(k>0&&f.dist<285)panel(p,a,y-.43,.028,4.82,l+.79,limestone)
   light(f,p,a,y,k?3.57:3.36,l,white,4,k===1?6:k===2?5:4)
   if(k>0&&f.dist<334)lintel(f,p,a,y+l+.26,4.49,limestone,k===4?.68:.89,k!==4)
  }
 }
}

// Stepped gable pairings are derived from Bow Street's 12' and 6'
// planar runs, not repeated indiscriminately on the side wings.
function randolph(f,p){
 const {w,h,base}=f,x=w/2
 if(base>32){
  ledge(p,x,h-.71,w+.4,.6,0x853d31)
  return
 }
 if(base>1||h<26)return
 const bow=at(f,198.1,.41)&&w<13
 const wide=bow&&w>11
 const slim=bow&&w>5&&w<8
 const stone=0xc0ad93
 panel(p,x,-4.25,.049,w,8.17,0x9c9082)
 for(const y of [3.73,14.22,36.29,44.98])if(y+.52<h)ledge(p,x,y,w,.52,y>18?0x7f3124:stone)
 if(wide){
  const c=x-.191
  for(const d of pair){
   rail(p,d*x+c,49.04,c,56.11,.219,.459,.582,stone)
   if(f.fine)rail(p,d*x+c,48.42,c,55.48,.228,.191,.541,0x6b3729)
  }
  light(f,p,c,47.89,3.27,3.55,white,2,2)
  lintel(f,p,c,51.58,3.62,stone,.51,false)
 }else if(slim){
  for(const d of pair)rail(p,d*x+x,48.83,x,51.09,.172,.398,.624,stone)
 }else if(w>5){
  cornice(f,p,h,0x9c5640,0x632f29,.81)
 }
 if(w<5.1)return
 const n=wide||slim?1:layout(w,10.84)
 const pch=w/n
 const door=!bow&&at(f,288)&&w>35
 for(const [i,a]of centres(n,x,pch).entries()){
  const entry=door&&i===Math.floor(n/2)
  if(entry){
   stair(f,p,a,2.52,8.37,4.73,true)
   doorway(p,f,a,2.52,5.75,7.7,green,stone,2)
   fan(p,f,a,10.43,2.89,1.57,white)
   roundHead(p,a,10.43,.386,3.18,1.91,.75,stone,limestone)
  }
  const count=wide?3:pch<9?1:2,span=count===1?Math.min(w-1.51,3.29):2.24
  for(const [r,y] of [5.11,16.52,27.25,37.85].entries()){
   if(y+5.97>h||(!r&&entry))continue
   const tall=6.66-r*.38,t=pch>7?span+.572:span+.66
   const g=t*(count-1)+span+1.03
   // A cantilevered stone casing gives the grouped lights real depth.
   const oriel=wide&&r>0&&r<3
   if(oriel){
    p.box(a,y-.43,.421,g,tall+.94,.932,stone)
    p.box(a,y-.79,.576,g+.57,.44,1.311,limestone)
   }
   const bay=oriel?offset(p,0,0,.83):p
   if(f.dist<370){
    if(!oriel)panel(p,a,y-.38,.062,g,tall+.86,stone)
    ledge(bay,a,y-.65,g+.18,.49,limestone,.79)
    lintel(f,bay,a,y+tall+.26,g,stone,.625,false)
   }
   for(const b of centres(count,a,t))light(f,bay,b,y,span,tall,white,2,4)
   if(r<2&&wide&&f.fine){
    p.box(a,y-1.19,oriel?.42:.15,g+.28,.23,oriel?1.1:.65,0x692b20)
    for(const b of centres(3,a,3.02))p.box(b,y-1.64,.33,.61,.96,.78,stone)
   }
  }
 }
}

function linden(f,p){
 const {w,h}=f,x=w/2
 if(f.base||h<31)return
 ledge(p,x,.82,w,.64,granite)
 cornice(f,p,h,0x9f6b52,0x703f30,1.14,.86)
 const n=layout(w,10.98)
 for(const [i,a] of centres(n,x,w/n).entries()){
  for(let k=0;k<3;k++){
   if(k===0&&f.front&&i===Math.floor(n/2)){
    stair(f,p,a,1.63,7,3.26)
    p.apron?.([[a-3.396,3.146],[a+3.396,3.146],[a+3.396,16.34],[a-3.396,16.34]])
    doorway(p,f,a,1.63,4.76,7.52,green,limestone,2)
    lintel(f,p,a,9.47,6,limestone,.82)
   }else if(w>4.92){
    const y=4.24+10.46*k
    light(f,p,a,y,3.45,6.02,white,2,4)
    if(f.fine)lintel(f,p,a,y+6.25,4.08,0x7c3928,.596,false)
   }
  }
 }
}

function apthorp(f,p){
 const {w,h,base}=f,x=w/2
 if(base>39){
  f.kind='brick'
  f.tone=0x904636
  ledge(p,x,h-.648,w+.45,.58,0x7a423b)
  return
 }
 if(f.front){
  stair(f,p,x,1.69,8.72,4.86,true)
  doorway(p,f,x,1.69,4.92,8.11,green,white,2)
  fan(p,f,x,9.93,2.68,1.71)
  for(const d of pair){
   porticoColumn(p,f,x+d*4.48,1.57,1.45,.89,10.93,white)
   lamp(f,p,x+d*3.61,7,.51,.51)
  }
  p.box(x,12.26,.969,11.5,.84,2.74,white)
  p.apron?.([[1.55,4.73],[10.008,4.73],[10.008,9.38],[1.55,9.38]])
  pediment(p,f,x,13.21,11.51,2.37,2.24,white,limestone)
  light(f,p,x,16.61,3.56,4.79,white,4,4)
  shutters(f,p,x,16.61,3.56,4.79)
  return
 }
 if(h>30||base>15)cornice(f,p,h,white,limestone,1.018)
 if(base<1)ledge(p,x,1.29,w,.58,granite)
 if(w<7)return
 const n=layout(w,10.88)
 const tall=h>27
 const levels=tall?[[4.41,6.59],[16.56,5.99],[27.46,4.36]]:base>24?[[1.33,4.22]]:base>16?[[1.43,5.08],[9.33,4.1]]:[[4.32,6]]
 for(const a of centres(n,x,w/n))for(const [y,l] of levels)if(y+l+.51<=h){
  const span=Math.min(w/n*.392,3.25)
  light(f,p,a,y,span,l,white,3,4)
  shutters(f,p,a,y,span,l)
 }
}

// Claverly's two polygonal bows have narrow 3' to 4' chords in the
// survey. Continue the horizontal banding around the actual curves.
function claverly(f,p){
 const {w,h}=f,x=w*.5
 if(f.base>58){
  ledge(p,x,h-1.08,w+.27,.59,0x7b3026)
  return
 }
 if(h<56||f.base)return
 const turret=w<5
 panel(p,x,-2.72,.019,w,5.64,granite)
 ledge(p,x,2.68,w,.49,granite)
 for(const y of [14.86,38.14,58.9,59.81])ledge(p,x,y,w,.376,0x74311e,turret?.48:.71)
 cornice(f,p,h,0xaf7651,0x5c3027,.92,turret?.75:1.32)
 const n=f.front?5:layout(w,9.82),pitch=w/n
 for(const [i,a]of centres(n,x,pitch).entries()){
  const portal=f.front&&i===2
  if(portal){
   const r=4.27,b=9.71
   stair(f,p,a,2.68,10.64,5.1,true)
   doorway(p,f,a,2.68,6.73,6.94,0x513124,limestone,2)
   fan(p,f,a,b,r-.52,r-.67,bronze)
   for(let k=0;k<3;k++){
    const rad=r-.51+k*.51
    roundHead(p,a,b,.508-k*.087,rad,rad,.521,k?limestone:granite,k?0xc4b196:0x9d8b74,17)
   }
   for(const d of pair){
    porticoColumn(p,f,a+d*4.71,2.52,.44,.93,7.15,limestone)
    lamp(f,p,a+d*5.47,8,.45,.65)
   }
   disk(p,a,14.41,.625,.58,0x925438)
  }
  for(let k=portal?1:0;k<5;k++){
   const y=[4.25,16.6,28.22,39.67,50.89][k],l=7.87-.482*k
   const count=turret?1:pitch>9.2?2:1
   const span=turret?Math.min(2.63,w-.884):count===1?3.67:2.78
   const g=count*(span+.63)
   for(const b of centres(count,a,span+.63)){
    if((k===4||k===0)&&!turret){
     light(f,p,b,y,span,l-1.18,white,2,3)
     arched(p,b,y+l-1.16,.173,span/2,1.17,y+l-1.16,0x334249)
     archTrim(p,b,y+l-1.16,.216,span/2,1.17,.304,white)
     if(f.fine)roundHead(p,b,y+l-1.16,.164,span/2+.267,1.468,.54,0xa25133,0x823d29,9)
    }else light(f,p,b,y,span,l,white,2,4)
   }
   if(turret&&!f.fine)continue
   if(k!==4&&k!==0)lintel(f,p,a,y+l+.28,g,0x9a4c2c,.59,false)
   ledge(p,a,y-.61,g+.03,.337,limestone,.62)
  }
 }
}
export function drawAdams(f,p,s){
 switch(f.row){
 case 16687:russell(f,p);break
 case 6634:randolph(f,p);break
 case 6784:linden(f,p);break
 case 16712:apthorp(f,p);break
 case 6724:claverly(f,p);break
 default:return false
 }
 return true
}
