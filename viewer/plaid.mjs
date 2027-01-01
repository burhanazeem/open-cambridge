// One fictional car, somewhere in Huron Village. Anchor to the shape of
// the driveway mouth in tenths of a foot, independent of the parcel list.
// If the survey changes or becomes ambiguous, leave it out.
export const PLAID_NAME = "Tesla Model S Plaid";
export const MPH = 22 / 15;
export const PLAID_LIMIT = 200 * MPH;

export function plaidSpot({ drives = [] }) {
  const matches = drives.filter(([r]) => r.length === 28 &&
    r[0] - r[2] === 104 && r[3] - r[1] === 15 && r[4] - r[2] === 7 && r[5] - r[3] === 43);
  if (matches.length !== 1) return;
  const [x, y, a, b] = matches[0][0];
  const heading = Math.atan2(x - a, y - b), s = Math.sin(heading), c = Math.cos(heading);
  // Parallel to the long edge, nose out, entirely behind the sidewalk.
  return {
    x: x / 10 - 14.2 * s - 8.46 * c, y: y / 10 - 14.2 * c + 8.46 * s,
    id: "plaid", heading, size: 16.47, kind: "plaid", color: 0x0b0d12,
    // Blend the paving in ground.js down to the street over the apron.
    lift(px, py) {
      const along = (px - x / 10) * s + (py - y / 10) * c;
      const side = (py - y / 10) * s - (px - x / 10) * c;
      return .33 * Math.max(0, Math.min(1, (8.5 - along) / 8.5, (along + 37) / 8, (side - 4) / 3, (17 - side) / 3));
    },
  };
}
