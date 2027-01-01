// Illustrated Charles River. Wave speeds, the reach of the wind and the current
// follow river/conditions.mjs. Colors and the depth of the scattering layer are
// artistic choices in local feet, independent of the Water layer.
import { clear } from "./river-haze.mjs";
import * as T from "three";
import earcut from "earcut";
import ground from "../walk/memorial-ground.json" with { type: "json" };
import shores from "../walk/memorial-waterfront.json" with { type: "json" };
import park from "../walk/memorial-park.json" with { type: "json" };
import { isCharles } from "./charles.mjs";
import { currentScale, downwind, grid, lookConditions, surfaceField } from "../river/conditions.mjs";

export { isCharles };
let slopes, mask, local, surface, survey;

// Sum travelling wave trains into one periodic slope field. Integer
// wavenumbers and a phase table give matching derivatives across the seam.
// The GPU can mip-filter the short waves before a distant pixel aliases.
function waveSlopes() {
  const n = 256,
    table = new Float32Array(n);
  for (let i = 0; i < n; i++) table[i] = Math.cos((2 * Math.PI * i) / n);
  const data = new Uint8Array(n * n * 4);
  const spectrum = [
    [3, 8],
    [-4, 7],
    [1, 13],
    [-2, 17],
    [12, 14],
    [-8, 20],
    [15, 22],
    [-11, 25],
    [7, 28],
    [19, 29],
    [2, 31],
    [-2, 35],
    [23, 32],
    [-21, 29],
    [-16, 43],
    [14, 51],
    [7, 56],
    [-34, 56],
    [-7, 59],
    [44, 65],
    [39, 44],
  ].map(([u, v], k) => {
    const l = Math.hypot(u, v);
    return [u, v, 79 * k, u / l, v / l];
  });
  // Tileable, low-frequency fields for wind patches. Store the second
  // field in the spare alpha channel of the existing slope texture.
  const windPatch = (x, y) => T.MathUtils.clamp(128
    + 34 * table[(x + 2 * y) & 255] + 31 * table[(2 * x - y + 57) & 255]
    + 28 * table[(3 * x + y + 127) & 255] + 22 * table[(x - 4 * y + 191) & 255]
    + 17 * table[(4 * x + 5 * y + 33) & 255] + 12 * table[(7 * x - 3 * y) & 255], 0, 255);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      let dx = 0,
        dy = 0;
      for (let i = 0; i < spectrum.length; i++) {
        const w = spectrum[i],
          t = table[(x * w[0] + y * w[1] + w[2]) & 255];
        dx += t * w[3];
        dy += t * w[4];
      }
      const j = 4 * (x + y * n);
      data[j] = T.MathUtils.clamp(128 + dx * 29, 0, 255);
      data[j + 1] = T.MathUtils.clamp(128 + dy * 16, 0, 255);
      data[j + 2] = windPatch(x, y);
      data[j + 3] = windPatch(y + 91, x + 113);
    }
  const t = new T.DataTexture(data, n, n);
  t.minFilter = T.LinearMipmapLinearFilter;
  t.magFilter = T.LinearFilter;
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.generateMipmaps = t.needsUpdate = true;
  t.anisotropy = 4;
  return t;
}

// In the absence of a mirror pass, intersect reflected rays with two
// diffuse layers. R is a soft band around the shore itself. G marks tree
// cover. Walk includes the City's ponds and streams at the same 16 ft
// resolution. The river-only pages retain their smaller texture.
export function setWaterSurvey(water, trees = []) {
  if (survey?.water === water) return;
  survey = { water, trees };
  refreshShore();
}
// Walk draws inland ponds before it has the park's own riverbank lines. Trace
// the shore again once they are in.
export function refreshShore() {
  if (mask) {
    mask.dispose();
    mask = null;
  }
  if (local) {
    mask = shoreMask();
    local.uniforms.shore.value = mask;
    local.uniforms.shoreBox.value = mask.userData.box;
    local.uniforms.cityWater.value = !!survey;
  }
}

function shoreMask() {
  const w = survey ? 1728 : 1152, h = survey ? 1344 : 672;
  const west = survey ? -13824 : -6144, north = survey ? 10240 : 0;
  const edge = new Uint8Array(w * h * 2);
  function brush(east, latitude, channel, radius) {
    const u = (east - west) / 16 - 0.5,
      v = (north - latitude) / 16 - 0.5;
    for (let x = Math.max(0, Math.ceil(u - radius)); x <= Math.min(w - 1, u + radius); x++)
      for (let y = Math.max(0, Math.ceil(v - radius)); y <= Math.min(h - 1, v + radius); y++) {
        const i = (x + y * w) * 2 + channel;
        const f = ((u - x) ** 2 + (v - y) ** 2) / (radius * radius);
        edge[i] = Math.max(edge[i], Math.min(255, 375 * (1 - f)));
      }
  }
  function trace(points, forest) {
    for (let i = 1; i < points.length; i++) {
      const [x, y] = points[i - 1],
        [a, b] = points[i];
      const n = Math.ceil(Math.hypot(x - a, y - b) / 10);
      for (let j = 0; j < n; j++) {
        const f = j / n;
        const u = x + (a - x) * f,
          v = y + (b - y) * f;
        brush(u, v, 0, 1.45);
        if (forest) brush(u, v, 1, 5.5);
      }
    }
  }
  for (const path of ground.bank ?? []) {
    const p = [];
    for (let i = 0; i < path.length; i += 2) p.push([path[i] / 10, path[i + 1] / 10]);
    trace(p, false);
  }
  trace(shores.bank, true);
  trace(shores.east, true);
  for (const [x, y, dbh] of [...park.trees, ...park.illustrative])
    brush(x / 10, y / 10, 1, 1.3 + Math.min(1, dbh / 27));
  if (survey) {
    for (const poly of survey.water) for (const ring of poly) {
      const points = [];
      for (let i = 0; i < ring.length; i += 2) points.push([ring[i] / 10, ring[i + 1] / 10]);
      if (points.length) trace([...points, points[0]], false);
    }
    for (const [x, y, size] of survey.trees)
      brush(x / 10, y / 10, 1, 1 + Math.min(2, (size || 11) / 16));
  }
  const t = new T.DataTexture(edge, w, h, T.RGFormat);
  t.userData.box = new T.Vector4(west, -north, w * 16, h * 16);
  t.minFilter = t.magFilter = T.LinearFilter;
  t.needsUpdate = true;
  return t;
}

const vertexShader = `
  #include <common>
  #include <fog_pars_vertex>
  #include <shadowmap_pars_vertex>
  varying vec3 waterPosition;
  void main() {
    vec4 worldPosition = modelMatrix * vec4(position,1.);
    waterPosition = worldPosition.xyz;
    vec4 mvPosition = viewMatrix * worldPosition;
    vec3 transformedNormal = normalMatrix * vec3(0.,1.,0.);
    gl_Position = projectionMatrix * mvPosition;
    #include <shadowmap_vertex>
    #include <fog_vertex>
  }
`;

const fragmentShader = `
  #include <common>
  #include <packing>
  #include <bsdfs>
  #include <lights_pars_begin>
  #include <shadowmap_pars_fragment>
  #include <shadowmask_pars_fragment>
  #include <fog_pars_fragment>
  uniform sampler2D slopes, shore, mirrored;
  uniform mat4 mirrorVP;
  // x = selected basin height in local feet, y = summer optics enabled.
  uniform vec2 mirrorPlane, mirrorScale;
  uniform sampler2D surfaceMap;
  uniform vec4 surfaceBox, shoreBox;
  uniform bool cityWater, moonlit;
  uniform vec3 breeze; // Downwind in x and z, then speed in meters a second.
  uniform float reflection, time, current, riverClear, rippleGain;
  varying vec3 waterPosition;
  vec2 shoreAt(vec2 p) {
    vec2 uv = (p-shoreBox.xy)/shoreBox.zw;
    return texture2D(shore,uv).rg * step(0.,min(uv.x,uv.y)) * step(max(uv.x,uv.y),1.);
  }
  void main() {
    vec3 eye = waterPosition - cameraPosition;
    float range = max(.25, length(eye));
    eye /= range;
    vec2 p = waterPosition.xz;
    // The current, and the open water upwind of this point.
    vec4 here = texture2D(surfaceMap,(p-surfaceBox.xy)/surfaceBox.zw);
    vec2 flow = vec2(here.r-.50196,.50196-here.g)*current*step(.1,here.a);
    float open = mix(.55,here.b,step(.1,here.a));
    // Gusts cross the water with the wind and leave darker, rougher patches.
    vec2 along = breeze.xy, across = vec2(along.y,-along.x);
    vec2 wind = vec2(dot(p,across),dot(p,along));
    vec2 blown = wind - vec2(0.,breeze.z*2.3*time);
    vec4 reach = texture2D(slopes,blown*vec2(.00113,.00183)) - .5;
    // Turn the short gusts across the broader field. Both bend the
    // wave trains so adjacent repeats no longer line up down the basin.
    vec2 turn = mat2(.905,-.425,.425,.905)*blown*vec2(.00391,.00591);
    vec2 gustDetail = texture2D(slopes,turn + .21*reach.ba).ba - .5;
    float gust = clamp(.5 + .96*reach.b + .71*gustDetail.y,0.,1.);
    float paw = smoothstep(.30,.77,gust);
    wind += 15.*reach.ba + 2.7*gustDetail;
    // A sheltered bank stays smooth. Waves grow with the wind and the distance it has to work.
    float air = breeze.z*mix(.3,1.,open)*(.72+.6*gust);
    float chop = clamp(sqrt((.0012+.0051*air)/.0265)*rippleGain*mix(.76,1.22,paw),.06,1.75);
    float swell = clamp(air*.2*(.25+.95*open)*rippleGain,.02,2.1);
    // Each layer keeps the speed that gravity gives waves of its length. Two copies
    // of the short waves take turns riding the current, so neither stretches.
    float beat = time*.0625, u = fract(beat), v = fract(beat+.5);
    vec2 drift = vec2(dot(flow,across),dot(flow,along))*16.;
    vec2 cross = mat2(.93,-.36,.36,.93)*wind;
    vec2 crossDrift = mat2(.93,-.36,.36,.93)*drift;
    vec3 a = texture2D(slopes,wind/82.-vec2(-.0075,.073)*time).rgb;
    vec3 b = mix(texture2D(slopes,(cross-crossDrift*u)/27.-vec2(.012,.087)*time).rgb,
                 texture2D(slopes,(cross-crossDrift*v)/27.+vec2(.37,.61)-vec2(.012,.087)*time).rgb,abs(2.*u-1.));
    // Fine ripples cross the longer waves from the opposite side.
    const mat2 capillary = mat2(.913,.408,-.408,.913);
    vec3 c = texture2D(slopes,capillary*wind/9.5-vec2(-.032,.139)*time).rgb;
    vec2 fine = (c.rg-.5)*capillary;
    vec2 tilt = (b.rg-.5)*.224;
    tilt = mat2(.93,.36,-.36,.93)*tilt;
    // Long ripples still catch light beyond the last mip of the short waves.
    vec2 slope = ((a.rg-.5)*.19 + reach.rg*.078)*swell + (tilt+fine*.14*(.7+.6*paw))*chop;
    slope = across*slope.x+along*slope.y;
    vec3 N = normalize(vec3(slope.x,1.,slope.y));
    vec3 ray = reflect(eye,N);
    float mu = clamp(-dot(N,eye),0.,1.);
    float fresnel = pow(1.-mu,4.5);
    vec3 sun = vec3(-.52,.77,.53);
    vec3 warm = vec3(1.,.84,.64);
    vec3 daylight = vec3(1.);
    #if NUM_DIR_LIGHTS > 0
      sun = inverseTransformDirection(directionalLights[0].direction,viewMatrix);
      warm = directionalLights[0].color*.47;
    #endif
    #if NUM_HEMI_LIGHTS > 0
      daylight = clamp(hemisphereLights[0].skyColor*.46 + warm*.32,.045,1.27);
    #endif
    float lit = getShadowMask();
    float edge = shoreAt(p).r;
    vec3 water = mix(vec3(.016,.078,.092),vec3(.034,.145,.174),
                     clamp(.32+reach.a*.37+gustDetail.x*.29+(a.b-.5)*.12+slope.y*1.6,0.,1.));
    water *= daylight * (.53+.47*lit) * (1.-.43*edge);
    // Crests break here and there once the wind passes about 15 mph.
    float crest = smoothstep(6.6,12.,air)*smoothstep(.63,.8,a.g*.6+b.g*.4)*smoothstep(.5,.68,c.b*.5+c.g*.5);
    // Nearby wave crests hide the view below a grazing horizon.
    vec3 skyRay = vec3(ray.x,max(.013,abs(ray.y)),ray.z);
    vec3 sky = mix(mix(vec3(.40,.63,.82),vec3(1.,.62,.35),.75*smoothstep(.35,.95,warm.r-warm.b)*(1.-smoothstep(.12,.49,sun.y))),vec3(.088,.274,.52),smoothstep(.02,.58,skyRay.y));
    vec3 light = sky * daylight;
    // Match the navy sky on phones and at the edges of the cropped mirror.
    if (moonlit) light = mix(vec3(.002,.005,.019),vec3(.061,.095,.212),exp(-5.4*skyRay.y));
    float mirrorWeight = 0.;
    if (reflection > 0.) {
      // Perturb the reflected ray in world space before projection. A
      // constant UV offset would stretch the ripples on portrait screens.
      vec4 h = mirrorVP*vec4(waterPosition,1.);
      vec4 k = mirrorVP*vec4(skyRay,0.);
      vec2 uv = .5+.5*mix(h.xy/h.w,k.xy/max(.05,k.w),.78);
      if (mirrorPlane.y>.5) {
        // Project the ripple displacement about the actual point on the
        // water, rather than a ray at infinity. This keeps the feet of
        // bridge piers and narrow racing shells registered to the waterline.
        vec3 flatRay = vec3(eye.x,-eye.y,eye.z);
        float ripple = smoothstep(.32,.93,chop)*(.37+.63*paw);
        vec3 offset = (ray-flatRay)*(min(.13*range,6.5)+min(.093*range,32.)*ripple);
        vec4 reflectedPoint = h + mirrorVP*vec4(offset,0.);
        uv = .5+.5*reflectedPoint.xy/max(.05,reflectedPoint.w);
        vec2 rim = min(uv,1.-uv);
        // Avoid sampling behind the mirror or smearing the last column
        // over the edge of the image. A second basin keeps the sky.
        mirrorWeight = reflection * smoothstep(.002,.038,min(rim.x,rim.y))
          * step(.05,reflectedPoint.w)*(1.-smoothstep(.43,.82,abs(waterPosition.y-mirrorPlane.x)));
      } else {
        vec2 rim = min(uv,1.-uv);
        mirrorWeight = reflection * smoothstep(-.05,-.002,min(rim.x,rim.y));
      }
      // The planar mirror may occupy only the lower left of its texture.
      // Clamp inside that viewport before sampling a bilinear footprint.
      vec2 lookup = clamp(uv,.001,.999);
      if (mirrorPlane.y>.5) {
        vec2 texel = .5 / vec2(textureSize(mirrored,0));
        lookup = clamp(uv*mirrorScale,texel,mirrorScale-texel);
      }
      vec3 reflected = texture2D(mirrored,lookup).rgb;
      light = mix(light,reflected,mirrorWeight);
    }
    if (mirrorWeight < 1.) {
      vec2 stepRay = skyRay.xz / skyRay.y;
      // Sample the waterline, shrubs and both crown heights. Blend
      // adjacent layers to soften their edges across the wave crests.
      vec2 low = shoreAt(p+stepRay*4.);
      vec2 shrub = shoreAt(p+stepRay*10.);
      float mid = shoreAt(p+stepRay*19.).g;
      float high = shoreAt(p+stepRay*38.).g;
      float dense = max(max(low.g,shrub.g),max(mid,high));
      float trees = .37*dense+.115*(low.g+shrub.g+mid+high)+.19*max(mid,high);
      float cover = max(.41*low.r,.88*trees);
      cover *= 1.-smoothstep(380.,1650.,length(stepRay)*11.);
      light = mix(light,vec3(.049,.118,.097)*daylight,cover*(1.-mirrorWeight));
    }
    // Rough patches show more of the dark water and less of the low sky.
    vec3 pigment = mix(water,light*vec3(.51,.63,.71),(.22+.54*fresnel)*(1.-.2*paw*min(1.,chop)));
    // Keep the same pigment as the planar reflection fades to the sky.
    // Changing the mirror budget must not recolor the entire reservoir.
    if (cityWater || mirrorPlane.y>.5) {
      // Deep green light in the water, neutral highlights at low angles.
      // Use the broader swell normal for Fresnel to avoid sparkling holes
      // in dark reflections where little ripples tip away from the camera.
      float angle = clamp(-eye.y + dot(-eye.xz,slope)*.36,0.,1.);
      float specular = .165+.79*pow(1.-angle,3.65);
      vec3 deep = water*vec3(.69,.56,.39);
      pigment = mix(deep,light*vec3(.93,.974,1.),specular*(1.-.16*paw*min(1.,chop)));
    }
    pigment = mix(pigment,vec3(.72,.79,.8)*daylight*(.45+.55*lit),crest*.62);
    // Broad diffuse shimmer under the sun and broken pinprick reflections.
    float glint = max(0.,dot(ray,sun));
    if (moonlit) {
      // A silver path breaks into small highlights wherever a ripple
      // tips toward the moon. Keep the reflected buildings underneath.
      vec3 silver = vec3(.63,.81,1.);
      pigment += silver * lit * (.055*pow(glint,88.) + .91*pow(glint,1500.));
    } else {
      pigment += warm*lit*(.32*pow(glint,mix(150.,60.,min(1.,chop)))+3.8*pow(glint,1250.));
    }
    gl_FragColor = vec4(pigment,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #ifdef USE_FOG
      #ifdef FOG_EXP2
        float haze = smoothstep(220.,1480.,range);
      #else
        float haze = smoothstep(300.,2560.,range);
      #endif
      gl_FragColor.rgb = mix(gl_FragColor.rgb,fogColor,haze*.74*(1.-.8*riverClear));
    #endif
  }
`;

// Wind and current are shared by every river surface on the page.
function riverSurface() {
  const map = new T.DataTexture(new Uint8Array(grid.width * grid.height * 4), grid.width, grid.height);
  map.minFilter = map.magFilter = T.LinearFilter;
  const s = {
    surfaceMap: { value: map },
    surfaceBox: { value: new T.Vector4(grid.west, -grid.north, grid.width * grid.cell, grid.height * grid.cell) },
    breeze: { value: new T.Vector3() },
    rippleGain: { value: 1 },
    moonlit: { value: false },
    current: { value: 0 },
  };
  setSurface(s, lookConditions("day"));
  return s;
}
function setSurface(s, { wind, from, flow }) {
  const [east, north] = downwind(from);
  s.breeze.value.set(east, -north, wind);
  s.current.value = currentScale(flow);
  // A change of hour, speed or flow needs only the uniforms. Rebuild
  // the basin's shelter map when the wind turns to a new degree.
  const map = s.surfaceMap.value, bearing = Math.round(from);
  if (map.userData.bearing === bearing) return;
  map.userData.bearing = bearing;
  map.image.data.set(surfaceField(from));
  map.needsUpdate = true;
}
// Takes the result of typical(), lookConditions() or live().
export function setRiverConditions(conditions, light) {
  surface ??= riverSurface();
  // Art-direct only the visible water. Leave the wind and current shared
  // with the boats intact, and give live readings their unscaled response.
  const { hour = 13 } = conditions;
  const midday = T.MathUtils.smoothstep(hour, 8, 12) * (1 - T.MathUtils.smoothstep(hour, 14, 17.5));
  surface.rippleGain.value = !light || light === "live" || light === "rain" ? 1 : .42 + .76 * midday;
  surface.moonlit.value = light === "lateNight";
  setSurface(surface, conditions);
}

export function riverWater(view) {
  if (!view && local) return local;
  const uniforms = T.UniformsUtils.merge([T.UniformsLib.fog, T.UniformsLib.lights]);
  uniforms.slopes = { value: (slopes ??= waveSlopes()) };
  uniforms.shore = { value: (mask ??= shoreMask()) };
  uniforms.shoreBox = { value: mask.userData.box };
  uniforms.cityWater = { value: !!survey && !view };
  uniforms.time = view?.time ?? { value: 0 };
  Object.assign(uniforms, (surface ??= riverSurface()));
  uniforms.riverClear = clear;
  uniforms.reflection = view?.reflection ?? { value: 0 };
  uniforms.mirrored = view?.mirrored ?? { value: null };
  uniforms.mirrorPlane = { value: new T.Vector2() };
  uniforms.mirrorScale = { value: new T.Vector2(1,1) };
  uniforms.mirrorVP = view?.mirrorVP ?? { value: new T.Matrix4() };
  const material = new T.ShaderMaterial({
    name: "Charles River ripples",
    uniforms,
    vertexShader,
    fragmentShader,
    side: T.DoubleSide,
    lights: true,
    fog: true,
  });
  if (!view) {
    // The illustrated Walk and circuit swap the surrounding meshes as
    // the rider moves. Keep one material and one clock across those swaps.
    material.userData.shared = true;
    local = material;
  }
  return material;
}

// The opposite shore can extend beyond both the ordinary mesh culling
// radius and the camera's far plane. Draw one inexpensive backdrop at
// sky depth behind the waves, so the horizon meets the actual riverbank.
// Reuse the race water outlines and holes, just below the wave field.
export function waterHorizon(scene) {
  const p = [],
    ix = [];
  for (const poly of ground.water) {
    const base = p.length / 3,
      holes = [],
      flat = [];
    for (const ring of poly) {
      if (flat.length) holes.push(flat.length / 2);
      for (let i = 0; i < ring.length; i += 2) {
        flat.push(ring[i], ring[i + 1]);
        p.push(ring[i] * 0.1, -4.66, -ring[i + 1] * 0.1);
      }
    }
    for (const k of earcut(flat, holes, 2)) ix.push(k + base);
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(p, 3));
  geometry.setIndex(ix);
  const material = new T.ShaderMaterial({
    uniforms: { ...T.UniformsUtils.clone(T.UniformsLib.fog), riverClear: clear },
    fog: true,
    side: T.FrontSide,
    vertexShader: `
      varying vec3 groundPoint;
      void main(){
        groundPoint=position;
        gl_Position=projectionMatrix * modelViewMatrix * vec4(position,1.);
        gl_Position.z=gl_Position.w*.999997;
      }
    `,
    fragmentShader: `
      #include <fog_pars_fragment>
      uniform float riverClear;
      varying vec3 groundPoint;
      void main(){
        vec3 mist=vec3(.70,.80,.89);
        #ifdef USE_FOG
          mist=fogColor;
        #endif
        float distanceFt=distance(cameraPosition,groundPoint);
        float fade=smoothstep(1800.,6300.,distanceFt);
        vec3 tint=mix(vec3(.846,.912,.952),vec3(.986,.989,.99),fade);
        // With Boston behind it, distant water keeps the color of the nearer river.
        tint=mix(tint,mix(vec3(.27,.5,.64),vec3(.66,.8,.88),smoothstep(1200.,9000.,distanceFt)),riverClear);
        gl_FragColor=vec4(mist*tint,1.);
      }
    `,
  });
  const mesh = new T.Mesh(geometry, material);
  mesh.name = "Charles River horizon";
  mesh.matrixAutoUpdate = false;
  // This is solely a backdrop. It never participates in selection.
  mesh.raycast = () => {};
  scene.add(mesh);
}
