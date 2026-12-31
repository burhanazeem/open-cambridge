// Shapes and paint from building-models/ for Illustrated views. Geometry
// keeps the original City tiles. See custom-rows.mjs for protected drawings.
import * as T from "three";
import index from "../walk/house-models/index.json" with { type: "json" };
import details from "../walk/house-details/index.json" with { type: "json" };

export const tiles = index.tiles;
const kinds = { panel: "metal", concrete: "stone" };
const looks = new Map();
// The building ID must still match. A row number alone changes meaning
// when the City publishes a new set of footprints.
export function houseLook(b) {
  const entry = index.rows[b[4]];
  if (!entry || entry[0] !== b[0]) return null;
  if (!looks.has(b[4])) {
    const [, kind, wall, roof, trim, brick, passed, roofError, more = []] = entry;
    looks.set(b[4], { kind: kinds[kind] ?? kind, wall, roof, trim, brick, passed: !!passed, roofError,
      more: more.map(([kind, wall]) => ({ kind: kinds[kind] ?? kind, wall })) });
  }
  return looks.get(b[4]);
}
// City address points 33009 and 11286 distinguish the street and
// rear houses. The shared parcel uses the rear address for both.
function decaturFront(b) {
  return b[4] === 4166 && b[0] === "684-2" && index.snapshot === "cambridge-2026-12-23" &&
    details.rows[4166]?.id === b[0] && details.rows[4166].file === "4166.bin?v=33a516f98c72";
}

// Points 24412 and 25682 share one footprint. They do not tell us
// which door is which. Points 8149, 32729 and 2968 identify rear houses.
// At 94-38 the numbered site plan (CHC 92009) agrees with points
// 32683–88 on Valentine and 31012 and 27731 at the Decatur end.
const courtHouses = new Map([
  // Check the street openings and the returns on adjoining parcels.
  [4956, {
    id: "572-22", spec: "8ffade0fd920", lot: "124-11", loc: "F_761817_2958851",
    address: "410 Franklin St", passed: true,
    note: "The low sloping roof and clerestory identify the house beside the drive. The address point sits just outside the roof.",
    estimates: "The screen and side light follow the photograph. The screen divisions, brick apron and planting are estimates.",
  }],
  [6003, {
    id: "418-24", spec: "20eb3b218b9b", lot: "80-99", loc: "F_766141_2960405",
    address: "28 Willow St", passed: true,
    note: "The number 28 is visible between the storm door and the octagonal light. The neighboring house shares a strip of the parcel.",
    estimates: "The front windows follow the photograph. The trim depths, tread caps and unseen openings are estimates.",
  }],
  [6040, {
    id: "434-20", spec: "795d452ec4f4", lot: "79-133", loc: "F_765378_2960443",
    address: "319 Columbia St", passed: true,
    note: "The number above the door in the photograph identifies 319. Two other parcel photos show the neighboring house.",
    estimates: "The 2023 and 2024 City views show the rear door above the drive. Its glazing, the stair dimensions and the unseen windows are estimates.",
  }],
  [6124, {
    id: "434-15", spec: "ac0f52ec2c62", lot: "79-12", loc: "F_765379_2960495",
    address: "323–327 Columbia St", passed: true,
    note: "The two street entrances share a porch. The third address point is beside the long return, just outside the roof.",
    estimates: "The front and side openings follow the photographs. The rail height, width of the path inside the fence, side step and unseen windows are estimates.",
  }],
  [6899, {
    id: "373-13", spec: "6a5d621d011e", lot: "36-157", loc: "F_767505_2961059",
    address: "14–16 Warren St", passed: true,
    note: "The City point for 14 Warren is inside the building with the two entrances below the long awning. The parcel label includes 16.",
    estimates: "The shop windows and fanlight follow the photograph. The awning edge, rear openings and paved strip are estimates.",
  }],
  // The address points at Pleasant Place share one gable. Gore and Fifth are separate.
  [4520, {
    id: "642-31", spec: "3f9924f39d3c", lot: "104-96", loc: "F_762235_2957579",
    address: "15–17 Pleasant Pl", passed: true,
    note: "The sign beside the drive reads 15. The City links both address points to the same gable across two lots. The point for 15 falls just outside the roof.",
    estimates: "The side hood, street windows and fire escape follow three photographs. Door details, the short path and unseen walls are estimates.",
  }],
  [5839, {
    id: "459-8", spec: "3696ae8c2917", lot: "78-104", loc: "F_765957_2960299",
    address: "168–170 Webster Ave", passed: true,
    note: "The paired doors at the left share a porch facing Webster. The second photograph shows the screen doors beside the bay.",
    estimates: "The landing, stair, screen profiles, walk and unseen openings are estimates.",
  }],
  [6756, {
    id: "393-28", spec: "2c9caad651ac", lot: "22-67", loc: "F_768897_2960951",
    address: "111 Gore St", passed: true,
    note: "The number on the orange door and the two lights over its panels identify the corner house. The dark gable next door is 109 Gore.",
    estimates: "Panel relief, the step to the sidewalk and openings away from the photographed faces are estimates.",
  }],
  [6804, {
    id: "393-22", spec: "aa8e13900d48", lot: "22-68", loc: "F_768903_2960987",
    address: "16 Fifth St", passed: true,
    note: "Two views show a dark front door under a tall white surround. The City point is just outside this entrance. The third photo shows 109 Gore.",
    estimates: "The fanlight, boards, threshold and openings on unseen walls are estimates.",
  }],
  // The parcel labels combine buildings or name a different entrance.
  [4226, {
    id: "689-8", spec: "c6234b72ba90", lot: "101-91", loc: "F_761432_2956915",
    address: "22 Fairmont St", passed: true,
    note: "The number 22 is visible beside the door. The house at 24 is behind this one.",
    estimates: "The photograph shows the bracketed hood, wooden flight and granite step. The rear openings are estimates.",
  }],
  [5000, {
    id: "558-1", spec: "e0870f626974", lot: "119-112", loc: "F_761814_2959018",
    address: "429 Franklin St", passed: true,
    note: "The wide dormer and central porch identify this house across the drive.",
    estimates: "The front windows follow the photograph. The porch rail and unseen windows are estimates.",
  }],
  [5352, {
    id: "491-9", spec: "66e7584118ea", lot: "78-80", loc: "F_766169_2959866",
    address: "9 Hamlin St", passed: true,
    note: "The photograph shows number 9 on the gable facing Hamlin. The parcel also fronts Webster Avenue.",
    estimates: "The front openings follow the earlier photograph. The teal shade is estimated from the 2023 and 2024 City views.",
  }],
  [5658, {
    id: "472-8", spec: "36cfdcdd88ce", lot: "33-95", loc: "F_767823_2960157",
    address: "53 Eighth St", passed: true,
    note: "The City address point says 53. The parcel record uses 53R for the house down the drive.",
    estimates: "The side entrance and windows follow the photograph. The back windows and width of the gate are estimates.",
  }],
  [5735, {
    id: "467-5", spec: "dd0602ebd751", lot: "33-105", loc: "F_767526_2960181",
    address: "63–69 Fulkerson St", passed: true,
    note: "Four addresses share this row of projecting bays. Number 71 is a separate building.",
    estimates: "The nearest bay and entrance follow the photograph. Repeated doors and windows farther down the row are estimates.",
  }],
  [5931, {
    id: "453-1", spec: "218885dcac99", lot: "116-114", loc: "F_761555_2960348",
    address: "346 Harvard St", passed: true,
    note: "The porch and chimney line up with the left building in a photograph of the pair.",
    estimates: "The front and side windows follow the photograph. The rear windows and hedge sizes are estimates.",
  }],
  [1653, {
    id: "238-31", spec: "97f2e3f2c59b", lot: "236-120", loc: "F_753953_2963501", address: "45-A Fayerweather St",
    note: "The former garage beside 45 has five skylights toward the garden and one toward the street. " +
      "Permit 120142 describes the approved work as a home office renovation. " +
      "The City address point falls in the passage and does not locate a door.",
    estimates: "The garden glazing is estimated. The parcel photo shows only part of this roof.",
  }],
  [655, {
    id: "368-68", spec: "e01d086ba563", lot: "114-92", loc: "F_763527_2960410", address: "2 and 3 Farrell Way",
    note: "The two doors share one red stair. The City points do not assign a number to each door. " +
      "A Historical Commission photo shows this front. The parcel photos show the yellow house.",
    estimates: "The side landings and roof fittings are estimates.",
  }],
  [820, {
    id: "365-37", spec: "200ae16fe464", lot: "112-66", loc: "F_762793_2960867", address: "15-R Maple Ave",
    note: "The assessor photo shows the street house. City views show three lights in the rear gable and two tall pairs facing the yard. " +
      "The 2021 scan reaches the ground under the mapped south projection.",
    estimates: "The drawing stops the roof short there. The landing and window sizes are estimates. The drive entrance is unclear.",
  }],
  [1295, {
    id: "283-17", spec: "eaa53cd69cb8", lot: "250-170", loc: "F_752493_2962616", address: "4 Meadow Way",
    note: "The carriage house faces Meadow Way. Permit 152447 describes existing living space above the garage. " +
      "The parcel photos mainly show the larger house on Larchwood Drive.",
    estimates: "City views guide the two brown doors and upper windows. Their sizes are estimates. The pedestrian entrance is unclear.",
  }],
  [3887, {
    id: "711-13", spec: "855b39d3c972", lot: "102-45", loc: "F_761488_2956084", address: "462 Putnam Ave",
    note: "The house behind 460 has two three-story bays facing the drive. The 2021 scan measures the overhangs at several heights. " +
      "The illustration follows the upper roof and shows the lower porch separately.",
    estimates: "The entry and hidden windows are estimates from City views.",
  }],
  [4105, {
    id: "691-25", spec: "852f3fd09d60", lot: "94-38", loc: "F_762788_2956715", address: "15-1 and 15-2 Valentine St",
    passed: true,
    note: "The site plan places this pair at the mouth of the lane. The assessor photo lines up with the first stair tower and the trellis.",
    estimates: "The drawing fits 16 openings to that photo. The garden side is partly estimated. Walk flattens the dip under the porch.",
  }],
  [4125, {
    id: "691-27", spec: "c61104f52e00", lot: "94-38", loc: "F_762788_2956715", address: "15-3 and 15-4 Valentine St",
    note: "Two polygonal stair towers flank the garden deck of this second pair. The assessor photo shows the first pair.",
    estimates: "The openings follow City views. The stairs meet a flatter drive and lawn here than in the scan.",
  }],
  [4144, {
    id: "691-29", spec: "5933f1fb694b", lot: "94-38", loc: "F_762788_2956715", address: "15-5 and 15-6 Valentine St",
    note: "The site plan places this pair third along the drive. The 2021 scan shows four widely spaced rooftop boxes. The assessor photo shows the first pair.",
    estimates: "The shaded openings and deck rails are estimates. Walk flattens the dip below the two entrances.",
  }],
  [4150, {
    id: "691-33", spec: "ee80baa5d0ec", lot: "94-38", loc: "F_762788_2956715", address: "16 and 18 Decatur St",
    note: "This pair faces Decatur. A Historical Commission photo shows a projecting balcony and a recessed balcony above. The parcel photo faces Valentine.",
    estimates: "The side bay follows the photo and the scan. The drawing estimates back windows and omits the shared deck.",
  }],
  [5644, {
    id: "453-11", spec: "a2b044992143", lot: "116-119", loc: "F_761242_2960152", address: "10-2 Ellery St",
    note: "This mansard stands behind the cottage. City views show four dormers facing the court and three above the garden bay. " +
      "The 2021 scan gives their roof heights.",
    estimates: "The sheltered door and garden stair are estimates.",
  }],
]);

function courtHouse(b) {
  const info = courtHouses.get(b[4]), detail = details.rows[b[4]];
  if (info && b[2] === "BLDG" && index.snapshot === "cambridge-2026-12-23" && b[0] === info.id &&
      detail?.id === b[0] && detail.spec === info.spec && houseLook(b)?.passed === (info.passed === true)) return info;
}

export function houseAddress(b, parcel) {
  if (b[2] === "BLDG" && parcel?.[1] === "94-61" && parcel[2] === "F_762935_2956837" &&
      decaturFront(b) && houseLook(b)) return "7 Decatur St";
  const info = courtHouse(b);
  if (info && info.lot === parcel?.[1] && info.loc === parcel[2]) return info.address;
  // The two Amory parcel labels belong to the houses at the street.
  // Tie the rear labels to the City points and the reviewed drawings.
  if (index.snapshot !== "cambridge-2026-12-23" || b[2] !== "BLDG" || !parcel) return;
  const detail = details.rows[b[4]];
  if (b[4] === 782 && b[0] === "394-15" && parcel[1] === "110-46" && parcel[2] === "F_764213_2960811" &&
      detail?.id === b[0] && detail.spec === "1657db3b92c7" && houseLook(b)) return "118 Amory St";
  if (b[4] === 825 && b[0] === "374-39" && parcel[1] === "110-93" && parcel[2] === "F_764107_2960916" &&
      detail?.id === b[0] && detail.spec === "84bfc8f324be" && houseLook(b)) return "123–125 Amory St";
}

// These houses share a parcel with the building in the assessor
// photos. Match the actual drawing before describing its evidence.
const sharedLots = new Map([
  [368, ["c445f5464e26", "56½ Howard Street"]],
  [5153, ["8900532dbc35", "529 Franklin Street"]],
  [3924, ["cea367908a6f", "147 Hamilton Street"]],
  [4162, ["a061468ce771", "64 Prince Street"]],
  [4439, ["eb7948101c1b", "14½ Cottage Street"]],
]);

export function modelNote(b, measured = false) {
  const look = houseLook(b);
  if (!look) return "";
  const info = courtHouse(b);
  if (info) return info.note + " " + (measured ? info.estimates : "Walk estimates the openings.") +
    " Choose Geometry for the City reference.";
  if (b[4] === 775 && b[0] === "362-13" && index.snapshot === "cambridge-2026-12-23" &&
      details.rows[775]?.spec === "62620e19d288" && !look.passed) {
    return "The garage behind 12 Maple Avenue became an accessory apartment under permit 202041. " +
      "The 2021 scan predates the conversion. The new roof height is uncertain. " +
      (measured ? "The doors and windows follow the plans in BZA-204121. " : "Walk estimates the openings. ") +
      "Choose Geometry for the City reference.";
  }
  if (b[4] === 6860 && b[0] === "400-16" && index.snapshot === "cambridge-2026-12-23" &&
      details.rows[6860]?.spec === "38f42f36abab" && !look.passed) {
    return "28 and 30 Winter Street share this gable. The 2024 survey and 2025 passage photo show the side porch. " +
      "The chimney in the 2021 scan is gone in the 2026 aerial. The parcel photo shows another building. " +
      (measured ? "The openings are illustrative. " : "Walk estimates the openings. ") +
      "The City address points do not identify individual doors. Choose Geometry for the City reference.";
  }
  // The original laser surface is still useful for the ridge and gable ends.
  // It predates the broad dormers and the solar panels on the later house.
  if (b[4] === 2542 && b[0] === "107-20" && index.snapshot === "cambridge-2026-12-23" &&
      details.rows[2542]?.spec === "14bd431d49a6" && !look.passed && look.roofError === 2.08) {
    return "37-A Hubbard Avenue is behind 37. Check the roof. The dormers in the 2022 photos and the panels in the 2023 and 2026 aerials postdate the 2021 scan. " +
      "The median difference is 2.08 feet across 557 roof points and 1.97 feet for the 190 set aside for review. " +
      (measured ? "The windows and doors are illustrative." : "Walk estimates the openings.") +
      " Choose Geometry for the City reference.";
  }
  const shared = sharedLots.get(b[4]), detail = details.rows[b[4]];
  if (index.snapshot === "cambridge-2026-12-23" && !look.passed && detail?.id === b[0]) {
    if (b[4] === 3811 && detail.spec === "c0ab32f2dc7d") {
      return "This is the rear house at 252 Pearl Street. The drive leads to the entry under the upper floor. " +
        "The illustration uses 2016 and 2025 photos and the 2021 laser scan. " +
        (measured ? "The sheltered door and unseen windows are estimates." : "Walk estimates the openings.") +
        " Choose Geometry for the City reference.";
    }
    if (b[4] === 5571 && detail.spec === "69732f7ed936") {
      return "61-A and 61-B Sixth Street share this building behind the street house. " +
        "City views and the 2021 laser scan show two balconies and a common lower landing. " +
        (measured ? "The balcony doors and rail spacing are estimates." : "Walk estimates the openings.") +
        " Choose Geometry for the City reference.";
    }
    if (b[4] === 782 && detail.spec === "1657db3b92c7") {
      return "118 Amory Street stands behind 116. The 2024 photo shows two entrances, one beneath the wood landing. " +
        "The 2021 laser scan gives the slopes of the main roof and the smaller canopy. " +
        (measured ? "The step count and partly hidden windows are estimates." : "Walk estimates the openings.") +
        " Choose Geometry for the City reference.";
    }
    if (b[4] === 825 && detail.spec === "84bfc8f324be") {
      return "The City places both 123 and 125 Amory Street here, behind 119. City views show a covered stair at one end and open balconies at the other. " +
        "The roof edges overlap in the 2021 scan. " +
        (measured ? "The sheltered doors are estimates." : "Walk estimates the openings.") +
        " Choose Geometry for the City reference.";
    }
  }
  if (b[4] === 4355 && index.snapshot === "cambridge-2026-12-23" && !look.passed &&
      detail?.id === b[0] && detail.spec === "5dd990662826") {
    const openings = measured ? "The recessed court doors and hidden windows are estimates." : "Walk estimates the openings.";
    return "12 Perry Street is the long gabled building. The parcel photos show the neighboring mansard. " +
      "This illustration uses 2016 and 2019 photographs, City views and the 2021 laser scan. " +
      openings + " Choose Geometry for the City reference.";
  }
  if (shared && index.snapshot === "cambridge-2026-12-23" && !look.passed &&
      detail?.id === b[0] && detail.spec === shared[0]) {
    const roof = b[4] === 3924
      ? " The gable is uncertain. Of 95 scan points set aside to check the fit, 46 fall within a foot of the roof. Higher returns may be trees."
      : "";
    const openings = measured ? " The windows and doors are illustrative." : " Walk estimates the openings.";
    const position = b[4] === 4162 ? "is the front house" : "is the rear house";
    return shared[1] + " " + position + ". The parcel photos show a different building. " +
      "This illustration uses City aerial views and the 2021 laser scan." + roof + openings +
      " Choose Geometry for the City reference.";
  }
  const caution = !Number.isFinite(look.roofError) ? " This roof needs a laser comparison."
    : look.roofError > 0.5 ? " Check the roof. The median difference from the scan is " + look.roofError + " ft." : "";
  if (measured && decaturFront(b))
    return "The construction photo shows three window openings at 7 Decatur Street. " +
      "The 2021 laser scan gives the roof and stair heights. Finishes, the door and other windows " +
      "are estimates from 2023 and 2024 City views. Choose Geometry for the City reference.";
  if (measured) return "Illustrated shape from the City footprint and 2021 laser scan." + caution +
    " Street details use photo measurements. Hidden openings, including some doors, and colors are estimates. Choose Geometry for the City reference.";
  return "Illustrated shape from the City footprint and 2021 laser scan." + caution +
    " Walk estimates the openings. Choose Geometry for the City reference.";
}
// The first triangle in each finish after the main one. Most buildings
// have a single finish and nothing listed. Steep roof sides come last,
// and "steep" is their number in the list.
export function finishParts(row) {
  const more = index.rows[row]?.[8];
  if (!more) return null;
  const parts = { starts: more.map(([, , start]) => start) };
  if (more.at(-1)[0] === "roof") parts.steep = more.length;
  return parts;
}
export const chimneyRow = (row) => index.chimney + row;

// The average paint of a finish in linear light. Painted glass is stored
// with half alpha, so leave it out of the wall color.
const averages = new WeakMap();
export function averageColor(material) {
  const map = material.map;
  if (!map) return new T.Color(1, 1, 1);
  if (averages.has(map)) return averages.get(map);
  const image = map.image;
  let data = image?.data;
  if (!data && image?.getContext) data = image.getContext("2d").getImageData(0, 0, image.width, image.height).data;
  const sum = [0, 0, 0], c = new T.Color();
  let n = 0;
  for (let i = 0; i < (data?.length ?? 0); i += 4 * 7) {
    if (data[i + 3] < 200) continue;
    c.setRGB(data[i] / 255, data[i + 1] / 255, data[i + 2] / 255, map.colorSpace || T.LinearSRGBColorSpace);
    sum[0] += c.r; sum[1] += c.g; sum[2] += c.b; n++;
  }
  const mean = n ? new T.Color(...sum.map((v) => v / n)) : new T.Color(1, 1, 1);
  averages.set(map, mean);
  return mean;
}
// Tint a finish so that it averages out to the chosen paint.
export function paintOver(hex, material, shade = 1) {
  const want = new T.Color(hex), mean = averageColor(material);
  return new T.Color(...["r", "g", "b"].map((k) => want[k] / Math.max(mean[k], .02) / shade));
}
