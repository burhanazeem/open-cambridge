// Walk only. Preserve geometry mode and the materials owned by special studies.
import { Color } from "three";
import { hampshirePaint } from "./intersection.js";
import { pavingGLSL, pavingGrain } from "./paving-grain.mjs";
import { sidewalkStone, streetStone } from "./paving-stone.mjs";
import { neighborhoodPaint, pairedMarkings } from "./neighborhood-paint.mjs";

// Keep aggregate, shallow cracks and curb dust in ground coordinates. The
// street network doesn't tell us where the tires run on residential streets.
function residentialRoad(shader) {
  shader.uniforms.pvBed = { value: pavingGrain() };
  shader.fragmentShader = pavingGLSL + shader.fragmentShader.replace(
    "#include <color_fragment>", `
    #include <color_fragment>
    {
      vec2 pointFt=(cameraPosition-vViewPosition*mat3(viewMatrix)).xz;
      vec4 grit=texture2D(pvBed,pointFt*.089);
      vec4 mottle=texture2D(pvBed,pointFt*.0157);
      vec4 age=texture2D(pvBed,pointFt*.0023);
      float pixel=length(fwidth(pointFt));
      float nearFt=1.-smoothstep(.06,.46,pixel);
      vec2 shade=texture2D(aoMap,vAoMapUv).rg;
      float gutter=clamp((shade.r-shade.g)*1.45,0.,1.);
      vec3 binder=mix(vec3(.082,.09,.102),vec3(.196,.18,.166),
                      clamp(age.b*1.32+mottle.b*.38-.35,0.,1.));
      binder*=1.+.74*(grit.r-.46)+.21*(grit.g-.5)+.32*(mottle.r-.46);
      float seam=smoothstep(.15,.81,mottle.a)*smoothstep(.16,.69,age.b);
      binder=mix(binder,vec3(.033,.032,.03)*(.68+grit.r),seam*nearFt*.85);
      binder=mix(binder,vec3(.195,.136,.083)*(.68+grit.r),gutter*mottle.b*.58);
      binder*=1.-.46*gutter*gutter;
      diffuseColor.rgb=mix(diffuseColor.rgb,pvDebris(binder,pointFt,gutter,pixel),
                           1.-smoothstep(195.,510.,length(vViewPosition)));
    }
    `);
}

// Keep the existing lighting and shadow hooks. A separate material identity
// lets wet reflections and the Mass Ave study keep their own shader chains.
export function neighborhoodMaterials(mats) {
  function finish(key, apply) {
    const original = mats[key], mat = original.mat.clone();
    mat.customProgramCacheKey = () => "oc-neighborhood-" + key;
    mat.onBeforeCompile = (shader) => {
      original.mat.onBeforeCompile(shader);
      apply(shader);
    };
    return { ...original, mat };
  }
  return Object.assign(Object.create(mats), {
    walk: finish("walk", sidewalkStone), curb: finish("curb", streetStone),
    pave: finish("pave", residentialRoad),
  });
}

// Use the Hampshire study's exact plan rectangles. Tag them for the
// same weathering and terrain cuts as the recovered bike stencils.
function crossingPaint(solid, x, y) {
  if (Math.hypot(x-3531.8, y+2085.4) > 680) return;
  for (const [a,b,h,length,width,color,rotation=0] of hampshirePaint()) {
    const angle = Math.atan2(-.739,.674)+rotation;
    const u = Math.cos(angle), v = Math.sin(angle);
    const at = (s,t) => [a+s*u*length/2-t*v*width/2, b+s*v*length/2+t*u*width/2, h+.004];
    solid.quad(at(-1,-1),at(1,-1),at(1,1),at(-1,1),new Color(color));
  }
}

export function blockFinish(streets, surfaces, paint, x, y, avenue) {
  if (surfaces && surfaces.labels.length !== streets.walks.length) surfaces = null;
  return {
    labels: surfaces?.labels ?? [], wells: surfaces?.wells ?? [], lids: surfaces?.lids ?? [],
    paired: pairedMarkings(paint, streets.markings, avenue),
    paint(solid) {
      neighborhoodPaint(solid, paint, x, y, avenue);
      crossingPaint(solid, x, y);
    },
  };
}


// Repeatable views for checking a junction on foot, in Geometry and above.
// In local feet, heading clockwise from north and pitch in radians.
const corners = new Map([
  ["ash", [-3372, -829, .20, -.11]],
  ["prospect", [3537.3, -2135.9, .58, -.32]],
  ["antrim", [2274.5, -2681.3, -2.54, -.09]],
  ["berkshire", [5996, -2103, .5, -.07]],
  ["central", [2193.87, -4456.16, 2.276, -.38]],
  ["cambridge", [5228, -1896, 1.91, -.21]],
  ["norfolk", [3913, -2505, 2.40, -.32]],
]);
export function crossingView(id) {
  const view = corners.get(id);
  if (!view) return;
  const [x, y, yaw, tilt] = view;
  return { x, y, yaw, tilt, focus: [x+35*Math.sin(yaw), y+35*Math.cos(yaw)] };
}
