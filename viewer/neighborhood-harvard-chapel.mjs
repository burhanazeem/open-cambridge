// Church of the New Jerusalem, west end as seen from Quincy. This is
// the one Old Cambridge entry using an illustrated fallback height.
// Render the roofs only with the matching low, unmeshed City footprint.
// Local x starts at the left west buttress. The porch lies at z ≈ +12,
// nave ridge across z 0…−67, lower chancel ending at z ≈ −91.
import {at,close,pair,centres,offset,grade,panel,stair,archTrim,arched,rail,disk,stroke,
 granite,limestone,bronze,iron,black} from './neighborhood-harvard-joinery.mjs'
const rock=0x685e54, mortar=0x84796c, lime=0xc0ac93, arch=0xb8a384, slate=0x505459
const eave=14.2, ridge=38, crossTop=53
export const chapel={
 8418:{id:'299-4',name:'Swedenborg Chapel',tone:rock,kind:'stone',use:'academic',bearing:279.19666,
  frontWidth:10.637,floors:1,blank:true,sourceHeight:59.1,height:eave,peak:crossTop,roof:slate,minW:3.25}
}

// Flat, broken-edged stones on the projecting parts catch a little more
// light than the mortar. Use the same deterministic palette on both gables.
const field=[0x504b48,0x5e574d,0x75675c,0x625a4e,0x524c4b,0x555451,0x48464a,0x776459]
function rubble(f,p,x,z,w,y,h,gable=false){
 if(!f.fine)return
 const scale=close(f)&&!f.mobile?1:1.617
 let state=567+Math.round(52*w+9*h)
 const rng=()=>((state=Math.imul(16807,state)>>>0)/4294967296)
 for(let a=y;a<y+h-.27;){
  const height=Math.min(y+h-a,(.61+rng()*.574)*scale)
  const span=gable?w*(1-(a+height-y)/h):w
  const right=x+span/2-.04
  for(let b=x-span/2+.047;b<right-.46;){
   const u=Math.min(right-b,(1.06+rng()*1.69)*scale)
   const dx=Math.min(u*.36,(.053+rng()*.265)*scale)
   p.form([[b,a+dx*.56],[b+dx*.56,a+.02],[b+u-dx,a+.055],[b+u-.06,a+height*.29],
    [b+u-dx*.57,a+height-.054],[b+dx,a+height-.068],[b+.063,a+height*.62]],z,field[Math.floor(rng()*field.length)])
   b+=u
  }
  a+=height
 }
}

// Each slope has two horizontal limits, a change of pitch and a distinct
// rear gable. Course lines vary in parallel bands under the lead flashing.
function pitched(f,p,x,front,back,half,y,top,stone=rock,open=false){
 const h=top-y
 if(!open)for(const z of [front,back])p.form([[x-half,y-.161],[x+half,y-.161],[x,top]],z,stone)
 for(const d of pair){
  const l=x+d*half
  p.form([[l,y,front],[x,top,front],[x,top,back],[l,y,back]],0,slate,'plan')
  if(f.fine){
   const n=Math.ceil(Math.hypot(half,h)/1.237)
   for(let k=1;k<n;k++){
    const lo=k/n,hi=lo+.174/n
    const a=l-d*lo*half,b=l-d*hi*half
    const ya=y+lo*h+.042,yb=y+hi*h+.042
    p.form([[a,ya,front],[b,yb,front],[b,yb,back],[a,ya,back]],0,k%3?0x3d4447:0x625a65,'plan')
   }
  }
  p.box(l,y-.337,(front+back)*.5,.418,.481,front-back,0x4b4846)
  rail(p,l,y,x,top,front+.026,.49,.81,0x8a8073)
 }
 p.box(x,top-.116,(front+back)*.5,.49,.256,front-back,0x675b52)
}

function cross(p,x,y,z,h,c,d){
 p.box(x,y,z,d,h,d,c)
 p.box(x,y+h*.624,z,h*.541,d,d,c)
}

function buttress(f,p,x,z,y,w=1.88,d=2.903){
 const a=y*.53,b=y*.296
 for(const [lo,t,depth] of [[-.958,a+.958,d],[a,b,d*.777],[a+b,y-a-b,d*.523]]){
  p.box(x,lo,z+depth*.5,w,t,depth+.282,rock)
  rubble(f,p,x,z+depth+.169,w,lo,t)
  p.box(x,lo+t-.203,z+depth*.5,w+.22,.273,depth+.49,0xab987e)
 }
}

function lancet(f,p,x,sill,head,r,point,panes){
 const t=r>.98?.378:.23
 const detail=f.fine
 arched(p,x,head,.152,r+.177,point+.217,sill,0x2b2727,true)
 arched(p,x,head,.194,r,point,sill+.082,0x39434a,true)
 archTrim(p,x,head,.263,r,point,t,arch,true)
 for(const d of pair)p.box(x+d*(r+t*.5),sill,.24,t,head-sill,.407,arch)
 p.box(x,sill-.419,.204,r*2+2*t+.2,.523,.691,lime)
 if(detail)archTrim(p,x,head,.307,r+.366,point+.388,.146,lime,true)
 if(!detail)return
 const step=2*r/panes
 const colors=[0x343941,0x606456,0x434f5c,0x625344,0x54514e]
 const n=Math.ceil((head-sill)/1.611)
 for(const [i,a]of centres(panes,x,step).entries()){
  const t=head-sill
  for(let j=0;j<n;j++)panel(p,a,sill+t*j/n+.06,.22,step-.145,t/n-.12,colors[(i*7+j*11)%5])
  if(i) p.box(a-step*.5,sill,.269,.186,t,.232,arch)
  if(r>2){
   const z=step*.5
   archTrim(p,a,head,.29,z-.126,z*1.18,.156,arch,true)
   if(close(f))for(let j=1;j<n;j++){
    stroke(p,a-z+.059,sill+t*j/n-.105,a+z-.059,sill+t*j/n+.132,.246,.068,black)
   }
  }
 }
 if(r>2){
  const y=head+r*.738
  for(const d of pair)archTrim(p,x+d*r*.458,y-r*.247,.285,r*.444,point*.408,.172,arch,true)
  disk(p,x,y+.829,.307,.78,arch,22)
  for(let j=0;j<4;j++)disk(p,x+.311*Math.sin(j*Math.PI*.5),y+.829+.311*Math.cos(j*Math.PI*.5),.322,.283,0x2f3946,12)
  for(const d of pair)p.box(x+d*(r-.085),sill-1.199,.351,.747,.884,.923,lime)
 }
}

function bell(f,p){
 const x=21.26
 // Open through the central arch. The two blind side panels and inner
 // reveals are solid, so the bell also reads in profile from Kirkland.
 p.box(x,34.6,-1.529,10.3,4.757,4.165,lime)
 p.box(x,38.437,-1.557,10.616,.756,4.627,arch)
 for(const d of pair){
  const a=x+d*3.928
  p.box(a,39.125,-1.582,2.736,6.478,4.244,lime)
  p.box(a,45.319,-1.644,2.921,.454,4.449,arch)
  p.box(a+d*1.169,39.075,.528,.364,5.498,.617,arch)
  if(f.dist<427){
   arched(p,a,42.588,.581,.616,1.266,40.141,0x706354,true)
   archTrim(p,a,42.588,.639,.616,1.266,.193,limestone,true)
   p.box(a,40.021,.699,1.632,.253,.431,limestone)
  }
  p.box(a,45.762,-1.464,1.628,.545,1.633,arch)
  p.box(a,46.286,-1.464,.845,.538,.842,arch)
  p.box(a,46.799,-1.464,.383,.669,.387,lime)
 }
 pitched(f,p,x,.588,-3.814,4.629,45.636,50.588,lime,true)
 const cheeks=pair.map(d=>Array.from({length:7},(_,i)=>{
   const t=i*Math.PI/18
   return [x+d*2.572*(2*Math.cos(t)-1),43.588+3.7*Math.sin(t)/.8660254]
 }))
 const tympanum=[[x-4.629,45.636],[x,50.588],[x+4.629,45.636],
 [x+2.58,45.524],...cheeks[1],...cheeks[0].slice(0,-1).reverse(),[x-2.58,45.524]]
 for(const z of [.568,-3.823])p.form(tympanum,z,lime)
 for(const z of [.64,-3.914]){
  archTrim(p,x,43.588,z,2.554,3.7,.808,lime,true)
  archTrim(p,x,43.588,z+.038,3.179,4.379,.206,limestone,true)
 }
 // Vault over the bell uses an explicit carved opening through the
 // shallow gable, together with angled stone reveals each side.
 const y0=43.588
 for(const d of pair){
  let a=x+d*2.572,b=y0
  for(const [q,r]of cheeks[d<0?0:1].slice(1)){
   p.form([[a,b,.568],[q,r,.568],[q,r,-3.823],[a,b,-3.823]],0,arch,'plan')
   a=q;b=r
  }
  p.box(x+d*2.648,39.111,.541,.448,4.623,.476,limestone)
 }
 p.box(x,43.774,-1.176,5.363,.339,.432,iron)
 p.box(x,43.033,-1.165,.39,1.227,.466,bronze)
 p.column(x,41.981,-1.172,1.573,1.173,0x594530)
 p.column(x,41.654,-1.172,1.876,.362,bronze)
 p.column(x,41.176,-1.172,2.351,.553,0x493823)
 p.column(x,40.968,-1.172,2.963,.234,bronze)
 p.column(x,40.572,-1.172,.43,.456,0x40342a)
 cross(p,x,50.487,-.644,crossTop-50.487,iron,.159)
 if(f.fine)for(const a of centres(3,x,2.846)){
  p.form([[a-1.167,37.542],[a+1.167,37.542],[a+.864,36.404],[a,35.973],[a-.864,36.404]],.584,arch)
  p.form([[a-.827,37.261],[a+.827,37.261],[a+.552,36.574],[a,36.287],[a-.552,36.574]],.607,limestone)
 }
}
function entrance(f,p){
 const x=21.973,z=12.035,y=Math.max(1.932,grade(f,x,z+5.44)+1.244)
 const q=offset(p,x,0,z)
 panel(q,0,-.544,.01,13.868,14.811,mortar)
 rubble(f,q,0,.063,13.886,-.431,14.587)
 pitched(f,p,x,z+.033,.312,7.264,eave,21.663)
 rubble(f,q,0,.092,14.431,14.167,7.473,true)
 cross(p,x,21.357,z-.127,2.372,lime,.289)
 arched(q,0,9.039,.167,4.916,5.541,y-.237,0x211f20,true)
 for(let j=0;j<4;j++)archTrim(q,0,9.048,.265+j*.109,4.436+j*.251,5.39+j*.252,.294,j%2?arch:lime,true)
 q.box(0,-1,.023,10.58,y+1.064,.503,granite)
 for(const d of pair){
  buttress(f,q,d*6.271,.081,12.481,1.849,2.725)
  for(let j=0;j<4;j++)q.box(d*(4.58+j*.244),y,.208+j*.061,.272,9.062-y,.316,arch)
  q.box(d*5.081,8.725,.402,1.38,.415,.787,lime)
  if(f.fine){
   for(const a of centres(8,d*2.284,.537)){
    q.box(a,y,.361,.095,7.511,.144,black)
    q.box(a,y+7.431,.355,.171,.266,.16,bronze)
   }
  }
  q.box(d*2.228,y+3.712,.428,4.317,.132,.194,iron)
  q.box(d*.106,y,.428,.117,7.656,.187,iron)
 }
 q.box(0,y+7.216,.363,8.727,.123,.331,bronze)
 stair({...f,rise:(a,d)=>f.rise?.(a+x,d+z)??0},q,0,y,9.37,4.759,false)
}

function parish(f,p){
 const {w,h}=f,x=w/2,n=at(f,8.6)?3:2
 f.tone=0x7d7469;f.kind='stucco'
 panel(p,x,-1.21,.063,w,5.294,0x94856e)
 for(const [j,a]of centres(n,x,w/n).entries()){
  const size=w/n*.756
  panel(p,a,4.214,.087,size+.651,8.973,0x403e37)
  if(at(f,279)&&!j){
   p.glass(a,2.68,.199,size-.17,9.749,4)
   p.box(a,2.631,.223,.174,9.928,.266,limestone)
   p.box(a,2.581,.223,size,.289,.336,limestone)
  }else{
   p.glass(a,4.664,.119,size-.217,8.023,4)
   p.box(a,4.27,.253,.244,8.533,.44,bronze)
   if(at(f,8.6)&&j!==2){
    p.form([[a-w/n*.5,h],[a+w/n*.5,h],[a,h+3.224]],.209,0x82746b)
    for(const d of pair)rail(p,a+d*w/n*.5,h,a,h+3.224,.295,.357,.586,bronze)
   }
  }
 }
 p.box(x,h-.689,.407,w+.187,.742,1.083,iron)
}

function nave(f,p){
 const {w}=f,x=w/2
 const n=w>52?5:4
 const step=w/n
 rubble(f,p,x,.049,w,0,eave)
 p.box(x,2.641,.116,w,.398,.69,0x91816d)
 for(const a of centres(n,x,step)){
  const size=Math.min(5.269,step*.517)
  panel(p,a,4.016,.169,size+.75,6.818,arch)
  for(const b of centres(3,a,size/3))lancet(f,p,b,4.54,9.278,size/6-.145,.698,1)
  p.box(a,10.507,.254,size+1.339,.295,.738,lime)
  if(f.fine)for(const d of pair)p.box(a+d*(size*.5+.481),9.998,.272,.225,.571,.613,lime)
 }
 for(const a of centres(n+1,x,(w-1.441)/n))buttress(f,p,a,0,11.657,1.622,2.217)
}

function west(f,p){
 pitched(f,p,21.26,.058,-67.611,19.803,eave,ridge)
 pitched(f,p,21.22,-66.556,-81.455,21.49,eave,32.927)
 pitched(f,p,21.22,-80.313,-91.342,11.815,eave,32.738)
 cross(p,21.26,37.95,-66.742,2.276,lime,.261)
 cross(p,21.22,32.668,-91.05,2.129,limestone,.238)
 // The rear lancet is on the chancel, set back twice from the nave.
 lancet(f,offset(p,21.22,0,-91.53,Math.PI),0,7.014,21.016,4.284,5.441,3)
 panel(p,21.408,-.36,.36,42.874,eave+.453,mortar)
 rubble(f,p,21.408,.391,42.874,-.322,eave+.373)
 rubble(f,p,21.26,.115,39.41,eave,23.75,true)
 for(const d of pair){
  const a=21.29+12.379*d
  lancet(f,offset(p,0,0,.474),a,6.661,11.628,1.334,2.441,1)
  buttress(f,p,21.346+19.658*d,.427,15.386,1.957,2.284)
  const cheek=21.26+5.677*d
  p.box(cheek,13.8,.441,1.842,15.228,1.287,rock)
  rubble(f,p,cheek,1.116,1.842,13.98,15.04)
  p.box(cheek,28.88,.451,2.095,.422,1.513,arch)
 }
 lancet(f,offset(p,0,0,.166),21.26,16.573,27.656,3.726,5.729,3)
 entrance(f,p)
}

export function drawChapel(f,p){
 if(f.row!==8418)return false
 if(f.front){west(f,p);bell(f,p)}
 else if(at(f,9)&&f.w>35||at(f,189)&&f.w>45){
  if(f.Y>-514)parish(f,p)
  else nave(f,p)
 }else if(at(f,279)&&f.w>20||at(f,99)&&f.w>30)parish(f,p)
 return true
}
