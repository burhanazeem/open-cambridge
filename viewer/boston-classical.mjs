import { front } from "./boston-fronts.mjs";
import { site } from "./boston-site.mjs";

// Both modes need the real colonnades, arches and sash patterns. The
// plain base shell alone would have blank openings in Light.
const stone = 0xeae3d3, white = 0xf8f4e9, ash = 0xaaa8a3, slate = 0x64676c;
const glass = 0x33404b, shadow = 0x28282e, gold = 0xeaba48;
const brick = { style: front.brick, bay: 12.5, floor: 16 };
const plain = { windows: false };

// The two forecourts face opposite directions. +1 is the library lawn, -1 Beacon Street.
function classical(h, side) {
  function facade(points, v, color) {
    const p = points.map(([u, z]) => [u, v, z]);
    h.surface(side > 0 ? p.reverse() : p, color);
  }
  function panel(u, v, width, lo, hi, paint) {
    const a = side*width/2;
    h.strip([u+a,v], [u-a,v], lo, hi, paint);
  }
  function arch(u, v, radius, foot, spring, color) {
    panel(u, v, 2*radius, foot, spring, color);
    const p = (i) => [u + radius*Math.cos(i*Math.PI/6), spring + radius*Math.sin(i*Math.PI/6)];
    for (let i = 0; i < 6; i += 2) facade([[u,spring], p(i), p(i+1), p(i+2)], v, color);
  }
  function columns(centers, v, radius, lo, hi) {
    for (const u of centers) {
      h.k.turned(...h.xy(u,v), [[radius,lo],[.85*radius,hi]], white, h.detailed ? 8 : 6);
      const w = 2.7*radius;
      h.trim(u, v, w, w, hi-1.5, hi, stone);
      h.trim(u, v, w, w, lo, lo+1.6, stone);
    }
  }
  function pediment(width, v, back, lo, ridge, color) {
    const edge = width/2, lip = v + side*.35;
    facade([[-edge,lo],[edge,lo],[0,ridge]], v, stone);
    facade([[-edge+6,lo+1.4],[edge-6,lo+1.4],[0,ridge-2]], lip, color);
    for (const s of [-1,1]) {
      const points = [[s*edge,v,lo],[0,v,ridge],[0,back,ridge],[s*edge,back,lo]];
      h.surface(s*side === 1 ? points : points.reverse(), slate);
      h.k.bar(h.at(s*edge,lip,lo+.3), h.at(0,lip,ridge+.3), 1.2, white);
    }
  }
  function sash(u, v, width, lo, hi, frame = stone) {
    panel(u, v, width, lo, hi, frame);
    panel(u, v+side*.16, width-.85, lo+.5, hi-.5, glass);
    const outside = v+side*.29;
    panel(u, outside, .21, lo+.5, hi-.5, frame);
    for (const f of [.33,.66]) {
      const z = lo+f*(hi-lo);
      panel(u, outside, width-.85, z, z+.21, frame);
    }
  }
  function steps(v, width, lo, hi, count) {
    const depth = 1.14, edge = v+count*side*depth, rise = (hi-lo)/count;
    // Only the tread and the riser show. Continuous side walls close the
    // stringers to the terrain without any buried faces between steps.
    const half = width/2;
    for (let i=0; i<count; i++) {
      const a = edge-i*side*depth, b = a-side*depth;
      const z = lo+(i+1)*rise;
      panel(0, a, width, i ? z-rise : lo-1, z, 0x87878a);
      const x = side*half;
      h.surface([[x,a,z],[-x,a,z],[-x,b,z],[x,b,z]],0xc8c4bd);
    }
    for (const dir of [-1,1]) {
      const x = dir*half;
      const wall = [[x,edge,lo-1],[x,v,lo-1],[x,v,hi],[x,edge,lo+rise]];
      h.surface(dir*side < 0 ? wall : wall.reverse(), 0x87878a);
    }
    for (const x of [-width/2,0,width/2]) {
      const at = i => h.at(x,edge-i*depth*side,lo+rise*(i+1));
      const rail = i => h.at(x,edge-i*depth*side,lo+rise*(i+1)+3.2);
      h.k.bar(rail(0),rail(count-1),.34,shadow);
      for (let i=0; i<count; i+=4) h.k.bar(at(i),rail(i),.32,shadow);
      h.k.bar(at(count-1),rail(count-1),.32,shadow);
    }
  }
  return { panel, arch, columns, pediment, sash, steps };
}

// Baker Library | Bloomberg Center. The ridge, tower and north entrance share an axis.
// The wide, shallow raised area behind the ridge is part of the 2005 addition.
export function baker(context) {
  const h = site(context, -2886.9, -4188.8, -.2564);
  const { slab, trim, k, xy, tops } = h;
  const north = classical(h, 1), south = classical(h, -1);
  const red = 0x8e4d3c;
  // H7QKB supplies the outer walls, hipped roof, and three short steps
  // in the south wall. Only the north portico has close photo coverage.
  slab(0,-39.5,244,131,6,19,0xbaa793,plain);
  slab(0,-39.5,244,131,19,63.6,red,{ ...brick, floor:21, bay:13 });
  trim(0,-39.5,248,134,62,65.2,stone);
  h.hip(0,-39.5,248,132,65.2,79.6,26,slate);
  slab(0,-106,76,4,9,62,red,brick);
  slab(0,-111.5,45,7,10,62,red,{ ...brick, floor:21, bay:15 });
  trim(0,-106,78,6,62,65.2,stone);
  trim(0,-112,47,9,61,66,white,slate);
  south.steps(-115,18,14,18,7);

  // Six shafts above the broad stair. The lawn view shows a green
  // arched doorway, two stories of sash, and four pale spandrels.
  const pitch = 13;
  slab(0,32,73,12,10,19.2,ash,plain);
  north.steps(38,41,13.8,19.2,8);
  north.columns([-2.5,-1.5,-.5,.5,1.5,2.5].map(i=>pitch*i),35.7,1.82,19.2,60);
  trim(0,32,75,14,59.5,65.2,white);
  trim(0,32,77,15,60.7,62.4,stone);
  trim(0,-39.5,246,133,18.4,19.4,stone);
  north.pediment(76,39,0,65.2,79.6,0x718398);
  north.panel(0,26.25,242,19.5,61.86,red);
  for (let i=-2; i<=2; i++) {
    const x = pitch*i;
    north.sash(x,26.51,7.34,43.8,56.62);
    if (!i) continue;
    north.sash(x,26.51,7.4,20.5,36.9);
    north.panel(x,26.73,7.52,38.67,42.28,0xd7cbb7);
    north.panel(x,27,2.09,39.42,41.61,white);
  }
  north.arch(0,26.68,5.05,19.2,37,white);
  north.arch(0,26.91,4.23,19.2,36.36,0x677279);
  north.panel(0,27.08,8.44,19.2,35.94,0x283b37);
  for (const dir of [-1,1]) {
    for (const z of [21,25.4,29.8,34.1])
      north.panel(1.93*dir,27.38,2.47,z,z+1.6,0x9d8051);
    for (let i=0; i<6; i++) {
      const x = dir*(46.1+i*13.4);
      north.sash(x,26.58,6.15,23,36.5);
      north.sash(x,26.58,6.12,44.42,56.22);
    }
    // The 2021 cupola photograph resolves pale ornament on a blue-gray
    // pediment. A shield and two branches stand in for its fine carving.
    for (const [x,z,w] of [[6,70.5,3.2],[10,68.4,3.5],[14,69.23,2.2],[18,67.7,3.5]])
      north.panel(dir*x,39.77,w,z,z+1.48,stone);
    north.panel(dir*5.5,39.77,1.2,67.5,70.7,stone);
  }
  h.surface([[-3.17,39.83,74.1],[3.17,39.83,74.1],[2.57,39.83,69.7],[-2.57,39.83,69.7]],white);
  h.surface([[2.57,39.83,69.7],[0,39.83,67.5],[-2.57,39.83,69.7]],white);
  north.panel(0,40.09,4.4,70.3,73.74,0x923e30);
  for (const u of [-1.3,0,1.3]) north.panel(u,40.26,.65,71.48,72.66,white);

  // The 91.9, 114.7 and 127.9 foot edges are sections of the original
  // octagon. The smaller upper openings show a dark bell behind the piers.
  const center = xy(0,0);
  const tier = (profile, color) => k.turned(...center, profile, color, 8);
  tier([[13.35,78],[13.35,89.7],[14.04,89.7],[14.04,91.9],[9.22,91.9]],stone);
  tier([[9.22,91.9],[9.22,94.35]], white);
  tier([[9.22,94.35],[9.22,111]],0x525555);
  tier([[9.22,111],[9.22,113.5],[10.1,113.5],[10.1,114.7],[5.38,116.5]],white);
  tier([[5.38,116.5],[5.38,126.93]],0x604f39);
  tier([[5.8,126.93],[5.8,127.9]],white);
  for (let j=0; j<8; j++) {
    const a=j*Math.PI/4;
    for (const [r,lo,hi,w] of [[9.27,93.7,111.49,1.85],[5.42,116.45,127.16,1.23]]) {
      const post = z => h.at(r*Math.cos(a),r*Math.sin(a),z);
      k.bar(post(lo),post(hi),w,white);
    }
  }
  if (h.detailed) for (let z=96; z<111; z+=2.25) tier([[9.33,z],[9.33,z+.38]],0x8f9391);
  tier([[5.43,127.9],[3.59,132.03],[.82,132.96],[.35,134.48],[0,134.5]],0xd6a54a);
  tops.push([k.round(...center,13.35,8),134.5]);
}

// State House. The two setback wings, their south returns, and the northern
// extension surround the much smaller red Bulfinch front.
export function stateHouse(context) {
  const h = site(context, 13093.6, -7155.6, .2089);
  const { k, xy, slab, trim, hip, detailed, tops } = h;
  const { columns, panel, arch, pediment, steps, sash } = classical(h, -1);
  // The northeast aerial view and the 1WKHX sections set the rear
  // ridges. The two street photographs give the pale trim and red walls.
  const marble = 0xe5e0d5, red = 0x9f553c, roof = 0x857c76;
  const wings = { bay: 12, floor: 16, style: front.stone };
  slab(0, 245, 170, 340, 69, 165, 0xc2b7a4, wings);
  slab(0, 423, 98, 17, 68, 165, marble, wings);
  slab(89, 197, 10, 98, 71, 165, marble, wings);
  const bow = xy(-80,198);
  context.block(k.round(...bow,42,14), 72, 179, marble, wings);
  k.turned(...bow, [[43,179],[32,185],[0,188.4]], roof, 14);
  hip(0, 245, 172, 340, 165, 178, 24, roof);
  hip(0, 116, 76, 118, 177, 188, 34, slate);
  hip(0, 282, 74, 146, 177, 190, 36, slate);
  for (const s of [-1,1]) {
    slab(s*133.5, 50.5, 97, 47, 71, 165, marble, wings);
    slab(s*200, 13, 36, 150, 71, 165, marble, wings);
    trim(s*133.5, 50.5, 98, 49, 162, 166, white);
    trim(s*200, 13, 39, 152, 162, 166, white);
    hip(s*133.5, 50.5, 96, 45, 166, 176, 22, roof);
    hip(s*200, 13, 35, 148, 166, 175, 17.5, roof);
    trim(s*200, 13, 37, 151, 136, 137.6, stone);
    for (const u of [-16,-5,5,16]) panel(s*200+u, -62.5, 2.2, 137.6, 162, white);
    trim(s*22, 251, 12, 20, 180, 193.6, 0xa49f92);
  }

  slab(0, 23, 170, 106, 70, 103, 0xada9a1, { ...wings, floor: 23 });
  slab(0, 23, 170, 106, 103, 160, red, { ...brick, floor: 27 });
  trim(0, 23, 171, 107, 125.8, 127.2, stone);
  trim(0, 23, 174, 110, 159, 164.9, stone);
  hip(0, 23, 171, 107, 164.9, 178, 21, roof);
  slab(0, -37, 92, 14, 78, 103, ash, plain);
  slab(0, -37, 92, 14, 103, 128, red, plain);
  trim(0, -37, 94, 15, 127, 129.5, stone);
  // Four single inner shafts and two pairs at either end.
  const left = [-43.3,-40.2,-29.6,-26.5,-16.15,-5.38];
  columns([...left,...left.map(u=>-u)],-41.7,1.31,129.5,157.3);
  trim(0, -36, 96, 18, 157, 163.8, stone);
  trim(0, -36, 98, 19, 163.8, 165, white);
  slab(0, 0, 56, 65, 165, 182.7, red, { ...brick, bay: 11.2 });
  pediment(59, -33, 0, 182.7, 191.2, red);
  slab(0, -47, 93, 6, 81, 103, 0x8e8984, plain);
  trim(0,-47,94,7,101.6,103.1,stone);
  steps(-50, 36, 84.8, 103, 29);
  panel(0,-32.88,56,165,182.7,red);
  for (let i=-2; i<=2; i++) {
    const x = i*10.72;
    panel(x,-33.12,9.08,167.5,179.15,stone);
    if (Math.abs(i)===2) arch(x,-33.48,3.14,168,174,glass);
    else sash(x,-33.48,6.97,168.5,177.89);
  }
  trim(0,-35,60,4,164.8,168.4,stone);
  for (let i=-12; i<=12; i++) panel(i*2.25,-37.2,1.2,165.4,167.9,shadow);
  // The 2008 common view resolves seven arches and the pale rosettes
  // between them. The two outer openings sit under the doubled shafts.
  panel(0,-30.43,92,128,158,0x824533);
  for (const x of [-35,-21.32,-10.66,0,10.66,21.32,35]) {
    arch(x,-44.23,4.09,103,118,0x774133);
    arch(x,-44.52,3.57,103,117.58,shadow);
    arch(x,-44.73,2.61,103.31,114.87,0x354449);
    panel(x,-44.94,5.22,112.31,112.79,shadow);
    panel(x,-44.94,.32,103.36,114.87,shadow);
    sash(x,-30.71,6.43,131.72,147.95);
    panel(x,-30.97,7.11,148.23,148.82,white);
    panel(x,-30.91,4.03,151.04,153.47,0x593729);
  }
  for (const x of [-42,-28,-16,-5.35,5.35,16,28,42]) {
    h.surface([[x-1.14,-44.52,122.44],[x,-44.52,121.28],[x+1.14,-44.52,122.44],[x,-44.52,123.6]],stone);
  }
  for (const s of [-1,1]) {
    panel(65*s,-30.26,39,103.3,158.72,red);
    // A concentric brick relieving arch and white fanlight appear in the
    // February 1990 close view. Retain straight sashes one story below.
    for (const u of [52.8,65.3,77.8]) {
      const x = s*u;
      arch(x,-30.45,5.37,130,148,0x773d30);
      arch(x,-30.63,4.76,130,148,red);
      arch(x,-30.79,3.95,129.77,148,stone);
      arch(x,-30.94,3.27,130.5,148,glass);
      panel(x,-31.15,.28,130.5,151.12,stone);
      for (const z of [135.8,141.8,147.51]) panel(x,-31.17,6.57,z,z+.39,white);
      sash(x,-30.53,6.79,106.13,120.5);
    }
    panel(65*s,-30.83,39,125.52,126.2,stone);
  }
  trim(0,-36,99,20,161,162.3,0xafa28f);
  for (let i=-16; i<=16; i++) panel(i*2.8,-45.6,1.1,159,160,0x9b8f7b);

  // Mean radii of the four complete horizontal survey rings in 1WKHX.
  // The central axis is slightly behind the center of the lantern.
  const center = xy(.05,-.76);
  const drum = (profile, paint, n = detailed ? 24 : 16) => k.turned(...center, profile, paint, n);
  drum([[26.23,182],[26.23,190.4],[26.84,191.38]],white);
  const dome = [[26.59,191.38],[25.45,198.5],[23.55,203.4],[20.35,208.2],[15.15,213],[8.59,216.39],[8.14,218.38]];
  drum(dome,gold);
  if (detailed) {
    for (let j=0; j<12; j++) {
      const a = Math.PI*j/6;
      const seam = (i,d) => {
        const [r,z] = dome[i];
        return h.at(.05+(r+.19)*Math.cos(a+d),-.76+(r+.19)*Math.sin(a+d),z);
      };
      for (let i=0; i<dome.length-1; i++)
        k.face([seam(i,-.007),seam(i,.007),seam(i+1,.007),seam(i+1,-.007)],0xffdb83);
    }
  }
  drum([[9,217],[9,219],[7,219]], stone, 12);
  drum([[6.7,219],[6.7,229]], shadow, 12);
  for (let j = 0; j < 8; j++) {
    const p = z => h.at(.05+7.32*Math.cos(j*Math.PI/4),-.76+7.32*Math.sin(j*Math.PI/4),z);
    k.bar(p(219), p(229), 1.4, white);
  }
  drum([[9,229],[9,231],[5,233]], white, 12);
  drum([[5.8,233],[2,236],[1.8,240],[0,241.74]], gold, 12);
  tops.push([k.round(...center,26.5,16),241.74]);
}
