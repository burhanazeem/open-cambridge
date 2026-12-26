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
  // Each blade has a dark foot, a kink and a highlight on its upper half.
  for (let i = 0; i < 39000; i++) {
    const x = rnd() * size,
      y = rnd() * size;
    const k = key(x, y),
      len = 2 + Math.floor(rnd() * 9);
    const angle = (pixels[k + 2] - 128) * 0.04 + (rnd() - 0.5) * 3.9;
    const u = Math.cos(angle),
      v = Math.sin(angle);
    const tone = 46 + rnd() * 145;
    const straw = rnd() < 0.032;
    for (let j = 0; j < len; j++) {
      const f = j / len;
      const t = key(x + u * j + v * f * f, y + v * j - u * f * f);
      pixels[t] = tone * (0.58 + f * 1.12);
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
