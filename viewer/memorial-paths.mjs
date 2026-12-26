// Cambridge's shared path, pedestrian track and sidewalks. Measurements,
// illustration choices and source dates are in walk/memorial-paths.md.
import * as T from "three";
import earcut from "earcut";
import paths from "../walk/memorial-paths.json" with { type: "json" };
import { noise } from "./memorial-sky.mjs";
import { clipFlatDecks } from "./memorial-waterfront.mjs";

export const bikePath = paths.bikePath;
export const walkExclusions = paths.walkExclusions;
const { widths } = paths;

function surface(grain) {
  const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.pathNoise = { value: grain };
    shader.vertexShader =
      "varying vec4 pathInfo;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\npathInfo=vec4(position.xz,uv);",
      );
    shader.fragmentShader =
      "uniform sampler2D pathNoise; varying vec4 pathInfo;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `
      #include <color_fragment>
      vec2 p=pathInfo.xy;
      float side=abs(pathInfo.z);
      float d=pathInfo.w;
      float nearDetail=1.-smoothstep(85.,320.,length(vViewPosition));
      vec3 grain=texture2D(pathNoise,p*.054).rgb-.5;
      vec3 pebbles=texture2D(pathNoise,p*.006).rgb-.5;
      vec3 fade=texture2D(pathNoise,p*.00023).rgb-.5;
      if(side<1.5){
        // An irregular shoulder on the older, narrower path.
        float old=smoothstep(17390.,17510.,d);
        float worn=smoothstep(.7,1.,side+pebbles.x*.12+grain.y*.05);
        diffuseColor.rgb+=worn*vec3(.07,.051,.026)*(.35+old);
        diffuseColor.rgb*=1.+grain.r*.68+pebbles.r*.21+fade.r*.28;
        // Hairline fissures and worn edges along the older western pavement.
        if(old>.01){
          float seamStrength=texture2D(pathNoise,vec2((floor(d*.057)+.5)/512.,.23)).x;
          float slip=d*.057+pathInfo.z*(seamStrength-.44)*.18+fade.b*.036+pebbles.y*.006;
          float aa=.001+min(.012,.35*fwidth(slip));
          float crack=1.-smoothstep(.0005,aa,abs(fract(slip)-.5));
          diffuseColor.rgb*=1.-crack*old*nearDetail*.55*smoothstep(.64,.8,seamStrength);
        }
      }else if(side<2.5){
        diffuseColor.rgb*=1.+grain.r*.55+pebbles.b*.23+fade.r*.26;
      }else if(side<3.5){
        float joint=abs(fract(d*.2)-.5);
        float seam=1.-smoothstep(.003,.011+min(.025,fwidth(d)*.04),joint);
        diffuseColor.rgb*=1.+grain.g*.21+pebbles.b*.10+fade.g*.12-seam*.32*nearDetail;
      }else if(side>4.5){
        float edge=side-5.;
        float wear=.48+pebbles.g*.12+fade.r*.84+grain.g*.16;
        if(edge>wear)discard;
        diffuseColor.rgb*=1.+grain.r*.85+pebbles.b*.34+fade.b*.4;
        diffuseColor.rgb*=1.-.42*smoothstep(wear-.08,wear,edge);
      }else{
        diffuseColor.rgb*=1.+grain.g*.22+pebbles.b*.13+fade.g*.2;
      }
      `,
      );
  };
  return material;
}

export function addPaths(scene, route, grain = noise(), flat = false) {
  if (!route?.length) return;
  const layer = new T.Group();
  layer.name = "Dr. Paul Dudley White Path and Cambridge walks";
  const material = surface(grain),
    cells = new Map(),
    color = new T.Color();
  function cell(x, y) {
    const id = Math.floor(x / 600) + "," + Math.floor(y / 600);
    if (!cells.has(id)) cells.set(id, { p: [], c: [], uv: [], ix: [] });
    return cells.get(id);
  }
  function vertex(batch, [x, y, h], tint, u, d) {
    batch.p.push(x, h, -y);
    color.setHex(tint);
    batch.c.push(color.r, color.g, color.b);
    batch.uv.push(u, d);
  }
  for (const [concrete, holes, points] of paths.paving) {
    const batch = cell(points[0] / 10, points[1] / 10);
    const first = batch.p.length / 3;
    for (let i = 0; i < points.length; i += 3) {
      vertex(
        batch,
        [points[i] / 10, points[i + 1] / 10, concrete ? 0.447 : 0.423],
        concrete ? 0xd0c6b3 : 0xc3ac87,
        concrete ? 3 : 2,
        points[i + 2] / 10,
      );
    }
    for (const idx of earcut(points, holes, 3)) batch.ix.push(first + idx);
  }
  // Preserve the survey stripes where the path crosses a side street.
  for (const [yellow, xy] of paths.paint) {
    const batch = cell(xy[0] / 100, xy[1] / 100),
      start = batch.p.length / 3;
    for (let j = 0; j < xy.length; j += 2) {
      vertex(batch, [xy[j] / 100, xy[j + 1] / 100, 0.53], yellow ? 0xf9bc3c : 0xf0ebd7, 4, 0);
    }
    for (const i of earcut(xy)) batch.ix.push(start + i);
  }
  // Walk uses flat bridges. Keep its adjoining sidewalks. In the race
  // those same sidewalks rise with the individually drawn bridge decks.
  if (!flat) for (const batch of cells.values()) clipFlatDecks({ ...batch, kind: 0 });
  // The waterfront side is positive. Average the tangent at each station
  // so every pair of five-foot sections shares an edge, also across cells.
  // Continue the deck behind the starting gate so the following camera
  // starts over pavement. The extension is outside the playable route.
  const first = bikePath[0],
    second = bikePath[1];
  const runIn = 10;
  const samples = Array.from({ length: runIn }, (_, i) =>
    first.map((v, j) => v + (i - runIn) * (second[j] - v)),
  ).concat(bikePath);
  let d = -runIn * Math.hypot(second[0] - first[0], second[1] - first[1]),
    prev;
  const last = samples.length - 1;
  for (let i = 0; i <= last; i++) {
    const [x, y, h] = samples[i],
      r = widths[Math.max(0, i - runIn)] / 2;
    const p = samples[Math.max(0, i - 1)],
      q = samples[Math.min(last, i + 1)];
    const angle = Math.atan2(q[1] - p[1], q[0] - p[0]);
    const at = (s, z) => [x - Math.sin(angle) * s, y + Math.cos(angle) * s, z];
    if (i) {
      const batch = cell(x, y),
        from = d;
      d += Math.hypot(x - p[0], y - p[1]);
      function strip(a, b, c, e, tint, left = 4, right = 4) {
        const start = batch.p.length / 3;
        vertex(batch, a, tint, left, from);
        vertex(batch, b, tint, right, from);
        vertex(batch, c, tint, right, d);
        vertex(batch, e, tint, left, d);
        batch.ix.push(start, start + 1, start + 2, start, start + 2, start + 3);
      }
      strip(
        prev.at(-prev.r, h),
        prev.at(prev.r, h),
        at(r, h),
        at(-r, h),
        d > 17500 ? 0x85837f : 0x66696b,
        -1,
        1,
      );
      for (const sign of [-1, 1]) {
        const j = sign * prev.r,
          k = sign * r;
        if (d > 17500 && d < 21100) {
          // Low, worn margin on both edges. It sits beneath crossing paths.
          const rim = sign > 0 ? 3.45 : 2.3;
          strip(
            prev.at(j, 0.359),
            prev.at(j + sign * rim, 0.359),
            at(k + sign * rim, 0.359),
            at(k, 0.359),
            0xab9270,
            5,
            6,
          );
        }
        strip(prev.at(j, h), prev.at(j + sign * 0.19, 0.28), at(k + sign * 0.19, 0.28), at(k, h), 0x756d60);
      }
      if (d < 1240) {
        // Low parapet and railing at Broad Canal, where planimetric
        // water continues under the road and the adjoining deck.
        const edge = 6.4;
        strip(prev.at(prev.r, 0.454), prev.at(edge, 0.454), at(edge, 0.454), at(r, 0.454), 0xb5ab9c);
        strip(prev.at(edge, 0.454), prev.at(edge, -5), at(edge, -5), at(edge, 0.454), 0x8a8277);
        for (const [z, thick] of [
          [0.46, 0.47],
          [1.25, 0.12],
          [3.73, 0.15],
          [4.02, 0.18],
        ]) {
          const paint = z < 1 ? 0xbcb09e : 0x23473f;
          strip(
            prev.at(edge - 0.64, z),
            prev.at(edge - 0.64, z + thick),
            at(edge - 0.64, z + thick),
            at(edge - 0.64, z),
            paint,
          );
          strip(
            prev.at(edge - 0.64, z + thick),
            prev.at(edge, z + thick),
            at(edge, z + thick),
            at(edge - 0.64, z + thick),
            paint,
          );
        }
        const lerp = (a, b, t) => a.map((v, j) => v + (b[j] - v) * t);
        for (let j = 0; j < 6; j++) {
          const z0 = j ? 1.25 : 0.84,
            z1 = j ? 3.76 : 4.08;
          const post = (z, u) => lerp(prev.at(edge - 0.57, z), at(edge - 0.57, z), u);
          const a = j / 6,
            b = a + (j ? 0.015 : 0.055);
          strip(post(z0, a), post(z0, b), post(z1, b), post(z1, a), 0x28554e);
        }
      }
    }
    prev = { at, r };
  }
  for (const { p, c, uv, ix } of cells.values()) {
    if (!ix.length) continue;
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(c, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    g.setIndex(ix);
    g.computeVertexNormals();
    const mesh = new T.Mesh(g, material);
    mesh.receiveShadow = true;
    mesh.matrixAutoUpdate = false;
    mesh.name = "Charles River paths";
    layer.add(mesh);
  }
  scene.add(layer);
  return layer;
}
