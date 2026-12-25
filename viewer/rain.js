// An optional, illustrative blue hour. No weather observations, occupancy
// information or measurements of lamp brightness enter this pass.
import * as T from "three";

// The viewer has a level ground plane and no camera roll. A second camera
// below that plane sees the same street mirrored vertically on the screen.
export function reflectCamera(source, mirror, direction) {
  mirror.position.copy(source.position);
  mirror.position.y *= -1;
  source.getWorldDirection(direction);
  direction.y *= -1;
  mirror.lookAt(direction.add(mirror.position));
  mirror.projectionMatrix.copy(source.projectionMatrix);
  mirror.projectionMatrixInverse.copy(source.projectionMatrixInverse);
}

function wetMaterial(source, target, size, pavement) {
  const material = source.clone();
  // Smooth wet patches catch grazing light. Leave the simpler fallback unchanged.
  if (material.isMeshStandardMaterial) {
    material.roughness = pavement ? 0.77 : 0.61;
    material.normalScale.setScalar(pavement ? 0.82 : 0.63);
  }
  material.customProgramCacheKey = () => "wet-" + pavement;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.reflection = { value: target.texture };
    shader.uniforms.resolution = { value: size };
    shader.fragmentShader =
      `
      uniform sampler2D reflection;
      uniform vec2 resolution;
      float mottling(vec2 p){
        vec2 i = floor(p), f = fract(p);
        f = f*f*(3.-2.*f);
        vec4 h = fract(sin(dot(i,vec2(37.,19.)) + vec4(0.,37.,19.,56.))*4375.54);
        return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);
      }
    ` +
      shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
      // Wet patches are anchored to the pavement UVs while the reflected
      // facades move with the viewer. Break up the mirror at grazing angles.
      vec2 surface = vMapUv * ${pavement ? "1.0" : "2.0"};
      float pool = smoothstep(.27,.77,mottling(surface*1.65)+.15*mottling(surface*9.));
      float grit = mottling(surface*vec2(120.,160.))-.5;
      vec2 uv = gl_FragCoord.xy / resolution;
      uv.y = 1. - uv.y;
      float rough = mix(.035,.008,pool);
      uv += rough * vec2(.35*(mottling(surface*70.)-.5), grit);
      vec2 blur = vec2(0.,rough*.44);
      vec3 reflected = texture2D(reflection,uv).rgb*.40
        + .22*(texture2D(reflection,uv+blur).rgb+texture2D(reflection,uv-blur).rgb)
        + .08*(texture2D(reflection,uv+2.*blur).rgb+texture2D(reflection,uv-2.*blur).rgb);
      float grazing = 1. - abs(dot(normal,normalize(vViewPosition)));
      #ifdef USE_ROUGHNESSMAP
        // Suppress distant sparkle from the high frequency pavement normals.
        grazing = mix(1.-abs(dot(nonPerturbedNormal,normalize(vViewPosition))),grazing,.28);
        pool *= clamp(1.32 - roughnessFactor*.66, .7,1.);
      #endif
      float sheen = (.22 + .78*grazing) * (.16 + .59*pool) * ${pavement ? ".64" : "1."};
      outgoingLight = outgoingLight * (.78-.36*pool) + reflected * sheen;
      #include <opaque_fragment>
    `,
      );
  };
  return material;
}

// The original pilot batches four corners per glass pane. Later facades
// use one instance per pane. Pick a stable light level for each pane.
export function paneLevel(x, y, z) {
  const h = Math.sin(x * 1.773 + z * 4.72 + y * 2.93) * 2371.7;
  const seed = h - Math.floor(h);
  return seed < 0.48 ? 0 : 0.22 + (0.78 * (seed - 0.48)) / 0.52;
}
function windowMaterial(source) {
  const material = source.clone();
  material.customProgramCacheKey = () => "after-rain-windows";
  material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "attribute float paneLevel; varying float vWarm;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nvWarm = paneLevel;",
      );
    shader.fragmentShader =
      "varying float vWarm;\n" +
      shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
        vec2 pane = vMapUv;
        float edge = smoothstep(0.,.13,min(pane.x,1.-pane.x));
        float shade = .36 + .64 * smoothstep(.04,.8,pane.y);
        float fold = .85 + .11*sin(45.*pane.x+vWarm*30.)+.04*sin(74.*pane.x);
        float curtain = smoothstep(.16,.2,abs(pane.x-.47));
        shade *= mix(1.,fold,curtain * step(.38,fract(12.*vWarm)));
        float blinds = .5+.5*sin(pane.y*90.);
        shade *= mix(1.,.73+.27*blinds,step(.82,fract(5.*vWarm)));
        float textureLight = texture2D(map,pane).g;
        vec3 amber = mix(vec3(1.,.36,.095),vec3(1.,.72,.41),fract(8.*vWarm));
        outgoingLight += amber * vWarm * (.18+.82*edge) * shade * (.61+textureLight*.93);
        #include <opaque_fragment>
      `,
      );
  };
  return material;
}
function addPaneLevels(mesh) {
  const positions = mesh.geometry.attributes.position;
  const instances = mesh.isInstancedMesh;
  const value = instances
    ? new T.InstancedBufferAttribute(new Float32Array(mesh.count), 1)
    : new T.BufferAttribute(new Float32Array(positions.count), 1);
  const center = new T.Vector3(),
    corner = new T.Vector3();
  const step = instances ? 1 : 4;
  for (let i = 0; i < value.count; i += step) {
    if (instances) center.fromArray(mesh.instanceMatrix.array, 16 * i + 12);
    else {
      center.set(0, 0, 0);
      for (let k = 0; k < 4; k++) center.add(corner.fromBufferAttribute(positions, i + k));
      center.multiplyScalar(0.25);
    }
    value.array.fill(paneLevel(center.x, center.y, center.z), i, i + step);
  }
  mesh.geometry.setAttribute("paneLevel", value);
}

function lampGlow(positions, height) {
  const geometry = new T.BufferGeometry().setFromPoints(positions);
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { height },
    vertexShader: `
      uniform float height;
      varying float falloff;
      void main(){
        vec4 view = modelViewMatrix*vec4(position,1.);
        falloff = 1. - smoothstep(72.,355.,-view.z);
        gl_Position = projectionMatrix*view;
        gl_PointSize = clamp(11.*height*projectionMatrix[1][1]/max(1.,-view.z),4.,240.);
      }`,
    fragmentShader: `
      varying float falloff;
      void main(){
        vec2 p = gl_PointCoord-.5;
        float r = length(p);
        float core = 1.-smoothstep(.015,.065,length(p*vec2(1.,2.6)));
        float glow = .54*exp(-18.*r) + .072*exp(-6.*r);
        gl_FragColor=vec4(vec3(1.,.56,.24)*glow + vec3(1.,.94,.72)*core,falloff*(1.-smoothstep(.28,.5,r)));
        #include <colorspace_fragment>
      }`,
  });
  return new T.Points(geometry, material);
}

export function afterRain(city, renderer, ground, buildings, mats, dome) {
  const size = new T.Vector2(),
    target = new T.WebGLRenderTarget(1, 1);
  const mirror = new T.PerspectiveCamera(),
    dir = new T.Vector3();
  const originals = new Map(),
    materials = new Map();
  function replace(mesh, make) {
    const base = mesh.material;
    originals.set(mesh, base);
    if (!materials.has(base)) materials.set(base, make(base));
    mesh.material = materials.get(base);
  }
  const surfaces = [];
  for (const mesh of ground.children) {
    if (mesh.name !== "Street lights") surfaces.push(mesh);
    const walk = mesh.material === mats.walk.mat;
    if (walk || mesh.material === mats.pave.mat)
      replace(mesh, (m) => wetMaterial(m, target, size, walk));
  }
  for (const mesh of buildings.children) {
    if (mesh.name !== "Glazing" && !mesh.userData.pilotGlass) continue;
    if (!mesh.geometry.attributes.paneLevel) addPaneLevels(mesh);
    replace(mesh, windowMaterial);
  }
  const heads = ground.userData.lampHeads;
  const height = { value: 1 };
  const glow = lampGlow(heads, height);
  // Only the nearest fixtures light the surrounding meshes. All lamp heads
  // get a soft halo in the same position as the corresponding light source.
  const lights = Array.from(
    { length: Math.min(heads.length, 4) },
    () => new T.PointLight(0xffb260, 0, 77, 2),
  );
  const ordered = heads.slice(), lastPosition = new T.Vector3(NaN, NaN, NaN);
  const byDistance = (a, b) => a.distanceToSquared(lastPosition) - b.distanceToSquared(lastPosition);
  city.add(glow, ...lights);
  return {
    beforeDraw(camera) {
      renderer.getDrawingBufferSize(size);
      const scale = Math.min(0.5, 760 / Math.max(size.x, size.y));
      const w = Math.max(1, Math.round(size.x * scale)), h = Math.max(1, Math.round(size.y * scale));
      if (target.width !== w || target.height !== h) target.setSize(w, h);
      if (!lastPosition.equals(camera.position)) {
        lastPosition.copy(camera.position);
        // Keep the original tie order for equidistant lamps.
        for (let i = 0; i < heads.length; i++) ordered[i] = heads[i];
        ordered.sort(byDistance);
        for (let i = 0; i < lights.length; i++) {
          lights[i].position.copy(ordered[i]);
          const fade = T.MathUtils.smoothstep(ordered[i].distanceTo(lastPosition), 62, 125);
          lights[i].intensity = 990 * (1 - fade);
        }
      }
      reflectCamera(camera, mirror, dir);
      for (const mesh of surfaces) mesh.visible = false;
      dome.position.copy(mirror.position);
      height.value = target.height;
      renderer.setRenderTarget(target);
      try {
        renderer.render(city, mirror);
      } finally {
        renderer.setRenderTarget(null);
        height.value = size.y;
        dome.position.copy(camera.position);
        for (const mesh of surfaces) mesh.visible = true;
      }
    },
    dispose() {
      for (const [mesh, base] of originals) {
        mesh.material = base;
      }
      for (const m of materials.values()) m.dispose();
      city.remove(glow, ...lights);
      glow.geometry.dispose();
      glow.material.dispose();
      target.dispose();
    },
  };
}
