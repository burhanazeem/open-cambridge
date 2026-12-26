import { bridgeFinish, spanDetails } from "./memorial-span.mjs";
import { roadGLSL, driveSections } from "./avenue-asphalt.mjs";
import { pavingGrain } from "./paving-grain.mjs";
import { roadCovers, coverFan, slabAxis, stoneGLSL } from "./paving-stone.mjs";
import { lawnShader } from "./memorial-lawn.mjs";
import { clipFlatDecks } from "./memorial-waterfront.mjs";
import * as T from "three";
import earcut from "earcut";
import data from "../walk/memorial-ground.json" with { type: "json" };
import { sample } from "./memorial-course.mjs";

// Ground material sampled in world feet. Re-use the noise tile across
// scales so paint, grass, stone and asphalt only cost one draw per cell.
function groundMaterial(grain) {
  const mat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  const sections = driveSections(data.drive.filter((_, i) => i % 10 === 0));
  mat.onBeforeRender = (_renderer, _scene, camera) => sections.update(camera.position.x, camera.position.z);
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.apSection = { value: sections.values };
    shader.uniforms.pvBed = { value: pavingGrain() };
    shader.uniforms.memGrain = { value: grain };
    shader.vertexShader =
      "varying vec3 memWorld; varying vec2 memType;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n memWorld=position.xyz; memType=uv;",
      );
    shader.fragmentShader =
      roadGLSL(8) + stoneGLSL + bridgeFinish + lawnShader(shader) +
      "uniform sampler2D memGrain; varying vec3 memWorld; varying vec2 memType;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `
      #include <color_fragment>
      vec2 p=memWorld.xz;
      float distanceFt=length(vViewPosition);
      float fade=1.-smoothstep(70.,330.,distanceFt);
      // Keep the grain off the horizontal projection on vertical faces.
      vec3 nAbs = abs(vNormal*mat3(viewMatrix));
      vec2 face=nAbs.y>.54 ? p : vec2(nAbs.x>nAbs.z ? p.y:p.x,memWorld.y);
      float kind=memType.x;
      if(kind<.5 || (kind>7.5 && kind<8.5)){
        float gloss;
        float edge=kind>7.5 ? memType.y : smoothstep(.855,.995,abs(memType.y));
        vec3 road=apRoad(p,distanceFt,1.,edge,
          1.-abs(dot(normalize(vViewPosition),normalize(vNormal))),gloss);
        road *= 1.-.22*smoothstep(1.,13.,-memWorld.y);
        diffuseColor.rgb = mix(diffuseColor.rgb,road,1.-smoothstep(270.,580.,distanceFt));
      }else if(kind<1.5){
        diffuseColor.rgb = turf(p,diffuseColor.rgb);
      }else if(kind<2.5){
        float c=cos(memType.y),s=sin(memType.y);
        diffuseColor.rgb=pvConcrete(p,mat2(c,-s,s,c)*vec2(p.x,-p.y)/5.);
      }else if(kind>11.5){
        diffuseColor.rgb=spanColor(diffuseColor.rgb,memWorld.xyz,kind,memType.y,nAbs.y>.54);
      }else if(kind>8.5){
        diffuseColor.rgb=pvIron(p,vec2(kind-10.,-memType.y));
      }else if(kind>6.5){
        diffuseColor.rgb=pvPaint(diffuseColor.rgb,p);
      }else if(kind>5.5){
        diffuseColor.rgb=pvGranite(diffuseColor.rgb,p,memType.y,memWorld.y);
      }else if(kind>4.5){
        // Warm, compacted aggregate on the footpaths.
        vec4 grit=texture2D(pvBed,p*.094);
        vec4 cloud=texture2D(pvBed,p*.0054);
        diffuseColor.rgb*=1.+.81*(grit.r-.47)+.36*(grit.b-.5)+.44*(cloud.b-.5);
      }else if(kind>3.5){
        // Underpass retaining walls. Keep the course lines level and the
        // damp shoe parallel to the grade. Sloped sides still meet cleanly.
        vec2 wall=vec2(dot(p,vec2(.91,-.415)),memWorld.y);
        vec4 rock=texture2D(pvBed,wall*.113);
        vec4 stain=texture2D(pvBed,wall*vec2(.025,.004));
        vec2 stone=wall*vec2(.21,.53);
        stone.x+=.5*mod(floor(stone.y),2.);
        vec2 edge=(.5-abs(fract(stone)-.5))*vec2(4.762,1.887);
        float seam=min(edge.x,edge.y)+.041*(rock.g-.5);
        float aa=clamp(length(fwidth(wall))*.4,.003,.173);
        float shadow=1.-smoothstep(.006,.046+aa,seam);
        float lip=smoothstep(.01,.06+aa,seam)*(1.-smoothstep(.061,.113+aa,seam));
        float shoe=1.-smoothstep(.29,2.08,memType.y+.51*(stain.b-.5));
        float drip=smoothstep(.585,.82,stain.b+.148*(rock.b-.5));
        float block=pvHash(floor(stone));
        vec3 courseTone=mix(vec3(.75,.77,.81),vec3(1.16,1.095,1.044),block);
        courseTone*=1.+.38*(rock.r-.47)+.27*(rock.b-.5)+.24*(stain.b-.5);
        courseTone*=1.-.24*drip-.31*shoe+fade*(.12*lip-.58*shadow);
        diffuseColor.rgb*=courseTone*(1.-.33*smoothstep(.68,1.17,memWorld.y));
      }else if(kind>3.14){
        // Seawall courses wrap the surveyed corners. A damp line follows
        // the river with a little soft growth just above the water.
        vec2 w=vec2(memType.y,memWorld.y);
        vec3 stone=spanColor(diffuseColor.rgb,vec3(w,0.),12.,0.,false);
        vec3 lichen=texture2D(pvBed,w*.17).rgb;
        float tide=1.-smoothstep(-4.08,-3.31,w.y+1.21*(lichen.b-.5));
        stone*=mix(vec3(1.),vec3(.53,.86,.68),tide);
        float cap=smoothstep(-.36,-.31,w.y);
        stone*=1.-.26*smoothstep(-.61,-.37,w.y)*(1.-cap);
        diffuseColor.rgb=stone*(1.+cap*.55);
      }else{
        vec3 grit=texture2D(memGrain,face*.066).rgb-.5;
        vec4 courseTone=texture2D(pvBed,face*.011);
        diffuseColor.rgb*=1.+.24*grit.r+.31*(courseTone.b-.5)+.17*(courseTone.r-.47);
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
  function vert(a, c, k, detail = 0) {
    if (!palette.has(c)) palette.set(c, new T.Color(c));
    const rgb = palette.get(c);
    batch.p.push(a[0], a[2], -a[1]);
    batch.c.push(rgb.r, rgb.g, rgb.b);
    batch.uv.push(k, detail);
  }
  function quad(a, b, c, d, color, k = 3, bearing = 0) {
    const j = batch.p.length / 3;
    for (const p of [a, b, c, d]) vert(p, color, k, bearing);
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
      const axis = k === 2 ? slabAxis(poly[0]) : null;
      const angle = axis ? Math.atan2(axis[1], axis[0]) : 0;
      for (let i = 0; i < xy.length; i += 2) vert([xy[i] * 0.1, xy[i + 1] * 0.1, h], color, k, angle);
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
  area("markings", 0.043, 0xf0ebd7, 7);
  area("yellow", 0.048, 0xfdbb42, 7);
  roadCovers((x, y) => {
    cell(x, y);
    coverFan(x, y, (a, b, u, v) => {
      const i = batch.p.length / 3;
      vert([a, b, .012], 0x514841, 10+u, v);
      return i;
    }, batch.ix);
  });

  function edge(lines, bank) {
    for (const l of lines) {
      let prev, length = 0;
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
          const end = length + Math.hypot(l[j]-l[m], l[j+1]-l[m+1])*.1;
          for (let i = 1; i < curr.length; i++) {
            const tint = bank ? 0xa19a8a : [0, 0x807971, 0xc5bdb2, 0xd4c9b7, 0xbab6a2, 0x807971][i];
            quad(prev[i-1], prev[i], curr[i], curr[i-1], tint, bank ? 3.25 : 6);
            const last = batch.uv.length;
            batch.uv[last-7] = batch.uv[last-5] = length;
            batch.uv[last-3] = batch.uv[last-1] = end;
          }
          // A continuous runoff band, hidden beneath the sidewalk and
          // the grass on the uphill side. It stays below every paint layer.
          if (!bank) for (const i of [0, 5]) {
            const point = (row, t) => [
              row[i][0] + (row[i][0]-row[5-i][0])*t,
              row[i][1] + (row[i][1]-row[5-i][1])*t, .007,
            ];
            quad(point(prev, 0), point(prev, 1.65), point(curr, 1.65), point(curr, 0), 0x626369, 8);
            batch.uv[batch.uv.length-7] = batch.uv[batch.uv.length-1] = 1;
          }
          length = end;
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
        // Signed transverse coordinate for runoff on the graded decks.
        const j = batch.uv.length;
        batch.uv[j-7] = batch.uv[j-1] = 1;
        batch.uv[j-5] = batch.uv[j-3] = -1;
        if (tunnel) {
          for (const edge of [l, r]) {
            const outer = edge + Math.sign(edge) * 2;
            quad(at(u, edge, 0.065), at(u, outer, 0.065), at(v, outer, 0.065), at(v, edge, 0.065), 0x494844);
          }
        }
        strip(l + 1, 0.099, l + 1.38, 0.099, 0xffc656, 7);
        strip(r - 1, 0.099, r - 1.38, 0.099, 0xedeadc, 7);
        if (d % 40 < 10) strip(-0.18, 0.1, 0.18, 0.1, 0xedeadc, 7);
        for (const side of [-1, 1]) {
          const x = side === -1 ? l : r;
          if (tunnel) {
            const top = 1.6;
            quad(at(u, x, 0), at(v, x, 0), at(v, x, top - v.h), at(u, x, top - u.h), 0xa59987, 4);
            batch.uv[batch.uv.length-3] = top - v.h;
            batch.uv[batch.uv.length-1] = top - u.h;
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
    const across = Math.atan2(-s.u, s.v), along = Math.atan2(s.v, s.u);
    function box(x, l, h, dx, dl, dh, c, finish = 3) {
      const p = (i, j, k) => [
        s.x + s.v * (x + dx * i) + s.u * (l + dl * j),
        s.y - s.u * (x + dx * i) + s.v * (l + dl * j),
        y + h + dh * k,
      ];
      for (const i of [0, 1]) {
        quad(p(i, 0, 0), p(i, 0, 1), p(i, 1, 1), p(i, 1, 0), c, finish, along);
        quad(p(0, i, 0), p(1, i, 0), p(1, i, 1), p(0, i, 1), c, finish, across);
        quad(p(0, 0, i), p(0, 1, i), p(1, 1, i), p(1, 0, i), c, finish, across);
      }
    }
    if (d === 160) {
      // Carry the Longfellow approach over the shared path and out across
      // the water. Span lengths and the rise are illustrative. The near
      // abutment sits outside the path and the railing at local x = -145.
      for (const x of [-176, -106]) {
        box(x - 3, -w / 2, -21, 6, w, 22, 0x8c857a, 12);
        box(x - 4, -w / 2 - 1, -1.5, 8, w + 2, 2.6, 0xb7aea0, 14);
        box(x - 4, -w / 2 - 1, -17, 8, w + 2, 3, 0x736c62, 12);
      }
      for (let n = 0; n < 10; n++) {
        const x = -180 - n * 165,
          rise = Math.min(n * 3, 19);
        const start = Math.min((n + 1) * 3, 19);
        box(x - 9, -w / 2 - 3, -22, 18, w + 6, 21 + rise, 0x847c71, 12);
        box(x - 11, -w / 2 - 4, -7 + rise, 22, w + 8, 2.5, 0xc2b5a3, 14);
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
    box(deckStart, -w / 2, 1, 205 - deckStart, w, 3.3, 0x9d9488, 14);
    const steelStart = d === 4344 ? -68 : -176;
    const length = 150 - steelStart;
    spanDetails(box, steelStart, length, w);
    for (let j = -w / 2; j <= w / 2; j += 6)
      box(steelStart, j, 0, length, 0.55, 1.1, 0x405252, 13);
    // Leave the river path crossing clear under the Harvard Bridge approach.
    const left = d === 4344 ? -68 : -180;
    for (const sign of [-1, 1]) {
      box(sign * r - (sign < 0 ? 5 : 0), -w / 2, -low - 1, 5, w, low + 2, 0x8f8777, 12);
      box(left, (sign * w) / 2 - 0.6, 4, 186 - left, 1.3, 2.6, 0x978c7b, 12);
      box(left, (sign * w) / 2 - 0.8, 6.6, 186 - left, 1.6, 0.46, 0xd1c4ae, 14);
      box(left, (sign * w) / 2 - 0.93, 3.32, 186 - left, 1.8, 0.5, 0xbeb4a0, 14);
      box(left, (sign * w) / 2 - 0.25, 8.1, 186 - left, 0.5, 0.34, 0x38494a);
      for (let i = left + 4; i < 180; i += 8) box(i, (sign * w) / 2 - 0.21, 6.8, 0.35, 0.42, 1.5, 0x435355);
      for (let i = left + 24; i <= 160; i += 32) box(i, (sign * w) / 2 - 1, 4.3, 2, 2, 3.6, 0xb7ab97, 12);
    }
  }
  const structure = surface.clone();
  structure.onBeforeCompile = surface.onBeforeCompile;
  structure.onBeforeRender = surface.onBeforeRender;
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
    mesh.receiveShadow = true;
    mesh.name = ["Cambridge surfaces", "Charles River", "Parkway structures"][b.kind];
    mesh.matrixAutoUpdate = false;
    scene.add(mesh);
  }
}
