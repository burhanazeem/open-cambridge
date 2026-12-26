import * as T from "three";
import { cityFixtures } from "./city-fixtures.js";
import { drapeDetails } from "./terrain.js";
import existing from "../walk/furniture.json" with { type: "json" };

// One representative bundle follows a hanging chain between the two
// matched supports. Neither the clearance nor the wire count is measured.
export function wirePath([[x,y],[u,v]],terrain){
  // Only the two supports touch terrain. Keep the original sag below their chord.
  const start=terrain?.elevationAt(x,y)??0, finish=terrain?.elevationAt(u,v)??0;
  const span=Math.hypot(u-x,v-y);
  const sag=T.MathUtils.clamp(span*.019,.55,4);
  const a=span**2/(8*sag);
  const end=Math.cosh(span/(2*a));
  const n=2*Math.max(4,Math.ceil(span/24));
  return Array.from({length:n+1},(_,i)=>{
    const t=i/n;
    const h=29+start+(finish-start)*t+a*(Math.cosh((t-.5)*span/a)-end);
    return new T.Vector3(x+(u-x)*t,h,-y-(v-y)*t);
  });
}

const pilot=existing.filter(r=>r[0]==="pole");
export function overheadGeometry(rows,street,terrain){
  const group=new T.Group(), props=[], items=[], matrices=[];
  const previous=pilot.concat((street?.avenueFixtures||[]).filter(r=>r[0]==="pole"));
  const seen=new Set(), collars=new Set();
  const up=new T.Vector3(0,1,0);
  function cylinder(row,a,b,r){
    const direction=b.clone().sub(a),length=direction.length();
    if(!length)return;
    matrices.push(new T.Matrix4().compose(a.clone().lerp(b,.5),
      new T.Quaternion().setFromUnitVectors(up,direction.normalize()),new T.Vector3(r,length,r)));
    items.push({row});
  }
  for(const row of rows){
    if(row[0]!=="wire"){
      const [a,b]=row[8][0], key=a+","+b;
      if(seen.has(key) || previous.some(([,x,y])=>Math.hypot(a-x,b-y)<30))continue;
      seen.add(key);
      props.push({kind:"pole",row,x:a/10,y:b/10,label:row[3]});
      continue;
    }
    const pts=wirePath(row[9].mounts,terrain);
    for(let i=1;i<pts.length;i++)cylinder(row,pts[i-1],pts[i],.087);
    for(const [i,p] of [pts[0],pts.at(-1)].entries()){
      const id=row[9].mountIds[i];
      if(collars.has(id))continue;
      collars.add(id);
      cylinder(row,p.clone().addScaledVector(up,-.21),p.clone().addScaledVector(up,.21),.409);
    }
  }
  for(const mesh of cityFixtures(props))group.add(mesh);
  if(terrain)drapeDetails(group,terrain);
  if(items.length){
    const mesh=new T.InstancedMesh(new T.CylinderGeometry(1,1,1,8),
      new T.MeshLambertMaterial({color:0x292a2a}),items.length);
    mesh.name="Surveyed overhead spans";
    mesh.userData.items=items;
    mesh.userData.cables=true;
    matrices.forEach((m,i)=>mesh.setMatrixAt(i,m));
    group.add(mesh);
  }
  for(const mesh of group.children)mesh.userData.category="street";
  group.userData.street=street;
  return group;
}

// A distant bundle can occupy a single pixel. Accept near misses in
// screen-space after testing real geometry, without fattening its mesh.
export function nearWire(group,ray,pixels,height,maxDistance=420){
  const mesh=group.children.find(o=>o.userData.cables);
  if(!mesh || !height || !ray.camera?.isPerspectiveCamera)return;
  const unit=2*Math.tan(T.MathUtils.degToRad(ray.camera.getEffectiveFOV()/2))/height;
  const a=new T.Vector3(),b=new T.Vector3(),nearest=new T.Vector3();
  const data=mesh.instanceMatrix.array;
  let best,limit=pixels;
  for(let i=0;i<mesh.count;i++){
    const k=i*16;
    a.fromArray(data,k+12);b.copy(a);
    const half=new T.Vector3().fromArray(data,k+4).multiplyScalar(.5);
    a.sub(half);b.add(half);
    const d=ray.ray.distanceSqToSegment(a,b,nearest);
    const distance=ray.ray.origin.distanceTo(nearest);
    if(distance<1 || distance>maxDistance)continue;
    const offset=Math.sqrt(d)/(unit*distance);
    if(offset>=limit)continue;
    limit=offset;
    best={object:mesh,instanceId:i,distance};
  }
  return best;
}
