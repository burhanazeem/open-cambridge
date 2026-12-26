import * as T from "three";

const rad = Math.PI / 180, mas = rad / 3600000;

// HYG 4.1: J2000 RA in hours, declination in degrees, projected proper
// motions in mas/year, visual magnitude and B−V color. See walk/SKY.md.
export function starVectors([, hours, degrees, pmRA, pmDec]) {
  const ra = hours * 15 * rad, dec = degrees * rad;
  const x = Math.cos(ra), y = Math.sin(ra), c = Math.cos(dec), s = Math.sin(dec);
  return {
    position: new T.Vector3(x * c, y * c, s),
    velocity: new T.Vector3(-y * pmRA - x * s * pmDec, x * pmRA - y * s * pmDec, c * pmDec)
      .multiplyScalar(mas),
  };
}

function geometryFor(stars) {
  const positions = [], velocities = [], photometry = [];
  for (const row of stars) {
    const { position, velocity } = starVectors(row);
    positions.push(...position.toArray());
    velocities.push(...velocity.toArray());
    photometry.push(row[5], row[6] ?? .5);
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("velocity", new T.Float32BufferAttribute(velocities, 3));
  geometry.setAttribute("photometry", new T.Float32BufferAttribute(photometry, 2));
  return geometry;
}

// One point draw after the dome. Rotate the catalog in the vertex shader so
// moving through time never rebuilds or re-uploads the star buffer.
const vertexShader = `
  attribute vec3 velocity;
  attribute vec2 photometry;
  uniform mat3 toLocal;
  uniform vec3 aberration, towardMoon;
  uniform float years, darkness, density, moonRadius;
  varying vec3 light;
  void main() {
    vec3 star = normalize(position + years * velocity);
    vec3 dir = toLocal * normalize(star + aberration);
    gl_Position = (projectionMatrix * viewMatrix * vec4(dir, 0.)).xyww;
    float bright = clamp((6.5 - photometry.x) / 6., 0., 1.25);
    float visible = smoothstep(0., .22, dir.y) * step(moonRadius, length(dir - towardMoon));
    float visibility = smoothstep(.06, .96, darkness + .28 * (bright - .65));
    vec3 color = mix(vec3(.66,.79,1.), vec3(1.,.69,.43), smoothstep(-.2,1.8,photometry.y));
    light = color * (.18 + .91 * bright) * visible * visibility;
    gl_PointSize = density * (2. + 4.5 * bright * bright);
  }`;

const fragmentShader = `
  varying vec3 light;
  void main() {
    vec2 p = gl_PointCoord * 2. - 1.;
    float d = dot(p, p);
    float glow = exp(-5. * d) + .15 * exp(-2. * d);
    gl_FragColor = vec4(light * glow, 1.);
  }`;

export function createStarField(dome, load, redraw, reportError) {
  const uniforms = {
    toLocal: { value: new T.Matrix3() }, years: { value: 0 }, aberration: { value: new T.Vector3() },
    towardMoon: { value: new T.Vector3() }, moonRadius: { value: 0 },
    darkness: { value: 0 }, density: { value: 1 },
  };
  let points, pending = false, failed = false;
  async function prepare() {
    pending = true;
    try {
      const { stars } = await load();
      points = new T.Points(geometryFor(stars), new T.ShaderMaterial({
        uniforms, vertexShader, fragmentShader, blending: T.AdditiveBlending, depthWrite: false,
      }));
      points.renderOrder = dome.renderOrder + 1;
      points.frustumCulled = false;
      points.visible = uniforms.darkness.value > 0;
      dome.add(points);
      redraw();
    } catch {
      if (uniforms.darkness.value > 0) {
        failed = true;
        reportError();
      }
    } finally {
      pending = false;
    }
  }
  return (sky, pixelRatio) => {
    const night = sky?.nightFactor ?? 0;
    uniforms.darkness.value = night;
    if (points) points.visible = night > 0;
    if (!sky) failed = false;
    if (!night) return;
    uniforms.toLocal.value.copy(sky.rotation);
    uniforms.aberration.value.copy(sky.aberration);
    uniforms.years.value = sky.years;
    uniforms.towardMoon.value.copy(sky.moon.direction);
    uniforms.moonRadius.value = sky.moon.radius;
    uniforms.density.value = pixelRatio;
    if (!points && !pending && !failed) void prepare();
  };
}
