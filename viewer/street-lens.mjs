// Survey feet throughout. The focus plane is perpendicular to the camera
// axis, so orbiting the character does not pull focus onto the street.
import * as T from "three";

export function lensState() {
  const eye = new T.Vector3();
  const u = {
    focusFt: { value: 0 },
    iris: { value: 0 },
    shaftMap: { value: null },
    viewToSun: { value: new T.Matrix4() },
    shaftLight: { value: new T.Color(0) },
    shaftDir: { value: new T.Vector3() },
    airLight: { value: new T.Color(0) },
    daylight: { value: 0 },
  };
  function update(camera, fog, shadows, { sun, eyes, night = 0 } = {}) {
    const day = 1 - T.MathUtils.clamp(night, 0, 1);
    u.daylight.value = day;
    u.airLight.value.setHex(0xb4cde4);
    if (fog) u.airLight.value.lerp(fog.color, .52);
    // Check the eyes are actually in shot, including off-axis wardrobe views.
    u.focusFt.value = u.iris.value = 0;
    if (eyes) {
      eye.copy(eyes).applyMatrix4(camera.matrixWorldInverse);
      const distance = -eye.z;
      eye.applyMatrix4(camera.projectionMatrix);
      const fade = 1 - T.MathUtils.smoothstep(Math.max(Math.abs(eye.x), Math.abs(eye.y)), .92, 1.08);
      if (distance > camera.near && distance < camera.far && fade > 0) {
        u.focusFt.value = distance;
        u.iris.value = fade;
      }
    }
    // The shadow transform and texture are populated by the beauty pass.
    // A cached map may still exist after switching to overcast or moonlight.
    const map = shadows && sun?.castShadow && day > 0 && sun.intensity > 0 && sun.shadow.map;
    u.shaftMap.value = map ? map.texture : null;
    u.shaftLight.value.setRGB(0, 0, 0);
    if (!map) return;
    u.viewToSun.value.multiplyMatrices(sun.shadow.matrix, camera.matrixWorld);
    const toward = u.shaftDir.value.subVectors(sun.position, sun.target.position).normalize();
    const elevation = T.MathUtils.smoothstep(toward.y, .015, .19);
    toward.transformDirection(camera.matrixWorldInverse);
    u.shaftLight.value.copy(sun.color).multiplyScalar(day * elevation * Math.min(1, sun.intensity / 3));
  }
  return { uniforms: u, update };
}

// The packed directional shadow map already contains individual branches,
// leaves, buildings and bridge decks. Integrate only the visible segment of
// the ray. The exponential term attenuates scattered light on its way back.
export const lensShader = `
#include <packing>
uniform sampler2D shaftMap;
uniform mat4 viewToSun;
uniform vec3 shaftLight, shaftDir, airLight;
uniform float focusFt, iris, daylight;
vec3 mist(vec3 P, float seed) {
  if(dot(shaftLight,shaftLight)<.0001) return vec3(0.);
  float reach=min(108.,length(P));
  vec3 ray=normalize(P);
  vec3 start=viewToSun[3].xyz;
  vec3 stride=mat3(viewToSun)*ray*(reach/12.);
  float scatter=0.;
  for(int i=0;i<12;i++) {
    float sampleAt=float(i)+seed;
    vec3 q=start+stride*sampleAt;
    vec3 edge=min(q,1.-q);
    float border=min(edge.x,min(edge.y,edge.z));
    if(border>0.) {
      float blocker=unpackRGBAToDepth(texture2D(shaftMap,q.xy));
      float through=step(q.z-.00012,blocker)*smoothstep(0.,.036,border);
      scatter+=through*exp(-.018*reach*sampleAt/12.);
    }
  }
  float angle=max(0.,dot(ray,shaftDir));
  float phase=.34+1.2*pow(angle,4.);
  return shaftLight*vec3(1.,.93,.81)*(.00135*phase*scatter*reach/12.);
}
vec3 aperture(vec3 center, float z, float seed) {
  if(focusFt<=0.) return center;
  // Thin-lens circle of confusion in screen pixels. A small deadband keeps
  // the whole face readable. Stop down as the camera pulls away.
  float coc=abs(1.-focusFt/z);
  float radius=iris*min(5.,.0039/pixel.y*min(1.,16./focusFt)*max(0.,coc-.065));
  if(radius<.5) return center;
  vec2 axis=vec2(cos(seed*6.283),sin(seed*6.283));
  vec3 sum=center;
  float total=1.;
  for(int i=0;i<12;i++) {
    vec2 uv=uv0+pixel*axis*radius*sqrt((float(i)+.5)/12.);
    float other=linearZ(uv);
    // Exclude nearer silhouettes from the background blur, and keep
    // near foreground edges from picking up a bright distant backdrop.
    float weight=smoothstep(.80,.98,other/z);
    if(z<focusFt) weight*=smoothstep(.80,.98,z/other);
    sum+=texture2D(frame,uv).rgb*weight;
    total+=weight;
    axis=mat2(-.7373689,.6754903,-.6754903,-.7373689)*axis;
  }
  return mix(center,sum/total,smoothstep(.5,1.4,radius));
}
vec3 airPerspective(vec3 col, vec3 P) {
  // Sky has no opaque depth. Leave it and its existing horizon gradient alone.
  float air=daylight*(1.-exp(-.00054*max(0.,length(P)-100.)));
  if(texture2D(depth,uv0).r>=1.) return col;
  float luma=dot(col,vec3(.2126,.7152,.0722));
  return mix(mix(col,vec3(luma),air*.28),airLight,air*.145);
}
`;
