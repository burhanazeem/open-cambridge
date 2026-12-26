// Central and Inman. See walk/DISTRICT-SQUARES.md for parcel links,
// conflicting addresses, permit dates and roof-height cross checks.
import { museum } from "./district-science.mjs";
import { mall, cinema, parkway } from "./district-fresh-pond.mjs";
import { alewife, drum, connector } from "./district-alewife.mjs";
import { cambridgeSide, canal, pharmacy } from "./district-canal.mjs";
import { firstMarket, thorndike, stationThree } from "./district-first.mjs";
import { superior, registry, artsCenter } from "./district-courts.mjs";
import { mainLibrary, school, marketplace } from "./district-broadway.mjs";
import { lunder } from "./district-lunder.mjs";
import { hotel, whiteCorner, galleria, shoppingCenter } from "./district-porter.mjs";
import { station, coffeeBlock, eastShops, bankCorner } from "./district-inman.mjs";
import { baptist } from "./district-central.mjs";
import { western, library, manning } from "./district-civic.mjs";

const brass = 0xebd0a0,
  wine = 0x772e2c,
  pine = 0x234b46,
  slate = 0x354653,
  cream = 0xe7dabb,
  ivory = 0xd9d4c3,
  ink = 0x292c2d;

function row(id, name, kind, tone, floors, use, bearing, extra = {}) {
  return { id, name, kind, tone, floors, use, bearing, ...extra };
}

const central = {
  14265: row("604-5", "Central Square Church", "brick", 0x984733, 1, "civic", 39.86, {
    frontWidth: 20,
    frontX: 1956,
    frontY: -4736,
    blank: true,
    crown: [81, 0x394540, "metal", true],
    roof: 0x515959,
  }),
  4853: row("604-4", "Former police headquarters", "stone", 0xc1b29a, 4, "civic", 174, {
    frontWidth: 74,
    upper: true,
    roof: 0x55645f,
  }),
  14235: row(
    "624-4",
    "Central Square Branch and Green Street Garage",
    "concrete",
    0xb2aa99,
    2,
    "civic",
    129,
    {
      sourceHeight: 206.3,
      height: 25.4,
      frontWidth: 126,
      blank: true,
      roof: 0x787777,
    },
  ),
  16860: row("624-5", "Manning Apartments", "metal", 0xc4c8c6, 19, "residential", 129, {
    upper: true,
    inset: 14,
    frame: slate,
    glass: 0,
    bay: 10.8,
  }),
  14256: row("624-1", "Church Corner apartments", "brick", 0x994e3d, 9, "residential", 309, {
    frontWidth: 52,
    pattern: "pairs",
    sill: 0xb2987d,
    trim: 0x733b2e,
    frame: ivory,
    bay: 14.28,
  }),
  16871: row("592-10", "17 Central Square", "brick", 0x894430, 1, "shop", 173, {
    shops: [
      [0.32, "", ink],
      [0.47, "INDIA PAVILION", wine, 0x983e31, brass],
      [0.21, "", pine],
    ],
  }),
  14337: row("592-9", "Western Avenue at Green Street", "brick", 0xb2684d, 1, "shop", 172, {
    shops: [[1, "BEDWORKS", 0x4e4235, 0x6a3730]],
    frontWidth: 26,
  }),
  14432: row("596-4", "Prospect Street retail block", "brick", 0x9c593e, 1, "shop", 309, {
    shops: [
      [25, "", ink],
      [31, "", pine],
      [22, "", 0x494347, 0x643d3d],
      [33, "", 0x415760],
      [37, "CUSTOM EYES", slate, 0x445355],
    ],
  }),
  14375: row("592-4", "371 Green Street", "brick", 0xa0644d, 1, "office", 218, {
    pattern: "pairs",
    bay: 14.3,
    frame: slate,
  }),
  16865: row("624-2", "Green Street club building", "brick", 0xa0563e, 3, "civic", 39, {
    sourceHeight: 113.2,
    height: 50,
    pattern: "arch",
    bay: 11.6,
    cornice: 1.4,
    frame: 0x54504a,
  }),
  16866: row("624-3", "280 Green Street", "wood", 0xadad9e, 2, "shop", 39, {
    sourceHeight: 113.2,
    height: 24,
    shops: [[1, "", pine]],
    trim: ivory,
  }),
  16602: row("604-2", "380 Green Street", "brick", 0x9e5744, 2, "office", 39, {
    sourceHeight: 82.1,
    height: 31,
    pattern: "pairs",
    bay: 11.5,
    trim: 0xd3bda1,
  }),
  16862: row("631-18", "20–22 Pearl Street", "brick", 0x96523f, 4, "shop", 218, {
    shops: [[1, "PEPPER SKY’S", 0x4a3c38, 0x6b3833, cream]],
    pattern: "pairs",
    frame: ivory,
  }),
  16861: row("631-2", "24 Pearl Street", "wood", 0xb8a699, 3, "shop", 219, {
    sourceHeight: 72.7,
    height: 38,
    trim: ivory,
    frame: cream,
    shops: [[1, "LANNER", 0x433c35, 0x73382c, brass]],
  }),
  14389: row("551-41", "93 Bishop Allen Drive", "brick", 0xa55f46, 3, "office", 39, {
    pattern: "factory",
    bay: 12.1,
    trim: 0xd5c29c,
    frame: ink,
  }),
  4723: row("627-5", "282 Franklin Street", "brick", 0x904333, 2, "office", 39, {
    pattern: "mill",
    frame: 0x374244,
    trim: 0xbfa889,
    bay: 12.9,
  }),
};

const inman = {
  7377: row("368-14", "Inman Square Fire Station", "brick", 0x954731, 3, "civic", 47.8, {
    upper: true,
    blank: true,
    roof: 0x514946,
  }),
  7477: row("341-9", "1369 to the Lilypad", "wood", 0xc6bca4, 2, "shop", 189.8, {
    roof: 0x504b44,
    trim: ivory,
    frame: 0x443933,
    cornice: 1.28,
  }),
  7525: row("341-6", "Cambridge Street hardware block", "brick", 0x985639, 1, "shop", 190, {
    shops: [
      [0.39, "gather here", 0x547575, 0x598a87],
      [0.61, "INMAN SQUARE HARDWARE", 0x783334, 0x963c30],
    ],
  }),
  7444: row("340-9", "1301 Cambridge Street", "brick", 0xad6851, 1, "shop", 190, {
    shops: [
      [26, "ALBERTINE PRESS", ink],
      [22, "WE THIEVES", 0x414137],
      [28, "", 0x664533],
      [24, "CHRISTINA’S", 0x4f4333, 0x673731],
    ],
  }),
  7434: row("339-32", "Cambridge Street at Prospect", "brick", 0x9a4f3d, 3, "shop", 189, {
    frontX: 3695,
    frontY: -1616,
    trim: 0xc2ac8b,
    frame: 0x443d35,
  }),
  7336: row("370-1", "1360 Cambridge Street", "brick", 0x9b513c, 3, "office", 10, {
    frontWidth: 57,
    trim: 0xd5bc92,
    frame: 0x444846,
    pattern: "arch",
    bay: 9.4,
    cornice: 1.43,
  }),
  7511: row("343-8", "1381 Cambridge Street", "brick", 0x8c4030, 3, "office", 190, {
    pattern: "arch",
    shops: [
      [19, "", 0x493c36],
      [35, "", pine, 0x274238],
    ],
    frame: slate,
    cornice: 1.47,
  }),
  16743: row("368-13", "1398 Cambridge Street", "concrete", 0xc8bba8, 1, "office", 10, {
    sourceHeight: 64.7,
    height: 16.1,
    frame: 0x423f3d,
    pattern: "pairs",
    bay: 12.2,
  }),
  16742: row("370-2", "Cambridge and Hampshire retail wing", "concrete", 0xc5b599, 1, "shop", 10, {
    sourceHeight: 48.8,
    height: 16,
    frontX: 3294,
    frontY: -1607,
    shops: [[1, "", 0x4b4539]],
  }),
  16744: row("339-30", "1279 Cambridge Street", "brick", 0xaa664e, 1, "shop", 189, {
    sourceHeight: 44.6,
    height: 15,
    shops: [[1, "URBAN HEARTH", 0x383938, 0x635940]],
  }),
  16747: row("343-9", "225 Hampshire Street", "brick", 0xbc8663, 3, "shop", 230, {
    shops: [[1, "PUNJABI DHABA", 0x833320, 0xb45527, 0xf2d45c]],
    frame: ink,
  }),
  7402: row("364-8", "1412 Cambridge Street", "brick", 0x995b49, 1, "shop", 10, {
    shops: [
      [0.42, "INMAN PHARMACY", pine, 0x274f43],
      [0.58, "", 0x3a4342],
    ],
  }),
  7280: row("370-4", "1296 Cambridge Street", "brick", 0x996044, 3, "shop", 10, {
    pattern: "pairs",
    shops: [[1, "", 0x505840, 0x55593e]],
    frame: ivory,
  }),
  7293: row("370-3", "1304 Cambridge Street", "brick", 0xb9765c, 1, "shop", 10, {
    shops: [
      [1, "", slate],
      [1, "", wine, wine],
    ],
    trim: cream,
  }),
};

const porter = {
  11679: row("131-1", "Lunder Arts Center", "wood", 0xe0dbd0, 2, "civic", 274.3, {
    frontX: -1893,
    frontY: 3082,
    frontWidth: 37.5,
    blank: true,
    sourceHeight: 107.6,
    height: 29,
    peak: 54,
    roof: 0x5f6362,
  }),
  11859: row("119-4", "Hotel 1868", "brick", 0x8f543f, 5, "hotel", 77.95, {
    frontWidth: 5.7,
    frontX: -2038,
    frontY: 3569,
    blank: true,
    upper: true,
    roof: 0x495259,
  }),
  12213: row("99-1", "White Street shopping center", "brick", 0x95543e, 1, "shop", 143.3, {
    frontWidth: 269,
    minW: 0.6,
    blank: true,
    sourceHeight: 71.7,
    height: 23,
    roof: 0x747678,
  }),
  12009: row("99-4", "White Street at Massachusetts Avenue", "brick", 0x985d40, 2, "shop", 228, {
    blank: true,
  }),
  11970: row("111-4", "Porter Square Galleria", "brick", 0xa66247, 2, "shop", 253.3, {
    blank: true,
    upper: true,
  }),
  16818: row("111-7", "818 Somerville Avenue", "brick", 0x9a5843, 3, "shop", 216.5, {
    frontWidth: 72,
    shops: [
      [1, "", ink],
      [1, "", pine],
    ],
    pattern: "pairs",
    frame: ink,
    bay: 9.2,
  }),
};
const broadway = {
  7796: row("328-1", "Cambridge Rindge and Latin · west campus", "concrete", 0xbdb9af, 3, "civic", 208, {
    section: true,
    frontWidth: 77,
    upper: true,
    blank: true,
    roof: 0x817f7a,
  }),
  7756: row("328-2", "Rindge and War Memorial · east campus", "stone", 0xbfb9a8, 3, "civic", 10, {
    section: true,
    frontWidth: 92,
    frontBase: 3,
    frontX: 500,
    frontY: -1127,
    upper: true,
    blank: true,
  }),
  7800: row("282-71", "Cambridge Street at the high school", "brick", 0x91533f, 1, "shop", 190, {
    frontWidth: 172,
    shops: [
      [36, "SKENDERIAN APOTHECARY", pine],
      [33, "CAMBRIDGE PIZZERIA", wine],
      [48, "HARVARD MARKET", 0x413b43],
      [32, "ASARO BAKERY", 0x414846, 0x564341],
      [23, "", ink],
    ],
  }),
  7503: row("349-4", "Broadway Marketplace", "brick", 0xa35641, 1, "shop", 27.3, {
    frontWidth: 42.6,
  }),
  7318: row("366-5", "454 Broadway", "brick", 0x97513b, 1, "office", 28, {
    frontWidth: 90,
    pattern: "factory",
    frame: slate,
    bay: 13.65,
    trim: ivory,
  }),
  7622: row("328-8", "Cambridge Public Library · Main Library", "stone", 0xb2a18e, 3, "civic", 208, {
    frontWidth: 178,
    blank: true,
    minW: 1.2,
    upper: true,
    inset: 16,
    roof: 0x8f4833,
  }),
};
const east = {
  15505: row("512-4", "Museum of Science · Charles River Dam", "brick", 0x99563e, 5, "civic", 34, {
    frontWidth: 127.4,
    frontX: 10965,
    frontY: -3630,
    upper: true,
    groundInset: 12,
    inset: 20,
    section: true,
    blank: true,
    roof: 0x827f79,
  }),
  15187: row("468-8", "CambridgeSide and CanalSide", "brick", 0x9c5038, 3, "shop", 279.5, {
    sourceHeight: 109.1,
    height: 57.6,
    peak: 70,
    frontWidth: 78.2,
    frontX: 9364,
    frontY: -3611,
    blank: true,
    roof: 0x97928a,
  }),
  16921: row("468-11", "First Street retail and garage wing", "brick", 0x965036, 5, "shop", 279.5, {
    blank: true,
    roof: 0x888785,
  }),
  16920: row("468-7", "60 First Street", "brick", 0x995039, 6, "office", 279.5, {
    upper: true,
    section: true,
    blank: true,
    roof: 0x8e9190,
  }),
  5542: row("468-3", "One Canal Park", "brick", 0x874639, 4, "office", 279.5, {
    frontWidth: 153,
    blank: true,
  }),
  16918: row("468-9", "10 Canal Park", "brick", 0x98563e, 6, "office", 304, {
    frontWidth: 146,
    bay: 11.76,
    pattern: "pairs",
    frame: slate,
    trim: cream,
  }),
  16919: row("468-10", "Hotel Marlowe", "brick", 0xa0543a, 7, "hotel", 125, {
    frontWidth: 157,
    bay: 12.5,
    pattern: "pairs",
    trim: 0xdbcaaf,
    frame: ink,
  }),
  17158: row("571-2", "One Rogers Street", "metal", 0x9fa9aa, 7, "office", 279.5, {
    frontWidth: 153,
    bay: 6.78,
    frame: slate,
  }),
  17134: row("431-3", "Cambridge Street pharmacy", "brick", 0x91503c, 1, "shop", 10, {
    frontWidth: 129,
    blank: true,
  }),
  5623: row("483-2", "Thorndike mill block", "brick", 0x984e38, 4, "office", 100, {
    pattern: "mill",
    frontWidth: 151,
    bay: 12.58,
    frame: ink,
    trim: 0xccaf8d,
    cornice: 1.26,
  }),
  5364: row("505-1", "56 Second Street", "brick", 0x924d36, 4, "office", 279.5, {
    pattern: "arch",
    bay: 9.71,
    frame: slate,
    trim: ivory,
    cornice: 1.4,
  }),
  6161: row("431-5", "203 Cambridge Street", "brick", 0x92523c, 4, "office", 10, {
    pattern: "arch",
    frontWidth: 19,
    frame: ivory,
    trim: 0xc1a889,
    cornice: 1.3,
    bay: 8.87,
  }),
  15199: row("502-1", "40 Thorndike", "metal", 0xae593c, 20, "office", 10, {
    frontWidth: 141,
    upper: true,
    section: true,
    inset: 66,
    blank: true,
    roof: 0x828686,
  }),
  15197: row("505-2", "First Street Garage and Market", "concrete", 0x976e55, 5, "garage", 100, {
    frontWidth: 200,
    groundInset: 35,
    blank: true,
    roof: 0x797676,
  }),
  6275: row("431-7", "East Cambridge Fire Station", "brick", 0xab4c33, 2, "civic", 10, {
    frontWidth: 20,
    blank: true,
    roof: 0x5e5e5d,
  }),
  6012: row("454-1", "Middlesex South Registry of Deeds", "brick", 0x9a4e3a, 4, "civic", 10, {
    frontWidth: 67,
    blank: true,
    roof: 0x69635d,
  }),
  5697: row("479-1", "Old Middlesex County Courthouse", "brick", 0x94513e, 3, "civic", 279.4, {
    frontWidth: 58.9,
    blank: true,
    roof: 0x535754,
    crown: [41.78, 0xe0d2b5, "wood"],
  }),
  5660: row("479-2", "Multicultural Arts Center and courthouse wing", "brick", 0x93503d, 3, "civic", 99, {
    frontWidth: 40,
    frontX: 8958,
    frontY: -2884,
    blank: true,
    roof: 0x4e5958,
  }),
};
const northwest = {
  12358: row("81-3", "Fresh Pond Mall", "brick", 0x985435, 2, "shop", 300.64, {
    frontWidth: 277,
    blank: true,
    roof: 0xadaba3,
  }),
  12382: row("81-1", "Fresh Pond cinema", "concrete", 0xded8c8, 1, "shop", 283, {
    frontWidth: 100,
    blank: true,
  }),
  12191: row("76-23", "199–201 Alewife Brook Parkway", "brick", 0x9a5138, 2, "shop", 131, {
    frontWidth: 85,
    blank: true,
    shops: [[1, "DUNKIN’", 0x63352a, 0xc16a34]],
  }),
  12226: row("76-24", "211–215 Alewife Brook Parkway", "brick", 0xa55b43, 1, "shop", 131, {
    frontWidth: 79,
    blank: true,
    shops: [[1, "TRADER JOE’S", wine, wine]],
    trim: cream,
  }),
  12043: row("76-27", "Alewife Brook Parkway · south shops", "brick", 0x8c4b3c, 1, "shop", 311, {
    frontWidth: 104,
    blank: true,
    shops: [
      [48, "GENKI YA", ink],
      [56, "KAPPY’S", wine],
    ],
  }),
  11972: row("81-9", "Freepoint Hotel", "brick", 0x935342, 4, "hotel", 240, {
    frontWidth: 87,
    frame: slate,
    bay: 13.21,
    pattern: "pairs",
  }),
  13467: row("35-1", "Alewife Station", "drum", 0xb9ad98, 5, "station", 159.8, {
    frontWidth: 37.7,
    frontX: -7923,
    frontY: 6431,
    blank: true,
    roof: 0x928e82,
  }),
  15592: row("999-4185", "Alewife · west parking ramp", "drum", 0xb9ad98, 1, "garage", 240, {
    blank: true,
    minW: 1,
    roof: 0x8f887b,
  }),
  15593: row("999-4186", "Alewife · east parking ramp", "drum", 0xb9ad98, 1, "garage", 130, {
    sourceHeight: 110.6,
    height: 68.9,
    blank: true,
    minW: 1,
    roof: 0x8f887b,
  }),
  3444: row("999-3371", "Alewife · west parking link", "concrete", 0xada590, 2, "garage", 160, {
    type: "OVHD-WALKWAY",
    sourceHeight: 63.6,
    height: 60.1,
    soffit: 36.2,
    upper: true,
    blank: true,
    minW: 1,
    roof: 0x817c73,
  }),
  13259: row("42-12", "One Alewife Center", "glass", 0x708591, 5, "office", 2, {
    upper: true,
    section: true,
    frontWidth: 298,
    trim: 0x8a978f,
    frame: slate,
    bay: 6.13,
  }),
  13076: row("44-4", "100 Cambridgepark Drive", "brick", 0x905141, 5, "office", 2, {
    pattern: "factory",
    trim: 0xb79880,
    frame: slate,
    bay: 14.26,
  }),
  17832: row("42-1", "101 Cambridgepark Drive", "glass", 0x758b93, 5, "office", 179, {
    frontWidth: 31,
    trim: 0xa5a59d,
    frame: slate,
    bay: 6.81,
  }),
  17938: row("42-10", "125 Cambridgepark Drive", "glass", 0x708285, 6, "office", 148, {
    frontWidth: 89,
    frame: slate,
    bay: 6.74,
  }),
  13051: row("44-8", "30 Cambridgepark Drive", "brick", 0xb07150, 8, "residential", 2, {
    frontWidth: 93,
    trim: 0xd3ba9d,
    frame: slate,
    pattern: "pairs",
    bay: 13.8,
  }),
  17189: row("44-14", "50 Cambridgepark Drive", "metal", 0x9fa29e, 8, "residential", 2, {
    frontWidth: 139,
    frame: ivory,
    trim: 0xbbaa97,
    bay: 8.31,
    glass: 0,
    shops: [
      [43, "", slate],
      [39, "", ink],
      [57, "", pine],
    ],
  }),
};
export const studies = { ...central, ...inman, ...porter, ...broadway, ...east, ...northwest };

export function draw(f, pen, study) {
  switch (f.row) {
    case 12191:
    case 12226:
    case 12043:
      return parkway(f, pen, study);
    case 15505:
      return museum(f, pen);
    case 12358:
      return mall(f, pen);
    case 12382:
      return cinema(f, pen);
    case 13467:
      return alewife(f, pen);
    case 15592:
    case 15593:
      return drum(f, pen);
    case 3444:
      return connector(f, pen);
    case 15187:
    case 16921:
      return cambridgeSide(f, pen);
    case 16920:
    case 5542:
      return canal(f, pen, study);
    case 17134:
      return pharmacy(f, pen);
    case 15199:
      return thorndike(f, pen);
    case 15197:
      return firstMarket(f, pen);
    case 6275:
      return stationThree(f, pen);
    case 6012:
      return registry(f, pen);
    case 5697:
      return superior(f, pen);
    case 5660:
      return artsCenter(f, pen);
    case 7503:
      return marketplace(f, pen);
    case 7756:
    case 7796:
      return school(f, pen);
    case 7622:
      return mainLibrary(f, pen);
    case 11679:
      return lunder(f, pen);
    case 11859:
      return hotel(f, pen);
    case 12213:
      return shoppingCenter(f, pen);
    case 12009:
      return whiteCorner(f, pen);
    case 11970:
      return galleria(f, pen);
    case 14265:
      return baptist(f, pen);
    case 4853:
      return western(f, pen);
    case 14235:
      return library(f, pen);
    case 16860:
      return manning(f, pen);
    case 7377:
      return station(f, pen);
    case 7477:
      return coffeeBlock(f, pen);
    case 7434:
      return eastShops(f, pen, study);
    case 7336:
      return bankCorner(f, pen, study);
    default:
      return false;
  }
}
