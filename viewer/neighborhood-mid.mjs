import { norfolk } from "./neighborhood-norfolk.mjs";
import { turrets } from "./neighborhood-turrets.mjs";
import { halls } from "./neighborhood-halls.mjs";
import { sanctuary } from "./neighborhood-sanctuary.mjs";
import { houses } from "./neighborhood-houses.mjs";
import { roman } from "./neighborhood-roman.mjs";
import { grocery } from "./neighborhood-grocery.mjs";
import { cafes } from "./neighborhood-cafes.mjs";
import { arcade } from "./neighborhood-arcade.mjs";
import { mansards } from "./neighborhood-mansards.mjs";
import { service } from "./neighborhood-service.mjs";
import { broadway } from "./neighborhood-broadway.mjs";
import { longfellow } from "./neighborhood-longfellow.mjs";
import { spaulding } from "./neighborhood-spaulding.mjs";
import { cha } from "./neighborhood-cha.mjs";
import { hovey } from "./neighborhood-hovey.mjs";
import { crossing } from "./neighborhood-crossing.mjs";
import { workshop } from "./neighborhood-workshop.mjs";
import { prospect } from "./neighborhood-prospect.mjs";
// Mid-Cambridge and the approaches to the squares. See walk/NEIGHBORHOOD-MID.md.
import { firstUnited } from "./neighborhood-chapel.mjs";

import { formerChapel } from "./neighborhood-inman-roof.mjs";
import { inmanStreet } from "./neighborhood-inman.mjs";

function site(id, name, kind, tone, floors, use, bearing, extra = {}) {
  return { id, name, kind, tone, floors, use, bearing, ...extra };
}

export const studies = {
  7541: site("343-7", "Springfield Street · Pita", "wood", 0xe5ddc9, 2, "shop", 98.3, {
    entry: false,
    roof: 0x514941,
  }),
  7548: site("343-6", "237 Hampshire · former clinic", "brick", 0xa66048, 2, "office", 227.4, {
    upper: true,
    frontWidth: 10.38,
    entry: false,
  }),
  7561: site("341-4", "Olé · Springfield Street", "wood", 0xbc754d, 1, "shop", 280.6, {
    entry: false,
    roof: 0x574841,
  }),
  7643: site("343-3", "Moona · Hampshire Street", "brick", 0xa2553b, 3, "shop", 227.6, {
    frontWidth: 15.58,
    entry: false,
    frame: 0xe1d7c4,
  }),
  7645: site("343-2", "253 Hampshire Street", "brick", 0x984d38, 1, "shop", 228.1, {
    frontWidth: 23.12,
    entry: false,
  }),
  7172: site("374-8", "Zuzu’s Petals", "wood", 0x959b84, 2, "shop", 46.5, { entry: false }),
  7410: site("339-31", "Oak Bistro · Cambridge at Prospect", "wood", 0xc2ac89, 3, "shop", 189.9, {
    frontWidth: 28.1,
    upper: true,
    entry: false,
  }),
  17101: site("370-8", "Beauty’s Pizza · Hampshire patio", "wood", 0x4b4640, 1, "shop", 228, {
    entry: false,
  }),
  6985: site("370-15", "187 Hampshire · street building", "wood", 0x554239, 1, "shop", 228, { entry: false }),
  6900: site("374-23", "114 Inman · former church", "wood", 0xe6e4d8, 2, "residential", 297.4, {
    sourceHeight: 45.8,
    height: 17.2,
    peak: 55.4,
    entry: false,
  }),
  7371: site("364-9", "First United Presbyterian Church", "stucco", 0xe5d5af, 1, "civic", 28.38, {
    upper: true,
    frontWidth: 31.85,
    blank: true,
    roof: 0x48404a,
  }),
  6580: site("415-3", "168 Hampshire · Brooklyn Bagel Factory", "metal", 0xd7d3cb, 4, "shop", 48, {
    upper: true,
    section: true,
    entry: false,
  }),
  6765: site("394-10", "7-Eleven · 275 Prospect", "concrete", 0xb6a68b, 1, "shop", 118, { entry: false }),
  6978: site("377-20", "Al Barah Market · Prospect Street", "wood", 0xa3aca5, 3, "shop", 296, {
    entry: false,
    frontWidth: 19.31,
  }),
  6844: site("394-8", "186 Hampshire · barbershop", "wood", 0x80523b, 3, "shop", 47, {
    entry: false,
    frontWidth: 14,
  }),
  7036: site("374-13", "192 Hampshire Street", "wood", 0x899286, 2, "shop", 48, {
    entry: false,
    upper: true,
    minH: 7.5,
    section: true,
  }),
  6524: site("374-50", "100 Inman · former General Microfilm", "brick", 0xb48659, 3, "office", 298, {
    frontWidth: 78.69,
    upper: true,
    section: true,
    entry: false,
  }),
  7267: site("370-5", "1280 Cambridge · former showroom", "brick", 0xd4c3ab, 2, "office", 10, {
    entry: false,
    upper: true,
    section: true,
  }),
  6569: site("394-12", "259 Prospect · utility building", "concrete", 0x978d84, 1, "office", 118, {
    entry: false,
  }),
  16737: site("370-6", "1264 Cambridge · copper oriel", "wood", 0x82624e, 4, "residential", 9.3, {
    upper: true,
    frontBase: 1,
    entry: false,
  }),
  7246: site("370-7", "1260 Cambridge at Prospect", "brick", 0x965a47, 2, "office", 9.2, { entry: false }),
  7087: site("370-13", "299 Prospect · classrooms", "brick", 0x955943, 1, "office", 117, { entry: false }),
  7137: site("374-9", "126 Inman Street", "concrete", 0xc0b29f, 1, "office", 297, {
    entry: false,
    frontWidth: 45,
  }),
  6694: site("403-1", "Immanuel Seventh-day Adventist Church", "wood", 0xd5d1bf, 1, "civic", 228, {
    entry: false,
    roof: 0x5b5753,
    blank: true,
  }),
  17963: site("302-1", "Temporary Station 10 · Hovey Avenue", "metal", 0xe1dfd6, 1, "civic", 99, {
    sourceHeight: null,
    height: 10.84,
    peak: 19.54,
    entry: false,
    frontWidth: 87.5,
  }),
  7916: site("324-3", "Cambridge Hospital · Camelia Avenue", "brick", 0x9c7565, 5, "office", 189, {
    frontWidth: 25.84,
    frontX: 1962,
    frontY: -1272,
    entry: false,
    roof: 0x77736a,
  }),
  8257: site("303-18", "Spaulding · entrance tower", "brick", 0xb5865e, 4, "office", 189, {
    entry: false,
    upper: true,
    section: true,
    frontWidth: 112.19,
    roof: 0x574f4b,
  }),
  16768: site("303-29", "Youville · Cambridge Street wing", "brick", 0xb58869, 7, "residential", 190, {
    entry: false,
    upper: true,
    section: true,
    frontWidth: 112,
  }),
  7925: site("302-21", "1595 Cambridge Street", "brick", 0x998079, 2, "office", 190, { entry: false }),
  7624: site("337-7", "Coady Florist · 1540 Cambridge", "brick", 0x835044, 1, "shop", 10, { entry: false }),
  6162: site("364-56", "Longfellow School · Broadway court", "brick", 0x914d39, 3, "civic", 208, {
    frontWidth: 93.72,
    blank: true,
    entry: false,
    roof: 0xafa99c,
  }),
  5832: site("368-76", "Broadway Bicycle School", "wood", 0x79a1bb, 2, "shop", 207, {
    entry: false,
    frontWidth: 22.63,
    upper: true,
    roof: 0x494641,
  }),
  5855: site("464-4", "barismo · Hubley Auction House", "brick", 0x91523e, 1, "shop", 27, {
    entry: false,
    blank: true,
  }),
  5811: site("473-2", "Dennis Lane House · 362 Broadway", "wood", 0x4d6070, 3, "residential", 27, {
    entry: false,
    upper: true,
    frontBase: 0,
    roof: 0x514e53,
  }),
  5778: site("473-4", "358 Broadway · projecting bay", "wood", 0xbcb392, 3, "residential", 28, {
    entry: false,
    frontWidth: 4.97,
  }),
  5717: site("473-9", "350 Broadway · corner display", "concrete", 0xc3b994, 2, "residential", 27, {
    entry: false,
  }),
  5459: site("455-4", "Richdale · 321 Broadway", "stucco", 0xd68974, 1, "shop", 208, { entry: false }),
  5319: site("999-3459", "322 Broadway · fuel island", "metal", 0x565a5b, 1, "shop", 28, {
    type: "GAS-STATION",
    upper: true,
    section: true,
    inset: 20,
    groundInset: 12,
    frontBase: 1,
    frontWidth: 1.8,
    frontX: 2885.44,
    frontY: -3136,
    minW: 1.41,
    minH: 1.09,
    sourceHeight: 15.6,
    sourcePeak: 16.742,
    sourceDate: "2018-04-12",
    entry: false,
    blank: true,
    roof: 0x90918d,
  }),
  15179: site("488-2", "322 Broadway · service bays", "concrete", 0xc6c7bc, 1, "shop", 28, { entry: false }),
  5706: site("445-28", "341 Broadway · dormered roof", "wood", 0xe9e6de, 2, "residential", 208, {
    blank: true,
    entry: false,
    section: true,
    upper: true,
    minH: 3.1,
    roof: 0x54575c,
  }),
  5701: site("445-29", "339 Broadway · west entry", "wood", 0xdbd1ae, 2, "residential", 209, {
    blank: true,
    entry: false,
    section: true,
    upper: true,
    minH: 3.1,
    roof: 0x534f55,
  }),
  5635: site("445-5", "335 Broadway · arched pair", "wood", 0xd8d6b8, 2, "residential", 207, {
    blank: true,
    entry: false,
    upper: true,
    minH: 2.43,
    section: true,
    frontX: 2614,
    frontY: -2892,
    roof: 0x524f54,
  }),
  5599: site("445-30", "331 Broadway · garden", "wood", 0xd9d0b4, 2, "residential", 207, {
    blank: true,
    entry: false,
    upper: true,
    minH: 2.3,
    section: true,
    frontX: 2686,
    frontY: -2930,
    roof: 0x565259,
  }),
  5473: site("455-25", "323 Broadway · salmon house", "wood", 0xbb6351, 2, "residential", 208, {
    blank: true,
    entry: false,
    upper: true,
    minH: 2.42,
    section: true,
    roof: 0x937456,
  }),
  16942: site("455-22", "329 Broadway · projecting gable", "wood", 0xebe1d3, 2, "residential", 208, {
    blank: true,
    entry: false,
    roof: 0x575358,
  }),
  5488: site("488-4", "336 Broadway · roof bay", "wood", 0xe5e3da, 2, "office", 28, {
    blank: true,
    entry: false,
    frontWidth: 7.89,
    frontX: 2556,
    frontY: -2963,
    upper: true,
    section: true,
    minH: 3.34,
    roof: 0x555159,
  }),
  5528: site("488-3", "342 Broadway · red shutters", "wood", 0xece6da, 2, "office", 28, {
    blank: true,
    entry: false,
    roof: 0x585355,
  }),
  15184: site("462-35", "307 Broadway · center hall", "wood", 0xe5e2d8, 2, "residential", 208, {
    blank: true,
    entry: false,
    roof: 0x505154,
  }),
  5928: site("464-1", "370 Broadway · shops and paired bays", "wood", 0xccc6bd, 3, "office", 28, {
    frontWidth: 32.72,
    entry: false,
  }),
  437: site("488-14", "328 Broadway · carriage house", "wood", 0x837d78, 2, "residential", 27, {
    frontWidth: 23.92,
    entry: false,
    roof: 0x525155,
  }),
  15160: site("511-1", "Koreana · Prospect and Broadway", "stucco", 0xb4a791, 1, "shop", 298, {
    blank: true,
    entry: false,
  }),
  14673: site("542-9", "Cicada · 106 Prospect", "wood", 0x373738, 1, "shop", 298, {
    blank: true,
    entry: false,
  }),
  14841: site("523-11", "Whole Foods Market · Prospect Street", "brick", 0xa36349, 1, "shop", 117, {
    entry: false,
    blank: true,
  }),
  14926: site("511-5", "130 Prospect · double-height round arches", "brick", 0x99523b, 3, "office", 295, {
    entry: false,
  }),
  14756: site("523-14", "Prospect Congregational Church · 99 Prospect", "brick", 0x98503c, 2, "church", 118, {
    blank: true,
    entry: false,
    upper: true,
    section: true,
    frontWidth: 25.18,
    roof: 0x544846,
  }),
  14659: site("542-1", "102 Prospect · yellow bays", "wood", 0xeee1af, 3, "residential", 298, {
    entry: false,
    frontWidth: 14,
    upper: true,
    section: true,
    blank: true,
  }),
  17890: site("542-6", "112–114 Prospect · paired houses", "wood", 0xede4d8, 2, "residential", 298, {
    entry: false,
    frontX: 2741.5,
    frontY: -3682,
    upper: true,
    section: true,
    roof: 0x494546,
  }),
  14632: site("542-13", "96 Prospect · brown mansard", "wood", 0x60564c, 2, "residential", 298, {
    entry: false,
    upper: true,
    section: true,
    minH: 2.51,
    roof: 0x4c4644,
  }),
  14658: site("523-1", "93 Prospect · white mansard", "wood", 0xeee9db, 2, "residential", 118, {
    entry: false,
    upper: true,
    section: true,
    minH: 2.51,
    frontWidth: 6.68,
    roof: 0x56504b,
  }),
  14552: site("570-3", "St. Mary Orthodox Church · 8 Inman", "wood", 0xe3dfd5, 2, "church", 311, {
    entry: false,
    sourceHeight: 75,
    height: 46.91,
    peak: 75.84,
    blank: true,
    frontWidth: 20.42,
    roof: 0x534d4c,
  }),
  15846: site("570-1", "12 Inman · balconies", "brick", 0x855444, 8, "residential", 309, {
    entry: false,
    blank: true,
  }),
  14728: site("542-5", "55 Essex · court", "stucco", 0xdbd0b7, 8, "residential", 118, {
    entry: false,
    frontWidth: 22.2,
  }),
  16901: site("542-22", "76 Prospect · urgent care", "stucco", 0xe4e3df, 1, "office", 299, {
    entry: false,
    frontWidth: 25.85,
    upper: true,
    blank: true,
  }),
  15050: site("523-4", "40 Inman · Harvard Street towers", "brick", 0x8b4334, 4, "residential", 26, {
    blank: true,
    frontWidth: 30.17,
    sourceHeight: 57.1,
    sourcePeak: 56.103,
    sourceDate: "2010-04-14",
    entry: false,
  }),
  14338: site("551-48", "51 Norfolk · paired bays", "wood", 0xbfb6a8, 4, "residential", 117, {
    blank: true,
    entry: false,
  }),
  14356: site("602-6", "58–64 Norfolk · turret", "wood", 0xd6c9ba, 4, "residential", 297, {
    blank: true,
    entry: false,
    frontWidth: 8.44,
    roof: 0x484343,
  }),
  14392: site("551-40", "69 Norfolk · twin arches", "wood", 0xebe5d8, 2, "residential", 119, {
    entry: false,
    roof: 0x64473d,
  }),
  14448: site("589-10", "86 Norfolk · white bays", "wood", 0xeae7da, 4, "residential", 297, {
    entry: false,
    blank: true,
  }),
  14623: site("517-37", "11 Inman · raised porch", "wood", 0xe2e1dc, 2, "office", 131, {
    entry: false,
    frontWidth: 8.95,
    upper: true,
    section: true,
    roof: 0x505153,
  }),
};

export function draw(f, p, study) {
  if (norfolk(f, p, study)) return true;
  if (turrets(f, p, study)) return true;
  if (halls(f, p, study)) return true;
  if (sanctuary(f, p, study)) return true;
  if (houses(f, p, study)) return true;
  if (roman(f, p, study)) return true;
  if (grocery(f, p, study)) return true;
  if (cafes(f, p, study)) return true;
  if (arcade(f, p, study)) return true;
  if (mansards(f, p, study)) return true;
  if (service(f, p, study)) return true;
  if (broadway(f, p, study)) return true;
  if (longfellow(f, p, study)) return true;
  if (spaulding(f, p, study)) return true;
  if (cha(f, p, study)) return true;
  if (hovey(f, p, study)) return true;
  if (crossing(f, p, study)) return true;
  if (workshop(f, p, study)) return true;
  if (prospect(f, p, study)) return true;
  if (f.row === 6900) return formerChapel(f, p, study);
  if (f.row === 7371) return firstUnited(f, p, study);
  return inmanStreet(f, p, study);
}
