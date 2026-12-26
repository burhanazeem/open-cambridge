// Independent geometry witness. No native solver port; consume fixed native poses.
const EPS=1e-8, FT=.3048;
const finite=Number.isFinite;
const point=p=>Array.isArray(p)&&p.length===2&&p.every(finite);
const add=(a,b)=>[a[0]+b[0],a[1]+b[1]], sub=(a,b)=>[a[0]-b[0],a[1]-b[1]], mul=(a,t)=>[a[0]*t,a[1]*t], dot=(a,b)=>a[0]*b[0]+a[1]*b[1], cross=(a,b)=>a[0]*b[1]-a[1]*b[0], norm=a=>Math.hypot(...a), distance=(a,b)=>norm(sub(a,b));
const edges=r=>r.map((p,i)=>[p,r[(i+1)%r.length]]);
const angleDelta=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
export function pointSegment(p,a,b){
 const d=sub(b,a),l=dot(d,d);
 if(l===0)return distance(p,a);
 return distance(p,add(a,mul(d,Math.max(0,Math.min(1,dot(sub(p,a),d)/l)))));
}
export function segmentDistance(a,b,c,d){
 const v=sub(b,a),w=sub(d,c),D=cross(v,w);
 if(D!==0){const t=cross(sub(c,a),w)/D,u=cross(sub(c,a),v)/D;if(t>=0&&t<=1&&u>=0&&u<=1)return 0;}
 return Math.min(pointSegment(a,c,d),pointSegment(b,c,d),pointSegment(c,a,b),pointSegment(d,a,b));
}
export function inPoly(p,r){
 if(edges(r).some(([a,b])=>pointSegment(p,a,b)<=EPS))return true;
 let yes=false;
 for(const [[x,y],[a,b]] of edges(r)) if((y>p[1])!==(b>p[1])&&p[0]<x+(p[1]-y)*(a-x)/(b-y))yes=!yes;
 return yes;
}
export function polygonDistance(a,b){
 if(a.some(p=>inPoly(p,b))||b.some(p=>inPoly(p,a)))return 0;
 let min=Infinity;
 for(const [p,q] of edges(a))for(const [r,s] of edges(b))min=Math.min(min,segmentDistance(p,q,r,s));
 return min;
}
function rectangleSegment(rect,a,b){
 if(inPoly(a,rect)||inPoly(b,rect))return 0;
 return Math.min(...edges(rect).map(([p,q])=>segmentDistance(p,q,a,b)));
}
export function body(rear,heading,proxy){
 const f=[Math.cos(heading),Math.sin(heading)],n=[-f[1],f[0]],front=(proxy.wheelbaseFt+proxy.frontOverhangFt)*FT,back=-proxy.rearOverhangFt*FT,w=proxy.widthFt*FT/2;
 return [[front,w],[front,-w],[back,-w],[back,w]].map(([x,y])=>add(rear,add(mul(f,x),mul(n,y))));
}
export function extension(s,depth){
 if(!finite(depth)||depth<0||depth>s.extension.maxDepthM)throw new Error("Unsupported extension depth");
 if(depth===0)return [];
 const e=s.extension;
 return [[-e.halfBaseM,0],[e.halfBaseM,0],[e.halfPlateauM,depth],[-e.halfPlateauM,depth]].map(([a,b])=>add(e.anchor,add(mul(e.alongEdge,a),mul(e.depthAxis,b))));
}
export function interpolation(a,b,t,proxy){
 const rear=add(a.rear,mul(sub(b.rear,a.rear),t)),heading=a.heading+t*angleDelta(a.heading,b.heading);
 return {rear,heading,body:body(rear,heading,proxy),stationM:a.stationM+t*(b.stationM-a.stationM)};
}
function motionRadius(proxy){return Math.hypot(Math.max(proxy.wheelbaseFt+proxy.frontOverhangFt,proxy.rearOverhangFt)*FT,proxy.widthFt*FT/2);}
function bodyMotion(a,b,proxy){
 // Nearest endpoint is <= half the temporal interval. Hausdorff motion of
 // any material point is bounded by translation plus radius times angle.
 return .5*(distance(a.rear,b.rear)+motionRadius(proxy)*Math.abs(angleDelta(a.heading,b.heading)));
}
function sampleResult(poses,proxy,measure){
 const ds=poses.map(measure);let index=0;
 for(let i=1;i<ds.length;i++)if(ds[i]<ds[index])index=i;
 const hit=ds.findIndex(d=>d<=EPS);
 let lower=Infinity,unresolved=null;
 for(let i=1;i<poses.length;i++){
   const local=Math.min(ds[i-1],ds[i])-bodyMotion(poses[i-1],poses[i],proxy);
   if(local<lower){lower=local;unresolved=i-1;}
 }
 return {state:hit>=0?"sample-contact":lower>EPS?"separated-on-declared-replay":"unresolved-between-poses",sampleMinM:ds[index],lowerBoundM:Math.max(0,lower),witnessIndex:hit>=0?hit:lower>EPS?index:unresolved,stationM:poses[hit>=0?hit:lower>EPS?index:unresolved].stationM};
}
export function validate(data){
 const {map:m,scenario:s,native:r}=data;
 if(m.frame!=="EPSG:2249"||m.units!=="m"||s.schema!=="cambridge-curb-trial/1"||s.units!=="metre"||r.schema!=="cambridge-curb-native-samples/1"||r.units!=="m"||r.stepMm!==150||r.pin!=="702b1396f7872d344e6f062bf861fd12c7ef4f55")throw new Error("Unknown schema, frame, or source pin.");
 if(s.proxy.id!=="fire_apparatus"||s.proxy.actualCambridgeVehicle!==false||s.proxy.lengthFt!==42||s.proxy.widthFt!==8.5||s.proxy.wheelbaseFt!==22||s.proxy.frontOverhangFt!==10||s.proxy.rearOverhangFt!==10||s.proxy.maxSteerAngleDeg!==40)throw new Error("Unsupported proxy.");
 if(!finite(m.cropM)||m.cropM<1||!Array.isArray(m.curbs)||!m.curbs.length||m.curbs.some(c=>!c.id||!Array.isArray(c.points)||c.points.length!==2||!c.points.every(point)||distance(...c.points)<=EPS)||new Set(m.curbs.map(c=>c.id)).size!==m.curbs.length)throw new Error("Missing/invalid mapped curb coverage.");
 if(!Array.isArray(m.roads)||!m.roads.length||m.roads.some(p=>!Array.isArray(p.rings)||!p.rings.length||p.rings.some(r=>!Array.isArray(r)||r.length<3||!r.every(point))))throw new Error("Invalid paved polygons.");
 const e=s.extension,c=s.crossing;
 if(![e.anchor,e.alongEdge,e.depthAxis,c.westernPavedEdge,c.easternPavedEdge,c.direction].every(point)||
 Math.abs(norm(e.alongEdge)-1)>EPS||Math.abs(norm(e.depthAxis)-1)>EPS||Math.abs(dot(e.alongEdge,e.depthAxis))>.1||
 !finite(e.halfBaseM)||e.halfBaseM<=e.halfPlateauM||!finite(e.halfPlateauM)||e.halfPlateauM<=0||e.maxDepthM!==3||distance(e.anchor,c.westernPavedEdge)>EPS||distance(e.depthAxis,c.direction)>EPS||
 !finite(c.pavedSpanM)||c.pavedSpanM<=e.maxDepthM||Math.abs(distance(c.westernPavedEdge,c.easternPavedEdge)-c.pavedSpanM)>EPS||distance(add(c.westernPavedEdge,mul(c.direction,c.pavedSpanM)),c.easternPavedEdge)>EPS)throw new Error("Invalid crossing/extension geometry.");
 if(!Array.isArray(r.poses)||r.poses.length<2||r.poses.length>5000||!Array.isArray(r.results)||r.results.length!==7||r.results.some((a,i)=>a.depthM!==i/2||a.steerSaturated!==false||a.poseCount!==r.poses.length))throw new Error("Unsupported or saturated native trajectory.");
 for(let i=0;i<r.poses.length;i++){
   const a=r.poses[i];if(!finite(a.heading)||!finite(a.stationM)||!point(a.rear)||!point(a.front)||!Array.isArray(a.body)||a.body.length!==4||!a.body.every(point))throw new Error("Invalid native pose.");
   const b=body(a.rear,a.heading,s.proxy),front=add(a.rear,mul([Math.cos(a.heading),Math.sin(a.heading)],s.proxy.wheelbaseFt*FT));
   if(distance(front,a.front)>1e-6||b.some((p,j)=>distance(p,a.body[j])>1e-6))throw new Error("Native pose/body mismatch.");
   if(i&&(a.stationM<=r.poses[i-1].stationM||a.stationM-r.poses[i-1].stationM>.1502||distance(a.rear,r.poses[i-1].rear)>.151||Math.abs(angleDelta(r.poses[i-1].heading,a.heading))>.03))throw new Error("Pose gap or unsupported playback interval.");
   if(a.body.some(p=>p.some(v=>Math.abs(v)>=m.cropM-.5)))throw new Error("Insufficient mapped crop coverage.");
 }
 return true;
}
function paved(p,map){return map.roads.some(r=>r.rings.reduce((n,ring)=>n+Number(inPoly(p,ring)),0)%2===1);}
const baselineOwners=new WeakMap();
export function baseline(data){
 validate(data);
 const {map:m,scenario:s,native:r}=data;
 const sourceEdges=m.roads.flatMap(r=>r.rings.flatMap((ring,k)=>edges(ring).map(([a,b],i)=>({id:`paved:${r.record}:${k}:${i}`,points:[a,b]}))));
 const all=[...m.curbs,...sourceEdges];
 let nearest=null;
 const bounds=sampleResult(r.poses,s.proxy,(p)=>{
   if(p.body.some(q=>!paved(q,m)))return 0;
   let best=Infinity;
   for(const c of all){const dd=rectangleSegment(p.body,...c.points);if(dd<best)best=dd;if(nearest===null||dd<nearest.distanceM)nearest={id:c.id,distanceM:dd};}
   return best;
 });
 const result=Object.freeze({...bounds,nearestMapEdge:nearest});baselineOwners.set(result,data);return result;
}
export function evaluate(data,depth,base=null){
 try{
  if(!base||baselineOwners.get(base)!==data||!Object.isFrozen(data))base=baseline(data);
  const {scenario:s,native:r}=data,p=extension(s,depth);
  const result=depth===0?{state:"no-extension",sampleMinM:null,lowerBoundM:null,witnessIndex:null,stationM:null}:sampleResult(r.poses,s.proxy,q=>polygonDistance(q.body,p));
  let resultStatus=base.state==="sample-contact"?"baseline-contact":result.state==="sample-contact"?"extension-contact":base.state!=="separated-on-declared-replay"||result.state==="unresolved-between-poses"?"not-proven":"no-contact-on-declared-replay";
  return {state:resultStatus,actualEngineering:"not-assessed",depthM:depth,crossingSpanM:s.crossing.pavedSpanM-depth,base,result};
 }catch(error){return {state:"not-proven",actualEngineering:"not-assessed",reason:error.message};}
}
