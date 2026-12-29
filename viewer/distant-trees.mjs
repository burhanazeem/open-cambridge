// Summer foliage beyond Walk's branch meshes. Each species' eight azimuths
// and four elevations come from a single branching model in bake-crowns.mjs.
// The existing procedural leaf texture stays available during asynchronous
// decode, in offline exports and if a client cannot fetch the additional file.
import * as T from "three";
import { aerialCoverage } from "./summer-canopy.mjs";
import { photoTexture } from "./summer-photos.mjs";
import { shapeSize } from "./tree-mesh.mjs";

let sheet;
function sprays() {
  if (sheet) return sheet;
  const dim = 128, pixels = new Uint8Array(dim*dim*4);
  let seed = 238374;
  const random = () => (seed = (Math.imul(seed,1664525) + 1013904223) >>> 0)/4294967296;
  // Larger masses under smaller sprays. Keep the translucent edge pixels
  // coloured so mipmaps retain their hue against a bright sky.
  for (let i = 0; i < dim*dim; i++) pixels.set([139,148,138,0],i*4);
  for (let j = 0; j < 82; j++) {
    const angle = j*2.39996, reach = Math.sqrt(random())*46;
    const cx = 64+reach*Math.cos(angle), cy = 64+reach*Math.sin(angle);
    const light = .34+.36*random()+.19*j/82;
    for (let k = 0; k < 65; k++) {
      const turn = random()*Math.PI*2, r = 14*Math.sqrt(random());
      const x = cx+r*Math.cos(turn), y = cy+r*Math.sin(turn);
      const radius = .85+random()*2.54, tone = light*(.76+.32*random())+.12*Math.sin(turn);
      for (let b=Math.floor(y-radius); b<=y+radius; b++)
        for (let a=Math.floor(x-radius); a<=x+radius; a++) {
          if (a<1 || a>=127 || b<1 || b>=127 || (a-x)**2+(b-y)**2 > radius*radius) continue;
          const id = (b*dim+a)*4;
          pixels[id]=Math.min(255,244*tone);
          pixels[id+1]=Math.min(255,231*tone+11);
          pixels[id+2]=Math.min(255,188*tone+26);
          pixels[id+3]=255;
        }
    }
  }
  sheet = new T.DataTexture(pixels,dim,dim);
  sheet.generateMipmaps = true;
  sheet.magFilter = T.LinearFilter;
  sheet.minFilter = T.LinearMipmapLinearFilter;
  sheet.needsUpdate = true;
  return sheet;
}

// Two crossed trunk strips and one camera-facing canopy. Off-axis
// projection preserves height and width on strongly asymmetric trees.
export function distantTrees() {
  const positions = [], normals = [], uv = [], color = [], indices = [];
  for (let layer = 0; layer<3; layer++) {
    const start = positions.length/3;
    for (const [x,y] of [[-1,-1],[1,-1],[1,1],[-1,1]]) {
      if (layer === 2) {
        positions.push(x*1.29,y*1.29,0);
        normals.push(0,1,0);
        uv.push(x*.5+.5,y*.5+.5);
        color.push(1,1,1);
      } else {
        positions.push(layer ? 0 : x*.026,y<0 ? -1.54 : -.09,layer ? x*.026 : 0);
        normals.push(layer, .35, 1-layer);
        uv.push(.5,.5);
        color.push(.79,.38,.91);
      }
    }
    indices.push(start,start+1,start+2,start,start+2,start+3);
  }
  const crown = new T.BufferGeometry();
  for (const [key,data] of Object.entries({position:positions,normal:normals,color,uv}))
    crown.setAttribute(key,new T.Float32BufferAttribute(data,key==="uv"?2:3));
  crown.setIndex(indices);
  const leaf = new T.MeshLambertMaterial({
    map:sprays(),vertexColors:true,side:T.DoubleSide,alphaTest:.385,
  });
  leaf.userData.sharedMap = true;
  // Load the leaf views while the city builds. Waiting for shader
  // compilation can leave the temporary crowns on the first frame.
  // The atlas stores linear intensities. Walk supplies the species hue.
  const atlas = typeof document === "undefined" ? leaf.map : photoTexture("../summer-crowns.png");
  atlas.colorSpace = T.NoColorSpace;
  atlas.anisotropy = 1;
  return {crown,leaf,atlas};
}

export function applyCrownViews(shader, atlas) {
  shader.uniforms.crownAtlas = { value: atlas };
  const vary = "varying vec4 vCrownView;\n";
  shader.vertexShader = vary + `attribute float crownRoot, crownType;
    uniform vec2 eye, reach;
  ` + shader.vertexShader
    .replace("#include <beginnormal_vertex>", `
      #include <beginnormal_vertex>
      vec3 centre = instanceMatrix[3].xyz;
      vec3 sight = cameraPosition-centre;
      vec3 v = vec3(dot(sight,instanceMatrix[0].xyz)/dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz),
                    dot(sight,instanceMatrix[1].xyz)/dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz),
                    dot(sight,instanceMatrix[2].xyz)/dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz));
      v /= max(.0001,length(v));
      float bearing = dot(v.xz,v.xz)<1.e-9 ? 0. : atan(v.x,v.z);
      vec3 rightAxis = vec3(cos(bearing),0.,-sin(bearing));
      vec3 upAxis = cross(v,rightAxis);
      bool wood = uv.x==.5;
      if (!wood) objectNormal = normalize(.74*vec3(0.,1.,0.)+.25*v+.43*position.x*rightAxis);
      float rise = max(smoothstep(reach.x,reach.y,distance(centre.xz,eye)), ${aerialCoverage});
      vCrownView = vec4(bearing*(4./3.14159265),asin(clamp(v.y,0.,1.))*(6./3.14159265),
                        wood ? -1. : crownType,rise);
    `)
    .replace("#include <begin_vertex>", `
      #include <begin_vertex>
      if (wood) {
        if (position.y < -1.53) transformed.y = crownRoot;
      } else {
        transformed = rightAxis * position.x + upAxis * position.y;
        vColor.rgb *= 1.26+.29*transformed.y;
      }
    `)
    .replace("#include <project_vertex>", `
      #include <project_vertex>
      if (vCrownView.w<=0.) gl_Position=vec4(2.,2.,2.,1.);
    `);
  shader.fragmentShader = vary + `
    uniform sampler2D crownAtlas;
    vec4 sampleCanopy(vec2 cell, vec2 coord, float lod) {
      vec2 page = vec2(mod(cell.x,8.),23.-4.*vCrownView.z-min(3.,cell.y));
      return textureLod(crownAtlas,(page+.02+.96*coord)/vec2(8.,24.),lod);
    }
  ` + shader.fragmentShader
    .replace("#include <map_fragment>", `
      // Complement the street tree's screen-door fade, retaining trunk
      // contact with the ground throughout the whole handoff.
      vec2 footprint = fwidth(vMapUv)*80.;
      float grain = fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
      if (grain >= vCrownView.w) discard;
      if (vCrownView.z>=0.) {
        vec4 mass;
        if (textureSize(crownAtlas,0).x==640) {
          vec2 base = floor(vCrownView.xy), f = fract(vCrownView.xy);
          float lod = clamp(log2(max(.01,max(footprint.x,footprint.y))),0.,3.);
          vec4 a = sampleCanopy(base,vMapUv,lod);
          vec4 b = sampleCanopy(base+vec2(1.,0.),vMapUv,lod);
          vec4 c = sampleCanopy(base+vec2(0.,1.),vMapUv,lod);
          vec4 d = sampleCanopy(base+1.,vMapUv,lod);
          mass = mix(mix(a,b,f.x),mix(c,d,f.x),f.y);
        } else {
          mass = texture2D(map,vMapUv);
        }
        diffuseColor *= mass;
      }
    `)
    .replace("#include <normal_fragment_begin>",
      "#include <normal_fragment_begin>\nnormal *= faceDirection;");
}

const families = { rounded:0, vase:1, spreading:2, plane:2, cone:3, airy:4, compact:5, spire:5, fan:4 };

export function crownSize(tree,describe,wide) {
  const [a,b] = tree;
  const seed = (Math.imul(a,5548321)^Math.imul(b,1216489))>>>0;
  const hue = (seed%863)/863;
  const data = describe?.(tree,2);
  const shape = data?.[6];
  const dims = shape && shapeSize(shape.row,shape.seed,shape.near);
  const radius = dims ? dims.spread.reduce((sum,v)=>sum+v,0)/dims.spread.length : wide;
  const height = dims ? dims.height : 6 + wide*(1.8+.53*hue);
  const tall = dims ? Math.max(1,(height-dims.base)*.5) : (height-6)*.5;
  const kind = families[data?.[4]] ?? [0,1,2,4,5][seed%5];
  const evergreen = kind === 3;
  return { radius:Math.max(radius,1),tall,center:height-tall,hue,kind,
    tint: evergreen ? [ .044,.103,.054 ] :
      [.055+.064*hue,.134+.056*hue,.049-.014*hue] };
}
