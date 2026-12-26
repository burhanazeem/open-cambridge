// One locally generated, mipmapped data tile shared by the three viewers.
// R crushed stone, G uncorrelated grains, B binder, A narrow tar-filled
// fissures. All operations wrap across tile boundaries, including strokes.
import * as T from "three";

const size = 512,
  mask = size - 1;
const index = (x, y) => ((y & mask) * size + (x & mask)) * 4;
const clip = (x) => Math.max(0, Math.min(255, Math.round(x)));

export function pavingPixels(seed = 14091) {
  const bytes = new Uint8Array(size * size * 4);
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (let j = 0; j < bytes.length; j += 4) {
    bytes[j] = clip(115 + (rand() - 0.5) * 112);
    bytes[j + 1] = rand() * 256;
  }
  // Chipped, mixed-size aggregate with contrasting light and dark lips.
  for (let i = 0; i < 34000; ++i) {
    const a = rand() * size,
      b = rand() * size;
    const r = 0.67 + rand() ** 4 * 2.6,
      t = r * (0.54 + 0.48 * rand());
    const hue = 48 + rand() ** 1.3 * 195;
    const skew = rand() - 0.5;
    for (let y = Math.floor(b - t); y <= b + t; y++) {
      for (let x = Math.floor(a - r * 1.5); x <= a + r * 1.5; x++) {
        const v = (y - b) / t,
          u = (x - a) / r + v * skew;
        const d = Math.max(Math.abs(u), Math.abs(v), (Math.abs(u) + Math.abs(v)) * 0.68);
        if (d >= 1) continue;
        const j = index(x, y);
        bytes[j] = clip(bytes[j] * 0.25 + hue * 0.75 + (v - u) * 31);
      }
    }
  }
  // Use the separate noise channel as a lattice for the finer binder.
  function value(x, y, width) {
    const a = x - (x % width),
      b = y - (y % width);
    let u = (x - a) / width,
      v = (y - b) / width;
    u *= u * (3 - 2 * u);
    v *= v * (3 - 2 * v);
    const row = (k) => bytes[index(a, k) + 1] * (1 - u) + bytes[index(a + width, k) + 1] * u;
    return row(b) * (1 - v) + row(b + width) * v - 128;
  }
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++)
      bytes[index(x, y) + 2] = clip(
        128 + 0.77 * value(x, y, 32) + 0.49 * value(x, y, 8) + 0.34 * value(x, y, 2),
      );

  // A few branching, tapering cracks. Keep their direction continuous
  // through each bend. Signed jitter is in texture pixels, not road feet.
  function branch(x, y, angle, n, width, split) {
    const bearing = angle;
    for (let i = 0; i < n; i++) {
      if (i % 7 === 0) angle = bearing + (rand() - 0.5) * 1.45;
      const theta = angle + (rand() - 0.5) * 1.55;
      x += Math.cos(theta) * 0.72;
      y += Math.sin(theta) * 0.72;
      const thickness = width * (0.46 + 0.68 * Math.sin((Math.PI * i) / n));
      for (let b = Math.floor(y) - 1; b <= y + 2; b++) {
        for (let a = Math.floor(x) - 1; a <= x + 2; a++) {
          const k = index(a, b) + 3;
          const falloff = 1 / (1 + ((a - x) ** 2 + (b - y) ** 2) / (thickness * thickness));
          bytes[k] = Math.max(bytes[k], clip(291 * falloff * Math.min(1, (n - i) / 11, (i + 1) / 6)));
        }
      }
      if (split && rand() < 0.018)
        branch(x, y, angle + (rand() < 0.5 ? -1 : 1), 27 + rand() * 84, width * 0.68, false);
    }
  }
  for (let i = 0; i < 21; i++)
    branch(rand() * size, rand() * size, Math.PI * rand(), 70 + rand() * 195, 0.31 + rand() * 0.64, true);
  return bytes;
}

let tile;
export function pavingGrain() {
  if (!tile) {
    tile = new T.DataTexture(pavingPixels(), size, size);
    tile.wrapS = tile.wrapT = T.RepeatWrapping;
    tile.magFilter = T.LinearFilter;
    tile.minFilter = T.LinearMipmapLinearFilter;
    tile.generateMipmaps = true;
    tile.anisotropy = 4;
    tile.needsUpdate = true;
  }
  return tile;
}

// The same world-anchored stone and binder are visible through worn
// striping. Filtering the grains and the fissures separately keeps thin
// cuts from turning into moving dark speckles at a grazing angle.
export const pavingGLSL = `
uniform sampler2D pvBed;
float pvHash(vec2 p){
  vec3 a = fract(p.xyx*vec3(.1031,.103,.0973));
  a += dot(a,a.yzx+33.33);
  return fract((a.x+a.y)*a.z);
}
// A few dry leaf fragments catch on road edges. The mask is driven by
// the local curb or path shoulder and never applied to the driving line.
vec3 pvDebris(vec3 base,vec2 p,float shoulder,float pixel) {
  if(shoulder<.08 || pixel>.15) return base;
  vec2 uv=p*1.41;
  vec2 id=floor(uv);
  float a=pvHash(id), b=pvHash(id+vec2(31.,52.));
  vec2 v=normalize(vec2(a-.46,max(.036,b-.28)));
  vec2 q=(fract(uv)-.5)+vec2(b-.5,a-.5)*.46;
  q=mat2(v.x,-v.y,v.y,v.x)*q;
  float d=abs(q.x)*.53+abs(q.y);
  float fall=1.-smoothstep(.03,.14,pixel);
  float piece=1.-smoothstep(.051,.088+pixel*.5,d+.023*sin(q.x*55.));
  float cover=smoothstep(.29,.81,a*shoulder+b*.32);
  vec3 leaf=mix(vec3(.089,.042,.019),vec3(.42,.219,.044),b);
  leaf*=q.y<0. ? .67:1.21;
  return mix(base,leaf,piece*cover*fall);
}
vec3 pvPaint(vec3 base,vec2 p){
  vec4 tooth=texture2D(pvBed,p*.073);
  vec4 wear=texture2D(pvBed,p*.014);
  float fade=1.-smoothstep(.06,.68,length(fwidth(p)));
  float chips=smoothstep(.58,.774,tooth.g*.38+tooth.r*.18+tooth.b*.2+wear.b*.24);
  float coat=.857 + .48*(wear.b-.5) + .26*(tooth.r-.46) + .13*(tooth.g-.5);
  float bare=clamp(chips*.98 + wear.a*.57 + smoothstep(.54,.85,wear.b)*.38,0.,.98);
  return mix(base*.875,mix(base*coat,vec3(.121,.113,.109)*(.6+tooth.r),bare),fade);
}
`;

export function wearPaint(shader) {
  shader.uniforms.pvBed = { value: pavingGrain() };
  shader.fragmentShader =
    pavingGLSL +
    shader.fragmentShader.replace(
      "#include <color_fragment>",
      `
      #include <color_fragment>
      vec3 paintPoint = cameraPosition - vViewPosition * mat3(viewMatrix);
      if(paintPoint.y>.012 && paintPoint.y<.04){
        diffuseColor.rgb=pvPaint(diffuseColor.rgb,paintPoint.xz);
        // Colored bus and bicycle paint wears in larger cloudy patches.
        if(paintPoint.y<.019){
          vec4 film=texture2D(pvBed,paintPoint.xz*.008);
          float fade=smoothstep(.51,.89,film.b+.21*(film.r-.47));
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.139,.132,.128),.46*fade);
          diffuseColor.rgb*=1.+.33*(film.b-.5)-.23*film.a;
        }
      }else if(paintPoint.y>.32 && paintPoint.y<.33){
        vec2 p=paintPoint.xz;
        float s=dot(p,vec2(.653,.757))/6.5;
        float joint=1.-smoothstep(.002,.01+min(.03,.48*fwidth(s)),abs(fract(s)-.5));
        float tone=pvHash(vec2(floor(s),35.));
        vec4 stone=texture2D(pvBed,p*.135);
        diffuseColor.rgb*=.94+.11*(tone-.5)+.49*(stone.r-.47)+.25*(stone.b-.5)-.47*joint;
      }
    `,
    );
}
