// Share Walk's analytical sky and block silhouette. The fleet owns neither
// texture and does not need another render pass when a vehicle moves.
import * as T from "three";
import { streetSkyGLSL } from "./street-sky.js";
import { mirror } from "./avenue-glass.mjs";

export function fleetPaint(environment) {
  const material = new T.MeshLambertMaterial({vertexColors:true});
  if (!environment) return material;
  const {sky,field}=environment;
  const uniforms={roof:{value:null},fieldCenter:{value:new T.Vector2()},fieldSpan:{value:1}};
  material.onBeforeRender=()=>{
    const f=field();
    uniforms.roof.value=f?.texture??null;
    if(f)uniforms.fieldCenter.value.copy(f.center);
    uniforms.fieldSpan.value=f?.span??1;
  };
  material.onBeforeCompile=shader=>{
    for(const key of ["high","low","towardSun","cloudBias","nightFactor","dusk"])shader.uniforms[key]=sky[key];
    Object.assign(shader.uniforms,uniforms);
    shader.vertexShader=`
      attribute float finish;
      varying vec3 vehiclePoint,vehicleLocal;
      varying float surface;
    `+shader.vertexShader.replace("#include <project_vertex>",`
      #include <project_vertex>
      vehiclePoint=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
      vehiclePoint.y=position.y;
      vehicleLocal=position;
      surface=finish;
    `);
    shader.fragmentShader=`
      varying vec3 vehiclePoint,vehicleLocal;
      varying float surface;
      uniform vec3 towardSun, high, low;
      uniform float nightFactor,dusk,cloudBias;
      vec3 outward;
      float dark;
      #define COMPACT_GLASS 1
      ${streetSkyGLSL}
      ${mirror}
    `+shader.fragmentShader.replace("#include <opaque_fragment>",`
      float pixel=length(fwidth(vehiclePoint))*.21;
      if(surface>1.5) {
        outgoingLight+=diffuseColor.rgb*.83;
      } else if(surface>.5) {
        outward=inverseTransformDirection(normal,viewMatrix);
        vec3 eye=inverseTransformDirection(-normalize(vViewPosition),viewMatrix);
        vec3 r=reflect(eye,outward);
        dark=max(nightFactor,dusk*.9);
        vec3 reflected=fieldSpan>1.?cityMirror(vehiclePoint,outward,r,pixel):streetSkyLite(r,towardSun,high,low)*.45;
        float edge=pow(1.-clamp(dot(-eye,outward),0.,1.),3.);
        vec3 cabin=outgoingLight*.55;
        // An inner row of grab poles and overhead lighting, shifted with
        // the viewer. Avoid the front windscreen and simplify at distance.
        if(abs(vehicleLocal.x)>3.4 && pixel<.09){
          float z=vehicleLocal.z+dot(eye.xz,vec2(outward.z,-outward.x))*1.4;
          float pole=1.-smoothstep(.025,.067+pixel,abs(mod(z+.5,4.44)-2.22));
          float strip=1.-smoothstep(.055,.11+pixel,abs(vehicleLocal.y+eye.y*1.4-8.04));
          cabin=mix(cabin,vec3(.51,.31,.082),pole*.62);
          cabin+=vec3(.82,.88,.78)*strip*(.07+dark*.8);
        }
        outgoingLight=mix(cabin,reflected*vec3(.61,.79,.89),.43+edge*.45);
      }
      #include <opaque_fragment>
    `);
  };
  return material;
}
