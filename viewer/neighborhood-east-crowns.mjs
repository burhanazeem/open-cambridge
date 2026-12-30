// Pilgrim Street and Brookline Place. The ordinary eight-way reaches can
// grow branches through these walls and the railings of the open balconies.
// Check the inventory position, diameter, growth seed, species, size and
// original crowding limits. The last column gives the new horizontal caps
// in half feet, counterclockwise from east. Keep the eight shade heights.
import { districtStudy } from "./districts.mjs";
import { auburn } from "./neighborhood-east-auburn.mjs";
import { pilgrim } from "./neighborhood-east-pilgrim.mjs";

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
]);

export function auburnTree(i, point, shape, buildings, terrainEnabled) {
  const fit = fits.get(i);
  if (!fit) return shape;
  const [row, position, seed, species, size, near, reach] = fit;
  const b = buildings?.get(row);
  if (!b || districtStudy(b, terrainEnabled) !== (pilgrim[row] ?? auburn[row]) ||
      point.join() !== position || shape?.seed !== seed || shape.scientific !== species ||
      shape.row?.join() !== size || shape.near?.join() !== near) return shape;
  return { ...shape, near: [...reach, ...shape.near.slice(8)], variant: "auburn-court" };
}
