// Walk uses east/north in US survey feet. Camera studies use x/y/z in metres.
// Streets are real network entry points. The short paths below are illustrations
// inside the studies, never edges in the City's road graph.
export const feet = 3937 / 1200;
import { riverPlace } from "./river-route.mjs";
const common = {
  river: riverPlace,
  central: { id: "central", label: "Central Sq", title: "Central Square", hint: "Mass Ave at Prospect",
    aliases: ["massaveatprospect", "massachusettsaveatprospect", "centralstation"],
    origin: [2187.6, -4507], yaw: 0, street: [2230.41, -4541.26, -.78, .62], radius: 260,
    path: [[.55,1.66,18.6],[5.25,1.66,18.1],[10.75,1.66,25.41],[13.5,1.66,28.7]],
    target: [5,4.4,-14], model:"now" },
  harvard: { id:"harvard", label:"Harvard Sq", title:"Harvard Square", hint:"Kiosk plaza",
    aliases:["kiosk","outoftownnews","1harvardsq","harvardkiosk"],
    origin:[-1872.67,-1612], yaw:Math.atan2(-36.4,-13.2), street:[-1901.34,-1551.95,-.45,-.89], radius:230,
    path:[[-7,1.66,8.55],[7,1.66,8.55]], target:[.4,2.26,1.5], model:"harvard" },
  mit: { id:"mit", label:"MIT", title:"MIT · Stata Center", hint:"Courtyard terrace",
    aliases:["stata","statacenter","32vassarst","building32","rayandmariastata","mitstatacenter"],
    origin:[5790,-5935], yaw:Math.atan2(6098,9062)-Math.PI, street:[5792.72,-5709.85,.83,.56], radius:325,
    path:[[-26,7.34,-51],[7,7.34,-51]], target:[-11,21.2,-11], model:"stata" },
  hampshire: { id:"hampshire", label:"Hampshire", title:"Hampshire Street", hint:"Bike lanes near Oleana",
    aliases:["oleana","bikelanes","hampshirebikelane"],
    origin:[4000,-2600], yaw:Math.atan2(-1766,-1938), street:[3969.89,-2566.39,.67,-.74], radius:295,
    path:[[9.05,1.79,13],[9.05,1.79,-32]], facing:[-.24,.048,-1], model:"hampshire" },
  alewife: { id:"alewife", label:"Alewife", title:"Alewife", hint:"Quad & Triangle",
    aliases:["alewifequad","triangle","alewifestation","fawcettstreet","cambridgepark"],
    origin:[-9450,5621.5], yaw:-Math.atan2(300,500), street:[-9481,5448.32,.98,-.18], radius:660 }
};
export const places=Object.values(common);
const variants={
  then:{ ...common.central,model:"then",title:"Central Square · 1916",target:[-5,4.1,-13] },
  deck:{ ...common.alewife,model:"deck",title:"Alewife · Park concept",
    // Approach from an overlook before descending to the public path.
    path:[[62,16.2,-9],[36,13.1,-3],[25,10.2,-.4],[-24,10,-.4]], target:[-45,8.4,0] },
  station:{ ...common.alewife,model:"station",title:"Alewife · Station concept",
    path:[[67,2.94,6.4],[36,2.94,6.4]],facing:[-1,.015,-.23] }
};
export function placeFor(id) {
  if(id==="stata")return common.mit;
  if(id==="now")return common.central;
  return places.find(p=>p.id===id) || (Object.hasOwn(variants,id)?variants[id]:undefined);
}
export function placeKey(p){return p===common[p.id]?p.id:p.model}
export function matchPlaces(query) {
  return places.filter(p=>[p.id,p.label,p.title,...p.aliases].some(v=>
    v.toLowerCase().replace(/[^a-z0-9]/g,"").startsWith(query)));
}
export function nearbyPlace({x,y}){
  return places.find(({origin:[u,v],street:[sx,sy],radius})=>
    Math.min(Math.hypot(u-x,v-y),Math.hypot(sx-x,sy-y))<=radius);
}
export function streetEntry(nav,place){
  const [x,y,dx,dy]=place.street;
  return nav.nearest(x,y,{dx,dy});
}
export function toGrid(site,[x,,z]){
  const c=Math.cos(site.yaw),s=Math.sin(site.yaw);
  return {x:site.origin[0]+feet*(c*x+s*z),y:site.origin[1]+feet*(s*x-c*z)};
}
// Positive yaw looks clockwise from grid north. Look direction stays independent
// of progression, so dragging does not steer a walker into a wall.
export function promenade(site) {
  const lengths=[0],points=site.path;
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i];
    lengths.push(lengths[i-1]+feet*Math.hypot(a[0]-b[0],a[2]-b[2]));
  }
  const length=lengths.at(-1);
  function sample(distance) {
    const d=Math.min(Math.max(0,distance),length);
    let i=1;
    while(lengths[i]<d)i++;
    const t=(d-lengths[i-1])/(lengths[i]-lengths[i-1]);
    const eye=points[i].map((v,k)=>points[i-1][k]*(1-t)+v*t);
    const [dx,dy,dz]=site.facing||site.target.map((v,k)=>v-eye[k]);
    return {...toGrid(site,eye),eye,yaw:Math.atan2(dx,-dz)-site.yaw,
      tilt:Math.atan2(dy,Math.hypot(dx,dz)),name:site.title};
  }
  // A local endpoint can be hundreds of feet from the connected street.
  // Consume the whole stride here, including a reversal or a large ± step.
  function advance(from, delta) {
    const d = Math.min(length, Math.max(0, from + delta));
    const end = delta > 0 ? d === length : delta < 0 && d === 0;
    const a = sample(from), b = sample(d);
    const turn = b.yaw - a.yaw;
    return {d, end, yaw: Math.atan2(Math.sin(turn), Math.cos(turn)), tilt: b.tilt - a.tilt};
  }
  return {length,sample,advance};
}
