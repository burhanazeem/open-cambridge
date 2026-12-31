import { gates as harvard } from "./neighborhood-harvard-gates.mjs";
import { auburnFences } from "./neighborhood-auburn-fences.mjs";
import { cooperFrostFences } from "./neighborhood-cooper-frost-fences.mjs";
import { steelPlace } from "./civic/steel-place.mjs";

export const gates = [
  ...harvard,
  ...steelPlace,
  ...auburnFences,
  ...cooperFrostFences,
  // The horizontal boards at 229 Elm follow the long front run only.
  {
    row: 6727, id: 198, segment: 2, from: 0, to: 1, horizontalBoards: true,
    path: [43359, -21129, 43365, -21115, 43433, -21148, 43535, -20907, 43510, -20897],
  },
  // At 147 Webster the gate swings in from the long diagonal.
  {
    row: 5693, id: 14284, segment: 0, from: .165, to: .589,
    path: [50736,-28297,50691,-28402,50678,-28422,50659,-28438,50642,-28444,50621,-28443,50598,-28334],
  },
  // Keep both ends of the Otis Street fence beside the porch stair.
  { row: 5764, id: 2891, path: [85202, -27481, 84307, -27338], segment: 0, from: 0.3008, to: 0.3772 },
  // Low stone courses on Prospect. Retain the opening beside the stairs.
  { row: 5577, id: 5333, kind: "WALL", path: [31218, -29294, 31372, -28996], segment: 0, from: 0, to: 1 },
  { row: 5577, id: 5334, kind: "WALL", path: [31395, -28953, 31464, -28820], segment: 0, from: 0, to: 1 },
  // Patio dividers at the even numbers of Mildred Hamilton Place.
  // Only the last leg of 3330 reaches one of the low shed roofs.
  ...[
    [3330, 2, [3197, -52746, 3299, -52780, 3305, -52859, 3057, -52976]],
    [5755, 0, [2799, -52061, 2617, -52128]],
    [5756, 0, [2926, -52319, 2745, -52405]],
    [14808, 0, [2680, -52266, 2860, -52184]],
  ].map(([id, segment, path]) => ({ row: 4579, id, path, segment, from: 0, to: 1 })),
  // The approach to 4 Mason crosses the bend in this line. Keep
  // both existing porch openings farther along the run at 12 Mason.
  ...[
    [1, 0.923, 1], [2, 0, 0.0524],
  ].map(([segment, from, to]) => ({
    row: 1169, id: 17759, segment, from, to,
    path: [-32260, -7066, -32173, -7029, -32041, -6966, -31309, -6746, -31288, -6772],
  })),
  // The wall at 51 Moulton follows the low leg of the switchback.
  // At 59 the mapped fences are the two edges of the entrance ramp.
  { row: 12324, id: 6567, kind: "WALL", path: [-100457, 47780, -100280, 47760], segment: 0, from: 0, to: 1 },
  { row: 12450, id: 9054, path: [-97632, 48905, -97635, 48976], segment: 0, from: 0, to: 1 },
  { row: 12450, id: 9055, path: [-97579, 48908, -97583, 48979], segment: 0, from: 0, to: 1 },
  { row: 12450, id: 9056, path: [-98043, 48928, -98220, 48915], segment: 0, from: 0, to: 1 },
  { row: 12450, id: 9057, path: [-98342, 48871, -98049, 48877], segment: 0, from: 0, to: 1 },
  // At 30 Spinelli the two short returns sit on the side deck.
  // Draw the rail at deck height with gaps for both lateral flights.
  ...[
    [17915, [-110948, 50240, -110942, 50268, -110837, 50244]],
    [17916, [-110748, 50224, -110743, 50223, -110757, 50151]],
  ].flatMap(([id, path]) => [0, 1].map((segment) => ({ row: 12470, id, path, segment, from: 0, to: 1 }))),
  // The rail yard fence passes below North Bank Bridge. On Walk's
  // flattened approach keep both bridge rails clear of the crossing.
  {
    row: 5470, id: 19525, segment: 20, from: .75205256, to: .90277911,
    path: [
      114899,-20495,116355,-21859,117609,-23066,117699,-23174,118884,-24290,119701,-25067,121130,-26442,
      121130,-26476,121466,-26782,121500,-26830,121801,-27117,121878,-27167,122012,-27267,122144,-27393,
      122311,-27595,122535,-27798,123214,-28469,123280,-28538,123313,-28588,123373,-28653,123947,-29071,
      124770,-29878,124964,-30112,125266,-30437,125424,-30572,125503,-30556,125477,-30507,
    ],
  },
  // The slatted screen along the north side of the Oak Avenue yard.
  ...[0, 1, 2].map((segment) => ({
    row: 5186, id: 13714, segment, from: 0, to: 1,
    path: [-76098,-34569,-76117,-34511,-76560,-34579,-76982,-34654,-76950,-34853,-76901,-35070,-76856,-35316,-76751,-35293],
  })),
  // The two wire gates at 503 Concord follow the same line as the
  // pickets on the rest of the survey, between the sidewalk and hedge.
  {
    row: 2448, id: 6795, segment: 4, from: .72635, to: .90504,
    path: [
      -78710,33339,-78631,33329,-78691,32983,-78804,32996,-78858,32711,-79520,33105,
      -79291,33475,-79164,33691,-79136,33753,-79004,34368,-78571,34278,-78510,34575,
      -78428,34916,-78227,35583,-78203,35640,-78273,35615,-78346,35618,-78884,35421,
    ],
  },
  // Only the end of this long run is visible as dark wire in the
  // photograph of the little green building on Edmunds.
  {
    row: 3232, id: 7133, path: [-56498,77273,-56478,77258,-56444,76161,-56443,75367,-55743,75382],
    segment: 3, from: .58, to: 1,
  },
  // Across the surgery, the assessor photograph shows iron uprights.
  // The rest of this run crosses the hospital grounds to the east.
  ...[1,.37].map((to, segment) => ({
    row: 7717, id: 10417, path: [-61553,-11918,-60979,-11966,-59948,-12046,-59929,-11796,-61012,-11714],
    segment, from: 0, to,
  })),
  // Keep the return into the court. The long side follows the
  // two flights at the east end of the Parsons walk.
  {
    row: 7717, id: 11496, path: [-61539,-11676,-61554,-11924,-62037,-11890],
    segment: 1, from: 0, to: 1,
  },
  // The short enclosure next to the bridge and the timber runs
  // at the Marsh Post entry. Keep both long sides of the picnic lawn.
  ...[2,3].map((segment) => ({
    row: 6069, id: 10408, path: [-57001,-26696,-57300,-26877,-57949,-25983,-57620,-25706,-57633,-25679],
    segment, from: 0, to: 1,
  })),
  {
    row: 6069, id: 12339, path: [-57805,-25285,-57762,-25357],
    segment: 0, from: 0, to: 1,
  },
  // The last 4.1 feet of this low wall cross the photographed door
  // marked 186. End it beside the jamb and keep the rest of the run.
  {
    row: 777, id: 1132, kind: "RETWALL", path: [89355, -21648, 89719, -21806, 90010, -21938, 90192, -22054],
    segment: 2, from: 0.81, to: 1,
  },
  // The two iron runs at 334 Broadway already leave a gap for
  // the path. Only the short right return needs its own drawing.
  {
    row: 5452, id: 1652, path: [26160, -29834, 26217, -29864],
    segment: 0, from: 0, to: 1,
  },
  // The white front pickets at 49 Hancock follow one existing length.
  // Keep the three side lengths, the gate and the driveway fence.
  {
    row: 5155, id: 4930, path: [7653, -36201, 7537, -36340, 7367, -36224, 6984, -35981, 6933, -35953],
    segment: 0, from: 0, to: 1,
  },
  // The open sides of the bridge at 625 Mt Auburn have their own
  // railings on the deck. Keep the segments around both light wells.
  {
    row: 8198, id: 8645, path: [-94933, -10413, -94845, -10402, -94905, -9878],
    segment: 1, from: 0, to: 1,
  },
  {
    row: 8198, id: 15323, path: [-94730, -9860, -94686, -10383, -94551, -10368, -94543, -10456],
    segment: 0, from: 0, to: 1,
  },
  // Right-hand entrance of St. Augustine’s. See NEIGHBORHOOD-TECH.md.
  {
    row: 3819,
    id: 12962,
    path: [
      12680, -70352, 12738, -70430, 13024, -70636, 13028, -70625, 13088, -70685, 12525, -71410, 12454, -71507,
      12105, -71236,
    ],
    segment: 6,
    from: 0.236,
    to: 0.451,
  },
  // Roofed approach at 2240 Mass Ave. See NEIGHBORHOOD-WEST.md.
  {
    row: 12942,
    id: 7835,
    path: [-39654, 58001, -39648, 58006, -39356, 57658],
    segment: 1,
    from: 0.784,
    to: 0.94,
  },
  // Jefferson Park, Building 5. Earlier courtyard lines cross the
  // new entrances, including both legs of the white pickets. Keep the
  // arcs around the lawn and the lengths outside the approach pads.
  ...[
    [6399, "FENCE", [-64378,51506,-64577,51474,-64585,51651,-64380,51660],
      [[0, .46, .944], [2, .053, .515]]],
    [6386, "RETWALL", [-64680,51651,-64678,51594,-64684,51552,-64692,51525,-64718,51474,-64754,51430,
      -64799,51395,-64850,51372,-64906,51360,-64965,51361,-64977,51643,-64680,51651],
      [[9, .50, 1], [10, 0, .259]]],
    [3375, "RETWALL", [-64186,51723,-64202,52052,-64159,52059], [[0, .875, 1], [1, 0, 1]]],
    [7488, "WALL", [-65515,52204,-65678,52191], [[0, .643, 1]]],
    [3004, "RETWALL", [-65652,50774,-65656,50821,-65280,50832,-65289,50956], [[0, 0, 1], [1, 0, .19]]],
    [6545, "WALL", [-65705,50772,-65706,50877,-65453,50884], [[0, 0, .78]]],
    // Seven older runs extend into the mapped roads on the three
    // frontages. Stop precisely at the boundaries of 924 and 962.
    [6394, "FENCE", [-63647,51744,-63845,51736,-63848,51525,-63730,51506,-63578,51447],
      [[0,.1231397,1], [1,0,1], [2,0,1], [3,0,.4671546]]],
    [6397, "FENCE", [-64645,52076,-64644,51990,-64593,51993,-64589,51826,-64373,51830,-64401,52350,
      -64405,52486,-64330,52487,-64252,52583,-64251,52594,-64257,52604,-64281,52610,-64553,52591],
      [[8,.1475889,1], [9,0,1], [10,0,1], [11,0,1]]],
    [6398, "FENCE", [-64247,51721,-64292,51719,-64317,52145,-64326,52382,-64114,52641], [[3,.7900389,1]]],
    [7430, "FENCE", [-65816,52224,-65784,51165], [[0,0,1]]],
    [7444, "FENCE", [-65197,52560,-65697,52522,-65689,52208], [[0,0,1], [1,0,.0994638]]],
    [7445, "FENCE", [-64603,52587,-65147,52557], [[0,0,1]]],
    [8315, "FENCE", [-65701,51168,-66125,51155], [[0,.1541227,.8402714]]],
  ].flatMap(([id, kind, path, gaps]) =>
    gaps.map(([segment, from, to]) => ({ row: 18014, id, kind, path, segment, from, to }))),
  // 8 Thingvalla. On A2.1 only the flight interrupts the street fence.
  { row: 18018, id: 6284, path: [-109581,-7310,-109605,-7132,-109273,-7063,-109239,-7247],
    segment: 1, from: 0.199, to: 0.48 },
  // Amigos entrance from Upton. See NEIGHBORHOOD-TECH.md.
  {
    row: 4531,
    id: 3427,
    path: [10606, -55583, 10204, -55261, 9481, -54695, 9308, -54554],
    segment: 1,
    from: 0.518,
    to: 0.615,
  },
  // Short front-yard breaks on Prospect where the survey joins
  // the gate to the rest of the railing. See NEIGHBORHOOD-MID.md.
  { row: 14632, id: 2256, path: [26572, -38220, 26780, -37833], segment: 0, from: 0.427, to: 0.587 },
  // The green river railing beside DeWolfe Boathouse, drawn from
  // photographs. See dewolfe-boathouse.md.
  {
    row: 5,
    id: 18371,
    path: [
      7375, -89080, 7544, -89116, 7861, -89195, 8078, -89241, 8399, -89332, 8430, -89349, 8542, -89387,
      8736, -89445, 9008, -89505, 9306, -89540, 9611, -89556, 10682, -89517, 10685, -89574, 11224, -89599,
    ],
    segment: 12,
    from: 0.557,
    to: 1,
  },
];

// Match each cut against an entire survey run. Adjacent lengths retain
// the source type, width, timber/iron choice and the original endpoints.
// Fractions run from vertex "segment" to the next vertex on that run.
export function gateOpenings(sites, gates) {
  if (!sites?.size) return;
  const cuts = new Map();
  for (const gate of gates) {
    if (!sites.has(gate.row)) continue;
    if (!cuts.has(gate.id)) cuts.set(gate.id, []);
    cuts.get(gate.id).push(gate);
  }
  if (!cuts.size) return;
  return (id, kind, path) => {
    if (!cuts.has(id)) return;
    const matched = cuts
      .get(id)
      .filter((gate) => (gate.kind ?? "FENCE") === kind && gate.path.length === path.length &&
        gate.path.every((a, i) => a === path[i]));
    if (!matched.length) return;
    const parts = [];
    let run = path.slice(0, 2);
    for (let i = 2; i < path.length; i += 2) {
      const gaps = matched.filter((g) => g.segment === i / 2 - 1).sort((a, b) => a.from - b.from);
      const at = (t) => [
        path[i - 2] + t * (path[i] - path[i - 2]),
        path[i - 1] + t * (path[i + 1] - path[i - 1]),
      ];
      let end = 0;
      for (const { from, to, horizontalBoards } of gaps) {
        // Decline overlapping cuts instead of producing a backward segment.
        if (!(end <= from && from < to && to <= 1)) return;
        if (from > end) run.push(...at(from));
        if (run.length > 2) parts.push(run);
        // A change of material still occupies this interval. Only mark
        // the new segment, never the cached City path or the returns.
        if (horizontalBoards) parts.push(Object.assign([...at(from), ...at(to)], { horizontalBoards }));
        run = at(to);
        end = to;
      }
      if (end < 1) run.push(path[i], path[i + 1]);
    }
    if (run.length > 2) parts.push(run);
    return parts;
  };
}
