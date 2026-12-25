// What the drawings of Harvard Square share: the walk (harvard-square.js), the 3D atlas and the map.
// Sources, dates and limits are in walk/HARVARD-SQUARE.md. The City's records keep their own heights.
export const CENTER = [-1960, -1600];
export const nearHarvard = (x, y, feet = 900) => Math.hypot(x - CENTER[0], y - CENTER[1]) < feet;

export const dark = "#2c3133";
const CHC = "https://www.cambridgema.gov/-/media/files/historicalcommission/pdf/chcmeetingfiles/";
const PLAZA = CHC + "case4093_plansc.pdf";
const ABBOT = "https://www.cambridgema.gov/-/media/Files/CDD/ZoningDevel/specialpermitsadvisory/sp334/sp334_abbotbldg_20180320.pdf";
const COOP = CHC + "case4402_plans.pdf";
const LEVELS = "Height estimated from the assessor's story count.";
const cream = "#e9e0cc", lime = "#d9d0bd", concrete = "#bdbab2", copper = "#6fa08c";

// Rows and building IDs from snapshot cambridge-2026-12-23. Floors run from the sidewalk up as
// [feet, kind]. Every height here is approximate.
const shops = feet => [feet, "shop"], windows = (feet, more) => [feet, "sash", more];
const lowBrick = (id, stories, note) => ({
  id, source: PLAZA + "#page=57", note, wall: "#f7e2d8", trim: lime,
  floors: [shops(13.5), ...Array(stories - 1).fill(windows(11.5))],
});
export const buildings = {
  16995: { id: "345-10", name: "Harvard Coop", source: COOP + "#page=10",
    note: "Heights follow the 2020 elevation drawings.",
    wall: "#ffe6d8", trim: "#eee9dd", floors: [windows(21.5, { blank: true }), windows(11, { w: 4.4, h: 7.6 }), windows(9.5, { w: 3.8, h: 4.6 })], parapet: 5 },
  16996: { id: "345-16", source: PLAZA + "#page=57", note: "Three stories in the 2019 aerial view.",
    wall: "#f3d9d0", trim: cream, quoins: true, piers: 17, floors: [shops(14), windows(13, { w: 4.6, h: 7.6 }), windows(12, { w: 4.6, h: 6.4 })], cornice: "#4f7a6b", parapet: 1.6 },
  7611: { id: "345-7", source: PLAZA + "#page=12", note: "A concrete grid under a brick top floor in the photograph on page 12.",
    wall: "#f6d6c8", trim: concrete, floors: [shops(14), [11, "grid"], [11, "grid"], [11, "grid"], [8, "band"]], parapet: 1 },
  16994: { id: "345-2", name: "College House", source: PLAZA + "#page=12", note: "Brick floors under a two-story slate mansard in the photograph on page 12.",
    wall: "#ffe0d2", trim: "#cdb9a2", floors: [shops(14), windows(12, { w: 3.6, h: 7.4 }), windows(12, { w: 3.6, h: 7.2 })], mansard: 19 },
  16736: { id: "357-4", name: "Read Block", source: PLAZA + "#page=14", note: "Three stories, painted gray, in the 2019 photographs.",
    wall: "#8f9488", solid: true, trim: "#a9ab9d", accent: "#59655c", piers: 11, floors: [shops(13.5), windows(13, { w: 6, h: 8.4, frame: "#c9a36a" }), windows(12.5, { w: 4.6, h: 7, frame: "#c9a36a" })], cornice: "#a3a797", parapet: 2.4 },
  16981: { id: "357-5", name: "Cambridge Savings Bank", source: PLAZA + "#page=14", note: "Limestone base and brick upper floors in the 2019 photographs.",
    wall: "#f0d2c6", trim: lime, quoins: true, stone: 24, floors: [[24, "bank"], ...Array(4).fill(windows(11.6, { w: 6.4, h: 7.2, pair: true }))], cornice: lime, parapet: 3.4 },
  7213: { id: "376-1", name: "Abbot Building", source: ABBOT + "#page=25", note: "Drawn from the 2018 permit elevations.",
    wall: "#ffe2d2", trim: "#e6dcc6", quoins: true, stone: 13.5, accent: "#5b4a3c",
    floors: [[13.5, "arcade"], windows(12, { w: 3.9, h: 7.4 }), windows(12, { w: 3.9, h: 7 }), windows(10, { w: 3.9, h: 5.8 })], cornice: copper, parapet: 1,
    part(x, y) {
      if (x < -2192.6 && y > -1762) return { wall: "#ffe2d2", trim: "#e6dcc6", quoins: false, stone: 0, cornice: "#e6dcc6",
        floors: [shops(14), ...Array(3).fill(windows(11.2, { w: 7, h: 6.6, pair: true }))] };
      if (x < -2125.7 || y < -1773.4) return { wall: "#cdb0a6", trim: "#54575a", quoins: false, stone: 0, cornice: "#54575a", bay: 11,
        floors: [shops(14), ...Array(3).fill(windows(11.2, { w: 7.4, h: 8.8, pair: true, frame: "#3b3d40" }))] };
    } },
  16975: { id: "357-10", source: PLAZA + "#page=57", note: "Low wing. Height estimated.", wall: "#c9c6bd", solid: true, trim: concrete, floors: [shops(14), [13, "grid"]], parapet: 2 },
  16730: { id: "357-6", source: PLAZA + "#page=57", note: "Low wing. Height estimated.", wall: "#c9c6bd", solid: true, trim: concrete, floors: [shops(14), [13, "grid"]], parapet: 2 },
  7110: { id: "357-2", name: "Smith Campus Center", source: PLAZA + "#page=57",
    note: "Concrete grid seen in the 2019 aerial view. Height without the rooftop rooms, estimated.", wall: "#c9c6bd", solid: true, trim: concrete, floors: [[18, "grid"], ...Array(9).fill([13.4, "grid"])], parapet: 2.4 },
  16990: lowBrick("345-12", 4, "Four stories estimated from the 2019 aerial view."),
  16991: lowBrick("345-13", 4, "Four stories estimated from the 2019 aerial view."),
  16749: lowBrick("245-24", 4, LEVELS),
  16756: lowBrick("319-22", 1, LEVELS),
  16757: lowBrick("319-24", 1, LEVELS),
  16758: lowBrick("319-23", 2, LEVELS),
};
export function squareBuilding(b) {
  const spec = b && buildings[b[4]];
  return spec && spec.id === b[0] && b[2] === "BLDG" ? spec : null;
}
export const specHeight = spec => spec.floors.reduce((sum, f) => sum + f[0], 0) + (spec.mansard || 0);


// Colors for the atlas, which draws whole buildings in one color.
const atlas = {
  16995: "e07a5f", 16996: "c65f48", 7611: "e3dccb", 16994: "b85a45", 16736: "a9b4a4", 16981: "efc9a4", 7213: "d65a43",
  7110: "dcdad2", 16975: "cfcdc4", 16730: "cfcdc4", 16976: "dcdad2", 16977: "dcdad2", 945: "8b8e90", 932: "6f7060",
  16990: "d98a6f", 16991: "e39c80", 16749: "d98a6f", 16756: "e39c80", 16757: "c98570", 16758: "d98a6f",
};
const small = { 945: "357-1", 932: "999-878", 16976: "357-3", 16977: "357-11" };
export const atlasColor = b => (squareBuilding(b) || small[b[4]] === b[0] ? atlas[b[4]] : undefined);

// Names for the map, at local feet east and north.
export const names = [
  ["Harvard Coop", -2060, -1560], ["College House", -1955, -1395], ["Read Block", -1985, -1762], ["Savings Bank", -1880, -1748],
  ["Abbot Building", -2125, -1755], ["Smith Campus Center", -1790, -1940], ["Kiosk", -1872, -1613], ["Harvard T", -1868, -1683],
  ["First Parish", -1993, -1243], ["Harvard Yard", -1600, -1500], ["Winthrop Square", -2240, -2010],
  ["Massachusetts Ave", -1917, -1470, -66], ["Peabody St", -1830, -1440, -82], ["Brattle St", -2160, -1690, -12], ["JFK St", -2035, -1745, -58], ["Church St", -2060, -1335, 3], ["Dunster St", -1895, -1830, -66],
];
