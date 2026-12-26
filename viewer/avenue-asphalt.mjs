// Road cross sections and weathering adapted from Boston Drive,
// streets/asphalt.js and surface/film.js (MIT, see BOSTON-DRIVE-LICENSE).
// Use City centerlines in feet, not the game's network or texture assets.
// The wheel paths and repairs are visual estimates, never lane markings.
import { axisSegments } from "./avenue-catalog.mjs";

function sections(paths, center, count, alignment) {
  const lines = alignment ?? (paths ? axisSegments(paths) : []);
  const near = lines
    .map(({ x, y, u, v, length }) => {
      const a = center.x - x,
        b = -center.y - y;
      const k = Math.max(0, Math.min(length, a * u + b * v));
      return { d: Math.hypot(a - k * u, b - k * v), line: [x, -y, u * length, -v * length] };
    })
    .sort((a, b) => a.d - b.d);
  const result = new Float32Array(4 * count);
  const central = [2407.7, 4686.2, -405.5, -323.7];
  for (let i = 0; i < count; i++) result.set((near[i] || near[0])?.line || central, 4 * i);
  return result;
}

const functions = `
uniform vec4 apSection[AP_COUNT];
// Four lattice corners, evaluated together without a separate noise texture.
vec4 apHash(vec2 p){
  vec4 x = fract((p.x+vec4(0.,1.,0.,1.))*.1031);
  vec4 y = fract((p.y+vec4(0.,0.,1.,1.))*.1137);
  vec4 h = (x+13.7)*(y+27.1);
  return fract((x+h)*(y+h));
}
float apNoise(vec2 p){
  vec2 t = fract(p);
  t = t*t*(3.-2.*t);
  vec4 h = apHash(floor(p));
  return mix(mix(h.x,h.y,t.x),mix(h.z,h.w,t.x),t.y)-.5;
}
float apAcross(vec2 p, out vec2 tangent){
  tangent = vec2(.781,-.625);
  float d2=2500.;
  for(int i=0; i<AP_COUNT; i++){
    vec4 s=apSection[i];
    vec2 q=p-s.xy;
    q-=s.zw*clamp(dot(q,s.zw)/dot(s.zw,s.zw),0.,1.);
    float here=dot(q,q);
    if(here < d2){
      d2=here;
      tangent=normalize(s.zw);
    }
  }
  return sqrt(d2);
}
`;

const weathering = `
{
  vec3 groundPoint = cameraPosition - vViewPosition * mat3(viewMatrix);
  vec2 p = groundPoint.xz;
  float farFt = length(vViewPosition);
  float sharp = 1.-smoothstep(100.,320.,farFt);
  float fade = 1.-smoothstep(220.,535.,farFt);
  // Drives and parking are in the same mesh, a third of a foot above the road.
  float road = 1.-smoothstep(.08,.26,groundPoint.y);
  float cloud = apNoise(p*.034);
  float mid = apNoise(p*.32);
  float grit = clamp((diffuseColor.g-.198)*6.,-.5,.5);
  float age = clamp(.42 + cloud*.56 + mid*.19, .018,.99);
  vec2 along;
  float offset = apAcross(p,along) + .52*cloud + .11*mid;
  float tyre = (1.-smoothstep(.28,1.65,abs(abs(offset-6.1)-2.74)))*road;
  float dust = smoothstep(15.,26.,offset)*(1.-smoothstep(28.,39.,offset))*road;
  #ifdef USE_AOMAP
    dust = max(dust,1.-texture2D(aoMap,vAoMapUv).r);
  #endif

  // Align staggered saw cuts with the nearest avenue segment. A warped,
  // antialiased rim suggests sealant. Do not affect the separate paint batch.
  vec2 st = vec2(dot(p,along),dot(p,vec2(-along.y,along.x)));
  vec2 span = vec2(37.,13.);
  vec2 cell = st/span;
  cell.x += floor(cell.y)*.371;
  vec4 seed = apHash(floor(cell)*vec2(5.,3.)+vec2(15.,71.));
  vec2 local = (fract(cell)-.5)*span;
  local += (seed.zw-.5)*vec2(11.,4.);
  vec2 edge = abs(local)-mix(vec2(2.,.92),vec2(11.,3.6),seed.xy);
  float warp = .22*mid + .11*grit;
  float sd = max(edge.x,edge.y)+warp;
  float aa = clamp(length(fwidth(p))*.38,.015,.5);
  float repair = smoothstep(.45,.78,seed.w)*road;
  float skin = repair*(1.-smoothstep(-aa,aa,sd));
  float pitch = repair*(1.-smoothstep(.028,.072+aa,abs(sd)))*sharp;
  #ifndef AP_MOBILE
    // Fine, broken branches stay out of newly patched sections.
    float split = apNoise(st*vec2(.23,.61)+mid*.16) + grit*.045;
    float crack = 1.-smoothstep(.003,.023+aa*.17,abs(split));
    pitch = max(pitch,crack*smoothstep(.53,.76,age+tyre*.09)
      *(1.-skin)*(1.-smoothstep(.05,.28,aa))*.81);
  #endif

  float stain = smoothstep(.351,.882,age + .31*mid);
  float dark = tyre*(.081+.074*stain);
  vec3 fresh = vec3(.112,.111,.113);
  vec3 old = vec3(.207,.200,.188);
  vec3 stone = mix(fresh,old,.055+.819*age);
  stone *= 1.+.24*cloud+.125*mid-dark;
  stone = mix(stone,fresh*(.695+.417*cloud+.223*mid+.457*age),skin*.976);
  stone *= 1.+grit*.63+.11*mid;
  stone = mix(stone,vec3(.037,.032,.032)*(.83+.577*mid),.756*pitch);
  stone = mix(stone,vec3(.237,.187,.133)*(.87+grit+mid*.421),dust*max(0.,.22+.39*cloud));
  diffuseColor.rgb = mix(diffuseColor.rgb,max(vec3(.0034),stone),fade*.84);
  roughnessFactor *= 1.-sharp*(.072*tyre+.092*skin+.155*pitch);
}
`;

export function asphalt(shader, mobile, paths, alignment) {
  const n = mobile ? 4 : 7;
  const center = shader.uniforms.bsPlan?.value || { x: 2187.6, y: 4507 };
  shader.uniforms.apSection = { value: sections(paths, center, n, alignment) };
  const slot = "#include <roughnessmap_fragment>";
  shader.fragmentShader =
    "#define AP_COUNT " +
    n +
    "\n" +
    (mobile ? "#define AP_MOBILE\n" : "") +
    functions +
    shader.fragmentShader.replace(slot, slot + "\n" + weathering);
}
