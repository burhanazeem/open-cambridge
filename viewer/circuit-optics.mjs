// A sky-facing reflection probe at roof height. It only has to cover the
// angles visible in the chase camera, so one wide lens replaces six cube
// faces. The environment stays in world coordinates as the car turns.
import * as T from "three";

export function chaseReflection() {
  const cam = new T.PerspectiveCamera(133, 1.125, 1.15, 975);
  const buffers = [0, 1].map(
    () =>
      new T.WebGLRenderTarget(288, 256, {
        colorSpace: T.SRGBColorSpace,
        minFilter: T.LinearMipmapLinearFilter,
        generateMipmaps: true,
      }),
  );
  const uniforms = {
    envPrevious: { value: null },
    envCurrent: { value: null },
    projectPrevious: { value: new T.Matrix4() },
    projectCurrent: { value: new T.Matrix4() },
    envBlend: { value: -1 },
  };
  const visible = [];
  let index = 0,
    bearing = 0,
    refresh = true,
    captured = 0;
  function update(renderer, scene, cars, enabled, now = performance.now()) {
    if (!enabled) {
      uniforms.envBlend.value = -1;
      refresh = true;
      return;
    }
    const { position, rotation } = cars[0].group;
    const distance = Math.hypot(cam.position.x - position.x, cam.position.z - position.z);
    const angle = 2 * Math.abs(Math.sin((rotation.y - bearing) * 0.5));
    const travel = Math.max(distance / 10, angle / 0.14);
    if (!refresh && travel < 1) {
      // Keep the newest frame even when braking or reversing just after a refresh.
      uniforms.envBlend.value = Math.min(1, Math.max(uniforms.envBlend.value, travel, (now - captured) / 165));
      return;
    }
    cam.position.copy(position);
    cam.position.y += 4.43;
    bearing = rotation.y;
    cam.rotation.set(1.53, bearing + Math.PI, 0, "YXZ");
    cam.updateMatrixWorld();
    const previous = renderer.getRenderTarget();
    // Exclude every coupe including the reflecting surface itself. This also
    // avoids a WebGL feedback loop when a render target is reused.
    for (let i = 0; i < cars.length; i++) {
      visible[i] = cars[i].group.visible;
      cars[i].group.visible = false;
    }
    try {
      renderer.setRenderTarget(buffers[index]);
      renderer.render(scene, cam);
    } finally {
      renderer.setRenderTarget(previous);
      for (let i = 0; i < cars.length; i++) cars[i].group.visible = visible[i];
    }
    const reset = refresh || travel > 3;
    if (!reset) {
      uniforms.envPrevious.value = uniforms.envCurrent.value;
      uniforms.projectPrevious.value.copy(uniforms.projectCurrent.value);
    }
    uniforms.envCurrent.value = buffers[index].texture;
    uniforms.projectCurrent.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    if (reset) {
      uniforms.envPrevious.value = uniforms.envCurrent.value;
      uniforms.projectPrevious.value.copy(uniforms.projectCurrent.value);
    }
    uniforms.envBlend.value = 0;
    index = 1 - index;
    captured = now;
    refresh = false;
  }
  return { uniforms, update };
}

export const reflectionGLSL = `
uniform sampler2D envPrevious, envCurrent;
uniform mat4 projectPrevious, projectCurrent;
uniform float envBlend;
vec3 streetLight(sampler2D frame, mat4 projection, vec3 direction, vec3 fallback, float blur) {
  vec4 p = projection * vec4(direction,0.);
  vec2 edge = p.xy / max(.01,p.w);
  vec2 uv = edge * .5 + .5;
  float weight = (1.-smoothstep(.76,.99,max(abs(edge.x),abs(edge.y)))) * step(.01,p.w);
  vec3 env = texture2DLodEXT(frame,clamp(uv,.004,.996),blur).rgb;
  return mix(fallback,env,weight);
}
`;

// A swept, rounded approximation of the body, cabin and spoiler projected
// along the block's sun. ShadowMaterial gives us the same PCF visibility as
// the street, so passing under an elm leaves only the soft tyre contacts.
export function coupeShadow(sun) {
  const mat = new T.ShadowMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
  });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.towardSun = sun;
    shader.vertexShader =
      "uniform vec3 towardSun; varying vec2 at, shift;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `
        #include <begin_vertex>
        vec3 s = towardSun * mat3(modelMatrix);
        shift = -s.xz / max(.35,s.y);
        at = position.xz;
      `,
      );
    shader.fragmentShader =
      `
      varying vec2 at, shift;
      float bodyDistance(vec2 p,vec2 radius,float bevel) {
        vec2 edge=abs(p)-radius+bevel;
        return length(max(edge,0.))+min(max(edge.x,edge.y),0.)-bevel;
      }
    ` +
      shader.fragmentShader.replace(
        /gl_FragColor = vec4\( color, opacity .*?;/,
        `
        vec2 wheel=(abs(at)-vec2(2.72,4.33))*vec2(1.46,1.04);
        float contact=1.-smoothstep(.04,1.27,dot(wheel,wheel));
        float castDistance=bodyDistance(at-shift*.67,vec2(3.08,7.22),.57);
        castDistance=min(castDistance,bodyDistance(at-shift*1.63,vec2(3.34,7.33),.53));
        castDistance=min(castDistance,bodyDistance(at-shift*2.42,vec2(3.22,6.41),.64));
        castDistance=min(castDistance,bodyDistance(at-shift*3.31-vec2(0.,.42),vec2(2.94,4.11),.76));
        castDistance=min(castDistance,bodyDistance(at-shift*4.18-vec2(0.,.55),vec2(2.61,2.98),.71));
        castDistance=min(castDistance,bodyDistance(at-shift*3.52-vec2(0.,6.37),vec2(3.44,.63),.16));
        float sunShade=(1.-smoothstep(-.19,.22,castDistance))*.51*getShadowMask();
        float floorShade=.62*(1.-smoothstep(-1.24,1.22,bodyDistance(at,vec2(3.25,7.67),.8)));
        float amount=1.-(1.-sunShade)*(1.-floorShade)*(1.-.78*contact);
        gl_FragColor=vec4(.003,.008,.018,amount);
      `,
      );
  };
  const mesh = new T.Mesh(new T.PlaneGeometry(24, 32).rotateX(-Math.PI / 2), mat);
  mesh.position.y = 0.057;
  mesh.receiveShadow = true;
  mesh.name = "Circuit · rolling shade";
  return mesh;
}
