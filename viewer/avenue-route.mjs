// Feet southbound along the walk graph from the Alewife Brook crossing.
// Travel in either direction remains ordinary street navigation, including
// the change of street name on the Charles. Negative directions face north.
// Optional [east, north, yaw, pitch] for an oblique view of a specific
// frontage. The same rejoin path as a manually placed walker takes over.
export const avenueStops = [
  ["arlington", "Arlington line · Alewife Brook", 0],
  ["cameron", "North Cambridge · Cameron", 2390],
  ["norris", "Norris Street", 3152],
  ["franks", "Frank’s Steak House", 3210, 1, [-4390.263, 6388.64, 4.015, 0.112]],
  ["pemberton", "Pemberton Farms", 3850],
  ["rindge", "Rindge Avenue", 4540],
  ["porter", "Porter Square", 6460],
  ["station", "Porter · station entrance", 6886, 1, [-1984, 3690, 0.29, 0.14]],
  ["exchange", "Porter Exchange", 7185, -1],
  ["linnaean", "Linnaean Street", 7932],
  ["shepard", "Shepard Street", 9330],
  ["common", "Cambridge Common", 10702],
  ["church", "Harvard · Church Street entrance", 12034, 1, [-1825, -1394, -0.657, 0.04]],
  ["harvard", "Harvard Square", 12068],
  ["bookstore", "Harvard Book Store", 12982, -1],
  ["books", "Harvard Book Store · corner windows", 13052, -1, [-1113.5, -1934.4, -2.23, 0.109]],
  ["arrow", "Arrow Street shops", 13717, -1, [-646.3, -2413.7, -2.313, 0.09]],
  ["putnam", "Putnam Square", 14130],
  ["panels", "1007 Mass Ave · relief panels", 14752, -1, [105.9, -3107.8, 0.467, 0.18]],
  ["bay", "Mid-Cambridge · Bay Street", 15164, -1],
  ["dumpling", "950 Mass Ave · courtyard and shops", 15315, -1, [639.7, -3323.4, -2.696, .138]],
  ["pammys", "928 Mass Ave", 15518, -1, [807.3, -3419.1, -2.595, 0.06]],
  ["diner", "McDonough stores · 902–912", 15677, -1, [942.8, -3503.3, -2.571, 0.089]],
  ["ymca", "Cambridge YMCA", 16439, -1, [1549.5, -3967.7, -2.447, 0.2]],
  ["cityhall", "Cambridge City Hall", 16635, -1, [1654, -4151, 0.31, 0.355]],
  ["coffee", "1369 Coffee House and Life Alive", 16734, -1, [1753.2, -4183.9, 0.95, 0.105]],
  ["cantab", "Cantab Lounge · street trees", 16925, -1, [1923.5, -4276.5, -2.475, 0.09]],
  ["prospect", "Central Square · Prospect", 17329.95, -1],
  ["centralstation", "Central · station entrance", 17354, 1, [2250, -4554, 0.05, 0.05]],
  ["pearl", "Central Square · Pearl", 17770],
  ["lafayette", "Lafayette Square", 18645],
  ["albany", "Albany Street", 20040],
  ["vassar", "MIT · Vassar Street", 20432],
  ["mit", "MIT · 77 Mass Ave", 20950, 1, [4979.95, -6887.24, 1.1507, 0.36]],
  ["w11", "MIT · W11 and Maseeh Hall", 21182, 1, [5114, -7059, -2.59, 0.234]],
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
