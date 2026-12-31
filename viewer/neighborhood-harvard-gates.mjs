// Illustrated approach breaks only. The whole source path, object ID,
// fence kind and active study must match. The canonical 2D runs are intact.
// See walk/NEIGHBORHOOD-HARVARD.md for the corresponding threshold checks.
const holyoke = [
  -16168, -18857, -16394, -19379, -16492, -19587, -16692, -20043, -16865, -20428, -17000, -20754, -17162,
  -21121, -17331, -21486, -17400, -21643,
];
const mason = [-32260, -7066, -32173, -7029, -32041, -6966, -31309, -6746, -31288, -6772];
export const gates = [
  {
    row: 8141,
    id: 13643,
    path: [-31049, -8418, -31444, -8236, -31377, -8088],
    segment: 0,
    from: 0.3191,
    to: 0.4731,
  },
  { row: 8245, id: 17759, path: mason, segment: 2, from: 0.1799, to: 0.2925 },
  { row: 8245, id: 17759, path: mason, segment: 2, from: 0.6399, to: 0.7525 },
  // Photographs of 2010 and 2012 show no fence across the front of Farkas Hall.
  { row: 7055, id: 10175, path: holyoke, segment: 1, from: 0.2, to: 1 },
  { row: 7055, id: 10175, path: holyoke, segment: 2, from: 0, to: 1 },
  { row: 7055, id: 10175, path: holyoke, segment: 3, from: 0, to: 0.0664 },
  { row: 6783, id: 10175, path: holyoke, segment: 3, from: 0.6876, to: 0.9364 },
  { row: 6667, id: 10175, path: holyoke, segment: 5, from: 0.9356, to: 1 },
  { row: 6667, id: 10175, path: holyoke, segment: 6, from: 0, to: 0.1248 },
  { row: 6424, id: 16482, path: [-19340, -23219, -18998, -23419], segment: 0, from: 0.1306, to: 0.2821 },
  {
    row: 6554,
    id: 16466,
    path: [
      -21000, -21917, -21030, -21962, -21010, -21976, -21120, -22141, -21138, -22135, -21148, -22149, -20563,
      -22511, -20358, -22006, -20894, -21733,
    ],
    segment: 6,
    from: 0.675,
    to: 0.8051,
  },
  {
    row: 6352,
    id: 13476,
    path: [
      -16829, -23875, -16953, -23846, -17070, -24052, -17164, -24206, -17278, -24161, -17395, -24276, -17956,
      -24035, -18322, -23874, -18628, -23984, -18657, -23999, -18817, -24374, -19334, -25543,
    ],
    segment: 10,
    from: 0.0704,
    to: 0.3677,
  },
  {
    row: 6784,
    id: 16475,
    path: [-14044, -21302, -14100, -21464, -14516, -21339, -14186, -20384],
    segment: 2,
    from: 0.4444,
    to: 0.5147,
  },
];
