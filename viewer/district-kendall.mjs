// Kendall Square • read walk/DISTRICT-KENDALL.md for evidence and limits.
// Bearings face out from City walls. All drawing dimensions are in feet.
import { corners, corner } from "./district-kendall-corners.mjs";
import { gateway } from "./district-kendall-station.mjs";
import { engineSeven } from "./district-kendall-engine.mjs";

import { industrial, koch, broad, whitaker } from "./district-kendall-labs.mjs";

import { one, five } from "./district-kendall-centers.mjs";

import { proto, akamai } from "./district-kendall-towers.mjs";

import { offices, hotel, whitehead } from "./district-kendall-broadway.mjs";

import { mills, works } from "./district-kendall-mills.mjs";

import { third, apartments, riverfront } from "./district-kendall-third.mjs";

import { crossing, drawCrossing } from "./district-kendall-crossing.mjs";

export const studies = {
  ...crossing,
  ...third,
  ...mills,
  ...corners,
  17920: {
    id: "674-4",
    name: "Kendall / MIT · Southbound Gateway",
    tone: 0x879aa4,
    roof: 0xa5b1b6,
    kind: "metal",
    floors: 1,
    use: "civic",
    bearing: 5.58,
    frontWidth: 3.62,
    frontX: 7010.63,
    frontY: -5681.91,
    seams: true,
    canopy: true,
    blank: true,
  },
  14055: {
    id: "672-8",
    name: "Whitaker College · MIT E25",
    tone: 0x914531,
    kind: "brick",
    use: "academic",
    floors: 6,
    bearing: 275.4,
    frontWidth: 59.1,
    blank: true,
  },
  17176: {
    id: "672-4",
    name: "MIT E18",
    tone: 0x9c6248,
    kind: "brick",
    use: "academic",
    floors: 6,
    bearing: 275.5,
    frontWidth: 62.7,
    blank: true,
    crown: [74, 0x969490, "metal"],
  },
  14185: {
    id: "625-3",
    name: "Whitehead Institute",
    tone: 0x99755f,
    kind: "concrete",
    use: "lab",
    floors: 7,
    bearing: 185.8,
    blank: true,
    crown: [109.7, 0x8e9191, "metal"],
  },
  14206: {
    id: "625-2",
    landing: [28.55, 16.2, 8.65],
    name: "Residence Inn Boston Cambridge",
    tone: 0x985441,
    kind: "brick",
    use: "hotel",
    floors: 15,
    bearing: 29.1,
    frontWidth: 57.1,
    frontX: 6547,
    frontY: -5080,
    upper: true,
    inset: 44,
    blank: true,
  },
  15502: {
    id: "643-8",
    landing: [13.49, 17.2, 20.1],
    name: "Boston Marriott Cambridge",
    tone: 0x985849,
    kind: "brick",
    use: "hotel",
    floors: 25,
    bearing: 5.2,
    frontX: 7065,
    frontY: -5360,
    upper: true,
    inset: 65,
    groundInset: 19,
    blank: true,
  },
  14238: {
    id: "625-1",
    name: "Eight Cambridge Center",
    tone: 0x925444,
    kind: "brick",
    use: "office",
    floors: 9,
    bearing: 29.6,
    blank: true,
    crown: [127.1, 0x838784, "metal"],
  },
  15503: {
    id: "643-1",
    name: "Four Cambridge Center",
    tone: 0x955748,
    kind: "brick",
    use: "office",
    floors: 12,
    bearing: 5.5,
    frontX: 6754,
    frontY: -5182,
    blank: true,
    crown: [162.1, 0x92918f, "metal"],
  },
  16869: {
    id: "591-19",
    landing: [90.49, 5.4, 12.5],
    name: "Ten Cambridge Center",
    tone: 0xb8846b,
    kind: "brick",
    use: "office",
    floors: 7,
    bearing: 209.3,
    blank: true,
    crown: [95.1, 0x878a89, "metal"],
  },
  17774: {
    id: "643-7",
    landing: [58.53, 20.64, 17.12],
    name: "Proto · 88 Ames",
    tone: 0xbabfbf,
    kind: "metal",
    use: "residential",
    floors: 22,
    bearing: 299.5,
    frontWidth: 117.1,
    sourceHeight: 202.2,
    height: 254,
    blank: true,
  },
  14298: {
    id: "591-15",
    name: "145 Broadway",
    tone: 0x808b94,
    kind: "glass",
    use: "office",
    floors: 19,
    bearing: 209.5,
    frontX: 6314,
    frontY: -4810,
    sourceHeight: 177.7,
    height: 250,
    blank: true,
  },
  16858: {
    id: "625-7",
    name: "Broad Institute · Richard N. Merkin Building",
    tone: 0xdad8cf,
    kind: "concrete",
    use: "lab",
    floors: 7,
    bearing: 185.7,
    frontWidth: 73.6,
    sourceHeight: 284,
    height: 141,
    blank: true,
  },
  14180: {
    id: "625-4",
    landing: [49.53, 14, 3.5],
    name: "Broad Institute · Ted and Vada Stanley Building",
    tone: 0xc9c7bd,
    kind: "concrete",
    use: "lab",
    floors: 12,
    bearing: 119.7,
    frontWidth: 88.2,
    upper: true,
    blank: true,
    crown: [214.6, 0x949da2, "metal"],
  },
  15500: {
    id: "643-4",
    name: "Five Cambridge Center",
    tone: 0x935240,
    kind: "brick",
    use: "office",
    floors: 12,
    bearing: 185.6,
    frontWidth: 160,
    section: true,
    upper: true,
    inset: 38,
    crown: [160.54, 0x989691, "metal"],
  },
  17773: {
    id: "643-6",
    landing: [30.09, 14, 6.6],
    name: "One Cambridge Center",
    tone: 0x935b4a,
    kind: "brick",
    use: "office",
    floors: 12,
    bearing: 185.4,
    upper: true,
  },
  17023: {
    id: "672-7",
    name: "Ford Building · MIT E19",
    tone: 0x986c54,
    kind: "brick",
    floors: 7,
    use: "academic",
    bearing: 5.5,
    blank: true,
  },
  15496: {
    id: "668-76",
    landing: [34.29, 16.9, 15.5],
    name: "Koch Institute · MIT 76",
    tone: 0xcac5b5,
    kind: "stone",
    floors: 7,
    use: "lab",
    bearing: 5.6,
    frontWidth: 144.9,
    section: true,
    upper: true,
    blank: true,
    crown: [115.7, 0x999e9c, "metal"],
  },
  14051: {
    id: "672-2",
    landing: [18.99, 34.1, 4.6],
    name: "Kendall Hotel · Engine 7",
    tone: 0xa04e37,
    kind: "brick",
    floors: 7,
    use: "hotel",
    bearing: 5.45,
    frontWidth: 38,
    upper: true,
    blank: true,
  },
};

// Individual thresholds where the illustrated doors would open onto
// turf. The shared apron material follows the ground below mapped walks.
// Width and reach follow each setback. See walk/DISTRICT-KENDALL.md.
function landing(p, [x, width, depth]) {
  const l = x - width / 2,
    r = x + width / 2;
  p.apron([
    [l, 0],
    [r, 0],
    [r, depth],
    [l, depth],
  ]);
}

export function draw(f, pen, study) {
  if (f.front && !f.base && study.landing) landing(pen, study.landing);
  if (corners[f.row]) return corner(f, pen);
  if (f.row === 17920) return gateway(f, pen);
  if (f.row === 16849) return riverfront(f, pen);
  if (f.row === 14252 || f.row === 14297) return apartments(f, pen, study);
  if (crossing[f.row]) return drawCrossing(f, pen);
  if (mills[f.row]) return works(f, pen, study);
  if (f.row === 17023 || f.row === 17176) return industrial(f, pen, study);
  if (f.row === 15496) return koch(f, pen);
  if (f.row === 15500) return five(f, pen, study);
  if (f.row === 17773) return one(f, pen, study);
  if (f.row === 16858 || f.row === 14180) return broad(f, pen);
  if (f.row === 17774) return proto(f, pen, study);
  if (f.row === 14298) return akamai(f, pen, study);
  if (f.row === 14185) return whitehead(f, pen);
  if (f.row === 14206 || f.row === 15502) return hotel(f, pen);
  if (f.row === 14238 || f.row === 15503 || f.row === 16869) return offices(f, pen, study);
  if (f.row === 14055) return whitaker(f, pen);
  if (f.row === 14051) return engineSeven(f, pen);
  return false;
}
