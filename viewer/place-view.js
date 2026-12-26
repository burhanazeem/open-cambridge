// Extra artwork is created on demand, in the same renderer as the city.
// The study supplies its environment and actors. Walk always owns the eye.
import * as T from "three";
import {create as now} from "../tour/now.mjs";
import {create as then} from "../tour/then.mjs";
import {create as harvard} from "../tour/harvard.mjs";
import {create as stata} from "../tour/stata.mjs";
import {create as hampshire} from "../tour/hampshire.mjs";
import {create as deck} from "../tour/deck.mjs";
import {create as station} from "../tour/station.mjs";
import {lens} from "../tour/lens.mjs";
import {presets,firstTier,layers,sizeFor,sampler} from "../tour/quality.mjs";
import {promenade} from "./places.mjs";

const factories={now,then,harvard,stata,hampshire,deck,station};
const el=id=>document.getElementById(id);
T.DefaultLoadingManager.setURLModifier(url=>url.replace(/^\.\/(stata|photos|traffic|harvard|hampshire)\//,"./tour/$1/"));

function free(model){
  const dispose=new Set();
  const texture=t=>{if(t?.isTexture&&!t.isRenderTargetTexture)dispose.add(t)};
  texture(model.scene.background);
  texture(model.scene.environment);
  model.scene.traverse(o=>{
    if(o.isInstancedMesh)dispose.add(o);
    if(o.geometry)dispose.add(o.geometry);
    if(o.shadow)dispose.add(o.shadow);
    if(o.isReflector||o===model.surface)dispose.add(o.getRenderTarget());
    for(const m of [o.material].flat()){
      if(!m||dispose.has(m))continue;
      dispose.add(m);
      for(const value of Object.values(m))texture(value);
      for(const uniform of Object.values(m.uniforms||{}))texture(uniform.value);
    }
  });
  for(const obj of dispose)obj.dispose();
  model.dispose?.();
}

export async function placeView(renderer,place,refresh){
  const prefsKey="oc.central.display.v2";
  let prefs={};
  try{prefs=JSON.parse(localStorage.getItem(prefsKey))||{}}catch{}
  const capable=renderer.extensions.has("EXT_color_buffer_float");
  const initial=()=>firstTier(navigator.deviceMemory||8,navigator.hardwareConcurrency||6,capable);
  let tier=["0","1","2"].includes(prefs.quality)?Number(prefs.quality):initial();
  const auto=()=>!prefs.quality||prefs.quality==="auto";
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.needsUpdate=true;
  const model=await factories[place.model](T,renderer);
  const {scene,camera,surface,crowd,vehicles}=model;
  const style=renderer.shadowMap.autoUpdate;
  const draw=lens(T,renderer,scene,camera);
  const path=promenade(place);
  // A choice of traffic or people in the original tour also applies here.
  const quality=el("placeQuality"),people=el("placePeople"),traffic=el("placeTraffic");
  let sample=sampler(),stopped=false,prev=0,elapsed=0,revision=0,populating;
  const activity=matchMedia("(prefers-reduced-motion: reduce)").matches;
  function fit(){
    const [w,h]=sizeFor(innerWidth,innerHeight,tier,devicePixelRatio||1);
    renderer.setPixelRatio(1);
    renderer.setSize(w,h,false);
    camera.aspect=innerWidth/innerHeight;
    camera.fov=innerWidth<650?74:58;
    camera.updateProjectionMatrix();
    if(surface){
      const res=capable?Math.min(presets[tier].reflection,w):0;
      surface.visible=!!res;
      surface.getRenderTarget().setSize(res||16,Math.round(res*.66)||16);
    }
    refresh();
  }
  async function apply(){
    const seq=++revision;
    const active=layers(tier,prefs.people,prefs.cars);
    people.checked=crowd.visible=active.people;
    traffic.parentElement.hidden=!vehicles;
    if(vehicles)traffic.checked=vehicles.visible=active.cars;
    quality.value=auto()?"auto":String(tier);
    quality.options[0].textContent=auto()?"Auto · "+presets[tier].label:"Auto";
    fit();
    if(model.populate){
      populating=model.populate(active.people,active.cars);
      try{await populating}
      catch(err){
        if(stopped||seq!==revision)return;
        if(vehicles)traffic.checked=vehicles.visible=false;
        console.warn("Could not load all street activity",err);
      }
    }
    if(!stopped&&seq===revision)refresh();
  }
  function save(){
    try{localStorage.setItem(prefsKey,JSON.stringify(prefs))}catch{}
    apply();
  }
  const view={
    place,path,d:0,dir:1,fit,
    sample(){return path.sample(this.d)},
    async start(){
      people.onchange=()=>{prefs.people=people.checked;save()};
      traffic.onchange=()=>{prefs.cars=traffic.checked;save()};
      quality.onchange=()=>{
        prefs.quality=quality.value;tier=auto()?initial():Number(quality.value);
        sample=sampler();save();
      };
      el("resetPlace").onclick=()=>{prefs={};tier=initial();sample=sampler();save()};
      await apply();
      renderer.shadowMap.needsUpdate=true;
    },
    animate(dt){
      if(activity||elapsed>=6||document.hidden)return false;
      elapsed=Math.min(6,elapsed+dt);
      return true;
    },
    render(state){
      // Advance the street vignette without borrowing its cinematic camera.
      renderer.shadowMap.enabled=true;renderer.shadowMap.autoUpdate=style;
      model.frame(activity?.42:elapsed/6);
      const here=this.sample(),a=state.yaw+place.yaw;
      camera.position.set(...here.eye);
      camera.rotation.set(state.tilt,-a,0,"YXZ");
      camera.updateMatrixWorld();
      draw(presets[tier].post);
      const now=performance.now();
      if(auto()&&prev){
        const lower=sample(tier,now-prev);
        if(lower!==tier){tier=lower;apply()}
      }
      prev=now;
    },
    dispose(){
      stopped=true;
      // The controls outlive the study. Release their references to its scene.
      people.onchange = traffic.onchange = quality.onchange = null;
      el("resetPlace").onclick = null;
      draw.dispose?.();
      free(model);
      if(populating)populating.catch(()=>{});
    }
  };
  return view;
}
