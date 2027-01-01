import { reservoir } from "./neighborhood-reservoir.mjs";
import { shingle } from "./neighborhood-shingle.mjs";
import { huron } from "./neighborhood-huron.mjs";
import { avenue, avenueSide } from "./neighborhood-avenue.mjs";
import { innFront } from "./neighborhood-inn.mjs";
import { parish, churchWing, parishSide } from "./neighborhood-parish.mjs";
import { upland } from "./neighborhood-upland.mjs";
import { verandas } from "./neighborhood-verandas.mjs";
import { mews } from "./neighborhood-mews.mjs";
import { russell, massGarden, officeSide } from "./neighborhood-russell.mjs";
import { engine } from "./neighborhood-engine.mjs";
import { montrose, drawMontrose } from "./neighborhood-montrose.mjs";
import { lovell, drawLovell } from "./neighborhood-lovell-block.mjs";
import { carhouse, drawCarhouse } from "./neighborhood-carhouse.mjs";
import { lowell, drawLowell } from "./neighborhood-the-lowell.mjs";
import { dodge, drawDodge } from "./neighborhood-edward-dodge.mjs";
import { higginson, drawHigginson } from "./neighborhood-higginson.mjs";
import { stoughton, drawStoughton } from "./neighborhood-stoughton.mjs";
import { rindgeTowers, studies as towers } from "./neighborhood-rindge-towers.mjs";
import { auburnGate, studies as gateway } from "./neighborhood-auburn-gate.mjs";
import { cooperFrostAustin, studies as firstPeriod } from "./neighborhood-cooper-frost-austin.mjs";
import { elmwood, elmwoodHouse } from "./neighborhood-elmwood-house.mjs";
import { hooperHouse, hooperLeeNichols } from "./neighborhood-hooper-lee-nichols.mjs";
import { hastingsHouse, oliverHastings } from "./neighborhood-oliver-hastings.mjs";
// North and West Cambridge. See walk/NEIGHBORHOOD-WEST.md.
function site(id, name, kind, tone, floors, use, bearing, extra = {}) {
  return { id, name, kind, tone, floors, use, bearing, ...extra };
}

export const studies = {
  ...montrose,
  ...lovell,
  ...carhouse,
  ...lowell,
  ...dodge,
  ...higginson,
  ...stoughton,
  ...towers,
  ...gateway,
  ...firstPeriod,
  ...elmwood,
  ...hooperLeeNichols,
  ...oliverHastings,
  12333: site("82-13", "Station 4 · North Cambridge", "brick", 0x9a4b35, 2, "civic", 224, {
    blank: true,
    entry: false,
    frontWidth: 50.7,
    section: true,
    upper: true,
    minW: 2.91,
    roof: 0x5e5655,
  }),
  16833: site("74-25", "2101 Mass Ave · inset stonework", "brick", 0xa75e47, 2, "office", 218, {
    sourceHeight: 83,
    height: 31.8,
    peak: 41.55,
    returns: officeSide,
    blank: true,
    entry: false,
    roof: 0x665650,
  }),
  18176: site("74-4", "2107 Mass Ave · Russell Street", "brick", 0xa7624d, 3, "shop", 226, {
    sourceHeight: 83,
    height: 33.2,
    peak: 44.21,
    blank: true,
    entry: false,
    roof: 0x554d45,
  }),
  12326: site("87-3", "Russell Apartments · 2050 Mass Ave", "brick", 0xa75a3d, 6, "residential", 31, {
    upper: true,
    section: true,
    blank: true,
    entry: false,
    frontWidth: 49,
    returns: massGarden,
  }),
  18058: site("72-10", "2157 Mass Ave · courtyard", "wood", 0xcfc8b4, 2, "residential", 320, {
    sourceHeight: 41.8,
    height: 17.47,
    peak: 40.97,
    entry: false,
    blank: true,
    frontWidth: 11.73,
    roof: 0x5e5649,
  }),
  18056: site("72-11", "2155 Mass Ave · courtyard", "wood", 0xcfc8b4, 2, "residential", 320, {
    sourceHeight: 41.8,
    height: 17.47,
    peak: 40.97,
    entry: false,
    blank: true,
    frontWidth: 11.65,
    roof: 0x5e5649,
  }),
  18057: site("72-12", "2153 Mass Ave · courtyard", "wood", 0xcfc8b4, 2, "residential", 320, {
    sourceHeight: 41.8,
    height: 17.47,
    peak: 40.97,
    entry: false,
    blank: true,
    frontWidth: 11.65,
    roof: 0x5e5649,
  }),
  18063: site("72-14", "2151 Mass Ave · courtyard", "wood", 0xcfc8b4, 2, "residential", 320, {
    sourceHeight: 41.8,
    height: 17.47,
    peak: 40.97,
    entry: false,
    blank: true,
    frontWidth: 11.92,
    roof: 0x5e5649,
  }),
  18062: site("72-15", "2149 Mass Ave · courtyard", "wood", 0xcfc8b4, 2, "residential", 320, {
    sourceHeight: 41.8,
    height: 17.47,
    peak: 40.97,
    entry: false,
    blank: true,
    frontWidth: 13.28,
    roof: 0x5e5649,
  }),
  18060: site("72-16", "2147 Mass Ave · courtyard", "wood", 0xcfc8b4, 2, "residential", 320, {
    sourceHeight: 41.8,
    height: 17.47,
    peak: 40.97,
    entry: false,
    blank: true,
    frontWidth: 10.65,
    roof: 0x5e5649,
  }),
  18061: site("72-17", "2145 Mass Ave · courtyard", "wood", 0xcfc8b4, 2, "residential", 320, {
    sourceHeight: 41.8,
    height: 17.47,
    peak: 40.97,
    entry: false,
    blank: true,
    frontWidth: 11.86,
    roof: 0x5e5649,
  }),
  18059: site("72-19", "2143 Mass Ave · courtyard", "wood", 0xcfc8b4, 2, "residential", 320, {
    sourceHeight: 41.8,
    height: 17.47,
    peak: 40.97,
    entry: false,
    blank: true,
    frontWidth: 17.04,
    roof: 0x5e5649,
  }),
  12558: site("72-20", "1 Russell · copper roofs", "brick", 0x985038, 3, "residential", 138, {
    entry: false,
    blank: true,
    frontWidth: 29.21,
    roof: 0x799687,
  }),
  12523: site("74-17", "8 Russell · enclosed porch", "wood", 0x82927f, 2, "residential", 317, {
    frontWidth: 22.67,
    entry: false,
    upper: true,
    section: true,
    minH: 3.17,
    roof: 0x494649,
  }),
  12543: site("74-12", "10 Russell · cream clapboards", "wood", 0xdad2bb, 2, "residential", 318, {
    entry: false,
    roof: 0x5a5554,
  }),
  11847: site("119-5", "12 Upland · red gable", "wood", 0x9e453a, 2, "residential", 351, {
    entry: false,
    roof: 0x58534c,
  }),
  11904: site("109-18", "9 Upland · brick apartments", "brick", 0x9a6040, 4, "residential", 171, {
    entry: false,
  }),
  11843: site("119-6", "16–18 Upland · projecting bay", "wood", 0xd5c398, 3, "residential", 351, {
    entry: false,
    frontWidth: 11.9,
  }),
  11908: site("109-16", "15 Upland · double bays", "wood", 0x819099, 3, "residential", 171, {
    entry: false,
    frontWidth: 8.6,
    upper: true,
    section: true,
  }),
  11906: site("109-17", "17–19 Upland · porches", "wood", 0xe9e7dd, 3, "residential", 171, {
    entry: false,
    upper: true,
    section: true,
  }),
  11790: site("119-14", "15–19 Mt Vernon · gables", "wood", 0xe9e1ce, 2, "residential", 171, {
    entry: false,
    frontX: -2142,
    frontY: 3421,
    roof: 0x535256,
  }),
  16824: site("110-4", "10 Porter · arch", "brick", 0xa9523c, 3, "residential", 339, { entry: false }),
  11997: site("110-6", "14 Porter · red doors", "wood", 0x96866d, 2, "residential", 339, {
    entry: false,
    roof: 0x544c4a,
  }),
  13060: site("56-3", "St. John the Evangelist", "brick", 0xb79876, 2, "civic", 50, {
    frontBase: 8,
    frontWidth: 34.74,
    frontX: -4135,
    frontY: 5957,
    upper: true,
    section: true,
    minH: 3.11,
    returns: churchWing,
    blank: true,
    entry: false,
    roof: 0x5d534c,
  }),
  12987: site("56-1", "St. John · parish house", "brick", 0xab8867, 2, "residential", 50, {
    upper: true,
    section: true,
    minW: 2.2,
    minH: 3.2,
    returns: parishSide,
    blank: true,
    entry: false,
    roof: 0x816a54,
  }),
  12802: site("62-2", "Cambridge House Inn", "wood", 0xd4bd7a, 2, "residential", 49, {
    frontWidth: 32.95,
    blank: true,
    entry: false,
    upper: true,
    section: true,
    minH: 3.39,
    roof: 0x5c534d,
  }),
  12826: site("62-1", "2222 Mass Ave · twin dormers", "wood", 0xdcd1ab, 2, "residential", 50, {
    frontWidth: 18.4,
    blank: true,
    entry: false,
    upper: true,
    section: true,
    roof: 0x575653,
  }),
  12730: site("62-8", "2200 Mass Ave · iron balustrade", "wood", 0xe8e4db, 2, "residential", 52, {
    frontWidth: 11.8,
    frontX: -3727,
    frontY: 5467,
    blank: true,
    entry: false,
    upper: true,
    section: true,
    roof: 0x494446,
  }),
  13150: site("45-21", "2269 Mass Ave · corner café", "wood", 0x939173, 2, "residential", 231, {
    frontWidth: 17.44,
    entry: false,
    upper: true,
    section: true,
    returns: avenueSide,
    blank: true,
    roof: 0x585452,
  }),
  12942: site("56-6", "2240 Mass Ave · covered walk", "wood", 0xd1d2cd, 3, "residential", 50, {
    frontX: -3964,
    frontY: 5770,
    frontWidth: 20.3,
    entry: false,
    upper: true,
    section: true,
    groundInset: 12,
    returns: avenueSide,
    blank: true,
  }),
  12860: site("57-13", "2211 Mass Ave · enclosed porch", "wood", 0xbfbc91, 2, "residential", 230, {
    frontWidth: 13.7,
    entry: false,
    returns: avenueSide,
    blank: true,
    roof: 0x554e4b,
  }),
  10004: site("197-30", "345 Huron · blue gable", "wood", 0x304f71, 2, "residential", 173, {
    entry: false,
    frontWidth: 28.35,
    roof: 0x565047,
  }),
  10009: site("197-31", "337 Huron · gambrel", "wood", 0xb8c293, 2, "residential", 174, {
    entry: false,
    frontWidth: 28.72,
    roof: 0x615949,
  }),
  9921: site("234-8", "328 Huron · red porches", "wood", 0xa53f34, 2, "residential", 9, {
    entry: false,
    frontWidth: 15.94,
    upper: true,
    section: true,
    roof: 0x4e4943,
  }),
  9925: site("234-5", "324 Huron · shutters", "wood", 0xd1ccc0, 2, "residential", 10, {
    entry: false,
    frontWidth: 15.28,
    upper: true,
    section: true,
    roof: 0x49423e,
  }),
  9919: site("234-7", "316 Huron · red door", "wood", 0x7a9d9c, 2, "residential", 10, {
    entry: false,
    roof: 0x645643,
  }),
  9922: site("234-4", "312 Huron · white portico", "wood", 0xd5cfc7, 2, "residential", 10, {
    entry: false,
    roof: 0x776956,
  }),
  9918: site("234-6", "306 Huron · open balcony", "stucco", 0xc6b993, 2, "residential", 10, {
    entry: false,
    roof: 0x615951,
  }),
  10081: site("215-9", "271 Huron · paired arches", "brick", 0x985b47, 4, "residential", 173, {
    entry: false,
    roof: 0x605756,
  }),
  9974: site("225-13", "377 Huron · glazed veranda", "wood", 0x677a85, 2, "residential", 165, {
    entry: false,
    frontWidth: 17.85,
    roof: 0x5a5753,
  }),
  9837: site("238-4", "382 Huron · cream gable", "wood", 0xd9d1b7, 2, "office", 346, {
    entry: false,
    frontWidth: 14.334,
    frontX: -7355,
    frontY: 1063,
    groundInset: 11,
    upper: true,
    section: true,
    roof: 0x534f47,
  }),
  9821: site("238-5", "386 Huron · cedar shingles", "wood", 0x735445, 2, "residential", 346, {
    entry: false,
    roof: 0x444846,
  }),
  9812: site("238-6", "390 Huron · gambrel", "wood", 0xd2c7bb, 2, "residential", 345, {
    entry: false,
    roof: 0x615959,
  }),
  9942: site("225-17", "389 Huron · tall green bay", "wood", 0xbbc98f, 3, "residential", 165, {
    entry: false,
    roof: 0x494649,
  }),
  12830: site("57-16", "2203 Mass Ave · carved arch", "wood", 0x8f906c, 2, "residential", 230, {
    entry: false,
    frontWidth: 18.71,
    roof: 0x504a42,
  }),
  10713: site("96-4", "Sullivan Building · Fresh Pond", "brick", 0xa85b48, 2, "civic", 42, {
    blank: true,
    entry: false,
    upper: true,
    section: true,
    frontX: -8554,
    frontY: 1967,
    frontWidth: 20.9,
    roof: 0x736f6c,
  }),
};
export function draw(f, p, study) {
  if (reservoir(f, p, study)) return true;
  if (shingle(f, p, study)) return true;
  if (huron(f, p, study)) return true;
  if (avenue(f, p, study)) return true;
  if (innFront(f, p, study)) return true;
  if (parish(f, p, study)) return true;
  if (upland(f, p, study)) return true;
  if (verandas(f, p, study)) return true;
  if (mews(f, p, study)) return true;
  if (russell(f, p, study)) return true;
  if (engine(f, p, study)) return true;
  if (drawMontrose(f, p)) return true;
  if (drawLovell(f, p)) return true;
  if (drawCarhouse(f, p)) return true;
  if (drawLowell(f, p)) return true;
  if (drawDodge(f, p)) return true;
  if (drawHigginson(f, p)) return true;
  if (drawStoughton(f, p)) return true;
  if (rindgeTowers(f, p)) return true;
  if (auburnGate(f, p)) return true;
  if (cooperFrostAustin(f, p)) return true;
  if (elmwoodHouse(f, p)) return true;
  if (hooperHouse(f, p)) return true;
  if (hastingsHouse(f, p)) return true;
  return false;
}
