// Cambridge's shared path, pedestrian track and sidewalks. Measurements,
// illustration choices and source dates are in walk/memorial-paths.md.
import * as T from "three";
import { lawnShader } from "./memorial-lawn.mjs";
import { pavingGLSL, pavingGrain } from "./paving-grain.mjs";
import { slabAxis, stoneGLSL } from "./paving-stone.mjs";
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
    shader.uniforms.pvBed = { value: pavingGrain() };
    shader.uniforms.pathNoise = { value: grain };
    shader.vertexShader =
      "varying vec4 pathInfo;\n" +
      shader.vertexShader
        .replace("#include <begin_vertex>", "#include <begin_vertex>\npathInfo=vec4(position.xz,uv);")
        .replace(
          "#include <project_vertex>",
          `
        #include <project_vertex>
        // Bias only the gravel by a few depth units over the source layer.
        if (uv.x == 2.) gl_Position.z -= .00000048 * gl_Position.w;
      `,
        );
    shader.fragmentShader =
      pavingGLSL +
      stoneGLSL +
      lawnShader(shader) +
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
      vec4 stone=texture2D(pvBed,p*.092);
      vec4 bed=texture2D(pvBed,p*.0176);
      float pixel=length(fwidth(p));
      if(side<1.5){
        // Ground-in grit and twin subdued, polished lines on the two-way
        // path. The older western material has a wider eroded shoulder.
        float old=smoothstep(17390.,17510.,d);
        float margin=side+.11*(bed.b-.5)+.04*grain.y;
        float dust=smoothstep(.79-old*.14,1.025,margin);
        float abrasion=smoothstep(.93-old*.02,.99,margin+.067*(stone.g-.5));
        float track=1.-smoothstep(.0,.217,abs(side-.44-.034*fade.r));
        float finishTone=1.+.84*(stone.r-.47)+.18*grain.r+.31*(bed.b-.5)+.39*fade.r;
        vec3 tar=diffuseColor.rgb*finishTone*(1.-track*(.058+.073*bed.b));
        float mend=smoothstep(.25,.76,bed.a+grain.y*.1);
        tar*=1.-mend*(.27+.36*old)*nearDetail;
        tar+=dust*vec3(.041,.027,.014)*(.71+old);
        vec3 sand=vec3(.27,.175,.092)*(.66+.55*stone.r+.48*pebbles.b);
        tar=mix(tar,sand,abrasion*(.42+.31*old));
        diffuseColor.rgb=pvDebris(tar,p,dust,pixel);
        // Hairline fissures and worn edges along the older western pavement.
        if(old>.01){
          float seamStrength=texture2D(pathNoise,vec2((floor(d*.057)+.5)/512.,.23)).x;
          float slip=d*.057+pathInfo.z*(seamStrength-.44)*.18+fade.b*.036+pebbles.y*.006;
          float aa=.001+min(.012,.35*fwidth(slip));
          float crack=1.-smoothstep(.0005,aa,abs(fract(slip)-.5));
          diffuseColor.rgb*=1.-crack*old*nearDetail*.55*smoothstep(.64,.8,seamStrength);
        }
      }else if(side<2.5){
        // Compacted gravel, with tufts showing through the worn outer inches.
        float fringe=.17+.18*pebbles.g+.11*grain.g+.29*fade.r+.21*(bed.b-.5);
        vec3 blades=turf(p,vec3(.17,.24,.09));
        float wear=1.-smoothstep(fringe,fringe+.53,d);
        vec3 sand=diffuseColor.rgb*vec3(.86,.84,.81);
        sand*=1.+grain.r*.43+pebbles.b*.53+fade.r*.42+.89*(stone.r-.48)+.32*(bed.b-.5);
        vec3 dirt=mix(vec3(.11,.085,.039),sand,.28+.43*stone.g);
        vec3 worn=pvDebris(mix(sand,dirt,wear),p,wear,pixel);
        diffuseColor.rgb=mix(blades,worn,smoothstep(fringe-.08,fringe+.11,d));
      }else if(side<3.5){
        float c=cos(d),s=sin(d);
        diffuseColor.rgb=pvConcrete(p,mat2(c,-s,s,c)*vec2(p.x,-p.y)/5.);
      }else if(side>4.5){
        float edge=side-5.;
        float wear=.48+pebbles.g*.12+fade.r*.84+grain.g*.16;
        if(edge>wear)discard;
        diffuseColor.rgb*=1.+grain.r*.85+pebbles.b*.34+fade.b*.4;
        diffuseColor.rgb*=1.-.42*smoothstep(wear-.08,wear,edge);
      }else if(diffuseColor.r>.72){
        // White and yellow markings. The same batch carries the darker
        // shoulder, railing and parapet, which keep their own finishes.
        diffuseColor.rgb=pvPaint(diffuseColor.rgb,p);
      }else{
        vec2 face=vec2(d,(vViewPosition*mat3(viewMatrix)).y-cameraPosition.y);
        float patina=texture2D(pvBed,face*.071).r;
        diffuseColor.rgb*=1.+.36*(patina-.47)+.16*pebbles.b;
      }
      `,
      );
  };
  return material;
}

// Each gravel polygon was clipped to cells for streaming. Ignore the
// coincident cut edges so no grass appears across a continuing path.
function gravelBoundary() {
  const all = new Map(),
    groups = new Map();
  for (const [concrete, holes, points] of paths.paving) {
    if (concrete) continue;
    const ring = [];
    const stops = [0, ...holes, points.length / 3];
    for (let k = 1; k < stops.length; k++) {
      for (let i = stops[k - 1]; i < stops[k]; i++) {
        const j = i + 1 < stops[k] ? i + 1 : stops[k - 1];
        const a = points[3 * i],
          b = points[3 * i + 1],
          x = points[3 * j],
          y = points[3 * j + 1];
        const key = a < x || (a === x && b < y) ? [a, b, x, y].join() : [x, y, a, b].join();
        const edge = { a, b, dx: x - a, dy: y - b, key };
        all.set(key, (all.get(key) || 0) + 1);
        ring.push(edge);
      }
    }
    groups.set(points, ring);
  }
  for (const [points, edges] of groups)
    groups.set(
      points,
      edges.filter((e) => all.get(e.key) === 1),
    );
  return groups;
}

// Earcut vertices all lie on the boundary. Sample inside each triangle
// too, so the shader can interpolate distance to a bank without a mask
// texture. Outlines and holes retain the paving source values.
function gravel(batch, points, holes, edges, vertex, height) {
  const indices = new Map();
  function at(x, y) {
    const key = x + "/" + y;
    if (indices.has(key)) return indices.get(key);
    let nearest = 32 * 32;
    for (const { a, b, dx, dy } of edges) {
      const u = x - a,
        v = y - b;
      const t = Math.max(0, Math.min(1, (u * dx + v * dy) / (dx * dx + dy * dy || 1)));
      nearest = Math.min(nearest, (u - t * dx) ** 2 + (v - t * dy) ** 2);
    }
    const id = batch.p.length / 3;
    vertex(batch, [x / 10, y / 10, height], 0xc3ac87, 2, Math.sqrt(nearest) / 10);
    indices.set(key, id);
    return id;
  }
  const tri = earcut(points, holes, 3);
  for (let i = 0; i < tri.length; i += 3) {
    const a = tri[i] * 3,
      b = tri[i + 1] * 3,
      c = tri[i + 2] * 3;
    const center = at(
      (points[a] + points[b] + points[c]) / 3,
      (points[a + 1] + points[b + 1] + points[c + 1]) / 3,
    );
    for (const [u, v] of [
      [a, b],
      [b, c],
      [c, a],
    ]) {
      const mid = at((points[u] + points[v]) / 2, (points[u + 1] + points[v + 1]) / 2);
      batch.ix.push(at(points[u], points[u + 1]), mid, center, mid, at(points[v], points[v + 1]), center);
    }
  }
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
  const edges = gravelBoundary();
  for (const [concrete, holes, points] of paths.paving) {
    const batch = cell(points[0] / 10, points[1] / 10);
    if (!concrete) {
      // Match the GIS paving height to avoid a second edge at grazing angles.
      gravel(batch, points, holes, edges.get(points), vertex, flat ? 0.365 : 0.32);
      continue;
    }
    const first = batch.p.length / 3;
    const outer = points.slice(0, holes.length ? holes[0] * 3 : points.length);
    const [u, v] = slabAxis(outer.filter((_, i) => i % 3 !== 2));
    const angle = Math.atan2(v, u);
    for (let i = 0; i < points.length; i += 3) {
      vertex(batch, [points[i] / 10, points[i + 1] / 10, 0.447], 0xd0c6b3, 3, angle);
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
