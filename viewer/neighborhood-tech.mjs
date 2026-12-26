// Additional, previously generic Walk facades around the Institute.
// Separate from the original MIT illustrations and the parcel evidence.
// See walk/NEIGHBORHOOD-TECH.md for references, dimensions and dates.
import { graduateWest, junctionStudy } from "./neighborhood-tech-junction.mjs";
import { vassar, onVassar } from "./neighborhood-tech-vassar.mjs";
import { albany, onAlbany } from "./neighborhood-tech-albany.mjs";
import { links, crossing } from "./neighborhood-tech-links.mjs";

import { ragonStudy, ragon } from "./neighborhood-tech-ragon.mjs";
import { mainLabs, onMainLab } from "./neighborhood-tech-main.mjs";
import { lafayette, onLafayette } from "./neighborhood-tech-lafayette.mjs";
import { decks, onDeck } from "./neighborhood-tech-decks.mjs";
import { sidney, onSidney } from "./neighborhood-tech-sidney.mjs";
import { courts, onCourts } from "./neighborhood-tech-courts.mjs";
import { village, onVillage } from "./neighborhood-tech-village.mjs";
import { tudor, onTudor } from "./neighborhood-tech-tudor.mjs";
import { erie, onErie } from "./neighborhood-tech-erie.mjs";
import { motors, onMotors } from "./neighborhood-tech-motors.mjs";
import { works, onHamilton } from "./neighborhood-tech-hamilton.mjs";
import { research, onResearch } from "./neighborhood-tech-research.mjs";
import { brookline, onBrookline } from "./neighborhood-tech-brookline.mjs";
import { putnam, onPutnam } from "./neighborhood-tech-putnam.mjs";
import { granite, onGranite } from "./neighborhood-tech-granite.mjs";
import { commons, onCommons } from "./neighborhood-tech-commons.mjs";
import { civic, onCivic } from "./neighborhood-tech-civic.mjs";
import { river, onRiver } from "./neighborhood-tech-river.mjs";
import { acorn, onAcorn } from "./neighborhood-tech-acorn.mjs";
import { dana, onDana } from "./neighborhood-tech-dana.mjs";
import { housing, onHousing } from "./neighborhood-tech-housing.mjs";
import { magazine, onMagazine } from "./neighborhood-tech-magazine.mjs";
import { allston, onAllston } from "./neighborhood-tech-allston.mjs";
export const studies = {
  ...allston,
  ...magazine,
  ...housing,
  ...dana,
  ...acorn,
  ...river,
  ...civic,
  ...commons,
  ...granite,
  ...putnam,
  ...brookline,
  ...research,
  ...works,
  ...motors,
  ...erie,
  ...tudor,
  ...village,
  ...courts,
  ...sidney,
  ...decks,
  ...lafayette,
  ...mainLabs,
  17905: ragonStudy,
  17913: junctionStudy,
  ...vassar,
  ...albany,
  ...links,
};

export function draw(f, p, study) {
  if (f.w < (f.row === 4073 ? 2.23 : 3) || f.h < 7) return false;
  if (mainLabs[f.row]) return onMainLab(f, p, study);
  if (lafayette[f.row]) return onLafayette(f, p, study);
  if (decks[f.row]) return onDeck(f, p, study);
  if (sidney[f.row]) return onSidney(f, p, study);
  if (courts[f.row]) return onCourts(f, p, study);
  if (village[f.row]) return onVillage(f, p, study);
  if (tudor[f.row]) return onTudor(f, p, study);
  if (erie[f.row]) return onErie(f, p, study);
  if (motors[f.row]) return onMotors(f, p, study);
  if (works[f.row]) return onHamilton(f, p, study);
  if (research[f.row]) return onResearch(f, p, study);
  if (brookline[f.row]) return onBrookline(f, p, study);
  if (putnam[f.row]) return onPutnam(f, p, study);
  if (granite[f.row]) return onGranite(f, p, study);
  if (commons[f.row]) return onCommons(f, p, study);
  if (civic[f.row]) return onCivic(f, p, study);
  if (river[f.row]) return onRiver(f, p, study);
  if (acorn[f.row]) return onAcorn(f, p, study);
  if (dana[f.row]) return onDana(f, p, study);
  if (housing[f.row]) return onHousing(f, p, study);
  if (magazine[f.row]) return onMagazine(f, p, study);
  if (allston[f.row]) return onAllston(f, p, study);
  if (f.row === 17905) return ragon(f, p);
  if (f.row === 17913) return graduateWest(f, p, study);
  if (vassar[f.row]) return onVassar(f, p);
  if (albany[f.row]) return onAlbany(f, p);
  if (links[f.row]) return crossing(f, p, study);
  return false;
}
