// Massachusetts Avenue. Units are local US survey feet, Y up and Z south.
// Adapted from Boston Drive daylight/overhead.js, MIT. See BOSTON-DRIVE-LICENSE.
// Store the height field once per block, instead of binding the game's sun atlas.
// This also works on a phone without float buffers or a depth pre-pass.
import * as T from "three";
import { trimFinish } from "./summer-roof.mjs";
import { summerWalls } from "./summer-coating.mjs";
import { asphalt } from "./avenue-asphalt.mjs";
import { streetStone, sidewalkStone } from "./paving-stone.mjs";

export function roofField(buildings, x, y, mobile, height) {
  const span = 1600,
    pixels = mobile ? 512 : 1024;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = pixels;
  const c = canvas.getContext("2d", { alpha: false }),
    scale = pixels / span;
  // Snap the field to whole texels. Sliding a roof edge by a fraction
  // of a texel can turn a sky reflection into a building across a whole
  // shop window, even when the camera has stayed still.
  x = Math.round(x * scale) / scale;
  y = Math.round(y * scale) / scale;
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
  #ifdef DISTRICT_WALL
    h-=districtBase;
  #endif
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

// Grain is anchored to the survey grid so it stays still when walking.
// Suited to face materials, instanced trim and the existing City paint mesh.
const grit = `
float aveGrain(vec2 p){
  vec3 h = fract(p.xyx * vec3(.1031,.103,.0973));
  h += dot(h,h.yzx + 33.33);
  return fract((h.x + h.y)*h.z);
}
`;
const wallCoords = `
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
`;
// On the granite walls, carry the courses around the corners and
// filter the joints with distance. The detail is in local feet.
const granite = wallCoords + `
  float row = floor(coords.y / 1.32);
  float width = 2.87 + 1.1 * aveGrain(vec2(row, 7.));
  vec2 unit = vec2(width, 1.32);
  vec2 block = coords / unit;
  block.x += aveGrain(vec2(row, 11.));
  vec2 cell = floor(block);
  vec2 edge = unit * (.5 - abs(fract(block) - .5));
  float mortar = min(edge.x, edge.y) + .036 * fleck;
  float joint = 1. - smoothstep(.009, .076 + .36 * pixelFt, mortar);
  float face = aveGrain(cell) - .5;
  float rough = aveGrain(floor(coords * 4.)) - .5;
  float coarse = 1. - smoothstep(.07, .47, pixelFt);
  diffuseColor.rgb *= 1. + (.23 * face - .37 * joint) * coarse + .16 * rough * fade;
`;
const masonry = `
  // 1 is measured brick, 2 is measured stone. See measured-fronts.mjs.
  float laid = floor(diffuseColor.r*.5);
  diffuseColor.r -= laid*2.;
` + wallCoords + `
  // Stagger stretchers on brick faces only. The other finishes keep the
  // underlying palette and get a finer aggregate with muted runoff.
  if(laid>1.5) {
    // Rough quarried stone: broad uneven faces, with no mortar pattern.
    float face = aveGrain(floor(coords*vec2(1.3,1.9)))-.5, chip = aveGrain(floor(coords*vec2(5.,7.)))-.5;
    diffuseColor.rgb *= 1.+(.09*face+.16*chip)*fade;
  } else if(laid>.5) {
    vec2 coursing = coords*vec2(1.5,4.52);
    coursing.x += .5*floor(coursing.y);
    vec2 edge = .5-abs(fract(coursing)-.5);
    float joint = 1.-smoothstep(.003,.03+pixelFt*.69,min(edge.x*.67,edge.y*.22));
    float fired = aveGrain(floor(coursing));
    diffuseColor.rgb *= mix(1.,(.86+.26*fired)*(1.-.34*joint),fade);
  } else if(diffuseColor.r>diffuseColor.g*1.78 && diffuseColor.r>.17 && diffuseColor.r<.61 && diffuseColor.b>.018) {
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
export function shaded(material, field, mobile, finish = "facade") {
  material.customProgramCacheKey = () => "oc-avenue-6-" + +mobile + "-" + finish;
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
      float bsFree=mix(1.,bsAccess(vViewPosition,normal),${s.uniforms.streetMix ? "streetMix" : "1."});
      reflectedLight.indirectDiffuse*=mix(vec3(.085,.045,.027),vec3(1.),bsFree);
      reflectedLight.indirectSpecular*=.42+.58*bsFree;
    `,
      );
    if (finish === "pave") asphalt(s, mobile, field.paths, field.alignment);
    else if (finish === "walk") sidewalkStone(s);
    else if (finish === "solid") streetStone(s);
    else if (finish === "district") s.fragmentShader = grit + s.fragmentShader;
    else if (finish === "trim") {
      // Pigmented doors and rails should not acquire a mortar pattern
      // from the brick colour heuristic on the Avenue's older masonry.
      s.fragmentShader = grit + s.fragmentShader.replace("#include <color_fragment>", `
        #include <color_fragment>
        vec3 pt = cameraPosition - vViewPosition * mat3(viewMatrix);
        vec2 st = vec2(pt.x + .63*pt.z, pt.y + .21*pt.z);
        float nearTrim = 1.-smoothstep(.028,.15,length(fwidth(st)));
        diffuseColor.rgb *= 1.+(aveGrain(floor(st*19.))-.5)*.138*nearTrim;
      `);
    }
    else {
      s.fragmentShader =
        grit + s.fragmentShader.replace("#include <color_fragment>", "#include <color_fragment>\n" +
          (finish === "granite" ? granite : masonry));
    }
    if (finish === "trim") trimFinish(s);
    if (["facade", "district", "trim", "granite"].includes(finish)) {
      summerWalls(s, finish === "district" ? "surveyFt.y-districtBase" : "surveyFt.y", "0.");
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
