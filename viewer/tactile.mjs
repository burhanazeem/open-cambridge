// One two-foot casting repeats twice across each illustrated opening.
// RG-2 dimensions are in inches. Mipmapped relief avoids hundreds of tiny
// meshes per plate and follows the same terrain cuts as the sidewalk.
import * as T from "three";
import panels from "../walk/tactile.json" with { type: "json" };

let iron;
function castIron() {
  if (iron) return iron;
  const n = 256;
  const rgb = new Uint8Array(4 * n * n), normal = new Uint8Array(rgb.length);
  const smooth = T.MathUtils.smoothstep;
  let seed = 43;
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const x = (i + .5) * 24 / n - 12, y = (j + .5) * 24 / n - 12;
      const dx = x - (Math.floor(x / 2.35) + .5) * 2.35;
      const dy = y - (Math.floor(y / 2.35) + .5) * 2.35;
      const r = Math.hypot(dx, dy), edge = 12 - Math.max(Math.abs(x), Math.abs(y));
      const crown = 1 - smooth(r, .19, .33);
      const wall = smooth(r, .19, .26) * (1 - smooth(r, .41, .48));
      const toe = smooth(r, .33, .47) * (1 - smooth(r, .47, .61));
      // Rolled edge and a dark joint between castings. A 0.2 inch rise
      // blends into the worn flat top over about 0.21 inches of run.
      const roll = smooth(edge, .08, .17) * (1 - smooth(edge, .17, .26));
      const slope = .95 * wall / Math.max(r, .01);
      const nx = dx * slope + (Math.abs(x) > Math.abs(y) ? Math.sign(x) * roll : 0);
      const ny = dy * slope + (Math.abs(y) > Math.abs(x) ? Math.sign(y) * roll : 0);
      const scale = 127 / Math.hypot(nx, ny, 1);
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const grit = (seed >>> 24) / 255 - .5;
      const stain = Math.sin(.62 * x + Math.cos(y)) * Math.cos(.73 * y);
      const light = (.43 + .57 * smooth(edge, .08, .19)) *
        (1 + .24 * grit + .09 * stain + .12 * roll - .32 * toe);
      const k = 4 * (i + j * n);
      rgb[k] = (131 + 22 * crown) * light;
      rgb[k + 1] = (82 + 48 * crown) * light;
      rgb[k + 2] = (58 + 56 * crown) * light;
      normal[k] = 128 + nx * scale;
      normal[k + 1] = 128 + ny * scale;
      normal[k + 2] = 128 + scale;
      rgb[k + 3] = normal[k + 3] = 255;
    }
  }
  function texture(bytes) {
    const map = new T.DataTexture(bytes, n, n);
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.magFilter = T.LinearFilter;
    map.minFilter = T.LinearMipmapLinearFilter;
    map.generateMipmaps = true;
    map.anisotropy = 4;
    map.needsUpdate = true;
    return map;
  }
  const map = texture(rgb);
  map.colorSpace = T.SRGBColorSpace;
  iron = new T.MeshStandardMaterial({
    map, normalMap: texture(normal), vertexColors: true, roughness: .68, metalness: .16,
  });
  iron.userData.shared = true;
  return iron;
}

export function drawTactile(group, x, y) {
  const pos = [], uv = [], color = [], indices = [];
  for (const [id, east, north, bearing] of panels) {
    const a = east / 10, b = north / 10;
    if ((a - x) ** 2 + (b - y) ** 2 > 430 ** 2) continue;
    const u = Math.cos(bearing / 1000), v = Math.sin(bearing / 1000);
    const weather = .76 + (id % 11) * .025;
    const i = pos.length / 3;
    for (const [s, t] of [[-2, -1], [2, -1], [2, 1], [-2, 1]]) {
      pos.push(a + s*u - t*v, .407, -(b + s*v + t*u));
      uv.push(1 + s/2, .5 + t/2);
      color.push(weather, weather, weather);
    }
    indices.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  if (!indices.length) return;
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setAttribute("color", new T.Float32BufferAttribute(color, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  const mesh = new T.Mesh(g, castIron());
  mesh.name = "Illustrative cast iron warning panels";
  mesh.receiveShadow = true;
  group.add(mesh);
}
