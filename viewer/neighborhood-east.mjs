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
import { mason, drawMason } from "./neighborhood-east-mason.mjs";
import { rear, drawRear } from "./neighborhood-east-inman-rear.mjs";
import { inman, drawInman } from "./neighborhood-east-inman.mjs";
import { windsor, drawWindsor } from "./neighborhood-east-windsor.mjs";
import { bayHouse, drawBayHouse } from "./neighborhood-east-erie-bay.mjs";
import { erie, drawErie } from "./neighborhood-east-erie.mjs";
import { prince, drawPrince } from "./neighborhood-east-prince.mjs";
import { prospect, drawProspect } from "./neighborhood-east-prospect.mjs";
import { tremont, drawTremont } from "./neighborhood-east-tremont.mjs";
import { courtside, drawCourtside } from "./neighborhood-east-courtside.mjs";
import { hamilton, drawHamilton } from "./neighborhood-east-hamilton.mjs";
import { brickworks, drawBrickworks } from "./neighborhood-east-brickworks.mjs";
import { fairmont, drawFairmont } from "./neighborhood-east-fairmont.mjs";
import { franklin, drawFranklin } from "./neighborhood-east-franklin.mjs";
import { franklinCorner, drawFranklinCorner } from "./neighborhood-east-franklin-corner.mjs";
import { mansard, drawMansard } from "./neighborhood-east-mansard.mjs";
import { rindge, drawRindge } from "./neighborhood-east-rindge.mjs";
import { carriage, drawCarriage } from "./neighborhood-east-perry.mjs";
import { elm, drawElm } from "./neighborhood-east-elm.mjs";
import { columbia, drawColumbia } from "./neighborhood-east-columbia.mjs";
import { place, drawPlace } from "./neighborhood-east-place.mjs";
import { antrim, drawAntrim } from "./neighborhood-east-antrim.mjs";
import { brookline, drawBrookline } from "./neighborhood-east-brookline.mjs";
import { harvardPorch, drawHarvardPorch } from "./neighborhood-east-harvard-porch.mjs";
import { hamiltonGable, drawHamiltonGable } from "./neighborhood-east-hamilton-gable.mjs";
import { otisDormers, drawOtisDormers } from "./neighborhood-east-otis-dormers.mjs";
import { lopezBays, drawLopezBays } from "./neighborhood-east-lopez-bays.mjs";
import { perryPath, drawPerryPath } from "./neighborhood-east-perry-path.mjs";
import { pearlYard, drawPearlYard } from "./neighborhood-east-pearl-yard.mjs";
import { putnamCourt, drawPutnam } from "./neighborhood-east-putnam.mjs";
import { websterCorner, drawWebsterCorner } from "./neighborhood-east-webster-corner.mjs";
import { sodenCourt, drawSodenCourt } from "./neighborhood-east-soden-court.mjs";
import { rollins, drawRollins } from "./neighborhood-east-rollins.mjs";
import { corcoran, drawCorcoran } from "./neighborhood-east-corcoran.mjs";
import { lancaster, drawLancaster } from "./neighborhood-east-lancaster.mjs";
import { jeffersonFive, drawJeffersonFive } from "./neighborhood-east-jefferson.mjs";
import { thingvalla, drawThingvalla } from "./neighborhood-east-thingvalla.mjs";
import { hubbard, drawHubbard } from "./neighborhood-east-hubbard.mjs";
import { shellStation, studies as fuel } from "./neighborhood-shell-station.mjs";
import { riceGable, drawRiceGable } from "./neighborhood-east-rice-gable.mjs";
import { elmGable, drawElmGable } from "./neighborhood-east-elm-gable.mjs";
import { broadwayCourt, drawBroadwayCourt } from "./neighborhood-east-broadway-court.mjs";
import { decatur, drawDecatur } from "./neighborhood-east-decatur.mjs";
import { amoryCourt, drawAmoryCourt } from "./neighborhood-east-amory-court.mjs";
import { allstonCourt, drawAllstonCourt } from "./neighborhood-east-allston-court.mjs";
import { elmBay, drawElmBay } from "./neighborhood-east-elm-bay.mjs";
import { elmPorch, drawElmPorch } from "./neighborhood-east-elm-porch.mjs";
import { clifton, drawClifton } from "./neighborhood-east-clifton.mjs";
import { griswold, drawGriswold } from "./neighborhood-east-griswold.mjs";
import { terrace, drawTerrace } from "./neighborhood-east-holworthy.mjs";
import { closeFactory, drawClose } from "./neighborhood-east-close.mjs";
import { chemical, drawChemical } from "./neighborhood-east-chemical.mjs";
import { synagogue, drawSynagogue } from "./neighborhood-east-synagogue.mjs";
import { fuller, drawFuller } from "./neighborhood-east-fuller.mjs";
export const studies = {
  ...closeFactory,
  ...chemical,
  ...synagogue,
  ...fuller,
  ...fuel,
  ...terrace,
  ...griswold,
  ...clifton,
  ...broadwayCourt,
  ...decatur,
  ...amoryCourt,
  ...elmGable,
  ...riceGable,
  ...corcoran,
  ...lancaster,
  ...jeffersonFive,
  ...thingvalla,
  ...hubbard,
  ...allstonCourt,
  ...elmBay,
  ...elmPorch,
  ...rollins,
  ...sodenCourt,
  ...websterCorner,
  ...perryPath,
  ...pearlYard,
  ...putnamCourt,
  ...lopezBays,
  ...otisDormers,
  ...hamiltonGable,
  ...harvardPorch,
  ...brookline,
  ...antrim,
  ...columbia,
  ...place,
  ...elm,
  ...rindge,
  ...carriage,
  ...mansard,
  ...franklinCorner,
  ...franklin,
  ...brickworks,
  ...fairmont,
  ...windsor,
  ...bayHouse,
  ...erie,
  ...prince,
  ...prospect,
  ...tremont,
  ...courtside,
  ...hamilton,
  ...mason,
  ...rear,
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
  if (drawClose(f, pen)) return true;
  if (drawChemical(f, pen)) return true;
  if (drawSynagogue(f, pen)) return true;
  if (drawFuller(f, pen)) return true;
  if (shellStation(f, pen)) return true;
  if (terrace[f.row]) return drawTerrace(f, pen);
  if (griswold[f.row]) return drawGriswold(f, pen);
  if (clifton[f.row]) return drawClifton(f, pen);
  if (broadwayCourt[f.row]) return drawBroadwayCourt(f, pen);
  if (decatur[f.row]) return drawDecatur(f, pen);
  if (amoryCourt[f.row]) return drawAmoryCourt(f, pen);
  if (corcoran[f.row]) return drawCorcoran(f, pen);
  if (lancaster[f.row]) return drawLancaster(f, pen);
  if (jeffersonFive[f.row]) return drawJeffersonFive(f, pen);
  if (thingvalla[f.row]) return drawThingvalla(f, pen);
  if (hubbard[f.row]) return drawHubbard(f, pen);
  if (perryPath[f.row]) return drawPerryPath(f, pen);
  if (pearlYard[f.row]) return drawPearlYard(f, pen);
  if (elmGable[f.row]) return drawElmGable(f, pen);
  if (riceGable[f.row]) return drawRiceGable(f, pen);
  if (allstonCourt[f.row]) return drawAllstonCourt(f, pen);
  if (elmBay[f.row]) return drawElmBay(f, pen);
  if (elmPorch[f.row]) return drawElmPorch(f, pen);
  if (putnamCourt[f.row]) return drawPutnam(f, pen);
  if (rollins[f.row]) return drawRollins(f, pen);
  if (sodenCourt[f.row]) return drawSodenCourt(f, pen);
  if (websterCorner[f.row]) return drawWebsterCorner(f, pen);
  if (hamiltonGable[f.row]) return drawHamiltonGable(f, pen);
  if (otisDormers[f.row]) return drawOtisDormers(f, pen);
  if (lopezBays[f.row]) return drawLopezBays(f, pen);
  if (harvardPorch[f.row]) return drawHarvardPorch(f, pen);
  if (brookline[f.row]) return drawBrookline(f, pen);
  if (antrim[f.row]) return drawAntrim(f, pen);
  if (columbia[f.row]) return drawColumbia(f, pen);
  if (place[f.row]) return drawPlace(f, pen);
  if (elm[f.row]) return drawElm(f, pen);
  if (rindge[f.row]) return drawRindge(f, pen);
  if (carriage[f.row]) return drawCarriage(f, pen);
  if (mansard[f.row]) return drawMansard(f, pen);
  if (franklinCorner[f.row]) return drawFranklinCorner(f, pen);
  if (franklin[f.row]) return drawFranklin(f, pen);
  if (brickworks[f.row]) return drawBrickworks(f, pen);
  if (fairmont[f.row]) return drawFairmont(f, pen);
  if (windsor[f.row]) return drawWindsor(f, pen);
  if (bayHouse[f.row]) return drawBayHouse(f, pen);
  if (erie[f.row]) return drawErie(f, pen);
  if (prince[f.row]) return drawPrince(f, pen);
  if (prospect[f.row]) return drawProspect(f, pen);
  if (tremont[f.row]) return drawTremont(f, pen);
  if (courtside[f.row]) return drawCourtside(f, pen);
  if (hamilton[f.row]) return drawHamilton(f, pen);
  if (mason[f.row]) return drawMason(f, pen);
  if (rear[f.row]) return drawRear(f, pen);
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
