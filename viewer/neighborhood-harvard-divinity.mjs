// The east edge of the Divinity School. Keep each of the three separate
// institutional addresses independent of the adjacent campus dictionaries.
import {at,close,layout,offset,centres,pair,grade,panel,light,shutters,cornice,lamp,stair,
 white,black,iron,green,slate,limestone,granite,bronze,ledge,doorway,porticoColumn,
 pediment,arched,archTrim,fan,lintel
} from './neighborhood-harvard-joinery.mjs'
import {path,porch} from './neighborhood-harvard-courts.mjs'
import {clapboard,cottageSide,porchRail} from './neighborhood-harvard-cottages.mjs'

const home={kind:'wood',use:'residential',upper:true,section:true,blank:true,roof:slate,floors:2,minH:3.56}
const campus={...home,kind:'brick',use:'academic'}
export const divinity={
 9661:{...campus,id:'237-7',name:'Center for the Study of World Religions',bearing:253.43,frontWidth:70.54,tone:0x974d41,roof:0xa7a096},
 9732:{...campus,id:'237-6',name:'Jewett House',bearing:252.69,frontWidth:8.66,tone:0x894738,roof:0x6c6d68},
 9802:{...campus,id:'237-4',name:'56 Francis Avenue',bearing:253.08,frontWidth:37.93,tone:0x87503e,roof:0x878679,floors:1},
 9549:{...home,id:'237-11',name:'1 Bryant Street',kind:'stucco',bearing:183,frontWidth:9.89,tone:0xe6d9ab,crown:[33.901,0x884738,'brick']},
 9550:{...home,id:'237-10',name:'5 Bryant Street',kind:'stucco',bearing:181.93,frontWidth:63.62,tone:0xd9d3c6,roof:0x63574f,crown:[36.182,0x96533e,'brick']},
 9447:{...home,id:'258-1',name:'4 Bryant Street',bearing:347.95,frontWidth:28.21,tone:0x8a7262,roof:0x696656}
}

const porcelain=0xe0e0d4,enamel=0x364c48
function modern(f,p){
 const {w,h,base}=f,x=w/2
 if(base){
  if(base>31||w<7.72||h<4.243)return
  f.kind='stucco'
  f.tone=porcelain
  if(w>18.461||at(f,163.4)){
   const n=layout(w,5.24)
   for(const a of centres(n,x,w/n))p.glass(a,.383,.091,w/n-.312,h-.931,4)
   p.box(x,h-.265,.393,w,.382,.922,porcelain)
   if(f.fine)for(const a of centres(n+1,x,(w-.293)/n))p.box(a,.283,.222,.199,h-.54,.611,porcelain)
  }
  return
 }
 if(h<20||w<6.51)return
 const garden=at(f,163)&&w>77
 const courtyard=garden||at(f,73)&&w>36&&w<41||at(f,253)&&w>50&&w<52.8
 const outer=at(f,163)&&!garden||at(f,73)&&w>89
 if(h>30){
  // The raised volume along the north side has an opaque middle and
  // a horizontal ribbon just below the cap.
  panel(p,x,h-6.637,.047,w,6.474,porcelain)
  for(const a of centres(4,x,(w-2.042)/4))p.glass(a,h-5.89,.167,(w-2.042)/4-.162,4.823,5)
  return
 }
 const n=layout(w,courtyard?10.766:11.854),step=w/n
 const belt=10.683
 p.box(x,h-.76,.631,w+.149,.834,1.948,porcelain)
 p.box(x,belt-.371,.296,w,.594,.965,porcelain)
 if(outer&&w<48){
  for(const d of pair)light(f,p,x+d*(x-4.416),3.842,2.83,5.952,porcelain,1,1,1)
  return
 }
 for(const [i,a]of centres(n,x,step).entries()){
  const gap=f.front&&i===0,opaque=f.front&&i%3===1||outer&&i%3!==1
  const size=step-.694
  if(gap){
   const y=grade(f,a)
   panel(p,a,y,.072,size,belt-y-.28,0x242728)
   for(const b of centres(2,a,3.317)){
    p.glass(b,y+.361,.213,3.119,7.24,4)
    p.box(b-1.579,y,.276,.112,7.972,.208,porcelain)
   }
   p.box(a,8.624,2.466,step+.616,.461,5.245,porcelain)
   path(p,a,step,19.04)
  }else if(!outer||!opaque){
   panel(p,a,.352,.042,size,belt-.532,enamel)
   p.glass(a,3.472,.116,size-.437,6.414,1)
   if(f.fine){
    p.box(a,3.243,.231,size,.221,.442,porcelain)
    p.box(a,3.274,.271,.181,6.767,.398,porcelain)
   }
  }
  const tall=opaque||courtyard&&i%3===2
  if(tall||garden&&Math.abs(a-x)<step*1.851){
   const ww=tall?Math.min(3.479,size*.46):size-.365
   panel(p,a,belt+.049,.091,ww+.384,h-belt-.686,porcelain)
   p.glass(a,11.354,.216,ww,7.96,1)
   if(tall){
    p.box(a+ww*.564,belt,.781,.274,h-belt-.45,1.826,porcelain)
    p.box(a-ww*.564,belt,.781,.274,h-belt-.45,1.826,porcelain)
   }
  }
 }
 for(const a of centres(n+1,x,(w-.385)/n))p.box(a,.092,.333,.444,h-.352,.906,porcelain)
 if(garden){
  const width=34.212
  p.box(x,h-.642,2.383,width,.657,4.998,porcelain)
  if(f.dist<326){
   for(const a of centres(22,x,1.531))p.box(a,h,4.676,.093,3.15,.093,iron)
   p.box(x,h+3.096,4.676,width,.137,.204,iron)
  }
 }
}

function jewett(f,p){
 const {w,h,base}=f,x=w/2
 if(base>25){
  if(w>3.667&&w<5.29&&h<6.027){
   f.kind='wood';f.tone=white
   light(f,p,x,.131,w-.947,h-.543,white,3,4)
   pediment(p,f,x,h-.217,w+.178,1.751,.368,white,null)
  }
  return
 }
 if(f.front){
  panel(p,x,1.861,.072,w,12.487,0x584637)
  const y=2.734
  stair(f,p,x,y,8.696,4.755,true)
  path(p,3.936,4.836,42.49,4.579)
  doorway(p,f,x,y,3.808,7.857,green,white)
  fan(p,f,x,10.913,2.598,1.593)
  for(const d of pair){
   porticoColumn(p,f,x+d*3.606,y-.082,1.239,.939,10.437)
   light(f,p,x+d*2.625,y+.89,.661,6.762,white,1,4)
  }
  p.box(x,13.03,.588,w+.86,1.787,2.753,white)
  cornice(f,p,h,white,limestone,.91,2.852)
  porchRail(f,p,x,h,.374,w,iron,2.421)
  return
 }
 if(w<5.124||h<8.231)return
 const n=layout(w,10.749),step=w/n
 const mid=base>11
 if(!mid){
  panel(p,x,-1.326,.023,w,3.287,granite)
  ledge(p,x,1.775,w,.396,limestone)
 }
 cornice(f,p,h,white,limestone,.991)
 for(const a of centres(n,x,step)){
  const ys=mid?[1.82]:h<17?[4.11]:[4.122,h-9.02]
  for(const y of ys){
   const ht=mid?5.331:y>6?5.785:6.854
   const width=Math.min(3.417,step*.468)
   light(f,p,a,y,width,ht,white,3,4)
   if(step>8.472&&!mid)shutters(f,p,a,y,width,ht,0x242b29)
   if(!mid)lintel(f,p,a,y+ht+.207,width+.31,limestone,.457,false)
  }
 }
}

function carriage(f,p){
 const {w,h}=f,x=w/2
 if(f.base||h<9.6)return
 cornice(f,p,h,0x624737,limestone,.763)
 if(!f.front){
  if(w>8.364)cottageSide(f,p,white,13.419)
  return
 }
 for(const a of centres(4,x-7.213,5.113))light(f,p,a,2.193,4.272,6.635,white,4,4)
 const door=28.94
 doorway(p,f,door,.47,3.683,7.676,0x963333,white)
 for(const d of pair)light(f,p,door+d*2.625,1.14,.883,6.921,white,1,4)
 p.box(door,8.149,.208,7.032,.431,.783,white)
 path(p,door,5.513,12.619)
 for(const a of [15.841,27.594]){
  const t=offset(p,a,0,-1.425)
  t.box(0,12.47,-1.46,4.875,6.013,3.17,0x846b57)
  light(f,offset(t,0,0,.138),0,13.059,3.276,4.776,white,3,4)
  pediment(t,f,0,18.263,5.621,1.884,.31,white,white)
 }
}

function bryant(f,p,s){
 const {row,w,h,base}=f,x=w/2
 const plain=row===9549,shingle=row===9447
 if(base>26){
  if(h>9||w<4.94||!at(f,s.bearing))return
  f.kind='wood';f.tone=white
  for(const a of centres(2,x,w*.417))light(f,p,a,.119,w*.37,h-.463,white,2,2)
  return
 }
 if(base){
  if(w>6&&h>9){
   light(f,p,x,.552,3.188,5.805,white,3,4)
   cornice(f,p,h)
  }
  return
 }
 if(plain&&f.front){
  porch(f,p,x,2.474,w-.824,9.016,1.913,0x48322a,white,1)
  p.apron?.([[x-2.73,3.872],[x+2.34,3.872],[11.41,15.638],[11.41,20.49],[8.353,20.49],[8.353,17.231]])
  return
 }
 if(f.front&&!shingle){
  const trim=0x473d32
  const wall=0xd5c6af
  cornice(f,p,h,white,bronze,.793)
  // Follow the four small pedimented projections and central round head
  // on the gambrel roof. The raised sections are too shallow to frame.
  for(const [a,z] of [[9.017,-.383],[19.832,-.383],[31.811,-.481],[44.573,-.663],[55.132,-.608]]){
   const t=offset(p,a,0,z)
   if(a>30&&a<35){
    for(const b of centres(2,0,2.891))light(f,t,b,26.093,2.438,4.849,trim,2,4)
    archTrim(t,0,31.167,.285,3.847,3.242,.254,trim)
    fan(t,f,0,31.132,2.797,1.835,trim)
   }else{
    light(f,t,0,26.06,2.953,4.921,trim,3,4)
    pediment(t,f,0,31.4,4.874,2.073,.269,trim,null)
   }
   if(a!==31.811){
    light(f,p,a,4.261,3.597,6.687,trim,3,4)
    archTrim(p,a,10.614,.167,2.392,2.176,.188,0x998875)
   }
   light(f,p,a,15.978,3.596,6.096,trim,3,4)
  }
  porch(f,p,x,2.272,8.743,9.581,2.123,green,wall,1)
  path(p,x,6.049,13.34,4.239)
  return
 }
 if(w<5.392||h<9)return
 if(shingle&&at(f,s.bearing)&&w>30.162){
  pediment(p,f,x,h-.111,w+.45,16.151,.205,white,null)
  for(const a of centres(2,x,3.398))light(f,p,a,h+2.512,2.761,4.917,white,2,2)
 }
 if(shingle&&f.front){
  panel(p,x,2.787,.037,w,9.96,0x594c41)
  p.box(x,12.491,.542,w,.735,1.594,white)
  for(const a of centres(4,x,(w-.774)/3))porticoColumn(p,f,a,2.716,.649,.598,9.916)
  stair(f,p,x+8.991,2.788,6.092,4.492,true)
  path(p,x+8.991,5.741,13.532,4.226)
  doorway(p,f,x+8.991,2.792,3.591,7.629,0x622e22)
  light(f,p,x-4.959,4.343,5.914,6.358,white,3,2)
  for(const a of centres(3,x,9.192))light(f,p,a,15.559,3.612,6.383,white)
  cornice(f,p,h)
  return
 }
 if(plain&&at(f,s.bearing)){
  cornice(f,p,h)
  for(const a of centres(2,x,w*.428)){
   for(const y of [4.387,16.078]){
    light(f,p,a,y,3.717,6.414,white,3,4)
    shutters(f,p,a,y,3.717,6.414,black)
   }
  }
 }else{
  clapboard(f,p,white)
  cottageSide(f,p,white,10.431,plain?black:null)
 }
}

export function drawDivinity(f,p,s){
 switch(f.row){
  case 9661:modern(f,p);break
  case 9732:jewett(f,p);break
  case 9802:carriage(f,p);break
  case 9549:case 9550:case 9447:bryant(f,p,s);break
  default:return false
 }
 return true
}
