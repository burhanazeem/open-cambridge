// Boston, seen across the Charles from Cambridge, its bridges and the drone. boston/build.py makes
// the data: mapped outlines, measured roof heights, ground, trees and one picture of the streets.
// Everything here is a light shell for a distant view. Boston is off the map, like Somerville: it has no
// streets to walk, records to open or search results, and the drone stays within the surveyed ground.
import * as T from "three";
import earcut from "earcut";
import { finishBoston, front, huntingtonCap, roofScreen } from "./boston-fronts.mjs";
import { streetSkyGLSL } from "./street-sky.js";
import { art } from "./architecture.js";
import { aerialFinish, contactSteps } from "./aerial-surface.mjs";
import { marathon } from "./boston-marathon.mjs";
import { eliotBank, approachHeight, fieldLights } from "./boston-eliot.mjs";
import { streetDetail } from "./boston-streets.mjs";
import { graphics } from "./summer-preview.mjs";
import { distantTrees, applyCrownViews, crownSize } from "./distant-trees.mjs";
import { shell } from "./far-city.mjs";
import { clear, haze } from "./river-haze.mjs";
import { bostonBank } from "./boston-bank.mjs";
import { riverWater } from "./memorial-water.mjs";
import shores from "../walk/memorial-waterfront.json" with { type: "json" };
import { campusClearings } from "./boston-campuses.mjs";
import { esplanadeGap } from "./esplanade.mjs";
import { underComputingCenter } from "./boston-cds.mjs";
import { kit, landmarks, REPLACED } from "./boston-landmarks.mjs";
import { footprint as hatchShell } from "./hatch-shell.mjs";
import { clearing as newell } from "./newell-boathouse.mjs";
import { clearing as union } from "./union-boathouse.mjs";
import { riverCrossings } from "./walk-surface.mjs";

const TILE = 2600;

// Newell's dock, then the corner under the Grand Junction rail bridge, as in boston/build.py.
const WATER_TOO = [[[-3617, -3074], [-3531, -3033], [-3623, -2839], [-3726, -2889]], [[200, -9350], [470, -9350], [470, -9410], [200, -9410]]];

// Newell Boathouse and the river bridges are drawn by hand from photographs. Scenery stays off them,
// and off any bridge added to riverCrossings later.
export const handDrawn = (x, y, room = 0) => newell(x, y) || union(x, y, room / 4) || riverCrossings.some(([span]) => {
  const [s, o] = span.station(x, y), [right, left] = span.edges(s);
  return s > span.from && s < span.to && o > right - room && o < left + room;
}) || hatchShell(x, y, room / 4);
export const BRICK = [0x9b6a59, 0x8c5e50, 0xa67663, 0x7f584c, 0x96685a, 0xa98570], WOOD = [0xcfc8b8, 0xb9bfc0, 0xc9b48f, 0xa9b19d, 0xd8d3c8, 0x9fb0ba];
export const STONE = [0xb7aea0, 0xa59c90, 0xc3bcb0, 0x9c948b, 0xb39d86], GLASS = [0x5f7d8f, 0x6d8894, 0x4f6d7f, 0x7b939c, 0x58727a];
const ROOF = [0x8d8c88, 0x7f8083, 0xa09d95, 0x74736f], PITCHED = [0x5f5e61, 0x6d655f, 0x55585d, 0x6b5a52];

// A steady number from 0 to 1 for each building, so its paint never changes between visits.
export const chance = (n) => { const s = Math.sin(n * 12.9898 + 4.1414) * 43758.5453; return s - Math.floor(s); };
export const pick = (list, n) => list[Math.floor(chance(n) * list.length)];

// What a wall is likely made of, from its height and neighborhood. A guess, not a survey.
export function material(i, x, y, height, area) {
  if (height > 210 || (height > 120 && chance(i + 0.5) < 0.4)) return chance(i + 0.3) < 0.6 ? [pick(GLASS, i), 1] : [pick(STONE, i), 0];
  if (x < -900 && area < 3400 && height < 50) return [pick(WOOD, i), 0]; // Allston's houses
  if (x > -4200 && x < -1300 && y > -5600) return [pick(BRICK.slice(0, 3), i), 0]; // the business school's brick
  if (height < 100 && chance(i + 0.7) < 0.82) return [pick(BRICK, i), 0];
  return [pick(STONE, i), 0];
}

export function hazy(mat, key, more = (shader) => shader, air = haze) {
  mat.customProgramCacheKey = () => "oc-boston-" + key;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.bostonHaze = air;
    shader.fragmentShader = "uniform float bostonHaze;\n" + shader.fragmentShader.replace("#include <fog_fragment>", `
      #ifdef USE_FOG
        gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, 1. - exp(-bostonHaze * bostonHaze * vFogDepth * vFogDepth));
      #endif`);
    more(shader);
  };
  return mat;
}

// Retain the flat fallback if the map failed to load. The High shader
// reads the painted map's UVs and keeps each town's own haze uniform.
export function* townGround(g, map, data, detailed, compact, air = haze, streets = null) {
  const material = new T.MeshLambertMaterial(map ? { map } : { color: 0x8c9078 });
  const contacts = detailed && map ? yield* contactSteps(data,compact) : null;
  material.addEventListener("dispose", () => {
    contacts?.dispose();
    streets?.dispose();
  });
  const key = (contacts ? "aerial-ground" : "ground") + (streets ? "-streets" : "");
  return new T.Mesh(g,hazy(material,key,shader => {
    if (contacts) aerialFinish(shader,contacts);
    streets?.finish(shader, !!contacts);
  },air));
}

// A lumpy crown, darker underneath, with leaves suggested by speckle.
function crownShape(compact) {
  // Several rounded boughs make a broken outline for the price of one smooth ball.
  const boughs = [[0, 0.3, 0, 0.68], [0.45, -0.12, 0.2, 0.58], [-0.36, -0.08, 0.42, 0.56], [-0.14, -0.2, -0.5, 0.6]].map(([x, y, z, r]) =>
    new T.IcosahedronGeometry(r, compact ? 0 : 1).translate(x, y, z));
  const g = new T.BufferGeometry(), p = new T.Float32BufferAttribute(boughs.flatMap((b) => Array.from(b.attributes.position.array)), 3), tones = new Float32Array(3 * p.count);
  g.setAttribute("position", p);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = 1 + 0.13 * Math.sin(5.1 * x + 2.3 * z) * Math.cos(4.3 * y - 1.7 * x) + 0.09 * Math.sin(8.7 * z + 3.1 * y);
    p.setXYZ(i, x * r, y * r - 0.1 * (1 - y * y), z * r);
    tones.fill(0.5 + 0.5 * Math.min(1, Math.max(0, 0.55 + 0.6 * y)), 3 * i, 3 * i + 3);
  }
  g.setAttribute("color", new T.BufferAttribute(tones, 3));
  g.computeVertexNormals();
  return g;
}
function foliage(air) {
  return hazy(new T.MeshLambertMaterial({ vertexColors: true }), "trees", (shader) => {
    shader.vertexShader = "varying vec3 leafAt;\n" + shader.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nleafAt = (instanceMatrix * vec4(position, 1.)).xyz;");
    shader.fragmentShader = "varying vec3 leafAt;\n" + shader.fragmentShader.replace("#include <color_fragment>", `
      #include <color_fragment>
      vec3 q = leafAt * .55;
      float speck = .5 + .25 * sin(q.x + 2.1 * sin(q.y * 1.3)) * sin(q.z + 1.7 * sin(q.x * .9)) + .25 * sin(q.y * 1.9 + 2.3 * sin(q.z * 1.1));
      diffuseColor.rgb *= mix(.68 + .64 * speck, 1., smoothstep(900., 2600., vViewPosition.z));`);
  }, air);
}

// At basin distances one bay can cover less than a pixel. Filter the two
// axes independently, then preserve the larger patterns of vertical piers,
// office suites and floor bands as the windows disappear. All three scales
// use the original survey geometry and UVs, also in the reflection pass.
function skyline(mat, air) {
  return hazy(mat, "skyline", (shader) => {
    Object.assign(shader.uniforms, {
      skyHigh: art.high, skyLow: art.low, skySun: art.sun, lamps: art.glow, daylight: art.day,
    });
    shader.vertexShader = "attribute vec4 frontage; varying vec4 faceInfo; varying float skylineHeight;\n" + shader.vertexShader
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nskylineHeight = position.y; faceInfo = frontage;");
    shader.fragmentShader = `
      ${streetSkyGLSL}
      varying float skylineHeight;
      varying vec4 faceInfo;
      uniform float daylight;
      uniform vec3 skyHigh, skyLow, skySun;
      uniform float lamps;
      // Integral of a unit-period strip, for exact pixel coverage.
      vec2 facadeBox(vec2 p, vec2 width) {
        p -= .5*(1.-width);
        return width*floor(p) + min(fract(p), width);
      }
      vec2 facadeBands(vec2 p, vec2 du, vec2 width) {
        vec2 area=(facadeBox(p+.5*du,width)-facadeBox(p-.5*du,width))/du;
        return mix(clamp(area,0.,1.),width,smoothstep(vec2(.45),vec2(1.),du));
      }
      float suiteShade(vec2 space) {
        vec3 p=fract(vec3(space.xyx)*vec3(.1031,.1030,.0973));
        p+=dot(p,p.yzx+33.33);
        return fract((p.x+p.y)*p.z);
      }
    ` + shader.fragmentShader
      .replace("#include <color_fragment>", `
        #include <color_fragment>
        float style=floor(faceInfo.x+.5), seed=faceInfo.y;
        float glazed=step(.5,style);
        bool brick=style==${front.brick}.;
        bool ribbon=style==${front.ribbon}. || style==${front.pru}.;
        bool fins=style==${front.fins}. || style==${front.crown}.;
        bool screen=style>=${front.cdsSilver}. && style<=${front.cdsCopper}.;
        bool mirror=screen || style==${front.blue}. || style==${front.dalton}.;
        bool bronze=style==${front.bronze}.;
        float glassy=(mirror||fins||bronze||ribbon)?1.:0.;
        vec2 footprint=max(fwidth(vUv),vec2(.001));
        float blur=smoothstep(.36,1.2,max(footprint.x,footprint.y));
        vec2 width=brick ? vec2(.42,.62) : vec2(.57,.68);
        if (glassy==0.) width+=vec2(.05,.04)*(mod(seed,4.)-1.5);
        if (mirror) width=vec2(.964,.932);
        if (fins) width=vec2(.81,.87);
        if (ribbon) width=vec2(.963,style==${front.pru}. ? .70 : .62);
        if (bronze) width=vec2(.80,.76);
        vec2 opening=facadeBands(vUv,footprint,width);
        vec2 inner=facadeBands(vUv,footprint,width-vec2(.065,.08));
        vec2 trim=facadeBands(vUv,footprint,min(width+vec2(.095,.085),vec2(1.)));
        vec2 groupSize=vec2(2.+mod(seed,4.),3.+mod(seed,5.));
        vec2 group=facadeBands(vUv/groupSize,footprint/groupSize,vec2(.90,.93));
        float pane=opening.x*opening.y;
        float inset=inner.x*inner.y;
        float surround=trim.x*trim.y-pane;
        float office=mix(suiteShade(floor(vUv/vec2(4.,1.))+seed),.5,smoothstep(.50,1.3,footprint.y));
        float floorTone=suiteShade(vec2(seed,floor(vUv.y)));
        float tone=mix(suiteShade(floor(vUv)+seed),.5,blur);
        float endBay=min(vUv.x,faceInfo.z-vUv.x);
        float edge=1.-smoothstep(.12,.33+footprint.x,endBay);
        float fromTop=faceInfo.w-vUv.y;
        float cap=1.-smoothstep(.08,.28+footprint.y,fromTop);
        float reveal=1.-smoothstep(.04,.16+footprint.y,abs(fromTop-.34));
        float exposure=.45+.55*smoothstep(3.,130.+mod(seed,119.),skylineHeight);
        float basement=smoothstep(-5.,40.,skylineHeight);
        vec3 frame=diffuseColor.rgb;
        if (style==${front.pru}.) frame=vec3(.50,.50,.47);
        if (fins) frame=mix(frame,vec3(.7,.69,.64),.44);
        if (mirror) frame*=.33;
        if (bronze) frame=mix(frame,vec3(.42,.17,.064),.41);
        float piers=fins ? .42*(1.-group.x) : 0.;
        if (brick||style==${front.stone}.) {
          frame*=.86+.18*group.x+.07*group.y;
          frame+=vec3(.18,.154,.12)*surround;
        }
        float jamb=facadeBands(vUv+vec2(.075,-.11),footprint,width).x;
        float shadow=1.-.55*max(0.,opening.x-jamb)*(1.-glassy);
        float faceLight=shadow*(1.-.36*edge)*(1.-.58*reveal);
        float glassArea=pane*(1.-piers)*(1.-edge*.68)*(1.-cap);
        vec3 interior=mix(vec3(.016,.024,.032),diffuseColor.rgb*.19,glassy);
        interior*=.35+tone*.90+office*.39;
        vec3 facade=mix(frame,interior,glassArea);
        facade*=1.-.67*(pane-inset)*(1.-glassy);
        facade+=vec3(.21,.195,.16)*cap;
        facade*=faceLight*exposure*(.62+.38*basement);
        // At BU the glass continues behind a metal screen. Filter the
        // slats along their own axis so they fade smoothly across the river.
        float blade=0.;
        if (screen) {
          bool inclined=style==${front.cdsDiagonal}.;
          bool copper=style==${front.cdsCopper}.;
          float sweep=inclined ? 2.*(vUv.x+1.04*vUv.y) : vUv.x;
          float pitch=inclined ? 2.*(footprint.x+1.04*footprint.y) : footprint.x;
          // A blade hides more of its glass as the sightline becomes oblique.
          float facing=abs(dot(normalize(vViewPosition), normalize(vNormal)));
          float profile=inclined ? .20 : (copper ? mix(.94,.46,smoothstep(.09,.85,facing)) : .175);
          float slat=facadeBands(vec2(sweep,.5),vec2(pitch,.01),vec2(profile,1.)).x;
          vec2 glazing=facadeBands(vUv,footprint,vec2(.954,.951));
          float edgeStrip=1.-min(glazing.x,glazing.y);
          blade=slat;
          vec3 metal=copper ? vec3(.31,.065,.036) :
            (inclined ? vec3(.205,.099,.065) : vec3(.76,.765,.735));
          vec3 backing=vec3(.085,.145,.196)*(.7+.33*office+.23*tone);
          facade=mix(mix(backing,vec3(.035,.047,.061),edgeStrip),metal,slat);
          glassArea=(1.-edgeStrip)*(1.-slat);
        }
        diffuseColor.rgb=mix(diffuseColor.rgb,facade,glazed);
      `)
      .replace("#include <emissivemap_fragment>", `
        #include <emissivemap_fragment>
        vec3 ray=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
        float graze=1.-abs(dot(normalize(vViewPosition),normal));
        // Use Walk's sky, with slight panel tilt and a broken horizon
        // for the silhouettes of nearer blocks reflected in the glass.
        ray.y+=(tone-.5)*.014;
        vec3 sky=streetSkyLite(ray,skySun,skyHigh,skyLow);
        float skyline=oc_noise(vec2(ray.x*24.+ray.z*17.,seed));
        float skyFraction=smoothstep(-.05,.12,ray.y+.00012*skylineHeight-.15*skyline);
        float cloud=oc_noise(ray.xz*11.+vec2(1.,3.)*ray.y*34.);
        sky*=.70+.57*smoothstep(.30,.73,cloud);
        float glint=pow(max(0.,dot(normalize(ray),normalize(skySun))),36.);
        float warm=pow(max(0.,dot(normalize(ray.xz+vec2(.0001)),normalize(skySun.xz+vec2(.0001)))),8.);
        vec3 reflection=sky*mix(vec3(.27,.62,.92),vec3(.70,.76,.79),(ribbon||bronze) ? .8 : .0);
        reflection*=.15+.85*skyFraction;
        if (mirror) reflection*=vec3(.80,.95,1.11);
        reflection+=vec3(1.,.59,.22)*(glint*.78+warm*1.24*lamps*daylight);
        float gloss=mirror ? .86 : (ribbon ? .21 : (fins ? .39 : (bronze ? .16 : .102)));
        if (style==${front.dalton}.) gloss=.24;
        if (style==${front.pru}.) gloss=.17;
        float sheen=gloss*(.70+.65*graze*graze)*(.22+.78*daylight);
        float blinds=mix(.48+tone*.63+office*.41,.76+.24*tone,mirror ? .84 : .0);
        if (screen) {
          // Sky reflected in the silver coating stays visible at high camera
          // angles. The warmer fins pick up the sun where viewed edge-on.
          reflection=sky*mix(vec3(.43,.55,.68),vec3(.92,.978,1.04),skyFraction);
          reflection+=vec3(1.,.82,.64)*(glint*.86+warm*.24*daylight);
          sheen=(.60+.32*graze)*(.15+.85*daylight);
          totalEmissiveRadiance+=blade*vec3(.69,.50,.35)*glint*daylight*.42;
          exposure=.95;
        }
        float window=glazed*glassArea;
        // Leave the spandrel and mullions unlit on reflective office walls.
        vec2 room=facadeBands(vUv,footprint,vec2(.76,.65));
        float lampArea=window*mix(1.,room.x*room.y,glassy);
        totalEmissiveRadiance+=reflection*window*sheen*blinds*exposure;
        // Vary occupancy at building, tenant and individual room scales.
        float tenant=mix(office,.5,smoothstep(.4,1.1,footprint.y));
        float floorLight=mix(floorTone,.5,smoothstep(.4,1.,footprint.y));
        float occupied=mix(tone,.43*tenant+.16*floorLight+.41*tone,glassy);
        float threshold=.54+.12*fract(seed*.137);
        float lit=mix(smoothstep(threshold-.04,threshold+.06,occupied),.16,blur);
        vec3 lamp=mix(vec3(1.,.45,.15),vec3(.78,.90,1.),smoothstep(.38,.95,tenant));
        float evening=smoothstep(.56,.99,lamps);
        totalEmissiveRadiance+=lamp*lampArea*evening*(.012+.62*lit)*(.25+.48*tone+.27*floorLight);
        totalEmissiveRadiance+=vec3(.32,.20,.085)*glazed*cap*evening*glassy*(screen ? 0. : .34);
      `);
  }, air);
}

// Painted walls with a grid of windows, glass that takes the color of the sky, and lights at night.
function facades(air, detailed) {
  const mat = new T.MeshLambertMaterial({ vertexColors: true });
  mat.defines = { USE_UV: "" };
  if (detailed) return skyline(mat, air);
  return hazy(mat, "walls", (shader) => {
    Object.assign(shader.uniforms, { skyHigh: art.high, lamps: art.glow });
    shader.fragmentShader = "uniform vec3 skyHigh;\nuniform float lamps;\n" + shader.fragmentShader
      .replace("#include <color_fragment>", `
        #include <color_fragment>
        float glassy = 1. - vColor.a, wall = step(.001, vUv.x + abs(vUv.y));
        vec2 coord = abs(fract(vUv) - .5), room = floor(vUv);
        float blur = smoothstep(.22, .7, length(fwidth(vUv)));
        float tone = fract(sin(dot(room, vec2(3.071, 1.13)) + floor(diffuseColor.r * 97.)) * 437.5);
        float pane = mix(1. - smoothstep(.23, .33, max(coord.x, coord.y)), .3, blur) * wall;
        float frame = mix(smoothstep(.43, .48, max(coord.x, coord.y)), .18, blur) * wall;
        diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.05, .075, .1) * (.6 + .8 * tone), diffuseColor.rgb * (1. - .25 * frame), glassy), mix(pane, wall, glassy));`)
      .replace("#include <emissivemap_fragment>", `
        #include <emissivemap_fragment>
        vec3 lift = normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz), away = reflect(-normalize(vViewPosition), normal);
        #ifdef USE_FOG
          vec3 mirrored = mix(fogColor, skyHigh, smoothstep(-.05, .55, dot(away, lift)));
        #else
          vec3 mirrored = skyHigh;
        #endif
        float graze = pow(1. - abs(dot(normalize(vViewPosition), normal)), 2.);
        float shine = wall * mix(.1 * pane, (.34 + .4 * graze) * (1. - .5 * frame), glassy);
        totalEmissiveRadiance += mirrored * shine * (1. - .72 * lamps);
        diffuseColor.rgb *= 1. - shine;
        // Office floors stay lit in rows. Homes are lit one window at a time.
        float dark = smoothstep(.5, 1., lamps), row = fract(sin(room.y * 7.13 + floor(diffuseColor.g * 61.)) * 91.7);
        float on = mix(step(.66, tone), step(.68, .5 * tone + .5 * row), glassy);
        totalEmissiveRadiance += dark * mix(pane, wall * (1. - .6 * frame), glassy) * mix(on, .27, blur) * mix(vec3(1., .6, .27), vec3(1., .8, .54), tone) * mix(.62, .5, glassy);`);
  }, air);
}

// Collects triangles in the layout that shell() emits.
export function batch(detailed = false) {
  // In both shell and the landmark kit each windowed face is two
  // triangles ending at (0, floors). Store one descriptor per face.
  const panels = [];
  let type = 0, seed = 0;
  const points = [], normals = [], tints = [], panes = [], c = new T.Color();
  return {
    profile(style, variation) { type = style; seed = variation; },
    get size() { return points.length; },
    add(x, y, z, normal, hex, glass, u, v, light = 1) {
      points.push(x, y, z);
      normals.push(Math.round(normal[0] * 127), Math.round(normal[1] * 127), Math.round(normal[2] * 127), 0);
      c.setHex(hex);
      tints.push(Math.round(255 * Math.min(1, c.r * light)), Math.round(255 * Math.min(1, c.g * light)), Math.round(255 * Math.min(1, c.b * light)), glass ? 0 : 255);
      panes.push(u, v);
      if (detailed && u === 0 && v > 0) {
        const bays = panes[panes.length - 4];
        panels.push(points.length / 3 - 6, type || (glass ? front.fins : front.stone),
          Math.round(seed * 255), Math.min(255, bays), Math.min(255, v));
      }
    },
    mesh(mat) {
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.BufferAttribute(new Float32Array(points), 3));
      g.setAttribute("normal", new T.BufferAttribute(new Int8Array(normals), 4, true));
      g.setAttribute("color", new T.BufferAttribute(new Uint8Array(tints), 4, true));
      g.setAttribute("uv", new T.BufferAttribute(new Float32Array(panes), 2));
      if (detailed) {
        const face = new Uint8Array(4 * points.length / 3);
        for (let i = 0; i < panels.length; i += 5) {
          const id = panels[i] * 4;
          for (let j = id; j < id + 24; j += 4) {
            face[j] = panels[i+1]; face[j+1] = panels[i+2];
            face[j+2] = panels[i+3]; face[j+3] = panels[i+4];
          }
        }
        g.setAttribute("frontage", new T.BufferAttribute(face, 4));
        panels.length = 0;
      }
      return new T.Mesh(g, mat);
    },
  };
}

function inside(ring, x, y) {
  let hit = false;
  for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
    const a = ring[i], b = ring[i + 1], c = ring[j], d = ring[j + 1];
    if (b > y !== d > y && x < a + (y - b) * (c - a) / (d - b)) hit = !hit;
  }
  return hit;
}

// Walk draws the river only around the visitor. This is the whole of it, in the same moving water,
// a hair lower so the nearer surface always wins.
function wholeRiver(poly) {
  const flat = poly.flat(), holes = [];
  let n = 0;
  for (const ring of poly.slice(0, -1)) holes.push(n += ring.length / 2);
  const g = new T.BufferGeometry(), at = new Float32Array(flat.length / 2 * 3);
  for (let i = 0; i < flat.length / 2; i++) at.set([flat[2 * i] / 10, -4.9, -flat[2 * i + 1] / 10], 3 * i);
  g.setAttribute("position", new T.BufferAttribute(at, 3));
  g.setIndex(earcut(flat, holes));
  const mesh = new T.Mesh(g, riverWater());
  mesh.name = "Far river";
  // The City's outline leaves gaps where these hand-drawn places stand over water.
  for (const corners of WATER_TOO) {
    const gap = new T.BufferGeometry();
    gap.setAttribute("position", new T.Float32BufferAttribute(corners.flatMap(([x, y]) => [x, -4.95, -y]), 3));
    gap.setIndex(corners === WATER_TOO[0] ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]);
    mesh.add(new T.Mesh(gap, mesh.material));
  }
  return mesh;
}

// Every building as a light shell in tiles, plus an index of roofs that keeps the drone out of them.
export function* raise({ buildings, roofColors, paintOf, detailed = false, skip = () => false }) {
  const tiles = new Map(), roofs = new Map(), tile = (x, y) => {
    const key = Math.floor(x / TILE) + "," + Math.floor(y / TILE);
    if (!tiles.has(key)) tiles.set(key, { walls: batch(detailed), trees: [] });
    return tiles.get(key);
  };
  let count = 0;
  for (const [i, [base, steps]] of buildings.entries()) {
    if (++count % 60 === 0) yield;
    const ring = steps[0][1][0];
    let x = 0, y = 0, area = 0, box = [Infinity, Infinity, -Infinity, -Infinity];
    for (let k = 0, j = ring.length - 2; k < ring.length; j = k, k += 2) {
      x += ring[k] / ring.length;
      y += ring[k + 1] / ring.length;
      area += (ring[j] * ring[k + 1] - ring[k] * ring[j + 1]) / 8;
      box = [Math.min(box[0], ring[k] / 2), Math.min(box[1], ring[k + 1] / 2), Math.max(box[2], ring[k] / 2), Math.max(box[3], ring[k + 1] / 2)];
    }
    if (skip(ring) || handDrawn(x, y)) continue;
    const top = steps.at(-1)[0], [paint, glass] = paintOf(i, x, y, top, Math.abs(area)), into = tile(x, y).walls;
    const flat = pick(ROOF, i), pitched = pick(PITCHED, i);
    const seed = detailed ? chance(i + .82) : 0;
    const [color, style] = detailed ? finishBoston(x, y, top, seed, paint, glass) : [paint, 0];
    into.profile(style, seed);
    for (const [level, [height, rings]] of steps.entries()) {
      if (style === front.crown && height === top && steps.length > 1) {
        huntingtonCap(into, base + steps.at(-2)[0], base + height);
        continue;
      }
      const screen = detailed && height === top && rings.length === 1 &&
        style !== front.dalton && !(style === front.blue && height > 750) &&
        roofScreen(rings[0], seed, height, steps.at(-2)?.[0] ?? 0);
      if (screen) {
        const { x, y, angle, rise, width, depth } = screen;
        const k = kit(into), roof = base + height, metal = seed < .64 ? 0x605f5d : 0x878985;
        k.prism(k.rect(x,y,width,depth,angle), roof-rise-.25, roof-1.2, metal, { windows:false });
        k.prism(k.rect(x,y,width+1,depth+1,angle), roof-1.2, roof, 0xb1aea5, { windows:false });
        into.profile(style, seed);
      }
      const eave = screen ? height - screen.rise : height;
      // Each exposed ring has its own optional spring swatch. Keep authored
      // caps, mechanical screens, glazing and the wall shader independent.
      const colors = roofColors?.[i]?.[level];
      for (const [j, ring] of rings.entries()) {
        const tint = colors?.[j];
        shell([[ring.map(v => v * 5)]], eave, (a, up, z, normal, part, u, v) => {
          const wall = part === "wall";
          const roof = tint ?? (part === "hip" ? pitched : flat);
          into.add(a, base + up, z, normal, wall ? color : roof, wall && glass, u, v, wall && up <= 0 ? 0.75 : 1);
        });
      }
    }
    // A coarse index of roofs keeps the drone out of the buildings.
    for (let a = Math.floor(box[0] / 200); a <= box[2] / 200; a++)
      for (let b = Math.floor(box[1] / 200); b <= box[3] / 200; b++) {
        const key = a + "," + b;
        if (!roofs.has(key)) roofs.set(key, []);
        roofs.get(key).push([base, steps]);
      }
  }
  return {
    tile, tiles,
    roofAt(x, y) {
      let top = -Infinity;
      for (const [base, steps] of roofs.get(Math.floor(x / 200) + "," + Math.floor(y / 200)) ?? [])
        for (const [height, rings] of steps) if (base + height > top && rings.some((r) => inside(r, 2 * x, 2 * y))) top = base + height;
      return top;
    },
  };
}

// Meshes for those tiles, with trees given as x, y, height.
export function* fill(group, { tiles, trees: planted, groundAt, compact, air = haze, detailed = false }) {
  const walls = facades(air, detailed);
  // Use the same aerial branching views as Cambridge. No nearby street
  // trees take over here, so keep the whole crown even at low altitudes.
  const { crown, leaf } = detailed ? distantTrees() : { crown:crownShape(compact), leaf:foliage(air) };
  if (detailed) hazy(leaf, "distant-trees", shader => {
    shader.uniforms.eye = {value:new T.Vector2()};
    shader.uniforms.reach = {value:new T.Vector2(-2,-1)};
    applyCrownViews(shader,leaf.map);
  }, air);
  const matrix = new T.Matrix4(), spin = new T.Quaternion(), up = new T.Vector3(0, 1, 0), color = new T.Color();
  for (const { walls: made, trees: all } of tiles.values()) {
    const trees = all.filter((i) => !handDrawn(planted[i], planted[i + 1], 16));
    if (made.size) group.add(made.mesh(walls));
    if (trees.length) {
      const shape = detailed ? crown.clone() : crown;
      const roots = detailed && new T.InstancedBufferAttribute(new Float32Array(trees.length),1);
      const kinds = detailed && new T.InstancedBufferAttribute(new Uint8Array(trees.length),1);
      if (detailed) shape.setAttribute("crownRoot",roots).setAttribute("crownType",kinds);
      const mesh = new T.InstancedMesh(shape, leaf, trees.length);
      for (const [k, i] of trees.entries()) {
        const x = planted[i], y = planted[i + 1], h = planted[i + 2], w = Math.min(27, 6 + h * 0.27), shade = 0.8 + 0.5 * chance(i), warm = chance(i + 0.4);
        mesh.setMatrixAt(k, matrix.compose(new T.Vector3(x, groundAt(x, y) + h * 0.58, -y), spin.setFromAxisAngle(up, i), new T.Vector3(w, h * 0.43, w * (0.85 + 0.3 * chance(i + 0.2)))));
        if (detailed) {
          const tree = crownSize([x,y],null,w);
          roots.setX(k,-.58/.43);
          kinds.setX(k,tree.kind);
          mesh.setColorAt(k,color.setRGB(...tree.tint).multiplyScalar(shade));
        } else mesh.setColorAt(k, color.setRGB((0.13 + 0.07 * warm) * shade, 0.215 * shade, 0.062 * shade));
      }
      mesh.computeBoundingSphere();
      group.add(mesh);
    }
    yield;
  }
  return { walls, leaf };
}

export function* bostonSteps({ data, map = null, roads = null, river = null, compact = false, detailed = graphics === "full" }) {
  const [west, south, east, north] = data.box, group = new T.Group(), wide = east - west, deep = north - south;
  group.name = "Boston";
  if (river) group.add(wholeRiver(river));
  // Land, with a wall down to the river.
  const { points:at, tris } = eliotBank(data), n = at.length / 3, land = new Float32Array(at.length), uv = new Float32Array(2 * n);
  for (let i = 0; i < n; i++) {
    land.set([at[3 * i], at[3 * i + 2] / 10, -at[3 * i + 1]], 3 * i);
    uv.set([(at[3 * i] - west) / wide, (at[3 * i + 1] - south) / deep], 2 * i);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.BufferAttribute(land, 3));
  g.setAttribute("uv", new T.BufferAttribute(uv, 2));
  g.setIndex(tris);
  g.computeVertexNormals();
  const cells = new Map();
  for (let i = 0; i < tris.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => 3 * tris[i + k]), xs = [at[a], at[b], at[c]], ys = [at[a + 1], at[b + 1], at[c + 1]];
    for (let u = Math.floor(Math.min(...xs) / 400); u <= Math.max(...xs) / 400; u++)
      for (let v = Math.floor(Math.min(...ys) / 400); v <= Math.max(...ys) / 400; v++) {
        const key = u + "," + v;
        cells.has(key) ? cells.get(key).push(i) : cells.set(key, [i]);
      }
  }
  const streets = streetDetail(roads,compact);
  const ground = yield* townGround(g, map, data, detailed, compact, haze, streets);
  ground.name = "Boston ground";
  group.add(ground);
  yield;
  yield* bostonBank(group, data.shore, (x, y, room) => handDrawn(x, y, room) || esplanadeGap(x, y, room), hazy);
  yield;

  const { step, cols, values } = data.grid;
  const groundAt = (x, y) => {
    const approach = approachHeight(x,y,at,tris,cells);
    if (approach != null) return approach;
    const u = Math.min(cols - 1.001, Math.max(0, (x - west) / step)), v = Math.min(values.length / cols - 1.001, Math.max(0, (y - south) / step));
    const i = Math.floor(u), j = Math.floor(v), s = u - i, t = v - j, k = j * cols + i;
    return ((values[k] * (1 - s) + values[k + 1] * s) * (1 - t) + (values[k + cols] * (1 - s) + values[k + cols + 1] * s) * t) / 10;
  };
  const { tile, tiles, roofAt } = yield* raise({
    buildings: data.buildings, roofColors: data.roofColors, paintOf: material, detailed,
    skip: (ring) => REPLACED.some(([a, b]) => inside(ring, 2 * a, 2 * b)),
  });
  // The riverbank already has its own detailed trees where the river parks were drawn.
  const planted = new Set(), spot = (x, y) => Math.round(x / 60) + "," + Math.round(y / 60);
  for (const line of [shores.east, shores.bank])
    for (let i = 1; i < line.length; i++) {
      const [x, y] = line[i - 1], [a, b] = line[i], n = Math.ceil(Math.hypot(a - x, b - y) / 40);
      for (let k = 0; k <= n; k++)
        for (const u of [-90, -30, 30, 90]) for (const v of [-90, -30, 30, 90]) planted.add(spot(x + (a - x) * k / n + u, y + (b - y) * k / n + v));
    }
  const fields = fieldLights(tile,kit,groundAt);
  for (let i = 0; i < data.trees.length; i += 3) {
    const x = data.trees[i], y = data.trees[i+1];
    if (planted.has(spot(x,y)) || underComputingCenter(x,y) || esplanadeGap(x,y,4) || campusClearings.some(r => inside(r,x,y))) continue;
    if (!fields.replace(x,y,data.trees[i+2])) tile(x,y).trees.push(i);
  }
  const { walls, leaf } = yield* fill(group, { tiles, trees: data.trees, groundAt, compact, detailed });
  const special = yield* landmarks({ walls, groundAt, compact, detailed });
  group.add(special);
  const memorialTop = marathon({ data, group, batch, kit, hazy });
  group.updateMatrixWorld(true);
  group.traverse((mesh) => {
    mesh.matrixAutoUpdate = false;
    mesh.raycast = () => {}; // Boston has no records to open
  });
  return {
    group,
    loadStreets: streets.load,
    groundAt,
    // Whether a point is on the Boston land drawn here, short of its far edges.
    on(x, y) {
      if (x < west + 300 || x > east - 300 || y < south + 300) return false;
      return (cells.get(Math.floor(x / 400) + "," + Math.floor(y / 400)) ?? []).some((i) => {
        const [a, b, c] = [0, 1, 2].map((k) => 3 * tris[i + k]);
        const side = (p, q) => (at[q] - at[p]) * (y - at[p + 1]) - (at[q + 1] - at[p + 1]) * (x - at[p]);
        const u = side(a, b), v = side(b, c), w = side(c, a);
        return (u >= 0 && v >= 0 && w >= 0) || (u <= 0 && v <= 0 && w <= 0);
      });
    },
    // The highest roof or landmark here, and the highest thing under the drone.
    roofAt(x, y) { return Math.max(roofAt(x, y), special.userData.topAt(x, y), memorialTop(x,y), fields.topAt(x,y)); },
    topAt(x, y) { return Math.max(groundAt(x, y), this.roofAt(x, y)); },
    // Clear air shows the skyline from the far side of the basin. Rain and mist still close in.
    update(density, bright, x, y, height) {
      streets.update(x,y,height == null ? 0 : height - groundAt(x,y));
      haze.value = density;
      clear.value = bright ? 1 : 0;
    },
    tint(hex) { leaf.color.setHex(hex); },
  };
}
