// The changing scale across Mifflin Place, from the little three-decker
// to Waverley Hall, the turn at No. 1 and the office wings on Story.
import {at,layout,centres,pair,close,clamp,offset,panel,grade,light,lamp,lintel,doorway,stair,cornice,shutters,
white,green,black,slate,granite,limestone,warm,bronze,brass,iron,arched,archTrim,stroke,disk,fan} from './neighborhood-harvard-joinery.mjs'

const shell={kind:'brick',use:'office',roof:0x706c65,blank:true,upper:true,section:true}
const tacWall={...shell,kind:'concrete',floors:5,bearing:327.5,frontWidth:74,tone:0xb6ab99}
export const story={
 16985:{...tacWall,id:'355-2',name:'TAC · Brattle end'},
 16983:{...tacWall,id:'355-3',name:'TAC · Story Street wing'},
 16982:{...shell,id:'355-5',name:'14 Story Street',kind:'concrete',floors:5,tone:0xa0998a,bearing:327,frontWidth:54.6},
 16748:{...shell,id:'355-7',name:'125 Mount Auburn Street',tone:0x9d503a,bearing:206.21,frontWidth:29.95,floors:5},
 7299:{...shell,id:'355-10',name:'One Mifflin Place',tone:0x92513c,bearing:206.38,frontWidth:92.78,floors:4},
 7319:{...shell,id:'355-9',name:'5 Mifflin Place',tone:0xb0ab86,kind:'wood',use:'residential',bearing:145.96,frontWidth:28.42,floors:3},
 16738:{...shell,id:'355-12',name:'40 Brattle · Mifflin wing',tone:0x904634,bearing:326.63,frontWidth:44.45,floors:6},
 15642:{...shell,id:'355-13',name:'Waverley Hall',use:'residential',tone:0xb39770,bearing:206.14,frontWidth:25.95,floors:6}
}

const charcoal=0x333336, silver=0x787973, ledge=0xb2aa99, nickel=0xb4ac9b, gold=0xd9b877, gray=0x7b766c
export function sashBand(f,p,x,y,w,h,columns,finish=charcoal,mid=.63,display=false) {
 const n=Math.max(1,columns),pitch=w/n
 panel(p,x,y,.054,w,h,finish)
 if(f.fine||f.dist<278) {
  for(const a of centres(n,x,pitch))p.glass(a,y+.14,.116,pitch-.165,h-.28,display?8:1)
 }else p.glass(x,y+.14,.116,w-.21,h-.28,display?8:1)
 if(!f.fine)return
 for(const a of centres(n+1,x,pitch))p.box(a,y,.182,.158,h,.264,finish)
 if(mid>0)p.box(x,y+h*mid,.186,w,.172,.213,finish)
 p.box(x,y-.153,.185,w+.27,.167,.53,finish)
}

export function doors(f,p,x,y,w,h,num,canopy=4.3){
 const d=Math.min(6.68,w-.65)
 panel(p,x,y,.131,w,h,charcoal)
 const width=w*.5-d*.5-.29
 if(width>.62)for(const sign of pair)p.glass(x+sign*(d*.5+width*.5+.117),y+.34,.157,width,7.8,8)
 for(const sign of pair){
  p.glass(x+sign*d*.25,y+.17,.197,d*.5-.209,7.98,9)
  p.box(x+sign*.476,y+2.77,.346,.126,1.78,.336,brass)
  p.box(x+sign*w*.5,y,.274,.237,h,.352,silver)
 }
 p.box(x,y+8.15,.238,w,.39,.43,silver)
 if(h>9.17)p.glass(x,y+8.63,.171,w-.293,h-8.76,1)
 p.box(x,y+h-.377,canopy*.5,w+.66,.371,canopy,charcoal)
 if(f.fine)for(const sign of pair)p.box(x+sign*w*.259,y+h-.43,canopy*.613,.45,.135,.45,warm)
 if(num)p.sign(x,y+8.765,.253,Math.min(6.2,w-.25),1.1,num,null,white)
}

function tac(f,p){
 const {w,h,row,base}=f,x=w/2,annex=row===16982
 if(w<4.6)return
 if(row===16983&&w<6.4&&at(f,328)&&!base){
  // The junction is set ten feet behind the two 74 ft wings. Keep
  // the approach within the gap measured between the return walls.
  const y=grade(f,x,12)+1.58
  doors(f,p,x,y,w-.368,10.6,'8',14.2)
  stair(f,p,x,y,w-.236,12.53,true)
  p.apron?.([[.04,11],[w,11],[w,23],[0,23]])
  sashBand(f,p,x,y+10.8,w-.34,h-y-11.29,1)
  for(let i=2;i<=5;i++)p.box(x,11.54*i,.158,w,1.28,.33,charcoal)
  return
 }
 const main=f.front&&!annex
 const n=layout(h,11.97),height=(h-.67)/n
 const count=main?4:layout(w,annex?17.97:18.47),step=w/count
 const pier=annex?.99:1.36
 const face=annex?0x8b8374:ledge
 if(annex&&f.front){
  panel(p,x,.25,.032,w,h-.279,charcoal)
  for(let i=1;i<n;i++){
   const y=i*height
   for(const a of centres(10,x,w/10))p.glass(a,y+.398,.101,w/10-.102,height-1,5)
   p.box(x,y-.371,.272,w,.775,.483,limestone)
  }
  const b=grade(f)+.275
  doors(f,p,x,b,16.4,height-b-.57,'14',4.226)
  for(const d of pair)sashBand(f,p,x+d*17.716,.411,17.21,height-1.745,3,charcoal,.704)
  p.box(x,height-.456,2.11,w+.142,.863,4.277,limestone)
  stair(f,p,x,b,16,1.56)
  return
 }
 for(let i=0;i<n;i++){
  const y=i*height
  for(const [k,a]of centres(count,x,step).entries()){
   const span=step-pier-.69,hh=height*(annex?.799:.661)
   const bottom=y+height*(annex?.125:.212)
   sashBand(f,p,a,bottom,span,hh,layout(span,annex?5.1:4.04),charcoal,annex?.74:.589)
   if(f.fine) {
    p.box(a,bottom-.31,.225,span+.483,.29,.688,gray)
    if(!annex)for(const s of pair)p.box(a+s*(span/2+.139),bottom,.151,.29,hh,.441,gray)
   }
  }
  p.box(x,y+height-(annex?.795:.359),.131,w,annex?.79:.3,.41,face)
  if(!annex&&f.fine){
   p.box(x,y+height-.53,.186,w,.106,.433,gray)
   p.box(x,y+1.3,.103,w,.147,.28,gray)
  }
 }
 for(const a of centres(count+1,x,step))p.box(clamp(a,pier*.5,w-pier*.5),-.079,.303,pier,h-.59,annex?.874:.726,face)
 if(!base)p.box(x,-1,.081,w,1.31,.433,granite)
 p.box(x,h-.634,.273,w,.635,.748,silver)
}

function mifflin(f,p){
 const {w,h}=f,x=w/2
 if(f.base){
  if(w>6)panel(p,x,h*.24,.092,w*.72,h*.57,gray)
  return
 }
 const bend=at(f,178,24)&&w<6.2
 if(w<4.8||h<49)return
 const n=layout(w,19.3),t=w/n
 const display=at(f,182,4)&&bend
 const glass=0x372f2f
 if(display){
  const threshold=grade(f)+1.27
  doors(f,p,x,threshold,w-.22,11,'',2.81)
  stair(f,p,x,threshold,w-.108,3.51)
  p.apron?.([[-1.8,3],[w+1.8,3],[w+1,13],[-1,13]])
 }else{
  for(const a of centres(n,x,t))sashBand(f,p,a,1.16,t-(bend?.17:2),12.7,layout(t,5.8),glass,.712,true)
 }
 p.box(x,13.61,.52,w+.27,3.19,1.334,limestone)
 p.box(x,16.6,.66,w+.28,.258,1.76,ledge)
 for(let i=0;i<3;i++){
  const y=17.61+i*13.69
  for(const a of centres(n,x,t)){
   const width=t-(bend?.122:1.59)
   sashBand(f,p,a,y,width,9.42,bend?1:layout(width,5.71),glass,0)
  }
  p.box(x,y-.433,.352,w+.181,.413,.809,limestone)
  if(i===0||f.fine)p.box(x,y+9.68,.207,w+.136,.302,.584,0x663926)
 }
 if(!bend){
  for(const a of centres(n+1,x,t)){
   const pos=clamp(a,.84,w-.84)
   p.box(pos,-1,.704,1.674,17.28,1.801,limestone)
   p.box(pos,1.56,.757,1.72,.363,1.837,gray)
   if(f.fine){
    p.box(pos,8.72,1.661,.495,.777,.24,0x544a3c)
    p.box(pos,8.61,1.824,.43,.653,.259,warm)
    p.box(pos,17.03,.482,.807,39.82,1.119,0x743d2c)
   }
  }
 }else{
  p.box(x,27.08,.676,w+.6,.672,1.814,limestone)
  p.box(x,27.76,.535,w+.466,2.918,1.44,0x92503b)
  p.box(x,30.66,.697,w+.595,.412,1.639,limestone)
  if(display){
   // Slightly chord the lettering over the stepped arc. At each edge
   // it meets the band and stays clear of the neighboring piers.
   p.box(x,13.61,.884,12.5,3.03,1.001,limestone)
   p.sign(x,14.48,1.406,11.92,1.37,'ONE MIFFLIN PLACE',null,glass)
  }
 }
 p.box(x,h-.77,.357,w+.222,.773,.83,limestone)
}

function corner(f,p){
 const {w,h,base,row}=f,x=w/2
 const brattle=row===16738
 if(!brattle&&w<5.7&&h>60&&[230.3,255.9,293.6].some(a=>at(f,a,1))){
  panel(p,x,-.86,.11,w+.074,25.75,gray)
  for(let i=0;i<5;i++){
   const b=i*12.32+2.48
   p.glass(x,b,.182,w-.103,8.737,i===0?8:5)
   p.box(w-.047,b,.269,.157,8.78,.247,0xbec1bd)
   p.box(x,b+6.941,.251,w,.177,.164,0xbec1bd)
   p.box(x,b-.275,.255,w+.263,.297,.554,0xc3b7a8)
  }
  p.box(x,h-.751,.31,w+.517,.76,1.041,limestone)
  return
 }
 if(base>60||w<5.18)return
 const upper=base>11
 const first=brattle?14.47:13.86,level=brattle?5:4
 if(!brattle&&!upper&&at(f,206))panel(p,x,.02,.044,w,Math.min(h-.02,14.11),0xaa9e8a)
 if(!upper){
  const n=layout(w,14.8),pitch=w/n
  for(const [i,a]of centres(n,x,pitch).entries()){
   if(f.front&&i===Math.floor(n/2)){
    const y=grade(f,a)+.265
    doors(f,p,a,y,pitch-1.96,first-y-1.02,brattle?'40':'125',brattle?3.4:5)
    if(!brattle){
     for(const d of pair){
      p.box(a+d*(pitch*.5-.871),y,.34,.21,first-y-1.36,.377,0xaaa99e)
      disk(p,a+d*(pitch*.5-.461),y+7,.367,.383,0x746452,13)
      disk(p,a+d*(pitch*.5-.461),y+7,.381,.274,warm,13)
     }
    }
    stair(f,p,a,y,pitch-1.38,1.19)
    p.apron?.([[a-pitch/2,0],[a+pitch/2,0],[a+pitch/2,14],[a-pitch/2,14]])
   }else sashBand(f,p,a,1.46,pitch-1.37,first-2.58,layout(pitch,5.79),brattle?charcoal:0x94958a,.722,true)
  }
  p.box(x,first-.723,.19,w,.679,.622,brattle?granite:limestone)
 }
 if(h<20)return
 const y0=upper?0:first
 const n=layout(w,brattle?11.74:10.61),t=w/n,q=(h-y0-.95)/level
 for(let i=0;i<level;i++){
  const y=y0+i*q
  for(const a of centres(n,x,t)) {
   const span=t*(brattle?.685:.738),bottom=y+q*.217,high=q*.677
   sashBand(f,p,a,bottom,span,high,span>5?2:1,brattle?0x354441:0xaab0a8,brattle?.715:.408)
   if(f.fine){
    if(brattle)p.box(a,bottom+high,.191,span+.67,.48,.5,0x733828)
    p.box(a,bottom-.26,.197,span+.698,.24,.499,brattle?0xb19e83:0xb27557)
   }
  }
  p.box(x,y+q-.593,.079,w,.244,.282,brattle?0x783626:0x7e3b2b)
 }
 p.box(x,h-1.36,.114,w,1.29,.413,brattle?0x793d31:0xac6449)
 p.box(x,h-.34,.271,w,.364,.724,brattle?granite:limestone)
}

function waverley(f,p){
 const {w,h}=f,x=w/2
 if(w<5.8||f.base||h<50)return
 const street=at(f,206,4),n=layout(w,8.89),t=w/n
 const q=(h-3.91)/6,trim=0x3e3c38
 // Two rusticated stories below four buff masonry stories. The
 // projecting wings stop at a seven-foot-wide recessed lightwell.
 const stone=0xb5aea0,shadow=0x81796b
 const dado=1.1+2*q
 panel(p,x,-.66,.037,w,dado+.74,stone)
 if(f.fine){
  for(let i=0;i<17;i++){
   const y=dado*i/17
   panel(p,x,y,.066,w,.043,shadow)
  }
 }
 if(f.front){
  const a=29.54
  // The two brick cheeks carry the narrow entrance arch and leave
  // the upper well free. A pair of small colored panes on each flank.
  const d=grade(f,a)+.711,b=d+8.24
  arched(p,a,b,-.58,3.39,3.203,d-.68,stone)
  doorway(offset(p,0,0,-.61),f,a,d,5.78,8.21,0x405449,stone,2)
  fan(offset(p,0,0,-.53),f,a,b,2.903,2.55,trim)
  archTrim(p,a,b,.17,3.044,2.78,.706,shadow)
  for(const side of pair)p.box(a+side*3.59,-1,-.149,.797,b+1,1.45,stone)
  p.box(a,b+3.16,-.312,7.621,.976,1.211,stone)
  p.box(a,b+3.979,.235,7.87,.277,.711,shadow)
  stair(f,p,a,d,6.36,1.828)
  p.apron?.([[a-3.9,1],[a+3.9,1],[a+3.9,13],[a-3.9,13]])
 }
 for(let i=0;i<6;i++){
  const y=1.11+i*q
  for(const a of centres(n,x,t)){
   const span=Math.min(street?5.184:4.58,t*.585)
   const high=q*(i<2?.626:.655),bottom=y+q*(i<2?.089:.146)
   light(f,p,a,bottom,span,high,trim,1,2,0)
   if(w<9&&i>1&&f.fine){
    for(let j=0;j<5;j++){
     const A=a+(j-2)*span/5
     panel(p,A,bottom+high-.872,.223,span*.181,.712,[0x94a89a,0x966347,0xc59967,0x698c94,0xb37c43][(j+i)%5])
    }
    p.box(a,bottom+high-1.031,.204,span,.116,.126,trim)
   }
   if(i<2){
    const rise=i===0?1.92:2.37
    arched(p,a,bottom+high,.256,span*.5,rise,bottom+high,0x383735)
    archTrim(p,a,bottom+high,.294,span*.5,rise,.584,shadow)
    if(f.fine){
     archTrim(p,a,bottom+high,.307,span*.5+.203,rise+.203,.239,limestone)
     p.box(a,bottom+high,.26,span,.211,.319,trim)
    }
   }else{
    if(f.fine)lintel(f,p,a,bottom+high+.182,span+.018,i===5?0xb69d76:0xa28b68,.793,false)
   }
   if(street)p.box(a,bottom-.37,.264,span+.917,.29,.521,i<2?shadow:limestone)
  }
  if([1,2,5].includes(i)){
   p.box(x,y-.322,.163,w,.519,.523,i<3?shadow:0x9c8666)
   if(f.fine)p.box(x,y+.098,.21,w,.171,.696,stone)
  }
 }
 if(street){
  for(const a of centres(n+1,x,t))p.box(clamp(a,.46,w-.46),h-4.16,.293,.796,2.01,.745,0x7d664b)
  p.box(x,h-3.36,.135,w,.849,.471,0x9f876b)
 }
 cornice(f,p,h,0x826f59,0x473c34,1.54,1.71)
}

function deck(f,p){
 const {w,h}=f,x=w/2,q=(h-2)/3
 if(w<6||f.base)return
 p.box(x,-.661,.13,w,1.964,.359,0x784237)
 const n=f.front?2:layout(w,9.66),step=w/n
 for(let i=0;i<3;i++){
  const y=1.187+i*q
  for(const [j,a]of centres(n,x,step).entries()){
   if(at(f,56)&&w<14&&!i&&!j){
    const sill=grade(f,a)+2.31
    doorway(p,f,a,sill,4.17,8.37,green,white,1)
    stair(f,p,a,sill,5.39,3.8,true)
    p.box(a,sill+8.511,.735,6.07,.644,1.882,white)
   }else light(f,p,a,y+1.86,Math.min(4.33,step*.483),q*.624,white,1,2)
  }
  p.box(x,y+.16,.111,w,.256,.433,white)
 }
 for(const d of pair)p.box(x+d*(x-.279),1.17,.183,.525,h-2.24,.464,white)
 cornice(f,p,h,white,0x788577,1.03,1.46)
}

export function drawStory(f,p){
 switch(f.row){
  case 16985: case 16983: case 16982: tac(f,p);break
  case 16748:case 16738:corner(f,p);break
  case 7299:mifflin(f,p);break
  case 7319:deck(f,p);break
  case 15642:waverley(f,p);break
  default:return false
 }
 return true
}
