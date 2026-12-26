// Sky for street-level views of the Charles and the avenues. All distances
// in the dome shader are relative to the cloud base. No panorama or network.
import * as T from "three";

let tile;
export function cloudTile() {
  if (tile) return tile;
  // Periodic value noise. Build the octaves once instead of doing dozens of
  // hashes per sample at 4K. Use separate phases for the billows and erosion.
  const size = 512,
    n = size * size;
  const field = new Float32Array(n),
    rng = new Float32Array(n);
  const data = new Uint8Array(n * 4);
  let seed = 74325;
  for (let channel = 0; channel < 4; channel++) {
    field.fill(0);
    let amplitude = 0.56;
    for (let period = 8; period <= size; period *= 2) {
      for (let i = 0; i < period * period; i++) {
        seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
        rng[i] = seed / 4294967296 - 0.5;
      }
      const step = period / size;
      for (let y = 0; y < size; y++) {
        const a = Math.floor(y * step),
          b = (a + 1) % period;
        const t = y * step - a,
          v = t * t * (3 - 2 * t);
        for (let x = 0; x < size; x++) {
          const i = Math.floor(x * step),
            j = (i + 1) % period;
          const f = x * step - i,
            u = f * f * (3 - 2 * f);
          const low = (1 - u) * rng[a * period + i] + u * rng[a * period + j];
          const high = (1 - u) * rng[b * period + i] + u * rng[b * period + j];
          field[y * size + x] += amplitude * (low + v * (high - low));
        }
      }
      amplitude *= channel === 3 ? 0.77 : 0.55;
    }
    for (let i = 0; i < n; i++) {
      data[4 * i + channel] = Math.max(0, Math.min(255, Math.round((field[i] + 0.5) * 255)));
    }
  }
  tile = new T.DataTexture(data, size, size);
  tile.wrapS = tile.wrapT = T.RepeatWrapping;
  tile.magFilter = T.LinearFilter;
  tile.minFilter = T.LinearMipmapLinearFilter;
  tile.generateMipmaps = true;
  tile.needsUpdate = true;
  return tile;
}

const fragmentShader = `
varying vec3 ray;
uniform sampler2D field;
uniform vec3 towardSun, high, low;
uniform float warmth, humidity, coverage;
uniform bool lite;
vec2 spin(vec2 p) {return mat2(.8,.6,-.6,.8)*p;}
// Clouds have a broad sheared base, finer vertical turrets, and a much
// higher layer of thin cirrus. The second sample looks toward the light.
float cloud(vec2 p) {
  vec4 a=texture2D(field,p);
  vec2 q=spin(p)*3.7+vec2(.061,-.054)*(a.gb-.5);
  vec4 f=texture2D(field,q);
  float edge=abs(f.g-.5);
  float d=.66*a.r+.22*a.b+.23*f.r+.085*f.a-.126*edge-.094;
  if(!lite) d+=.09*(texture2D(field,spin(q)*3.92).g-.5);
  return d;
}
void main(){
  vec3 dir=normalize(ray);
  float h=max(dir.y,0.);
  float mu=clamp(dot(towardSun,dir),0.,1.);
  float back=clamp(dot(-towardSun.xz,dir.xz),0.,1.);
  vec3 daylight=mix(vec3(1.,.983,.928),vec3(1.,.708,.419),warmth);
  vec3 zenith=high*(1.-.2*back);
  vec3 horizon=mix(low,vec3(.691,.783,.856),.17+.34*back);
  vec3 col=mix(zenith,horizon,exp(-4.6*pow(h,.82)));
  col=mix(col,horizon,.19*humidity);
  float air=1.-exp(-8.6*h);
  float forward=pow(mu,5.);
  col+=daylight*(.128+.119*humidity)*forward;
  vec2 sky=dir.xz/(h+.08);
  vec2 wind=spin(sky)*vec2(.085,.392);
  vec4 curl=texture2D(field,wind*.48);
  vec4 fibre=texture2D(field,wind+curl.rg*.077);
  float veil=smoothstep(.52,.80,fibre.b*.64+curl.a*.36);
  col=mix(col,daylight,veil*air*.32);
  vec2 p=sky*.189+vec2(.468,.823);
  float d=cloud(p)+coverage-.042;
  float c=smoothstep(.47,.61,d);
  // Oblique light leaves cooler self-shadowed undersides and a sunlit rim.
  vec2 lightRay=towardSun.xz*.035/(.5+towardSun.y);
  float shadeSample=cloud(p+lightRay)+coverage-.042;
  float roll=clamp(.79+2.8*(d-shadeSample)-1.63*(d-.52),0.,1.);
  float rim=4.*c*(1.-c);
  vec3 shade=mix(vec3(.347,.454,.585),vec3(.446,.399,.421),warmth);
  vec3 puff=mix(shade,daylight*1.09,roll);
  puff+=daylight*(.06+.35*forward)*rim;
  puff=mix(horizon,puff,air);
  col=mix(col,puff,c*smoothstep(.012,.119,h));
  float disc=smoothstep(.999958,.999984,mu);
  float lobe=.24*pow(mu,24.)+.57*pow(mu,170.)+.82*pow(mu,1720.);
  col+=daylight*(lobe*(1.+humidity*.55)+4.*disc)*(1.-c*.84);
  col=mix(horizon,col,smoothstep(-.06,.004,dir.y));
  gl_FragColor=vec4(col,1.);
  #include <colorspace_fragment>
}`;

export function riverDaylight(sun) {
  const uniforms = {
    field: { value: cloudTile() },
    towardSun: { value: sun },
    high: { value: new T.Color() },
    low: { value: new T.Color() },
    humidity: { value: 0 },
    coverage: { value: 0 },
    warmth: { value: 0 },
    lite: { value: false },
  };
  const material = new T.ShaderMaterial({
    name: "Charles River daylight",
    side: T.BackSide,
    depthWrite: false,
    uniforms,
    vertexShader: `
      varying vec3 ray;
      void main() {
        ray = position;
        gl_Position = (projectionMatrix * modelViewMatrix * vec4(position, 1.)).xyww;
      }`,
    fragmentShader,
  });
  // Colours are illustrative, not a prediction of local weather.
  const skies = {
    day: [0x4289c6, 0xe3edf2, 0.035, 0.085, 0.02],
    morning: [0x4d90cf, 0xffebd4, 0.24, 0.1, -0.016],
    autumn: [0x2869a9, 0xd1e1ec, 0.08, 0, -0.021],
    springAfterRain: [0x619cd3, 0xe1e9f1, 0.06, 0.66, 0.065],
    golden: [0x506fac, 0xffcea0, 0.91, 0.14, -0.008],
  };
  function set(name, lite = false) {
    if (!Object.hasOwn(skies, name)) return false;
    const [top, horizon, tint, mist, clouds] = skies[name];
    uniforms.high.value.setHex(top);
    uniforms.low.value.setHex(horizon);
    uniforms.warmth.value = tint;
    uniforms.humidity.value = mist;
    uniforms.coverage.value = clouds;
    uniforms.lite.value = lite;
    return true;
  }
  set("day");
  return { material, set };
}
