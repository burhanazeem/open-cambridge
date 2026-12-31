// BU Duan Family Center for Computing & Data Sciences. The west elevation
// faces BU Bridge. Its inclined sunscreen is interrupted by two runs of
// vertical silver blades. North and south have different return panels.
import { site } from "./boston-site.mjs";
import { front } from "./boston-fronts.mjs";

const glass = 0x99afc5, trim = 0x404d60, soffit = 0x5a6773;
const { cdsSilver: silver, cdsDiagonal: diagonal, cdsCopper: copper } = front;

// West, south, east, north limits in the building's own axes, then absolute
// elevations and visible horizontal divisions. The 2019 City model supplies
// the setbacks. The June 2025 BU Bridge view shows the west screen runs
// and the Commonwealth Avenue view locates the copper returns on the south.
export const cdsTiers = [
  [-77,-47,44,74, 77,113,2, diagonal,copper,copper],
  [-55,-47,68,74, 113,156,3, silver,silver,copper],
  [-55,-70,68,52, 156,187,2, silver,silver,silver],
  [-77,-70,44,52, 187,233,3, diagonal,copper,silver],
  [-77,-47,44,74, 233,264,2, diagonal,copper,copper],
  [-54,-47,68,74, 264,309,3, silver,silver,copper],
];

const east = 2450, northing = -10170, turn = -.16;
const c = Math.cos(turn), s = Math.sin(turn);

// The older lidar classifies three high returns at the construction site
// as trees. Test the podium and tower in site coordinates, including a
// little clearance for the crowns, without removing the street trees.
export function underComputingCenter(x, y) {
  const a = x-east, b = y-northing;
  if (a < -110 || a > 240 || Math.abs(b) > 135) return false;
  const u = a*c+b*s, v = b*c-a*s, gap = 12;
  return u >= -78-gap && v >= -70-gap &&
    ((u <= 68+gap && v <= 74+gap) || (u <= 212+gap && v <= 4+gap));
}

// In Light graphics there is no facade shader. Use a coarser, single
// plane for each group of blades along the two stepped elevations.
function blades(h, x, b, t, lo, hi, west, style) {
  const slope = style === diagonal ? .37 : 0;
  const tone = slope ? 0x604943 : 0xdde0de;
  const gap = (t-b) / (slope ? 26 : 20);
  const start = west ? t : b, sign = west ? -1 : 1;
  const point = (u, z) => [x+sign*.24,start+sign*u,z];
  const shift = slope*(hi-lo);
  for (let a = gap/2; a < t-b+shift; a += gap) {
    // Intersect each sloping centerline with the two side jambs.
    const from = Math.max(0,a-shift), to = Math.min(t-b-.95,a);
    if (slope && (to <= from || from >= t-b-.95)) continue;
    const z0 = slope ? lo+(a-to)/slope : lo;
    const z1 = slope ? lo+(a-from)/slope : hi;
    h.surface([point(to,z0), point(to+.95,z0), point(from+.95,z1), point(from,z1)], tone);
  }
}

export function computingCenter(context) {
  const h = site(context, east, northing, turn);
  const { slab, surface, trim: band } = h;
  const wall = (floor, sides) => ({
    floor, sides, bay: 5.8, glass: true, roof: 0x747e82, style: front.blue,
  });
  // Recessed lobby, a low classroom wing along Commonwealth Avenue and
  // the smaller glass enclosure on its roof terrace.
  const lobby = [[-63,-54],[58,-54],[58,-70],[186,-70],[186,-44],[201,-44],
    [201,-3],[186,-3],[186,3],[52,4],[52,52],[-37,52],[-37,35],[-63,35]];
  context.block(h.ring(lobby), 9, 37, 0x567585, wall(24));
  const podium = [[-78,-70],[212,-70],[212,4],[52,4],[52,52],[-78,52]];
  context.block(h.ring(podium),37,77,glass,wall(20,[copper,diagonal,silver,copper,copper,diagonal]));
  const underside = (a,b,c,d,z) => surface([[a,b,z],[a,d,z],[c,d,z],[c,b,z]],soffit);
  underside(-78,-70,212,4,37);
  underside(-78,4,52,52,37);
  slab(134,-23,107,44,77,94,0x809aa8,wall(17));
  slab(62,-14,37,33,77,94,0x819899,wall(17));
  band(133,-22,112,47,94,97.5,trim,0x8c9495);
  band(132,-68,155,3,77,79,0x596946);
  for (const [l,b,r,t,lo,hi,floors,ends,south,north] of cdsTiers) {
    const w = r-l, d = t-b, x = (l+r)/2, y = (b+t)/2;
    slab(x,y,w,d,lo,hi,glass,wall((hi-lo)/floors,[south,ends,north,ends]));
    if (!h.detailed) {
      blades(h, l, b, t, lo, hi, true, ends);
      blades(h, r, b, t, lo, hi, false, ends);
      for (const [v,style,direction] of [[t,north,-1],[b,south,1]]) {
        if (style !== copper) continue;
        for (let u = l+2; u < r-2; u += 6.05) {
          const line = v-direction*.24;
          h.strip([u-direction*1.2,line], [u+direction*1.2,line], lo, hi, 0x8e473d);
        }
      }
    }
    // Close the undersides of the cantilevers. A thin fascia continues around
    // all four edges, even when High's filtered metal screens are turned off.
    underside(l,b,r,t,lo);
    band(x,y,w+.7,d+.7,hi-.78,hi+.05,trim,0x778387);
  }
  slab(8,14,75,58,309,318.9,0x9c9fa1,{windows:false,roof:0xa1a8a8});
  if (h.detailed) {
    band(8,14,76,59,317.5,319,0xd8d8d4,0xa6adb0);
    // Narrow glazed end of the low wing on Commonwealth Avenue.
    for (let i=0; i<7; i++) {
      const x = 51 + 5.8*i;
      h.strip([x,-70.55],[x+.6,-70.55],37,77,trim);
    }
  }
}
