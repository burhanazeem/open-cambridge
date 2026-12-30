// Individual public buildings. All dimensions and offsets are in Walk feet.
// The site guards run in districtStudy before either the full or distant pass.
import snapshot from "./snapshot.json" with { type: "json" };
import { sources } from "./sources.mjs";
import { school } from "./tobin.mjs";
import { lexington } from "./lexington.mjs";
import { collins } from "./collins.mjs";
import { oconnell } from "./oconnell.mjs";
import { annex } from "./annex.mjs";
import { inman } from "./inman.mjs";
import { haggerty, plaza } from "./haggerty.mjs";
import { fletcher } from "./fletcher.mjs";
import { cambridgeport } from "./cambridgeport.mjs";
import { oneill } from "./oneill.mjs";
import { peabody } from "./peabody.mjs";
import { gately } from "./gately.mjs";
import { waterhouse } from "./waterhouse.mjs";
import { king } from "./king.mjs";
import { spring } from "./spring.mjs";
import { reservoir } from "./reservoir.mjs";
import { anthony } from "./anthony.mjs";
import { korean } from "./magazine.mjs";
import { tabernacle } from "./tabernacle.mjs";
import { baptist } from "./avenue-baptist.mjs";
import { paul } from "./saint-paul.mjs";
import { bart } from "./bartholomew.mjs";
import { highSchool } from "./essex-high.mjs";
import { middleSchool } from "./essex-middle.mjs";
import { annunciation } from "./annunciation.mjs";
import { russell } from "./russell.mjs";
import { freshPond } from "./fresh-pond.mjs";
import { moore } from "./moore.mjs";
import { moses } from "./moses.mjs";
import { simoni } from "./simoni.mjs";
import { fieldHouse } from "./russell-field.mjs";
import { mccrehan } from "./mccrehan.mjs";
import { boardman } from "./boardman.mjs";
import { windsor } from "./windsor.mjs";
import { montessori } from "./montessori.mjs";
import { store } from "./montessori.mjs";
import { columbia } from "./columbia.mjs";
import { elmChurch } from "./elm-church.mjs";
import { swiss } from "./swissnex.mjs";
import { nicholas } from "./nicholas.mjs";
import { woodStudio } from "./wood-studio.mjs";
import { upperSchool } from "./upper-school.mjs";
import { northCampus } from "./north-campus.mjs";
import { macht } from "./macht.mjs";
import { sixth } from "./shady/sixth.mjs";
import { eighth } from "./shady/eighth.mjs";
import { seventh } from "./shady/seventh.mjs";
import { flex } from "./shady/flex.mjs";
import { classroom } from "./shady/classroom.mjs";
import { admissions } from "./shady/admissions.mjs";
import { administration } from "./shady/green.mjs";
import { beehive } from "./shady/beehive.mjs";
import { beginners } from "./shady/beginners.mjs";
import { kindergarten } from "./shady/kindergarten.mjs";
import { second } from "./shady/second.mjs";
import { fourth } from "./shady/fourth.mjs";
import { fifth } from "./shady/fifth.mjs";
import { third } from "./shady/third.mjs";
import { music } from "./shady/music.mjs";
import { studio } from "./shady/studio.mjs";
import { lowell } from "./lowell.mjs";
import { marshPost } from "./marsh-post.mjs";
import { parsons } from "./parsons.mjs";
import { clark } from "./clark.mjs";
import { hospitalYard } from "./hospital-yard.mjs";
import { auburn } from "./auburn.mjs";
import { norfolkTrailer } from "./norfolk-trailer.mjs";
import { jefferson } from "./jefferson.mjs";
import { edmunds } from "./edmunds.mjs";
import { concordYard } from "./concord-yard.mjs";
import { waldenYard } from "./walden-yard.mjs";
import { carhouse } from "./carhouse.mjs";
import { oakYard } from "./oak-yard.mjs";
import { towerA } from "./tower-a.mjs";
import { prisonPoint } from "./prison-point.mjs";
import { riverHood } from "./river-hood.mjs";
import { westCambridge } from "./west-cambridge.mjs";
import { harvardLoo, centralLoo } from "./square-restrooms.mjs";

const schedule = {
  755: norfolkTrailer,
  875: jefferson,
  1037: harvardLoo,
  2448: concordYard,
  2568: waldenYard,
  2844: westCambridge,
  3175: carhouse,
  3232: edmunds,
  3438: plaza,
  4557: korean,
  4638: moore,
  4703: riverHood,
  5034: king,
  5186: oakYard,
  5470: towerA,
  5478: spring,
  5636: annex,
  5866: prisonPoint,
  5885: oconnell,
  6069: marshPost,
  6089: baptist,
  6185: second,
  6195: beehive,
  6216: seventh,
  6231: woodStudio,
  6269: beginners,
  6283: upperSchool,
  6300: studio,
  6361: eighth,
  6380: flex,
  6421: fifth,
  6443: classroom,
  6445: sixth,
  6453: music,
  6458: kindergarten,
  6489: fourth,
  6492: anthony,
  6551: admissions,
  6592: administration,
  6629: third,
  6865: swiss,
  7047: nicholas,
  7221: northCampus,
  7296: simoni,
  7683: clark,
  7688: auburn,
  7717: parsons,
  7932: lowell,
  8160: macht,
  8517: collins,
  8998: haggerty,
  9581: lexington,
  9703: russell,
  9904: freshPond,
  12179: store,
  12193: montessori,
  12741: reservoir,
  12861: elmChurch,
  13067: mccrehan,
  13288: fieldHouse,
  14212: boardman,
  14241: paul,
  14321: tabernacle,
  14585: fletcher,
  14654: middleSchool,
  14668: annunciation,
  14710: highSchool,
  14838: bart,
  14885: moses,
  15001: columbia,
  15200: cambridgeport,
  15609: hospitalYard,
  15870: inman,
  15899: peabody,
  16945: oneill,
  17004: waterhouse,
  17074: gately,
  17483: windsor,
  18011: centralLoo,
  18016: school,
};

export const studies = {};
for (const [row, { draw, ...design }] of Object.entries(schedule)) {
  const [id, sourceHeight, date, top, parcels, , ring] = snapshot[row];
  const [label, url, address] = sources[row];
  studies[row] = {
    exteriorSource: { label, url },
    address,
    id,
    sourceHeight,
    sourceParcels: JSON.stringify(parcels),
    ...(ring && { ring: JSON.stringify(ring) }),
    ...(date && { sourceDate: date, sourcePeak: top }),
    use: "civic",
    blank: true,
    entry: false,
    upper: true,
    section: true,
    ...design,
  };
}
export function draw(f, p, study) {
  return schedule[f.row].draw(f, p, study);
}
export { schoolFence } from "./fletcher-yard.mjs";
export { mosesFence, mosesWall } from "./moses-court.mjs";
export { poolFence } from "./mccrehan-fence.mjs";
export { beginnersRails } from "./shady/beginners-walk.mjs";
export { beehiveFence } from "./shady/beehive-yard.mjs";
export { courtRails } from "./shady/arts-court.mjs";
export { fifthRail } from "./shady/fifth-walk.mjs";
export { fourthRails } from "./shady/fourth-walk.mjs";
export { admissionRails } from "./shady/admissions-walk.mjs";
export { sixthWall } from "./shady/sixth-court.mjs";
export { prisonWall } from "./prison-point.mjs";
export { courtWalls } from "./windsor-court.mjs";
