// A drawing schedule, never a tenant directory. Sign order reads left to right
// from the sidewalk. The second key is the City's BldgID for the December 23
// snapshot. Compare walk/AVENUE-REFERENCES.md and walk/MASS-AVE.md.
// [id, treatment, suggested finish, illustrated fallback feet, lettering, floors]
// The fourth value applies ONLY to unmatched extrusions, never a City mesh.
import { northCatalog } from "./avenue-north.mjs";
import { southCatalog } from "./avenue-south.mjs";

export const centralCatalog = {
  14175: ["644-5", "shop", 0xb57a58, 0, "MARIPOSA BAKERY|MoreFun"],
  15494: ["632-10", "shop", 0xc19d7e, 0, "Si Cara|JAHO"],
  17026: ["644-3", "shop", 0xb6a596, 0, "CENTRAL SQUARE THEATER|VEGGIE GALAXY"],
  14200: ["632-7", "shop", 0x925341, 0, "McDonald’s"],
  17025: ["644-1", "shop", 0x9c563d, 26, "DARLING"],
  16856: ["644-4", "shop", 0x994a35, 30, "CENTRAL CONVENIENCE|ZuZu|MIDDLE EAST"],
  16864: ["616-11", "office", 0xddcfc0, 0, "M&T BANK|HAPPY LAMB"],
  17481: ["616-10", "shop", 0x9a5943, 42, "East Coast Optometry"],
  17480: ["616-9", "office", 0xad745d, 0, "LITTLE DONKEY"],
  14191: ["631-16", "shop", 0x985539, 0, "CLOVER"],
  14198: ["631-10", "shop", 0x9c6454, 0, "VIALE"],
  17164: ["631-6", "shop", 0xa7573a, 37, "PHOENIX LANDING"],
  14236: ["631-19", "shop", 0x944733, 36, "Goodwill"],
  17031: ["631-1", "shop", 0x99553f, 34, "THE MAD MONKFISH"],
  17030: ["631-5", "shop", 0x9a5842, 0, "DANCE COMPLEX|CHEAPO RECORDS"],
  17029: ["631-4", "shop", 0xa95b40, 39, "5 SPICES HOUSE|TEDDY SHOES"],
  14264: ["605-2", "shop", 0xb15e44, 0, "BOOMERANGS|CÀ PHÊ COLLECTIVE"],
  17028: ["631-3", "shop", 0xe2d4bc, 0, "target"],
  17162: ["608-9", "office", 0xc8a189, 34, "580"],
  16876: ["605-8", "shop", 0x485651, 28, "WESTERN FRONT"],
  16874: ["605-7", "shop", 0xc08865, 33, "DOSA FACTORY"],
  14344: ["605-1", "market", 0xc9c0af, 0, "H MART"],
  17800: ["605-5", "shop", 0x995338, 36, "CAFFÈ NERO"],
  17801: ["605-10", "shop", 0x8b533d, 0, "Santander"],
  16875: ["605-6", "shop", 0x95523d, 0, "MIDO MATCHA"],
  14291: ["608-6", "frieze", 0xe6dbca, 0, "CHIPOTLE|SUPREME LIQUORS"],
  17033: ["608-5", "shop", 0x935343, 0, "620"],
  16878: ["596-3", "essex", 0xa55642, 31, "BLICK art materials|TD Bank", 2],
  14399: ["596-2", "shop", 0x984932, 0, "625", 3],
  16868: ["608-2", "station", 0x8c4836, 0, "CVS pharmacy|CAMBRIDGE SAVINGS BANK", 6],
  16877: ["596-1", "dowse", 0xb9a690, 37.73, "DUNKIN’|CENTRAL SQUARE FLORIST|Eastern Bank", 3],
  14508: ["584-4", "leader", 0xd8d2c6, 0, "Jersey Mike’s Subs|675|Leader Bank", 14],
  14433: ["592-8", "western", 0xd6c7af, 0, "BLOCK ADVISORS", 10],
  17034: ["584-1", "savings", 0xe1dbce, 42.65, "SAVINGS BANK BUILDING", 3],
  16885: ["592-11", "shop", 0x9a563e, 41, "684"],
  16884: ["592-6", "shop", 0x964731, 38, "Metro by T-Mobile|Lucky’s"],
  16883: ["592-5", "shop", 0xb89e7b, 38, "Citizens"],
  16882: ["592-3", "shop", 0xa96045, 39, "CHILACATES|730 TAVERN"],
  16881: ["592-2", "shop", 0x854331, 37, "bb.q CHICKEN|CANTAB LOUNGE"],
  16880: ["592-1", "shop", 0x995540, 31, "NEW YORK PIZZA|750"],
  16894: ["570-7", "office", 0xb99e7e, 0, "727"],
  14517: ["570-6", "shop", 0x964a38, 0, "PILL HARDWARE|ASMARA|SEVEN STARS"],
  14536: ["570-5", "shop", 0xac5f48, 0, "LIFE ALIVE|1369 COFFEE HOUSE"],
};

export const catalog = { ...centralCatalog, ...northCatalog, ...southCatalog };

export function studyFor(b) {
  const entry = catalog[b[4]];
  return entry && b[0] === entry[0] && b[2] === "BLDG" ? entry : null;
}

export function illustrationHeight(b) {
  return b[6]?.[4] || studyFor(b)?.[3] || b[1] || 0;
}

// Continuous, finite centerline segments only. Includes Porter, North Cambridge
// and MIT. Do not extend the straight Central Square bearing around a bend.
export function axisSegments(paths) {
  const result = [];
  for (const [name, points] of paths) {
    if (name !== "Massachusetts Ave" && name !== "Harvard Bridge") continue;
    for (let i = 2; i < points.length; i += 2) {
      const x = points[i - 2] / 10,
        y = points[i - 1] / 10,
        dx = points[i] / 10 - x,
        dy = points[i + 1] / 10 - y;
      const length = Math.hypot(dx, dy);
      if (length > 0) result.push({ x, y, u: dx / length, v: dy / length, length });
    }
  }
  return result;
}

export function closest(segments, x, y) {
  let best = Infinity,
    result;
  for (const line of segments) {
    const a = x - line.x,
      b = y - line.y;
    const k = Math.min(line.length, Math.max(0, a * line.u + b * line.v));
    const dx = line.u * k - a,
      dy = line.v * k - b;
    const d = dx * dx + dy * dy;
    if (d < best) {
      best = d;
      result = { dx, dy, dist: Math.sqrt(d), line };
    }
  }
  return result;
}
