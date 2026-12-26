// Illustrated Charles River. Wave scales and the depth of the scattering
// layer are artistic choices in local feet, independent of the Water layer.
import * as T from "three";
import earcut from "earcut";
import ground from "../walk/memorial-ground.json" with { type: "json" };
import shores from "../walk/memorial-waterfront.json" with { type: "json" };
import park from "../walk/memorial-park.json" with { type: "json" };

let slopes, mask, local;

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
      // A lower-frequency modulation breaks up bands of uniform wind.
      data[j + 2] =
        128 +
        37 * table[(x + 2 * y) & 255] +
        46 * table[(2 * x - y) & 255] +
        25 * table[(3 * x + 5 * y) & 255];
      data[j + 3] = 255;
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
// cover. 16 ft/cell, east and south from (-6144, 0) in Three coordinates.
function shoreMask() {
  const w = 1152,
    h = 672,
    edge = new Uint8Array(w * h * 2);
  function brush(east, north, channel, radius) {
    const u = (east + 6144) / 16 - 0.5,
      v = -north / 16 - 0.5;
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
  for (const path of ground.bank) {
    const p = [];
    for (let i = 0; i < path.length; i += 2) p.push([path[i] / 10, path[i + 1] / 10]);
    trace(p, false);
  }
  trace(shores.bank, true);
  trace(shores.east, true);
  for (const [x, y, dbh] of [...park.trees, ...park.illustrative])
    brush(x / 10, y / 10, 1, 1.3 + Math.min(1, dbh / 27));
  const t = new T.DataTexture(edge, w, h, T.RGFormat);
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
  uniform float reflection, time;
  varying vec3 waterPosition;
  vec2 shoreAt(vec2 p) {
    return texture2D(shore,(p+vec2(6144.,0.))/vec2(18432.,10752.)).rg;
  }
  void main() {
    vec3 eye = waterPosition - cameraPosition;
    float range = max(.25, length(eye));
    eye /= range;
    vec2 p = waterPosition.xz;
    vec2 wind = mat2(.82,-.572,.572,.82)*p;
    vec3 a = texture2D(slopes,wind/82.+vec2(.0075,-.034)*time).rgb;
    vec3 b = texture2D(slopes,mat2(.83,-.56,.56,.83)*wind/27.-vec2(.021,.086)*time).rgb;
    vec3 c = texture2D(slopes,wind/9.5+vec2(-.032,.133)*time).rgb;
    float gust = texture2D(slopes,p*.002+time*.003).b;
    vec2 slope = ((a.rg-.5)*.154+(b.rg-.5)*.224+(c.rg-.5)*.14) * (.57+.76*gust);
    slope = mat2(.82,.572,-.572,.82)*slope;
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
                     clamp(.32+(a.b-.5)*.44+(b.b-.5)*.23+slope.y*1.6,0.,1.));
    water *= daylight * (.53+.47*lit) * (1.-.43*edge);
    // Nearby wave crests hide the view below a grazing horizon.
    vec3 skyRay = vec3(ray.x,max(.013,abs(ray.y)),ray.z);
    vec3 sky = mix(mix(vec3(.40,.63,.82),vec3(1.,.62,.35),.75*smoothstep(.35,.95,warm.r-warm.b)*(1.-smoothstep(.12,.49,sun.y))),vec3(.088,.274,.52),smoothstep(.02,.58,skyRay.y));
    vec3 light = sky * daylight;
    float mirrorWeight = 0.;
    if (reflection > 0.) {
      // Perturb the reflected ray in world space before projection. A
      // constant UV offset would stretch the ripples on portrait screens.
      vec4 h = mirrorVP*vec4(waterPosition,1.);
      vec4 k = mirrorVP*vec4(skyRay,0.);
      vec2 uv = .5+.5*mix(h.xy/h.w,k.xy/max(.05,k.w),.78);
      vec2 rim = min(uv,1.-uv);
      mirrorWeight = reflection * smoothstep(-.05,-.002,min(rim.x,rim.y));
      vec3 reflected = texture2D(mirrored,clamp(uv,.001,.999)).rgb;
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
    vec3 pigment = mix(water,light*vec3(.51,.63,.71),.22+.54*fresnel);
    // Broad diffuse shimmer under the sun and broken pinprick reflections.
    float glint = max(0.,dot(ray,sun));
    pigment += warm*lit*(.32*pow(glint,88.)+3.8*pow(glint,1250.));
    gl_FragColor = vec4(pigment,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #ifdef USE_FOG
      #ifdef FOG_EXP2
        float haze = smoothstep(220.,1480.,range);
      #else
        float haze = smoothstep(300.,2560.,range);
      #endif
      gl_FragColor.rgb = mix(gl_FragColor.rgb,fogColor,haze*.74);
    #endif
  }
`;

export function riverWater(view) {
  if (!view && local) return local;
  const uniforms = T.UniformsUtils.merge([T.UniformsLib.fog, T.UniformsLib.lights]);
  uniforms.slopes = { value: (slopes ??= waveSlopes()) };
  uniforms.shore = { value: (mask ??= shoreMask()) };
  uniforms.time = view?.time ?? { value: 0 };
  uniforms.reflection = view?.reflection ?? { value: 0 };
  uniforms.mirrored = view?.mirrored ?? { value: null };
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

// Match the main Water polygon by extent, independent of array order.
// Nearby ponds retain their ordinary map finish.
const tested = new WeakMap();
export function isCharles(poly) {
  if (tested.has(poly)) return tested.get(poly);
  const ring = poly[0];
  let west = Infinity,
    east = -Infinity,
    south = Infinity,
    north = -Infinity;
  for (let i = 0; i < ring.length; i += 2) {
    west = Math.min(west, ring[i]);
    east = Math.max(east, ring[i]);
    north = Math.max(north, ring[i + 1]);
    south = Math.min(south, ring[i + 1]);
  }
  const matches = west < -55000 && east > 90000 && north > -20000 && south < -90000;
  tested.set(poly, matches);
  return matches;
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
    uniforms: T.UniformsUtils.clone(T.UniformsLib.fog),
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
      varying vec3 groundPoint;
      void main(){
        vec3 mist=vec3(.70,.80,.89);
        #ifdef USE_FOG
          mist=fogColor;
        #endif
        float distanceFt=distance(cameraPosition,groundPoint);
        float fade=smoothstep(1800.,6300.,distanceFt);
        vec3 tint=mix(vec3(.846,.912,.952),vec3(.986,.989,.99),fade);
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
