// Static one-bounce approximation from Walk's projected roofs. The field is
// sampled in the contact pass so original materials, IDs and picking survive.
import * as T from "three";
import { HDRLoader } from "three/addons/loaders/HDRLoader.js";

export const afternoon = {
  offset: [-240, 205, 144], sun: 0xffebce, strength: 3.17,
  sky: 0xcadfff, ground: 0xe0c5a6, fill: 1.72, haze: 0xcbd9e0,
  foliage: 0xffffff, density: .00152,
  high: 0x497eb7, low: 0xe3ebf1, halo: 0xffe3bd,
};

export function tileAt(x,y) {
  const i = Math.floor((x+14336)/3072), j = Math.floor((y+9600)/3072);
  if (i<0 || i>=9 || j<0 || j>=7) return null;
  return { key:i+"-"+j, x:i*3072-14336-384, y:j*3072-9600-384 };
}

export async function unpack(response, expected=320*320*72) {
  if (!response.ok) throw Error("Unavailable light tile");
  let bytes = new Uint8Array(await response.arrayBuffer());
  if (bytes[0]===31 && bytes[1]===139 && bytes.length!==expected) {
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
    bytes = new Uint8Array(await new Response(stream).arrayBuffer());
  }
  if (bytes.length!==expected) throw Error("Incomplete light tile");
  return bytes;
}

// The clock interpolates between east and west while preserving the
// astronomical sun and moon used for direct illumination. The four
// components denote east weight, night fraction, low sun and irradiance.
export function lightPhase(key, sky, into=new T.Vector4()) {
  if (key==="morning") return into.set(1,0,0,1);
  if (key==="golden") return into.set(0,0,0,1);
  if (key==="blueHourEmber") return into.set(0,.62,1,.26);
  if (key==="lateNight") return into.set(0,1,0,0);
  if (key!=="time" && key!=="live") return null;
  if (!sky?.offset) return null;
  const [east,up,south]=sky.offset;
  const radius=Math.max(1,Math.hypot(east,up,south));
  const low=1-T.MathUtils.smoothstep(up/radius,.08,.40);
  const intensity=T.MathUtils.smoothstep(up/radius,-.08,.26);
  const clouds=1-.8*T.MathUtils.smoothstep(sky.cloudBias??0,.08,.48);
  return into.set(T.MathUtils.smoothstep(east/radius,-.45,.45),sky.nightFactor??0,
    low,intensity*clouds*(1-(sky.nightFactor??0)));
}

// Camera positions are in local survey feet. This inverse of the view transform
// also works for non-axis-aligned views and a camera rolling on the bicycle.
export const fieldShader = `
uniform highp sampler3D neighborhood;
uniform mat4 eyeToWorld;
uniform vec2 fieldBase;
uniform float lightReady, useBounce, twilight;
uniform vec4 solarPhase;
vec3 twilightLight(vec3 col, vec3 world, vec3 n, float depthFt) {
  vec2 uv=(vec2(world.x,-world.z)-fieldBase+n.xy*3.2)/3840.;
  if(any(lessThan(uv,vec2(.002)))||any(greaterThan(uv,vec2(.998))))return col;
  vec3 ground=texture(neighborhood,vec3(uv,.9)).rgb;
  float h=world.y-(ground.r*255.-32.)+n.z;
  // Linear texture filtering interpolates the two adjacent height planes.
  float z=smoothstep(4.,18.,h)+smoothstep(18.,42.,h)+smoothstep(42.,86.,h);
  vec4 li=texture(neighborhood,vec3(uv,(z+.5)*.2));
  float fade=(1.-smoothstep(340.,520.,depthFt))*(1.-smoothstep(86.,165.,h));
  float east=solarPhase.x, night=solarPhase.y, low=solarPhase.z;
  float access=mix(ground.b,ground.g,east);
  float wall=mix(li.g*li.g,li.r*li.r,east);
  float sunlight=solarPhase.w*(wall*(.72-.19*low)+.065*low*access*max(n.z,0.));
  float lamps=night*li.b*li.b*(.75+.25*max(0.,n.z));
  vec3 tint=mix(vec3(1.,.57,.29),vec3(1.,.76,.5),east);
  vec3 bounce=sunlight*tint+lamps*vec3(.28,.135,.054);
  float indirect=1.-smoothstep(.15,.71,dot(col,vec3(.2126,.7152,.0722)));
  vec3 scattered=col*(1.-.44*(1.-li.a)*indirect);
  scattered+=useBounce*bounce*sqrt(max(col,vec3(.0001)))*indirect;
  return mix(col,scattered,fade*lightReady);
}
vec4 summerLobe(vec2 uv, float plane) {
  vec4 v=texture(neighborhood,vec3(uv,(plane+.5)/18.));
  return vec4(v.rgb*v.rgb,v.a);
}
// Six cosine convolutions as in tour/light/lighting.mjs. The downward
// alpha channel carries grade, so mask it for the lower hemisphere.
vec4 afterlight(vec2 uv,float level,vec3 n) {
  vec3 w=n*n;
  float z=level*6.;
  vec4 a=summerLobe(uv,z+step(n.x,-.0001));
  vec4 b=summerLobe(uv,z+2.+step(n.y,-.0001));
  vec4 c=summerLobe(uv,z+4.+step(n.z,-.0001));
  if(n.z<0.)c.a=0.;
  return a*w.x+b*w.y+c*w.z;
}
vec3 afternoonLight(vec3 col, vec3 P) {
  vec3 perp=cross(dFdx(P),dFdy(P));
  if(lightReady<=0. || P.z < -520. || dot(perp,perp)<1.e-14) return col;
  vec3 world=(eyeToWorld*vec4(P,1.)).xyz;
  vec3 normal=mat3(eyeToWorld)*normalize(perp);
  vec3 n=vec3(normal.x,-normal.z,normal.y);
  if(twilight>.5)return twilightLight(col,world,n,-P.z);
  if(P.z < -373.)return col;
  vec2 uv=(vec2(world.x,-world.z)-fieldBase+n.xy*6.6)/3840.;
  if(any(lessThan(uv,vec2(.002)))||any(greaterThan(uv,vec2(.998))))return col;
  float h=world.y-(summerLobe(uv,5.).a*255.-32.)+n.z*2.;
  float lower=step(22.,h);
  float t=lower==0. ? smoothstep(4.,22.,h) : smoothstep(22.,64.,h);
  vec4 li=afterlight(uv,lower,n);
  if (t>.001) li=mix(li,afterlight(uv,lower+1.,n),t);
  float fade=(1.-smoothstep(246.,373.,-P.z))*(1.-smoothstep(65.,135.,h));
  float access=clamp(li.a/max(.22,.5+.5*n.z),0.,1.);
  // This is the linear, already-lit image. Preserve direct highlights.
  float l=dot(col,vec3(.2126,.7152,.0722));
  float indirect=1.-smoothstep(.16,.68,l);
  vec3 scattered=col*mix(1.,.34+.66*access,indirect);
  scattered+=useBounce*li.rgb*vec3(1.,.776,.565)*sqrt(max(col,vec3(0.)))*indirect;
  return mix(col,scattered,fade*lightReady);
}
`;

export function summerLight(refresh) {
  const uniforms={
    solarPhase:{value:new T.Vector4()}, twilight:{value:0},
    neighborhood:{value:null}, lightReady:{value:0}, fieldBase:{value:new T.Vector2()},
    eyeToWorld:{value:new T.Matrix4()}, useBounce:{value:1}
  };
  // Keep one current GPU volume and a previous tile in memory for turns.
  // A request can finish while a new block is being built. Only the actual
  // camera can install its result, so a cancelled jump never tints the street.
  let current=null, previous=null, pending=null, failed="", retryAt=0;
  let waiting=false, settling=false, last=0;
  function covers(x,y,family,radius) {
    return current?.family===family && Math.abs(x-current.x-1920)<radius && Math.abs(y-current.y-1920)<radius;
  }
  function select(x,y,family) {
    if (covers(x,y,family,1584)) return current;
    const tile=tileAt(x,y);
    if (tile) {
      tile.family=family;
      tile.key=family+"/"+tile.key;
    }
    return tile;
  }
  async function enter(tile) {
    const job=pending={tile,controller:new AbortController()};
    try {
      const dense=tile.family==="twilight", dim=dense?640:320, planes=dense?5:18;
      job.data=previous?.key===tile.key ? previous.data :
        await unpack(await fetch("walk/"+tile.key+".bin?v=dec28b",{signal:job.controller.signal}),dim*dim*planes*4);
      if (pending===job) refresh();
    } catch (err) {
      if (pending!==job) return;
      pending=null;
      failed=tile.key;
      retryAt=performance.now()+30000;
      console.warn("Using daylight without the light field",err);
    }
  }
  function request(tile) {
    if (pending && pending.tile.key!==tile?.key) {
      pending.controller.abort();
      pending=null;
    }
    if (tile && current?.key!==tile.key && !pending &&
        (failed!==tile.key || performance.now()>=retryAt)) void enter(tile);
  }
  function install({tile,data}) {
    const dense=tile.family==="twilight", dim=dense?640:320;
    const tex=new T.Data3DTexture(data,dim,dim,dense?5:18);
    tex.minFilter=tex.magFilter=T.LinearFilter;
    tex.needsUpdate=true;
    const old=uniforms.neighborhood.value;
    previous=old ? {key:current.key,data:old.image.data} : null;
    old?.dispose();
    uniforms.neighborhood.value=tex;
    uniforms.fieldBase.value.set(tile.x,tile.y);
    uniforms.twilight.value=+dense;
    current=tile;
    pending=null;
    failed="";
  }
  return {
    // The shared contact pass only needs this shader in Walk.
    fieldShader, uniforms,
    get settling() { return settling; },
    prepare(x,y,key="day",sky=null) {
      request(select(x,y,lightPhase(key,sky) ? "twilight" : "summer"));
    },
    toggle() {
      uniforms.useBounce.value=1-uniforms.useBounce.value;
      refresh();
      return !!uniforms.useBounce.value;
    },
    update(cam,on,key="day",sky=null) {
      const family=lightPhase(key,sky,uniforms.solarPhase.value) ? "twilight" : "summer";
      const x=cam.position.x, y=-cam.position.z;
      const tile=on && select(x,y,family);
      request(tile);
      if (pending?.data) install(pending);
      // Adjacent tiles have identical overlapping samples. Only blend when
      // the eye actually saw unlit pixels while a missing tile was in flight.
      const now=performance.now(), weight=uniforms.lightReady;
      if (!tile || !covers(x,y,family,1920)) {
        weight.value=0;
        waiting=!!tile;
        settling=false;
      } else {
        weight.value=waiting ? Math.min(1,weight.value+Math.min(32,now-last)/220) : 1;
        waiting=settling=weight.value<1;
      }
      last=now;
      cam.updateMatrixWorld();
      uniforms.eyeToWorld.value.copy(cam.matrixWorld);
      return tile && current?.key===tile.key;
    },
  };
}


export function summerSky(refresh) {
  const hdr=new HDRLoader().load("tour/harvard/kloofendal_48d_partly_cloudy_puresky.hdr",refresh,undefined,
    ()=>console.warn("Using gradient sky"));
  hdr.wrapS=T.RepeatWrapping;
  return new T.ShaderMaterial({
    uniforms:{skyMap:{value:hdr},sunVector:{value:new T.Vector3(...afternoon.offset).normalize()}},
    side:T.BackSide, depthWrite:false,
    vertexShader:`varying vec3 ray;
    void main(){
      ray=position;
      gl_Position=(projectionMatrix*modelViewMatrix*vec4(position,1.)).xyww;
    }`,
    fragmentShader:`varying vec3 ray;
    uniform sampler2D skyMap;
    uniform vec3 sunVector, airColor;
    void main(){
      vec3 r=normalize(ray);
      vec2 uv=vec2(.5+atan(r.z,r.x)/6.2831853,.5+asin(max(0.,r.y))/3.1415926);
      vec3 sky=texture2D(skyMap,uv).rgb;
      sky=1.-exp(-sky*1.68);
      if(dot(sky,sky)<.00001)sky=vec3(.19,.37,.68);
      #ifdef USE_CAMBRIDGE_SKY
        // Preserve the bright photographed cloud field above the clear air.
        float clouds = smoothstep(.28,.78,min(sky.r,min(sky.g,sky.b)));
        sky=clearSky(sky,r,sunVector,.77*(1.-.91*clouds));
      #endif
      float sun=max(0.,dot(sunVector,r));
      sky=mix(airColor,sky,smoothstep(0.,.22,r.y));
      sky+=smoothstep(0.,.12,r.y)*vec3(1.,.82,.6)*(.19*pow(sun,12.)+.28*pow(sun,200.)+smoothstep(.99987,.99998,sun));
      gl_FragColor=vec4(sky,1.);
      #include <colorspace_fragment>
    }`
  });
}
