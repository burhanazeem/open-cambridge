// The ordinary eight-way reaches on these tight lots can
// grow branches through these walls and the railings of the open balconies.
// Check the inventory position, diameter, growth seed, species, size and
// original crowding limits. After those come the new horizontal caps
// in half feet, counterclockwise from east. Keep the eight shade heights.
import { districtStudy } from "./districts.mjs";
import { amoryCourt } from "./neighborhood-east-amory-court.mjs";
import { broadwayCourt } from "./neighborhood-east-broadway-court.mjs";
import { studies as shopfronts } from "./shopfronts/index.mjs";
import { decatur } from "./neighborhood-east-decatur.mjs";
import { auburn } from "./neighborhood-east-auburn.mjs";
import { clifton } from "./neighborhood-east-clifton.mjs";
import { jeffersonFive } from "./neighborhood-east-jefferson.mjs";
import { hubbard } from "./neighborhood-east-hubbard.mjs";
import { griswold } from "./neighborhood-east-griswold.mjs";
import { terrace } from "./neighborhood-east-holworthy.mjs";
import { thingvalla } from "./neighborhood-east-thingvalla.mjs";
import { lancaster } from "./neighborhood-east-lancaster.mjs";
import { mason } from "./neighborhood-east-mason.mjs";
import { bayHouse } from "./neighborhood-east-erie-bay.mjs";
import { brookline } from "./neighborhood-east-brookline.mjs";
import { perryPath } from "./neighborhood-east-perry-path.mjs";
import { pearlYard } from "./neighborhood-east-pearl-yard.mjs";
import { riceGable } from "./neighborhood-east-rice-gable.mjs";
import { elmBay } from "./neighborhood-east-elm-bay.mjs";
import { elmGable } from "./neighborhood-east-elm-gable.mjs";
import { franklinCorner } from "./neighborhood-east-franklin-corner.mjs";
import { allstonCourt } from "./neighborhood-east-allston-court.mjs";
import { elmPorch } from "./neighborhood-east-elm-porch.mjs";
import { putnamCourt } from "./neighborhood-east-putnam.mjs";
import { prince } from "./neighborhood-east-prince.mjs";
import { hamiltonGable } from "./neighborhood-east-hamilton-gable.mjs";
import { otisDormers } from "./neighborhood-east-otis-dormers.mjs";
import { lopezBays } from "./neighborhood-east-lopez-bays.mjs";
import { rollins } from "./neighborhood-east-rollins.mjs";
import { sodenCourt } from "./neighborhood-east-soden-court.mjs";
import { websterCorner } from "./neighborhood-east-webster-corner.mjs";
import { prospect } from "./neighborhood-east-prospect.mjs";
import { tremont } from "./neighborhood-east-tremont.mjs";
import { courtside } from "./neighborhood-east-courtside.mjs";
import { hamilton } from "./neighborhood-east-hamilton.mjs";
import { brickworks } from "./neighborhood-east-brickworks.mjs";
import { rindge } from "./neighborhood-east-rindge.mjs";
import { place } from "./neighborhood-east-place.mjs";
import { pilgrim } from "./neighborhood-east-pilgrim.mjs";
import { fairmont } from "./neighborhood-east-fairmont.mjs";
import { mansard } from "./neighborhood-east-mansard.mjs";
import { carriage } from "./neighborhood-east-perry.mjs";
import { franklin } from "./neighborhood-east-franklin.mjs";
import { elm } from "./neighborhood-east-elm.mjs";
import { antrim } from "./neighborhood-east-antrim.mjs";

const fits = new Map([
  // The east rooms, front decks and rear corner of 41 Pilgrim.
  [5204, [4299, "24954,-59885,14", 7283, "Pyrus calleryana",
    "140,44,16,29,23,26,13,10,11,11,24,9,8,13,20,17,16", "29,23,26,5,10,11,11,24,24,24,0,45,45,0,28,28", [29, 19, 16, 5, 10, 11, 11, 24]]],
  [5205, [4299, "24849,-59783,14.2", 7284, "Pyrus calleryana",
    "142,45,22,13,22,47,45,29,43,62,59,15,19,20,19,15,11", "13,22,47,23,25,43,62,23,44,0,0,45,45,42,36,44", [11, 9, 10, 23, 25, 43, 62, 23]]],
  [5244, [4299, "25407,-59417,10.6", 7327, "Acer rubrum",
    "106,38,5,38,38,34,8,10,14,15,32,16,20,10,7,7,4", "38,38,34,8,10,14,15,32,0,25,25,0,0,0,0,0", [38, 38, 34, 7, 7, 9, 15, 32]]],
  // The two street balconies and northwest end of 46–48 Pilgrim.
  [5215, [4290, "23751,-59286,12.5", 7294, "Pyrus calleryana",
    "125,34,23", "21,23,23,17,21,23,23,17,31,0,0,40,40,0,0,31", [21, 23, 23, 17, 21, 15, 18, 17]]],
  [5217, [4290, "24031,-59503,11.7", 7296, "Pyrus calleryana",
    "117,41,21,14,19,25,33,40,29,30,12,15,16,20,16,14,10", "14,19,25,33,40,29,30,11,43,41,41,31,31,0,0,43", [14, 19, 25, 33, 26, 12, 21, 11]]],
  [5218, [4290, "24155,-59606,13.4", 7297, "Pyrus calleryana",
    "134,43,20,16,17,28,21,29,29,21,20,15,15,16,20,19,15", "16,17,23,20,29,29,21,20,31,48,48,41,41,0,0,31", [16, 17, 23, 20, 29, 24, 21, 20]]],
  [5231, [4290, "23171,-59611,17.1", 7311, "Gleditsia triacanthos",
    "171,46,18,19,15,55,53,55,39,30,24,19,16,19,20,15,9", "19,15,55,53,55,27,30,24,0,35,35,0,0,43,43,0", [11, 15, 55, 53, 55, 27, 30, 12]]],
  [5232, [4290, "23261,-59479,13.8", 7312, "Gleditsia triacanthos",
    "138,35,28", "21,13,16,28,17,10,12,28,0,37,37,0,0,46,46,0", [14, 13, 16, 28, 17, 10, 12, 13]]],
  [5233, [4290, "23349,-59363,15.4", 7313, "Gleditsia triacanthos",
    "154,37,31", "31,31,31,31,24,14,18,31,0,0,0,0,0,35,35,0", [9, 23, 31, 31, 24, 14, 14, 9]]],
  // The end of the bridge at 3 Brookline Place.
  [6020, [4256, "24444,-60643,9.8", 8425, "Acer rubrum",
    "98,29,18", "18,17,18,18,18,18,18,18,0,23,23,0,0,0,0,0", [18, 17, 18, 18, 9, 18, 18, 18]]],
  // The yard estimates have no species or neighbor limits. Keep their
  // measured heights, origins and seeds. Restrict just the illustration.
  // 312 Rindge. The two tall rear crowns spread over the roof. In
  // front the compact garden trees leave the two walks and metal hood clear.
  [40755, [2811, "-66817,52128,5.8", -40756, "",
    "58,16,9,24,15,19,25,27,15,20,30,20,16,10,12,14,13", undefined, [11, 11, 11, 13, 14, 13, 13, 13]]],
  [40756, [2811, "-66505,52130,3.8", -40757, "",
    "38,17,4,10,13,13,8,11,12,14,7,20,18,17,16,15,13", undefined, [10, 12, 8, 7, 8, 11, 13, 7]]],
  [40760, [2811, "-67064,52353,5.4", -40761, "",
    "54,19,5,18,15,15,21,12,15,19,19,20,18,17,16,15,13", undefined, [7, 7, 8, 11, 12, 11, 10, 8]]],
  [40761, [2811, "-66546,52389,18.9", -40762, "",
    "189,51,9,35,51,32,28,30,45,35,34,20,13,12,16,16,14", undefined, [35, 51, 32, 28, 30, 45, 35, 34], undefined, 22]],
  [40763, [2811, "-66821,52646,27.1", -40764, "",
    "271,61,11,61,66,83,35,37,57,53,48,19,16,20,17,15,11", undefined, [61, 66, 83, 35, 37, 57, 53, 48], undefined, 21]],
  [40764, [2811, "-67332,52657,4.1", -40765, "",
    "41,15,8,17,13,9,16,16,10,13,16,20,15,0,0,0,0", undefined, [8, 7, 7, 10, 11, 10, 11, 10]]],
  // At 310 Rindge the 2021 returns reach well over the roof. Raise
  // the low sprays in the drawing instead of cutting off both crowns.
  // The last value sets the local crown base, in feet above each root.
  [40770, [2823, "-67246,53034,20.3", -40771, "",
    "203,58,8,41,41,25,24,50,45,30,22,20,20,16,16,13,14", undefined, [41, 41, 25, 24, 50, 45, 30, 22], undefined, 22]],
  [40771, [2823, "-67317,53443,24.5", -40772, "",
    "245,55,8,52,54,59,61,44,55,60,56,20,14,14,16,14,12", undefined, [52, 54, 59, 61, 44, 50, 60, 56], undefined, 25.5]],
  // Fairmont's gable end and the corner beside the front steps.
  [51570, [4317, "5171,-59325,14.4", -51571, "",
    "144,48,11,34,25,10,8,34,9,17,30,20,18,19,18,16,16", undefined, [31.5, 15, 2, 1, 5, 9, 16, 30]]],
  [51572, [4317, "4675,-59195,16.8", -51573, "",
    "168,47,11,21,44,35,29,29,38,44,27,20,16,18,16,11,9", undefined, [21, 40, 35, 29, 29, 38, 44, 27]]],
  // Franklin's kitchen porch, rear windows and street gable.
  [52816, [4878, "11600,-44775,5.6", -52817, "",
    "56,19,5,18,19,20,16,16,20,19,16,20,18,17,16,15,13", undefined, [18, 19, 3, 10, 16, 20, 19, 16]]],
  [52817, [4878, "11310,-44735,9.9", -52818, "",
    "99,33,8,15,20,25,31,16,11,31,31,20,18,17,16,15,13", undefined, [15, 8, 12, 30, 16, 11, 31, 31]]],
  [52824, [4878, "11749,-43803,12.3", -52825, "",
    "123,30,11,31,37,46,36,26,36,49,33,19,20,19,18,15,15", undefined, [31, 37, 46, 36, 26, 36, 42, 33]]],
  // Broadway's rear terrace, canted bay and entrance tower.
  [54811, [5452, "26242,-30576,21", -54812, "",
    "210,47,17,54,50,53,52,53,50,52,53,15,19,20,19,18,16", undefined, [50, 19, 18, 22, 26, 50, 50, 50]]],
  [54815, [5452, "25805,-30282,18.2", -54816, "",
    "182,55,15,30,39,29,30,32,35,35,26,20,20,19,16,13,9", undefined, [17, 23, 29, 30, 32, 35, 35, 16]]],
  [54819, [5452, "25958,-30012,19.7", -54820, "",
    "197,63,18,28,34,31,32,29,32,31,28,20,19,18,17,15,12", undefined, [10, 34, 31, 32, 29, 32, 25, 8]]],
  // The two ends of the west gable at Perry.
  [53670, [4405, "15562,-57358,7.8", -53671, "",
    "78,23,12,26,19,23,29,25,20,23,26,19,20,17,17,16,14", undefined, [16, 9, 19, 29, 25, 20, 23, 26]]],
  [53673, [4405, "15681,-57061,7.5", -53674, "",
    "75,32,8,17,16,16,12,17,17,14,11,0,13,20,19,18,0", undefined, [9, 16, 16, 12, 17, 17, 4, 3]]],
  // The estimated maple canopy by the Prospect stair leans over
  // the sidewalk. The second tree stands in the narrow north drive.
  [9403, [5577, "31498,-28867,7.5", 13182, "Acer saccharum",
    "75,26,14", undefined, [1, 8, 16, 16, 10, 15, 4, 1], [-2.54, 1.32, 11]]],
  [55376, [5577, "32002,-28969,13.3", -55377, "",
    "133,46,7,24,18,26,28,28,17,18,32,20,15,17,14,13,0", undefined, [21, 18, 26, 24, 19, 7, 8, 24]]],
  // 17 Tremont. Keep the linden over the sidewalk clear of the
  // porch. The supplemental canopy leans toward the street.
  [760, [5536, "34263,-29656,9", 1030, "Tilia cordata",
    "90,24,5,16,20,34,28,22,21,26,13,0,20,17,13,11,9", undefined, [16, 16, 25, 18, 12, 13, 24, 13]]],
  [55554, [5536, "34084,-29796,9.5", -55555, "",
    "95,30,8,26,26,26,21,21,27,22,21,20,18,17,16,15,13", undefined, [26, 23, 5, 12, 12, 20, 20, 21], [1.567, -1.657, 10]]],
  // Court ends and the line of three dormers at 188 Prospect. Keep the
  // tree positions and all survey heights. Lean three crowns outward.
  [55369, [5600, "32219,-30232,7.6", -55370, "",
    "76,24,6,25,12,13,32,26,14,15,32,20,18,17,16,15,13", undefined, [8,1,1,20,22,14,15,26], [-.959,-1.846,11]]],
  [55370, [5600, "32879,-30037,42.5", -55371, "",
    "425,81,11,90,76,92,70,81,96,74,77,20,15,16,14,13,12", undefined, [89,66,70,37,42,76,66,77]]],
  [55371, [5600, "31905,-29980,10.9", -55372, "",
    "109,27,8,38,27,26,50,35,24,32,47,20,15,14,12,13,15", undefined, [25,17,23,50,35,19,21,34]]],
  [55378, [5600, "32697,-28721,18", -55379, "",
    "180,38,10,40,72,62,23,32,72,51,22,20,18,17,16,15,13", undefined, [10,61,58,23,32,66,34,7], [-2.928,1.521,16]]],
  [55561, [5600, "33156,-28758,17.9", -55562, "",
    "179,58,8,33,29,24,29,36,23,27,33,20,14,11,11,13,15", undefined, [30,29,24,25,27,10,11,25], [.632,1.216,13]]],
  // Mildred Hamilton Place. One compact crown in the return between
  // the doors at 4 and 6. Two larger ones overhang the end at 18.
  [51012, [4579, "2682,-53182,3.8", -51013, "",
    "38,17,4,10,9,12,12,9,9,12,11,20,18,17,16,15,13", undefined, [2, 2, 2, 5, 7, 5, 7, 2]]],
  [51014, [4579, "2126,-52453,14.7", -51015, "",
    "147,37,6,38,42,38,36,41,35,40,37,20,13,15,15,13,8", undefined, [26, 30, 38, 36, 41, 35, 40, 31]]],
  [51015, [4579, "2776,-51881,24.3", -51016, "",
    "243,57,18,43,62,53,41,51,53,65,25,19,19,20,18,15,13", undefined, [43, 62, 53, 41, 29, 31, 43, 25]]],
  // 4 Mason. Keep the low sprays out of the gable and away from
  // the taller brick wall across the rear yard.
  [47394, [1169, "-32055,-7428,17.5", -47395, "",
    "175,67,17,23,18,9,33,33,13,16,27,20,18,17,16,15,13", undefined, [23, 9, 3, 18, 23, 13, 16, 19]]],
  // The front step on Inman Place and the wraparound deck at the back.
  // The last tuple leans the upper branches away from the gable.
  [54484, [5654, "21540,-28672,12.9", -54485, "",
    "129,38,8,42,20,22,33,32,29,23,29,20,20,14,13,12,8", undefined, [18, 12, 10, 18, 17, 19, 15, 19], [-0.9, -1.79, 11]]],
  [54488, [5654, "21797,-28335,12.8", -54489, "",
    "128,49,19,28,25,26,15,15,12,12,25,20,16,20,13,14,10", undefined, [28, 25, 26, 15, 13, 8, 9, 22], [1.91, 3.78, 20]]],
  [54489, [5654, "21605,-28228,13.8", -54490, "",
    "138,44,21,28,24,27,30,28,29,26,31,17,13,18,20,20,14", undefined, [28, 24, 27, 30, 28, 29, 16, 12]]],
  // Keep the west deck and the wall beside it clear at Elm.
  [55894, [5753, "39369,-27915,29.9", -55895, "",
    "299,69,7,45,43,47,74,27,7,62,74,17,20,11,17,18,17", undefined, [30, 38, 47, 74, 27, 7, 62, 74]]],
  // Only the three directions reaching the south gable of 14 Antrim.
  [54493, [5903, "23550,-27046,25.7", -54494, "",
    "257,66,15,50,43,48,42,51,45,43,44,19,7,20,20,18,14", undefined, [28, 13, 27, 42, 51, 45, 43, 44]]],
]);

// One-sided clearances for the court trees. Each limit is a horizontal
// unit normal toward a wall, the gap in feet and the height where the
// branches can start to reach over it. Keep the open side of the tree.
// For inventory trees, also check the seed, species and original
// eight-way limits. The absence of those limits is part of the check.
const clearances = new Map([
  // The two opposite corners of XS House turn at every storey.
  // Tangents to the outer trim catch the return pane as well as the eaves.
  [41372, [2979, "-64647,58839,31.5", "315,74,9,36,65,66,65,33,44,86,35,20,20,17,17,14,15",
    [[-.69886937, .71524933, 29.62, 30.1]]]],
  [41379, [2979, "-64821,59527,25.8", "258,64,33,49,53,50,35,58,56,51,30,20,18,18,16,12,9",
    [[-.27169699, -.96238285, 25.49, 30.68]]]],
  // One yard crown reaches both the low deck rail and the higher
  // west eave. Let the outer sprays return above each in turn.
  [52834, [376, "9499,-42304,29.9", "299,67,11,35,61,86,46,39,62,61,23,20,17,15,12,10,9",
    [[0.92244039, -0.38613951, 11.92, 14.84], [0.97786089, -0.20925603, 14.03, 19.47]]]],
  // The low tree by the Lancaster carriage doors ends over the apron.
  // Clear the west rake and both rear eaves without moving the trunks.
  [48796, [2369, "-22838,28767,6.4", "64,17,9,28,36,18,21,30,32,13,15,20,15,18,17,15,12",
    [[.02262201, .99974409, 8.58, 13.2]]]],
  [48798, [2369, "-23059,28885,4.5", "45,16,9,10,15,17,17,16,13,17,17,20,20,18,14,13,9",
    [[.99974409, -.02262201, 4.23, 14.3]]]],
  [48803, [2369, "-22537,29191,35.4", "354,78,10,75,46,40,70,75,60,43,84,16,19,17,15,20,19",
    [[-.98396054, -.17838625, 21.06, 17.35]]]],
  [48804, [2369, "-23117,29234,19.3", "193,60,9,31,40,29,31,34,35,33,28,19,15,14,19,18,20",
    [[.82381269, -.56686211, 12.94, 15.35]]]],
  // The community-room glass is 12.72 ft from the root. Clear the
  // 2.74-ft fascia and release the limit above the canopy.
  [41337, [18014, "-64365,51545,14.1", "141,38,17,35,41,32,31,36,41,35,35,20,20,18,18,15,16",
    [[-.05390922, .99854584, 9.83, 13.62]]]],
  // 11 Hubbard. Limit the west side against both roof edges.
  // Keep low branches off the paved garden and its window well.
  [46636, [18123, "-37961,38960,21.4", "214,51,9,49,41,54,58,43,41,49,46,20,14,14,12,13,10",
    [[.9668986, -.2551609, 6.07, 33.57]]]],
  [46639, [18123, "-37434,39114,11.5", "115,27,7,37,53,37,27,39,45,47,18,20,18,17,16,15,13",
    [[-.8925757, -.4508975, 11.69, 10.06], [-.3186801, -.9478623, 11.22, 4.12],
      [-.222963, -.9748269, 13.56, 23.64]]]],
  // 85 Griswold, street house only. The porch hood projects farther
  // than the gutter. Let the upper branches rise clear of the hood.
  [841, [18001, "-118832,54915,19.6", "196,49,14,27,29,44,44,44,22,22,16,19,20,16,17,15,9",
    [[-.8678887, .4967588, 19.61, 14.53], [-.92792872, .37275769, 21.1, 23.62]],
    1143, "Acer platanoides", "27,29,44,44,44,22,22,16,0,37,37,0,0,56,62,62"]],
  // 8 Thingvalla, the east stair bay, then the higher rake. At 10
  // the long gable ends in a well on one side and two pumps on the
  // other. Release each low limit before the upper windows.
  [33256, [18018, "-109201,-7370,20.8", "208,58,10,53,28,35,42,41,32,24,38,18,13,16,20,20,14",
    [[-.9978097, -.0661501, 5.87, 22.87], [-.9835939, -.1803971, 7.681, 24.26]]]],
  [33247, [18019, "-109006,-8119,33.2", "332,72,8,59,56,50,86,57,48,67,77,18,20,15,18,16,14",
    [[-.9995228, .0308894, 18.4, 4.85], [-.9428155, .3333151, 19.57, 27.3]]]],
  [33249, [18019, "-109590,-7943,21.7", "217,67,8,33,23,34,40,33,25,38,37,13,19,20,20,16,15",
    [[.9992428, .038909, 4.182, 4.07], [.9870527, .1603961, 6.946, 32.12]]]],
  [33251, [18019, "-109651,-7616,18.6", "186,66,24,25,27,36,21,9,10,28,36,18,20,15,20,19,15",
    [[.6656197, -.7462911, 17.048, 25.79]]]],
  // The roof access box at Perry is higher than the main roof.
  [53222, [4298, "14498,-59666,28.8", "288,72,35,53,44,55,48,41,51,50,52,20,19,18,16,16,18",
    [[.6087, .7934, 16.01, 45.1]]]],
  [53223, [4298, "14278,-59217,32.1", "321,72,9,71,51,70,55,58,67,58,52,18,20,20,18,18,16",
    [[.7934, -.6087, 30.23, 44.9]]]],
  // The first tree grazes the corner of the screened rear porch.
  // The other two face one wall each.
  [52088, [3860, "6643,-69720,23.4", "234,57,27,20,59,53,44,55,41,55,54,20,20,18,16,15,17",
    [[.85809234, .51349541, 22.61, 34.5]]]],
  [52089, [3860, "6868,-69706,17.2", "172,59,28,14,19,34,25,25,19,33,30,17,17,13,16,20,18",
    [[.6254411, .78027138, 6.11, 34.5]]]],
  [52090, [3860, "6996,-69345,13.2", "132,38,12,43,42,16,17,38,44,10,7,20,18,9,13,9,7",
    [[.78027138, -.6254411, 3.433, 34.5]]]],
  // 145 Allston and 185½ Elm. At the red tree over the low
  // Allston wing, release the eave before the higher gable.
  [52696, [3841, "11994,-70362,5.6", "56,22,6,21,16,11,15,18,22,7,15,20,18,17,16,15,13",
    [[0.15129249, 0.98848904, 3.033, 22.51]]]],
  [52698, [3841, "11839,-70012,14.5", "145,38,7,32,35,45,21,30,39,47,30,20,14,17,16,14,11",
    [[0.98187441, -0.18953272, 2.55, 16.48], [0.78742713, -0.61640775, 9.3, 21.84], [0.61640775, 0.78742713, 4.954, 9.25]]]],
  [53166, [3841, "12280,-70154,6.8", "68,26,7,18,12,19,19,15,16,13,13,20,18,17,16,15,13",
    [[-0.78742713, 0.61640775, 8.04, 20.43]]]],
  [55905, [6279, "41159,-24039,12.8", "128,39,7,21,31,32,29,23,30,31,34,20,17,11,19,20,14",
    [[0.41414949, 0.91020888, 13.98, 11.94]]]],
  [55906, [6279, "41651,-23782,14.2", "142,52,6,19,18,19,28,26,17,18,30,20,0,15,15,11,9",
    [[-0.95690481, -0.29040176, 8.74, 20.5]]]],
  [55908, [6279, "41324,-23589,20.6", "206,53,15,32,44,45,45,37,43,46,46,20,18,15,17,18,16",
    [[-0.41414949, -0.91020888, 9.29, 21.14]]]],
  // 229 Elm. Only the house side of the yard tree at the rear corner.
  [56181, [6727, "42857,-20880,7", "70,28,7,17,11,18,16,15,17,14,18,20,18,17,16,15,13",
    [[.41123294, .91153029, 7.48, 23.82]]]],
  // Rear corners of 321 Elm. Fit the side facing the parapet.
  [56207, [993, "44847,-14353,16.6", "166,47,10,39,38,28,38,21,37,30,33,0,18,20,18,15,16",
    [[.84162542,.54006171,15.43,30.77]]]],
  [56483, [993, "45004,-14026,16.3", "163,46,7,37,40,32,33,34,44,34,29,9,0,5,20,16,13",
    [[.48654293,-.87365667,9.41,28.76]]]],
  // A low branch reaches the right eave of 41 Rice.
  [45175, [3049, "-47511,61686,21.8", "218,50,8,50,66,40,39,62,59,55,33,20,18,19,17,15,9",
    [[-.75587086,-.65472074,26.88,18.42]]]],
  // The tree in the court reaches past both faces of the corner
  // glazing. Limit only the diagonal toward that corner.
  [54024, [4172, "20214,-61757,7.6", "76,28,8,20,13,15,23,14,16,19,23,20,13,11,0,0,0",
    [[-.88943028, -.45707088, 3.88, 29]]]],
  // Only the two crowns reaching Putnam's west eave and back screens.
  [52079, [3778, "8735,-71621,28.6", "286,70,21,47,54,53,37,45,66,48,38,20,19,18,16,16,13",
    [[.7694677, -.6386857, 16.64, 30]]]],
  [52686, [3778, "9391,-71542,27.5", "275,66,25,49,52,47,53,48,51,50,49,18,18,20,18,17,12",
    [[-.6386857, -.7694677, 12.465, 26.8]]]],
  // Hamilton's front corner, long porch, court canopy and blank return.
  [12108, [3870, "13746,-69494,26.4", "264,43,10,59,37,49,45,38,30,47,64,20,9,16,15,14,11",
    [[0.99684596, 0.07936071, 16.53, 25.4]], 17022, "Quercus palustris", "59,37,49,45,38,29,47,64,0,0,0,0,64,64,0,0"]],
  [53168, [3870, "14338,-69638,23.8", "238,62,7,53,30,45,49,47,50,49,43,15,13,20,17,18,14",
    [[-0.78301831, 0.62199866, 15.08, 14.189], [-0.78301831, 0.62199866, 21.58, 24.35]]]],
  [53171, [3870, "14524,-69228,33.8", "338,69,7,67,50,61,87,63,53,71,82,20,17,14,15,14,8",
    [[-0.78301831, 0.62199866, 7.02, 13.30], [-0.78301831, 0.62199866, 14.49, 22.626], [-0.9139185, -0.40589774, 23.089, 30.151]]]],
  [53172, [3870, "14045,-69224,10.9", "109,33,7,20,29,33,26,22,39,23,17,10,12,20,8,8,8",
    [[0.78301831, -0.62199866, 5.68, 22.145]]]],
  // Clear the low porch before the higher street wall on Otis.
  [1482, [5764, "84953,-27379,16.1", "161,32,12,43,55,63,68,29,16,13,43,20,10,13,10,12,9",
    [[-0.17389087, -0.98476493, 7.619, 14.31], [-0.17389087, -0.98476493, 12.51, 34.75]], 2018, "Styphnolobium japonicum", "43,55,63,68,29,16,13,43,0,0,0,28,28,0,0,0"]],
  // Lopez bay and opposite corner of the passage.
  [3340, [4340, "19053,-59039,25", "250,43,19,21,12,18,39,39,38,35,32,20,20,19,19,16,10",
    [[0.623769, 0.78160875, 10.29, 36.112]], 4597, "Fraxinus americana"]],
  [54044, [4340, "20011,-58885,12.9", "129,36,8,49,17,22,45,32,32,17,31,20,15,15,14,11,10",
    [[-0.78160875, 0.623769, 22.197, 36.12]]]],
  // Room for the back return at 212–214 Erie, then the bay cornice.
  [52126, [4078, "8553,-64106,41.7", "417,77,12,86,60,74,110,85,59,99,99,20,19,17,15,14,12",
    [[.79333963, -.60877929, 20.32, 39]]]],
  // The low sprays reach across the yard to the opposite Erie wall.
  [52727, [4078, "9423,-64683,25.4", "254,54,6,67,47,59,77,55,41,34,79,20,18,14,12,13,11",
    [[-.7929094, .60933954, 35.68, 38.32]]]],
  [52733, [4078, "9496,-63996,12", "120,35,9,14,34,35,33,34,29,18,10,20,18,17,16,15,13",
    [[-.60877929, -.79333963, 9.8, 12.1], [-.60877929, -.79333963, 12.15, 39]]]],
  // Low screen between the sliders, then the roof behind it.
  [51534, [4089, "4277,-64425,23.8", "238,61,8,50,34,58,45,39,45,50,46,20,19,16,17,14,13",
    [[.62499134, .78063168, 13.28, 7.3], [.62499134, .78063168, 18.54, 26]]]],
  // The low branches turn the corner beside the first stair. Keep the
  // high end of the wide street-distance leaf clear of the gutter too.
  [51536, [4089, "4639,-64081,25.6", "256,63,11,50,41,45,73,36,42,54,46,20,9,7,7,9,9",
    [[-.86465042, -.50237401, 2.24, 9], [-.62499134, -.78063168, 2.01, 24]]]],
  // The corner honey locust overhangs the roof at Webster. Keep its
  // lower sprays off the angled return below the surveyed canopy.
  [11531, [5693, "50855,-28124,16.2", "162,31,6,34,37,29,30,26,31,35,31,16,6,15,20,18,15",
    [[-.92324488, .38421203, 4.33, 14.5]], 16186, "Gleditsia triacanthos"]],
  // The tall crowns extend above both ends of the Soden eaves. Leave
  // the upper canopy alone where it clears the roof and the stack.
  [52830, [4917, "9462,-43173,28.2", "282,64,13,37,83,53,49,51,61,70,42,20,12,12,13,12,8",
    [[-.102604, .994722, 18.53, 35.91]]]],
  [52832, [4917, "9034,-43138,19.7", "197,54,8,40,35,30,40,46,24,32,49,20,20,19,19,14,15",
    [[-.102604, .994722, 10.66, 35.91]]]],
  // Western and Putnam. At Hews the striped canopy starts 5.79 ft
  // along the wall from the locust. Limit its reach toward both the
  // cornice and the end of the cloth. The yard trees only graze the
  // low rear walls with the broadest, most distant cards.
  [7021, [4727, "-3290,-48719,12", "120,29,10,0,0,0,15,38,30,24,15,16,20,15,13,12,0",
    [[-0.1569, 0.98761, 2.27, 16.92], [0.98761, 0.1569, 5.69, 12.9]], 9789, "Gleditsia triacanthos"]],
  [50153, [4727, "-3609,-48032,29.2", "292,74,8,57,46,50,42,52,51,45,46,20,15,13,13,14,11",
    [[0.698, -0.71608, 27.48, 13.42]]]],
  [5585, [4732, "-900,-48448,7.8", "78,21,10,21,21,18,32,30,15,19,20,14,12,16,12,20,0",
    [[-0.11045, 0.99388, 6.8, 17.6]], 7737, "Gymnocladus dioicus", "21,21,18,32,30,15,19,20,0,0,0,0,25,25,0,0"]],
  [6981, [4732, "-1338,-48493,11.3", "113,28,12,29,0,42,21,26,26,23,30,18,20,15,13,13,14",
    [[-0.11045, 0.99388, 6.42, 17.6]], 9737, "Gymnocladus dioicus"]],
  [15793, [4732, "-1115,-48481,9.8", "98,25,11,13,20,20,19,6,11,12,12,9,10,11,20,0,0",
    [[-0.11045, 0.99388, 7.7, 17.6]], 21968, "Quercus imbricaria", "13,20,20,19,6,11,12,12,21,21,0,0,0,0,0,0"]],
  [7035, [4744, "-367,-48385,25", "250,46,25,56,50,39,44,36,35,29,34,16,18,20,19,20,12",
    [[-0.09654, 0.99533, 5.09, 18.1]], 9806, "Fraxinus pennsylvanica"]],
  [8746, [5263, "-4051,-33128,17.8", "178,41,6,39,37,34,44,60,41,19,15,20,10,5,6,4,4",
    [[-0.745, 0.66706, 6.48, 29.6]], 12190, "Gleditsia triacanthos", "39,37,34,44,60,41,14,15,0,0,0,0,0,44,44,44"]],
  [50213, [5263, "-4679,-33049,3.4", "34,15,4,9,13,8,11,12,10,11,10,20,18,17,16,15,13",
    [[0.196, 0.9806, 6.62, 13.9]]]],
  // The peach is behind the last pair of Rollins balconies. Two
  // yard trees just graze the low end roof and the outer deck post.
  [28369, [4316, "21058,-58808,12", "120,14,6,25,26,28,31,47,47,20,47,20,10,9,7,7,6",
    [[-.62688891, -.77910865, 15.24, 22.68]], 39712, "Prunus persica"]],
  [54041, [4316, "20531,-59208,5.4", "54,17,9,19,27,23,11,12,27,22,15,18,19,20,20,19,18",
    [[.90857484, .41772211, 9.12, 28.63]]]],
  [54045, [4316, "20894,-58788,7.8", "78,26,7,22,25,22,17,19,23,22,19,20,18,17,16,15,13",
    [[-.12004168, -.99276885, 9.14, 22.63]]]],
  // The cedar court at Amory. The long reach of the last crown
  // approaches the corner between two staggered back walls.
  [55401, [6609, "30112,-21895,28.2", "282,65,10,54,60,58,41,48,75,44,47,20,17,20,17,16,12",
    [[0.43807034, 0.8989407, 13.11, 28.13]]]],
  [55403, [6609, "30622,-21797,13.4", "134,34,9,27,38,45,34,28,34,49,31,20,18,16,15,13,12",
    [[-0.8989407, 0.43807034, 6.36, 27.15]]]],
  [55405, [6609, "30156,-21206,24.8", "248,52,7,68,49,46,57,73,17,70,66,20,17,16,15,13,11",
    [[0.75592592, -0.65465717, 30.21, 21.45]]]],
  // Broadway. The nearest crown reaches the foot of the garden
  // steps. The low leaf cards of the other two cross the deck and eave.
  [53830, [5987, "17243,-26515,35.3", "353,83,8,65,60,59,57,38,79,50,43,18,17,20,15,15,14",
    [[0.46849731, 0.88346492, 8.85, 14.85]]]],
  [53831, [5987, "16919,-26423,27.6", "276,83,10,31,50,42,40,24,37,44,38,13,20,16,15,15,13",
    [[0.46849731, 0.88346492, 19.14, 18.5]]]],
  [53834, [5987, "17100,-25947,34.9", "349,80,15,47,41,54,77,72,18,55,87,20,19,14,20,17,14",
    [[0.88346492, -0.46849731, 2.49, 35.01]]]],
  // The rear face of the suspended bay overlooks the large yard tree.
  [54029, [4186, "19644,-61089,45", "450,98,13,80,75,59,68,83,67,69,71,20,16,14,15,13,9",
    [[-0.61898292, -0.78540445, 28.34, 35.45]]]],
]);

// A single tree beside the platform at 6 also reaches the south wall
// at 8. Keep the two sides independent when only one house is drawn.
const terraceSides = new Map([
  [33640, ["-105549,-4033,32.4", "324,68,8,62,76,86,30,33,95,64,60,11,20,18,17,15,13", [
    [18126, [.97399716, .22656021, 2.31, 5.89], [.97399716, .22656021, 5.48, 29.27]],
    [18125, [-.21889417, .97574861, 34.73, 30.4]],
  ]]],
  [33645, ["-105846,-3776,22.8", "228,67,7,40,37,31,34,41,28,22,48,17,19,16,12,20,15", [
    [18125, [.97574861, .21889417, 12.83, 25.07]],
  ]]],
  [34032, ["-104933,-4209,27.1", "271,73,11,40,49,47,43,39,46,57,27,20,13,12,14,14,13", [
    [18126, [-.7, .71414284, 19.32, 35.7]],
  ]]],
]);

function besideWall([row, position, size, facade, seed, species = "", near], i, point, shape, buildings, terrainEnabled) {
  if (point.join() !== position || shape?.seed !== (seed ?? -i - 1) || shape.scientific !== species ||
      shape.near?.join() !== near || shape.lean || shape.facade || shape.variant || shape.row?.join() !== size) return shape;
  const b = buildings?.get(row);
  const study = franklinCorner[row] ?? jeffersonFive[row] ?? hubbard[row] ?? griswold[row] ?? thingvalla[row] ?? lancaster[row] ?? clifton[row] ?? allstonCourt[row] ?? elmPorch[row] ?? riceGable[row] ?? elmBay[row] ?? elmGable[row] ?? perryPath[row] ?? pearlYard[row] ?? putnamCourt[row] ?? rollins[row] ?? sodenCourt[row] ?? websterCorner[row] ?? prince[row] ?? bayHouse[row] ?? brookline[row] ?? hamiltonGable[row] ?? otisDormers[row] ?? lopezBays[row] ?? amoryCourt[row] ?? broadwayCourt[row] ?? decatur[row] ?? shopfronts[row];
  if (!b || !study || districtStudy(b, terrainEnabled) !== study) return shape;
  const variant = franklinCorner[row] ? "franklin-corner" :
    jeffersonFive[row] ? "jefferson-five" :
    hubbard[row] ? "hubbard-court" :
    griswold[row] ? "griswold-street" :
    thingvalla[row] ? "thingvalla-" + row :
    lancaster[row] ? "lancaster" : clifton[row] ? "clifton" : allstonCourt[row] ? "allston-court" : elmPorch[row] ? "elm-porch" :
    riceGable[row] ? "rice-gable" : elmBay[row] ? "elm-bay" : elmGable[row] ? "elm-gable" :
    perryPath[row] ? "perry-path" : pearlYard[row] ? "pearl-yard" :
    putnamCourt[row] ? "putnam-bay" :
    rollins[row] ? "rollins-court" :
    sodenCourt[row] ? "soden-court" :
    websterCorner[row] ? "webster-corner" :
    amoryCourt[row] ? "amory-court" :
    broadwayCourt[row] ? "broadway-court" :
    decatur[row] ? "decatur" :
    shopfronts[row] ? "shopfront-" + row :
    prince[row] ? "prince-court" : bayHouse[row] ? "erie-bay" :
    brookline[row] ? "brookline-corner" : hamiltonGable[row] ? "hamilton-porch" : otisDormers[row] ? "otis-porch" : "lopez-bays";
  return { ...shape, facade, variant };
}

export function auburnTree(i, point, shape, buildings, terrainEnabled) {
  const clearance = clearances.get(i);
  if ((i === 52727 || i === 55401 || i === 51536) && shape?.facade) {
    // The opposite face was already limited by the photo pack at
    // 199 Hamilton, 104A Inman or 12 Prince. On Prince the neighboring
    // stair and eave have separate clearances at different heights.
    // Combine only the exact single plane. Keep the incoming shape intact.
    const { facade, ...stock } = shape;
    const other = i === 51536 ? [.840524, -.541774, 16.46, 47] :
      i === 52727 ? [-.613204, -.789925, 23.56, 36.8] : [-.88598, .463724, 14.92, 36.8];
    if (!Array.isArray(facade) || facade.length !== 1 || !Array.isArray(facade[0]) ||
        facade[0].length !== 4 || !other.every((v, k) => facade[0][k] === v)) return shape;
    const fit = besideWall(clearance, i, point, stock, buildings, terrainEnabled);
    if (fit === stock) return shape;
    const variant = i === 51536 ? "prince-pair" : i === 52727 ? "erie-hamilton" : "amory-inman";
    // At the narrow Prince gap, the street-facing cap must come last.
    // Bending around the stair can push low leaves toward the other house.
    const combined = i === 51536 ? [...fit.facade, ...facade] : [...facade, ...fit.facade];
    return { ...fit, facade: combined, variant };
  }
  if (terraceSides.has(i)) {
    const [position, size, sides] = terraceSides.get(i);
    if (point.join() !== position || shape?.seed !== -i - 1 || shape.scientific !== "" ||
        shape.near || shape.lean || shape.facade || shape.variant || shape.row?.join() !== size) return shape;
    const active = sides.filter(([row]) => {
      const b = buildings?.get(row);
      return b && districtStudy(b, terrainEnabled) === terrace[row];
    });
    if (!active.length) return shape;
    return { ...shape, facade: active.flatMap(side => side.slice(1)),
      variant: "holworthy-" + active.map(([row]) => row).join("-") };
  }
  if (clearance) return besideWall(clearance, i, point, shape, buildings, terrainEnabled);
  const fit = fits.get(i);
  if (!fit) return shape;
  const [row, position, seed, species, size, near, reach, lean, crownBase] = fit;
  const b = buildings?.get(row);
  const study = mason[row] ?? brickworks[row] ?? rindge[row] ?? place[row] ?? pilgrim[row] ?? auburn[row] ?? fairmont[row] ?? franklin[row] ?? mansard[row] ??
    carriage[row] ?? elm[row] ?? antrim[row] ?? hamilton[row] ?? prospect[row] ?? tremont[row] ?? courtside[row];
  if (!b || !study || districtStudy(b, terrainEnabled) !== study ||
      point.join() !== position || shape?.seed !== seed || shape.scientific !== species ||
      shape.row?.join() !== size || shape.near?.join() !== near) return shape;
  if (near === undefined) {
    const fitted = { ...shape, near: [...reach, ...Array(8).fill(0)], variant: "rear-courts" };
    if (crownBase !== undefined) fitted.row = shape.row.with(2, crownBase);
    if (lean) fitted.lean = lean;
    return fitted;
  }
  return { ...shape, near: [...reach, ...shape.near.slice(8)], variant: "auburn-court" };
}
