// Street-scale illustrations, feet. +Z forward, -X curb side on the bus.
// Bake the hardware into one indexed mesh per silhouette, shared across reports.
import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

const rubber=0x171c22, recess=0x0c141b, metal=0x9aa6ac, rim=0xd3d8d7, shadow=0x44505b,
  white=0xf1f2ef, gold=0xffbf14, amber=0xff8717, ruby=0xda1920, lamp=0xffffdc;
const both=[-1,1];
const panes=new Set([0x587585,0x43616e,0x496579,0x537083,0x324557,0x486072,0x557485,0x516c7e]);
function workshop(){
  const finishCodes=[],pos=[],normal=[],colors=[],indices=[], tint=new T.Color();
  function add(g,x,y,z,c,fade=1){
    const base=pos.length/3,p=g.attributes.position,n=g.attributes.normal;
    tint.set(c);
    const code=panes.has(c)?1:c===amber||c===ruby||c===lamp?2:0;
    g.computeBoundingBox();
    const h=g.boundingBox.max.y-g.boundingBox.min.y || 1;
    for(let i=0;i<p.count;i++){
      const gain=fade+(1-fade)*(p.getY(i)-g.boundingBox.min.y)/h;
      pos.push(p.getX(i)+x,p.getY(i)+y,p.getZ(i)+z);
      normal.push(n.getX(i),n.getY(i),n.getZ(i));
      finishCodes.push(code);
      colors.push(tint.r*gain,tint.g*gain,tint.b*gain);
    }
    if(g.index) for(const i of g.index.array) indices.push(base+i);
    else for(let i=0;i<p.count;i++) indices.push(base+i);
    g.dispose();
  }
  function box(x,y,z,w,h,d,c,r=0,fade=1){
    add(r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d),x,y,z,c,fade);
  }
  function rod(a,b,r,c,n=6){
    const u=new T.Vector3(...a),v=new T.Vector3(...b),mid=u.clone().lerp(v,.5);
    const g=new T.CylinderGeometry(r,r,u.distanceTo(v),n);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.sub(u).normalize()));
    add(g,...mid.toArray(),c);
  }
  function disc(x,y,z,r,d,c,axis="x",n=20){
    const g=new T.CylinderGeometry(r,r,d,n);
    if(axis==="x")g.rotateZ(Math.PI/2);
    if(axis==="z")g.rotateX(Math.PI/2);
    add(g,x,y,z,c);
  }
  function roundel(x,y,z,s,axis="x"){
    const end=axis==="z",dx=end?0:s,dz=end?s:0;
    disc(x,y,z,.61,.035,recess,axis,32);
    disc(x+.021*dx,y,z+.021*dz,.55,.02,white,axis,32);
    for(const [dy,w,h] of [[.22,.81,.17],[-.1,.18,.54]])
      box(x+.04*dx,y+dy,z+.04*dz,end?w:.025,h,end?.025:w,recess);
  }
  function finish(){
    const g=new T.BufferGeometry();
    for(const [key,list] of [["position",pos],["normal",normal],["color",colors]])
      g.setAttribute(key,new T.Float32BufferAttribute(list,3));
    g.setAttribute("finish",new T.Uint8BufferAttribute(finishCodes,1));
    g.setIndex(indices);g.computeBoundingSphere();
    return g;
  }
  return {box,disc,rod,roundel,finish};
}

export function busGeometry(){
  const {box,disc,rod,roundel,finish}=workshop();
  // Rounded coachwork over a dark inset chassis. Break the skirts around the tires.
  box(0,2.05,0,7.1,2.5,38.9,rubber,.32);
  box(0,6.22,0,8.44,6.28,39.66,white,.48,.71);
  box(0,6.66,0,8.5,4.7,39.76,recess,.43);
  box(0,4.18,0,8.48,.39,39.72,rubber,.13);
  box(0,3.58,0,8.49,.94,39.74,gold,.16,.82);
  box(0,9.31,0,8.42,.94,39.56,gold,.38);
  box(0,9.76,-1.9,7.8,.48,34.5,white,.21);
  box(0,10.24,-11,7.44,1.12,14.2,metal,.42);
  box(0,10.28,3.4,6.94,.97,13.8,white,.39);
  for(const z of [-15,-11,-7]){
    disc(0,10.81,z,1.75,.07,shadow,"y",28);
    disc(0,10.86,z,1.5,.06,rubber,"y",28);
    for(let i=-4;i<=4;i++)box(i*.3,10.91,z,.054,.055,2*Math.sqrt(2.25-(i*.3)**2),metal);
  }
  for(const s of both){
    const side=(z,y,w,h,c,f=0,d=.044,r=0,fade=1)=>box(s*(4.23+f),y,z,d,h,w,c,r,fade);
    for(const [z,l] of [[-16.95,5.5],[.6,21.6],[17.5,4.4]]){
      side(z,2.19,l,2.06,white,-.145,.29,.12,.68);
      side(z,1.18,l,.19,rubber,-.08,.14);
    }
    for(const z of [-12.2,13.25]){
      disc(s*3.8,1.68,z,1.96,.72,recess);
      disc(s*3.87,1.68,z,1.67,.79,rubber,"x",32);
      disc(s*4.28,1.68,z,1.04,.06,metal,"x",28);
      disc(s*4.32,1.68,z,.87,.08,z<0?shadow:rim);
      disc(s*4.39,1.68,z,.43,.14,metal);
      for(let i=0;i<10;i++){
        const a=i*Math.PI/5;
        disc(s*4.37,1.68+.71*Math.cos(a),z+.71*Math.sin(a),.108,.055,recess,"x",7);
        disc(s*4.48,1.68+.34*Math.cos(a),z+.34*Math.sin(a),.049,.05,rim,"x",6);
      }
      for(let i=0;i<14;i++){
        const pt=a=>[s*4.23,1.68+1.91*Math.sin(a),z+1.91*Math.cos(a)];
        rod(pt(i*Math.PI/14),pt((i+1)*Math.PI/14),.088,shadow);
      }
    }
    const bays=s<0?[[-13.42,4.6],[-8.72,4.3],[-.17,4.25],[4.32,4.26],[8.83,4.25],[13.1,3.8]]:
      Array.from({length:8},(_,i)=>[-13.48+i*4.32,4.09]);
    for(const [z,w] of bays){
      side(z,6.62,w,3.85,0x587585,.034,.096,.047,.14);
      side(z,7.63,w,.102,rubber,.09);
      side(z,6.17,w-.19,.075,0x47616b,.085);
      side(z-w*.44,6.04,.085,2.47,0x354c5b,.084);
      side(z-w*.5,2.28,.028,1.53,metal);
    }
    for(let i=0;i<14;i++)side(-17.66,5.05+i*.223,3.08,.092,shadow,.04);
    for(let i=0;i<9;i++)side(-12.6+i*.92,10.25,.39,.53,shadow,-.49);
    for(const z of [-18.9,-8.6,8.9,18.9])side(z,3.72,.41,.16,amber,.04);
    if(s<0){
      side(11.34,8.08,7.09,1.07,recess,.16);
      for(const z of [17.39,-4.52]){
        side(z,4.93,4.12,8.24,rubber,.026,.13,.06);
        for(const t of both){
          side(z+t*.98,4.91,1.86,7.63,shadow,.1);
          side(z+t*.98,5.21,1.57,6.57,0x43616e,.14,.08,.035,.16);
          side(z+t*.98,4.23,1.66,.14,rubber,.19);
          side(z+t*.24,4.14,.08,2.81,gold,.2);
        }
        side(z,1.02,3.98,.13,gold,.12);
      }
    }
    roundel(s*4.27,2.22,8.35,s);
    // Mirror stalk, housing and silvered back.
    rod([s*3.9,8.54,19.36],[s*5.04,8.17,19.85],.087,rubber);
    rod([s*5.04,8.17,19.85],[s*5.04,7.29,19.85],.075,rubber);
    box(s*5.04,7.06,19.85,.78,1.42,.37,rubber,.15);
    box(s*5.04,7.06,19.651,.61,1.22,.042,metal);
    // Curved black mask around two windscreens, wipers and lamp clusters.
    box(s*1.91,5.7,19.87,3.72,4.12,.112,0x496579,.054,.13);
    rod([s*1.23,3.63,19.96],[s*2.61,5.09,19.96],.054,rubber);
    rod([s*1.51,4.39,19.97],[s*3.47,5.66,19.97],.044,recess);
    box(s*3.34,2.65,19.82,1.27,.97,.24,rubber,.11);
    for(const x of [3.04,3.58])disc(s*x,2.66,19.97,.218,.076,lamp,"z");
    box(s*3.36,3.31,19.91,1.03,.16,.08,amber);
    box(s*3.55,4.65,-19.84,.72,4.35,.12,rubber);
    for(let j=0;j<5;j++)disc(s*3.55,3.1+j*.77,-19.93,.255,.1,[ruby,white,ruby,amber,ruby][j],"z");
  }
  for(const s of both){
    box(0,1.61,s*19.68,8.37,.85,.64,rubber,.24);
    for(const x of [-3.48,-.64,0,.64,3.48])box(x,9.27,s*19.798,.32,.16,.089,s>0?amber:ruby);
  }
  box(0,2.65,19.78,5.18,1.22,.31,white,.14);
  roundel(0,2.82,19.95,1,"z");
  box(0,4.88,-19.81,6.24,5.69,.16,white);
  for(let i=0;i<11;i++)box(0,2.48+i*.195,-19.92,5.64,.103,.09,shadow);
  box(0,7.76,-19.9,3.7,1.24,.06,recess);
  // Folded bicycle carrier.
  for(const x of [-2.34,-1.86,1.86,2.34])rod([x,1.59,20],[x,3.16,20.48],.064,shadow);
  for(const y of [1.75,2.11,3.12])rod([-2.53,y,20.45],[2.53,y,20.45],.072,metal);
  return finish();
}

export function busSign(route,vehicle){
  const directions=new Set((route?.patterns||[]).filter(p=>p.direction===vehicle.direction).map(p=>p.toward));
  const toward=directions.size===1?[...directions][0]:null;
  return [route?.name||vehicle.route,toward].filter(Boolean).join("  ").toUpperCase();
}

// Reference families follow the fleet dimensions in walk-trains.js. A live
// position doesn't identify every car, so omit individual car numbers.
export function railGeometry(spec,variant="car",route="Green-D"){
  const {box,disc,rod,roundel,finish}=workshop();
  const engine=variant==="loco", tram=!!spec.pantograph, coach=!!spec.lead&&!engine;
  const look=engine?{...spec,...spec.lead}:spec;
  const half=look.length/2,w=look.width/2,h=engine?14.1:coach?14.9:tram?10.55:11.93;
  const paint=Number.parseInt(look.stripe.slice(1),16),body=engine?0x682961:tram?white:0xc2cacf;
  const floor=tram?1.42:3,cap=half-.34;
  const cab=s=>engine?s===1:!coach&&(variant==="single"||variant===(s>0?"head":"tail"));
  box(0,2.22,0,w*1.57,1.21,2*half-3,shadow,.35,.46);
  box(0,(floor+h)/2,0,w*2-.17,h-floor,2*cap,body,.51,.67);
  box(0,h-.05,0,w*1.86,.69,2*cap-.84,metal,.33);
  for(const s of both){
    const end=s*half;
    const nose=cab(s),light=s>0?lamp:ruby;
    const face=(x,y,width,height,color,depth=.14,offset=.14,r=0,fade=1)=>
      box(x,y,end-s*offset,width,height,depth,color,r,fade);
    face(0,(h+floor)/2,2*w-.64,h-floor-.27,nose?paint:shadow,.37,.34,.16);
    face(0,2.12,1.3,.77,shadow,.93,.465);
    if(nose){
      face(0,h-3.22,2*w-.87,5.76,recess,.164,.137,.079);
      for(const t of both){
        const a=t*w*.55;
        face(a,h-3.26,w*.68,3.57,0x537083,.09,.07,.044,.12);
        rod([a-.73,h-4.89,end-s*.016],[a+.71,h-3.41,end-s*.016],.044,rubber);
        face(a,floor+1.47,1.89,.79,rubber,.17,.102,.08);
        for(const k of both)disc(a+k*.41,floor+1.47,end-s*.032,.26,.06,light,"z");
        face(a,h-.94,.68,.2,amber,.08,.048);
      }
      face(0,h-1.13,3.73,.68,recess,.1,.066);
      // Seven-row amber matrix. Show a route, never invent a terminus.
      const letters={D:[30,17,17,17,17,17,30],E:[31,16,16,30,16,16,31],
        R:[30,17,17,30,20,18,17],C:[15,16,16,16,16,16,15]};
      const code=engine?"CR":tram?route.slice(-1):"RED";
      [...code].forEach((letter,i)=>letters[letter].forEach((bits,j)=>{
        for(let k=0;k<5;k++) if(bits&(16>>k))
          face((i-(code.length-1)/2)*.57+(k-2)*.083,h-.904-j*.077,.068,.061,amber,.017,.015);
      }));
      if(!tram&&!engine){
        face(0,6.81,2.31,7.22,paint,.09,.064);
        face(0,8.33,1.84,3.79,0x324557,.045,.03);
      }
      face(0,floor+.18,w*1.66,.56,rubber,.22,.12,.09);
      if(engine){
        face(0,1.47,w*1.73,1.94,shadow,.28,.15);
        face(0,2.29,w*1.94,.49,metal,.21,.12);
        face(0,6.2,w*1.86,2.72,body,.13,.076);
        face(0,7.69,w*1.78,.26,metal,.13,.076);
        face(0,6.31,1.51,1.53,recess,.11,.058);
        for(const y of [6.01,6.62])disc(0,y,end-.032,.248,.06,lamp,"z");
        for(const t of both)rod([t*3.57,3.24,end-.12],[t*3.57,7.26,end-.12],.068,metal);
      }
    }else{
      face(0,6.81,3.28,7.38,rubber,.22,.15);
      face(0,6.76,2.69,6.91,metal,.09,.062);
      face(0,8.19,2.06,2.65,recess,.055,.033);
    }
    const bogie=s*(half-(tram?7:10));
    box(0,1.59,bogie,w*1.55,2.23,10.54,rubber,.32);
    for(const t of both){
      for(const dz of engine?[-4,0,4]:[-3,3]){
        const z=bogie+dz;
        disc(t*(w-1.38),1.35,z,1.32,.56,shadow);
        disc(t*(w-1.13),1.35,z,1.14,.22,rubber);
        disc(t*(w-.76),1.35,z,.53,.42,metal,"x",10);
      }
      box(t*(w-.99),1.54,bogie,.41,.64,10.3,shadow);
      for(let k=-2;k<3;k++)box(t*(w-.88),2.34,bogie+k*.35,.29,.72,.18,rubber);
    }
    box(0,h+.39,s*half*.48,w*1.39,.92,11.6,metal,.29);
    for(const dz of [-2.6,2.6]){
      disc(0,h+.86,s*half*.48+dz,1.73,.11,shadow,"y");
      disc(0,h+.94,s*half*.48+dz,.47,.14,metal,"y");
    }
    const side=(z,y,len,height,c,f=0,depth=.035,r=0,fade=1)=>
      box(s*(w-.083+f),y,z,depth,height,len,c,r,fade);
    side(0,tram?4.54:coach?8.92:5.33,2*cap-.72,coach?1.51:1.12,paint);
    if(coach||engine)side(0,coach?8.04:4.54,2*cap-.68,.21,gold);
    if(!tram)for(let i=0;i<4;i++)side(0,3.36+i*.239,2*cap-.97,.058,metal,.03);
    if(engine){
      // Access panels, cab ladder, rain lip, handrails and lower skirting.
      side(cap-5,12.62,7.65,.17,metal,.045,.15);
      side(cap-10.4,8.92,3.18,9.42,shadow,.017);
      side(cap-10.4,8.92,2.96,9.16,body,.039);
      side(cap-10.4,10.54,2.23,3.07,recess,.055);
      for(const z of [cap-12.01,cap-8.78])
        rod([s*(w-.01),2.83,z],[s*(w-.01),8.89,z],.055,rim);
      for(let i=0;i<5;i++)side(cap-10.4,1.18+i*.61,3.18,.16,metal,-.17,.29);
      side(-3,2.67,half*.78,.78,shadow,-.36,.22);
      for(let i=0;i<5;i++)side(-12+i*5,2.19,.24,1.15,rubber,-.31,.23);
      for(let i=0;i<6;i++)side(cap-15-i*8.23,4.13,7.76,.14,metal,.039);
      side(cap-5,10.65,6.97,3.3,recess,.02);
      for(const z of [cap-3.38,cap-6.62])side(z,10.64,2.95,2.8,0x486072,.05);
      for(let k=0;k<6;k++){
        const z=cap-15-k*8.24;
        side(z,10.32,7.5,4.85,recess,.02);
        for(let i=0;i<10;i++)side(z,8.23+i*.46,7.47,.11,shadow,.054);
        side(z,6.67,7.54,.033,metal,.03);
      }
      roundel(s*(w-.03),7.6,cap-5,s);
      continue;
    }
    const positions=coach?[-cap+5,cap-5]:tram?[-cap+4,-8,8,cap-4]:[-cap+7,-10,10,cap-7];
    const dw=coach?3.5:4.84;
    for(const z of positions){
      const top=coach?11.7:h-1.38;
      side(z,(floor+top)/2,dw,top-floor,recess,.02);
      for(const t of both){
        const a=z+t*dw*.242;
        side(a,(floor+top)/2,dw*.468,top-floor-.22,coach?metal:paint,.039);
        side(a,top-2.3,dw*.357,3.36,rubber,.063);
        side(a,top-2.3,dw*.31,3.11,0x557485,.081,.027,0,.16);
        side(a,top+.26,.34,.19,amber,.04);
      }
      side(z,floor+.09,dw,.13,rim,.063);
    }
    const bounds=[-cap+.88,...positions,cap-.88];
    for(let i=1;i<bounds.length;i++){
      const lo=bounds[i-1]+(i>1?dw/2+.44:0),hi=bounds[i]-(i<bounds.length-1?dw/2+.44:0);
      if(hi-lo<2.1||(tram&&i===3))continue;
      const count=Math.max(1,Math.round((hi-lo)/(coach?5.5:5)));
      const span=(hi-lo)/count;
      for(let j=0;j<count;j++){
        const z=lo+(j+.5)*span;
        for(const y of coach?[6.21,11.62]:[h-3.6]){
          const height=coach?2.58:3.66;
          side(z,y,span-.22,height,rubber,.015,.093,.046);
          side(z,y,span-.52,height-.33,0x516c7e,.065,.042,.02,.13);
          side(z,y+.65,span-.44,.075,shadow,.089);
        }
      }
    }
    if(tram){
      for(let i=-8;i<=8;i++)box(0,5.95,i*.49,w*2+.025,8.97,.3,i%2?rubber:shadow,.126);
      rod([s*1.67,h+.45,-5],[s*1.67,h+3.21,1],.103,rubber);
      rod([s*1.67,h+3.21,1],[s*1.67,h+5.88,-3.34],.089,rubber);
    }
    roundel(s*(w-.025),tram?3.22:coach?8.93:5.29,coach?0:half*.5,s);
  }
  if(tram){
    rod([-3.57,h+5.88,-3.34],[3.57,h+5.88,-3.34],.1,metal);
    box(0,h+.47,-4.4,4.25,.43,4.8,shadow,.15);
    for(const t of both)box(t*1.66,h+.65,-5,.37,.61,.76,rubber);
  }
  if(engine){
    box(0,h+.58,2,6.78,.76,10,shadow,.24);
    for(let i=0;i<9;i++)box(0,h+.96,-2+i,6.41,.13,.19,metal);
    for(const t of both)disc(t*1.24,h+.75,10,.87,1.43,rubber,"y");
  }
  const geometry=finish(),p=geometry.attributes.position;
  // Sweep the windscreen back and pinch the leading corners. Use the same
  // deformation on the wipers, lights and glazing so they follow the cab.
  const reach=engine?8:tram?4:3;
  for(let i=0;i<p.count;i++){
    const z=p.getZ(i),y=p.getY(i),x=p.getX(i),dir=Math.sign(z);
    if(!cab(dir)||Math.abs(z)<half-reach)continue;
    const f=1-(half-Math.abs(z))/reach;
    const slope=Math.max(0,y-(engine?7:tram?4:6))*(engine?.35:tram?.23:.09);

    p.setXYZ(i,x*(1-f*(engine?.105:tram?.087:.046)),y,z-dir*f*slope);
  }
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}

// Keep the boards separate from the shared body. Use the route direction only
// where all loaded patterns agree. It isn't a claim about the trip's last stop.
export function destinationBoard(text){
  const canvas=document.createElement("canvas"),ctx=canvas.getContext("2d");
  canvas.width=768;canvas.height=96;
  ctx.fillStyle="#090f12";ctx.fillRect?.(0,0,768,96);
  ctx.font="bold 74px monospace";ctx.fillStyle="#ffb63b";ctx.textAlign="center";
  ctx.fillText(text,384,74,734);
  ctx.fillStyle="rgba(10,12,12,.37)";
  for(let x=0;x<768;x+=6)ctx.fillRect?.(x,0,1.3,96);
  for(let y=0;y<96;y+=6)ctx.fillRect?.(0,y,768,1.3);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  return new T.MeshBasicMaterial({map});
}
