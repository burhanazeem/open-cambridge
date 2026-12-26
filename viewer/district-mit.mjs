// MIT campus illustrations for Walk. The keys and city IDs identify the
// 2026-12-23 snapshot. See walk/DISTRICT-MIT.md for sources and limits.
import { simmons } from "./district-mit-simmons.mjs";
import { chapel, kresge, saarinenStudies } from "./district-mit-saarinen.mjs";

import { athleticsStudies, zesiger, johnson, carr } from "./district-mit-athletics.mjs";

import { vassarStudies, newVassar, graduateJunction } from "./district-mit-vassar.mjs";

import {
  albanyStudies,
  warehouse,
  edgerton,
  connector,
  ashdown,
  sidneyPacific,
} from "./district-mit-albany.mjs";

import { peiStudies, dreyfus, landau } from "./district-mit-pei.mjs";

import { eastStudies, parallels } from "./district-mit-east.mjs";
import { labStudies, computing, bcs, parsons } from "./district-mit-vassar-labs.mjs";

import { utilityStudies, works, power, expansion, coolant } from "./district-mit-utility.mjs";

import { westStudies, albanyMill, garage, koch, heinz } from "./district-mit-west.mjs";

import { parkStudies, university, osborn } from "./district-mit-park.mjs";

import { landsdowneStudy, landsdowne } from "./district-mit-landsdowne.mjs";

import { westgateStudies, westgate } from "./district-mit-westgate.mjs";

import { reschStudy, resch } from "./district-mit-boathouse.mjs";
export const studies = {
  3488: reschStudy,
  ...westgateStudies,
  16577: landsdowneStudy,
  ...parkStudies,
  ...westStudies,
  ...utilityStudies,
  ...eastStudies,
  ...labStudies,
  ...peiStudies,
  ...albanyStudies,
  ...vassarStudies,
  ...athleticsStudies,
  ...saarinenStudies,
  3659: {
    id: "703-6",
    name: "Simmons Hall",
    kind: "metal",
    tone: 0xbec1bd,
    use: "residential",
    floors: 10,
    bearing: 146,
    frontWidth: 100,
    frontX: 2885,
    frontY: -7613,
    blank: true,
  },
};

// Depth to the first mapped walk, from walk/streets.json.gz. Aprons
// meet its inside edge. The surveying layer keeps its own pavement,
// curb, planting, fence and walking geometry.
const aprons = {
  3478: [16, 12.5],
  3659: [17, 10, -2.66],
  3906: [15, 14],
  4052: [21, 14],
  4313: [14.4, 4.2, -11.85],
  15690: [14.4, 4],
  4119: [14, 24],
  4148: [14, 22],
  15695: [11, 29],
  17179: [15, 13.5],
  17906: [17, 19.8],
  17907: [11, 11.6, 23.44],
  17933: [14, 18.1],
};

export function draw(f, pen, study) {
  if (f.w < (study.minW ?? 3) || f.h < (study.minH ?? 8)) return false;
  if (f.row === 3488) return resch(f, pen);
  if (f.row === 16577) return landsdowne(f, pen, study);
  if (f.row === 4005 || f.row === 4028 || f.row === 16572 || f.row === 17508) return albanyMill(f, pen);
  if (f.row === 3783) return heinz(f, pen);
  if (f.row === 3723) return koch(f, pen);
  if (f.row === 14045) return garage(f, pen);
  if (f.front && aprons[f.row] && pen.apron) {
    const [width, distance, offset = 0] = aprons[f.row];
    const start = (f.w - width) * 0.5 + offset,
      end = start + width;
    pen.apron([
      [start, 0],
      [end, 0],
      [end, distance],
      [start, distance],
    ]);
  }
  if (westgateStudies[f.row]) return westgate(f, pen);
  if (f.row === 16852 || f.row === 14092) return osborn(f, pen);
  if (parkStudies[f.row]) return university(f, pen);
  if (f.row === 16586 || f.row === 16950) return works(f, pen, study);
  if (f.row === 16949 || f.row === 17486) return coolant(f, pen, study);
  if (f.row === 4273) return power(f, pen);
  if (f.row === 17907) return expansion(f, pen);
  if (f.row === 4119 || f.row === 4148) return parallels(f, pen);
  if (f.row === 17906) return computing(f, pen);
  if (f.row === 14074) return bcs(f, pen);
  if (f.row === 14069) return parsons(f, pen);
  if (f.row === 4092) return dreyfus(f, pen);
  if (f.row === 4182) return landau(f, pen);
  if (f.row === 3861) return warehouse(f, pen);
  if (f.row === 15695) return connector(f, pen);
  if (f.row === 17510) return edgerton(f, pen);
  if (f.row === 3906) return ashdown(f, pen);
  if (f.row === 4052) return sidneyPacific(f, pen);
  if (f.row === 17179) return newVassar(f, pen);
  if (f.row === 17933) return graduateJunction(f, pen);
  if (f.row === 4006) return zesiger(f, pen);
  if (f.row === 16574) return johnson(f, pen);
  if (f.row === 17819) return carr(f, pen);
  if (f.row === 3795) return kresge(f, pen);
  if (f.row === 3798) return chapel(f, pen);
  if (f.row === 3659) return simmons(f, pen);
  return false;
}
