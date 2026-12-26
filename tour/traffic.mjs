// Central Square, present day. Coordinates in metres along the Mass Ave frame.
// Models face -Z in their own local space. See traffic/README.md for provenance.
import {driver,probe,tread,tireUV,sill,fascia} from './traffic/details.mjs'
import {GLTFLoader} from '../viewer/node_modules/three/examples/jsm/loaders/GLTFLoader.js'
import {MeshoptDecoder} from '../viewer/node_modules/three/examples/jsm/libs/meshopt_decoder.module.js'

function mask(T, alpha) {
  const size=128, data=new Uint8Array(size*size*4).fill(255)
  for(let i=0;i<size*size;i++){
    const x=(i%size+.5)/64-1, y=(Math.floor(i/size)+.5)/64-1
    data[4*i+3]=255*Math.min(1,Math.max(0,alpha(x,y)))
  }
  const tex=new T.DataTexture(data,size,size)
  tex.magFilter=T.LinearFilter
  tex.minFilter=T.LinearMipmapLinearFilter
  tex.generateMipmaps=tex.needsUpdate=true
  return tex
}

function roadLight(T, suv) {
  // A moving contact patch leaves the stationary sun shadow map untouched.
  const occlusion=mask(T,(u,v)=>{
    const x=1.7*u, z=3.1*v
    const shell=.8*Math.exp(-((x/.99)**6+(z/(suv?2.29:2.13))**6))
    const axle=z<0?(suv?-1.492:-1.421):(suv?1.301:1.357)
    const tire=Math.exp(-(((Math.abs(x)-(suv?.798:.757))/.19)**2+((z-axle)/.3)**2))
    return shell+.51*tire+.19*Math.exp(-((x/1.2)**2+(z/2.4)**2))
  })
  return new T.MeshBasicMaterial({map:occlusion,color:0x080a10,transparent:true,depthWrite:false})
}

// The white inserts on these models are the front and rear license plates.
function plate(T, mesh){
  const {geometry}=mesh, pos=geometry.attributes.position
  const uv=new T.BufferAttribute(new Float32Array(pos.count*2),2)
  const point=new T.Vector3()
  mesh.updateWorldMatrix(true,false)
  for(const side of [-1,1]){
    const bounds=new T.Box3()
    const vertices=[]
    for(let i=0;i<pos.count;i++){
      point.fromBufferAttribute(pos,i).applyMatrix4(mesh.matrixWorld)
      if(point.z*side<0)continue
      bounds.expandByPoint(point)
      vertices.push(i)
    }
    for(const i of vertices){
      point.fromBufferAttribute(pos,i).applyMatrix4(mesh.matrixWorld)
      uv.setXY(i,.5+side*point.x/.32,(point.y-bounds.min.y)/(bounds.max.y-bounds.min.y))
    }
  }
  geometry.setAttribute('uv',uv)
}

function registration(T, number){
  const canvas=document.createElement('canvas')
  canvas.width=256
  canvas.height=96
  const c=canvas.getContext('2d')
  c.fillStyle='#f6f4e9'
  c.fillRect(0,0,256,96)
  c.strokeStyle='#2f4966'
  c.lineWidth=5
  c.strokeRect(2,2,252,92)
  c.fillStyle='#234774'
  c.font='italic bold 20px Georgia'
  c.textAlign='center'
  c.fillText('Massachusetts',128,22)
  c.font='bold 56px monospace'
  c.fillStyle='#9e2229'
  c.fillText('OC '+String(number).padStart(3,'0'),128,70)
  c.font='bold 13px sans-serif'
  c.fillStyle='#234774'
  c.fillText('The Spirit of America',128,87)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  return new T.MeshStandardMaterial({map,roughness:.46})
}

function finish(T,model,suv,env,tires){
  const paint=new T.MeshPhysicalMaterial({roughness:.18,metalness:.54,clearcoat:.9,clearcoatRoughness:.077,envMap:env,envMapIntensity:1.84})
  const glass=new T.MeshStandardMaterial({color:0x15232c,envMap:env,envMapIntensity:1.55,metalness:.26,roughness:.085,opacity:.59,transparent:true,depthWrite:false})
  const lamp=new T.MeshBasicMaterial({color:suv?new T.Color(2.8,1.93,1.11):new T.Color(2.3,2.66,3.3)})
  const tail=new T.MeshStandardMaterial({color:0x810504,emissive:0xff1605,emissiveIntensity:.91,roughness:.18})
  model.traverse(o=>{
    if(!o.isMesh)return
    o.receiveShadow=true
    const m=o.material
    switch(m.name){
      case 'paint': o.material=paint;break
      case 'whitewall': plate(T,o);break
      case 'glass': o.material=glass;break
      case 'tail': o.material=tail;break
      case 'headlamp': o.material=lamp;break
      case 'turn': m.color.set(0xdf630d);m.roughness=.19;break
      case 'reverse': m.color.set(0x958b85);break
      case 'chrome': case 'alloy': m.envMap=env;m.envMapIntensity=1.9;m.roughness=.2;m.metalness=.88;break
      case 'rubber': if(o.parent.parent?.name.includes('wheel')){tireUV(T,o,suv?.36975:.40449);o.material=tires}break
      case 'roof': m.roughness=.16;break
      case 'lens_clear': m.transparent=true;m.opacity=.25;m.depthWrite=false;break
    }
  })
  paint.name='paint'
  return model
}

export async function traffic(T,scene,options={}){
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  const env=probe(T),tires=tread(T)
  const types=await Promise.all(['evsedan24','suv90','fastback24'].map(async (name,i)=>{
    const {scene:model}=await loader.loadAsync(globalThis.OC_ASSETS?.[name] || './traffic/'+name+'.glb')
    const suv=i===1
    if(!suv){
      sill(T,model)
      fascia(T,model,i===2,env)
    }
    return {model:finish(T,model,suv,env,tires), shadow:roadLight(T,suv), radius:suv?.36975:.40449}
  }))
  const avenue=new T.Group()
  avenue.name=options.name??'Mass Ave traffic'
  avenue.rotation.y=options.yaw??-.68
  scene.add(avenue)
  const quad=new T.PlaneGeometry()
  const glow=mask(T,(x,y)=>{
    const d=Math.hypot(x,y)
    return .8*Math.exp(-18*d)+.19*Math.exp(-4*d)+.21*Math.exp(-50*Math.abs(y)-4*Math.abs(x))
  })
  const wash=new T.MeshBasicMaterial({
    map:mask(T,(x,y)=>Math.exp(-((x/.72)**2+(y/.58)**2))),
    color:0xdceaff,transparent:true,blending:T.AdditiveBlending,opacity:.105,depthWrite:false
  })
  const haloes=[0xd6eaff,0xffcb86].map(color=>new T.SpriteMaterial({
    color,map:glow,blending:T.AdditiveBlending,depthWrite:false,transparent:true
  }))
  // Type, paint, initial station, lane centre and signed travel over six seconds.
  // A silver fastback and a teal EV lead, with a utility in the other lane.
  const entries=options.entries??[
    [2,0x697f90, 3.4, 2.32,34],
    [0,0x113843,-12.8,2.23,33.6],
    [1,0x354e41,-31.4,2.35,35.5],
    [1,0x2a3644,6.9,-1.95,-35],
    [0,0xa52221,28.7,-2.14,-34],
    [0,0x656a72,49.6,-1.99,-34]
  ]
  const cars=entries.map(([type,color,station,lane,travel],index)=>{
    const {model,shadow,radius}=types[type]
    const vehicle=model.clone(),wheels=[]
    vehicle.traverse(o=>{
      if(/wheel(front|rear)(left|right)$/.test(o.name))wheels.push(o)
      if(o.material?.name==='whitewall')o.material=registration(T,108+index*53)
      if(o.material?.name==='paint'){
        o.material=o.material.clone()
        o.material.color.set(color)
      }
    })
    if(travel)vehicle.add(driver(T,type,index))
    vehicle.name=['Electric sedan ','Utility ','Fastback '][type]+station
    vehicle.rotation.y=-Math.sign(travel||1)*Math.PI/2
    // Tire tread extends 5 mm below the source model's nominal ground.
    vehicle.position.set(station,options.height??-.105,lane)
    avenue.add(vehicle)
    function onRoad(material,z,w,length){
      const m=new T.Mesh(quad,material)
      m.scale.set(w,length,1)
      m.rotation.x=-Math.PI/2
      m.position.set(0,.011,z)
      m.renderOrder=2
      vehicle.add(m)
    }
    onRoad(shadow,0,3.4,6.2)
    if(travel)onRoad(wash,-3.64,3.5,5.45)
    if(travel)for(const side of [-1,1]){
      const halo=new T.Sprite(haloes[type===1?1:0])
      halo.scale.set(1.25,.95,1)
      halo.position.set(side*(type===1?.585:.55),type===1?1.025:.8,type===1?-2.21:-2.01)
      halo.renderOrder=3
      vehicle.add(halo)
    }
    return t=>{
      const distance=travel*t
      vehicle.position.x=station+distance
      // Both lanes face local -Z. Rotation is absolute so scrubbing is repeatable.
      for(const wheel of wheels)wheel.rotation.x=-Math.abs(distance)/radius
    }
  })
  return t=>{for(const update of cars)update(t)}
}

// Shared with the Memorial Drive fastback.
export { finish, roadLight, registration }
