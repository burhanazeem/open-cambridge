// One wall material per block. The finish index and a row-specific offset
// travel in the unused UV pair on solid faces, leaving picking and the
// positions of the original triangles intact.
import * as T from "three";
import { shaded } from "./avenue-light.mjs";

export const finishes = ["brick", "stone", "concrete", "metal", "wood", "glass", "stucco", "drum"];

const finish = `
  vec3 grid = cameraPosition - vViewPosition * mat3(viewMatrix);
  grid.y -= districtBase;
  vec3 N = vNormal * mat3(viewMatrix);
  vec2 axis = vec2(-N.z, N.x) * (gl_FrontFacing ? 1. : -1.);
  vec2 ft = vec2(dot(grid.xz, axis/max(length(axis),.001)), grid.y);
  ft.x += vUv.y;
  float kind = vUv.x;
  float px = max(.001,length(fwidth(ft))*.52);
  float fine = 1.-smoothstep(.025,.17,px);
  float course = 1.-smoothstep(.04,.165,px);
  float relief = 1.-smoothstep(.45,1.65,px);
  vec3 color = diffuseColor.rgb;
  float pore = aveGrain(floor(ft*24.))-.5;
  float streak = aveGrain(floor(ft*vec2(4.,.13)))-.5;
  float mottling = aveGrain(floor(ft*vec2(.46,.79)))-.5;
  if (kind<.5) {
    // Running bond, slight differences between firings and recessed mortar.
    vec2 q=ft/vec2(.68,.222);
    q.x+=.5*mod(floor(q.y),2.);
    float fired=aveGrain(floor(q));
    vec2 edge=(.5-abs(fract(q)-.5))*vec2(.68,.222);
    // Fade the narrow horizontal joints first. A 2.66-inch course
    // cannot be resolved when a pixel begins to span half a brick.
    vec2 footprint=fwidth(ft);
    vec2 mortar=(1.-smoothstep(vec2(0.),.019+footprint*.43,edge))
        * (1.-smoothstep(vec2(.089,.043),vec2(.224,.136),footprint));
    float joint=max(mortar.x,mortar.y);
    color*=1.+course*(fired-.5)*.43+fine*(pore*.25+streak*.052);
    color=mix(color,vec3(.36,.304,.248),.49*joint+.055*(1.-course));
    color*=1.-.15*fine*(1.-smoothstep(.01,.036,fract(q.y)*.222));
  } else if(kind<2.5 || (kind>4.5 && kind<5.5)) {
    // Alternating block joints or a regular grid of precast / enamel panels.
    bool stone=kind<1.5;
    vec2 size=stone?vec2(3.82,1.65):vec2(5.16,3.74);
    vec2 q=ft/size;
    if(stone) q.x+=.5*mod(floor(q.y),2.);
    vec2 edge=(.5-abs(fract(q)-.5))*size;
    float joint=1.-smoothstep(.008,.036+px*.7,min(edge.x,edge.y));
    float lot=aveGrain(floor(q))-.5;
    color*=1.+relief*(lot*(stone?.154:.07)-.31*joint)+fine*(pore*.13+streak*.08);
    color*=1.-.103*course*(1.-smoothstep(.0,.072,fract(q.y)*size.y));
    if(kind>4.5) color*=vec3(.82,.94,1.07);
  } else if(kind<4.5) {
    bool boards=kind>3.5;
    float q=boards?ft.y/.41:ft.x/.59;
    float lap=fract(q);
    float rib=1.-smoothstep(.04,.14+px*.83,min(lap,1.-lap));
    color*=1.+course*(.105*(lap-.5)-rib*.39)+fine*(pore*.076+streak*.086);
  } else if(kind>6.5) {
    // Horizontal casting lifts continue around the concrete parking ramps.
    float lift=mod(ft.y,11.94);
    float joint=min(abs(lift-3.83),min(lift,11.94-lift));
    float stripe=aveGrain(floor(vec2(ft.x*2.,ft.y/11.94)))-.5;
    color*=1.+.084*streak+.064*stripe+.19*fine*pore;
    color*=1.-relief*.48*(1.-smoothstep(.025,.086+px*.7,joint));
    color*=.86+.14*smoothstep(.0,1.98,11.94-lift);
  } else {
    color*=1.+pore*.184*fine+.045*streak*course;
  }
  float rain=aveGrain(floor(vec2(ft.x*1.58,vUv.y)))-.5;
  color*=1.+.036*mottling*course+.038*rain*relief;
  color*=.82+.18*smoothstep(.0,2.15+.39*rain,grid.y);
  diffuseColor.rgb=color;
`;

export function districtWall(field, mobile) {
  const wall = shaded(
    new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }),
    field,
    mobile,
    "district",
  );
  wall.defines = { USE_UV: "", DISTRICT_WALL: 1 };
  wall.userData.architecture = true;
  wall.defaultAttributeValues = { wallBase: [0] };
  const light = wall.onBeforeCompile;
  wall.onBeforeCompile = (shader) => {
    light(shader);
    shader.vertexShader =
      "attribute float wallBase; varying float districtBase;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n districtBase=wallBase;",
      );
    shader.fragmentShader = "varying float districtBase;\n" + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <color_fragment>",
      "#include <color_fragment>\n{" + finish + "}",
    );
  };
  return wall;
}
