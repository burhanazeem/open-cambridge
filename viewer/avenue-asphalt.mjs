// Road cross sections and weathering adapted from Boston Drive,
// streets/asphalt.js and surface/film.js (MIT, see BOSTON-DRIVE-LICENSE).
// Use City centerlines in feet, not the game's network or texture assets.
// The wheel paths and repairs are visual estimates, never lane markings.
import central from "../walk/central-street.json" with { type: "json" };
import { axisSegments } from "./avenue-catalog.mjs";
import { pavingGLSL, pavingGrain } from "./paving-grain.mjs";

// Closest finite links. Keep the input order when distances tie. For a
// circuit the renderer supplies the links from its own fitted alignment.
export function pavementSections(lines, x, z, count) {
  const near = [];
  for (const s of lines) {
    if (!(s.length > 0.001)) continue;
    const a = x - s.x,
      b = -z - s.y;
    const k = Math.max(0, Math.min(s.length, a * s.u + b * s.v));
    const d = (a - k * s.u) ** 2 + (b - k * s.v) ** 2;
    if (near.length === count && d >= near.at(-1).d) continue;
    let i = near.length;
    while (i && near[i - 1].d > d) i--;
    near.splice(i, 0, { d, s });
    if (near.length > count) near.pop();
  }
  const result = new Float32Array(4 * count);
  for (let i = 0; i < count; i++) {
    const s = near[i]?.s;
    if (s) result.set([s.x, -s.y, s.u * s.length, -s.v * s.length], i * 4);
    else result.set([1e5, 1e5, 1, 0], i * 4);
  }
  return result;
}

// The standalone drive's ground stays resident. Refresh only the tire
// offsets as the camera moves. The grain, repairs and cracks never move.
export function driveSections(route) {
  const links = [];
  for (let i = 1; i < route.length; i++) {
    const [x, y] = route[i - 1],
      [a, b] = route[i];
    const length = Math.hypot(a - x, b - y);
    if (length > 0.001) links.push({ x, y, length, u: (a - x) / length, v: (b - y) / length });
  }
  let px = Infinity,
    pz = Infinity;
  const values = new Float32Array(4 * 8);
  function update(x, z) {
    if ((x - px) ** 2 + (z - pz) ** 2 <= 30 ** 2) return;
    values.set(pavementSections(links, x, z, 8));
    px = x;
    pz = z;
  }
  return { values, update };
}

// 1 on the stretch of Mass Ave whose surface is measured, else 0. For a point in scene feet.
export function centralArea(point) {
  const [x, y] = central.origin, [u, v] = central.along, n = (k) => k.toFixed(4);
  const at = `(${point}-vec2(${n(x)},${n(-y)}))`;
  return `(step(abs(dot(${at},vec2(${n(u)},${n(-v)}))),1090.)*step(abs(dot(${at},vec2(${n(v)},${n(u)}))),37.))`;
}

const bed = `
uniform vec4 apSection[AP_COUNT];
float apAcross(vec2 p) {
  float d2 = 2500.;
  for (int i=0; i<AP_COUNT; i++) {
    vec4 s = apSection[i];
    vec2 q = p-s.xy;
    q -= s.zw*clamp(dot(q,s.zw)/dot(s.zw,s.zw),0.,1.);
    d2 = min(d2,dot(q,q));
  }
  return sqrt(d2);
}

// A staggered set of cuts. The largest cut plus offset still fits its
// cell at any angle. Quantize orientation only per repair, never per view.
vec2 apCut(vec2 p, float chip, float aa) {
  vec2 q = p/25.;
  q.x += floor(q.y)*.373;
  vec2 id = floor(q);
  vec2 a = vec2(pvHash(id),pvHash(id+vec2(113.,17.)));
  vec2 b = vec2(pvHash(id+vec2(27.,45.)),pvHash(id+vec2(42.,96.)));
  vec2 local = (fract(q)-.5)*25.+(a-.5)*6.;
  vec2 axis = normalize(vec2(b.y-.5,max(.04,b.x-.32)));
  local = mat2(axis.x,-axis.y,axis.y,axis.x)*local;
  vec2 halfSpan = vec2(2.7+5.2*a.y,1.16+1.78*b.x);
  vec2 edge = abs(local) - halfSpan;
  float sd = max(edge.x,edge.y)+chip;
  float amount = smoothstep(.63,.85,a.x);
  float tar = 1.-smoothstep(.028,.094+aa,abs(sd));
  return amount*vec2(1.-smoothstep(-aa,aa,sd),tar*(1.-smoothstep(.045,.46,aa)));
}

vec3 apRoad(vec2 p,float farFt,float road,float gutter,float grazing,out float gloss) {
  float pixel = length(fwidth(p));
  float aa = clamp(.37*pixel,.009,.42);
  float nearFt = 1.-smoothstep(110.,330.,farFt);
  vec4 pebble = texture2D(pvBed,mat2(.076,-.047,.047,.076)*p);
  vec4 grit = texture2D(pvBed,mat2(.031,.022,-.022,.031)*p);
  vec4 wide = texture2D(pvBed,p*.00414);
  vec4 cloud = texture2D(pvBed,p*.00129);
  float age = clamp(.42+(cloud.b-.5)*1.43+.46*(wide.b-.5),0.,1.);
  float chip = (pebble.g-.5)*.084 + (grit.b-.5)*.18;
  float offset = apAcross(p) + .48*(wide.b-.5) + .8*(cloud.b-.5) + .04*(grit.b-.5);
  // Two soft wheel bands per lane and a faint, broken oil stain between
  // them. Taper these out beyond the carriageway, not across parking lots.
  float lane = abs(mod(offset,11.8)-5.9);
  float traffic = (1.-smoothstep(16.,24.,offset))*road;
  float track = (1.-smoothstep(.075,1.47,abs(lane-2.75)))*traffic;
  float drips = (1.-smoothstep(.15,1.34,lane))*traffic*smoothstep(.4,.74,wide.b+.24*(grit.b-.5));
  float coat = track*(.12+.155*wide.b) + drips*.18;
  float joints = (1.-smoothstep(.015,.086+aa,5.9-lane)) * traffic;
  vec2 cuts = apCut(p, chip, aa)*road;
  float hairline = texture2D(pvBed,p*.0171+(wide.rg-.5)*.011).a;
  hairline = smoothstep(.175,.773,hairline+chip*.64);
  // Central Square has its own measured cracks and repairs (central-street.mjs).
  float open = 1.-${centralArea("p")};
  cuts *= open;
  hairline *= open;
  float pitch = max(cuts.y,hairline*smoothstep(.09,.52,age+track*.16)*(1.-cuts.x));
  float fine = 1.-smoothstep(.055,.41,pixel);
  float stones = (pebble.r-.47)*(1.+.16*fine) + (pebble.g-.5)*(.12+.16*fine)
               + (grit.r-.47)*.32 + (grit.b-.5)*(.065+.125*fine);
  vec3 old = vec3(.193,.18,.161);
  vec3 fresh = vec3(.081,.084,.09);
  vec3 binder = mix(fresh,old,age);
  binder *= 1. + .29*(wide.b-.5) + .17*(cloud.r-.47) - coat;
  binder = mix(binder, fresh*(.76+.56*wide.b),cuts.x*.85);
  binder *= 1.+stones;
  binder = mix(binder,vec3(.032,.029,.028)*(.71+grit.r),.84*pitch*nearFt);
  binder *= 1.-.06*joints*smoothstep(.4,.81,wide.b);
  float dust = (smoothstep(17.,27.,offset)*(1.-smoothstep(31.,41.,offset))*road*.34 + gutter);
  binder = mix(binder,vec3(.231,.17,.118)*(.46+grit.g),clamp(dust*(.14+.66*wide.b),0.,.62));
  binder *= 1.-.54*gutter*gutter;
  gloss = nearFt*(.13*track+.095*cuts.x+.185*pitch);
  // Cool light from the sky catches the polished aggregate at low angles.
  binder += vec3(.022,.028,.036)*grazing*grazing*(.61+.42*track);
  return pvDebris(max(vec3(.0034),binder),p,gutter,pixel);
}
`;
export const roadGLSL = (count) => "#define AP_COUNT " + count + "\n" + pavingGLSL + bed;

export function asphalt(shader, mobile, paths, alignment, values) {
  const n = values ? values.length / 4 : mobile ? 6 : 9;
  const center = shader.uniforms.bsPlan?.value || { x: 2187.6, y: 4507 };
  shader.uniforms.apSection = {
    value: values ?? pavementSections(alignment ?? axisSegments(paths || []), center.x, center.y, n),
  };
  shader.uniforms.pvBed = { value: pavingGrain() };
  const slot = "#include <roughnessmap_fragment>";
  const weight = shader.uniforms.streetMix ? "streetMix" : "1.";
  shader.fragmentShader =
    roadGLSL(n) +
    shader.fragmentShader.replace(
      slot,
      slot +
        `
  if (${weight} > 0.) {
    vec3 groundPoint = cameraPosition - vViewPosition * mat3(viewMatrix);
    float distanceFt = length(vViewPosition);
    float road = 1.-smoothstep(.08,.26,groundPoint.y);
    float gutter = 0.;
    #ifdef USE_AOMAP
      vec2 edges = texture2D(aoMap,vAoMapUv).rg;
      gutter = clamp((edges.r-edges.g)*1.45,0.,1.);
    #endif
    float sheen;
    vec3 stone = apRoad(groundPoint.xz,distanceFt,road,gutter,
        1.-abs(dot(normalize(vViewPosition),normalize(vNormal))),sheen);
    diffuseColor.rgb = mix(diffuseColor.rgb,stone,(1.-smoothstep(255.,550.,distanceFt))*.97*${weight});
    roughnessFactor *= 1.-sheen*${weight};
  }`,
    );
}
