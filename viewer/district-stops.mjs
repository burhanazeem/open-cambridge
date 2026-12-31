// Public street and campus views. Each stop names one illustrated row
// for audit. The camera is on open ground, not at the parcel centroid.
// East and north are in Walk feet. Bearing clockwise from north, tilt up.
export const districtStops = [
  ["parish", "First Parish · Harvard Square", 7706, -1835, -1290, -60, 23],
  ["theatre", "Harvard Square Theatre", 16993, -2042, -1304, 166, 13],
  ["brattle", "Brattle Street shops", 7651, -2650, -1294, 237, 11],
  ["loeb", "Loeb Drama Center", 7813, -2820, -1049, 240, 10],
  ["christ", "Christ Church Cambridge", 7934, -2275, -877, 188, 21],
  ["first-church", "First Church in Cambridge", 8513, -2770, -440, 252, 14],
  ["commander", "Sheraton Commander Hotel", 8758, -2865, -375, 298, 17],
  ["longy", "Longy School of Music", 9242, -3115, 75, 10, 10],
  ["epworth", "Harvard-Epworth United Methodist Church", 8952, -2215, -20, 91, 22],
  ["taylor-square", "Taylor Square Firehouse", 11030, -4775, 2165, 327, 12],
  ["downey", "Francis T. Downey MD Square", 10091, -6052, 1292, 36, 10],
  ["weld", "Weld Boathouse", 5365, -2738, -3034, 170, 14],
  ["boat-club", "Cambridge Boat Club", 6729, -5842, -2070, 231, 9],
  ["nicholas", "BB&N · Nicholas Athletic Center", 7047, -6302.69, -2077.84, -69.47, 11.04],
  ["wood-studio", "BB&N · Wood Studio", 6231, -6327.11, -2511.12, -34.29, 1.58],
  ["upper-school", "BB&N · Upper School", 6283, -6435.41, -2604.82, 100.5, 6.36],
  ["sixth-grade", "Shady Hill · Grade VI court", 6445, -7012.62, -2360.59, -12.73, 4.09],
  ["school-green", "Shady Hill · Assembly Hall", 6592, -6835.82, -2252.51, -18.72, 4.99],
  ["beginners", "Shady Hill · Beginners Building", 6269, -6801.08, -2358.48, 121.28, 5.79],
  ["classroom-boat", "Shady Hill · Grade III boat", 6629, -6731.61, -2108.55, 154.05, 4.99],
  ["arts-court", "Shady Hill · Music at the Arts Court", 6453, -7189.31, -2358.03, 37.7, 13.01],
  ["stanton", "Mount Auburn Hospital · Stanton Building", 7688, -5953.82, -1271.47, -150.43, 14.49],
  ["st-john", "Society of Saint John the Evangelist", 6831, -3548, -2142, 50, 14],
  ["skating-club", "Cambridge Skating Club", 7713, -4396, -1266, 30, 9],
  ["longfellow", "Longfellow House", 8639, -3935, -535, 19, 6],
  ["riverside", "Riverside Boat Club · row the quad", 3751, -1043.5, -7211.2, 279.3, 2],
  ["wadsworth", "Wadsworth House", 7300, -1648, -1787, 9, 8],
  ["harvard", "Harvard Hall · the Yard", 7765, -1645, -1254, -20, 11],
  ["sever", "Sever Hall", 7695, -1016, -1279, 127, 9],
  ["memorial", "Memorial Church", 7791, -1145, -1299, 17, 21],
  ["carpenter", "Carpenter Center", 7406, -754, -1610, 84, 10],
  ["headquarters", "Cambridge Fire Headquarters", 7936, -833, -970, 91, 18],
  ["knafel", "Knafel Center · Radcliffe", 16769, -2867, -759, -19, 12],
  ["simmons", "Simmons Hall · MIT", 3659, 2936, -7793, 342, 16],
  ["chapel", "MIT Chapel", 3798, 4741, -7190, 67, 14],
  ["kresge", "Kresge Auditorium", 3795, 4750, -7295, 317, 9],
  ["boathouse", "Resch Boathouse", 3488, 4093, -8130, 156, 9],
  ["tang", "Tang Hall and Westgate", 3474, 2540, -8744, 315, 24],
  ["warehouse", "The Warehouse · Albany St", 3861, 3192, -6918, 161, 15],
  ["plant", "MIT Central Utilities Plant", 4273, 4995, -6282, 328, 14],
  ["computing", "Schwarzman College of Computing", 17906, 5395, -6054, 331, 24],
  ["gateway", "Kendall/MIT · station canopy", 17920, 7046, -5653, 222, 7],
  ["engine", "Engine 7 · Kendall Square", 14051, 6718, -5584, 188, 14],
  ["broad", "Broad Institute · Main St", 16858, 6464, -5608, 324, 23],
  ["broadway", "One Hampshire · Broadway", 14384, 5909, -4673, 29, 16],
  ["one-kendall", "One Kendall Square", 14503, 5483, -4275, 61, 16],
  ["central", "Central Square Church", 14265, 2030, -4644, 214, 24],
  ["western", "Western Avenue", 4853, 1801, -4677, 342, 12],
  ["pearl", "Central Square Branch", 14235, 2368, -5091, 303, 7],
  ["library", "Main Library · historic entrance", 7622, 248, -1522, 17, 16],
  ["reading", "Main Library · glass façade", 7622, 418, -1630, 28, 7],
  ["rindge", "CRLS · Broadway", 7796, -35, -1556, 31, 11],
  ["firehouse", "Inman Square Fire Station", 7377, 3121, -1540, 230, 10],
  ["coffee", "Inman · Cambridge Street", 7477, 3190, -1570, 8, 8],
  ["atrium1035", "1035 Cambridge Street · glass atrium", 7536, 4928, -1651, 22, 14],
  ["lunder", "Lunder Arts Center · Lesley", 11679, -1954, 3169, 131, 17],
  ["hotel", "Hotel 1868 · Porter Square", 11859, -1977, 3620, 277, 16],
  ["white", "White Street shops", 12213, -1920, 4105, 324, 7],
  ["alewife", "Alewife Station", 13467, -7806, 6354, 308, 18],
  ["pond", "Fresh Pond Mall", 12358, -8084, 4171, 144, 7],
  ["cinema", "Fresh Pond cinema", 12382, -7269, 4851, 105, 9],
  ["formaggio", "Formaggio Kitchen · Huron Avenue", 9891, -7150, 1156, 218, 8],
  ["registry", "Middlesex Registry of Deeds", 6012, 8876, -2488, 190, 24],
  ["court", "Old Middlesex County Courthouse", 5697, 8641, -2870, 99, 12],
  ["station", "East Cambridge Fire Station", 6275, 9009, -2319, 188, 9],
  ["thorndike", "40 Thorndike", 15199, 8951, -3270, 314, 34],
  ["market", "First Street Market", 15197, 9391, -3229, 262, 10],
  ["side", "CambridgeSide · First Street", 15187, 9332, -3432, 110, 13],
  ["science", "Museum of Science", 15505, 11230, -3630, 210, 15],
  ["annex", "City Hall Annex · Broadway", 5636, 2395.82, -2792.43, -143.56, 17.75],
  ["oconnell", "O’Connell Branch Library", 5885, 7279.20, -2695.04, 97.68, 5.71],
  ["station9", "Station Nine · Lexington Avenue", 9581, -7854, 700, 72.90, 7.75],
  ["collins", "Collins Branch Library", 8517, -9372.87, -461.52, -73.10, 5.17],
  ["tobin", "Tobin and Darby Vassall · Vassal Lane", 18016, -7498, 2168, -19.12, 10.28],
  ["waterhouse", "First Church of Christ, Scientist · Waterhouse St", 17004, -2312.15, -62.50, -32.86, 11.02],
  ["oneill", "O’Neill Branch Library", 16945, -4452.81, 5411.80, -140.37, 6.16],
  ["reservoir", "Reservoir Church · Rindge Avenue", 12741, -5312.18, 5571.28, 139.40, 13.32],
  ["king", "Dr. Martin Luther King Jr. and Putnam Avenue schools", 5034, -399.53, -4047.21, 96.95, 5.06],
  ["fletcher", "Fletcher Maynard Academy", 14585, 4330.59, -4243.56, 10.51, 10.87],
  ["paul", "St. Paul AME · Bishop Allen Drive", 14241, 3419.47, -5026.90, -11.05, 13.30],
  ["magazine", "First Korean Church · Magazine Street", 4557, 1464.00, -5447.37, -1.53, 13.44],
  ["russell", "Russell Youth and Community Center", 9703, -11255.89, 937.70, -135.06, 11.25],
  ["fresh", "Fresh Pond Golf Course", 9904, -11128.69, 1051.81, 41.26, 6.79],
  ["stmary", "Saint Mary · Norfolk Street", 14668, 3357.72, -3820.52, -93.70, 16.99],
  ["simoni", "Simoni Rink", 7296, 7355.43, -1938.49, 43.12, 5.65],
  ["mosescenter", "Moses Youth Center", 14885, 3026.41, -3609.46, 17.63, 9.14],
  ["fieldhouse", "Russell Field", 13288, -7040.47, 6354.09, 14.10, 8.03],
  ["mccrehan", "McCrehan Memorial Pool", 13067, -6817.33, 6159.96, 178.56, -0.32],
  ["macht", "Macht Building · Cambridge Hospital", 8160, 1960.79, -936.52, -52.97, 11.25],
  ["boardman", "Boardman School", 14212, 4202.35, -5113.12, -40.79, 7.82],
  ["windsor", "Windsor Street Care Center", 17483, 4230.06, -4951.70, -31.37, 6.49],
].map(([id, name, row, x, y, bearing, tilt]) => ({
  id,
  name,
  row,
  x,
  y,
  yaw: (bearing * Math.PI) / 180,
  tilt: (tilt * Math.PI) / 180,
}));

// Keep the homepage start off the street network and out of the architecture tour.
// The brick sidewalk faces the kiosk across Massachusetts Avenue.
const kiosk = {
  id: "kiosk-plaza", name: "Harvard Square kiosk", row: 945,
  x: -1945, y: -1557, focus: [-1872.3, -1612.8], tilt: 0.089,
};

export function districtStop(id) {
  if (id === kiosk.id) {
    const yaw = Math.atan2(kiosk.focus[0] - kiosk.x, kiosk.focus[1] - kiosk.y);
    return { ...kiosk, yaw };
  }
  return districtStops.find((s) => s.id === id);
}

// A point on the sight line at about the depth of the subject. When
// returning from a rooftop view, look toward the same street elevation.
export function districtFocus(stop, building) {
  const { x, y, yaw } = stop,
    [a, b, c, d] = building.box;
  const distance = Math.min(196, Math.max(36, Math.hypot((a + c) / 2 - x, (b + d) / 2 - y)));
  return [x + distance * Math.sin(yaw), y + distance * Math.cos(yaw)];
}
