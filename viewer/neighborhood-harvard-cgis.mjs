// Terracotta and its timber neighbors on Cambridge Street. Both long arcs
// have individual survey facets, including the invisible upper wall on
// the far side of the low wing. Avoid bridging between the real roofs.
import {at,close,offset,layout,centres,pair,grade,panel,light,shutters,lintel,cornice,lamp,stair,
 white,black,iron,green,slate,limestone,granite,bronze,ledge,doorway,porticoColumn,pediment
} from './neighborhood-harvard-joinery.mjs'
import {clapboard,cottageSide,porchRail} from './neighborhood-harvard-cottages.mjs'
import {path,porch} from './neighborhood-harvard-courts.mjs'
import {doors} from './neighborhood-harvard-story.mjs'

const terra=0xc58b59,silver=0x969c9b,glaze=0x527587
const school={use:'academic',roof:0xb6aca0,upper:true,section:true,blank:true,kind:'concrete',tone:terra,floors:4}
const wood={...school,kind:'wood',minH:5.5,minW:3.16,floors:2,roof:slate}
export const cgis={
 8129:{...school,id:'299-11',name:'CGIS · Knafel Building',bearing:189.59,frontWidth:73.74},
 7849:{...school,id:'325-6',name:'CGIS · South Building',bearing:9.75,frontWidth:69.87},
 8003:{...wood,id:'299-12',name:'1727 Cambridge',tone:0xad9b88,bearing:190.57,frontWidth:11.61,crown:[32.13,0x975338,'brick']},
 8006:{...wood,id:'320-12',name:'1717 Cambridge',tone:0xd6ccb4,bearing:189.03,frontWidth:45.81,roof:0x575557},
 7870:{...wood,id:'323-3',name:'1746 Cambridge',tone:0xcfc3a4,bearing:9.94,frontWidth:11.66,crown:[33.78,0x864f3b,'brick']},
 7739:{...school,id:'325-4',name:'Broadway Garage',bearing:212.6,frontWidth:35.9,tone:0xb2aea4,upper:false,floors:5,use:'office',roof:0x757570},
 7814:{...school,id:'325-2',name:'1716 Cambridge',bearing:9.9,frontWidth:66.1,tone:0xa45139,kind:'brick',use:'residential',roof:slate,upper:false},
}

function courses(f,p,left,w,h,dy=0){
 if(!f.fine)return
 const rows=layout(h,.754)
 for(let i=1;i<rows;i++){
  const y=dy+h*i/rows
  panel(p,left+w/2,y,.043,w,.073,0x815538)
  if(close(f)&&!f.mobile)panel(p,left+w/2,y+.086,.044,w,.082,0xe1aa74)
 }
 if(close(f)){
  const count=layout(w,5.184)
  for(let k=1;k<count;k++) panel(p,left+k*w/count,dy,.045,.041,h,0x895b3b)
 }
}

function ribbon(f,p,left,w,h,n,seed){
 // Minimize breaks at facet joins. The shadow behind the waist rail
 // and fine vertical cable lines are distinct from the outer metal cap.
 const step=w/layout(w,6.334)
 const count=Math.round(w/step)
 panel(p,left+w*.5,0,.053,w,h,glaze)
 for(let j=0;j<n;j++){
  const y=h*j/n,t=h/n
  if(f.dist<285){
   for(const a of centres(count,left+w*.5,step)){
    p.glass(a,y+.125,.136,step-.084,t-.254,5,seed+j)
    if(f.fine)p.box(a+step*.5-.04,y,.142,.117,t,.163,silver)
   }
  }else p.glass(left+w*.5,y+.117,.112,w-.06,t-.21,5,seed+j)
  p.box(left+w*.5,y,.132,w,.196,.33,silver)
  if(f.fine){
   panel(p,left+w*.5,y+.196,.169,w,.876,0x405365)
   p.box(left+w*.5,y+2.85,.217,w,.158,.242,silver)
  }
 }
 p.box(left+w*.5,h-.384,.139,w,.422,.361,silver)
}

function office(f,p,x,y,w,h,seed,grade){
 p.box(x,y-.31,.078,w+.97,h+.625,.181,bronze)
 p.glass(x,y,.206,w,h,5,seed)
 if(!f.fine)return
 p.box(x,y-.28,.222,w+.523,.266,.666,silver)
 p.box(x,y+h,.27,w+.538,.29,.731,0x9c663e)
 p.box(x,y+(grade?h*.37:1.53),.306,w,.153,.256,silver)
 if(w>5)p.box(x,y,.277,.129,h,.19,silver)
 for(const d of pair)p.box(x+(w/2+.181)*d,y-.24,.253,.277,h+.54,.773,0xb0744b)
}

function centre(f,p){
 const {h,w,base}=f,x=w/2
 const north=f.row===8129
 if(base>50){
  f.tone=0x91877a
  if(f.fine)for(let k=1;k<5;k++)panel(p,x,h*k/5,.041,w,.147,0x514940)
  return
 }
 if(base>21||w<15&&h>42){
  ribbon(f,p,0,w,h,base?2:4,north?27:69)
  return
 }
 const side=h>40&&!f.front
 const high=h>40
 const lo=f.front?w*.211:0
 const hi=f.front?w*.594:w
 const rows=high?4:2
 const pitch=high?h/4:h/2
 const n=f.front?2:layout(w,11.39)
 const dx=(hi-lo)/n
 panel(p,x,-2.216,.052,w,3.284,granite)
 courses(f,p,lo,hi-lo,h)
 for(const [k,a]of centres(n,(lo+hi)*.5,dx).entries()){
  if(side&&k===0)continue
  for(let j=0;j<rows;j++){
   const bottom=j*pitch+(j===0?2.197:1.766)
   office(f,p,a,bottom,dx*.548,pitch*(j===0?.701:.737),k*4+j+f.row,j===0)
  }
 }
 if(f.front){
  ribbon(f,p,0,lo,h,4,north?27:69)
  // Entrance shadow painted onto the closed main wall. Short projecting
  // returns and stepped soffits suggest the full depth of the slot.
  const a=(hi+w)/2,b=w-hi
  const edge=w-5.58,span=edge-hi,d=(hi+edge)/2
  const y=grade(f,d,.672)+.064
  panel(p,a,-.747,.051,b,h+.75,0x493933)
  if(f.fine){
   for(let j=0;j<4;j++) {
    const start=j*pitch
    p.glass(d,start+.094,.128,span-.347,pitch-.275,5,47+j)
    for(const k of centres(3,d,span/4))p.box(k,start,.213,.094,pitch,.161,0x696e72)
    for(const r of [0,2.631])p.box(d,start+r,.236,span,.135,.166,silver)
   }
  }else p.glass(d,.571,.136,span,h-1.627,5,47)
  p.box(w-2.79,-2.21,1.63,5.58,h+2.211,3.452,0xa86940)
  courses(f,offset(p,0,0,3.352),edge,5.58,h)
  p.box(a,h-1.81,1.642,b,1.81,3.663,terra)
  p.box(a,h-1.974,1.576,b,.174,3.441,0x4a3831)
  p.box(hi-.21,0,1.211,.446,h,2.719,terra)
  // A darker inner level carries two glazed doors beneath the tall screen.
  const entry=offset(p,0,0,.402)
  doors(f,entry,d,y,span-.553,Math.max(9.54,pitch-y-.676),null,1.662)
  path(p,d,span,17.112)
 }
 p.box(x,h-.175,.152,w,.265,.37,silver)
}

function dormer(f,p){
 const {w,h}=f,x=w/2
 if(w<3.13||h<3.96)return
 if(w>8.1)return
 f.tone=white;f.kind='wood'
 if(h>8.36&&f.row===8003&&w>5){f.tone=slate;return}
 const glassW=Math.min(w*.744,4.358)
 light(f,p,x,.483,glassW,h-1.341,white,w>5.166?2:1,2)
 const centred=at(f,189,19)&&w>5.67
 if(centred)pediment(p,f,x,h-.235,w+.534,1.754,.338,white,white)
 else cornice(f,p,h,white,slate,.532,.918)
}

function woodNeighbor(f,p){
 const {w,h,base}=f,x=w/2
 const frame=f.row===7870?0x697063:white
 if(f.front){
  if(f.row===8006){
   const y=4.668
   p.box(x,-1.076,.295,w,y+1.076,.723,0x715447)
   panel(p,x,y,.058,w,h-y,0x8c8068)
   doorway(p,f,x,y,5.446,7.989,0x513030,white,2)
   stair(f,p,x,y,8.578,7.284,true)
   path(p,x,7.017,17.98,7.014)
   for(const d of pair){
    light(f,p,x+3.514*d,y+.821,1.037,6.778,white,1,5)
    for(const a of centres(2,x+d*13.587,8.91))light(f,p,a,5.911,3.053,6.874,white,2,4)
    porchRail(f,p,x+d*13.752,y,1.121,w*.415)
   }
   for(const a of centres(6,x,(w-1.145)/5)) porticoColumn(p,f,a,y-.077,1.238,.759,h-y-.762)
   p.box(x,h-1.083,.744,w,1.072,2.458,white)
   cornice(f,p,h,white,limestone,.897,2.986)
  }else{
   clapboard(f,p,frame,2.236)
   const t=f.row===8003
   panel(p,x,2.171,.05,w,t?8.113:10.052,t?0x827564:0xa09679)
   porch(f,p,x,t?1.762:3.437,t?8.62:9.483,t?8.413:8.661,t?1.759:3.911,0x574438,frame,t?1:0)
   path(p,x,5.826,t?10.23:13.722,t?3.81:5.832)
   if(!t)light(f,p,x,16.228,3.791,6.477,frame)
   if(!t)for(const d of pair)light(f,p,x+d*3.841,4.871,1.672,6.318,frame,1,3)
  }
 }else if(base>21)dormer(f,p)
 else if(base&&f.row===8006&&w>40){
  for(const a of centres(5,x,w/5)){
   light(f,p,a,.261,3.17,6.337,white,2,4)
   shutters(f,p,a,.261,3.17,6.337,black)
  }
  cornice(f,p,h,white,bronze)
 }else if(base&&f.row===8003&&w>8.41&&w<9.42){
  for(const a of centres(2,x,3.399))light(f,p,a,.227,2.584,5.891,white)
  cornice(f,p,8.976)
  light(f,p,x,10.022,4.374,5.129,white)
  pediment(p,f,x,h-.146,w+.473,2.147,.327,white,white)
 }else if(!base){
  clapboard(f,p,frame)
  if(w<7.61&&h>20){
   for(const y of [3.729,h-8.718]){
    const n=w>5.83&&f.row===8003?2:1
    for(const a of centres(n,x,2.719))light(f,p,a,y,Math.min(w*.61,n===2?2.38:3.536),6.017,frame,1,2)
   }
  }else if(w>=7.61)cottageSide(f,p,frame,10.174,f.row===8006?black:null)
 }
}

function garage(f,p){
 const {w,h}=f,x=w/2
 const spire=h>51
 if(spire){
  if(at(f,117,10)||at(f,207,8)){
   for(let i=1;i<6;i++)light(f,p,x,8.831*i,w*.619,4.479,silver,1,1,4)
  }
  p.box(x,h-.38,.273,w,.442,.729,white)
  return
 }
 if(w<10)return
 const pitch=(h-.221)/5
 const broadway=at(f,208,12)
 if(broadway&&w>17){
  p.box(x,h-.558,.27,w,.615,.689,granite)
  for(let k=1;k<5;k++)panel(p,x,pitch*k,.036,w,.078,0x867f76)
  return
 }
 const count=layout(w,22.189),step=w/count
 for(let j=0;j<5;j++){
  const y=pitch*j
  panel(p,x,y,.053,w,pitch,iron)
  p.box(x,y-.164,.197,w,.347,1.087,0x918a7f)
  p.box(x,y+pitch-2.813,.261,w,2.857,1.263,0xb8b3a9)
  if(f.fine){
   p.box(x,y+pitch-3.198,.196,w,.457,.961,0x807868)
   if(j>0)for(const t of [1.7,2.3,2.9])panel(p,x,y+t,.197,w,.091,0x686760)
   for(const a of centres(count,x,step))panel(p,a,y+pitch-3.809,.1,3.083,.17,0xb8a37d)
  }
 }
 for(const a of centres(count+1,x,(w-1.256)/count)){
  p.box(a,-.696,.178,1.257,h+.854,.911,0xaaa593)
  if(f.fine)p.box(a+.431,-.586,.623,.37,h+.497,.529,0x9a948a)
 }
}

function plain(f,p){
 const {w,h}=f,x=w/2
 if(w<5)return
 const n=layout(w,10.417)
 const pitch=w/n
 ledge(p,x,2.66,w,.394,granite)
 ledge(p,x,h-.581,w,.582,limestone)
 for(const [i,a]of centres(n,x,pitch).entries())for(let j=0;j<4;j++){
  const y=4.177+j*10.235
  if(f.front&&i===n-2&&j===0){
   stair(f,p,a,2.977,6.03,4.897,true)
   doorway(p,f,a,2.99,4.386,8.029,0x653730)
   continue
  }
  light(f,p,a,y,3.435,6.017,white,2,2)
  ledge(p,a,y-.442,4.057,.299,limestone)
 }
}

export function drawCgis(f,p){
 switch(f.row){
  case 8129:case 7849:centre(f,p);break
  case 7739:garage(f,p);break
  case 7814:plain(f,p);break
  case 8003:case 8006:case 7870:woodNeighbor(f,p);break
  default:return false
 }
 return true
}
