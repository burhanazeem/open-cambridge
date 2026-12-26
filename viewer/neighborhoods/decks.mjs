// Elevated deck illustrations for cambridge-2026-12-23. See README.md.
// Feet east, north, up here. Convert to Walk's x, y, z at the two batch boundaries.
import * as T from "three";
import earcut from "earcut";
import { buildingSite } from "../terrain.js";
import { shadeArchitecture } from "../architecture.js";
import records from "./decks.json" with { type: "json" };

const timber = shadeArchitecture(new T.MeshLambertMaterial({vertexColors:true}));
const finish = shadeArchitecture(new T.MeshLambertMaterial());
timber.userData.shared = finish.userData.shared = true;

const hosts = new Map();
for (const deck of records) {
  if (!hosts.has(deck.row)) hosts.set(deck.row, []);
  hosts.get(deck.row).push(deck);
}

// A row alone cannot identify a building. Fail closed on stale indexes, source
// geometry, parcel overlaps, elevation or matching one of the ground-level stoops.
function matches(deck, b) {
  const ring = b.entryFeatures?.decks?.[deck.index];
  return b[0] === deck.id && b[2] === "BLDG" && b.residential &&
    b[5].length === deck.parcels.length &&
    deck.parcels.every(([id, pct], i) => b[5][i][0] === id && b[5][i][1] === pct) &&
    ring?.length === deck.ring.length && ring.every((n, i) => n === deck.ring[i]) &&
    deck.height >= 5.2 && b.entryFeatures.deckHeights?.[deck.index] === deck.height;
}

// Cut the board joints at the true polygon edges, including notched landings.
// Rotate to the longest side before intersecting with each parallel line.
function boards(points, angle, stroke) {
  const c = Math.cos(angle), s = Math.sin(angle);
  const rotated = points.map(([x,y]) => [c*x+s*y, c*y-s*x]);
  const across = rotated.map(p => p[1]);
  const start = Math.min(...across), end = Math.max(...across);
  for (let v = start+.48; v < end-.08; v += .48) {
    const hits = [];
    let [x, y] = rotated.at(-1);
    for (const [u, w] of rotated) {
      if ((y > v) !== (w > v)) hits.push(x + (u-x)*(v-y)/(w-y));
      x = u;
      y = w;
    }
    hits.sort((a,b) => a-b);
    for (let i=1; i<hits.length; i+=2) {
      const width = hits[i]-hits[i-1];
      if (width < .15) continue;
      const mid = (hits[i]+hits[i-1])/2;
      stroke(c*mid-s*v, s*mid+c*v, width-.06);
    }
  }
}

function drawDeck(deck, b, base, terrain, batch) {
  const { row, height, rails, legs, ties } = deck;
  const z = base+height, points = [];
  for (let i=0; i<deck.ring.length; i+=2) points.push([deck.ring[i]/10,deck.ring[i+1]/10]);
  const trim = b.entryHint?.trim ?? 0xeee7d9;
  const iron = row%4 === 0;
  const rail = iron ? 0x354344 : trim;
  const cedar = [0x947460, 0xa7866f, 0x977962, 0x937865][row%4];
  const dark = 0x594a3d;
  const box = (...args) => batch.box(row, ...args);
  let longest = 0, along = 0;
  // Triangulate in integer tenths so collinear survey points stay collinear.
  const triangles = earcut(deck.ring);
  for (let i=0; i<triangles.length; i+=3) {
    const face = triangles.slice(i,i+3).map(j => points[j]);
    batch.face(row, face, z, cedar);
    batch.face(row, face.toReversed(), z-.52, dark);
  }
  let [x, y] = points.at(-1);
  for (const [u, v] of points) {
    const len = Math.hypot(u-x, v-y), angle = Math.atan2(v-y, u-x);
    if (len > longest) { longest = len; along = angle; }
    const a = (x+u)/2, b = (y+v)/2;
    box(a,b,z-.29, angle,len+.01,.48,.12, dark);
    box(a,b,z-.19, angle,len,.32,.15, trim);
    box(a,b,z-.04, angle,len+.02,.09,.18, cedar);
    x = u;
    y = v;
  }
  boards(points, along, (x,y,w) => box(x,y,z+.006, along,w,.012,.023,0x644d40));

  // Set each support on the actual sloping ground. Decks stay level with the
  // host building. Wall ties bridge only the small gaps between survey vintages.
  for (const [x,y,u,v] of ties) {
    box((x+u)/2,(y+v)/2,z-.36,Math.atan2(v-y,u-x),Math.hypot(u-x,v-y)+.3,.45,.25,dark);
  }
  for (const [x, y] of legs) {
    const ground = terrain.elevationAt(x,y);
    const span = z-.45-ground;
    if (span < 1.1) continue;
    box(x,y,ground+span/2,along,.36,span,.36,trim);
    box(x,y,ground+.10,along,.62,.52,.62,0xaaa598);
    box(x,y,ground+.45,along,.45,.18,.45,0x544e49);
    box(x,y,z-.63,along,.51,.26,.51,trim);
  }

  const posts = [];
  for (const [x,y,u,v] of rails) {
    const length = Math.hypot(u-x,v-y), angle = Math.atan2(v-y,u-x);
    const bays = Math.ceil(length/6), width = length/bays;
    const railHeight = height > 8 ? 3.25 : 3;
    const at = (f, h, w, rise, depth, paint) =>
      box(x+(u-x)*f,y+(v-y)*f,z+h,angle,w,rise,depth,paint);
    at(.5,.29,length,.13,.15,rail);
    at(.5,railHeight-.15,length,.17,.17,rail);
    at(.5,railHeight-.025,length+.07,.10,.275,iron ? rail : 0xc8b098);
    for (let j=0; j<=bays; j++) {
      const t = j/bays, a = x+(u-x)*t, b = y+(v-y)*t;
      if (!posts.some(([p,q]) => Math.hypot(a-p,b-q) < .28)) {
        posts.push([a,b]);
        at(t,railHeight/2,.255,railHeight+.24,.255,rail);
        at(t,.18,.33,.29,.33,rail);
        at(t,railHeight+.125,.36,.09,.36,rail);
        at(t,railHeight+.197,.30,.055,.30,iron ? rail : trim);
      }
      if (!j) continue;
      const n = Math.ceil(width/.43), size = iron ? .062 : .102;
      for (let k=1; k<n; k++)
        at((j-1+k/n)/bays,railHeight/2+.07,size,railHeight-.51,size,rail);
    }
  }
}

// Pass ordinary (before waterfront filtering) after seatBuildings. Keep the
// two batches pickable and attached to the same block for disposal and shadows.
export function addDecks(group, buildings, terrain, streets, x, y) {
  const xyz = [], rgb = [], owners = [], boxes = [], color = new T.Color(), levels = new Map();
  const batch = {
    box(...box) { boxes.push(box); },
    face(row, points, z, paint) {
      color.set(paint);
      for (const [x,y] of points) {
        xyz.push(x,z,-y);
        rgb.push(color.r,color.g,color.b);
      }
      owners.push(row);
    },
  };
  // Test the actual deck position. The large apartment buildings exceed
  // facade detail limits and Memorial Drive shells have no b.detailed flag.
  const positioned = Number.isFinite(x) && Number.isFinite(y);
  for (const b of buildings) {
    const decks = hosts.get(b[4]);
    if (!decks) continue;
    let base;
    for (const deck of decks) {
      if (positioned ? Math.hypot(deck.ring[0]/10-x, deck.ring[1]/10-y) > 250 : !b.detailed) continue;
      if (!matches(deck, b)) continue;
      if (base === undefined) {
        base = buildingSite(b, terrain, streets).base;
        levels.set(deck.row, base);
      }
      drawDeck(deck, b, base, terrain, batch);
    }
  }
  if (!owners.length) return;
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(xyz,3));
  geometry.setAttribute("color", new T.Float32BufferAttribute(rgb,3));
  geometry.computeVertexNormals();
  // Terrain seating has already run. Supply each house's lighting origin here.
  const bases = new Float32Array(owners.length*3);
  owners.forEach((row,i) => bases.fill(levels.get(row),i*3,i*3+3));
  geometry.setAttribute("wallBase", new T.BufferAttribute(bases,1));
  const deck = new T.Mesh(geometry, timber);
  deck.userData.rows = new Uint32Array(owners);
  deck.name = "Raised decks";
  const details = new T.InstancedMesh(new T.BoxGeometry(), finish, boxes.length);
  const origins = new Float32Array(boxes.length);
  details.geometry.setAttribute("wallBase", new T.InstancedBufferAttribute(origins,1));
  const matrix = new T.Matrix4(), size = new T.Vector3();
  const ids = details.userData.instances = new Uint32Array(boxes.length);
  boxes.forEach(([row,x,y,z,angle,w,h,d,tint], i) => {
    matrix.makeRotationY(angle).scale(size.set(w,h,d)).setPosition(x,z,-y);
    details.setMatrixAt(i,matrix);
    details.setColorAt(i,color.set(tint));
    ids[i] = row;
    origins[i] = levels.get(row);
  });
  details.name = "Deck joinery";
  for (const mesh of [deck,details]) {
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  }
}
