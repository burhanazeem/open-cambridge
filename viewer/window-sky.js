import { streetSkyGLSL } from "./street-sky.js";
import { diceGLSL, roomGLSL } from "./rooms.js";
import { art } from "./architecture.js";
import { summerPreview } from "./summer-preview.mjs";
import { summerGlazing } from "./summer-coating.mjs";

// Room-space eye ray, shared by real panes and by the painted windows in facade textures.
export function reflectSky(material, sky) {
  material.userData.reflective = true;
  if (summerPreview) {
    material.userData.architecture = true;
    material.defaultAttributeValues = { ...material.defaultAttributeValues, wallBase: [0] };
  }
  material.customProgramCacheKey = () => "oc-window-sky-v1" + "-rooms";
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, {
      ocSun: sky.towardSun, ocHigh: sky.high, ocLow: sky.low, ocLite: sky.lite,
      ocDay: art.day, ocGlow: art.glow, ocLateNight: art.lateNight, ocOn: art.on
    });
    shader.vertexShader = `
      attribute vec4 room, pane;
      ${summerPreview ? "attribute float wallBase; varying float vGlassLevel;" : ""}
      flat varying vec4 vRoom;
      flat varying vec4 vPane;
      flat varying vec4 vDice;
      varying vec3 vRay, vSide, vFace;
      varying vec2 vAt;
      ${diceGLSL}
    ` + shader.vertexShader.replace("#include <project_vertex>", `
      #include <project_vertex>
      vec4 ocAt = vec4(transformed,1.0);
      vec3 ocN = objectNormal;
      #ifdef USE_INSTANCING
        ocAt = instanceMatrix*ocAt;
        ocN = mat3(instanceMatrix)*ocN;
      #endif
      vFace = normalize(mat3(modelMatrix)*ocN);
      vSide = normalize(cross(vec3(0.,1.,0.),vFace)+vec3(1e-6,0.,0.));
      vRay = (modelMatrix*ocAt).xyz-cameraPosition;
      ${summerPreview ? "vGlassLevel = (modelMatrix*ocAt).y - wallBase;" : ""}
      vRoom = room; vPane = pane; vDice = ocDice(room.z);
      vAt = pane.xy+(uv-.5)*pane.zw;
    `);
    shader.fragmentShader = `
      uniform vec3 ocSun, ocHigh, ocLow;
      uniform bool ocLite;
      uniform float ocOn;
      ${summerPreview ? "varying float vGlassLevel;" : ""}
      flat varying vec4 vRoom;
      flat varying vec4 vPane;
      flat varying vec4 vDice;
      varying vec3 vRay, vSide, vFace;
      varying vec2 vAt;
      ${streetSkyGLSL}
      ${roomGLSL}
    ` + shader.fragmentShader.replace("#include <opaque_fragment>", `
      if (ocOn>.5 && vRoom.x>0.) {
        vec3 ocN = normalize(vFace), ocEye = -normalize(vRay);
        if (dot(ocN,ocEye)<0.) ocN = -ocN;
        vec3 sunIn = min(reflectedLight.directDiffuse/max(diffuseColor.rgb,vec3(.03)),vec3(1.5));
        vec3 inside = ocRoom(vAt,vec3(dot(vRay,vSide),vRay.y,dot(vRay,ocN)),vRoom,vPane,vDice,sunIn,ocLite);
        outgoingLight = ocGlass(inside,ocN,ocEye,ocSun,ocHigh,ocLow);
        ${summerPreview ? `
        outgoingLight = summerPane(inside,outgoingLight,ocN,ocEye,
          vec3(cameraPosition.x+vRay.x,vGlassLevel,cameraPosition.z+vRay.z),
          vAt,vPane,vRoom,ocSun,ocHigh,ocLow,ocDay,length(vRay)*.0011);` : ""}
      } else {
        // Keep the existing sky reflection for skylights and views without rooms.
        vec3 ocEye = normalize(vViewPosition);
        vec3 ocRay = (vec4(reflect(-ocEye,normal),0.0)*viewMatrix).xyz;
        float ocF = pow(1.0-clamp(abs(dot(ocEye,normal)),0.0,1.0),5.0);
        float ocRise = smoothstep(-0.09,0.34,ocRay.y);
        vec3 ocSky = ocLite ? streetSkyLite(ocRay,ocSun,ocHigh,ocLow)
                            : streetSky(ocRay,ocSun,ocHigh,ocLow);
        float ocPane = clamp(dot(diffuseColor.rgb,vec3(.21,.72,.07))*3.0,.15,1.0);
        outgoingLight = mix(outgoingLight,ocSky*(.54+.38*ocPane),
                             (.035+.22*ocRise+.32*ocF)*(.6+.4*ocPane));
      }
      #include <opaque_fragment>
    `);
    summerGlazing(shader, false);
  };
}

// Three.js does not carry shader hooks across Material.clone().
export function keepShader(copy, source) {
  if (Object.hasOwn(source, "onBeforeCompile")) {
    copy.onBeforeCompile = source.onBeforeCompile;
    copy.customProgramCacheKey = source.customProgramCacheKey;
  }
  return copy;
}
