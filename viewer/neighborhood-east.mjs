// Illustrations on East Cambridge walls not already owned by a study.
// See walk/NEIGHBORHOOD-EAST.md for sources, row identity and limitations.
import { auburn, drawAuburn } from "./neighborhood-east-auburn.mjs";
import { pilgrim, drawPilgrim } from "./neighborhood-east-pilgrim.mjs";
import { maple, mobility } from "./neighborhood-east-hub.mjs";

import { binney, drawBinney } from "./neighborhood-east-binney.mjs";

import { infill, drawInfill } from "./neighborhood-east-infill.mjs";

import { cross, drawWorks } from "./neighborhood-east-works.mjs";

import { cinema, drawCinema } from "./neighborhood-east-cinema.mjs";
import { technology, drawTechnology } from "./neighborhood-east-technology.mjs";

import { broadway, drawBroadway } from "./neighborhood-east-broadway.mjs";
import { towers, drawTowers } from "./neighborhood-east-towers.mjs";
import { ames, drawAmes } from "./neighborhood-east-ames.mjs";
import { eastern, drawEastern } from "./neighborhood-east-eastern.mjs";
import { press, drawPress } from "./neighborhood-east-press.mjs";
import { parkway, drawParkway } from "./neighborhood-east-parkway.mjs";
import { canal, drawCanal } from "./neighborhood-east-canal.mjs";
import { first, drawFirst } from "./neighborhood-east-first.mjs";
import { mills, drawMills } from "./neighborhood-east-mills.mjs";
import { shed, drawShed } from "./neighborhood-east-shed.mjs";
import { education, drawEducation } from "./neighborhood-east-education.mjs";
import { crossing, drawCrossing } from "./neighborhood-east-crossing.mjs";
import { northpoint, drawNorthpoint } from "./neighborhood-east-northpoint.mjs";
import { highway, drawHighway } from "./neighborhood-east-highway.mjs";
import { sciarappa, drawSciarappa } from "./neighborhood-east-sciarappa.mjs";
import { civic, drawCivic } from "./neighborhood-east-civic.mjs";
import { sixth, drawSixth } from "./neighborhood-east-sixth.mjs";
import { inman, drawInman } from "./neighborhood-east-inman.mjs";
import { windsor, drawWindsor } from "./neighborhood-east-windsor.mjs";
export const studies = {
  ...windsor,
  ...inman,
  ...sixth,
  ...civic,
  ...sciarappa,
  ...highway,
  ...northpoint,
  ...crossing,
  ...education,
  ...shed,
  ...mills,
  ...first,
  ...canal,
  ...parkway,
  ...press,
  ...eastern,
  ...auburn,
  ...pilgrim,
  ...ames,
  ...towers,
  ...broadway,
  ...binney,
  ...infill,
  ...cross,
  ...cinema,
  ...technology,
  17900: maple,
};

export function draw(f, pen, study) {
  if (windsor[f.row]) return drawWindsor(f, pen);
  if (inman[f.row]) return drawInman(f, pen, study);
  if (sixth[f.row]) return drawSixth(f, pen, study);
  if (civic[f.row]) return drawCivic(f, pen, study);
  if (sciarappa[f.row]) return drawSciarappa(f, pen, study);
  if (highway[f.row]) return drawHighway(f, pen, study);
  if (northpoint[f.row]) return drawNorthpoint(f, pen, study);
  if (crossing[f.row]) return drawCrossing(f, pen, study);
  if (education[f.row]) return drawEducation(f, pen, study);
  if (shed[f.row]) return drawShed(f, pen, study);
  if (mills[f.row]) return drawMills(f, pen, study);
  if (first[f.row]) return drawFirst(f, pen, study);
  if (canal[f.row]) return drawCanal(f, pen, study);
  if (parkway[f.row]) return drawParkway(f, pen, study);
  if (press[f.row]) return drawPress(f, pen, study);
  if (eastern[f.row]) return drawEastern(f, pen, study);
  if (auburn[f.row]) return drawAuburn(f, pen);
  if (pilgrim[f.row]) return drawPilgrim(f, pen);
  if (ames[f.row]) return drawAmes(f, pen, study);
  if (towers[f.row]) return drawTowers(f, pen, study);
  if (broadway[f.row]) return drawBroadway(f, pen, study);
  if (cinema[f.row]) return drawCinema(f, pen);
  if (technology[f.row]) return drawTechnology(f, pen, study);
  switch (f.row) {
    case 17900:
      return mobility(f, pen);
    default:
      return drawWorks(f, pen) || drawInfill(f, pen, study) || drawBinney(f, pen, study);
  }
}
