// Large commercial shells keep their original facade UVs and room textures.
// Add wall relief in local survey feet. The profiles, finishes, interior uses
// and lobby positions are illustrations, not surveyed architectural records.
import * as T from "three";
import { streetDirection, shopClearance } from "./entry.js";
import { finish } from "./frontage.js";
import { OFFICE, SHOP, instanceRooms } from "./rooms.js";
import { supportedRuns } from "./wall-runs.mjs";

const frames = [
  // Reveal, spandrel, pier, accent, glazing
  [0x293840, 0x536976, 0xd3d5ce, 0xa96440, 0x325569],
  [0x273739, 0x416062, 0xc0c9c3, 0x518887, 0x2e5359],
  [0x3f3935, 0x77665b, 0xe2d4ba, 0xb4894e, 0x414e58],
  [0x283343, 0x465568, 0xc5cbd1, 0x7092ad, 0x384d69],
];
const classic = [0x342f2a, 0x875545, 0xe4ceac, 0x99734e, 0x384853];

function inside(ring, x, y) {
  let hit = false;
  for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2)
    if ((ring[i+1] > y) !== (ring[j+1] > y) &&
        x < ring[i] + (ring[j] - ring[i]) * (y - ring[i+1]) / (ring[j+1] - ring[i+1])) hit = !hit;
  return hit;
}

// Projecting wings and courts need their own outward side. A setback can
// sit entirely inside the mapped ground footprint. Use its local winding.
function outside(b, reg, tris, X, Y) {
  function solid(t) {
    const x = 10 * (X + reg.nx * t), y = 10 * (Y + reg.ny * t);
    return b[3].some(([outer, ...holes]) =>
      inside(outer, x, y) && !holes.some(hole => inside(hole, x, y)));
  }
  for (const t of [.6, 2.5, 6]) {
    const positive = solid(t);
    if (solid(-t) !== positive) return positive ? -1 : 1;
  }
  let area = 0;
  for (const [[p,q,r], [s,t,u]] of tris)
    area += (u-s)*(q[2]-p[2]) - (t-s)*(r[2]-p[2]);
  return Math.sign(area);
}

// Only span a rectangle shared by all intervening wall sections. This
// leaves porticoes and passages open and respects staggered roof lines.
function sections(b, faces, eye, streets) {
  const planes = new Map(), result = [];
  for (const face of faces) {
    const r = face[2];
    if (r.avenue || r.max - r.min < 4.5 || r.cut - r.lo < 5.8) continue;
    if (!planes.has(r)) planes.set(r, []);
    planes.get(r).push(face);
  }
  for (const [r, tris] of planes) {
    const [x, y] = tris[0][0][0], d = x*r.nx + y*r.ny;
    if (tris.some(([points]) => points.some(([a,c]) => Math.abs(a*r.nx + c*r.ny - d) > .056))) continue;
    const low = Math.max(.14, r.lo + .1), high = r.cut - .12;
    for (const [left, right] of supportedRuns(tris, low, high)) {
      const width = right - left - .26;
      if (width < 4.1) continue;
      const mid = (left + right) / 2;
      const X = r.nx*d + r.ny*mid, Y = r.ny*d - r.nx*mid;
      const side = outside(b, r, tris, X, Y);
      if (!side) continue;
      const u = side*r.nx, v = side*r.ny;
      const dx = eye ? eye[0]-X : 0, dy = eye ? eye[1]-Y : 0;
      const range = Math.hypot(dx*u + dy*v, Math.max(0, Math.abs(dy*u - dx*v) - width/2));
      const base = low <= .23 && width >= 8;
      const road = base && streets?.paths && streetDirection(streets, X, Y, b.address);
      const facing = road && u*road.dx + v*road.dy > .72;
      result.push({ reg:r, X,Y,u,v,side,mid,width,range,low,high,base,facing,road });
    }
  }
  return result;
}

function lobby(b, walls, faces, streets) {
  if (b.residential || !(b[5]?.[0]?.[1] >= 85)) return;
  let best;
  for (const wall of walls) {
    const { reg, width, road, high, facing } = wall;
    if (!facing || !road.named || width < 9 || road.d > 83) continue;
    const top = Math.min(high - 1, reg.band - .24);
    if (top < 8.45) continue;
    const span = Math.min(width, 15);
    const free = shopClearance(streets, faces, { ...wall, top:top+.3 }, span/2);
    if (free < .96) continue;
    const score = Math.min(width, 75) - road.d * .5;
    if (!best || score > best.score) best = { wall, top, span, free, score };
  }
  return best;
}

// Two block-wide instance batches use the same material shaders, room
// attributes, terrain seating and hit-testing as regular close frontages.
function mount(group, items, mat, glazing) {
  if (!items.length) return;
  const shape = glazing ? new T.PlaneGeometry() : new T.BoxGeometry();
  const mesh = new T.InstancedMesh(shape, finish(mat), items.length);
  mesh.name = glazing ? "Glazing" : "Architectural trim";
  mesh.userData.commercialWalls = true;
  const ids = mesh.userData.instances = new Uint32Array(items.length);
  const m = new T.Matrix4(), tint = new T.Color(), sky = new T.Color(0xeaf1f2);
  for (let i=0; i<items.length; i++) {
    const [row,X,Y,z,u,v,w,h,d,color] = items[i];
    m.set(-v*w,0,u*d,X, 0,h,0,z, -u*w,0,-v*d,-Y, 0,0,0,1);
    mesh.setMatrixAt(i,m);
    tint.set(color);
    if (glazing) tint.lerp(sky,.67);
    mesh.setColorAt(i,tint);
    ids[i] = row;
  }
  if (glazing) {
    const {room,pane} = instanceRooms(items.map(i=>i[10]), items.map(i=>i[11]));
    shape.setAttribute("room",room);
    shape.setAttribute("pane",pane);
  }
  mesh.castShadow = !glazing;
  mesh.receiveShadow = true;
  mesh.computeBoundingSphere();
  group.add(mesh);
}

export function commercialWalls(group, mats, {eye, commercial = 190, trim, finish} = {}) {
  const metal = [], glass = [];
  const mobile = (globalThis.innerWidth ?? 1024) < 700;
  function building(b, faces, levels, style, distance, streets) {
    if (!b.business || b.detailed || distance >= commercial) return null;
    const walls = sections(b, faces, eye, streets);
    if (!walls.length) return null;
    const {kind} = b.business;
    const row = b[4], hotel = kind === "hotel", lab = kind === "lab";
    const garage = kind === "garage";
    const factory = kind === "industrial" || (kind === "service" && !b.business.permit);
    const industrial = garage || factory;
    const glassWall = style.kind === "glass", modern = ["metal","glass"].includes(b[7]?.[0]);
    const masonry = !glassWall && (style.kind === "brick" || style.kind === "stone");
    const historic = masonry && style.year > 0 && style.year < 1945;
    const ribbon = !historic && !hotel && !garage && (lab || (kind === "office" && !masonry));
    const palette = historic ? classic : frames[hotel || kind === "bank" ? 2 : (style.seed >>> 12) % frames.length];
    const [shadow, fascia, stone, accent, vision] = palette;
    const entry = !garage && !faces.some(([, , reg]) => reg.avenue) && lobby(b, walls, faces, streets);
    const metrics = { panes:0, piers:0, bands:0, doors:0, canopies:0, screens:0 };
    const before = metal.length;
    for (const wall of walls) {
      const {reg, X,Y,u,v,side,mid,width,low,high,base,range,facing} = wall;
      const near = range < (trim ?? (mobile ? 110 : 160));
      const close = range < (finish ?? (mobile ? 64 : 115));
      const door = entry?.wall === wall;
      // Match the texture grid in wallTriangles, including truncated spans.
      const full = reg.max-reg.min;
      const bays = Math.max(1, Math.round(full / (modern ? 6.4 : 8.3)));
      const slot = full / bays;
      const center = i => side * (mid - reg.min - slot * i);
      function box(a,z,k,w,h,d,color) {
        metal.push([row,X-v*a+u*k,Y+u*a+v*k,z,u,v,w,h,d,color]);
      }
      function pane(a, bottom, top, w, k, room, offset, floor) {
        const z = (top + bottom)/2;
        glass.push([row,X-v*a+u*k,Y+u*a+v*k,z,u,v,w,top-bottom,1,vision,room,[offset,z-floor,w,top-bottom]]);
        metrics.panes++;
      }
      function band(z,h,depth,color) {
        box(0,z,depth*.5-.04,width,h,depth,color);
        metrics.bands++;
      }
      // Stepped coping and a low shadow reveal give each tower wing its
      // own termination. Keep the relief below the measured parapet.
      band(high-.18,.34,.68,stone);
      band(high-.49,.26,.35,shadow);
      if (historic || hotel) band(high-.92,.54,.46,fascia);
      const rise = reg.band;
      const groundTop = Math.min(high-.75,.52+rise);
      const podium = base && groundTop > 7 && (facing || glassWall || garage || lab || hotel);
      const start = podium ? groundTop : low;
      // A continuous metal blade every few bays on curtain walls, broad
      // pilasters on masonry. Keep the articulated piers through setbacks.
      const stride = industrial ? 4 : (hotel || lab ? 2 : 3);
      if (high-start>2) {
        for (let i=0; i<=bays; i++) {
          let a = center(i);
          if (Math.abs(a) > width/2+.2) continue;
          const major = !i || i===bays || i%stride===0;
          if (!major && !(glassWall && near)) continue;
          const w = !major ? .16 : glassWall ? .39 : historic ? 1.18 : .78;
          a = Math.sign(a)*Math.min(Math.abs(a),width/2-w/2);
          const h=high-start-.68, z=start+h/2;
          box(a,z,major ? .33 : .14,w,h,major ? .79 : .34,major ? (historic ? fascia : stone) : shadow);
          if (major && near) {
            box(a,z,.747,w*.62,h-.07,.082,(i/stride)%3===0 ? accent : (historic ? stone : fascia));
          }
          metrics.piers++;
        }
      }
      for (let floor=1; .52+floor*rise<high-.62; floor++) {
        const z=.52+floor*rise;
        if (z < low+.58) continue;
        if (historic && floor>1 && floor%3 && floor!==levels-1) continue;
        const belt = floor===1 || floor%4===0;
        band(z, belt ? .78 : .37, belt ? .58 : .4, fascia);
        band(z-.38,.127, belt ? .75 : .53,stone);
        if (lab && near && (floor%2 || belt))
          band(z-.26,.14,1.12,accent);
      }
      // Keep the existing high-rise texture and parallax above the close
      // portion of the wall. Insert paired vision strips where a modern
      // office wing has narrow punched windows under a continuous band.
      const raisedWing = glassWall && reg.lo>4 && high-low>18 && width>17;
      const end = near ? Math.min(high-.8, mobile ? 43 : 78) : 0;
      for (let floor=podium ? 1 : 0; .52+floor*rise < end; floor++) {
        const bottom=.52+floor*rise;
        if (bottom<low || bottom+rise>high+.15) continue;
        if (garage) {
          const h = rise*.64, z=bottom+rise*.5;
          box(0,z,.085,width,h,.19,shadow);
          for (let j=-2;j<=2;j++) box(0,z+j*h*.18,.205,width,.19,.25,stone);
          metrics.screens++;
        } else if (ribbon && (!glassWall || raisedWing)) {
          for (let i=0; i<bays; i+=2) {
            const n = Math.min(bays-i,2), a=center(i+n/2), w=slot*n-.74;
            if (w<3.5 || Math.abs(a)+w/2 > width/2) continue;
            const sill=bottom+.18*rise, head=bottom+.84*rise, z=(head+sill)/2;
            box(a,z,.08,w+.25,head-sill+.32,.19,shadow);
            pane(a,sill,head,w,.203,[w+.35,rise, i*31+floor*5+row*.13, OFFICE],0,bottom);
            box(a,z,.26,.15,head-sill,.16,shadow);
            if (close) box(a,head-.23*rise,.245,w,.125,.135,fascia);
          }
        } else if (masonry && close && !industrial) {
          for (let i=0; i<bays; i++) {
            const a = center(i+.5), w = slot*.56;
            if (Math.abs(a)+w/2 > width/2) continue;
            box(a,bottom+.257*rise,.22,w,.24,.52,stone);
            box(a,bottom+.795*rise,.135,w,.41,.35,historic ? stone : fascia);
          }
        }
      }
      if (!podium) continue;
      const shop = ["food","retail"].includes(kind) || !!b.business.permit;
      const n = 2*Math.floor(width / (industrial ? 29 : 22)) + 1;
      const pitch = width/n, top = groundTop-.61;
      const split = top - Math.min(2.25,top*.19);
      band(groundTop-.35,.37,.47,shadow);
      for (let i=0; i<n; i++) {
        const a = (i - (n-1)/2)*pitch, w=pitch-.47;
        const portal = door && i===(n-1)/2;
        const sill = portal ? .32 : industrial ? 2.9 : .97;
        const z=(top+sill)/2;
        const room=[pitch,groundTop,row*.24+i*8.9+mid,shop ? SHOP : OFFICE];
        box(a,(top+low)/2,.083,pitch-.09,top-low,.21,shadow);
        if (!garage) {
          pane(a,split,top,w,.22,room,0,0);
          pane(a,sill,split,w,.22,room,0,0);
          box(a,split,.29,w,.19,.28,fascia);
          box(a,sill,.29,w,.16,.47,stone);
          if (close && !portal) box(a,z,.31,.135,top-sill,.23,shadow);
          // Steel factory sashes above slotted metal kick panels.
          if (factory && !portal) {
            for (const s of [-1,1]) box(a+s*w*.25,z,.29,.13,top-sill,.2,fascia);
            box(a,(split+sill)/2,.31,w,.145,.2,shadow);
            box(a,1.52,.188,w,2.4,.13,fascia);
            if (near) for (let j=0; j<4; j++) box(a,.94+j*.39,.28,w*.62,.15,.16,shadow);
            metrics.screens++;
          }
        } else {
          for (let j=0;j<6;j++) box(a,1+j*(top-1.5)/5,.24,w,.28,.31,fascia);
          metrics.screens++;
        }
        for (const s of [-1,1]) box(a+s*(w+.22)/2,(top+low)/2,.23,.195,top-low,.53,stone);
        if (!portal) continue;
        const opening=Math.min(6.65,w-.16), head=Math.min(split,7.95);
        for(const s of [-1,1]) {
          box(s*opening/2,(head+sill)/2,.32,.17,head-sill,.28,fascia);
          box(s*.36,3.63,.52,.094,1.64,.15,stone);
          box(s*opening/4,.6,.34,opening/2-.1,.49,.18,fascia);
        }
        box(0,(head+sill)/2,.34,.16,head-sill,.19,shadow);
        box(0,head,.32,opening+.16,.17,.28,fascia);
        metrics.doors++;
        if (entry.free < 2.5) continue;
        const depth = Math.min(entry.free-.22,hotel ? 7.75 : 5.1);
        const span = entry.span-.36;
        box(0,entry.top,depth/2,span,.37,depth,hotel ? accent : fascia);
        box(0,entry.top+.19,depth-.06,span,.19,.17,stone);
        for(const s of [-1,1]) {
          box(s*(span/2-.23),entry.top-.24,depth*.48,.23,.19,depth*.91,shadow);
          box(s*(span/2-.21),entry.top*.5,.37,.35,entry.top-.28,.79,accent);
        }
        metrics.canopies++;
      }
    }
    return metal.length>before ? metrics : null;
  }
  function flush() {
    mount(group, metal, mats.solid.mat, false);
    mount(group, glass, mats.glass.mat, true);
  }
  return { building, flush };
}
