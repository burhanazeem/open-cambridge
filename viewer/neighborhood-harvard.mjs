// Additional elevations in Old Cambridge. These are render-only studies.
// See walk/NEIGHBORHOOD-HARVARD.md for dated sources and limitations.
import { kennedy, drawKennedy } from "./neighborhood-harvard-kennedy.mjs";
import { winthrop, drawWinthrop } from "./neighborhood-harvard-winthrop.mjs";
import { adams, drawAdams } from "./neighborhood-harvard-adams.mjs";
import { anchors, drawAnchors } from "./neighborhood-harvard-anchors.mjs";
import { memorialHall, drawMemorialHall } from "./neighborhood-harvard-memorial.mjs";
import { clubs, drawClubs } from "./neighborhood-harvard-clubs.mjs";
import { cottages, drawCottages } from "./neighborhood-harvard-cottages.mjs";
import { corners, drawCorners } from "./neighborhood-harvard-corners.mjs";
import { pavilions, drawPavilions } from "./neighborhood-harvard-pavilions.mjs";
import { story, drawStory } from "./neighborhood-harvard-story.mjs";
import { auburn, drawAuburn } from "./neighborhood-harvard-auburn.mjs";
import { courts, drawCourts } from "./neighborhood-harvard-courts.mjs";
import { hilliard, drawHilliard } from "./neighborhood-harvard-hilliard.mjs";
import { yard, drawYard } from "./neighborhood-harvard-yard.mjs";
import { cgis, drawCgis } from "./neighborhood-harvard-cgis.mjs";
import { prescott, drawPrescott } from "./neighborhood-harvard-prescott.mjs";
import { baptist, drawBaptist } from "./neighborhood-harvard-baptist.mjs";
import { ware, drawWare } from "./neighborhood-harvard-ware.mjs";
import { chapel, drawChapel } from "./neighborhood-harvard-chapel.mjs";
import { kirkland, drawKirkland } from "./neighborhood-harvard-kirkland.mjs";
import { divinity, drawDivinity } from "./neighborhood-harvard-divinity.mjs";
import { francis, drawFrancis } from "./neighborhood-harvard-francis.mjs";
import { garden, drawGarden } from "./neighborhood-harvard-garden.mjs";
import { radcliffe, drawRadcliffe } from "./neighborhood-harvard-radcliffe.mjs";
import { parish, drawParish } from "./neighborhood-harvard-paul.mjs";
import { johns, drawJohns } from "./neighborhood-harvard-johns.mjs";
import { quadrangle, drawQuadrangle } from "./neighborhood-harvard-quadrangle.mjs";
import { library, drawLibrary } from "./neighborhood-harvard-library.mjs";
import { meeting, drawMeeting } from "./neighborhood-harvard-meeting.mjs";
import { lampoon, drawLampoon } from "./neighborhood-harvard-lampoon.mjs";
import { science, drawScience } from "./neighborhood-harvard-science.mjs";
import { brattle, drawBrattle } from "./neighborhood-harvard-brattle.mjs";
import { museum, drawMuseum } from "./neighborhood-harvard-museum.mjs";
import { austin, drawAustin } from "./neighborhood-harvard-austin.mjs";
import { james, drawJames } from "./neighborhood-harvard-james.mjs";
import { busch, drawBusch } from "./neighborhood-harvard-busch.mjs";
import { langdell, drawLangdell } from "./neighborhood-harvard-langdell.mjs";
import { pudding, drawPudding } from "./neighborhood-harvard-pudding.mjs";
import { westmorly, drawWestmorly } from "./neighborhood-harvard-westmorly.mjs";
import { yenching, drawYenching } from "./neighborhood-harvard-yenching.mjs";
import { swartz, drawSwartz } from "./neighborhood-harvard-swartz.mjs";
import { semitic, drawSemitic } from "./neighborhood-harvard-semitic.mjs";
import { conant, drawConant } from "./neighborhood-harvard-conant.mjs";
import { currier, drawCurrier } from "./neighborhood-harvard-currier.mjs";
import { cabot, drawCabot } from "./neighborhood-harvard-cabot.mjs";

import { conductors, drawConductors } from "./neighborhood-harvard-conductors.mjs";
import { jarvis, drawJarvis } from "./neighborhood-harvard-jarvis.mjs";
import { peabodyCourt, drawPeabodyCourt } from "./neighborhood-harvard-peabody-court.mjs";

export const studies = {
  ...kennedy,
  ...winthrop,
  ...adams,
  ...anchors,
  ...memorialHall,
  ...clubs,
  ...cottages,
  ...corners,
  ...pavilions,
  ...story,
  ...auburn,
  ...courts,
  ...hilliard,
  ...yard,
  ...cgis,
  ...prescott,
  ...baptist,
  ...ware,
  ...chapel,
  ...kirkland,
  ...divinity,
  ...francis,
  ...garden,
  ...radcliffe,
  ...parish,
  ...johns,
  ...quadrangle,
  ...library,
  ...meeting,
  ...lampoon,
  ...science,
  ...brattle,
  ...museum,
  ...austin,
  ...james,
  ...busch,
  ...langdell,
  ...pudding,
  ...westmorly,
  ...yenching,
  ...swartz,
  ...semitic,
  ...conant,
  ...currier,
  ...cabot,
  ...conductors,
  ...jarvis,
  ...peabodyCourt,
};
export function draw(f, p, s) {
  return (
    drawKennedy(f, p, s) ||
    drawWinthrop(f, p, s) ||
    drawAdams(f, p, s) ||
    drawAnchors(f, p, s) ||
    drawMemorialHall(f, p, s) ||
    drawClubs(f, p, s) ||
    drawCottages(f, p, s) ||
    drawCorners(f, p, s) ||
    drawPavilions(f, p, s) ||
    drawStory(f, p, s) ||
    drawAuburn(f, p, s) ||
    drawCourts(f, p, s) ||
    drawHilliard(f, p, s) ||
    drawYard(f, p, s) ||
    drawCgis(f, p, s) ||
    drawPrescott(f, p, s) ||
    drawBaptist(f, p, s) ||
    drawWare(f, p, s) ||
    drawChapel(f, p, s) ||
    drawKirkland(f, p, s) ||
    drawDivinity(f, p, s) ||
    drawFrancis(f, p, s) ||
    drawGarden(f, p, s) ||
    drawRadcliffe(f, p, s) ||
    drawParish(f, p, s) ||
    drawJohns(f, p, s) ||
    drawQuadrangle(f, p, s) ||
    drawLibrary(f, p, s) ||
    drawMeeting(f, p, s) ||
    drawLampoon(f, p, s) ||
    drawScience(f, p, s) ||
    drawBrattle(f, p, s) ||
    drawMuseum(f, p, s) ||
    drawAustin(f, p, s) ||
    drawJames(f, p, s) ||
    drawBusch(f, p, s) ||
    drawLangdell(f, p, s) ||
    drawPudding(f, p, s) ||
    drawWestmorly(f, p, s) ||
    drawYenching(f, p, s) ||
    drawSwartz(f, p, s) ||
    drawSemitic(f, p, s) ||
    drawConant(f, p, s) ||
    drawCurrier(f, p, s) ||
    drawCabot(f, p, s) ||
    drawConductors(f, p, s) ||
    drawJarvis(f, p, s) ||
    drawPeabodyCourt(f, p, s)
  );
}
