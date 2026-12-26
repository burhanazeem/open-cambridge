import {centres, iron, granite, limestone, white, pair, green, bronze, rail, ledge, doorway, porticoColumn, pediment} from './district-harvard-stone.mjs'
import {arc, archTrim, arched, roundHead, disk, stroke} from './district-stonework.mjs'
export {centres, iron, granite, limestone, white, pair, green, bronze, rail, ledge, doorway, porticoColumn, pediment, arc, archTrim, arched, roundHead, disk, stroke}
export const black=0x242d32, warm=0xe4d2ac, recess=0x40332e, slate=0x53575d, brass=0xd0a360
export const at=(f,angle,tolerance=3)=>Math.abs(((f.bearing-angle+540)%360)-180)<tolerance
export const close=f=>f.fine&&f.dist<(f.mobile?66:122)
export const clamp=(x,lo,hi)=>Math.max(lo,Math.min(x,hi))
export const layout=(width,pitch)=>Math.max(1,Math.round(width/pitch))
export const grade=(f,x=f.w/2,z=1)=>clamp(f.rise?.(x,z)??0,-2,4.5)

// Coordinates are in the supporting frame, even at the ends of a bay
// projecting at an angle. Positive turn carries its right edge into the wall.
export function offset(p,x,y,z,turn=0){
 const a=Math.cos(turn),b=Math.sin(turn)
 const pos=(u,v,d)=>[x+u*a+b*d,y+v,z-u*b+a*d]
 return {
  box(u,v,d,w,h,t,c,r=0,s=0){p.box(...pos(u,v,d),w,h,t,c,r,turn+s)},
  glass(u,v,d,w,h,k=1,seed=null,s=0){p.glass(...pos(u,v,d),w,h,k,seed,turn+s)},
  sign(u,v,d,w,h,title,bg,fg,s=0){p.sign(...pos(u,v,d),w,h,title,bg,fg,turn+s)},
  column(u,v,d,w,h,c){p.column(...pos(u,v,d),w,h,c)},
  form(path,d,c,plane='wall'){
   const proj=plane==='plan'||Math.abs(a)>=Math.abs(b)?plane:plane==='side'?'wall':'side'
   p.form(path.map(([u,v,q=0])=>pos(u,v,d+q)),0,c,proj)
  }
 }
}

// A painted panel needs two triangles. Reserve solid geometry for the
// projecting stone, wooden shutters, sill and deepest parts of the reveal.
export function panel(p,x,y,z,w,h,c){
 p.form([[x-w/2,y],[x+w/2,y],[x+w/2,y+h],[x-w/2,y+h]],z,c)
}

export function shutters(f,p,x,y,w,h,c=green){
 for(const d of pair){
  const l=w*.438,a=x+d*(w*.5+l*.5+.29)
  if(!f.fine){ if(f.dist<285)panel(p,a,y,.114,l,h,c); continue}
  p.box(a,y,.163,l,h,.247,c)
  if(!close(f))continue
  const fill=c===green?0x102723:0x222328
  for(const r of [.045,.54])panel(p,a,y+h*r,.3,l*.767,h*.41,fill)
  if(!f.mobile&&f.dist<73)
   for(let k=1;k<18;k++)if(k!==9)panel(p,a,y+h*k/18,.326,l*.744,h*.024,c)
  for (const k of [.15,.83])p.box(a+d*l*.39,y+h*k,.337,.31,.079,.09,iron)
 }
}

// w and h measure the glazed opening. The backing, sash and frame are
// at different depths, so neighboring colored fields never share a plane.
export function light(f,p,x,y,w,h,trim=white,nx=2,ny=2,kind=0,seed=null){
 if(w<.45||h<.6)return
 const foot=Math.min(.205,w*.073)
 if(f.fine)panel(p,x,y-foot-.107,.059,w+2*foot+.27,h+2*foot+.235,recess)
 if(f.dist<(f.mobile?255:392))panel(p,x,y-foot,.125,w+2*foot,h+2*foot,trim)
 p.glass(x,y,.155,w,h,kind,seed)
 if(!f.fine)return
 const near=close(f)
 if(near){
  for(const d of pair)p.box(x+d*(w+foot)*.5,y-foot,.166,foot,h+foot*2,.186,trim)
  p.box(x,y+h,.177,w+.157,foot,.202,trim)
 }
 p.box(x,y-foot-.152,.18,w+foot*3.53,.196,.59,trim)
 if(!nx||!ny)return
 const hv=near?ny:Math.min(ny,2),cols=near?nx:w>4.7?Math.min(nx,2):1
 for(let i=1;i<hv;i++)panel(p,x,y+i*h/hv-.046,.187,w,i*2===hv?.142:.073,trim)
 for(let i=1;i<cols;i++)panel(p,x-w*.5+i*w/cols,y,.197,w/cols<1.4?.074:.101,h,trim)
}

export function lintel(f,p,x,y,w,c=limestone,depth=.58,keystone=true) {
 p.form([[x-w/2,y],[x+w/2,y],[x+w/2+.31,y+depth],[x-w/2-.31,y+depth]],.148,c)
 if(!f.fine)return
 if(keystone){
  p.form([[x-.34,y-.124],[x+.34,y-.124],[x+.47,y+depth+.151],[x-.47,y+depth+.151]],.223,c)
 }
 p.box(x,y+depth-.084,.156,w+.76,.096,.353,c)
}

export function cornice(f,p,y,trim=white,band=bronze,t=1,depth=1.16){
 const {w}=f,x=w*.5
 p.box(x,y-1.39*t,.15,w,1.26*t,.441,trim)
 p.box(x,y-1.57*t,.21,w,.231*t,.741,band)
 p.box(x,y-.399*t,.24,w,.198*t,depth*.76,band)
 p.box(x,y-.235*t,.318,w+.142,.252*t,depth,trim)
 if(!close(f)||w<4.8)return
 const n=layout(w,1.725*t)
 for(const a of centres(n,x,w/n))p.box(a,y-.858*t,.499,.305*t,.446*t,depth*.34,trim)
}

export function lamp(f,p,x,y,z=.46,w=.65){
 if(!f.fine)return
 p.box(x,y+.23,.215,w*.53,.89,.39,black)
 p.box(x,y+.08,z,w,1.07,w,0xf1d6a0)
 for(const d of pair)p.box(x,y+(d>0?1.055:0),z,w+.203,.151,w+.203,black)
 if(close(f)) {
  for(const d of pair)p.box(x+d*(w*.5),y,z+w*.48,.069,1.17,.069,black)
  p.column(x,y+1.18,z,w*.32,.19,black)
 }
}

// Grade can differ from the model base. Short doorstep profiles meet the
// measured threshold, while the bottom course extends into the street slope.
export function stair(f,p,x,y,w,depth=Math.min(5.2,y*1.48+.72),rails=false,c=granite){
 const floor=grade(f,x,depth)
 const lift=y-floor
 if(lift<=.07)return
 const n=clamp(Math.ceil(lift/.64),1,f.fine?13:4)
 for(let i=0;i<n;i++) {
  const dz=depth*(i+1)/n,lo=y-lift*(i+1)/n
  const foot=i===n-1?1.38:0
  p.box(x,lo-foot,dz/2,w,lift/n+foot,dz,c)
  if(f.fine)p.box(x,lo+lift/n-.14,dz,w+.076,.14,.217,limestone)
 }
 if(!rails||n<2)return
 for(const side of pair){
  const pen=offset(p,x+side*w*.466,0,0,Math.PI/2)
  rail(pen,-depth,floor+3.29,0,y+3.29,0,.107,.114,black)
  const count=layout(depth,f.fine?.57:2.9)
  for(let j=0;j<=count;j++){
   const u=j/count
   pen.box(-u*depth,y-lift*u-.25,0,.092,3.56,.092,black)
  }
 }
}

// A full pane above a turned front door with curved fanlight bars.
export function fan(p,f,x,y,r,rise,c=white){
 arched(p,x,y,.316,r,rise,y,0x443d32)
 archTrim(p,x,y,.359,r,rise,.213,c)
 p.box(x,y-.135,.29,2*r+.28,.167,.336,c)
 if(!f.fine)return
 for(let i=1;i<7;i++){
  const q=i*Math.PI/7
  stroke(p,x,y,x+r*Math.cos(q),y+rise*Math.sin(q),.376,.082,c)
 }
}

import {shopRow} from './district-shop.mjs'

// The north and south ends of the garage differ by five feet. The city
// building remains level. Seat each door on the terrain at its own sill,
// shortening or lengthening only that shop's fascia. The shallow stone
// kickplate buries the small residual step at the downhill edge.
export function shops(f,p,top,items,start=.16,width=f.w-.32) {
 const sum=items.reduce((a,[n])=>a+n,0)
 if(f.base||top<9.4||items.some(([n])=>width*n/sum<8.5))return false
 for (const [i,item] of items.entries()){
  const w=item[0]*width/sum,m=start+w/2
  const d=Math.min(w*.37,w>30?6.47:3.82)
  const hand=(f.row+i)%3
  const x=w>17&&hand===1?m:start+(hand===0?.76+d/2:w-.76-d/2)
  const y=clamp(f.rise?.(x,.7)??0,-6,Math.min(5.1,top-9.36))
  const low=Math.min(y,f.rise?.(start,1)??0,f.rise?.(start+w,1)??0)-.46
  p.box(m,low,.178,w,y-low+.21,.398,granite)
  shopRow({...f,row:f.row+i},offset(p,0,y,0),top-y,[item],start,w)
  start+=w
 }
 return true
}
