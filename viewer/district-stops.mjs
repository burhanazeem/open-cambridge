// Public street and campus views. Each stop names one illustrated row
// for audit. The camera is on open ground, not at the parcel centroid.
// East and north are in Walk feet. Bearing clockwise from north, tilt up.
export const districtStops = [
  ["parish", "First Parish · Harvard Square", 7706, -1835, -1290, -60, 23],
  ["theatre", "Harvard Square Theatre", 16993, -2042, -1304, 166, 13],
  ["brattle", "Brattle Street shops", 7651, -2650, -1294, 237, 11],
  ["loeb", "Loeb Drama Center", 7813, -2820, -1049, 240, 10],
  ["christ", "Christ Church Cambridge", 7934, -2275, -877, 188, 21],
  ["wadsworth", "Wadsworth House", 7300, -1648, -1787, 9, 8],
  ["harvard", "Harvard Hall · the Yard", 7765, -1645, -1254, -20, 11],
  ["sever", "Sever Hall", 7695, -1016, -1279, 127, 9],
  ["memorial", "Memorial Church", 7791, -1145, -1299, 17, 21],
  ["carpenter", "Carpenter Center", 7406, -754, -1610, 94, 10],
  ["headquarters", "Cambridge Fire Headquarters", 7936, -833, -970, 91, 18],
  ["knafel", "Knafel Center · Radcliffe", 16769, -2867, -759, -19, 12],
  ["simmons", "Simmons Hall · MIT", 3659, 2936, -7793, 342, 11],
  ["chapel", "MIT Chapel", 3798, 4741, -7190, 67, 14],
  ["kresge", "Kresge Auditorium", 3795, 4750, -7295, 317, 9],
  ["boathouse", "Resch Boathouse", 3488, 4093, -8130, 156, 9],
  ["tang", "Tang Hall and Westgate", 3474, 2540, -8744, 315, 24],
  ["warehouse", "The Warehouse · Albany St", 3861, 3192, -6918, 161, 15],
  ["plant", "MIT Central Utilities Plant", 4273, 4995, -6282, 328, 14],
  ["computing", "Schwarzman College of Computing", 17906, 5395, -6054, 331, 24],
  ["gateway", "Kendall/MIT · station canopy", 17920, 7046, -5653, 222, 7],
  ["engine", "Engine 7 · Kendall Square", 14051, 6718, -5584, 188, 14],
  ["broad", "Broad Institute · Main St", 16858, 6464, -5608, 314, 22],
  ["broadway", "One Hampshire · Broadway", 14384, 5909, -4673, 29, 16],
  ["one-kendall", "One Kendall Square", 14503, 5483, -4275, 61, 16],
  ["central", "Central Square Church", 14265, 2030, -4644, 214, 24],
  ["western", "Western Avenue", 4853, 1801, -4677, 342, 12],
  ["pearl", "Central Square Branch", 14235, 2368, -5091, 303, 7],
  ["library", "Main Library · historic entrance", 7622, 248, -1522, 17, 16],
  ["reading", "Main Library · glass façade", 7622, 418, -1630, 28, 7],
  ["rindge", "CRLS · Broadway", 7796, -35, -1556, 31, 11],
  ["firehouse", "Inman Square Fire Station", 7377, 3121, -1540, 230, 10],
  ["coffee", "Inman · Cambridge Street", 7477, 3190, -1570, 357, 8],
  ["lunder", "Lunder Arts Center · Lesley", 11679, -1954, 3169, 131, 17],
  ["hotel", "Hotel 1868 · Porter Square", 11859, -1977, 3620, 269, 19],
  ["white", "White Street shops", 12213, -1920, 4105, 324, 7],
  ["alewife", "Alewife Station", 13467, -7806, 6354, 308, 18],
  ["pond", "Fresh Pond Mall", 12358, -8084, 4171, 144, 7],
  ["cinema", "Fresh Pond cinema", 12382, -7269, 4851, 105, 9],
  ["formaggio", "Formaggio Kitchen · Huron Avenue", 9891, -7150, 1156, 218, 8],
  ["registry", "Middlesex Registry of Deeds", 6012, 8876, -2488, 190, 24],
  ["court", "Old Middlesex County Courthouse", 5697, 8641, -2870, 99, 21],
  ["station", "East Cambridge Fire Station", 6275, 9009, -2319, 188, 9],
  ["thorndike", "40 Thorndike", 15199, 8951, -3270, 314, 34],
  ["market", "First Street Market", 15197, 9391, -3229, 262, 10],
  ["side", "CambridgeSide · First Street", 15187, 9332, -3432, 110, 13],
  ["science", "Museum of Science", 15505, 11230, -3630, 210, 15],
].map(([id, name, row, x, y, bearing, tilt]) => ({
  id,
  name,
  row,
  x,
  y,
  yaw: (bearing * Math.PI) / 180,
  tilt: (tilt * Math.PI) / 180,
}));

export function districtStop(id) {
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
