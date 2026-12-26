import * as T from "three";
import { skyAt } from "./sky-position.mjs";

const smooth = T.MathUtils.smoothstep;
const shade = new T.Color(), target = new T.Color();
const blend = (a, b, t) => shade.setHex(a).lerp(target.setHex(b), t).getHex();

// Clear-sky illustration. Interpolate between palettes instead of jumping
// from one preset to another while the clock runs through twilight.
function sunlight(altitude) {
  const dawn = smooth(altitude, -6, 4), day = smooth(altitude, 1, 19);
  const color = (twilight, golden, midday) => blend(blend(twilight, golden, dawn), midday, day);
  return {
    sun: blend(0xffa358, 0xfff1dc, day),
    strength: smooth(altitude, 0, 4) * (3.6 - 1.08 * day),
    sky: color(0x7894cc, 0xffdbab, 0xd5eaff),
    ground: color(0x42424e, 0xedd4b9, 0xe7e8dc),
    fill: 1.2 + .43 * day, density: .00112,
    haze: color(0x596789, 0xffdab7, 0xe7e8dc),
    foliage: color(0xb8c3ce, 0xefe8ce, 0xffffff),
    high: color(0x1f3969, 0x496fa5, 0x4286c5),
    low: color(0xbf8583, 0xffbe87, 0xeff4ed),
    halo: blend(0xff9060, 0xfff6de, day),
  };
}

const fragmentShader = `
varying vec3 ray;
uniform vec3 high, low, halo, towardSun;
uniform float sunRadius, nightFactor;
uniform vec3 towardMoon, moonLight;
uniform float moonRadius, moonFraction;
void main() {
  vec3 dir = normalize(ray);
  float h = max(dir.y, 0.);
  float air = 1. - exp(-3.2 * h);
  vec3 sky = mix(low, high, air);
  float g = max(0., dot(dir, towardSun));
  float sunset = 1. - smoothstep(.02, .28, towardSun.y);
  float daylight = 1. - nightFactor;
  sky += halo * daylight * pow(g, 5.) * (.18 + .23 * sunset);
  float d = length(dir - towardSun);
  float aa = max(.00005, .55 * fwidth(d));
  float disc = 1. - smoothstep(sunRadius-aa, sunRadius+aa, d);
  float above = smoothstep(-aa, aa, dir.y);
  sky += halo * daylight * (.47 * pow(g, 90.) + .55 / (1. + 2600.*d*d));
  // Shade a sphere at the Moon's angular size. The Sun illuminates the
  // same limb here and on the enlarged phase indicator in the clock.
  float md = length(dir - towardMoon);
  float edge = max(.00005, .55 * fwidth(md));
  float moon = above * (1. - smoothstep(moonRadius-edge, moonRadius+edge, md));
  vec3 base = sky;
  sky += vec3(.6,.73,1.) * .16 * nightFactor * moonFraction * above / (1. + 1050.*md*md);
  sky = mix(sky, vec3(1.,1.,.96), above * disc);
  if (moon > 0.) {
    vec3 plane = (dir - towardMoon * dot(dir, towardMoon)) / moonRadius;
    vec3 normal = plane - towardMoon * sqrt(max(0., 1. - dot(plane, plane)));
    float phase = smoothstep(-edge / moonRadius, edge / moonRadius, dot(normal, moonLight));
    vec3 lit = mix(vec3(.96,.97,1.), vec3(1.,.96,.81), nightFactor);
    sky = mix(sky, mix(base, lit, phase * (.56 + .44 * nightFactor)), moon);
  }
  gl_FragColor = vec4(sky, 1.);
  #include <colorspace_fragment>
  gl_FragColor.rgb += (fract(dot(gl_FragCoord.xy, vec2(.75488,.56984))) - .5) / 255.;
}`;

export function createTimedSky(lighting) {
  const sunRadius = { value: 0 };
  const towardMoon = { value: new T.Vector3() }, moonLight = { value: new T.Vector3() };
  const moonRadius = { value: 0 }, moonFraction = { value: 0 };
  const dome = new T.ShaderMaterial({
    uniforms: { ...lighting.windowSky, sunRadius, towardMoon, moonLight, moonRadius, moonFraction },
    vertexShader: lighting.skyVertex, fragmentShader,
    side: T.BackSide, depthWrite: false,
  });
  return (ms, x, y) => {
    const sky = skyAt(ms, x, y);
    const { sun, moon } = sky;
    sunRadius.value = sun.radius;
    towardMoon.value.copy(moon.direction);
    moonLight.value.copy(moon.light);
    moonRadius.value = moon.radius;
    moonFraction.value = moon.fraction;
    return {
      ...sky, dome, name: "day", offset: sun.direction.toArray().map(v => v * 300),
      palette: sunlight(sun.altitude), cloudBias: -.5,
      nightFactor: 1 - smooth(sun.altitude, -13, -.5),
    };
  };
}
