// Photographed brick, asphalt and concrete for today's Central Square. Shapes and placements are unchanged.
// Wall materials follow the City's FY2027 assessment (walk/tiles/facades.json, same building rows).
// Buildings with no recorded material, or one we have no photo for, keep their plain color.
import * as T from '../../viewer/node_modules/three/build/three.module.js'
export const BRICK=new Set([14256,14291,14375,14399,14432,16865,16868,16875,17033])
export const CONCRETE=new Set([16873,16878,16894])

const patch=(m,key,edit)=>{
 const before=m.onBeforeCompile,oldKey=m.customProgramCacheKey
 m.onBeforeCompile=(shader,renderer)=>{before.call(m,shader,renderer);edit(shader)}
 m.customProgramCacheKey=()=>oldKey.call(m)+key
 m.needsUpdate=true
}

// Lay the photo across each wall in metres, and keep it off the roofs.
export function wallCoordinates(geometry){
 const p=geometry.attributes.position,n=geometry.attributes.normal,walls=[],roofs=[]
 for(let i=0;i<p.count;i+=3)(Math.abs(n.getY(i))<.5?walls:roofs).push(i)
 const pos=[],nor=[],uv=[]
 for(const i of [...walls,...roofs]){
  const l=Math.hypot(n.getX(i),n.getZ(i))||1,ax=n.getZ(i)/l,az=-n.getX(i)/l
  for(let k=i;k<i+3;k++){
   pos.push(p.getX(k),p.getY(k),p.getZ(k));nor.push(n.getX(k),n.getY(k),n.getZ(k))
   uv.push(p.getX(k)*ax+p.getZ(k)*az,p.getY(k))
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('normal',new T.Float32BufferAttribute(nor,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.addGroup(0,walls.length*3,0);g.addGroup(walls.length*3,roofs.length*3,1)
 return g
}

export async function surfaces(world,rows,{lite=false}={}){
 const loader=new T.TextureLoader()
 const load=async(name,wide,high,color=true)=>{
  const t=await loader.loadAsync(`surfaces/${name}.jpg`)
  t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(1/wide,1/high);t.anisotropy=lite?4:8
  if(color)t.colorSpace=T.SRGBColorSpace
  return t
 }
 // 16 courses of modular brick are 1.08 m high.
 const [brick,brickNormal,asphalt,asphaltNormal,concrete]=await Promise.all([
  load('brick',.95,1.08),load('brick-normal',.95,1.08,false),load('asphalt',3,3),load('asphalt-normal',3,3,false),load('concrete',4,2)])
 const buildings=world.children.filter(o=>o.isMesh&&!o.isInstancedMesh&&o.castShadow&&o.material.side===T.DoubleSide)
 if(buildings.length!==rows.length)throw new Error('surfaces: building order changed')
 buildings.forEach((mesh,i)=>{
  const isBrick=BRICK.has(rows[i])
  if(!isBrick&&!CONCRETE.has(rows[i]))return
  const roof=mesh.material,wall=roof.clone()
  // A little of the scene's own color keeps neighboring buildings distinct.
  wall.color.lerp(new T.Color(1,1,1),isBrick?.72:.5)
  if(isBrick)wall.color.multiply(new T.Color(.8,.84,.9))
  wall.map=isBrick?brick:concrete
  if(isBrick){wall.normalMap=brickNormal;wall.normalScale.set(.8,.8)}
  mesh.geometry=wallCoordinates(mesh.geometry)
  mesh.material=[wall,roof]
 })
 const street=world.children.find(o=>o.isMesh&&!o.isInstancedMesh&&o.scale.x===400)
 const m=street.material,far=t=>{const c=t.clone();c.repeat.set(400/3,400/3);c.needsUpdate=true;return c}
 m.map=far(asphalt);m.normalMap=far(asphaltNormal);m.normalScale.set(.25,.25);m.color.setScalar(.56)
 // A second, larger copy hides the repeat over a long street.
 patch(m,'|photo-asphalt',s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n{vec3 wide=texture2D(map,mat2(.8,.6,-.6,.8)*vMapUv*.23).rgb;diffuseColor.rgb*=mix(vec3(1.),wide/.155,.55);}')})
 for(const o of world.children){
  if(!o.isMesh||o.isInstancedMesh||o.position.y!==0||!o.material.map||o===street||o.castShadow)continue
  // The sidewalk keeps its 2 m panels: the joints are drawn, the concrete between them is the photo.
  o.material.map=concrete.clone();o.material.map.repeat.set(1/4,1/2);o.material.map.needsUpdate=true
  o.material.color.set(0xf2ede4)
  patch(o.material,'|photo-walk',s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
{vec2 metres=vMapUv*vec2(4.,2.);vec2 cell=floor(metres/2.);
vec2 edge=abs(fract(metres/2.+.5)-.5)*2.;vec2 w=fwidth(metres);
vec2 line=1.-smoothstep(vec2(.006),vec2(.006)+w,edge);
line*=clamp(.012/max(w,vec2(.0001)),0.,1.);
float tone=fract(sin(dot(cell,vec2(12.99,78.23)))*43758.5);
diffuseColor.rgb*=(.93+.12*tone)*(1.-.6*max(line.x,line.y));}`)})
 }
}
