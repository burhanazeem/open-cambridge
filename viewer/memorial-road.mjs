import { clipFlatDecks } from "./memorial-waterfront.mjs";
import * as T from "three";
import earcut from "earcut";
import data from "../walk/memorial-ground.json" with { type: "json" };
import { sample } from "./memorial-course.mjs";

// Ground material sampled in world feet. Re-use the noise tile across
// scales so paint, grass, stone and asphalt only cost one draw per cell.
function groundMaterial(grain) {
  const mat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.memGrain = { value: grain };
    shader.vertexShader =
      "varying vec3 memWorld; varying vec2 memType;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n memWorld=position.xyz; memType=uv;",
      );
    shader.fragmentShader =
      "uniform sampler2D memGrain; varying vec3 memWorld; varying vec2 memType;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `
      #include <color_fragment>
      vec2 p=memWorld.xz;
      float distanceFt=length(vViewPosition);
      float fade=1.-smoothstep(70.,330.,distanceFt);
      vec3 grit=texture2D(memGrain,p*.066).rgb-.5;
      vec3 middle=texture2D(memGrain,p*.0028).grb-.5;
      vec3 broad=texture2D(memGrain,p*.000095).rgb-.5;
      float kind=memType.x;
      if(kind<.5){
        float grain=grit.r*.64+middle.r*.16+broad.r*.16;
        vec2 square=mat2(.912,.41,-.41,.912)*p;
        vec2 v=square/vec2(22.,9.);
        vec2 id=floor(v);
        float repair=texture2D(memGrain,(id+.5)/512.).b;
        vec2 rect=abs(fract(v)-.5);
        float rim=max(rect.x-.26,rect.y-.337)+.036*middle.x;
        float aa=min(.05,.004+length(fwidth(p))*.045);
        float tar=smoothstep(.915,1.,repair)*(1.-smoothstep(-aa,aa,rim))*fade;
        grain-=tar*(.255+.37*(1.-smoothstep(.003,.022+aa,abs(rim))));
        diffuseColor.rgb*=1.+grain;
      }else if(kind<1.5){
        diffuseColor.rgb*=1.+.65*grit.g+.33*middle.g+.51*broad.g;
        diffuseColor.r*=1.+.28*broad.r;
      }else if(kind<2.5){
        vec2 uv=(mat2(.91,.415,-.415,.91)*p)/5.;
        vec2 f=abs(fract(uv)-.5);
        float seam=smoothstep(.485-min(.06,length(fwidth(uv))*.34),.5,max(f.x,f.y));
        diffuseColor.rgb*=1.+.17*grit.b+.1*middle.b+.12*broad.b-fade*.24*seam;
      }else if(kind>4.5){
        // Warm fine aggregate, including the pedestrian strip along the river.
        diffuseColor.rgb*=1.+.51*grit.b+.23*middle.b+.28*broad.r;
      }else if(kind>3.5){
        vec2 stone=vec2(dot(p,vec2(.91,-.415))*.21,memWorld.y*.53);
        stone.x+=.5*mod(floor(stone.y),2.);
        vec2 edge=abs(fract(stone)-.5);
        float joint=smoothstep(.463,.50,max(edge.x,edge.y));
        float stoneTone=texture2D(memGrain,(floor(stone)+.5)/512.).g-.5;
        diffuseColor.rgb*=1.+.14*stoneTone+.11*middle.r+.24*grit.g-joint*.32*fade;
      }else{
        diffuseColor.rgb*=1.+.30*grit.r+.1*middle.b+.11*broad.r;
      }
    `,
      );
  };
  return mat;
}

export function addRoad(scene, grain, water) {
  const surface = groundMaterial(grain);
  const blocks = new Map(),
    palette = new Map();
  let batch;
  function cell(x, y, kind = 0) {
    const key = Math.floor(x / 800) + "," + Math.floor(y / 800) + "," + kind;
    if (!blocks.has(key)) blocks.set(key, { p: [], c: [], uv: [], ix: [], kind });
    batch = blocks.get(key);
  }
  function vert(a, c, k) {
    if (!palette.has(c)) palette.set(c, new T.Color(c));
    const rgb = palette.get(c);
    batch.p.push(a[0], a[2], -a[1]);
    batch.c.push(rgb.r, rgb.g, rgb.b);
    batch.uv.push(k, 0);
  }
  function quad(a, b, c, d, color, k = 3) {
    const j = batch.p.length / 3;
    for (const p of [a, b, c, d]) vert(p, color, k);
    batch.ix.push(j, j + 1, j + 2, j, j + 2, j + 3);
  }
  function area(key, h, color, k, layer = 0) {
    for (const poly of data[key]) {
      const xy = poly.flat(),
        holes = [];
      let n = 0;
      for (const r of poly) {
        if (n) holes.push(n);
        n += r.length / 2;
      }
      cell(xy[0] * 0.1, xy[1] * 0.1, layer);
      const base = batch.p.length / 3;
      for (let i = 0; i < xy.length; i += 2) vert([xy[i] * 0.1, xy[i + 1] * 0.1, h], color, k);
      for (const i of earcut(xy, holes, 2)) batch.ix.push(i + base);
    }
  }
  area("land", -0.26, 0x859158, 1);
  area("water", -4.5, 0xffffff, 3, 1);
  area("lawns", 0.24, 0x809650, 1);
  area("roads", 0, 0x626369, 0);
  area("drives", 0.285, 0x75726e, 0);
  area("parking", 0.3, 0x737374, 0);
  area("footpaths", 0.32, 0xbca784, 5);
  area("walks", 0.37, 0xd2c8b5, 2);
  area("islands", 0.39, 0xbeb7a2, 2);
  area("markings", 0.043, 0xf0ebd7, 3);
  area("yellow", 0.048, 0xfdbb42, 3);
  function edge(lines, bank) {
    for (const l of lines) {
      let prev;
      for (let j = 0; j < l.length; j += 2) {
        const m = Math.max(j - 2, 0),
          n = Math.min(l.length - 2, j + 2);
        const a = Math.atan2(l[n] - l[m], l[n + 1] - l[m + 1]);
        const x = l[j] * 0.1,
          y = l[j + 1] * 0.1;
        const at = (s, h) => [x + Math.cos(a) * s, y - Math.sin(a) * s, h];
        const curr = bank
          ? [at(-0.5, -6), at(-0.5, 0.3), at(0.5, 0.3), at(0.5, -6)]
          : [
              at(-0.32, -0.29),
              at(-0.32, 0.34),
              at(-0.25, 0.45),
              at(0.25, 0.45),
              at(0.32, 0.34),
              at(0.32, -0.29),
            ];
        if (prev) {
          cell(x, y);
          for (let i = 1; i < curr.length; i++)
            quad(
              prev[i - 1],
              prev[i],
              curr[i],
              curr[i - 1],
              bank ? 0x807566 : [0, 0x807971, 0xc5bdb2, 0xd4c9b7, 0xbab6a2, 0x807971][i],
            );
        }
        prev = curr;
      }
    }
  }
  edge(data.curbs, false);
  edge(data.bank, true);
  const at = (s, x, h) => [s.x + s.v * x, s.y - s.u * x, s.h + h];
  function ribbon(a, b, step, section, layer = 0) {
    for (let d = a; d < b; d += step) {
      const u = sample(d),
        v = sample(Math.min(d + step, b));
      cell(u.x, u.y, layer);
      section(
        (x, h, y, k, c, type) => quad(at(u, x, h), at(u, y, k), at(v, y, k), at(v, x, h), c, type),
        d,
        u,
        v,
      );
    }
  }
  // Grade separation. Retaining walls and parapets are illustrative.
  for (const [a, b, l, r, tunnel] of [
    [260, 1200, -14, 14, false],
    [3805, 4895, -11.5, 11.5, true],
    [8960, 10330, -12, 12, false],
  ]) {
    ribbon(
      a,
      b,
      5,
      (strip, d, u, v) => {
        strip(r, 0.068, l, 0.068, 0x626369, 0);
        if (tunnel) {
          for (const edge of [l, r]) {
            const outer = edge + Math.sign(edge) * 2;
            quad(at(u, edge, 0.065), at(u, outer, 0.065), at(v, outer, 0.065), at(v, edge, 0.065), 0x494844);
          }
        }
        strip(l + 1, 0.099, l + 1.38, 0.099, 0xffc656);
        strip(r - 1, 0.099, r - 1.38, 0.099, 0xedeadc);
        if (d % 40 < 10) strip(-0.18, 0.1, 0.18, 0.1, 0xedeadc);
        for (const side of [-1, 1]) {
          const x = side === -1 ? l : r;
          if (tunnel) {
            const top = 1.6;
            quad(at(u, x, 0), at(v, x, 0), at(v, x, top - v.h), at(u, x, top - u.h), 0xa59987, 4);
            quad(
              at(u, x, top - u.h),
              at(v, x, top - v.h),
              at(v, x + side * 1.6, top - v.h),
              at(u, x + side * 1.6, top - u.h),
              0xb9b1a1,
            );
            quad(
              at(u, x, top - u.h - 0.46),
              at(u, x, top - u.h),
              at(v, x, top - v.h),
              at(v, x, top - v.h - 0.46),
              0xcabc9d,
            );
            strip(x, 0.35, x - side * 0.7, 0.35, 0xd2c7b3);
            strip(x - side * 0.7, 0.35, x - side * 0.7, 0, 0x8b847c);
            if (d % 25 === 0) strip(x - side * 0.1, 0.45, x - side * 0.1, 1.1, 0xf7bd54);
          } else {
            strip(x, -2, x, 2.3, 0xa59c8e);
            strip(x, 2.3, x - side * 0.4, 2.3, 0xd6cebd);
            strip(x - side * 0.4, 2.3, x - side * 0.4, 0.1, 0xa19f92);
            strip(x, 2.95, x, 3.2, 0x465556);
            if (d % 10 === 0)
              quad(
                at(u, x, 2),
                at(u, x, 3.15),
                at(u, x - side * 0.37, 3.15),
                at(u, x - side * 0.37, 2),
                0x4c565a,
              );
          }
        }
      },
      2,
    );
    if (!tunnel) ribbon(a, b, 10, (strip, d, u) => strip(l, -2, r, -2, 0x545356), 2);
  }
  // Cross decks above the lower lanes. The adjoining surface streets come
  // from the planimetric layer. Recessed fascia, beams, posts and coping
  // give the bridge depth from a driver's eye.
  for (const [d, w, low] of [
    [160, 112, 15],
    [4344, 105, 10.6],
  ]) {
    const s = sample(d),
      y = s.h + low;
    cell(s.x, s.y, 2);
    function box(x, l, h, dx, dl, dh, c) {
      const p = (i, j, k) => [
        s.x + s.v * (x + dx * i) + s.u * (l + dl * j),
        s.y - s.u * (x + dx * i) + s.v * (l + dl * j),
        y + h + dh * k,
      ];
      for (const i of [0, 1]) {
        quad(p(i, 0, 0), p(i, 0, 1), p(i, 1, 1), p(i, 1, 0), c);
        quad(p(0, i, 0), p(1, i, 0), p(1, i, 1), p(0, i, 1), c);
        quad(p(0, 0, i), p(0, 1, i), p(1, 1, i), p(1, 0, i), c);
      }
    }
    if (d === 160) {
      // Carry the Longfellow approach over the shared path and out across
      // the water. Span lengths and the rise are illustrative. The near
      // abutment sits outside the path and the railing at local x = -145.
      for (const x of [-176, -106]) {
        box(x - 3, -w / 2, -21, 6, w, 22, 0x8c857a);
        box(x - 4, -w / 2 - 1, -1.5, 8, w + 2, 2.6, 0xb7aea0);
        box(x - 4, -w / 2 - 1, -17, 8, w + 2, 3, 0x736c62);
      }
      for (let n = 0; n < 10; n++) {
        const x = -180 - n * 165,
          rise = Math.min(n * 3, 19);
        const start = Math.min((n + 1) * 3, 19);
        box(x - 9, -w / 2 - 3, -22, 18, w + 6, 21 + rise, 0x847c71);
        box(x - 11, -w / 2 - 4, -7 + rise, 22, w + 8, 2.5, 0xc2b5a3);
        const at = (u, l, z) => [
          s.x + s.v * (x - 165 * u) + s.u * l,
          s.y - s.u * (x - 165 * u) + s.v * l,
          y + rise + (start - rise) * u + z,
        ];
        for (let j = 0; j < 16; j++) {
          const a = j / 16,
            b = (j + 1) / 16;
          const arch = (u) => 0.9 - 9.5 * (2 * u - 1) ** 2;
          quad(at(a, -w / 2, 2), at(a, w / 2, 2), at(b, w / 2, 2), at(b, -w / 2, 2), 0x57524e);
          for (const sign of [-1, 1]) {
            const z = (sign * w) / 2;
            const fascia = (h1, h2, c) =>
              quad(at(a, z, h1(a)), at(a, z, h2(a)), at(b, z, h2(b)), at(b, z, h1(b)), c);
            fascia(arch, (u) => arch(u) + 2.2, 0x3e514e);
            fascia(
              () => 2,
              () => 4.3,
              0x59625c,
            );
            fascia(
              () => 4.3,
              () => 4.9,
              0xbbb09f,
            );
            fascia(
              () => 4.9,
              () => 7.3,
              0x535d5b,
            );
            fascia(
              () => 7.3,
              () => 7.7,
              0xc0b9a9,
            );
            box(x - 165 * a, z - 0.5, rise + (start - rise) * a + arch(a), 1.1, 1, 4.8 - arch(a), 0x464f48);
            if (j === 0) {
              box(x - 0.43, z - 0.43, 5 + rise, 0.86, 0.86, 17, 0x293b3a);
              box(x - 1.1, z - 1.1, 22 + rise, 2.2, 2.2, 2.9, 0xffebc0);
              box(x - 1.35, z - 1.35, 24.9 + rise, 2.7, 2.7, 0.8, 0x394439);
            }
          }
        }
      }
    }
    const r = d === 160 ? 18 : 11.7;
    const deckStart = d === 4344 ? -68 : -180;
    box(deckStart, -w / 2, 1, 205 - deckStart, w, 3.3, 0x9d9488);
    for (let j = -w / 2; j <= w / 2; j += 6)
      box(d === 4344 ? -68 : -140, j, 0, d === 4344 ? 218 : 290, 0.55, 1.1, 0x405252);
    // Leave the river path crossing clear under the Harvard Bridge approach.
    const left = d === 4344 ? -68 : -180;
    for (const sign of [-1, 1]) {
      box(sign * r - (sign < 0 ? 5 : 0), -w / 2, -low - 1, 5, w, low + 2, 0x8f8777);
      box(left, (sign * w) / 2 - 0.6, 4, 186 - left, 1.3, 2.6, 0x978c7b);
      box(left, (sign * w) / 2 - 0.8, 6.6, 186 - left, 1.6, 0.46, 0xd1c4ae);
      box(left, (sign * w) / 2 - 0.93, 3.32, 186 - left, 1.8, 0.5, 0xbeb4a0);
      box(left, (sign * w) / 2 - 0.25, 8.1, 186 - left, 0.5, 0.34, 0x38494a);
      for (let i = left + 4; i < 180; i += 8) box(i, (sign * w) / 2 - 0.21, 6.8, 0.35, 0.42, 1.5, 0x435355);
      for (let i = left + 24; i <= 160; i += 32) box(i, (sign * w) / 2 - 1, 4.3, 2, 2, 3.6, 0xb7ab97);
    }
  }
  const structure = surface.clone();
  structure.onBeforeCompile = surface.onBeforeCompile;
  structure.shadowSide = T.DoubleSide;
  for (const b of blocks.values()) {
    clipFlatDecks(b);
    if (!b.ix.length) continue;
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(b.p, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(b.c, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(b.uv, 2));
    g.setIndex(b.ix);
    g.computeVertexNormals();
    const mesh = new T.Mesh(g, [surface, water, structure][b.kind]);
    mesh.castShadow = b.kind === 2;
    mesh.receiveShadow = b.kind !== 1;
    mesh.name = ["Cambridge surfaces", "Charles River", "Parkway structures"][b.kind];
    mesh.matrixAutoUpdate = false;
    scene.add(mesh);
  }
}
