// Offline. A drive ending at a wall can support a drawing of an
// opening. It cannot establish a garage use or an address.
import { pathToFileURL } from "node:url";
import { availableForDrawing, localCity, savedModelRows } from "../homes/select.mjs";
import { districtStudy } from "../districts.mjs";
import { sameHouse } from "../homes/identity.mjs";
import measured from "./measured.json" with { type: "json" };
import details from "../../walk/house-details/index.json" with { type: "json" };
import rows from "../homes/rows.json" with { type: "json" };
import studies from "../homes/links.json" with { type: "json" };

// A building's lots are [lot, percent of its footprint on that lot], largest
// first. An outbuilding can cross the lot line slightly and still belong to it.
const minPercentOnLot = 94;
const mainLot = b => b[5][0]?.[0];

// House and outbuilding have distinct shapes, terrain seats and picking
// rows. Keep the entire parcel clear when it has an individual drawing,
// except for an existing detached drawing checked against that house.
function retained(b,P,house) {
  // 37 Huron also overlaps 0.0105% onto 206-83. Each yard has one
  // previously drawn hip roof. Check the two solids independently.
  const [[i,pct]]=b[5], lot=P[i];
  if (house[4]!==11226 || house[0]!=="141-41" || !sameHouse(house,P,studies[11226]) ||
      b[6] || pct!==100) return false;
  if (b[4]===2282) return b[0]==="999-2222" && lot[1]==="206-82" && lot.main===house;
  return b[4]===2288 && b[0]==="999-2228" && lot[1]==="206-83" && lot.main?.[4]===11242;
}

export function candidates(B,P) {
  const clear = availableForDrawing(B,P);
  const ordinary = new Set(rows), modeled = savedModelRows();
  const held = new Set(), drawn = new Map(), partial = new Set();
  for (const b of B) {
    // A model doesn't stop outbuildings on its lot from being drawn. A building
    // beside a model does, unless homes/evidence/neighbors.json lists its
    // measured gap. clear() makes that check.
    const isModel = modeled.has(b[4]);
    const blocked = b.business || (!isModel && !clear(b));
    for (const [i] of b[5]) {
      // 77 Columbia extends 4.613% onto 75 Columbia. Keep the normal
      // exclusion for both lots except for the existing detached shed
      // behind 75. A second blocked row still holds the whole lot.
      if (blocked && i===8749 && b[4]===14321 && b[0]==="602-16" && districtStudy(b))
        partial.add(i);
      else if (blocked) held.add(i);
      if (!studies[b[4]]) continue;
      if (drawn.has(i)) held.add(i);
      drawn.set(i,b);
    }
  }
  const found = [];
  for (const b of B) {
    const [id,height,type,rings,row,links,mesh] = b;
    if (type !== "OUTBLDG" || b.use !== "Residential" || b[9] || b.business || b.sharedSite ||
        links.length !== 1 || rings.length !== 1 || rings[0].length !== 1 ||
        !(height >= 5 && height <= 21) || (mesh && (mesh[1] < 78 || mesh[4] > 22))) continue;
    if (modeled.has(row)) continue; // Its own model replaces the drawing.
    const [[i,share]]=links, lot=P[i], main=lot?.main;
    if (partial.has(i) && !(row===15271 && id==="999-3887" && share===100 && !mesh &&
        main?.[4]===14308 && main[0]==="602-22" && lot[1]==="91-16" && lot[2]==="F_764504_2958397")) continue;
    // Keep the surveyed detached drawings on otherwise reserved lots.
    // Require the exact parent, geometry, and two-building lot checked for clearance.
    const pair = measured[row], entry = details.rows[main?.[4]];
    if (pair && id === pair[0] && i === pair[1] && main?.[4] === pair[2] &&
        main[0] === pair[3] && entry?.id === main[0] && entry.spec === pair[4] &&
        entry.file === pair[5] && main.residential && !main.business &&
        main[5].length === 1 && main[5][0][0] === i && share === 100 &&
        B.filter(o => o[5].some(link => link[0] === i)).length === 2) {
      found.push([row,id,i,lot[1],lot[2],share,main[4],mesh?.[0] ?? null]);
      continue;
    }

    // The outbuilding must stand almost entirely on one lot, with nothing there
    // blocking a drawing.
    if (share < minPercentOnLot || held.has(i) || ordinary.has(row)) continue;

    // The lot needs a separate house that stands mainly on it.
    if (!main?.residential || main === b || mainLot(main) !== i) continue;

    // Leave the lot to a house with its own study, apart from reviewed
    // outbuildings.
    const study = drawn.get(i);
    if (study && !retained(b,P,study)) continue;

    // Walk draws the house itself, or its model has a measured gap to this
    // outbuilding.
    const besideModel = modeled.has(main[4]) && clear(b);
    if (!ordinary.has(main[4]) && !besideModel) continue;

    found.push([row,id,i,lot[1],lot[2],share,main[4],mesh?.[0] ?? null]);
  }
  return found;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const {B,P}=await localCity();
  console.log(JSON.stringify(candidates(B,P)));
}
