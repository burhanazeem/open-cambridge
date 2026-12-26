// Feet southbound along the walk graph from the Alewife Brook crossing.
// Travel in either direction remains ordinary street navigation, including
// the change of street name on the Charles. Negative directions face north.
// Optional [east, north, yaw, pitch] for an oblique view of a specific
// frontage. The same rejoin path as a manually placed walker takes over.
export const avenueStops = [
  ["arlington", "Arlington line · Alewife Brook", 0],
  ["cameron", "North Cambridge · Cameron", 2390],
  ["norris", "Norris Street", 3152],
  ["pemberton", "Pemberton Farms", 3850],
  ["rindge", "Rindge Avenue", 4540],
  ["porter", "Porter Square", 6460],
  ["station", "Porter · station stop", 6910, 1, [-1991, 3661, 1.725, 0.055]],
  ["exchange", "Porter Exchange", 7185, -1],
  ["linnaean", "Linnaean Street", 7932],
  ["shepard", "Shepard Street", 9330],
  ["common", "Cambridge Common", 10702],
  ["harvard", "Harvard Square", 12068],
  ["bookstore", "Harvard Book Store", 12982, -1],
  ["putnam", "Putnam Square", 14130],
  ["bay", "Mid-Cambridge · Bay Street", 15164, -1],
  ["cityhall", "Cambridge City Hall", 16635, -1, [1654, -4151, 0.31, 0.355]],
  ["prospect", "Central Square · Prospect", 17329.95, -1],
  ["pearl", "Central Square · Pearl", 17770],
  ["lafayette", "Lafayette Square", 18645],
  ["albany", "Albany Street", 20040],
  ["vassar", "MIT · Vassar Street", 20432],
  ["mit", "MIT · 77 Mass Ave", 20950, 1, [4979.95, -6887.24, 1.1507, 0.36]],
  ["memorial", "Memorial Drive", 21590],
  ["bridge", "Harvard Bridge · toward Boston", 21848],
  ["river", "Charles River · midspan", 22778],
  ["boston", "Bridge end · toward Cambridge", 23813, -1],
];

export function avenuePlace(nav, id) {
  const stop = avenueStops.find(([key]) => key === id);
  if (!stop) return;
  const [, title, distance, direction = 1, look] = stop;
  const start = nav.nearest(-6755, 8513.8, { dx: 0.74, dy: -0.68 });
  const position = nav.advance(start, distance);
  position.dir *= direction;
  return { id, title, position, look };
}
