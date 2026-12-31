// The permanent Boylston Street features between Fairfield and Dartmouth.
// Local stations in feet east of Exeter. Positive offsets are north, on
// the side with the two memorials. See boston/streets.md for the survey.
import * as T from "three";
import { pavingGrain } from "./paving-grain.mjs";
import { art } from "./architecture.js";

const x0 = 8835.44, y0 = -10330.25, u = .93801307, v = .34659988;
export const boylston = (s,t) => [x0+s*u-t*v,y0+s*v+t*u];
export const memorials = [-427.4,186.8];
export const finish = 254;

// The north bike lane bends around a brick extension of the sidewalk
// at each site. Keep the marked crossings over the top of this paint.
export function boylstonMarkings(c) {
  c.save();
  c.transform(u,v,-v,u,x0,y0);
  function stroke(points, width, ink, dash = []) {
    c.beginPath();
    c.moveTo(...points[0]);
    for (const p of points.slice(1)) c.lineTo(...p);
    c.lineWidth = width;
    c.strokeStyle = ink;
    c.setLineDash(dash);
    c.stroke();
  }
  const white = "#e9e7d9";
  for (const [start,end,site] of [[-625,-35,memorials[0]],[36,583,memorials[1]]]) {
    // Broad concrete flags flank the asphalt. Their joints stay well
    // below the contrast of the painted lines.
    c.beginPath();
    for (const side of [-1,1]) {
      for (const t of [33,41,49]) {
        c.moveTo(start,side*t);
        c.lineTo(end,side*t);
      }
      for (let x=start+6; x<end; x+=8) {
        c.moveTo(x,side*26.5);
        c.lineTo(x,side*51);
      }
    }
    c.lineWidth = .15;
    c.strokeStyle = "#8f8a80";
    c.stroke();
    stroke([[start,-7.7],[end,-7.7]],.8,white,[10,20]);
    stroke([[start,-18.4],[end,-18.4]],.7,white);
    stroke([[start,3],[end,3]],.7,white);
    const line = [[start,19.8],[site-33,19.8],[site-22,17.7],[site-10,14.2],
      [site,13.1],[site+10,14.2],[site+22,17.7],[site+33,19.8],[end,19.8]];
    stroke(line,6.4,"#90918a");
    stroke(line.slice(1,-1),6.4,"#648662");
    stroke(line.map(([x,y])=>[x,y-3.4]),.69,white);
    stroke([[start,11.5],[site-19,11.5]],.65,white);
    stroke([[site+19,11.5],[end,11.5]],.65,white);
    for (let x=start+5; x<end; x+=21)
      if (Math.abs(x-site)>29) stroke([[x,11.5],[x-5,16.2]],.6,white);
  }
  c.restore();
}

// The two terrain triangles in a complete inland grid square meet along
// its SW–NE diagonal. Follow that split even where the grid bends slightly.
export function streetLevel({box:[west,south],grid:{step,cols,values}}) {
  return (x,y) => {
    const a = (x-west)/step, b = (y-south)/step, i = Math.floor(a), j = Math.floor(b);
    const s = a-i, t = b-j, k = j*cols+i;
    return (values[k]*(1-Math.max(s,t)) + values[k+1]*Math.max(s-t,0) +
      values[k+cols]*Math.max(t-s,0) + values[k+cols+1]*Math.min(s,t))*.1;
  };
}

// The 2025 public-domain orthophoto shows a shallow, symmetric bow in
// the road edge, a straight rear joint and four lantern footings. The
// compass, ring proportions and red running bond follow the 2023 CC BY
// views at 671. The west site borrows those finishes as an estimate.
function paving(c) {
  const curve = () => {
    c.moveTo(-27,.4);
    c.bezierCurveTo(-18,-.9,-11,-6.65,0,-6.65);
    c.bezierCurveTo(11,-6.65,18,-.9,27,.4);
  };
  c.beginPath();
  curve();
  c.lineTo(27,6.2);
  c.lineTo(-27,6.2);
  c.closePath();
  c.clip();
  c.fillStyle="#895d4a";
  c.fillRect(-28,-8,56,16);
  const brick=["#ac6a55","#a7604b","#aa6c59","#b2725d","#a86352","#af6a51"];
  for (let i=0;i<38;i++) for (let j=-26;j<26;j++) {
    c.fillStyle=brick[(29*i+7*j*j+Math.abs(j*i))%brick.length];
    c.fillRect(j*1.12+(i%2)*.56,-7+i*.365,1.083,.338);
  }
  c.beginPath();
  curve();
  c.strokeStyle="#c3bcb2";
  c.lineWidth=.85;
  c.stroke();
  c.rotate(-Math.atan2(v,u));
  const disk=(r,ink)=>{
    c.beginPath();
    c.arc(0,0,r,0,2*Math.PI);
    c.fillStyle=ink;
    c.fill();
  };
  disk(5.96,"#957e5d");
  disk(5.76,"#c5c2bd");
  const compass=(a,b,tone)=>{
    c.beginPath();
    c.moveTo(a,0);
    c.quadraticCurveTo(a*.36,b*.21,0,b);
    c.quadraticCurveTo(-a*.36,b*.21,-a,0);
    c.quadraticCurveTo(-a*.36,-b*.21,0,-b);
    c.quadraticCurveTo(a*.36,-b*.21,a,0);
    c.fillStyle=tone;
    c.fill();
  };
  compass(10.72,6.46,"#686867");
  compass(7.97,5.26,"#c4c2bd");
  c.strokeStyle="#827f7b";
  c.lineWidth=.026;
  c.beginPath();
  for (let i=-3;i<=3;i++) {
    const x=i*1.5,z=Math.sqrt(5.74**2-x*x);
    c.moveTo(x,-z);
    c.lineTo(x,z);
    c.moveTo(-z,x);
    c.lineTo(z,x);
  }
  c.stroke();
  for (const radius of [8.7,5.32,8.7,5.32]) {
    c.fillStyle="#b49b73";
    c.beginPath();
    c.moveTo(0,-.34);
    c.lineTo(radius-.89,-.34);
    c.lineTo(radius,0);
    c.lineTo(radius-.89,.34);
    c.lineTo(0,.34);
    c.fill();
    c.rotate(Math.PI/2);
  }
  disk(2.55,"#374e49");
  disk(2.50,"#649083");
  disk(2.16,"#605852");
  for (let j=0;j<4;j++) {
    c.rotate(Math.PI/2);
    c.save();
    c.translate(1.04,1.04);
    disk(.125,"#3c3734");
    disk(.078,"#efe8d9");
    c.restore();
  }
}

// The broad blue FINISH and the smaller line above it recur on both
// surveyed paint schemes. Omit the race number and changing sponsors.
export function finishPaint(c) {
  const blue = "#087caf", yellow = "#ffbe39";
  c.fillStyle = blue;
  c.fillRect(-24.5,-3.5,49,7);
  c.fillStyle = yellow;
  c.fillRect(-17,-3.5,34,7);
  c.textAlign = "center";
  c.textBaseline = "middle";
  function lettering(text,size,width,y) {
    c.font = "900 "+size+"px Arial, Helvetica, sans-serif";
    c.save();
    c.fillStyle = blue;
    c.scale(width/c.measureText(text).width,-1);
    c.fillText(text,0,-y);
    c.restore();
  }
  lettering("BOSTON MARATHON",1.46,25.4,2.44);
  lettering("FINISH",5.55,30.7,-.7);
  for (const x of [-20.75,20.75]) {
    c.save();
    c.translate(x,0);
    c.beginPath();
    c.arc(0,0,2.49,0,Math.PI*2);
    c.strokeStyle = yellow;
    c.lineWidth = .16;
    c.stroke();
    // Simplified side profile of the race's unicorn.
    c.beginPath();
    c.moveTo(-1,-1.46);
    for (const p of [[-1.2,.24],[-.85,.95],[-.92,1.49],[-.26,1],[1.49,1.68],
      [.56,.75],[1.44,-.41],[1.17,-.81],[.35,-.38],[-.24,-.51],[.34,-1.46]])
      c.lineTo(...p);
    c.closePath();
    c.fill();
    c.restore();
  }
}

// A small opaque, cut-out decal. Nothing between the line and the two
// memorials covers the street or changes the drone's clearance.
function decal(width,depth,draw,hazy) {
  let map = null;
  if (typeof document !== "undefined") {
    const canvas = document.createElement("canvas"), scale = 20;
    canvas.width = width*scale;
    canvas.height = depth*scale;
    const c = canvas.getContext("2d");
    c.setTransform(scale,0,0,-scale,canvas.width/2,canvas.height/2);
    draw(c);
    map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 8;
  }
  return hazy(new T.MeshLambertMaterial({ map,alphaTest:.5,polygonOffset:true,
    polygonOffsetFactor:-1,polygonOffsetUnits:-1 }), "boylston-paint");
}

function inlay(name, level, paint, width, depth, station, side, turned = false) {
  const g = new T.PlaneGeometry(width,depth,Math.ceil(width/3),Math.ceil(depth/3));
  const pos = g.attributes.position;
  for (let i=0; i<pos.count; i++) {
    const a = pos.getX(i), b = pos.getY(i);
    const [x,y] = boylston(station+(turned?b:a),side+(turned?-a:b));
    pos.setXYZ(i,x,level(x,y)+.034,-y);
  }
  g.computeVertexNormals();
  const mesh = new T.Mesh(g,paint);
  mesh.name = name;
  return mesh;
}

const bronze = 0x48372c, patina = 0x5f8d80, blue = 0x98a9cf;

// Local offsets from each inlay, fitted to the four dark bases at
// the southern edge of each 2025 brick pad. Heights are illustrative.
export const lanterns = [[-15.8,-2.16],[-8.26,-4.41],[8.23,-4.41],[15.83,-2.16]];
const lampHeight = 15.9;
function lantern(k,x,y,z) {
  k.turned(x,y,[[.65,z-.12],[.65,z+.24],[.55,z+.35],[.5,z+.39],
    [.44,z+.52],[.44,z+2.9],[.51,z+3.12],[.38,z+3.22]],bronze,10);
  k.turned(x,y,[[.54,z+.41],[.54,z+.49]],patina,10);
  k.turned(x,y,[[.32,z+3.19],[.268,z+13],[.215,z+15.24],[.06,z+15.67]],blue,10);
  for (const dir of [-1,1]) for (let n=0;n<3;n++) {
    const at=(j,d)=>{
      const t=j/22,a=dir*8.28*t+n*Math.PI*2/3+d;
      const r=.417-.141*t+dir*.009;
      return [x+r*Math.cos(a),z+3.10+t*(lampHeight-3.1),-y-r*Math.sin(a)];
    };
    for (let j=0;j<22;j++) k.face([at(j,-.163),at(j,.163),at(j+1,.163),at(j+1,-.163)],bronze);
  }
}

// Angular blocks cut on the bias, with two narrow patinated metal
// bands. The eastern marker is the model for both western stones.
function granite(k,station,offset,base,width,turn) {
  const point=(x,y,h)=>{
    const [a,b]=boylston(station+x*Math.cos(turn)-y*Math.sin(turn),offset+x*Math.sin(turn)+y*Math.cos(turn));
    return [a,base+h,-b];
  };
  const plan=[[-.56,-.47],[.38,-.56],[.53,.29],[.22,.59],[-.42,.49]];
  const course=(h,r,cut=0)=>plan.map(([x,y])=>point(x*width*r,y*r,h+cut*y));
  const side=(lo,hi,color)=>{
    for (let i=0;i<plan.length;i++) {
      const j=(i+1)%plan.length;
      k.face([lo[i],lo[j],hi[j],hi[i]],color);
    }
  };
  const top=course(4.19,1,1.28),cap=course(4.235,1.02,1.28);
  side(course(-.09,1.07),top,0xc7bda9);
  for (const h of [1.04,1.94]) side(course(h,1.09),course(h+.192,1.09),patina);
  side(top,cap,bronze);
  k.face(cap.slice(0,4),patina);
  k.face([cap[0],cap[3],cap[4]],patina);
}

function fixtures(hazy) {
  return hazy(new T.MeshLambertMaterial({ vertexColors:true,side:T.DoubleSide }),"boylston-bronze",shader=>{
    shader.uniforms.memorialLight = art.glow;
    shader.uniforms.memorialGrain = { value:pavingGrain() };
    shader.fragmentShader = "uniform float memorialLight; uniform sampler2D memorialGrain;\n" +
      shader.fragmentShader.replace("#include <emissivemap_fragment>", `
        #include <emissivemap_fragment>
        vec3 p = cameraPosition - vViewPosition * mat3(viewMatrix);
        vec2 uv = vec2(p.x + .73*p.z,p.y+.3*p.z);
        vec3 grit = texture2D(memorialGrain,uv*.21).rgb;
        vec3 fleck = texture2D(memorialGrain,uv*.9).rgb;
        float glass = smoothstep(.11,.31,diffuseColor.b - diffuseColor.r);
        float grain = 1. + .74*(grit.r-.47) + 1.13*(fleck.r-.47) + .43*(grit.b-.51);
        diffuseColor.rgb *= mix(grain,1.,glass);
        totalEmissiveRadiance += glass * (.025 + .95*memorialLight) * vec3(.16,.31,1.);
      `);
  });
}

export function marathon({ data, group, batch, kit, hazy }) {
  const level = streetLevel(data), tops = [];
  const tile = decal(54,14,paving,hazy);
  group.add(inlay("Boston Marathon finish line",level,decal(49,7,finishPaint,hazy),49,7,finish,0,true));
  for (const site of memorials) {
    const label = site > 0 ? "671 Boylston" : "755 Boylston";
    group.add(inlay(label + " paving",level,tile,54,14,site,23.6));
    const b = batch(), k = kit(b);
    for (const [ds,dt] of lanterns) {
      const [x,y] = boylston(site+ds,23.6+dt), z = level(x,y);
      lantern(k,x,y,z);
      tops.push([x,y,z+lampHeight,.66]);
    }
    for (const shift of site>0 ? [0] : [-.78,.78]) {
      const [x,y] = boylston(site+shift,23.6), z=level(x,y);
      granite(k,site+shift,23.6,z,shift ? 1.18 : 1.55,-Math.atan2(v,u));
      tops.push([x,y,z+4.99,shift ? .93 : 1.08]);
    }
    const mesh = b.mesh(fixtures(hazy));
    mesh.name = "Boston Marathon memorial at " + label;
    group.add(mesh);
  }
  return (x,y) => {
    let top = -Infinity;
    for (const [a,b,h,r] of tops)
      if ((x-a)**2+(y-b)**2 < r*r) top = Math.max(top,h);
    return top;
  };
}
