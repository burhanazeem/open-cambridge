// Kenmore Square, in Walk feet. Boston's 3D models supply the roof sections.
// Finishes, the signs' lettering, and the framing members are illustrative.
import { front } from "./boston-fronts.mjs";
import { site } from "./boston-site.mjs";

const slate = 0x414954, steel = 0x6d7781, silver = 0xb3babc, stone = 0xd8c9ae;
const plain = { windows:false, roof:0x87888a };
const glass = { style:front.blue, glass:true, bay:5, floor:14 };

// The fully lit phase on December 12, 2026. Draw in hundredths of a face.
// The housing has a narrow rim. Rows of white tubes continue behind three
// separate fields of orange, red and burgundy.
const radius = 6;
function citgo(c) {
  c.save();
  c.scale(.6,.6);
  const tube = (a,b,x,y,width,paint) => {
    c.beginPath();
    c.moveTo(a,b);
    c.lineTo(x,y);
    c.strokeStyle = paint;
    c.lineWidth = width;
    c.stroke();
  };
  c.beginPath();
  c.roundRect(0,0,100,100,radius/.6);
  c.fillStyle = "#343844";
  c.fill();
  c.beginPath();
  c.roundRect(1,1,98,98,radius/.6-1);
  c.fillStyle = "#b4bdcc";
  c.fill();
  c.clip();
  for (let row=0; row<40; row++) {
    tube(0,1.25+2.5*row,100,1.25+2.5*row,1.98,"#f8fcff");
  }
  const apex = [50,3], joint = [50,47], left = [10,71], right = [90,71];
  function facet(a,b,count,metal,neon) {
    c.beginPath();
    c.moveTo(...a);
    c.lineTo(...b);
    c.lineTo(...joint);
    c.closePath();
    c.fillStyle = metal;
    c.fill();
    c.strokeStyle = "#841f28";
    c.lineWidth = .58;
    c.stroke();
    // Interpolate from the common joint so rows shorten toward it.
    const edge = ([x,y],t) => [x+(joint[0]-x)*t,y+(joint[1]-y)*t];
    for (let j=1; j<count; j++) {
      const t=j/count;
      tube(...edge(a,t),...edge(b,t),.57,neon);
    }
  }
  facet(left,apex,21,"#eb4a20","#ff9f68");
  facet(apex,right,21,"#b71433","#f56866");
  facet(right,left,21,"#b71a27","#ff696a");

  // Short vertical tubes inside the five capitals. Rounded strokes share
  // one bowl, open on the right in C and G.
  function bowl(x) {
    c.moveTo(x+16,77.9);
    c.quadraticCurveTo(x,73.5,x,85);
    c.quadraticCurveTo(x,96.5,x+16,92.1);
    c.lineTo(x+16,88);
    c.quadraticCurveTo(x+4.5,91.1,x+4.5,85);
    c.quadraticCurveTo(x+4.5,78.9,x+16,82);
    c.closePath();
  }
  c.beginPath();
  bowl(11);
  c.rect(30,76.8,4.6,16.5);
  c.rect(37,76.8,14.6,4);
  c.rect(42,80.8,4.6,12.5);
  bowl(53);
  c.rect(61.4,84.2,7.6,3.2);
  c.rect(65.2,87.4,3.8,2.2);
  c.roundRect(72,76.7,17.3,16.7,7.1);
  c.roundRect(76.4,80.6,8.5,8.9,3.6);
  c.fillStyle = "#074690";
  c.fill("evenodd");
  c.clip("evenodd");
  for (let x=11; x<90; x+=1.05) tube(x,76,x,94,.38,"#3ca1d0");
  c.restore();
}

// The 2011 model (28475) places the top of the old 60-foot square sign at
// (4283.45,-10448.95,186.58). Estimate the 2026 move along Beacon Street,
// 120 feet east and 30 feet up. Retain the measured orientation and depth.
function beaconSign(context) {
  const { k, tops, group, sign, hang } = context;
  const angle = .349, nx = Math.cos(angle), ny = Math.sin(angle);
  const h = site(context,4283.45+120*nx,-10448.95+120*ny,angle);
  const mid = 186.6, depth = 5.55;
  const board = sign("Citgo sign",60,60,citgo,{ ppf:12 });
  for (const side of [-1,1]) {
    hang(group,side===1 ? board : board.clone(),...h.xy(side*depth,0),mid,side*nx,side*ny);
  }
  // The post-relocation photographs show this plate below the east face.
  const plate = sign("Kenmore Square",21,3.4,c => {
    c.fillStyle = "#e6e4df";
    c.fillRect(0,0,21,3.4);
    c.fillStyle = "#333b47";
    c.font = "bold 2.25px Arial, Helvetica, sans-serif";
    c.textAlign = "center";
    c.fillText("Kenmore Square",10.5,2.48,19.8);
  },{ ppf:16, glow:.64 });
  hang(group,plate,...h.xy(5,-9),152.6,nx,ny);
  // A narrow lighting rail stands just above each face.
  tops.push([h.rect(0,0,depth*2,60),218.6]);

  // The oblique May 2026 view shows daylight through the truss. Cap
  // the short edge of each face without boxing in the space between them.
  const rim = [];
  const t = 30-radius;
  for (let i=0; i<4; i++) {
    const x=i===0 || i===3 ? t : -t, z=i<2 ? t : -t;
    for (let j=0; j<=4; j++) {
      const a=(i*4+j)*Math.PI/8;
      rim.push([x+radius*Math.cos(a),mid+z+radius*Math.sin(a)]);
    }
  }
  for (let i=0; i<rim.length; i++) {
    const p = rim[i], q = rim[(i+1)%rim.length];
    for (const [a,b] of [[-depth,-4.49],[4.49,depth]])
      h.surface([[a,...p],[a,...q],[b,...q],[b,...p]],slate);
  }

  // Two planes of open steel on a level transfer frame. The feet span
  // the change in height between the upper floor and its roof equipment.
  const bar = (a,b,w,color=slate) => k.bar(h.at(...a),h.at(...b),w,color);
  for (const x of [-5,5]) {
    bar([x,-29,218.4],[x,29,218.4],.4,silver);
    for (let y=-26; y<=26; y+=13) bar([x,y,216.4],[x,y,218.4],.37,steel);
  }
  for (const y of [-29.72,29.72]) {
    for (const x of [-4.65,4.65]) bar([x,y,mid-t],[x,y,mid+t],.44,steel);
    for (let i=0; i<=12; i++) {
      const x=i%2 ? 4.65 : -4.65, z=mid-t+i*t/6;
      bar([-4.65,y,z],[4.65,y,z],.25,steel);
      if (i<12) bar([x,y,z],[-x,y,z+t/6],.31,silver);
    }
  }
  for (let y=-24; y<=24; y+=12) bar([-5,y,mid+29.55],[5,y,mid+29.55],.37,steel);
  for (const x of [-4.2,4.2]) {
    for (const y of [-24,-12,0,12,24])
      bar([x,y,y<0 ? 108.5 : 122.5],[x,y,156.6],.89);
    for (const z of [123,139.5,155.8])
      bar([x,-26,z],[x,26,z],1,steel);
    for (const z of [123,139.5]) for (let y=-24; y<24; y+=12) {
      bar([x,y,z],[x,y+12,z+16.5],.39,steel);
      bar([x,y+12,z],[x,y,z+16.5],.39,steel);
    }
  }
  for (const y of [-24,24]) {
    for (const z of [123,139.5,155.8]) bar([-4.2,y,z],[4.2,y,z],1);
    for (const z of [123,139.5]) bar([-4.2,y,z],[4.2,y,z+16.5],.83,steel);
  }
  // The open maintenance deck and handrails run beneath the panels.
  h.trim(0,0,13,55,133.5,134.6,steel);
  for (const x of [-6,6]) {
    bar([x,-27,137.6],[x,27,137.6],.48,silver);
    for (let y=-27; y<=27; y+=9) bar([x,y,134.6],[x,y,137.6],.42,silver);
  }
}

// A strip on the outside of a counterclockwise edge, in local feet.
function frontage(h,[x,y],[u,v]) {
  const span = Math.hypot(u-x,v-y), c = (u-x)/span, s = (v-y)/span;
  const point = (a,d) => [x+c*a+s*d,y+s*a-c*d];
  const strip = (a,b,lo,hi,paint,d=.35) => h.strip(point(a,d),point(b,d),lo,hi,paint);
  return { span, point, strip };
}

// The November 2025 and September 2026 street views show open metal
// letters above the curved glazing. The crossbar of the H is discontinuous.
function whoop(c) {
  c.beginPath();
  const line = (a,b,x,y) => { c.moveTo(a,b); c.lineTo(x,y); };
  line(1.4,1.05,4,8.52);
  line(4.38,11.55,8.32,1.05);
  line(8.53,5.02,10.12,8.52);
  line(10.61,11.55,14.65,1.05);
  line(17.6,.93,17.6,11.64);
  line(25.9,.93,25.9,11.64);
  line(19.69,6.26,23.88,6.26);
  for (const u of [35.14,49.32]) {
    c.moveTo(u+5.8,6.3);
    c.ellipse(u,6.3,5.8,5.28,0,0,2*Math.PI);
  }
  line(58.73,.94,58.73,11.65);
  c.moveTo(60.98,1.1);
  c.lineTo(63.39,1.1);
  c.bezierCurveTo(68.74,1.1,68.74,8.01,63.39,8.01);
  c.lineTo(60.98,8.01);
  c.strokeStyle = "#394853";
  c.lineWidth = 2.18;
  c.stroke();
  c.strokeStyle = "#fcfcf4";
  c.lineWidth = 1.56;
  c.stroke();
}

function cornerSign({ group, sign }, h) {
  // A circle fitted to the four IC7VE terrace vertices has a 38.7 ft
  // radius. Set the frame just outside the glass and continue its two
  // straight ends along the tangents. Length and height are illustrative.
  const radius = 40.6, halfArc = 22;
  const at = d => {
    const arc = Math.max(-halfArc,Math.min(halfArc,d));
    const a = -2.25+arc/radius, c = Math.cos(a), s = Math.sin(a);
    return [-21.34+radius*c-(d-arc)*s, -19.81+radius*s+(d-arc)*c];
  };
  const mesh = sign("WHOOP",69,12.6,whoop,{ ppf:14, segments:36 });
  const pos = mesh.geometry.attributes.position;
  for (let i=0; i<pos.count; i++) {
    const [u,v] = at(pos.getX(i));
    pos.setXYZ(i,u,pos.getY(i),-v);
  }
  mesh.geometry.computeVertexNormals();
  mesh.position.set(...h.at(0,0,116.3));
  group.add(mesh);
  for (let i=0; i<16; i++) {
    const t = -34.5+i*69/16, p = at(t);
    h.k.bar(h.at(...p,109.68),h.at(...at(t+69/16),109.68),.52,steel);
    if (i%3===0) {
      h.k.bar(h.at(...p,108.32),h.at(...p,109.68),.37,slate);
      h.k.bar(h.at(...p,108.32),h.at(p[0]*.81,p[1]*.81,108.32),.37,slate);
    }
  }
}

// IC7VE. Five floors of broad windows in red tile over the glazed ground
// floor. Three pairs of bays step out toward Commonwealth Avenue.
function commonwealth(context) {
  const h = site(context,4150,-10440);
  const clay = 0xb56754, red = 0xae5d4a;
  const base = [[-81.6,22.3],[-62.7,-40.8],[-57.4,-49.7],[-49.1,-58.3],
    [-40.6,-62.1],[-27.8,-65.7],[-26.2,-60.2],[16.8,-67.2],[18.2,-60.2],
    [61.4,-64.5],[62.1,-57.6],[107.5,-59.4],[65.3,60.1],[-74.2,26.6],
    [-73.6,24.5]];
  const terrace = [[-74.2,26.6],[-57.7,-32.6],[-53.3,-42.6],[-40,-53.1],
    [-27,-58.4],[-24.8,-50.7],[16.5,-58],[18.1,-50],[60.6,-54.5],[61,-49.1],
    [104.6,-50.9],[65.3,60.1]];
  const eighth = [[-70.5,27.5],[-54.6,-23.5],[-49.7,-32.9],[-41.5,-41.4],
    [-32.9,-46.2],[-26,-46.3],[-3.4,-45.6],[12.8,-41.9],[28.8,-36.8],
    [43.8,-29.7],[56.8,-23],[67.9,-15.4],[86,1.7],[65.3,60.1]];
  const volume = (ring,lo,hi,tint,options) => context.block(h.ring(ring),lo,hi,tint,options);
  volume(base,4,25.5,0x415261,{ ...glass, bay:5.5, floor:21.5 });
  volume(base,25.5,96.3,0x7089a1,{ ...glass, bay:4.4, floor:14.16 });
  volume(terrace,96.3,108.6,0x496b80,glass);
  volume(eighth,108.6,123.4,0x47677a,glass);
  volume([[-25,-22.5],[-5,-17.5],[-16,11.6],[-36,7.3]],123.4,133.7,0x86837d,plain);
  volume([[-5,-17.5],[5,-14.9],[-6,13.7],[-16,11.6]],123.4,130.8,silver,plain);

  // Reading clockwise in the two open street views, the broad windows
  // group into three west bays, two on the curve and three pairs east.
  // Blind returns are the short steps in the measured street wall.
  for (let i=0; i<base.length; i++) {
    const { span, strip } = frontage(h,base[i],base[(i+1)%base.length]);
    const tint = i<5 ? clay : red;
    strip(0,span,24.9,25.5,slate);
    strip(0,span,18.83,19.45,steel);
    strip(0,span,10.6,11.44,slate);
    if (span<9) {
      strip(0,span,25.5,96.3,red);
      continue;
    }
    const count = i===0 ? 3 : i<=4 ? 1 : i<=10 ? 2 : Math.max(1,Math.round(span/22));
    const bay = span/count;
    for (let floor=0; floor<=5; floor++) {
      const y = 25.5+floor*(96.3-25.5)/5;
      strip(0,span,Math.max(25.5,y-1.72),Math.min(96.3,y+1.66),tint);
    }
    for (let j=0; j<count; j++) {
      // The two pairs of facets around the bend carry continuous glass.
      const openLeft = j===0 && (i===2 || i===4);
      const openRight = j===count-1 && (i===1 || i===3);
      const left = j*bay, right = (j+1)*bay;
      const u = left+(openLeft ? 0 : 1.87), v = right-(openRight ? 0 : 1.87);
      if (!openLeft) strip(left,u,25.5,96.3,tint,.52);
      if (!openRight) strip(v,right,25.5,96.3,tint,.52);
      const panes = Math.max(2,Math.round((v-u)/4.41));
      for (let k=0; k<panes; k++) {
        const x = u+(v-u)*k/panes;
        strip(x,x+.25,25.5,96.3,0x5c707e,.18);
        strip(x,x+.32,8,24.9,steel,.23);
      }
      if (i<=10) {
        strip(left,left+.52,11,25.5,slate,.54);
        strip(left,left+.36,96.3,99.65,steel);
      }
    }
    if (i<=10) strip(0,span,99.49,99.89,silver);
    strip(0,span,95.92,96.41,steel,.55);
  }
  for (const [outline,lo,hi] of [[terrace,96.3,108.6],[eighth,108.6,123.4]]) {
    for (let i=0; i<outline.length; i++) {
      const { span, strip } = frontage(h,outline[i],outline[(i+1)%outline.length]);
      strip(0,span,hi-1.1,hi,steel);
      strip(0,span,hi-3.45,hi-3.09,slate);
      if (i>8 || !context.detailed) continue;
      const n = Math.ceil(span/5.4);
      for (let j=0; j<n; j++) strip(span*j/n,span*j/n+.17,lo,hi-.83,slate);
    }
  }
  cornerSign(context,h);
}

// Three wide, shallow arches and a stone cornice on the retained portion
// of 660 Beacon (J3ZCV). The old sign stood above the red side elevation.
function historicBeacon(context,h) {
  const footprint = [[-127,-51],[-123,-51],[-123,-53],[-37,-57],[-35,56],
    [-124,65.6],[-123,-29],[-127,-29]];
  const bronze = 0x514b43, brick = 0x995847;
  context.block(h.ring(footprint),4,36,bronze,{ ...glass, floor:16, style:front.dalton });
  context.block(h.ring(footprint),36,93.7,brick,{ style:front.brick, bay:9.4, floor:14,
    sides:[0,0,front.dalton,0,0,0,0,0], roof:0x827b75 });
  const { span, point, strip } = frontage(h,footprint[2],footprint[3]);
  // Set continuous windows behind the stone arches in both modes.
  const glazing = [point(0,.18),point(span,.18),point(span,0),point(0,0)];
  h.k.prism(h.ring(glazing),36,93,0x637d86,{ ...glass, bay:9.45, floor:14.25 });
  for (const z of [36,49,62,75]) strip(0,span,z-1.6,z+1.6,bronze);
  strip(0,span,21.8,24,bronze,.92);
  strip(0,span,22.2,22.6,steel,.98);
  strip(0,span,35,38.5,stone,.7);
  strip(0,span,87.4,93.7,stone);
  strip(0,span,91.8,92.7,0x9a8a75,.65);
  strip(0,span,92.8,93.7,0xe3d9c7,.9);
  for (let i=0; i<3; i++) {
    const mid = (i+.5)*span/3;
    for (const s of [-1,1]) {
      const edge=mid+s*(span/6-1.6);
      strip(edge-1.6,edge+1.6,6,24,bronze,.66);
      strip(edge-1.6,edge+1.6,24,90,stone,.66);
      strip(edge-.65,edge+.65,38,89,0xc9b192,.8);
      strip(edge-1.65,edge+1.65,86.7,88.6,stone,1);
      const post=mid+s*3.6;
      strip(post-.34,post+.34,37,87,bronze,.55);
    }
    // Segmental lintel over the uppermost row of metal sashes.
    const arch = t => [...point(mid+t*(span/6-3.2),.48),87.5-1.8*t*t];
    const cap = ([x,y]) => [x,y,88.5];
    for (let j=-2; j<2; j++) {
      const a=arch(j/2), b=arch((j+1)/2);
      h.surface([a,b,cap(b),cap(a)],stone);
    }
  }
  for (let j=0; j<30; j++) {
    const x = (j+.5)*span/30;
    strip(x-.6,x+.6,90.1,91.4,0xb7a48a,.78);
  }
  for (const i of [0,4,5,6,7]) {
    const wall=frontage(h,footprint[i],footprint[(i+1)%footprint.length]);
    wall.strip(0,wall.span,91.8,93.7,stone);
    wall.strip(0,wall.span,34,36,stone);
    if (i===7) {
      wall.strip(0,wall.span,36,92,stone);
      wall.strip(4,wall.span-4,38,87,bronze,.6);
      for (const z of [49,62,75]) wall.strip(4,wall.span-4,z-1,z+1,0x73695a,.72);
    }
  }
}

// HNZB1. The new portion has a white frame of single and paired panes,
// a glazed setback facing Beacon Street and a screened plant enclosure.
function beacon(context) {
  const h = site(context,4390,-10402,.3655);
  historicBeacon(context,h);
  const outline=[[-37,-57],[-34,-56],[65,-56],[65,56.5],[-35,56]];
  const chalk=0xebe8df, charcoal=0x393b3c;
  context.block(h.ring(outline),4,37.5,charcoal,{ ...glass, floor:16, style:front.dalton });
  context.block(h.ring(outline),37.5,94.5,0x698092,
    { ...glass, bay:7.7, floor:14.25 });
  const upper = [[-34.3,-40.1],[65.5,-42.2],[65.4,56.6],[-32.9,56.7]];
  context.block(h.ring(upper),94.5,108.5,0x3d5260,glass);
  h.slab(15.5,17.5,80,57,108.5,122.5,0x92989b,plain);
  h.trim(16,-42,92,6,106.5,107.5,slate,steel);
  h.trim(15.5,17.5,80.4,57.4,121.4,122.5,silver,0x787e80);
  for (const i of [1,2,3]) {
    const { span, strip } = frontage(h,outline[i],outline[i+1]);
    strip(0,span,21,24.5,charcoal);
    strip(0,span,34,37.6,charcoal);
    for (let j=1; j<12; j++) {
      const x = j*span/12;
      strip(x-.23,x+.23,7,93,0x465461,.2);
    }
    for (let j=0; j<=4; j++) {
      const z=37.5+j*14.25;
      strip(0,span,Math.max(37.5,z-1.34),Math.min(94.5,z+1.34),chalk);
    }
    strip(0,span,92,94.5,chalk);
    for (let j=0; j<3; j++) {
      const u=j*span/3;
      for (const portion of [0,.25,.75]) {
        const x=u+portion*span/3;
        strip(Math.max(0,x-1.26),x+1.26,37.5,94.5,chalk);
      }
      strip(u,u+2.1,10,37.5,charcoal);
    }
    strip(span-1.5,span,37.5,94.5,chalk);
    strip(span-1.5,span,10,37.5,charcoal);
  }
  for (let i=0; i<13; i++) {
    const x=-23+i*6.4;
    h.strip([x,-11.4],[x+.6,-11.4],109,121.4,steel);
    h.strip([x+.6,46.4],[x,46.4],109,121.4,steel);
  }
}

export function kenmore(context) {
  commonwealth(context);
  beacon(context);
  beaconSign(context);
}
