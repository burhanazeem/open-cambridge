// Optional illustrated Walk pass. World coordinates and wave elevations use
// survey feet. Keep municipal material classes and all collision meshes intact.
import { centralArea } from "./avenue-asphalt.mjs";
import * as T from "three";
import { aerialAsphalt } from "./aerial-surface.mjs";
import { Batch } from "./ground.js";
import { aerialTurf, dryLawn, lawnShader } from "./memorial-lawn.mjs";
import { riverWater } from "./memorial-water.mjs";
import { basins, mirrorTiles } from "./shoreline.mjs";
import { visibleWater, cropMirror } from "./summer-mirror.mjs";
import { reflectCamera, clipBelowStreet } from "./rain.js";

const finishes = new WeakSet();
let aggregate;

// Use the kiosk study's local CC0 asphalt scans (tour/light/README.md).
// One grain sampler on phones. Desktop adds the matching tangent normals.
function roadMaps(compact, redraw) {
  if (aggregate) return aggregate;
  const loader = new T.TextureLoader();
  const ready = { value: 0 };
  const scans = { asphaltStrength: ready };
  let loaded = 0;
  function scan(type) {
    const map = loader.load("tour/light/asphalt_02_" + type + ".webp", () => {
      if (++loaded === (compact ? 1 : 2)) {
        ready.value = 1;
        redraw();
      }
    });
    map.wrapS = map.wrapT = T.RepeatWrapping;
    // Read the diffuse scan as a scalar modulation around its measured mean,
    // not as linear albedo. The existing pavement owns the base colour.
    map.anisotropy = compact ? 2 : 4;
    return { value: map };
  }
  scans.asphaltScan = scan("diff");
  if (!compact) scans.asphaltSlope = scan("nor_gl");
  return aggregate = scans;
}

const groundMask = `
  vec2 summerFt = (cameraPosition - vViewPosition * mat3(viewMatrix)).xz;
  float summerNear = 1. - smoothstep(110., 345., length(vViewPosition));
`;

function asphalt(shader, maps) {
  Object.assign(shader.uniforms, maps);
  const relief = !!maps.asphaltSlope;
  // Vary the tile phase over broad areas. A single row of repeated cracks
  // along a 600 ft road is conspicuous even when individual grains are tiny.
  const finish = `
    ${groundMask}
    vec2 summerUV = summerFt * .1016;
    vec2 otherUV = vec2(-summerUV.y, summerUV.x) + vec2(.43,.27);
    float summerPatch = smoothstep(.21,.79,texture2D(pvBed, summerFt*.0057).b);
    float bitumen = mix(texture2D(asphaltScan, summerUV).g, texture2D(asphaltScan, otherUV).g, summerPatch);
    float amount = summerNear * asphaltStrength;
    // The scan's cracks aren't Central Square's, where the real ones are drawn.
    float ownCracks = ${centralArea("summerFt")};
    bitumen = max(bitumen, .315*ownCracks);
    float crack = 1.-smoothstep(.13,.28,bitumen);
    float chip = clamp((bitumen-.352)*3.1, -.55, .79);
    diffuseColor.rgb *= 1. + amount * (chip - .2*crack - .14);
    // The avenue and residential finishes fade out by 550 and 510 ft.
    // Hand off to the same broad grain as the distant aerial sheets.
    float overhead = smoothstep(215.,510.,length(vViewPosition));
    vec2 dx = dFdx(summerFt), dy = dFdy(summerFt);
    if (overhead>0.) diffuseColor.rgb = mix(diffuseColor.rgb,overheadPaving(summerFt,dx,dy),.92*overhead);
    roughnessFactor = clamp(roughnessFactor + amount * (.11*chip-.19*crack-.037), .26, 1.);
    ${relief ? `
      vec2 s0 = texture2D(asphaltSlope, summerUV).rg-.5;
      vec2 s1 = texture2D(asphaltSlope, otherUV).gr-.5;
      vec2 tilt = mix(s0, vec2(s1.x,-s1.y), summerPatch);
      normal = normalize(normal + mat3(viewMatrix) * vec3(tilt.x,0.,tilt.y) * amount * (1.37 - .95*ownCracks));
    ` : ""}
  `;
  shader.fragmentShader = "uniform float asphaltStrength; uniform sampler2D asphaltScan;\n" +
    (relief ? "uniform sampler2D asphaltSlope;\n" : "") +
    shader.fragmentShader.replace("uniform sampler2D pvBed;", "uniform sampler2D pvBed;\n" + aerialAsphalt)
      .replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\n{" + finish + "}\n");
}

// Use the previously computed survey-oriented mortar courses. Slightly
// rounded edges face the sun differently as one walks past a brick path.
// Stone, brick and sidewalk asphalt retain their distinct surface colours.
const footpath = `
  ${groundMask}
  vec2 blockUV = vMapUv;
  vec2 course = st * vec2(1.5,3.);
  course.x += .5*floor(course.y);
  vec2 centre = mix(fract(blockUV), fract(course), clay)-.5;
  vec2 inches = (.5-abs(centre)) * mix(vec2(60.),vec2(8.,4.),clay);
  float joints = min(inches.x, inches.y);
  float ridge = (1.-smoothstep(.03,.32,joints)) * smoothstep(.018,.09,joints);
  float detail = summerNear * (1.-smoothstep(.035,.24,length(fwidth(summerFt))));
  vec4 chips = texture2D(pvBed, summerFt*.24);
  float stains = texture2D(pvBed,summerFt*.009).b-.5;
  float slabWeight = float(pvKind>=0. && pvKind<2.5);
  float rust = smoothstep(.57,.8,chips.g)*max(.0,.62+stains);
  vec3 warm = mix(vec3(.91,.90,.88), vec3(.86,.86,.83), clay);
  diffuseColor.rgb *= mix(vec3(1.),warm + .31*stains + .31*(chips.r-.47), summerNear*slabWeight);
  diffuseColor.rgb *= 1.-detail*slabWeight*(.16*rust+.2*ridge);
  vec2 edgeDir = abs(inches.x)<abs(inches.y) ? vec2(sign(centre.x),0.) : vec2(0.,sign(centre.y));
  // Recover the slab axes without another attribute on every map vertex.
  vec2 uvDx = dFdx(blockUV), uvDy = dFdy(blockUV);
  vec3 T0 = dFdy(vViewPosition)*uvDx.y-dFdx(vViewPosition)*uvDy.y;
  vec3 T1 = dFdx(vViewPosition)*uvDy.x-dFdy(vViewPosition)*uvDx.x;
  float flip = sign(uvDx.x*uvDy.y-uvDx.y*uvDy.x);
  vec3 direction = edgeDir.x*T0 + edgeDir.y*T1;
  vec3 tilt = direction*inversesqrt(max(1.e-16,dot(direction,direction)));
  normal = normalize(normal + tilt * (.31*flip*detail*slabWeight*ridge));
  roughnessFactor = clamp(roughnessFactor - detail*slabWeight*(.055+.15*ridge),.28,1.);
`;

// Strengthen regrowth and introduce the alternating nap of a mowing pass.
// The existing turf field already includes mip-filtered individual blades.
const lawn = `
  ${groundMask}
  vec4 growth = texture2D(turfTile, summerFt/47.);
  float cutting = dot(summerFt,vec2(.72,-.69)) + (growth.b-.5)*.28;
  float nap = sin(cutting*.82)*(1.-smoothstep(1.,3.5,fwidth(cutting)));
  float lush = smoothstep(.30,.69,growth.g*.73+growth.b*.27);
  vec3 clover = vec3(.065,.164,.038);
  vec3 tips = vec3(.243,.303,.077);
  vec4 blades = texture2D(turfTile, summerFt/6.25);
  vec3 green = mix(tips,clover,lush) * (.41+.69*blades.r+.44*growth.r+.068*nap);
  green += vec3(.15,.107,.035)*blades.a*(1.-lush);
  ${dryLawn("summerFt")}
  green = mix(green,vec3(.337,.246,.107)*(.7+.62*growth.r),.49*straw);

  // Recover the slope of a height field in survey feet from the same
  // mip-filtered samples. The dominant texture moves from strands to
  // tufts as each pixel covers more ground. No new texture lookups.
  float pixelFt = length(fwidth(summerFt));
  float strand = 1.-smoothstep(.012,.06,pixelFt);
  float clump = 1.-smoothstep(.07,.38,pixelFt);
  float rise = .008*blades.r + .032*blades.b + .052*growth.r;
  vec3 relief = vec3(summerFt,rise);
  vec3 slope = cross(dFdx(relief),dFdy(relief));
  vec2 lean = slope.xy*sign(slope.z)/max(abs(slope.z),1.e-8);
  // Bound the perturbation at steep viewing angles and fade to the
  // draped terrain normal before the distant sheet takes over.
  lean *= (.42*strand+.58*clump)*inversesqrt(1.+5.*dot(lean,lean));
  turfLean = vec3(lean.x,0.,lean.y);
  vec3 localGrass = mix(diffuseColor.rgb, green, summerNear*.66);
  float aerial = smoothstep(68.,340.,length(vViewPosition));
  diffuseColor.rgb = mix(localGrass, aerialTurf(summerFt), .83*aerial);
`;

function patch(material, kind, compact, redraw) {
  if (finishes.has(material)) return;
  const previous = material.onBeforeCompile;
  const key = material.customProgramCacheKey();
  const scans = kind === "road" ? roadMaps(compact, redraw) : null;
  material.customProgramCacheKey = () => key + "|summer-" + kind + (scans?.asphaltSlope ? "-relief" : "");
  material.onBeforeCompile = function(shader, renderer) {
    previous.call(this, shader, renderer);
    if (kind === "road" && shader.uniforms.pvBed) asphalt(shader, scans);
    if (kind === "sidewalk" && shader.fragmentShader.includes("varying float pvKind;"))
      shader.fragmentShader = shader.fragmentShader.replace("#include <normal_fragment_maps>",
        "#include <normal_fragment_maps>\n{" + footpath + "}\n");
    if (kind === "grass") {
      const turf = shader.uniforms.turfTile ? "" : lawnShader(shader);
      shader.fragmentShader = (turf + shader.fragmentShader)
        .replace("uniform sampler2D turfTile;", "uniform sampler2D turfTile;\n" + aerialTurf)
        .replace("#include <alphamap_fragment>", "vec3 turfLean;\n{" + lawn + "}\n#include <alphamap_fragment>")
        .replace("#include <normal_fragment_maps>",
          "#include <normal_fragment_maps>\nnormal = normalize(normal + mat3(viewMatrix)*turfLean);");
    }
  };
  material.needsUpdate = true;
  finishes.add(material);
}

export function summerGround(pavement, compact, redraw) {
  for (const {name, material} of pavement.children) {
    if (name === "Ground and verges") patch(material, "grass", compact, redraw);
    if (!pavement.userData.paved || !material.isMeshStandardMaterial) continue;
    if (name === "Roads, parking and driveways" || name === "Roads below bridges")
      patch(material, "road", compact, redraw);
    if (name === "Sidewalks and footpaths" || name === "Paths below bridges")
      patch(material, "sidewalk", compact, redraw);
  }
}

// Standard keeps the original blue material. A dedicated water batch
// lets both finishes draw whole basins independently of pavement tiles.
const pondName = "Open water below bridges";
const stillPonds = new WeakMap(), blue = new T.Color(0x517f93);

// Standard keeps the original flat blue material on foot. Splitting
// the same vertices out of the curb batch lets a drone take off beside
// a pond and reflect immediately, without rebuilding the entire block.
export function flightPonds(group, flying) {
  const pond = stillPonds.get(group);
  if (!pond) return;
  const { mesh, still } = pond;
  // Leave temporary X-ray and utility materials alone.
  if (flying && mesh.material === still) mesh.material = riverWater();
  else if (!flying && mesh.material !== still && mesh.material === riverWater()) mesh.material = still;
}

export function summerPonds(group, water, x, y, bank, haveCharles, still = null, terrain = null) {
  const useCharles = bank && haveCharles, rivers = [];
  const at = new T.Vector2(x, y), offset = bank ? -4.5 : -.13;
  const batches = new Map();
  for (const { poly, box, river } of basins(water)) {
    const separate = useCharles && river;
    if (separate && !terrain) { rivers.push(poly); continue; }
    const near = box.distanceToPoint(at) <= 690;
    if (!terrain && !near) continue;
    const name = separate ? "Charles River" : pondName;
    if (!batches.has(name)) {
      const mat = separate ? riverWater() : still ?? riverWater();
      batches.set(name, { batch: new Batch({ mat, w: 1, h: 1 }), tiles: [] });
    }
    const { batch, tiles } = batches.get(name);
    const h = offset + (terrain?.enabled ? terrain.waterAt(poly[0][0] / 10, poly[0][1] / 10) : 0);
    batch.plane(poly, h, !separate && still ? blue : undefined);
    if (terrain) tiles.push(...mirrorTiles(poly, h));
    if (near && !river && !still) group.userData.pondMotion = true;
  }
  for (const [name, { batch, tiles }] of batches) {
    if (!batch.ix.length) continue;
    batch.mount(group, name);
    const mesh = group.children.at(-1);
    if (name === pondName && still) stillPonds.set(group, { mesh, still });
    if (terrain) mesh.geometry.userData.waterTiles = tiles;
  }
  return rivers;
}

// Opt-in diagnostics for local profiling. The time is CPU submission,
// not GPU completion. Counters are cumulative so callers can take deltas.
const measure = new URLSearchParams(globalThis.location?.search).get("waterStats")==="1";
function meter(renderer) {
  if (!measure || !renderer.domElement) return;
  return renderer.domElement.waterStats ??= {
    frames:0, renders:0, skipped:0, reused:0, pixels:0, fullPixels:0,
    calls:0, triangles:0, submitMs:0, lastArea:0,
  };
}

const mirrors = new WeakMap();
function createPass() {
  return {
    target: new T.WebGLRenderTarget(1,1),
    camera: new T.PerspectiveCamera(),
    direction: new T.Vector3(), size: new T.Vector2(), origin: new T.Vector3(),
    lastEye: new T.Vector3(), lastTurn: new T.Quaternion(),
    previous: -Infinity,
  };
}

function reset(pass) {
  if (!pass?.uniforms) return;
  pass.uniforms.reflection.value = 0;
  pass.uniforms.mirrored.value = null;
  pass.uniforms.mirrorPlane.value.y = 0;
  pass.uniforms.mirrorScale.value.set(1,1);
  pass.previous = -Infinity;
  pass.uniforms = null;
}

// At altitude the same lateral motion subtends a smaller angle. Limit
// reprojection to about one percent of the vertical field at the nearest
// water point, and keep the tighter threshold beside boats and piers.
export function mirrorTravel(above, focal) {
  return Math.min(2.5, Math.max(.4, .02*(above-30)/Math.max(1,focal)));
}

// Reuse the same captured scene for the nearby water and far Boston layer.
// The wave clock runs every frame, including when the mirror budget is zero.
export function summerWater(renderer, city, camera, active, ground, dome, tier=1, seconds) {
  let pass = mirrors.get(renderer);
  const stats=meter(renderer);
  if (stats) stats.frames++;
  const view=active && ground?.visible && visibleWater(ground,camera,tier,seconds);
  if (!view) {
    if (stats) stats.skipped++;
    return reset(pass);
  }
  const { mesh, height }=view;
  const point=camera.position;
  if (!pass) mirrors.set(renderer, pass = createPass());
  const {target, camera: mirror, direction, size} = pass;
  const uniforms = mesh.material.uniforms;
  if (pass.uniforms!==uniforms) reset(pass);
  pass.uniforms = uniforms;
  const now = performance.now();
  const full = tier===2;
  const same = pass.ground === ground.id && pass.tier===tier && pass.height===height;
  uniforms.mirrorPlane.value.set(height,1);
  if (!tier) {
    if (stats) stats.skipped++;
    uniforms.mirrored.value=null;
    uniforms.reflection.value=0;
    pass.previous=-Infinity;
    return;
  }
  renderer.getDrawingBufferSize(size);
  const ratio = Math.min(full ? .66 : .5, (full ? 1280 : 812) / Math.max(size.x,size.y));
  const w=Math.max(1,Math.round(ratio*size.x)), h=Math.max(1,Math.round(ratio*size.y));
  // A stationary camera still sees moving crews. Refresh immediately on
  // a jump, substantial turn, lens change or resize, including paused views.
  if (same && w===target.width && h===target.height && pass.zoom===camera.projectionMatrix.elements[5]
      && now-pass.previous < (full ? 33 : 76) && point.distanceToSquared(pass.lastEye)<mirrorTravel(point.y-height,pass.zoom)**2
      && Math.abs(camera.quaternion.dot(pass.lastTurn))>.99995) {
    if (stats) stats.reused++;
    return;
  }
  target.setSize(w,h);
  reflectCamera(camera, mirror, direction, height);
  cropMirror(target,mirror,view,uniforms.mirrorScale.value);
  clipBelowStreet(mirror,camera,height,undefined,.045);
  if (!mirror.projectionMatrix.elements.every(Number.isFinite)) return reset(pass);
  const savedTarget = renderer.getRenderTarget(), savedVisible = mesh.material.visible;
  const update = renderer.shadowMap.needsUpdate;
  const original = pass.origin.copy(dome.position);
  try {
    mesh.material.visible = false; // Also excludes other meshes sharing the water.
    uniforms.mirrored.value = null;
    uniforms.reflection.value = 0;
    renderer.shadowMap.needsUpdate = false;
    dome.position.copy(mirror.position);
    renderer.setRenderTarget(target);
    const start = stats && performance.now();
    renderer.render(city,mirror);
    if (stats) {
      stats.submitMs+=performance.now()-start;
      stats.renders++;
      stats.pixels+=target.viewport.z*target.viewport.w;
      stats.fullPixels+=w*h;
      stats.lastArea=target.viewport.z*target.viewport.w/(w*h);
      stats.calls+=renderer.info?.render.calls ?? 0;
      stats.triangles+=renderer.info?.render.triangles ?? 0;
    }
    uniforms.mirrorVP.value.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);
    uniforms.mirrored.value = target.texture;
    uniforms.reflection.value = 1;
    pass.lastEye.copy(point);
    pass.lastTurn.copy(camera.quaternion);
    pass.previous = now;
    pass.ground = ground.id;
    pass.height = height;
    pass.tier = tier;
    pass.zoom = camera.projectionMatrix.elements[5];
  } finally {
    renderer.setRenderTarget(savedTarget);
    renderer.shadowMap.needsUpdate = update;
    dome.position.copy(original);
    mesh.material.visible = savedVisible;
  }
}
