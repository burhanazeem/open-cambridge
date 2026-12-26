// FY2027 parcel context is a styling hint, never a business directory.
// commercial.py checks every overlap against the cambridge-2026-12-23 snapshot.
import records from "./commercial.json" with { type: "json" };
import { fallback } from "./building-geometry.mjs";

const rows = new Map(records.map(([row,id,kind,code,permit]) =>
  [row, {id, kind, code, permit:!!permit}]));

// A parcel-wide use would mislabel a school or a shared campus here.
// Exclude only the exact snapshot row, footprint and primary parcel.
const shared = new Map([
  [4155, ["681-6", "F_760176_2956838"]],
  [5756, ["460-2", "F_772192_2960109"]],
  [11976, ["106-18", "F_755594_2966760"]],
  [12033, ["106-6", "F_755946_2967088"]],
  [13145, ["53-10", "F_756711_2969074"]],
  [17026, ["644-3", "F_763981_2957680"]],
  [17841, ["59-26", "F_753418_2968465"]],
]);
export function sharedSite(b, parcel) {
  const match = shared.get(b[4]);
  return !!match && match[0] === b[0] && match[1] === parcel?.[2];
}

// Public project descriptions and the address crosswalk are in commercial.md.
// Only use these illustrations for a missing height AND a missing City mesh.
const projects = new Map([
  [17891, ["568-7", "F_766411_2958753", 4, 60]],
  [17973, ["591-3", "F_767676_2958560", 16, 250]],
  [17977, ["620-4", "F_768990_2957973", 16, 250]],
]);

export function businessFor(b, parcel) {
  const row = b[4], match = rows.get(row);
  if (!match || match.id !== b[0] || b[2] !== "BLDG" || b.sharedSite || b[9]) return;
  const project = projects.get(row);
  if (project && project[0] === b[0] && !b[1] && !b[6] && project[1] === parcel?.[2])
    return {...match, stories:project[2], peak:project[3]};
  return match;
}

// At 585 Kendall the mapped perimeter already contains the bowed long face.
// Illustrate three tiers with modest setbacks. Keep the City's perimeter at
// street level. These proportions aren't surveyed or used by Geometry mode.
export function kendallTiers(b) {
  if (b[4] !== 17977 || b.business?.peak !== 250) return;
  const [w,s,e,n] = b.box, cx = (w+e)/2, cy = (s+n)/2;
  const vertices = [], index = [];
  for (const [bottom,top,scale] of [[0,50,1],[50,150,.965],[150,250,.93]]) {
    const shell = fallback(b,top-bottom);
    const start = vertices.length/3;
    for (let i=0; i<shell.vertices.length; i+=3) {
      const v = shell.vertices;
      vertices.push(cx + (v[i]-cx)*scale, cy + (v[i+1]-cy)*scale, bottom+v[i+2]);
    }
    for (const j of shell.index) index.push(start+j);
  }
  return {vertices, index, floor:0};
}

export function projectSources(row) {
  if (row === 17891) return [["30 Hampshire · Architect", "https://www.balance-architects.com/projects/30-hampshire"]];
  if (row === 17973) return [
    ["290 Binney · Planning Board", "https://www.cambridgema.gov/-/media/files/cdd/zoningdevel/specialpermitsadvisory/sp315/amend3/sp315_decision_20260127.pdf#page=18"],
    ["290 Binney · BXP filing", "https://www.sec.gov/Archives/edgar/data/1043121/000103754026000034/bxp-20260630.htm"],
  ];
  if (row === 17977) return [["585 Kendall · Developer", "https://www.biomedrealty.com/properties/585-kendall"]];
  return [];
}
