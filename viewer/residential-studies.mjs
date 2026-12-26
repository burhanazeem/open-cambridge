// Some waterfront and original pilot sites have their own shells. Trace
// their actual roof edges instead of adding a second building to the block.
import { residentialRoofTint, residentialRoofs } from "./residential-roofs.mjs";
import { commercialRoofs } from "./commercial-roofs.mjs";
import { frontageStyle } from "./frontage.js";
import { homePalette } from "./residential-finish.mjs";

export function useHouseShell(b, record, matched) {
  if (!(b.housing || b.business) || !record || record[7] !== b[0]) return false;
  // Keep authored towers, terraces and collegiate wings. Where there is
  // no new City mesh, only replace the old flat extrusion of the same peak.
  if (!["boards","brick","plain","stone"].includes(record[2])) return false;
  if (matched) return true;
  const z = new Set();
  for (let i=2; i<record[5].length; i+=3) z.add(record[5][i]/10);
  return z.size===2 && b[1]>7 && Math.abs(Math.max(...z)-b[1])<.3;
}

export function studyRoofs(group, byId, byRow, rows, records, x, y) {
  const roofs = residentialRoofs(group), parts=new Map(), targets = new Set();
  const distance = b=>Math.hypot(Math.max(b.box[0]-x,x-b.box[2],0),Math.max(b.box[1]-y,y-b.box[3],0));
  const survey = commercialRoofs(group);
  function detail(b, shape, waterfront = false) {
    let h=0;
    for(let i=2;i<shape.vertices.length;i+=3) h=Math.max(h,shape.vertices[i]);
    const style = frontageStyle(b,b[7]?.[0]==="brick" ? "brick" : "wood");
    if (b.housing) homePalette(b,style);
    const profile=roofs.building({...b,homeDetail:true},shape,{base:0,h},distance(b),style);
    if (profile && Object.values(profile).some(Boolean)) {
      targets.add(b[4]);
    }
    if (b.business) {
      const equipment = waterfront && survey.building(b, shape, {h}, distance(b), true);
      const edge = !b.housing && targets.has(b[4]) ? profile : null;
      if (edge || equipment)
        group.userData.commercialDetails?.set(b[4], {edge, equipment, study:true});
    }
  }
  for(const row of rows || []) {
    const b=byRow.get(row), r=records?.get(row);
    if (!(b?.housing || b?.business) || !r || r[7]!==b[0] || distance(b)>=230 || r[2].startsWith("garage")) continue;
    detail(b,{vertices:r[5].map(n=>n/10),index:r[6]},true);
  }
  // mountPilot owns fresh buffers on every block. Preserve the custom
  // walls, opening positions and every vertex from the four-street pilot.
  for (const mesh of group.children) {
    const b=byId.get(mesh.userData.bldgID);
    if (!(b?.housing || b?.business) || !mesh.name.startsWith("Pilot ")) continue;
    const roof=mesh.userData.pilotRoof;
    const {position:p,color:c,wallInfo} = mesh.geometry.attributes;
    if (!roof && !wallInfo) continue;
    // The roof keeps its color when the projecting trim drops out of range.
    if(roof) {
      const [r,g,t]=residentialRoofTint(b);
      for(let i=0;i<c.count;i++) c.setXYZ(i,c.getX(i)*r,c.getY(i)*g,c.getZ(i)*t);
      c.needsUpdate=true;
      targets.add(b[4]);
    }
    if (distance(b)>=230) continue;
    if (!parts.has(b)) parts.set(b,{vertices:[],index:[]});
    const shape=parts.get(b), offset=shape.vertices.length/3;
    for(let i=0;i<p.count;i++) shape.vertices.push(p.getX(i),-p.getZ(i),p.getY(i));
    for (const i of mesh.geometry.index.array) shape.index.push(offset+i);
  }
  for(const [b,shape] of parts) detail(b,shape);
  survey.flush();
  roofs.flush();
  return targets;
}
