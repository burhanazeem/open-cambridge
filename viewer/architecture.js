// Shared light on walls, trim and pavement for the illustrated walk. Geometry view never uses it.
// The finishes share the existing scene geometry, lights and render passes.
import { Color, Vector3 } from "three";
import { streetSkyGLSL } from "./street-sky.js";
import { roomGLSL } from "./rooms.js";
import { trimFinish } from "./summer-roof.mjs";
import { graphics, summerPreview } from "./summer-preview.mjs";
import { genericRelief } from "./generic-materials.mjs";
import { summerWalls, summerGlazing, summerClapboards } from "./summer-coating.mjs";

// One set of uniforms for every material, written by lighting.js. `on` stays at zero until the
// walk turns the detail on, so other pages that share these modules keep their own look.
export const art = {
  on: { value: 0 },
  sun: { value: new Vector3(0.6, 0.6, 0.4) },
  cool: { value: new Color(1, 1, 1) },
  warm: { value: new Color(1, 1, 1) },
  high: { value: new Color() },
  low: { value: new Color() },
  lite: { value: false },
  day: { value: 1 },
  glow: { value: 0 },
  lateNight: { value: false },
  depth: { value: 1 },
};

// Multipliers in linear light. Shade leans to slate blue while sunlit paint leans to cream.
// day and glow set how much daylight and lamplight reach the rooms behind the glass.
const moods = {
  springAfterRain: { cool: [0.94, 0.94, 1.02], warm: [1.18, 1.07, 0.88], day: 1, glow: 0.3 },
  morning: { cool: [0.72, 0.86, 1.12], warm: [1.05, 1.0, 0.9], day: 0.95, glow: 0.2 },
  day: { cool: [0.76, 0.88, 1.08], warm: [1.05, 1.01, 0.92], day: 1, glow: 0.15 },
  golden: { cool: [0.66, 0.77, 1.0], warm: [1.12, 1.0, 0.82], day: 0.62, glow: 0.62 },
  blueHourEmber: { cool: [0.86, 0.92, 1.1], warm: [1.08, 1.0, 0.9], day: 0.16, glow: 0.95 },
  lateNight: { cool: [.92, .98, 1.05], warm: [.87, .98, 1.1], day: .05, glow: 1 },
  rain: { cool: [0.88, 0.95, 1.1], warm: [1.05, 1, 0.92], day: 0.05, glow: 1 },
};
// sky holds the dome's own uniforms, so live weather and night reach the walls and rooms too.
export function setMood(name, sky, compact, night = 0) {
  const m = moods[name] ?? moods.day;
  art.cool.value.setRGB(...m.cool);
  art.warm.value.setRGB(...m.warm);
  // After dark the rooms lose their daylight and the lamps come up.
  art.day.value = m.day + (0.05 - m.day) * night;
  art.glow.value = m.glow + (1 - m.glow) * night;
  // Contact shade eases off at night, when there is little light left to take away.
  art.depth.value = 1 - 0.5 * night;
  art.lateNight.value = name === "lateNight";
  art.lite.value = compact;
  art.sun.value.copy(sky.towardSun.value);
  art.high.value.copy(sky.high.value);
  art.low.value.copy(sky.low.value);
}

const shadeGLSL = `
  uniform float ocOn, ocDepth;
  uniform vec3 ocCool, ocWarm;
  varying float vHeight;
  varying vec2 vWall;
  varying vec3 vTurn;
  // Runs on nearly every pixel of the street, so it uses short curves instead of exponentials.
  vec3 ocLight(vec3 direct, vec3 ambient, float side){
    // vTurn is worked out per vertex: how upright the face is, its turn to the sun, its tilt.
    float foot = 1.;
    #ifndef OC_GROUND
    // Walls and foundations sink into shade over the last two feet above the sidewalk.
    float up = max(vHeight-.12,0.), a = 1./(1.+.18*up*up), b = 1./(1.+.27*up);
    foot -= vTurn.x*(.64*a*a+.20*b*b);
    // Below an eave: a tight dark line under the cornice, then a longer soft falloff.
    float under = vWall.x>0. && vHeight<=vWall.x ? vWall.x-vHeight : 99.;
    a = 1./(1.+.3*under*under); b = 1./(1.+.3*under);
    foot *= 1.-vTurn.x*(.42*a*a+.16*b*b);
    // Soffits, porch ceilings and the bottoms of bays see the street and hardly any sky.
    foot *= 1.-.50*smoothstep(.45,.9,-vTurn.z*side);
    foot = mix(1.,foot,ocDepth);
    #endif
    // Open sky comes mostly from the sun's half of the dome, so the facets of a bay separate.
    vec3 c = (direct*ocWarm+ambient*ocCool*(1.+vTurn.x*(.24*vTurn.y*side-.04)))*foot;
    // A soft shoulder keeps white clapboard cream instead of clipping to paper.
    float peak = max(c.r,max(c.g,c.b));
    if (peak<=.62) return c;
    vec3 x = max(c-.62,vec3(0.))/.46;
    vec3 rolled = min(c,vec3(.62))+.38*(1.-1./(1.+x*(1.+x*(.5+x*.1667))));
    // Hold most of the hue on the way up, or warm light turns pink.
    return mix(rolled,c*(max(rolled.r,max(rolled.g,rolled.b))/peak),.65);
  }
`;

// kind: "wall" for walls and trim, "facade" for textures with painted windows, "ground" for pavement.
// An explicit surface opts generic walls and roofs into the shared High relief sheet.
export function shadeArchitecture(material, kind = "wall", surface = "") {
  const scanned = graphics === "full" && surface;
  const facade = kind === "facade";
  // Terrain seating supplies the vertical translation per vertex or instance.
  // A block on level ground has no offset. Trim has no eave by default.
  if (kind !== "ground") material.userData.architecture = true;
  material.defaultAttributeValues = { wallBase: [0], wallInfo: [0, 0] };
  material.customProgramCacheKey = () => "oc-architecture-" + kind + (scanned ? "-" + surface : "");
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { ocOn: art.on, ocDepth: art.depth, ocSun: art.sun, ocCool: art.cool, ocWarm: art.warm });
    if (facade) Object.assign(shader.uniforms,
      { ocHigh: art.high, ocLow: art.low, ocLite: art.lite, ocDay: art.day, ocGlow: art.glow, ocLateNight: art.lateNight });
    // wallInfo holds the eave height and a seed. Meshes without it read zero, meaning no eave.
    shader.vertexShader = `
      attribute vec2 wallInfo;
      attribute float wallBase;
      uniform vec3 ocSun;
      varying vec3 vTurn${facade ? ", vRay" : ""};
      varying float vHeight;
      varying vec2 vWall;
    ` + shader.vertexShader.replace("#include <project_vertex>", `
      #include <project_vertex>
      vec4 ocAt = vec4(transformed,1.0);
      #ifdef USE_INSTANCING
        ocAt = instanceMatrix*ocAt;
      #endif
      ocAt = modelMatrix*ocAt;
      vHeight = ocAt.y - wallBase;
      ${facade ? "vRay = ocAt.xyz-cameraPosition;" : ""}
      vWall = wallInfo;
      vec3 ocFace = inverseTransformDirection(transformedNormal,viewMatrix);
      vTurn = vec3(1.-smoothstep(.35,.75,abs(ocFace.y)),dot(ocFace.xz,normalize(ocSun.xz)),ocFace.y);
    `);
    shader.fragmentShader = (kind === "ground" ? "#define OC_GROUND\n" : "") + shadeGLSL + (facade ? `
      uniform vec3 ocSun, ocHigh, ocLow;
      uniform bool ocLite;
      varying vec3 vRay;
      ${streetSkyGLSL}
      ${roomGLSL}
    ` : "") +
    shader.fragmentShader.replace("#include <opaque_fragment>", `
      if (ocOn>.5) {
        ${kind === "ground" ? "float ocSeat = 1.;\n#ifdef USE_AOMAP\nocSeat = mix(1.,ambientOcclusion,.85);\n#endif" : ""}
        outgoingLight = ocLight((reflectedLight.directDiffuse+reflectedLight.directSpecular)${kind === "ground" ? "*ocSeat" : ""},
          reflectedLight.indirectDiffuse+reflectedLight.indirectSpecular,faceDirection);
        ${facade ? `
        // Painted glass is stored with half alpha. One bay of the texture is one room.
        vec2 ocUx = dFdx(vMapUv), ocUy = dFdy(vMapUv);
        vec3 ocRx = dFdx(vRay), ocRy = dFdy(vRay);
        float glassy = clamp((1.-diffuseColor.a)*2.1,0.,1.);
        if (glassy>.02) {
          vec3 ocN = inverseTransformDirection(normal,viewMatrix);
          vec3 ocSide = normalize(cross(vec3(0.,1.,0.),ocN)+vec3(1e-6,0.,0.));
          float ocAlong = dot(vRay,ocSide);
          vec2 ocU = vec2(ocUx.x,ocUy.x), ocV = vec2(ocUx.y,ocUy.y);
          vec2 ocS = vec2(dot(ocRx,ocSide),dot(ocRy,ocSide)), ocT = vec2(ocRx.y,ocRy.y);
          float wide = clamp(length(ocS)/max(length(ocU),1e-6),5.,14.), tall = clamp(length(ocT)/max(length(ocV),1e-6),7.,16.);
          float way = dot(ocS,ocU)<0. ? -1. : 1.;
          vec2 bay = floor(vMapUv), f = vMapUv-bay;
          vec4 room = vec4(wide,tall,fract(vWall.y)*37.+ocHash2(bay)*61.,vWall.y);
          vec4 pane = vWall.y>1.5 ? vec4(0.,tall*.5,wide,tall*.96) : vec4(0.,tall*.5,wide*.46,tall*.5);
          vec3 sunIn = min(reflectedLight.directDiffuse/max(diffuseColor.rgb,vec3(.03)),vec3(1.5));
          vec3 inside = ocRoom(vec2((f.x-.5)*way*wide,f.y*tall),vec3(ocAlong,vRay.y,dot(vRay,ocN)),room,pane,ocDice(room.z),sunIn,ocLite);
          vec3 ocLightThrough = ocGlass(inside,ocN,-normalize(vRay),ocSun,ocHigh,ocLow);
          ${summerPreview ? `
          ocLightThrough = summerPane(inside,ocLightThrough,ocN,-normalize(vRay),
            vec3(cameraPosition.x+vRay.x,vHeight,cameraPosition.z+vRay.z),
            vec2((f.x-.5)*way*wide,f.y*tall),pane,room,ocSun,ocHigh,ocLow,ocDay,length(vRay)*.0011);` : ""}
          outgoingLight = mix(outgoingLight,ocLightThrough,glassy);
        }` : ""}
      }
      #include <opaque_fragment>
    `);
    if (kind !== "ground") {
      if (!material.map && !facade && !scanned) trimFinish(shader);
      summerWalls(shader);
      summerClapboards(shader, material.map);
    }
    if (facade) summerGlazing(shader, true);
    if (scanned) genericRelief(shader, surface);
  };
  return material;
}
