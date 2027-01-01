// An optional, illustrative blue hour. No weather observations, occupancy
// information or measurements of lamp brightness enter this pass.
import * as T from "three";

// A second camera on the far side of the street plane sees the same street mirrored vertically
// on the screen. The plane passes through height y0 under the camera. On a hill it also leans with
// the street, so pavement ahead reflects the buildings beside it. Both default to a level street at 0.
const UP = new T.Vector3(0, 1, 0),
  roll = new T.Vector3();
export function reflectCamera(source, mirror, direction, y0 = 0, normal = UP) {
  const across = 2 * (source.position.y - y0) * normal.y;
  mirror.position.copy(source.position).addScaledVector(normal, -across);
  source.getWorldDirection(direction);
  direction.addScaledVector(normal, -2 * direction.dot(normal));
  roll.set(0, 1, 0).applyQuaternion(source.quaternion);
  mirror.up.copy(roll.addScaledVector(normal, -2 * roll.dot(normal)).negate());
  mirror.lookAt(direction.add(mirror.position));
  mirror.projectionMatrix.copy(source.projectionMatrix);
  mirror.projectionMatrixInverse.copy(source.projectionMatrixInverse);
}

// Foundations and lower blocks stand below the street plane, between it and the mirror camera.
// Tilt the near plane onto the street to leave them out (Lengyel's oblique near plane).
const plane = new T.Plane(),
  clip = new T.Vector4(),
  far = new T.Vector4();
export function clipBelowStreet(mirror, source, y0, normal = UP, margin = 0.3) {
  mirror.updateMatrixWorld();
  mirror.matrixWorldInverse.copy(mirror.matrixWorld).invert();
  plane.setFromNormalAndCoplanarPoint(normal, roll.set(source.position.x, y0, source.position.z));
  plane.constant += margin;
  plane.applyMatrix4(mirror.matrixWorldInverse);
  clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
  const e = mirror.projectionMatrix.elements;
  far.set((Math.sign(clip.x) + e[8]) / e[0], (Math.sign(clip.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]);
  clip.multiplyScalar(2 / clip.dot(far));
  e[2] = clip.x;
  e[6] = clip.y;
  e[10] = clip.z + 1;
  e[14] = clip.w;
  mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert();
}

function wetMaterial(source, target, size, street, pavement) {
  const material = source.clone();
  // Smooth wet patches catch grazing light. Leave the simpler fallback unchanged.
  if (material.isMeshStandardMaterial) {
    material.roughness = pavement ? 0.77 : 0.61;
    material.normalScale.setScalar(pavement ? 0.82 : 0.63);
  }
  material.customProgramCacheKey = () => "wet-" + pavement + "-" + source.customProgramCacheKey();
  material.onBeforeCompile = (shader, renderer) => {
    source.onBeforeCompile(shader, renderer);
    shader.uniforms.reflection = { value: target.texture };
    shader.uniforms.resolution = { value: size };
    shader.uniforms.street = street;
    shader.fragmentShader =
      `
      uniform sampler2D reflection;
      uniform vec2 resolution;
      uniform vec4 street; // The mirror plane in view space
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
      // One mirror fits the street around the viewer. Pavement on another slope stands off that
      // plane, where the picture belongs to somewhere else, so it stays wet but loses the mirror.
      float off = max(0.,abs(dot(street.xyz,-vViewPosition)+street.w)-.6) / length(vViewPosition);
      sheen *= 1.-smoothstep(.015,.05,off);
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
function windowMaterial(source, lateNight) {
  const material = source.clone();
  material.customProgramCacheKey = () => "after-rain-windows";
  material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "attribute float paneLevel; varying float vWarm; uniform bool lateNight;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nvWarm = lateNight && paneLevel < .70 ? 0. : paneLevel;",
      );
    shader.uniforms.lateNight = lateNight;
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

export function afterRain(city, renderer, ground, buildings, mats, dome, wet = true, lateNight = { value: false }) {
  const size = new T.Vector2(),
    target = wet ? new T.WebGLRenderTarget(1, 1) : null;
  const mirror = wet ? new T.PerspectiveCamera() : null,
    dir = new T.Vector3();
  const originals = new Map(),
    materials = new Map();
  function replace(mesh, make) {
    const base = mesh.material;
    originals.set(mesh, base);
    if (!materials.has(base)) materials.set(base, make(base));
    mesh.material = materials.get(base);
  }
  const street = { value: new T.Vector4(0, 1, 0, 0) };
  const surfaces = [];
  for (const mesh of wet ? ground.children : []) {
    if (mesh.name !== "Street lights") surfaces.push(mesh);
    const walk = mesh.material === mats.walk.mat;
    if (walk || mesh.material === mats.pave.mat)
      replace(mesh, (m) => wetMaterial(m, target, size, street, walk));
  }
  for (const mesh of buildings.children) {
    if (mesh.name !== "Glazing" && !mesh.userData.pilotGlass) continue;
    // Panes with rooms behind them already light their own lamps.
    if (mesh.material.userData.reflective) continue;
    if (!mesh.geometry.attributes.paneLevel) addPaneLevels(mesh);
    replace(mesh, (m) => windowMaterial(m, lateNight));
  }
  const heads = ground.userData.lampHeads;
  const height = { value: 1 };
  const glow = lampGlow(heads, height);
  // Only the nearest fixtures light the surrounding meshes. All lamp heads
  // get a soft halo in the same position as the corresponding light source.
  const lights = Array.from(
    { length: wet ? Math.min(heads.length, 4) : 0 },
    () => new T.PointLight(0xffb260, 0, 77, 2),
  );
  const ordered = heads.slice(), lastPosition = new T.Vector3(NaN, NaN, NaN);
  const byDistance = (a, b) => a.distanceToSquared(lastPosition) - b.distanceToSquared(lastPosition);
  city.add(glow, ...lights);
  return {
    wet,
    // Optional sidewalk inserts share this pass and own their cloned materials.
    pavement: (source) => wetMaterial(source, target, size, street, true),
    // On measured terrain pass the street elevation under the camera and its normal.
    beforeDraw(camera, y0 = 0, normal) {
      renderer.getDrawingBufferSize(size);
      // Dry nights need only the warm panes and one batch of lamp halos.
      if (!wet) {
        height.value = size.y;
        return;
      }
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
      reflectCamera(camera, mirror, dir, y0, normal);
      plane.setFromNormalAndCoplanarPoint(normal || UP, roll.set(camera.position.x, y0, camera.position.z));
      plane.applyMatrix4(camera.matrixWorldInverse);
      street.value.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
      if (normal) clipBelowStreet(mirror, camera, y0, normal);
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
    dispose(deferred) {
      // Retain shader programs through the next draw when crossing a
      // block in the rain. The pavement maps belong to the dry materials.
      const release = m => {
        if (!deferred) return m.dispose();
        m.userData.sharedMap = true;
        deferred.add(m);
      };
      for (const [mesh, base] of originals) {
        mesh.material = base;
      }
      for (const m of materials.values()) release(m);
      city.remove(glow, ...lights);
      glow.geometry.dispose();
      release(glow.material);
      target?.dispose();
    },
  };
}

// One static buffer. Wrap the world-space field around the eye, so moving down
// the street gives parallax without streaming positions from the CPU.
export function precipitation(kind, pixelRatio = 1) {
  const snow = kind === "snow";
  const seeds = new Float32Array(400 * 3);
  for (let i = 0; i < seeds.length; i++) seeds[i] = Math.random();
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.BufferAttribute(seeds, 3));
  const material = new T.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: {
      time: { value: 0 }, drift: { value: new T.Vector2() }, snow: { value: snow },
      pixelRatio: { value: pixelRatio }, wind: { value: new T.Vector2() },
      // Street under the eye: elevation, then rise per foot toward the east and north.
      street: { value: new T.Vector3() },
    },
    vertexShader: `
      uniform float time, pixelRatio;
      uniform vec2 drift, wind;
      uniform vec3 street;
      uniform bool snow;
      varying float opacity;
      varying vec2 streak;
      void main(){
        float seed = fract(position.x*37. + position.z*19.);
        vec3 p = position * 46.;
        p.xz += drift;
        float speed = (snow ? 3.2 : 29.) * (.75 + .5*seed);
        p.y -= time * speed;
        streak = vec2(0.,1.);
        if (snow) {
          float phase = time * (1.1 + .6*seed) + position.y*63.;
          vec2 sway = wind / max(4.,length(wind));
          p.xz += vec2(.42*sin(phase),.32*cos(phase)) + .66*sway*sin(.78*phase);
        } else {
          vec3 fall = mat3(viewMatrix) * vec3(wind.x,-speed,wind.y);
          if (length(fall.xy) > 1.) streak = normalize(vec2(fall.x,-fall.y));
        }
        p = mod(p - cameraPosition + 23.,46.) - 23.;
        float dist = length(p);
        opacity = smoothstep(1.,4.,dist) * (1.-smoothstep(12.,23.,dist));
        float ground = street.x + street.y*p.x - street.z*p.z;
        opacity *= smoothstep(0.,1.,p.y + cameraPosition.y - ground) * (.74 + .26*seed);
        gl_Position = projectionMatrix * vec4(mat3(viewMatrix)*p,1.);
        // Clamp in CSS pixels before scaling to the drawing buffer.
        float size = snow ? clamp((73. + 38.*seed)/max(dist,1.),3.,11.)
                          : clamp(248./max(dist,1.),9.,26.);
        gl_PointSize = size * pixelRatio;
      }`,
    fragmentShader: `
      uniform bool snow;
      varying float opacity;
      varying vec2 streak;
      void main(){
        vec2 p = gl_PointCoord - .5;
        if (snow) {
          float flake = 1. - smoothstep(.065,.5,length(p));
          gl_FragColor = vec4(1.,.965,.89,.86*flake*opacity);
        } else {
          float across = abs(dot(p,vec2(streak.y,-streak.x)));
          float along = dot(p,streak);
          float line = (1.-smoothstep(.012,.065,across)) * smoothstep(-.5,.20,along);
          gl_FragColor = vec4(.62,.77,.94,.7*line*(1.-smoothstep(.32,.5,along))*opacity);
        }
        #include <colorspace_fragment>
      }`,
  });
  const drops = new T.Points(geometry, material);
  drops.frustumCulled = false;
  drops.renderOrder = 10;
  drops.name = kind;
  return drops;
}
