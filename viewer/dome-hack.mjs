import * as T from "three";
import { createCruiser } from "./dome-cruiser.mjs";

// The first sighting was before sunrise, and removal was complete by 10.
// The exact installation and removal instants are unknown. Show a single
// representative morning, 5–10 am EDT. No recurrence in other years.
const start = Date.parse("1994-05-09T05:00:00-04:00");
const end = Date.parse("1994-05-09T10:00:00-04:00");
export const showsCruiser = ms => ms >= start && ms < end;

const yaw = -Math.atan(.456);
export const domeStop = {
  row: 17173, focus: [5420, -6613], yaw, tilt: .23,
  // Approach on the court axis, inside the Memorial Drive model.
  x: 5420 - Math.sin(yaw) * 560, y: -6613 - Math.cos(yaw) * 560,
};

// Keep orbit distances in Walk's feet. The wider views pull the aim down
// the drum and portico as the viewer zooms out.
export const domeViews = {
  cruiser: { yaw: yaw + .55, angle: .19, range: 26 },
  dome: { yaw: yaw + .16, angle: .117, range: 191 },
  court: { yaw, angle: -.068, range: 545 },
};

export function domeCamera(range, aspect) {
  const t = T.MathUtils.smoothstep;
  return {
    aboveCrown: 2.3 - 23 * t(range, 34, 191) - 46 * t(range, 191, 545),
    // Frame the whole car even on a portrait phone.
    zoom: Math.min(2.48, aspect * (1.77 + .83 * t(range, 40, 170))),
  };
}

// Apply illustrative courses of stone to the existing sloped roof triangles
// in the dedicated close views. Leave the shared landmark atlas untouched.
export function finishCrown(court) {
  const { index, attributes, boundingBox } = court.geometry;
  const p = attributes.position, top = boundingBox.max.y;
  const positions = [], normals = [], uv = [];
  for (let f = 0; f < court.userData.rows.length; f++) {
    if (court.userData.rows[f] !== domeStop.row) continue;
    const face = [0, 1, 2].map(i => index.getX(f*3+i));
    if (!face.every(i => top-p.getY(i) > 2 && top-p.getY(i) < 34 && Math.hypot(p.getX(i),p.getZ(i)) < 55.1)) continue;
    for (const i of face) {
      positions.push(p.getX(i), p.getY(i), p.getZ(i));
      normals.push(attributes.normal.getX(i), attributes.normal.getY(i), attributes.normal.getZ(i));
      uv.push(.5 + p.getX(i)/112, .5 - p.getZ(i)/112);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  g.setAttribute("normal", new T.Float32BufferAttribute(normals, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1536;
  const c = canvas.getContext("2d");
  c.translate(768,768);
  c.fillStyle = "#b5ac9a";
  c.fillRect(-768,-768,1536,1536);
  for (let ring = 0; ring < 18; ring++) {
    const radius = 178+ring*33, step = 2*Math.PI/(28+ring*3);
    for (let i=0; i<28+ring*3; i++) {
      const start = step*(i+.5*(ring%2));
      const value = Math.round(216 + 4*Math.sin(i*23 + ring*17) - 12*Math.exp(-ring));
      c.fillStyle = `rgb(${value+6},${value-2},${value-17})`;
      c.beginPath();
      c.arc(0,0,radius+32,start,start+step-.002);
      c.arc(0,0,radius,start+step-.002,start,true);
      c.fill();
    }
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const stone = new T.Mesh(g, new T.MeshLambertMaterial({
    map, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
  }));
  stone.receiveShadow = true;
  stone.userData.landmarkRow = domeStop.row;
  court.add(stone);
}

// The illustrated court is a rotated mesh. Its vertices have already been
// seated on terrain by Walk. The highest point is the flat oculus cover.
export function mountCruiser(court) {
  const { group, flash } = createCruiser();
  if (!court.geometry.boundingBox) court.geometry.computeBoundingBox();
  group.position.y = court.geometry.boundingBox.max.y;
  court.add(group);
  if (typeof document !== "undefined") {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 1024;
    const c = canvas.getContext("2d");
    // Weathered sheet metal with standing seams and a soft contact shadow.
    c.fillStyle = "#77958c";
    c.fillRect(0, 0, 1024, 1024);
    for (let i=0; i<15300; i++) {
      c.fillStyle = i % 2 ? "#acc5b82c" : "#304e4521";
      c.fillRect((i*193.17)%1024, (i*i*.1357)%1024, 2 + i%6, 1 + i%2);
    }
    for (let i=0; i<12; i++) {
      const x = 62+i*90;
      c.fillStyle = "#49675f";
      c.fillRect(x,0,3,1024);
      c.fillRect(x,200+i%3*120,90,2);
      c.fillRect(x,650+i%3*120,90,2);
      c.fillStyle = "#a3bdb1";
      c.fillRect(x+3,0,2,1024);
    }
    c.save();
    c.translate(512,512);
    c.scale(320,133);
    const shade = c.createRadialGradient(0,0,.48,0,0,1.17);
    shade.addColorStop(0,"#142729de");
    shade.addColorStop(1,"#14272900");
    c.fillStyle = shade;
    c.fillRect(-2,-2,4,4);
    c.restore();
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 8;
    const cover = new T.Mesh(new T.CircleGeometry(13,96),new T.MeshLambertMaterial({map}));
    cover.rotation.x = -Math.PI/2;
    cover.position.y = .008;
    cover.receiveShadow = true;
    group.add(cover);
  }
  for (const r of [12.62, 12.9]) {
    const edge = new T.Mesh(new T.TorusGeometry(r,.073,8,96),new T.MeshLambertMaterial({color:0x4c655e}));
    edge.rotation.x = Math.PI/2;
    edge.receiveShadow = true;
    group.add(edge);
  }
  return { group, flash };
}
