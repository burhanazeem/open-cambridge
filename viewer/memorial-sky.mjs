import * as T from "three";

// Shared tileable noise, filtered at distance by the GPU. The low frequencies
// give the cloud and ripple shapes. The last octave breaks up the highlights.
export function noise(seed = 3214) {
  const N = 512,
    buf = new Uint8Array(N * N * 4);
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  for (let i = 0; i < buf.length; i += 4) {
    buf[i] = rand() * 255;
    buf[i + 1] = rand() * 255;
    buf[i + 2] = rand() * 255;
    buf[i + 3] = 255;
  }
  const map = new T.DataTexture(buf, N, N);
  map.generateMipmaps = true;
  map.magFilter = T.LinearFilter;
  map.minFilter = T.LinearMipMapLinearFilter;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.needsUpdate = true;
  return map;
}
const clouds = `
uniform sampler2D grain;
uniform vec3 sunDir;
uniform float amber;
varying vec3 world;
float smoothNoise(vec2 p){
  vec2 f=fract(p);
  f=f*f*(3.-2.*f);
  return texture2D(grain,(floor(p)+f+.5)/512.).r;
}
vec3 skyColor(vec3 dir){
  float y=max(dir.y,0.);
  float a=pow(max(0.,dot(dir,sunDir)),2.);
  vec3 horizon=mix(vec3(.73,.826,.91),vec3(1.,.765,.494),amber);
  vec3 zenith=mix(vec3(.08,.31,.654),vec3(.155,.34,.60),amber);
  vec3 c=mix(horizon,zenith,1.-exp(-3.8*y));
  vec2 p=dir.xz*vec2(2.9,4.7)/max(.025,y+.035)+vec2(42.,79.);
  float f=smoothNoise(p)*.56+smoothNoise(p*2.3)*.25+smoothNoise(p*5.)*.12+smoothNoise(p*12.)*.07;
  float cloud=smoothstep(.52,.68,f)*smoothstep(.015,.17,y);
  vec3 white=mix(vec3(1.,.99,.96),vec3(1.,.815,.62),amber);
  c=mix(c,white*(.87+f*.17),cloud*.81);
  return c+vec3(1.,.85,.575)*(.17*a*a+.33*pow(a,16.)+1.7*pow(a,310.));
}
`;
const vertexShader = `
varying vec3 world;
void main(){
  world=(modelMatrix*vec4(position,1.)).xyz;
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}`;
export function addSky(scene, grain, dir) {
  const uniforms = {
    grain: { value: grain },
    sunDir: { value: dir },
    amber: { value: 0 },
    time: { value: 0 },
    mirrored: { value: null },
    mirrorVP: { value: new T.Matrix4() },
    reflection: { value: 0 },
  };
  const sky = new T.Mesh(
    new T.SphereGeometry(2880, 32, 20),
    new T.ShaderMaterial({
      side: T.BackSide,
      uniforms,
      depthWrite: false,
      vertexShader,
      fragmentShader:
        clouds +
        `
    void main(){
      gl_FragColor=vec4(skyColor(normalize(world-cameraPosition)),1.);
      #include <colorspace_fragment>
    }`,
    }),
  );
  sky.renderOrder = 500;
  scene.add(sky);
  const water = new T.ShaderMaterial({
    uniforms,
    vertexShader,
    side: T.DoubleSide,
    fragmentShader:
      clouds +
      `
    uniform float time,reflection;
    uniform sampler2D mirrored;
    uniform mat4 mirrorVP;
    void main(){
      vec3 v=world-cameraPosition;
      vec2 p=world.xz*vec2(.023,.103);
      vec2 a=texture2D(grain,p*.004+time*.0008).rg-.5;
      vec2 b=texture2D(grain,p*.022-time*.002).gr-.5;
      vec3 n=normalize(vec3(.21*a.x+.15*b.x,1.,.29*a.y+.19*b.y));
      vec3 refl=reflect(normalize(v),n);
      vec3 c=mix(vec3(.028,.143,.197),vec3(.22,.413,.538),clamp(.28+.67*a.y+.4*b.x,0.,1.));
      c=mix(c,vec3(.81,.84,.91),smoothstep(200.,1700.,length(v)));
      if(reflection>0.) {
        vec4 h=mirrorVP*vec4(world,1.);
        vec2 uv=.5+.5*h.xy/h.w;
        vec2 waves=vec2(a.x*.011+b.y*.008,a.y*.048+b.x*.03);
        vec3 light=texture2D(mirrored,clamp(uv+waves,vec2(.001),vec2(.999))).rgb;
        float fresnel=pow(1.-clamp(-normalize(v).y,0.,1.),3.);
        vec3 glint=light*vec3(.65,.76,.8)+vec3(.011,.049,.059);
        c=mix(c,glint,(.35+.47*fresnel)*reflection);
      }
      c+=vec3(1.,.89,.63)*pow(max(0.,dot(refl,sunDir)),100.)*2.2;
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`,
  });
  return { sky, water, uniforms };
}
