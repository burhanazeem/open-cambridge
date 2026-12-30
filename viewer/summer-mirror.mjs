// Only render the part of the mirror that can be sampled by open water.
// Work in local survey feet, matching the draped, level water surfaces.
import * as T from "three";

const tiles = new WeakMap();

// A clump of draped triangles gets a conservative rectangle. Include
// all three corners, including long edges across the 55-foot grid. A
// visible part of a triangle can lie on screen with no vertex in view.
function rectangles(geometry) {
  if (tiles.has(geometry)) return tiles.get(geometry);
  const p = geometry.attributes.position, index = geometry.index;
  const n = index ? index.count : p.count, regions = new Map();
  for (let i=0; i<n; i+=3) {
    const a = index ? index.getX(i) : i;
    const b = i+1<n ? (index ? index.getX(i+1) : i+1) : a;
    const c = i+2<n ? (index ? index.getX(i+2) : i+2) : a;
    const x=p.getX(a), z=p.getZ(a), h=p.getY(a);
    const key = 4096*Math.floor(x/55)+Math.floor(z/55);
    let tile=regions.get(key);
    if (!tile) {
      tile={ x0:x, x1:x, z0:z, z1:z, h };
      regions.set(key,tile);
    }
    tile.x0=Math.min(tile.x0,x,p.getX(b),p.getX(c));
    tile.x1=Math.max(tile.x1,x,p.getX(b),p.getX(c));
    tile.z0=Math.min(tile.z0,z,p.getZ(b),p.getZ(c));
    tile.z1=Math.max(tile.z1,z,p.getZ(b),p.getZ(c));
  }
  const result = [...regions.values()];
  tiles.set(geometry,result);
  return result;
}

// Homogeneous screen coordinates. Clip at the four screen edges before
// dividing by depth, including when the eye sits over the water itself.
// Most tiles are wholly inside or outside and skip polygon clipping.
const clipA = new Float64Array(30), clipB = new Float64Array(30);
function trim(src,dst,n,axis,sign) {
  let m=0, j=n-3;
  let previous=src[j+2]+sign*src[j+axis];
  for (let i=0; i<n; i+=3) {
    const next=src[i+2]+sign*src[i+axis];
    if ((next<0)!==(previous<0)) {
      const t=previous/(previous-next);
      for (let k=0;k<3;k++) dst[m++]=src[j+k]+(src[i+k]-src[j+k])*t;
    }
    if (next>=0) {
      dst[m++]=src[i];
      dst[m++]=src[i+1];
      dst[m++]=src[i+2];
    }
    previous=next;
    j=i;
  }
  return m;
}

function project(tile,e,bounds) {
  let all=15, any=0;
  const h=tile.h;
  for (let j=0;j<12;j+=3) {
    const x = j===0 || j===9 ? tile.x0 : tile.x1;
    const z = j<6 ? tile.z0 : tile.z1;
    const u = clipA[j]   = e[0]*x+e[4]*h+e[8]*z+e[12];
    const v = clipA[j+1] = e[1]*x+e[5]*h+e[9]*z+e[13];
    const w = clipA[j+2] = e[3]*x+e[7]*h+e[11]*z+e[15];
    const code = (u < -w ? 1 : 0) | (u > w ? 2 : 0) | (v < -w ? 4 : 0) | (v > w ? 8 : 0);
    all &= code;
    any |= code;
  }
  if (all) return false;
  let src=clipA, n=12;
  for (let bit=1; bit<=8 && any; bit*=2) {
    if (!(any & bit)) continue;
    const dst = src===clipA ? clipB : clipA;
    n=trim(src,dst,n,bit>=4 ? 1 : 0,bit===1 || bit===4 ? 1 : -1);
    if (n<9) return false;
    src=dst;
  }
  for (let j=0;j<n;j+=3) {
    const x=src[j]/src[j+2], y=src[j+1]/src[j+2];
    bounds.left=Math.min(bounds.left,x);
    bounds.right=Math.max(bounds.right,x);
    bounds.bottom=Math.min(bounds.bottom,y);
    bounds.top=Math.max(bounds.top,y);
  }
  return true;
}

const eyeVP = new T.Matrix4();
export function visibleWater(ground,camera,tier,seconds) {
  const eye=camera.position;
  // Include more of the opposite bank from the air. Fade into the ripple
  // shader's sky at the edge of the budget to avoid a mid-flight pop.
  const reach=tier===2 ? 1500 + Math.min(1000,Math.max(0,eye.y)) : 385;
  let nearest=reach*reach, selected;
  let updated=false;
  for (const mesh of ground.children) {
    if (!mesh.visible || (mesh.name!=="Charles River" && mesh.name!=="Open water below bridges")
        || !mesh.material.uniforms?.mirrorVP) continue;
    if (seconds!=null) mesh.material.uniforms.time.value = seconds;
    // Light mode only needs the shared wave clock and sky optics.
    if (!tier) return {mesh,height:0};
    if (!updated) {
      camera.updateMatrixWorld();
      eyeVP.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
      updated=true;
    }
    const view={mesh,height:0,left:1,right:-1,bottom:1,top:-1};
    for (const tile of rectangles(mesh.geometry)) {
      if (eye.y<=tile.h+.08 || !project(tile,eyeVP.elements,view)) continue;
      const dx=Math.max(0,tile.x0-eye.x,eye.x-tile.x1), dz=Math.max(0,tile.z0-eye.z,eye.z-tile.z1);
      const d=dx*dx+dz*dz;
      if (d<nearest) {
        nearest=d;
        view.height=tile.h;
        selected=view;
      }
    }
  }
  if (!selected) return null;
  selected.strength=tier===2 ? 1-T.MathUtils.smoothstep(Math.sqrt(nearest),.69*reach,reach) : 1;
  if (selected.mesh.name==="Charles River") {
    // Boston continues the river beyond the local drape. Allow the
    // reflected skyline all the way up to the actual rolled horizon.
    const m=camera.matrixWorld.elements, lens=camera.projectionMatrix.elements;
    const horizon=m[5]>.01 ? (m[9]+Math.abs(m[1]/lens[0]))*lens[5]/m[5] : 1;
    selected.top=Math.max(selected.top,Math.min(horizon,1));
  }
  return selected;
}

// The mirrored camera preserves x and reverses screen y at the waterline.
// Crop around that rectangle but retain the original .84 overscan for
// ripples on all four edges. A fixed allocation avoids reallocating color
// and depth buffers as a boat turns. The viewport uses its lower left.
export function cropMirror(target,mirror,bounds,scale) {
  const e=mirror.projectionMatrix.elements;
  const {left,right,top,bottom}=bounds;
  const symmetric = e[8]===0 && e[9]===0;
  const width=symmetric ? Math.min(1,.16+.42*(right-left)) : 1;
  const height=symmetric ? Math.min(1,.16+.42*(top-bottom)) : 1;
  e[0]*=.84/width;
  e[5]*=.84/height;
  if (symmetric) {
    e[8]=.42*(right+left)/width;
    e[9]=-.42*(top+bottom)/height;
  }
  mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert();
  const w=Math.ceil(target.width*width), h=Math.ceil(target.height*height);
  target.viewport.set(0,0,w,h);
  target.scissor.set(0,0,w,h);
  target.scissorTest=true;
  scale.set(w/target.width,h/target.height);
}
