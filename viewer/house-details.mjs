// Houses whose windows, doors and porches were measured from photographs.
// Up close, Illustrated draws the finished model from building-models/
// instead of placing its own openings. See building-models/walk_details.py.
import index from "../walk/house-details/index.json" with { type: "json" };
import photoStairs from "./photo-stairs.json" with { type: "json" };
import { photoPaths } from "./photo-paths.mjs";
import { finishNow } from "./slices.mjs";
import { paintOver } from "./house-models.mjs";
import { wallTone } from "./building-geometry.mjs";
import { residentialRoofUV } from "./residential-roofs.mjs";
import { current } from "./homes/identity.mjs";
import { hubbardCourt } from "./homes/hubbard.mjs";
import { valentine, decaturPair, valentineDrive, valentineCourts } from "./homes/valentine.mjs";
import { sixthCourt, sixthVersion } from "./homes/sixth.mjs";
import { amoryDrive, amoryYard, galleryCourt, latticeCourt } from "./homes/amory.mjs";
import { pathHeight } from "./homes/grade.mjs";
import { FACADE_SIZE } from "./facades.js";
import { SMOOTH_BRICK } from "./residential-finish.mjs";

const loaded = new Map(), waiting = new Map();
// The building ID must still match, as for the plain shapes.
const entryFor = (b) => {
  const entry = index.rows[b[4]];
  return entry?.id === b[0] ? entry : undefined;
};
export const isMeasured = (b) => !!entryFor(b);
export const detailFor = (b) => entryFor(b) && loaded.get(b[4]);
// The City maps the terrace balustrade at 20 Sacramento St as two fences.
// The model draws that balustrade, so leave out the same two runs.
const terrace = new Map([[12121, "-15606,16305,-15490,16311,-15487,16247"], [13605, "-15985,15977,-15991,16312,-15733,16306"]]);
export const modeledFence = (id, kind, path) =>
  kind === "FENCE" && index.rows[10350]?.file === "10350.bin?v=5083a45f7158" && terrace.get(id) === path.join();

// Centre of the foot of each measured flight in Walk feet, and the grade
// there in the model's local Z. The laser and Walk's smoother terrain can
// disagree by several feet. Tie both levels of detail to the same stair,
// including when the detailed mesh has not streamed in yet.
// The four approaches on Corporal Burns Road share one brick walk on
// the mapped lawn (+.31 ft in ground.js).
const court = [18199, "66a67e887d38", [[-7014.684, 2928.611, 2.090], [-7022.906, 2933.547, 2.090],
  [-7016.673, 2942.180, 2.090], [-7011.676, 2950.505, 2.090]], .31];
const courtCurrent = () => current && index.rows[court[0]]?.file === court[0] + ".bin?v=" + court[1];
// The four Porter Road gables meet above the footprint divisions. Use
// the same point at the edge of 56's door stone, .094 ft above the walk,
// expressed in each survey frame. Independent seats split the valleys.
const porter = [
  [18100, "1e64851d0b99", [[-2650.72, 4118.96, .5600]], .45],
  [18102, "2aa30b221ec0", [[-2650.72, 4118.96, 1.8723]], .45],
  [18101, "8d074f709807", [[-2650.72, 4118.96, 3.1847]], .45],
  [18099, "3e1cb2095763", [[-2650.72, 4118.96, 4.8251]], .45],
];
// The west Pemberton buildings meet along a stepped party wall. Use the
// bottoms of the two flights at 203-5 in each model's survey frame.
const pemberton = [
  [18078, "7365c6b677de", [[-5481.043, 4642.806, .18], [-5503.208, 4634.130, .01]], pathHeight],
  [18079, "6479eb9c36fc", [[-5481.043, 4642.806, -.14808], [-5503.208, 4634.130, -.31808]], pathHeight],
];
// Across the court keep the interlocking eaves level in the survey
// frame of each building. The shared datum is the stone at 203-6.
const eastPemberton = [
  [18081, "d8518f8cc05c", [[-5463.549, 4659.319, -.016]], pathHeight],
  [18080, "227a29395f01", [[-5463.549, 4659.319, .83702]], pathHeight],
];
// Use the same brick at the foot of 2 Bellis Court in all four
// frames. The grade is nearly level even where the roof steps back.
const bellis = [
  [18098, "486c51bd7dd7", [[-5697.451, 4175.942, -.00012]], pathHeight],
  [18097, "3c7e58531908", [[-5697.451, 4175.942, .03269]], pathHeight],
  [18096, "19db9d66f95c", [[-5697.451, 4175.942, .22954]], pathHeight],
  [18095, "e75f4c10195e", [[-5697.451, 4175.942, .68886]], pathHeight],
];
// Separate door stones under the projecting rooms on Cogswell Ave.
const cogswell = [
  [18066, "affa706a7e9c", [[-3562.018, 4710.888, .053]], pathHeight],
  [18067, "d5d2c3a699ee", [[-3628.087, 4761.695, .017]], pathHeight],
  [18068, "bf9eacb425d5", [[-3613.012, 4776.256, -.015]], pathHeight],
];
// 20 Decatur. The front flight lands on the short walk and the deck
// stair on the gravel path at nearly the same level.
const decatur = [216, "b7dfec3b150f", [[1726.878, -6203.433, .047], [1696.202, -6222.827, -.193]], pathHeight];
// 25 Jay. The landing to the right of the three lights steps down
// parallel to the wall. Seat the last tread on the court paving.
const jay = [4815, "1dd83c26f52f", [[484.156, -4614.260, 1.058]], pathHeight];
// Six stone risers to the Kelly Road walk. On Franklin the six wooden
// risers descend from the back landing to the lower lawn.
const kelly = [4413, "948740ad9f69", [[770.918, -5686.984, .113]], .39];
const franklin = [5062, "595aa621965e", [[299.404, -3807.032, -.143]], .31];
// 56½ Howard. Anchor the covered flight at the drive. The rear
// risers follow Walk's shallower change of grade in walk_details.py.
const howard = [368, "155f2478b17b", [[382.148, -4375.605, .981]], .33];
// 147 Hamilton and 529 Franklin each have two short flights to the lawn.
const hamilton = [3924, "c3b927da3dec", [[1250.907, -6761.098, .146], [1270.311, -6776.872, .139]], .31];
const franklinGarden = [5153, "61ee9eecc94a", [[202.736, -3594.303, .319], [216.993, -3578.565, .398]], .31];
// At 64 Prince the last tread meets sidewalk 2716. At 14½ Cottage
// it meets the brick court. The other three flights are graded to
// the rendered yard surfaces separately in walk_details.py.
const prince = [4162, "e098703b17a2", [[261.942, -6178.425, .005]], .39];
const cottage = [4439, "f36804477612", [[1576.986, -5636.226, -.413]], pathHeight];
// 37-A Hubbard. The wood step faces the court and the stone treads
// meet the patio by the slider. Share the small grade difference.
const hubbard = [2542, "4328a8d91433", [[-4057.256, 3943.96, 2.435], [-4075.488, 3963.919, 1.726]], pathHeight];
// Both exposed edges of the lower bluestone. The court and garden
// flights join the same building at three different levels.
const perry = [4355, "48048aa10c97", [[1432.845, -5818.277, 1.018], [1428.656, -5814.933, 1.018],
  [1425.63, -5818.659, 1.018]], pathHeight, true];
// Rear house at 252 Pearl. The entry flight ends on the drive.
const pearl = [3811, "9f8717c4eaee", [[853.237, -7080.837, -.371], [855.768, -7077.554, -.371]], .33, true];
// Both ends of each lower tread. At Ellery the landing faces the
// parking court. At Farrell and Putnam the outer corners touch grass.
const farrell = [655, "002b2bdb41bb", [[2507.926, -2575.712, -.02], [2504.751, -2581.974, -.02]], .33, true];
const putnam = [3887, "3d07b8961b32", [[509.995, -6909.714, 1.056], [501.896, -6903.326, 1.056]], .33, true];
const ellery = [5644, "2d460972469f", [[241.218, -2862.752, -.362], [243.740, -2857.389, -.362]], .34, true];
// 15-R Maple. Split the cross slope across the broad yard steps.
const mapleRear = [820, "dd6a7b0d353a", [[1760.098, -2099.51, .266], [1746.181, -2091.384, .266]], .31, true];
// 61 A/B Sixth. The two lower flights turn in opposite directions
// from a shared landing. Sample both sides of each bottom tread.
const sixth = [5571, sixthVersion, [[7160.702, -2916.699, .064], [7160.068, -2920.098, .064],
  [7145.008, -2913.639, -.181], [7144.35, -2917.165, -.181]], .31, true];
// The converted garage has a low sill on the shared Maple drive.
// Split the crossfall between the two ends of the level threshold.
const maple = [775, "0076f2f32ad5", [[2030.740, -2206.700, .59], [2033.785, -2208.500, .59]], .33, true];
// 4 Meadow Way. Match the grade across both leaves, leaving a
// short lip to the .41 ft stone sills at each side of the drive.
const meadowWay = [1295, "dc96e3bade85", [[-8527.890, -338.294, .31], [-8544.328, -336.966, .31]], pathHeight, true];
// Baldwin School. The paving is fitted to this height in
// building-models/school_ground.py, at a point before the Oxford doors.
const baldwin = [10380, "b63f3e96fcdb", [[-1189, 1587, .855]]];
const stairGrades = [
  baldwin,
  // 10 Soden. The canopy slab meets the lower approach. Keep both
  // ends above the path, without raising the distant shell.
  [4851, "a864b3314be8", [[1017.961, -4514.945, 0.235], [1019.289, -4526.267, 0.235]], pathHeight, true],
  meadowWay,
  maple,
  // 28–30 Winter. Set the porch on the brick passage. The short rear
  // stair meets the higher lawn at the side of the new deck.
  [6860, "60f7bbebbdb5", [[8454.478, -1971.028, 1.567]], pathHeight],
  pearl,
  farrell,
  putnam,
  ellery,
  ...valentine,
  decaturPair,
  mapleRear,
  sixth,
  [...amoryYard, pathHeight, true],
  [...amoryDrive, .33, true],
  hubbard,
  decatur,
  howard,
  hamilton,
  franklinGarden,
  prince,
  cottage,
  kelly,
  franklin,
  perry,
  // 37-R Jefferson. Seven risers down to the existing asphalt drive.
  [936, "1c39f96fbe3b", [[5978.186, -1669.299, .425]], .33],
  jay,
  // 33 Jay. Keep the garden stair on the stone patio. The Illustrated
  // street stair and garage panels meet the flatter paving in walk_details.py.
  [4844, "7519dba0a0a3", [[495.427, -4519.298, -1.147]], pathHeight],
  [18042, "4151b946fb90", [[-4159.751, 6682.592, .490]]],
  ...porter,
  ...pemberton,
  ...eastPemberton,
  ...bellis,
  // 13 Jay. The center of the low door stone sits over the paved court.
  [4675, "a2cce8e31d32", [[519.379, -4949.911, .915]], pathHeight],
  // Anchor 59 Montgomery at the seven photographed risers. The garden
  // stair meets the higher Illustrated lawn separately in walk_details.py.
  [18049, "f3145c0a3e05", [[-5651.232, 6256.817, -.095]], pathHeight],
  ...cogswell,
  // 18 Cogswell. The left half of the stone flight faces the fence gap.
  [18071, "4745c8274b38", [[-3464.192, 4713.881, 1.085]], pathHeight],
  // 4 Glenn Terrace. The five risers start inside the paved return.
  [3918, "fc822fd8c3c9", [[1777.96, -6763.543, .335]], pathHeight],
  [18107, "8f671bff9d4f", [[-3531.289, 3582.245, .427]]],
  [18112, "0fff20fd57b4", [[-4107.530, 3566.909, -.758]]],
  [18185, "b0aeec4bd8a0", [[-3498.787, 3502.433, .010], [-3494.254, 3490.955, .316]]],
  court,
  [18226, "5383611de116", [[-5147.908, 353.336, 4.560]]],
  // The passage through the Putnam Avenue arch is level. The bottom of
  // the door is at .10 ft. Leave a small lip above the concrete.
  ...(current ? [[3731, "0aa35d1c1ee4", [[932.596, -7322.597, .075]], pathHeight, true]] : []),
  // Match the illustrated sills at Sciarappa, Winter and Murdock
  // (1.95, -.05 and .60 ft) to the pavement with a small lip.
  ...(current ? [
    // Low sill at 5 Pleasant Place, just above the approach.
    [4560, "b6c8710266ba", [[1056.606, -5305.269, .04]], pathHeight, true],
    // The estimated door at 27 Prince starts .10 ft above the drive.
    [4149, "407878216361", [[460.245, -6284.963, 0]], pathHeight, true],
    [6234, "448031284446", [[3575.112, -2415.07, .45]], pathHeight, true],
    [5694, "7b6e32c6db20", [[8217.093, -2811.285, 1.84]], pathHeight, true],
    [6973, "7ddb9da50efe", [[7943.362, -1872.812, -.12]], pathHeight, true],
  ] : []),
  // Both ends of each bottom tread in Walk feet. Z is a riser below
  // its top in model feet. The last number is the mapped surface lift.
  // These grades are for the actual treads in the close model. Leave
  // the ordinary shell alone at distance or if just the detail failed.
  ...(current ? photoStairs.map(row => [...row, true]) : []),
];

// The pale runs in the 2021 and 2026 flights cross the mapped lawn
// from the shared lane to the two metal hoods. The shorter walk at
// 56 and the hedge below its sill are clearest in 2023 and the photo.
// Estimate the last few feet in shade. Leave the hidden end entry open.
const lane = [-26941, 40582, -26690, 40856];
// The October 2024 plan shows pavers at 203-5. The adjacent north
// gable photo shows brick at the meter wall and shrubs below the
// first two side windows. Estimate the limits in shade. Leave the rest
// of the parking court alone. See BZA 1140111, pp. 22 and 25.
function onPembertonCourt(streets) {
  const edge = [-54848,46324, -54797,46569, -54788,46568, -54756,46760, -54909,46792];
  const ring = streets.parking?.[920]?.[0];
  return ring && edge.every((v, i) => v === ring[30 + i]);
}
function onEastCourt(streets) {
  return onPembertonCourt(streets) && streets.parking[920][0].slice(8, 24).join() ===
    "-54310,46715,-54402,46735,-54399,46751,-54586,46789,-54646,46521,-54656,46522,-54697,46322,-54665,46315";
}
function onJayDrive(streets) {
  return streets.drives?.[796]?.[0]?.join() ===
    "5477,-45555,5443,-45556,5199,-45601,5192,-45535,5032,-45555,5018,-45397,5411,-45360,5453,-45382";
}

// The brick walk between 111 Sherman and the row starts at the west
// edge of the mapped drive. Use the court photograph in MLS PIN 72278693
// and the two City flights. The south limits are estimated in shade.
function onBellisCourt(streets) {
  const edge = [-56624,41443, -56624,41666, -56604,41665, -56597,41828];
  return edge.every((v, i) => v === streets.drives?.[5358]?.[0]?.[10 + i]);
}

// Split the brick at the two tree wells. All coordinates are in Walk feet.
function bellisApproach(eyeX, eyeY, targetX, targetY, ...pavers) {
  return { onCourt: onBellisCourt, view: [eyeX, eyeY, targetX, targetY, -5738.7, 4189.5],
    axis: [1, 0], pavers };
}

// The rear row faces the bend in parking court 926. Return through its
// neck before crossing the sidewalk. A straight return would hit 21.
function onCogswellCourt(streets) {
  return streets.parking?.[926]?.[0]?.join() ===
    "-35040,47484,-35119,47382,-35664,47781,-35706,47770,-35719,47727,-35707,47704,-35623,47644,-35825,47370,-35942,47454,-36005,47438,-36168,47559,-35897,47896,-35898,47924,-35923,47943,-35947,47913,-36120,48053,-35986,48215";
}
const cogswellExit = [-3493.226, 4730.904, { x: -3569.595, y: 4789.137 }];

const approaches = new Map([
  ...valentineCourts,
  // The 2026 aerial and the two views from Meadow Way show the apron
  // flaring out at both garage doors. Lap each taper .12 ft over drive
  // 2975 so the .026 ft difference in paving height cannot expose lawn.
  [1295, {
    onCourt: streets => streets.drives?.[2975]?.[0]?.join() ===
      "-85293,-3385,-85406,-3376,-85367,-3080,-85276,-3111",
    // In third person, keep the garage above the visitor at the center of the view.
    street: [-8505.131, -298.901, -8536.126, -339.288, 16.8, 9.1],
    axis: [.080515, .996753], asphalt: true,
    pavers: [
      [[-8529.4196,-338.4905], [-8526.724,-338.702], [-8526.394,-334.617], [-8527.612,-329.141], [-8528.623,-325.6503]],
      [[-8540.4804,-337.6095], [-8537.9073,-318.082], [-8540.153,-320.704], [-8544.655,-327.427], [-8545.445,-337.207]],
    ],
  }],
  // A1 places the walls inside Walk's old garage outline. A2 shows
  // the asphalt meeting the sill. Join both exposed edges of the
  // drive under the eaves, stopping before the garden.
  [775, {
    onCourt: streets => streets.drives?.[1951]?.[0]?.join() ===
      "20043,-21793,20120,-21763,20207,-21628,20411,-21747,20293,-21948,20461,-22047,20409,-22141,20239,-22041,20196,-22115,19885,-21913,19906,-21877,19686,-21746,19676,-21710,19229,-21430,19282,-21343",
    view: [2020.426, -2195.180, 2027.182, -2208.944, 1914.502, -2134.131],
    axis: [.860835, -.508884],
    asphalt: true,
    pavers: [
      [[2019.565,-2211.442], [2023.864,-2203.979], [2040.879,-2214.029],
        [2040.429,-2214.779], [2024.420,-2205.323], [2020.471,-2212.055]],
    ],
  }],
  // D1775, survey sheet on p.16. Fit the brick to the porch stair
  // and return around the window well. Estimate the far edge in the
  // passage, leaving 400-23 and the mapped retaining wall alone.
  [6860, {
    onCourt: streets => streets.walks?.[5567]?.[10]?.slice(40, 44).join() === "84681,-19610,84240,-19537",
    street: [8482.357, -1938.766, 8451.244, -1960.66, 12.82],
    axis: [-.1660483, -.9861176],
    pavers: [
      [[8454.825,-1958.696], [8452.75,-1971.02], [8456.073,-1971.576], [8455.757,-1973.449],
        [8455.836,-1973.462], [8454.987,-1978.586], [8451.56,-1977.994], [8450.694,-1983.1],
        [8454.121,-1983.677], [8453.17,-1989.324], [8449.758,-1988.75], [8448.693,-1995.029],
        [8457.593,-1996.528], [8463.717,-1960.163]],
    ],
    // The survey puts the gable at the back of the sidewalk. Bridge
    // the remaining foot of lawn along Walk's older sidewalk edge.
    patio: [[8424.867,-1953.759], [8424.664,-1954.895], [8454.619,-1959.939], [8454.825,-1958.696]],
  }],
  // Prince faces the sidewalk. The low returns and both City views
  // put a hedge between the bay and wall 821, ending at the steps.
  // Estimate its individual clumps. Leave the sidewalk uncovered.
  [4162, {
    onCourt: streets => streets.walks?.[2716]?.[0]?.slice(0, 4).join() === "2790,-61922,2290,-61519" &&
      streets.drives?.[355]?.[0]?.join() === "2472,-61899,2389,-61836,2510,-61699,2577,-61752",
    street: [287.26, -6178.99, 260.042, -6187.157, 15.5],
    pavers: [],
    shrubs: [[264.143,6182.562,1.97,4.51], [265.32,6183.525,2.14,4.66],
      [266.662,6184.436,1.95,4.41], [267.836,6185.42,1.94,4.63],
      [269.167,6186.462,1.88,4.87], [270.419,6187.343,2.05,4.54], [271.687,6188.286,2.04,4.08]],
  }],
  // 14½ Cottage is behind 14. Keep the front stair on the end of
  // drive 497. The 2024 City view shows a break in the brick for
  // the low hedge and a separate red path by the garden steps.
  [4439, {
    onCourt: streets => streets.drives?.[497]?.[0]?.join() ===
      "15930,-56512,15724,-56352,15788,-56270,15833,-56308,15844,-56294,15894,-56335,15982,-56226,16030,-56220,16068,-56173,16069,-56114,16270,-55867,16379,-55957,16144,-56254",
    view: [1591.256, -5637.444, 1574.967, -5642.401, 1644.669, -5575.153],
    axis: [-.620986, -.783822],
    pavers: [
      [[1571.407,-5631.28], [1568.864,-5634.49], [1576.783,-5640.764], [1578.633,-5638.428],
        [1586.615,-5644.477], [1587.802,-5648.044], [1587.111,-5648.916], [1590.931,-5651.943],
        [1597.461,-5643.701], [1578.007,-5628.706], [1574.803,-5633.971]],
      [[1564.612,-5635.958], [1561.17,-5634.285], [1550.193,-5647.69], [1553.182,-5650.058], [1562.046,-5638.656]],
    ],
    shrubs: [[1578.964,5640.479,2.45,2.31], [1580.92,5642,2.86,2.74], [1582.724,5643.545,2.94,3.33],
      [1584.561,5645.1,2.8,3.07], [1586.02,5646.714,1.995,2.4]],
  }],
  [2542, hubbardCourt],
  [5571, sixthCourt],
  [782, latticeCourt],
  [825, galleryCourt],
  // The end of drive 855 faces the flight under the short arm of
  // the porch. The dense planting stops short of the railing.
  [368, {
    onCourt: streets => streets.drives?.[855]?.[0]?.join() ===
      "3824,-43781,3833,-43780,3837,-43809,3262,-43886,3255,-43819,3326,-43819,3735,-43770,3734,-43761,3820,-43747",
    view: [379.792, -4376.721, 390.812, -4376.191, 307.229, -4391.822],
    pavers: [],
    shrubs: [[382.92,4370.502,3.46,5.57], [382.381,4368.221,4.32,5.21],
      [382.141,4365.593,4.18,4.96], [382.138,4363.303,3.816,4.74]],
  }],
  // The Unit 3 survey (143 Hamilton, BZA 109095, p. 51) distinguishes
  // four square stones from the walk beside the hedge. Approximate the
  // joints and vary the top of the hedge with the 2021 returns.
  [3924, {
    onCourt: streets => streets.drives?.[242]?.[0]?.join() === "12217,-68200,12109,-68117,12217,-67975,12321,-68053",
    view: [1227.328, -6803.027, 1250.726, -6778.448, 1205.74, -6831.589],
    pavers: [],
    axis: [.624801, .780784],
    patio: [[1222.643,-6798.204], [1242.501,-6772.943], [1240.574,-6771.418],
      [1220.648,-6796.745], [1221.7,-6797.5]],
    stones: [
      [[1242.567,-6772.715], [1243.864,-6771.093], [1242.211,-6769.77], [1240.914,-6771.392]],
      [[1244.084,-6770.818], [1245.382,-6769.196], [1243.729,-6767.874], [1242.431,-6769.495]],
      [[1245.584,-6768.944], [1246.881,-6767.323], [1245.228,-6766], [1243.931,-6767.622]],
      [[1247.075,-6767.081], [1248.373,-6765.459], [1246.72,-6764.136], [1245.422,-6765.758]],
    ],
    shrubs: [
      [1225.58,6797.542,3.58,4.06], [1226.858,6795.388,3.58,3.84], [1228.593,6793.2,3.58,4.231],
      [1230.095,6791.021,3.58,4.457], [1231.876,6789.133,3.58,4.49], [1233.452,6787.084,3.58,4.498],
      [1235.058,6785.019,3.58,4.486], [1236.624,6782.957,3.58,4.584], [1238.307,6780.933,3.58,4.56],
      [1240.053,6778.961,3.58,4.367], [1241.59,6776.625,3.58,4.341],
    ],
  }],
  // 529 Franklin faces the garden. The narrow passage back to the
  // sidewalk runs beside the separate street house at 533. Stand
  // toward the steps so the trailing camera clears the wall at 5136.
  [5153, {
    onCourt: streets => streets.walks?.[3631]?.[0]?.slice(18, 22).join() === "277,-35924,2422,-36889",
    view: [217.854, -3585.138, 203.888, -3585.126, 174.964, -3680.357],
    pavers: [],
  }],
  // The street photographs at 12 Perry show running brick up to the
  // steps and under the oriel. Leave a bed at the three-sash bay.
  // Estimate the far edge at the turn, short of the other building.
  [4355, {
    onCourt: streets => streets.drives?.[7312]?.[0]?.join() ===
      "14218,-58235,14205,-58224,14145,-58299,14159,-58310,14152,-58318,14139,-58308,14084,-58376,14097,-58387,14035,-58464,13990,-58479,13974,-58503,13975,-58533,13984,-58559,13999,-58577,14008,-58610,14015,-58643,14012,-58671,13826,-58908,13757,-58852,13886,-58692,13668,-58515,13806,-58331,13866,-58375,13923,-58306,13940,-58315,13963,-58316,14230,-57995,14334,-58080",
    axis: [-.6239, -.781505],
    pavers: [
      [[1438.325,-5811.974], [1432.457,-5819.324], [1429.918,-5822.248], [1426.37,-5819.415],
        [1422.601,-5824.136], [1424.672,-5825.79], [1418.758,-5833.198], [1416.663,-5831.526],
        [1415.996,-5832.363], [1413.557,-5830.416], [1412.905,-5830.496], [1407.751,-5836.952],
        [1407.861,-5837.935], [1410.089,-5839.713], [1407.15,-5843.394], [1407.768,-5843.887],
        [1404.973,-5847.388], [1405.896,-5848.139], [1403.039,-5851.718], [1404.828,-5853.147],
        [1402.82,-5855.663], [1398.62,-5852.381], [1397.272,-5845.988], [1396.3,-5831.6],
        [1423,-5799.5], [1433.4,-5808]],
    ],
    shrubs: [[1413.446,5831.299,1.29,.87], [1412.702,5832.289,1.35,1.14],
      [1411.855,5833.285,1.27,1.14], [1411.185,5834.028,1.3,1.34],
      [1410.42,5835.108,1.5,1.28], [1409.611,5836.209,1.44,1.01], [1408.803,5837.273,1.27,.79]],
  }],
  // At 508–510 Franklin the drive goes around both covers. Continue
  // the brick to the red door. Stay inside the gap at the surveyed
  // drive edge. The low planting below the sash is estimated from G-3.2.
  [5062, {
    onCourt: streets => streets.drives?.[1059]?.[0]?.join() ===
      "3002,-37738,2989,-37732,2940,-37843,2969,-37856,2922,-37965,2923,-38006,2828,-37976,2811,-37963,2948,-37647,2940,-37643,2972,-37573,3057,-37609",
    axis: [-.40218, -.91556],
    pavers: [
      [[304.375,-3769.074], [297.088,-3785.663], [294.689,-3784.609], [294,-3784.3],
        [298.9,-3773.2], [300.2,-3773.8], [302.556,-3768.274]],
    ],
    shrubs: [[305.559,3764.539,1.05,.89], [304.627,3766.554,.94,.72], [304.291,3767.313,1.1,1.05]],
  }],
  // 37-R is behind the street house. The City drive polygon follows
  // the flight and wraps around the small landing at the door.
  [936, {
    onCourt: streets => streets.drives?.[7253]?.[0]?.join() ===
      "59806,-16647,59810,-16622,59871,-16632,59857,-16685,59790,-17088,59813,-17118,59674,-17098,59735,-16739,59772,-16572,59787,-16575,59776,-16642",
    view: [5974.241, -1676.588, 5980.591, -1659.468, 5965.393, -1727.932],
  }],
  // 25 Jay stands behind two street façades. The 2023 and 2026
  // flights show the narrow court, three upright shrubs and a strip
  // beside the steps. Estimate the edges in shade. The 2021 heights
  // put the tallest crown between the other two.
  [4815, {
    onCourt: streets =>
      streets.drives?.[7367]?.[0]?.join() ===
        "5558,-46249,5502,-46256,5501,-46248,5373,-46265,5356,-46160,5547,-46136" &&
      streets.perimeters?.fences?.[14972]?.join() === "14973,FENCE,0,4951,-46322,4914,-46042,4894,-45913",
    view: [487.450, -4616.317, 482.201, -4614.206, 574.747, -4616.064, { x: 488.875, y: -4624.649 }],
    axis: [.114339, -.993442],
    pavers: [
      [[485.946,-4613.887], [482.282,-4614.309], [485.042,-4636.475], [489.055,-4636.048],
        [488.339,-4625.758], [494.077,-4625.026], [493.760,-4622.647], [488.794,-4623.259],
        [487.617,-4615.798], [486.220,-4615.953]],
    ],
    shrubs: [[490.326,4612.714,3.97,10.03,"upright"], [491.157,4620.558,4.43,19.54,"upright"],
      [492.145,4627.791,4.14,13.32,"upright"]],
  }],
  // 22 Decatur hides the rear house. Look down the mapped parking court
  // and continue the concrete strip to the stair under the curved hood.
  [216, {
    onCourt: streets => streets.parking?.[143]?.[0]?.join() ===
      "17350,-62395,17249,-62314,17282,-62273,17293,-62280,17361,-62191,17353,-62185,17384,-62146,17038,-61862,17116,-61766,17191,-61824,17219,-61793,17364,-61906,17706,-61479,17946,-61669",
    view: [1752.741, -6183.583, 1724.166, -6210.751, 1788.566, -6135.873],
    axis: [-.62693, -.77907],
    pavers: [],
    patio: [[1727.855,-6201.397], [1725.084,-6204.841], [1735.294,-6213.018],
      [1736.61,-6211.382], [1729.374,-6205.559], [1730.81,-6203.775]],
    // Across the back, the gravel curves around the bed below the rail.
    // Read both garden views against the deck corners. Estimate the
    // hidden edge by the table and taper the end towards the gate.
    gravel: {
      frame: { X: 1719.458, Y: -6216.012, u: .77908, v: -.62692 },
      stations: [[-16.63,19.19,27.4], [-12.04,19.42,28.31], [-11.54,22.13,28.46],
        [-7.12,23.07,28.52], [-1.34,20.28,25.71], [2.84,17.41,22.12],
        [5.62,13.45,18.65], [10.74,12.72,16.08], [13.79,10.83,15.01], [15.77,9.96,14.21]],
      tint: 0xd1bda4,
    },
    shrubs: [[1700.935,6228.035,3.07,6.62], [1698.889,6225.901,2.03,.81],
      [1703.794,6229.848,1.84,.94], [1707.996,6230.059,2.33,4.94],
      [1710.475,6230.283,1.62,1.26], [1708.436,6237.062,2.56,1.74],
      [1703.52,6237.701,3.28,1.91], [1700.063,6236.781,3.21,2.24]],
  }],
  // The red doors share a stair rail. Draw only the walk from 18 to the
  // existing opening between the two chain-link runs. Estimate the bend
  // behind the car in the photo. Keep the street approach.
  [18071, {
    onCourt: streets => {
      const fences = streets.perimeters?.fences;
      const walk = streets.walks?.[1146]?.[0];
      return walk?.slice(-2).join() === "-33814,48389" && walk.slice(0, 2).join() === "-34825,47129" &&
        fences?.find(([id]) => id === 11226)?.[3]?.join() === "-34759,47201,-34548,47468" &&
        fences.find(([id]) => id === 11227)?.[3]?.join() === "-34609,46654,-34977,46926,-34786,47167";
    },
    axis: [.79143, -.61126],
    pavers: [],
    patio: [[-3462.104,4716.234], [-3465.941,4711.266], [-3467.896,4712.776],
      [-3477.855,4716.551], [-3478.824,4717.512], [-3476.816,4720.083],
      [-3475.75,4719.424], [-3464.193,4717.848]],
  }],
  // From Brookline the center of the view lands on 707-1. Stand in
  // the shared drive off Glenn. The dark pavement in the 2023 and 2026
  // flights runs beside the lower roof and turns past the stair. Keep
  // it clear of the opposite stoop. Estimate the outer edge in shade.
  [3918, {
    onCourt: streets => streets.parking?.[99]?.[0]?.join() ===
      "17927,-67339,17940,-67322,18004,-67373,17817,-67616,17632,-67473,17651,-67448,17625,-67428,17616,-67439,17515,-67361,17503,-67376,17377,-67277,17414,-67230,17671,-67417,17767,-67271,17532,-67079,17575,-67024,17602,-67042,17604,-67060,17850,-67251,17836,-67269",
    view: [1777.2, -6747.499, 1781.442, -6770.91, 1791.8, -6735.4],
    axis: [.79779, -.60294],
    asphalt: true,
    pavers: [
      [[1808.852,-6773.397], [1805.583,-6776.746], [1803.595,-6777.588], [1789.809,-6767.219],
        [1783.688,-6762.681], [1779.88,-6767.587], [1771.264,-6778.937], [1762.035,-6771.711],
        [1774.322,-6755.897], [1781.7,-6761.6], [1786.143,-6755.826]],
    ],
  }],
  // The street gable at 55 hides 59. Keep the view inside the shared
  // drive. The short pavement at the foot of the side stair continues
  // from its surveyed edge to the curb in the court photo.
  [18049, {
    onCourt: streets => streets.drives?.[8311]?.[0]?.join() ===
      "-56524,62471,-56498,62472,-56494,62380,-56633,62372,-56633,62186,-56838,62180,-56840,62323,-56854,62323,-56854,62364,-57250,62357,-57253,62455,-56894,62454,-56874,62463,-56864,62479,-56874,62833,-56527,62840",
    view: [-5679.497, 6244.945, -5645.825, 6257.782, -5740.341, 6238.213],
    axis: [.99966, .02631],
    asphalt: true,
    pavers: [
      [[-5652.475,6256.30], [-5649.284,6256.38], [-5649.338,6258.52],
        [-5651.465,6258.46], [-5652.495,6260.00]],
    ],
  }],
  // Red walks in the two court and street photos and the 2026 flight.
  // Estimate the short portions under the overhangs and shrubs.
  [18066, {
    onCourt: streets => streets.walks?.[1544]?.[0]?.join() ===
      "-36653,45454,-35476,46928,-34803,47787,-34682,47940,-34600,47940,-36593,45410,-36608,45410,-36602,45418,-36627,45436,-36646,45410,-36687,45410",
    view: [-3541.326, 4698.418, -3567.363, 4704.587, -3526.858, 4688.78],
    axis: [-.79550, .60595],
    pavers: [[[-3560.86,4712.744], [-3563.439,4709.359], [-3557.727,4705.008],
      [-3545.312,4695.72], [-3543.029,4698.634], [-3553.884,4707.43]]],
    shrubs: [[-3562.05,-4700.653,6.87,3.64], [-3565.754,-4696.434,5.97,4.38], [-3555.195,-4700.379,3.16,3.99]],
  }],
  [18067, {
    onCourt: onCogswellCourt,
    // Look toward the right upper sash, clear of the branches over the walk.
    view: [-3605.028, 4748.479, -3631.18, 4760.83, ...cogswellExit],
    axis: [-.77773, .62860],
    pavers: [[[-3627.128,4763.358], [-3629.511,4760.409], [-3620.829,4753.799],
      [-3618.517,4753.773], [-3616.8,4755.9], [-3614.784,4758.395], [-3617.983,4758.366], [-3620.409,4758.084]]],
    shrubs: [[-3627.426,-4753.463,5.87,6.21], [-3629.593,-4749.192,6.08,6.45], [-3632.877,-4745.574,5.28,5.94]],
  }],
  [18068, {
    onCourt: onCogswellCourt,
    view: [-3589.77, 4754.056, -3618.724, 4770.221, ...cogswellExit],
    axis: [-.78242, .62275],
    pavers: [[[-3611.885,4778.148], [-3614.621,4774.711], [-3609.629,4770.861],
      [-3606.603,4768.581], [-3603.903,4771.937], [-3606.644,4773.991]]],
    shrubs: [[-3614.379,-4763.589,5.3,6.67], [-3617.76,-4761.299,5.3,6.66]],
  }],
  // 13 Jay faces the back of 15. The 2023 photo looks along drive 676.
  // Carry its west edge to the court in the 2021, 2023 and 2026 flights.
  // The south edge under the shrubs is an estimate.
  [4675, {
    onCourt: streets => streets.drives?.[676]?.[0]?.join() ===
      "5546,-49652,5947,-49605,5960,-49711,5456,-49774,5436,-49614,5540,-49601",
    view: [547.843, -4970.238, 513.727, -4967.549, 604.472, -4963.711],
    axis: [.99195, .12670],
    asphalt: true,
    pavers: [
      [[545.6,-4977.4], [543.6,-4961.4], [533.688,-4962.620], [530.775,-4939.453],
        [526.859,-4936.183], [513.075,-4937.066], [517.764,-4974.131], [523.179,-4972.884],
        [530.095,-4970.993], [534.393,-4973.065], [542.231,-4977.609]],
    ],
  }],
  [18098, bellisApproach(-5673.95, 4184.8, -5672.9, 4165.6, [
    [-5683.7,4174.2], [-5679.1,4174.2], [-5678.8,4172.9], [-5673.6,4172.9],
    [-5673.1,4176.8], [-5669.2,4179.3], [-5663.4,4176.7], [-5659.97,4176.55],
    [-5659.7,4182.8], [-5663.5,4183.0], [-5676.3,4190.5], [-5680.6,4195.6], [-5683.7,4195.6],
  ])],
  [18097, bellisApproach(-5700.15, 4193.42, -5694.6, 4166.4, [
    [-5704.5,4175.8], [-5700.6,4175.8], [-5700.6,4174.2], [-5683.7,4174.2],
    [-5683.7,4188.9], [-5684.9,4188.9], [-5684.9,4185.9], [-5687.9,4185.9],
    [-5687.9,4188.9], [-5703.4,4188.9], [-5704.5,4187.4],
  ], [
    [-5703.4,4188.9], [-5683.7,4188.9], [-5683.7,4195.6], [-5696.6,4199.3],
    [-5704.5,4197.0], [-5704.5,4192.6], [-5703.4,4191.1],
  ])],
  [18096, bellisApproach(-5708.8, 4193.6, -5715.8, 4168.3, [
    [-5725.1,4183.9], [-5720.5,4180.4], [-5719.3,4176.2], [-5713.8,4176.2],
    [-5713.8,4175.8], [-5704.5,4175.8], [-5704.5,4187.4], [-5707.6,4187.1],
    [-5709.3,4188.9], [-5709.1,4191.5], [-5707.2,4192.8], [-5704.5,4192.6],
    [-5704.5,4197.0], [-5712.5,4197.8], [-5725.1,4200.2], [-5725.1,4194.5],
    [-5723,4194.5], [-5723,4191.3], [-5725.1,4191.3],
  ])],
  [18095, bellisApproach(-5734.8, 4188.6, -5730.7, 4170.6, [
    [-5739.7,4188.0], [-5734.2,4184.3], [-5733.5,4178.1], [-5727.5,4178.1],
    [-5726.9,4183.9], [-5725.1,4183.9], [-5725.1,4191.3], [-5726.2,4191.3],
    [-5726.2,4194.5], [-5725.1,4194.5], [-5725.1,4200.2], [-5735.0,4199.1],
  ])],
  [18078, { onCourt: onPembertonCourt, view: [-5463.49, 4673.55, -5484.20, 4642.29, -5458.72, 4759.27],
    axis: [-.20207, -.97937], pavers: [
    [[-5510.151,4639.004], [-5496.773,4636.244], [-5497.612,4632.179], [-5510.990,4634.940]],
    [[-5484.131,4645.408], [-5480.380,4644.634], [-5481.166,4640.824], [-5484.917,4641.598]],
  ] }],
  [18079, { onCourt: onPembertonCourt, view: [-5461.24, 4684.32, -5479.03, 4676.18, -5462.08, 4760.00],
    axis: [-.20049, -.97970], pavers: [
    [[-5493.176,4678.887], [-5477.501,4675.679], [-5475.702,4675.239], [-5474.912,4673.965],
      [-5473.932,4673.764], [-5471.809,4684.139], [-5491.285,4688.125]],
  ] }],
  // Opposite the west gables the mapped brick stops at the overhang.
  // Carry it to the inset walls. The City obliques show shorter red
  // aprons at the garden steps. Estimate their edges in shade and
  // the widths of the four clumps under the court windows.
  [18081, { onCourt: onEastCourt, view: [-5458.834, 4693.694, -5451.847, 4672.721, -5464.86, 4760.62],
    axis: [-.21331, -.97698], pavers: [
      [[-5458.600,4678.900], [-5459.626,4674.317], [-5442.391,4670.554], [-5441.346,4675.342]],
      [[-5459.626,4674.317], [-5464.600,4652.100], [-5462.901,4651.746], [-5458.117,4673.988]],
      [[-5443.786,4654.789], [-5445.041,4649.044], [-5442.041,4648.390], [-5440.787,4654.134]],
    ], shrubs: [[-5461.804,-4663.073,2.24,2.85], [-5463.369,-4655.482,2.4,4.31]] }],
  // Turn at the north gable on the way out to clear the garages.
  [18080, { onCourt: onEastCourt,
    view: [-5473.931, 4662.102, -5465.944, 4640.983, -5464.86, 4760.62, { x: -5458.834, y: 4693.694 }],
    axis: [-.20773, -.97819], pavers: [
      [[-5464.600,4652.100], [-5465.600,4652.200], [-5469.700,4632.200], [-5467.302,4631.708], [-5462.901,4651.746]],
      [[-5451.636,4626.903], [-5452.509,4622.795], [-5446.014,4621.416], [-5445.141,4625.524]],
      [[-5439.466,4645.991], [-5442.104,4633.568], [-5437.272,4632.542], [-5434.633,4644.965]],
    ], shrubs: [[-5466.108,-4646.947,3.23,4.7], [-5466.756,-4641.155,2.47,3.2]] }],
  [18100, { landingEdge: [-26721, 40901, -26288, 41358],
    landing: [[-2646.461,4117.182], [-2648.710,4114.809], [-2651.872,4117.845], [-2649.607,4120.204]] }],
  [18102, { landingEdge: lane,
    landing: [[-2670.757,4083.705], [-2675.472,4078.557], [-2683.721,4086.417], [-2678.906,4091.470]] }],
  [18101, { landingEdge: lane,
    landing: [[-2690.522,4062.128], [-2694.022,4058.307], [-2701.279,4065.187], [-2697.715,4068.946]] }],
  // 33 Jay. The listing's photos 38 and 39 distinguish the pale rear
  // slabs from the brick drive. Follow drive 796, closing the grass gap
  // up to the two doors. Estimate the patio edge in the 2023 aerial.
  [4844, {
    onCourt: onJayDrive,
    axis: [.99244, .12274],
    pavers: [
      [[547.7,-4555.5], [544.3,-4555.6], [519.9,-4560.1], [519.2,-4553.5], [503.2,-4555.5],
        [501.8,-4539.7], [509.163,-4538.071], [537.15,-4534.61], [541.1,-4536], [545.3,-4538.2]],
    ],
    patio: [[506.409,-4515.234], [488.496,-4517.449], [490.977,-4537.516], [508.891,-4535.301]],
  }],
  // 204 Prospect. Photo-0 shows paving below the tilework and into
  // the recessed entry. Follow the surveyed parking and sidewalk edges
  // to the return of the fence. Estimate the short corners at the walls.
  [5748, {
    onCourt: streets =>
      streets.parking?.[448]?.[0]?.slice(74, 78).join() === "32297,-27573,32148,-27497" &&
      streets.walks?.[2264]?.[0]?.slice(76, 80).join() === "32148,-27497,31515,-28704" &&
      streets.perimeters?.fences?.[953]?.join() === "954,FENCE,0,31919,-27953,32071,-27656,32198,-27725",
    asphalt: true,
    axis: [.888831, -.458235],
    pavers: [
      [[3229.7,-2757.3], [3214.8,-2749.7], [3206.603,-2765.33], [3219.8,-2772.5],
        [3224.403,-2774.177], [3227.574,-2768.026], [3225.485,-2766.95], [3230.301,-2757.608]],
    ],
  }],
  ...photoPaths,
]);

function approachFor(b) {
  const row = b[4], study = approaches.get(row);
  if (!study || !current || b[2] !== "BLDG") return;
  const [, version] = stairGrades.find(([n]) => n === row);
  if (entryFor(b)?.file === row + ".bin?v=" + version) return study;
}

// On these narrow frontages the lot centre is behind foliage or faces
// the next entrance. Tie each sight line to its model and street feature.
const frontageViews = new Map([
  // 28 Willow. Aim above the sidewalk crowd between the two street trees.
  ["6003.bin?v=ced1dc24d962", [[5182.352, -2620.674, 5161.25, -2597.72, 15.25],
    streets => streets.walks?.[2340]?.[0]?.slice(52, 56).join() === "51672,-26159,51743,-26186"]],
  // 16 Fifth. Face the dark entry beside the two low windows.
  ["6804.bin?v=57685b788f5b", [[7871.452, -1995.847, 7897.323, -2001.801, 9],
    streets => streets.walks?.[5570]?.[0]?.slice(150, 154).join() === "78859,-20105,78899,-19874"]],
  // 9 Hamlin. Look toward the gable from Hamlin, clear of 107 Webster.
  ["5352.bin?v=2f1e066f9001", [[5225.537, -3119.312, 5200.697, -3102.212, 10.25],
    streets => streets.walks?.[410]?.[0]?.slice(72, 76).join() === "52183,-30945,51952,-31775"]],
  // River. Look between the polygonal bays toward the four front doors.
  ["4566.bin?v=3ffd727c70a6", [[717.028, -5217.136, 731.356, -5243.488, 12.5],
    streets => streets.walks?.[181]?.[0]?.slice(12, 16).join() === "7351,-52350,7145,-52451"]],
  // 6–8 Gilmore. Face the red entry beside the low glass blocks.
  ["4672.bin?v=f76f97d3ea37", [[160.219, -4950.42, 184.494, -4945.478, 12.1],
    streets => streets.walks?.[2647]?.[0]?.slice(114, 118).join() === "1779,-49906,1647,-48663"]],
  // 234–236 Western. Look up the stair at the carved pair.
  ["4699.bin?v=e6f7c144994e", [[229.341, -4831.474, 236.814, -4871.607, 17],
    streets => streets.walks?.[2647]?.[0]?.slice(116, 120).join() === "1647,-48663,2843,-48515"]],
  // 228–230 Western. Keep both bays in view.
  ["4705.bin?v=3c87d6079abf", [[265.61, -4827.08, 266.506, -4870.565, 11.8],
    streets => streets.walks?.[2647]?.[0]?.slice(120, 124).join() === "2834,-48489,2809,-48474"]],
  // Willow. Look past the curbside tree to the entry on the left of the porch.
  ["6097.bin?v=a383dbd8b995", [[5206.983, -2561.672, 5179.06, -2546.047, 15.5],
    streets => streets.walks?.[2340]?.[0]?.slice(30, 34).join() === "52006,-25417,51883,-25707"]],
  // Marcella. Keep the arched entrance in view beside the curved bay.
  ["6328.bin?v=ecaf0adeb39d", [[6202.233, -2413.522, 6201.774, -2385.133, 14.8],
    streets => streets.walks?.[2366]?.[0]?.slice(76, 80).join() === "62137,-24105,62117,-24087"]],
  // 1 Harding. Face the dark door around the corner from Cambridge Street.
  ["6898.bin?v=53c440ea0cbb", [[5784.99, -1966.049, 5765.797, -1944.356, 11.4],
    streets => streets.walks?.[2152]?.[0]?.slice(86, 90).join() === "57739,-19515,57718,-19659"]],
  // Look along River Street past the parked truck and under the leaves in first person.
  ["4642.bin?v=4edf55c50015", [[976.987, -5097.112, 996.3, -5050.09, 17, 10],
    streets => streets.trees?.[4089]?.join() === "10177,-50584,11.7"]],
  // The view from the parcel centre puts the walker behind the
  // street pole. Frame all three doors from the Windsor Street line.
  ["5555.bin?v=9a624fbb3fcb", [[4774.163, -2949.628, 4741.387, -2939.503, 11.1],
    streets => streets.walks?.[460]?.[0]?.slice(26, 30).join() === "47436,-29677,47547,-29271"]],
  // The two street ends of 94-38. Look at 15-1 and 15-2 from
  // Valentine, and 16 and 18 from the far side of Decatur.
  ["4105.bin?v=" + valentine[0][1], [[1667.762, -6410.896, 1679.289, -6364.203, 16.3],
    streets => streets.walks?.[2896]?.[0]?.slice(0, 4).join() === "15628,-63023,16238,-63510"]],
  ["4150.bin?v=" + decaturPair[1], [[1844.190, -6180.144, 1845.762, -6231.404, 16.5],
    streets => streets.walks?.[2897]?.[0]?.slice(0, 4).join() === "16183,-60246,16208,-60231"]],
  // 510 Putnam. The trailing camera looks down to keep the walker in
  // frame. In first person, aim lower to see the entrance below the leaves.
  ["3767.bin?v=00fa908f1ecc", [[821.4, -7280.383, 822.6, -7228, 17.2, 10],
    streets => streets.walks?.[51]?.[0]?.slice(22, 26).join() === "8044,-72430,8784,-73001"]],
  // 184–186 Otis. The steps below the hipped hood land on walk 3307.
  ["6137.bin?v=4043869550a3", [[6831.796, -2439.658, 6830.475, -2469.774, 9.1],
    streets => streets.walks?.[3307]?.[0]?.slice(86, 90).join() === "68151,-24506,69413,-24716"]],
  // Both doors under the common hood at 10–12 Pleasant meet walk 254.
  ["4863.bin?v=a83d967080b4", [[1610.765, -4431.03, 1624.527, -4462.656, 12.5],
    streets => streets.walks?.[254]?.[0]?.slice(180, 184).join() === "16199,-44360,16197,-44311"]],
  // 10 Gilmore. Look under the tree towards the recessed porch.
  ["4659.bin?v=d86dba5d61ba", [[164.568, -4988.319, 194.285, -4985.056, 12],
    streets => streets.walks?.[2647]?.[0]?.slice(102, 106).join() === "1849,-49833,1869,-49953"]],
  // Look past the street trees on Pleasant and William, and across
  // the sidewalks toward the River and Auburn entrances.
  ["4544.bin?v=bd0db133ed4d", [[793.018, -5373.688, 776.015, -5354.374, 12],
    streets => streets.trees?.[7156]?.join() === "7878,-53582,7.3"]],
  ["4617.bin?v=5755d34c8c50", [[854.26, -5153.891, 830.793, -5125.941, 15],
    streets => streets.walks?.[212]?.[0]?.slice(52, 56).join() === "8599,-51335,6829,-52145"]],
  ["4657.bin?v=cdb52ab65c10", [[1576.967, -4967.76, 1550.273, -4983.106, 14],
    streets => streets.walks?.[205]?.[0]?.slice(82, 86).join() === "14828,-49095,16561,-50490"]],
  ["4661.bin?v=b5e25244528e", [[1331.915, -5040.218, 1339.103, -5010.482, 12.5],
    streets => streets.trees?.[4136]?.join() === "13181,-50103,12.8"]],
  ["4737.bin?v=a55e89157f38", [[1285.21, -4807.103, 1307.872, -4816.568, 15],
    streets => streets.trees?.[12186]?.join() === "13099,-48020,5.3"]],
  // Look across Putnam towards the blue porch, past the street tree.
  ["3658.bin?v=c3e85611c03e", [[1047.964, -7453.414, 1020.469, -7474.347, 11.8],
    streets => streets.trees?.[1209]?.join() === "10262,-74560,23.1"]],
  // Centre the paired bays at 46 Prince. Approach 22 from the side of
  // the street tree to avoid facing the neighbouring door at 4219.
  ["4130.bin?v=80f6d63a2be9", [[379.287, -6252.183, 359.649, -6272.998, 15],
    streets => streets.trees?.[19467]?.join() === "4059,-62470,3"]],
  ["4188.bin?v=b127edc63d2c", [[1062.742, -6101.474, 1054.234, -6137.544, 16],
    streets => streets.trees?.[797]?.join() === "10775,-61331,23"]],
  ["3839.bin?v=6ee674e3293e", [[1517.94, -6977.738, 1535.64, -6996.406, 11.4],
    streets => streets.trees?.[11983]?.join() === "15174,-69993,7.6"]],
  ["6107.bin?v=73a73b321911", [[4470.944, -2474.711, 4495.582, -2494.016, 11],
    streets => streets.trees?.[30]?.join() === "44507,-24777,9.7"]],
  // 292 Prospect. The lot view points at 6753. Face the three-sided
  // bay above the straight run of the picket fence.
  ["6779.bin?v=7a294beacd8c", [[3569.559, -2012.642, 3599.192, -2028.049, 15],
    streets => streets.perimeters?.fences?.find(([id]) => id === 695)?.[3]?.join() ===
      "35989,-20119,35836,-20406,35855,-20415"]],
  ["5215.bin?v=f4c3c33c7afb", [[88.769, -3388.164, 78.7, -3416.6, 12],
    streets => streets.trees?.[6927]?.join() === "970,-34076,34.1"]],
  ["5619.bin?v=c3128524288d", [[8330.163, -2945.355, 8317.389, -2905.109, 13],
    streets => streets.trees?.[1489]?.join() === "83114,-29240,16.1"]],
  ["5665.bin?v=493110e7f935", [[7445.348, -2797.711, 7453.32, -2827.392, 15],
    streets => streets.trees?.[1420]?.join() === "74587,-28172,12.3"]],
  ["6183.bin?v=7b8a3c6e24d1", [[3693.061, -2478.196, 3663.283, -2453.171, 12],
    streets => streets.trees?.[9001]?.join() === "36861,-24563,19"]],
  ["6764.bin?v=aa8e2824eada", [[3213.327, -2053.974, 3182.346, -2051.831, 16],
    streets => streets.walks?.[5672]?.[0]?.slice(0, 4).join() === "31797,-20946,31675,-21171"]],
  ["6873.bin?v=1a92df3adb19", [[7880.594, -1944.011, 7906.049, -1950.57, 12],
    streets => streets.trees?.[816]?.join() === "78979,-19562,7.7"]],
  // Look between the two crowns to see the red door and the fan above it.
  ["4413.bin?v=948740ad9f69", [[777.11, -5665.821, 770.83, -5697.473, 16.1],
    streets => streets.trees?.[4618]?.join() === "7831,-56912,11"]],
  // From Lincoln Lane, aim over the walker to keep the low brick wall
  // centered. In first person, look below the short hip.
  ["1653.bin?v=31414c9fc6ca", [[-7001.414, 425.059, -7020.741, 462.412, 14.35, 7.65],
    streets => streets.walks?.[798]?.[0]?.slice(0, 6).join() === "-69975,4141,-71329,4353,-71433,4375"]],
]);

// Direct links only. Centre an entrance or bay from the mapped street
// when the lot points at the next house or a tree hides the doorway.
export function houseStreetView(b, streets) {
  if (current && b[2] === "BLDG") {
    const view = frontageViews.get(entryFor(b)?.file);
    if (view?.[1](streets)) return view[0];
    const approach = approachFor(b);
    if (approach?.street && approach.onCourt(streets)) return approach.street;
  }
  // The lot approach for 82–84 Willow points into the next bay at 6614.
  if (b[4] === 6578 && approachFor(b)?.onCourt(streets))
    return [5359.887, -2194.661, 5330, -2179, 16];
  // Look past the tree pit at the two doors under the Windsor canopy.
  if (b[4] === 6395 && approachFor(b)?.onCourt(streets))
    return [4951.023, -2308.283, 4985, -2306, 14];
  // Face the pair of stair flights on Harvard and the brick walk on
  // Trowbridge through the gaps between the trees.
  if (b[4] === 5907 && approachFor(b)?.onCourt(streets))
    return [691.185, -2619.509, 689, -2670, 17];
  if (b[4] === 6086 && approachFor(b)?.onCourt(streets))
    return [-56.845, -2512.921, -9, -2525, 16];
  // On narrow Murdock, stay opposite the projecting bay, clear of
  // the tree over the entrance. On Elm, look down the garage side.
  if (current && b[4] === 6271 && b[2] === "BLDG" && entryFor(b)?.file === "6271.bin?v=f25527645b1b" &&
      streets.drives?.[1854]?.[0]?.slice(-6).join() === "35921,-23707,35870,-23674,35913,-23590")
    return [3570.733, -2378.454, 3595, -2380, 13];
  if (current && b[4] === 5642 && b[2] === "BLDG" && entryFor(b)?.file === "5642.bin?v=5b6264ad53e0" &&
      streets.perimeters?.fences?.[431]?.join() === "432,FENCE,0,40026,-28889,40181,-28515,39509,-28269,39247,-28169")
    return [4012.655, -2918.425, 3985.6, -2879.4, 15];
  // Look across Lee toward the steps, clear of the angled driveway.
  if (b[4] === 5191 && approachFor(b)?.onCourt(streets))
    return [1275.390, -3558.568, 1226, -3515, 17];
  // Both doors at 155–157 Spring are on Seventh, behind the low fence.
  if (b[4] === 5565 && approachFor(b)?.onCourt(streets) &&
      streets.perimeters?.fences?.[534]?.join() === "535,FENCE,0,70659,-29444,70749,-28939")
    return [7042.644, -2955.778, 7084.644, -2925.778, 17];
  // On Tremont the lot approach faces number 4. Stand across
  // the street from the bay and mansard at number 6.
  if (current && b[4] === 5303 && b[2] === "BLDG" && entryFor(b)?.file === "5303.bin?v=4bca6488af6b" &&
      streets.perimeters?.fences?.[1171]?.join() === "1172,FENCE,0,33618,-31653,34110,-30721,34516,-30934,34591,-30785")
    return [3348.734, -3146.664, 3377, -3162, 18];
  // From the lot centre a click on the paired stairs selects 20.
  // Look past the street tree at 18's half of the landing from Cogswell.
  if (b[4] === 18071 && approachFor(b)?.onCourt(streets) && streets.trees?.[2426]?.join() === "-34764,47270,24")
    return [-3512.138, 4707.639, -3456.883, 4712.660, 20];
  if (current && b[4] === 5538 && b[2] === "BLDG" && entryFor(b)?.file === "5538.bin?v=f6a1c22f235f" &&
      streets.trees?.[20699]?.join() === "30519,-29655,2.2")
    return [3078, -2958, 3026, -2962, 20];
}

// At 17 Cogswell the estimated trunk falls on the photographed brick
// walk. The 30 low vegetation returns in the bed beside it have a median
// position of (-3609.90, 4767.45) and top out at 6.69 ft above the datum.
// Seat the supplemental plant there before indexing trunks and branches.
// Keep the source canopy and all surveyed street trees intact.
export function fitCogswellBed(inventory, shapes, yards, streets, buildings) {
  const i = 46725, point = streets.trees?.[i], record = inventory?.records?.[i];
  const source = record?.[6];
  if (!source?.yard || !inventory.sha256 || shapes?.sha256 !== inventory.sha256 ||
      yards?.sha256 !== "2d68e102b99acd794d4cb5a285e85762b402e0dcb2945a878fc9001f4a3b3123" ||
      point?.[0] !== -36082 || point[1] !== 47708 || point[2] !== 3.6 ||
      point.length !== 3 || !point.every((v, k) => v === record[k]) || record[5] !== -1 - i ||
      shapes.rows?.[i] !== source.row || shapes.near?.[i] ||
      source.row?.join() !== "36,16,4,4,15,10,9,10,13,12,9,20,18,17,16,15,13") return;
  const house = buildings.find(b => b[4] === 18068);
  if (!house || !approachFor(house)?.onCourt(streets)) return;
  const x = -36099, y = 47674;
  streets.trees[i] = [x, y, point[2]];
  inventory.records[i] = [x, y, ...record.slice(2)];
  shapes.rows[i] = [36,7,1,4,4,4,4,5,5,4,4,20,19,18,17,14,10];
}

// The parcel addresses face other buildings. These courts give a
// clear view of the rear house and a straight walk out to the road.
const rearViews = new Map([
  // 429 Franklin. The lot center faces 423 instead of the porch behind it.
  [5000, ["b6e75bccdd57", "drives", 7371,
    "8129,-39663,8149,-39634,8172,-39651,8194,-39620,8315,-39709,8218,-39869,8183,-39845,8136,-39913,8130,-39909,7870,-40289,7742,-40199,7777,-40090,7823,-39992,7971,-39706,7817,-39597,7936,-39425,7998,-39472,7991,-39481,8112,-39563,8090,-39594,8113,-39610,8094,-39638",
    [797.23, -3995.07, 816.579, -3957.634, 768.679, -4040.819]]],
  // 53 Eighth. Look past the pale house at the street, down the shared drive.
  [5658, ["0981bbdfc3b8", "drives", 1556,
    "68733,-28679,68281,-28602,68304,-28498,68473,-28528,68471,-28543,68748,-28591",
    [6841.361, -2858.039, 6825.516, -2847.718, 6893.39, -2866.341]]],
  // 377-A and 379-A Cardinal Medeiros. Face the raised canopy from the lane.
  [6073, ["0fd769ef3002", "drives", 1771,
    "60745,-25655,60850,-25395,61017,-25466,60916,-25709,61376,-25900,61380,-25891,61431,-25916,61382,-26036,60608,-25714,60610,-25706,59987,-25437,60144,-25088,60257,-25132,60143,-25412",
    [6055.333, -2565.777, 6047.078, -2552.59, 6163.145, -2606.713]]],
  // 339 Norfolk. Look between the street house and the yard hedge.
  [6966, ["d619e2fd9668", "drives", 7465,
    "41585,-19434,41394,-19346,41425,-19281,41617,-19361",
    [4144.002, -1932.343, 4108.458, -1910.264, 4178.536, -1947.022]]],
  // The two middle pairs on 94-38 share a through drive. Return west to
  // Valentine from the first, east to Decatur from the second.
  [valentine[1][0], [valentine[1][1], "drives", 349, valentineDrive,
    [1725.868, -6336.839, 1725.889, -6307.633, 1665.522, -6408.973]]],
  [valentine[2][0], [valentine[2][1], "drives", 349, valentineDrive,
    [1767.117, -6276.711, 1760.720, -6260.307, 1841.694, -6183.979]]],
  // The gable at 15-R Maple looks onto the parking court off Highland.
  [mapleRear[0], [mapleRear[1], "parking", 548,
    "17550,-20502,17360,-20821,17032,-21309,15763,-20588,15866,-20414,15930,-20429,16050,-20496,16026,-20537,16281,-20689,16275,-20700,16431,-20793,16437,-20782,16775,-20985,17098,-20455,16650,-20188,16626,-20229,16547,-20182,16572,-20141,16176,-19904,16262,-19757,16881,-20107",
    [1725.589, -2040.427, 1747.497, -2065.378, 1608.357, -1975.453]]],
  [farrell[0], [farrell[1], "drives", 1744,
    "25246,-25650,25220,-25638,25203,-25672,25239,-25688,25251,-25662,25344,-25712,25315,-25766,25803,-26028,25748,-26134,25261,-25877,25170,-26056,25151,-26046,25146,-26056,24993,-25978,25069,-25830,25047,-25819,25093,-25729,25064,-25714,25102,-25640,25125,-25495,25162,-25499,25291,-25561",
    [2525.973, -2583.048, 2500.011, -2575.663, 2592.203, -2615.396]]],
  [putnam[0], [putnam[1], "drives", 226,
    "5017,-69055,5049,-69009,5160,-69095,5186,-69061,5243,-69106,5027,-69403,4787,-69709,4673,-69870,4611,-69824,4973,-69301,4880,-69238,4959,-69122,4882,-69066,4936,-68995",
    [496.205, -6928.072, 512.873, -6897.336, 456.128, -6995.378]]],
  [ellery[0], [ellery[1], "parking", 431,
    "2465,-28652,2659,-28742,2650,-28760,2696,-28779,2662,-28841,2133,-28587,1837,-28417,1870,-28347,2338,-28583,2498,-28259,2622,-28317",
    [225.421, -2861.7, 251.437, -2861.026, 167.683, -2829.358]]],
]);

// Pemberton Street faces garages. On Sherman the nearer house hides
// the row. Each view gives the eye, target and a street point reachable
// from that court without cutting through another house.
export function houseCourt(b, streets) {
  // 31 Jay stands behind 33. Face it from their shared driveway.
  // This house has a packed shape but no measured stair or paving.
  if (current && b[4] === 4839 && b[0] === "578-35" && b[2] === "BLDG" && onJayDrive(streets))
    return [526, -4548, 480, -4553, 566, -4542];
  // The street house hides the Pearl entrance below the overhang.
  if (current && b[2] === "BLDG" && b[4] === pearl[0] && entryFor(b)?.file === "3811.bin?v=" + pearl[1] &&
      streets.drives?.[206]?.[0]?.join() === "8610,-70673,8607,-70693,8619,-70724,8815,-70881,8779,-70935,8575,-70778,8384,-71025,8313,-70970,8430,-70813,8419,-70804,8450,-70762,8436,-70751,8440,-70745,8301,-70641,8292,-70654,8196,-70578,8177,-70554,8179,-70497,8132,-70462,8209,-70365")
    return [852.427, -7068.188, 858.253, -7082.174, 802.355, -7035.953];
  const rear = rearViews.get(b[4]);
  if (rear && current && b[2] === "BLDG") {
    const [version, kind, id, path, view] = rear;
    if (entryFor(b)?.file === b[4] + ".bin?v=" + version && streets[kind]?.[id]?.[0]?.join() === path) return view;
  }
  const study = approachFor(b);
  if (study?.onCourt?.(streets)) return study.view;
}

export function measuredApproach(b, homes) {
  const row = b[4], study = approachFor(b);
  if (!study) return;
  if (homes.paving.add(b, null, null, study) === false) return;
  // The photograph only shows part of the bay through the shrubs. The
  // low returns put three clumps between it and the street tree.
  if (row === 18071) homes.shrubs.push(
    [-3465.353,-4725.671,4.82,7.04], [-3461.966,-4726.391,5.39,9.18], [-3459.126,-4728.645,4.73,8.64]);
  // A round shrub obscures most of the north basement sash at 59.
  if (row === 18049) homes.shrubs.push(
    [-5651.474,-6262.95,4.02,3.78], [-5651.382,-6260.231,1.24,1.06]);
  if (study.shrubs) homes.shrubs.push(...study.shrubs);
  // The small tree in the driveway photo hides the south bay. The
  // lower clusters follow the 2021 vegetation returns beside the drive.
  if (row === 4675) homes.shrubs.push(
    [523.49,4974.86,3.46,5.45], [527.42,4975.92,6.4,10.54], [531.8,4977.19,4.74,7.26]);
  // The 2026 aerial shows one round bed in the middle of the court.
  // The lower group lies between the two outer steps in the snow view.
  if (row === 18096) homes.shrubs.push([-5706.5,-4190.1,4.43,2.56]);
  if (row === 18095) homes.shrubs.push(
    [-5726.04,-4179.5,2.5,4.54], [-5723.76,-4180.8,2.93,4.85], [-5724.91,-4182.23,2.75,3.9]);
  if (row === 18079) homes.shrubs.push(
    [-5476.318,-4672.732,2.12,3.82], [-5477.405,-4670.862,1.24,1.1], [-5477.888,-4669.246,1.1,.88]);
  if (row === 18100) homes.shrubs.push(
    [-2651.79,-4115.40,1.76,1.35], [-2652.79,-4114.32,1.91,1.56], [-2653.89,-4113.17,1.81,1.37],
    [-2654.99,-4111.93,1.93,1.79], [-2655.98,-4111.01,1.77,1.61]);
}

export function houseSeats(byRow, active, terrain, site, seats) {
  for (const [row, version, grades, surface = 0, closeOnly = false] of stairGrades) {
    const b = byRow.get(row);
    if (!b || b[2] !== "BLDG" || seats?.has(b) || entryFor(b)?.file !== row + ".bin?v=" + version || !active(b, closeOnly)) continue;
    // A shared landing stays level. Split the small residual across the flights.
    const base = surface + grades.reduce((sum, [x, y, z]) => sum + terrain.elevationAt(x, y) - z, 0) / grades.length;
    const ordinary = site(b);
    const seat = { ...ordinary, base, bottom: Math.min(ordinary.bottom, base) };
    // The open lattice, sill and treads at 33 Jay start below the survey
    // origin. Only posts and risers at the low court need foundation fill.
    if (row === 4844) seat.skirtLimit = -1.04;
    // The diagonal lattice at 118 Amory is open down to the foot
    // rail. Only the supports and foundation reach below the pavers.
    if (row === 782) seat.skirtLimit = -.78;
    // The white basement frames at Seventh descend below the survey
    // origin. Extend only the footing and the two recessed stairs.
    if (row === 6736) seat.skirtLimit = -.71;
    // Keep the Windsor cellar casings and low greenhouse frames at
    // Madison free. Only their supporting walls extend to the ground.
    if (row === 5555) seat.skirtLimit = -.84;
    // Only extend the brick below River Street’s low cellar frames.
    if (row === 4566) seat.skirtLimit = -.18;
    // Exclude the casing of Gilmore’s low glass block from the footing.
    if (row === 4672) seat.skirtLimit = -.2;
    // Keep the lower window frame at 16 Fifth separate from the brick footing.
    if (row === 6804) seat.skirtLimit = -.32;
    // Keep the front basement sash on the rear house clear of the skirt.
    if (row === 6073) seat.skirtLimit = -.5;
    if (row === 1949) seat.skirtLimit = -.03;
    // The recessed bottom panels otherwise cast two gray foundation
    // strips down the door. Only the stone and wall reach the ground.
    if (cogswell.some(([n]) => n === row)) seat.skirtLimit = .14;
    (seats ??= new Map()).set(b, seat);
  }
  return seats;
}

// Limit the sprays towards these houses in half feet, starting east
// and turning north. Keep roots, heights and source rows intact.
function fitCourt(inventory, shape, homes, variant, apply) {
  if (!homes.every(([row, version]) => index.rows[row]?.file === row + ".bin?v=" + version)) return shape;
  const trees = new Map();
  function fit(i, x, y, profile, limits, lean, cityId) {
    const record = inventory?.records?.[i], source = shape(i);
    if (record?.[5] !== (cityId ?? -i - 1) || (cityId === undefined && !record[6]?.yard) ||
        record[0] !== x || record[1] !== y ||
        source?.near || source?.lean || source?.facade || source?.row?.join() !== profile) return;
    const fitted = { ...source, variant };
    if (limits) fitted.near = limits.concat(Array(8).fill(0));
    if (lean) fitted.lean = lean;
    trees.set(i, fitted);
    return fitted;
  }
  apply(fit);
  return trees.size ? i => trees.get(i) ?? shape(i) : shape;
}

// Four supplemental trees at the Porter lofts. The end wall, two
// rear roofs and the front hood are respectively 5.0, 17.8, 24.8
// and 10.2 ft from their points.
function porterTrees(fit) {
  // Most low returns beside 50 are south of the estimate. Give the
  // crown a slight lean away from the wall, leaving the foot in place.
  fit(48119, -27322, 40470, "47,18,5,16,17,10,13,17,13,15,14,20,18,17,16,15,13",
    [14,8,7,9,17,13,15,14], [0,-1.45,6]);
  const back = fit(48125, -27648, 41152, "312,69,11,82,49,14,44,74,53,50,52,19,20,19,17,18,20",
    [55,49,14,44,74,53,34,30]);
  if (back) {
    // Within 9 ft of the point, 4 vegetation returns at 8–20 ft
    // above the Walk grade, 28 at 20–35 ft. Estimate a clear stem
    // and narrower first band over the lower rear roof.
    back.row = back.row.slice();
    back.row[2] = 20;
    back.row[11] = 13;
  }
  fit(48126, -27297, 41490, "269,71,12,52,45,43,32,51,50,30,46,20,20,18,19,16,15",
    [42,45,43,32,51,50,30,37]);
  // At the two approaches, the lowest class 4 returns are about
  // 7 ft and 9 ft above grade. Keep the clear space over the paving.
  fit(48524, -26874, 40723, "65,19,6,22,32,19,17,20,30,22,15,20,15,0,14,11,13",
    [22,19,17,15,18,16,20,15]);
}

function bellisTrees(fit) {
  // At the rear terrace the 339 vegetation returns 16–25 ft above
  // the court within 16 ft of the point centre 3.1 ft west of it.
  fit(42496, -57399, 41152, "158,43,8,52,24,25,54,33,47,35,19,19,20,18,16,14,13",
    [46,16,17,28,33,47,35,19], [-2,0,15]);
  // The west wall is about 14 ft from this point. The low sprays
  // extend into the wall, especially on the far cards. In the same
  // radius just 19 returns fall at 6–10 ft, against 188 at 16–25 ft.
  const west = fit(42499, -57592, 41595, "187,48,7,28,43,46,38,37,24,51,34,20,20,14,10,11,10",
    [16,22,46,38,37,24,42,19], [-1.38,0,11]);
  if (west) {
    west.row = west.row.slice();
    west.row[2] = 11;
    west.row[11] = 13;
    west.row[12] = 15;
  }
  // By 1 Bellis the 38 vegetation returns 6–10 ft up within 9.1 ft
  // lie a median 3.7 ft north of the point, above the corner planting.
  fit(43146, -56609, 41673, "48,22,6,8,11,16,8,12,9,16,9,20,18,17,16,15,13",
    [8,11,16,8,6,4,5,9], [.4,3.77,7.2]);
}

// The two estimated crowns on either side of 203-7 currently cross
// the eaves. No vegetation returns above 3 ft over this roof in 2021.
// Keep the free sides full and shorten the sprays towards the walls.
function pembertonTrees(fit) {
  fit(43182, -54802, 46169, "143,34,9,51,46,26,26,61,31,30,48,20,18,17,16,15,13",
    [41,26,26,26,61,31,30,48]);
  fit(43183, -54203, 46247, "304,80,22,37,50,52,52,34,46,61,35,20,17,16,14,11,9",
    [37,50,52,43,34,46,61,35]);
}

// At 19 Cogswell, 325 vegetation returns within 17 ft and 13–35 ft
// above the datum sit a median 7.63 ft south of the estimated root.
// Limit each reach to the 95th percentile above 8.5 ft after the lean.
function cogswellTree(fit) {
  fit(46720, -36126, 47450, "158,43,9,33,25,26,39,44,26,21,44,20,13,10,11,10,9",
    [28,25,26,24,27,26,19,25], [-.17,-7.63,20]);
}

// The angled glazing at 20 Decatur sits under the first yard crown.
// The two garden views show a clear stair and a low shrub at the rail.
// At the foot of the stair the 2021 vegetation returns jump from
// .46 ft to 9.38 ft above the model datum. Estimate the clear space
// by shortening sprays towards the walls and stair.
function decaturTrees(fit) {
  const stair = fit(53641, 17284, -62437, "127,36,9,30,33,29,35,34,26,35,29,20,18,17,16,15,13",
    [30,30,16,14,32,26,35,29]);
  // The opposite side overhangs the 15-5 garden screen. Keep the
  // Decatur limits above, releasing this side first over the railing
  // and again above the polygonal stair tower.
  if (stair && index.rows[4144]?.file === "4144.bin?v=" + valentine[2][1]) {
    stair.facade = [[.780313, -.625390, 6.96, 11.6], [.780313, -.625390, 11.23, 25]];
    stair.variant = "decatur-valentine";
  }
  const garden = fit(53642, 16746, -62401, "237,52,7,49,72,36,39,49,47,57,49,20,15,11,11,10,9",
    [49,72,36,39,49,47,57,49]);
  if (garden) {
    // Farther back over the table there are 19 returns below 2.11 ft
    // and 22 above 39 ft. Lift and narrow the bottom band of this
    // taller crown without shortening the upper branches.
    garden.row = garden.row.slice();
    garden.row[2] = 14;
    garden.row[11] = 13;
  }
  fit(53649, 17208, -61805, "180,55,18,29,32,29,23,19,20,40,47,18,16,18,20,17,15",
    [29,32,29,23,19,20,25,35]);
  fit(53651, 16816, -61715, "336,62,15,72,72,105,65,47,108,94,79,20,20,20,18,14,11",
    [72,72,105,65,47,108,88,62]);
}

function jayTrees(fit) {
  // The north wing stands just two feet from the estimated stem.
  // Within 7.5 ft of it, three vegetation returns between 5.1 and
  // 26 ft sit at 19.39–20.87 ft above the datum. Start the full crown
  // at 26 ft so even its lowest distant sprays clear the two roofs.
  const north = fit(51631, 4700, -46002, "177,47,11,54,27,13,37,54,31,13,39,20,20,19,17,12,11",
    [54,27,13,37,54,25,13,24]);
  if (north) {
    north.row = north.row.slice();
    north.row[2] = 26;
    north.row[11] = 10;
  }
  // At the other end the garden eave is 10.4 ft to the north. The
  // 42 vegetation returns at 8–21 ft within 15 ft of the point have
  // a median offset of 1.64 ft west and 4.61 ft south. Lean partway.
  fit(51628, 4590, -46503, "138,44,7,21,33,22,25,22,32,30,21,19,18,20,19,17,10",
    [18,16,14,25,22,32,30,21], [-1,-2.5,12]);
}

// The linden is 7.7 ft from the projecting bay. Its lowest south-west
// returns within the crown are 17.9 ft above the datum. Clear the bay
// and its glazing even on distant cards. Keep the street side intact.
function kellyTree(fit) {
  fit(4618, 7831, -56912, "110,32,5,22,22,14,15,15,15,30,23,0,20,18,18,10,8",
    [22,22,14,15,15,6,14,23], undefined, 6452);
}

// The two yard estimates reach across the canvas over the rear landing
// and the shingled garden wall. Shorten only the sprays facing the house.
function franklinTrees(fit) {
  fit(51073, 2898, -38182, "113,27,8,37,33,40,36,35,39,38,37,15,14,18,20,20,16",
    [37,31,26,36,35,39,38,37]);
  fit(51689, 3381, -37809, "115,28,10,42,41,32,33,35,40,36,32,17,20,18,17,13,14",
    [42,41,32,30,28,40,36,32]);
}

// Normals from the yard estimates to the nearest edge of the projected
// model hull in survey feet. Ease the limit above the fascia or gable.
// At Hamilton leave a foot above the peak for the wide distant leaves.
function howardTree(fit) {
  const tree = fit(51643, 4540, -43875, "266,60,10,89,0,0,85,67,62,37,49,18,18,16,20,20,16");
  if (tree) tree.facade = [[-.89486, .44635, 30.5, 16]];
}
function hamiltonTree(fit) {
  const tree = fit(53178, 12833, -67718, "382,75,12,62,69,95,82,61,52,94,87,20,18,14,13,12,10");
  if (tree) tree.facade = [[-.89171, .45262, 8.9, 26]];
}
function gardenTrees(fit) {
  const deck = fit(51084, 1995, -36124, "100,37,9,24,17,14,23,27,17,18,21,17,15,16,15,15,20");
  if (deck) deck.facade = [[-.70755, .70666, 8.5, 20]];
  const rear = fit(51086, 1507, -35767, "293,64,12,49,48,68,60,68,51,59,78,20,15,18,14,14,11");
  if (rear) rear.facade = [[.91258, -.40889, 31.35, 25]];
}

// The first high vegetation returns over the upper deck at 64 Prince
// are above 29 ft. Keep the branches clear of the railing and fascia,
// releasing the limit above the 17.3 ft rail.
function princeTree(fit) {
  const tree = fit(50947, 2494, -62293, "189,51,7,37,31,41,50,35,22,37,28,20,0,6,13,17,13");
  if (tree) tree.facade = [[.09805, .99518, 10.23, 18]];
}

// 37-A Hubbard. The corner of the projecting well is 10.82 ft from
// the yard point. Allow for its overhang. The first high vegetation
// within 14 ft is at 18.9 ft in the house frame, above this lower roof.
function hubbardTree(fit) {
  const tree = fit(46114, -40384, 39345, "93,25,7,25,38,28,31,29,23,32,28,20,16,15,15,13,13");
  if (tree) tree.facade = [[-.21499, .97662, 9.76, 14]];
}

// The new Maple fascia is 7.84 ft from the yard point. The first
// medium vegetation returns over the plan start at 12.6 ft. Leave
// room above the hip for the higher sprays.
function mapleTree(fit) {
  const tree = fit(54182, 20263, -22419, "100,32,8,22,26,25,26,19,28,32,15,18,15,20,19,18,18");
  if (tree) tree.facade = [[.508884, .860835, 7.73, 11]];
}

// Face the two successive corners of the stepped roof at 12 Perry.
// The 86 medium and high vegetation returns within 11 ft of this yard
// estimate in 2021 reach 3.04 ft toward that line, clear of the transoms.
function perryTree(fit) {
  const tree = fit(53229, 13977, -58499, "93,34,16,8,19,27,17,20,26,22,9,5,14,16,20,17,15");
  if (tree) tree.facade = [[.947073, -.321019, 3.3, 22]];
}

// The Pearl yard points sit 18.33, 9.35 and 18.90 ft from three
// different roof corners. Let the upper sprays clear the edge.
function pearlTrees(fit) {
  const garden = fit(52081, 8574, -71386, "311,69,8,63,63,41,29,37,63,30,17,20,17,17,14,12,7");
  if (garden) garden.facade = [[.088419, .996083, 18.2, 27]];
  const side = fit(52082, 8300, -71096, "253,61,8,44,53,47,54,53,45,52,49,20,12,16,16,17,14");
  if (side) side.facade = [[.736906, .675995, 9.2, 27]];
  const drive = fit(52083, 8952, -70832, "136,37,10,33,14,20,32,41,38,33,26,20,18,17,16,15,13");
  if (drive) drive.facade = [[-.829699, -.558211, 18.75, 27]];
}

// Each balcony projects beyond the wall. Release these two limits
// above the railings, and the third above the gutter in the narrow gap.
function sixthTrees(fit) {
  const east = fit(58012, 71726, -29303, "82,27,9,21,21,24,16,25,19,17,28,18,20,17,0,12,8");
  if (east) east.facade = [[-.09589, .995392, 9.37, 16]];
  const west = fit(58013, 71383, -29267, "109,28,7,42,16,27,44,36,28,22,43,14,15,16,20,18,16");
  if (west) west.facade = [[.319281, .94766, 10.7, 16]];
  const eave = fit(58015, 71847, -28893, "229,50,12,39,32,79,45,51,57,52,52,20,18,11,12,11,7");
  if (eave) eave.facade = [[-.500243, -.865885, 10.9, 19]];
}

// The yard estimates at 118 stand 3.36 ft from the stair rake,
// 3.50 ft from the other rake and 3.67 ft from the gutter corner.
// The broad rear crown also reaches the peak of the garden rake.
// Only the smaller court crown clears the roof at the gutter.
function amoryTrees(fit) {
  const stair = fit(55399, 32309, -22204, "71,30,8,15,8,9,19,16,9,7,19,20,18,17,16,15,13");
  if (stair) stair.facade = [[.478321, .878185, 3.29, 32]];
  const rear = fit(55400, 32590, -21921, "98,30,8,19,24,25,30,15,8,33,27,20,18,17,16,15,13");
  if (rear) rear.facade = [[-.478321, -.878185, 3.43, 32.6]];
  const court = fit(55404, 32348, -21795, "49,18,5,16,16,15,10,16,16,12,13,20,18,17,16,15,13");
  if (court) court.facade = [[.088885, -.996042, 3.58, 25]];
}

// At 123–125 the rear eave reaches 1.25 ft past the clapboards.
// Keep the high crown visible over it in the City obliques.
function galleryTree(fit) {
  const tree = fit(55407, 30709, -20488, "137,38,11,27,39,40,21,25,47,44,23,20,11,12,13,12,9");
  if (tree) tree.facade = [[.884492, -.466556, 7.27, 21]];
}

// Where a generated branch enters one of the rear houses, ease that
// side of the crown back to the outer edge of the trim. The Farrell
// deck is low. Let the tree spread again above its seven-foot canopy.
function farrellTree(fit) {
  const end = fit(54847, 24673, -25953, "174,51,6,37,37,31,26,40,37,33,26,20,14,18,18,19,19");
  if (end) end.facade = [[.609120, .793078, 8.06, 7]];
}

// 4 Meadow Way. Keep the two gables clear up to their rakes. On
// the west slope the dormer sits behind the low edge of the roof.
function meadowTrees(fit) {
  const garden = fit(37058, -85499, -3833, "132,37,9,29,48,17,25,40,38,25,32,20,18,17,17,12,12");
  if (garden) garden.facade = [[.080515, .996753, 19.36, 22.2]];
  const dormer = fit(37061, -85578, -3592, "186,71,10,22,16,33,19,17,26,29,24,20,17,18,16,14,12");
  if (dormer) dormer.facade = [[.996753, -.080515, 8.12, 14.7]];
  const drive = fit(37062, -85495, -3159, "176,49,9,38,45,38,29,34,33,44,31,20,17,13,16,15,11");
  if (drive) drive.facade = [[.088008, -.99612, 20.56, 20]];
}

function putnamTrees(fit) {
  const south = fit(51508, 5525, -68992, "250,68,15,32,50,54,25,24,55,47,26,20,17,15,14,16,16");
  if (south) south.facade = [[-.785139, .619320, 11.46, 37.2]];
  const north = fit(51511, 4893, -68736, "159,60,21,31,25,19,22,24,25,27,12,20,19,16,15,19,18");
  if (north) north.facade = [[.967166, -.254145, 9.68, 35.8]];
  const rear = fit(51513, 5402, -68645, "89,36,9,17,16,17,15,20,15,17,17,20,18,17,16,15,13");
  if (rear) rear.facade = [[-.621707, -.783250, 7.14, 36.8]];
}

function elleryTree(fit) {
  const garden = fit(51117, 2679, -28242, "155,56,9,7,23,28,24,25,21,23,33,20,11,13,13,10,12");
  if (garden) garden.facade = [[-.311760, -.950161, 9.62, 22.4]];
}

// The 2021 scan places the tower roofs below the upper rooms.
// Leave the upper branches free above each setback. Two trees
// spread into both adjacent gardens, so use both sets of faces.
function valentineTrees(fit) {
  const corner = fit(53631, 16403, -63592, "194,51,7,31,47,36,37,42,52,28,49,18,18,20,17,16,13");
  if (corner) corner.facade = [[.987390, .158306, 11.68, 31]];
  const eave = fit(53634, 16569, -63346, "140,53,7,14,16,30,18,25,14,20,30,16,15,12,15,20,18");
  if (eave) eave.facade = [[.783263, -.621691, 5.66, 11.6], [.783263, -.621691, 10.12, 25.4]];
  const first = fit(53636, 16723, -63152, "189,54,7,29,47,34,41,26,32,48,26,19,18,15,15,14,20");
  if (first) first.facade = [[.334050, -.942555, 6.79, 9], [.760414, -.649439, 10.25, 29],
    [.990164, .139910, 17.72, 29]];
  const second = fit(53639, 16994, -62712, "164,37,8,60,53,51,24,35,69,29,25,16,20,16,13,12,9");
  if (second) second.facade = [[.787071, -.616862, 11.91, 11], [.781262, -.624203, 16.62, 26],
    [.991672, .128792, 28.35, 26]];
  const entry = fit(53640, 17805, -62539, "57,27,7,11,14,10,11,11,14,11,10,20,18,17,16,15,13");
  if (entry) entry.facade = [[-.787765, .615976, 2.37, 6], [-.780313, .625390, 5.39, 26]];
  const end = fit(53646, 17587, -62107, "182,49,9,23,48,42,37,26,50,36,21,20,19,18,15,13,10");
  if (end) end.facade = [[.030378, -.999538, 17.01, 30]];
}

// The western roof edge at 15-R is only 1.55 ft from the tree.
// The others graze the low eave, the parking gable and its return.
function carriageTrees(fit) {
  const hip = fit(53881, 17738, -20867, "196,53,17,44,44,45,40,31,36,47,38,20,18,15,19,17,16");
  if (hip) hip.facade = [[-.863577, .504217, 1.4, 17]];
  const eave = fit(53882, 17868, -20555, "190,55,20,48,27,39,27,36,25,26,42,18,14,17,20,20,19");
  if (eave) eave.facade = [[-.504217, -.863577, 11.33, 22]];
  const gable = fit(53884, 17486, -20463, "166,54,20,18,33,24,18,33,35,35,19,14,20,19,18,11,10");
  if (gable) gable.facade = [[.727431, -.686181, 8.24, 22]];
  const end = fit(53885, 17661, -20455, "161,62,15,23,27,24,17,18,27,26,15,20,19,15,14,18,9");
  if (end) end.facade = [[-.353760, -.935336, 9.91, 22]];
}

// The low leaf cards meet the short hip toward Lincoln Lane and
// the long eave along Fayerweather. Release each limit above the
// eave so the canopy still shades the roof.
function fayerweatherTrees(fit) {
  const lane = fit(39814, -70343, 4430, "185,55,12,27,27,33,39,25,33,38,38,20,16,13,11,16,15");
  if (lane) lane.facade = [[.207524, .978230, 13.62, 12.1]];
  const street = fit(39816, -69999, 4545, "297,70,15,56,49,56,63,53,45,71,51,20,17,16,13,12,8");
  if (street) street.facade = [[-.978230, .207524, 16.8, 12]];
}

// The supplemental crown beside 15 fills the entry and the gable.
// Within 16 ft of the trunk, the 64 vegetation returns 8–14 ft above
// the model datum in 2021 have a median offset of 4.2 ft east and .9 ft south.
// Keep the trunk, total height and survey. The lean, clear stem and
// limits on the sprays are an illustration of that open approach.
export function courtTree(inventory, yards, surveyed) {
  if (!current || yards?.sha256 !== "2d68e102b99acd794d4cb5a285e85762b402e0dcb2945a878fc9001f4a3b3123") return surveyed;
  const lofts = fitCourt(inventory, surveyed, porter, "porter", porterTrees);
  const terrace = fitCourt(inventory, lofts, eastPemberton, "pemberton", pembertonTrees);
  const fayerweather = fitCourt(inventory, terrace, [[1653, "31414c9fc6ca"]], "fayerweather", fayerweatherTrees);
  const court = fitCourt(inventory, fayerweather, bellis, "bellis", bellisTrees);
  const rowHouses = fitCourt(inventory, court, cogswell, "cogswell", cogswellTree);
  const garden = fitCourt(inventory, rowHouses, [decatur], "decatur", decaturTrees);
  const drive = fitCourt(inventory, garden, [jay], "jay", jayTrees);
  const road = fitCourt(inventory, drive, [kelly], "kelly", kellyTree);
  const landing = fitCourt(inventory, road, [franklin], "franklin", franklinTrees);
  const meadow = fitCourt(inventory, landing, [meadowWay], "meadow", meadowTrees);
  const withMaple = fitCourt(inventory, meadow, [maple], "maple", mapleTree);
  const wing = fitCourt(inventory, withMaple, [howard], "howard", howardTree);
  const gable = fitCourt(inventory, wing, [hamilton], "hamilton", hamiltonTree);
  const rear = fitCourt(inventory, gable, [franklinGarden], "franklin-garden", gardenTrees);
  const withPrince = fitCourt(inventory, rear, [prince], "prince", princeTree);
  const withHubbard = fitCourt(inventory, withPrince, [hubbard], "hubbard", hubbardTree);
  const withPerry = fitCourt(inventory, withHubbard, [perry], "perry", perryTree);
  const withPearl = fitCourt(inventory, withPerry, [pearl], "pearl", pearlTrees);
  const withSixth = fitCourt(inventory, withPearl, [sixth], "sixth", sixthTrees);
  const withYard = fitCourt(inventory, withSixth, [amoryYard], "amory-yard", amoryTrees);
  const withAmory = fitCourt(inventory, withYard, [amoryDrive], "amory-drive", galleryTree);
  const withFarrell = fitCourt(inventory, withAmory, [farrell], "farrell", farrellTree);
  const withPutnam = fitCourt(inventory, withFarrell, [putnam], "putnam", putnamTrees);
  const withEllery = fitCourt(inventory, withPutnam, [ellery], "ellery", elleryTree);
  const withValentine = fitCourt(inventory, withEllery, valentine, "valentine", valentineTrees);
  const shape = fitCourt(inventory, withValentine, [mapleRear], "maple-rear", carriageTrees);
  const i = 39981, record = inventory?.records?.[i];
  if (!courtCurrent() || !record?.[6]?.yard || record[0] !== -69991 || record[1] !== 29679 || record[5] !== -39982) return shape;
  const source = shape(i);
  if (source?.near || source?.lean || source?.row?.join() !== "215,44,7,58,50,63,54,33,56,60,65,20,16,13,12,10,10") return shape;
  const row = source.row.slice();
  row[2] = 13; // illustrated base height, feet
  row[11] = 13; // lowest band, twentieths of the full width
  const fitted = { ...source, variant: "burns", row, lean: [4.2, -.9, 12], near: [52,50,52,44,17,24,52,52,0,0,0,0,0,0,0,0] };
  return j => j === i ? fitted : shape(j);
}

// The common entry glass at 348 Franklin and 1697 Cambridge faces
// the lobby. Keep curtains, lamps and rooms behind the apartment lights.
const lobbyGlass = new Map([
  ["4897.bin?v=51a968d88934", ["594-1", 1148.252, -4351.903, .595, 2.87, 7.185]],
  ["8012.bin?v=294e323dbb5a", ["320-11", 48.616, -987.85, .8, 3.72, 5.59]],
]);

// The pack stores small changes of material with the painted joinery.
// Match a swatch only where the photo shows what is under the paint,
// and only on the exact set of faces checked against that photo.
const photoFinishes = new Map([
  // Baldwin School. Smooth orange units, eight by four inches, with
  // redder pilasters and bands. The square blue tiles are two courses high.
  ["10380.bin?v=b63f3e96fcdb", ["214-12", { "#b68667": "smoothBrick", "#92695b": "smoothBrick" }]],
  // Weathered shakes around the blue screens and the octagonal light.
  ["4956.bin?v=1a52b950200d", ["572-22", { "#776c61": "cedar" }]],
  ["6003.bin?v=ced1dc24d962", ["418-24", { "#6d4a47": "cedar", "#84605a": "brick" }]],
  // Masonry below the Warren Street awning, visible under both windows.
  ["6899.bin?v=792487f12267", ["373-13", { "#4c3f3d": "brick" }]],
  // Different houses beside 109 Gore. The two basement lights on
  // Fifth face its sloping sidewalk, across the brick base.
  ["6756.bin?v=d59b51c8c5e3", ["393-28", { "#a4573a": "brick" }]],
  ["6804.bin?v=57685b788f5b", ["393-22", { "#8a5a4c": "brick" }]],
  // Hamlin. Estimate the newer teal from the 2023 and 2024
  // elevations. At Eighth St the painted lower story sits
  // below the rows of cedar shingles seen in photo-0.
  ["5352.bin?v=2f1e066f9001", ["491-9", { "#43bfc3": "boards" }]],
  ["5658.bin?v=0981bbdfc3b8", ["472-8", { "#cdb98a": "cedar" }]],
  // River's brick base stops below the pale water table. The gray
  // clapboards in the Green Street passage stop above the concrete.
  ["4566.bin?v=3ffd727c70a6", ["641-3", { "#74483f": "brick" }]],
  ["4971.bin?v=ddcf119e395f", ["558-22", { "#9b9d99": "boards" }]],
  // Cardinal Medeiros. The two lane views show the masonry coursing
  // on the low return below the six meters, continuing around the corner.
  ["6073.bin?v=0fd769ef3002", ["435-8", { "#b3ae9e": "stripStone" }]],
  // 1 Harding. Pale stone courses below the gray siding and a
  // darker run of horizontal boards on the upper return.
  ["6898.bin?v=53c440ea0cbb", ["361-28", { "#c8c2b0": "stripStone", "#77797a": "boards" }]],
  // On Prince the large blocks wrap the two bays at the ground floor.
  // The lintels and the bands between the brick stories stay smooth.
  ["4082.bin?v=1038bc67c604", ["693-24", { "#bcbcb0": "ashlar" }]],
  // At Franklin the seams of the flat panels are in the mesh itself.
  ["4897.bin?v=51a968d88934", ["594-1", { "#998b80": "paint" }]],
  // The deeper blue below the belt at 6–8 Gilmore still shows courses.
  ["4672.bin?v=f76f97d3ea37", ["630-28", { "#363c50": "boards" }]],
  // The same pale brick continues across the canopy piers at 10 Soden.
  ["4851.bin?v=a864b3314be8", ["572-44", { "#c4ab82": "buffBrick" }]],
  // 5 Callender. Red clapboard meeting the brick gym at the back.
  ["4857.bin?v=523c87eab99c", ["553-43", { "#8e2f38": "boards" }]],
  // 80–86 Howard. Natural horizontal siding on the high bay and above
  // the side door, separate from the gray boards on the long walls.
  ["4934.bin?v=f0aea71192d6", ["578-17", { "#b18a62": "boards" }]],
  // The lighter ashlar at the Spring Street entrance ends below the
  // clapboards. Keep the stone courses independent of the upper wall.
  ["5312.bin?v=c2c3ababfe03", ["507-6", { "#ac9986": "ashlar" }]],
  // Clapboards continue across the differently painted Webster bays.
  ["5420.bin?v=ba2f968f7b3f", ["503-5", { "#8a4a3c": "boards", "#935346": "boards", "#e2dfd6": "boards" }]],
  // Shaped shingles on the gambrels and in the belts over both bays.
  // Cambridge Historical Commission, 2025 Preservation Awards, pp. 130–134.
  ["8192.bin?v=0cc9fb7f2481", ["296-39", { "#416570": "scallop" }]],
  // 46 Pleasant. Scalloped slate below the crown, red brick below the bays.
  ["4593.bin?v=5900e256ed8b", ["642-2", { "#62697c": "scallop", "#6f463c": "brick" }]],
  // Square gray shingles in both views at 184–186 Otis.
  ["6137.bin?v=4043869550a3", ["449-5", { "#a19d98": "cedar" }]],
  // Square shingles across the red bays on Kelly and the yellow
  // mansard and lower front at 59 and 59½ Pleasant.
  ["4435.bin?v=e5ea33b6db8a", ["656-28", { "#7a3a38": "cedar" }]],
  ["4544.bin?v=bd0db133ed4d", ["641-8", { "#d2a23c": "cedar" }]],
  // River has contrasting gray shingles just on the bay panels.
  // Follow the red brick up to the sill bands here and on William.
  ["4617.bin?v=5755d34c8c50", ["628-21", { "#85797b": "cedar", "#7c3a36": "brick" }]],
  ["4661.bin?v=b5e25244528e", ["633-4", { "#84503f": "brick" }]],
  // Kelly's gable above the clapboards and the shingled drive side at Franklin.
  ["4413.bin?v=948740ad9f69", ["670-7", { "#bca693": "scallop" }]],
  ["5062.bin?v=595aa621965e", ["562-3", { "#445f7c": "cedar" }]],
  // The three walls away from Fayerweather St have vertical fir
  // siding (Cambridge Historical Commission, L-103, p. 7).
  ["1653.bin?v=31414c9fc6ca", ["238-31", { "#796452": "fir" }]],
  // Cream brick around the two high round windows at 8 Tremont.
  ["5346.bin?v=460006c541cc", ["441-40", { "#c9b697": "buffBrick" }]],
  // Short horizontal stone courses below the white gable on Norfolk.
  ["6799.bin?v=2e08db644930", ["381-16", { "#7d5a4c": "stripStone" }]],
  // At 77 Magazine the two bay faces and the gable above the green
  // porch have red clapboards. The side wall is lighter above the brick.
  ["4259.bin?v=35be56d99901", ["670-33", { "#7d5f66": "boards", "#7a3a30": "brick" }]],
  // The long band above the arched veranda on Chalk is clapboard.
  ["4349.bin?v=53db8662da79", ["682-5", { "#c4b896": "boards" }]],
  // The scalloped bands stop at the corners of the projecting Webster bay.
  ["5746.bin?v=d9bfcae92c2c", ["463-5", { "#cbc5b8": "scallop" }]],
  // Brick behind the Thorndike porch and below the clapboards on Winter.
  ["5619.bin?v=c3128524288d", ["471-16", { "#7b4b3e": "brick" }]],
  ["6973.bin?v=7ddb9da50efe", ["393-6", { "#7a4a42": "brick" }]],
  // Brick at the Windsor steps and under both Amory facades.
  ["6273.bin?v=f37761020145", ["394-25", { "#75504a": "brick" }]],
  ["6442.bin?v=d3f4fc963095", ["418-7", { "#6e5c55": "brick" }]],
  ["6764.bin?v=aa8e2824eada", ["374-38", { "#5b3630": "brick" }]],
  // At 35 West the painted brick returns beside the arcade. Only
  // the outside wall is visible. Other gray faces stay plain.
  ["5722.bin?v=c56a8bab2b3a", ["464-7", { "#a3a6ac": "buffBrick" }]],
  // The stone at 103 Seventh stops at the eaves. The dormer cheeks
  // show light siding. The two low cheeks by the steps are brick.
  ["5749.bin?v=965282ad465b", ["474-4", { "#8a8a87": "stripStone", "#c6ccd6": "boards" }]],
  // Course the blue siding below the belt at 292 Prospect, leaving the
  // inset panels of the bay smooth. At 77 Tremont only the base is brick.
  ["6779.bin?v=7a294beacd8c", ["403-7", { "#44616c": "wall" }]],
  ["6974.bin?v=5a94de6d381f", ["377-21", { "#7a3b35": "brick" }]],
  // Course the red foundation and the scalloped green dormer separately
  // from the square shingle below it at 134–136 Hancock.
  ["5498.bin?v=8fa3ceb09845", ["490-5", { "#96504a": "brick", "#587058": "scallop" }]],
  // The brick at the entry continues across the low band on Seventh.
  ["6736.bin?v=4c415017ba0b", ["402-9", { "#7d4b47": "brick" }]],
  // The neutral exterior at 434–436 Windsor is stucco. Brick shows
  // at the heads and sills. Keep the dark red cornice and porch paint.
  ["6395.bin?v=7f220f11995f", ["418-2", { "#c6c3bd": "stucco", "#8d4c42": "brick" }]],
  // Acorn's brick foundation below the bay, and the recessed brick wall
  // facing Seventh at 155–157 Spring. The upper stories remain wood.
  ["3696.bin?v=d1345365919e", ["727-3", { "#8a4a3a": "brick" }]],
  ["5565.bin?v=34a339b9f908", ["477-13", { "#a08a70": "buffBrick" }]],
  // At 33 Hancock the same courses continue through two shades of gray.
  ["5079.bin?v=8f6f873a8229", ["545-22", { "#a59a90": "wall", "#bcc2bc": "wall" }]],
  // 502 Green, from the foundation up to the left return.
  ["5029.bin?v=c45f5b435886", ["558-11", { "#70403a": "brick", "#8a908b": "cedar", "#8b7d74": "boards" }]],
  // The lower bays at 231 Norfolk, gable at 364 Harvard and side of 381 Harvard.
  ["5561.bin?v=b148313ba6aa", ["441-33", { "#7f8766": "boards" }]],
  ["6140.bin?v=9549231d46f5", ["444-3", { "#adb091": "scallop" }]],
  ["6527.bin?v=30591b9f867a", ["366-25", { "#c49f75": "cedar" }]],
]);

// The compact layout stores x, y and z separately, then corner indices.
// Each section has a run of low bytes followed by its high bytes. Reset
// the sum per axis and use 16-bit wraparound, including for negative steps.
function readDeltas(bytes, offset, target, stride) {
  const length = target.length;
  let i = offset;
  for (let axis = 0; axis < stride; axis++) {
    let sum = 0;
    for (let j = axis; j < length; j += stride, i++) {
      sum = (sum + bytes[i] + (bytes[i + length] << 8)) & 65535;
      target[j] = sum;
    }
  }
  return target;
}

// The lower mansard slopes at 6 Tremont and 330 Windsor rise 7.5
// and 8 feet per foot. Their slate courses show in both photographs.
// Keep the other roofs, vertical fascia and dormer returns as drawn.
// Absolute vertical component of the face normal on each slate skirt.
// Exclude the cornice and dormers, particularly the arched ones on Inman.
const mansards = new Map([
  // Warren. The lower flare is separate from the four steep slopes.
  ["6899.bin?v=792487f12267", ["373-13", "#77695f", .15, .219]],
  // Only the dark skirt between the four Spring Street dormers.
  ["5351.bin?v=247ef10b0069", ["504-16", "#4b4a4b", .13, .17]],
  // Pleasant and Magazine. Only the steep skirts take slate courses.
  ["4354.bin?v=d5ac115fff57", ["682-4", "#57515b", .10, .16]],
  ["4682.bin?v=82cdb6d364e1", ["627-10", "#565761", .10, .22]],
  // The four lower slopes at 10-2 Ellery rise 7.15 to 8.27 per foot.
  // The cap keeps its sampled charcoal color.
  ["5644.bin?v=2d460972469f", ["453-11", "#434b5a", .11, .17]],
  ["4661.bin?v=b5e25244528e", ["633-4", "#7a6156", .10, .16]],
  ["5371.bin?v=a5e085d038d2", ["503-11", "#4d5157", .07, .095]],
  ["5939.bin?v=3d9b862cdf92", ["368-8", "#7d7d82", .31, .34]],
  ["5303.bin?v=4bca6488af6b", ["441-42", "#8d6660", .10, .16]],
  ["5337.bin?v=ee8d06619dc4", ["503-14", "#4b4848", .10, .16]],
]);
// The mansards at 20 and 13 Sacramento St rise 4 to 17 feet per
// foot. Shingle those sides too, from this level up. The upright
// edges stay painted, and other models keep the usual limit of .23.
const steepRoofs = new Map([
  ["10350.bin?v=5083a45f7158", ["214-18", "#66686b", .05]],
  ["10490.bin?v=1ff6aca07bdd", ["190-41", "#77808a", .05]],
  ["10493.bin?v=421026ffea5e", ["190-40", "#77808a", .05]],
]);

export function readDetail(data, entry, scale = index.scale) {
  if (data.byteLength !== entry.bytes) throw Error("Incomplete house detail");
  const compact = entry.layout === "delta16";
  if (entry.layout !== undefined && !compact) throw Error("Unknown house detail layout");
  if (compact && entry.vertices > 65536) throw Error("Too many vertices for delta16");
  const triangles = entry.groups.reduce((n, g) => n + g[2], 0);
  const bytes = new Uint8Array(data), align = n => Math.ceil(n / 4) * 4;
  const start = align(entry.vertices * 6);
  const end = start + triangles * (compact ? 6 : 12);
  const at = align(end);
  if (at + entry.panes * 28 !== data.byteLength) throw Error("Bad house detail");
  for (let i = entry.vertices * 6; i < start; i++) if (bytes[i]) throw Error("Bad house detail padding");
  for (let i = end; i < at; i++) if (bytes[i]) throw Error("Bad house detail padding");
  const shape = compact ? readDeltas(bytes, 0, new Int16Array(entry.vertices * 3), 3)
    : new Int16Array(data, 0, entry.vertices * 3);
  const corners = compact ? readDeltas(bytes, start, new Uint16Array(triangles * 3), 1)
    : new Uint32Array(data, start, triangles * 3);
  const glass = new Float32Array(data, at, entry.panes * 7);
  const mansard = current && mansards.get(entry.file);
  const steep = current && steepRoofs.get(entry.file);
  const [X, Y] = entry.origin;
  // Keep the indexed source. On a block of measured houses hundreds of
  // thousands of triangles used to retain three separate JS points each.
  for (let i = 0; i < corners.length; i++)
    if (corners[i] >= entry.vertices) throw Error("Bad house detail index");
  const point = i => [X + shape[i * 3] / scale, Y + shape[i * 3 + 1] / scale, shape[i * 3 + 2] / scale];
  const match = current && photoFinishes.get(entry.file);
  const finishes = match && match[0] === entry.id ? match[1] : undefined;
  let n = 0;
  const groups = entry.groups.map(([kind, paint, count]) => {
    const indices = corners.subarray(n, n + count * 3);
    const swatch = finishes?.[paint];
    const stripStone = swatch === "stripStone" && (kind === "paint" || kind === "wall");
    let finish;
    if (kind === "paint") finish = stripStone ? "wall" : swatch;
    if (kind === "wall" && (swatch === "stucco" || swatch === "cedar" || swatch === "paint")) finish = swatch;
    if (kind === "brick" && (swatch === "buffBrick" || swatch === "smoothBrick")) finish = swatch;
    n += count * 3;
    return {
      kind, paint, indices,
      finish,
      fir: kind === "wall" && swatch === "fir",
      westReturn: swatch === "buffBrick" && entry.id === "464-7",
      stripStone: stripStone || (finish === "ashlar" && entry.id === "507-6"),
      steepest: steep?.[0] === entry.id && steep?.[1] === paint ? steep[2] : .23,
      slate: kind === "roof" && mansard?.[0] === entry.id && mansard[1] === paint ? mansard : undefined,
      get faces() {
        return Array.from({ length: count }, (_, i) =>
          [point(indices[3 * i]), point(indices[3 * i + 1]), point(indices[3 * i + 2])]);
      },
    };
  });
  const panes = [];
  for (let i = 0; i < glass.length; i += 7) {
    const [x, y, low, u, v, width, height] = glass.subarray(i, i + 7);
    panes.push({ X: X + x, Y: Y + y, u, v, low, width, height });
  }
  const lobby = current && lobbyGlass.get(entry.file);
  if (lobby && lobby[0] === entry.id) {
    const [, x, y, bottom, width, height] = lobby;
    const light = panes.find(p => Math.hypot(p.X - x, p.Y - y, p.low - bottom,
      p.width - width, p.height - height) < .01);
    if (light) light.exterior = true;
  }
  // At 28–30 Winter the glass beside the open stair encloses the
  // porch, with a separate glazed door behind it. Reflect the sky here.
  if (current && entry.id === "400-16" && entry.file === "6860.bin?v=60f7bbebbdb5") {
    const screen = panes.find(p => Math.hypot(p.X - 8455.296, p.Y + 1976.002, p.low - 5.762) < .01);
    if (screen) screen.exterior = true;
  }
  // 9½ Madison. The two greenhouse walls, garden door and end light
  // are outside the dwelling. Keep the room shader on the house itself.
  if (current && entry.id === "205-12" && entry.file === "1949.bin?v=ba87be5c3173") {
    for (const [x, y, bottom] of [
      [-4774.322, 1481.917, .14], [-4770.93, 1486.92, .21],
      [-4777.269, 1480.698, .535], [-4778.853, 1482.061, .18],
    ]) {
      const screen = panes.find(p => Math.hypot(p.X - x, p.Y - y, p.low - bottom) < .01);
      if (screen) screen.exterior = true;
    }
  }
  // The two flared bays at 199 Hamilton have a scalloped skirt
  // below square shingles, all in the same yellow as the clapboards.
  const hamilton = current && entry.file === "4041.bin?v=671586fb2e50" && entry.id === "697-14";
  const materials = hamilton ? new Set(["cedar", "scallop"]) : finishes && new Set(Object.values(finishes));
  const chalk = current && entry.id === "682-5" && entry.file === "4349.bin?v=53db8662da79";
  return { groups, panes, footing: entry.footing, siding: entry.siding, materials, hamilton, chalk,
    X, Y, shape, scale, triangles };
}

async function load(row, entry) {
  const res = await fetch("walk/house-details/" + entry.file, { signal: AbortSignal.timeout?.(8000) });
  if (!res.ok) throw Error("House detail " + row + " is unavailable");
  loaded.set(row, readDetail(await res.arrayBuffer(), entry));
}
// A failed request leaves the plain shape with Walk's own openings, and is
// tried again with the next block.
export function detailsNear(x, y, reach = 480) {
  return Object.entries(index.rows)
    .filter(([, { bbox: [a, b, c, d] }]) => a <= x + reach && b <= y + reach && c >= x - reach && d >= y - reach)
    .map(([key, entry]) => {
      const row = +key;
      if (!waiting.has(row)) waiting.set(row, load(row, entry).catch((error) => {
        waiting.delete(row);
        throw error;
      }));
      return waiting.get(row);
    });
}

function normal([p, q, r]) {
  const a = q.map((v, i) => v - p[i]), b = r.map((v, i) => v - p[i]);
  const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = Math.hypot(...n) || 1;
  return n.map((v) => v / len);
}
// Siding courses follow height, so clapboards line up around a corner.
function wallUV(tri, [nx, ny], width = 8.3, height = 9) {
  const len = Math.hypot(nx, ny) || 1;
  return tri.map(([x, y, z]) => [(x * ny - y * nx) / len / width, (z - .52) / height]);
}
// Use the house axes for continuous board joints across the small
// triangles around each light, including the two returns into the garden.
function firUV(tri, [nx, ny], X, Y) {
  const east = .978230, south = .207524;
  const end = Math.abs(nx * south + ny * east) > .9;
  return tri.map(([x, y, z]) => {
    const along = end ? (x - X) * east - (y - Y) * south : (x - X) * south + (y - Y) * east;
    return [z / 8.3, along / 13];
  });
}
// The outside face at 35 West starts 48.3 ft to the right of the
// survey origin. Keep the window reveals, coping and court in flat paint.
function onWestReturn(tri, [nx, ny], X, Y) {
  const out = (x, y) => x * .900921 - y * .433984;
  return out(nx, ny) > .99 && tri.every(([x, y]) => out(x - X, y - Y) > 48.28);
}
const flatUV = (tri) => tri.map(([x, y]) => [x / 8, y / 8]);

// Keep the expanded arrays with the block. A walk past more houses
// should leave only their compact source in the download cache.
const prepared = new WeakMap();
// On this version the only brick is the curved path. Reuse its triangles
// to mask the lawn, and only in blocks that actually draw this detail.
export function courtPaving(group) {
  if (index.rows[baldwin[0]]?.file === baldwin[0] + ".bin?v=" + baldwin[1]) {
    const paving = prepared.get(group)?.get(loaded.get(baldwin[0]))?.paving;
    if (paving) return paving;
  }
  if (!courtCurrent()) return;
  return prepared.get(group)?.get(loaded.get(court[0]))?.lists.get("brick")?.xyz;
}

function* prepare(detail, { surfaces, linear, group = detail, previous }) {
  const key = Object.values(surfaces).map(({ batch, tint }) => batch.mat.uuid + (tint ?? "")).join();
  if (!prepared.has(group)) prepared.set(group, new Map());
  const here = prepared.get(group);
  const kept = here.get(detail) ?? prepared.get(previous)?.get(detail);
  if (kept?.key === key) {
    here.set(detail, kept);
    return kept.lists;
  }
  const lists = new Map();
  // Painted joinery accounts for most triangles. It uses flat UVs, no
  // slope test and no wall texture. Write it directly into GPU arrays.
  // A wall cap or steep roof can also use paint, so allow every face.
  const { shape, scale, X, Y, triangles } = detail;
  const xyz = new Float32Array(9 * triangles), cols = new Float32Array(xyz.length);
  const uv = new Float32Array(6 * triangles);
  let count = 0;
  function painted(x, y, z, color) {
    const p = count * 3, q = count * 2, tint = wallTone(z);
    xyz[p] = x;      cols[p] = color[0] * tint;     uv[q] = x / 8;
    xyz[p+1] = z;    cols[p+1] = color[1] * tint;   uv[q+1] = y / 8;
    xyz[p+2] = -y;   cols[p+2] = color[2] * tint;
    count++;
  }
  function put(name, tri, colors, uv) {
    if (!lists.has(name)) lists.set(name, { xyz: [], cols: [], uv: [] });
    const list = lists.get(name);
    for (let i = 0; i < 3; i++) {
      list.xyz.push(tri[i][0], tri[i][2], -tri[i][1]);
      list.cols.push(...colors[i]);
      list.uv.push(...uv[i]);
    }
  }
  for (const group of detail.groups) {
    const { finish, paint, indices } = group;
    const kind = finish && surfaces[finish] ? finish : group.kind;
    const color = linear(paint);
    if (kind === "ground") {
      // Paving has its own list, because it receives shadows but casts none.
      for (const tri of group.faces)
        put(kind, tri, tri.map(([, , z]) => color.map(v => v * wallTone(z))), flatUV(tri));
      continue;
    }
    const tint = kind === group.kind ? surfaces[kind].tint : paintOver(paint, surfaces[kind].batch.mat).toArray();
    const hamilton = detail.hamilton && kind === "wall" && paint === "#d2aa50" &&
      surfaces.cedar && surfaces.scallop;
    const shakes = hamilton && paintOver(paint, surfaces.cedar.batch.mat).toArray();
    const scales = hamilton && paintOver(paint, surfaces.scallop.batch.mat).toArray();
    const tiles = surfaces.tiles?.paints.includes(paint) && surfaces.tiles;
    const slate = group.slate && paintOver(paint, surfaces.roof.batch.mat).toArray();
    if (kind === "paint" && !tiles) {
      for (let i = 0; i < indices.length; i++) {
        const p = 3 * indices[i];
        painted(X + shape[p] / scale, Y + shape[p+1] / scale, shape[p+2] / scale, color);
        if (count % (2048 * 3) === 0) yield;
      }
      continue;
    }
    for (const tri of group.faces) {
      const panel = tiles && tiles.project(tri);
      if (panel) {
        const white = [1, 1, 1];
        put("tiles", tri, [white, white, white], panel);
        continue;
      }
      const n = normal(tri), level = Math.abs(n[2]);
      if (slate && level > group.slate[2] && level < group.slate[3]) {
        // Local coordinates keep adjacent courses together after rounding.
        const local = tri.map(([x, y, z]) => [x - X, y - Y, z]);
        put("roof", tri, [slate, slate, slate], residentialRoofUV(local));
      } else if (kind === "roof" && level > group.steepest) {
        const shade = tint.map((v) => v * (level > .988 ? .53 : .33));
        put("roof", tri, [shade, shade, shade], residentialRoofUV(tri));
      } else if (level < .5 && (kind === "wall" || kind === "boards" || kind === "cedar" || kind === "scallop" || kind === "ashlar" || kind === "stucco")) {
        // On Seventh about fourteen narrow courses span one window.
        // The Prince bays have much larger blocks, about four
        // courses to the height of a sash. Their tile has five rows.
        const uv = group.fir && n[0] < .9 ? firUV(tri, n, X, Y) :
          group.stripStone ? wallUV(tri, n, 4, 1.5) :
          kind === "ashlar" ? wallUV(tri, n, 13, 6.5) : wallUV(tri, n);
        let surface = kind, faceTint = tint;
        if (hamilton) {
          const low = Math.min(tri[0][2], tri[1][2], tri[2][2]);
          const high = Math.max(tri[0][2], tri[1][2], tri[2][2]);
          if (low === 12.2 && high === 13.8) {
            surface = "scallop";
            faceTint = scales;
          } else if (high >= 15.5 && low >= 12.2) {
            surface = "cedar";
            faceTint = shakes;
          }
        }
        put(surface, tri, tri.map(p => faceTint.map(v => v * wallTone(p[2]))), uv);
      } else if (kind === "brick") {
        put("brick", tri, [tint, tint, tint], level < .5 ? wallUV(tri, n) : flatUV(tri));
      } else if (kind === "smoothBrick") {
        // The courses pass behind the tiles at a joint. A band one unit
        // high is a row of soldiers. On a level cap, lay the units flat.
        const low = Math.min(tri[0][2], tri[1][2], tri[2][2]);
        const soldier = level < .5 && Math.max(tri[0][2], tri[1][2], tri[2][2]) - low < .75 && paint === "#92695b";
        const uv = level >= .5 ? tri.map(([x, y]) => [x / SMOOTH_BRICK, y / SMOOTH_BRICK])
          : wallUV(tri, n, SMOOTH_BRICK, SMOOTH_BRICK).map(([u, v]) => [u, v + (.52 - (soldier ? low : .05)) / SMOOTH_BRICK]);
        // Against the cream panels the brick on Oxford Street is lighter than
        // the usual wall shade draws it. Match the City's 2019 photograph.
        // The pilasters are a redder brown up close than the saved color.
        const lit = (paint === "#92695b" ? paintOver("#926451", surfaces[kind].batch.mat).toArray() : tint).map(v => v / .68);
        put(soldier ? "soldierBrick" : kind, tri, [lit, lit, lit], uv);
      } else if (kind === "buffBrick" && (!group.westReturn || onWestReturn(tri, n, X, Y))) {
        const uv = level < .5 ? wallUV(tri, n, FACADE_SIZE.feetWide, FACADE_SIZE.feetHigh) : flatUV(tri);
        put(kind, tri, [tint, tint, tint], uv);
      } else {
        for (const [x, y, z] of tri) painted(x, y, z, color);
      }
    }
  }
  const ground = lists.get("ground");
  if (ground) for (const name in ground) ground[name] = new Float32Array(ground[name]);
  if (count) lists.set("paint", {
    xyz: xyz.subarray(0, 3 * count), cols: cols.subarray(0, 3 * count), uv: uv.subarray(0, 2 * count),
  });
  // At 30 Chalk the same clapboards line the back and front of
  // the porch. Estimate shade under the enclosed upper story from
  // the recess depth. Work in model feet before seating on terrain.
  if (detail.chalk) {
    for (const { xyz, cols } of lists.values()) {
      for (let i = 0; i < xyz.length; i += 3) {
        if (xyz[i+1] < 3.3 || xyz[i+1] > 11.45) continue;
        const x = xyz[i] - X, y = -xyz[i+2] - Y;
        const across = .7767 * x - .62987 * y, depth = 27.9 - .62987 * x - .7767 * y;
        if (across < -11.3 || across > 3.7 || depth < .6 || depth > 8.6) continue;
        const shade = 1 - .54 * Math.min(1, (depth - .6) / 6);
        cols[i] *= shade;
        cols[i+1] *= shade;
        cols[i+2] *= shade;
      }
    }
  }
  // The bed under the school's paving covers all of it in one shape.
  const bed = detail === loaded.get(baldwin[0]) && detail.groups.find(g => g.kind === "ground" && g.paint === "#7d5449");
  const paving = bed && bed.faces.flatMap(tri => tri.flatMap(([x, y, z]) => [x, z, -y]));
  here.set(detail, { key, lists, paving });
  return lists;
}

// `surfaces` holds the batch and material tint of each kind. `pane` receives
// one upright rectangle of glass.
export function drawDetail(...args) {
  return finishNow(drawDetailSteps(...args));
}
export function* drawDetailSteps(detail, row, options) {
  const { surfaces, pane, paintMesh } = options;
  const lists = yield* prepare(detail, options);
  for (const [kind, list] of lists) {
    if (kind === "paint" && paintMesh) paintMesh(list, row);
    else if (kind === "ground") {
      if (paintMesh) paintMesh(list, row, false);
      else surfaces.paint.batch.extend(list, row);
    } else surfaces[kind].batch.extend(list, row);
  }
  for (const glass of detail.panes) pane(glass);
  return detail.panes.length;
}
