import { riverDaylight } from "./river-daylight.mjs";
import { riverWater } from "./memorial-water.mjs";
import * as T from "three";

// Shared tileable noise for the road and path finishes. The sky and water
// use their own periodic fields so highlights hold up at the horizon.
export function noise(seed = 3214) {
  const N = 512,
    buf = new Uint8Array(N * N * 4);
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  for (let i = 0; i < buf.length; i += 4) {
    buf[i] = rand() * 255;
    buf[i + 1] = rand() * 255;
    buf[i + 2] = rand() * 255;
    buf[i + 3] = 255;
  }
  const map = new T.DataTexture(buf, N, N);
  map.generateMipmaps = true;
  map.magFilter = T.LinearFilter;
  map.minFilter = T.LinearMipMapLinearFilter;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.needsUpdate = true;
  return map;
}
export function addSky(scene, dir) {
  const uniforms = {
    time: { value: 0 },
    mirrored: { value: null },
    mirrorVP: { value: new T.Matrix4() },
    reflection: { value: 0 },
  };
  const daylight = riverDaylight(dir);
  const sky = new T.Mesh(new T.SphereGeometry(2880, 32, 20), daylight.material);
  sky.renderOrder = 500;
  scene.add(sky);
  const water = riverWater(uniforms);
  return { sky, water, uniforms, daylight };
}
