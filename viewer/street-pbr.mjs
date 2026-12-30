// Illustrative close-up finishes for High graphics. Shared normal maps use
// RGB for a tangent-space normal and A for local wear, sampled together.
import * as T from "three";
import { graphics } from "./summer-preview.mjs";

const maps = new Map();

function relief(kind) {
  if (maps.has(kind)) return maps.get(kind);
  const n = 128, size = n*n, wrap = (x,y) => (x & 127) + n*(y & 127);
  let seed = 8731;
  const random = () => ((seed = Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const noise = Float32Array.from({length: size}, random);
  const height = new Float32Array(size), wear = new Float32Array(size);
  for (let y=0; y<n; ++y) for (let x=0; x<n; ++x) {
    const i = wrap(x,y), grain = noise[i];
    const patch = (noise[wrap(x-1,y)] + noise[wrap(x+1,y)] + noise[wrap(x,y-1)] + noise[wrap(x,y+1)])/4;
    if (kind === "stone") {
      // Small mineral pits and coarser mottling between the mortar lines.
      const pore = Math.max(0, .07-grain) * 12;
      height[i] = .46*grain + .62*patch - pore;
      wear[i] = .6*patch + .4*pore;
    } else if (kind === "leather") {
      // Rounded grain and shallow, irregular creases in the hide.
      const crease = Math.pow(Math.abs(Math.sin((x+2*y)*Math.PI/16 + .68*patch)), 14);
      height[i] = .7*patch + .15*grain - .32*crease;
      wear[i] = .46*patch + .4*crease;
    } else {
      height[i] = .09*grain + .1*patch;
      wear[i] = .13*grain;
    }
  }
  if (kind === "metal") {
    // Fine scuffs through the paint. Wrap each stroke over the tile seam.
    for (let line=0; line<42; ++line) {
      const x = random()*n, y = random()*n, len = 6+random()*34;
      const slope = random()-.5, depth = .25+.72*random();
      for (let t=0; t<len; ++t) {
        const i = wrap(x+t,y+t*slope), cut = depth*Math.sin(Math.PI*t/len);
        height[i] -= cut*.52;
        wear[i] = Math.max(wear[i], cut);
      }
    }
  }
  const pixels = new Uint8Array(size*4);
  for (let y=0; y<n; ++y) for (let x=0; x<n; ++x) {
    const i = wrap(x,y);
    const dx = height[wrap(x-1,y)] - height[wrap(x+1,y)];
    const dy = height[wrap(x,y-1)] - height[wrap(x,y+1)];
    const k = 127/Math.hypot(dx,dy,1);
    pixels[4*i] = Math.round(128 + k*dx);
    pixels[4*i+1] = Math.round(128 + k*dy);
    pixels[4*i+2] = Math.round(128 + k);
    pixels[4*i+3] = Math.round(255*wear[i]);
  }
  const texture = new T.DataTexture(pixels,n,n);
  texture.name = kind + " normal and wear";
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.magFilter = T.LinearFilter;
  texture.minFilter = T.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  maps.set(kind,texture);
  return texture;
}

// Bridge geometry is instanced in local feet. Keep a four-foot granite
// tile and two-foot iron tile at a constant scale on beams of any length.
const chart = {
  sheet: `vec3 p = position;`,
  box: `vec3 p = position*extent + instanceMatrix[3].xyz;`,
  rod: `vNormalMapUv = uv*vec2(3.14159*extent.y,extent.x)*.5;`,
  post: `vNormalMapUv = uv*vec2(3.14159*extent.x,extent.y)*.5;`,
  rivet: `vNormalMapUv = uv*vec2(.38,.1);`,
  avatar: `vNormalMapUv = garment.xy; finishId = garment.z;`,
};

// A mixed bridge batch has stone, painted iron and exposed steel instances.
// An avatar batch has ordinary cloth/skin, leather and metal fittings.
export function finishedMaterial(kind, shape, options = {}) {
  if (!kind || graphics !== "full") return new T.MeshLambertMaterial(options);
  const actor = shape === "avatar", mixed = kind === "mixed";
  const metal = kind === "iron" || kind === "steel";
  const map = relief(actor ? "leather" : metal ? "metal" : "stone");
  const material = new T.MeshStandardMaterial({
    ...options, normalMap: map,
    roughness: actor ? .61 : metal ? (kind === "steel" ? .39 : .56) : .94,
    metalness: kind === "steel" ? .88 : kind === "iron" ? .08 : 0,
  });
  material.normalScale.setScalar(metal ? .32 : actor ? .46 : .58);
  // Retain distinct programs when the bridge fog, brick courses or
  // character dissolve wrap onBeforeCompile with their own cache keys.
  material.defines["OC_" + kind.toUpperCase() + "_" + shape.toUpperCase()] = 1;
  material.onBeforeCompile = shader => {
    const tag = actor ? "attribute vec3 garment;" : mixed ? "attribute float hardware;" : "";
    const varying = actor || mixed ? "varying float finishId;\n" : "";
    const metric = shape === "sheet" || actor ? "" : `
      vec3 extent = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));`;
    const flat = shape === "sheet" || shape === "box";
    shader.vertexShader = tag + "\n" + varying + shader.vertexShader.replace("#include <uv_vertex>", `
      #include <uv_vertex>
      {
        ${metric}
        ${chart[shape]}
        ${flat ? `vec3 face = abs(normal);
        vec2 plane = face.y > .7 ? p.xz : (face.x > face.z ? p.zy : p.xy);
        vNormalMapUv = plane * ${metal ? ".5" : ".25"};` : ""}
        ${mixed ? "finishId = hardware;" : ""}
      }`);
    if (mixed) shader.uniforms.ironRelief = {value: relief("metal")};
    shader.fragmentShader = varying + (mixed ? "uniform sampler2D ironRelief;\n" : "") + shader.fragmentShader
      .replace("#include <roughnessmap_fragment>", `
        vec4 grain = texture2D(normalMap, vNormalMapUv);
        float roughnessFactor = roughness, metalnessFactor = metalness;
        float reliefScale = 1.;
        ${mixed ? `
          float iron = step(.5,finishId);
          grain = mix(grain, texture2D(ironRelief, 2.*vNormalMapUv), iron);
          roughnessFactor = mix(roughness, finishId > 1.5 ? .39 : .56, iron);
          metalnessFactor = finishId > 1.5 ? .88 : .08*iron;
          reliefScale = mix(1.,.55,iron);` : ""}
        ${actor ? `
          reliefScale = float(finishId > .5 && finishId < 1.5);
          roughnessFactor = finishId > 1.5 ? .4 : mix(.91,roughness,reliefScale);
          metalnessFactor = finishId > 1.5 ? .84 : 0.;` : ""}
        // Expose lighter base metal along deeper scratches. Stone and hide
        // stay dielectric even on the most worn part of a tile.
        float wear = grain.a * reliefScale;
        ${metal || mixed ? `
          float exposed = smoothstep(.18,.83,grain.a)*float(metalnessFactor > 0.);
          metalnessFactor = mix(metalnessFactor,.91,exposed);
          diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.46,.48,.49),exposed*.62);` : ""}
        roughnessFactor *= 1. - .27*wear;
        diffuseColor.rgb *= 1. - .15*wear;`)
      .replace("#include <metalnessmap_fragment>", "")
      .replace("#include <normal_fragment_maps>", `
        vec3 mapN = grain.xyz*2. - 1.;
        mapN.xy *= normalScale * reliefScale;
        normal = normalize(tbn * mapN);`)
      .replace("#include <lights_fragment_maps>", `
        #include <lights_fragment_maps>
        // Use the scene's live sky and ground light for broad reflections
        // when there's no environment map. The standard GGX BRDF applies.
        #if NUM_HEMI_LIGHTS > 0 && !defined(USE_ENVMAP)
          vec3 reflected = reflect(-geometryViewDir,geometryNormal);
          vec3 lobe = mix(reflected,geometryNormal,material.roughness*material.roughness);
          radiance += RECIPROCAL_PI * getHemisphereLightIrradiance(hemisphereLights[0],lobe);
        #endif`);
  };
  return material;
}

// Preserve one draw for an existing batch of blocks with different
// finishes. The same instance palette still supplies the base colors.
export function bridgeMaterial(geometry, items, shape, finish) {
  if (graphics === "full" && typeof finish === "function") {
    const id = Uint8Array.from(items, ([, color]) => finish(color));
    geometry.setAttribute("hardware", new T.InstancedBufferAttribute(id,1));
    return finishedMaterial("mixed", shape);
  }
  return finishedMaterial(finish, shape);
}
