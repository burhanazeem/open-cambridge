// Illustrative palettes. Use the same contrasting finishes for the entry,
// gable joinery and sash trim. Shades are not sampled from photographs.
import * as T from "three";
import { shadeArchitecture } from "./architecture.js";
const palette = colors => colors.split(" ").map(s=>s.split("/").map(c=>"#"+c));
const period = palette("8baaaa/f6e8cd/613a33 c18c62/ffedcb/3c5550 688292/fff4df/713d38 e8c489/fff5df/35534d ac6e5b/f4dec3/3a4846 b7b393/fbefd4/4e5549 a2aca9/fdf4e1/274650 87947c/fff1d6/723d37 d8d2bf/fbf8ec/3b5262 677d73/f2e5d1/3a3133");
const classical = palette("ece6d7/fff9ea/263d39 d6bd8d/fff6e8/393f41 c5c8c3/f7f6ea/254254 e9e4d9/fffdf0/80352b a2acab/f6eee4/303e44 b8b49d/f6f3e8/3d4a41");
const shakes = palette("a29a88/f3f0e5/394c55 849298/efe7da/743e31 bba58b/fcf2dc/354e43 c4c2bb/fff8e9/344558 788383/eee8dd/512f2d 9d978c/f3efdd/2d4842");
const brick = ["#f1d9ca","#dee0e2","#f0ebe0","#efd3bf","#ddc5bf","#ffe6c6"];
export function homePalette(b, style) {
  if (style.customPaint) return;
  const index = style.seed>>>12;
  if (style.kind === "brick") {
    style.masonry = brick[index % brick.length];
    if (style.year && style.year < 1940) style.trim = "#e6d6bf";
    return;
  }
  if (style.kind !== "wood") return;
  let set;
  if (/COLONIAL|GARRISON|CAPE/.test(style.style)) set = classical;
  else if (/VICTORIAN|DECKER|OLD STYLE/.test(style.style) && style.year < 1945) set = period;
  else if (b[7]?.[0] === "shingle") set = shakes;
  if (set) [style.wall, style.trim, style.accent] = set[index % set.length];
}

// A nine-foot tile with sixteen courses of staggered cedar shakes. Bright
// cut ends and narrow shadow lines follow the joints. No DOM needed.
let cedar;
export function cedarShingles() {
  if (cedar) return cedar;
  const n=512, data=new Uint8Array(n*n*4);
  let seed=7913;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for (let y=0;y<n;y+=32) {
    const start=Math.floor(random()*45);
    for (let left=0;left<n;) {
      let w=Math.floor(18+random()*30);
      if (n-left-w < 16) w=n-left;
      const base=208+random()*38;
      for (let dx=0;dx<w;dx++) {
        const grain=random()*12-6;
        for (let dy=0;dy<32;dy++) {
          const i=4*((y+dy)*n+((start+left+dx)%n));
          const shade=dx===0 ? .55 : dy===31 ? .47 : dy>27 ? .78 : dy===0 ? 1.14 :
            dx===1 ? .87 : 1-dy*.003;
          const v=Math.min(255,Math.round((base+grain+random()*8-4)*shade));
          data[i]=data[i+1]=data[i+2]=v;
          data[i+3]=255;
        }
      }
      left+=w;
    }
  }
  const map=new T.DataTexture(data,n,n);
  map.colorSpace=T.SRGBColorSpace;
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.generateMipmaps=true;
  map.anisotropy=4;
  map.minFilter=T.LinearMipmapLinearFilter;
  map.magFilter=T.LinearFilter;
  map.needsUpdate=true;
  cedar=shadeArchitecture(new T.MeshLambertMaterial({map,side:T.DoubleSide,vertexColors:true}));
  cedar.name="Painted cedar shakes";
  cedar.userData.shared=true;
  return cedar;
}

// Smooth modern brick, one course every four inches and one unit every
// eight. Sixteen courses of running bond repeat every 5 ft 4 in. Joints
// are thin and close to the color of the units, with a few flecked or
// slightly darker units. A soldier course stands the same units on end.
export const SMOOTH_BRICK=16/3;
const smooth=[];
export function smoothBrick(soldier=false) {
  if (smooth[+soldier]) return smooth[+soldier];
  const n=512, long=64, short=32, data=new Uint8Array(n*n*4);
  let seed=1916;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const tones=Array.from({length:128},()=>random()<.05 ? 205+random()*10 : 224+random()*13);
  const [wide,high]=soldier ? [short,long] : [long,short];
  for (let y=0;y<n;y++) for (let x=0;x<n;x++) {
    const course=Math.floor(y/high), shift=!soldier && course%2 ? wide/2 : 0;
    const across=(x+shift)%n, dx=across%wide, dy=y%high;
    const joint=dx<3 || dy<3, edge=dx===3 || dy===3 || dx===wide-1;
    const tone=tones[(course*(n/wide)+Math.floor(across/wide))%128];
    const fleck=random()<.012 ? .8 : 1;
    const v=joint ? 176+random()*10 : tone*(edge ? .95 : 1)*fleck+random()*8-4;
    const i=4*(y*n+x);
    data[i]=data[i+1]=data[i+2]=Math.max(0,Math.min(255,Math.round(v)));
    data[i+3]=255;
  }
  const map=new T.DataTexture(data,n,n);
  map.colorSpace=T.SRGBColorSpace;
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.generateMipmaps=true;
  map.anisotropy=8;
  map.minFilter=T.LinearMipmapLinearFilter;
  map.magFilter=T.LinearFilter;
  map.needsUpdate=true;
  const mat=shadeArchitecture(new T.MeshLambertMaterial({map,side:T.DoubleSide,vertexColors:true}));
  mat.name=soldier ? "Smooth brick, soldier course" : "Smooth brick";
  mat.userData.shared=true;
  return smooth[+soldier]=mat;
}

// Factory seams belong on membranes and rolled roofs. Gravel has a finer,
// isotropic grain. Avoid showing courses of asphalt shingles on either.
const flatMaps=new Map();
export function flatCover(b, illustratedFlat = false) {
  const cover=b[8]?.[1];
  const kind = ["membrane","gravel","rolled"].includes(cover) ? cover :
    !cover && (b[8]?.[0]==="flat" || illustratedFlat) ? "membrane" : null;
  if(!kind)return null;
  if(flatMaps.has(kind))return flatMaps.get(kind);
  const size=256;
  const bytes=new Uint8Array(size*size*4);
  let seed=19;
  for(let y=0;y<size;y++)for(let x=0;x<size;x++) {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const noise=seed/4294967296-.5, offset=(x+y*size)*4;
    const phase=x%(kind==="rolled"?64:128);
    const shade=kind==="gravel" ? 174+noise*88 :
      (phase<2 ? 155 : phase===2 ? 219 : 196)+noise*14+(x>=128?3:-3);
    const v=Math.round(shade);
    bytes.set([v,v,v,255],offset);
  }
  const map=new T.DataTexture(bytes,size,size);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.magFilter=T.LinearFilter;
  map.minFilter=T.LinearMipmapLinearFilter;
  map.generateMipmaps=true;
  map.colorSpace=T.SRGBColorSpace;
  map.needsUpdate=true;
  const mat=shadeArchitecture(new T.MeshLambertMaterial({map,side:T.DoubleSide,vertexColors:true}), "wall", "flat");
  mat.name="Flat roof "+kind;
  mat.userData.shared=true;
  flatMaps.set(kind,mat);
  return mat;
}
