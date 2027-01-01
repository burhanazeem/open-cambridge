// Art direction for Illustrated mode. Offsets use local feet (east, up, south).
// The static presets are visual comparisons. Live Cambridge supplies its own offset.
import { riverDaylight } from "./river-daylight.mjs";
import { afternoon } from "./summer-light.mjs";
import { liveSkyGLSL, streetSkyGLSL } from "./street-sky.js";
import * as T from "three";
import { setMood } from "./architecture.js";

const looks = {
  springAfterRain: {
    offset: [205, 150, 90],
    sun: 0xfff3e4,
    strength: 2.3,
    sky: 0xe6f0fa,
    ground: 0xc8ccbd,
    fill: 1.8,
    haze: 0xe2eaee,
    density: 0.00115,
    foliage: 0xeef6e0,
    high: 0x9dbfe3,
    low: 0xeef0ea,
    halo: 0xfff2da,
    mist: 0.8,
    mobile: { background: 0xc9dbeb, strength: 1.55, fill: 1.95 },
  },
  blueHourEmber: {
    offset: [-330, 36, 55],
    sun: 0xffb37c,
    strength: 0.52,
    sky: 0x6d84b6,
    ground: 0x42424e,
    fill: 1.36,
    haze: 0x5c6b8d,
    density: 0.00139,
    foliage: 0xb8c3ce,
    high: 0x1e3465,
    low: 0xc68c74,
    halo: 0xffbd88,
    mist: 0.55,
    mobile: { background: 0x4a5578, strength: 0.36, fill: 1.48 },
  },
  // A low, full moon looking southeast across the Charles toward Back Bay.
  // The key light, glass and ripples all use the same direction as the disc.
  lateNight: {
    offset: [202, 100, 234],
    sun: 0xbad7ff,
    strength: .34,
    sky: 0x627fb5,
    ground: 0x595368,
    fill: 1.08,
    haze: 0x303e5d,
    density: .0011,
    foliage: 0x525e85,
    high: 0x070e25,
    low: 0x46577f,
    halo: 0xbad7ff,
    mobile: { background: 0x192747, strength: .24, fill: 1.18 },
  },
  rain: {
    offset: [-248, 70, 130],
    sun: 0x879dcc,
    strength: 0.63,
    sky: 0x91a7e4,
    ground: 0x9385a6,
    fill: 0.91,
    haze: 0x70769b,
    foliage: 0x626e96,
    high: 0x10254c,
    low: 0x8f87a0,
    halo: 0x542821,
  },
  autumn: {
    offset: [101, 148, 222],
    sun: 0xffe8c8,
    strength: 3.0,
    sky: 0xc6defa,
    ground: 0xd1bdaf,
    fill: 1.44,
    haze: 0xbccbd8,
    density: .00148,
    foliage: 0xfff2db,
    high: 0x1365a3,
    low: 0xc6d9e6,
    halo: 0xffdeac,
    mobile: { background: 0xabcbe5, strength: 1.85, fill: 1.62 },
  },
  morning: {
    offset: [251, 120, 78],
    sun: 0xffdea9,
    strength: 3.22,
    sky: 0xd5eaff,
    ground: 0xe1d4c5,
    fill: 1.46,
    haze: 0xe7dfd4,
    foliage: 0xede8ee,
    high: 0x518bc0,
    low: 0xffecce,
    halo: 0xffdb97,
  },
  day: {
    offset: [119, 218, 145],
    sun: 0xfff1dc,
    strength: 2.52,
    sky: 0xf6fbff,
    ground: 0xeadac8,
    fill: 1.63,
    haze: 0xe7e8dc,
    foliage: 0xffffff,
  },
  golden: {
    offset: [-250, 87, 125],
    sun: 0xffbc77,
    strength: 3.9,
    sky: 0xc1d6ff,
    ground: 0xedc6b3,
    fill: 1.18,
    haze: 0xefd1be,
    foliage: 0xe5b998,
    high: 0x506ba7,
    low: 0xffc3a4,
    halo: 0xffad53,
  },
};

export function lightName(value) {
  if (value == null) return "springAfterRain";
  return value === "live" || value === "time" || Object.hasOwn(looks, value) ? value : "day";
}

// Reuse the daytime cloud pattern. Only the skydome needs an extra shader.
// The warm horizon, bright disk and directional shadows share one sun vector.
function skyMaterial(texture) {
  return new T.ShaderMaterial({
    uniforms: {
      autumn: { value: false },
      clouds: { value: texture },
      cloudBias: { value: 0 },
      cloudShift: { value: new T.Vector2() },
      nightFactor: { value: 0 },
      lateNight: { value: false },
      towardSun: { value: new T.Vector3() },
      dusk: { value: 0 },
      lite: { value: false },
      mist: { value: 0 },
      high: { value: new T.Color() },
      low: { value: new T.Color() },
      halo: { value: new T.Color() },
    },
    side: T.BackSide,
    depthWrite: false,
    vertexShader: `
      varying vec3 ray;
      varying vec2 cloudUV;
      void main(){
        ray = position;
        cloudUV = vec2(uv.x, uv.y * 2.0 - .85);
        gl_Position = (projectionMatrix * modelViewMatrix * vec4(position, 1.)).xyww;
      }`,
    fragmentShader: `
      varying vec3 ray;
      varying vec2 cloudUV;
      uniform sampler2D clouds;
      uniform float dusk, mist;
      uniform bool lite, autumn;
      ${streetSkyGLSL}
      uniform vec3 towardSun, high, low, halo, airColor;
      // Autumn cloud banks adapted from Boston Drive atmosphere.js (MIT,
      // BOSTON-DRIVE-LICENSE). Keep the shared street noise and sun vector.
      float cloudBank(vec2 uv) {
        const mat2 roll = mat2(1.63,1.19,-1.19,1.63);
        float cloud = .55 * oc_noise(uv);
        uv = roll * uv; cloud += .245 * oc_noise(uv);
        uv = roll * uv; cloud += .128 * oc_noise(uv);
        uv = roll * uv; cloud += .065 * oc_noise(uv);
        if(lite) return cloud;
        uv = roll * uv; cloud += .035 * oc_noise(uv);
        return cloud + .019 * oc_noise(roll * uv);
      }
      vec3 autumnSky(vec3 dir, float h, float g) {
        vec3 blue = mix(high,low,exp(-5.7*h));
        vec2 st = dir.xz / (.077+h);
        vec3 silk = vec3(.72,.82,.98);
        if(!lite) {
          float cloud = cloudBank(st*vec2(1.3,5.5)+vec2(.04,3.9));
          blue = mix(blue,silk,.39*smoothstep(.57,.77,cloud));
        }
        vec2 p = st * 1.63 + vec2(22.,9.);
        float n = cloudBank(p);
        float shade = lite ? .6 : cloudBank(p + towardSun.xz*.18);
        float lit = clamp(.68 + 2.23*(n-shade) - 1.04*(n-.575),0.,1.);
        vec3 clouds = mix(vec3(.405,.5,.625),vec3(1.18,1.16,1.08),lit);
        float cover = smoothstep(.54,.655,n)*smoothstep(.012,.135,h);
        blue += halo*(.125*pow(g,4.) + .87*pow(g,109.));
        return mix(blue,clouds,cover*.96);
      }
      void main(){
        vec3 dir = normalize(ray);
        float h = max(dir.y, 0.);
        float proximity = max(dot(dir, towardSun), 0.);
        vec3 sky = mix(high, low, exp(-(4.3 + dusk*3.8) * h));
        vec3 cloud = texture2D(clouds, cloudUV).rgb;
        float wisps = smoothstep(.22, .95, cloud.r) * smoothstep(.10, .48, h);
        sky = mix(sky, mix(low, vec3(1.), .38), wisps * mix(.85,.085,dusk));
        if (autumn) {
          sky = autumnSky(dir,h,proximity);
        } else if (dusk < .5) {
          vec3 layers = streetSkyDepth(dir,towardSun,high,low,halo,mist,lite);
          sky = mix(sky, layers, .84);
        }
        #ifdef USE_CAMBRIDGE_SKY
          sky = clearSky(sky, dir, towardSun, .32 * (1. - wisps));
        #endif
        sky = mix(airColor, sky, smoothstep(0., .105, h));
        if (!autumn) sky += halo * (.64 * pow(proximity, 4.) + 1.2 * pow(proximity, 90.));
        sky += (1.-dusk)*vec3(1., .9, .63) * smoothstep(.99990, .99997, proximity);
        gl_FragColor = vec4(sky, 1.);
        #include <colorspace_fragment>
      }`,
  });
}

export function createLighting(sun, fill, dome, fog, background, summerDome, atmosphere) {
  const defaultBackground = background?.clone();
  const daylight = dome.material;
  // Draw after opaque scenery, before transparent weather and overlays.
  // Keep the original UVs and force far depth even beyond the dome's radius.
  dome.renderOrder = 10;
  daylight.depthWrite = false;
  daylight.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      "#include <project_vertex>",
      "#include <project_vertex>\n gl_Position = gl_Position.xyww;",
    );
  };
  const tinted = skyMaterial(daylight.map);
  const u = tinted.uniforms;
  u.airColor = { value: fog.color };
  if (summerDome) summerDome.uniforms.airColor = u.airColor;
  const towardMoon = new T.Vector3();
  const veil = { value: 0 };
  const liveDome = new T.ShaderMaterial({
    uniforms: { ...u, towardMoon: { value: towardMoon }, horizon: { value: fog.color }, veil },
    vertexShader: tinted.vertexShader, fragmentShader: liveSkyGLSL,
    side: T.BackSide, depthWrite: false,
  });
  const midnight = new T.Color();
  let look = looks.day;
  let corridor = false, skyLayer, selected = daylight, lightKey = "day";
  // Wait until the first illustrated block. Preserve Walk's original sky,
  // weather feed and window lookup when leaving the two corridors.
  function selectDome() {
    chooseSky();
    atmosphere?.apply(dome.material);
  }
  function chooseSky() {
    if (summerDome && look === afternoon && dome.visible) { dome.material = summerDome; return; }
    if (corridor && dome.visible && (selected === daylight || selected === tinted)) {
      skyLayer ??= riverDaylight(u.towardSun.value, fog.color);
      if (skyLayer.set(lightKey, u.lite.value)) {
        dome.material = skyLayer.material;
        return;
      }
    }
    dome.material = selected;
  }
  return {
    windowSky: u,
    skyVertex: tinted.vertexShader,
    corridor(on) {
      corridor = on;
      selectDome();
    },
    drift(wind, dt) {
      // Project wind in metres per second onto an illustrated 800 m cloud deck.
      if (dome.material !== liveDome || u.lateNight.value || u.cloudBias.value === -0.5 || !(wind[0] || wind[1])) return false;
      u.cloudShift.value.x += wind[0] * dt / 800;
      u.cloudShift.value.y += wind[1] * dt / 800;
      return true;
    },
    set(name, plain, compact = false, live) {
      const dynamic = name === "live" || name === "time";
      const current = dynamic && !plain ? live : null;
      const preset = current?.name ?? (plain || dynamic ? "day" : lightName(name));
      look = summerDome && name === "day" && !plain ? afternoon : looks[preset];
      // Keep the static colors and offsets immutable across live updates.
      if (current) look = { ...look, ...current.palette, offset: current.offset };
      // Keep the sky on phones while saving the cost of a shadow pass.
      const mobile = compact ? look.mobile : undefined;
      if (mobile) background?.setHex(mobile.background);
      else background?.copy(defaultBackground);
      sun.castShadow = !plain && !mobile && look.strength > 0;
      sun.color.setHex(look.sun);
      sun.intensity = plain ? 1.65 : (mobile?.strength ?? look.strength);
      fill.color.setHex(look.sky);
      fill.groundColor.setHex(look.ground);
      fill.intensity = mobile?.fill ?? look.fill;
      fog.color.setHex(look.haze);
      dome.visible = !plain;
      const moonlit = u.lateNight.value = look === looks.lateNight;
      selected = current || moonlit ? current?.dome ?? liveDome : look === looks.day ? daylight : tinted;
      lightKey = preset;
      u.autumn.value = look === looks.autumn;
      u.cloudBias.value = moonlit ? -.26 : current?.cloudBias ?? 0;
      u.nightFactor.value = moonlit ? 1 : current?.nightFactor ?? 0;
      if (moonlit) {
        towardMoon.fromArray(look.offset).normalize();
        veil.value = 0;
      } else if (selected === liveDome) {
        if (current.moon) towardMoon.fromArray(current.moon).normalize();
        veil.value = current.foggy ? 1 : .6 * T.MathUtils.smoothstep(current.cloudBias, .15, .48);
      }
      if (!current) u.cloudShift.value.set(0, 0);
      u.lite.value = compact;
      u.dusk.value = preset === "rain" ? 1 : 0;
      u.mist.value = look.mist ?? 0;
      u.towardSun.value.fromArray(look.offset).normalize();
      for (const key of ["high", "low", "halo"]) u[key].value.setHex(look[key] ?? (key === "high" ? 0x86b8e2 : look.haze));
      if (current && preset !== "rain") {
        sun.intensity *= 1 - .78 * T.MathUtils.smoothstep(u.cloudBias.value, .08, .47);
      }
      const night = u.nightFactor.value;
      if (current && night) {
        u.high.value.lerp(midnight.setHex(0x101634), night);
        u.low.value.lerp(midnight.setHex(0x49557b), night);
        fog.color.lerp(midnight.setHex(0x394365), night);
        fill.color.lerp(midnight.setHex(0x677bb0), night);
        fill.groundColor.lerp(midnight.setHex(0x484257), night);
        sun.intensity *= 1 - .86 * night;
        fill.intensity = T.MathUtils.lerp(fill.intensity, 1.05, night);
      }
      atmosphere?.set(sun, fill, u, preset, plain);
      setMood(preset, u, compact, night);
      selectDome();
      return sun.castShadow;
    },
    setFog(plain, roof) {
      // FogExp2 density is per foot. Keep the original camera defaults for older looks.
      fog.density = plain ? 0 : (look.density ?? (roof ? 0.00194 : 0.0037));
    },
    tintTrees(group) {
      // The canopy cards carry their own shading in the vertex colors.
      for (const mesh of group.children) {
        mesh.material.color.setHex(look.foliage);
        const autumn = mesh.material.userData?.autumn;
        if (autumn) autumn.value = look === looks.autumn;
        if (!u.lateNight.value && u.nightFactor.value) mesh.material.color.lerp(midnight.setHex(0x414576), u.nightFactor.value);
        mesh.material.userData?.crownSun?.fromArray(look.offset).normalize();
        const dim = mesh.material.userData?.crownDim;
        if (dim) dim.value = Math.max(u.nightFactor.value, 0.6 * u.dusk.value);
      }
    },
    aim(x, y) {
      sun.target.position.set(x, 10, -y);
      sun.position.fromArray(look.offset).add(sun.target.position);
    },
  };
}
