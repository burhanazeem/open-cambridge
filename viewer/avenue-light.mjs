// Massachusetts Avenue. Units are local US survey feet, Y up and Z south.
// Adapted from Boston Drive daylight/overhead.js, MIT. See BOSTON-DRIVE-LICENSE.
// Store the height field once per block, instead of binding the game's sun atlas.
// This also works on a phone without float buffers or a depth pre-pass.
import * as T from "three";
import { asphalt } from "./avenue-asphalt.mjs";

export function roofField(buildings, x, y, mobile, height) {
  const span = 1600,
    pixels = mobile ? 512 : 1024;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = pixels;
  const c = canvas.getContext("2d", { alpha: false }),
    scale = pixels / span;
  c.setTransform(scale, 0, 0, -scale, pixels / 2 - x * scale, pixels / 2 + y * scale);
  c.globalCompositeOperation = "lighten";
  for (const b of buildings) {
    const level = Math.min(255, Math.round((height(b) * 255) / 400));
    if (!level) continue;
    c.fillStyle = "rgb(" + level + ",0,0)";
    for (const poly of b[3]) {
      c.beginPath();
      for (const ring of poly) {
        c.moveTo(ring[0] / 10, ring[1] / 10);
        for (let i = 2; i < ring.length; i += 2) c.lineTo(ring[i] / 10, ring[i + 1] / 10);
        c.closePath();
      }
      c.fill("evenodd");
    }
  }
  const texture = new T.CanvasTexture(canvas);
  texture.flipY = false;
  texture.generateMipmaps = false;
  texture.minFilter = T.LinearFilter;
  return { texture, center: new T.Vector2(x, -y), span };
}

// Relative solid angle of surrounding buildings. Use all seven directions on
// desktop, four on touch-sized layouts. Bias away from the wall to avoid acne.
const roofGLSL = `
uniform sampler2D bsRoof;
uniform vec3 bsPlan;
float bsBlock(vec2 uv,float h,float d){
  float delta=max(0.,texture2D(bsRoof,uv).r*400.-h);
  return delta*delta/(delta*delta+d*d);
}
float bsAccess(vec3 eye,vec3 N){
  vec3 n=N*mat3(viewMatrix);
  vec3 p=cameraPosition-eye*mat3(viewMatrix);
  vec2 q=(p.xz-bsPlan.xy)*bsPlan.z+.5;
  float edge=max(abs(q.x-.5),abs(q.y-.5))*2.;
  if(edge>.92)return 1.;
  float facing=1.-smoothstep(.193,.729,abs(n.y));
  vec2 aim=normalize(n.xz+vec2(1.e-5));
  vec2 a=vec2(.869,.496);
  float visible=0.,weight=0.;
  float h=p.y+3.61;
  for(int i=0;i<7;i++){
    float factor=mix(1.,max(.047,dot(a,aim)),facing);
    vec2 delta=a*bsPlan.z;
    float A=bsBlock(q+delta*14.70,h,18.8);
    float B=bsBlock(q+delta*61.65,h,71.82);
    visible+=max(A,B*.852)*factor;
    weight+=factor;
    a=mat2(.62349,.781831,-.781831,.62349)*a;
  }
  float cutoff=1.-smoothstep(.64,.92,edge);
  float block=clamp(visible/weight,0.,1.);
  return 1.-(.63-.17*facing)*cutoff*block;
}`;

const pavement = `
  // Local axes along the Central Square blocks, with staggered brick courses.
  vec3 pAve = cameraPosition - vViewPosition * mat3(viewMatrix);
  vec2 ave = pAve.xz - vec2(2187.6,4507.);
  vec2 st = mat2(-.782,.623,-.623,-.782) * ave;
  float along = (1.-smoothstep(56.,91.,abs(st.y))) *
     smoothstep(-1110.,-920.,st.x)*(1.-smoothstep(510.,590.,st.x));
  // Thin clay bands beside the MIT sidewalks, clipped to the actual walk
  // polygons. The walk across the width of Lobby 7 remains light concrete.
  vec2 mit = pAve.xz - vec2(5008.,6873.);
  vec2 campus = mat2(.41,.912,.912,-.41) * mit;
  if (abs(campus.x)<255. && abs(campus.y)<62.) {
    float border = abs(abs(campus.y)-35.8);
    along = (1.-smoothstep(2.7,3.1,border)) * smoothstep(22.,25.,abs(campus.x));
    st = campus;
  }
  vec2 joint = st * vec2(1.5,3.);
  joint.x += floor(joint.y)*.5;
  vec2 edgeAve = min(fract(joint),1.-fract(joint));
  float aaAve = clamp(length(fwidth(st)),.002,1.);
  float mortar = 1.-smoothstep(.005,.024+aaAve,min(edgeAve.x*.66,edgeAve.y*.33));
  float redAve = fract(sin(dot(floor(joint),vec2(.0131,1.809)))*613.01);
  vec3 clay = mix(vec3(.23,.076,.043),vec3(.48,.196,.122),redAve);
  clay = mix(clay,vec3(.23,.181,.15),.63*mortar);
  clay = mix(clay,vec3(.33,.134,.086),smoothstep(.1,.42,aaAve));
  diffuseColor.rgb = mix(diffuseColor.rgb,clay*(.64+diffuseColor.rgb*.68),along);
`;

// Grain is anchored to the survey grid so it stays still when walking.
// Suited to face materials, instanced trim and the existing City paint mesh.
const grit = `
float aveGrain(vec2 p){
  vec3 h = fract(p.xyx * vec3(.1031,.103,.0973));
  h += dot(h,h.yzx + 33.33);
  return fract((h.x + h.y)*h.z);
}
`;
const masonry = `
  vec3 pointFt = cameraPosition - vViewPosition * mat3(viewMatrix);
  // Project along the wall. World x minus z collapses brick lengths on
  // diagonal streets. The varying holds the view-space normal before lighting.
  vec3 worldNormal = vNormal * mat3(viewMatrix);
  vec2 alongWall = vec2(-worldNormal.z,worldNormal.x);
  alongWall /= max(.0001,length(alongWall));
  vec2 coords = abs(worldNormal.y)>.83 ? pointFt.xz : vec2(dot(pointFt.xz,alongWall),pointFt.y);
  float pixelFt = length(fwidth(coords));
  float fade = 1.-smoothstep(.04,.34,pixelFt);
  float fleck = aveGrain(floor(coords * 19.))-.5;
  diffuseColor.rgb *= 1.+fleck*.219*(1.-smoothstep(.042,.16,pixelFt));
  // Stagger stretchers on brick faces only. The other finishes keep the
  // underlying palette and get a finer aggregate with muted runoff.
  if(diffuseColor.r>diffuseColor.g*1.78 && diffuseColor.r>.17 && diffuseColor.r<.61 && diffuseColor.b>.018) {
    vec2 coursing = coords * vec2(1.08,4.52);
    coursing.x += .5*floor(coursing.y);
    float brick = aveGrain(floor(coursing));
    vec2 edge = .5-abs(fract(coursing)-.5);
    float joint = 1.-smoothstep(.003,.022+pixelFt*.69,min(edge.x*.67,edge.y*.22));
    vec3 baked = diffuseColor.rgb*(.81+.36*brick);
    diffuseColor.rgb = mix(diffuseColor.rgb,mix(baked,vec3(.43,.32,.24),.43*joint),fade);
  } else {
    float wash = aveGrain(floor(coords*vec2(4.7,.062)));
    diffuseColor.rgb *= 1.+.056*(wash-.5)*fade;
  }
`;
const paint = `
  vec3 p = cameraPosition - vViewPosition * mat3(viewMatrix);
  if(p.y>.013 && p.y<.036) {
    vec2 uvPaint = p.xz;
    float debris=aveGrain(floor(uvPaint*1.37));
    float bits=aveGrain(floor(uvPaint*14.7));
    float tooth=aveGrain(floor(vec2(uvPaint.x+uvPaint.y,uvPaint.y-uvPaint.x)*3.92));
    float sharp = 1.-smoothstep(.08,.38,length(fwidth(uvPaint)));
    float wear = aveGrain(floor(uvPaint*vec2(.51,.84)));
    float chips = smoothstep(.689,.89,.42*bits+.28*tooth+.17*debris+.13*wear);
    float coat = .88+sharp*(.23*(bits-.49)+.13*(tooth-.5)-.72*chips);
    diffuseColor.rgb *= coat;
  }
`;

export function shaded(material, field, mobile, finish = "facade") {
  material.customProgramCacheKey = () => "oc-avenue-4-" + +mobile + "-" + finish;
  material.onBeforeCompile = (s) => {
    s.uniforms.bsRoof = { value: field.texture };
    s.uniforms.bsPlan = { value: new T.Vector3(field.center.x, field.center.y, 1 / field.span) };
    const block = mobile
      ? roofGLSL.replace("i<7", "i<4").replace(".62349,.781831,-.781831,.62349", "0.,1.,-1.,0.")
      : roofGLSL;
    s.fragmentShader =
      block +
      "\n" +
      s.fragmentShader.replace(
        "#include <aomap_fragment>",
        `
      #include <aomap_fragment>
      float bsFree=bsAccess(vViewPosition,normal);
      reflectedLight.indirectDiffuse*=mix(vec3(.085,.045,.027),vec3(1.),bsFree);
      reflectedLight.indirectSpecular*=.42+.58*bsFree;
    `,
      );
    if (finish === "pave") asphalt(s, mobile, field.paths, field.alignment);
    else {
      const texture = finish === "walk" ? pavement : finish === "solid" ? paint : masonry;
      s.fragmentShader =
        grit + s.fragmentShader.replace("#include <color_fragment>", "#include <color_fragment>\n" + texture);
    }
  };
  return material;
}

// Never patch the cached city materials. Wet-road reflections can still identify
// these by identity, and the next block can dispose them without losing the maps.
export function streetShade(group, mats, field, mobile) {
  const out = { ...mats };
  for (const key of ["walk", "pave", "solid"]) {
    const original = mats[key].mat;
    const mat = shaded(original.clone(), field, mobile, key);
    mat.userData = { sharedMap: true };
    out[key] = { ...mats[key], mat };
    let used = false;
    for (const mesh of group.children)
      if (mesh.material === original && (key !== "solid" || mesh.name === "Curbs, paint and water")) {
        mesh.material = mat;
        used = true;
      }
    if (!used) mat.dispose();
  }
  return out;
}
