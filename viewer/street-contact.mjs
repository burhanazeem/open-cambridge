// Local contact darkening in the final street view. Reuse the beauty pass'
// actual depth at the current camera, so feet, tires and tree roots still
// meet the ground between shadow-map refreshes. Distances are survey feet.
import * as T from "three";
import { lensShader, lensState } from "./street-lens.mjs";

const fragmentShader = `
uniform sampler2D frame, depth;
uniform vec2 pixel, scale, planes, lensShift;
uniform float film;
varying vec2 uv0;
float linearZ(vec2 uv) {
  float d = texture2D(depth,uv).r;
  return planes.x / (1. - d*planes.y);
}
vec3 pos(vec2 uv) {
  return vec3((uv-.5+lensShift)*scale,-1.)*linearZ(uv);
}
#ifdef STREET_LENS
${lensShader}
#endif
float occlusion(vec3 P) {
  vec3 dx = dFdx(P), dy = dFdy(P);
  vec3 perp=cross(dx,dy);
  float area=dot(perp,perp);
  if(P.z < -290. || area < 1.e-14) return 0.;
  vec3 N=perp*inversesqrt(area);
  // Low-discrepancy interleaved positions anchored to the pixel grid.
  float seed=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  vec2 v=vec2(cos(seed*6.283),sin(seed*6.283));
  float radius=clamp(4.6/(-P.z*scale.y*pixel.y),4.,52.);
  float dark=0.;
  float bias=max(.019,-P.z*scale.y*pixel.y*.27);
  for(int i=0;i<12;i++){
    float u=(float(i)+seed+.6)/12.;
    float r=1.35+u*u*radius;
    vec2 sampleUV=uv0+floor(v*r+.5)*pixel;
    vec3 dp=pos(sampleUV)-P;
    float len2=dot(dp,dp);
    float amount=max(0.,(dot(dp,N)-bias)*inversesqrt(.00001+len2)-.095);
    dark+=amount*(1.-smoothstep(.22,18.,len2));
    v=mat2(-.7373689,.6754903,-.6754903,-.7373689)*v;
  }
  return min(.59,dark*.137)*(1.-smoothstep(100.,290.,-P.z));
}
void main() {
  vec3 P=pos(uv0);
  float ao=occlusion(P);
  vec3 col=texture2D(frame,uv0).rgb;
  #ifdef STREET_LENS
    float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    col=aperture(col,-P.z,grain);
    // Soften contact detail beyond the plane of focus, too.
    if(focusFt>0.) ao*=1.-.55*iris*smoothstep(.12,.86,abs(1.+focusFt/P.z));
  #endif
  col*=1.-ao*vec3(1.,.951,.88);
  #ifdef STREET_LENS
    col=airPerspective(col,P)+mist(P,grain);
  #endif
  // Keep highlights neutral. Cool only the low-light bounce under the
  // canopy. Walk retains its own film curve and switch.
  float l=dot(col,vec3(.2126,.7152,.0722));
  vec3 base=mix(vec3(l),col,.933);
  base*=vec3(.954,.97,1.026)+vec3(.08,.04,-.055)*smoothstep(.18,.7,l);
  base*=.893+.142*smoothstep(0.,.358,l);
  gl_FragColor=vec4(mix(col,base,film),1.);
  #include <colorspace_fragment>
}`;

// Avoid large multisampled frame buffers at supersampled or UHD resolutions.
export function contactSamples(width, height, pixelRatio, highDensityLimit = 2500000) {
  const area = width * height;
  if (area > 3200000 || (area > highDensityLimit && pixelRatio >= 1.4)) return 0;
  return area <= 1680000 ? 4 : 2;
}

export function streetContact(renderer, { stencil = false, film = false, highDensityLimit, summer, cinematic = false } = {}) {
  const size = new T.Vector2();
  let target, quad;
  const view = new T.Camera();
  const lens = cinematic && lensState();
  const uniforms = {
    ...lens?.uniforms,
    lensShift: { value: new T.Vector2() },
    ...summer?.uniforms,
    frame: { value: null },
    depth: { value: null },
    pixel: { value: new T.Vector2() },
    scale: { value: new T.Vector2() },
    planes: { value: new T.Vector2() },
    film: { value: +film },
  };
  function allocate(w, h, samples) {
    const depthTexture = new T.DepthTexture(
      w,
      h,
      stencil ? T.UnsignedInt248Type : T.UnsignedIntType,
      undefined,
      undefined,
      undefined,
      T.NearestFilter,
      T.NearestFilter,
      undefined,
      stencil ? T.DepthStencilFormat : T.DepthFormat,
    );
    target = new T.WebGLRenderTarget(w, h, {
      depthTexture,
      stencilBuffer: stencil,
      samples,
      colorSpace: T.SRGBColorSpace,
      minFilter: T.NearestFilter,
      magFilter: T.NearestFilter,
    });
    uniforms.frame.value = target.texture;
    uniforms.depth.value = depthTexture;
    uniforms.pixel.value.set(1 / w, 1 / h);
    if (quad) return;
    const geom = new T.BufferGeometry();
    geom.setAttribute("position", new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    quad = new T.Mesh(
      geom,
      new T.ShaderMaterial({
        name: "Street contact",
        defines: cinematic ? { STREET_LENS: 1 } : {},
        depthTest: false,
        depthWrite: false,
        uniforms,
        vertexShader: `varying vec2 uv0;
        void main(){uv0=position.xy*.5+.5;gl_Position=vec4(position,1.);}`,
        fragmentShader: summer ? summer.fieldShader + fragmentShader.replace(
          "col*=1.-ao", "col=afternoonLight(col,P);\n  col*=1.-ao",
        ) : fragmentShader,
      }),
    );
    quad.frustumCulled = false;
  }
  function release() {
    target?.dispose();
    target = null;
    uniforms.frame.value = uniforms.depth.value = null;
  }
  function draw(scene, cam, on = true, lighting) {
    const { x: w, y: h } = renderer.getDrawingBufferSize(size);
    if (!on || !w || !h || w * h > 8500000 || !cam.isPerspectiveCamera) {
      if (target) release();
      renderer.render(scene, cam);
      return;
    }
    const samples = contactSamples(w, h, renderer.getPixelRatio(), highDensityLimit);
    if (target && (target.width !== w || target.height !== h || target.samples !== samples)) release();
    if (!target) allocate(w, h, samples);
    const p = cam.projectionMatrix.elements;
    uniforms.scale.value.set(2 / p[0], 2 / p[5]);
    uniforms.lensShift.value.set(p[8] / 2, p[9] / 2);
    uniforms.planes.value.set(cam.near, 1 - cam.near / cam.far);
    const previous = renderer.getRenderTarget();
    renderer.setRenderTarget(target);
    try {
      renderer.render(scene, cam);
    } finally {
      renderer.setRenderTarget(previous);
    }
    if (lens) lens.update(cam, scene.fog, renderer.shadowMap.enabled, lighting);
    renderer.render(quad, view);
  }
  // The screen and the contact pass use different output programs. Link
  // against the current destination, restoring it before the async wait
  // so an incoming block cannot change where the next frame is drawn.
  function compileAsync(group, camera, scene) {
    if (!target) return renderer.compileAsync(group, camera, scene);
    const previous = renderer.getRenderTarget();
    renderer.setRenderTarget(target);
    try {
      return renderer.compileAsync(group, camera, scene);
    } finally {
      renderer.setRenderTarget(previous);
    }
  }
  return {
    draw,
    compileAsync,
    dispose() {
      release();
      quad?.geometry.dispose();
      quad?.material.dispose();
      quad = null;
    },
  };
}
