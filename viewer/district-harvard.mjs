import { civicStudies, drawCivic } from "./district-harvard-civic.mjs";
import { brattleStudies, drawBrattle } from "./district-harvard-brattle.mjs";
import { radcliffeStudies, drawRadcliffe } from "./district-harvard-radcliffe.mjs";
import { huronStudies, drawHuron } from "./district-harvard-huron.mjs";
import { quincyStudies, drawQuincy } from "./district-harvard-quincy.mjs";
import { academicStudies, drawAcademic } from "./district-harvard-academic.mjs";
import { collegeStudies, drawCollege } from "./district-harvard-college.mjs";
import { yardStudies, drawYard } from "./district-harvard-yard.mjs";
import { squareStudies, drawSquare } from "./district-harvard-square.mjs";
// Harvard Square and the Yard. All marks are original illustrations on
// Walk wall planes. See walk/DISTRICT-HARVARD.md for evidence and limits.
import { parish, memorial } from "./district-harvard-churches.mjs";
export const studies = {
  ...squareStudies,
  ...yardStudies,
  ...collegeStudies,
  ...academicStudies,
  ...quincyStudies,
  ...huronStudies,
  ...radcliffeStudies,
  ...brattleStudies,
  ...civicStudies,
  7706: {
    id: "319-19",
    name: "First Parish in Cambridge",
    use: "civic",
    kind: "wood",
    tone: 0xdad1bf,
    roof: 0x53595d,
    floors: 2,
    bearing: 81.3,
    frontWidth: 28,
    crown: [74.2, 0x414952, "metal", true],
    blank: true,
  },
  7791: {
    id: "318-13",
    name: "Memorial Church",
    use: "civic",
    kind: "brick",
    tone: 0x975044,
    roof: 0x686767,
    floors: 2,
    bearing: 192.9,
    frontWidth: 53.6,
    crown: [94.9, 0xe3dece, "stucco", true],
    blank: true,
  },
};
export function draw(f, p, study) {
  switch (f.row) {
    case 7706:
      parish(f, p);
      return true;
    case 7791:
      memorial(f, p);
      return true;
    default:
      return (
        drawSquare(f, p) ||
        drawYard(f, p) ||
        drawCollege(f, p) ||
        drawAcademic(f, p) ||
        drawQuincy(f, p) ||
        drawHuron(f, p) ||
        drawRadcliffe(f, p) ||
        drawBrattle(f, p) ||
        drawCivic(f, p)
      );
  }
}
