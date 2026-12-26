// Light for today's Central Square. Geometry, colors and placements stay exactly as in world.mjs;
// only the sun, sky, reflections and tone change. No downloads: the sky is drawn in code.
import * as T from '../../viewer/node_modules/three/build/three.module.js'
import {addSky} from './environment.mjs'

// Sun over 42.37 N, 71.10 W. Scene axes: +x east, -z north.
export function sunDirection(declination,solarHour,latitude=42.37){
 const r=Math.PI/180,d=declination*r,l=latitude*r,h=(solarHour-12)*15*r
 const up=Math.sin(l)*Math.sin(d)+Math.cos(l)*Math.cos(d)*Math.cos(h)
 const east=-Math.cos(d)*Math.sin(h)
 const north=Math.cos(l)*Math.sin(d)-Math.sin(l)*Math.cos(d)*Math.cos(h)
 return [east,up,-north]
}
// October 14, about 3:20 pm on the clock (2:50 pm by the sun).
export const OCTOBER_AFTERNOON=[-8.2,14.83]

// The upper-floor window panes in world.mjs share one batch with the walls, so they are found by their colors.
const PANES=new Set([0x496370,0x40565b,0x587684,0x2e4550])

function finish(material,batch){
 const m=new T.MeshStandardMaterial({color:material.color,map:material.map,side:material.side,vertexColors:material.vertexColors,flatShading:material.flatShading,roughness:.88,metalness:0})
 const before=material.onBeforeCompile,key=material.customProgramCacheKey
 let panes=false
 if(batch?.instanceColor){
  const c=new T.Color(),values=new Float32Array(batch.count)
  for(let i=0;i<batch.count;i++){batch.getColorAt(i,c);if(PANES.has(c.getHex()))values[i]=1,panes=true}
  if(panes){batch.geometry=batch.geometry.clone();batch.geometry.setAttribute('pane',new T.InstancedBufferAttribute(values,1))}
 }
 m.onBeforeCompile=(shader,renderer)=>{
  before.call(material,shader,renderer)
  if(!panes)return
  shader.vertexShader='attribute float pane;varying float vPane;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvPane=pane;')
  shader.fragmentShader='varying float vPane;\n'+shader.fragmentShader
   .replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=mix(1.,.3,vPane);')
   .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.06,vPane);')
   .replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\nmaterial.specularColor=mix(material.specularColor,vec3(.14),vPane);')
 }
 m.customProgramCacheKey=()=>key.call(material)+'|daylight'+panes
 return m
}

// Clear shop and tower glass: what is behind it stays visible, and the sky reflects on top.
function glass(){
 const m=new T.MeshStandardMaterial({color:0x8fa6ad,transparent:true,opacity:.2,depthWrite:false,roughness:.05,metalness:0})
 m.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader
   .replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\nmaterial.specularColor=vec3(.13);')
   .replace('#include <opaque_fragment>',`{
    float shine=clamp(max(totalSpecular.r,max(totalSpecular.g,totalSpecular.b)),0.,.85);
    float a=diffuseColor.a+shine-diffuseColor.a*shine;
    outgoingLight=(totalDiffuse*diffuseColor.a*(1.-shine)+totalSpecular)/max(a,.001);
    diffuseColor.a=a;
   }
   #include <opaque_fragment>`)
 }
 m.customProgramCacheKey=()=>'daylight-glass'
 return m
}

export function daylight(renderer,scene,world,{lite=false}={}){
 const dir=new T.Vector3(...sunDirection(...OCTOBER_AFTERNOON))
 const sun=new T.DirectionalLight(0xffe2ba,7)
 sun.position.copy(dir).multiplyScalar(150)
 sun.castShadow=true
 Object.assign(sun.shadow.camera,{left:-78,right:78,top:62,bottom:-62,near:1,far:300})
 sun.shadow.mapSize.setScalar(lite?2048:4096)
 sun.shadow.normalBias=.05
 scene.add(sun)
 const paint=(sky,high,mid,low)=>{
  const u=sky.material.uniforms
  u.uSun.value.copy(dir)
  u.uHigh.value.set(high);u.uMid.value.set(mid);u.uFog.value.set(low)
  return sky
 }
 // Light and reflections come from the same sky, with the street's own gray below the horizon.
 const dome=new T.Scene()
 paint(addSky(T,dome,{lite}),0x8fadd0,0xc6d5e4,0xe6e2da)
 const floor=new T.Mesh(new T.CircleGeometry(290,32).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0x8a847a}))
 floor.position.y=-3;dome.add(floor)
 // This texture lives on the GPU and must be rendered again after context loss.
 function rebuildEnvironment(){
  const pmrem=new T.PMREMGenerator(renderer)
  try{scene.environment=pmrem.fromScene(dome,0,.1,400).texture}
  finally{pmrem.dispose()}
 }
 rebuildEnvironment()
 scene.environmentIntensity=1
 const sky=paint(addSky(T,scene,{lite}),0x3c7ccb,0x9cc3e8,0xd9e1e6)
 scene.fog=new T.FogExp2(0xc3d3e0,.0042)
 world.traverse(o=>{
  if(!o.isMesh)return
  // The soft blobs under the trees stood in for real shadows; the sun now casts them.
  if(o.material.isMeshBasicMaterial&&o.material.transparent)o.visible=false
  else if(o.material.isMeshLambertMaterial)o.material=o.material.transparent?glass():finish(o.material,o.isInstancedMesh?o:null)
 })
 // The exposure only matters while this tone mapping is on, so the 1916 view is unaffected.
 renderer.toneMappingExposure=.92
 return {sun,sky,rebuildEnvironment,toneMapping:T.ACESFilmicToneMapping}
}
