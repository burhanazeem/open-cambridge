// Mown lawns in Illustrated mode. The geometry, park boundaries and
// colliders are the original ones. All pattern scales use local feet.
import * as T from "three";

let tile;
function field() {
  const size = 512,
    pixels = new Uint8ClampedArray(size * size * 4);
  let seed = 19235;
  const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const key = (x, y) => 4 * ((x & 511) + size * (y & 511));
  for (let i = 0; i < pixels.length; i += 4) {
    pixels[i] = 110 + rnd() * 26;
    pixels[i + 1] = pixels[i + 2] = 128;
    pixels[i + 3] = 0;
  }

  // Broad patches of different grass colour and finer tufts. Wrap the
  // value noise and every blade through the seam before making mipmaps.
  const cells = new Float32Array(128 * 128);
  for (const channel of [1, 2]) {
    let amplitude = 97;
    for (let n = channel === 1 ? 4 : 16; n <= 128; n *= 2) {
      const ratio = n / size;
      for (let i = 0; i < n * n; i++) cells[i] = rnd() - 0.5;
      for (let y = 0; y < size; y++) {
        const j = Math.floor(y * ratio);
        const lo = j * n,
          hi = ((j + 1) % n) * n;
        const v = y * ratio - j,
          dy = v * v * (3 - 2 * v);
        for (let x = 0; x < size; x++) {
          const i = Math.floor(x * ratio),
            k = (i + 1) % n;
          const u = x * ratio - i,
            dx = u * u * (3 - 2 * u);
          const a = cells[lo + i] * (1 - dx) + cells[lo + k] * dx;
          const b = cells[hi + i] * (1 - dx) + cells[hi + k] * dx;
          pixels[key(x, y) + channel] += (a + dy * (b - a)) * amplitude;
        }
      }
      amplitude *= 0.79;
    }
  }
  // Lay the same number of longer curved strokes across the turf. A thin
  // shadow along one edge gives the cut some depth even in Standard.
  for (let i = 0; i < 39000; i++) {
    const x = rnd() * size,
      y = rnd() * size;
    const k = key(x, y),
      len = 3 + Math.floor(rnd() * 12);
    const angle = (pixels[k + 2] - 128) * 0.04 + (rnd() - 0.5) * 3.9;
    const u = Math.cos(angle),
      v = Math.sin(angle);
    const tone = 68 + rnd() * 144;
    const straw = rnd() < 0.032;
    for (let j = 0; j < len; j++) {
      const f = j / (len - 1), bend = 1.65 * f * f;
      const px = x + u * j + v * bend, py = y + v * j - u * bend;
      const t = key(Math.floor(px), Math.floor(py));
      pixels[key(Math.floor(px - v), Math.floor(py + u))] *= .76 + .17 * f;
      pixels[t] = tone * (.47 + f * 1.13);
      if (straw) pixels[t + 3] = 195 * f + 60;
    }
  }
  const t = new T.DataTexture(new Uint8Array(pixels.buffer), size, size);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.magFilter = T.LinearFilter;
  t.anisotropy = 4;
  t.generateMipmaps = t.needsUpdate = true;
  return t;
}

// At drone height, the blades in the small tile average out. The same
// mipmapped field carries larger variations in water, growth and cut.
// World positions in feet tie both aerial maps to the local ground.
export const aerialTurf = `
  vec3 aerialTurf(vec2 p) {
    vec2 axis = mat2(.91,.415,-.415,.91)*p;
    vec4 landscape = texture2D(turfTile,axis/681.);
    vec4 tufts = texture2D(turfTile,p/153. + .071*landscape.gb);
    float soil = dot(landscape.gb-.5,vec2(.62,.33)) + (tufts.g-.5)*.46;
    float growth = smoothstep(-.24,.25,soil);
    vec3 grass = mix(vec3(.208,.242,.086),vec3(.049,.125,.041),growth);
    // Long staggered mower runs and a second, crossing pass. Filter
    // the stripes at grazing angles to avoid flicker over the water.
    vec2 lane = axis*vec2(.39,.33) + (landscape.bg-.5)*1.8;
    vec2 nap = sin(lane)*(1.-smoothstep(vec2(.7),vec2(2.9),fwidth(lane)));
    float textureGain = .91 + .60*(tufts.b-.5) + .37*(tufts.r-.5);
    return grass*(textureGain + dot(nap,vec2(.059,.036)));
  }
`;

// Walk's ground and individual blades share this field, including the
// fixed-seed growth texture above. A long wave breaks the 47 ft repetition.
export const dryLawn = point => `
  float drift = .056*sin(dot(${point},vec2(.043,.067)) + 2.4*growth.b);
  float straw = (1.-smoothstep(.30,.463,.74*growth.g+.26*growth.b+drift))*(.66+.34*growth.r);
`;

export function lawnShader(shader) {
  shader.uniforms.turfTile = { value: (tile ??= field()) };
  return `
    uniform sampler2D turfTile;
    vec3 turf(vec2 p, vec3 base) {
      // A long, soft cut with broken edges, patches of pale thatch,
      // pockets of dark green regrowth and dry fine clippings.
      vec2 bias = mat2(.93,.37,-.37,.93) * p;
      vec4 soil = texture2D(turfTile,p/118.);
      vec4 clump = texture2D(turfTile,bias/32.);
      vec4 blade = texture2D(turfTile,p/8.5);
      float health = soil.g*.58+clump.g*.35+soil.b*.28+blade.b*.27-.24;
      float dry = smoothstep(.55,.74,health+.048*clump.r);
      float mowing = sin(.63*bias.y+(soil.b-.5)*.53);
      float t = .89+.053*mowing+.41*(soil.b-.5)+.67*(blade.g-.5)+.57*(clump.b-.5)
                 +1.07*(blade.r-.5)+.44*(clump.r-.5);
      vec3 tone = mix(vec3(.122,.219,.061),vec3(.295,.247,.104),dry);
      tone += vec3(.274,.202,.058)*blade.a;
      return mix(base,tone,.79)*max(.13,t);
    }
  `;
}

// Walk and Circuit share one grass material per active block. Preserve
// both the existing contact map and the shadows from the animated light.
export function grassFinish(shader) {
  shader.vertexShader =
    "varying vec2 parkPosition;\n" +
    shader.vertexShader.replace(
      "#include <begin_vertex>",
      "#include <begin_vertex>\nparkPosition=position.xz;",
    );
  shader.fragmentShader =
    lawnShader(shader) +
    "varying vec2 parkPosition;\n" +
    shader.fragmentShader.replace(
      "#include <color_fragment>",
      "#include <color_fragment>\ndiffuseColor.rgb=turf(parkPosition,diffuseColor.rgb);",
    );
}
