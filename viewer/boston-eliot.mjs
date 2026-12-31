// The 200-foot Boston terrain cells smooth away several feet of the bank
// at Eliot. Refine just the joining road, in the same local feet as the
// lidar deck. Leave the Charles, tunnel and all survey inputs untouched.
import { eliot } from "./eliot-bridge.mjs";

const { from, right, left } = eliot;
const foot = from-150, back = from+45, inner = right-22, outer = left+22;
const height = eliot.deckLevel(from);

function grade([s,o,h]) {
  const across = Math.max(0,right-o,o-left)/22;
  const along = Math.max((from-s)/150,(s-from)/45);
  if (across>=1 || along>=1) return h;
  const fade = t => 1-t*t*(3-2*t);
  // The road surface is just below the measured center. Both sidewalks
  // are half a foot above it. Return to the old surface inside the wall.
  const top = height - .05 + .55*Math.min(1,Math.max(0,-13-o,o-49.5));
  // Immediately behind the joint the bridge itself supports both walks.
  const bank = s>from ? height-.9 : top;
  return h + (bank*10-h)*fade(along)*fade(across);
}

// Split a convex face into strips without moving its outer edges. Vertices
// carry station, lateral offset and the original height in tenths of a foot.
function split(p, axis, cut) {
  const lo = [], hi = [];
  let a = p.at(-1);
  for (const b of p) {
    if ((a[axis]-cut)*(b[axis]-cut)<0) {
      const t = (cut-a[axis])/(b[axis]-a[axis]);
      const v = a.map((x,i)=>i===axis ? cut : x+(b[i]-x)*t);
      lo.push(v);
      hi.push(v);
    }
    if (b[axis]<=cut) lo.push(b);
    if (b[axis]>=cut) hi.push(b);
    a=b;
  }
  return [lo,hi].filter(face=>face.length>=3);
}

export function eliotBank({ points, tris }) {
  const at = points.slice(), faces = [];
  const bounds = [[foot,inner],[foot,outer],[back,inner],[back,outer]].map(p=>eliot.place(...p));
  const xs = bounds.map(p=>p[0]), ys = bounds.map(p=>p[1]);
  const x0=Math.min(...xs), x1=Math.max(...xs), y0=Math.min(...ys), y1=Math.max(...ys);
  const cuts = [
    [foot,foot+30,foot+60,foot+90,foot+120,from,from+.25,from+15,from+30,back],
    [inner,right,-14,-13,16.5,49.5,50.5,left,outer],
  ];
  for (let i=0; i<tris.length; i+=3) {
    const a=tris[i], b=tris[i+1], c=tris[i+2];
    if (Math.max(at[3*a],at[3*b],at[3*c])<x0 || Math.min(at[3*a],at[3*b],at[3*c])>x1 ||
        Math.max(at[3*a+1],at[3*b+1],at[3*c+1])<y0 || Math.min(at[3*a+1],at[3*b+1],at[3*c+1])>y1) {
      faces.push(a,b,c);
      continue;
    }
    let parts = [[a,b,c].map(j=>[...eliot.station(at[3*j],at[3*j+1]),at[3*j+2]])];
    for (let d=0; d<2; d++)
      for (const k of cuts[d]) parts=parts.flatMap(p=>split(p,d,k));
    for (const p of parts) {
      const start = at.length/3;
      for (const v of p) at.push(...eliot.place(v[0],v[1]),grade(v));
      for (let j=2; j<p.length; j++) faces.push(start,start+j-1,start+j);
    }
  }
  return { points:at, tris:faces };
}

// Rendering and the drone use the very same triangles on the ramp.
export function approachHeight(x,y,at,triangles,cells) {
  if (x < -5480 || x > -5200 || y < -2250 || y > -1980) return;
  const [s,o] = eliot.station(x,y);
  if (s<foot || s>back || o<inner || o>outer) return;
  for (const i of cells.get(Math.floor(x/400)+","+Math.floor(y/400)) ?? []) {
    const a=3*triangles[i], b=3*triangles[i+1], c=3*triangles[i+2];
    const side = (p,q) => (at[q]-at[p])*(y-at[p+1])-(at[q+1]-at[p+1])*(x-at[p]);
    const u=side(b,c), v=side(c,a), w=side(a,b);
    if (u>=-1e-6 && v>=-1e-6 && w>=-1e-6 && u+v+w>1e-6)
      return (u*at[a+2]+v*at[b+2]+w*at[c+2])/(10*(u+v+w));
  }
}

// The canopy pass also found narrow vertical returns in the middle of
// the carriageways, and sets of 40, 60 and 80 ft returns beside the fields.
// The aerial survey shows pavement and light standards at these points.
// Keep the stadium poles at the measured centers and heights, with simple
// banks of lamps. Do not change the recorded tree or building arrays.
const road = new Set(["-4354,-1999","-4083,-2395","-4239,-2071","-4065,-2509",
  "-4186,-2132","-4887,-2169","-4265,-1974"]);
const lights = new Set(["-4092,-2742","-4383,-2790","-4042,-2938","-4316,-3048",
  "-4763,-2500","-4547,-2548","-4808,-2696","-4589,-2748","-4667,-2445",
  "-4549,-2472","-4496,-2857","-4429,-2500","-4623,-2933","-4492,-2964",
  "-4650,-3077","-4595,-3053","-4489,-3029","-4538,-3051","-4472,-3084",
  "-4515,-3172","-4621,-3199"]);

export function fieldLights(tile,kit,groundAt) {
  const tops = [];
  return {
    replace(x,y,h) {
      if (x < -4900 || x > -4000 || y < -3210 || y > -1950) return false;
      const key=x+","+y;
      if (road.has(key)) return true;
      if (!lights.has(key) || h<39 || h>82) return false;
      const k=kit(tile(x,y).walls), base=groundAt(x,y), top=base+h;
      const width=h>70 ? 14 : h>50 ? 10 : 7, angle=h>70 ? .26 : h>50 ? -.225 : .26;
      k.turned(x,y,[[.66,base-.9],[.42,top-1]],0x898d88,3);
      const lamp = k.rect(x,y,width,1.65,angle+Math.PI/2);
      // Broad faces on the two sides of the lamp bar, plus its top.
      const corner = (i,z) => [lamp[2*i],z,-lamp[2*i+1]];
      for (const i of [0,2]) k.face([corner(i,top-2.9),corner(i+1,top-2.9),corner(i+1,top),corner(i,top)],0xc8c8bf);
      k.face([0,1,2,3].map(i=>corner(i,top)),0x888a85);
      tops.push([x,y,top,width]);
      return true;
    },
    topAt(x,y) {
      if (x >= -4820 && x <= -4010 && y >= -3210 && y <= -2400)
        for (const [a,b,h,w] of tops)
          if (Math.abs(x-a)<2.6 && Math.abs(y-b)<w/2) return h;
      return -Infinity;
    },
  };
}
