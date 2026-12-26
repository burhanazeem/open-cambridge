// River reconstruction study, L9 (G-3.05). Distances in US survey feet.
// u runs from station 31+50 toward Central Square, v is to the right.
const length = Math.hypot(910.504, 418.201);
export const c = 910.504 / length,
  s = 418.201 / length;
const east = 697.53 + 67.89 * c,
  north = -5227.019 + 67.89 * s;
export const grid = (u, v) => [east + c * u + s * v, north + s * u - c * v];
export const local = (x, y) => [(x - east) * c + (y - north) * s, (x - east) * s - (y - north) * c];
export const bearing = Math.atan2(c, s);
export const riverPlace = {
  id: "river",
  label: "River St",
  title: "River & Pleasant",
  hint: "2022 street design",
  aliases: ["riverstreet", "pleasantstreet", "pleasantst", "cambridgeport", "kinnaird", "cottage", "william"],
  origin: grid(391, 0),
  street: [...grid(366, 0), c, s],
  radius: 435,
  yaw: 0,
};
export const stops = {
  kinnaird: [90, -0.074],
  cottage: [296, -0.14, 0.88],
  pleasant: [389, -0.093],
  william: [522, -0.14, 0.78],
};
export const onBlock = (x, y) => {
  const [u, v] = local(x, y);
  return u >= -12 && u <= 612 && Math.abs(v) <= 135;
};
// The walking line crosses both north-side curb returns. It stays on the
// building side of poles and tree pits. The city graph itself stays intact.
export function sidewalk(u) {
  return grid(u, -22.25 - 1.6 * Math.exp(-(((u - 143) / 28) ** 2)));
}
