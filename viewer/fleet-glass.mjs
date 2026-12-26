// Share Walk's analytical sky and block silhouette. The fleet owns neither
// texture and does not need another render pass when a vehicle moves.
import * as T from "three";
import { streetSkyGLSL } from "./street-sky.js";
import { mirror } from "./avenue-glass.mjs";

// One value per visible instance, no material or texture per vehicle. Do
// not print a lead number on a coach or interpret an opaque vehicle ID.
export function fleetNumber(mesh, slot, label) {
  const geometry = mesh.geometry;
  if (!geometry.attributes.numbering) {
    const values = new Float32Array(mesh.instanceMatrix.count);
    geometry.setAttribute("numbering", new T.InstancedBufferAttribute(values, 1).setUsage(T.DynamicDrawUsage));
  }
  const attr = geometry.attributes.numbering;
  const value = /^[1-9]\d{2,3}$/.test(label) ? Number(label) : 0;
  if (attr.getX(slot) === value) return false;
  attr.setX(slot, value);
  attr.needsUpdate = true;
  return true;
}
export function fleetPaint(environment, style = "train") {
  const material = new T.MeshLambertMaterial({ vertexColors: true });
  if (!environment?.sky || !environment?.field) return material;
  material.defines = { ...material.defines, BUS_BODY: style === "bus" ? 1 : 0 };
  const { sky, field } = environment;
  const uniforms = { roof: { value: null }, fieldCenter: { value: new T.Vector2() }, fieldSpan: { value: 1 } };
  material.onBeforeRender = () => {
    const f = field();
    uniforms.roof.value = f?.texture ?? null;
    if (f) uniforms.fieldCenter.value.copy(f.center);
    uniforms.fieldSpan.value = f?.span ?? 1;
  };
  material.onBeforeCompile = (shader) => {
    for (const key of ["high", "low", "towardSun", "cloudBias", "nightFactor", "dusk"])
      shader.uniforms[key] = sky[key];
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader =
      `
      attribute float finish, numbering;
      varying vec3 vehiclePoint,vehicleLocal;
      varying float surface, unitNumber;
    ` +
      shader.vertexShader.replace(
        "#include <project_vertex>",
        `
      #include <project_vertex>
      vehiclePoint=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
      vehiclePoint.y=position.y;
      vehicleLocal=position;
      surface=finish; unitNumber=numbering;
    `,
      );
    shader.fragmentShader =
      `
      varying vec3 vehiclePoint,vehicleLocal;
      varying float surface, unitNumber;
      uniform vec3 towardSun, high, low;
      uniform float nightFactor,dusk,cloudBias;
      vec3 outward;
      float dark;
      #define COMPACT_GLASS 1
      ${streetSkyGLSL}
      ${mirror}
      // Three columns by five rows of enamel lettering. Read left to right
      // from either sidewalk, even on a reverse-facing train.
      float fleetInk(vec2 xy,float id){
        vec2 uv=xy/vec2(.42,.67)+vec2(2.,.5);
        if(id<1.||uv.x<0.||uv.x>=4.||uv.y<0.||uv.y>=1.)return 0.;
        int place=int(uv.x);
        int value=int(id)/(place==0?1000:place==1?100:place==2?10:1);
        if(value<1)return 0.;
        const int numeral[10]=int[10](31599,11415,29671,29647,23497,31183,31215,29257,31727,31695);
        ivec2 cell=ivec2(fract(uv)*vec2(4.,6.));
        if(cell.x==3||cell.y==5)return 0.;
        return float((numeral[value%10]>>(cell.y*3+2-cell.x))&1);
      }

    ` +
      shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
      float pixel=length(fwidth(vehiclePoint))*.21;
      if(surface<.5 && unitNumber>0. && pixel<.052 && abs(vehicleLocal.x)>4.03) {
        #if BUS_BODY == 1
          vec2 offset=vehicleLocal.zy-vec2(12.9,9.33);
        #else
          vec2 offset=vehicleLocal.zy-vec2(18.9,vehicleLocal.x>4.67||vehicleLocal.x< -4.67?11.19:9.92);
        #endif
        offset.x*=-sign(vehicleLocal.x);
        outgoingLight=mix(outgoingLight,vec3(.012,.018,.023),fleetInk(offset,unitNumber)*(1.-smoothstep(.024,.052,pixel)));
      } else if(surface>1.5 && surface<2.5) {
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
        if(surface>2.5 && pixel<.085){
          // A second plane behind the glass for the dash, steering wheel,
          // seat and driver silhouette. No individual riders are identified.
          vec2 p=vehicleLocal.xy+1.58*vec2(dot(eye.xz,vec2(outward.z,-outward.x)),eye.y);
          bool bus=surface<3.5;
          p-=bus?vec2(1.91,5.29):vec2(2.29,abs(vehicleLocal.z)>35.?7.34:8.29);
          float head=1.-smoothstep(.37,.46,length((p-vec2(0.,.57))*vec2(1.16,1.)));
          float torso=1.-smoothstep(.78,.91,length((p+vec2(0.,.68))*vec2(.96,.81)));
          float vest=1.-smoothstep(.047,.1,abs(abs(p.x)-.41));
          cabin=mix(cabin,vec3(.013,.018,.023),max(head,torso));
          cabin+=torso*(vest*vec3(.29,.38,.11)+vec3(.088,.117,.031));
          float wheel=1.-smoothstep(.055,.095,abs(length((p+vec2(.09,.84))*vec2(1.,1.8))-.75));
          float dash=1.-smoothstep(-1.17,-1.03,p.y);
          cabin=mix(cabin,vec3(.014,.017,.021),max(wheel,dash));
          float bar=1.-smoothstep(.037,.067,abs(p.x+3.39));
          cabin+=vec3(.42,.29,.008)*bar;
        }else if(abs(vehicleLocal.x)>3.4 && pixel<.09){
          float z=vehicleLocal.z+dot(eye.xz,vec2(outward.z,-outward.x))*1.4;
          float pole=1.-smoothstep(.025,.067+pixel,abs(mod(z+.5,4.44)-2.22));
          float strip=1.-smoothstep(.055,.11+pixel,abs(vehicleLocal.y+eye.y*1.4-8.04));
          float height=vehicleLocal.y+eye.y*1.55;
          float seatWidth=abs(mod(z+1.23,2.76)-1.38);
          float seat=(1.-smoothstep(.84,1.04,seatWidth))*(1.-smoothstep(5.44,5.58,height+.21*seatWidth*seatWidth));
          cabin=mix(cabin,vec3(.026,.057,.105),.8*seat);
          float handle=(1.-smoothstep(.054,.079,abs(seatWidth-.68)))*(1.-smoothstep(.18,.24,abs(height-5.52)));
          cabin+=vec3(.19,.19,.18)*handle;
          float rail=1.-smoothstep(.034,.072+pixel,abs(height-7.51));
          cabin=mix(cabin,vec3(.51,.31,.082),max(rail*.5,pole*.62));
          cabin+=vec3(.82,.88,.78)*strip*(.07+dark*.8);
        }
        outgoingLight=mix(cabin,reflected*vec3(.61,.79,.89),.43+edge*.45);
      }
      #include <opaque_fragment>
    `,
      );
  };
  return material;
}
